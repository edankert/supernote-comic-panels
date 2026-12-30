/**
 * The working page with the real Draw (`drawPlan`) against a stand-in Supernote, for what only shows when the two run
 * together: on 0.0.40 a page whose panels are in the template had Draw off with nothing planned (TASK-0126), so no border
 * could be put on the panel layer after Start again. No Supernote is needed.
 */
import React from 'react';
import {Image, Pressable, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import type {Point, Rect} from '../src/geometry';

type El = {numInPage: number; layerNum: number; userData: string; type: number; geometry: {type: string; points: Point[]; penColor: number; penWidth: number}};
type StandInLayer = {layerId: number; name: string; isCurrentLayer: boolean; isVisible: boolean};

const SIZE = {width: 1920, height: 2560};
/** The four rows of the page's template. */
const ROWS: [number, number][] = [[131, 620], [668, 1280], [1328, 1900], [1948, 2430]];
const BACKGROUND = {layerId: -1, name: 'Background Layer', isCurrentLayer: false, isVisible: true};

const mockNote = {
  layers: [] as StandInLayer[],
  page: [] as El[],
  /** The lines of each sticker that was written, as they were handed over. */
  stickers: [] as El[][],
  held: null as El[] | null,
  box: null as Rect | null,
  next: 100,
};

const mockExtents = (els: El[]): Rect => {
  const half = (e: El) => e.geometry.penWidth / 96 / 2;
  return {
    left: Math.min(...els.flatMap(e => e.geometry.points.map(p => p.x - half(e)))),
    top: Math.min(...els.flatMap(e => e.geometry.points.map(p => p.y - half(e)))),
    right: Math.max(...els.flatMap(e => e.geometry.points.map(p => p.x + half(e)))),
    bottom: Math.max(...els.flatMap(e => e.geometry.points.map(p => p.y + half(e)))),
  };
};
const mockMoved = (e: El, f: (p: Point) => Point): El => ({...e, geometry: {...e.geometry, points: e.geometry.points.map(f)}});
const mockYes = (result: unknown = true) => ({success: true, result});

let mockPress: ((e: {id: number}) => void) | null = null;
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
      mockPress = l.onButtonPress;
      return {remove: () => {}};
    },
    hasPermission: async () => 1,
    getDeviceType: async () => 5,
    getPluginDirPath: async () => '/plugin',
  },
  FileUtils: {},
  PluginNoteAPI: {saveCurrentNote: async () => mockYes()},
  PluginCommAPI: {
    getCurrentFilePath: async () => mockYes('/Note/a.note'),
    getCurrentPageNum: async () => mockYes(0),
    createElement: async () => mockYes({type: 700}),
    reloadFile: async () => mockYes(),
    convertElement2Sticker: async (p: {elements: El[]}) => {
      mockNote.stickers.push(p.elements.map(e => ({...e})));
      return mockYes();
    },
    // As on the device: the sticker lands in the middle of the page, on the open layer, and stays selected.
    insertSticker: async () => {
      const lines = mockNote.stickers[mockNote.stickers.length - 1];
      const b = mockExtents(lines);
      const dx = Math.round(960 - (b.left + b.right) / 2);
      const dy = Math.round(1280 - (b.top + b.bottom) / 2);
      const open = mockNote.layers.find(l => l.isCurrentLayer)!.layerId;
      mockNote.held = lines.map(e => ({...mockMoved(e, p => ({x: p.x + dx, y: p.y + dy})), layerNum: open, numInPage: mockNote.next++}));
      mockNote.page = [...mockNote.page, ...mockNote.held];
      mockNote.box = {left: Math.floor(b.left + dx - 8), top: Math.floor(b.top + dy - 8), right: Math.ceil(b.right + dx + 8), bottom: Math.ceil(b.bottom + dy + 8)};
      return mockYes();
    },
    getLassoRect: async () => mockYes(mockNote.box),
    resizeLassoRect: async (to: Rect) => {
      const box = mockNote.box!;
      const sx = (to.right - to.left) / (box.right - box.left);
      const sy = (to.bottom - to.top) / (box.bottom - box.top);
      const moved = mockNote.held!.map(e => mockMoved(e, p => ({x: to.left + (p.x - box.left) * sx, y: to.top + (p.y - box.top) * sy})));
      mockNote.page = mockNote.page.map(e => moved.find(m => m.numInPage === e.numInPage) ?? e);
      mockNote.held = moved;
      mockNote.box = to;
      return mockYes();
    },
    setLassoBoxState: async () => {
      mockNote.held = null;
      return mockYes();
    },
    // Every line of these tests lies on the open layer, so the lasso takes what lies in its rectangle there.
    lassoElements: async (r: Rect) => {
      const open = mockNote.layers.find(l => l.isCurrentLayer)!.layerId;
      mockNote.held = mockNote.page.filter(e => e.layerNum === open && e.geometry.points.every(p => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom));
      mockNote.box = r;
      return mockYes();
    },
    getLassoElements: async () => mockYes(mockNote.held),
    deleteLassoElements: async () => {
      mockNote.page = mockNote.page.filter(e => !mockNote.held!.some(h => h.numInPage === e.numInPage));
      mockNote.held = null;
      return mockYes();
    },
  },
  PluginFileAPI: {
    getLayers: async () => mockYes([...mockNote.layers, BACKGROUND]),
    sortLayers: async (_f: string, _p: number, ids: number[]) => {
      mockNote.layers = ids.map(id => mockNote.layers.find(l => l.layerId === id)!);
      return mockYes();
    },
    modifyLayers: async (_f: string, _p: number, layers: StandInLayer[]) => {
      mockNote.layers = layers.filter(l => l.layerId >= 0);
      return mockYes();
    },
    getElements: async () => mockYes(mockNote.page),
  },
}));

jest.mock('../src/supernote', () => {
  const actual = jest.requireActual('../src/supernote');
  const {applyPageStrokes, emptyGrid} = jest.requireActual('../src/pixels');
  const read = () =>
    mockNote.page.map((el, ref) => ({ref, el, points: el.geometry.points, white: el.geometry.penColor === 254, order: ref, straight: true, widthPx: el.geometry.penWidth / 96}));
  return {
    ...actual,
    closeScreen: jest.fn(),
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readCurrentPage: async () => ({filePath: '/Note/a.note', page: 0, size: SIZE}),
    readLassoBox: async () => null,
    saveNote: async () => {},
    readLayers: async () => [...mockNote.layers, BACKGROUND].map(l => ({layerId: l.layerId, name: l.name})),
    readOwnElements: async () => mockNote.page,
    readOwnList: async () => ({own: mockNote.page, list: mockNote.page}),
    readPageElements: async () => read(),
    makePagePicture: async () => 'file:///page.png',
    readTemplateMap: async () => {
      const boxes = ROWS.flatMap(([top, bottom]) => [
        {left: 131, top, right: 1789, bottom: top + 8},
        {left: 131, top: bottom - 8, right: 1789, bottom},
        {left: 131, top, right: 139, bottom},
        {left: 1781, top, right: 1789, bottom},
      ]);
      const corners = (r: Rect) => [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}];
      const strokes = boxes.flatMap(r => corners(r).map((a, i) => ({points: [a, corners(r)[(i + 1) % 4]], white: false, order: i, straight: true, widthPx: 6})));
      const pixels = {ink: (x: number, y: number) => boxes.some(r => (x >= r.left && x < r.right && y >= r.top && y < r.bottom))};
      return {map: applyPageStrokes(emptyGrid(SIZE), strokes).walls, pixels, note: null, timings: null};
    },
  };
});

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';
import {isGapLine, oldBorderWarning, readTag} from '../src/plan';

const realSetTimeout = globalThis.setTimeout;
beforeAll(() => {
  // The waits of Draw for the Supernote and the pause before the page closes are not waited out.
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
    await new Promise<void>(resolve => realSetTimeout(() => resolve(), 60));
  });
const texts = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat().join('')).join(' | ');
const button = (label: string) =>
  tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label) ?? tree.root.findAllByType(Pressable).find(p => p.findAllByType(Text).some(t => t.props.children === label))!;
const press = async (label: string) => {
  expect([label, !!button(label).props.disabled]).toEqual([label, false]);
  await act(async () => {
    await button(label).props.onPress();
  });
  await settle();
};
const layPicture = () => {
  for (const area of tree.root.findAllByType(View).filter(v => v.props.onLayout && v.props.style?.alignItems === 'center')) {
    act(() => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
  }
};
/** The ticked layers, read from the Panel layers row of Page set-up (the working page shows only the margins there). */
const panelLayers = async () => {
  await press('Page set-up');
  const shown = tree.root.findAll(n => n.props.testID === 'panel-layers-value' && typeof n.type === 'string')[0].props.children as string;
  await press('Back');
  // The picture is made again on the way back, so it is laid out again.
  layPicture();
  return shown;
};
const open = async () => {
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
  await settle();
  layPicture();
  const img = tree.root.findAllByType(Image)[0];
  if (img?.props.onLoad) {
    act(() => img.props.onLoad());
  }
  await press('Layer');
};

it('after Start again and Draw, the next opening has Draw on, and it lays every border and the white and puts Panels on top (TASK-0126, TASK-0128)', async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  // Panels lies under Main Layer, and holds one line of this plugin from an earlier Draw.
  mockNote.layers = [
    {layerId: 0, name: 'Main Layer', isCurrentLayer: true, isVisible: true},
    {layerId: 1, name: 'Panels', isCurrentLayer: false, isVisible: true},
  ];
  mockNote.page = [
    {numInPage: 1, layerNum: 1, userData: 'cp1|aaaaaa|b1', type: 700, geometry: {type: 'straightLine', points: [{x: 131, y: 60}, {x: 1789, y: 60}], penColor: 0, penWidth: 576}},
  ];

  await open();
  await press('Start again');
  await press('Draw');
  expect(mockNote.page).toEqual([]);
  act(() => tree.unmount());

  await open();
  expect(texts()).toContain('Draw puts every border of this page on Panels.');
  expect(mockNote.stickers).toHaveLength(0);
  await press('Draw');
  const sticker = mockNote.stickers[mockNote.stickers.length - 1];
  const borders = sticker.filter(e => /^b[0-9]+$/.test(readTag(e.userData)?.part ?? ''));
  const white = sticker.filter(e => isGapLine(e.userData));
  // Four sides of each of the four rows.
  expect(borders).toHaveLength(16);
  expect(white.length).toBeGreaterThan(0);
  expect(mockNote.layers.map(l => l.name)).toEqual(['Panels', 'Main Layer']);
  expect(mockNote.page.filter(e => e.layerNum === 1)).toHaveLength(sticker.length);
  act(() => tree.unmount());
});

const tap = async (p: Point) => {
  const pic = tree.root.findAllByType(Pressable).find(x => x.props.style?.width === 960)!;
  act(() => pic.props.onPress({nativeEvent: {locationX: p.x / 2, locationY: p.y / 2}}));
  await settle();
};
const band = () =>
  tree.root
    .findAll(n => n.props.testID === 'status-band' && typeof n.type === 'string')[0]
    .findAllByType(Text)
    .map(t => [t.props.children].flat().join(''))
    .join(' ');

it('a page with panels in its template, drawn with "Layer on top", merged and drawn again, opens with the merged panel as one (TASK-0131)', async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockNote.layers = [
    {layerId: 0, name: 'Main Layer', isCurrentLayer: true, isVisible: true},
    {layerId: 1, name: 'Panels', isCurrentLayer: false, isVisible: true},
  ];
  mockNote.page = [];
  mockNote.stickers = [];
  await open();
  await press('Draw');
  act(() => tree.unmount());

  await open();
  // The mark of that Draw says the layer holds every border: it alone is ticked.
  expect(await panelLayers()).toBe('Panels');
  await tap({x: 960, y: 375});
  await tap({x: 960, y: 974});
  await press('Merge');
  // The template still holds the two borders between the merged rows, so the band says so before Draw.
  expect(band()).toContain(oldBorderWarning({template: true, layers: []}));
  const before = mockNote.stickers.length;
  await press('Draw');
  // No white inside the merged panel: nothing white Draw laid crosses the old borders inside it.
  const laid = mockNote.stickers.slice(before).flat();
  const inside = laid.filter(e => e.geometry.penColor === 254 && /^w[0-9]+$/.test(readTag(e.userData)?.part ?? ''));
  expect(inside).toEqual([]);
  act(() => tree.unmount());

  await open();
  expect(await panelLayers()).toBe('Panels');
  await press('Select all');
  expect(texts()).toContain('3 panels selected');
  act(() => tree.unmount());
});
