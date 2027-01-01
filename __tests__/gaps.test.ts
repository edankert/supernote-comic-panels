/**
 * TASK-0030: two gaps, one between panels side by side and one between panels one above the other, from 12 to 96 px. A
 * split whose gap is narrower than the Border width plus 4 px is refused. Across the narrowest gap the walls join the two
 * panels' lines into one border; each panel must still find its own line.
 */
import '../testing/plainGrids';
import {gridPanels, sameGaps, sameMargins, type Gaps} from '../src/layouts';
import {findPanel} from '../src/panels';
import {applyPageStrokes, emptyGrid, type CellGrid, type PageStroke} from '../src/pixels';
import {GAP_TOO_NARROW_MESSAGE} from '../src/plan';
import {
  GAP_BORDER_ROOM_PX,
  gapTooNarrow,
  gapsUsed,
  newPanels,
  ownLinesNow,
  ownSides,
  panelAtPoint,
  panelFrame,
  planMerge,
  planSplit,
  wallsWithPlan,
  type LineChange,
  type PlannedChange,
  type PlannedLine,
  type SelectedPanel,
  type SplitWay,
} from '../src/edits';
import type {Point, Rect} from '../src/geometry';

const PAGE = {width: 800, height: 1000};
const MARGIN = sameMargins(120);
const P: Rect = {left: 100, top: 100, right: 700, bottom: 900};
/** Border width 0.3 (4 px), the thinnest the screen offers, and 0.5 (6 px), in pen units. */
const THIN = 384;
const UNITS = 576;
const GAPS: Gaps = {sideBySide: 20, stacked: 40};

function wallsOf(rects: Rect[], width = 6): CellGrid {
  const strokes: PageStroke[] = rects.flatMap(r => [
    [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
    [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
    [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
    [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
  ]).map((points, order) => ({points, white: false, order, straight: true, widthPx: width}));
  return applyPageStrokes(emptyGrid(PAGE), strokes).walls;
}
function select(walls: CellGrid, p: Point): SelectedPanel {
  const found = panelAtPoint(walls, PAGE, MARGIN, p);
  if ('kind' in found) {
    throw new Error('no panel at ' + JSON.stringify(p));
  }
  return found;
}
const uprights = (lines: PlannedLine[]) => [...new Set(lines.filter(l => !l.white && l.a.x === l.b.x).map(l => l.a.x))].sort((a, b) => a - b);
const levels = (lines: PlannedLine[]) => [...new Set(lines.filter(l => !l.white && l.a.y === l.b.y).map(l => l.a.y))].sort((a, b) => a - b);
/** The spaces between neighbouring line middles that are not a panel: the gaps. */
const spaces = (at: number[]) => at.slice(1).map((v, i) => v - at[i]);
function split(walls: CellGrid, at: Point, way: SplitWay, gaps: Gaps = GAPS, units = UNITS): LineChange {
  const {change, refused} = planSplit(walls, [select(walls, at)], way, {gaps, units});
  expect(refused).toEqual([]);
  if (!change) {
    throw new Error('nothing split');
  }
  return change;
}

describe('two gaps: side by side and one above the other', () => {
  it('a grid of cells takes the side-by-side gap between columns and the one-above-the-other gap between rows', () => {
    const parts = gridPanels(P, 3, 2, GAPS);
    expect(parts).toHaveLength(6);
    const [a, b, c, d] = parts;
    expect(b.left - a.right).toBe(20);
    expect(c.left - b.right).toBe(20);
    expect(d.top - a.bottom).toBe(40);
    // The outer edges stay where the panel's are.
    expect(Math.min(...parts.map(r => r.left))).toBe(P.left);
    expect(Math.max(...parts.map(r => r.bottom))).toBe(P.bottom);
  });

  it('Grid 3 across by 2 down: the upright lines are 20 px apart across each gap, the level ones 40 px', () => {
    const change = split(wallsOf([P]), {x: 400, y: 500}, {kind: 'grid', across: 3, down: 2});
    const xs = uprights(change.lines);
    const ys = levels(change.lines);
    // Two upright gaps and one level gap, inside the old border.
    expect(xs).toHaveLength(4);
    expect(spaces(xs).filter(s => s < 100)).toEqual([20, 20]);
    expect(ys).toHaveLength(2);
    expect(spaces(ys)).toEqual([40]);
  });

  it('a layout takes the same two gaps: 2 x 2 has one upright gap of 20 px and one level gap of 40 px', () => {
    const parts = newPanels(P, {kind: 'layout', layout: 'grid2x2'}, GAPS) as Rect[];
    expect(parts[1].left - parts[0].right).toBe(20);
    expect(parts[2].top - parts[0].bottom).toBe(40);
    const change = split(wallsOf([P]), {x: 400, y: 500}, {kind: 'layout', layout: 'grid2x2'});
    expect(spaces(uprights(change.lines))).toEqual([20]);
    expect(spaces(levels(change.lines))).toEqual([40]);
  });

  it('Manual takes the gap of its direction', () => {
    const across = split(wallsOf([P]), {x: 400, y: 500}, {kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.5, to: 0.5}]});
    expect(spaces(uprights(across.lines))).toEqual([20]);
    const down = split(wallsOf([P]), {x: 400, y: 500}, {kind: 'tap', cuts: [{direction: 'stacked', from: 0.5, to: 0.5}]});
    expect(spaces(levels(down.lines))).toEqual([40]);
    // The new panels of a straight cut, with the same gaps.
    const [left, right] = newPanels(P, {kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.5, to: 0.5}]}, GAPS) as Rect[];
    expect(right.left - left.right).toBe(20);
    const [upper, lower] = newPanels(P, {kind: 'tap', cuts: [{direction: 'stacked', from: 0.5, to: 0.5}]}, GAPS) as Rect[];
    expect(lower.top - upper.bottom).toBe(40);
  });

  it('a way uses only the gaps it needs: one column needs no side-by-side gap, one row no one-above-the-other gap', () => {
    expect(gapsUsed({kind: 'grid', across: 3, down: 1})).toEqual(['sideBySide']);
    expect(gapsUsed({kind: 'grid', across: 1, down: 2})).toEqual(['stacked']);
    expect(gapsUsed({kind: 'grid', across: 2, down: 2})).toEqual(['sideBySide', 'stacked']);
    expect(gapsUsed({kind: 'layout', layout: 'rows3'})).toEqual(['stacked']);
    expect(gapsUsed({kind: 'layout', layout: 'up:AB/AC'})).toEqual(['sideBySide', 'stacked']);
    expect(gapsUsed({kind: 'tap', cuts: [{direction: 'stacked', from: 0.5, to: 0.5}]})).toEqual(['stacked']);
    expect(gapsUsed({kind: 'tap', cuts: []})).toEqual([]);
  });
});

describe('a gap too narrow for the Border width', () => {
  // Border width 1.0 is 12 px: a gap needs 16 px.
  const WIDE = 1152;

  it('refuses a split whose gap is less than the Border width plus 4 px, with a sentence, and plans nothing', () => {
    expect(GAP_BORDER_ROOM_PX).toBe(4);
    const walls = wallsOf([P]);
    const panel = select(walls, {x: 400, y: 500});
    const narrow = {gaps: {sideBySide: 12, stacked: 48}, units: WIDE};
    const r = planSplit(walls, [panel], {kind: 'grid', across: 2, down: 1}, narrow);
    expect(r.change).toBeNull();
    expect(r.refused).toEqual([{point: panel.point, message: GAP_TOO_NARROW_MESSAGE}]);
    // The same gap with a cut side by side is refused too.
    expect(planSplit(walls, [panel], {kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.5, to: 0.5}]}, narrow).refused).toHaveLength(1);
    // One above the other uses the other gap, which is wide enough.
    expect(planSplit(walls, [panel], {kind: 'grid', across: 1, down: 2}, narrow).change).not.toBeNull();
    expect(planSplit(walls, [panel], {kind: 'tap', cuts: [{direction: 'stacked', from: 0.5, to: 0.5}]}, narrow).change).not.toBeNull();
  });

  it('allows exactly the Border width plus 4 px', () => {
    expect(gapTooNarrow({kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(15), units: WIDE})).toBe(true);
    expect(gapTooNarrow({kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(16), units: WIDE})).toBe(false);
    // The thinnest border (4 px) takes the narrowest gap (12 px).
    expect(gapTooNarrow({kind: 'grid', across: 2, down: 2}, {gaps: sameGaps(12), units: THIN})).toBe(false);
  });

  it('a merge uses no gap, so the gaps never refuse it', () => {
    const halves = newPanels(P, {kind: 'grid', across: 2, down: 1}, 48) as Rect[];
    const walls = wallsOf(halves);
    const r = planMerge(walls, [select(walls, {x: 200, y: 500}), select(walls, {x: 600, y: 500})], {gaps: sameGaps(12), units: WIDE});
    expect('change' in r).toBe(true);
  });
});

describe('the narrowest gap (12 px) with the thinnest border (4 px)', () => {
  const walls = wallsOf([P], 3);
  const first = split(walls, {x: 400, y: 500}, {kind: 'grid', across: 2, down: 1}, sameGaps(12), THIN);
  const changes: PlannedChange[] = [first];
  const after = wallsWithPlan(walls, changes);
  const ctx = {walls, changes, page: null};
  const [lineA, lineB] = uprights(first.lines);

  it('draws the two new borders 12 px apart', () => {
    expect(lineB - lineA).toBe(12);
  });

  it('is found as two panels, one on each side of the gap', () => {
    const left = findPanel(after, {x: 200, y: 500});
    const right = findPanel(after, {x: 600, y: 500});
    expect(left.kind).toBe('panel');
    expect(right.kind).toBe('panel');
    if (left.kind === 'panel' && right.kind === 'panel') {
      expect(left.bounds.right).toBeLessThanOrEqual(lineA);
      expect(right.bounds.left).toBeGreaterThanOrEqual(lineB);
    }
  });

  it("each panel takes its own line as its side, not its neighbour's, though the walls join the two into one border", () => {
    const a = select(after, {x: 200, y: 500});
    const b = select(after, {x: 600, y: 500});
    const own = ownLinesNow(changes, null);
    // The walls see one border across the whole gap.
    expect(panelFrame(after, a).sides.right.thickness).toBeGreaterThan(12);
    expect(ownSides(panelFrame(after, a), own).right?.a.x).toBe(lineA);
    expect(ownSides(panelFrame(after, b), own).left?.a.x).toBe(lineB);
    // Splitting the left panel again takes away its own right line and redraws it; the neighbour's line stays.
    const again = planSplit(after, [a], {kind: 'grid', across: 1, down: 2}, {gaps: sameGaps(12), units: THIN}, ctx).change as LineChange;
    const taken = (again.removes ?? []).filter(l => l.a.x === l.b.x).map(l => l.a.x);
    expect(taken).toContain(lineA);
    expect(taken).not.toContain(lineB);
  });

  it('merging the two panels back takes both lines away and closes the gap at both ends', () => {
    const r = planMerge(after, [select(after, {x: 200, y: 500}), select(after, {x: 600, y: 500})], {gaps: sameGaps(12), units: THIN}, ctx);
    if ('message' in r) {
      throw new Error(r.message);
    }
    const taken = (r.change.removes ?? []).filter(l => l.a.x === l.b.x).map(l => l.a.x);
    expect(taken.sort((x, y) => x - y)).toEqual([lineA, lineB]);
    const merged = findPanel(wallsWithPlan(walls, [...changes, r.change]), {x: 200, y: 500});
    expect(merged.kind).toBe('panel');
    if (merged.kind === 'panel') {
      expect(merged.bounds.right).toBeGreaterThan(lineB);
    }
  });
});
