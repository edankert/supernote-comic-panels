/**
 * How many times the Supernote would draw the working page between the button press and the first read of the opening
 * (TASK-0092). On the Supernote the page is drawn by React Native's own renderer in legacy mode: a change of a state made
 * outside a batch, as in the listener of the plugin's button, draws the whole page at once, and a batch made with
 * `unstable_batchedUpdates` draws it once at its end. The test renderer draws after a microtask instead, so it would show one
 * render either way. This test therefore watches every change of a state while the page runs and counts the draws the
 * Supernote's renderer would make: one per change outside a batch, and one per outermost batch with a change in it.
 */
import React from 'react';
import {Dimensions} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import type {ReadElement} from '../src/panels';
import type {Layer} from '../src/plan';

const mockWatch = {on: false, depth: 0, outside: 0, batches: 0, batchHadChange: false, atRead: -1};
const mockDraws = () => mockWatch.outside + mockWatch.batches;

jest.mock('react', () => {
  const actual = jest.requireActual('react');
  const wrapped = new WeakMap<object, unknown>();
  return {
    ...actual,
    useState: (init: unknown) => {
      const [value, set] = actual.useState(init);
      let mine = wrapped.get(set);
      if (!mine) {
        mine = (v: unknown) => {
          if (mockWatch.on) {
            if (mockWatch.depth === 0) {
              mockWatch.outside++;
            } else {
              mockWatch.batchHadChange = true;
            }
          }
          set(v);
        };
        wrapped.set(set, mine);
      }
      return [value, mine];
    },
  };
});

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/RendererProxy');
  return {
    ...actual,
    unstable_batchedUpdates: (run: (a?: unknown) => unknown, a?: unknown) => {
      mockWatch.depth++;
      try {
        return actual.unstable_batchedUpdates(run, a);
      } finally {
        mockWatch.depth--;
        if (mockWatch.depth === 0 && mockWatch.batchHadChange) {
          mockWatch.batches++;
          mockWatch.batchHadChange = false;
        }
      }
    },
  };
});

let mockPress: ((e: {id: number}) => void) | null = null;
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
      mockPress = l.onButtonPress;
      return {remove: () => {}};
    },
  },
}));

const mockDevice = {elements: [] as ReadElement[], layers: [] as Layer[]};
jest.mock('../src/supernote', () => {
  const {emptyGrid} = jest.requireActual('../src/pixels');
  return {
    closeScreen: jest.fn(),
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readCurrentPage: async () => {
      mockWatch.atRead = mockDraws();
      return {filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}};
    },
    readLassoBox: async () => null,
    readLayers: async () => mockDevice.layers,
    readOwnElements: async () => mockDevice.elements.map(r => r.el),
    readOwnList: async () => ({own: mockDevice.elements.map(r => r.el), list: []}),
    saveNote: async () => {},
    readPageElements: async () => mockDevice.elements,
    readTemplateMap: async (page: {size: unknown}) => ({map: emptyGrid(page.size), note: null, timings: null}),
    makePagePicture: async () => 'file:///page.png',
    readTemplateFacts: async () => null,
    timed: (_label: string, run: () => unknown) => run(),
  };
});

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';
import {LAYERS, pageElements} from '../testing/tapPage';

const settle = () =>
  act(async () => {
    for (let i = 0; i < 200; i++) {
      await Promise.resolve();
    }
  });

describe('the button press draws the page once before the first read (TASK-0092)', () => {
  let tree: TestRenderer.ReactTestRenderer;
  beforeAll(() => {
    const win = {width: 1024, height: 1365, scale: 1, fontScale: 1};
    Dimensions.set({window: win, screen: win});
    mockDevice.elements = pageElements(10, 40);
    mockDevice.layers = LAYERS;
  });
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    // The press is made outside act on purpose, as the Supernote makes it; React's warning about that is expected here.
    const error = console.error;
    jest.spyOn(console, 'error').mockImplementation((...a: unknown[]) => {
      if (!String(a[0]).includes('not wrapped in act')) {
        error(...a);
      }
    });
    act(() => {
      tree = TestRenderer.create(<App />);
    });
  });
  afterEach(() => {
    act(() => tree.unmount());
    jest.mocked(console.log).mockRestore();
    jest.mocked(console.error).mockRestore();
  });

  it('a second press, with the page of the first one still set, draws the page once before it reads the device', async () => {
    act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
    await settle();
    Object.assign(mockWatch, {on: true, outside: 0, batches: 0, batchHadChange: false, atRead: -1});
    // The press comes from the Supernote's button, outside any press of the page, as on the tablet.
    const g = globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean};
    const before = g.IS_REACT_ACT_ENVIRONMENT;
    g.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      mockPress!({id: BUTTON_COMIC_PANELS});
    } finally {
      g.IS_REACT_ACT_ENVIRONMENT = before;
    }
    const atRead = mockWatch.atRead;
    mockWatch.on = false;
    await settle();
    // Before TASK-0092 each of about twenty changes drew the whole page: 730 ms on the tablet before the first read.
    expect(atRead).toBe(1);
  });
});
