/**
 * Where a line shows while the pen is down on the working page's picture (TASK-0086), worked out with no planning: the line
 * to add, which follows the pen until the pen lifts, and the line of a grip that is dragged. It reads only what is kept
 * already: the panels of the last press (`selectedAt` on its kept state), the snapping facts of those panels (`snapFacts`),
 * and arithmetic on a held line. It paints no walls and fills no panel. Where the kept panels cannot tell, the line shows
 * across the whole picture at the pen, and the lift decides. It has no device calls.
 * @format
 */

import {OnCells, everyPanelPoints, firstState, keptOf, selectedAt, snapFacts, wallsOf, type CutState} from './cutOutlines';
import {heldNumbers, lineSnapTargets, moveGrip, snapGripAngle, snapLine, type HeldLine, type InfLine, type LineGrip, type PageLine, type SelectedPanel, type SlantSnap, type SnapKind, type SnapTarget} from './edits';
import type {Point, Size} from './geometry';
import type {SplitDirection} from './layouts';
import {cellIn} from './pixels';
import {TEXT_SIZE} from './Look';
import {angleLabel, positionLabel} from './plan';
import {forSnap, onOutlines, outlinesKept, outlinesOf, planChanges, type Plan} from './requests';

/**
 * The numbers of the line under the pen, which the column shows while the pen is down (TASK-0141): told here by the grips and
 * the pen layer, and heard by the column alone, so nothing else is drawn again.
 */
export type PenNumbers = {direction: SplitDirection; ends: [Point, Point]; point: LineGrip};
let listeners: ((numbers: PenNumbers | null) => void)[] = [];
export const penReadout = {
  set(numbers: PenNumbers | null): void {
    listeners.forEach(f => f(numbers));
  },
  listen(f: (numbers: PenNumbers | null) => void): () => void {
    listeners.push(f);
    return () => {
      listeners = listeners.filter(g => g !== f);
    };
  },
};

/**
 * The line to add as it shows at the pen. `at` is where the middle of its gap lies along the page (an x for an upright line,
 * a y for a level one), as the planned line will lie. `spans` are the stretches across the page it runs, one for each panel
 * it crosses. `snapped` is what Snap put it on. `known` is false when the kept panels could not tell: the line then runs
 * across the whole page at the pen. `guide` is there when it snapped: where what it lines up with lies along the page.
 */
export type PenLine = {direction: SplitDirection; at: number; spans: [number, number][]; snapped: SnapKind | null; known: boolean; guide?: number; marks?: Mark[]};

/**
 * A place Snap takes, as the picture marks it (TASK-0204), at a page point: a short line along a line that is `upright` or
 * level. Corners and ends of gaps take a line without one.
 */
export type Mark = {at: Point; upright: boolean};

/**
 * The line of a pen as the screen draws it: its stretches, `black` when Snap put it there (solid black, else grey and
 * dashed), and the ends of the thin line across the page on what it lines up with, or null (TASK-0118).
 */
export type PenShown = {segments: [Point, Point][]; black: boolean; guide: [Point, Point] | null; numbers?: PenNumbers; marks?: Mark[]; rings?: Point[]};

/** The line across the page at the place `at`, along which a line of this direction lies. */
export function guideLine(direction: SplitDirection, at: number, page: Size): [Point, Point] {
  return direction === 'sideBySide' ? [{x: at, y: 0}, {x: at, y: page.height}] : [{x: 0, y: at}, {x: page.width, y: at}];
}

/** The pages whose first kept panels were made when a line button turned black, so a pen on them may read them. */
const warmed = new WeakSet<object>();

/**
 * Makes the kept panels of a plan with nothing planned yet (`firstState`), so the pen can read them. A line button calls
 * it when it turns black: the first line needs them at the lift anyway, so this moves that work, and adds none.
 */
export function warmLinePreview(plan: Plan): void {
  if (onOutlines(plan.page, 'line') && plan.steps.length === 0) {
    firstState(plan.page);
    warmed.add(plan.page);
  }
}

/**
 * The kept panels after the last press, as `addLine` reads them, when they are known with no work: the page as read when
 * nothing is planned (after `warmLinePreview`), or the panels of the last press once its outlines are kept. Null otherwise.
 */
function keptState(plan: Plan): CutState | null {
  if (!onOutlines(plan.page, 'line')) {
    return null;
  }
  if (plan.steps.length === 0) {
    return warmed.has(plan.page) ? firstState(plan.page) : null;
  }
  return outlinesKept(plan) ? outlinesOf(plan).state ?? null : null;
}

/** The place of a straight line along the page, in page pixels. */
const alongOf = (direction: SplitDirection, p: Point) => (direction === 'sideBySide' ? p.x : p.y);

/** The line across the whole page at a place, as `addLine` makes it before it is cut. */
function pageLine(plan: Plan, direction: SplitDirection, at: number): PageLine {
  const {width, height} = plan.page.size;
  return direction === 'sideBySide' ? {a: {x: at, y: 0}, b: {x: at, y: height}, direction} : {a: {x: 0, y: at}, b: {x: width, y: at}, direction};
}

/** Where a straight line's gap lies once planned: moved by at most half a pixel so its borders fall on whole pixels (`pageLineAxis`). */
function axisOf(direction: SplitDirection, at: number, gap: number): {along: number; axis: InfLine} {
  const along = Math.round(at - gap / 2) + gap / 2;
  return {along, axis: direction === 'sideBySide' ? {p: {x: along, y: 0}, d: {x: 0, y: 1}} : {p: {x: 0, y: along}, d: {x: 1, y: 0}}};
}

/** What a pen asked of one kept state, so a pen that moves within one panel asks nothing again. */
type Asked = {points: Point[]; selected: SelectedPanel[]; every: SelectedPanel[] | null; targets: Map<string, SnapTarget[]>};
const askedOf = new WeakMap<CutState, Asked>();
/** A number for each kept panel, for the key of the snapping targets of a set of panels. */
const ids = new WeakMap<object, number>();
let nextId = 1;
const idOf = (panel: SelectedPanel) => {
  const k: object = keptOf(panel) ?? panel;
  let id = ids.get(k);
  if (id === undefined) {
    id = nextId++;
    ids.set(k, id);
  }
  return id;
};

/** The panels at these points, each once, as `addLine` resolves them (`keptPanelsAt`). */
function resolve(state: CutState, plan: Plan, ps: Point[]): SelectedPanel[] {
  const out: SelectedPanel[] = [];
  for (const p of ps) {
    const found = selectedAt(state, plan.page, p);
    if (found && !out.some(q => cellIn(q.region, p) || cellIn(found.region, q.point))) {
      out.push(found);
    }
  }
  return out;
}

const samePoints = (a: Point[], b: Point[]) => a.length === b.length && a.every((p, i) => p.x === b[i].x && p.y === b[i].y);

/**
 * Where the line to add shows with the pen at `pen`: across the selected panels it crosses, or across every panel it crosses
 * when none is selected (TASK-0106), at the place Snap puts it when Snap is on. `points` are the taps that selected the panels and
 * `gap` the gap of a line this way. It plans nothing: the line planned at the lift (`addLine` at the same pen place) lies at
 * `at` unless the line is refused there.
 */
export function lineAtPen(plan: Plan, points: Point[], pen: Point, direction: SplitDirection, gap: number, snap: boolean): PenLine {
  const raw = alongOf(direction, pen);
  const across = direction === 'sideBySide' ? plan.page.size.height : plan.page.size.width;
  const unknown: PenLine = {direction, at: raw, spans: [[0, across]], snapped: null, known: false};
  const state = keptState(plan);
  if (!state) {
    return unknown;
  }
  try {
    let asked = askedOf.get(state);
    if (!asked || !samePoints(asked.points, points)) {
      // A selected empty place (TASK-0108) is no kept panel: where its line will show is not worked out before the lift.
      if (points.some(p => !selectedAt(state, plan.page, p))) {
        return unknown;
      }
      asked = {points: [...points], selected: resolve(state, plan, points), every: null, targets: new Map()};
      askedOf.set(state, asked);
    }
    // With none selected: every panel of the page, found once for these kept panels, whatever the pen is over (TASK-0106).
    const everyone = asked.selected.length === 0;
    const panels = everyone ? (asked.every ??= resolve(state, plan, everyPanelPoints(state, plan.page))) : asked.selected;
    if (panels.length === 0) {
      return {...unknown, known: true};
    }
    const facts = snapFacts(state);
    const crossesAt = (at: number) => {
      const {axis} = axisOf(direction, at, gap);
      return panels.filter(p => facts.crosses(p, axis));
    };
    let at = raw;
    let snapped: SnapKind | null = null;
    let guide: number | undefined;
    if (snap) {
      const crossed = crossesAt(raw);
      const key = direction + ' ' + gap + ' ' + crossed.map(idOf).join(',');
      let targets = asked.targets.get(key);
      if (!targets) {
        const ctx = forSnap(plan, {walls: plan.page.walls, changes: planChanges(plan), page: plan.page.lines, ink: plan.page.ink ?? null});
        targets = lineSnapTargets(wallsOf(state), crossed, pageLine(plan, direction, raw), gap, ctx, facts);
        asked.targets.set(key, targets);
      }
      const near = snapLine(pageLine(plan, direction, raw), targets);
      // A place no panel takes the line at is refused at the lift, and the line goes where the pen was.
      if (near && !near.refused) {
        at = alongOf(direction, near.line.a);
        snapped = near.snapped;
        guide = near.guide;
      }
    }
    const crossed = crossesAt(at);
    // A line that crosses no panel shows across the picture when none is selected, and the lift refuses it.
    if (everyone && crossed.length === 0) {
      return {direction, at: axisOf(direction, at, gap).along, spans: [[0, across]], snapped, known: true, guide};
    }
    const shown = crossed.length > 0 ? crossed : panels;
    const spans = shown.map((p): [number, number] => (direction === 'sideBySide' ? [p.bounds.top, p.bounds.bottom] : [p.bounds.left, p.bounds.right]));
    return {direction, at: axisOf(direction, at, gap).along, spans, snapped, known: true, guide};
  } catch (e) {
    if (e instanceof OnCells) {
      return unknown;
    }
    throw e;
  }
}

/** The ends of a pen line on the page, one pair for each stretch, for the screen and the tests. */
export function penLineSegments(line: PenLine): [Point, Point][] {
  return line.spans.map(([from, to]) => (line.direction === 'sideBySide' ? [{x: line.at, y: from}, {x: line.at, y: to}] : [{x: from, y: line.at}, {x: to, y: line.at}]));
}

/** A pen line as the screen draws it. */
export function penShown(line: PenLine, page: Size): PenShown {
  const segments = penLineSegments(line);
  // From the first stretch to the last: the column shows the middle of the whole line.
  const ends: [Point, Point] = [segments[0][0], segments[segments.length - 1][1]];
  const numbers: PenNumbers = {direction: line.direction, ends, point: 'middle'};
  // A line that snapped rings the marks of the place it took.
  const rings = line.snapped === null || !line.marks ? [] : line.marks.filter(m => Math.abs((line.direction === 'sideBySide' ? m.at.x : m.at.y) - line.at) < 1).map(m => m.at);
  return {segments, black: line.snapped !== null, guide: line.guide === undefined ? null : guideLine(line.direction, line.guide, page), numbers, ...(line.marks ? {marks: line.marks, rings} : {})};
}

/**
 * Where the selected point of a line lies, such as "1553 px" (TASK-0205): the x of an upright line and the y of a level one,
 * of an end or of the middle of the line. The row "Selected" and the label beside the pen both say this.
 */
export function pointText({direction, ends}: {direction: SplitDirection; ends: [Point, Point]}, point: LineGrip): string {
  const along = direction === 'sideBySide' ? 'x' : 'y';
  return positionLabel(point === 'middle' ? (ends[0][along] + ends[1][along]) / 2 : heldNumbers({direction, ends})[point]);
}

/** What the label beside the pen says about a line (TASK-0204): its ends on the page, its angle, and which end is meant. */
export type LabelledLine = {direction: SplitDirection; ends: [Point, Point]; degrees: number; grip: LineGrip};

/**
 * The words of the label: where the point that is dragged or selected lies, as the row "Selected" says it, and the angle. The
 * black point and the line say whether it is an x or a y.
 */
export function labelText({direction, ends, degrees, grip}: LabelledLine): string {
  return `${pointText({direction, ends}, grip)}   ${angleLabel(degrees)}`;
}

/** The label's height, and about the width of one character and the room beside the words, in screen units. */
export const LABEL_HEIGHT = 34;
const CHARACTER_WIDTH = 0.56 * TEXT_SIZE;
const LABEL_PAD = 8;
/** How far the label stands above or below the pen, and beside the line, in screen units: clear of a grip. */
const LABEL_LIFT = 24;
const LABEL_GAP = 10;

/**
 * Where the label stands on the picture, all in screen units: left of the line and a little above the pen; without room
 * there, right of the line or below the pen. It stays on the picture and never covers `anchor`, the point under the pen:
 * it is above or below it, or, for a level line, above or below the line.
 */
export function labelPlace(text: string, direction: SplitDirection, line: [Point, Point], anchor: Point, picture: Size): {left: number; top: number; width: number; height: number} {
  const width = Math.ceil(text.length * CHARACTER_WIDTH) + 2 * LABEL_PAD;
  const height = LABEL_HEIGHT;
  const clamp = (v: number, most: number) => Math.max(0, Math.min(most, v));
  const [a, b] = line;
  if (direction === 'sideBySide') {
    const above = anchor.y - LABEL_LIFT - height;
    const top = above >= 0 ? above : anchor.y + LABEL_LIFT;
    // Where the line lies beside the label, however it leans.
    const xs = [top, top + height].map(y => (b.y === a.y ? a.x : a.x + ((b.x - a.x) * (Math.max(Math.min(a.y, b.y), Math.min(Math.max(a.y, b.y), y)) - a.y)) / (b.y - a.y)));
    const left = Math.min(...xs) - LABEL_GAP - width;
    const right = Math.max(...xs) + LABEL_GAP;
    return {left: left >= 0 ? left : clamp(right, picture.width - width), top: clamp(top, picture.height - height), width, height};
  }
  const before = anchor.x - LABEL_LIFT - width;
  const left = clamp(before >= 0 ? before : anchor.x + LABEL_LIFT, picture.width - width);
  const ys = [left, left + width].map(x => (b.x === a.x ? a.y : a.y + ((b.y - a.y) * (Math.max(Math.min(a.x, b.x), Math.min(Math.max(a.x, b.x), x)) - a.x)) / (b.x - a.x)));
  const above = Math.min(...ys) - LABEL_GAP - height;
  return {left, top: above >= 0 ? above : clamp(Math.max(...ys) + LABEL_GAP, picture.height - height), width, height};
}

/** Where Snap may put a held line (`heldSnapTargets`); `angles` are the slants an end grip may take beside the round ones. */
export type HeldTargets = ((next: PageLine) => SnapTarget[]) & {angles?: () => number[]; slanted?: (grip: LineGrip, next: PageLine) => SlantSnap | null; marks?: (grip: LineGrip | null) => Mark[]};

/**
 * Where a held line shows while one of its grips is dragged to `to`: `moveGrip`, and with Snap on an end grip turned to the
 * nearest of Snap's angles (`snapGripAngle`), as the release plans it unless the line is refused there. With Snap on, the
 * middle grip shows the line on the target Snap puts it on, when `targets` (`heldSnapTargets`) gives one, and `guide` says
 * what it lines up with; without `targets` it shows where the pen is. A slanted line, and an end grip, snap to a slanted
 * gap beside or to a corner (TASK-0148), and `across` is then the thin line.
 */
export function gripAtPen(held: HeldLine, grip: LineGrip, to: Point, snap: boolean, targets: HeldTargets | null = null): {line: PageLine; degrees: number | null; snapped: SnapKind | null; guide?: number; across?: [Point, Point]; ring?: Point[]} {
  const next = moveGrip(held, grip, to);
  const straight = next.direction === 'sideBySide' ? next.a.x === next.b.x : next.a.y === next.b.y;
  // A straight line moved whole takes the straight places alone, as the release does.
  const slanted = snap && !(grip === 'middle' && straight && targets) ? targets?.slanted?.(grip, next) : null;
  if (slanted) {
    return {line: slanted.line, degrees: null, snapped: slanted.snapped, across: slanted.guide, ring: slanted.ring};
  }
  if (snap && grip === 'middle' && straight && targets) {
    const near = snapLine(next, targets(next));
    return near && !near.refused ? {line: near.line, degrees: null, snapped: near.snapped, guide: near.guide, ring: [near.line.a, near.line.b]} : {line: next, degrees: null, snapped: null};
  }
  const turned = snap && grip !== 'middle' ? snapGripAngle(held, grip, next, targets?.angles?.()) : null;
  return turned ? {line: turned.line, degrees: turned.degrees, snapped: null} : {line: next, degrees: null, snapped: null};
}

/** True when two pen lines would lie the same on a screen that shows `scale` screen units for each page pixel. */
export function samePenLine(a: PenLine | null, b: PenLine | null, scale: number): boolean {
  if (!a || !b) {
    return a === b;
  }
  const near = (p: number, q: number) => Math.round(p * scale) === Math.round(q * scale);
  return a.direction === b.direction && near(a.at, b.at) && (a.snapped === null) === (b.snapped === null) && near(a.guide ?? 0, b.guide ?? 0) && a.spans.length === b.spans.length && a.spans.every((s, i) => near(s[0], b.spans[i][0]) && near(s[1], b.spans[i][1]));
}

