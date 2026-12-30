/**
 * A line across rectangles of this plugin's own lines, worked out on kept panel outlines instead of on the page's cells
 * (FEAT-0011, TASK-0081, part a). The page is read once: the ink that is not this plugin's level or upright lines stays as
 * cells (`fixed`), and each of this plugin's lines, on the page or planned, is kept as a line with its width. After each
 * step the panels are kept as rectangles: who drew each side, where it lies and how wide it is. A line cuts each crossed
 * rectangle into two by geometry, and no walls are painted and no panel is filled for it.
 *
 * One cell can still be asked for (`wallAt`): the read ink, or a band of cells under one of this plugin's lines, as
 * `applyPageStrokes` would paint it. That answers the walk across a border to the panel beyond it, and checks that a new
 * rectangle's cells are closed all round.
 *
 * Where the outlines cannot tell, or where their plain answer could differ from what the cells give, the step is worked
 * out on the cells as before and the reason is counted (`cutFallbacks`). Nothing here calls the device.
 */
import {
  BORDER_MAX_CELLS,
  GAP_RUN_MAX_PX,
  WHITE_MARK_PAD_PX,
  borderAt,
  crossesPanel,
  edgePoint,
  frameOn,
  insideMargin,
  isNewPage,
  ownLinesNow,
  ownSides,
  panelToSplit,
  plannedLines,
  quadOwnSides,
  removedPageLines,
  findPanelsBy,
  keepCore,
  knowNewPage,
  MIN_PANEL_PX,
  MERGE_REACH_PX,
  OWN_SIDE_REACH_PX,
  SLANT_REACH_CELLS,
  reportSlantReadsTo,
  type SlantReads,
  MIN_STRETCH_CELLS,
  connectedPanels,
  onOwnLines,
  outOf,
  sideMiddle,
  spanOf,
  quadOfCutPiece,
  quadOfFrame,
  slantedLinesNow,
  withWallsMaker,
  FRINGE_CELLS,
  type Frame,
  type FrameSide,
  type PlannedLine,
  type InfLine,
  type LineChange,
  type LineFacts,
  type OwnLine,
  type PageLines,
  type PanelToSplit,
  type PlanContext,
  type PlannedChange,
  type SelectedPanel,
  type Side,
  type SlantedLine,
  type SnapFacts,
  type Span,
} from './edits';
import type {Point, Rect, Size} from './geometry';
import type {InkPixels} from './inkPixels';
import {findPanel} from './openSpaces';
import {columnEnds, countOnRow, markBox, markRuns, runsOf, type RegionRuns} from './regionRuns';
import type {PanelFind} from './panels';
import type {Margins} from './layouts';
import {DARK_GROW_CELLS, WHITE_GROW_CELLS, cellOf, nearestEmptyCell, strokeGrowCells, type CellGrid} from './pixels';

/** The page as the plan reads it: its walls without planned lines, this plugin's lines on it and the template's ink. */
export type OutlinePage = {walls: CellGrid; lines: PageLines | null; ink?: InkPixels | null};

/** Which request made a panel: the request's id, which of its panels was cut (from 0) and the piece (1 or 2). */
export type Origin = {request: number; panel: number; piece: number};

/** A box of cells, first and last column and row, both kept. */
type CellRect = {c0: number; c1: number; r0: number; r1: number};

/**
 * One kept panel. `rect` is set when its cells are a full rectangle with no ink inside; else `region` holds its cells.
 * `known` is the panel measured for a split, as `panelToSplit` gives it, or null when the outlines cannot say. `ok`
 * is true when a line may cut it on outlines: a rectangle whose every side is one of this plugin's level or upright lines,
 * or lies at the edge of the page with no border. `origin` names the request that made it; null for a panel of the page
 * as read. `unnamed` is set on a panel measured from a step's walls whose name the kept panels before that step cannot
 * tell, so its name is asked of the cells.
 */
export type KeptRect = {rect: CellRect | null; region: CellGrid | null; bounds: Rect; rects: Rect[]; known: PanelToSplit | null; ok: boolean; origin: Origin | null; lineage: string[]; space?: number; acrossChanged?: true; unnamed?: true};

/**
 * What the page was read into once: the ink that stays, the spaces of the page, and its panels. After a step worked out on
 * the cells, the kept panels are measured again from that step's walls (`stateOnWalls`): their base has the spaces of those
 * walls, and `unnamed` when the panels before that step were not kept, so a piece named by an earlier request is not known.
 */
type PageBase = {page: OutlinePage; fixed: CellGrid; label: Int32Array; outer: boolean[]; panels: KeptRect[]; unnamed?: true};

/**
 * The cells one line covers, as `paintStrokes` paints it: a black line of this plugin sets them, a white mark clears them.
 * `line` is the black line's place in `CutState.lines`, or -1 for a white mark. A slanted line (TASK-0081, part d) covers
 * one run of cells on each row of its box: `runs` holds the first and last column of each, from row `r0` down.
 */
type Band = BandCells & {white: boolean; line: number};

/** The cells of one line: its box, and for a slanted line the run of cells it covers on each row of the box. */
type BandCells = CellRect & {runs?: Int32Array};

/**
 * The kept panels after a step, with this plugin's black lines as they are then (`lines`), and the band of cells of each
 * line on the walls, in the order the walls are painted (`bands`): the page's lines of this plugin first, then the planned
 * lines, white marks and black lines, in the order of `plannedLines`.
 */
export type CutState = {base: PageBase; panels: KeptRect[]; lines: OwnLine[]; bands: Band[]; byRow?: number[][]; rowWalls?: Map<number, number[]>; lost?: CellRect[]; leftovers?: Leftover[]; pieces?: Map<string, KeptRect | 'lost'>; newPage?: boolean};

/**
 * The facts of a panel as the planners measure them (`panelToSplit`) on `walls`, the walls of the kept state answered one
 * cell at a time: given by the caller, which knows the plan's changes and the page (`src/requests.ts`).
 */
export type Measure = (walls: CellGrid, state: CutState, panel: SelectedPanel) => PanelToSplit;

/**
 * What is left of a cut panel between its pieces (the gutters), as a box of cells round the old panel: `outer` when the
 * gutters open onto the space round the panels, `closed` or `unknown` when they do not or the outlines cannot tell.
 */
type Leftover = {box: CellRect; open: 'outer' | 'closed' | 'unknown'};

/** A step the outlines cannot work out: it goes to the cells, and `kind` says why. */
export class OnCells extends Error {
  constructor(readonly kind: string) {
    super(kind);
  }
}

const counts: Record<string, number> = {};
let onOutlinesCount = 0;
/** How many line steps were worked out on outlines, and how many went to the cells, by reason, since the plugin started. */
export function cutFallbacks(): {outlines: number; cells: Record<string, number>; total: number} {
  return {outlines: onOutlinesCount, cells: {...counts}, total: Object.values(counts).reduce((s, n) => s + n, 0)};
}
/** Counts one step that went to the cells. */
export function countFallback(kind: string): void {
  counts[kind] = (counts[kind] ?? 0) + 1;
}
/** Counts one step worked out on outlines. */
export function countOnOutlines(): void {
  onOutlinesCount++;
}

/**
 * How near a line must come to a panel to change what its sides measure: the border walk reaches BORDER_REACH_CELLS and
 * BORDER_MAX_CELLS cells (3 and 8, 44 px) beyond the panel's edge, and `ownSides` 12 px. A kept panel further from every
 * line a change adds or takes away is not read again.
 */
const NEAR_SIDE_PX = 48;

const keyOf = (o: Origin) => o.request + '/' + o.panel + '/' + o.piece;

// ---- One cell ---------------------------------------------------------------------------------------------------------

/**
 * The cells a line of this plugin covers, as `paintStrokes` paints it: a box for a level or upright line, a run of cells on
 * each row for a slanted one. Null when it covers none; 'slanted' only for a line whose ends are not numbers.
 */
function bandOf(l: {a: Point; b: Point; widthPx: number; white?: boolean}, grid: CellGrid): BandCells | null | 'slanted' {
  // The same line on the same grid covers the same cells: each step's state lists every planned line again (TASK-0085).
  let known = bandsKept.get(grid);
  if (!known) {
    known = new Map();
    bandsKept.set(grid, known);
  }
  const key = l.a.x + ' ' + l.a.y + ' ' + l.b.x + ' ' + l.b.y + ' ' + l.widthPx + ' ' + (l.white ? 1 : 0);
  const before = known.get(key);
  if (before !== undefined) {
    return before;
  }
  if (known.size >= BANDS_KEPT_MAX) {
    known.clear();
  }
  const out = bandOfLine(l, grid);
  known.set(key, out);
  return out;
}

/** The bands of lines worked out before, per grid of the page as read; their cells are only read, never changed. */
const bandsKept = new WeakMap<CellGrid, Map<string, BandCells | null | 'slanted'>>();
/** How many bands are kept for one grid before they are let go. */
const BANDS_KEPT_MAX = 4000;

/** `bandOf` without its memory. */
function bandOfLine(l: {a: Point; b: Point; widthPx: number; white?: boolean}, grid: CellGrid): BandCells | null | 'slanted' {
  const {cols, rows, cell} = grid;
  const {a, b} = l;
  if (!Number.isFinite(a.x + a.y + b.x + b.y)) {
    return 'slanted';
  }
  const n = Math.max(0, strokeGrowCells({points: [a, b], white: !!l.white, order: 0, straight: true, widthPx: l.widthPx}, cell, {dark: DARK_GROW_CELLS, white: WHITE_GROW_CELLS}));
  if (!(a.x === b.x || a.y === b.y)) {
    return slantedBand(a, b, n, grid);
  }
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (cell / 2)));
  const ex = a.x + ((b.x - a.x) * steps) / steps;
  const ey = a.y + ((b.y - a.y) * steps) / steps;
  const [ca, cb, ra, rb] = [Math.floor(a.x / cell), Math.floor(ex / cell), Math.floor(a.y / cell), Math.floor(ey / cell)];
  const lo = Math.max(0, Math.min(ca, cb));
  const hi = Math.min(cols - 1, Math.max(ca, cb));
  const top = Math.max(0, Math.min(ra, rb));
  const bottom = Math.min(rows - 1, Math.max(ra, rb));
  if (lo > hi || top > bottom) {
    return null;
  }
  return {c0: Math.max(0, lo - n), c1: Math.min(cols - 1, hi + n), r0: Math.max(0, top - n), r1: Math.min(rows - 1, bottom + n)};
}

/**
 * The cells a slanted line covers, as `applyPageStrokes` paints it: a point every half cell along it, and round the cell of
 * each point a square of `n` cells each way. The points' cells step by at most one cell at a time, so on each row the
 * squares join into one run.
 */
function slantedBand(a: Point, b: Point, n: number, grid: CellGrid): BandCells | null {
  const {cols, rows, cell} = grid;
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (cell / 2)));
  const centres: number[] = [];
  let [r0, r1] = [rows, -1];
  for (let k = 0; k <= steps; k++) {
    const c = Math.floor((a.x + ((b.x - a.x) * k) / steps) / cell);
    const r = Math.floor((a.y + ((b.y - a.y) * k) / steps) / cell);
    if (c < 0 || r < 0 || c >= cols || r >= rows) {
      continue;
    }
    // Two points a half cell apart often lie in the same cell; its square is laid once.
    if (centres.length > 0 && centres[centres.length - 2] === c && centres[centres.length - 1] === r) {
      continue;
    }
    centres.push(c, r);
    r0 = Math.min(r0, Math.max(0, r - n));
    r1 = Math.max(r1, Math.min(rows - 1, r + n));
  }
  if (r1 < r0) {
    return null;
  }
  const runs = new Int32Array(2 * (r1 - r0 + 1));
  for (let k = 0; k < runs.length; k += 2) {
    runs[k] = cols;
    runs[k + 1] = -1;
  }
  let [c0, c1] = [cols, -1];
  for (let k = 0; k < centres.length; k += 2) {
    const c = centres[k];
    const r = centres[k + 1];
    const lo = Math.max(0, c - n);
    const hi = Math.min(cols - 1, c + n);
    for (let rr = Math.max(0, r - n); rr <= Math.min(rows - 1, r + n); rr++) {
      const at = 2 * (rr - r0);
      runs[at] = Math.min(runs[at], lo);
      runs[at + 1] = Math.max(runs[at + 1], hi);
    }
    c0 = Math.min(c0, lo);
    c1 = Math.max(c1, hi);
  }
  return {c0, c1, r0, r1, runs};
}

const inRect = (b: CellRect, c: number, r: number) => c >= b.c0 && c <= b.c1 && r >= b.r0 && r <= b.r1;

/** The first and last column a band covers on row r, or null when it covers none there. */
function bandRow(b: BandCells, r: number): [number, number] | null {
  if (r < b.r0 || r > b.r1) {
    return null;
  }
  if (!b.runs) {
    return [b.c0, b.c1];
  }
  const lo = b.runs[2 * (r - b.r0)];
  const hi = b.runs[2 * (r - b.r0) + 1];
  return lo <= hi ? [lo, hi] : null;
}

/** True when the band covers the cell. */
const bandHas = (b: BandCells, c: number, r: number) => c >= b.c0 && c <= b.c1 && r >= b.r0 && r <= b.r1 && (!b.runs || (c >= b.runs[2 * (r - b.r0)] && c <= b.runs[2 * (r - b.r0) + 1]));

/**
 * True when the cell is a wall after the steps, as the painting of the walls leaves it: the last line painted over the
 * cell decides (a black line of this plugin sets it, a white mark clears it), else the read ink. The black lines whose
 * places in `state.lines` are in `skip` are left out.
 */
function wallAt(state: CutState, i: number, skip: ReadonlySet<number> | null = null): boolean {
  reading?.walls.add(i);
  const {fixed} = state.base;
  const c = i % fixed.cols;
  const r = (i - c) / fixed.cols;
  const row = bandsByRow(state)[r];
  for (let n = row.length - 1; n >= 0; n--) {
    const b = state.bands[row[n]];
    if (bandHas(b, c, r) && !(skip && skip.has(b.line))) {
      return !b.white;
    }
  }
  return fixed.cells[i] === 1;
}

// ---- What measuring a kept panel read (TASK-0085) ---------------------------------------------------------------------

/**
 * What measuring one kept panel read beyond its own cells: each wall cell asked for (by its index), and the boxes of the
 * template's pixels read along its slanted sides (`reportSlantReadsTo`). A later change that paints or clears none of
 * those cells, puts no white mark over those pixels and brings no line of this plugin along a side cannot change the facts.
 */
type Reads = {walls: Set<number>; slants: SlantReads[]};
/** The reads being collected, while a measuring runs. */
let reading: Reads | null = null;
/** For each kept state, what measuring each of its panels with a slanted side read on that state's walls. */
const readsIn = new WeakMap<CutState, Map<KeptRect, Reads>>();
/** How many panels near a change kept their facts because the change touched nothing they were measured from. */
let keptUnread = 0;
/** The count of panels near a change that kept their facts with no measuring (`whyMeasureAgain`), since the plugin started. */
/** New pieces of a panel with a slanted side measured on the walls, and kept panels measured there again (TASK-0085). */
let piecesMeasured = 0;
/** New pieces of a panel with a slanted side whose facts came from the cut (`quadOfCutPiece`), with less read on the walls. */
let piecesFromCut = 0;
let measuredAgain = 0;
/** Panels measured on the walls of a step worked out on the cells, so the steps after it are kept on outlines (`stateOnWalls`). */
let measuredFromCells = 0;
/**
 * Since the plugin started: kept panels with a slanted side whose facts a cut kept with no measuring, new pieces measured,
 * kept panels measured again, and panels measured on the walls of a step worked out on the cells; for the tests and the
 * speed table.
 */
export function measureCounts(): {kept: number; pieces: number; fromCut: number; again: number; fromCells: number} {
  return {kept: keptUnread, pieces: piecesMeasured, fromCut: piecesFromCut, again: measuredAgain, fromCells: measuredFromCells};
}

/**
 * Runs `work`, a measuring of a kept panel of this state on its walls (such as its sides for the taps), and keeps what it
 * read as the panel's reads on this state when it has none yet: a later cut then keeps its facts with no measuring when it
 * touches none of it (`whyMeasureAgain`). What `work` reads includes what `panelToSplit` would read.
 */
export function readsKeptFor<T>(state: CutState, p: KeptRect, work: () => T): T {
  const kept = readsIn.get(state);
  if (kept?.has(p) || !p.region || !p.known || !('quad' in p.known)) {
    return work();
  }
  const m = measuring(work);
  readsIn.set(state, (kept ?? new Map<KeptRect, Reads>()).set(p, m.reads));
  return m.value;
}

/**
 * True when a kept panel's facts (`known`) hold on this state's walls as `panelToSplit` would measure them now: the cut
 * that made the state measured them there, or found that it changed nothing they read (`whyMeasureAgain`).
 */
export function factsHoldOn(state: CutState, p: KeptRect): boolean {
  return readsIn.get(state)?.has(p) ?? false;
}

/**
 * Runs `work`, a measuring put off until something first asks for its answer (TASK-0085, twelfth round), as it would have
 * run when it was put off: no measuring round it counts what it reads (`measuring`), and no request's walls maker is in
 * force (`withWallsMaker`). So a press that asks for it in the middle of its own work neither gains reads nor lends walls.
 */
export function measuredLater<T>(work: () => T): T {
  const outer = reading;
  reading = null;
  reportSlantReadsTo(null);
  try {
    return withWallsMaker(null, work);
  } finally {
    reading = outer;
    reportSlantReadsTo(outer ? s => outer.slants.push(s) : null);
  }
}

/**
 * Makes a kept panel's facts for a split (`known`) and whether a line may cut it on outlines (`ok`) worked out when
 * something first reads them, not when the panel is kept (TASK-0085, twelfth round): opening a page then measures only the
 * panels a press asks about. `measure` gives the facts as they would have been measured at once. Setting either one puts a
 * plain value in its place, as before.
 */
function factsLater(p: KeptRect, measure: () => PanelToSplit | null, fixed: CellGrid): void {
  let known: {value: PanelToSplit | null} | null = null;
  let ok: boolean | null = null;
  const plain = (key: 'known' | 'ok', value: unknown) => Object.defineProperty(p, key, {value, writable: true, enumerable: true, configurable: true});
  Object.defineProperty(p, 'known', {
    enumerable: true,
    configurable: true,
    get: () => (known ??= {value: measuredLater(measure)}).value,
    set: (v: PanelToSplit | null) => plain('known', v),
  });
  Object.defineProperty(p, 'ok', {
    enumerable: true,
    configurable: true,
    get: () => (ok ??= canCut(p, fixed)),
    set: (v: boolean) => plain('ok', v),
  });
}

/** Runs a measuring and collects what it read. */
function measuring<T>(work: () => T): {value: T; reads: Reads} {
  const outer = reading;
  const reads: Reads = {walls: new Set(), slants: []};
  reading = reads;
  reportSlantReadsTo(s => reads.slants.push(s));
  try {
    return {value: work(), reads};
  } finally {
    reading = outer;
    reportSlantReadsTo(outer ? s => outer.slants.push(s) : null);
  }
}

/**
 * Null when a change cannot alter the facts of a kept panel measured with these reads, else what it changes: none of its lines' cells (`bandOf`)
 * meets the panel's cells, the cells round them or a wall cell the measuring read; no white mark comes within reach of the
 * pixels read along a slanted side; and no line of this plugin, new or taken away, lies along a level or upright side,
 * where it could become that side's own line.
 */
function whyMeasureAgain(reads: Reads, p: KeptRect, change: LineChange, fixed: CellGrid, wallsBefore: CellGrid, wallsNow: CellGrid): string | null {
  const k = p.known;
  if (!k || !('quad' in k) || !p.region) {
    return 'not a panel with four straight sides';
  }
  const {cols, cell} = fixed;
  const rr = runsOf(p.region);
  const lines: {a: Point; b: Point; widthPx: number; white?: boolean}[] = [...change.lines, ...(change.removes ?? []).map(l => ({...l, white: false}))];
  for (const l of lines) {
    const b = bandOf(l, fixed);
    if (b === 'slanted') {
      return 'a line whose ends are not numbers';
    }
    if (b) {
      // The panel's cells are one space only while no cell of them or round them changes.
      const [pr0, pr1] = [Math.floor(p.bounds.top / cell) - 2, Math.floor(p.bounds.bottom / cell) + 2];
      const [first, last] = [Math.max(b.r0, pr0), Math.min(b.r1, pr1)];
      if (!b.runs && first <= last) {
        // A level or upright band covers the same columns on every row, so each row round it is asked once, not three times
        // (TASK-0085, eleventh round).
        const lo = Math.max(0, b.c0 - 1);
        const hi = Math.min(cols - 1, b.c1 + 1);
        for (let q = first - 1; q <= last + 1; q++) {
          if (q >= 0 && q + 1 < rr.start.length && countOnRow(rr, q, lo, hi) > 0) {
            return 'a line at its cells';
          }
        }
      }
      for (let r = first; b.runs && r <= last; r++) {
        const run = bandRow(b, r);
        if (!run) {
          continue;
        }
        const lo = Math.max(0, run[0] - 1);
        const hi = Math.min(cols - 1, run[1] + 1);
        for (let q = r - 1; q <= r + 1; q++) {
          if (q >= 0 && q + 1 < rr.start.length && countOnRow(rr, q, lo, hi) > 0) {
            return 'a line at its cells';
          }
        }
      }
      // A cell it read under the line counts only when the walls changed there: a border taken away and drawn again in place
      // leaves its walls as they were. The cells read are looked up by row, only on the band's rows.
      const box = wallsBox(reads, cols);
      if (box && b.r0 <= box.r1 && b.r1 >= box.r0) {
        const byRow = wallsByRow(reads, cols);
        for (let r = Math.max(b.r0, box.r0); r <= Math.min(b.r1, box.r1); r++) {
          const list = byRow.get(r);
          for (let j = 0; list && j < list.length; j++) {
            const i = r * cols + list[j];
            if (bandHas(b, list[j], r) && wallsBefore.cells[i] !== wallsNow.cells[i]) {
              return 'a wall cell it read changed';
            }
          }
        }
      }
    }
    if (l.white) {
      // Every pixel a white mark covers lies within this of its middle line (`coversPixel`).
      if (reads.slants.some(s => whiteMeets(l, l.widthPx / 2 + 3, s))) {
        return 'a white mark over a pixel it read';
      }
      continue;
    }
    const sp = spanOf(l);
    if (!sp) {
      // A slanted line of this plugin is a side of a panel whose cells lie within a few cells of it (`slantedSidesOf`).
      const len = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y) || 1;
      const painted = (Math.ceil(l.widthPx / 2 / cell) + 1.5) * cell * ((Math.abs(l.b.x - l.a.x) + Math.abs(l.b.y - l.a.y)) / len);
      // `slantReach` and the cell `slantedSidesOf` adds, with one cell more to spare.
      const reach = Math.max(l.widthPx / 2 + SLANT_REACH_CELLS * cell, painted) + 2 * cell;
      if (lineNearRuns(rr, l, reach, fixed)) {
        return 'a slanted line beside it';
      }
      continue;
    }
    for (const s of SIDES) {
      const f = k.quad.sides[s];
      if (f.slanted || isLevel(s) !== sp.level) {
        continue;
      }
      const [lo, hi] = sp.level ? [Math.min(f.a.x, f.b.x), Math.max(f.a.x, f.b.x)] : [Math.min(f.a.y, f.b.y), Math.max(f.a.y, f.b.y)];
      const slack = OWN_SIDE_REACH_PX + 2 * BORDER_MAX_CELLS * cell;
      if (Math.abs(sp.across - f.centre) <= OWN_SIDE_REACH_PX + f.thickness + cell && sp.from <= hi + slack && sp.to >= lo - slack) {
        return 'a line along a side';
      }
    }
  }
  return null;
}

/** The columns of the wall cells a measuring read, by row, kept with the reads and made again when more were read. */
const wallRows = new WeakMap<Reads, {size: number; rows: Map<number, number[]>}>();
function wallsByRow(reads: Reads, cols: number): Map<number, number[]> {
  const known = wallRows.get(reads);
  if (known && known.size === reads.walls.size) {
    return known.rows;
  }
  const rows = new Map<number, number[]>();
  for (const i of reads.walls) {
    const r = Math.floor(i / cols);
    const list = rows.get(r);
    if (list) {
      list.push(i - r * cols);
    } else {
      rows.set(r, [i - r * cols]);
    }
  }
  wallRows.set(reads, {size: reads.walls.size, rows});
  return rows;
}

/** The first and last row of the wall cells a measuring read, kept with the reads; null when it read none. */
const wallBoxes = new WeakMap<Reads, {r0: number; r1: number} | null>();
function wallsBox(reads: Reads, cols: number): {r0: number; r1: number} | null {
  if (!wallBoxes.has(reads)) {
    let [r0, r1] = [Infinity, -Infinity];
    for (const i of reads.walls) {
      const r = Math.floor(i / cols);
      [r0, r1] = [Math.min(r0, r), Math.max(r1, r)];
    }
    wallBoxes.set(reads, r0 <= r1 ? {r0, r1} : null);
  }
  return wallBoxes.get(reads) ?? null;
}

/**
 * True when a white mark, `reach` either side of its middle line, may meet a pixel that `measureSlant` read. On each
 * pixel line it takes the stretch across that the part of the mark within `reach` along covers, widened by `reach`.
 */
function whiteMeets(l: {a: Point; b: Point}, reach: number, s: SlantReads): boolean {
  const n = s.lo.length;
  // Along the side is x for a top or bottom side, else y; across is the other.
  const [p, q] = s.level ? [l.a, l.b] : [{x: l.a.y, y: l.a.x}, {x: l.b.y, y: l.b.x}];
  const [a, b] = p.x <= q.x ? [p, q] : [q, p];
  const acrossAt = (x: number) => (b.x === a.x ? a.y : a.y + ((b.y - a.y) * (Math.min(b.x, Math.max(a.x, x)) - a.x)) / (b.x - a.x));
  const from = Math.max(s.v0, Math.floor(a.x - reach) - 1);
  const to = Math.min(s.v0 + n - 1, Math.ceil(b.x + reach) + 1);
  for (let v = from; v <= to; v++) {
    const [y0, y1] = [acrossAt(v - reach), acrossAt(v + 1 + reach)];
    const lo = (b.x === a.x ? Math.min(a.y, b.y) : Math.min(y0, y1)) - reach;
    const hi = (b.x === a.x ? Math.max(a.y, b.y) : Math.max(y0, y1)) + reach;
    const i = v - s.v0;
    if (lo <= s.hi[i] + 1 && hi >= s.lo[i]) {
      return true;
    }
  }
  return false;
}

/** True when a cell of the region lies within `reach` of the line, tried every cell along it over a square round it. */
function lineNearRuns(rr: RegionRuns, l: {a: Point; b: Point}, reach: number, fixed: CellGrid): boolean {
  const {cell} = fixed;
  const m = Math.ceil(reach / cell) + 1;
  const steps = Math.max(1, Math.ceil(Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y) / cell));
  // The cell of every point tried along the line. Both columns and rows only ever grow or only ever shrink along it, and two
  // points in turn lie at most one cell apart, so the squares round the points that reach a row of the region cover, on that
  // row, every column from the first such point's square to the last one's. So each row of the region is asked once, for
  // that stretch, and not once for every point near it (TASK-0085, eleventh round): the same answer.
  const cs = new Int32Array(steps + 1);
  const rs = new Int32Array(steps + 1);
  for (let k = 0; k <= steps; k++) {
    cs[k] = Math.floor((l.a.x + ((l.b.x - l.a.x) * k) / steps) / cell);
    rs[k] = Math.floor((l.a.y + ((l.b.y - l.a.y) * k) / steps) / cell);
  }
  const down = rs[steps] >= rs[0];
  // The first point, in the order of the rows, whose row is at least `row`.
  const firstAtLeast = (row: number): number => {
    let lo = 0;
    let hi = steps + 1;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if ((down ? rs[mid] : rs[steps - mid]) >= row) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    return lo;
  };
  const rows = rr.start.length - 1;
  const rowLo = Math.min(rs[0], rs[steps]);
  const rowHi = Math.max(rs[0], rs[steps]);
  for (let row = Math.max(0, rowLo - m); row <= Math.min(rows - 1, rowHi + m); row++) {
    if (rr.start[row] === rr.start[row + 1]) {
      continue;
    }
    // The points whose rows lie within m of this row, counted in the order of the rows.
    const from = firstAtLeast(row - m);
    const to = firstAtLeast(row + m + 1) - 1;
    if (from > to) {
      continue;
    }
    const k0 = down ? from : steps - to;
    const k1 = down ? to : steps - from;
    const lo = Math.min(cs[k0], cs[k1]) - m;
    const hi = Math.max(cs[k0], cs[k1]) + m;
    for (let j = rr.start[row]; j < rr.start[row + 1]; j++) {
      if (rr.runs[2 * j] <= hi && rr.runs[2 * j + 1] >= lo) {
        return true;
      }
    }
  }
  return false;
}

/** For each row of cells, the bands that cross it, made once per state: an index of the lines, not a grid of cells. */
function bandsByRow(state: CutState): number[][] {
  if (!state.byRow) {
    const rows: number[][] = Array.from({length: state.base.fixed.rows}, () => []);
    state.bands.forEach((b, k) => {
      for (let r = b.r0; r <= b.r1; r++) {
        rows[r].push(k);
      }
    });
    state.byRow = rows;
  }
  return state.byRow;
}

/** The walls after the steps as a grid whose cells are answered one at a time, for `borderAt`. Nothing is painted. */
function gridOf(state: CutState, skip: ReadonlySet<number> | null = null): CellGrid {
  const {fixed} = state.base;
  const cells = new Proxy(fixed.cells, {
    get(target, key) {
      if (typeof key === 'string' && key !== '' && !Number.isNaN(Number(key))) {
        return wallAt(state, Number(key), skip) ? 1 : 0;
      }
      return Reflect.get(target, key);
    },
  });
  return {cols: fixed.cols, rows: fixed.rows, cell: fixed.cell, cells};
}

// ---- The page, read once ----------------------------------------------------------------------------------------------

/**
 * The spaces between the walls, numbered from 1, and for each whether it reaches all four edges of the page; `rows` holds
 * each space's runs as row, first and last column, from the top.
 */
function spacesOf(walls: CellGrid): {label: Int32Array; outer: boolean[]; first: number[]; rows: number[][]} {
  const {cols, rows, cells} = walls;
  const parent: number[] = [];
  const root = (i: number): number => {
    let at = i;
    while (parent[at] !== at) {
      parent[at] = parent[parent[at]];
      at = parent[at];
    }
    return at;
  };
  const runs: {row: number; from: number; to: number; id: number}[] = [];
  let above: typeof runs = [];
  for (let r = 0; r < rows; r++) {
    const row = cells.subarray(r * cols, (r + 1) * cols);
    const here: typeof runs = [];
    let k = 0;
    for (let from = row.indexOf(0); from >= 0; ) {
      const wall = row.indexOf(1, from);
      const to = wall < 0 ? cols - 1 : wall - 1;
      const run = {row: r, from, to, id: parent.length};
      parent.push(run.id);
      here.push(run);
      while (k < above.length && above[k].to < from) {
        k++;
      }
      for (let m = k; m < above.length && above[m].from <= to; m++) {
        const a = root(above[m].id);
        const b = root(run.id);
        if (a !== b) {
          parent[Math.max(a, b)] = Math.min(a, b);
        }
      }
      from = wall < 0 ? -1 : row.indexOf(0, wall);
    }
    runs.push(...here);
    above = here;
  }
  const label = new Int32Array(cells.length);
  const number = new Int32Array(parent.length);
  const edges: Set<string>[] = [new Set()];
  const first: number[] = [-1];
  const rowsOf: number[][] = [[]];
  for (const run of runs) {
    const top = root(run.id);
    if (number[top] === 0) {
      number[top] = edges.length;
      edges.push(new Set());
      first.push(run.row * cols + run.from);
      rowsOf.push([]);
    }
    const id = number[top];
    rowsOf[id].push(run.row, run.from, run.to);
    label.fill(id, run.row * cols + run.from, run.row * cols + run.to + 1);
    const reached = edges[id];
    run.row === 0 && reached.add('top');
    run.row === rows - 1 && reached.add('bottom');
    run.from === 0 && reached.add('left');
    run.to === cols - 1 && reached.add('right');
  }
  return {label, outer: edges.map(e => e.size === 4), first, rows: rowsOf};
}

const pageBases = new WeakMap<OutlinePage, PageBase | null>();

/**
 * The page read once: the ink that is not this plugin's level or upright lines, its spaces and its panels, each measured
 * for a split. Null when the page's walls are not that ink with this plugin's lines laid over it, as when a white stroke
 * was drawn over one of them.
 */
function pageBase(page: OutlinePage): PageBase | null {
  if (pageBases.has(page)) {
    return pageBases.get(page) ?? null;
  }
  let base: PageBase | null = null;
  const lines = page.lines;
  if (lines) {
    const own = lines.lines;
    const refs = new Set(own.flatMap(l => (l.kind === 'page' ? [l.ref] : [])));
    const fixed = lines.without(refs);
    const laid = new Uint8Array(fixed.cells);
    let fits = own.length === refs.size;
    for (const l of own) {
      const b = bandOf(l, fixed);
      if (b === 'slanted') {
        fits = false;
        break;
      }
      for (let r = b ? b.r0 : 1; b && r <= b.r1; r++) {
        const run = bandRow(b, r);
        if (run) {
          laid.fill(1, r * fixed.cols + run[0], r * fixed.cols + run[1] + 1);
        }
      }
    }
    if (fits && laid.length === page.walls.cells.length && laid.every((v, i) => v === page.walls.cells[i])) {
      const {label, outer, first} = spacesOf(page.walls);
      const ctx: PlanContext = {walls: page.walls, changes: [], page: lines, ink: page.ink ?? null};
      const panels: KeptRect[] = [];
      for (let id = 1; id < first.length; id++) {
        if (outer[id] || panels.some(p => p.region?.cells[first[id]] === 1)) {
          continue;
        }
        const at = first[id];
        const point = {x: ((at % fixed.cols) + 0.5) * fixed.cell, y: (Math.floor(at / fixed.cols) + 0.5) * fixed.cell};
        const found = findPanel(page.walls, point);
        if (found.kind !== 'panel') {
          continue;
        }
        const selected: SelectedPanel = {point, region: found.region, bounds: found.bounds, rects: found.rects, emptyPage: false};
        const rect = cleanRect(found.region, found.bounds, page.walls);
        const space = rect ? undefined : spaceOfRegion(found.region, page.walls);
        const p: KeptRect = {rect, region: found.region, bounds: found.bounds, rects: found.rects, known: null, ok: false, origin: null, lineage: [], ...(space !== undefined ? {space} : {})};
        // Measured for a split when a press first asks, not for every panel of the page at once (TASK-0085, twelfth round).
        factsLater(p, () => panelToSplit(page.walls, selected, ctx), fixed);
        panels.push(p);
      }
      base = {page, fixed, label, outer, panels};
    }
  }
  pageBases.set(page, base);
  return base;
}

/**
 * The number of cells of a region whose cells are one run on each row and all empty on the walls: the space the flood fill
 * found, with no ink filled into it (`fillInkIslands`). Else undefined.
 */
function spaceOfRegion(region: CellGrid, walls: CellGrid): number | undefined {
  const rr = runsOf(region);
  let size = 0;
  let first = -1;
  let last = -1;
  for (let r = 0; r + 1 < rr.start.length; r++) {
    const n = rr.start[r + 1] - rr.start[r];
    if (n > 1) {
      return undefined;
    }
    if (n === 1) {
      if (last >= 0 && last !== r - 1) {
        return undefined;
      }
      first = first < 0 ? r : first;
      last = r;
      const [lo, hi] = [rr.runs[2 * rr.start[r]], rr.runs[2 * rr.start[r] + 1]];
      if (walls.cells.subarray(r * walls.cols + lo, r * walls.cols + hi + 1).indexOf(1) >= 0) {
        return undefined;
      }
      size += hi - lo + 1;
    }
  }
  return first < 0 ? undefined : size;
}

/** The cells of a region as a box when they fill its bounds and no wall lies inside; else null. */
function cleanRect(region: CellGrid, bounds: Rect, walls: CellGrid): CellRect | null {
  const {cols, cell} = region;
  const b = {c0: bounds.left / cell, c1: bounds.right / cell - 1, r0: bounds.top / cell, r1: bounds.bottom / cell - 1};
  for (let r = b.r0; r <= b.r1; r++) {
    for (let c = b.c0; c <= b.c1; c++) {
      if (region.cells[r * cols + c] !== 1 || walls.cells[r * cols + c] !== 0) {
        return null;
      }
    }
  }
  return b;
}

const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
const isLevel = (s: Side) => s === 'top' || s === 'bottom';

/**
 * True when a line may cut the panel on outlines: a full rectangle with no ink inside, whose every side is one of this
 * plugin's level or upright lines, a border measured on the cells (of the template, of the user's own drawing, or a line of
 * this plugin that is not the panel's own), or the page's edge with no border.
 */
function canCut(p: KeptRect, grid: CellGrid): boolean {
  const k = p.known;
  if (k && 'quad' in k) {
    // A panel with a slanted side, measured as the cells measure it: cut when its cells are one closed space of one run
    // on each row, so the panel finder fills no ink into it (TASK-0081, part d).
    return p.region !== null && p.space !== undefined;
  }
  // A panel with four level or upright sides kept by its cells, such as a merged panel with a notch where an old border met
  // the gap, is cut the same way: when its cells are one closed space of one run on each row (TASK-0085, tenth round).
  const box = p.rect ?? (p.region !== null && p.space !== undefined ? cellBoxOf(p.bounds, grid.cell, grid) : null);
  if (!box || !k || !('frame' in k)) {
    return false;
  }
  const atEdge: Record<Side, boolean> = {top: box.r0 === 0, left: box.c0 === 0, bottom: box.r1 === grid.rows - 1, right: box.c1 === grid.cols - 1};
  return SIDES.every(s => {
    const own = k.own[s];
    return own ? own.a.x === own.b.x || own.a.y === own.b.y : k.frame.sides[s].found || atEdge[s];
  });
}

/** True when the cell is a wall after the steps: the read ink or a band of this plugin's lines. */
export function cellIsWall(state: CutState, i: number): boolean {
  return wallAt(state, i);
}

/**
 * The walls after the steps for a planner, answered one cell at a time and never painted: the planners read a few cells
 * of them, such as where a white mark measures the border under it (`measureBorder`). The same object for each state, so
 * answers kept for a walls object (such as `canMerge`'s) are kept for the state.
 */
export function wallsOf(state: CutState): CellGrid {
  let grid = stateGrids.get(state);
  if (!grid) {
    grid = gridOf(state);
    stateGrids.set(state, grid);
    // The panel finder cannot fill these walls, nor `isNewPage` read them: the panels on them are the kept ones.
    findPanelsBy(grid, stateFinder(state));
    const isNew = stateIsNew(state);
    if (isNew !== null) {
      knowNewPage(grid, isNew);
    }
  }
  return grid;
}
const stateGrids = new WeakMap<CutState, CellGrid>();

/**
 * Runs `work` with the walls with a change of its own (`wallsWithPlan` on the page's walls, as `fourSidedPanel` asks for
 * them with the panel's own sides taken away) answered from the state one cell at a time, not painted. A change the kept
 * state cannot hold is painted as before.
 */
export function withStateWalls<T>(state: CutState, ctx: PlanContext, work: () => T): T {
  return withWallsMaker({root: ctx.walls, page: ctx.page ?? null, make: (changes, build) => wallsWithChanges(state, changes) ?? build()}, work);
}

/** The panels before the first step: the page as read. Null when the page cannot be worked out on outlines. */
const firstStates = new WeakMap<OutlinePage, CutState | null>();

/** The kept panels of the page as read, before any step; the same object for every ask. */
export function firstState(page: OutlinePage): CutState | null {
  if (firstStates.has(page)) {
    return firstStates.get(page) ?? null;
  }
  const base = pageBase(page);
  const state = base && stateWith(base, base.panels, []);
  if (state) {
    state.newPage = base.panels.length === 0 && isNewPage(page.walls);
  }
  firstStates.set(page, state);
  return state;
}

/**
 * The page after Start again took every line of this plugin away. When what stays of the page (the template and the user's
 * own drawing) closes no panel, no panel is kept and the page is new. When the page as read had no line of this plugin, what
 * stays is the page as read, and its panels are kept as read. Null otherwise, or when a line of this plugin stays; the
 * pieces named before it are no longer kept.
 */
export function stateAfterStart(before: CutState, changes: PlannedChange[]): CutState | null {
  // The page as read, also after kept panels were measured from a step's walls.
  const base = pageBase(before.base.page) ?? before.base;
  // With no line of this plugin on the page as read, what stays is the page as read, and so are its panels.
  const readHadNone = !(base.page.lines?.lines ?? []).some(l => l.kind === 'page');
  const fresh = isNewPage(base.fixed);
  if (ownLinesNow(changes, base.page.lines).length > 0 || (!fresh && !readHadNone)) {
    return null;
  }
  const state = stateWith(base, fresh ? [] : base.panels, changes);
  if (!state) {
    return null;
  }
  const pieces = new Map<string, KeptRect | 'lost'>([...(before.pieces ?? new Map<string, KeptRect | 'lost'>()).keys()].map(k => [k, 'lost'] as [string, 'lost']));
  return {...state, pieces, newPage: fresh};
}

/** A piece a step worked out on the cells made, as `findPieces` found it: its name, a point in its space, and whether the panel was left whole. */
export type MadePiece = {origin: Origin; at: Point; whole: boolean};

/**
 * The kept panels after a step that was worked out on the cells, measured once on that step's walls (TASK-0085, fifth
 * round). Without this, one step on the cells (such as a slanted line) sent every later step to the cells too.
 *
 * - A kept panel of the state before the step that lies away from every line the step drew or took away is kept as it was.
 * - Every other panel is found on the walls and measured there (`measure`, as the cells measure it for a split).
 * - Names: a panel that the step made is named by that piece (`made`). A panel with the same cells as a panel kept before
 *   keeps that panel's name and lineage. Another panel takes the lineage of the kept panel it overlaps most, and asks the
 *   cells for its name (`unnamed`). With no kept state before the step, a piece of an earlier request is not known
 *   (`PageBase.unnamed`), and a step that names one goes to the cells.
 *
 * Null, with the reason, when the outlines cannot hold the walls (a line taken away that is not one of this plugin's level
 * or upright black lines).
 */
export function stateOnWalls(
  page: OutlinePage,
  before: CutState | null,
  walls: CellGrid,
  changes: PlannedChange[],
  touched: {a: Point; b: Point}[],
  made: MadePiece[],
  measure: (panel: SelectedPanel) => PanelToSplit,
): {state: CutState | null; reason: string} {
  const read = pageBase(page);
  if (!read) {
    return {state: null, reason: 'page not read into outlines'};
  }
  const {fixed} = read;
  const {label, outer, first, rows} = spacesOf(walls);
  const base: PageBase = {...read, label, outer, ...(before ? {} : {unnamed: true as const})};
  const after0 = stateWith(base, [], changes);
  if (!after0) {
    return {state: null, reason: 'a line that is not level or upright'};
  }
  const {cols, cell} = fixed;
  const reach = NEAR_SIDE_PX;
  const near = (p: KeptRect) =>
    touched.some(l =>
      p.rect
        ? Math.min(l.a.x, l.b.x) - reach < p.bounds.right && Math.max(l.a.x, l.b.x) + reach > p.bounds.left && Math.min(l.a.y, l.b.y) - reach < p.bounds.bottom && Math.max(l.a.y, l.b.y) + reach > p.bounds.top
        : segmentToRect(l.a, l.b, p.bounds) <= NEAR_SLANT_PX,
    );
  const panels: KeptRect[] = [];
  const kept = new Set<KeptRect>();
  for (const p of before?.panels ?? []) {
    if (!near(p)) {
      panels.push(p);
      kept.add(p);
    }
  }
  // A panel beside one whose space changed has another panel, or none, across its side: its sides are measured again.
  const renamed = new Map<KeptRect, KeptRect>();
  const replaced = (before?.panels ?? []).filter(p => !kept.has(p));
  const meets = (a: Rect, b: Rect) => a.left - reach < b.right && a.right + reach > b.left && a.top - reach < b.bottom && a.bottom + reach > b.top;
  panels.forEach((p, k) => {
    if (replaced.some(q => meets(q.bounds, p.bounds))) {
      const copy: KeptRect = {...p, acrossChanged: true};
      panels[k] = copy;
      renamed.set(p, copy);
    }
  });
  const holder = (i: number) => panels.find(p => (p.region ? p.region.cells[i] === 1 : has(p, i, cols)));
  for (let id = 1; id < first.length; id++) {
    if (outer[id] || holder(first[id])) {
      continue;
    }
    const at = first[id];
    const point = {x: ((at % cols) + 0.5) * cell, y: (Math.floor(at / cols) + 0.5) * cell};
    // A space of one run on each row holds no ink the panel finder would fill in: its cells are the panel, read from its runs.
    const runs = oneRunEach(rows[id]);
    let p: KeptRect;
    let selected: SelectedPanel;
    if (runs) {
      const fromRuns = regionOfRuns(fixed, runs);
      selected = {point, region: fromRuns.region, bounds: fromRuns.bounds, rects: fromRuns.rects, emptyPage: false};
      p = {rect: fromRuns.box, region: fromRuns.box ? null : fromRuns.region, bounds: fromRuns.bounds, rects: fromRuns.box ? [fromRuns.bounds] : fromRuns.rects, known: null, ok: false, origin: null, lineage: [], space: fromRuns.size};
    } else {
      const found = findPanel(walls, point);
      if (found.kind !== 'panel') {
        continue;
      }
      selected = {point, region: found.region, bounds: found.bounds, rects: found.rects, emptyPage: false};
      const rect = cleanRect(found.region, found.bounds, walls);
      const space = rect ? undefined : spaceOfRegion(found.region, walls);
      p = {rect, region: found.region, bounds: found.bounds, rects: found.rects, known: null, ok: false, origin: null, lineage: [], ...(space !== undefined ? {space} : {})};
    }
    p.known = measure(selected);
    measuredFromCells++;
    p.ok = canCut(p, fixed);
    const cellsOfP = runsOf(selected.region);
    const mine = made.filter(m => {
      const c = cellOf(walls, m.at);
      return c !== null && label[c.row * cols + c.col] === id;
    });
    // The panel before the step with the same cells, else the one it overlaps most.
    const size = countAll(cellsOfP);
    let same: KeptRect | null = null;
    let most: KeptRect | null = null;
    let mostCells = 0;
    for (const q of before?.panels ?? []) {
      const b = p.bounds;
      const qb = q.bounds;
      if (kept.has(q) || qb.right <= b.left || qb.left >= b.right || qb.bottom <= b.top || qb.top >= b.bottom) {
        continue;
      }
      const overlap = overlapOf(cellsOfP, q, fixed);
      if (overlap === size && qb.left === b.left && qb.top === b.top && qb.right === b.right && qb.bottom === b.bottom && overlap === cellCount(q, fixed)) {
        same = q;
      }
      if (overlap > mostCells) {
        [most, mostCells] = [q, overlap];
      }
    }
    const from = same ?? most;
    const own = mine.find(m => !m.whole);
    p.origin = own ? own.origin : same ? same.origin : null;
    p.lineage = [...(from?.lineage ?? []), ...mine.map(m => keyOf(m.origin))];
    // A name the cells may give otherwise: a panel kept before with the same cells keeps its name, and a piece the step
    // made inside one panel kept before is named by the step with that panel's lineage. Any other panel lies across
    // spaces the cells tell apart by their size (`mainSpace`), which the kept panels before the step may not all hold.
    // A panel with the same cells as one whose name the kept panels could not tell cannot tell it either (seed 311 of
    // the slanted lines' probe, TASK-0085, seventh round).
    if ((!same && !(own && mostCells === size)) || (!own && same?.unnamed)) {
      p.unnamed = true;
    }
    p.acrossChanged = true;
    panels.push(p);
    if (same) {
      renamed.set(same, p);
    }
  }
  const pieces = new Map<string, KeptRect | 'lost'>(before?.pieces ?? []);
  for (const [key, q] of pieces) {
    const next = q !== 'lost' ? renamed.get(q) : undefined;
    if (next) {
      pieces.set(key, next);
    }
  }
  for (const m of made) {
    const c = cellOf(walls, m.at);
    const p = c ? holder(c.row * cols + c.col) : undefined;
    pieces.set(keyOf(m.origin), p ?? 'lost');
  }
  const state: CutState = {...after0, panels, lost: [], leftovers: [], pieces, newPage: panels.length === 0 && isNewPage(walls)};
  return {state, reason: ''};
}

/** A space's runs (row, first and last column, from the top) as one run on each row from its first row, or null when they are not. */
function oneRunEach(triples: number[]): RowRuns | null {
  const runs: number[] = [];
  const r0 = triples[0];
  for (let k = 0; k < triples.length; k += 3) {
    if (triples[k] !== r0 + k / 3) {
      return null;
    }
    runs.push(triples[k + 1], triples[k + 2]);
  }
  return runs.length > 0 ? {r0, runs} : null;
}

/** The number of cells a region's runs hold. */
function countAll(rr: RegionRuns): number {
  let n = 0;
  for (let k = 0; k < rr.runs.length; k += 2) {
    n += rr.runs[k + 1] - rr.runs[k] + 1;
  }
  return n;
}

/** The number of cells of a kept panel. */
function cellCount(q: KeptRect, fixed: CellGrid): number {
  return q.rect ? (q.rect.c1 - q.rect.c0 + 1) * (q.rect.r1 - q.rect.r0 + 1) : countAll(runsOf(regionOf(fixed, q)));
}

/** The number of cells a region's runs share with a kept panel, read run by run. */
function overlapOf(rr: RegionRuns, q: KeptRect, fixed: CellGrid): number {
  let n = 0;
  if (q.rect) {
    for (let r = q.rect.r0; r <= q.rect.r1 && r + 1 < rr.start.length; r++) {
      n += countOnRow(rr, r, q.rect.c0, q.rect.c1);
    }
    return n;
  }
  const qr = runsOf(regionOf(fixed, q));
  for (let r = 0; r + 1 < qr.start.length && r + 1 < rr.start.length; r++) {
    for (let k = qr.start[r]; k < qr.start[r + 1]; k++) {
      n += countOnRow(rr, r, qr.runs[2 * k], qr.runs[2 * k + 1]);
    }
  }
  return n;
}

/**
 * The state with these panels after these changes: this plugin's black lines then, and the bands of the page's lines and
 * of the planned lines in the order the walls are painted. Null when a line is slanted, or when a change takes away a line
 * of the page that is not one of its level or upright black lines (a white mark or a slanted line): the read ink holds it.
 */
function stateWith(base: PageBase, panels: KeptRect[], changes: PlannedChange[]): CutState | null {
  const page = base.page.lines;
  const ownRefs = new Set((page?.lines ?? []).flatMap(l => (l.kind === 'page' ? [l.ref] : [])));
  if (removedPageLines(changes).some(l => !ownRefs.has(l.ref))) {
    return null;
  }
  const lines = ownLinesNow(changes, page);
  const onPage = lines.filter(l => l.kind === 'page').length;
  const bands: Band[] = [];
  const add = (l: {a: Point; b: Point; widthPx: number; white?: boolean}, line: number): boolean => {
    const b = bandOf(l, base.fixed);
    if (b === 'slanted') {
      return false;
    }
    if (b) {
      bands.push({...b, white: !!l.white, line});
    }
    return true;
  };
  for (let k = 0; k < onPage; k++) {
    if (!add(lines[k], k)) {
      return null;
    }
  }
  // `ownLinesNow` lists the planned black lines in the order of `plannedLines`, after the page's.
  let black = onPage;
  for (const l of plannedLines(changes)) {
    if (!add(l, l.white ? -1 : black++)) {
      return null;
    }
  }
  return {base, panels, lines, bands};
}

// ---- Looking a panel up -----------------------------------------------------------------------------------------------

const has = (p: KeptRect, i: number, cols: number) => (p.rect ? inRect(p.rect, i % cols, Math.floor(i / cols)) : p.region !== null && runsHave(runsOf(p.region), i % cols, Math.floor(i / cols)));

/** True when the runs of a region hold the cell: read from its runs, so a region made from runs builds no cells for it. */
function runsHave(rr: RegionRuns, c: number, r: number): boolean {
  if (r < 0 || r + 1 >= rr.start.length) {
    return false;
  }
  for (let k = rr.start[r]; k < rr.start[r + 1]; k++) {
    if (c >= rr.runs[2 * k] && c <= rr.runs[2 * k + 1]) {
      return true;
    }
  }
  return false;
}

/** The kept panel at a cell, 'outer' for a space that reaches every edge of the page, or 'unknown'. */
export function panelAtCell(state: CutState, i: number): KeptRect | 'outer' | 'unknown' {
  const {cols} = state.base.fixed;
  const found = state.panels.find(p => has(p, i, cols));
  if (found) {
    return found;
  }
  // A panel made by a change but not kept (`lost`) may lie where the page as read had an open space.
  if (state.lost?.some(b => inRect(b, i % cols, Math.floor(i / cols)))) {
    return 'unknown';
  }
  const id = state.base.label[i];
  const row = Math.floor(i / cols);
  // The gutters of a cut panel belong to the space they open onto; the newest cut is asked first.
  const left = id > 0 && state.base.outer[id] ? null : state.leftovers?.find(l => inRect(l.box, i % cols, row));
  const open = (id > 0 && state.base.outer[id]) || left?.open === 'outer';
  // A cell of the open space that a later line covers is a wall now.
  return open && !wallAt(state, i) ? 'outer' : 'unknown';
}

const selectedOf = new WeakMap<SelectedPanel, KeptRect>();

/** The kept panel as the planners take it, chosen at this point. Its cells are made from its rectangle only when read. */
export function asSelected(state: CutState, p: KeptRect, point: Point): SelectedPanel {
  const {fixed} = state.base;
  let out: SelectedPanel;
  if (p.region) {
    out = {point, region: p.region, bounds: p.bounds, rects: p.rects, emptyPage: false};
  } else {
    out = {point, region: regionOf(fixed, p), bounds: p.bounds, rects: [p.bounds], emptyPage: false};
    keepCore(out, p.bounds);
  }
  selectedOf.set(out, p);
  return out;
}

const regions = new WeakMap<KeptRect, CellGrid>();
/** The kept rectangle each region made by `regionOf` stands for. */
const regionOwners = new WeakMap<CellGrid, KeptRect>();

/**
 * The cells of a kept panel as a region. For a kept rectangle it is one object for as long as the panel is kept, and its
 * cells are made from the rectangle only when something reads them. So every answer about the panel names the same region,
 * as the panel finder names one panel by one region on one set of walls.
 */
export function regionOf(fixed: CellGrid, p: KeptRect): CellGrid {
  if (p.region) {
    return p.region;
  }
  let region = regions.get(p);
  if (!region) {
    const rect = p.rect as CellRect;
    let cells: Uint8Array | null = null;
    region = {cols: fixed.cols, rows: fixed.rows, cell: fixed.cell} as CellGrid;
    Object.defineProperty(region, 'cells', {enumerable: true, get: () => (cells ??= rectRegion(fixed, rect).cells)});
    markBox(region, rect);
    regions.set(p, region);
    regionOwners.set(region, p);
  }
  return region;
}

/**
 * Whether the page after the steps has no closed panel, as `isNewPage` answers it on the walls: true on a page known to be
 * new, false when a kept panel is at least MIN_PANEL_PX wide and high (its cells are a closed space of that size), and null
 * when the kept panels cannot tell.
 */
export function stateIsNew(state: CutState): boolean | null {
  if (onNewPage(state)) {
    return true;
  }
  return state.panels.some(p => p.bounds.right - p.bounds.left >= MIN_PANEL_PX && p.bounds.bottom - p.bounds.top >= MIN_PANEL_PX) ? false : null;
}

/**
 * The panel finder's answer at a page point on the walls after the steps (`findPanel`), from the kept panels: the kept
 * panel at the point's cell, or at the empty cell nearest a point on a wall; 'whole-page' in the space round the panels, and
 * 'off-page' off the page. `OnCells` when the kept panels cannot tell, as in a space that is not kept.
 */
export function stateFinder(state: CutState): (q: Point) => PanelFind {
  const {fixed} = state.base;
  return q => {
    const c = cellOf(fixed, q);
    if (!c) {
      return {kind: 'none', reason: 'off-page'};
    }
    let i = c.row * fixed.cols + c.col;
    if (wallAt(state, i)) {
      const open = nearestEmptyCell(wallsOf(state), c);
      if (!open) {
        throw new OnCells('no empty cell near a tap');
      }
      i = open.row * fixed.cols + open.col;
    }
    const found = panelAtCell(state, i);
    if (found === 'unknown') {
      throw new OnCells('space not kept');
    }
    // A small space closed off on the cells only (`selectedAt`).
    if (found === 'outer' && closedWithin(state, i, SMALL_SPACE_CELLS)) {
      throw new OnCells('a small space closed off on the cells');
    }
    if (found === 'outer' && !reachesEdge(state, i)) {
      throw new OnCells('an open space that may be closed now');
    }
    if (found === 'outer' && reachedEdgeSince(state)) {
      throw new OnCells('an open space that sides at the page edge may have closed');
    }
    return found === 'outer' ? {kind: 'none', reason: 'whole-page'} : {kind: 'panel', region: regionOf(fixed, found), bounds: found.bounds, rects: found.region ? found.rects : [found.bounds]};
  };
}

/** The cells of a box as a region. */
function rectRegion(grid: CellGrid, b: CellRect): CellGrid {
  const cells = new Uint8Array(grid.cols * grid.rows);
  for (let r = b.r0; r <= b.r1; r++) {
    cells.fill(1, r * grid.cols + b.c0, r * grid.cols + b.c1 + 1);
  }
  return {cols: grid.cols, rows: grid.rows, cell: grid.cell, cells};
}

/** The kept panel a selected panel came from, if it came from one. */
export function keptOf(panel: SelectedPanel): KeptRect | null {
  return selectedOf.get(panel) ?? null;
}

/** True when the kept panel holds the cell of this point, as `cellIn` on its region answers. */
function holdsCell(p: KeptRect, grid: CellGrid, q: Point): boolean {
  const c = cellOf(grid, q);
  return c !== null && has(p, c.row * grid.cols + c.col, grid.cols);
}

/** True when the selected panel holds the point's cell (`cellIn(panel.region, q)`), answered from the kept panel; null when it is not kept. */
export function panelHolds(state: CutState, panel: SelectedPanel, q: Point): boolean | null {
  const p = keptOf(panel) ?? regionOwners.get(panel.region) ?? null;
  return p && holdsCell(p, state.base.fixed, q);
}

/** True when the page after the steps has no panel (`isNewPage`): none is kept or lost, and the page was new as read or after Start again. */
export function onNewPage(state: CutState): boolean {
  return state.panels.length === 0 && !state.lost?.length && state.newPage === true;
}

/** The piece a step made, by its name: kept, `lost` when it was not kept, or undefined when the step made no such piece. */
export function pieceOf(state: CutState, ref: Origin): KeptRect | 'lost' | undefined {
  // Measured from a step's walls with no kept panels before it, a piece of an earlier request is not known.
  return state.pieces?.get(keyOf(ref)) ?? (state.base.unnamed ? 'lost' : undefined);
}

/** True when the kept panel is still a panel after the steps, not cut since. */
export const stillKept = (state: CutState, p: KeptRect): boolean => state.panels.includes(p);

/**
 * The point `deepPoint` finds in a kept rectangle of empty cells when it scans the whole page: the cells farthest from the
 * rectangle's sides, counted in cells with the corners (chessboard distance); of those, the one nearest the middle of the
 * page; of those, the lowest, then the furthest right.
 */
export function deepPointIn(state: CutState, p: KeptRect, size: Size): Point | null {
  if (!p.rect) {
    return null;
  }
  const {cols, rows, cell} = state.base.fixed;
  const {c0, c1, r0, r1} = p.rect;
  const reach = Math.floor(Math.min(c1 - c0, r1 - r0) / 2);
  const middle = (lo: number, hi: number) => (lo + hi) / 2;
  const pageC = middle(0, Math.min(cols - 1, Math.ceil(size.width / cell) - 1));
  const pageR = middle(0, Math.min(rows - 1, Math.ceil(size.height / cell) - 1));
  // Nearest the middle; between two as near, the larger, which the scan from the far end meets first.
  const nearest = (lo: number, hi: number, to: number) => Math.min(hi, Math.max(lo, to === Math.floor(to) ? to : Math.ceil(to)));
  const c = nearest(c0 + reach, c1 - reach, pageC);
  const r = nearest(r0 + reach, r1 - reach, pageR);
  return {x: (c + 0.5) * cell, y: (r + 0.5) * cell};
}

/** The page as the plan has it: its size and margins, for the area inside the margins. */
export type PageArea = {size: Size; margin: Margins};

/**
 * The panel at a page point, as `panelAtPoint` answers it on the walls after the steps: the area inside the margins on a
 * page with no panel, the kept panel under the point, or the one at the empty cell nearest a point on a border. Null where
 * the cells find no panel; `OnCells` when the kept panels cannot tell.
 */
export function selectedAt(state: CutState, area: PageArea, q: Point): SelectedPanel | null {
  const {fixed} = state.base;
  if (onNewPage(state)) {
    // `emptyPagePanel` on a page known to be new: the area inside the margins, when the point lies in it.
    const rect = insideMargin(area.size, area.margin);
    if (!rect || q.x < rect.left || q.x >= rect.right || q.y < rect.top || q.y >= rect.bottom) {
      return null;
    }
    const {cols, rows, cell} = fixed;
    const cells = new Uint8Array(cols * rows);
    const [c0, c1] = [Math.max(0, Math.floor(rect.left / cell)), Math.min(cols - 1, Math.ceil(rect.right / cell) - 1)];
    const [r0, r1] = [Math.max(0, Math.floor(rect.top / cell)), Math.min(rows - 1, Math.ceil(rect.bottom / cell) - 1)];
    for (let r = r0; r <= r1; r++) {
      cells.fill(1, r * cols + c0, r * cols + c1 + 1);
    }
    const sel: SelectedPanel = {point: q, region: {cols, rows, cell, cells}, bounds: rect, rects: [rect], emptyPage: true};
    markBox(sel.region, {c0, c1, r0, r1});
    const walls = gridOf(state);
    const ctx: PlanContext = {walls, changes: [], page: state.base.page.lines, ink: state.base.page.ink ?? null};
    const known = panelToSplit(walls, sel, ctx);
    selectedOf.set(sel, {rect: null, region: sel.region, bounds: sel.bounds, rects: sel.rects, known, ok: 'frame' in known, origin: null, lineage: []});
    return sel;
  }
  // With no kept panel big enough to make the page not new, the page may be new, and then every point inside the margins
  // is in the area inside them: a question of the whole page's cells (TASK-0085, seed 1292).
  if (stateIsNew(state) === null) {
    throw new OnCells('whether the page is new');
  }
  const c = cellOf(fixed, q);
  if (!c) {
    return null;
  }
  let i = c.row * fixed.cols + c.col;
  let found = panelAtCell(state, i);
  // On a wall the panel finder starts from the nearest empty cell; a wall cell may lie in the space round the panels as
  // the kept panels tell it, while the nearest empty cell is in a small space closed off on the cells.
  if ((found === 'unknown' || found === 'outer') && wallAt(state, i)) {
    const open = nearestEmptyCell(gridOf(state), c);
    if (!open) {
      return null;
    }
    i = open.row * fixed.cols + open.col;
    found = panelAtCell(state, i);
  }
  if (found === 'unknown') {
    throw new OnCells(state.lost?.some(b => inRect(b, i % fixed.cols, Math.floor(i / fixed.cols))) ? 'tap in a piece not kept' : 'space not kept');
  }
  // The ends of two new lines can meet across a gutter one cell high, though not in pixels: the cells see a small closed
  // space there, which the outlines take for the space round the panels (TASK-0081, "Cases where cells and outlines disagree").
  if (found === 'outer' && !wallAt(state, i) && closedWithin(state, i, SMALL_SPACE_CELLS)) {
    throw new OnCells('a small space closed off on the cells');
  }
  if (found === 'outer' && !wallAt(state, i) && !reachesEdge(state, i)) {
    throw new OnCells('an open space that may be closed now');
  }
  if (found === 'outer' && reachedEdgeSince(state)) {
    throw new OnCells('an open space that sides at the page edge may have closed');
  }
  return found === 'outer' ? null : asSelected(state, found, q);
}

/**
 * One point inside each panel of the kept state, in reading order, for a line added with no panel selected (TASK-0106): the
 * middle of the largest rectangle of the panel's own cells, as Select all picks it. On a page known to be new, the one panel
 * is the area inside the margins (none when the margins leave no room). `OnCells` when the kept panels cannot tell whether the
 * page is new, or a space was not kept. It reads no cell and paints no wall.
 */
export function everyPanelPoints(state: CutState, area: PageArea): Point[] {
  if (onNewPage(state)) {
    const rect = insideMargin(area.size, area.margin);
    return rect ? [{x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2}] : [];
  }
  if (stateIsNew(state) === null) {
    throw new OnCells('whether the page is new');
  }
  if (state.lost?.length) {
    throw new OnCells('a panel not kept');
  }
  // A panel of the page as read whose place no kept panel fills was left out as not kept (`panel beside the change not kept`):
  // each kept panel lies in a panel of the page (a piece of it) or holds one (a merge), give or take a gap.
  const slack = 8;
  const within = (a: Rect, b: Rect) => a.left >= b.left - slack && a.right <= b.right + slack && a.top >= b.top - slack && a.bottom <= b.bottom + slack;
  if (state.base.panels.some(b => b.bounds.right - b.bounds.left >= MIN_PANEL_PX && b.bounds.bottom - b.bounds.top >= MIN_PANEL_PX && !state.panels.some(p => within(p.bounds, b.bounds) || within(b.bounds, p.bounds)))) {
    throw new OnCells('a panel not kept');
  }
  const size = (r: Rect) => (r.right - r.left) * (r.bottom - r.top);
  // A panel narrower or lower than MIN_PANEL_PX is none for a tap, so it is none here either (as on the walls, `measureOutlines`).
  return state.panels
    .filter(p => p.bounds.right - p.bounds.left >= MIN_PANEL_PX && p.bounds.bottom - p.bounds.top >= MIN_PANEL_PX)
    .map(p => {
      const biggest = p.rects.reduce((a, b) => (size(b) > size(a) ? b : a), p.rects[0] ?? p.bounds);
      return {bounds: p.bounds, at: {x: (biggest.left + biggest.right) / 2, y: (biggest.top + biggest.bottom) / 2}};
    })
    .sort((p, q) => p.bounds.top - q.bounds.top || p.bounds.left - q.bounds.left)
    .map(p => p.at);
}

/** The most cells of a space round the panels that `closedWithin` walks before it takes the space for open. */
const SMALL_SPACE_CELLS = 64;

/**
 * The most cells of a thin space (no cell of it has empty cells on all four sides) that `closedWithin` walks. The ends of two
 * lines can close off a gutter one cell wide along a whole side of a panel: 87 cells on a page of 700 by 900 (TASK-0085,
 * seventh round). A page of 1920 by 2560 has 640 rows of cells.
 */
const THIN_SPACE_CELLS = 4096;

/**
 * True when the empty cells joined to cell `i` (side by side, as a flood fill joins them) reach no edge of the page and are
 * no more than `limit`, or are a thin space of no more than `THIN_SPACE_CELLS` (`thinClosedOf`).
 */
/** For each kept state, the empty cells already known to reach the page edge, or not to. */
const edgeKnown = new WeakMap<CutState, Map<number, boolean>>();

/**
 * True when empty cells lead from this cell to the page edge, so its space is open still. A space that was open may have
 * been closed by lines drawn later, however large it is (TASK-0124, seed 1180 of `npm run both-ways`). The walk heads for
 * the nearest edge first, so in an open space it is over after a few hundred cells.
 */
function reachesEdge(state: CutState, start: number): boolean {  const {cols, rows} = state.base.fixed;
  let known = edgeKnown.get(state);
  if (!known) {
    edgeKnown.set(state, (known = new Map()));
  }
  const before = known.get(start);
  if (before !== undefined) {
    return before;
  }
  const sc = start % cols;
  const sr = (start - sc) / cols;
  // The ways out, the nearest edge last, so it is walked first.
  const steps = ([[-1, 0, sc], [1, 0, cols - 1 - sc], [0, -1, sr], [0, 1, rows - 1 - sr]] as const).slice().sort((x, y) => y[2] - x[2]);
  // The walk is no part of what a measure reads, as in `closedWithin`.
  const outer = reading;
  reading = null;
  try {
    const seen = new Set<number>([start]);
    const stack = [start];
    let open = false;
    while (stack.length > 0 && !open) {
      const i = stack.pop()!;
      const c = i % cols;
      const r = (i - c) / cols;
      for (const [dc, dr] of steps) {
        const x = c + dc;
        const y = r + dr;
        if (x < 0 || x >= cols || y < 0 || y >= rows) {
          open = true;
          break;
        }
        const next = y * cols + x;
        if (!seen.has(next) && !wallAt(state, next)) {
          seen.add(next);
          stack.push(next);
        }
      }
    }
    seen.forEach(i => known!.set(i, open));
    return open;
  } finally {
    reading = outer;
  }
}

/** For each kept state, whether a line drawn after the page was read covers a cell at the edge of the page. */
const drawnToEdge = new WeakMap<CutState, boolean>();

/**
 * True when a line of the plan reaches the page edge where the page as read was empty, as a side moved to the edge does
 * (TASK-0176, ISS-0008). Such lines can close off a space that still touches the edge: the cells find a panel in it, since
 * only a space that reaches all four edges is none, while the outlines know it as the space round the panels. Read from the
 * cells at the edge only, once for each state.
 */
function reachedEdgeSince(state: CutState): boolean {
  let known = drawnToEdge.get(state);
  if (known === undefined) {
    const {cols, rows} = state.base.fixed;
    // The look is no part of what a measure reads (`measuring`): it only sends a tap to the cells.
    const outer = reading;
    reading = null;
    const drawn = (i: number) => state.base.label[i] > 0 && wallAt(state, i);
    known = false;
    for (let c = 0; c < cols && !known; c++) {
      known = drawn(c) || drawn((rows - 1) * cols + c);
    }
    for (let r = 0; r < rows && !known; r++) {
      known = drawn(r * cols) || drawn(r * cols + cols - 1);
    }
    reading = outer;
    drawnToEdge.set(state, known);
  }
  return known;
}

function closedWithin(state: CutState, i: number, limit: number): boolean {
  // The walk is no part of what a measure reads (`measuring`): it only sends a tap to the cells.
  const outer = reading;
  reading = null;
  try {
    return closedWithinOf(state, i, limit) || thinClosedOf(state, i, THIN_SPACE_CELLS);
  } finally {
    reading = outer;
  }
}

/**
 * True when the empty cells joined to cell `i` reach no edge of the page, are no more than `limit`, and none of them has
 * empty cells on all four sides. The walk stops at the first such cell, so in the space round the panels, whose gutters
 * are wider than two cells, it reads a few cells only.
 */
function thinClosedOf(state: CutState, i: number, limit: number): boolean {
  const {cols, rows} = state.base.fixed;
  const empty = (c: number, r: number): boolean | null => (c < 0 || r < 0 || c >= cols || r >= rows ? null : !wallAt(state, r * cols + c));
  const seen = new Set<number>([i]);
  const stack = [i];
  while (stack.length > 0) {
    const k = stack.pop() as number;
    const c = k % cols;
    const r = (k - c) / cols;
    const around = [empty(c + 1, r), empty(c - 1, r), empty(c, r + 1), empty(c, r - 1)];
    if (around.includes(null) || around.every(e => e)) {
      return false;
    }
    const next = [k + 1, k - 1, k + cols, k - cols];
    for (let n = 0; n < 4; n++) {
      if (around[n] && !seen.has(next[n])) {
        seen.add(next[n]);
        if (seen.size > limit) {
          return false;
        }
        stack.push(next[n]);
      }
    }
  }
  return true;
}

/** `closedWithin` without the pause of `measuring`. */
function closedWithinOf(state: CutState, i: number, limit: number): boolean {
  const {cols, rows} = state.base.fixed;
  const seen = new Set<number>([i]);
  const stack = [i];
  while (stack.length > 0) {
    const k = stack.pop() as number;
    const c = k % cols;
    const r = (k - c) / cols;
    for (const [cc, rr] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) {
      if (cc < 0 || rr < 0 || cc >= cols || rr >= rows) {
        return false;
      }
      const n = rr * cols + cc;
      if (seen.has(n) || wallAt(state, n)) {
        continue;
      }
      seen.add(n);
      if (seen.size > limit) {
        return false;
      }
      stack.push(n);
    }
  }
  return true;
}

/**
 * The gutters a cut leaves in a panel, and the space they open onto. Along each side of the old panel, the stretches no
 * piece's side covers are the gutters' mouths; from the middle of each, the walk goes out of the panel, and the first cell
 * past its old border says where it leads (`panelAtCell` before the cut). A mouth missed here only makes the gutter
 * `closed`, which sends a step that reaches it to the cells.
 */
function leftoverOf(before: CutState, after: CutState, parent: KeptRect, parts: Rect[], emptyPage: boolean): Leftover[] {
  const k = parent.known;
  if (emptyPage || !parent.rect || !k || !('frame' in k)) {
    return [];
  }
  const {fixed} = before.base;
  const {cell, cols} = fixed;
  const R = k.frame.rect;
  const box = cellBoxOf(R, cell, fixed);
  const answers = new Set<'outer' | 'closed' | 'unknown'>();
  for (const s of SIDES) {
    const level = isLevel(s);
    const [lo, hi] = level ? [R.left, R.right] : [R.top, R.bottom];
    const covered = parts
      .filter(r => Math.abs(r[s] - R[s]) <= 0.5)
      .map(r => (level ? [r.left, r.right] : [r.top, r.bottom]))
      .sort((a, b) => a[0] - b[0]);
    const mouths: number[] = [];
    let from = lo;
    for (const [a, b] of [...covered, [hi, hi]]) {
      if (a - from > cell) {
        mouths.push((from + a) / 2);
      }
      from = Math.max(from, b);
    }
    const out = STEP[s];
    for (const m of mouths) {
      let [cc, rr] = level ? [Math.floor(m / cell), Math.floor(R[s] / cell)] : [Math.floor(R[s] / cell), Math.floor(m / cell)];
      if (wallAt(after, rr * cols + cc)) {
        answers.add('closed');
        continue;
      }
      let answer: 'outer' | 'closed' | 'unknown' = 'unknown';
      for (;;) {
        cc += out.x;
        rr += out.y;
        if (cc < 0 || rr < 0 || cc >= cols || rr >= fixed.rows) {
          break;
        }
        const i = rr * cols + cc;
        if (wallAt(after, i)) {
          answer = 'closed';
          break;
        }
        if (!inRect(box, cc, rr)) {
          answer = panelAtCell(before, i) === 'outer' ? 'outer' : 'unknown';
          break;
        }
      }
      answers.add(answer);
    }
  }
  const open = answers.has('outer') ? 'outer' : answers.has('unknown') ? 'unknown' : 'closed';
  return [{box, open}];
}

/** The cells a page rectangle covers, with the cells of its borders round it (BORDER_MAX_CELLS), kept on the page. */
function cellBoxOf(r: Rect, cell: number, grid: CellGrid): CellRect {
  const m = BORDER_MAX_CELLS;
  return {c0: Math.max(0, Math.floor(r.left / cell) - m), c1: Math.min(grid.cols - 1, Math.floor(r.right / cell) + m), r0: Math.max(0, Math.floor(r.top / cell) - m), r1: Math.min(grid.rows - 1, Math.floor(r.bottom / cell) + m)};
}

const boundsOf = (b: CellRect, cell: number): Rect => ({left: b.c0 * cell, top: b.r0 * cell, right: (b.c1 + 1) * cell, bottom: (b.r1 + 1) * cell});

// ---- The facts a line needs ------------------------------------------------------------------------------------------

const STEP: Record<Side, Point> = {top: {x: 0, y: -1}, bottom: {x: 0, y: 1}, left: {x: -1, y: 0}, right: {x: 1, y: 0}};
const OPPOSITE: Record<Side, Side> = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'};
const holds = (outer: Rect, inner: Rect) => outer.left <= inner.left && outer.top <= inner.top && outer.right >= inner.right && outer.bottom >= inner.bottom;

/** True when the line runs through more than FRINGE_CELLS cells of a full rectangle, as `crossesPanel` counts them. */
function crossesRect(bounds: Rect, cell: number, l: InfLine): boolean {
  const steep = Math.abs(l.d.y) >= Math.abs(l.d.x);
  const [first, last] = steep ? [bounds.top, bounds.bottom] : [bounds.left, bounds.right];
  let cells = 0;
  for (let v = first + cell / 2; v < last; v += cell) {
    const p = steep ? {x: l.p.x + (l.d.x * (v - l.p.y)) / l.d.y, y: v} : {x: v, y: l.p.y + (l.d.y * (v - l.p.x)) / l.d.x};
    if (p.x >= bounds.left && p.x < bounds.right && p.y >= bounds.top && p.y < bounds.bottom) {
      cells++;
    }
  }
  return cells > FRINGE_CELLS;
}

/** Why a kept panel cannot be cut on outlines, for the count of the steps sent to the cells. */
function whyNotCut(p: KeptRect): string {
  const k = p.known;
  if (!k) {
    return 'panel kept without facts';
  }
  if (!('frame' in k)) {
    return 'quad' in k ? 'panel with a slanted side' : 'panel without four straight sides';
  }
  if (!p.rect && p.space === undefined) {
    return 'panel with ink inside';
  }
  return 'side with no border inside the page';
}

/**
 * The point of `points` that `spaceAt` picks on the walls of a kept state, with no space labelled: of the points on an
 * empty cell, the first in the largest space. A kept rectangle is a closed box of empty cells, so its space is its cells.
 * `OnCells` when a point lies in a space that is not a kept rectangle.
 */
export function keptSpaceAt(state: CutState, points: Point[]): Point | null {
  const {fixed} = state.base;
  let best: {area: number; at: Point} | null = null;
  for (const p of points) {
    const c = cellOf(fixed, p);
    if (!c || wallAt(state, c.row * fixed.cols + c.col)) {
      continue;
    }
    const found = panelAtCell(state, c.row * fixed.cols + c.col);
    if (found === 'unknown' || found === 'outer' || (!found.rect && found.space === undefined)) {
      throw new OnCells('pieces to select: a point in a space not kept');
    }
    const area = found.rect ? (found.rect.c1 - found.rect.c0 + 1) * (found.rect.r1 - found.rect.r0 + 1) : (found.space as number);
    if (!best || area > best.area) {
      best = {area, at: p};
    }
  }
  return best?.at ?? null;
}

/**
 * What snapping reads about the panels of a kept state (`SnapFacts`), with no panel measured or filled: the shape of a
 * kept panel is its kept facts, and the panel at a point is the kept panel there. `OnCells` when a panel was kept without
 * facts, or when a gap beside the panel opens onto a space the kept panels cannot tell.
 */
export function snapFacts(state: CutState): SnapFacts {
  const {fixed} = state.base;
  return {
    crosses: lineFacts(state, []).crosses,
    shape: panel => {
      const known = keptOf(panel)?.known;
      if (!known || 'message' in known) {
        throw new OnCells('snapping: panel kept without facts');
      }
      return 'quad' in known ? {shape: known.quad, frame: null, own: quadOwnSides(known.quad)} : {shape: known.frame.rect, frame: known.frame, own: known.own};
    },
    // From the walls of each row as runs, made once per row: the same answer as `wallAt`, read many times by `neighbourPlaces`.
    wallAt: i => {
      const c = i % fixed.cols;
      return inRuns(rowWalls(state, (i - c) / fixed.cols), c);
    },
    rowWalls: r => rowWalls(state, r),
    panelAt: q => {
      const c = cellOf(fixed, q);
      const found = c ? panelAtCell(state, c.row * fixed.cols + c.col) : 'outer';
      if (found === 'unknown') {
        throw new OnCells('snapping: a gap beside the panel in a space not kept');
      }
      return found === 'outer' ? {kind: 'none'} : {kind: 'panel', bounds: found.bounds};
    },
  };
}

/**
 * The facts of `planPageLine` from the kept panels before a step. `hits` collects each panel found across a border,
 * which the caller checks afterwards.
 */
export function lineFacts(state: CutState, hits: KeptRect[]): LineFacts {
  const {fixed} = state.base;
  const keptAt = (panel: SelectedPanel): KeptRect => {
    const p = keptOf(panel);
    if (!p) {
      throw new OnCells('panel not kept');
    }
    return p;
  };
  return {
    crosses: (panel, axis) => {
      const p = keptAt(panel);
      return p.rect ? crossesRect(p.bounds, fixed.cell, axis) : crossesPanel(panel, axis);
    },
    known: panel => {
      const p = keptAt(panel);
      if (!p.ok || !p.known) {
        throw new OnCells(whyNotCut(p));
      }
      return p.known;
    },
    sharer: (panel, known, side, from) => {
      // Across a slanted side the walk goes square to its border (`sharerAt`), and the panel there is taken as it is.
      const slant = 'quad' in known && known.quad.sides[side].line ? known.quad : null;
      // `sharesBorderAt`, one cell at a time: across the border's wall cells, then a run of empty cells.
      const out = slant ? outOf(slant, side) : STEP[side];
      const at = (px: number): Point => ({x: from.x + out.x * px, y: from.y + out.y * px});
      const wallAtPx = (px: number): boolean | null => {
        const c = cellOf(fixed, at(px));
        return c ? wallAt(state, c.row * fixed.cols + c.col) : null;
      };
      let px = 0;
      for (let k = 0; k <= BORDER_MAX_CELLS + 1 && wallAtPx(px) === true; k++) {
        px += fixed.cell;
      }
      for (let d = 0; d <= GAP_RUN_MAX_PX; d += fixed.cell) {
        if (wallAtPx(px + d) !== false) {
          return null;
        }
      }
      const q = at(px);
      const c = cellOf(fixed, q) as {col: number; row: number};
      const found = panelAtCell(state, c.row * fixed.cols + c.col);
      if (found === 'outer') {
        return null;
      }
      if (found === 'unknown') {
        throw new OnCells('space across a border not kept');
      }
      const self = keptAt(panel);
      if (found === self || holds(found.bounds, self.bounds)) {
        return null;
      }
      if (slant) {
        return asSelected(state, found, q);
      }
      // A cut piece's own sides were not measured on the cells: a border of this plugin that it shares, kept whole, is
      // measured only there. Its other sides were measured on the cells.
      if (self.origin !== null && self.known && ('frame' in self.known ? self.known.own[side] : 'quad' in self.known && self.known.quad.sides[side].own)) {
        throw new OnCells('border shared with a cut piece');
      }
      if (!found.known) {
        throw new OnCells('panel across a border not measured');
      }
      const apart = Math.abs(sideMiddle(found.known)(OPPOSITE[side]) - sideMiddle(known)(side));
      if (apart > WHITE_MARK_PAD_PX) {
        return null;
      }
      hits.push(found);
      return asSelected(state, found, q);
    },
    same: (beyond, panel) => {
      const p = keptOf(beyond);
      return p !== null && p === keptOf(panel) && holdsCell(p, fixed, panel.point);
    },
  };
}

// ---- Whether the selected panels can merge ----------------------------------------------------------------------------

/**
 * Whether Merge can work on these panels (`canMerge` in edits.ts), from the kept rectangles, with no panel's cells laid out
 * and no line of cells walked across the whole page. `canMerge` walks every row and every column of cells and links two
 * panels that face each other on at least MIN_STRETCH_CELLS rows or columns in a row: on such a row the cells of one are
 * followed by the cells of the other, no more than MERGE_REACH_PX apart, with one or two runs of wall cells between them.
 * A kept rectangle's cells are its box, so on a row the panels are the boxes that cross it, in order, and only the cells
 * between two boxes are read (`wallAt`). Null when a panel is not a kept rectangle; the caller then asks the cells.
 */
export function mergeableOn(state: CutState, panels: SelectedPanel[]): boolean | null {
  const {fixed} = state.base;
  const shapes: {rows: LineSpans; columns: LineSpans}[] = [];
  for (const p of panels) {
    const k = keptOf(p);
    const shape = k && !p.emptyPage ? spansOf(k, fixed) : null;
    if (!shape) {
      return null;
    }
    shapes.push(shape);
  }
  const {cols, cell} = fixed;
  const reach = Math.ceil(MERGE_REACH_PX / cell);
  const links: {first: number; second: number}[] = [];
  for (const upright of [true, false]) {
    // Upright: the rows of cells, with each panel's run on the row along them; else the columns, with its run on the column.
    const spans = shapes.map(s => (upright ? s.rows : s.columns));
    const at = (line: number, pos: number) => (upright ? line * cols + pos : pos * cols + line);
    const first = Math.min(...spans.map(s => s.first));
    const last = Math.max(...spans.map(s => s.first + s.ends.length / 2 - 1));
    /** For each pair that faces on the line before, how many lines in a row it has faced. */
    let open = new Map<string, number>();
    for (let line = first; line <= last + 1; line++) {
      const here = new Map<string, number>();
      if (line <= last) {
        const crossing = spans
          .map((sp, i) => ({i, s: spanOn(sp, line)}))
          .filter((x): x is {i: number; s: [number, number]} => x.s !== null)
          .sort((a, b) => a.s[0] - b.s[0]);
        for (let n = 1; n < crossing.length; n++) {
          const before = crossing[n - 1];
          const after = crossing[n];
          const from = before.s[1];
          const to = after.s[0];
          if (to - from - 1 > reach) {
            continue;
          }
          let runs = 0;
          for (let k = from + 1; k < to; k++) {
            if (wallAt(state, at(line, k)) && (k === from + 1 || !wallAt(state, at(line, k - 1)))) {
              runs++;
            }
          }
          if (runs >= 1 && runs <= 2) {
            const key = before.i + '|' + after.i;
            here.set(key, (open.get(key) ?? 0) + 1);
          }
        }
      }
      for (const [key, length] of open) {
        if (!here.has(key) && length >= MIN_STRETCH_CELLS) {
          const [a, b] = key.split('|').map(Number);
          links.push({first: a, second: b});
        }
      }
      open = here;
    }
  }
  return connectedPanels(panels.length, links);
}

/** A panel's one run of cells on each line (row or column) from `first` on: `ends` holds its first and last cell, -1 where it has none. */
type LineSpans = {first: number; ends: Int32Array};

/** The run of a panel on a line, or null where it has none. */
function spanOn(s: LineSpans, line: number): [number, number] | null {
  const k = line - s.first;
  return k < 0 || 2 * k >= s.ends.length || s.ends[2 * k] < 0 ? null : [s.ends[2 * k], s.ends[2 * k + 1]];
}

/**
 * The runs of a kept panel's cells on each row and on each column, for `mergeableOn`: a rectangle's are its box, and a
 * panel with a slanted side has them when its cells are one run on every row and on every column, as a four-sided panel's
 * are. Null when a row or a column holds two runs: the caller then asks the cells.
 */
function spansOf(k: KeptRect, fixed: CellGrid): {rows: LineSpans; columns: LineSpans} | null {
  const box = k.rect;
  if (box) {
    const fill = (from: number, to: number, lo: number, hi: number): LineSpans => {
      const ends = new Int32Array(2 * (to - from + 1));
      for (let i = 0; i < ends.length; i += 2) {
        ends[i] = lo;
        ends[i + 1] = hi;
      }
      return {first: from, ends};
    };
    return {rows: fill(box.r0, box.r1, box.c0, box.c1), columns: fill(box.c0, box.c1, box.r0, box.r1)};
  }
  if (!k.region) {
    return null;
  }
  const rr = runsOf(k.region);
  let [r0, r1, c0, c1] = [-1, -1, fixed.cols, -1];
  for (let r = 0; r + 1 < rr.start.length; r++) {
    const n = rr.start[r + 1] - rr.start[r];
    if (n > 1 || (n === 1 && r1 >= 0 && r1 !== r - 1)) {
      return null;
    }
    if (n === 1) {
      r0 = r0 < 0 ? r : r0;
      r1 = r;
      c0 = Math.min(c0, rr.runs[2 * rr.start[r]]);
      c1 = Math.max(c1, rr.runs[2 * rr.start[r] + 1]);
    }
  }
  if (r0 < 0) {
    return null;
  }
  const rows: LineSpans = {first: r0, ends: new Int32Array(2 * (r1 - r0 + 1))};
  // How many rows hold each column: a column is one run when that is the rows from its first to its last.
  const count = new Int32Array(c1 - c0 + 2);
  for (let r = r0; r <= r1; r++) {
    const [a, b] = [rr.runs[2 * rr.start[r]], rr.runs[2 * rr.start[r] + 1]];
    rows.ends[2 * (r - r0)] = a;
    rows.ends[2 * (r - r0) + 1] = b;
    count[a - c0]++;
    count[b - c0 + 1]--;
  }
  const top = columnEnds(rr, c0, c1, r0, r1, false);
  const bottom = columnEnds(rr, c0, c1, r0, r1, true);
  const columns: LineSpans = {first: c0, ends: new Int32Array(2 * (c1 - c0 + 1))};
  let held = 0;
  for (let i = 0; i <= c1 - c0; i++) {
    held += count[i];
    if (top[i] < 0 ? held !== 0 : held !== bottom[i] - top[i] + 1) {
      return null;
    }
    columns.ends[2 * i] = top[i];
    columns.ends[2 * i + 1] = bottom[i];
  }
  return {rows, columns};
}

// ---- The pieces of a cut ----------------------------------------------------------------------------------------------

/**
 * The wall cells on one row after the steps, as sorted runs (first and last column of each): the read ink, then each band
 * over the row in the order the walls are painted, a black line adding its run and a white mark taking it away. The same
 * answer as `wallAt` for every cell of the row, kept per state and row.
 */
function rowWalls(state: CutState, r: number): number[] {
  state.rowWalls ??= new Map();
  const known = state.rowWalls.get(r);
  if (known) {
    return known;
  }
  const {fixed} = state.base;
  const {cols} = fixed;
  const row = fixed.cells.subarray(r * cols, (r + 1) * cols);
  let runs: number[] = [];
  for (let s = row.indexOf(1); s >= 0; ) {
    const e = row.indexOf(0, s);
    runs.push(s, (e < 0 ? cols : e) - 1);
    s = e < 0 ? -1 : row.indexOf(1, e);
  }
  for (const k of bandsByRow(state)[r]) {
    const b = state.bands[k];
    const run = bandRow(b, r);
    if (run) {
      runs = b.white ? withoutRun(runs, run[0], run[1]) : withRun(runs, run[0], run[1]);
    }
  }
  state.rowWalls.set(r, runs);
  return runs;
}

/** True when column c lies in one of the sorted runs (first and last column of each). */
function inRuns(runs: number[], c: number): boolean {
  let [lo, hi] = [0, runs.length / 2 - 1];
  while (lo <= hi) {
    const m = Math.floor((lo + hi) / 2);
    if (c < runs[2 * m]) {
      hi = m - 1;
    } else if (c > runs[2 * m + 1]) {
      lo = m + 1;
    } else {
      return true;
    }
  }
  return false;
}

/** Sorted runs with the cells from lo to hi added, joined with the runs they meet or touch. */
function withRun(runs: number[], lo: number, hi: number): number[] {
  const out: number[] = [];
  let a = lo;
  let b = hi;
  let placed = false;
  for (let k = 0; k < runs.length; k += 2) {
    const x = runs[k];
    const y = runs[k + 1];
    if (y < a - 1) {
      out.push(x, y);
    } else if (x > b + 1) {
      if (!placed) {
        out.push(a, b);
        placed = true;
      }
      out.push(x, y);
    } else {
      a = Math.min(a, x);
      b = Math.max(b, y);
    }
  }
  if (!placed) {
    out.push(a, b);
  }
  return out;
}

/** Sorted runs with the cells from lo to hi taken away. */
function withoutRun(runs: number[], lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < runs.length; k += 2) {
    const x = runs[k];
    const y = runs[k + 1];
    if (y < lo || x > hi) {
      out.push(x, y);
      continue;
    }
    if (x < lo) {
      out.push(x, lo - 1);
    }
    if (y > hi) {
      out.push(hi + 1, y);
    }
  }
  return out;
}


/** The cells of a region found row by row: from row `r0` down, the first and last column of its one run on each row. */
type RowRuns = {r0: number; runs: number[]};

/**
 * The space of empty cells round a cell on the walls after the steps, as the flood fill of the panel finder finds it (cells
 * joined across their sides), worked out from the walls of each row as runs: no grid is painted and no cell is visited one
 * at a time. A reason, as a string, when it is not a space one run wide on each row (a space with ink inside it, which the
 * panel finder would fill in, or a notch), or when it reaches past `limit` (it is not the closed space that was meant).
 */
function spaceRuns(state: CutState, c: number, r: number, limit: CellRect): RowRuns | string {
  const {cols, rows} = state.base.fixed;
  // The runs found on each row, as first and last column: the first run of a row in `first`, any more in `more`. Kept in
  // typed arrays and read with plain loops, with no pair made per run (TASK-0085, eleventh round): the same space as the flood
  // fill of the panel finder.
  const firstA = new Int32Array(rows).fill(-1);
  const firstB = new Int32Array(rows);
  let more: Map<number, number[]> | null = null;
  let lowest = rows;
  let highest = -1;
  const stack: number[] = [r, c];
  while (stack.length > 0) {
    const col = stack.pop() as number;
    const row = stack.pop() as number;
    if (row < limit.r0 || row > limit.r1) {
      return 'reaches past the panel';
    }
    if (holdsColumn(firstA, firstB, more, row, col)) {
      continue;
    }
    // The empty run of this row that holds the column, if the column is empty.
    const walls = rowWalls(state, row);
    let from = 0;
    let lo = -1;
    let hi = -1;
    for (let k = 0; k <= walls.length; k += 2) {
      const to = k < walls.length ? walls[k] - 1 : cols - 1;
      if (from <= col && col <= to) {
        lo = from;
        hi = to;
        break;
      }
      if (k < walls.length) {
        from = walls[k + 1] + 1;
        if (from > col) {
          break;
        }
      }
    }
    if (lo < 0) {
      continue;
    }
    if (lo < limit.c0 || hi > limit.c1) {
      return 'reaches past the panel';
    }
    if (firstA[row] < 0) {
      firstA[row] = lo;
      firstB[row] = hi;
    } else {
      more ??= new Map();
      const list = more.get(row) ?? [];
      list.push(lo, hi);
      more.set(row, list);
    }
    lowest = Math.min(lowest, row);
    highest = Math.max(highest, row);
    for (let next = row - 1; next <= row + 1; next += 2) {
      if (next < 0 || next >= rows) {
        continue;
      }
      // Each empty run of the next row that meets this run, from its first column or this run's, whichever is further on.
      const nextWalls = rowWalls(state, next);
      let start = 0;
      for (let k = 0; k <= nextWalls.length; k += 2) {
        const end = k < nextWalls.length ? nextWalls[k] - 1 : cols - 1;
        if (start <= end && end >= lo && start <= hi && !startsRun(firstA, more, next, start)) {
          stack.push(next, Math.max(start, lo));
        }
        if (k < nextWalls.length) {
          start = nextWalls[k + 1] + 1;
          if (start > hi) {
            break;
          }
        }
      }
    }
  }
  if (highest < 0) {
    return 'no empty cell';
  }
  const runs: number[] = [];
  for (let row = lowest; row <= highest; row++) {
    if (firstA[row] < 0 || more?.has(row)) {
      return 'not one run on each row';
    }
    runs.push(firstA[row], firstB[row]);
  }
  return {r0: lowest, runs};
}

/** True when a run found on this row (`spaceRuns`) holds the column. */
function holdsColumn(firstA: Int32Array, firstB: Int32Array, more: Map<number, number[]> | null, row: number, col: number): boolean {
  if (firstA[row] < 0) {
    return false;
  }
  if (col >= firstA[row] && col <= firstB[row]) {
    return true;
  }
  const list = more?.get(row);
  for (let k = 0; list && k < list.length; k += 2) {
    if (col >= list[k] && col <= list[k + 1]) {
      return true;
    }
  }
  return false;
}

/** True when a run found on this row (`spaceRuns`) starts at this column. */
function startsRun(firstA: Int32Array, more: Map<number, number[]> | null, row: number, at: number): boolean {
  if (firstA[row] === at) {
    return true;
  }
  const list = more?.get(row);
  for (let k = 0; list && k < list.length; k += 2) {
    if (list[k] === at) {
      return true;
    }
  }
  return false;
}

/**
 * A region made from its runs: the cells are laid out only when something reads them, and its runs, bounds and rectangles
 * (as `regionRectangles` lists them: one per stretch of rows with the same run, from the top) come from the runs.
 */
function regionOfRuns(fixed: CellGrid, found: RowRuns): {region: CellGrid; bounds: Rect; rects: Rect[]; size: number; box: CellRect | null} {
  const {cols, rows, cell} = fixed;
  let cells: Uint8Array | null = null;
  const region = {cols, rows, cell} as CellGrid;
  Object.defineProperty(region, 'cells', {
    enumerable: true,
    get: () => {
      if (!cells) {
        cells = new Uint8Array(cols * rows);
        for (let k = 0; k < found.runs.length; k += 2) {
          const r = found.r0 + k / 2;
          cells.fill(1, r * cols + found.runs[k], r * cols + found.runs[k + 1] + 1);
        }
      }
      return cells;
    },
  });
  markRuns(region, found);
  const rects: Rect[] = [];
  let [c0, c1, size] = [cols, -1, 0];
  const n = found.runs.length / 2;
  let top = 0;
  for (let k = 0; k < n; k++) {
    const [a, b] = [found.runs[2 * k], found.runs[2 * k + 1]];
    c0 = Math.min(c0, a);
    c1 = Math.max(c1, b);
    size += b - a + 1;
    if (k === n - 1 || found.runs[2 * k + 2] !== a || found.runs[2 * k + 3] !== b) {
      rects.push({left: a * cell, top: (found.r0 + top) * cell, right: (b + 1) * cell, bottom: (found.r0 + k + 1) * cell});
      top = k + 1;
    }
  }
  const r1 = found.r0 + n - 1;
  const bounds = {left: c0 * cell, top: found.r0 * cell, right: (c1 + 1) * cell, bottom: (r1 + 1) * cell};
  return {region, bounds, rects, size, box: rects.length === 1 ? {c0, c1, r0: found.r0, r1} : null};
}


/** The shortest distance from a line segment to a rectangle, 0 when they meet. */
function segmentToRect(a: Point, b: Point, r: Rect): number {
  const inside = (p: Point) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
  if (inside(a) || inside(b)) {
    return 0;
  }
  const corners = [
    {x: r.left, y: r.top},
    {x: r.right, y: r.top},
    {x: r.right, y: r.bottom},
    {x: r.left, y: r.bottom},
  ];
  const cross = (o: Point, p: Point, q: Point) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const meets = (p: Point, q: Point, s: Point, t: Point) => cross(p, q, s) * cross(p, q, t) <= 0 && cross(s, t, p) * cross(s, t, q) <= 0;
  const toSegment = (p: Point, s: Point, t: Point) => {
    const d = {x: t.x - s.x, y: t.y - s.y};
    const l2 = d.x * d.x + d.y * d.y;
    const k = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - s.x) * d.x + (p.y - s.y) * d.y) / l2)) : 0;
    return Math.hypot(p.x - s.x - k * d.x, p.y - s.y - k * d.y);
  };
  let best = Infinity;
  for (let i = 0; i < 4; i++) {
    const [s, t] = [corners[i], corners[(i + 1) % 4]];
    if (meets(a, b, s, t)) {
      return 0;
    }
    best = Math.min(best, toSegment(a, s, t), toSegment(b, s, t), toSegment(s, a, b), toSegment(t, a, b));
  }
  return best;
}

/**
 * How near a line must come to a kept panel that is not a rectangle (a panel with a slanted side) to change what the
 * planners measure of it (`fourSidedPanel`): the look for a slanted border of the template from the panel's edge and the run
 * of its ink (SLANT_LOOK_PX and SLANT_RUN_MAX_PX, 20 and 48 px), and the white marks that cover that ink, which are read
 * as far out; the walk across a level or upright border reaches less far (44 px). Two cells more for the rounding to cells.
 */
const NEAR_SLANT_PX = 20 + 48 + 8;

/** The place of a cell in rows found as runs, true when one of them holds it. */
const rowRunsHave = (found: RowRuns, c: number, r: number) => r >= found.r0 && 2 * (r - found.r0) < found.runs.length && c >= found.runs[2 * (r - found.r0)] && c <= found.runs[2 * (r - found.r0) + 1];

/** True when a region holds exactly the cells of rows found as runs. */
function runsMatch(rr: RegionRuns, found: RowRuns): boolean {
  const rows = found.runs.length / 2;
  if (rr.runs.length !== found.runs.length) {
    return false;
  }
  for (let k = 0; k < rows; k++) {
    const r = found.r0 + k;
    if (r + 1 >= rr.start.length || rr.start[r + 1] - rr.start[r] !== 1) {
      return false;
    }
    const at = rr.start[r];
    if (rr.runs[2 * at] !== found.runs[2 * k] || rr.runs[2 * at + 1] !== found.runs[2 * k + 1]) {
      return false;
    }
  }
  return true;
}

/** The cells a kept panel may reach: its bounds with the cells of its borders round them (BORDER_MAX_CELLS). */
function reachOf(p: Rect, fixed: CellGrid): CellRect {
  const {cell, cols, rows} = fixed;
  const m = BORDER_MAX_CELLS;
  return {c0: Math.max(0, p.left / cell - m), c1: Math.min(cols - 1, p.right / cell - 1 + m), r0: Math.max(0, p.top / cell - m), r1: Math.min(rows - 1, p.bottom / cell - 1 + m)};
}

/**
 * The pieces of a cut panel that is not a rectangle (a panel with a slanted side, TASK-0081 part d), found on the walls
 * after the cut with no grid painted: from the points the cells way names each piece by, the space round them
 * (`spaceRuns`), each measured for a split as the cells measure it (`measure`). A reason, as a string, when a piece is not
 * one closed space of one run on each row, or when its points do not all lie in it.
 */
function regionPiecesOf(after: CutState, walls: CellGrid, parent: KeptRect, samples: Point[][], measure: Measure, reads: Map<KeptRect, Reads>, now: {flat: OwnLine[]; slanted: OwnLine[]; cut: OwnLine[] | null}): KeptRect[] | string {
  const {fixed} = after.base;
  const pk = parent.known;
  // The parent as four straight sides, and for a slanted cut the lines it drew that are not the parent's slanted sides drawn again.
  const parentQuad = pk && 'quad' in pk ? pk.quad : pk && 'frame' in pk && now.cut ? quadOfFrame(pk.frame) : null;
  const along = (l: OwnLine, s: SlantedLine) => {
    const d = {x: s.b.x - s.a.x, y: s.b.y - s.a.y};
    const length = Math.hypot(d.x, d.y) || 1;
    const off = (p: Point) => Math.abs(d.x * (p.y - s.a.y) - d.y * (p.x - s.a.x)) / length;
    return off(l.a) <= 1 && off(l.b) <= 1;
  };
  const cut = parentQuad && now.cut ? now.cut.filter(l => !SIDES.some(s => parentQuad.sides[s].line && along(l, parentQuad.sides[s].line as SlantedLine))) : [];
  const {cols} = fixed;
  const limit = reachOf(parent.bounds, fixed);
  const out: {found: RowRuns; piece: KeptRect}[] = [];
  for (const points of samples) {
    const mine = points.filter(q => {
      const c = cellOf(fixed, q);
      return c && !wallAt(after, c.row * cols + c.col);
    });
    if (mine.length === 0) {
      return 'piece named otherwise';
    }
    const start = cellOf(fixed, mine[0]) as {col: number; row: number};
    const found = spaceRuns(after, start.col, start.row, limit);
    if (typeof found === 'string') {
      return 'piece of a panel with a slanted side: ' + found;
    }
    const inIt = (q: Point) => {
      const c = cellOf(fixed, q) as {col: number; row: number};
      return rowRunsHave(found, c.col, c.row);
    };
    if (!mine.every(inIt) || out.some(o => rowRunsHave(o.found, start.col, start.row))) {
      return 'piece named otherwise';
    }
    const made = regionOfRuns(fixed, found);
    const selected: SelectedPanel = {point: mine[0], region: made.region, bounds: made.bounds, rects: made.rects, emptyPage: false};
    // The piece's facts from the parent's and the lines now, read on a few cells; else measured as the cells measure them.
    const page = after.base.page;
    let m: {value: PanelToSplit | null; reads: Reads} = parentQuad ? measuring(() => quadOfCutPiece(parentQuad, selected, now.flat, now.slanted, walls, page.walls, page.ink, page.lines?.userLines, cut)) : {value: null, reads: {walls: new Set(), slants: []}};
    if (m.value) {
      piecesFromCut++;
    } else {
      piecesMeasured++;
      m = measuring(() => measure(walls, after, selected));
    }
    const known = m.value as PanelToSplit;
    const rect = made.box;
    const piece: KeptRect = {rect, region: rect ? null : made.region, bounds: made.bounds, rects: rect ? [made.bounds] : made.rects, known, ok: false, origin: null, lineage: [], space: made.size};
    piece.ok = canCut(piece, fixed);
    reads.set(piece, m.reads);
    out.push({found, piece});
  }
  return out.map(o => o.piece);
}

/**
 * A kept panel that is not a rectangle, read again on the walls after a change near it: its cells must be the same space
 * (`spaceRuns` from one of them), and its facts are measured again (`measure`). The same object when nothing changed, a
 * copy with the new facts when they did, or the reason it is no longer kept. Given the state `before` the change (a new
 * border width), its space may also have grown into cells that were walls or shrunk by cells that are walls now
 * (`changedSpace`): the copy then has the new cells.
 */
function regionReadAgain(after: CutState, walls: CellGrid, p: KeptRect, measure: Measure | null, reads: Map<KeptRect, Reads>, before: CutState | null = null): KeptRect | string {
  const k = p.known;
  if (!measure || !p.region || !k || !('quad' in k)) {
    return 'not a box';
  }
  measuredAgain++;
  const rr = runsOf(p.region);
  let r = 0;
  while (r + 1 < rr.start.length && rr.start[r + 1] === rr.start[r]) {
    r++;
  }
  if (r + 1 >= rr.start.length) {
    return 'no cells';
  }
  const found = spaceRuns(after, rr.runs[2 * rr.start[r]], r, reachOf(p.bounds, after.base.fixed));
  if (typeof found === 'string' || !runsMatch(rr, found)) {
    return before ? changedSpace(before, after, walls, p, rr, measure, reads) : 'its space changed';
  }
  const at = {x: (rr.runs[2 * rr.start[r]] + 0.5) * after.base.fixed.cell, y: (r + 0.5) * after.base.fixed.cell};
  const region = p.region;
  const m = measuring(() => measure(walls, after, {point: at, region, bounds: p.bounds, rects: p.rects, emptyPage: false}));
  const known = m.value;
  if (JSON.stringify(known) === JSON.stringify(k)) {
    reads.set(p, m.reads);
    return p;
  }
  const out: KeptRect = {...p, known};
  out.ok = canCut(out, after.base.fixed);
  reads.set(out, m.reads);
  return out;
}

/**
 * A kept panel with a slanted side whose cells a new border width changed, read on the walls after the change: the space
 * round a cell of it that is still empty (`spaceRuns`), measured again as the cells measure it. Kept only when that space
 * is all the panel is now: each cell it lost is a wall after the change, each cell it gained was a wall before, and it is
 * not a rectangle. A copy with the new cells and facts, or the reason it is no longer kept.
 */
function changedSpace(before: CutState, after: CutState, walls: CellGrid, p: KeptRect, rr: RegionRuns, measure: Measure, reads: Map<KeptRect, Reads>): KeptRect | string {
  const {fixed} = after.base;
  const {cols} = fixed;
  const oldRow = (row: number): [number, number] | null | 'many' => {
    if (row + 1 >= rr.start.length || rr.start[row + 1] === rr.start[row]) {
      return null;
    }
    return rr.start[row + 1] - rr.start[row] > 1 ? 'many' : [rr.runs[2 * rr.start[row]], rr.runs[2 * rr.start[row] + 1]];
  };
  // The first cell of the panel from the top that is still empty, and the first and last rows of the panel.
  let start: {col: number; row: number} | null = null;
  let [firstOld, lastOld] = [-1, -1];
  for (let row = 0; row + 1 < rr.start.length; row++) {
    const run = oldRow(row);
    if (run === 'many') {
      return 'its space changed';
    }
    if (!run) {
      continue;
    }
    firstOld = firstOld < 0 ? row : firstOld;
    lastOld = row;
    for (let c = run[0]; c <= run[1] && !start; c++) {
      if (!wallAt(after, row * cols + c)) {
        start = {col: c, row};
      }
    }
  }
  if (!start) {
    return 'its space changed';
  }
  const found = spaceRuns(after, start.col, start.row, reachOf(p.bounds, fixed));
  if (typeof found === 'string') {
    return 'its space changed';
  }
  const lastRow = found.r0 + found.runs.length / 2 - 1;
  const from = Math.min(found.r0, firstOld);
  const to = Math.max(lastRow, lastOld);
  // Cells from a to b on a row are all walls on these walls.
  const allWalls = (s: CutState, row: number, a: number, b: number) => {
    for (let c = a; c <= b; c++) {
      if (!wallAt(s, row * cols + c)) {
        return false;
      }
    }
    return true;
  };
  for (let row = from; row <= to; row++) {
    const run = oldRow(row);
    if (run === 'many') {
      return 'its space changed';
    }
    const now: [number, number] | null = row >= found.r0 && row <= lastRow ? [found.runs[2 * (row - found.r0)], found.runs[2 * (row - found.r0) + 1]] : null;
    if (run && !now ? !allWalls(after, row, run[0], run[1]) : run && now && (!allWalls(after, row, run[0], Math.min(run[1], now[0] - 1)) || !allWalls(after, row, Math.max(run[0], now[1] + 1), run[1]))) {
      return 'its space changed';
    }
    if (now && !run ? !allWalls(before, row, now[0], now[1]) : run && now && (!allWalls(before, row, now[0], Math.min(now[1], run[0] - 1)) || !allWalls(before, row, Math.max(now[0], run[1] + 1), now[1]))) {
      return 'its space changed';
    }
  }
  const made = regionOfRuns(fixed, found);
  if (made.box) {
    return 'its space changed';
  }
  const at = {x: (start.col + 0.5) * fixed.cell, y: (start.row + 0.5) * fixed.cell};
  const m = measuring(() => measure(walls, after, {point: at, region: made.region, bounds: made.bounds, rects: made.rects, emptyPage: false}));
  const out: KeptRect = {...p, region: made.region, bounds: made.bounds, rects: made.rects, space: made.size, known: m.value};
  out.ok = canCut(out, fixed);
  reads.set(out, m.reads);
  return out;
}

/** The full box of empty cells round a cell, found by walking from it in the four directions; null on a wall. */
function boxAround(state: CutState, c: number, r: number): CellRect | null {
  const {cols, rows} = state.base.fixed;
  const empty = (cc: number, rr: number) => cc >= 0 && rr >= 0 && cc < cols && rr < rows && !wallAt(state, rr * cols + cc);
  if (!empty(c, r)) {
    return null;
  }
  let [c0, c1, r0, r1] = [c, c, r, r];
  while (empty(c0 - 1, r)) {
    c0--;
  }
  while (empty(c1 + 1, r)) {
    c1++;
  }
  while (empty(c, r0 - 1)) {
    r0--;
  }
  while (empty(c, r1 + 1)) {
    r1++;
  }
  return {c0, c1, r0, r1};
}

/** True when the box holds no wall and every cell round it (on the page) is a wall: its cells are one closed space. */
function closedBox(state: CutState, b: CellRect): boolean {
  const {fixed} = state.base;
  const {cols, rows} = fixed;
  // Read ink inside the box is a wall unless a white mark cleared it.
  for (let r = b.r0; r <= b.r1; r++) {
    const row = fixed.cells.subarray(r * cols + b.c0, r * cols + b.c1 + 1);
    for (let k = row.indexOf(1); k >= 0; k = row.indexOf(1, k + 1)) {
      if (wallAt(state, r * cols + b.c0 + k)) {
        return false;
      }
    }
  }
  // A black line inside the box is a wall unless a later white mark cleared it.
  for (const x of state.bands) {
    if (x.white || x.c0 > b.c1 || x.c1 < b.c0 || x.r0 > b.r1 || x.r1 < b.r0) {
      continue;
    }
    for (let r = Math.max(b.r0, x.r0); r <= Math.min(b.r1, x.r1); r++) {
      const run = bandRow(x, r);
      for (let c = Math.max(b.c0, run ? run[0] : cols); c <= Math.min(b.c1, run ? run[1] : -1); c++) {
        if (wallAt(state, r * cols + c)) {
          return false;
        }
      }
    }
  }
  const wall = (c: number, r: number) => c < 0 || r < 0 || c >= cols || r >= rows || wallAt(state, r * cols + c);
  for (let c = b.c0; c <= b.c1; c++) {
    if (!wall(c, b.r0 - 1) || !wall(c, b.r1 + 1)) {
      return false;
    }
  }
  for (let r = b.r0; r <= b.r1; r++) {
    if (!wall(b.c0 - 1, r) || !wall(b.c1 + 1, r)) {
      return false;
    }
  }
  return true;
}

const sameLine = (p: OwnLine, q: OwnLine) => p.a.x === q.a.x && p.a.y === q.a.y && p.b.x === q.b.x && p.b.y === q.b.y && p.widthPx === q.widthPx;

/**
 * Checks that a kept rectangle reads on the cells as it is kept: its own sides are the lines the cells would pick
 * (`ownSides` on the border measured one cell at a time, less a side with a border still under its line), and its sides
 * with no border have none. A difference means the plain answer and the cells' answer differ, and the panel is not kept.
 */
/** True when the cells would measure the kept panel as it is kept (`differsOnCells`). */
function readsTheSame(state: CutState, p: KeptRect, ink: InkPixels | null, page: PageLines | null): boolean {
  return differsOnCells(state, p, ink, page) === null;
}
/** The cases where the cells measure a piece otherwise, with their numbers, while `debugOn` was last called. */
export let DEBUG: string[] | null = null;
export const debugOn = () => (DEBUG = []);

function differsOnCells(state: CutState, p: KeptRect, ink: InkPixels | null, page: PageLines | null): {kind: string; detail: string} | null {
  const k = p.known;
  if (!p.rect || !k || !('frame' in k)) {
    return {kind: 'not a rectangle', detail: JSON.stringify(p.bounds)};
  }
  const {measured, own} = factsOn(state, p.bounds, ink, page);
  // A side that is not this plugin's line must measure as kept: the panel across reads its middle (`sideMiddle`).
  const was = k.measured;
  if (SIDES.some(s => measured.sides[s].found !== was.sides[s].found || (!k.own[s] && (measured.sides[s].centre !== was.sides[s].centre || measured.sides[s].thickness !== was.sides[s].thickness || !!measured.sides[s].exact !== !!was.sides[s].exact)))) {
    return {kind: 'a side measures otherwise', detail: 'measured ' + JSON.stringify(measured.sides) + ' kept ' + JSON.stringify(was.sides) + ' own ' + Object.keys(k.own) + ' rect ' + JSON.stringify(p.bounds)};
  }
  const bad = SIDES.filter(s => {
    const mine = k.own[s];
    const theirs = own[s];
    return !(mine && theirs ? sameLine(mine, theirs) : !mine && !theirs);
  });
  return bad.length ? {kind: bad.some(s => k.own[s] && !own[s]) ? 'another line under an own side' : 'own sides differ', detail: 'own ' + bad.join() + ' kept ' + JSON.stringify(bad.map(s => k.own[s])) + ' cells ' + JSON.stringify(bad.map(s => own[s])) + ' rect ' + JSON.stringify(p.bounds)} : null;
}

/**
 * A rectangle's sides as the cells measure them (`panelToSplit`), read one cell at a time: the borders round it
 * (`frameOn`), and its own sides (`ownSides`), less a side where a border is still found under its line once the line is
 * gone.
 */
function factsOn(state: CutState, bounds: Rect, ink: InkPixels | null, page: PageLines | null): {measured: Frame; own: Partial<Record<Side, OwnLine>>} {
  const grid = gridOf(state);
  const measured = frameOn(grid, bounds, false, ink, page?.userLines ?? []);
  // Only lines near the panel can be its sides (`ownSides` takes lines within OWN_SIDE_REACH_PX of a side).
  const reach = NEAR_SIDE_PX;
  const b = bounds;
  const near = state.lines.filter(l => Math.min(l.a.x, l.b.x) <= b.right + reach && Math.max(l.a.x, l.b.x) >= b.left - reach && Math.min(l.a.y, l.b.y) <= b.bottom + reach && Math.max(l.a.y, l.b.y) >= b.top - reach);
  const own = ownSides(measured, near);
  const sides = Object.keys(own) as Side[];
  const skip = new Set(sides.map(s => state.lines.indexOf(own[s] as OwnLine)));
  const under = gridOf(state, skip);
  for (const s of sides) {
    const at = spanOf(own[s] as OwnLine)?.across ?? measured.sides[s].centre;
    if ([0.25, 0.5, 0.75].some(share => {
      const cut = borderAt(under, edgePoint(bounds, s, share, grid.cell), s);
      return cut !== null && Math.abs(cut.centre - at) <= 2 * grid.cell;
    })) {
      delete own[s];
    }
  }
  return {measured, own};
}

/**
 * How far past a corner of a panel the new line along one of its sides may end, at the end on the side `at`: on a border
 * that stays (not this plugin's own line), a new line thinner than that border runs on until its round end reaches the
 * border's outer edge (`pastBorder` in edits.ts), at most half the border's thickness and a pixel of rounding.
 */
function reachPast(frame: Frame, own: Partial<Record<Side, OwnLine>>, at: Side): number {
  const f = frame.sides[at];
  return f.found && !own[at] ? f.thickness / 2 + 1 : 0.5;
}

/**
 * True when a line `widthPx` wide on this span runs from `lo` to `hi`, or on past each end by no more than `reachLo` and
 * `reachHi`. Its round ends reach half its width past the span, so on a thinner border the span itself stops short of the
 * corner. `widest` is the widest new line: a thinner one runs on past the middle of that line too.
 */
const spansFrom = (s: Span, widthPx: number, lo: number, hi: number, reachLo: number, reachHi: number, widest: number) => {
  const short = widthPx / 2 + 0.5;
  const more = Math.max(0, widest - widthPx) / 2;
  return s.from <= lo + short && s.from >= lo - reachLo - more && s.to >= hi - short && s.to <= hi + reachHi + more;
};
const widestOf = (lines: PlannedLine[]) => lines.reduce((w, l) => (l.white ? w : Math.max(w, l.widthPx)), 0);

/** The two pieces a line cuts a rectangle into: split at the cut's lines, which are one line drawn twice when the gap is 0. */
function linePieces(change: LineChange, frame: Frame, own: Partial<Record<Side, OwnLine>>, direction: 'sideBySide' | 'stacked'): Rect[] | null {
  const R = frame.rect;
  const cutLevel = direction === 'stacked';
  const [low, high, start, end]: Side[] = cutLevel ? ['top', 'bottom', 'left', 'right'] : ['left', 'right', 'top', 'bottom'];
  const widest = widestOf(change.lines);
  const places = [
    ...new Set(
      change.lines.flatMap(l => {
        const s = l.white ? null : spanOf(l);
        return s && s.level === cutLevel && s.across > R[low] + 0.5 && s.across < R[high] - 0.5 && spansFrom(s, l.widthPx, R[start], R[end], reachPast(frame, own, start), reachPast(frame, own, end), widest) ? [s.across] : [];
      }),
    ),
  ].sort((x, y) => x - y);
  if (places.length === 1) {
    places.push(places[0]);
  }
  return places.length === 2
    ? [
        {...R, [high]: places[0]},
        {...R, [low]: places[1]},
      ]
    : null;
}

/** One panel a change split: its place in the request, its new panels (`'line'`: the two pieces of a line) and the points the cells way names each by. */
export type SplitPanel = {panel: SelectedPanel; index: number; parts: Rect[] | 'line'; samples: Point[][]};

/**
 * The kept panels after a line, Grid or Layout split the panels in `cut`, made by geometry: each new panel is a rectangle
 * whose sides are the lines of the change that lie along them, or the old panel's sides where nothing was drawn. Null when a
 * piece cannot be kept so; the steps after it then go to the cells, and `reason` says why. A piece the cells would measure
 * otherwise (`differsOnCells`) is kept without its facts, so a later change across it goes to the cells.
 */
export function stateAfterSplit(
  before: CutState,
  change: LineChange,
  cut: SplitPanel[],
  requestId: number,
  changes: PlannedChange[],
  direction: 'sideBySide' | 'stacked' | 'slanted' | null,
  measure: Measure | null = null,
  measureBefore: Measure | null = null,
): {state: CutState | null; reason: string} {
  const {base} = before;
  const {fixed, page} = base;
  const lines = ownLinesNow(changes, page.lines);
  const after0 = stateWith(base, before.panels, changes);
  if (!after0) {
    return {state: null, reason: 'a line that is not level or upright'};
  }
  const cell = fixed.cell;
  const spans = lines.map(l => spanOf(l));
  const made: KeptRect[] = [];
  const lost: CellRect[] = [...(before.lost ?? [])];
  const pieces = new Map(before.pieces ?? []);
  const unsure = new Set<KeptRect>();
  const gone: KeptRect[] = [];
  const partsOf = new Map<KeptRect, Rect[]>();
  /** The pieces measured on the walls after the cut, as the cells measure them: they need no check against the cells. */
  const measured = new Set<KeptRect>();
  const walls = gridOf(after0);
  const wallsBefore = gridOf(before);
  /** What measuring each panel with a slanted side read on the walls after the cut. */
  const reads = new Map<KeptRect, Reads>();
  const slantedNow = slantedLinesNow(changes, page.lines);
  // The slanted lines a slanted cut drew, as this plugin's lines now.
  const drawn = direction === 'slanted' ? change.lines.filter(l => !l.white && !spanOf(l)) : [];
  const cutLines = direction === 'slanted' ? slantedNow.filter(o => o.kind === 'planned' && drawn.some(l => sameLine(l as OwnLine, o))) : null;
  for (const {panel, index, parts, samples} of cut) {
    const parent = keptOf(panel);
    const k = parent?.known;
    if (parent && k && ('quad' in k || direction === 'slanted' || (!parent.rect && parent.space !== undefined)) && measure) {
      // A panel with a slanted side, a panel kept by cells that are one closed space, or any panel a slanted line cuts: its
      // pieces are the spaces round the points that name them.
      const found = regionPiecesOf(after0, walls, parent, samples, measure, reads, {flat: lines, slanted: slantedNow, cut: cutLines});
      if (typeof found === 'string') {
        return {state: null, reason: found};
      }
      for (const [n, piece] of found.entries()) {
        const origin = {request: requestId, panel: index, piece: n + 1};
        piece.origin = origin;
        piece.lineage = [...parent.lineage, keyOf(origin)];
        made.push(piece);
        measured.add(piece);
        pieces.set(keyOf(origin), piece);
      }
      gone.push(parent);
      partsOf.set(parent, []);
      continue;
    }
    if (!parent || !k || !('frame' in k)) {
      return {state: null, reason: 'cut panel not kept'};
    }
    const R = k.frame.rect;
    const widest = widestOf(change.lines);
    const rects = parts === 'line' ? (direction && direction !== 'slanted' ? linePieces(change, k.frame, k.own, direction) : null) : parts;
    if (!rects) {
      return {state: null, reason: 'cut lines not found'};
    }
    for (const [n, r] of rects.entries()) {
      const sides = {} as Record<Side, FrameSide>;
      const own: Partial<Record<Side, OwnLine>> = {};
      let keptWhole = false;
      for (const s of SIDES) {
        const onOld = Math.abs(r[s] - R[s]) <= 0.5;
        if (onOld && !k.own[s] && !panel.emptyPage) {
          sides[s] = k.frame.sides[s];
          continue;
        }
        const [lo, hi] = isLevel(s) ? [r.left, r.right] : [r.top, r.bottom];
        // A new line may run on into an old border that stays, at an end on the old panel's side.
        const [first, last]: Side[] = isLevel(s) ? ['left', 'right'] : ['top', 'bottom'];
        const past = (e: Side) => (Math.abs(r[e] - R[e]) <= 0.5 ? reachPast(k.frame, k.own, e) : 0.5);
        const line = lines.find((l, i) => {
          const sp = spans[i];
          return sp && sp.level === isLevel(s) && Math.abs(sp.across - r[s]) <= 0.5 && spansFrom(sp, l.widthPx, lo, hi, past(first), past(last), widest);
        });
        if (!line) {
          // A side of this plugin that the change kept whole (it is shared, with no gap, with a panel not split) runs on
          // past the piece: the piece's side is part of a longer line, which the cells measure as a border not of its own.
          const parentLine = k.own[s];
          if (onOld && parentLine && lines.some(l => sameLine(l, parentLine))) {
            keptWhole = true;
            sides[s] = k.frame.sides[s];
            continue;
          }
          return {state: null, reason: 'side line not found'};
        }
        own[s] = line;
        sides[s] = {centre: r[s], thickness: line.widthPx, found: true, exact: false};
      }
      const frame: Frame = {rect: {left: sides.left.centre, top: sides.top.centre, right: sides.right.centre, bottom: sides.bottom.centre}, sides};
      const middle = {x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2};
      const box = boxAround(after0, Math.floor(middle.x / cell), Math.floor(middle.y / cell));
      // The box must reach the piece's sides: ink of the user's inside the piece can close a smaller box.
      const reachesSides = (b: CellRect) => {
        const px = boundsOf(b, cell);
        return SIDES.every(s => Math.abs(px[s] - r[s]) <= sides[s].thickness / 2 + 3 * cell);
      };
      if (!box || !reachesSides(box) || !closedBox(after0, box)) {
        // Ink inside the piece, such as a loose line of the user's: the cells make it a panel with that ink in it, which a
        // rectangle cannot keep. The piece is left out, and its area answers "not kept".
        countFallback('piece with ink inside not kept');
        lost.push(cellBoxOf(r, cell, fixed));
        pieces.set(keyOf({request: requestId, panel: index, piece: n + 1}), 'lost');
        continue;
      }
      // The pieces are named by the points the cells way samples: each must lie in its own piece or on a wall.
      const mine = (samples[n] ?? []).filter(q => {
        const c = cellOf(fixed, q);
        return c && !wallAt(after0, c.row * fixed.cols + c.col);
      });
      if (mine.length === 0 || mine.some(q => !inRect(box, Math.floor(q.x / cell), Math.floor(q.y / cell)))) {
        return {state: null, reason: 'piece named otherwise'};
      }
      const origin = {request: requestId, panel: index, piece: n + 1};
      const piece: KeptRect = {rect: box, region: null, bounds: boundsOf(box, cell), rects: [boundsOf(box, cell)], known: {measured: frame, frame, own}, ok: false, origin, lineage: [...parent.lineage, keyOf(origin)]};
      if (keptWhole) {
        unsure.add(piece);
      }
      piece.ok = canCut(piece, fixed);
      made.push(piece);
      pieces.set(keyOf(origin), piece);
    }
    if (samples.length !== rects.length) {
      return {state: null, reason: 'piece named otherwise'};
    }
    gone.push(parent);
    partsOf.set(parent, rects);
  }
  const leftovers = [...gone.flatMap((parent, n) => leftoverOf(before, after0, parent, partsOf.get(parent) ?? [], cut[n].panel.emptyPage)), ...(before.leftovers ?? [])];
  const state: CutState = {...after0, panels: [...made, ...before.panels.filter(p => !gone.includes(p))], lost, leftovers, pieces, newPage: false};
  // The panels near the change are read again one cell at a time; one that reads otherwise is no longer kept.
  const touched = [...change.lines, ...(change.removes ?? [])];
  const reach = NEAR_SIDE_PX;
  const near = (p: KeptRect) =>
    touched.some(l => Math.min(l.a.x, l.b.x) - reach < p.bounds.right && Math.max(l.a.x, l.b.x) + reach > p.bounds.left && Math.min(l.a.y, l.b.y) - reach < p.bounds.bottom && Math.max(l.a.y, l.b.y) + reach > p.bounds.top);
  for (const p of made.filter(x => !measured.has(x))) {
    const why = unsure.has(p) ? {kind: 'a side kept whole along a longer line', detail: JSON.stringify(p.bounds)} : differsOnCells(state, p, page.ink ?? null, page.lines);
    if (why) {
      countFallback('piece measured otherwise on the cells: ' + why.kind);
      DEBUG?.push(why.detail);
      p.known = null;
      p.ok = false;
    }
  }
  state.panels = state.panels.flatMap(p => {
    if (made.includes(p)) {
      return [p];
    }
    const next = nearPanelAfter(before, state, p, change, near(p), {walls, wallsBefore, measure, measureBefore, reads});
    if (typeof next === 'string') {
      countFallback('panel beside the change not kept: ' + next);
      DEBUG?.push('not kept ' + JSON.stringify(p.bounds) + ': ' + next);
      lost.push(cellBoxOf(p.bounds, cell, fixed));
      return [];
    }
    return [next];
  });
  readsIn.set(state, reads);
  return {state, reason: ''};
}

/** What `nearPanelAfter` reads a kept panel on: the walls after the change and before it, how to measure, and the reads it keeps. */
type NearRead = {walls: CellGrid; wallsBefore: CellGrid; measure: Measure | null; measureBefore: Measure | null; reads: Map<KeptRect, Reads>};

/**
 * A kept panel that a change did not cut, after the change (`stateAfterSplit`, `stateAfterMove`): itself when the change
 * cannot alter what the cells measure, a copy with its facts measured again, or the reason it is no longer kept. A panel
 * with a slanted side keeps its facts when the change touched nothing its measuring read (`whyMeasureAgain`); a rectangle
 * `isNear` the change must still be a closed box of cells whose sides read as kept.
 */
function nearPanelAfter(before: CutState, state: CutState, p: KeptRect, change: LineChange, isNear: boolean, on: NearRead): KeptRect | string {
  const {fixed, page} = state.base;
  const {walls, wallsBefore, measure, measureBefore, reads} = on;
  const touched = [...change.lines, ...(change.removes ?? [])];
  if (!p.rect) {
    // What measuring it read on the walls before: kept on, or read on those walls now (TASK-0085). A move of the newest
    // line works from the same walls before again and again, so it is read there once.
    let had = readsIn.get(before)?.get(p);
    // A panel with a slanted side reads a slanted border further out than a rectangle reads its sides.
    if (!touched.some(l => segmentToRect(l.a, l.b, p.bounds) <= NEAR_SLANT_PX)) {
      if (had && whyMeasureAgain(had, p, change, fixed, wallsBefore, walls) === null) {
        reads.set(p, had);
      }
      return p;
    }
    if (!had && measureBefore && p.region && p.known && 'quad' in p.known) {
      const learnt = new Map<KeptRect, Reads>();
      if (regionReadAgain(before, gridOf(before), p, measureBefore, learnt) === p) {
        had = learnt.get(p);
        if (had) {
          readsIn.set(before, (readsIn.get(before) ?? new Map<KeptRect, Reads>()).set(p, had));
        }
      }
    }
    const why0 = had ? whyMeasureAgain(had, p, change, fixed, wallsBefore, walls) : 'nothing kept of its measuring';
    DEBUG?.push('measure again ' + JSON.stringify(p.bounds) + ': ' + why0);
    if (had && why0 === null) {
      keptUnread++;
      reads.set(p, had);
      return p;
    }
    return regionReadAgain(state, walls, p, measure, reads);
  }
  if (!isNear) {
    return p;
  }
  // A panel beside the change that the cells would now find otherwise: its cells are no longer a closed box (a new line
  // reaches into them, or a white mark opens it), or a side measures otherwise.
  if (!closedBox(state, p.rect)) {
    return 'no longer a closed box of cells';
  }
  return p.known && !readsTheSame(state, p, page.ink ?? null, page.lines) ? 'measured otherwise' : p;
}

// ---- The panels after a change that cuts none -------------------------------------------------------------------------

/**
 * The walls with these changes, answered one cell at a time and never painted, for a planner that asks for the walls with
 * a change of its own (`wallsWithPlan`). Null when the outlines cannot hold them: a line that is not level or upright, or
 * a line of the page taken away that is not one of this plugin's level or upright black lines.
 */
export function wallsWithChanges(before: CutState, changes: PlannedChange[]): CellGrid | null {
  const state = stateWith(before.base, before.panels, changes);
  if (!state) {
    return null;
  }
  const grid = gridOf(state);
  // The kept panels are those before the change, so a panel on these walls (such as one a trial merge made) is found on
  // the cells: the panel finder cannot fill walls answered one cell at a time.
  findPanelsBy(grid, () => {
    throw new OnCells('a panel found on walls with a change');
  });
  return grid;
}

/**
 * A kept rectangle read again on the walls after a change beside it: the closed box of empty cells round its middle, with
 * its sides measured one cell at a time as the cells measure them (`factsOn`). It keeps its name (`origin`, `lineage`).
 * The reason it cannot be kept so, as a string, when it is not a box, has a slanted side, or its cells are no longer one
 * closed box.
 */
function readAgain(state: CutState, p: KeptRect, measure: Measure | null = null): KeptRect | string {
  const k = p.known;
  if (!p.rect) {
    return 'not a box';
  }
  if (k && !('frame' in k)) {
    return 'a panel with a slanted side';
  }
  const {fixed, page} = state.base;
  const box = boxAround(state, Math.floor((p.rect.c0 + p.rect.c1) / 2), Math.floor((p.rect.r0 + p.rect.r1) / 2));
  if (!box || !closedBox(state, box)) {
    return 'no longer a closed box of cells';
  }
  const bounds = boundsOf(box, fixed.cell);
  // A panel kept without facts, because the cells measure one of its sides otherwise, stays so (seed 232 of the slanted
  // lines' probe, TASK-0085, seventh round): a line with no gap drawn twice under its side.
  const facts = k ? factsOn(state, bounds, page.ink ?? null, page.lines) : null;
  const out: KeptRect = {rect: box, region: null, bounds, rects: [bounds], known: facts && {measured: facts.measured, frame: onOwnLines(facts.measured, facts.own), own: facts.own}, ok: false, origin: p.origin, lineage: p.lineage};
  if (measure && out.known) {
    // Measured as the cells measure it: the cells may tell a side of this plugin from another line under it otherwise
    // than `factsOn` does after a new border style beside it (seed 232 of the slanted lines' probe, TASK-0085, seventh round).
    const known = measure(gridOf(state), state, asSelected(state, {...out}, {x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2}));
    if (!('frame' in known)) {
      return 'measured otherwise on the cells';
    }
    out.known = known;
  }
  out.ok = canCut(out, fixed);
  return out;
}

/** The panels a change that cuts none was about, in the order of its request, for `stateAfterChange`. */
export type ChangedPanels = {request: number; kind: 'style' | 'remove' | 'merge'; panels: (KeptRect | null)[]; regions?: true; keepNames?: boolean};

/**
 * The kept panels after a change that cuts no panel: a new border style, a Remove or a Merge. The panels within
 * NEAR_SIDE_PX of a line the change adds or takes away are read again one cell at a time (`readAgain`), since a new width
 * moves their edges and new lines are their sides. After a Remove or a Merge, the space each panel of the change is now in
 * is found (`joinedSpace`): a closed box is one kept panel, named as the cells name it, by the change and the first of its
 * panels whose cells it holds; the open space round the panels answers as that space. A panel that cannot be kept so is no
 * longer kept, and its area answers "not kept". Null, with the reason, when the outlines cannot hold the walls after the
 * change.
 */
export function stateAfterChange(before: CutState, change: LineChange, changes: PlannedChange[], made: ChangedPanels, measure: Measure | null = null): {state: CutState | null; reason: string} {
  const after0 = stateWith(before.base, before.panels, changes);
  if (!after0) {
    return {state: null, reason: 'a line that is not level or upright'};
  }
  const {fixed} = before.base;
  const lost: CellRect[] = [...(before.lost ?? [])];
  const pieces = new Map(before.pieces ?? []);
  const panels: KeptRect[] = [];
  const leftovers: Leftover[] = [...(before.leftovers ?? [])];
  const state: CutState = {...after0, panels, lost, leftovers, pieces, ...(before.newPage !== undefined ? {newPage: before.newPage} : {})};
  const touched = [...change.lines, ...(change.removes ?? [])];
  const reach = NEAR_SIDE_PX;
  const joins = made.kind !== 'style';
  // A panel beside a removed or merged one has another panel, or none, across its side, also where no line changed: its
  // sides say whether a border is shared with the panel across.
  const joinedBoxes = joins ? made.panels.flatMap(p => (p ? [p.bounds] : [])) : [];
  const meets = (a: Rect, b: Rect) => a.left - reach < b.right && a.right + reach > b.left && a.top - reach < b.bottom && a.bottom + reach > b.top;
  const beside = (p: KeptRect) => joinedBoxes.some(b => meets(b, p.bounds));
  const near = (p: KeptRect) =>
    beside(p) ||
    touched.some(l => Math.min(l.a.x, l.b.x) - reach < p.bounds.right && Math.max(l.a.x, l.b.x) + reach > p.bounds.left && Math.min(l.a.y, l.b.y) - reach < p.bounds.bottom && Math.max(l.a.y, l.b.y) + reach > p.bounds.top);
  const renamed = new Map<KeptRect, KeptRect | 'lost'>();
  const notKept = (p: KeptRect, why: string) => {
    countFallback(why);
    lost.push(p.rect ?? cellBoxOf(p.bounds, fixed.cell, fixed));
    renamed.set(p, 'lost');
  };
  const readAgainNear: KeptRect[] = [];
  // What measuring each panel with a slanted side read on the walls after the change, for the next change beside it.
  const reads = new Map<KeptRect, Reads>();
  for (const p of before.panels) {
    if (joins && made.panels.includes(p)) {
      continue;
    }
    if (!near(p)) {
      panels.push(p);
      continue;
    }
    // A panel with a slanted side beside a new border style is kept when its cells are one space still, and is measured
    // again as the cells measure it, so the selection and the settings after the pick need no walls (TASK-0085, eleventh
    // round). Beside a Remove or a Merge it is measured on the cells, as before.
    const again = p.rect ? readAgain(state, p, measure) : made.kind === 'style' ? regionReadAgain(state, gridOf(after0), p, measure, reads, before) : 'not a box';
    if (typeof again === 'string') {
      notKept(p, 'panel beside the change not kept: ' + again);
      continue;
    }
    // With one side taken off, a line changed near a panel may have been a side of the panel across from it (TASK-0109).
    const read: KeptRect = beside(p) || made.keepNames ? {...again, acrossChanged: true} : again;
    readAgainNear.push(read);
    renamed.set(p, read);
  }
  if (joins) {
    const joined: KeptRect[] = [];
    if (made.kind === 'merge') {
      const parts = made.panels.filter((p): p is KeptRect => p !== null);
      const first = made.panels.findIndex(p => p !== null);
      const origin = {request: made.request, panel: first, piece: 1};
      const merged = parts.length === made.panels.length ? mergedPanel(state, parts, origin, measure, made.regions === true) : 'a merged panel that was not kept';
      const kept = typeof merged === 'string' ? merged : merged.panel;
      if (typeof kept === 'string') {
        // The gap between the merged panels was open space before; it is inside the merged panel now, so every cell of
        // the merge's box that no kept panel holds is looked up on the cells.
        countFallback('panel the change joined not kept: ' + kept);
        lost.push(boxOfAll(parts.length > 0 ? parts : before.panels.filter(p => made.panels.includes(p)), fixed));
        parts.forEach(p => renamed.set(p, 'lost'));
        // Its name is asked of the cells, as for a piece of a cut that was not kept.
        pieces.set(keyOf(origin), 'lost');
      } else {
        joined.push(kept);
        // Only the part that holds most of the merged panel's cells names it, as the cells name it (`findPanelOf`). A
        // name of another part is found by the deepest point of that part on the cells.
        if (typeof merged !== 'string' && merged.main) {
          renamed.set(merged.main, kept);
        }
        pieces.set(keyOf(origin), kept);
      }
    }
    made.panels.forEach((p, i) => {
      if (!p || made.kind === 'merge') {
        return;
      }
      const space = joinedSpace(state, before, p);
      if (space === 'outer') {
        return;
      }
      if (typeof space === 'string') {
        notKept(p, 'panel the change joined not kept: ' + space);
        return;
      }
      const same = joined.find(q => sameBox(q.rect as CellRect, space));
      if (same) {
        renamed.set(p, same);
        return;
      }
      const again = readAgain(state, {...p, rect: space}, measure);
      if (typeof again === 'string') {
        notKept(p, 'panel the change joined not kept: ' + again);
        return;
      }
      // One side taken off makes no piece: a panel it left closed keeps its name (TASK-0109).
      const origin = {request: made.request, panel: i, piece: 1};
      const kept: KeptRect = made.keepNames ? {...again, acrossChanged: true} : {...again, origin, lineage: [...p.lineage, keyOf(origin)]};
      joined.push(kept);
      renamed.set(p, kept);
      if (!made.keepNames) {
        pieces.set(keyOf(origin), kept);
      }
    });
    // A panel beside the change whose cells the joined space holds is that space, named by the change.
    for (const q of readAgainNear) {
      const into = joined.find(j => sameRect(j.rect, q.rect));
      if (into) {
        for (const [old, next] of renamed) {
          if (next === q) {
            renamed.set(old, into);
          }
        }
      }
    }
    panels.push(...joined);
    panels.push(...readAgainNear.filter(q => !joined.some(j => sameRect(j.rect, q.rect))));
  } else {
    panels.push(...readAgainNear);
  }
  // A panel kept as it was, beside one that was read again, joined or not kept, may have another panel, or none, across
  // its side: its sides are measured again.
  const changed = before.panels.filter(p => !panels.includes(p));
  panels.forEach((p, k) => {
    if (before.panels.includes(p) && changed.some(q => meets(q.bounds, p.bounds))) {
      const copy: KeptRect = {...p, acrossChanged: true};
      panels[k] = copy;
      renamed.set(p, copy);
    }
  });
  for (const [key, p] of pieces) {
    const next = p !== 'lost' ? renamed.get(p) : undefined;
    if (next) {
      pieces.set(key, next);
    }
  }
  // With no kept panel left, whether the page now has no closed panel at all is a question of the whole page's cells,
  // also when a panel the change joined was not kept (its area is looked up on the cells, but "new page" is not).
  if (joins && panels.length === 0) {
    return {state: null, reason: 'no kept panel left'};
  }
  readsIn.set(state, reads);
  return {state, reason: ''};
}

// ---- The panels after a border moved (TASK-0082) -----------------------------------------------------------------------

/**
 * The panels a move of a border changed, for `stateAfterMove`: the request, the place of the moved panel among its panels,
 * and each changed panel as it was kept before the move (`was`), with its number (1 for the moved panel, 2 for the panel
 * across the gap) and the points that name it after the move, as `findPieces` samples them.
 */
export type MovedPanels = {request: number; panel: number; parts: {piece: number; was: KeptRect; at: Point[]}[]};

/**
 * The kept panels after a border on the page moved, or went to the edge of the page (TASK-0082), with no walls painted and no
 * other panel measured from the cells. The moved panel and the panel across are the spaces round the points that name
 * them (`spaceRuns`), measured as the cells measure them (`measure`), and named as `stateOnWalls` names a panel: by the
 * move, with the lineage of the panel before the move that holds most of their cells, and `unnamed` unless that panel
 * holds them all. Every other panel is kept as `stateAfterSplit` keeps one beside a cut (`nearPanelAfter`), and one beside
 * a changed panel has its sides measured again (`acrossChanged`). Null, with the reason, when a changed panel is not one
 * closed space of one run on each row, when its points lie in two spaces, or when it reaches into another kept panel.
 */
export function stateAfterMove(before: CutState, change: LineChange, changes: PlannedChange[], made: MovedPanels, measure: Measure, measureBefore: Measure): {state: CutState | null; reason: string} {
  const after0 = stateWith(before.base, before.panels, changes);
  if (!after0) {
    return {state: null, reason: 'a line that is not level or upright'};
  }
  const {fixed} = before.base;
  const {cols, cell} = fixed;
  const walls = gridOf(after0);
  const wallsBefore = gridOf(before);
  const reads = new Map<KeptRect, Reads>();
  const lost: CellRect[] = [...(before.lost ?? [])];
  const pieces = new Map(before.pieces ?? []);
  const state: CutState = {...after0, panels: [], lost, leftovers: [...(before.leftovers ?? [])], pieces, ...(before.newPage !== undefined ? {newPage: before.newPage} : {})};
  const touched = [...change.lines, ...(change.removes ?? [])];
  // How far the changed panels can reach now: their boxes before, and every line the move draws or takes away.
  const area = touched.reduce(
    (b, l) => ({left: Math.min(b.left, l.a.x, l.b.x), top: Math.min(b.top, l.a.y, l.b.y), right: Math.max(b.right, l.a.x + 1, l.b.x + 1), bottom: Math.max(b.bottom, l.a.y + 1, l.b.y + 1)}),
    made.parts.reduce((b, p) => ({left: Math.min(b.left, p.was.bounds.left), top: Math.min(b.top, p.was.bounds.top), right: Math.max(b.right, p.was.bounds.right), bottom: Math.max(b.bottom, p.was.bounds.bottom)}), {left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity}),
  );
  const limit = reachOf({left: Math.floor(area.left / cell) * cell, top: Math.floor(area.top / cell) * cell, right: Math.ceil(area.right / cell) * cell, bottom: Math.ceil(area.bottom / cell) * cell}, fixed);
  const olds = made.parts.map(p => p.was);
  const changed: KeptRect[] = [];
  const found: RowRuns[] = [];
  for (const part of made.parts) {
    const mine = part.at.filter(q => {
      const c = cellOf(fixed, q);
      return c && !wallAt(after0, c.row * cols + c.col);
    });
    if (mine.length === 0) {
      return {state: null, reason: 'moved panel named otherwise'};
    }
    const start = cellOf(fixed, mine[0]) as {col: number; row: number};
    const runs = spaceRuns(after0, start.col, start.row, limit);
    if (typeof runs === 'string') {
      return {state: null, reason: 'moved panel: ' + runs};
    }
    const inIt = (q: Point) => {
      const c = cellOf(fixed, q) as {col: number; row: number};
      return rowRunsHave(runs, c.col, c.row);
    };
    if (!mine.every(inIt) || found.some(f => rowRunsHave(f, start.col, start.row))) {
      return {state: null, reason: 'moved panel named otherwise'};
    }
    found.push(runs);
    const fromRuns = regionOfRuns(fixed, runs);
    const cellsOfP = runsOf(fromRuns.region);
    // The kept panel before the move that holds most of its cells gives the lineage; another kept panel must hold none.
    let most: KeptRect | null = null;
    let mostCells = 0;
    for (const q of before.panels) {
      const [b, qb] = [fromRuns.bounds, q.bounds];
      if (qb.right <= b.left || qb.left >= b.right || qb.bottom <= b.top || qb.top >= b.bottom) {
        continue;
      }
      const overlap = overlapOf(cellsOfP, q, fixed);
      if (overlap > 0 && !olds.includes(q)) {
        return {state: null, reason: 'moved panel reaches into another panel'};
      }
      if (overlap > mostCells) {
        [most, mostCells] = [q, overlap];
      }
    }
    const origin = {request: made.request, panel: made.panel, piece: part.piece};
    const selected: SelectedPanel = {point: mine[0], region: fromRuns.region, bounds: fromRuns.bounds, rects: fromRuns.rects, emptyPage: false};
    const m = measuring(() => measure(walls, after0, selected));
    piecesMeasured++;
    const box = fromRuns.box;
    const p: KeptRect = {rect: box, region: box ? null : fromRuns.region, bounds: fromRuns.bounds, rects: box ? [fromRuns.bounds] : fromRuns.rects, known: m.value, ok: false, origin, lineage: [...(most?.lineage ?? []), keyOf(origin)], space: fromRuns.size, acrossChanged: true};
    p.ok = canCut(p, fixed);
    if (mostCells !== fromRuns.size) {
      p.unnamed = true;
    }
    reads.set(p, m.reads);
    pieces.set(keyOf(origin), p);
    changed.push(p);
  }
  const reach = NEAR_SIDE_PX;
  const meets = (a: Rect, b: Rect) => a.left - reach < b.right && a.right + reach > b.left && a.top - reach < b.bottom && a.bottom + reach > b.top;
  const near = (p: KeptRect) => touched.some(l => meets({left: Math.min(l.a.x, l.b.x), top: Math.min(l.a.y, l.b.y), right: Math.max(l.a.x, l.b.x), bottom: Math.max(l.a.y, l.b.y)}, p.bounds));
  const renamed = new Map<KeptRect, KeptRect>();
  const others: KeptRect[] = [];
  for (const p of before.panels) {
    if (olds.includes(p)) {
      continue;
    }
    const next = nearPanelAfter(before, state, p, change, near(p), {walls, wallsBefore, measure, measureBefore, reads});
    if (typeof next === 'string') {
      countFallback('panel beside the change not kept: ' + next);
      lost.push(cellBoxOf(p.bounds, cell, fixed));
      continue;
    }
    // A panel beside a changed one may have another panel, or none, across its side: its sides are measured again.
    if ([...olds, ...changed].some(q => meets(q.bounds, next.bounds))) {
      const copy: KeptRect = {...next, acrossChanged: true};
      const had = reads.get(next);
      if (had) {
        reads.set(copy, had);
      }
      renamed.set(p, copy);
      others.push(copy);
      continue;
    }
    if (next !== p) {
      renamed.set(p, next);
    }
    others.push(next);
  }
  for (const [key, q] of pieces) {
    const next = q !== 'lost' ? renamed.get(q) : undefined;
    if (next) {
      pieces.set(key, next);
    }
  }
  state.panels = [...changed, ...others];
  readsIn.set(state, reads);
  return {state, reason: ''};
}

const sameBox = (p: CellRect, q: CellRect) => p.c0 === q.c0 && p.c1 === q.c1 && p.r0 === q.r0 && p.r1 === q.r1;
/** True when both panels are boxes of cells and the same box; a panel kept by its cells only is never the same box. */
const sameRect = (p: CellRect | null, q: CellRect | null) => p !== null && q !== null && sameBox(p, q);

/** The box of cells round every one of these kept panels. */
function boxOfAll(parts: KeptRect[], fixed: CellGrid): CellRect {
  const boxes = parts.map(p => p.rect ?? cellBoxOf(p.bounds, fixed.cell, fixed));
  return {c0: Math.min(...boxes.map(b => b.c0)), c1: Math.max(...boxes.map(b => b.c1)), r0: Math.min(...boxes.map(b => b.r0)), r1: Math.max(...boxes.map(b => b.r1))};
}

/**
 * The panel a Merge made of these kept panels (TASK-0083, part 4), found by its cells on the walls after the merge: the
 * space of empty cells round the middle of the first panel, as the panel finder fills it (`spaceRuns`), which must hold
 * the middle of every merged panel and stay within the box round them. A full box of cells is kept as a rectangle and read
 * again as one (`readAgain`); any other shape, such as an L or a panel with notches left where a border of the template
 * met the gap, is kept by its cells and measured as the cells measure it (`measure`). The reason, as a string, when the
 * space is not one run of cells on each row, reaches past the box, or misses a merged panel.
 */
function mergedPanel(state: CutState, parts: KeptRect[], origin: Origin, measure: Measure | null, byCells = false): {panel: KeptRect; main: KeptRect | null} | string {
  // A part kept by its cells (a panel with a slanted side) is merged only for a slant, whose joined panel is measured anyway.
  if (parts.length === 0 || parts.some(p => !p.rect && !(byCells && p.region !== null && p.space !== undefined))) {
    return 'a merged panel that is not a box';
  }
  const {fixed} = state.base;
  const all = boxOfAll(parts, fixed);
  const limit = reachOf(boundsOf(all, fixed.cell), fixed);
  const start = middleCell(parts[0], fixed);
  const found = spaceRuns(state, start.c, start.r, limit);
  if (typeof found === 'string') {
    return 'merged panel: ' + found;
  }
  const inFound = (c: number, r: number) => r >= found.r0 && 2 * (r - found.r0) < found.runs.length && c >= found.runs[2 * (r - found.r0)] && c <= found.runs[2 * (r - found.r0) + 1];
  if (!parts.every(p => {
    const m = middleCell(p, fixed);
    return inFound(m.c, m.r);
  })) {
    return 'merged panel: the merged panels are not one space';
  }
  const made = regionOfRuns(fixed, found);
  const main = mainPart(parts, made.size, fixed);
  const lineage = [...(main ? main.lineage : sharedLineage(parts)), keyOf(origin)];
  if (made.box && closedBox(state, made.box)) {
    const again = readAgain(state, {...parts[0], rect: made.box}, measure);
    return typeof again === 'string' ? 'merged panel: ' + again : {panel: {...again, origin, lineage}, main};
  }
  if (!measure) {
    return 'merged panel not one box of cells';
  }
  const p: KeptRect = {rect: null, region: made.region, bounds: made.bounds, rects: made.rects, known: null, ok: false, origin, lineage, space: made.size};
  const at = {x: (found.runs[0] + 0.5) * fixed.cell, y: (found.r0 + 0.5) * fixed.cell};
  p.known = measure(gridOf(state), state, asSelected(state, p, at));
  p.ok = canCut(p, fixed);
  return {panel: p, main};
}

/** A cell in the middle of a kept panel: the middle of its box, or of its kept cells the middle of the run on its middle row. */
function middleCell(p: KeptRect, fixed: CellGrid): {c: number; r: number} {
  if (p.rect) {
    return {c: Math.floor((p.rect.c0 + p.rect.c1) / 2), r: Math.floor((p.rect.r0 + p.rect.r1) / 2)};
  }
  const rr = runsOf(regionOf(fixed, p));
  const rows: number[] = [];
  for (let r = 0; r + 1 < rr.start.length; r++) {
    if (rr.start[r + 1] > rr.start[r]) {
      rows.push(r);
    }
  }
  const r = rows[Math.floor(rows.length / 2)];
  const k = rr.start[r];
  return {c: Math.floor((rr.runs[2 * k] + rr.runs[2 * k + 1]) / 2), r};
}

/** The names all these panels came from: the start their lineages share. */
function sharedLineage(parts: KeptRect[]): string[] {
  const first = parts[0].lineage;
  let n = 0;
  while (n < first.length && parts.every(p => p.lineage[n] === first[n])) {
    n++;
  }
  return first.slice(0, n);
}

/**
 * The merged part that holds most of the merged panel's cells, as `mainSpace` in requests.ts counts them on the walls
 * before: each part's box, and the cells of the gaps between them, which were another space. The first part from the top
 * wins a tie. Null when the gaps hold as many cells as the largest part, or more: then no part names the merged panel.
 */
function mainPart(parts: KeptRect[], size: number, fixed: CellGrid): KeptRect | null {
  const cells = (p: KeptRect) => cellCount(p, fixed);
  const order = [...parts].sort((p, q) => p.bounds.top - q.bounds.top || p.bounds.left - q.bounds.left);
  const best = order.reduce((m, p) => (cells(p) > cells(m) ? p : m), order[0]);
  const rest = size - parts.reduce((s, p) => s + cells(p), 0);
  return rest >= cells(best) ? null : best;
}

/**
 * The space a panel of a Remove or a Merge is in once the change is done: the closed box of empty cells round its middle,
 * or 'outer' when it opened onto the open space round the panels. It is open when its cells are all empty and, across a
 * side whose border the change took away, a straight run of cells that were a border and are empty now leads to a cell of
 * the open space. Its cells and those of the border taken away then answer as the open space (`leftovers`). Else the
 * reason, as a string.
 */
/** Whether a removed panel that opened onto the gaps round it answers as the open space (the walk below); off, see `joinedSpace`. */
const OPEN_REMOVE_KEPT = false;

function joinedSpace(state: CutState, before: CutState, p: KeptRect): CellRect | 'outer' | string {
  const R = p.rect;
  if (!R) {
    return 'not a box';
  }
  const box = boxAround(state, Math.floor((R.c0 + R.c1) / 2), Math.floor((R.r0 + R.r1) / 2));
  const {cols, rows} = state.base.fixed;
  // A space that reaches all four edges of the page is no panel (`findPanel` answers 'whole-page'): the open space round the panels.
  if (box && box.c0 === 0 && box.r0 === 0 && box.c1 === cols - 1 && box.r1 === rows - 1 && closedBox(state, box)) {
    state.leftovers = [{box, open: 'outer'}, ...(state.leftovers ?? [])];
    return 'outer';
  }
  if (box && closedBox(state, box)) {
    return box;
  }
  // A removed panel that opened onto the gaps round it: whether those gaps still reach the open space round the panels, or
  // now close a space of their own, is a question of the whole page's cells. The full comparison of 300 seeds found a
  // panel beside such a space whose side the cells measure as shared with it (TASK-0085). It is not kept.
  if (!OPEN_REMOVE_KEPT) {
    return 'removed panel not one box of cells';
  }
  for (let r = R.r0; r <= R.r1; r++) {
    for (let c = R.c0; c <= R.c1; c++) {
      if (wallAt(state, r * cols + c)) {
        return 'ink inside';
      }
    }
  }
  const grow: Record<Side, number> = {top: 0, right: 0, bottom: 0, left: 0};
  let open = false;
  for (const side of SIDES) {
    const step = STEP[side];
    let c = side === 'left' ? R.c0 : side === 'right' ? R.c1 : Math.floor((R.c0 + R.c1) / 2);
    let r = side === 'top' ? R.r0 : side === 'bottom' ? R.r1 : Math.floor((R.r0 + R.r1) / 2);
    const inPage = () => c >= 0 && r >= 0 && c < cols && r < rows;
    let d = 0;
    for (c += step.x, r += step.y; inPage() && wallAt(before, r * cols + c) && !wallAt(state, r * cols + c); c += step.x, r += step.y) {
      d++;
    }
    grow[side] = d;
    if (d > 0 && inPage() && !wallAt(state, r * cols + c) && panelAtCell(before, r * cols + c) === 'outer') {
      open = true;
    }
  }
  if (!open) {
    return 'joins a space not kept';
  }
  state.leftovers = [{box: {c0: R.c0 - grow.left, c1: R.c1 + grow.right, r0: R.r0 - grow.top, r1: R.r1 + grow.bottom}, open: 'outer'}, ...(state.leftovers ?? [])];
  return 'outer';
}
