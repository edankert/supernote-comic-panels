import '../testing/plainGrids';
import {LAYOUTS, layoutPanels, sameMargins, type LayoutId, sameGaps} from '../src/layouts';
import {findPanel} from '../src/panels';
import {applyPageStrokes, cellIn, emptyGrid, inkMapFromRaw, regionBounds, type CellGrid, type PageStroke} from '../src/pixels';
import {
  MERGE_TWO_MESSAGE,
  NOT_NEIGHBOURS_MESSAGE,
  NOT_RECTANGLE_MESSAGE,
  PANEL_TOO_SMALL_MESSAGE,
  LINE_NO_PANEL_MESSAGE,
  VERTICAL_LINE_SIDES_MESSAGE,
  HORIZONTAL_LINE_SIDES_MESSAGE,
  lineTooNarrowLine,
  GAP_TOO_NARROW_MESSAGE,
  SELECTION_BUTTONS,
  SLANTED_CROSS_MESSAGE,
  SLANTED_NOT_OWN_MESSAGE,
  MERGE_SLANTED_GAP_MESSAGE,
  userStraightLines,
  angleLabel,
  WHITE_PEN,
  NOTHING_DRAWN_MESSAGE,
  NOT_FOUR_REMOVE_MESSAGE,
  SELECT_PANEL_FIRST_MESSAGE,
  SHARED_SIDE_STAYS_MESSAGE,
  TEMPLATE_PANELS_STAY_MESSAGE,
  SAME_STYLE_MESSAGE,
  SHARED_SIDE_STYLE_MESSAGE,
  MOVE_BORDER_HINT_MESSAGE,
  OUTER_SLANT_SIDES_MESSAGE,
  pageLinesFor,
  selectionLine,
  splitRefusedLine,
  writeTag,
} from '../src/plan';
import type {ReadElement} from '../src/panels';
import {
  OWN_SIDE_REACH_PX,
  WHITE_EDGE_PX,
  WHITE_MARK_PAD_PX,
  cutDirections,
  cutsProblem,
  gapsUsed,
  awayFrom,
  borderUnder,
  heldMiddle,
  heldNumbers,
  lineSnapTargets,
  linesOfWay,
  moveGrip,
  nudgeLine,
  snapGripAngle,
  snapLine,
  type HeldLine,
  borderAt,
  canMerge,
  clearLabels,
  clearPanels,
  cutProblem,
  cutsOnPage,
  fourSidedPanel,
  isQuad,
  quadPoint,
  linePixels,
  ownLinesNow,
  spanOf,
  splitLines,
  SNAP_STRAIGHT_PX,
  MIN_PANEL_PX,
  emptyPageArea,
  emptyPagePanel,
  isNewPage,
  insideMargin,
  isNoSplit,
  isRectangle,
  lineBox,
  markOver,
  newPanels,
  ownSides,
  panelAtPoint,
  panelFrame,
  planMerge,
  planPageLine,
  planCounts,
  planSplit,
  plannedClears,
  plannedLines,
  resolveSelection,
  toggleSelection,
  wallsWithPlan,
  whiteMarkWidth,
  type LineChange,
  type PageLine,
  type OwnLine,
  type PageLines,
  type PlanContext,
  type PlannedChange,
  type PlannedLine,
  type SelectedPanel,
  type SplitWay,
  type EvenWay,
  type Cut,
  type CutEnds,
  type QuadFrame,
  type SlantBorder,
  NUDGE_PX,
  SNAP_REACH_PX,
  innerEdges,
  snapTargets,
  splitShape,
  coversPixel,
  coverOf,
  slantedWhites,
  coverStretch,
  removedPageLines,
  planRemove,
  planStyle,
  planMoveBorder,
  planSlantBorder,
  planToEdge,
  moveGap,
  moveSnapTargets,
  nearestTarget,
  takeStretch,
  continuation,
  newBorderWidth,
} from '../src/edits';
import type {Point, Rect} from '../src/geometry';

const PAGE = {width: 800, height: 1000};
const MARGIN = sameMargins(120);
/** Border width 0.5: 576 pen units, 6 px. */
const OPTIONS = {gaps: sameGaps(48), units: 576};
const P: Rect = {left: 100, top: 100, right: 700, bottom: 900};

/** The four lines of each box as black straight strokes `width` px wide, as this plugin draws a panel. */
function boxStrokes(rects: Rect[], width = 6): PageStroke[] {
  return rects.flatMap(r => [
    [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
    [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
    [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
    [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
  ]).map((points, order) => ({points, white: false, order, straight: true, widthPx: width}));
}
function wallsOf(rects: Rect[], width = 6): CellGrid {
  return applyPageStrokes(emptyGrid(PAGE), boxStrokes(rects, width)).walls;
}
function select(walls: CellGrid, p: Point): SelectedPanel {
  const found = panelAtPoint(walls, PAGE, MARGIN, p);
  if ('kind' in found) {
    throw new Error('no panel at ' + JSON.stringify(p) + ': ' + found.reason);
  }
  return found;
}
const middle = (r: Rect): Point => ({x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2});
const whites = (lines: PlannedLine[]) => lines.filter(l => l.white);
const blacks = (lines: PlannedLine[]) => lines.filter(l => !l.white);
/** True when a white mark covers the page point, as the finder paints it (square ends). */
const covered = (lines: PlannedLine[], p: Point) =>
  whites(lines).some(l => {
    const h = l.widthPx / 2;
    return p.x >= Math.min(l.a.x, l.b.x) - h && p.x <= Math.max(l.a.x, l.b.x) + h && p.y >= Math.min(l.a.y, l.b.y) - h && p.y <= Math.max(l.a.y, l.b.y) + h;
  });
/** The distinct panels the finder sees at these points, by their bounds. */
function panelsAt(walls: CellGrid, points: Point[]): Rect[] {
  const out: Rect[] = [];
  for (const p of points) {
    const f = findPanel(walls, p);
    if (f.kind === 'panel' && !out.some(b => JSON.stringify(b) === JSON.stringify(f.bounds))) {
      out.push(f.bounds);
    }
  }
  return out;
}
const overlaps = (a: Rect, b: Rect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
function splitOne(walls: CellGrid, at: Point, way: SplitWay): LineChange {
  const {change, refused} = planSplit(walls, [select(walls, at)], way, OPTIONS);
  expect(refused).toEqual([]);
  if (!change) {
    throw new Error('nothing split');
  }
  return change;
}

/** A border moved by `distance` with Snap on, as the release moves it. */
function snapMove(walls: CellGrid, panels: SelectedPanel[], side: Parameters<typeof moveSnapTargets>[2], distance: number, ctx: PlanContext) {
  const found = moveSnapTargets(walls, panels, side, ctx);
  const best = found && nearestTarget(found.targets, found.middle + distance);
  return found && best ? {distance: Math.round(best.at - found.middle), snapped: best.kind} : {distance, snapped: null};
}

describe('the four ways to split a rectangular panel', () => {
  const walls = wallsOf([P]);

  it('Grid 2 across by 2 down gives four panels with equal gaps, the outer edges unchanged and white where each gap meets the old border', () => {
    const change = splitOne(walls, middle(P), {kind: 'grid', across: 2, down: 2});
    const parts = newPanels(P, {kind: 'grid', across: 2, down: 2}, OPTIONS.gaps) as Rect[];
    expect(parts).toHaveLength(4);
    expect(parts[1].left - parts[0].right).toBe(48);
    expect(parts[2].top - parts[0].bottom).toBe(48);
    // White over the old border wherever a gap meets it: the top, bottom, left and right sides each once.
    expect(whites(change.lines)).toHaveLength(4);
    const gx = (parts[0].right + parts[1].left) / 2;
    const gy = (parts[0].bottom + parts[2].top) / 2;
    for (const p of [{x: gx, y: P.top}, {x: gx, y: P.bottom}, {x: P.left, y: gy}, {x: P.right, y: gy}]) {
      expect(covered(change.lines, p)).toBe(true);
    }
    // The white never reaches the old border beside the gap, which stays as the new panels' outer border.
    expect(covered(change.lines, {x: parts[0].right - 8, y: P.top})).toBe(false);
    expect(covered(change.lines, {x: parts[1].left + 8, y: P.top})).toBe(false);
    const after = wallsWithPlan(walls, [change]);
    const found = panelsAt(after, parts.map(middle));
    expect(found).toHaveLength(4);
    found.forEach((a, i) => found.slice(i + 1).forEach(b => expect(overlaps(a, b)).toBe(false)));
    const before = findPanel(walls, middle(P));
    if (before.kind !== 'panel') {
      throw new Error('no panel');
    }
    expect(Math.min(...found.map(b => b.left))).toBe(before.bounds.left);
    expect(Math.min(...found.map(b => b.top))).toBe(before.bounds.top);
    expect(Math.max(...found.map(b => b.right))).toBe(before.bounds.right);
    expect(Math.max(...found.map(b => b.bottom))).toBe(before.bounds.bottom);
    // The gap opens into the space outside, so a tap in it finds no panel.
    expect(findPanel(after, {x: gx, y: 300}).kind).toBe('none');
  });

  it('Layout fits each of the layouts inside the panel, and the finder sees each of its panels', () => {
    // "One panel" makes no split on a panel with a border, as Grid 1 by 1 does.
    expect(planSplit(walls, [select(walls, middle(P))], {kind: 'layout', layout: 'one'}, OPTIONS)).toEqual({change: null, refused: []});
    for (const layout of LAYOUTS.filter(l => l.cells.length > 1)) {
      const change = splitOne(walls, middle(P), {kind: 'layout', layout: layout.id});
      const parts = newPanels(P, {kind: 'layout', layout: layout.id}, OPTIONS.gaps) as Rect[];
      expect(parts).toHaveLength(layout.cells.length);
      for (const r of parts) {
        expect(r.left).toBeGreaterThanOrEqual(P.left);
        expect(r.right).toBeLessThanOrEqual(P.right);
        expect(r.top).toBeGreaterThanOrEqual(P.top);
        expect(r.bottom).toBeLessThanOrEqual(P.bottom);
      }
      expect(panelsAt(wallsWithPlan(walls, [change]), parts.map(middle))).toHaveLength(parts.length);
    }
  });

  it('a layout fitted into the page less the margin is the layout of the first version', () => {
    const inside = {left: 120, top: 120, right: PAGE.width - 120, bottom: PAGE.height - 120};
    for (const id of LAYOUTS.map(l => l.id) as LayoutId[]) {
      expect(newPanels(inside, {kind: 'layout', layout: id}, 48)).toEqual(layoutPanels(PAGE, MARGIN, 48, id));
    }
  });

  it('a placed cut a quarter of the way down, one above the other, puts the middle of the gap there', () => {
    const way: SplitWay = {kind: 'tap', cuts: [{direction: 'stacked', from: 0.25, to: 0.25}]};
    const change = splitOne(walls, middle(P), way);
    const parts = newPanels(P, way, 48) as Rect[];
    expect((parts[0].bottom + parts[1].top) / 2).toBe(300);
    expect(whites(change.lines)).toHaveLength(2);
    expect(blacks(change.lines)).toHaveLength(2);
    expect(panelsAt(wallsWithPlan(walls, [change]), parts.map(middle))).toHaveLength(2);
  });

  it('a placed cut has its gap centred on it, and uses the same shares in every selected panel', () => {
    const way: SplitWay = {kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.25, to: 0.25}]};
    const parts = newPanels(P, way, 48) as Rect[];
    expect((parts[0].right + parts[1].left) / 2).toBe(250);
    const small = {left: 0, top: 0, right: 300, bottom: 200};
    const other = newPanels(small, way, 48) as Rect[];
    expect((other[0].right + other[1].left) / 2).toBe(75);
  });

  it('a split that leaves a panel too small is refused with its sentence', () => {
    const {change, refused} = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 6, down: 1}, {gaps: sameGaps(100), units: 576});
    expect(change).toBeNull();
    expect(refused).toEqual([{point: middle(P), message: PANEL_TOO_SMALL_MESSAGE}]);
  });

  it('splits every selected panel, each in its own shape', () => {
    const a = {left: 60, top: 60, right: 380, bottom: 940};
    const b = {left: 430, top: 60, right: 740, bottom: 500};
    const two = wallsOf([a, b]);
    const way: SplitWay = {kind: 'grid', across: 1, down: 2};
    const {change} = planSplit(two, [select(two, middle(a)), select(two, middle(b))], way, OPTIONS);
    const after = wallsWithPlan(two, [change as LineChange]);
    const centres = [...(newPanels(a, way, 48) as Rect[]), ...(newPanels(b, way, 48) as Rect[])].map(middle);
    expect(panelsAt(after, centres)).toHaveLength(4);
  });
});

describe('a panel that is not a rectangle', () => {
  it('is refused by Split with its sentence, and nothing is planned for it', () => {
    // An L: a box with its lower right quarter shut off by two lines.
    const strokes = [
      ...boxStrokes([P]),
      {points: [{x: 400, y: 500}, {x: 700, y: 500}], white: false, order: 10, straight: true, widthPx: 6},
      {points: [{x: 400, y: 500}, {x: 400, y: 900}], white: false, order: 11, straight: true, widthPx: 6},
    ];
    const walls = applyPageStrokes(emptyGrid(PAGE), strokes).walls;
    const panel = select(walls, {x: 200, y: 200});
    expect(isRectangle(panel)).toBe(false);
    expect(planSplit(walls, [panel], {kind: 'grid', across: 2, down: 1}, OPTIONS)).toEqual({change: null, refused: [{point: {x: 200, y: 200}, message: NOT_RECTANGLE_MESSAGE}]});
  });
});

describe('the empty page', () => {
  const blank = emptyGrid(PAGE);

  it('counts as one panel: the page inside the margin', () => {
    const panel = emptyPagePanel(blank, PAGE, MARGIN, {x: 400, y: 500});
    expect(panel?.bounds).toEqual({left: 120, top: 120, right: 680, bottom: 880});
    expect(panel?.emptyPage).toBe(true);
    expect(emptyPagePanel(blank, PAGE, MARGIN, {x: 40, y: 500})).toBeNull();
  });

  it('is the page inside four margins that may differ, from 0 to 300 px', () => {
    const uneven = {top: 40, left: 200, bottom: 300, right: 0};
    expect(emptyPagePanel(blank, PAGE, uneven, {x: 400, y: 500})?.bounds).toEqual({left: 200, top: 40, right: 800, bottom: 700});
    expect(emptyPagePanel(blank, PAGE, uneven, {x: 150, y: 500})).toBeNull();
    expect(emptyPagePanel(blank, PAGE, uneven, {x: 400, y: 750})).toBeNull();
    expect(emptyPagePanel(blank, PAGE, sameMargins(0), {x: 5, y: 5})?.bounds).toEqual({left: 0, top: 0, right: 800, bottom: 1000});
    expect(insideMargin(PAGE, sameMargins(300))).toEqual({left: 300, top: 300, right: 500, bottom: 700});
    expect(insideMargin(PAGE, sameMargins(400))).toBeNull();
    // Grid 1 by 1 on the empty page is its outer border, along the four margins.
    const {change} = planSplit(blank, [select(blank, {x: 400, y: 500})], {kind: 'grid', across: 1, down: 1}, OPTIONS);
    expect(change).not.toBeNull();
    const panel = emptyPagePanel(blank, PAGE, uneven, {x: 400, y: 500}) as SelectedPanel;
    const framed = planSplit(blank, [panel], {kind: 'grid', across: 1, down: 1}, OPTIONS).change as LineChange;
    expect(blacks(framed.lines).map(l => [l.a, l.b])).toEqual([
      [{x: 200, y: 40}, {x: 800, y: 40}],
      [{x: 800, y: 40}, {x: 800, y: 700}],
      [{x: 800, y: 700}, {x: 200, y: 700}],
      [{x: 200, y: 700}, {x: 200, y: 40}],
    ]);
  });

  it('is no panel when a border crosses the page inside the margin, so a tap between panels finds none', () => {
    const walls = wallsOf([{left: 100, top: 100, right: 380, bottom: 900}, {left: 420, top: 100, right: 700, bottom: 900}]);
    expect(emptyPagePanel(walls, PAGE, MARGIN, {x: 400, y: 500})).toBeNull();
    expect(panelAtPoint(walls, PAGE, MARGIN, {x: 400, y: 500})).toEqual({kind: 'none', reason: 'whole-page'});
  });

  it('Split with Layout "2 x 2" plans the outer border and the four panels, with no white marks', () => {
    const panel = select(blank, {x: 400, y: 500});
    const {change} = planSplit(blank, [panel], {kind: 'layout', layout: 'grid2x2'}, OPTIONS);
    const lines = (change as LineChange).lines;
    expect(whites(lines)).toHaveLength(0);
    expect(blacks(lines)).toHaveLength(16);
    const parts = layoutPanels(PAGE, MARGIN, 48, 'grid2x2');
    expect(panelsAt(wallsWithPlan(blank, [change as LineChange]), parts.map(middle))).toEqual(
      parts.map(r => panelsAt(wallsWithPlan(blank, [change as LineChange]), [middle(r)])[0]),
    );
    expect(panelsAt(wallsWithPlan(blank, [change as LineChange]), parts.map(middle))).toHaveLength(4);
    // Once planned, the page is no longer empty.
    expect(emptyPagePanel(wallsWithPlan(blank, [change as LineChange]), PAGE, MARGIN, {x: 400, y: 500})).toBeNull();
  });

  it('its dashed rectangle is the page inside the margins, and only where a tap would select it', () => {
    expect(emptyPageArea(blank, PAGE, MARGIN)).toEqual({left: 120, top: 120, right: 680, bottom: 880});
    // Unequal margins move each side on its own.
    expect(emptyPageArea(blank, PAGE, {top: 40, left: 200, bottom: 300, right: 0})).toEqual({left: 200, top: 40, right: 800, bottom: 700});
    // Margins that leave no room: none.
    expect(emptyPageArea(blank, PAGE, sameMargins(400))).toBeNull();
    // One stray wall inside the margins, here a short level line of a ticked layer, leaves it (TASK-0056).
    const oneLine = applyPageStrokes(emptyGrid(PAGE), [{points: [{x: 300, y: 500}, {x: 340, y: 500}], white: false, order: 1, straight: true, widthPx: 6}]).walls;
    expect(emptyPageArea(oneLine, PAGE, MARGIN)).toEqual({left: 120, top: 120, right: 680, bottom: 880});
    expect(emptyPagePanel(oneLine, PAGE, MARGIN, {x: 600, y: 200})?.bounds).toEqual({left: 120, top: 120, right: 680, bottom: 880});
    // A wall in the margin, outside the rectangle, leaves it too.
    const inMargin = applyPageStrokes(emptyGrid(PAGE), [{points: [{x: 20, y: 500}, {x: 60, y: 500}], white: false, order: 1, straight: true, widthPx: 6}]).walls;
    expect(emptyPageArea(inMargin, PAGE, MARGIN)).toEqual({left: 120, top: 120, right: 680, bottom: 880});
    // Once a split of the empty page is planned, the walls with the plan have closed panels: none.
    const {change} = planSplit(blank, [select(blank, {x: 400, y: 500})], {kind: 'layout', layout: 'grid2x2'}, OPTIONS);
    expect(emptyPageArea(wallsWithPlan(blank, [change as LineChange]), PAGE, MARGIN)).toBeNull();
  });

  it('selection: a tap selects the empty page, a second tap unselects it', () => {
    const first = toggleSelection(blank, PAGE, MARGIN, [], {x: 400, y: 500});
    expect(first.outcome).toBe('added');
    expect(resolveSelection(blank, PAGE, MARGIN, first.points).panels[0].emptyPage).toBe(true);
    expect(toggleSelection(blank, PAGE, MARGIN, first.points, {x: 300, y: 300})).toEqual({points: [], outcome: 'removed'});
  });
});

describe('a new page: no closed panel, whatever stray lines it holds (TASK-0056)', () => {
  const INSIDE = {left: 120, top: 120, right: 680, bottom: 880};
  const stroke = (a: Point, b: Point, widthPx = 8): PageStroke => ({points: [a, b], white: false, order: 0, straight: true, widthPx});
  const page = (...strokes: PageStroke[]) => applyPageStrokes(emptyGrid(PAGE), strokes).walls;
  const blank = page();
  const stray = page(stroke({x: 200, y: 500}, {x: 600, y: 500}));
  const openU = page(stroke({x: 250, y: 300}, {x: 250, y: 700}), stroke({x: 250, y: 700}, {x: 550, y: 700}), stroke({x: 550, y: 700}, {x: 550, y: 300}));
  /** A box whose inside is `cells` empty cells wide and high. */
  const loop = (cells: number): CellGrid => {
    const g = emptyGrid(PAGE);
    for (let r = 0; r < cells + 2; r++) {
      for (let c = 0; c < cells + 2; c++) {
        g.cells[(100 + r) * g.cols + 100 + c] = r === 0 || c === 0 || r === cells + 1 || c === cells + 1 ? 1 : 0;
      }
    }
    return g;
  };

  it('a blank page, one 8 px stray line, and an open U of three lines are new; one closed box is not', () => {
    for (const walls of [blank, stray, openU]) {
      expect(isNewPage(walls)).toBe(true);
      expect(emptyPageArea(walls, PAGE, MARGIN)).toEqual(INSIDE);
    }
    expect(isNewPage(wallsOf([P]))).toBe(false);
    expect(emptyPageArea(wallsOf([P]), PAGE, MARGIN)).toBeNull();
  });

  it('a 16 px square alone leaves the page new; from 24 px inside, a square is a closed panel', () => {
    expect(isNewPage(page(stroke({x: 300, y: 300}, {x: 316, y: 300}, 4), stroke({x: 316, y: 300}, {x: 316, y: 316}, 4), stroke({x: 316, y: 316}, {x: 300, y: 316}, 4), stroke({x: 300, y: 316}, {x: 300, y: 300}, 4)))).toBe(true);
    expect([4, 5, 6].map(n => isNewPage(loop(n)))).toEqual([true, true, false]);
    // A tap inside the tiny loop selects the page, not the loop.
    expect(select(loop(4), {x: 410, y: 410}).bounds).toEqual(INSIDE);
  });

  it('a line of 4 px or more across the whole page makes two areas, so the page is not new', () => {
    expect(isNewPage(page(stroke({x: 0, y: 500}, {x: 800, y: 500}, 4)))).toBe(false);
  });

  it('a tap on or beside a stray line selects the area; a tap in the margin selects nothing', () => {
    for (const p of [{x: 400, y: 500}, {x: 400, y: 508}, {x: 400, y: 200}]) {
      expect(select(stray, p)).toMatchObject({emptyPage: true, bounds: INSIDE});
    }
    expect(toggleSelection(stray, PAGE, MARGIN, [{x: 400, y: 200}], {x: 400, y: 500})).toEqual({points: [], outcome: 'removed'});
    expect(panelAtPoint(stray, PAGE, MARGIN, {x: 40, y: 500})).toEqual({kind: 'none', reason: 'whole-page'});
    expect(panelAtPoint(stray, PAGE, MARGIN, {x: 900, y: 500})).toEqual({kind: 'none', reason: 'off-page'});
  });

  it('Grid 2 by 2, slanted cuts and "Same as template" plan the same lines as on a blank page: no white mark, nothing taken away', () => {
    // The stray lines lie on the margins and across them; one is this plugin's own line.
    const own = pageOf([
      element(0, {x: 120, y: 300}, {x: 120, y: 700}, writeTag('aaaaaa', 'b1')),
      element(1, {x: 200, y: 500}, {x: 600, y: 500}),
      element(2, {x: 400, y: 60}, {x: 400, y: 300}),
    ]);
    expect(isNewPage(own.walls)).toBe(true);
    const ways: SplitWay[] = [{kind: 'grid', across: 2, down: 2}, {kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.4, to: 0.6}]}];
    for (const way of ways) {
      for (const options of [OPTIONS, {...OPTIONS, matchTemplate: true}]) {
        const plain = planSplit(blank, [select(blank, {x: 400, y: 200})], way, options);
        const onStray = planSplit(own.walls, [select(own.walls, {x: 400, y: 200})], way, options, own.ctx());
        expect(onStray).toEqual(plain);
        expect(onStray.change?.removes).toBeUndefined();
        expect(whites(onStray.change?.lines ?? [])).toHaveLength(0);
      }
    }
    expect(blacks(planSplit(stray, [select(stray, {x: 400, y: 200})], ways[0], OPTIONS).change?.lines ?? [])).toHaveLength(16);
  });

  it('answers as a panel search at every cell would, on pages of random lines', () => {
    let seed = 7;
    const next = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return Math.floor((seed / 2147483648) * n);
    };
    const answers = new Set<boolean>();
    for (let k = 0; k < 60; k++) {
      const g = emptyGrid({width: 120, height: 160});
      for (let i = 0; i < 6 + (k % 6); i++) {
        const [level, at, from, to] = [next(2) === 0, next(40), next(20), 10 + next(30)];
        for (let j = from; j <= to; j++) {
          const [c, r] = level ? [j, at] : [at, j];
          if (c < g.cols && r < g.rows) {
            g.cells[r * g.cols + c] = 1;
          }
        }
      }
      let closed = false;
      for (let i = 0; i < g.cells.length; i++) {
        if (g.cells[i] === 0) {
          const f = findPanel(g, {x: ((i % g.cols) + 0.5) * g.cell, y: (Math.floor(i / g.cols) + 0.5) * g.cell});
          closed = closed || (f.kind === 'panel' && f.bounds.right - f.bounds.left >= MIN_PANEL_PX && f.bounds.bottom - f.bounds.top >= MIN_PANEL_PX);
        }
      }
      expect(isNewPage(g)).toBe(!closed);
      answers.add(closed);
    }
    expect(answers.size).toBe(2);
  });
});

describe('Merge', () => {
  const A = {left: 100, top: 100, right: 376, bottom: 900};
  const B = {left: 424, top: 100, right: 700, bottom: 900};

  it('two neighbours: white over both facing borders along the shared stretch, black lines closing the gap at both ends', () => {
    const walls = wallsOf([A, B]);
    const result = planMerge(walls, [select(walls, middle(A)), select(walls, middle(B))], OPTIONS);
    if (!('change' in result)) {
      throw new Error(result.message);
    }
    const lines = result.change.lines;
    expect(whites(lines)).toHaveLength(2);
    expect(blacks(lines)).toHaveLength(2);
    for (const y of [300, 500, 700]) {
      expect(covered(lines, {x: 376, y})).toBe(true);
      expect(covered(lines, {x: 424, y})).toBe(true);
    }
    // The closing lines run level across the gap, at the top and the bottom border.
    const ys = blacks(lines).map(l => [l.a.y, l.b.y]);
    expect(ys.every(([a, b]) => a === b)).toBe(true);
    expect(ys.map(([a]) => a).sort((x, y) => x - y)).toEqual([102, 902]);
    // The corners of the old panels stay.
    expect(covered(lines, {x: 376, y: 100})).toBe(false);
    expect(covered(lines, {x: 376, y: 900})).toBe(false);
    const after = wallsWithPlan(walls, [result.change]);
    const merged = panelsAt(after, [middle(A), middle(B), {x: 400, y: 500}]);
    expect(merged).toHaveLength(1);
    expect(isRectangle(select(after, middle(A)))).toBe(true);
  });

  it('panels that are not neighbours are refused, and so is a single panel', () => {
    const C = {left: 100, top: 100, right: 300, bottom: 900};
    const D = {left: 340, top: 100, right: 460, bottom: 900};
    const E = {left: 500, top: 100, right: 700, bottom: 900};
    const walls = wallsOf([C, D, E]);
    expect(planMerge(walls, [select(walls, middle(C)), select(walls, middle(E))], OPTIONS)).toEqual({message: NOT_NEIGHBOURS_MESSAGE});
    expect(canMerge(walls, [select(walls, middle(C)), select(walls, middle(E))])).toBe(false);
    expect(canMerge(walls, [select(walls, middle(C)), select(walls, middle(D))])).toBe(true);
    expect(planMerge(walls, [select(walls, middle(C))], OPTIONS)).toEqual({message: MERGE_TWO_MESSAGE});
  });

  it('an L shape is allowed: it is found as one panel, can be merged, and is refused by Split', () => {
    const tall = {left: 100, top: 100, right: 376, bottom: 900};
    const upper = {left: 424, top: 100, right: 700, bottom: 476};
    const lower = {left: 424, top: 524, right: 700, bottom: 900};
    const walls = wallsOf([tall, upper, lower]);
    const result = planMerge(walls, [select(walls, middle(tall)), select(walls, middle(upper))], OPTIONS);
    if (!('change' in result)) {
      throw new Error(result.message);
    }
    const after = wallsWithPlan(walls, [result.change]);
    expect(panelsAt(after, [middle(tall), middle(upper)])).toHaveLength(1);
    expect(panelsAt(after, [middle(tall), middle(lower)])).toHaveLength(2);
    const L = select(after, middle(tall));
    expect(isRectangle(L)).toBe(false);
    expect(planSplit(after, [L], {kind: 'grid', across: 2, down: 1}, OPTIONS).refused[0].message).toBe(NOT_RECTANGLE_MESSAGE);
    // The L merged with the panel left over gives back one rectangle.
    const again = planMerge(after, [L, select(after, middle(lower))], OPTIONS);
    if (!('change' in again)) {
      throw new Error(again.message);
    }
    const whole = wallsWithPlan(walls, [result.change, again.change]);
    expect(panelsAt(whole, [middle(tall), middle(upper), middle(lower)])).toHaveLength(1);
    expect(isRectangle(select(whole, middle(tall)))).toBe(true);
  });

  it('two panels with one shared border and no gap: white over that border, and no closing lines', () => {
    const walls = wallsOf([{left: 100, top: 100, right: 700, bottom: 900}]);
    const cut = applyPageStrokes(walls, [{points: [{x: 400, y: 100}, {x: 400, y: 900}], white: false, order: 0, straight: true, widthPx: 6}]).walls;
    const result = planMerge(cut, [select(cut, {x: 200, y: 500}), select(cut, {x: 600, y: 500})], OPTIONS);
    if (!('change' in result)) {
      throw new Error(result.message);
    }
    expect(whites(result.change.lines)).toHaveLength(1);
    expect(blacks(result.change.lines)).toHaveLength(0);
    expect(panelsAt(wallsWithPlan(cut, [result.change]), [{x: 200, y: 500}, {x: 600, y: 500}])).toHaveLength(1);
  });

  it('four panels around a crossing of gaps become one rectangle, with no square of gap shut inside', () => {
    const rects = [
      {left: 100, top: 100, right: 376, bottom: 476},
      {left: 424, top: 100, right: 700, bottom: 476},
      {left: 100, top: 524, right: 376, bottom: 900},
      {left: 424, top: 524, right: 700, bottom: 900},
    ];
    const walls = wallsOf(rects);
    const result = planMerge(walls, rects.map(r => select(walls, middle(r))), OPTIONS);
    if (!('change' in result)) {
      throw new Error(result.message);
    }
    const after = wallsWithPlan(walls, [result.change]);
    expect(panelsAt(after, [...rects.map(middle), {x: 400, y: 500}])).toHaveLength(1);
    expect(isRectangle(select(after, {x: 400, y: 500}))).toBe(true);
  });

  it('three panels in an L: the inner corner of the old panel is covered and the gap is closed', () => {
    const rects = [
      {left: 100, top: 100, right: 376, bottom: 476},
      {left: 424, top: 100, right: 700, bottom: 476},
      {left: 100, top: 524, right: 376, bottom: 900},
      {left: 424, top: 524, right: 700, bottom: 900},
    ];
    const walls = wallsOf(rects);
    const result = planMerge(walls, rects.slice(0, 3).map(r => select(walls, middle(r))), OPTIONS);
    if (!('change' in result)) {
      throw new Error(result.message);
    }
    expect(covered(result.change.lines, {x: 376, y: 476})).toBe(true);
    const after = wallsWithPlan(walls, [result.change]);
    expect(panelsAt(after, rects.slice(0, 3).map(middle))).toHaveLength(1);
    expect(panelsAt(after, rects.map(middle))).toHaveLength(2);
    expect(findPanel(after, {x: 400, y: 500}).kind).toBe('none');
  });
});

describe('planned panels are found by a tap and can be changed again', () => {
  it('split, then merge two of the new panels, then split the merged panel', () => {
    const walls = wallsOf([P]);
    const split = splitOne(walls, middle(P), {kind: 'grid', across: 3, down: 1});
    const parts = newPanels(P, {kind: 'grid', across: 3, down: 1}, 48) as Rect[];
    let changes: PlannedChange[] = [split];
    let now = wallsWithPlan(walls, changes);
    expect(panelsAt(now, parts.map(middle))).toHaveLength(3);
    const merge = planMerge(now, [select(now, middle(parts[0])), select(now, middle(parts[1]))], OPTIONS);
    if (!('change' in merge)) {
      throw new Error(merge.message);
    }
    changes = [...changes, merge.change];
    now = wallsWithPlan(walls, changes);
    expect(panelsAt(now, parts.map(middle))).toHaveLength(2);
    const merged = select(now, middle(parts[0]));
    expect(isRectangle(merged)).toBe(true);
    const again = planSplit(now, [merged], {kind: 'grid', across: 1, down: 2}, OPTIONS);
    changes = [...changes, again.change as LineChange];
    now = wallsWithPlan(walls, changes);
    expect(panelsAt(now, [{x: middle(parts[0]).x, y: 200}, {x: middle(parts[0]).x, y: 800}, {x: middle(parts[1]).x, y: 200}, middle(parts[2])])).toHaveLength(3);
    // Without the second split, the merge before it stays.
    expect(panelsAt(wallsWithPlan(walls, changes.slice(0, 2)), parts.map(middle))).toHaveLength(2);
  });
});

describe('the white mark is wider than the border under it', () => {
  /** A picture of the page as the template gives it, as raw PNG rows: white, with black boxes. */
  function picture(boxes: {rect: Rect; thick: number}[]): Uint8Array {
    const {width, height} = PAGE;
    const raw = new Uint8Array(height * (width * 4 + 1));
    raw.fill(255);
    for (let y = 0; y < height; y++) {
      raw[y * (width * 4 + 1)] = 0;
    }
    const ink = (x: number, y: number) => {
      const i = y * (width * 4 + 1) + 1 + x * 4;
      raw[i] = 0;
      raw[i + 1] = 0;
      raw[i + 2] = 0;
    };
    for (const {rect, thick} of boxes) {
      for (let y = rect.top; y < rect.bottom; y++) {
        for (let x = rect.left; x < rect.right; x++) {
          const onEdge = x < rect.left + thick || x >= rect.right - thick || y < rect.top + thick || y >= rect.bottom - thick;
          if (onEdge) {
            ink(x, y);
          }
        }
      }
    }
    return raw;
  }

  it('on the template: measured at the place of the mark, for a thin and a thick border', () => {
    const thin = {left: 102, top: 102, right: 380, bottom: 900};
    const thick = {left: 420, top: 102, right: 700, bottom: 900};
    const template = inkMapFromRaw(picture([{rect: thin, thick: 2}, {rect: thick, thick: 12}]), PAGE.width, PAGE.height);
    const thinCut = borderAt(template, {x: 240, y: 110}, 'top');
    const thickCut = borderAt(template, {x: 560, y: 120}, 'top');
    expect(thinCut?.thickness).toBeGreaterThanOrEqual(2);
    expect(thinCut?.thickness).toBeLessThanOrEqual(2 + 8);
    expect(thickCut?.thickness).toBeGreaterThanOrEqual(12);
    expect(thickCut?.thickness).toBeLessThanOrEqual(12 + 8);
    for (const [cut, ink] of [[thinCut, 2], [thickCut, 12]] as const) {
      expect(whiteMarkWidth(cut?.thickness ?? 0)).toBeGreaterThanOrEqual(ink + 2 * WHITE_EDGE_PX);
    }
    // A split of each panel puts a wider white mark over the thick border than over the thin one, and each covers its border.
    const width = (r: Rect) => {
      const change = splitOne(template, middle(r), {kind: 'grid', across: 2, down: 1});
      const marks = whites(change.lines);
      const topMark = marks.find(l => Math.abs(l.a.y - r.top) < 12) as PlannedLine;
      const inkMiddle = r.top + (r === thin ? 1 : 6);
      // The pixels the mark covers across itself (`linePixels`), from the pad above the ink to the pad below it.
      const [first, last] = linePixels(topMark.a.y, topMark.widthPx);
      expect(first).toBeLessThanOrEqual(r.top - WHITE_EDGE_PX);
      expect(last).toBeGreaterThanOrEqual(r.top + (r === thin ? 2 : 12) - 1 + WHITE_EDGE_PX);
      expect(inkMiddle).toBeGreaterThan(0);
      return topMark.widthPx;
    };
    expect(width(thick)).toBeGreaterThan(width(thin));
  });

  it('over a line this plugin drew: at least its width plus the same few pixels on each side', () => {
    const walls = wallsOf([P], 10);
    const cut = borderAt(walls, {x: 400, y: 110}, 'top');
    expect(cut?.thickness).toBeGreaterThanOrEqual(10);
    expect(whiteMarkWidth(cut?.thickness ?? 0)).toBeGreaterThanOrEqual(10 + 2 * WHITE_MARK_PAD_PX);
    const frame = panelFrame(walls, select(walls, middle(P)));
    expect(Math.abs(frame.rect.top - P.top)).toBeLessThanOrEqual(4);
  });

  it('one white line covers a box: along its longer side, stopping half its width short of each end', () => {
    expect(markOver({left: 100, top: 90, right: 160, bottom: 110})).toMatchObject({a: {x: 110, y: 100}, b: {x: 150, y: 100}, widthPx: 20, penColor: WHITE_PEN});
    expect(markOver({left: 94, top: 100, right: 106, bottom: 120})).toMatchObject({widthPx: 12, a: {x: 100, y: 106}, b: {x: 100, y: 114}});
  });
});

describe('the planned changes as Draw puts them in', () => {
  it('white marks before black lines within each change, oldest change first, each with its tag part', () => {
    const line = (white: boolean, x: number): PlannedLine => ({a: {x, y: 0}, b: {x, y: 10}, white, widthPx: 6, units: 576, penColor: white ? WHITE_PEN : 0});
    const changes: PlannedChange[] = [
      {kind: 'split', points: [], lines: [line(false, 1), line(true, 2)]},
      {kind: 'clear', point: {x: 1, y: 1}, layerIds: [0], across: 'keep', count: 3},
      {kind: 'merge', points: [], lines: [line(true, 3), line(false, 4)]},
    ];
    expect(plannedLines(changes).map(l => [l.a.x, l.part])).toEqual([
      [2, 'w1'],
      [1, 'b1'],
      [3, 'w2'],
      [4, 'b2'],
    ]);
    expect(plannedClears(changes)).toHaveLength(1);
    expect(wallsWithPlan(emptyGrid(PAGE), [])).toEqual(emptyGrid(PAGE));
  });

  it('a line asked about many pixels covers the same pixels as coversPixel says', () => {
    let seed = 11;
    const next = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return Math.floor(seed / 65536) % n;
    };
    for (let round = 0; round < 200; round++) {
      const a = {x: 100 + next(40) + next(4) / 4, y: 100 + next(40) + next(2) / 2};
      // Some lines have no length, some are level or upright, the rest slanted.
      const kind = next(4);
      const b = kind === 0 ? {...a} : kind === 1 ? {x: a.x + next(30), y: a.y} : {x: a.x + next(30) - 15, y: a.y + next(30) - 15};
      const l = {a, b, widthPx: 1 + next(24) + next(2) / 2, white: next(2) === 0};
      const covers = coverOf(l);
      for (let y = 80; y < 170; y++) {
        for (let x = 80; x < 170; x++) {
          if (covers(x, y) !== coversPixel(l, x, y)) {
            throw new Error(`differs at ${x},${y} for ${JSON.stringify(l)}`);
          }
        }
      }
    }
  });

  it('leaves out each planned line that a later change takes away, as a look through every later change finds it', () => {
    // The rule as it was written before TASK-0085's twelfth round: for each line, every later change is looked through.
    const sameEndsSlow = (p: {a: Point; b: Point}, q: {a: Point; b: Point}) =>
      (p.a.x === q.a.x && p.a.y === q.a.y && p.b.x === q.b.x && p.b.y === q.b.y) || (p.a.x === q.b.x && p.a.y === q.b.y && p.b.x === q.a.x && p.b.y === q.a.y);
    const slow = (changes: PlannedChange[]) =>
      changes.flatMap((c, i) =>
        c.kind === 'clear'
          ? []
          : [...c.lines.filter(x => x.white), ...c.lines.filter(x => !x.white)].filter(
              l => !changes.slice(i + 1).some(d => d.kind !== 'clear' && d.removes?.some(r => r.kind === 'planned' && !!r.white === l.white && sameEndsSlow(r, l))),
            ),
      );
    let seed = 7;
    const next = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return Math.floor(seed / 65536) % n;
    };
    // Few distinct ends, so lines often share them, in either order; -0 and 0 are the same end.
    const ends = [0, -0, 5];
    const point = (): Point => ({x: ends[next(ends.length)], y: ends[next(ends.length)]});
    const line = (): PlannedLine => {
      const white = next(2) === 0;
      return {a: point(), b: point(), white, widthPx: 6, units: 576, penColor: white ? WHITE_PEN : 0};
    };
    let dropped = 0;
    for (let round = 0; round < 300; round++) {
      const changes: PlannedChange[] = Array.from({length: 1 + next(6)}, (): PlannedChange => {
        if (next(5) === 0) {
          return {kind: 'clear', point: {x: 1, y: 1}, layerIds: [0], across: 'keep', count: 1};
        }
        const lines = Array.from({length: next(4)}, line);
        const removes = Array.from({length: next(4)}, () => {
          const l = line();
          return next(4) === 0 ? {...l, kind: 'page' as const, ref: 1, tag: 'cp1'} : {...l, kind: 'planned' as const};
        });
        return {kind: 'split', points: [], lines, removes};
      });
      expect(plannedLines(changes).map(({part: _part, ...l}) => l)).toEqual(slow(changes));
      dropped += changes.reduce((n, c) => n + (c.kind === 'clear' ? 0 : c.lines.length), 0) - slow(changes).length;
    }
    expect(dropped).toBeGreaterThan(20);
  });

  it('counts what is planned: splits, merges, removals, border style changes, clears and the items the clears remove', () => {
    const changes: PlannedChange[] = [
      {kind: 'split', points: [], lines: []},
      {kind: 'clear', point: {x: 1, y: 1}, layerIds: [0], across: 'keep', count: 3},
      {kind: 'merge', points: [], lines: []},
      {kind: 'clear', point: {x: 2, y: 2}, layerIds: [0], across: 'keep', count: 2},
      {kind: 'remove', points: [], lines: []},
      {kind: 'style', points: [], lines: []},
    ];
    expect(planCounts(changes)).toEqual({splits: 1, merges: 1, removals: 1, styles: 1, moves: 0, edges: 0, clears: 2, items: 5});
    expect(planCounts([])).toEqual({splits: 0, merges: 0, removals: 0, styles: 0, moves: 0, edges: 0, clears: 0, items: 0});
  });

  it('a planned line on the picture covers its whole width', () => {
    expect(lineBox({a: {x: 100, y: 200}, b: {x: 300, y: 200}, white: false, widthPx: 6, units: 576, penColor: 0})).toEqual({left: 97, top: 197, right: 303, bottom: 203});
    expect(lineBox({a: {x: 50, y: 400}, b: {x: 50, y: 100}, white: true, widthPx: 20, units: 1920, penColor: WHITE_PEN})).toEqual({left: 40, top: 90, right: 60, bottom: 410});
  });

  it('one label per panel with a clear planned, with the counts of that panel added up', () => {
    const A = {left: 100, top: 100, right: 376, bottom: 900};
    const B = {left: 424, top: 100, right: 700, bottom: 900};
    const walls = wallsOf([A, B]);
    const clear = (p: Point, count: number): PlannedChange => ({kind: 'clear', point: p, layerIds: [0], across: 'keep', count});
    const labels = clearLabels(walls, PAGE, MARGIN, [clear({x: 200, y: 300}, 2), clear({x: 300, y: 700}, 1), clear(middle(B), 4)]);
    expect(labels.map(l => l.count)).toEqual([3, 4]);
    expect(labels[0].at.x).toBeGreaterThan(A.left);
    expect(labels[0].at.x).toBeLessThan(A.right);
    expect(labels[1].at.x).toBeGreaterThan(B.left);
    expect(clearLabels(walls, PAGE, MARGIN, [])).toEqual([]);
  });

  it('a way that makes one panel splits nothing, but draws a frame on the empty page; no placed cut splits nothing', () => {
    expect(isNoSplit({kind: 'grid', across: 1, down: 1}, false)).toBe(true);
    expect(isNoSplit({kind: 'grid', across: 1, down: 1}, true)).toBe(false);
    expect(isNoSplit({kind: 'grid', across: 2, down: 1}, false)).toBe(false);
    expect(isNoSplit({kind: 'layout', layout: 'grid2x2'}, false)).toBe(false);
    expect(isNoSplit({kind: 'layout', layout: 'one'}, false)).toBe(true);
    expect(isNoSplit({kind: 'layout', layout: 'one'}, true)).toBe(false);
    expect(isNoSplit({kind: 'layout', layout: 'rows2'}, false)).toBe(false);
    expect(isNoSplit({kind: 'tap', cuts: []}, true)).toBe(true);
  });

  it('Grid 1 by 1 on a panel with a border plans no line and takes nothing away, also on a panel this plugin drew', () => {
    const walls = wallsOf([P]);
    expect(planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 1, down: 1}, OPTIONS)).toEqual({change: null, refused: []});
    const own = pageOf(ownBoxes([P]));
    expect(planSplit(own.walls, [select(own.walls, middle(P))], {kind: 'grid', across: 1, down: 1}, OPTIONS, own.ctx())).toEqual({change: null, refused: []});
  });
});

describe('the sentences of the main page', () => {
  it('the selection row and its buttons', () => {
    expect([0, 1, 2].map(selectionLine)).toEqual(['No panel selected', '1 panel selected', '2 panels selected']);
    expect(SELECTION_BUTTONS).toEqual({selectAll: 'Select all', deselectAll: 'Deselect all', merge: 'Merge', borderOff: 'Border off', clear: 'Clear drawing', undo: 'Undo', redo: 'Redo'});
  });

  it('the refusals say what to do, in one plain sentence or two', () => {
    for (const s of [NOT_RECTANGLE_MESSAGE, PANEL_TOO_SMALL_MESSAGE, NOT_NEIGHBOURS_MESSAGE, MERGE_TWO_MESSAGE]) {
      expect(s.length).toBeLessThanOrEqual(100);
      expect(s).toMatch(/\.$/);
    }
    expect(splitRefusedLine(2, 1, NOT_RECTANGLE_MESSAGE)).toBe('Split 2 panels; 1 panel was left as it was. ' + NOT_RECTANGLE_MESSAGE);
  });
});

describe('the region measures', () => {
  it('a found panel is a rectangle; its bounds lie inside its border', () => {
    const walls = wallsOf([P]);
    const panel = select(walls, middle(P));
    expect(isRectangle(panel)).toBe(true);
    expect(regionBounds(panel.region)).toEqual(panel.bounds);
  });
});


// ---- Panels this plugin drew ----------------------------------------------------------------------------------------

/** The four sides of a box as line ends, in the order this plugin draws them. */
const sidesOf = (r: Rect): [Point, Point][] => [
  [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
  [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
  [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
  [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
];
/** A straight line as the page lists it: on layer 1, black unless white, tagged with `userData`. */
const element = (ref: number, a: Point, b: Point, userData = '', white = false, layerNum = 1): ReadElement => ({
  ref,
  el: {layerNum, numInPage: ref, userData, geometry: {points: [a, b], penColor: white ? WHITE_PEN : 0, penWidth: 576}},
  points: [a, b],
  white,
  order: ref,
  straight: true,
  widthPx: 6,
});
/** Each box as four black lines of this plugin, one drawing id, parts b1, b2…, numbered from `ref`. */
const ownBoxes = (rects: Rect[], ref = 0): ReadElement[] =>
  rects.flatMap((r, k) => sidesOf(r).map(([a, b], i) => element(ref + k * 4 + i, a, b, writeTag('aaaaaa', 'b' + (ref + k * 4 + i + 1)))));
/** The page of these elements on layer 1, as the main page sees it: its walls and this plugin's lines on it. */
function pageOf(elements: ReadElement[], template: CellGrid | null = null): {walls: CellGrid; page: PageLines; ctx: (changes?: PlannedChange[]) => PlanContext} {
  const page = pageLinesFor(template, PAGE, elements, new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const walls = page.without(new Set());
  return {walls, page, ctx: (changes = []) => ({walls, changes, page})};
}
const refsOf = (lines: OwnLine[] | undefined) => (lines ?? []).map(l => (l.kind === 'page' ? l.ref : -1)).sort((x, y) => x - y);
const at = (l: PlannedLine) => JSON.stringify([l.a, l.b]);

describe('Border width "Same as template" on a panel with no template border measured to the pixel (TASK-0031)', () => {
  const SAME = {gaps: sameGaps(48), units: 576, matchTemplate: true};
  const widths = (c: LineChange | null) => [...new Set(blacks((c as LineChange).lines).map(l => [l.widthPx, l.units].join('/')))];

  it("a panel of this plugin's own 3 px lines (Border width 0.2 of an older build): the new lines are 4 px, the thinnest border, and the plan says so (TASK-0045)", () => {
    const thin = ownBoxes([P]).map(e => ({...e, widthPx: 3, el: {...e.el, geometry: {...e.el.geometry, penWidth: 288}}}) as ReadElement);
    const {walls, ctx} = pageOf(thin);
    const r = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 2}, SAME, ctx());
    expect(r.fallbackPx).toBe(4);
    expect(widths(r.change)).toEqual(['4/384']);
  });

  it('a panel of the user\'s own lines (cells only, no own lines of this plugin): the new lines take 6 px, the start width', () => {
    const walls = wallsOf([P]);
    const r = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, SAME, pageOf([], walls).ctx());
    expect(r.fallbackPx).toBe(6);
    expect(widths(r.change)).toEqual(['6/576']);
  });

  it('the empty page: the new lines take 6 px, the start width, and the plan says so', () => {
    const blank = emptyGrid(PAGE);
    const panel = emptyPagePanel(blank, PAGE, MARGIN, {x: 400, y: 500}) as SelectedPanel;
    const r = planSplit(blank, [panel], {kind: 'grid', across: 2, down: 1}, SAME);
    expect(r.fallbackPx).toBe(6);
    expect(widths(r.change)).toEqual(['6/576']);
  });

  it('the gap check uses the width the lines take: a 12 px gap refuses Border width 2.0 (24 px) but takes the 4 px lines that 3 px own lines give', () => {
    const thin = ownBoxes([P]).map(e => ({...e, widthPx: 3, el: {...e.el, geometry: {...e.el.geometry, penWidth: 288}}}) as ReadElement);
    const {walls, ctx} = pageOf(thin);
    const narrow = {...SAME, gaps: sameGaps(12), units: 2304};
    // Border width 2.0 (24 px) would not fit a 12 px gap; 4 px lines do.
    expect(planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, {...narrow, matchTemplate: false}, ctx()).refused).toHaveLength(1);
    const r = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, narrow, ctx());
    expect(r.refused).toEqual([]);
    expect(widths(r.change)).toEqual(['4/384']);
  });
});

describe('panels this plugin drew are redrawn, not covered with white marks', () => {
  it("this plugin's lines on the page: black, tagged, straight and on a ticked layer; never a white mark or the user's line", () => {
    const els = [
      element(0, {x: 100, y: 100}, {x: 700, y: 100}, writeTag('aaaaaa', 'b1')),
      element(1, {x: 100, y: 150}, {x: 700, y: 150}, writeTag('aaaaaa', 'w1'), true),
      element(2, {x: 100, y: 200}, {x: 700, y: 200}),
      element(3, {x: 100, y: 250}, {x: 700, y: 250}, 'cg1|aaaaaa|g1'),
      element(4, {x: 100, y: 300}, {x: 700, y: 300}, writeTag('aaaaaa', 'b2'), false, 0),
      element(5, {x: 100, y: 350}, {x: 700, y: 650}, writeTag('aaaaaa', 'b3')),
      element(6, {x: 100, y: 100}, {x: 100, y: 900}, 'cp1|bbbbbb|p1'),
    ];
    const {page} = pageOf(els);
    expect(page.lines.map(l => (l.kind === 'page' ? [l.ref, l.tag] : null))).toEqual([
      [0, 'cp1|aaaaaa|b1'],
      [6, 'cp1|bbbbbb|p1'],
    ]);
    expect(page.lines[0]).toMatchObject({a: {x: 100, y: 100}, b: {x: 700, y: 100}, units: 576, widthPx: 6});
  });

  it('a side is own when one of these lines runs along it from corner to corner, so it borders no other panel', () => {
    const A: Rect = {left: 100, top: 100, right: 376, bottom: 900};
    const {walls, page} = pageOf(ownBoxes([A]));
    const frame = panelFrame(walls, select(walls, middle(A)));
    const own = ownSides(frame, page.lines);
    expect(Object.keys(own).sort()).toEqual(['bottom', 'left', 'right', 'top']);
    expect(refsOf(Object.values(own) as OwnLine[])).toEqual([0, 1, 2, 3]);
    const line = (a: Point, b: Point): OwnLine => ({kind: 'planned', a, b, widthPx: 6, units: 576});
    // Too long (it runs on past the corner, along another panel), too short, or too far from the side: not own.
    expect(ownSides(frame, [line({x: 100, y: 100}, {x: 700, y: 100})]).top).toBeUndefined();
    expect(ownSides(frame, [line({x: 100, y: 100}, {x: 300, y: 100})]).top).toBeUndefined();
    expect(ownSides(frame, [line({x: 100, y: 100 + OWN_SIDE_REACH_PX + 4}, {x: 376, y: 100 + OWN_SIDE_REACH_PX + 4})]).top).toBeUndefined();
    // A few pixels off, as a line drawn to the outer edge of a template border lies: still own.
    expect(ownSides(frame, [line({x: 97, y: 102}, {x: 379, y: 102})]).top).toBeDefined();
  });

  it('Split of an own panel takes its four lines away and draws the new panels whole, with no white mark', () => {
    const {walls, page, ctx} = pageOf(ownBoxes([P]));
    const {change, refused} = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx());
    expect(refused).toEqual([]);
    const c = change as LineChange;
    expect(refsOf(c.removes)).toEqual([0, 1, 2, 3]);
    expect(whites(c.lines)).toHaveLength(0);
    // Two whole boxes: eight lines, the outer ones exactly where the old lines were.
    expect(blacks(c.lines)).toHaveLength(8);
    const parts = newPanels(P, {kind: 'grid', across: 2, down: 1}, OPTIONS.gaps) as Rect[];
    for (const r of parts) {
      for (const [a, b] of sidesOf(r)) {
        expect(c.lines.some(l => (JSON.stringify([l.a, l.b]) === JSON.stringify([a, b]) || JSON.stringify([l.b, l.a]) === JSON.stringify([a, b])))).toBe(true);
      }
    }
    // The old lines are no border any more: the gap opens to the space outside, and each new box is a panel.
    const after = wallsWithPlan(walls, [c], page);
    expect(panelsAt(after, parts.map(middle))).toHaveLength(2);
    expect(findPanel(after, {x: (parts[0].right + parts[1].left) / 2, y: 500}).kind).toBe('none');
    // Without the page's lines (no context) the same split puts white over the old border, as before.
    const old = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS).change as LineChange;
    expect(whites(old.lines)).toHaveLength(2);
    expect(old.removes).toBeUndefined();
  });

  it('Split of a template panel keeps its white marks and takes nothing away', () => {
    const template = wallsOf([P]);
    const {walls, ctx} = pageOf([], template);
    const c = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx()).change as LineChange;
    expect(c.removes).toBeUndefined();
    expect(whites(c.lines)).toHaveLength(2);
    expect(c).toEqual(planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS).change);
  });

  it("a side of the user's own line keeps its white mark; the own sides are drawn again whole", () => {
    // Top and bottom are the user's lines; left and right are this plugin's.
    const els = [
      element(0, {x: 100, y: 100}, {x: 700, y: 100}),
      element(1, {x: 700, y: 100}, {x: 700, y: 900}, writeTag('aaaaaa', 'b1')),
      element(2, {x: 700, y: 900}, {x: 100, y: 900}),
      element(3, {x: 100, y: 900}, {x: 100, y: 100}, writeTag('aaaaaa', 'b2')),
    ];
    const {walls, page, ctx} = pageOf(els);
    const c = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx()).change as LineChange;
    expect(refsOf(c.removes)).toEqual([1, 3]);
    // White over the user's top and bottom lines in the gap only.
    expect(whites(c.lines)).toHaveLength(2);
    expect(covered(c.lines, {x: 400, y: 100})).toBe(true);
    expect(covered(c.lines, {x: 400, y: 900})).toBe(true);
    // The left and right sides drawn again, each reaching the user's lines; the two cut lines between them.
    const ups = blacks(c.lines).filter(l => l.a.x === l.b.x);
    expect(ups.map(l => l.a.x).sort((x, y) => x - y)).toEqual([100, 376, 424, 700]);
    expect(blacks(c.lines).every(l => l.a.x === l.b.x)).toBe(true);
    const parts = newPanels(P, {kind: 'grid', across: 2, down: 1}, OPTIONS.gaps) as Rect[];
    expect(panelsAt(wallsWithPlan(walls, [c], page), parts.map(middle))).toHaveLength(2);
  });

  it('a line of this plugin over a template border is not taken away, so the template border keeps its white marks', () => {
    const {walls, ctx} = pageOf(ownBoxes([P]), wallsOf([P]));
    const c = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx()).change as LineChange;
    expect(c.removes).toBeUndefined();
    expect(whites(c.lines)).toHaveLength(2);
  });

  it('Merge of two own panels side by side: the facing lines go and the outline is drawn as plain lines, with no white mark', () => {
    const A: Rect = {left: 100, top: 100, right: 376, bottom: 900};
    const B: Rect = {left: 424, top: 100, right: 700, bottom: 900};
    const {walls, page, ctx} = pageOf(ownBoxes([A, B]));
    const r = planMerge(walls, [select(walls, middle(A)), select(walls, middle(B))], OPTIONS, ctx());
    if ('message' in r) {
      throw new Error(r.message);
    }
    expect(whites(r.change.lines)).toHaveLength(0);
    // A's right and B's left go; the tops and bottoms are joined across the gap into one line each.
    expect(refsOf(r.change.removes)).toEqual([0, 1, 2, 4, 6, 7]);
    expect(r.change.lines.map(at).sort()).toEqual(
      [JSON.stringify([{x: 100, y: 100}, {x: 700, y: 100}]), JSON.stringify([{x: 100, y: 900}, {x: 700, y: 900}])].sort(),
    );
    const after = wallsWithPlan(walls, [r.change], page);
    const one = select(after, middle(A));
    expect(one.region.cells[0]).toBe(0);
    expect(panelsAt(after, [middle(A), middle(B), {x: 400, y: 500}])).toHaveLength(1);
    expect(isRectangle(one)).toBe(true);
  });

  it('Merge of two own panels into an L: the outline of the L is drawn as plain lines, with no white mark', () => {
    const A: Rect = {left: 100, top: 100, right: 700, bottom: 400};
    const B: Rect = {left: 100, top: 448, right: 376, bottom: 900};
    const {walls, page, ctx} = pageOf(ownBoxes([A, B]));
    const r = planMerge(walls, [select(walls, middle(A)), select(walls, middle(B))], OPTIONS, ctx());
    if ('message' in r) {
      throw new Error(r.message);
    }
    expect(whites(r.change.lines)).toHaveLength(0);
    // Gone: A's bottom and left; B's top, right and left. Kept: A's top and right, B's bottom.
    expect(refsOf(r.change.removes)).toEqual([2, 3, 4, 5, 7]);
    const drawn = r.change.lines.map(l => {
      const s = [l.a, l.b].sort((p, q) => p.x - q.x || p.y - q.y);
      return JSON.stringify(s);
    });
    expect(drawn.sort()).toEqual(
      [
        [{x: 100, y: 100}, {x: 100, y: 900}],
        [{x: 376, y: 400}, {x: 376, y: 900}],
        [{x: 376, y: 400}, {x: 700, y: 400}],
      ]
        .map(s => JSON.stringify(s))
        .sort(),
    );
    const after = wallsWithPlan(walls, [r.change], page);
    expect(panelsAt(after, [middle(A), middle(B), {x: 238, y: 424}])).toHaveLength(1);
    expect(isRectangle(select(after, middle(A)))).toBe(false);
    // Outside the L, below A's right part, is no panel.
    expect(findPanel(after, {x: 550, y: 650}).kind).toBe('none');
  });

  it('Merge of four own panels around a crossing of gaps: one rectangle of four plain lines, all sixteen old lines gone', () => {
    const quad: Rect[] = [
      {left: 100, top: 100, right: 376, bottom: 476},
      {left: 424, top: 100, right: 700, bottom: 476},
      {left: 100, top: 524, right: 376, bottom: 900},
      {left: 424, top: 524, right: 700, bottom: 900},
    ];
    const {walls, page, ctx} = pageOf(ownBoxes(quad));
    const r = planMerge(walls, quad.map(q => select(walls, middle(q))), OPTIONS, ctx());
    if ('message' in r) {
      throw new Error(r.message);
    }
    expect(refsOf(r.change.removes)).toEqual([...Array(16).keys()]);
    expect(r.change.lines.map(at).sort()).toEqual(
      sidesOf(P)
        .map(([a, b]) => JSON.stringify([a, b].sort((p, q) => p.x - q.x || p.y - q.y)))
        .sort(),
    );
    expect(panelsAt(wallsWithPlan(walls, [r.change], page), [...quad.map(middle), {x: 400, y: 500}])).toHaveLength(1);
  });

  it('Merge of an own panel with a template panel: the own line goes, the template border gets its white mark', () => {
    const A: Rect = {left: 100, top: 100, right: 376, bottom: 900};
    const B: Rect = {left: 424, top: 100, right: 700, bottom: 900};
    const {walls, page, ctx} = pageOf(ownBoxes([A]), wallsOf([B]));
    const r = planMerge(walls, [select(walls, middle(A)), select(walls, middle(B))], OPTIONS, ctx());
    if ('message' in r) {
      throw new Error(r.message);
    }
    expect(refsOf(r.change.removes)).toContain(1);
    expect(whites(r.change.lines)).toHaveLength(1);
    expect(covered(r.change.lines, {x: 424, y: 500})).toBe(true);
    expect(covered(r.change.lines, {x: 376, y: 500})).toBe(false);
    expect(panelsAt(wallsWithPlan(walls, [r.change], page), [middle(A), middle(B)])).toHaveLength(1);
  });

  it('a planned black line that a later change replaces is left out of the plan, not covered with white; Undo brings it back', () => {
    const template = wallsOf([P]);
    const {walls, page, ctx} = pageOf([], template);
    const first = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx()).change as LineChange;
    const plan1 = wallsWithPlan(walls, [first], page);
    const left = select(plan1, {x: 200, y: 500});
    const second = planSplit(plan1, [left], {kind: 'grid', across: 1, down: 2}, OPTIONS, ctx([first])).change as LineChange;
    // The left half's right side was a planned line of the first split: the second split takes it away.
    expect(second.removes?.map(r => r.kind)).toEqual(['planned']);
    const inner = second.removes?.[0] as OwnLine;
    expect(inner.a.x).toBe(inner.b.x);
    // No white mark goes over it; it is simply not in the plan any more.
    expect(whites(second.lines).every(l => l.a.x < inner.a.x - 20)).toBe(true);
    const lines = plannedLines([first, second]);
    expect(lines.some(l => !l.white && at(l) === at({...inner, white: false, penColor: 0}))).toBe(false);
    expect(lines.length).toBe(plannedLines([first]).length - 1 + second.lines.length);
    // The two new panels on the left and the right half are found.
    const after = wallsWithPlan(walls, [first, second], page);
    expect(panelsAt(after, [{x: 200, y: 300}, {x: 200, y: 700}, {x: 550, y: 500}])).toHaveLength(3);
    // Undo last change: the line is back.
    const undone = [first];
    expect(plannedLines(undone).some(l => at(l) === at({...inner, white: false, penColor: 0}))).toBe(true);
  });

  it('Undo last change brings back the lines on the page that a change took away', () => {
    const {walls, page, ctx} = pageOf(ownBoxes([P]));
    const c = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx()).change as LineChange;
    expect(findPanel(wallsWithPlan(walls, [c], page), {x: 400, y: 500}).kind).toBe('none');
    const back = wallsWithPlan(walls, [], page);
    expect(back).toBe(walls);
    const whole = findPanel(back, {x: 400, y: 500});
    expect(whole.kind).toBe('panel');
  });

  it('Merge of two planned own panels takes their planned lines out of the plan', () => {
    const {walls, page, ctx} = pageOf(ownBoxes([P]));
    const split = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx()).change as LineChange;
    const planned = wallsWithPlan(walls, [split], page);
    const r = planMerge(planned, [select(planned, {x: 200, y: 500}), select(planned, {x: 600, y: 500})], OPTIONS, ctx([split]));
    if ('message' in r) {
      throw new Error(r.message);
    }
    expect(whites(r.change.lines)).toHaveLength(0);
    expect(r.change.removes?.every(l => l.kind === 'planned')).toBe(true);
    // Left after both: the old panel's outline again, as four planned lines, and none in the middle.
    const lines = plannedLines([split, r.change]);
    expect(lines.every(l => !l.white)).toBe(true);
    expect(lines).toHaveLength(4);
    expect(panelsAt(wallsWithPlan(walls, [split, r.change], page), [{x: 200, y: 500}, {x: 400, y: 500}, {x: 600, y: 500}])).toHaveLength(1);
  });
});

describe('lowering the Grid count before Draw (TASK-0023)', () => {
  const grid = (n: number): SplitWay => ({kind: 'grid', across: n, down: 1});
  /** The upright black lines of a change, by x, and its white marks. */
  const uprights = (lines: PlannedLine[]) => blacks(lines).filter(l => l.a.x === l.b.x).map(l => l.a.x).sort((x, y) => x - y);
  /** The x of each side of the new panels that does not lie on the old border. */
  const cutEdges = (r: Rect, n: number) => (newPanels(r, grid(n), OPTIONS.gaps) as Rect[]).flatMap((q, i, all) => [...(i > 0 ? [q.left] : []), ...(i < all.length - 1 ? [q.right] : [])]);

  it('a template panel: 3, 2 and then 1 across plan exactly the lines of that count, and 1 plans none', () => {
    const {walls, ctx} = pageOf([], wallsOf([P]));
    const panel = select(walls, middle(P));
    const R0 = panelFrame(walls, panel).rect;
    for (const n of [3, 2, 1]) {
      const {change, refused} = planSplit(walls, [panel], grid(n), OPTIONS, ctx());
      expect(refused).toEqual([]);
      if (n === 1) {
        expect(change).toBeNull();
        continue;
      }
      expect(uprights((change as LineChange).lines)).toEqual(cutEdges(R0, n));
      expect(whites((change as LineChange).lines)).toHaveLength(2 * (n - 1));
      expect((change as LineChange).removes).toBeUndefined();
    }
  });

  it('a panel this plugin drew: each count takes the same four lines away and draws its own boxes, and 1 takes nothing away', () => {
    const {walls, ctx} = pageOf(ownBoxes([P]));
    const panel = select(walls, middle(P));
    for (const n of [3, 2, 1]) {
      const {change} = planSplit(walls, [panel], grid(n), OPTIONS, ctx());
      if (n === 1) {
        expect(change).toBeNull();
        continue;
      }
      const c = change as LineChange;
      expect(refsOf(c.removes)).toEqual([0, 1, 2, 3]);
      expect(blacks(c.lines)).toHaveLength(4 * n);
      // The outer sides are drawn again exactly where the old lines were, so they do not move.
      expect(uprights(c.lines)).toEqual([P.left, ...cutEdges(P, n), P.right]);
    }
  });

  it('a second visit to a half of a planned split: the first split stays as it was, and only the last count is added', () => {
    const {walls, page, ctx} = pageOf([], wallsOf([P]));
    const first = planSplit(walls, [select(walls, middle(P))], grid(2), OPTIONS, ctx()).change as LineChange;
    const plan1 = wallsWithPlan(walls, [first], page);
    const [left, right] = newPanels(P, grid(2), OPTIONS.gaps) as Rect[];
    const half = select(plan1, middle(left));
    const shownBefore = plannedLines([first]).map(at);
    for (const n of [3, 2, 1]) {
      const {change} = planSplit(plan1, [half], grid(n), OPTIONS, ctx([first]));
      if (n === 1) {
        expect(change).toBeNull();
        continue;
      }
      const c = change as LineChange;
      // The half's right side is a black line the first split planned: it is taken away and drawn again in the same place.
      expect(c.removes?.map(r => r.kind)).toEqual(['planned']);
      // It is drawn again with the same two ends, so every line of the first split is still shown at its place.
      expect(blacks(c.lines).some(l => sameLine(l, c.removes?.[0] as OwnLine))).toBe(true);
      const shown = plannedLines([first, c]).map(at);
      expect(shownBefore.filter(s => !shown.includes(s))).toEqual([]);
      // Nothing is added to the other half, and the half gets the cuts of this count only.
      expect(blacks(c.lines).every(l => Math.max(l.a.x, l.b.x) <= left.right + 6)).toBe(true);
      const R1 = panelFrame(plan1, half).rect;
      expect(uprights(c.lines).filter(x => x > R1.left + 6 && x < R1.right - 6)).toEqual(cutEdges(R1, n));
    }
    expect(right.left).toBeGreaterThan(left.right);
  });

  it('two selected panels: each count splits both, and 1 plans nothing for either', () => {
    const a: Rect = {left: 60, top: 60, right: 380, bottom: 940};
    const b: Rect = {left: 430, top: 60, right: 740, bottom: 940};
    const {walls, ctx} = pageOf([], wallsOf([a, b]));
    const panels = [select(walls, middle(a)), select(walls, middle(b))];
    const [ra, rb] = panels.map(p => panelFrame(walls, p).rect);
    for (const n of [3, 2, 1]) {
      const {change, refused} = planSplit(walls, panels, grid(n), OPTIONS, ctx());
      expect(refused).toEqual([]);
      if (n === 1) {
        expect(change).toBeNull();
        continue;
      }
      expect(uprights((change as LineChange).lines)).toEqual([...cutEdges(ra, n), ...cutEdges(rb, n)].sort((x, y) => x - y));
    }
  });
});

/** True when a planned black line and a line taken away have the same two ends. */
function sameLine(l: PlannedLine, r: OwnLine): boolean {
  return at(l) === JSON.stringify([r.a, r.b]) || at(l) === JSON.stringify([r.b, r.a]);
}

// ---- Placed cuts: several, and slanted (TASK-0025) ----------------------------------------------------------------

describe('several placed cuts, each of which may slant (TASK-0025)', () => {
  const tap = (direction: 'sideBySide' | 'stacked', cuts: CutEnds[]): SplitWay => ({kind: 'tap', cuts: cuts.map(c => ({...c, direction}))});
  /** Lines as sorted strings, each with its ends in one order, so two lists of the same lines compare equal. */
  const norm = (lines: PlannedLine[]) =>
    lines
      .map(l => {
        const [p, q] = [l.a, l.b].sort((u, v) => u.x - v.x || u.y - v.y);
        return JSON.stringify([p, q, l.white, l.widthPx]);
      })
      .sort();
  const slanted = (lines: PlannedLine[]) => blacks(lines).filter(l => l.a.x !== l.b.x && l.a.y !== l.b.y);
  /** The x where a line crosses the level line at y. */
  const xAt = (l: PlannedLine, y: number) => l.a.x + ((l.b.x - l.a.x) * (y - l.a.y)) / (l.b.y - l.a.y);

  it('one straight cut gives the same lines as the rectangles of a straight cut always did, in both directions', () => {
    const walls = wallsOf([P]);
    const panel = select(walls, middle(P));
    const frame = panelFrame(walls, panel);
    for (const direction of ['sideBySide', 'stacked'] as const) {
      for (const share of [0.3, 0.5, 0.71]) {
        const way = tap(direction, [{from: share, to: share}]);
        const now = splitOne(walls, middle(P), way);
        const before = splitLines(walls, panel, frame, newPanels(frame.rect, way, OPTIONS.gaps) as Rect[], OPTIONS.units);
        expect(norm(now.lines)).toEqual(norm(before));
      }
    }
    // Two and three straight cuts: the same as the rectangles they make.
    const three = tap('sideBySide', [
      {from: 0.25, to: 0.25},
      {from: 0.5, to: 0.5},
      {from: 0.75, to: 0.75},
    ]);
    const before3 = splitLines(walls, panel, frame, newPanels(frame.rect, three, OPTIONS.gaps) as Rect[], OPTIONS.units);
    expect(norm(splitOne(walls, middle(P), three).lines)).toEqual(norm(before3));
    // On a panel this plugin drew, a cut in the middle draws what Grid 2 across draws.
    const own = pageOf(ownBoxes([P]));
    const ownPanel = select(own.walls, middle(P));
    const byCut = planSplit(own.walls, [ownPanel], tap('sideBySide', [{from: 0.5, to: 0.5}]), OPTIONS, own.ctx()).change as LineChange;
    const byGrid = planSplit(own.walls, [ownPanel], {kind: 'grid', across: 2, down: 1}, OPTIONS, own.ctx()).change as LineChange;
    expect(norm(byCut.lines)).toEqual(norm(byGrid.lines));
    expect(refsOf(byCut.removes)).toEqual(refsOf(byGrid.removes));
    // On the empty page, too.
    const blank = emptyGrid(PAGE);
    const empty = emptyPagePanel(blank, PAGE, MARGIN, {x: 400, y: 500}) as SelectedPanel;
    const emptyCut = planSplit(blank, [empty], tap('stacked', [{from: 0.5, to: 0.5}]), OPTIONS).change as LineChange;
    const emptyGrid2 = planSplit(blank, [empty], {kind: 'grid', across: 1, down: 2}, OPTIONS).change as LineChange;
    expect(norm(emptyCut.lines)).toEqual(norm(emptyGrid2.lines));
  });

  it('one slanted cut: two parallel black lines from outer edge to outer edge, a white mark at each end, and two panels', () => {
    const walls = wallsOf([P]);
    const change = splitOne(walls, middle(P), tap('sideBySide', [{from: 0.3, to: 0.6}]));
    const lines = slanted(change.lines);
    expect(lines).toHaveLength(2);
    expect(blacks(change.lines)).toHaveLength(2);
    const R0 = panelFrame(walls, select(walls, middle(P))).rect;
    // Both run past the border's middle line to its outer edge, at the top and at the bottom.
    for (const l of lines) {
      expect(Math.min(l.a.y, l.b.y)).toBeLessThan(R0.top);
      expect(Math.max(l.a.y, l.b.y)).toBeGreaterThan(R0.bottom);
    }
    // The gap apart along the border at both ends, and the middle of the cut at the shares.
    const [left, right] = [...lines].sort((p, q) => xAt(p, R0.top) - xAt(q, R0.top));
    for (const y of [R0.top, R0.bottom]) {
      expect(xAt(right, y) - xAt(left, y)).toBeCloseTo(OPTIONS.gaps.sideBySide, 0);
    }
    const width = R0.right - R0.left;
    expect((xAt(left, R0.top) + xAt(right, R0.top)) / 2).toBeCloseTo(R0.left + 0.3 * width, 0);
    expect((xAt(left, R0.bottom) + xAt(right, R0.bottom)) / 2).toBeCloseTo(R0.left + 0.6 * width, 0);
    // A white mark over the old border between the two lines at each end, and none beside them.
    expect(whites(change.lines)).toHaveLength(2);
    for (const y of [P.top, P.bottom]) {
      const mid = (xAt(left, y) + xAt(right, y)) / 2;
      expect(covered(change.lines, {x: mid, y})).toBe(true);
      expect(covered(change.lines, {x: xAt(left, y) - 8, y})).toBe(false);
      expect(covered(change.lines, {x: xAt(right, y) + 8, y})).toBe(false);
    }
    // The finder sees two panels, one each side of the cut, that are not rectangles; the gap is no panel.
    const after = wallsWithPlan(walls, [change]);
    const a = findPanel(after, {x: 150, y: 500});
    const b = findPanel(after, {x: 650, y: 500});
    if (a.kind !== 'panel' || b.kind !== 'panel') {
      throw new Error('no panels');
    }
    expect(a.region.cells.some((v, i) => v === 1 && b.region.cells[i] === 1)).toBe(false);
    expect(isRectangle(select(after, {x: 150, y: 500}))).toBe(false);
    expect(findPanel(after, {x: 100 + 0.45 * 600, y: 500}).kind).toBe('none');
    // Draw puts the slanted lines on the note as they are: two points each.
    expect(plannedLines([change]).filter(l => !l.white && l.a.x !== l.b.x)).toHaveLength(2);
  });

  it('two cuts, one straight and one slanted, make three panels; the order they were added does not matter', () => {
    const walls = wallsOf([P]);
    const cuts = [
      {from: 0.6, to: 0.75},
      {from: 0.3, to: 0.3},
    ];
    const change = splitOne(walls, middle(P), tap('sideBySide', cuts));
    expect(blacks(change.lines)).toHaveLength(4);
    expect(slanted(change.lines)).toHaveLength(2);
    expect(whites(change.lines)).toHaveLength(4);
    expect(norm(change.lines)).toEqual(norm(splitOne(walls, middle(P), tap('sideBySide', [...cuts].reverse())).lines));
    const after = wallsWithPlan(walls, [change]);
    expect(panelsAt(after, [{x: 150, y: 500}, {x: 400, y: 500}, {x: 680, y: 500}])).toHaveLength(3);
  });

  it('cuts on a panel this plugin drew: its lines are taken away and drawn again in pieces between the cuts, with no white mark', () => {
    const {walls, page, ctx} = pageOf(ownBoxes([P]));
    const {change, refused} = planSplit(walls, [select(walls, middle(P))], tap('sideBySide', [{from: 0.3, to: 0.6}]), OPTIONS, ctx());
    expect(refused).toEqual([]);
    const c = change as LineChange;
    expect(refsOf(c.removes)).toEqual([0, 1, 2, 3]);
    expect(whites(c.lines)).toHaveLength(0);
    // The two cut lines, the left and right sides whole, and the top and bottom each in two pieces.
    expect(blacks(c.lines)).toHaveLength(8);
    const cutLinesOf = slanted(c.lines);
    expect(cutLinesOf).toHaveLength(2);
    // The cut lines end on the old lines' place, and the pieces of the top and bottom meet them there.
    for (const l of cutLinesOf) {
      expect([l.a.y, l.b.y].sort((x, y) => x - y)).toEqual([P.top, P.bottom]);
      for (const end of [l.a, l.b]) {
        expect(blacks(c.lines).some(k => k !== l && k.a.y === k.b.y && (sameEnd(k.a, end) || sameEnd(k.b, end)))).toBe(true);
      }
    }
    const after = wallsWithPlan(walls, [c], page);
    expect(panelsAt(after, [{x: 150, y: 500}, {x: 650, y: 500}])).toHaveLength(2);
  });

  it('cuts apply to every selected panel at the same shares, each in its own size', () => {
    const a: Rect = {left: 60, top: 60, right: 380, bottom: 940};
    const b: Rect = {left: 430, top: 60, right: 740, bottom: 500};
    const walls = wallsOf([a, b]);
    const panels = [select(walls, middle(a)), select(walls, middle(b))];
    const {change, refused} = planSplit(walls, panels, tap('sideBySide', [{from: 0.25, to: 0.75}]), OPTIONS);
    expect(refused).toEqual([]);
    const lines = slanted((change as LineChange).lines);
    expect(lines).toHaveLength(4);
    for (const panel of panels) {
      const R1 = panelFrame(walls, panel).rect;
      const mine = lines.filter(l => Math.min(l.a.x, l.b.x) > R1.left && Math.max(l.a.x, l.b.x) < R1.right);
      expect(mine).toHaveLength(2);
      const w = R1.right - R1.left;
      expect((xAt(mine[0], R1.top) + xAt(mine[1], R1.top)) / 2).toBeCloseTo(R1.left + 0.25 * w, 0);
      expect((xAt(mine[0], R1.bottom) + xAt(mine[1], R1.bottom)) / 2).toBeCloseTo(R1.left + 0.75 * w, 0);
    }
  });

  it('refuses cuts that cross, come closer than MIN_PANEL_PX plus the gap, or come that close to the side', () => {
    const gap = OPTIONS.gaps.sideBySide;
    const w = P.right - P.left;
    const share = (px: number) => px / w;
    expect(cutProblem(P, 'sideBySide', [{from: 0.3, to: 0.7}], gap)).toBeNull();
    // Crossing: one cut's ends lie on both sides of the other's.
    expect(cutProblem(P, 'sideBySide', [{from: 0.3, to: 0.7}, {from: 0.6, to: 0.4}], gap)).toBe('cross');
    // Too close: the panel between them is narrower than MIN_PANEL_PX at one end.
    expect(cutProblem(P, 'sideBySide', [{from: share(200), to: share(200)}, {from: share(200 + MIN_PANEL_PX + gap - 2), to: share(400)}], gap)).toBe('close');
    expect(cutProblem(P, 'sideBySide', [{from: share(200), to: share(200)}, {from: share(200 + MIN_PANEL_PX + gap), to: share(400)}], gap)).toBeNull();
    // Too close to the side at either end.
    expect(cutProblem(P, 'stacked', [{from: 0.5, to: (MIN_PANEL_PX + gap / 2 - 2) / (P.bottom - P.top)}], gap)).toBe('side');
    expect(cutProblem(P, 'sideBySide', [{from: 0.5, to: 1}], gap)).toBe('side');
    // The same at one end of a cut that slants.
    const withFirst = (from: number, to: number) => cutProblem(P, 'sideBySide', [{from, to}, {from: 0.6, to: 0.6}], gap);
    expect(withFirst(0.3, 0.8)).toBe('cross');
    expect(withFirst(0.3, 0.55)).toBe('close');
    expect(withFirst(0, 0.3)).toBe('side');
    expect(withFirst(0.3, 0.4)).toBeNull();
    // Split leaves a selected panel too small for the cuts as it was, with its sentence.
    const walls = wallsOf([P]);
    expect(planSplit(walls, [select(walls, middle(P))], tap('sideBySide', [{from: 0.3, to: 0.3}, {from: 0.31, to: 0.31}]), OPTIONS).refused[0].message).toBe(PANEL_TOO_SMALL_MESSAGE);
  });

  it('ends less than SNAP_STRAIGHT_PX apart make the cut straight; at 8 px or more it slants', () => {
    const w = P.right - P.left;
    const placed = (apart: number) => {
      const [c] = cutsOnPage(P, 'sideBySide', [{from: 0.5, to: 0.5 + apart / w}]);
      return [Math.round(c.from * 10) / 10, Math.round(c.to * 10) / 10];
    };
    expect(placed(SNAP_STRAIGHT_PX - 1)).toEqual([403.5, 403.5]);
    expect(placed(SNAP_STRAIGHT_PX)).toEqual([400, 408]);
    // Shares that differ by less than 8 px in a smaller panel are drawn straight there, at the middle of the two ends.
    const small: Rect = {left: 0, top: 0, right: 100, bottom: 100};
    expect(cutsOnPage(small, 'sideBySide', [{from: 0.5, to: 0.55}])).toEqual([{from: 52.5, to: 52.5}]);
    expect(cutsOnPage(P, 'sideBySide', [{from: 0.5, to: 0.55}])).toEqual([{from: 400, to: 430}]);
  });

  it('a small slant of 10 px is still a slanted side: Split with Grid, Layout and a placed cut splits the half, Merge joins the halves, and Clear still finds it (TASK-0037)', () => {
    const template = wallsOf([P]);
    const {walls, page, ctx} = pageOf([], template);
    const w = P.right - P.left;
    const split = planSplit(walls, [select(walls, middle(P))], tap('sideBySide', [{from: 0.5, to: 0.5 + 10 / w}]), OPTIONS, ctx()).change as LineChange;
    const cutLines = slanted(split.lines).sort((p, q) => p.a.x - q.a.x);
    expect(cutLines).toHaveLength(2);
    const after = wallsWithPlan(walls, [split], page);
    const left = select(after, {x: 200, y: 500});
    const right = select(after, {x: 600, y: 500});
    // The left half has four straight sides: the template's top, left and bottom, and the cut's first line on the right.
    const four = fourSidedPanel(after, left, ctx([split])) as {quad: QuadFrame};
    expect(four.quad.sides.right).toMatchObject({slanted: true, own: {kind: 'planned', a: cutLines[0].a, b: cutLines[0].b}});
    expect([four.quad.sides.top.slanted, four.quad.sides.left.slanted, four.quad.sides.bottom.slanted]).toEqual([false, false, false]);
    for (const way of [{kind: 'grid', across: 2, down: 1}, {kind: 'layout', layout: 'grid2x2'}, tap('stacked', [{from: 0.5, to: 0.5}])] as SplitWay[]) {
      const again = planSplit(after, [left], way, OPTIONS, ctx([split]));
      expect(again.refused).toEqual([]);
      expect(again.slanted).toBe(1);
      // Only the slanted line is this plugin's, so it alone is taken away (and drawn again); the template gets white marks.
      expect((again.change as LineChange).removes).toEqual([expect.objectContaining({kind: 'planned', a: cutLines[0].a, b: cutLines[0].b})]);
      expect(whites((again.change as LineChange).lines).length).toBeGreaterThan(0);
    }
    // Merge closes the gap over the template's top and bottom borders with black lines and takes both slanted lines away.
    const merged = planMerge(after, [left, right], OPTIONS, ctx([split]));
    if (!('change' in merged)) {
      throw new Error(merged.message);
    }
    expect(merged.slantedGaps).toBe(1);
    expect(whites(merged.change.lines)).toEqual([]);
    expect(merged.change.lines.map(l => Math.abs(l.a.y - l.b.y))).toEqual([0, 0]);
    expect(merged.change.removes).toHaveLength(2);
    // Clear works on the slanted panel: its panel is found, holds the clear's point and not the other half.
    const clear = {kind: 'clear' as const, point: {x: 200, y: 500}, layerIds: [1], across: 'keep' as const, count: 3};
    const [found] = clearPanels(walls, PAGE, MARGIN, [split, clear], page);
    expect(found).not.toBeNull();
    expect(cellIn((found as SelectedPanel).region, {x: 200, y: 500})).toBe(true);
    expect(cellIn((found as SelectedPanel).region, {x: 600, y: 500})).toBe(false);
  });

  it("slanted lines already on the page count too: a panel beside one is split and merged, and the page's slanted line is taken away (TASK-0037)", () => {
    const lines = [...ownBoxes([P])];
    const tag = writeTag('bbbbbb', 'b9');
    lines.push(element(20, {x: 376, y: 100}, {x: 430, y: 900}, tag), element(21, {x: 424, y: 100}, {x: 478, y: 900}, tag));
    const {walls, page, ctx} = pageOf(lines);
    expect(page.slanted).toEqual([
      {kind: 'page', ref: 20, tag, a: {x: 376, y: 100}, b: {x: 430, y: 900}, widthPx: 6, units: 576, penColor: 0},
      {kind: 'page', ref: 21, tag, a: {x: 424, y: 100}, b: {x: 478, y: 900}, widthPx: 6, units: 576, penColor: 0},
    ]);
    // A slanted line is never a line of the level and upright kind Split takes away.
    expect(page.lines.every(l => spanOf(l) !== null)).toBe(true);
    const left = select(walls, {x: 200, y: 500});
    const split = planSplit(walls, [left], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx());
    expect(split.refused).toEqual([]);
    // The left side (ref 3) and the slanted line (ref 20) are the panel's own; the box's top and bottom run on past the
    // panel, so they stay and get white marks.
    expect(refsOf(split.change?.removes)).toEqual([3, 20]);
    const merged = planMerge(walls, [left, select(walls, {x: 600, y: 500})], OPTIONS, ctx());
    if (!('change' in merged)) {
      throw new Error(merged.message);
    }
    expect(refsOf(merged.change.removes)).toEqual([0, 2, 20, 21]);
  });

  it('a slanted line is never an own side, and a rectangle beside a slanted cut keeps its sides and can still be split', () => {
    const A: Rect = {left: 100, top: 100, right: 380, bottom: 900};
    const B: Rect = {left: 428, top: 100, right: 700, bottom: 900};
    const {walls, page, ctx} = pageOf([], wallsOf([A, B]));
    const split = planSplit(walls, [select(walls, middle(A))], tap('sideBySide', [{from: 0.4, to: 0.7}]), OPTIONS, ctx()).change as LineChange;
    const after = wallsWithPlan(walls, [split], page);
    const b = select(after, middle(B));
    // B is a rectangle, so it is not taken for a panel with four straight sides.
    expect(fourSidedPanel(after, b, ctx([split]))).toBeNull();
    expect(ownSides(panelFrame(after, b), ownLinesNow([split], page))).toEqual({});
    const line = (a: Point, q: Point): OwnLine => ({kind: 'planned', a, b: q, widthPx: 6, units: 576});
    // A slanted line along a side, a few pixels off level, is not that side.
    expect(ownSides(panelFrame(after, b), [line({x: 428, y: 98}, {x: 700, y: 104})]).top).toBeUndefined();
    const again = planSplit(after, [b], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx([split]));
    expect(again.refused).toEqual([]);
    expect(again.change).not.toBeNull();
  });
});

// ---- Panels with four straight sides (TASK-0037) ---------------------------------------------------------------------

describe('panels with a slanted side are split and merged as panels with four straight sides (TASK-0037)', () => {
  /** A box of this plugin's lines cut by a slanted cut from 0.4 at the top to 0.6 at the bottom. */
  const cutBox = () => {
    const {walls, page, ctx} = pageOf(ownBoxes([P]));
    const cut = planSplit(walls, [select(walls, middle(P))], tap('sideBySide', [{from: 0.4, to: 0.6}]), OPTIONS, ctx()).change as LineChange;
    const after = wallsWithPlan(walls, [cut], page);
    const left = select(after, {x: 200, y: 500});
    const right = select(after, {x: 650, y: 500});
    const quad = (fourSidedPanel(after, left, ctx([cut])) as {quad: QuadFrame}).quad;
    return {page, ctx, cut, after, left, right, quad};
  };
  const tap = (direction: 'sideBySide' | 'stacked', cuts: CutEnds[]): SplitWay => ({kind: 'tap', cuts: cuts.map(c => ({...c, direction}))});
  const slanted = (lines: PlannedLine[]) => blacks(lines).filter(l => l.a.x !== l.b.x && l.a.y !== l.b.y);
  const xAt = (l: PlannedLine, y: number) => l.a.x + ((l.b.x - l.a.x) * (y - l.a.y)) / (l.b.y - l.a.y);
  const round = (p: Point) => [Math.round(p.x), Math.round(p.y)];
  const ends = (l: PlannedLine) => [l.a.x, l.a.y, l.b.x, l.b.y];
  /** The distance of a point from the straight line through a and b. */
  const offLine = (p: Point, a: Point, b: Point) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y);

  it("the four sides of the half on the cut's left: the cut's first line is its right side, from one end of that line to the other", () => {
    const {cut, quad} = cutBox();
    const first = slanted(cut.lines).sort((p, q) => p.a.x - q.a.x)[0];
    expect(ends(first)).toEqual([316, 100, 436, 900]);
    expect(quad.corners.map(round)).toEqual([
      [100, 100],
      [316, 100],
      [436, 900],
      [100, 900],
    ]);
    expect(quad.sides.right).toMatchObject({slanted: true, a: first.a, b: first.b, own: {kind: 'planned', a: first.a, b: first.b}});
    for (const side of ['top', 'left', 'bottom'] as const) {
      expect(quad.sides[side].slanted).toBe(false);
      expect(quad.sides[side].own?.kind).toBe('planned');
    }
  });

  it('Grid 2 across gives two panels with four straight sides; the middle of the cut joins the middle of the top and of the bottom', () => {
    const {page, ctx, cut, after, left, quad} = cutBox();
    const grid = planSplit(after, [left], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx([cut]));
    expect(grid.refused).toEqual([]);
    expect(grid.slanted).toBe(1);
    const lines = (grid.change as LineChange).lines;
    expect(whites(lines)).toEqual([]);
    const cuts = slanted(lines).filter(l => l.a.x < 300);
    expect(cuts.map(ends)).toEqual([
      [184, 100, 244, 900],
      [232, 100, 292, 900],
    ]);
    // The cut's middle line meets the top and the bottom at half their length.
    const mid = (y: number) => (xAt(cuts[0], y) + xAt(cuts[1], y)) / 2;
    expect(mid(100)).toBeCloseTo(quadPoint(quad, 'top', 0.5).x, 5);
    expect(mid(900)).toBeCloseTo(quadPoint(quad, 'bottom', 0.5).x, 5);
    // All four sides were this plugin's lines: each is taken away and drawn again in pieces, the slanted side whole.
    expect((grid.change as LineChange).removes?.map(r => [r.a.x, r.a.y, r.b.x, r.b.y])).toEqual([
      [100, 100, 316, 100],
      [316, 100, 436, 900],
      [100, 900, 436, 900],
      [100, 100, 100, 900],
    ]);
    expect(lines.filter(l => ends(l).join() === '316,100,436,900')).toHaveLength(1);
    const next = wallsWithPlan(after, [cut, grid.change as LineChange], page);
    const pieces = [{x: 150, y: 500}, {x: 330, y: 500}].map(p => fourSidedPanel(next, select(next, p), ctx([cut, grid.change as LineChange])) as {quad: QuadFrame});
    expect(pieces.map(p => p.quad.corners.map(round))).toEqual([
      [
        [100, 100],
        [184, 100],
        [244, 900],
        [100, 900],
      ],
      [
        [232, 100],
        [316, 100],
        [436, 900],
        [292, 900],
      ],
    ]);
  });

  it('Grid 1 across 2 down draws the slanted side again in two pieces, one per new panel, each on the old line', () => {
    const {ctx, cut, after, left} = cutBox();
    const grid = planSplit(after, [left], {kind: 'grid', across: 1, down: 2}, OPTIONS, ctx([cut]));
    expect(grid.refused).toEqual([]);
    const pieces = slanted((grid.change as LineChange).lines);
    expect(pieces.map(ends)).toEqual([
      [316, 100, 372, 476],
      [380, 524, 436, 900],
    ]);
    for (const piece of pieces) {
      expect(offLine(piece.a, {x: 316, y: 100}, {x: 436, y: 900})).toBeLessThan(0.5);
      expect(offLine(piece.b, {x: 316, y: 100}, {x: 436, y: 900})).toBeLessThan(0.5);
    }
    // The cut is level, the gap of one above the other (48 px) high.
    const level = blacks((grid.change as LineChange).lines).filter(l => l.a.y === l.b.y && l.a.y > 300 && l.a.y < 700);
    expect(level.map(l => l.a.y)).toEqual([476, 524]);
  });

  it('Layout "2 x 2" gives four panels with four straight sides, cut by straight lines', () => {
    const {page, ctx, cut, after, left} = cutBox();
    const layout = planSplit(after, [left], {kind: 'layout', layout: 'grid2x2'}, OPTIONS, ctx([cut]));
    expect(layout.refused).toEqual([]);
    const change = layout.change as LineChange;
    // The cut one above the other is level: two straight lines at y 476 and 524, the gap of 48 px apart.
    expect([...new Set(blacks(change.lines).filter(l => l.a.y === l.b.y && l.a.y > 300 && l.a.y < 700).map(l => l.a.y))]).toEqual([476, 524]);
    const next = wallsWithPlan(after, [cut, change], page);
    const points = [
      {x: 150, y: 300},
      {x: 300, y: 300},
      {x: 150, y: 700},
      {x: 330, y: 700},
    ];
    expect(panelsAt(next, points)).toHaveLength(4);
    const corners = points.map(p => (fourSidedPanel(next, select(next, p), ctx([cut, change])) as {quad: QuadFrame}).quad.corners.map(round));
    expect(corners).toEqual([
      [
        [100, 100],
        [184, 100],
        [212, 476],
        [100, 476],
      ],
      [
        [232, 100],
        [316, 100],
        [372, 476],
        [260, 476],
      ],
      [
        [100, 524],
        [216, 524],
        [244, 900],
        [100, 900],
      ],
      [
        [264, 524],
        [380, 524],
        [436, 900],
        [292, 900],
      ],
    ]);
  });

  it('Merge of the two halves plans the outline from before the cut, as plain black lines and no white mark', () => {
    const {page, ctx, cut, after, left, right} = cutBox();
    const merged = planMerge(after, [left, right], OPTIONS, ctx([cut]));
    if (!('change' in merged)) {
      throw new Error(merged.message);
    }
    expect(merged.slantedGaps).toBe(1);
    expect(whites(merged.change.lines)).toEqual([]);
    expect(merged.change.lines.map(ends)).toEqual([
      [100, 100, 700, 100],
      [100, 900, 700, 900],
    ]);
    // Both slanted lines and the four pieces of the top and bottom go.
    expect(merged.change.removes).toHaveLength(6);
    const next = wallsWithPlan(after, [cut, merged.change], page);
    expect(panelsAt(next, [{x: 200, y: 500}, {x: 650, y: 500}])).toHaveLength(1);
    expect(isRectangle(select(next, middle(P)))).toBe(true);
  });

  it('the gap of a slanted cut is as wide in a panel with a slanted side as in a rectangle, measured along the border it meets (TASK-0066)', () => {
    const {ctx, cut, after, left} = cutBox();
    const box = pageOf(ownBoxes([P]));
    const way = tap('sideBySide', [{from: 0.3, to: 0.7}]);
    /** The distance between the two slanted lines of the cut, along the level line at y. */
    const gapAt = (change: LineChange, y: number, skip: number[] = []) => {
      const xs = slanted(change.lines).map(l => xAt(l, y)).filter(x => !skip.some(s => Math.abs(s - x) < 1)).sort((p, q) => p - q);
      expect(xs).toHaveLength(2);
      return xs[1] - xs[0];
    };
    const inBox = planSplit(box.walls, [select(box.walls, middle(P))], way, OPTIONS, box.ctx()).change as LineChange;
    const inSlanted = planSplit(after, [left], way, OPTIONS, ctx([cut])).change as LineChange;
    for (const y of [300, 500, 700]) {
      // The slanted side of the panel is drawn again whole; it is not a line of the new cut.
      const side = slanted(cut.lines).map(l => xAt(l, y));
      expect(gapAt(inBox, y)).toBeCloseTo(48, 0);
      expect(gapAt(inSlanted, y, side)).toBeCloseTo(48, 0);
    }
  });

  it('a placed cut in a panel with a slanted side runs from side to side, and one end of it can lie on the slant', () => {
    const {ctx, cut, after, left, quad} = cutBox();
    expect(isQuad(quad)).toBe(true);
    expect(planSplit(after, [left], tap('sideBySide', [{from: 0.4, to: 0.4}]), OPTIONS, ctx([cut])).refused).toEqual([]);
    expect([quadPoint(quad, 'top', 0.4).y, quadPoint(quad, 'bottom', 0.4).y].map(Math.round)).toEqual([100, 900]);
    // A cut one above the other ends on the left side and on the slanted right side.
    const level: Cut = {direction: 'stacked', from: 0.5, to: 0.5};
    expect([quadPoint(quad, 'left', 0.5), quadPoint(quad, 'right', 0.5)].map(p => Math.round(p.y))).toEqual([500, 500]);
    const end = quadPoint(quad, 'right', 0.7);
    expect(offLine(end, quad.corners[1], quad.corners[2])).toBeLessThan(0.5);
    expect(end.y).toBeCloseTo(100 + 0.7 * 800, 5);
    expect(cutsProblem(quad, [{...level, to: 0.7}], OPTIONS.gaps)).toBeNull();
    // Past another cut it is refused, as in a rectangle.
    const other: Cut = {direction: 'stacked', from: 0.7, to: 0.7};
    expect(cutsProblem(quad, [{...level, to: 0.8}, other], OPTIONS.gaps)).toBe('cross');
  });

  it("a slanted side drawn by the user is cut like this plugin's line, over a white mark; nothing of the user's is taken away (TASK-0067)", () => {
    const {walls, ctx} = pageOf([
      ...[[{x: 100, y: 100}, {x: 400, y: 100}], [{x: 500, y: 900}, {x: 100, y: 900}], [{x: 100, y: 900}, {x: 100, y: 100}]].map(([a, b], i) => element(i, a, b, '')),
      element(3, {x: 400, y: 100}, {x: 500, y: 900}, ''),
    ]);
    const panel = select(walls, {x: 250, y: 500});
    const quad = (fourSidedPanel(walls, panel, ctx()) as {quad: QuadFrame}).quad;
    expect(quad.sides.right).toMatchObject({slanted: true, own: null, thickness: 6});
    const right = quad.sides.right;
    [{x: 400, y: 100}, {x: 500, y: 900}].forEach((end, i) => {
      const border = right.line as SlantBorder;
      const [drawn, corner] = i === 0 ? [border.a, right.a] : [border.b, right.b];
      expect(Math.hypot(drawn.x - end.x, drawn.y - end.y)).toBeLessThan(1);
      // The corner lies on the slanted line, where it meets the user's level line. That one is measured on the 4 px cells,
      // so the corner may lie up to 2 px higher or lower.
      expect(Math.abs((corner.x - 400) * 800 - (corner.y - 100) * 100) / Math.hypot(800, 100)).toBeLessThan(0.01);
      expect(Math.abs(corner.y - end.y)).toBeLessThanOrEqual(2);
    });
    const r = planSplit(walls, [panel], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx());
    expect([r.refused, r.slanted, r.change?.removes]).toEqual([[], 1, undefined]);
    expect(slantedWhites((r.change as LineChange).lines)).toBeGreaterThan(0);
  });

  it('a slanted side with no line and no template pixels to measure is refused with its own sentence; an L shape is still refused', () => {
    const strokes = [
      [{x: 100, y: 100}, {x: 400, y: 100}],
      [{x: 400, y: 100}, {x: 500, y: 900}],
      [{x: 500, y: 900}, {x: 100, y: 900}],
      [{x: 100, y: 900}, {x: 100, y: 100}],
    ].map((points, order) => ({points, white: false, order, straight: true, widthPx: 6}));
    const {walls, ctx} = pageOf([], applyPageStrokes(emptyGrid(PAGE), strokes).walls);
    const panel = select(walls, {x: 250, y: 500});
    expect(fourSidedPanel(walls, panel, ctx())).toEqual({problem: 'not-measured'});
    expect(planSplit(walls, [panel], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx()).refused).toEqual([{point: panel.point, message: SLANTED_NOT_OWN_MESSAGE}]);
    expect(planSplit(walls, [panel], {kind: 'grid', across: 2, down: 1}, OPTIONS).refused).toEqual([{point: panel.point, message: SLANTED_NOT_OWN_MESSAGE}]);
    // An L: a box with its lower right quarter shut off by two lines. It has six sides, not four.
    const L = applyPageStrokes(emptyGrid(PAGE), [
      ...boxStrokes([P]),
      {points: [{x: 400, y: 500}, {x: 700, y: 500}], white: false, order: 10, straight: true, widthPx: 6},
      {points: [{x: 400, y: 500}, {x: 400, y: 900}], white: false, order: 11, straight: true, widthPx: 6},
    ]).walls;
    const l = pageOf([], L);
    const lPanel = select(l.walls, {x: 200, y: 200});
    expect(fourSidedPanel(l.walls, lPanel, l.ctx())).toEqual({problem: 'not-four'});
    expect(planSplit(l.walls, [lPanel], {kind: 'grid', across: 2, down: 1}, OPTIONS, l.ctx()).refused[0].message).toBe(NOT_RECTANGLE_MESSAGE);
  });
});

/**
 * TASK-0067: a slanted side of the template or of the user's own drawing works like this plugin's line. The same two panels
 * with a slanted gap between them, once with every line this plugin's and once with some of the slanted ones the user's.
 */
describe('a slanted side this plugin did not draw plans the same border lines as its own line (TASK-0067)', () => {
  const L1: [Point, Point] = [{x: 316, y: 100}, {x: 436, y: 900}];
  const L2: [Point, Point] = [{x: 364, y: 100}, {x: 484, y: 900}];
  const FLAT: [Point, Point][] = [
    [{x: 100, y: 100}, {x: 316, y: 100}],
    [{x: 100, y: 900}, {x: 436, y: 900}],
    [{x: 100, y: 100}, {x: 100, y: 900}],
    [{x: 364, y: 100}, {x: 700, y: 100}],
    [{x: 484, y: 900}, {x: 700, y: 900}],
    [{x: 700, y: 100}, {x: 700, y: 900}],
  ];
  const two = (firstOwn: boolean, secondOwn: boolean) => {
    const own = (i: number) => writeTag('aaaaaa', 'b' + (i + 1));
    const p = pageOf([...FLAT.map(([a, b], i) => element(i, a, b, own(i))), element(6, ...L1, firstOwn ? own(6) : ''), element(7, ...L2, secondOwn ? own(7) : '')]);
    return {...p, left: select(p.walls, {x: 200, y: 500}), right: select(p.walls, {x: 650, y: 500})};
  };
  const all = two(true, true);
  const none = two(false, false);
  const places = (lines: PlannedLine[]) =>
    blacks(lines)
      .map(l => [l.a, l.b].map(p => [Math.round(p.x), Math.round(p.y)]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).join(' to ') + ', ' + l.widthPx)
      .sort();
  const NONE_SLANTED = (r: {removes?: OwnLine[]}) => refsOf(r.removes).every(ref => ref < 6);
  type Two = typeof all;
  const WAYS: {name: string; plan: (p: Two) => LineChange}[] = [
    {name: 'One line across both panels', plan: p => planPageLine(p.walls, [p.left, p.right], {a: {x: 100, y: 450}, b: {x: 700, y: 550}, direction: 'stacked'}, OPTIONS, p.ctx()).change as LineChange},
    {name: 'Grid, 2 across', plan: p => planSplit(p.walls, [p.left], {kind: 'grid', across: 2, down: 1}, OPTIONS, p.ctx()).change as LineChange},
    {name: 'a merge across the slanted gap', plan: p => (planMerge(p.walls, [p.left, p.right], OPTIONS, p.ctx()) as {change: LineChange}).change},
  ];
  for (const {name, plan} of WAYS) {
    it(`${name}: the same border lines, with white marks where this plugin's lines are taken away`, () => {
      const own = plan(all);
      const user = plan(none);
      expect(places(user.lines)).toEqual(places(own.lines));
      expect(slantedWhites(own.lines)).toBe(0);
      expect(refsOf(own.removes).some(ref => ref >= 6)).toBe(true);
      expect(slantedWhites(user.lines)).toBeGreaterThan(0);
      expect(NONE_SLANTED(user)).toBe(true);
      expect(refsOf(user.removes)).toEqual(refsOf(own.removes).filter(ref => ref < 6));
    });
  }

  it("the user's own lines are the untagged, dark, straight lines of 4 px or more on the ticked layers", () => {
    const [a, b] = L1;
    const list = [
      element(0, a, b, ''),
      element(1, a, b, writeTag('aaaaaa', 'b1')),
      element(2, a, b, '', true),
      element(3, a, b, '', false, 2),
      {...element(4, a, b, ''), straight: false},
      {...element(5, a, b, ''), widthPx: 3, el: {...element(5, a, b, '').el, thickness: 288, geometry: {points: [a, b], penColor: 0, penWidth: 288}}},
    ];
    expect(userStraightLines(list, new Set([1]))).toEqual([{a, b, widthPx: 6}]);
  });

  it("a merge with this plugin's line on one side of the gap and the user's on the other takes the first away and covers the second", () => {
    const p = two(true, false);
    const r = planMerge(p.walls, [p.left, p.right], OPTIONS, p.ctx()) as {change: LineChange; slantedGaps?: number};
    expect(r.slantedGaps).toBe(1);
    expect(refsOf(r.change.removes).filter(ref => ref >= 6)).toEqual([6]);
    const marks = whites(r.change.lines);
    const middleOf = ([a, b]: [Point, Point], t: number) => ({x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t)});
    for (const t of [0.02, 0.3, 0.6, 0.98]) {
      const hidden = (l: [Point, Point]) => marks.some(m => coversPixel(m, middleOf(l, t).x, middleOf(l, t).y));
      expect([t, hidden(L1), hidden(L2)]).toEqual([t, false, true]);
    }
    expect(places(r.change.lines)).toEqual(places(WAYS[2].plan(all).lines));
  });

  it("Remove and Border style work on the user's slanted side: white over it, and a new line in the new style along it", () => {
    const gone = planRemove(none.walls, [none.left], 'selected', none.ctx());
    expect(gone.message).toBe('');
    expect(refsOf(gone.change?.removes)).toEqual([0, 1, 2]);
    expect(slantedWhites((gone.change as LineChange).lines)).toBe(1);
    expect(blacks((gone.change as LineChange).lines)).toEqual([]);
    const style = planStyle(none.walls, [none.left], {units: 960, penColor: 157}, none.ctx()).change as LineChange;
    expect(refsOf(style.removes)).toEqual([0, 1, 2]);
    expect(slantedWhites(style.lines)).toBe(1);
    const slant = blacks(style.lines).filter(l => l.a.x !== l.b.x && l.a.y !== l.b.y);
    expect(slant).toHaveLength(1);
    expect(slant[0]).toMatchObject({widthPx: 10, units: 960, penColor: 157});
  });

  it('a gap with the user\'s slanted line on one side and an upright line on the other is not merged, with a sentence', () => {
    const upright: [Point, Point] = [{x: 484, y: 100}, {x: 484, y: 900}];
    const p = pageOf([element(0, ...FLAT[0], ''), element(1, ...FLAT[1], ''), element(2, ...FLAT[2], ''), element(3, ...L1, ''), element(4, ...upright, ''), element(5, {x: 484, y: 100}, {x: 700, y: 100}, ''), element(6, ...FLAT[4], ''), element(7, ...FLAT[5], '')]);
    const r = planMerge(p.walls, [select(p.walls, {x: 200, y: 500}), select(p.walls, {x: 600, y: 500})], OPTIONS, p.ctx());
    expect(r).toEqual({message: MERGE_SLANTED_GAP_MESSAGE});
  });

  it('a slanted side at 45 degrees is a side of the panel, drawn by this plugin or by the user, thin or thick', () => {
    for (const tag of ['', writeTag('aaaaaa', 'b4')]) {
      for (const widthPx of [4, 10]) {
        const line = {...element(3, {x: 200, y: 100}, {x: 600, y: 500}, tag), widthPx};
        const p = pageOf([element(0, {x: 100, y: 100}, {x: 200, y: 100}, ''), element(1, {x: 100, y: 500}, {x: 600, y: 500}, ''), element(2, {x: 100, y: 100}, {x: 100, y: 500}, ''), line]);
        const panel = select(p.walls, {x: 200, y: 350});
        const four = fourSidedPanel(p.walls, panel, p.ctx()) as {quad: QuadFrame};
        expect(four.quad.sides.right.slanted).toBe(true);
        expect(planSplit(p.walls, [panel], {kind: 'grid', across: 1, down: 2}, OPTIONS, p.ctx()).refused).toEqual([]);
      }
    }
  });
});

// ---- Placed cuts: both ways make a grid of pieces (TASK-0036) -------------------------------------------------------

describe('placed cuts both ways: each cut keeps its direction, and straight cuts both ways make a grid (TASK-0036)', () => {
  const side = (s: number): Cut => ({direction: 'sideBySide', from: s, to: s});
  const stack = (s: number): Cut => ({direction: 'stacked', from: s, to: s});
  const manual = (...cuts: Cut[]): SplitWay => ({kind: 'tap', cuts});
  const norm = (lines: PlannedLine[]) =>
    lines
      .map(l => {
        const [p, q] = [l.a, l.b].sort((u, v) => u.x - v.x || u.y - v.y);
        return JSON.stringify([p, q, l.white, l.widthPx]);
      })
      .sort();
  const GAPS = {sideBySide: 48, stacked: 32};

  it('one cut each way gives four rectangles and the same lines as Grid 2 by 2 with the cuts in the same places', () => {
    const walls = wallsOf([P]);
    for (const gaps of [OPTIONS.gaps, GAPS]) {
      const options = {...OPTIONS, gaps};
      const way = manual(side(0.5), stack(0.5));
      expect(newPanels(P, way, gaps)).toEqual(newPanels(P, {kind: 'grid', across: 2, down: 2}, gaps));
      expect(newPanels(P, way, gaps)).toHaveLength(4);
      const byCuts = planSplit(walls, [select(walls, middle(P))], way, options);
      const byGrid = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 2}, options);
      expect(byCuts.refused).toEqual([]);
      expect(norm((byCuts.change as LineChange).lines)).toEqual(norm((byGrid.change as LineChange).lines));
    }
    // The order the cuts were added does not matter.
    expect(newPanels(P, manual(stack(0.5), side(0.5)), GAPS)).toEqual(newPanels(P, manual(side(0.5), stack(0.5)), GAPS));
  });

  it('two side-by-side cuts and one other cut give six pieces, with the gap of each direction, and no black line runs through a gap', () => {
    const walls = wallsOf([P]);
    const way = manual(side(0.3), stack(0.5), side(0.7));
    const parts = newPanels(P, way, GAPS) as Rect[];
    expect(parts).toHaveLength(6);
    // Three columns the side-by-side gap apart, two rows the one-above-the-other gap apart.
    expect([parts[1].left - parts[0].right, parts[2].left - parts[1].right]).toEqual([48, 48]);
    expect(parts[3].top - parts[0].bottom).toBe(32);
    const {change, refused} = planSplit(walls, [select(walls, middle(P))], way, {...OPTIONS, gaps: GAPS});
    expect(refused).toEqual([]);
    const lines = (change as LineChange).lines;
    // White marks only where a gap meets the old border: two column gaps at the top and bottom, one row gap at each side.
    expect(whites(lines)).toHaveLength(6);
    const colGaps = [(parts[0].right + parts[1].left) / 2, (parts[1].right + parts[2].left) / 2];
    const rowGap = (parts[0].bottom + parts[3].top) / 2;
    for (const l of blacks(lines)) {
      if (l.a.y === l.b.y) {
        for (const x of colGaps) {
          expect(x > Math.min(l.a.x, l.b.x) && x < Math.max(l.a.x, l.b.x)).toBe(false);
        }
      } else {
        expect(l.a.x).toBe(l.b.x);
        expect(rowGap > Math.min(l.a.y, l.b.y) && rowGap < Math.max(l.a.y, l.b.y)).toBe(false);
      }
    }
    // The finder sees six panels after the plan, none overlapping, and the gaps are no panel.
    const after = wallsWithPlan(walls, [change as LineChange]);
    const found = panelsAt(after, parts.map(middle));
    expect(found).toHaveLength(6);
    found.forEach((a, i) => found.slice(i + 1).forEach(b => expect(overlaps(a, b)).toBe(false)));
    expect(findPanel(after, {x: colGaps[0], y: rowGap}).kind).toBe('none');
  });

  it('cuts of one direction too close are refused as before, while cuts of different directions may cross', () => {
    const w = P.right - P.left;
    const gap = GAPS.sideBySide;
    const atPx = (px: number) => side(px / w);
    expect(cutsProblem(P, [side(0.5), stack(0.5)], GAPS)).toBeNull();
    expect(cutsProblem(P, [side(0.3), side(0.7), stack(0.25), stack(0.75)], GAPS)).toBeNull();
    expect(cutsProblem(P, [atPx(200), atPx(200 + MIN_PANEL_PX + gap - 2), stack(0.5)], GAPS)).toBe('close');
    expect(cutsProblem(P, [atPx(200), atPx(200 + MIN_PANEL_PX + gap), stack(0.5)], GAPS)).toBeNull();
    expect(cutsProblem(P, [stack(0.5), stack(0.51), side(0.5)], GAPS)).toBe('close');
    expect(cutsProblem(P, [side(0.5), stack(0.01)], GAPS)).toBe('side');
    expect(cutsProblem(P, [side(0.3), side(0.31)], GAPS)).toBe('close');
    expect(cutsProblem(P, [side(0.3), stack(0.3)], GAPS)).toBeNull();
  });

  it('a cut of the other direction is refused while a slanted cut exists, with the sentence that says so', () => {
    const slantedCut: Cut = {direction: 'sideBySide', from: 0.3, to: 0.6};
    expect(cutsProblem(P, [slantedCut, stack(0.5)], GAPS)).toBe('slanted');
    expect(SLANTED_CROSS_MESSAGE).toBe('A slanted cut cannot be crossed. Make it straight or take it off first.');
    // A cut of the same direction beside it is still allowed, as before.
    expect(cutsProblem(P, [slantedCut, side(0.85)], GAPS)).toBeNull();
    // Split refuses such cuts with the same sentence, should a panel get them.
    const walls = wallsOf([P]);
    expect(planSplit(walls, [select(walls, middle(P))], manual(slantedCut, stack(0.5)), OPTIONS).refused[0].message).toBe(SLANTED_CROSS_MESSAGE);
    // A cut drawn straight on this panel (ends less than 8 px apart) may be crossed.
    const w = P.right - P.left;
    const nearly: Cut = {direction: 'sideBySide', from: 0.5, to: 0.5 + (SNAP_STRAIGHT_PX - 2) / w};
    expect(cutsProblem(P, [nearly, stack(0.5)], GAPS)).toBeNull();
  });

  it('gapsUsed names both gaps when both directions are present, so a gap too narrow for the Border width is refused', () => {
    expect(gapsUsed(manual(side(0.5), stack(0.5)))).toEqual(['sideBySide', 'stacked']);
    expect(gapsUsed(manual(stack(0.5)))).toEqual(['stacked']);
    expect(cutDirections([stack(0.2), side(0.5)])).toEqual(['sideBySide', 'stacked']);
    // Border width 6 px needs a gap of at least 10 px: the one-above-the-other gap of 8 px is too narrow.
    const narrow = {...OPTIONS, gaps: {sideBySide: 48, stacked: 8}};
    const walls = wallsOf([P]);
    const panel = select(walls, middle(P));
    expect(planSplit(walls, [panel], manual(side(0.5), stack(0.5)), narrow).refused).toEqual([{point: panel.point, message: GAP_TOO_NARROW_MESSAGE}]);
    expect(planSplit(walls, [panel], manual(side(0.5)), narrow).refused).toEqual([]);
  });

  it('on a panel this plugin drew, its sides are taken away and drawn again in pieces, with no white mark on them', () => {
    const {walls, page, ctx} = pageOf(ownBoxes([P]));
    const {change, refused} = planSplit(walls, [select(walls, middle(P))], manual(side(0.5), stack(0.5)), OPTIONS, ctx());
    expect(refused).toEqual([]);
    const c = change as LineChange;
    expect(refsOf(c.removes)).toEqual([0, 1, 2, 3]);
    expect(whites(c.lines)).toHaveLength(0);
    // The same as Grid 2 by 2 on that panel: each old side in two pieces, and each piece's inner sides.
    const grid = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 2}, OPTIONS, ctx()).change as LineChange;
    expect(norm(c.lines)).toEqual(norm(grid.lines));
    const onTop = blacks(c.lines).filter(l => l.a.y === l.b.y && Math.abs(l.a.y - P.top) <= 1);
    expect(onTop).toHaveLength(2);
    const after = wallsWithPlan(walls, [c], page);
    const parts = newPanels(panelFrame(walls, select(walls, middle(P))).rect, manual(side(0.5), stack(0.5)), OPTIONS.gaps) as Rect[];
    expect(panelsAt(after, parts.map(middle))).toHaveLength(4);
  });

  it('the cuts as shares give the same pieces in two selected panels of different sizes', () => {
    const a: Rect = {left: 60, top: 60, right: 380, bottom: 940};
    const b: Rect = {left: 430, top: 60, right: 740, bottom: 500};
    const walls = wallsOf([a, b]);
    const panels = [select(walls, middle(a)), select(walls, middle(b))];
    const way = manual(side(0.4), stack(0.25), stack(0.6));
    const both = planSplit(walls, panels, way, {...OPTIONS, gaps: GAPS});
    expect(both.refused).toEqual([]);
    const alone = panels.flatMap(p => (planSplit(walls, [p], way, {...OPTIONS, gaps: GAPS}).change as LineChange).lines);
    expect(norm((both.change as LineChange).lines)).toEqual(norm(alone));
    for (const panel of panels) {
      const R1 = panelFrame(walls, panel).rect;
      const parts = newPanels(R1, way, GAPS) as Rect[];
      expect(parts).toHaveLength(6);
      // Each gap's middle lies at the cut's share of the panel, within a pixel.
      const off = [
        (parts[0].right + parts[1].left) / 2 - (R1.left + 0.4 * (R1.right - R1.left)),
        (parts[0].bottom + parts[2].top) / 2 - (R1.top + 0.25 * (R1.bottom - R1.top)),
        (parts[2].bottom + parts[4].top) / 2 - (R1.top + 0.6 * (R1.bottom - R1.top)),
      ];
      expect(off.every(d => Math.abs(d) <= 1)).toBe(true);
    }
  });
});

function sameEnd(p: Point, q: Point): boolean {
  return Math.abs(p.x - q.x) <= 1 && Math.abs(p.y - q.y) <= 1;
}

describe('a straight line snaps to the panel and the gaps beside it (TASK-0038)', () => {
  // Two panels side by side on top, with their gap's middle at x 584, and one wide panel below them: this plugin's 6 px lines.
  const A: Rect = {left: 100, top: 100, right: 560, bottom: 400};
  const B: Rect = {left: 608, top: 100, right: 700, bottom: 400};
  const C: Rect = {left: 100, top: 448, right: 700, bottom: 900};
  const setup = () => {
    const {walls, ctx} = pageOf(ownBoxes([A, B, C]));
    const panel = select(walls, middle(C));
    const cs = splitShape(walls, panel, ctx());
    const targets = snapTargets(walls, cs, 'sideBySide', ctx());
    return {walls, ctx, panel, cs, targets};
  };
  /** A straight upright line at page x, as a tap there makes it. */
  const lineAt = (x: number): PageLine => ({direction: 'sideBySide', a: {x, y: C.top}, b: {x, y: C.bottom}});

  it('targets: the middle and the thirds between the inner edges of the borders, and the middle of the gap beside the panel, not the inside of a narrow panel', () => {
    const {cs, targets} = setup();
    // Own 6 px lines on x 100 and 700: inner edges at 103 and 697.
    expect(innerEdges(cs, 'sideBySide')).toEqual([103, 697]);
    expect(targets.map(t => [t.kind, Math.round(t.at * 10) / 10]).sort((p, q) => (p[1] as number) - (q[1] as number))).toEqual([
      ['gap', 584],
      ['middle', 400],
      ['third', 301],
      ['two-thirds', 499],
      ['quarter', 251.5],
      ['three-quarters', 548.5],
    ].sort((p, q) => (p[1] as number) - (q[1] as number)));
    expect(SNAP_REACH_PX).toBe(40);
  });

  it('a line 10 px from one third lands on one third; one out of reach of every place does not snap', () => {
    const {targets} = setup();
    const near = snapLine(lineAt(311), targets);
    expect(near?.snapped).toBe('third');
    expect(near?.line.a.x).toBeCloseTo(301, 6);
    expect(near?.line.b.x).toBeCloseTo(301, 6);
    expect(snapLine(lineAt(649), targets)).toBeNull();
  });

  it("a line near the gap of the panels above lands so the two gaps' middles are equal, and the new lines meet theirs", () => {
    const {walls, ctx, panel, targets} = setup();
    const s = snapLine(lineAt(594), targets);
    expect(s?.snapped).toBe('gap');
    expect(s?.line.a.x).toBeCloseTo(584, 6);
    const change = planPageLine(walls, [panel], s?.line as PageLine, OPTIONS, ctx()).change as LineChange;
    // The new gap's two upright black lines lie on x 560 and 608, the borders of the gap above.
    const upright = blacks(change.lines).filter(l => l.a.x === l.b.x && l.a.y !== l.b.y && l.a.x > 110 && l.a.x < 690);
    expect([...new Set(upright.map(l => l.a.x))].sort((p, q) => p - q)).toEqual([560, 608]);
  });

  it('with no targets a line stays where it was, as with Snap off', () => {
    expect(snapLine(lineAt(404), [])).toBeNull();
  });

  it('a cut within 24 px plus the gap of another, or of the side, is refused; at that distance it is not', () => {
    const {cs} = setup();
    const rect = cs.shape as Rect;
    const cutThrough = (x: number): Cut => {
      const share = (x - rect.left) / (rect.right - rect.left);
      return {direction: 'sideBySide', from: share, to: share};
    };
    // The middles 72 px apart: 48 px of gap and 24 px of panel between.
    expect(cutsProblem(rect, [cutThrough(300), cutThrough(372)], OPTIONS.gaps)).toBeNull();
    expect(cutsProblem(rect, [cutThrough(300), cutThrough(368)], OPTIONS.gaps)).toBe('close');
    // At x 148 the panel left of the gap is 24 px wide, from the middle of the border.
    expect(cutsProblem(rect, [cutThrough(148)], OPTIONS.gaps)).toBeNull();
    expect(cutsProblem(rect, [cutThrough(144)], OPTIONS.gaps)).toBe('side');
  });

  it('in a panel with four straight sides the targets are the middle and the thirds of its sides', () => {
    const walls = emptyGrid(PAGE);
    expect(snapTargets(walls, {shape: {corners: []} as unknown as QuadFrame, frame: null, own: {}}, 'sideBySide', null).map(t => t.kind).sort()).toEqual(['middle', 'third', 'two-thirds', 'quarter', 'three-quarters'].sort());
  });
});

describe('Remove takes the borders of panels off the page (TASK-0039)', () => {
  const tagOf = (k: number) => writeTag('aaaaaa', 'b' + k);
  /** A row of three panels of this plugin whose top and bottom lines run across all three, with 48 px gaps between. */
  const ROW = {top: 100, bottom: 400, xs: [100, 280, 328, 472, 520, 700]};
  const rowElements = (): ReadElement[] => [
    element(0, {x: 100, y: ROW.top}, {x: 700, y: ROW.top}, tagOf(1)),
    element(1, {x: 100, y: ROW.bottom}, {x: 700, y: ROW.bottom}, tagOf(2)),
    ...ROW.xs.map((x, i) => element(2 + i, {x, y: ROW.top}, {x, y: ROW.bottom}, tagOf(3 + i))),
  ];
  const ys = (l: PlannedLine) => [l.a.y, l.b.y].sort((p, q) => p - q);
  const xs = (l: PlannedLine) => [l.a.x, l.b.x].sort((p, q) => p - q);

  it('takeStretch of a line along three panels takes the middle stretch and plans the two ends again in its width and colour', () => {
    const line: OwnLine = {kind: 'page', ref: 7, tag: tagOf(1), a: {x: 100, y: 100}, b: {x: 700, y: 100}, widthPx: 6, units: 576, penColor: 157};
    const t = takeStretch(line, 280, 520);
    expect(refsOf(t.removes)).toEqual([7]);
    expect(t.lines.map(l => [xs(l), l.a.y, l.widthPx, l.units, l.penColor, l.white])).toEqual([
      [[100, 280], 100, 6, 576, 157, false],
      [[520, 700], 100, 6, 576, 157, false],
    ]);
    // A stretch over the whole line takes it away and plans nothing.
    expect(takeStretch(line, 90, 710).lines).toEqual([]);
  });

  it('Remove of the middle panel of the row takes its sides away and plans the outer lines again up to the panels beside it', () => {
    const {walls, ctx} = pageOf(rowElements());
    const r = planRemove(walls, [select(walls, {x: 400, y: 250})], 'selected', ctx());
    expect(r.message).toBe('');
    const change = r.change as LineChange;
    expect(change.kind).toBe('remove');
    // The top and bottom lines and the middle panel's two sides.
    expect(refsOf(change.removes)).toEqual([0, 1, 4, 5]);
    expect(whites(change.lines)).toEqual([]);
    // The top and bottom lines again, each in two parts that end on the middle of the side of the panel beside the gap.
    expect(blacks(change.lines).map(l => [xs(l), ys(l)[0]]).sort()).toEqual(
      [
        [[100, 280], 100],
        [[520, 700], 100],
        [[100, 280], 400],
        [[520, 700], 400],
      ].sort(),
    );
  });

  it('Remove of a panel with four sides of this plugin takes the four lines away and plans no white mark', () => {
    const {walls, ctx} = pageOf(ownBoxes([P]));
    const change = planRemove(walls, [select(walls, middle(P))], 'selected', ctx()).change as LineChange;
    expect(refsOf(change.removes)).toEqual([0, 1, 2, 3]);
    expect(change.lines).toEqual([]);
  });

  it("Remove of a panel of the user's lines plans four white marks along its sides and no black line", () => {
    const walls = wallsOf([P]);
    const change = planRemove(walls, [select(walls, middle(P))], 'selected', pageOf([], walls).ctx()).change as LineChange;
    expect(change.removes).toBeUndefined();
    expect(blacks(change.lines)).toEqual([]);
    expect(whites(change.lines)).toHaveLength(4);
    // Every cell of the old border lies under a white mark.
    for (const p of [
      {x: 400, y: 100},
      {x: 100, y: 500},
      {x: 700, y: 500},
      {x: 400, y: 900},
      {x: 100, y: 100},
      {x: 700, y: 900},
    ]) {
      expect(covered(change.lines, p)).toBe(true);
    }
  });

  it("a mixed panel: this plugin's top line is taken away and the user's three other sides get white marks", () => {
    const user = boxStrokes([P]).filter((_s, i) => i !== 0);
    const template = applyPageStrokes(emptyGrid(PAGE), user).walls;
    const {walls, ctx} = pageOf([element(0, {x: P.left, y: P.top}, {x: P.right, y: P.top}, tagOf(1))], template);
    const change = planRemove(walls, [select(walls, middle(P))], 'selected', ctx()).change as LineChange;
    expect(refsOf(change.removes)).toEqual([0]);
    expect(blacks(change.lines)).toEqual([]);
    expect(whites(change.lines)).toHaveLength(3);
    expect(whites(change.lines).some(l => l.a.y === l.b.y && Math.abs(l.a.y - P.top) < 8)).toBe(false);
  });

  it('a side shared with the panel next to it, with no gap, stays with its sentence; the white marks stop at its inner edge', () => {
    const left: Rect = {left: 100, top: 100, right: 400, bottom: 900};
    const right: Rect = {left: 400, top: 100, right: 700, bottom: 900};
    const walls = wallsOf([left, right]);
    const r = planRemove(walls, [select(walls, middle(left))], 'selected', pageOf([], walls).ctx());
    expect(r.message).toBe(SHARED_SIDE_STAYS_MESSAGE);
    const marks = whites((r.change as LineChange).lines);
    // No white mark lies on the shared line at x 400 (its cells, x 396..403), and none reaches past it.
    for (const y of [100, 300, 500, 900]) {
      for (let x = 396; x <= 420; x++) {
        expect(covered(marks, {x, y: y + 0.5})).toBe(false);
      }
    }
    expect(marks.some(l => l.a.x === l.b.x && Math.abs(l.a.x - 100) < 8)).toBe(true);
  });

  it('with no panel selected, Remove asks for one', () => {
    const {walls, ctx} = pageOf(ownBoxes([P]));
    expect(planRemove(walls, [], 'selected', ctx())).toEqual({change: null, message: SELECT_PANEL_FIRST_MESSAGE});
  });

  it('Start again takes away every line and white mark of this plugin on the ticked layers, and nothing else', () => {
    const own = ownBoxes([P]);
    const mark = element(4, {x: 300, y: 100}, {x: 500, y: 100}, writeTag('aaaaaa', 'w1'), true);
    // The user's line in the same place as one of this plugin's lines, and one of this plugin's lines on a layer not ticked.
    const users = element(5, {x: P.left, y: P.top}, {x: P.right, y: P.top}, '');
    const hidden = element(6, {x: 50, y: 50}, {x: 50, y: 950}, tagOf(9), false, 2);
    const {walls, ctx} = pageOf([...own, mark, users, hidden]);
    // A split planned before is taken away too: its lines are left out of the plan.
    const split = planSplit(walls, [select(walls, middle(P))], {kind: 'grid', across: 2, down: 1}, OPTIONS, ctx()).change as LineChange;
    const r = planRemove(walls, [], 'all', ctx([split]));
    const change = r.change as LineChange;
    // Every line of this plugin on page that the split does not take away already, and the white mark; not the user's
    // line (5) nor the line on the layer that is not ticked (6).
    const gone = refsOf(removedPageLines([split]));
    expect(refsOf(change.removes).filter(x => x >= 0)).toEqual([0, 1, 2, 3, 4].filter(x => !gone.includes(x)));
    expect(gone.length).toBeGreaterThan(0);
    expect((change.removes ?? []).filter(l => l.kind === 'page' && l.white)).toHaveLength(1);
    // The split took this plugin's box away already; the removal takes its new lines away.
    expect(plannedLines([split, change])).toEqual([]);
    // With nothing of this plugin's on the page: the two sentences.
    const bare = pageOf([users], wallsOf([P]));
    expect(planRemove(bare.walls, [], 'all', bare.ctx())).toEqual({change: null, message: NOTHING_DRAWN_MESSAGE + ' ' + TEMPLATE_PANELS_STAY_MESSAGE});
  });

  it('coverStretch stops before a border that stays, and clears the border to its end at the other end', () => {
    const border = {centre: 104.5, thickness: 9};
    const lines = coverStretch(true, border, [{stop: 200}, {clear: 400}]);
    const hit = (x: number, y: number) => lines.some(l => coversPixel(l, x, y));
    for (let y = 100; y <= 108; y++) {
      for (let x = 201; x <= 400; x++) {
        expect(hit(x, y)).toBe(true);
      }
    }
    for (let y = 80; y <= 130; y++) {
      for (let x = 185; x <= 200; x++) {
        expect(hit(x, y)).toBe(false);
      }
    }
  });

  it('a panel that has not four straight sides: only the lines of this plugin along it are taken away, with its sentence', () => {
    // An L shape of this plugin's lines.
    const L = [
      element(0, {x: 100, y: 100}, {x: 400, y: 100}, tagOf(1)),
      element(1, {x: 400, y: 100}, {x: 400, y: 500}, tagOf(2)),
      element(2, {x: 400, y: 500}, {x: 700, y: 500}, tagOf(3)),
      element(3, {x: 700, y: 500}, {x: 700, y: 900}, tagOf(4)),
      element(4, {x: 700, y: 900}, {x: 100, y: 900}, tagOf(5)),
      element(5, {x: 100, y: 900}, {x: 100, y: 100}, tagOf(6)),
    ];
    const {walls, ctx} = pageOf(L);
    const r = planRemove(walls, [select(walls, {x: 200, y: 700})], 'selected', ctx());
    expect(r.message).toBe(NOT_FOUR_REMOVE_MESSAGE);
    expect(refsOf((r.change as LineChange).removes)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe('Border style gives the borders of panels a new width and colour (TASK-0040)', () => {
  const tagOf = (k: number) => writeTag('aaaaaa', 'b' + k);
  /** 1.0, 12 px, dark grey. */
  const NEW = {units: 1152, penColor: 157};
  const xs = (l: PlannedLine) => [l.a.x, l.b.x].sort((p, q) => p - q);
  const ys = (l: PlannedLine) => [l.a.y, l.b.y].sort((p, q) => p - q);

  it('four sides of this plugin at 0.5 restyled to 1.0 take the four lines away and plan four of the new width and colour', () => {
    const {walls, ctx} = pageOf(ownBoxes([P]));
    const r = planStyle(walls, [select(walls, middle(P))], NEW, ctx());
    expect(r.message).toBe('');
    const change = r.change as LineChange;
    expect(change.kind).toBe('style');
    expect(refsOf(change.removes)).toEqual([0, 1, 2, 3]);
    expect(whites(change.lines)).toEqual([]);
    const lines = blacks(change.lines);
    expect(lines.map(l => [l.units, l.penColor, l.widthPx])).toEqual(Array(4).fill([1152, 157, 12]));
    // On the old lines' places, each ending on the middle of the new lines at its corners (TASK-0100).
    const top = lines.find(l => l.a.y === l.b.y && l.a.y === P.top) as PlannedLine;
    expect(xs(top)).toEqual([P.left, P.right]);
    const left = lines.find(l => l.a.x === l.b.x && l.a.x === P.left) as PlannedLine;
    expect(ys(left)).toEqual([P.top, P.bottom]);
  });

  it('a line of this plugin along three panels keeps its two ends in the old style', () => {
    const els = [
      element(0, {x: 100, y: 100}, {x: 700, y: 100}, tagOf(1)),
      element(1, {x: 100, y: 400}, {x: 700, y: 400}, tagOf(2)),
      ...[100, 280, 328, 472, 520, 700].map((x, i) => element(2 + i, {x, y: 100}, {x, y: 400}, tagOf(3 + i))),
    ];
    const {walls, ctx} = pageOf(els);
    const change = planStyle(walls, [select(walls, {x: 400, y: 250})], NEW, ctx()).change as LineChange;
    expect(refsOf(change.removes)).toEqual([0, 1, 4, 5]);
    const old = blacks(change.lines).filter(l => l.units === 576);
    // Each 6 px end runs 3 px past the middle of the new 12 px side, so its round end reaches that side's outer edge.
    expect(old.map(l => [xs(l), l.a.y, l.penColor]).sort()).toEqual(
      [
        [[100, 331], 100, 0],
        [[469, 700], 100, 0],
        [[100, 331], 400, 0],
        [[469, 700], 400, 0],
      ].sort(),
    );
    expect(blacks(change.lines).filter(l => l.units === 1152)).toHaveLength(4);
  });

  it("a panel of the user's lines gets four white marks and four black lines of the new width and colour", () => {
    const walls = wallsOf([P]);
    const change = planStyle(walls, [select(walls, middle(P))], NEW, pageOf([], walls).ctx()).change as LineChange;
    expect(change.removes).toBeUndefined();
    expect(whites(change.lines).length).toBeGreaterThanOrEqual(4);
    expect(blacks(change.lines).map(l => [l.units, l.penColor])).toEqual(Array(4).fill([1152, 157]));
  });

  it('a side shared with the panel next to it, with no gap, gets one new line, with its sentence', () => {
    const left: Rect = {left: 100, top: 100, right: 400, bottom: 900};
    const right: Rect = {left: 400, top: 100, right: 700, bottom: 900};
    const walls = wallsOf([left, right]);
    const r = planStyle(walls, [select(walls, middle(left)), select(walls, middle(right))], NEW, pageOf([], walls).ctx());
    expect(r.message).toBe(SHARED_SIDE_STYLE_MESSAGE);
    const upright = blacks((r.change as LineChange).lines).filter(l => l.a.x === l.b.x);
    expect(upright.filter(l => Math.abs(l.a.x - 400) < 8)).toHaveLength(1);
  });

  it('nothing is planned when every side already has this width and colour', () => {
    const {walls, ctx} = pageOf(ownBoxes([P]));
    expect(planStyle(walls, [select(walls, middle(P))], {units: 576, penColor: 0}, ctx())).toEqual({change: null, message: SAME_STYLE_MESSAGE});
    expect(planStyle(walls, [], NEW, ctx()).message).toBe(SELECT_PANEL_FIRST_MESSAGE);
  });
});

describe('TASK-0041', () => {
  const tagOf = (k: number) => writeTag('aaaaaa', 'b' + k);
  const A: Rect = {left: 100, top: 100, right: 350, bottom: 900};
  const B: Rect = {left: 398, top: 100, right: 700, bottom: 900};
  const ends = (l: PlannedLine) => [l.a, l.b].map(p => [p.x, p.y]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);

  it('two panels of this plugin, the gap moved +48: the facing lines and the four lines that end at the gap are drawn again, no white mark', () => {
    const {walls, ctx} = pageOf(ownBoxes([A, B]));
    const r = planMoveBorder(walls, [select(walls, middle(A))], 'right', 48, ctx(), PAGE);
    expect(r.message).toBe('');
    const change = r.change as LineChange;
    expect(change.kind).toBe('move');
    // A's top, right and bottom; B's top, bottom and left.
    expect(refsOf(change.removes)).toEqual([0, 1, 2, 4, 6, 7]);
    expect(whites(change.lines)).toEqual([]);
    expect(blacks(change.lines).map(ends).sort()).toEqual(
      [
        [[100, 100], [398, 100]],
        [[100, 900], [398, 900]],
        [[398, 100], [398, 900]],
        [[446, 100], [446, 900]],
        [[446, 100], [700, 100]],
        [[446, 900], [700, 900]],
      ].sort(),
    );
    expect(blacks(change.lines).every(l => l.widthPx === 6 && l.units === 576)).toBe(true);
  });

  it('the same two panels with one top line across both: the top line stays', () => {
    const els = [
      element(0, {x: 100, y: 100}, {x: 700, y: 100}, tagOf(1)),
      element(1, {x: 100, y: 900}, {x: 350, y: 900}, tagOf(2)),
      element(2, {x: 398, y: 900}, {x: 700, y: 900}, tagOf(3)),
      ...[100, 350, 398, 700].map((x, i) => element(3 + i, {x, y: 100}, {x, y: 900}, tagOf(4 + i))),
    ];
    const {walls, ctx} = pageOf(els);
    const change = planMoveBorder(walls, [select(walls, middle(A))], 'right', 48, ctx(), PAGE).change as LineChange;
    expect(refsOf(change.removes)).toEqual([1, 2, 4, 5]);
    expect(blacks(change.lines).map(ends).sort()).toEqual(
      [
        [[100, 900], [398, 900]],
        [[398, 100], [398, 900]],
        [[446, 100], [446, 900]],
        [[446, 900], [700, 900]],
      ].sort(),
    );
  });
it("two panels of the user's lines: white marks over the old facing borders and the shorter panel's ends, black lines at the new place and black continuations on the longer panel", () => {
    const walls = wallsOf([A, B]);
    const r = planMoveBorder(walls, [select(walls, middle(A))], 'right', 48, pageOf([], walls).ctx(), PAGE);
    expect(r.message).toBe('');
    const change = r.change as LineChange;
    expect(change.removes).toBeUndefined();
    const marks = whites(change.lines).filter(l => l.widthPx > 3);
    // The two old facing borders, upright, and B's top and bottom from its old left side to its new one, level.
    expect(marks.filter(l => l.a.x === l.b.x).map(l => l.a.x).sort()).toEqual([350, 398]);
    expect(marks.filter(l => l.a.y === l.b.y).map(l => l.a.y).sort()).toEqual([102, 902]);
    expect(marks.filter(l => l.a.y === l.b.y).every(l => Math.min(l.a.x, l.b.x) >= 394 && Math.max(l.a.x, l.b.x) < 446)).toBe(true);
    const lines = blacks(change.lines);
    // The facing borders 48 px further, as wide as they were measured; A's top and bottom go on to the new right side.
    expect(lines.filter(l => l.a.x === l.b.x).map(l => l.a.x).sort()).toEqual([397, 445]);
    expect(lines.filter(l => l.a.y === l.b.y).map(l => [l.a.y, Math.min(l.a.x, l.b.x), Math.max(l.a.x, l.b.x)]).sort()).toEqual([
      [101, 344, 397],
      [901, 344, 397],
    ]);
  });

  it('a side facing the margin moves alone: the left line of A goes 40 px left, its top and bottom get longer', () => {
    const {walls, ctx} = pageOf(ownBoxes([A, B]));
    const change = planMoveBorder(walls, [select(walls, middle(A))], 'left', -40, ctx(), PAGE).change as LineChange;
    expect(refsOf(change.removes)).toEqual([0, 2, 3]);
    expect(blacks(change.lines).map(ends).sort()).toEqual(
      [
        [[60, 100], [350, 100]],
        [[60, 900], [350, 900]],
        [[60, 100], [60, 900]],
      ].sort(),
    );
  });

  it('each refusal plans nothing and says why', () => {
    const own = pageOf(ownBoxes([A, B]));
    const p = select(own.walls, middle(A));
    const move = (side: 'top' | 'left' | 'bottom' | 'right', d: number, page = own, panel = p) => planMoveBorder(page.walls, [panel], side, d, page.ctx(), PAGE);
    // B would be 700 - 678 - 6 = 16 px wide inside.
    expect(move('right', 280)).toEqual({change: null, message: 'The border cannot go there: a panel would be narrower than 24 px.'});
    expect(move('left', -200)).toEqual({change: null, message: 'The border cannot go there: it would run past the edge of the page.'});
    expect(move('right', 0)).toEqual({change: null, message: MOVE_BORDER_HINT_MESSAGE});
    expect(planMoveBorder(own.walls, [], 'right', 48, own.ctx(), PAGE)).toEqual({change: null, message: SELECT_PANEL_FIRST_MESSAGE});
    // A panel above the left part of A only: A's top moved up runs into it.
    const above = pageOf(ownBoxes([{left: 100, top: 400, right: 350, bottom: 900}, {left: 100, top: 100, right: 200, bottom: 352}]));
    const low = select(above.walls, {x: 225, y: 650});
    expect(move('top', -60, above, low)).toEqual({change: null, message: 'The border cannot go there: it would run into another panel.'});
    // The panel across is shorter than the side, and no merge makes the two equally long, so none is advised.
    const tee = pageOf(ownBoxes([A, {left: 398, top: 100, right: 700, bottom: 600}]));
    expect(move('right', 48, tee, select(tee.walls, middle(A)))).toEqual({
      change: null,
      message: 'The two sides of this border do not end level. Cut or merge panels until they do.',
    });
    // An L shape of this plugin's lines.
    const L = pageOf([
      element(0, {x: 100, y: 100}, {x: 400, y: 100}, tagOf(1)),
      element(1, {x: 400, y: 100}, {x: 400, y: 500}, tagOf(2)),
      element(2, {x: 400, y: 500}, {x: 700, y: 500}, tagOf(3)),
      element(3, {x: 700, y: 500}, {x: 700, y: 900}, tagOf(4)),
      element(4, {x: 700, y: 900}, {x: 100, y: 900}, tagOf(5)),
      element(5, {x: 100, y: 900}, {x: 100, y: 100}, tagOf(6)),
    ]);
    expect(move('left', 20, L, select(L.walls, {x: 200, y: 700}))).toEqual({change: null, message: 'This panel does not have four straight sides, so its border cannot be moved.'});
    // A slanted side with no line and no template pixels to measure.
    const strokes = [
      [{x: 100, y: 100}, {x: 400, y: 100}],
      [{x: 400, y: 100}, {x: 500, y: 900}],
      [{x: 500, y: 900}, {x: 100, y: 900}],
      [{x: 100, y: 900}, {x: 100, y: 100}],
    ].map((points, order) => ({points, white: false, order, straight: true, widthPx: 6}));
    const slant = pageOf([], applyPageStrokes(emptyGrid(PAGE), strokes).walls);
    expect(move('left', 20, slant, select(slant.walls, {x: 250, y: 500}))).toEqual({change: null, message: SLANTED_NOT_OWN_MESSAGE});
  });

  it('with Snap on, a drag near the middle of the two panels together lands there', () => {
    const {walls, ctx} = pageOf(ownBoxes([A, B]));
    const panels = [select(walls, middle(A))];
    // The gap's middle is at x 374; the two panels together run from 103 to 697 inside, so their middle is at 400.
    expect(moveGap(walls, panels, 'right', ctx())).toEqual({level: false, middle: 374, along: 500});
    expect(snapMove(walls, panels, 'right', 20, ctx())).toEqual({distance: 26, snapped: 'middle'});
    expect(snapMove(walls, panels, 'right', 70, ctx())).toEqual({distance: 70, snapped: null});
    // Moved to the middle, the two panels are equally wide inside.
    const change = planMoveBorder(walls, panels, 'right', 26, ctx(), PAGE).change as LineChange;
    const uprights = blacks(change.lines).filter(l => l.a.x === l.b.x).map(l => l.a.x).sort();
    expect(uprights).toEqual([376, 424]);
    expect(376 - 3 - 103).toBe(697 - (424 + 3));
  });

});

describe('TASK-0042', () => {
  const tagOf = (k: number) => writeTag('aaaaaa', 'b' + k);
  const Q: Rect = {left: 100, top: 300, right: 700, bottom: 900};
  const ends = (l: PlannedLine) => [l.a, l.b].map(p => [p.x, p.y]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);

  it('a panel of this plugin, Top out: the top line is taken away and the left and right lines are drawn again up to y 0', () => {
    const {walls, ctx} = pageOf(ownBoxes([Q]));
    const r = planToEdge(walls, [select(walls, middle(Q))], 'top', ctx(), PAGE);
    expect(r.message).toBe('');
    const change = r.change as LineChange;
    expect(change.kind).toBe('edge');
    expect(refsOf(change.removes)).toEqual([0, 1, 3]);
    expect(whites(change.lines)).toEqual([]);
    expect(blacks(change.lines).map(ends).sort()).toEqual(
      [
        [[100, 0], [100, 900]],
        [[700, 0], [700, 900]],
      ].sort(),
    );
  });

  it('a line of this plugin in the margin that the sides now cross is cut between them; its ends stay', () => {
    const frame = {left: 50, top: 50, right: 750, bottom: 950};
    const {walls, ctx} = pageOf(ownBoxes([frame, Q]));
    const change = planToEdge(walls, [select(walls, middle(Q))], 'top', ctx(), PAGE).change as LineChange;
    // Q's top, right and left, and the frame's top.
    expect(refsOf(change.removes)).toEqual([0, 4, 5, 7]);
    expect(blacks(change.lines).map(ends).sort()).toEqual(
      [
        [[100, 0], [100, 900]],
        [[700, 0], [700, 900]],
        [[50, 50], [100, 50]],
        [[700, 50], [750, 50]],
      ].sort(),
    );
  });

  it('a slanted side at an end goes on along its slant to the edge', () => {
    const els = [
      element(0, {x: 100, y: 300}, {x: 700, y: 300}, tagOf(1)),
      element(1, {x: 700, y: 300}, {x: 700, y: 900}, tagOf(2)),
      element(2, {x: 700, y: 900}, {x: 200, y: 900}, tagOf(3)),
      element(3, {x: 200, y: 900}, {x: 100, y: 300}, tagOf(4)),
    ];
    const {walls, ctx} = pageOf(els);
    const change = planToEdge(walls, [select(walls, {x: 400, y: 600})], 'top', ctx(), PAGE).change as LineChange;
    expect(refsOf(change.removes)).toEqual([0, 1, 3]);
    const slanted = blacks(change.lines).find(l => l.a.x !== l.b.x) as PlannedLine;
    // From (200, 900) through (100, 300): 100 px left for every 600 px up, so (50, 0) at the top of the page.
    expect(ends(slanted)).toEqual([
      [50, 0],
      [200, 900],
    ]);
  });

  it('each refusal plans nothing and says why', () => {
    const two = pageOf(ownBoxes([{left: 100, top: 100, right: 700, bottom: 400}, {left: 100, top: 448, right: 700, bottom: 900}]));
    const low = select(two.walls, {x: 400, y: 700});
    expect(planToEdge(two.walls, [low], 'top', two.ctx(), PAGE)).toEqual({
      change: null,
      message: 'Another panel lies between this side and the page edge, so the side cannot go out to the edge.',
    });
    const atEdge = pageOf(ownBoxes([{left: 100, top: 2, right: 700, bottom: 900}]));
    expect(planToEdge(atEdge.walls, [select(atEdge.walls, {x: 400, y: 500})], 'top', atEdge.ctx(), PAGE)).toEqual({change: null, message: 'This side is already at the edge of the page.'});
    const L = pageOf([
      element(0, {x: 100, y: 100}, {x: 400, y: 100}, tagOf(1)),
      element(1, {x: 400, y: 100}, {x: 400, y: 500}, tagOf(2)),
      element(2, {x: 400, y: 500}, {x: 700, y: 500}, tagOf(3)),
      element(3, {x: 700, y: 500}, {x: 700, y: 900}, tagOf(4)),
      element(4, {x: 700, y: 900}, {x: 100, y: 900}, tagOf(5)),
      element(5, {x: 100, y: 900}, {x: 100, y: 100}, tagOf(6)),
    ]);
    expect(planToEdge(L.walls, [select(L.walls, {x: 200, y: 700})], 'left', L.ctx(), PAGE)).toEqual({change: null, message: 'This panel does not have four straight sides, so a side cannot be pushed out.'});
    expect(planToEdge(L.walls, [], 'left', L.ctx(), PAGE)).toEqual({change: null, message: 'Select a panel on the main page first.'});
  });
});

/**
 * TASK-0045: Border width no longer offers 0.2 (3 px), and no new border line is planned under 4 px (384 units). Pages
 * drawn with an older build still have this plugin's 3 px lines. A new border that would copy such a line's width is
 * drawn 4 px; a rest of an old line planned again where it was keeps its 3 px, since it is the same line.
 */
describe('TASK-0045: no new border line under 4 px, and rests of old 3 px lines stay 3 px', () => {
  const tagOf = (k: number) => writeTag('aaaaaa', 'b' + k);
  /** These elements as this plugin's 3 px lines, drawn with Border width 0.2 by an older build. */
  const thin = (els: ReadElement[]): ReadElement[] => els.map(e => ({...e, widthPx: 3, el: {...e.el, geometry: {...e.el.geometry, penWidth: 288}}}) as ReadElement);
  /** The widths of the black lines, as "pixels/units", each once. */
  const widthsOf = (lines: PlannedLine[]) => [...new Set(blacks(lines).map(l => l.widthPx + '/' + l.units))].sort();
  const xs = (l: PlannedLine) => [l.a.x, l.b.x].sort((p, q) => p - q);
  /** The old build's options: Border width 0.2, 3 px. */
  const OLD = {gaps: sameGaps(48), units: 288};
  /** A row of three panels whose top and bottom lines run across all three, with 48 px gaps between, as in TASK-0039. */
  const ROW = {top: 100, bottom: 400, xs: [100, 280, 328, 472, 520, 700]};
  const rowElements = (): ReadElement[] =>
    thin([
      element(0, {x: 100, y: ROW.top}, {x: 700, y: ROW.top}, tagOf(1)),
      element(1, {x: 100, y: ROW.bottom}, {x: 700, y: ROW.bottom}, tagOf(2)),
      ...ROW.xs.map((x, i) => element(2 + i, {x, y: ROW.top}, {x, y: ROW.bottom}, tagOf(3 + i))),
    ]);
  const MIDDLE = {x: 400, y: 250};

  it('newBorderWidth gives 4 px for a 3 px line and keeps 4 px and wider', () => {
    expect(newBorderWidth(3, 288)).toEqual([4, 384]);
    expect(newBorderWidth(2, 192)).toEqual([4, 384]);
    expect(newBorderWidth(4, 384)).toEqual([4, 384]);
    expect(newBorderWidth(6, 576)).toEqual([6, 576]);
  });

  it('a border 3 px wide is continued by a 4 px line that starts on its first pixel', () => {
    const c = continuation({centre: 101.5, thickness: 3});
    expect(c).toEqual({at: 101, units: 384, widthPx: 4});
    expect(linePixels(c.at, c.widthPx)).toEqual([100, 103]);
  });

  it('Merge of two panels of 3 px lines: the joined outline is 4 px', () => {
    const A = {left: 100, top: 100, right: 376, bottom: 900};
    const B = {left: 424, top: 100, right: 700, bottom: 900};
    const {walls, ctx} = pageOf(thin(ownBoxes([A, B])));
    const r = planMerge(walls, [select(walls, middle(A)), select(walls, middle(B))], OPTIONS, ctx());
    if (!('change' in r)) {
      throw new Error(r.message);
    }
    expect(whites(r.change.lines)).toEqual([]);
    expect(widthsOf(r.change.lines)).toEqual(['4/384']);
    // The top and the bottom are each one line from the left side to the right side; 4 px at x 699 covers x 698 to 701,
    // up to the outer pixel of the 3 px right side at x 700.
    const level = blacks(r.change.lines).filter(l => l.a.y === l.b.y);
    expect(level.map(l => [xs(l), l.a.y]).sort()).toEqual(
      [
        [[100, 699], 100],
        [[100, 699], 900],
      ].sort(),
    );
  });

  it('Merge across a slanted cut of 3 px lines: the outline and the joined slanted side are 4 px', () => {
    const {walls, page, ctx} = pageOf(thin(ownBoxes([P])));
    const tap = (direction: 'sideBySide' | 'stacked', from: number, to: number): SplitWay => ({kind: 'tap', cuts: [{direction, from, to}]});
    const cut = planSplit(walls, [select(walls, middle(P))], tap('sideBySide', 0.4, 0.6), OLD, ctx()).change as LineChange;
    expect(widthsOf(cut.lines)).toEqual(['3/288']);
    const after = wallsWithPlan(walls, [cut], page);
    // The halves of the cut merged again: the top and the bottom are planned whole.
    const merged = planMerge(after, [select(after, {x: 200, y: 500}), select(after, {x: 650, y: 500})], OPTIONS, ctx([cut]));
    if (!('change' in merged)) {
      throw new Error(merged.message);
    }
    expect(widthsOf(merged.change.lines)).toEqual(['4/384']);
    // The left half split in two, one above the other: its slanted side is drawn again in two 3 px pieces.
    const left = select(after, {x: 200, y: 500});
    const grid = planSplit(after, [left], {kind: 'grid', across: 1, down: 2}, OLD, ctx([cut])).change as LineChange;
    const again = wallsWithPlan(walls, [cut, grid], page);
    const upper = select(again, {x: 200, y: 300});
    const lower = select(again, {x: 200, y: 750});
    // Merged again, the two slanted pieces in a row become one slanted line, 4 px.
    const joined = planMerge(again, [upper, lower], OPTIONS, ctx([cut, grid]));
    if (!('change' in joined)) {
      throw new Error(joined.message);
    }
    const slanted = blacks(joined.change.lines).filter(l => l.a.x !== l.b.x && l.a.y !== l.b.y);
    expect(slanted).toHaveLength(1);
    expect(widthsOf(joined.change.lines)).toEqual(['4/384']);
  });

  it('Move border of two panels of 3 px lines: the facing lines and the lines that end at the gap are drawn again 4 px', () => {
    const A: Rect = {left: 100, top: 100, right: 350, bottom: 900};
    const B: Rect = {left: 398, top: 100, right: 700, bottom: 900};
    const {walls, ctx} = pageOf(thin(ownBoxes([A, B])));
    const r = planMoveBorder(walls, [select(walls, middle(A))], 'right', 48, ctx(), PAGE);
    expect(r.message).toBe('');
    const change = r.change as LineChange;
    expect(refsOf(change.removes)).toEqual([0, 1, 2, 4, 6, 7]);
    expect(blacks(change.lines)).toHaveLength(6);
    expect(widthsOf(change.lines)).toEqual(['4/384']);
  });

  it('Move border of a side that runs on past the panel: the line at the new place is 4 px, the rests where it was stay 3 px', () => {
    const {walls, ctx} = pageOf(rowElements());
    const r = planMoveBorder(walls, [select(walls, MIDDLE)], 'top', -24, ctx(), PAGE);
    expect(r.message).toBe('');
    const lines = blacks((r.change as LineChange).lines);
    // The top line along all three panels: its two ends stay where they were, 3 px.
    expect(lines.filter(l => l.units === 288).map(l => [xs(l), l.a.y]).sort()).toEqual(
      [
        [[100, 328], 100],
        [[472, 700], 100],
      ].sort(),
    );
    // The middle panel's top at y 76, and its two sides drawn up to it: new borders, 4 px.
    const fresh = lines.filter(l => l.units !== 288);
    expect(fresh.length).toBe(3);
    expect(fresh.every(l => l.units === 384 && l.widthPx === 4)).toBe(true);
    expect(fresh.some(l => l.a.y === 76 && l.b.y === 76)).toBe(true);
  });

  it('To page edge of a panel of 3 px lines: the two sides that run on to the edge are 4 px', () => {
    const Q: Rect = {left: 100, top: 300, right: 700, bottom: 900};
    const {walls, ctx} = pageOf(thin(ownBoxes([Q])));
    const change = planToEdge(walls, [select(walls, middle(Q))], 'top', ctx(), PAGE).change as LineChange;
    expect(refsOf(change.removes)).toEqual([0, 1, 3]);
    expect(blacks(change.lines).map(l => [l.a.x, l.b.x, Math.min(l.a.y, l.b.y), Math.max(l.a.y, l.b.y)]).sort()).toEqual(
      [
        [100, 100, 0, 899],
        [700, 700, 0, 899],
      ].sort(),
    );
    expect(widthsOf(change.lines)).toEqual(['4/384']);
  });

  it('To page edge across a 3 px line in the margin: the line keeps its two ends, 3 px; the sides to the edge are 4 px', () => {
    const frame = {left: 50, top: 50, right: 750, bottom: 950};
    const Q: Rect = {left: 100, top: 300, right: 700, bottom: 900};
    const {walls, ctx} = pageOf(thin(ownBoxes([frame, Q])));
    const lines = blacks((planToEdge(walls, [select(walls, middle(Q))], 'top', ctx(), PAGE).change as LineChange).lines);
    expect(lines.filter(l => l.units === 288).map(l => [xs(l), l.a.y]).sort()).toEqual(
      [
        [[50, 101], 50],
        [[700, 750], 50],
      ].sort(),
    );
    expect(lines.filter(l => l.units !== 288).map(l => l.units)).toEqual([384, 384]);
  });

  it('Remove of the middle panel of a row of 3 px lines: the top and bottom lines are planned again where they were, 3 px', () => {
    const {walls, ctx} = pageOf(rowElements());
    const change = planRemove(walls, [select(walls, MIDDLE)], 'selected', ctx()).change as LineChange;
    expect(refsOf(change.removes)).toEqual([0, 1, 4, 5]);
    expect(blacks(change.lines)).toHaveLength(4);
    expect(widthsOf(change.lines)).toEqual(['3/288']);
  });

  it('Border style of the middle panel of a row of 3 px lines: the rests keep 3 px, the new lines take the chosen width', () => {
    const {walls, ctx} = pageOf(rowElements());
    const change = planStyle(walls, [select(walls, MIDDLE)], {units: 384, penColor: 0}, ctx()).change as LineChange;
    expect(refsOf(change.removes)).toEqual([0, 1, 4, 5]);
    const lines = blacks(change.lines);
    expect(lines.filter(l => l.units === 288).map(l => [xs(l), l.a.y]).sort()).toEqual(
      [
        [[100, 329], 100],
        [[472, 700], 100],
        [[100, 329], 400],
        [[472, 700], 400],
      ].sort(),
    );
    expect(lines.filter(l => l.units !== 288).map(l => l.units)).toEqual([384, 384, 384, 384]);
  });
});

// ---- One line across every selected panel (TASK-0057) ----------------------------------------------------------------

describe('one line on the page cuts every selected panel it crosses (TASK-0057)', () => {
  /** Two panels one above the other, 48 px apart, with different corners and widths. */
  const A: Rect = {left: 100, top: 100, right: 560, bottom: 400};
  const B: Rect = {left: 161, top: 448, right: 700, bottom: 900};
  const vertical = (x0: number, x1: number = x0): PageLine => ({a: {x: x0, y: 100}, b: {x: x1, y: 900}, direction: 'sideBySide'});
  const horizontal = (y0: number, y1: number = y0): PageLine => ({a: {x: 100, y: y0}, b: {x: 700, y: y1}, direction: 'stacked'});
  const plan = (p: ReturnType<typeof pageOf>, points: Point[], line: PageLine, before: PlannedChange[] = [], options = OPTIONS) => {
    const walls = wallsWithPlan(p.walls, before, p.page);
    return planPageLine(walls, points.map(q => select(walls, q)), line, options, p.ctx(before));
  };
  const planned = (r: ReturnType<typeof planPageLine>): LineChange => {
    if (!r.change) {
      throw new Error(r.message);
    }
    return r.change;
  };
  const offLine = (p: Point, a: Point, b: Point) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y);
  const uprightXs = (lines: PlannedLine[]) => blacks(lines).filter(l => l.a.x === l.b.x).map(l => l.a.x);
  /** The border lines that slant: those of a slanted line, since the panels here are boxes. */
  const slants = (lines: PlannedLine[]) => blacks(lines).filter(l => spanOf(l) === null);
  const noTwins = (lines: PlannedLine[]) => expect(new Set(lines.map(l => at(l) + l.white)).size).toBe(lines.length);

  it('two panels this plugin drew, one above the other: four panels and one straight gap, though their widths differ', () => {
    const p = pageOf(ownBoxes([A, B]));
    // Every place gives the same two uprights in both panels; the panels' corners differ by an odd number of pixels.
    for (const x of [320, 321, 320.5, 333.3]) {
      const r = plan(p, [middle(A), middle(B)], vertical(x));
      const change = planned(r);
      const edges = uprightXs(change.lines).filter(v => ![A.left, A.right, B.left, B.right].includes(v));
      const left = Math.round(x - 24);
      expect(edges.sort((u, v) => u - v)).toEqual([left, left, left + 48, left + 48]);
      expect(whites(change.lines)).toEqual([]);
      expect(refsOf(change.removes)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      noTwins(change.lines);
    }
    const r = plan(p, [middle(A), middle(B)], vertical(320));
    const change = planned(r);
    expect(change.kind).toBe('split');
    expect(change.points).toEqual([middle(A), middle(B)]);
    expect(r.ends).toEqual([{x: 320, y: 100}, {x: 320, y: 900}]);
    const after = wallsWithPlan(p.walls, [change], p.page);
    expect(panelsAt(after, [{x: 200, y: 250}, {x: 450, y: 250}, {x: 230, y: 700}, {x: 600, y: 700}])).toHaveLength(4);
    for (const y of [100, 250, 400, 424, 448, 700, 900]) {
      expect(findPanel(after, {x: 320, y}).kind).toBe('none');
    }
  });

  it('the same on template panels: nothing is taken away, and white marks lie only where the gap opens a border', () => {
    const p = pageOf([], wallsOf([A, B]));
    const change = planned(plan(p, [middle(A), middle(B)], vertical(320)));
    expect(change.removes).toBeUndefined();
    expect(blacks(change.lines)).toHaveLength(4);
    const marks = whites(change.lines);
    // One mark over each of the four borders, within 3 px of the border's cells.
    const rows = marks.map(m => (m.a.y + m.b.y) / 2).sort((x, y) => x - y);
    [100, 400, 448, 900].forEach((y, i) => expect(Math.abs(rows[i] - y)).toBeLessThanOrEqual(3));
    expect(marks.every(m => Math.min(m.a.x, m.b.x) >= 296 && Math.max(m.a.x, m.b.x) <= 344)).toBe(true);
    for (const y of [A.top, A.bottom, B.top, B.bottom]) {
      expect(covered(change.lines, {x: 320, y})).toBe(true);
    }
    const after = wallsWithPlan(p.walls, [change], p.page);
    expect(panelsAt(after, [{x: 200, y: 250}, {x: 450, y: 250}, {x: 230, y: 700}, {x: 600, y: 700}])).toHaveLength(4);
  });

  it('two panels side by side: a horizontal line opens the border of each, and nothing is planned twice', () => {
    const L: Rect = {left: 100, top: 100, right: 376, bottom: 900};
    const Q: Rect = {left: 424, top: 141, right: 700, bottom: 900};
    for (const p of [pageOf(ownBoxes([L, Q])), pageOf([], wallsOf([L, Q]))]) {
      const r = plan(p, [middle(Q), middle(L)], horizontal(500));
      const change = planned(r);
      // A template border read on the 4 px cells lies up to 2 px off.
      expect(r.ends?.map((e, i) => Math.abs(e.x - [100, 700][i]) <= 2 && e.y === 500)).toEqual([true, true]);
      noTwins(change.lines);
      const after = wallsWithPlan(p.walls, [change], p.page);
      expect(panelsAt(after, [{x: 200, y: 300}, {x: 200, y: 700}, {x: 600, y: 300}, {x: 600, y: 700}])).toHaveLength(4);
      expect(findPanel(after, {x: 400, y: 500}).kind).toBe('none');
    }
  });

  it('a selected panel the line does not cross is untouched, and so is a panel beside it that is not selected', () => {
    const L: Rect = {left: 100, top: 100, right: 376, bottom: 900};
    const Q: Rect = {left: 424, top: 100, right: 700, bottom: 900};
    const p = pageOf(ownBoxes([L, Q]));
    const alone = planned(plan(p, [middle(L)], vertical(240)));
    expect(planned(plan(p, [middle(L), middle(Q)], vertical(240)))).toEqual(alone);
    expect(alone.points).toEqual([middle(L)]);
    expect(refsOf(alone.removes)).toEqual([0, 1, 2, 3]);
    // A horizontal line would run on into Q, which is not selected.
    const r = plan(p, [middle(L)], horizontal(500));
    expect(r.ends).toEqual([{x: 100, y: 500}, {x: 376, y: 500}]);
    expect(refsOf(planned(r).removes)).toEqual([0, 1, 2, 3]);
    expect(planned(r).lines.every(l => Math.max(l.a.x, l.b.x) <= 376)).toBe(true);
    const after = wallsWithPlan(p.walls, [planned(r)], p.page);
    expect(select(after, middle(Q)).bounds).toEqual(select(p.walls, middle(Q)).bounds);
  });

  it('a border shared with no gap: opened once when both panels are cut, kept whole when the panel across is not selected', () => {
    const top: Rect = {left: 100, top: 100, right: 700, bottom: 500};
    const low: Rect = {left: 100, top: 500, right: 700, bottom: 900};
    // This plugin's lines, with one line for the shared border: the first of each box is its top.
    const lines = [...ownBoxes([top]), ...ownBoxes([low], 4).slice(1)];
    for (const p of [pageOf([], wallsOf([top, low])), pageOf(lines)]) {
      const both = planned(plan(p, [middle(top), middle(low)], vertical(400)));
      noTwins(both.lines);
      expect(new Set(refsOf(both.removes)).size).toBe(refsOf(both.removes).length);
      expect(whites(both.lines).filter(m => Math.abs(m.a.y - 500) < 12)).toHaveLength(p.page.lines.length > 0 ? 0 : 1);
      const quarters = [{x: 200, y: 300}, {x: 600, y: 300}, {x: 200, y: 700}, {x: 600, y: 700}];
      expect(panelsAt(wallsWithPlan(p.walls, [both], p.page), quarters)).toHaveLength(4);
      expect(findPanel(wallsWithPlan(p.walls, [both], p.page), {x: 400, y: 500}).kind).toBe('none');
      const one = planned(plan(p, [middle(top)], vertical(400)));
      expect(covered(one.lines, {x: 400, y: 500})).toBe(false);
      const after = wallsWithPlan(p.walls, [one], p.page);
      expect(select(after, middle(low)).bounds).toEqual(select(p.walls, middle(low)).bounds);
      expect(panelsAt(after, quarters.slice(0, 2))).toHaveLength(2);
    }
  });

  it('three panels that meet without gaps: a line that ends above the border between two of them opens neither', () => {
    const p = pageOf([], wallsOf([{left: 100, top: 100, right: 700, bottom: 500}, {left: 100, top: 500, right: 400, bottom: 900}, {left: 400, top: 500, right: 700, bottom: 900}]));
    const change = planned(plan(p, [{x: 200, y: 300}], vertical(400)));
    const after = wallsWithPlan(p.walls, [change], p.page);
    expect(panelsAt(after, [{x: 200, y: 300}, {x: 600, y: 300}, {x: 200, y: 700}, {x: 600, y: 700}])).toHaveLength(4);
    expect(covered(change.lines, {x: 400, y: 500})).toBe(false);
  });

  it('a slanted line keeps one slant through both panels, also a slant of a few pixels', () => {
    for (const p of [pageOf(ownBoxes([A, B])), pageOf([], wallsOf([A, B]))]) {
      for (const line of [vertical(270, 390), vertical(320, 332), {...vertical(270, 390), a: {x: 390, y: 900}, b: {x: 270, y: 100}}]) {
        const r = plan(p, [middle(B), middle(A)], line);
        const change = planned(r);
        const cuts = slants(change.lines);
        expect(cuts).toHaveLength(4);
        for (const l of cuts) {
          // Each border line lies half a gap, along the page's edge, from the page line.
          const side = (l.a.x + l.b.x) / 2 < line.a.x + ((line.b.x - line.a.x) * ((l.a.y + l.b.y) / 2 - line.a.y)) / (line.b.y - line.a.y) ? -24 : 24;
          for (const q of [l.a, l.b]) {
            expect(offLine(q, {x: line.a.x + side, y: line.a.y}, {x: line.b.x + side, y: line.b.y})).toBeLessThanOrEqual(1);
          }
        }
        const [from, to] = r.ends as [Point, Point];
        expect([offLine(from, line.a, line.b), offLine(to, line.a, line.b)].every(v => v < 1)).toBe(true);
        expect([Math.abs(from.y - 100) <= 2, Math.abs(to.y - 900) <= 2]).toEqual([true, true]);
        const after = wallsWithPlan(p.walls, [change], p.page);
        expect(panelsAt(after, [{x: 150, y: 250}, {x: 500, y: 250}, {x: 230, y: 700}, {x: 600, y: 700}])).toHaveLength(4);
      }
    }
  });

  it('a horizontal line across a planned slanted line cuts both halves, straight or slanted, on one page line', () => {
    const p = pageOf(ownBoxes([P]));
    const first = planned(plan(p, [middle(P)], vertical(360, 440)));
    for (const line of [horizontal(500), horizontal(460, 540), horizontal(498, 503)]) {
      const r = plan(p, [{x: 200, y: 300}, {x: 600, y: 300}], line, [first]);
      const change = planned(r);
      expect(r).toMatchObject({slanted: 2});
      const after = wallsWithPlan(p.walls, [first, change], p.page);
      expect(panelsAt(after, [{x: 200, y: 250}, {x: 600, y: 250}, {x: 200, y: 750}, {x: 600, y: 750}])).toHaveLength(4);
      // The new border lines: those near the page line that run across it. Each lies 24 px above or below it.
      const flat = blacks(change.lines).filter(l => Math.abs(l.b.x - l.a.x) > 100 && [l.a, l.b].every(q => q.y > 400 && q.y < 600));
      expect(flat).toHaveLength(4);
      for (const l of flat) {
        const off = (q: Point) => q.y - (line.a.y + ((line.b.y - line.a.y) * (q.x - line.a.x)) / (line.b.x - line.a.x));
        for (const q of [l.a, l.b]) {
          expect(Math.abs(Math.abs(off(q)) - 24)).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('a slanted line through a rectangle and a panel with a slanted side draws the same two lines in both', () => {
    const p = pageOf(ownBoxes([A, B]));
    const first = planned(plan(p, [middle(A)], {a: {x: 420, y: 100}, b: {x: 480, y: 400}, direction: 'sideBySide'}));
    const line = vertical(180, 420);
    const change = planned(plan(p, [{x: 200, y: 250}, middle(B)], line, [first]));
    const cuts = slants(change.lines).filter(l => [l.a, l.b].every(q => Math.abs(q.x - (180 + (240 * (q.y - 100)) / 800)) < 40));
    expect(cuts).toHaveLength(4);
    for (const l of cuts) {
      for (const q of [l.a, l.b]) {
        expect(Math.abs(Math.abs(q.x - (180 + (240 * (q.y - 100)) / 800)) - 24)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('the empty page is cut like one panel, and two equal points give a straight line', () => {
    const p = pageOf([]);
    const r = plan(p, [middle(P)], {a: {x: 400, y: 500}, b: {x: 400, y: 500}, direction: 'sideBySide'});
    expect(r.ends).toEqual([{x: 400, y: 120}, {x: 400, y: 880}]);
    expect(panelsAt(wallsWithPlan(p.walls, [planned(r)], p.page), [{x: 200, y: 500}, {x: 600, y: 500}])).toHaveLength(2);
    expect(plan(p, [middle(P)], {a: {x: 400, y: 500}, b: {x: 400, y: 500}, direction: 'stacked'}).ends).toEqual([{x: 120, y: 500}, {x: 680, y: 500}]);
  });

  describe('refuses with a sentence and plans nothing', () => {
    const no = (message: string, point?: Point) => ({change: null, message, ends: null, ...(point ? {point} : {})});
    const p = pageOf(ownBoxes([A, B]));

    it('a line that crosses none of the selected panels', () => {
      expect(plan(p, [middle(A), middle(B)], vertical(760))).toEqual(no(LINE_NO_PANEL_MESSAGE));
      // In the gap between the two, and with nothing selected.
      expect(plan(p, [middle(A), middle(B)], horizontal(424))).toEqual(no(LINE_NO_PANEL_MESSAGE));
      expect(plan(p, [], vertical(320))).toEqual(no(LINE_NO_PANEL_MESSAGE));
      expect(LINE_NO_PANEL_MESSAGE).toBe('The line crosses none of the selected panels, so nothing was cut.');
    });

    it('a line that leaves a panel through the side next to the one it came in by; the other panel is not cut either', () => {
      const line: PageLine = {a: {x: 300, y: 424}, b: {x: 700, y: 700}, direction: 'sideBySide'};
      expect(plan(p, [middle(B)], line)).toEqual(no(VERTICAL_LINE_SIDES_MESSAGE, middle(B)));
      expect(plan(p, [middle(A), middle(B)], {a: {x: 100, y: 200}, b: {x: 560, y: 480}, direction: 'stacked'})).toEqual(no(HORIZONTAL_LINE_SIDES_MESSAGE, middle(A)));
      // A vertical line that lies flat runs from left to right.
      expect(plan(p, [middle(A)], {...horizontal(250), direction: 'sideBySide'})).toEqual(no(VERTICAL_LINE_SIDES_MESSAGE, middle(A)));
    });

    it('a line that would leave a part narrower than 24 px; beside a panel with room, that panel is cut and this one left as it was (TASK-0087)', () => {
      const sentence = lineTooNarrowLine(MIN_PANEL_PX);
      expect(sentence).toBe('The line cannot go there: a part of a panel would be narrower than 24 px.');
      // B's left side is at 161: a gap that starts at 185 leaves exactly 24 px.
      expect(plan(p, [middle(A), middle(B)], vertical(209)).change).not.toBeNull();
      expect(plan(p, [middle(B)], vertical(208))).toEqual(no(sentence, middle(B)));
      expect(plan(p, [middle(A), middle(B)], vertical(208))).toMatchObject({message: '', change: {points: [middle(A)]}, refused: [{point: middle(B), message: sentence}]});
      expect(plan(p, [middle(A)], vertical(208)).change).not.toBeNull();
      expect(plan(p, [middle(A)], vertical(540))).toEqual(no(sentence, middle(A)));
      expect(plan(p, [middle(A), middle(B)], vertical(540))).toMatchObject({message: '', change: {points: [middle(B)]}, refused: [{point: middle(A), message: sentence}]});
    });

    it('a panel with a slanted side that could not be measured, or with more than four sides, only when the line crosses it; beside a panel that can be cut, it is left as it was (TASK-0087)', () => {
      const box = boxStrokes([{left: 100, top: 100, right: 700, bottom: 400}]);
      const stroke = (a: Point, b: Point, order: number): PageStroke => ({points: [a, b], white: false, order, straight: true, widthPx: 6});
      const slant = pageOf([], applyPageStrokes(emptyGrid(PAGE), [...box, stroke({x: 100, y: 448}, {x: 500, y: 448}, 10), stroke({x: 500, y: 448}, {x: 600, y: 900}, 11), stroke({x: 600, y: 900}, {x: 100, y: 900}, 12), stroke({x: 100, y: 900}, {x: 100, y: 448}, 13)]).walls);
      const both = [{x: 400, y: 250}, {x: 250, y: 700}];
      expect(plan(slant, [both[1]], vertical(300))).toEqual(no(SLANTED_NOT_OWN_MESSAGE, both[1]));
      expect(plan(slant, both, vertical(300))).toMatchObject({message: '', change: {points: [both[0]]}, refused: [{point: both[1], message: SLANTED_NOT_OWN_MESSAGE}]});
      expect(plan(slant, both, vertical(650)).change).not.toBeNull();
      const corner = pageOf([], applyPageStrokes(emptyGrid(PAGE), [...boxStrokes([P]), stroke({x: 400, y: 500}, {x: 700, y: 500}, 10), stroke({x: 400, y: 500}, {x: 400, y: 900}, 11)]).walls);
      expect(plan(corner, [{x: 200, y: 200}], vertical(250))).toEqual(no(NOT_RECTANGLE_MESSAGE, {x: 200, y: 200}));
      expect(plan(corner, [{x: 550, y: 700}, {x: 200, y: 200}], horizontal(700))).toMatchObject({message: '', change: {points: [{x: 550, y: 700}]}, refused: [{point: {x: 200, y: 200}, message: NOT_RECTANGLE_MESSAGE}]});
    });

    it('a gap too narrow for the Border width', () => {
      expect(plan(p, [middle(A)], vertical(320), [], {gaps: sameGaps(12), units: 960})).toEqual(no(GAP_TOO_NARROW_MESSAGE, middle(A)));
    });
  });
});

// ---- A held line: its grips, its snap and its numbers (TASK-0059) ----------------------------------------------------

describe('a held line moves, slants and shows its numbers (TASK-0059)', () => {
  const A: Rect = {left: 100, top: 100, right: 560, bottom: 400};
  const B: Rect = {left: 161, top: 448, right: 701, bottom: 900};
  const down = (x0: number, x1 = x0): PageLine => ({a: {x: x0, y: 100}, b: {x: x1, y: 900}, direction: 'sideBySide'});
  const across = (y0: number, y1 = y0): PageLine => ({a: {x: 100, y: y0}, b: {x: 700, y: y1}, direction: 'stacked'});
  /** The line planned in one panel, P, as the page holds it. */
  const hold = (line: PageLine): HeldLine => {
    const p = pageOf(ownBoxes([P]));
    const r = planPageLine(p.walls, [select(p.walls, middle(P))], line, OPTIONS, p.ctx());
    if (!r.change) {
      throw new Error(r.message);
    }
    return {direction: line.direction, ends: r.ends, borders: r.borders};
  };
  const numbersOf = (held: HeldLine, l: PageLine) => heldNumbers({...held, ends: [l.a, l.b]});

  it('a planned line tells its two ends and the borders they lie on', () => {
    const held = hold(down(340, 420));
    expect(held.ends).toEqual([{x: 340, y: 100}, {x: 420, y: 900}]);
    expect(held.borders).toEqual([[{x: 100, y: 100}, {x: 700, y: 100}], [{x: 100, y: 900}, {x: 700, y: 900}]]);
    expect(heldMiddle(held)).toEqual({x: 380, y: 500});
  });

  it('the middle grip moves both ends by the same distance, and the slant stays', () => {
    // Let go away from the middle of the line too: the line then runs through the pen, to the nearest whole pixel.
    expect(moveGrip(hold(down(340, 420)), 'middle', {x: 440, y: 500})).toEqual(down(400, 480));
    expect(moveGrip(hold(down(340, 420)), 'middle', {x: 420.2, y: 300})).toEqual(down(400, 480));
    expect(moveGrip(hold(down(340)), 'middle', {x: 300, y: 777})).toEqual(down(300));
    expect(moveGrip(hold(across(300, 360)), 'middle', {x: 400, y: 530})).toEqual(across(500, 560));
  });

  it('an end grip moves that end along its border and leaves the other end where it was', () => {
    // The pen may stray off the border.
    expect(moveGrip(hold(down(340)), 'from', {x: 240, y: 160})).toEqual(down(240, 340));
    expect(moveGrip(hold(down(340)), 'to', {x: 440, y: 860})).toEqual(down(340, 440));
    expect(moveGrip(hold(across(300, 360)), 'to', {x: 650, y: 500})).toEqual(across(300, 500));
    // Along a slanted border the end stays on the border.
    const held: HeldLine = {...hold(down(340)), borders: [[{x: 100, y: 100}, {x: 700, y: 700}], [{x: 100, y: 900}, {x: 700, y: 900}]]};
    expect(moveGrip(held, 'from', {x: 200, y: 200}).a).toEqual({x: 200, y: 200});
    expect(moveGrip(held, 'from', {x: 220, y: 180}).a).toEqual({x: 200, y: 200});
  });

  it('ends less than 8 px apart make the line straight; 8 px apart they do not', () => {
    const held = hold(down(340, 420));
    expect(moveGrip(held, 'to', {x: 340 + SNAP_STRAIGHT_PX - 1, y: 900})).toEqual(down(340));
    expect(moveGrip(held, 'from', {x: 420 - SNAP_STRAIGHT_PX + 1, y: 100})).toEqual(down(420));
    expect(moveGrip(held, 'to', {x: 340 + SNAP_STRAIGHT_PX, y: 900})).toEqual(down(340, 348));
  });

  it('a slant within 3 degrees of 15, 30 or 45 snaps to it, both ways; the other end stays', () => {
    // A low panel, so the line reaches 45 degrees before it leaves through the side.
    const held: HeldLine = {direction: 'sideBySide', ends: [{x: 400, y: 100}, {x: 400, y: 400}], borders: [[{x: 0, y: 100}, {x: 800, y: 100}], [{x: 0, y: 400}, {x: 800, y: 400}]]};
    const offset = (degrees: number) => 300 * Math.tan((degrees * Math.PI) / 180);
    for (const near of [15, 30, 45]) {
      for (const off of [-2, 2]) {
        for (const way of [-1, 1]) {
          const to = snapGripAngle(held, 'to', moveGrip(held, 'to', {x: 400 + way * offset(near + off), y: 400}));
          expect(to?.degrees).toBe(near);
          expect(to?.line.a).toEqual({x: 400, y: 100});
          expect(to?.line.b.x).toBeCloseTo(400 + way * offset(near), 6);
          const from = snapGripAngle(held, 'from', moveGrip(held, 'from', {x: 400 + way * offset(near + off), y: 100}));
          expect(from?.line.b).toEqual({x: 400, y: 400});
          expect(from?.line.a.x).toBeCloseTo(400 + way * offset(near), 6);
        }
      }
    }
    expect(snapGripAngle(held, 'to', moveGrip(held, 'to', {x: 400 + offset(22), y: 400}))).toBeNull();
  });

  it('an end let go within 3 degrees of straight makes the line straight, at both ends and leaning both ways; the other end stays (TASK-0078)', () => {
    for (const make of [down, across]) {
      const held = hold(make(400));
      const upright = held.direction === 'sideBySide';
      const [first, last] = held.borders.map(b => (upright ? b[0].y : b[0].x));
      const pen = (end: 'from' | 'to', along: number) => {
        const border = end === 'from' ? first : last;
        return moveGrip(held, end, upright ? {x: along, y: border} : {x: border, y: along});
      };
      // A grip lands on whole pixels: the last one within so many degrees.
      const offset = (degrees: number) => Math.floor((last - first) * Math.tan((degrees * Math.PI) / 180));
      for (const end of ['from', 'to'] as const) {
        for (const way of [-1, 1]) {
          for (const degrees of [1, 2, 3]) {
            const letGo = pen(end, 400 + way * offset(degrees));
            expect(numbersOf(held, letGo).degrees).not.toBe(0);
            expect(snapGripAngle(held, end, letGo)).toEqual({line: make(400), degrees: 0});
          }
          expect(snapGripAngle(held, end, pen(end, 400 + way * offset(3.5)))).toBeNull();
        }
      }
      expect(snapGripAngle(held, 'to', make(400))).toEqual({line: make(400), degrees: 0});
    }
  });

  it('− and + on the angle stop at whole degrees, so they reach 0 (TASK-0078)', () => {
    const leaning = (degrees: number): HeldLine => {
      const held = hold(down(400));
      const by = 400 * Math.tan((degrees * Math.PI) / 180);
      return {...held, ends: [{x: 400 - by, y: 100}, {x: 400 + by, y: 900}]};
    };
    const walk = (degrees: number, by: -1 | 1, presses: number) => {
      let held = leaning(degrees);
      return Array.from({length: presses}, () => {
        const l = nudgeLine(held, 'angle', by) as PageLine;
        held = {...held, ends: [l.a, l.b]};
        return Math.round(heldNumbers(held).degrees * 1e6) / 1e6;
      });
    };
    expect(walk(2.4, -1, 4)).toEqual([2, 1, 0, -1]);
    expect(walk(-0.6, 1, 2)).toEqual([0, 1]);
    expect(walk(2.4, 1, 2)).toEqual([3, 4]);
    expect(walk(-2.4, -1, 2)).toEqual([-3, -4]);
    expect(walk(5, -1, 2)).toEqual([4, 3]);
    expect(walk(-5, 1, 2)).toEqual([-4, -3]);
    // An angle the page shows as 2° counts as 2, though the line on the page is a hair off.
    expect([walk(1.97, 1, 1), walk(1.97, -1, 1), walk(2.03, 1, 1), walk(2.03, -1, 1)]).toEqual([[3], [1], [3], [1]]);
    const straight = nudgeLine(leaning(-0.6), 'angle', 1) as PageLine;
    expect(straight.a.x).toBe(straight.b.x);
  });

  it('− and + move an end 1 px, and turn the line to the next whole degree: about its middle, or about the other end (TASK-0205, TASK-0206)', () => {
    expect(NUDGE_PX).toBe(1);
    expect(nudgeLine(hold(down(340)), 'from', 1)).toEqual(down(341, 340));
    expect(nudgeLine(hold(down(340, 420)), 'to', -1)).toEqual(down(340, 419));
    expect(nudgeLine(hold(across(300, 360)), 'from', -1)).toEqual(across(299, 360));
    for (const line of [down(340), down(340, 420), down(420, 340), across(300), across(300, 360)]) {
      const held = hold(line);
      const before = heldNumbers(held);
      for (const by of [-1, 1] as const) {
        const next = by > 0 ? Math.floor(before.degrees) + 1 : Math.ceil(before.degrees) - 1;
        const turned = nudgeLine(held, 'angle', by) as PageLine;
        const after = numbersOf(held, turned);
        expect(after.degrees).toBeCloseTo(next, 6);
        expect((after.from + after.to) / 2).toBeCloseTo((before.from + before.to) / 2, 6);
        for (const [selected, stays] of [['from', 'to'], ['to', 'from']] as const) {
          const about = numbersOf(held, nudgeLine(held, 'angle', by, selected) as PageLine);
          expect([about.degrees, about[stays]].map(v => Math.round(v * 1000) / 1000)).toEqual([next, before[stays]]);
          expect(about[selected]).not.toBeCloseTo(before[selected], 3);
        }
        if (before.from === before.to) {
          // Turned back, a straight line is straight again and not a hair off.
          const back = numbersOf(held, nudgeLine({...held, ends: [turned.a, turned.b]}, 'angle', by === 1 ? -1 : 1) as PageLine);
          expect(back.from).toBeCloseTo(before.from, 6);
          expect(back.from).toBe(back.to);
        }
      }
    }
  });

  it('an angle reads in tenths, and as 0 when it is less than one', () => {
    expect([15, -30, 0.04, -0.04].map(angleLabel)).toEqual(['15°', '−30°', '0°', '0°']);
  });

  it('a line across two panels snaps to the middle and the thirds of either, the nearest within 40 px', () => {
    const p = pageOf(ownBoxes([A, B]));
    const panels = [select(p.walls, middle(A)), select(p.walls, middle(B))];
    const snapAt = (x: number, some = panels) => {
      const s = snapLine(down(x), lineSnapTargets(p.walls, some, down(x), 48, p.ctx()));
      return s && [s.snapped, Math.round(s.line.a.x), Math.round(s.line.b.x)];
    };
    // The middle of A lies at 330 and one third of B at 341; the middle of B at 431 and two thirds of A at 407.
    expect(snapAt(325)).toEqual(['middle', 330, 330]);
    // 440 lies 4 px from three quarters of A (444) and 9 from the middle of B; with no fifths the quarters pull further.
    expect(snapAt(440)).toEqual(['three-quarters', 444, 444]);
    expect(snapAt(434)).toEqual(['middle', 431, 431]);
    expect(snapAt(350)?.[0]).toBe('third');
    // Four fifths of B lay here; no place any more.
    expect(snapAt(464)).toBeNull();
    // Only the panels the line crosses count: at 600 it crosses B alone.
    expect(snapAt(431)?.[0]).toBe('middle');
    expect(snapAt(450, [panels[0]])?.[0]).toBe('three-quarters');
    // A slanted line that moves whole does not snap.
    expect(snapLine(down(325, 345), [{kind: 'middle', at: 330}])).toBeNull();
  });

  it('a Grid and a Layout as lines: each as long as it runs, in an order in which they can be planned', () => {
    const p = pageOf(ownBoxes([P]));
    const linesOf = (way: EvenWay) => linesOfWay(p.walls, [select(p.walls, middle(P))], way, OPTIONS, p.ctx())[0]?.lines.map(l => l.ends.map(e => [Math.round(e.x), Math.round(e.y)]));
    expect(linesOf({kind: 'grid', across: 2, down: 2})).toEqual([[[400, 100], [400, 900]], [[100, 500], [700, 500]]]);
    expect(linesOf({kind: 'grid', across: 1, down: 1})).toEqual([]);
    // The line under the wide panel starts at the lower line of the gap above it.
    expect(linesOf({kind: 'layout', layout: 'up:AA/BC'})).toEqual([[[100, 500], [700, 500]], [[400, 524], [400, 900]]]);
    expect(linesOf({kind: 'layout', layout: 'up:AB/AC'})).toEqual([[[400, 100], [400, 900]], [[424, 500], [700, 500]]]);
  });
});

describe('a border on the page is found under a tap (TASK-0060)', () => {
  const PAIR: Rect[] = [{left: 100, top: 100, right: 376, bottom: 900}, {left: 424, top: 100, right: 700, bottom: 900}];
  const walls = wallsOf(PAIR);
  const ctx: PlanContext = {walls, changes: [], page: null};
  const place = (p: Point) => {
    const b = borderUnder(walls, p, 24, ctx);
    return b && {ends: b.ends, gap: b.gap, side: b.side, across: b.across !== null};
  };

  it('a point on either facing border and one in the gap give the same stretch, down the middle of the gap', () => {
    const middleOfGap = place({x: 400, y: 500});
    expect(middleOfGap).toMatchObject({gap: 48, side: 'right', across: true});
    const [a, b] = middleOfGap!.ends;
    expect([a.x, b.x].every(x => Math.abs(x - 400) <= 2) && Math.abs(a.y - 100) <= 2 && Math.abs(b.y - 900) <= 2).toBe(true);
    for (const p of [{x: 376, y: 500}, {x: 424, y: 500}, {x: 390, y: 250}, {x: 356, y: 700}, {x: 444, y: 700}]) {
      expect(place(p)).toEqual(middleOfGap);
    }
  });

  it('a point far inside a panel, or far outside every panel, gives none', () => {
    for (const p of [{x: 240, y: 500}, {x: 560, y: 300}, {x: 30, y: 500}, {x: 400, y: 960}]) {
      expect(place(p)).toBeNull();
    }
  });

  it('a border with no panel across is held alone, from inside and from outside', () => {
    for (const x of [90, 100, 112]) {
      expect(place({x, y: 500})).toMatchObject({gap: 0, side: 'left', across: false});
    }
    expect(place({x: 240, y: 100})).toMatchObject({gap: 0, side: 'top', across: false});
  });

  it('the distance to a held line ends at its ends', () => {
    const held = {direction: 'stacked' as const, ends: [{x: 300, y: 500}, {x: 700, y: 500}] as [Point, Point], borders: [] as never, gap: 48};
    expect(awayFrom(held, {x: 400, y: 530})).toEqual({line: 30, gap: 6});
    expect(awayFrom(held, {x: 200, y: 500})).toEqual({line: 100, gap: 76});
  });
});

describe('Snap takes the whole gap beside the panel, no single border of it (TASK-0140)', () => {
  // A left column of two panels with a 48 px gap (its middle on y 224) and a right column to cut, 6 px lines.
  const LT: Rect = {left: 100, top: 100, right: 380, bottom: 200};
  const LB: Rect = {left: 100, top: 248, right: 380, bottom: 900};
  const RIGHT: Rect = {left: 428, top: 100, right: 700, bottom: 900};
  const level = (y: number, r: Rect = RIGHT): PageLine => ({direction: 'stacked', a: {x: r.left, y}, b: {x: r.right, y}});
  const upright = (x: number, r: Rect): PageLine => ({direction: 'sideBySide', a: {x, y: r.top}, b: {x, y: r.bottom}});
  const targetsOf = (p: ReturnType<typeof pageOf>, panel: Rect, line: PageLine, gap = 48) => lineSnapTargets(p.walls, [select(p.walls, middle(panel))], line, gap, p.ctx());
  const gapPlaces = (targets: {kind: string; at: number}[]) => targets.filter(t => t.kind === 'gap' || t.kind === 'border').map(t => [t.kind, Math.round(t.at)]);
  const asTemplate = (rects: Rect[]) => pageOf([], wallsOf(rects));
  const userBoxes = (rects: Rect[]) => rects.flatMap((r, k) => sidesOf(r).map(([a, b], i) => element(100 + k * 4 + i, a, b, '')));

  it('the gap beside the cut panel is one target, on its middle: the new gap lies in line with it', () => {
    const p = pageOf(ownBoxes([LT, LB, RIGHT]));
    const targets = targetsOf(p, RIGHT, level(300));
    expect(gapPlaces(targets)).toEqual([['gap', 224]]);
    const snapped = snapLine(level(240), targets);
    expect([snapped?.snapped, snapped?.line.a.y, snapped?.line.b.y]).toEqual(['gap', 224, 224]);
    const {change} = planPageLine(p.walls, [select(p.walls, middle(RIGHT))], snapped?.line as PageLine, OPTIONS, p.ctx());
    const ys = [...new Set(blacks((change as LineChange).lines).filter(l => l.a.y === l.b.y && l.a.x !== l.b.x && l.a.y > 110 && l.a.y < 890).map(l => l.a.y))].sort((a, b) => a - b);
    expect(ys).toEqual([200, 248]);
    // The gap takes the line from 64 px.
    expect(snapLine(level(224 - 64), targets)?.line.a.y).toBe(224);
    expect(snapLine(level(224 - 65), targets)).toBeNull();
  });

  it('an upright line takes the gap of the panels above', () => {
    const TL: Rect = {left: 100, top: 100, right: 200, bottom: 380};
    const TR: Rect = {left: 248, top: 100, right: 700, bottom: 380};
    const WIDE: Rect = {left: 100, top: 428, right: 700, bottom: 900};
    const targets = targetsOf(pageOf(ownBoxes([TL, TR, WIDE])), WIDE, upright(400, WIDE));
    expect(gapPlaces(targets)).toEqual([['gap', 224]]);
  });

  it('of the middle of the panel and a gap, the nearer against its own reach wins', () => {
    const a: Rect = {left: 100, top: 100, right: 380, bottom: 514};
    const b: Rect = {left: 100, top: 562, right: 380, bottom: 900};
    const targets = targetsOf(pageOf(ownBoxes([a, b, RIGHT])), RIGHT, level(500));
    const snapAt = (y: number) => {
      const s = snapLine(level(y), targets);
      return s && [s.snapped, s.line.a.y];
    };
    expect(snapAt(505)).toEqual(['middle', 500]);
    expect(snapAt(515)).toEqual(['gap', 538]);
  });

  it("a gap between borders of this plugin, of the template and of the user's own drawing each counts", () => {
    for (const p of [pageOf(ownBoxes([LT, LB, RIGHT])), asTemplate([LT, LB, RIGHT]), pageOf(userBoxes([LT, LB, RIGHT]))]) {
      const found = gapPlaces(targetsOf(p, RIGHT, level(300)));
      expect(found).toHaveLength(1);
      expect(Math.abs((found[0][1] as number) - 224)).toBeLessThanOrEqual(4);
    }
  });

  it("the cut panel's own borders are no targets", () => {
    const alone = pageOf(ownBoxes([RIGHT]));
    expect(gapPlaces(targetsOf(alone, RIGHT, level(300)))).toEqual([]);
    expect(gapPlaces(targetsOf(alone, RIGHT, upright(560, RIGHT), 48))).toEqual([]);
  });

  it('the place of a gap does not depend on the width of the new gap', () => {
    const p = pageOf(ownBoxes([LT, LB, RIGHT]));
    expect(gapPlaces(targetsOf(p, RIGHT, level(300), 24))).toEqual([['gap', 224]]);
  });

  it('a border moved on the page takes a whole gap from 64 px', () => {
    const top: Rect[] = [{left: 100, top: 100, right: 376, bottom: 500}, {left: 424, top: 100, right: 700, bottom: 500}];
    const low: Rect[] = [{left: 100, top: 548, right: 556, bottom: 900}, {left: 604, top: 548, right: 700, bottom: 900}];
    const p = pageOf(ownBoxes([...top, ...low]));
    const panels = [select(p.walls, middle(top[0]))];
    expect(moveGap(p.walls, panels, 'right', p.ctx())?.middle).toBe(400);
    expect(snapMove(p.walls, panels, 'right', 162, p.ctx())).toEqual({distance: 180, snapped: 'gap'});
    expect(snapMove(p.walls, panels, 'right', 30, p.ctx())).toEqual({distance: 30, snapped: null});
  });
});

describe('an outer side slanted by planSlantBorder (TASK-0105)', () => {
  const {walls, ctx} = pageOf(ownBoxes([P]));
  const panel = () => select(walls, middle(P));
  const line = (a: Point, b: Point) => ({a, b, direction: 'sideBySide' as const});
  const OUTER_OPTIONS = {gaps: {sideBySide: 0, stacked: 0}, units: 576};

  it('the right side of a panel with no panel across it is drawn again slanted: one change, its old line taken away, the two sides at its ends drawn again to it', () => {
    const r = planSlantBorder(walls, panel(), 'right', line({x: 700, y: 100}, {x: 640, y: 900}), OUTER_OPTIONS, ctx(), undefined, PAGE);
    expect(r.message).toBe('');
    expect(r.changes).toHaveLength(1);
    const change = r.changes[0] as LineChange;
    expect(change.kind).toBe('move');
    // This plugin's right side and its bottom side are taken away; the top side already ends on the new line.
    expect(refsOf(change.removes)).toEqual([1, 2]);
    expect(whites(change.lines)).toEqual([]);
    const slanted = blacks(change.lines).filter(l => l.a.x !== l.b.x && l.a.y !== l.b.y);
    expect(slanted).toHaveLength(1);
    expect([slanted[0].a, slanted[0].b].map(p => Math.round(p.x)).sort()).toEqual([640, 700]);
    expect(r.ends?.map(p => Math.round(p.x))).toEqual([700, 640]);
  });

  it('an outer side with a slanted side at one of its ends is refused with its sentence', () => {
    const lines: [Point, Point][] = [[{x: 160, y: 100}, {x: 600, y: 100}], [{x: 600, y: 100}, {x: 600, y: 900}], [{x: 600, y: 900}, {x: 100, y: 900}], [{x: 100, y: 900}, {x: 160, y: 100}]];
    const slantedPanel = pageOf(ownBoxes([P]).map((e, i) => ({...e, points: lines[i], el: {...e.el, geometry: {...e.el.geometry, points: lines[i]}}})));
    const top = select(slantedPanel.walls, {x: 400, y: 500});
    const r = planSlantBorder(slantedPanel.walls, top, 'top', {a: {x: 160, y: 100}, b: {x: 600, y: 150}, direction: 'stacked'}, OUTER_OPTIONS, slantedPanel.ctx(), undefined, PAGE);
    expect([r.changes, r.message]).toEqual([[], OUTER_SLANT_SIDES_MESSAGE]);
  });
});
