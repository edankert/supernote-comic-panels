/**
 * The note changes only at Draw (FEAT-0009, TASK-0177): the whole working page, with the real `src/supernote.ts`, against a
 * stand-in for the Supernote's library that writes down every call. Only the read of the template is a stand-in of its own,
 * because it needs the Kotlin module. No Supernote is needed.
 */
import React from 'react';
import {Image, Pressable, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import type {Point, Rect} from '../src/geometry';

/** The calls of the library that only read. The picture of the page is written to a file of the plugin's own. */
const READS = [
  'PluginCommAPI.getCurrentFilePath',
  'PluginCommAPI.getCurrentPageNum',
  'PluginCommAPI.getLassoRect',
  'PluginFileAPI.getPageSize',
  'PluginFileAPI.getLayers',
  'PluginFileAPI.getElements',
  'PluginFileAPI.getKeyWords',
  'PluginFileAPI.getNotePageTemplate',
  'PluginFileAPI.getNoteTotalPageNum',
  'PluginFileAPI.generateNotePng',
];
/**
 * Every other call of the library counts as a write. The one write allowed before Draw is a save of the note as the user
 * left it, which changes nothing on any page: once at the opening, and once more when "Clear drawing" reads the page.
 */
const SAVE = 'PluginNoteAPI.saveCurrentNote';
/** How many saves there may be so far. */
let mockSaves = 1;
const allowed = () => Array(mockSaves).fill(SAVE);

const mockCalls: string[] = [];
let mockElements: object[] = [];
let mockPress: ((e: {id: number}) => void) | null = null;
jest.mock('sn-plugin-lib', () => {
  const answers: Record<string, unknown> = {
    getCurrentFilePath: '/Note/a.note',
    getCurrentPageNum: 0,
    getPageSize: {width: 1920, height: 2560},
    getKeyWords: [],
  };
  const api = (name: string) =>
    new Proxy({} as Record<string, unknown>, {
      get: (_t, call) => {
        if (typeof call !== 'string' || call === 'then') {
          return undefined;
        }
        return async (...args: unknown[]) => {
          // A file of the plugin's own folder, such as the last picture of the page, is no part of the note.
          if (!(name === 'FileUtils' && args.every(a => typeof a === 'string' && a.startsWith('/plugin/')))) {
            mockCalls.push(name + '.' + call);
          }
          const layers = [
            {layerId: 1, name: 'Panels', isCurrentLayer: false, isVisible: true},
            {layerId: 0, name: 'Main Layer', isCurrentLayer: true, isVisible: true},
            {layerId: -1, name: 'Background Layer', isCurrentLayer: false, isVisible: true},
          ];
          const result = call === 'getLayers' ? layers : call === 'getElements' ? mockElements : call in answers ? answers[call] : true;
          return {success: true, result};
        };
      },
    });
  return {
    PluginManager: {
      registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
        mockPress = l.onButtonPress;
        return {remove: () => {}};
      },
      hasPermission: async () => 1,
      getDeviceType: async () => 5,
      getPluginDirPath: async () => '/plugin',
      showPluginView: async () => true,
      closePluginView: async () => true,
    },
    FileUtils: api('FileUtils'),
    PluginNoteAPI: api('PluginNoteAPI'),
    PluginCommAPI: api('PluginCommAPI'),
    PluginFileAPI: api('PluginFileAPI'),
  };
});
jest.mock('../src/supernote', () => {
  const actual = jest.requireActual('../src/supernote');
  const {applyPageStrokes, emptyGrid} = jest.requireActual('../src/pixels');
  return {
    ...actual,
    readTemplateMap: async (page: {size: unknown}) => {
      const corners = (l: number, t: number, r: number, b: number) => [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}];
      const strokes = [corners(131, 131, 1789, 1200), corners(131, 1248, 1789, 2430)].flatMap(c =>
        c.map((a, i) => ({points: [a, c[(i + 1) % 4]], white: false, order: i, straight: true, widthPx: 6})),
      );
      return {map: applyPageStrokes(emptyGrid(page.size), strokes).walls, note: null, timings: null};
    },
  };
});

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';

const realSetTimeout = globalThis.setTimeout;
beforeAll(() => {
  // The pauses of the page (a quick pick of a gap, the drop-down) are not waited out.
  const start = realSetTimeout as unknown as (...args: unknown[]) => unknown;
  globalThis.setTimeout = ((run: () => void, ms?: number, ...rest: unknown[]) => start(run, ms && ms >= 100 && ms < 30_000 ? 1 : ms, ...rest)) as unknown as typeof setTimeout;
});
afterAll(() => {
  globalThis.setTimeout = realSetTimeout;
});

let tree: TestRenderer.ReactTestRenderer;
const settle = () =>
  act(async () => {
    for (let i = 0; i < 400; i++) {
      await Promise.resolve();
    }
    await new Promise<void>(resolve => realSetTimeout(() => resolve(), 20));
  });
const texts = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat().join('')).join(' | ');
const button = (label: string) =>
  tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label) ?? tree.root.findAllByType(Pressable).find(p => p.findAllByType(Text).some(t => t.props.children === label));
/** What was written to the note: every call of the library that is not in `READS`. */
const writes = () => mockCalls.filter(c => !READS.includes(c));
const press = async (label: string) => {
  const hit = button(label);
  if (!hit || hit.props.disabled) {
    throw new Error('no button "' + label + '" that is on, in: ' + texts());
  }
  await act(async () => {
    await hit.props.onPress();
  });
  await settle();
  // Named with the tap, so a failure says which tap wrote.
  expect([label, writes()]).toEqual([label, allowed()]);
};
const layPicture = () => {
  for (const area of tree.root.findAllByType(View).filter(v => v.props.onLayout && v.props.style?.alignItems === 'center')) {
    act(() => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
  }
};
const back = async () => {
  await press('Back');
  layPicture();
};
const tap = async (p: Point) => {
  const pic = tree.root.findAllByType(Pressable).find(x => x.props.style?.width === 960)!;
  act(() => pic.props.onPress({nativeEvent: {locationX: p.x / 2, locationY: p.y / 2}}));
  await settle();
  expect(['tap', writes()]).toEqual(['tap', allowed()]);
};
const open = async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockCalls.length = 0;
  const box = (r: Rect) => [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}];
  const own = box({left: 300, top: 1400, right: 700, bottom: 1700});
  mockElements = [
    // A box of the user's own on the panel layer, and a scribble for Clear drawing.
    ...own.map((a, i) => ({numInPage: i + 1, layerNum: 1, userData: '', type: 700, geometry: {type: 'straightLine', points: [a, own[(i + 1) % 4]], penColor: 0, penWidth: 576}})),
    {numInPage: 9, layerNum: 0, type: 0, stroke: {penColor: 0, points: {size: async () => 2, getRange: async () => [{x: 900, y: 500}, {x: 1000, y: 600}]}}},
  ];
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
  await settle();
  layPicture();
  act(() => tree.root.findAllByType(Image)[0].props.onLoad?.());
  await settle();
  mockSaves = 1;
  expect(writes()).toEqual(allowed());
};

/** Selects these panels and no other. */
const select = async (...points: Point[]) => {
  if (button('Deselect all') && !button('Deselect all')!.props.disabled) {
    await press('Deselect all');
  }
  for (const p of points) {
    await tap(p);
  }
};

const UPPER = {x: 960, y: 600};
const LOWER = {x: 960, y: 2000};

it('a long row of taps on every page, then Cancel, writes nothing to the note but the saves it may', async () => {
  await open();
  await tap(UPPER);
  await tap(LOWER);
  await press('Deselect all');
  await press('Select all');
  await press('Deselect all');
  await press('Vertical line');
  await tap(UPPER);
  await press('Undo');
  await press('Horizontal line');
  await tap(LOWER);
  await press('Deselect all');
  await press('Undo');
  await press('Redo');
  await press('Undo');
  await select(UPPER);
  await press('Grid');
  await press('Columns +');
  await press('Undo');
  await select(UPPER, LOWER);
  await press('Merge');
  await press('Undo');
  await select(UPPER, LOWER);
  await press('Border off');
  await press('Undo');
  await select(UPPER, LOWER);
  await press('Dark grey');
  await press('Border width');
  await press('0.8');
  await press('Vertical gap +');
  await press('Horizontal gap +');
  mockSaves = 2;
  await press('Clear drawing');
  await back();
  await press('Undo');
  await press('Start again');
  await press('Undo');
  await press('Layout');
  await press('2 rows: 1 and 2 panels');
  layPicture();
  await press('Template');
  await press('Layer');
  await press('Page set-up');
  await press('Template');
  await back();
  await press('Draw on layer');
  await press('+ New layer');
  await back();
  await press('Help');
  await back();
  await press('Cancel');
  act(() => tree.unmount());
});

it('the same stand-in sees what Draw writes', async () => {
  await open();
  await press('Layer');
  await tap(UPPER);
  await press('Vertical line');
  await tap(UPPER);
  await act(async () => {
    await button('Draw')!.props.onPress();
  });
  await settle();
  expect(writes().filter(c => c !== SAVE).length).toBeGreaterThan(0);
  act(() => tree.unmount());
});
