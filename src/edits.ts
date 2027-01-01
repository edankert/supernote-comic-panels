/**
 * The rules of planned changes on the main page: Split, Merge and Clear exist only in the plugin until Draw. A split or a
 * merge is a list of black lines (new borders) and white marks (white straight lines over the parts of old borders that
 * must go). Nothing here calls the device, so it is all unit-tested. The screens (App.tsx) and Draw (supernote.ts) use it.
 *
 * Coordinates are page pixels. A panel's border is measured on the walls (the page's borders as a grid of 4 px cells, see
 * pixels.ts). A rectangle given for a panel is the middle line of its border on each side, as in layouts.ts.
 */
import type {Point, Rect, Size} from './geometry';
import {DEFAULT_MARGINS, GAP_MAX, fitLayout, gapsOf, gridPanels, layoutById, type Gaps, type LayoutId, type Margins, type SplitDirection} from './layouts';
import {answerIsKnown, findPanel} from './openSpaces';
import type {PanelFind, PickedPanel} from './panels';
import type {InkPixels} from './inkPixels';
import {pageStrokeWalls, type CellBox} from './fastWalls';
import {askedAtLeast} from './whiteGaps';
import {PEN_UNITS_PER_PX, cellIn, cellOf, type CellGrid, type PageStroke} from './pixels';
import {columnEnds, countOnRow, eachRun, endOnRow, runsOf, type RegionBox, type RegionRuns} from './regionRuns';
import {
  GAP_TOO_NARROW_MESSAGE,
  MERGE_TWO_MESSAGE,
  NOT_NEIGHBOURS_MESSAGE,
  MERGE_SLANTED_GAP_MESSAGE,
  NOT_RECTANGLE_MESSAGE,
  PANEL_TOO_SMALL_MESSAGE,
  LINE_NO_PANEL_MESSAGE,
  VERTICAL_LINE_SIDES_MESSAGE,
  HORIZONTAL_LINE_SIDES_MESSAGE,
  VERTICAL_LINE_LEFT_MESSAGE,
  HORIZONTAL_LINE_LEFT_MESSAGE,
  lineTooNarrowLine,
  SLANTED_CROSS_MESSAGE,
  SLANTED_NOT_OWN_MESSAGE,
  PEN_WIDTH_MIN,
  WHITE_MARK_PART,
  WHITE_PEN,
  BORDER_PEN_COLOR,
  NOTHING_DRAWN_MESSAGE,
  NOT_FOUR_REMOVE_MESSAGE,
  NOT_FOUR_STYLE_MESSAGE,
  SAME_STYLE_MESSAGE,
  SHARED_SIDE_STYLE_MESSAGE,
  SELECT_PANEL_FIRST_MESSAGE,
  SHARED_SIDE_STAYS_MESSAGE,
  TEMPLATE_PANELS_STAY_MESSAGE,
  MOVE_BORDER_HINT_MESSAGE,
  MOVE_INTO_PANEL_MESSAGE,
  MOVE_ACROSS_NOT_FOUR_MESSAGE,
  MOVE_NOT_ALONE_MESSAGE,
  MOVE_NOT_FOUR_MESSAGE,
  MOVE_NO_BORDER_MESSAGE,
  OUTER_SLANT_SIDES_MESSAGE,
  PAIR_NOT_FOUR_MESSAGE,
  MOVE_PAST_EDGE_MESSAGE,
  MOVE_SLANTED_SIDE_MESSAGE,
  EDGE_ALREADY_MESSAGE,
  EDGE_NOT_FOUR_MESSAGE,
  EDGE_PANEL_BETWEEN_MESSAGE,
  moveTooNarrowLine,
  THINNEST_BORDER,
  type AcrossChoice,
} from './plan';

// ---- Lines and changes ----------------------------------------------------------------------------------------------

/**
 * One straight line a planned change puts on the page: a black border line or a white mark. `widthPx` is its drawn width
 * in page pixels; `units` is the same width in the SDK's pen units; `penColor` is the Border colour row's colour for a
 * border line (0 black, 157 dark grey, 201 light grey) and 254 for a white mark.
 */
export type PlannedLine = {a: Point; b: Point; white: boolean; widthPx: number; units: number; penColor: number};

/**
 * A black line of this plugin that a planned change takes away. 'page': a line on the note, read when the main page
 * opened; `ref` is its place in that read, and Draw finds it again by its tag and its ends, because the numbers on the page
 * shift. 'planned': a black line an earlier planned change added; the plan then leaves it out. `units` is the width in the
 * SDK's pen units. `penColor` is its pen colour, black when not known. `white` is set for one of this plugin's white
 * marks, which only Start again takes away (TASK-0062): the template border under it then shows again.
 */
export type OwnLine = {a: Point; b: Point; widthPx: number; units: number; penColor?: number; white?: boolean} & ({kind: 'page'; ref: number; tag: string} | {kind: 'planned'});

/**
 * A planned split, merge, removal (Remove, TASK-0039), border style change (TASK-0040), moved border or side pushed to the page edge:
 * the page points of the panels it changed, its lines (white marks first), and the lines of this plugin it takes away
 * (`removes`), which its new lines replace.
 */
export type LineChange = {kind: 'split' | 'merge' | 'remove' | 'style' | 'move' | 'edge'; points: Point[]; lines: PlannedLine[]; removes?: OwnLine[]; shapes?: KeptShape[]; all?: true; keeps?: Rect[]};
/**
 * The shape of a panel whose borders Border off took, kept with that change (TASK-0117): its corners on the middle of its
 * borders (top left, top right, bottom right, bottom left), and the width of the border on each side, 0 for a side that
 * lay on the page edge with no border. `src/kept.ts` reads them.
 */
export type KeptShape = {corners: [Point, Point, Point, Point]; widths: Record<Side, number>};
/**
 * A planned clear: a point in the panel, the layers ticked on the Clear page, the choice "Across the border", and how many
 * items the main page showed as to be removed. Draw deletes only when its recount gives the same number.
 */
export type ClearChange = {kind: 'clear'; point: Point; layerIds: number[]; across: AcrossChoice; count: number};
export type PlannedChange = LineChange | ClearChange;

/** A straight dark line by its two ends and its width: a slanted border, or a straight line of the user's own. */
export type SlantedLine = {a: Point; b: Point; widthPx: number};

/**
 * This plugin's level and upright black lines on the ticked layers of the page, as read when the main page opened
 * (`ownPageLines` in plan.ts), its slanted black lines (`ownSlantedPageLines`; a split or merge takes one away when it is a
 * side of a panel it changes), its white marks (`ownWhiteMarks`; only Start again takes them away), the
 * user's own straight dark lines that count as borders (`userStraightLines`; they are never taken away, a white mark covers
 * one), and the walls of the page with some of this plugin's lines left out (`refs` are their `ref`s).
 */
export type PageLines = {lines: OwnLine[]; slanted?: OwnLine[]; whites?: OwnLine[]; userLines?: SlantedLine[]; without: (refs: ReadonlySet<number>) => CellGrid; paint?: () => PagePaint};

/**
 * What the walls of the page are painted from (`pagePaintFor` in plan.ts): the template's cells, or an empty grid, and the
 * strokes that are walls in the order they are painted, each with its `ref` and the cells it can change.
 */
export type PagePaint = {base: CellGrid; strokes: {stroke: PageStroke; ref: number; box: CellBox | null}[]};

/**
 * What Split and Merge need to find this plugin's lines: the walls of the page without the planned lines, the changes
 * planned so far, and the page's own lines (null when they are not known). `ink` is the ticked template's ink pixel by
 * pixel, so a template border is measured to the pixel (`trueBorder`); null or missing when the template is not ticked
 * or its pixels could not be read.
 */
export type PlanContext = {walls: CellGrid; changes: PlannedChange[]; page: PageLines | null; ink?: InkPixels | null; slanted?: () => SlantedGap[]};

/**
 * How many splits, merges, removals, border style changes, border moves, sides pushed to the page edge and clears are
 * planned, and how many items the clears remove.
 */
export function planCounts(changes: PlannedChange[]): {
  splits: number;
  merges: number;
  removals: number;
  styles: number;
  moves: number;
  edges: number;
  clears: number;
  items: number;
} {
  const clears = plannedClears(changes);
  return {
    splits: changes.filter(c => c.kind === 'split').length,
    merges: changes.filter(c => c.kind === 'merge').length,
    removals: changes.filter(c => c.kind === 'remove').length,
    styles: changes.filter(c => c.kind === 'style').length,
    moves: changes.filter(c => c.kind === 'move').length,
    edges: changes.filter(c => c.kind === 'edge').length,
    clears: clears.length,
    items: clears.reduce((sum, c) => sum + c.count, 0),
  };
}

/**
 * The box a planned line lies in, in page pixels: the line as wide as its width, and longer by half its width at each end.
 * The picture of the page draws each planned line as this box, so its corners are square. The Supernote draws round ends
 * (`coversPixel`) that reach as far as the box and no further, so its corners are a little rounded.
 */
export function lineBox(l: PlannedLine): Rect {
  const half = l.widthPx / 2;
  return {
    left: Math.min(l.a.x, l.b.x) - half,
    top: Math.min(l.a.y, l.b.y) - half,
    right: Math.max(l.a.x, l.b.x) + half,
    bottom: Math.max(l.a.y, l.b.y) + half,
  };
}

/** A line's width in the SDK's pen units for a width in page pixels; never under the SDK's least, 100. */
export function penUnits(widthPx: number): number {
  return Math.max(PEN_WIDTH_MIN, Math.round(widthPx * PEN_UNITS_PER_PX));
}

/** A planned line with its part for the tag: "w" and a number for a white mark, "b" and a number for a black line. */
export type TaggedLine = PlannedLine & {part: string};

/** How many of the lines are slanted white marks: marks along or beside a slanted border or cut. For the device log lines. */
export function slantedWhites(lines: PlannedLine[]): number {
  return lines.filter(l => l.white && spanOf(l) === null).length;
}

const samePoint = (p: Point, q: Point) => p.x === q.x && p.y === q.y;
/** True when two lines have the same two ends, in either order. */
export function sameEnds(p: {a: Point; b: Point}, q: {a: Point; b: Point}): boolean {
  return (samePoint(p.a, q.a) && samePoint(p.b, q.b)) || (samePoint(p.a, q.b) && samePoint(p.b, q.a));
}

/** A number two lines with the same two ends share, in either order: `plannedLines` looks only among the lines that share it. */
const endsSum = (l: {a: Point; b: Point}): number => (l.a.x + l.b.x) * 4099 + l.a.y + l.b.y;

/**
 * The planned lines each change takes away, with the index of that change, by `endsSum` (TASK-0085, twelfth round). With
 * it, `plannedLines` looks only at the removals with the same `endsSum` instead of through every later change for each line.
 */
function removalsByEnds(changes: PlannedChange[]): Map<number, {line: OwnLine; index: number}[]> {
  const out = new Map<number, {line: OwnLine; index: number}[]>();
  for (let j = 0; j < changes.length; j++) {
    const c = changes[j];
    if (c.kind === 'clear' || !c.removes) {
      continue;
    }
    for (const r of c.removes) {
      if (r.kind !== 'planned') {
        continue;
      }
      const key = endsSum(r);
      const list = out.get(key);
      if (list) {
        list.push({line: r, index: j});
      } else {
        out.set(key, [{line: r, index: j}]);
      }
    }
  }
  return out;
}

/**
 * Every line of the planned changes in the order Draw puts them in: change by change, oldest first, and within one change
 * the white marks before the black lines, so a black line is never covered by a white mark of its own change. A line that
 * a later change takes away is left out. Each line gets the part for its tag; white marks are numbered w1, w2… and
 * black lines b1, b2… across the whole list.
 */
export function plannedLines(changes: PlannedChange[]): TaggedLine[] {
  const out: TaggedLine[] = [];
  let whites = 0;
  let blacks = 0;
  const removed = removalsByEnds(changes);
  // True when a later change than the one at `index` takes this line away: a black line, or a white mark, which only Start
  // again takes away (TASK-0062).
  const droppedLater = (index: number, l: PlannedLine): boolean => {
    const list = removed.size > 0 ? removed.get(endsSum(l)) : undefined;
    return !!list && list.some(r => r.index > index && !!r.line.white === l.white && sameEnds(r.line, l));
  };
  changes.forEach((c, i) => {
    if (c.kind === 'clear') {
      return;
    }
    for (const l of [...c.lines.filter(x => x.white), ...c.lines.filter(x => !x.white)]) {
      if (droppedLater(i, l)) {
        continue;
      }
      out.push({...l, part: l.white ? WHITE_MARK_PART + ++whites : 'b' + ++blacks});
    }
  });
  return out;
}

/** The lines on the page that the planned changes take away, oldest first, each once. Draw deletes these. */
export function removedPageLines(changes: PlannedChange[]): (OwnLine & {kind: 'page'})[] {
  const out: (OwnLine & {kind: 'page'})[] = [];
  for (const c of changes) {
    if (c.kind === 'clear') {
      continue;
    }
    for (const r of c.removes ?? []) {
      if (r.kind === 'page' && !out.some(o => o.ref === r.ref)) {
        out.push(r);
      }
    }
  }
  return out;
}

/**
 * This plugin's black lines as they are after the planned changes: the page's own lines that no change takes away, then
 * the planned black lines (`plannedLines`). Split and Merge look among these for the lines along a panel's border.
 */
export function ownLinesNow(changes: PlannedChange[], page: PageLines | null): OwnLine[] {
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  const onPage = (page?.lines ?? []).filter(l => !(l.kind === 'page' && gone.has(l.ref)));
  const planned = plannedLines(changes)
    .filter(l => !l.white)
    .map((l): OwnLine => ({kind: 'planned', a: l.a, b: l.b, widthPx: l.widthPx, units: l.units, penColor: l.penColor}));
  return [...onPage, ...planned];
}

/** A change that only takes lines away; used to see the walls without them. */
function removal(removes: OwnLine[]): LineChange {
  return {kind: 'merge', points: [], lines: [], removes};
}

/** The planned clears, oldest first. */
export function plannedClears(changes: PlannedChange[]): ClearChange[] {
  return changes.filter((c): c is ClearChange => c.kind === 'clear');
}

/**
 * The walls with the planned lines added on top. The walls are the page's borders from the ticked template and layers
 * (`wallsForTicks` in plan.ts). A line of the page that a change takes away is no border any more: the walls are then
 * built again without it (`page.without`). The planned lines come after everything on the page, in the order of
 * `plannedLines`: a black line adds a wall and a white mark clears walls. So the panel finder (`findPanel`, `togglePick`)
 * finds the planned panels. With nothing planned, the same walls come back.
 */
export function wallsWithPlan(walls: CellGrid, changes: PlannedChange[], page: PageLines | null = null): CellGrid {
  const build = (): CellGrid => {
    const gone = page ? new Set(removedPageLines(changes).map(l => l.ref)) : new Set<number>();
    const base = page && gone.size > 0 ? page.without(gone) : walls;
    const lines = plannedLines(changes);
    if (lines.length === 0) {
      return base;
    }
    const strokes: PageStroke[] = lines.map((l, i) => ({points: [l.a, l.b], white: l.white, order: i, straight: true, widthPx: l.widthPx}));
    return pageStrokeWalls(base, strokes);
  };
  return wallsMaker && wallsMaker.root === walls && wallsMaker.page === page ? wallsMaker.make(changes, build) : build();
}

/**
 * Who works out the walls with a plan while a request makes its walls from the walls before (`src/stepWalls.ts`): it starts from walls
 * it has worked out before and paints again only where they differ. Only for the walls of this page and these lines.
 */
let wallsMaker: {root: CellGrid; page: PageLines | null; make: (changes: PlannedChange[], build: () => CellGrid) => CellGrid} | null = null;

/** Runs the work with this walls maker, or with none, and then puts back the one before. */
export function withWallsMaker<T>(maker: typeof wallsMaker, work: () => T): T {
  const was = wallsMaker;
  wallsMaker = maker;
  try {
    return work();
  } finally {
    wallsMaker = was;
  }
}

// ---- Measuring a border on the walls --------------------------------------------------------------------------------

/** How far, in pixels, the rules look past a border for another line, and how near two borders count as one. */
export const WHITE_MARK_PAD_PX = 4;
/**
 * A white mark is drawn this many pixels wider than the old border on each side, for its soft grey edge (TASK-0124). No
 * more: the panel layer lies on top, so white past the old ink would cut off the drawing inside the panel.
 */
export const WHITE_EDGE_PX = 1;
/** How many cells a border may lie away from the panel's edge and still be found. */
export const BORDER_REACH_CELLS = 3;
/** A run of wall cells longer than this is cut to it: a border is never measured thicker than this many cells. */
export const BORDER_MAX_CELLS = 8;

export type Side = 'top' | 'right' | 'bottom' | 'left';
/** A border across one line of cells: the middle of the border and its thickness, in page pixels. */
export type BorderCut = {centre: number; thickness: number};

const STEP: Record<Side, {dc: number; dr: number}> = {top: {dc: 0, dr: -1}, bottom: {dc: 0, dr: 1}, left: {dc: -1, dr: 0}, right: {dc: 1, dr: 0}};

/**
 * The border met when walking from a page point out of a panel towards one side, measured on a grid of cells (the walls,
 * or the template's ink map). The walk passes at most `BORDER_REACH_CELLS` empty cells, then counts the wall cells in a
 * row. The thickness is that count times the cell size, so it is never thinner than the ink and at most one cell wider on
 * each side. Null when no border lies within reach, such as at the edge of the page.
 */
export function borderAt(grid: CellGrid, from: Point, side: Side): BorderCut | null {
  const start = cellOf(grid, from);
  if (!start) {
    return null;
  }
  const {dc, dr} = STEP[side];
  const wall = (c: number, r: number) => c >= 0 && r >= 0 && c < grid.cols && r < grid.rows && grid.cells[r * grid.cols + c] === 1;
  let c = start.col;
  let r = start.row;
  let empty = 0;
  while (!wall(c, r)) {
    c += dc;
    r += dr;
    if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows || ++empty > BORDER_REACH_CELLS + 1) {
      return null;
    }
  }
  const first = {c, r};
  let count = 0;
  while (wall(c, r) && count < BORDER_MAX_CELLS) {
    count++;
    c += dc;
    r += dr;
  }
  const along = dc !== 0 ? 'c' : 'r';
  const a = first[along];
  const b = a + (dc + dr) * (count - 1);
  const lo = Math.min(a, b) * grid.cell;
  const hi = (Math.max(a, b) + 1) * grid.cell;
  return {centre: (lo + hi) / 2, thickness: hi - lo};
}

/**
 * A border measured on the walls, and `exact` when its edges were found to the pixel in the template's ink (`trueBorder`).
 * `bare` is set when the template has no ink at all where the walls have the border, such as a line that closes an old gap.
 */
export type MeasuredBorder = BorderCut & {exact: boolean; bare?: true};

/**
 * A border measured on the cells (`borderAt`), with its edges found to the pixel in the template's ink. The cells give a
 * border's edges only to the next cell line: an 8 px border at x 707..714 fills the cells of x 704..715, so its middle comes
 * out at 710, while the ink's middle is 711 (pixel 707 runs from 707 to 708 on the page). In the pixel lines of the cell line
 * the walk went along, the ink inside the measured cells is read. The run of ink most of those lines agree on (the
 * narrowest, when they tie) becomes the border, and `exact` is true. The cells are kept as they are, with `exact` false,
 * when there is no ink, when the ink stops short of the first or last cell (so part of the border is not the template's,
 * such as a line of this plugin beside it), or when the ink runs on past the cells (a border thicker than BORDER_MAX_CELLS).
 */
export function trueBorder(cut: BorderCut, from: Point, side: Side, cell: number, ink: InkPixels | null | undefined): MeasuredBorder {
  if (!ink) {
    return {...cut, exact: false};
  }
  const lo = Math.round(cut.centre - cut.thickness / 2);
  const hi = Math.round(cut.centre + cut.thickness / 2);
  const along = side === 'left' || side === 'right';
  const first = Math.floor((along ? from.y : from.x) / cell) * cell;
  const at = (pos: number, line: number) => (along ? ink.ink(pos, line) : ink.ink(line, pos));
  const runs: {lo: number; hi: number; count: number}[] = [];
  let inked = false;
  for (let line = first; line < first + cell; line++) {
    let a = -1;
    let b = -1;
    for (let pos = lo; pos < hi; pos++) {
      if (at(pos, line)) {
        a = a < 0 ? pos : a;
        b = pos;
      }
    }
    inked = inked || a >= 0;
    if (a < 0 || a >= lo + cell || b < hi - cell || at(lo - 1, line) || at(hi, line)) {
      continue;
    }
    const same = runs.find(r => r.lo === a && r.hi === b + 1);
    if (same) {
      same.count++;
    } else {
      runs.push({lo: a, hi: b + 1, count: 1});
    }
  }
  if (runs.length === 0) {
    return inked ? {...cut, exact: false} : {...cut, exact: false, bare: true};
  }
  const best = runs.sort((p, q) => q.count - p.count || p.hi - p.lo - (q.hi - q.lo))[0];
  return {centre: (best.lo + best.hi) / 2, thickness: best.hi - best.lo, exact: true};
}

/** The border met from a page point towards one side (`borderAt`), to the pixel where the template's ink allows (`trueBorder`). */
export function measureBorder(grid: CellGrid, from: Point, side: Side, ink: InkPixels | null | undefined, userLines: SlantedLine[] = []): MeasuredBorder | null {
  const cut = borderAt(grid, from, side);
  if (!cut) {
    return null;
  }
  const found = trueBorder(cut, from, side, grid.cell, ink);
  return found.exact ? found : userBorder(cut, from, side, grid.cell, ink, userLines) ?? found;
}

/**
 * A border measured on the cells that is one level or upright line of the user's own, to the pixel: its place and width say
 * where it lies, while the cells put it up to two cells wider on each side (TASK-0060). Null when no such line fills the
 * measured border give or take those cells, or when the template has ink beside the line there.
 */
function userBorder(cut: BorderCut, from: Point, side: Side, cell: number, ink: InkPixels | null | undefined, userLines: SlantedLine[]): MeasuredBorder | null {
  const lo = cut.centre - cut.thickness / 2;
  const hi = cut.centre + cut.thickness / 2;
  const level = isLevel(side);
  const place = level ? from.x : from.y;
  for (const l of userLines) {
    const [a, b] = level ? [l.a.y, l.b.y] : [l.a.x, l.b.x];
    const ends = level ? [l.a.x, l.b.x] : [l.a.y, l.b.y];
    if (Math.abs(a - b) > 1 || place < Math.min(...ends) || place > Math.max(...ends)) {
      continue;
    }
    const [first, last] = linePixels(Math.round((a + b) / 2), Math.round(l.widthPx));
    if (first < lo || last + 1 > hi || first - lo > 2 * cell || hi - last - 1 > 2 * cell) {
      continue;
    }
    let clean = true;
    for (let pos = lo; ink && clean && pos < hi; pos++) {
      const line = Math.floor(place);
      clean = (pos >= first && pos <= last) || !(level ? ink.ink(line, pos) : ink.ink(pos, line));
    }
    if (clean) {
      return {centre: (first + last + 1) / 2, thickness: last - first + 1, exact: true};
    }
  }
  return null;
}

/**
 * The width of a white mark over a border of this thickness as it is drawn: the border and WHITE_EDGE_PX on each side, and
 * one pixel more when that is even (TASK-0172). The Supernote does not paint an even-width white line where the pixel
 * model says: it was seen to stop a 10 px mark a pixel short below an 8 px border and leave a grey line, while the 11 px
 * marks came out clean. An odd width lies on the middle of a pixel, and the extra pixel goes on that side (below a level
 * border, right of an upright one). Marks an earlier version laid are not found by their width.
 */
export function whiteMarkWidth(thicknessPx: number): number {
  const width = Math.max(0, thicknessPx) + 2 * WHITE_EDGE_PX;
  return Math.round(width) % 2 === 0 ? width + 1 : width;
}

/**
 * `whiteMarkWidth` for a mark along a slant, which may lie 0.6 px off the border's middle since its ends are whole pixels:
 * the border and 4 px when its thickness is odd, so that the soft edge is still covered (TASK-0172).
 */
export function slantedMarkWidth(thicknessPx: number): number {
  return whiteMarkWidth(thicknessPx) + (Math.round(thicknessPx) % 2 === 1 ? 2 : 0);
}

/**
 * A white mark that is drawn `widthPx` wide. The Supernote draws a white line narrower than asked (`drawnWidth`), so
 * `units`, the width asked for, is worked out from the width needed, and `widthPx` is what shows.
 */
function whiteLine(a: Point, b: Point, widthPx: number): PlannedLine {
  return {a, b, white: true, widthPx, units: penUnits(askedAtLeast(widthPx)), penColor: WHITE_PEN};
}

/**
 * One white straight line that covers a rectangle. It runs along the rectangle's longer side, as wide as the shorter side,
 * and stops half its width short of each end, so a line with square or round ends does not reach past the rectangle.
 */
export function markOver(box: Rect): PlannedLine {
  const w = box.right - box.left;
  const h = box.bottom - box.top;
  const cx = (box.left + box.right) / 2;
  const cy = (box.top + box.bottom) / 2;
  const width = Math.max(1, Math.min(w, h));
  const half = Math.max(0.5, (Math.max(w, h) - width) / 2);
  const [a, b] = w >= h ? [{x: cx - half, y: cy}, {x: cx + half, y: cy}] : [{x: cx, y: cy - half}, {x: cx, y: cy + half}];
  return whiteLine(round(a), round(b), width);
}

/**
 * A white mark over the stretch `from` to `to` of a border, between two new lines. It runs along the border, WHITE_EDGE_PX
 * wider than it. A stretch too short for that is crossed by a mark as wide as the stretch, whose ends run on
 * WHITE_MARK_PAD_PX past the border, so their round ends take the border's corners; past it there is gap, white anyway.
 */
function markBetween(level: boolean, from: number, to: number, border: BorderCut, along = whiteMarkWidth(border.thickness)): PlannedLine {
  const half = (to - from >= along ? along : Math.max(0, border.thickness) + 2 * WHITE_MARK_PAD_PX) / 2;
  const [lo, hi] = [border.centre - half, border.centre + half];
  return markOver(level ? {left: from, right: to, top: lo, bottom: hi} : {left: lo, right: hi, top: from, bottom: to});
}

function round(p: Point): Point {
  return {x: Math.round(p.x) + 0, y: Math.round(p.y) + 0};
}

/**
 * The pixels across a level or upright line that the Supernote draws dark, first and last: for a line at `at` that is
 * `widthPx` wide, from `at` - floor((widthPx - 1) / 2) to `at` + ceil((widthPx - 1) / 2). A page coordinate names a
 * whole pixel, and an even width puts its extra pixel on the right (or below). Measured on page 19 of a note
 * (TASK-0026): a closing line planned at x 162 with Border width 0.8 (10 px) is dark at x 158..167. One measurement;
 * the next merge's "CPTIME plan:" line confirms where the line was planned.
 */
export function linePixels(at: number, widthPx: number): [number, number] {
  const w = Math.max(1, Math.round(widthPx));
  return [at - Math.floor((w - 1) / 2), at + Math.ceil((w - 1) / 2)];
}

/** The thinnest new border line in page pixels: 4 px (`THINNEST_BORDER`, TASK-0045). */
export const THINNEST_BORDER_PX = THINNEST_BORDER.units / PEN_UNITS_PER_PX;

/**
 * The width of a new border line that takes its width from a line already on the page, in pixels and pen units: the old
 * width, or 4 px (`THINNEST_BORDER`) when the old line is thinner, such as a 3 px line of this plugin drawn with Border
 * width 0.2 before TASK-0045. Only a new border goes through here: a rest of an old line planned again where it was keeps
 * its own width, since it is the same line.
 */
export function newBorderWidth(widthPx: number, units: number): [number, number] {
  return units < THINNEST_BORDER.units ? [THINNEST_BORDER_PX, THINNEST_BORDER.units] : [widthPx, units];
}

/** `styleOf` for a new border line that copies one of this plugin's lines: its width at least 4 px (`newBorderWidth`). */
function newStyleOf(l: OwnLine): [number, number, number] {
  return [...newBorderWidth(l.widthPx, l.units), l.penColor ?? BORDER_PEN_COLOR];
}

/**
 * The line that continues a border measured to the pixel (`trueBorder`): as wide as the border, and placed so the pixels
 * it is drawn on (`linePixels`) are the border's own. The border's first pixel is its centre less half its thickness. A
 * border under 4 px gets a 4 px line from that first pixel on (TASK-0045).
 */
export function continuation(border: BorderCut): {at: number; units: number; widthPx: number} {
  const widthPx = Math.max(THINNEST_BORDER_PX, Math.round(border.thickness));
  const first = Math.round(border.centre - border.thickness / 2);
  return {at: first + Math.floor((widthPx - 1) / 2), units: penUnits(widthPx), widthPx};
}

/**
 * The pixel model of a straight line on the Supernote (TASK-0021, measured on page 19 of a note): true when drawing the
 * line gives the pixel in column x, row y its colour.
 * - Across the line, a line W px wide covers the W pixels of `linePixels`. Its middle therefore lies W / 2 past its first
 *   pixel: on the middle of a pixel for an odd width, and on the edge between two pixels for an even width.
 * - Its ends are round, black or white: a pixel is covered when its middle lies less than W / 2 from the stretch between
 *   the two end points, each moved like the middle. A line therefore reaches half its width past each end point: the
 *   outermost pixels along it are those of `linePixels` at its two ends (TASK-0100).
 * On the tablet, four black lines of 6 and 10 px covered exactly these pixels across them, the round ends of a 20 px white
 * mark matched within one pixel, the grey edge of the round end, and the outlines the note file keeps of 32 black lines
 * 10 px wide run 4 to 5 px past their end points.
 */
export function coversPixel(l: {a: Point; b: Point; widthPx: number; white: boolean}, x: number, y: number): boolean {
  const w = Math.max(1, Math.round(l.widthPx));
  const half = w / 2;
  const o = half - Math.floor((w - 1) / 2);
  const ax = l.a.x + o;
  const ay = l.a.y + o;
  const dx = l.b.x - l.a.x;
  const dy = l.b.y - l.a.y;
  const len = Math.hypot(dx, dy);
  const px = x + 0.5 - ax;
  const py = y + 0.5 - ay;
  if (len === 0) {
    return Math.hypot(px, py) < half;
  }
  const ux = dx / len;
  const uy = dy / len;
  const t = Math.min(len, Math.max(0, px * ux + py * uy));
  return Math.hypot(px - t * ux, py - t * uy) < half;
}

/**
 * `coversPixel` for one line asked about many pixels (TASK-0085, twelfth round): what depends on the line alone is worked
 * out once, in the same steps, so each answer is the same as `coversPixel` gives.
 */
export function coverOf(l: {a: Point; b: Point; widthPx: number; white: boolean}): (x: number, y: number) => boolean {
  const w = Math.max(1, Math.round(l.widthPx));
  const half = w / 2;
  const o = half - Math.floor((w - 1) / 2);
  const ax = l.a.x + o;
  const ay = l.a.y + o;
  const dx = l.b.x - l.a.x;
  const dy = l.b.y - l.a.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) {
    return (x, y) => Math.hypot(x + 0.5 - ax, y + 0.5 - ay) < half;
  }
  const ux = dx / len;
  const uy = dy / len;
  return (x, y) => {
    const px = x + 0.5 - ax;
    const py = y + 0.5 - ay;
    const t = Math.min(len, Math.max(0, px * ux + py * uy));
    return Math.hypot(px - t * ux, py - t * uy) < half;
  };
}

/**
 * Where a level or upright line `widthPx` wide ends so that its round end reaches exactly the pixel `outer` and nothing past
 * it (`linePixels`); `dir` is -1 for the end towards lower coordinates and 1 for the other. `outer` is the outer pixel of
 * the border it meets: on a border of the same width that is the middle of that border, a thinner line runs a little past
 * the middle and a wider one stops a little before it (TASK-0100).
 */
export function endAtPixel(outer: number, widthPx: number, dir: number): number {
  const [first, last] = linePixels(0, widthPx);
  return dir < 0 ? outer - first : outer - last;
}

/** The first or the last pixel (`dir` -1 or 1) of a border measured to the pixel, across it. */
function outerPixel(border: BorderCut, dir: number): number {
  return dir < 0 ? Math.round(border.centre - border.thickness / 2) : Math.round(border.centre + border.thickness / 2) - 1;
}

/** `endAtPixel` for an end on a level or upright line of this plugin at `at`, `metPx` wide. */
function endOnLine(at: number, metPx: number, widthPx: number, dir: number): number {
  return endAtPixel(linePixels(at, metPx)[dir < 0 ? 0 : 1], widthPx, dir);
}

/**
 * What one end of a white mark along a border must do on each pixel line along the mark (a "row": a y for a level mark,
 * an x for an upright one). Pixels are counted along the mark. `dir` is -1 for the end towards lower coordinates and 1
 * for the other. `need` is the outermost pixel of the old border on that row that must be cleared, or null when the row
 * has none. `spare` is one pixel further, under a black line that is drawn after the mark, cleared too when it can be, so
 * a mark that lands a pixel short still leaves no stub. `limit` is the outermost pixel the mark may clear on that row:
 * the far edge of a black line drawn there after the mark, or the near edge of a border that stays. `open` is set for an
 * end that runs on over a corner (planMerge): the end then stays half the mark's width inside this point, as before.
 * `atCorner` is the limit used when no end fits `limit`: at the round end of a black line it takes in the few pixels
 * beside that round end, which only round the corner of the new panel a little more (TASK-0100).
 */
type EndRule = {atCorner?: (row: number) => number | null; dir: -1 | 1; need: (row: number) => number | null; spare: (row: number) => number | null; limit: (row: number) => number | null; open?: number};

/**
 * A white mark along a level or upright border, with each end placed by the pixel model (`coversPixel`), so its round end
 * clears the border's corners up to the black line beside it without clearing past that line (TASK-0021). The mark lies
 * on the border's middle and is the border's thickness plus WHITE_EDGE_PX on each side, or `markWidth`. When no end point fits every row, the end may take in the pixels beside the
 * black line's round end (`atCorner`), so that no pixel of the old border stays in the gap. When that does not fit either,
 * each end keeps inside every `limit` and clears as much as it can there: a border that stays is never notched, and what is
 * left is under a pixel of the border at a corner. Null when the border has no thickness, or when the space between the two ends is too
 * narrow for a mark along the border (then `markOver` lays one across it).
 */
export function markAlong(level: boolean, border: BorderCut, rules: [EndRule, EndRule], markWidth = whiteMarkWidth(Math.round(border.thickness))): PlannedLine | null {
  const t = Math.round(border.thickness);
  if (t <= 0) {
    return null;
  }
  const r0 = Math.round(border.centre - border.thickness / 2);
  const r1 = Math.round(border.centre + border.thickness / 2) - 1;
  const at = (along: number, across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  let best: {score: number; ends: [number, number]; width: number; across: number} | null = null;
  for (const width of [markWidth]) {
    const o = width / 2 - Math.floor((width - 1) / 2);
    const across = Math.round(border.centre - o);
    const [b0, b1] = linePixels(across, width);
    if (b0 > r0 || b1 < r1) {
      continue;
    }
    const tiers: number[] = [];
    const ends = rules.map(rule => {
      if (rule.open !== undefined) {
        tiers.push(0);
        return Math.round(rule.open - (rule.dir * width) / 2);
      }
      // How far past its end point the mark clears each row (`coversPixel`), the same wherever the end lies.
      const probe = {a: at(0, across), b: at(-rule.dir * 4 * width, across), widthPx: width, white: true};
      let lo1 = -Infinity;
      let lo2 = -Infinity;
      let hi = Infinity;
      const reachOf = (row: number) =>
        endReach(level, width, rule.dir, row - across, () => {
          for (let m = width; m >= -width; m--) {
            const p = at(rule.dir * m, row);
            if (coversPixel(probe, p.x, p.y)) {
              return m;
            }
          }
          return null;
        });
      for (let row = b0; row <= b1; row++) {
        const k = reachOf(row);
        if (k === null) {
          continue;
        }
        // With the end at e, the row is cleared out to e + dir * k; u = dir * e grows as the end moves outwards.
        const need = rule.need(row);
        const spare = rule.spare(row);
        const limit = rule.limit(row);
        if (need !== null) {
          lo2 = Math.max(lo2, rule.dir * need - k);
          lo1 = Math.max(lo1, rule.dir * (spare ?? need) - k);
        }
        if (limit !== null) {
          hi = Math.min(hi, rule.dir * limit - k);
        }
      }
      /** The same as `hi`, with the pixels beside a round end allowed: worked out only when no end fits without them. */
      const hiCorner = () => {
        let out = Infinity;
        for (let row = b0; row <= b1; row++) {
          const k = reachOf(row);
          const limit = k === null ? null : (rule.atCorner?.(row) ?? rule.limit(row));
          if (k !== null && limit !== null) {
            out = Math.min(out, rule.dir * limit - k);
          }
        }
        return out;
      };
      let u: number;
      if (lo1 <= hi && Number.isFinite(lo1)) {
        tiers.push(0);
        u = Number.isFinite(hi) ? Math.ceil((lo1 + hi) / 2) : lo1;
      } else if (lo2 <= hi && Number.isFinite(lo2)) {
        tiers.push(0);
        u = Number.isFinite(hi) ? Math.ceil((lo2 + hi) / 2) : lo2;
      } else if (rule.atCorner && Number.isFinite(lo2) && lo2 <= hiCorner()) {
        tiers.push(0.5);
        u = lo2;
      } else {
        tiers.push(1);
        u = Number.isFinite(hi) ? hi : lo2;
      }
      return rule.dir * u;
    }) as [number, number];
    const [low, high] = rules[0].dir < 0 ? ends : [ends[1], ends[0]];
    let score = Math.max(...tiers);
    if (!(high - low >= 1)) {
      score = 2;
    }
    if (!best || score < best.score) {
      best = {score, ends: [low, high], width, across};
    }
    if (score === 0) {
      break;
    }
  }
  if (!best) {
    return null;
  }
  const [low, high] = best.ends;
  if (!(high - low >= 1)) {
    // The space between the lines is narrower than the mark's round ends: the caller covers it another way.
    return null;
  }
  const {width, across} = best;
  return whiteLine(at(low, across), at(high, across), width);
}

/**
 * The answers of the walk in `markAlong` that finds how far past its end point a white mark clears one row: they depend
 * only on the mark's width, its direction, which way the end faces and the row's distance from the mark's middle, so each
 * is worked out once (TASK-0083). The list is emptied when it grows large.
 */
const endReaches = new Map<string, number | null>();
function endReach(level: boolean, width: number, dir: number, off: number, walk: () => number | null): number | null {
  const key = (level ? 'l' : 'u') + width + '|' + dir + '|' + off;
  let k = endReaches.get(key);
  if (k === undefined) {
    if (endReaches.size > 20000) {
      endReaches.clear();
    }
    k = walk();
    endReaches.set(key, k);
  }
  return k;
}

/**
 * The answers of `rowSpan`, by the line's numbers, which way the mark runs and the row: the same line is asked about on the
 * same rows by each end of each mark tried (TASK-0083). The list is emptied when it grows large.
 */
const rowSpans = new Map<string, ReturnType<typeof rowSpanOf>>();
function rowSpan(line: PlannedLine, level: boolean, row: number): ReturnType<typeof rowSpanOf> {
  const key = line.a.x + ',' + line.a.y + ',' + line.b.x + ',' + line.b.y + ',' + line.widthPx + ',' + (line.white ? 'w' : 'b') + (level ? 'l' : 'u') + row;
  let s = rowSpans.get(key);
  if (s === undefined) {
    if (rowSpans.size > 20000) {
      rowSpans.clear();
    }
    s = rowSpanOf(line, level, row);
    rowSpans.set(key, s);
  }
  return s;
}

/**
 * The pixels of a black line on one row across a mark (`level`: the mark is level, so the row is a y and the pixels are
 * x): the first and the last, as if the line went on past its ends. `fromLo` is the last pixel of the run the line
 * itself covers from `lo` onwards (lo - 1 when it does not cover lo), and `fromHi` the first pixel of the run it covers
 * back from `hi` (hi + 1 when it does not cover hi): at the round end of a line, a row is covered only in part.
 * Null for a line that runs along the mark.
 */
function rowSpanOf(line: PlannedLine, level: boolean, row: number): {lo: number; hi: number; fromLo: number; fromHi: number} | null {
  const along = (p: Point) => (level ? p.x : p.y);
  const across = (p: Point) => (level ? p.y : p.x);
  const da = across(line.b) - across(line.a);
  if (da === 0) {
    return null;
  }
  const len = Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y);
  const ux = (line.b.x - line.a.x) / len;
  const uy = (line.b.y - line.a.y) / len;
  const more = 4 * line.widthPx + 8;
  const long = {...line, a: {x: line.a.x - ux * more, y: line.a.y - uy * more}, b: {x: line.b.x + ux * more, y: line.b.y + uy * more}};
  const mid = along(line.a) + ((along(line.b) - along(line.a)) * (row - across(line.a))) / da;
  const reach = Math.ceil((line.widthPx * len) / Math.abs(da)) + 2;
  const covers = (cover: (x: number, y: number) => boolean, k: number) => (level ? cover(k, row) : cover(row, k));
  let lo = Infinity;
  let hi = -Infinity;
  if (along(line.a) === along(line.b) && Number.isInteger(along(line.a)) && row > Math.min(across(long.a), across(long.b)) + line.widthPx && row < Math.max(across(long.a), across(long.b)) - line.widthPx) {
    // A line straight across the mark covers the same pixels on every row.
    [lo, hi] = linePixels(along(line.a), line.widthPx);
  } else {
    const longCovers = coverOf(long);
    for (let k = Math.floor(mid) - reach; k <= Math.ceil(mid) + reach; k++) {
      if (covers(longCovers, k)) {
        lo = Math.min(lo, k);
        hi = Math.max(hi, k);
      }
    }
  }
  if (lo > hi) {
    return null;
  }
  const lineCovers = coverOf(line);
  let fromLo = lo - 1;
  while (fromLo < hi && covers(lineCovers, fromLo + 1)) {
    fromLo++;
  }
  let fromHi = hi + 1;
  while (fromHi > lo && covers(lineCovers, fromHi - 1)) {
    fromHi--;
  }
  return {lo, hi, fromLo, fromHi};
}

/** How many pixels beside the round end of a new black line a white mark may clear when it cannot clear the gap without them. */
const CORNER_PX = 2;

/**
 * The rule for the end of a mark that stops at a black line drawn after it (`markAlong`): on each row of the border it
 * clears up to the line, one pixel under it when it can, and never past the pixels the line covers. On a row the line
 * covers only in part (at its round end), the rest of the line's pixels are old border that stays, so the mark stops
 * before them and the old corner stays square there, unless pixels of the old border would then stay in the gap (`atCorner`).
 */
function endAtLine(line: PlannedLine, level: boolean, dir: -1 | 1, border: BorderCut): EndRule {
  const r0 = Math.round(border.centre - border.thickness / 2);
  const r1 = Math.round(border.centre + border.thickness / 2) - 1;
  const spans = new Map<number, ReturnType<typeof rowSpan>>();
  const span = (row: number) => {
    if (!spans.has(row)) {
      spans.set(row, rowSpan(line, level, row));
    }
    return spans.get(row) ?? null;
  };
  // dir -1: the line lies before the mark, so its near edge is its last pixel (hi); the mark may clear back from there
  // through the pixels the line covers (fromHi).
  const near = (s: {lo: number; hi: number}) => (dir < 0 ? s.hi : s.lo);
  const covered = (s: {fromLo: number; fromHi: number}) => (dir < 0 ? s.fromHi : s.fromLo);
  return {
    dir,
    need: row => {
      const s = span(row);
      return s && row >= r0 && row <= r1 ? near(s) - dir : null;
    },
    spare: row => {
      const s = span(row);
      return s && row >= r0 && row <= r1 && covered(s) !== near(s) - dir ? near(s) : null;
    },
    limit: row => {
      const s = span(row);
      return s ? covered(s) : null;
    },
    atCorner: row => {
      const s = span(row);
      if (!s || row < r0 || row > r1) {
        return null;
      }
      const covers = (k: number) => (level ? coversPixel(line, k, row) : coversPixel(line, row, k));
      // At most CORNER_PX pixels that the round end leaves free, then on through the pixels it covers.
      let k = near(s);
      for (let i = 0; i < CORNER_PX && !covers(k); i++) {
        k += dir;
      }
      while (k >= s.lo && k <= s.hi && covers(k)) {
        k += dir;
      }
      return k - dir;
    },
  };
}

/** The border of the template to the pixel, or one of the user's own lines there, else null: what is only seen on the cells. */
function exactBorder(seen: MeasuredBorder | null, withLines: MeasuredBorder | null): MeasuredBorder | null {
  return seen?.exact ? seen : withLines?.exact ? withLines : null;
}

/**
 * A second white mark for the end of a mark at a slanted black line: a white line beside the black line,
 * on the gap's side and parallel to it, across the whole border. The first mark runs along the border and its round end
 * cannot follow a slanted line, so it leaves a wedge of the old border beside the line; this mark clears that wedge.
 * Its edge lies on the black line's near edge, so it clears nothing the black line does not cover again, and its round
 * ends lie past the border, on the empty page. Null when the line is square to the border or nothing is left.
 */
function besideSlant(line: PlannedLine, level: boolean, dir: -1 | 1, border: BorderCut, mark: PlannedLine): PlannedLine[] {
  const sp = spanOf(line);
  if (sp && sp.level !== level) {
    return [];
  }
  const r0 = Math.round(border.centre - border.thickness / 2);
  const r1 = Math.round(border.centre + border.thickness / 2) - 1;
  const covers = (l: {a: Point; b: Point; widthPx: number; white: boolean}, k: number, row: number) => (level ? coversPixel(l, k, row) : coversPixel(l, row, k));
  // Per row: the pixels the mark must clear beside the line (left), the line's pixels it may not clear (kept), and its
  // first pixel past the line (`beyond`), all counted along the border.
  const rows: {row: number; left: number[]; speck: number[]; kept: number[]; beyond: number}[] = [];
  let most = 0;
  for (let row = r0; row <= r1; row++) {
    const s = rowSpan(line, level, row);
    if (!s) {
      return [];
    }
    const left: number[] = [];
    for (let k = dir < 0 ? s.hi + 1 : s.lo - 1; !covers(mark, k, row) && Math.abs(k - (dir < 0 ? s.hi : s.lo)) < 4 * border.thickness + 4 * line.widthPx; k -= dir) {
      left.push(k);
    }
    // Past the line's end its round end leaves pixels free: those on the far side keep the old corner square, and those on
    // the gap's side would stay as a speck above the line (TASK-0174), so they are cleared too where a mark can do it.
    const kept: number[] = [];
    const speck: number[] = [];
    for (let k = s.lo; k <= s.hi; k++) {
      if (!covers(line, k, row)) {
        (!sp && -dir * (k - (s.lo + s.hi) / 2) > 0 && !covers(mark, k, row) ? speck : kept).push(k);
      }
    }
    rows.push({row, left, speck, kept, beyond: dir < 0 ? s.lo - 1 : s.hi + 1});
    most = Math.max(most, left.length);
  }
  if (most === 0 && rows.every(r => r.speck.length === 0)) {
    return [];
  }
  const len = Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y);
  const u = {x: (line.b.x - line.a.x) / len, y: (line.b.y - line.a.y) / len};
  // The normal pointing into the gap: along the border, the gap lies on the side -dir points to.
  const along = level ? {x: 1, y: 0} : {x: 0, y: 1};
  let n = {x: -u.y, y: u.x};
  if ((n.x * along.x + n.y * along.y) * -dir < 0) {
    n = {x: -n.x, y: -n.y};
  }
  const cos = Math.abs(n.x * along.x + n.y * along.y);
  const across = (p: Point) => (level ? p.y : p.x);
  const centreOf = (w: number) => w / 2 - Math.floor((w - 1) / 2);
  /** No pixel past the line's far edge, on the border's rows or on the rows the mark's round ends reach past it. */
  const pastFar = (c: PlannedLine) => {
    const reach = Math.ceil(c.widthPx) + 3;
    for (let row = r0 - reach; row <= r1 + reach; row++) {
      const s = rowSpan(line, level, row);
      const far = s ? (dir < 0 ? s.lo - 1 : s.hi + 1) : null;
      for (let k = 0; far !== null && k <= reach; k++) {
        if (covers(c, far + dir * k, row)) {
          return true;
        }
      }
    }
    return false;
  };
  const fits = (c: PlannedLine, specks: boolean) =>
    rows.every(r => r.left.every(k => covers(c, k, r.row)) && r.speck.every(k => covers(c, k, r.row) === specks) && !r.kept.some(k => covers(c, k, r.row)) && !covers(c, r.beyond, r.row)) && !pastFar(c);
  const search = (specks: boolean, shifts: number[] = [0, 0.5, -0.5, 1, -1]): PlannedLine | null => {
    const need = specks ? Math.max(...rows.map(r => r.left.length + r.speck.length)) : most;
    for (let width = Math.max(2, Math.ceil(need * cos) + 1); width <= Math.ceil(need * cos) + 6; width++) {
      for (const shift of shifts) {
        const off = line.widthPx / 2 + width / 2 + shift;
        const mid = {x: line.a.x + centreOf(line.widthPx) - centreOf(width) + n.x * off, y: line.a.y + centreOf(line.widthPx) - centreOf(width) + n.y * off};
        // Along the line from one side of the border to the other, the round ends past it.
        const reach = width / 2 + 2;
        const t0 = (r0 - reach - across(mid)) / across(u);
        const t1 = (r1 + 1 + reach - across(mid)) / across(u);
        const a = {x: mid.x + u.x * t0, y: mid.y + u.y * t0};
        const b = {x: mid.x + u.x * t1, y: mid.y + u.y * t1};
        // Whole pixels when they fit; otherwise the exact ends, which keep the mark parallel to the line, as a slanted black
        // line's ends are kept too.
        for (const [p, q] of [
          [round(a), round(b)],
          [a, b],
        ]) {
          const c = whiteLine(p, q, width);
          if (fits(c, specks)) {
            return c;
          }
        }
      }
    }
    return null;
  };
  // With the specks above the line cleared when the mark can do that, else without them.
  const specks = rows.flatMap(r => r.speck.map(k => (level ? {x: k, y: r.row} : {x: r.row, y: k})));
  const plain = most > 0 ? search(false) : null;
  const whole = specks.length > 0 ? search(true) : null;
  // Only the plain mark moved under a pixel: one further off was seen to reach into a border that stays.
  const nudged = (c: PlannedLine) => !plain || (c.widthPx === plain.widthPx && [c.a.x - plain.a.x, c.a.y - plain.a.y, c.b.x - plain.b.x, c.b.y - plain.b.y].every(d => Math.abs(d) < 1));
  const beside = whole && nudged(whole) ? whole : plain;
  // A black line as wide as the border ends on the border's middle, so its round end leaves the corner on the gap's side
  // half the border deep, more than a mark beside the line reaches: a mark of its own, moved in under the line, clears it
  // (TASK-0196). The black line is drawn after it, and `fits` keeps it off every pixel that stays.
  const asWide = Math.abs(line.widthPx - border.thickness) <= 1;
  const corner = asWide && !whole && rows.some(r => r.speck.length > 1) ? search(true, [-1.5, -2, -2.5, -3]) : null;
  return [beside, corner].filter((l): l is PlannedLine => l !== null);
}

/**
 * The rule for a closed end of a merge's white mark (`markAlong`): the end meets a border across it (`crossing`) that
 * stays, and usually a closing line on that border, drawn after the mark. On each row of the facing border the mark clears
 * up to the crossing border, or up to the closing line where that lies further in. It clears no pixel of the crossing
 * border that the closing line does not cover, and nothing past the closing line's far edge. With no closing line (one
 * shared border between the panels), nothing covers the end: the mark stops before the crossing border, and may leave
 * under a pixel of the facing border at the corner rather than notch the border that stays.
 */
function endAtCrossing(closer: PlannedLine | null, level: boolean, dir: -1 | 1, facing: BorderCut, crossing: BorderCut): EndRule {
  const r0 = Math.round(facing.centre - facing.thickness / 2);
  const r1 = Math.round(facing.centre + facing.thickness / 2) - 1;
  const b = {lo: Math.round(crossing.centre - crossing.thickness / 2), hi: Math.round(crossing.centre + crossing.thickness / 2) - 1};
  const near = (s: {lo: number; hi: number}) => (dir < 0 ? s.hi : s.lo);
  const far = (s: {lo: number; hi: number}) => (dir < 0 ? s.lo : s.hi);
  // The further in of two pixels along the mark (in is towards the mark: up for dir -1).
  const inner = (p: number, q: number) => (dir < 0 ? Math.max(p, q) : Math.min(p, q));
  /** The closing line on a row, when it covers that row from its near edge to its far edge. */
  const span = (row: number) => {
    // Not past the closing line's end points: a mark that goes further there, because the round end covers a little more,
    // clears cells of the border that goes on beside it, and the joined panel then reads as open (TASK-0100).
    const [p, q] = closer ? (level ? [closer.a.y, closer.b.y] : [closer.a.x, closer.b.x]) : [0, 0];
    if (!closer || row < Math.min(p, q) || row > Math.max(p, q)) {
      return null;
    }
    const s = rowSpan(closer, level, row);
    return s && s.fromLo === s.hi ? s : null;
  };
  return {
    dir,
    need: row => {
      if (row < r0 || row > r1) {
        return null;
      }
      const s = span(row);
      return (s ? inner(near(s), near(b)) : near(b)) - dir;
    },
    spare: row => {
      const s = span(row);
      return s && row >= r0 && row <= r1 && inner(near(s), near(b)) === near(s) ? near(s) : null;
    },
    limit: row => {
      const s = span(row);
      // Under a closing line that covers the crossing border's inner edge the mark may clear out to the line's far edge.
      return s && inner(near(s), near(b)) === near(s) ? far(s) : near(b) - dir;
    },
  };
}

function blackLine(a: Point, b: Point, widthPx: number, units: number, penColor: number = BORDER_PEN_COLOR): PlannedLine {
  return {a: round(a), b: round(b), white: false, widthPx, units, penColor};
}

// ---- Selected panels, and the empty page --------------------------------------------------------------------------

/** The margins of the empty-page panel unless the screen gives others: 120 px on every side, the first version's value. */
export const EMPTY_PAGE_MARGIN: Margins = DEFAULT_MARGINS;

/**
 * A selected panel: the tap that selected it, and the panel found there. `emptyPage` is true for the empty-page panel: a
 * page with no closed panel counts as one panel, the page inside the four margins, whatever stray lines it holds.
 */
export type SelectedPanel = {point: Point; region: CellGrid; bounds: Rect; rects: Rect[]; emptyPage: boolean; spot?: Gaps; has?: Record<Side, boolean>; shape?: KeptShape};

/** True for a spot that keeps at least one of its borders: a panel with one to three sides off (TASK-0109). */
export const keepsSides = (p: SelectedPanel): boolean => !!p.has && SIDES.some(side => p.has![side]);

/** The page inside the four margins, or null when the margins leave no room. */
export function insideMargin(page: Size, margins: Margins): Rect | null {
  const r = {left: margins.left, top: margins.top, right: page.width - margins.right, bottom: page.height - margins.bottom};
  return r.right > r.left && r.bottom > r.top ? r : null;
}

/**
 * The empty-page panel at a page point, or null. The page must be new (`isNewPage`: no closed panel) and the point must lie
 * inside the margins. Stray lines inside the margins do not matter: the panel's cells are the whole rectangle, the lines'
 * cells too. On a page with panels, a tap in the space between them therefore still finds no panel.
 */
export function emptyPagePanel(walls: CellGrid, page: Size, margin: Margins, p: Point): SelectedPanel | null {
  const rect = emptyPageArea(walls, page, margin);
  if (!rect || p.x < rect.left || p.x >= rect.right || p.y < rect.top || p.y >= rect.bottom) {
    return null;
  }
  return borderlessPanel(walls, rect, p);
}

/**
 * A rectangle as a panel without a border, all of its cells its own, whatever lines it holds: the area inside the margins
 * of a new page, or a spot (spots.ts). The planners treat it as they treat the empty page.
 */
export function borderlessPanel(walls: CellGrid, rect: Rect, p: Point): SelectedPanel {
  const {cols, rows, cell} = walls;
  const [c0, c1, r0, r1] = cellSpan(walls, rect);
  const cells = new Uint8Array(cols * rows);
  for (let r = r0; r <= r1; r++) {
    cells.fill(1, r * cols + c0, r * cols + c1 + 1);
  }
  return {point: p, region: {cols, rows, cell, cells}, bounds: rect, rects: [rect], emptyPage: true};
}

/** The first and last column and row of cells that a page rectangle covers, kept on the grid. */
function cellSpan(walls: CellGrid, rect: Rect): [number, number, number, number] {
  const {cols, rows, cell} = walls;
  return [
    Math.max(0, Math.floor(rect.left / cell)),
    Math.min(cols - 1, Math.ceil(rect.right / cell) - 1),
    Math.max(0, Math.floor(rect.top / cell)),
    Math.min(rows - 1, Math.ceil(rect.bottom / cell) - 1),
  ];
}

/** The bounds of a group of joined runs of empty cells in `isNewPage`: its first and last column and row. */
type RunGroup = {c0: number; c1: number; r0: number; r1: number};

/** The answers of `isNewPage` so far, one per set of walls. */
const newPages = new WeakMap<CellGrid, boolean>();

/**
 * True for a new page: a page with no closed panel, whatever stray lines it holds (TASK-0056). A closed panel is an area
 * `findPanel` would answer as a panel, so one that does not reach all four edges of the page, and that is at least
 * MIN_PANEL_PX wide and high; a letter or a tiny loop is none. The walls are read once, a row at a time: each run of empty
 * cells joins the runs it touches in the row above (side to side, as `floodFill` does), so the work grows with the number
 * of runs and not with the number of areas. The answer is kept for as long as the same walls are used.
 */
export function isNewPage(walls: CellGrid): boolean {
  const later = carryLater.get(walls);
  if (later && !newPages.has(walls)) {
    carryLater.delete(walls);
    isNewPage(later.from);
    carryNewPage(later.from, walls, later.changed);
  }
  const known = newPages.get(walls);
  if (known !== undefined) {
    return known;
  }
  const {cols, rows, cell, cells} = walls;
  const parent: number[] = [];
  const groups: RunGroup[] = [];
  const root = (i: number): number => {
    let at = i;
    while (parent[at] !== at) {
      parent[at] = parent[parent[at]];
      at = parent[at];
    }
    return at;
  };
  const join = (i: number, j: number): void => {
    const a = root(i);
    const b = root(j);
    if (a === b) {
      return;
    }
    const [g, h] = [groups[a], groups[b]];
    parent[b] = a;
    groups[a] = {c0: Math.min(g.c0, h.c0), c1: Math.max(g.c1, h.c1), r0: Math.min(g.r0, h.r0), r1: Math.max(g.r1, h.r1)};
  };
  type Run = {from: number; to: number; id: number};
  let above: Run[] = [];
  for (let r = 0; r < rows; r++) {
    const row = cells.subarray(r * cols, (r + 1) * cols);
    const runs: Run[] = [];
    let k = 0;
    for (let from = row.indexOf(0); from >= 0; ) {
      const wall = row.indexOf(1, from);
      const to = wall < 0 ? cols - 1 : wall - 1;
      const id = parent.length;
      parent.push(id);
      groups.push({c0: from, c1: to, r0: r, r1: r});
      runs.push({from, to, id});
      while (k < above.length && above[k].to < from) {
        k++;
      }
      // The last run above that touches this one may touch the next one too, so `k` stays on it.
      for (let m = k; m < above.length && above[m].from <= to; m++) {
        join(above[m].id, id);
      }
      from = wall < 0 ? -1 : row.indexOf(0, wall);
    }
    above = runs;
  }
  const closed = groups.filter((g, i) => {
    const wholePage = g.c0 === 0 && g.r0 === 0 && g.c1 === cols - 1 && g.r1 === rows - 1;
    return parent[i] === i && !wholePage && (g.c1 - g.c0 + 1) * cell >= MIN_PANEL_PX && (g.r1 - g.r0 + 1) * cell >= MIN_PANEL_PX;
  });
  const isNew = closed.length === 0;
  newPages.set(walls, isNew);
  closedSpaces.set(walls, closed);
  return isNew;
}

/** Tells `isNewPage` the answer for walls whose panels are known another way, such as walls answered one cell at a time. */
export function knowNewPage(walls: CellGrid, isNew: boolean): void {
  newPages.set(walls, isNew);
}

/** Walls whose answer `carryNewPage` works out from other walls when it is asked for. */
const carryLater = new WeakMap<CellGrid, {from: CellGrid; changed: CellBox[]}>();

/** The boxes of the spaces that made a page not new (`isNewPage`): closed, and big enough to be a panel. */
const closedSpaces = new WeakMap<CellGrid, RunGroup[]>();

/**
 * Tells `isNewPage` about walls that differ from other walls only inside some boxes of cells. A closed space of the old
 * walls whose box, one cell wider all round, meets none of those boxes is the same space in the new walls: none of its
 * cells and none of the walls round it changed. So when one such space is left, the new walls are no new page either.
 */
export function carryNewPage(from: CellGrid, to: CellGrid, changed: CellBox[]): void {
  if (newPages.has(to)) {
    return;
  }
  if (!newPages.has(from)) {
    // Asked only when the new walls are asked about: the old walls may never be.
    carryLater.set(to, {from, changed});
    return;
  }
  const closed = closedSpaces.get(from);
  if (newPages.get(from) !== false || !closed) {
    return;
  }
  const kept = closed.filter(g => !changed.some(b => b.c0 <= g.c1 + 1 && g.c0 - 1 <= b.c1 && b.r0 <= g.r1 + 1 && g.r0 - 1 <= b.r1));
  if (kept.length > 0) {
    newPages.set(to, false);
    closedSpaces.set(to, kept);
  }
}

/**
 * The page inside the four margins when a tap there would select it as the empty-page panel (`emptyPagePanel`): the page is
 * new (`isNewPage`), whatever stray lines lie inside the margins. Null on a page with a closed panel, a planned one too, or
 * when the margins leave no room. The main page draws it as a dashed rectangle (TASK-0027) and opens with it selected.
 */
export function emptyPageArea(walls: CellGrid, page: Size, margin: Margins): Rect | null {
  const rect = insideMargin(page, margin);
  return rect && isNewPage(walls) ? rect : null;
}

/** Why a tap found no panel: off the page, no empty cell near it, or a space that reaches all four page edges. */
export type NoPanel = {kind: 'none'; reason: 'off-page' | 'no-empty' | 'whole-page'};

/**
 * Where a tap's panel is looked up: the kept outlines of a plan (shapes.ts), which give the same answer as the panel
 * finder on the walls. Left out, the finder is asked.
 */
export type PanelFinder = (p: Point) => PanelFind;

/**
 * The panel at a page point: the panel the finder sees (`findPanel` in panels.ts), or the empty-page panel on a new page.
 * Pass the walls with the planned lines (`wallsWithPlan`), so planned panels are found too. On a new page a point inside the
 * margins always answers the empty-page panel, also on a stray line or inside a tiny loop, and no search is needed: there
 * is no other panel to find.
 */
export function panelAtPoint(walls: CellGrid, page: Size, margin: Margins, p: Point, finder: PanelFinder | null = null): SelectedPanel | NoPanel {
  if (isNewPage(walls)) {
    return emptyPagePanel(walls, page, margin, p) ?? {kind: 'none', reason: cellOf(walls, p) ? 'whole-page' : 'off-page'};
  }
  const found = finder ? finder(p) : findPanel(walls, p);
  return found.kind === 'panel' ? {point: p, region: found.region, bounds: found.bounds, rects: found.rects, emptyPage: false} : found;
}

/**
 * A tap on the picture. A tap in a selected panel unselects it; a tap in another panel selects it too. A tap in no panel
 * changes nothing, and `outcome` says why. The selection is kept as the page points of the taps.
 */
export function toggleSelection(
  walls: CellGrid,
  page: Size,
  margin: Margins,
  points: Point[],
  p: Point,
  finder: PanelFinder | null = null,
): {points: Point[]; outcome: 'added' | 'removed' | NoPanel['reason']} {
  const found = panelAtPoint(walls, page, margin, p, finder);
  if ('kind' in found) {
    return {points, outcome: found.reason};
  }
  if (points.some(q => cellIn(found.region, q))) {
    return {points: points.filter(q => !cellIn(found.region, q)), outcome: 'removed'};
  }
  return {points: [...points, p], outcome: 'added'};
}

/**
 * The selected panels, looked up again from the walls, in the order they were selected. Two points in one panel count
 * once. A point in no panel now is listed in `dropped` by its index, and the screen leaves it out of the selection.
 */
export function resolveSelection(walls: CellGrid, page: Size, margin: Margins, points: Point[], finder: PanelFinder | null = null): {panels: SelectedPanel[]; dropped: number[]} {
  const panels: SelectedPanel[] = [];
  const dropped: number[] = [];
  points.forEach((p, i) => {
    const found = panelAtPoint(walls, page, margin, p, finder);
    if ('kind' in found) {
      dropped.push(i);
      return;
    }
    if (!panels.some(q => cellIn(q.region, p) || cellIn(found.region, q.point))) {
      panels.push(found);
    }
  });
  return {panels, dropped};
}

/** A panel picked with the shared picker as a selected panel, for callers that hold a `PickedPanel`. */
export function fromPicked(picked: PickedPanel): SelectedPanel | null {
  return picked.region ? {point: picked.point, region: picked.region, bounds: picked.bounds, rects: picked.rects, emptyPage: false} : null;
}

/**
 * The panel each planned clear works on, oldest clear first: the panel at the clear's point on the walls with the changes
 * planned before it. So a clear planned after a split works on the new, smaller panel. Null for a clear whose point lies
 * in no panel. The main page counts a clear in this panel, and Draw counts it again in the same panel.
 */
export function clearPanels(walls: CellGrid, page: Size, margin: Margins, changes: PlannedChange[], pageLines: PageLines | null = null): (SelectedPanel | null)[] {
  const out: (SelectedPanel | null)[] = [];
  changes.forEach((c, i) => {
    if (c.kind === 'clear') {
      const found = panelAtPoint(wallsWithPlan(walls, changes.slice(0, i), pageLines), page, margin, c.point);
      out.push('kind' in found ? null : found);
    }
  });
  return out;
}

/**
 * Where the main page shows the number to clear: one label per panel that has clears planned, with the items of all its
 * clears added up. The label sits in the middle of the panel, or at the point of its first clear when the middle lies
 * outside the panel (an L shape). A clear whose point lies in no panel gets no label.
 */
export function clearLabels(walls: CellGrid, page: Size, margin: Margins, changes: PlannedChange[], pageLines: PageLines | null = null): {at: Point; count: number}[] {
  const panels = clearPanels(walls, page, margin, changes, pageLines);
  const clears = plannedClears(changes);
  const out: {at: Point; count: number; panel: SelectedPanel}[] = [];
  panels.forEach((panel, i) => {
    if (!panel) {
      return;
    }
    const same = out.find(o => cellIn(o.panel.region, clears[i].point));
    if (same) {
      same.count += clears[i].count;
      return;
    }
    const b = panel.bounds;
    const middle = {x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2};
    out.push({at: cellIn(panel.region, middle) ? middle : clears[i].point, count: clears[i].count, panel});
  });
  return out.map(({at, count}) => ({at, count}));
}

// ---- A panel's border -----------------------------------------------------------------------------------------------

/** How many cells of a panel's bounds may be missing from its region and the panel still count as a rectangle. */
export const RECTANGLE_GIVE_CELLS = 8;
/** The share of a panel's bounds that may be missing from its region and the panel still count as a rectangle. */
export const RECTANGLE_GIVE_SHARE = 0.02;

/** At most this many lines of cells are trimmed from each side of a panel's bounds by `coreBounds`. */
export const FRINGE_CELLS = 2;

/**
 * A panel's bounds without a thin fringe. Where a white mark ends next to a border it keeps, the finder's 4 px cells can
 * leave a few loose cells of the border cleared, and the panel's region takes them in. Up to FRINGE_CELLS lines of cells
 * on each side are trimmed while each holds less than half as many of the region's cells as the fullest line.
 */
export function coreBounds(panel: SelectedPanel): Rect {
  const given = coresGiven.get(panel);
  if (given) {
    return given;
  }
  const {region, bounds} = panel;
  const known = coreKept.get(region)?.find(k => k.bounds === bounds || sameBounds(k.bounds, bounds));
  if (known) {
    return known.core;
  }
  const core = measureCore(region, bounds);
  coreKept.set(region, [...(coreKept.get(region) ?? []), {bounds, core}]);
  return core;
}

/**
 * The core bounds of panels whose cells are known to fill their bounds with no fringe, as a kept panel outline knows them
 * (src/cutOutlines.ts, TASK-0081). For such cells `measureCore` gives the bounds themselves, so the region is not read.
 */
const coresGiven = new WeakMap<SelectedPanel, Rect>();

/** Notes that this panel's cells fill its bounds, a rectangle of whole cells, with no fringe: `coreBounds` is the bounds. */
export function keepCore(panel: SelectedPanel, core: Rect): void {
  coresGiven.set(panel, core);
}

/** The answers of `coreBounds` so far, for each region: it reads nothing but the region's cells within the bounds. */
const coreKept = new WeakMap<CellGrid, {bounds: Rect; core: Rect}[]>();
const sameBounds = (a: Rect, b: Rect) => a.left === b.left && a.top === b.top && a.right === b.right && a.bottom === b.bottom;

/** The number of the region's cells in each column from c0 to c1, on the rows from r0 to r1. */
function columnCounts(rr: RegionRuns, c0: number, c1: number, r0: number, r1: number): Int32Array {
  const step = new Int32Array(c1 - c0 + 2);
  for (let r = r0; r <= r1; r++) {
    eachRun(rr, r, c0, c1, (a, b) => {
      step[a - c0]++;
      step[b - c0 + 1]--;
    });
  }
  const out = new Int32Array(Math.max(0, c1 - c0 + 1));
  for (let i = 0, n = 0; i < out.length; i++) {
    n += step[i];
    out[i] = n;
  }
  return out;
}

/** `coreBounds` worked out. */
function measureCore(region: CellGrid, bounds: Rect): Rect {
  const {cols, cell} = region;
  let c0 = Math.round(bounds.left / cell);
  let c1 = Math.round(bounds.right / cell) - 1;
  let r0 = Math.round(bounds.top / cell);
  let r1 = Math.round(bounds.bottom / cell) - 1;
  // Inside the page the region is counted from its runs (TASK-0085); the columns once, when the rows are trimmed.
  const rr = c0 >= 0 && r0 >= 0 && c1 < cols && r1 < region.rows ? runsOf(region) : null;
  let columns: Int32Array | null = null;
  const rowCount = (r: number) => (rr ? countOnRow(rr, r, c0, c1) : region.cells.subarray(r * cols + c0, r * cols + c1 + 1).reduce((s, v) => s + v, 0));
  const colCount = (c: number) => {
    if (rr) {
      columns ??= columnCounts(rr, c0, c1, r0, r1);
      return c >= c0 && c <= c1 ? columns[c - c0] : 0;
    }
    let n = 0;
    for (let r = r0; r <= r1; r++) {
      n += region.cells[r * cols + c];
    }
    return n;
  };
  let maxRow = 0;
  for (let r = r0; r <= r1; r++) {
    maxRow = Math.max(maxRow, rowCount(r));
  }
  for (let k = 0; k < FRINGE_CELLS && r1 > r0 && rowCount(r0) * 2 < maxRow; k++) {
    r0++;
  }
  for (let k = 0; k < FRINGE_CELLS && r1 > r0 && rowCount(r1) * 2 < maxRow; k++) {
    r1--;
  }
  let maxCol = 0;
  for (let c = c0; c <= c1; c++) {
    maxCol = Math.max(maxCol, colCount(c));
  }
  for (let k = 0; k < FRINGE_CELLS && c1 > c0 && colCount(c0) * 2 < maxCol; k++) {
    c0++;
  }
  for (let k = 0; k < FRINGE_CELLS && c1 > c0 && colCount(c1) * 2 < maxCol; k++) {
    c1--;
  }
  return {left: c0 * cell, top: r0 * cell, right: (c1 + 1) * cell, bottom: (r1 + 1) * cell};
}

/**
 * True when the panel is a rectangle: its region fills its bounds (without a thin fringe, see `coreBounds`), give or take
 * a few cells for rounded corners or a stroke that touches the border. An L shape left by a merge is not a rectangle.
 */
export function isRectangle(panel: SelectedPanel): boolean {
  const {region} = panel;
  const bounds = panel.emptyPage ? panel.bounds : coreBounds(panel);
  const {cols, cell} = region;
  const c0 = Math.round(bounds.left / cell);
  const c1 = Math.round(bounds.right / cell);
  const r0 = Math.round(bounds.top / cell);
  const r1 = Math.round(bounds.bottom / cell);
  const rr = c0 >= 0 && r0 >= 0 && c1 <= cols && r1 <= region.rows ? runsOf(region) : null;
  let filled = 0;
  for (let r = r0; rr && r < r1; r++) {
    filled += countOnRow(rr, r, c0, c1 - 1);
  }
  for (let r = r0; !rr && r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      filled += region.cells[r * cols + c];
    }
  }
  const area = (c1 - c0) * (r1 - r0);
  return area - filled <= Math.max(RECTANGLE_GIVE_CELLS, area * RECTANGLE_GIVE_SHARE);
}

/**
 * One side of a panel's border: the middle line, its thickness, and whether a border was found at all. `exact` is set
 * when every measurement of the side was a template border measured to the pixel (`trueBorder`).
 */
export type FrameSide = BorderCut & {found: boolean; exact?: boolean};
/** A rectangular panel's border: `rect` runs along the middle of the border on each side. */
export type Frame = {rect: Rect; sides: Record<Side, FrameSide>};

/** The point just inside a panel's region at a share (0 to 1) along one side, from where its border is measured. */
export function edgePoint(bounds: Rect, side: Side, share: number, cell: number): Point {
  const x = bounds.left + (bounds.right - bounds.left) * share;
  const y = bounds.top + (bounds.bottom - bounds.top) * share;
  switch (side) {
    case 'top':
      return {x, y: bounds.top + cell / 2};
    case 'bottom':
      return {x, y: bounds.bottom - cell / 2};
    case 'left':
      return {x: bounds.left + cell / 2, y};
    default:
      return {x: bounds.right - cell / 2, y};
  }
}

export const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];

/**
 * Where a rectangular panel's border lies: on each side, the middle line and the thickness, measured on the walls at a
 * quarter, half and three quarters along. A side with no border, such as one at the edge of the page, lies on the
 * panel's edge with no thickness. The empty-page panel has no border at all. With `ink`, the template's ink pixel by
 * pixel, a template border is measured to the pixel (`trueBorder`).
 */
export function panelFrame(walls: CellGrid, panel: SelectedPanel, ink: InkPixels | null = null, userLines: SlantedLine[] = []): Frame {
  return frameOn(walls, panel.emptyPage ? panel.bounds : coreBounds(panel), panel.emptyPage, ink, userLines);
}

/**
 * A side of a panel from what was measured at its places along it: the middle one of their centres, the widest, and to the
 * pixel only when every one is. A place where the template has no ink says nothing about a border that the other places
 * found in the ink, and is left out: a merge closes the old gap with a planned line, and the walls' cells there made the
 * whole side up to two cells wider than the border, so a new line ran past the corner (TASK-0196).
 */
function sideOf(measured: MeasuredBorder[]): FrameSide {
  const cuts = measured.some(c => c.exact) ? measured.filter(c => !c.bare) : measured;
  const centres = cuts.map(c => c.centre).sort((x, y) => x - y);
  return {centre: centres[Math.floor(centres.length / 2)], thickness: Math.max(...cuts.map(c => c.thickness)), found: true, exact: cuts.every(c => c.exact)};
}

/** `panelFrame` measured from these bounds of the panel's cells (its `coreBounds`), with no border at all for the empty page. */
export function frameOn(walls: CellGrid, b: Rect, emptyPage: boolean, ink: InkPixels | null = null, userLines: SlantedLine[] = []): Frame {
  const edge: Record<Side, number> = {top: b.top, right: b.right, bottom: b.bottom, left: b.left};
  const sides = {} as Record<Side, FrameSide>;
  for (const side of SIDES) {
    const cuts = emptyPage
      ? []
      : [0.25, 0.5, 0.75].map(s => measureBorder(walls, edgePoint(b, side, s, walls.cell), side, ink, userLines)).filter((x): x is MeasuredBorder => x !== null);
    if (cuts.length === 0) {
      sides[side] = {centre: edge[side], thickness: 0, found: false};
      continue;
    }
    sides[side] = sideOf(cuts);
  }
  const rect = {left: sides.left.centre, top: sides.top.centre, right: sides.right.centre, bottom: sides.bottom.centre};
  return {rect, sides};
}

// ---- This plugin's own sides ----------------------------------------------------------------------------------------

/**
 * How far a line of this plugin may lie from a panel's side, and its ends from the side's corners, and still count as that
 * side. Also how close two level or upright lines must lie to be joined into one line.
 */
export const OWN_SIDE_REACH_PX = 12;

/** A level or upright line: `level` when it runs left to right, the coordinate across it, and its span along it. */
export type Span = {level: boolean; across: number; from: number; to: number};

/** A level or upright line as a span; null for a slanted line. */
export function spanOf(l: {a: Point; b: Point}): Span | null {
  if (Math.abs(l.a.y - l.b.y) <= 1) {
    return {level: true, across: (l.a.y + l.b.y) / 2, from: Math.min(l.a.x, l.b.x), to: Math.max(l.a.x, l.b.x)};
  }
  if (Math.abs(l.a.x - l.b.x) <= 1) {
    return {level: false, across: (l.a.x + l.b.x) / 2, from: Math.min(l.a.y, l.b.y), to: Math.max(l.a.y, l.b.y)};
  }
  return null;
}

/**
 * The sides of a rectangular panel that are this plugin's own. On such a side, one of this plugin's black lines (never a
 * white mark) lies along the side's middle line and ends at the panel's two corners, give or take OWN_SIDE_REACH_PX, so it
 * borders no other panel. A side with no border found, such as the edge of the page, is never own. When two lines fit one
 * side, the one nearer the inner edge of the border is taken. Across a narrow gap the walls can join a panel's line and
 * its neighbour's line into one border, whose middle lies in the gap; the panel's own line is then the one on its side.
 */
export function ownSides(frame: Frame, lines: OwnLine[]): Partial<Record<Side, OwnLine>> {
  const r = frame.rect;
  const out: Partial<Record<Side, OwnLine>> = {};
  for (const side of SIDES) {
    if (!frame.sides[side].found) {
      continue;
    }
    const level = isLevel(side);
    const [lo, hi] = level ? [r.left, r.right] : [r.top, r.bottom];
    // The inner edge of the border: the side of it that faces into the panel.
    const inward = side === 'right' || side === 'bottom' ? -1 : 1;
    const inner = r[side] + (inward * frame.sides[side].thickness) / 2;
    let best: {line: OwnLine; d: number} | null = null;
    for (const line of lines) {
      const s = spanOf(line);
      if (!s || s.level !== level) {
        continue;
      }
      const d = Math.abs(s.across - inner);
      if (Math.abs(s.across - r[side]) <= OWN_SIDE_REACH_PX && Math.abs(s.from - lo) <= OWN_SIDE_REACH_PX && Math.abs(s.to - hi) <= OWN_SIDE_REACH_PX && (!best || d < best.d)) {
        best = {line, d};
      }
    }
    if (best) {
      out[side] = best.line;
    }
  }
  return out;
}

/**
 * The own sides of a selected panel (`ownSides`), less any side where a border is still found at the line's place once the
 * line is gone: a template border or a line of the user's under it. Such a side keeps its white marks.
 */
export function ownSidesOfPanel(walls: CellGrid, panel: SelectedPanel, frame: Frame, ctx: PlanContext): Partial<Record<Side, OwnLine>> {
  const own = ownSides(frame, ownLinesNow(ctx.changes, ctx.page));
  const sides = Object.keys(own) as Side[];
  if (sides.length === 0) {
    return own;
  }
  const after = wallsWithPlan(ctx.walls, [...ctx.changes, removal(sides.map(s => own[s] as OwnLine))], ctx.page);
  const core = coreBounds(panel);
  for (const side of sides) {
    // A border still found where the line lies. A neighbour's line across a narrow gap, which the walls may have joined
    // with this line into one border, lies a gap away and does not count.
    const at = spanOf(own[side] as OwnLine)?.across ?? frame.sides[side].centre;
    const still = [0.25, 0.5, 0.75].some(share => {
      const cut = borderAt(after, edgePoint(core, side, share, walls.cell), side);
      return cut !== null && Math.abs(cut.centre - at) <= 2 * walls.cell;
    });
    if (still) {
      delete own[side];
    }
  }
  return own;
}

/** The frame with each own side moved onto its line, so the new lines lie exactly where the old ones were. */
export function onOwnLines(frame: Frame, own: Partial<Record<Side, OwnLine>>): Frame {
  const rect = {...frame.rect};
  const sides = {...frame.sides};
  for (const side of SIDES) {
    const s = own[side] ? spanOf(own[side] as OwnLine) : null;
    if (s) {
      rect[side] = s.across;
      sides[side] = {...sides[side], centre: s.across};
    }
  }
  return {rect, sides};
}

// ---- Split ----------------------------------------------------------------------------------------------------------

/**
 * The two ends of a cut. `from` is where its middle line meets the panel's first side (the top for side by side, the
 * left for one above the other), and `to` where it meets the opposite side, each as a share (0 to 1) along that side. Equal
 * shares make a straight cut; different shares slant it. `exact` marks a cut that is part of a line across several panels
 * (`planPageLine`): its ends stay on that line, so a small slant is not made straight and nothing is rounded to this
 * panel's own corner.
 */
export type CutEnds = {from: number; to: number; exact?: true};

/**
 * One cut of a panel at a place of its own: its two ends (`CutEnds`) and its own direction. Side by side: the cut runs from the top to the bottom,
 * so the new panels lie side by side. One above the other: from the left to the right (TASK-0036).
 */
export type Cut = CutEnds & {direction: SplitDirection};

/**
 * A way to split. Grid: equal panels, `across` by `down`. Layout: one of the layouts of
 * layouts.ts, fitted inside the panel. Placed cuts (the value 'tap'), which `planPageLine` makes of a line: one or more cuts, each running from side to side of the
 * panel in its own direction (`Cut`), kept as shares so they fall at the same place in every selected panel, relative to
 * its size.
 */
export type SplitWay = {kind: 'grid'; across: number; down: number} | {kind: 'layout'; layout: LayoutId} | {kind: 'tap'; cuts: Cut[]};
/** The ways that place their own cuts evenly: Grid and Layout, the two tools that split. */
export type EvenWay = Exclude<SplitWay, {kind: 'tap'}>;

/**
 * The main page's choices for new lines: the two gaps of the Gaps row (side by side, and one above the other), the
 * Border width row's width in the SDK's pen units, and the Border colour row's pen colour (black when left out).
 * `matchTemplate` is the Border width choice "Same as template": a split's new lines then take the width of the panel's
 * template border (`templateWidths`), and `units` is the width they fall back to (TASK-0031).
 */
export type LineOptions = {gaps: Gaps; units: number; penColor?: number; matchTemplate?: boolean};

/**
 * The widths of a split's new lines, in pen units: `upright` for the lines that run up and down, `level` for those that
 * run left to right. `fallbackPx` is set when no side of the panel is a template border measured to the pixel, and gives
 * the width in pixels the lines took instead.
 */
export type SplitWidths = {upright: number; level: number; fallbackPx: number | null};

/**
 * The widths of a split's new lines with the Border width choice "Same as template" (TASK-0031). An upright line takes
 * the width of the panel's left and right template borders, a level line that of its top and bottom borders, the thinner
 * of the two where they differ. Only a border measured to the pixel counts (`exact`): one measured on the 4 px cells can
 * be up to 4 px too wide. When neither border of one direction is measured to the pixel, the lines of that direction take
 * the other direction's width. When no side is, the lines take the width of this plugin's own lines along the panel's
 * sides, the thinner one, or else `fallbackUnits`. A width under 4 px, such as that of this plugin's 3 px lines drawn
 * with Border width 0.2 before TASK-0045, gives 4 px lines.
 */
export function templateWidths(frame: Frame, own: Partial<Record<Side, OwnLine>>, fallbackUnits: number): SplitWidths {
  const exactPx = (sides: Side[]) => {
    const px = sides.filter(s => frame.sides[s].found && frame.sides[s].exact).map(s => Math.round(frame.sides[s].thickness));
    return px.length > 0 ? Math.max(THINNEST_BORDER_PX, Math.min(...px)) : null;
  };
  const upright = exactPx(['left', 'right']);
  const level = exactPx(['top', 'bottom']);
  if (upright !== null || level !== null) {
    return {upright: penUnits(upright ?? (level as number)), level: penUnits(level ?? (upright as number)), fallbackPx: null};
  }
  const ownPx = Object.values(own).map(l => Math.round(l.widthPx));
  const px = Math.max(THINNEST_BORDER_PX, ownPx.length > 0 ? Math.min(...ownPx) : Math.round(fallbackUnits / PEN_UNITS_PER_PX));
  return {upright: penUnits(px), level: penUnits(px), fallbackPx: px};
}

/** The pen colour of new black lines: the Border colour row's, or black. */
const colourOf = (options: LineOptions): number => options.penColor ?? BORDER_PEN_COLOR;

/** A gap must be at least this many pixels wider than the Border width, so white shows between the two lines. */
export const GAP_BORDER_ROOM_PX = 4;

/**
 * The gaps a way to split uses: the side-by-side gap when it makes panels side by side (more than one column), the
 * one-above-the-other gap when it makes panels one above the other (more than one row). Placed cuts use the gap of
 * each direction they run, so both gaps when they run both ways.
 */
export function gapsUsed(way: SplitWay): (keyof Gaps)[] {
  let cols = 1;
  let rows = 1;
  if (way.kind === 'tap') {
    return cutDirections(way.cuts);
  }
  if (way.kind === 'grid') {
    cols = way.across;
    rows = way.down;
  } else {
    const layout = layoutById(way.layout);
    cols = layout.cols;
    rows = layout.rows;
  }
  return [...(cols > 1 ? ['sideBySide' as const] : []), ...(rows > 1 ? ['stacked' as const] : [])];
}

/** True when a gap the way uses is narrower than the Border width plus GAP_BORDER_ROOM_PX: the two lines would touch. */
export function gapTooNarrow(way: SplitWay, options: LineOptions, widths: SplitWidths | null = null): boolean {
  // The side-by-side gap lies between upright lines, the one-above-the-other gap between level lines.
  const width = (k: keyof Gaps) => (widths ? (k === 'sideBySide' ? widths.upright : widths.level) : options.units) / PEN_UNITS_PER_PX;
  // A gap of 0 is no gap: one line that both panels share (`planSlantBorder`).
  return gapsUsed(way).some(k => options.gaps[k] !== 0 && options.gaps[k] < width(k) + GAP_BORDER_ROOM_PX);
}

/** A new panel is at least this many pixels wide and high. */
export const MIN_PANEL_PX = 24;

/**
 * The new panels of a rectangle split one way, as rectangles along the middle of their borders, in reading order. The
 * outer edges stay where the rectangle's are. Panels side by side are the side-by-side gap apart, and panels one above the
 * other the one-above-the-other gap (one number is both). Placed cuts: each cut's gap is that of its own direction. The
 * side-by-side cuts make columns and the other cuts make rows, so cuts both ways make a grid of pieces, as Grid does
 * (TASK-0036). Null when a new panel would be smaller than MIN_PANEL_PX. Placed cuts give rectangles only when every cut is
 * straight (`cutsOnPage`); a slanted cut gives null, and its lines come from `cutLines` instead.
 */
export function newPanels(rect: Rect, way: SplitWay, gaps: number | Gaps): Rect[] | null {
  let out: Rect[] | null;
  switch (way.kind) {
    case 'grid':
      out = gridPanels(rect, way.across, way.down, gaps);
      break;
    case 'layout':
      out = fitLayout(rect, gaps, way.layout);
      break;
    default: {
      if (way.cuts.length === 0) {
        return null;
      }
      /** The stretches between the cuts of one direction, along the border: one stretch when it has no cut. */
      const stretchesOf = (direction: SplitDirection): [number, number][] | null => {
        const gap = gapsOf(gaps)[direction];
        const px = cutsOnPage(rect, direction, cutsOf(way.cuts, direction));
        if (px.some(c => c.from !== c.to)) {
          return null;
        }
        // Each cut's gap is centred on the cut: the panel before it ends half a gap before it.
        const ax = cutAxes(direction);
        const spans: [number, number][] = [];
        let prev = rect[ax.low];
        for (const c of [...px].sort((x, y) => x.from - y.from)) {
          const edge = cutEdge(rect[ax.low], c.from, gap, c.exact);
          spans.push([prev, edge]);
          prev = edge + gap;
        }
        spans.push([prev, rect[ax.high]]);
        return spans;
      };
      const cols = stretchesOf('sideBySide');
      const rows = stretchesOf('stacked');
      if (!cols || !rows) {
        return null;
      }
      out = rows.flatMap(([top, bottom]) => cols.map(([left, right]) => ({left, top, right, bottom})));
    }
  }
  if (!out || out.some(r => r.right - r.left < MIN_PANEL_PX || r.bottom - r.top < MIN_PANEL_PX)) {
    return null;
  }
  return out;
}

/** Whether the gap with its middle at `along` leaves the old border of a side whole. */
type ClosedAt = (side: Side, along: number) => boolean;

/** The ends of a rectangle's side, in the order of `panelLines` in layouts.ts. */
function sideEnds(r: Rect, side: Side): [Point, Point] {
  switch (side) {
    case 'top':
      return [{x: r.left, y: r.top}, {x: r.right, y: r.top}];
    case 'right':
      return [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}];
    case 'bottom':
      return [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}];
    default:
      return [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}];
  }
}

const coord = (r: Rect, side: Side) => r[side];
const isLevel = (side: Side) => side === 'top' || side === 'bottom';

/**
 * The pixels, first and last, of the line of this plugin that is a side's border at the place `along` it, when the side is
 * known only as its cells: a line that stays because it runs on past the panel. `stay` holds this plugin's level and upright
 * lines that stay. Across a narrow gap the cells join two lines into one border; the one nearer the panel is the side's.
 * Null when there is no such line.
 */
function metLine(border: BorderCut, side: Side, along: number, stay: OwnLine[]): [number, number] | null {
  const level = isLevel(side);
  const inner = border.centre - (OUTWARD[side] * border.thickness) / 2;
  let best: {px: [number, number]; d: number} | null = null;
  for (const l of stay) {
    const s = spanOf(l);
    if (s && s.level === level && Math.abs(s.across - border.centre) <= Math.max(OWN_SIDE_REACH_PX, border.thickness) / 2 && s.from <= along + OWN_SIDE_REACH_PX / 2 && s.to >= along - OWN_SIDE_REACH_PX / 2) {
      const d = Math.abs(s.across - inner);
      if (!best || d < best.d) {
        best = {px: linePixels(s.across, l.widthPx), d};
      }
    }
  }
  return best ? best.px : null;
}

/**
 * How far past the middle line of a border that stays a new line `widthPx` wide ends, so its round end reaches the border's
 * outer pixel: read to the pixel, or from this plugin's line there (`metLine`), or else the outer edge of its cells. Below 0
 * it ends before that middle.
 */
function pastBorder(f: FrameSide, side: Side, along: number, widthPx: number, stay: OwnLine[]): number {
  const dir = OUTWARD[side];
  const px = f.exact ? null : metLine(f, side, along, stay);
  if (!f.exact && !px) {
    return (f.thickness - widthPx) / 2;
  }
  return dir * (endAtPixel(px ? px[dir < 0 ? 0 : 1] : outerPixel(f, dir), widthPx, dir) - f.centre);
}

/**
 * The lines that split one rectangular panel. Each new panel gets a black line on every side that does not lie on the old
 * border. The round end of such a line reaches to the outer pixel of the border it meets, the old one or another new line,
 * and not past it (`endAtPixel`, TASK-0100). Where a gap between new panels meets the old border, a white mark covers the
 * border across the gap: each new panel is a closed box, and the gap opens into the space outside. On the empty-page panel
 * there is no old border: every new panel gets all four sides.
 *
 * An own side (`own`, a line of this plugin that Draw takes away) is treated as no border: the new panels get their whole
 * side along it, and it gets no white mark. `closedAt` tells which gaps leave the old border whole: they get no white mark
 * (`closedGaps`). `along` is the middle of the gap along that side. `stay` holds this plugin's level and upright lines that
 * stay (`metLine`).
 */
export function splitLines(
  walls: CellGrid,
  panel: SelectedPanel,
  frame: Frame,
  parts: Rect[],
  units: number | {upright: number; level: number},
  own: Partial<Record<Side, OwnLine>> = {},
  ink: InkPixels | null = null,
  penColor: number = BORDER_PEN_COLOR,
  closedAt: ClosedAt = () => false,
  stay: OwnLine[] = [],
): PlannedLine[] {
  /** The width of a new line that runs left to right (`level`) or up and down, in pen units and in pixels. */
  const unitsOf = (level: boolean) => (typeof units === 'number' ? units : level ? units.level : units.upright);
  const wOf = (level: boolean) => unitsOf(level) / PEN_UNITS_PER_PX;
  const R = frame.rect;
  const lines: PlannedLine[] = [];
  const seen = new Set<string>();
  const add = (l: PlannedLine) => {
    const key = [l.a.x, l.a.y, l.b.x, l.b.y, l.white].join(',');
    const back = [l.b.x, l.b.y, l.a.x, l.a.y, l.white].join(',');
    if (!seen.has(key) && !seen.has(back)) {
      seen.add(key);
      lines.push(l);
    }
  };
  for (const q of parts) {
    for (const side of SIDES) {
      const onOld = coord(q, side) === coord(R, side);
      if (onOld && !panel.emptyPage && !own[side]) {
        continue;
      }
      const [a, b] = sideEnds(q, side);
      const w = wOf(isLevel(side));
      const lineUnits = unitsOf(isLevel(side));
      /** Where the line ends on the side across it at `p`: a border that stays, or another line of this split. */
      const reach = (p: Point, towards: Point): Point => {
        const across = !isLevel(side);
        const at = across ? p.y : p.x;
        const dir = Math.sign(at - (across ? towards.y : towards.x));
        const s = SIDES.find(o => isLevel(o) === across && at === coord(R, o) && !panel.emptyPage && !own[o]);
        const f = s ? frame.sides[s] : null;
        let end = at;
        if (!f) {
          end = endOnLine(at, wOf(across), w, dir);
        } else if (f.found) {
          end = f.centre + dir * pastBorder(f, s as Side, across ? p.x : p.y, w, stay);
        }
        return across ? {x: p.x, y: end} : {x: end, y: p.y};
      };
      add(blackLine(reach(a, b), reach(b, a), w, lineUnits, penColor));
    }
  }
  if (panel.emptyPage) {
    return lines;
  }
  // White marks where a gap meets the old border.
  for (const side of SIDES) {
    if (!frame.sides[side].found || own[side]) {
      continue;
    }
    const level = isLevel(side);
    // The new lines that meet this border run across it.
    const w = wOf(!level);
    const spans = parts
      .filter(q => coord(q, side) === coord(R, side))
      .map(q => (level ? [q.left, q.right] : [q.top, q.bottom]))
      .sort((x, y) => x[0] - y[0]);
    for (let i = 1; i < spans.length; i++) {
      const from = spans[i - 1][1] + w / 2;
      const to = spans[i][0] - w / 2;
      if (to <= from) {
        continue;
      }
      const mid = (spans[i - 1][1] + spans[i][0]) / 2;
      if (closedAt(side, mid)) {
        continue;
      }
      const measureAt = level ? {x: mid, y: 0} : {x: 0, y: mid};
      const inside = edgePoint(coreBounds(panel), side, 0, walls.cell);
      const cut = measureBorder(walls, level ? {x: measureAt.x, y: inside.y} : {x: inside.x, y: measureAt.y}, side, ink);
      const border = {centre: cut ? cut.centre : frame.sides[side].centre, thickness: cut ? cut.thickness : frame.sides[side].thickness};
      // The new black lines on each side of the gap, which are drawn after the mark: the mark's ends stop at them.
      const lineAt = (along: number) =>
        lines.find(l => {
          const s = !l.white ? spanOf(l) : null;
          return s !== null && s.level !== level && s.across === Math.round(along) && s.from <= border.centre + w && s.to >= border.centre - w;
        });
      const before = lineAt(spans[i - 1][1]);
      const after = lineAt(spans[i][0]);
      const mark = before && after ? markAlong(level, border, [endAtLine(before, level, -1, border), endAtLine(after, level, 1, border)]) : null;
      add(mark ?? markBetween(level, from, to, border));
    }
  }
  return lines;
}

// ---- Placed cuts, each of which may slant ---------------------------------------------------------------------------

/** A cut whose two ends lie less than this many page pixels apart along the border is drawn straight. */
export const SNAP_STRAIGHT_PX = 8;
/** Room for rounding in shares: an end 8 px away, given as a share, may come back as 7.999… px. */
const SNAP_EPSILON = 1e-6;

/**
 * The sides a cut runs between and the sides beside them, for a direction. Side by side: a cut runs from the top to the
 * bottom, and a position along the border is an x. One above the other: from the left to the right, along a y.
 */
type CutAxes = {start: Side; end: Side; low: Side; high: Side; at: (along: number, across: number) => Point; along: (p: Point) => number; across: (p: Point) => number};

function cutAxes(direction: SplitDirection): CutAxes {
  return direction === 'sideBySide'
    ? {start: 'top', end: 'bottom', low: 'left', high: 'right', at: (along, across) => ({x: along, y: across}), along: p => p.x, across: p => p.y}
    : {start: 'left', end: 'right', low: 'top', high: 'bottom', at: (along, across) => ({x: across, y: along}), along: p => p.y, across: p => p.x};
}

/**
 * Where the panel before a cut ends, along the border: half a gap before the cut's middle line, in whole pixels from `low`.
 * An `exact` cut is not rounded here, since panels with different corners would round one line to different pixels.
 */
function cutEdge(low: number, middle: number, gap: number, exact: boolean = false): number {
  return exact ? middle - gap / 2 : low + Math.round(middle - low - gap / 2);
}

/**
 * The cuts in page pixels: where each middle line meets the first side (`from`) and the opposite side (`to`), as a
 * position along those sides. A cut whose ends lie less than SNAP_STRAIGHT_PX apart is made straight, at the middle of
 * its two ends, unless it is `exact`. The order of the cuts is kept.
 */
export function cutsOnPage(rect: Rect, direction: SplitDirection, cuts: CutEnds[]): CutEnds[] {
  const ax = cutAxes(direction);
  const low = rect[ax.low];
  const size = rect[ax.high] - low;
  return cuts.map(c => {
    const from = low + c.from * size;
    const to = low + c.to * size;
    if (c.exact) {
      // A share is a fraction of the panel's size: the rounding keeps a place given in whole pixels whole.
      const tidy = (v: number) => Math.round(v * 1e6) / 1e6;
      return {from: tidy(from), to: tidy(to), exact: true};
    }
    if (Math.abs(from - to) < SNAP_STRAIGHT_PX - SNAP_EPSILON) {
      const middle = (from + to) / 2;
      return {from: middle, to: middle};
    }
    return {from, to};
  });
}

/** The directions these cuts run, side by side first: none, one or both. */
export function cutDirections(cuts: Cut[]): SplitDirection[] {
  return (['sideBySide', 'stacked'] as const).filter(d => cuts.some(c => c.direction === d));
}

/** The cuts of one direction, in their order. */
function cutsOf(cuts: Cut[], direction: SplitDirection): Cut[] {
  return cuts.filter(c => c.direction === direction);
}

/** True when a cut's ends lie SNAP_STRAIGHT_PX or more apart on this panel, so it is drawn slanted. */
export function isSlanted(shape: PanelShape, cut: Cut): boolean {
  const [c] = isQuad(shape) ? quadCutsOnPage(shape, cut.direction, [cut]) : cutsOnPage(shape, cut.direction, [cut]);
  return c.from !== c.to;
}

/**
 * Why these cuts cannot split the panel, or null when they can. 'cross': two cuts of one direction cross or meet. 'close':
 * two cuts leave a panel between them narrower than MIN_PANEL_PX somewhere along the border, so they come closer than
 * MIN_PANEL_PX plus the gap. 'side': a cut leaves a panel at the side narrower than that. 'small': the panel is too small
 * across the cuts. 'slanted': the panel has cuts both ways and one of them is slanted; a slanted cut may not be crossed.
 * Widths are measured along the border, at both ends of each cut; a cut is straight, so it is narrowest at one of them.
 */
export type CutProblem = 'cross' | 'close' | 'side' | 'small' | 'slanted';

/** Why these cuts of one direction cannot split a panel of this rectangle (`CutProblem`), or null when they can. */
export function cutProblem(rect: Rect, direction: SplitDirection, cuts: CutEnds[], gap: number): CutProblem | null {
  const ax = cutAxes(direction);
  const low = rect[ax.low];
  const high = rect[ax.high];
  if (rect[ax.end] - rect[ax.start] < MIN_PANEL_PX) {
    return 'small';
  }
  const px = cutsOnPage(rect, direction, cuts).sort((p, q) => p.from - q.from || p.to - q.to);
  for (let i = 1; i < px.length; i++) {
    if (px[i].from === px[i - 1].from || px[i].to <= px[i - 1].to) {
      return 'cross';
    }
  }
  for (let i = 1; i < px.length; i++) {
    for (const end of ['from', 'to'] as const) {
      if (cutEdge(low, px[i][end], gap, px[i].exact) - (cutEdge(low, px[i - 1][end], gap, px[i - 1].exact) + gap) < MIN_PANEL_PX) {
        return 'close';
      }
    }
  }
  if (px.length > 0) {
    const first = px[0];
    const last = px[px.length - 1];
    for (const end of ['from', 'to'] as const) {
      if (cutEdge(low, first[end], gap, first.exact) - low < MIN_PANEL_PX || high - (cutEdge(low, last[end], gap, last.exact) + gap) < MIN_PANEL_PX) {
        return 'side';
      }
    }
  }
  return null;
}

/**
 * Why these cuts, of one direction or both, cannot split a panel of this rectangle (`CutProblem`), or null when they can.
 * The cuts of each direction keep the rules of one direction (`cutProblem`, with the gap of that direction). Cuts of
 * different directions always cross, and that is allowed, but only when every cut is straight: with cuts both ways, a
 * slanted cut gives 'slanted' (TASK-0036).
 */
export function cutsProblem(shape: PanelShape, cuts: Cut[], gaps: Gaps): CutProblem | null {
  if (isQuad(shape)) {
    return quadCutsProblem(shape, cuts, gaps);
  }
  const rect = shape;
  const directions = cutDirections(cuts);
  if (directions.length === 2 && cuts.some(c => isSlanted(rect, c))) {
    return 'slanted';
  }
  for (const d of directions) {
    const problem = cutProblem(rect, d, cutsOf(cuts, d), gaps[d]);
    if (problem) {
      return problem;
    }
  }
  return null;
}

/**
 * The lines of placed cuts on one rectangular panel, for cuts of one direction that may slant. Each cut is two black lines, the gap of
 * the direction apart measured along the border, both running from the old border on the first side to the one on the opposite side, with
 * their round ends on its outer pixels, as a straight cut's lines do. Where a cut meets an old border, a white mark covers the border between
 * its two lines. The mark runs along the border and stops where the black lines' edges cross the border's middle line.
 *
 * An own side (`own`, a line of this plugin that Draw takes away) gets no white mark; it is drawn again, in pieces that
 * run between the cuts' ends on a side the cuts meet, or whole on a side beside them. On the empty-page panel every side
 * is drawn so. For straight cuts the lines are those of `splitLines` for the same panels.
 *
 * A side in `closed` gets no white mark: its border stays whole, or the panel across it opens it (`planPageLine`).
 */
export function cutLines(
  walls: CellGrid,
  panel: SelectedPanel,
  frame: Frame,
  direction: SplitDirection,
  cuts: CutEnds[],
  options: LineOptions,
  own: Partial<Record<Side, OwnLine>> = {},
  ink: InkPixels | null = null,
  widths: {upright: number; level: number} | null = null,
  closed: Side[] = [],
  stay: OwnLine[] = [],
  userLines: SlantedLine[] = [],
): PlannedLine[] {
  const penColor = colourOf(options);
  const gap = options.gaps[direction];
  // The cuts run up and down when the panels lie side by side. Each line takes the width of its direction (`widths`, with
  // "Same as template"), or the Border width.
  const cutLevel = direction === 'stacked';
  const unitsOf = (level: boolean) => (widths ? (level ? widths.level : widths.upright) : options.units);
  const units = unitsOf(cutLevel);
  const w = units / PEN_UNITS_PER_PX;
  /** The sides the cuts meet run across the cuts. */
  const acrossUnits = unitsOf(!cutLevel);
  const acrossW = acrossUnits / PEN_UNITS_PER_PX;
  const ax = cutAxes(direction);
  const R = frame.rect;
  const low = R[ax.low];
  const high = R[ax.high];
  const s0 = R[ax.start];
  const s1 = R[ax.end];
  const empty = panel.emptyPage;
  /** A side drawn again: an own side, or every side of the empty page. */
  const drawn = (s: Side) => empty || !!own[s];
  /**
   * How far a line that ends on a side goes past that side's middle line, so its round end reaches the outer pixel of the
   * border there, as in `splitLines`: a border that stays, or the side's new line. Below 0 it ends before the middle line.
   */
  const ext = (s: Side, lineW: number, along: number) => {
    const f = frame.sides[s];
    const dir = OUTWARD[s];
    if (drawn(s)) {
      return dir * (endOnLine(R[s], isLevel(s) === cutLevel ? w : acrossW, lineW, dir) - R[s]);
    }
    return f.found ? pastBorder(f, s, along, lineW, stay) : 0;
  };
  const px = cutsOnPage(R, direction, cuts).sort((p, q) => p.from - q.from);
  const lines: PlannedLine[] = [];
  const outFrom = (along: number) => s0 - ext(ax.start, w, along);
  const outTo = (along: number) => s1 + ext(ax.end, w, along);
  /** The two black lines of each cut, before and after its gap. */
  const pairs: PlannedLine[][] = [];
  for (const c of px) {
    const pair: PlannedLine[] = [];
    for (const k of [0, gap]) {
      const a = cutEdge(low, c.from, gap, c.exact) + k;
      const b = cutEdge(low, c.to, gap, c.exact) + k;
      const along = (across: number) => a + ((b - a) * (across - s0)) / (s1 - s0);
      const [from, to] = [outFrom(a), outTo(b)];
      pair.push(blackLine(ax.at(along(from), from), ax.at(along(to), to), w, units, penColor));
    }
    lines.push(...pair);
    pairs.push(pair);
  }
  // The sides beside the cuts, drawn again whole.
  for (const s of [ax.low, ax.high]) {
    if (drawn(s)) {
      lines.push(blackLine(ax.at(R[s], outFrom(R[s])), ax.at(R[s], outTo(R[s])), w, units, penColor));
    }
  }
  // The sides the cuts meet, drawn again between the cuts' ends.
  for (const [s, end] of [
    [ax.start, 'from'],
    [ax.end, 'to'],
  ] as const) {
    if (!drawn(s)) {
      continue;
    }
    let prev = low - ext(ax.low, acrossW, R[s]);
    for (const c of px) {
      const edge = cutEdge(low, c[end], gap, c.exact);
      // The piece ends on the cut's line, `w` wide.
      const slant = {d: ax.at(c.to - c.from, s1 - s0), widthPx: w};
      const over = (dir: -1 | 1, at: number) => (c.from === c.to ? endOnLine(at, w, acrossW, dir) : at + dir * reachOver(ax.at(1, 0), acrossW, slant));
      lines.push(blackLine(ax.at(prev, R[s]), ax.at(over(1, edge), R[s]), acrossW, acrossUnits, penColor));
      prev = over(-1, edge + gap);
    }
    lines.push(blackLine(ax.at(prev, R[s]), ax.at(high + ext(ax.high, acrossW, R[s]), R[s]), acrossW, acrossUnits, penColor));
  }
  if (empty) {
    return lines;
  }
  // White marks where each cut meets an old border.
  for (const [s, end] of [
    [ax.start, 'from'],
    [ax.end, 'to'],
  ] as const) {
    if (!frame.sides[s].found || own[s] || closed.includes(s)) {
      continue;
    }
    const inside = ax.across(edgePoint(coreBounds(panel), s, 0, walls.cell));
    px.forEach((c, ci) => {
      // A slanted line is wider along the border than across itself: half its width over the cosine of its slant.
      const half = (w / 2) * (Math.hypot(c.to - c.from, s1 - s0) / Math.abs(s1 - s0));
      const edge = cutEdge(low, c[end], gap, c.exact);
      const from = edge + half;
      const to = edge + gap - half;
      if (to <= from) {
        return;
      }
      const cut = measureBorder(walls, ax.at(edge + gap / 2, inside), s, ink);
      const border = {centre: cut ? cut.centre : frame.sides[s].centre, thickness: cut ? cut.thickness : frame.sides[s].thickness};
      // The mark runs along the border; its ends stop at the cut's two black lines, which are drawn after it.
      const level = isLevel(s);
      const [before, after] = pairs[ci];
      const mark = markAlong(level, border, [endAtLine(before, level, -1, border), endAtLine(after, level, 1, border)]);
      // Too short a stretch is crossed: the mark's ends run on past the border into the gap (`markBetween`).
      const markHalf = (to - from >= whiteMarkWidth(border.thickness) ? whiteMarkWidth(border.thickness) : border.thickness + 2 * WHITE_MARK_PAD_PX) / 2;
      const p = ax.at(from, border.centre - markHalf);
      const q = ax.at(to, border.centre + markHalf);
      lines.push(mark ?? markOver({left: Math.min(p.x, q.x), top: Math.min(p.y, q.y), right: Math.max(p.x, q.x), bottom: Math.max(p.y, q.y)}));
      // Beside a slanted line, the wedge of the old border the first mark's round end cannot reach.
      const exact = mark ? exactBorder(cut, measureBorder(walls, ax.at(edge + gap / 2, inside), s, ink, userLines)) : null;
      if (mark && exact) {
        for (const [l, dir] of [
          [before, -1],
          [after, 1],
        ] as const) {
          lines.push(...besideSlant(l, level, dir, exact, mark));
        }
      }
    });
  }
  return lines;
}

// ---- Snapping a cut, and its position (TASK-0038) -------------------------------------------------------------------

/** A tap, or a cut dragged whole, that lands within this many page pixels of a snap target lands on it. */
export const SNAP_REACH_PX = 40;
/** The whole gap of a panel beside pulls from further off than the other places (TASK-0140). */
export const GAP_SNAP_REACH_PX = 64;
/** A fraction of the panel pulls from at most this far, and never from more than a third of the way to the next fraction. */
export const FRACTION_SNAP_REACH_PX = 24;
/** How far − and + move the selected cut, or one end of a slanted cut, in page pixels. */
export const NUDGE_PX = 1;
/** The slants, in degrees from straight, that a dragged end snaps to, 0 being straight, and how near to one it must come. */
export const SNAP_ANGLES_DEG = [0, 15, 30, 45];
export const SNAP_ANGLE_REACH_DEG = 3;

/**
 * What a straight line snapped to: a fraction of the panel, the whole gap of a panel beside it (TASK-0140), the outer
 * border of another panel (for an outer border, which has no gap) or the margin.
 */
export type SnapKind = 'middle' | 'third' | 'two-thirds' | 'quarter' | 'three-quarters' | 'gap' | 'border' | 'margin' | 'corner';
/**
 * A place a straight cut snaps to. In a rectangle `at` is a page position along the panel, an x for side by side and a y
 * for one above the other: where the middle of the cut's gap goes. In a panel with four straight sides it is a share
 * along the two sides the cut runs between.
 *
 * `reach` is how far off it pulls from, SNAP_REACH_PX when left out. `where` says on which side the gap lies.
 *
 * `guide` is where the line lines up when that is not `at`. The thin line the pen shows goes there (TASK-0118). `to` is
 * where the line goes when that is not `at`: a border on the page moves by whole pixels, and the reach is still measured
 * to `at`. `refused` says the line cannot be planned there, so it goes where the pen was put: it still snaps as the
 * nearest target, but the pen does not show it as snapped.
 */
export type SnapTarget = {kind: SnapKind; at: number; reach?: number; where?: 'above' | 'below' | 'left' | 'right'; guide?: number; to?: number; refused?: true};

/** The fractions of a panel a line snaps to (TASK-0140), from the low side to the high one. */
const FRACTIONS: [SnapKind, number][] = [
  ['quarter', 1 / 4],
  ['third', 1 / 3],
  ['middle', 1 / 2],
  ['two-thirds', 2 / 3],
  ['three-quarters', 3 / 4],
];

/** The fractions between `lo` and `hi`, each with its reach. */
function fractionTargets(lo: number, hi: number): SnapTarget[] {
  return FRACTIONS.map(([kind, share], i): SnapTarget => {
    const next = Math.min(...[FRACTIONS[i - 1], FRACTIONS[i + 1]].filter(f => f).map(f => Math.abs(f[1] - share)));
    return {kind, at: lo + (hi - lo) * share, reach: Math.min(FRACTION_SNAP_REACH_PX, (next * Math.abs(hi - lo)) / 3)};
  });
}

/** How far a target pulls from. */
const targetReach = (t: SnapTarget) => t.reach ?? SNAP_REACH_PX;

/** The target the line at `here` is nearest to, measured against each target's own reach, or undefined with none in reach. */
export function nearestTarget(targets: SnapTarget[], here: number): SnapTarget | undefined {
  const off = (t: SnapTarget) => (Math.abs(t.at - here) <= targetReach(t) + 1e-9 ? Math.abs(t.at - here) / Math.max(1, targetReach(t)) : Infinity);
  return targets.reduce<SnapTarget | undefined>((best, t) => (off(t) < (best ? off(best) : Infinity) ? t : best), undefined);
}

/** How far the place a held line stood at when its drag began pulls, in page pixels: so a small drag can leave it. */
export const OWN_PLACE_REACH_PX = 12;

/** The targets with the reach of any that lies within a pixel of where the held line `stood` cut to OWN_PLACE_REACH_PX. */
export const fromOwnPlace = (targets: SnapTarget[], stood: number): SnapTarget[] =>
  targets.map(t => (Math.abs(t.at - stood) <= 1 ? {...t, reach: Math.min(targetReach(t), OWN_PLACE_REACH_PX)} : t));

/**
 * The panel a placed cut lies in, as `planSplitOne` places it: a rectangle on the middle of its borders, with each
 * side that is this plugin's line moved onto that line (`onOwnLines`), or a panel with four straight sides. `frame` and
 * `own` are there for a rectangle. The places a line snaps to are measured on it (`snapTargets`), so a snapped line lands
 * where the plan draws it.
 */
export type CutShape = {shape: PanelShape; frame: Frame | null; own: Partial<Record<Side, OwnLine>>};

export function splitShape(walls: CellGrid, panel: SelectedPanel, ctx: PlanContext | null): CutShape {
  const four = fourSidedPanel(walls, panel, ctx);
  if (four && 'quad' in four) {
    return {shape: four.quad, frame: null, own: quadOwnSides(four.quad)};
  }
  const measured = panelFrame(walls, panel, ctx?.ink ?? null, ctx?.page?.userLines);
  const own = ctx && !panel.emptyPage ? ownSidesOfPanel(walls, panel, measured, ctx) : {};
  const frame = onOwnLines(measured, own);
  return {shape: frame.rect, frame, own};
}

/** Half the width of a side's border: its line's for an own side, the measured border's otherwise, 0 with no border. */
function halfBorder(frame: Frame, own: Partial<Record<Side, OwnLine>>, side: Side): number {
  const line = own[side];
  if (line) {
    return line.widthPx / 2;
  }
  return frame.sides[side].found ? frame.sides[side].thickness / 2 : 0;
}

/**
 * The inner edges of a rectangle's borders across a direction's cuts, in page pixels: the left and right for side by side,
 * the top and bottom for one above the other.
 */
export function innerEdges(cs: CutShape, direction: SplitDirection): [number, number] {
  const ax = cutAxes(direction);
  if (!cs.frame) {
    return [0, 1];
  }
  const R = cs.frame.rect;
  return [R[ax.low] + halfBorder(cs.frame, cs.own, ax.low), R[ax.high] - halfBorder(cs.frame, cs.own, ax.high)];
}

/** The longest empty run between two borders that still counts as a gap, in cells: the widest gap and a cell each side. */
export const GAP_RUN_MAX_PX = GAP_MAX + 8;
/** A gap must be found on at least this many lines of cells to count. */
const GAP_LINES_MIN = 3;

/** A gap between two panels that is not straight: the way a cut runs that it lies along, and the ends of its middle line. */
export type SlantedGap = {direction: SplitDirection; ends: [Point, Point]};

/** How far past a panel's side the end of a slanted gap may lie and still face it, as between rows with no gap. */
const SLANT_END_SLACK_PX = 8;
/** A border whose cells move this far across, from one line of cells to the next, is slanted, not ragged. */
const SLANT_DRIFT_PX = 8;

/**
 * Takes out of `found` what belongs to a slanted border or gap. A slanted one gives a short run of like lines every few
 * cells, each a step further across, and none of those is a place. The entries whose lines follow on each other and whose
 * middles (`middle`, in cells) lie at most a cell and a half apart are one chain.
 */
function dropSlanted<T extends {lines: number[]}>(found: Map<string, T>, middle: (entry: T) => number, cell: number): void {
  const parts: {key: string; m: number; from: number; to: number}[] = [];
  for (const [key, entry] of found) {
    const m = middle(entry);
    entry.lines.forEach((k, i) => {
      if (i > 0 && entry.lines[i - 1] === k - 1) {
        parts[parts.length - 1].to = k;
      } else {
        parts.push({key, m, from: k, to: k});
      }
    });
  }
  parts.sort((a, b) => a.from - b.from);
  type Chain = {low: number; high: number; m: number; to: number; keys: string[]};
  const chains: Chain[] = [];
  let open: Chain[] = [];
  for (const s of parts) {
    open = open.filter(c => c.to >= s.from - 2);
    const chain = open.find(c => c.to < s.from && Math.abs(c.m - s.m) <= 1.5);
    if (chain) {
      chain.low = Math.min(chain.low, s.m);
      chain.high = Math.max(chain.high, s.m);
      chain.m = s.m;
      chain.to = s.to;
      chain.keys.push(s.key);
    } else {
      const next = {low: s.m, high: s.m, m: s.m, to: s.to, keys: [s.key]};
      chains.push(next);
      open.push(next);
    }
  }
  for (const c of chains) {
    if ((c.high - c.low) * cell >= SLANT_DRIFT_PX) {
      c.keys.forEach(key => found.delete(key));
    }
  }
}

/**
 * The places of other panels that a cut may snap to, read on `walls`, the walls of the page with the plan.
 *
 * `gaps` (TASK-0038): the middles of the gaps of other panels that run the same way as a direction's cuts and lie beyond the
 * panel's start and end sides (above and below it for side by side, left and right of it for one above the other), within the
 * panel's inner edges. A gap is an empty run between two borders, each no thicker than BORDER_MAX_CELLS, at most
 * GAP_RUN_MAX_PX wide, on at least GAP_LINES_MIN lines of cells. A slanted gap is none of these; the ones `ctx.slanted`
 * gives are places where they end. Its middle lies half way between the middles of its two
 * borders: a line of this plugin's where one lies there, else the border measured to the pixel when the template's ink allows
 * (`measureBorder`), else the cells. Each middle is the place of a line of this plugin that would cover that border's pixels.
 *
 * `borders`, with `withBorders` (TASK-0104): the middle of every such border that belongs to no gap, so an outer border,
 * measured the same way. A border counts on lines of cells at least as long as twice its thickness (so the
 * edge of a narrow panel is not one) and at least MIN_PANEL_PX. The cut panel's own borders lie on the lines that are left
 * out. Low to high.
 */
function neighbourPlaces(walls: CellGrid, cs: CutShape, direction: SplitDirection, ctx: PlanContext | null, kept: Pick<SnapFacts, 'panelAt' | 'wallAt' | 'rowWalls'> | null, withBorders: boolean): {gaps: {at: number; where: 'above' | 'below' | 'left' | 'right'}[]; borders: number[]} {
  const frame = cs.frame;
  if (!frame) {
    return {gaps: [], borders: []};
  }
  const lone = withBorders ? new Map<string, {run: [number, number]; lines: number[]}>() : null;
  const ax = cutAxes(direction);
  // Side by side: positions are x (columns) and the lines scanned are rows; one above the other the other way round.
  const upright = direction === 'sideBySide';
  const {cols, rows, cell, cells} = walls;
  const alongN = upright ? cols : rows;
  const acrossN = upright ? rows : cols;
  const isWall = kept ? kept.wallAt : (i: number) => cells[i] === 1;
  const wall = (along: number, across: number) => isWall(upright ? across * cols + along : along * cols + across);
  const R = frame.rect;
  const startOuter = R[ax.start] - halfBorder(frame, cs.own, ax.start);
  const endOuter = R[ax.end] + halfBorder(frame, cs.own, ax.end);
  const [lo, hi] = innerEdges(cs, direction);
  const a0 = Math.max(0, Math.floor(R[ax.low] / cell) - 2);
  const a1 = Math.min(alongN - 1, Math.ceil(R[ax.high] / cell) + 2);
  const maxEmpty = Math.ceil(GAP_RUN_MAX_PX / cell);
  const found = new Map<string, {p: [number, number]; q: [number, number]; lines: number[]}>();
  // With the walls of each row as runs, the wall runs of every line are read from them, not cell by cell (TASK-0085).
  const fromRows = kept?.rowWalls ? wallRunsOnLines(kept.rowWalls, upright, a0, a1, acrossN) : null;
  for (let k = 0; k < acrossN; k++) {
    const mid = (k + 0.5) * cell;
    if (mid >= startOuter - cell && mid <= endOuter + cell) {
      continue;
    }
    let runs: [number, number][] = [];
    if (fromRows) {
      runs = fromRows(k);
    } else {
      let s = -1;
      for (let a = a0; a <= a1 + 1; a++) {
        const w = a <= a1 && wall(a, k);
        if (w && s < 0) {
          s = a;
        } else if (!w && s >= 0) {
          runs.push([s, a - 1]);
          s = -1;
        }
      }
    }
    if (lone) {
      for (const run of runs) {
        if (run[1] - run[0] + 1 <= BORDER_MAX_CELLS) {
          const entry = lone.get(run.join(',')) ?? {run, lines: []};
          entry.lines.push(k);
          lone.set(run.join(','), entry);
        }
      }
    }
    for (let i = 1; i < runs.length; i++) {
      const p = runs[i - 1];
      const q = runs[i];
      const empty = q[0] - p[1] - 1;
      if (p[1] - p[0] + 1 > BORDER_MAX_CELLS || q[1] - q[0] + 1 > BORDER_MAX_CELLS || empty < 1 || empty > maxEmpty) {
        continue;
      }
      const key = p.join(',') + '|' + q.join(',');
      const entry = found.get(key) ?? {p, q, lines: []};
      entry.lines.push(k);
      found.set(key, entry);
    }
  }
  dropSlanted(found, ({p, q}) => (p[1] + 1 + q[0]) / 2, cell);
  if (lone) {
    dropSlanted(lone, ({run}) => (run[0] + run[1] + 1) / 2, cell);
  }
  const own = ctx ? ownLinesNow(ctx.changes, ctx.page) : [];
  const ink = ctx?.ink ?? null;
  /** The middle of one border of a gap: a line of this plugin's in its cells, or the border measured from the gap. */
  const centreOf = (run: [number, number], fromAlong: number, towards: Side, line: number): number => {
    const across = (line + 0.5) * cell;
    const first = run[0] * cell;
    const last = (run[1] + 1) * cell;
    const ownLine = own.find(l => {
      const sp = spanOf(l);
      return sp !== null && sp.level === !upright && sp.across >= first - 2 && sp.across <= last + 2 && sp.from <= across && sp.to >= across;
    });
    if (ownLine) {
      return (spanOf(ownLine) as Span).across;
    }
    const at = upright ? {x: fromAlong, y: across} : {x: across, y: fromAlong};
    const m = measureBorder(walls, at, towards, ink) ?? {centre: (first + last) / 2, thickness: last - first};
    // A measured border runs from pixel edge to pixel edge; a line of this plugin is placed by the pixel it covers in the
    // middle (`linePixels`). The middle of the border as a line would cover it:
    return m.centre - m.thickness / 2 + Math.floor((m.thickness - 1) / 2);
  };
  const out: {at: number; where: 'above' | 'below' | 'left' | 'right'}[] = [];
  /** The middles of the two borders of every gap: those borders are no outer borders. */
  const paired: number[] = [];
  for (const g of found.values()) {
    if (g.lines.length < GAP_LINES_MIN) {
      continue;
    }
    const line = g.lines[Math.floor(g.lines.length / 2)];
    // A narrow panel looks like a gap on one line of cells. The empty run of a gap belongs to the space around the panels,
    // which reaches the page edges or runs on past this run; the empty run of a narrow panel is the whole width of a panel.
    const emptyMid = ((g.p[1] + 1 + g.q[0]) / 2) * cell;
    const probe = upright ? {x: emptyMid, y: (line + 0.5) * cell} : {x: (line + 0.5) * cell, y: emptyMid};
    const region = kept ? kept.panelAt(probe) : findPanel(walls, probe);
    if (region.kind === 'panel') {
      const b = region.bounds;
      const extent = upright ? b.right - b.left : b.bottom - b.top;
      if (extent <= (g.q[0] - g.p[1] + 1) * cell) {
        continue;
      }
    }
    const c1 = centreOf(g.p, (g.p[1] + 1) * cell + cell / 2, upright ? 'left' : 'top', line);
    const c2 = centreOf(g.q, (g.q[0] - 1) * cell + cell / 2, upright ? 'right' : 'bottom', line);
    const middle = (c1 + c2) / 2;
    paired.push(c1, c2);
    if (middle > lo && middle < hi && !out.some(m => Math.abs(m.at - middle) < 1)) {
      // Above or left of this panel when its lines of cells lie before it, below or right of it otherwise.
      const before = (g.lines[0] + 0.5) * cell < startOuter;
      out.push({at: middle, where: upright ? (before ? 'above' : 'below') : before ? 'left' : 'right'});
    }
  }
  const borders: number[] = [];
  for (const {run, lines} of lone?.values() ?? []) {
    if (lines.length < Math.max(GAP_LINES_MIN, 2 * (run[1] - run[0] + 1), Math.ceil(MIN_PANEL_PX / cell))) {
      continue;
    }
    const line = lines[Math.floor(lines.length / 2)];
    const c = centreOf(run, (run[1] + 1) * cell + cell / 2, upright ? 'left' : 'top', line);
    if (!borders.some(b => Math.abs(b - c) < 1) && !paired.some(p => Math.abs(p - c) <= 2)) {
      borders.push(c);
    }
  }
  // A slanted gap is a place only where it ends, at the end that faces this panel (TASK-0161), as far off as it lies.
  for (const {direction: way, ends} of ctx?.slanted?.() ?? []) {
    if (way !== direction) {
      continue;
    }
    const along = (p: Point) => (upright ? p.y : p.x);
    const [first, last] = along(ends[0]) <= along(ends[1]) ? ends : [ends[1], ends[0]];
    const before = along(last) <= R[ax.start] + SLANT_END_SLACK_PX;
    if (!before && along(first) < R[ax.end] - SLANT_END_SLACK_PX) {
      continue;
    }
    const at = upright ? (before ? last : first).x : (before ? last : first).y;
    if (at > lo && at < hi && !out.some(m => Math.abs(m.at - at) < 1)) {
      out.push({at, where: upright ? (before ? 'above' : 'below') : before ? 'left' : 'right'});
    }
  }
  return {gaps: out.sort((x, y) => x.at - y.at), borders: borders.sort((x, y) => x - y)};
}

/**
 * The wall runs of each line of cells that `neighbourPlaces` scans, between a0 and a1 along it, from the walls of each row as
 * runs: the same runs as a walk cell by cell. Upright: line k is row k, its runs cut to a0..a1. Otherwise line k is column
 * k, and its runs are found by going down the rows a0 to a1 and noting only the columns where a row differs from the row above.
 */
function wallRunsOnLines(rowWalls: (row: number) => number[], upright: boolean, a0: number, a1: number, lines: number): (k: number) => [number, number][] {
  if (upright) {
    return k => {
      const out: [number, number][] = [];
      const runs = rowWalls(k);
      for (let i = 0; i < runs.length; i += 2) {
        const [x, y] = [Math.max(a0, runs[i]), Math.min(a1, runs[i + 1])];
        if (x <= y) {
          out.push([x, y]);
        }
      }
      return out;
    };
  }
  const out: [number, number][][] = Array.from({length: lines}, () => []);
  const start = new Int32Array(lines).fill(-1);
  let prev: number[] = [];
  for (let a = a0; a <= a1 + 1; a++) {
    const now = a <= a1 ? rowWalls(a) : [];
    for (const [x, y] of changedColumns(prev, now)) {
      for (let c = Math.max(0, x); c <= Math.min(lines - 1, y); c++) {
        if (start[c] < 0) {
          start[c] = a;
        } else {
          out[c].push([start[c], a - 1]);
          start[c] = -1;
        }
      }
    }
    prev = now;
  }
  return k => out[k];
}

/** The columns that are a wall in one of two rows of sorted runs and not in the other, as runs. */
function changedColumns(p: number[], q: number[]): [number, number][] {
  if (p === q || (p.length === q.length && p.every((v, i) => v === q[i]))) {
    return [];
  }
  // Each run starts a wall at x and ends it before y + 1; a column differs where an odd number of the two rows' runs hold it.
  const edges = [...p.map((v, i) => (i % 2 === 0 ? v : v + 1)), ...q.map((v, i) => (i % 2 === 0 ? v : v + 1))].sort((m, n) => m - n);
  const out: [number, number][] = [];
  let odd = false;
  let from = 0;
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    let n = 1;
    while (i + 1 < edges.length && edges[i + 1] === e) {
      i++;
      n++;
    }
    if (n % 2 === 0) {
      continue;
    }
    if (!odd) {
      from = e;
    } else if (e > from) {
      out.push([from, e - 1]);
    }
    odd = !odd;
  }
  return out;
}

/**
 * Where a straight cut of a direction may snap (TASK-0038, TASK-0140): first the middle of every gap of another panel
 * beside it that runs the same way (`neighbourPlaces`), so the whole new gap lines up with that one, then the fractions of
 * the panel, measured between the inner edges of its borders (`innerEdges`). In a panel with four straight sides the
 * targets are the fractions of its sides, as shares, and gaps are not looked for. `walls` are the walls of the page with
 * the plan. `kept`, from kept panel outlines (`SnapFacts`), answers a wall cell and the panel at a point instead of the
 * cells of `walls` and `findPanel`.
 *
 * With `outer`, for an outer border, which has no gap: the gaps and the outer borders of other panels, and no fractions.
 * A place within a pixel of one found before is that one.
 */
export function snapTargets(walls: CellGrid, cs: CutShape, direction: SplitDirection, ctx: PlanContext | null, kept: Pick<SnapFacts, 'panelAt' | 'wallAt' | 'rowWalls'> | null = null, outer = false): SnapTarget[] {
  if (isQuad(cs.shape)) {
    return fractionTargets(0, 1).map(({kind, at}) => ({kind, at}));
  }
  const [lo, hi] = innerEdges(cs, direction);
  const places = neighbourPlaces(walls, cs, direction, ctx, kept, outer);
  const out: SnapTarget[] = places.gaps.map(({at, where}) => ({kind: 'gap', at, where, reach: outer ? SNAP_REACH_PX : GAP_SNAP_REACH_PX}));
  const others: SnapTarget[] = outer ? places.borders.filter(at => at > lo && at < hi).map((at): SnapTarget => ({kind: 'border', at})) : fractionTargets(lo, hi);
  for (const t of others) {
    if (!out.some(o => Math.abs(o.at - t.at) < 1)) {
      out.push(t);
    }
  }
  return out;
}

// ---- Remove: taking a panel's borders off the page (TASK-0039) --------------------------------------------------------

/** True when two of this plugin's lines are the same line: the same line on the page, or the same planned line. */
export function sameOwnLine(p: OwnLine, q: OwnLine): boolean {
  if (p.kind === 'page' && q.kind === 'page') {
    return p.ref === q.ref;
  }
  return p.kind === 'planned' && q.kind === 'planned' && !!p.white === !!q.white && sameEnds(p, q);
}

/**
 * A stretch of one of this plugin's level or upright black lines taken off the page: the line is taken away, and the parts
 * of it outside the stretch, `from` to `to` along it, are planned again as black lines of the same width and colour. A
 * part shorter than a pixel is left out. A slanted line, or a stretch that covers the whole line, takes the line away
 * whole. Draw only deletes whole lines, so this is how part of a line goes.
 */
export function takeStretch(line: OwnLine, from: number, to: number): {removes: OwnLine[]; lines: PlannedLine[]} {
  const s = spanOf(line);
  if (!s) {
    return {removes: [line], lines: []};
  }
  const at = (v: number): Point => (s.level ? {x: v, y: s.across} : {x: s.across, y: v});
  const lo = Math.max(s.from, Math.min(from, to));
  const hi = Math.min(s.to, Math.max(from, to));
  const keep: [number, number][] = [];
  if (lo - s.from >= 1) {
    keep.push([s.from, lo]);
  }
  if (s.to - hi >= 1) {
    keep.push([hi, s.to]);
  }
  return {removes: [line], lines: keep.map(([p, q]) => blackLine(at(p), at(q), line.widthPx, line.units, line.penColor ?? BORDER_PEN_COLOR))};
}

/**
 * How one end of `coverStretch`'s white mark ends, in pixels along the border. `stop`: the first pixel of a border that
 * stays, met from the mark's side; the mark clears up to the pixel before it and never touches it. `clear`: the last
 * pixel of the border at this end; the mark clears it, and may reach WHITE_MARK_PAD_PX past it into empty page.
 */
export type CoverEnd = {stop: number} | {clear: number};

/** The widest strip that `coverStretch` lays across a border next to a border that stays. */
const COVER_TICK_MAX_PX = 6;

/**
 * A stretch of a level or upright border of the template or of the user's own drawing covered in white (TASK-0039): a
 * white mark along the border (`markAlong`) between its two ends (`CoverEnd`, low end first). Where an end meets a border
 * that stays, the mark's round end cannot clear the outer rows of the border right up to it, so a narrow white mark across
 * the border, flush with the border that stays, clears what the round end left. No pixel of a border that stays is
 * covered. Empty when the border has no thickness.
 */
export function coverStretch(level: boolean, border: BorderCut, ends: [CoverEnd, CoverEnd]): PlannedLine[] {
  const r0 = Math.round(border.centre - border.thickness / 2);
  const r1 = Math.round(border.centre + border.thickness / 2) - 1;
  if (r1 < r0) {
    return [];
  }
  const rule = (end: CoverEnd, dir: -1 | 1): EndRule =>
    'stop' in end
      ? {dir, need: row => (row >= r0 && row <= r1 ? end.stop - dir : null), spare: () => null, limit: () => end.stop - dir}
      : {dir, need: row => (row >= r0 && row <= r1 ? end.clear : null), spare: () => null, limit: () => end.clear + dir * WHITE_MARK_PAD_PX};
  const edgeOf = (end: CoverEnd, dir: -1 | 1) => ('stop' in end ? end.stop - dir : end.clear);
  const lo = edgeOf(ends[0], -1);
  const hi = edgeOf(ends[1], 1);
  if (hi < lo) {
    return [];
  }
  const covers = (l: PlannedLine, along: number, row: number) => (level ? coversPixel(l, along, row) : coversPixel(l, row, along));
  const at = (along: number, across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  const across = (k: number, c0: number) => c0 + Math.floor((k - 1) / 2);
  /** A white mark across the border over the pixels `c0` to `c0` + k - 1 along it, on every row of the border. */
  const tick = (c0: number, k: number): PlannedLine => whiteLine(at(across(k, c0), r0), at(across(k, c0), r1), k);
  const mark = markAlong(level, border, [rule(ends[0], -1), rule(ends[1], 1)]);
  if (!mark) {
    // Too short for a mark along the border: strips across it, each at most COVER_TICK_MAX_PX wide.
    const out: PlannedLine[] = [];
    for (let c = lo; c <= hi; c += COVER_TICK_MAX_PX) {
      out.push(tick(c, Math.min(COVER_TICK_MAX_PX, hi - c + 1)));
    }
    return out;
  }
  const out = [mark];
  ([0, 1] as const).forEach(i => {
    const end = ends[i];
    if (!('stop' in end)) {
      return;
    }
    const dir = i === 0 ? -1 : 1;
    const edge = end.stop - dir;
    let k = 0;
    for (let row = r0; row <= r1; row++) {
      let m = 0;
      while (m < COVER_TICK_MAX_PX && !covers(mark, edge - dir * m, row)) {
        m++;
      }
      k = Math.max(k, m);
    }
    if (k > 0) {
      out.push(tick(dir < 0 ? edge : edge - (k - 1), k));
    }
  });
  return out;
}

/** The longest walk along a border to find where it ends, in page pixels. */
const COVER_WALK_MAX_PX = 4000;
/** How far outside a border a crossing border is looked for, in pixels past the border's edge. */
const CROSSING_PROBE_PX = 3;

/**
 * What the walls of the page look like to `coverStretch`'s walk once the planned changes and this change's removals are
 * done: `ink` says whether a pixel is dark there (the template's ink, less what a white mark covers, plus this plugin's
 * black lines that stay; or, with no template pixels, the walls' cells, and then `exact` is false).
 */
type CoverView = {ink: (x: number, y: number) => boolean; lines: PlannedLine[]; exact: boolean};

/** This plugin's black lines once the planned changes and these removals are done, as planned lines. */
function blacksAfter(ctx: PlanContext, removes: OwnLine[]): PlannedLine[] {
  return [...ownLinesNow(ctx.changes, ctx.page), ...slantedLinesNow(ctx.changes, ctx.page)]
    .filter(l => !removes.some(r => sameOwnLine(r, l)))
    .map(l => ({a: l.a, b: l.b, white: false, widthPx: l.widthPx, units: l.units, penColor: l.penColor ?? BORDER_PEN_COLOR}));
}

/** A run of uncovered pixels shorter than this along a line taken away is the square corner a round end leaves, and stays. */
const SHOWING_RUN_PX = 3;

/**
 * A change that takes this plugin's lines away, with a white mark wherever an old border of the template or of the user's
 * straight lines would show again from under them (TASK-0126). After a Draw with "Layer on top" every border has a line
 * of this plugin on it, so taking a line away must also cover what lies under it. Only pixels that no black line, staying
 * or new, covers get white. The change is given back as it is when nothing would show.
 */
export function coverShowing<T extends PlannedChange>(change: T, ctx: PlanContext): T {
  const ink = ctx.ink;
  if (change.kind === 'clear' || !ink || !change.removes?.some(l => !l.white)) {
    return change;
  }
  const removes = change.removes.filter(l => !l.white);
  const whites = [...whitesNow(ctx), ...change.lines.filter(l => l.white)];
  const blacks = [...blacksAfter(ctx, change.removes), ...change.lines.filter(l => !l.white)];
  const users = (ctx.page?.userLines ?? []).map(l => ({a: l.a, b: l.b, widthPx: l.widthPx, white: false}));
  const near = (l: {a: Point; b: Point; widthPx: number}, box: Rect) =>
    Math.max(l.a.x, l.b.x) + l.widthPx >= box.left && Math.min(l.a.x, l.b.x) - l.widthPx <= box.right && Math.max(l.a.y, l.b.y) + l.widthPx >= box.top && Math.min(l.a.y, l.b.y) - l.widthPx <= box.bottom;
  const marks: PlannedLine[] = [];
  for (const line of removes) {
    const w = Math.max(1, Math.round(line.widthPx));
    const box = {left: Math.min(line.a.x, line.b.x) - w, top: Math.min(line.a.y, line.b.y) - w, right: Math.max(line.a.x, line.b.x) + w, bottom: Math.max(line.a.y, line.b.y) + w};
    const over = [...blacks, ...whites, ...marks].filter(l => near(l, box));
    const theirs = users.filter(l => near(l, box));
    const length = Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y);
    const u = length > 0 ? {x: (line.b.x - line.a.x) / length, y: (line.b.y - line.a.y) / length} : {x: 1, y: 0};
    const level = Math.abs(u.y) < 1e-9;
    const upright = Math.abs(u.x) < 1e-9;
    const own = coverOf({a: line.a, b: line.b, widthPx: line.widthPx, white: false});
    const covers = over.map(l => ({near: l as PlannedLine, at: coverOf(l)}));
    const users2 = theirs.map(coverOf);
    /** True when an old border shows at a pixel of the line taken away. The cheap tests come first: most pixels have no ink. */
    const shows = (x: number, y: number) =>
      (ink.ink(x, y) || users2.some(at => at(x, y))) && own(x, y) && !change.keeps?.some(k => x >= k.left && x <= k.right && y >= k.top && y <= k.bottom) && !covers.some(c => nearLine(c.near, x, y) && c.at(x, y));
    // The stretches along the line that a black or white line on the same axis, as wide or wider, covers wholly. No pixel
    // there can show, so the walk leaves them out; a line drawn again where it was costs next to nothing.
    const along = (p: Point) => (p.x - line.a.x) * u.x + (p.y - line.a.y) * u.y;
    const beside = (p: Point) => Math.abs((p.y - line.a.y) * u.x - (p.x - line.a.x) * u.y);
    const hidden = over
      .filter(l => {
        const wide = Math.max(1, Math.round(l.widthPx));
        if (level) {
          return Math.round(l.a.y) === Math.round(line.a.y) && Math.round(l.b.y) === Math.round(line.a.y) && wide >= w;
        }
        if (upright) {
          return Math.round(l.a.x) === Math.round(line.a.x) && Math.round(l.b.x) === Math.round(line.a.x) && wide >= w;
        }
        return beside(l.a) < 0.01 && beside(l.b) < 0.01 && (wide === w || wide >= w + 2);
      })
      .map(l => [Math.min(along(l.a), along(l.b)) + 1, Math.max(along(l.a), along(l.b)) - 1]);
    const reach = Math.ceil(w / 2) + 1;
    const showsAt = (t: number) => {
      for (let s = -reach; s <= reach; s++) {
        if (shows(Math.round(line.a.x + u.x * t - u.y * s), Math.round(line.a.y + u.y * t + u.x * s))) {
          return true;
        }
      }
      return false;
    };
    const from = -reach;
    const to = Math.ceil(length) + reach;
    let start: number | null = null;
    for (let t = from; t <= to + 1; t++) {
      const past = hidden.find(([lo, hi]) => t >= lo && t <= hi);
      if (t <= to && !past && showsAt(t)) {
        start = start ?? t;
        continue;
      }
      if (start !== null && t - start >= SHOWING_RUN_PX) {
        const [p, q] = [start, t - 1];
        if (level || upright) {
          const at = level ? line.a.y : line.a.x;
          const dir = level ? u.x : u.y;
          const origin = level ? line.a.x : line.a.y;
          const [lo, hi] = [origin + dir * p, origin + dir * q].sort((m, n) => m - n).map(Math.round);
          const [first, last] = linePixels(Math.round(at), w);
          marks.push(...coverStretch(level, {centre: (first + last + 1) / 2, thickness: last - first + 1, found: true} as BorderCut, [{clear: lo}, {clear: hi}]));
        } else {
          const point = (d: number): Point => {
            const k = Math.max(0, Math.min(length, d));
            return {x: line.a.x + u.x * k, y: line.a.y + u.y * k};
          };
          marks.push(whiteLine(point(p + reach), point(q - reach), slantedMarkWidth(w)));
        }
      }
      start = null;
      if (past) {
        // On to the last pixel of the hidden stretch.
        t = Math.max(t, Math.floor(past[1]));
      }
    }
  }
  return marks.length > 0 ? {...change, lines: [...marks, ...change.lines]} : change;
}

/**
 * The page as `view` sees it, with the sides that are drawn again across a moving side (`level` as that side). They cross
 * it at their new length too, so a white mark along the old place stops at them: without this it ran on along the border of
 * the panel beside, when the cut between the two has no gap (TASK-0158).
 */
function withCrossers(view: CoverView, blacks: PlannedLine[], level: boolean): CoverView {
  const crossers = blacks.filter(l => Math.abs(l.b.x - l.a.x) < Math.abs(l.b.y - l.a.y) === level);
  return crossers.length === 0 ? view : {...view, ink: (x, y) => view.ink(x, y) || crossers.some(l => nearLine(l, x, y) && coversPixel(l, x, y))};
}

function coverView(walls: CellGrid, ctx: PlanContext, removes: OwnLine[]): CoverView {
  const after = wallsWithPlan(ctx.walls, [...ctx.changes, removal(removes)], ctx.page);
  const ink = ctx.ink;
  if (!ink) {
    const {cols, rows, cell, cells} = after;
    return {
      exact: false,
      lines: blacksAfter(ctx, removes),
      ink: (x, y) => {
        const c = Math.floor(x / cell);
        const r = Math.floor(y / cell);
        return c >= 0 && r >= 0 && c < cols && r < rows && cells[r * cols + c] === 1;
      },
    };
  }
  const whites = whitesNow(ctx, removes);
  const blacks = blacksAfter(ctx, removes);
  return {
    exact: true,
    lines: blacks,
    ink: (x, y) => {
      if (blacks.some(l => nearLine(l, x, y) && coversPixel(l, x, y))) {
        return true;
      }
      return ink.ink(x, y) && !whites.some(l => nearLine(l, x, y) && coversPixel(l, x, y));
    },
  };
}

/**
 * Where a white mark along a border ends past a corner whose crossing border goes too: it walks along the border from
 * `start` (the first pixel past the crossing border) in direction `dir`. It stops before a border that crosses this one
 * and stays (`stop`), so a border running on across a gap is cleared up to the next panel's border and leaves no stub in
 * the gap; or it ends where the border ends (`clear`).
 */
function walkBorder(view: CoverView, level: boolean, border: BorderCut, start: number, dir: -1 | 1): CoverEnd {
  const r0 = Math.round(border.centre - border.thickness / 2);
  const r1 = Math.round(border.centre + border.thickness / 2) - 1;
  const dark = (along: number, row: number) => (level ? view.ink(along, row) : view.ink(row, along));
  const band = (along: number) => {
    for (let row = r0; row <= r1; row++) {
      if (dark(along, row)) {
        return true;
      }
    }
    return false;
  };
  const crossing = (along: number) => dark(along, r0 - CROSSING_PROBE_PX) || dark(along, r1 + CROSSING_PROBE_PX);
  let last = start - dir;
  for (let pos = start, n = 0; n < COVER_WALK_MAX_PX && pos >= 0; pos += dir, n++) {
    if (crossing(pos)) {
      return {stop: pos};
    }
    if (!band(pos)) {
      return {clear: last};
    }
    last = pos;
  }
  return {clear: last};
}

/** The pixels a side's border covers across it, first and last: an own line's (`linePixels`), or a measured border's. */
function sidePixels(own: OwnLine | null, cut: BorderCut): [number, number] {
  const s = own ? spanOf(own) : null;
  if (own && s) {
    return linePixels(s.across, own.widthPx);
  }
  return [Math.round(cut.centre - cut.thickness / 2), Math.round(cut.centre + cut.thickness / 2) - 1];
}

/**
 * The own line along a side of a rectangular panel for Remove and Border style: one of this plugin's level or upright black
 * lines on the side's middle line, within OWN_SIDE_REACH_PX, that runs at least from one corner to the other. Unlike
 * `ownSides`, the line may run on past a corner (the outer border of a row, or a line joined by Merge); `takeStretch` then
 * takes only this panel's stretch.
 */
function ownAlong(frame: Frame, lines: OwnLine[]): Partial<Record<Side, OwnLine>> {
  const r = frame.rect;
  const out: Partial<Record<Side, OwnLine>> = {};
  for (const side of SIDES) {
    if (!frame.sides[side].found) {
      continue;
    }
    const level = isLevel(side);
    const [lo, hi] = level ? [r.left, r.right] : [r.top, r.bottom];
    let best: {line: OwnLine; d: number} | null = null;
    for (const line of lines) {
      const s = spanOf(line);
      if (!s || s.level !== level) {
        continue;
      }
      const d = Math.abs(s.across - r[side]);
      if (d <= OWN_SIDE_REACH_PX && s.from <= lo + OWN_SIDE_REACH_PX && s.to >= hi - OWN_SIDE_REACH_PX && (!best || d < best.d)) {
        best = {line, d};
      }
    }
    if (best) {
      out[side] = best.line;
    }
  }
  return out;
}

/**
 * True when a side of a panel is also the border of the panel next to it, with no gap between: past the border lies another
 * panel (`findPanel`) and no border of a neighbour within GAP_RUN_MAX_PX. Past a gap lies the neighbour's own border, and
 * past an outer border lies the margin, which is no panel.
 */
export function sharedSide(walls: CellGrid, panel: SelectedPanel, frame: Frame, side: Side, finder: PanelFinder | null = null): boolean {
  const f = frame.sides[side];
  if (!f.found || panel.emptyPage) {
    return false;
  }
  const level = isLevel(side);
  const out = side === 'top' || side === 'left' ? -1 : 1;
  const core = coreBounds(panel);
  const along = level ? (core.left + core.right) / 2 : (core.top + core.bottom) / 2;
  const point = (across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  const wallAt = (across: number): boolean | null => {
    const c = cellOf(walls, point(across));
    return c ? walls.cells[c.row * walls.cols + c.col] === 1 : null;
  };
  let across = f.centre;
  for (let k = 0; k <= BORDER_MAX_CELLS + 1 && wallAt(across) === true; k++) {
    across += out * walls.cell;
  }
  const first = across;
  for (let d = 0; d <= GAP_RUN_MAX_PX; d += walls.cell, across += out * walls.cell) {
    const w = wallAt(across);
    if (w === null || w) {
      return false;
    }
  }
  // Walls answered one cell at a time look their panels up with the finder given for them (`findPanelsBy`).
  const by = finder ?? findersOf.get(walls) ?? null;
  const beyond = by ? by(point(first)) : findPanel(walls, point(first));
  return beyond.kind === 'panel' && !cellIn(beyond.region, panel.point);
}

/** The side at each end of a side: at the low end (left or top) and at the high end (right or bottom). */
const ENDS_OF: Record<Side, [Side, Side]> = {top: ['left', 'right'], bottom: ['left', 'right'], left: ['top', 'bottom'], right: ['top', 'bottom']};

/** One side of a selected panel as Remove and Border style see it (`panelSides`). */
type SideFacts = {
  side: Side;
  level: boolean;
  /** The panel's corners along the side, on the middle lines of the sides at its ends. */
  lo: number;
  hi: number;
  /** The border, measured; `found` is false where there is none, such as at the edge of the page. */
  cut: FrameSide;
  /** This plugin's black line that is the side, or null. */
  own: OwnLine | null;
  /** A slanted side's border: this plugin's line when `own` is set, else one of the template or the user's drawing, from corner to corner. */
  slant: SlantedLine | null;
  /** The side is the border of the panel next to it too, with no gap (`sharedSide`). */
  shared: boolean;
};

/**
 * A selected panel's sides for Remove and Border style: 'rect' with the four sides of a rectangle; 'quad' for a panel with
 * four straight sides (`fourSidedPanel`), whose slanted sides are this plugin's lines or borders of the template or of the user's drawing; 'other' for a panel that has not got
 * four straight sides, with this plugin's lines along it (`touchShare`).
 */
export type PanelSides =
  | {kind: 'rect'; frame: Frame; sides: Record<Side, SideFacts>}
  | {kind: 'quad'; quad: QuadFrame; sides: Record<Side, SideFacts>}
  | {kind: 'other'; lines: OwnLine[]; problem: FourSidedProblem};

/** The sides of a panel with four straight sides, from its measured `QuadFrame`; only whether a side is shared reads the walls. */
function quadSides(walls: CellGrid, panel: SelectedPanel, q: QuadFrame): PanelSides {
  const sides = {} as Record<Side, SideFacts>;
  for (const side of SIDES) {
    const s = q.sides[side];
    const level = isLevel(side);
    const along = (p: Point) => (level ? p.x : p.y);
    sides[side] = {
      side,
      level,
      lo: Math.min(along(s.a), along(s.b)),
      hi: Math.max(along(s.a), along(s.b)),
      cut: {centre: s.centre, thickness: s.thickness, found: s.found, exact: s.exact},
      own: s.own,
      slant: s.line ? quadLine(q, side) : null,
      shared: !s.own && s.found && sharesBorderAt(walls, panel, side, lerp(s.a, s.b, 0.5), outOf(q, side)) !== null,
    };
  }
  return {kind: 'quad', quad: q, sides};
}

export function panelSides(walls: CellGrid, panel: SelectedPanel, ctx: PlanContext, finder: PanelFinder | null = null): PanelSides {
  const four = fourSidedPanel(walls, panel, ctx);
  const own = ownLinesNow(ctx.changes, ctx.page);
  if (four && 'problem' in four) {
    const lines = [...own, ...slantedLinesNow(ctx.changes, ctx.page)].filter(l => touchShare(panel, l) >= SLANT_SIDE_SHARE);
    return {kind: 'other', lines, problem: four.problem};
  }
  if (four && 'quad' in four) {
    return quadSides(walls, panel, four.quad);
  }
  const measured = panelFrame(walls, panel, ctx.ink ?? null, ctx.page?.userLines);
  const ownSide = ownAlong(measured, own);
  const frame = onOwnLines(measured, ownSide);
  const r = frame.rect;
  const sides = {} as Record<Side, SideFacts>;
  for (const side of SIDES) {
    const level = isLevel(side);
    sides[side] = {
      side,
      level,
      lo: level ? r.left : r.top,
      hi: level ? r.right : r.bottom,
      cut: frame.sides[side],
      own: ownSide[side] ?? null,
      slant: null,
      shared: sharedSide(walls, panel, frame, side, finder),
    };
  }
  return {kind: 'rect', frame, sides};
}

/**
 * A panel's sides measured on the walls, as Remove, Border style and the border under a tap read them (`panelSides`). The
 * kept outlines of a plan (shapes.ts) keep this for each panel, so a tap reads it instead of measuring it again. The answer
 * depends on the panel's cells and on whether its `point` lies in them, not on where that point lies. `finder`, when given,
 * looks up the panel across a side in place of the panel finder (`sharedSide`), as the kept outlines do.
 */
export function measureSides(walls: CellGrid, panel: SelectedPanel, ctx: PlanContext, finder: PanelFinder | null = null): PanelSides {
  return panelSides(walls, panel, ctx, finder);
}

/**
 * `measureSides` of a panel whose four straight sides a split measured already on these walls with these changes
 * (`panelToSplit` gave `{quad}`): the same answer, with the panel not measured a second time (TASK-0085, sixth round).
 */
export function measuredQuadSides(walls: CellGrid, panel: SelectedPanel, quad: QuadFrame): PanelSides {
  return quadSides(walls, panel, quad);
}

/** Where the border under a tap reads a panel's sides: measured again on the walls when left out, or kept (shapes.ts). */
export type SidesOf = (panel: SelectedPanel) => PanelSides;

/**
 * The pixels that a side at an end of a level or upright side covers along it, first and last: over the rows of the border
 * `cut` and a little past them, where a slanted side covers more than on one row. Null when it has no border.
 */
function endPixels(a: SideFacts, level: boolean, cut: BorderCut): [number, number] | null {
  if (!a.slant) {
    return a.cut.found || a.own ? sidePixels(a.own, a.cut) : null;
  }
  const o = penShift(a.slant.widthPx);
  const reach = cut.thickness / 2 + WHITE_MARK_PAD_PX;
  const [p, q] = slantFootprint(a.slant, level, cut.centre - reach - o, cut.centre + reach - o);
  return [Math.floor(p + o), Math.ceil(q + o) - 1];
}

/** A side as `coverSlant` sees a border across: a slanted border, or the pixels a level or upright one covers. */
function acrossSide(a: SideFacts, shift: number = 0): EndBorder | null {
  if (a.slant) {
    return {line: a.slant};
  }
  const px = borderPixels(a);
  return px ? {level: a.level, px: [px[0] + shift, px[1] + shift]} : null;
}

/** A level or upright side's border as a line from corner to corner, on the same pixels. */
function flatBorder(f: SideFacts, cut: BorderCut): SlantBorder {
  const c = lineMiddle(cut);
  const at = (v: number): Point => (f.level ? {x: v, y: c} : {x: c, y: v});
  return {a: at(f.lo), b: at(f.hi), widthPx: Math.max(1, Math.round(cut.thickness)), ends: false};
}

/**
 * How far past the point where two borders' middle lines cross a new line `w` wide along `u` ends, so that its round end
 * reaches the other border's outer edge and does not go past it: 0 when both are as wide. Below 0 it ends before that point.
 */
function reachOver(u: Point, w: number, across: {d: Point; widthPx: number}): number {
  const m = vunit(across.d);
  return (across.widthPx - w) / 2 / Math.max(0.1, Math.abs(vcross(u, m)));
}

/** The direction and width of a side's border, for `reachOver`; null with no border. */
function acrossOfSide(a: SideFacts): {d: Point; widthPx: number} | null {
  if (a.slant) {
    return {d: vsub(a.slant.b, a.slant.a), widthPx: a.slant.widthPx};
  }
  return borderPixels(a) ? {d: a.level ? {x: 1, y: 0} : {x: 0, y: 1}, widthPx: borderWidth(a)} : null;
}

/** The parts of a level or upright line, `from` to `to` along it, outside all the spans given. */
function outsideParts(s: {from: number; to: number}, spans: [number, number][]): [number, number][] {
  const taken = spans.map(([p, q]) => [Math.min(p, q), Math.max(p, q)] as [number, number]).sort((p, q) => p[0] - q[0]);
  const parts: [number, number][] = [];
  let from = s.from;
  for (const [p, q] of taken) {
    if (p > from) {
      parts.push([from, Math.min(p, s.to)]);
    }
    from = Math.max(from, q);
  }
  if (from < s.to) {
    parts.push([from, s.to]);
  }
  return parts.filter(([p, q]) => q - p >= 1);
}

/**
 * The white marks over a level or upright side's border from corner to corner. At an end where the side there keeps its
 * border (`stays`), the mark stops at that side's inner edge; elsewhere it runs on along the border as long as it lasts
 * (`walkBorder`).
 */
function coverFlat(f: SideFacts, cut: BorderCut, sides: Record<Side, SideFacts>, stays: (side: Side) => boolean, view: CoverView): PlannedLine[] {
  const ends = ENDS_OF[f.side];
  if (ends.some(n => sides[n].slant && stays(n))) {
    // Beside a slanted border that stays, a straight end would leave a wedge of this border or bite into that one.
    const mid = lineMiddle(cut);
    const end = (n: Side, corner: number): SlantEnd => ({corner: f.level ? {x: corner, y: mid} : {x: mid, y: corner}, next: acrossSide(sides[n]), stays: stays(n)});
    return coverSlant(flatBorder(f, cut), [end(ends[0], f.lo), end(ends[1], f.hi)]);
  }
  const endOf = (n: Side, dir: -1 | 1): CoverEnd => {
    const near = Math.round(dir < 0 ? f.lo : f.hi);
    const [p0, p1] = endPixels(sides[n], f.level, cut) ?? [near, near];
    if (stays(n)) {
      return {stop: dir < 0 ? p1 : p0};
    }
    return walkBorder(view, f.level, cut, dir < 0 ? p0 - 1 : p1 + 1, dir);
  };
  return coverStretch(f.level, cut, [endOf(ends[0], -1), endOf(ends[1], 1)]);
}

/**
 * Where a removed line of this plugin is kept, as `takeStretch` needs it: the spans the selected panels take, widened
 * at each end to the next border that crosses the line and stays, so the part kept still meets that border and no stub
 * of it lies in a gap. A part with no crossing border is not kept. `view` is the page once the change is done.
 */
function keptParts(line: OwnLine, spans: [number, number][], view: CoverView): [number, number][] {
  const s = spanOf(line);
  if (!s) {
    return [];
  }
  const parts = outsideParts(s, spans);
  const dark = (along: number) => {
    const half = Math.ceil(line.widthPx / 2) + 1;
    for (const off of [0, -half - CROSSING_PROBE_PX, half + CROSSING_PROBE_PX]) {
      const across = Math.round(s.across + off);
      if (s.level ? view.ink(along, across) : view.ink(across, along)) {
        return true;
      }
    }
    return false;
  };
  /** Where a part ends on the first crossing border, and that border's middle, met walking from `start` in direction `dir`, before `stop`; null when none. */
  const crossingFrom = (start: number, stop: number, dir: -1 | 1): {end: number; middle: number} | null => {
    for (let v = Math.round(start); dir > 0 ? v <= stop : v >= stop; v += dir) {
      if (dark(v)) {
        let w = v;
        while ((dir > 0 ? w + dir <= stop : w + dir >= stop) && dark(w + dir)) {
          w += dir;
        }
        // On a line of this plugin that crosses here, its middle; else the middle as a line covers it (`linePixels`).
        const [p0, p1] = [Math.min(v, w), Math.max(v, w)];
        const crossing = view.lines.find(l => {
          const c = spanOf(l);
          return c !== null && c.level !== s.level && c.across >= p0 - 4 && c.across <= p1 + 4 && c.from <= s.across + 2 && c.to >= s.across - 2;
        });
        const c = crossing ? spanOf(crossing) : null;
        // The part's round end reaches the far pixel of the border it ends on, seen from the part.
        const back = dir > 0 ? -1 : 1;
        if (c && crossing) {
          return {end: endOnLine(c.across, crossing.widthPx, line.widthPx, back), middle: c.across};
        }
        const middle = Math.floor((v + w) / 2);
        return {end: view.exact ? endAtPixel(back < 0 ? p0 : p1, line.widthPx, back) : middle, middle};
      }
    }
    return null;
  };
  const out: [number, number][] = [];
  for (const [p, q] of parts) {
    let [a, b] = [p, q];
    // A part no longer than from its own end to the middle of the border it meets lies under that border: it is left out.
    let [from, to] = [p, q];
    if (p > s.from) {
      const c = crossingFrom(p, q, 1);
      if (c === null) {
        continue;
      }
      [a, from] = [c.end, c.middle];
    }
    if (q < s.to) {
      const c = crossingFrom(q, from, -1);
      if (c === null) {
        continue;
      }
      [b, to] = [c.end, c.middle];
    }
    if (b - a >= 1 && to - from >= 1) {
      out.push([a, b]);
    }
  }
  return out;
}

/**
 * Remove, and the lines Start again takes away (TASK-0039, TASK-0062). With 'selected', the borders of the selected panels come off the page, side by side:
 * - A side that is this plugin's line: the line is taken away. Only the panel's stretch goes when the line runs on past its
 *   corners; the parts outside are planned again in the line's width and colour, out to the next border that crosses it.
 * - A side that is a border of the template or of the user's own drawing, or one still found under this plugin's line once
 *   the line is gone: a white mark covers it from corner to corner (`coverStretch`). At a corner where the side at that end
 *   goes too, the mark runs on along the border as long as it lasts, across a gap up to the next panel's border, so no stub
 *   is left; where the side at that end stays, it stops at that side's inner edge. A slanted one is covered the same way
 *   along its slant (`coverSlant`).
 * - A side shared with the panel next to it, with no gap: it stays, and the message says so.
 * A panel that has not got four straight sides has only this plugin's lines along it taken away, and the message says so.
 * With 'all', every line and white mark of this plugin on the ticked layers is taken away, planned ones too, so the page
 * shows its template as it was before the plugin ran. `message` is the sentence for the message line, or ''.
 * With `only`, one side of the selected panels goes and the other sides stay whole (TASK-0060).
 * The change keeps the shape of each panel with four straight sides (`KeptShape`, TASK-0117). A panel that has a kept shape
 * already is a place with no border of its own, and is left as it is.
 */
export function planRemove(walls: CellGrid, panels: SelectedPanel[], what: RemoveWhat, ctx: PlanContext, only: Side | null = null): {change: LineChange | null; message: string} {
  if (what === 'all') {
    return planRemoveAll(ctx);
  }
  const real = panels.filter(p => (!p.emptyPage || keepsSides(p)) && !p.shape);
  if (real.length === 0) {
    return {change: null, message: panels.some(p => p.shape) ? '' : SELECT_PANEL_FIRST_MESSAGE};
  }
  const removes: OwnLine[] = [];
  const spans: [number, number][][] = [];
  const addRemove = (line: OwnLine, stretch: [number, number] | null) => {
    let i = removes.findIndex(r => sameOwnLine(r, line));
    if (i < 0) {
      removes.push(line);
      spans.push([]);
      i = removes.length - 1;
    }
    const s = spanOf(line);
    spans[i].push(stretch ?? (s ? [s.from, s.to] : [0, 0]));
  };
  const taken = only ? [only] : SIDES;
  const shapes: KeptShape[] = [];
  let shared = false;
  let notFour = false;
  const facts: {panel: SelectedPanel; sides: Record<Side, SideFacts>; quad: QuadFrame | null}[] = [];
  for (let panel of real) {
    let ps: PanelSides;
    if (panel.has) {
      const spot = spotSides(walls, panel, ctx);
      [ps, panel] = [spot.sides, spot.inner];
    } else {
      ps = panelSides(walls, panel, ctx);
    }
    if (ps.kind === 'other') {
      notFour = true;
      for (const l of only ? [] : ps.lines) {
        addRemove(l, null);
      }
      continue;
    }
    if (!only) {
      shapes.push(keptShapeOf(walls, ps));
    }
    for (const side of taken) {
      const f = ps.sides[side];
      if (f.shared) {
        shared = true;
        continue;
      }
      if (f.own) {
        // A slanted side, or a side of a panel with a slanted side, is taken away whole; a rectangle's only along the panel.
        addRemove(f.own, ps.kind === 'rect' ? [f.lo, f.hi] : null);
      }
    }
    facts.push({panel, sides: ps.sides, quad: ps.kind === 'quad' ? ps.quad : null});
  }
  // The borders still on the page once this plugin's lines are gone get white marks.
  const view = coverView(walls, ctx, removes);
  const after = wallsWithPlan(ctx.walls, [...ctx.changes, removal(removes)], ctx.page);
  const marks: PlannedLine[] = [];
  /** The sides at the ends of a border that keep theirs: a shared one, and with `only` each other side. */
  const stays = (sides: Record<Side, SideFacts>, has?: Record<Side, boolean>) => (n: Side) => sides[n].shared || (only !== null && n !== only && (has?.[n] ?? true));
  for (const {panel, sides, quad} of facts) {
    for (const side of taken) {
      const f = sides[side];
      if (f.shared || f.cut.thickness <= 0) {
        continue;
      }
      if (f.slant) {
        if (quad) {
          marks.push(...coverQuadSide(quad, side, stays(sides, panel.has), ctx.page, view));
        }
        continue;
      }
      let cut: BorderCut | null = null;
      if (f.own) {
        const m = measureBorder(after, edgePoint(coreBounds(panel), side, 0.5, walls.cell), side, ctx.ink ?? null, ctx.page?.userLines);
        cut = m && Math.abs(m.centre - f.cut.centre) <= 2 * walls.cell ? m : null;
      } else if (f.cut.found) {
        cut = f.cut;
      }
      if (!cut) {
        continue;
      }
      marks.push(...coverFlat(f, cut, sides, stays(sides, panel.has), view));
    }
  }
  // The parts of this plugin's lines outside the panels taken, planned again.
  const finalView = coverView(walls, {...ctx, changes: [...ctx.changes, {kind: 'remove', points: [], lines: marks, removes: []}]}, removes);
  const kept: PlannedLine[] = [];
  removes.forEach((line, i) => {
    const s = spanOf(line);
    if (!s || spans[i].some(([p, q]) => p <= s.from + 0.5 && q >= s.to - 0.5)) {
      return;
    }
    for (const [p, q] of keptParts(line, spans[i], finalView)) {
      const at = (v: number): Point => (s.level ? {x: v, y: s.across} : {x: s.across, y: v});
      kept.push(blackLine(at(p), at(q), line.widthPx, line.units, line.penColor ?? BORDER_PEN_COLOR));
    }
  });
  const messages = [notFour ? NOT_FOUR_REMOVE_MESSAGE : '', shared ? SHARED_SIDE_STAYS_MESSAGE : ''].filter(Boolean).join(' ');
  if (removes.length === 0 && marks.length === 0) {
    return {change: null, message: messages};
  }
  const lines = [...marks, ...kept];
  return {change: {kind: 'remove', points: real.map(p => p.point), lines, ...(removes.length > 0 ? {removes} : {}), ...(shapes.length > 0 ? {shapes} : {})}, message: messages};
}

/** The shape to keep of a panel with four straight sides (`KeptShape`), from the sides Border off measured. */
function keptShapeOf(walls: CellGrid, ps: FourSides): KeptShape {
  const found = {} as Record<Side, number>;
  const at = {} as Record<Side, number>;
  for (const side of SIDES) {
    const f = ps.sides[side];
    const flat = f.cut.found && f.cut.thickness > 0;
    found[side] = f.own ? f.own.widthPx : f.slant ? f.slant.widthPx : flat ? f.cut.thickness : 0;
    at[side] = (f.own ? spanOf(f.own)?.across : undefined) ?? (flat ? lineMiddle(f.cut) : f.cut.centre);
  }
  const widths = {} as Record<Side, number>;
  for (const side of SIDES) {
    const dim = (isLevel(side) ? walls.rows : walls.cols) * walls.cell;
    const onEdge = OUTWARD[side] < 0 ? ps.sides[side].cut.centre <= walls.cell : ps.sides[side].cut.centre >= dim - 1 - walls.cell;
    // A side with no border that is not on the page edge gets one as wide as the widest of the others when it goes back.
    widths[side] = found[side] || (onEdge ? 0 : Math.max(...SIDES.map(s => found[s])));
  }
  const corners: KeptShape['corners'] =
    ps.kind === 'quad'
      ? ps.quad.corners
      : [
          {x: at.left, y: at.top},
          {x: at.right, y: at.top},
          {x: at.right, y: at.bottom},
          {x: at.left, y: at.bottom},
        ];
  return {corners, widths};
}

/**
 * The sides of a spot that keeps some of its borders (TASK-0109), as `planRemove` reads a rectangle's, and the place inside
 * those borders as a panel. A side the spot has no border on lies on its rectangle's edge, with no thickness.
 */
function spotSides(walls: CellGrid, panel: SelectedPanel, ctx: PlanContext): {sides: PanelSides; inner: SelectedPanel} {
  const r = panel.bounds;
  const has = panel.has as Record<Side, boolean>;
  const middle = {x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2};
  /** The first empty cell inside a side, from its middle on the rectangle's edge: `borderAt` reaches only a few cells. */
  const inside = (side: Side): Point => {
    let p = {x: side === 'left' || side === 'right' ? r[side] : middle.x, y: side === 'top' || side === 'bottom' ? r[side] : middle.y};
    for (let k = 0; k < BORDER_MAX_CELLS; k++) {
      p = {x: p.x - STEP[side].dc * walls.cell, y: p.y - STEP[side].dr * walls.cell};
      const c = cellOf(walls, p);
      if (c && !walls.cells[c.row * walls.cols + c.col]) {
        break;
      }
    }
    return p;
  };
  const frameSides = {} as Record<Side, FrameSide>;
  for (const side of SIDES) {
    const m = has[side] ? measureBorder(walls, inside(side), side, ctx.ink ?? null, ctx.page?.userLines) : null;
    const near = !!m && Math.abs(m.centre - r[side]) <= 2 * walls.cell + m.thickness / 2;
    frameSides[side] = m && near ? {...m, found: true} : {centre: r[side], thickness: 0, found: false};
  }
  const rect = {left: frameSides.left.centre, top: frameSides.top.centre, right: frameSides.right.centre, bottom: frameSides.bottom.centre};
  const measured: Frame = {rect, sides: frameSides};
  const own = ownAlong(measured, ownLinesNow(ctx.changes, ctx.page));
  const frame = onOwnLines(measured, own);
  const b = frame.rect;
  const half = (side: Side) => Math.ceil(frame.sides[side].thickness / 2) + 1;
  const box = {left: b.left + half('left'), top: b.top + half('top'), right: b.right - half('right'), bottom: b.bottom - half('bottom')};
  const inner = {...borderlessPanel(walls, box, panel.point), emptyPage: false, has};
  const sides = {} as Record<Side, SideFacts>;
  for (const side of SIDES) {
    const level = isLevel(side);
    sides[side] = {
      side,
      level,
      lo: level ? b.left : b.top,
      hi: level ? b.right : b.bottom,
      cut: frame.sides[side],
      own: own[side] ?? null,
      slant: null,
      shared: sharedSide(walls, inner, frame, side),
    };
  }
  return {sides: {kind: 'rect', frame, sides}, inner};
}

/**
 * Puts one side back on each of these panels that lacks it (TASK-0109): a line of the chosen width and colour along the
 * spot's side, from the border at one end to the border at the other. Where a border stands at an end, the line's round end
 * reaches that border's outer edge; where none does, it ends at the spot's corner.
 */
export function planAddSide(walls: CellGrid, panels: SelectedPanel[], side: Side, options: LineOptions, ctx: PlanContext): {change: LineChange | null; message: string} {
  const lacking = panels.filter(p => p.spot && !p.has?.[side]);
  const level = isLevel(side);
  const lines = lacking.map(panel => {
    const {sides} = spotSides(walls, {...panel, has: panel.has ?? {top: false, right: false, bottom: false, left: false}}, ctx) as {sides: FourSides};
    const [low, high] = ENDS_OF[side].map(n => sides.sides[n]);
    const widths = [low, high].flatMap(f => (f.own ? [f.own.widthPx] : f.cut.found ? [f.cut.thickness] : []));
    const units = options.matchTemplate && widths.length > 0 ? penUnits(Math.round(Math.min(...widths))) : options.units;
    const w = units / PEN_UNITS_PER_PX;
    const across = panel.bounds[side];
    const end = (f: SideFacts, corner: number, dir: -1 | 1) => {
      if (f.own) {
        return endOnLine(spanOf(f.own)?.across ?? corner, f.own.widthPx, w, dir);
      }
      return f.cut.found ? endOnLine(lineMiddle(f.cut), Math.round(f.cut.thickness), w, dir) : corner;
    };
    const at = (v: number): Point => (level ? {x: v, y: across} : {x: across, y: v});
    const [lo, hi] = level ? [panel.bounds.left, panel.bounds.right] : [panel.bounds.top, panel.bounds.bottom];
    return blackLine(at(end(low, lo, -1)), at(end(high, hi, 1)), w, units, colourOf(options));
  });
  return lines.length === 0 ? {change: null, message: ''} : {change: {kind: 'style', points: lacking.map(p => p.point), lines}, message: ''};
}

/**
 * The borders that put a panel with a kept shape back (TASK-0117): a line of the chosen width and colour along each side of
 * the shape that has no border now; a side that lay on the page edge gets none. Its round end reaches the outer edge of the
 * border it meets at a corner. With "Same as template" each side gets the width it had.
 */
export function planBorderOn(panel: SelectedPanel, options: LineOptions): PlannedLine[] {
  const {corners, widths} = panel.shape as KeptShape;
  const [tl, tr, br, bl] = corners;
  const ends: Record<Side, [Point, Point]> = {top: [tl, tr], right: [tr, br], bottom: [bl, br], left: [tl, bl]};
  const drawn = (side: Side) => widths[side] > 0 && !panel.has?.[side];
  const unitsOf = (side: Side) => (options.matchTemplate ? penUnits(Math.max(THINNEST_BORDER_PX, Math.round(widths[side]))) : options.units);
  return SIDES.filter(drawn).map(side => {
    const [a, b] = ends[side];
    const u = vunit(vsub(b, a));
    const w = unitsOf(side) / PEN_UNITS_PER_PX;
    const end = (p: Point, met: Side, dir: -1 | 1): Point => {
      const widthPx = drawn(met) ? unitsOf(met) / PEN_UNITS_PER_PX : widths[met];
      if (!widthPx) {
        return p;
      }
      const past = dir * reachOver(u, w, {d: vsub(ends[met][1], ends[met][0]), widthPx});
      return {x: p.x + u.x * past, y: p.y + u.y * past};
    };
    const [low, high] = ENDS_OF[side];
    return blackLine(end(a, low, -1), end(b, high, 1), w, unitsOf(side), colourOf(options));
  });
}

/**
 * What Start again takes away: one change that takes away every line and white mark of this plugin on the ticked layers, and
 * every line the planned changes would add. Nothing of the template or of the user's own drawing is touched.
 */
function planRemoveAll(ctx: PlanContext): {change: LineChange | null; message: string} {
  const gone = removedPageLines(ctx.changes);
  const left = (l: OwnLine) => !gone.some(r => sameOwnLine(r, l));
  const onPage = [...(ctx.page?.lines ?? []), ...(ctx.page?.slanted ?? []), ...(ctx.page?.whites ?? [])].filter(left);
  const planned = plannedLines(ctx.changes).map((l): OwnLine => ({kind: 'planned', a: l.a, b: l.b, widthPx: l.widthPx, units: l.units, penColor: l.penColor, white: l.white}));
  const removes = [...onPage, ...planned];
  if (removes.length === 0) {
    const template = ctx.walls.cells.some(c => c === 1);
    return {change: null, message: NOTHING_DRAWN_MESSAGE + (template ? ' ' + TEMPLATE_PANELS_STAY_MESSAGE : '')};
  }
  return {change: {kind: 'remove', points: [], lines: [], removes, all: true}, message: ''};
}

/** What Remove takes the borders of: the selected panels, or every line and white mark of this plugin (Start again). */
export type RemoveWhat = 'selected' | 'all';

// ---- Border style: a new width and colour for borders already drawn (TASK-0040) --------------------------------------

/** The new width and colour the Border width and Border colour rows give the borders: `units` in the SDK's pen units, `penColor` a grey of the pen. */
export type BorderStyle = {units: number; penColor: number};

/** The middle pixel a line of this plugin on a measured border lies on, as `linePixels` counts: border pixels 932..940 give 936. */
function lineMiddle(cut: BorderCut): number {
  return Math.round(cut.centre - cut.thickness / 2) + Math.floor((Math.round(cut.thickness) - 1) / 2);
}

/**
 * What a drawn panel's borders look like now, side by side from the top clockwise, for the Border width and Border colour
 * rows (TASK-0061): the width in pen units and the pen colour. Null for what cannot be told: the colour of a border this plugin did
 * not draw, and its width when it was not measured to the pixel. A panel without four straight sides has only this plugin's
 * lines along it. `sidesOf`, when given, gives the panel's sides in place of measuring them, as the kept outlines do.
 */
export function borderStyles(walls: CellGrid, panel: SelectedPanel, ctx: PlanContext, sidesOf: SidesOf | null = null): {units: number | null; penColor: number | null}[] {
  const ofLine = (l: OwnLine) => ({units: l.units, penColor: l.penColor ?? BORDER_PEN_COLOR});
  const ps = panel.has ? spotSides(walls, panel, ctx).sides : sidesOf ? sidesOf(panel) : panelSides(walls, panel, ctx);
  if (ps.kind === 'other') {
    return ps.lines.map(ofLine);
  }
  return SIDES.flatMap((side): {units: number | null; penColor: number | null}[] => {
    const {own, cut} = ps.sides[side];
    if (own) {
      return [ofLine(own)];
    }
    return cut.found && cut.thickness > 0 ? [{units: cut.exact ? penUnits(Math.round(cut.thickness)) : null, penColor: null}] : [];
  });
}

/**
 * A new border style (TASK-0040): every side of each selected panel gets a line of the new width and colour.
 * - A side that is this plugin's line: the line is taken away and drawn again in the new style. Only the panel's stretch
 *   changes when the line runs on past its corners; the parts outside are planned again in the old style (`takeStretch`).
 * - A side that is a border of the template or of the user's own drawing: a white mark covers the border from corner to
 *   corner (`coverStretch`, `coverSlant` for a slanted one), then a new line lies on the border's middle.
 * - The new lines end on the middle of the new line across them at a corner, and their round ends reach its outer edge, so
 *   the corners stay closed and nothing stands out. On a border that stays they end as `endAtPixel` says.
 * A side shared with the panel next to it changes for both, once, and the message says so. A panel that has not got four
 * straight sides has only this plugin's lines along it restyled, and the message says so. When every side is a line of
 * this plugin that already has this width and colour, nothing is planned. `message` is the sentence, or ''.
 */
export function planStyle(walls: CellGrid, panels: SelectedPanel[], style: BorderStyle, ctx: PlanContext, facing: Point | null = null): {change: LineChange | null; message: string} {
  // A panel with sides off is restyled on the sides it has, and only on those (TASK-0109).
  const real = panels.filter(p => !p.emptyPage || keepsSides(p));
  if (real.length === 0) {
    return {change: null, message: SELECT_PANEL_FIRST_MESSAGE};
  }
  const w = style.units / PEN_UNITS_PER_PX;
  const newLine = (a: Point, b: Point) => blackLine(a, b, w, style.units, style.penColor);
  const sameStyle = (l: OwnLine) => l.units === style.units && (l.penColor ?? BORDER_PEN_COLOR) === style.penColor;
  let shared = false;
  let notFour = false;
  let changes = false;
  let anySide = false;
  const removes: OwnLine[] = [];
  const spans: [number, number][][] = [];
  const addRemove = (line: OwnLine, stretch: [number, number] | null) => {
    let i = removes.findIndex(r => sameOwnLine(r, line));
    if (i < 0) {
      removes.push(line);
      spans.push([]);
      i = removes.length - 1;
    }
    const s = spanOf(line);
    spans[i].push(stretch ?? (s ? [s.from, s.to] : [0, 0]));
  };
  /** The sides already restyled, so a side shared by two selected panels gets one new line. */
  const done: {level: boolean; across: number; lo: number; hi: number}[] = [];
  const seen = (level: boolean, across: number, lo: number, hi: number) =>
    done.some(d => d.level === level && Math.abs(d.across - across) <= OWN_SIDE_REACH_PX && d.lo < hi && lo < d.hi);
  /** White marks along slanted borders of the template or the user's drawing, and those borders. */
  const slantMarks: PlannedLine[] = [];
  const slants: QuadSide[] = [];
  const covers: {f: SideFacts; sides: Record<Side, SideFacts>; keeps: (n: Side) => boolean}[] = [];
  const blacks: PlannedLine[] = [];
  for (let panel of real) {
    const {has} = panel;
    let ps: PanelSides;
    if (has) {
      const spot = spotSides(walls, panel, ctx);
      [ps, panel] = [spot.sides, spot.inner];
    } else {
      ps = panelSides(walls, panel, ctx);
    }
    if (ps.kind === 'other') {
      notFour = true;
      anySide = anySide || ps.lines.length > 0;
      for (const l of ps.lines) {
        if (!sameStyle(l)) {
          changes = true;
          addRemove(l, null);
          blacks.push(newLine(l.a, l.b));
        }
      }
      continue;
    }
    const fours = ps;
    const at4 = panel;
    const sides = fours.sides;
    /**
     * The sides at whose corner a white mark along `side` must stop: a panel beside this one, which is not restyled too,
     * shares one of the two borders there, so the corner is also that panel's (TASK-0060).
     */
    const keeps = (side: Side) => {
      const other = (q: SelectedPanel | null) => q !== null && !real.some(p => cellIn(q.region, p.point));
      const known = ENDS_OF[side].filter(n => other(neighbourOver(walls, at4, fours, side, n)) || other(neighbourOver(walls, at4, fours, n, side)));
      return (n: Side) => known.includes(n);
    };
    anySide = true;
    // With `facing`, the middle of a gap, only the side of each panel that looks at it is restyled (TASK-0147).
    const {left, right, top, bottom} = at4.bounds;
    const toward = facing && (Math.min(Math.abs(facing.x - left), Math.abs(facing.x - right)) < Math.min(Math.abs(facing.y - top), Math.abs(facing.y - bottom))
      ? (facing.x > (left + right) / 2 ? 'right' : 'left')
      : facing.y > (top + bottom) / 2 ? 'bottom' : 'top');
    const meant = (side: Side) => (has?.[side] ?? true) && (!toward || side === toward);
    if (!SIDES.some(side => meant(side) && (!sides[side].own || !sameStyle(sides[side].own as OwnLine)))) {
      continue;
    }
    changes = true;
    for (const side of SIDES) {
      const f = sides[side];
      if (!meant(side)) {
        continue;
      }
      if (!f.own && (!f.cut.found || f.cut.thickness <= 0)) {
        continue;
      }
      if (ps.kind === 'quad') {
        // A panel with a slanted side: each side is drawn again from corner to corner of the panel.
        const q = ps.quad.sides[side];
        if (f.own) {
          addRemove(f.own, null);
          // An end at a corner of the panel goes on the corner: the new line of the side there is as wide.
          const line = f.own;
          const [from, to] = [line.a, line.b].map(p => {
            const corner = [q.a, q.b].find(c => Math.hypot(p.x - c.x, p.y - c.y) <= OWN_SIDE_REACH_PX + line.widthPx / 2);
            return corner && Math.hypot(p.x - corner.x, p.y - corner.y) > 1.5 ? corner : p;
          });
          blacks.push(newLine(from, to));
        } else {
          // Two panels that share a slanted border both have it as a side: one new line for both.
          const near = (p: Point, r: Point) => Math.hypot(p.x - r.x, p.y - r.y) <= 2 * OWN_SIDE_REACH_PX;
          if (f.slant && slants.some(r => sameSlant(q, r) && near(q.a, r.a) && near(q.b, r.b))) {
            continue;
          }
          shared = shared || f.shared;
          if (f.slant) {
            slants.push(q);
            slantMarks.push(...coverQuadSide(ps.quad, side, keeps(side), ctx.page));
          } else {
            covers.push({f, sides, keeps: keeps(side)});
          }
          // The new line ends on the corners: the new line of the side at each end is as wide.
          blacks.push(newLine(q.a, q.b));
        }
        continue;
      }
      const across = f.own ? (spanOf(f.own) as {across: number}).across : lineMiddle(f.cut);
      if (seen(f.level, across, f.lo, f.hi)) {
        continue;
      }
      done.push({level: f.level, across, lo: f.lo, hi: f.hi});
      shared = shared || f.shared;
      // The new line ends on the middle of the new line of each side at its ends, which is as wide.
      const [lowSide, highSide] = ENDS_OF[side];
      /** Where the side at one end lies across: its line's, its border's middle, or else the corner of the frame. */
      const acrossOf = (o: SideFacts, corner: number) => (o.own ? (spanOf(o.own)?.across ?? corner) : o.cut.found ? lineMiddle(o.cut) : corner);
      const lo = acrossOf(sides[lowSide], f.lo);
      const hi = acrossOf(sides[highSide], f.hi);
      const at = (v: number): Point => (f.level ? {x: v, y: across} : {x: across, y: v});
      if (f.own) {
        addRemove(f.own, [f.lo, f.hi]);
      } else {
        covers.push({f, sides, keeps: keeps(side)});
      }
      blacks.push(newLine(at(lo), at(hi)));
    }
  }
  const messages = [notFour ? NOT_FOUR_STYLE_MESSAGE : '', shared ? SHARED_SIDE_STYLE_MESSAGE : ''].filter(Boolean).join(' ');
  if (!changes) {
    return {change: null, message: anySide ? SAME_STYLE_MESSAGE : messages};
  }
  // White marks over the old borders of the template or the user's drawing, from the outer edge of one old border at a
  // corner to the outer edge of the other. Where the border runs on past that corner, the mark stops there.
  const view = coverView(walls, ctx, removes);
  const marks: PlannedLine[] = [...slantMarks];
  for (const {f, sides, keeps} of covers) {
    const {level, cut} = f;
    const [lowSide, highSide] = ENDS_OF[f.side];
    if (sides[lowSide].slant || sides[highSide].slant ? [lowSide, highSide].some(keeps) : keeps(lowSide) && keeps(highSide)) {
      marks.push(...coverFlat(f, cut, sides, keeps, view));
      continue;
    }
    const r0 = Math.round(cut.centre - cut.thickness / 2);
    const r1 = Math.round(cut.centre + cut.thickness / 2) - 1;
    const dark = (along: number) => {
      for (let row = r0; row <= r1; row++) {
        if (level ? view.ink(along, row) : view.ink(row, along)) {
          return true;
        }
      }
      return false;
    };
    const endOf = (n: Side, dir: -1 | 1): CoverEnd => {
      const near = Math.round(dir < 0 ? f.lo : f.hi);
      const [p0, p1] = endPixels(sides[n], level, cut) ?? [near, near];
      if (keeps(n)) {
        return {stop: dir < 0 ? p1 : p0};
      }
      const outer = dir < 0 ? p0 : p1;
      return dark(outer + dir) ? {stop: outer + dir} : {clear: outer};
    };
    marks.push(...coverStretch(level, cut, [endOf(lowSide, -1), endOf(highSide, 1)]));
  }
  // The parts of this plugin's lines outside the panels restyled keep their old style.
  const kept: PlannedLine[] = [];
  removes.forEach((line, i) => {
    const s = spanOf(line);
    if (!s) {
      return;
    }
    for (const [p, q] of outsideParts(s, spans[i])) {
      const at = (v: number): Point => (s.level ? {x: v, y: s.across} : {x: s.across, y: v});
      // A part ends on the side across that is drawn again in the new width.
      const [a, b] = [p > s.from ? endOnLine(p, w, line.widthPx, -1) : p, q < s.to ? endOnLine(q, w, line.widthPx, 1) : q];
      kept.push(blackLine(at(a), at(b), line.widthPx, line.units, line.penColor ?? BORDER_PEN_COLOR));
    }
  });
  const lines = [...marks, ...kept, ...blacks];
  return {change: {kind: 'style', points: real.map(p => p.point), lines, ...(removes.length > 0 ? {removes} : {})}, message: messages};
}

// ---- Border style of one planned line: the two borders of its gap (TASK-0088) -----------------------------------------

/** A held planned line as a new style takes it: where its middle meets the borders at its two ends, and its gap in page pixels. */
export type CutBorders = {ends: [Point, Point]; gap: number};

/**
 * This plugin's black lines along the borders a planned line made, on the two sides of its gap (one border for a gap of 0),
 * between the line's two ends. Each comes with the stretch of it that lies between the ends, `from` nearer `ends[0]`. A
 * line lies along a border when both its end points lie within a few pixels of the border's middle line.
 */
export function cutBorderLines(cut: CutBorders, ctx: PlanContext): {line: OwnLine; from: Point; to: Point}[] {
  const [p, q] = cut.ends;
  const length = Math.hypot(q.x - p.x, q.y - p.y);
  if (length < 1) {
    return [];
  }
  const u = {x: (q.x - p.x) / length, y: (q.y - p.y) / length};
  const along = (r: Point) => (r.x - p.x) * u.x + (r.y - p.y) * u.y;
  const across = (r: Point) => (r.y - p.y) * u.x - (r.x - p.x) * u.y;
  const offsets = cut.gap > 0 ? [-cut.gap / 2, cut.gap / 2] : [0];
  // Near enough to tell the two borders of the narrowest gap apart.
  const reach = Math.max(1.5, Math.min(OWN_SIDE_REACH_PX / 2, cut.gap / 4));
  const out: {line: OwnLine; from: Point; to: Point}[] = [];
  for (const line of ownLinesNow(ctx.changes, ctx.page)) {
    if (line.white || !offsets.some(o => Math.abs(across(line.a) - o) <= reach && Math.abs(across(line.b) - o) <= reach)) {
      continue;
    }
    const ta = along(line.a);
    const tb = along(line.b);
    const lo = Math.max(Math.min(ta, tb), 0);
    const hi = Math.min(Math.max(ta, tb), length);
    if (hi - lo < 1) {
      continue;
    }
    const at = (t: number): Point => {
      const s = tb === ta ? 0 : (t - ta) / (tb - ta);
      return {x: line.a.x + (line.b.x - line.a.x) * s, y: line.a.y + (line.b.y - line.a.y) * s};
    };
    out.push({line, from: at(lo), to: at(hi)});
  }
  return out;
}

/**
 * A new border style for the borders a held planned line made (TASK-0088): each line of this plugin along them
 * (`cutBorderLines`) is taken away and its stretch between the line's ends drawn again in the new width and colour, each
 * round end reaching as far as the old one did. A part of it past those ends is planned again as it was. Nothing else changes, also not the other
 * lines the same request drew. When every such line has this width and colour already, nothing is planned.
 */
export function planLineStyle(cut: CutBorders, style: BorderStyle, ctx: PlanContext): {change: LineChange | null; message: string} {
  // The two borders of a gap narrower than the width plus GAP_BORDER_ROOM_PX would touch, as `gapTooNarrow` says for a cut.
  if (cut.gap !== 0 && cut.gap < style.units / PEN_UNITS_PER_PX + GAP_BORDER_ROOM_PX) {
    return {change: null, message: GAP_TOO_NARROW_MESSAGE};
  }
  const found = cutBorderLines(cut, ctx);
  const sameStyle = (l: OwnLine) => l.units === style.units && (l.penColor ?? BORDER_PEN_COLOR) === style.penColor;
  const changing = found.filter(f => !sameStyle(f.line));
  if (changing.length === 0) {
    return {change: null, message: found.length > 0 ? SAME_STYLE_MESSAGE : ''};
  }
  const w = style.units / PEN_UNITS_PER_PX;
  const removes: OwnLine[] = [];
  const lines: PlannedLine[] = [];
  for (const {line, from: p0, to: p1} of changing) {
    const s = spanOf(line);
    // A line ends a little before or past the middle of a border of another width: that is still its own end.
    const ownEnd = (p: Point) => [line.a, line.b].find(q => Math.hypot(q.x - p.x, q.y - p.y) <= OWN_SIDE_REACH_PX) ?? null;
    const [from, to] = [ownEnd(p0) ?? p0, ownEnd(p1) ?? p1];
    const u = vunit(vsub(to, from));
    /** The new end that reaches as far as the old one: along a slanted line, seen across the border it most likely meets. */
    const again = (p: Point, dir: 1 | -1): Point => {
      if (!ownEnd(p)) {
        return p;
      }
      if (s) {
        return s.level ? {x: endOnLine(p.x, line.widthPx, w, dir * u.x), y: p.y} : {x: p.x, y: endOnLine(p.y, line.widthPx, w, dir * u.y)};
      }
      return vadd(p, vmul(u, (dir * (line.widthPx - w)) / 2 / Math.max(Math.abs(u.x), Math.abs(u.y))));
    };
    if (s) {
      const taken = takeStretch(line, s.level ? from.x : from.y, s.level ? to.x : to.y);
      removes.push(...taken.removes);
      lines.push(...taken.lines);
    } else {
      // A slanted line goes whole; its parts past the ends are drawn again as they were.
      removes.push(line);
      const [near, far] = Math.hypot(line.a.x - from.x, line.a.y - from.y) <= Math.hypot(line.b.x - from.x, line.b.y - from.y) ? [line.a, line.b] : [line.b, line.a];
      for (const [a, b] of [
        [near, from],
        [to, far],
      ] as const) {
        if (Math.hypot(b.x - a.x, b.y - a.y) >= 1) {
          lines.push(blackLine(a, b, line.widthPx, line.units, line.penColor ?? BORDER_PEN_COLOR));
        }
      }
    }
    lines.push(blackLine(again(from, -1), again(to, 1), w, style.units, style.penColor));
  }
  return {change: {kind: 'style', points: [], lines, removes}, message: ''};
}

// ---- Moving a border, and pushing a side to the page edge (TASK-0041, TASK-0042) --------------------------------------

/** Which way a side faces: -1 towards lower page coordinates (the top and the left), 1 towards higher ones. */
const OUTWARD: Record<Side, -1 | 1> = {top: -1, left: -1, bottom: 1, right: 1};
/** How far apart `planMoveBorder` looks for a border that runs on past a corner. */
const RUN_ON_STEP_PX = 4;

/** What a moved border takes away and draws: this plugin's lines it takes away, white marks, new black lines. */
type Pieces = {removes: OwnLine[]; marks: PlannedLine[]; blacks: PlannedLine[]};

function takeAway(out: Pieces, line: OwnLine): void {
  if (!out.removes.some(r => sameOwnLine(r, line))) {
    out.removes.push(line);
  }
}

/** The pixels across a level or upright side's border, first and last: its line's or its measured border's. Null with none, or for a slanted side. */
function borderPixels(f: SideFacts): [number, number] | null {
  if (f.slant) {
    return null;
  }
  if (f.own) {
    return sidePixels(f.own, f.cut);
  }
  return f.cut.found && f.cut.thickness > 0 ? sidePixels(null, f.cut) : null;
}

/**
 * Where a line `widthPx` wide that ends at a panel's corner is drawn again: its round end reaches the outer pixel of the side
 * `a` across it there (`endAtPixel`), also when the old line ended elsewhere, as lines drawn before TASK-0100 do. `end` is
 * the old line's end and `corner` the panel's corner; the end stays as it was when it lies away from the corner or when the
 * side is slanted, has no border or is only measured on the cells.
 */
function endOnSide(end: number, corner: number, a: SideFacts, widthPx: number, dir: -1 | 1): number {
  const px = a.own || a.cut.exact ? borderPixels(a) : null;
  return px && Math.abs(end - corner) <= OWN_SIDE_REACH_PX ? endAtPixel(px[dir < 0 ? 0 : 1], widthPx, dir) : end;
}

/** How wide a side's border is: its line's width, its measured thickness, or 0 with none. */
function borderWidth(f: SideFacts): number {
  return f.own ? f.own.widthPx : f.cut.found ? f.cut.thickness : 0;
}

/** Where a level or upright side's border lies across it: its line's place, or the border's middle pixel. */
function borderLine(f: SideFacts): number {
  const s = f.own ? spanOf(f.own) : null;
  if (s) {
    return s.across;
  }
  return f.cut.found && f.cut.thickness > 0 ? lineMiddle(f.cut) : f.cut.centre;
}

/** The style of one of this plugin's lines, to draw it again: width in pixels, pen units, colour. */
function styleOf(l: OwnLine): [number, number, number] {
  return [l.widthPx, l.units, l.penColor ?? BORDER_PEN_COLOR];
}

/**
 * The panel finders given for walls that answer one cell at a time, such as the walls of kept outlines: the panel finder
 * cannot fill those, so the panels on them are looked up by the finder given (`findPanelsBy`).
 */
const findersOf = new WeakMap<CellGrid, PanelFinder>();

/** Looks the panels on these walls up with this finder from now on, in place of filling the walls. */
export function findPanelsBy(walls: CellGrid, finder: PanelFinder): void {
  findersOf.set(walls, finder);
}

/** The panel finder given for these walls (`findPanelsBy`); undefined when the panels on them are filled. */
export function panelFinderOf(walls: CellGrid): PanelFinder | undefined {
  return findersOf.get(walls);
}

/**
 * Runs `work` with the panels on these walls looked up by `finder` (filled when it is undefined), then gives the walls back
 * the finder they had. A measuring put off until something asks for it looks panels up as it would have when it was put off.
 */
export function withPanelFinder<T>(walls: CellGrid, finder: PanelFinder | undefined, work: () => T): T {
  const was = findersOf.get(walls);
  const use = (f: PanelFinder | undefined) => (f ? findersOf.set(walls, f) : findersOf.delete(walls));
  use(finder);
  try {
    return work();
  } finally {
    use(was);
  }
}

/** The panel the finder sees at a page point, as a selected panel; null when there is none. */
function panelThere(walls: CellGrid, p: Point): SelectedPanel | null {
  const by = findersOf.get(walls);
  const found = by ? by(p) : findPanel(walls, p);
  return found.kind === 'panel' ? {point: p, region: found.region, bounds: found.bounds, rects: found.rects, emptyPage: false} : null;
}

const holds = (outer: Rect, inner: Rect) => outer.left <= inner.left && outer.top <= inner.top && outer.right >= inner.right && outer.bottom >= inner.bottom;

/** A panel at a page point other than this one, and other than a space that runs round it (the gaps inside a frame). */
function otherPanel(walls: CellGrid, panel: SelectedPanel, p: Point): SelectedPanel | null {
  const q = panelThere(walls, p);
  return q && !cellIn(q.region, panel.point) && !holds(q.bounds, coreBounds(panel)) ? q : null;
}

/**
 * The panel across a side of a panel (TASK-0041), looked for on the middle of the side: right past the side's border (the
 * two then share it), or past a gap of at most GAP_RUN_MAX_PX and the next border. Null when no panel lies across.
 */
function panelAcross(walls: CellGrid, panel: SelectedPanel, f: SideFacts): {panel: SelectedPanel; shared: boolean} | null {
  const o = OUTWARD[f.side];
  const along = (f.lo + f.hi) / 2;
  const at = (across: number): Point => (f.level ? {x: along, y: across} : {x: across, y: along});
  const wallAt = (across: number): boolean | null => {
    const c = cellOf(walls, at(across));
    return c ? walls.cells[c.row * walls.cols + c.col] === 1 : null;
  };
  let across = f.cut.centre;
  for (let k = 0; k <= BORDER_MAX_CELLS + 1 && wallAt(across) === true; k++) {
    across += o * walls.cell;
  }
  if (wallAt(across) !== false) {
    return null;
  }
  // A space right past the border is the panel across, which shares the border, unless it is as narrow as a gap and a
  // panel lies past it: the gap between two panels, closed at its ends by borders that run across it.
  // It is measured straight across, since the box round a slanted gap is wider than the gap.
  const right = otherPanel(walls, panel, at(across));
  let run = 0;
  while (run <= GAP_RUN_MAX_PX && wallAt(across + o * run) === false) {
    run += walls.cell;
  }
  const narrow = right !== null && run <= GAP_RUN_MAX_PX;
  if (right && !narrow) {
    return {panel: right, shared: true};
  }
  const asShared = right ? {panel: right, shared: true} : null;
  for (let d = 0; d <= GAP_RUN_MAX_PX && wallAt(across) === false; d += walls.cell) {
    across += o * walls.cell;
  }
  if (wallAt(across) !== true) {
    return asShared;
  }
  for (let k = 0; k <= BORDER_MAX_CELLS + 1 && wallAt(across) === true; k++) {
    across += o * walls.cell;
  }
  if (wallAt(across) !== false) {
    return asShared;
  }
  const q = otherPanel(walls, panel, at(across));
  return q ? {panel: q, shared: false} : asShared;
}

/** How far from a corner `neighbourOver` looks along a side, in page pixels: past the border at the corner, inside a panel. */
const CORNER_PROBE_PX = 24;

/**
 * The panel that shares a side's border with this panel, with no gap (TASK-0060): looked for near the side's corner with
 * the side `near`, then at its middle. White on that border, or on the part of `near`'s border that runs on past it, would
 * leave that panel open. Null when no panel shares it.
 */
function neighbourOver(walls: CellGrid, panel: SelectedPanel, ps: FourSides, side: Side, near: Side): SelectedPanel | null {
  const f = ps.sides[side];
  if (!f.cut.found && !f.own) {
    return null;
  }
  const quad = ps.kind === 'quad' ? ps.quad : null;
  const straight = (v: number): Point => (f.level ? {x: v, y: f.cut.centre} : {x: f.cut.centre, y: v});
  const [a, b] = quad ? [quad.sides[side].a, quad.sides[side].b] : [straight(f.lo), straight(f.hi)];
  const [corner, far] = ENDS_OF[side][0] === near ? [a, b] : [b, a];
  const share = Math.min(0.5, CORNER_PROBE_PX / Math.max(1, Math.hypot(far.x - corner.x, far.y - corner.y)));
  const out = quad ? outOf(quad, side) : undefined;
  return sharesBorderAt(walls, panel, side, lerp(corner, far, share), out) ?? sharesBorderAt(walls, panel, side, lerp(corner, far, 0.5), out);
}

/** True when the page is dark on the middle row of a level or upright border at every one of these places along it. */
function darkOnBorder(view: CoverView, f: SideFacts, places: number[]): boolean {
  const row = Math.round(borderLine(f));
  return places.every(v => (f.level ? view.ink(Math.round(v), row) : view.ink(row, Math.round(v))));
}

/**
 * Where a white mark along a border ends where the border itself ends (its last pixel `last`, going in direction `dir`):
 * it clears the border to its end and may reach past it (`clear`), unless something dark lies within WHITE_MARK_PAD_PX
 * past the end, which it then stops before (`stop`).
 */
function endBeyond(view: CoverView, level: boolean, border: BorderCut, last: number, dir: -1 | 1): CoverEnd {
  const r0 = Math.round(border.centre - border.thickness / 2);
  const r1 = Math.round(border.centre + border.thickness / 2) - 1;
  for (let k = 1; k <= WHITE_MARK_PAD_PX; k++) {
    const pos = last + dir * k;
    for (let row = r0 - WHITE_MARK_PAD_PX; row <= r1 + WHITE_MARK_PAD_PX; row++) {
      if (level ? view.ink(pos, row) : view.ink(row, pos)) {
        return {stop: pos};
      }
    }
  }
  return {clear: last};
}

/** How far a corner of a level or upright side slides along it when the side moves `d` across: 0 beside a level or upright side, the slant's share beside a slanted line. */
function cornerSlide(a: SideFacts, level: boolean, d: number): number {
  if (!a.slant) {
    return 0;
  }
  const {x, y} = vsub(a.slant.b, a.slant.a);
  const [dAcross, dAlong] = level ? [y, x] : [x, y];
  return Math.abs(dAcross) < 1e-9 ? 0 : (d * dAlong) / dAcross;
}

/** A slanted line's two ends: the one nearer the side that faces `o` first. */
function nearEndFirst(l: {a: Point; b: Point}, level: boolean, o: -1 | 1): [Point, Point] {
  const acrossOf = (p: Point) => (level ? p.y : p.x);
  return o * (acrossOf(l.a) - acrossOf(l.b)) > 0 ? [l.a, l.b] : [l.b, l.a];
}

/**
 * The side that moves with a border (TASK-0041): side `fs` of a panel moves `d` page pixels across it.
 * - This plugin's line is taken away and drawn again there, its ends sliding along slanted sides beside it; where it runs
 *   on past the panel's corners, the rest is drawn again where it was.
 * - A border of the template or of the user's drawing gets a white mark along it (`coverStretch`), which stops before the
 *   sides beside it (`walkBorder`), and a black line as wide as it on the same pixels moved `d` (`continuation`), from the
 *   outer edge of the side at one end to the outer edge of the other (`endAtPixel`), so the corners stay closed.
 */
function moveFacing(view: CoverView, sides: Record<Side, SideFacts>, fs: Side, d: number, out: Pieces): void {
  const f = sides[fs];
  const [lowSide, highSide] = ENDS_OF[fs];
  const lo = sides[lowSide];
  const hi = sides[highSide];
  const at = (along: number, across: number): Point => (f.level ? {x: along, y: across} : {x: across, y: along});
  const slideLo = cornerSlide(lo, f.level, d);
  const slideHi = cornerSlide(hi, f.level, d);
  if (f.own) {
    const s = spanOf(f.own) as Span;
    const style = styleOf(f.own);
    takeAway(out, f.own);
    const lowRuns = s.from < f.lo - OWN_SIDE_REACH_PX;
    const highRuns = s.to > f.hi + OWN_SIDE_REACH_PX;
    if (lowRuns) {
      out.blacks.push(blackLine(at(s.from, s.across), at(endOnSide(f.lo, f.lo, lo, style[0], 1), s.across), ...style));
    }
    if (highRuns) {
      out.blacks.push(blackLine(at(endOnSide(f.hi, f.hi, hi, style[0], -1), s.across), at(s.to, s.across), ...style));
    }
    // The rests above stay as they were; the line at the new place is a new border, at least 4 px wide (TASK-0045).
    const moved = newStyleOf(f.own);
    const [from, to] = [endOnSide(lowRuns ? f.lo : s.from, f.lo, lo, moved[0], -1), endOnSide(highRuns ? f.hi : s.to, f.hi, hi, moved[0], 1)];
    out.blacks.push(blackLine(at(from + slideLo, s.across + d), at(to + slideHi, s.across + d), ...moved));
    return;
  }
  const foreign = (a: SideFacts) => a.slant !== null && !a.own;
  if (foreign(lo) || foreign(hi)) {
    // Beside a slanted border of the template or the user's drawing: that border keeps its pixels here (`moveAdjoining`).
    const mid = lineMiddle(f.cut);
    const end = (a: SideFacts, corner: number): SlantEnd => ({corner: at(corner, mid), next: acrossSide(a), stays: !a.own});
    out.marks.push(...coverSlant(flatBorder(f, f.cut), [end(lo, f.lo), end(hi, f.hi)]));
  } else {
    const ends = [lo, hi].map((a, i) => {
      const dir: -1 | 1 = i === 0 ? -1 : 1;
      const px = borderPixels(a);
      const start = px ? (dir < 0 ? px[1] : px[0]) : Math.round(dir < 0 ? f.lo : f.hi);
      return walkBorder(view, f.level, f.cut, start, dir);
    }) as [CoverEnd, CoverEnd];
    out.marks.push(...coverStretch(f.level, f.cut, ends));
  }
  const c = continuation(f.cut);
  const pxLo = borderPixels(lo);
  const pxHi = borderPixels(hi);
  /** How far past its corner the line goes beside a slanted side. */
  const past = (a: SideFacts) => {
    const next = acrossOfSide(a);
    return next ? reachOver(at(1, 0), c.widthPx, next) : 0;
  };
  const from = pxLo ? endAtPixel(pxLo[0], c.widthPx, -1) : Math.round(f.lo + slideLo - past(lo));
  const to = pxHi ? endAtPixel(pxHi[1], c.widthPx, 1) : Math.round(f.hi + slideHi + past(hi));
  out.blacks.push(blackLine(at(from, c.at + d), at(to, c.at + d), c.widthPx, c.units));
}

/**
 * The two sides that end at the moving side (TASK-0041): each gets longer or shorter by `d` at that end.
 * - This plugin's line: taken away and drawn again to the new place; a slanted line keeps its slant.
 * - A border of the template or of the user's drawing that must get longer: a black line on its own pixels from the old
 *   corner to the new one (`continuation`).
 * - Such a border that must get shorter: a white mark over the part past the new place, which stops before the moved
 *   side's new line and clears the border to its end on the other side (`endBeyond`). A slanted border of theirs gets the
 *   same along its slant (`coverSlant`).
 * A side for which `stays` is true runs on across the gap as one line, or on past the panel, and is left as it is. So is a
 * side that must get shorter and that a panel beside this one shares (`shares`): that panel would be left open (TASK-0060).
 */
function moveAdjoining(view: CoverView, sides: Record<Side, SideFacts>, fs: Side, d: number, out: Pieces, stays: (side: Side) => boolean, shares: (side: Side) => boolean): void {
  const f = sides[fs];
  const o = OUTWARD[fs];
  const grows = d * o > 0;
  const fpx = borderPixels(f);
  for (const side of ENDS_OF[fs]) {
    if (stays(side) || (!grows && shares(side))) {
      continue;
    }
    const a = sides[side];
    const at = (along: number, across: number): Point => (a.level ? {x: along, y: across} : {x: across, y: along});
    if (a.own) {
      const s = spanOf(a.own);
      // Drawn again longer or shorter: a new border, at least 4 px wide (TASK-0045).
      const style = newStyleOf(a.own);
      if (s) {
        const near = o > 0 ? s.to : s.from;
        const corner = o > 0 ? a.hi : a.lo;
        if (o * (near - corner) > OWN_SIDE_REACH_PX + borderWidth(f)) {
          // The line runs on past the panel's corner: it stays.
          continue;
        }
        takeAway(out, a.own);
        const [low, high] = o < 0 ? [f, sides[OPPOSITE[fs]]] : [sides[OPPOSITE[fs]], f];
        const from = endOnSide(s.from, a.lo, low, style[0], -1) + (o < 0 ? d : 0);
        const to = endOnSide(s.to, a.hi, high, style[0], 1) + (o > 0 ? d : 0);
        if (to - from >= 1) {
          out.blacks.push(blackLine(at(from, s.across), at(to, s.across), ...style));
        }
      } else {
        takeAway(out, a.own);
        const [nearP, farP] = nearEndFirst(a.own, f.level, o);
        const dir = vsub(nearP, farP);
        const dAcross = f.level ? dir.y : dir.x;
        out.blacks.push(blackLine(farP, vadd(nearP, vmul(dir, d / dAcross)), ...style));
      }
      continue;
    }
    if (!a.cut.found || a.cut.thickness <= 0 || !fpx) {
      continue;
    }
    if (a.slant) {
      const [nearP, farP] = nearEndFirst(a.slant, f.level, o);
      const u = vunit(vsub(nearP, farP));
      const corner = vadd(nearP, vmul(u, d / (f.level ? u.y : u.x)));
      const next = acrossOfSide(f);
      if (grows) {
        const px = Math.max(THINNEST_BORDER_PX, Math.round(a.slant.widthPx));
        out.blacks.push(blackLine(vsub(nearP, vmul(u, JOIN_OVERLAP_PX)), next ? vadd(corner, vmul(u, reachOver(u, px, next))) : corner, px, penUnits(px)));
      } else {
        out.marks.push(...coverSlant({...a.slant, ends: false}, [{corner, next: acrossSide(f, d), stays: true}, {corner: nearP, next: acrossSide(f), stays: false}]));
      }
      continue;
    }
    const outer = o > 0 ? fpx[1] : fpx[0];
    const inner = o > 0 ? fpx[0] : fpx[1];
    if (grows) {
      const c = continuation(a.cut);
      out.blacks.push(blackLine(at(inner, c.at), at(endAtPixel(outer + d, c.widthPx, o), c.at), c.widthPx, c.units));
    } else {
      const ends: [CoverEnd, CoverEnd] =
        o > 0 ? [{stop: outer + d}, endBeyond(view, a.level, a.cut, outer, 1)] : [endBeyond(view, a.level, a.cut, outer, -1), {stop: outer + d}];
      out.marks.push(...coverStretch(a.level, a.cut, ends));
    }
  }
}

type FourSides = Exclude<PanelSides, {kind: 'other'}>;
/** A selected panel ready to have a border moved: its sides, and the panel across the chosen side with its sides, or a sentence. */
type MoveSetup = {panel: SelectedPanel; ps: FourSides; across: {panel: SelectedPanel; ps: FourSides; shared: boolean} | null} | {message: string};

function moveSetup(walls: CellGrid, panels: SelectedPanel[], side: Side, ctx: PlanContext): MoveSetup {
  const panel = panels.find(p => !p.emptyPage);
  if (!panel) {
    return {message: SELECT_PANEL_FIRST_MESSAGE};
  }
  const ps = panelSides(walls, panel, ctx);
  if (ps.kind === 'other') {
    return {message: ps.problem === 'not-measured' ? SLANTED_NOT_OWN_MESSAGE : MOVE_NOT_FOUR_MESSAGE};
  }
  const f = ps.sides[side];
  if (f.slant) {
    return {message: MOVE_SLANTED_SIDE_MESSAGE};
  }
  if (!borderPixels(f)) {
    return {message: MOVE_NO_BORDER_MESSAGE};
  }
  const q = panelAcross(walls, panel, f);
  if (!q) {
    return {panel, ps, across: null};
  }
  const qs = panelSides(walls, q.panel, ctx);
  if (qs.kind === 'other') {
    return {message: MOVE_ACROSS_NOT_FOUR_MESSAGE};
  }
  const g = qs.sides[OPPOSITE[side]];
  if (g.slant) {
    return {message: MOVE_SLANTED_SIDE_MESSAGE};
  }
  if (!borderPixels(g) || Math.abs(g.lo - f.lo) > OWN_SIDE_REACH_PX || Math.abs(g.hi - f.hi) > OWN_SIDE_REACH_PX) {
    return {message: MOVE_NOT_ALONE_MESSAGE};
  }
  return {panel, ps, across: {panel: q.panel, ps: qs, shared: q.shared}};
}

/** A panel of a run, with its sides. */
type RunPanel = {panel: SelectedPanel; ps: FourSides};
/**
 * The panels on the two sides of one border that reach together from one place to another (TASK-0173): `near` on the side
 * of the chosen panel, which is the first of them, `far` across the gap, its first the one the chosen panel's side leads
 * to. `lo` and `hi` are the outer ends along the border, the same on both sides.
 */
type BorderRun = {near: RunPanel[]; far: RunPanel[]; shared: boolean; lo: number; hi: number};

/**
 * The run of panels along one side of a panel (TASK-0173): every panel across the side, then every panel across those back,
 * and so on until no more join. A panel whose side lies on another line is not part of it. Null when the two sides do not
 * end at the same places, when a side that would move is slanted or has no border, or when no panel lies across.
 */
function borderRun(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext, slants: boolean = false): BorderRun | null {
  const first = panelSides(walls, panel, ctx);
  /** True for a side the run can have: a level or upright border, or with `slants` a slanted one too. */
  const can = (f: SideFacts) => (f.slant ? slants : borderPixels(f) !== null);
  if (first.kind === 'other' || !can(first.sides[side])) {
    return null;
  }
  const opp = OPPOSITE[side];
  const near: RunPanel[] = [{panel, ps: first}];
  const far: RunPanel[] = [];
  let shared = false;
  const known = (group: RunPanel[], q: SelectedPanel) => group.some(x => cellIn(x.panel.region, q.point) || cellIn(q.region, x.panel.point));
  for (let i = 0, j = 0; i < near.length || j < far.length; ) {
    const fromNear = i < near.length;
    const {panel: from, ps} = fromNear ? near[i++] : far[j++];
    const [facing, into, group] = fromNear ? [side, opp, far] : [opp, side, near];
    const f = ps.sides[facing];
    for (let along = f.lo + BEYOND_STEP_PX; along < f.hi; along += BEYOND_STEP_PX) {
      // A slanted side lies elsewhere at each place along it.
      const found = panelAcross(walls, from, {...f, lo: along, hi: along, ...(f.slant ? {cut: {...f.cut, centre: facingAt(f, along)}} : {})});
      if (!found) {
        continue;
      }
      const q = found.panel;
      // On past this panel: each look is a panel search.
      along = Math.max(along, f.level ? q.bounds.right : q.bounds.bottom);
      if (known(group, q)) {
        continue;
      }
      const qs = panelSides(walls, q, ctx);
      if (qs.kind === 'other') {
        continue;
      }
      const g = qs.sides[into];
      // On one line with the sides found already: asked of the one nearest along the border.
      const middle = (x: SideFacts) => (x.lo + x.hi) / 2;
      const line = group.map(x => x.ps.sides[into]).sort((a, b) => Math.abs(middle(a) - middle(g)) - Math.abs(middle(b) - middle(g)))[0];
      if (!can(g) || (line && [g.lo, g.hi].some(v => Math.abs(facingAt(g, v) - facingAt(line, v)) > OWN_SIDE_REACH_PX))) {
        continue;
      }
      shared = shared || found.shared;
      group.push({panel: q, ps: qs});
    }
  }
  if (far.length === 0) {
    return null;
  }
  const ends = (group: RunPanel[], s: Side) => [Math.min(...group.map(x => x.ps.sides[s].lo)), Math.max(...group.map(x => x.ps.sides[s].hi))];
  const [a, b] = [ends(near, side), ends(far, opp)];
  if (Math.abs(a[0] - b[0]) > OWN_SIDE_REACH_PX || Math.abs(a[1] - b[1]) > OWN_SIDE_REACH_PX) {
    return null;
  }
  return {near, far, shared, lo: Math.min(a[0], b[0]), hi: Math.max(a[1], b[1])};
}

/**
 * The run that a move of this side takes, when it is not one panel facing one panel as long (TASK-0173): the panel across
 * the middle of the side is longer or shorter, or panels that together are as long as the side lie across it. Null when
 * the move is the ordinary one, or cannot be a run.
 */
function runFor(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext, setup: MoveSetup = moveSetup(walls, [panel], side, ctx)): BorderRun | null {  if ('message' in setup) {
    return setup.message === MOVE_NOT_ALONE_MESSAGE ? borderRun(walls, panel, side, ctx) : null;
  }
  return !setup.across && besideShorter(walls, setup.panel, setup.ps.sides[side]) ? borderRun(walls, panel, side, ctx) : null;
}

/** Where a side's border lies across it at a place along it, slanted or not. */
function facingAt(f: SideFacts, along: number): number {
  return f.slant ? acrossLineAt(f.slant, f.level, along) : borderLine(f);
}

/**
 * The run of a border that has a slanted side or not: the run a move takes (`runFor`), or for a slanted border the panels on
 * its two sides when they are more than one facing one. Null otherwise.
 */
function anyRun(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext): BorderRun | null {
  const setup = moveSetup(walls, [panel], side, ctx);
  if ('message' in setup && setup.message === MOVE_SLANTED_SIDE_MESSAGE) {
    const run = borderRun(walls, panel, side, ctx, true);
    return run && run.near.length + run.far.length > 2 ? run : null;
  }
  return runFor(walls, panel, side, ctx, setup);
}

/** The run that a slant of this side takes: one with several panels on a side. Null when one panel faces one, or none. */
function slantRun(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext): BorderRun | null {
  const run = anyRun(walls, panel, side, ctx);
  return run && run.near.length + run.far.length > 2 ? run : null;
}

/** True for a panel of a run whose side at an end of the border is slanted: such a border gets no slant. */
const slantedBeside = (run: BorderRun, side: Side): boolean =>
  [...run.near.map(x => ({...x, fs: side})), ...run.far.map(x => ({...x, fs: OPPOSITE[side]}))].some(({ps, fs}) => ENDS_OF[fs].some(n => ps.sides[n].slant));

/**
 * For a border with several panels on a side, why it cannot get another slant, or '' when it can; null for any other border
 * (TASK-0173).
 */
export function runSlantProblem(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext): string | null {
  const run = slantRun(walls, panel, side, ctx);
  return run ? (slantedBeside(run, side) ? OUTER_SLANT_SIDES_MESSAGE : '') : null;
}

/**
 * The panels a move of this side takes along, when they are more than one on each side (TASK-0173): the chosen panel, the
 * panel across it, then the others. Null otherwise.
 */
export function runPanels(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext): SelectedPanel[] | null {
  const run = anyRun(walls, panel, side, ctx);
  return run && [run.near[0], run.far[0], ...run.near.slice(1), ...run.far.slice(1)].map(x => x.panel);
}

/**
 * A border as the run it is part of (TASK-0173): the same border, its ends and its two borders reaching to the outer ends of
 * the run. The border as it was when it is no part of a run.
 */
export function wholeRunBorder(walls: CellGrid, border: DrawnBorder, ctx: PlanContext): DrawnBorder {
  const run = anyRun(walls, border.panel, border.side, ctx);
  if (!run) {
    return border;
  }
  const level = border.direction === 'stacked';
  const far = OPPOSITE[border.side];
  const [mine, theirs] = [run.near[0].ps.sides[border.side], run.far[0].ps.sides[far]];
  if (!mine.slant && !theirs.slant) {
    // A level or upright border lies where it was found, and reaches as far as the run.
    const to = (p: Point, v: number): Point => (level ? {...p, x: v} : {...p, y: v});
    const reach = ([p, q]: BorderStretch, a: number, b: number): BorderStretch => [to(p, a), to(q, b)];
    return {...border, ends: reach(border.ends, run.lo, run.hi), borders: [reach(border.borders[0], run.lo, run.lo), reach(border.borders[1], run.hi, run.hi)]};
  }
  const at = (along: number, across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  /** The middle of the gap at a place along the border, and the borders at the ends of the run that it slides along. */
  const middle = (v: number): Point => at(v, (facingAt(mine, v) + facingAt(theirs, v)) / 2);
  const [a, b] = [run.near[0].ps.sides[far].cut.centre, run.far[0].ps.sides[border.side].cut.centre].sort((x, y) => x - y);
  const gap = run.shared ? 0 : Math.abs(facingAt(mine, (run.lo + run.hi) / 2) - facingAt(theirs, (run.lo + run.hi) / 2));
  return {
    ...border,
    ends: [middle(run.lo), middle(run.hi)],
    borders: [
      [at(run.lo, a), at(run.lo, b)],
      [at(run.hi, a), at(run.hi, b)],
    ],
    gap,
    across: border.across ?? run.far[0].panel,
    options: {...border.options, gaps: {sideBySide: gap, stacked: gap}},
  };
}

/**
 * A run seen as two panels facing each other, for Snap and the numbers: the outer ends of the run, and on each side the far
 * side nearest to the border, which is the panel that gets too small first.
 */
function runAsPair(run: BorderRun, side: Side): Exclude<MoveSetup, {message: string}> {
  const opp = OPPOSITE[side];
  const [low, high] = ENDS_OF[side];
  const along = (group: RunPanel[]) => [...group].sort((p, q) => p.ps.sides[side].lo - q.ps.sides[side].lo);
  const smallest = (group: RunPanel[], far: Side, facing: Side) =>
    group.reduce((m, x) => (Math.abs(x.ps.sides[far].cut.centre - x.ps.sides[facing].cut.centre) < Math.abs(m.ps.sides[far].cut.centre - m.ps.sides[facing].cut.centre) ? x : m));
  const whole = (group: RunPanel[], facing: Side, far: Side): FourSides => {
    const sorted = along(group);
    const [first, last] = [sorted[0], sorted[sorted.length - 1]];
    const sides = {
      [facing]: {...first.ps.sides[facing], lo: run.lo, hi: run.hi},
      [far]: smallest(group, far, facing).ps.sides[far],
      [low]: first.ps.sides[low],
      [high]: last.ps.sides[high],
    } as Record<Side, SideFacts>;
    return {kind: 'rect', sides} as FourSides;
  };
  return {panel: run.near[0].panel, ps: whole(run.near, side, opp), across: {panel: run.far[0].panel, ps: whole(run.far, opp, side), shared: run.shared}};
}

/** `moveSetup`, with a run as the two panels it moves like (`runAsPair`). */
function pairSetup(walls: CellGrid, panels: SelectedPanel[], side: Side, ctx: PlanContext): MoveSetup {
  const setup = moveSetup(walls, panels, side, ctx);
  const panel = panels.find(p => !p.emptyPage);
  const run = panel ? runFor(walls, panel, side, ctx, setup) : null;
  return run ? runAsPair(run, side) : setup;
}

/**
 * The facing sides of one side of a run, as `moveFacing` takes them: panels next to each other that share one border, the
 * same line of this plugin or one border of the template or the drawing dark all across the gap between them, count as one.
 */
function facingPieces(view: CoverView, group: RunPanel[], fs: Side): Record<Side, SideFacts>[] {
  const [low, high] = ENDS_OF[fs];
  const sorted = [...group].sort((p, q) => p.ps.sides[fs].lo - q.ps.sides[fs].lo);
  const out: Record<Side, SideFacts>[] = [];
  for (const {ps} of sorted) {
    const f = ps.sides[fs];
    const last = out[out.length - 1];
    const l = last?.[fs];
    const one =
      l &&
      (l.own || f.own
        ? !!l.own && !!f.own && sameOwnLine(l.own, f.own)
        : Math.abs(l.cut.centre - f.cut.centre) <= 2 && darkOnBorder(view, l, [(l.hi + f.lo) / 2]));
    if (one) {
      last[fs] = {...l, hi: f.hi};
      last[high] = ps.sides[high];
    } else {
      out.push({...ps.sides, [fs]: f, [low]: ps.sides[low], [high]: ps.sides[high]});
    }
  }
  return out;
}

/** Lines with the same ends, width and colour once. */
const once = (lines: PlannedLine[]) => [...new Map(lines.map(l => [JSON.stringify(l), l])).values()];

/**
 * A border with several panels on a side moved by `d` page pixels (TASK-0173), as `planMoveBorder` moves one with one panel
 * on each side: the facing borders move, and every panel's two other sides there get longer or shorter. A side that runs on
 * across the gap into a panel of the other side stays.
 */
function planMoveRun(walls: CellGrid, run: BorderRun, side: Side, d: number, ctx: PlanContext, page: Size): {change: LineChange | null; message: string} {
  if (d === 0) {
    return {change: null, message: MOVE_BORDER_HINT_MESSAGE};
  }
  const opp = OPPOSITE[side];
  const all = [...run.near.map(x => ({...x, fs: side, others: run.far})), ...run.far.map(x => ({...x, fs: opp, others: run.near}))];
  const level = run.near[0].ps.sides[side].level;
  const dim = level ? page.height : page.width;
  for (const {ps, fs} of all) {
    const [f, back] = [ps.sides[fs], ps.sides[OPPOSITE[fs]]];
    if (Math.abs(borderLine(f) + d - borderLine(back)) - (borderWidth(f) + borderWidth(back)) / 2 < MIN_PANEL_PX) {
      return {change: null, message: moveTooNarrowLine(MIN_PANEL_PX)};
    }
    const px = borderPixels(f) as [number, number];
    if (px[0] + d < 0 || px[1] + d > dim - 1) {
      return {change: null, message: MOVE_PAST_EDGE_MESSAGE};
    }
  }
  /** For each panel of the run, which of its two end sides stay: asked of the panel across whose side lies at the same place. */
  const stays = all.map(({panel, ps, fs, others}) => {
    const by = ENDS_OF[fs].map(end => {
      const q = others.find(x => Math.abs(borderLine(x.ps.sides[end]) - borderLine(ps.sides[end])) <= OWN_SIDE_REACH_PX);
      return q && staysOf(coverView(walls, ctx, []), {panel, ps, across: {panel: q.panel, ps: q.ps, shared: run.shared}}, fs)(end);
    });
    return (end: Side) => !!by[ENDS_OF[fs].indexOf(end)];
  });
  const shares = all.map(({panel, ps, fs}) => {
    // A neighbour of the run moves along; one that does not reach past the new place shares nothing there (TASK-0107).
    const reaches = (q: SelectedPanel | null) => q !== null && !all.some(x => cellIn(x.panel.region, q.point)) && OUTWARD[fs] * (q.bounds[fs] - panel.bounds[fs] - d) > walls.cell;
    const known = d * OUTWARD[fs] < 0 ? ENDS_OF[fs].filter(n => reaches(neighbourOver(walls, panel, ps, n, fs))) : [];
    return (n: Side) => known.includes(n);
  });
  const build = (view: CoverView): Pieces => {
    const out: Pieces = {removes: [], marks: [], blacks: []};
    // Panels with no gap between the two sides share the border: it moves once, from the side with fewer panels.
    const faces: [RunPanel[], Side][] = !run.shared ? [[run.near, side], [run.far, opp]] : run.near.length <= run.far.length ? [[run.near, side]] : [[run.far, opp]];
    for (const [group, fs] of faces) {
      for (const sides of facingPieces(view, group, fs)) {
        moveFacing(view, sides, fs, d, out);
      }
    }
    all.forEach(({ps, fs}, i) => moveAdjoining(view, ps.sides, fs, d, out, stays[i], shares[i]));
    return {removes: out.removes, marks: once(out.marks), blacks: once(out.blacks)};
  };
  const first = build(coverView(walls, ctx, []));
  const out = first.removes.length > 0 ? build(withCrossers(coverView(walls, ctx, first.removes), first.blacks, level)) : first;
  if (runRunsInto(walls, run, side, d, ctx, out)) {
    return {change: null, message: MOVE_INTO_PANEL_MESSAGE};
  }
  const points = [run.near[0], run.far[0], ...run.near.slice(1), ...run.far.slice(1)].map(x => x.panel.point);
  return {change: {kind: 'move', points, lines: [...out.marks, ...out.blacks], ...(out.removes.length > 0 ? {removes: out.removes} : {})}, message: ''};
}

/**
 * True when the move of a run would take a panel over one that does not move with it (TASK-0177). Where panels of the run
 * face each other, the one side only gets what the other gives up. Where a panel that grows has no panel of the run
 * across, such as beside a panel that starts further off the line, its side is an outer border there, and the same is
 * asked as of one (`planMoveBorder`): no wall may lie where it goes.
 */
function runRunsInto(walls: CellGrid, run: BorderRun, side: Side, d: number, ctx: PlanContext, out: Pieces): boolean {
  const growing = d * OUTWARD[side] > 0;
  const [group, others, fs] = growing ? [run.near, run.far, side] : [run.far, run.near, OPPOSITE[side]];
  const o = OUTWARD[fs];
  const [low, high] = ENDS_OF[fs];
  let after: CellGrid | null = null;
  for (const {ps} of group) {
    const f = ps.sides[fs];
    const fpx = borderPixels(f) as [number, number];
    const outer = o > 0 ? fpx[1] : fpx[0];
    const across: [number, number] = o > 0 ? [outer + 1, outer + Math.abs(d) + WHITE_MARK_PAD_PX] : [outer - Math.abs(d) - WHITE_MARK_PAD_PX, outer - 1];
    /** The first and last pixel an end side takes along the border, over the depth the side moves through. */
    const takes = (sides: Record<Side, SideFacts>, end: Side, none: number): [number, number] => {
      const e = sides[end];
      if (e.slant) {
        const at = across.map(v => acrossLineAt(e.slant!, e.level, v));
        const half = e.slant.widthPx / 2;
        return [Math.floor(Math.min(...at) - half), Math.ceil(Math.max(...at) + half)];
      }
      return borderPixels(e) ?? [Math.round(none), Math.round(none)];
    };
    // One cell clear of each end side, as beside an outer border.
    const along: [number, number] = [takes(ps.sides, low, f.lo)[1] + 1 + walls.cell, takes(ps.sides, high, f.hi)[0] - 1 - walls.cell];
    const covered = others.map((x): [number, number] => {
      const g = x.ps.sides[OPPOSITE[fs]];
      return [takes(x.ps.sides, low, g.lo)[0] - walls.cell, takes(x.ps.sides, high, g.hi)[1] + walls.cell];
    });
    for (const part of without(along, covered)) {
      // With the run's own old borders gone, as they are once it has moved.
      after ??= wallsWithPlan(ctx.walls, [...ctx.changes, {kind: 'move', points: [], lines: out.marks, removes: out.removes}], ctx.page);
      if (wallInside(after, f.level, part, across)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * The sides at the ends of the moving side that stay as they are: a side that runs on across the gap as one line (the
 * same line of this plugin on both panels, or one border of the template at the same place, dark all across the gap);
 * with no panel across, a border of the template that runs on past the corner.
 */
function staysOf(view: CoverView, setup: Exclude<MoveSetup, {message: string}>, fs: Side): (side: Side) => boolean {
  const sides = setup.ps.sides;
  const fpx = borderPixels(sides[fs]) as [number, number];
  const o = OUTWARD[fs];
  const out: Partial<Record<Side, boolean>> = {};
  for (const side of ENDS_OF[fs]) {
    const pa = sides[side];
    if (setup.across) {
      const qa = setup.across.ps.sides[side];
      if (pa.own && qa.own) {
        out[side] = sameOwnLine(pa.own, qa.own);
      } else if (!pa.own && !qa.own && pa.slant && qa.slant) {
        // One slanted border on both panels, dark on its middle all across the gap.
        const p = nearEndFirst(pa.slant, sides[fs].level, o)[0];
        const q = nearEndFirst(qa.slant, sides[fs].level, o > 0 ? -1 : 1)[0];
        const line = pa.slant;
        const mid = penShift(line.widthPx) - 0.5;
        const dark = [0.25, 0.5, 0.75].map(k => lerp(p, q, k)).every(x => view.ink(Math.round(x.x + mid), Math.round(x.y + mid)));
        out[side] = dark && [qa.slant.a, qa.slant.b].every(x => distanceTo(x, longLine(line, COVER_WALK_MAX_PX)) <= line.widthPx / 2 + 1);
      } else if (!pa.own && !qa.own && borderPixels(pa) && borderPixels(qa) && Math.abs(pa.cut.centre - qa.cut.centre) <= 2) {
        const gpx = borderPixels(setup.across.ps.sides[OPPOSITE[fs]]) as [number, number];
        const g0 = o > 0 ? fpx[1] + 1 : gpx[1] + 1;
        const g1 = o > 0 ? gpx[0] - 1 : fpx[0] - 1;
        out[side] = g1 < g0 || darkOnBorder(view, pa, [g0 + (g1 - g0) * 0.25, (g0 + g1) / 2, g0 + (g1 - g0) * 0.75]);
      }
    } else if (!pa.own && pa.slant) {
      const [nearP, farP] = nearEndFirst(pa.slant, sides[fs].level, o);
      const u = vunit(vsub(nearP, farP));
      const mid = penShift(pa.slant.widthPx) - 0.5;
      const start = (borderWidth(sides[fs]) / 2 + pa.slant.widthPx / 2) / Math.max(0.1, Math.abs(sides[fs].level ? u.y : u.x));
      out[side] = [1, 2, 3].map(k => vadd(nearP, vmul(u, start + k * RUN_ON_STEP_PX))).every(p => view.ink(Math.round(p.x + mid), Math.round(p.y + mid)));
    } else if (!pa.own && borderPixels(pa)) {
      const outer = o > 0 ? fpx[1] : fpx[0];
      out[side] = darkOnBorder(view, pa, [1, 2, 3].map(k => outer + o * k * RUN_ON_STEP_PX));
    }
  }
  return side => !!out[side];
}

/** True when a wall cell lies wholly inside the rectangle given along and across a level (or upright) side, pixels included. */
function wallInside(walls: CellGrid, level: boolean, along: [number, number], across: [number, number]): boolean {
  const {cols, rows, cell, cells} = walls;
  const [x0, x1, y0, y1] = level ? [along[0], along[1], across[0], across[1]] : [across[0], across[1], along[0], along[1]];
  for (let r = Math.max(0, Math.ceil(y0 / cell)); r <= Math.min(rows - 1, Math.floor((y1 + 1) / cell) - 1); r++) {
    for (let c = Math.max(0, Math.ceil(x0 / cell)); c <= Math.min(cols - 1, Math.floor((x1 + 1) / cell) - 1); c++) {
      if (cells[r * cols + c] === 1) {
        return true;
      }
    }
  }
  return false;
}

/** The parts of the range `from` to `to` that no band of `bands` holds. */
function without([from, to]: [number, number], bands: [number, number][]): [number, number][] {
  return bands.reduce<[number, number][]>(
    (parts, [a, b]) => parts.flatMap(([p, q]) => ([[p, Math.min(q, a - 1)], [Math.max(p, b + 1), q]] as [number, number][]).filter(([x, y]) => x <= y)),
    [[from, to]],
  );
}

/**
 * True when a panel lies across a part of a side but not across its middle, such as the gap between two shorter panels
 * there (`planMoveBorder`).
 */
function besideShorter(walls: CellGrid, panel: SelectedPanel, f: SideFacts): boolean {
  return [0.25, 0.75].some(share => {
    const along = f.lo + (f.hi - f.lo) * share;
    return panelAcross(walls, panel, {...f, lo: along, hi: along}) !== null;
  });
}

/** How far apart `borderRun` looks along a side, in page pixels: closer than the narrowest panel. */
const BEYOND_STEP_PX = 16;

/**
 * A border that moves (TASK-0041): one side of the first selected panel moves `distance` page pixels across it
 * (to the right or down when positive), and the panel across the gap follows, so the gap keeps its width.
 * - The two facing borders move together (`moveFacing`): this plugin's line is taken away and drawn again; a border of
 *   the template or of the user's drawing is covered in white and drawn again in black as wide as it was.
 * - The sides that end at the gap get longer on one panel and shorter on the other (`moveAdjoining`); a side that runs
 *   on across the gap as one line stays (`staysOf`).
 * - A side with no panel across it moves alone; a side shared with the panel across it moves once, for both.
 * It refuses, with a sentence and no change, a move that leaves a panel narrower than MIN_PANEL_PX, runs past the page's
 * edge or into another panel, panels across that do not end where the side and its neighbours end, a panel without four
 * straight sides, and a slanted side. With several panels on a side they all follow (`borderRun`, TASK-0173). A distance of 0 plans nothing and the sentence says how to move the side.
 */
export function planMoveBorder(walls: CellGrid, panels: SelectedPanel[], side: Side, distance: number, ctx: PlanContext, page: Size): {change: LineChange | null; message: string} {
  const chosen = panels.find(p => !p.emptyPage);
  const measured = chosen && panelSides(walls, chosen, ctx);
  if (chosen && measured && measured.kind !== 'other' && isAtEdge(walls, measured, side)) {
    return planFromEdge(walls, chosen, measured, side, Math.round(distance), ctx);
  }
  const setup = moveSetup(walls, panels, side, ctx);
  const run = chosen ? runFor(walls, chosen, side, ctx, setup) : null;
  if (run) {
    return planMoveRun(walls, run, side, Math.round(distance), ctx, page);
  }
  if ('message' in setup) {
    return {change: null, message: setup.message};
  }
  const d = Math.round(distance);
  if (d === 0) {
    return {change: null, message: MOVE_BORDER_HINT_MESSAGE};
  }
  const sides = setup.ps.sides;
  const f = sides[side];
  const opp = OPPOSITE[side];
  if (leavesTooNarrow(setup, side, d)) {
    return {change: null, message: moveTooNarrowLine(MIN_PANEL_PX)};
  }
  const fpx = borderPixels(f) as [number, number];
  const dim = f.level ? page.height : page.width;
  if (fpx[0] + d < 0 || fpx[1] + d > dim - 1) {
    return {change: null, message: MOVE_PAST_EDGE_MESSAGE};
  }
  const stays = staysOf(coverView(walls, ctx, []), setup, side);
  /** The sides at the ends of the moving side that a panel beside this one shares, for a panel that gets smaller. */
  const sharedBy = (panel: SelectedPanel, ps: FourSides, fs: Side) => {
    // A panel that does not reach past the new place shares nothing there: it moved along already (TASK-0107).
    const reaches = (q: SelectedPanel | null) => q !== null && OUTWARD[fs] * (q.bounds[fs] - panel.bounds[fs] - d) > walls.cell;
    const known = d * OUTWARD[fs] < 0 ? ENDS_OF[fs].filter(n => reaches(neighbourOver(walls, panel, ps, n, fs))) : [];
    return (n: Side) => known.includes(n);
  };
  const shares = sharedBy(setup.panel, setup.ps, side);
  const sharesAcross = setup.across ? sharedBy(setup.across.panel, setup.across.ps, opp) : shares;
  const build = (view: CoverView): Pieces => {
    const out: Pieces = {removes: [], marks: [], blacks: []};
    moveFacing(view, sides, side, d, out);
    moveAdjoining(view, sides, side, d, out, stays, shares);
    if (setup.across) {
      if (!setup.across.shared) {
        moveFacing(view, setup.across.ps.sides, opp, d, out);
      }
      moveAdjoining(view, setup.across.ps.sides, opp, d, out, stays, sharesAcross);
    }
    return out;
  };
  // The white marks end where the page stays once this plugin's lines that move are gone.
  const first = build(coverView(walls, ctx, []));
  // With no line to take away the second look at the page is the first one again (TASK-0107).
  const out = first.removes.length > 0 ? build(withCrossers(coverView(walls, ctx, first.removes), first.blacks, f.level)) : first;
  const o = OUTWARD[side];
  if (!setup.across && d * o > 0) {
    const after = wallsWithPlan(ctx.walls, [...ctx.changes, removal(out.removes)], ctx.page);
    const [lowSide, highSide] = ENDS_OF[side];
    const pl = borderPixels(sides[lowSide]);
    const ph = borderPixels(sides[highSide]);
    // One cell clear of each end side: a side that was drawn on to the page edge can be a pixel thicker there on the walls
    // than it was measured, and is not in the way (TASK-0116). A panel in the way is many cells long.
    const along: [number, number] = [pl ? pl[1] + 1 + walls.cell : Math.round(f.lo), ph ? ph[0] - 1 - walls.cell : Math.round(f.hi)];
    const outer = o > 0 ? fpx[1] : fpx[0];
    const across: [number, number] = o > 0 ? [outer + 1, outer + d + WHITE_MARK_PAD_PX] : [outer + d - WHITE_MARK_PAD_PX, outer - 1];
    if (wallInside(after, f.level, along, across)) {
      return {change: null, message: MOVE_INTO_PANEL_MESSAGE};
    }
  }
  const points = setup.across ? [setup.panel.point, setup.across.panel.point] : [setup.panel.point];
  return {change: {kind: 'move', points, lines: [...out.marks, ...out.blacks], ...(out.removes.length > 0 ? {removes: out.removes} : {})}, message: ''};
}

/**
 * A side at the page edge brought back into the page (TASK-0116), the reverse of `planToEdge`. `distance` is from where the
 * side is held, just inside the edge, to the middle of the new border.
 * - The new border is a black line as wide as the panel's other sides, from the side at one end to the side at the other.
 * - The two sides at its ends stop at it: this plugin's line is taken away and drawn again up to it; what a border of the
 *   template or of the user's drawing has past it gets a white mark, and the black lines drawn on it to the edge go.
 * A side at an end that a panel beside this one shares is left as it is. Lines in the margin that `planToEdge` cut stay cut.
 */
function planFromEdge(walls: CellGrid, panel: SelectedPanel, ps: FourSides, side: Side, distance: number, ctx: PlanContext): {change: LineChange | null; message: string} {
  const o = OUTWARD[side];
  if (distance * o >= 0) {
    return {change: null, message: MOVE_BORDER_HINT_MESSAGE};
  }
  const sides = ps.sides;
  const f = sides[side];
  const dim = (f.level ? walls.rows : walls.cols) * walls.cell;
  const alongDim = (f.level ? walls.cols : walls.rows) * walls.cell;
  const newAt = (o < 0 ? EDGE_HELD_INSET_PX : dim - 1 - EDGE_HELD_INSET_PX) + distance;
  const [widthPx, units, penColor] = styleSide(ps, side);
  const px = linePixels(newAt, widthPx);
  /** The pixel of the new border nearest the edge: the sides at its ends reach it and no further. */
  const outer = px[o < 0 ? 0 : 1];
  const far = sides[OPPOSITE[side]];
  const farAt = far.slant || borderPixels(far) ? borderLine(far) : far.cut.centre;
  if (-o * (farAt - newAt) - (widthPx + borderWidth(far)) / 2 < MIN_PANEL_PX) {
    return {change: null, message: moveTooNarrowLine(MIN_PANEL_PX)};
  }
  const out: Pieces = {removes: [], marks: [], blacks: []};
  const at = (level: boolean) => (along: number, across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  const corners = ENDS_OF[side].map((aSide, i) => {
    const a = sides[aSide];
    const dir = i === 0 ? -1 : 1;
    if (a.slant) {
      const {a: p, b: q} = a.slant;
      const [v0, w0, v1, w1] = f.level ? [p.x, p.y, q.x, q.y] : [p.y, p.x, q.y, q.x];
      return Math.abs(w1 - w0) < 1e-6 ? v0 : Math.round(v0 + ((v1 - v0) * (newAt - w0)) / (w1 - w0));
    }
    const own = a.own && spanOf(a.own);
    if (own) {
      return endOnLine(own.across, (a.own as OwnLine).widthPx, widthPx, dir);
    }
    const metPx = borderPixels(a);
    if (metPx) {
      return endAtPixel(metPx[dir < 0 ? 0 : 1], widthPx, dir);
    }
    // The side at that end lies at the edge of the page itself.
    return isAtEdge(walls, ps, aSide) ? endAtPixel(dir < 0 ? 0 : alongDim - 1, widthPx, dir) : Math.round(dir < 0 ? f.lo : f.hi);
  });
  out.blacks.push(blackLine(at(f.level)(corners[0], newAt), at(f.level)(corners[1], newAt), widthPx, units, penColor));
  const ownNow = ownLinesNow(ctx.changes, ctx.page);
  const shared = ENDS_OF[side].filter(n => neighbourOver(walls, panel, ps, n, side));
  /** The borders of the template and of the user's drawing that may show past the new border. */
  const theirs: SideFacts[] = [];
  for (const aSide of ENDS_OF[side]) {
    const a = sides[aSide];
    if (shared.includes(aSide)) {
      continue;
    }
    const ends = at(a.level);
    if (a.own) {
      const s = spanOf(a.own);
      const style = newStyleOf(a.own);
      takeAway(out, a.own);
      if (s) {
        const end = endAtPixel(outer, style[0], o);
        const [from, to] = o < 0 ? [end, s.to] : [s.from, end];
        if (to - from >= 1) {
          out.blacks.push(blackLine(ends(from, s.across), ends(to, s.across), ...style));
        }
      } else {
        const [nearP, farP] = nearEndFirst(a.own, f.level, o);
        const dir = vsub(nearP, farP);
        const dAcross = f.level ? dir.y : dir.x;
        out.blacks.push(blackLine(farP, vadd(farP, vmul(dir, (newAt - (f.level ? farP.y : farP.x)) / dAcross)), ...style));
      }
      continue;
    }
    if (a.slant) {
      return {change: null, message: MOVE_SLANTED_SIDE_MESSAGE};
    }
    if (!borderPixels(a)) {
      continue;
    }
    theirs.push(a);
    // The black lines planToEdge drew on it to the edge go, and are drawn again from the new border where they reach past it.
    for (const line of ownNow) {
      const s = spanOf(line);
      if (!s || s.level !== a.level || Math.abs(s.across - borderLine(a)) > OWN_SIDE_REACH_PX || o * ((o < 0 ? s.from : s.to) - outer) <= 0) {
        continue;
      }
      takeAway(out, line);
      const end = endAtPixel(outer, line.widthPx, o);
      const [from, to] = o < 0 ? [end, s.to] : [s.from, end];
      if (to - from >= 1) {
        out.blacks.push(blackLine(ends(from, s.across), ends(to, s.across), ...styleOf(line)));
      }
    }
  }
  const view = coverView(walls, ctx, out.removes);
  for (const a of theirs) {
    const row = Math.round(borderLine(a));
    const dark = (v: number) => (a.level ? view.ink(v, row) : view.ink(row, v));
    const past = Math.abs((o < 0 ? 0 : dim - 1) - outer);
    if (Array.from({length: Math.ceil(past / walls.cell)}, (_x, k) => outer + o * (1 + k * walls.cell)).some(dark)) {
      const ends: [CoverEnd, CoverEnd] = o < 0 ? [{stop: -1}, {stop: outer}] : [{stop: outer}, {stop: dim}];
      out.marks.push(...coverStretch(a.level, a.cut, ends));
    }
  }
  return {change: {kind: 'move', points: [panel.point], lines: [...out.marks, ...out.blacks], ...(out.removes.length > 0 ? {removes: out.removes} : {})}, message: ''};
}

/**
 * Where Snap may put a side brought back from the page edge (TASK-0116): on the margin, in line with a gap or a border of
 * other panels, or at `old`, the place it had before it was dragged out, as page positions. The release and the drag
 * read the same list (TASK-0118). A place within EDGE_SNAP_PX of the edge, where the side stays at the edge, and one that
 * leaves the panel narrower than MIN_PANEL_PX are refused.
 */
export function edgeSnapTargets(walls: CellGrid, border: DrawnBorder, ctx: PlanContext, margin: number, old: number | null): SnapTarget[] {
  const ps = panelSides(walls, border.panel, ctx);
  const targets: SnapTarget[] = [{kind: 'margin', at: margin}, ...(old === null ? [] : [{kind: 'border' as const, at: old}])];
  if (ps.kind === 'rect') {
    const sides = {} as Record<Side, FrameSide>;
    const own: Partial<Record<Side, OwnLine>> = {};
    for (const s of SIDES) {
      sides[s] = ps.sides[s].cut;
      const line = ps.sides[s].own;
      if (line) {
        own[s] = line;
      }
    }
    const rect = {left: sides.left.centre, top: sides.top.centre, right: sides.right.centre, bottom: sides.bottom.centre};
    targets.push(...snapTargets(walls, {shape: rect, frame: {rect, sides}, own}, border.direction, ctx, null, true).filter(t => t.kind === 'gap' || t.kind === 'border').map(t => ({...t, reach: SNAP_REACH_PX})));
  }
  if (ps.kind === 'other') {
    return targets;
  }
  const o = OUTWARD[border.side];
  const far = ps.sides[OPPOSITE[border.side]];
  const farAt = far.slant || borderPixels(far) ? borderLine(far) : far.cut.centre;
  const edge = o < 0 ? 0 : (isLevel(border.side) ? walls.rows : walls.cols) * walls.cell - 1;
  const [widthPx] = styleSide(ps, border.side);
  const refused = (at: number) => o * (edge - at) <= EDGE_SNAP_PX || -o * (farAt - at) - (widthPx + borderWidth(far)) / 2 < MIN_PANEL_PX;
  return targets.map((t): SnapTarget => (refused(t.at) ? {...t, refused: true} : t));
}

/** The nearest of `edgeSnapTargets` in reach of `place`, or null. */
export function snapFromEdge(walls: CellGrid, border: DrawnBorder, place: number, ctx: PlanContext, margin: number, old: number | null): {at: number; snapped: SnapKind} | null {
  const near = nearestTarget(edgeSnapTargets(walls, border, ctx, margin, old), place);
  return near ? {at: near.at, snapped: near.kind} : null;
}

/**
 * Where the middle grip of a border sits before the side moves (TASK-0041): on the middle of the chosen side's gap, as
 * `middle` across the side (half way between the two facing borders, or on the side's border with no panel across) and
 * `along` it. Null when the side cannot move.
 */
export function moveGap(walls: CellGrid, panels: SelectedPanel[], side: Side, ctx: PlanContext): {level: boolean; middle: number; along: number} | null {
  const setup = pairSetup(walls, panels, side, ctx);
  if ('message' in setup) {
    return null;
  }
  const f = setup.ps.sides[side];
  const middle = setup.across && !setup.across.shared ? (borderLine(f) + borderLine(setup.across.ps.sides[OPPOSITE[side]])) / 2 : borderLine(f);
  return {level: f.level, middle, along: (f.lo + f.hi) / 2};
}

/** Whether a border moved by `d` leaves a panel beside it narrower than MIN_PANEL_PX. */
function leavesTooNarrow(setup: Exclude<MoveSetup, {message: string}>, side: Side, d: number): boolean {
  const innerAfter = (s: Record<Side, SideFacts>, fs: Side) =>
    Math.abs(borderLine(s[fs]) + d - borderLine(s[OPPOSITE[fs]])) - (borderWidth(s[fs]) + borderWidth(s[OPPOSITE[fs]])) / 2;
  return innerAfter(setup.ps.sides, side) < MIN_PANEL_PX || (!!setup.across && innerAfter(setup.across.ps.sides, OPPOSITE[side]) < MIN_PANEL_PX);
}

/**
 * Where a border moved with Snap on may go (TASK-0041, TASK-0140): the whole gap of a panel beside, or a fraction of the two
 * panels together. An outer border, with no panel across, goes to the margin (`margin` is its place for this side) or in
 * line with a gap or an outer border of other panels. `middle` is where the middle of the moving gap lies now; the targets
 * are places for it along the page. Null for a panel with a slanted side. A planned line asks for its places here too, as
 * the panels are now (TASK-0139).
 */
export function moveSnapTargets(walls: CellGrid, panels: SelectedPanel[], side: Side, ctx: PlanContext, margin: number | null = null): {middle: number; targets: SnapTarget[]} | null {
  const setup = pairSetup(walls, panels, side, ctx);
  if ('message' in setup || setup.ps.kind !== 'rect' || (setup.across && setup.across.ps.kind !== 'rect')) {
    return null;
  }
  const gap = moveGap(walls, panels, side, ctx);
  if (!gap) {
    return null;
  }
  const p = setup.ps.sides;
  const q = setup.across && setup.across.ps.kind === 'rect' ? setup.across.ps.sides : null;
  // The two panels together: the panel's sides, with the far side of the panel across in place of the moving side.
  const frameSides = {} as Record<Side, FrameSide>;
  const own: Partial<Record<Side, OwnLine>> = {};
  for (const s of SIDES) {
    const from = q && s === side ? q[s] : p[s];
    frameSides[s] = from.cut;
    if (from.own) {
      own[s] = from.own;
    }
  }
  const rect = {left: frameSides.left.centre, top: frameSides.top.centre, right: frameSides.right.centre, bottom: frameSides.bottom.centre};
  if (!q) {
    // Outward an outer border may go as far as the page does.
    rect[side] = side === 'left' || side === 'top' ? 0 : (isLevel(side) ? walls.rows : walls.cols) * walls.cell;
    frameSides[side] = {...frameSides[side], centre: rect[side], found: false, thickness: 0};
    delete own[side];
  }
  const cs: CutShape = {shape: rect, frame: {rect, sides: frameSides}, own};
  const found = snapTargets(walls, cs, isLevel(side) ? 'stacked' : 'sideBySide', ctx, null, !q);
  const targets: SnapTarget[] = !q && margin !== null ? [{kind: 'margin', at: margin}, ...found.filter(t => Math.abs(t.at - margin) >= 1)] : found;
  return {middle: gap.middle, targets: targets.map((t): SnapTarget => (leavesTooNarrow(setup, side, Math.round(t.at - gap.middle)) ? {...t, refused: true} : t))};
}

/**
 * The places of an outer border of a panel that `moveSnapTargets` cannot move, as one with a slanted side (TASK-0153): the
 * margin, and the gaps and outer borders of other panels, read beyond the box round the panel out to the page's edge.
 */
export function outerPlaces(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext, margin: number): SnapTarget[] {
  const edge = side === 'left' || side === 'top' ? 0 : (isLevel(side) ? walls.rows : walls.cols) * walls.cell;
  const rect = {...panel.bounds, [side]: edge};
  const none = {found: false, thickness: 0} as Frame['sides'][Side];
  const cs: CutShape = {shape: rect, frame: {rect, sides: {left: none, right: none, top: none, bottom: none}}, own: {}};
  const found = snapTargets(walls, cs, isLevel(side) ? 'stacked' : 'sideBySide', ctx, null, true);
  return [{kind: 'margin', at: margin}, ...found.filter(t => Math.abs(t.at - margin) >= 1)];
}

/**
 * True when another panel lies between a side of a panel and the page's edge (TASK-0042): looking out from the side at a
 * quarter, half and three quarters along it, past each border, for a space the finder sees as another panel.
 */
function panelBetween(walls: CellGrid, panel: SelectedPanel, f: SideFacts, edge: number): boolean {
  const o = OUTWARD[f.side];
  for (const share of [0.25, 0.5, 0.75]) {
    const along = f.lo + (f.hi - f.lo) * share;
    const at = (across: number): Point => (f.level ? {x: along, y: across} : {x: across, y: along});
    let wasWall = true;
    for (let across = f.cut.centre; o < 0 ? across >= edge : across <= edge + walls.cell; across += o * walls.cell) {
      const c = cellOf(walls, at(across));
      if (!c) {
        break;
      }
      const w = walls.cells[c.row * walls.cols + c.col] === 1;
      if (!w && wasWall && otherPanel(walls, panel, at(across))) {
        return true;
      }
      wasWall = w;
    }
  }
  return false;
}

/** The first and last pixel across a side's border, slanted lines included; null with no border. */
function borderExtent(f: SideFacts): [number, number] | null {
  const px = borderPixels(f);
  const l = f.slant;
  if (px || !l) {
    return px;
  }
  const v = f.level ? [l.a.y, l.b.y] : [l.a.x, l.b.x];
  return [Math.floor(Math.min(...v) - l.widthPx / 2), Math.ceil(Math.max(...v) + l.widthPx / 2)];
}

/**
 * Where a side at an end of a side crosses a level (or upright) line at `across`: its middle (`at`) and the pixels it
 * covers there, first and last; a slanted line where it crosses. Null with no border.
 */
function crossingPixels(a: SideFacts, line: OwnLine | null, level: boolean, across: number): {at: number; px: [number, number]} | null {
  if (line) {
    const s = spanOf(line);
    if (s) {
      return {at: s.across, px: linePixels(s.across, line.widthPx)};
    }
    const dir = vsub(line.b, line.a);
    const dAcross = level ? dir.y : dir.x;
    if (Math.abs(dAcross) < 1e-9) {
      return null;
    }
    const p = vadd(line.a, vmul(dir, (across - (level ? line.a.y : line.a.x)) / dAcross));
    const at = level ? p.x : p.y;
    return {at, px: linePixels(Math.round(at), line.widthPx)};
  }
  const px = borderPixels(a);
  return px ? {at: lineMiddle(a.cut), px} : null;
}

/**
 * A side's border as measured, unless one of the places measured fell on a line that leaves the side there (TASK-0176,
 * ISS-0007): the walk across then ran on along that line as far as a border is followed (BORDER_MAX_CELLS), and the side
 * seemed that thick. Such a side is measured again from inside the panel at more places, and the middle one of those that
 * did not run on is taken. A side that is that thick everywhere stays as measured. `inward` points from the side into the panel.
 */
function widthBesideCrossing(walls: CellGrid, a: SideFacts, inward: number, ctx: PlanContext): BorderCut {
  const farthest = BORDER_MAX_CELLS * walls.cell;
  if (a.cut.thickness < farthest) {
    return a.cut;
  }
  const towards = (Object.keys(OUTWARD) as Side[]).find(s => isLevel(s) === a.level && OUTWARD[s] === -inward) as Side;
  const across = a.cut.centre + inward * (farthest / 2 + walls.cell);
  const cuts = [0.1, 0.3, 0.4, 0.6, 0.7, 0.9]
    .map(share => a.lo + (a.hi - a.lo) * share)
    .map(along => measureBorder(walls, a.level ? {x: along, y: across} : {x: across, y: along}, towards, ctx.ink ?? null, ctx.page?.userLines))
    .filter((c): c is MeasuredBorder => c !== null && c.thickness < farthest)
    .sort((p, q) => p.thickness - q.thickness);
  return cuts.length > 0 ? cuts[Math.floor(cuts.length / 2)] : a.cut;
}

/**
 * A side pushed to the page edge (TASK-0042): one side of the first selected panel goes out to the edge of the page.
 * - The side goes: this plugin's line is taken away, and where it runs on past the panel the rest is drawn again up to the
 *   next border that crosses it (`keptParts`); a border of the template or of the user's drawing gets a white mark, which
 *   runs on across a gap up to the neighbour's border (`walkBorder`), so no stub is left in the gap.
 * - The two sides at its ends go on to the edge: this plugin's line is drawn again from its far end to the edge, a
 *   slanted one along its slant; a border of the template or of the user's drawing gets a black line on its own pixels
 *   from the edge to past the white mark (`continuation`).
 * - A line in the margin between the side and the edge, which those sides now cross, is cut between them: this plugin's
 *   line is drawn again on each side of the cut, a border of the template gets a white mark there.
 * It refuses, with a sentence and no change, a side with another panel between it and the edge, a side already at the
 * edge, and a panel without four straight sides.
 */
export function planToEdge(walls: CellGrid, panels: SelectedPanel[], side: Side, ctx: PlanContext, page: Size): {change: LineChange | null; message: string} {
  const panel = panels.find(p => !p.emptyPage);
  if (!panel) {
    return {change: null, message: SELECT_PANEL_FIRST_MESSAGE};
  }
  const ps = panelSides(walls, panel, ctx);
  if (ps.kind === 'other') {
    return {change: null, message: EDGE_NOT_FOUR_MESSAGE};
  }
  const sides = ps.sides;
  const f = sides[side];
  const o = OUTWARD[side];
  const level = f.level;
  const dim = level ? page.height : page.width;
  const alongDim = level ? page.width : page.height;
  const edge = o < 0 ? 0 : dim - 1;
  const ext = borderExtent(f);
  const core = coreBounds(panel);
  const outer = ext ? (o < 0 ? ext[0] : ext[1]) : o < 0 ? core[side] : core[side] - 1;
  if (o * (edge - outer) <= 1) {
    return {change: null, message: EDGE_ALREADY_MESSAGE};
  }
  if (panelBetween(walls, panel, f, edge)) {
    return {change: null, message: EDGE_PANEL_BETWEEN_MESSAGE};
  }
  const out: Pieces = {removes: [], marks: [], blacks: []};
  const ends = ENDS_OF[side];
  const atOf =
    (a: SideFacts) =>
    (along: number, across: number): Point =>
      a.level ? {x: along, y: across} : {x: across, y: along};
  // This plugin's lines at the ends of the side, as they are drawn again; null for a border of the template.
  const newLines: (OwnLine | null)[] = [null, null];
  if (f.own) {
    takeAway(out, f.own);
  }
  ends.forEach((aSide, i) => {
    const a = sides[aSide];
    if (!a.own && !(a.slant && a.cut.found)) {
      return;
    }
    if (a.own) {
      takeAway(out, a.own);
    }
    // Drawn again on to the edge: a new border, at least 4 px wide (TASK-0045). A slanted border of the template or the
    // user's drawing stays, and a black line on it goes on to the edge.
    const px = Math.max(THINNEST_BORDER_PX, Math.round(a.slant?.widthPx ?? 0));
    const style: [number, number, number] = a.own ? newStyleOf(a.own) : [px, penUnits(px), BORDER_PEN_COLOR];
    const s = a.own ? spanOf(a.own) : null;
    let line: PlannedLine;
    if (s) {
      const at = atOf(a);
      const far = sides[OPPOSITE[side]];
      line = blackLine(at(o < 0 ? edge : endOnSide(s.from, a.lo, far, style[0], -1), s.across), at(o > 0 ? edge : endOnSide(s.to, a.hi, far, style[0], 1), s.across), ...style);
    } else {
      // A slanted line goes on along its slant to the edge, or to the side of the page it meets first.
      const [nearP, farP] = nearEndFirst(a.slant as SlantedLine, level, o);
      const dir = vsub(nearP, farP);
      const acrossOf = (p: Point) => (level ? p.y : p.x);
      const alongOf = (p: Point) => (level ? p.x : p.y);
      let p = vadd(farP, vmul(dir, (edge - acrossOf(farP)) / acrossOf(dir)));
      if (alongOf(p) < 0 || alongOf(p) > alongDim - 1) {
        const stop = alongOf(p) < 0 ? 0 : alongDim - 1;
        p = vadd(farP, vmul(dir, (stop - alongOf(farP)) / alongOf(dir)));
      }
      const back = Math.min(Math.hypot(dir.x, dir.y), JOIN_OVERLAP_PX + borderWidth(f));
      line = blackLine(a.own ? farP : vsub(nearP, vmul(vunit(dir), back)), p, ...style);
    }
    out.blacks.push(line);
    newLines[i] = {kind: 'planned', ...line};
  });
  const view = coverView(walls, ctx, out.removes);
  const fpx = borderPixels(f);
  // Past a side that a panel beside this one shares, the border is that panel's too: the mark stops there (TASK-0060).
  const shared = f.own ? [] : ends.filter(n => neighbourOver(walls, panel, ps, n, side));
  if (!f.own && fpx) {
    out.marks.push(...coverFlat(f, f.cut, sides, n => shared.includes(n), view));
  }
  if (f.slant && ps.kind === 'quad') {
    out.marks.push(...coverQuadSide(ps.quad, side, n => shared.includes(n), ctx.page, view));
  }
  if (f.own && spanOf(f.own)) {
    const s = spanOf(f.own) as Span;
    const at = atOf(f);
    for (const [p, q] of keptParts(f.own, [[f.lo, f.hi]], view)) {
      out.blacks.push(blackLine(at(p, s.across), at(q, s.across), ...styleOf(f.own)));
    }
  }
  // The template's sides at the ends go on from the edge to past the side's white mark, which spills into the panel.
  const innerF = fpx ? (o < 0 ? fpx[1] : fpx[0]) : null;
  ends.forEach((aSide, i) => {
    const a = sides[aSide];
    if (a.own || a.slant || !a.cut.found || a.cut.thickness <= 0) {
      return;
    }
    const c = continuation(widthBesideCrossing(walls, a, -OUTWARD[aSide], ctx));
    const at = atOf(a);
    const corner = ps.kind === 'quad' ? ps.quad.sides[side][i === 0 ? 'a' : 'b'] : null;
    const inner = innerF ?? Math.round(corner ? (level ? corner.y : corner.x) : f.cut.centre);
    // The mark along a slanted side reaches further into the panel along the side at its end.
    const reach = f.slant && !f.own ? slantedMarkWidth(f.slant.widthPx) / Math.max(0.1, Math.abs(level ? vunit(vsub(f.slant.b, f.slant.a)).x : vunit(vsub(f.slant.b, f.slant.a)).y)) : 0;
    out.blacks.push(blackLine(at(edge, c.at), at(inner - o * (2 * WHITE_MARK_PAD_PX + Math.ceil(reach)), c.at), c.widthPx, c.units));
  });
  // Lines in the margin between the side and the edge, which the sides at its ends now cross: cut between those sides.
  const after = wallsWithPlan(ctx.walls, [...ctx.changes, removal(out.removes)], ctx.page);
  const ownNow = ownLinesNow(ctx.changes, ctx.page).filter(l => !out.removes.some(r => sameOwnLine(r, l)));
  const along = (f.lo + f.hi) / 2;
  const pointAt = (across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  const wallAt = (across: number): boolean | null => {
    const c = cellOf(after, pointAt(across));
    return c ? after.cells[c.row * after.cols + c.col] === 1 : null;
  };
  let across = outer + o;
  while (wallAt(across) === true) {
    across += o * after.cell;
  }
  for (; wallAt(across) !== null; across += o * after.cell) {
    if (!wallAt(across)) {
      continue;
    }
    const runStart = across;
    while (wallAt(across + o * after.cell) === true) {
      across += o * after.cell;
    }
    const lo = Math.min(runStart, across) - after.cell;
    const hi = Math.max(runStart, across) + after.cell;
    const c0 = crossingPixels(sides[ends[0]], newLines[0], level, (lo + hi) / 2);
    const c1 = crossingPixels(sides[ends[1]], newLines[1], level, (lo + hi) / 2);
    if (!c0 || !c1) {
      continue;
    }
    const line = ownNow.find(l => {
      const s = spanOf(l);
      return s !== null && s.level === level && s.across >= lo - OWN_SIDE_REACH_PX && s.across <= hi + OWN_SIDE_REACH_PX && s.from <= c0.px[1] && s.to >= c1.px[0];
    });
    if (line) {
      const s = spanOf(line) as Span;
      const at = atOf(f);
      takeAway(out, line);
      // Each part ends on the side that crosses it.
      const straight = (i: 0 | 1) => (newLines[i] ? spanOf(newLines[i] as OwnLine) !== null : true);
      const [e0, e1] = [straight(0) ? endAtPixel(c0.px[1], line.widthPx, 1) : c0.at, straight(1) ? endAtPixel(c1.px[0], line.widthPx, -1) : c1.at];
      for (const [p, q] of [
        [s.from, e0],
        [e1, s.to],
      ]) {
        if (q - p >= 1) {
          out.blacks.push(blackLine(at(p, s.across), at(q, s.across), ...styleOf(line)));
        }
      }
      continue;
    }
    const cut = measureBorder(after, pointAt(runStart - o * after.cell), side, ctx.ink ?? null);
    if (cut) {
      out.marks.push(...coverStretch(level, cut, [{stop: c0.px[1]}, {stop: c1.px[0]}]));
    }
  }
  return {change: {kind: 'edge', points: [panel.point], lines: [...out.marks, ...out.blacks], ...(out.removes.length > 0 ? {removes: out.removes} : {})}, message: ''};
}

// ---- Panels with four straight sides (TASK-0037) -------------------------------------------------------------------

/** How many cells beyond half a slanted line's width a panel's region may lie and still have that line as a side. */
export const SLANT_REACH_CELLS = 2;
/** A slanted line is a side of a panel when the panel's region lies beside it along at least this share of its length. */
export const SLANT_SIDE_SHARE = 0.5;
/** Two directions of a slanted line count as as steep as level when one is at most this many times the other: about 40 to 50 degrees. */
const DIAGONAL_RATIO = 1.2;

/**
 * This plugin's slanted black lines as they are after the planned changes: those on the page that no change takes away,
 * then the planned ones that no later change takes away. A panel with one of these as a side is split and merged as a
 * panel with four straight sides (`fourSidedPanel`).
 */
export function slantedLinesNow(changes: PlannedChange[], page: PageLines | null): OwnLine[] {
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  const onPage = (page?.slanted ?? []).filter(l => !(l.kind === 'page' && gone.has(l.ref)));
  const planned = plannedLines(changes)
    .filter(l => !l.white && spanOf(l) === null)
    .map((l): OwnLine => ({kind: 'planned', a: l.a, b: l.b, widthPx: l.widthPx, units: l.units, penColor: l.penColor}));
  return [...onPage, ...planned];
}

/**
 * One side of a panel with four straight sides (`QuadFrame`): the middle line of its border from corner `a` to corner
 * `b`, its thickness, whether a border was found, and `own`, this plugin's black line that is the side, which a split
 * takes away and draws again in pieces. A `slanted` side is neither level nor upright, and `line` is its border
 * (`SlantBorder`): this plugin's line when `own` is set, otherwise a border of the template or of the user's own drawing,
 * which a white mark covers (`coverSlant`).
 * `probe` is, for a level or upright side, the coordinate across it just inside the panel, from where its border is
 * measured.
 */
export type QuadSide = FrameSide & {a: Point; b: Point; slanted: boolean; line: SlantBorder | null; own: OwnLine | null; probe: number};

/**
 * A panel with four straight sides, each level, upright or slanted: its corners on the middle lines of its borders (top
 * left, top right, bottom right, bottom left) and its sides. Each side runs from its lower corner to its higher one: the top
 * and the bottom from left to right, the left and the right from top to bottom. Split and Merge use it for a panel with a
 * slanted side; a rectangle keeps its `Frame`.
 */
export type QuadFrame = {corners: [Point, Point, Point, Point]; sides: Record<Side, QuadSide>};

/**
 * A slanted border: its middle line and its width, placed as `coversPixel` places a line of that width, so a new line with the
 * same ends lies on the same pixels. `ends` is set when `a` and `b` are the line's own two ends (this plugin's line or the
 * user's); otherwise the border was measured in the template (`measureSlant`), and `a` and `b` are two points on it.
 */
export type SlantBorder = SlantedLine & {ends: boolean};

/** The shape cuts are placed in: the rectangle of a panel's `Frame`, or a panel with four straight sides. */
export type PanelShape = Rect | QuadFrame;

/** True when the shape is a panel with four straight sides, not a rectangle. */
export function isQuad(shape: PanelShape): shape is QuadFrame {
  return 'corners' in shape;
}

const vsub = (p: Point, q: Point): Point => ({x: p.x - q.x, y: p.y - q.y});
const vadd = (p: Point, q: Point): Point => ({x: p.x + q.x, y: p.y + q.y});
const vmul = (p: Point, k: number): Point => ({x: p.x * k, y: p.y * k});
const vdot = (p: Point, q: Point): number => p.x * q.x + p.y * q.y;
const vcross = (p: Point, q: Point): number => p.x * q.y - p.y * q.x;
const vunit = (p: Point): Point => {
  const l = Math.hypot(p.x, p.y);
  return l > 0 ? {x: p.x / l, y: p.y / l} : {x: 0, y: 0};
};
const lerp = (p: Point, q: Point, t: number): Point => ({x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t});

/** A straight line without ends: a point on it and its direction. */
export type InfLine = {p: Point; d: Point};

/** Where two lines cross, or null when they run side by side. */
function meet(l: InfLine, m: InfLine): Point | null {
  const den = vcross(l.d, m.d);
  if (Math.abs(den) < 1e-9) {
    return null;
  }
  return vadd(l.p, vmul(l.d, vcross(vsub(m.p, l.p), m.d) / den));
}

/** The two corners of a side, from its lower corner to its higher one. */
function quadSideEnds(corners: [Point, Point, Point, Point], side: Side): [Point, Point] {
  const [tl, tr, br, bl] = corners;
  switch (side) {
    case 'top':
      return [tl, tr];
    case 'right':
      return [tr, br];
    case 'bottom':
      return [bl, br];
    default:
      return [tl, bl];
  }
}

/** The point at a share (0 to 1) along a side, from its lower corner. */
export function quadPoint(quad: QuadFrame, side: Side, share: number): Point {
  const s = quad.sides[side];
  return lerp(s.a, s.b, share);
}

/** The length of a side between its corners. */
function sideLength(quad: QuadFrame, side: Side): number {
  const s = quad.sides[side];
  return Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
}

/** True when the four corners make a convex shape, turning the same way at each corner. */
function isConvexQuad(c: Point[]): boolean {
  const turns = c.map((p, i) => vcross(vsub(c[(i + 1) % 4], p), vsub(c[(i + 2) % 4], c[(i + 1) % 4])));
  return turns.every(t => t > 0);
}

/** A panel's region in cells: its cells' count, their middle, and the cells' bounds. */
function regionStats(panel: SelectedPanel): RegionStats {
  const key = `${panel.bounds.left},${panel.bounds.top},${panel.bounds.right},${panel.bounds.bottom}`;
  const kept = statsKept.get(panel.region)?.get(key);
  if (kept) {
    return kept;
  }
  const stats = measureStats(panel);
  statsKept.set(panel.region, (statsKept.get(panel.region) ?? new Map<string, RegionStats>()).set(key, stats));
  return stats;
}

type RegionStats = {count: number; centre: Point; c0: number; c1: number; r0: number; r1: number};
/** `regionStats` once per region and bounds: the rules that measure one panel ask for it many times (TASK-0085). */
const statsKept = new WeakMap<CellGrid, Map<string, RegionStats>>();

/** `regionStats` worked out. */
function measureStats(panel: SelectedPanel): RegionStats {
  const {region} = panel;
  const {cols, rows, cell} = region;
  const c0 = Math.max(0, Math.floor(panel.bounds.left / cell));
  const c1 = Math.min(cols - 1, Math.ceil(panel.bounds.right / cell) - 1);
  const r0 = Math.max(0, Math.floor(panel.bounds.top / cell));
  const r1 = Math.min(rows - 1, Math.ceil(panel.bounds.bottom / cell) - 1);
  // Summed run by run (TASK-0085): the sums are whole numbers, so they come out the same as cell by cell.
  const rr = runsOf(region);
  let count = 0;
  let sx = 0;
  let sy = 0;
  for (let r = r0; r <= r1; r++) {
    eachRun(rr, r, c0, c1, (a, b) => {
      const n = b - a + 1;
      count += n;
      sx += ((a + b) * n) / 2;
      sy += r * n;
    });
  }
  const centre = count > 0 ? {x: (sx / count + 0.5) * cell, y: (sy / count + 0.5) * cell} : {x: 0, y: 0};
  return {count, centre, c0, c1, r0, r1};
}

/**
 * How far from a slanted line's middle the region of a panel beside it may start. The walls paint a line as a square of
 * cells round each cell on its path, half its width in whole cells to each side, so a thick line takes more room across a
 * slant than its width; at the least it is half the line's width and SLANT_REACH_CELLS cells.
 */
function slantReach(l: {a: Point; b: Point; widthPx: number}, cell: number): number {
  const u = vunit(vsub(l.b, l.a));
  const painted = (Math.ceil(l.widthPx / 2 / cell) + 1.5) * cell * (Math.abs(u.x) + Math.abs(u.y));
  return Math.max(l.widthPx / 2 + SLANT_REACH_CELLS * cell, painted);
}

/** The share of a slanted line's length along which the panel's region lies beside it, within `slantReach` of the line. */
function touchShare(panel: SelectedPanel, l: {a: Point; b: Point; widthPx: number}): number {
  return touchWalk(panel, l, null) as number;
}

/**
 * True when `touchShare` is at least `share`: the same walk, which stops once the answer is known (TASK-0085, seventh
 * round). `hits / (steps + 1) >= share` and `hits >= share * (steps + 1)` agree, as the walk counts whole points.
 */
function touchesAlong(panel: SelectedPanel, l: {a: Point; b: Point; widthPx: number}, share: number): boolean {
  return touchWalk(panel, l, share) as boolean;
}

/** `touchShare` when `share` is null, else `touchesAlong`. */
function touchWalk(panel: SelectedPanel, l: {a: Point; b: Point; widthPx: number}, share: number | null): number | boolean {
  const {region} = panel;
  const {cols, rows, cell} = region;
  const reach = slantReach(l, cell);
  const n = Math.ceil(reach / cell);
  const steps = Math.max(1, Math.ceil(Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y) / cell));
  // Read from the region's runs (TASK-0085): on each row, the cell of a run nearest the point is the only one that can
  // be nearest, so it alone is measured. That gives the same answer as every cell of the square round the point.
  const runs = runsOf(region);
  const need = share === null ? 0 : share * (steps + 1);
  let hits = 0;
  for (let k = 0; k <= steps; k++) {
    if (share !== null && (hits >= need || hits + (steps + 1 - k) < need)) {
      return hits >= need;
    }
    const p = lerp(l.a, l.b, k / steps);
    const c = Math.floor(p.x / cell);
    const r = Math.floor(p.y / cell);
    const lo = Math.max(0, c - n);
    const hi = Math.min(cols - 1, c + n);
    let hit = false;
    for (let rr = Math.max(0, r - n); rr <= Math.min(rows - 1, r + n) && !hit; rr++) {
      const dy = (rr + 0.5) * cell - p.y;
      for (let q = runs.start[rr]; q < runs.start[rr + 1] && !hit; q++) {
        const a = Math.max(lo, runs.runs[2 * q]);
        const b = Math.min(hi, runs.runs[2 * q + 1]);
        if (a <= b) {
          const cc = Math.min(b, Math.max(a, c));
          hit = Math.hypot((cc + 0.5) * cell - p.x, dy) <= reach;
        }
      }
    }
    hits += hit ? 1 : 0;
  }
  return share === null ? hits / (steps + 1) : hits >= need;
}

/** The distance from a point to a line without ends. */
function distanceTo(p: Point, l: {a: Point; b: Point}): number {
  const d = vunit(vsub(l.b, l.a));
  return Math.abs(vcross(d, vsub(p, l.a)));
}

/**
 * The slanted lines, this plugin's or the user's, that are sides of the panel, by side. A line is a side when the
 * panel's region lies beside it along at least SLANT_SIDE_SHARE of its length (`touchShare`). A line that runs more up and down than across is the
 * left or right side, the other way the top or bottom, whichever lies towards it from the region's middle. When two lines
 * claim one side, as across a narrow gap, the one nearer the region's middle wins.
 */
export function slantedSidesOf<T extends SlantedLine>(panel: SelectedPanel, lines: T[]): Partial<Record<Side, T>> {
  if (panel.emptyPage || lines.length === 0) {
    return {};
  }
  const {centre} = regionStats(panel);
  const b = panel.bounds;
  const best: Partial<Record<Side, {line: T; d: number}>> = {};
  for (const l of lines) {
    const reach = slantReach(l, panel.region.cell) + panel.region.cell;
    if (Math.max(l.a.x, l.b.x) + reach < b.left || Math.min(l.a.x, l.b.x) - reach > b.right || Math.max(l.a.y, l.b.y) + reach < b.top || Math.min(l.a.y, l.b.y) - reach > b.bottom) {
      continue;
    }
    if (!touchesAlong(panel, l, SLANT_SIDE_SHARE)) {
      continue;
    }
    let side: Side;
    if (runsSteep(panel, l)) {
      const x = l.a.x + ((l.b.x - l.a.x) * (centre.y - l.a.y)) / (l.b.y - l.a.y);
      side = centre.x > x ? 'left' : 'right';
    } else {
      const y = l.a.y + ((l.b.y - l.a.y) * (centre.x - l.a.x)) / (l.b.x - l.a.x);
      side = centre.y > y ? 'top' : 'bottom';
    }
    const d = distanceTo(centre, l);
    const now = best[side];
    if (!now || d < now.d) {
      best[side] = {line: l, d};
    }
  }
  const out: Partial<Record<Side, T>> = {};
  for (const side of SIDES) {
    const found = best[side];
    if (found) {
      out[side] = found.line;
    }
  }
  return out;
}

/**
 * For a level or upright side of a panel's region: the line of cells most of the region's edge on that side lies on (the
 * top row for the top, and so on), and the columns or rows along which the edge lies there. A slanted side next to it
 * leaves the edge elsewhere, so the most common line is the side's own.
 */
function flatEdge(panel: SelectedPanel, side: Side): {line: number; along: number[]} {
  const s = regionStats(panel);
  const kept = edgesKept.get(s) ?? new Map<Side, {line: number; along: number[]}>();
  edgesKept.set(s, kept);
  let edge = kept.get(side);
  if (!edge) {
    edge = measureFlatEdge(panel, side, s);
    kept.set(side, edge);
  }
  return edge;
}
/** `flatEdge` by the region's stats and the side, worked out once per region and bounds. */
const edgesKept = new WeakMap<RegionStats, Map<Side, {line: number; along: number[]}>>();

/** `flatEdge` worked out. */
function measureFlatEdge(panel: SelectedPanel, side: Side, s: RegionStats): {line: number; along: number[]} {
  const {region} = panel;
  const level = isLevel(side);
  const edges = new Map<number, number[]>();
  const [lo, hi] = level ? [s.c0, s.c1] : [s.r0, s.r1];
  const low = side === 'top' || side === 'left';
  // The edge on each column (or row), read from the region's runs (TASK-0085).
  const rr = runsOf(region);
  const ends = level ? columnEnds(rr, lo, hi, s.r0, s.r1, !low) : null;
  for (let k = lo; k <= hi; k++) {
    const edge = ends ? ends[k - lo] : endOnRow(rr, k, s.c0, s.c1, !low);
    if (edge >= 0) {
      const list = edges.get(edge);
      if (list) {
        list.push(k);
      } else {
        edges.set(edge, [k]);
      }
    }
  }
  let line = level ? (side === 'top' ? s.r0 : s.r1) : side === 'left' ? s.c0 : s.c1;
  let along: number[] = [];
  for (const [e, ks] of edges) {
    if (ks.length > along.length) {
      line = e;
      along = ks;
    }
  }
  return {line, along};
}

/**
 * True when a slanted line is a panel's left or right side, not its top or bottom: it runs more up and down than across.
 * Near 45 degrees that says nothing, so there the panel's own edges decide: a line that is the right side of a panel has a
 * level top and bottom beside it, longer than the upright bits of its left and right edges on the slant's side.
 */
function runsSteep(panel: SelectedPanel, l: {a: Point; b: Point}): boolean {
  const dx = Math.abs(l.b.x - l.a.x);
  const dy = Math.abs(l.b.y - l.a.y);
  if (Math.max(dx, dy) > DIAGONAL_RATIO * Math.min(dx, dy)) {
    return dy > dx;
  }
  const {centre} = regionStats(panel);
  const mid = lerp(l.a, l.b, 0.5);
  const upright = flatEdge(panel, mid.x > centre.x ? 'right' : 'left').along.length;
  const level = flatEdge(panel, mid.y > centre.y ? 'bottom' : 'top').along.length;
  return upright === level ? dy > dx : upright < level;
}

/** The line a side lies on: level or upright at its `centre`, or along its slanted border. */
function sideLine(side: Side, s: {centre: number; line: SlantBorder | null}): InfLine {
  if (s.line) {
    return {p: s.line.a, d: vsub(s.line.b, s.line.a)};
  }
  return isLevel(side) ? {p: {x: 0, y: s.centre}, d: {x: 1, y: 0}} : {p: {x: s.centre, y: 0}, d: {x: 0, y: 1}};
}

/** The corners where the sides' lines meet, or null when two of them run side by side. */
function cornersOf(sides: Record<Side, {centre: number; line: SlantBorder | null}>): [Point, Point, Point, Point] | null {
  const line = (s: Side) => sideLine(s, sides[s]);
  const tl = meet(line('top'), line('left'));
  const tr = meet(line('top'), line('right'));
  const br = meet(line('bottom'), line('right'));
  const bl = meet(line('bottom'), line('left'));
  return tl && tr && br && bl ? [tl, tr, br, bl] : null;
}

/** The outward normal of each side of a convex shape whose corners run top left, top right, bottom right, bottom left. */
function outwardNormals(c: [Point, Point, Point, Point]): Point[] {
  return c.map((p, i) => {
    const d = vunit(vsub(c[(i + 1) % 4], p));
    return {x: d.y, y: -d.x};
  });
}

/**
 * True when the panel's region fills the four-sided shape: give or take RECTANGLE_GIVE_CELLS (or RECTANGLE_GIVE_SHARE of
 * the region), no cell of the region lies outside the shape grown by half its borders and two cells, and no cell inside
 * the shape shrunk by as much is missing from the region.
 */
function fillsQuad(panel: SelectedPanel, corners: [Point, Point, Point, Point], thickness: number[]): boolean {
  const {region} = panel;
  const {cols, rows, cell} = region;
  const s = regionStats(panel);
  const normals = outwardNormals(corners);
  const margin = thickness.map(t => t / 2 + 2 * cell);
  const xs = corners.map(p => p.x);
  const ys = corners.map(p => p.y);
  const pad = Math.max(...margin) + cell;
  const c0 = Math.max(0, Math.floor((Math.min(...xs) - pad) / cell));
  const c1 = Math.min(cols - 1, Math.ceil((Math.max(...xs) + pad) / cell));
  const r0 = Math.max(0, Math.floor((Math.min(...ys) - pad) / cell));
  const r1 = Math.min(rows - 1, Math.ceil((Math.max(...ys) + pad) / cell));
  let outside = 0;
  let missing = 0;
  // Row by row (TASK-0085): along a row a cell's distance past each side grows or shrinks steadily, so the cells inside the
  // shrunk shape, and the cells not outside the grown one, are one stretch of the row each. Their ends are worked out and
  // then checked with the same sums a walk cell by cell makes; the region's runs count what lies in them.
  const rr = runsOf(region);
  const [lo, hi] = [Math.min(c0, s.c0), Math.max(c1, s.c1)];
  for (let r = Math.min(r0, s.r0); r <= Math.max(r1, s.r1); r++) {
    let [inLo, inHi, keepLo, keepHi] = [lo, hi, lo, hi];
    for (let i = 0; i < 4; i++) {
      const q = corners[i];
      const n = normals[i];
      const m = margin[i];
      const across = ((r + 0.5) * cell - q.y) * n.y;
      const inside = (c: number) => ((c + 0.5) * cell - q.x) * n.x + across < -m;
      const notOut = (c: number) => !(((c + 0.5) * cell - q.x) * n.x + across > m);
      const meets = (t: number) => ((t - across) / n.x + q.x) / cell - 0.5;
      if (n.x > 0) {
        inHi = lastHolding(inLo, inHi, Math.floor(meets(-m)), inside);
        keepHi = lastHolding(keepLo, keepHi, Math.floor(meets(m)), notOut);
      } else if (n.x < 0) {
        inLo = firstHolding(inLo, inHi, Math.ceil(meets(-m)), inside);
        keepLo = firstHolding(keepLo, keepHi, Math.ceil(meets(m)), notOut);
      } else {
        inHi = inLo <= inHi && !inside(inLo) ? inLo - 1 : inHi;
        keepHi = keepLo <= keepHi && !notOut(keepLo) ? keepLo - 1 : keepHi;
      }
    }
    if (inLo <= inHi) {
      missing += inHi - inLo + 1 - countOnRow(rr, r, inLo, inHi);
    }
    outside += countOnRow(rr, r, lo, hi) - (keepLo <= keepHi ? countOnRow(rr, r, keepLo, keepHi) : 0);
  }
  const give = Math.max(RECTANGLE_GIVE_CELLS, s.count * RECTANGLE_GIVE_SHARE);
  return outside <= give && missing <= give;
}

/**
 * The last column from lo to hi where `test` holds, for a test that holds on a first part of the row; lo - 1 when it holds
 * nowhere. It starts from a guess and steps, so a good guess costs two or three tests.
 */
function lastHolding(lo: number, hi: number, guess: number, test: (c: number) => boolean): number {
  let c = Number.isFinite(guess) ? Math.min(hi, Math.max(lo - 1, guess)) : lo - 1;
  while (c < hi && test(c + 1)) {
    c++;
  }
  while (c >= lo && !test(c)) {
    c--;
  }
  return c;
}

/** The first column from lo to hi where `test` holds, for a test that holds on a last part of the row; hi + 1 when it holds nowhere. */
function firstHolding(lo: number, hi: number, guess: number, test: (c: number) => boolean): number {
  let c = Number.isFinite(guess) ? Math.max(lo, Math.min(hi + 1, guess)) : hi + 1;
  while (c > lo && test(c - 1)) {
    c--;
  }
  while (c <= hi && !test(c)) {
    c++;
  }
  return c;
}

/** The convex hull of a panel's region, in cell units; empty when the region has no cells. Worked out once per region and bounds. */
function regionHull(panel: SelectedPanel): Point[] {
  const s = regionStats(panel);
  let hull = hullsKept.get(s);
  if (!hull) {
    hull = measureHull(panel, s);
    hullsKept.set(s, hull);
  }
  return hull;
}
/** `regionHull` by the region's stats, which are kept once per region and bounds (`regionStats`). */
const hullsKept = new WeakMap<RegionStats, Point[]>();

/** `regionHull` worked out. */
function measureHull(panel: SelectedPanel, s: RegionStats): Point[] {
  const {region} = panel;
  const pts: Point[] = [];
  const rr = runsOf(region);
  for (let r = s.r0; r <= s.r1; r++) {
    const lo = endOnRow(rr, r, s.c0, s.c1, false);
    const hi = endOnRow(rr, r, s.c0, s.c1, true);
    if (lo >= 0) {
      pts.push({x: lo, y: r}, {x: lo, y: r + 1}, {x: hi + 1, y: r}, {x: hi + 1, y: r + 1});
    }
  }
  return hullOf(pts);
}

/** The convex hull of these points; none for fewer than three. */
function hullOf(pts: Point[]): Point[] {
  if (pts.length < 3) {
    return [];
  }
  // Monotone chain, in cell units.
  const sorted = [...pts].sort((p, q) => p.x - q.x || p.y - q.y);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length >= 2 && vcross(vsub(out[out.length - 1], out[out.length - 2]), vsub(p, out[out.length - 2])) <= 0) {
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/**
 * True when the panel's region is convex: it fills the convex hull of its cells, give or take the steps a slanted edge makes
 * on the 4 px cells. A panel that is not a rectangle and is convex has a slanted side; an L shape is not convex.
 */
export function isConvexRegion(panel: SelectedPanel): boolean {
  return fillsHull(regionHull(panel), regionStats(panel).count);
}

/** True when `count` cells fill this hull, give or take the steps a slanted edge makes. */
function fillsHull(hull: Point[], count: number): boolean {
  if (hull.length === 0) {
    return true;
  }
  let area = 0;
  let steps = 0;
  hull.forEach((p, i) => {
    const q = hull[(i + 1) % hull.length];
    area += vcross(p, q) / 2;
    const dx = Math.abs(q.x - p.x);
    const dy = Math.abs(q.y - p.y);
    steps += dx > 0 && dy > 0 ? Math.max(dx, dy) : 0;
  });
  const missing = Math.abs(area) - count;
  return missing <= steps + 2 * Math.max(RECTANGLE_GIVE_CELLS, count * RECTANGLE_GIVE_SHARE);
}

/** A side whose border rises or falls at most this many pixels from end to end is level (or upright), not slanted. */
export const SLANT_MIN_RISE_PX = WHITE_MARK_PAD_PX;
/** How far an edge of a measured slanted border may lie from a straight line, in pixels, on one pixel line across it. */
const SLANT_FIT_PX = 2;
/** The share of the pixel lines across a slanted border that must fit; other ink may cross or touch it on the rest. */
const SLANT_FIT_SHARE = 0.9;
/** How far past the panel's edge a slanted template border is looked for, and the thickest one across the page's own way. */
const SLANT_LOOK_PX = 20;
const SLANT_RUN_MAX_PX = 48;

/** The middle of a line's pixels less the coordinate it is drawn at: half a pixel for an odd width, a whole one for an even (`coversPixel`). */
const penShift = (widthPx: number): number => {
  const w = Math.max(1, Math.round(widthPx));
  return w / 2 - Math.floor((w - 1) / 2);
};

/** The white marks on the page once the planned changes are done: this plugin's marks on the note and the planned ones. */
function whitesNow(ctx: PlanContext, removes: OwnLine[] = []): PlannedLine[] {
  const gone = (l: OwnLine) => removes.some(r => sameOwnLine(r, l));
  return [
    ...(ctx.page?.whites ?? []).filter(l => !gone(l) && !removedPageLines(ctx.changes).some(r => sameOwnLine(r, l))),
    ...plannedLines(ctx.changes).filter(l => l.white),
  ].map(l => ({a: l.a, b: l.b, white: true, widthPx: l.widthPx, units: l.units, penColor: WHITE_PEN}));
}

/** True when a pixel lies so near a line that the line may cover it; a quick test before `coversPixel`. */
const nearLine = (l: PlannedLine, x: number, y: number) =>
  x >= Math.min(l.a.x, l.b.x) - l.widthPx - 2 && x <= Math.max(l.a.x, l.b.x) + l.widthPx + 2 && y >= Math.min(l.a.y, l.b.y) - l.widthPx - 2 && y <= Math.max(l.a.y, l.b.y) + l.widthPx + 2;

/**
 * The user's own slanted lines that can be a side of the panel: straight lines on the ticked layers that still show on the
 * walls (a white mark covers one that a planned change replaced) and have the panel on one side only. A line inside the
 * panel has the panel on both sides and is no border of it.
 */
function userSlants(walls: CellGrid, panel: SelectedPanel, page: PageLines | null): SlantBorder[] {
  const {centre} = regionStats(panel);
  const steps = 20;
  return (page?.userLines ?? [])
    .filter(l => {
      if (Math.min(Math.abs(l.a.x - l.b.x), Math.abs(l.a.y - l.b.y)) <= SLANT_MIN_RISE_PX || touchShare(panel, l) < SLANT_SIDE_SHARE) {
        return false;
      }
      const d = vunit(vsub(l.b, l.a));
      const n = {x: -d.y, y: d.x};
      const out = vmul(n, (vdot(vsub(l.a, centre), n) < 0 ? -1 : 1) * slantReach(l, walls.cell));
      let shows = 0;
      let beyond = 0;
      for (let k = 0; k <= steps; k++) {
        const p = lerp(l.a, l.b, k / steps);
        shows += cellIn(walls, p) ? 1 : 0;
        beyond += cellIn(panel.region, vadd(p, out)) ? 1 : 0;
      }
      return shows >= (steps + 1) / 2 && beyond <= (steps + 1) / 4;
    })
    .map(l => ({a: l.a, b: l.b, widthPx: l.widthPx, ends: true}));
}

/** For each side of a panel's region, the part of the hull that faces that way: its first and last line of cells along the side. */
function sideRanges(hull: Point[]): Partial<Record<Side, [number, number]>> {
  const out: Partial<Record<Side, [number, number]>> = {};
  const centre = vmul(hull.reduce(vadd, {x: 0, y: 0}), 1 / Math.max(1, hull.length));
  hull.forEach((p, i) => {
    const q = hull[(i + 1) % hull.length];
    const flat = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
    const mid = lerp(p, q, 0.5);
    const side: Side = flat ? (mid.y < centre.y ? 'top' : 'bottom') : mid.x < centre.x ? 'left' : 'right';
    const [lo, hi] = flat ? [Math.min(p.x, q.x), Math.max(p.x, q.x)] : [Math.min(p.y, q.y), Math.max(p.y, q.y)];
    const now = out[side];
    out[side] = now ? [Math.min(now[0], lo), Math.max(now[1], hi)] : [lo, hi];
  });
  return out;
}

/**
 * One side of a panel read as a slanted border in the template's pixels (TASK-0067). On every pixel line across the side,
 * from just inside the panel outwards, the first run of ink is the border. A straight line goes through the middles of
 * those runs, and the border is straight and of even width when both its edges lie within SLANT_FIT_PX of that line on
 * SLANT_FIT_SHARE of the pixel lines. `dark` is the template's ink that no white mark covers.
 *
 * 'flat': the side is level or upright (`SLANT_MIN_RISE_PX`). 'bad': a template border lies along the side, but it is
 * curved, ragged or of uneven width. 'none': no template border lies along it, or the side has a step in it (an L shape).
 */
function measureSlant(panel: SelectedPanel, side: Side, range: [number, number], dark: (x: number, y: number) => boolean, memo: SlantMemo | null = null): SlantBorder | 'flat' | 'bad' | 'none' {
  const {region} = panel;
  const {cols, cell} = region;
  const s = regionStats(panel);
  const level = isLevel(side);
  const o = OUTWARD[side];
  const length = range[1] - range[0];
  const trim = Math.min(3, Math.floor(length / 8));
  const [k0, k1] = [range[0] + trim, range[1] - trim];
  if (k1 - k0 < 4) {
    return 'none';
  }
  const [first, last] = level ? [s.r0, s.r1] : [s.c0, s.c1];
  const edges: number[] = [];
  const counts = new Map<number, number>();
  let jump = false;
  // The region's first cell on each column (or row) from the outside, read from its runs (TASK-0085); one step past the
  // far end where the column has none, as a walk cell by cell would stop.
  const rr = runsOf(region);
  const inPage = k0 >= 0 && k1 <= (level ? cols : region.rows);
  const ends = level && inPage ? columnEnds(rr, k0, k1 - 1, first, last, o > 0) : null;
  for (let k = k0; k < k1; k++) {
    let e = o < 0 ? first : last;
    if (inPage) {
      const found = ends ? ends[k - k0] : endOnRow(rr, k, first, last, o > 0);
      e = found >= 0 ? found : o < 0 ? last + 1 : first - 1;
    }
    while (!inPage && e >= first && e <= last && region.cells[level ? e * cols + k : k * cols + e] !== 1) {
      e -= o;
    }
    if (edges.length > 0 && Math.abs(e - edges[edges.length - 1]) > 3) {
      jump = true;
    }
    edges.push(e);
    counts.set(e, (counts.get(e) ?? 0) + 1);
  }
  if (Math.max(...counts.values()) >= SLANT_FIT_SHARE * edges.length) {
    return 'flat';
  }
  // The pixels read below are those along these edges: with the same ink and white marks, the answer is the same.
  const known = memo && memoOf(memo);
  const key = known ? [side, range[0], range[1], cell, edges.join(',')].join(' ') : '';
  const before = known?.get(key);
  // Where the pixels are read, for `reportSlantReadsTo`: kept with the answer, or read again with it.
  const readsKept = known && slantReadsTo ? spansOf(known) : null;
  const spansBefore = readsKept?.get(key);
  if (before !== undefined && (!slantReadsTo || spansBefore)) {
    if (slantReadsTo && spansBefore) {
      slantReadsTo(spansBefore);
    }
    return typeof before === 'string' ? before : {...before, a: {...before.a}, b: {...before.b}};
  }
  const spans: SlantReads | null = slantReadsTo ? {level, v0: k0 * cell, lo: new Int32Array((k1 - k0) * cell), hi: new Int32Array((k1 - k0) * cell)} : null;
  const out = slantFromPixels(range, level, o, cell, k0, k1, edges, jump, dark, length, spans);
  if (spans && slantReadsTo) {
    slantReadsTo(spans);
    readsKept?.set(key, spans);
  }
  if (known) {
    if (known.size >= SLANT_MEMO_MAX) {
      known.clear();
    }
    known.set(key, typeof out === 'string' ? out : {...out, a: {...out.a}, b: {...out.b}});
  }
  return out;
}

/**
 * The pixels `measureSlant` read along one side: on each pixel line across the side (`v0` and on, a column for a top or
 * bottom side, else a row), from `lo` to `hi` across it.
 */
export type SlantReads = {level: boolean; v0: number; lo: Int32Array; hi: Int32Array};
/** Who is told where `measureSlant` reads the template's pixels (`reportSlantReadsTo`). */
let slantReadsTo: ((reads: SlantReads) => void) | null = null;

/**
 * Tells `fn` the pixels each `measureSlant` reads from now on, null to stop (TASK-0085). A kept panel whose measuring read
 * no pixel that a later white mark covers keeps its facts.
 */
export function reportSlantReadsTo(fn: ((reads: SlantReads) => void) | null): void {
  slantReadsTo = fn;
}

/** Where the pixels were read for each answer kept in a memory of `measureSlant`, made only while someone is told. */
const slantSpans = new WeakMap<Map<string, unknown>, Map<string, SlantReads>>();
function spansOf(known: Map<string, unknown>): Map<string, SlantReads> {
  let out = slantSpans.get(known);
  if (!out) {
    out = new Map();
    slantSpans.set(known, out);
  }
  if (out.size >= SLANT_MEMO_MAX) {
    out.clear();
  }
  return out;
}

/** The ink a slanted side is read in, and the white marks near the panel as text: `measureSlant` keeps its answers for these. */
type SlantMemo = {ink: object; whites: string};
/** How many answers are kept for one page's ink and white marks before they are let go. */
const SLANT_MEMO_MAX = 400;
const slantMemos = new WeakMap<object, Map<string, Map<string, SlantBorder | 'flat' | 'bad' | 'none'>>>();

/** The answers of `measureSlant` kept for this ink and these white marks. */
function memoOf(memo: SlantMemo): Map<string, SlantBorder | 'flat' | 'bad' | 'none'> {
  let byWhites = slantMemos.get(memo.ink);
  if (!byWhites) {
    byWhites = new Map();
    slantMemos.set(memo.ink, byWhites);
  }
  let known = byWhites.get(memo.whites);
  if (!known) {
    if (byWhites.size >= SLANT_MEMO_MAX) {
      byWhites.clear();
    }
    known = new Map();
    byWhites.set(memo.whites, known);
  }
  return known;
}

/** The part of `measureSlant` that reads the pixels along the region's edges on the side. */
function slantFromPixels(range: [number, number], level: boolean, o: number, cell: number, k0: number, k1: number, edges: number[], jump: boolean, dark: (x: number, y: number) => boolean, length: number, spans: SlantReads | null = null): SlantBorder | 'flat' | 'bad' | 'none' {
  // The border on each pixel line across the side: `v` along the side, and its first and last edge across it.
  const runs: {v: number; lo: number; hi: number}[] = [];
  const total = edges.length * cell;
  for (let v = k0 * cell; v < k1 * cell; v++) {
    const at = (pos: number) => (level ? dark(v, pos) : dark(pos, v));
    const e = edges[Math.floor(v / cell) - k0];
    let pos = o < 0 ? (e + 1) * cell - 1 : e * cell;
    const first = pos;
    for (let k = 0; k < SLANT_LOOK_PX && !at(pos); k++) {
      pos += o;
    }
    if (!at(pos)) {
      if (spans) {
        [spans.lo[v - spans.v0], spans.hi[v - spans.v0]] = [Math.min(first, pos), Math.max(first, pos)];
      }
      continue;
    }
    let end = pos;
    while (at(end + o) && Math.abs(end - pos) < SLANT_RUN_MAX_PX) {
      end += o;
    }
    if (spans) {
      // The last pixel read is the one past the run.
      [spans.lo[v - spans.v0], spans.hi[v - spans.v0]] = [Math.min(first, end + o), Math.max(first, end + o)];
    }
    runs.push({v: v + 0.5, lo: Math.min(pos, end), hi: Math.max(pos, end) + 1});
  }
  if (runs.length < SLANT_FIT_SHARE * total) {
    return 'none';
  }
  const middle = (list: number[]) => [...list].sort((p, q) => p - q)[Math.floor(list.length / 2)];
  const third = Math.max(1, Math.floor(runs.length / 3));
  const [low, high] = [runs.slice(0, third), runs.slice(-third)];
  const mid = (r: {lo: number; hi: number}) => (r.lo + r.hi) / 2;
  const [v0, v1] = [middle(low.map(r => r.v)), middle(high.map(r => r.v))];
  const [m0, m1] = [middle(low.map(mid)), middle(high.map(mid))];
  const usual = middle(runs.map(r => r.hi - r.lo));
  let slope = (m1 - m0) / Math.max(1, v1 - v0);
  let base = m0 - slope * v0;
  let across = usual;
  for (let round3 = 0; round3 < 3; round3++) {
    const fit = runs.filter(r => Math.abs(mid(r) - base - slope * r.v) <= 2 * SLANT_FIT_PX && Math.abs(r.hi - r.lo - usual) <= 2 * SLANT_FIT_PX);
    if (fit.length < 2) {
      break;
    }
    const mv = fit.reduce((sum, r) => sum + r.v, 0) / fit.length;
    const mm = fit.reduce((sum, r) => sum + mid(r), 0) / fit.length;
    const vv = fit.reduce((sum, r) => sum + (r.v - mv) ** 2, 0);
    slope = vv > 0 ? fit.reduce((sum, r) => sum + (r.v - mv) * (mid(r) - mm), 0) / vv : 0;
    base = mm - slope * mv;
    across = fit.reduce((sum, r) => sum + r.hi - r.lo, 0) / fit.length;
  }
  const good = runs.filter(r => Math.abs(r.lo - (base + slope * r.v - across / 2)) <= SLANT_FIT_PX && Math.abs(r.hi - (base + slope * r.v + across / 2)) <= SLANT_FIT_PX);
  if (good.length < SLANT_FIT_SHARE * total) {
    return jump ? 'none' : 'bad';
  }
  if (Math.abs(slope) * length * cell <= SLANT_MIN_RISE_PX) {
    return 'flat';
  }
  // The width square to the border, and its middle line where a line of that width is drawn on the same pixels.
  const widthPx = Math.max(1, Math.round(across / Math.hypot(1, slope)));
  const shift = penShift(widthPx);
  const point = (v: number): Point => (level ? {x: v - shift, y: base + slope * v - shift} : {x: base + slope * v - shift, y: v - shift});
  return {a: point(range[0] * cell), b: point(range[1] * cell), widthPx, ends: false};
}

/**
 * The slanted sides of a panel that are not this plugin's lines (TASK-0067): the user's own straight lines (`userSlants`)
 * first, then the template's borders (`measureSlant`). `bad` is set when a side has a template border that is not one
 * straight border of even width.
 */
function foreignSlants(walls: CellGrid, panel: SelectedPanel, ctx: PlanContext, own: Partial<Record<Side, OwnLine>>): {sides: Partial<Record<Side, SlantBorder>>; bad: boolean} {
  const sides = slantedSidesOf(panel, userSlants(walls, panel, ctx.page));
  let bad = false;
  const ink = ctx.ink;
  if (ink) {
    // Only the white marks near the panel can cover a pixel that `measureSlant` reads: it reads no further out than the
    // panel's cells, the look past its edge and the widest border (TASK-0085).
    const b = panel.bounds;
    const reach = SLANT_LOOK_PX + SLANT_RUN_MAX_PX + 4 * panel.region.cell;
    const whites = whitesNow(ctx).filter(
      l =>
        Math.max(l.a.x, l.b.x) + l.widthPx + 2 >= b.left - reach &&
        Math.min(l.a.x, l.b.x) - l.widthPx - 2 <= b.right + reach &&
        Math.max(l.a.y, l.b.y) + l.widthPx + 2 >= b.top - reach &&
        Math.min(l.a.y, l.b.y) - l.widthPx - 2 <= b.bottom + reach,
    );
    const dark = darkUnder(ink, whites);
    const memo: SlantMemo = {ink, whites: whites.map(l => [l.a.x, l.a.y, l.b.x, l.b.y, l.widthPx].join(' ')).join(';')};
    const ranges = sideRanges(regionHull(panel));
    for (const side of SIDES) {
      const range = ranges[side];
      if (own[side] || sides[side] || !range) {
        continue;
      }
      const m = measureSlant(panel, side, range, dark, memo);
      bad = bad || m === 'bad';
      if (typeof m !== 'string') {
        sides[side] = m;
      }
    }
  }
  for (const side of Object.keys(own) as Side[]) {
    delete sides[side];
  }
  return {sides, bad};
}

/**
 * The template's ink that no white mark covers, read pixel by pixel along one pixel line at a time, as `measureSlant`
 * reads it: for the column (or row) being read, only the white marks that come near it are tried, each over the stretch
 * of the line it can reach. The answer is `coversPixel` of every white mark, the same as trying them all.
 */
function darkUnder(ink: InkPixels, whites: PlannedLine[]): (x: number, y: number) => boolean {
  type Near = {covers: (x: number, y: number) => boolean; lo: number; hi: number};
  // Each mark's `coversPixel`, with what depends on the mark alone worked out once (`coverOf`). The steps below build no
  // small arrays: the app's Babel set-up turns each `[a, b] = [...]` into a helper call, on the tablet too (TASK-0085).
  const covers = whites.map(coverOf);
  /** The white marks that can cover a pixel on the column x (or the row y), with the rows (or columns) they can reach there. */
  const nearOn = (upright: boolean, at: number): Near[] => {
    const out: Near[] = [];
    for (let i = 0; i < whites.length; i++) {
      const l = whites[i];
      // Every pixel a mark covers lies within this of its middle line (`coversPixel`), with room to spare.
      const reach = l.widthPx / 2 + 3;
      const a0 = upright ? l.a.x : l.a.y;
      const a1 = upright ? l.b.x : l.b.y;
      const b0 = upright ? l.a.y : l.a.x;
      const b1 = upright ? l.b.y : l.b.x;
      const d = a1 - a0;
      // The share of the middle line whose own place across lies within reach of `at`, the smaller first (as a sort keeps
      // two equal ones in their order).
      let t0: number;
      let t1: number;
      if (d === 0) {
        const within = Math.abs(at - a0) <= reach;
        t0 = within ? 0 : 1;
        t1 = within ? 1 : 0;
      } else {
        const p = (at - reach - a0) / d;
        const q = (at + reach - a0) / d;
        t0 = p - q > 0 ? q : p;
        t1 = p - q > 0 ? p : q;
      }
      const s0 = Math.max(0, t0);
      const s1 = Math.min(1, t1);
      if (s0 > s1) {
        continue;
      }
      const e0 = b0 + s0 * (b1 - b0);
      const e1 = b0 + s1 * (b1 - b0);
      out.push({covers: covers[i], lo: Math.min(e0, e1) - reach, hi: Math.max(e0, e1) + reach});
    }
    return out;
  };
  let lastX = NaN;
  let lastY = NaN;
  let prevY = NaN;
  let onX: Near[] = [];
  let onY: Near[] = [];
  return (x, y) => {
    if (!ink.ink(x, y)) {
      prevY = y;
      return false;
    }
    let covered: boolean;
    if (x === lastX || (y !== lastY && y !== prevY)) {
      if (x !== lastX) {
        onX = nearOn(true, x);
        lastX = x;
      }
      covered = onX.some(n => y >= n.lo && y <= n.hi && n.covers(x, y));
    } else {
      if (y !== lastY) {
        onY = nearOn(false, y);
        lastY = y;
      }
      covered = onY.some(n => x >= n.lo && x <= n.hi && n.covers(x, y));
    }
    prevY = y;
    return !covered;
  };
}

/**
 * Why a panel cannot be split or merged as a panel with four straight sides: 'not-four' when it does not have four straight
 * sides (an L shape, or five sides), 'not-measured' when it has a slanted side that could not be measured as one straight
 * border of even width: a curved or ragged one, or one with neither template pixels nor a line of its own to measure.
 */
export type FourSidedProblem = 'not-four' | 'not-measured';

/**
 * A selected panel as a panel with four straight sides (TASK-0037, TASK-0067). Null for a rectangle (Split and Merge then
 * use its `Frame`) and for the empty page. A panel with one or more slanted sides gets its `QuadFrame`, whoever drew them:
 * this plugin (`slantedSidesOf` with `slantedLinesNow`), the user or the template (`foreignSlants`). This plugin's line wins
 * where both lie on one side. Each other side is
 * measured on the walls where the region's edge is level or upright, as `panelFrame` measures a rectangle's. Such a side
 * that is this plugin's line (a level or upright line along it, between its corners, with no border found under it once it
 * is gone) is own. A panel whose region does not fill the four sides (`fillsQuad`) is a rectangle when `isRectangle` says
 * so and none of this plugin's slanted lines is a side. Otherwise the problem comes back: 'not-measured' when a side could
 * not be measured, or when the region is convex (`isConvexRegion`) and has a slanted side that is not this plugin's, and
 * 'not-four' otherwise.
 */
export function fourSidedPanel(walls: CellGrid, panel: SelectedPanel, ctx: PlanContext | null = null): {quad: QuadFrame} | {problem: FourSidedProblem} | null {
  if (panel.emptyPage) {
    return null;
  }
  const slanted = slantedSidesOf(panel, ctx ? slantedLinesNow(ctx.changes, ctx.page) : []);
  const foreign = ctx ? foreignSlants(walls, panel, ctx, slanted) : {sides: {}, bad: false};
  const anyOwn = Object.keys(slanted).length > 0;
  const anyForeign = Object.keys(foreign.sides).length > 0;
  /** What the panel is when it has no four-sided shape of its own. */
  const unshaped = (): {problem: FourSidedProblem} | null => {
    if (!anyOwn && isRectangle(panel)) {
      return null;
    }
    return {problem: foreign.bad || ((anyForeign || !anyOwn) && isConvexRegion(panel)) ? 'not-measured' : 'not-four'};
  };
  if (!anyOwn && !anyForeign) {
    return unshaped();
  }
  const ink = ctx?.ink ?? null;
  const {cell} = walls;
  const sides = {} as Record<Side, QuadSide>;
  const probes: Partial<Record<Side, Point[]>> = {};
  for (const side of SIDES) {
    const own = slanted[side] ?? null;
    const line: SlantBorder | undefined = own ? {a: own.a, b: own.b, widthPx: own.widthPx, ends: true} : foreign.sides[side];
    if (line) {
      const across = isLevel(side) ? (line.a.y + line.b.y) / 2 : (line.a.x + line.b.x) / 2;
      sides[side] = {centre: across, thickness: line.widthPx, found: true, exact: !line.ends, a: line.a, b: line.b, slanted: true, line, own, probe: across};
      continue;
    }
    const edge = flatEdge(panel, side);
    const low = side === 'top' || side === 'left';
    const probe = low ? edge.line * cell + cell / 2 : (edge.line + 1) * cell - cell / 2;
    const at = [0.25, 0.5, 0.75].map(q => (edge.along.length > 0 ? (edge.along[Math.floor(q * (edge.along.length - 1))] + 0.5) * cell : 0));
    const points = at.map(v => (isLevel(side) ? {x: v, y: probe} : {x: probe, y: v}));
    probes[side] = points;
    const cuts = edge.along.length > 0 ? points.map(p => measureBorder(walls, p, side, ink, ctx?.page?.userLines)).filter((x): x is MeasuredBorder => x !== null) : [];
    const outer = low ? edge.line * cell : (edge.line + 1) * cell;
    if (cuts.length === 0) {
      sides[side] = {centre: outer, thickness: 0, found: false, a: {x: 0, y: 0}, b: {x: 0, y: 0}, slanted: false, line: null, own: null, probe};
      continue;
    }
    sides[side] = {
      ...sideOf(cuts),
      a: {x: 0, y: 0},
      b: {x: 0, y: 0},
      slanted: false,
      line: null,
      own: null,
      probe,
    };
  }
  let corners = cornersOf(sides);
  if (!corners) {
    return unshaped();
  }
  // This plugin's level and upright lines along the other sides, between the corners give or take the borders beside them.
  if (ctx) {
    const spans = ownLinesNow(ctx.changes, ctx.page).map(line => ({line, span: spanOf(line)}));
    const own: Partial<Record<Side, OwnLine>> = {};
    for (const side of SIDES) {
      const s = sides[side];
      if (s.slanted || !s.found) {
        continue;
      }
      const level = isLevel(side);
      const [p, q] = quadSideEnds(corners, side);
      const [lo, hi] = level ? [Math.min(p.x, q.x), Math.max(p.x, q.x)] : [Math.min(p.y, q.y), Math.max(p.y, q.y)];
      const beside = level ? [sides.left.thickness, sides.right.thickness] : [sides.top.thickness, sides.bottom.thickness];
      const slack = OWN_SIDE_REACH_PX + Math.max(...beside);
      const inward = side === 'right' || side === 'bottom' ? -1 : 1;
      const inner = s.centre + (inward * s.thickness) / 2;
      let best: {line: OwnLine; d: number} | null = null;
      for (const {line, span} of spans) {
        if (!span || span.level !== level || Math.abs(span.across - s.centre) > OWN_SIDE_REACH_PX || Math.abs(span.from - lo) > slack || Math.abs(span.to - hi) > slack) {
          continue;
        }
        const d = Math.abs(span.across - inner);
        if (!best || d < best.d) {
          best = {line, d};
        }
      }
      if (best) {
        own[side] = best.line;
      }
    }
    const ownSidesFound = Object.keys(own) as Side[];
    if (ownSidesFound.length > 0) {
      const after = wallsWithPlan(ctx.walls, [...ctx.changes, removal(ownSidesFound.map(s => own[s] as OwnLine))], ctx.page);
      for (const side of ownSidesFound) {
        const at = (spanOf(own[side] as OwnLine) as Span).across;
        const still = (probes[side] ?? []).some(p => {
          const cut = borderAt(after, p, side);
          return cut !== null && Math.abs(cut.centre - at) <= 2 * cell;
        });
        if (!still) {
          sides[side] = {...sides[side], own: own[side] as OwnLine, centre: at};
        }
      }
      corners = cornersOf(sides);
      if (!corners) {
        return unshaped();
      }
    }
  }
  if (!isConvexQuad(corners) || !fillsQuad(panel, corners, [sides.top.thickness, sides.right.thickness, sides.bottom.thickness, sides.left.thickness])) {
    return unshaped();
  }
  for (const side of SIDES) {
    const [a, b] = quadSideEnds(corners, side);
    sides[side] = {...sides[side], a, b};
  }
  return {quad: {corners, sides}};
}

/**
 * The facts of a piece that a level or upright line cut from a panel with four straight sides, as `fourSidedPanel` would
 * measure them, with less read on the walls (TASK-0085). Each slanted side of the piece lies along a slanted side of the
 * parent that is this plugin's line, and takes the line of this plugin that lies most along the piece there; the parent's
 * facts say which sides are slanted, so the region is not searched for them, and whether the region fills the shape is not
 * asked again. The level and upright sides are measured at three points each and matched with this plugin's lines as
 * `fourSidedPanel` does. `flat` and `slanted` are this plugin's lines now (`ownLinesNow`, `slantedLinesNow`), `pageWalls`
 * the page's own walls. Null when the piece cannot be told that way: a slanted side of the template or of the user's
 * drawing, no slanted side, or a border on the page under one of this plugin's level or upright lines. The piece is then
 * measured as before.
 *
 * `drawnByCut` holds the slanted lines a slanted cut drew (TASK-0085, seventh round). The one the piece lies along is its side
 * on the cut, named as `slantedSidesOf` names it; the parent's other sides stay. Null as well when the piece lies along
 * none or more than one of them, or when the cut does not cross the two sides of the parent beside that side between
 * their corners, so that the piece would not have four sides.
 */
export function quadOfCutPiece(
  parent: QuadFrame,
  piece: SelectedPanel,
  flat: OwnLine[],
  slanted: OwnLine[],
  walls: CellGrid,
  pageWalls: CellGrid,
  ink: InkPixels | null | undefined,
  userLines: SlantedLine[] | undefined,
  drawnByCut: OwnLine[] = [],
): {quad: QuadFrame} | null {
  const {cell} = walls;
  const {bounds} = piece;
  const sides = {} as Record<Side, QuadSide>;
  const probes: Partial<Record<Side, Point[]>> = {};
  let anySlanted = false;
  let cutSide: Side | null = null;
  let cutLine: OwnLine | null = null;
  if (drawnByCut.length > 0) {
    const found = slantedSidesOf(piece, drawnByCut);
    const named = Object.keys(found) as Side[];
    if (named.length !== 1 || !cutCrossesBeside(parent, found[named[0]] as OwnLine, named[0])) {
      return null;
    }
    cutSide = named[0];
    cutLine = found[cutSide] as OwnLine;
  }
  for (const side of SIDES) {
    const was = parent.sides[side];
    if (side === cutSide && cutLine) {
      const own = cutLine;
      const line: SlantBorder = {a: own.a, b: own.b, widthPx: own.widthPx, ends: true};
      const across = isLevel(side) ? (line.a.y + line.b.y) / 2 : (line.a.x + line.b.x) / 2;
      sides[side] = {centre: across, thickness: line.widthPx, found: true, exact: !line.ends, a: line.a, b: line.b, slanted: true, line, own, probe: across};
      anySlanted = true;
      continue;
    }
    if (was.slanted) {
      if (!was.line || !was.own) {
        return null;
      }
      // The line along the parent's side that lies most along this piece: the parent's own, or a piece of it drawn again.
      const pl = was.line;
      const d = vsub(pl.b, pl.a);
      const length = Math.hypot(d.x, d.y) || 1;
      const off = (p: Point) => Math.abs(vcross(d, vsub(p, pl.a))) / length;
      const grow = pl.widthPx / 2 + 2 * cell;
      let best: {line: OwnLine; n: number} | null = null;
      for (const l of slanted) {
        if (off(l.a) > 1 || off(l.b) > 1) {
          continue;
        }
        let n = 0;
        for (let i = 0; i <= 16; i++) {
          const x = l.a.x + ((l.b.x - l.a.x) * i) / 16;
          const y = l.a.y + ((l.b.y - l.a.y) * i) / 16;
          if (x >= bounds.left - grow && x <= bounds.right + grow && y >= bounds.top - grow && y <= bounds.bottom + grow) {
            n++;
          }
        }
        if (n > 0 && (!best || n > best.n)) {
          best = {line: l, n};
        }
      }
      // `fourSidedPanel` takes a slanted line as a side only when the piece lies along at least half of it: a line kept
      // whole along a longer border (shared with no gap) can be too long for a small piece.
      if (!best || !touchesAlong(piece, best.line, SLANT_SIDE_SHARE)) {
        return null;
      }
      const own = best.line;
      const line: SlantBorder = {a: own.a, b: own.b, widthPx: own.widthPx, ends: true};
      const across = isLevel(side) ? (line.a.y + line.b.y) / 2 : (line.a.x + line.b.x) / 2;
      sides[side] = {centre: across, thickness: line.widthPx, found: true, exact: !line.ends, a: line.a, b: line.b, slanted: true, line, own, probe: across};
      anySlanted = true;
      continue;
    }
    // As `fourSidedPanel` measures a level or upright side.
    const edge = flatEdge(piece, side);
    const low = side === 'top' || side === 'left';
    const probe = low ? edge.line * cell + cell / 2 : (edge.line + 1) * cell - cell / 2;
    const at = [0.25, 0.5, 0.75].map(q => (edge.along.length > 0 ? (edge.along[Math.floor(q * (edge.along.length - 1))] + 0.5) * cell : 0));
    const points = at.map(v => (isLevel(side) ? {x: v, y: probe} : {x: probe, y: v}));
    probes[side] = points;
    const cuts = edge.along.length > 0 ? points.map(p => measureBorder(walls, p, side, ink, userLines)).filter((x): x is MeasuredBorder => x !== null) : [];
    const outer = low ? edge.line * cell : (edge.line + 1) * cell;
    if (cuts.length === 0) {
      sides[side] = {centre: outer, thickness: 0, found: false, a: {x: 0, y: 0}, b: {x: 0, y: 0}, slanted: false, line: null, own: null, probe};
      continue;
    }
    sides[side] = {
      ...sideOf(cuts),
      a: {x: 0, y: 0},
      b: {x: 0, y: 0},
      slanted: false,
      line: null,
      own: null,
      probe,
    };
  }
  if (!anySlanted) {
    return null;
  }
  let corners = cornersOf(sides);
  if (!corners) {
    return null;
  }
  // This plugin's level and upright lines along the other sides, as `fourSidedPanel` finds them.
  const spans = flat.map(line => ({line, span: spanOf(line)}));
  const own: Partial<Record<Side, OwnLine>> = {};
  for (const side of SIDES) {
    const s = sides[side];
    if (s.slanted || !s.found) {
      continue;
    }
    const level = isLevel(side);
    const [p, q] = quadSideEnds(corners, side);
    const [lo, hi] = level ? [Math.min(p.x, q.x), Math.max(p.x, q.x)] : [Math.min(p.y, q.y), Math.max(p.y, q.y)];
    const beside = level ? [sides.left.thickness, sides.right.thickness] : [sides.top.thickness, sides.bottom.thickness];
    const slack = OWN_SIDE_REACH_PX + Math.max(...beside);
    const inward = side === 'right' || side === 'bottom' ? -1 : 1;
    const inner = s.centre + (inward * s.thickness) / 2;
    let best: {line: OwnLine; d: number} | null = null;
    for (const {line, span} of spans) {
      if (!span || span.level !== level || Math.abs(span.across - s.centre) > OWN_SIDE_REACH_PX || Math.abs(span.from - lo) > slack || Math.abs(span.to - hi) > slack) {
        continue;
      }
      const d = Math.abs(span.across - inner);
      if (!best || d < best.d) {
        best = {line, d};
      }
    }
    if (best) {
      own[side] = best.line;
    }
  }
  const ownSidesFound = Object.keys(own) as Side[];
  if (ownSidesFound.length > 0) {
    for (const side of ownSidesFound) {
      const at = (spanOf(own[side] as OwnLine) as Span).across;
      // `fourSidedPanel` keeps the measured middle when a border stays once this plugin's line is gone; the page's own walls
      // tell whether one could, and the piece is then measured.
      const under = (probes[side] ?? []).some(p => {
        const cut = borderAt(pageWalls, p, side);
        return cut !== null && Math.abs(cut.centre - at) <= 2 * cell;
      });
      if (under) {
        return null;
      }
      sides[side] = {...sides[side], own: own[side] as OwnLine, centre: at};
    }
    corners = cornersOf(sides);
    if (!corners) {
      return null;
    }
  }
  if (!isConvexQuad(corners)) {
    return null;
  }
  // A slanted cut near a corner leaves a piece with a side too short to read, which `fourSidedPanel` finds not to fill
  // its four sides; it is asked here as there.
  if (cutSide && !fillsQuad(piece, corners, [sides.top.thickness, sides.right.thickness, sides.bottom.thickness, sides.left.thickness])) {
    return null;
  }
  for (const side of SIDES) {
    const [a, b] = quadSideEnds(corners, side);
    sides[side] = {...sides[side], a, b};
  }
  return {quad: {corners, sides}};
}

/**
 * True when a slanted cut that makes side `side` of a piece crosses the parent's two sides beside it (the left and the
 * right for a top or bottom) between their corners, so that each piece keeps four sides.
 */
function cutCrossesBeside(parent: QuadFrame, l: SlantedLine, side: Side): boolean {
  const along: InfLine = {p: l.a, d: vsub(l.b, l.a)};
  const beside: Side[] = isLevel(side) ? ['left', 'right'] : ['top', 'bottom'];
  return beside.every(s => {
    const [p, q] = quadSideEnds(parent.corners, s);
    const at = meet(along, {p, d: vsub(q, p)});
    if (!at) {
      return false;
    }
    const d = vsub(q, p);
    const t = vdot(vsub(at, p), d) / (vdot(d, d) || 1);
    return t > 0 && t < 1;
  });
}

/** A rectangle's frame as a panel with four straight sides, none of them slanted, for `quadOfCutPiece`. */
export function quadOfFrame(frame: Frame): QuadFrame {
  const {left, top, right, bottom} = frame.rect;
  const corners: [Point, Point, Point, Point] = [
    {x: left, y: top},
    {x: right, y: top},
    {x: right, y: bottom},
    {x: left, y: bottom},
  ];
  const sides = {} as Record<Side, QuadSide>;
  for (const side of SIDES) {
    const [a, b] = quadSideEnds(corners, side);
    sides[side] = {...frame.sides[side], a, b, slanted: false, line: null, own: null, probe: frame.sides[side].centre};
  }
  return {corners, sides};
}

/** The sides of a panel with four straight sides that are this plugin's lines, which a split takes away. */
export function quadOwnSides(quad: QuadFrame): Partial<Record<Side, OwnLine>> {
  const out: Partial<Record<Side, OwnLine>> = {};
  for (const side of SIDES) {
    const own = quad.sides[side].own;
    if (own) {
      out[side] = own;
    }
  }
  return out;
}

/**
 * The border across one end of a slanted border, as a white mark along the slant sees it: the pixels a level or upright
 * border covers across it, first and last, or a slanted border.
 */
type EndBorder = {level: boolean; px: [number, number]} | {line: SlantedLine};

/**
 * One end of a slanted border that gets a white mark: the panel's corner there, the border across it (null with none), and
 * whether that border stays. A border that stays keeps every pixel.
 */
type SlantEnd = {corner: Point; next: EndBorder | null; stays: boolean};

/** The border of a panel's side as `coverSlant` sees it. The user's own level and upright lines give their pixels exactly. */
function endBorder(quad: QuadFrame, side: Side, page: PageLines | null): EndBorder | null {
  const s = quad.sides[side];
  if (s.line) {
    return {line: s.line};
  }
  if (!s.found || s.thickness <= 0) {
    return null;
  }
  const level = isLevel(side);
  if (!s.own && !s.exact) {
    for (const l of page?.userLines ?? []) {
      const span = spanOf(l);
      if (span && span.level === level && Math.abs(span.across + penShift(l.widthPx) - s.centre) <= s.thickness / 2) {
        return {level, px: linePixels(span.across, l.widthPx)};
      }
    }
  }
  return {level, px: sidePixels(s.own, s)};
}

/** A line made longer by `more` pixels at both ends. */
function longLine(l: SlantedLine, more: number): SlantedLine {
  const u = vmul(vunit(vsub(l.b, l.a)), more);
  return {a: vsub(l.a, u), b: vadd(l.b, u), widthPx: l.widthPx};
}

/**
 * Where a pixel lies from the border across a slanted border's end: 0 on it, -1 on the side of `mid` (the slanted border's
 * own middle), 1 past it. The border counts as going on past its ends.
 */
function zoneOf(next: EndBorder, mid: Point): (x: number, y: number) => -1 | 0 | 1 {
  if ('level' in next) {
    const {level, px} = next;
    const low = (level ? mid.y : mid.x) < (px[0] + px[1]) / 2;
    return (x, y) => {
      const v = level ? y : x;
      return v >= px[0] && v <= px[1] ? 0 : v < px[0] === low ? -1 : 1;
    };
  }
  const line = {...longLine(next.line, COVER_WALK_MAX_PX), white: false};
  const d = vsub(line.b, line.a);
  const home = Math.sign(vcross(d, vsub(mid, line.a)));
  const o = penShift(line.widthPx) - 0.5;
  return (x, y) => (coversPixel(line, x, y) ? 0 : Math.sign(vcross(d, vsub({x: x - o, y: y - o}, line.a))) === home ? -1 : 1);
}

/** The pixels of a slanted line between two places along it (pixels from its point `a` towards `b`), without its round ends. */
function bandPixels(l: SlantedLine, from: number, to: number): Point[] {
  const u = vunit(vsub(l.b, l.a));
  const part = {a: vadd(l.a, vmul(u, Math.min(from, to))), b: vadd(l.a, vmul(u, Math.max(from, to))), widthPx: l.widthPx, white: false};
  const length = Math.abs(to - from);
  const steep = Math.abs(u.y) >= Math.abs(u.x);
  const [rise, run] = steep ? [u.y, u.x] : [u.x, u.y];
  const [r0, r1] = steep ? [part.a.y, part.b.y] : [part.a.x, part.b.x];
  const base = steep ? part.a : {x: part.a.y, y: part.a.x};
  const reach = l.widthPx / 2 / Math.abs(rise) + 2;
  const out: Point[] = [];
  const line = coverOf(part);
  const covers = (x: number, y: number) => {
    const s = (x - part.a.x) * u.x + (y - part.a.y) * u.y;
    return s >= -0.5 && s <= length + 0.5 && line(x, y);
  };
  for (let row = Math.floor(Math.min(r0, r1) - l.widthPx); row <= Math.ceil(Math.max(r0, r1) + l.widthPx); row++) {
    const mid = base.x + ((row - base.y) * run) / rise;
    for (let k = Math.floor(mid - reach); k <= Math.ceil(mid + reach); k++) {
      const p = steep ? {x: k, y: row} : {x: row, y: k};
      if (covers(p.x, p.y)) {
        out.push(p);
      }
    }
  }
  return out;
}

/**
 * A white mark beside a border that stays, along it and flush with its edge, over the pixels of a slanted border that the
 * round end of the mark along the slant left there. It covers no pixel of the border that stays.
 */
function besideStaying(next: EndBorder, pixels: Point[], mid: Point): PlannedLine {
  if ('level' in next) {
    const across = pixels.map(p => (next.level ? p.y : p.x));
    const along = pixels.map(p => (next.level ? p.x : p.y));
    const past = Math.min(...across) > next.px[1];
    const [c0, c1] = past ? [next.px[1] + 1, Math.max(...across)] : [Math.min(...across), next.px[0] - 1];
    const width = c1 - c0 + 1;
    const c = c0 + Math.floor((width - 1) / 2);
    const [from, to] = [Math.min(...along) - 1, Math.max(...along) + 1];
    return next.level ? whiteLine({x: from, y: c}, {x: to, y: c}, width) : whiteLine({x: c, y: from}, {x: c, y: to}, width);
  }
  const l = next.line;
  const u = vunit(vsub(l.b, l.a));
  const o = penShift(l.widthPx);
  const from = (p: Point): Point => vsub({x: p.x + 0.5 - o, y: p.y + 0.5 - o}, l.a);
  let n = {x: -u.y, y: u.x};
  if (vdot(from(pixels[0]), n) < 0) {
    n = vmul(n, -1);
  }
  const depth = Math.max(...pixels.map(p => vdot(from(p), n))) - l.widthPx / 2;
  const places = pixels.map(p => vdot(from(p), u));
  const [t0, t1] = [Math.min(...places) - 1, Math.max(...places) + 1];
  const width = Math.max(2, Math.ceil(depth) + 1);
  const zone = zoneOf(next, mid);
  const border = bandPixels(l, t0 - width, t1 + width).filter(p => zone(p.x, p.y) === 0);
  let mark = whiteLine(l.a, l.b, width);
  for (let shift = 0; shift <= 2; shift += 0.25) {
    const c = vadd(vmul(n, l.widthPx / 2 + width / 2 + shift), {x: o - penShift(width), y: o - penShift(width)});
    mark = whiteLine(vadd(vadd(l.a, vmul(u, t0)), c), vadd(vadd(l.a, vmul(u, t1)), c), width);
    const hits = mark;
    if (!border.some(p => coversPixel(hits, p.x, p.y))) {
      break;
    }
  }
  return mark;
}

/**
 * The white marks that cover a slanted border of the template or of the user's own drawing (TASK-0067): one along the slant,
 * `slantedMarkWidth` wide, over its whole length. `ends` are its two ends, the one at the
 * line's lower corner first.
 *
 * The Supernote draws a white line with round ends. Where the border across an end goes too, or there is none, the mark
 * runs on just far enough for its round end to clear the old border's last pixels. Where that border stays, the mark
 * stops before it touches it, and a second short mark beside that border clears what the round end left
 * (`besideStaying`). A line of the user's that runs on past the corner is cleared up to the border across, as a border of
 * the template is; one that ends a little past it is cleared to its end.
 */
export function coverSlant(border: SlantBorder, ends: [SlantEnd, SlantEnd]): PlannedLine[] {
  const t = Math.max(1, Math.round(border.widthPx));
  const width = slantedMarkWidth(t);
  const R = width / 2;
  const line: SlantedLine = {a: ends[0].corner, b: ends[1].corner, widthPx: t};
  // The corners lie on the border's middle line; its own direction is the exact one.
  let d = vunit(vsub(border.b, border.a));
  if (vdot(d, vsub(line.b, line.a)) < 0) {
    d = vmul(d, -1);
  }
  const place = (p: Point) => vdot(vsub(p, border.a), d);
  const at = (v: number) => vadd(border.a, vmul(d, v));
  const along: SlantedLine = {a: border.a, b: vadd(border.a, vmul(d, 100)), widthPx: t};
  const corners = [place(line.a), place(line.b)];
  const mid = at((corners[0] + corners[1]) / 2);
  const info = ends.map((end, i) => {
    const dir = i === 0 ? -1 : 1;
    const corner = corners[i];
    // Along the slant from the middle of the border across to its edge, and from there until the whole width is past it.
    let half = 0;
    let square = 1;
    if (end.next) {
      const next = end.next;
      square = Math.max(0.1, 'level' in next ? Math.abs(next.level ? d.y : d.x) : Math.abs(vcross(d, vunit(vsub(next.line.b, next.line.a)))));
      half = ('level' in next ? next.px[1] - next.px[0] + 1 : next.line.widthPx) / 2;
    }
    const lean = Math.sqrt(Math.max(0, 1 - square * square));
    const last = border.ends ? (dir > 0 ? Math.max(place(border.a), place(border.b)) : Math.min(place(border.a), place(border.b))) : null;
    const toLast = last !== null && dir * (last - corner) <= half / square + OWN_SIDE_REACH_PX;
    const limit = toLast ? (last as number) : end.next ? corner + dir * ((half + (t / 2) * lean) / square + 1) : corner;
    const zone = end.next ? zoneOf(end.next, mid) : () => -1 as const;
    /** A pixel of the old border that must go at this end. */
    const goes = (p: Point) => {
      const z = zone(p.x, p.y);
      return (z !== 0 || !end.stays) && (toLast || z !== 1);
    };
    return {dir, corner, half, square, limit, zone, goes, stays: end.stays && end.next !== null, next: end.next};
  });
  const centre = place(mid);
  const markTo = (v: number, i: number) => whiteLine(...((i === 0 ? [at(v), mid] : [mid, at(v)]) as [Point, Point]), width);
  const touches = (l: PlannedLine, i: number, p: Point): boolean => {
    const e = info[i];
    // Many pixels are asked of one mark: what depends on the mark alone is worked out once (`coverOf`).
    const onMark = coverOf(l);
    for (let y = Math.floor(p.y - R) - 1; e.stays && y <= Math.ceil(p.y + R) + 2; y++) {
      for (let x = Math.floor(p.x - R) - 1; x <= Math.ceil(p.x + R) + 2; x++) {
        if (e.zone(x, y) === 0 && onMark(x, y)) {
          return true;
        }
      }
    }
    return false;
  };
  const stops = info.map((e, i) => {
    const {dir} = e;
    // Far enough for the round end to clear the border's last pixels, and no further.
    let v = e.limit - dir * Math.sqrt(R * R - (t / 2) * (t / 2));
    if (dir * (v - centre) < 0) {
      v = centre;
    }
    const tail = bandPixels(along, e.limit - dir * 2 * width, e.limit).filter(e.goes);
    for (let k = 0; k < 4 && !e.stays; k++) {
      const onMark = coverOf(markTo(v, i));
      if (!tail.some(p => dir * (place(p) - centre) > 0 && !onMark(p.x, p.y))) {
        break;
      }
      v += dir;
    }
    if (e.stays) {
      const clear = e.corner - dir * ((e.half + R) / e.square - 3);
      v = dir > 0 ? Math.min(v, clear) : Math.max(v, clear);
      for (let k = 0; k < width && touches(markTo(v, i), i, at(v)); k++) {
        v -= dir;
      }
    }
    return v;
  });
  let main: PlannedLine | null = null;
  if (stops[1] - stops[0] >= 1) {
    // Whole pixels when they touch nothing that stays; otherwise the exact ends.
    for (const [a, b] of [
      [round(at(stops[0])), round(at(stops[1]))],
      [at(stops[0]), at(stops[1])],
    ]) {
      const l = whiteLine(a, b, width);
      if (!touches(l, 0, a) && !touches(l, 1, b)) {
        main = l;
        break;
      }
    }
  }
  const out: PlannedLine[] = main ? [main] : [];
  const covered = (p: Point) => out.some(l => coversPixel(l, p.x, p.y));
  info.forEach((e, i) => {
    if (!e.stays || !e.next) {
      return;
    }
    const next = e.next;
    const from = main ? stops[i] - e.dir * 2 : centre;
    // One pixel wider than the border on each side: its grey edge must go here too.
    const left = bandPixels({...along, widthPx: t + 2}, from, e.limit).filter(p => e.goes(p) && !covered(p));
    for (const side of [-1, 1]) {
      const pixels = left.filter(p => e.zone(p.x, p.y) === side);
      if (pixels.length > 0) {
        out.push(besideStaying(next, pixels, mid));
      }
    }
  });
  return out;
}

/**
 * The white marks over a slanted side of a panel that is a border of the template or of the user's own drawing
 * (`coverSlant`); none for this plugin's line or a level or upright side. `stays` says which of the sides at its ends keep
 * their border. With `view`, a border that runs on past the corner, as across a gap, is cleared up to the next border that
 * crosses it, so no stub is left in the gap (as `walkBorder` does for a level one).
 */
function coverQuadSide(quad: QuadFrame, side: Side, stays: (side: Side) => boolean, page: PageLines | null, view: CoverView | null = null): PlannedLine[] {
  const s = quad.sides[side];
  if (!s.line || s.own) {
    return [];
  }
  const line = s.line;
  const ends = ENDS_OF[side].map((n, i): SlantEnd => {
    const end: SlantEnd = {corner: i === 0 ? s.a : s.b, next: endBorder(quad, n, page), stays: stays(n)};
    return (view && !end.stays && runOnEnd(line, end, i === 0 ? s.b : s.a, view)) || end;
  }) as [SlantEnd, SlantEnd];
  return coverSlant(line, ends);
}

/** The end of a slanted border that runs on past a level or upright border that goes, up to the next one that crosses it; null when it does not. */
function runOnEnd(line: SlantBorder, end: SlantEnd, far: Point, view: CoverView): SlantEnd | null {
  const next = end.next;
  if (!next || !('level' in next)) {
    return null;
  }
  const d = vunit(vsub(end.corner, far));
  const rise = next.level ? d.y : d.x;
  if (Math.abs(rise) < 1e-6) {
    return null;
  }
  const o = penShift(line.widthPx) - 0.5;
  const n = {x: -d.y, y: d.x};
  const dark = (p: Point) => view.ink(Math.round(p.x + o), Math.round(p.y + o));
  const start = (next.px[1] - next.px[0] + 1 + line.widthPx) / Math.abs(rise) + CROSSING_PROBE_PX;
  for (let v = Math.ceil(start); v < COVER_WALK_MAX_PX; v++) {
    const p = vadd(end.corner, vmul(d, v));
    if (!dark(p)) {
      return v === Math.ceil(start) ? null : {corner: vadd(end.corner, vmul(d, v - 1)), next: null, stays: false};
    }
    const beside = [-1, 1].map(k => vadd(p, vmul(n, k * (line.widthPx / 2 + CROSSING_PROBE_PX)))).filter(dark);
    if (beside.length > 0) {
      const across = beside.map(q => Math.round((next.level ? q.y : q.x) + o));
      const first = rise > 0 ? Math.min(...across) : Math.max(...across);
      const px: [number, number] = rise > 0 ? [first, first + 3] : [first - 3, first];
      return {corner: p, next: {level: next.level, px}, stays: true};
    }
  }
  return null;
}

/** The box round a shape's corners. */
export function shapeBounds(shape: PanelShape): Rect {
  if (!isQuad(shape)) {
    return shape;
  }
  const xs = shape.corners.map(p => p.x);
  const ys = shape.corners.map(p => p.y);
  return {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)};
}

/** The side a cut of this direction starts on and the side it ends on. */
const cutSides = (direction: SplitDirection): [Side, Side] => (direction === 'sideBySide' ? ['top', 'bottom'] : ['left', 'right']);

/**
 * The cuts of one direction in a panel with four straight sides, as shares along the two sides they run between. A cut whose
 * two ends lie less than SNAP_STRAIGHT_PX apart, measured as shares of the sides' mean length, is made straight: both ends
 * at the middle of the two shares, unless it is `exact`. The order of the cuts is kept.
 */
export function quadCutsOnPage(quad: QuadFrame, direction: SplitDirection, cuts: CutEnds[]): CutEnds[] {
  const [s0, s1] = cutSides(direction);
  const mean = (sideLength(quad, s0) + sideLength(quad, s1)) / 2;
  return cuts.map(c => {
    if (c.exact) {
      return {from: c.from, to: c.to, exact: true};
    }
    if (Math.abs(c.from - c.to) * mean < SNAP_STRAIGHT_PX - SNAP_EPSILON) {
      const middle = (c.from + c.to) / 2;
      return {from: middle, to: middle};
    }
    return {from: c.from, to: c.to};
  });
}

/** The middle line of a cut in a panel with four straight sides: from its share on the first side to its share on the other. */
function quadCutEnds(quad: QuadFrame, direction: SplitDirection, c: CutEnds): [Point, Point] {
  const [s0, s1] = cutSides(direction);
  return [quadPoint(quad, s0, c.from), quadPoint(quad, s1, c.to)];
}

/**
 * The shares at which `n` panels of one direction are cut in a panel with four straight sides: on each side, the panels
 * are as wide as each other and the gap apart, as Grid makes them in a rectangle.
 */
function evenCuts(n: number, first: number, second: number, gap: number): CutEnds[] {
  const out: CutEnds[] = [];
  for (let k = 1; k < n; k++) {
    out.push({from: ((k * (first + gap)) / n - gap / 2) / first, to: ((k * (second + gap)) / n - gap / 2) / second});
  }
  return out;
}

/**
 * A split of a panel with four straight sides as cuts and pieces: the cuts side by side (columns) and one above the other
 * (rows), as shares along the sides, and each new panel as the columns and rows it spans (`c0` to `c1`, `r0` to `r1`,
 * counting the sides as 0 and the last). `placed` marks cuts put at a place of their own, not the even ones of Grid and Layout: their gap is
 * measured along the page's edge (`QuadBound`).
 */
type QuadPlan = {cols: CutEnds[]; rows: CutEnds[]; cells: PlanCell[]; placed?: true};
/** A new panel as the columns and rows it spans. */
type PlanCell = {c0: number; c1: number; r0: number; r1: number};

/** Every cell of `nc` columns by `nr` rows, in reading order. */
function fullCells(nc: number, nr: number): PlanCell[] {
  return Array.from({length: nc * nr}, (_, i) => {
    const [c, r] = [i % nc, Math.floor(i / nc)];
    return {c0: c, c1: c + 1, r0: r, r1: r + 1};
  });
}

/** The panels of a layout as the columns and rows they span. */
function layoutCells(id: LayoutId): PlanCell[] {
  return layoutById(id).cells.map(c => ({c0: c.col, c1: c.col + c.cols, r0: c.row, r1: c.row + c.rows}));
}

function quadPlanOf(quad: QuadFrame, way: SplitWay, gaps: Gaps): QuadPlan {
  const g = gapsOf(gaps);
  const lengths = {top: sideLength(quad, 'top'), bottom: sideLength(quad, 'bottom'), left: sideLength(quad, 'left'), right: sideLength(quad, 'right')};
  if (way.kind === 'grid') {
    return {
      cols: evenCuts(way.across, lengths.top, lengths.bottom, g.sideBySide),
      rows: evenCuts(way.down, lengths.left, lengths.right, g.stacked),
      cells: fullCells(way.across, way.down),
    };
  }
  if (way.kind === 'layout') {
    const l = layoutById(way.layout);
    return {
      cols: evenCuts(l.cols, lengths.top, lengths.bottom, g.sideBySide),
      rows: evenCuts(l.rows, lengths.left, lengths.right, g.stacked),
      cells: layoutCells(way.layout),
    };
  }
  const sorted = (d: SplitDirection) => quadCutsOnPage(quad, d, cutsOf(way.cuts, d)).sort((p, q) => p.from - q.from || p.to - q.to);
  const cols = sorted('sideBySide');
  const rows = sorted('stacked');
  return {cols, rows, cells: fullCells(cols.length + 1, rows.length + 1), placed: true};
}

/**
 * One bound of a new panel: a side of the old panel, or one of the two lines of a cut, half the gap from the cut's middle
 * line, square to it. A `placed` cut (`QuadPlan`) has its gap measured along the page's edge instead, as `cutLines` measures it, so one
 * line across a rectangle and a panel with a slanted side has the same two border lines in both. `level` for a cut that runs left to right.
 */
type QuadBound = {kind: 'old'; side: Side; line: InfLine} | {kind: 'cut'; line: InfLine; level: boolean};

/** A new panel of a panel with four straight sides: its bounds and its corners (top left, top right, bottom right, bottom left). */
type QuadPiece = {bounds: Record<Side, QuadBound>; corners: [Point, Point, Point, Point]};

/**
 * The new panels of a panel with four straight sides split by these cuts, or null when one of them is not a convex panel
 * at least MIN_PANEL_PX wide and high along each side.
 */
function quadPieces(quad: QuadFrame, plan: QuadPlan, gaps: Gaps): QuadPiece[] | null {
  const g = gapsOf(gaps);
  const old = (side: Side): QuadBound => ({kind: 'old', side, line: {p: quad.sides[side].a, d: vsub(quad.sides[side].b, quad.sides[side].a)}});
  /** A line of a cut: `k` its place among the cuts of the direction, `offset` towards the following panels (+) or back. */
  const cutBound = (direction: SplitDirection, k: number, offset: number): QuadBound => {
    const c = (direction === 'sideBySide' ? plan.cols : plan.rows)[k];
    const [p, q] = quadCutEnds(quad, direction, c);
    const d = vsub(q, p);
    // Side by side the following panels lie to the right of a cut that runs down; one above the other, below a cut that
    // runs to the right.
    const n = direction === 'sideBySide' ? vunit({x: d.y, y: -d.x}) : vunit({x: -d.y, y: d.x});
    const square = plan.placed ? Math.abs(direction === 'sideBySide' ? n.x : n.y) : 1;
    return {kind: 'cut', line: {p: vadd(p, vmul(n, offset * square)), d}, level: direction === 'stacked'};
  };
  const nc = plan.cols.length + 1;
  const nr = plan.rows.length + 1;
  const out: QuadPiece[] = [];
  for (const cell of plan.cells) {
    const bounds: Record<Side, QuadBound> = {
      left: cell.c0 === 0 ? old('left') : cutBound('sideBySide', cell.c0 - 1, g.sideBySide / 2),
      right: cell.c1 === nc ? old('right') : cutBound('sideBySide', cell.c1 - 1, -g.sideBySide / 2),
      top: cell.r0 === 0 ? old('top') : cutBound('stacked', cell.r0 - 1, g.stacked / 2),
      bottom: cell.r1 === nr ? old('bottom') : cutBound('stacked', cell.r1 - 1, -g.stacked / 2),
    };
    const tl = meet(bounds.top.line, bounds.left.line);
    const tr = meet(bounds.top.line, bounds.right.line);
    const br = meet(bounds.bottom.line, bounds.right.line);
    const bl = meet(bounds.bottom.line, bounds.left.line);
    if (!tl || !tr || !br || !bl) {
      return null;
    }
    const corners: [Point, Point, Point, Point] = [tl, tr, br, bl];
    const lengths = corners.map((p, i) => Math.hypot(corners[(i + 1) % 4].x - p.x, corners[(i + 1) % 4].y - p.y));
    if (!isConvexQuad(corners) || lengths.some(l => l < MIN_PANEL_PX)) {
      return null;
    }
    out.push({bounds, corners});
  }
  return out;
}

/**
 * Why these cuts cannot split a panel with four straight sides (`CutProblem`), or null when they can: the rules of
 * `cutsProblem` for a rectangle. With cuts both ways, a slanted cut gives 'slanted'. Cuts of one direction that cross or
 * meet give 'cross'. A panel across the cuts shorter than MIN_PANEL_PX gives 'small'. A new panel narrower than
 * MIN_PANEL_PX somewhere gives 'side' when it lies at a side of the old panel, and 'close' when it lies between two cuts.
 */
export function quadCutsProblem(quad: QuadFrame, cuts: Cut[], gaps: Gaps): CutProblem | null {
  const directions = cutDirections(cuts);
  if (directions.length === 2 && cuts.some(c => isSlanted(quad, c))) {
    return 'slanted';
  }
  for (const d of directions) {
    const across = d === 'sideBySide' ? ['left', 'right'] : ['top', 'bottom'];
    if (across.some(s => sideLength(quad, s as Side) < MIN_PANEL_PX)) {
      return 'small';
    }
    const px = quadCutsOnPage(quad, d, cutsOf(cuts, d)).sort((p, q) => p.from - q.from || p.to - q.to);
    for (let i = 1; i < px.length; i++) {
      if (px[i].from === px[i - 1].from || px[i].to <= px[i - 1].to) {
        return 'cross';
      }
    }
    const one: QuadPlan =
      d === 'sideBySide'
        ? {cols: px, rows: [], cells: px.map((_c, i) => ({c0: i, c1: i + 1, r0: 0, r1: 1})).concat([{c0: px.length, c1: px.length + 1, r0: 0, r1: 1}]), placed: true}
        : {cols: [], rows: px, cells: px.map((_c, i) => ({c0: 0, c1: 1, r0: i, r1: i + 1})).concat([{c0: 0, c1: 1, r0: px.length, r1: px.length + 1}]), placed: true};
    for (let i = 0; i < one.cells.length; i++) {
      if (!quadPieces(quad, {...one, cells: [one.cells[i]]}, gaps)) {
        return i === 0 || i === one.cells.length - 1 ? 'side' : 'close';
      }
    }
  }
  if (directions.length === 2 && !quadPieces(quad, quadPlanOf(quad, {kind: 'tap', cuts}, gaps), gaps)) {
    return 'small';
  }
  return null;
}

/**
 * The lines that split a panel with four straight sides (TASK-0037), or null when a new panel would be too small. Each
 * new panel gets a black line along each bound that is a cut, and along each bound that is an own side of the old panel
 * (`QuadSide.own`, taken away and drawn again in pieces, with no white mark). A slanted side of the template or of the
 * user's drawing is drawn again in pieces the same way, over one white mark along the old border (`coverSlant`). A level or
 * upright side of theirs stays, and gets a white mark across each gap that meets it, as `splitLines` and `cutLines` plan
 * them. The ends of a line: on a border that stays or on another new line, where its round end reaches the outer edge of
 * that border (its outer pixel when measured to the pixel), which is the corner when both are as wide; at a side with no
 * border, at the corner. A side in
 * `closed` gets no white mark: its border stays whole, or the panel across it opens it (`planPageLine`).
 */
export function quadSplitLines(
  walls: CellGrid,
  panel: SelectedPanel,
  quad: QuadFrame,
  way: SplitWay,
  options: LineOptions,
  ink: InkPixels | null = null,
  widths: {upright: number; level: number} | null = null,
  closed: Side[] = [],
  page: PageLines | null = null,
  stay: OwnLine[] = [],
): PlannedLine[] | null {
  const penColor = colourOf(options);
  const pieces = quadPieces(quad, quadPlanOf(quad, way, options.gaps), options.gaps);
  if (!pieces) {
    return null;
  }
  const unitsOf = (level: boolean) => (widths ? (level ? widths.level : widths.upright) : options.units);
  const boundLevel = (b: QuadBound) => (b.kind === 'cut' ? b.level : isLevel(b.side));
  const drawn = (b: QuadBound) => b.kind === 'cut' || !!quad.sides[b.side].own || (quad.sides[b.side].slanted && !closed.includes(b.side));
  const widthOf = (b: QuadBound) => unitsOf(boundLevel(b)) / PEN_UNITS_PER_PX;
  /** The point along `u` from a corner where a level (`level`) or upright line at `target` is met. */
  const upTo = (corner: Point, u: Point, level: boolean, target: number): Point => {
    const along = level ? u.y : u.x;
    return Math.abs(along) < 1e-6 ? corner : vadd(corner, vmul(u, (target - (level ? corner.y : corner.x)) / along));
  };
  /** Where a line along a bound ends at a corner, next to the bound `next`. */
  const endAt = (corner: Point, other: Point, next: QuadBound, w: number): Point => {
    const u = vunit(vsub(corner, other));
    if (next.kind === 'old') {
      const s = quad.sides[next.side];
      if (!s.found) {
        return corner;
      }
      if (s.line && closed.includes(next.side)) {
        // On a slanted border that stays: the round end reaches its outer edge.
        const m = vunit(vsub(s.b, s.a));
        return vadd(corner, vmul(u, reachOver(u, w, {d: m, widthPx: s.line.widthPx})));
      }
      if (!s.own && !s.slanted) {
        const level = isLevel(next.side);
        return upTo(corner, u, level, s.centre + OUTWARD[next.side] * pastBorder(s, next.side, level ? corner.x : corner.y, w, stay));
      }
    }
    // Next to another new line: at the corner when that line is as wide.
    const nextW = widthOf(next);
    if (nextW === w) {
      return corner;
    }
    const {d} = next.line;
    if (d.x !== 0 && d.y !== 0) {
      return vadd(corner, vmul(u, reachOver(u, w, {d, widthPx: nextW})));
    }
    const level = d.y === 0;
    return upTo(corner, u, level, endOnLine(Math.round(level ? corner.y : corner.x), nextW, w, Math.sign(level ? u.y : u.x)));
  };
  const lines: PlannedLine[] = [];
  const seen = new Set<string>();
  const add = (l: PlannedLine): PlannedLine => {
    const key = [l.a.x, l.a.y, l.b.x, l.b.y, l.white].join(',');
    const back = [l.b.x, l.b.y, l.a.x, l.a.y, l.white].join(',');
    if (!seen.has(key) && !seen.has(back)) {
      seen.add(key);
      lines.push(l);
    }
    return l;
  };
  /** The black line of each new panel's side, by the panel's number and the side. */
  const drawnLines = new Map<string, PlannedLine>();
  const ends: Record<Side, [number, number, Side, Side]> = {
    top: [0, 1, 'left', 'right'],
    right: [1, 2, 'top', 'bottom'],
    bottom: [3, 2, 'left', 'right'],
    left: [0, 3, 'top', 'bottom'],
  };
  pieces.forEach((piece, i) => {
    for (const side of SIDES) {
      const bound = piece.bounds[side];
      if (!drawn(bound)) {
        continue;
      }
      const [i0, i1, before, after] = ends[side];
      const p = piece.corners[i0];
      const q = piece.corners[i1];
      const w = widthOf(bound);
      const line = add(blackLine(endAt(p, q, piece.bounds[before], w), endAt(q, p, piece.bounds[after], w), w, unitsOf(boundLevel(bound)), penColor));
      drawnLines.set(i + side, line);
    }
  });
  // White marks over the whole of each slanted side of the template or the user's drawing, drawn again in pieces above.
  for (const side of SIDES) {
    if (!closed.includes(side)) {
      lines.push(...coverQuadSide(quad, side, n => !quad.sides[n].own && (!quad.sides[n].slanted || closed.includes(n)), page));
    }
  }
  // White marks where a gap meets a side that keeps its border.
  for (const side of SIDES) {
    const s = quad.sides[side];
    if (!s.found || s.own || s.slanted || closed.includes(side)) {
      continue;
    }
    const level = isLevel(side);
    const along = (p: Point) => (level ? p.x : p.y);
    const [i0, i1] = ends[side];
    const touching = pieces
      .map((piece, i) => ({piece, i}))
      .filter(({piece}) => piece.bounds[side].kind === 'old')
      .sort((x, y) => along(x.piece.corners[i0]) - along(y.piece.corners[i0]));
    const [beforeSide, afterSide]: Side[] = level ? ['right', 'left'] : ['bottom', 'top'];
    for (let k = 1; k < touching.length; k++) {
      const first = touching[k - 1];
      const second = touching[k];
      const before = drawnLines.get(first.i + beforeSide);
      const after = drawnLines.get(second.i + afterSide);
      if (!before || !after) {
        continue;
      }
      const c1 = first.piece.corners[i1];
      const c2 = second.piece.corners[i0];
      const middle = (along(c1) + along(c2)) / 2;
      const cut = measureBorder(walls, level ? {x: middle, y: s.probe} : {x: s.probe, y: middle}, side, ink);
      const border = {centre: cut ? cut.centre : s.centre, thickness: cut ? cut.thickness : s.thickness};
      const mark = markAlong(level, border, [endAtLine(before, level, -1, border), endAtLine(after, level, 1, border)]);
      if (mark) {
        lines.push(mark);
        const exact = exactBorder(cut, measureBorder(walls, level ? {x: middle, y: s.probe} : {x: s.probe, y: middle}, side, ink, page?.userLines));
        if (exact) {
          for (const [l, dir] of [
            [before, -1],
            [after, 1],
          ] as const) {
            lines.push(...besideSlant(l, level, dir, exact, mark));
          }
        }
        continue;
      }
      const from = along(c1) + before.widthPx / 2;
      const to = along(c2) - after.widthPx / 2;
      if (to > from) {
        lines.push(markBetween(level, from, to, border));
      }
    }
  }
  return lines;
}

/**
 * The side one end of a cut slides along, from its lower corner to its higher one: a cut side by side starts on the top
 * (`from`) and ends on the bottom (`to`), one above the other starts on the left and ends on the right.
 */
export function cutEndSide(shape: PanelShape, direction: SplitDirection, end: 'from' | 'to'): [Point, Point] {
  const side = cutSides(direction)[end === 'from' ? 0 : 1];
  if (isQuad(shape)) {
    return [shape.sides[side].a, shape.sides[side].b];
  }
  const r = shape;
  switch (side) {
    case 'top':
      return [{x: r.left, y: r.top}, {x: r.right, y: r.top}];
    case 'bottom':
      return [{x: r.left, y: r.bottom}, {x: r.right, y: r.bottom}];
    case 'left':
      return [{x: r.left, y: r.top}, {x: r.left, y: r.bottom}];
    default:
      return [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}];
  }
}

/** The share (not held to 0 to 1) along the side one end of a cut slides along of the point on that side nearest `p`. */
export function shareOnSide(shape: PanelShape, direction: SplitDirection, end: 'from' | 'to', p: Point): number {
  const [a, b] = cutEndSide(shape, direction, end);
  const d = vsub(b, a);
  const l2 = vdot(d, d);
  return l2 > 0 ? vdot(vsub(p, a), d) / l2 : 0;
}

/**
 * True when the way leaves a panel with a border as it is: it makes one panel, as Grid 1 by 1 and the layout "One panel"
 * do. On the empty page the same way draws the outer border, so it is a split there. No placed cut leaves
 * every panel as it is.
 */
export function isNoSplit(way: SplitWay, emptyPage: boolean): boolean {
  if (way.kind === 'tap') {
    return way.cuts.length === 0;
  }
  if (emptyPage) {
    return false;
  }
  return way.kind === 'grid' ? way.across * way.down < 2 : way.kind === 'layout' && layoutById(way.layout).cells.length < 2;
}

/**
 * A selected panel measured for a split: a rectangle's `Frame` as `measured` and with its own sides moved onto their lines
 * (`frame`), a panel with four straight sides, or the sentence that says why the panel cannot be split. This is the one
 * place where a split refuses a panel for its shape, a slanted side that could not be measured included.
 */
export type PanelToSplit = {quad: QuadFrame} | {measured: Frame; frame: Frame; own: Partial<Record<Side, OwnLine>>} | {message: string};

export function panelToSplit(walls: CellGrid, panel: SelectedPanel, ctx: PlanContext | null): PanelToSplit {
  const four = fourSidedPanel(walls, panel, ctx);
  if (four && 'problem' in four) {
    return {message: four.problem === 'not-measured' ? SLANTED_NOT_OWN_MESSAGE : NOT_RECTANGLE_MESSAGE};
  }
  if (four) {
    return four;
  }
  const measured = panelFrame(walls, panel, ctx?.ink ?? null, ctx?.page?.userLines);
  const own = ctx && !panel.emptyPage ? ownSidesOfPanel(walls, panel, measured, ctx) : {};
  return {measured, frame: onOwnLines(measured, own), own};
}

/**
 * One panel's split: its lines and the lines of this plugin it takes away, or the sentence that says why it was not split.
 * With `ctx`, a side whose border is a line of this plugin (`ownSidesOfPanel`) is taken away and drawn again whole for
 * each new panel; without it, every side keeps its border. Grid 1 by 1 (or the layout "One panel") on a panel with a
 * border plans no line at all and takes nothing away (`isNoSplit`). A panel with a slanted side (with
 * `ctx`) is split as a panel with four straight sides (`fourSidedPanel`, `quadSplitLines`), and its own sides are taken
 * away and drawn again in pieces; a slanted side of the template or of the user's drawing is covered in white and drawn
 * again in pieces. A panel that is not a rectangle is refused: with SLANTED_NOT_OWN_MESSAGE when it has a
 * slanted side that could not be measured, with NOT_RECTANGLE_MESSAGE when it does not have four straight sides. Placed
 * cuts of one direction take their lines from
 * `cutLines`; with cuts both ways, the pieces are planned as Grid's are (`newPanels`, `splitLines`). Cuts that break a
 * rule (`cutsProblem`) leave the panel as it is with the sentence that it is too small, or that a slanted cut cannot be
 * crossed. A gap the way uses
 * that is narrower than the Border width plus GAP_BORDER_ROOM_PX (`gapTooNarrow`) leaves every panel as it is, with the
 * sentence that says so. `known` is the panel as `panelToSplit` already measured it, and the sides in `closed` get no
 * white mark where a cut meets them; both come from `planPageLine` or `planSplit`. `fixed` holds the gaps of Grid and Layout that
 * leave a rectangle's border whole (`closedGaps`), and the widths worked out before for a line across several panels.
 */
export function planSplitOne(
  walls: CellGrid,
  panel: SelectedPanel,
  way: SplitWay,
  options: LineOptions,
  ctx: PlanContext | null = null,
  known: PanelToSplit | null = null,
  closed: Side[] = [],
  fixed: {closedAt?: ClosedAt; widths?: SplitWidths | null} = {},
): {lines: PlannedLine[]; removes: OwnLine[]; fallbackPx?: number | null; slanted?: boolean} | {message: string} {
  if (isNoSplit(way, panel.emptyPage)) {
    return {lines: [], removes: []};
  }
  // With "Same as template" the widths are known only once the panel's border is measured: the gaps are checked below.
  if (!options.matchTemplate && gapTooNarrow(way, options)) {
    return {message: GAP_TOO_NARROW_MESSAGE};
  }
  const ink = ctx?.ink ?? null;
  const shape = known ?? panelToSplit(walls, panel, ctx);
  if ('message' in shape) {
    return shape;
  }
  /** This plugin's level and upright lines that stay when these sides are taken away. */
  const staying = (gone: OwnLine[]) => (ctx ? ownLinesNow(ctx.changes, ctx.page).filter(l => !gone.some(g => sameOwn(g, l))) : []);
  if ('quad' in shape) {
    const {quad} = shape;
    const quadOwn = quadOwnSides(quad);
    const quadWidths = fixed.widths ?? widthsOf(shape, options);
    if (quadWidths && gapTooNarrow(way, options, quadWidths)) {
      return {message: GAP_TOO_NARROW_MESSAGE};
    }
    if (way.kind === 'tap') {
      const problem = quadCutsProblem(quad, way.cuts, options.gaps);
      if (problem) {
        return {message: problem === 'slanted' ? SLANTED_CROSS_MESSAGE : PANEL_TOO_SMALL_MESSAGE};
      }
    }
    const quadLines = quadSplitLines(walls, panel, quad, way, options, ink, quadWidths, closed, ctx?.page ?? null, staying(Object.values(quadOwn)));
    if (!quadLines) {
      return {message: PANEL_TOO_SMALL_MESSAGE};
    }
    return {lines: quadLines, removes: SIDES.flatMap(s => (quadOwn[s] ? [quadOwn[s] as OwnLine] : [])), fallbackPx: quadWidths ? quadWidths.fallbackPx : null, slanted: true};
  }
  const {frame, own} = shape;
  const removes = SIDES.flatMap(s => (own[s] ? [own[s] as OwnLine] : []));
  const widths = fixed.widths ?? widthsOf(shape, options);
  if (widths && gapTooNarrow(way, options, widths)) {
    return {message: GAP_TOO_NARROW_MESSAGE};
  }
  const fallbackPx = widths ? widths.fallbackPx : null;
  if (way.kind === 'tap') {
    const problem = cutsProblem(frame.rect, way.cuts, options.gaps);
    if (problem) {
      return {message: problem === 'slanted' ? SLANTED_CROSS_MESSAGE : PANEL_TOO_SMALL_MESSAGE};
    }
    const directions = cutDirections(way.cuts);
    if (directions.length === 1) {
      return {lines: cutLines(walls, panel, frame, directions[0], way.cuts, options, own, ink, widths, closed, staying(removes), ctx?.page?.userLines), removes, fallbackPx};
    }
  }
  const parts = newPanels(frame.rect, way, options.gaps);
  if (!parts) {
    return {message: PANEL_TOO_SMALL_MESSAGE};
  }
  return {lines: splitLines(walls, panel, frame, parts, widths ?? options.units, own, ink, colourOf(options), fixed.closedAt, staying(removes)), removes, fallbackPx};
}

/**
 * Split for every selected panel, each in its own shape, with the same way and options. A panel that is not a rectangle,
 * or too small, is left out with its sentence in `refused`; the rest are split. A panel the way leaves as it is (Grid 1 by
 * 1) is neither split nor refused. `change` is null when no panel was split. `fallbackPx` is there when the Border width
 * choice is "Same as template" and the first panel has no template border measured to the pixel: the width in pixels its
 * new lines took instead (`templateWidths`). `slanted` is there when some of the panels split have a slanted side: how many.
 *
 * Grid and Layout leave a border whole where a gap meets it and the panel across it stays closed there (`closedGaps`), as a
 * line across the page does (TASK-0061). Placed cuts open it here; `planPageLine`, the one way to add them, closes it itself.
 */
export function planSplit(
  walls: CellGrid,
  panels: SelectedPanel[],
  way: SplitWay,
  options: LineOptions,
  ctx: PlanContext | null = null,
  given: SplitFacts | null = null,
): {change: LineChange | null; refused: {point: Point; message: string}[]; fallbackPx?: number; slanted?: number} {
  const lines: PlannedLine[] = [];
  const removes: OwnLine[] = [];
  const points: Point[] = [];
  const refused: {point: Point; message: string}[] = [];
  let fallbackPx: number | null = null;
  let slanted = 0;
  const known: PanelToSplit[] = [];
  for (const panel of panels) {
    known.push(onSharedSlants(given ? given.known(panel) : panelToSplit(walls, panel, ctx), known));
  }
  const stays = closedGaps(walls, panels, known, way, options, ctx, given);
  for (const [i, panel] of panels.entries()) {
    const {closed, closedAt} = stays[i];
    const one = planSplitOne(walls, panel, way, options, ctx, keepSides(known[i], closed), closed, {closedAt});
    if ('message' in one) {
      refused.push({point: panel.point, message: one.message});
    } else if (one.lines.length > 0) {
      if (panel === panels[0]) {
        fallbackPx = one.fallbackPx ?? null;
      }
      // Two panels that share a border both plan its white mark, or its new pieces when it is this plugin's line: once is enough.
      lines.push(...one.lines.filter(l => !lines.some(o => o.white === l.white && sameEnds(o, l))));
      removes.push(...one.removes.filter(r => !removes.some(o => sameOwn(o, r))));
      points.push(panel.point);
      slanted += one.slanted ? 1 : 0;
    }
  }
  const fallback = {...(fallbackPx !== null ? {fallbackPx} : {}), ...(slanted > 0 ? {slanted} : {})};
  if (points.length === 0) {
    return {change: null, refused};
  }
  return {change: removes.length > 0 ? {kind: 'split', points, lines, removes} : {kind: 'split', points, lines}, refused, ...fallback};
}

/** The widths "Same as template" gives a measured panel's new lines; null with a width of the Border width row. */
function widthsOf(known: PanelToSplit, options: LineOptions): SplitWidths | null {
  if (!options.matchTemplate || 'message' in known) {
    return null;
  }
  if ('quad' in known) {
    return templateWidths({rect: shapeBounds(known.quad), sides: known.quad.sides}, quadOwnSides(known.quad), options.units);
  }
  return templateWidths(known.measured, known.own, options.units);
}

/** Where the gaps between the new panels of a Grid or a layout meet the old panel's sides: the middle of each gap, on that side. */
function gapPlaces(known: PanelToSplit, way: SplitWay, options: LineOptions): {side: Side; at: Point}[] {
  if ('message' in known || gapTooNarrow(way, options, widthsOf(known, options))) {
    return [];
  }
  /** The two ends of each new panel's part of a side. */
  let partsOf: (side: Side) => [Point, Point][];
  if ('quad' in known) {
    const pieces = quadPieces(known.quad, quadPlanOf(known.quad, way, options.gaps), options.gaps) ?? [];
    partsOf = side => pieces.filter(p => p.bounds[side].kind === 'old').map(p => quadSideEnds(p.corners, side));
  } else {
    const R = known.frame.rect;
    const parts = newPanels(R, way, options.gaps) ?? [];
    partsOf = side => parts.filter(q => coord(q, side) === coord(R, side)).map(q => sideEnds(q, side));
  }
  return SIDES.flatMap(side => {
    const along = (p: Point) => (isLevel(side) ? p.x : p.y);
    const ends = partsOf(side)
      .map(([a, b]) => (along(a) <= along(b) ? [a, b] : [b, a]))
      .sort((p, q) => along(p[0]) - along(q[0]));
    return ends.slice(1).map((e, i) => ({side, at: lerp(ends[i][1], e[0], 0.5)}));
  });
}

/**
 * The gaps of a Grid or a layout that leave the old border whole (TASK-0061), for each panel. That is a gap at a border shared with
 * a panel that has no gap at the same place: one that is not split, or is split elsewhere. An opening there would leave
 * that panel open. `closed` are the sides that stay whole from end to end: a side that is this plugin's own line, since a
 * white mark never goes over one, and a side of a panel with a slanted side. `closedAt` is for the other gaps of a rectangle.
 */
function closedGaps(walls: CellGrid, panels: SelectedPanel[], known: PanelToSplit[], way: SplitWay, options: LineOptions, ctx: PlanContext | null, given: SplitFacts | null = null): {closed: Side[]; closedAt: ClosedAt}[] {
  const places = known.map((k, i) => (way.kind === 'tap' || panels[i].emptyPage || isNoSplit(way, false) ? [] : gapPlaces(k, way, options)));
  return panels.map((panel, i) => {
    const k = known[i];
    const quad = 'quad' in k ? k.quad : null;
    const own = 'own' in k ? k.own : {};
    const kept = places[i].filter(({side, at}) => {
      const slant = quad?.sides[side].line ? quad : null;
      const half = options.gaps[isLevel(side) ? 'sideBySide' : 'stacked'] / 2;
      const way1 = slant ? vunit(vsub(slant.sides[side].b, slant.sides[side].a)) : isLevel(side) ? {x: 1, y: 0} : {x: 0, y: 1};
      // Looked for on both edges of the gap too, as `planPageLine` does.
      return [-half, 0, half].some(off => {
        const beyond = given ? given.sharer(panel, k, side, vadd(at, vmul(way1, off))) : sharerAt(walls, panel, k, side, vadd(at, vmul(way1, off)), ctx);
        const other = beyond ? panels.findIndex(p => (given ? given.same(beyond, p) : cellIn(beyond.region, p.point))) : -1;
        const opensToo = other >= 0 && places[other].some(o => o.side === OPPOSITE[side] && Math.abs(vdot(vsub(o.at, at), way1)) <= WHITE_MARK_PAD_PX);
        return beyond !== null && !opensToo;
      });
    });
    const closed = SIDES.filter(side => (quad || own[side]) && kept.some(g => g.side === side));
    const closedAt: ClosedAt = (side, along) => closed.includes(side) || kept.some(g => g.side === side && Math.abs((isLevel(side) ? g.at.x : g.at.y) - along) < 1);
    return {closed, closedAt};
  });
}

// ---- One line across every selected panel (TASK-0057) ----------------------------------------------------------------

/**
 * One line on the page, kept by its place: two points it runs through, in page pixels, and its direction. 'sideBySide' is a
 * vertical line, with new panels side by side, and 'stacked' a horizontal one. The line runs on past both points, so they
 * say where it lies and how it slants, not where it stops. Two equal points give a straight line through that point.
 */
export type PageLine = {a: Point; b: Point; direction: SplitDirection};

/** A stretch of a border one end of a line lies on, as two points of it. The border runs on past both. */
export type BorderStretch = [Point, Point];

/**
 * What `planPageLine` plans. `ends` is where the line's middle meets the outer borders of the first and the last panel it
 * cuts, from the top down or from left to right, and `borders` are those two borders. With no change, `message` says why and `point` is the tap of the panel
 * that refused, when it was one panel. `fallbackPx` and `slanted` are those of `planSplit`.
 */
export type PageLinePlan =
  | {change: LineChange; message: ''; ends: [Point, Point]; borders: [BorderStretch, BorderStretch]; fallbackPx?: number; slanted?: number; refused?: {point: Point; message: string}[]}
  | {change: null; message: string; ends: null; point?: Point};

/**
 * The page line without ends, running down for a vertical line and to the right for a horizontal one. A straight line is
 * moved by at most half a pixel, so its two border lines fall on whole pixels, the same ones in every panel.
 */
function pageLineAxis(line: PageLine, gap: number): InfLine {
  const ax = cutAxes(line.direction);
  const d = vsub(line.b, line.a);
  if (ax.along(d) === 0) {
    const along = Math.round(ax.along(line.a) - gap / 2) + gap / 2;
    return {p: ax.at(along, ax.across(line.a)), d: ax.at(0, 1)};
  }
  return {p: line.a, d: ax.across(d) < 0 ? vmul(d, -1) : d};
}

/**
 * True when a line runs through the inside of a panel: through more than FRINGE_CELLS cells of its region, counted a row
 * at a time for a steep line and a column at a time for a flat one. A line along a border, or in a gap, crosses no panel.
 */
export function crossesPanel(panel: SelectedPanel, l: InfLine): boolean {
  const {region} = panel;
  const core = panel.emptyPage ? panel.bounds : coreBounds(panel);
  const steep = Math.abs(l.d.y) >= Math.abs(l.d.x);
  const [first, last] = steep ? [core.top, core.bottom] : [core.left, core.right];
  let cells = 0;
  for (let v = first + region.cell / 2; v < last; v += region.cell) {
    const p = steep ? {x: l.p.x + (l.d.x * (v - l.p.y)) / l.d.y, y: v} : {x: v, y: l.p.y + (l.d.y * (v - l.p.x)) / l.d.x};
    if (p.x >= core.left && p.x < core.right && p.y >= core.top && p.y < core.bottom && cellIn(region, p)) {
      cells++;
    }
  }
  return cells > FRINGE_CELLS;
}

/**
 * The panel that shares a panel's border at a point on that border, or null: right past the border, with no other border
 * within GAP_RUN_MAX_PX, lies another panel. It is `sharedSide`, looked for at this point instead of at the side's middle.
 * `out` is the way out of the panel, one pixel long; for a slanted side it is square to the slant (`outOf`).
 */
function sharesBorderAt(walls: CellGrid, panel: SelectedPanel, side: Side, p: Point, out: Point = {x: STEP[side].dc, y: STEP[side].dr}): SelectedPanel | null {
  const at = (px: number): Point => vadd(p, vmul(out, px));
  const wallAt = (px: number): boolean | null => {
    const c = cellOf(walls, at(px));
    return c ? walls.cells[c.row * walls.cols + c.col] === 1 : null;
  };
  let px = 0;
  for (let k = 0; k <= BORDER_MAX_CELLS + 1 && wallAt(px) === true; k++) {
    px += walls.cell;
  }
  for (let d = 0; d <= GAP_RUN_MAX_PX; d += walls.cell) {
    if (wallAt(px + d) !== false) {
      return null;
    }
  }
  return otherPanel(walls, panel, at(px));
}

/**
 * The panel that shares a measured panel's border at a point (`sharesBorderAt`), or null when it has a border of its own there.
 * Across a gap of 12 px the walls join the borders of two panels into one. Their middles, measured from each panel,
 * then lie apart, and opening the one leaves the other whole.
 */
function sharerAt(walls: CellGrid, panel: SelectedPanel, known: PanelToSplit, side: Side, p: Point, ctx: PlanContext | null): SelectedPanel | null {
  const slant = 'quad' in known && known.quad.sides[side].line ? known.quad : null;
  const beyond = sharesBorderAt(walls, panel, side, p, slant ? outOf(slant, side) : undefined);
  if (!beyond || slant) {
    return beyond;
  }
  const apart = Math.abs(sideMiddle(panelToSplit(walls, beyond, ctx))(OPPOSITE[side]) - sideMiddle(known)(side));
  return apart > WHITE_MARK_PAD_PX ? null : beyond;
}

/** The way out of a panel across one of its sides, one pixel long: square to a slanted side's border, else straight out. */
export function outOf(quad: QuadFrame, side: Side): Point {
  const s = quad.sides[side];
  const straight = {x: STEP[side].dc, y: STEP[side].dr};
  if (!s.line) {
    return straight;
  }
  const d = vunit(vsub(s.line.b, s.line.a));
  const n = {x: -d.y, y: d.x};
  return vdot(n, straight) < 0 ? vmul(n, -1) : n;
}

/** True when two slanted sides are one border: each line's ends lie on the other line, and they run side by side somewhere. */
function sameSlant(p: QuadSide, q: QuadSide): boolean {
  if (!p.line || !q.line) {
    return false;
  }
  const near = Math.max(p.thickness, q.thickness) / 2;
  const on = (l: SlantBorder, s: QuadSide) => distanceTo(s.a, l) <= near && distanceTo(s.b, l) <= near;
  const share = (x: Point) => vdot(vsub(x, p.a), vsub(p.b, p.a)) / Math.max(1, vdot(vsub(p.b, p.a), vsub(p.b, p.a)));
  const [t0, t1] = [share(q.a), share(q.b)];
  return on(p.line, q) && on(q.line, p) && Math.min(1, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1)) > 0;
}

/**
 * A measured panel whose slanted template sides that an earlier panel shares lie on that panel's measured line. The border
 * is measured from each panel on its own, which can differ by a fraction of a pixel; both then draw the same pieces.
 */
function onSharedSlants(known: PanelToSplit, earlier: PanelToSplit[]): PanelToSplit {
  if (!('quad' in known)) {
    return known;
  }
  const sides = {...known.quad.sides};
  let changed = false;
  for (const side of SIDES) {
    const s = sides[side];
    if (!s.line || s.own || s.line.ends) {
      continue;
    }
    const found = earlier.map(k => ('quad' in k ? k.quad.sides[OPPOSITE[side]] : null)).find(q => q && sameSlant(s, q));
    if (found?.line) {
      sides[side] = {...s, line: found.line, thickness: found.thickness};
      changed = true;
    }
  }
  const corners = changed ? cornersOf(sides) : null;
  if (!corners) {
    return known;
  }
  for (const side of SIDES) {
    const [a, b] = quadSideEnds(corners, side);
    sides[side] = {...sides[side], a, b};
  }
  return {quad: {corners, sides}};
}

/**
 * The facts `planPageLine` reads about the panels, given instead of read from the walls (TASK-0081): whether the line runs
 * through a panel, the panel measured for a split, the panel that shares a border at a point, and whether a panel found
 * so is one of the selected ones. The kept outlines of a plan give them (src/cutOutlines.ts).
 */
export type LineFacts = {
  crosses: (panel: SelectedPanel, axis: InfLine) => boolean;
  known: (panel: SelectedPanel) => PanelToSplit;
  sharer: (panel: SelectedPanel, known: PanelToSplit, side: Side, p: Point) => SelectedPanel | null;
  same: (beyond: SelectedPanel, panel: SelectedPanel) => boolean;
};

/** The facts `planSplit` reads about panels, as `LineFacts` gives them to `planPageLine`. */
export type SplitFacts = Pick<LineFacts, 'known' | 'sharer' | 'same'>;

/**
 * The facts `lineSnapTargets` reads about panels, as kept panel outlines give them (TASK-0081): whether the line crosses a
 * panel, the panel's shape for a cut (as `splitShape` measures it), and whether a point of the page lies in a panel and
 * where its bounds are (as `findPanel` answers it), which `neighbourPlaces` asks about the empty run of a gap.
 */
export type SnapFacts = {
  crosses: LineFacts['crosses'];
  shape: (panel: SelectedPanel) => CutShape;
  panelAt: (p: Point) => {kind: 'panel'; bounds: Rect} | {kind: 'none'};
  /** Whether the cell with this index is a wall, the same answer as the cells of the walls with the plan. */
  wallAt: (i: number) => boolean;
  /** The walls of one row of cells as sorted runs (first and last column of each), the same answer as `wallAt` (TASK-0085). */
  rowWalls?: (row: number) => number[];
};

/**
 * One line cuts every selected panel it crosses, as one planned split (TASK-0057). In each panel the line becomes the
 * panel's own placed cut (`Cut`, `exact`) and is planned by `planSplitOne`, so old borders open where the gap meets them
 * and this plugin's lines are taken away and drawn again. A selected panel the line does not cross is left alone. Where
 * the line ends on a border shared with a panel it does not cut, that border stays whole, so that panel stays closed.
 *
 * Two panels that share a border both open it: its white mark, its removal and its new pieces are planned once.
 *
 * The line keeps one width from end to end (TASK-0061). With "Same as template" that is the thinnest template border beside
 * it in the panels it cuts, the rule `templateWidths` has for one panel. A panel whose borders are not the template's counts
 * only when none of them has a template border.
 *
 * A panel it crosses that cannot be cut is left as it was, and `refused` names it with the reason (TASK-0087): the panel
 * has not got four straight sides or has a slanted side that could not be measured (`panelToSplit`), the line does not run
 * between opposite sides of it, or a part would be narrower than MIN_PANEL_PX. When it can cut none of them, nothing is
 * planned and the first one's reason is the message.
 */
export function planPageLine(walls: CellGrid, panels: SelectedPanel[], line: PageLine, options: LineOptions, ctx: PlanContext | null = null, given: LineFacts | null = null): PageLinePlan {
  const {direction} = line;
  const axis = pageLineAxis(line, options.gaps[direction]);
  const refuse = (message: string, panel?: SelectedPanel): PageLinePlan => ({change: null, message, ends: null, ...(panel ? {point: panel.point} : {})});
  const sides = cutSides(direction);
  const crossed: {panel: SelectedPanel; known: PanelToSplit; way: SplitWay; ends: [Point, Point]; borders: [BorderStretch, BorderStretch]}[] = [];
  /** The panels the line crosses but cannot cut, each with the reason, left as they were (TASK-0087). */
  const left: {point: Point; message: string}[] = [];
  for (const panel of panels) {
    if (!(given ? given.crosses(panel, axis) : crossesPanel(panel, axis))) {
      continue;
    }
    const known = onSharedSlants(given ? given.known(panel) : panelToSplit(walls, panel, ctx), crossed.map(c => c.known));
    if ('message' in known) {
      left.push({point: panel.point, message: known.message});
      continue;
    }
    const shape: PanelShape = 'quad' in known ? known.quad : known.frame.rect;
    const ends = (['from', 'to'] as const).map(end => {
      const [a, b] = cutEndSide(shape, direction, end);
      const at = meet(axis, {p: a, d: vsub(b, a)});
      const share = at ? shareOnSide(shape, direction, end, at) : -1;
      return at && share >= 0 && share <= 1 ? {at, share} : null;
    });
    const [from, to] = ends;
    if (!from || !to) {
      left.push({point: panel.point, message: direction === 'sideBySide' ? VERTICAL_LINE_SIDES_MESSAGE : HORIZONTAL_LINE_SIDES_MESSAGE});
      continue;
    }
    const cuts: Cut[] = [{direction, from: from.share, to: to.share, exact: true}];
    if (cutsProblem(shape, cuts, options.gaps)) {
      left.push({point: panel.point, message: lineTooNarrowLine(MIN_PANEL_PX)});
      continue;
    }
    crossed.push({panel, known, way: {kind: 'tap', cuts}, ends: [from.at, to.at], borders: [cutEndSide(shape, direction, 'from'), cutEndSide(shape, direction, 'to')]});
  }
  if (crossed.length === 0) {
    return left.length > 0 ? {change: null, message: left[0].message, ends: null, point: left[0].point} : refuse(LINE_NO_PANEL_MESSAGE);
  }
  const lines: PlannedLine[] = [];
  const removes: OwnLine[] = [];
  const {widths, fallbackPx} = lineWidths(crossed.map(c => c.known), direction, options);
  let slanted = 0;
  for (const [n, c] of crossed.entries()) {
    /** Sides whose border stays whole, since the panel that shares it is not cut. */
    const kept: Side[] = [];
    /** Sides whose border a panel planned before this one shares, and has opened already. */
    const opened: Side[] = [];
    sides.forEach((side, i) => {
      if (c.panel.emptyPage) {
        return;
      }
      // A slanted side is drawn again whole (`quadSplitLines`), so two panels that share it both plan it, the same way. Only
      // one that a panel not cut shares needs care: its border stays whole.
      const slant = 'quad' in c.known && c.known.quad.sides[side].line ? c.known.quad : null;
      // Looked for on both edges of the gap too: two panels may meet past the border, under the middle of the gap.
      const half = options.gaps[direction] / 2;
      for (const off of [-half, 0, half]) {
        const along = slant ? vmul(vunit(vsub(slant.sides[side].b, slant.sides[side].a)), off) : cutAxes(direction).at(off, 0);
        const beyond = given ? given.sharer(c.panel, c.known, side, vadd(c.ends[i], along)) : sharerAt(walls, c.panel, c.known, side, vadd(c.ends[i], along), ctx);
        if (!beyond) {
          continue;
        }
        const other = crossed.find(o => (given ? given.same(beyond, o.panel) : cellIn(beyond.region, o.panel.point)));
        if (!other) {
          kept.push(side);
        } else if (!slant && crossed.indexOf(other) < crossed.indexOf(c)) {
          opened.push(side);
        }
      }
    });
    const one = planSplitOne(walls, c.panel, c.way, options, ctx, keepSides(c.known, kept), [...kept, ...opened], {widths: widths[n]});
    if ('message' in one) {
      return refuse(one.message, c.panel);
    }
    lines.push(...one.lines.filter(l => !lines.some(o => o.white === l.white && sameEnds(o, l))));
    removes.push(...one.removes.filter(r => !removes.some(o => sameOwn(o, r))));
    slanted += one.slanted ? 1 : 0;
  }
  const along = (p: Point) => vdot(p, axis.d);
  const inOrder = [...crossed].sort((p, q) => along(p.ends[0]) - along(q.ends[0]));
  const [first, last] = [inOrder[0], inOrder[inOrder.length - 1]];
  const points = crossed.map(c => c.panel.point);
  return {
    change: removes.length > 0 ? {kind: 'split', points, lines, removes} : {kind: 'split', points, lines},
    message: '',
    ends: [first.ends[0], last.ends[1]],
    borders: [first.borders[0], last.borders[1]],
    ...(fallbackPx !== null ? {fallbackPx} : {}),
    ...(slanted > 0 ? {slanted} : {}),
    // A panel left as it was beside panels the line cut: the sentence says what a line needs to cut it.
    ...(left.length > 0 ? {refused: left.map(x => ({...x, message: x.message === VERTICAL_LINE_SIDES_MESSAGE ? VERTICAL_LINE_LEFT_MESSAGE : x.message === HORIZONTAL_LINE_SIDES_MESSAGE ? HORIZONTAL_LINE_LEFT_MESSAGE : x.message}))} : {}),
  };
}

/** One width for a line in every panel it cuts, with "Same as template"; the lines that run the other way keep each panel's own width. */
function lineWidths(known: PanelToSplit[], direction: SplitDirection, options: LineOptions): {widths: (SplitWidths | null)[]; fallbackPx: number | null} {
  const each = known.map(k => widthsOf(k, options));
  const all = each.filter((w): w is SplitWidths => w !== null);
  if (all.length === 0) {
    return {widths: each, fallbackPx: null};
  }
  const measured = all.filter(w => w.fallbackPx === null);
  const along = direction === 'sideBySide' ? 'upright' : 'level';
  const units = Math.min(...(measured.length > 0 ? measured : all).map(w => w[along]));
  return {widths: each.map(w => w && {...w, [along]: units}), fallbackPx: measured.length > 0 ? null : Math.round(units / PEN_UNITS_PER_PX)};
}

/** The middle line of a measured panel's level or upright side, across it. */
export const sideMiddle = (known: PanelToSplit) => (side: Side): number => ('message' in known ? NaN : ('quad' in known ? known.quad.sides : known.frame.sides)[side].centre);

/** A measured panel whose `closed` sides are borders that stay, also where they are this plugin's own lines. */
function keepSides(known: PanelToSplit, closed: Side[]): PanelToSplit {
  if (closed.length === 0 || 'message' in known) {
    return known;
  }
  if ('quad' in known) {
    const sides = {...known.quad.sides};
    closed.forEach(s => (sides[s] = {...sides[s], own: null}));
    return {quad: {...known.quad, sides}};
  }
  const own = {...known.own};
  closed.forEach(s => delete own[s]);
  return {...known, own};
}

// ---- A planned line that is held: its grips, its snap and its numbers (TASK-0059) ------------------------------------

/**
 * A planned line as the page holds it: where its middle meets the borders at its two ends, from the top down (a vertical
 * line) or from left to right (a horizontal one), and those two borders, along which an end slides.
 */
export type HeldLine = {direction: SplitDirection; ends: [Point, Point]; borders: [BorderStretch, BorderStretch]};
/** The three grips of a held line: its two ends, and the middle one that moves it whole. */
export type LineGrip = 'from' | 'middle' | 'to';

const DEGREES = 180 / Math.PI;
/** A turn that comes this near to 0 degrees is 0: only rounding is left of it. */
const ZERO_DEGREES = 1e-6;

const infLine = ([a, b]: BorderStretch): InfLine => ({p: a, d: vsub(b, a)});

/** The point of a border at a place along the page: an x for a vertical line's border, a y for a horizontal line's. */
export function onBorder(border: BorderStretch, direction: SplitDirection, along: number): Point {
  const ax = cutAxes(direction);
  const {p, d} = infLine(border);
  return ax.at(along, ax.across(p) + (ax.across(d) * (along - ax.along(p))) / ax.along(d));
}

/** The middle of a held line, where its middle grip lies. */
export function heldMiddle(held: HeldLine): Point {
  return lerp(held.ends[0], held.ends[1], 0.5);
}

/**
 * The numbers of a held line: the place of each end from the left edge of the page (a vertical line) or its top edge (a
 * horizontal one), and its angle in degrees. A straight line has 0. A line whose bottom or right end lies further along
 * than its other end has a positive angle, and one that leans the other way a negative one.
 */
export function heldNumbers(held: Pick<HeldLine, 'direction' | 'ends'>): {from: number; to: number; degrees: number} {
  const ax = cutAxes(held.direction);
  const [from, to] = held.ends.map(ax.along);
  return {from, to, degrees: Math.atan2(to - from, ax.across(held.ends[1]) - ax.across(held.ends[0])) * DEGREES};
}

/** The line at this angle through a point, with its ends on the held line's borders; null when it misses one of them. */
function lineThrough(held: HeldLine, p: Point, degrees: number): PageLine | null {
  const {direction, borders} = held;
  const ax = cutAxes(direction);
  if (Math.abs(degrees) < ZERO_DEGREES) {
    const [a, b] = borders.map(border => onBorder(border, direction, ax.along(p)));
    return {a, b, direction};
  }
  if (Math.abs(degrees) >= 90) {
    return null;
  }
  const line: InfLine = {p, d: ax.at(Math.tan(degrees / DEGREES), 1)};
  const [a, b] = borders.map(border => meet(line, infLine(border)));
  return a && b ? {a, b, direction} : null;
}

/** A held line with one end at a place along its border; the other end stays. */
function withEnd(held: HeldLine, end: 'from' | 'to', along: number): PageLine {
  const at = onBorder(held.borders[end === 'from' ? 0 : 1], held.direction, along);
  return end === 'from' ? {a: at, b: held.ends[1], direction: held.direction} : {a: held.ends[0], b: at, direction: held.direction};
}

/**
 * A held line after one of its grips was let go at a page point. The middle grip moves both ends by the same distance, a
 * whole number of pixels, so the line runs through the point and keeps its slant. An end grip moves that end along the
 * border it lies on, to the point nearest `p`, and the other end stays; ends less than SNAP_STRAIGHT_PX apart make the
 * line straight. Nothing is checked here: `planPageLine` refuses a line that cannot go there.
 */
export function moveGrip(held: HeldLine, grip: LineGrip, p: Point): PageLine {
  const {direction, ends, borders} = held;
  const ax = cutAxes(direction);
  if (grip === 'middle') {
    const by = Math.round(ax.along(p) - ax.along(onLineAt(held, ax.across(p))));
    const [a, b] = ends.map(e => ax.at(ax.along(e) + by, ax.across(e)));
    return {a, b, direction};
  }
  const {p: q, d} = infLine(borders[grip === 'from' ? 0 : 1]);
  const along = Math.round(ax.along(vadd(q, vmul(d, vdot(vsub(p, q), d) / vdot(d, d)))));
  const other = ax.along(ends[grip === 'from' ? 1 : 0]);
  return withEnd(held, grip, Math.abs(along - other) < SNAP_STRAIGHT_PX - SNAP_EPSILON ? other : along);
}

/** The point of a held line at a place across the page: a y for a vertical line, an x for a horizontal one. */
function onLineAt(held: HeldLine, across: number): Point {
  const ax = cutAxes(held.direction);
  const [a, b] = held.ends;
  return ax.at(ax.along(lerp(a, b, (across - ax.across(a)) / (ax.across(b) - ax.across(a)))), across);
}

/**
 * The line an end grip made, turned to 0 (straight), 15, 30 or 45 degrees when its slant lies within SNAP_ANGLE_REACH_DEG
 * of one of them (SNAP_ANGLES_DEG): the end moves on along its border and the other end stays. Null when no angle is near.
 */
export function snapGripAngle(held: HeldLine, end: 'from' | 'to', line: PageLine, others: number[] = []): {line: PageLine; degrees: number; same?: true} | null {
  const {degrees} = heldNumbers({...held, ends: [line.a, line.b]});
  const rounds = SNAP_ANGLES_DEG.map(a => ({to: (Math.sign(degrees) || 1) * a, same: false}));
  // The slants of the other slanted borders on the page (TASK-0140), with their lean.
  const near = [...others.map(to => ({to, same: true})), ...rounds]
    .filter(a => Math.abs(a.to - degrees) <= SNAP_ANGLE_REACH_DEG)
    .sort((p, q) => Math.abs(p.to - degrees) - Math.abs(q.to - degrees))[0];
  if (!near) {
    return null;
  }
  const other = end === 'from' ? line.b : line.a;
  const turned = lineThrough(held, other, near.to);
  return turned && {line: end === 'from' ? {...turned, b: other} : {...turned, a: other}, degrees: Math.abs(near.to), ...(near.same ? {same: true as const} : {})};
}

/**
 * A held line's own part of a longer line: where that line meets the two borders the held one ends on. Null when it runs
 * along one of them (TASK-0147).
 */
export function partOfLine(held: HeldLine, line: PageLine): PageLine | null {
  const through: InfLine = {p: line.a, d: vsub(line.b, line.a)};
  const [a, b] = held.borders.map(border => meet(through, infLine(border)));
  return a && b ? {a, b, direction: held.direction} : null;
}

/**
 * − or + (`by` -1 or 1) on one of a held line's two numbers. On the place of an end (TASK-0205), the end moves NUDGE_PX
 * along its border and the other end stays, also when the two then lie less than SNAP_STRAIGHT_PX apart: otherwise a
 * straight line could never be slanted this way. On the angle (TASK-0206), the line turns to the next whole degree, counted
 * from the angle the page shows, in tenths of a degree (`angleLabel` in plan.ts): so 0 is never stepped over (TASK-0078).
 * With the point `about` in the middle it turns about its middle; with an end selected the other end stays. Null when the
 * line cannot go further.
 */
export function nudgeLine(held: HeldLine, part: 'from' | 'to' | 'angle', by: 1 | -1, about: LineGrip = 'middle'): PageLine | null {
  const numbers = heldNumbers(held);
  if (part !== 'angle') {
    return withEnd(held, part, numbers[part] + by * NUDGE_PX);
  }
  const shown = Math.round(numbers.degrees * 10) / 10;
  const pivot = about === 'middle' ? heldMiddle(held) : held.ends[about === 'from' ? 1 : 0];
  return lineThrough(held, pivot, by > 0 ? Math.floor(shown) + 1 : Math.ceil(shown) - 1);
}

/**
 * Where a straight line across these panels may snap, as places along the page: the targets of `snapTargets` in each panel
 * the line crosses, the whole gaps first. In a panel with four straight sides, its fractions are those of its height or
 * width halfway between the line's two ends. `walls` and `ctx` are the page the line is planned on. `facts`, from kept
 * panel outlines, say which panels the line crosses, their shapes and the panel at a point, so that no panel is measured or
 * filled on `walls`.
 */
export function lineSnapTargets(walls: CellGrid, panels: SelectedPanel[], line: PageLine, gap: number, ctx: PlanContext | null, facts: SnapFacts | null = null, every = false, now: SnapNow | null = null): SnapTarget[] {
  const {direction} = line;
  const ax = cutAxes(direction);
  const axis = pageLineAxis(line, gap);
  const found: SnapTarget[] = [];
  const shapes: PanelShape[] = [];
  for (const panel of panels.filter(p => (facts ? facts.crosses(p, axis) : crossesPanel(p, axis)))) {
    const cs = facts ? facts.shape(panel) : splitShape(walls, panel, ctx);
    const {shape} = cs;
    shapes.push(shape);
    if (isQuad(shape)) {
      const [s0, s1] = cutSides(direction);
      const mid = (share: number) => ax.along(lerp(quadPoint(shape, s0, share), quadPoint(shape, s1, share), 0.5));
      const reaches = new Map(fractionTargets(mid(0), mid(1)).map(t => [t.kind, t.reach]));
      found.push(...snapTargets(walls, cs, direction, ctx).map(t => ({kind: t.kind, at: mid(t.at), reach: reaches.get(t.kind)})));
      // The gaps beside a panel with a slanted side count too (TASK-0148), read beyond the box round it.
      const side = {found: false, thickness: 0} as Frame['sides'][Side];
      const boxed: CutShape = {shape: panel.bounds, frame: {rect: panel.bounds, sides: {left: side, right: side, top: side, bottom: side}}, own: {}};
      found.push(...neighbourPlaces(now?.walls ?? walls, boxed, direction, now?.ctx ?? ctx, now ? now.kept ?? null : facts, false).gaps.map(({at, where}): SnapTarget => ({kind: 'gap', at, where, reach: GAP_SNAP_REACH_PX})));
      continue;
    }
    const own = snapTargets(walls, cs, direction, ctx, facts);
    if (!now) {
      found.push(...own);
      continue;
    }
    // The gaps beside the panel as they are now, without the line's own.
    const gaps = neighbourPlaces(now.walls, cs, direction, now.ctx, now.kept ?? null, false).gaps.filter(g => Math.abs(g.at - now.held) > 2);
    // The fractions again, not `own`'s: one that lay under the line's own gap is a place too.
    found.push(...gaps.map(({at, where}): SnapTarget => ({kind: 'gap', at, where, reach: GAP_SNAP_REACH_PX})), ...fractionTargets(...innerEdges(cs, direction)));
  }
  // A place no panel takes a cut at is refused, and with `every` one that any of the panels cannot take (a moved line).
  return onePerPlace(found).map((t): SnapTarget => {
    const fails = (shape: PanelShape) => !takesCut(shape, direction, pageLineAxis({a: ax.at(t.at, ax.across(line.a)), b: ax.at(t.at, ax.across(line.b)), direction}, gap), gap);
    return (every ? shapes.some(fails) : shapes.length > 0 && shapes.every(fails)) ? {...t, refused: true} : t;
  });
}

/** The page as it is now, for the gaps beside the panels of a planned line: its walls and where the held line lies. */
export type SnapNow = {walls: CellGrid; ctx: PlanContext; held: number; kept?: Pick<SnapFacts, 'panelAt' | 'wallAt' | 'rowWalls'>};

/** One target for each place: of two within a pixel a gap wins, then the one found first. */
export function onePerPlace(targets: SnapTarget[]): SnapTarget[] {
  const out: SnapTarget[] = [];
  for (const found of [...targets].sort((p, q) => Number(q.kind === 'gap') - Number(p.kind === 'gap'))) {
    // A line is planned on whole pixels, so a fraction of a panel is one too: what shows is what is planned.
    const t = found.kind === 'gap' || found.kind === 'border' ? found : {...found, at: Math.round(found.at)};
    if (!out.some(o => Math.abs(o.at - t.at) < 1)) {
      out.push(t);
    }
  }
  return out;
}

/** Whether a line along `axis` can cut a panel of this shape with a gap this wide, by the rule `planPageLine` has. */
function takesCut(shape: PanelShape, direction: SplitDirection, axis: InfLine, gap: number): boolean {
  const [from, to] = (['from', 'to'] as const).map(end => {
    const [a, b] = cutEndSide(shape, direction, end);
    const at = meet(axis, {p: a, d: vsub(b, a)});
    const share = at ? shareOnSide(shape, direction, end, at) : -1;
    return share >= 0 && share <= 1 ? share : null;
  });
  return from !== null && to !== null && !cutsProblem(shape, [{direction, from, to, exact: true}], {sideBySide: gap, stacked: gap});
}

// ---- A slanted line snaps (TASK-0148) --------------------------------------------------------------------------------

/** A corner of a panel, or the end of a gap, pulls an end of a line from this far, in page pixels. */
export const CORNER_SNAP_REACH_PX = 24;
/** An end lines up with a point that lies at most this far before or past it, along the line: the space between two rows. */
const CORNER_ALONG_PX = 128;

/**
 * What a slanted line may snap to: the slanted gaps of the rows or columns beside it, each by the two ends of its middle
 * line, and the ends of the gaps and the corners of panels there. The line's own are not among them.
 */
export type SlantPlaces = {gaps: {ends: [Point, Point]; where: 'above' | 'below' | 'left' | 'right'}[]; points: SnapPoint[]; ends?: EndPlace[]};

/** A corner, or the end of a gap: `on` is the middle line of that gap, so that a slanted one is carried on (TASK-0207). */
export type SnapPoint = Point & {on?: [Point, Point]};

/**
 * One end of one piece of a held line (TASK-0204): the border it lies on, the space across the line it can lie in there,
 * from the far border of the panel on one side to that of the panel on the other, and for an end of the whole line its name
 * and the parts of that space a dragged end snaps to.
 */
export type EndPlace = {border: BorderStretch; room: [number, number]; end?: 'from' | 'to'; fractions: SnapTarget[]};

/** A snap of a slanted line or of a dragged end: the line to plan, what it snapped to, and the thin line on what it lines up with. */
export type SlantSnap = {line: PageLine; snapped: SnapKind; where?: 'above' | 'below' | 'left' | 'right'; guide: [Point, Point]; ring: Point[]};

/** The ends of the pieces of a held line; with none told, the two ends of the line, each free to lie anywhere across. */
const endsIn = (held: HeldLine, places: SlantPlaces): EndPlace[] =>
  places.ends ?? (['from', 'to'] as const).map((end, i): EndPlace => ({border: held.borders[i], room: [-Infinity, Infinity], end, fractions: []}));

/** Where one end of a piece lies on a line. */
function endOn(line: PageLine, direction: SplitDirection, e: EndPlace): Point | null {
  if (e.end) {
    return e.end === 'from' ? line.a : line.b;
  }
  return meet({p: line.a, d: vsub(line.b, line.a)}, infLine(e.border));
}

/** Places this near each other are one: two gaps in line with each other give their ends to a pixel or so apart. */
const ONE_PLACE_PX = 2;

/**
 * Where an end at `at` goes for the point `p`, or null when `p` is too far along the line or the place is outside the space
 * of that end. The end of a gap counts as the place where the gap's line, carried on, meets the border the end lies on: on a
 * slant the same x as the gap's end is not in line with the gap (TASK-0207). Only a line that then leans like the gap,
 * within SNAP_ANGLE_REACH_DEG, can run on from it; any other meets the gap's end, as a level line meets a slanted one.
 * `made` gives the line with the end at a place.
 */
function pointFits(direction: SplitDirection, e: EndPlace, at: Point, p: SnapPoint, made: (to: Point) => PageLine | null): Point | null {
  const ax = cutAxes(direction);
  if (Math.abs(ax.across(at) - ax.across(p)) > CORNER_ALONG_PX) {
    return null;
  }
  const carried = p.on ? meet(infLine(p.on), infLine(e.border)) : null;
  const line = carried && made(carried);
  const lean = (ends: [Point, Point]) => heldNumbers({direction, ends}).degrees;
  const to = line && p.on && Math.abs(lean([line.a, line.b]) - lean(p.on)) <= SNAP_ANGLE_REACH_DEG ? carried : p;
  return ax.along(to) > e.room[0] && ax.along(to) < e.room[1] ? to : null;
}

/** Whether a point lies across inside the space of an end. */
function inRoom(direction: SplitDirection, e: EndPlace, p: Point): boolean {
  const x = cutAxes(direction).along(p);
  return x >= e.room[0] - 1 && x <= e.room[1] + 1;
}

/** True for the end that stays while the grip is dragged. */
const stationary = (grip: LineGrip, e: EndPlace) => grip !== 'middle' && e.end !== undefined && e.end !== grip;

/** The line an end grip has to make so that the end of a piece lies at `along`: the other end of the whole line stays. */
function turnedTo(held: HeldLine, grip: 'from' | 'to', e: EndPlace, along: number): PageLine | null {
  if (e.end === grip) {
    return withEnd(held, grip, along);
  }
  const stays = held.ends[grip === 'from' ? 1 : 0];
  const at = onBorder(e.border, held.direction, along);
  const to = meet({p: stays, d: vsub(at, stays)}, infLine(held.borders[grip === 'from' ? 0 : 1]));
  return to && (grip === 'from' ? {a: to, b: stays, direction: held.direction} : {a: stays, b: to, direction: held.direction});
}

/** An end of the whole line outside its space would leave the panel it cuts. */
const insideEnds = (held: HeldLine, places: SlantPlaces, line: PageLine) => endsIn(held, places).every(e => !e.end || inRoom(held.direction, e, e.end === 'from' ? line.a : line.b));

/** A slanted line moved by its middle, so that the end `e` comes to `along`: the slant stays (TASK-0207). */
function slidTo(line: PageLine, e: EndPlace, along: number): PageLine {
  const ax = cutAxes(line.direction);
  const by = Math.round(along - ax.along(e.end === 'from' ? line.a : line.b));
  const [a, b] = [line.a, line.b].map(q => ax.at(ax.along(q) + by, ax.across(q)));
  return {a, b, direction: line.direction};
}

/**
 * The slanted gaps a held line at `next` can be moved onto, each as the two places of its line at the sides of the page. Gaps
 * that are in line with each other, as one above and one below, give one.
 */
function gapLines(next: PageLine, places: SlantPlaces, page: Size): {guide: [Point, Point]; where: 'above' | 'below' | 'left' | 'right'; at: number}[] {
  const {direction} = next;
  const ax = cutAxes(direction);
  const acrossOn = ([a, b]: [Point, Point], along: number) => ax.along(a) + ((ax.along(b) - ax.along(a)) * (along - ax.across(a))) / (ax.across(b) - ax.across(a));
  const lean = (ends: [Point, Point]) => heldNumbers({direction, ends}).degrees;
  const whole = direction === 'sideBySide' ? page.height : page.width;
  const middle = ax.across(lerp(next.a, next.b, 0.5));
  const out: ReturnType<typeof gapLines> = [];
  if (Math.abs(lean([next.a, next.b])) <= ZERO_DEGREES) {
    return out;
  }
  for (const {ends, where} of places.gaps) {
    const at = acrossOn(ends, middle);
    if (Math.abs(lean(ends) - lean([next.a, next.b])) <= SNAP_ANGLE_REACH_DEG && !out.some(o => Math.abs(o.at - at) <= ONE_PLACE_PX)) {
      out.push({guide: [ax.at(acrossOn(ends, 0), 0), ax.at(acrossOn(ends, whole), whole)], where, at});
    }
  }
  return out;
}

/**
 * The places of `snapSlanted` that are marked (TASK-0204): each end of a slanted gap the whole line can go onto, and on the
 * side of an end its parts. A corner and the end of a gap take a line too, without a mark: the border there shows it. With
 * no grip held yet the sides of both ends show theirs, and so with the middle grip of a slanted line.
 */
export function slantedMarks(held: HeldLine, grip: LineGrip | null, places: SlantPlaces, page: Size): Point[] {
  const {direction} = held;
  const ax = cutAxes(direction);
  const line: PageLine = {a: held.ends[0], b: held.ends[1], direction};
  const whole = grip === null || grip === 'middle';
  const slanted = Math.abs(heldNumbers(held).degrees) > ZERO_DEGREES;
  const out: Point[] = [];
  for (const e of endsIn(held, places)) {
    if (e.end && (whole || grip === e.end)) {
      for (const t of e.fractions) {
        // The middle grip takes a part only where the other end has room to come along.
        if (grip !== 'middle' || !slanted || insideEnds(held, places, slidTo(line, e, t.at))) {
          out.push(onBorder(e.border, direction, t.at));
        }
      }
    }
  }
  if (whole) {
    for (const {guide} of gapLines(line, places, page)) {
      const part = partOfLine(held, {a: guide[0], b: guide[1], direction});
      if (part && insideEnds(held, places, part)) {
        out.push(part.a, part.b);
      }
    }
  }
  return out.filter((p, i) => !out.slice(0, i).some(q => Math.abs(ax.along(p) - ax.along(q)) < 1 && Math.abs(ax.across(p) - ax.across(q)) < 1));
}

/**
 * Where a held line let go at `next` snaps. The middle grip of a slanted line takes it onto a slanted gap beside it,
 * carried on in a straight line, as a whole gap, when the two lean alike within SNAP_ANGLE_REACH_DEG and the gap lies
 * within GAP_SNAP_REACH_PX; or puts one of its ends on a part of that end's side, or where the end of a gap or a corner
 * takes it, from CORNER_SNAP_REACH_PX. An end grip does the last two with its end. The nearest against its own reach wins,
 * and a place where the line stood when the drag began pulls from OWN_PLACE_REACH_PX only. Null when nothing is in reach.
 */
export function snapSlanted(held: HeldLine, grip: LineGrip, next: PageLine, places: SlantPlaces, page: Size): SlantSnap | null {
  const {direction} = held;
  const ax = cutAxes(direction);
  const whole = direction === 'sideBySide' ? page.height : page.width;
  let best: {snap: SlantSnap; off: number} | null = null;
  const offer = (line: PageLine | null, distance: number, reach: number, rest: Omit<SlantSnap, 'line'>) => {
    if (!line || !insideEnds(held, places, line)) {
      return;
    }
    const stays = [line.a, line.b].every((p, i) => Math.abs(ax.along(p) - ax.along(held.ends[i])) <= 1);
    const far = stays ? Math.min(reach, OWN_PLACE_REACH_PX) : reach;
    const off = distance / far;
    if (off <= 1 && (!best || off < best.off)) {
      best = {snap: {line, ...rest}, off};
    }
  };
  const ends = endsIn(held, places);
  const across = (along: number): [Point, Point] => [ax.at(along, 0), ax.at(along, whole)];
  const onGaps: PageLine[] = [];
  if (grip === 'middle') {
    const middle = lerp(next.a, next.b, 0.5);
    for (const {guide, where, at} of gapLines(next, places, page)) {
      const part = partOfLine(held, {a: guide[0], b: guide[1], direction});
      if (part && insideEnds(held, places, part)) {
        onGaps.push(part);
      }
      offer(part, Math.abs(ax.along(middle) - at), GAP_SNAP_REACH_PX, {snapped: 'gap', where, guide, ring: part ? [part.a, part.b] : []});
    }
  }
  const slanted = Math.abs(heldNumbers({direction, ends: [next.a, next.b]}).degrees) > ZERO_DEGREES;
  // A place a gap's line already gives is that gap's place: two that differ by a pixel of rounding would be two.
  const onAGap = (line: PageLine) => onGaps.some(g => Math.abs(ax.along(g.a) - ax.along(line.a)) <= ONE_PLACE_PX && Math.abs(ax.along(g.b) - ax.along(line.b)) <= ONE_PLACE_PX);
  for (const e of ends) {
    const at = stationary(grip, e) ? null : endOn(next, direction, e);
    if (!at) {
      continue;
    }
    const taken: number[] = [];
    for (const p of places.points) {
      const to = pointFits(direction, e, at, p, q => (grip === 'middle' ? next : turnedTo(held, grip, e, ax.along(q))));
      if (!to || taken.some(v => Math.abs(v - ax.along(to)) <= ONE_PLACE_PX)) {
        continue;
      }
      taken.push(ax.along(to));
      const by = ax.along(to) - ax.along(at);
      const shifted = (q: Point) => ax.at(ax.along(q) + Math.round(by), ax.across(q));
      const line = grip === 'middle' ? {a: shifted(next.a), b: shifted(next.b), direction} : turnedTo(held, grip, e, ax.along(to));
      if (line && !onAGap(line)) {
        offer(line, Math.abs(by), CORNER_SNAP_REACH_PX, {snapped: 'corner', guide: across(ax.along(to)), ring: [to]});
      }
    }
  }
  for (const e of ends) {
    if (e.end && (grip === e.end || (grip === 'middle' && slanted))) {
      const at = e.end === 'from' ? next.a : next.b;
      for (const t of e.fractions) {
        const line = grip === 'middle' ? slidTo(next, e, t.at) : withEnd(held, grip, t.at);
        offer(line, Math.abs(t.at - ax.along(at)), t.reach ?? SNAP_REACH_PX, {snapped: t.kind, guide: across(t.at), ring: [e.end === 'from' ? line.a : line.b]});
      }
    }
  }
  return (best as {snap: SlantSnap} | null)?.snap ?? null;
}

/** The corners of a panel with four straight sides: where its top and bottom sides begin and end. */
export function sideCorners(sides: PanelSides): Point[] {
  return sides.kind === 'other' ? [] : [...sideStretch(sides, 'top'), ...sideStretch(sides, 'bottom')];
}

/** A straight line on the target in reach it is nearest to (`nearestTarget`), or null: there is none, or the line is slanted. */
export function snapLine(line: PageLine, targets: SnapTarget[]): {line: PageLine; snapped: SnapKind; where?: SnapTarget['where']; guide: number; refused?: true} | null {
  const ax = cutAxes(line.direction);
  const here = ax.along(line.a);
  if (ax.along(line.b) !== here) {
    return null;
  }
  const near = nearestTarget(targets, here);
  if (!near) {
    return null;
  }
  const to = near.to ?? near.at;
  return {line: {...line, a: ax.at(to, ax.across(line.a)), b: ax.at(to, ax.across(line.b))}, snapped: near.kind, ...(near.where ? {where: near.where} : {}), guide: near.guide ?? near.at, ...(near.refused ? {refused: near.refused} : {})};
}

/** One line of a Grid or a Layout: the `k`th cut of its direction, and the rows (or columns) it runs through. */
export type WayLine = HeldLine & {k: number; first: number; last: number};
/** A panel split by one of those ways, as lines: its new panels in reading order, each with a point inside it, and its lines. */
export type WayLines = {cells: (PlanCell & {inside: Point})[]; lines: WayLine[]};

/** The cuts of a way in a rectangle, as shares of its sides, where `newPanels` and `cutLines` put them. */
function rectPlanOf(rect: Rect, way: EvenWay, gaps: Gaps): QuadPlan | null {
  const share = (direction: SplitDirection, at: number) => {
    const ax = cutAxes(direction);
    return (at - rect[ax.low]) / (rect[ax.high] - rect[ax.low]);
  };
  const parts = newPanels(rect, way, gaps);
  if (!parts) {
    return null;
  }
  const cells = (way.kind === 'grid' ? fullCells(way.across, way.down) : layoutCells(way.layout)).sort((p, q) => p.r0 - q.r0 || p.c0 - q.c0);
  const cuts = (direction: SplitDirection): CutEnds[] => {
    const ax = cutAxes(direction);
    const lastOf = (c: PlanCell) => (direction === 'sideBySide' ? c.c1 : c.r1);
    const count = Math.max(...cells.map(lastOf));
    return Array.from({length: count - 1}, (_, k) => {
      // A layout can have a column or row of its grid that no panel ends on, such as the first of "AAABBB". No line is cut
      // there, so any place in order does.
      const ending = cells.findIndex(c => lastOf(c) === k + 1);
      const at = ending < 0 ? (k + 1) / count : share(direction, parts[ending][ax.high] + gaps[direction] / 2);
      return {from: at, to: at};
    });
  };
  return {cols: cuts('sideBySide'), rows: cuts('stacked'), cells};
}

/**
 * The lines a way to split put into each of these panels, so one of them can be moved as an ordinary line (TASK-0059). A
 * line is as long as it runs without a break: a column line of a Grid runs through every row. The lines are listed in an
 * order in which they can be planned one after the other, each from side to side of the panels it meets. Null for a panel
 * the way did not split. `facts`, when given, gives each panel's facts as a step worked out on outlines took them, in place
 * of measuring them on the walls.
 */
export function linesOfWay(walls: CellGrid, panels: SelectedPanel[], way: EvenWay, options: LineOptions, ctx: PlanContext | null, facts: ((panel: SelectedPanel) => PanelToSplit) | null = null): (WayLines | null)[] {
  const known: PanelToSplit[] = [];
  return panels.map(panel => {
    known.push(onSharedSlants(facts ? facts(panel) : panelToSplit(walls, panel, ctx), known));
    const measured = known[known.length - 1];
    if ('message' in measured) {
      return null;
    }
    const shape: PanelShape = 'quad' in measured ? measured.quad : measured.frame.rect;
    const plan = isQuad(shape) ? quadPlanOf(shape, way, options.gaps) : rectPlanOf(shape, way, options.gaps);
    return plan && wayLinesOf(shape, {...plan, cells: [...plan.cells].sort((p, q) => p.r0 - q.r0 || p.c0 - q.c0)}, options.gaps);
  });
}

function wayLinesOf(shape: PanelShape, plan: QuadPlan, gaps: Gaps): WayLines {
  const {cols, rows, cells} = plan;
  const cutsIn = (direction: SplitDirection) => (direction === 'sideBySide' ? cols : rows);
  const other = (direction: SplitDirection): SplitDirection => (direction === 'sideBySide' ? 'stacked' : 'sideBySide');
  /** A cell's span along a direction's cuts, and across them. */
  const spans = (c: PlanCell, direction: SplitDirection) => (direction === 'sideBySide' ? {along: [c.c0, c.c1], across: [c.r0, c.r1]} : {along: [c.r0, c.r1], across: [c.c0, c.c1]});
  /** The place at a share along a cut's first side (`t` 0) or its last (1). */
  const cutPoint = (direction: SplitDirection, share: number, end: 'from' | 'to') => {
    const [a, b] = cutEndSide(shape, direction, end);
    return lerp(a, b, share);
  };
  const cutLine = (direction: SplitDirection, k: number): BorderStretch => {
    const c = cutsIn(direction)[k - 1];
    return [cutPoint(direction, c.from, 'from'), cutPoint(direction, c.to, 'to')];
  };
  /** The border one end of a cut meets: the panel's own side, or the near line of a cut that runs the other way. */
  const endBorderOf = (direction: SplitDirection, end: 'from' | 'to', at: number): BorderStretch => {
    const across = other(direction);
    if (at === 0 || at === cutsIn(across).length + 1) {
      return cutEndSide(shape, direction, end);
    }
    const [a, b] = cutLine(across, at);
    const d = vunit(vsub(b, a));
    const square: Point = across === 'stacked' ? {x: -d.y, y: d.x} : {x: d.y, y: -d.x};
    const off = vmul(square, ((end === 'from' ? 1 : -1) * gaps[across]) / 2);
    return [vadd(a, off), vadd(b, off)];
  };
  const found: WayLine[] = [];
  for (const direction of ['sideBySide', 'stacked'] as const) {
    const total = cutsIn(other(direction)).length + 1;
    for (let k = 1; k <= cutsIn(direction).length; k++) {
      const cutAcross = (i: number) => cells.some(c => spans(c, direction).along[1] === k && spans(c, direction).across[0] <= i && spans(c, direction).across[1] > i);
      for (let first = 0; first < total; first++) {
        let last = first;
        while (last < total && cutAcross(last)) {
          last++;
        }
        if (last === first) {
          continue;
        }
        const line = infLine(cutLine(direction, k));
        const borders: [BorderStretch, BorderStretch] = [endBorderOf(direction, 'from', first), endBorderOf(direction, 'to', last)];
        const [a, b] = borders.map(border => meet(line, infLine(border)));
        if (a && b) {
          // Rounding noise goes, or a straight line would count as one with a slant.
          const clean = (p: Point): Point => ({x: Math.round(p.x * 1e6) / 1e6, y: Math.round(p.y * 1e6) / 1e6});
          found.push({direction, ends: [clean(a), clean(b)], borders, k, first, last});
        }
        first = last;
      }
    }
  }
  // A line can be planned once each of its ends lies on a side of the panel or on a line planned before it.
  const lines: WayLine[] = [];
  const meets = (l: WayLine, at: number) =>
    at === 0 || at === cutsIn(other(l.direction)).length + 1 || lines.some(o => o.direction !== l.direction && o.k === at && o.first < l.k && o.last > l.k);
  for (let next = found.find(l => meets(l, l.first) && meets(l, l.last)); next; next = found.find(l => !lines.includes(l) && meets(l, l.first) && meets(l, l.last))) {
    lines.push(next);
  }
  /** The middle of a cell, as shares of the panel, halfway between the cuts beside it. */
  const inside = (c: PlanCell): Point => {
    const middle = (direction: SplitDirection, t: number) => {
      const [lo, hi] = spans(c, direction).along;
      const at = (k: number) => {
        const cut = cutsIn(direction)[k - 1];
        return k === 0 ? 0 : cut ? cut.from + (cut.to - cut.from) * t : 1;
      };
      return (at(lo) + at(hi)) / 2;
    };
    const down = middle('stacked', middle('sideBySide', 0.5));
    const along = middle('sideBySide', down);
    return lerp(cutPoint('sideBySide', along, 'from'), cutPoint('sideBySide', along, 'to'), down);
  };
  return {cells: cells.map(c => ({...c, inside: inside(c)})), lines};
}

/**
 * True when a planned line still shows: one of its two border lines, or a piece of one, is among these lines. A line that
 * a later merge or removal took away does not. A border with no gap (`gap` 0) is one line, on the held line itself.
 */
export function lineShows(held: HeldLine, gap: number, lines: PlannedLine[]): boolean {
  const axis = infLine(held.ends);
  const length = Math.hypot(axis.d.x, axis.d.y);
  const d = vunit(axis.d);
  // The gap is measured along the page's edge or square to the line, so a slanted line's two border lines lie in between.
  const least = (gap / 2) * Math.abs(cutAxes(held.direction).across(d)) - 2;
  return lines.some(l => {
    const off = [l.a, l.b].map(p => vcross(d, vsub(p, axis.p)));
    const at = [l.a, l.b].map(p => vdot(d, vsub(p, axis.p)));
    return !l.white && (gap === 0 || off[0] * off[1] > 0) && off.every(o => Math.abs(o) >= least && Math.abs(o) <= gap / 2 + 2) && Math.min(length, Math.max(...at)) - Math.max(0, Math.min(...at)) > MIN_PANEL_PX / 2;
  });
}

// ---- A border on the page that is held (TASK-0060) -----------------------------------------------------------------

/** An outer border moved to within this many page pixels of the page's edge goes to the edge (`changeLine`, requests.ts). */
export const EDGE_SNAP_PX = 24;
/** How far from a corner a tap beside a border still takes it at the corner: past the border that ends there. */
const TAP_CORNER_PX = 24;

/**
 * A border already on the page, held like a planned line (`HeldLine`): one stretch between two panels, with its line down
 * the middle of the gap, or an outer border alone, with a `gap` of 0. `side` is the side of `panel` it is; `across` is
 * the panel on the other side, null for an outer border. `options` hold the gap, width and colour it has now, for the
 * line that is drawn when it gets another slant.
 */
export type DrawnBorder = HeldLine & {gap: number; panel: SelectedPanel; side: Side; across: SelectedPanel | null; options: LineOptions; atEdge?: true};

/** How far inside the page edge a side at that edge is held (TASK-0116): its line and grip lie there. */
export const EDGE_HELD_INSET_PX = 8;

/**
 * True for a side that lies at the page edge with no border, as one dragged to the edge does (TASK-0116). The panel must
 * have a border across from it, or one on both sides at its ends, so a strip of the margin is no panel with such a side.
 */
function isAtEdge(walls: CellGrid, ps: FourSides, side: Side): boolean {
  const f = ps.sides[side];
  const bare = (s: Side) => !ps.sides[s].slant && !borderPixels(ps.sides[s]);
  const dim = (f.level ? walls.rows : walls.cols) * walls.cell;
  const onEdge = OUTWARD[side] < 0 ? f.cut.centre <= walls.cell : f.cut.centre >= dim - 1 - walls.cell;
  return bare(side) && onEdge && (!bare(OPPOSITE[side]) || ENDS_OF[side].every(s => !bare(s)));
}

/** The side whose width and colour a side brought back from the edge takes: the one across from it, else one at its ends. */
function styleSide(ps: FourSides, side: Side): [number, number, number] {
  const f = [OPPOSITE[side], ...ENDS_OF[side]].map(s => ps.sides[s]).find(s => s.slant || borderPixels(s)) as SideFacts;
  if (f.own) {
    return newStyleOf(f.own);
  }
  const px = Math.max(THINNEST_BORDER_PX, Math.round(f.slant?.widthPx ?? borderWidth(f)));
  return [px, penUnits(px), BORDER_PEN_COLOR];
}

/** A side at the page edge as a held border: a line just inside the edge, from the side at one end to the side at the other. */
function edgeSide(walls: CellGrid, panel: SelectedPanel, ps: FourSides, side: Side): DrawnBorder {
  const f = ps.sides[side];
  const direction: SplitDirection = f.level ? 'stacked' : 'sideBySide';
  const ax = cutAxes(direction);
  const dim = (f.level ? walls.rows : walls.cols) * walls.cell;
  const at = OUTWARD[side] < 0 ? EDGE_HELD_INSET_PX : dim - 1 - EDGE_HELD_INSET_PX;
  const [lowSide, highSide] = ENDS_OF[side];
  const beside = [sideStretch(ps, lowSide), sideStretch(ps, highSide)];
  const ends = beside.map(([p, q], i) => {
    const slanted = ax.across(q) - ax.across(p);
    const along = ax.across(p) + (Math.abs(slanted) < 1e-6 ? 0 : (slanted * (at - ax.along(p))) / (ax.along(q) - ax.along(p)));
    return ax.at(at, ps.sides[[lowSide, highSide][i]].slant || borderPixels(ps.sides[[lowSide, highSide][i]]) ? along : i === 0 ? f.lo : f.hi);
  }) as [Point, Point];
  /** Each end runs along the side there, from the edge to the side across. */
  const borders = beside.map(([p, q], i) => {
    const far = OUTWARD[side] < 0 ? q : p;
    return (OUTWARD[side] < 0 ? [ends[i], far] : [far, ends[i]]) as BorderStretch;
  }) as [BorderStretch, BorderStretch];
  const [, units, penColor] = styleSide(ps, side);
  return {direction, ends, borders, gap: 0, panel, side, across: null, options: {gaps: {sideBySide: 0, stacked: 0}, units, penColor}, atEdge: true};
}

/** The middle of a side's border from corner to corner, the lower page coordinate first; the edge of the panel for a side with no border. */
function sideStretch(ps: FourSides, side: Side): BorderStretch {
  const f = ps.sides[side];
  if (f.slant) {
    const {a, b} = f.slant;
    return (f.level ? a.x <= b.x : a.y <= b.y) ? [a, b] : [b, a];
  }
  const across = borderPixels(f) ? borderLine(f) : f.cut.centre;
  return f.level ? [{x: f.lo, y: across}, {x: f.hi, y: across}] : [{x: across, y: f.lo}, {x: across, y: f.hi}];
}

/** True when a side's border is there at a point on its middle: a wall with nothing but wall between it and the panel. */
function borderShowsAt(walls: CellGrid, panel: SelectedPanel, side: Side, p: Point): boolean {
  const {dc, dr} = STEP[side];
  for (let k = 0; k <= BORDER_MAX_CELLS + 1; k++) {
    const q = {x: p.x - dc * k * walls.cell, y: p.y - dr * k * walls.cell};
    if (cellIn(panel.region, q)) {
      return k > 0;
    }
    if (!cellIn(walls, q)) {
      return false;
    }
  }
  return false;
}

/** A side of a panel as a held border, at a place along it (`along`, its middle when left out); null when it has no border there. */
function borderOfSide(
  walls: CellGrid,
  panel: SelectedPanel,
  side: Side,
  ctx: PlanContext,
  along: number | null = null,
  known: PanelSides | null = null,
  sidesOf: SidesOf | null = null,
): DrawnBorder | null {
  const sides = sidesOf ?? ((x: SelectedPanel) => panelSides(walls, x, ctx));
  const ps = known ?? sides(panel);
  if (ps.kind === 'other') {
    return null;
  }
  const f = ps.sides[side];
  if (!f.slant && !borderPixels(f)) {
    return isAtEdge(walls, ps, side) ? edgeSide(walls, panel, ps, side) : null;
  }
  const direction: SplitDirection = f.level ? 'stacked' : 'sideBySide';
  // Along the border here is across the page's cut axes: a level border runs along x, and its place is a y.
  const ax = cutAxes(direction);
  const placeAt = (l: BorderStretch, v: number) => ax.along(onLineAt({direction, ends: l, borders: [l, l]}, v));
  const mine = sideStretch(ps, side);
  const trim = Math.min(TAP_CORNER_PX, (f.hi - f.lo) / 2);
  const at = Math.min(f.hi - trim, Math.max(f.lo + trim, along ?? (f.lo + f.hi) / 2));
  const here = placeAt(mine, at);
  if (!borderShowsAt(walls, panel, side, ax.at(here, at))) {
    return null;
  }
  const px = Math.max(THINNEST_BORDER_PX, Math.round(f.slant?.widthPx ?? borderWidth(f)));
  const [, units, penColor] = f.own ? newStyleOf(f.own) : [px, penUnits(px), BORDER_PEN_COLOR];
  const o = OUTWARD[side];
  const q = panelAcross(walls, panel, {...f, lo: at, hi: at, cut: {...f.cut, centre: here}});
  const qs = q && sides(q.panel);
  const facing = OPPOSITE[side];
  const g = qs && qs.kind !== 'other' && (qs.sides[facing].slant || borderPixels(qs.sides[facing])) ? qs : null;
  let theirs = g ? sideStretch(g, facing) : null;
  const apart = theirs ? o * (placeAt(theirs, at) - here) : 0;
  if (theirs && (apart < -walls.cell || apart > GAP_RUN_MAX_PX + 2 * BORDER_MAX_CELLS * walls.cell || (q?.shared && apart > BORDER_MAX_CELLS * walls.cell))) {
    // The panel across is not four-sided, and its border here is another one than its outermost.
    theirs = null;
  }
  const facingLine = q?.shared || !theirs ? mine : theirs;
  const middle = (v: number): Point => ax.at((placeAt(mine, v) + placeAt(facingLine, v)) / 2, v);
  /** The stretch the two borders share, and what each end of it lies on: the border of both panels, or that of the shorter side. */
  const oppositeEnds = sideStretch(ps, facing);
  const farEnds = g && theirs ? sideStretch(g, side) : null;
  const ends: Point[] = [];
  const borders: BorderStretch[] = [];
  for (const i of [0, 1] as const) {
    const a = ax.across(mine[i]);
    const b = theirs ? ax.across(theirs[i]) : a;
    const inLine = Math.abs(a - b) <= OWN_SIDE_REACH_PX || (f.slant !== null && theirs !== null);
    const v = inLine ? (a + b) / 2 : i === 0 ? Math.max(a, b) : Math.min(a, b);
    const far: BorderStretch = [oppositeEnds[i], farEnds ? farEnds[i] : mine[i]];
    const flatEnd = !inLine || far.every(p => Math.abs(ax.across(p) - v) <= SLANT_FIT_PX);
    const border = (flatEnd ? far.map(p => ax.at(ax.along(p), v)) : far) as BorderStretch;
    ends.push(middle(v));
    borders.push(ax.along(border[0]) <= ax.along(border[1]) ? border : [border[1], border[0]]);
  }
  if (ax.across(ends[1]) - ax.across(ends[0]) < walls.cell) {
    return null;
  }
  const gap = facingLine === mine ? 0 : Math.abs(placeAt(facingLine, at) - here);
  return {direction, ends: ends as [Point, Point], borders: borders as [BorderStretch, BorderStretch], gap, panel, side, across: q?.panel ?? null, options: {gaps: {sideBySide: gap, stacked: gap}, units, penColor}};
}

/** True when a space between the walls is the gap between two panels: no wider than a gap, straight across, with a panel past each of its two borders. */
export function isGapSpace(walls: CellGrid, space: SelectedPanel): boolean {
  const wall = (p: Point) => (cellOf(walls, p) ? cellIn(walls, p) : null);
  const ways: [Side, Side][] = [
    ['left', 'right'],
    ['top', 'bottom'],
  ];
  return ways.some(pair => {
    let run = 0;
    return pair.every(side => {
      const {dc, dr} = STEP[side];
      const at = (px: number): Point => ({x: space.point.x + dc * px, y: space.point.y + dr * px});
      let px = 0;
      while (wall(at(px)) === false && run <= GAP_RUN_MAX_PX) {
        px += walls.cell;
        run += walls.cell;
      }
      for (let k = 0; k <= BORDER_MAX_CELLS + 1 && wall(at(px)) === true; k++) {
        px += walls.cell;
      }
      return run <= GAP_RUN_MAX_PX + walls.cell && wall(at(px)) === false && otherPanel(walls, space, at(px)) !== null;
    });
  });
}

/** How far a page point lies from a held line, and from its gap: 0 in the gap. */
export function awayFrom(held: HeldLine & {gap: number}, p: Point): {line: number; gap: number} {
  const [a, b] = held.ends;
  const d = vsub(b, a);
  // How far along the stretch the nearest place is: past its ends it is the end itself, as the line stops there.
  const t = Math.min(1, Math.max(0, ((p.x - a.x) * d.x + (p.y - a.y) * d.y) / (d.x * d.x + d.y * d.y)));
  const line = Math.hypot(p.x - a.x - t * d.x, p.y - a.y - t * d.y);
  return {line, gap: Math.max(0, line - held.gap / 2)};
}

/**
 * The border under a tap (TASK-0060): the nearest stretch with the tap in its gap, or within `reach` page pixels of one of
 * its two borders. The same stretch comes back for a tap on either border and in the gap between them, told from the left
 * or the upper panel. Null when no border lies there, as deep inside a panel.
 */
export function borderUnder(walls: CellGrid, p: Point, reach: number, ctx: PlanContext, sidesOf: SidesOf | null = null): DrawnBorder | null {
  const sides = sidesOf ?? ((x: SelectedPanel) => panelSides(walls, x, ctx));
  const far = borderReach(walls, reach);
  const panels = panelsRound(walls, p, far);
  let best: {held: DrawnBorder; gap: number; line: number} | null = null;  for (const panel of panels) {
    const ps = sides(panel);
    if (ps.kind === 'other') {
      continue;
    }
    for (const side of SIDES) {
      const f = ps.sides[side];
      const [a, b] = sideStretch(ps, side);
      if (distanceTo(p, {a, b}) > far) {
        continue;
      }
      let held = borderOfSide(walls, panel, side, ctx, f.level ? p.x : p.y, ps, sides);
      if (held?.across && OUTWARD[side] < 0) {
        held = borderOfSide(walls, held.across, OPPOSITE[side], ctx, f.level ? p.x : p.y, null, sides) ?? held;
      }
      if (!held) {
        continue;
      }
      const away = awayFrom(held, p);
      if (away.gap <= reach && (!best || away.gap < best.gap || (away.gap === best.gap && away.line < best.line))) {
        best = {held, ...away};
      }
    }
  }
  return best?.held ?? null;
}

/**
 * True for a tap on a border that `borderUnder` cannot give, because a panel beside it has another shape than four straight
 * sides, such as the border between two L shapes (TASK-0064). Ask it only when `borderUnder` gave nothing for the tap.
 */
export function besideOtherShape(walls: CellGrid, p: Point, reach: number, ctx: PlanContext, sidesOf: SidesOf | null = null): boolean {
  const here = panelThere(walls, p);
  const inGap = here !== null && isGapSpace(walls, here);
  const steps = Array.from({length: Math.floor(reach / walls.cell) + 1}, (_x, k) => k * walls.cell);
  const byBorder = SIDES.some(side => steps.some(px => cellIn(walls, {x: p.x + STEP[side].dc * px, y: p.y + STEP[side].dr * px})));
  if (!inGap && (!byBorder || (here !== null && !cellIn(walls, p)))) {
    return false;
  }
  const sides = sidesOf ?? ((x: SelectedPanel) => panelSides(walls, x, ctx));
  return panelsRound(walls, p, borderReach(walls, reach)).some(panel => sides(panel).kind === 'other');
}

/** How far from a tap the panels beside a border can lie: past the reach of the tap, a gap and its two borders. */
const borderReach = (walls: CellGrid, reach: number) => reach + GAP_RUN_MAX_PX + 2 * BORDER_MAX_CELLS * walls.cell;

/** The first free point after each wall on the way up, down, left and right from a point, within `far` page pixels; the point itself too when it is free. */
function freePointsRound(walls: CellGrid, p: Point, far: number): Point[] {
  const out: Point[] = [];
  for (const side of SIDES) {
    const {dc, dr} = STEP[side];
    let wasWall = true;
    for (let px = 0; px <= far; px += walls.cell) {
      const q = {x: p.x + dc * px, y: p.y + dr * px};
      if (!cellOf(walls, q)) {
        break;
      }
      const wall = cellIn(walls, q);
      if (!wall && wasWall) {
        out.push(q);
      }
      wasWall = wall;
    }
  }
  return out;
}

/** The panels met on the way up, down, left and right from a point, within `far` page pixels. The gap between two panels is none. */
function panelsRound(walls: CellGrid, p: Point, far: number): SelectedPanel[] {
  const panels: SelectedPanel[] = [];
  const spaces: SelectedPanel[] = [];
  for (const q of freePointsRound(walls, p, far)) {
    if (![...panels, ...spaces].some(s => cellIn(s.region, q))) {
      const found = panelThere(walls, q);
      if (found) {
        (isGapSpace(walls, found) ? spaces : panels).push(found);
      }
    }
  }
  return panels;
}

/**
 * True when a tap needs no panel search: the panel under it and those `borderUnder` looks at round it were found before, or
 * the space there was found before to reach every edge of the page (openSpaces.ts).
 */
export function roundIsKnown(walls: CellGrid, p: Point, reach: number, known: ((q: Point) => boolean) | null = null): boolean {
  const isKnown = known ?? ((q: Point) => answerIsKnown(walls, q));
  return isKnown(p) && freePointsRound(walls, p, borderReach(walls, reach)).every(isKnown);
}

/** The border of one side of a panel, held at the middle of that side; null when the side has none (`borderUnder` finds one by a tap). */
export function borderOf(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext, sidesOf: SidesOf | null = null, along: number | null = null): DrawnBorder | null {
  return borderOfSide(walls, panel, side, ctx, along, null, sidesOf);
}

/**
 * The two panels beside a border as one, with the merge that makes them so and the page after it; or why they cannot be one.
 * `facts` are what is known of the joined panel when the page after the merge is answered from kept panels (`JoinedOn`).
 */
export type JoinedPair = {merge: LineChange; panel: SelectedPanel; walls: CellGrid; ctx: PlanContext; facts?: LineFacts | null} | {message: string};

/**
 * The page after the merge of two panels beside a border, as `joinPair` reads it: its walls, the panel at a point and that
 * panel's shape. By default the walls are painted with the merge and the panel is filled from the point (`joinedOnWalls`);
 * a plan that keeps its panels answers the same questions from them (TASK-0082).
 */
export type JoinedOn = ((merge: LineChange, after: PlanContext, held: DrawnBorder) => {
  walls: CellGrid;
  panelThere: (p: Point) => SelectedPanel | null;
  shape: (panel: SelectedPanel) => PanelToSplit;
  facts?: LineFacts | null;
}) & {
  /**
   * When given, `joinPair` asks it for the answer: it may hand back the answer of an earlier join of the same two panels on
   * the same page, or run `work`, the join itself (TASK-0085, twelfth round).
   */
  once?: (held: DrawnBorder, options: LineOptions, ctx: PlanContext, work: () => JoinedPair) => JoinedPair;
};

/** The page after the merge on painted walls: the panel is filled from the point and measured there. */
const joinedOnWalls: JoinedOn = (_merge, after) => {
  const joined = wallsWithPlan(after.walls, after.changes, after.page);
  return {walls: joined, panelThere: p => panelThere(joined, p), shape: panel => panelToSplit(joined, panel, after)};
};

/**
 * The two panels beside a border merged into one with four straight sides, so the border can be cut again at another slant
 * (TASK-0060). An outer border has no second panel, and two panels of different length make another shape: both are refused.
 */
export function joinPair(walls: CellGrid, held: DrawnBorder, options: LineOptions, ctx: PlanContext, joinedOn: JoinedOn = joinedOnWalls): JoinedPair {
  const work = () => joinPairNow(walls, held, options, ctx, joinedOn);
  return joinedOn.once ? joinedOn.once(held, options, ctx, work) : work();
}

/** `joinPair` worked out. */
function joinPairNow(walls: CellGrid, held: DrawnBorder, options: LineOptions, ctx: PlanContext, joinedOn: JoinedOn): JoinedPair {
  if (!held.across) {
    // An outer border has no second panel to join; it is slanted by itself (`planSlantBorder`).
    return {message: PAIR_NOT_FOUR_MESSAGE};
  }
  const merged = planMerge(walls, [held.panel, held.across], options, ctx);
  if ('message' in merged) {
    return merged;
  }
  const after: PlanContext = {...ctx, changes: [...ctx.changes, merged.change]};
  const on = joinedOn(merged.change, after, held);
  const panel = on.panelThere(held.panel.point);
  if (!panel || !cellIn(panel.region, held.across.point)) {
    return {message: PAIR_NOT_FOUR_MESSAGE};
  }
  const shape = on.shape(panel);
  return 'message' in shape ? {message: shape.message === NOT_RECTANGLE_MESSAGE ? PAIR_NOT_FOUR_MESSAGE : shape.message} : {merge: merged.change, panel, walls: on.walls, ctx: after, ...(on.facts ? {facts: on.facts} : {})};
}

/**
 * The border of one side of a panel drawn again as another line across the two panels beside it (TASK-0060): another slant,
 * or a slanted gap in another place. It is the merge of the two panels and then one new line across the panel they make
 * (`planPageLine`), so it does not matter who drew the old borders. The two are separate changes, in this order, since the
 * white marks of the new line must lie over what the merge drew where the old gap was. Both count as one moved border.
 */
export function planSlantBorder(
  walls: CellGrid,
  panel: SelectedPanel,
  side: Side,
  line: PageLine,
  options: LineOptions,
  ctx: PlanContext,
  joinedOn: JoinedOn = joinedOnWalls,
  page: Size | null = null,
): {changes: LineChange[]; message: string; ends?: [Point, Point]; borders?: [BorderStretch, BorderStretch]} {
  const size = page ?? {width: walls.cols * walls.cell, height: walls.rows * walls.cell};
  /** With several panels on a side they all get a slanted side (TASK-0173). Asked only where two panels alone cannot do it. */
  const several = () => {
    const run = slantRun(walls, panel, side, ctx);
    return run && planSlantRun(walls, run, side, line, options, ctx, size);
  };
  const held = borderOf(walls, panel, side, ctx);
  if (!held) {
    return several() ?? {changes: [], message: MOVE_NO_BORDER_MESSAGE};
  }
  if (!held.across) {
    // With no panel across, the side is slanted by itself (TASK-0105): no two panels are joined and cut again.
    return several() ?? planSlantOuter(walls, panel, side, line, ctx, size);
  }
  const pair = joinPair(walls, held, options, ctx, joinedOn);
  if ('message' in pair) {
    return several() ?? {changes: [], message: pair.message};
  }
  const cut = planPageLine(pair.walls, [pair.panel], line, options, pair.ctx, pair.facts ?? null);
  if (!cut.change) {
    return {changes: [], message: cut.message};
  }
  const points = [held.panel.point, (held.across as SelectedPanel).point];
  // With no gap the two border lines of the new line are one and the same.
  const lines = cut.change.lines.filter((l, i, list) => !list.slice(0, i).some(o => o.white === l.white && sameEnds(o, l)));
  return {changes: [{...pair.merge, kind: 'move', points}, {...cut.change, lines, kind: 'move', points}], message: '', ends: cut.ends, borders: cut.borders};
}


/**
 * Why the side of a panel with no panel across it cannot get another slant (TASK-0105), or '' when it can: the panel has not
 * got four straight sides, or a side at an end of this one is slanted too.
 */
export function outerSlantProblem(walls: CellGrid, panel: SelectedPanel, side: Side, ctx: PlanContext): string {
  const ps = panelSides(walls, panel, ctx);
  if (ps.kind === 'other') {
    return ps.problem === 'not-measured' ? SLANTED_NOT_OWN_MESSAGE : MOVE_NOT_FOUR_MESSAGE;
  }
  return ENDS_OF[side].some(n => ps.sides[n].slant) ? OUTER_SLANT_SIDES_MESSAGE : '';
}

/** The place across a slanted line at a place along it (the coordinate along it is `along`). */
function acrossLineAt(l: SlantedLine, level: boolean, along: number): number {
  const [a, b] = level ? [l.a.x, l.b.x] : [l.a.y, l.b.y];
  const [p, q] = level ? [l.a.y, l.b.y] : [l.a.x, l.b.x];
  return p + ((q - p) * (along - a)) / (b - a);
}

/** How far the wall cells of a border reach past its last pixel at most (`planSlantOuter`). */
const BORDER_HALO_PX = 12;

/** One side of a panel to draw again along another line (`sideSlant`). */
type SideTarget = {
  panel: SelectedPanel;
  ps: FourSides;
  side: Side;
  /** The new line's middle, as two points of it. */
  line: {a: Point; b: Point};
  /** Where the old line of this plugin that is the side stops being drawn again: the panel's corners, or the ends of a run. */
  span: [number, number];
  /** Which of the sides at its ends stay as they are. */
  keeps: (view: CoverView) => (n: Side) => boolean;
  /** Whether a panel beside this one shares a side at an end, which then does not get shorter (TASK-0060). */
  shares: (n: Side) => boolean;
  /** True for a side of a border with several panels on a side. */
  inRun?: boolean;
  /** In a run: the pixels across where the old borders of the run and their wall cells lie, at a place along them. */
  bands?: (v: number) => [number, number][];
};

/**
 * A level, upright or slanted side of a panel drawn again along another line (TASK-0105, TASK-0173):
 * - The old side goes: this plugin's line is taken away, a border of the template or of the user's drawing gets white marks.
 * - The new line is as wide as the old one and ends where its round end reaches the border at each end of it.
 * - The two sides at its ends get longer or shorter to reach it, as `moveAdjoining` does for a straight move.
 * The sides at its ends are level or upright. It answers why the line cannot lie there, or how to add the pieces of the
 * change, to ask which panel it would run into, and where the side's ends are afterwards.
 */
function sideSlant(walls: CellGrid, {ps, side, line, span, keeps, shares, inRun, bands = () => []}: SideTarget, ctx: PlanContext, page: Size) {
  const sides = ps.sides;
  const f = sides[side];
  const [loSide, hiSide] = ENDS_OF[side];
  const [lo, hi] = [sides[loSide], sides[hiSide]];
  const ext = borderExtent(f);
  if (!ext) {
    return {message: MOVE_NO_BORDER_MESSAGE, part: null};
  }
  const level = f.level;
  const o = OUTWARD[side];
  const opp = sides[OPPOSITE[side]];
  const at = (along: number, across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  const alongOf = (p: Point) => (level ? p.x : p.y);
  const acrossOf = (p: Point) => (level ? p.y : p.x);
  const run = alongOf(line.b) - alongOf(line.a);
  if (Math.abs(run) < 1) {
    return {message: moveTooNarrowLine(MIN_PANEL_PX), part: null};
  }
  /** The new line's middle across the side, at a place along it. */
  const newAt = (v: number) => acrossOf(line.a) + ((acrossOf(line.b) - acrossOf(line.a)) * (v - alongOf(line.a))) / run;
  const oldAt = (v: number) => (f.slant ? acrossLineAt(f.slant, level, v) : borderLine(f));
  const oppAt = (v: number) => (opp.slant ? acrossLineAt(opp.slant, level, v) : borderLine(opp));
  const style: [number, number, number] = f.own
    ? newStyleOf(f.own)
    : f.slant
      ? ((px: number) => [px, penUnits(px), BORDER_PEN_COLOR] as [number, number, number])(Math.max(THINNEST_BORDER_PX, Math.round(f.slant.widthPx)))
      : ((c: ReturnType<typeof continuation>) => [c.widthPx, c.units, BORDER_PEN_COLOR] as [number, number, number])(continuation(f.cut));
  const wNew = style[0];
  const wOld = f.slant ? f.slant.widthPx : borderWidth(f);
  // The sine of the angle between a line and the sides at the ends: how much wider than itself it lies on a row of one of them.
  const beside = level ? {x: 0, y: 1} : {x: 1, y: 0};
  const sineOf = (d: Point) => Math.max(0.1, Math.abs(vcross(beside, vunit(d))));
  const sinNew = sineOf(vsub(line.b, line.a));
  const sinOld = f.slant ? sineOf(vsub(f.slant.b, f.slant.a)) : 1;
  const ends = [f.lo, f.hi];
  const dim = level ? page.height : page.width;
  if (ends.some(v => newAt(v) - wNew / 2 < 0 || newAt(v) + wNew / 2 > dim - 1)) {
    return {message: MOVE_PAST_EDGE_MESSAGE, part: null};
  }
  const wOpp = opp.slant ? opp.slant.widthPx : borderWidth(opp);
  if (ends.some(v => o * (newAt(v) - oppAt(v)) - (wNew + wOpp) / 2 < MIN_PANEL_PX)) {
    return {message: moveTooNarrowLine(MIN_PANEL_PX), part: null};
  }
  const outerOld = o > 0 ? ext[1] : ext[0];
  /** The sides at the ends of the side whose border runs on past it stay as they are. */
  // In a run `keeps` says it all: every panel across the border is one of the run.
  const runsOn = (view: CoverView) => (n: Side) => !inRun && !sides[n].own && borderPixels(sides[n]) !== null && darkOnBorder(view, sides[n], [1, 2, 3].map(k => outerOld + o * k * RUN_ON_STEP_PX));
  /** The first and last pixel of a line of width `w` and sine `s` on a row of a side at an end, where it crosses at `centre`. */
  const rowPixels = (centre: number, w: number, s: number): [number, number] => [Math.round(centre - w / (2 * s)), Math.round(centre + w / (2 * s)) - 1];
  const fpx = borderPixels(f);
  const oldPixels = (v: number): [number, number] => fpx ?? rowPixels(oldAt(v), wOld, sinOld);
  const build = (view: CoverView, out: Pieces): void => {
    const [ran, kept] = [runsOn(view), keeps(view)];
    const keep = (n: Side) => ran(n) || kept(n);
    // The old side goes.
    if (f.own) {
      takeAway(out, f.own);
      const s = spanOf(f.own);
      const own = styleOf(f.own);
      // What of the line lies past the panel, or past the run, is drawn again; in a run only by the panel at that end of it.
      const atLow = Math.abs(f.lo - span[0]) <= OWN_SIDE_REACH_PX;
      const atHigh = Math.abs(f.hi - span[1]) <= OWN_SIDE_REACH_PX;
      if (s) {
        if (atLow && s.from < f.lo - OWN_SIDE_REACH_PX) {
          out.blacks.push(blackLine(at(s.from, s.across), at(endOnSide(f.lo, f.lo, lo, own[0], 1), s.across), ...own));
        }
        if (atHigh && s.to > f.hi + OWN_SIDE_REACH_PX) {
          out.blacks.push(blackLine(at(endOnSide(f.hi, f.hi, hi, own[0], -1), s.across), at(s.to, s.across), ...own));
        }
      } else if (span[0] < f.lo - OWN_SIDE_REACH_PX || span[1] > f.hi + OWN_SIDE_REACH_PX) {
        // A slanted line of a run that goes on past the run: the rest stays on its slant.
        const [p, q] = alongOf(f.own.a) <= alongOf(f.own.b) ? [f.own.a, f.own.b] : [f.own.b, f.own.a];
        const on = (v: number) => at(v, acrossLineAt(f.own as OwnLine, level, v));
        if (atLow && alongOf(p) < f.lo - OWN_SIDE_REACH_PX) {
          out.blacks.push(blackLine(p, on(endOnSide(f.lo, f.lo, lo, own[0], 1)), ...own));
        }
        if (atHigh && alongOf(q) > f.hi + OWN_SIDE_REACH_PX) {
          out.blacks.push(blackLine(on(endOnSide(f.hi, f.hi, hi, own[0], -1)), q, ...own));
        }
      }
    } else if (f.slant && ps.kind === 'quad') {
      out.marks.push(...coverQuadSide(ps.quad, side, keep, ctx.page, view));
    } else {
      const walked = [lo, hi].map((a, i) => {
        const dir: -1 | 1 = i === 0 ? -1 : 1;
        const px = borderPixels(a);
        return walkBorder(view, level, f.cut, px ? (dir < 0 ? px[1] : px[0]) : Math.round(dir < 0 ? f.lo : f.hi), dir);
      }) as [CoverEnd, CoverEnd];
      out.marks.push(...coverStretch(level, f.cut, walked));
    }
    // The new line, from end to end.
    const endAlong = (a: SideFacts, corner: number, dir: -1 | 1) => {
      const px = borderPixels(a);
      return f.own ? endOnSide(corner, corner, a, wNew, dir) : px ? endAtPixel(px[dir < 0 ? 0 : 1], wNew, dir) : Math.round(corner);
    };
    const [from, to] = [endAlong(lo, f.lo, -1), endAlong(hi, f.hi, 1)];
    out.blacks.push(blackLine(at(from, newAt(from)), at(to, newAt(to)), ...style));
    // The sides at its ends get longer or shorter.
    ENDS_OF[side].forEach((n, i) => {
      const a = sides[n];
      const v = ends[i];
      const d = newAt(v) - oldAt(v);
      const grows = d * o > 0;
      if (Math.abs(d) < 0.5 || keep(n) || (!grows && shares(n))) {
        return;
      }
      const aAt = (along: number, across: number): Point => (a.level ? {x: along, y: across} : {x: across, y: along});
      /** Where a line of width w ends so that its round end reaches the outer edge of the new line. */
      const reach = (w: number) => newAt(v) + (o * (wNew - w)) / 2 / sinNew;
      if (a.own) {
        const s = spanOf(a.own);
        if (!s || o * ((o > 0 ? s.to : s.from) - (o > 0 ? a.hi : a.lo)) > OWN_SIDE_REACH_PX + borderWidth(f)) {
          return;
        }
        takeAway(out, a.own);
        const own = newStyleOf(a.own);
        const [start, end] = o < 0 ? [reach(own[0]), endOnSide(s.to, a.hi, opp, own[0], 1)] : [endOnSide(s.from, a.lo, opp, own[0], -1), reach(own[0])];
        if (end - start >= 1) {
          out.blacks.push(blackLine(aAt(start, s.across), aAt(end, s.across), ...own));
        }
        return;
      }
      if (!a.cut.found || a.cut.thickness <= 0) {
        return;
      }
      const [first, last] = oldPixels(v);
      const [outer, inner] = o > 0 ? [last, first] : [first, last];
      if (grows) {
        const c = continuation(a.cut);
        out.blacks.push(blackLine(aAt(inner, c.at), aAt(Math.round(reach(c.widthPx)), c.at), c.widthPx, c.units));
      } else {
        const [nFirst, nLast] = rowPixels(newAt(v), wNew, sinNew);
        // In a run the mark goes on to the middle of the new line: a slanted line does not reach the outer columns of an
        // upright side at its own first row, and a pixel of the old side stayed there. The new line is drawn after the mark.
        const stop = inRun ? Math.round(newAt(v)) : o > 0 ? nLast : nFirst;
        const marked: [CoverEnd, CoverEnd] = o > 0 ? [{stop}, endBeyond(view, a.level, a.cut, outer, 1)] : [endBeyond(view, a.level, a.cut, outer, -1), {stop}];
        out.marks.push(...coverStretch(a.level, a.cut, marked));
      }
    });
  };
  /** A side that goes out must not run into a wall: what lies between its old border and its new one, between the sides at its ends. */
  const runsInto = (after: CellGrid): boolean => {
    const pl = borderPixels(lo);
    const ph = borderPixels(hi);
    // In a run the sides at the ends stop beside the new border, and their wall cells reach a cell in from their measured edge.
    const inset = inRun ? 2 * walls.cell : 0;
    const [fromAlong, toAlong] = [(pl ? pl[1] + 1 : Math.round(f.lo)) + inset, (ph ? ph[0] - 1 : Math.round(f.hi)) - inset];
    for (let v = fromAlong; v <= toAlong; v += walls.cell) {
      const [oFirst, oLast] = oldPixels(v);
      const oldOuter = o > 0 ? oLast : oFirst;
      const [nFirst, nLast] = rowPixels(newAt(v), wNew, sinNew);
      const newOuter = o > 0 ? nLast : nFirst;
      if (o * (newOuter - oldOuter) > 0) {
        // The walls of an old border reach a little past its pixels (a pen stroke makes wall cells round it): they are not another panel.
        let edge = oldOuter;
        while (o * (edge - oldOuter) < BORDER_HALO_PX && cellIn(after, level ? {x: v + walls.cell, y: edge + o} : {x: edge + o, y: v + walls.cell})) {
          edge += o;
        }
        const across: [number, number] = o > 0 ? [edge + 1, newOuter + WHITE_MARK_PAD_PX] : [newOuter - WHITE_MARK_PAD_PX, edge - 1];
        const along: [number, number] = [v, Math.min(v + 2 * walls.cell - 1, toAlong)];
        if (without(across, bands(v)).some(part => wallInside(after, level, along, part))) {
          return true;
        }
      }
    }
    return false;
  };
  // The held line the side is afterwards: its two ends on the middle lines of the sides at its ends, which it slides along.
  const heldEnds: [Point, Point] = [at(f.lo, newAt(f.lo)), at(f.hi, newAt(f.hi))];
  return {message: '', part: {level, build, runsInto, heldEnds}};
}

/**
 * A side with no panel across it drawn again as a line at another slant, or a slanted one drawn again at another place
 * (TASK-0105): one change, as `planMoveBorder` makes one for a straight side (`sideSlant`). A side that runs on past the
 * panel, or that a panel beside this one shares when it gets shorter, stays. It refuses, with a sentence and no change, a
 * line that leaves the page, runs into another panel or leaves the panel narrower than MIN_PANEL_PX, and a side with a
 * slanted side at one of its ends.
 */
function planSlantOuter(
  walls: CellGrid,
  panel: SelectedPanel,
  side: Side,
  line: PageLine,
  ctx: PlanContext,
  page: Size,
): {changes: LineChange[]; message: string; ends?: [Point, Point]; borders?: [BorderStretch, BorderStretch]} {
  const none = (message: string) => ({changes: [], message});
  const ps = panelSides(walls, panel, ctx);
  if (ps.kind === 'other') {
    return none(MOVE_NOT_FOUR_MESSAGE);
  }
  if (ENDS_OF[side].some(n => ps.sides[n].slant)) {
    return none(OUTER_SLANT_SIDES_MESSAGE);
  }
  const f = ps.sides[side];
  const one = sideSlant(walls, {panel, ps, side, line, span: [f.lo, f.hi], keeps: () => () => false, shares: n => neighbourOver(walls, panel, ps, n, side) !== null}, ctx, page);
  const {part} = one;
  if (!part) {
    return none(one.message);
  }
  const build = (view: CoverView): Pieces => {
    const out: Pieces = {removes: [], marks: [], blacks: []};
    part.build(view, out);
    return out;
  };
  // The white marks end where the page stays once this plugin's lines that go are gone.
  const first = build(coverView(walls, ctx, []));
  // With no line to take away the second look at the page is the first one again (TASK-0107).
  const out = first.removes.length > 0 ? build(withCrossers(coverView(walls, ctx, first.removes), first.blacks, part.level)) : first;
  if (part.runsInto(wallsWithPlan(ctx.walls, [...ctx.changes, removal(out.removes)], ctx.page))) {
    return none(MOVE_INTO_PANEL_MESSAGE);
  }
  const {heldEnds} = part;
  const direction: SplitDirection = part.level ? 'stacked' : 'sideBySide';
  const ax = cutAxes(direction);
  const far = sideStretch(ps, OPPOSITE[side]);
  const borders = [0, 1].map(i => {
    const border: BorderStretch = [far[i], heldEnds[i]];
    return ax.along(border[0]) <= ax.along(border[1]) ? border : [border[1], border[0]];
  }) as [BorderStretch, BorderStretch];
  const change: LineChange = {kind: 'move', points: [panel.point], lines: [...out.marks, ...out.blacks], ...(out.removes.length > 0 ? {removes: out.removes} : {})};
  return {changes: [change], message: '', ends: heldEnds, borders};
}

/**
 * Which sides at the ends of a panel's side run on across the gap into a panel of the other side as one line, and so stay
 * when the border between them slants: the same line of this plugin on both, or one border of the template or of the user's
 * drawing at the same place, dark all across the gap.
 */
function runsAcross(view: CoverView, {ps}: RunPanel, fs: Side, others: RunPanel[]): (n: Side) => boolean {
  const facing = OPPOSITE[fs];
  return n => {
    const p = ps.sides[n];
    const q = others.find(x => Math.abs(borderLine(x.ps.sides[n]) - borderLine(p)) <= OWN_SIDE_REACH_PX);
    const g = q?.ps.sides[n];
    if (!q || !g) {
      return false;
    }
    if (p.own || g.own) {
      return !!p.own && !!g.own && sameOwnLine(p.own, g.own);
    }
    if (!borderPixels(p) || !borderPixels(g) || Math.abs(p.cut.centre - g.cut.centre) > 2) {
      return false;
    }
    const along = borderLine(p);
    const [mine, theirs] = [ps.sides[fs], q.ps.sides[facing]];
    const o = OUTWARD[fs];
    const from = facingAt(mine, along) + (o * borderWidth(p)) / 2;
    const to = facingAt(theirs, along) - (o * borderWidth(p)) / 2;
    return o * (to - from) < 2 || darkOnBorder(view, p, [0.25, 0.5, 0.75].map(k => from + (to - from) * k));
  };
}

/**
 * A border with several panels on a side drawn again along `line`, the middle of its gap (TASK-0173): at another slant, in
 * another place, straight again, or with another gap. Every panel on both sides gets its side half a gap from the line
 * (`sideSlant`), and each side that ends at the border ends where the line is there. It is one change, as a move of such a
 * border is (`planMoveRun`). It refuses, with a sentence and no change, what a slant of one panel's side refuses, and a
 * panel with another slanted side at an end of the border.
 */
function planSlantRun(
  walls: CellGrid,
  run: BorderRun,
  side: Side,
  line: PageLine,
  options: LineOptions,
  ctx: PlanContext,
  page: Size,
): {changes: LineChange[]; message: string; ends?: [Point, Point]; borders?: [BorderStretch, BorderStretch]} {
  const none = (message: string) => ({changes: [], message});
  if (slantedBeside(run, side)) {
    return none(OUTER_SLANT_SIDES_MESSAGE);
  }
  const {direction} = line;
  const gap = options.gaps[direction];
  const axis = pageLineAxis(line, gap);
  const ax = cutAxes(direction);
  const level = run.near[0].ps.sides[side].level;
  const at = (along: number, across: number): Point => (level ? {x: along, y: across} : {x: across, y: along});
  const far = OPPOSITE[side];
  /** The line half a gap from the middle one, out of a panel of the side across (`k` 1) or of this side (-1). */
  const shifted = (k: -1 | 1) => {
    const a = vadd(axis.p, ax.at((k * OUTWARD[side] * gap) / 2, 0));
    return {a, b: vadd(a, vmul(axis.d, 100))};
  };
  const all = [...run.near.map(x => ({...x, fs: side, others: run.far, line: shifted(-1)})), ...run.far.map(x => ({...x, fs: far, others: run.near, line: shifted(1)}))];
  // The walls of a border reach a little past its pixels, also past the end of a side that stops at it. On both sides of the
  // old gap every border is one of the run's, so no other panel's wall is that near to one of them.
  const bands = (v: number) =>
    all.map(({ps, fs}): [number, number] => {
      const f = ps.sides[fs];
      const centre = f.slant ? acrossLineAt(f.slant, level, v) : borderLine(f);
      const half = (f.slant ? f.slant.widthPx : borderWidth(f)) / 2 + 2 * walls.cell;
      return [Math.floor(centre - half), Math.ceil(centre + half)];
    });
  const own = (q: SelectedPanel | null) => q !== null && all.some(x => cellIn(x.panel.region, q.point) || cellIn(q.region, x.panel.point));
  const parts: {level: boolean; build: (view: CoverView, out: Pieces) => void; runsInto: (after: CellGrid) => boolean; heldEnds: [Point, Point]}[] = [];
  for (const {panel, ps, fs, others, line: along} of all) {
    const one = sideSlant(
      walls,
      {
        panel,
        ps,
        side: fs,
        line: along,
        span: [run.lo, run.hi],
        inRun: true,
        bands,
        // Asked of the page as it is, not of the view with the new lines on, which run across the gap too.
        keeps: () => {
          const across = runsAcross(coverView(walls, ctx, []), {panel, ps}, fs, others);
          const known = new Map<Side, boolean>();
          return n => known.get(n) ?? known.set(n, across(n)).get(n)!;
        },
        shares: n => {
          const q = neighbourOver(walls, panel, ps, n, fs);
          return q !== null && !own(q);
        },
      },
      ctx,
      page,
    );
    if (!one.part) {
      return none(one.message);
    }
    parts.push(one.part);
  }
  const build = (view: CoverView): Pieces => {
    const out: Pieces = {removes: [], marks: [], blacks: []};
    parts.forEach(part => part.build(view, out));
    return {removes: out.removes, marks: once(out.marks), blacks: once(out.blacks)};
  };
  const first = build(coverView(walls, ctx, []));
  const out = first.removes.length > 0 ? build(withCrossers(coverView(walls, ctx, first.removes), first.blacks, level)) : first;
  // The borders of the other panels of the run go too, so what a side runs into is asked with their white marks on.
  const after = wallsWithPlan(ctx.walls, [...ctx.changes, {kind: 'move', points: [], lines: out.marks, removes: out.removes}], ctx.page);
  if (parts.some(part => part.runsInto(after))) {
    return none(MOVE_INTO_PANEL_MESSAGE);
  }
  /** The middle line's place across at a place along it. */
  const middle = (v: number) => ax.along(axis.p) + (ax.along(axis.d) * (v - ax.across(axis.p))) / ax.across(axis.d);
  // The line's ends, and the borders at the ends of the run that they slide along.
  const [outerMine, outerTheirs] = [run.near[0].ps.sides[far].cut.centre, run.far[0].ps.sides[side].cut.centre].sort((a, b) => a - b);
  const ends: [Point, Point] = [at(run.lo, middle(run.lo)), at(run.hi, middle(run.hi))];
  const borders = [run.lo, run.hi].map((v): BorderStretch => [at(v, outerMine), at(v, outerTheirs)]) as [BorderStretch, BorderStretch];
  const points = [run.near[0], run.far[0], ...run.near.slice(1), ...run.far.slice(1)].map(x => x.panel.point);
  const change: LineChange = {kind: 'move', points, lines: [...out.marks, ...out.blacks], ...(out.removes.length > 0 ? {removes: out.removes} : {})};
  return {changes: [change], message: '', ends, borders};
}

// ---- Merge ----------------------------------------------------------------------------------------------------------

/** Two selected panels are neighbours when they face each other across at most this many pixels of borders and gap. */
export const MERGE_REACH_PX = 160;
/** Two neighbours face each other along at least this many cells. */
export const MIN_STRETCH_CELLS = 3;
/** Two ends of white marks this close together, in pixels, meet at one corner. */
export const CORNER_TOLERANCE_PX = 16;

/**
 * Two neighbours and the stretch along which they face each other. `upright`: the facing borders are upright (the panels
 * sit side by side), else level (one above the other). `first` is the left or upper panel, by its index in the selection.
 * `from` and `to` are the stretch's first and last line of cells along the borders. `firstEdge` and `secondEdge` are the
 * panels' cells beside the gap on the first line, and `middle` holds those on the middle line: a bit of an old border that
 * a moved one left on the walls in a corner puts them elsewhere (TASK-0060).
 */
type StretchEdges = {firstEdge: number; secondEdge: number};
type Stretch = {upright: boolean; first: number; second: number; from: number; to: number; middle: StretchEdges} & StretchEdges;

/**
 * The stretches along which selected panels face each other. Every line of cells across the panels is walked; where a cell
 * of one panel is followed by a cell of another within MERGE_REACH_PX, and the cells between hold at most two borders (so
 * no third panel lies between), the two face each other on that line. Lines in a row make one stretch.
 */
function stretches(walls: CellGrid, panels: SelectedPanel[]): Stretch[] {
  const {cols, rows, cell} = walls;
  const label = new Int16Array(cols * rows);
  // Only the box of the panels' cells is walked: a line of cells outside it meets no panel, so it holds no stretch.
  let [c0, c1, r0, r1] = [cols, -1, rows, -1];
  panels.forEach((p, i) => {
    const rr = runsOf(p.region);
    for (let r = 0; r < rows; r++) {
      eachRun(rr, r, 0, cols - 1, (a, b) => {
        label.fill(i + 1, r * cols + a, r * cols + b + 1);
        [c0, c1, r0, r1] = [Math.min(c0, a), Math.max(c1, b), Math.min(r0, r), Math.max(r1, r)];
      });
    }
  });
  const reach = Math.ceil(MERGE_REACH_PX / cell);
  const out: Stretch[] = [];
  const segments = labelSegments(label, cols, panels, {c0, c1, r0, r1});
  for (const upright of [true, false]) {
    const [lineFrom, lineTo] = upright ? [r0, r1] : [c0, c1];
    const at = (line: number, pos: number) => (upright ? line * cols + pos : pos * cols + line);
    const open = new Map<string, Stretch & {edges: StretchEdges[]}>();
    for (let line = Math.max(0, lineFrom); line <= lineTo + 1; line++) {
      const hits = new Map<string, StretchEdges>();
      if (line <= lineTo) {
        let last = 0;
        let lastPos = -1;
        // The labelled cells of the line come in pieces of one label; only the first cell of a piece can follow a cell of
        // another panel, so the walk takes each piece at once and visits no cell inside it.
        const pieces = upright ? segments.rows[line - r0] : segments.cols[line - c0];
        for (let q = 0; q < pieces.length; q += 3) {
          const [pos, end, l] = [pieces[q], pieces[q + 1], pieces[q + 2]];
          if (last !== 0 && l !== last && pos - lastPos - 1 <= reach) {
            let runs = 0;
            for (let k = lastPos + 1; k < pos; k++) {
              if (walls.cells[at(line, k)] === 1 && (k === lastPos + 1 || walls.cells[at(line, k - 1)] === 0)) {
                runs++;
              }
            }
            if (runs >= 1 && runs <= 2) {
              hits.set(last - 1 + '|' + (l - 1), {firstEdge: lastPos, secondEdge: pos});
            }
          }
          last = l;
          lastPos = end;
        }
      }
      for (const [key, s] of open) {
        if (!hits.has(key)) {
          if (s.to - s.from + 1 >= MIN_STRETCH_CELLS) {
            const {edges, ...stretch} = s;
            out.push({...stretch, middle: edges[Math.round((s.from + s.to) / 2) - s.from]});
          }
          open.delete(key);
        }
      }
      for (const [key, h] of hits) {
        const s = open.get(key);
        if (s) {
          s.to = line;
          s.edges.push(h);
        } else {
          const [first, second] = key.split('|').map(Number);
          open.set(key, {upright, first, second, from: line, to: line, ...h, middle: h, edges: [h]});
        }
      }
    }
  }
  return out;
}

/**
 * The labelled cells of each row and each column of the box, as pieces of one label in order: first cell, last cell and
 * label, three numbers per piece (for `stretches`). A row's labels change only where a run of some panel starts or ends,
 * so a row is read at those cells alone; a column's labels change only where the row above differs, which is found the
 * same way, so a panel costs its outline, not its area.
 */
function labelSegments(label: Int16Array, cols: number, panels: SelectedPanel[], box: RegionBox): {rows: number[][]; cols: number[][]} {
  const {c0, c1, r0, r1} = box;
  const runs = panels.map(p => runsOf(p.region));
  /** The columns where row r's labels may change: where a run of some panel starts or ends, sorted, with no repeats. */
  const breaks = (r: number): number[] => {
    if (r < r0 || r > r1) {
      return [];
    }
    const at: number[] = [];
    runs.forEach(rr => eachRun(rr, r, c0, c1, (a, b) => at.push(a, b + 1)));
    return [...new Set(at)].sort((a, b) => a - b);
  };
  const rowOut: number[][] = [];
  const colOut: number[][] = [];
  for (let c = c0; c <= c1; c++) {
    colOut.push([]);
  }
  // Where each column's piece starts: the row and the label; closed one row before the next start.
  const colStarts: number[][] = colOut.map(() => []);
  let above: number[] = [];
  for (let r = r0; r <= r1 + 1; r++) {
    const here = breaks(r);
    const pieces: number[] = [];
    for (let k = 0; k + 1 < here.length; k++) {
      const l = label[r * cols + here[k]];
      if (l !== 0) {
        pieces.push(here[k], here[k + 1] - 1, l);
      }
    }
    if (r <= r1) {
      rowOut.push(pieces);
    }
    // The columns whose label differs from the row above start a new piece on this row.
    const both = [...new Set([c0, ...above, ...here, c1 + 1])].filter(c => c >= c0 && c <= c1 + 1).sort((a, b) => a - b);
    for (let k = 0; k + 1 < both.length; k++) {
      const l = r <= r1 ? label[r * cols + both[k]] : 0;
      const u = r > r0 ? label[(r - 1) * cols + both[k]] : 0;
      if (l !== u) {
        for (let c = both[k]; c < both[k + 1]; c++) {
          colStarts[c - c0].push(r, l);
        }
      }
    }
    above = here;
  }
  colStarts.forEach((starts, i) => {
    for (let k = 0; k < starts.length; k += 2) {
      if (starts[k + 1] !== 0) {
        colOut[i].push(starts[k], (k + 2 < starts.length ? starts[k + 2] : r1 + 1) - 1, starts[k + 1]);
      }
    }
  });
  return {rows: rowOut, cols: colOut};
}

/** True when every selected panel is linked to every other through panels that face each other. */
export function connectedPanels(count: number, links: {first: number; second: number}[]): boolean {
  const reached = new Set<number>([0]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const s of links) {
      if (reached.has(s.first) !== reached.has(s.second)) {
        reached.add(s.first);
        reached.add(s.second);
        grew = true;
      }
    }
  }
  return reached.size === count;
}

/** For each set of walls, whether Merge can work on panels, by the panels' cells in order (TASK-0076). */
const keptMerges = new WeakMap<CellGrid, Map<string, boolean>>();
/** A number for each grid of panel cells, so a list of panels can be named in a key. */
const regionNumbers = new WeakMap<CellGrid, number>();
let lastRegionNumber = 0;
function regionNumber(region: CellGrid): number {
  let n = regionNumbers.get(region);
  if (n === undefined) {
    n = ++lastRegionNumber;
    regionNumbers.set(region, n);
  }
  return n;
}

/**
 * True when Merge can work on these panels: two or more, each facing another across one gap. The answer depends only on the
 * walls and the panels' cells, so it is kept for the walls object and the very grids of cells: the same selection on the
 * same walls, as after Undo or in the next render, is answered at once.
 */
export function canMerge(walls: CellGrid, panels: SelectedPanel[]): boolean {
  if (panels.length < 2 || panels.some(p => p.emptyPage)) {
    return false;
  }
  let answers = keptMerges.get(walls);
  if (!answers) {
    answers = new Map();
    keptMerges.set(walls, answers);
  }
  const key = panels.map(p => regionNumber(p.region)).join(',');
  let answer = answers.get(key);
  if (answer === undefined) {
    answer = connectedPanels(panels.length, stretches(walls, panels));
    answers.set(key, answer);
  }
  return answer;
}

/** A white mark over one facing border, before its ends are settled. */
type MarkPlan = {panel: number; upright: boolean; across: BorderCut; ends: [StretchEnd, StretchEnd]; open: [boolean, boolean]};
/**
 * A black line closing the gap at one end of a stretch. `outer` holds the outer edges of the two facing borders, the first
 * pixel of the first border and the last pixel of the second: where a facing border keeps a white mark, the line reaches
 * that edge, so it lies over the whole corner the mark's round end clears (TASK-0021).
 */
type CloserPlan = {upright: boolean; at: number; from: number; to: number; end: 0 | 1; drop: boolean; units: number; widthPx: number; outer: [number, number]};
/**
 * The border across one end of a stretch, and the line that closes the gap there: `at` across it, `units` and `widthPx`
 * its width. On a template border measured to the pixel the line is that border's continuation (`continuation`);
 * otherwise it lies on the border's middle and is as wide as the Border width row.
 */
type StretchEnd = BorderCut & {at: number; units: number; widthPx: number; exact: boolean};
type LinkWork = {
  link: {first: number; second: number; upright: boolean; from: number; to: number; middle: {firstEdge: number; secondEdge: number}};
  own: OwnLine[];
  ends: [StretchEnd, StretchEnd];
  closing: (CloserPlan | null)[];
  marks: (MarkPlan & {owned: boolean; probe: Point; side: Side; closers: (CloserPlan | null)[]; first: boolean})[];
};

/**
 * The places where a third panel meets two merged panels that lie side by side (a T): `between` is the stretch of the two,
 * `before` and `after` the stretches of the third with each, in the order along the gap, and `end` the end of `between`
 * that lies there. With four panels round a crossing no stretch shares a third panel, and the closing lines there face each
 * other and are left out.
 */
function meetingPanels(links: LinkWork[]): {between: LinkWork; before: LinkWork; after: LinkWork; end: 0 | 1}[] {
  const out: {between: LinkWork; before: LinkWork; after: LinkWork; end: 0 | 1}[] = [];
  for (const before of links) {
    for (const after of links) {
      const [p, q] = [before.link, after.link];
      const sameGap = p.upright === q.upright && p.to < q.from && Math.abs(p.middle.firstEdge - q.middle.firstEdge) <= 2 && Math.abs(p.middle.secondEdge - q.middle.secondEdge) <= 2;
      if (!sameGap) {
        continue;
      }
      const side: ('first' | 'second') | null = p.second === q.second ? 'first' : p.first === q.first ? 'second' : null;
      if (side === null) {
        continue;
      }
      for (const between of links) {
        const l = between.link;
        const [a, b] = [p[side], q[side]];
        if (l.upright === p.upright || !((l.first === a && l.second === b) || (l.first === b && l.second === a))) {
          continue;
        }
        // The two meet this gap at their far edge when they lie before it, else at their near edge.
        const end: 0 | 1 = side === 'first' ? 1 : 0;
        out.push({between, before, after, end});
      }
    }
  }
  return out.sort((x, y) => x.before.link.from - y.before.link.from);
}
/**
 * A level or upright black line of a merge, before lines in a row are joined: new, or one of this plugin's on the page or
 * in the plan (`old`). `rest` marks the part of a line taken away that is drawn again.
 */
type Piece = Span & {units: number; penColor: number; old: OwnLine | null; rest?: boolean};

/** True when two lines of this plugin are the same line: the same element of the page, or a planned line with the same ends. */
function sameOwn(p: OwnLine, q: OwnLine): boolean {
  if (p.kind === 'page' || q.kind === 'page') {
    return p.kind === 'page' && q.kind === 'page' && p.ref === q.ref;
  }
  return sameEnds(p, q);
}

/** The line as a page line from `from` to `to` along it. */
function pieceLine(p: Piece): PlannedLine {
  const w = p.units / PEN_UNITS_PER_PX;
  return p.level
    ? blackLine({x: p.from, y: p.across}, {x: p.to, y: p.across}, w, p.units, p.penColor)
    : blackLine({x: p.across, y: p.from}, {x: p.across, y: p.to}, w, p.units, p.penColor);
}

/**
 * Lines in a row joined into one: level or upright lines that lie on one line, give or take OWN_SIDE_REACH_PX across, and
 * that touch or overlap along it. Each group with a new line in it becomes one new black line; the lines of this plugin in
 * that group are taken away. It lies where the longest old line of the group lay, and is as wide as the widest old line,
 * or as the Border width row when the group has no old line. It has the colour of the longest old line, or of the longest
 * part drawn again of a line taken away, or else the Border colour row's (`penColor`). A group of old lines alone is left
 * as it is. A group with a new piece in it (a closing line) is a new border, at least 4 px wide (`newBorderWidth`); a
 * group of parts drawn again alone keeps its width (TASK-0045). Its round ends reach as far as those of the lines it takes
 * in, and at a corner with another line of the merge to that line's outer pixel (`endAtPixel`).
 */
function joinPieces(pieces: Piece[], units: number, penColor: number): {lines: PlannedLine[]; removes: OwnLine[]} {
  const parent = pieces.map((_p, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const p = pieces[i];
      const q = pieces[j];
      const inRow = p.level === q.level && Math.abs(p.across - q.across) <= OWN_SIDE_REACH_PX / 2;
      if (inRow && p.from <= q.to + OWN_SIDE_REACH_PX / 2 && q.from <= p.to + OWN_SIDE_REACH_PX / 2) {
        parent[root(i)] = root(j);
      }
    }
  }
  const groups = new Map<number, Piece[]>();
  pieces.forEach((p, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), p]));
  const joined: {piece: Piece; closes: [boolean, boolean]}[] = [];
  const removes: OwnLine[] = [];
  for (const group of groups.values()) {
    if (group.every(p => p.old)) {
      continue;
    }
    const olds = group.filter(p => p.old);
    const byLength = (x: Piece, y: Piece) => y.to - y.from - (x.to - x.from);
    const longest = [...olds].sort(byLength)[0];
    const colourFrom = longest ?? [...group.filter(p => p.rest)].sort(byLength)[0];
    const widths = group.filter(p => p.old || p.units !== units).map(p => p.units);
    const width = widths.length > 0 ? Math.max(...widths) : units;
    const fresh = group.some(p => !p.old && !p.rest);
    const newUnits = fresh ? newBorderWidth(width / PEN_UNITS_PER_PX, width)[1] : width;
    const reachOf = (p: Piece, end: number, dir: -1 | 1) => (p.old || p.rest ? endOnLine(end, p.units / PEN_UNITS_PER_PX, newUnits / PEN_UNITS_PER_PX, dir) : end);
    const from = Math.min(...group.map(p => reachOf(p, p.from, -1)));
    const to = Math.max(...group.map(p => reachOf(p, p.to, 1)));
    joined.push({
      piece: {
        level: group[0].level,
        across: longest ? longest.across : group[0].across,
        from,
        to,
        units: newUnits,
        penColor: colourFrom ? colourFrom.penColor : penColor,
        old: null,
      },
      // The ends that a closing line gives, not a line of this plugin.
      closes: [!group.some(p => (p.old || p.rest) && reachOf(p, p.from, -1) === from), !group.some(p => (p.old || p.rest) && reachOf(p, p.to, 1) === to)],
    });
    for (const p of olds) {
      if (!removes.some(r => sameOwn(r, p.old as OwnLine))) {
        removes.push(p.old as OwnLine);
      }
    }
  }
  /** At the inner corner of an L two closing lines end on each other: each at the other's outer pixel when their widths differ. */
  const atCorner = (p: Piece, end: number, dir: -1 | 1): number => {
    const met = joined.find(({piece: q}) => q.level !== p.level && Math.abs(q.across - end) <= 1 && q.from <= p.across + OWN_SIDE_REACH_PX && q.to >= p.across - OWN_SIDE_REACH_PX);
    return met ? endOnLine(met.piece.across, met.piece.units / PEN_UNITS_PER_PX, p.units / PEN_UNITS_PER_PX, dir) : end;
  };
  const lines = joined.map(({piece, closes}) => pieceLine({...piece, from: closes[0] ? atCorner(piece, piece.from, -1) : piece.from, to: closes[1] ? atCorner(piece, piece.to, 1) : piece.to}));
  return {lines, removes};
}

/** The side across from each side. */
const OPPOSITE: Record<Side, Side> = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'};
/** A slanted side's border between the panel's corners; one of this plugin's lines may run on past them. */
function quadLine(quad: QuadFrame, side: Side): SlantedLine {
  const s = quad.sides[side];
  return s.own ?? {a: s.a, b: s.b, widthPx: s.thickness};
}

/** Two slanted lines count as running the same way when the sine of the angle between them is below this. */
const PARALLEL_SINE = 0.1;
/** Two slanted lines are in a row when each one's ends lie within this many pixels, plus half their widths, of the other's line. */
const IN_ROW_PX = 3;

/**
 * Two selected panels across a slanted gap: `side` of the first panel and the side across from it of the second are
 * slanted borders that run the same way, lie within MERGE_REACH_PX of each other and face each other along
 * at least MIN_STRETCH_CELLS cells. They are the two lines of one slanted cut, or one border that both panels share.
 */
type SlantedPair = {first: number; second: number; side: Side};

function slantedPairs(quads: (QuadFrame | null)[], cell: number): SlantedPair[] {
  const out: SlantedPair[] = [];
  quads.forEach((a, i) => {
    quads.forEach((b, j) => {
      if (!a || !b || j <= i) {
        return;
      }
      for (const side of SIDES) {
        const la = a.sides[side].line && quadLine(a, side);
        const lb = b.sides[OPPOSITE[side]].line && quadLine(b, OPPOSITE[side]);
        if (!la || !lb) {
          continue;
        }
        const da = vunit(vsub(la.b, la.a));
        const db = vunit(vsub(lb.b, lb.a));
        if (Math.abs(vcross(da, db)) > PARALLEL_SINE) {
          continue;
        }
        const mid = lerp(lb.a, lb.b, 0.5);
        if (distanceTo(mid, la) > MERGE_REACH_PX) {
          continue;
        }
        const at = (p: Point) => vdot(vsub(p, la.a), da);
        const lo = Math.max(Math.min(at(la.a), at(la.b)), Math.min(at(lb.a), at(lb.b)));
        const hi = Math.min(Math.max(at(la.a), at(la.b)), Math.max(at(lb.a), at(lb.b)));
        if (hi - lo >= MIN_STRETCH_CELLS * cell) {
          out.push({first: i, second: j, side});
        }
      }
    });
  });
  return out;
}

/** One black line that joins two slanted borders in a row (`slantedJoin`), and the lines of this plugin whose place it takes. */
type SlantedJoin = {line: PlannedLine; removes: OwnLine[]; sides: [QuadSide, QuadSide]};
/** How far the line that joins two slanted borders that stay runs onto each of them past the gap. */
const JOIN_OVERLAP_PX = 24;

/**
 * Two sides, one of each of two panels being merged, that are slanted borders in a row (on one line, give or take IN_ROW_PX
 * and half their widths). Two lines of this plugin become one black line from the far end of one to the far end of the
 * other, as wide as the wider, in the colour of the longer, and both are taken away. When one of them is a border of the
 * template or of the user's drawing, both stay, and a black line on them closes the gap between them, JOIN_OVERLAP_PX onto
 * each, in this plugin's line's colour or the page's. True when they are so joined, now or by an earlier call (`joins`
 * holds the joins so far).
 */
function slantedJoin(a: QuadSide | undefined, b: QuadSide | undefined, joins: SlantedJoin[], options: LineOptions): boolean {
  if (!a?.line || !b?.line) {
    return false;
  }
  const la = a.own ?? {...a.line, a: a.a, b: a.b};
  const lb = b.own ?? {...b.line, a: b.a, b: b.b};
  if (joins.some(j => [a, b].every(s => j.sides.some(q => q === s || (q.own && s.own && sameOwn(q.own, s.own)))))) {
    return true;
  }
  if (a.own && b.own && sameOwn(a.own, b.own)) {
    return false;
  }
  const near = Math.max(la.widthPx, lb.widthPx) / 2 + IN_ROW_PX;
  if (![lb.a, lb.b].every(p => distanceTo(p, la) <= near) || ![la.a, la.b].every(p => distanceTo(p, lb) <= near)) {
    return false;
  }
  let best: [Point, Point] = [la.a, lb.b];
  let far = -1;
  for (const p of [la.a, la.b]) {
    for (const q of [lb.a, lb.b]) {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d > far) {
        far = d;
        best = [p, q];
      }
    }
  }
  if (!a.own || !b.own) {
    const onto = (p: Point, end: Point) => vadd(p, vmul(vunit(vsub(end, p)), Math.min(JOIN_OVERLAP_PX, Math.hypot(end.x - p.x, end.y - p.y))));
    const [p, farP] = samePoint(best[0], la.a) ? [la.b, la.a] : [la.a, la.b];
    const [q, farQ] = samePoint(best[1], lb.a) ? [lb.b, lb.a] : [lb.a, lb.b];
    const px = Math.max(THINNEST_BORDER_PX, Math.round(Math.max(la.widthPx, lb.widthPx)));
    joins.push({line: {a: onto(p, farP), b: onto(q, farQ), white: false, widthPx: px, units: penUnits(px), penColor: (a.own ?? b.own)?.penColor ?? colourOf(options)}, removes: [], sides: [a, b]});
    return true;
  }
  return joinOwn(a, b, a.own, b.own, best, joins);
}

/** Two of this plugin's slanted lines in a row become one line between `ends` (`slantedJoin`). */
function joinOwn(a: QuadSide, b: QuadSide, la: OwnLine, lb: OwnLine, ends: [Point, Point], joins: SlantedJoin[]): true {
  const length = (l: OwnLine) => Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y);
  const wider = la.widthPx >= lb.widthPx ? la : lb;
  const longer = length(la) >= length(lb) ? la : lb;
  const [widthPx, units] = newBorderWidth(wider.widthPx, wider.units);
  const line: PlannedLine = {a: ends[0], b: ends[1], white: false, widthPx, units, penColor: longer.penColor ?? BORDER_PEN_COLOR};
  joins.push({line, removes: [la, lb], sides: [a, b]});
  return true;
}

/**
 * The pixels along a level or upright border that a slanted line covers between two coordinates across the border:
 * the lowest and highest coordinate along it.
 */
function slantFootprint(l: SlantedLine, level: boolean, across0: number, across1: number): [number, number] {
  const d = vsub(l.b, l.a);
  const len = Math.hypot(d.x, d.y);
  const runAcross = level ? d.y : d.x;
  if (Math.abs(runAcross) < 1e-6) {
    return [Math.min(level ? l.a.x : l.a.y, level ? l.b.x : l.b.y), Math.max(level ? l.a.x : l.a.y, level ? l.b.x : l.b.y)];
  }
  const half = ((l.widthPx / 2) * len) / Math.abs(runAcross);
  const alongAt = (across: number) => {
    const t = (across - (level ? l.a.y : l.a.x)) / runAcross;
    return (level ? l.a.x : l.a.y) + t * (level ? d.x : d.y);
  };
  const at = [alongAt(across0), alongAt(across1)];
  return [Math.min(...at) - half, Math.max(...at) + half];
}

/** How far past a stretch of a border a white mark of the cut there may reach, along the border, in page pixels. */
const MARK_PAST_PX = 6;

/**
 * Asks whether the white over a stretch of a border that stays, across it from `lo` to `hi` and along it from `from` to
 * `to`, is only planned: then the marks are taken back (`takeBack`), the old border shows as it is, and no line is drawn
 * over them. A line drawn back would lie beside the old border or leave the mark's white edge in sight (TASK-0169).
 */
type TakeBack = (level: boolean, lo: number, hi: number, from: number, to: number) => boolean;

/**
 * A `TakeBack` over the planned white marks of these changes. It takes them back only when the template or the user's
 * drawing has the border itself along the whole stretch, pixel by pixel, so a border that was drawn anew, or a gap that
 * was never ink, is still closed by a line. The marks it takes back are added to `out`.
 */
function takeBack(ctx: PlanContext | null, out: OwnLine[], keeps: Rect[]): TakeBack {
  const marks = ctx ? plannedLines(ctx.changes).filter(l => l.white) : [];
  return (level, lo, hi, from, to) => {
    const room = hi - lo;
    const inside = (p: Point) => {
      const [along, across] = level ? [p.x, p.y] : [p.y, p.x];
      return along >= from - MARK_PAST_PX && along <= to + MARK_PAST_PX && across >= lo - room && across <= hi + room;
    };
    const there = marks.filter(l => inside(l.a) && inside(l.b));
    // Only a mark along the border itself is one that took it out; a sliver at a slant alone is not.
    const along = there.some(l => (level ? l.a.y === l.b.y && l.a.y >= lo && l.a.y <= hi : l.a.x === l.b.x && l.a.x >= lo && l.a.x <= hi));
    const ink = ctx?.ink;
    if (!ink || !along) {
      return false;
    }
    const back = there.map((l): OwnLine => ({kind: 'planned', a: l.a, b: l.b, widthPx: l.widthPx, units: l.units, penColor: l.penColor, white: true}));
    const users = (ctx.page?.userLines ?? []).map(l => coverOf({a: l.a, b: l.b, widthPx: l.widthPx, white: false}));
    const kept = marks.filter(l => !there.includes(l)).map(coverOf);
    const middle = Math.round((lo + hi) / 2);
    for (let s = Math.ceil(from); s <= Math.floor(to); s++) {
      const [x, y] = level ? [s, middle] : [middle, s];
      if (!(ink.ink(x, y) || users.some(at => at(x, y))) || kept.some(at => at(x, y))) {
        return false;
      }
    }
    out.push(...back);
    // The whole stretch, with the soft edge: a line taken away that ends on it gets no white there (`coverShowing`).
    const [first, last, near, far] = [from - MARK_PAST_PX, to + MARK_PAST_PX, lo - WHITE_EDGE_PX - 1, hi + WHITE_EDGE_PX + 1];
    keeps.push(level ? {left: first, top: near, right: last, bottom: far} : {left: near, top: first, right: far, bottom: last});
    return true;
  };
}

/**
 * The lines that close a slanted gap between two panels being merged, where the gap meets each side across it (for a gap
 * that runs up and down, the top and the bottom). `side` is the first panel's side along the gap. Where both sides across
 * are slanted borders in a row, one line joins them (`slantedJoin`). Where one is a level or upright line
 * of this plugin, a piece on that line from the first panel's corner to the second's: `joinPieces` makes it one line
 * with the panels' sides. Where it is a border that stays, a black line on that border over the pixels of both slanted
 * lines and the gap between them, which the split's white mark cleared: the border's continuation when both sides
 * measured it to the pixel the same, otherwise on its middle as wide as the Border width. A side with no border gets none.
 */
function slantedGapClosers(a: QuadFrame, b: QuadFrame, side: Side, options: LineOptions, joins: SlantedJoin[], marked: TakeBack): Piece[] {
  const out: Piece[] = [];
  const across: Side[] = isLevel(side) ? ['left', 'right'] : ['top', 'bottom'];
  const la = quadLine(a, side);
  const lb = quadLine(b, OPPOSITE[side]);
  for (const c of across) {
    const sa = a.sides[c];
    const sb = b.sides[c];
    if (slantedJoin(sa, sb, joins, options)) {
      continue;
    }
    const level = isLevel(c);
    const along = (p: Point) => (level ? p.x : p.y);
    // The corners of the two panels where the gap meets this side.
    const forward = side === 'right' || side === 'bottom';
    const ca = forward ? sa.b : sa.a;
    const cb = forward ? sb.a : sb.b;
    const ownLine = [sa.own, sb.own].find(l => l && spanOf(l));
    if (ownLine) {
      const span = spanOf(ownLine) as Span;
      out.push({level, across: span.across, from: Math.min(along(ca), along(cb)), to: Math.max(along(ca), along(cb)), units: newBorderWidth(ownLine.widthPx, ownLine.units)[1], penColor: ownLine.penColor ?? BORDER_PEN_COLOR, old: null});
      continue;
    }
    const kept = [sa, sb].filter(s => s.found && !s.own && !s.slanted);
    if (kept.length === 0) {
      continue;
    }
    const border = {centre: kept[0].centre, thickness: Math.max(...kept.map(s => s.thickness))};
    const exact = kept.length === 2 && kept.every(s => s.exact) && sa.centre === sb.centre && sa.thickness === sb.thickness;
    const line = exact ? continuation(border) : {at: border.centre, units: options.units, widthPx: options.units / PEN_UNITS_PER_PX};
    const lo = border.centre - border.thickness / 2;
    const hi = border.centre + border.thickness / 2;
    const fa = slantFootprint(la, level, lo, hi);
    const fb = slantFootprint(lb, level, lo, hi);
    if (marked(level, lo, hi, Math.floor(Math.min(fa[0], fb[0])), Math.ceil(Math.max(fa[1], fb[1])))) {
      continue;
    }
    out.push({
      level,
      across: line.at,
      from: Math.floor(Math.min(fa[0], fb[0])),
      to: Math.ceil(Math.max(fa[1], fb[1])),
      units: line.units,
      penColor: colourOf(options),
      old: null,
    });
  }
  return out;
}

/**
 * The lines that merge the selected panels. Along each stretch where two panels face each other, the facing borders go,
 * and a short black line closes the gap at each end of the stretch. The result may be an L shape.
 *
 * A facing border that is a line of this plugin (with `ctx`) is taken away, and the parts of it outside the stretch are
 * drawn again. The new black lines are then joined with this plugin's lines in a row with them (`joinPieces`), so the
 * merged panel's outline is plain black lines. A facing border of the template or of the user's drawing gets a white mark,
 * and so does one of this plugin's lines with such a border under it.
 *
 * Where four panels meet at a crossing of gaps, two black lines would face each other across the crossing and shut a
 * square of gap inside the merged panel; both are left out. Where two white marks of one panel meet at a corner of that
 * panel, both run on over the corner, so no piece of the old corner is left inside the merged panel.
 *
 * Panels with a slanted side (with `ctx`, `fourSidedPanel`) merge too (TASK-0037, TASK-0067). Two panels across a
 * slanted gap, the two lines of one slanted cut (`slantedPairs`), lose both lines, each in its own way: this plugin's line
 * is taken away, and a border of the template or of the user's drawing gets a white mark (`coverSlant`). The gap is closed where it meets
 * the sides across it (`slantedGapClosers`): along an own side by a line that `joinPieces` joins with the sides into
 * one, along a border that stays by a black line on it. Slanted own sides in a row become one line (`slantedJoin`). So
 * the two halves of a slanted cut merge back into the panel as it was before the cut. `slantedGaps` says how many
 * slanted gaps were merged. A panel with a slanted side that could not be measured is refused with SLANTED_NOT_OWN_MESSAGE,
 * and two panels with a slanted border along the gap on one side only with MERGE_SLANTED_GAP_MESSAGE.
 */
export function planMerge(
  walls: CellGrid,
  panels: SelectedPanel[],
  options: LineOptions,
  ctx: PlanContext | null = null,
): {change: LineChange; slantedGaps?: number} | {message: string} {
  if (panels.length < 2) {
    return {message: MERGE_TWO_MESSAGE};
  }
  // Panels with a slanted side as panels with four straight sides; a slanted side that could not be measured is refused.
  const quads: (QuadFrame | null)[] = [];
  for (const p of panels) {
    const four = p.emptyPage ? null : fourSidedPanel(walls, p, ctx);
    if (four && 'problem' in four && four.problem === 'not-measured') {
      return {message: SLANTED_NOT_OWN_MESSAGE};
    }
    quads.push(four && 'quad' in four ? four.quad : null);
  }
  const pairs = slantedPairs(quads, walls.cell);
  const paired = (s: {first: number; second: number}) => pairs.some(q => (q.first === s.first && q.second === s.second) || (q.first === s.second && q.second === s.first));
  // Two panels across a slanted gap are linked by the gap, not by the level or upright stretches the walk finds along it.
  const links = panels.some(p => p.emptyPage) ? [] : stretches(walls, panels).filter(s => !paired(s));
  if (!connectedPanels(panels.length, [...links, ...pairs])) {
    return {message: NOT_NEIGHBOURS_MESSAGE};
  }
  // A gap with a slanted border of the template or the user's drawing on one side only has no straight white mark over it.
  const lopsided = links.some(s => {
    const [one, two]: Side[] = s.upright ? ['right', 'left'] : ['bottom', 'top'];
    return [quads[s.first]?.sides[one], quads[s.second]?.sides[two]].some(q => q?.line && !q.own);
  });
  if (lopsided) {
    return {message: MERGE_SLANTED_GAP_MESSAGE};
  }
  const {cell} = walls;
  const w = options.units / PEN_UNITS_PER_PX;
  const own = ctx ? ownLinesNow(ctx.changes, ctx.page) : [];
  const ownSpans = own.map(line => ({line, span: spanOf(line)}));
  /**
   * A measured coordinate moved onto the nearest line of this plugin, level or upright, that lies within half of
   * OWN_SIDE_REACH_PX of it and passes somewhere between `lo` and `hi` along it.
   */
  const snap = (value: number, level: boolean, lo: number, hi: number): number => {
    let best = value;
    let d = OWN_SIDE_REACH_PX / 2;
    for (const {span} of ownSpans) {
      const passes = span !== null && Math.min(span.to, hi) + OWN_SIDE_REACH_PX >= Math.max(span.from, lo);
      if (span && passes && span.level === level && Math.abs(span.across - value) <= d) {
        d = Math.abs(span.across - value);
        best = span.across;
      }
    }
    return best;
  };
  /**
   * The middle of a facing border measured from one panel (`low`: the left or upper panel), moved onto this plugin's line
   * nearest that panel's edge of the border. The line must lie inside the border as measured, or within half of
   * OWN_SIDE_REACH_PX of its middle. Across a narrow gap the walls join both panels' lines into one border; each panel
   * then gets its own line, so both are taken away and the gap is closed at both ends.
   */
  const snapFacing = (border: BorderCut, level: boolean, lo: number, hi: number, low: boolean): number => {
    const edge = border.centre + ((low ? -1 : 1) * border.thickness) / 2;
    const reach = Math.max(OWN_SIDE_REACH_PX / 2, border.thickness / 2);
    let best = snap(border.centre, level, lo, hi);
    let d = Infinity;
    for (const {span} of ownSpans) {
      const passes = span !== null && Math.min(span.to, hi) + OWN_SIDE_REACH_PX >= Math.max(span.from, lo);
      if (span && passes && span.level === level && Math.abs(span.across - border.centre) <= reach && Math.abs(span.across - edge) < d) {
        d = Math.abs(span.across - edge);
        best = span.across;
      }
    }
    return best;
  };
  /** This plugin's lines along a facing border: on its line, and along the stretch for more than OWN_SIDE_REACH_PX. */
  const facing = (level: boolean, across: number, from: number, to: number): OwnLine[] =>
    ownSpans
      .filter(({span}) => span && span.level === level && Math.abs(span.across - across) <= OWN_SIDE_REACH_PX / 2 && Math.min(span.to, to) - Math.max(span.from, from) > OWN_SIDE_REACH_PX)
      .map(({line}) => line);
  const marks: (MarkPlan & {owned: boolean; probe: Point; side: Side; closers: (CloserPlan | null)[]; first: boolean})[] = [];
  /** Slanted borders in a row that one line joins (`slantedJoin`). */
  const joins: SlantedJoin[] = [];
  const closers: CloserPlan[] = [];
  /** Each line of this plugin taken away, with the stretches along it where the panels now meet. */
  const taken: {line: OwnLine; covered: [number, number][]}[] = [];
  const take = (line: OwnLine, from: number, to: number) => {
    const t = taken.find(x => sameOwn(x.line, line));
    if (t) {
      t.covered.push([from, to]);
    } else {
      taken.push({line, covered: [[from, to]]});
    }
  };
  /** What each stretch between two panels gave, for the places where a third panel meets both (`meetingPanels`). */
  const perLink: LinkWork[] = [];
  // A cell's middle as a page point, with `line` across the borders and `pos` along the walk.
  const point = (upright: boolean, line: number, pos: number): Point =>
    upright ? {x: (pos + 0.5) * cell, y: (line + 0.5) * cell} : {x: (line + 0.5) * cell, y: (pos + 0.5) * cell};
  for (const s of links) {
    const mid = Math.round((s.from + s.to) / 2);
    const [towardsSecond, towardsFirst]: Side[] = s.upright ? ['right', 'left'] : ['bottom', 'top'];
    const firstBorder = measureBorder(walls, point(s.upright, mid, s.middle.firstEdge), towardsSecond, ctx?.ink, ctx?.page?.userLines);
    const secondBorder = measureBorder(walls, point(s.upright, mid, s.middle.secondEdge), towardsFirst, ctx?.ink, ctx?.page?.userLines);
    if (!firstBorder || !secondBorder) {
      continue;
    }
    // The border across each end of the stretch: the one nearer the end, of either panel.
    const endCut = (line: number, back: boolean): MeasuredBorder => {
      const side: Side = s.upright ? (back ? 'top' : 'bottom') : back ? 'left' : 'right';
      const cuts = [
        measureBorder(walls, point(s.upright, line, s.firstEdge), side, ctx?.ink, ctx?.page?.userLines),
        measureBorder(walls, point(s.upright, line, s.secondEdge), side, ctx?.ink, ctx?.page?.userLines),
      ].filter((c): c is MeasuredBorder => c !== null);
      if (cuts.length === 0) {
        return {centre: (back ? line : line + 1) * cell, thickness: 0, exact: false};
      }
      const near = back ? Math.max(...cuts.map(c => c.centre)) : Math.min(...cuts.map(c => c.centre));
      const close = cuts.filter(c => Math.abs(c.centre - near) <= 2 * cell);
      // Exact only when every border measured here is the same run of template ink: the panels' sides line up.
      const exact = close.every(c => c.exact && c.centre === close[0].centre && c.thickness === close[0].thickness);
      return {centre: close.reduce((sum, c) => sum + c.centre, 0) / close.length, thickness: Math.max(...close.map(c => c.thickness)), exact};
    };
    // The facing borders run upright when the panels sit side by side: a line along them is not level.
    const lineLevel = !s.upright;
    const firstAt = snapFacing(firstBorder, lineLevel, s.from * cell, (s.to + 1) * cell, true);
    const secondAt = snapFacing(secondBorder, lineLevel, s.from * cell, (s.to + 1) * cell, false);
    const rawEnds: [MeasuredBorder, MeasuredBorder] = [endCut(s.from, true), endCut(s.to, false)];
    const ends = rawEnds.map((e): StretchEnd => {
      const centre = snap(e.centre, !lineLevel, Math.min(firstAt, secondAt), Math.max(firstAt, secondAt));
      // A line of this plugin on the border wins: the closing line goes onto it, and joinPieces makes the two one line.
      if (e.exact && centre === e.centre) {
        return {centre, thickness: e.thickness, ...continuation(e), exact: true};
      }
      return {centre, thickness: e.thickness, at: centre, units: options.units, widthPx: w, exact: false};
    }) as [StretchEnd, StretchEnd];
    // One border between the panels, unless each panel has its own line of this plugin in it (`snapFacing`).
    const shared = Math.abs(firstBorder.centre - secondBorder.centre) < cell && Math.abs(firstAt - secondAt) < cell;
    const firstOwn = facing(lineLevel, firstAt, ends[0].centre, ends[1].centre);
    const secondOwn = shared ? [] : facing(lineLevel, secondAt, ends[0].centre, ends[1].centre);
    // What stays of a line past the stretch ends on the border across it there.
    const restEnd = (e: StretchEnd, line: OwnLine, dir: -1 | 1): number => {
      const crossing = ownSpans.find(({span}) => span && span.level !== lineLevel && span.across === e.centre);
      if (crossing) {
        return endOnLine(e.centre, crossing.line.widthPx, line.widthPx, dir);
      }
      return e.exact ? endAtPixel(outerPixel(e, dir), line.widthPx, dir) : e.centre;
    };
    for (const line of [...firstOwn, ...secondOwn]) {
      take(line, restEnd(ends[0], line, 1), restEnd(ends[1], line, -1));
    }
    const probe = (edge: number) => point(s.upright, mid, edge);
    const closing: (CloserPlan | null)[] = [null, null];
    // At an end where both panels' sides across the stretch are slanted borders in a row, the line that joins them closes
    // the gap; no closing line goes there.
    const joinsAt: [boolean, boolean] = [false, false];
    for (const end of [0, 1] as const) {
      const across: Side = s.upright ? (end === 0 ? 'top' : 'bottom') : end === 0 ? 'left' : 'right';
      joinsAt[end] = slantedJoin(quads[s.first]?.sides[across], quads[s.second]?.sides[across], joins, options);
    }
    marks.push({panel: s.first, upright: s.upright, across: firstBorder, ends, open: [false, false], owned: firstOwn.length > 0, probe: probe(s.middle.firstEdge), side: towardsSecond, closers: closing, first: true});
    const work: LinkWork = {link: s, own: [...firstOwn, ...secondOwn], ends, closing, marks: [marks[marks.length - 1]]};
    perLink.push(work);
    if (!shared) {
      marks.push({panel: s.second, upright: s.upright, across: secondBorder, ends, open: [false, false], owned: secondOwn.length > 0, probe: probe(s.middle.secondEdge), side: towardsFirst, closers: closing, first: false});
      const outer: [number, number] = [Math.round(firstBorder.centre - firstBorder.thickness / 2), Math.round(secondBorder.centre + secondBorder.thickness / 2) - 1];
      for (const end of [0, 1] as const) {
        closing[end] = {upright: s.upright, at: ends[end].at, from: firstAt, to: secondAt, end, drop: joinsAt[end], units: ends[end].units, widthPx: ends[end].widthPx, outer};
        closers.push(closing[end] as CloserPlan);
      }
      work.marks.push(marks[marks.length - 1]);
    }
  }
  // Where one panel meets two that are merged side by side, the gap between those two ends inside the merged panel: no
  // closing line goes there, and the borders of the gap along the third panel go across the place where the two meet too.
  const joinedTo = new Map<LinkWork, LinkWork>();
  for (const meeting of meetingPanels(perLink)) {
    const {between, end} = meeting;
    const before = joinedTo.get(meeting.before) ?? meeting.before;
    const next = meeting.after;
    joinedTo.set(next, before);
    for (const c of between.closing) {
      if (c && c.end === end) {
        c.drop = true;
      }
    }
    for (const m of between.marks) {
      m.open[end] = true;
    }
    for (const line of [...before.own, ...next.own]) {
      take(line, before.ends[1].centre, next.ends[0].centre);
    }
    next.marks.forEach((m, i) => {
      const kept = before.marks[i];
      const at = marks.indexOf(m);
      if (kept && at >= 0) {
        kept.ends = [kept.ends[0], m.ends[1]];
        kept.closers = [kept.closers[0], m.closers[1]];
        marks.splice(at, 1);
      }
    });
    before.ends = [before.ends[0], next.ends[1]];
    before.own = [...before.own, ...next.own];
  }
  // A facing border that was a line of this plugin gets a white mark only when a border is still found there without it.
  const after = taken.length > 0 && ctx ? wallsWithPlan(ctx.walls, [...ctx.changes, removal(taken.map(t => t.line))], ctx.page) : walls;
  const kept = marks.filter(m => {
    if (!m.owned) {
      return true;
    }
    const cut = borderAt(after, m.probe, m.side);
    return cut !== null && Math.abs(cut.centre - m.across.centre) <= 2 * cell;
  });
  // Two black lines facing each other across a crossing of gaps are both left out.
  for (const c of closers) {
    for (const d of closers) {
      const isFacing = c.upright === d.upright && c.end === 1 && d.end === 0 && d.at > c.at && d.at - c.at <= MERGE_REACH_PX;
      if (isFacing && Math.min(c.to, d.to) > Math.max(c.from, d.from)) {
        c.drop = true;
        d.drop = true;
      }
    }
  }
  // Two white marks of one panel that meet at a corner both run on over the corner.
  const endPoint = (m: MarkPlan, end: 0 | 1): Point => (m.upright ? {x: m.across.centre, y: m.ends[end].centre} : {x: m.ends[end].centre, y: m.across.centre});
  for (const m of kept) {
    for (const n of kept) {
      if (m.panel !== n.panel || m.upright === n.upright) {
        continue;
      }
      for (const i of [0, 1] as const) {
        for (const j of [0, 1] as const) {
          const p = endPoint(m, i);
          const q = endPoint(n, j);
          if (Math.abs(p.x - q.x) <= CORNER_TOLERANCE_PX && Math.abs(p.y - q.y) <= CORNER_TOLERANCE_PX) {
            m.open[i] = true;
            n.open[j] = true;
          }
        }
      }
    }
  }
  // A closing line beside a facing border that keeps its white mark reaches that border's outer edge (`CloserPlan`): it
  // runs on along the border across the end, or, where that one goes too (the inner corner of an L), ends there.
  for (const m of kept) {
    for (const c of m.closers) {
      if (c && m.first) {
        c.from = m.open[c.end] ? endAtPixel(c.outer[0], c.widthPx, -1) : Math.min(c.from, c.outer[0]);
      } else if (c) {
        c.to = m.open[c.end] ? endAtPixel(c.outer[1], c.widthPx, 1) : Math.max(c.to, c.outer[1]);
      }
    }
  }
  const lines: PlannedLine[] = [];
  for (const m of kept) {
    // A closed end stops at the inner edge of the border across it; an open end runs over that border.
    const [a, b] = m.ends;
    const from = m.open[0] ? a.centre - a.thickness / 2 - WHITE_EDGE_PX : a.centre + Math.max(a.thickness, a.widthPx) / 2 - (a.exact ? 1 : 0);
    const to = m.open[1] ? b.centre + b.thickness / 2 + WHITE_EDGE_PX : b.centre - Math.max(b.thickness, b.widthPx) / 2 + (b.exact ? 1 : 0);
    if (to <= from) {
      continue;
    }
    // Each closed end is placed by the pixel model (`markAlong`): its round end clears the facing border up to the closing
    // line drawn after it, and never clears the border across the end where that line does not cover it.
    const level = !m.upright;
    const rule = (end: 0 | 1): EndRule => {
      const dir = end === 0 ? -1 : 1;
      const e = m.ends[end];
      if (m.open[end]) {
        return {dir, need: () => null, spare: () => null, limit: () => null, open: end === 0 ? from : to};
      }
      const c = m.closers[end];
      const closer = c && !c.drop ? (level ? blackLine({x: c.at, y: c.from}, {x: c.at, y: c.to}, c.widthPx, c.units) : blackLine({x: c.from, y: c.at}, {x: c.to, y: c.at}, c.widthPx, c.units)) : null;
      return endAtCrossing(closer, level, dir, m.across, e);
    };
    const mark = markAlong(level, m.across, [rule(0), rule(1)]);
    lines.push(mark ?? markBetween(level, from, to, m.across));
  }
  const marksBack: OwnLine[] = [];
  const keeps: Rect[] = [];
  const marked = takeBack(ctx, marksBack, keeps);
  // The black lines: the closing lines, and the parts of each line taken away that lie outside every stretch along it.
  const pieces: Piece[] = [];
  for (const c of closers) {
    // Where only a planned mark took the border across this end out, taking the mark back closes it (`takeBack`).
    const lineThere = ownSpans.some(({span}) => span && span.level === c.upright && Math.abs(span.across - c.at) <= cell && Math.min(span.to, Math.max(c.from, c.to)) > Math.max(span.from, Math.min(c.from, c.to)));
    if (!c.drop && !(!lineThere && marked(c.upright, c.at - c.widthPx / 2, c.at + c.widthPx / 2, Math.min(c.from, c.to), Math.max(c.from, c.to)))) {
      pieces.push({level: c.upright, across: c.at, from: Math.min(c.from, c.to), to: Math.max(c.from, c.to), units: c.units, penColor: colourOf(options), old: null});
    }
  }
  for (const t of taken) {
    const span = spanOf(t.line) as Span;
    let rest: [number, number][] = [[span.from, span.to]];
    for (const [lo, hi] of t.covered) {
      rest = rest.flatMap(([f, e]): [number, number][] => [
        ...(Math.min(e, lo) - f > OWN_SIDE_REACH_PX ? [[f, Math.min(e, lo)] as [number, number]] : []),
        ...(e - Math.max(f, hi) > OWN_SIDE_REACH_PX ? [[Math.max(f, hi), e] as [number, number]] : []),
      ]);
    }
    for (const [f, e] of rest) {
      pieces.push({level: span.level, across: span.across, from: f, to: e, units: t.line.units, penColor: t.line.penColor ?? BORDER_PEN_COLOR, old: null, rest: true});
    }
  }
  const untouched = own.filter(l => !taken.some(t => sameOwn(t.line, l)));
  for (const line of untouched) {
    const span = spanOf(line);
    if (span) {
      pieces.push({...span, units: line.units, penColor: line.penColor ?? BORDER_PEN_COLOR, old: line});
    }
  }
  // Across each slanted gap: both slanted borders go, and the gap is closed where it meets the sides across it.
  const slantedGone: OwnLine[] = [];
  for (const pair of pairs) {
    const a = quads[pair.first] as QuadFrame;
    const b = quads[pair.second] as QuadFrame;
    for (const line of [a.sides[pair.side].own, b.sides[OPPOSITE[pair.side]].own]) {
      if (line && !slantedGone.some(l => sameOwn(l, line))) {
        slantedGone.push(line);
      }
    }
    // No border at the ends of the gap is touched: each stays, or is drawn again where it was.
    const page = ctx?.page ?? null;
    lines.push(...coverQuadSide(a, pair.side, () => true, page));
    if (!sameSlant(a.sides[pair.side], b.sides[OPPOSITE[pair.side]]) || a.sides[pair.side].own) {
      lines.push(...coverQuadSide(b, OPPOSITE[pair.side], () => true, page));
    }
    pieces.push(...slantedGapClosers(a, b, pair.side, options, joins, marked));
  }
  const joined = ctx ? joinPieces(pieces, options.units, colourOf(options)) : {lines: pieces.map(pieceLine), removes: []};
  lines.push(...joined.lines);
  for (const j of joins) {
    lines.push(j.line);
  }
  const removes: OwnLine[] = [];
  for (const r of [...taken.map(t => t.line), ...joined.removes, ...slantedGone, ...joins.flatMap(j => j.removes), ...marksBack]) {
    if (!removes.some(o => sameOwn(o, r))) {
      removes.push(r);
    }
  }
  const change: LineChange = {kind: 'merge', points: panels.map(p => p.point), lines, ...(keeps.length > 0 ? {keeps} : {})};
  const slantedGaps = pairs.length > 0 ? {slantedGaps: pairs.length} : {};
  return {change: removes.length > 0 ? {...change, removes} : change, ...slantedGaps};
}
