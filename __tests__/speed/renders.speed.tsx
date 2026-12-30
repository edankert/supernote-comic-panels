/**
 * How often the working page renders for each kind of tap, with a stand-in for the device (TASK-0076). Not part of
 * `npm test`: run it with `npm run speed`. Each render of the e-ink screen costs time on the Supernote, so fewer renders per
 * tap is quicker there. The times here are those of the test renderer, not of the tablet.
 */
import React, {Profiler} from 'react';
import {Dimensions, Image, Pressable, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import type {ReadElement} from '../../src/panels';
import type {Layer} from '../../src/plan';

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

jest.mock('../../src/supernote', () => {
  const {emptyGrid} = jest.requireActual('../../src/pixels');
  return {
    closeScreen: jest.fn(),
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readCurrentPage: async () => ({filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}}),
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

import App from '../../App';
import {BUTTON_COMIC_PANELS} from '../../src/buttons';
import type {Point} from '../../src/geometry';
import {LAYERS, middleOf, pageElements, panelRects} from '../../testing/tapPage';

/** App renders: App asks for the window's size once in each render. */
let appRenders = 0;
let commits = 0;
const RN = require('react-native');
const windowSize = RN.useWindowDimensions;
Object.defineProperty(RN, 'useWindowDimensions', {
  configurable: true,
  get: () => () => {
    appRenders++;
    return windowSize();
  },
});

const settle = () =>
  act(async () => {
    for (let i = 0; i < 200; i++) {
      await Promise.resolve();
    }
  });
const wait = (ms: number) =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(() => resolve(), ms));
  });

describe('how often the working page renders for a tap (npm run speed)', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const rows: string[] = [];
  beforeAll(() => {
    const win = {width: 1024, height: 1365, scale: 1, fontScale: 1};
    Dimensions.set({window: win, screen: win});
    jest.spyOn(console, 'log').mockImplementation(() => {});
    mockDevice.elements = pageElements(10, 400);
    mockDevice.layers = LAYERS;
  });
  afterAll(() => {
    act(() => tree.unmount());
    process.stdout.write(['tap'.padEnd(32), 'renders', 'commits', '     ms'].join(' ') + '\n' + rows.join('\n') + '\n');
  });

  const byLabel = (label: string) => tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.type !== 'string')[0];
  const button = (label: string) => byLabel(label) ?? tree.root.findAllByType(Pressable).find(p => p.findAll(t => t.props.children === label).length > 0);
  const touch = (p: Point) => {
    const pic = tree.root.findAllByType(Pressable).find(x => x.props.style?.width === 960)!;
    act(() => pic.props.onPress({nativeEvent: {locationX: p.x / 2, locationY: p.y / 2, timestamp: undefined}}));
  };
  /** Runs one tap and waits for the page to settle, counting the renders and commits it caused. */
  const count = async (name: string, run: () => void | Promise<void>) => {
    const [r0, c0, t0] = [appRenders, commits, Date.now()];
    await run();
    await settle();
    await wait(30);
    await settle();
    rows.push([name.padEnd(32), String(appRenders - r0).padStart(7), String(commits - c0).padStart(7), String(Date.now() - t0).padStart(7)].join(' '));
  };
  const press = (label: string) => async () => {
    const hit = button(label);
    if (!hit || hit.props.disabled) {
      throw new Error('no button "' + label + '" that is on');
    }
    await act(async () => {
      await hit.props.onPress();
    });
  };
  const rects = panelRects(10);
  const inRight = (i: number): Point => ({x: middleOf(rects[i]).x + 200, y: middleOf(rects[i]).y});
  const inLeft = (i: number): Point => ({x: middleOf(rects[i]).x - 200, y: middleOf(rects[i]).y});

  it('each kind of tap', async () => {
    act(() => {
      tree = TestRenderer.create(
        <Profiler id="app" onRender={() => commits++}>
          <App />
        </Profiler>,
      );
    });
    await count('open', async () => {
      act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
      await settle();
      for (const area of tree.root.findAllByType(View).filter(v => v.props.onLayout && v.props.style?.alignItems === 'center')) {
        act(() => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
      }
      const img = tree.root.findAllByType(Image)[0];
      if (img?.props.onLoad) {
        act(() => img.props.onLoad());
      }
    });
    await count('select a panel', () => touch(inLeft(9)));
    await count('select a second panel', () => touch(inLeft(8)));
    await count('merge', press('Merge'));
    await count('undo', press('Undo'));
    await count('unselect a panel', () => touch(inLeft(8)));
    await count('unselect the other panel', () => touch(inLeft(9)));
    await count('tap outside every panel', () => touch({x: 60, y: 1280}));
    const [p, q] = rects;
    await count('select a border of the page', () => touch({x: (p.right + q.left) / 2, y: p.top + (p.bottom - p.top) / 4}));
    await count('select a panel, a border held', () => touch(inLeft(0)));
    await count('press Vertical line', press('Vertical line'));
    await count('add the line', () => touch(middleOf(rects[0])));
    await count('let go of the middle grip', async () => {
      const g = () => tree.root.findAll(n => n.props.accessibilityLabel === 'Middle of the line' && typeof n.props.onResponderGrant === 'function')[0].props;
      const at = (x: number, y: number) => ({nativeEvent: {pageX: x, pageY: y, locationX: 28, locationY: 28}});
      act(() => g().onResponderGrant(at(300, 300)));
      act(() => g().onResponderMove(at(310, 300)));
      act(() => g().onResponderMove(at(320, 300)));
      act(() => g().onResponderRelease(at(320, 300)));
    });
    await count('select a panel, a line held', () => touch(inRight(2)));
    await count('press Grid', press('Grid'));
    await count('press Columns +', press('Columns +'));
    await count('pick Dark grey', press('Dark grey'));
    await count('border off', press('Border off'));
    await count('undo', press('Undo'));
    // Taps on a plan that just changed, each followed by the same tap again: the second finds the answers known.
    const border = {x: (p.right + q.left) / 2, y: p.top + (p.bottom - p.top) / 4};
    await count('tap outside, a new plan', () => touch({x: 60, y: 1280}));
    await count('the same tap outside again', () => touch({x: 60, y: 1280}));
    await count('select a border, a new plan', () => touch(border));
    await count('select a panel, a border held', () => touch(inLeft(0)));
    await count('select the same border again', () => touch(border));
    expect(rows.length).toBeGreaterThan(0);
  });
});
