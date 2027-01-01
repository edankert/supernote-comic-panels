/**
 * The border or line the user holds (TASK-0199): which one a tap means, with every piece in line with it, and what a grip,
 * − or +, and Merge do to it. A change is one request for all of its pieces. No device calls.
 * @format
 */
import {
  EDGE_HELD_INSET_PX,
  EDGE_SNAP_PX,
  heldNumbers,
  MIN_PANEL_PX,
  moveGrip,
  NUDGE_PX,
  nudgeLine,
  snapGripAngle,
  snapLine,
  snapSlanted,
  type HeldLine,
  type LineGrip,
  type PageLine,
  type SnapKind,
} from './edits';
import type {Point, Size} from './geometry';
import type {SplitDirection} from './layouts';
import {isStraight, type BorderPiece} from './outlineBorder';
import {wayOf} from './outlineChange';
import {addRequest, changeRequests, insertAfter, planNow, type OutlineAttempt, type OutlinePlan} from './outlinePlan';
import {acrossAt, acrossOf, alongOf, distanceTo, inPanel, isSpot, pointAt, shifted, sideOf, type Outline, type OutlineSide, type Through} from './outlineShape';
import {borderPlaces, bordersOf, slantPlaces, slantsOf, slideOn, type PageBorder} from './outlineSnap';
import {isLevel, middleOf, placedSide, type PlacedSide} from './outlineSides';
import {BORDER_NOT_HELD_MESSAGE, EDGE_SIDE_MESSAGE, LINE_NOT_MOVED_TOGETHER_MESSAGE, LINE_NOT_REMOVED_MESSAGE, LINE_REACH_PX, MOVE_BORDER_HINT_MESSAGE, MOVE_NOT_ALONE_MESSAGE, OUTER_LINE_MESSAGE, laterRefusedLine} from './plan';

/**
 * A held border: its ends and the borders they slide on (`HeldLine`), the width of its gap, and its pieces from the top or the
 * left. `request` is there for a planned line held whole: a change then changes that request. `outer` has no panel across it,
 * `atEdge` is a side at the edge of the page, and `blocked` says why the border cannot be moved.
 */
export type HeldBorder = HeldLine & {gap: number; pieces: PageBorder[]; outer: boolean; atEdge?: true; request?: number; blocked?: string};

const sidesIn = (b: PageBorder) => [...b.low, ...b.high];

/** Pieces are in line when they lean alike within a degree and lie this near one straight line, in page pixels. */
const IN_LINE_PX = 8;
const IN_LINE_DEG = 1;
const SAME_GAP = (a: PageBorder, b: PageBorder) => (a.gap < 1) === (b.gap < 1) && !a.low.length === !b.low.length && !a.high.length === !b.high.length;
/** Borders taken off go along only with the rest of the planned line they are of. */
const sameRequest = (a: PageBorder, b: PageBorder) => {
  const of = (q: PageBorder) => sidesIn(q).flatMap(s => s.o.sides[s.side].request ?? []);
  return of(a).some(id => of(b).includes(id));
};
/** A planned line: every side of it was drawn by a request. */
const isPlanned = (b: PageBorder) => sidesIn(b).every(s => s.o.sides[s.side].request !== undefined);
const middleOfLine = ({line: [a, b]}: PageBorder): Point => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
const degreesOf = (d: SplitDirection, line: Through) => heldNumbers({direction: d, ends: line}).degrees;

/** True when two borders are pieces of one straight line: they lean alike and the middle of one lies on the other carried on. */
function inLine(a: PageBorder, b: PageBorder): boolean {
  const [p, q] = [degreesOf(a.d, a.line), degreesOf(a.d, b.line)];
  const lean = (((p + q) / 2) * Math.PI) / 180;
  const [m, n] = [middleOfLine(a), middleOfLine(b)];
  const off = (acrossOf(a.d, n) - acrossOf(a.d, m)) * Math.cos(lean) - (alongOf(a.d, n) - alongOf(a.d, m)) * Math.sin(lean);
  return Math.abs(p - q) <= IN_LINE_DEG && Math.abs(off) <= IN_LINE_PX;
}

/** True when one straight line leans within a degree of every piece and passes near the middle of each. */
function onOneLine(pieces: PageBorder[]): boolean {
  const {d} = pieces[0];
  const leans = pieces.map(p => degreesOf(d, p.line));
  const [least, most] = [Math.max(...leans) - IN_LINE_DEG, Math.min(...leans) + IN_LINE_DEG];
  if (least > most) {
    return false;
  }
  const mids = pieces.map(middleOfLine).map(m => ({across: acrossOf(d, m), along: alongOf(d, m)}));
  const [low, high] = [least, most].map(v => Math.tan((v * Math.PI) / 180));
  // The narrowest band the middles fit in is found at an end of the leans allowed, or along two of the middles.
  const slopes = [low, high, ...mids.flatMap((m, i) => mids.slice(i + 1).map(n => (n.across - m.across) / (n.along - m.along)))].filter(v => v >= low && v <= high);
  return slopes.some(slope => {
    const off = mids.map(m => m.across - slope * m.along);
    return (Math.max(...off) - Math.min(...off)) / 2 <= IN_LINE_PX * Math.hypot(1, slope);
  });
}

/** True when a panel lies across the way between two pieces. */
function panelBetween(panels: Outline[], a: PageBorder, b: PageBorder): boolean {
  const {d} = a;
  const [p, q] = [a.line[1], b.line[0]];
  for (let v = alongOf(d, p) + 12; v < alongOf(d, q) - 12; v += 16) {
    if (panels.some(o => inPanel(o, pointAt(d, acrossAt(d, [p, q], v), v)))) {
      return true;
    }
  }
  return false;
}

/**
 * True when a cut lies across the way between two pieces and is not in line with them: its gap lies over theirs, but it is
 * not one of `joined`. A panel there is not cut in line, so the line ends (TASK-0207).
 */
function cutOffLine(borders: PageBorder[], joined: PageBorder[], a: PageBorder, b: PageBorder): boolean {
  const {d} = a;
  return borders.some(c => {
    if (c.d !== d || c.empty || joined.includes(c) || inLine(a, c) || alongOf(d, c.line[0]) < alongOf(d, a.line[1]) - 1 || alongOf(d, c.line[1]) > alongOf(d, b.line[0]) + 1) {
      return false;
    }
    const middle = middleOfLine(c);
    return Math.abs(acrossOf(d, middle) - acrossAt(d, a.line, alongOf(d, middle))) <= (a.gap + c.gap) / 2;
  });
}

/**
 * A border with every one in line with it, in order. A panel that is not cut ends the line, and the pieces go together only
 * while one straight line runs through them, counted from the first: so every piece of a line finds the same pieces.
 */
function inLineWith(panels: Outline[], held: PageBorder): PageBorder[] {
  const {d} = held;
  const borders = heldBordersOf(panels);
  let rest = borders.filter(b => b.d === d && b !== held && (b.level || isPlanned(b)) && SAME_GAP(b, held) && (!b.empty || sameRequest(b, held)));
  const joined = [held];
  for (let i = 0; i < joined.length && rest.length; i++) {
    const near = rest.filter(b => inLine(joined[i], b));
    joined.push(...near);
    rest = rest.filter(b => !near.includes(b));
  }
  let group: PageBorder[] = [];
  for (const b of joined.sort((p, q) => alongOf(d, p.line[0]) - alongOf(d, q.line[0]))) {
    if (group.length && (panelBetween(panels, group[group.length - 1], b) || cutOffLine(borders, joined, group[group.length - 1], b) || !onOneLine([...group, b]))) {
      if (group.includes(held)) {
        break;
      }
      group = [];
    }
    group.push(b);
  }
  return group;
}

/**
 * Two borders in line whose panels are cut at different places, as two over two of other widths: neither ends level, but
 * together they do, and then they are held as one piece.
 */
function levelRun(panels: Outline[], held: PageBorder): PageBorder {
  const {d} = held;
  const mid = alongOf(d, held.line[0]);
  const like = heldBordersOf(panels).filter(b => b.d === d && !b.empty && !b.level && SAME_GAP(b, held) && Math.abs(acrossAt(d, b.line, mid) - acrossOf(d, held.line[0])) <= IN_LINE_PX && Math.abs(degreesOf(d, b.line) - degreesOf(d, held.line)) <= IN_LINE_DEG);
  const from = (list: PlacedSide[]) => list.sort((p, q) => p.from - q.from);
  const all = {d, low: from(like.flatMap(b => b.low)), high: from(like.flatMap(b => b.high))};
  return like.length > 1 && isLevel(all) ? {...all, ...middleOf(all), level: true} : held;
}

/** A side read from the page may lean this much along a piece and still be straight, in page pixels. */
const READ_STRAIGHT_PX = 1;

/** True when a piece is straight: level or upright, or leaning by no more than reading the page can, with nothing planned. */
function isStraightPiece(p: PageBorder): boolean {
  const lean = Math.abs(acrossOf(p.d, p.line[1]) - acrossOf(p.d, p.line[0]));
  // This plugin's lines are read and planned exactly, so only a side of the template or of the user's line is taken as near.
  return lean < 1e-6 || (lean <= READ_STRAIGHT_PX && sidesIn(p).every(s => s.o.sides[s.side].by !== 'own'));
}

/**
 * The ends of a held border. When every piece is straight, both ends lie exactly on one place, halfway between the outermost
 * pieces: rows read from the page can lie half a pixel apart, and Snap and the pen take only a line that is exactly straight
 * (TASK-0202). A slanted border keeps its own ends.
 */
function endsOf(d: SplitDirection, shown: PageBorder[]): [Point, Point] {
  const ends: [Point, Point] = [shown[0].line[0], shown[shown.length - 1].line[1]];
  if (!shown.every(isStraightPiece)) {
    return ends;
  }
  const all = shown.flatMap(p => p.line.map(q => acrossOf(d, q)));
  const at = (Math.min(...all) + Math.max(...all)) / 2;
  return [pointAt(d, at, alongOf(d, ends[0])), pointAt(d, at, alongOf(d, ends[1]))];
}

/** The held border made of these pieces. */
function heldOf(plan: OutlinePlan, pieces: PageBorder[]): HeldBorder {
  const shown = pieces.filter(p => !p.empty);
  const [first, last] = [shown[0], shown[shown.length - 1]];
  const ends = endsOf(first.d, shown);
  const sides = pieces.flatMap(sidesIn);
  const outer = !first.low.length || !first.high.length;
  const request = sides[0].o.sides[sides[0].side].request;
  // With no panel left across it, a planned line is a border of the panel beside it.
  const whole = !outer && request !== undefined && isWholeRequest(plan, request, sides);
  const planned = pieces.every(p => sidesIn(p).every(s => s.o.sides[s.side].request !== undefined));
  const blocked = !planned && pieces.some(p => !p.level) ? MOVE_NOT_ALONE_MESSAGE : undefined;
  return {
    direction: first.d,
    ends,
    borders: [slideOn(sidesIn(first), ends[0], false), slideOn(sidesIn(last), ends[1], true)],
    gap: first.gap,
    pieces,
    outer,
    ...(whole ? {request} : {}),
    ...(blocked ? {blocked} : {}),
  };
}

/** True when these sides are all there is of a planned line, and no later request moved a part of it. */
function isWholeRequest(plan: OutlinePlan, id: number, sides: PlacedSide[]): boolean {
  const step = plan.steps.find(s => s.request.id === id);
  if (step?.request.kind !== 'line' || plan.steps.some(s => s.after.touched?.includes(id))) {
    return false;
  }
  const all = planNow(plan).panels.flatMap(o => o.sides.flatMap((s, i) => (s.request === id ? [o.id + ':' + i] : [])));
  return all.length === sides.length && sides.every(s => all.includes(s.panel + ':' + s.side));
}

/** A planned line can be held beside any panel, a border of the page only when no panel beside it has another shape, such as an L. */
const canHold = (b: PageBorder) => sidesIn(b).every(s => s.o.corners.length === 4) || sidesIn(b).some(s => s.o.sides[s.side].request !== undefined);

const known = new WeakMap<Outline[], PageBorder[]>();

/**
 * Every border that can be held. Across a gap from an L, each panel with four sides has a border of its own: it is held as an
 * outer border and the L stays. A border the two share stays too.
 */
function heldBordersOf(panels: Outline[]): PageBorder[] {
  const before = known.get(panels);
  if (before) {
    return before;
  }
  const alone = (b: PageBorder, s: PlacedSide): PageBorder => {
    const one = {d: b.d, low: s.low ? [s] : [], high: s.low ? [] : [s]};
    return {...one, ...middleOf(one), level: true, ...(s.o.sides[s.side].state === 'off' ? {empty: true as const} : {})};
  };
  const ownSides = (b: PageBorder) => (b.gap >= 1 ? sidesIn(b).filter(s => s.o.corners.length === 4).map(s => alone(b, s)) : []);
  const out = bordersOf(panels).flatMap(b => (canHold(b) ? [b] : ownSides(b)));
  known.set(panels, out);
  return out;
}

/** How near the edge of the page a tap holds a side that lies there, in page pixels. */
const EDGE_TAP_PX = 32;

/** The side at the page edge a tap holds, a little inside the page. */
function edgeSideAt(panels: Outline[], p: Point, size: Size): HeldBorder | null {
  const o = panels.find(q => inPanel(q, p) && !q.area);
  if (!o || o.corners.length !== 4) {
    return null;
  }
  const near = o.sides.map((s, i) => ({i, s, off: distanceTo(sideOf(o, i), p)})).filter(({s, off}) => s.state === 'edge' && off <= EDGE_TAP_PX).sort((a, b) => a.off - b.off)[0];
  if (!near) {
    return null;
  }
  const side = placedSide(o, near.i);
  const {d} = side;
  const at = side.low ? (d === 'sideBySide' ? size.width : size.height) - EDGE_HELD_INSET_PX : EDGE_HELD_INSET_PX;
  const line: Through = [pointAt(d, at, side.from), pointAt(d, at, side.to)];
  const piece: PageBorder = {d, low: side.low ? [side] : [], high: side.low ? [] : [side], line, gap: 0, level: true};
  return {direction: d, ends: line, borders: [slideOn([side], line[0], false), slideOn([side], line[1], true)], gap: 0, pieces: [piece], outer: true, atEdge: true};
}

/**
 * The border a tap holds, with the pieces in line with it, or null when none lies there. In its gap a border is always held, and
 * beside it from `reach`; the nearest one wins. With panels selected on one side of it, only its pieces beside selected
 * panels are held.
 */
export function heldAt(plan: OutlinePlan, p: Point, selected: string[] = [], reach = LINE_REACH_PX): HeldBorder | null {
  const {panels} = planNow(plan);
  const edge = edgeSideAt(panels, p, plan.page.size);
  if (edge) {
    return edge;
  }
  const near = heldBordersOf(panels)
    .filter(b => !b.empty)
    .map(b => {
      // Between two rows the tap means the line whose pieces lie on both sides, so its pieces count together.
      const off = Math.max(0, distanceTo(b.line, p) - b.gap / 2);
      return {b, off, middle: distanceTo(b.line, p)};
    })
    .filter(({off}) => off <= reach)
    .sort((a, b) => a.off - b.off || a.middle - b.middle)[0];
  if (!near) {
    return null;
  }
  const line = near.b.level || isPlanned(near.b) ? inLineWith(panels, near.b) : [levelRun(panels, near.b)];
  const beside = (b: PageBorder) => sidesIn(b).some(s => selected.includes(s.panel));
  // Beside a place without its borders the whole line is held, whatever is selected.
  const part = beside(near.b) && !sidesIn(near.b).some(s => isSpot(s.o));
  return heldOf(plan, part ? line.filter(beside) : line);
}

/** Why no border is held at a tap on one, or '' when there is none. */
export function whyNotHeld(plan: OutlinePlan, p: Point, reach = LINE_REACH_PX): string {
  const at = bordersOf(planNow(plan).panels).some(b => distanceTo(b.line, p) - b.gap / 2 <= reach && !b.empty && !canHold(b));
  return at ? BORDER_NOT_HELD_MESSAGE : '';
}

/** Every line and border that can be held, each once. */
export function heldLines(plan: OutlinePlan): HeldBorder[] {
  const {panels} = planNow(plan);
  const out: HeldBorder[] = [];
  const seen = new Set<PageBorder>();
  for (const b of heldBordersOf(panels).filter(q => !q.empty)) {
    if (!seen.has(b)) {
      const pieces = b.level || isPlanned(b) ? inLineWith(panels, b) : [b];
      pieces.forEach(q => seen.add(q));
      out.push(heldOf(plan, pieces));
    }
  }
  return out;
}

/** The same border again after a change, by the sides it is made of. */
export function heldAgain(plan: OutlinePlan, held: HeldBorder): HeldBorder | null {
  const {panels} = planNow(plan);
  const sides = new Set(held.pieces.flatMap(sidesIn).map(s => s.panel + ':' + s.side));
  if (held.atEdge) {
    const s = sidesIn(held.pieces[0])[0];
    const o = panels.find(q => q.id === s.panel);
    if (o?.sides[s.side]?.state === 'edge') {
      return held;
    }
  }
  const pieces = heldBordersOf(panels).filter(b => sidesIn(b).some(s => sides.has(s.panel + ':' + s.side)));
  return pieces.length ? heldOf(plan, pieces.sort((a, b) => alongOf(a.d, a.line[0]) - alongOf(b.d, b.line[0]))) : null;
}

/** What the user did to a held border: let go of a grip, pressed − or +, or put it at a place. */
export type HeldAsk = {grip: LineGrip; to: Point; snap: boolean} | {nudge: 'from' | 'to' | 'across' | 'angle'; by: 1 | -1; about?: LineGrip} | {place: PageLine} | {gap: number};

const straight = (l: PageLine) => isStraight([l.a, l.b]);
const refs = (list: PlacedSide[]) => list.map(({panel, side}) => ({panel, side}));

/** The gaps of one direction beside or between these panels, as they lie on the page: never a margin or a border with no gap. */
export const gapsBeside = (panels: Outline[], d: SplitDirection, selected: string[]): PageBorder[] =>
  bordersOf(panels).filter(b => b.d === d && !b.empty && b.gap >= 1 && b.low.length > 0 && b.high.length > 0 && sidesIn(b).some(s => selected.includes(s.panel)));

/**
 * These gaps at a new width, each around its own middle, as the pieces of one 'border' request: what a gap pick does to a
 * held line (TASK-0218). The message says why when one of them cannot be held. `beside` are the sides of every gap beside the
 * selected panels: a gap that ends level only together with another one is refused when that one is not beside them
 * (TASK-0220).
 */
export function gapPieces(plan: OutlinePlan, gaps: PageBorder[], px: number, beside: Set<string>): {pieces: BorderPiece[]; message: string} {
  const {panels} = planNow(plan);
  const out: BorderPiece[] = [];
  const done = new Set<string>();
  const key = (s: PlacedSide) => s.panel + ':' + s.side;
  for (const b of gaps) {
    if (sidesIn(b).every(s => done.has(key(s)))) {
      continue;
    }
    if (!canHold(b)) {
      return {pieces: [], message: BORDER_NOT_HELD_MESSAGE};
    }
    const whole = b.level || isPlanned(b) ? b : levelRun(panels, b);
    const held = heldOf(plan, [whole]);
    if (held.blocked || (whole !== b && !sidesIn(whole).every(s => beside.has(key(s))))) {
      return {pieces: [], message: held.blocked ?? MOVE_NOT_ALONE_MESSAGE};
    }
    held.pieces.flatMap(sidesIn).forEach(s => done.add(key(s)));
    out.push(...piecesAt(held, {a: held.ends[0], b: held.ends[1], direction: held.direction}, px));
  }
  return {pieces: out, message: ''};
}

/** The pieces of a held border when its line goes to `next`: as far as it went, or each its own part of the turned line. */
function piecesAt(held: HeldBorder, next: PageLine, gap?: number, onIt = false): BorderPiece[] {
  const d = held.direction;
  const was: PageLine = {a: held.ends[0], b: held.ends[1], direction: d};
  const by = [acrossOf(d, next.a) - acrossOf(d, was.a), acrossOf(d, next.b) - acrossOf(d, was.b)];
  const moved = Math.abs(by[0] - by[1]) < 1e-6 && !onIt;
  const level = straight(was);
  // Put on one place, gaps a pixel apart get one width: else their borders land half a pixel apart again.
  const gaps = held.pieces.filter(p => p.low.length && p.high.length).map(p => p.gap);
  const one = onIt && gap === undefined && held.gap >= 1 && Math.max(...gaps) - Math.min(...gaps) <= READ_STRAIGHT_PX ? held.gap : gap;
  return held.pieces.map(p => {
    const at = (q: Point) => pointAt(d, acrossAt(d, [next.a, next.b], alongOf(d, q)), alongOf(d, q));
    // A piece read a little off straight is made straight as it moves with a straight line.
    const own = (acrossOf(d, p.line[0]) + acrossOf(d, p.line[1])) / 2;
    const to = (q: Point) => (level ? pointAt(d, own + by[0], alongOf(d, q)) : shifted(d, q, by[0]));
    const line: Through = moved ? [to(p.line[0]), to(p.line[1])] : [at(p.line[0]), at(p.line[1])];
    return {low: refs(p.low), high: refs(p.high), line, ...(one === undefined ? {} : {gap: one})};
  });
}

/** True when the line did not move. */
const still = (held: HeldBorder, l: PageLine) => [0, 1].every(i => Math.abs(acrossAt(held.direction, [l.a, l.b], alongOf(held.direction, held.ends[i])) - acrossOf(held.direction, held.ends[i])) < 0.01);

/**
 * Where a held line that a Grid or a Layout made was made: the step it goes after, and its pieces on the page of that step.
 * Moved there, what was planned after it is worked out again, so a later Grid beside it is even again. Null for any other line,
 * and for a held part of a line.
 */
function madeAt(plan: OutlinePlan, held: HeldBorder): {id: number; step: number; pieces: PageBorder[]} | null {
  const all = held.pieces.flatMap(sidesIn);
  const id = held.outer ? undefined : all[0].o.sides[all[0].side].request;
  const made = plan.steps.findIndex(s => s.request.id === id && wayOf(s.request) !== null);
  // A part of the line moved on its own is a later step that would put that part back after the whole line moved.
  if (id === undefined || made < 0 || plan.steps.slice(made + 1).some(s => !(s.request.kind === 'border' && s.request.within === id) && s.after.touched?.includes(id))) {
    return null;
  }
  const moves = plan.steps.slice(made + 1).findIndex(({request: r}) => r.kind !== 'border' || r.within !== id);
  const step = moves < 0 ? plan.steps.length - 1 : made + moves;
  const d = held.direction;
  const onLine = (b: PageBorder) => b.d === d && sidesIn(b).every(s => s.o.sides[s.side].request === id) && b.line.every((p, i) => Math.abs(acrossAt(d, held.ends, alongOf(d, p)) - acrossOf(d, b.line[i])) < 1);
  const now = bordersOf(planNow(plan).panels).filter(onLine).flatMap(sidesIn);
  const pieces = bordersOf(plan.steps[step].after.panels).filter(b => b.low.length && b.high.length && onLine(b));
  return pieces.length && all.every(s => s.o.sides[s.side].request === id) && now.length <= all.length ? {id, step, pieces} : null;
}

/** The held border put on a line, as one request, or as a change of the planned line it is. */
function putOn(plan: OutlinePlan, held: HeldBorder, next: PageLine, onIt = false): OutlineAttempt {
  if (held.request !== undefined) {
    return changeRequests(plan, [held.request], 'line', r => (r.kind === 'line' ? {...r, line: [next.a, next.b]} : r));
  }
  const made = madeAt(plan, held);
  if (made) {
    return insertAfter(plan, made.step, {kind: 'border', pieces: piecesAt({...held, pieces: made.pieces}, next, undefined, onIt), within: made.id});
  }
  const out = addRequest(plan, {kind: 'border', pieces: piecesAt(held, next, undefined, onIt)}, []);
  const lines = new Set(held.pieces.flatMap(sidesIn).map(s => s.o.sides[s.side].request));
  return out.plan === plan && lines.size > 1 ? {...out, message: LINE_NOT_MOVED_TOGETHER_MESSAGE} : out;
}

/** An outer border sent to the edge of the page. */
function toEdge(plan: OutlinePlan, held: HeldBorder): OutlineAttempt {
  const {size} = plan.page;
  const d = held.direction;
  return addRequest(
    plan,
    {
      kind: 'border',
      pieces: held.pieces.map(p => {
        const at = p.low.length ? (d === 'sideBySide' ? size.width : size.height) : 0;
        return {low: refs(p.low), high: refs(p.high), line: [pointAt(d, at, alongOf(d, p.line[0])), pointAt(d, at, alongOf(d, p.line[1]))] as Through, edge: true as const};
      }),
    },
    [],
  );
}

/** Moves, slants or widens a held border. With Snap on it goes to the nearest place, and to where it was let go when it is refused there. */
export function changeHeld(plan: OutlinePlan, held: HeldBorder, ask: HeldAsk): OutlineAttempt {
  const none = (message: string): OutlineAttempt => ({plan, message, refused: [], made: []});
  const d = held.direction;
  if (held.blocked) {
    return none(held.blocked);
  }
  if ('gap' in ask) {
    if (held.request !== undefined) {
      return changeRequests(plan, [held.request], 'line', r => (r.kind === 'line' ? {...r, options: {...r.options, gaps: {...r.options.gaps, [d]: ask.gap}}} : r));
    }
    return addRequest(plan, {kind: 'border', pieces: piecesAt(held, {a: held.ends[0], b: held.ends[1], direction: d}, ask.gap), gaps: true}, []);
  }
  let next: PageLine | null;
  if ('grip' in ask) {
    next = moveGrip(held, ask.grip, ask.to);
  } else if ('nudge' in ask) {
    const by = 'nudge' in ask && ask.nudge === 'across' ? ask.by * NUDGE_PX : 0;
    next = ask.nudge === 'across' ? {a: shifted(d, held.ends[0], by), b: shifted(d, held.ends[1], by), direction: d} : nudgeLine(held, ask.nudge, ask.by, ask.about);
  } else {
    next = ask.place;
  }
  if (!next) {
    return none('');
  }
  if ('grip' in ask && ask.grip === 'middle' && straight({a: held.ends[0], b: held.ends[1], direction: d})) {
    // Exactly straight again, since Snap takes no other line.
    next = {...next, b: pointAt(d, acrossOf(d, next.a), alongOf(d, next.b))};
  }
  if (held.atEdge && !straight(next)) {
    return none(EDGE_SIDE_MESSAGE);
  }
  const was: PageLine = {a: held.ends[0], b: held.ends[1], direction: d};
  if (held.outer && straight(was) && straight(next)) {
    const out = held.pieces[0].low.length ? 1 : -1;
    const edge = out > 0 ? (d === 'sideBySide' ? plan.page.size.width : plan.page.size.height) : 0;
    const beyond = out * (acrossOf(d, next.a) - acrossOf(d, was.a));
    if (held.atEdge ? beyond >= 0 || Math.abs(edge - acrossOf(d, next.a)) <= EDGE_SNAP_PX : beyond > 0 && out * (edge - acrossOf(d, next.a)) <= EDGE_SNAP_PX) {
      return held.atEdge ? none(MOVE_BORDER_HINT_MESSAGE) : toEdge(plan, held);
    }
  }
  if ('grip' in ask && ask.snap) {
    const snap = snapped(plan, held, ask.grip, next);
    if (snap && !still(held, snap.line)) {
      const out = putOn(plan, held, snap.line, ask.grip === 'middle' && straight(next));
      if (out.plan !== plan) {
        return {...out, snapped: snap.kind, degrees: snap.degrees};
      }
    } else if (snap) {
      return none('');
    }
  }
  return still(held, next) && !held.atEdge ? none('') : putOn(plan, held, next);
}

/** The place a held border goes to when it is let go at `next`: a straight place, a slanted gap or a corner, or a round angle. */
export function snapped(plan: OutlinePlan, held: HeldBorder, grip: LineGrip, next: PageLine): {line: PageLine; kind: SnapKind | null; degrees: number | null; guide?: number} | null {
  const {panels} = planNow(plan);
  const d = held.direction;
  const was: PageLine = {a: held.ends[0], b: held.ends[1], direction: d};
  if (grip === 'middle' && straight(was) && straight(next)) {
    const hit = snapLine(next, borderPlaces(panels, held.pieces, plan.page, acrossOf(d, was.a)));
    return hit && {line: hit.line, kind: hit.snapped, degrees: null, guide: hit.guide};
  }
  const corner = snapSlanted(held, grip, next, slantPlaces(panels, held.pieces, held.ends, held.borders, held.gap), plan.page.size);
  if (corner) {
    return {line: corner.line, kind: corner.snapped, degrees: null};
  }
  const angle = grip === 'middle' ? null : snapGripAngle(held, grip, next, slantsOf(panels, held.pieces));
  return angle && {line: angle.line, kind: null, degrees: angle.degrees};
}

/** Merge with a border held: the panels on both sides of each of its pieces become one. */
export function removeHeld(plan: OutlinePlan, held: HeldBorder): OutlineAttempt {
  if (held.atEdge || held.outer) {
    return {plan, message: held.atEdge ? EDGE_SIDE_MESSAGE : OUTER_LINE_MESSAGE, refused: [], made: []};
  }
  if (held.request !== undefined) {
    const out = changeRequests(plan, [held.request], 'remove', () => null);
    if (out.plan !== plan) {
      return out;
    }
  }
  const {panels} = planNow(plan);
  const planned = held.pieces.flatMap(sidesIn).every(s => s.o.sides[s.side].request !== undefined);
  if (planned && held.pieces.some(p => p.low.length > 1 || p.high.length > 1)) {
    return {plan, message: LINE_NOT_REMOVED_MESSAGE, refused: [], made: []};
  }
  // A piece beside a place without its borders cannot be merged, so it stays.
  const groups = held.pieces.map(p => [...new Set(sidesIn(p).map(s => s.panel))]).filter(g => !g.some(id => panels.some(o => o.id === id && isSpot(o))));
  if (!groups.length) {
    return {plan, message: laterRefusedLine('remove', 'remove', 'other', MIN_PANEL_PX), refused: [], made: []};
  }
  return addRequest(plan, {kind: 'merge', groups}, []);
}

/** The width and colour of every side of a held border, for the settings shown. */
export const drawnSides = (held: HeldBorder): PlacedSide[] => held.pieces.flatMap(sidesIn).filter(s => s.o.sides[s.side].state === 'drawn');
export const lookOf = (held: HeldBorder): OutlineSide[] => drawnSides(held).map(s => s.o.sides[s.side]);