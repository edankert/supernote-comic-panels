/**
 * A new line cuts every panel it crosses when none is selected (TASK-0106). With panels selected it cuts those, as before.
 * Pages: the template of six panels (two across, three down) and the owner's slanted page of 2026-12-23, each planned on cells
 * and on outlines; a ruled page with no closed panel.
 */
import type {Point, Rect} from '../src/geometry';
import {
  ADD_LINE_ANY_BAND,
  ADD_LINE_HINT_MESSAGE,
  HORIZONTAL_LINE_ANY_SIDES_MESSAGE,
  HORIZONTAL_LINE_LEFT_MESSAGE,
  HORIZONTAL_LINE_SIDES_MESSAGE,
  LINE_NO_PANEL_ANY_MESSAGE,
  LINE_NO_PANEL_MESSAGE,
  addLineBand,
} from '../src/plan';
import {selectAllPoints} from '../src/selectAll';
import {addLine, changeLine, emptyPlan, heldLine, selectionAfter, type LineAttempt, type Plan, type PlanPage} from '../src/requests';
import {firstDifference, pageOn} from '../testing/bothWays';
import {OPTIONS, SLANTED_PANELS, templatePage, templatePanels} from '../testing/templatePage';

const WAYS = ['cells', 'outlines'] as const;
const middle = (r: Rect): Point => ({x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2});
const centre = (c: Point[]): Point => ({x: c.reduce((s, p) => s + p.x, 0) / c.length, y: c.reduce((s, p) => s + p.y, 0) / c.length});
const SIX = templatePanels();
const SIX_AT = SIX.map(middle);
const OWNER = SLANTED_PANELS.map(centre);

const add = (page: PlanPage, points: Point[], at: Point, direction: 'sideBySide' | 'stacked'): LineAttempt & {selection: Point[]} =>
  addLine(emptyPlan(page), points, {at, direction, options: OPTIONS, snap: false});
const sixPage = (way: (typeof WAYS)[number]) => pageOn(templatePage('panels'), way);
const ownerPage = (way: (typeof WAYS)[number]) => pageOn(templatePage('slanted'), way);
/** The points of the panels the newest request of a plan cuts. */
const cutPoints = (plan: Plan | null): Point[] => {
  const change = plan?.steps[plan.steps.length - 1].changes[0];
  return change && change.kind === 'split' ? change.points : [];
};
const inRect = (r: Rect, p: Point) => p.x >= r.left && p.x < r.right && p.y >= r.top && p.y < r.bottom;
/** The numbers of the six panels a line cut. */
const cutSix = (plan: Plan | null) => cutPoints(plan).map(p => SIX.findIndex(r => inRect(r, p))).sort();

describe('with no panel selected a new line cuts every panel it crosses (TASK-0106)', () => {
  it.each(WAYS)('a level line cuts the two panels of a row, in one request and one straight line (%s)', way => {
    const a = add(sixPage(way), [], {x: 100, y: SIX_AT[2].y}, 'stacked');
    expect(a.message).toBe('');
    expect(cutSix(a.plan)).toEqual([2, 3]);
    expect(a.plan!.steps).toHaveLength(1);
    // The request names every panel the line was asked of; it cuts the two of the row.
    expect(a.plan!.steps[0].request.panels).toHaveLength(6);
    expect(cutPoints(a.plan)).toHaveLength(2);
    const held = heldLine(a.plan!, a.line)!;
    expect(held.ends[0].y).toBe(held.ends[1].y);
    expect(held.direction).toBe('stacked');
  });

  it.each(WAYS)('an upright line cuts the three panels of a column (%s)', way => {
    const a = add(sixPage(way), [], {x: SIX_AT[0].x, y: 50}, 'sideBySide');
    expect(cutSix(a.plan)).toEqual([0, 2, 4]);
    const held = heldLine(a.plan!, a.line)!;
    expect(held.ends[0].x).toBe(held.ends[1].x);
  });

  it.each(WAYS)('only the height of a level line and the side of an upright one count, not where the pen is on the other axis (%s)', way => {
    const reference = add(sixPage(way), [], {x: SIX_AT[0].x, y: SIX_AT[4].y}, 'stacked');
    for (const x of [5, 960, 1500]) {
      const other = add(sixPage(way), [], {x, y: SIX_AT[4].y}, 'stacked');
      expect([x, firstDifference(other.plan?.steps.map(s => s.changes) ?? other.message, reference.plan?.steps.map(s => s.changes) ?? 'none')]).toEqual([x, null]);
    }
    expect(cutSix(reference.plan)).toEqual([4, 5]);
  });

  it.each(WAYS)('with one panel selected only that panel is cut, and the pieces stay selected (%s)', way => {
    const a = add(sixPage(way), [SIX_AT[3]], {x: 100, y: SIX_AT[3].y}, 'stacked');
    expect(cutSix(a.plan)).toEqual([3]);
    expect(a.selection).toHaveLength(2);
    const two = add(sixPage(way), [SIX_AT[1], SIX_AT[3]], {x: SIX_AT[1].x, y: 50}, 'sideBySide');
    expect(cutSix(two.plan)).toEqual([1, 3]);
  });

  it.each(WAYS)('with none selected none is selected afterwards', way => {
    const a = add(sixPage(way), [], {x: 100, y: SIX_AT[0].y}, 'stacked');
    expect(a.selection).toEqual([]);
    expect(selectionAfter(a.plan!).length).toBeGreaterThan(0);
  });

  it.each(WAYS)('a line in a gap between panels crosses none and is refused with a sentence that does not say "selected"; the plan is as it was (%s)', way => {
    const plan = emptyPlan(sixPage(way));
    const gap = (SIX[0].bottom + SIX[2].top) / 2;
    const a = addLine(plan, [], {at: {x: 500, y: gap}, direction: 'stacked', options: OPTIONS, snap: false});
    expect(a.plan).toBeNull();
    expect(a.message).toBe(LINE_NO_PANEL_ANY_MESSAGE);
    expect(LINE_NO_PANEL_ANY_MESSAGE).not.toMatch(/selected/);
    expect(plan.steps).toEqual([]);
    // With panels selected the old sentence stays.
    expect(addLine(plan, [SIX_AT[0]], {at: {x: 500, y: gap}, direction: 'stacked', options: OPTIONS, snap: false}).message).toBe(LINE_NO_PANEL_MESSAGE);
  });
});

describe('a planned line that cut every panel it crossed, moved afterwards (TASK-0106, as TASK-0087)', () => {
  const moveTo = (plan: Plan, ref: LineAttempt['line'], y: number) => {
    const held = heldLine(plan, ref)!;
    return changeLine(plan, {line: ref, grip: 'middle', to: {x: (held.ends[0].x + held.ends[1].x) / 2, y}, snap: false});
  };

  it.each(WAYS)('keeps cutting the same panels, and a move that takes it off one of them is refused and changes nothing (%s)', way => {
    const y = SIX_AT[2].y;
    const a = add(sixPage(way), [], {x: 100, y}, 'stacked');
    expect(cutSix(a.plan)).toEqual([2, 3]);
    for (const by of [-60, 60]) {
      const moved = moveTo(a.plan!, a.line, y + by);
      expect([by, moved.message]).toEqual([by, '']);
      expect(cutSix(moved.plan)).toEqual([2, 3]);
      expect(Math.abs(heldLine(moved.plan!, a.line)!.ends[0].y - (y + by))).toBeLessThanOrEqual(1);
    }
    // Into the row below, away from the two panels it cut: refused.
    const away = moveTo(a.plan!, a.line, SIX_AT[4].y);
    expect(away.plan).toBeNull();
    expect(away.message).not.toBe('');
    expect(a.plan!.steps).toHaveLength(1);
  });
});

describe("The owner's page, with none selected (TASK-0106)", () => {
  it.each(WAYS)('a level line at 1108 plans what it plans with every panel selected, and the panels it cannot cut are left and named (%s)', way => {
    const none = add(ownerPage(way), [], {x: 743, y: 1108}, 'stacked');
    const all = add(ownerPage(way), selectAllPoints(emptyPlan(ownerPage(way)), null), {x: 743, y: 1108}, 'stacked');
    expect(selectAllPoints(emptyPlan(ownerPage(way)), null)).toHaveLength(6);
    expect(none.plan).not.toBeNull();
    expect(firstDifference(none.plan!.steps.map(s => s.changes), all.plan!.steps.map(s => s.changes))).toBeNull();
    expect(none.refused.length).toBeGreaterThan(0);
    expect(none.refused.map(r => r.message)).toEqual(all.refused.map(r => r.message));
    expect(new Set(none.refused.map(r => r.message))).toEqual(new Set([HORIZONTAL_LINE_LEFT_MESSAGE]));
  });

  it.each(WAYS)('a line that can cut none of the panels it crosses is refused, and the sentence says every panel (%s)', way => {
    // At 1630 only the left column's panel above the foot and the panel under the slant are crossed, both with a slanted side.
    const none = add(ownerPage(way), [], {x: 743, y: 1630}, 'stacked');
    const some = add(ownerPage(way), [OWNER[0], OWNER[2]], {x: 743, y: 1630}, 'stacked');
    expect(some.message).toBe(HORIZONTAL_LINE_SIDES_MESSAGE);
    expect(none.plan).toBeNull();
    expect(none.message).toBe(HORIZONTAL_LINE_ANY_SIDES_MESSAGE);
    expect(HORIZONTAL_LINE_ANY_SIDES_MESSAGE).not.toMatch(/selected/);
  });

  it('cells and outlines plan the same', () => {
    const [cells, outlines] = WAYS.map(way => add(ownerPage(way), [], {x: 743, y: 1108}, 'stacked'));
    expect(firstDifference(cells.plan!.steps.map(s => s.changes), outlines.plan!.steps.map(s => s.changes))).toBeNull();
  });
});

describe('a page with no closed panel and nothing selected (TASK-0106)', () => {
  it.each(WAYS)('the line cuts the area inside the margins, as a tap would select it (%s)', way => {
    const page = pageOn(templatePage('ruled'), way);
    const a = add(page, [], {x: 960, y: 1300}, 'stacked');
    expect(a.plan).not.toBeNull();
    expect(a.plan!.steps[0].request.panels).toHaveLength(1);
    expect(a.plan!.steps[0].request.panels[0]).toMatchObject({kind: 'margins'});
    expect(a.selection).toEqual([]);
  });

  it.each(WAYS)('in the margin, off the area, it is refused with the sentence for no panel (%s)', way => {
    const a = add(pageOn(templatePage('ruled'), way), [], {x: 960, y: 40}, 'stacked');
    expect(a.plan).toBeNull();
    expect(a.message).toBe(LINE_NO_PANEL_ANY_MESSAGE);
  });
});

describe('the band while a line button is on (TASK-0106)', () => {
  it('says what the line will cut, by the number of panels selected', () => {
    expect(addLineBand(0)).toBe(ADD_LINE_ANY_BAND);
    expect(addLineBand(0)).toBe(ADD_LINE_HINT_MESSAGE + '. It cuts every panel it crosses. To cut one, tap it before the button.');
    // Under a warning, only what the line will cut (TASK-0177).
    expect([addLineBand(0, true), addLineBand(3, true)]).toEqual(['The line cuts every panel it crosses.', 'The line cuts the 3 selected panels.']);
    expect(addLineBand(1)).toBe(ADD_LINE_HINT_MESSAGE + '. The line cuts the selected panel.');
    expect(addLineBand(3)).toBe(ADD_LINE_HINT_MESSAGE + '. The line cuts the 3 selected panels.');
  });
});
