/**
 * The device log lines of TASK-0076: one line per tap with its times, one line per read of the device while the plugin opens,
 * and one line when the page first answers a tap. The texts are tested here, and the working page is driven with a stand-in
 * for the device to show that it writes them.
 */
import React from 'react';
import {Dimensions, Image, Pressable, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import type {ReadElement} from '../src/panels';
import {openReadLine, tapTimeLine, usableLine, type Layer} from '../src/plan';
import {tapClock} from '../src/tapClock';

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

const mockDevice = {elements: [] as ReadElement[], layers: [] as Layer[]};
jest.mock('../src/supernote', () => {
  const {emptyGrid} = jest.requireActual('../src/pixels');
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

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';
import type {Point} from '../src/geometry';
import {LAYERS, middleOf, pageElements, panelRects} from '../testing/tapPage';

describe('the texts of the log lines', () => {
  it('a tap names its kind, its four times, its renders and the requests it worked out', () => {
    expect(tapTimeLine({kind: 'move a line', handler: 2.4, plan: 140.2, derived: 30, shown: 190.6, renders: 2, steps: 15})).toBe(
      'CPTIME tap time: move a line, handler 2 ms, plan 140 ms, derived 30 ms, shown after 191 ms, 2 renders, 15 steps worked out',
    );
    expect(tapTimeLine({kind: 'select a panel', handler: 9, plan: 0, derived: 4, shown: 20, renders: 1, steps: 1})).toBe(
      'CPTIME tap time: select a panel, handler 9 ms, plan 0 ms, derived 4 ms, shown after 20 ms, 1 render, 1 step worked out',
    );
  });

  it('a read at the opening names the read and its time, and the opening ends with the time until the page is usable', () => {
    expect(openReadLine('readLayers', 120.4)).toBe('CPTIME open: readLayers 120 ms');
    expect(usableLine(950.4, 1450)).toBe('CPTIME open: page shown after 950 ms, usable after 1450 ms');
  });
});

describe('the clock of a tap', () => {
  const start = () => {
    let t = 0;
    const lines: string[] = [];
    const clock = tapClock(
      () => t,
      l => lines.push(l),
    );
    return {clock, lines, at: (ms: number) => (t = ms)};
  };

  it('writes one line once the handler is done, a render reached the screen and no work waits', () => {
    const {clock, lines, at} = start();
    clock.begin('picture tap');
    at(5);
    clock.handled();
    clock.name('select a panel');
    clock.rendered(3);
    at(20);
    clock.committed(false);
    expect(lines).toEqual([]);
    clock.planned(40, 3);
    clock.rendered(7);
    at(70);
    clock.committed(true);
    clock.committed(true);
    expect(lines).toEqual(['CPTIME tap time: select a panel, handler 5 ms, plan 40 ms, derived 10 ms, shown after 70 ms, 2 renders, 3 steps worked out']);
  });

  it('a tap that changed nothing on the screen is written just after its handler; a tap with a render waits for it', () => {
    const {clock, lines, at} = start();
    clock.begin('tap in no panel');
    at(4);
    clock.handled();
    clock.quiet(true);
    expect(lines).toEqual(['CPTIME tap time: tap in no panel, handler 4 ms, plan 0 ms, derived 0 ms, shown after 4 ms, 0 renders, 0 steps worked out']);
    clock.begin('merge');
    clock.handled();
    clock.rendered(2);
    clock.quiet(true);
    expect(lines).toHaveLength(1);
  });

  it('a new tap writes the one before it as far as it got, and nothing is written before a tap starts', () => {
    const {clock, lines, at} = start();
    clock.committed(true);
    clock.quiet(true);
    clock.planned(10, 1);
    clock.rendered(10);
    expect(lines).toEqual([]);
    clock.begin('move a line');
    at(3);
    clock.handled();
    at(9);
    clock.begin('undo');
    expect(lines).toEqual(['CPTIME tap time: move a line, handler 3 ms, plan 0 ms, derived 0 ms, shown after 9 ms, 0 renders, 0 steps worked out']);
  });

  it('a log that throws stops nothing', () => {
    const clock = tapClock(Date.now, () => {
      throw new Error('no log');
    });
    clock.begin('undo');
    clock.handled();
    expect(() => clock.committed(true)).not.toThrow();
  });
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

describe('the working page writes the lines', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const logged = (start: string) => jest.mocked(console.log).mock.calls.map(c => String(c[0])).filter(l => l.startsWith(start));
  beforeAll(() => {
    const win = {width: 1024, height: 1365, scale: 1, fontScale: 1};
    Dimensions.set({window: win, screen: win});
    mockDevice.elements = pageElements(10, 40);
    mockDevice.layers = LAYERS;
  });
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    act(() => {
      tree = TestRenderer.create(<App />);
    });
  });
  afterEach(() => {
    act(() => tree.unmount());
    jest.mocked(console.log).mockRestore();
  });
  const open = async () => {
    act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
    await settle();
    for (const area of tree.root.findAllByType(View).filter(v => v.props.onLayout && v.props.style?.alignItems === 'center')) {
      act(() => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
    }
    const img = tree.root.findAllByType(Image)[0];
    if (img?.props.onLoad) {
      act(() => img.props.onLoad());
    }
    await settle();
  };
  const tap = async (p: Point) => {
    const pic = tree.root.findAllByType(Pressable).find(x => x.props.style?.width === 960)!;
    act(() => pic.props.onPress({nativeEvent: {locationX: p.x / 2, locationY: p.y / 2, timestamp: undefined}}));
    await settle();
    await wait(30);
  };
  const press = async (label: string) => {
    const hit = tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.type !== 'string')[0];
    await act(async () => {
      await hit.props.onPress();
    });
    await settle();
    await wait(30);
  };
  const rects = panelRects(10);

  it('opening writes one line per read of the device and one line when the page is usable', async () => {
    await open();
    // The picture is started once the layers are read, so with this stand-in it answers before the list; the "Update this
    // page" read waits until the page is usable (TASK-0092).
    expect(logged('CPTIME open: ').map(l => l.replace(/\d+ ms/g, 'N ms'))).toEqual([
      'CPTIME open: started',
      'CPTIME open: readCurrentPage N ms',
      'CPTIME open: saveNote N ms',
      // Beside the other reads: the shapes kept in the background picture (TASK-0211).
      'CPTIME open: readBackgroundText N ms',
      'CPTIME open: readLayers N ms',
      'CPTIME open: makePagePicture N ms',
      'CPTIME open: readOwnElements N ms',
      'CPTIME open: readPageElements N ms',
      'CPTIME open: panels read from the page, because the background picture could not be read',
      'CPTIME open: readTemplateMap N ms',
      'CPTIME open: page shown after N ms, usable after N ms',
      'CPTIME open: readTemplateFacts N ms',
    ]);
  });

  it('each tap writes one line with its kind and its times', async () => {
    await open();
    // The page is read in idle time, which the turns of `settle` alone do not always reach.
    await wait(30);
    jest.mocked(console.log).mockClear();
    const left = (i: number) => ({x: middleOf(rects[i]).x - 200, y: middleOf(rects[i]).y});
    await tap(left(8));
    await tap(left(9));
    await press('Merge');
    await tap({x: 60, y: 1280});
    await press('Undo');
    const lines = logged('CPTIME tap time: ');
    const pattern = (kind: string, steps: number) => new RegExp('^CPTIME tap time: ' + kind + ', handler \\d+ ms, plan \\d+ ms, derived \\d+ ms, shown after \\d+ ms, \\d+ renders?, ' + steps + ' steps? worked out(; parts: .+)?$');
    expect(lines).toEqual([
      expect.stringMatching(pattern('select a panel', 0)),
      expect.stringMatching(pattern('select a panel', 0)),
      expect.stringMatching(pattern('merge', 1)),
      expect.stringMatching(pattern('tap in no panel', 0)),
      expect.stringMatching(pattern('undo', 0)),
    ]);
  });
});
