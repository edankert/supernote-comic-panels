/**
 * The kept outlines of a plan's panels (FEAT-0011, TASK-0080). Each panel is kept with its sides as the border under a tap
 * reads them (`PanelSides` in edits.ts): a rectangle or four straight sides with their corners, and for each side the
 * border measured there, who drew it and whether the panel across shares it. They are measured once for each plan, right
 * after the press that made it or at the first tap that needs them, and a tap reads them instead of measuring the sides
 * again.
 *
 * A press changes only a few panels. A panel is carried over from the outlines measured before, with no new measurement,
 * when nothing near it changed: its cells are the same, no cell of the walls changed within `CARRY_REACH_PX` of it, no
 * space that comes that near changed, and the planned lines and the page lines taken away that come that near are the same.
 * Every other panel is measured again.
 *
 * Where the outlines cannot tell, the question is answered on the cells and counted (`cellLookups`): a panel that is not
 * kept (narrower or lower than MIN_PANEL_PX, such as a closed gap between two borders), a panel asked about from a point
 * outside its own cells, and a tap on a wall cell next to a panel with a small space closed off inside it. Nothing here
 * calls the device.
 */
import {MIN_PANEL_PX, findPanelsBy, isNewPage, measureSides, measuredQuadSides, panelFinderOf, plannedLines, removedPageLines, withPanelFinder, type PanelFinder, type PanelSides, type PlanContext, type SelectedPanel, type SidesOf} from './edits';
import type {Point, Rect} from './geometry';
import {findPanel, panelKnown} from './openSpaces';
import type {PanelFind} from './panels';
import {cellIn, cellOf, nearestEmptyCell, type CellGrid} from './pixels';
import {OnCells, factsHoldOn, measuredLater, panelAtCell, panelHolds, readsKeptFor, regionOf, stateFinder, wallsOf, withStateWalls, type CutState, type KeptRect} from './cutOutlines';

/**
 * How far from a panel a change can alter its sides, in page pixels: the walk across a border (at most 11 cells), the look
 * past it into the panel across, and the search along a slanted side. Changes farther away leave the panel's sides as they were.
 */
export const CARRY_REACH_PX = 160;

/**
 * One kept panel: the panel finder's answer for it (its cells, bounds and rectangles), and its sides as seen from a point in
 * its cells. `oneSpace` is true when its empty cells are one space: the panel finder filled in no small space closed off
 * inside it, such as the inside of a letter o, so the finder started from any of its empty cells gives the same cells.
 * `sides` are measured when something first reads them (`keptLater`); read them through `sidesOfKept` or `keptPanels`.
 */
export type KeptPanel = {found: Extract<PanelFind, {kind: 'panel'}>; region: CellGrid; bounds: Rect; readonly sides: PanelSides; near: string; oneSpace: boolean};

/**
 * A kept panel whose sides are measured when something first reads them, and then kept (TASK-0085, twelfth round): opening
 * a page or a pick then measures only the panels a later tap asks about, not every panel at once. `measure` measures them
 * as they would have been measured at once (`measuredLater`). A measuring that the kept panels cannot finish (`OnCells`)
 * fails the same way each time it is read.
 */
function keptLater(k: Omit<KeptPanel, 'sides'>, measure: () => PanelSides): KeptPanel {
  let work: (() => PanelSides) | null = measure;
  let answer: {sides: PanelSides} | {failed: unknown} | null = null;
  const out = Object.defineProperty(k, 'sides', {
    enumerable: true,
    get: (): PanelSides => {
      if (!answer) {
        const w = work;
        if (!w) {
          throw new Error('the sides of a kept panel were asked for while they were being measured');
        }
        work = null;
        notMeasured.delete(out);
        try {
          answer = {sides: measuredLater(w)};
        } catch (e) {
          answer = {failed: e};
        }
      }
      if ('failed' in answer) {
        throw answer.failed;
      }
      return answer.sides;
    },
  }) as KeptPanel;
  notMeasured.add(out);
  return out;
}

/** The kept panels whose sides nothing has asked for yet. */
const notMeasured = new WeakSet<KeptPanel>();

/** True when every kept panel is measured, so a question about any of them reads no cells. */
export const allMeasured = (o: Outlines): boolean => [...o.kept.values()].every(k => !notMeasured.has(k));

/**
 * Measures the sides of one kept panel that nothing has asked about yet, as the main page does while it waits for the next
 * tap (TASK-0085, twelfth round), so a tap that comes later finds them measured. False when every kept panel is measured.
 */
export function measureOneKept(o: Outlines): boolean {
  for (const k of o.kept.values()) {
    if (notMeasured.has(k)) {
      sidesOfKept(o, k);
      return true;
    }
  }
  return false;
}

/**
 * The sides of a kept panel, measured now when nothing asked for them before. Null when the kept panels cannot tell them
 * (`OnCells`): the panel is then no kept panel of these outlines, as when its sides were measured with the outlines.
 */
function sidesOfKept(o: Outlines, k: KeptPanel): PanelSides | null {
  try {
    return k.sides;
  } catch (e) {
    if (e instanceof OnCells) {
      o.kept.delete(k.region);
      return null;
    }
    throw e;
  }
}

/**
 * Every kept panel of the outlines, as Select all lists them. Outlines made from kept panels measure the sides of each
 * panel first, since a panel whose sides the kept panels cannot tell is no kept panel; on outlines measured from the walls
 * every panel the finder found is kept, so nothing is measured.
 */
export function keptPanels(o: Outlines): KeptPanel[] {
  if (o.state) {
    for (const k of [...o.kept.values()]) {
      sidesOfKept(o, k);
    }
  }
  return [...o.kept.values()];
}

/**
 * Every panel of outlines made from kept panels, for a spot (TASK-0108): the kept ones, and each panel dropped because its
 * sides could not be told, with its sides measured on the walls, that panel alone.
 */
export function panelsForSpot(o: Outlines, state: CutState): KeptPanel[] {
  const kept = keptPanels(o);
  if (kept.length >= state.panels.length) {
    return kept;
  }
  const dropped = state.panels.flatMap(p => {
    const region = regionOf(state.base.fixed, p);
    if (o.kept.has(region)) {
      return [];
    }
    const {cols, cell} = state.base.fixed;
    const first = region.cells.indexOf(1);
    const point = {x: ((first % cols) + 0.5) * cell, y: (Math.floor(first / cols) + 0.5) * cell};
    const rects = p.rect ? [p.bounds] : p.rects;
    const panel: SelectedPanel = {point, region, bounds: p.bounds, rects, emptyPage: false};
    const found = {kind: 'panel' as const, region, bounds: p.bounds, rects};
    return [keptLater({found, region, bounds: p.bounds, near: '', oneSpace: !!p.rect || p.space !== undefined}, () => measureSides(o.walls, panel, o.ctx))];
  });
  return [...kept, ...dropped];
}

/** The cells a space or a reach covers, as columns and rows. */
type Box = {c0: number; c1: number; r0: number; r1: number};

/** The spaces between the walls, numbered from 1 (0 on a wall cell), with the cells each covers, its first cell and its number of cells. */
type Spaces = {label: Int32Array; boxes: Box[]; first: number[]; size: number[]};

/** The outlines of one plan: its walls and context, and the kept panels by their cells. */
export type Outlines = {
  walls: CellGrid;
  ctx: PlanContext;
  kept: Map<CellGrid, KeptPanel>;
  /** Sides measured on the cells when a question came that the kept panels could not answer. */
  late: Map<CellGrid, PanelSides>;
  /**
   * The kept panels of a step worked out on outlines (`outlinesFromState`), when the outlines were made from them. Then
   * `walls` are built only when a question goes to the cells.
   */
  state?: CutState;
};

let measured = 0;
/** Of the panels measured, those whose sides came from the facts the cut measured in the same press (TASK-0085). */
let fromCut = 0;
let carried = 0;
let onCells = 0;
/** How many times outlines made from kept panels had to build their walls, because a question went to the cells. */
let wallsBuilt = 0;
/** The questions after a press worked out on outlines that the kept panels could not answer, by what was asked. */
const askedOnWalls: Record<string, number> = {};

/** Counts one question after a press worked out on outlines that read the plan's walls, because the kept panels could not tell. */
export function countOnWallsAfter(what: string): void {
  askedOnWalls[what] = (askedOnWalls[what] ?? 0) + 1;
}

/**
 * How many times, since the start, a plan whose last press was worked out on outlines still read its walls: its outlines
 * built them, or a question went to them. `by` names the questions. The device log names the number after each tap.
 */
export function wallsAfterPress(): {total: number; built: number; by: Record<string, number>} {
  const by = {...askedOnWalls};
  return {total: wallsBuilt + Object.values(by).reduce((s, n) => s + n, 0), built: wallsBuilt, by};
}
/** Why the questions went to the cells, by reason. */
const why = {wallCell: 0, notKept: 0, outside: 0, stateSpace: 0};

/**
 * How many panels were measured, how many carried over, and how many questions went to the cells since the plugin started,
 * with the reasons: a tap on a wall cell next to a kept panel, a panel that is not kept, a panel asked about from outside its cells.
 */
export function outlineCounts(): {measured: number; fromCut: number; carried: number; onCells: number; wallsBuilt: number; why: typeof why} {
  return {measured, fromCut, carried, onCells, wallsBuilt, why: {...why}};
}

/** How many questions of a tap went to the cells because the outlines could not tell, since the plugin started. */
export function cellLookups(): number {
  return onCells;
}

/** For the tests: each carried panel is also measured again and `check` compares the two; a difference throws. Null turns it off. */
let carryCheck: ((carriedSides: PanelSides, fresh: PanelSides) => string | null) | null = null;
export function checkCarried(check: typeof carryCheck): void {
  carryCheck = check;
}

/** The outlines measured last, with the spaces of their walls, so the next ones can carry panels over. */
let last: {outlines: Outlines; spaces: Spaces} | null = null;

/**
 * The spaces of a grid of walls, numbered in reading order of their first cell; 4-way, as the panel finder fills. It works
 * a row at a time on runs of empty cells, as `isNewPage` does, and joins each run to the runs above it that it touches:
 * a cell at a time took 20 times as long.
 */
export function spacesOf(walls: CellGrid): Spaces {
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
  type Run = {row: number; from: number; to: number; id: number};
  const runs: Run[] = [];
  let above: Run[] = [];
  for (let r = 0; r < rows; r++) {
    const row = cells.subarray(r * cols, (r + 1) * cols);
    const here: Run[] = [];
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
      // The last run above that touches this one may touch the next one too, so `k` stays on it.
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
  const boxes: Box[] = [{c0: 0, c1: 0, r0: 0, r1: 0}];
  const first: number[] = [-1];
  const size: number[] = [0];
  for (const run of runs) {
    const top = root(run.id);
    if (number[top] === 0) {
      number[top] = boxes.length;
      boxes.push({c0: run.from, c1: run.to, r0: run.row, r1: run.row});
      first.push(run.row * cols + run.from);
      size.push(0);
    }
    const id = number[top];
    size[id] += run.to - run.from + 1;
    const b = boxes[id];
    b.c0 = Math.min(b.c0, run.from);
    b.c1 = Math.max(b.c1, run.to);
    b.r1 = run.row;
    label.fill(id, run.row * cols + run.from, run.row * cols + run.to + 1);
  }
  return {label, boxes, first, size};
}

/** How many empty cells of the walls a region holds, counted within its bounds. */
function emptyCellsIn(walls: CellGrid, region: CellGrid, bounds: Rect): number {
  const box = boxOf(walls, bounds, 0);
  let n = 0;
  for (let r = box.r0; r <= box.r1; r++) {
    for (let i = r * walls.cols + box.c0; i <= r * walls.cols + box.c1; i++) {
      if (region.cells[i] === 1 && walls.cells[i] === 0) {
        n++;
      }
    }
  }
  return n;
}

/** The cells a page rectangle covers, grown by `grow` page pixels, kept on the grid. */
function boxOf(grid: CellGrid, b: Rect, grow: number): Box {
  const {cols, rows, cell} = grid;
  return {
    c0: Math.max(0, Math.floor((b.left - grow) / cell)),
    c1: Math.min(cols - 1, Math.ceil((b.right + grow) / cell) - 1),
    r0: Math.max(0, Math.floor((b.top - grow) / cell)),
    r1: Math.min(rows - 1, Math.ceil((b.bottom + grow) / cell) - 1),
  };
}

const meets = (a: Box, b: Box) => a.c0 <= b.c1 && b.c0 <= a.c1 && a.r0 <= b.r1 && b.r0 <= a.r1;

const sameRect = (a: Rect, b: Rect) => a.left === b.left && a.top === b.top && a.right === b.right && a.bottom === b.bottom;

/** True when two regions on grids of one size hold the same cells within these bounds, which are the bounds of both. */
function sameCells(a: CellGrid, b: CellGrid, bounds: Rect): boolean {
  if (a === b) {
    return true;
  }
  const box = boxOf(a, bounds, 0);
  for (let r = box.r0; r <= box.r1; r++) {
    for (let i = r * a.cols + box.c0; i <= r * a.cols + box.c1; i++) {
      if (a.cells[i] !== b.cells[i]) {
        return false;
      }
    }
  }
  return true;
}

/**
 * A line as numbers, with the cells it covers: a box round it, and for a slanted line also the line itself with the
 * distance from it within which its cells lie (`paints`), since the box round a long slanted line holds much it never covers.
 */
type LineNear = {text: string; box: Box; a: Point; b: Point; paints: number};

/** The planned lines and the page lines taken away, each with the cells it covers. */
function linesOf(walls: CellGrid, ctx: PlanContext): LineNear[] {
  const near = (l: {a: Point; b: Point; widthPx: number}) => ({
    box: boxOf(walls, {left: Math.min(l.a.x, l.b.x), right: Math.max(l.a.x, l.b.x), top: Math.min(l.a.y, l.b.y), bottom: Math.max(l.a.y, l.b.y)}, l.widthPx + walls.cell),
    a: l.a,
    b: l.b,
    // The walls take a cell on every half cell along the line and the cells round it, as many as half the width or more
    // (`strokeGrowCells`); this reaches past every one of them, square to the line and at its ends.
    paints: (Math.max(3, Math.ceil(l.widthPx / 2 / walls.cell)) + 2) * walls.cell * Math.SQRT2,
  });
  return [
    ...plannedLines(ctx.changes).map(l => ({text: ['+', l.a.x, l.a.y, l.b.x, l.b.y, l.widthPx, l.units, l.penColor, l.white ? 1 : 0].join(' '), ...near(l)})),
    ...removedPageLines(ctx.changes).map(l => ({text: '- ' + l.ref, ...near(l)})),
  ];
}

/** The lines that come within reach of a panel, as text: the same text, the same lines. */
function nearText(walls: CellGrid, lines: LineNear[], bounds: Rect): string {
  const box = boxOf(walls, bounds, CARRY_REACH_PX);
  const reach = {left: bounds.left - CARRY_REACH_PX, top: bounds.top - CARRY_REACH_PX, right: bounds.right + CARRY_REACH_PX, bottom: bounds.bottom + CARRY_REACH_PX};
  return lines
    .filter(l => meets(l.box, box) && lineToRect(l.a, l.b, reach) <= l.paints)
    .map(l => l.text)
    .join(';');
}

/** The distance from a straight line from a to b to a rectangle: 0 when they meet. */
function lineToRect(a: Point, b: Point, r: Rect): number {
  const inside = (p: Point) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
  const corners: Point[] = [
    {x: r.left, y: r.top},
    {x: r.right, y: r.top},
    {x: r.right, y: r.bottom},
    {x: r.left, y: r.bottom},
  ];
  const cross = (p: Point, q: Point, s: Point) => (q.x - p.x) * (s.y - p.y) - (q.y - p.y) * (s.x - p.x);
  const crosses = (p: Point, q: Point, s: Point, t: Point) => cross(p, q, s) * cross(p, q, t) <= 0 && cross(s, t, p) * cross(s, t, q) <= 0;
  if (inside(a) || inside(b) || corners.some((c, i) => crosses(a, b, c, corners[(i + 1) % 4]))) {
    return 0;
  }
  const toLine = (p: Point) => {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const len = dx * dx + dy * dy;
    const t = len > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  };
  const toRect = (p: Point) => Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom));
  return Math.min(toRect(a), toRect(b), ...corners.map(toLine));
}

/** True when two contexts read the same page: the same walls under the planned lines, this plugin's lines and the template's ink. */
const samePage = (a: PlanContext, b: PlanContext) => a.walls === b.walls && a.page === b.page && (a.ink ?? null) === (b.ink ?? null);

/**
 * Which panels of the outlines before may be carried over to these walls: none when the page under the plan is another
 * one. Otherwise a panel may when no cell changed within reach of it and no space within reach of it changed, before or
 * after. A space changed when a changed cell lies in it or next to it. A space that reaches all four edges of the page is
 * no panel, before or after, so the panel finder answers it the same however its shape changed: it is left out.
 */
function carriable(prev: {outlines: Outlines; spaces: Spaces} | null, walls: CellGrid, ctx: PlanContext, spaces: Spaces): (bounds: Rect) => boolean {
  const old = prev?.outlines.walls;
  if (!prev || !old || !samePage(prev.outlines.ctx, ctx) || old.cols !== walls.cols || old.rows !== walls.rows || old.cell !== walls.cell) {
    return () => false;
  }
  const {cols, rows} = walls;
  const changed: Box[] = [];
  const changedSpaces = new Set<number>();
  const changedNow = new Set<number>();
  const a = old.cells;
  const b = walls.cells;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) {
      continue;
    }
    const r = Math.floor(i / cols);
    const c = i - r * cols;
    changed.push({c0: c, c1: c, r0: r, r1: r});
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
          changedSpaces.add(prev.spaces.label[rr * cols + cc]);
          changedNow.add(spaces.label[rr * cols + cc]);
        }
      }
    }
  }
  const edgeToEdge = (s: Box) => s.c0 === 0 && s.r0 === 0 && s.c1 === cols - 1 && s.r1 === rows - 1;
  const spaceBoxes = (s: Spaces, ids: Set<number>) => [...ids].filter(id => id !== 0 && !edgeToEdge(s.boxes[id])).map(id => s.boxes[id]);
  const near = [...changed, ...spaceBoxes(prev.spaces, changedSpaces), ...spaceBoxes(spaces, changedNow)];
  return bounds => {
    const box = boxOf(walls, bounds, CARRY_REACH_PX);
    return !near.some(n => meets(n, box));
  };
}

/**
 * Measures the outlines of a plan's walls: every space the panel finder answers as a panel at least MIN_PANEL_PX wide and
 * high, with its sides. Panels that nothing near changed since the outlines measured last are carried over. A new page
 * keeps no panel: a tap there selects the area inside the margins.
 */
export function measureOutlines(walls: CellGrid, ctx: PlanContext): Outlines {
  const out: Outlines = {walls, ctx, kept: new Map(), late: new Map()};
  const spaces = spacesOf(walls);
  const prev = last;
  last = {outlines: out, spaces};
  if (isNewPage(walls)) {
    return out;
  }
  const canCarry = carriable(prev, walls, ctx, spaces);
  const before = new Map<string, KeptPanel>([...(prev?.outlines.kept.values() ?? [])].map(k => [JSON.stringify(k.bounds), k]));
  const lines = linesOf(walls, ctx);
  const minCells = MIN_PANEL_PX / walls.cell;
  for (let id = 1; id < spaces.boxes.length; id++) {
    const b = spaces.boxes[id];
    if (b.c1 - b.c0 + 1 < minCells || b.r1 - b.r0 + 1 < minCells) {
      continue;
    }
    const i = spaces.first[id];
    const r = Math.floor(i / walls.cols);
    const at = {x: (i - r * walls.cols + 0.5) * walls.cell, y: (r + 0.5) * walls.cell};
    const found = findPanel(walls, at);
    if (found.kind !== 'panel' || out.kept.has(found.region) || !cellIn(found.region, at)) {
      continue;
    }
    const panel: SelectedPanel = {point: at, region: found.region, bounds: found.bounds, rects: found.rects, emptyPage: false};
    const near = nearText(walls, lines, found.bounds);
    const old = before.get(JSON.stringify(found.bounds));
    const carry = old && old.near === near && sameRect(old.bounds, found.bounds) && canCarry(found.bounds) && sameCells(old.region, found.region, found.bounds);
    // The sides are measured when a tap first asks for them (TASK-0085, twelfth round); a carried panel takes those of the
    // panel before, measured then on the walls before.
    const sides = carry
      ? carriedSides(old, carryCheck ? () => measureSides(walls, panel, ctx) : null, found.bounds)
      : () => {
          measured++;
          return measureSides(walls, panel, ctx);
        };
    out.kept.set(found.region, keptLater({found, region: found.region, bounds: found.bounds, near, oneSpace: emptyCellsIn(walls, found.region, found.bounds) === spaces.size[id]}, sides));
  }
  return out;
}

/**
 * The sides of a panel carried over from the outlines before: those of the panel there. `again`, given while the tests
 * check carried panels (`checkCarried`), measures them again on the new walls to compare. A function of its own, so the
 * carried panel keeps no hold on the new walls.
 */
function carriedSides(old: KeptPanel, again: (() => PanelSides) | null, bounds: Rect): () => PanelSides {
  return () => {
    const sides = old.sides;
    carried++;
    const d = again && carryCheck?.(sides, again());
    if (d) {
      throw new Error('A carried panel at ' + JSON.stringify(bounds) + ' has other sides than measured again: ' + d);
    }
    return sides;
  };
}


/**
 * The sides measured for the kept panels of the outlines made last from kept panels, by the panel's bounds and the lines
 * of this plugin near it, on one page. A panel of one rectangle with the same bounds and the same lines near it has the
 * same cells near it, so the same sides; a panel of other shape keeps its sides only while it is the same kept panel.
 */
let lastFromState: {base: CutState['base']; ctx: PlanContext; sides: Map<string, {p: KeptRect; kept: KeptPanel}>} | null = null;

/**
 * The outlines of a plan whose last step was worked out on outlines (TASK-0081): its kept panels, with no walls built and
 * no panel filled. Each panel's sides are measured as `measureSides` measures them, on the walls answered one cell at a
 * time (`wallsOf`), and the panel across a side is looked up among the kept panels (`stateFinder`). A panel whose sides
 * were measured before, with the same lines of this plugin within `CARRY_REACH_PX` of it, keeps them: only those lines
 * change the cells near it. A panel whose sides the kept panels cannot tell is left out, and a tap there goes to the cells.
 * `walls` are the plan's walls, built only when a question goes to the cells.
 */
export function outlinesFromState(state: CutState, ctx: PlanContext, wallsLater: () => CellGrid, factsFromCut = false): Outlines {
  let walls: CellGrid | null = null;
  const out = {ctx, kept: new Map(), late: new Map(), state} as unknown as Outlines;
  Object.defineProperty(out, 'walls', {
    enumerable: true,
    get: () => {
      if (!walls) {
        wallsBuilt++;
        walls = wallsLater();
      }
      return walls;
    },
  });
  const grid = wallsOf(state);
  const {fixed} = state.base;
  const finder = stateFinder(state);
  const lines = linesOf(grid, ctx);
  const prev = lastFromState && lastFromState.base === state.base && samePage(lastFromState.ctx, ctx) ? lastFromState.sides : new Map<string, {p: KeptRect; kept: KeptPanel}>();
  const now = new Map<string, {p: KeptRect; kept: KeptPanel}>();
  lastFromState = {base: state.base, ctx, sides: now};
  // The finder the walls have now, before these outlines give theirs below: a panel measured later looks up with it.
  const finderNow = panelFinderOf(grid);
  for (const p of state.panels) {
    const region = regionOf(fixed, p);
    const first = p.rect ? (p.rect.r0 + Math.floor((p.rect.r1 - p.rect.r0) / 2)) * fixed.cols + p.rect.c0 + Math.floor((p.rect.c1 - p.rect.c0) / 2) : region.cells.indexOf(1);
    const at = {x: ((first % fixed.cols) + 0.5) * fixed.cell, y: (Math.floor(first / fixed.cols) + 0.5) * fixed.cell};
    const panel: SelectedPanel = {point: at, region, bounds: p.bounds, rects: p.rect ? [p.bounds] : p.rects, emptyPage: false};
    const near = nearText(grid, lines, p.bounds);
    const key = JSON.stringify(p.bounds) + (p.rect ? ' rect ' : ' region ') + near;
    const before = prev.get(key);
    // A panel read again because what lies across a side changed is measured once more, though its cells are the same.
    const carry = before && (before.p === p || (p.rect && !p.acrossChanged)) ? before.kept : null;
    const cutMeasured = factsFromCut && !!p.region && factsHoldOn(state, p);
    // The sides are measured when a tap first asks for them (TASK-0085, twelfth round), as they would have been here.
    const fresh = (): PanelSides =>
      withPanelFinder(grid, finderNow, () => {
        const k = p.known;
        if (cutMeasured && k && 'quad' in k) {
          // The cut measured this piece with a slanted side on these walls already: its sides come from those facts, so it
          // is not measured twice in one press (TASK-0085, sixth round).
          fromCut++;
          measured++;
          return withStateWalls(state, ctx, () => measuredQuadSides(grid, panel, k.quad));
        }
        // What it reads is kept with the panel, so a later cut beside it need not measure it again (TASK-0085).
        measured++;
        return readsKeptFor(state, p, () => withStateWalls(state, ctx, () => measureSides(grid, panel, ctx, finder)));
      });
    const measure = (): PanelSides => {
      let sides: PanelSides | null = null;
      if (carry) {
        try {
          sides = carry.sides;
          carried++;
        } catch (e) {
          // The panel before was no kept panel, as its sides could not be told: these are measured.
          if (!(e instanceof OnCells)) {
            throw e;
          }
        }
      }
      sides ??= fresh();
      const d = carryCheck?.(sides, measureSides(out.walls, panel, ctx));
      if (d) {
        throw new Error('A kept panel at ' + JSON.stringify(p.bounds) + ' has other sides than measured on the walls: ' + d);
      }
      return sides;
    };
    const found = {kind: 'panel' as const, region, bounds: p.bounds, rects: panel.rects};
    const kept = keptLater({found, region, bounds: p.bounds, near, oneSpace: !!p.rect || p.space !== undefined}, measure);
    now.set(key, {p, kept});
    out.kept.set(region, kept);
  }
  // From now on a panel on these walls that the kept panels cannot tell is looked up on the plan's walls.
  findPanelsBy(grid, keptFinder(out));
  return out;
}

/** The kept panel of outlines made from kept panels that a panel found on the cells is: the same rectangle, or the same region. */
function keptInState(o: Outlines, state: CutState, panel: SelectedPanel): KeptPanel | null {
  const known = o.kept.get(panel.region);
  if (known) {
    return known;
  }
  // A panel the finder found on the walls has its own region object; it is the kept rectangle when it is one rectangle equal to it.
  const c = cellOf(state.base.fixed, panel.point);
  const there = c ? panelAtCell(state, c.row * state.base.fixed.cols + c.col) : 'unknown';
  if (typeof there === 'string' || !there.rect || !sameRect(there.bounds, panel.bounds) || panel.rects.length !== 1 || !sameRect(panel.rects[0], panel.bounds)) {
    return null;
  }
  return o.kept.get(regionOf(state.base.fixed, there)) ?? null;
}

/** True when the panel's cells hold its point, answered from the kept panel when the panel came from one. */
const holdsItsPoint = (state: CutState | undefined, panel: SelectedPanel) => (state && panelHolds(state, panel, panel.point)) ?? cellIn(panel.region, panel.point);

/**
 * The sides of a panel as the border under a tap reads them: kept, or measured on the cells and counted when the outlines
 * do not hold the panel or it was found from a point outside its own cells.
 */
export function keptSides(o: Outlines): SidesOf {
  return panel => {
    const inside = holdsItsPoint(o.state, panel);
    const kept = inside ? (o.state ? keptInState(o, o.state, panel) : o.kept.get(panel.region)) : undefined;
    const sides = kept ? sidesOfKept(o, kept) : null;
    if (sides) {
      return sides;
    }
    onCells++;
    why[inside ? 'notKept' : 'outside']++;
    const known = inside ? o.late.get(panel.region) : undefined;
    if (known) {
      return known;
    }
    const measuredNow = measureSides(o.walls, panel, o.ctx);
    if (inside) {
      o.late.set(panel.region, measuredNow);
    }
    return measuredNow;
  };
}

/**
 * The panel under a tap as the panel finder would give it: the kept panel whose cells hold the tap. On a wall cell the
 * finder starts from the nearest empty cell (`nearestEmptyCell`, a look at the cells round the tap with no fill), and the
 * kept panel that holds that cell is the answer when its empty cells are one space. Any other tap is asked of the finder
 * on the cells: a gap or a space too small to keep is no kept panel. It is counted when the cells find a panel there. A
 * tap in the margin finds none on the cells either, and is not counted.
 */
export function keptFinder(o: Outlines): PanelFinder {
  if (o.state) {
    const fromState = stateFinder(o.state);
    return p => {
      try {
        const found = fromState(p);
        // The kept panel's own answer, so a question about it later finds it kept.
        return (found.kind === 'panel' && o.kept.get(found.region)?.found) || found;
      } catch (e) {
        if (!(e instanceof OnCells)) {
          throw e;
        }
        const found = findPanel(o.walls, p);
        if (found.kind === 'panel') {
          onCells++;
          why.stateSpace++;
        }
        return found;
      }
    };
  }
  const keptAt = (p: Point) => {
    for (const k of o.kept.values()) {
      if (cellIn(k.region, p)) {
        return k;
      }
    }
    return null;
  };
  return p => {
    const k = keptAt(p);
    if (k) {
      return k.found;
    }
    const at = cellOf(o.walls, p);
    // A wall cell that the finder has met before inside a panel's cells is answered by the finder at once, as it would be.
    if (at && o.walls.cells[at.row * o.walls.cols + at.col] !== 0 && !panelKnown(o.walls, p)) {
      const open = nearestEmptyCell(o.walls, at);
      const near = open && keptAt({x: (open.col + 0.5) * o.walls.cell, y: (open.row + 0.5) * o.walls.cell});
      if (near?.oneSpace) {
        return near.found;
      }
    }
    const found = findPanel(o.walls, p);
    if (found.kind === 'panel') {
      onCells++;
      why[o.kept.has(found.region) ? 'wallCell' : 'notKept']++;    }
    return found;
  };
}
