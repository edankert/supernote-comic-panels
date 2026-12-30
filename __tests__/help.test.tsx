/** TASK-0099: the round "?" of the working page and the page it opens, driven in the real App with a stand-in for the device. */
import React from 'react';
import {Dimensions, Image, Pressable, Text, TextInput, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import type {ReadElement} from '../src/panels';
import {type Layer} from '../src/plan';
import {TEMPLATE_PAGE_REPLACED_WARNING} from '../src/template';

let mockPress: ((e: {id: number}) => void) | null = null;
jest.mock('../src/pageNumbers', () => require('../testing/asLastSet').asLastSet());
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
      mockPress = l.onButtonPress;
      return {remove: () => {}};
    },
  },
}));

const mockDevice = {elements: [] as ReadElement[], layers: [] as Layer[], drawGate: Promise.resolve() as Promise<void>, draws: 0};
jest.mock('../src/supernote', () => {
  const {emptyGrid} = jest.requireActual('../src/pixels');
  return {
    closeScreen: jest.fn(),
    readKeyWordCount: async () => 0,
    askUnfinished: async () => false,
    showScreen: async () => true,
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readCurrentPage: async () => ({filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}}),
    readLassoBox: async () => null,
    readLayers: async () => mockDevice.layers,
    readOwnList: async () => ({own: mockDevice.elements.map(r => r.el), list: []}),
    saveNote: async () => {},
    readPageElements: async () => mockDevice.elements,
    readTemplateMap: async (page: {size: unknown}) => ({map: emptyGrid(page.size), note: null, timings: null}),
    makePagePicture: async () => 'file:///page.png',
    readTemplateFacts: async () => null,
    readPageItems: async () => ({items: [], total: 0, elements: []}),
    templateFilesDevice: {exists: async () => true, listFiles: async () => ['/storage/emulated/0/MyStyle/Comic Panels/Strip.png'], modified: async () => [null], log: () => {}},
    makeSavedTemplate: async () => ({outcome: 'done', name: 'x', saved: false, page: 'none', failedStep: null}),
    timed: (_label: string, run: () => unknown) => run(),
    drawPlan: async () => {
      mockDevice.draws++;
      await mockDevice.drawGate;
      throw new Error('The draw of this test stops here.');
    },
  };
});

/** How often the topics were asked for since this file loaded App.tsx. */
const mockAsked = {count: 0};
jest.mock('../src/helpTopics', () => {
  const actual = jest.requireActual('../src/helpTopics');
  return {
    ...actual,
    helpTopics: (width: number) => {
      mockAsked.count++;
      return actual.helpTopics(width);
    },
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
const wait = (ms: number) =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(() => resolve(), ms));
  });

describe('the "?" and the help page', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const styleOf = (n: {props: {style?: unknown}}) => Object.assign({}, ...[n.props.style].flat(5).filter(Boolean)) as Record<string, number | string>;
  const joined = (t: TestRenderer.ReactTestInstance) => [t.props.children].flat().join('');
  const texts = () => tree.root.findAllByType(Text).map(joined);
  const button = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label || p.findAllByType(Text).some(t => joined(t) === label));
  const byTestId = (id: string) => tree.root.findAll(n => n.props.testID === id && typeof n.type === 'string');
  const press = async (label: string) => {
    const hit = button(label);
    if (!hit || hit.props.disabled) {
      throw new Error('no button "' + label + '" that is on, in: ' + texts().join(' | '));
    }
    await act(async () => hit.props.onPress());
    await settle();
  };
  const layOut = async () => {
    for (const area of tree.root.findAllByType(View).filter(v => v.props.onLayout && v.props.style?.alignItems === 'center')) {
      await act(async () => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
    }
    await act(async () => tree.root.findAllByType(Image)[0]?.props.onLoad?.());
    await settle();
  };
  const open = async () => {
    await act(async () => mockPress!({id: BUTTON_COMIC_PANELS}));
    await settle();
    await layOut();
  };
  const tap = async (x: number, y: number) => {
    const picture = tree.root.findAllByType(Pressable).find(p => p.props.style?.width === 960)!;
    await act(async () => picture.props.onPress({nativeEvent: {locationX: x / 2, locationY: y / 2}}));
    await settle();
    await wait(20);
  };
  /** What the working page shows: every text, every view with its style and state. */
  const shown = () => JSON.stringify(tree.toJSON());

  beforeAll(() => {
    const win = {width: 1024, height: 1365, scale: 1, fontScale: 1};
    Dimensions.set({window: win, screen: win});
  });
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    mockDevice.layers = LAYERS;
    mockDevice.elements = pageElements(4, 4);
    mockDevice.drawGate = Promise.resolve();
    mockDevice.draws = 0;
    act(() => {
      tree = TestRenderer.create(<App />);
    });
  });
  afterEach(() => {
    act(() => tree.unmount());
    jest.mocked(console.log).mockRestore();
  });

  // This test stands first: the count starts when App.tsx loads.
  it('no topic is worked out before the first tap on "?"', async () => {
    await open();
    await tap(500, 600);
    await press('Page set-up');
    await press('Back');
    await open();
    expect(mockAsked.count).toBe(0);
    await press('Help');
    expect(mockAsked.count).toBeGreaterThan(0);
  });

  it('"?" opens "Comic Panels Help" on a white bar, and ‹ comes back with the plan, the selection and the settings as they were', async () => {
    await open();
    await press('Dark grey');
    await tap(500, 600);
    await press('Grid');
    await press('Columns +');
    await wait(20);
    // The band holds the warning of this state, in place of the count (TASK-0133).
    expect(byTestId('status-band')[0].findAllByType(Text).map(joined)).toContain(TEMPLATE_PAGE_REPLACED_WARNING);
    const before = shown();
    await press('Help');
    expect(texts()[0]).toBe('Comic Panels Help');
    const bar = byTestId('help-page')[0].findAll(n => typeof n.type === 'string' && styleOf(n).height === 72)[0];
    expect(styleOf(bar).backgroundColor).toBe('#ffffff');
    expect(button('Cancel')).toBeUndefined();
    expect(button('Help')).toBeUndefined();
    await press('Back');
    await layOut();
    expect(shown()).toBe(before);
    // Undo still takes back the Grid, and nothing was drawn.
    await press('Undo');
    expect(shown()).not.toBe(before);
    expect(mockDevice.draws).toBe(0);
  });

  it('there is no "?" while Draw runs, and a tap on it in the moment Draw starts opens nothing', async () => {
    await open();
    await tap(500, 600);
    await press('Grid');
    await press('Columns +');
    await wait(20);
    await press('Layer');
    let release = () => {};
    mockDevice.drawGate = new Promise<void>(resolve => {
      release = resolve;
    });
    const draw = button('Draw')!.props.onPress;
    const help = button('Help')!.props.onPress;
    act(() => {
      draw();
      help();
    });
    await settle();
    expect(mockDevice.draws).toBe(1);
    expect(texts()[0]).toBe('Drawing…');
    expect(button('Help')).toBeUndefined();
    await act(async () => release());
    // The squares show full for a moment, then the screen closes (TASK-0132).
    await act(async () => new Promise<void>(resolve => setTimeout(resolve, 800)));
    await settle();
    expect(texts()[0]).toBe('Comic Panels');
    expect(button('Help')).toBeDefined();
  });

  it('no other page has a "?"', async () => {
    await open();
    // With "Template" and nothing planned, the row "Draw on layer" is off.
    await press('Layer');
    for (const row of ['Draw on layer', 'Page set-up']) {
      await press(row);
      expect([row, button('Help')]).toEqual([row, undefined]);
      await press('Back');
    }
  });

  it('names every button of the toolbar, with the picture of its own icon', async () => {
    await open();
    const seen = new Map<string, unknown>();
    const pictureOf = (n: {findAll: (test: (c: any) => boolean) => any[]}) => n.findAll(c => c.type === Image).map(c => c.props.source).pop();
    const look = () => byTestId('toolbar')[0].findAllByType(Pressable).forEach(p => seen.set(p.props.accessibilityLabel, pictureOf(p)));
    look();
    await tap(500, 600);
    look();
    expect(seen.size).toBe(13);
    await press('Help');
    const figures = byTestId('help-topic')[0].findAll(n => n.type === View && n.findAll(c => c.props.testID === 'help-picture' && typeof c.type === 'string').length === 1 && n.findAllByType(Text).length === 1 && n.props.testID === undefined);
    for (const [name, source] of seen) {
      const figure = figures.find(f => joined(f.findByType(Text)) === name);
      expect([name, figure !== undefined]).toEqual([name, true]);
      expect([name, pictureOf(figure!)]).toEqual([name, source]);
    }
  });

  it('every word in quotes on the help page stands on another page of the plugin', async () => {
    const words = new Set<string>();
    /** Every text of the page now, and the names a screen reader reads out, such as those of the icons. */
    const collect = () => {
      // The button between the columns shows its words with an arrow after them (TASK-0166).
      texts().forEach(t => words.add(t.replace(/ →$/, '')));
      [...tree.root.findAllByType(Pressable), ...tree.root.findAllByType(TextInput)].forEach(p => p.props.accessibilityLabel && words.add(p.props.accessibilityLabel));
    };
    await open();
    collect();
    await tap(500, 600);
    collect();
    await press('Grid');
    collect();
    await press('Clear drawing');
    collect();
    await press('Back');
    await press('Layer');
    collect();
    await press('Draw on layer');
    collect();
    await press('Back');
    await press('Template');
    await press('Page set-up');
    collect();
    await press('Panel layers');
    collect();
    await press('Back');
    await press('Page');
    collect();
    await press('Update this page');
    await press('Back');
    await press('Templates');
    collect();
    await press('New');
    collect();
    await press('Cancel');
    await act(async () => button('Strip')!.props.onLongPress());
    await settle();
    collect();
    await press('Cancel');
    await press('Back');
    await press('Help');
    const quoted = byTestId('help-topic').flatMap(t => t.findAllByType(Text)).flatMap(t => [...joined(t).matchAll(/"([^"]+)"/g)].map(m => m[1]));
    expect(quoted.length).toBeGreaterThan(20);
    expect(quoted.filter(q => !words.has(q))).toEqual([]);
  });
});
