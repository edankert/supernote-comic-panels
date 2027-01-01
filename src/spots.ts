/**
 * A spot (TASK-0108): the empty place between panels, such as where a panel's border was taken off. It is found from what
 * is on the page, with nothing stored, and counts as a panel without a border. This file holds the whole rule of its
 * shape. It is the largest level and upright rectangle round the tap, inside the margins, that keeps one gap (the Gaps
 * value of the moment) from the border of every closed panel and does not cross a free straight line. A side beside a
 * border that is slanted refuses the spot. A straight border that is no closed panel's bounds it with no gap, whoever drew
 * it, so a panel with one to three sides off is found again (TASK-0109); one that shares a side with a closed panel, with
 * no gap, is found up to that side (`toSharedSides`).
 * Nothing here calls the device.
 */
import {BORDER_MAX_CELLS, MIN_PANEL_PX, SIDES, isNewPage, measureSides, ownLinesNow, panelFrame, slantedLinesNow, type PanelSides, type PlanContext, type SelectedPanel} from './edits';
import type {Point, Rect, Size} from './geometry';
import type {Gaps, Margins} from './layouts';
import {findPanel} from './openSpaces';
import {cellIn, cellOf, type CellGrid} from './pixels';
import {spacesOf, type KeptPanel} from './shapes';

type Side = 'top' | 'right' | 'bottom' | 'left';

/** What a spot keeps away from: `box` runs along the middle of a border or of a line. `gap` is false for a free line. */
type Obstacle = {box: Rect; gap: boolean; slanted: Partial<Record<Side, boolean>>; panel?: CellGrid; inner?: Rect; bar?: 'level' | 'upright'; drawn?: 'level' | 'upright'};

/** More rectangles than this make a panel's edge a staircase, so it counts as slanted all round. */
const STAIRS = 12;
const ALL: Record<Side, boolean> = {top: true, right: true, bottom: true, left: true};
/** Edges this close, in page pixels, are the same edge: a border's middle is measured to about a pixel. */
const EDGE_PX = 1;

function panelObstacles(walls: CellGrid, ctx: PlanContext, k: KeptPanel): Obstacle[] {
  const {bounds, rects} = k.found;
  // A rectangle of cells: no spot lies less than a gap from it, whatever its sides measure (`besidePanel` in requests.ts).
  return shapedObstacles(walls, ctx, k).map(o => (rects.length === 1 ? {...o, inner: bounds} : o));
}

function shapedObstacles(walls: CellGrid, ctx: PlanContext, k: KeptPanel): Obstacle[] {
  const {region, bounds, rects} = k.found;
  let sides: PanelSides | null = null;
  try {
    sides = k.sides;
  } catch {
    sides = null;
  }
  if (sides?.kind === 'rect') {
    return [{box: sides.frame.rect, gap: true, slanted: {}, panel: region}];
  }
  // Any other shape: its inner cells, grown by half the width of the border on each side.
  const panel: SelectedPanel = {point: {x: bounds.left, y: bounds.top}, region, bounds, rects, emptyPage: false};
  const frame = panelFrame(walls, panel, ctx.ink ?? null, ctx.page?.userLines);
  const grown = (r: Rect): Rect => ({
    left: r.left - frame.sides.left.thickness / 2,
    top: r.top - frame.sides.top.thickness / 2,
    right: r.right + frame.sides.right.thickness / 2,
    bottom: r.bottom + frame.sides.bottom.thickness / 2,
  });
  if (sides?.kind === 'quad') {
    const {quad} = sides;
    return [{box: grown(bounds), gap: true, slanted: {top: quad.sides.top.slanted, right: quad.sides.right.slanted, bottom: quad.sides.bottom.slanted, left: quad.sides.left.slanted}, panel: region}];
  }
  return sides && rects.length <= STAIRS ? rects.map(r => ({box: grown(r), gap: true, slanted: {}, panel: region})) : [{box: grown(bounds), gap: true, slanted: ALL, panel: region}];
}

/** True when the walls hold the line along most of its length: a line under a white mark does not show. */
function shows(walls: CellGrid, a: Point, b: Point): boolean {
  let on = 0;
  for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const c = cellOf(walls, {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t});
    on += c && walls.cells[c.row * walls.cols + c.col] ? 1 : 0;
  }
  return on >= 4;
}

/** This plugin's lines and the user's straight lines. A panel's own border is one too, and lies inside what the panel keeps away. */
function lineObstacles(walls: CellGrid, ctx: PlanContext): Obstacle[] {
  const lines = [...ownLinesNow(ctx.changes, ctx.page).filter(l => !l.white), ...slantedLinesNow(ctx.changes, ctx.page)].map(l => ({...l, user: false}));
  return [...lines, ...(ctx.page?.userLines ?? []).map(l => ({...l, user: true}))]
    .filter(l => shows(walls, l.a, l.b))
    .map(({a, b, user}) => {
      const slant = Math.abs(a.x - b.x) > 2 && Math.abs(a.y - b.y) > 2;
      return {
        box: {left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), right: Math.max(a.x, b.x), bottom: Math.max(a.y, b.y)},
        gap: false,
        slanted: slant ? ALL : {},
        ...(user && !slant ? {drawn: Math.abs(a.x - b.x) > 2 ? ('level' as const) : ('upright' as const)} : {}),
      };
    });
}

/**
 * A straight run of wall cells at least this long is a border that bounds a spot, whoever drew it (TASK-0109): a panel
 * with a side taken off keeps the template's or the user's other borders, which no line tells of. Longer than any border is
 * wide, and than most straight bits of a drawing.
 */
const BAR_CELLS = 20;
/** A line this close to a bar, in page pixels, is the same border, and says where it lies better. */
const SAME_PX = 6;
/** Borders beside a side with a border that end this many cells short of it do not meet it. */
const SHORT_CELLS = 3;
/** A line that reaches this close to the middle of a panel's side, from outside, ends on it or runs through it: no gap there. */
const ON_SIDE_PX = 8;

/**
 * The long straight runs of wall cells, level ones or upright ones: runs side by side are one bar when together no wider
 * than a border (BORDER_MAX_CELLS), and a wider group is a filled area, which is none. A run that long crosses one of the
 * places sampled every BAR_CELLS along it, so only those are read and the runs found there.
 */
function bars(walls: CellGrid, upright: boolean): Obstacle[] {
  const {cols, rows, cells, cell} = walls;
  const [lanes, length] = upright ? [cols, rows] : [rows, cols];
  const [step, laneStep] = upright ? [cols, 1] : [1, cols];
  const runs: {lane: number; a: number; b: number}[] = [];
  const read = new Int32Array(lanes);
  for (let k = Math.floor(BAR_CELLS / 2); k < length; k += BAR_CELLS) {
    for (let lane = 0; lane < lanes; lane++) {
      const i = lane * laneStep + k * step;
      if (!cells[i] || k < read[lane]) {
        continue;
      }
      let a = k;
      while (a > 0 && cells[i - (k - a + 1) * step]) {
        a--;
      }
      let b = k + 1;
      while (b < length && cells[i + (b - k) * step]) {
        b++;
      }
      read[lane] = b;
      if (b - a >= BAR_CELLS) {
        runs.push({lane, a, b});
      }
    }
  }
  type Group = {lane: number; last: number; from: number; to: number; a: number; b: number};
  const out: Group[] = [];
  let open: Group[] = [];
  for (const {lane, a, b} of runs.sort((p, q) => p.lane - q.lane || p.a - q.a)) {
    const beside = open.find(g => (g.last === lane - 1 || g.last === lane) && g.a < b && a < g.b && g.last !== lane);
    if (beside) {
      Object.assign(beside, {last: lane, from: Math.min(beside.from, a), to: Math.max(beside.to, b), a, b});
    } else {
      const group = {lane, last: lane, from: a, to: b, a, b};
      out.push(group);
      open.push(group);
    }
    if (open.length > 64) {
      open = open.filter(g => g.last >= lane - 1);
    }
  }
  return out
    .filter(g => g.last - g.lane < BORDER_MAX_CELLS)
    .map(g => {
      const at = ((g.lane + g.last + 1) / 2) * cell;
      const [from, to] = [g.from * cell, g.to * cell];
      return {box: upright ? {left: at, right: at, top: from, bottom: to} : {left: from, right: to, top: at, bottom: at}, gap: false, slanted: {}, bar: upright ? 'upright' : 'level'};
    });
}

/**
 * A straight stretch this share of the page's width long can be a side wherever it lies: drawings seen in panels have
 * shorter straight parts, and a user's own panel need not stand at the margins.
 */
const LONG_SHARE = 1 / 4;

/** Whether a straight stretch, a bar or a line of the user's, can be a panel's side: long, or where a side lies. */
const maySide = (o: Obstacle, panels: Obstacle[], area: Rect, gaps: Gaps, long: number): boolean =>
  Math.max(o.box.right - o.box.left, o.box.bottom - o.box.top) >= long || whereASideLies(o, panels, area, gaps);

/**
 * Whether a bar lies where a panel's side can lie: on a margin, in line with a border of a closed panel, or one gap beside
 * it. A straight stretch of a drawing inside a panel lies at none of these, so it is no side unless it is long
 * (`maySide`, TASK-0109).
 */
function whereASideLies(bar: Obstacle, panels: Obstacle[], area: Rect, gaps: Gaps): boolean {
  const upright = bar.bar === 'upright';
  const at = upright ? bar.box.left : bar.box.top;
  const [lo, hi, gap] = upright ? (['left', 'right', gaps.sideBySide] as const) : (['top', 'bottom', gaps.stacked] as const);
  return [area[lo], area[hi], ...panels.flatMap(({box}) => [box[lo], box[hi], box[lo] - gap, box[hi] + gap])].some(v => Math.abs(v - at) <= SAME_PX);
}

const straightKnown = new WeakMap<CellGrid, boolean>();
/** Whether the walls hold any long straight run, level or upright, which a panel's side is. */
export function hasStraightBorders(walls: CellGrid): boolean {
  let known = straightKnown.get(walls);
  if (known === undefined) {
    known = bars(walls, false).length > 0 || bars(walls, true).length > 0;
    straightKnown.set(walls, known);
  }
  return known;
}

/** The bars no line lies along already. */
function barObstacles(walls: CellGrid, lines: Obstacle[]): Obstacle[] {
  return [false, true].flatMap(upright =>
    bars(walls, upright).filter(({box: b}) => {
      const [across, from, to] = upright ? [b.left, b.top, b.bottom] : [b.top, b.left, b.right];
      return !lines.some(({box: l}) => {
        const [lo, hi, a, z] = upright ? [l.left, l.right, l.top, l.bottom] : [l.top, l.bottom, l.left, l.right];
        return hi - lo <= SAME_PX && Math.abs(lo - across) <= SAME_PX && a <= from + 4 * SAME_PX && z >= to - 4 * SAME_PX;
      });
    }),
  );
}

/**
 * The rectangle with a side moved up to the closed panel beside it, when that side is shared with it and no gap lies
 * between them (TASK-0109): the spot rule stopped one gap short of that panel, while a border of the rectangle's own, at
 * one of the two other sides, runs on up to the panel's side and ends there. Only such a panel with sides off has one.
 */
function toSharedSides(r: Rect, panels: Obstacle[], lines: Obstacle[], gaps: Gaps): Rect {
  const out = {...r};
  for (const side of SIDES) {
    const upright = side === 'left' || side === 'right';
    const gap = upright ? gaps.sideBySide : gaps.stacked;
    const far = side === 'left' || side === 'top' ? -1 : 1;
    const [a, z] = upright ? [r.top, r.bottom] : [r.left, r.right];
    for (const {box} of panels) {
      const edge = box[OPPOSITE[side]];
      const [from, to] = upright ? [box.top, box.bottom] : [box.left, box.right];
      if (Math.abs(r[side] + far * gap - edge) > 1 || Math.min(z, to) - Math.max(a, from) < MIN_PANEL_PX) {
        continue;
      }
      const reaches = lines.some(({box: l}) => {
        const [lo, hi, start, end] = upright ? [l.top, l.bottom, l.left, l.right] : [l.left, l.right, l.top, l.bottom];
        const own = hi - lo <= SAME_PX && (Math.abs(lo - a) <= SAME_PX || Math.abs(lo - z) <= SAME_PX);
        return own && Math.abs((far < 0 ? start : end) - edge) <= ON_SIDE_PX && (far < 0 ? end : -start) >= (far < 0 ? r[side] : -r[side]) + MIN_PANEL_PX;
      });
      if (reaches) {
        out[side] = edge;
      }
    }
  }
  return out;
}

/** What one closed panel keeps a spot away from, with the cells it was told from. */
type OfPanel = {region: CellGrid; bounds: Rect; obstacles: Obstacle[]; lines: string};

/** The planned and drawn lines near a panel: its sides are measured from them as well as from the cells. */
function linesNear(walls: CellGrid, ctx: PlanContext, r: Rect): string {
  const far = BORDER_MAX_CELLS * walls.cell;
  const near = ({a, b}: {a: Point; b: Point}) =>
    Math.max(a.x, b.x) >= r.left - far && Math.min(a.x, b.x) <= r.right + far && Math.max(a.y, b.y) >= r.top - far && Math.min(a.y, b.y) <= r.bottom + far;
  return JSON.stringify([...ownLinesNow(ctx.changes, ctx.page), ...slantedLinesNow(ctx.changes, ctx.page)].filter(near));
}

/** For each page's own walls, the closed panels of the walls read last, so the next ones measure only what changed. */
const lastPanels = new WeakMap<CellGrid, {walls: CellGrid; panels: OfPanel[]}>();

let carryCheck: ((carried: unknown, fresh: unknown) => string | null) | null = null;
/** For the tests: every panel carried over is measured again and compared. */
export function checkSpotPanels(check: typeof carryCheck): void {
  carryCheck = check;
}

let measuredPanels = 0;
/** How many panels were measured on the walls for a spot, for the tests of the work of a press. */
export const spotMeasures = (): number => measuredPanels;

/** The panels of the walls read last whose cells and borders these walls hold unchanged. */
function untouched(walls: CellGrid, ctx: PlanContext): OfPanel[] {
  const before = lastPanels.get(ctx.walls);
  if (!before || before.walls.cols !== walls.cols || before.walls.cells.length !== walls.cells.length) {
    return [];
  }
  const changed: Point[] = [];
  const a = before.walls.cells;
  const b = walls.cells;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      changed.push({x: i % walls.cols, y: Math.floor(i / walls.cols)});
    }
  }
  const {cell} = walls;
  const empty = (x: number, y: number) => !a[y * walls.cols + x] && !b[y * walls.cols + x];
  return before.panels.filter(({bounds: r, lines}) => {
    if (linesNear(walls, ctx, r) !== lines) {
      return false;
    }
    const [c0, c1, r0, r1] = [Math.floor(r.left / cell), Math.ceil(r.right / cell) - 1, Math.floor(r.top / cell), Math.ceil(r.bottom / cell) - 1];
    // A cell that differs counts when it can be part of a border of this panel: no empty cell lies between it and the
    // panel's box, as far as a border is wide.
    return !changed.some(p => {
      const from = {x: Math.min(c1, Math.max(c0, p.x)), y: Math.min(r1, Math.max(r0, p.y))};
      const [dx, dy] = [p.x - from.x, p.y - from.y];
      const far = Math.max(Math.abs(dx), Math.abs(dy));
      if (far > BORDER_MAX_CELLS) {
        return false;
      }
      for (let k = 2; k < far; k++) {
        if (empty(Math.round(from.x + (dx * k) / far), Math.round(from.y + (dy * k) / far))) {
          return false;
        }
      }
      return true;
    });
  });
}

function ofPanel(walls: CellGrid, ctx: PlanContext, k: KeptPanel): OfPanel {
  return {region: k.found.region, bounds: k.found.bounds, obstacles: panelObstacles(walls, ctx, k), lines: linesNear(walls, ctx, k.found.bounds)};
}

/**
 * The closed panels of these walls, as `measureOutlines` finds them, but with the panels that nothing near changed taken
 * from the walls read last (TASK-0109): after a side button only the panels beside the change are filled and measured.
 */
function panelsOnWalls(walls: CellGrid, ctx: PlanContext): OfPanel[] {
  if (isNewPage(walls)) {
    return [];
  }
  const out = untouched(walls, ctx);
  if (carryCheck) {
    for (const p of out) {
      const d = carryCheck(p.obstacles.map(withoutCells), measured(walls, ctx, deepCell(walls, p.region))?.obstacles.map(withoutCells));
      if (d) {
        throw new Error('A spot took over a panel at ' + JSON.stringify(p.bounds) + ' that measures otherwise: ' + d);
      }
    }
  }
  const spaces = spacesOf(walls);
  const minCells = MIN_PANEL_PX / walls.cell;
  for (let id = 1; id < spaces.boxes.length; id++) {
    const b = spaces.boxes[id];
    const i = spaces.first[id];
    if (b.c1 - b.c0 + 1 < minCells || b.r1 - b.r0 + 1 < minCells || out.some(p => p.region.cells[i])) {
      continue;
    }
    const found = measured(walls, ctx, {x: ((i % walls.cols) + 0.5) * walls.cell, y: (Math.floor(i / walls.cols) + 0.5) * walls.cell});
    if (found && !out.some(p => p.region === found.region)) {
      out.push(found);
    }
  }
  return out;
}

const withoutCells = ({panel: _panel, ...o}: Obstacle) => o;

/** The point in the middle of a region's first cell. */
function deepCell(walls: CellGrid, region: CellGrid): Point {
  const i = region.cells.indexOf(1);
  return {x: ((i % walls.cols) + 0.5) * walls.cell, y: (Math.floor(i / walls.cols) + 0.5) * walls.cell};
}

/** The panel at the middle of a cell, measured on the walls, or null when there is none. */
function measured(walls: CellGrid, ctx: PlanContext, at: Point): OfPanel | null {
  const found = findPanel(walls, at);
  if (found.kind !== 'panel' || !cellIn(found.region, at)) {
    return null;
  }
  measuredPanels++;
  const panel: SelectedPanel = {point: at, region: found.region, bounds: found.bounds, rects: found.rects, emptyPage: false};
  return ofPanel(walls, ctx, {found, region: found.region, bounds: found.bounds, near: '', oneSpace: false, get sides() {
    return measureSides(walls, panel, ctx);
  }});
}

/** Kept for each set of walls: every tap and render after the first reads them. */
const known = new WeakMap<CellGrid, Obstacle[]>();

/** The panels of the plan as it keeps them, or null when they do not tell every panel: they are then measured on the walls. */
export type SpotPanels = () => KeptPanel[] | null;

function obstaclesOf(walls: CellGrid, ctx: PlanContext, kept?: SpotPanels): Obstacle[] {
  let out = known.get(walls);
  if (!out) {
    const lines = lineObstacles(walls, ctx);
    const free = [...lines, ...barObstacles(walls, lines)];
    const panels = kept?.()?.map(k => ofPanel(walls, ctx, k)) ?? panelsOnWalls(walls, ctx);
    lastPanels.set(ctx.walls, {walls, panels});
    out = [...panels.flatMap(p => p.obstacles), ...free];
    known.set(walls, out);
  }
  return out;
}

/**
 * The spot at a page point: its rectangle, which runs along the middle of the border it can be given. 'slanted' when a
 * slanted border or line bounds it, null when there is none: outside the margins, too near a border, or too narrow or low
 * for a panel (MIN_PANEL_PX). `walls` are the walls with the plan's changes, `ctx` the page and those changes.
 */
export function spotRect(walls: CellGrid, ctx: PlanContext, page: Size, margin: Margins, gaps: Gaps, p: Point, kept?: SpotPanels): Rect | 'slanted' | null {
  const area = {left: margin.left, top: margin.top, right: page.width - margin.right, bottom: page.height - margin.bottom};
  if (p.x <= area.left || p.x >= area.right || p.y <= area.top || p.y >= area.bottom) {
    return null;
  }
  const all = obstaclesOf(walls, ctx, kept);
  const panels = all.filter(o => o.gap);
  const long = page.width * LONG_SHARE;
  const found = all.filter(o => !o.bar || maySide(o, panels, area, gaps, long));
  // What is left of a panel is looked for first without the user's straight lines that are no side of it, so that a
  // drawing inside it does not shrink it. An empty place, with no border left, keeps away from every line.
  const sidesOnly = found.filter(o => !o.drawn || maySide({...o, bar: o.drawn}, panels, area, gaps, long));
  if (sidesOnly.length < found.length) {
    const r = largest(walls, ctx, sidesOnly, panels, area, gaps, long, p);
    if (r && r !== 'slanted' && Object.values(spotSidesShown(walls, r)).some(Boolean) && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) {
      return r;
    }
  }
  return largest(walls, ctx, found, panels, area, gaps, long, p);
}

/**
 * The largest rectangle in the area, round the point, that no box reaches into by more than EDGE_PX, its left and right
 * sides on a side of a box or of the area. At least MIN_PANEL_PX wide and high, null when there is none. Of two as large,
 * the one further left, then the narrower. Exported for `__tests__/largestFree.test.ts`.
 */
export function largestFree(boxes: Rect[], area: Rect, p: Point): Rect | null {
  const xs = [...new Set([area.left, area.right, ...boxes.flatMap(b => [b.left, b.right])])].filter(x => x >= area.left && x <= area.right).sort((a, b) => a - b);
  const byLeft = [...boxes].sort((a, b) => a.left - b.left);
  let best: Rect | null = null;
  let size = 0;
  for (const left of xs) {
    if (!(left < p.x)) {
      break;
    }
    // The boxes that reach past this left side, in the order a growing rectangle meets them: each is read once for it.
    const near = byLeft.filter(b => b.right > left + EDGE_PX);
    let {top, bottom} = area;
    let k = 0;
    for (const right of xs) {
      if (!(right > p.x && right - left >= MIN_PANEL_PX)) {
        continue;
      }
      for (; k < near.length && !(near[k].left >= right - EDGE_PX); k++) {
        const box = near[k];
        if (box.bottom <= p.y) {
          top = Math.max(top, box.bottom);
        } else if (box.top >= p.y) {
          bottom = Math.min(bottom, box.top);
        } else {
          top = bottom = p.y;
        }
      }
      // A wider rectangle only meets more of them, so none from here on is high enough.
      if (!(bottom - top >= MIN_PANEL_PX)) {
        break;
      }
      if ((right - left) * (bottom - top) > size) {
        best = {left, top, right, bottom};
        size = (right - left) * (bottom - top);
      }
    }
  }
  return best;
}

/** The largest rectangle round the point that keeps away from these obstacles (`spotRect`). */
function largest(walls: CellGrid, ctx: PlanContext, found: Obstacle[], panels: Obstacle[], area: Rect, gaps: Gaps, long: number, p: Point): Rect | 'slanted' | null {
  if (found.some(({inner: b}) => b && p.x > b.left - gaps.sideBySide && p.x < b.right + gaps.sideBySide && p.y > b.top - gaps.stacked && p.y < b.bottom + gaps.stacked)) {
    return null;
  }
  const obstacles = found.map(o => {
    const [x, y] = o.gap ? [gaps.sideBySide, gaps.stacked] : [0, 0];
    return {...o, box: {left: o.box.left - x, top: o.box.top - y, right: o.box.right + x, bottom: o.box.bottom + y}};
  });
  const best = largestFree(obstacles.map(o => o.box), area, p);
  if (!best) {
    // Between a slanted border and the box round its panel no rectangle is found: that place is refused too.
    const cell = cellOf(walls, p);
    const beside = obstacles.some(({box, slanted, panel}) => Object.values(slanted).some(Boolean) && p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom && !(cell && panel?.cells[cell.row * walls.cols + cell.col]));
    return beside ? 'slanted' : null;
  }
  const r = best;
  const near = (a: number, b: number) => Math.abs(a - b) <= EDGE_PX;
  const slanted = obstacles.some(({box, slanted: s}) => {
    const across = box.left < r.right && box.right > r.left;
    const along = box.top < r.bottom && box.bottom > r.top;
    return (!!s.left && along && near(box.left, r.right)) || (!!s.right && along && near(box.right, r.left)) || (!!s.top && across && near(box.top, r.bottom)) || (!!s.bottom && across && near(box.bottom, r.top));
  });
  return slanted ? 'slanted' : toSideEnds(walls, ctx, toSharedSides(r, panels, found.filter(o => !o.gap), gaps), panels, area, gaps, long);
}

const OPPOSITE: Record<Side, Side> = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'};
const ACROSS: Record<Side, [Side, Side]> = {top: ['left', 'right'], bottom: ['left', 'right'], left: ['top', 'bottom'], right: ['top', 'bottom']};

/** Whether a cell within 2 page pixels of the point, across a border that runs level or upright, is a wall. */
function wallAcross(walls: CellGrid, x: number, y: number, level: boolean): boolean {
  return [-2, 2].some(d => {
    const c = cellOf(walls, level ? {x, y: y + d} : {x: x + d, y});
    return !!c && !!walls.cells[c.row * walls.cols + c.col];
  });
}

/** Which sides of a spot's rectangle have a border: the walls hold it along most of the side, the corners left out. */
export function spotSidesShown(walls: CellGrid, r: Rect): Record<Side, boolean> {
  const has = (side: Side) => {
    const level = side === 'top' || side === 'bottom';
    let on = 0;
    for (const t of [0.15, 0.32, 0.5, 0.68, 0.85]) {
      const v = level ? r.left + (r.right - r.left) * t : r.top + (r.bottom - r.top) * t;
      on += wallAcross(walls, level ? v : r[side], level ? r[side] : v, level) ? 1 : 0;
    }
    return on >= 4;
  };
  return {top: has('top'), right: has('right'), bottom: has('bottom'), left: has('left')};
}

/**
 * The spot with each open side brought in to where the borders beside it end, when they end short of it: a side put back
 * there then meets them. Such a panel lay inside the margins before its side was taken off.
 */
function toSideEnds(walls: CellGrid, ctx: PlanContext, r: Rect, panels: Obstacle[], area: Rect, gaps: Gaps, long: number): Rect {
  const has = spotSidesShown(walls, r);
  /** A border along a side that starts at the side across from `to`, though it may end short of the rectangle. */
  const starts = (beside: Side, to: Side) => {
    const upright = beside === 'left' || beside === 'right';
    const v = r[OPPOSITE[to]] + (to === 'top' || to === 'left' ? -1 : 1) * MIN_PANEL_PX;
    return wallAcross(walls, upright ? r[beside] : v, upright ? v : r[beside], !upright);
  };
  const own = ownLinesNow(ctx.changes, ctx.page).filter(l => !l.white);
  const lines = [...own, ...(ctx.page?.userLines ?? [])];
  /** Whether what bounds the spot at this side can be a panel's side, so that its end says where the panel ended. */
  const isSide = (side: Side) => {
    const upright = side === 'left' || side === 'right';
    const at = r[side];
    const mine = own.some(({a, b}) => Math.abs((upright ? a.x : a.y) - at) <= SAME_PX && Math.abs((upright ? b.x : b.y) - at) <= SAME_PX);
    const stretch = (ctx.page?.userLines ?? []).some(({a, b}) => {
      const [p, q, v, w] = upright ? [a.x, b.x, a.y, b.y] : [a.y, b.y, a.x, b.x];
      return Math.abs(p - at) <= SAME_PX && Math.abs(q - at) <= SAME_PX && Math.abs(w - v) >= long;
    });
    return mine || stretch || whereASideLies({box: {left: at, right: at, top: at, bottom: at}, gap: false, slanted: {}, bar: upright ? 'upright' : 'level'}, panels, area, gaps);
  };
  const out = {...r};
  for (const side of SIDES) {
    const dir = side === 'top' || side === 'left' ? -1 : 1;
    const ends = ACROSS[side].filter(a => isSide(a) && starts(a, side)).map(a => endOfSide(walls, lines, r, a, side, dir));
    if (ends.length > 0) {
      // A side with a border is brought in only when every border beside it ends short of it: that border is then the one
      // of the panel a gap further on, which has a side off too.
      const inward = dir < 0 ? Math.max(...ends) : Math.min(...ends);
      const outward = dir < 0 ? Math.min(...ends) : Math.max(...ends);
      const end = has[side] ? outward : inward;
      const moved = dir < 0 ? Math.max(r[side], end) : Math.min(r[side], end);
      // Less than a border's width is where a white mark rounded off a corner, not where the border ends.
      const least = has[side] ? SHORT_CELLS * walls.cell : BORDER_MAX_CELLS * walls.cell;
      if (Math.abs(moved - r[side]) > least && Math.abs(r[OPPOSITE[side]] - moved) >= MIN_PANEL_PX) {
        out[side] = moved;
      }
    }
  }
  return out;
}

/** Where the border along side `beside` of a spot ends towards side `to`: the middle of the border it ended on. */
function endOfSide(walls: CellGrid, lines: {a: Point; b: Point}[], r: Rect, beside: Side, to: Side, dir: -1 | 1): number {
  const upright = beside === 'left' || beside === 'right';
  const at = r[beside];
  const middle = upright ? (r.top + r.bottom) / 2 : (r.left + r.right) / 2;
  const from = r[OPPOSITE[to]] + dir * MIN_PANEL_PX;
  for (const {a, b} of lines) {
    const [p, q, v, w] = upright ? [a.x, b.x, a.y, b.y] : [a.y, b.y, a.x, b.x];
    if (Math.abs(p - at) <= SAME_PX && Math.abs(q - at) <= SAME_PX && Math.min(v, w) <= from && Math.max(v, w) >= from) {
      return dir < 0 ? Math.min(v, w) : Math.max(v, w);
    }
  }
  const dark = (v: number) => wallAcross(walls, upright ? at : v, upright ? v : at, !upright);
  let v = from;
  while ((dir < 0 ? v > r[to] : v < r[to]) && dark(v + dir * walls.cell)) {
    v += dir * walls.cell;
  }
  let width = 0;
  for (let k = -BORDER_MAX_CELLS; k <= BORDER_MAX_CELLS; k++) {
    const c = cellOf(walls, upright ? {x: at + k * walls.cell, y: middle} : {x: middle, y: at + k * walls.cell});
    width += c && walls.cells[c.row * walls.cols + c.col] ? walls.cell : 0;
  }
  return v - (dir * width) / 2;
}
