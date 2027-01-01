/**
 * The plan as a list of requests: what the user asked for, press by press (TASK-0058). The finished lines are worked out
 * from the requests with the planners of edits.ts, so an earlier line can still be moved and every later change follows it.
 * Nothing here calls the device, so it is all unit-tested.
 *
 * - A **request** is one press: its kind, its panels, its settings and its own numbers.
 * - A **step** is a request with the planned changes that came out of it (`PlannedChange`, what the picture and Draw use).
 * - A **plan** is the page as it was read and the steps, oldest first. A plan is never changed: each press gives a new one,
 *   which shares the steps before the press. The walls and panels found for those steps are kept with them, so they are
 *   not worked out again.
 * - The **store** is the plan with the entries Undo goes back to.
 */
import {
  EDGE_SNAP_PX,
  GAP_BORDER_ROOM_PX,
  MIN_PANEL_PX,
  type LineChange,
  awayFrom,
  besideOtherShape,
  borderlessPanel,
  borderOf,
  isGapSpace,
  partOfLine,
  borderStyles,
  borderUnder,
  canMerge,
  cutBorderLines,
  clearLabels,
  clearPanels,
  emptyPagePanel,
  fourSidedPanel,
  gapsUsed,
  heldMiddle,
  insideMargin,
  isNewPage,
  isNoSplit,
  joinPair,
  lineShows,
  lineSnapTargets,
  GAP_RUN_MAX_PX,
  type SlantedGap,
  linesOfWay,
  moveGrip,
  newPanels,
  nudgeLine,
  panelAtPoint,
  panelToSplit,
  planMerge,
  planMoveBorder,
  coverShowing,
  planLineStyle,
  planPageLine,
  planRemove,
  planAddSide,
  planBorderOn,
  sameOwnLine,
  keepsSides,
  SIDES,
  ownLinesNow,
  type PanelSides,
  outerSlantProblem,
  planSlantBorder,
  planSplit,
  planStyle,
  planToEdge,
  plannedLines,
  removedPageLines,
  resolveSelection,
  roundIsKnown,
  snapGripAngle,
  snapSlanted,
  sideCorners,
  panelSides,
  type SlantPlaces,
  snapLine,
  edgeSnapTargets,
  fromOwnPlace,
  snapFromEdge,
  moveSnapTargets,
  runPanels,
  runSlantProblem,
  wholeRunBorder,
  outerPlaces,
  onePerPlace,
  heldNumbers,
  NUDGE_PX,
  toggleSelection,
  wallsWithPlan,
  withWallsMaker,
  type BorderStretch,
  type BorderStyle,
  type ClearChange,
  type CutBorders,
  type DrawnBorder,
  type EvenWay,
  type HeldLine,
  type JoinedOn,
  type LineGrip,
  type KeptShape,
  type LineOptions,
  type OwnLine,
  type PageLine,
  type PageLines,
  type PanelFinder,
  type PlanContext,
  type PanelToSplit,
  type PlannedChange,
  type PlannedLine,
  type SelectedPanel,
  type Side,
  type SidesOf,
  type SnapKind,
  type SnapTarget,
  type WayLines,
} from './edits';
import type {HeldTargets} from './lineAtPen';
import {flatSide, slantOnInk, type BorderSide} from './coverLines';
import type {Point, Rect, Size} from './geometry';
import {timePart} from './tapClock';
import type {InkPixels} from './inkPixels';
import {DEFAULT_GAPS, type Gaps, type LayoutId, type Margins, type SplitDirection} from './layouts';
import {countOnWallsAfter, keptFinder, keptPanels, keptSides, measureOneKept, allMeasured, measureOutlines, outlinesFromState, panelsForSpot, type KeptPanel, type Outlines} from './shapes';
import {OnCells, everyPanelPoints, countFallback, countOnOutlines, firstState, mergeableOn, stateAfterChange, wallsWithChanges, wallsOf, stateFinder, stateIsNew, snapFacts, keptSpaceAt, keptOf as keptRectOf, deepPointIn, lineFacts, onNewPage, stateAfterStart, panelHolds, pieceOf, selectedAt, stillKept, stateAfterSplit, stateAfterMove, stateOnWalls, type ChangedPanels, type MovedPanels, type CutState, type MadePiece, type Measure, type SplitPanel} from './cutOutlines';
import {inShape, keptShapes, shapePanel, shapeSamples} from './kept';
import {hasStraightBorders, spotRect, spotSidesShown, type SpotPanels} from './spots';
import {stepWallsFor, type StepWalls} from './stepWalls';
import type {GapPanel} from './whiteGaps';
import type {PanelSources} from './panels';
import {CELL, PEN_UNITS_PER_PX, cellIn, cellOf, type CellGrid} from './pixels';
import {boxOf, boxOfRuns, eachRun, runsOf, type RegionBox, type RegionRuns} from './regionRuns';
import {
  BORDER_NOT_HELD_MESSAGE,
  BORDER_PEN_COLOR,
  EDGE_ALREADY_MESSAGE,
  EDGE_SIDE_MESSAGE,
  GAP_TOO_NARROW_MESSAGE,
  LINE_NOT_REMOVED_MESSAGE,
  LINE_NOT_MOVED_TOGETHER_MESSAGE,
  LINE_NO_PANEL_MESSAGE,
  LINE_NO_PANEL_ANY_MESSAGE,
  HORIZONTAL_LINE_ANY_SIDES_MESSAGE,
  VERTICAL_LINE_ANY_SIDES_MESSAGE,
  HORIZONTAL_LINE_LEFT_MESSAGE,
  HORIZONTAL_LINE_SIDES_MESSAGE,
  MOVED_HORIZONTAL_LINE_SIDES_MESSAGE,
  MOVED_LINE_MISSED_MESSAGE,
  MOVED_VERTICAL_LINE_SIDES_MESSAGE,
  VERTICAL_LINE_LEFT_MESSAGE,
  VERTICAL_LINE_SIDES_MESSAGE,
  MOVE_BORDER_HINT_MESSAGE,
  PANEL_TOO_SMALL_MESSAGE,
  SAME_AS_TEMPLATE,
  SAME_STYLE_MESSAGE,
  THINNEST_BORDER,
  borderLogLine,
  laterRefusedLine,
  lineTooNarrowLine,
  moveLabel,
  moveTooNarrowLine,
  type AcrossChoice,
  type EarlierChange,
  type LaterProblem,
  type LaterWork,
} from './plan';

// ---- Requests -------------------------------------------------------------------------------------------------------

/**
 * Which panel a request meant. `point` is the tap that chose it.
 * - 'page': a panel of the page as it was read: the panel at the point.
 * - 'piece': a panel an earlier request made: that request's `id`, which of that request's panels it came from (`panel`,
 *   from 0), and the number of the piece in reading order (`piece`, from 1).
 * - 'margins': the area inside the margins of a page with no closed panel.
 * - 'spot': an empty place (spots.ts): the spot at the point, with the gaps it was chosen with.
 */
export type PanelRef = {kind: 'spot'; point: Point; gaps: Gaps} | {kind: 'page'; point: Point} | {kind: 'piece'; request: number; panel: number; piece: number; point: Point} | {kind: 'margins'; point: Point};

/**
 * What was asked, without its panels.
 * - 'line': one line across every selected panel; 'grid' and 'layout': several at once. A line that was moved has `cuts`:
 *   the panels it cut before the move, by their place among its panels; it cuts those and no others (TASK-0087).
 * - 'move': a border moved by `distance` page pixels, or pushed out to the edge of the page ('edge').
 * - 'slant': the same border drawn again as another line across the two panels beside it (`planSlantBorder`).
 * - 'remove': the borders of its panels; the change keeps their shapes (kept.ts). With a `side`, that side only (TASK-0060).
 * - 'add': one side put back on each of its panels, which are spots that lack it (TASK-0109). No button asks for either
 *   side kind any more (TASK-0119).
 * - 'style': a new width and colour for the sides of its panels, or, with a `line`, for the two borders of that held
 *   planned line only (TASK-0088).
 * - 'clear': `counts` holds the number of items to remove in each panel, as the Clear page showed it.
 * - 'start': Start again; `lines` are this plugin's lines on every layer of the page (`everyOwnLine` in plan.ts), all taken away.
 */
export type RequestBody =
  | {kind: 'line'; line: PageLine; options: LineOptions; cuts?: number[]}
  | {kind: 'grid'; across: number; down: number; options: LineOptions}
  | {kind: 'layout'; layout: LayoutId; options: LineOptions}
  | {kind: 'merge'; options: LineOptions}
  | {kind: 'remove'; side?: Side}
  | {kind: 'add'; side: Side; options: LineOptions}
  | {kind: 'style'; style: BorderStyle; line?: HeldRef; facing?: Point}
  | {kind: 'move'; side: Side; distance: number | 'edge'}
  | {kind: 'slant'; side: Side; line: PageLine; options: LineOptions; outer?: true}
  | {kind: 'clear'; layerIds: number[]; across: AcrossChoice; counts: number[]}
  | {kind: 'start'; lines: PageLines | null};

/** A request as a page hands it over: its panels are the page points of the selection. */
export type RequestDraft = RequestBody & {panels: Point[]};
/** A request in the plan. Its `id` stays the same when requests before it go. */
export type Request = RequestBody & {id: number; panels: PanelRef[]};

/** The Grid or the layout a request holds, as `planSplit` takes it; null for the other kinds. */
export function splitWayOf(r: RequestBody): EvenWay | null {
  switch (r.kind) {
    case 'grid':
      return {kind: 'grid', across: r.across, down: r.down};
    case 'layout':
      return {kind: 'layout', layout: r.layout};
    default:
      return null;
  }
}

// ---- The plan -------------------------------------------------------------------------------------------------------

/**
 * The page the plan is worked out on: its walls without the planned lines, this plugin's lines on it, the template's ink
 * (`PlanContext`), its size and the four margins. `countClear` counts the items a clear removes in a region, with the page's
 * items as they were last read; null when it cannot tell.
 */
export type PlanPage = {
  walls: CellGrid;
  lines: PageLines | null;
  ink?: InkPixels | null;
  size: Size;
  margin: Margins;
  countClear?: (region: CellGrid, layerIds: number[], across: AcrossChoice) => number | null;
  planOn?: PlanOn;
  /** The Gaps value of the moment, which the sides of a spot follow; left out, the start gaps. */
  spotGaps?: () => Gaps;
  /** The shapes of panels without a border that the page's mark holds (`src/shapeMark.ts`); left out, none. */
  shapes?: KeptShape[];
};

/**
 * What the plan is worked out on (FEAT-0011). 'cells' is the way the plugin has always worked: the page's 4 px cells are
 * built again after each step and the panels are found on them. 'outlines' keeps each panel as an outline and works each
 * change out on those. A page without `planOn` is worked out on cells.
 */
export type PlanOn = 'cells' | 'outlines';

/**
 * The parts of the planning that can be worked out on outlines: 'taps' is the panel and the border under a tap, the
 * selection and whether a held border may slant; the others are the kinds of request. 'start' plans on cells still, but
 * the kept panels go on after it from an empty page. Clear always counts on cells.
 */
export type OutlineWork = 'taps' | Exclude<Request['kind'], 'clear'>;

/**
 * The parts that are worked out on outlines when a page asks for it. Each step of FEAT-0011 adds the part it finished; a
 * part not in the list runs on cells on every page. The comparison test (`__tests__/planBothWays.test.ts`) works each
 * plan out both ways and fails when the answers differ.
 */
const ON_OUTLINES: ReadonlySet<OutlineWork> = new Set<OutlineWork>(['taps', 'line', 'grid', 'layout', 'start', 'remove', 'style', 'merge', 'move', 'slant']);

/** True when this part of the planning is worked out on outlines for this page; false sends it to the cells. */
export function onOutlines(page: PlanPage, work: OutlineWork): boolean {
  return page.planOn === 'outlines' && ON_OUTLINES.has(work);
}

/**
 * The parts whose walls are made from the walls before (`src/stepWalls.ts`, TASK-0081) when a page asks for outlines.
 * This is still planning on cells: the walls of a step are a copy of walls worked out before, with only the cells
 * where the lines differ painted again, and they equal walls painted whole cell for cell. The taps worked out on
 * outlines read their walls the same way.
 */
const WALLS_FROM_BEFORE: ReadonlySet<OutlineWork> = new Set<OutlineWork>(['line', 'grid', 'layout']);

/** True when the walls this part of the planning reads are made from the walls before, for this page. */
export function wallsFromBefore(page: PlanPage, work: OutlineWork): boolean {
  return page.planOn === 'outlines' && (WALLS_FROM_BEFORE.has(work) || ON_OUTLINES.has(work));
}

/** A panel that a request left as it was, with the reason: its place among the request's panels, its tap and the sentence. */
export type Refusal = {panel: number; point: Point; message: string};

/** What a planner tells besides its change, for the message line and the device log. */
export type PlanReport = {fallbackPx?: number; slanted?: number; slantedGaps?: number; ends?: [Point, Point]; borders?: [BorderStretch, BorderStretch]};

/**
 * A request and what came out of it. `panels` are the panels it worked on, in the order of the request's own; `across` is
 * the panel on the other side of a moved border. `changes` is empty when the request holds but there is nothing to draw,
 * such as a border style the borders already have.
 */
export type Step = {request: Request; panels: SelectedPanel[]; across: SelectedPanel | null; more?: SelectedPanel[]; changes: PlannedChange[]; refused: Refusal[]; message: string; report: PlanReport};

export type Plan = {page: PlanPage; steps: Step[]; nextId: number};

/** A plan with nothing asked yet. */
export function emptyPlan(page: PlanPage): Plan {
  return {page, steps: [], nextId: 1};
}

/** True when the plan holds a Start again: the page is planned empty, and nothing has to be ticked under Panel layers (TASK-0062). */
export function startsAgain(plan: Plan | null | undefined): boolean {
  return !!plan && plan.steps.some(s => s.request.kind === 'start');
}

const flat = new WeakMap<Plan, PlannedChange[]>();
/** The finished changes of the plan, oldest first: what `wallsWithPlan`, the picture and Draw take. The same list each time. */
export function planChanges(plan: Plan): PlannedChange[] {
  const known = flat.get(plan);
  if (known) {
    return known;
  }
  const out = plan.steps.flatMap(s => s.changes);
  flat.set(plan, out);
  return out;
}

/** The walls after a step and the pieces it made, kept with the step. Steps before a changed request are shared, so these stay. */
type Kept = {walls?: CellGrid; pieces?: Piece[]; ways?: (WayLines | null)[]; border?: DrawnBorder | null; state?: CutState | null; measured?: CutState | null; why?: string; later?: () => {state: CutState | null; reason: string}};
const kept = new WeakMap<Step, Kept>();
function keptOf(step: Step): Kept {
  const known = kept.get(step) ?? {};
  kept.set(step, known);
  return known;
}

/** The walls after the step at this index; the page's own walls before the first one. Built once per step that changes lines. */
function wallsAfter(page: PlanPage, steps: Step[], index: number): CellGrid {
  let i = index;
  while (i >= 0 && steps[i].changes.every(c => c.kind === 'clear')) {
    i--;
  }
  if (i < 0) {
    return page.walls;
  }
  const memory = keptOf(steps[i]);
  if (!memory.walls) {
    const changes = steps.slice(0, i + 1).flatMap(s => s.changes);
    if (wallsFromBefore(page, steps[i].request.kind as OutlineWork)) {
      memory.walls = withWallsMaker(makerOf(page), () => wallsWithPlan(page.walls, changes, page.lines));
      stepWallsOf(page).keep(changes, memory.walls);
    } else {
      memory.walls = wallsWithPlan(page.walls, changes, page.lines);
      if (page.planOn === 'outlines') {
        stepWallsOf(page).keep(changes, memory.walls, true);
      }
    }
  }
  return memory.walls;
}

/** The walls maker of each page (`src/stepWalls.ts`): the walls after a step start from walls worked out before. */
const stepWallsKept = new WeakMap<PlanPage, StepWalls>();
function stepWallsOf(page: PlanPage): StepWalls {
  let known = stepWallsKept.get(page);
  if (!known) {
    known = stepWallsFor(page.walls, page.lines ?? null);
    stepWallsKept.set(page, known);
  }
  return known;
}

/** Runs work that reads the walls with the plan through the walls maker, when this kind of work makes its walls from the walls before. */
function onWalls<T>(page: PlanPage, work: OutlineWork, run: () => T): T {
  return wallsFromBefore(page, work) ? withWallsMaker(makerOf(page), run) : run();
}

/** The walls maker that `wallsWithPlan` uses while a request whose walls are made from the walls before is worked out. */
function makerOf(page: PlanPage): Parameters<typeof withWallsMaker>[0] {
  return {root: page.walls, page: page.lines ?? null, make: stepWallsOf(page).walls};
}

/** The walls with every planned line: each tap and each planner finds its panels on these. */
export function planWalls(plan: Plan): CellGrid {
  return wallsAfter(plan.page, plan.steps, plan.steps.length - 1);
}

/**
 * The planned clears counted again on another reading of the page (TASK-0065): a line on a ticked layer is a panel edge and
 * stays, so other ticks can change how many items a clear removes. Each is counted in the panel Draw will find for it
 * (`clearPanels`). A clear keeps its number when no panel is found for it now, or when the page's items were not read.
 * The same list of steps when no number changes.
 */
function countedSteps(plan: Plan, page: PlanPage): Step[] {
  const {steps} = plan;
  const {countClear} = page;
  if (!countClear || !steps.some(s => s.request.kind === 'clear')) {
    return steps;
  }
  const panels = clearPanels(page.walls, page.size, page.margin, planChanges(plan), page.lines);
  let next = 0;
  let same = true;
  const out = steps.map(step => {
    const {request} = step;
    if (request.kind !== 'clear') {
      return step;
    }
    const changes = (step.changes as ClearChange[]).map(c => {
      const panel = panels[next++];
      const count = panel ? countClear(panel.region, c.layerIds, c.across) ?? c.count : c.count;
      return count === c.count ? c : {...c, count};
    });
    if (changes.every((c, i) => c === step.changes[i])) {
      return step;
    }
    same = false;
    return {...step, request: {...request, counts: changes.map(c => c.count)}, changes};
  });
  return same ? steps : out;
}

/**
 * The plan on another reading of the page: other ticks under Panel layers, or other margins. The finished lines stay as
 * they are, as they always did; the walls are built again when they are next asked for, and the planned clears are counted
 * again (`countedSteps`). A later change to a request works the requests from there on out on the new page.
 */
export function withPage(plan: Plan, page: PlanPage): Plan {
  const p = plan.page;
  if (p === page) {
    return plan;
  }
  const same = p.walls === page.walls && p.lines === page.lines && p.ink === page.ink && p.planOn === page.planOn;
  const steps = countedSteps(plan, page);
  const next = {...plan, page, steps: same ? steps : steps.map(s => ({...s}))};
  if (steps === plan.steps) {
    // The same list, so nothing that depends only on the finished changes is worked out again.
    flat.set(next, planChanges(plan));
  }
  return next;
}

// ---- The spaces of a page -------------------------------------------------------------------------------------------

/** The spaces between the walls: a number for each cell, 0 on a wall, and how many cells each number has. */
type Spaces = {label: Int32Array; count: number[]};
const knownSpaces = new WeakMap<CellGrid, Spaces>();

/**
 * Every space on the page in one pass, side to side as the panel search joins cells. It tells which space a cell lies in,
 * so the pieces of a request are numbered without a panel search for each.
 */
function spacesOf(walls: CellGrid): Spaces {
  const known = knownSpaces.get(walls);
  if (known) {
    return known;
  }
  const {cols, rows, cells} = walls;
  const parent: number[] = [0];
  const root = (i: number): number => {
    let r = i;
    while (parent[r] !== r) {
      r = parent[r];
    }
    while (parent[i] !== r) {
      [parent[i], i] = [r, parent[i]];
    }
    return r;
  };
  type Run = {from: number; to: number; id: number};
  const byRow: Run[][] = [];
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
      runs.push({from, to, id});
      while (k < above.length && above[k].to < from) {
        k++;
      }
      for (let m = k; m < above.length && above[m].from <= to; m++) {
        parent[root(id)] = root(above[m].id);
      }
      from = wall < 0 ? -1 : row.indexOf(0, wall);
    }
    byRow.push(runs);
    above = runs;
  }
  const label = new Int32Array(cols * rows);
  const count: number[] = new Array(parent.length).fill(0);
  byRow.forEach((runs, r) =>
    runs.forEach(run => {
      const id = root(run.id);
      label.fill(id, r * cols + run.from, r * cols + run.to + 1);
      count[id] += run.to - run.from + 1;
    }),
  );
  const out = {label, count};
  knownSpaces.set(walls, out);
  return out;
}

/** The columns and rows of cells a page rectangle covers, kept on the grid. */
function cellsOf(grid: CellGrid, b: Rect): {c0: number; c1: number; r0: number; r1: number} {
  const {cols, rows, cell} = grid;
  return {
    c0: Math.max(0, Math.floor(b.left / cell)),
    c1: Math.min(cols - 1, Math.ceil(b.right / cell) - 1),
    r0: Math.max(0, Math.floor(b.top / cell)),
    r1: Math.min(rows - 1, Math.ceil(b.bottom / cell) - 1),
  };
}

/** The space that holds most of a panel's cells, or 0. The ink inside a panel does not count. */
function mainSpace(spaces: Spaces, panel: SelectedPanel): number {
  const {region, bounds} = panel;
  const {c0, c1, r0, r1} = cellsOf(region, bounds);
  const tally = new Map<number, number>();
  for (let r = r0; r <= r1; r++) {
    for (let i = r * region.cols + c0; i <= r * region.cols + c1; i++) {
      if (region.cells[i] === 1 && spaces.label[i] !== 0) {
        tally.set(spaces.label[i], (tally.get(spaces.label[i]) ?? 0) + 1);
      }
    }
  }
  return [...tally].reduce((best, t) => (t[1] > best[1] ? t : best), [0, 0])[0];
}

/** The space at one of these points that has the most cells, and that point; null when they all lie on walls. So a small shape drawn at one of them does not count. */
function spaceAt(walls: CellGrid, spaces: Spaces, points: Point[]): {space: number; at: Point} | null {
  let best: {space: number; at: Point} | null = null;
  for (const p of points) {
    const c = cellOf(walls, p);
    const id = c ? spaces.label[c.row * walls.cols + c.col] : 0;
    if (id !== 0 && (!best || spaces.count[id] > spaces.count[best.space])) {
      best = {space: id, at: p};
    }
  }
  return best;
}

/**
 * `deepPoint` of a region whose cells fill a box exactly (TASK-0085), with no cell visited. A cell inside the box lies one
 * more than its fewest steps to the box's edge from the cells outside, so the deepest cells form a box in the middle; of
 * those, the one nearest the middle of `bounds` wins, and on a tie the first that `deepPoint` meets (from the last row and
 * the last column back).
 */
export function deepPointOfBox(grid: CellGrid, bounds: Rect, box: RegionBox): Point | null {
  const {cell} = grid;
  const {c0, c1, r0, r1} = cellsOf(grid, bounds);
  if (c1 - c0 + 3 < 3 || r1 - r0 + 3 < 3) {
    return null;
  }
  const [a0, a1, b0, b1] = [Math.max(c0, box.c0), Math.min(c1, box.c1), Math.max(r0, box.r0), Math.min(r1, box.r1)];
  if (a0 > a1 || b0 > b1) {
    return null;
  }
  const k = Math.min(Math.floor((a1 - a0) / 2), Math.floor((b1 - b0) / 2));
  let best: {c: number; r: number; off: number} | null = null;
  for (let r = b1 - k; r >= b0 + k; r--) {
    for (let c = a1 - k; c >= a0 + k; c--) {
      const off = Math.abs(c - (c0 + c1) / 2) + Math.abs(r - (r0 + r1) / 2);
      if (!best || off < best.off) {
        best = {c, r, off};
      }
    }
  }
  return best && {x: (best.c + 0.5) * cell, y: (best.r + 0.5) * cell};
}

/** The runs of a sorted list of first and last columns that lie in both lists, as one sorted list. */
function bothRuns(p: number[], q: number[]): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < p.length && j < q.length) {
    const a = Math.max(p[i], q[j]);
    const b = Math.min(p[i + 1], q[j + 1]);
    if (a <= b) {
      out.push(a, b);
    }
    if (p[i + 1] < q[j + 1]) {
      i += 2;
    } else {
      j += 2;
    }
  }
  return out;
}

/**
 * `deepPoint` of a region read from its runs (TASK-0085, sixth round), with no cell visited. A cell lies k steps deep
 * when the square of cells k - 1 round it is all inside, so the cells k + 1 deep are those k deep whose eight neighbours
 * are k deep too: on each row, the runs the row and the rows above and below share, each one cell shorter at both ends.
 * The deepest cells are the last that are left; of those, the one nearest the middle of `bounds` wins, and on a tie the
 * first that `deepPoint` meets (from the last row and the last column back).
 */
export function deepPointOfRuns(grid: CellGrid, bounds: Rect, rr: RegionRuns): Point | null {
  const {cell} = grid;
  const {c0, c1, r0, r1} = cellsOf(grid, bounds);
  if (c1 - c0 + 3 < 3 || r1 - r0 + 3 < 3) {
    return null;
  }
  const h = r1 - r0 + 1;
  let level: number[][] = [];
  let any = false;
  for (let r = r0; r <= r1; r++) {
    const row: number[] = [];
    eachRun(rr, r, c0, c1, (a, b) => row.push(a, b));
    level.push(row);
    any = any || row.length > 0;
  }
  if (!any) {
    return null;
  }
  if (level.every(row => row.length <= 2)) {
    return deepPointOfOneRuns(level, r0, c0, c1, r1, cell);
  }
  for (;;) {
    const next: number[][] = [];
    let found = false;
    for (let i = 0; i < h; i++) {
      const row: number[] = [];
      if (i > 0 && i < h - 1 && level[i].length > 0) {
        const shared = bothRuns(bothRuns(level[i - 1], level[i]), level[i + 1]);
        for (let k = 0; k < shared.length; k += 2) {
          if (shared[k] + 1 <= shared[k + 1] - 1) {
            row.push(shared[k] + 1, shared[k + 1] - 1);
          }
        }
      }
      next.push(row);
      found = found || row.length > 0;
    }
    if (!found) {
      break;
    }
    level = next;
  }
  const cm = (c0 + c1) / 2;
  const rm = (r0 + r1) / 2;
  let best: {c: number; r: number; off: number} | null = null;
  for (let r = r1; r >= r0; r--) {
    const row = level[r - r0];
    for (let k = row.length - 2; k >= 0; k -= 2) {
      const c = Math.min(row[k + 1], Math.max(row[k], Math.ceil(cm)));
      const off = Math.abs(c - cm) + Math.abs(r - rm);
      if (!best || off < best.off) {
        best = {c, r, off};
      }
    }
  }
  return best && {x: (best.c + 0.5) * cell, y: (best.r + 0.5) * cell};
}

/**
 * `deepPointOfRuns` for a region of at most one run on each row, such as a panel with a slanted side (TASK-0085, tenth
 * round). Each step of `deepPointOfRuns` keeps on a row what it shares with the rows above and below, one cell shorter at
 * both ends, so after d steps a row keeps the columns that the rows d above to d below all hold, d cells in from both ends.
 * The deepest d is found by halving, with the largest first column and the smallest last column over any stretch of rows
 * read from two tables, so no step is walked one at a time.
 */
function deepPointOfOneRuns(level: number[][], r0: number, c0: number, c1: number, r1: number, cell: number): Point | null {
  const h = level.length;
  const EMPTY = 2 ** 30;
  // A row with no run starts after it ends, so any stretch of rows that holds it keeps nothing.
  const lo = Int32Array.from(level, row => (row.length > 0 ? row[0] : EMPTY));
  const hi = Int32Array.from(level, row => (row.length > 0 ? row[1] : -EMPTY));
  // most[j][i] and least[j][i]: the largest first column and the smallest last column of the 2^j rows from row i.
  const most: Int32Array[] = [lo];
  const least: Int32Array[] = [hi];
  for (let j = 1; 2 ** j <= h; j++) {
    const [m0, l0] = [most[j - 1], least[j - 1]];
    const half = 2 ** (j - 1);
    const n = h - 2 ** j + 1;
    const [m, l] = [new Int32Array(n), new Int32Array(n)];
    for (let i = 0; i < n; i++) {
      m[i] = Math.max(m0[i], m0[i + half]);
      l[i] = Math.min(l0[i], l0[i + half]);
    }
    most.push(m);
    least.push(l);
  }
  /** The columns row i keeps after d steps, as [first, last]; first > last when it keeps none. */
  const keptOn = (i: number, d: number): [number, number] => {
    if (i - d < 0 || i + d > h - 1) {
      return [1, 0];
    }
    const n = 2 * d + 1;
    const j = Math.floor(Math.log2(n));
    const [a, b] = [i - d, i + d - 2 ** j + 1];
    return [Math.max(most[j][a], most[j][b]) + d, Math.min(least[j][a], least[j][b]) - d];
  };
  const anyKept = (d: number): boolean => {
    for (let i = d; i < h - d; i++) {
      const [a, b] = keptOn(i, d);
      if (a <= b) {
        return true;
      }
    }
    return false;
  };
  // Some row keeps a run after no step; the deepest d is the last that keeps one, and every d before it keeps one too.
  let [good, bad] = [0, Math.floor((h - 1) / 2) + 1];
  while (bad - good > 1) {
    const d = Math.floor((good + bad) / 2);
    if (anyKept(d)) {
      good = d;
    } else {
      bad = d;
    }
  }
  const cm = (c0 + c1) / 2;
  const rm = (r0 + r1) / 2;
  let best: {c: number; r: number; off: number} | null = null;
  for (let r = r1; r >= r0; r--) {
    const [a, b] = keptOn(r - r0, good);
    if (a > b) {
      continue;
    }
    const c = Math.min(b, Math.max(a, Math.ceil(cm)));
    const off = Math.abs(c - cm) + Math.abs(r - rm);
    if (!best || off < best.off) {
      best = {c, r, off};
    }
  }
  return best && {x: (best.c + 0.5) * cell, y: (best.r + 0.5) * cell};
}

/** The cell of a set that lies farthest from every cell outside it, as a page point; the one nearest the middle when several do. */
export function deepPoint(grid: CellGrid, bounds: Rect, inside: (i: number) => boolean): Point | null {
  const {cols, cell} = grid;
  const {c0, c1, r0, r1} = cellsOf(grid, bounds);
  const w = c1 - c0 + 3;
  const h = r1 - r0 + 3;
  if (w < 3 || h < 3) {
    return null;
  }
  const far = new Int32Array(w * h);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const i = (r - r0 + 1) * w + c - c0 + 1;
      far[i] = inside(r * cols + c) ? 1 + Math.min(far[i - 1], far[i - w], far[i - w - 1], far[i - w + 1]) : 0;
    }
  }
  let best: {c: number; r: number; far: number; off: number} | null = null;
  for (let r = r1; r >= r0; r--) {
    for (let c = c1; c >= c0; c--) {
      const i = (r - r0 + 1) * w + c - c0 + 1;
      if (far[i] === 0) {
        continue;
      }
      far[i] = Math.min(far[i], 1 + Math.min(far[i + 1], far[i + w], far[i + w - 1], far[i + w + 1]));
      const off = Math.abs(c - (c0 + c1) / 2) + Math.abs(r - (r0 + r1) / 2);
      if (!best || far[i] > best.far || (far[i] === best.far && off < best.off)) {
        best = {c, r, far: far[i], off};
      }
    }
  }
  return best ? {x: (best.c + 0.5) * cell, y: (best.r + 0.5) * cell} : null;
}

// ---- The pieces a request made --------------------------------------------------------------------------------------

/** One panel a request made: which of its panels it came from, its number in reading order, its space on the walls after it and a point in that space. */
type Piece = {panel: number; piece: number; space: number; at: Point; whole?: true};

const between = (a: number, b: number, share: number) => a + (b - a) * share;

/**
 * The first and last page coordinate of a region along one row (`across` false) or column of cells through a page point.
 * Null when the region has no cell there.
 */
function extent(panel: SelectedPanel, p: Point, column: boolean): [number, number] | null {
  const {region, bounds} = panel;
  const {cols, cell} = region;
  const {c0, c1, r0, r1} = cellsOf(region, bounds);
  const c = Math.min(c1, Math.max(c0, Math.floor(p.x / cell)));
  const r = Math.min(r1, Math.max(r0, Math.floor(p.y / cell)));
  const [lo, hi] = column ? [r0, r1] : [c0, c1];
  const on = (k: number) => region.cells[column ? k * cols + c : r * cols + k] === 1;
  let first = lo;
  let last = hi;
  while (first <= hi && !on(first)) {
    first++;
  }
  while (last >= lo && !on(last)) {
    last--;
  }
  return first > last ? null : [first * cell, (last + 1) * cell];
}

/** The page point at these shares (0 to 1) of a panel's width and height, measured along the panel itself, so a slanted side counts. */
function pointIn(panel: SelectedPanel, u: number, v: number): Point {
  const b = panel.bounds;
  let p = {x: between(b.left, b.right, u), y: between(b.top, b.bottom, v)};
  for (let i = 0; i < 3; i++) {
    const row = extent(panel, p, false);
    p = row ? {x: between(row[0], row[1], u), y: p.y} : p;
    const col = extent(panel, p, true);
    p = col ? {x: p.x, y: between(col[0], col[1], v)} : p;
  }
  return p;
}

/** The middle and four points around it of a piece, given as a rectangle of shares of the panel. */
function samples(panel: SelectedPanel, piece: Rect): Point[] {
  const at = (u: number, v: number) => pointIn(panel, between(piece.left, piece.right, u), between(piece.top, piece.bottom, v));
  return [at(0.5, 0.5), at(0.3, 0.5), at(0.7, 0.5), at(0.5, 0.3), at(0.5, 0.7)];
}

/** The pieces of a panel cut by Grid or a layout, as shares of the panel, in reading order. */
function waySharesOf(panel: SelectedPanel, way: EvenWay, options: LineOptions): Rect[] {
  const b = panel.bounds;
  // The panel's cells stop at the inside of its borders. A panel of the least size only fits when the borders are added.
  const wide = {left: b.left - 8, top: b.top - 8, right: b.right + 8, bottom: b.bottom + 8};
  const share = (r: Rect): Rect => ({
    left: (r.left - b.left) / (b.right - b.left),
    top: (r.top - b.top) / (b.bottom - b.top),
    right: (r.right - b.left) / (b.right - b.left),
    bottom: (r.bottom - b.top) / (b.bottom - b.top),
  });
  return (newPanels(b, way, options.gaps) ?? newPanels(wide, way, options.gaps) ?? []).map(share);
}

/**
 * The two sides of a page line in one panel, as points. `only` is there when the line passes beside the panel: the number of
 * the side the whole panel lies on.
 */
function lineSides(panel: SelectedPanel, line: PageLine, gap: number): {sides: [Point[], Point[]]; only: 1 | 2 | null} {
  const upright = line.direction === 'sideBySide';
  const {a, b} = line;
  const run = upright ? b.y - a.y : b.x - a.x;
  const middle = pointIn(panel, 0.5, 0.5);
  const at = (share: number): {along: number; place: number; lo: number; hi: number} => {
    const p = upright ? {x: middle.x, y: between(panel.bounds.top, panel.bounds.bottom, share)} : {x: between(panel.bounds.left, panel.bounds.right, share), y: middle.y};
    const along = upright ? p.y : p.x;
    const t = run === 0 ? 0 : (along - (upright ? a.y : a.x)) / run;
    const [lo, hi] = extent(panel, p, !upright) ?? (upright ? [panel.bounds.left, panel.bounds.right] : [panel.bounds.top, panel.bounds.bottom]);
    return {along, place: upright ? between(a.x, b.x, t) : between(a.y, b.y, t), lo, hi};
  };
  const point = (along: number, across: number): Point => (upright ? {x: across, y: along} : {x: along, y: across});
  const sides: [Point[], Point[]] = [[], []];
  for (const share of [0.5, 0.35, 0.65]) {
    const {along, place, lo, hi} = at(share);
    if (place - gap / 2 > lo && place + gap / 2 < hi) {
      sides[0].push(point(along, (lo + place - gap / 2) / 2));
      sides[1].push(point(along, (place + gap / 2 + hi) / 2));
    }
  }
  const mid = at(0.5);
  return {sides, only: mid.place <= mid.lo ? 2 : mid.place >= mid.hi ? 1 : null};
}

/** Two panels beside a border as one region, to look for the panels on both sides of the border's new place. */
function together(p: SelectedPanel, q: SelectedPanel): SelectedPanel {
  const [a, b] = [p.bounds, q.bounds];
  const bounds = {left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom)};
  return {...p, bounds, rects: [...p.rects, ...q.rects], region: {...p.region, cells: p.region.cells.map((v, i) => (v || q.region.cells[i] ? 1 : 0))}};
}

/**
 * The panels a step made, each with its number, on the walls after it. A split numbers the pieces of each panel in reading
 * order; a merge makes one; Remove leaves what is there when the borders are gone; a moved border makes the panel (1) and
 * the panel across it (2), and so does a border with another slant. Border style and Clear make none: their panels keep the name they had.
 */
function piecesOf(page: PlanPage, steps: Step[], index: number): Piece[] {
  const step = steps[index];
  const memory = keptOf(step);
  if (!memory.pieces) {
    memory.pieces = findPieces(page, steps, index);
  }
  return memory.pieces;
}

/**
 * The points that name a panel after its border moved (`findPieces`): three along the middle of the panel, shifted by half
 * the move, where the middle of the panel goes; not shifted for a border pushed to the edge of the page.
 */
function movedPoints(r: Request & {kind: 'move'}, p: SelectedPanel): Point[] {
  const by = r.distance === 'edge' ? 0 : r.distance / 2;
  const level = r.side === 'top' || r.side === 'bottom';
  return [0.5, 0.3, 0.7].map(share => {
    const q = pointIn(p, level ? share : 0.5, level ? 0.5 : share);
    return level ? {x: q.x, y: q.y + by} : {x: q.x + by, y: q.y};
  });
}

function findPieces(page: PlanPage, steps: Step[], index: number): Piece[] {
  const {request: r, panels, across, changes} = steps[index];
  const change = changes[0];
  // A border moved back to where it was draws nothing, and its two panels keep their names.
  const back = r.kind === 'move' && !change;
  if ((!change && !back) || change?.kind === 'clear' || r.kind === 'style' || r.kind === 'add' || r.kind === 'start' || r.kind === 'clear') {
    return [];
  }
  const walls = wallsAfter(page, steps, index);
  const spaces = spacesOf(walls);
  const at = (panel: number, piece: number, points: Point[], whole = false): Piece[] => {
    const found = spaceAt(walls, spaces, points);
    return found ? [{panel, piece, ...found, ...(whole ? {whole: true as const} : {})}] : [];
  };
  const deepIn = deepOf;
  switch (r.kind) {
    case 'line':
      return panels.flatMap((panel, i) => {
        const {sides, only} = lineSides(panel, r.line, r.options.gaps[r.line.direction]);
        if (change.points.includes(panel.point)) {
          return [...at(i, 1, sides[0]), ...at(i, 2, sides[1])];
        }
        return only ? at(i, only, deepIn(panel), true) : [];
      });
    case 'grid':
    case 'layout':
      return panels.flatMap((panel, i) => {
        if (!change.points.includes(panel.point)) {
          return [];
        }
        return waySharesOf(panel, splitWayOf(r) as EvenWay, r.options).flatMap((piece, k) => at(i, k + 1, samples(panel, piece)));
      });
    case 'merge':
      return at(0, 1, panels.flatMap(deepIn));
    case 'remove':
      // One side taken off makes no panel; a panel it left closed is as it was and keeps its name, as on outlines (TASK-0109).
      return r.side ? [] : panels.flatMap((panel, i) => at(i, 1, deepIn(panel)));
    case 'move': {
      const first = panels.findIndex(p => !p.emptyPage);
      // With several panels on a side they are the pieces 3 and on (TASK-0173).
      return [...at(first, 1, movedPoints(r, panels[first])), ...[...(across ? [across] : []), ...(steps[index].more ?? [])].flatMap((p, i) => at(first, 2 + i, movedPoints(r, p)))];
    }
    case 'slant': {
      if (!across) {
        return [];
      }
      const {sides} = lineSides(together(panels[0], across), r.line, r.options.gaps[r.line.direction]);
      const [low, high] = r.side === 'left' || r.side === 'top' ? [2, 1] : [1, 2];
      return [...at(0, low, sides[0]), ...at(0, high, sides[1])];
    }
  }
}

/**
 * The pieces a line, Grid or Layout made, as `findPieces` finds them, each by its panel and the sample point it is found
 * at, worked out on the step's kept state with no walls painted (TASK-0081). Only the selection after the step reads them;
 * the names of the pieces still come from `piecesOf`. Null when the step kept no state or the outlines cannot tell.
 */
function madeOnOutlines(page: PlanPage, steps: Step[], index: number): {panel: number; at: Point}[] | null {
  const {request: r, panels, changes} = steps[index];
  const state = keptOf(steps[index]).state;
  const change = changes[0];
  if (!state || !change || change.kind === 'clear' || !onOutlines(page, r.kind as OutlineWork)) {
    return null;
  }
  const at = (panel: number, points: Point[]) => {
    const found = keptSpaceAt(state, points);
    return found ? [{panel, at: found}] : [];
  };
  try {
    if (r.kind === 'line') {
      return panels.flatMap((panel, i) => {
        if (!change.points.includes(panel.point)) {
          // A panel the line passes beside: `findPieces` takes the deepest point of its cells before the line.
          return lineSides(panel, r.line, r.options.gaps[r.line.direction]).only ? at(i, deepOf(panel)) : [];
        }
        const {sides} = lineSides(panel, r.line, r.options.gaps[r.line.direction]);
        return [...at(i, sides[0]), ...at(i, sides[1])];
      });
    }
    if (r.kind === 'grid' || r.kind === 'layout') {
      return panels.flatMap((panel, i) => (change.points.includes(panel.point) ? waySharesOf(panel, splitWayOf(r) as EvenWay, r.options).flatMap(piece => at(i, samples(panel, piece))) : []));
    }
    return null;
  } catch (e) {
    if (e instanceof OnCells) {
      countFallback(e.kind);
      return null;
    }
    throw e;
  }
}

/** The deepest point of a panel's cells (`deepPoint`), worked out once for each region. */
function deepOf(p: SelectedPanel): Point[] {
  let deep = deepPoints.get(p.region);
  if (deep === undefined) {
    // A region whose runs fill one box needs no cell visited (TASK-0085, sixth round): the Merge's panels are often such.
    const box = boxOf(p.region) ?? boxOfRuns(runsOf(p.region));
    deep = box ? deepPointOfBox(p.region, p.bounds, box) : deepPointOfRuns(p.region, p.bounds, runsOf(p.region));    deepPoints.set(p.region, deep);
  }
  return deep ? [deep] : [];
}
const deepPoints = new WeakMap<CellGrid, Point | null>();

/**
 * The name of a panel found on the cells, from the kept panel at its point when that one has exactly the same cells and a
 * name the kept panels can tell; null otherwise.
 */
function keptNameOf(state: CutState, page: PlanPage, panel: SelectedPanel): PanelRef | null {
  let there: SelectedPanel | null;
  try {
    there = selectedAt(state, page, panel.point);
  } catch (e) {
    if (e instanceof OnCells) {
      return null;
    }
    throw e;
  }
  const k = there && keptRectOf(there);
  if (!there || !k || k.unnamed || there.emptyPage || !sameRuns(runsOf(there.region), runsOf(panel.region))) {
    return null;
  }
  const {point} = panel;
  return k.origin ? {kind: 'piece', request: k.origin.request, panel: k.origin.panel, piece: k.origin.piece, point} : {kind: 'page', point};
}

/** True when two regions have the same runs of cells on every row. */
function sameRuns(a: RegionRuns, b: RegionRuns): boolean {
  if (a.start.length !== b.start.length || a.runs.length !== b.runs.length) {
    return false;
  }
  for (let i = 0; i < a.start.length; i++) {
    if (a.start[i] !== b.start[i]) {
      return false;
    }
  }
  for (let i = 0; i < a.runs.length; i++) {
    if (a.runs[i] !== b.runs[i]) {
      return false;
    }
  }
  return true;
}

/** The name of a panel of the plan now: the newest request that made it, else its point on the page, or the area inside the margins. */
function nameOf(plan: Plan, panel: SelectedPanel): PanelRef {
  const {page, steps} = plan;
  const {point} = panel;
  if (panel.spot) {
    return {kind: 'spot', point, gaps: panel.spot};
  }
  if (panel.emptyPage) {
    return {kind: 'margins', point};
  }
  // A kept panel knows the request whose cut made it, which is the newest request that made a piece there.
  const state = stateNow(plan);
  const keptPanel = state && keptRectOf(panel);
  // A panel measured on the walls of a step on the cells may have a name the kept panels cannot tell (`unnamed`).
  if (keptPanel && !keptPanel.unnamed) {
    const {origin} = keptPanel;
    return origin ? {kind: 'piece', request: origin.request, panel: origin.panel, piece: origin.piece, point} : {kind: 'page', point};
  }
  if (state) {
    // A panel found on the cells with exactly the cells of a kept panel has that panel's name (TASK-0085, sixth round):
    // the walls of the earlier steps need not be painted to tell it.
    const name = keptNameOf(state, page, panel);
    if (name) {
      return name;
    }
    countOnWallsAfter('the name of a panel');
  }
  for (let i = steps.length - 1; i >= 0; i--) {
    const {request} = steps[i];
    // After Start again no planned line is left, so every panel is a panel of the page again.
    if (request.kind === 'start') {
      break;
    }
    const pieces = piecesOf(page, steps, i);
    if (pieces.length === 0) {
      continue;
    }
    const space = mainSpace(spacesOf(wallsAfter(page, steps, i)), panel);
    const piece = pieces.find(p => p.space === space && !p.whole);
    if (piece) {
      return {kind: 'piece', request: request.id, panel: piece.panel, piece: piece.piece, point};
    }
  }
  return {kind: 'page', point};
}

/** The panel at a point when it is a real one, not the area inside the margins. */
function panelHere(page: PlanPage, walls: CellGrid, p: Point): SelectedPanel | null {
  const found = panelAtPoint(walls, page.size, page.margin, p);
  return 'kind' in found || found.emptyPage ? null : found;
}

/**
 * The panel a request meant, on the walls after these steps, or null when it is not there. The tap itself is used while it
 * still lies in that panel, so the change is the same as when it was planned; else a point deep inside the panel.
 */
function findPanelOf(page: PlanPage, steps: Step[], ref: PanelRef): SelectedPanel | null {
  const walls = wallsAfter(page, steps, steps.length - 1);
  if (ref.kind === 'spot') {
    const found = spotOn(page, walls, steps.flatMap(s => s.changes), ref.point, ref.gaps);
    return found === 'slanted' ? null : found;
  }
  if (ref.kind === 'margins') {
    const area = insideMargin(page.size, page.margin);
    const middle = area && {x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2};
    return emptyPagePanel(walls, page.size, page.margin, ref.point) ?? (middle && emptyPagePanel(walls, page.size, page.margin, middle));
  }
  if (ref.kind === 'page') {
    return panelHere(page, walls, ref.point);
  }
  const index = steps.findIndex(s => s.request.id === ref.request);
  const piece = index < 0 ? undefined : piecesOf(page, steps, index).find(p => p.panel === ref.panel && p.piece === ref.piece);
  if (!piece) {
    return null;
  }
  const then = wallsAfter(page, steps, index);
  const spaces = spacesOf(then);
  const cell = cellOf(then, ref.point);
  const label = cell ? spaces.label[cell.row * then.cols + cell.col] : -1;
  if (label === piece.space || label === 0) {
    const found = panelHere(page, walls, ref.point);
    if (found && mainSpace(spaces, found) === piece.space) {
      return found;
    }
  }
  const whole = {left: 0, top: 0, right: page.size.width, bottom: page.size.height};
  const deep = deepPoint(walls, whole, i => spaces.label[i] === piece.space && walls.cells[i] === 0);
  return deep && panelHere(page, walls, deep);
}

// ---- Spots (TASK-0108) ----------------------------------------------------------------------------------------------

/** Whether closed panels cover a shape now, for each set of walls. */
const coveredShapes = new WeakMap<CellGrid, WeakMap<KeptShape, boolean>>();

/** True when closed panels hold half of a kept shape's samples or more: the shape is then not used (TASK-0117). */
function isCovered(page: PlanPage, walls: CellGrid, shape: KeptShape): boolean {
  let known = coveredShapes.get(walls);
  if (!known) {
    known = new WeakMap();
    coveredShapes.set(walls, known);
  }
  let out = known.get(shape);
  if (out === undefined) {
    const inside = shapeSamples(shape);
    out = !isNewPage(walls) && inside.filter(p => panelHere(page, walls, p) !== null).length * 2 > inside.length;
    known.set(shape, out);
  }
  return out;
}

/** The newest kept shape at a point that no closed panel covers, or null. */
function shapeInUse(page: PlanPage, walls: CellGrid, changes: PlannedChange[], p: Point): KeptShape | null {
  return keptShapes(changes, page.shapes).reverse().find(s => inShape(s, p) && !isCovered(page, walls, s)) ?? null;
}

/** The panels made of kept shapes, so one render gets the same panel objects. */
const shapePanels = new WeakMap<KeptShape, WeakMap<CellGrid, Map<string, SelectedPanel>>>();

function keptShapePanel(walls: CellGrid, shape: KeptShape, p: Point, gaps: Gaps): SelectedPanel {
  const onWallsOf = shapePanels.get(shape) ?? new WeakMap<CellGrid, Map<string, SelectedPanel>>();
  shapePanels.set(shape, onWallsOf);
  const known = onWallsOf.get(walls) ?? new Map<string, SelectedPanel>();
  onWallsOf.set(walls, known);
  const key = [p.x, p.y, gaps.sideBySide, gaps.stacked].join();
  const out = known.get(key) ?? {...shapePanel(walls, shape, p), spot: gaps};
  known.set(key, out);
  return out;
}

/** The kept shapes the picture outlines: those no closed panel covers. Walls are built only when a shape is kept. */
export function keptOutlinesShown(plan: Plan): KeptShape['corners'][] {
  return shapesToMark(plan).map(s => s.corners);
}

/** The shapes of the panels without a border after the plan, those a closed panel covers left out: what Draw's mark holds. */
export function shapesToMark(plan: Plan): KeptShape[] {
  const shapes = keptShapes(planChanges(plan), plan.page.shapes);
  if (shapes.length === 0) {
    return [];
  }
  const walls = planWalls(plan);
  return shapes.filter(s => !isCovered(plan.page, walls, s));
}

/** A panel as the white gaps see it: corners on the middle of the border, clockwise, and each side's width (`GapPanel`). */
const asGapPanel = (rect: Rect, widths: number[]): GapPanel => ({
  corners: [
    {x: rect.left, y: rect.top},
    {x: rect.right, y: rect.top},
    {x: rect.right, y: rect.bottom},
    {x: rect.left, y: rect.bottom},
  ],
  widths,
});

/** How far a panel without four straight sides is kept clear past its cells, when none of its lines tells its border's width. */
const OTHER_BORDER_PX = 12;
/** How far apart the places are where an empty spot is looked for. */
const SPOT_STEP_PX = 48;

function gapPanelsOf(k: KeptPanel): GapPanel[] {
  const s = k.sides;
  const width = (f: {found: boolean; thickness: number}) => (f.found ? f.thickness : 0);
  if (s.kind === 'rect') {
    return [asGapPanel(s.frame.rect, SIDES.map(side => width(s.frame.sides[side])))];
  }
  if (s.kind === 'quad') {
    return [{corners: s.quad.corners, widths: SIDES.map(side => width(s.quad.sides[side]))}];
  }
  // An L, say: its cells, grown by the width of its border.
  const grow = s.lines.length ? Math.max(...s.lines.map(l => l.widthPx)) : OTHER_BORDER_PX;
  return k.found.rects.map(r => asGapPanel({left: r.left - grow / 2, top: r.top - grow / 2, right: r.right + grow / 2, bottom: r.bottom + grow / 2}, [grow, grow, grow, grow]));
}

/** The closed panels of the plan that are large enough, as kept. */
function largePanels(plan: Plan): KeptPanel[] {
  const walls = planWalls(plan);
  const changes = planChanges(plan);
  const large = (b: Rect) => b.right - b.left >= MIN_PANEL_PX && b.bottom - b.top >= MIN_PANEL_PX;
  return (keptForSpot(plan, walls) ?? keptPanels(measureOutlines(walls, contextOf(plan.page, changes)))).filter(k => large(k.bounds));
}

/**
 * `whitePanels` without the empty places the spot rule finds, which take a search over the page: what the band and the
 * picture look in for old borders (TASK-0131), worked out while the page waits.
 */
export function planPanels(plan: Plan): GapPanel[] {
  const shapes = shapesToMark(plan).map(s => ({corners: s.corners, widths: SIDES.map(side => s.widths[side])}));
  return [...largePanels(plan).flatMap(gapPanelsOf), ...shapes];
}

/** True when every panel of the plan has four straight sides, so Draw can lay a line over each of them (TASK-0131). */
export function everySideKnown(plan: Plan): boolean {
  return largePanels(plan).every(k => k.sides.kind !== 'other');
}

/**
 * Every place of the plan that Draw keeps free of white (TASK-0121): the closed panels, the kept shapes of the panels
 * without a border, and the empty places the spot rule finds. Empty when the page holds no panel. It builds the walls and
 * may measure every panel, so it is for Draw and for the time the page waits, never for a tap.
 */
export function whitePanels(plan: Plan): GapPanel[] {
  const out = planPanels(plan);
  if (out.length === 0) {
    return out;
  }
  const {size, margin} = plan.page;
  const boxes = out.map(p => boundsOfPoints(p.corners));
  const covered = (p: Point) => boxes.some(b => p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom);
  for (let y = margin.top + SPOT_STEP_PX / 2; y < size.height - margin.bottom; y += SPOT_STEP_PX) {
    for (let x = margin.left + SPOT_STEP_PX / 2; x < size.width - margin.right; x += SPOT_STEP_PX) {
      const p = {x, y};
      if (covered(p)) {
        continue;
      }
      const spot = spotAt(plan, p);
      // A spot a slanted border refuses cannot be used, so it is no place.
      if (spot && spot !== 'slanted') {
        out.push(asGapPanel(spot.bounds, [0, 0, 0, 0]));
        boxes.push(spot.bounds);
      }
    }
  }
  return out;
}

/**
 * Every side with a border of every closed panel of the plan, as Draw with "Layer on top" covers it (TASK-0126). The panels
 * are those of `whitePanels`; the places without a border (kept shapes, spots) have no side here, and a panel without four
 * straight sides (an L, say) gives none. Like `whitePanels`, for Draw and for the time the page waits, never for a tap.
 */
/**
 * Every closed panel of the plan with its sides as measured: the one source for "Layer", which writes a line for each side
 * (`borderSides`), and for "Template", which paints them (`panel-picture.ts`). The area outside all panels can be among
 * them; it never has four straight sides. It builds the walls and may measure every panel.
 */
export function panelsAfter(plan: Plan): KeptPanel[] {
  const walls = planWalls(plan);
  return keptForSpot(plan, walls) ?? keptPanels(measureOutlines(walls, contextOf(plan.page, planChanges(plan))));
}

export function borderSides(plan: Plan): BorderSide[] {
  const panels = panelsAfter(plan);
  const ink = plan.page.ink;
  const out: BorderSide[] = [];
  for (const k of panels) {
    const s = k.sides;
    if (s.kind === 'other' || k.bounds.right - k.bounds.left < MIN_PANEL_PX || k.bounds.bottom - k.bounds.top < MIN_PANEL_PX) {
      continue;
    }
    const all: Record<Side, {centre: number; thickness: number; found: boolean; exact?: boolean}> =
      s.kind === 'rect'
        ? {top: s.sides.top.cut, right: s.sides.right.cut, bottom: s.sides.bottom.cut, left: s.sides.left.cut}
        : s.quad.sides;
    for (const side of SIDES) {
      const f = all[side];
      if (!f.found || f.thickness <= 0) {
        continue;
      }
      if (s.kind === 'quad' && s.quad.sides[side].slanted) {
        const q = s.quad.sides[side];
        const measured = {a: q.a, b: q.b, widthPx: q.thickness, exact: !!q.exact};
        out.push(q.own ? measured : slantOnInk(measured, ink));
        continue;
      }
      const level = side === 'top' || side === 'bottom';
      const [from, to] = level ? (['left', 'right'] as const) : (['top', 'bottom'] as const);
      const met = (n: Side) => (s.kind === 'quad' && s.quad.sides[n].slanted ? null : all[n].found ? all[n] : null);
      // Where no border is met, the side runs from corner to corner.
      const corner = (n: Side) => {
        if (s.kind === 'quad') {
          const q = s.quad.sides[side];
          const ends = [q.a, q.b].map(p => (level ? p.x : p.y));
          return n === from ? Math.min(...ends) : Math.max(...ends);
        }
        return all[n].centre;
      };
      out.push(flatSide(level, f, corner(from), corner(to), met(from), met(to)));
    }
  }
  return out;
}

const boundsOfPoints = (points: Point[]): Rect => ({
  left: Math.min(...points.map(p => p.x)),
  top: Math.min(...points.map(p => p.y)),
  right: Math.max(...points.map(p => p.x)),
  bottom: Math.max(...points.map(p => p.y)),
});

/** The spots answered on each set of walls, so one render gets the same panel objects. */
const spotsFound = new WeakMap<CellGrid, Map<string, SelectedPanel | 'slanted' | null>>();

/** The spot at a point of these walls as a panel (its kept shape, else `spotRect`), 'slanted' when it is refused, else null. A new page has none but what is left of a panel. */
function spotOn(page: PlanPage, walls: CellGrid, changes: PlannedChange[], p: Point, gaps: Gaps, spotPanels?: SpotPanels): SelectedPanel | 'slanted' | null {
  // A place whose shape Border off kept is that shape, whatever the Gaps value and the margins say (TASK-0117).
  const shape = shapeInUse(page, walls, changes, p);
  if (shape) {
    return keptShapePanel(walls, shape, p, gaps);
  }
  let known = spotsFound.get(walls);
  if (!known) {
    known = new Map();
    spotsFound.set(walls, known);
  }
  const key = [p.x, p.y, gaps.sideBySide, gaps.stacked, page.margin.left, page.margin.top, page.margin.right, page.margin.bottom].join();
  let out = known.get(key);
  if (out === undefined) {
    const ctx = contextOf(page, changes);
    // A new page is one panel inside the margins, unless it holds what is left of a panel (TASK-0109): only straight borders.
    const rect = isNewPage(walls) && !hasStraightBorders(walls) ? null : spotRect(walls, ctx, page.size, page.margin, gaps, p, isNewPage(walls) ? undefined : spotPanels);
    // A side brought in to where the borders end may leave the point outside: then nothing is at the point.
    const holds = (r: Rect) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
    out = !rect || rect === 'slanted' ? rect : !holds(rect) ? null : {...borderlessPanel(walls, rect, p), spot: gaps, has: spotSidesShown(walls, rect)};
    if (isNewPage(walls) && !(out && out !== 'slanted' && isWhatIsLeft(out, ctx))) {
      out = null;
    }
    known.set(key, out);
  }
  return out;
}

/**
 * True when a spot on a new page is what is left of a panel: two of its borders meet in a corner, or one is a line of this
 * plugin, which a new page only holds when the other sides were taken off.
 */
function isWhatIsLeft({has, bounds}: SelectedPanel, ctx: PlanContext): boolean {
  if (!has) {
    return false;
  }
  if ((has.top || has.bottom) && (has.left || has.right)) {
    return true;
  }
  const own = ownLinesNow(ctx.changes, ctx.page).filter(l => !l.white);
  return SIDES.some(side => {
    const level = side === 'top' || side === 'bottom';
    return (
      has[side] &&
      own.some(l => Math.abs((level ? l.a.y : l.a.x) - bounds[side]) <= 4 && Math.abs((level ? l.b.y : l.b.x) - bounds[side]) <= 4)
    );
  });
}

/** The spot at a point of the plan as it is now, with the Gaps value of the moment. The walls are built when they are not. */
function spotAt(plan: Plan, p: Point): SelectedPanel | 'slanted' | null {
  const gaps = plan.page.spotGaps?.() ?? DEFAULT_GAPS;
  // A tap on a border or in a gap is answered from the kept panels, so it paints no walls.
  if (!keptShapes(planChanges(plan), plan.page.shapes).some(s => inShape(s, p)) && besidePanel(plan, p, gaps)) {
    return null;
  }
  const walls = planWalls(plan);
  return spotOn(plan.page, walls, planChanges(plan), p, gaps, () => keptForSpot(plan, walls));
}

/**
 * The panels a spot keeps away from, taken from the plan's outlines, so that no panel is measured again. Null when the plan
 * keeps none, or may miss a closed panel: a place it lost (`CutState.lost`) is more than one space or closed on these walls, a
 * panel of the page as read is neither kept nor in a lost place, a gap may be closed off, or a kept panel's sides cannot be told.
 */
function keptForSpot(plan: Plan, walls: CellGrid): KeptPanel[] | null {
  const state = stateNow(plan);
  if (!state || state.leftovers?.some(l => l.open !== 'outer')) {
    return null;
  }
  const lost = state.lost ?? [];
  if (!lost.every(box => openSpaceIn(walls, box))) {
    return null;
  }
  const {cell} = walls;
  const large = (b: Rect) => b.right - b.left >= MIN_PANEL_PX && b.bottom - b.top >= MIN_PANEL_PX;
  const slack = 8;
  const within = (a: Rect, b: Rect) => a.left >= b.left - slack && a.right <= b.right + slack && a.top >= b.top - slack && a.bottom <= b.bottom + slack;
  const gone = lost.map(b => ({left: b.c0 * cell, top: b.r0 * cell, right: (b.c1 + 1) * cell, bottom: (b.r1 + 1) * cell}));
  if (state.base.panels.some(b => large(b.bounds) && !gone.some(g => within(b.bounds, g)) && !state.panels.some(p => within(p.bounds, b.bounds) || within(b.bounds, p.bounds)))) {
    return null;
  }
  return panelsForSpot(outlinesOf(plan), state).filter(k => large(k.bounds));
}

/** True when the empty cells of this box are one space, and that space is no panel. */
function openSpaceIn(walls: CellGrid, box: {c0: number; c1: number; r0: number; r1: number}): boolean {
  const {cols, cells} = walls;
  const inside = (i: number) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    return c >= box.c0 && c <= box.c1 && r >= box.r0 && r <= box.r1 && !cells[i];
  };
  let first = -1;
  let count = 0;
  for (let r = box.r0; r <= box.r1; r++) {
    for (let c = box.c0; c <= box.c1; c++) {
      if (!cells[r * cols + c]) {
        first = first < 0 ? r * cols + c : first;
        count++;
      }
    }
  }
  if (first < 0) {
    return true;
  }
  // A box with no wall in it is one space, with no walk.
  const whole = count === (box.c1 - box.c0 + 1) * (box.r1 - box.r0 + 1);
  const seen = new Set([first]);
  const stack = whole ? [] : [first];
  while (stack.length > 0) {
    const i = stack.pop() as number;
    for (const n of [i - 1, i + 1, i - cols, i + cols]) {
      if (!seen.has(n) && inside(n)) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return (whole || seen.size === count) && reachesPageEdge(walls, first);
}

/**
 * True when the empty cells joined to cell `first` reach an edge of the page, so they are no panel. It walks straight on as
 * far as it can, so in a gutter it is at the edge after a few hundred cells, with no flood of the whole space.
 */
function reachesPageEdge({cols, rows, cells}: CellGrid, first: number): boolean {
  const seen = new Uint8Array(cells.length);
  seen[first] = 1;
  const stack = [first];
  while (stack.length > 0) {
    const i = stack.pop() as number;
    const c = i % cols;
    if (c === 0 || c === cols - 1 || i < cols || i >= (rows - 1) * cols) {
      return true;
    }
    for (const n of [i - 1, i + 1, i - cols, i + cols]) {
      if (!seen[n] && !cells[n]) {
        seen[n] = 1;
        stack.push(n);
      }
    }
  }
  return false;
}

/** True when the kept panels show without walls that the point is less than a gap from a rectangular panel, where no spot is. */
function besidePanel(plan: Plan, p: Point, gaps: Gaps): boolean {
  const state = stateNow(plan);
  if (!state || onNewPage(state)) {
    return false;
  }
  try {
    return everyPanelPoints(state, plan.page).some(q => {
      const panel = selectedAt(state, plan.page, q);
      if (!panel || panel.emptyPage || panel.rects.length !== 1) {
        return false;
      }
      const b = panel.bounds;
      return p.x > b.left - gaps.sideBySide && p.x < b.right + gaps.sideBySide && p.y > b.top - gaps.stacked && p.y < b.bottom + gaps.stacked;
    });
  } catch (e) {
    if (e instanceof OnCells) {
      return false;
    }
    throw e;
  }
}

/** What is left of a panel at a point of a new page (`isWhatIsLeft`), or its kept shape, else null. */
function partialAt(plan: Plan, p: Point): SelectedPanel | null {
  const spot = spotAt(plan, p);
  return spot && spot !== 'slanted' && (keepsSides(spot) || spot.shape) ? spot : null;
}

/**
 * The panels found for these points, with the spot of each point that lies in none of them, in the order of the points.
 * The same list when no point is left over.
 */
function withSpots(plan: Plan, points: Point[], panels: SelectedPanel[]): SelectedPanel[] {
  // On a new page the area inside the margins gives way to what is left of a panel at a point (TASK-0109).
  const area = panels.find(q => q.emptyPage && !q.spot);
  let out = area && points.some(p => cellIn(area.region, p) && partialAt(plan, p)) ? panels.filter(q => q !== area) : [...panels];
  const before = out.length;
  for (const p of points) {
    if (!out.some(q => cellIn(q.region, p) || samePoint(q.point, p))) {
      const spot = spotAt(plan, p);
      if (spot && spot !== 'slanted') {
        out.push(spot);
      } else if (area && cellIn(area.region, p) && !out.includes(area)) {
        out.push(area);
      }
    }
  }
  if (out.length === panels.length && before === panels.length) {
    return panels;
  }
  const place = (q: SelectedPanel) => points.findIndex(p => samePoint(p, q.point));
  return out.sort((a, b) => place(a) - place(b));
}

// ---- Working out ----------------------------------------------------------------------------------------------------

/** Why a request gave nothing: its panel is gone, its line misses a panel it cut before, or the planner's sentence. */
type Trouble = {problem: 'gone' | 'missed'} | {problem: 'planner'; message: string; refused: Refusal[]; report: PlanReport};

/** What a planner answered: its changes, the sentence for the message line, the panels it left out and what it tells besides. */
type PlannerAnswer = {changes: PlannedChange[]; message: string; refused?: {point: Point; message: string}[]; report?: PlanReport};

/** The page and the changes so far, as the planners of edits.ts take them. */
const contextOf = (page: PlanPage, changes: PlannedChange[]): PlanContext => ({walls: page.walls, changes, page: page.lines, ink: page.ink ?? null});

/** The planner of edits.ts for this kind of request, on the walls the earlier requests left. */
function runPlanner(page: PlanPage, r: Request, walls: CellGrid, panels: SelectedPanel[], before: PlannedChange[], counts: number[], cut: CutBorders | null = null): PlannerAnswer {
  return timePart('cells', () => runPlannerWith(page, r, walls, panels, before, counts, cut));
}

/** `runPlanner` without its clock. */
function runPlannerWith(page: PlanPage, r: Request, walls: CellGrid, panels: SelectedPanel[], before: PlannedChange[], counts: number[], cut: CutBorders | null): PlannerAnswer {
  return r.kind !== 'clear' && wallsFromBefore(page, r.kind) ? withWallsMaker(makerOf(page), () => runPlannerOn(page, r, walls, panels, before, counts, cut)) : runPlannerOn(page, r, walls, panels, before, counts, cut);
}

/** The planner's answer for the request, with whichever walls maker is in use. `cut` is the held line a style with a `line` is about. */
function runPlannerOn(page: PlanPage, r: Request, walls: CellGrid, panels: SelectedPanel[], before: PlannedChange[], counts: number[], cut: CutBorders | null = null, joinedOn?: JoinedOn): PlannerAnswer {
  const done = plannedAnswer(page, r, walls, panels, before, counts, cut, joinedOn);
  // Start again shows the template's own panels as they are.
  if (r.kind === 'start') {
    return done;
  }
  const changes: PlannedChange[] = [];
  for (const change of done.changes) {
    changes.push(coverShowing(change, contextOf(page, [...before, ...changes])));
  }
  return {...done, changes};
}

/** `runPlannerOn` before the white is laid over old borders that lines taken away would show again (`coverShowing`). */
function plannedAnswer(page: PlanPage, r: Request, walls: CellGrid, panels: SelectedPanel[], before: PlannedChange[], counts: number[], cut: CutBorders | null, joinedOn?: JoinedOn): PlannerAnswer {
  const ctx = contextOf(page, before);
  if (isSplitRequest(r) && panels.some(p => p.shape)) {
    return runOnShapes(page, r as SplitRequest, walls, panels, before, counts);
  }
  // A line, Grid or layout frames every piece of a spot, so the borders the spot still has are taken off with it (TASK-0109).
  if (isSplitRequest(r) && panels.some(keepsSides)) {
    const done = runPlannerOn(page, r, walls, panels.map(p => (p.has ? {...p, has: undefined} : p)), before, counts, cut, joinedOn);
    const change = done.changes[0];
    if (!change || change.kind === 'clear') {
      return done;
    }
    const cleared = planRemove(walls, panels.filter((p, i) => keepsSides(p) && change.points.includes(panels[i].point)), 'selected', ctx).change;
    if (!cleared) {
      return done;
    }
    const removes = [...(cleared.removes ?? []), ...(change.removes ?? [])];
    return {...done, changes: [{...change, lines: [...cleared.lines, ...change.lines], ...(removes.length > 0 ? {removes} : {})}, ...done.changes.slice(1)]};
  }
  const one = ({change, message}: {change: PlannedChange | null; message: string}): PlannerAnswer => ({changes: change ? [change] : [], message});
  switch (r.kind) {
    case 'line':
      return lineAnswer(planPageLine(walls, linePanels(r, panels), r.line, r.options, ctx));
    case 'grid':
    case 'layout': {
      const {change, refused, ...report} = planSplit(walls, panels, splitWayOf(r) as EvenWay, r.options, ctx);
      return {...one({change, message: change ? '' : refused[0]?.message ?? ''}), refused, report};
    }
    case 'merge': {
      const m = planMerge(walls, panels, r.options, ctx);
      return 'message' in m ? one({change: null, message: m.message}) : {...one({change: m.change, message: ''}), report: m.slantedGaps ? {slantedGaps: m.slantedGaps} : {}};
    }
    case 'remove':
      return one(planRemove(walls, panels, 'selected', ctx, r.side ?? null));
    case 'add':
      return one(planAddSide(walls, panels, r.side, r.options, ctx));
    case 'style':
      return one(r.line ? (cut ? planLineStyle(cut, r.style, ctx) : {change: null, message: ''}) : planStyle(walls, panels, r.style, ctx, r.facing));
    case 'move':
      return one(r.distance === 'edge' ? planToEdge(walls, panels, r.side, ctx, page.size) : planMoveBorder(walls, panels, r.side, r.distance, ctx, page.size));
    case 'slant': {
      const {changes, message, ends, borders} = planSlantBorder(walls, panels[0], r.side, r.line, r.options, ctx, joinedOn, page.size);
      return {changes, message, report: {...(ends ? {ends} : {}), ...(borders ? {borders} : {})}};
    }
    case 'clear':
      return {changes: panels.map((p, i): ClearChange => ({kind: 'clear', point: p.point, layerIds: r.layerIds, across: r.across, count: counts[i]})), message: ''};
    case 'start': {
      const done = planRemove(walls, [], 'all', {...ctx, page: r.lines});
      // Shapes read from a mark that has no points to take away (a piece the eraser cut) are dropped by a change too.
      if (!done.change && page.shapes?.length) {
        return {changes: [{kind: 'remove', points: [], lines: [], removes: [], all: true}], message: ''};
      }
      return one(done);
    }
  }
}

/**
 * A line, Grid or Layout in a panel with a kept shape (TASK-0117) puts its borders back and cuts, as one press: the request is
 * worked out on walls with those borders, where the panel is closed. A panel it cuts gets the borders with the cut; one it
 * does not cut is left without them. A Grid of one panel only puts the borders back, as Border off asks while it is black.
 */
function runOnShapes(page: PlanPage, r: SplitRequest, walls: CellGrid, panels: SelectedPanel[], before: PlannedChange[], counts: number[]): PlannerAnswer {
  const backFor = (p: SelectedPanel) => (p.shape ? planBorderOn(p, r.options) : []);
  const backs = panels.map(backFor);
  const closedBy = () => wallsWithPlan(page.walls, [...before, {kind: 'style', points: [], lines: backs.flat()}], page.lines);
  // The panel the borders put back make in a shape.
  const inBorders = (walls_: CellGrid, p: SelectedPanel) => {
    const [tl, , br] = p.shape!.corners;
    return panelHere(page, walls_, {x: (tl.x + br.x) / 2, y: (tl.y + br.y) / 2});
  };
  // A side that looked bordered can leave an opening: then all four sides are drawn.
  const first = closedBy();
  panels.forEach((p, i) => {
    if (p.shape && keepsSides(p) && !inBorders(first, p)) {
      backs[i] = backFor({...p, has: undefined});
    }
  });
  const points = panels.filter(p => p.shape).map(p => p.point);
  if (r.kind === 'grid' && r.across === 1 && r.down === 1) {
    const rest = panels.filter(p => !p.shape);
    const done = rest.length > 0 ? runPlannerOn(page, r, walls, rest, before, counts) : null;
    const change = done?.changes[0] as LineChange | undefined;
    const removes = change?.removes ?? [];
    const lines = [...backs.flat(), ...(change?.lines ?? [])];
    return {
      ...(done ?? {message: ''}),
      changes: [{kind: 'split', points: [...points, ...(change?.points ?? [])], lines, ...(removes.length > 0 ? {removes} : {})}],
    };
  }
  const back: LineChange = {kind: 'style', points, lines: backs.flat()};
  const closed = closedBy();
  const mapped = panels.map(p => {
    if (!p.shape) {
      return p;
    }
    const found = inBorders(closed, p);
    // Where no panel closes, it is worked on as an empty place with no kept shape.
    return found ? {...found, point: p.point} : {...p, shape: undefined};
  });
  const done = runPlannerOn(page, r, closed, mapped, [...before, back], counts);
  const [change, ...others] = done.changes;
  if (!change || change.kind === 'clear') {
    return done;
  }
  const put = backs.flatMap((lines, i) => (change.points.includes(panels[i].point) ? lines : []));
  // A cut can take one of the lines just put back away and draw it again in pieces: that line is not drawn twice.
  const asOwn = (l: PlannedLine): OwnLine => ({kind: 'planned', a: l.a, b: l.b, widthPx: l.widthPx, units: l.units, penColor: l.penColor});
  const removes = (change.removes ?? []).filter(x => !put.some(l => sameOwnLine(x, asOwn(l))));
  const lines = [...put.filter(l => !(change.removes ?? []).some(x => x.kind === 'planned' && sameOwnLine(x, asOwn(l)))), ...change.lines];
  return {...done, changes: [{...change, lines, removes: removes.length > 0 ? removes : undefined}, ...others]};
}

/**
 * True when a request that gives no change still holds: Start again on a page with nothing drawn, an earlier change that
 * already did the work, or a border moved back to where it was.
 */
function holdsWithNothing(r: Request, message: string, again: boolean): boolean {
  return r.kind === 'start' || (again && ((r.kind === 'style' && message === SAME_STYLE_MESSAGE) || (r.kind === 'move' && (message === EDGE_ALREADY_MESSAGE || message === MOVE_BORDER_HINT_MESSAGE))));
}

const sameRegion = (p: CellGrid, q: CellGrid) => p === q || (p.cells.length === q.cells.length && p.cells.every((v, i) => v === q.cells[i]));

/** How many requests were worked out since the plugin started; the device log line of a tap names how many it worked out (TASK-0076). */
let workedOut = 0;
export function stepsWorkedOut(): number {
  return workedOut;
}

/**
 * Works one request out after these steps. `was` is the step the same request gave before, when it is worked out again. The
 * number of a clear is counted again only when its panel changed shape.
 */
function workOutOne(page: PlanPage, steps: Step[], request: Request, was: Step | null, given: SelectedPanel[] | null): Step | Trouble {
  workedOut++;
  /** Why a line, Grid or Layout went to the cells: the steps after it that go to the cells for it name this reason. */
  let why: string | null = null;
  // A spot is worked out on the cells, both ways of planning alike.
  if ((isSplitRequest(request) || isChangeOnOutlines(request)) && onOutlines(page, request.kind as OutlineWork) && !request.panels.some(r => r.kind === 'spot')) {
    const on = timePart('cut', () => (isSplitRequest(request) ? splitOnOutlines(page, steps, request as SplitRequest, was, given) : changeOnOutlines(page, steps, request, was, given)));
    if (on && !('why' in on)) {
      return on;
    }
    why = on?.why ?? null;
  }
  if (request.kind === 'style' && request.line) {
    return lineStyleStep(page, steps, request, request.line, was);
  }
  const walls = timePart('walls', () => wallsAfter(page, steps, steps.length - 1));
  const panels: SelectedPanel[] = [];
  for (const ref of given ? [] : request.panels) {
    const found = timePart('find', () => findPanelOf(page, steps, ref));
    // Two panels that became one are not the two panels that were meant.
    if (!found || panels.some(p => cellIn(p.region, found.point))) {
      return {problem: 'gone'};
    }
    panels.push(found);
  }
  panels.push(...(given ?? []));
  if (styleTooWide(page, steps, request, panels)) {
    return {problem: 'planner', message: GAP_TOO_NARROW_MESSAGE, refused: [], report: {}};
  }
  let counts: number[] = [];
  if (request.kind === 'clear') {
    const old = was?.changes as ClearChange[] | undefined;
    counts = panels.map((p, i) => {
      const before = old?.[i]?.count ?? request.counts[i];
      return !was || !page.countClear || sameRegion(p.region, was.panels[i].region) ? before : page.countClear(p.region, request.layerIds, request.across) ?? before;
    });
  }
  const done = runPlanner(page, request, walls, panels, steps.flatMap(s => s.changes), counts);
  const refused = (done.refused ?? []).map(x => ({...x, panel: panels.findIndex(p => p.point === x.point)}));
  const report = done.report ?? {};
  if (done.changes.length === 0 && !holdsWithNothing(request, done.message, was !== null)) {
    return {problem: 'planner', message: done.message, refused, report};
  }
  const change = done.changes[0];
  let beyond: SelectedPanel | null = null;
  let more: SelectedPanel[] = [];
  if ((request.kind === 'move' || request.kind === 'slant') && change?.kind === 'move' && change.points[1]) {
    beyond = panelHere(page, walls, change.points[1]);
    // The panels of a border with several on a side (TASK-0173), after the panel across.
    more = change.points.slice(2).flatMap(p => panelHere(page, walls, p) ?? []);
  } else if (request.kind === 'move' && !change && panels[0]) {
    const ctx = contextOf(page, steps.flatMap(s => s.changes));
    const run = runPanels(walls, panels[0], request.side, ctx);
    beyond = run ? run[1] : borderOf(walls, panels[0], request.side, ctx)?.across ?? null;
    more = run?.slice(2) ?? [];
  }
  // A border moved back to its place has nothing to say, so the planner's hint on how to move one is left out.
  const message = done.message === MOVE_BORDER_HINT_MESSAGE ? '' : done.message;
  const step: Step = {request, panels, across: beyond, ...(more.length > 0 ? {more} : {}), changes: done.changes, refused, message, report};
  if (why) {
    keptOf(step).why = why;
  }
  // After Start again the kept panels go on from an empty page, so the requests after it can be worked out on outlines.
  if (request.kind === 'start' && onOutlines(page, 'start')) {
    const before = stateAfter(page, steps, steps.length - 1);
    keptOf(step).state = before && stateAfterStart(before, [...steps.flatMap(s => s.changes), ...done.changes]);
  }
  return step;
}

/**
 * A new style for the borders of a held planned line (TASK-0088), after these steps. The line is found again by the request
 * that made it and its number there, so it follows when an earlier request changed; when it no longer shows, the step is
 * gone, and the change that did that is refused. No walls are read.
 */
/**
 * True for a new style of panels whose width does not fit a planned gap along one of them (TASK-0088): the gap is narrower
 * than the width plus GAP_BORDER_ROOM_PX, so the two lines would touch, as `gapTooNarrow` says for a cut. A gap of 0 is
 * one line both panels share.
 */
function styleTooWide(page: PlanPage, steps: Step[], request: Request, panels: SelectedPanel[]): boolean {
  if (request.kind !== 'style' || request.line) {
    return false;
  }
  const w = request.style.units / PEN_UNITS_PER_PX;
  const real = panels.filter(p => !p.emptyPage);
  return heldLines({page, steps, nextId: 0}).some(l => l.gap !== 0 && l.gap < w + GAP_BORDER_ROOM_PX && real.some(p => runsAlong(l, p)));
}

function lineStyleStep(page: PlanPage, steps: Step[], request: Request, ref: HeldRef, was: Step | null): Step | Trouble {
  const line = heldLine({page, steps, nextId: 0}, ref);
  if (!line) {
    return {problem: 'gone'};
  }
  const done = runPlanner(page, request, page.walls, [], steps.flatMap(s => s.changes), [], line);
  if (done.changes.length === 0 && !holdsWithNothing(request, done.message, was !== null)) {
    return {problem: 'planner', message: done.message, refused: [], report: {}};
  }
  const step: Step = {request, panels: [], across: null, changes: done.changes, refused: [], message: done.message, report: {}};
  // The panels beside the line are read again as after a new style of panels, just after the press shows, so the main page
  // needs no walls for this step (TASK-0085, eleventh round).
  const change = done.changes[0];
  if (onOutlines(page, 'style') && change && change.kind !== 'clear') {
    keptOf(step).later = () => {
      const before = stateAfter(page, steps, steps.length - 1);
      const all = [...steps.flatMap(s => s.changes), ...done.changes];
      return before ? stateAfterChange(before, change, all, {request: request.id, kind: 'style', panels: []}, measureOn(page, all)) : {state: null, reason: 'the panels before it not kept'};
    };
  }
  return step;
}

// ---- A line worked out on kept outlines (TASK-0081) ----------------------------------------------------------------

/**
 * The kept panels after the step at this index; the page as read before the first. A step that kept none, because it was
 * worked out on the cells, has its panels measured once on its walls (`measuredAfter`). Null when they are not kept.
 */
function stateAfter(page: PlanPage, steps: Step[], index: number): CutState | null {
  let i = index;
  while (i >= 0 && steps[i].request.kind === 'clear') {
    i--;
  }
  return i < 0 ? firstState(page) : keptOf(steps[i]).state ?? stateLater(steps[i]) ?? measuredAfter(page, steps, i);
}

/**
 * The kept panels after a step that works them out only when they are first asked for (`later`), such as a border on the
 * page that moved (TASK-0082): the press shows first, and the main page works them out just after. Timed as the part
 * "measure"; null when the step has none to work out or they cannot be kept, with the reason kept for the steps after it.
 */
function stateLater(step: Step): CutState | null {
  const memory = keptOf(step);
  const later = memory.later;
  if (!later || memory.state !== undefined) {
    return null;
  }
  delete memory.later;
  const after = timePart('measure', later);
  memory.state = after.state;
  if (!after.state) {
    countFallback('kept panels lost: ' + after.reason);
    memory.why = 'kept panels lost: ' + after.reason;
  }
  return after.state;
}

/**
 * The kept panels after a step that kept none, measured once on the walls the cells way made for it (TASK-0085, fifth
 * round): the steps after it are then worked out on outlines again. The measuring is timed as the part "measure" of the
 * tap. Null when the page is not worked out on outlines or the outlines cannot hold those walls; the reason is kept with
 * the step for the steps after it.
 */
function measuredAfter(page: PlanPage, steps: Step[], i: number): CutState | null {
  const memory = keptOf(steps[i]);
  if (memory.measured !== undefined) {
    return memory.measured;
  }
  memory.measured = null;
  if (!onOutlines(page, 'taps') || !firstState(page)) {
    return null;
  }
  const step = steps[i];
  const before = stateAfter(page, steps, i - 1);
  const out = timePart('measure', () => {
    const walls = wallsAfter(page, steps, i);
    const changes = steps.slice(0, i + 1).flatMap(s => s.changes);
    const ctx = contextOf(page, changes);
    const made: MadePiece[] = piecesOf(page, steps, i).map(p => ({origin: {request: step.request.id, panel: p.panel, piece: p.piece}, at: p.at, whole: !!p.whole}));
    const touched = step.changes.flatMap(c => (c.kind === 'clear' ? [] : [...c.lines, ...(c.removes ?? [])]));
    return stateOnWalls(page, before, walls, changes, touched, made, panel => withWallsMaker(makerOf(page), () => panelToSplit(walls, panel, ctx)));
  });
  memory.measured = out.state;
  if (!out.state) {
    countFallback('outlines not measured after a step on the cells: ' + out.reason);
    memory.why ??= 'outlines not measured after it: ' + out.reason;
  }
  return out.state;
}

/**
 * The panel a request meant, among the kept panels, as `findPanelOf` finds it on the cells: the area inside the margins on
 * a page with no panel, the panel at its tap, which for a piece must have come from that piece. Null when the cells way
 * finds none either; `OnCells` when the outlines cannot tell.
 */
function panelOnOutlines(page: PlanPage, steps: Step[], state: CutState, ref: PanelRef): SelectedPanel | null {
  if (ref.kind === 'margins') {
    const area = insideMargin(page.size, page.margin);
    const middle = area && {x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2};
    if (!onNewPage(state)) {
      return null;
    }
    return selectedAt(state, page, ref.point) ?? (middle && selectedAt(state, page, middle));
  }
  if (ref.kind === 'spot') {
    throw new OnCells('a spot');
  }
  const found = selectedAt(state, page, ref.point);
  if (ref.kind === 'page') {
    return found && !found.emptyPage ? found : null;
  }
  const maker = steps.find(s => s.request.id === ref.request);
  if (!maker) {
    return null;
  }
  const piece = pieceOf(state, ref);
  if (piece === undefined) {
    // A Border off names each panel it takes by the space left there, which can be the open page; a panel in that space is
    // then named after it (`nameOf` on the cells). The outlines keep no piece for open space, so the cells are asked.
    if (maker.request.kind === 'remove') {
      throw new OnCells('piece of a Border off not kept');
    }
    return null;
  }
  if (piece === 'lost') {
    throw new OnCells('piece not kept');
  }
  // The panel at the tap, when it lies in the piece (it is the piece, or a piece of it).
  const here = found && keptRectOf(found);
  if (here?.unnamed) {
    throw new OnCells('panel named on the cells');
  }
  if (here && here.lineage.includes(ref.request + '/' + ref.panel + '/' + ref.piece)) {
    return found;
  }
  if (found && !here) {
    throw new OnCells('panel at the tap not kept');
  }
  // Else the deepest point of the piece, which a piece cut since does not give as a rectangle, nor a piece kept as its cells.
  if (!stillKept(state, piece) || !piece.rect || piece.unnamed) {
    throw new OnCells('piece found by its deep point');
  }
  const deep = deepPointIn(state, piece, page.size);
  return deep && selectedAt(state, page, deep);
}

/** The two sides of a page line in a full rectangle, as `lineSides` samples them, for the names of the pieces. */
function rectSides(bounds: Rect, line: PageLine, gap: number): [Point[], Point[]] {
  const upright = line.direction === 'sideBySide';
  const {a, b} = line;
  const run = upright ? b.y - a.y : b.x - a.x;
  const middle = {x: between(bounds.left, bounds.right, 0.5), y: between(bounds.top, bounds.bottom, 0.5)};
  const [lo, hi] = upright ? [bounds.left, bounds.right] : [bounds.top, bounds.bottom];
  const sides: [Point[], Point[]] = [[], []];
  for (const share of [0.5, 0.35, 0.65]) {
    const p = upright ? {x: middle.x, y: between(bounds.top, bounds.bottom, share)} : {x: between(bounds.left, bounds.right, share), y: middle.y};
    const along = upright ? p.y : p.x;
    const t = run === 0 ? 0 : (along - (upright ? a.y : a.x)) / run;
    const place = upright ? between(a.x, b.x, t) : between(a.y, b.y, t);
    if (place - gap / 2 > lo && place + gap / 2 < hi) {
      const at = (across: number): Point => (upright ? {x: across, y: along} : {x: along, y: across});
      sides[0].push(at((lo + place - gap / 2) / 2));
      sides[1].push(at((place + gap / 2 + hi) / 2));
    }
  }
  return sides;
}

/** The facts a step worked out on outlines took for a panel it split (`known`), or null when the panel did not come from one. */
function keptFactsOf(p: SelectedPanel): PanelToSplit | null {
  const k = keptRectOf(p);
  return k?.ok && k.known && !('message' in k.known) ? k.known : null;
}

/** The kinds of request worked out on kept outlines when the page asks for it. */
type SplitRequest = Request & {kind: 'line' | 'grid' | 'layout'};
const isSplitRequest = (r: Request | RequestDraft): boolean => r.kind === 'line' || r.kind === 'grid' || r.kind === 'layout';

/**
 * A line, Grid or Layout worked out on the kept outlines: the panels are found among them, the planner takes its facts
 * from them, and the new panels are made by geometry for the steps after it. `why` sends the step to the cells, counted by
 * reason; the reason is kept with the step for the steps after it.
 */
function splitOnOutlines(page: PlanPage, steps: Step[], request: SplitRequest, was: Step | null, given: SelectedPanel[] | null): Step | Trouble | {why: string} {
  const before = stateAfter(page, steps, steps.length - 1);
  if (!before) {
    return whyNoState(page, steps);
  }
  const {options} = request;
  try {
    // A slanted line is cut on the kept outlines too (TASK-0085, seventh round): its pieces are the spaces round the points
    // that name them, as for a panel with a slanted side.
    const slanted = request.kind === 'line' && (request.line.direction === 'sideBySide' ? request.line.a.x !== request.line.b.x : request.line.a.y !== request.line.b.y);
    if (options.matchTemplate) {
      throw new OnCells('width same as template');
    }
    const panels = panelsOnOutlines(page, steps, before, request, given);
    if (!panels) {
      return {problem: 'gone'};
    }
    const earlier = steps.flatMap(s => s.changes);
    const ctx = contextOf(page, earlier);
    const facts = lineFacts(before, []);
    // The walls after the steps, one cell at a time: the white marks measure the border under them on these.
    const walls = wallsOf(before);
    let answer: PlannerAnswer;
    let change: LineChange | null;
    let way: EvenWay | null = null;
    if (request.kind === 'line') {
      const done = planPageLine(walls, linePanels(request, panels), request.line, options, ctx, facts);
      answer = lineAnswer(done);
      change = done.change;
    } else {
      way = splitWayOf(request) as EvenWay;
      const {change: c, refused: r, ...report} = planSplit(walls, panels, way, options, ctx, facts);
      answer = {changes: c ? [c] : [], message: c ? '' : r[0]?.message ?? '', refused: r, report};
      change = c;
    }
    const refused = (answer.refused ?? []).map(x => ({...x, panel: panels.findIndex(p => p.point === x.point)}));
    const report = answer.report ?? {};
    countOnOutlines();
    if (answer.changes.length === 0 && !holdsWithNothing(request, answer.message, was !== null)) {
      return {problem: 'planner', message: answer.message, refused, report};
    }
    if (change) {
      // The white over old borders that lines taken away would show again (TASK-0126).
      change = coverShowing(change, ctx);
      answer = {...answer, changes: [change]};
    }
    const step: Step = {request, panels, across: null, changes: answer.changes, refused, message: answer.message, report};
    if (change) {
      const split = change;
      const cut: SplitPanel[] = panels.flatMap((panel, index): SplitPanel[] => {
        if (!split.points.includes(panel.point)) {
          return [];
        }
        if (request.kind === 'line') {
          const gap = options.gaps[request.line.direction];
          // A panel kept as a rectangle has no cells laid out; the sides of the line in any other are read from its cells.
          return [{panel, index, parts: 'line', samples: keptRectOf(panel)?.rect && !slanted ? rectSides(panel.bounds, request.line, gap) : lineSides(panel, request.line, gap).sides}];
        }
        const k = keptRectOf(panel)?.known;
        const parts = k && 'frame' in k && way ? newPanels(k.frame.rect, way, options.gaps) : null;
        return [{panel, index, parts: parts ?? [], samples: waySharesOf(panel, way as EvenWay, options).map(share => samples(panel, share))}];
      });
      const after = stateAfterSplit(before, split, cut, request.id, [...earlier, split], request.kind === 'line' ? (slanted ? 'slanted' : request.line.direction) : null, measureOn(page, [...earlier, split]), measureOn(page, earlier));
      keptOf(step).state = after.state;
      if (!after.state) {
        countFallback('kept panels lost: ' + after.reason);
        keptOf(step).why = 'kept panels lost: ' + after.reason;
      }
    } else {
      keptOf(step).state = before;
    }
    return step;
  } catch (e) {
    if (e instanceof OnCells) {
      countFallback(e.kind);
      return {why: e.kind};
    }
    throw e;
  }
}

/**
 * How a panel is measured for a split on the walls of a kept state, as the cells measure it after these changes
 * (`panelToSplit`): the walls with a change of its own, such as its own sides taken away, come from the state too.
 */
function measureOn(page: PlanPage, changes: PlannedChange[]): Measure {
  return (walls, state, panel) =>
    withWallsMaker(
      {
        root: page.walls,
        page: page.lines ?? null,
        make: (more: PlannedChange[]) => {
          const w = wallsWithChanges(state, more);
          if (!w) {
            throw new OnCells('walls with a change that is not level or upright');
          }
          return w;
        },
      },
      () => panelToSplit(walls, panel, contextOf(page, changes)),
    );
}

/**
 * Why a request cannot be worked out on outlines when the steps before it kept no panels, counted: the newest step that
 * kept none names it, as a kind of request still worked out on cells or one that went to them.
 */
function whyNoState(page: PlanPage, steps: Step[]): {why: string} {
  let i = steps.length - 1;
  while (i >= 0 && (steps[i].request.kind === 'clear' || keptOf(steps[i]).state || keptOf(steps[i]).measured)) {
    i--;
  }
  const kind = i >= 0 ? steps[i].request.kind : 'none';
  // A request that went to the cells passes on the reason it went there.
  const root = i >= 0 ? keptOf(steps[i]).why : undefined;
  const why = !firstState(page) ? 'page not read into outlines' : isSplitRequest(steps[i]?.request ?? {kind}) ? 'an earlier ' + kind + ' went to the cells' : 'after a ' + kind + ' (still on cells)';
  countFallback(root ? why + ': ' + root : why);
  return {why: root ?? why};
}

/**
 * The panels a request works on, found among the kept panels as `workOutOne` finds them on the cells: `given` when the
 * press gave them, else by the request's names. Null when one is gone, or when two names meet one panel. `OnCells` when
 * the outlines cannot tell.
 */
function panelsOnOutlines(page: PlanPage, steps: Step[], before: CutState, request: Request, given: SelectedPanel[] | null): SelectedPanel[] | null {
  const panels: SelectedPanel[] = [];
  for (const p of given ?? []) {
    if (!keptRectOf(p)) {
      throw new OnCells('selection found on the cells');
    }
    panels.push(p);
  }
  for (const ref of given ? [] : request.panels) {
    const found = panelOnOutlines(page, steps, before, ref);
    // Two panels that became one are not the two panels that were meant.
    if (!found || panels.some(p => panelHolds(before, p, found.point))) {
      return null;
    }
    panels.push(found);
  }
  return panels;
}

/** The kinds of request other than a line, Grid or Layout that are worked out on kept outlines when the page asks for it. */
const isChangeOnOutlines = (r: Request | RequestDraft): boolean => (r.kind === 'style' && !r.line) || r.kind === 'remove' || r.kind === 'merge' || r.kind === 'move' || r.kind === 'slant';

/**
 * A request that cuts no panel, such as a new border style, worked out on the kept outlines: its panels are found among
 * them, its planner reads the walls one cell at a time (`wallsOf`), also the walls with a change of its own
 * (`wallsWithChanges`), and the panels beside the change are read again for the steps after it (`stateAfterChange`).
 * `why` sends the step to the cells, counted by reason.
 */
function changeOnOutlines(page: PlanPage, steps: Step[], request: Request, was: Step | null, given: SelectedPanel[] | null): Step | Trouble | {why: string} {
  const before = stateAfter(page, steps, steps.length - 1);
  if (!before) {
    return whyNoState(page, steps);
  }
  try {
    const panels = panelsOnOutlines(page, steps, before, request, given);
    if (!panels) {
      return {problem: 'gone'};
    }
    if (styleTooWide(page, steps, request, panels)) {
      return {problem: 'planner', message: GAP_TOO_NARROW_MESSAGE, refused: [], report: {}};
    }
    const earlier = steps.flatMap(s => s.changes);
    const maker = makerOn(page, before);
    // A slant joins the two panels beside the border on the kept panels, and cuts the joined panel there (`joinedOnOutlines`).
    const joined: JoinedOnOutlines = {};
    if (request.kind === 'slant' && request.outer) {
      throw new OnCells('a slant of a side with no panel across');
    }
    if (request.kind === 'slant' && panels.some(p => !joinable(keptRectOf(p)))) {
      throw new OnCells('a panel beside the slanted border with ink inside');
    }
    const joinedOn = request.kind === 'slant' ? joinedOnOutlines(page, before, request.id, joined) : undefined;
    const answer = withWallsMaker(maker, () => runPlannerOn(page, request, wallsOf(before), panels, earlier, [], null, joinedOn));
    if (request.kind === 'slant' && answer.changes.length === 1) {
      throw new OnCells('a slant with several panels on a side');
    }
    countOnOutlines();
    const refused = (answer.refused ?? []).map(x => ({...x, panel: panels.findIndex(p => p.point === x.point)}));
    const report = answer.report ?? {};
    if (answer.changes.length === 0 && !holdsWithNothing(request, answer.message, was !== null)) {
      return {problem: 'planner', message: answer.message, refused, report};
    }
    const change = answer.changes[0];
    const moves = request.kind === 'move' || request.kind === 'slant';
    const across = moves ? acrossOnOutlines(page, before, request, panels, change ?? null, maker, earlier) : null;
    const more = moves ? moreOnOutlines(page, before, request, panels, change ?? null, maker, earlier) : [];
    const step: Step = {request, panels, across, ...(more.length > 0 ? {more} : {}), changes: answer.changes, refused, message: moves && answer.message === MOVE_BORDER_HINT_MESSAGE ? '' : answer.message, report};
    if (change && change.kind !== 'clear' && request.kind === 'move') {
      // A border on the page that moved (TASK-0082): the moved panel and the panel across are found and measured again.
      const all = [...earlier, ...answer.changes];
      const first = panels.findIndex(p => !p.emptyPage);
      const parts = [{piece: 1, panel: panels[first]}, ...[...(across ? [across] : []), ...more].map((panel, i) => ({piece: 2 + i, panel}))].map(x => ({piece: x.piece, was: keptRectOf(x.panel), at: movedPoints(request, x.panel)}));
      // Worked out when first asked for, after the press shows (`stateLater`).
      keptOf(step).later = () => (parts.every(x => x.was) ? stateAfterMove(before, change, all, {request: request.id, panel: first, parts: parts as MovedPanels['parts']}, measureOn(page, all), measureOn(page, earlier)) : {state: null, reason: 'a moved panel that was not kept'});
    } else if (change && change.kind !== 'clear' && request.kind === 'slant') {
      // A new slant (TASK-0082): the joined panel is cut along the new line, and its two pieces are named as `findPieces`
      // names them, by the sides of the line in the two old panels together. Worked out when first asked for.
      const cutChange = answer.changes[1];
      const {state: mergedState, panel: whole} = joined;
      const all = [...earlier, ...answer.changes];
      keptOf(step).later = () => {
        if (!mergedState || !whole || !across || !cutChange || cutChange.kind === 'clear') {
          return {state: null, reason: 'a slant whose joined panel was not kept'};
        }
        const {line, options} = request;
        const {sides} = lineSides(together(panels[0], across), line, options.gaps[line.direction]);
        const named = request.side === 'left' || request.side === 'top' ? [sides[1], sides[0]] : [sides[0], sides[1]];
        const slanted = line.direction === 'sideBySide' ? line.a.x !== line.b.x : line.a.y !== line.b.y;
        return stateAfterSplit(mergedState, cutChange, [{panel: whole, index: 0, parts: 'line', samples: named}], request.id, all, slanted ? 'slanted' : line.direction, measureOn(page, all), measureOn(page, [...earlier, answer.changes[0]]));
      };
    } else if (change && change.kind !== 'clear') {
      // After a new border style, the panels beside it are measured as the cells measure them (TASK-0085, seventh round).
      // One side taken off can leave a panel beside it with a side no longer shared, so those are measured (TASK-0109).
      const oneSide = request.kind === 'remove' && !!request.side;
      const measure = request.kind === 'style' || request.kind === 'merge' || oneSide ? measureOn(page, [...earlier, ...answer.changes]) : null;
      // A panel the removal of a side refused is as it was.
      const changed = panels.filter((_p, i) => !oneSide || !refused.some(x => x.panel === i));
      const after = stateAfterChange(before, change, [...earlier, ...answer.changes], {request: request.id, kind: request.kind as ChangedPanels['kind'], panels: changed.map(p => keptRectOf(p)), keepNames: oneSide}, measure);
      keptOf(step).state = after.state;
      if (!after.state) {
        countFallback('kept panels lost: ' + after.reason);
        keptOf(step).why = 'kept panels lost: ' + after.reason;
      }
    } else {
      keptOf(step).state = before;
    }
    return step;
  } catch (e) {
    if (e instanceof OnCells) {
      countFallback(e.kind);
      return {why: e.kind};
    }
    throw e;
  }
}

/**
 * The panel across a moved border, found among the kept panels as `workOutOne` finds it on the cells: the panel at the
 * second point of the move, or with no move (a border moved back to its place) the panel across the side on the walls.
 */
function acrossOnOutlines(page: PlanPage, before: CutState, request: Request & {kind: 'move' | 'slant'}, panels: SelectedPanel[], change: PlannedChange | null, maker: Parameters<typeof withWallsMaker>[0], earlier: PlannedChange[]): SelectedPanel | null {
  if (change?.kind === 'move' && change.points[1]) {
    const there = selectedAt(before, page, change.points[1]);
    return there && !there.emptyPage ? there : null;
  }
  if (!change && request.kind === 'move' && panels[0]) {
    return withWallsMaker(maker, () => {
      const [walls, ctx] = [wallsOf(before), contextOf(page, earlier)];
      return runPanels(walls, panels[0], request.side, ctx)?.[1] ?? borderOf(walls, panels[0], request.side, ctx)?.across ?? null;
    });
  }
  return null;
}

/** The panels of a move beside the first and the panel across (TASK-0173), among the kept panels as `acrossOnOutlines` finds that one. */
function moreOnOutlines(page: PlanPage, before: CutState, request: Request & {kind: 'move' | 'slant'}, panels: SelectedPanel[], change: PlannedChange | null, maker: Parameters<typeof withWallsMaker>[0], earlier: PlannedChange[]): SelectedPanel[] {
  if (change?.kind === 'move') {
    return change.points.slice(2).flatMap(p => {
      const there = selectedAt(before, page, p);
      return there && !there.emptyPage ? [there] : [];
    });
  }
  if (!change && request.kind === 'move' && panels[0]) {
    return withWallsMaker(maker, () => runPanels(wallsOf(before), panels[0], request.side, contextOf(page, earlier)))?.slice(2) ?? [];
  }
  return [];
}

/** Walls with more changes, as a planner on outlines asks for them: painted from the kept panels (`wallsWithChanges`). */
function makerOn(page: PlanPage, before: CutState): Parameters<typeof withWallsMaker>[0] {
  return {
    root: page.walls,
    page: page.lines ?? null,
    make: (changes: PlannedChange[]) => {
      const walls = wallsWithChanges(before, changes);
      if (!walls) {
        throw new OnCells('walls with a change that is not level or upright');
      }
      return walls;
    },
  };
}

/** True when a kept panel can be joined on outlines in a slant: a box, or cells that are one closed space of one run on each row. */
const joinable = (p: ReturnType<typeof keptRectOf> | undefined): boolean => !!p && (p.rect !== null || (p.region !== null && p.space !== undefined));

/** The kept panels after the merge inside a slant, and the joined panel among them (`joinedOnOutlines`). */
type JoinedOnOutlines = {state?: CutState; panel?: SelectedPanel};

/**
 * The page after the merge inside a slant (`joinPair`), answered from the kept panels (TASK-0082): the two panels beside
 * the border are merged as a Merge on outlines merges them (`stateAfterChange`), the joined panel is found among the
 * panels kept after it, and its facts are those that merge measured. `into` keeps both for the cut that follows.
 * `OnCells` when a panel is not kept.
 */
function joinedOnOutlines(page: PlanPage, before: CutState, requestId: number, into: JoinedOnOutlines): JoinedOn {
  const on: JoinedOn = (merge, after, held) => {
    // A panel found by its border is the kept panel at its point.
    const parts = [held.panel, held.across].map(p => (p ? keptRectOf(p) ?? keptRectOf(selectedAt(before, page, p.point) ?? p) : null));
    if (parts.some(p => !p)) {
      throw new OnCells('a panel beside the slanted border not kept');
    }
    // A panel kept by its cells joins when its cells are one closed space, such as a panel with a slanted side; with ink
    // inside it the slant goes to the cells before any merge is tried.
    if (parts.some(p => !joinable(p))) {
      throw new OnCells('a panel beside the slanted border with ink inside');
    }
    const measure = measureOn(page, after.changes);
    // The joined panel is kept by its cells when it is not a box, and measured: the cut along the new line needs its facts.
    const merged = stateAfterChange(before, merge, after.changes, {request: requestId, kind: 'merge', panels: parts, regions: true}, measure);
    const state = merged.state;
    if (!state) {
      throw new OnCells('the panels of a slant not kept after the merge: ' + merged.reason);
    }
    into.state = state;
    const walls = wallsOf(state);
    return {
      walls,
      panelThere: p => {
        const found = selectedAt(state, page, p);
        into.panel = found ?? undefined;
        return found;
      },
      shape: panel => keptFactsOf(panel) ?? measure(walls, state, panel),
      facts: lineFacts(state, []),
    };
  };
  on.once = (held, options, ctx, work) => {
    const asked = [held.panel, held.across];
    // The kept panels, found as the join finds them: a panel found by its border is the kept panel at its point.
    const parts = asked.map(p => (p ? keptRectOf(p) ?? keptRectOf(selectedAt(before, page, p.point) ?? p) : undefined));
    if (!parts[0] || !parts[1]) {
      return work();
    }
    const joins = joinedOnce.get(before) ?? [];
    const key = JSON.stringify(options);
    const hit = joins.find(
      k =>
        k.request === requestId &&
        k.parts[0] === parts[0] &&
        k.parts[1] === parts[1] &&
        k.options === key &&
        k.ctx.walls === ctx.walls &&
        k.ctx.page === ctx.page &&
        k.ctx.ink === ctx.ink &&
        k.ctx.changes.length === ctx.changes.length &&
        k.ctx.changes.every((c, i) => c === ctx.changes[i]) &&
        k.asked.every((p, i) => samePanelCells(p, asked[i] as SelectedPanel)),
    );
    if (!hit) {
      const pair = work();
      joins.push({request: requestId, parts: [parts[0], parts[1]], asked: asked as [SelectedPanel, SelectedPanel], options: key, ctx, pair, state: into.state, panel: into.panel});
      joinedOnce.set(before, joins);
      return pair;
    }
    into.state = hit.state;
    into.panel = hit.panel;
    if ('message' in hit.pair) {
      return hit.pair;
    }
    // The merge names the two panels by the points asked about, as `planMerge` names them.
    const merge: LineChange = {...hit.pair.merge, points: [held.panel.point, (held.across as SelectedPanel).point]};
    return {...hit.pair, merge, ctx: {...ctx, changes: [...ctx.changes, merge]}};
  };
  return on;
}

/**
 * The joins of two kept panels inside a slant, kept with the kept panels before them (TASK-0085, twelfth round). Selecting a
 * border on the page checks that its two panels join (`slantPairOnOutlines`), the slant itself joins them again
 * (`changeOnOutlines`), and the check of the slanted border after it joins the same two once more: each was about 40 ms on
 * the tablet's measure. One join answers all three when the panels, the request, the options and the earlier changes are
 * the same; only the points that name the panels in the merge are those of the later question.
 */
type JoinedOnce = {
  request: number;
  parts: [NonNullable<ReturnType<typeof keptRectOf>>, NonNullable<ReturnType<typeof keptRectOf>>];
  asked: [SelectedPanel, SelectedPanel];
  options: string; ctx: PlanContext; pair: ReturnType<typeof joinPair>; state?: CutState; panel?: SelectedPanel};
const joinedOnce = new WeakMap<CutState, JoinedOnce[]>();

/** True when two panels have the same cells, bounds and rectangles: the merge reads nothing else of them but their points. */
function samePanelCells(a: SelectedPanel, b: SelectedPanel): boolean {
  if (a === b) {
    return true;
  }
  const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
  if (!!a.emptyPage !== !!b.emptyPage || !same(a.bounds, b.bounds) || !same(a.rects, b.rects)) {
    return false;
  }
  const [r, s] = [a.region, b.region];
  if (r === s) {
    return true;
  }
  if (r.cols !== s.cols || r.rows !== s.rows || r.cell !== s.cell) {
    return false;
  }
  for (let i = 0; i < r.cells.length; i++) {
    if (r.cells[i] !== s.cells[i]) {
      return false;
    }
  }
  return true;
}

/** What `planPageLine` planned, as the plan keeps a planner's answer: the panels it left as they were are its refused ones. */
function lineAnswer(done: ReturnType<typeof planPageLine>): PlannerAnswer {
  const {change, message, ends, ...rest} = done;
  const {fallbackPx, slanted, point, refused} = rest as {fallbackPx?: number; slanted?: number; point?: Point; refused?: {point: Point; message: string}[]};
  const {borders} = rest as {borders?: [BorderStretch, BorderStretch]};
  const report = {...(ends ? {ends} : {}), ...(borders ? {borders} : {}), ...(fallbackPx !== undefined ? {fallbackPx} : {}), ...(slanted !== undefined ? {slanted} : {})};
  return {changes: change ? [change] : [], message, refused: point ? [{point, message}] : refused ?? [], report};
}

/** The panels a line request works on: all of its panels, or for a line that was moved only those it cut (`cuts`, TASK-0087). */
function linePanels(r: Request, panels: SelectedPanel[]): SelectedPanel[] {
  const cuts = r.kind === 'line' ? r.cuts : undefined;
  return cuts ? panels.filter((_p, i) => cuts.includes(i)) : panels;
}

/**
 * The panels a new line, Grid or Layout works on, found among the kept panels as `resolveSelection` finds them on the
 * cells, with their names; null when they must be found on the cells.
 */
function selectionOnOutlines(plan: Plan, draft: RequestDraft): {panels: SelectedPanel[]; names: PanelRef[]} | null {
  if (!(isSplitRequest(draft) || isChangeOnOutlines(draft)) || !onOutlines(plan.page, draft.kind as OutlineWork)) {
    return null;
  }
  const state = stateAfter(plan.page, plan.steps, plan.steps.length - 1);
  if (!state) {
    return null;
  }
  const panels: SelectedPanel[] = [];
  try {
    for (const p of draft.panels) {
      const found = selectedAt(state, plan.page, p);
      if (found ? found.emptyPage && partialAt(plan, p) : spotAt(plan, p)) {
        return null;
      }
      if (found && !panels.some(q => panelHolds(state, q, p) || panelHolds(state, found, q.point))) {
        panels.push(found);
      }
    }
  } catch (e) {
    if (e instanceof OnCells) {
      return null;
    }
    throw e;
  }
  // A border moves on the first selected panel only.
  panels.splice(0, panels.length, ...panelsMeant(draft, panels));
  // A panel measured after a step on the cells that the outlines cannot name is named on the cells.
  if (panels.some(p => keptRectOf(p)?.unnamed)) {
    return null;
  }
  const names = panels.map((panel): PanelRef => {
    if (panel.emptyPage) {
      return {kind: 'margins', point: panel.point};
    }
    const o = keptRectOf(panel)?.origin;
    return o ? {kind: 'piece', request: o.request, panel: o.panel, piece: o.piece, point: panel.point} : {kind: 'page', point: panel.point};
  });
  return {panels, names};
}

/** The panels, by their place in the request, that a split cut. */
function cutPanels(step: Step): number[] {
  const change = step.changes[0];
  return change && change.kind === 'split' ? step.panels.flatMap((p, i) => (change.points.includes(p.point) ? [i] : [])) : [];
}

const WORK: Record<Request['kind'], LaterWork> = {
  line: 'cut',
  grid: 'cut',
  layout: 'cut',
  merge: 'merge',
  remove: 'remove',
  add: 'style',
  style: 'style',
  move: 'move',
  slant: 'move',
  clear: 'clear',
  start: 'remove',
};
const NARROW = [PANEL_TOO_SMALL_MESSAGE, lineTooNarrowLine(MIN_PANEL_PX), moveTooNarrowLine(MIN_PANEL_PX)];

/**
 * The answer to a press: the new plan, or null with the sentence that says why the plan stays as it was. `from` is the first
 * request worked out (1 is the oldest) and `requests` how many there are, for the log line (`replayLine` in plan.ts).
 * `message`, `refused` and `report` are those of the request added or changed.
 */
export type Attempt = {plan: Plan | null; message: string; refused: Refusal[]; report: PlanReport; from: number; requests: number};

/**
 * Works out the requests from `steps.length` on, on a copy. `old` are the steps of the later requests as they were. The
 * requests in `changed` are the ones the user changed: such a one is refused with its planner's own
 * sentence. Another request is refused when it gives nothing, when it leaves a panel out that it did not leave out before, or
 * when its line misses a panel it cut before.
 */
function workOut(asked: PlanPage, steps: Step[], requests: Request[], old: Map<number, Step>, changed: number[], how: EarlierChange): {steps: Step[]} | {message: string; refused: Refusal[]; report: PlanReport} {
  // After one side of a panel was taken off or put back, the plan is worked out again on the cells (TASK-0109): replayed on
  // the kept outlines it refused changes the cells allow.
  const oneSide = (r: Request) => r.kind === 'add' || (r.kind === 'remove' && !!r.side);
  const page = steps.some(s => oneSide(s.request)) || requests.some(oneSide) ? {...asked, planOn: 'cells' as const} : asked;
  const out = [...steps];
  const later = (kind: Request['kind'], problem: LaterProblem) => ({message: laterRefusedLine(how, WORK[kind], problem, MIN_PANEL_PX), refused: [], report: {}});
  for (const request of requests) {
    const was = old.get(request.id) ?? null;
    const own = changed.includes(request.id);
    const step = workOutOne(page, out, request, was, null);
    if ('problem' in step) {
      // A width that no longer fits a gap says so in its own words, also for a later pick (TASK-0088).
      if (step.problem === 'planner' && (own || step.message === GAP_TOO_NARROW_MESSAGE)) {
        return {message: step.message, refused: step.refused, report: step.report};
      }
      return later(request.kind, step.problem !== 'planner' ? step.problem : step.message === LINE_NO_PANEL_MESSAGE ? 'missed' : NARROW.includes(step.message) ? 'narrow' : 'other');
    }
    if (!own && was) {
      const lost = step.refused.find(x => !was.refused.some(y => y.panel === x.panel));
      if (lost) {
        return later(request.kind, NARROW.includes(lost.message) ? 'narrow' : 'other');
      }
      const cut = cutPanels(step);
      if (request.kind === 'line' && cutPanels(was).some(i => !cut.includes(i))) {
        return later(request.kind, 'missed');
      }
    }
    out.push(step);
  }
  return {steps: out};
}

/**
 * The finished changes for a page and a list of requests, all of them worked out: the pure function behind the plan. The
 * plan itself works out only from the request that changed.
 */
export function workOutAll(page: PlanPage, requests: Request[]): Attempt {
  const r = workOut(page, [], requests, new Map(), requests.slice(-1).map(q => q.id), 'other');
  const base = {from: 1, requests: requests.length};
  if (!('steps' in r)) {
    return {plan: null, ...r, ...base};
  }
  return {plan: {page, steps: r.steps, nextId: Math.max(0, ...requests.map(q => q.id)) + 1}, message: '', refused: [], report: {}, ...base};
}

/**
 * The panels a request is about: the selected ones, but a border moves on the first one only. A panel left out here cannot
 * hold up a later move of an earlier line.
 */
function panelsMeant(draft: RequestDraft, panels: SelectedPanel[]): SelectedPanel[] {
  return draft.kind === 'move' || draft.kind === 'slant' ? panels.filter(p => !p.emptyPage).slice(0, 1) : panels;
}

/**
 * Adds what one press asked. The points of the selection become names of panels, so the request finds them again after an
 * earlier line moved. Start again leaves every request before it out: the page is empty after it, so nothing of them is
 * left to draw or to clear, and Undo brings them back.
 */
export function addRequest(plan: Plan, draft: RequestDraft): Attempt {
  const {page} = plan;
  const start = draft.kind === 'start';
  const steps = start ? [] : plan.steps;
  const outline = start ? null : selectionOnOutlines(plan, draft);
  const panels = start ? [] : outline ? outline.panels : panelsMeant(draft, withSpots(plan, draft.panels, resolveSelection(planWalls(plan), page.size, page.margin, draft.panels).panels));
  const body: RequestBody = draft.kind === 'clear' ? {...draft, counts: panels.map(p => draft.counts[draft.panels.indexOf(p.point)])} : draft;
  const request = {...body, id: plan.nextId, panels: outline ? outline.names : panels.map(p => nameOf(plan, p))} as Request;
  const step = workOutOne(page, steps, request, null, panels);
  const base = {from: steps.length + 1, requests: steps.length + 1};
  if ('problem' in step) {
    return {plan: null, message: 'message' in step ? step.message : '', refused: 'refused' in step ? step.refused : [], report: 'report' in step ? step.report : {}, ...base};
  }
  return {plan: {page, steps: [...steps, step], nextId: plan.nextId + 1}, message: step.message, refused: step.refused, report: step.report, ...base};
}

const samePoint = (p: Point, q: Point) => p.x === q.x && p.y === q.y;

/** What the user did when one request became another, for the sentence of a refusal. */
function howChanged(old: RequestBody, next: RequestBody): EarlierChange {
  if (old.kind === 'line' && next.kind === 'line' && !(samePoint(old.line.a, next.line.a) && samePoint(old.line.b, next.line.b))) {
    return 'line';
  }
  const border = (r: RequestBody) => r.kind === 'move' || r.kind === 'slant';
  return border(old) && border(next) ? 'border' : 'other';
}

/**
 * Changes what an earlier request holds, such as the place of its line or its number of columns, for the same panels. The
 * requests from it on are worked out again on a copy. When one of them can no longer be done, the plan stays as it was and
 * `message` says why.
 */
export function changeRequest(plan: Plan, id: number, next: RequestBody): Attempt {
  const index = plan.steps.findIndex(s => s.request.id === id);
  const none = {refused: [], report: {}, requests: plan.steps.length};
  if (index < 0) {
    return {plan: null, message: '', from: plan.steps.length + 1, ...none};
  }
  const old = plan.steps[index].request;
  const request = {...next, id, panels: old.panels} as Request;
  const later = plan.steps.slice(index);
  const requests = [request, ...later.slice(1).map(s => s.request)];
  const r = workOut(plan.page, plan.steps.slice(0, index), requests, new Map(later.map(s => [s.request.id, s])), [id], howChanged(old, next));
  const from = index + 1;
  if (!('steps' in r)) {
    return {plan: null, ...none, ...r, from};
  }
  const step = r.steps[index];
  return {plan: {...plan, steps: r.steps}, ...none, message: step.message, refused: step.refused, report: step.report, from};
}

/** Takes an earlier request out. Refused, like a change, when a later request was built on it. */
export function removeRequest(plan: Plan, id: number): Attempt {
  const index = plan.steps.findIndex(s => s.request.id === id);
  const none = {message: '', refused: [], report: {}, from: index < 0 ? plan.steps.length + 1 : index + 1, requests: plan.steps.length - (index < 0 ? 0 : 1)};
  if (index < 0) {
    return {plan: null, ...none};
  }
  const later = plan.steps.slice(index + 1);
  const r = workOut(plan.page, plan.steps.slice(0, index), later.map(s => s.request), new Map(later.map(s => [s.request.id, s])), [], 'remove');
  return 'steps' in r ? {...none, plan: {...plan, steps: r.steps}} : {...none, ...r, plan: null};
}

// ---- Holding a planned line (TASK-0059) or a border on the page (TASK-0060) ------------------------------------------

/** One planned line by name: the request that holds it, and its number in that request (0 for a line added by itself, and for a border it moved). */
export type LineRef = {request: number; line: number};
/** A border that is on the page already and that no request has moved yet, by a point in its gap: the middle of the stretch. */
export type BorderRef = {at: Point};
export type HeldRef = LineRef | BorderRef;
/** A line that can be held: its name, where it lies (`HeldLine`), and its gap in page pixels, 0 for a border with no gap. */
export type HeldPageLine = HeldLine & {ref: HeldRef; gap: number; atEdge?: true};
/** A planned line, or a border a request moved. */
export type PlannedPageLine = HeldPageLine & {ref: LineRef};

const isBorderRef = (ref: HeldRef): ref is BorderRef => 'at' in ref;
/** How far from the middle of its gap a border on the page is looked for again (`BorderRef`), in page pixels. */
const BORDER_AGAIN_PX = 8;

/** The panels of a Grid or a Layout as lines, one entry per panel of the request; null for one it did not split. */
function waysOf(page: PlanPage, steps: Step[], index: number): (WayLines | null)[] {
  const step = steps[index];
  const memory = keptOf(step);
  const {request: r} = step;
  const way = splitWayOf(r);
  if (!memory.ways && way) {
    const before = steps.slice(0, index);
    const cut = cutPanels(step);
    // A step worked out on outlines measured its panels there (`known`), so its lines come from those facts.
    const facts = keptOf(step).state && step.panels.every(p => keptFactsOf(p)) ? (p: SelectedPanel) => keptFactsOf(p) as PanelToSplit : null;
    const ways = facts
      ? linesOfWay(page.walls, step.panels, way, (r as Request & {options: LineOptions}).options, null, facts)
      : onWalls(page, r.kind as OutlineWork, () => linesOfWay(wallsAfter(page, steps, index - 1), step.panels, way, (r as Request & {options: LineOptions}).options, contextOf(page, before.flatMap(s => s.changes))));
    memory.ways = ways.map((w, i) => (cut.includes(i) ? w : null));
  }
  return memory.ways ?? [];
}

/** The border a move or a new slant is about, as it was before that step; null for one that is gone. */
function borderBefore(plan: Plan, index: number): DrawnBorder | null {
  const {page, steps} = plan;
  const {request, panels} = steps[index];
  const memory = keptOf(steps[index]);
  if (memory.border === undefined) {
    const panel = panels.find(p => !p.emptyPage);
    const moves = request.kind === 'move' || request.kind === 'slant';
    if (moves && panel) {
      const walls = wallsAfter(page, steps, index - 1);
      const ctx = contextOf(page, steps.slice(0, index).flatMap(s => s.changes));
      // With several panels on a side the border is the whole run (TASK-0173); its middle may lie in a gap between two of
      // them, so it is then read beside the panel across.
      const {across, more} = steps[index];
      const level = request.side === 'top' || request.side === 'bottom';
      const along = more && across ? (level ? across.bounds.left + across.bounds.right : across.bounds.top + across.bounds.bottom) / 2 : null;
      const found = borderOf(walls, panel, request.side, ctx, null, along);
      memory.border = found && wholeRunBorder(walls, found, ctx);
    } else {
      memory.border = null;
    }
  }
  return memory.border;
}

/** The lines the step at this index put in, also those that no longer show. */
function linesOfStep(plan: Plan, index: number): PlannedPageLine[] {
  const {request: r, report} = plan.steps[index];
  switch (r.kind) {
    case 'line': {
      const {direction} = r.line;
      return report.ends && report.borders ? [{ref: {request: r.id, line: 0}, gap: r.options.gaps[direction], direction, ends: report.ends, borders: report.borders}] : [];
    }
    case 'grid':
    case 'layout':
      return waysOf(plan.page, plan.steps, index)
        .flatMap(w => w?.lines ?? [])
        .map(({direction, ends, borders}, line) => ({ref: {request: r.id, line}, gap: r.options.gaps[direction], direction, ends, borders}));
    case 'move': {
      // A border at the edge of the page is gone; Undo brings it back.
      const was = r.distance === 'edge' ? null : borderBefore(plan, index);
      if (!was) {
        return [];
      }
      const middle = heldMiddle(was);
      const by = r.distance as number;
      const {a, b} = moveGrip(was, 'middle', was.direction === 'sideBySide' ? {x: middle.x + by, y: middle.y} : {x: middle.x, y: middle.y + by});
      return [{ref: {request: r.id, line: 0}, gap: was.gap, direction: was.direction, ends: [a, b], borders: was.borders}];
    }
    case 'slant':
      return report.ends && report.borders ? [{ref: {request: r.id, line: 0}, gap: r.options.gaps[r.line.direction], direction: r.line.direction, ends: report.ends, borders: report.borders}] : [];
    default:
      return [];
  }
}

// ---- Answers kept for one plan (TASK-0076) ---------------------------------------------------------------------------
// A plan never changes once made: every press makes a new plan object, and Undo goes back to an old one. So an answer worked
// out for one plan object can be kept with it and given again. The tables are keyed by the plan object itself, so a new
// plan starts with nothing kept, and the answers go when the plan goes.

/** For each plan, its answers by the name of the question. */
type KeptAnswers = WeakMap<Plan, Map<string, unknown>>;

/** The answer kept for this plan and key, or `work`'s answer, which is then kept. */
function keptFor<T>(table: KeptAnswers, plan: Plan, key: string, work: () => T): T {
  let answers = table.get(plan);
  if (!answers) {
    answers = new Map();
    table.set(plan, answers);
  }
  if (answers.has(key)) {
    return answers.get(key) as T;
  }
  const answer = work();
  answers.set(key, answer);
  return answer;
}

const keyOfPoint = (p: Point) => p.x + ',' + p.y;
const keyOfRef = (ref: HeldRef) => (isBorderRef(ref) ? 'at ' + keyOfPoint(ref.at) : ref.request + '/' + ref.line);

const keptHeldLines: KeptAnswers = new WeakMap();
const keptBorders: KeptAnswers = new WeakMap();
const keptSlants: KeptAnswers = new WeakMap();
const keptSettings: KeptAnswers = new WeakMap();
const keptAlong: KeptAnswers = new WeakMap();
const keptRuns: KeptAnswers = new WeakMap();
const keptPlaces: KeptAnswers = new WeakMap();
const keptStretches: KeptAnswers = new WeakMap();
const keptAllPanels: KeptAnswers = new WeakMap();
const keptInStretches: KeptAnswers = new WeakMap();

/**
 * Every planned line that shows and can be held, oldest first: added by itself, or by a Grid or a Layout, and each border a
 * request moved. The list is kept with the plan; callers only read it.
 */
export function heldLines(plan: Plan): PlannedPageLine[] {
  return keptFor(keptHeldLines, plan, '', () => {
    const shown = plannedLines(planChanges(plan));
    return plan.steps.flatMap((_s, i) => linesOfStep(plan, i).filter(l => lineShows(l, l.gap, shown)).map(l => shownNow(plan, i, l)));
  });
}

/** A border on the page as a held line, or null when there is none at this place now. The answer is kept with the plan. */
function drawnBorder(plan: Plan, at: Point, reach: number, tap = false): DrawnBorder | null {
  return keptFor(keptBorders, plan, keyOfPoint(at) + ' ' + reach, () => onWalls(plan.page, 'taps', () => borderUnder(tapWalls(plan), at, reach, contextOf(plan.page, planChanges(plan)), sidesFor(plan, tap))));
}

/**
 * The walls a tap reads: on a plan that keeps its panels (`stateNow`), the walls answered one cell at a time, with the
 * panels on them looked up among its outlines (`keptFinder`); else the plan's walls. So a tap after a press worked out on
 * outlines builds no walls and fills no panel.
 */
function tapWalls(plan: Plan): CellGrid {
  return timePart('walls', () => tapWallsOf(plan));
}

/** `tapWalls` without its clock. */
function tapWallsOf(plan: Plan): CellGrid {
  const state = stateNow(plan);
  if (!state) {
    return planWalls(plan);
  }
  // The outlines look up on these walls the panels they keep (`outlinesFromState`).
  outlinesOf(plan);
  return wallsOf(state);
}

// ---- The kept outlines (TASK-0080) ----------------------------------------------------------------------------------

const keptOutlines = new WeakMap<Plan, Outlines>();

/**
 * The outlines of a plan's panels (shapes.ts), measured once and kept with the plan. The main page asks for them right
 * after each press, so the taps that follow read them; the first tap asks for them on a plan that has none yet.
 */
export function outlinesOf(plan: Plan): Outlines {
  let known = keptOutlines.get(plan);
  if (!known) {
    // With nothing planned, the page as read: the first press then carries the panels it leaves as they were (TASK-0081).
    const state = stateMeasuredNow(plan) ?? (plan.steps.length === 0 && onOutlines(plan.page, 'taps') ? firstState(plan.page) : null);
    const ctx = contextOf(plan.page, planChanges(plan));
    // The facts a cut measured hold for the sides when the changes since are none: no Clear came after the last step.
    const factsFromCut = plan.steps.length > 0 && plan.steps[plan.steps.length - 1].request.kind !== 'clear';
    known = state ? outlinesFromState(state, ctx, () => planWalls(plan), factsFromCut) : onWalls(plan.page, 'taps', () => measureOutlines(planWalls(plan), ctx));
    keptOutlines.set(plan, known);
  }
  return known;
}

/** True when the plan's outlines were measured already, so a tap reads them with no measuring. */
export function outlinesKept(plan: Plan): boolean {
  return keptOutlines.has(plan);
}

/**
 * Measures the sides of one more kept panel of the plan's outlines that no tap has asked about yet, as the main page does
 * while it waits for a tap (TASK-0085, twelfth round). When the outlines are not kept yet, this call finds them and measures
 * no panel. False when no panel is left to measure, or when taps do not read the outlines on this page.
 */
export function measureOneMore(plan: Plan): boolean {
  if (!onOutlines(plan.page, 'taps')) {
    return false;
  }
  if (!outlinesKept(plan)) {
    outlinesOf(plan);
    return true;
  }
  return measureOneKept(outlinesOf(plan));
}

/**
 * Whether a question reads the kept outlines: taps work on outlines, and the outlines are measured already or `measure`
 * is true. A tap measures them when they are not kept yet; a render right after a press does not, and asks the cells,
 * because the main page measures the outlines just after that render. Both give the same answer.
 */
const readsOutlines = (plan: Plan, measure: boolean) => onOutlines(plan.page, 'taps') && (measure || outlinesKept(plan));

/** Where the border under a tap reads a panel's sides: the kept outlines (`readsOutlines`), else null (the cells). */
function sidesFor(plan: Plan, measure: boolean): SidesOf | null {
  // The outlines are measured at the first panel asked about, not before.
  return readsOutlines(plan, measure) ? panel => keptSides(outlinesOf(plan))(panel) : null;
}

/** Where the panel under a tap is looked up: the kept outlines (`readsOutlines`), else null (the cells). */
function finderFor(plan: Plan, measure: boolean): PanelFinder | null {
  return readsOutlines(plan, measure) ? p => keptFinder(outlinesOf(plan))(p) : null;
}

const asHeld = (b: DrawnBorder): HeldPageLine => ({ref: {at: heldMiddle(b)}, direction: b.direction, ends: b.ends, borders: b.borders, gap: b.gap, ...(b.atEdge ? {atEdge: true as const} : {})});

/** The planned line as its request has it: what a move of it is worked out from. */
function planLine(plan: Plan, ref: HeldRef): HeldPageLine | null {
  if (isBorderRef(ref)) {
    return heldLine(plan, ref);
  }
  const index = plan.steps.findIndex(s => s.request.id === ref.request);
  return index < 0 ? null : linesOfStep(plan, index)[ref.line] ?? null;
}

/**
 * How far along a line, from its first end, its drawn borders reach after these changes, or null when none of them is
 * drawn: the black lines that lie in its gap, as `lineShows` finds them, whatever its slant.
 */
function drawnExtent(changes: PlannedChange[], line: HeldPageLine): [number, number] | null {
  const [p, r] = line.ends;
  const length = Math.hypot(r.x - p.x, r.y - p.y);
  const d = {x: (r.x - p.x) / length, y: (r.y - p.y) / length};
  const along = (s: Point) => d.x * (s.x - p.x) + d.y * (s.y - p.y);
  const off = (s: Point) => Math.abs(d.x * (s.y - p.y) - d.y * (s.x - p.x));
  const runs = plannedLines(changes)
    .filter(l => !l.white && off(l.a) <= line.gap / 2 + 2 && off(l.b) <= line.gap / 2 + 2)
    .map(l => [Math.min(along(l.a), along(l.b)), Math.max(along(l.a), along(l.b))])
    .filter(([from, to]) => Math.min(to, length) - Math.max(from, 0) > 2 * CELL);
  return runs.length > 0 ? [Math.min(...runs.map(s => s[0])), Math.max(...runs.map(s => s[1]))] : null;
}

/**
 * A planned line as the panels are now (TASK-0139): its ends move along it as far as the ends of its drawn borders moved
 * with the requests after its own, and so do the borders its end grips slide on.
 */
function shownNow<T extends HeldPageLine>(plan: Plan, index: number, line: T): T {
  if (index >= plan.steps.length - 1) {
    return line;
  }
  const then = drawnExtent(plan.steps.slice(0, index + 1).flatMap(s => s.changes), line);
  const now = drawnExtent(planChanges(plan), line);
  if (!then || !now || (now[0] === then[0] && now[1] === then[1])) {
    return line;
  }
  const [p, r] = line.ends;
  const length = Math.hypot(r.x - p.x, r.y - p.y);
  const moved = (s: Point, by: number): Point => ({x: s.x + (by * (r.x - p.x)) / length, y: s.y + (by * (r.y - p.y)) / length});
  const by = [now[0] - then[0], now[1] - then[1]];
  const [a, b] = line.ends.map((e, i) => moved(e, by[i]));
  const [u, v] = line.borders.map((border, i): BorderStretch => [moved(border[0], by[i]), moved(border[1], by[i])]);
  return {...line, ends: [a, b], borders: [u, v]};
}

/**
 * The name a held line goes by on this plan. A border on the page is named by its place, and a request can since have moved or
 * drawn it again there, as a Gap pick does. The request's line is then the held one, as a tap would find it (`heldLineAt`);
 * else the border and that line would count as two pieces in one place (TASK-0153).
 */
function namedNow(plan: Plan, ref: HeldRef): HeldRef {
  const border = isBorderRef(ref) ? drawnBorder(plan, ref.at, BORDER_AGAIN_PX) : null;
  if (!border) {
    return ref;
  }
  const here = asHeld(border);
  const middle = alongOf(here, heldMiddle(here));
  const over = (l: HeldPageLine) => {
    const [from, to] = l.ends.map(e => alongOf(here, e)).sort((a, b) => a - b);
    return middle >= from && middle <= to && inLine(here, l);
  };
  return [...heldLines(plan)].reverse().find(l => isMovedBorder(plan, l.ref) && over(l))?.ref ?? ref;
}

/** True for a held line that is a border of the page, also one a request moved; a side at the page edge is not. */
function onPageBorder(plan: Plan, ref: HeldRef): boolean {
  if (!isBorderRef(ref)) {
    return isMovedBorder(plan, ref);
  }
  const held = heldLine(plan, ref);
  return !!held && !held.atEdge;
}

/**
 * The planned line or the border on the page with this name, as the picture shows it, or null when it is not there. A move of
 * a planned line is worked out from the line as its request has it (`planLine`).
 */
export function heldLine(plan: Plan, ref: LineRef): PlannedPageLine | null;
export function heldLine(plan: Plan, ref: HeldRef): HeldPageLine | null;
export function heldLine(plan: Plan, held: HeldRef): HeldPageLine | null {
  const ref = namedNow(plan, held);
  if (isBorderRef(ref)) {
    const found = drawnBorder(plan, ref.at, BORDER_AGAIN_PX);
    return found && asHeld(found);
  }
  const index = plan.steps.findIndex(s => s.request.id === ref.request);
  const line = index < 0 ? null : linesOfStep(plan, index)[ref.line] ?? null;
  return line && shownNow(plan, index, line);
}

/**
 * The line under a tap: the nearest one with the tap in its gap, or within `reach` page pixels of the gap. It is a planned
 * line, or a border that is on the page already (TASK-0060), whoever drew it. The two borders of a planned line are found
 * as a border too; the planned line wins there, so it is still changed in its own request.
 */
export function heldLineAt(plan: Plan, p: Point, reach: number, selection: Point[] = []): HeldPageLine | null {
  const found = lineUnder(plan, p, reach, selection);
  // Where two gaps cross, the tap is past the end of each border across the line it is meant for.
  const [from, to] = found ? found.ends.map(e => alongOf(found, e)) : [0, -1];
  const beside = found && alongOf(found, p) >= from && alongOf(found, p) <= to;
  return beside ? found : betweenPieces(plan, p, reach, selection) ?? found;
}

/** The side of a panel that faces a line across the page: the panel left of an upright line, or above a level one. */
const facingSide = (line: {direction: SplitDirection}): Side => (line.direction === 'sideBySide' ? 'right' : 'bottom');

/** True for a panel whose `side` can lie on a held line, carried on over the height or width of the panel; others are not measured. */
function liesBeside(held: HeldPageLine, side: Side): (panel: SelectedPanel) => boolean {
  const toSide = side === 'right' || side === 'bottom' ? -held.gap / 2 : held.gap / 2;
  return ({bounds}) => {
    const at = (held.direction === 'sideBySide' ? [bounds.top, bounds.bottom] : [bounds.left, bounds.right]).map(v => acrossAt(held, v) + toSide);
    // Pieces that lean a little differently, up to `IN_LINE_DEG`, lie further from the held line the further off they are.
    const [from, to] = held.direction === 'sideBySide' ? [bounds.top, bounds.bottom] : [bounds.left, bounds.right];
    const room = 32 + Math.tan((IN_LINE_DEG * Math.PI) / 180) * Math.abs((from + to) / 2 - alongOf(held, heldMiddle(held)));
    return bounds[side] >= Math.min(...at) - room && bounds[side] <= Math.max(...at) + room;
  };
}

/** True when a place along a held line lies between its ends. */
function alongside(line: HeldPageLine, p: Point): boolean {
  const [from, to] = [alongOf(line, line.ends[0]), alongOf(line, line.ends[1])];
  return alongOf(line, p) >= Math.min(from, to) && alongOf(line, p) <= Math.max(from, to);
}

/**
 * The stretches of a planned line as the page shows them (TASK-0158): the borders between two panels that lie along it. A
 * line across several rows has one for each row, also when one cut made them or a later line cut across it.
 */
function stretchesOf(plan: Plan, line: PlannedPageLine): DrawnBorder[] {
  return keptFor(keptStretches, plan, keyOfRef(line.ref), () => {
    const side = facingSide(line);
    return allPanels(plan)
      .filter(liesBeside(line, side))
      .flatMap(panel => {
        const found = onWalls(plan.page, 'taps', () => borderOf(tapWalls(plan), panel, side, contextOf(plan.page, planChanges(plan)), sidesFor(plan, true)));
        return found?.across && inLine(line, asHeld(found)) && alongside(line, heldMiddle(found)) ? [found] : [];
      });
  });
}

/** True when a selected panel lies on either side of a border. */
const besideBorder = (selected: SelectedPanel[], border: DrawnBorder) =>
  selected.some(p => cellIn(border.panel.region, p.point) || (border.across !== null && cellIn(border.across.region, p.point)));

/**
 * True when a later press changed one stretch of this planned line as a border of the page (TASK-0158): it moved or slanted
 * it, or gave it a width or colour of its own. The request no longer says where all of the line lies.
 */
function changedInPart(plan: Plan, line: PlannedPageLine): boolean {
  const index = plan.steps.findIndex(s => s.request.id === line.ref.request);
  // The line as its request has it: the one shown ends where a later press took a stretch off its end, so it cannot see that one.
  const own = linesOfStep(plan, index)[line.ref.line] ?? line;
  const on = (p: Point) => alongside(own, p) && acrossFrom(own, p) <= own.gap / 2 + 2;
  return plan.steps.some((s, i) => {
    const r = s.request;
    if (i <= index) {
      return false;
    }
    if (r.kind === 'style') {
      const at = r.facing ?? (r.line && isBorderRef(r.line) ? r.line.at : null);
      return !!at && on(at);
    }
    const was = r.kind === 'move' || r.kind === 'slant' ? borderBefore(plan, i) : null;
    return !!was && inLine(own, asHeld(was)) && on(heldMiddle(was));
  });
}

/**
 * True when a planned line is not held as its request has it, but stretch by stretch, as borders of the page (TASK-0158):
 * a later press changed one stretch, or the selected panels lie beside some of its stretches and not beside all.
 */
function heldInStretches(plan: Plan, line: PlannedPageLine, selection: Point[]): boolean {
  const kind = plan.steps.find(s => s.request.id === line.ref.request)?.request.kind;
  if (kind !== 'line' && kind !== 'grid' && kind !== 'layout') {
    return false;
  }
  return keptFor(keptInStretches, plan, alongKey(line.ref, selection), () => {
    if (changedInPart(plan, line)) {
      return true;
    }
    const selected = selection.length > 0 ? panelsAt(plan, selection).filter(p => !p.emptyPage) : [];
    // Stretches are measured only for a line that runs along a selected panel.
    if (!selected.some(p => runsAlong(line, p))) {
      return false;
    }
    const stretches = stretchesOf(plan, line);
    // A thin strip between two borders is a gap, no panel (TASK-0147); it is told apart only when it would count.
    const strip = (b: DrawnBorder) => [b.panel, b.across as SelectedPanel].some(q => isGapSpace(tapWalls(plan), q));
    return stretches.some(b => besideBorder(selected, b)) && stretches.some(b => !besideBorder(selected, b) && !strip(b));
  });
}

/** How far up, down, left and right of a tap between two rows or columns their pieces of a line are looked for. */
const BETWEEN_PX = [32, 64, 112];
/** How far to each side of the tap a border is looked for before a piece of a line is: half a wide gap and more. */
const BETWEEN_ACROSS_PX = 64;

/**
 * The line a tap between two rows or columns is on (TASK-0147): no panel is under the tap, and a piece of one line lies on
 * each side of it. Of the two, the one beside a selected panel is named, else the upper or left one.
 */
function betweenPieces(plan: Plan, p: Point, reach: number, selection: Point[]): HeldPageLine | null {
  const finder = finderFor(plan, true);
  if (finder ? finder(p).kind === 'panel' : panelsAt(plan, [p]).some(q => !q.emptyPage)) {
    return null;
  }
  // Where two gaps cross, a line each way runs between pieces: the one the tap is nearer to wins.
  const walls = tapWalls(plan);
  // Looking for a line measures the panels there, so it is done only where a border can lie beside the tap (cell by cell).
  const borderNear = (at: Point, direction: SplitDirection) =>
    Array.from({length: Math.floor((2 * BETWEEN_ACROSS_PX) / walls.cell) + 1}, (_x, k) => k * walls.cell - BETWEEN_ACROSS_PX).some(by =>
      cellIn(walls, direction === 'sideBySide' ? {x: at.x + by, y: at.y} : {x: at.x, y: at.y + by}),
    );
  const [best] = (['sideBySide', 'stacked'] as const).flatMap(direction => {
    const places = (way: -1 | 1) =>
      BETWEEN_PX.map(far => ({far, at: direction === 'sideBySide' ? {x: p.x, y: p.y + way * far} : {x: p.x + way * far, y: p.y}})).filter(x => borderNear(x.at, direction));
    const [above, below] = [places(-1), places(1)];
    if (above.length === 0 || below.length === 0) {
      return [];
    }
    const piece = (way: -1 | 1) => {
      for (const {far, at} of way < 0 ? above : below) {
        const found = lineUnder(plan, at, reach + far / 2, selection);
        if (found && found.direction === direction && way * (alongOf(found, found.ends[way < 0 ? 1 : 0]) - alongOf(found, p)) >= 0) {
          return found;
        }
      }
      return null;
    };
    // The second piece is looked for only when the first can be one.
    const before = piece(-1);
    if (!before || acrossFrom(before, p) > before.gap / 2 + reach) {
      return [];
    }
    const after = piece(1);
    return after && inLine(before, after) ? [{before, after, off: acrossFrom(before, p)}] : [];
  }).sort((a, b) => a.off - b.off);
  if (!best) {
    return null;
  }
  const selected = panelsAt(plan, selection).filter(q => !q.emptyPage);
  const beside = (l: HeldPageLine) => selected.some(q => runsAlong(l, q));
  return !beside(best.before) && beside(best.after) ? best.after : best.before;
}

/** The planned line or the border under a point (`heldLineAt`). */
function lineUnder(plan: Plan, p: Point, reach: number, selection: Point[]): HeldPageLine | null {
  const near = heldLines(plan)
    .map(held => ({held, ...awayFrom(held, p)}))
    .filter(l => l.gap <= reach)
    .sort((k, l) => k.gap - l.gap || k.line - l.line)
    .find(l => !heldInStretches(plan, l.held, selection));
  const border = drawnBorder(plan, p, reach, true);
  if (!border) {
    return near?.held ?? null;
  }
  return near && near.gap <= awayFrom(border, p).gap + CELL ? near.held : asHeld(border);
}

/** Why a tap in no panel found no line either, when it is on a border that cannot be selected; '' for any other tap (TASK-0064). */
export function whyNoLineAt(plan: Plan, p: Point, reach: number): string {
  return onWalls(plan.page, 'taps', () => besideOtherShape(tapWalls(plan), p, reach, contextOf(plan.page, planChanges(plan)), sidesFor(plan, true))) ? BORDER_NOT_HELD_MESSAGE : '';
}

/** Why the end grips of a held line are left out and its slant cannot change, for the message line; '' when it can (TASK-0060). */
export function whyNoSlant(plan: Plan, ref: HeldRef): string {
  const at = borderHeld(plan, ref);
  if (!at) {
    return '';
  }
  // A side at the page edge has its middle grip only (TASK-0116).
  if (at.border.atEdge) {
    return EDGE_SIDE_MESSAGE;
  }
  if (!at.border.across) {
    return keptFor(keptSlants, plan, 'outer ' + keyOfRef(ref), () => outerSlantProblem(at.walls, at.border.panel, at.border.side, at.ctx));
  }
  const pair = slantPair(plan, ref, at);
  return 'message' in pair ? severalProblem(plan, ref, at) ?? pair.message : '';
}

/**
 * For a border with several panels on a side, which two panels alone cannot answer for: why it cannot slant, or '' when it
 * can (TASK-0173). Null for any other border.
 */
function severalProblem(plan: Plan, ref: HeldRef, at: BorderHeld): string | null {
  return keptFor(keptSlants, plan, 'run ' + keyOfRef(ref), () => onWalls(plan.page, 'taps', () => runSlantProblem(at.walls, at.border.panel, at.border.side, at.ctx)));
}

/** For a joined pair worked out on the kept panels, the kept panels after its merge: snapping a slant reads them. */
const slantStates = new WeakMap<object, CutState>();

/**
 * The two panels beside a held border, joined as a slant of it would join them (`joinPair`), or the sentence why they cannot
 * be. It tries a whole merge, so the answer is kept with the plan: selecting the border, each render after it, Undo back to
 * this plan and the slant itself ask it once.
 */
function slantPair(plan: Plan, ref: HeldRef, at: BorderHeld): ReturnType<typeof joinPair> {
  return keptFor(keptSlants, plan, keyOfRef(ref), () => slantPairOnOutlines(plan, at) ?? joinPair(at.walls, at.border, at.border.options, at.ctx));
}

/**
 * `slantPair` worked out on the kept panels (TASK-0085, tenth round): the merge is planned on the walls read one cell at a
 * time, and the joined panel is found among the panels kept after it, as a slant on outlines finds it (`joinedOnOutlines`).
 * Null when the page is planned on the cells or a panel beside the border is not kept: the cells answer then.
 */
function slantPairOnOutlines(plan: Plan, at: BorderHeld): ReturnType<typeof joinPair> | null {
  const {page, steps} = plan;
  if (!onOutlines(page, 'slant')) {
    return null;
  }
  const before = stateAfter(page, steps, at.index - 1);
  if (!before) {
    return null;
  }
  try {
    // Two boxes are joined faster on the cells (9.4 ms against 14 ms on the page of six panels): the kept panels pay off
    // only where a panel beside the border is kept by its cells, such as one with a slanted side, whose fill is slow.
    const parts = [at.border.panel, at.border.across].map(p => (p ? keptRectOf(p) ?? keptRectOf(selectedAt(before, page, p.point) ?? p) : null));
    if (parts.every(p => !p || p.rect)) {
      return null;
    }
    // The joined panel is named by the request the slant has or would get, so the slant can use this join (`joinedOnce`).
    const joined: JoinedOnOutlines = {};
    const joinedOn = joinedOnOutlines(page, before, steps[at.index]?.request.id ?? plan.nextId, joined);
    const pair = withWallsMaker(makerOn(page, before), () => joinPair(wallsOf(before), at.border, at.border.options, at.ctx, joinedOn));
    if (!('message' in pair) && joined.state) {
      slantStates.set(pair, joined.state);
    }
    return pair;
  } catch (e) {
    if (e instanceof OnCells) {
      countFallback('slant check: ' + e.kind);
      return null;
    }
    throw e;
  }
}

/**
 * What the user did to a held line: let go of a grip at a page point, with Snap on or off, or pressed − or + (`by` -1 or
 * 1) on the place of an end, on the angle, or `across`, which moves the whole line as its middle grip does (TASK-0141). With `together`, the selected panels, the pieces in line
 * are held as one with it (`alongWith`, TASK-0147); without it the held line moves alone. `place` puts the line there.
 */
export type LineAsk = {line: HeldRef; together?: Point[]} & ({grip: LineGrip; to: Point; snap: boolean} | {nudge: 'from' | 'to' | 'across' | 'angle'; by: 1 | -1; about?: LineGrip} | {place: PageLine});

/**
 * The answer to a `LineAsk`. `line` is the line's name afterwards, which is a new one for a line of a Grid and for a
 * border on the page that moves for the first time. `snapped` and `degrees` name the place or the angle it snapped to.
 * `plan` is the same plan when the line did not move. `border` is true for a border on the page (`borderLogLine` in plan.ts).
 */
export type LineAttempt = Attempt & {line: HeldRef; snapped: SnapKind | null; degrees: number | null; border?: true; together?: true};

/**
 * Moves or slants a held line, as one change to its request; a border on the page gets a request of its own (`changeBorder`).
 * With Snap on, the line goes to the nearest target; when it would be refused there, it goes where it was put. A line of a
 * Grid or a Layout becomes an ordinary line (`asLines`).
 */
export function changeLine(plan: Plan, asked: LineAsk): LineAttempt {
  const ask: LineAsk = {...asked, line: namedNow(plan, asked.line)};
  const held = planLine(plan, ask.line);
  if (held && 'nudge' in ask && ask.nudge === 'across') {
    // A line held as one is moved from its own middle: the pieces need not lie on one line, so the tapped one's is not it.
    const m = heldMiddle((ask.together && wholeLine(plan, ask.line, ask.together)) || held);
    const by = ask.by * NUDGE_PX;
    const to = held.direction === 'sideBySide' ? {x: m.x + by, y: m.y} : {x: m.x, y: m.y + by};
    return changeLine(plan, {line: ask.line, together: ask.together, grip: 'middle', to, snap: false});
  }
  const along = held && ask.together && !('place' in ask) ? alongWith(plan, ask.line, ask.together) : [];
  if (held && along.length > 0) {
    const straight = isStraight(wholeLine(plan, ask.line, ask.together as Point[]) as WholeLine);
    return 'grip' in ask && ask.grip === 'middle' && straight ? moveAll(plan, ask, held, along) : turnAll(plan, ask, along);
  }
  // An end grip, − and + start from the ends the picture shows (TASK-0139); a move across keeps the request's own.
  const from = held && !('grip' in ask && ask.grip === 'middle') ? heldLine(plan, ask.line) ?? held : held;
  // A border with several panels on a side is held as far as they reach (TASK-0173): a slant turns that whole line.
  const whole = from && isBorderRef(ask.line) && !('place' in ask) ? wholeRunHeld(plan, ask.line, from) : from;
  return changeAlone(plan, ask, whole, null);
}

/** The middle grip of a line held as one: the held piece goes first, with Snap, and the others as far as it went. */
function moveAll(plan: Plan, ask: LineAsk & {grip: LineGrip; to: Point}, held: HeldPageLine, along: AlongLine[]): LineAttempt {
  const whole = wholeLine(plan, ask.line, ask.together as Point[]) as WholeLine;
  const next = moveGrip(whole, 'middle', ask.to);
  const by = acrossOf(held, next.a) - acrossAt(whole, alongOf(whole, next.a));
  const middle = heldMiddle(held);
  const to = held.direction === 'sideBySide' ? {x: middle.x + by, y: middle.y} : {x: middle.x, y: middle.y + by};
  const first = changeAlone(plan, {...ask, to}, held, inLineTarget(held));
  return first.plan && first.plan !== plan ? takeAlong(plan, first, held, along) : first;
}

/**
 * An end grip, or − and + on an end or the angle, of a line held as one: the whole line turns between its two outer ends
 * and each piece takes its part. The middle grip of a slanted one moves every piece by the same amount. With Snap on the
 * whole line snaps (TASK-0148), its pieces then on the snapped line, unless a piece refuses that. All or none.
 */
function turnAll(plan: Plan, ask: LineAsk, along: AlongLine[]): LineAttempt {
  const whole = wholeLine(plan, ask.line, ask.together as Point[]) as WholeLine;
  const same: LineAttempt = {plan, message: '', refused: [], report: {}, from: plan.steps.length + 1, requests: plan.steps.length, line: ask.line, snapped: null, degrees: null};
  const next = 'grip' in ask ? moveGrip(whole, ask.grip, ask.to) : 'nudge' in ask && ask.nudge !== 'across' ? nudgeLine(whole, ask.nudge, ask.by, ask.about) : null;
  if (!next) {
    return {...same, plan: null};
  }
  const own = heldLine(plan, ask.line) as HeldPageLine;
  const border = isBorderRef(ask.line) ? drawnBorder(plan, ask.line.at, BORDER_AGAIN_PX) : null;
  const mine: AlongLine = border ? {...own, move: moveOf(border.panel, border)} : own;
  // The middle grip moves each piece by the same amount; every other change puts the pieces on the new line.
  const shiftTo = (line: PageLine) => acrossOf(whole, line.a) - acrossAt(whole, alongOf(whole, line.a));
  const shift = 'grip' in ask && ask.grip === 'middle' ? shiftTo(next) : null;
  const shifted = (piece: AlongLine, by: number): PageLine => {
    const [a, b] = piece.ends.map((e): Point => (piece.direction === 'sideBySide' ? {x: e.x + by, y: e.y} : {x: e.x, y: e.y + by}));
    return {a, b, direction: piece.direction};
  };
  /** Each piece onto `line`, or, with `by`, as far across the page as that. */
  const place = (line: PageLine, by: number | null): LineAttempt => {
    let current = plan;
    let answer = same;
    let name = ask.line;
    for (const piece of [mine, ...along]) {
      const target = by !== null ? shifted(piece, by) : partOfLine(piece, line);
      if (!target) {
        return {...same, plan: null, message: LINE_NOT_MOVED_TOGETHER_MESSAGE};
      }
      if (sameLine(piece, target) || carried(plan, current, piece)) {
        continue;
      }
      const a = placePiece(plan, current, piece, target);
      if (!a.plan) {
        return {...same, plan: null, message: a.message, refused: a.refused, report: a.report};
      }
      name = piece === mine ? a.line : name;
      current = a.plan;
      answer = {...a, from: Math.min(answer.from, a.from)};
    }
    return current === plan ? same : {...answer, plan: current, requests: current.steps.length, line: name, snapped: null, degrees: null, together: true};
  };
  const snap = 'grip' in ask && ask.snap ? slantSnapOf(plan, whole, ask.grip, next) : null;
  const angle = !snap && 'grip' in ask && ask.snap && ask.grip !== 'middle' ? snapGripAngle(whole, ask.grip, next, otherSlants(plan, whole)) : null;
  const to = snap ?? angle;
  // As the picture shows it: a snap of the middle grip to a whole gap puts every piece on that gap's line, and any other
  // moves each piece by the same amount.
  const snapped = to && place(to.line, shift !== null && snap?.snapped !== 'gap' ? shiftTo(to.line) : null);
  return to && snapped?.plan ? {...snapped, snapped: snap?.snapped ?? null, degrees: angle?.degrees ?? null} : place(next, shift);
}

/**
 * True when a border of a panel has moved already in this press: it belongs to a run of several panels on a side that
 * moved as one with an earlier piece (TASK-0173).
 */
function carried(before: Plan, plan: Plan, piece: AlongLine): boolean {
  const {move} = piece;
  if (!move) {
    return false;
  }
  const level = (side: Side) => side === 'top' || side === 'bottom';
  return plan.steps.some(
    (s, i) =>
      s !== before.steps[i] &&
      !!s.more &&
      (s.request.kind === 'move' || s.request.kind === 'slant') &&
      level(s.request.side) === level(move.side) &&
      [...s.panels, ...(s.across ? [s.across] : []), ...s.more].some(p => cellIn(p.region, move.panel)),
  );
}

/** Puts one piece of a line held as one at `target`, on the plan with the pieces before it placed. */
function placePiece(before: Plan, plan: Plan, piece: AlongLine, target: PageLine): LineAttempt {
  const same: LineAttempt = {plan, message: '', refused: [], report: {}, from: plan.steps.length + 1, requests: plan.steps.length, line: piece.ref, snapped: null, degrees: null};
  if (piece.move) {
    const {side, panel, options, outer} = piece.move;
    const straight = isStraight(piece) && isStraight({...piece, ends: [target.a, target.b]});
    const body: RequestBody = straight
      ? {kind: 'move', side, distance: Math.round(acrossOf(piece, target.a) - acrossOf(piece, piece.ends[0]))}
      : {kind: 'slant', side, line: target, options, ...(outer ? {outer: true as const} : {})};
    const a = addRequest(plan, {...body, panels: [panel]});
    return {...same, ...a, line: {request: plan.nextId, line: 0}};
  }
  const line = sameOn(before, plan, piece.ref);
  return line ? changeLine(plan, {line, place: target}) : {...same, plan: null, message: LINE_NOT_MOVED_TOGETHER_MESSAGE};
}

/** The name on `plan` of the planned line that `ref` names on `before`: an earlier change can give a line of a Grid a new name. */
function sameOn(before: Plan, plan: Plan, ref: HeldRef): HeldRef | null {
  const mine = planLine(before, ref) as HeldPageLine;
  const same = (k: HeldPageLine) => k.direction === mine.direction && k.ends.every((e, i) => Math.hypot(e.x - mine.ends[i].x, e.y - mine.ends[i].y) < 0.5);
  return heldLines(plan).find(k => same(planLine(plan, k.ref) as HeldPageLine))?.ref ?? null;
}

/**
 * `changeLine` for the held line by itself. `skip` leaves out the Snap targets that lie where the borders that move along
 * are now: they would pull the line back.
 */
function changeAlone(plan: Plan, ask: LineAsk, held: HeldPageLine | null, skip: ((target: SnapTarget, at: number) => boolean) | null): LineAttempt {
  const none = {line: ask.line, snapped: null, degrees: null};
  const same: LineAttempt = {plan, message: '', refused: [], report: {}, from: plan.steps.length + 1, requests: plan.steps.length, ...none};
  const next = held && ('place' in ask ? ask.place : 'grip' in ask ? moveGrip(held, ask.grip, ask.to) : ask.nudge === 'across' ? null : nudgeLine(held, ask.nudge, ask.by, ask.about));
  if (!held || !next) {
    return {...same, plan: null};
  }
  if (isBorderRef(ask.line) || isMovedBorder(plan, ask.line)) {
    return {...changeBorder(plan, ask, held, next, same, skip), border: true};
  }
  const ref = ask.line;
  const go = (line: PageLine) => (sameLine(held, line) ? same : moveLine(plan, ref, line));
  const targets = () => fromOwnPlace(placesOf(plan, {...held, ref}, next), stoodAt(held)).filter(t => !skip?.(t, stoodAt(held)));
  const slant = () => ('grip' in ask ? slantSnapOf(plan, {...held, ref}, ask.grip, next) : null);
  return withSnap(ask, held, next, isStraight(held) ? () => snapLine(next, targets()) : slant, go, () => otherSlants(plan, held), slant);
}

// ---- A straight line snaps to where a slanted gap ends (TASK-0161) -------------------------------------------------

/** How far apart the middle lines of the two slanted borders of a gap may lie, in page pixels: the widest gap and a border. */
const SLANTED_GAP_MAX_PX = GAP_RUN_MAX_PX + 32;
/** How much their leans may differ, as page pixels across for each pixel along (about 1.5 degrees). */
const SLANTED_GAP_LEAN = 0.026;

/**
 * The slanted gaps between two panels of the page as it is now, measured once for a plan, when Snap first asks. A gap is a
 * slanted right side of one panel and the slanted left side of the panel next to it, or a bottom and a top, leaning alike;
 * its middle line runs half way between them. It is read from the panels' sides alone, so no walls are painted and no panel
 * is filled for it.
 */
/** Where every panel of the plan lies, in the order of `panelSidesOfPlan`: a margin needs the panels with no straight side. */
export function panelBoundsOfPlan(plan: Plan): Rect[] {
  return allPanels(plan).map(p => p.bounds);
}

/** The sides of every panel of the plan, as a tap reads them; "Use for new pages" measures the page on them (TASK-0162). */
export function panelSidesOfPlan(plan: Plan): PanelSides[] {
  const panels = allPanels(plan);
  const known = sidesFor(plan, true);
  const sidesOf = known ?? ((p: SelectedPanel) => panelSides(tapWalls(plan), p, contextOf(plan.page, planChanges(plan))));
  return onWalls(plan.page, 'taps', () => panels.map(sidesOf));
}

function slantedGaps(plan: Plan): SlantedGap[] {
  return keptFor(keptPlaces, plan, 'gaps that slant', () => {
    const all = panelSidesOfPlan(plan);
    const out: SlantedGap[] = [];
    for (const [direction, near, far] of [['sideBySide', 'right', 'left'], ['stacked', 'bottom', 'top']] as const) {
      const upright = direction === 'sideBySide';
      const along = (p: Point) => (upright ? p.y : p.x);
      const across = (p: Point) => (upright ? p.x : p.y);
      /** The slanted borders on one side of the panels, each from its lower end along it, with its lean. */
      const borders = (side: Side) =>
        all.flatMap(facts => {
          const slant = facts.kind === 'quad' ? facts.sides[side].slant : null;
          if (!slant) {
            return [];
          }
          const [a, b] = along(slant.a) <= along(slant.b) ? [slant.a, slant.b] : [slant.b, slant.a];
          const lean = (across(b) - across(a)) / (along(b) - along(a));
          return [{from: along(a), to: along(b), lean, at: (s: number) => across(a) + lean * (s - along(a))}];
        });
      const others = borders(far);
      for (const p of borders(near)) {
        for (const q of others) {
          const [from, to] = [Math.max(p.from, q.from), Math.min(p.to, q.to)];
          const apart = q.at((from + to) / 2) - p.at((from + to) / 2);
          if (to - from < MIN_PANEL_PX || apart < -2 || apart > SLANTED_GAP_MAX_PX || Math.abs(p.lean - q.lean) > SLANTED_GAP_LEAN) {
            continue;
          }
          const end = (s: number): Point => (upright ? {x: (p.at(s) + q.at(s)) / 2, y: s} : {x: s, y: (p.at(s) + q.at(s)) / 2});
          out.push({direction, ends: [end(from), end(to)]});
        }
      }
    }
    return out;
  });
}

/** `ctx` as Snap reads it: with the slanted gaps of the page, so a straight line finds where they end. */
export const forSnap = (plan: Plan, ctx: PlanContext): PlanContext => ({...ctx, slanted: () => slantedGaps(plan)});

// ---- Borders in line move together (TASK-0107) ---------------------------------------------------------------------

/** How far the middle of a gap may lie from one straight line with another and be in line with it, in page pixels (TASK-0147). */
const IN_LINE_PX = 8;
/** How far the leans of two pieces of one line may differ, in degrees. */
const IN_LINE_DEG = 1;

/** A point's place across a line: its x for an upright line, its y for a level one. */
const acrossOf = (line: {direction: SplitDirection}, p: Point) => (line.direction === 'sideBySide' ? p.x : p.y);
const alongOf = (line: {direction: SplitDirection}, p: Point) => (line.direction === 'sideBySide' ? p.y : p.x);

/** Where a held line stood across the page, at its middle. */
const stoodAt = (l: HeldLine) => acrossOf(l, heldMiddle(l));

const isStraight = (l: HeldLine) => Math.abs(acrossOf(l, l.ends[0]) - acrossOf(l, l.ends[1])) <= 1e-6;

/** The place across the page of a held line, carried on, at a place along it. */
function acrossAt(l: HeldLine & {direction: SplitDirection}, along: number): number {
  const [a, b] = l.ends;
  return acrossOf(l, a) + ((acrossOf(l, b) - acrossOf(l, a)) * (along - alongOf(l, a))) / (alongOf(l, b) - alongOf(l, a));
}

/** How far across a point lies from a held line carried on. */
const acrossFrom = (l: HeldPageLine, p: Point) => Math.abs(acrossOf(l, p) - acrossAt(l, alongOf(l, p)));

/** True when two lines are pieces of one straight line: they lean alike and the middles of their gaps lie on it. */
function inLine(held: HeldPageLine, l: HeldPageLine): boolean {
  // Two gaps need not be equally wide (TASK-0140): after a snap to a whole gap their middles lie in line.
  if (l.direction !== held.direction || (l.gap === 0) !== (held.gap === 0)) {
    return false;
  }
  const [p, q] = [held, l].map(x => heldNumbers(x).degrees);
  const lean = (((p + q) / 2) * Math.PI) / 180;
  const [m, n] = [heldMiddle(held), heldMiddle(l)];
  const off = (acrossOf(held, n) - acrossOf(held, m)) * Math.cos(lean) - (alongOf(held, n) - alongOf(held, m)) * Math.sin(lean);
  return Math.abs(p - q) <= IN_LINE_DEG && Math.abs(off) <= IN_LINE_PX;
}

/**
 * A line held as one with the pieces in line with it, `pieces` from the top or the left; a line by itself has none. `run`
 * is there when the pieces are borders of a run (TASK-0173): it reaches over the whole run, and over the stretches between
 * the pieces too, where the border of the panel across runs on.
 */
export type WholeLine = HeldPageLine & {pieces?: HeldPageLine[]; run?: HeldPageLine};

/**
 * The held line as the picture shows it and the column numbers it (TASK-0147): from the first end of its first piece to the
 * last end of its last one, with the borders those two ends slide on.
 */
export function wholeLine(plan: Plan, ref: HeldRef, selection: Point[]): WholeLine | null {
  const held = heldLine(plan, ref);
  const along = held ? alongWith(plan, ref, selection) : [];
  if (!held || along.length === 0) {
    return held && isBorderRef(ref) ? wholeRunHeld(plan, ref, held) : held;
  }
  const pieces = [held, ...along].sort((p, q) => alongOf(p, p.ends[0]) - alongOf(q, q.ends[0]));
  const [first, last] = [pieces[0], pieces[pieces.length - 1]];
  let ends: [Point, Point] = [first.ends[0], last.ends[1]];
  // Pieces that are all straight make a straight line, at the held one's place, also when they lie a few pixels apart.
  if (pieces.every(isStraight)) {
    const at = acrossOf(held, held.ends[0]);
    ends = ends.map((e): Point => (held.direction === 'sideBySide' ? {x: at, y: e.y} : {x: e.x, y: at})) as [Point, Point];
  }
  const run = isBorderRef(ref) ? wholeRunHeld(plan, ref, held) : held;
  // The run stands for the pieces only when it reaches as far as all of them.
  const covers = run !== held && alongOf(run, run.ends[0]) <= alongOf(held, ends[0]) + IN_LINE_PX && alongOf(run, run.ends[1]) >= alongOf(held, ends[1]) - IN_LINE_PX;
  return {...held, ends, borders: [first.borders[0], last.borders[1]], pieces, ...(covers ? {run} : {})};
}

/**
 * A border on the page held by itself, reaching as far as what its move takes along (TASK-0173): with several panels on a
 * side, the whole run of them, also with only one of them selected. The held line as it was for any other border.
 */
function wholeRunHeld(plan: Plan, ref: BorderRef, held: HeldPageLine): HeldPageLine {
  // Only what the run gives is kept: the held line asked about is given back as it is when there is no run.
  const whole = keptFor(keptRuns, plan, keyOfPoint(ref.at), () => {
    const border = drawnBorder(plan, ref.at, BORDER_AGAIN_PX);
    if (!border || border.atEdge) {
      return null;
    }
    const run = onWalls(plan.page, 'taps', () => wholeRunBorder(tapWalls(plan), border, contextOf(plan.page, planChanges(plan))));
    return run === border ? null : {ends: run.ends, borders: run.borders};
  });
  return whole ? {...held, ...whole} : held;
}

/** The Snap targets that are the old place of the borders that move along: a gap or a border within a gap of the held one. */
const inLineTarget = (held: HeldPageLine) => (t: SnapTarget, at: number) => (t.kind === 'gap' || t.kind === 'border') && Math.abs(t.at - at) <= held.gap + IN_LINE_PX;

/** True for a border a request moved or slanted that has no panel across it. */
function isOuterRequest(plan: Plan, ref: LineRef): boolean {
  const index = plan.steps.findIndex(s => s.request.id === ref.request);
  const kind = plan.steps[index]?.request.kind;
  return (kind === 'move' || kind === 'slant') && borderBefore(plan, index)?.across === null;
}

/**
 * The pieces that are held as one with a held line: those in line with it, facing the same gap or the same outside, of the
 * selected panels or of every panel when none is selected. A planned line counts whole, when it runs along a selected
 * panel. The held one is not in the list.
 */
export function alongWith(plan: Plan, held: HeldRef, selection: Point[]): AlongLine[] {
  const ref = namedNow(plan, held);
  // The grey line, Snap and the move itself ask the same question of one plan.
  return keptFor(keptAlong, plan, alongKey(ref, selection), () => findAlong(plan, ref, selection));
}

const alongKey = (ref: HeldRef, selection: Point[]) => keyOfRef(ref) + ' ' + selection.map(keyOfPoint).join(' ');

/** A line that moves along. A border on the page that no request holds has `move`: what a request for it needs. */
export type AlongLine = HeldPageLine & {move?: {side: Side; panel: Point; options: LineOptions; outer: boolean}};

const moveOf = (panel: SelectedPanel, border: DrawnBorder) => ({side: border.side, panel: pointInside(panel), options: border.options, outer: !border.across});

/**
 * True when the pieces in line with a held one cost next to nothing to find: they are found already, or every panel is
 * measured. When false the page shows the tapped piece first and the others a frame later (TASK-0147).
 */
export function wholeLineKnown(plan: Plan, ref: HeldRef, selection: Point[]): boolean {
  return !onOutlines(plan.page, 'taps') || !!keptAlong.get(plan)?.has(alongKey(ref, selection)) || (outlinesKept(plan) && allMeasured(outlinesOf(plan)));
}

/** `alongWith` without its memory. */
function findAlong(plan: Plan, ref: HeldRef, selection: Point[]): AlongLine[] {
  const held = heldLine(plan, ref);
  if (!held) {
    return [];
  }
  let outer: boolean;
  let side: Side = held.direction === 'sideBySide' ? 'right' : 'bottom';
  let own: SelectedPanel | null = null;
  if (isBorderRef(ref)) {
    const border = drawnBorder(plan, ref.at, BORDER_AGAIN_PX);
    if (!border) {
      return [];
    }
    ({side} = border);
    own = border.panel;
    outer = border.across === null;
  } else {
    outer = isOuterRequest(plan, ref);
    const request = plan.steps.find(s => s.request.id === ref.request)?.request;
    if (outer && (request?.kind === 'move' || request?.kind === 'slant')) {
      ({side} = request);
    }
  }
  const selected = panelsAt(plan, selection).filter(p => !p.emptyPage);
  // With panels selected, a tapped piece beside one of them goes with the pieces beside them. A tapped piece beside none
  // of them holds the whole line (TASK-0153).
  const besideSelected = () => {
    const border = isBorderRef(ref) ? drawnBorder(plan, ref.at, BORDER_AGAIN_PX) : null;
    return border
      ? selected.some(p => cellIn(border.panel.region, p.point) || (border.across !== null && cellIn(border.across.region, p.point)))
      : selected.some(p => runsAlong(held, p));
  };
  const onlySelected = selected.length > 0 && besideSelected();
  // Every line that could be a piece; which of them are is worked out from all of them at once (`piecesWith`).
  const alike = (l: HeldPageLine) => l.direction === held.direction && (l.gap === 0) === (held.gap === 0);
  const all = heldLines(plan).filter(l => alike(l) && isOuterRequest(plan, l.ref) === outer);
  // A planned line held stretch by stretch counts as its borders (TASK-0158), also the one the held border is a stretch of.
  const stretchHeld = isBorderRef(ref);
  const lines = all.filter(l => !heldInStretches(plan, l, selection) && !(stretchHeld && inLine(l, held) && alongside(l, heldMiddle(held))));
  const isHeld = (l: PlannedPageLine) => !isBorderRef(ref) && l.ref.request === ref.request && l.ref.line === ref.line;
  const planned = lines.filter(l => !isHeld(l));
  // The borders on the page: not those along a planned line, which the line moves.
  const onLine = (border: HeldPageLine) => {
    const at = heldMiddle(border);
    // The held line too: a border that was moved is not among the planned lines.
    return [held, ...lines].some(l => alongside(l, at) && inLine(l, border));
  };
  const besideLine = liesBeside(held, side);
  const ownPoint = own && pointInside(own);
  // Whether a border is one that goes along with the panels selected.
  const chosen = new Set<HeldPageLine>(planned.filter(l => selected.some(p => runsAlong(l, p))));
  const borders = allPanels(plan).flatMap((panel): AlongLine[] => {
    // A panel whose side lies nowhere near is not measured.
    if (!besideLine(panel) || (ownPoint && cellIn(panel.region, ownPoint))) {
      return [];
    }
    const found = onWalls(plan.page, 'taps', () => borderOf(tapWalls(plan), panel, side, contextOf(plan.page, planChanges(plan)), sidesFor(plan, true)));
    if (!found || !alike(asHeld(found)) || (found.across === null) !== outer || onLine(asHeld(found))) {
      return [];
    }
    const meant = !onlySelected || selected.some(p => cellIn(panel.region, p.point) || (found.across !== null && cellIn(found.across.region, p.point)));
    // A thin strip between two borders is a gap, no panel: its sides do not move (TASK-0147).
    const strip = [panel, ...(found.across ? [found.across] : [])].some(q => isGapSpace(tapWalls(plan), q));
    if (strip) {
      return [];
    }
    const piece = {...asHeld(found), move: moveOf(panel, found)};
    if (meant) {
      chosen.add(piece);
    }
    return [piece];
  });
  // Which pieces make the line is the same whichever of them was tapped; with panels selected, those beside them go.
  return piecesWith(plan, held, [...planned, ...borders]).filter(l => !onlySelected || chosen.has(l));
}

/**
 * The other pieces of the line `held` is a piece of (TASK-0147). From `held`, every line in line with a piece found is
 * taken until no more join. Of these, a panel that lies across the line between two, one that is not cut there, ends it,
 * and pieces go together only while all of them lie within `IN_LINE_PX` of one straight line, counted from the top or the
 * left. So every piece of a line finds the same pieces.
 */
function piecesWith(plan: Plan, held: HeldPageLine, pool: AlongLine[]): AlongLine[] {
  const own: AlongLine = held;
  const joined: AlongLine[] = [own];
  let rest = pool;
  for (let i = 0; i < joined.length && rest.length > 0; i++) {
    const near = rest.filter(l => inLine(joined[i], l));
    joined.push(...near);
    rest = rest.filter(l => !near.includes(l));
  }
  if (joined.length === 1) {
    return [];
  }
  const span = (l: HeldPageLine) => l.ends.map(e => alongOf(held, e)).sort((a, b) => a - b);
  const endsOf = (l: HeldPageLine) => [...l.ends].sort((a, b) => alongOf(held, a) - alongOf(held, b));
  const sorted = joined.sort((a, b) => span(a)[0] - span(b)[0] || acrossOf(held, a.ends[0]) - acrossOf(held, b.ends[0]));
  const panels = allPanels(plan);
  const uncut = (last: HeldPageLine, next: HeldPageLine) => {
    const [p, q] = [endsOf(last)[1], endsOf(next)[0]];
    const [from, to] = [alongOf(held, p), alongOf(held, q)];
    for (let along = from + 12; along <= to - 12; along += 16) {
      const across = Math.round(acrossOf(held, p) + ((acrossOf(held, q) - acrossOf(held, p)) * (along - from)) / (to - from));
      const at = held.direction === 'sideBySide' ? {x: across, y: along} : {x: along, y: across};
      const under = ({bounds: b, region}: SelectedPanel) => at.x >= b.left && at.x <= b.right && at.y >= b.top && at.y <= b.bottom && cellIn(region, at);
      if (panels.some(panel => under(panel) && !isGapSpace(tapWalls(plan), panel))) {
        return true;
      }
    }
    return false;
  };
  let group: AlongLine[] = [];
  for (const piece of sorted) {
    if (group.length > 0 && (uncut(group[group.length - 1], piece) || !onOneLine([...group, piece]))) {
      if (group.includes(own)) {
        break;
      }
      group = [];
    }
    group.push(piece);
  }
  return group.filter(l => l !== own);
}

/**
 * True when one straight line leans within `IN_LINE_DEG` of every piece and passes within `IN_LINE_PX` of the middle of
 * each gap.
 */
function onOneLine(pieces: HeldPageLine[]): boolean {
  const leans = pieces.map(l => heldNumbers(l).degrees);
  const [least, most] = [Math.max(...leans) - IN_LINE_DEG, Math.min(...leans) + IN_LINE_DEG];
  if (least > most) {
    return false;
  }
  const slopeOf = (degrees: number) => Math.tan((degrees * Math.PI) / 180);
  const middles = pieces.map(l => ({across: acrossOf(l, heldMiddle(l)), along: alongOf(l, heldMiddle(l))}));
  const [low, high] = [slopeOf(least), slopeOf(most)];
  // The narrowest band the middles fit in is found at an end of the leans allowed, or along two of the middles.
  const slopes = [low, high, ...middles.flatMap((m, i) => middles.slice(i + 1).map(n => (n.across - m.across) / (n.along - m.along)))].filter(v => v >= low && v <= high);
  return slopes.some(slope => {
    const off = middles.map(m => m.across - slope * m.along);
    return (Math.max(...off) - Math.min(...off)) / 2 <= IN_LINE_PX * Math.hypot(1, slope);
  });
}

/** Every panel of the plan, as a line with none selected finds them. */
function allPanels(plan: Plan): SelectedPanel[] {
  return keptFor(keptAllPanels, plan, '', () => {
    const found = keptPanelsAt(plan, []);
    return (found ? found.panels : panelsAt(plan, everyPanelPointsOnCells(plan))).filter(p => !p.emptyPage);
  });
}

/**
 * Moves the borders in `along` by as far as the held one went, one after the other. All or none: when one cannot make the
 * move, the answer is its refusal and the plan stays as it was.
 */
function takeAlong(plan: Plan, first: LineAttempt, held: HeldPageLine, along: AlongLine[]): LineAttempt {
  let current = first.plan as Plan;
  let from = first.from;
  const now = heldLine(current, first.line);
  // A held line that is gone went to the edge of the page: the others are let go past it.
  const size = held.direction === 'sideBySide' ? plan.page.size.width : plan.page.size.height;
  const at = acrossOf(held, held.ends[0]);
  const by = now ? acrossOf(held, now.ends[0]) - acrossAt(held, alongOf(held, now.ends[0])) : (at < size / 2 ? -100 : size + 100) - at;
  const refuse = (message: string, a: Attempt | null): LineAttempt => ({...first, plan: null, message, refused: a?.refused ?? [], report: a?.report ?? {}, snapped: null});
  for (const l of along) {
    let a: Attempt;
    if (carried(plan, current, l)) {
      continue;
    }
    if (l.move && held.atEdge) {
      // A side at the page edge: brought back as the held one was, which may take back its own drag to the edge.
      const middle = heldMiddle(l);
      a = changeLine(current, {line: l.ref, grip: 'middle', to: held.direction === 'sideBySide' ? {x: middle.x + by, y: middle.y} : {x: middle.x, y: middle.y + by}, snap: false});
    } else if (l.move && now && !isStraight(l)) {
      const [p, q] = l.ends.map((e): Point => (held.direction === 'sideBySide' ? {x: e.x + Math.round(by), y: e.y} : {x: e.x, y: e.y + Math.round(by)}));
      a = placePiece(plan, current, l, {a: p, b: q, direction: held.direction});
    } else if (l.move) {
      // The border was measured when it was found, so its request is added at once, with no look at the walls here.
      a = addRequest(current, {kind: 'move', side: l.move.side, distance: now ? Math.round(by) : 'edge', panels: [l.move.panel]});
    } else {
      const line = sameOn(plan, current, l.ref);
      if (!line) {
        return refuse(LINE_NOT_MOVED_TOGETHER_MESSAGE, null);
      }
      const middle = heldMiddle(planLine(current, line) as HeldPageLine);
      const to = held.direction === 'sideBySide' ? {x: middle.x + by, y: middle.y} : {x: middle.x, y: middle.y + by};
      a = changeLine(current, {line, grip: 'middle', to, snap: false});
    }
    if (!a.plan) {
      return refuse(a.message, a);
    }
    if (a.plan !== current) {
      current = a.plan;
      from = Math.min(from, a.from);
    }
  }
  return {...first, plan: current, from, requests: current.steps.length, together: true};
}

/**
 * The panels a new line cuts, found on the kept panel outlines with no walls painted (TASK-0081): the selected panels, or
 * every panel of the page when none is selected (TASK-0106), as `panelsAt` finds them. Null sends the question to the cells: the page
 * is planned on cells, the panels after the last step are not kept, or a point lies in a space they cannot tell.
 */
function keptPanelsAt(plan: Plan, points: Point[]): {state: CutState; selected: SelectedPanel[]; panels: SelectedPanel[]} | null {
  if (!onOutlines(plan.page, 'line')) {
    return null;
  }
  const state = stateAfter(plan.page, plan.steps, plan.steps.length - 1);
  if (!state) {
    return null;
  }
  // `resolveSelection`: each point's panel, once.
  const resolve = (ps: Point[]): SelectedPanel[] => {
    const out: SelectedPanel[] = [];
    for (const p of ps) {
      const found = selectedAt(state, plan.page, p);
      if (found && !out.some(q => cellIn(q.region, p) || cellIn(found.region, q.point))) {
        out.push(found);
      }
    }
    return out;
  };
  try {
    const selected = resolve(points);
    // A selected spot is no kept panel: the cells way finds it.
    // Nor is what is left of a panel on a new page, which lies in the area inside the margins (TASK-0109).
    if (points.some(p => (selected.some(q => cellIn(q.region, p) && !q.emptyPage) ? false : selected.some(q => cellIn(q.region, p)) ? partialAt(plan, p) : spotAt(plan, p)))) {
      return null;
    }
    return {state, selected, panels: selected.length > 0 ? selected : resolve(everyPanelPoints(state, plan.page))};
  } catch (e) {
    if (e instanceof OnCells) {
      countFallback('line panels found on the cells: ' + e.kind);
      return null;
    }
    throw e;
  }
}

/** Snapping targets worked out on kept panel outlines, or on the cells when the outlines cannot tell, counted by reason. */
function snapOnOutlines(onOutlinesTargets: () => SnapTarget[], onCellsTargets: () => SnapTarget[]): SnapTarget[] {
  return timePart('snap', () => snapTargetsWith(onOutlinesTargets, onCellsTargets));
}

/** `snapOnOutlines` without its clock. */
function snapTargetsWith(onOutlinesTargets: () => SnapTarget[], onCellsTargets: () => SnapTarget[]): SnapTarget[] {
  try {
    return onOutlinesTargets();
  } catch (e) {
    if (e instanceof OnCells) {
      countFallback(e.kind);
      return onCellsTargets();
    }
    throw e;
  }
}

/** Where a new line goes: the tap, which way it runs, the settings for it, and whether Snap is on. */
export type NewLine = {at: Point; direction: SplitDirection; options: LineOptions; snap: boolean};

/**
 * Adds one line across the selected panels, or across every panel of the page when none is selected (TASK-0106; before it,
 * across the panel under the tap, TASK-0064). The line runs over the whole page and cuts each panel it crosses and can cut;
 * with none selected the tap counts only by its height (a level line) or its side (an upright one). With Snap on it goes to
 * the nearest target; when it would be refused there, it goes where the tap was. `line` is its name. The pieces of the
 * selected panels are selected afterwards; with none selected, none is. A page with no closed panel has the area inside the
 * margins as its one panel.
 */
export function addLine(plan: Plan, points: Point[], {at, direction, options, snap}: NewLine): LineAttempt & {selection: Point[]} {
  const {width, height} = plan.page.size;
  const onOutlinesNow = keptPanelsAt(plan, points);
  const selected = onOutlinesNow ? onOutlinesNow.selected : panelsAt(plan, points);
  const panels = onOutlinesNow ? onOutlinesNow.panels : selected.length > 0 ? selected : panelsAt(plan, everyPanelPointsOnCells(plan));
  // The sentences of a planner say "selected" where the line was added across a selection only.
  const worded = (message: string) =>
    selected.length > 0 ? message : message === LINE_NO_PANEL_MESSAGE ? LINE_NO_PANEL_ANY_MESSAGE : message === VERTICAL_LINE_SIDES_MESSAGE ? VERTICAL_LINE_ANY_SIDES_MESSAGE : message === HORIZONTAL_LINE_SIDES_MESSAGE ? HORIZONTAL_LINE_ANY_SIDES_MESSAGE : message;
  const line: PageLine = direction === 'sideBySide' ? {a: {x: at.x, y: 0}, b: {x: at.x, y: height}, direction} : {a: {x: 0, y: at.y}, b: {x: width, y: at.y}, direction};
  const go = (l: PageLine, snapped: SnapKind | null) => {
    const done = addRequest(plan, {kind: 'line', line: l, options, panels: panels.map(p => p.point)});
    return {...done, line: {request: plan.nextId, line: 0}, snapped, degrees: null, selection: done.plan && selected.length > 0 ? selectionAfter(done.plan) : points};
  };
  if (panels.length === 0) {
    return {...go(line, null), plan: null, message: LINE_NO_PANEL_ANY_MESSAGE};
  }
  const ctx = () => forSnap(plan, contextOf(plan.page, planChanges(plan)));
  const onCellsTargets = () => onWalls(plan.page, 'line', () => lineSnapTargets(planWalls(plan), panels, line, options.gaps[direction], ctx()));
  const near = snap ? snapLine(line, onOutlinesNow ? snapOnOutlines(() => lineSnapTargets(wallsOf(onOutlinesNow.state), panels, line, options.gaps[direction], ctx(), snapFacts(onOutlinesNow.state)), onCellsTargets) : onCellsTargets()) : null;
  const there = near && go(near.line, near.snapped);
  const answer = there?.plan ? there : go(line, null);
  return {...answer, message: worded(answer.message)};
}

/**
 * One point in each panel of a plan that is worked out on the cells, for a line added with none selected (TASK-0106): the
 * point Select all makes of each panel (`selectAllPoints` in selectAll.ts, which asks the same of the kept outlines), or the
 * middle of the area inside the margins on a page with no closed panel.
 */
export function everyPanelPointsOnCells(plan: Plan): Point[] {
  const area = emptyAreaOf(plan);
  if (area) {
    return [{x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2}];
  }
  const size = (r: Rect) => (r.right - r.left) * (r.bottom - r.top);
  // A page planned on outlines asks the walls here, since its kept panels leave out those a step did not keep (`everyPanelPoints`).
  const outlines = plan.page.planOn !== 'outlines' ? outlinesOf(plan) : measureOutlines(planWalls(plan), contextOf(plan.page, planChanges(plan)));
  return keptPanels(outlines)
    .filter(k => k.bounds.right - k.bounds.left >= MIN_PANEL_PX && k.bounds.bottom - k.bounds.top >= MIN_PANEL_PX)
    .map(k => {
      const biggest = k.found.rects.reduce((a, b) => (size(b) > size(a) ? b : a), k.found.rects[0] ?? k.bounds);
      return {bounds: k.bounds, at: {x: (biggest.left + biggest.right) / 2, y: (biggest.top + biggest.bottom) / 2}};
    })
    .sort((p, q) => p.bounds.top - q.bounds.top || p.bounds.left - q.bounds.left)
    .map(p => p.at);
}

/**
 * A held line moved to where it was let go, or with Snap on to the target `place` gives, for an end grip to a gap end or a
 * corner (TASK-0148), or to a round angle, unless it is refused there.
 */
function withSnap(ask: LineAsk, held: HeldLine, next: PageLine, place: () => {line: PageLine; snapped: SnapKind} | null, go: (line: PageLine) => LineAttempt, slants: () => number[] = () => [], corner: () => {line: PageLine; snapped: SnapKind} | null = () => null): LineAttempt {
  if ('grip' in ask && ask.snap) {
    const at = ask.grip === 'middle' ? place() : corner();
    const angle = ask.grip === 'middle' || at ? null : snapGripAngle(held, ask.grip, next, slants());
    const snap = at ?? angle;
    const a = snap && go(snap.line);
    if (a?.plan) {
      return {...a, snapped: at?.snapped ?? null, degrees: angle?.degrees ?? null};
    }
  }
  return go(next);
}

/** True when the line of this name is a border that a request moved or slanted. */
function isMovedBorder(plan: Plan, ref: LineRef): boolean {
  const kind = plan.steps.find(s => s.request.id === ref.request)?.request.kind;
  return kind === 'move' || kind === 'slant';
}

/** A point deep inside a panel, by which a request names it: the point found beside a border could lie outside once an earlier border moves. */
function pointInside(panel: SelectedPanel): Point {
  // A rectangle's deepest point needs none of its cells (`deepPointOfBox`); its runs say whether it is one.
  const box = boxOf(panel.region) ?? boxOfRuns(runsOf(panel.region));
  // Any other shape from its runs (`deepPointOfRuns`), with no cell visited.
  return (box ? deepPointOfBox(panel.region, panel.bounds, box) : deepPointOfRuns(panel.region, panel.bounds, runsOf(panel.region))) ?? panel.point;
}

/** A held border as it was before its own request, or as it is now when it has none, with the page it lies on there. */
type BorderHeld = {border: DrawnBorder; walls: CellGrid; ctx: PlanContext; index: number};
function borderHeld(plan: Plan, ref: HeldRef): BorderHeld | null {
  return keptFor(keptBorders, plan, 'held ' + keyOfRef(ref), () => {
    const {page, steps} = plan;
    const index = isBorderRef(ref) ? steps.length : steps.findIndex(s => s.request.id === ref.request);
    if (index < 0) {
      return null;
    }
    const found = isBorderRef(ref) ? drawnBorder(plan, ref.at, BORDER_AGAIN_PX) : borderBefore(plan, index);
    if (!found) {
      return null;
    }
    const [walls, ctx] = [wallsAfter(page, steps, index - 1), contextOf(page, steps.slice(0, index).flatMap(s => s.changes))];
    // With no panel across its middle, the border may still be that of several panels on a side (TASK-0173).
    const border = isBorderRef(ref) && !found.across && !found.atEdge ? onWalls(page, 'taps', () => wholeRunBorder(walls, found, ctx)) : found;
    return {border, walls, ctx, index};
  });
}

/**
 * Moves or slants a border that is on the page (TASK-0060). It becomes one request, which a later change of the same border
 * changes again: the later requests then follow it.
 * - A straight border that stays straight is moved (`planMoveBorder`), with Snap on the places of `heldPlaces`.
 * - Another slant, or a slanted gap in another place, draws it again (`planSlantBorder`).
 * - An outer border, with no panel across, is slanted as another one is (`planSlantOuter` in edits.ts). A straight one let go
 *   within EDGE_SNAP_PX of the page's edge, or past it, goes to the edge (`planToEdge`), also with Snap off. A slanted one
 *   does not: the edge is straight (TASK-0105).
 */
function changeBorder(plan: Plan, ask: LineAsk, held: HeldPageLine, next: PageLine, same: LineAttempt, skip: ((target: SnapTarget, at: number) => boolean) | null): LineAttempt {
  const at = borderHeld(plan, ask.line);
  if (!at) {
    return {...same, plan: null};
  }
  const {border} = at;
  if (border.atEdge) {
    return changeSideAtEdge(plan, ask, held, next, same, at);
  }
  const upright = border.direction === 'sideBySide';
  const place = (p: Point) => (upright ? p.x : p.y);
  const straight = (l: {a: Point; b: Point}) => Math.abs(place(l.a) - place(l.b)) < 1e-6;
  const was = {a: border.ends[0], b: border.ends[1]};
  const refuse = (message: string): LineAttempt => ({...same, plan: null, message});
  const go = (body: RequestBody): LineAttempt => {
    if (isBorderRef(ask.line)) {
      const a = addRequest(plan, {...body, panels: [pointInside(border.panel)]});
      return {...same, ...a, line: a.plan ? {request: plan.nextId, line: 0} : ask.line};
    }
    return {...same, ...changeRequest(plan, ask.line.request, body)};
  };
  const {side} = border;
  if (!border.across && straight(was) && straight(next)) {
    const {width, height} = plan.page.size;
    const outward = side === 'left' || side === 'top' ? -1 : 1;
    const edge = outward < 0 ? 0 : (upright ? width : height) - 1;
    const out = outward * (place(next.a) - place(held.ends[0])) > 0;
    if (out && outward * (edge - place(next.a)) <= EDGE_SNAP_PX) {
      return go({kind: 'move', side, distance: 'edge'});
    }
  }
  // A Gap pick drew the border again with another gap, which a move would lose: the request stays one that draws it.
  const request = isBorderRef(ask.line) ? undefined : plan.steps.find(s => s.request.id === (ask.line as LineRef).request)?.request;
  const options = request?.kind === 'slant' ? request.options : border.options;
  const regapped = Math.abs(options.gaps[border.direction] - border.options.gaps[border.direction]) >= 1;
  // A straight border that Snap makes straight again is moved, as one let go straight is.
  const to = (l: PageLine) =>
    sameLine(held, l)
      ? same
      : go(straight(was) && straight(l) && !regapped ? {kind: 'move', side, distance: Math.round(place(l.a) - place(was.a))} : {kind: 'slant', side, line: l, options, ...(border.across ? {} : {outer: true as const})});
  if (straight(was) && straight(next)) {
    return withSnap(
      ask,
      held,
      next,
      () => {
        const places = borderPlaces(plan, ask.line, heldLine(plan, ask.line) ?? held);
        const hit = snapLine(next, fromOwnPlace(places, stoodAt(held)).filter(t => !skip?.(t, stoodAt(held))));
        if (!hit) {
          return null;
        }
        // A border on the page moves by whole pixels.
        const distance = Math.round(place(hit.line.a) - place(was.a));
        const by = (p: Point): Point => (upright ? {x: p.x + distance, y: p.y} : {x: p.x, y: p.y + distance});
        return {line: {...next, a: by(was.a), b: by(was.b)}, snapped: hit.snapped};
      },
      to,
      undefined,
      () => ('grip' in ask ? slantSnapOf(plan, held, ask.grip, next) : null),
    );
  }
  const slants = () => otherSlants(plan, held);
  const slant = () => ('grip' in ask ? slantSnapOf(plan, held, ask.grip, next) : null);
  if (!border.across) {
    // With no panel across, nothing is joined.
    return withSnap(ask, held, next, isStraight(held) ? () => null : slant, to, slants, slant);
  }
  const pair = slantPair(plan, ask.line, at);
  if ('message' in pair) {
    // With several panels on a side no two are joined: the border slants as it is (`planSlantBorder`).
    const several = severalProblem(plan, ask.line, at);
    if (several !== '') {
      return refuse(several ?? pair.message);
    }
    return withSnap(ask, held, next, isStraight(held) ? () => null : slant, to, slants, slant);
  }
  // The joined panel kept on outlines gives the facts snapping reads; the cells answer when they cannot tell.
  const joinedState = slantStates.get(pair);
  const onCellsTargets = () => {
    const onCells = joinedState ? joinPair(at.walls, border, border.options, at.ctx) : pair;
    return 'message' in onCells ? [] : lineSnapTargets(onCells.walls, [onCells.panel], next, border.gap, forSnap(plan, onCells.ctx));
  };
  const targets = () => snapLine(next, joinedState ? snapOnOutlines(() => lineSnapTargets(pair.walls, [pair.panel], next, border.gap, forSnap(plan, pair.ctx), snapFacts(joinedState)), onCellsTargets) : onCellsTargets());
  return withSnap(ask, held, next, isStraight(held) ? targets : slant, to, slants, slant);
}

/**
 * The drag to the page edge of this side that the plan still holds: the request and the border it dragged out. It is found
 * by the panel's deep point, and there is none once anything else was planned in that panel.
 */
function draggedOut(plan: Plan, border: DrawnBorder): {id: number; border: DrawnBorder} | null {
  for (let i = plan.steps.length - 1; i >= 0; i--) {
    const {request: r, panels} = plan.steps[i];
    if (!panels.some(p => !p.emptyPage && cellIn(border.panel.region, pointInside(p)))) {
      continue;
    }
    if (r.kind === 'move' && r.distance === 'edge') {
      if (r.side !== border.side) {
        continue;
      }
      const was = borderBefore(plan, i);
      return was && {id: r.id, border: was};
    }
    break;
  }
  return null;
}

/** For a side at the page edge: where the margin lies, its drag to the edge if that is still planned, and its place before it. */
function edgePlaces(plan: Plan, ref: HeldRef, border: DrawnBorder): {margin: number; out: ReturnType<typeof draggedOut>; old: number | null} {
  const {side} = border;
  const dim = border.direction === 'sideBySide' ? plan.page.size.width : plan.page.size.height;
  const margin = side === 'left' || side === 'top' ? plan.page.margin[side] : dim - plan.page.margin[side];
  const out = isBorderRef(ref) ? draggedOut(plan, border) : null;
  return {margin, out, old: out && acrossOf(border, out.border.ends[0])};
}

/**
 * Drags a side that lies at the page edge back into the page (TASK-0116). While the drag to the edge is still planned, that
 * request is changed, or taken out when the side goes back to its old place. Else the move is a request of its own
 * (`planFromEdge` in edits.ts). With Snap on the side goes to the margin, its old place, or in line with a gap or a border
 * of other panels. Let go within EDGE_SNAP_PX of the edge it stays at the edge. A side at the edge does not slant.
 */
function changeSideAtEdge(plan: Plan, ask: LineAsk, held: HeldPageLine, next: PageLine, same: LineAttempt, at: BorderHeld): LineAttempt {
  const {border, walls, ctx} = at;
  const {side} = border;
  const upright = border.direction === 'sideBySide';
  const place = (p: Point) => (upright ? p.x : p.y);
  if (Math.abs(place(next.a) - place(next.b)) >= 1e-6) {
    return {...same, plan: null, message: EDGE_SIDE_MESSAGE};
  }
  if (sameLine(held, next)) {
    return same;
  }
  const outward = side === 'left' || side === 'top' ? -1 : 1;
  const edge = outward < 0 ? 0 : (upright ? plan.page.size.width : plan.page.size.height) - 1;
  const {margin, out, old} = edgePlaces(plan, ask.line, border);
  const to = (target: number): LineAttempt => {
    if (outward * (edge - target) <= EDGE_SNAP_PX) {
      return isBorderRef(ask.line) ? same : {...same, ...removeRequest(plan, ask.line.request)};
    }
    if (out) {
      const distance = Math.round(target - (old as number));
      return distance === 0
        ? {...same, ...removeRequest(plan, out.id), line: {at: heldMiddle(out.border)}}
        : {...same, ...changeRequest(plan, out.id, {kind: 'move', side, distance}), line: {request: out.id, line: 0}};
    }
    const body: RequestBody = {kind: 'move', side, distance: Math.round(target - place(border.ends[0]))};
    if (!isBorderRef(ask.line)) {
      return {...same, ...changeRequest(plan, ask.line.request, body)};
    }
    const a = addRequest(plan, {...body, panels: [pointInside(border.panel)]});
    return {...same, ...a, line: a.plan ? {request: plan.nextId, line: 0} : ask.line};
  };
  const snap = 'grip' in ask && ask.snap ? snapFromEdge(walls, border, place(next.a), forSnap(plan, ctx), margin, old) : null;
  const snapped = snap && to(snap.at);
  return snap && snapped?.plan ? {...snapped, snapped: snap.snapped} : to(place(next.a));
}

/**
 * Takes off a border with several panels on a side (TASK-0173): the merge of all of them. A slanted one is made straight
 * first, along its middle, since only a level or upright run of panels merges into one; both are one press.
 */
function mergeRun(plan: Plan, ref: HeldRef, {border, run}: {border: DrawnBorder; run: SelectedPanel[]}, options: LineOptions): Attempt {
  const merge = (on: Plan, panels: SelectedPanel[]) => addRequest(on, {kind: 'merge', options, panels: panels.map(pointInside)});
  const held = heldLine(plan, ref) as HeldPageLine;
  if (isStraight(held)) {
    return merge(plan, run);
  }
  const middle = heldMiddle(held);
  const [a, b] = held.ends.map((e): Point => (held.direction === 'sideBySide' ? {x: middle.x, y: e.y} : {x: e.x, y: middle.y}));
  const straight = addRequest(plan, {kind: 'slant', side: border.side, line: {a, b, direction: held.direction}, options: border.options, panels: [pointInside(border.panel)]});
  const step = straight.plan?.steps[straight.plan.steps.length - 1];
  if (!straight.plan || !step?.across) {
    return straight;
  }
  const merged = merge(straight.plan, [...step.panels, step.across, ...(step.more ?? [])]);
  return merged.plan ? {...merged, from: straight.from} : merged;
}

/**
 * Takes a held line or border off the page.
 * - A border on the page (TASK-0060): between two panels it is the merge of the two, with these options for the lines that
 *   close the gap; an outer border goes alone, and its panel is left open on that side.
 * - A planned line (TASK-0064) goes along its whole length: its request is taken out when it holds only this line and nothing
 *   later was built on it. Otherwise the panels on its two sides are merged, pair by pair.
 * `border` is true when requests were added for it, as `borderWorkLine` counts them. The answer holds null and the sentence when it cannot be done.
 */
export function removeHeld(plan: Plan, held: HeldRef, options: LineOptions, selection?: Point[]): Attempt & {border?: true; together?: true} {
  const ref = namedNow(plan, held);
  // A border with several panels on a side comes off by merging all of them, as one step (TASK-0173).
  const run = isBorderRef(ref) || isMovedBorder(plan, ref) ? runUnder(plan, ref) : null;
  if (run) {
    return {...mergeRun(plan, ref, run, options), border: true};
  }
  const along = selection ? alongWith(plan, ref, selection) : [];
  if (along.length > 0) {
    // Each piece of a line held as one goes (TASK-0147), or none does.
    let done = removeHeld(plan, ref, options);
    for (const piece of along) {
      if (!done.plan) {
        return done;
      }
      const line = piece.move ? piece.ref : sameOn(plan, done.plan, piece.ref);
      if (!line) {
        return {...done, plan: null, message: LINE_NOT_REMOVED_MESSAGE};
      }
      done = removeHeld(done.plan, line, options);
    }
    return done.plan ? {...done, from: plan.steps.length + 1, requests: done.plan.steps.length, border: true, together: true} : done;
  }
  if (isBorderRef(ref) || isMovedBorder(plan, ref)) {
    return {...removeBorder(plan, ref, options), border: true};
  }
  const step = plan.steps.find(s => s.request.id === ref.request);
  const whole = removeRequest(plan, ref.request);
  const alone = step?.request.kind === 'line' || waysOf(plan.page, plan.steps, step ? plan.steps.indexOf(step) : -1).flatMap(w => w?.lines ?? []).length === 1;
  if (!step || (alone && whole.plan)) {
    return whole;
  }
  const merged = mergeAlong(plan, ref, step, options);
  return merged ? {...merged, border: true} : {...whole, plan: null, message: whole.plan || !whole.message ? LINE_NOT_REMOVED_MESSAGE : whole.message};
}

/** Merges the panels on the two sides of a planned line, one pair after the other along it; null when a pair does not make one panel with four straight sides. */
function mergeAlong(plan: Plan, ref: LineRef, step: Step, options: LineOptions): Attempt | null {
  const held = planLine(plan, ref);
  if (!held) {
    return null;
  }
  const [a, b] = held.ends;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  let done: Attempt | null = null;
  for (let s = CELL; s < length; s += 3 * CELL) {
    const at = {x: a.x + ((b.x - a.x) * s) / length, y: a.y + ((b.y - a.y) * s) / length};
    const now: Plan = done?.plan ?? plan;
    // Between the panels the line cut, or in the crossing of two gaps, no border of this line lies here.
    const border = step.panels.some(p => p.emptyPage || cellIn(p.region, at)) ? drawnBorder(now, at, 0) : null;
    if (!border?.across || border.direction !== held.direction) {
      continue;
    }
    const pair = joinPair(planWalls(now), border, border.options, contextOf(now.page, planChanges(now)));
    if ('message' in pair) {
      return null;
    }
    const merged = addRequest(now, {kind: 'merge', options, panels: [pointInside(border.panel), pointInside(border.across)]});
    if (!merged.plan) {
      return null;
    }
    done = {...merged, from: plan.steps.length + 1};
  }
  return done;
}

/** Whether the held line is a border with no panel across it, which Merge cannot take off (TASK-0111). */
export function isOuterBorder(plan: Plan, ref: HeldRef): boolean {
  if (!isBorderRef(ref) && !isMovedBorder(plan, ref)) {
    return false;
  }
  const held = heldLine(plan, ref);
  const border = held && drawnBorder(plan, heldMiddle(held), BORDER_AGAIN_PX);
  return !!border && !border.across && !border.atEdge;
}

/** Takes a border off that is on the page, or that a request moved. */
/**
 * The panels beside a held border when one of its sides has several (TASK-0173), else null. The middle of the line can lie
 * where the panels of one side meet, so it is looked for at the quarters too.
 */
function runUnder(plan: Plan, ref: HeldRef): {border: DrawnBorder; run: SelectedPanel[]} | null {
  const held = heldLine(plan, ref);
  if (!held) {
    return null;
  }
  const [a, b] = held.ends;
  for (const f of [0.5, 0.25, 0.75, 0.125, 0.875]) {
    const border = drawnBorder(plan, {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f}, 0);
    if (border?.across && !border.atEdge && border.direction === held.direction) {
      const run = onWalls(plan.page, 'taps', () => runPanels(planWalls(plan), border.panel, border.side, contextOf(plan.page, planChanges(plan))));
      if (run) {
        return {border, run};
      }
    }
  }
  return null;
}

function removeBorder(plan: Plan, ref: HeldRef, options: LineOptions): Attempt {
  const held = heldLine(plan, ref);
  const border = held && drawnBorder(plan, heldMiddle(held), BORDER_AGAIN_PX);
  if (!border || border.atEdge) {
    // There is no border to take off a side at the page edge.
    return {plan: null, message: border ? EDGE_SIDE_MESSAGE : '', refused: [], report: {}, from: plan.steps.length + 1, requests: plan.steps.length};
  }
  if (border.across) {
    return addRequest(plan, {kind: 'merge', options, panels: [pointInside(border.panel), pointInside(border.across)]});
  }
  return addRequest(plan, {kind: 'remove', side: border.side, panels: [pointInside(border.panel)]});
}

/**
 * The device log line of one change of a border on the page (`borderLogLine` in plan.ts), from what `changeLine` or
 * `removeHeld` answered: what was done, the lines and white marks it draws and the lines of this plugin it takes away.
 */
export function borderWorkLine(done: Attempt & {line?: HeldRef; together?: true}): string {
  const {line} = done;
  const steps = done.plan?.steps ?? [];
  const named = steps.find(s => line && !isBorderRef(line) && s.request.id === line.request);
  // Taking a planned line away can be several merges, one after the other.
  // Borders moved in line with it are counted too (TASK-0107).
  const work = named && !done.together ? [named] : steps.slice(done.from - 1);
  if (!done.plan || work.length === 0) {
    return borderLogLine('not changed', {message: done.message});
  }
  const plan = done.plan;
  const r = work[0].request;
  const what = r.kind === 'slant' ? 'drawn at another place or slant' : r.kind === 'move' ? (r.distance === 'edge' ? 'to the page edge' : `moved ${moveLabel(r.distance)}`) : r.kind === 'merge' ? 'removed by a merge' : 'removed';
  const changes = work.flatMap(s => s.changes);
  const lines = plannedLines(changes);
  const white = lines.filter(l => l.white).length;
  return borderLogLine(what, {black: lines.length - white, white, taken: removedPageLines(changes).length + work.reduce((n, s) => n + takenPlanned(plan, s), 0)});
}

/** How many lines planned by earlier requests a step takes away. */
function takenPlanned(plan: Plan, step: Step): number {
  const before = plan.steps.slice(0, plan.steps.indexOf(step)).flatMap(s => s.changes);
  return plannedLines(before).length - plannedLines([...before, ...step.changes]).length + plannedLines(step.changes).length;
}

/** The planned changes as the "Planned:" line counts them: a border with a new slant is two changes in a row and one border move. */
export function countedChanges(plan: Plan): PlannedChange[] {
  return plan.steps.flatMap(s => (s.request.kind === 'slant' ? s.changes.slice(-1) : s.changes));
}

/** True when a line lies where the held line lies already, give or take rounding. */
function sameLine(held: HeldLine, line: PageLine): boolean {
  return [line.a, line.b].every((p, i) => Math.hypot(p.x - held.ends[i].x, p.y - held.ends[i].y) < 1e-6);
}

/**
 * The stretches of border that a straight line runs on as the page is now, one for each pair of panels it lies between:
 * found along it, as a tap finds a border.
 */
function bordersAlong(plan: Plan, line: HeldPageLine): DrawnBorder[] {
  const across = acrossOf(line, line.ends[0]);
  const [from, to] = line.ends.map(e => alongOf(line, e));
  const out: DrawnBorder[] = [];
  for (let s = from + 3 * CELL; s < to; ) {
    const at = line.direction === 'sideBySide' ? {x: across, y: s} : {x: s, y: across};
    const found = drawnBorder(plan, at, 0);
    if (found && found.direction === line.direction && Math.abs(acrossOf(found, heldMiddle(found)) - across) <= 2 * CELL) {
      out.push(found);
      s = Math.max(s, ...found.ends.map(e => alongOf(found, e))) + 6 * CELL;
    } else {
      s += 10 * CELL;
    }
  }
  return out;
}

/**
 * Where Snap may put a straight line or border, as places of the middle of its gap along the page, measured on the panels as
 * they are now (TASK-0139, TASK-0140): for each stretch, the places of a move of that border (`moveSnapTargets`). Null when
 * the line is slanted, lies at the page edge, or a panel beside it is not a rectangle. Worked out once for a plan, at the
 * start of a drag.
 */
function heldPlaces(plan: Plan, line: HeldPageLine): SnapTarget[] | null {
  if (!isStraight(line)) {
    return null;
  }
  return keptFor(keptPlaces, plan, keyOfRef(line.ref), () => {
    const borders = bordersAlong(plan, line);
    if (borders.length === 0 || borders.some(b => b.atEdge)) {
      return null;
    }
    return placesBeside(plan, borders, planWalls(plan), forSnap(plan, contextOf(plan.page, planChanges(plan))), line);
  });
}

/** The places of a line beside these stretches of border, on this page, or null when one of them has none to give. */
function placesBeside(plan: Plan, borders: DrawnBorder[], walls: CellGrid, ctx: PlanContext, line: HeldPageLine): SnapTarget[] | null {
  const all: SnapTarget[] = [];
  for (const border of borders) {
    const {side, panel, across} = border;
    const dim = side === 'left' || side === 'right' ? plan.page.size.width : plan.page.size.height;
    const margin = across ? null : side === 'left' || side === 'top' ? plan.page.margin[side] : dim - plan.page.margin[side];
    const found = onWalls(plan.page, 'line', () => moveSnapTargets(walls, [panel], side, ctx, margin));
    // Beside a slanted side there is no such move: the places are those of the two panels as one, as they are now.
    const places = found?.targets ?? (across ? onWalls(plan.page, 'line', () => joinedPlaces(walls, border, line, ctx)) : margin === null ? null : onWalls(plan.page, 'line', () => outerPlaces(walls, panel, side, ctx, margin)));
    if (!places) {
      return null;
    }
    all.push(...places);
  }
  // A place one of the panels cannot take is refused.
  return onePerPlace(all).map((t): SnapTarget => (all.some(o => o.refused && Math.abs(o.at - t.at) < 1) ? {...t, refused: true} : t));
}

/**
 * The places of a border a request holds, or one on the page: those of the panels as they are now (`heldPlaces`). A moved
 * border whose own stretches a tap cannot find, as one over white marks on a template, takes those of the panels as they
 * were before its request: the two together are the same.
 */
function borderPlaces(plan: Plan, ref: HeldRef, line: HeldPageLine): SnapTarget[] {
  const now = heldPlaces(plan, line);
  if (now) {
    return now;
  }
  const at = borderHeld(plan, ref);
  return (at && isStraight(line) && placesBeside(plan, [at.border], at.walls, forSnap(plan, at.ctx), line)) || [];
}

/** The places of a straight line in the panel that the two panels beside this stretch of it make, or null when they make none. */
function joinedPlaces(walls: CellGrid, border: DrawnBorder, line: HeldPageLine, ctx: PlanContext): SnapTarget[] | null {
  const pair = joinPair(walls, border, border.options, ctx);
  const [a, b] = line.ends;
  return 'message' in pair ? null : lineSnapTargets(pair.walls, [pair.panel], {a, b, direction: line.direction}, line.gap, {...pair.ctx, slanted: ctx.slanted});
}

/** The kinds of request that change a border that is there: after one, the panels a line cut are not those it lies in. */
const MOVES_BORDERS: Request['kind'][] = ['move', 'slant', 'add', 'remove', 'merge'];

/**
 * The places of a planned line: those of the panels its request cut, as they were before that request, with the gaps beside
 * them as they are now. When a later request changed a border that was there, those of the panels as they are now
 * (`heldPlaces`, TASK-0139), which needs the page's cells; beside a slanted side the first still counts.
 */
function placesOf(plan: Plan, held: PlannedPageLine, next: PageLine): SnapTarget[] {
  const {page, steps} = plan;
  const index = steps.findIndex(s => s.request.id === held.ref.request);
  if (steps.slice(index + 1).some(s => MOVES_BORDERS.includes(s.request.kind))) {
    const current = heldPlaces(plan, heldLine(plan, held.ref) ?? held);
    if (current) {
      return current;
    }
  }
  const before = forSnap(plan, contextOf(page, steps.slice(0, index).flatMap(s => s.changes)));
  // Only the panels the line cuts: a selected panel it passed beside plays no part in the move (TASK-0087).
  const cut = cutPanels(steps[index]);
  const panels = steps[index].panels.filter((_p, i) => cut.includes(i));
  const after = forSnap(plan, contextOf(page, planChanges(plan)));
  const across = acrossOf(held, held.ends[0]);
  const onCellsTargets = () => onWalls(page, 'line', () => lineSnapTargets(wallsAfter(page, steps, index - 1), panels, next, held.gap, before, null, true, {walls: planWalls(plan), ctx: after, held: across}));
  // On kept outlines (TASK-0081): the panels as they were before the line's request.
  const earlier = onOutlines(page, 'taps') ? stateAfter(page, steps, index - 1) : null;
  const whole = earlier ? stateAfter(page, steps, steps.length - 1) : null;
  if (!earlier || !whole) {
    return onCellsTargets();
  }
  return snapOnOutlines(() => lineSnapTargets(wallsOf(earlier), panels, next, held.gap, before, snapFacts(earlier), true, {walls: wallsOf(whole), ctx: after, held: across, kept: snapFacts(whole)}), onCellsTargets);
}

/**
 * The slants of the other slanted borders on the page that run the same way as a held line, in degrees from straight, as
 * `heldNumbers` counts them: an end grip snaps to them too (TASK-0140).
 */
function otherSlants(plan: Plan, held: HeldPageLine): number[] {
  const changes = planChanges(plan);
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  const page = plan.page.lines;
  const lines: {a: Point; b: Point}[] = [...plannedLines(changes).filter(l => !l.white), ...(page?.slanted ?? []).filter(l => !('ref' in l) || !gone.has(l.ref)), ...(page?.userLines ?? [])];
  const upright = held.direction === 'sideBySide';
  // The held line's own borders lie within its gap and a border of its middle line.
  const [p, q] = held.ends;
  const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const offHeld = (r: Point) => Math.abs((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) / length;
  const out: number[] = [];
  for (const {a, b} of lines) {
    if (Math.abs(b.y - a.y) > Math.abs(b.x - a.x) !== upright || (offHeld(a) <= held.gap / 2 + 24 && offHeld(b) <= held.gap / 2 + 24)) {
      continue;
    }
    const ends: [Point, Point] = alongOf(held, a) <= alongOf(held, b) ? [a, b] : [b, a];
    const {degrees} = heldNumbers({direction: held.direction, ends});
    if (Math.abs(degrees) >= 0.5 && !out.some(d => Math.abs(d - degrees) < 0.1)) {
      out.push(degrees);
    }
  }
  return out;
}

/**
 * What a slanted line, or a dragged end, may snap to (TASK-0148), from the panels as they are now: each gap between two
 * panels that runs the same way, and the corners of panels. What lies on the held line itself is left out, and so are the
 * corners beside a gap: they are single borders. Measured once for a plan, at the first drag or the release.
 */
function slantPlaces(plan: Plan, line: HeldPageLine): SlantPlaces {
  const {direction} = line;
  return keptFor(keptPlaces, plan, 'slanted ' + keyOfRef(line.ref) + ' ' + line.ends.map(keyOfPoint).join(' '), () => {
    const [from, to] = line.ends.map(e => alongOf(line, e));
    const own = (p: Point) => alongOf(line, p) >= from - 16 && alongOf(line, p) <= to + 16 && acrossFrom(line, p) <= line.gap / 2 + 16;
    const panels = allPanels(plan);
    const walls = tapWalls(plan);
    const ctx = contextOf(plan.page, planChanges(plan));
    const known = sidesFor(plan, true);
    const sidesOf = known ?? ((p: SelectedPanel) => panelSides(walls, p, ctx));
    const places: SlantPlaces = {gaps: [], points: []};
    const corners: Point[] = [];
    onWalls(plan.page, 'taps', () => {
      for (const panel of panels) {
        corners.push(...sideCorners(sidesOf(panel)));
        const found = borderOf(walls, panel, direction === 'sideBySide' ? 'right' : 'bottom', ctx, known);
        if (!found?.across || found.direction !== direction || own(heldMiddle(found))) {
          continue;
        }
        places.points.push(...found.ends.filter(p => !own(p)).map(p => ({...p, on: found.ends})));
        // A gap of the same row is not one to carry on: the line would run onto it.
        const [a, b] = found.ends.map(e => alongOf(line, e));
        if (!isStraight(found) && Math.min(b, to) - Math.max(a, from) < (to - from) / 2) {
          const where = direction === 'sideBySide' ? (a < from ? 'above' : 'below') : a < from ? 'left' : 'right';
          places.gaps.push({ends: found.ends, where});
        }
      }
    });
    const beside = [...places.points];
    places.points.push(...corners.filter(c => !own(c) && !beside.some(p => Math.hypot(p.x - c.x, p.y - c.y) <= 64)));
    return places;
  });
}

/** `snapSlanted` for this line of the plan, or null when nothing is in reach. */
const slantSnapOf = (plan: Plan, line: HeldPageLine, grip: LineGrip, next: PageLine) => snapSlanted(line, grip, next, slantPlaces(plan, line), plan.page.size);

/**
 * Where Snap may put a held line while its middle grip is dragged: the places the release snaps to (`heldPlaces`), measured
 * once, at the first drag, so following the pen is a look-up. `angles` are the slants an end grip may take (`otherSlants`).
 */
export function heldSnapTargets(plan: Plan, ref: HeldRef, selection: Point[] | null = null): HeldTargets | null {
  const held = heldLine(plan, ref);
  if (!held) {
    return null;
  }
  const places = (next: PageLine): SnapTarget[] => {
    const at = isBorderRef(ref) || isMovedBorder(plan, ref) ? borderHeld(plan, ref) : null;
    if (at?.border.atEdge) {
      // The side goes a whole number of pixels from its old place, or from where it is held (`changeSideAtEdge`).
      const {margin, old} = edgePlaces(plan, ref, at.border);
      const from = old ?? acrossOf(at.border, at.border.ends[0]);
      return edgeSnapTargets(at.walls, at.border, forSnap(plan, at.ctx), margin, old).map(t => ({...t, to: from + Math.round(t.at - from)}));
    }
    // A slanted line has no places, and nothing is measured for it.
    if (!isStraight(held)) {
      return [];
    }
    // The places of the borders that move along are no targets (TASK-0107).
    const skip = selection && alongWith(plan, ref, selection).length > 0 ? inLineTarget(held) : null;
    const found = isBorderRef(ref) || isMovedBorder(plan, ref) ? borderPlaces(plan, ref, held) : placesOf(plan, held as PlannedPageLine, next);
    return fromOwnPlace(found, stoodAt(held)).filter(t => !skip?.(t, stoodAt(held)));
  };
  let known: SnapTarget[] | null = null;
  let dragged: HeldPageLine | null = null;
  const slanted = (grip: LineGrip, next: PageLine) => {
    // Worked out at the first move of the drag and kept: the pen moves many times.
    const line = (dragged ??= wholeLine(plan, ref, selection ?? []) as HeldPageLine);
    return grip !== 'middle' || !isStraight(line) ? slantSnapOf(plan, line, grip, next) : null;
  };
  return Object.assign((next: PageLine) => (known ??= places(next)), {angles: () => otherSlants(plan, held), slanted});
}


/** Puts a planned line in another place; the later requests follow it, or refuse it (`changeRequest`). */
function moveLine(plan: Plan, ref: LineRef, line: PageLine): LineAttempt {
  const index = plan.steps.findIndex(s => s.request.id === ref.request);
  const step = plan.steps[index];
  const none = {snapped: null, degrees: null};
  if (step.request.kind === 'line') {
    // The line keeps cutting the panels it cut, and only those (TASK-0087).
    const cuts = cutPanels(step);
    return {...movedLineAnswer(changeRequest(plan, ref.request, {...step.request, line, cuts}), cuts, index), line: ref, ...none};
  }
  const {requests, renamed} = asLines(plan, index);
  const moved = {...(requests[ref.line] as Request & {kind: 'line'}), line};
  const later = plan.steps.slice(index + 1).map((s): Request => ({...s.request, panels: s.request.panels.map(p => (p.kind === 'piece' && p.request === ref.request ? renamed.get(p.panel + ',' + p.piece) ?? p : p))}));
  const all = [...requests.map(r => (r.id === moved.id ? moved : r)), ...later];
  const r = workOut(plan.page, plan.steps.slice(0, index), all, new Map(plan.steps.slice(index + 1).map(s => [s.request.id, s])), [moved.id], 'line');
  const base = {from: index + 1, requests: index + all.length, line: {request: moved.id, line: 0}, ...none};
  if (!('steps' in r)) {
    return {plan: null, ...r, message: MOVED_WORDS[r.message] ?? r.message, ...base, line: ref};
  }
  const {message, refused, report} = r.steps[index + ref.line];
  return {plan: {...plan, steps: r.steps, nextId: plan.nextId + requests.length}, message, refused, report, ...base};
}

/** The sentence for a moved line in place of the sentence for a new one: it speaks of the panels the line cuts (TASK-0087). */
const MOVED_WORDS: Record<string, string> = {
  [LINE_NO_PANEL_MESSAGE]: MOVED_LINE_MISSED_MESSAGE,
  [VERTICAL_LINE_SIDES_MESSAGE]: MOVED_VERTICAL_LINE_SIDES_MESSAGE,
  [HORIZONTAL_LINE_SIDES_MESSAGE]: MOVED_HORIZONTAL_LINE_SIDES_MESSAGE,
  [VERTICAL_LINE_LEFT_MESSAGE]: MOVED_VERTICAL_LINE_SIDES_MESSAGE,
  [HORIZONTAL_LINE_LEFT_MESSAGE]: MOVED_HORIZONTAL_LINE_SIDES_MESSAGE,
};

/**
 * A moved line's answer: refused when it would no longer cut one of the panels it cut (`cuts`, by their place in the
 * step at `index`), with the reason for that panel. A refusal of its own speaks of the panels it cuts (`MOVED_WORDS`).
 */
function movedLineAnswer(done: Attempt, cuts: number[], index: number): Attempt {
  const refuse = (message: string): Attempt => ({...done, plan: null, message: MOVED_WORDS[message] ?? message, refused: [], report: {}});
  if (!done.plan) {
    return MOVED_WORDS[done.message] ? refuse(done.message) : done;
  }
  const step = done.plan.steps[index];
  const now = cutPanels(step);
  if (cuts.every(i => now.includes(i))) {
    return done;
  }
  return refuse(step.refused.find(x => cuts.includes(x.panel))?.message ?? LINE_NO_PANEL_MESSAGE);
}

/**
 * A Grid or a Layout as ordinary lines, one request for each in the order they can be planned (`linesOfWay`), and
 * the new names of the panels it made ("panel,piece" of the old request), for the later requests built on them.
 */
function asLines(plan: Plan, index: number): {requests: Request[]; renamed: Map<string, PanelRef>} {
  const {request, panels} = plan.steps[index];
  const {options} = request as Request & {kind: 'grid'};
  const requests: Request[] = [];
  const renamed = new Map<string, PanelRef>();
  waysOf(plan.page, plan.steps, index).forEach((way, i) => {
    if (!way) {
      return;
    }
    const cells = way.cells.map((c, n) => ({...c, n}));
    /** The panels while the lines go in one by one: the cells each one holds, and its name. */
    let parts: {cells: typeof cells; ref: PanelRef}[] = [{cells, ref: {...request.panels[i], point: panels[i].point}}];
    for (const l of way.lines) {
      const upright = l.direction === 'sideBySide';
      const before = (c: (typeof cells)[number]) => (upright ? c.c1 : c.r1) <= l.k;
      const beside = (c: (typeof cells)[number]) => (upright ? c.r0 < l.last && c.r1 > l.first : c.c0 < l.last && c.c1 > l.first);
      const cut = parts.filter(p => p.cells.some(beside) && p.cells.some(before) && !p.cells.every(before));
      const id = plan.nextId + requests.length;
      requests.push({kind: 'line', line: {a: l.ends[0], b: l.ends[1], direction: l.direction}, options, id, panels: cut.map(p => p.ref)});
      parts = parts.flatMap(p => {
        const panel = cut.indexOf(p);
        if (panel < 0) {
          return [p];
        }
        return [p.cells.filter(before), p.cells.filter(c => !before(c))].map((some, side) => ({cells: some, ref: {kind: 'piece' as const, request: id, panel, piece: side + 1, point: some[0].inside}}));
      });
    }
    parts.forEach(p => p.cells.forEach(c => renamed.set(i + ',' + (c.n + 1), p.ref)));
  });
  return {requests, renamed};
}

// ---- Grid and Layout on the selected panels (TASK-0061) --------------------------------------------------------------

/** The last selection looked up on some walls: one render asks for the same panels several times. */
const lookedUp = new WeakMap<CellGrid, {points: Point[]; margin: PlanPage['margin']; planOn: PlanOn | undefined; panels: SelectedPanel[]}>();

/**
 * The selected panels on the plan as it is now, one for each point that lies in a panel, and one for two points in the same
 * panel. With one point it is the panel under a tap.
 */
export function panelsAt(plan: Plan, points: Point[]): SelectedPanel[] {
  return withSpots(plan, points, closedPanelsAt(plan, points));
}

/** `panelsAt` without the spots. */
function closedPanelsAt(plan: Plan, points: Point[]): SelectedPanel[] {
  if (points.length === 0) {
    return [];
  }
  const onState = selectionOnState(plan, points);
  if (onState) {
    return onState.panels;
  }
  const walls = planWalls(plan);
  const {size, margin, planOn} = plan.page;
  const last = lookedUp.get(walls);
  if (last && last.margin === margin && last.planOn === planOn && last.points.length === points.length && last.points.every((p, i) => p.x === points[i].x && p.y === points[i].y)) {
    return last.panels;
  }
  const {panels} = resolveSelection(walls, size, margin, points, finderFor(plan, false));
  lookedUp.set(walls, {points: [...points], margin, planOn, panels});
  return panels;
}

// ---- What a tap and the selection ask the plan (TASK-0080) ------------------------------------------------------

/** True when the plan's page has no closed panel, the planned lines counted (`isNewPage`): a tap then selects the area inside the margins. */
export function pageIsNew(plan: Plan): boolean {
  const state = stateNow(plan);
  const known = state && stateIsNew(state);
  if (known !== null && known !== undefined) {
    return known;
  }
  return isNewPage(state ? wallsAfterPressOf(plan, 'whether the page is new') : planWalls(plan));
}

/** The area inside the margins when the page is new (`emptyPageArea`): the main page draws it dashed. */
export function emptyAreaOf(plan: Plan): Rect | null {
  // `emptyPageArea`, with the page's newness asked of the plan.
  const rect = insideMargin(plan.page.size, plan.page.margin);
  return rect && pageIsNew(plan) ? rect : null;
}

/**
 * A tap on a panel of the plan: it selects the panel, or unselects it when it is selected (`toggleSelection`). `points`
 * is the selection before the tap; `outcome` says what the tap did, or why it found no panel.
 */
export function toggleAt(plan: Plan, points: Point[], p: Point): {points: Point[]; outcome: ReturnType<typeof toggleSelection>['outcome'] | 'slanted-spot'} {
  // On a plan that keeps its panels, the tap reads the walls answered one cell at a time when the kept panels tell whether the page is new.
  const state = stateNow(plan);
  const walls = !state ? planWalls(plan) : stateIsNew(state) !== null ? tapWalls(plan) : wallsAfterPressOf(plan, 'a tap, whether the page is new');
  const done = toggleSelection(walls, plan.page.size, plan.page.margin, points, p, finderFor(plan, true));
  // No closed panel there: the empty place, when there is one. A new page first looks for what is left of a panel.
  const spot = done.outcome === 'whole-page' ? spotAt(plan, p) : pageIsNew(plan) ? partialAt(plan, p) : null;
  if (!spot) {
    return done;
  }
  if (spot === 'slanted') {
    return {points, outcome: 'slanted-spot'};
  }
  const others = points.filter(q => !cellIn(spot.region, q));
  return others.length < points.length ? {points: others, outcome: 'removed'} : {points: [...points, p], outcome: 'added'};
}

/**
 * The selected panels of the plan, in the order they were selected, and the points that lie in no panel now
 * (`resolveSelection`).
 */
export function selectionOf(plan: Plan, points: Point[]): ReturnType<typeof resolveSelection> {
  const closed = selectionOnState(plan, points) ?? resolveSelection(planWalls(plan), plan.page.size, plan.page.margin, points, finderFor(plan, false));
  if (closed.dropped.length === 0 && !closed.panels.some(q => q.emptyPage && !q.spot)) {
    return closed;
  }
  const panels = withSpots(plan, points, closed.panels);
  return panels === closed.panels ? closed : {panels, dropped: closed.dropped.filter(i => !panels.some(q => cellIn(q.region, points[i])))};
}

/**
 * `resolveSelection` on the kept panels of a plan whose last step was worked out on outlines (`selectedAt`), with no walls
 * built; null when the plan keeps none or the kept panels cannot tell, counted.
 */
function selectionOnState(plan: Plan, points: Point[]): ReturnType<typeof resolveSelection> | null {
  const state = stateNow(plan);
  if (!state) {
    return null;
  }
  const last = selectedOnState.get(state);
  if (last && last.points.length === points.length && last.points.every((p, i) => samePoint(p, points[i]))) {
    return last.answer;
  }
  const panels: SelectedPanel[] = [];
  const dropped: number[] = [];
  const holds = (panel: SelectedPanel, q: Point) => panelHolds(state, panel, q) ?? cellIn(panel.region, q);
  try {
    points.forEach((p, i) => {
      const found = selectedAt(state, plan.page, p);
      if (!found) {
        dropped.push(i);
      } else if (!panels.some(q => holds(q, p) || holds(found, q.point))) {
        panels.push(found);
      }
    });
  } catch (e) {
    if (e instanceof OnCells) {
      countOnWallsAfter('the selection, ' + e.kind);
      return null;
    }
    throw e;
  }
  selectedOnState.set(state, {points: [...points], answer: {panels, dropped}});
  return {panels, dropped};
}
/** The selection asked last of each kept state, so the questions of one render get the same panel objects. */
const selectedOnState = new WeakMap<CutState, {points: Point[]; answer: ReturnType<typeof resolveSelection>}>();

/** The plan's walls, for a question after a press worked out on outlines that the kept panels cannot answer; counted. */
function wallsAfterPressOf(plan: Plan, what: string): CellGrid {
  countOnWallsAfter(what);
  return planWalls(plan);
}

/**
 * The kept panels after the last step of the plan, when its page works out taps on outlines and the step kept them, or
 * they were measured after it; null otherwise. The questions the main page asks after a press read these, so a press worked out on outlines builds no walls.
 */
function stateNow(plan: Plan): CutState | null {
  // After a step on the cells whose panels are not measured yet, the questions of the render ask the cells, whose walls
  // that step built already; the main page measures the panels just after the render (`outlinesOf`).
  return stateReady(plan.page, plan.steps) ? stateMeasuredNow(plan) : null;
}

/** `stateNow`, measuring the kept panels after a step on the cells when they are not measured yet. */
function stateMeasuredNow(plan: Plan): CutState | null {
  return onOutlines(plan.page, 'taps') && plan.steps.length > 0 ? stateAfter(plan.page, plan.steps, plan.steps.length - 1) : null;
}

/** False when the kept panels after these steps would first have to be measured on the walls of a step on the cells. */
function stateReady(page: PlanPage, steps: Step[]): boolean {
  let i = steps.length - 1;
  while (i >= 0 && steps[i].request.kind === 'clear') {
    i--;
  }
  if (i < 0) {
    return true;
  }
  const memory = keptOf(steps[i]);
  return memory.state !== undefined && memory.state !== null ? true : memory.measured !== undefined || !onOutlines(page, 'taps');
}

/** True when the selected panels can be merged into one (`canMerge`): on the walls answered one cell at a time when the plan keeps its panels. */
export function canMergeIn(plan: Plan, panels: SelectedPanel[]): boolean {
  if (panels.length < 2 || panels.some(p => p.spot)) {
    return false;
  }
  const state = stateNow(plan);
  // From the kept rectangles, with no cells read but those between two of them (`mergeableOn`).
  const fromKept = state && mergeableOn(state, panels);
  if (fromKept !== null && fromKept !== undefined) {
    return fromKept;
  }
  return canMerge(!state ? planWalls(plan) : panels.every(p => keptRectOf(p)) ? tapWalls(plan) : wallsAfterPressOf(plan, 'whether the panels merge'), panels);
}

/**
 * Where the main page shows the number of items each planned clear takes (`clearLabels`). Counted on the page's walls with
 * the changes planned before each clear, as Draw counts them again.
 */
export function clearLabelsOf(plan: Plan): {at: Point; count: number}[] {
  return clearLabels(plan.page.walls, plan.page.size, plan.page.margin, planChanges(plan), plan.page.lines);
}

/**
 * True when a tap needs no search of the cells (`roundIsKnown`): the main page then answers it at once, and otherwise says
 * "Looking for the panel…" first. It tells how much work a tap takes, not what the tap finds.
 */
export function tapIsKnown(plan: Plan, p: Point, reach: number): boolean {
  if (onOutlines(plan.page, 'taps') && !outlinesKept(plan)) {
    return false;
  }
  const state = stateNow(plan);
  if (!state) {
    return roundIsKnown(planWalls(plan), p, reach);
  }
  // On a plan that keeps its panels, a point is known when the kept panels tell the panel there.
  const find = stateFinder(state);
  const known = (q: Point) => {
    try {
      find(q);
      return true;
    } catch (e) {
      if (e instanceof OnCells) {
        return false;
      }
      throw e;
    }
  };
  return roundIsKnown(tapWalls(plan), p, reach, known);
}

/**
 * The selection after the newest request, as points. After a line, a Grid or a Layout the pieces of its panels are
 * selected, and with them each panel it left as it was, so the next line or one more column works on all of them. After Start again
 * the area inside the margins is selected, when the margins leave one. After any other request nothing is selected.
 */
export function selectionAfter(plan: Plan): Point[] {
  return timePart('selection', () => selectionAfterOf(plan));
}

/** `selectionAfter` without its clock. */
function selectionAfterOf(plan: Plan): Point[] {
  const index = plan.steps.length - 1;
  const step = plan.steps[index];
  if (step?.request.kind === 'start') {
    const area = insideMargin(plan.page.size, plan.page.margin);
    return area ? [{x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2}] : [];
  }
  // After the borders of panels were taken off, the empty places stay selected (TASK-0108).
  if (step?.request.kind === 'remove' && !step.request.side) {
    return emptiedPoints(plan, step.panels);
  }
  if (!step || (step.request.kind !== 'line' && !splitWayOf(step.request))) {
    return [];
  }
  const pieces = madeOnOutlines(plan.page, plan.steps, index) ?? piecesOf(plan.page, plan.steps, index);
  return step.panels.flatMap((panel, i) => {
    const made = pieces.filter(p => p.panel === i).map(p => p.at);
    return made.length > 0 ? made : [panel.point];
  });
}

/**
 * One point in each place these panels left that can be used: a spot, or the area inside the margins when no panel is left.
 * A panel that kept its border, or left no such place, gives none.
 */
function emptiedPoints(plan: Plan, panels: SelectedPanel[]): Point[] {
  const out: Point[] = [];
  const found: SelectedPanel[] = [];
  const area = emptyAreaOf(plan);
  for (const panel of panels.filter(p => !p.emptyPage || keepsSides(p))) {
    const b = panel.bounds;
    for (const p of [panel.point, {x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2}]) {
      if (area && !partialAt(plan, p)) {
        return [{x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2}];
      }
      const spot = found.some(q => cellIn(q.region, p)) ? null : spotAt(plan, p);
      if (spot && spot !== 'slanted') {
        out.push(p);
        found.push(spot);
        break;
      }
    }
  }
  return out;
}

/**
 * The step of the Grid or Layout that is still being worked on, or null: the newest request is one, and the selected panels are
 * exactly those it made. A next press on its control changes it. After any other request, or with other panels selected, its
 * lines are ordinary lines.
 */
function openWay(plan: Plan, points: Point[]): (Step & {request: Request & {kind: 'grid' | 'layout'}}) | null {
  const step = plan.steps[plan.steps.length - 1];
  if (!step || (step.request.kind !== 'grid' && step.request.kind !== 'layout')) {
    return null;
  }
  const made = selectionAfter(plan);
  const now = panelsAt(plan, points);
  const same = now.length === made.length && now.every(p => made.some(q => cellIn(p.region, q)));
  return same ? (step as Step & {request: Request & {kind: 'grid' | 'layout'}}) : null;
}

/**
 * Whether Grid and Layout are offered for the selected panels. Grid: at least one is selected and each is a rectangle with
 * level and upright sides. The area inside the margins counts as one. Layout is always offered (TASK-0103): where `layoutInPlace` is false,
 * the press replaces the page's panels (`replaceWithLayout`).
 */
export function waysOffered(plan: Plan, points: Point[]): {grid: boolean; layout: boolean} {
  const ctx = contextOf(plan.page, planChanges(plan));
  const panels = panelsAt(plan, points);
  // On a plan that keeps its panels, the shape is read on the walls answered one cell at a time.
  const state = stateNow(plan);
  const walls = () => (!state ? planWalls(plan) : panels.every(p => keptRectOf(p)) ? tapWalls(plan) : wallsAfterPressOf(plan, 'the ways offered'));
  // A kept panel was measured for a split as the cells measure it: a rectangle when `fourSidedPanel` finds no other shape.
  const known = state ? panels.map(p => keptRectOf(p)?.known ?? null) : [];
  const shaped = state && known.every(k => k !== null) ? known.every(k => k !== null && 'frame' in k) : null;
  return {
    grid: panels.length > 0 && (shaped ?? onWalls(plan.page, 'grid', () => panels.every(p => fourSidedPanel(walls(), p, ctx) === null))),
    layout: true,
  };
}

/**
 * True when a layout goes on the selection as it is: only the area inside the margins is selected, or the pieces of a layout
 * just put in there, which another layout then replaces. A pick in any other state replaces every panel of the page (`replaceWithLayout`).
 */
export function layoutInPlace(plan: Plan, points: Point[]): boolean {
  const panels = panelsAt(plan, points);
  // On a spot a layout does what it does on a panel: it replaces the page's panels.
  return (panels.length === 1 && !!panels[0].emptyPage && !panels[0].spot) || openWay(plan, points)?.request.kind === 'layout';
}

/**
 * A pick in the list of layouts where `layoutInPlace` is false (TASK-0103): Start again, then the layout on the area inside the
 * margins, as one press. `bare` is the page as Start again reads it (no ticked layer), `lines` the lines it takes away. `selection`
 * is the selection afterwards, the same points when it was refused; `before` is the plan Undo goes back to.
 */
export function replaceWithLayout(plan: Plan | null, bare: PlanPage, lines: PageLines | null, layout: LayoutId, now: LineOptions, points: Point[]): SelectionAttempt & {before: Plan} {
  const before = withPage(plan ?? emptyPlan(bare), bare);
  const started = addRequest(before, {kind: 'start', lines, panels: []});
  if (!started.plan) {
    return {...started, selection: points, before};
  }
  const done = pressWay(started.plan, selectionAfter(started.plan), {kind: 'layout', layout}, now);
  return {...done, selection: done.plan ? done.selection : points, before};
}

/** What Columns, Rows and Layout show for the selected panels: the Grid or the layout still being worked on, else 1 by 1 and no layout. */
export function waysShown(plan: Plan, points: Point[]): {across: number; down: number; layout: LayoutId | null} {
  const r = openWay(plan, points)?.request;
  return {across: r?.kind === 'grid' ? r.across : 1, down: r?.kind === 'grid' ? r.down : 1, layout: r?.kind === 'layout' ? r.layout : null};
}

/** The answer to a press that keeps panels selected: `selection` is the selection afterwards, the same points when it was refused. */
export type SelectionAttempt = Attempt & {selection: Point[]};

/** The gap directions a request with a gap uses. */
function directionsOf(r: RequestBody): SplitDirection[] {
  const way = splitWayOf(r);
  return way ? gapsUsed(way) : r.kind === 'line' ? [r.line.direction] : [];
}

/**
 * A press on Columns, on Rows or on a layout. It changes the Grid or Layout still being worked on (`openWay`), or adds a new one for
 * the selected panels. `now` are the settings for new lines. A changed Grid keeps its own width, colour and gaps; a gap it did not
 * use yet comes from `now`. A Grid back at 1 by 1 is taken out of the plan again, except on the area inside the margins, where 1 by 1
 * draws the outer border.
 */
export function pressWay(plan: Plan, points: Point[], way: {kind: 'grid'; across: number; down: number} | {kind: 'layout'; layout: LayoutId}, now: LineOptions): SelectionAttempt {
  if (way.kind === 'grid' ? !waysOffered(plan, points).grid : !layoutInPlace(plan, points)) {
    return {plan: null, message: '', refused: [], report: {}, from: plan.steps.length + 1, requests: plan.steps.length, selection: points};
  }
  const open = openWay(plan, points);
  if (open?.request.kind !== way.kind) {
    const added = addRequest(plan, {...way, options: now, panels: points});
    return {...added, selection: added.plan ? selectionAfter(added.plan) : points};
  }
  const {request, panels} = open;
  if (isNoSplit(way, panels[0].emptyPage)) {
    const out = removeRequest(plan, request.id);
    return {...out, selection: out.plan ? panels.map(p => p.point) : points};
  }
  const used = directionsOf(request);
  const gap = (d: SplitDirection) => (used.includes(d) ? request : {options: now}).options.gaps[d];
  const options = {...request.options, gaps: {sideBySide: gap('sideBySide'), stacked: gap('stacked')}};
  const changed = changeRequest(plan, request.id, {...way, options});
  return {...changed, selection: changed.plan ? selectionAfter(changed.plan) : points};
}

// ---- Border width, Border colour and Gaps on the selection (TASK-0061) ----------------------------------------------

/** What a settings row shows: the one value of everything selected, 'mixed' when they differ, or null when it cannot be told. */
export type Shown<T> = T | 'mixed' | null;
/**
 * The values of the settings rows. A width is in pen units, or "Same as template" (`SAME_AS_TEMPLATE`), and a colour is a pen colour.
 * `template` is false when a drawn panel is selected: "Same as template" is then left out of the choices.
 */
export type SettingsShown = {width: Shown<number | typeof SAME_AS_TEMPLATE>; colour: Shown<number>; gaps: Record<SplitDirection, Shown<number>>; template: boolean};

/** What a setting is about: planned requests, each with the directions of its lines that are meant, and drawn panels. `none` when nothing is selected or held. */
type Meant = {planned: {request: Request; directions: SplitDirection[]}[]; drawn: SelectedPanel[]; none: boolean};

/**
 * True when a planned line runs along a side of a panel: just past its gap, on either side, lies the panel. A line whose
 * box, grown by the furthest point looked at, misses the panel's bounds cannot have one in the panel's cells, so it is not
 * walked (TASK-0085, seventh round); the cells are read as `cellIn` reads them, without making a cell for each point.
 */
function runsAlong(l: HeldPageLine, panel: SelectedPanel): boolean {
  const [a, b] = l.ends;
  const {cols, rows, cell} = panel.region;
  const reach = l.gap / 2 + 20 + cell;
  const box = panel.bounds;
  if (Math.max(a.x, b.x) + reach < box.left - cell || Math.min(a.x, b.x) - reach > box.right + cell || Math.max(a.y, b.y) + reach < box.top - cell || Math.min(a.y, b.y) - reach > box.bottom + cell) {
    return false;
  }
  // Read after the test of the box: a kept rectangle makes its cells only when they are read.
  const {cells} = panel.region;
  const inRegion = (x: number, y: number): boolean => {
    const c = Math.floor(x / cell);
    const r = Math.floor(y / cell);
    return c >= 0 && r >= 0 && c < cols && r < rows && cells[r * cols + c] === 1;
  };
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const n = {x: -(b.y - a.y) / length, y: (b.x - a.x) / length};
  const count = Math.ceil(length / (MIN_PANEL_PX / 2));
  for (let i = 1; i < count; i++) {
    const p = {x: between(a.x, b.x, i / count), y: between(a.y, b.y, i / count)};
    if (inRegion(p.x, p.y)) {
      continue;
    }
    // Past the border line itself, which is 4 to 24 px wide with half of it outside the gap.
    for (const off of [6, 12, 20]) {
      const far = l.gap / 2 + off;
      if (inRegion(p.x + n.x * far, p.y + n.y * far) || inRegion(p.x - n.x * far, p.y - n.y * far)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * The held planned line the settings rows are about, with the request that made it: a line added by itself, by a Grid or a
 * Layout, or a border on the page slanted. Null when nothing is held, or a border on the page that was only moved, which has
 * no settings of its own.
 */
function heldPlanned(plan: Plan, held: HeldRef | null): {ref: LineRef; line: PlannedPageLine; request: Request} | null {
  if (!held || isBorderRef(held)) {
    return null;
  }
  const line = heldLine(plan, held);
  const request = plan.steps.find(s => s.request.id === held.request)?.request;
  return line && request && request.kind !== 'move' ? {ref: held, line, request} : null;
}

/** True for a request whose lines are new ones, not borders of the page drawn again. */
const makesNewLines = (r: RequestBody) => r.kind === 'line' || splitWayOf(r) !== null || r.kind === 'merge';

/**
 * What the settings rows are about. A planned line that is held: its request. A panel with planned lines: the requests of
 * those lines. A panel without one: its drawn borders. Nothing selected and nothing held: every request with new lines. A
 * held border of the page has no settings of its own, so the rows stay with the selected panels.
 */
function meantBy(plan: Plan, points: Point[], held: HeldRef | null): Meant {
  const one = heldPlanned(plan, held);
  if (one) {
    // The gap of a border on the page changes only when the border moves.
    return {planned: [{request: one.request, directions: one.request.kind === 'slant' ? [] : [one.line.direction]}], drawn: [], none: false};
  }
  const panels = panelsAt(plan, points);
  if (panels.length === 0) {
    const planned = held ? [] : plan.steps.filter(s => makesNewLines(s.request)).map(s => ({request: s.request, directions: directionsOf(s.request)}));
    return {planned, drawn: [], none: true};
  }
  const lines = heldLines(plan).flatMap(l => {
    const request = plan.steps.find(s => s.request.id === l.ref.request)?.request;
    return request && (request.kind === 'line' || splitWayOf(request)) ? [{l, request}] : [];
  });
  const planned: Meant['planned'] = [];
  const drawn: SelectedPanel[] = [];
  const mean = (request: Request, direction: SplitDirection | null) => {
    let entry = planned.find(p => p.request.id === request.id);
    if (!entry) {
      entry = {request, directions: []};
      planned.push(entry);
    }
    if (direction && !entry.directions.includes(direction)) {
      entry.directions.push(direction);
    }
  };
  for (const panel of panels.filter(p => !p.emptyPage)) {
    const along = lines.filter(({l}) => runsAlong(l, panel));
    along.forEach(({l, request}) => mean(request, l.direction));
    // The outer border that Grid 1 by 1 and the layout "One panel" draw has no line that can be held.
    const name = nameOf(plan, panel);
    const maker = name.kind === 'piece' ? plan.steps.find(s => s.request.id === name.request)?.request : undefined;
    if (maker && splitWayOf(maker)) {
      mean(maker, null);
    } else if (along.length === 0) {
      drawn.push(panel);
    }
  }
  return {planned, drawn, none: false};
}

/** The one value in a list, 'mixed' for several, null for none. */
function shownOf<T>(values: (T | null)[]): Shown<T> {
  return values.length === 0 ? null : values.every(v => v === values[0]) ? values[0] : 'mixed';
}

/** The width and the colour a request gives its lines. */
function styleOf(r: Request): {width: number | typeof SAME_AS_TEMPLATE; colour: number} | null {
  if (r.kind === 'style') {
    return {width: r.style.units, colour: r.style.penColor};
  }
  return 'options' in r ? {width: r.options.matchTemplate ? SAME_AS_TEMPLATE : r.options.units, colour: r.options.penColor ?? 0} : null;
}

/**
 * What Border width, Border colour and Gaps show: the values of the held planned line or of the selected panels. A panel with
 * planned lines shows those lines' values, and one without shows its drawn borders. Where nothing selected has a value, the row shows
 * the setting for new lines (`now`): with nothing selected, on the area inside the margins, and for a gap no planned line has.
 */
export function settingsShown(plan: Plan, points: Point[], held: HeldRef | null, now: LineOptions, alone = false): SettingsShown {
  // Kept with the plan for this selection, held line and settings for new lines; the column only reads it.
  const key = points.map(keyOfPoint).join(';') + '|' + (held ? keyOfRef(held) : '') + '|' + JSON.stringify(now) + (alone ? '|alone' : '');
  return keptFor(keptSettings, plan, key, () => settingsWorkedOut(plan, points, held, now, alone));
}

function settingsWorkedOut(plan: Plan, points: Point[], held: HeldRef | null, now: LineOptions, alone: boolean): SettingsShown {
  const along = held && !alone ? alongWith(plan, held, points) : [];
  if (held && (along.length > 0 || onPageBorder(plan, held))) {
    return wholeShown(plan, heldPieces(plan, held, along), now);
  }
  const {planned, drawn, none} = meantBy(plan, points, held);
  const own = {width: now.matchTemplate ? SAME_AS_TEMPLATE : now.units, colour: now.penColor ?? 0} as const;
  const gapOf = (d: SplitDirection): Shown<number> => {
    const values = none ? [] : planned.flatMap(({request: r, directions}) => ('options' in r && directions.includes(d) ? [r.options.gaps[d]] : []));
    return values.length > 0 ? shownOf(values) : now.gaps[d];
  };
  const gaps = {sideBySide: gapOf('sideBySide'), stacked: gapOf('stacked')};
  if (none || planned.length + drawn.length === 0) {
    return {...own, gaps, template: true};
  }
  const ctx = contextOf(plan.page, planChanges(plan));
  // A held planned line: its two borders as they are planned now (TASK-0088), or its request's values when none shows.
  const one = heldPlanned(plan, held);
  if (one) {
    const lines = cutBorderLines(one.line, ctx).map(f => f.line);
    const style = styleOf(one.request);
    return {
      width: lines.length > 0 ? shownOf<number>(lines.map(l => l.units)) : style?.width ?? null,
      colour: lines.length > 0 ? shownOf<number>(lines.map(l => l.penColor ?? BORDER_PEN_COLOR)) : style?.colour ?? null,
      gaps,
      template: false,
    };
  }
  // Selected panels: their sides as they are planned now, whoever drew them (TASK-0088). On a plan that keeps its panels,
  // the sides come from its outlines, as the border under a tap reads them.
  const panels = panelsAt(plan, points).filter(p => !p.emptyPage);
  const state = stateNow(plan);
  const onState = state !== null && panels.every(p => keptRectOf(p));
  const borders = panels.flatMap(p =>
    state && onState ? borderStyles(tapWalls(plan), p, ctx, keptSides(outlinesOf(plan))) : borderStyles(state ? wallsAfterPressOf(plan, 'the settings shown') : planWalls(plan), p, ctx),
  );
  return {width: shownOf<number>(borders.map(b => b.units)), colour: shownOf<number>(borders.map(b => b.penColor)), gaps, template: false};
}

// ---- Border off (TASK-0119) ------------------------------------------------------------------------------------------

/** A button of the toolbar that works on borders: grey (it cannot be used), white, or black because the borders are off. */
export type ButtonState = 'grey' | 'white' | 'black';

/** The selected panels Border off is about: the area inside the margins of a new page is no panel. */
const borderPanels = (selected: SelectedPanel[]) => selected.filter(p => !p.emptyPage || p.spot);

/**
 * What Border off shows for these selected panels: black while every one of them lacks its borders, or some of them, so a tap
 * gives all four back. A spot is such a panel. Only what the selection says is read, so no panel is measured for the button.
 */
export function borderOffShown(selected: SelectedPanel[]): ButtonState {
  const panels = borderPanels(selected);
  return panels.length === 0 ? 'grey' : panels.every(p => p.spot) ? 'black' : 'white';
}

/** What a tap on Border off asks for while it is black: every border of the selected panels back, as a Grid of one panel does. */
export function borderOffDraft(selected: SelectedPanel[], options: LineOptions): RequestDraft | null {
  return borderOffShown(selected) === 'black' ? {kind: 'grid', across: 1, down: 1, options, panels: borderPanels(selected).map(p => p.point)} : null;
}

/** One change of a settings row: a width in pen units, with "Same as template" the width it falls back to, a pen colour, or the gap of one direction. */
export type SettingChange = {width: number; matchTemplate?: boolean} | {colour: number} | {gap: SplitDirection; px: number};

/** The request with a setting changed; the same request when it does not hold that setting or has the value already. */
function withSetting(request: Request, change: SettingChange, directions: SplitDirection[]): Request {
  if ('gap' in change) {
    return 'options' in request && directions.includes(change.gap) && request.options.gaps[change.gap] !== change.px
      ? {...request, options: {...request.options, gaps: {...request.options.gaps, [change.gap]: change.px}}}
      : request;
  }
  const was = styleOf(request);
  if (!was || ('colour' in change ? was.colour === change.colour : was.width === (change.matchTemplate ? SAME_AS_TEMPLATE : change.width))) {
    return request;
  }
  if (request.kind === 'style') {
    return {...request, style: 'colour' in change ? {...request.style, penColor: change.colour} : {...request.style, units: change.width}};
  }
  const {matchTemplate, ...options} = (request as Request & {options: LineOptions}).options;
  const next = 'colour' in change ? {...options, ...(matchTemplate ? {matchTemplate} : {}), penColor: change.colour} : {...options, units: change.width, ...(change.matchTemplate ? {matchTemplate: true} : {})};
  return {...request, options: next} as Request;
}

/**
 * A pick on Border width, Border colour or Gaps, as one press (`meantBy` says what it is about).
 * - The requests of planned lines are changed, and later requests follow. When one of them cannot be done, such as with a gap too
 *   narrow for the width, or when it would leave out a panel it cut before, the plan stays as it was and `message` says why.
 * - Drawn panels are restyled (`planStyle`): the setting that was not picked keeps the value each panel has. A second pick on the same panels replaces
 *   the first. Gaps change nothing there.
 * `plan` is the same plan when there was nothing to change. The setting for new lines is the caller's to keep: the picked value,
 * unless `plan` is null.
 */
export function changeSetting(plan: Plan, points: Point[], line: HeldRef | null, change: SettingChange, now: LineOptions): SelectionAttempt {
  const held = line && namedNow(plan, line);
  const count = plan.steps.length;
  const same: SelectionAttempt = {plan, message: '', refused: [], report: {}, from: count + 1, requests: count, selection: points};
  // A width or a colour belongs to the sides it is about (TASK-0088): a held line's two borders, or the selected panels'
  // sides. Each pick is a step of its own at the end of the plan, so no earlier request is worked out again.
  const look = 'gap' in change ? null : 'colour' in change ? {colour: change.colour} : {width: change.width};
  const along = held ? alongWith(plan, held, points) : [];
  // A border of the page is picked for by itself as with other pieces: it has no request of its own to change.
  if (held && (along.length > 0 || onPageBorder(plan, held))) {
    return {...same, ...pickWhole(plan, held, along, change, now), selection: points};
  }
  const one = look ? heldPlanned(plan, held) : null;
  if (look && one) {
    return {...same, ...restyleLine(plan, one, look, now), selection: points};
  }
  const panels = look && panelsAt(plan, points);
  if (look && panels && panels.length > 0) {
    // A panel with sides off is restyled on the sides it has; only a place with none gets all four back (TASK-0109).
    const drawn = panels.filter(p => (!p.emptyPage || keepsSides(p)) && !p.shape);
    let styled = drawn.length === 0 ? null : restyle(plan, plan, drawn, look, now);
    const spots = panels.filter(p => p.spot && (p.shape || !keepsSides(p)));
    if (spots.length > 0 && (!styled || styled.plan)) {
      const before = styled?.plan ?? plan;
      const framed = addRequest(before, frameDraft(spots.map(p => p.point), change as {width: number; matchTemplate?: boolean} | {colour: number}, now));
      styled = framed.plan ? {...framed, message: framed.message || (styled?.message ?? '')} : framed;
    }
    if (!styled || styled.plan === plan) {
      return {...same, message: styled?.message ?? ''};
    }
    return styled.plan ? {...styled, plan: styled.plan, selection: keptSelection(plan, styled.plan, points)} : {...same, plan: null, message: styled.message};
  }
  // A gap belongs to the cut: the request of each planned line meant changes. With nothing selected, a width or a colour
  // changes every request with new lines and every earlier pick, so nothing planned keeps the old value.
  const {planned} = meantBy(plan, points, held);
  const picks = look && panels && panels.length === 0 ? plan.steps.filter(s => s.request.kind === 'style').map(s => ({request: s.request, directions: []})) : [];
  const meant = [...planned, ...picks];
  const changed = new Map(meant.map(({request, directions}) => [request.id, withSetting(request, change, directions)] as const).filter(([id, r]) => r !== meant.find(p => p.request.id === id)?.request));
  const lines = changed.size === 0 ? same : changeSeveral(plan, changed);
  if (!lines.plan) {
    return {...same, ...lines};
  }
  if (lines.plan === plan) {
    return same;
  }
  return {...lines, plan: lines.plan, requests: lines.plan.steps.length, selection: keptSelection(plan, lines.plan, points)};
}

/**
 * A moved border with another gap: a move keeps the gap of its border, so the request draws the border again where it lies
 * now (`planSlantBorder`). The same request when the gap is that already, or when it has no gap.
 */
function redrawn(plan: Plan, index: number, piece: HeldPageLine, change: {gap: SplitDirection; px: number}): Request {
  const {request} = plan.steps[index];
  const border = borderBefore(plan, index);
  if (request.kind !== 'move' || !border || piece.gap <= 0 || Math.abs(piece.gap - change.px) < 1) {
    return request;
  }
  const options = {...border.options, gaps: {...border.options.gaps, [change.gap]: change.px}};
  const line = {a: piece.ends[0], b: piece.ends[1], direction: piece.direction};
  const {side, panels, id} = request;
  return {kind: 'slant', side, line, options, panels, id, ...(border.across ? {} : {outer: true as const})} as Request;
}

/** The held piece of a line held as one, then the others; a border on the page with what a request for it needs. */
function heldPieces(plan: Plan, ref: HeldRef, along: AlongLine[]): AlongLine[] {
  const own = heldLine(plan, ref) as HeldPageLine;
  const border = isBorderRef(ref) ? drawnBorder(plan, ref.at, BORDER_AGAIN_PX) : null;
  return [border ? {...own, move: moveOf(border.panel, border)} : own, ...along];
}

/**
 * A pick with a line held as one (TASK-0147): every piece gets the width, the colour or the gap, as one press, and only the
 * two borders of its own gap change. A gap stays where its middle is. When one piece cannot take it, nothing changes.
 */
function pickWhole(plan: Plan, ref: HeldRef, along: AlongLine[], change: SettingChange, now: LineOptions): Attempt {
  const count = plan.steps.length;
  const same: Attempt = {plan, message: '', refused: [], report: {}, from: count + 1, requests: count};
  const pieces = heldPieces(plan, ref, along);
  const done = (current: Plan, message: string): Attempt => ({...same, plan: current, message, from: Math.min(count, current.steps.length) + 1, requests: current.steps.length});
  const refuse = (a: Attempt): Attempt => ({...same, plan: null, message: a.message, refused: a.refused, report: a.report});
  let current = plan;
  if ('gap' in change) {
    if (pieces[0].direction !== change.gap) {
      return same;
    }
    const changed = new Map<number, Request>();
    for (const piece of pieces.filter(p => !p.move)) {
      const index = plan.steps.findIndex(s => s.request.id === (piece.ref as LineRef).request);
      const request = plan.steps[index]?.request;
      const next = request?.kind === 'move' ? redrawn(plan, index, piece, change) : request && withSetting(request, change, [change.gap]);
      if (request && next && next !== request) {
        changed.set(request.id, next);
      }
    }
    if (changed.size > 0) {
      const lines = changeSeveral(plan, changed);
      if (!lines.plan) {
        return refuse(lines);
      }
      current = lines.plan;
    }
    for (const piece of pieces.filter(p => p.move && p.gap > 0)) {
      const border = drawnBorder(current, heldMiddle(piece), BORDER_AGAIN_PX);
      if (!border?.across || Math.abs(border.gap - change.px) < 1) {
        continue;
      }
      const options = {...border.options, gaps: {...border.options.gaps, [change.gap]: change.px}};
      const line = {a: piece.ends[0], b: piece.ends[1], direction: piece.direction};
      const a = addRequest(current, {kind: 'slant', side: border.side, line, options, panels: [pointInside(border.panel)]});
      if (!a.plan) {
        return refuse(a);
      }
      current = a.plan;
    }
    return done(current, '');
  }
  // The width and colour each piece has now, read before an earlier pick is taken off: what is not picked stays.
  const looks = pieces.map(piece => {
    const lines = cutBorderLines(piece, contextOf(plan.page, planChanges(plan))).map(f => f.line);
    const was = piece.move && lines.length === 0 ? piece.move.options : null;
    const units = lines.length > 0 ? Math.min(...lines.map(l => l.units)) : Math.max(THINNEST_BORDER.units, was?.units ?? now.units);
    const penColor = lines.length > 0 ? lines[0].penColor : was?.penColor;
    return {units, penColor: penColor ?? BORDER_PEN_COLOR, ...change} as {units: number; penColor: number; width?: number; colour?: number};
  });
  // An earlier pick for these pieces is replaced, so trying a few widths leaves one request for each.
  const keys = new Set(pieces.map(p => keyOfRef(p.ref)));
  const mine = (r: Request) => r.kind === 'style' && ((!!r.line && keys.has(keyOfRef(r.line))) || (!!r.facing && keys.has(keyOfRef({at: r.facing}))));
  while (current.steps.length > 0 && mine(current.steps[current.steps.length - 1].request)) {
    current = {...current, steps: current.steps.slice(0, -1)};
  }
  let message = '';
  for (const [i, piece] of pieces.entries()) {
    const style = {units: looks[i].width ?? looks[i].units, penColor: looks[i].colour ?? looks[i].penColor};
    const border = piece.move ? drawnBorder(current, heldMiddle(piece), BORDER_AGAIN_PX) : null;
    const line = piece.move ? border && asHeld(border) : heldLine(current, piece.ref);
    if (!line) {
      return refuse({...same, message: LINE_NOT_MOVED_TOGETHER_MESSAGE});
    }
    const own = !border || cutBorderLines(line, contextOf(current.page, planChanges(current))).length >= (border.across ? 2 : 1);
    let a: Attempt;
    if (own) {
      a = restyleLine(current, {ref: line.ref, line}, change, now, style);
    } else {
      const panels = [border.panel, ...(border.across ? [border.across] : [])].map(pointInside);
      a = addRequest(current, {kind: 'style', style, facing: heldMiddle(line), panels});
    }
    if (!a.plan && a.message !== SAME_STYLE_MESSAGE) {
      return refuse(a);
    }
    message = a.plan === current || !a.plan ? message || a.message : message;
    current = a.plan ?? current;
  }
  return done(current, current === plan ? message : '');
}

/** What the settings rows show for a line held as one: the value of its pieces, or that they differ. */
function wholeShown(plan: Plan, pieces: AlongLine[], now: LineOptions): SettingsShown {
  const ctx = contextOf(plan.page, planChanges(plan));
  const widths: number[] = [];
  const colours: number[] = [];
  const gaps: number[] = [];
  for (const piece of pieces) {
    const lines = cutBorderLines(piece, ctx).map(f => f.line);
    const border = piece.move && lines.length === 0 ? piece.move.options : null;
    widths.push(...(border ? [border.units] : lines.map(l => l.units)));
    colours.push(...(border ? [border.penColor ?? BORDER_PEN_COLOR] : lines.map(l => l.penColor ?? BORDER_PEN_COLOR)));
    const request = piece.move ? undefined : plan.steps.find(s => s.request.id === (piece.ref as LineRef).request)?.request;
    if (piece.gap > 0) {
      gaps.push(request && 'options' in request ? request.options.gaps[piece.direction] : Math.round(piece.gap));
    }
  }
  const [{direction}] = pieces;
  const gapOf = (d: SplitDirection): Shown<number> => (d === direction && gaps.length > 0 ? shownOf(gaps) : now.gaps[d]);
  return {width: shownOf(widths), colour: shownOf(colours), gaps: {sideBySide: gapOf('sideBySide'), stacked: gapOf('stacked')}, template: false};
}

/** A pick that gives a spot its border again: an outer border round it, in the picked width or colour and else the settings for new lines. */
function frameDraft(panels: Point[], change: {width: number; matchTemplate?: boolean} | {colour: number}, now: LineOptions): RequestDraft {
  const {matchTemplate, ...options} = now;
  const next = 'colour' in change ? {...options, ...(matchTemplate ? {matchTemplate} : {}), penColor: change.colour} : {...options, units: change.width, ...(change.matchTemplate ? {matchTemplate: true} : {})};
  return {kind: 'grid', across: 1, down: 1, options: next, panels};
}

/** Changes several requests at once, each for the same panels. Refused as a whole, also when a changed one leaves out a panel it cut before. */
function changeSeveral(plan: Plan, changed: Map<number, Request>): Attempt {
  const index = plan.steps.findIndex(s => changed.has(s.request.id));
  const later = plan.steps.slice(index);
  const base = {refused: [], report: {}, from: index + 1, requests: plan.steps.length};
  const r = workOut(plan.page, plan.steps.slice(0, index), later.map(s => changed.get(s.request.id) ?? s.request), new Map(later.map(s => [s.request.id, s])), [...changed.keys()], 'other');
  if (!('steps' in r)) {
    return {...base, ...r, plan: null};
  }
  const lost = r.steps.flatMap((s, i) => s.refused.filter(x => !plan.steps[i].refused.some(y => y.panel === x.panel)))[0];
  return lost ? {...base, plan: null, message: lost.message, refused: [lost]} : {...base, plan: {...plan, steps: r.steps}, message: ''};
}

/** The drawn panels in a new width or colour, on `plan`. `shown` is the plan the user saw, which holds the panels' present looks. */
function restyle(shown: Plan, plan: Plan, drawn: SelectedPanel[], change: {width: number} | {colour: number}, now: LineOptions): Attempt {
  // On a plan that keeps its panels, the sides come from its outlines, as the settings shown read them.
  const state = stateNow(shown);
  const onState = state !== null && drawn.every(p => keptRectOf(p));
  const walls = onState ? tapWalls(shown) : state ? wallsAfterPressOf(shown, 'the borders restyled') : planWalls(shown);
  const sidesOf = onState ? keptSides(outlinesOf(shown)) : null;
  const ctx = contextOf(shown.page, planChanges(shown));
  const groups = new Map<string, {style: BorderStyle; panels: Point[]}>();
  for (const panel of drawn) {
    const borders = borderStyles(walls, panel, ctx, sidesOf);
    const widths = borders.flatMap(b => (b.units === null ? [] : [b.units]));
    const colours = borders.flatMap(b => (b.penColor === null ? [] : [b.penColor]));
    // Sides that differ take the thinnest width, the rule of "Same as template", or the first colour from the top clockwise.
    const units = 'width' in change ? change.width : Math.max(THINNEST_BORDER.units, widths.length > 0 ? Math.min(...widths) : now.units);
    const penColor = 'colour' in change ? change.colour : colours[0] ?? now.penColor ?? 0;
    const key = units + ',' + penColor;
    groups.set(key, {style: {units, penColor}, panels: [...(groups.get(key)?.panels ?? []), panel.point]});
  }
  // Earlier picks for the same panels are replaced, so trying a few widths leaves one request.
  let steps = plan.steps;
  const about = (s: Step) => s.request.kind === 'style' && !s.request.line && s.panels.every(p => drawn.some(d => cellIn(d.region, p.point) || cellIn(p.region, d.point)));
  while (steps.length > 0 && about(steps[steps.length - 1])) {
    steps = steps.slice(0, -1);
  }
  const replaced = steps.length < plan.steps.length;
  let next = replaced ? {...plan, steps} : plan;
  const messages: string[] = [];
  for (const {style, panels} of groups.values()) {
    const done = addRequest(next, {kind: 'style', style, panels});
    next = done.plan ?? next;
    if (done.message && !messages.includes(done.message) && !(replaced && done.message === SAME_STYLE_MESSAGE)) {
      messages.push(done.message);
    }
  }
  const none = next === plan && messages.some(m => m !== SAME_STYLE_MESSAGE);
  return {plan: none ? null : next, message: messages.join(' '), refused: [], report: {}, from: steps.length + 1, requests: next.steps.length};
}

/**
 * The borders of a held planned line in a new width or colour (TASK-0088), as a style step with the line at the end of the
 * plan. The setting that was not picked keeps the value the borders have: the thinnest width, or the first colour. A pick
 * right after a pick on the same line replaces it, so trying a few widths leaves one request.
 */
function restyleLine(plan: Plan, one: {ref: HeldRef; line: HeldPageLine}, change: {width: number} | {colour: number}, now: LineOptions, style?: BorderStyle): Attempt {
  const {page} = plan;
  const borders = cutBorderLines(one.line, contextOf(page, planChanges(plan))).map(f => f.line);
  const units = style?.units ?? ('width' in change ? change.width : Math.max(THINNEST_BORDER.units, borders.length > 0 ? Math.min(...borders.map(l => l.units)) : now.units));
  const penColor = style?.penColor ?? ('colour' in change ? change.colour : borders[0]?.penColor ?? now.penColor ?? BORDER_PEN_COLOR);
  const last = plan.steps[plan.steps.length - 1];
  const replaced = !!last && last.request.kind === 'style' && !!last.request.line && keyOfRef(last.request.line) === keyOfRef(one.ref);
  const steps = replaced ? plan.steps.slice(0, -1) : plan.steps;
  const request = {kind: 'style', style: {units, penColor}, line: one.ref, id: plan.nextId, panels: []} as Request;
  const step = workOutOne(page, steps, request, null, []);
  const base = {refused: [], report: {}, from: steps.length + 1};
  if ('problem' in step) {
    const message = 'message' in step ? step.message : '';
    // The borders have this style already: nothing to plan, and after a pick that is replaced, nothing to say.
    if (message === SAME_STYLE_MESSAGE) {
      const back = replaced ? {...plan, steps} : plan;
      return {...base, plan: back, message: replaced ? '' : message, requests: back.steps.length};
    }
    return {...base, plan: null, message, requests: plan.steps.length};
  }
  const next = {page, steps: [...steps, step], nextId: plan.nextId + 1};
  return {...base, plan: next, message: step.message, requests: next.steps.length};
}

/**
 * The selection on a changed plan: each selected panel is found again by the request that made it, so it stays selected
 * when its border has moved over the tap. A panel that is no longer there leaves the selection.
 */
export function keptSelection(before: Plan, after: Plan, points: Point[]): Point[] {
  const picked = pickedLines(before, after);
  return panelsAt(before, points).flatMap(panel => {
    if (panel.emptyPage) {
      return [panel.point];
    }
    const ref = nameOf(before, panel);
    if (picked && ref.kind !== 'margins' && !picked.some(l => nearLine(l, ref.point, after.page.walls.cell))) {
      return [ref.point];
    }
    const found = panelAfter(after.page, after.steps, ref) ?? panelAfter(after.page, after.steps, {...ref, point: pointInside(panel)});
    return found ? [found.point] : [];
  });
}

/**
 * The lines of a Border width or Border colour pick when `after` is `before` with that one pick added at the end, else
 * null. A pick draws the same sides again in another width or colour, so a panel stays where it was: a selected point
 * that no line of the pick comes near still lies in the same panel, and the walls after the pick need not be painted to
 * find it again (TASK-0085).
 */
function pickedLines(before: Plan, after: Plan): PlannedLine[] | null {
  const last = after.steps[after.steps.length - 1];
  if (after.page !== before.page || after.steps.length !== before.steps.length + 1 || last.request.kind !== 'style' || before.steps.some((s, i) => after.steps[i] !== s)) {
    return null;
  }
  return last.changes.flatMap(c => (c.kind === 'clear' ? [] : c.lines));
}

/** True when a point lies within half the line's width and two cells of its middle line. */
function nearLine(l: PlannedLine, p: Point, cell: number): boolean {
  const dx = l.b.x - l.a.x;
  const dy = l.b.y - l.a.y;
  const length2 = dx * dx + dy * dy;
  const t = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - l.a.x) * dx + (p.y - l.a.y) * dy) / length2));
  return Math.hypot(l.a.x + t * dx - p.x, l.a.y + t * dy - p.y) <= l.widthPx / 2 + 2 * cell;
}

/**
 * The panel a name meant after these steps, as `findPanelOf` finds it on the cells: among the kept panels when the steps
 * kept them, else on the cells (counted).
 */
function panelAfter(page: PlanPage, steps: Step[], ref: PanelRef): SelectedPanel | null {
  const state = onOutlines(page, 'taps') && steps.length > 0 && stateReady(page, steps) ? stateAfter(page, steps, steps.length - 1) : null;
  if (state) {
    try {
      return panelOnOutlines(page, steps, state, ref);
    } catch (e) {
      if (!(e instanceof OnCells)) {
        throw e;
      }
      countOnWallsAfter('the selection kept, ' + e.kind);
    }
  }
  return findPanelOf(page, steps, ref);
}

// ---- The store: the plan and Undo -----------------------------------------------------------------------------------

/** What the screen shows besides the plan, and a press may change: the selected panels, the ticks under Panel layers, and the selected line. */
export type PlanView = {selection: Point[]; ticks: PanelSources; line?: HeldRef | null};
/** One press that Undo takes back: the plan and what the screen showed with it, as they were before the press. */
export type UndoEntry = PlanView & {plan: Plan};
/** `redo` holds what Undo took back, the next to come back last; a press that changes the plan starts it empty (`pressed`). */
export type PlanStore = {plan: Plan; undo: UndoEntry[]; redo?: UndoEntry[]};

export function emptyStore(page: PlanPage): PlanStore {
  return {plan: emptyPlan(page), undo: []};
}

/** The store after a press that gave a new plan. `before` is the selection and the ticks at the press. */
export function pressed(store: PlanStore, plan: Plan, before: PlanView): PlanStore {
  return {plan, undo: [...store.undo, {plan: store.plan, ...before}]};
}

const viewOf = ({selection, ticks, line}: UndoEntry): PlanView => ({selection, ticks, ...(line ? {line} : {})});

/**
 * Takes the last press back, also one that changed an earlier request. The plan comes back as it was, with its walls and
 * panels, so nothing is worked out. Null when there is no press to take back. When the page was read again since, the screen
 * puts its present page in with `withPage`. With `now`, what the screen shows, Redo can bring the press back.
 */
export function undoPress(store: PlanStore, now?: PlanView): {store: PlanStore; view: PlanView} | null {
  const last = store.undo[store.undo.length - 1];
  if (!last) {
    return null;
  }
  const redo = now ? {redo: [...(store.redo ?? []), {plan: store.plan, ...now}]} : {};
  return {store: {plan: last.plan, undo: store.undo.slice(0, -1), ...redo}, view: viewOf(last)};
}

/** Brings back what the last Undo took back, with what the screen showed then; `now` is what Undo gives back again. Null when there is nothing to bring back. */
export function redoPress(store: PlanStore, now: PlanView): {store: PlanStore; view: PlanView} | null {
  const redo = store.redo ?? [];
  const last = redo[redo.length - 1];
  return last ? {store: {plan: last.plan, undo: [...store.undo, {plan: store.plan, ...now}], redo: redo.slice(0, -1)}, view: viewOf(last)} : null;
}

/**
 * The store after a Draw that stopped because the page changed: each planned clear gets the number Draw found (`now`, one
 * per clear, oldest first). A clear whose panel is not there now (null) is left out. The plans Undo goes back to get the
 * same numbers, and a press that has nothing left to take back is dropped.
 */
export function withRecounts(store: PlanStore, now: (number | null)[]): PlanStore {
  let next = 0;
  // By their finished changes, which stay the same list when the plan is put on another reading of the page (`withPage`).
  const made = new Map<PlannedChange[], Step | null>();
  for (const step of store.plan.steps) {
    const {request} = step;
    if (request.kind !== 'clear') {
      continue;
    }
    const counts = step.changes.map(() => now[next++] ?? null);
    const stays = <T>(list: T[]) => list.filter((_x, i) => counts[i] !== null);
    const found = counts.filter((c): c is number => c !== null);
    const changes = stays(step.changes).map((c, i) => ({...(c as ClearChange), count: found[i]}));
    made.set(step.changes, found.length === 0 ? null : {...step, request: {...request, panels: stays(request.panels), counts: found}, panels: stays(step.panels), changes});
  }
  const recounted = (plan: Plan): Plan =>
    plan.steps.some(s => made.has(s.changes)) ? {...plan, steps: plan.steps.flatMap(s => (made.has(s.changes) ? [made.get(s.changes) as Step | null] : [s])).filter((s): s is Step => s !== null)} : plan;
  const plan = recounted(store.plan);
  const undo = store.undo.map(e => ({...e, plan: recounted(e.plan)}));
  const sameSteps = (p: Plan, q: Plan) => p.steps.length === q.steps.length && p.steps.every((s, i) => s.changes === q.steps[i].changes);
  return {plan, undo: undo.filter((e, i) => !sameSteps(e.plan, undo[i + 1]?.plan ?? plan))};
}
