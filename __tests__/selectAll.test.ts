/**
 * The points "Select all" puts in the selection (TASK-0091, src/selectAll.ts): one point inside each panel the kept outlines
 * hold, in reading order, and the area inside the margins on a page with no panel. The selection those points make is
 * checked against the panels the plan finds, so a tap on any of them would have selected the same panel.
 */
import {selectAllPoints} from '../src/selectAll';
import {emptyAreaOf, outlinesOf, selectionOf} from '../src/requests';
import {pageOn} from '../testing/bothWays';
import {drafts, pageElements, planOf, planPageOf} from '../testing/tapPage';

const page = pageOn(planPageOf(pageElements(10, 0)), 'outlines');

describe('the points of Select all', () => {
  it('hold one point in each panel of the page, 15 of them after five panels were cut in two', () => {
    const plan = planOf(page, drafts(5));
    const points = selectAllPoints(plan, null);
    expect(points).toHaveLength(15);
    expect(points).toHaveLength(outlinesOf(plan).kept.size);
    // Each point lies in a panel of its own: nothing is dropped and no two points share a panel.
    const selection = selectionOf(plan, points);
    expect(selection.panels).toHaveLength(15);
    expect(selection.panels.map(p => p.point)).toEqual(points);
  });

  it('go in reading order: the top row first, left to right', () => {
    const points = selectAllPoints(planOf(page, drafts(5)), null);
    const first = points.slice(0, 4);
    expect(first.every(p => p.y === first[0].y || Math.abs(p.y - first[0].y) < 400)).toBe(true);
    expect(first[0].x).toBeLessThan(first[1].x);
    expect(first[1].x).toBeLessThan(first[2].x);
  });

  it('are the same list for the same plan, worked out once', () => {
    const plan = planOf(page, drafts(2));
    expect(selectAllPoints(plan, null)).toBe(selectAllPoints(plan, null));
  });

  it('give the area inside the margins, once, on a page with no panel', () => {
    const empty = planOf(pageOn(planPageOf(pageElements(0, 0)), 'outlines'), []);
    const area = emptyAreaOf(empty)!;
    expect(selectAllPoints(empty, area)).toEqual([{x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2}]);
    expect(selectAllPoints(empty, null)).toEqual([]);
  });
});
