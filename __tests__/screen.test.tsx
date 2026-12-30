/** Drives the real working page, Page set-up, the layouts, the Panel layers and the Clear page with a stand-in for the device: no Supernote is needed. */

import {inParts} from '../testing/inParts';
import React from 'react';
import {DeviceEventEmitter, Dimensions, Image, Pressable, ScrollView, Text, TextInput, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {untilDue, watchTimers} from '../testing/untilDue';
import type {PageLines, PlannedChange} from '../src/edits';
import {BAND_HEIGHT} from '../src/Look';
import type {Point, Rect} from '../src/geometry';
import type {ReadElement} from '../src/panels';
import type {DrawPlanReport, Layer} from '../src/plan';

let mockPress: ((e: {id: number}) => void) | null = null;
jest.mock('../src/pageNumbers', () => require('../testing/asLastSet').asLastSet());
/** The plugin's store of the values for new pages, kept here by the stand-in below. */
type Store = {changed: (name: 'drawAs') => void};
jest.mock('../src/settings', () => {
  const real = jest.requireActual('../src/settings');
  return {
    ...real,
    createSettingsStore: (...args: unknown[]) => {
      const store = real.createSettingsStore(...args);
      (globalThis as {testStore?: unknown}).testStore = store;
      return store;
    },
  };
});
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
      mockPress = l.onButtonPress;
      return {remove: () => {}};
    },
  },
}));

const LAYERS: Layer[] = [
  {layerId: 2, name: 'Panels'},
  {layerId: 1, name: 'Sketch'},
  {layerId: 0, name: 'Main Layer'},
  {layerId: -1, name: 'Background Layer'},
];

const mockDevice = {
  picture: 'file:///page.png' as string | null,
  templateNote: null as string | null,
  /** Rectangles the page's template draws, as the template read finds them; none by default. */
  templateRects: [] as Rect[],
  linesFail: false,
  pageFail: false,
  /** The page of the note that is open, from 0. */
  pageIndex: 0,
  /** The Page choice of each template run. */
  templates: [] as string[],
  /** The background of the picture in each template run. */
  backgrounds: [] as (string | undefined)[],
  /** The user's border lines the last Draw with "Template" named (TASK-0130). */
  borders: [] as unknown[],
  /** What the read for "Update this page" answers; null as when the read fails, so it stays offered. */
  templateFacts: null as {items: {type: number; numInPage: number; layerNum: number; pointCount?: number; contourCount?: number}[]; keyWords: number} | null,
  /** The number of the old page that "Update this page" kept, as the run reports it (TASK-0112). */
  oldPageNumber: null as number | null,
  layers: LAYERS as Layer[],
  elements: [] as ReadElement[],
  templateReads: 0,
  elementReads: 0,
  pageReads: 0,
  /** Each call of drawPlan: the planned changes and the options. */
  draws: [] as {changes: PlannedChange[]; opts: {layer: unknown; edgeLayers: number[]; margin?: number}}[],
  /** What drawPlan answers; by default everything went in as one sticker, so one undo takes it away. */
  report: null as ((changes: PlannedChange[]) => DrawPlanReport) | null,
  /** When set, the read of the page's lines waits for this promise, so a tap can come before the walls are built. */
  elementsGate: null as Promise<void> | null,
  /** The device calls of the opening, in the order they were made, with what the page told each one (TASK-0092). */
  calls: [] as string[],
  /** When set, the opening's save, the picture and the template read wait for these promises. */
  saveGate: null as Promise<void> | null,
  pictureGate: null as Promise<void> | null,
  templateGate: null as Promise<void> | null,
  saveFails: false,
  /** Called when the page is read, as the read starts. */
  onPageRead: null as (() => void) | null,
  /**
   * How the stand-in answers calls that overlap (TASK-0092). `mostAtOnce` counts the calls that ran at once while they were
   * answered one at a time; `refused` names the calls refused because another one ran. 'side by side': each call runs at once, as before. 'one at a
   * time': a call waits until the call before it has answered. 'refused when busy': a call made while another runs fails
   * the way the real call fails.
   */
  overlap: 'side by side' as 'side by side' | 'one at a time' | 'refused when busy',
  queue: Promise.resolve() as Promise<void>,
  running: 0,
  mostAtOnce: 0,
  refused: [] as string[],
  /** When set, each Draw waits for this promise, so a test can look at the page while Draw runs. */
  drawGate: null as Promise<void> | null,
  /** The saved templates MyStyle/Comic Panels lists, and what each save and each added page asked for (TASK-0122). */
  templateFiles: [] as string[],
  saved: [] as {name: string; ticks: unknown; changes: unknown[]; preview: boolean}[],
  added: [] as {page: number; template: string}[],
};

jest.mock('../src/supernote', () => {
  const {emptyGrid} = jest.requireActual('../src/pixels');
  /** One call of the device, answered as `mockDevice.overlap` says; `busy` is what the real call does when it fails. */
  const deviceCall = async <T,>(name: string, work: () => Promise<T>, busy: () => T): Promise<T> => {
    if (mockDevice.overlap === 'refused when busy' && mockDevice.running > 0) {
      mockDevice.refused.push(name);
      return busy();
    }
    let done = () => {};
    const before = mockDevice.queue;
    if (mockDevice.overlap === 'one at a time') {
      mockDevice.queue = new Promise<void>(resolve => {
        done = resolve;
      });
      await before;
    }
    mockDevice.running++;
    if (mockDevice.overlap === 'one at a time') {
      mockDevice.mostAtOnce = Math.max(mockDevice.mostAtOnce, mockDevice.running);
    }
    try {
      return await work();
    } finally {
      mockDevice.running--;
      done();
    }
  };
  const notListed = () => {
    throw new Error('The Supernote did not list what is on the page.');
  };
  return {
    closeScreen: jest.fn(),
    readKeyWordCount: async () => mockDevice.templateFacts?.keyWords ?? 0,
    askUnfinished: async () => false,
    showScreen: async () => true,
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readCurrentPage: async () => {
      mockDevice.calls.push('readCurrentPage');
      mockDevice.onPageRead?.();
      return deviceCall(
        'readCurrentPage',
        async () => {
          if (mockDevice.pageFail) {
            throw new Error('The page could not be read.');
          }
          return {filePath: '/a.note', page: mockDevice.pageIndex, size: {width: 1920, height: 2560}};
        },
        () => {
          throw new Error('The page could not be read.');
        },
      );
    },
    readLayers: async (_page: unknown, saved?: boolean) => {
      mockDevice.calls.push('readLayers' + (saved ? ' saved' : ''));
      return deviceCall(
        'readLayers',
        async () => mockDevice.layers,
        () => {
          throw new Error('The Supernote did not list the layers of this page.');
        },
      );
    },
    readOwnElements: async () => mockDevice.elements.map(r => r.el),
    // As on the device, the page is listed by readOwnList, and readPageElements lists it again only when it is given no list.
    readOwnList: async (_page: unknown, saved?: boolean) => {
      mockDevice.calls.push('readOwnList' + (saved ? ' saved' : ''));
      return deviceCall(
        'readOwnList',
        async () => {
          if (mockDevice.linesFail) {
            notListed();
          }
          return {own: mockDevice.elements.map(r => r.el), list: mockDevice.elements.map(r => r.el)};
        },
        notListed,
      );
    },
    saveNote: async () => {
      mockDevice.calls.push('saveNote');
      return deviceCall(
        'saveNote',
        async () => {
          if (mockDevice.saveGate) {
            await mockDevice.saveGate;
          }
          if (mockDevice.saveFails) {
            throw new Error('Could not save the note first, so nothing was changed.');
          }
          mockDevice.calls.push('saved');
        },
        () => {
          throw new Error('Could not save the note first, so nothing was changed.');
        },
      );
    },
    readPageElements: async (_page: unknown, listed?: unknown[]) => {
      mockDevice.calls.push('readPageElements' + (listed ? ' listed' : ''));
      mockDevice.elementReads++;
      if (mockDevice.elementsGate) {
        await mockDevice.elementsGate;
      }
      if (listed) {
        return mockDevice.elements;
      }
      return deviceCall(
        'readPageElements',
        async () => {
          if (mockDevice.linesFail) {
            notListed();
          }
          return mockDevice.elements;
        },
        notListed,
      );
    },
    readTemplateMap: async (page: {size: unknown}, saved?: boolean) => {
      mockDevice.calls.push('readTemplateMap' + (saved ? ' saved' : ''));
      mockDevice.templateReads++;
      return deviceCall(
        'readTemplateMap',
        async () => {
          if (mockDevice.templateGate) {
            await mockDevice.templateGate;
          }
          if (mockDevice.templateNote) {
            return {map: null, note: mockDevice.templateNote, timings: null};
          }
          const {applyPageStrokes} = jest.requireActual('../src/pixels');
          const corners = (r: Rect) => [{x: r.left, y: r.top}, {x: r.right, y: r.top}, {x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}];
          const strokes = mockDevice.templateRects.flatMap(r => corners(r).map((a, i) => ({points: [a, corners(r)[(i + 1) % 4]], white: false, order: i, straight: true, widthPx: 6})));
          return {map: strokes.length > 0 ? applyPageStrokes(emptyGrid(page.size), strokes).walls : emptyGrid(page.size), note: null, timings: null};
        },
        () => ({map: null, note: 'The template could not be read.', timings: null}),
      );
    },
    makePagePicture: async (_page: unknown, saved?: boolean) => {
      mockDevice.calls.push('makePagePicture' + (saved ? ' saved' : ''));
      return deviceCall(
        'makePagePicture',
        async () => {
          if (mockDevice.pictureGate) {
            await mockDevice.pictureGate;
          }
          mockDevice.calls.push('picture made');
          return mockDevice.picture;
        },
        () => null,
      );
    },
    readTemplateFacts: async (page: {page: number}) => {
      mockDevice.calls.push('readTemplateFacts ' + page.page);
      return deviceCall('readTemplateFacts', async () => mockDevice.templateFacts, () => null);
    },
    makePageTemplate: async (_page: unknown, choices: {name: string; page: string}, _layers: unknown, background?: string, opts?: {borders?: unknown[]}) => {
      mockDevice.templates.push(choices.page);
      mockDevice.borders = opts?.borders ?? [];
      mockDevice.backgrounds.push(background);
      return {outcome: 'done', name: choices.name, saved: true, page: choices.page, pageNumber: null, oldPageNumber: mockDevice.oldPageNumber, failedStep: null};
    },
    makeSavedTemplate: async (_page: unknown, o: {name: string; ticks: unknown; changes: unknown[]; preview: boolean}) => {
      mockDevice.saved.push({name: o.name, ticks: o.ticks, changes: o.changes, preview: o.preview});
      return {outcome: 'done', name: o.name, saved: !o.preview, page: 'none', failedStep: null, picture: o.preview ? '/plugin/template.png' : undefined};
    },
    templateFilesDevice: {
      ask: async () => true,
      permit: async () => true,
      permitDelete: async () => true,
      exists: async () => true,
      listFiles: async () => mockDevice.templateFiles.map(n => '/storage/emulated/0/MyStyle/Comic Panels/' + n + '.png'),
      modified: async (paths: string[]) => paths.map(() => null),
      saveNote: async () => true,
      pageCount: async () => 3 + mockDevice.added.length,
      insertPage: async (_note: string, page: number, template: string) => {
        mockDevice.added.push({page, template});
        return true;
      },
      reload: async () => true,
      wait: async () => {},
      log: () => {},
    },
    timed: (_label: string, run: () => unknown) => run(),
    readPageItems: async () => {
      mockDevice.pageReads++;
      const {toItem: itemOf} = jest.requireActual('../src/clear');
      return {items: mockDevice.elements.map(r => itemOf(r.el, r.points, new Set(), (r as {contours?: unknown}).contours)), total: mockDevice.elements.length, elements: []};
    },
    drawPlan: async (_page: unknown, changes: PlannedChange[], opts: {layer: unknown; edgeLayers: number[]; margin?: number}) => {
      mockDevice.draws.push({changes, opts});
      if (mockDevice.drawGate) {
        await mockDevice.drawGate;
      }
      if (mockDevice.report) {
        return mockDevice.report(changes);
      }
      return {
        outcome: 'drawn',
        blackLines: 2,
        whiteMarks: 2,
        inserted: 4,
        clears: 0,
        removed: 0,
        oldLines: 0,
        oldRemoved: 0,
        oldKept: null,
        recounts: [],
        layerName: 'Panels',
        layerId: 2,
        layerCreated: false,
        reloaded: false,
        totalMs: 1,
        undo: 'works',
        refusedStep: null,
        lassoHeld: null,
        leftOnLayer: false,
      };
    },
  };
});

import App from '../App';
import type {CellGrid} from '../src/pixels';
import {BUTTON_COMIC_PANELS, BUTTON_PANEL} from '../src/buttons';
import {GRID_MAX, LAYOUTS} from '../src/layouts';
import {LAYER_ON_TOP_SENTENCE, LAYER_STAYS_SENTENCE} from '../src/drawWhite';
import {CANNOT_UNDO_MESSAGE, LINES_ONLY_MESSAGE, updateBlockers, updateRefusal, bandRefusal, TEMPLATE_PAGE_REPLACED_WARNING, TEMPLATE_PAGE_REPLACED, OLD_BACKGROUND_OUT_MESSAGE, HIDDEN_TEMPLATE_REFUSAL, thinBorderLine, keyWordsWarning, unfinishedRunText} from '../src/template';
import {StatusBand} from '../src/Look';
import {TEMPLATE_PAGE_ADDED, TEMPLATE_PAGE_WARNING} from '../src/plan';
import {TOOL_GROUPS, TOOL_NAMES} from '../src/ToolBar';
import {TOOLS_HEIGHT} from '../src/Tools';
import {MIN_PANEL_PX, plannedLines} from '../src/edits';
import {PlannedLinesView} from '../src/PlannedLines';
import {
  BORDER_WIDTHS,
  addLineBand,
  LINE_NO_PANEL_ANY_MESSAGE,
  CLEAR_PAGE_NOTE,
  CLEAR_TICK_MESSAGE,
  DEFAULT_BORDER_WIDTH,
  DRAW_PAGE_CHANGED_MESSAGE,
  GAP_TOO_NARROW_MESSAGE,
  LINE_WIDTHS,
  MIXED_LABEL,
  NOTHING_TICKED_MESSAGE,
  NO_PANEL_THERE_MESSAGE,
  noUndoWarning,
  OUTER_LINE_MESSAGE,
  PANEL_SEARCH_MESSAGE,
  READING_PAGE_MESSAGE,
  SLANTED_SPOT_MESSAGE,
  STROKES_UNREADABLE_MESSAGE,
  TEMPLATE_UNREADABLE_MESSAGE,
  WORKING_OUT_MESSAGE,
  BORDER_NOT_HELD_MESSAGE,
  oldBorderWarning,
  moveTooNarrowLine,
  MOVE_INTO_PANEL_MESSAGE,
  MOVE_NOT_ALONE_MESSAGE,
  MOVE_PAST_EDGE_MESSAGE,
  OUTER_SLANT_SIDES_MESSAGE,
  layersVerdict,
  lineTooNarrowLine,
} from '../src/plan';
import {MainPagePicture} from '../src/MainPagePicture';
import type {LineAsk} from '../src/requests';
import {closeScreen, setProgressListener} from '../src/supernote';
import * as requests from '../src/requests';
import * as fastWalls from '../src/fastWalls';
import * as pixels from '../src/pixels';
import {LineGrips, PEN_PAINT_MS, penPaints} from '../src/LineGrips';
import * as Requests from '../src/requests';

/** These tests take long, so they run in 4 files at the same time: this one and those that end on a number (TASK-0115). */
const it = inParts(4);

const line = (ref: number, layerNum: number, a: Point, b: Point, userData = ''): ReadElement => {
  const points = [a, b];
  return {
    ref,
    el: {type: 700, numInPage: ref, layerNum, userData, geometry: {type: 'straightLine', points, penColor: 0}} as ReadElement['el'],
    points,
    white: false,
    order: ref,
    straight: true,
  };
};
/** Four lines of a box, numbered from ref. */
const box = (ref: number, layer: number, l: number, t: number, r: number, b: number, userData = ''): ReadElement[] => [
  line(ref, layer, {x: l, y: t}, {x: r, y: t}, userData),
  line(ref + 1, layer, {x: r, y: t}, {x: r, y: b}, userData),
  line(ref + 2, layer, {x: r, y: b}, {x: l, y: b}, userData),
  line(ref + 3, layer, {x: l, y: b}, {x: l, y: t}, userData),
];
/** A freehand dark stroke, which is never a wall. */
const ink = (ref: number, layer: number, a: Point, b: Point): ReadElement => ({
  ref,
  el: {type: 0, numInPage: ref, layerNum: layer, stroke: {penColor: 0}} as ReadElement['el'],
  points: [a, b],
  white: false,
  order: ref,
  straight: false,
});

const settle = () =>
  act(async () => {
    for (let i = 0; i < 200; i++) {
      await Promise.resolve();
    }
  });
/** Lets what a tap set going run, the panel search and its frame with it, with no sleep (`testing/untilDue.ts`). */
const nothingDue = () => untilDue(act);
watchTimers(50);
const wait = (ms: number) =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(() => resolve(), ms));
  });
/*
 * After a Draw that took, the page waits CLOSE_PAUSE_MS before it closes, so the user sees the full squares. Here that pause
 * is SHORT_PAUSE_MS, so that a test with a Draw does not sit out the time (TASK-0123); no test looks at its length.
 */
const CLOSE_PAUSE_MS = 700;
const SHORT_PAUSE_MS = 1;
/*
 * The Border width drop-down gives up asking for its place after MEASURE_WAIT_MS (`src/DropDown.tsx`). Here the place is never
 * answered, so every opening of it would wait that long.
 */
const MEASURE_WAIT_MS = 150;
const realSetTimeout = globalThis.setTimeout;
beforeAll(() => {
  const start = realSetTimeout as unknown as (...args: unknown[]) => unknown;
  globalThis.setTimeout = ((run: () => void, ms?: number, ...rest: unknown[]) => start(run, ms === CLOSE_PAUSE_MS || ms === MEASURE_WAIT_MS ? SHORT_PAUSE_MS : ms, ...rest)) as unknown as typeof setTimeout;
});
afterAll(() => {
  globalThis.setTimeout = realSetTimeout;
});
/** Lets a Draw that is closing the screen finish. */
const drawClosed = () => wait(5 * SHORT_PAUSE_MS);

/*
 * The page of most tests: A and B side by side on Main Layer with one 48 px gap between them, so they are neighbours, and
 * C below A on the layer "Panels", drawn by this plugin, 200 px away from A, so A and C are not neighbours.
 */
const A = {x: 500, y: 600};
const B = {x: 1300, y: 600};
const C = {x: 500, y: 1600};
const PAGE = [...box(0, 0, 200, 200, 800, 1000), ...box(10, 0, 848, 200, 1700, 1000), ...box(40, 2, 200, 1200, 800, 2000, 'cp1|aaaaaa|p1')];

/** Twenty panels of the user's own, four across and five down, with a 40 px gap between them, on Main Layer. */
const TWENTY = Array.from({length: 20}, (_x, i) => box(100 + i * 4, 0, 140 + (i % 4) * 420, 200 + Math.floor(i / 4) * 440, 140 + (i % 4) * 420 + 380, 200 + Math.floor(i / 4) * 440 + 400)).flat();

type HostNode = {type: string; props: Record<string, unknown>; children: (HostNode | string)[] | null};
type Place = {left: number; top: number; width: number; height: number};
/**
 * The page laid out in a window, for the tests about places (TASK-0065): jest has no layout engine, so this works out the few
 * rules the page uses, which are rows, columns, flex, gap, padding, margin, border, fixed and smallest sizes, and absolute
 * places. A letter counts as 0.55 of the font size. `places` holds each view with a testID, and each row of the settings
 * column under its name. `cut` names what does not fit: a text without room, or a view past the end of the one it is in.
 * `taps` are the areas that take a tap: every Pressable and text box, by its label or its text. `texts` holds every text, and
 * `ids` every view with a testID, each with its place. A list that scrolls may be longer than its window, so its rows are
 * measured below the window too. A row that wraps puts a view that does not fit on the next line.
 */
type Named = {name: string; at: Place};
function measure(root: HostNode, width: number, height: number): {places: Record<string, Place>; cut: string[]; taps: Named[]; texts: Named[]; ids: Named[]} {
  type Style = Record<string, number | string | undefined>;
  // Each view is asked for its style and its size many times in one measuring, so they are worked out once (TASK-0164).
  const styles_ = new Map<HostNode, Style>();
  const widths_ = new Map<HostNode, number>();
  const heights_ = new Map<HostNode, Map<number, number>>();
  const styleOf = (n: HostNode): Style => {
    let s = styles_.get(n);
    if (!s) {
      s = Object.assign({}, ...[n.props.style].flat(5).filter(Boolean)) as Style;
      styles_.set(n, s);
    }
    return s;
  };
  const num = (v: unknown) => (typeof v === 'number' ? v : undefined);
  const side = (s: Style, kind: 'padding' | 'margin' | 'border', edge: 'Top' | 'Bottom' | 'Left' | 'Right') => {
    const axis = edge === 'Top' || edge === 'Bottom' ? 'Vertical' : 'Horizontal';
    const w = kind === 'border' ? 'Width' : '';
    return num(s[kind + edge + w]) ?? num(s[kind + axis + w]) ?? num(s[kind + w]) ?? 0;
  };
  const inset = (s: Style, edge: 'Top' | 'Bottom' | 'Left' | 'Right') => side(s, 'padding', edge) + side(s, 'border', edge);
  const textOf = (n: HostNode): string => (n.children ?? []).map(c => (typeof c === 'string' ? c : textOf(c))).join('');
  const kids = (n: HostNode) => (n.children ?? []).filter((c): c is HostNode => typeof c !== 'string');
  const inFlow = (n: HostNode) => styleOf(n).position !== 'absolute';
  const grows = (s: Style) => num(s.flex) ?? num(s.flexGrow) ?? 0;
  const across = (s: Style, edges: ['Left', 'Right'] | ['Top', 'Bottom']) => side(s, 'margin', edges[0]) + side(s, 'margin', edges[1]);
  const lineOf = (s: Style) => num(s.lineHeight) ?? Math.ceil((num(s.fontSize) ?? 14) * 1.2);
  const lettersOf = (n: HostNode) => textOf(n).length * (num(styleOf(n).fontSize) ?? 14) * 0.55;

  /** The width a view asks for by itself. */
  const ownWidth = (n: HostNode): number => {
    let w = widths_.get(n);
    if (w === undefined) {
      w = askedWidth(n);
      widths_.set(n, w);
    }
    return w;
  };
  const askedWidth = (n: HostNode): number => {
    const s = styleOf(n);
    const pad = inset(s, 'Left') + inset(s, 'Right');
    const list = kids(n).filter(inFlow);
    const widths = list.map(k => ownWidth(k) + across(styleOf(k), ['Left', 'Right']));
    const inside = n.type === 'Text' ? lettersOf(n) : s.flexDirection === 'row' ? widths.reduce((a, b) => a + b, 0) + (num(s.gap) ?? 0) * Math.max(0, list.length - 1) : Math.max(0, ...widths);
    return num(s.width) !== undefined ? Math.max(num(s.width)!, pad) : Math.max(num(s.minWidth) ?? 0, inside + pad);
  };
  /** The widths of the views in a row, after flex has shared out what is left. */
  const rowWidths = (s: Style, list: HostNode[], room: number): number[] => {
    const styles = list.map(styleOf);
    const base = list.map((k, i) => (num(styles[i].flex) ? 0 : ownWidth(k)));
    const margins = styles.reduce((a, k) => a + across(k, ['Left', 'Right']), 0);
    const left = room - margins - (num(s.gap) ?? 0) * Math.max(0, list.length - 1) - base.reduce((a, b) => a + b, 0);
    const all = styles.reduce((a, k) => a + grows(k), 0);
    const shrink = styles.reduce((a, k, i) => a + (num(k.flexShrink) ?? 0) * base[i], 0);
    return base.map((b, i) => (left >= 0 ? b + (all ? (left * grows(styles[i])) / all : 0) : b + (shrink ? (left * (num(styles[i].flexShrink) ?? 0) * b) / shrink : 0)));
  };
  /** The lines of a row that wraps: the views on each, with the width each asks for. */
  const wrapped = (s: Style, list: HostNode[], room: number): {view: HostNode; width: number}[][] => {
    const lines: {view: HostNode; width: number}[][] = [];
    let used = Infinity;
    for (const view of list) {
      const w = ownWidth(view);
      if (used + (num(s.gap) ?? 0) + w > room + 0.01) {
        lines.push([]);
        used = -(num(s.gap) ?? 0);
      }
      lines[lines.length - 1].push({view, width: w});
      used += (num(s.gap) ?? 0) + w;
    }
    return lines;
  };
  /** The height a view asks for at a width. */
  const ownHeight = (n: HostNode, w: number): number => {
    let at = heights_.get(n);
    if (!at) {
      at = new Map();
      heights_.set(n, at);
    }
    let h = at.get(w);
    if (h === undefined) {
      h = askedHeight(n, w);
      at.set(w, h);
    }
    return h;
  };
  const askedHeight = (n: HostNode, w: number): number => {
    const s = styleOf(n);
    const pad = inset(s, 'Top') + inset(s, 'Bottom');
    // A view is never lower than its border and padding, as in Yoga: the warning triangle is drawn from borders alone.
    if (num(s.height) !== undefined) {
      return Math.max(num(s.height)!, pad);
    }
    const room = w - inset(s, 'Left') - inset(s, 'Right');
    if (n.type === 'Text') {
      const lines = Math.min(num(n.props.numberOfLines) ?? 99, Math.max(1, Math.ceil(lettersOf(n) / Math.max(1, room))));
      return Math.max(num(s.minHeight) ?? 0, lines * lineOf(s) + pad);
    }
    const list = kids(n).filter(inFlow);
    if (s.flexWrap === 'wrap') {
      const lines = wrapped(s, list, room).map(l => Math.max(...l.map(v => ownHeight(v.view, v.width))));
      return lines.reduce((a, b) => a + b, 0) + (num(s.gap) ?? 0) * Math.max(0, lines.length - 1) + pad;
    }
    const isRow = s.flexDirection === 'row';
    const widths = isRow ? rowWidths(s, list, room) : list.map(k => num(styleOf(k).width) ?? room - across(styleOf(k), ['Left', 'Right']));
    const heights = list.map((k, i) => ownHeight(k, widths[i]) + across(styleOf(k), ['Top', 'Bottom']));
    const inside = isRow ? Math.max(0, ...heights) : heights.reduce((a, b) => a + b, 0) + (num(s.gap) ?? 0) * Math.max(0, list.length - 1);
    return Math.max(num(s.minHeight) ?? 0, inside + pad);
  };

  const places: Record<string, Place> = {};
  const cut: string[] = [];
  const taps: Named[] = [];
  const texts: Named[] = [];
  const ids: Named[] = [];
  const nameOf = (n: HostNode) => (n.props.testID === 'side-row' ? textOf(kids(n)[0]) : n.props.testID === 'main-picture' || n.props.testID === 'page-outline' ? 'picture' : (n.props.testID as string | undefined));
  const put = (n: HostNode, at: Place) => {
    const s = styleOf(n);
    const name = nameOf(n);
    if (name !== undefined && !places[name]) {
      places[name] = at;
    }
    if (name !== undefined) {
      ids.push({name, at});
    }
    if (n.type === 'Text') {
      texts.push({name: textOf(n), at});
    }
    if (typeof n.props.onClick === 'function' && n.type !== 'Text') {
      taps.push({name: (n.props.accessibilityLabel as string | undefined) ?? textOf(n), at});
    }
    if (n.type.includes('TextInput')) {
      taps.push({name: n.props.accessibilityLabel as string, at});
      return;
    }
    if (n.type === 'RCTScrollView') {
      ids.push({name: 'scroll', at});
      kids(n).forEach(k => put(k, {...at, height: ownHeight(k, at.width)}));
      return;
    }
    if (n.type === 'Text') {
      const limit = Math.min(num(n.props.numberOfLines) ?? 99, Math.floor((at.height - inset(s, 'Top') - inset(s, 'Bottom') + 0.01) / lineOf(s)));
      const room = at.width - inset(s, 'Left') - inset(s, 'Right');
      if (lettersOf(n) > limit * room + 0.01) {
        cut.push('text "' + textOf(n) + '"');
      }
      return;
    }
    const inner = {left: at.left + inset(s, 'Left'), top: at.top + inset(s, 'Top'), width: at.width - inset(s, 'Left') - inset(s, 'Right'), height: at.height - inset(s, 'Top') - inset(s, 'Bottom')};
    const list = kids(n).filter(inFlow);
    if (s.flexWrap === 'wrap') {
      let top = inner.top;
      for (const l of wrapped(s, list, inner.width)) {
        let left = inner.left;
        const high = Math.max(...l.map(v => ownHeight(v.view, v.width)));
        for (const v of l) {
          if (v.width > inner.width + 0.01) {
            cut.push(textOf(v.view) + ' is wider than its row');
          }
          put(v.view, {left, top, width: v.width, height: high});
          left += v.width + (num(s.gap) ?? 0);
        }
        top += high + (num(s.gap) ?? 0);
      }
      return;
    }
    const styles = list.map(styleOf);
    const isRow = s.flexDirection === 'row';
    const gap = num(s.gap) ?? 0;
    const centred = (k: Style) => (k.alignSelf ?? s.alignItems) === 'center';
    const widths = isRow ? rowWidths(s, list, inner.width) : list.map((k, i) => num(styles[i].width) ?? (centred(styles[i]) ? Math.min(ownWidth(k), inner.width) : inner.width - across(styles[i], ['Left', 'Right'])));
    let heights = list.map((k, i) => ownHeight(k, widths[i]));
    if (isRow) {
      heights = heights.map((h, i) => (centred(styles[i]) || num(styles[i].height) !== undefined ? h : inner.height - across(styles[i], ['Top', 'Bottom'])));
    } else {
      heights = heights.map((h, i) => (num(styles[i].flex) ? 0 : h));
      const used = heights.reduce((a, b, i) => a + b + across(styles[i], ['Top', 'Bottom']), 0) + gap * Math.max(0, list.length - 1);
      const all = styles.reduce((a, k) => a + grows(k), 0);
      heights = heights.map((h, i) => h + (all ? (Math.max(0, inner.height - used) * grows(styles[i])) / all : 0));
    }
    const used = (isRow ? widths : heights).reduce((a, b, i) => a + b + across(styles[i], isRow ? ['Left', 'Right'] : ['Top', 'Bottom']), 0) + gap * Math.max(0, list.length - 1);
    const spare = (isRow ? inner.width : inner.height) - used;
    if (spare < -0.01) {
      cut.push((name ?? textOf(n)) + ' is ' + Math.round(-spare) + ' too ' + (isRow ? 'narrow' : 'low'));
    }
    let next = (isRow ? inner.left : inner.top) + (s.justifyContent === 'center' ? spare / 2 : 0);
    const between = gap + (s.justifyContent === 'space-between' && list.length > 1 ? spare / (list.length - 1) : 0);
    list.forEach((k, i) => {
      const m = styles[i];
      if (isRow) {
        const top = centred(m) ? inner.top + (inner.height - heights[i]) / 2 : inner.top + side(m, 'margin', 'Top');
        put(k, {left: next + side(m, 'margin', 'Left'), top, width: widths[i], height: heights[i]});
        next += widths[i] + across(m, ['Left', 'Right']) + between;
      } else {
        const left = centred(m) ? inner.left + (inner.width - widths[i]) / 2 : inner.left + side(m, 'margin', 'Left');
        put(k, {left, top: next + side(m, 'margin', 'Top'), width: widths[i], height: heights[i]});
        next += heights[i] + across(m, ['Top', 'Bottom']) + between;
      }
    });
    for (const k of kids(n).filter(c => !inFlow(c))) {
      const m = styleOf(k);
      const left = num(m.left) ?? 0;
      const top = num(m.top) ?? 0;
      const w = num(m.width) ?? (m.right !== undefined ? at.width - left - (num(m.right) ?? 0) : ownWidth(k));
      const h = num(m.height) ?? (m.bottom !== undefined ? at.height - top - (num(m.bottom) ?? 0) : ownHeight(k, w));
      // A view held by its right edge alone stands that far from it.
      const x = m.left === undefined && m.right !== undefined && m.width !== undefined ? at.width - num(m.right)! - w : left;
      put(k, {left: at.left + x, top: at.top + top, width: w, height: h});
    }
  };
  put(root, {left: 0, top: 0, width, height});
  return {places, cut, taps, texts, ids};
}

describe('the main page', () => {
  let tree: TestRenderer.ReactTestRenderer;
  // The window the plugin gets on the A5 X2, in screen units (TASK-0035).
  beforeAll(() => {
    const win = {width: 1024, height: 1365, scale: 1, fontScale: 1};
    Dimensions.set({window: win, screen: win});
  });
  const textList = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat().join(''));
  const texts = () => textList().join(' | ');
  const byLabel = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label);
  const findButton = (label: string) => byLabel(label) ?? tree.root.findAllByType(Pressable).find(p => p.findAllByType(Text).some(t => t.props.children === label));
  const press = async (label: string) => {
    const hit = findButton(label);
    if (!hit || hit.props.disabled) {
      throw new Error('no button "' + label + '" that is on, in: ' + texts());
    }
    await act(async () => {
      await hit.props.onPress();
    });
    await settle();
  };
  const loggedBy = (log: {mock: {calls: unknown[][]}}) => log.mock.calls.map(c => String(c[0])).join('\n');
  const off = (label: string) => {
    const hit = findButton(label);
    if (!hit) {
      throw new Error('no button "' + label + '" in: ' + texts());
    }
    return !!hit.props.disabled;
  };
  const byTestId = (id: string) => tree.root.findAll(n => n.props.testID === id && typeof n.type === 'string');
  /** The texts of the band under the title bar: the message, or the step and the squares while Draw runs. The "?" at its end is no text. */
  const bandTexts = () => byTestId('status-band').flatMap(b => b.findAllByType(Text).filter(t => t.props.testID !== 'help-mark').map(t => [t.props.children].flat().join('')));
  const title = () => textList()[0];
  const boxOf = (n: {props: {style?: unknown}}) => Object.assign({}, ...[n.props.style].flat()) as Record<string, number>;
  /** Gives the picture its room on the screen: half the page's size. */
  const layOut = () => {
    for (const area of tree.root.findAllByType(View).filter(v => v.props.onLayout && v.props.style?.alignItems === 'center')) {
      act(() => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
    }
  };
  const finishPicture = async () => {
    layOut();
    const img = tree.root.findAllByType(Image)[0];
    if (img && img.props.onLoad) {
      act(() => img.props.onLoad());
    }
    await settle();
  };
  /** A touch at a page point, with no wait for the panel search. The picture is half the page's size. */
  const touch = (p: Point, time?: number) => {
    const pic = tree.root.findAllByType(Pressable).find(x => x.props.style?.width === 960)!;
    act(() => pic.props.onPress({nativeEvent: {locationX: p.x / 2, locationY: p.y / 2, timestamp: time}}));
  };
  /** Lets a panel search that is waiting for the screen run to its end. */
  const searchDone = () => nothingDue();
  /**
   * Holds the frames the page asks for until `release`, so a test can look at what is shown before the work after the next frame.
   * Without it a slow render lets that work run first, and the sentence is gone before the test looks.
   */
  const holdFrames = () => {
    const held: ((time: number) => void)[] = [];
    const spy = jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(run => held.push(run));
    return {
      release: () => {
        spy.mockRestore();
        act(() => held.splice(0).forEach(run => run(0)));
      },
    };
  };
  const tap = async (p: Point, time?: number) => {
    touch(p, time);
    await settle();
    await searchDone();
  };
  const shadeViews = () => tree.root.findAllByType(View).filter(v => JSON.stringify(v.props.style ?? '').includes('0.3)'));
  const shades = () => shadeViews().length;
  /** The texts of a row under the picture: its name, the sentence under it, its value and ›. */
  const rowTexts = (name: string) => byLabel(name)!.findAllByType(Text).map(t => [t.props.children].flat().join(''));
  /** The value a row under the picture shows. */
  const rowValue = (name: string) => rowTexts(name)[2];
  /** The names of the buttons in each row of the toolbar. */
  const toolGroups = () => byTestId('tool-group').map(g => g.findAllByType(Pressable).map(p => p.props.accessibilityLabel));
  /** Opens Page set-up. Its rows are Margins, Panel layers and Templates. */
  const openSetUp = () => press('Page set-up');
  /** Taps a button of the row "Panels" under the picture (TASK-0120). */
  const setDrawAs = async (choice: 'Layer' | 'Template') => {
    await press(choice);
  };
  const chosenPanels = () => ['Layer', 'Template'].filter(l => byLabel(l)?.props.accessibilityState?.selected);
  /** These tests are about "Layer on top". The plugin starts on "Template" (TASK-0048). */
  const drawAsLines = async () => {
    if (byLabel('Layer') && !chosenPanels().includes('Layer')) {
      await setDrawAs('Layer');
    }
  };
  /** Opens the plugin with the Panel layers as they are: the ticks of a first opening, or the ones remembered. */
  const openAsIs = async (id: number) => {
    act(() => {
      mockPress!({id});
    });
    await settle();
    await finishPicture();
    await drawAsLines();
  };
  /**
   * A and B are the user's own boxes on Main Layer, which starts unticked (TASK-0055). The first call of `open` ticks it, and
   * Panels when an earlier test left it off, in an opening of its own; the plugin remembers the ticks for later openings.
   */
  let layersTicked = false;
  const tickLayers = async () => {
    const asked = {...mockDevice};
    Object.assign(mockDevice, {lasso: null, templateNote: null, linesFail: false, pageFail: false, layers: LAYERS, elementsGate: null, elements: PAGE});
    await openAsIs(BUTTON_COMIC_PANELS);
    for (const name of ['Panels', 'Main Layer']) {
      if (!(await panelLayersShown()).includes(name)) {
        await toggleLayer(name);
      }
    }
    // A pick on the working page holds for that page only, so "Layer" is written down as the value for new pages (TASK-0166).
    (globalThis as {testStore?: Store}).testStore!.changed('drawAs');
    Object.assign(mockDevice, asked);
    act(() => tree.unmount());
    act(() => {
      tree = TestRenderer.create(<App />);
    });
    jest.mocked(console.log).mockClear();
    layersTicked = true;
  };
  const open = async (id: number) => {
    if (!layersTicked) {
      await tickLayers();
    }
    await openAsIs(id);
  };
  const back = async () => {
    await press('Back');
    layOut();
  };
  const toggleLayer = async (name: string) => {
    await openSetUp();
    await press('Panel layers');
    await press(name);
    await back();
    await back();
  };
  /** The number field of a margin or a gap (TASK-0162), and what it shows. */
  const numberField = (name: string) => tree.root.findAllByType(TextInput).find(i => i.props.accessibilityLabel === name);
  const numberOf = (name: string) => numberField(name)!.props.value as string;
  /** Types a number into a margin or gap field and taps "done". */
  const typeNumber = async (name: string, value: string) => {
    act(() => numberField(name)!.props.onFocus());
    act(() => numberField(name)!.props.onChangeText(value.replace(' px', '')));
    await act(async () => {
      numberField(name)!.props.onSubmitEditing();
    });
    await settle();
  };
  const setMargin = async (name: string, value: string) => {
    await openSetUp();
    await typeNumber(name, value);
    await back();
  };
  /** The ticked layers as the Panel layers row shows them, with Page set-up open. */
  const layersValue = () => byTestId('panel-layers-value')[0].props.children as string;
  /** The ticked layers as the Panel layers row of Page set-up names them. */
  const panelLayersShown = async () => {
    await openSetUp();
    const shown = layersValue();
    await back();
    return shown;
  };
  /** The number of Columns or of Rows, while Grid is in use. */
  const gridValue = (name: 'Columns' | 'Rows') =>
    Number(
      byTestId('tool-row')
        .map(r => r.findAllByType(Text).map(t => t.props.children))
        .find(r => r[0] === name)![2],
    );
  /** Takes Grid in use for the selected panels and presses − and + until Columns and Rows show these numbers. */
  const setGrid = async (across: number, down: number) => {
    if (!byLabel('Columns +')) {
      await press('Grid');
    }
    for (const [name, n] of [['Columns', across], ['Rows', down]] as const) {
      while (gridValue(name) !== n) {
        await press(name + (gridValue(name) > n ? ' −' : ' +'));
        await searchDone();
      }
    }
  };
  /** Undo until there is nothing left to take back. */
  const undoAll = async () => {
    while (!off('Undo')) {
      await press('Undo');
      await searchDone();
    }
  };

  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.mocked(closeScreen).mockClear();
    Object.assign(mockDevice, {
      picture: 'file:///page.png',
      templateNote: null,
      templateRects: [],
      linesFail: false,
      pageFail: false,
      pageIndex: 0,
      templates: [],
      templateFacts: null,
      oldPageNumber: null,
      layers: LAYERS,
      templateReads: 0,
      elementReads: 0,
      pageReads: 0,
      draws: [],
      report: null,
      elementsGate: null,
      calls: [],
      saveGate: null,
      pictureGate: null,
      templateGate: null,
      saveFails: false,
      onPageRead: null,
      overlap: 'side by side',
      queue: Promise.resolve(),
      running: 0,
      mostAtOnce: 0,
      refused: [],
      drawGate: null,
    });
    mockDevice.elements = PAGE;
    act(() => {
      tree = TestRenderer.create(<App />);
    });
  });
  afterEach(async () => {
    await drawClosed();
    act(() => tree.unmount());
  });

  // These two come first and use openAsIs, because the ticks are remembered from one opening to the next and they are about
  // the ticks before any change.
  it('a layer that holds lines of this plugin starts ticked, whatever its name is', async () => {
    mockDevice.elements = box(40, 1, 200, 1200, 800, 2000, 'cp1|aaaaaa|p1');
    await openAsIs(BUTTON_COMIC_PANELS);
    await tap({x: 500, y: 1600});
    expect(shades()).toBeGreaterThan(0);
    expect(texts()).toContain('1 panel selected');
  });

  it('the user\'s own box on Main Layer is no panel until Main Layer is ticked (TASK-0055)', async () => {
    mockDevice.elements = box(0, 0, 200, 200, 800, 1000);
    await openAsIs(BUTTON_COMIC_PANELS);
    expect(await panelLayersShown()).toBe('Background Layer');
    // Without the box the page counts as empty: it opens with the page inside the margins selected. Two taps in the box
    // unselect it and select it again at the box.
    expect(byTestId('empty-page-area')).toHaveLength(1);
    expect(texts()).toContain('1 panel selected');
    await tap(A);
    expect(shades()).toBe(0);
    await tap(A);
    // The picture is half the page's size: the margins are 120 px, and the box runs from 200, 200 to 800, 1000.
    expect(shadeViews().map(boxOf)).toEqual([expect.objectContaining({left: 60, top: 60, width: 840, height: 1160})]);
    await toggleLayer('Main Layer');
    expect(await panelLayersShown()).toBe('Background Layer, Main Layer');
    expect(byTestId('empty-page-area')).toHaveLength(0);
    expect(texts()).toContain('1 panel selected');
    const found = shadeViews().map(boxOf);
    expect(found).toHaveLength(1);
    expect(found[0].left).toBeGreaterThanOrEqual(100);
    expect(found[0].top).toBeGreaterThanOrEqual(100);
    expect(found[0].left + found[0].width).toBeLessThanOrEqual(400);
    expect(found[0].top + found[0].height).toBeLessThanOrEqual(500);
    expect(mockDevice.draws).toHaveLength(0);
  });

  it("a page split by the user's straight lines opens with those panels, and a layer unticked by hand stays unticked (TASK-0125)", async () => {
    // A template of four rows, two of them split by six upright lines of the user's on Main Layer.
    const rows: [number, number][] = [[131, 620], [668, 1280], [1328, 1900], [1948, 2430]];
    mockDevice.templateRects = rows.flatMap(([top, bottom]) => [
      {left: 131, top, right: 1789, bottom: top + 8},
      {left: 131, top: bottom - 8, right: 1789, bottom},
      {left: 131, top, right: 139, bottom},
      {left: 1781, top, right: 1789, bottom},
    ]);
    const up = (x: number, row: number, ref: number): ReadElement => {
      const points = [{x, y: rows[row][0] + 4}, {x, y: rows[row][1] - 4}];
      return {ref, el: {layerNum: 0, numInPage: ref, userData: '', thickness: 960, geometry: {points, penColor: 0, penWidth: 960}}, points, white: false, order: ref, straight: true, widthPx: 10};
    };
    mockDevice.elements = [up(779, 1, 0), up(809, 1, 1), up(1308, 1, 2), up(1340, 1, 3), up(596, 2, 4), up(632, 2, 5)];
    await openAsIs(BUTTON_COMIC_PANELS);
    expect(await panelLayersShown()).toBe('Background Layer, Main Layer');
    await press('Select all');
    // Seven, as on the page: one row, three, two and one. The narrow strips between a pair of lines are no panels.
    expect(texts()).toContain('7 panels selected');
    await toggleLayer('Main Layer');
    act(() => tree.unmount());
    act(() => {
      tree = TestRenderer.create(<App />);
    });
    await openAsIs(BUTTON_COMIC_PANELS);
    expect(await panelLayersShown()).toBe('Background Layer');
    // Ticked again by hand, so the openings after this one are as before.
    await toggleLayer('Main Layer');
  });

  /** The template of the owner's page: four rows, the walls as the template read finds them. */
  const ROWS: [number, number][] = [[131, 620], [668, 1280], [1328, 1900], [1948, 2430]];
  const FOUR_ROWS: Rect[] = ROWS.flatMap(([top, bottom]) => [
    {left: 131, top, right: 1789, bottom: top + 8},
    {left: 131, top: bottom - 8, right: 1789, bottom},
    {left: 131, top, right: 139, bottom},
    {left: 1781, top, right: 1789, bottom},
  ]);
  /** Six upright lines of the user's on Main Layer, which split three of the rows into seven panels in all. */
  const SIX_LINES: ReadElement[] = ([[779, 1], [809, 1], [1308, 1], [1340, 1], [596, 2], [632, 2]] as const).map(([x, row], ref) => {
    const points = [{x, y: ROWS[row][0] + 4}, {x, y: ROWS[row][1] - 4}];
    return {ref, el: {layerNum: 0, numInPage: ref, userData: '', thickness: 960, geometry: {points, penColor: 0, penWidth: 960}}, points, white: false, order: ref, straight: true, widthPx: 10};
  });
  const PUTS_EVERY_BORDER = 'Draw puts every border of this page on Panels.';

  it('a page whose panels are only in the template has Draw on with nothing planned, and Draw gets every side (TASK-0126, fault on 0.0.40)', async () => {
    mockDevice.pageIndex = 40;
    mockDevice.templateRects = FOUR_ROWS;
    mockDevice.elements = [];
    await openAsIs(BUTTON_COMIC_PANELS);
    if (!(await panelLayersShown()).includes('Background Layer')) {
      await toggleLayer('Background Layer');
    }
    await searchDone();
    expect(texts()).toContain(PUTS_EVERY_BORDER);
    expect(off('Draw')).toBe(false);
    await press('Draw');
    const white = (mockDevice.draws[0].opts as {white?: {lay: boolean; panels: unknown[]; sides?: unknown[]}}).white!;
    expect([white.lay, white.panels.length, white.sides?.length]).toEqual([true, 4, 16]);
  });

  it('with "Template", a page whose panels are only the user\'s own lines has Draw on with nothing planned; a sketch line leaves it off (TASK-0130)', async () => {
    mockDevice.pageIndex = 42;
    mockDevice.templateRects = FOUR_ROWS;
    mockDevice.elements = SIX_LINES;
    await openAsIs(BUTTON_COMIC_PANELS);
    for (const name of ['Background Layer', 'Main Layer']) {
      if (!(await panelLayersShown()).includes(name)) {
        await toggleLayer(name);
      }
    }
    await press('Template');
    await nothingDue();
    expect(off('Draw')).toBe(false);
    await press('Draw');
    expect([mockDevice.templates, mockDevice.borders.length]).toEqual([['update'], 6]);
    // Nothing is drawn: the one call moves the empty panel layer under the drawing (TASK-0127).
    expect(mockDevice.draws.map(d => d.changes)).toEqual([[]]);
    await drawClosed();
    // One short line inside a panel is drawing.
    const points = [{x: 400, y: 800}, {x: 600, y: 800}];
    mockDevice.pageIndex = 43;
    mockDevice.elements = [{...SIX_LINES[0], el: {...SIX_LINES[0].el, geometry: {points, penColor: 0, penWidth: 960}} as never, points}];
    await openAsIs(BUTTON_COMIC_PANELS);
    await press('Template');
    await nothingDue();
    expect(off('Draw')).toBe(true);
  });

  it('with "Template", lines a Draw left on Panels without a template keep Draw on with nothing planned, and Draw makes it (TASK-0151)', async () => {
    mockDevice.pageIndex = 44;
    mockDevice.elements = box(40, 2, 200, 1200, 800, 2000, 'cp1|aaaaaa|p1');
    await openAsIs(BUTTON_COMIC_PANELS);
    await press('Template');
    await nothingDue();
    expect(off('Draw')).toBe(false);
    await press('Draw');
    expect(mockDevice.templates).toEqual(['update']);
  });

  describe('"Template" adds a page only when the panels change (TASK-0135)', () => {
    /** One stroke of the user's in the first row of a template of four rows, and no line of anyone's. */
    const IN_ROW = {x: 960, y: 375};
    const planClear = async (pageIndex: number, extra: ReadElement[] = []) => {
      mockDevice.pageIndex = pageIndex;
      mockDevice.templateRects = FOUR_ROWS;
      mockDevice.elements = [ink(90, 0, {x: 400, y: 300}, {x: 420, y: 320}), ...extra];
      await openAsIs(BUTTON_COMIC_PANELS);
      if (!(await panelLayersShown()).includes('Background Layer')) {
        await toggleLayer('Background Layer');
      }
      await searchDone();
      await setDrawAs('Template');
      await tap(IN_ROW);
      await press('Clear drawing');
      await back();
      await nothingDue();
    };
    const ADDS = noUndoWarning('clears') + ' Draw replaces this page.';
    const drawn = () => mockDevice.draws.map(d => (d.changes as PlannedChange[]).map(c => c.kind));

    it('names no page for a clear alone, and Draw clears and starts no template run', async () => {
      await planClear(50);
      expect(bandTexts()).toEqual(['!', noUndoWarning('clears')]);
      expect(byTestId('template-warnings')).toHaveLength(0);
      expect(off('Draw')).toBe(false);
      await press('Draw');
      await drawClosed();
      expect([drawn(), mockDevice.templates]).toEqual([[['clear']], []]);
    });

    it('adds a page as before when a line is planned too', async () => {
      await planClear(51);
      await press('Horizontal line');
      await tap(IN_ROW);
      await nothingDue();
      expect(bandTexts().slice(0, 2)).toEqual(['!', ADDS]);
      await press('Draw');
      await drawClosed();
      expect(mockDevice.templates).toEqual(['update']);
    });

    it('adds a page as before when a line of this plugin stays on the page', async () => {
      await planClear(52, [line(95, 2, {x: 300, y: 1400}, {x: 500, y: 1400}, 'cp1|aaaaaa|b1')]);
      expect(bandTexts()).toEqual(['!', ADDS]);
      await press('Draw');
      await drawClosed();
      expect(mockDevice.templates).toEqual(['update']);
    });

    it("adds a page as before when a line of the user's is a panel border", async () => {
      await planClear(53, [{...SIX_LINES[0], ref: 96}]);
      expect(bandTexts()).toEqual(['!', ADDS]);
      await press('Draw');
      await drawClosed();
      expect([mockDevice.templates, mockDevice.borders.length]).toEqual([['update'], 1]);
    });
  });

  it('a tap on "Layer on top" with borders waiting for Draw leaves the band one line high (TASK-0130)', async () => {
    await open(BUTTON_COMIC_PANELS);
    const height = () => measure(tree.toJSON() as unknown as HostNode, 1024, 1365).places['status-band'].height;
    await nothingDue();
    const before = height();
    await press('Template');
    await nothingDue();
    await press('Layer');
    await nothingDue();
    expect(bandTexts()).toEqual(['No panel selected. ' + PUTS_EVERY_BORDER]);
    expect(height()).toBe(before);
  });

  it('the page stops rendering while nothing is touched (TASK-0126, fault on 0.0.40)', async () => {
    mockDevice.pageIndex = 41;
    mockDevice.templateRects = FOUR_ROWS;
    mockDevice.elements = [];
    let renders = 0;
    act(() => tree.unmount());
    act(() => {
      tree = TestRenderer.create(
        <React.Profiler id="app" onRender={() => renders++}>
          <App />
        </React.Profiler>,
      );
    });
    await openAsIs(BUTTON_COMIC_PANELS);
    await wait(60);
    const before = renders;
    await wait(60);
    expect(renders).toBe(before);
  });

  it('lays out the picture on the left, one column with the toolbar and the settings on the right, and two rows under both, in a window of 1024 x 1365 (TASK-0035, TASK-0098)', async () => {
    // Only this opening's log lines count.
    jest.mocked(console.log).mockClear();
    await open(BUTTON_COMIC_PANELS);
    // A pick on the working page is not kept for the next opening, so this opening picks "Layer" itself (TASK-0166).
    await press('Layer');
    await nothingDue();
    const list = textList();
    const at = (t: string) => list.indexOf(t);
    expect(list[0]).toBe('Comic Panels');
    const order = ['Cancel', 'Draw', 'No panel selected. ' + PUTS_EVERY_BORDER, 'Width', 'Colour', 'Gap', 'Left end', 'Right end', 'Angle', 'Draw panels in', 'Templates', 'Draw on layer', 'Page set-up'].map(at);
    expect(order.every(i => i >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    // Each row has a sentence under its name and then what is chosen (TASK-0149); the toolbar shows no words (TASK-0098).
    expect([list[at('Draw on layer') + 1], list[at('Draw on layer') + 2]]).toEqual([LAYER_ON_TOP_SENTENCE, 'Panels']);
    expect([list[at('Page set-up') + 1], list[at('Page set-up') + 2]]).toEqual(['Margins and panel layers.', 'Margins 120 px']);
    for (const gone of ['Vertical line', 'Horizontal line', 'Grid', 'Start again', 'Snap', 'Merge', 'Undo', 'Action', 'Next', 'Old panels', 'Pick a panel', 'Draw panels', 'Margins', 'Panel layers', 'Draw as', 'Split', 'Edit']) {
      expect(list).not.toContain(gone);
    }
    // The two columns side by side: the picture from 30 to 646, the settings from 662 to 994.
    const {'picture-column': pictureColumn, 'settings-column': settingsColumn} = measure(tree.toJSON() as unknown as HostNode, 1024, 1365).places;
    expect([pictureColumn.left, pictureColumn.width, settingsColumn.left, settingsColumn.width]).toEqual([30, 616, 662, 332]);
    expect(settingsColumn.left).toBeGreaterThan(pictureColumn.left + pictureColumn.width);
    expect(settingsColumn.left + settingsColumn.width).toBeLessThanOrEqual(1024);
    // The toolbar, the three settings and the numbers are in the column, top to bottom; the picture column holds none of them.
    const rowNames = byTestId('settings-column')[0]
      .findAll(n => n.props.testID === 'side-row' && typeof n.type === 'string')
      .map(r => r.findAllByType(Text)[0]?.props.children);
    expect(rowNames).toEqual([undefined, 'Width', 'Colour', 'Gap', 'Gap', 'X']);
    // No line under the numbers and none above the first row under the picture (TASK-0149).
    const sideRows = byTestId('settings-column')[0].findAll(n => n.props.testID === 'side-row' && typeof n.type === 'string');
    expect(sideRows.map(r => boxOf(r).borderBottomWidth ?? 0)).toEqual([1, 1, 1, 1, 1, 0]);
    expect(byTestId('under-rows')[0].findAllByType(Pressable).map(p => boxOf(p).borderTopWidth)).not.toContain(1);
    expect(byTestId('picture-column')[0].findAll(n => n.props.testID === 'side-row')).toHaveLength(0);
    // Under the picture and the column: the two rows, and no button of the toolbar (TASK-0098).
    expect(byTestId('under-rows')[0].findAllByType(Pressable).map(p => p.props.accessibilityLabel)).toEqual(['Layer', 'Template', 'Templates', 'Draw on layer', 'Page set-up']);
    expect(byTestId('settings-column')[0].findAll(n => n.props.testID === 'toolbar' && typeof n.type === 'string')).toHaveLength(1);
    // The band with the message stands above the space of the two columns, and nothing below it (TASK-0097).
    const holder = tree.root.find(n => typeof n.type !== 'string' && Array.isArray(n.props.children) && n.props.children.some((c: {props?: {testID?: string}} | null) => c?.props?.testID === 'main-columns'));
    const parts = (holder.props.children as ({type?: {name?: string}; props?: {testID?: string}} | null)[]).map(c => c?.props?.testID ?? c?.type?.name);
    expect(parts).toEqual(['TitleBar', 'StatusBand', 'main-columns']);
    expect(boxOf(byTestId('main-columns')[0]).flex).toBe(1);
    expect(bandTexts()).toEqual(['No panel selected. ' + PUTS_EVERY_BORDER]);
    // The page fits the screen: nothing on it scrolls.
    expect(tree.root.findAllByType(ScrollView)).toHaveLength(0);
    // The sizes went to the log once, with the window's size.
    const sizeLines = () => jest.mocked(console.log).mock.calls.map(c => String(c[0])).filter(l => l.startsWith('CPTIME main page:'));
    expect(sizeLines()).toEqual(['CPTIME main page: window 1024x1365, picture 960x1280']);
    // With the room the picture column has on that window, the picture is 608 x 811, and a tap still lands on its page point.
    const area = byTestId('main-picture-area')[0];
    act(() => area.props.onLayout({nativeEvent: {layout: {width: 608, height: 812}}}));
    const pic = tree.root.findAllByType(Pressable).find(x => x.props.style?.width === 608)!;
    expect(pic.props.style.height).toBeCloseTo(810.67, 1);
    const k = 608 / 1920;
    act(() => pic.props.onPress({nativeEvent: {locationX: A.x * k, locationY: A.y * k}}));
    await settle();
    await searchDone();
    expect(texts()).toContain('1 panel selected');
    expect(byTestId('picture-column')[0].findAll(n => JSON.stringify(n.props.style ?? '').includes('0.3)') && typeof n.type === 'string').length).toBeGreaterThan(0);
    expect(byTestId('picture-column')[0].findAll(n => n.props.testID === 'page-outline' && typeof n.type === 'string')).toHaveLength(1);
    act(() => pic.props.onPress({nativeEvent: {locationX: A.x * k, locationY: A.y * k}}));
    await settle();
    await searchDone();
    expect(texts()).toContain('No panel selected');
    expect(sizeLines()).toHaveLength(1);
    expect(mockDevice.draws).toHaveLength(0);
  });

  it('the Panel layers row opens the page of ticks; a tick changes, and ‹ comes back to Page set-up (TASK-0035)', async () => {
    await open(BUTTON_COMIC_PANELS);
    await openSetUp();
    expect(layersValue()).toBe('Background Layer, Panels, Main Layer');
    await press('Panel layers');
    expect(textList()).not.toContain('Top margin');
    const ticked = () => tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow' && n.props.name === 'Sketch')[0].findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'TickBox')[0].props.ticked;
    expect(ticked()).toBe(false);
    await press('Sketch');
    expect(ticked()).toBe(true);
    await press('Sketch');
    expect(ticked()).toBe(false);
    await back();
    expect(textList()).toContain('Top margin');
    await back();
    expect(textList()).toContain('Width');
    expect(byTestId('picture-column')).toHaveLength(1);
  });

  it('a tap selects and shades a panel, a second tap unselects it, and any number can be selected', async () => {
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain('No panel selected');
    await tap(A);
    expect(texts()).toContain('1 panel selected');
    const one = shades();
    expect(one).toBeGreaterThan(0);
    await tap(B);
    expect(texts()).toContain('2 panels selected');
    await tap(C);
    expect(texts()).toContain('3 panels selected');
    expect(shades()).toBeGreaterThan(one);
    await tap(B);
    await tap(C);
    expect(texts()).toContain('1 panel selected');
    await tap(A);
    expect(texts()).toContain('No panel selected');
    expect(shades()).toBe(0);
    // No page opens on a tap.
    expect(texts()).toContain('Page set-up');
  });

  it('Grid, Merge, Remove, Clear drawing and Undo are on and off as the selection and the plan allow', async () => {
    await open(BUTTON_COMIC_PANELS);
    expect(['Grid', 'Merge', 'Border off', 'Clear drawing', 'Undo'].map(off)).toEqual([true, true, true, true, true]);
    await tap(A);
    expect(['Grid', 'Merge', 'Border off', 'Clear drawing', 'Undo'].map(off)).toEqual([false, true, false, false, true]);
    // A and C are 200 px apart: not neighbours.
    await tap(C);
    expect(off('Merge')).toBe(true);
    await tap(C);
    await tap(B);
    expect(['Grid', 'Merge', 'Border off', 'Clear drawing'].map(off)).toEqual([false, false, false, false]);
    await press('Merge');
    expect(off('Undo')).toBe(false);
  });

  describe('Select all and Deselect all (TASK-0091)', () => {
    const logged = () => jest.mocked(console.log).mock.calls.map(c => String(c[0]));
    const spies = () => (['selectionOf', 'waysShown', 'waysOffered', 'canMergeIn', 'settingsShown', 'toggleAt'] as const).map(name => [name, jest.spyOn(requests, name)] as const);
    const counts = (list: ReturnType<typeof spies>) => Object.fromEntries(list.map(([name, spy]) => [name, spy.mock.calls.length]));

    it('Select all selects every panel in one change, and Deselect all unselects them in one change; neither plans anything', async () => {
      mockDevice.elements = TWENTY;
      await open(BUTTON_COMIC_PANELS);
      expect(toolGroups()[1]).toEqual(['Select all', 'Deselect all', 'Border off', 'Clear drawing']);
      expect([off('Deselect all'), off('Select all')]).toEqual([true, false]);
      await tap({x: 300, y: 400});
      expect(texts()).toContain('1 panel selected');
      // With one panel of twenty selected both buttons can be used, and both stay in their places.
      expect(toolGroups()[1]).toEqual(['Select all', 'Deselect all', 'Border off', 'Clear drawing']);
      expect([off('Deselect all'), off('Select all')]).toEqual([false, false]);
      await press('Deselect all');
      expect(texts()).toContain('No panel selected');
      expect([off('Deselect all'), off('Select all')]).toEqual([true, false]);
      jest.mocked(console.log).mockClear();
      const list = spies();
      await press('Select all');
      // One change: each step that works on the selection ran once for all 20 panels, and no panel was tapped one by one.
      expect(counts(list)).toEqual({selectionOf: 1, waysShown: 1, waysOffered: 1, canMergeIn: 1, settingsShown: 1, toggleAt: 0});
      list.forEach(([, spy]) => spy.mockRestore());
      expect(texts()).toContain('20 panels selected. ');
      expect(shades()).toBeGreaterThanOrEqual(20);
      expect([off('Deselect all'), off('Select all')]).toEqual([false, true]);
      // Draw is on with nothing planned: the borders of this page are not all on the panel layer (TASK-0126).
      expect([off('Merge'), off('Border off'), off('Clear drawing'), off('Undo'), off('Draw')]).toEqual([false, false, false, true, false]);
      expect(logged().filter(l => l.startsWith('CPTIME tap time: select all, '))).toEqual([expect.stringMatching(/^CPTIME tap time: select all, handler \d+ ms, plan 0 ms, /)]);
      await press('Deselect all');
      expect(texts()).toContain('No panel selected');
      expect([off('Deselect all'), off('Select all')]).toEqual([true, false]);
      expect(shades()).toBe(0);
      expect(logged().filter(l => l.startsWith('CPTIME tap time: deselect all, '))).toHaveLength(1);
      expect(off('Undo')).toBe(true);
      expect(mockDevice.draws).toHaveLength(0);
    });

    it('with some of the panels selected, Select all selects the rest and Deselect all lets go of the ones selected; with only a line selected both can be used', async () => {
      mockDevice.elements = TWENTY;
      await open(BUTTON_COMIC_PANELS);
      await tap({x: 300, y: 400});
      await tap({x: 900, y: 400});
      await tap({x: 1500, y: 900});
      expect(texts()).toContain('3 panels selected');
      expect([off('Deselect all'), off('Select all')]).toEqual([false, false]);
      await press('Select all');
      expect(texts()).toContain('20 panels selected. ');
      expect([off('Deselect all'), off('Select all')]).toEqual([false, true]);
      await press('Deselect all');
      await tap({x: 300, y: 400});
      await tap({x: 900, y: 400});
      await tap({x: 1500, y: 900});
      await press('Deselect all');
      expect(texts()).toContain('No panel selected');
      expect(mockDevice.draws).toHaveLength(0);
      // Only a line selected: a planned line is selected by a tap on it, with no panel selected.
      await tap({x: 300, y: 400});
      await press('Vertical line');
      await tap({x: 330, y: 400});
      await press('Deselect all');
      await tap({x: 330, y: 400});
      expect(texts()).toContain('No panel selected');
      expect([off('Deselect all'), off('Select all')]).toEqual([false, false]);
      await press('Deselect all');
      expect([off('Deselect all'), off('Select all')]).toEqual([true, false]);
    });

    it('selects the panels that were planned too, leaves the plan as it is, and Deselect all unselects the line as well', async () => {
      mockDevice.elements = TWENTY;
      await open(BUTTON_COMIC_PANELS);
      await tap({x: 300, y: 400});
      await press('Vertical line');
      await tap({x: 330, y: 400});
      const planned = byTestId('planned-black').length;
      expect(planned).toBeGreaterThan(0);
      await press('Deselect all');
      await press('Select all');
      expect(texts()).toContain('21 panels selected. ');
      expect(off('Undo')).toBe(false);
      expect(byTestId('planned-black')).toHaveLength(planned);
      await press('Undo');
      expect(byTestId('planned-black')).toHaveLength(0);
      expect(off('Undo')).toBe(true);
    });

    it('on a new page, which opens with its area selected, can unselect it and select it again', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(texts()).toContain('1 panel selected');
      await press('Deselect all');
      expect(texts()).toContain('No panel selected');
      await press('Select all');
      expect(texts()).toContain('1 panel selected');
      expect(byTestId('empty-page-area')).toHaveLength(1);
      await press('Deselect all');
      expect(off('Select all')).toBe(false);
      expect(off('Deselect all')).toBe(true);
    });
  });

  it('Merge plans white marks and black lines that show over the picture at once; Undo takes them back', async () => {
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).not.toContain('Planned');
    await tap(A);
    await tap(B);
    await press('Merge');
    // "Layer on top" lays no white inside the merged panel: the template's border stays in sight (TASK-0131).
    await nothingDue();
    expect(byTestId('planned-white')).toHaveLength(0);
    expect(byTestId('planned-black').length).toBeGreaterThan(0);
    // The planned lines lie on the picture, in the picture column (TASK-0035).
    expect(byTestId('picture-column')[0].findAll(n => n.props.testID === 'planned-black' && typeof n.type === 'string')).toHaveLength(byTestId('planned-black').length);
    expect(texts()).toContain('No panel selected');
    expect(texts()).toContain('Planned: 1 merge');
    expect(off('Draw')).toBe(false);
    // The merged panel is one panel now: one tap selects it.
    await tap(B);
    expect(texts()).toContain('1 panel selected');
    await press('Undo');
    expect(byTestId('planned-white')).toHaveLength(0);
    expect(byTestId('planned-black')).toHaveLength(0);
    expect(texts()).not.toContain('Planned');
    expect(off('Undo')).toBe(true);
    expect(mockDevice.draws).toHaveLength(0);
  });

  it('every page shows its edge; an empty page also shows a dashed rectangle at the margins; a tap inside selects it; a margin moves it (TASK-0027, TASK-0033)', async () => {
    const frameOf = (id: string) => {
      const views = byTestId(id);
      return views.length === 1 ? (Object.assign({}, ...[views[0].props.style].flat()) as Record<string, number | string>) : null;
    };
    // A page with panels: the frame at the page's edge, and no dashed rectangle.
    await open(BUTTON_COMIC_PANELS);
    expect(frameOf('page-outline')).toMatchObject({borderWidth: 1, borderColor: '#000000', left: 0, top: 0});
    expect(byTestId('empty-page-area')).toHaveLength(0);
    await drawClosed();
    act(() => tree.unmount());
    act(() => {
      tree = TestRenderer.create(<App />);
    });
    mockDevice.elements = [];
    await open(BUTTON_COMIC_PANELS);
    const outline = frameOf('page-outline');
    const area = frameOf('empty-page-area');
    // Both frames lie on the picture, in the picture column (TASK-0035).
    for (const id of ['page-outline', 'empty-page-area']) {
      expect(byTestId('picture-column')[0].findAll(n => n.props.testID === id && typeof n.type === 'string')).toHaveLength(1);
    }
    expect(outline).toMatchObject({borderWidth: 1, borderColor: '#000000', left: 0, top: 0});
    expect(area).toMatchObject({borderWidth: 1, borderColor: '#000000', borderStyle: 'dashed'});
    // The page is 1920 x 2560: the dashed rectangle lies 120 px inside each edge, at the picture's scale.
    const scale = (outline!.width as number) / 1920;
    expect(outline!.height as number).toBeCloseTo(2560 * scale);
    expect([area!.left, area!.top, area!.width, area!.height].map(v => (v as number) / scale)).toEqual([120, 120, 1680, 2320].map(v => expect.closeTo(v)));
    // The page inside the margins opens selected and shaded; a tap inside unselects it, and the next one selects it again.
    expect(texts()).toContain('1 panel selected');
    expect(shades()).toBeGreaterThan(0);
    await tap({x: 960, y: 1280});
    expect(texts()).toContain('No panel selected');
    expect(shades()).toBe(0);
    // A changed margin moves the dashed rectangle at once.
    await setMargin('Left margin', '300 px');
    expect(((frameOf('empty-page-area')!.left as number) / scale)).toBeCloseTo(300);
    await setMargin('Left margin', '120 px');
    expect(((frameOf('empty-page-area')!.left as number) / scale)).toBeCloseTo(120);
    // Once a split of the empty page is planned, the dashed rectangle goes and the planned lines show.
    await tap({x: 960, y: 1280});
    await setGrid(2, 1);
    expect(byTestId('planned-black').length).toBeGreaterThan(0);
    expect(byTestId('empty-page-area')).toHaveLength(0);
    expect(byTestId('page-outline')).toHaveLength(1);
    // Draw puts no dashed line or outline on the note: only the planned split.
    await press('Draw');
    expect(mockDevice.draws).toHaveLength(1);
    expect(mockDevice.draws[0].changes).toHaveLength(1);
    expect((mockDevice.draws[0].changes[0] as {kind: string}).kind).toBe('split');
  });

  it('a page with only a stray line opens with the area inside the margins selected; a tap on the line unselects it, and a second tap selects it (TASK-0056)', async () => {
    // A stray line right through the middle of the page, on the ticked Main Layer.
    mockDevice.elements = [line(0, 0, {x: 300, y: 1280}, {x: 1500, y: 1280})];
    // Only this test's openings count.
    jest.mocked(console.log).mockClear();
    await open(BUTTON_COMIC_PANELS);
    const area = expect.objectContaining({left: 60, top: 60, width: 840, height: 1160});
    expect(texts()).toContain('1 panel selected');
    expect(shadeViews().map(boxOf)).toEqual([area]);
    expect(byTestId('empty-page-area')).toHaveLength(1);
    // The walls are looked at once in an opening, and the log says so.
    const newPageLines = () => jest.mocked(console.log).mock.calls.map(c => String(c[0])).filter(l => l.startsWith('CPTIME new page:'));
    expect(newPageLines()).toEqual([expect.stringMatching(/^CPTIME new page: yes, \d+ ms$/)]);
    await tap({x: 700, y: 1280});
    expect(texts()).toContain('No panel selected');
    expect(shades()).toBe(0);
    await tap({x: 700, y: 1280});
    expect(texts()).toContain('1 panel selected');
    expect(shadeViews().map(boxOf)).toEqual([area]);
    expect(newPageLines()).toHaveLength(1);
    // A page with closed panels opens with nothing selected.
    mockDevice.elements = PAGE;
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain('No panel selected');
    expect(newPageLines().pop()).toMatch(/^CPTIME new page: no, /);
  });

  it('after a tick was changed, a layer with this plugin\'s lines still opens ticked, also when it never was; unticking it holds until the next opening (TASK-0056)', async () => {
    // The ticks are remembered by now: `open` ticked Main Layer, and Panels is ticked here by hand. No layer named "Sketch" is among them.
    await open(BUTTON_COMIC_PANELS);
    await toggleLayer('Panels');
    await toggleLayer('Panels');
    expect(await panelLayersShown()).toBe('Background Layer, Panels, Main Layer');
    mockDevice.elements = box(40, 1, 200, 1200, 800, 2000, 'cp1|aaaaaa|p1');
    const withSketch = async () => {
      await openSetUp();
      await press('Panel layers');
      const row = tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow' && n.props.name === 'Sketch')[0];
      const on = row.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'TickBox')[0].props.ticked as boolean;
      await back();
      await back();
      return on;
    };
    await open(BUTTON_COMIC_PANELS);
    expect(await withSketch()).toBe(true);
    expect(byTestId('empty-page-area')).toHaveLength(0);
    await toggleLayer('Sketch');
    expect(await withSketch()).toBe(false);
    expect(byTestId('empty-page-area')).toHaveLength(1);
    await tap(C);
    expect(await withSketch()).toBe(false);
    await open(BUTTON_COMIC_PANELS);
    expect(await withSketch()).toBe(true);
    // Leave the remembered ticks as the other tests expect them.
    await toggleLayer('Sketch');
    expect(await panelLayersShown()).toBe('Background Layer, Panels, Main Layer');
  });

  describe('the tools and the settings on the working page (TASK-0065)', () => {
    beforeEach(() => {
      jest.mocked(console.log).mockClear();
    });
    const logged = () => jest.mocked(console.log).mock.calls.map(c => String(c[0]));
    const previewLines = () => logged().filter(l => l.startsWith('CPTIME split preview: '));
    type Sent = PlannedChange & {lines: {white: boolean; units: number; penColor: number}[]; removes?: {kind: string; ref?: number}[]};

    it('Columns and Rows show for the selected panel, and each − and + changes the lines on the picture at once, from 1 to GRID_MAX', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(off('Grid')).toBe(true);
      await tap(A);
      expect(byLabel('Columns +')).toBeUndefined();
      await press('Grid');
      expect([gridValue('Columns'), gridValue('Rows'), off('Columns −'), off('Rows −')]).toEqual([1, 1, true, true]);
      const seen: number[][] = [];
      for (const n of [3, 2, 1]) {
        await setGrid(n, 1);
        seen.push([gridValue('Columns'), byTestId('planned-black').length, byTestId('planned-white').length, byTestId('removed-line').length]);
      }
      expect(seen).toEqual([[3, 4, 4, 0], [2, 2, 2, 0], [1, 0, 0, 0]]);
      // One log line per press, and the last one of each count describes that count.
      expect(previewLines()).toEqual([
        'CPTIME split preview: grid 2 across 1 down, 1 split, 0 left, 2 black lines, 2 white marks, 0 taken away, 0 earlier changes shown',
        'CPTIME split preview: grid 3 across 1 down, 1 split, 0 left, 4 black lines, 4 white marks, 0 taken away, 0 earlier changes shown',
        'CPTIME split preview: grid 2 across 1 down, 1 split, 0 left, 2 black lines, 2 white marks, 0 taken away, 0 earlier changes shown',
        'CPTIME split preview: grid 1 across 1 down, 0 split, 0 left, 0 black lines, 0 white marks, 0 taken away, 0 earlier changes shown',
      ]);
      expect(texts()).not.toContain('Planned');
      await setGrid(GRID_MAX, 1);
      expect(off('Columns +')).toBe(true);
      expect(byTestId('planned-black')).toHaveLength(2 * (GRID_MAX - 1));
      await setGrid(1, 1);
    });

    it('a Grid on a panel this plugin drew takes its four lines away at 3 and 2 Columns, and nothing at 1', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      const seen: number[][] = [];
      for (const n of [3, 2, 1]) {
        await setGrid(n, 1);
        seen.push([byTestId('planned-black').length, byTestId('planned-white').length, byTestId('removed-line').length]);
      }
      expect(seen).toEqual([[12, 0, 4], [8, 0, 4], [0, 0, 0]]);
    });

    it('one press of Columns is one step for Undo, and the new panels stay selected', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await setGrid(2, 1);
      expect(texts()).toContain('Planned: 1 split');
      expect(texts()).toContain('2 panels selected');
      await tap({x: 300, y: 600});
      expect(texts()).toContain('1 panel selected');
      await press('Undo');
      expect(byTestId('planned-black')).toHaveLength(0);
      expect([off('Undo'), texts().includes('Planned')]).toEqual([true, false]);
      expect(texts()).toContain('1 panel selected');
    });

    it('a Grid on a half of a planned split adds a split and keeps the first; the log counts the change before it', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await setGrid(2, 1);
      const first = [byTestId('planned-black').length, byTestId('planned-white').length];
      await tap({x: 300, y: 600});
      expect(gridValue('Columns')).toBe(1);
      const seen: number[] = [];
      for (const n of [3, 2, 1]) {
        await setGrid(n, 1);
        seen.push(byTestId('planned-black').length);
      }
      expect(seen).toEqual([first[0] + 4, first[0] + 2, first[0]]);
      expect(texts()).toContain('Planned: 1 split');
      await setGrid(2, 1);
      expect(previewLines().pop()).toMatch(/grid 2 across 1 down, 1 split, .* 1 earlier change shown$/);
      expect(texts()).toContain('Planned: 2 splits');
      await press('Undo');
      expect(texts()).toContain('Planned: 1 split');
      expect(byTestId('planned-black')).toHaveLength(first[0]);
    });

    it('a second press on Grid puts Columns and Rows away; a line button and a selected line do too', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Grid');
      const rows = () => byTestId('tool-row').map(r => r.findAllByType(Text)[0].props.children);
      expect(rows()).toEqual(['Columns', 'Rows']);
      await press('Grid');
      expect(rows()).toEqual(['X', 'Y', 'Left end', 'Right end', 'Angle']);
      await press('Grid');
      await press('Vertical line');
      expect(rows()).toEqual(['X', 'Y', 'Left end', 'Right end', 'Angle']);
      await press('Grid');
      expect(byLabel('Vertical line')!.props.accessibilityState.selected).toBe(false);
      expect(rows()).toEqual(['Columns', 'Rows']);
      await tap(A);
      await tap({x: 824, y: 600});
      expect(textList()).toContain('Angle');
      expect(byLabel('Columns +')).toBeUndefined();
    });

    it('Layout can always be used; its page lists the layouts, a tap on one draws it, and the tick shows it', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(off('Layout')).toBe(false);
      await tap(A);
      expect(off('Layout')).toBe(false);
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(off('Layout')).toBe(false);
      await press('Layout');
      expect(textList()[0]).toBe('Layout');
      const rows = () => tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow');
      const ticked = () => rows().filter(r => r.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'Tick').length > 0).map(r => r.props.name);
      expect(rows().map(r => r.props.name)).toEqual(LAYOUTS.map(l => l.label));
      expect(ticked()).toEqual([]);
      await back();
      expect(texts()).not.toContain('Planned');
      const pick = LAYOUTS[LAYOUTS.length - 1].label;
      await press('Layout');
      await press(pick);
      layOut();
      await searchDone();
      expect(textList()[0]).toBe('Comic Panels');
      expect(texts()).toContain('Planned: 1 split');
      expect(byTestId('planned-black').length).toBeGreaterThan(0);
      await press('Layout');
      expect(ticked()).toEqual([pick]);
      await back();
      await press('Undo');
      expect(texts()).not.toContain('Planned');
      expect(mockDevice.draws).toHaveLength(0);
    });

    describe('Layout replaces every panel of a page that has panels (TASK-0103)', () => {
      const REPLACES = 'A layout replaces every panel on this page.';

      it('can be used with nothing, one panel, several panels and a line selected', async () => {
        await open(BUTTON_COMIC_PANELS);
        expect(off('Layout')).toBe(false);
        await tap(A);
        expect(off('Layout')).toBe(false);
        await tap(B);
        expect(off('Layout')).toBe(false);
        await press('Deselect all');
        expect(off('Layout')).toBe(false);
        await tap(A);
        await tap({x: 824, y: 600});
        expect(textList()).toContain('Angle');
        expect(off('Layout')).toBe(false);
      });

      it('says before the pick that every panel is replaced, and plans nothing when the list is left with ‹', async () => {
        await open(BUTTON_COMIC_PANELS);
        await tap(A);
        await press('Layout');
        expect(bandTexts()).toContain(REPLACES);
        await back();
        expect(texts()).not.toContain('Planned');
        expect(byTestId('planned-black')).toHaveLength(0);
        expect(off('Undo')).toBe(true);
        expect(mockDevice.draws).toHaveLength(0);
      });

      it('says that the template\'s panels stay with Draw as "Lines on a layer", and not with Template on Update this page', async () => {
        mockDevice.templateRects = [{left: 200, top: 200, right: 1700, bottom: 2300}];
        await open(BUTTON_COMIC_PANELS);
        await press('Layout');
        expect(bandTexts().join(' ')).toContain(REPLACES + " The template's panels stay in the background.");
        await back();
        await setDrawAs('Template');
        await press('Layout');
        expect(bandTexts().join(' ')).toContain(REPLACES);
        expect(bandTexts().join(' ')).not.toContain('stay in the background');
        await back();
      });

      it('says nothing of it on a page with no panels', async () => {
        mockDevice.elements = [];
        await open(BUTTON_COMIC_PANELS);
        await press('Layout');
        expect(bandTexts().join('')).not.toContain('replaces');
        expect(texts()).not.toContain(REPLACES);
        await back();
      });

      it('a pick plans the layout in the place of the panels, one Undo brings them back, and a second pick changes the first', async () => {
        // The ticks of a page stay with it while the plugin runs, so each test that picks has a page of its own.
        mockDevice.pageIndex = 41;
        await open(BUTTON_COMIC_PANELS);
        const before = byTestId('planned-black').length;
        await tap(A);
        await press('Layout');
        await press('2 x 2');
        layOut();
        await searchDone();
        expect(textList()[0]).toBe('Comic Panels');
        expect(byTestId('planned-black').length).toBeGreaterThan(0);
        expect(texts()).toContain('4 panels selected');
        await press('Layout');
        await press('2 rows');
        layOut();
        await searchDone();
        expect(texts()).toContain('2 panels selected');
        await press('Undo');
        expect(texts()).toContain('4 panels selected');
        await press('Undo');
        layOut();
        await searchDone();
        expect(byTestId('planned-black')).toHaveLength(before);
        expect(off('Undo')).toBe(true);
        expect(texts()).toContain('1 panel selected');
        expect(mockDevice.draws).toHaveLength(0);
      });

      it('Draw after the pick takes away and draws the same lines as Start again and the layout pressed one after the other', async () => {
        const run = async (page: number, steps: () => Promise<void>) => {
          mockDevice.draws = [];
          mockDevice.pageIndex = page;
          await open(BUTTON_COMIC_PANELS);
          await steps();
          await press('Draw');
          expect(mockDevice.draws).toHaveLength(1);
          return JSON.stringify(mockDevice.draws[0].changes);
        };
        const pickLayout = async () => {
          await press('Layout');
          await press('2 x 2');
          layOut();
          await searchDone();
        };
        const one = await run(42, async () => {
          await tap(A);
          await pickLayout();
        });
        const two = await run(43, async () => {
          await press('Start again');
          await pickLayout();
        });
        expect(one.length).toBeGreaterThan(10);
        expect(two).toBe(one);
      });
    });

    it('"Outer border" shows with Grid while the area inside the margins is selected, and draws the four lines round it', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      await press('Grid');
      await press('Outer border');
      await searchDone();
      expect(byTestId('planned-black')).toHaveLength(4);
      expect(texts()).toContain('Planned: 1 split');
      expect(findButton('Outer border')).toBeUndefined();
    });

    it('two Columns split each of the two selected panels, and 1 by 1 takes the split out of the plan again', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await tap(B);
      await setGrid(3, 1);
      expect(previewLines().pop()).toMatch(/^CPTIME split preview: grid 3 across 1 down, 2 split, 0 left, 8 black lines, 8 white marks/);
      await setGrid(1, 1);
      expect(texts()).not.toContain('Planned');
      expect(texts()).toContain('2 panels selected');
      await setGrid(2, 1);
      await press('Draw');
      const split = mockDevice.draws[0].changes[0] as {kind: string; points: Point[]};
      expect(split.points).toHaveLength(2);
    });

    it('a panel with a slanted side that this plugin drew is split with a slanted line and merged with its other half; Draw gets the lines and the old lines to take away (TASK-0037)', async () => {
      // C cut by a slanted cut from 0.4 of the way along its top to 0.6 along its bottom, as this plugin draws it: each half
      // is four lines of this plugin, one of them slanted.
      const own = 'cp1|aaaaaa|p1';
      mockDevice.elements = [
        ...box(0, 0, 200, 200, 800, 1000),
        ...box(10, 0, 848, 200, 1700, 1000),
        line(50, 2, {x: 200, y: 1200}, {x: 416, y: 1200}, own),
        line(51, 2, {x: 416, y: 1200}, {x: 536, y: 2000}, own),
        line(52, 2, {x: 536, y: 2000}, {x: 200, y: 2000}, own),
        line(53, 2, {x: 200, y: 2000}, {x: 200, y: 1200}, own),
        line(54, 2, {x: 464, y: 1200}, {x: 800, y: 1200}, own),
        line(55, 2, {x: 800, y: 1200}, {x: 800, y: 2000}, own),
        line(56, 2, {x: 800, y: 2000}, {x: 584, y: 2000}, own),
        line(57, 2, {x: 464, y: 1200}, {x: 584, y: 2000}, own),
      ];
      const leftHalf = {x: 300, y: 1600};
      const rightHalf = {x: 700, y: 1600};
      await open(BUTTON_COMIC_PANELS);
      // Merge is on for the two halves and plans the outline from before the cut: two plain black lines, no white mark.
      await tap(leftHalf);
      await tap(rightHalf);
      expect(texts()).toContain('2 panels selected');
      expect(off('Merge')).toBe(false);
      await press('Merge');
      expect(logged().filter(l => l.startsWith('CPTIME merge: ')).pop()).toBe('CPTIME merge: 2 panels, 1 slanted gap, 2 black lines, 0 white marks, 6 taken away');
      expect(byTestId('planned-white')).toHaveLength(0);
      expect(byTestId('planned-black')).toHaveLength(2);
      await press('Undo');
      // Undo gave the selection back too, both halves of it (TASK-0058); the right half leaves it.
      expect(texts()).toContain('2 panels selected');
      await tap(rightHalf);
      // Grid is not offered on a slanted panel (TASK-0061). A line down the left half, slanted between its two sides, does the same.
      expect(off('Grid')).toBe(true);
      await press('Vertical line');
      await tap(leftHalf);
      expect(texts()).not.toContain('cannot be split');
      for (const step of ['Top end −', 'Top end −', 'Bottom end +', 'Bottom end +']) {
        await press(step);
        await searchDone();
      }
      expect(byTestId('planned-white')).toHaveLength(0);
      expect(texts()).toContain('Planned: 1 split');
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      const split = mockDevice.draws[0].changes[0] as PlannedChange & {lines: {white: boolean; a: Point; b: Point}[]; removes: {kind: string; ref?: number}[]};
      expect(split.kind).toBe('split');
      expect(split.lines.filter(l => !l.white)).toHaveLength(8);
      expect(split.lines.filter(l => !l.white && l.a.x !== l.b.x && l.a.y !== l.b.y)).toHaveLength(3);
      // The four old lines of the half, the slanted one among them, go.
      expect(split.removes.map(r => r.ref).sort((x, y) => (x ?? 0) - (y ?? 0))).toEqual([50, 51, 52, 53]);
    });

    it('Page set-up shows Top, Left, Bottom and Right; a margin moves the empty page\'s area and is kept', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(textList()).not.toContain('Top margin');
      await openSetUp();
      for (const name of ['This page', 'New pages', 'Top margin', 'Left margin', 'Bottom margin', 'Right margin']) {
        expect(textList()).toContain(name);
      }
      for (const name of ['Top margin', 'Left margin', 'Bottom margin', 'Right margin']) {
        expect(numberOf(name)).toBe('120 px');
      }
      await back();
      // The empty page opens selected.
      expect(texts()).toContain('1 panel selected');
      const areaTop = () => boxOf(byTestId('empty-page-area')[0]).top;
      const before = areaTop();
      await openSetUp();
      await typeNumber('Top margin', '300 px');
      expect(numberOf('Top margin')).toBe('300 px');
      await back();
      expect(texts()).toContain('1 panel selected');
      expect(areaTop()).toBeGreaterThan(before);
      await press('Layout');
      await press('2 x 2');
      layOut();
      await searchDone();
      expect(byTestId('planned-black').length).toBeGreaterThan(0);
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      expect(mockDevice.draws[0].opts.margin).toEqual({top: 300, left: 120, bottom: 120, right: 120});
      // The 2 × 2 layout on the empty page: four new panels, so more than one box of lines; the top one starts at 300.
      const split = mockDevice.draws[0].changes[0] as {kind: string; lines: {white: boolean; a: Point; b: Point}[]};
      expect(split.kind).toBe('split');
      expect(split.lines.filter(l => !l.white).length).toBeGreaterThan(4);
      expect(Math.min(...split.lines.map(l => Math.min(l.a.y, l.b.y)))).toBe(300);
      // A margin set for this page is not kept: the next empty page has the value for new pages (TASK-0166).
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      await openSetUp();
      expect(numberOf('Top margin')).toBe('120 px');
      await back();
    });

    it('the page shows the two gaps, Horizontal and Vertical, each 12 to 96 px; a changed gap moves the lines of the next Grid (TASK-0030)', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(textList().filter(t => t === 'Gap')).toHaveLength(2);
      expect(byTestId('main-gaps')).toHaveLength(1);
      const shown = (name: string) => numberOf(name);
      expect(shown('Horizontal gap')).toBe('48 px');
      expect(shown('Vertical gap')).toBe('48 px');
      /** The inner gaps of a 2 x 2 grid on the screen: between the two middle upright lines and the two middle level lines. */
      const innerGaps = () => {
        const boxes = byTestId('planned-black').map(n => Object.assign({}, ...[n.props.style].flat()) as {left: number; top: number; width: number; height: number});
        const at = (values: number[]) => [...new Set(values.map(v => Math.round(v * 10) / 10))].sort((p, q) => p - q);
        const xs = at(boxes.filter(b => b.height > b.width).map(b => b.left));
        const ys = at(boxes.filter(b => b.width > b.height).map(b => b.top));
        expect(xs).toHaveLength(4);
        expect(ys).toHaveLength(4);
        return {across: xs[2] - xs[1], down: ys[2] - ys[1]};
      };
      await setGrid(2, 2);
      const before = innerGaps();
      expect(before.across).toBeCloseTo(before.down, 0);
      await undoAll();
      // A narrower Horizontal gap brings the two middle upright lines closer; the level lines stay as they were.
      await typeNumber('Horizontal gap', '20 px');
      expect(shown('Horizontal gap')).toBe('20 px');
      await setGrid(2, 2);
      const narrower = innerGaps();
      expect(narrower.across / before.across).toBeCloseTo(20 / 48, 1);
      expect(narrower.down).toBeCloseTo(before.down, 1);
      await undoAll();
      // A wider Vertical gap moves the two middle level lines apart.
      await typeNumber('Vertical gap', '80 px');
      await setGrid(2, 2);
      const wider = innerGaps();
      expect(wider.across).toBeCloseTo(narrower.across, 1);
      expect(wider.down / before.down).toBeCloseTo(80 / 48, 1);
      // Draw plans the lines with both gaps: middles 20 px apart from left to right, 80 px apart from top to bottom.
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      const split = mockDevice.draws[0].changes[0] as {kind: string; lines: {white: boolean; a: Point; b: Point}[]};
      const middles = (values: number[]) => [...new Set(values)].sort((p, q) => p - q);
      const xs = middles(split.lines.filter(l => !l.white && l.a.x === l.b.x).map(l => l.a.x));
      const ys = middles(split.lines.filter(l => !l.white && l.a.y === l.b.y).map(l => l.a.y));
      expect(xs[2] - xs[1]).toBe(20);
      expect(ys[2] - ys[1]).toBe(80);
      // A gap picked on the working page stays on this page: an empty page opens with the values for new pages (TASK-0166).
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      expect(shown('Horizontal gap')).toBe('48 px');
      expect(shown('Vertical gap')).toBe('48 px');
    });

    it('the Border colour row sits under Border width and shows three grey squares; Light grey shows the planned lines in light grey, and Draw passes pen colour 201 (TASK-0029, TASK-0034)', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      const rowsInOrder = textList();
      expect(rowsInOrder.indexOf('Colour')).toBeGreaterThan(rowsInOrder.indexOf('Width'));
      expect(rowsInOrder.indexOf('Colour')).toBeLessThan(rowsInOrder.indexOf('Gap'));
      const names = ['Black', 'Dark grey', 'Light grey'];
      const squares = () => names.map(n => byLabel(n)!);
      const selectedNow = () => squares().filter(s => s.props.accessibilityState?.selected).map(s => s.props.accessibilityLabel);
      const shown = () => selectedNow()[0];
      // Three squares, each filled with its own grey; no drop-down with the words.
      expect(squares().map(s => (Object.assign({}, ...[s.findByProps({testID: 'colour-square'}).props.style].flat()) as {backgroundColor: string}).backgroundColor)).toEqual(['#000000', '#9d9d9d', '#c9c9c9']);
      expect(tree.root.findAll(n => n.props.testID === 'dropDown-list')).toHaveLength(0);
      expect(selectedNow()).toEqual(['Black']);
      const frameColour = (name: string) => (Object.assign({}, ...[byLabel(name)!.props.style].flat()) as {borderColor: string}).borderColor;
      expect(names.map(frameColour)).toEqual(['#000000', '#ffffff', '#ffffff']);
      await press('Light grey');
      expect(selectedNow()).toEqual(['Light grey']);
      expect(names.map(frameColour)).toEqual(['#ffffff', '#ffffff', '#000000']);
      // A tap on a square opens no list.
      expect(tree.root.findAll(n => n.props.testID === 'dropDown-list')).toHaveLength(0);
      const fills = () => [...new Set(byTestId('planned-black').map(n => (Object.assign({}, ...[n.props.style].flat()) as {backgroundColor: string}).backgroundColor))];
      await setGrid(2, 1);
      expect(fills()).toEqual(['#c9c9c9']);
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      const split = mockDevice.draws[0].changes[0] as {kind: string; lines: {white: boolean; penColor: number}[]};
      expect(split.lines.filter(l => !l.white).length).toBeGreaterThan(0);
      expect([...new Set(split.lines.filter(l => !l.white).map(l => l.penColor))]).toEqual([201]);
      // A colour picked on the working page is for that page only: the next empty page has the one for new pages (TASK-0166).
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      expect(shown()).toBe('Black');
    });

    it('Border off of a panel this plugin drew: the picture shows the lines gone, Undo takes it back, and Draw gets the four lines to take away and nothing new', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      await press('Border off');
      expect(logged().filter(l => l.startsWith('CPTIME edit preview: ')).pop()).toBe('CPTIME edit preview: remove selected panels, 1 panel, 0 black lines, 0 white marks, 4 taken away');
      expect(texts()).toContain('Planned: 1 removal');
      // The four lines of C are covered over the picture.
      expect(byTestId('removed-line')).toHaveLength(4);
      await press('Undo');
      expect(texts()).not.toContain('Planned: 1 removal');
      // Undo gave the selection back too: C is selected again (TASK-0058).
      expect(texts()).toContain('1 panel selected');
      await press('Border off');
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      const sent = mockDevice.draws[0].changes[0] as Sent;
      expect(sent.kind).toBe('remove');
      expect(sent.lines).toEqual([]);
      expect((sent.removes ?? []).map(r => r.ref).sort((p, q) => (p ?? 0) - (q ?? 0))).toEqual([40, 41, 42, 43]);
    });

    it("Border off of a panel of the user's lines plans four white marks and no black line, and Draw gets them", async () => {
      // With the widths the Supernote gives for a straight line.
      mockDevice.elements = PAGE.map(e => ({...e, widthPx: 6}));
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Border off');
      // "Layer on top" lays no white inside the panel: the lines stay in sight, and the band says whose they are (TASK-0131).
      await nothingDue();
      // Only the stubs at the corners, which lie outside the panel, are still white.
      expect(byTestId('planned-white').filter(n => Math.max(boxOf(n).width, boxOf(n).height) > 10)).toEqual([]);
      expect(byTestId('old-border').length).toBeGreaterThan(0);
      expect(bandTexts()).toEqual(['!', oldBorderWarning({template: false, layers: ['Main Layer']})]);
      expect(byTestId('warning-sign')).toHaveLength(1);
      // The band keeps its usual height.
      expect(measure(tree.toJSON() as unknown as HostNode, 1024, 1365).places['status-band'].height).toBe(BAND_HEIGHT);
      await press('Draw');
      const sent = mockDevice.draws[0].changes[0] as Sent;
      expect(sent.kind).toBe('remove');
      expect(sent.lines.filter(l => l.white).length).toBeGreaterThanOrEqual(4);
      expect(sent.lines.filter(l => !l.white)).toEqual([]);
      expect(sent.removes).toBeUndefined();
    });

    it('Border width and Border colour of a panel this plugin drew: Draw gets its four lines in the new width and colour', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      await press('Border width');
      await press('1.0');
      await searchDone();
      await press('Dark grey');
      await searchDone();
      await press('Draw');
      const sent = mockDevice.draws[0].changes[mockDevice.draws[0].changes.length - 1] as Sent;
      expect(sent.kind).toBe('style');
      expect(sent.lines.filter(l => !l.white).map(l => [l.units, l.penColor])).toEqual(Array(4).fill([1152, 157]));
      // Both are kept while the plugin runs; put them back for the tests after this one.
      await drawClosed();
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      await press('Border width');
      await press(DEFAULT_BORDER_WIDTH.label);
      await press('Black');
    });

    it('after the borders of a panel are taken off, the empty place stays selected: it takes a Grid and a Border width, and one Undo brings the border back (TASK-0108)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      await press('Border off');
      expect(texts()).toContain('1 panel selected');
      expect(shades()).toBeGreaterThan(0);
      // Border off is black while the panel has no border: a tap would bring all four back (TASK-0109).
      expect(['Border off', 'Merge', 'Clear drawing', 'Grid'].map(off)).toEqual([false, true, true, false]);
      await press('Undo');
      expect(texts()).toContain('1 panel selected');
      expect([off('Border off'), off('Clear drawing'), off('Undo')]).toEqual([false, false, true]);
      await press('Border off');
      await press('Border width');
      await press('1.0');
      await searchDone();
      // The place is a panel with a border again.
      expect(texts()).toContain('1 panel selected');
      expect(off('Border off')).toBe(false);
      await press('Draw');
      const sent = mockDevice.draws[0].changes[mockDevice.draws[0].changes.length - 1] as Sent;
      expect(sent.lines.filter(l => !l.white).map(l => l.units)).toEqual(Array(4).fill(1152));
      // The width is kept while the plugin runs; put it back for the tests after this one.
      await drawClosed();
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      await press('Border width');
      await press(DEFAULT_BORDER_WIDTH.label);
    });

    it('an empty place is found and selected by a tap after a new opening, and a tap beside a slanted border says why not (TASK-0108)', async () => {
      mockDevice.elements = PAGE.slice(0, 8);
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      expect(texts()).toContain('1 panel selected');
      expect(off('Border off')).toBe(false);
      await tap(C);
      expect(texts()).toContain('No panel selected');
      const slant: [Point, Point][] = [[{x: 1048, y: 200}, {x: 1700, y: 200}], [{x: 1700, y: 200}, {x: 1700, y: 1200}], [{x: 1700, y: 1200}, {x: 748, y: 1200}], [{x: 748, y: 1200}, {x: 1048, y: 200}]];
      mockDevice.elements = slant.map(([a, b], i) => line(i, 0, a, b));
      await open(BUTTON_COMIC_PANELS);
      await tap({x: 300, y: 600});
      expect(texts()).toContain(SLANTED_SPOT_MESSAGE);
      expect(texts()).not.toContain('1 panel selected');
    });

    it('Border off is one switch: black after it took the borders, white again after it put them back, and Draw writes it (TASK-0119)', async () => {
      await open(BUTTON_COMIC_PANELS);
      const state = () => byLabel('Border off')!.props.accessibilityState;
      await tap(C);
      expect(state()).toEqual({disabled: false, selected: false});
      await press('Border off');
      expect(state()).toEqual({disabled: false, selected: true});
      expect(texts()).toContain('1 panel selected');
      // The picture outlines the kept shape (TASK-0117).
      expect(byTestId('kept-outline')).toHaveLength(1);
      await press('Border off');
      expect(state()).toEqual({disabled: false, selected: false});
      expect(byTestId('kept-outline')).toHaveLength(0);
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
    });

    it('Redo after Undo of Border off leaves the empty place selected again (TASK-0108, TASK-0111)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      await press('Border off');
      await press('Undo');
      expect([off('Border off'), off('Redo')]).toEqual([false, false]);
      await press('Redo');
      expect(texts()).toContain('1 panel selected');
      expect(['Border off', 'Merge', 'Clear drawing', 'Grid', 'Undo', 'Redo'].map(off)).toEqual([false, true, true, false, false, true]);
      await press('Undo');
      expect(off('Border off')).toBe(false);
    });

    it('Border off is off with nothing selected and with only the area inside the margins, and no button leads to a Split or an Edit page', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(toolGroups()).toEqual([['Horizontal line', 'Vertical line', 'Grid', 'Merge', 'Snap'], ['Select all', 'Deselect all', 'Border off', 'Clear drawing'], ['Undo', 'Redo', 'Start again', 'Layout']]);
      for (const gone of ['Split', 'Edit', 'Remove', 'Remove line', 'Manual', 'Reset']) {
        expect(findButton(gone)).toBeUndefined();
      }
      const app = jest.requireActual('fs').readFileSync(require.resolve('../App.tsx'), 'utf8') as string;
      expect(app).not.toMatch(/SplitPage|EditPage/);
      expect(off('Border off')).toBe(true);
      await tap(A);
      expect(off('Border off')).toBe(false);
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(texts()).toContain('1 panel selected');
      expect(off('Border off')).toBe(true);
    });
  });

  describe('Page set-up (TASK-0065)', () => {
    const shown = (name: string) => byLabel(name)!.findAllByType(Text)[0].props.children;

    it('opens with its three rows, a change works at once, and ‹ comes back with the plan as it was', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await tap(B);
      await press('Merge');
      const before = byTestId('planned-black').length;
      await openSetUp();
      expect(title()).toBe('Page Set-Up');
      const rows = tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow').map(r => r.props.name);
      // The layer to draw on is chosen from its own row under the picture, not here (TASK-0098).
      // The values stand in a table above this row (TASK-0164).
      expect(rows).toEqual(['Panel layers']);
      expect(byLabel('Layer')).toBeUndefined();
      expect(byLabel('Draw on layer')).toBeUndefined();
      expect(layersValue()).toBe('Background Layer, Panels, Main Layer');
      await back();
      await press('Draw on layer');
      await press('Sketch');
      layOut();
      expect(rowValue('Draw on layer')).toBe('Sketch');
      expect(chosenPanels()).toEqual(['Layer']);
      expect(texts()).toContain('Planned: 1 merge');
      expect(byTestId('planned-black')).toHaveLength(before);
      await press('Draw');
      expect(mockDevice.draws[0].opts.layer).toEqual({kind: 'existing', layerId: 1});
    });

    it('Draw as "Template" shows the row Page on Page set-up; the working page keeps its warning in sight whatever is selected', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(byTestId('template-warnings')).toHaveLength(0);
      await openSetUp();
      expect(byTestId('template-rows')).toHaveLength(0);
      await back();
      await press('Template');
      await openSetUp();
      await press('Page');
      await press('Update this page');
      expect(title()).toBe('Page Set-Up');
      await back();
      expect(chosenPanels()).toEqual(['Template']);
      // The notes about "Template" stand in the band (TASK-0154).
      const warned = () => bandTexts().join(' ').includes(TEMPLATE_PAGE_REPLACED_WARNING);
      expect(warned()).toBe(true);
      await tap(A);
      expect(warned()).toBe(true);
      await press('Vertical line');
      expect(warned()).toBe(true);
      await tap(A);
      expect(warned()).toBe(true);
      expect(off('Draw')).toBe(false);
    });

    const bandSays = () => bandTexts().join(' ');

    it('Draw as "Template" starts on Update this page; before Draw the page says it is replaced and undo cannot take it back, and Draw updates it (TASK-0095)', async () => {
      mockDevice.pageIndex = 17;
      await open(BUTTON_COMIC_PANELS);
      await press('Template');
      await openSetUp();
      expect(texts()).not.toContain('p18');
      expect(shown('Page')).toBe('Update this page');
      expect(byLabel('Save as template')).toBeUndefined();
      // Nothing stands at the foot of Page set-up (TASK-0170): the band of the working page warns before Draw.
      expect(texts()).not.toContain(CANNOT_UNDO_MESSAGE);
      await back();
      expect(CANNOT_UNDO_MESSAGE).toContain("The Supernote's undo cannot take this back.");
      await press('Start again');
      await setGrid(2, 1);
      expect(bandSays()).toContain(TEMPLATE_PAGE_REPLACED_WARNING);
      await press('Draw');
      expect(mockDevice.templates).toEqual(['update']);
    });

    it('a Draw with Template names the lines of the user that are panel borders (TASK-0130)', async () => {
      mockDevice.pageIndex = 34;
      // As the device reads them: each straight line with its width.
      mockDevice.elements = PAGE.map(e => ({...e, widthPx: 8}));
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await tap(A);
      await press('Grid');
      await searchDone();
      await press('Draw');
      // The eight sides of A and B, the two panels the user drew on Main Layer; the lines on Panels are this plugin's.
      expect(mockDevice.borders).toHaveLength(8);
    });

    it('"Draw on layer" is grey and takes no tap while "Template" is chosen and Draw will make a template (TASK-0149)', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(off('Draw on layer')).toBe(false);
      await setDrawAs('Template');
      expect(off('Draw on layer')).toBe(true);
      expect(boxOf(byLabel('Draw on layer')!).opacity).toBe(0.4);
      expect(rowTexts('Draw on layer')[1]).toBe('The template uses no layer.');
      await setDrawAs('Layer');
      expect(off('Draw on layer')).toBe(false);
    });

    it('with "Add an empty page" and a line planned, "Draw on layer" is on: the open page keeps the lines Draw puts on that layer (TASK-0154)', async () => {
      mockDevice.pageIndex = 35;
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await openSetUp();
      await press('Page');
      await press('Add an empty page');
      await back();
      // Nothing planned: Draw puts no line on a layer.
      expect(off('Draw on layer')).toBe(true);
      await press('Start again');
      await setGrid(2, 1);
      expect(off('Draw on layer')).toBe(false);
      expect(rowTexts('Draw on layer')[1]).toBe('The layer the panels are drawn on.');
      // "Update this page" takes the open page away, so there the choice has no lasting effect.
      await openSetUp();
      await press('Page');
      await press('Update this page');
      await back();
      expect(off('Draw on layer')).toBe(true);
    });

    it('the row "Templates" opens the saved templates from the working page, and ‹ comes back to it (TASK-0154)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await press('Templates');
      expect(title()).toBe('Templates');
      await press('Back');
      expect(byTestId('main-page')).not.toHaveLength(0);
    });

    it('"Draw on layer" says whether the chosen layer goes on top or stays because the drawing is on it (TASK-0154)', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(rowTexts('Draw on layer')[1]).toBe(LAYER_ON_TOP_SENTENCE);
      await press('Draw on layer');
      await press('Main Layer');
      layOut();
      expect(rowTexts('Draw on layer')[1]).toBe(LAYER_STAYS_SENTENCE);
    });

    it('on a window 1024 wide and lower, the three rows and a band with a warning fit, and nothing is cut off (TASK-0154)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await press('Template');
      const usual = Dimensions.get('window');
      const lower = {width: 1024, height: 1280, scale: 1, fontScale: 1};
      act(() => Dimensions.set({window: lower, screen: lower}));
      await tap(A);
      await press('Vertical line');
      await tap(A);
      const space = measure(tree.toJSON() as unknown as HostNode, 1024, 1280).places['picture-space'];
      act(() => byTestId('main-picture-area')[0].props.onLayout({nativeEvent: {layout: {width: space.width, height: space.height}}}));
      const {places, cut, taps} = measure(tree.toJSON() as unknown as HostNode, 1024, 1280);
      expect(bandTexts()).toContain(TEMPLATE_PAGE_REPLACED_WARNING);
      expect(cut).toEqual([]);
      const setUp = taps.find(t => t.name === 'Page set-up')!.at;
      expect(setUp.top + setUp.height).toBeLessThanOrEqual(1280);
      expect(places.picture.top + places.picture.height).toBeLessThanOrEqual(places['under-rows'].top);
      expect(places.tools.top + places.tools.height).toBeLessThanOrEqual(places['under-rows'].top);
      act(() => Dimensions.set({window: usual, screen: usual}));
    });

    it('on a page where Update this page is refused, Page shows No change with Save No, the page says Draw makes no template, and Draw only draws the lines (TASK-0095)', async () => {
      mockDevice.pageIndex = 18;
      const items = [{type: 501, numInPage: 1, layerNum: 0}];
      mockDevice.templateFacts = {items, keyWords: 0};
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      const refused = updateRefusal(updateBlockers(items, []));
      expect(refused).toContain('it has a quote or digest text');
      expect(texts()).toContain(bandRefusal(updateBlockers(items, [])));
      expect(bandSays()).toContain(LINES_ONLY_MESSAGE);
      expect(bandSays()).not.toContain(TEMPLATE_PAGE_REPLACED_WARNING);
      // Nothing planned and no template to make: Draw has nothing to do.
      expect(off('Draw')).toBe(true);
      // Draw draws lines on the layer after all, so the layer row stays on (TASK-0149).
      expect(off('Draw on layer')).toBe(false);
      expect(rowTexts('Draw on layer')[1]).toBe('The layer the panels are drawn on.');
      await openSetUp();
      expect(shown('Page')).toBe('No change');
      // Page set-up says it in full (TASK-0154).
      expect(texts()).toContain(refused);
      expect(texts()).toContain(LINES_ONLY_MESSAGE);
      await back();
      await press('Start again');
      await setGrid(2, 1);
      expect(off('Draw')).toBe(false);
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      expect(mockDevice.templates).toEqual([]);
    });

    it('every warning and note that can stand in the band together with "Template" leaves the last row in the window (TASK-0154)', async () => {
      const items = [{type: 501, numInPage: 1, layerNum: 0}, {type: 9999, numInPage: 2, layerNum: 0}];
      mockDevice.pageIndex = 19;
      mockDevice.templateFacts = {items, keyWords: 0};
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await tap(A);
      await setGrid(2, 2);
      const short = bandRefusal(updateBlockers(items, []));
      expect(bandTexts().join(' ')).toContain(short);
      const usual = Dimensions.get('window');
      const worst = [noUndoWarning('neighbours'), noUndoWarning('layers')].sort((a, b) => b.length - a.length)[0];
      const thin = thinBorderLine(12)!;
      // With "Update this page" refused Draw only draws the lines; with "Add an empty page" it still makes a page. With a hidden template the band says why, and nothing about lines only.
      const cases: {warnings: string[][]; line: string[]; notes: string[][]}[] = [
        {warnings: [[], [worst]], line: [short], notes: [[LINES_ONLY_MESSAGE], [LINES_ONLY_MESSAGE, thin]]},
        {warnings: [[TEMPLATE_PAGE_WARNING], [worst, TEMPLATE_PAGE_ADDED]], line: [''], notes: [[], [thin], [OLD_BACKGROUND_OUT_MESSAGE, thin]]},
        {warnings: [[keyWordsWarning(12), TEMPLATE_PAGE_REPLACED_WARNING], [keyWordsWarning(12), worst, TEMPLATE_PAGE_REPLACED]], line: [''], notes: [[], [OLD_BACKGROUND_OUT_MESSAGE, thin]]},
        {warnings: [[], [worst]], line: [HIDDEN_TEMPLATE_REFUSAL], notes: [[], [thin]]},
      ];
      // Each can also stand under the warning about a Draw that never ended, said once when the page opens.
      cases.forEach(c => c.warnings.push(...c.warnings.map(w => [unfinishedRunText(19), ...w])));
      const over: string[] = [];
      for (const size of [{width: 1024, height: 1365}, {width: 1404, height: 1872}]) {
        const win = {...size, scale: 1, fontScale: 1};
        act(() => Dimensions.set({window: win, screen: win}));
        const space = measure(tree.toJSON() as unknown as HostNode, size.width, size.height).places['picture-space'];
        act(() => byTestId('main-picture-area')[0].props.onLayout({nativeEvent: {layout: {width: space.width, height: space.height}}}));
        // The page with another band in it. A copy, not through JSON: that would drop what takes a tap.
        const withBand = (n: HostNode, band: HostNode): HostNode =>
          n.props.testID === 'status-band' ? band : {...n, children: n.children?.map(k => (typeof k === 'string' ? k : withBand(k, band))) ?? null};
        const page = tree.toJSON() as unknown as HostNode;
        for (const c of cases) {
          for (const warnings of c.warnings) {
            for (const said of c.line) {
              for (const notes of c.notes) {
                const text = [said, ...notes].filter(t => t !== '').join(' ');
                let band!: TestRenderer.ReactTestRenderer;
                act(() => {
                  band = TestRenderer.create(<StatusBand text={text} warning={warnings.join(' ')} onHelp={() => {}} />);
                });
                const swapped = withBand(page, band.toJSON() as unknown as HostNode);
                const {taps, cut} = measure(swapped, size.width, size.height);
                const last = taps.find(t => t.name === 'Page set-up')!.at;
                const below = last.top + last.height - size.height;
                if (below > 0 || cut.length > 0) {
                  over.push(`${size.width}: ${Math.round(below)} below, cut ${cut.join('; ')}: ${warnings.join(' ')} | ${text}`);
                }
              }
            }
          }
        }
      }
      act(() => Dimensions.set({window: usual, screen: usual}));
      expect(over).toEqual([]);
    });

    it('says nothing about partly erased strokes before Draw, also after Start again (TASK-0114)', async () => {
      mockDevice.pageIndex = 32;
      const erased = (numInPage: number) => ({type: 0, numInPage, layerNum: 2, pointCount: 0, contourCount: 8});
      mockDevice.templateFacts = {items: [erased(1), erased(2)], keyWords: 0};
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      expect(texts()).not.toContain('partly erased');
      await press('Start again');
      await setGrid(2, 1);
      expect(texts()).not.toContain('partly erased');
      expect(bandSays()).toContain(TEMPLATE_PAGE_REPLACED_WARNING);
    });

    it('other ticks under Panel layers count a planned clear again before Draw, and Undo gives the old number back', async () => {
      // On Sketch, which is not ticked: a stroke and a straight line inside A. Once Sketch is ticked the line is a border and stays.
      mockDevice.elements = [...PAGE, ink(20, 1, {x: 300, y: 300}, {x: 400, y: 400}), line(21, 1, {x: 300, y: 700}, {x: 500, y: 700})];
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Clear drawing');
      await back();
      expect(texts()).toContain('2 to clear');
      await toggleLayer('Sketch');
      await searchDone();
      expect(texts()).toContain('1 to clear');
      expect(mockDevice.pageReads).toBe(1);
      await toggleLayer('Sketch');
      await searchDone();
      expect(texts()).toContain('2 to clear');
      await toggleLayer('Sketch');
      await searchDone();
      await press('Draw');
      expect(mockDevice.draws[0].changes).toEqual([expect.objectContaining({kind: 'clear', count: 1, layerIds: [1]})]);
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      await toggleLayer('Sketch');
      expect(await panelLayersShown()).toBe('Background Layer, Panels, Main Layer');
    });
  });

  describe('a page with scribbles and one stray line (FEAT-0009, TASK-0177)', () => {
    it('opens with the area inside the margins selected, and Vertical line and one tap make two panels', async () => {
      mockDevice.elements = [
        ink(1, 0, {x: 300, y: 300}, {x: 600, y: 700}),
        ink(2, 0, {x: 1100, y: 1500}, {x: 1500, y: 1400}),
        ink(3, 2, {x: 400, y: 1900}, {x: 900, y: 2100}),
        // A straight line of the user's that splits nothing.
        line(4, 0, {x: 500, y: 1000}, {x: 900, y: 1100}),
      ];
      await open(BUTTON_COMIC_PANELS);
      expect(shades()).toBe(1);
      // The picture is half the page's size, and the margins are 120 px.
      expect(boxOf(shadeViews()[0])).toMatchObject({left: 60, top: 60, width: 840, height: 1160});
      expect(texts()).toContain('1 panel selected');
      await press('Vertical line');
      // One tap of the pen at the middle of the page.
      const view = byTestId('pen-layer')[0];
      const at = {nativeEvent: {locationX: 480, locationY: 640, pageX: 510, pageY: 710, timestamp: 1}};
      await act(async () => {
        view.props.onResponderGrant(at);
      });
      await act(async () => {
        view.props.onResponderRelease(at);
      });
      await settle();
      await searchDone();
      expect(texts()).toContain('2 panels selected');
      expect(shades()).toBe(2);
      // Both are panels of their own: a tap on each selects it.
      await press('Deselect all');
      await tap({x: 500, y: 600});
      await tap({x: 1400, y: 600});
      expect(texts()).toContain('2 panels selected');
      // Select all takes the panel with the stray line in it too.
      await press('Deselect all');
      await press('Select all');
      expect(texts()).toContain('2 panels selected');
      expect(shades()).toBe(2);
      expect(shades()).toBe(2);
    });
  });

  describe('where everything on the working page stands (TASK-0065)', () => {
    /** The page as laid out in a window of 1024 x 1365, by `measure`. */
    const blocks = () => measure(tree.toJSON() as unknown as HostNode, 1024, 1365);
    const KEPT = ['picture', 'toolbar', 'Width', 'Colour', 'Gap', 'tools', 'under-rows'];
    /** The buttons that are there in every state. */
    const BUTTONS = ['Horizontal line', 'Vertical line', 'Grid', 'Layout', 'Deselect all', 'Select all', 'Merge', 'Border off', 'Snap', 'Undo', 'Redo', 'Clear drawing', 'Start again', 'Border width', 'Horizontal gap', 'Vertical gap', 'Templates', 'Draw on layer', 'Page set-up'];
    const buttonPlaces = ({taps}: ReturnType<typeof measure>) => BUTTONS.map(name => [name, taps.find(t => t.name === name)?.at]);

    it('the picture, every button, every settings row, both rows under the picture and the message stand at one place in every state; nothing scrolls and nothing is cut off', async () => {
      const seen: Record<string, ReturnType<typeof measure>> = {};
      const look = (state: string) => {
        seen[state] = blocks();
        expect(tree.root.findAllByType(ScrollView)).toHaveLength(0);
      };
      await open(BUTTON_COMIC_PANELS);
      // The picture gets the size it has in its column.
      const area = byTestId('main-picture-area')[0];
      act(() => area.props.onLayout({nativeEvent: {layout: {width: 608, height: 812}}}));
      const at = async (p: Point) => {
        const pic = tree.root.findAllByType(Pressable).find(x => x.props.style?.width === 608)!;
        act(() => pic.props.onPress({nativeEvent: {locationX: (p.x * 608) / 1920, locationY: (p.y * 608) / 1920}}));
        await settle();
        await searchDone();
      };
      const wide = () => act(() => byTestId('main-picture-area')[0].props.onLayout({nativeEvent: {layout: {width: 608, height: 812}}}));
      look('nothing selected');
      await at(A);
      look('a panel selected');
      await press('Grid');
      look('Grid');
      await press('Columns +');
      await searchDone();
      look('Grid with a split planned');
      await press('Vertical line');
      look('Vertical line black');
      await at({x: 340, y: 600});
      look('a line selected');
      expect(byTestId('tool-row')).toHaveLength(5);
      await press('Template');
      await openSetUp();
      await press('Page');
      await press('Update this page');
      await press('Back');
      wide();
      look('Draw as Template');
      // Nothing stands under the last row (TASK-0154).
      expect(seen['Draw as Template'].places['template-warnings']).toBeUndefined();
      // Page set-up itself fits too, with the template choices under its rows.
      await openSetUp();
      expect(blocks().cut).toEqual([]);
      await back();
      mockDevice.elements = [];
      // While the page is read there is no picture yet, and the rest already stands where it stays (TASK-0077).
      act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
      const reading = blocks();
      expect(bandTexts()).toEqual([READING_PAGE_MESSAGE]);
      expect(reading.places.picture).toBeUndefined();
      await openAsIs(BUTTON_COMIC_PANELS);
      wide();
      await press('Grid');
      look('Grid on the area inside the margins');
      expect(findButton('Outer border')).toBeDefined();

      const first = seen['nothing selected'].places;
      expect(KEPT.filter(name => !first[name])).toEqual([]);
      for (const [state, {places, cut: cutOff}] of Object.entries(seen)) {
        expect([state, cutOff]).toEqual([state, []]);
        expect([state, KEPT.map(n => places[n])]).toEqual([state, KEPT.map(n => first[n])]);
      }
      expect(buttonPlaces(seen['nothing selected']).filter(([, place]) => !place)).toEqual([]);
      for (const [state, page] of Object.entries(seen)) {
        expect([state, buttonPlaces(page)]).toEqual([state, buttonPlaces(seen['nothing selected'])]);
      }
      expect(buttonPlaces(reading)).toEqual(buttonPlaces(seen['nothing selected']));
      for (const name of KEPT.filter(n => n !== 'picture')) {
        expect([name, reading.places[name]]).toEqual([name, first[name]]);
      }
      const table = KEPT.map(n => [n, Math.round(first[n].top), Math.round(first[n].height)]);
      // The places under the band, as they are with a band of 47; a higher band moves them all down by the difference.
      const down = BAND_HEIGHT - 47;
      expect(table).toEqual(
        [
          ['picture', 131, 811],
          ['toolbar', 141, 187],
          ['Width', 339, 73],
          ['Colour', 412, 81],
          ['Gap', 493, 73],
          ['tools', 649, 272],
          // The row Templates stands in the room the notes had, so the picture above is no smaller than it was (TASK-0154).
          ['under-rows', 953, 308],
        ].map(([n, top, height]) => [n, (top as number) + down, height]),
      );
      // The two rows run from margin to margin, below the lower of the picture and the column (TASK-0098).
      const rows = first['under-rows'];
      expect([rows.left, rows.width]).toEqual([30, 964]);
      expect(rows.top).toBeGreaterThanOrEqual(first.picture.top + first.picture.height);
      expect(rows.top).toBeGreaterThanOrEqual(first.tools.top + first.tools.height);
      for (const name of ['Templates', 'Draw on layer', 'Page set-up']) {
        const {at: place} = seen['nothing selected'].taps.find(t => t.name === name)!;
        expect([name, place.left, place.width, place.height]).toEqual([name, 30, 964, 77]);
      }
      // The band is at the top; a band three lines higher than its usual two still leaves every row on the window.
      expect(rows.top + rows.height + 3 * 26).toBeLessThanOrEqual(1365);
    });
  });

  describe('the Clear page', () => {
    // Called by each test, not a hook: a part of the file may run none of these tests (`testing/inParts.ts`).
    const withTwoStrokes = () => {
      mockDevice.elements = [...mockDevice.elements, ink(20, 0, {x: 300, y: 300}, {x: 400, y: 400}), ink(21, 0, {x: 1000, y: 300}, {x: 1100, y: 400})];
    };


    it('shows the layers with ticks and counts and Across the border, deletes nothing, and the picture then shows the number', async () => {
      withTwoStrokes();
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await tap(B);
      await press('Clear drawing');
      const list = textList();
      expect(list[0]).toBe('Clear Drawing');
      expect(bandTexts()).toEqual(['Draw removes 2 items from 2 panels.']);
      expect(list).toContain('Main Layer');
      expect(list).toEqual(expect.arrayContaining(['Across the border', 'Keep', 'Remove too']));
      expect(texts()).toContain(CLEAR_PAGE_NOTE);
      expect(texts()).toContain('Draw removes 2 items from 2 panels.');
      expect(mockDevice.pageReads).toBe(1);
      expect(mockDevice.draws).toHaveLength(0);
      await back();
      const labels = byTestId('clear-count');
      expect(labels).toHaveLength(2);
      // The numbers lie on the picture, in the picture column (TASK-0035).
      expect(byTestId('picture-column')[0].findAll(n => n.props.testID === 'clear-count' && typeof n.type === 'string')).toHaveLength(2);
      expect(texts()).toContain('1 to clear');
      // The plan's sentence gives way to the warning (TASK-0133).
    expect(texts()).toContain(noUndoWarning('clears'));
      expect(off('Draw')).toBe(false);
      // Undo takes back the whole clear: both panels.
      await press('Undo');
      expect(byTestId('clear-count')).toHaveLength(0);
      expect(texts()).not.toContain('Planned');
    });

    /** A piece the eraser left: no points, and an outline round its ink (TASK-0175). */
    const piece = (ref: number, x: number, y: number, layer = 0) => ({
      ...ink(ref, layer, {x, y}, {x, y}),
      points: [],
      contours: [[{x, y}, {x: x + 40, y}, {x: x + 40, y: y + 6}, {x, y: y + 6}]],
    });

    it('says how many partly erased strokes stay, in one panel and in several (TASK-0175)', async () => {
      withTwoStrokes();
      mockDevice.elements = [...mockDevice.elements, piece(22, 300, 500), piece(23, 1000, 500), piece(24, 1100, 500)];
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Clear drawing');
      expect(bandTexts()).toEqual(['Draw removes 1 item from 1 panel. 1 partly erased stroke stays.']);
      await back();
      await tap(A);
      await tap(B);
      await press('Clear drawing');
      expect(bandTexts()).toEqual(['Draw removes 2 items from 2 panels. 3 partly erased strokes stay.']);
      // The longer sentence cuts nothing off on any of the three Supernotes.
      for (const [width, height] of [[1024, 1365], [994, 1325], [749, 998]]) {
        expect([width, measure(tree.toJSON() as unknown as HostNode, width, height).cut]).toEqual([width, []]);
      }
    });

    it('counts the strokes of a layer that holds nothing else while another layer is listed (TASK-0177)', async () => {
      withTwoStrokes();
      mockDevice.layers = [...mockDevice.layers, {layerId: 7, name: 'Sketch', isCurrentLayer: false, isVisible: true}];
      mockDevice.elements = [...mockDevice.elements, piece(22, 300, 500, 7), piece(23, 500, 500, 7)];
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Clear drawing');
      expect(textList()).not.toContain('Sketch');
      expect(bandTexts()).toEqual(['Draw removes 1 item from 1 panel. 2 partly erased strokes stay.']);
      expect(texts()).toContain('2 partly erased strokes');
    });

    it('with only partly erased strokes in the panel, says why nothing goes (TASK-0175)', async () => {
      mockDevice.elements = [...mockDevice.elements, piece(22, 300, 500), piece(23, 500, 500)];
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Clear drawing');
      expect(bandTexts()).toEqual(['Nothing to clear. 2 partly erased strokes stay, because Clear cannot remove them.']);
      await back();
      expect(byTestId('clear-count')).toHaveLength(0);
    });

    it('with nothing ticked on the Clear page, ‹ plans nothing', async () => {
      withTwoStrokes();
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Clear drawing');
      await press('Main Layer');
      expect(bandTexts()).toEqual([CLEAR_TICK_MESSAGE]);
      await back();
      expect(byTestId('clear-count')).toHaveLength(0);
      expect(texts()).not.toContain('Planned');
    });

    it('when Draw finds the page changed, the screen closes and the log holds the sentence', async () => {
      withTwoStrokes();
      mockDevice.report = changes => ({
        outcome: 'changed',
        blackLines: 0,
        whiteMarks: 0,
        inserted: 0,
        clears: changes.length,
        removed: 0,
        oldLines: 0,
        oldRemoved: 0,
        oldKept: null,
        recounts: changes.map(() => ({shown: 1, now: 3})),
        layerName: null,
        layerId: null,
        layerCreated: false,
        reloaded: false,
        totalMs: 1,
        undo: null,
        refusedStep: null,
        lassoHeld: null,
        leftOnLayer: false,
      });
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Clear drawing');
      await back();
      expect(texts()).toContain('1 to clear');
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      expect(mockDevice.draws[0].changes).toEqual([expect.objectContaining({kind: 'clear', count: 1, layerIds: [0]})]);
      await drawClosed();
      expect(loggedBy(jest.mocked(console.log))).toContain(DRAW_PAGE_CHANGED_MESSAGE);
      expect(closeScreen).toHaveBeenCalledTimes(1);
    });
  });

  it('Draw puts everything planned on the note in one call and closes the plugin', async () => {
    await open(BUTTON_COMIC_PANELS);
    await tap(A);
    await tap(B);
    await press('Merge');
    await press('Draw');
    expect(mockDevice.draws).toHaveLength(1);
    const d = mockDevice.draws[0];
    expect(d.changes).toHaveLength(1);
    expect(d.changes[0].kind).toBe('merge');
    expect(d.opts.layer).toEqual({kind: 'existing', layerId: 2});
    expect(d.opts.edgeLayers).toEqual(expect.arrayContaining([0, 2]));
    await drawClosed();
    expect(closeScreen).toHaveBeenCalledTimes(1);
  });

  it('Cancel leaves with the note unchanged', async () => {
    await open(BUTTON_COMIC_PANELS);
    await tap(A);
    await tap(B);
    await press('Merge');
    await press('Cancel');
    expect(closeScreen).toHaveBeenCalledTimes(1);
    expect(mockDevice.draws).toHaveLength(0);
  });

  describe('the title bar, the band and the sizes of every page (TASK-0097)', () => {
    /** The host view of the bar: the first view of the page that holds the title. */
    const bar = () => tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'TitleBar')[0].findAllByType(View)[0];
    const words = () => bar().parent!.findAllByType(Pressable).map(p => p.props.accessibilityLabel);
    /** A Draw that stays open: `more` says how it ended. */
    const report = (more: Partial<DrawPlanReport>) => (changes: PlannedChange[]): DrawPlanReport => ({
      outcome: 'drawn',
      blackLines: 2,
      whiteMarks: 2,
      inserted: 4,
      clears: changes.length,
      removed: 0,
      oldLines: 0,
      oldRemoved: 0,
      oldKept: null,
      recounts: [],
      layerName: 'Panels',
      layerId: 2,
      layerCreated: false,
      reloaded: true,
      totalMs: 1,
      undo: 'works',
      refusedStep: null,
      lassoHeld: null,
      leftOnLayer: false,
      ...more,
    });
    /** Holds each Draw until `release`. */
    const holdDraw = () => {
      let release = () => {};
      const gate = new Promise<void>(resolve => {
        release = resolve;
      });
      mockDevice.drawGate = gate;
      return async () => {
        await act(async () => release());
        mockDevice.drawGate = null;
        await settle();
      };
    };
    const planMerge = async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await tap(B);
      await press('Merge');
    };

    it('the working page has a black bar with Cancel, Comic Panels and Draw, and one band with the message', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(boxOf(bar())).toMatchObject({height: 72, backgroundColor: '#000000'});
      expect(title()).toBe('Comic Panels');
      expect(words()).toEqual(['Cancel', 'Draw']);
      expect(off('Draw')).toBe(false);
      expect(bandTexts()).toEqual(['No panel selected. ' + PUTS_EVERY_BORDER]);
      expect(byTestId('main-footer')).toHaveLength(0);
      expect(textList()).not.toContain('✕');
    });

    it('while Draw runs the title says so, both words take no tap, and the band shows the step and the squares; a second tap in the same moment starts nothing', async () => {
      await planMerge();
      const release = holdDraw();
      const {onPress} = findButton('Draw')!.props;
      const cancel = findButton('Cancel')!.props.onPress;
      act(() => {
        onPress();
        onPress();
        cancel();
      });
      await settle();
      expect(mockDevice.draws).toHaveLength(1);
      expect(closeScreen).not.toHaveBeenCalled();
      expect(title()).toBe('Drawing…');
      expect([off('Cancel'), off('Draw')]).toEqual([true, true]);
      // The settings under the toolbar are grey and take no tap while Draw runs (TASK-0098).
      expect([byTestId('settings')[0].props.pointerEvents, boxOf(byTestId('settings')[0]).opacity]).toEqual(['none', 0.4]);
      expect(bandTexts()[0]).toBe('Drawing…');
      expect(bandTexts()[1]).toMatch(/^[■□]+$/);
      const listener = jest.mocked(setProgressListener).mock.calls.map(c => c[0]).filter(l => l !== null).pop() as unknown as (stage: string, label: string, fraction?: number, expected?: number) => void;
      act(() => listener('draw', 'Drawing 4 lines', 0.5, 1));
      expect(bandTexts()).toEqual(['Drawing 4 lines', expect.stringMatching(/^■+□*$/)]);
      await release();
      await drawClosed();
      expect(closeScreen).toHaveBeenCalledTimes(1);
    });

    it('a Draw that undo cannot take back closes the screen, and the log holds the text (TASK-0132)', async () => {
      const log = jest.spyOn(console, 'log');
      mockDevice.report = report({undo: 'layers'});
      await planMerge();
      await press('Draw');
      await drawClosed();
      expect(closeScreen).toHaveBeenCalledTimes(1);
      expect(loggedBy(log)).toContain('draw: said: Drew ');
      expect(words()).toEqual(['Cancel', 'Draw']);
      expect(off('Draw')).toBe(true);
      mockDevice.report = null;
    });

    describe('a warning in the band (TASK-0133)', () => {
      const signs = () => byTestId('warning-sign').length;
      const bandHeight = () => measure(tree.toJSON() as unknown as HostNode, 1024, 1365).places['status-band'].height;
      const planClear = async () => {
        mockDevice.elements = [...mockDevice.elements, ink(90, 0, {x: 320, y: 500}, {x: 330, y: 510})];
        await open(BUTTON_COMIC_PANELS);
        await tap(A);
        await press('Clear drawing');
        await back();
      };

      it('shows no sign for a hint or for what was planned', async () => {
        await open(BUTTON_COMIC_PANELS);
        expect(signs()).toBe(0);
        await planMerge();
        expect(signs()).toBe(0);
        expect(bandTexts().join(' ')).toContain('Planned: 1 merge.');
      });

      it('shows the sign and the warning alone, in place of every hint, at the usual height', async () => {
        await planClear();
        expect(signs()).toBe(1);
        expect(bandTexts()).toEqual(['!', noUndoWarning('clears')]);
        expect(bandHeight()).toBe(BAND_HEIGHT);
        await press('Select all');
        expect(bandTexts()).toEqual(['!', noUndoWarning('clears')]);
      });

      it('puts an answer to the last tap on the line under the warning', async () => {
        await planClear();
        await tap({x: 1900, y: 50});
        expect(bandTexts()).toEqual(['!', noUndoWarning('clears'), NO_PANEL_THERE_MESSAGE]);
        await press('Horizontal line');
        expect(bandTexts()).toEqual(['!', noUndoWarning('clears'), addLineBand(0, true)]);
      });

      it('says with "Template" what cannot be taken back first, in one text, also after a tap on the row "Panels"', async () => {
        mockDevice.pageIndex = 21;
        await planClear();
        await setDrawAs('Template');
        // "Undo cannot" stands there once.
        expect(bandTexts()).toEqual(['!', noUndoWarning('clears') + ' Draw replaces this page.']);
      });

      it('warns of an old border also when the chosen layer holds drawing too, with the line about that layer under it', async () => {
        mockDevice.elements = [...PAGE.map(e => ({...e, widthPx: 6})), ink(91, 2, {x: 320, y: 2400}, {x: 330, y: 2410})];
        await open(BUTTON_COMIC_PANELS);
        await tap(A);
        await press('Border off');
        await nothingDue();
        expect(bandTexts()[1]).toBe(oldBorderWarning({template: false, layers: ['Main Layer']}));
        expect(bandTexts()[2]).toContain('also holds your drawing');
      });

      it('says that a page is added in words that fit on one line', async () => {
        mockDevice.pageIndex = 21;
        await open(BUTTON_COMIC_PANELS);
        await setDrawAs('Template');
        await tap(A);
        await tap(B);
        await press('Merge');
        expect(TEMPLATE_PAGE_REPLACED_WARNING).toBe('Draw replaces this page. Undo cannot take it back.');
        expect(bandTexts()).toEqual(['!', TEMPLATE_PAGE_REPLACED_WARNING]);
        expect(bandHeight()).toBe(BAND_HEIGHT);
      });

      it('shows only the progress while Draw runs', async () => {
        await planClear();
        let done = () => {};
        mockDevice.drawGate = new Promise<void>(resolve => (done = resolve));
        await act(async () => {
          findButton('Draw')!.props.onPress();
        });
        await settle();
        expect(signs()).toBe(0);
        expect(bandTexts().join(' ')).not.toContain(noUndoWarning('clears'));
        done();
        await drawClosed();
        mockDevice.drawGate = null;
      });
    });

    it.each(['moved', 'not-removed', 'not-drawn'] as const)('a Draw that changed nothing (%s) closes the screen too', async outcome => {
      mockDevice.report = report({outcome, inserted: 0, undo: null});
      await planMerge();
      await press('Draw');
      await drawClosed();
      expect(closeScreen).toHaveBeenCalledTimes(1);
      mockDevice.report = null;
    });

    it('a Draw that threw closes the screen, and the log holds the error', async () => {
      const log = jest.spyOn(console, 'log');
      await planMerge();
      mockDevice.drawGate = Promise.reject(new Error('the Supernote said no'));
      mockDevice.drawGate.catch(() => {});
      await press('Draw');
      await drawClosed();
      expect(closeScreen).toHaveBeenCalledTimes(1);
      expect(loggedBy(log)).toContain('draw: said: the Supernote said no');
      mockDevice.drawGate = null;
    });

    it('Draw as "Template" that added a page closes the screen, and the log holds the text (TASK-0132)', async () => {
      const log = jest.spyOn(console, 'log');
      mockDevice.pageIndex = 21;
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await tap(A);
      await tap(B);
      await press('Merge');
      expect(bandTexts().join(' ')).toContain(TEMPLATE_PAGE_REPLACED_WARNING);
      await press('Draw');
      await drawClosed();
      expect(mockDevice.templates).toHaveLength(1);
      expect(closeScreen).toHaveBeenCalledTimes(1);
      expect(loggedBy(log)).toContain('draw: said: ');
      mockDevice.pageIndex = 0;
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Layer');
    });

    it('Draw as "Template" that could make no page closes the screen too', async () => {
      const log = jest.spyOn(console, 'log');
      mockDevice.report = report({outcome: 'not-drawn', inserted: 0, undo: null});
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await tap(A);
      await tap(B);
      await press('Merge');
      await press('Draw');
      await drawClosed();
      expect(mockDevice.templates).toHaveLength(0);
      expect(closeScreen).toHaveBeenCalledTimes(1);
      expect(loggedBy(log)).toContain('draw: said: ');
      mockDevice.report = null;
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Layer');
    });

    it('the band has the same height with no message, one line, and a warning with a sentence (TASK-0167)', () => {
      const heights = [
        {text: ''},
        {text: 'No panel selected'},
        {text: 'Planned: 1 split', warning: 'Draw replaces this page. Undo cannot take it back.'},
      ].map(words_ => {
        let band!: TestRenderer.ReactTestRenderer;
        act(() => {
          band = TestRenderer.create(
            <View>
              <StatusBand {...words_} onHelp={() => {}} />
            </View>,
          );
        });
        return measure(band.toJSON() as unknown as HostNode, 1024, 1365).places['status-band'].height;
      });
      expect(heights).toEqual([BAND_HEIGHT, BAND_HEIGHT, BAND_HEIGHT]);
    });

    it('every refusal of a border with several panels on a side fits: on one line under a warning at 1024, and whole on the smaller screens (TASK-0173)', () => {
      for (const text of [OUTER_SLANT_SIDES_MESSAGE, MOVE_INTO_PANEL_MESSAGE, MOVE_PAST_EDGE_MESSAGE, MOVE_NOT_ALONE_MESSAGE, moveTooNarrowLine(MIN_PANEL_PX)]) {
        let band!: TestRenderer.ReactTestRenderer;
        act(() => {
          band = TestRenderer.create(
            <View>
              <StatusBand text={text} warning="Draw replaces this page. Undo cannot take it back." onHelp={() => {}} />
            </View>,
          );
        });
        const at = (width: number, height: number) => measure(band.toJSON() as unknown as HostNode, width, height);
        expect([text, at(1024, 1365).places['status-band'].height]).toEqual([text, BAND_HEIGHT]);
        for (const [width, height] of [[1024, 1365], [994, 1325], [749, 998]]) {
          expect([text, width, at(width, height).cut]).toEqual([text, width, []]);
        }
      }
    });

    it('a long message is whole: the band has no limit on its lines and grows, and the picture keeps its size', async () => {
      mockDevice.elements = [...mockDevice.elements, ink(90, 0, {x: 320, y: 500}, {x: 330, y: 510})];
      await planMerge();
      await tap(B);
      // The page as laid out; `more` is put at the end of the last text of the band, for a message longer than the two lines the band always has.
      const layouts = (more = '') => {
        const json = tree.toJSON() as unknown as HostNode;
        const find = (n: HostNode): HostNode | undefined => (n.props.testID === 'status-band' ? n : (n.children ?? []).map(c => (typeof c === 'string' ? undefined : find(c))).find(Boolean));
        const texts_ = (n: HostNode): HostNode[] => [...(n.type === 'Text' ? [n] : []), ...(n.children ?? []).flatMap(c => (typeof c === 'string' ? [] : texts_(c)))];
        if (more) {
          texts_(find(json)!)
            .find(n => (n.children ?? []).some(c => typeof c === 'string' && c.includes('No panel was found')))!
            .children!.push(more);
        }
        return measure(json, 1024, 1365);
      };
      act(() => byTestId('main-picture-area')[0].props.onLayout({nativeEvent: {layout: {width: 608, height: 812}}}));
      const before = layouts();
      // An answer to a tap under a warning.
      await press('Clear drawing');
      await back();
      await tap({x: 1900, y: 50});
      // The picture's place is measured again on the screen.
      act(() => byTestId('main-picture-area')[0].props.onLayout({nativeEvent: {layout: {width: 608, height: 812}}}));
      const after = layouts(' One more sentence that does not fit beside the others.'.repeat(3));
      expect(after.cut).toEqual([]);
      expect(after.places['status-band'].height).toBeGreaterThan(before.places['status-band'].height);
      expect(byTestId('status-band')[0].findAllByType(Text)[0].props.numberOfLines).toBeUndefined();
      expect([after.places.picture.width, after.places.picture.height]).toEqual([before.places.picture.width, before.places.picture.height]);
    });

    it('the ticked layers are a list over the full width: a name of 40 letters on one line, a square box of 25 at the margin, and a tap on the name ticks it', async () => {
      const name = 'Panels of chapter two, page four, inked!';
      expect(name).toHaveLength(40);
      mockDevice.layers = LAYERS.map(l => (l.layerId === 1 ? {...l, name} : l));
      await open(BUTTON_COMIC_PANELS);
      await openSetUp();
      // The row on Page set-up opens the list with a tap anywhere on it, and shows what is ticked with ›.
      const row = findButton('Panel layers')!;
      expect(boxOf(row)).toMatchObject({marginHorizontal: 30});
      expect(row.findAllByType(Text).map(t => t.props.children)).toContain('›');
      await press('Panel layers');
      expect(title()).toBe('Panel Layers');
      const seen = measure(tree.toJSON() as unknown as HostNode, 1024, 1365);
      expect(seen.cut).toEqual([]);
      const nameText = tree.root.findAllByType(Text).find(t => t.props.children === name)!;
      expect(boxOf(nameText).fontSize).toBe(21);
      expect(name.length * 21 * 0.55).toBeLessThan(1024 - 2 * 30 - 24 - 25);
      const at = seen.taps.find(t => t.name.startsWith(name))!.at;
      expect([at.left, at.width]).toEqual([30, 964]);
      // One line of text: the row is as high as the least height of its text, its padding and its line.
      expect(at.height).toBe(16 + 44 + 16 + 1);
      expect(seen.places['tick-box']).toMatchObject({left: 1024 - 30 - 25, width: 25, height: 25});
      const ticked = () => nameText.parent!.parent!.parent!.parent!.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'TickBox')[0].props.ticked;
      expect(ticked()).toBe(false);
      await press(name);
      expect(ticked()).toBe(true);
      await press(name);
      await back();
      await back();
    });

    /**
     * One upright line stands halfway between the two columns of Page set-up, unbroken from the headings to the last row,
     * with the button on it at half its height (TASK-0170). The rows of names and values are level, and the button lies over
     * nothing else.
     */
    const theLine = (seen: ReturnType<typeof measure>, width: number, height: number) => {
      const cells = (id: string) => seen.ids.filter(i => i.name === id).map(i => i.at);
      const [names, here, next, lines] = ['row-name', 'column-this', 'column-new', 'column-line'].map(cells);
      expect([names.length, here.length, next.length, lines.length]).toEqual([10, 10, 10, 1]);
      expect(names.map(c => [c.top, c.height])).toEqual(here.map(c => [c.top, c.height]));
      expect(next.map(c => [c.top, c.height])).toEqual(here.map(c => [c.top, c.height]));
      const [rule] = lines;
      const [from, to] = [here[0].left + here[0].width, next[0].left];
      expect([rule.width, rule.top, rule.top + rule.height]).toEqual([1, here[0].top, here[9].top + here[9].height]);
      expect(Math.abs(rule.left + 0.5 - (from + to) / 2)).toBeLessThanOrEqual(1);
      const button = seen.places['use-for-new-pages'];
      expect([button.width, button.height]).toEqual([52, 56]);
      expect(Math.abs(button.left + button.width / 2 - (rule.left + 0.5))).toBeLessThanOrEqual(2);
      expect(Math.abs(button.top + button.height / 2 - (rule.top + rule.height / 2))).toBeLessThanOrEqual(2);
      expect([button.left > from, button.left + button.width < to]).toEqual([true, true]);
      expect(names[0].left + names[0].width).toBeLessThanOrEqual(here[0].left);
      expect([width, height, next[0].left + next[0].width]).toEqual([width, height, width - 30]);
    };

    it.each([[749, 998], [994, 1325], [1024, 1365], [1404, 1872]])('at %i x %i every page is whole, nothing overlaps, every tap target is at least 46 high, and the other pages have ‹ on a white bar', async (width, height) => {
      const win = {width, height, scale: 1, fontScale: 1};
      act(() => Dimensions.set({window: win, screen: win}));
      const check = (page: string, white: boolean) => {
        const seen = measure(tree.toJSON() as unknown as HostNode, width, height);
        expect([page, seen.cut]).toEqual([page, []]);
        const low = seen.taps.filter(t => t.at.height < 46).map(t => t.name);
        expect([page, low]).toEqual([page, []]);
        const outside = seen.taps.filter(t => t.at.left < -0.01 || t.at.left + t.at.width > width + 0.01).map(t => t.name);
        expect([page, outside]).toEqual([page, []]);
        const overlaps = seen.taps.flatMap((a, i) =>
          seen.taps
            .slice(i + 1)
            .filter(b => a.at.left + a.at.width > b.at.left + 0.01 && b.at.left + b.at.width > a.at.left + 0.01 && a.at.top + a.at.height > b.at.top + 0.01 && b.at.top + b.at.height > a.at.top + 0.01)
            .map(b => a.name + ' / ' + b.name),
        );
        expect([page, overlaps]).toEqual([page, []]);
        expect([page, title(), boxOf(bar()).backgroundColor, words()]).toEqual([page, page, white ? '#ffffff' : '#000000', white ? ['Back'] : ['Cancel', 'Draw']]);
        return seen;
      };
      try {
        await open(BUTTON_COMIC_PANELS);
        const space = measure(tree.toJSON() as unknown as HostNode, width, height).places['picture-space'];
        act(() => byTestId('main-picture-area')[0].props.onLayout({nativeEvent: {layout: {width: space.width, height: space.height}}}));
        const main = check('Comic Panels', false);
        expect([Math.round(main.places.picture.width), Math.round(main.places.picture.height)]).toEqual({749: [341, 455], 994: [586, 781], 1024: [615, 820], 1404: [995, 1327]}[width]);
        const tools = main.taps.filter(t => toolGroups().flat().includes(t.name));
        expect(tools.map(t => [t.at.width, t.at.height])).toEqual(Array(13).fill([57, 57]));
        // The "?" stands at the right end of the band, under Draw, and takes taps on an area of 88 x 46 (TASK-0099).
        const mark = main.taps.find(t => t.name === 'Help')!.at;
        expect([mark.top, mark.left + mark.width]).toEqual([72, width]);
        expect(mark.width).toBeGreaterThanOrEqual(57);
        expect(mark.height).toBeGreaterThanOrEqual(46);
        // Border off changes between grey, white and black, and nothing on the page moves.
        const standing = () => {
          const seen = measure(tree.toJSON() as unknown as HostNode, width, height);
          return [seen.places.picture, seen.places['picture-space'], ...seen.taps.filter(t => toolGroups().flat().includes(t.name)).map(t => [t.name, t.at])];
        };
        const before = standing();
        await press('Select all');
        expect(standing()).toEqual(before);
        await press('Border off');
        expect(standing()).toEqual(before);
        await press('Undo');
        await press('Deselect all');
        await press('Help');
        const help = check('Comic Panels Help', true);
        const lies = (a: Place, b: Place) => a.left + a.width > b.left + 0.01 && b.left + b.width > a.left + 0.01 && a.top + a.height > b.top + 0.01 && b.top + b.height > a.top + 0.01;
        // Texts and pictures of the list: none lies over another, and each stays between the margins.
        const pictures = help.ids.filter(i => i.name === 'help-picture');
        const items = [...help.texts.slice(1), ...pictures];
        expect(items.length).toBeGreaterThan(60);
        expect(items.flatMap((a, i) => items.slice(i + 1).filter(b => lies(a.at, b.at)).map(b => a.name + ' / ' + b.name))).toEqual([]);
        expect(items.filter(i => i.at.left < 30 - 0.01 || i.at.left + i.at.width > width - 30 + 0.01).map(i => i.name)).toEqual([]);
        // The names of the icons: each on one line, so none breaks inside a word, in the rows of the toolbar.
        const names = TOOL_GROUPS.map(g => g.flatMap(n => (n ? [help.texts.find(t => t.name === TOOL_NAMES[n])!] : [])));
        // On a smaller Supernote a name of two words may take two lines (TASK-0168); no word is broken.
        const broken = (t: Named) => (width < 960 ? t.at.height > 52 || t.name.split(' ').some(w => w.length * 19 * 0.55 > t.at.width) : t.at.height !== 26 || t.name.length * 19 * 0.55 > t.at.width);
        expect(names.flat().filter(broken)).toEqual([]);
        expect(names.map(g => new Set(g.map(t => t.at.top)).size)).toEqual([1, 1, 1]);
        expect(new Set(names.map(g => g[0].at.top)).size).toBe(3);
        // An empty place of the toolbar is empty here too, so Layout stands under Snap (TASK-0111).
        expect(names[2][3].at.left).toBe(names[0][4].at.left);
        await back();
        layOut();
        await press('Draw on layer');
        check('Layer', true);
        await press('+ New layer');
        check('Layer', true);
        await press('Panels');
        layOut();
        await openSetUp();
        theLine(check('Page Set-Up', true), width, height);
        await press('Panel layers');
        check('Panel Layers', true);
        await press('Back');
        await back();
        await press('Template');
        await openSetUp();
        theLine(check('Page Set-Up', true), width, height);
        await back();
        await press('Layer');
        mockDevice.elements = [];
        await open(BUTTON_COMIC_PANELS);
        await press('Layout');
        check('Layout', true);
        // A picked layout has a frame of 4 round its picture and the round ✓.
        await press(LAYOUTS[0].label);
        layOut();
        await searchDone();
        await press('Layout');
        const frames = byTestId('layout-frame').map(boxOf);
        expect(frames.map(f => f.borderWidth)).toEqual(LAYOUTS.map(() => 4));
        expect(frames.map(f => f.borderColor)).toEqual(LAYOUTS.map((_l, i) => (i === 0 ? '#000000' : '#ffffff')));
        check('Layout', true);
        await back();
        mockDevice.elements = [...PAGE, ink(20, 0, {x: 300, y: 300}, {x: 400, y: 400})];
        await open(BUTTON_COMIC_PANELS);
        await tap(A);
        await press('Clear drawing');
        check('Clear Drawing', true);
        expect(byTestId('tick-box').map(b => boxOf(b).width)).toEqual([25]);
        await back();
      } finally {
        const usual = {width: 1024, height: 1365, scale: 1, fontScale: 1};
        act(() => Dimensions.set({window: usual, screen: usual}));
      }
    });
  });

  describe('the working page on a smaller Supernote (TASK-0168)', () => {
    const windowOf = (width: number, height: number) => {
      const win = {width, height, scale: 1, fontScale: 1};
      act(() => Dimensions.set({window: win, screen: win}));
    };
    afterEach(() => windowOf(1024, 1365));
    const seen = (width: number, height: number) => measure(tree.toJSON() as unknown as HostNode, width, height);
    const lists = () => tree.root.findAllByType(ScrollView).length;
    /** Gives the picture the room `measure` works out for it, and answers the size it then has. */
    const fit = (width: number, height: number) => {
      const space = seen(width, height).places['picture-space'];
      act(() => byTestId('main-picture-area')[0].props.onLayout({nativeEvent: {layout: {width: space.width, height: space.height}}}));
      return {width: space.width, height: space.height};
    };
    /** A finger or the pen on a view that takes touches itself: down at `from`, up at `to`, in the view's own units. */
    const stroke = async (id: string, from: Point, to: Point, scrolled = 0) => {
      const view = byTestId(id)[0];
      const at = (q: Point) => ({nativeEvent: {locationX: q.x, locationY: q.y, pageX: q.x + 30, pageY: q.y + 157 - scrolled, timestamp: 0}});
      let blocks: unknown;
      expect(view.props.onStartShouldSetResponder()).toBe(true);
      expect(view.props.onResponderTerminationRequest()).toBe(false);
      await act(async () => {
        // True from the grant is what keeps the Supernote's own scrolling list from taking the touch.
        blocks = view.props.onResponderGrant(at(from));
      });
      await act(async () => {
        view.props.onResponderRelease(at(to));
      });
      await settle();
      await searchDone();
      return blocks;
    };

    it('at 749 x 998 the last row is reached by scrolling, and the title bar and the band stay', async () => {
      windowOf(749, 998);
      await open(BUTTON_COMIC_PANELS);
      expect(fit(749, 998)).toEqual({width: 341, height: 455});
      expect(lists()).toBe(1);
      const list = tree.root.findByType(ScrollView);
      for (const id of ['columns', 'under-rows']) {
        expect(list.findAll(n => n.props.testID === id && typeof n.type === 'string').length).toBeGreaterThan(0);
      }
      expect(list.findAll(n => n.props.testID === 'status-band')).toHaveLength(0);
      expect(list.findAll(n => n.props.accessibilityLabel === 'Draw' || n.props.accessibilityLabel === 'Cancel')).toHaveLength(0);
      const {places, ids, taps, cut} = seen(749, 998);
      const scroll = ids.find(i => i.name === 'scroll')!.at;
      expect(scroll.top).toBe(places['status-band'].top + places['status-band'].height);
      expect(scroll.top + scroll.height).toBe(998);
      const last = taps.find(t => t.name === 'Page set-up')!.at;
      expect(last.top + last.height).toBeGreaterThan(998);
      expect(places['settings-column'].top + places['settings-column'].height).toBeLessThanOrEqual(places['under-rows'].top);
      expect(cut).toEqual([]);
    });

    it.each([[1024, 1365], [994, 1325], [749, 998]])('at %i x %i the picture and every row keep their place and size when the tool changes (TASK-0177)', async (width, height) => {
      windowOf(width, height);
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      // The picture's own size, on which a point of the page is told in the picture's units.
      const shown = seen(width, height).places.picture;
      const on = (p: Point) => ({x: (p.x * shown.width) / 1920, y: (p.y * shown.height) / 2560});
      const KEPT = ['picture', 'toolbar', 'Width', 'Colour', 'Gap', 'tools', 'under-rows'];
      const BUTTONS = ['Horizontal line', 'Vertical line', 'Grid', 'Layout', 'Deselect all', 'Select all', 'Merge', 'Border off', 'Snap', 'Undo', 'Redo', 'Clear drawing', 'Start again', 'Border width', 'Horizontal gap', 'Vertical gap', 'Templates', 'Draw on layer', 'Page set-up'];
      const states: Record<string, unknown> = {};
      const look = (state: string) => {
        const {places, taps} = seen(width, height);
        states[state] = [KEPT.map(n => [n, places[n]]), BUTTONS.map(n => [n, taps.find(t => t.name === n)?.at])];
      };
      look('no tool');
      await press('Vertical line');
      look('a line tool on');
      await stroke('pen-layer', on({x: 350, y: 500}), on({x: 500, y: 500}));
      expect(byTestId('line-grip').length).toBeGreaterThan(0);
      look('a line selected');
      await press('Deselect all');
      await press('Select all');
      await press('Grid');
      expect(byLabel('Columns +')!.props.disabled).toBeFalsy();
      look('Grid open');
      await press('Grid');
      await press('Template');
      look('Template');
      await press('Vertical line');
      look('Template, a line tool on');
      const first = states['no tool'] as [string, unknown][][];
      expect(first.flat().filter(([, place]) => !place)).toEqual([]);
      for (const [state, places] of Object.entries(states)) {
        expect([state, places]).toEqual([state, first]);
      }
    });

    it.each([[1024, 1365], [1024, 1280], [1404, 1872]])('at %i x %i the page has no scrolling list', async (width, height) => {
      windowOf(width, height);
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      expect(lists()).toBe(0);
      expect(byTestId('tap-layer')).toHaveLength(0);
      const {places, cut} = seen(width, height);
      expect(places['under-rows'].top + places['under-rows'].height).toBeLessThanOrEqual(height);
      expect(cut).toEqual([]);
    });

    it('at 994 x 1325 the page fits its list, and the list is there for a message of many lines', async () => {
      windowOf(994, 1325);
      await open(BUTTON_COMIC_PANELS);
      expect(fit(994, 1325)).toEqual({width: 586, height: 782});
      expect(lists()).toBe(1);
      const {places, cut} = seen(994, 1325);
      expect(places['under-rows'].top + places['under-rows'].height).toBeLessThanOrEqual(1325);
      expect(cut).toEqual([]);
    });

    it('at 749 x 998 the keyboard gets room under the last row, also on Page set-up, and only there', async () => {
      const keyboard = (event: string, height?: number) => act(() => {
        DeviceEventEmitter.emit(event, height === undefined ? {} : {endCoordinates: {height, screenY: 998 - height, screenX: 0, width: 749}});
      });
      const room = () => tree.root.findAll(n => n.props.testID === 'keyboard-room' && typeof n.type === 'string').map(n => n.props.style.height);
      windowOf(749, 998);
      await open(BUTTON_COMIC_PANELS);
      for (const page of ['front', 'set-up']) {
        if (page === 'set-up') {
          await press('Page set-up');
        }
        expect(room()).toEqual([]);
        keyboard('keyboardDidShow', 380);
        expect(room()).toEqual([380]);
        keyboard('keyboardDidHide');
        expect(room()).toEqual([]);
      }
    });

    it('a window of the A5 X2 gets no room for the keyboard', async () => {
      windowOf(1024, 1365);
      await open(BUTTON_COMIC_PANELS);
      act(() => {
        DeviceEventEmitter.emit('keyboardDidShow', {endCoordinates: {height: 500, screenY: 865, screenX: 0, width: 1024}});
      });
      expect(tree.root.findAll(n => n.props.testID === 'keyboard-room')).toEqual([]);
    });

    it('at 749 x 998 a tap, the pen and a grip work on the picture and keep the list from scrolling, also after it was scrolled', async () => {
      windowOf(749, 998);
      await open(BUTTON_COMIC_PANELS);
      const shown = fit(749, 998);
      const on = (p: Point) => ({x: (p.x * shown.width) / 1920, y: (p.y * shown.height) / 2560});
      expect(await stroke('tap-layer', on(A), on(A))).toBe(true);
      expect(shades()).toBeGreaterThan(0);
      // The pen, with the list scrolled by 300: the line lies where the pen lifted on the picture.
      await press('Vertical line');
      expect(await stroke('pen-layer', on({x: 350, y: 500}), on({x: 500, y: 500}), 300)).toBe(true);
      const grip = () => byTestId('line-grip')[0];
      expect(grip()).toBeTruthy();
      expect(grip().props.onResponderTerminationRequest()).toBe(false);
      let blocks: unknown;
      await act(async () => {
        blocks = grip().props.onResponderGrant({nativeEvent: {locationX: 28, locationY: 28, pageX: 100, pageY: 100}});
        grip().props.onResponderTerminate();
      });
      expect(blocks).toBe(true);
    });

    it.each([[749, 998], [994, 1325]])('at %i x %i the Templates page and New Template cut nothing at the right edge', async (width, height) => {
      windowOf(width, height);
      await open(BUTTON_COMIC_PANELS);
      for (const button of ['Templates', 'New']) {
        await press(button);
        const {cut, taps} = seen(width, height);
        expect([button, cut]).toEqual([button, []]);
        expect([button, taps.filter(t => t.at.left < -0.01 || t.at.left + t.at.width > width + 0.01).map(t => t.name)]).toEqual([button, []]);
      }
    });
  });

  it('a press that still arrives from the old lasso button opens the page with nothing selected (TASK-0155)', async () => {
    await open(BUTTON_PANEL);
    expect(texts()).toContain('No panel selected');
    expect(texts()).toContain('Page set-up');
  });

  describe('the Border width drop-down', () => {
    const control = () => byLabel('Border width')!;
    const shown = () => control().findAllByType(Text)[0].props.children;
    const listed = () => {
      const items = tree.root.findAll(n => n.props.testID === 'dropDown-list' && typeof n.type !== 'string')[0].findAllByType(Pressable);
      return {labels: items.map(p => p.props.accessibilityLabel), ticked: items.filter(p => p.findAll(n => n.props.testID === 'dropDown-tick').length > 0).map(p => p.props.accessibilityLabel)};
    };
    const lists = () => tree.root.findAll(n => n.props.testID === 'dropDown-list' && typeof n.type !== 'string').length;

    it('a tap opens the list of every width with a tick on the current one, and opens no page', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(shown()).toBe(DEFAULT_BORDER_WIDTH.label);
      const row = tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SideRow' && n.props.name === 'Width');
      expect(row).toHaveLength(1);
      expect(row[0].props.onPress).toBeUndefined();
      await press('Border width');
      expect(lists()).toBe(1);
      expect(listed()).toEqual({labels: [...BORDER_WIDTHS.map(w => w.label), 'Same as template'], ticked: [DEFAULT_BORDER_WIDTH.label]});
      // 0.2 (3 px) is not offered: the list starts at 0.3, 4 px (TASK-0045).
      expect(listed().labels).toEqual(['0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.5', '2.0', 'Same as template']);
      expect(texts()).toContain('Page set-up');
      await act(async () => {
        tree.root.findAll(n => n.props.testID === 'dropDown-outside' && typeof n.type !== 'string')[0].props.onPress();
      });
      await settle();
      expect(lists()).toBe(0);
      expect(shown()).toBe(DEFAULT_BORDER_WIDTH.label);
    });

    it('a pick sets the width that Draw uses, and the next empty page has the value for new pages', async () => {
      await open(BUTTON_COMIC_PANELS);
      await press('Border width');
      await press('1.0');
      expect(lists()).toBe(0);
      expect(shown()).toBe('1.0');
      await tap(A);
      await tap(B);
      await press('Merge');
      await press('Draw');
      const lines = (mockDevice.draws[0].changes[0] as {lines: {white: boolean; units: number}[]}).lines.filter(l => !l.white);
      expect(lines.length).toBeGreaterThan(0);
      expect(lines.every(l => l.units === LINE_WIDTHS.find(w => w.size === 1.0)!.units)).toBe(true);
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      expect(shown()).toBe(DEFAULT_BORDER_WIDTH.label);
    });

    it('"Same as template" shows in the box, is not kept for the next page, and a Grid states the width it falls back to (TASK-0031)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await press('Border width');
      await press('Same as template');
      expect(lists()).toBe(0);
      expect(shown()).toBe('Same as template');
      // Panel A is drawn with the user's own lines, so it has no template border measured to the pixel: 6 px.
      await tap(A);
      await setGrid(2, 1);
      expect(texts()).toContain('No template border found here: new lines are 6 px.');
      const planned = byTestId('planned-black');
      expect(planned.length).toBeGreaterThan(0);
      await drawClosed();
      act(() => tree.unmount());
      act(() => {
        tree = TestRenderer.create(<App />);
      });
      await open(BUTTON_COMIC_PANELS);
      // A pick on the working page stays on this page (TASK-0166).
      expect(shown()).toBe(DEFAULT_BORDER_WIDTH.label);
      await press('Border width');
      expect(listed().ticked).toEqual([DEFAULT_BORDER_WIDTH.label]);
      await press(DEFAULT_BORDER_WIDTH.label);
    });
  });

  describe('the toolbar (TASK-0098)', () => {
    const button = (label: string) => byLabel(label)!;
    const state = (label: string) => button(label).props.accessibilityState as {disabled: boolean; selected: boolean};
    /** The colours a button shows: its own ground, and the lines of its icon. */
    const colours = (label: string) => {
      const inks = button(label).findAll(n => n.props.testID === 'icon-picture' && typeof n.type !== 'string');
      expect(inks).toHaveLength(1);
      return [boxOf(button(label)).backgroundColor, boxOf(inks[0]).tintColor];
    };

    it('has three rows of square buttons of 57 with an icon and no words: lines, the selection and the page (TASK-0111)', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(toolGroups()).toEqual([
        ['Horizontal line', 'Vertical line', 'Grid', 'Merge', 'Snap'],
        ['Select all', 'Deselect all', 'Border off', 'Clear drawing'],
        ['Undo', 'Redo', 'Start again', 'Layout'],
      ]);
      const toolbar = byTestId('toolbar')[0];
      expect(toolbar.findAllByType(Text)).toHaveLength(0);
      expect(toolbar.findAllByType(Pressable).map(p => [boxOf(p).width, boxOf(p).height])).toEqual(Array(13).fill([57, 57]));
      await tap(A);
      expect(toolGroups()[1]).toEqual(['Select all', 'Deselect all', 'Border off', 'Clear drawing']);
    });

    it.each([
      [1024, 1365],
      [1404, 1872],
    ])('stands five across at %s x %s, each row with its empty places, and nothing is cut off or moves with a selection (TASK-0111)', async (width, height) => {
      await open(BUTTON_COMIC_PANELS);
      const places = () => {
        const {taps} = measure(tree.toJSON() as unknown as HostNode, width, height);
        return TOOL_GROUPS.map(row => row.map(n => (n ? taps.find(t => t.name === TOOL_NAMES[n])!.at : null)));
      };
      const rows = places();
      const {left, top} = rows[0][0]!;
      rows.forEach((row, r) =>
        row.forEach((at, c) => {
          if (at) {
            expect([r, c, at.left - left, at.top - top, at.width, at.height]).toEqual([r, c, c * 65, r * 65, 57, 57]);
            expect(at.left + at.width).toBeLessThanOrEqual(width);
            expect(at.top + at.height).toBeLessThanOrEqual(height);
          }
        }),
      );
      await tap(A);
      expect(places()).toEqual(rows);
    });

    it('draws the grey areas of Select all under its lines (TASK-0111)', async () => {
      await open(BUTTON_COMIC_PANELS);
      const pictures = button('Select all').findAll(n => (n.props.testID === 'icon-grey' || n.props.testID === 'icon-picture') && typeof n.type !== 'string');
      expect(pictures.map(n => [n.props.testID, boxOf(n).tintColor])).toEqual([['icon-grey', '#c8c8c8'], ['icon-picture', '#000000']]);
    });

    it('Redo brings back what Undo took back, one press at a time, and is grey after a new change (TASK-0111)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      expect(off('Redo')).toBe(true);
      await press('Border off');
      expect(off('Redo')).toBe(true);
      await press('Undo');
      expect([off('Undo'), off('Redo')]).toEqual([true, false]);
      await press('Redo');
      await searchDone();
      expect(texts()).toContain('Planned: 1 removal');
      expect(byTestId('removed-line')).toHaveLength(4);
      expect([off('Undo'), off('Redo')]).toEqual([false, true]);
      await press('Undo');
      await press('Start again');
      await searchDone();
      expect(off('Redo')).toBe(true);
      const after = await panelLayersShown();
      await press('Undo');
      await searchDone();
      expect(await panelLayersShown()).not.toBe(after);
      await press('Redo');
      await searchDone();
      expect([await panelLayersShown(), off('Redo')]).toEqual([after, true]);
      await press('Undo');
    });

    it('Snap and a line button that waits for the pen are black with a white icon; a button that cannot be used is plain grey and takes no tap', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect([state('Snap').selected, colours('Snap')]).toEqual([true, ['#000000', '#ffffff']]);
      await press('Snap');
      expect([state('Snap').selected, colours('Snap')]).toEqual([false, ['#ffffff', '#000000']]);
      await press('Snap');
      for (const name of ['Horizontal line', 'Vertical line']) {
        expect(colours(name)).toEqual(['#ffffff', '#000000']);
        await press(name);
        expect([state(name).selected, colours(name)]).toEqual([true, ['#000000', '#ffffff']]);
        await press(name);
        expect([state(name).selected, colours(name)]).toEqual([false, ['#ffffff', '#000000']]);
      }
      // Layout can always be used (TASK-0103), so it is not grey with nothing selected.
      expect([off('Layout'), boxOf(button('Layout')).borderColor]).toEqual([false, '#000000']);
      for (const name of ['Grid', 'Merge', 'Border off', 'Undo', 'Redo', 'Clear drawing']) {
        expect([name, off(name), state(name).disabled, boxOf(button(name)).borderColor, colours(name)]).toEqual([name, true, true, '#999999', ['#ffffff', '#999999']]);
      }
      expect([off('Select all'), boxOf(button('Select all')).borderColor]).toEqual([false, '#000000']);
      await tap(A);
      await press('Grid');
      expect([state('Grid').selected, colours('Grid')]).toEqual([true, ['#000000', '#ffffff']]);
    });
  });

  describe('the settings under the toolbar are always there (TASK-0098)', () => {
    const grey = () => [byTestId('settings')[0].props.pointerEvents, boxOf(byTestId('settings')[0]).opacity];
    const rows = () => byTestId('tool-row').map(r => r.findAllByType(Text).map(t => t.props.children));

    it('with nothing selected the settings can be used, and the numbers are a level line\'s names with "–", grey', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(grey()).toEqual(['auto', undefined]);
      // A level line moves up and down, so X is a row without buttons (TASK-0141).
      expect(rows()).toEqual(['X', 'Y', 'Left end', 'Right end', 'Angle'].map(name => [name, '−', '–', '+']));
      expect(byTestId('tool-row').map(r => boxOf(r).opacity)).toEqual(Array(5).fill(0.4));
      expect(['Y −', 'Y +', 'Left end −', 'Left end +', 'Right end −', 'Right end +', 'Angle −', 'Angle +'].map(off)).toEqual(Array(8).fill(true));
      await press('Border width');
      await press('1.0');
      expect(byLabel('Border width')!.findAllByType(Text)[0].props.children).toBe('1.0');
      await press('Border width');
      await press(DEFAULT_BORDER_WIDTH.label);
      await tap(A);
      await press('Grid');
      expect(byTestId('tool-row').map(r => boxOf(r).opacity)).toEqual([undefined, undefined]);
    });

    it('while the page is read the settings are grey and take no tap', async () => {
      act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
      expect(grey()).toEqual(['none', 0.4]);
      await settle();
      await open(BUTTON_COMIC_PANELS);
      expect(grey()).toEqual(['auto', undefined]);
    });
  });

  describe('the Draw on layer row and the page "Layer" (TASK-0098)', () => {
    const shown = () => rowValue('Draw on layer');
    const layerRows = () => tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow');
    const listed = () => layerRows().map(r => r.props.name);
    const ticked = () => layerRows().filter(r => r.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'Tick').length > 0).map(r => r.props.name);
    const nameBox = () => tree.root.findAllByType(TextInput)[0];
    const type = (name: string) => act(() => nameBox().props.onChangeText(name));
    const mergeAB = async () => {
      await tap(A);
      await tap(B);
      await press('Merge');
    };

    it('the row shows the layer Draw will use; a tap opens the page with the layers top first, "+ New layer" last, and a round tick on the chosen one', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(rowTexts('Draw on layer')).toEqual(['Draw on layer', LAYER_ON_TOP_SENTENCE, 'Panels', '›']);
      await press('Draw on layer');
      expect(title()).toBe('Layer');
      expect(byLabel('Back')).toBeDefined();
      expect(listed()).toEqual(['Panels', 'Sketch', 'Main Layer', '+ New layer']);
      expect(ticked()).toEqual(['Panels']);
      expect(nameBox()).toBeUndefined();
      await back();
      expect([title(), shown()]).toEqual(['Comic Panels', 'Panels']);
    });

    it('a tap on a layer picks it and goes back; the row shows it at once, and Draw draws on it', async () => {
      await open(BUTTON_COMIC_PANELS);
      await press('Draw on layer');
      await press('Sketch');
      expect([title(), shown()]).toEqual(['Comic Panels', 'Sketch']);
      layOut();
      await mergeAB();
      await press('Draw');
      expect(mockDevice.draws[0].opts.layer).toEqual({kind: 'existing', layerId: 1});
    });

    it('"+ New layer" stays on the page and shows a box with the next free name; Draw makes the layer with the name typed there', async () => {
      await open(BUTTON_COMIC_PANELS);
      await press('Draw on layer');
      await press('+ New layer');
      expect([title(), ticked(), nameBox().props.value]).toEqual(['Layer', ['+ New layer'], 'Panels 2']);
      type('Borders');
      await back();
      expect(shown()).toBe('Borders');
      await mergeAB();
      await press('Draw');
      expect(mockDevice.draws[0].opts.layer).toEqual({kind: 'new', name: 'Borders'});
    });

    it('an empty name turns Draw off, and the band asks for a name; a name turns it on again', async () => {
      await open(BUTTON_COMIC_PANELS);
      await mergeAB();
      expect(off('Draw')).toBe(false);
      await press('Draw on layer');
      await press('+ New layer');
      type('  ');
      await back();
      expect(off('Draw')).toBe(true);
      expect(texts()).toContain('Give the new layer a name.');
      await press('Draw on layer');
      type('Borders');
      await back();
      expect(off('Draw')).toBe(false);
      expect(texts()).not.toContain('Give the new layer a name.');
      expect(texts()).toContain('Planned: 1 merge');
    });

    it('a page with no layer called "Panels" starts on a new layer of that name, and the next opening starts with the next free name again', async () => {
      mockDevice.layers = [{layerId: 0, name: 'Main Layer'}, {layerId: -1, name: 'Background Layer'}];
      await open(BUTTON_COMIC_PANELS);
      expect(shown()).toBe('Panels');
      await press('Draw on layer');
      expect([listed(), ticked(), nameBox().props.value]).toEqual([['Main Layer', '+ New layer'], ['+ New layer'], 'Panels']);
      type('Other');
      await back();
      expect(shown()).toBe('Other');
      await open(BUTTON_COMIC_PANELS);
      expect(shown()).toBe('Panels');
    });

    it('on a page that has the most layers the Supernote allows, "+ New layer" is grey, takes no tap, and a sentence says why', async () => {
      mockDevice.layers = [{layerId: 3, name: 'Top'}, ...LAYERS];
      await open(BUTTON_COMIC_PANELS);
      await press('Draw on layer');
      expect(listed()).toEqual(['Top', 'Panels', 'Sketch', 'Main Layer', '+ New layer']);
      expect(findButton('+ New layer')).toBeUndefined();
      expect(boxOf(byTestId('new-layer')[0]).opacity).toBe(0.4);
      expect(texts()).toContain('All three extra layers are in use, so no new layer can be made. Pick a layer from the list.');
      expect(nameBox()).toBeUndefined();
    });
  });

  describe('the Page set-up row (TASK-0098)', () => {
    it('names the margins, and changes at once with them', async () => {
      await open(BUTTON_COMIC_PANELS);
      const value = () => rowValue('Page set-up');
      expect(value()).toBe('Margins 120 px');
      await setMargin('Top margin', '60 px');
      expect(value()).toBe('Margins: top 60, left 120, bottom 120, right 120 px');
      await setMargin('Top margin', '120 px');
      await setDrawAs('Template');
      expect(value()).toBe('Margins 120 px');
    });
  });

  it('a split, a merge and a clear planned on the working page: the device gets one Draw with these changes, line by line (TASK-0058)', async () => {
    mockDevice.elements = [...PAGE, ink(60, 1, {x: 400, y: 1500}, {x: 500, y: 1600})];
    await open(BUTTON_COMIC_PANELS);
    await tap(A);
    await setGrid(2, 1);
    // The halves of A stay selected (TASK-0061); two taps take them off again.
    expect(texts()).toContain('2 panels selected');
    await tap({x: 300, y: 600});
    await tap({x: 700, y: 600});
    // The right half of A and B, across the gap between them.
    await tap({x: 700, y: 600});
    await tap(B);
    await press('Merge');
    await tap(C);
    await press('Clear drawing');
    await settle();
    await back();
    await press('Draw');
    expect(mockDevice.draws).toHaveLength(1);
    // What the plugin handed over for these presses when the plan still held finished lines.
    const black = (a: Point, b: Point) => ({a, b, white: false, widthPx: 6, units: 576, penColor: 0});
    // A white mark asks for one px more than it is drawn: the Supernote draws a white line narrower (TASK-0124).
    const white = (a: Point, b: Point, widthPx: number) => ({a, b, white: true, widthPx, units: (widthPx + 1) * 96, penColor: 254});
    const {changes, opts} = mockDevice.draws[0];
    expect(changes).toStrictEqual([
      {
        kind: 'split',
        points: [A],
        lines: [
          black({x: 478, y: 199}, {x: 478, y: 1005}),
          black({x: 526, y: 1005}, {x: 526, y: 199}),
          // The openings, one pixel wider than the 12 px borders' own marks (TASK-0172).
          white({x: 486, y: 202}, {x: 519, y: 202}, 15),
          white({x: 486, y: 1002}, {x: 519, y: 1002}, 15),
        ],
      },
      {
        kind: 'merge',
        points: [{x: 700, y: 600}, B],
        lines: [
          white({x: 802, y: 215}, {x: 802, y: 988}, 15),
          white({x: 850, y: 215}, {x: 850, y: 988}, 15),
          black({x: 796, y: 202}, {x: 855, y: 202}),
          black({x: 796, y: 1002}, {x: 855, y: 1002}),
        ],
      },
      {kind: 'clear', point: C, layerIds: [1], across: 'keep', count: 1},
    ]);
    expect(opts).toMatchObject({layer: {kind: 'existing', layerId: 2}, edgeLayers: [2, 0]});
    // This plugin's lines and the walls are those of the page, without the planned lines.
    const {walls, pageLines} = opts as unknown as {walls: CellGrid; pageLines: PageLines};
    expect(pageLines.lines.map(l => l.kind === 'page' && l.ref)).toEqual([40, 41, 42, 43]);
    const bare = pageLines.without(new Set());
    expect(walls.cells.every((v, i) => v === bare.cells[i])).toBe(true);
  });

  describe('the plan is worked out again (TASK-0058)', () => {
    const replays = () => jest.mocked(console.log).mock.calls.map(c => String(c[0])).filter(l => l.startsWith('CPTIME replay: '));
    beforeEach(() => {
      jest.mocked(console.log).mockClear();
    });
    /** The question every touch on the working page and on Page set-up is put to first; true drops the touch. */
    const dropped = (timestamp: number): boolean => [...byTestId('main-page'), ...byTestId('page-set-up')][0].props.onStartShouldSetResponderCapture({nativeEvent: {timestamp}});

    it('each press that plans something writes one CPTIME replay line', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await tap(B);
      await press('Merge');
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      expect(replays()).toEqual([expect.stringMatching(/^CPTIME replay: 1 request, from request 1, \d+ ms$/)]);
      await tap(C);
      await press('Light grey');
      await searchDone();
      expect(texts()).toContain('Planned: 1 merge and 1 border style change');
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      expect(replays()).toHaveLength(2);
      expect(replays()[1]).toMatch(/^CPTIME replay: 2 requests, from request 2, \d+ ms$/);
      // Undo works nothing out, so it writes no line.
      await press('Undo');
      expect(texts()).toContain('1 panel selected');
      expect(replays()).toHaveLength(2);
    });

    it('other ticks with lines planned: "Working it out…" shows first, and Undo then gives back the plan, the selection and the ticks', async () => {
      await open(BUTTON_COMIC_PANELS);
      const before = await panelLayersShown();
      expect(before).toContain('Main Layer');
      await tap(A);
      await tap(B);
      await press('Merge');
      await openSetUp();
      await press('Panel layers');
      let frames = holdFrames();
      await press('Main Layer');
      expect(texts()).toContain(WORKING_OUT_MESSAGE);
      // A press while it waits for the screen does nothing.
      await press('Sketch');
      frames.release();
      await searchDone();
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      expect(replays()).toHaveLength(2);
      expect(replays()[1]).toMatch(/^CPTIME replay: 1 request, from request 1, \d+ ms$/);
      await back();
      await back();
      expect(await panelLayersShown()).not.toContain('Main Layer');
      expect(await panelLayersShown()).not.toContain('Sketch');
      expect(texts()).toContain('Planned: 1 merge');
      frames = holdFrames();
      await press('Undo');
      expect(texts()).toContain(WORKING_OUT_MESSAGE);
      frames.release();
      await searchDone();
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      expect(await panelLayersShown()).toBe(before);
      expect(texts()).toContain('2 panels selected');
      expect(texts()).not.toContain('Planned');
      expect(off('Undo')).toBe(true);
    });

    it('with nothing planned, other ticks show at once and nothing is written to the log', async () => {
      await open(BUTTON_COMIC_PANELS);
      for (let i = 0; i < 2; i++) {
        await openSetUp();
        await press('Panel layers');
        await press('Main Layer');
        expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
        await back();
        await back();
        expect((await panelLayersShown()).includes('Main Layer')).toBe(i === 1);
      }
      expect(replays()).toEqual([]);
    });

    it('another margin with lines planned shows it too; a touch made meanwhile is dropped by its touch time, a later one is not', async () => {
      await open(BUTTON_COMIC_PANELS);
      const margin = () => numberOf('Top margin');
      await openSetUp();
      const start = margin();
      await back();
      await tap(A);
      await tap(B);
      await press('Merge');
      let clock = 1_000_000;
      const now = jest.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
      try {
        await openSetUp();
                expect(dropped(5000)).toBe(false);
        const frames = holdFrames();
        await typeNumber('Top margin', '60 px');
        expect(texts()).toContain(WORKING_OUT_MESSAGE);
        expect(dropped(5100)).toBe(true);
        frames.release();
        await searchDone();
        expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
        expect(margin()).toBe('60 px');
        // Made while the page was frozen, and brought in only now.
        expect(dropped(5900)).toBe(true);
        await back();
        expect(dropped(5900)).toBe(true);
        await tap(A, 5900);
        expect(texts()).toContain('No panel selected');
        expect(dropped(60_000)).toBe(false);
        await tap(A, 60_000);
        expect(texts()).toContain('1 panel selected');
      } finally {
        now.mockRestore();
      }
      await openSetUp();
      await typeNumber('Top margin', start);
      await searchDone();
      expect(margin()).toBe(start);
      await back();
    });
  });

  describe('Border width, Border colour and Gaps show and change what is selected (TASK-0061)', () => {
    const value = (name: string) => (numberField(name) ? numberOf(name) : (byLabel(name)!.findAllByType(Text)[0].props.children as string));
    const framed = () => ['Black', 'Dark grey', 'Light grey'].filter(n => byLabel(n)!.props.accessibilityState?.selected);
    const listed = () => tree.root.findAll(n => n.props.testID === 'dropDown-list' && typeof n.type !== 'string')[0].findAllByType(Pressable).map(p => p.props.accessibilityLabel as string);
    /** Puts the settings for new lines back for the tests after this one: they are kept while the plugin runs. */
    const putBack = async () => {
      await drawClosed();
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      await press('Border width');
      await press('0.5');
      await press('Black');
      for (const name of ['Horizontal gap', 'Vertical gap']) {
        await typeNumber(name, '48 px');
      }
      expect([value('Border width'), framed(), value('Horizontal gap')]).toEqual(['0.5', ['Black'], '48 px']);
    };

    it('a Draw that found no white to lay closes the screen and logs why (TASK-0121, TASK-0132)', async () => {
      mockDevice.elements = box(0, 2, 200, 1200, 800, 2000, 'cp1|aaaaaa|b1').map(e => ({...e, el: {...e.el, geometry: {...e.el!.geometry!, penWidth: 576}}}) as ReadElement);
      mockDevice.report = () => ({outcome: 'nothing', blackLines: 0, whiteMarks: 0, inserted: 0, clears: 0, removed: 0, oldLines: 0, oldRemoved: 0, oldKept: null, recounts: [], layerName: null, layerId: null, layerCreated: false, reloaded: false, totalMs: 1, undo: null, refusedStep: null, lassoHeld: null, leftOnLayer: false, whiteGaps: 0});
      await open(BUTTON_COMIC_PANELS);
      expect(off('Draw')).toBe(false);
      await press('Draw');
      await drawClosed();
      expect(closeScreen).toHaveBeenCalledTimes(1);
      expect(loggedBy(jest.mocked(console.log))).toContain('need no white gaps');
      mockDevice.report = null;
    });

    it('a panel this plugin drew: the rows show its look, a pick restyles it at once, and Undo takes that back', async () => {
      // The lines of C with the pen width and colour a line on the note has.
      mockDevice.elements = PAGE.map(e => (e.el?.userData ? {...e, el: {...e.el, geometry: {...e.el.geometry, penWidth: 576, penColor: 0}}} : e));
      await open(BUTTON_COMIC_PANELS);
      await press('Border width');
      expect(listed()).toContain('Same as template');
      await press('1.0');
      expect(texts()).not.toContain('Planned');
      await tap(C);
      expect(value('Border width')).toBe('0.5');
      expect(framed()).toEqual(['Black']);
      await press('Border width');
      expect(listed()).not.toContain('Same as template');
      await press('0.8');
      expect(texts()).toContain('Planned: 1 border style change');
      expect(texts()).toContain('1 panel selected');
      expect(value('Border width')).toBe('0.8');
      await press('Light grey');
      await searchDone();
      expect(framed()).toEqual(['Light grey']);
      expect(texts()).toContain('Planned: 1 border style change');
      await press('Undo');
      expect([value('Border width'), framed()]).toEqual(['0.8', ['Black']]);
      expect(texts()).toContain('1 panel selected');
      await press('Undo');
      expect(value('Border width')).toBe('0.5');
      expect(off('Undo')).toBe(true);
      await putBack();
    });

    it('panels that differ: "Mixed", which changes nothing when it is picked; a value makes them equal', async () => {
      mockDevice.elements = [...box(0, 2, 200, 200, 800, 1000, 'cp1|aaaaaa|p1'), ...box(40, 2, 200, 1200, 800, 2000, 'cp1|aaaaaa|p2')];
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await press('Border width');
      await press('0.8');
      await searchDone();
      await press('Dark grey');
      await searchDone();
      await tap(C);
      expect(texts()).toContain('2 panels selected');
      expect(value('Border width')).toBe(MIXED_LABEL);
      expect(framed()).toEqual([]);
      expect(texts()).toContain('Colour | ' + MIXED_LABEL);
      const planned = byTestId('planned-black').length;
      await press('Border width');
      expect(listed()[0]).toBe(MIXED_LABEL);
      await act(async () => {
        await tree.root.findAll(n => n.props.testID === 'dropDown-list' && typeof n.type !== 'string')[0].findAllByType(Pressable)[0].props.onPress();
      });
      await searchDone();
      expect(value('Border width')).toBe(MIXED_LABEL);
      expect(byTestId('planned-black')).toHaveLength(planned);
      await press('Border width');
      await press('1.0');
      await searchDone();
      expect(value('Border width')).toBe('1.0');
      expect(texts()).toContain('Colour | ' + MIXED_LABEL);
      await putBack();
    });

    it('a planned split: its gap and width change with the rows; a gap too narrow is refused and the rows keep their values', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await setGrid(2, 1);
      const upright = () => byTestId('planned-black').map(n => Object.assign({}, ...[n.props.style].flat()) as {left: number; width: number; height: number}).filter(b => b.height > b.width).map(b => b.left).sort((a, b) => a - b);
      const before = upright();
      await typeNumber('Horizontal gap', '96 px');
      await searchDone();
      const after = upright();
      expect((after[1] - after[0]) / (before[1] - before[0])).toBeCloseTo(2, 1);
      expect(texts()).toContain('2 panels selected');
      expect(texts()).toContain('Planned: 1 split');
      await press('Border width');
      await press('1.5');
      await searchDone();
      // The width is a pick of its own on the two selected panels: their sides are drawn again in it (TASK-0088).
      const styled = upright();
      expect(styled.length).toBeGreaterThan(2);
      await typeNumber('Horizontal gap', '12 px');
      await searchDone();
      expect(texts()).toContain(GAP_TOO_NARROW_MESSAGE);
      expect([value('Horizontal gap'), value('Border width')]).toEqual(['96 px', '1.5']);
      expect(upright()).toEqual(styled);
      await putBack();
    });
  });

  describe('a planned line is moved on the main page (TASK-0059)', () => {
    /** What the grips and the readout of TASK-0064 will send; the picture has no controls for it yet. */
    const send = async (change: LineAsk) => {
      act(() => tree.root.findByType(MainPagePicture).props.onLine(change));
      await settle();
    };
    /** Lets go of the middle grip of the first request's line. The line's request is new after the first move of a Grid's line. */
    const moveTo = (x: number, request = 1) => send({line: {request, line: 0}, grip: 'middle', to: {x, y: 600}, snap: false});
    const RIGHT = {x: 700, y: 700};
    /** Box A in two, with the line at x 500, and a planned clear of the left part. */
    const splitAndClear = async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await setGrid(2, 1);
      // Both parts stay selected (TASK-0061); the clear is for the left one.
      await tap(RIGHT);
      await press('Clear drawing');
      await back();
    };
    // Called by each test, not a hook: a part of the file may run none of these tests (`testing/inParts.ts`).
    const withThreeStrokes = () => {
      // One stroke in the left part, one just right of the line, one far right.
      mockDevice.elements = [...PAGE, ink(20, 0, {x: 300, y: 300}, {x: 400, y: 400}), ink(21, 0, {x: 540, y: 300}, {x: 560, y: 400}), ink(22, 0, {x: 700, y: 300}, {x: 750, y: 400})];
    };


    it('a planned clear shows its new number before Draw, counted from the items the Clear page read', async () => {
      withThreeStrokes();
      await splitAndClear();
      expect(texts()).toContain('1 to clear');
      // On the note since the Clear page read it: Draw finds this one, the page does not.
      mockDevice.elements = [...mockDevice.elements, ink(23, 0, {x: 320, y: 500}, {x: 330, y: 510})];
      await moveTo(620);
      await searchDone();
      expect(texts()).toContain('2 to clear');
      expect(mockDevice.pageReads).toBe(1);
      expect(mockDevice.draws).toHaveLength(0);
      await press('Undo');
      expect(texts()).toContain('1 to clear');
      await moveTo(620);
      await searchDone();
      await press('Draw');
      expect(mockDevice.draws[0].changes.filter(c => c.kind === 'clear')).toEqual([expect.objectContaining({count: 2, layerIds: [0]})]);
    });


    it('after a slow working-out every move, slant or turn shows "Working it out…", and a touch made meanwhile does nothing', async () => {
      withThreeStrokes();
      await splitAndClear();
      let request = 1;
      const changes: (() => LineAsk)[] = [
        () => ({line: {request, line: 0}, grip: 'middle', to: {x: 560, y: 600}, snap: true}),
        () => ({line: {request, line: 0}, grip: 'to', to: {x: 600, y: 1000}, snap: false}),
        () => ({line: {request, line: 0}, nudge: 'from', by: 1}),
        () => ({line: {request, line: 0}, nudge: 'angle', by: -1}),
      ];
      let clock = 1_000_000;
      const now = jest.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
      try {
        // After quick working-outs a move is worked out at once, with no "Working it out…" drawn first (TASK-0085). On this
        // clock it takes a second, so every move after it shows the sentence.
        await send({line: {request, line: 0}, nudge: 'to', by: 1});
        expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
        // A planned clear is warned of, and the warning stands in place of the count (TASK-0133).
        expect(texts()).toContain(noUndoWarning('clears'));
        request = 3;
        // The time of the last touch the page took, so the touches after it can be placed in time.
        let time = 5000;
        for (const change of changes) {
          expect(byTestId('main-page')[0].props.onStartShouldSetResponderCapture({nativeEvent: {timestamp: time}})).toBe(false);
          jest.mocked(console.log).mockClear();
          const frames = holdFrames();
          await send(change());
          expect(texts()).toContain(WORKING_OUT_MESSAGE);
          // A tap and a second change while it waits for the screen.
          touch(RIGHT, time + 100);
          await send({line: {request, line: 0}, nudge: 'to', by: 1});
          frames.release();
          await searchDone();
          expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
          expect(texts()).toContain(noUndoWarning('clears'));
          // One change was worked out, from the line's own request on.
          const lines = jest.mocked(console.log).mock.calls.map(c => String(c[0])).filter(l => l.startsWith('CPTIME replay: '));
          expect(lines).toEqual([expect.stringMatching(/^CPTIME replay: 2 requests, from request 1, \d+ ms$/)]);
          // Request 1 is the Grid, request 2 the clear; the Grid's line gets the next number.
          request = 3;
          time += 60_000;
        }
      } finally {
        now.mockRestore();
      }
    });

    it('a refused move says why and leaves the plan, and Undo has nothing new to take back', async () => {
      withThreeStrokes();
      await splitAndClear();
      // After quick working-outs the move is worked out at once, with no "Working it out…" first (TASK-0085).
      await moveTo(210);
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      await searchDone();
      expect(texts()).toContain(lineTooNarrowLine(MIN_PANEL_PX));
      expect(texts()).toContain('1 to clear');
      await press('Undo');
      expect(byTestId('clear-count')).toHaveLength(0);
    });
  });

  it('a tap shows "Looking for the panel…" before the panel is shaded', async () => {
    // The tap comes before the page has measured the panel while waiting (TASK-0085, twelfth round): without this hold, a
    // quick machine measures every panel during the opening and the tap needs no search.
    const idle = jest.spyOn(requests, 'measureOneMore').mockReturnValue(false);
    try {
      await open(BUTTON_COMIC_PANELS);
      // The search waits for a frame; held, so a slow run does not finish it before the test looks.
      const frames = holdFrames();
      touch({x: 400, y: 500});
      await settle();
      expect(texts()).toContain(PANEL_SEARCH_MESSAGE);
      expect(shades()).toBe(0);
      frames.release();
      await searchDone();
      expect(shades()).toBeGreaterThan(0);
      expect(texts()).not.toContain(PANEL_SEARCH_MESSAGE);
    } finally {
      idle.mockRestore();
    }
  });

  it('a second tap made during a panel search neither selects nor unselects', async () => {
    // As above: the first tap comes before the page has measured the panel while waiting, so it starts a search.
    const idle = jest.spyOn(requests, 'measureOneMore').mockReturnValue(false);
    await open(BUTTON_COMIC_PANELS);
    let clock = 1_000_000;
    const now = jest.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
    try {
      touch({x: 400, y: 500}, 5000);
      await settle();
      // A tap that arrives while the search waits for the screen.
      touch({x: 1300, y: 600}, 5100);
      await settle();
      await searchDone();
      expect(texts()).toContain('1 panel selected');
      // A tap made during the search, held back until the search ended: its time is inside the search.
      await tap({x: 500, y: 600}, 5900);
      expect(texts()).toContain('1 panel selected');
      // A tap made after the search unselects the panel, as before.
      await tap({x: 500, y: 600}, 60_000);
      expect(texts()).toContain('No panel selected');
    } finally {
      now.mockRestore();
      idle.mockRestore();
    }
  });

  it('a tap made while the page is read is kept and answered after the read', async () => {
    let release = () => {};
    mockDevice.elementsGate = new Promise<void>(resolve => {
      release = resolve;
    });
    act(() => {
      mockPress!({id: BUTTON_COMIC_PANELS});
    });
    await settle();
    layOut();
    touch({x: 400, y: 500}, 100);
    await settle();
    expect(shades()).toBe(0);
    release();
    await finishPicture();
    await searchDone();
    expect(shades()).toBeGreaterThan(0);
  });

  it('a tap outside every panel says why and shades nothing', async () => {
    await open(BUTTON_COMIC_PANELS);
    await tap({x: 1900, y: 50});
    expect(texts()).toContain(NO_PANEL_THERE_MESSAGE);
    expect(shades()).toBe(0);
  });

  it('with nothing ticked the page asks for a layer, selects nothing and keeps the buttons off', async () => {
    await open(BUTTON_COMIC_PANELS);
    const ticked = ['Main Layer', 'Panels', 'Background Layer'];
    await openSetUp();
    await press('Panel layers');
    for (const name of ticked) {
      await press(name);
    }
    await back();
    await back();
    expect(texts()).toContain(NOTHING_TICKED_MESSAGE);
    await tap(A);
    expect(shades()).toBe(0);
    expect(['Grid', 'Merge', 'Clear drawing', 'Draw', 'Select all'].map(off)).toEqual([true, true, true, true, true]);
    // The ticks are remembered from one opening to the next, so the test puts them back.
    await openSetUp();
    await press('Panel layers');
    for (const name of ticked) {
      await press(name);
    }
    await back();
    await back();
    await tap(A);
    expect(off('Grid')).toBe(false);
  });

  describe('lines are added, selected and gripped on the page picture (TASK-0064)', () => {
    const logged = (start: string) => jest.mocked(console.log).mock.calls.map(c => String(c[0])).filter(l => l.startsWith(start));
    const grips = () => byTestId('line-grip').map(g => g.props.accessibilityLabel as string);
    const grip = (label: string) => tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onResponderGrant === 'function')[0];
    const dashes = () => byTestId('line-dash').map(boxOf);
    /** The page x of every upright planned line and the page y of every level one. */
    const planned = () => {
      const boxes = byTestId('planned-black').map(boxOf);
      const middles = (list: Record<string, number>[], from: 'left' | 'top', size: 'width' | 'height') => list.map(b => Math.round((b[from] + b[size] / 2) * 2)).sort((x, y) => x - y);
      return {upright: middles(boxes.filter(b => b.height > b.width), 'left', 'width'), level: middles(boxes.filter(b => b.width > b.height), 'top', 'height')};
    };
    /** The numbers of the selected line; the rows show "–" while none is selected. */
    const numbers = () => byTestId('tool-row').filter(n => !n.findAllByType(Text).some(t => t.props.children === '–')).map(n => n.findAllByType(Text).map(t => t.props.children)).map(([name, , value]) => name + ' ' + value).filter(row => !/^[XY] /.test(row));
    type Moves = {onResponderGrant: (e: object) => void; onResponderMove: (e: object) => void; onResponderRelease: (e: object) => void};
    const at = (x: number, y: number, locationX = 28, locationY = 28) => ({nativeEvent: {pageX: x, pageY: y, locationX, locationY}});
    /** Drags a grip by (dx, dy) page pixels and lets go. The picture is half the page's size. `during` looks at the screen before the lift. */
    const drag = async (label: string, dx: number, dy: number, during = () => {}) => {
      const g = () => grip(label).props as Moves;
      act(() => g().onResponderGrant(at(300, 300)));
      act(() => g().onResponderMove(at(300 + dx / 4, 300 + dy / 4)));
      act(() => g().onResponderMove(at(300 + dx / 2, 300 + dy / 2)));
      during();
      act(() => g().onResponderRelease(at(300 + dx / 2, 300 + dy / 2)));
      await settle();
      await searchDone();
    };
    const pressThen = async (label: string) => {
      await press(label);
      await searchDone();
    };
    const chosen = (label: string) => !!byLabel(label)!.props.accessibilityState.selected;
    const snapOff = async () => {
      if (chosen('Snap')) {
        await press('Snap');
      }
    };
    /** Box A with one line at x 500 across it, added on the picture; the line is selected. */
    const addInA = async () => {
      // Box A alone on the page: with none selected a line cuts every panel it crosses (TASK-0106), so it cuts only A.
      mockDevice.elements = box(0, 0, 200, 200, 800, 1000);
      await open(BUTTON_COMIC_PANELS);
      await snapOff();
      await press('Vertical line');
      await tap(A);
    };
    /** The tests after these expect Snap as it starts. */
    afterEach(async () => {
      // After a Draw the toolbar is off, and the next opening sets Snap itself.
      if (byLabel('Snap') && !byLabel('Snap')!.props.disabled && !chosen('Snap')) {
        await press('Snap');
      }
    });

    it('Vertical line and a tap plan one line across the two selected panels; the button is then off and the line selected', async () => {
      mockDevice.elements = [...box(0, 0, 200, 200, 800, 1000), ...box(10, 0, 200, 1048, 800, 2000)];
      await open(BUTTON_COMIC_PANELS);
      await snapOff();
      await tap(A);
      await tap(C);
      await press('Vertical line');
      expect([chosen('Vertical line'), chosen('Horizontal line')]).toEqual([true, false]);
      expect(texts()).toContain('Tap where the line should go');
      jest.mocked(console.log).mockClear();
      // After quick working-outs the line is planned at once, with no "Working it out…" drawn first (TASK-0085).
      touch({x: 520, y: 600});
      await settle();
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      await searchDone();
      expect(planned().upright).toEqual([496, 496, 544, 544]);
      expect(logged('CPTIME replay: ')).toHaveLength(1);
      expect(chosen('Vertical line')).toBe(false);
      expect(texts()).not.toContain('Tap where the line should go');
      expect(texts()).toContain('4 panels selected');
      expect(grips()).toEqual(['Top end', 'Bottom end', 'Middle of the line']);
      await press('Undo');
      expect([planned().upright, grips(), texts().includes('2 panels selected')]).toEqual([[], [], true]);
    });

    it('the band says what the line will cut, with none, one and two panels selected, from the press on the button until the pen lifts (TASK-0106)', async () => {
      mockDevice.elements = [...box(0, 0, 200, 200, 800, 1000), ...box(10, 0, 200, 1048, 800, 2000)];
      await open(BUTTON_COMIC_PANELS);
      await snapOff();
      await press('Vertical line');
      expect(texts()).toContain(addLineBand(0));
      expect(addLineBand(0)).toContain('It cuts every panel it crosses. To cut one, tap it before the button.');
      // The pen down and moving does not change it.
      act(() => penLayer()!.onResponderGrant(penAt(250, 300)));
      expect(texts()).toContain(addLineBand(0));
      act(() => penLayer()!.onResponderTerminate());
      await press('Vertical line');
      await tap(A);
      await press('Vertical line');
      expect(texts()).toContain('Tap where the line should go. The line cuts the selected panel.');
      await press('Vertical line');
      await tap(C);
      await press('Horizontal line');
      expect(texts()).toContain('Tap where the line should go. The line cuts the 2 selected panels.');
      expect(texts()).not.toContain(addLineBand(0));
      await press('Horizontal line');
      expect(texts()).toContain('2 panels selected');
    });

    it('a press on the black button puts it down and plans nothing; the next tap selects a panel again', async () => {
      await open(BUTTON_COMIC_PANELS);
      await press('Horizontal line');
      expect(chosen('Horizontal line')).toBe(true);
      await press('Vertical line');
      expect([chosen('Vertical line'), chosen('Horizontal line')]).toEqual([true, false]);
      await press('Vertical line');
      expect(chosen('Vertical line')).toBe(false);
      expect(texts()).toContain(PUTS_EVERY_BORDER);
      await tap(A);
      expect(texts()).toContain('1 panel selected');
      expect([byTestId('planned-black').length, off('Undo')]).toEqual([0, true]);
      // A visit to Page set-up puts the button down too.
      await press('Vertical line');
      await openSetUp();
      await back();
      expect(chosen('Vertical line')).toBe(false);
    });

    it('with no panel selected Horizontal line cuts every panel it crosses, Snap puts it in the middle, and a tap where it crosses none leaves the button on with a sentence (TASK-0106)', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(chosen('Snap')).toBe(true);
      await press('Horizontal line');
      await tap({x: 1900, y: 50});
      expect(texts()).toContain(LINE_NO_PANEL_ANY_MESSAGE);
      expect(chosen('Horizontal line')).toBe(true);
      await tap({x: 500, y: 610});
      // The box is measured in steps of 4 px, so its middle comes out at 602.
      // The line crosses A and B, which lie side by side: two pairs of borders.
      expect(planned()).toEqual({upright: [], level: [578, 578, 626, 626]});
      expect(texts()).toContain('The line is in the middle.');
      expect(texts()).toContain('No panel selected');
      expect(numbers()).toEqual(['Left end 602 px', 'Right end 602 px', 'Angle 0°']);
    });

    it('the middle grip moves a planned line and an end grip slants it; only the dashes follow the pen, the plan is worked out once at the lift, and Undo takes each back', async () => {
      await addInA();
      await tap(A);
      // A tap in the line's gap selects it again after a tap in a panel put it down.
      await tap({x: 300, y: 400});
      expect(grips()).toEqual([]);
      await tap(A);
      expect(grips()).toHaveLength(3);
      const before = {planned: planned(), dashes: dashes(), grip: boxOf(byTestId('line-grip')[2]).left};
      expect(before.planned.upright).toEqual([476, 524]);
      jest.mocked(console.log).mockClear();
      await drag('Middle of the line', 80, 40, () => {
        expect(planned()).toEqual(before.planned);
        expect(boxOf(byTestId('line-grip')[2]).left).toBe(before.grip);
        // The black dashes of the old place are out of sight (TASK-0139); the grey ones show the new place (TASK-0086).
        expect(dashes()).toEqual([]);
        const pen = penViews().map(boxOf)[0];
        expect([20, 40]).toContain(Math.round(pen.left + pen.width / 2 - (before.dashes[0].left + before.dashes[0].width / 2)));
        expect(logged('CPTIME replay: ')).toEqual([]);
      });
      expect(logged('CPTIME replay: ')).toHaveLength(1);
      expect(planned().upright).toEqual([556, 604]);
      expect(numbers()).toEqual(['Top end 580 px', 'Bottom end 580 px', 'Angle 0°']);
      await drag('Bottom end', 60, 0);
      expect(logged('CPTIME replay: ')).toHaveLength(2);
      expect(numbers().slice(0, 2)).toEqual(['Top end 580 px', 'Bottom end 640 px']);
      expect(dashes().some(d => 'transform' in d)).toBe(true);
      await press('Undo');
      expect(numbers()).toEqual(['Top end 580 px', 'Bottom end 580 px', 'Angle 0°']);
      await press('Undo');
      expect(planned()).toEqual(before.planned);
      expect(dashes()).toEqual(before.dashes);
    });

    /** The layer over the picture that takes the pen while a line is added, and a pen event at a screen point of the picture. */
    type PenMoves = Moves & {onResponderTerminate: () => void};
    const penLayer = () => byTestId('pen-layer')[0]?.props as PenMoves | undefined;
    const PICTURE_AT = {x: 30, y: 70};
    const penAt = (x: number, y: number, time = 1) => ({nativeEvent: {pageX: PICTURE_AT.x + x, pageY: PICTURE_AT.y + y, locationX: x, locationY: y, timestamp: time}});
    /** The pen's line on the picture: its grey dashes, or the one solid black stretch where Snap put it (TASK-0118). */
    const penViews = () => [...byTestId('pen-dash'), ...byTestId('pen-solid')];
    /** The middles of the pen's line on the picture, in page pixels: its x for an upright line, its y for a level one. */
    const penPlaces = () => {
      const boxes = penViews().map(boxOf);
      return {x: [...new Set(boxes.map(b => Math.round((b.left + b.width / 2) * 2)))], y: [...new Set(boxes.map(b => Math.round((b.top + b.height / 2) * 2)))], count: boxes.length};
    };
    it('a dragged line takes the line in line along, its grey line too, when none is selected (TASK-0107)', async () => {
      await open(BUTTON_COMIC_PANELS);
      for (const panel of [A, B]) {
        await tap(panel);
        await press('Horizontal line');
        await tap({x: panel.x, y: 610});
        await press('Deselect all');
      }
      expect(planned()).toEqual({upright: [], level: [578, 578, 626, 626]});
      await tap({x: A.x, y: 602});
      expect(grips()).toHaveLength(3);
      await drag('Middle of the line', 0, 60, () => {
        // One grey line in each of the two panels.
        expect(new Set(penViews().map(boxOf).map(b => b.left + b.width > 480)).size).toBe(2);
      });
      expect(planned().level).toEqual([638, 638, 686, 686]);
      await press('Undo');
      expect(planned().level).toEqual([578, 578, 626, 626]);
    });

    describe('a cut made in one go is held in one row, on the page (TASK-0158)', () => {
      /** The rows of the two pages: top and bottom of each, and the row the test holds. */
      const PAGES = [
        {name: 'one Vertical line across three rows', rows: [[120, 800], [848, 1528], [1576, 2440]], row: 1},
        {name: 'a Grid of 2 columns and 4 rows', rows: [[120, 664], [712, 1256], [1304, 1848], [1896, 2440]], row: 1},
      ];
      const middleOf = (r: number[]) => (r[0] + r[1]) / 2;
      /** Each planned black line on the picture as its box in page pixels, in a fixed order. */
      const blackLines = () =>
        byTestId('planned-black')
          .map(boxOf)
          .map(b => [Math.round(b.left * 2), Math.round(b.top * 2), Math.round((b.left + b.width) * 2), Math.round((b.top + b.height) * 2)])
          .sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[3] - b[3] || a[2] - b[2]);
      /** Whether a box is one of the upright borders of the cut: thin, tall and near the middle of the page, or near `x`. */
      const isCut = (b: number[]) => b[2] - b[0] < 20 && b[3] - b[1] > 100 && b[0] > 200 && b[2] < 1700;
      const inRow = (b: number[], r: number[]) => (b[1] + b[3]) / 2 > r[0] && (b[1] + b[3]) / 2 < r[1];
      const cutX = (lines: number[][], r: number[]) => [...new Set(lines.filter(b => isCut(b) && inRow(b, r)).map(b => (b[0] + b[2]) / 2))].sort((a, b) => a - b);
      /** The top and bottom of the dashes and of each grip of the selected line, and how many grips there are. */
      const heldSpan = () => {
        const ys = byTestId('line-dash').map(boxOf).flatMap(b => [b.top * 2, (b.top + b.height) * 2]);
        const gripY = byTestId('line-grip').map(boxOf).map(b => (b.top + b.height / 2) * 2);
        return {top: Math.min(...ys), bottom: Math.max(...ys), gripY, grips: gripY.length};
      };
      const within = (r: number[]) => {
        const span = heldSpan();
        expect(span.grips).toBe(3);
        expect(span.top).toBeGreaterThanOrEqual(r[0] - 24);
        expect(span.bottom).toBeLessThanOrEqual(r[1] + 24);
        for (const y of span.gripY) {
          expect(y).toBeGreaterThanOrEqual(r[0] - 24);
          expect(y).toBeLessThanOrEqual(r[1] + 24);
        }
      };
      const columnNumbers = () => byTestId('tool-row').map(n => n.findAllByType(Text).map(t => t.props.children)).map(([name, , value]) => name + ' ' + value);

      /** Drags the middle grip across by `dx` page pixels, waits for the line at the pen to be painted, and lets go there. */
      const dragAcross = async (dx: number, during: () => void) => {
        const g = () => grip('Middle of the line').props as Moves;
        act(() => g().onResponderGrant(at(300, 300)));
        act(() => g().onResponderMove(at(300 + dx / 2, 300)));
        await wait(PEN_PAINT_MS + 20);
        during();
        act(() => g().onResponderRelease(at(300 + dx / 2, 300)));
        await settle();
        await searchDone();
      };

      it.each(PAGES)('$name: the row held, dragged away and back, Undo, Draw, and the whole line again', async ({rows, row}) => {
        const grid = rows.length === 4;
        const mine = rows[row];
        const others = rows.filter((_r, i) => i !== row);
        const tapCut = () => tap({x: 960, y: middleOf(mine)});
        /** The page with the cut planned, and the two panels of one row selected and the cut tapped. */
        const planAndHold = async () => {
          mockDevice.elements = grid ? [] : rows.flatMap(([top, bottom], i) => box(10 * i, 2, 120, top, 1800, bottom, 'cp1|aaaaaa|p' + (i + 1)));
          await open(BUTTON_COMIC_PANELS);
          if (grid) {
            await setGrid(2, 4);
          } else {
            await press('Vertical line');
            await tap({x: 960, y: middleOf(rows[0])});
          }
          if (!chosen('Snap')) {
            await press('Snap');
          }
          await pressThen('Deselect all');
          await tap({x: 500, y: middleOf(mine)});
          await tap({x: 1400, y: middleOf(mine)});
          expect(texts()).toContain('2 panels selected');
          await tapCut();
        };
        const drawn = async () => {
          await press('Draw');
          await drawClosed();
          // The lines that stay after every change of the plan, as Draw writes them.
          const lines = plannedLines(mockDevice.draws.at(-1)!.changes);
          return lines.map(l => [l.a, l.b].map(p => Math.round(p.x) + ',' + Math.round(p.y)).join(' ') + ' ' + l.penColor + ' ' + l.units + (l.white ? ' white' : '')).sort();
        };

        await planAndHold();
        const before = blackLines();
        expect(rows.map(r => cutX(before, r).length)).toEqual(rows.map(() => 2));
        within(mine);
        // The number column is that of the held part: its ends lie in the row.
        expect(columnNumbers().filter(n => /^(X|Y|Top end|Bottom end) /.test(n))).toEqual(['X 960 px', 'Y ' + middleOf(mine) + ' px', 'Top end 960 px', 'Bottom end 960 px']);
        const drawnBefore = await drawn();

        await planAndHold();
        await dragAcross(200, () => {
          expect(penViews().length).toBeGreaterThan(0);
          const ys = penViews().map(boxOf).flatMap(b => [b.top * 2, (b.top + b.height) * 2]);
          expect(Math.min(...ys)).toBeGreaterThanOrEqual(mine[0] - 24);
          expect(Math.max(...ys)).toBeLessThanOrEqual(mine[1] + 24);
        });
        const moved = blackLines();
        expect(cutX(moved, mine)).toEqual(cutX(before, mine).map(x => x + 200));
        for (const r of others) {
          expect(cutX(moved, r)).toEqual(cutX(before, r));
        }
        within(mine);
        await pressThen('Undo');
        expect(blackLines()).toEqual(before);

        await planAndHold();
        await drag('Middle of the line', 200, 0);
        const drawnMoved = await drawn();
        /** The lines Draw writes that lie in no way in the held row. */
        const outside = (list: string[]) => list.filter(l => l.split(' ').slice(0, 2).some(p => Number(p.split(',')[1]) < mine[0] - 24 || Number(p.split(',')[1]) > mine[1] + 24));
        expect(outside(drawnMoved)).toEqual(outside(drawnBefore));
        expect(drawnMoved).not.toEqual(drawnBefore);
        expect(drawnMoved).toHaveLength(drawnBefore.length);

        await planAndHold();
        await drag('Middle of the line', 200, 0);
        // Back to 10 px beside the other rows' cut: Snap takes it, and the line at the pen is solid black.
        await dragAcross(-190, () => {
          expect(byTestId('pen-solid').length).toBeGreaterThan(0);
        });
        expect(blackLines().filter(isCut).map(b => (b[0] + b[2]) / 2).sort()).toEqual(before.filter(isCut).map(b => (b[0] + b[2]) / 2).sort());
        await pressThen('Deselect all');
        await tapCut();
        const span = heldSpan();
        expect(span.top).toBeLessThanOrEqual(rows[0][0] + 24);
        expect(span.bottom).toBeGreaterThanOrEqual(rows[rows.length - 1][1] - 24);
        await drag('Middle of the line', 200, 0);
        const all = blackLines();
        for (const r of rows) {
          expect(cutX(all, r)).toEqual(cutX(before, r).map(x => x + 200));
        }
      });
    });

    /** Counts the planning and the walls painted and panels filled while `run` runs. */
    const counting = () => {
      const plans = (['addLine', 'addRequest', 'changeLine', 'changeRequest', 'removeHeld', 'planWalls'] as const).map(name => jest.spyOn(requests, name));
      const walls = [jest.spyOn(fastWalls, 'paintStrokes'), jest.spyOn(fastWalls, 'pageStrokeWalls'), jest.spyOn(pixels, 'applyPageStrokes'), jest.spyOn(pixels, 'floodFill')];
      const builds = fastWalls.wallBuilds();
      return {
        now: () => ({planned: plans.reduce((n, s) => n + s.mock.calls.length, 0), walls: walls.reduce((n, s) => n + s.mock.calls.length, 0) + fastWalls.wallBuilds() - builds}),
        addLine: () => plans[0].mock.calls.length,
        done: () => [...plans, ...walls].forEach(s => s.mockRestore()),
      };
    };

    it('the line to add shows at the pen at once, follows it, is planned once where the pen lifts, and nothing is worked out while the pen is down (TASK-0086)', async () => {
      // Box A alone on the page: with none selected a line cuts every panel it crosses (TASK-0106).
      mockDevice.elements = box(0, 0, 200, 200, 800, 1000);
      await open(BUTTON_COMIC_PANELS);
      await snapOff();
      await press('Vertical line');
      // The page's kept panels are made once the button shows.
      await nothingDue();
      const count = counting();
      const paints = penPaints();
      act(() => penLayer()!.onResponderGrant(penAt(250, 300)));
      // At once, upright at the pen, across box A only (200 to 1000 down the page).
      expect(penPlaces().x).toEqual([500]);
      const ys = penViews().map(boxOf).map(b => [b.top * 2, (b.top + b.height) * 2]);
      expect(Math.min(...ys.map(y => y[0]))).toBeGreaterThanOrEqual(196);
      expect(Math.max(...ys.map(y => y[1]))).toBeLessThanOrEqual(1004);
      expect(penPaints() - paints).toBe(1);
      // Moves come faster than the screen can paint: the line is painted again at most once in PEN_PAINT_MS, at the last place.
      for (let x = 251; x <= 270; x++) {
        act(() => penLayer()!.onResponderMove(penAt(x, 300 + (x % 3))));
      }
      expect(penPaints() - paints).toBeLessThanOrEqual(2);
      await wait(PEN_PAINT_MS + 20);
      expect(penPlaces().x).toEqual([540]);
      expect(penPaints() - paints).toBeLessThanOrEqual(3);
      // A move along the line changes nothing on the screen, so nothing is painted.
      const before = penPaints();
      await wait(PEN_PAINT_MS + 5);
      act(() => penLayer()!.onResponderMove(penAt(270, 400)));
      await wait(PEN_PAINT_MS + 5);
      expect(penPaints()).toBe(before);
      expect(count.now()).toEqual({planned: 0, walls: 0});
      expect(planned().upright).toEqual([]);
      // The lift: after quick working-outs the line is planned at once, in the same render, with no "Working it out…" drawn
      // first (TASK-0085), and once.
      act(() => penLayer()!.onResponderRelease(penAt(270, 400)));
      await settle();
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      await searchDone();
      expect(count.addLine()).toBe(1);
      count.done();
      expect(planned().upright).toEqual([516, 564]);
      expect(penViews()).toHaveLength(0);
      expect(grips()).toEqual(['Top end', 'Bottom end', 'Middle of the line']);
      expect(chosen('Vertical line')).toBe(false);
      expect(logged('CPTIME pen line: ')).toHaveLength(1);
    });

    it('with none selected the grey line covers every panel the line will cut, and the line that lands agrees (TASK-0106)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await snapOff();
      await press('Vertical line');
      await nothingDue();
      act(() => penLayer()!.onResponderGrant(penAt(250, 300)));
      expect(penPlaces().x).toEqual([500]);
      // Box A (200 to 1000 down the page) and box C under it (1200 to 2000), and nothing between them.
      const ys = penViews().map(boxOf).map(b => [b.top * 2, (b.top + b.height) * 2]);
      expect(Math.min(...ys.map(y => y[0]))).toBeGreaterThanOrEqual(196);
      expect(Math.max(...ys.map(y => y[1]))).toBeGreaterThanOrEqual(1990);
      expect(ys.some(y => y[0] < 1000)).toBe(true);
      expect(ys.some(y => y[0] >= 1196)).toBe(true);
      expect(ys.filter(y => y[0] > 1010 && y[1] < 1190)).toEqual([]);
      act(() => penLayer()!.onResponderRelease(penAt(250, 300)));
      await settle();
      await searchDone();
      // One line, cut in both panels: the borders of A's gap, and C's.
      expect(planned().upright.filter(x => x === 476 || x === 524)).toHaveLength(4);
      expect(texts()).not.toContain(addLineBand(0));
    });

    it('a quick tap of the pen plans the line where it touched; a lift outside the picture plans nothing and says why (TASK-0086)', async () => {
      // Box A alone on the page: with none selected a line cuts every panel it crosses (TASK-0106).
      mockDevice.elements = box(0, 0, 200, 200, 800, 1000);
      await open(BUTTON_COMIC_PANELS);
      await snapOff();
      await press('Vertical line');
      await nothingDue();
      act(() => penLayer()!.onResponderGrant(penAt(250, 300)));
      act(() => penLayer()!.onResponderRelease(penAt(250, 300)));
      await settle();
      await searchDone();
      expect(planned().upright).toEqual([476, 524]);
      await press('Horizontal line');
      await nothingDue();
      const count = counting();
      act(() => penLayer()!.onResponderGrant(penAt(250, 300)));
      act(() => penLayer()!.onResponderMove(penAt(250, 1400)));
      // Off the picture the line goes.
      await wait(PEN_PAINT_MS + 20);
      expect(penViews()).toHaveLength(0);
      act(() => penLayer()!.onResponderRelease(penAt(250, 1400)));
      await settle();
      await searchDone();
      expect(count.now().planned).toBe(0);
      count.done();
      expect(texts()).toContain(NO_PANEL_THERE_MESSAGE);
      expect(planned().level).toEqual([]);
      expect(chosen('Horizontal line')).toBe(true);
      expect(penViews()).toHaveLength(0);
      // A lift where the line crosses no panel says so (TASK-0106), and the grey line goes.
      act(() => penLayer()!.onResponderGrant(penAt(950, 25)));
      act(() => penLayer()!.onResponderRelease(penAt(950, 25)));
      await settle();
      await searchDone();
      expect(texts()).toContain(LINE_NO_PANEL_ANY_MESSAGE);
      expect(penViews()).toHaveLength(0);
      expect(chosen('Horizontal line')).toBe(true);
    });

    it('with Snap on, the line to add shows where Snap puts it, and is planned there (TASK-0086)', async () => {
      // Box A alone on the page: with none selected a line cuts every panel it crosses (TASK-0106).
      mockDevice.elements = box(0, 0, 200, 200, 800, 1000);
      await open(BUTTON_COMIC_PANELS);
      expect(chosen('Snap')).toBe(true);
      await press('Horizontal line');
      await nothingDue();
      act(() => penLayer()!.onResponderGrant(penAt(250, 305)));
      // The box is measured in steps of 4 px, so its middle comes out at 602.
      expect(penPlaces().y).toEqual([602]);
      expect(byTestId('pen-solid').length).toBeGreaterThan(0);
      expect(byTestId('pen-guide')).toHaveLength(1);
      act(() => penLayer()!.onResponderRelease(penAt(250, 305)));
      await settle();
      await searchDone();
      expect(planned()).toEqual({upright: [], level: [578, 626]});
      expect(texts()).toContain('The line is in the middle.');
    });

    it('while a grip is dragged the old line is out of sight, a grey line shows the new place with Snap\'s angle, nothing is worked out until the lift, and the grey line stays while it is (TASK-0086)', async () => {
      await addInA();
      await press('Snap');
      expect(chosen('Snap')).toBe(true);
      const before = dashes();
      const count = counting();
      const g = () => grip('Bottom end').props as Moves;
      // The bottom end 20 px to the right: within 3 degrees of straight, so Snap shows the line straight.
      act(() => g().onResponderGrant(at(300, 300)));
      act(() => g().onResponderMove(at(310, 300)));
      // Only the moving line shows (TASK-0139).
      expect(before.length).toBeGreaterThan(0);
      expect(dashes()).toEqual([]);
      expect(penPlaces().x).toEqual([500]);
      // Snapped to the angle: solid black, with no thin line across the page (TASK-0118).
      expect(byTestId('pen-solid')).toHaveLength(1);
      expect(byTestId('pen-guide')).toHaveLength(0);
      expect(penViews().map(boxOf).some(d => 'transform' in d)).toBe(false);
      // 120 px: a slant Snap leaves alone.
      await wait(PEN_PAINT_MS + 10);
      act(() => g().onResponderMove(at(360, 300)));
      expect(penViews().map(boxOf).some(d => 'transform' in d)).toBe(true);
      expect(count.now()).toEqual({planned: 0, walls: 0});
      // After quick working-outs the move is planned at once, in the same render as the lift (TASK-0085).
      act(() => g().onResponderRelease(at(360, 300)));
      await settle();
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      await searchDone();
      expect(count.now().planned).toBeGreaterThan(0);
      count.done();
      expect(penViews()).toHaveLength(0);
      expect(numbers().slice(0, 2)).toEqual(['Top end 500 px', 'Bottom end 620 px']);
    });

    it('a grip that is only touched moves nothing, and where grips overlap the one nearest the touch is dragged', async () => {
      await addInA();
      jest.mocked(console.log).mockClear();
      await drag('Middle of the line', 8, 0);
      expect(logged('CPTIME replay: ')).toEqual([]);
      // The square of the middle grip, touched so far down that the bottom end is nearer.
      const middle = grip('Middle of the line').props as Moves;
      act(() => middle.onResponderGrant(at(300, 300, 28, 28 + 150)));
      act(() => middle.onResponderRelease(at(330, 300)));
      await settle();
      await searchDone();
      expect(numbers().slice(0, 2)).toEqual(['Top end 500 px', 'Bottom end 560 px']);
    });

    it('− and + change the numbers of the selected line, and Merge takes it off the page, and Redo does it again', async () => {
      await addInA();
      await pressThen('Top end +');
      expect(numbers().slice(0, 2)).toEqual(['Top end 504 px', 'Bottom end 500 px']);
      await press('Undo');
      await pressThen('Angle +');
      expect(numbers()[2]).toBe('Angle 1°');
      expect(off('Merge')).toBe(false);
      await pressThen('Merge');
      expect([byTestId('planned-black').length, grips(), off('Merge')]).toEqual([0, [], true]);
      await press('Undo');
      await pressThen('Redo');
      expect([byTestId('planned-black').length, grips()]).toEqual([0, []]);
      await press('Undo');
      expect(numbers()[2]).toBe('Angle 1°');
    });

    it('a tap on a drawn border selects it; a refused move leaves it in place and says why; a move is planned and goes to Draw', async () => {
      await open(BUTTON_COMIC_PANELS);
      await snapOff();
      await tap({x: 824, y: 600});
      expect(grips()).toEqual(['Top end', 'Bottom end', 'Middle of the line']);
      expect(texts()).toContain('No panel selected');
      const before = dashes();
      const place = () => parseInt(numbers()[0].slice('Top end '.length), 10);
      const start = place();
      expect(Math.abs(start - 824)).toBeLessThanOrEqual(2);
      await drag('Middle of the line', -620, 0);
      expect(texts()).toContain(moveTooNarrowLine(MIN_PANEL_PX));
      expect([dashes(), byTestId('planned-black').length, off('Undo')]).toEqual([before, 0, true]);
      // The grey line of the refused move is gone (TASK-0086).
      expect(penViews()).toHaveLength(0);
      await drag('Middle of the line', 40, 0);
      expect(place()).toBe(start + 40);
      expect(texts()).toContain('Planned: ');
      await press('Draw');
      expect((mockDevice.draws[0].changes as PlannedChange[]).map(c => c.kind)).toEqual(['move']);
    });

    it('an outer border has three grips, and the − and + of its numbers slant it, and Undo takes the slant back (TASK-0105)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap({x: 200, y: 600});
      expect(grips()).toEqual(['Top end', 'Bottom end', 'Middle of the line']);
      expect([off('Top end +'), off('Top end −'), off('Angle +'), off('Angle −'), off('Merge')]).toEqual([false, false, false, false, false]);
      // Merge takes no outer border off: there is no panel beyond it (TASK-0111).
      await press('Merge');
      await searchDone();
      expect([texts().includes(OUTER_LINE_MESSAGE), texts().includes('Planned: '), grips()]).toEqual([true, false, ['Top end', 'Bottom end', 'Middle of the line']]);
      const start = numbers().slice(0, 2);
      await pressThen('Angle +');
      expect(numbers()[2]).toBe('Angle 1°');
      expect(numbers().slice(0, 2)).not.toEqual(start);
      expect(texts()).toContain('Planned: ');
      await press('Undo');
      expect([numbers().slice(0, 2), numbers()[2]]).toEqual([start, 'Angle 0°']);
      await pressThen('Top end +');
      expect(numbers()[0]).not.toBe(start[0]);
    });

    it('a tap beside a grip still selects a panel, and the layer of the grips takes no touch itself', async () => {
      await addInA();
      expect(byTestId('line-grips')[0].props.pointerEvents).toBe('box-none');
      expect(byTestId('line-dashes')[0].props.pointerEvents).toBe('none');
      // The middle grip lies at 500, 600 and its square ends 56 px from there; this is right beside it.
      await tap({x: 580, y: 600});
      expect(texts()).toContain('1 panel selected');
      expect(grips()).toEqual([]);
    });

    it('the picture keeps its place and size with nothing, a panel or a line selected and with a line button black', async () => {
      await open(BUTTON_COMIC_PANELS);
      const place = () => {
        const pic = tree.root.findAllByType(Pressable).find(x => x.props.style?.width === 960)!;
        const area = byTestId('main-picture-area')[0];
        return {pic: pic.props.style, area: area.props.style, column: boxOf(byTestId('picture-column')[0]), settings: boxOf(byTestId('settings-column')[0]), tools: boxOf(byTestId('tools')[0])};
      };
      const first = place();
      expect(first.pic).toEqual({width: 960, height: 1280});
      expect(first.tools.height).toBe(TOOLS_HEIGHT);
      await tap(A);
      expect(place()).toEqual(first);
      await press('Vertical line');
      expect(place()).toEqual(first);
      await tap(A);
      expect(grips()).toHaveLength(3);
      expect(place()).toEqual(first);
    });

    it("a Grid's line moved twice stays the selected line", async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await setGrid(2, 1);
      await snapOff();
      await tap(A);
      expect(grips()).toHaveLength(3);
      const start = parseInt(numbers()[0].slice('Top end '.length), 10);
      const lines = planned().upright;
      for (const moved of [40, 80]) {
        await drag('Middle of the line', 40, 0);
        expect(numbers().slice(0, 2)).toEqual([`Top end ${start + moved} px`, `Bottom end ${start + moved} px`]);
        expect(grips()).toHaveLength(3);
      }
      expect(planned().upright).toEqual(lines.map(x => x + 80));
    });

    it('a line moved past the tap that selected a panel leaves that same panel selected', async () => {
      await addInA();
      // The left part, tapped 40 px left of the line's gap.
      await tap({x: 420, y: 700});
      const left = () => Math.max(...shadeViews().map(boxOf).map(b => (b.left + b.width) * 2));
      expect(left()).toBeLessThan(480);
      await tap({x: 500, y: 600});
      expect(texts()).toContain('1 panel selected');
      await drag('Middle of the line', -120, 0);
      expect(numbers()[0]).toBe('Top end 380 px');
      expect(texts()).toContain('1 panel selected');
      expect(left()).toBeLessThan(360);
      expect(left()).toBeGreaterThan(300);
    });

    it('a tap on the border between two L shapes says why it is not selected', async () => {
      const shape = (ref: number, points: Point[]) => points.map((p, i) => line(ref + i, 0, p, points[(i + 1) % points.length]));
      mockDevice.elements = [
        ...shape(0, [{x: 400, y: 200}, {x: 800, y: 200}, {x: 800, y: 1800}, {x: 200, y: 1800}, {x: 200, y: 1200}, {x: 400, y: 1200}]),
        ...shape(10, [{x: 848, y: 200}, {x: 1300, y: 200}, {x: 1300, y: 1200}, {x: 1600, y: 1200}, {x: 1600, y: 1800}, {x: 848, y: 1800}]),
      ];
      await open(BUTTON_COMIC_PANELS);
      await tap({x: 824, y: 900});
      expect(texts()).toContain(BORDER_NOT_HELD_MESSAGE);
      expect([grips(), shades()]).toEqual([[], 0]);
    });

    it('a tap on a new page selects at once, with no "Looking for the panel…"', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(texts()).toContain('1 panel selected');
      const frames = holdFrames();
      touch(A);
      await settle();
      expect(texts()).not.toContain(PANEL_SEARCH_MESSAGE);
      expect(texts()).toContain('No panel selected');
      frames.release();
    });
  });

  describe('Start again (TASK-0062)', () => {
    // Each test has a page of its own, because the ticks of a page stay with it while the plugin runs.
    const AREA = expect.objectContaining({left: 60, top: 60, width: 840, height: 1160});
    const cp = 'cp1|aaaaaa|p1';
    const refsGone = () => mockDevice.draws[0].changes.flatMap(c => ('removes' in c ? (c.removes ?? []) : [])).map(l => (l.kind === 'page' ? l.ref : -1));
    const splitInTwo = async () => {
      await setGrid(2, 1);
    };

    it('turns every tick off and selects the area inside the margins; Undo gives back the plan, the ticks and the selection', async () => {
      mockDevice.pageIndex = 10;
      await open(BUTTON_COMIC_PANELS);
      const before = await panelLayersShown();
      await tap(A);
      await tap(B);
      await press('Merge');
      await tap(A);
      await press('Start again');
      await searchDone();
      expect(await panelLayersShown()).toBe('None');
      expect(texts()).not.toContain(NOTHING_TICKED_MESSAGE);
      expect(texts()).toContain('1 panel selected');
      expect(texts()).toContain('Planned: 1 removal');
      expect(shadeViews().map(boxOf)).toEqual([AREA]);
      expect(['Grid', 'Clear drawing', 'Draw'].map(off)).toEqual([false, true, false]);
      // Taps still work with nothing ticked.
      await tap(A);
      expect(texts()).toContain('No panel selected');
      await press('Undo');
      await searchDone();
      expect(await panelLayersShown()).toBe(before);
      expect(texts()).toContain('1 panel selected');
      expect(texts()).toContain('Planned: 1 merge');
      expect(shadeViews().map(boxOf)).not.toEqual([AREA]);
      expect(mockDevice.draws).toHaveLength(0);
      // The page has no ticks of its own any more.
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe(before);
    });

    it('Draw gets every line of this plugin, also on a layer that is not ticked, and nothing of the user', async () => {
      mockDevice.pageIndex = 11;
      mockDevice.elements = [...box(0, 0, 200, 200, 800, 1000), ...box(40, 2, 200, 1200, 800, 2000, cp), ...box(50, 1, 1000, 1200, 1700, 2000, cp)];
      await open(BUTTON_COMIC_PANELS);
      await toggleLayer('Sketch');
      expect(await panelLayersShown()).not.toContain('Sketch');
      await press('Start again');
      await splitInTwo();
      await press('Draw');
      expect(refsGone()).toEqual([40, 41, 42, 43, 50, 51, 52, 53]);
      expect(plannedLines(mockDevice.draws[0].changes).some(l => l.white)).toBe(false);
      expect(mockDevice.draws[0].opts.edgeLayers).toEqual([]);
    });

    it('the ticks stay with the page while the plugin runs, and do not carry over to another page', async () => {
      mockDevice.pageIndex = 12;
      await open(BUTTON_COMIC_PANELS);
      const before = await panelLayersShown();
      await press('Start again');
      // A tick changed afterwards is this page's own too.
      // With lines planned, a tick waits for the screen before it is worked out.
      await toggleLayer('Main Layer');
      await searchDone();
      expect(await panelLayersShown()).toBe('Main Layer');
      await toggleLayer('Main Layer');
      await searchDone();
      expect(await panelLayersShown()).toBe('None');
      // The user's box was a panel while Main Layer was ticked, so the area is selected again by a tap.
      await tap(A);
      await splitInTwo();
      await press('Draw');
      // The new lines are on Panels: only that layer is ticked when the page opens again.
      mockDevice.elements = box(60, 2, 120, 120, 936, 2440, cp);
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe('Panels');
      expect(byTestId('empty-page-area')).toHaveLength(0);
      mockDevice.pageIndex = 13;
      mockDevice.elements = PAGE;
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe(before);
      // With nothing of this plugin left on it, the first page opens empty and selected, and asks for no tick.
      mockDevice.pageIndex = 12;
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe('None');
      expect(texts()).not.toContain(NOTHING_TICKED_MESSAGE);
      expect(shadeViews().map(boxOf)).toEqual([AREA]);
    });

    it('is on with a template that cannot be read, and off when the lines cannot be read', async () => {
      mockDevice.pageIndex = 14;
      mockDevice.templateNote = TEMPLATE_UNREADABLE_MESSAGE;
      await open(BUTTON_COMIC_PANELS);
      expect(off('Grid')).toBe(true);
      await press('Start again');
      expect(shadeViews().map(boxOf)).toEqual([AREA]);
      expect(off('Grid')).toBe(false);
      await press('Undo');
      await searchDone();
      expect(texts()).toContain(TEMPLATE_UNREADABLE_MESSAGE);
      mockDevice.linesFail = true;
      await open(BUTTON_COMIC_PANELS);
      expect(off('Start again')).toBe(true);
    });

    it('a page updated with its new template opens with the template ticked again; with Add an empty page its ticks stay', async () => {
      mockDevice.pageIndex = 15;
      const drawTemplate = async (choice: string) => {
        await press('Template');
        await openSetUp();
        // Page starts on Update this page (TASK-0095).
        await press('Page');
        await press(choice);
        await press('Back');
        await press('Draw');
      };
      await open(BUTTON_COMIC_PANELS);
      const before = await panelLayersShown();
      await press('Start again');
      await splitInTwo();
      await drawTemplate('Add an empty page');
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe('Panels');
      await press('Start again');
      await splitInTwo();
      await drawTemplate('Update this page');
      expect(mockDevice.templates).toEqual(['add', 'update']);
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe(before);
    });

    it('an update that keeps the old page leaves the ticks of that page, and drops those of the pages after it, which have other numbers (TASK-0112)', async () => {
      mockDevice.pageIndex = 31;
      await open(BUTTON_COMIC_PANELS);
      const before = await panelLayersShown();
      await press('Start again');
      await splitInTwo();
      await press('Draw');
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe('Panels');
      mockDevice.pageIndex = 30;
      await open(BUTTON_COMIC_PANELS);
      await press('Start again');
      await splitInTwo();
      await setDrawAs('Template');
      mockDevice.oldPageNumber = 31;
      await press('Draw');
      expect(mockDevice.templates).toEqual(['update']);
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe('Panels');
      // The page that had number 31 is the new page now, and the one after it has another number.
      mockDevice.pageIndex = 31;
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe(before);
    });

    /** The owner's page: the four template rows, their six upright lines, and a line of this plugin that Start again takes away. */
    const ownersPage = async (pageIndex: number) => {
      mockDevice.pageIndex = pageIndex;
      mockDevice.templateRects = FOUR_ROWS;
      mockDevice.elements = [...SIX_LINES, line(10, 2, {x: 131, y: 60}, {x: 1789, y: 60}, 'cp1|aaaaaa|b1')];
      await openAsIs(BUTTON_COMIC_PANELS);
      // Main Layer as a first opening has it: not unticked by hand.
      for (let i = (await panelLayersShown()).includes('Main Layer') ? 2 : 1; i > 0; i--) {
        await toggleLayer('Main Layer');
        await searchDone();
      }
      await press('Start again');
      await searchDone();
      expect(await panelLayersShown()).toBe('None');
    };
    const closeAndOpen = async () => {
      await drawClosed();
      act(() => tree.unmount());
      act(() => {
        tree = TestRenderer.create(<App />);
      });
      await openAsIs(BUTTON_COMIC_PANELS);
      await searchDone();
    };

    it('after Start again and Draw, the next opening finds the seven panels (TASK-0128)', async () => {
      await ownersPage(42);
      await press('Draw');
      mockDevice.elements = SIX_LINES;
      await closeAndOpen();
      expect(await panelLayersShown()).toContain('Background Layer');
      expect(await panelLayersShown()).toContain('Main Layer');
      await press('Select all');
      expect(texts()).toContain('7 panels selected');
    });

    it("with ticks of its own, ticking the template also ticks the layer of the user's lines: seven panels (TASK-0128)", async () => {
      await ownersPage(43);
      await closeAndOpen();
      // Only this plugin's line is still there, and its layer is ticked.
      expect(await panelLayersShown()).toBe('Panels');
      await toggleLayer('Background Layer');
      await searchDone();
      expect(await panelLayersShown()).toBe('Background Layer, Panels, Main Layer');
      await press('Select all');
      expect(texts()).toContain('7 panels selected');
      // They stay the page's own, the layer that was ticked with it too.
      await closeAndOpen();
      expect(await panelLayersShown()).toBe('Background Layer, Panels, Main Layer');
      // Unticked by hand, it stays unticked.
      await toggleLayer('Main Layer');
      await searchDone();
      await toggleLayer('Background Layer');
      await searchDone();
      await toggleLayer('Background Layer');
      await searchDone();
      expect(await panelLayersShown()).toBe('Background Layer, Panels');
      await toggleLayer('Main Layer');
      await searchDone();
    });

    it("Start again, a Layout and Draw keep the page's own ticks (TASK-0128)", async () => {
      await ownersPage(44);
      await press('Layout');
      await press(LAYOUTS[1].label);
      layOut();
      await searchDone();
      await press('Draw');
      mockDevice.elements = [...SIX_LINES, ...box(60, 2, 120, 120, 1800, 2440, 'cp1|aaaaaa|b1')];
      await closeAndOpen();
      expect(await panelLayersShown()).toBe('Panels');
    });

    it('the working page says that the old background is left out, and Draw leaves it out; not without a Start again or after Undo (TASK-0063)', async () => {
      mockDevice.pageIndex = 16;
      mockDevice.backgrounds = [];
      const sentence = 'The old background is left out.';
      // Page set-up says nothing about it (TASK-0170): the band of the working page does.
      const onSetUp = async () => {
        await openSetUp();
        expect(texts()).not.toContain(sentence);
        await back();
        return texts().includes(sentence);
      };
      const openAsTemplate = async () => {
        await open(BUTTON_COMIC_PANELS);
        await setDrawAs('Template');
      };
      await openAsTemplate();
      expect(await onSetUp()).toBe(false);
      await press('Start again');
      expect(await onSetUp()).toBe(true);
      await press('Undo');
      await searchDone();
      expect(await onSetUp()).toBe(false);
      await tap(A);
      await splitInTwo();
      await press('Draw');
      await openAsTemplate();
      await press('Start again');
      await splitInTwo();
      expect(await onSetUp()).toBe(true);
      await press('Draw');
      expect(mockDevice.backgrounds).toEqual(['page', 'white']);
    });
  });

  it('unticking the layer of a selected panel unselects it', async () => {
    await open(BUTTON_COMIC_PANELS);
    await toggleLayer('Sketch');
    await tap(C);
    expect(texts()).toContain('1 panel selected');
    await toggleLayer('Panels');
    expect(texts()).toContain('No panel selected');
    await toggleLayer('Panels');
    await toggleLayer('Sketch');
    expect([mockDevice.elementReads, mockDevice.templateReads]).toEqual([1, 1]);
  });

  it('with no picture the panels are outlined, the page\'s edge still shows, and a tap still selects', async () => {
    mockDevice.picture = null;
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain('could not be shown');
    expect(byTestId('page-outline')).toHaveLength(1);
    expect(byTestId('empty-page-area')).toHaveLength(0);
    await tap(A);
    expect(shades()).toBeGreaterThan(0);
  });

  it('with no picture an empty page still shows its edge and the dashed rectangle', async () => {
    mockDevice.picture = null;
    mockDevice.elements = [];
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain('could not be shown');
    expect(byTestId('page-outline')).toHaveLength(1);
    expect(byTestId('empty-page-area')).toHaveLength(1);
  });

  it('a template that cannot be read selects no panel, until Background Layer is unticked', async () => {
    mockDevice.templateNote = TEMPLATE_UNREADABLE_MESSAGE;
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain(TEMPLATE_UNREADABLE_MESSAGE);
    expect(shades()).toBe(0);
    expect(off('Grid')).toBe(true);
    // A panel can be selected once the walls can be found without the template.
    await toggleLayer('Background Layer');
    await tap({x: 450, y: 600});
    expect(shades()).toBeGreaterThan(0);
    expect(off('Grid')).toBe(false);
    await toggleLayer('Background Layer');
    expect(off('Grid')).toBe(true);
  });

  it('lines that cannot be read select no panel, and the page says so', async () => {
    mockDevice.linesFail = true;
    await open(BUTTON_COMIC_PANELS);
    await tap({x: 450, y: 600});
    expect(texts()).toContain(STROKES_UNREADABLE_MESSAGE);
    expect(shades()).toBe(0);
    expect(off('Grid')).toBe(true);
  });

  it('a page that cannot be read says so and does not stay on "Reading the page"', async () => {
    mockDevice.pageFail = true;
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain('The page could not be read.');
    expect(texts()).not.toContain('Reading the page');
  });

  it('a note with no layers to draw on says so, and its settings and its layer row are grey', async () => {
    mockDevice.layers = [];
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain(layersVerdict([], true).message!);
    expect(byTestId('settings')[0].props.pointerEvents).toBe('none');
    expect(boxOf(byTestId('settings')[0]).opacity).toBe(0.4);
    expect(off('Draw on layer')).toBe(true);
    expect(off('Draw')).toBe(true);
  });

  // ---- The opening (TASK-0092) ----------------------------------------------------------------------------------------

  /** Presses the plugin's button outside a press of the page, as the Supernote does: React then renders after each change. */
  const pressButtonAsTheDevice = (id: number) => {
    const g = globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean};
    const before = g.IS_REACT_ACT_ENVIRONMENT;
    g.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      mockPress!({id});
    } finally {
      g.IS_REACT_ACT_ENVIRONMENT = before;
    }
  };
  /** A gate a stand-in call waits on, and the call that opens it. */
  const gate = () => {
    let letGo = () => {};
    const held = new Promise<void>(resolve => {
      letGo = resolve;
    });
    return {held, release: () => act(() => letGo())};
  };

  it('the opening saves the note once, before every read, and starts the picture beside the reads (TASK-0092)', async () => {
    await open(BUTTON_COMIC_PANELS);
    const save = gate();
    mockDevice.saveGate = save.held;
    mockDevice.calls = [];
    act(() => {
      mockPress!({id: BUTTON_COMIC_PANELS});
    });
    await settle();
    // Nothing reads the note while the save has not answered.
    expect(mockDevice.calls).toEqual(['readCurrentPage', 'saveNote']);
    await save.release();
    await finishPicture();
    const calls = mockDevice.calls;
    expect(calls.filter(c => c === 'saveNote')).toHaveLength(1);
    expect(calls.slice(0, 3)).toEqual(['readCurrentPage', 'saveNote', 'saved']);
    // Every read is told the note was saved; the page's elements are listed once, by readOwnList.
    expect(calls.filter(c => c !== 'picture made' && !c.startsWith('readTemplateFacts')).slice(3).sort()).toEqual(
      ['makePagePicture saved', 'readLayers saved', 'readOwnList saved', 'readPageElements listed', 'readTemplateMap saved'].sort(),
    );
    // The picture starts once the layers say the page can be drawn on, before the page is listed, not after the elements.
    expect(calls.indexOf('makePagePicture saved')).toBeGreaterThan(calls.indexOf('readLayers saved'));
    expect(calls.indexOf('makePagePicture saved')).toBeLessThan(calls.indexOf('readOwnList saved'));
    expect(texts()).toContain('No panel selected');
  });

  it('a page the opening refuses gets no picture, as before (TASK-0092, review finding 4)', async () => {
    await open(BUTTON_COMIC_PANELS);
    // A note with real-time recognition answers no layers.
    mockDevice.layers = [];
    mockDevice.calls = [];
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain(layersVerdict([], true).message!);
    expect(mockDevice.calls.filter(c => c.startsWith('makePagePicture'))).toEqual([]);
  });

  it('a list of the page that fails in readOwnList is tried once more, then the page says the strokes could not be read (TASK-0092, review finding 3)', async () => {
    await open(BUTTON_COMIC_PANELS);
    mockDevice.linesFail = true;
    mockDevice.calls = [];
    await open(BUTTON_COMIC_PANELS);
    expect(mockDevice.calls.filter(c => c.startsWith('readOwnList'))).toEqual(['readOwnList saved', 'readOwnList saved']);
    expect(mockDevice.calls.filter(c => c.startsWith('readPageElements'))).toEqual([]);
    expect(texts()).toContain(STROKES_UNREADABLE_MESSAGE);
    expect(texts()).not.toContain(READING_PAGE_MESSAGE);
    await tap(A);
    expect(texts()).not.toContain('1 panel selected');
  });

  it('a device that answers one call at a time gives the same page (TASK-0092, review finding 3)', async () => {
    await open(BUTTON_COMIC_PANELS);
    mockDevice.overlap = 'one at a time';
    const picture = gate();
    mockDevice.pictureGate = picture.held;
    mockDevice.calls = [];
    act(() => {
      mockPress!({id: BUTTON_COMIC_PANELS});
    });
    await settle();
    // The list waits for the picture, and nothing else waits for the list.
    expect(mockDevice.calls).toContain('readOwnList saved');
    expect(mockDevice.calls).not.toContain('readPageElements listed');
    await picture.release();
    await finishPicture();
    await searchDone();
    expect(mockDevice.mostAtOnce).toBe(1);
    // A new opening starts on "Template", whose warning stands in place of the count, so the shading says it (TASK-0166).
    expect(shades()).toBe(0);
    expect(texts()).not.toContain('1 panel selected');
    await tap(A);
    expect(shades()).toBeGreaterThan(0);
  });

  it('a device that refuses a call while another runs still ends in the right page: the list is tried again after the picture (TASK-0092, review finding 3)', async () => {
    await open(BUTTON_COMIC_PANELS);
    mockDevice.overlap = 'refused when busy';
    const picture = gate();
    mockDevice.pictureGate = picture.held;
    mockDevice.calls = [];
    act(() => {
      mockPress!({id: BUTTON_COMIC_PANELS});
    });
    await settle();
    expect(mockDevice.refused).toEqual(['readOwnList']);
    await picture.release();
    await finishPicture();
    await searchDone();
    expect(mockDevice.calls.filter(c => c.startsWith('readOwnList'))).toEqual(['readOwnList saved', 'readOwnList saved']);
    expect(texts()).not.toContain(STROKES_UNREADABLE_MESSAGE);
    expect(texts()).toContain('No panel selected');
    await tap(A);
    expect(texts()).toContain('1 panel selected');
  });

  it('a device that refuses every call while the picture is made ends in a plain message, not on "Reading the page" (TASK-0092, review finding 3)', async () => {
    await open(BUTTON_COMIC_PANELS);
    mockDevice.overlap = 'refused when busy';
    mockDevice.calls = [];
    // The picture never answers, so the list is refused and its second try waits for the picture.
    mockDevice.pictureGate = new Promise<void>(() => {});
    act(() => {
      mockPress!({id: BUTTON_COMIC_PANELS});
    });
    await settle();
    expect(mockDevice.refused).toEqual(['readOwnList']);
    expect(texts()).toContain(READING_PAGE_MESSAGE);
    // A later opening starts afresh and is not held by the earlier one.
    mockDevice.overlap = 'side by side';
    mockDevice.pictureGate = null;
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain('No panel selected');
  });

  it('a template read that starts after a Draw saves the note first (TASK-0092, review finding 2)', async () => {
    await open(BUTTON_COMIC_PANELS);
    if ((await panelLayersShown()).includes('Background Layer')) {
      await toggleLayer('Background Layer');
    }
    try {
      mockDevice.calls = [];
      await open(BUTTON_COMIC_PANELS);
      expect(mockDevice.calls.filter(c => c.startsWith('readTemplateMap'))).toEqual([]);
      // Before any Draw, a template ticked in this opening is read without a save of its own.
      await toggleLayer('Background Layer');
      expect(mockDevice.calls.filter(c => c.startsWith('readTemplateMap'))).toEqual(['readTemplateMap saved']);
      await toggleLayer('Background Layer');
      mockDevice.calls = [];
      await open(BUTTON_COMIC_PANELS);
      // A Draw that finds the page changed has changed nothing, but it may have saved the note.
      mockDevice.report = changes => ({
        outcome: 'changed',
        blackLines: 0,
        whiteMarks: 0,
        inserted: 0,
        clears: changes.length,
        removed: 0,
        oldLines: 0,
        oldRemoved: 0,
        oldKept: null,
        recounts: changes.map(() => ({shown: 1, now: 3})),
        layerName: null,
        layerId: null,
        layerCreated: false,
        reloaded: false,
        totalMs: 1,
        undo: null,
        refusedStep: null,
        lassoHeld: null,
        leftOnLayer: false,
      });
      await tap(A);
      await tap(B);
      await press('Merge');
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      await drawClosed();
      mockDevice.calls = [];
      await toggleLayer('Background Layer');
      // Told nothing, readTemplateMap saves the note before it reads (__tests__/openingReads.test.ts).
      expect(mockDevice.calls.filter(c => c.startsWith('readTemplateMap'))).toEqual(['readTemplateMap']);
    } finally {
      mockDevice.report = null;
      await open(BUTTON_COMIC_PANELS);
      if (!(await panelLayersShown()).includes('Background Layer')) {
        await toggleLayer('Background Layer');
      }
    }
  });

  it('when the one save fails, each read saves for itself and the picture comes after the reads, as before (TASK-0092)', async () => {
    await open(BUTTON_COMIC_PANELS);
    mockDevice.saveFails = true;
    mockDevice.calls = [];
    await open(BUTTON_COMIC_PANELS);
    const calls = mockDevice.calls;
    expect(calls.slice(0, 2)).toEqual(['readCurrentPage', 'saveNote']);
    expect(calls).not.toContain('saved');
    for (const read of ['readLayers', 'readOwnList', 'readTemplateMap', 'makePagePicture']) {
      expect(calls).toContain(read);
    }
    expect(calls.indexOf('makePagePicture')).toBeGreaterThan(calls.indexOf('readPageElements listed'));
    await tap(A);
    expect(texts()).toContain('1 panel selected');
  });

  it('the page waits for the picture where it did, and a tap made before it gets the answer of a tap made after (TASK-0092)', async () => {
    await open(BUTTON_COMIC_PANELS);
    await tap(A);
    const late = {said: texts().includes('1 panel selected'), shades: shades()};
    expect(late).toEqual({said: true, shades: expect.any(Number)});
    expect(late.shades).toBeGreaterThan(0);
    const picture = gate();
    mockDevice.pictureGate = picture.held;
    mockDevice.calls = [];
    act(() => {
      mockPress!({id: BUTTON_COMIC_PANELS});
    });
    await settle();
    layOut();
    // Every read but the picture has answered; the page is not shown yet, so the tap is kept.
    expect(mockDevice.calls).toContain('readPageElements listed');
    expect(mockDevice.calls).not.toContain('picture made');
    expect(texts()).toContain(READING_PAGE_MESSAGE);
    touch(A, 100);
    await settle();
    expect(shades()).toBe(0);
    await picture.release();
    await finishPicture();
    await searchDone();
    expect({said: texts().includes('1 panel selected'), shades: shades()}).toEqual(late);
  });

  describe('Panels under the picture and the saved templates (TASK-0120, TASK-0122)', () => {
    beforeEach(() => {
      mockDevice.templateFiles = [];
      mockDevice.saved = [];
      mockDevice.added = [];
      mockDevice.templates = [];
    });

    it('shows which of the two is chosen without opening anything, and a tap says what Draw will do', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(chosenPanels()).toEqual(['Layer']);
      await press('Template');
      expect(chosenPanels()).toEqual(['Template']);
      // Draw would add a page, so the warning stands in place of the sentence about the choice (TASK-0133).
      await nothingDue();
      expect(bandTexts()).toEqual(['!', TEMPLATE_PAGE_REPLACED_WARNING]);
      await press('Layer');
      expect(chosenPanels()).toEqual(['Layer']);
      // Once the page has looked, Draw has borders to lay here, and that line says what Draw will do (TASK-0130). The wait
      // makes sure it has looked: without it the sentence or this line showed, by how busy the Mac was.
      await nothingDue();
      expect(bandTexts().join(' ')).toContain('Draw puts every border of this page on Panels.');
      expect(byTestId('template-warnings')).toHaveLength(0);
      await openSetUp();
      expect(byLabel('Draw as')).toBeUndefined();
      expect(byTestId('template-rows')).toHaveLength(0);
      await back();
    });

    it.each(['Layer', 'Template'])('with "%s", saves the page with its planned lines as a template; the plan stays and nothing is drawn', async panels => {
      await open(BUTTON_COMIC_PANELS);
      await press(panels);
      await tap(A);
      await tap(B);
      await press('Merge');
      const planned = byTestId('planned-black').length;
      await press('Templates');
      await press('New');
      await press('Save');
      const save = mockDevice.saved[mockDevice.saved.length - 1];
      expect(save).toMatchObject({name: 'Template 1', preview: false, ticks: {template: true, panels: true, layers: []}});
      expect(save.changes.length).toBeGreaterThan(0);
      expect(texts()).toContain('"Template 1"');
      await back();
      expect(byTestId('planned-black')).toHaveLength(planned);
      expect(mockDevice.draws).toHaveLength(0);
      expect(mockDevice.templates).toEqual([]);
      // Put the choice back: it is remembered from one test to the next.
      await press('Layer');
      expect(off('Undo')).toBe(false);
    });

    it('adds a page from a saved template after the open one; the plan stays and the bar says Close', async () => {
      mockDevice.templateFiles = ['Strip'];
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await tap(B);
      await press('Merge');
      const planned = byTestId('planned-black').length;
      await press('Templates');
      await press('Strip');
      expect(mockDevice.added).toEqual([{page: mockDevice.pageIndex + 1, template: '/storage/emulated/0/MyStyle/Comic Panels/Strip.png'}]);
      await back();
      expect(byTestId('planned-black')).toHaveLength(planned);
      expect(byLabel('Close')).toBeDefined();
      expect(byLabel('Cancel')).toBeUndefined();
    });
  });

  it('the "Update this page" read waits until the page is usable and reads only the page now open (TASK-0092)', async () => {
    await open(BUTTON_COMIC_PANELS);
    await setDrawAs('Template');
    await settle();
    expect(mockDevice.calls).toContain('readTemplateFacts 0');
    // The next opening starts on "Template" too.
    (globalThis as {testStore?: Store}).testStore!.changed('drawAs');
    mockDevice.pageIndex = 1;
    const template = gate();
    mockDevice.templateGate = template.held;
    mockDevice.calls = [];
    pressButtonAsTheDevice(BUTTON_COMIC_PANELS);
    await settle();
    await finishPicture();
    // The picture is shown and the template is still being read: no read for "Update this page" yet, and none for page 0.
    expect(mockDevice.calls).toContain('picture made');
    expect(mockDevice.calls.filter(c => c.startsWith('readTemplateFacts'))).toEqual([]);
    await template.release();
    await settle();
    expect(mockDevice.calls.filter(c => c.startsWith('readTemplateFacts'))).toEqual(['readTemplateFacts 1']);
    await setDrawAs('Layer');
    (globalThis as {testStore?: Store}).testStore!.changed('drawAs');
  });

  it('shows the tapped piece of a line at once and the pieces in line with it a frame later, when the panels are not measured yet (TASK-0147)', async () => {
    const own = 'cp1|aaaaaa|p1';
    // Two columns in two rows, so one upright gap runs through both rows.
    mockDevice.elements = [...box(0, 2, 200, 200, 776, 1000, own), ...box(10, 2, 824, 200, 1400, 1000, own), ...box(20, 2, 200, 1048, 776, 1800, own), ...box(30, 2, 824, 1048, 1400, 1800, own)];
    mockDevice.pageIndex = 77;
    await open(BUTTON_COMIC_PANELS);
    // The opening is over, with the rerender at the end of its measuring, before the stand-in answers.
    await nothingDue();
    const known = jest.spyOn(Requests, 'wholeLineKnown').mockReturnValueOnce(false);
    const frames = holdFrames();
    await tap({x: 800, y: 600});
    const pieces = () => tree.root.findByType(LineGrips).props.held.pieces?.length ?? 1;
    expect(pieces()).toBe(1);
    frames.release();
    await nothingDue();
    expect(pieces()).toBe(2);
    known.mockRestore();
  });

  it('shows every piece in the first picture after the lift, with no piece alone for a frame (TASK-0153)', async () => {
    const own = 'cp1|aaaaaa|p1';
    mockDevice.elements = [...box(0, 2, 200, 200, 776, 1000, own), ...box(10, 2, 824, 200, 1400, 1000, own), ...box(20, 2, 200, 1048, 776, 1800, own), ...box(30, 2, 824, 1048, 1400, 1800, own)];
    mockDevice.pageIndex = 77;
    await open(BUTTON_COMIC_PANELS);
    await tap({x: 800, y: 600});
    await nothingDue();
    const grips = () => tree.root.findByType(LineGrips).props;
    expect(grips().held.pieces).toHaveLength(2);
    const known = jest.spyOn(Requests, 'wholeLineKnown');
    await act(async () => {
      grips().onMoved('middle', {x: 860, y: grips().held.ends[0].y + 200});
    });
    await settle();
    await nothingDue();
    expect(Math.abs(grips().held.ends[0].x - 860)).toBeLessThan(30);
    expect(grips().held.pieces).toHaveLength(2);
    expect(known.mock.results.length).toBeGreaterThan(0);
    expect(known.mock.results.map(r => r.value)).not.toContain(false);
    known.mockRestore();
  });
});

describe('the planned lines over a picture', () => {
  it('draw a slanted line as a thin view turned to its slant, not as the box round it; a level line stays a plain box', () => {
    const planned = (a: Point, b: Point) => ({a, b, white: false, widthPx: 6, units: 576, penColor: 0});
    let view!: TestRenderer.ReactTestRenderer;
    act(() => {
      view = TestRenderer.create(<PlannedLinesView lines={[planned({x: 100, y: 100}, {x: 400, y: 500}), planned({x: 100, y: 700}, {x: 500, y: 700})]} scale={0.5} />);
    });
    const [slanted, level] = view.root.findAll(n => n.props.testID === 'planned-black' && typeof n.type === 'string').map(n => Object.assign({}, ...[n.props.style].flat()));
    // 500 px long plus the 6 px width, 6 px high, at half scale; centred on the line's middle (250, 300); turned by 53.13°.
    expect(slanted.width).toBeCloseTo(253, 5);
    expect(slanted.height).toBeCloseTo(3, 5);
    expect(slanted.left + slanted.width / 2).toBeCloseTo(125, 5);
    expect(slanted.top + slanted.height / 2).toBeCloseTo(150, 5);
    expect(parseFloat(slanted.transform[0].rotate)).toBeCloseTo((Math.atan2(400, 300) * 180) / Math.PI, 3);
    expect(level).toEqual(expect.objectContaining({left: 48.5, top: 348.5, width: 203, height: 3}));
    expect(level.transform).toBeUndefined();
    act(() => view.unmount());
  });

});

describe('the code', () => {
  const fs = jest.requireActual('fs');
  const read = (p: string) => fs.readFileSync(require.resolve(p), 'utf8') as string;

  it('App.tsx answers every tap with the selection rules, and the old device routes are gone', () => {
    const app = read('../App.tsx');
    for (const gone of ['ownAt', 'ownPanels']) {
      expect(app).not.toContain(gone);
    }
    const device = read('../src/supernote.ts');
    for (const gone of ['drawPanels', 'splitPanelOnPage', 'readNewLines']) {
      expect(device).not.toContain(gone);
    }
    expect(read('../src/plan.ts')).not.toContain('Old panels');
  });
});

