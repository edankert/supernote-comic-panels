/**
 * The real planner cuts every layout of the Layout page as its picture shows, on the page's cells and on panel outlines
 * (TASK-0214).
 * @format
 */
import {plannedLines} from '../src/edits';
import type {Point, Rect, Size} from '../src/geometry';
import {LANDSCAPE_LAYOUTS, UPRIGHT_LAYOUTS, layoutPanels, panelLines, sameGaps, sameMargins, type Layout} from '../src/layouts';
import {areaIn} from '../src/outlineChange';
import {emptyPlan as emptyOutlinePlan, planNow as outlinesNow, pressWay as pressOutlines} from '../src/outlinePlan';
import {emptyGrid} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import {emptyPlan, planChanges, pressWay, type PlanPage} from '../src/requests';

const MARGIN = sameMargins(120);
const optionsWith = (gap: number) => ({gaps: sameGaps(gap), units: 576, penColor: 0});

function blank(size: Size): PlanPage {
  const lines = pageLinesFor(emptyGrid(size), size, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
  return {walls: lines.without(new Set()), lines, size, margin: MARGIN};
}

const near = (p: Point, q: Point) => Math.abs(p.x - q.x) <= 2 && Math.abs(p.y - q.y) <= 2;

/** The panels' sides that none of the planned black lines lies on. */
function missing(lines: {a: Point; b: Point}[], panels: Rect[]): string[] {
  return panels.flatMap((r, i) =>
    panelLines(r).flatMap(({part, points: [a, b]}) => (lines.some(l => (near(l.a, a) && near(l.b, b)) || (near(l.a, b) && near(l.b, a))) ? [] : [`panel ${i} ${part}`])),
  );
}

function check(set: Layout[], size: Size, gap: number) {
  const onCells = blank(size);
  const middle = {x: size.width / 2, y: size.height / 2};
  for (const {id} of set) {
    const panels = layoutPanels(size, MARGIN, gap, id);
    const cells = pressWay(emptyPlan(onCells), [middle], {kind: 'layout', layout: id}, optionsWith(gap));
    const black = plannedLines(planChanges(cells.plan!)).filter(l => !l.white);
    expect([id, black.length, missing(black, panels)]).toEqual([id, 4 * panels.length, []]);
    const page = {size, margin: MARGIN, panels: [areaIn({size, margin: MARGIN})], loose: []};
    const outlines = pressOutlines(emptyOutlinePlan(page), ['area'], {kind: 'layout', layout: id}, optionsWith(gap));
    const boxes = outlinesNow(outlines.plan).panels.map(o => ({
      left: Math.min(...o.corners.map(p => p.x)),
      top: Math.min(...o.corners.map(p => p.y)),
      right: Math.max(...o.corners.map(p => p.x)),
      bottom: Math.max(...o.corners.map(p => p.y)),
    }));
    const inOrder = (list: Rect[]) => [...list].sort((a, b) => a.top - b.top || a.left - b.left);
    expect([id, inOrder(boxes)]).toEqual([id, inOrder(panels)]);
  }
}

describe.each([
  ['upright', UPRIGHT_LAYOUTS, {width: 1920, height: 2560}, {width: 1404, height: 1872}],
  ['landscape', LANDSCAPE_LAYOUTS, {width: 2560, height: 1920}, {width: 1872, height: 1404}],
] as const)('the planner cuts the %s layouts as their pictures show', (_name, set, large, small) => {
  it.each([12, 48, 96])('with gaps of %i px on a Manta page', gap => check(set, large, gap));
  it('with gaps of 48 px on the smaller page', () => check(set, small, 48));

  // The pictures of the page draw the width of `options.units`, also with "Same as template".
  it('in the width the pictures show, with "Same as template" too', () => {
    const page = {size: large, margin: MARGIN, panels: [areaIn({size: large, margin: MARGIN})], loose: []};
    for (const {id} of set) {
      const done = pressOutlines(emptyOutlinePlan(page), ['area'], {kind: 'layout', layout: id}, {...optionsWith(48), units: 576, matchTemplate: true});
      const widths = outlinesNow(done.plan).panels.flatMap(o => o.sides.map(s => (s.state === 'drawn' ? s.units : s.state)));
      expect([id, [...new Set(widths)]]).toEqual([id, [576]]);
    }
  });
});
