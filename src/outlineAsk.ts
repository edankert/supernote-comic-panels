/**
 * What the working page asks the plan on outlines while the user taps and draws (TASK-0199): the panel at a tap, every panel for
 * Select all, where a line shows at the pen, and where Snap may put a held line. Nothing here plans anything. No device calls.
 * @format
 */
import {onBorder, slantedMarks, snapLine, snapSlanted, type LineGrip, type SnapTarget} from './edits';
import type {Point} from './geometry';
import type {LayoutId, SplitDirection} from './layouts';
import type {HeldTargets, Mark, PenLine} from './lineAtPen';
import {crosses} from './outlineCut';
import type {HeldBorder} from './outlineHeld';
import {openWay, panelAt, planNow, type OutlinePlan, type OutlineRequest} from './outlinePlan';
import {acrossOf, alongOf, isSpot, sideOf, type Outline, type Through} from './outlineShape';
import {borderPlaces, linePlaces, slantPlaces, slantsOf} from './outlineSnap';
import {EDGE_SIDE_MESSAGE} from './plan';

/** A tap on a panel or on a place without its borders: it is selected, or not any more. 'none' when nothing lies there. */
export function toggleAt(plan: OutlinePlan, selected: string[], p: Point): {selected: string[]; outcome: 'added' | 'removed' | 'none'} {
  const id = panelAt(plan, p)?.id;
  if (id === undefined) {
    return {selected, outcome: 'none'};
  }
  return selected.includes(id) ? {selected: selected.filter(s => s !== id), outcome: 'removed'} : {selected: [...selected, id], outcome: 'added'};
}

/** Every panel, or the area of a page without panels; a place that lacks a border is left out. */
const everyPanel = (panels: Outline[]) => panels.filter(o => o.area || !isSpot(o));
export const selectAll = (plan: OutlinePlan): string[] => everyPanel(planNow(plan).panels).map(o => o.id);

/** What Columns, Rows and Layout show: the Grid or the layout still being worked on, else 1 by 1 and no layout. */
export function waysShown(plan: OutlinePlan, selected: string[]): {across: number; down: number; layout: LayoutId | null} {
  const way = openWay(plan, selected)?.way;
  return {across: way?.kind === 'grid' ? way.across : 1, down: way?.kind === 'grid' ? way.down : 1, layout: way?.kind === 'layout' ? way.layout : null};
}

/** True when the plan holds a Start again. */
export const startsAgain = (plan: OutlinePlan | null | undefined): boolean => !!plan && plan.steps.some(s => s.request.kind === 'start');

/** Why the end grips of a held line are left out, or '': a side at the edge of the page is not slanted. */
export const whyNoSlant = (held: HeldBorder): string => (held.atEdge ? EDGE_SIDE_MESSAGE : '');

/** A planned clear, with its panels as they were when it was asked for: a later line may have cut them. */
export type PlannedClear = {request: Extract<OutlineRequest, {kind: 'clear'}>; panels: Outline[]};
export function plannedClears(plan: OutlinePlan): PlannedClear[] {
  return plan.steps.flatMap(({request}, i) => {
    const before = i ? plan.steps[i - 1].after.panels : plan.page.panels;
    return request.kind === 'clear' ? [{request, panels: before.filter(o => request.panels.includes(o.id))}] : [];
  });
}

/** The stretch of a straight line that lies in a panel, from the first border it meets to the last. */
function stretchIn(o: Outline, d: SplitDirection, at: number): [number, number] {
  const met = o.corners.flatMap((_c, i) => {
    const [a, b] = sideOf(o, i);
    const [p, q] = [acrossOf(d, a), acrossOf(d, b)];
    return (p <= at) !== (q <= at) ? [alongOf(d, a) + ((alongOf(d, b) - alongOf(d, a)) * (at - p)) / (q - p)] : [];
  });
  return [Math.min(...met), Math.max(...met)];
}

/** What a new line across a set of panels snaps to, and its marks, kept for the pen that stays on that set. */
const newLines = new WeakMap<Outline[], Map<string, {targets: SnapTarget[]; marks: Mark[]}>>();

function newLinePlaces(panels: Outline[], crossed: Outline[], d: SplitDirection, pen: Point, gap: number) {
  const key = [d, gap, ...crossed.map(o => o.id)].join(' ');
  let byKey = newLines.get(panels);
  if (!byKey) {
    newLines.set(panels, (byKey = new Map()));
  }
  let found = byKey.get(key);
  if (!found) {
    const targets = linePlaces(panels, crossed, d, pen, gap);
    // At both ends of the line, as it would lie at that place.
    const marks = targets
      .filter(t => !t.refused)
      .flatMap(t => {
        const spans = crossed.map(o => stretchIn(o, d, t.at)).filter(([from, to]) => from <= to);
        const ends = spans.length ? [Math.min(...spans.map(s => s[0])), Math.max(...spans.map(s => s[1]))] : [];
        return ends.map((v): Mark => ({at: d === 'sideBySide' ? {x: t.at, y: v} : {x: v, y: t.at}, upright: d === 'sideBySide'}));
      });
    byKey.set(key, (found = {targets, marks}));
  }
  return found;
}

/**
 * Where a new line shows with the pen at `pen`: across the selected panels it crosses, or across every panel with none selected,
 * at the place Snap puts it when Snap is on. The line planned when the pen lifts (`addLine`) lies at `at`, unless it is refused there.
 */
export function lineAtPen(plan: OutlinePlan, selected: string[], pen: Point, direction: SplitDirection, gap: number, snap: boolean): PenLine {
  const {panels} = planNow(plan);
  const chosen = selected.length ? panels.filter(o => selected.includes(o.id)) : everyPanel(panels);
  const lineAt = (at: number): Through => (direction === 'sideBySide' ? [{x: at, y: 0}, {x: at, y: 1}] : [{x: 0, y: at}, {x: 1, y: at}]);
  const crossedAt = (at: number) => chosen.filter(o => crosses(o, lineAt(at)));
  let at = acrossOf(direction, pen);
  const places = snap ? newLinePlaces(panels, crossedAt(at), direction, pen, gap) : null;
  const near = places ? snapLine({a: pen, b: pen, direction}, places.targets) : null;
  const hit = near && !near.refused ? near : null;
  if (hit) {
    at = acrossOf(direction, hit.line.a);
  }
  const spans = crossedAt(at).map(o => stretchIn(o, direction, at));
  const {width, height} = plan.page.size;
  return {
    direction,
    at,
    // A line that crosses no panel shows across the page, and is refused when the pen lifts.
    spans: spans.length ? spans : [[0, direction === 'sideBySide' ? height : width]],
    snapped: hit?.snapped ?? null,
    known: true,
    ...(places ? {marks: places.marks} : {}),
    ...(hit ? {guide: hit.guide} : {}),
  };
}

/** Where Snap may put a held line while a grip is dragged, in the form `gripAtPen` asks for it. Worked out once for a drag. */
export function heldSnapTargets(plan: OutlinePlan, held: HeldBorder): HeldTargets {
  const {panels} = planNow(plan);
  const d = held.direction;
  const [a, b] = held.ends;
  const upright = acrossOf(d, a) === acrossOf(d, b);
  let places: ReturnType<typeof borderPlaces> | null = null;
  let slants: ReturnType<typeof slantPlaces> | null = null;
  // A slanted line has no straight places.
  const straight = () => (upright ? (places ??= borderPlaces(panels, held.pieces, plan.page, acrossOf(d, a))) : []);
  const leaning = () => (slants ??= slantPlaces(panels, held.pieces, held.ends, held.borders, held.gap));
  const marked = new Map<LineGrip | null, Mark[]>();
  const marksFor = (grip: LineGrip | null): Mark[] => {
    const tick = (at: Point): Mark => ({at, upright: d === 'sideBySide'});
    // A straight line that is not turned by the grip takes the straight places, at both of its ends.
    if (upright && (grip === null || grip === 'middle')) {
      return straight()
        .filter(t => !t.refused)
        .flatMap(t => held.borders.map(border => tick(onBorder(border, d, t.at))));
    }
    return slantedMarks(held, grip, leaning(), plan.page.size).map(tick);
  };
  return Object.assign(straight, {
    angles: () => slantsOf(panels, held.pieces),
    slanted: ((grip, next) => snapSlanted(held, grip, next, leaning(), plan.page.size)) as NonNullable<HeldTargets['slanted']>,
    marks: (grip: LineGrip | null) => {
      let found = marked.get(grip);
      if (!found) {
        marked.set(grip, (found = marksFor(grip)));
      }
      return found;
    },
  });
}
