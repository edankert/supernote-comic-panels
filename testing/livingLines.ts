/**
 * The line tests' few words, said to the planner the app uses (TASK-0217): add a line, hold one, move it. A held line here is
 * what the screen shows of it (`heldShown`), with the border the planner holds as its `ref`. Panels are selected by a point
 * inside each.
 */
import {heldSnapTargets as targetsOf, lineAtPen as penAt} from '../src/outlineAsk';
import {changeHeld, heldAgain, heldAt, heldLines, type HeldBorder} from '../src/outlineHeld';
import {addLine as add, emptyPlan as empty, panelAt, type OutlineAttempt, type OutlinePlan} from '../src/outlinePlan';
import {readOutlines, type PageToRead} from '../src/outlineRead';
import {heldShown} from '../src/pagePlan';
import type {Point} from '../src/geometry';
import type {LineGrip} from '../src/edits';
import type {SplitDirection} from '../src/layouts';

export type Plan = OutlinePlan;
export type PlanPage = PageToRead;
export type HeldRef = HeldBorder;

export const emptyPlan = (page: PageToRead): OutlinePlan => empty(readOutlines(page));
const idsAt = (plan: OutlinePlan, points: Point[]) => points.map(p => panelAt(plan, p)!.id);
export const shown = (ref: HeldBorder) => ({...heldShown(ref), ref});
type Held = ReturnType<typeof shown>;
export const heldLineAt = (plan: OutlinePlan, p: Point, reach: number, selected: Point[] = []): Held | null => {
  const found = heldAt(plan, p, idsAt(plan, selected), reach);
  return found && shown(found);
};
export const heldLine = (plan: OutlinePlan, ref: HeldBorder): Held | null => {
  const found = heldAgain(plan, ref);
  return found && shown(found);
};
/** An answer as the tests read it: no plan where the press was refused, and the line it was about. */
const answer = (before: OutlinePlan, out: OutlineAttempt, line: HeldBorder) => ({...out, plan: out.plan === before && out.message ? null : out.plan, line, together: (line?.pieces.length ?? 0) > 1 ? true : undefined});
type Ask = {line: HeldBorder; grip?: LineGrip; to?: Point; snap?: boolean; nudge?: 'from' | 'to' | 'across' | 'angle'; by?: 1 | -1; together?: Point[]};
export function changeLine(plan: OutlinePlan, {line, grip, to, snap, nudge, by}: Ask) {
  const held = heldAgain(plan, line)!;
  return answer(plan, changeHeld(plan, held, nudge ? {nudge, by: by!} : {grip: grip!, to: to!, snap: snap!}), held);
}
export function addLine(plan: OutlinePlan, points: Point[], ask: Parameters<typeof add>[2] & {direction: SplitDirection}) {
  const out = add(plan, idsAt(plan, points), ask);
  const id = out.plan.steps[out.plan.steps.length - 1]?.request.id;
  return answer(plan, out, heldLines(out.plan).find(h => h.pieces.some(p => [...p.low, ...p.high].some(s => s.o.sides[s.side].request === id)))!);
}
export const heldSnapTargets = (plan: OutlinePlan, ref: HeldBorder) => targetsOf(plan, heldAgain(plan, ref)!);
export const lineAtPen = (plan: OutlinePlan, points: Point[], pen: Point, direction: SplitDirection, gap: number, snap: boolean) => penAt(plan, idsAt(plan, points), pen, direction, gap, snap);
/** How many other lines are held with this one. */
export const alongWith = (_plan: OutlinePlan, ref: HeldBorder, _selected: Point[] = []) => ref.pieces.slice(1);
