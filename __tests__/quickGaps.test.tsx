/**
 * TASK-0162 on the working page: quick taps on − and + of a gap are one step, and nothing is lost when Draw or another button
 * comes first. A margin or gap set for this page is not written to settings.json (TASK-0166). What a start of the plugin reads from the file is in settingsFromTheApp.test.tsx. No Supernote is needed.
 * @format
 */
import React from 'react';
import {Pressable, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {untilDue, watchTimers} from '../testing/untilDue';
import type {Point, Rect} from '../src/geometry';
import {fieldNamed, fieldValue, openField} from '../testing/fields';

type El = {
  numInPage: number;
  layerNum: number;
  userData: string;
  type: number;
  geometry: {
    type: string;
    points: Point[];
    penColor: number;
    penWidth: number;
  };
};
type StandInLayer = {
  layerId: number;
  name: string;
  isCurrentLayer: boolean;
  isVisible: boolean;
};

// The values for new pages: lines on a layer and gaps of 48 px, what the steps before each test set on the page too.
const mockFile = {
  text: JSON.stringify({version: 1, drawAs: 'lines', gaps: {sideBySide: 48, stacked: 48}}) as string | null,
};
const SIZE = {width: 1920, height: 2560};
/** The page's template has no panels: the page opens with the area inside the margins selected. */
const ROWS: [number, number][] = [];
const BACKGROUND = {
  layerId: -1,
  name: 'Background Layer',
  isCurrentLayer: false,
  isVisible: true,
};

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
const mockMoved = (e: El, f: (p: Point) => Point): El => ({
  ...e,
  geometry: {...e.geometry, points: e.geometry.points.map(f)},
});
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
      mockNote.held = lines.map(e => ({
        ...mockMoved(e, p => ({x: p.x + dx, y: p.y + dy})),
        layerNum: open,
        numInPage: mockNote.next++,
      }));
      mockNote.page = [...mockNote.page, ...mockNote.held];
      mockNote.box = {
        left: Math.floor(b.left + dx - 8),
        top: Math.floor(b.top + dy - 8),
        right: Math.ceil(b.right + dx + 8),
        bottom: Math.ceil(b.bottom + dy + 8),
      };
      return mockYes();
    },
    getLassoRect: async () => mockYes(mockNote.box),
    resizeLassoRect: async (to: Rect) => {
      const box = mockNote.box!;
      const sx = (to.right - to.left) / (box.right - box.left);
      const sy = (to.bottom - to.top) / (box.bottom - box.top);
      const moved = mockNote.held!.map(e =>
        mockMoved(e, p => ({
          x: to.left + (p.x - box.left) * sx,
          y: to.top + (p.y - box.top) * sy,
        })),
      );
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
    mockNote.page.map((el, ref) => ({
      ref,
      el,
      points: el.geometry.points,
      white: el.geometry.penColor === 254,
      order: ref,
      straight: true,
      widthPx: el.geometry.penWidth / 96,
    }));
  return {
    ...actual,
    closeScreen: jest.fn(),
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readSettingsText: jest.fn(async () => mockFile.text),
    writeSettingsText: jest.fn(async (text: string) => {
      mockFile.text = text;
    }),
    readCurrentPage: async () => ({
      filePath: '/Note/a.note',
      page: 0,
      size: SIZE,
    }),
    readLassoBox: async () => null,
    saveNote: async () => {},
    readLayers: async () =>
      [...mockNote.layers, BACKGROUND].map(l => ({
        layerId: l.layerId,
        name: l.name,
      })),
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
      const corners = (r: Rect) => [
        {x: r.left, y: r.top},
        {x: r.right, y: r.top},
        {x: r.right, y: r.bottom},
        {x: r.left, y: r.bottom},
      ];
      const strokes = boxes.flatMap(r =>
        corners(r).map((a, i) => ({
          points: [a, corners(r)[(i + 1) % 4]],
          white: false,
          order: i,
          straight: true,
          widthPx: 6,
        })),
      );
      const pixels = {
        ink: (x: number, y: number) => boxes.some(r => x >= r.left && x < r.right && y >= r.top && y < r.bottom),
      };
      return {
        map: applyPageStrokes(emptyGrid(SIZE), strokes).walls,
        pixels,
        note: null,
        timings: null,
      };
    },
  };
});

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';
import {QUICK_PICK_PAUSE_MS} from '../src/quickPick';
import {GAPS_STAY_MESSAGE} from '../src/plan';
import {readSettings} from '../src/settings';

// Before the pause is taken over below: the timers that still run are noted, so that no test sleeps for them.
watchTimers(30);
const realSetTimeout = globalThis.setTimeout;
/** The pause of the quick taps is run by hand; the waits of Draw for the Supernote are not waited out. */
let pauses: (() => void)[] = [];
beforeAll(() => {
  const start = realSetTimeout as unknown as (...args: unknown[]) => unknown;
  globalThis.setTimeout = ((run: () => void, ms?: number, ...rest: unknown[]) => {
    if (ms === QUICK_PICK_PAUSE_MS) {
      pauses.push(run);
      return 0;
    }
    return start(run, ms && ms >= 100 && ms < 30_000 ? 1 : ms, ...rest);
  }) as unknown as typeof setTimeout;
});
afterAll(() => {
  globalThis.setTimeout = realSetTimeout;
});

let tree: TestRenderer.ReactTestRenderer;
const settle = async () => {
  await act(async () => {
    for (let i = 0; i < 400; i++) {
      await Promise.resolve();
    }
  });
  await untilDue(act);
};
const texts = () =>
  tree.root
    .findAllByType(Text)
    .map(t => [t.props.children].flat().join(''))
    .join(' | ');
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
    act(() =>
      area.props.onLayout({
        nativeEvent: {layout: {width: 960, height: 1280}},
      }),
    );
  }
};
const field = (name: string) => fieldNamed(tree.root, name)!;
const value = (name: string) => fieldValue(tree.root, name);
const typeOnly = async (name: string, text: string) => {
  openField(tree.root, name);
  act(() => field(name).props.onChangeText(text));
  await settle();
};
const type = async (name: string, text: string) => {
  await typeOnly(name, text);
  act(() => field(name).props.onSubmitEditing());
  await settle();
};
const pauseOver = async () => {
  const run = pauses.pop();
  pauses = [];
  act(() => run?.());
  await settle();
};
const saved = () => readSettings(mockFile.text);
/** The plugin's button: the working page opens. */
const openPage = async () => {
  act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
  await settle();
  layPicture();
};

beforeEach(async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockNote.layers = [
    {layerId: 1, name: 'Panels', isCurrentLayer: false, isVisible: true},
    {layerId: 0, name: 'Main Layer', isCurrentLayer: true, isVisible: true},
  ];
  mockNote.page = [];
  mockNote.stickers = [];
  mockNote.held = null;
  pauses = [];
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  await settle();
  await openPage();
  // The settings are kept while the plugin runs: each test starts on 48 px.
  await type('Vertical gap', '48');
  await type('Horizontal gap', '48');
  // Draw draws lines on a layer.
  await press('Layer');
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
});

/** The gap between the two black borders in the middle of the page, as Draw put them in. */
const drawnGap = () => {
  const lines = mockNote.stickers[mockNote.stickers.length - 1].filter(e => e.geometry.penColor !== 254 && e.geometry.points[0].x === e.geometry.points[1].x);
  const middle = lines
    .map(e => e.geometry.points[0].x)
    .filter(x => x > 200 && x < 1700)
    .sort((a, b) => a - b);
  return middle[middle.length - 1] - middle[0];
};
const planned = () => tree.root.findAll(n => n.props.testID === 'planned-black' && typeof n.type === 'string').length;

it('quick taps show at once, and are planned once, after the pause, as one step that one Undo takes back', async () => {
  await press('Grid');
  await press('Columns +');
  const lines = planned();
  await type('Vertical gap', '40');
  expect(value('Vertical gap')).toBe('40 px');
  await press('Vertical gap +');
  await press('Vertical gap +');
  await press('Vertical gap +');
  expect(value('Vertical gap')).toBe('43 px');
  await pauseOver();
  // A gap for this page is not the gap for new pages (TASK-0166).
  expect(saved().gaps?.sideBySide).toBe(48);
  expect(planned()).toBe(lines);
  await press('Undo');
  expect(value('Vertical gap')).toBe('40 px');
});

it('Draw before the pause is over plans the waiting gap first, and draws it', async () => {
  await press('Grid');
  await press('Columns +');
  await press('Vertical gap −');
  await press('Draw');
  await settle();
  expect(drawnGap()).toBe(47);
});

it('another button before the pause is over acts on the gap picked', async () => {
  await press('Grid');
  await press('Columns +');
  await press('Vertical gap +');
  await press('Undo');
  // Undo took back the gap, not the Grid before it.
  expect(value('Vertical gap')).toBe('48 px');
  expect(planned()).toBeGreaterThan(0);
});

it('panels on the page: the rows show their gap, and a pick changes it for the selected ones (TASK-0218)', async () => {
  // Two panels on top of each other, whose borders lie 68 px apart.
  ROWS.push([131, 1200], [1260, 2429]);
  try {
    await press('Cancel');
    await openPage();
    await type('Horizontal gap', '50');
    await press('Select all');
    expect(value('Horizontal gap')).toBe('68 px');
    await type('Horizontal gap', '80');
    expect(value('Horizontal gap')).toBe('80 px');
    await press('Undo');
    expect(value('Horizontal gap')).toBe('68 px');
  } finally {
    ROWS.length = 0;
  }
});

it('a gap beside the selected panels that no pick reaches is said in the band, and the number counts for new lines (TASK-0220)', async () => {
  // Two panels on top of each other, 128 px apart: too far to be one gap.
  ROWS.push([131, 1140], [1260, 2429]);
  try {
    await press('Cancel');
    await openPage();
    await press('Select all');
    await type('Horizontal gap', '80');
    expect(texts()).toContain(GAPS_STAY_MESSAGE);
    expect(value('Horizontal gap')).toBe('80 px');
  } finally {
    ROWS.length = 0;
  }
});

it('a number typed in the column counts when Draw is tapped with the keyboard still open', async () => {
  await press('Grid');
  await press('Columns +');
  await typeOnly('Vertical gap', '61');
  await press('Draw');
  // The gap is planned in a frame of its own, and Draw runs after it.
  await settle();
  expect(drawnGap()).toBe(61);
});

it('margins and gaps typed, stepped and waiting for this page are not written, and the next empty page starts with the values for new pages (TASK-0166)', async () => {
  const before = mockFile.text;
  await press('Page set-up');
  await type('Top margin', '137');
  await press('Left margin −');
  await typeOnly('Right margin', '49');
  // Back with the keyboard still open: the page is left.
  await press('Back');
  await type('Horizontal gap', '49');
  await press('Vertical gap +');
  // Closed before the pause is over.
  await press('Cancel');
  expect(mockFile.text).toBe(before);

  await openPage();
  expect([value('Vertical gap'), value('Horizontal gap')]).toEqual(['48 px', '48 px']);
  await press('Page set-up');
  expect(['Top', 'Left', 'Bottom', 'Right'].map(s => value(s + ' margin'))).toEqual(['120 px', '120 px', '120 px', '120 px']);
  await press('Back');
});

it('a gap still waiting when the plugin is taken away is not written', async () => {
  await press('Vertical gap −');
  const before = mockFile.text;
  act(() => tree.unmount());
  await settle();
  expect(mockFile.text).toBe(before);
});

it('"Use for new pages" copies this page\'s margin to new pages, changes no line, and is grey only while the columns are the same and nothing is planned', async () => {
  await press('Page set-up');
  const grey = () => tree.root.findAll(n => n.props.testID === 'use-for-new-pages' && typeof n.type === 'string')[0].findAllByType(Pressable).length === 0;
  expect(grey()).toBe(true);
  await press('Back');
  await press('Grid');
  await press('Columns +');
  await press('Rows +');
  const lines = planned();
  await press('Page set-up');
  await type('Top margin', '137');
  // A margin for this page is not the margin for new pages (TASK-0166).
  expect([value('Top margin, new pages'), grey()]).toEqual(['120 px', false]);
  await type('Top margin, new pages', '200');
  expect([value('Top margin'), grey()]).toEqual(['137 px', false]);
  await press('Use for new pages');
  expect(texts()).toContain("New pages now start with this page's values.");
  // Something is planned, so the button stays on also with equal columns (TASK-0164).
  expect([value('Top margin, new pages'), grey()]).toEqual(['137 px', false]);
  expect(saved().margins?.top).toBe(137);
  await press('Back');
  expect(planned()).toBe(lines);
});

it('a margin for new pages typed with the keyboard still open is written when Page set-up is left', async () => {
  await press('Page set-up');
  await typeOnly('Bottom margin, new pages', '57');
  await press('Back');
  expect(saved().margins?.bottom).toBe(57);
});
