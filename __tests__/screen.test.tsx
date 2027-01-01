/** Drives the real working page, Page set-up, the layouts, the Panel layers and the Clear page with a stand-in for the device: no Supernote is needed. */

import {inParts} from '../testing/inParts';
import {fieldNamed, fieldValue, openField} from '../testing/fields';
import React from 'react';
import {DeviceEventEmitter, Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {untilDue, watchTimers} from '../testing/untilDue';
import type {PlannedChange} from '../src/edits';
import {BAND_HEIGHT, BAR_HEIGHT, bandHeight as bandOfLines} from '../src/Look';
import type {Point, Rect} from '../src/geometry';
import {readShapeBlock, shapeBlockText, shapeMarkSettings} from '../src/shapeMark';
import {toDrawPanels} from '../src/outlineDraw';
import {emptyPlan} from '../src/outlinePlan';
import type {OutlinePage} from '../src/outlineShape';
import {sameMargins} from '../src/layouts';
import {panelsBlockText, readPanelsBlock} from '../src/savedPanels';
import {border, box as outlineBox} from '../testing/outlinePanels';
import type {KeptShape} from '../src/edits';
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
  /** True when the template read gives the ink of those rectangles too. */
  templateInked: false,
  /** The picture of the drawing only, null when it cannot be made, and what it was asked with. */
  drawing: null as string | null,
  drawingAsked: [] as {from: string; background: boolean; erased: number}[],
  /** The questions the Supernote's dialog was asked, and what it answers: true for the word at the right. */
  asked: [] as {text: string; drawsBefore: number}[],
  answer: false,
  linesFail: false,
  pageFail: false,
  /** The page of the note that is open, from 0. */
  pageIndex: 0,
  /** Its size in page pixels. */
  pageSize: {width: 1920, height: 2560},
  /** The Page choice of each template run. */
  templates: [] as string[],
  /** The background of the picture in each template run. */
  backgrounds: [] as (string | undefined)[],
  shapes: [] as (string | undefined)[],
  pictureText: null as string | null,
  panelsText: null as string | null,
  panelBlocks: [] as (string | undefined)[],
  /** The user's border lines the last Draw with "Template" named (TASK-0130). */
  borders: [] as unknown[],
  /** What the read for "Update this page" answers; null as when the read fails, so it stays offered. */
  templateFacts: null as {items: {type: number; numInPage: number; layerNum: number; pointCount?: number; contourCount?: number}[]; noteRefusal: string | null} | null,
  /** The number of the old page that "Update this page" kept, as the run reports it (TASK-0112). */
  oldPageNumber: null as number | null,
  /** What a template run ends in, when not 'done'. */
  templateOutcome: undefined as string | undefined,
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
  saved: [] as {name: string; ticks: unknown; changes: unknown[]; preview: boolean; laid: number}[],
  added: [] as {page: number; template: string}[],
};

/** The backup of a note there is, and the backups the row "Backup" was asked to copy (TASK-0195). */
const mockBackup = {there: null as {note: string; date: string; size: number} | null, copied: [] as string[]};
/** A note name too long for its row, which is cut with an ellipsis (TASK-0212). */
const LONG_NOTE_NAME = 'A note with a rather long name, chapter 12';
beforeEach(() => {
  mockBackup.there = null;
});
jest.mock('../src/supernote-drawing', () => ({
  makeDrawingPicture: async (_page: unknown, from: string, background: boolean, erase: unknown[]) => {
    mockDevice.drawingAsked.push({from, background, erased: erase.length});
    return mockDevice.drawing;
  },
}));

jest.mock('../src/supernote-backup', () => ({
  readBackup: async () => mockBackup.there,
  putBackupBack: async (b: {note: string}) => {
    mockBackup.copied.push(b.note);
    return 'The backup is now the note "Comic backup".';
  },
}));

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
    askUnfinished: async (text: string) => {
      mockDevice.asked.push({text, drawsBefore: mockDevice.draws.length});
      return mockDevice.answer;
    },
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
          return {filePath: '/a.note', page: mockDevice.pageIndex, size: mockDevice.pageSize};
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
          const onEdge = (r: Rect, x: number, y: number) => x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 3 && y <= r.bottom + 3 && (x <= r.left + 3 || x >= r.right - 3 || y <= r.top + 3 || y >= r.bottom - 3);
          const pixels = mockDevice.templateInked ? {ink: (x: number, y: number) => mockDevice.templateRects.some(r => onEdge(r, x, y))} : null;
          return {map: strokes.length > 0 ? applyPageStrokes(emptyGrid(page.size), strokes).walls : emptyGrid(page.size), pixels, note: null, timings: null};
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
    readBackgroundText: async () => [mockDevice.pictureText, mockDevice.panelsText],
    readTemplateFacts: async (page: {page: number}) => {
      mockDevice.calls.push('readTemplateFacts ' + page.page);
      return deviceCall('readTemplateFacts', async () => mockDevice.templateFacts, () => null);
    },
    makePageTemplate: async (_page: unknown, choices: {name: string; page: string}, _layers: unknown, background?: string, opts?: {borders?: unknown[]; shapes?: {text: string}; panels?: {text: string}}) => {
      mockDevice.templates.push(choices.page);
      mockDevice.shapes.push(opts?.shapes?.text);
      mockDevice.panelBlocks.push(opts?.panels?.text);
      mockDevice.borders = opts?.borders ?? [];
      mockDevice.backgrounds.push(background);
      return {outcome: mockDevice.templateOutcome ?? 'done', name: choices.name, saved: true, page: choices.page, pageNumber: null, oldPageNumber: mockDevice.oldPageNumber, failedStep: null};
    },
    makeSavedTemplate: async (_page: unknown, o: {name: string; ticks: unknown; changes: unknown[]; preview: boolean}) => {
      mockDevice.saved.push({name: o.name, ticks: o.ticks, changes: o.changes, preview: o.preview, laid: (o as {anew?: {lines: unknown[]}}).anew?.lines.length ?? 0});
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
import {BUTTON_COMIC_PANELS, BUTTON_PANEL} from '../src/buttons';
import {GRID_MAX, LANDSCAPE_LAYOUTS, UPRIGHT_LAYOUTS} from '../src/layouts';
import {MORE_BELOW_HEIGHT} from '../src/geometry';
import {LAYER_ON_TOP_SENTENCE, LAYER_STAYS_SENTENCE} from '../src/drawWhite';
import {CANNOT_UNDO_MESSAGE, LINES_ONLY_MESSAGE, NOTE_REFUSAL_ROW, BAND_NOTE_REFUSAL, TEMPLATE_PAGE_REPLACED_WARNING, TEMPLATE_PAGE_REPLACED, OLD_BACKGROUND_OUT_MESSAGE, HIDDEN_BACKGROUND_LINE, thinBorderLine, unfinishedRunText, REPLACE_TEMPLATE_QUESTION, TEMPLATE_NOT_REPLACED_TEXT} from '../src/template';
import {StatusBand} from '../src/Look';
import {NEW_TILE} from '../src/plan';
import {TOOL_GROUPS, TOOL_NAMES} from '../src/ToolBar';
import {TOOLS_HEIGHT} from '../src/Tools';
import {MIN_PANEL_PX} from '../src/edits';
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
} from '../src/plan';
import {MainPagePicture} from '../src/MainPagePicture';
import {CHOICE_HEIGHT, DropDown, listPlace} from '../src/DropDown';
import {PANELS_TICK} from '../src/plan';
import type {LineAsk} from '../src/requests';
import {closeScreen, setProgressListener} from '../src/supernote';
import * as outlineAsk from '../src/outlineAsk';
import * as outlinePlan from '../src/outlinePlan';
import * as outlineHeld from '../src/outlineHeld';
import * as outlineSettings from '../src/outlineSettings';
import * as fastWalls from '../src/fastWalls';
import * as pixels from '../src/pixels';
import {LineGrips, PEN_PAINT_MS, penPaints} from '../src/LineGrips';

/** These tests take long, so they run in 4 files at the same time: this one and those that end on a number (TASK-0115). */
const it = inParts(4);

const line = (ref: number, layerNum: number, a: Point, b: Point, userData = ''): ReadElement => {
  const points = [a, b];
  return {
    ref,
    el: {type: 700, numInPage: ref, layerNum, userData, geometry: {type: 'straightLine', points, penColor: 0, ...(userData ? {penWidth: 768} : {})}} as ReadElement['el'],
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

/** A line of this plugin as Draw gets it with "Layer": every side of every panel, and the old lines it takes the place of. */
type Laid = {a: Point; b: Point; white?: boolean; units: number; penColor: number};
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
/** `listed` is true for what lies in a list that scrolls. */
type Named = {name: string; at: Place; listed?: boolean};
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
    return num(s.width) !== undefined ? Math.max(num(s.width)!, pad) : Math.min(num(s.maxWidth) ?? Infinity, Math.max(num(s.minWidth) ?? 0, inside + pad));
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
      const lines = Math.min(num(n.props.numberOfLines) ?? 99, Math.max(1, Math.ceil(lettersOf(n) / Math.max(1, room) - 1e-9)));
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
  let listed = false;
  const nameOf = (n: HostNode) => (n.props.testID === 'side-row' ? textOf(kids(n)[0]) : n.props.testID === 'main-gaps' ? 'gaps' : n.props.testID === 'main-picture' || n.props.testID === 'page-outline' ? 'picture' : (n.props.testID as string | undefined));
  const put = (n: HostNode, at: Place) => {
    const s = styleOf(n);
    const name = nameOf(n);
    if (name !== undefined && !places[name]) {
      places[name] = at;
    }
    if (name !== undefined) {
      ids.push({name, at, listed});
    }
    // A text field is plain text until it is tapped, and counts as its text box, which is in its place (TASK-0213).
    const field = n.type.includes('TextInput') || (n.type === 'Text' && n.props.accessibilityRole === 'button' && n.props.accessibilityValue !== undefined);
    if (n.type === 'Text' && !field) {
      texts.push({name: textOf(n), at, listed});
    }
    if (typeof n.props.onClick === 'function' && n.type !== 'Text') {
      taps.push({name: (n.props.accessibilityLabel as string | undefined) ?? textOf(n), at, listed});
    }
    if (field) {
      taps.push({name: n.props.accessibilityLabel as string, at, listed});
      return;
    }
    if (n.type === 'RCTScrollView') {
      ids.push({name: 'scroll', at});
      const outer = listed;
      listed = true;
      kids(n).forEach(k => put(k, {...at, height: ownHeight(k, at.width)}));
      listed = outer;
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
      // Too low a column takes height from the views that give it up, as Yoga does: what is in them then lies past them.
      const shrink = styles.reduce((a, k, i) => a + (num(k.flexShrink) ?? 0) * heights[i], 0);
      if (inner.height < used && shrink > 0) {
        heights = heights.map((h, i) => Math.max(0, h - ((used - inner.height) * (num(styles[i].flexShrink) ?? 0) * h) / shrink));
      }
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
    await nothingDue();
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
  const replaced = (i = 0) => (mockDevice.draws[i].opts as unknown as {replace: {lines: Laid[]; old: {ref: number; a: Point; b: Point}[]}}).replace;
  /** The elements on the page that Draw takes away, by their numbers. */
  const takenRefs = (i = 0) => replaced(i).old.map(l => mockDevice.elements[l.ref].ref).sort((x, y) => x - y);
  /** The lines Draw lays whose middle lies in this box. */
  const laidIn = (left: number, top: number, right: number, bottom: number, i = 0) =>
    replaced(i).lines.filter(l => !l.white && (l.a.x + l.b.x) / 2 >= left - 20 && (l.a.x + l.b.x) / 2 <= right + 20 && (l.a.y + l.b.y) / 2 >= top - 20 && (l.a.y + l.b.y) / 2 <= bottom + 20);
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
    await nothingDue();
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
    await press('Panel layers');
    await press(name);
    await back();
  };
  /** The number field of a margin or a gap (TASK-0162), and what it shows. */
  const numberField = (name: string) => fieldNamed(tree.root, name);
  const numberOf = (name: string) => fieldValue(tree.root, name);
  /** Types a number into a margin or gap field and taps "done". */
  const typeNumber = async (name: string, value: string) => {
    const typing = openField(tree.root, name);
    act(() => typing.props.onChangeText(value.replace(' px', '')));
    await act(async () => {
      typing.props.onSubmitEditing();
    });
    await settle();
  };
  const setMargin = async (name: string, value: string) => {
    await openSetUp();
    await typeNumber(name, value);
    await back();
  };
  /** The names of the ticked rows, with the list of Panel layers open. */
  const tickedNames = () => {
    const names = tree.root
      .findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow')
      .filter(row => row.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'TickBox')[0]?.props.ticked)
      .map(row => row.props.name as string);
    // As the plugin names them: the template first.
    return names.sort((a, b) => Number(b === 'Background Layer') - Number(a === 'Background Layer')).join(', ') || 'None';
  };
  /** The ticked layers, as the list behind the row "Panel layers" shows them. */
  const panelLayersShown = async () => {
    await press('Panel layers');
    const shown = tickedNames();
    await back();
    return shown;
  };
  /** What the row "Panel layers" of the working page says. */
  const layersRowValue = () => byLabel('Panel layers')!.findAllByType(Text).map(t => [t.props.children].flat().join('')).slice(2, -1).join('');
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
      shapes: [],
      pictureText: null,
      panelsText: null,
      panelBlocks: [],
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
    expect(shadeViews().map(boxOf)).toEqual([expect.objectContaining({left: 60, top: 60, width: 840, height: 1160})]);
    expect(texts()).toContain('1 panel selected');
    await tap(A);
    expect(shades()).toBe(0);
    await tap(A);
    // The picture is half the page's size: the margins are 120 px, and the box runs from 200, 200 to 800, 1000.
    expect(shadeViews().map(boxOf)).toEqual([expect.objectContaining({left: 60, top: 60, width: 840, height: 1160})]);
    await toggleLayer('Main Layer');
    expect(await panelLayersShown()).toBe('Background Layer, Main Layer');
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
    const white = (mockDevice.draws[0].opts as {white?: {lay: boolean; panels: {widths: number[]}[]}}).white!;
    expect([white.lay, white.panels.length, white.panels.flatMap(p => p.widths).filter(w => w > 0).length]).toEqual([true, 4, 16]);
  });

  it('"Layer" on a template with panels asks before anything is written, and only "Replace" changes the background (TASK-0200)', async () => {
    mockDevice.pageIndex = 43;
    mockDevice.templateRects = FOUR_ROWS;
    mockDevice.elements = [];
    mockDevice.templateInked = true;
    const layerDraw = async () => {
      mockDevice.asked = [];
      mockDevice.draws = [];
      mockDevice.templates = [];
      mockDevice.backgrounds = [];
      await openAsIs(BUTTON_COMIC_PANELS);
      if (!(await panelLayersShown()).includes('Background Layer')) {
        await toggleLayer('Background Layer');
      }
      await searchDone();
      await press('Draw');
      await drawClosed();
    };
    mockDevice.answer = false;
    await layerDraw();
    expect(mockDevice.asked).toEqual([{text: REPLACE_TEMPLATE_QUESTION, drawsBefore: 0}]);
    expect([mockDevice.draws.length, mockDevice.templates]).toEqual([1, []]);
    const kept = mockDevice.draws[0];
    mockDevice.answer = true;
    await layerDraw();
    expect([mockDevice.templates, mockDevice.backgrounds]).toEqual([['update'], ['white']]);
    expect(mockDevice.draws[0].changes).toEqual(kept.changes);
    expect((mockDevice.draws[0].opts as {replace?: unknown}).replace).toEqual((kept.opts as {replace?: unknown}).replace);
    mockDevice.templateOutcome = 'refused';
    await layerDraw();
    expect(mockDevice.asked.map(q => q.text)).toEqual([REPLACE_TEMPLATE_QUESTION, TEMPLATE_NOT_REPLACED_TEXT]);
    // The panels were on the layer before the background was tried.
    expect(mockDevice.asked[1].drawsBefore).toBe(1);
    mockDevice.templateOutcome = undefined;
    // A template with no ink under the panels' sides asks nothing.
    mockDevice.templateInked = false;
    await layerDraw();
    expect([mockDevice.asked, mockDevice.templates]).toEqual([[], []]);
    // Nor does a note whose background cannot be changed, or a hidden Background Layer.
    mockDevice.templateInked = true;
    mockDevice.templateFacts = {items: [], noteRefusal: 'no way to the background'};
    await layerDraw();
    expect(mockDevice.asked).toEqual([]);
    // The Draw after "Keep" made the same call as this one, which asked nothing.
    expect([mockDevice.draws[0].changes, (mockDevice.draws[0].opts as {replace?: unknown}).replace]).toEqual([kept.changes, (kept.opts as {replace?: unknown}).replace]);
    mockDevice.templateFacts = null;
    mockDevice.layers = LAYERS.map(l => (l.layerId === -1 ? {...l, isVisible: false} : l));
    await layerDraw();
    expect(mockDevice.asked).toEqual([]);
    mockDevice.layers = LAYERS;
    mockDevice.templateInked = false;
    mockDevice.answer = false;
  });

  it('shows the picture of the drawing only, with every border of the panels over it, once it is made (TASK-0199)', async () => {
    mockDevice.pageIndex = 44;
    mockDevice.templateRects = FOUR_ROWS;
    mockDevice.elements = [];
    mockDevice.drawing = 'file:///drawing.png';
    mockDevice.drawingAsked = [];
    await openAsIs(BUTTON_COMIC_PANELS);
    if (!(await panelLayersShown()).includes('Background Layer')) {
      await toggleLayer('Background Layer');
    }
    await searchDone();
    await nothingDue();
    const sources = () => tree.root.findAll(n => typeof n.type === 'string' && n.props.source?.uri !== undefined).map(n => n.props.source.uri);
    const lines = () => tree.root.findAll(n => typeof n.type === 'string' && n.props.testID === 'panel-line');
    expect(sources()).toContain('file:///drawing.png');
    expect(mockDevice.drawingAsked[mockDevice.drawingAsked.length - 1]).toEqual({from: 'file:///page.png', background: true, erased: 0});
    // Four rows of four sides.
    expect(lines()).toHaveLength(16);
    mockDevice.drawing = null;
  });

  it('with "Template" the picture leaves a background that is not ticked out, with "Layer" it stays, and a change shows at once (TASK-0210)', async () => {
    mockDevice.pageIndex = 81;
    mockDevice.templateRects = FOUR_ROWS;
    mockDevice.elements = box(40, 2, 200, 1200, 800, 2000, 'cp1|aaaaaa|p1');
    mockDevice.drawing = 'file:///drawing.png';
    await openAsIs(BUTTON_COMIC_PANELS);
    if ((await panelLayersShown()).includes('Background Layer')) {
      await toggleLayer('Background Layer');
    }
    await searchDone();
    await press('Layer');
    await nothingDue();
    mockDevice.drawingAsked = [];
    const sources = () => tree.root.findAll(n => typeof n.type === 'string' && n.props.source?.uri !== undefined).map(n => n.props.source.uri);
    expect(sources()).not.toContain('file:///drawing.png');
    await press('Template');
    await nothingDue();
    expect(mockDevice.drawingAsked).toEqual([{from: 'file:///page.png', background: true, erased: 4}]);
    expect(sources()).toContain('file:///drawing.png');
    await press('Layer');
    expect(sources()).not.toContain('file:///drawing.png');
    expect(sources()).toContain('file:///page.png');
    await press('Template');
    expect(sources()).toContain('file:///drawing.png');
    mockDevice.drawing = null;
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
    // Nothing is drawn on the page: the picture holds the user's lines (TASK-0197).
    expect(mockDevice.draws).toEqual([]);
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
    const ADDS = noUndoWarning('clears') + ' Panels replace the background.';
    const drawn = () => mockDevice.draws.map(d => ((d.opts as {clears?: unknown[]}).clears?.length ? ['clear'] : []));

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
    const order = ['Cancel', 'Draw', 'No panel selected. ' + PUTS_EVERY_BORDER, 'Width', 'Colour', 'Gaps', 'Horizontal', 'Vertical', 'Line', 'Selected', 'Draw panels in', 'Draw on layer', 'Panel layers', 'Templates', 'Backup', 'Page set-up'].map(at);
    expect(order.every(i => i >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    // Each row has a sentence under its name and then what is chosen (TASK-0149); the toolbar shows no words (TASK-0098).
    expect([list[at('Draw on layer') + 1], list[at('Draw on layer') + 2]]).toEqual([LAYER_ON_TOP_SENTENCE, 'Panels']);
    expect([list[at('Page set-up') + 1], list[at('Page set-up') + 2]]).toEqual(['Margins and the values for new pages.', 'Margins 120 px']);
    for (const gone of ['Vertical line', 'Horizontal line', 'Grid', 'Start again', 'Snap', 'Merge', 'Undo', 'Action', 'Next', 'Old panels', 'Pick a panel', 'Draw panels', 'Margins', 'Draw as', 'Split', 'Edit']) {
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
    // The gaps are no rows of this kind: their name stands on a line of its own (TASK-0208).
    expect(rowNames).toEqual([undefined, 'Width', 'Colour', 'Line']);
    // No line under the numbers and none above the first row under the picture (TASK-0149).
    const sideRows = byTestId('settings-column')[0].findAll(n => n.props.testID === 'side-row' && typeof n.type === 'string');
    expect(sideRows.map(r => boxOf(r).borderBottomWidth ?? 0)).toEqual([1, 1, 0, 0]);
    expect(byTestId('under-rows')[0].findAllByType(Pressable).map(p => boxOf(p).borderTopWidth)).not.toContain(1);
    expect(byTestId('picture-column')[0].findAll(n => n.props.testID === 'side-row')).toHaveLength(0);
    // Under the picture and the column: the rows, and no button of the toolbar (TASK-0098, TASK-0212).
    expect(byTestId('under-rows')[0].findAllByType(Pressable).map(p => p.props.accessibilityLabel)).toEqual(['Layer', 'Template', 'Draw on layer', 'Panel layers', 'Templates', 'Backup', 'Page set-up']);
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

  it('the Panel layers row opens the page of ticks; a tick changes, and ‹ comes back to the working page (TASK-0035, TASK-0212)', async () => {
    await open(BUTTON_COMIC_PANELS);
    expect(layersRowValue()).toBe('3 layers');
    await press('Panel layers');
    expect(textList()).not.toContain('Top margin');
    const ticked = () => tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow' && n.props.name === 'Sketch')[0].findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'TickBox')[0].props.ticked;
    expect(ticked()).toBe(false);
    await press('Sketch');
    expect(ticked()).toBe(true);
    await press('Sketch');
    expect(ticked()).toBe(false);
    await back();
    expect(textList()).toContain('Width');
    expect(byTestId('picture-column')).toHaveLength(1);
    expect(layersRowValue()).toBe('3 layers');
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
    const spies = () =>
      [
        ...(['selectAll', 'waysShown', 'toggleAt'] as const).map(name => [name, jest.spyOn(outlineAsk, name)] as const),
        ...(['canMerge', 'settingsShown'] as const).map(name => [name, jest.spyOn(outlineSettings, name)] as const),
      ];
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
      expect(counts(list)).toEqual({selectAll: 1, waysShown: 1, canMerge: 1, settingsShown: 1, toggleAt: 0});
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
      expect(shadeViews().map(boxOf)).toEqual([expect.objectContaining({left: 60, top: 60, width: 840, height: 1160})]);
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

  it('every page shows its edge and dotted lines at the margins (TASK-0204); a tap inside selects it; a margin moves it (TASK-0027, TASK-0033)', async () => {
    const frameOf = (id: string) => {
      const views = byTestId(id);
      return views.length === 1 ? (Object.assign({}, ...[views[0].props.style].flat()) as Record<string, number | string>) : null;
    };
    // A page with panels: the frame at the page's edge, and the margin lines (TASK-0204).
    const margins = () => ['top', 'left', 'bottom', 'right'].map(side => frameOf('margin-' + side));
    await open(BUTTON_COMIC_PANELS);
    expect(frameOf('page-outline')).toMatchObject({borderWidth: 1, borderColor: '#000000', left: 0, top: 0});
    expect(margins().every(v => !!v)).toBe(true);
    await drawClosed();
    act(() => tree.unmount());
    act(() => {
      tree = TestRenderer.create(<App />);
    });
    mockDevice.elements = [];
    await open(BUTTON_COMIC_PANELS);
    const outline = frameOf('page-outline');
    // The frame and the lines lie on the picture, in the picture column (TASK-0035).
    for (const id of ['page-outline', 'margin-top', 'margin-left', 'margin-bottom', 'margin-right']) {
      expect(byTestId('picture-column')[0].findAll(n => n.props.testID === id && typeof n.type === 'string')).toHaveLength(1);
    }
    expect(outline).toMatchObject({borderWidth: 1, borderColor: '#000000', left: 0, top: 0});
    // The page is 1920 x 2560: each line lies 120 px inside its edge, at the picture's scale, from one page side to the other.
    const scale = (outline!.width as number) / 1920;
    expect(outline!.height as number).toBeCloseTo(2560 * scale);
    const middles = () => {
      const [top, left, bottom, right] = margins() as Record<string, number>[];
      return [(top.top + top.height / 2) / scale, (left.left + left.width / 2) / scale, (bottom.top + bottom.height / 2) / scale, (right.left + right.width / 2) / scale];
    };
    const near = (values: number[]) => values.map(v => expect.closeTo(v, -1));
    expect(middles()).toEqual(near([120, 120, 2440, 1800]));
    expect([(margins()[0] as Record<string, number>).width, (margins()[1] as Record<string, number>).height].map(v => v / scale)).toEqual([1920, 2560].map(v => expect.closeTo(v)));
    // The page inside the margins opens selected and shaded; a tap inside unselects it, and the next one selects it again.
    expect(texts()).toContain('1 panel selected');
    expect(shades()).toBeGreaterThan(0);
    await tap({x: 960, y: 1280});
    expect(texts()).toContain('No panel selected');
    expect(shades()).toBe(0);
    // A changed margin moves its line at once.
    await setMargin('Left margin', '300 px');
    expect(middles()[1]).toBeCloseTo(300, -1);
    await setMargin('Left margin', '120 px');
    expect(middles()[1]).toBeCloseTo(120, -1);
    // Once a split of the empty page is planned, the planned lines show over the margin lines.
    await tap({x: 960, y: 1280});
    await setGrid(2, 1);
    expect(byTestId('planned-black').length).toBeGreaterThan(0);
    expect(margins().every(v => !!v)).toBe(true);
    expect(byTestId('page-outline')).toHaveLength(1);
    // Draw puts no dashed line or outline on the note: only the planned split.
    await press('Draw');
    expect(mockDevice.draws).toHaveLength(1);
    // The two panels of the split, and no more: each with its four sides, as drawn lines.
    expect(replaced().lines.filter(l => !l.white)).toHaveLength(8);
    expect(replaced().old).toEqual([]);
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
      await press('Panel layers');
      const row = tree.root.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'SettingRow' && n.props.name === 'Sketch')[0];
      const on = row.findAll(n => typeof n.type === 'function' && (n.type as {name?: string}).name === 'TickBox')[0].props.ticked as boolean;
      await back();
      return on;
    };
    await open(BUTTON_COMIC_PANELS);
    expect(await withSketch()).toBe(true);
    await toggleLayer('Sketch');
    expect(await withSketch()).toBe(false);
    await tap(C);
    expect(await withSketch()).toBe(false);
    await open(BUTTON_COMIC_PANELS);
    expect(await withSketch()).toBe(true);
    // Leave the remembered ticks as the other tests expect them.
    await toggleLayer('Sketch');
    expect(await panelLayersShown()).toBe('Background Layer, Panels, Main Layer');
  });

  describe('the panels kept in the background picture (TASK-0216)', () => {
    const SIZE = {width: 1920, height: 2560};
    const RECTS: Rect[] = [{left: 120, top: 120, right: 1800, bottom: 1256}, {left: 120, top: 1304, right: 1800, bottom: 2440}];
    const draw = toDrawPanels(emptyPlan({size: SIZE, margin: sameMargins(120), panels: RECTS.map((r, i) => outlineBox('p' + i, r.left, r.top, r.right, r.bottom, border(6))), loose: []} as OutlinePage));
    const TEXT = (panelsBlockText(draw) as {text: string}).text;
    const logged = () => jest.mocked(console.log).mock.calls.map(c => String(c[0])).filter(l => l.startsWith('CPTIME open: panels'));
    const FROM_PICTURE = /^CPTIME open: panels from the background picture, 2 panels, \d+ ms$/;
    const readBecause = (why: string) => 'CPTIME open: panels read from the page, because ' + why;

    beforeEach(() => {
      jest.mocked(console.log).mockClear();
      mockDevice.elements = [];
      mockDevice.templateRects = RECTS;
      mockDevice.panelsText = TEXT;
    });

    const opened = async () => {
      await open(BUTTON_COMIC_PANELS);
      jest.mocked(console.log).mockClear();
      mockDevice.calls.length = 0;
      await open(BUTTON_COMIC_PANELS);
    };

    it('are the page before the template is read, and Draw waits for it', async () => {
      await open(BUTTON_COMIC_PANELS);
      jest.mocked(console.log).mockClear();
      let answer = () => {};
      mockDevice.templateGate = new Promise<void>(done => {
        answer = done;
      });
      await open(BUTTON_COMIC_PANELS);
      expect(logged()).toEqual([expect.stringMatching(FROM_PICTURE)]);
      await press('Select all');
      expect(texts()).toContain('2 panels selected');
      await press('Merge');
      expect(off('Draw')).toBe(true);
      await act(async () => answer());
      await settle();
      await nothingDue();
      expect(off('Draw')).toBe(false);
      // The template that arrives late reads nothing again.
      expect(jest.mocked(console.log).mock.calls.filter(c => String(c[0]).startsWith('CPTIME page read'))).toEqual([]);
    });

    it('give the same panels as a reading, which a tick and Undo leave as they were', async () => {
      const seen = async () => {
        await press('Select all');
        const out = shadeViews().map(boxOf);
        await press('Deselect all');
        return out;
      };
      // The stand-in's template is read on cells of 4 page pixels, so it lies a few pixels off what the text says.
      const near = (a: ReturnType<typeof boxOf>[], b: ReturnType<typeof boxOf>[]) => {
        expect(a).toHaveLength(2);
        expect(b).toHaveLength(2);
        a.forEach((r, i) => (['left', 'top', 'width', 'height'] as const).forEach(k => expect(Math.abs(Number(r[k]) - Number(b[i][k]))).toBeLessThanOrEqual(4)));
      };
      await opened();
      expect(logged()).toEqual([expect.stringMatching(FROM_PICTURE)]);
      const fromText = await seen();
      await press('Select all');
      await press('Merge');
      await press('Undo');
      await press('Deselect all');
      near(await seen(), fromText);
      // A tick and back: nothing on the page objects, so the panels stay those of the picture, and nothing is read.
      jest.mocked(console.log).mockClear();
      await toggleLayer('Sketch');
      await toggleLayer('Sketch');
      expect(logged()).toEqual([expect.stringMatching(FROM_PICTURE), expect.stringMatching(FROM_PICTURE)]);
      expect(jest.mocked(console.log).mock.calls.filter(c => String(c[0]).startsWith('CPTIME page read'))).toEqual([]);
      expect(await seen()).toEqual(fromText);
      // Without the Background Layer the page is read, and with it again the picture counts.
      await toggleLayer('Background Layer');
      jest.mocked(console.log).mockClear();
      await toggleLayer('Background Layer');
      expect(logged()).toEqual([expect.stringMatching(FROM_PICTURE)]);
      expect(await seen()).toEqual(fromText);
      mockDevice.panelsText = null;
      await open(BUTTON_COMIC_PANELS);
      near(await seen(), fromText);
    });

    it.each<[string, string | null, string]>([
      ['none', null, 'the background picture keeps no panels'],
      ['damaged', TEXT.slice(0, -1) + 'x', 'the panels in the picture are damaged'],
      ['of an unknown version', 'p9' + TEXT.slice(2), 'the panels in the picture are of an unknown version'],
      ['for another page size', (panelsBlockText({...draw, width: 2560}) as {text: string}).text, 'the panels in the picture are for a page of another size'],
    ])('are read from the page when the text is %s', async (_what, text, why) => {
      mockDevice.panelsText = text;
      await opened();
      expect(logged()).toEqual([readBecause(why)]);
      await press('Select all');
      expect(texts()).toContain('2 panels selected');
    });

    it('are read from the page when the Background Layer is hidden', async () => {
      mockDevice.layers = LAYERS.map(l => (l.layerId === -1 ? {...l, isVisible: false} : l));
      await opened();
      expect(logged()).toEqual([readBecause('the Background Layer is hidden')]);
    });

    it('are read from the page when the Background Layer is not ticked', async () => {
      await open(BUTTON_COMIC_PANELS);
      await toggleLayer('Background Layer');
      jest.mocked(console.log).mockClear();
      await open(BUTTON_COMIC_PANELS);
      expect(logged()).toEqual([readBecause('the Background Layer is not ticked')]);
      await toggleLayer('Background Layer');
    });

    it('are read from the page when a ticked layer holds a line of this plugin', async () => {
      mockDevice.elements = box(40, 2, 200, 1400, 800, 2000, 'cp1|aaaaaa|p1');
      await opened();
      expect(logged()).toEqual([readBecause('a ticked layer holds a line of this plugin')]);
    });

    it("are read from the page when a straight line of the user's could split a panel", async () => {
      mockDevice.elements = box(0, 0, 200, 1400, 800, 2000);
      await opened();
      expect(logged()).toEqual([expect.stringMatching(/^CPTIME open: panels read from the page, because (a straight line of yours|a ticked layer holds a line or a white stroke)/)]);
    });

    it('go into the picture with "Template", and not into the white one of "Replace"', async () => {
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await press('Select all');
      await press('Merge');
      await press('Draw');
      await drawClosed();
      const kept = readPanelsBlock(mockDevice.panelBlocks[0] ?? null, SIZE);
      expect('panels' in kept && kept.panels).toHaveLength(1);
    });
  });

  describe('the tools and the settings on the working page (TASK-0065)', () => {
    beforeEach(() => {
      jest.mocked(console.log).mockClear();
    });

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
      expect(seen).toEqual([[3, 10, 2, 0], [2, 6, 2, 0], [1, 0, 0, 0]]);
      expect(texts()).not.toContain('Planned');
      await setGrid(GRID_MAX, 1);
      expect(off('Columns +')).toBe(true);
      // Every border of the new panels that is not an old one of panel A.
      expect(byTestId('planned-black')).toHaveLength(4 * GRID_MAX - 2);
      await setGrid(1, 1);
    });

    it('a Grid on a panel this plugin drew takes its four lines away at 3 and 2 Columns, and nothing at 1', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      const seen: number[][] = [];
      for (const n of [3, 2, 1]) {
        await setGrid(n, 1);
        seen.push([byTestId('planned-black').length, byTestId('planned-white').length]);
      }
      // The new sides in black, and white over each stretch of the old lines that is no border any more.
      expect(seen).toEqual([[10, 2], [6, 2], [0, 0]]);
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
      // Three columns in the half add two borders' worth of sides, two add one, and one column takes them out again.
      expect(seen).toEqual([first[0] + 8, first[0] + 4, first[0]]);
      expect(texts()).toContain('Planned: 1 split');
      await setGrid(2, 1);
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
      expect(rows()).toEqual(['Selected', 'Angle']);
      await press('Grid');
      await press('Vertical line');
      expect(rows()).toEqual(['Selected', 'Angle']);
      await press('Grid');
      expect(byLabel('Vertical line')!.props.accessibilityState.selected).toBe(false);
      expect(rows()).toEqual(['Columns', 'Rows']);
      await tap(A);
      await tap({x: 824, y: 600});
      expect(textList()).toContain('Selected');
      expect(byLabel('Columns +')).toBeUndefined();
    });

    it('Layout can always be used; its page shows the layouts, a tap on one draws it, and the page marks it as in use', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(off('Layout')).toBe(false);
      await tap(A);
      expect(off('Layout')).toBe(false);
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(off('Layout')).toBe(false);
      await press('Layout');
      expect(textList()[0]).toBe('Layout');
      const tiles = () => tree.root.findAll(n => n.props.testID === 'layout-frame' && (n.type as unknown) === 'View');
      const ticked = () => tiles().filter(t => t.props.accessibilityState.selected).map(t => t.props.accessibilityLabel);
      expect(tiles().map(t => t.props.accessibilityLabel)).toEqual(UPRIGHT_LAYOUTS.map(l => l.label));
      expect(ticked()).toEqual([]);
      await back();
      expect(texts()).not.toContain('Planned');
      const pick = UPRIGHT_LAYOUTS[UPRIGHT_LAYOUTS.length - 1].label;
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
        expect(textList()).toContain('Selected');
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
        await press('3 rows: 1, 2 and 1 panels');
        layOut();
        await searchDone();
        expect(textList()[0]).toBe('Comic Panels');
        expect(byTestId('planned-black').length).toBeGreaterThan(0);
        expect(texts()).toContain('4 panels selected');
        await press('Layout');
        await press('2 rows: 1 and 2 panels');
        layOut();
        await searchDone();
        expect(texts()).toContain('3 panels selected');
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
          return JSON.stringify(replaced().lines);
        };
        const pickLayout = async () => {
          await press('Layout');
          await press('3 rows: 1, 2 and 1 panels');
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
      expect(texts()).toContain('6 panels selected');
      await setGrid(1, 1);
      expect(texts()).not.toContain('Planned');
      expect(texts()).toContain('2 panels selected');
      await setGrid(2, 1);
      await press('Draw');
      // Both panels are cut in two: eight sides in each.
      expect([laidIn(200, 200, 800, 1000).length, laidIn(848, 200, 1700, 1000).length]).toEqual([8, 8]);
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
      // White over the two sides of the cut, and the two sides of the joined outline drawn anew.
      expect([byTestId('planned-white').length, byTestId('planned-black').length]).toEqual([2, 2]);
      await press('Undo');
      // Undo gave the selection back too, both halves of it (TASK-0058); the right half leaves it.
      expect(texts()).toContain('2 panels selected');
      await tap(rightHalf);
      // Grid is not offered on a slanted panel (TASK-0061). A line down the left half, slanted between its two sides, does the same.
      expect(off('Grid')).toBe(true);
      await press('Vertical line');
      await tap(leftHalf);
      expect(texts()).not.toContain('cannot be split');
      for (const [end, sign] of [['Top end', '−'], ['Bottom end', '+']]) {
        const g = () => tree.root.findAll(n => n.props.accessibilityLabel === end && typeof n.props.onResponderGrant === 'function')[0].props as {onResponderGrant: (e: object) => void; onResponderRelease: (e: object) => void};
        const still = {nativeEvent: {pageX: 300, pageY: 300, locationX: 28, locationY: 28}};
        act(() => g().onResponderGrant(still));
        act(() => g().onResponderRelease(still));
        await settle();
        for (let i = 0; i < 8; i++) {
          await press(end + ' ' + sign);
          await searchDone();
        }
      }
      expect(texts()).toContain('Planned: 1 split');
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      // The three panels of C, four sides each, four of them slanted; the eight old lines of C go.
      const inC = laidIn(200, 1200, 800, 2000);
      expect([inC.length, inC.filter(l => l.a.x !== l.b.x && l.a.y !== l.b.y).length]).toEqual([12, 4]);
      expect(takenRefs().filter(r => r >= 50)).toEqual([50, 51, 52, 53, 54, 55, 56, 57]);
    });

    it('Page set-up shows Top, Left, Bottom and Right; a margin moves the empty page\'s area and is kept', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(textList()).not.toContain('Top margin');
      await openSetUp();
      for (const name of ['This page', 'New pages', 'Top', 'Left', 'Bottom', 'Right']) {
        expect(textList()).toContain(name);
      }
      for (const name of ['Top margin', 'Left margin', 'Bottom margin', 'Right margin']) {
        expect(numberOf(name)).toBe('120 px');
      }
      await back();
      // The empty page opens selected.
      expect(texts()).toContain('1 panel selected');
      const areaTop = () => boxOf(byTestId('margin-top')[0]).top;
      const before = areaTop();
      await openSetUp();
      await typeNumber('Top margin', '300 px');
      expect(numberOf('Top margin')).toBe('300 px');
      await back();
      expect(texts()).toContain('1 panel selected');
      expect(areaTop()).toBeGreaterThan(before);
      await press('Layout');
      await press('3 rows: 1, 2 and 1 panels');
      layOut();
      await searchDone();
      expect(byTestId('planned-black').length).toBeGreaterThan(0);
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      expect(mockDevice.draws[0].opts.margin).toEqual({top: 300, left: 120, bottom: 120, right: 120});
      // The 1-2-1 layout on the empty page: four new panels, so more than one box of lines; the top one starts at 300.
      const split = replaced();
      expect(split.lines.filter(l => !l.white).length).toBeGreaterThan(4);
      // The border lies on the margin; a line is written a pixel short of its middle.
      expect(Math.abs(Math.min(...split.lines.map(l => Math.min(l.a.y, l.b.y))) - 300)).toBeLessThanOrEqual(1);
      // A margin set for this page is not kept: the next empty page has the value for new pages (TASK-0166).
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      await openSetUp();
      expect(numberOf('Top margin')).toBe('120 px');
      await back();
    });

    it('the page shows the two gaps, Horizontal and Vertical, each 12 to 96 px; a changed gap moves the lines of the next Grid, "Horizontal" those of panels on top of each other (TASK-0030, TASK-0208)', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      expect(textList().filter(t => ['Gaps', 'Horizontal', 'Vertical'].includes(t))).toEqual(['Gaps', 'Horizontal', 'Vertical']);
      expect(byTestId('main-gaps')).toHaveLength(1);
      const shown = (name: string) => numberOf(name);
      expect(shown('Vertical gap')).toBe('48 px');
      expect(shown('Horizontal gap')).toBe('48 px');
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
      // A narrower Vertical gap brings the two middle upright lines closer; the level lines stay as they were.
      await typeNumber('Vertical gap', '20 px');
      expect(shown('Vertical gap')).toBe('20 px');
      await setGrid(2, 2);
      const narrower = innerGaps();
      expect(narrower.across / before.across).toBeCloseTo(20 / 48, 1);
      expect(narrower.down).toBeCloseTo(before.down, 1);
      await undoAll();
      // A wider Horizontal gap moves the two middle level lines apart.
      await typeNumber('Horizontal gap', '80 px');
      await setGrid(2, 2);
      const wider = innerGaps();
      expect(wider.across).toBeCloseTo(narrower.across, 1);
      expect(wider.down / before.down).toBeCloseTo(80 / 48, 1);
      // Draw plans the lines with both gaps: middles 20 px apart from left to right, 80 px apart from top to bottom.
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      const split = replaced();
      const middles = (values: number[]) => [...new Set(values)].sort((p, q) => p - q);
      const xs = middles(split.lines.filter(l => !l.white && l.a.x === l.b.x).map(l => l.a.x));
      const ys = middles(split.lines.filter(l => !l.white && l.a.y === l.b.y).map(l => l.a.y));
      expect(xs[2] - xs[1]).toBe(20);
      expect(ys[2] - ys[1]).toBe(80);
      // A gap picked on the working page stays on this page: an empty page opens with the values for new pages (TASK-0166).
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      expect(shown('Vertical gap')).toBe('48 px');
      expect(shown('Horizontal gap')).toBe('48 px');
    });

    it('the Border colour row sits under Border width and shows three grey squares; Light grey shows the planned lines in light grey, and Draw passes pen colour 201 (TASK-0029, TASK-0034)', async () => {
      mockDevice.elements = [];
      await open(BUTTON_COMIC_PANELS);
      const rowsInOrder = textList();
      expect(rowsInOrder.indexOf('Colour')).toBeGreaterThan(rowsInOrder.indexOf('Width'));
      expect(rowsInOrder.indexOf('Colour')).toBeLessThan(rowsInOrder.indexOf('Gaps'));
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
      // The sides of the two new panels are in the colour picked.
      expect(replaced().lines.filter(l => !l.white && l.penColor === 201).length).toBeGreaterThan(0);
      // A colour picked on the working page is for that page only: the next empty page has the one for new pages (TASK-0166).
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      expect(shown()).toBe('Black');
    });

    it('Border off of a panel this plugin drew: the picture shows the lines gone, Undo takes it back, and Draw gets the four lines to take away and nothing new', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap(C);
      await press('Border off');
      expect(texts()).toContain('Planned: 1 removal');
      // The four lines of C are covered over the picture.
      expect([byTestId('planned-white').length, byTestId('planned-black').length]).toEqual([4, 0]);
      await press('Undo');
      expect(texts()).not.toContain('Planned: 1 removal');
      // Undo gave the selection back too: C is selected again (TASK-0058).
      expect(texts()).toContain('1 panel selected');
      await press('Border off');
      await press('Draw');
      expect(mockDevice.draws).toHaveLength(1);
      expect(laidIn(200, 1200, 800, 2000)).toEqual([]);
      expect(takenRefs()).toEqual([40, 41, 42, 43]);
    });

    const SIZE = {width: 1920, height: 2560};
    const SHAPE = {corners: [{x: 200, y: 1200}, {x: 800, y: 1200}, {x: 800, y: 2000}, {x: 200, y: 2000}], widths: {top: 6, right: 6, bottom: 6, left: 6}} as KeptShape;
    const markOf = (shapes: KeptShape[]) => {
      const tag = 'cp1|zzzzzz|s1|' + shapeMarkSettings(1, SIZE, shapes);
      return {ref: 90, type: 700, userData: tag, points: [{x: 2, y: 2}, {x: 10, y: 10}], white: true, el: {userData: tag, layerNum: 1, type: 700}} as never;
    };
    const keptOf = () => mockDevice.draws.map(d => (d.opts as {kept?: {shapes: KeptShape[]; under?: KeptShape[]}}).kept);

    it('with "Template", Border off puts the shape into the picture and nothing on the page (TASK-0211)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await tap(C);
      await press('Border off');
      await press('Draw');
      await drawClosed();
      expect(mockDevice.templates).toEqual(['update']);
      expect(readShapeBlock(mockDevice.shapes[0] ?? null, SIZE)).toHaveLength(1);
      expect(mockDevice.draws).toEqual([]);
    });

    /** The dashed outlines on the picture: on a page with nothing on it, the area inside the margins has one too. */
    const outlines = () => JSON.stringify(byTestId('kept-outline').map(n => n.props.style));
    const outlinesWith = async (elements: unknown[], text: string | null) => {
      mockDevice.elements = elements as typeof mockDevice.elements;
      mockDevice.pictureText = text;
      await open(BUTTON_COMIC_PANELS);
      return outlines();
    };

    it('the shapes in the background picture bring a panel without a border back, and a mark on a layer wins over them (TASK-0211)', async () => {
      const none = await outlinesWith([], null);
      const fromPicture = await outlinesWith([], shapeBlockText(SIZE, [SHAPE]));
      expect(fromPicture).not.toBe(none);
      // As from a mark that holds the same shape.
      expect(await outlinesWith([markOf([SHAPE])], null)).toBe(fromPicture);
      expect(await outlinesWith([markOf([])], shapeBlockText(SIZE, [SHAPE]))).toBe(none);
    });

    it.each<[string, string]>([
      ['damaged', shapeBlockText(SIZE, [SHAPE]).slice(0, -1) + 'x'],
      ['for another page size', shapeBlockText({width: 2560, height: 1920}, [SHAPE])],
    ])('a text in the picture that is %s is ignored (TASK-0211)', async (_what, text) => {
      const none = await outlinesWith([], null);
      expect(await outlinesWith([], text)).toBe(none);
    });

    it('a page that still holds a shape mark turns Draw on with "Template", and that Draw moves the shape into the picture (TASK-0211)', async () => {
      mockDevice.elements = [markOf([SHAPE])];
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await nothingDue();
      await press('Draw');
      await drawClosed();
      expect(mockDevice.templates).toEqual(['update']);
      expect(readShapeBlock(mockDevice.shapes[0] ?? null, SIZE)).toEqual([SHAPE]);
      expect(mockDevice.draws).toEqual([]);
    });

    it('a "Layer" Draw is told what the picture holds, so that a mark overrules it (TASK-0211)', async () => {
      mockDevice.pictureText = shapeBlockText(SIZE, [SHAPE]);
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Layer');
      await tap(A);
      await setGrid(2, 1);
      await press('Draw');
      expect(keptOf().map(k => k?.under)).toEqual([[SHAPE]]);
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
      // Draw lays no border round panel A, and takes none of the user's lines off the page.
      expect(laidIn(200, 200, 800, 1000)).toEqual([]);
      expect(replaced().old.filter(l => !mockDevice.elements[l.ref].el.userData)).toEqual([]);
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
      expect(laidIn(200, 1200, 800, 2000).map(l => [l.units, l.penColor])).toEqual(Array(4).fill([1152, 157]));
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
      expect(laidIn(200, 1200, 800, 2000).map(l => l.units)).toEqual(Array(4).fill(1152));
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
      mockDevice.elements = slant.map(([a, b], i) => ({...line(i, 0, a, b), widthPx: 6}));
      await open(BUTTON_COMIC_PANELS);
      await tap({x: 300, y: 600});
      // The page holds only the slanted panel: a tap beside it, in no place, says no more than any tap in no panel.
      expect(texts()).toContain(NO_PANEL_THERE_MESSAGE);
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
      // The values stand in a table (TASK-0164); the row "Panel layers" is on the working page (TASK-0212).
      expect(rows).toEqual([]);
      expect(byLabel('Layer')).toBeUndefined();
      expect(byLabel('Draw on layer')).toBeUndefined();
      await back();
      expect(layersRowValue()).toBe('3 layers');
      await press('Draw on layer');
      await press('Sketch');
      layOut();
      expect(rowValue('Draw on layer')).toBe('Sketch');
      expect(chosenPanels()).toEqual(['Layer']);
      // The band warns that the old lines lie on another layer than the one chosen now; the merge is still planned.
      expect(texts()).toContain('Undo cannot take this Draw back: old lines are on another layer.');
      expect(byTestId('planned-black')).toHaveLength(before);
      await press('Draw');
      expect(mockDevice.draws[0].opts.layer).toEqual({kind: 'existing', layerId: 1});
    });

    it('Draw as "Template" adds no row to Page set-up; the working page keeps its warning in sight whatever is selected', async () => {
      await open(BUTTON_COMIC_PANELS);
      expect(byTestId('template-warnings')).toHaveLength(0);
      await openSetUp();
      expect(byTestId('template-rows')).toHaveLength(0);
      await back();
      await press('Template');
      await openSetUp();
      // There is no row Page any more: "Template" always updates the open page (TASK-0209).
      expect(byTestId('template-rows')).toHaveLength(0);
      expect(byLabel('Page')).toBeUndefined();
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

    it('Draw as "Template" always updates the open page; before Draw the page says it is replaced and undo cannot take it back, and Draw updates it (TASK-0095, TASK-0209)', async () => {
      mockDevice.pageIndex = 17;
      await open(BUTTON_COMIC_PANELS);
      await press('Template');
      await openSetUp();
      expect(texts()).not.toContain('p18');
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

    it('leaves Draw on however the Supernote is held for "Update this page", and says nothing about turning it (TASK-0191)', async () => {
      const usual = Dimensions.get('window');
      const windowOf = (width: number, height: number) => {
        const win = {width, height, scale: 1, fontScale: 1};
        act(() => Dimensions.set({window: win, screen: win}));
      };
      mockDevice.pageIndex = 60;
      mockDevice.templateFacts = {items: [{type: 0, numInPage: 1, layerNum: 0, pointCount: 2, contourCount: 1}], noteRefusal: null};
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await press('Start again');
      await setGrid(2, 1);
      windowOf(1365, 1024);
      expect(off('Draw')).toBe(false);
      expect(bandSays()).not.toContain('like the note');
      expect(bandSays()).toContain(TEMPLATE_PAGE_REPLACED_WARNING);
      await press('Draw');
      expect(mockDevice.templates).toEqual(['update']);
      act(() => Dimensions.set({window: usual, screen: usual}));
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

    it('with "Template" and a line planned, "Draw on layer" stays off, also after a Grid: no line goes on a layer (TASK-0197)', async () => {
      mockDevice.pageIndex = 35;
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      // Nothing planned: Draw puts no line on a layer.
      expect(off('Draw on layer')).toBe(true);
      await press('Start again');
      await setGrid(2, 1);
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

    it('on a page whose background cannot be changed, the row "Draw panels in" says why and the band names "Layer" and Templates, and Draw stays off (TASK-0095, TASK-0197, TASK-0209)', async () => {
      mockDevice.pageIndex = 18;
      const why = 'the note has another layout than noteSN_FILE_VER_20260016';
      mockDevice.templateFacts = {items: [], noteRefusal: why};
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      const refused = NOTE_REFUSAL_ROW;
      expect(texts()).toContain(BAND_NOTE_REFUSAL);
      expect(bandSays()).toContain(LINES_ONLY_MESSAGE);
      expect(bandSays()).not.toContain(TEMPLATE_PAGE_REPLACED_WARNING);
      // Nothing planned and no template to make: Draw has nothing to do.
      expect(off('Draw')).toBe(true);
      expect(off('Draw on layer')).toBe(true);
      // The row "Draw panels in" says it in full, under its name (TASK-0154, TASK-0212).
      expect(texts()).toContain(refused);
      expect(LINES_ONLY_MESSAGE).toMatch(/"Layer".*Templates/);
      await press('Start again');
      await setGrid(2, 1);
      expect(off('Draw')).toBe(true);
      expect(mockDevice.draws).toEqual([]);
      expect(mockDevice.templates).toEqual([]);
    });

    it('every warning and note that can stand in the band together with "Template" leaves the last row in the window (TASK-0154)', async () => {
      mockDevice.pageIndex = 19;
      mockDevice.templateFacts = {items: [], noteRefusal: 'the note has another layout than noteSN_FILE_VER_20260016'};
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await tap(A);
      await setGrid(2, 2);
      const short = BAND_NOTE_REFUSAL;
      expect(bandTexts().join(' ')).toContain(short);
      const usual = Dimensions.get('window');
      const worst = [noUndoWarning('neighbours'), noUndoWarning('layers'), noUndoWarning('strokes')].sort((a, b) => b.length - a.length)[0];
      const thin = thinBorderLine(12)!;
      // Where the background cannot be changed, Draw makes no template. A hidden Background Layer adds one sentence.
      const cases: {warnings: string[][]; line: string[]; notes: string[][]}[] = [
        {warnings: [[], [worst]], line: [short], notes: [[LINES_ONLY_MESSAGE], [LINES_ONLY_MESSAGE, thin]]},
        {warnings: [[TEMPLATE_PAGE_REPLACED_WARNING], [worst, TEMPLATE_PAGE_REPLACED]], line: [''], notes: [[], [OLD_BACKGROUND_OUT_MESSAGE, thin]]},
        {warnings: [[], [worst]], line: [HIDDEN_BACKGROUND_LINE], notes: [[], [thin]]},
      ];
      // Each can also stand under the warning about a Draw that never ended, said once when the page opens.
      cases.forEach(c => c.warnings.push(...c.warnings.map(w => [unfinishedRunText({page: 19, how: 'update'}), ...w])));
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
      mockDevice.templateFacts = {items: [erased(1), erased(2)], noteRefusal: null};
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
      expect((mockDevice.draws[0].opts as unknown as {clears: unknown[]}).clears).toEqual([expect.objectContaining({count: 1, layerIds: [1]})]);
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
    const KEPT = ['picture', 'toolbar', 'Width', 'Colour', 'gaps', 'tools', 'under-rows'];
    /** The buttons that are there in every state. */
    const BUTTONS = ['Horizontal line', 'Vertical line', 'Grid', 'Layout', 'Deselect all', 'Select all', 'Merge', 'Border off', 'Snap', 'Undo', 'Redo', 'Clear drawing', 'Start again', 'Border width', 'Vertical gap', 'Horizontal gap', 'Templates', 'Draw on layer', 'Page set-up'];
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
      expect(byTestId('tool-row')).toHaveLength(2);
      await press('Template');
      await openSetUp();
      await press('Back');
      wide();
      look('Draw as Template');
      // Nothing stands under the last row (TASK-0154).
      expect(seen['Draw as Template'].places['template-warnings']).toBeUndefined();
      // Page set-up itself fits too.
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
          ['Colour', 412, 80],
          // "Gaps" on its line with its two rows (TASK-0208).
          ['gaps', 492, 139],
          // "Line" on its line with its two rows, and under it the place of the outer border button (TASK-0206).
          ['tools', 641, 195],
          // The row Templates stands in the room the notes had, so the picture above is no smaller than it was (TASK-0154).
          ['under-rows', 953, 308],
        ].map(([n, top, height]) => [n, (top as number) + down, height]),
      );
      // The two rows run from margin to margin, below the lower of the picture and the column (TASK-0098).
      const rows = first['under-rows'];
      expect([rows.left, rows.width]).toEqual([30, 964]);
      expect(rows.top).toBeGreaterThanOrEqual(first.picture.top + first.picture.height);
      expect(rows.top).toBeGreaterThanOrEqual(first.tools.top + first.tools.height);
      // "Draw on layer" stands beside "Panel layers", and "Templates" beside "Backup", each half as wide (TASK-0212).
      for (const [name, left, width] of [['Draw on layer', 30, 466], ['Panel layers', 528, 466], ['Templates', 30, 466], ['Backup', 528, 466], ['Page set-up', 30, 964]] as const) {
        const {at: place} = seen['nothing selected'].taps.find(t => t.name === name)!;
        expect([name, place.left, place.width, place.height]).toEqual([name, left, width, 77]);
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
      expect((mockDevice.draws[0].opts as unknown as {clears: unknown[]}).clears).toEqual([expect.objectContaining({count: 1, layerIds: [0]})]);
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
    // One top border from the left panel's left side to the right panel's right side.
    expect(replaced().lines.filter(l => !l.white && Math.abs(l.a.y - 200) < 3 && Math.abs(l.b.y - 200) < 3 && Math.abs(l.b.x - l.a.x) > 1400)).toHaveLength(1);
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
        expect(bandTexts()).toEqual(['!', noUndoWarning('clears') + ' Panels replace the background.']);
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

      it.each<[string, Point, boolean]>([
        ['inside the panel', {x: 320, y: 1500}, true],
        ['far below it', {x: 320, y: 2400}, false],
      ])('reads where the strokes on the panel layer lie: drawing %s (TASK-0198)', async (_where, at, warns) => {
        const mine = ink(91, 2, at, {x: at.x + 10, y: at.y + 10});
        const points = mine.points!;
        mine.el = {...mine.el, stroke: {penColor: 0, points: {size: async () => points.length, getRange: async () => points}}} as unknown as ReadElement['el'];
        mockDevice.elements = [...PAGE.map(e => ({...e, widthPx: 6})), mine];
        await open(BUTTON_COMIC_PANELS);
        await tap({x: 500, y: 1600});
        await setGrid(2, 1);
        await nothingDue();
        expect(bandTexts().includes(noUndoWarning('strokes'))).toBe(warns);
      });

      it('says that a page is added in words that fit on one line', async () => {
        mockDevice.pageIndex = 21;
        await open(BUTTON_COMIC_PANELS);
        await setDrawAs('Template');
        await tap(A);
        await tap(B);
        await press('Merge');
        expect(TEMPLATE_PAGE_REPLACED_WARNING).toBe('Panels replace the background. Undo cannot take it back.');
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
      mockDevice.templateOutcome = 'no-picture';
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Template');
      await tap(A);
      await tap(B);
      await press('Merge');
      await press('Draw');
      await drawClosed();
      expect(mockDevice.draws).toEqual([]);
      expect(closeScreen).toHaveBeenCalledTimes(1);
      expect(loggedBy(log)).toContain('draw: said: ');
      mockDevice.templateOutcome = undefined;
      await open(BUTTON_COMIC_PANELS);
      await setDrawAs('Layer');
    });

    it('the band has the same height with no message, one line, and a warning with a sentence (TASK-0167)', () => {
      const heights = [
        {text: ''},
        {text: 'No panel selected'},
        {text: 'Planned: 1 split', warning: 'Panels replace the background. Undo cannot take it back.'},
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

    it('the warning about drawing between the old lines takes no more than the two lines of the band, in all window sizes (TASK-0198)', () => {
      let band!: TestRenderer.ReactTestRenderer;
      act(() => {
        band = TestRenderer.create(
          <View>
            <StatusBand text="" warning={noUndoWarning('strokes')} onHelp={() => {}} />
          </View>,
        );
      });
      for (const [width, height] of [[1024, 1365], [994, 1325], [749, 998], [1365, 1024], [1325, 994], [998, 749]]) {
        const {places, cut} = measure(band.toJSON() as unknown as HostNode, width, height);
        expect([width, places['status-band'].height, cut]).toEqual([width, BAND_HEIGHT, []]);
      }
    });

    it('every refusal of a border with several panels on a side fits: on one line under a warning at 1024, and whole on the smaller screens (TASK-0173)', () => {
      for (const text of [OUTER_SLANT_SIDES_MESSAGE, MOVE_INTO_PANEL_MESSAGE, MOVE_PAST_EDGE_MESSAGE, MOVE_NOT_ALONE_MESSAGE, moveTooNarrowLine(MIN_PANEL_PX)]) {
        let band!: TestRenderer.ReactTestRenderer;
        act(() => {
          band = TestRenderer.create(
            <View>
              <StatusBand text={text} warning="Panels replace the background. Undo cannot take it back." onHelp={() => {}} />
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
      // The row on the working page opens the list with a tap anywhere on it, and shows what is ticked with ›.
      const row = findButton('Panel layers')!;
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
      expect([to - from, Math.abs(rule.left + 0.5 - (from + to) / 2) <= 1]).toEqual([88, true]);
      // "→" over "←" on the line, the two together halfway down the table (TASK-0212).
      const [use, back] = ['use-for-new-pages', 'use-for-this-page'].map(id => seen.places[id]);
      for (const button of [use, back]) {
        expect([button.width, button.height]).toEqual([52, 56]);
        expect(Math.abs(button.left + button.width / 2 - (rule.left + 0.5))).toBeLessThanOrEqual(2);
        expect([button.left > from, button.left + button.width < to]).toEqual([true, true]);
      }
      expect(back.top - (use.top + use.height)).toBeGreaterThanOrEqual(8);
      expect(Math.abs((use.top + back.top + back.height) / 2 - (rule.top + rule.height / 2))).toBeLessThanOrEqual(2);
      // No section line crosses the strip: each stops at "This page" and goes on at "New pages".
      const [mine, others] = ['section-line-this', 'section-line-new'].map(cells);
      expect([mine.length, others.length]).toEqual([4, 4]);
      expect(mine.filter(l => l.left + l.width > from + 0.01)).toEqual([]);
      expect(others.filter(l => l.left < to - 0.01)).toEqual([]);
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
        await back();
        layOut();
        await press('Panel layers');
        check('Panel Layers', true);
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
        // A picked layout has a black frame of 4 round its picture.
        await press(UPRIGHT_LAYOUTS[0].label);
        layOut();
        await searchDone();
        await press('Layout');
        const frames = byTestId('layout-frame').map(boxOf);
        expect(frames.map(f => f.borderWidth)).toEqual(UPRIGHT_LAYOUTS.map(() => 4));
        expect(frames.map(f => f.borderColor)).toEqual(UPRIGHT_LAYOUTS.map((_l, i) => (i === 0 ? '#000000' : '#ffffff')));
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
      const KEPT = ['picture', 'toolbar', 'Width', 'Colour', 'gaps', 'tools', 'under-rows'];
      const BUTTONS = ['Horizontal line', 'Vertical line', 'Grid', 'Layout', 'Deselect all', 'Select all', 'Merge', 'Border off', 'Snap', 'Undo', 'Redo', 'Clear drawing', 'Start again', 'Border width', 'Vertical gap', 'Horizontal gap', 'Templates', 'Draw on layer', 'Page set-up'];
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

  describe('the window held sideways (TASK-0184)', () => {
    const UPRIGHT_PAGE = {width: 1920, height: 2560};
    const windowOf = (width: number, height: number) => {
      const win = {width, height, scale: 1, fontScale: 1};
      act(() => Dimensions.set({window: win, screen: win}));
    };
    afterEach(() => {
      windowOf(1024, 1365);
      mockDevice.pageSize = UPRIGHT_PAGE;
      mockDevice.templateFiles = [];
    });
    const seen = (width: number, height: number) => measure(tree.toJSON() as unknown as HostNode, width, height);
    /** Gives the picture the room `measure` works out for it. */
    const fit = (width: number, height: number) => {
      const space = seen(width, height).places['picture-space'];
      act(() => byTestId('main-picture-area')[0].props.onLayout({nativeEvent: {layout: {width: space.width, height: space.height}}}));
    };
    /** Opens every page in turn, in the window set, and calls `look` on each. */
    const visit = async (width: number, height: number, look: (page: string) => unknown) => {
      mockDevice.templateFiles = ['Strip'];
      mockDevice.elements = [...PAGE, ink(20, 0, {x: 300, y: 300}, {x: 400, y: 400})];
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      await look('working');
      await press('Help');
      await look('help');
      await back();
      await press('Draw on layer');
      await look('layer');
      await press('+ New layer');
      await look('layer, new');
      await press('Panels');
      await openSetUp();
      await look('set-up');
      await back();
      await press('Panel layers');
      await look('panel layers');
      await back();
      await press('Template');
      await openSetUp();
      await look('set-up, template');
      await back();
      await press('Layer');
      await press('Templates');
      await look('templates');
      await act(async () => {
        byLabel('Strip')!.props.onLongPress();
      });
      await look('templates, held');
      await press('Rename');
      await look('rename');
      await act(async () => {
        tree.root.findAllByType(Pressable).filter(p => p.props.accessibilityLabel === 'Cancel').pop()!.props.onPress();
      });
      await press('Cancel');
      await press('New');
      await look('new template');
      await press('Cancel');
      await back();
      await press('Layout');
      await look('layout');
      await back();
      await press('Select all');
      await press('Clear drawing');
      await look('clear');
      await back();
    };
    /** A short word for where everything stands, to compare with the one written down before the change. */
    const placesOf = (width: number, height: number) => {
      const {taps, texts: words, ids} = seen(width, height);
      const all = JSON.stringify([taps, words, ids].map(list => list.map(n => [n.name, Math.round(n.at.left), Math.round(n.at.top), Math.round(n.at.width), Math.round(n.at.height)])));
      if (process.env.DUMP_PLACES) {
        require('fs').appendFileSync(process.env.DUMP_PLACES, width + 'x' + height + ' ' + all + '\n');
      }
      let hash = 0;
      for (let i = 0; i < all.length; i++) {
        hash = (Math.imul(hash, 31) + all.charCodeAt(i)) | 0;
      }
      return (hash >>> 0).toString(16);
    };

    const lies = (a: Place, b: Place) => a.left + a.width > b.left + 0.01 && b.left + b.width > a.left + 0.01 && a.top + a.height > b.top + 0.01 && b.top + b.height > a.top + 0.01;
    /**
     * Nothing is cut, lies over something else or passes the right edge, every tap target is 46 high, and what no list holds
     * is in the window. The pages whose box lies over the tiles are not asked about what lies over what.
     */
    const wholeAt = (page: string, width: number, height: number) => {
      const found = seen(width, height);
      expect([page, found.cut.filter(c => !c.includes(LONG_NOTE_NAME))]).toEqual([page, []]);
      expect([page, found.taps.filter(t => t.at.height < 46).map(t => t.name)]).toEqual([page, []]);
      expect([page, found.taps.filter(t => t.at.left < -0.01 || t.at.left + t.at.width > width + 0.01).map(t => t.name)]).toEqual([page, []]);
      if (page !== 'rename') {
        expect([page, found.taps.flatMap((a, i) => found.taps.slice(i + 1).filter(b => lies(a.at, b.at)).map(b => a.name + ' / ' + b.name))]).toEqual([page, []]);
      }
      expect([page, [...found.taps, ...found.texts].filter(t => !t.listed && t.at.top + t.at.height > height + 0.01).map(t => t.name)]).toEqual([page, []]);
      return found;
    };
    it.each([[1024, 1365], [994, 1325], [749, 998], [1365, 1024], [1325, 994], [998, 749]])('at %i x %i the row "Backup" of the working page names the backup, and a tap copies it (TASK-0195, TASK-0212)', async (width, height) => {
      windowOf(width, height);
      mockBackup.there = {note: '/storage/emulated/0/Note/A note with a rather long name, chapter 12.note', date: '2026-12-31T13:05:00.000Z', size: 5};
      mockBackup.copied = [];
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      const found = wholeAt('working, with a backup', width, height);
      // In the window, or in the list that scrolls to it.
      const row = found.taps.find(t => t.name === 'Backup')!;
      // Side by side, but on a Nomad held sideways, where the six rows stand under each other (TASK-0212).
      const place = (name: string) => found.taps.find(t => t.name === name)!.at;
      for (const [first, second] of [['Draw on layer', 'Panel layers'], ['Templates', 'Backup']]) {
        expect([first, place(first).top === place(second).top, place(first).left === place(second).left]).toEqual([first, width !== 998, width === 998]);
      }
      expect(row.listed || row.at.top + row.at.height <= height).toBe(true);
      const said = () => byLabel('Backup')!.findAllByType(Text).map(n => [n.props.children].flat().join('')).join('|');
      expect(said()).toMatch(/^Backup\|A note with a rather long name, chapter 12\|, 31 Dec, \d\d:05\|Restore$/);
      await press('Backup');
      expect(mockBackup.copied).toEqual(['/storage/emulated/0/Note/A note with a rather long name, chapter 12.note']);
      expect(texts()).toContain('The backup is now the note "Comic backup".');
      // Without a backup the row is there and grey, and says so.
      mockBackup.there = null;
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      expect(off('Backup')).toBe(true);
      expect(texts()).toContain('None yet');
    });

    const SIDEWAYS: [number, number][] = [[1365, 1024], [1325, 994], [998, 749]];

    const WIDE_PAGE = {width: 2560, height: 1920};
    /** The picture's size in units, by the window's width and the note page's. */
    const PICTURES: Record<string, number[]> = {
      '1365 1920': [452, 602],
      '1365 2560': [803, 602],
      '1325 1920': [429, 572],
      '1325 2560': [763, 572],
      '998 1920': [414, 552],
      '998 2560': [582, 437],
    };
    it.each(SIDEWAYS)('at %i x %i the rows stand under the picture, the right column is whole and the picture is in sight, for an upright and a wide note page', async (width, height) => {
      windowOf(width, height);
      for (const size of [UPRIGHT_PAGE, WIDE_PAGE]) {
        mockDevice.pageSize = size;
        mockDevice.elements = PAGE;
        mockDevice.templateFacts = null;
        await open(BUTTON_COMIC_PANELS);
        const check = async (state: string) => {
          fit(width, height);
          const {places, ids} = wholeAt(state, width, height);
          const [picture, column, rows, side, band] = ['picture', 'picture-column', 'under-rows', 'settings-column', 'status-band'].map(n => places[n]);
          // An upright line between the columns, 12 units from each, from their top to the foot of the higher one.
          const line = places['column-line'];
          expect([state, line.width, line.left - (column.left + column.width), side.left - (line.left + line.width)]).toEqual([state, 1, 11.5, 11.5]);
          expect([line.top, line.top + line.height]).toEqual([column.top, Math.max(rows.top + rows.height, side.top + side.height)]);
          // The rows are as wide as the picture's column, under the picture; the settings column stands beside both.
          expect([state, rows.left, rows.width]).toEqual([state, column.left, column.width]);
          expect(rows.top).toBeGreaterThanOrEqual(picture.top + picture.height - 0.01);
          expect(side.left).toBeGreaterThanOrEqual(column.left + column.width);
          expect(picture.top).toBeGreaterThanOrEqual(band.top + band.height);
          expect(Math.abs(picture.width / picture.height - size.width / size.height)).toBeLessThan(0.01);
          const scroll = ids.find(i => i.name === 'scroll');
          if (width >= 1024) {
            // Nothing scrolls, so there is no list and no room kept for its bar: everything is in the window.
            expect([state, scroll]).toEqual([state, undefined]);
            expect(Math.max(rows.top + rows.height, side.top + side.height)).toBeLessThanOrEqual(height);
            // The picture reaches down to the rows: a higher band takes its height from the picture.
            expect([state, rows.top - (picture.top + picture.height)]).toEqual([state, expect.closeTo(5, 0)]);
          } else {
            expect([scroll!.at.top, scroll!.at.top + scroll!.at.height]).toEqual([band.top + band.height, height]);
            // Wholly in sight above the bar "More below", before any scrolling.
            expect([state, picture.top + picture.height <= height - MORE_BELOW_HEIGHT + 1]).toEqual([state, true]);
            expect(rows.top + rows.height).toBeGreaterThan(height);
          }
          return {picture, rows, side, band};
        };
        const usual = await check('usual');
        expect([Math.round(usual.picture.width), Math.round(usual.picture.height)]).toEqual(PICTURES[width + ' ' + size.width]);
        if (width >= 1024) {
          // The four rows are 64 high, one line for each sentence, and end 4 above the foot of the window.
          expect([usual.rows.height, height - (usual.rows.top + usual.rows.height)]).toEqual([4 * 64, expect.closeTo(4, 0)]);
        }
        // Four different margins on the row Page set-up, then a warning of several lines in the band.
        await openSetUp();
        for (const [name, value] of [['Top margin', '110'], ['Left margin', '120'], ['Bottom margin', '130'], ['Right margin', '140']]) {
          await typeNumber(name, value);
        }
        await back();
        await check('four margins');
        mockDevice.templateFacts = {items: [], noteRefusal: null};
        await press('Template');
        await nothingDue();
        const warned = await check('a long warning');
        expect(warned.band.height).toBeGreaterThanOrEqual(usual.band.height);
        await press('Layer');
        await press('Vertical line');
        await check('a line tool on');
      }
    });

    it.each(SIDEWAYS)('at %i x %i every page behind the working page is whole, and what does not fit is in a list', async (width, height) => {
      windowOf(width, height);
      await visit(width, height, page => {
        if (page !== 'working') {
          wholeAt(page, width, height);
        }
      });
    });

    const keyboard = (height: number) =>
      act(() => {
        DeviceEventEmitter.emit('keyboardDidShow', {endCoordinates: {height, screenY: 0, screenX: 0, width: 1}});
      });
    const roomHeights = () => tree.root.findAll(n => n.props.testID === 'keyboard-room' && typeof n.type === 'string').map(n => n.props.style.height);
    /** The text box of this name lies in a list that has room for the keyboard under it, so it can be scrolled into sight. */
    const reachable = (page: string, field: string, width: number, height: number) => {
      keyboard(400);
      expect([page, roomHeights()]).toEqual([page, [400]]);
      expect([page, seen(width, height).taps.find(t => t.name === field)!.listed]).toEqual([page, true]);
      act(() => {
        DeviceEventEmitter.emit('keyboardDidHide', {});
      });
    };

    it.each(SIDEWAYS)('at %i x %i each text box can be scrolled clear of the keyboard', async (width, height) => {
      windowOf(width, height);
      mockDevice.templateFiles = ['Strip'];
      await open(BUTTON_COMIC_PANELS);
      await openSetUp();
      reachable('set-up, margins', 'Top margin', width, height);
      reachable('set-up, gaps', 'Horizontal gap, new pages', width, height);
      await back();
      await press('Draw on layer');
      await press('+ New layer');
      reachable('layer', 'Layer name', width, height);
      await press('Back');
      await press('Templates');
      await act(async () => {
        byLabel('Strip')!.props.onLongPress();
      });
      await press('Rename');
      reachable('rename', 'Rename the template', width, height);
      await act(async () => {
        tree.root.findAllByType(Pressable).filter(p => p.props.accessibilityLabel === 'Cancel').pop()!.props.onPress();
      });
      await press('Cancel');
      await press('New');
      reachable('new template', 'Name', width, height);
    });

    /** The layout of New Template is told how high its name and ticks are; the tests have to tell it. */
    const tellHeights = (width: number, height: number) => {
      const above = seen(width, height).places['new-template-above'];
      act(() => byTestId('new-template-above')[0].props.onLayout({nativeEvent: {layout: {width: above.width, height: above.height}}}));
    };

    it.each(SIDEWAYS)('at %i x %i New Template keeps its picture high enough to judge, in one list with its rows', async (width, height) => {
      windowOf(width, height);
      mockDevice.layers = [...LAYERS.slice(0, -1), {layerId: 3, name: 'Three', isCurrentLayer: false, isVisible: true}, LAYERS[LAYERS.length - 1]];
      try {
        await open(BUTTON_COMIC_PANELS);
        await press('Templates');
        await press('New');
        tellHeights(width, height);
        const {places, taps, ids} = wholeAt('new template', width, height);
        expect(places['template-preview-box'].height).toBeGreaterThanOrEqual(300);
        expect(ids.find(i => i.name === 'template-preview-box')!.listed).toBe(true);
        expect(taps.filter(t => t.name !== 'Cancel' && t.name !== 'Save').filter(t => !t.listed)).toEqual([]);
      } finally {
        mockDevice.layers = LAYERS;
      }
    });

    const tileNames = () => tree.root.findAllByType(Pressable).filter(p => p.findAll(n => (n.type as unknown) === 'Image').length > 0 || p.props.accessibilityLabel === NEW_TILE).map(p => p.props.accessibilityLabel as string);
    const THIRTY = Array.from({length: 30}, (_x, i) => 'Template ' + (i + 1));

    it.each([[1365, 1024, 5], [1325, 994, 5], [998, 749, 6]])('at %i x %i Templates shows two whole rows of %i tiles above Previous and Next', async (width, height, columns) => {
      windowOf(width, height);
      mockDevice.templateFiles = THIRTY;
      await open(BUTTON_COMIC_PANELS);
      await press('Templates');
      expect(tileNames()).toHaveLength(2 * columns);
      const {taps, texts: words} = wholeAt('templates, thirty', width, height);
      const tops = tileNames().map(name => Math.round(taps.find(t => t.name === name)!.at.top));
      expect([new Set(tops).size, tops.filter(t => t === tops[0]).length]).toEqual([2, columns]);
      // The row with "Previous" and "Next" is 70 high at the foot of the window.
      const pager = height - 70;
      expect(Math.max(...tileNames().map(name => taps.find(t => t.name === name)!.at).map(a => a.top + a.height))).toBeLessThanOrEqual(pager);
      expect(words.filter(t => THIRTY.some(name => t.name === 'text "' + name + '"')).every(t => t.at.height === 36)).toBe(true);
    });

    it('turning Templates keeps the ticks and shows the page with the first template that was in sight', async () => {
      mockDevice.templateFiles = THIRTY;
      await open(BUTTON_COMIC_PANELS);
      await press('Templates');
      await press('Next');
      await press('Next');
      const upright = tileNames();
      await act(async () => {
        byLabel(upright[1])!.props.onLongPress();
      });
      windowOf(1365, 1024);
      await settle();
      expect(tileNames()).toContain(upright[0]);
      expect(byLabel(upright[0])!.props.accessibilityState.checked).toBe(false);
      windowOf(1024, 1365);
      await settle();
      expect(tileNames()).toEqual(upright);
      expect(byLabel(upright[1])!.props.accessibilityState.checked).toBe(true);
    });

    it('a layout is drawn small on a page of the note page\'s shape, and the note\'s shape decides the set', async () => {
      for (const [size, set] of [[UPRIGHT_PAGE, UPRIGHT_LAYOUTS], [{width: 2560, height: 1920}, LANDSCAPE_LAYOUTS]] as const) {
        mockDevice.pageSize = size;
        await open(BUTTON_COMIC_PANELS);
        await press('Layout');
        const boxes = byTestId('layout-page-picture').map(boxOf);
        expect(boxes).toHaveLength(set.length);
        for (const b of boxes) {
          expect(Math.abs((b.width as number) / (b.height as number) - size.width / size.height)).toBeLessThan(0.01);
        }
        await back();
      }
    });

    it('a layout is drawn with the margins, gaps, border width and colour of the working page (TASK-0214)', async () => {
      mockDevice.pageSize = UPRIGHT_PAGE;
      await open(BUTTON_COMIC_PANELS);
      const panels = () => byTestId('layout-page-picture')[0].findAll(n => (n.type as unknown) === 'View' && n.props.testID === 'layout-panel').map(boxOf);
      await press('Layout');
      const before = panels();
      await back();
      await setMargin('Top margin', '300 px');
      await setMargin('Left margin', '300 px');
      await press('Layout');
      // The first picture's first panel starts at the margins.
      expect(panels()[0].left).toBeGreaterThan(before[0].left as number);
      expect(panels()[0].top).toBeGreaterThan(before[0].top as number);
      expect(panels()[0].borderWidth).toBe(before[0].borderWidth);
      await back();
      await press('Border width');
      await press('2.0');
      await press('Layout');
      expect(panels()[0].borderWidth).toBeGreaterThan(before[0].borderWidth as number);
      const wide = panels();
      await back();
      for (let i = 0; i < 24; i++) {
        await press('Vertical gap +');
        await press('Horizontal gap +');
      }
      await press('Light grey');
      await press('Layout');
      expect(panels()[0].borderColor).toBe('#c9c9c9');
      expect(before[0].borderColor).toBe('#000000');
      // Only the gaps and the colour changed since `wide`, so what else differs is the gaps.
      expect(panels()).not.toEqual(wide.map(b => ({...b, borderColor: '#c9c9c9'})));
      // The width and colour are kept while the plugin runs: put them back for the tests after this one.
      await back();
      await press('Border width');
      await press(DEFAULT_BORDER_WIDTH.label);
      await press('Black');
    });

    it('on an upright Nomad every point of a short line can be tapped: the nearest to the finger is taken (TASK-0205)', async () => {
      windowOf(749, 998);
      // A panel 120 px high: the three points lie a few units apart.
      mockDevice.elements = box(0, 0, 200, 200, 800, 320);
      await open(BUTTON_COMIC_PANELS);
      fit(749, 998);
      if (byLabel('Snap')!.props.accessibilityState.selected) {
        await press('Snap');
      }
      await press('Vertical line');
      const scale = byTestId('main-picture-area')[0].findAllByType(Pressable)[0].props.style.width / 1920;
      const finger = {nativeEvent: {locationX: 500 * scale, locationY: 260 * scale, pageX: 100, pageY: 100, timestamp: 0}};
      await act(async () => {
        const pen = byTestId('pen-layer')[0].props as Responder;
        pen.onResponderGrant(finger);
        pen.onResponderRelease(finger);
      });
      await settle();
      await searchDone();
      const squares = () => byTestId('line-grip').map(boxOf);
      expect(squares()).toHaveLength(3);
      const middleOfSquare = (b: Record<string, number>) => ({x: b.left + b.width / 2, y: b.top + b.height / 2});
      // The square on top takes every touch of the three; the finger at each point in turn selects that point.
      const places = squares().map(middleOfSquare);
      expect(Math.abs(places[1].y - places[0].y)).toBeLessThan(30);
      const names = byTestId('line-grip').map(g => g.props.accessibilityLabel as string);
      expect(names).toEqual(['Top end', 'Bottom end', 'Middle of the line']);
      for (const [i, name] of names.entries()) {
        const top = squares()[2];
        const at = {nativeEvent: {pageX: 300, pageY: 300, locationX: places[i].x - top.left, locationY: places[i].y - top.top}};
        const g = byTestId('line-grip')[2].props as Responder;
        act(() => {
          g.onResponderGrant(at);
        });
        act(() => {
          g.onResponderRelease(at);
        });
        await settle();
        expect([name, byTestId('line-grip').map(x => !!x.props.accessibilityState.selected)]).toEqual([name, [0, 1, 2].map(k => k === i)]);
      }
    });

    it.each(SIDEWAYS)('at %i x %i a drop-down opened high or low lies inside the window', (width, height) => {
      for (const y of [150, height / 2, height - 60]) {
        const place = listPlace({x: width - 300, y, width: 240, height: 52}, {width, height}, 12);
        const top = place.top ?? height - place.bottom! - place.maxHeight;
        expect(top).toBeGreaterThanOrEqual(0);
        expect(top + place.maxHeight).toBeLessThanOrEqual(height);
        expect(place.right + place.width).toBeLessThanOrEqual(width);
      }
    });

    /** The picture as it is laid out now: how many units it is wide, by the note page's width, one page pixel takes. */
    const pictureScale = () => byTestId('main-picture-area')[0].findAllByType(Pressable)[0].props.style.width / WIDE_PAGE.width;
    type Responder = {onResponderGrant: (e: object) => unknown; onResponderMove: (e: object) => void; onResponderRelease: (e: object) => void};
    const gripNamed = (label: string) => tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onResponderGrant === 'function')[0].props as Responder;
    /** The number the row of this name shows for the selected line. */
    const lineNumber = (name: string) => byTestId('tool-row').map(n => n.findAllByType(Text).map(t => t.props.children)).find(row => row[0] === name)![2] as string;

    // Two panels side by side on a wide page, drawn with the user's lines.
    const WIDE_PANELS = [...box(0, 0, 200, 200, 1200, 1700), ...box(10, 0, 1360, 200, 2400, 1700)];
    const LINES_AT = [
      {tool: 'Horizontal line', at: {x: 1900, y: 700}, row: 'Selected', by: {x: 0, y: 200}, placed: '700 px', moved: '900 px'},
      {tool: 'Vertical line', at: {x: 1700, y: 900}, row: 'Selected', by: {x: 200, y: 0}, placed: '1700 px', moved: '1900 px'},
    ];
    it.each(SIDEWAYS.flatMap(([width, height]) => LINES_AT.map(l => ({width, height, ...l}))))(
      'at $width x $height on a wide page a tap, a $tool and its dragged grip land where the finger was, also when the page has scrolled',
      async ({width, height, tool, at, row, by, placed, moved}) => {
        windowOf(width, height);
        mockDevice.pageSize = WIDE_PAGE;
        mockDevice.elements = WIDE_PANELS;
        await open(BUTTON_COMIC_PANELS);
        fit(width, height);
        if (byLabel('Snap')!.props.accessibilityState.selected) {
          await press('Snap');
        }
        const small = width < 1024;
        // Only the Nomad's page scrolls. The finger is then higher on the screen than the same place of the picture was.
        const scrolled = small ? 150 : 0;
        if (small) {
          const list = tree.root.findAllByType(ScrollView)[0];
          act(() => list.props.onScroll({nativeEvent: {contentOffset: {x: 0, y: scrolled}}}));
        }
        const scale = pictureScale();
        /** A touch at a page point of the picture: where it is on the picture, and where on the screen. */
        const finger = (p: Point) => ({nativeEvent: {locationX: p.x * scale, locationY: p.y * scale, pageX: 40 + p.x * scale, pageY: 90 + p.y * scale - scrolled, timestamp: 0}});
        const inPanel = {x: 1900, y: 1200};
        await act(async () => {
          if (small) {
            const layer = byTestId('tap-layer')[0].props as Responder;
            expect(layer.onResponderGrant(finger(inPanel))).toBe(true);
            layer.onResponderRelease(finger(inPanel));
          } else {
            byTestId('main-picture-area')[0].findAllByType(Pressable)[0].props.onPress(finger(inPanel));
          }
        });
        await settle();
        await searchDone();
        expect(texts()).toContain('1 panel selected');
        // The grey lies on the panel at the right.
        const shade = shadeViews().map(boxOf);
        expect(Math.min(...shade.map(b => b.left)) / scale).toBeGreaterThan(1340);
        expect(Math.max(...shade.map(b => b.left + b.width)) / scale).toBeLessThan(2420);

        await press(tool);
        const pen = () => byTestId('pen-layer')[0].props as Responder;
        await act(async () => {
          expect(pen().onResponderGrant(finger(at))).toBe(true);
          pen().onResponderRelease(finger(at));
        });
        await settle();
        await searchDone();
        expect(lineNumber(row)).toBe(placed);

        const from = {x: 300, y: 300};
        const screen = (p: Point) => ({nativeEvent: {locationX: 28, locationY: 28, pageX: p.x, pageY: p.y - scrolled, timestamp: 0}});
        const to = {x: from.x + by.x * scale, y: from.y + by.y * scale};
        act(() => {
          expect(gripNamed('Middle of the line').onResponderGrant(screen(from))).toBe(true);
        });
        act(() => gripNamed('Middle of the line').onResponderMove(screen(to)));
        await act(async () => {
          gripNamed('Middle of the line').onResponderRelease(screen(to));
        });
        await settle();
        await searchDone();
        expect(lineNumber(row)).toBe(moved);
        if (byLabel('Snap') && !byLabel('Snap')!.props.accessibilityState.selected) {
          await press('Snap');
        }
      },
    );

    // An A5 X is narrower than 1024 units upright and wider sideways, so a turn puts its working page in or out of the list.
    it.each([[994, 1325], [749, 998]])('turning a %i x %i window keeps the working page: the selection, the plan, a waiting line button and a typed gap', async (width, height) => {
      windowOf(width, height);
      mockDevice.elements = PAGE;
      await open(BUTTON_COMIC_PANELS);
      await tap(A);
      await setGrid(2, 1);
      await press('Template');
      const kept = () => [shades(), byTestId('planned-black').length, chosenPanels()];
      const turnedAndBack = async (look: () => unknown[]) => {
        const before = look();
        for (const [w, h] of [[height, width], [width, height]]) {
          windowOf(w, h);
          await settle();
          layOut();
          expect(look()).toEqual(before);
        }
        return before;
      };
      const columns = () => [...kept(), gridValue('Columns')];
      expect(await turnedAndBack(columns)).toEqual([2, expect.any(Number), ['Template'], 2]);
      await press('Horizontal line');
      const waiting = () => [...kept(), byLabel('Horizontal line')!.props.accessibilityState.selected, byTestId('pen-layer').length];
      expect(await turnedAndBack(waiting)).toEqual([2, expect.any(Number), ['Template'], true, 1]);
      const gap = openField(tree.root, 'Vertical gap');
      await act(async () => {
        gap.props.onChangeText('36');
      });
      windowOf(height, width);
      await settle();
      // Where the rows stand elsewhere in the turned window, the box has gone and what was typed is taken; a smaller tablet keeps it.
      await act(async () => {
        if (tree.root.findAllByType(TextInput).length > 0) {
          gap.props.onSubmitEditing();
        }
      });
      await settle();
      await nothingDue();
      expect([numberOf('Vertical gap'), tree.root.findAllByType(TextInput).length]).toEqual(['36 px', 0]);
    });

    describe('the open list of Width (TASK-0187, TASK-0184)', () => {
      const WINDOWS: [number, number][] = [[1024, 1365], [994, 1325], [749, 998], ...SIDEWAYS];
      // The one stand-in every View of the preset answers `measureInWindow` with.
      const native = View.prototype as unknown as {measureInWindow: jest.Mock};
      afterEach(() => native.measureInWindow.mockReset());
      const lists = () => tree.root.findAll(n => n.props.testID === 'dropDown-list' && typeof n.type !== 'string');
      const host = () => tree.root.findAll(n => typeof n.type === 'string' && !!n.props.onLayout && StyleSheet.flatten(n.props.style)?.flex === 1 && n.findAll(k => k.props.accessibilityLabel === 'Border width').length > 0)[0];
      const layHost = (width: number, height: number) => act(() => host().props.onLayout({nativeEvent: {layout: {x: 0, y: 0, width, height}}}));
      /** Opens the page in this window, with the screen saying where the control of Width is; answers where its list goes. */
      const openPage = async (width: number, height: number) => {
        windowOf(width, height);
        await open(BUTTON_COMIC_PANELS);
        fit(width, height);
        layHost(width, height);
        const at = seen(width, height).taps.find(t => t.name === 'Border width')!.at;
        native.measureInWindow.mockImplementation(function (this: {props: {style: StyleProp<ViewStyle>}}, done: (x: number, y: number, w: number, h: number) => void) {
          if (StyleSheet.flatten(this.props.style)?.flex === 1) {
            done(0, 0, width, height);
          } else {
            done(at.left, at.top, at.width, at.height);
          }
        });
        return listPlace({x: at.left, y: at.top, width: at.width, height: at.height}, {width, height}, BORDER_WIDTHS.length);
      };
      const list = () => lists()[0].findByType(ScrollView);
      const bar = () => lists()[0].findAllByType(Text).filter(t => t.props.children === '▼ More below').length;

      it.each(WINDOWS)('at %i x %i a late width is in sight when the list opens, and the bar shows while a choice is hidden', async (width, height) => {
        const place = await openPage(width, height);
        const labels = tree.root.findAllByType(DropDown).find(d => d.props.name === 'Border width')!.props.choices.map((c: {label: string}) => c.label) as string[];
        const rows = labels.length * CHOICE_HEIGHT;
        const last = labels.length - 1;
        const space = place.maxHeight - 2;
        const long = rows > space + 4;
        for (const index of [0, last - 1, last]) {
          await press('Border width');
          await press(labels[index]);
          await press('Border width');
          const start = list().props.contentOffset.y as number;
          // The chosen line is whole, and above the bar when there is one.
          expect(index * CHOICE_HEIGHT).toBeGreaterThanOrEqual(start);
          expect((index + 1) * CHOICE_HEIGHT).toBeLessThanOrEqual(start + space - (long ? MORE_BELOW_HEIGHT : 0));
          const content = rows + (long ? MORE_BELOW_HEIGHT : 0);
          const hidden = (y: number) => rows - y - space > 4;
          expect([index, bar()]).toEqual([index, long && hidden(start) ? 1 : 0]);
          if (long) {
            act(() => list().props.onScroll({nativeEvent: {contentOffset: {x: 0, y: 0}}}));
            expect(bar()).toBe(1);
            act(() => list().props.onScroll({nativeEvent: {contentOffset: {x: 0, y: content - space}}}));
            expect(bar()).toBe(0);
          }
          await press(labels[index]);
        }
      });

      it.each(WINDOWS)('at %i x %i turning the tablet closes the list and changes no value and no plan', async (width, height) => {
        await openPage(width, height);
        await press('Select all');
        await setGrid(2, 2);
        const state = () => [byLabel('Border width')!.findAllByType(Text)[0].props.children, byTestId('planned-black').length, texts().match(/Planned: [^|]*/)?.[0]];
        const before = state();
        expect(before[1]).toBeGreaterThan(0);
        await press('Border width');
        expect(lists()).toHaveLength(1);
        windowOf(height, width);
        layHost(height, width);
        fit(height, width);
        await settle();
        expect(lists()).toHaveLength(0);
        windowOf(width, height);
        layHost(width, height);
        fit(width, height);
        await settle();
        expect(lists()).toHaveLength(0);
        expect(state()).toEqual(before);
      });
    });

    it.each(SIDEWAYS)('at %i x %i every drop-down opens inside the window, wherever its row is scrolled to, and its last choice can be picked', async (width, height) => {
      windowOf(width, height);
      const looked: string[] = [];
      await visit(width, height, async page => {
        const names = tree.root.findAllByType(DropDown).map(d => d.props.name as string);
        for (const name of names) {
          const drop = tree.root.findAllByType(DropDown).find(d => d.props.name === name)!;
          const count = drop.props.choices.length;
          const found = seen(width, height).taps.find(t => t.name === name)!;
          // A row in a list can be scrolled to any height between the band and the foot of the window.
          const tops = found.listed ? [BAR_HEIGHT + bandOfLines(1), height / 2, height - found.at.height] : [found.at.top];
          for (const y of tops) {
            const place = listPlace({x: found.at.left, y, width: found.at.width, height: found.at.height}, {width, height}, count);
            const top = place.top ?? height - place.bottom! - place.maxHeight;
            expect([page, name, top >= 0, top + place.maxHeight <= height, width - place.right - place.width >= 0]).toEqual([page, name, true, true, true]);
            // Two choices or more show, and the list scrolls to the rest.
            expect(place.maxHeight).toBeGreaterThanOrEqual(2 * CHOICE_HEIGHT);
          }
          looked.push(page + ': ' + name);
        }
      });
      expect(looked.length).toBeGreaterThan(0);
      // The list itself scrolls, so the last choice of the longest one is picked from it.
      await open(BUTTON_COMIC_PANELS);
      await press('Border width');
      await press('Same as template');
      expect(byLabel('Border width')!.findAllByType(Text)[0].props.children).toBe('Same as template');
    });

    it('turning the tablet keeps the open page, what was typed and what was ticked', async () => {
      const turn = () => {
        const {width, height} = Dimensions.get('window');
        windowOf(height, width);
      };
      const titles = () => textList()[0];
      mockDevice.templateFiles = ['Strip'];
      await open(BUTTON_COMIC_PANELS);
      const turned = async (field?: string) => {
        const before = [titles(), field && numberOf(field)];
        for (let i = 0; i < 2; i++) {
          turn();
          await settle();
          expect([titles(), field && numberOf(field)]).toEqual(before);
        }
        turn();
      };
      await press('Help');
      await turned();
      await back();
      await press('Draw on layer');
      await press('+ New layer');
      const layerName = openField(tree.root, 'Layer name');
      act(() => layerName.props.onChangeText('Mine'));
      await turned('Layer name');
      await press('Back');
      await openSetUp();
      await typeNumber('Top margin', '130');
      await turned('Top margin');
      await back();
      await press('Panel layers');
      await turned();
      await back();
      await press('Templates');
      await act(async () => {
        byLabel('Strip')!.props.onLongPress();
      });
      await press('Rename');
      const renamed = openField(tree.root, 'Rename the template');
      act(() => renamed.props.onChangeText('Page'));
      await turned('Rename the template');
      await act(async () => {
        tree.root.findAllByType(Pressable).filter(p => p.props.accessibilityLabel === 'Cancel').pop()!.props.onPress();
      });
      await turned();
      expect(byLabel('Strip')!.props.accessibilityState.checked).toBe(true);
      await press('Cancel');
      await press('New');
      const named = openField(tree.root, 'Name');
      act(() => named.props.onChangeText('Sheet'));
      await press(PANELS_TICK);
      await turned('Name');
      expect(byLabel(PANELS_TICK)!.props.accessibilityState.checked).toBe(false);
      await press('Cancel');
      await back();
      await press('Layout');
      await turned();
      await back();
      await press('Select all');
      await press('Clear drawing');
      await turned();
    });

    // ---- Where a list stands (TASK-0187) -------------------------------------------------------------------------------

    const SIX: [number, number][] = [[1024, 1365], [994, 1325], [749, 998], ...SIDEWAYS];
    /** The ScrollView of the page's ListWindow, which is the one with empty room under its last row; none when nothing scrolls. */
    const pageList = () => tree.root.findAllByType(ScrollView).find(s => StyleSheet.flatten(s.props.contentContainerStyle)?.paddingBottom === MORE_BELOW_HEIGHT);
    const scrollToOf = () => (pageList()!.instance as unknown as {scrollTo: jest.Mock}).scrollTo;
    const barShows = () => textList().includes('▼ More below');
    /** Gives the list the heights `measure` works out for it, and answers how far it can be scrolled. */
    const layList = (width: number, height: number) => {
      const found = seen(width, height);
      const at = found.ids.find(i => i.name === 'scroll')!.at;
      const bottom = Math.max(...[...found.taps, ...found.texts, ...found.ids].filter(n => n.listed).map(n => n.at.top + n.at.height));
      const content = Math.ceil(bottom - at.top) + MORE_BELOW_HEIGHT;
      act(() => pageList()!.props.onLayout({nativeEvent: {layout: {x: 0, y: 0, width: at.width, height: at.height}}}));
      act(() => pageList()!.props.onContentSizeChange(at.width, content));
      return Math.max(0, content - Math.floor(at.height));
    };
    const scrollList = (y: number) => act(() => pageList()!.props.onScroll({nativeEvent: {contentOffset: {x: 0, y}}}));
    /** Lays the list out again and answers the places it was asked to go to. */
    const askedAfterLaying = (width: number, height: number) => {
      scrollToOf().mockClear();
      layList(width, height);
      return scrollToOf().mock.calls.map(c => c[0]);
    };
    const goesTo = (y: number) => [{x: 0, y, animated: false}];
    const leftBy = async (page: string) => {
      if (page === 'Clear drawing') {
        await press('Select all');
      }
      if (page === 'Page set-up') {
        await openSetUp();
      } else {
        await press(page);
      }
    };

    it.each(SIX)('at %i x %i going back to the working page shows it where it was left, from every page behind it, and a new opening starts at the top', async (width, height) => {
      windowOf(width, height);
      mockDevice.templateFiles = ['Strip'];
      mockDevice.elements = [...PAGE, ink(20, 0, {x: 300, y: 300}, {x: 400, y: 400})];
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      if (width >= 1024) {
        expect(pageList()).toBeUndefined();
        return;
      }
      const end = layList(width, height);
      // On an A5 X upright the page fits, so a row of keyboard room stands for the rows of a long warning.
      if (end === 0) {
        act(() => {
          DeviceEventEmitter.emit('keyboardDidShow', {endCoordinates: {height: 300, screenY: height - 300, screenX: 0, width}});
        });
      }
      const y = Math.min(150, layList(width, height));
      expect(y).toBeGreaterThan(0);
      for (const page of ['Help', 'Draw on layer', 'Panel layers', 'Page set-up', 'Templates', 'Layout', 'Clear drawing']) {
        scrollList(y);
        await leftBy(page);
        // The page behind starts at its top.
        if (pageList()) {
          expect([page, askedAfterLaying(width, height)]).toEqual([page, []]);
        }
        await back();
        fit(width, height);
        if (end === 0) {
          // The keyboard is away again after going back, and the page fits: the list goes to its new end.
          act(() => {
            DeviceEventEmitter.emit('keyboardDidShow', {endCoordinates: {height: 300, screenY: height - 300, screenX: 0, width}});
          });
        }
        expect([page, askedAfterLaying(width, height)]).toEqual([page, goesTo(y)]);
      }
      // The plugin stays loaded between openings, also when the working page was on the screen.
      scrollList(y);
      const before = pageList()!.instance;
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      expect(pageList()!.instance).not.toBe(before);
      expect(askedAfterLaying(width, height)).toEqual([]);
      // And when another page was on the screen as the plugin was opened anew.
      scrollList(10);
      await press('Help');
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      expect(askedAfterLaying(width, height)).toEqual([]);
    });

    it.each(SIX)('at %i x %i every list shows the bar while a row is hidden, and at its end the bar is gone', async (width, height) => {
      windowOf(width, height);
      const hidden: string[] = [];
      await visit(width, height, page => {
        if (!pageList()) {
          return;
        }
        const end = layList(width, height);
        // The list ends with empty room the height of the bar; with only that out of sight, no row is hidden and no bar shows.
        const hiddenRows = end > MORE_BELOW_HEIGHT;
        expect([page, barShows()]).toEqual([page, hiddenRows]);
        scrollList(end);
        expect([page, barShows()]).toEqual([page, false]);
        if (end > 0) {
          hidden.push(page);
        }
      });
      // Help is longer than every window, so the bar was looked at.
      expect(hidden).toContain('help');
    });

    it('turning a Nomad keeps the list of the working page inside its new length, and turning an A5 X takes it away and brings it back where it was', async () => {
      const laid = async (width: number, height: number) => {
        windowOf(width, height);
        await settle();
        fit(width, height);
        const end = layList(width, height);
        // The list waits for the second height before it lowers its place.
        await wait(150);
        return end;
      };
      windowOf(749, 998);
      await open(BUTTON_COMIC_PANELS);
      const long = await laid(749, 998);
      const list = pageList()!.instance;
      scrollList(long);
      const short = await laid(998, 749);
      expect(pageList()!.instance).toBe(list);
      expect(barShows()).toBe(long < short);
      // Where it stands now, going back shows it.
      await press('Help');
      await back();
      fit(998, 749);
      expect(askedAfterLaying(998, 749)).toEqual(goesTo(Math.min(long, short)));

      await laid(994, 1325);
      await press('Horizontal line');
      act(() => {
        DeviceEventEmitter.emit('keyboardDidShow', {endCoordinates: {height: 300, screenY: 1025, screenX: 0, width: 994}});
      });
      layList(994, 1325);
      scrollList(120);
      windowOf(1325, 994);
      await settle();
      expect(pageList()).toBeUndefined();
      windowOf(994, 1325);
      await settle();
      fit(994, 1325);
      act(() => {
        DeviceEventEmitter.emit('keyboardDidShow', {endCoordinates: {height: 300, screenY: 1025, screenX: 0, width: 994}});
      });
      expect(askedAfterLaying(994, 1325)).toEqual(goesTo(120));
      // The waiting line button is kept, and the pen still keeps the list still.
      expect(byLabel('Horizontal line')!.props.accessibilityState.selected).toBe(true);
      expect(byTestId('pen-layer')[0].props.onResponderGrant({nativeEvent: {locationX: 50, locationY: 50, pageX: 80, pageY: 200, timestamp: 0}})).toBe(true);
    });

    it('a pen that is down while the tablet turns plans nothing, and so does a held grip', async () => {
      windowOf(1365, 1024);
      await open(BUTTON_COMIC_PANELS);
      const event = (x: number, y: number) => ({nativeEvent: {locationX: x, locationY: y, pageX: x, pageY: y, timestamp: 0}});
      const planned = () => byTestId('planned-black').length;
      await press('Vertical line');
      const before = planned();
      const layer = () => byTestId('pen-layer')[0];
      act(() => {
        layer().props.onResponderGrant(event(200, 100));
      });
      windowOf(1024, 1365);
      await settle();
      layOut();
      await act(async () => {
        layer().props.onResponderRelease(event(200, 100));
      });
      await settle();
      await nothingDue();
      expect(planned()).toBe(before);
      expect(byTestId('line-grip')).toHaveLength(0);
      // Turned back, a line is planned as always; its grip is then held while the tablet turns.
      windowOf(1365, 1024);
      await settle();
      layOut();
      await act(async () => {
        layer().props.onResponderGrant(event(200, 100));
        layer().props.onResponderRelease(event(200, 100));
      });
      await settle();
      await nothingDue();
      const grip = () => byTestId('line-grip')[byTestId('line-grip').length - 1];
      const lines = () => JSON.stringify(byTestId('planned-black').map(v => v.props.style));
      const held = lines();
      expect(planned()).toBeGreaterThan(before);
      act(() => {
        grip().props.onResponderGrant(event(28, 28));
      });
      windowOf(1024, 1365);
      await settle();
      layOut();
      await act(async () => {
        grip().props.onResponderRelease(event(128, 28));
      });
      await settle();
      await nothingDue();
      expect(lines()).toBe(held);
      // The plan, the selected line and the chosen way stay through a turn each way.
      await press('Template');
      const chosen = () => [chosenPanels(), byTestId('line-grip').length, planned()];
      const before2 = chosen();
      expect(before2[1]).toBeGreaterThan(0);
      for (const [width, height] of [[1365, 1024], [1024, 1365]]) {
        windowOf(width, height);
        await settle();
        layOut();
        expect(chosen()).toEqual(before2);
      }
      await press('Layer');
    });

    // TASK-0213: the Supernote shows every grey as black while a text box is on the screen, so there is none unless typed in.
    it.each(SIX)('at %i x %i no page has a text box while nobody types; the box to rename has one until its keyboard closes', async (width, height) => {
      windowOf(width, height);
      const boxes = () => tree.root.findAllByType(TextInput).length;
      const seenPages: string[] = [];
      await visit(width, height, async page => {
        seenPages.push(page);
        if (page === 'rename') {
          expect([page, boxes()]).toEqual([page, 1]);
          act(() => {
            DeviceEventEmitter.emit('keyboardDidShow', {endCoordinates: {height: 300, screenY: height - 300, screenX: 0, width}});
            DeviceEventEmitter.emit('keyboardDidHide', {});
          });
        }
        expect([page, boxes()]).toEqual([page, 0]);
      });
      expect(seenPages).toEqual(expect.arrayContaining(['working', 'set-up', 'new template', 'templates', 'rename', 'layer, new']));
    });

    it.each([[1024, 1365], [994, 1325], [749, 998]])('at %i x %i every page stands where 1.0.0 had it or where a decision since moved it, to the unit', async (width, height) => {
      const fs = require('fs');
      const file = __dirname + '/uprightPlaces/' + width + 'x' + height + '.json';
      windowOf(width, height);
      const now: Record<string, string> = {};
      await visit(width, height, page => {
        now[page] = placesOf(width, height);
      });
      mockDevice.pageSize = {width: 2560, height: 1920};
      await open(BUTTON_COMIC_PANELS);
      fit(width, height);
      now['working, wide page'] = placesOf(width, height);
      const picture = wholeAt('working, wide page', width, height).places.picture;
      expect(Math.abs(picture.width / picture.height - 2560 / 1920)).toBeLessThan(0.01);
      if (process.env.WRITE_UPRIGHT_PLACES) {
        fs.mkdirSync(__dirname + '/uprightPlaces', {recursive: true});
        fs.writeFileSync(file, JSON.stringify(now, null, 1) + '\n');
      }
      expect(now).toEqual(JSON.parse(fs.readFileSync(file, 'utf8')));
      expect(byTestId('column-line')).toHaveLength(0);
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
      // The merged panel; the other panel keeps the width it has.
      const lines = laidIn(200, 200, 1700, 1000);
      expect(lines.length).toBeGreaterThan(0);
      expect(lines.every(l => l.units === LINE_WIDTHS.find(w => w.size === 1.0)!.units)).toBe(true);
      await drawClosed();
      await open(BUTTON_COMIC_PANELS);
      expect(shown()).toBe(DEFAULT_BORDER_WIDTH.label);
    });

    it('"Same as template" shows in the box, is not kept for the next page, and a Grid states the width it falls back to (TASK-0031)', async () => {
      // The user's lines with the width the Supernote gives for them.
      mockDevice.elements = PAGE.map(e => ({...e, widthPx: 6}));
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
      expect(byTestId('planned-white')).toHaveLength(4);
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
      // The rows of a line: its selected point and its angle (TASK-0205, TASK-0206).
      expect(rows()).toEqual([['Selected', '−', '–', '+'], ['Angle', '−', '–', '+']]);
      expect(byTestId('tool-row').map(r => boxOf(r).opacity)).toEqual([0.4, 0.4]);
      expect(['Selected −', 'Selected +', 'Angle −', 'Angle +'].map(off)).toEqual([true, true, true, true]);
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
    const nameBox = () => fieldNamed(tree.root, 'Layer name');
    const type = (name: string) => {
      const box = openField(tree.root, 'Layer name');
      act(() => box.props.onChangeText(name));
    };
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
      expect([title(), ticked(), fieldValue(tree.root, 'Layer name')]).toEqual(['Layer', ['+ New layer'], 'Panels 2']);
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
      // The band warns that the old lines lie on another layer; the merge is still planned.
      expect(texts()).toContain('Undo cannot take this Draw back: old lines are on another layer.');
    });

    it('a page with no layer called "Panels" starts on a new layer of that name, and the next opening starts with the next free name again', async () => {
      mockDevice.layers = [{layerId: 0, name: 'Main Layer'}, {layerId: -1, name: 'Background Layer'}];
      await open(BUTTON_COMIC_PANELS);
      expect(shown()).toBe('Panels');
      await press('Draw on layer');
      expect([listed(), ticked(), fieldValue(tree.root, 'Layer name')]).toEqual([['Main Layer', '+ New layer'], ['+ New layer'], 'Panels']);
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
    // Draw lays every border of every panel again: the halves of A, its right half joined to B, and C.
    const uprights = (lo: number, hi: number) => replaced().lines.filter(l => !l.white && Math.abs(l.a.x - l.b.x) < 2 && l.a.x >= lo && l.a.x <= hi && (l.a.y + l.b.y) / 2 < 1100).map(l => Math.round(l.a.x)).sort((a, b) => a - b);
    // The new cut in A; nothing stands in the gap between its right half and B, which are one panel now.
    expect(uprights(440, 560)).toEqual([477, 525]);
    expect(uprights(780, 870)).toEqual([]);
    expect(laidIn(526, 200, 1700, 1000).filter(l => Math.abs(l.a.y - l.b.y) < 2 && Math.abs(l.a.x - l.b.x) > 1000)).toHaveLength(2);
    const {opts} = mockDevice.draws[0];
    expect((opts as unknown as {clears: unknown[]}).clears).toHaveLength(1);
    expect(opts).toMatchObject({layer: {kind: 'existing', layerId: 2}});
    expect(takenRefs(0).sort()).toEqual([40, 41, 42, 43]);
  });

  describe('the plan is worked out again (TASK-0058)', () => {

    it('other ticks with lines planned: "Working it out…" shows first, and Undo then gives back the plan, the selection and the ticks', async () => {
      await open(BUTTON_COMIC_PANELS);
      const before = await panelLayersShown();
      expect(before).toContain('Main Layer');
      await tap(A);
      await tap(B);
      await press('Merge');
      await press('Panel layers');
      let frames = holdFrames();
      await press('Main Layer');
      expect(texts()).toContain(WORKING_OUT_MESSAGE);
      // A press while it waits for the screen does nothing.
      await press('Sketch');
      frames.release();
      await searchDone();
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      await back();
      expect(await panelLayersShown()).not.toContain('Main Layer');
      expect(await panelLayersShown()).not.toContain('Sketch');
      // The merged panels are not on the page without their layers, so the merge is dropped.
      expect(texts()).not.toContain('Planned: 1 merge');
      // The plan before the press holds its own reading of the page, so it is back at once.
      await press('Undo');
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      expect(await panelLayersShown()).toBe(before);
      expect(texts()).toContain('2 panels selected');
      expect(texts()).not.toContain('Planned');
      expect(off('Undo')).toBe(true);
    });

    it('with nothing planned, other ticks show at once and nothing is written to the log', async () => {
      await open(BUTTON_COMIC_PANELS);
      for (let i = 0; i < 2; i++) {
        await press('Panel layers');
        await press('Main Layer');
        expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
        await back();
        expect((await panelLayersShown()).includes('Main Layer')).toBe(i === 1);
      }
    });

    it('another margin with lines planned shows it too', async () => {
      await open(BUTTON_COMIC_PANELS);
      const margin = () => numberOf('Top margin');
      await openSetUp();
      const start = margin();
      await back();
      await tap(A);
      await tap(B);
      await press('Merge');
      await openSetUp();
      await typeNumber('Top margin', '60 px');
      await searchDone();
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      expect(margin()).toBe('60 px');
      await back();
      expect(texts()).toContain('Planned: 1 merge');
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
      for (const name of ['Vertical gap', 'Horizontal gap']) {
        await typeNumber(name, '48 px');
      }
      expect([value('Border width'), framed(), value('Vertical gap')]).toEqual(['0.5', ['Black'], '48 px']);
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
      await typeNumber('Vertical gap', '96 px');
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
      await typeNumber('Vertical gap', '12 px');
      await searchDone();
      expect(texts()).toContain(GAP_TOO_NARROW_MESSAGE);
      expect([value('Vertical gap'), value('Border width')]).toEqual(['96 px', '1.5']);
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
      // The line between the two parts is taken, so a grip or a number moves it.
      await tap({x: 500, y: 600});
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
      expect((mockDevice.draws[0].opts as unknown as {clears: unknown[]}).clears).toEqual([expect.objectContaining({count: 2, layerIds: [0]})]);
    });


    it('a refused move says why and leaves the plan, and Undo has nothing new to take back', async () => {
      withThreeStrokes();
      await splitAndClear();
      // After quick working-outs the move is worked out at once, with no "Working it out…" first (TASK-0085).
      await moveTo(210);
      expect(texts()).not.toContain(WORKING_OUT_MESSAGE);
      await searchDone();
      expect(texts()).toContain(moveTooNarrowLine(MIN_PANEL_PX));
      expect(texts()).toContain('1 to clear');
      await press('Undo');
      expect(byTestId('clear-count')).toHaveLength(0);
    });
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
    await press('Panel layers');
    for (const name of ticked) {
      await press(name);
    }
    await back();
    expect(texts()).toContain(NOTHING_TICKED_MESSAGE);
    await tap(A);
    expect(shades()).toBe(0);
    expect(['Grid', 'Merge', 'Clear drawing', 'Draw', 'Select all'].map(off)).toEqual([true, true, true, true, true]);
    // The ticks are remembered from one opening to the next, so the test puts them back.
    await press('Panel layers');
    for (const name of ticked) {
      await press(name);
    }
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
    /** The row of the selected point of the line; it shows "–" while no line is selected (TASK-0205). */
    const numbers = () => byTestId('tool-row').filter(n => !n.findAllByType(Text).some(t => t.props.children === '–' || t.props.children === 'Angle')).map(n => n.findAllByType(Text).map(t => t.props.children)).map(([name, , value]) => name + ' ' + value);
    /** Touches a grip and lets go: its point is then the selected one. */
    const touchGrip = async (name: string) => {
      const g = () => grip(name).props as Moves;
      act(() => g().onResponderGrant(at(300, 300)));
      act(() => g().onResponderRelease(at(300, 300)));
      await settle();
    };
    /** Where both ends of the selected line lie, each read by selecting it; the middle is selected again after. */
    const ends = async () => {
      const out: string[] = [];
      for (const name of grips().slice(0, 2)) {
        await touchGrip(name);
        out.push(name + numbers()[0].slice('Selected'.length));
      }
      await touchGrip('Middle of the line');
      return out;
    };
    /** The angle the label beside the line shows. */
    const angle = () => 'Angle ' + String(byTestId('line-label')[0].findAllByType(Text)[0].props.children).split('   ')[1];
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
      expect(planned().level).toEqual([578, 578, 626, 626]);
      expect(texts()).toContain('The line is in the middle.');
      expect(texts()).toContain('No panel selected');
      expect([numbers(), angle()]).toEqual([['Selected 602 px'], 'Angle 0°']);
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
      });
      expect(planned().upright).toEqual([556, 604]);
      expect([await ends(), angle()]).toEqual([['Top end 580 px', 'Bottom end 580 px'], 'Angle 0°']);
      await drag('Bottom end', 60, 0);
      expect(await ends()).toEqual(['Top end 580 px', 'Bottom end 640 px']);
      expect(dashes().some(d => 'transform' in d)).toBe(true);
      await press('Undo');
      expect([await ends(), angle()]).toEqual([['Top end 580 px', 'Bottom end 580 px'], 'Angle 0°']);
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
      // The level lines are the cut; the upright sides of the four panels it made are drawn beside them.
      expect(planned().level).toEqual([578, 578, 626, 626]);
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
      const columnNumbers = () => byTestId('tool-row').filter(n => !n.findAllByType(Text).some(t => t.props.children === 'Angle')).map(n => n.findAllByType(Text).map(t => t.props.children)).map(([name, , value]) => name + ' ' + value);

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
          const lines = replaced(mockDevice.draws.length - 1).lines;
          return lines.map(l => [l.a, l.b].map(p => Math.round(p.x) + ',' + Math.round(p.y)).join(' ') + ' ' + l.penColor + ' ' + l.units + (l.white ? ' white' : '')).sort();
        };

        await planAndHold();
        const before = blackLines();
        expect(rows.map(r => cutX(before, r).length)).toEqual(rows.map(() => 2));
        within(mine);
        // The number column is that of the held part: its ends lie in the row.
        // The two pages round the middle of the cut a pixel apart.
        const near = (name: string, at: number) => expect.stringMatching(new RegExp('^' + name + ' (' + at + '|' + (at + 1) + ') px$'));
        expect([...columnNumbers(), ...(await ends())]).toEqual([near('Selected', 960), near('Top end', 960), near('Bottom end', 960)]);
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
      const plans = [
        ...(['addLine', 'addRequest', 'changeRequests', 'insertAfter'] as const).map(name => jest.spyOn(outlinePlan, name)),
        jest.spyOn(outlineHeld, 'changeHeld'),
      ];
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
      // The grey line ends at the inner edge of the bottom border of box C.
      expect(Math.max(...ys.map(y => y[1]))).toBeGreaterThanOrEqual(1980);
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
      // Only the top and bottom borders of the two panels the Vertical line made: the lift outside added no level line.
      expect(planned().level).toEqual([202, 202, 1002, 1002]);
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
      expect(planned().level).toEqual([578, 626]);
      expect(texts()).toContain('The line is in the middle.');
    });

    it('while a grip is dragged the old line is out of sight, a grey line shows the new place with Snap\'s angle, nothing is worked out until the lift, and the grey line stays while it is (TASK-0086)', async () => {
      await addInA();
      await press('Snap');
      expect(chosen('Snap')).toBe(true);
      const before = dashes();
      const count = counting();
      const g = () => grip('Bottom end').props as Moves;
      // The bottom end 20 px to the right: the middle of the panel there pulls it, a place before a round angle (TASK-0204),
      // and measured in steps of 4 px that middle lies 2 px right of the line: all but straight.
      act(() => g().onResponderGrant(at(300, 300)));
      act(() => g().onResponderMove(at(310, 300)));
      // Only the moving line shows (TASK-0139).
      expect(before.length).toBeGreaterThan(0);
      expect(dashes()).toEqual([]);
      expect(penPlaces().x).toEqual([501]);
      // Snapped: solid black, with the thin line at the place (TASK-0118).
      expect(byTestId('pen-solid')).toHaveLength(1);
      expect(byTestId('pen-guide')).toHaveLength(1);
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
      expect(await ends()).toEqual(['Top end 500 px', 'Bottom end 620 px']);
    });

    it('a grip that is only touched moves nothing, and where grips overlap the one nearest the touch is dragged', async () => {
      await addInA();
      jest.mocked(console.log).mockClear();
      await drag('Middle of the line', 8, 0);
      // The square of the middle grip, touched so far down that the bottom end is nearer.
      const middle = grip('Middle of the line').props as Moves;
      act(() => middle.onResponderGrant(at(300, 300, 28, 28 + 150)));
      act(() => middle.onResponderRelease(at(330, 300)));
      await settle();
      await searchDone();
      expect(await ends()).toEqual(['Top end 500 px', 'Bottom end 560 px']);
    });

    it('− and + move the selected point of the line by 1 px, and Merge takes it off the page, and Redo does it again', async () => {
      await addInA();
      // A line that has just been added starts with its middle (TASK-0205).
      await pressThen('Middle of the line +');
      expect(numbers()).toEqual(['Selected 501 px']);
      await press('Undo');
      await touchGrip('Top end');
      await pressThen('Top end +');
      expect(await ends()).toEqual(['Top end 501 px', 'Bottom end 500 px']);
      expect(off('Merge')).toBe(false);
      await pressThen('Merge');
      expect([byTestId('planned-black').length, grips(), off('Merge')]).toEqual([0, [], true]);
      await press('Undo');
      await pressThen('Redo');
      expect([byTestId('planned-black').length, grips()]).toEqual([0, []]);
      await press('Undo');
      expect(await ends()).toEqual(['Top end 501 px', 'Bottom end 500 px']);
    });

    it('a tap on a drawn border selects it; a refused move leaves it in place and says why; a move is planned and goes to Draw', async () => {
      await open(BUTTON_COMIC_PANELS);
      await snapOff();
      await tap({x: 824, y: 600});
      expect(grips()).toEqual(['Top end', 'Bottom end', 'Middle of the line']);
      expect(texts()).toContain('No panel selected');
      const before = dashes();
      const place = () => parseInt(numbers()[0].slice('Selected '.length), 10);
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
      const moved = place();
      await press('Draw');
      // Draw lays the moved border where the page shows it.
      expect(replaced().lines.filter(l => !l.white && Math.abs(l.a.x - l.b.x) < 2 && Math.abs(l.a.x - moved) <= 30).length).toBeGreaterThan(0);
    });

    it('an outer border has three grips, and − and + on one end slant it, and Undo takes the slant back (TASK-0105)', async () => {
      await open(BUTTON_COMIC_PANELS);
      await tap({x: 200, y: 600});
      expect(grips()).toEqual(['Top end', 'Bottom end', 'Middle of the line']);
      await touchGrip('Top end');
      expect([off('Top end +'), off('Top end −'), off('Merge')]).toEqual([false, false, false]);
      // Merge takes no outer border off: there is no panel beyond it (TASK-0111).
      await press('Merge');
      await searchDone();
      expect([texts().includes(OUTER_LINE_MESSAGE), texts().includes('Planned: '), grips()]).toEqual([true, false, ['Top end', 'Bottom end', 'Middle of the line']]);
      const start = await ends();
      await touchGrip('Top end');
      await pressThen('Top end +');
      const slanted = await ends();
      expect([slanted[0] === start[0], slanted[1]]).toEqual([false, start[1]]);
      expect(texts()).toContain('Planned: ');
      await press('Undo');
      expect([await ends(), angle()]).toEqual([start, 'Angle 0°']);
    });

    it('the points of a held line: the middle is selected first; a tap or a drag selects one, shown large and black; − and + move it by 1 px (TASK-0205)', async () => {
      await addInA();
      /** The size of each point's dot, and which one is selected, in the order of the grips. */
      const dots = () => byTestId('line-grip-dot').map(d => boxOf(d).width);
      const selected = () => tree.root.findAll(n => typeof n.type === 'string' && n.props.testID === 'line-grip').map(g => !!g.props.accessibilityState.selected);
      const label = () => String(byTestId('line-label')[0].findAllByType(Text)[0].props.children);
      expect([grips(), selected(), dots()]).toEqual([['Top end', 'Bottom end', 'Middle of the line'], [false, false, true], [18, 18, 36]]);
      await touchGrip('Bottom end');
      expect([selected(), dots(), numbers()]).toEqual([[false, true, false], [18, 36, 18], ['Selected 500 px']]);
      await drag('Top end', 60, 0);
      expect([selected(), numbers()]).toEqual([[true, false, false], ['Selected 560 px']]);
      // The label beside the line shows the same number, and the angle that comes along.
      const before = label();
      expect(before).toMatch(/^560 px {3}\S+°$/);
      expect(byTestId('line-label')[0].props.pointerEvents).toBe('none');
      for (let i = 0; i < 10; i++) {
        await pressThen('Top end +');
      }
      expect(numbers()).toEqual(['Selected 570 px']);
      expect(label()).toMatch(/^570 px {3}\S+°$/);
      expect(label().split('   ')[1]).not.toBe(before.split('   ')[1]);
      expect(await ends()).toEqual(['Top end 570 px', 'Bottom end 500 px']);
      await touchGrip('Top end');
      await press('Undo');
      expect(await ends()).toEqual(['Top end 569 px', 'Bottom end 500 px']);
    });

    it('− and + of Angle turn the line to the next whole degree: a selected end moves and the other stays, the middle stays with the middle selected, and one Undo takes back one tap (TASK-0206)', async () => {
      await addInA();
      const turned = () => String(byTestId('tool-row')[1].findAllByType(Text)[2].props.children);
      const start = await ends();
      expect(turned()).toBe('0°');
      // With the middle selected both ends move, one to each side.
      await pressThen('Angle +');
      const middle = (await ends()).map(e => Number(e.split(' ')[2]));
      expect([turned(), numbers()]).toEqual(['1°', ['Selected 500 px']]);
      expect(middle[0]).toBeLessThan(500);
      expect(middle[1]).toBeGreaterThan(500);
      await press('Undo');
      for (const [name, stays] of [['Top end', 1], ['Bottom end', 0]] as const) {
        await touchGrip(name);
        await pressThen('Angle +');
        expect(turned()).toBe('1°');
        const now = await ends();
        expect([now[stays], now[1 - stays] === start[1 - stays]]).toEqual([start[stays], false]);
        await press('Undo');
        expect([await ends(), turned()]).toEqual([start, '0°']);
      }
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
      const start = parseInt(numbers()[0].slice('Selected '.length), 10);
      const lines = planned().upright;
      for (const moved of [40, 80]) {
        await drag('Middle of the line', 40, 0);
        expect(numbers()).toEqual([`Selected ${start + moved} px`]);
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
      expect(numbers()[0]).toBe('Selected 380 px');
      expect(texts()).toContain('1 panel selected');
      expect(left()).toBeLessThan(360);
      expect(left()).toBeGreaterThan(300);
    });

    it('a tap on the border between two L shapes says why it is not selected', async () => {
      const shape = (ref: number, points: Point[]) => points.map((p, i) => ({...line(ref + i, 0, p, points[(i + 1) % points.length]), widthPx: 6}));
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
      expect(takenRefs(0)).toEqual([40, 41, 42, 43, 50, 51, 52, 53]);
      expect(replaced().lines.some(l => l.white)).toBe(false);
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

    it('a page updated with its new template opens with the template ticked again; after a page added from a saved template its ticks stay', async () => {
      mockDevice.pageIndex = 15;
      mockDevice.templateFiles = ['Strip'];
      mockDevice.added = [];
      mockDevice.templates = [];
      await open(BUTTON_COMIC_PANELS);
      const before = await panelLayersShown();
      await press('Start again');
      await splitInTwo();
      const unticked = await panelLayersShown();
      expect(unticked).not.toBe(before);
      await press('Templates');
      await press('Strip');
      expect(mockDevice.added).toHaveLength(1);
      await back();
      await open(BUTTON_COMIC_PANELS);
      expect(await panelLayersShown()).toBe('Panels');
      await press('Start again');
      await splitInTwo();
      await press('Template');
      await press('Draw');
      expect(mockDevice.templates).toEqual(['update']);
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
      await press(UPRIGHT_LAYOUTS[1].label);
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
    await tap(A);
    expect(shades()).toBeGreaterThan(0);
  });

  it('with no picture an empty page still shows its edge and the margin lines', async () => {
    mockDevice.picture = null;
    mockDevice.elements = [];
    await open(BUTTON_COMIC_PANELS);
    expect(texts()).toContain('could not be shown');
    expect(byTestId('page-outline')).toHaveLength(1);
    expect(['top', 'left', 'bottom', 'right'].map(side => byTestId('margin-' + side).length)).toEqual([1, 1, 1, 1]);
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
    // The page is read into panels in the next idle moment.
    await searchDone();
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
      expect(save.laid).toBeGreaterThan(0);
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
    // The page is read into panels in the next idle moment, and is usable after it.
    await searchDone();
    expect(mockDevice.calls.filter(c => c.startsWith('readTemplateFacts'))).toEqual(['readTemplateFacts 1']);
    await setDrawAs('Layer');
    (globalThis as {testStore?: Store}).testStore!.changed('drawAs');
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
    await act(async () => {
      grips().onMoved('middle', {x: 860, y: grips().held.ends[0].y + 200});
    });
    await settle();
    await nothingDue();
    expect(Math.abs(grips().held.ends[0].x - 860)).toBeLessThan(30);
    expect(grips().held.pieces).toHaveLength(2);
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

