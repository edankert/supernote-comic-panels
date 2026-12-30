/**
 * The points "Select all" makes the selection (TASK-0091): one point inside each panel the plan keeps as an outline, so one
 * change of the selection selects them all, where a tap selects one. Nothing here calls the device.
 */
import {OnCells, everyPanelPoints, onNewPage, type CutState} from './cutOutlines';
import {MIN_PANEL_PX} from './edits';
import type {Point, Rect} from './geometry';
import {everyPanelPointsOnCells, outlinesOf, type Plan} from './requests';
import {keptPanels} from './shapes';

/** The points of a plan's panels, worked out once for the plan: the main page asks again at every render. */
const known = new WeakMap<Plan, Point[]>();

const middle = (r: Rect): Point => ({x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2});
const area = (r: Rect) => (r.right - r.left) * (r.bottom - r.top);

/**
 * One point inside each panel a tap could select, in reading order (top row first, then left to right). It is the middle
 * of the panel's largest rectangle, which lies in the panel's own cells. `emptyArea` is the area inside the margins when
 * the page has no closed panel (`emptyAreaOf` in requests.ts): the page then has that one panel, as for a tap. The panels
 * are read from the kept outlines, so the plan's walls are not painted; only when a step did not keep every panel, such as
 * one with a stray line of the user's inside, are they asked from the walls (TASK-0177). A page with no panel gives an
 * empty list.
 */
export function selectAllPoints(plan: Plan, emptyArea: Rect | null): Point[] {
  if (emptyArea) {
    return [middle(emptyArea)];
  }
  let points = known.get(plan);
  if (!points) {
    const outlines = outlinesOf(plan);
    points = outlines.state ? fromState(plan, outlines.state) : fromKept(keptPanels(outlines));
    known.set(plan, points);
  }
  return points;
}

/** As a line with none selected lists them: from the kept panels of the last step, or from the walls when one is missing. */
function fromState(plan: Plan, state: CutState): Point[] {
  // A page with no panel: the caller passes its one area, or there is none.
  if (onNewPage(state)) {
    return [];
  }
  try {
    return everyPanelPoints(state, plan.page);
  } catch (e) {
    if (e instanceof OnCells) {
      return everyPanelPointsOnCells(plan);
    }
    throw e;
  }
}

function fromKept(kept: ReturnType<typeof keptPanels>): Point[] {
  // A strip between two of the user's lines, narrower than a panel can be, is left out, as for a line (`everyPanelPoints`).
  const large = (b: Rect) => b.right - b.left >= MIN_PANEL_PX && b.bottom - b.top >= MIN_PANEL_PX;
  const panels = kept.filter(k => large(k.bounds)).map(k => ({bounds: k.bounds, at: middle(k.found.rects.reduce((a, b) => (area(b) > area(a) ? b : a), k.found.rects[0] ?? k.bounds))}));
  panels.sort((p, q) => p.bounds.top - q.bounds.top || p.bounds.left - q.bounds.left);
  return panels.map(p => p.at);
}
