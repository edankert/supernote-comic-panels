/**
 * The rules of a Draw that one undo takes away (plan.ts): where the lasso round old lines goes, when its catch may be
 * deleted, where the sticker's box goes, and the sentences and the log line that say which way a Draw went.
 */
import type {Point} from '../src/geometry';
import {
  BORDER_WIDTHS,
  LASSO_CLEAR_PX,
  LASSO_MIN_REACH_PX,
  UNDO_LOST_MESSAGE,
  afterDrawPlanMessage,
  boundsOf,
  boxFor,
  boxMovedBack,
  drawRouteLine,
  lassoKeepOut,
  lassoVerdict,
  noUndoLine,
  oldLinesLasso,
  placement,
  placementLine,
  placementShift,
  sameBox,
  writeTag,
  type DrawPlanReport,
  type FoundOldLine,
} from '../src/plan';
import {PEN_UNITS_PER_PX} from '../src/pixels';
import {GAP_MAX, GAP_MIN} from '../src/layouts';
import {GAP_BORDER_ROOM_PX} from '../src/edits';

const p = (x: number, y: number): Point => ({x, y});
const line = (a: Point, b: Point, widthPx = 6) => ({a, b, widthPx});
const PAGE = {width: 1000, height: 1200};

describe('the lasso round old lines', () => {

  it('reaches past every side a line lies along, by half the pen and 2 px', () => {
    const box = [line(p(100, 100), p(700, 100)), line(p(700, 100), p(700, 900)), line(p(700, 900), p(100, 900)), line(p(100, 900), p(100, 100))];
    expect(oldLinesLasso(box, PAGE)).toEqual({left: 95, top: 95, right: 705, bottom: 905});
    const wide = box.map(l => ({...l, widthPx: 24}));
    expect(oldLinesLasso(wide, PAGE)).toEqual({left: 86, top: 86, right: 714, bottom: 914});
  });

  it('pulls in a side that old lines only end on, so a line that stays along it is left out', () => {
    // The old lines of an L merge: the top panel's bottom and left, and the lower panel's top, right and left.
    const old = [
      line(p(700, 400), p(100, 400)),
      line(p(100, 400), p(100, 100)),
      line(p(100, 448), p(376, 448)),
      line(p(376, 448), p(376, 900)),
      line(p(100, 900), p(100, 448)),
    ];
    expect(oldLinesLasso(old, PAGE)).toEqual({left: 95, top: 105, right: 695, bottom: 895});
  });

  it('stays inside the page, and is null for no lines or a rectangle that comes out empty', () => {
    expect(oldLinesLasso([line(p(2, 2), p(2, 600)), line(p(2, 2), p(500, 2))], PAGE)).toEqual({left: 0, top: 0, right: 495, bottom: 595});
    expect(oldLinesLasso([line(p(998, 1198), p(998, 600)), line(p(998, 1198), p(500, 1198))], PAGE)).toEqual({left: 505, top: 605, right: 1000, bottom: 1200});
    expect(oldLinesLasso([], PAGE)).toBeNull();
    expect(oldLinesLasso([line(p(100, 100), p(104, 104))], PAGE)).toBeNull();
  });
});

describe('the lasso leaves out the items beside the old lines (TASK-0030)', () => {
  /** A box of four lines this wide, as the page holds them: points and a pen width in pen units. */
  const element = (a: Point, b: Point, widthPx: number, layerNum = 1) => ({layerNum, geometry: {points: [a, b], penWidth: widthPx * PEN_UNITS_PER_PX}});
  const boxLines = (left: number, right: number, widthPx: number) => [
    line(p(left, 100), p(right, 100), widthPx),
    line(p(right, 100), p(right, 900), widthPx),
    line(p(right, 900), p(left, 900), widthPx),
    line(p(left, 900), p(left, 100), widthPx),
  ];

  it("at the narrowest gap each Border width allows, the lasso round one panel's lines stops short of its neighbour's border", () => {
    for (const width of BORDER_WIDTHS) {
      const px = width.units / PEN_UNITS_PER_PX;
      const gap = Math.max(GAP_MIN, Math.ceil((px + GAP_BORDER_ROOM_PX) / 4) * 4);
      expect(gap).toBeLessThanOrEqual(GAP_MAX);
      const old = boxLines(100, 376, px);
      const neighbour = boxLines(376 + gap, 676, px).map(l => element(l.a, l.b, px));
      const lasso = oldLinesLasso(old, PAGE, lassoKeepOut(neighbour, new Set(), 1));
      expect(lasso).not.toBeNull();
      // Past the old lines' middle, and short of the neighbour's drawn edge.
      expect(lasso!.right - 376).toBeGreaterThanOrEqual(LASSO_MIN_REACH_PX);
      expect(lasso!.right).toBeLessThan(376 + gap - px / 2);
    }
  });

  it('pulls a side back to LASSO_CLEAR_PX short of an item beside it, and gives no lasso when that leaves too little reach', () => {
    const old = boxLines(100, 376, 24);
    expect(oldLinesLasso(old, PAGE)!.right).toBe(390);
    // A 16 px line of the user's at x 389 is drawn from 381: the right side stops at 380.
    const near = lassoKeepOut([element(p(389, 300), p(389, 700), 16)], new Set(), 1);
    expect(near).toEqual([{left: 381, top: 292, right: 397, bottom: 708}]);
    expect(oldLinesLasso(old, PAGE, near)).toEqual({left: 86, top: 86, right: 381 - LASSO_CLEAR_PX, bottom: 914});
    // Drawn from 377, the line leaves the lasso less than LASSO_MIN_REACH_PX past the old lines' middle at 376.
    expect(oldLinesLasso(old, PAGE, lassoKeepOut([element(p(385, 300), p(385, 700), 16)], new Set(), 1))).toBeNull();
    // An item above or below the rectangle, or one that crosses the old line itself, does not pull the side back.
    expect(oldLinesLasso(old, PAGE, lassoKeepOut([element(p(389, 950), p(389, 1100), 16)], new Set(), 1))!.right).toBe(390);
    expect(oldLinesLasso(old, PAGE, lassoKeepOut([element(p(350, 500), p(400, 500), 2)], new Set(), 1))!.right).toBe(390);
  });

  it('takes the items of the chosen layer that have geometry points, less the old lines themselves', () => {
    const items = [element(p(10, 10), p(10, 50), 6), element(p(20, 10), p(20, 50), 6, 2), {layerNum: 1, geometry: {points: []}}, {layerNum: 1}, element(p(30, 10), p(30, 50), 6)];
    expect(lassoKeepOut(items, new Set([0]), 1)).toEqual([{left: 27, top: 7, right: 33, bottom: 53}]);
  });
});

describe('what the lasso may delete', () => {
  const tag = writeTag('cccccc', 'p1');
  const old: FoundOldLine[] = [
    {tag, a: p(100, 100), b: p(700, 100), widthPx: 6, num: 4, layerNum: 1},
    {tag, a: p(700, 100), b: p(700, 900), widthPx: 6, num: 5, layerNum: 1},
  ];
  const held = (over: Record<string, unknown> = {}) => [
    {userData: tag, layerNum: 1, numInPage: 4, geometry: {points: [p(100, 100), p(700, 100)], penColor: 0}, ...over},
    {userData: tag, layerNum: 1, numInPage: 5, geometry: {points: [p(700, 900), p(700, 100)], penColor: 0}},
  ];

  it('deletes only exactly the old lines, found by tag and ends, on the layer, with their numbers', () => {
    expect(lassoVerdict(held(), old, 1)).toBe('works');
    expect(lassoVerdict(held({numInPage: undefined}), old, 1)).toBe('works');
  });

  it('says strokes when the lasso holds more, and refuses anything else that differs', () => {
    expect(lassoVerdict([...held(), {userData: '', layerNum: 1}], old, 1)).toBe('strokes');
    expect(lassoVerdict(held().slice(0, 1), old, 1)).toBe('refused');
    expect(lassoVerdict(held({userData: undefined}), old, 1)).toBe('refused');
    expect(lassoVerdict(held({layerNum: 0}), old, 1)).toBe('refused');
    expect(lassoVerdict(held({numInPage: 9}), old, 1)).toBe('refused');
    expect(lassoVerdict(held({geometry: {points: [p(100, 140), p(700, 140)], penColor: 0}}), old, 1)).toBe('refused');
  });
});

describe('how far a sticker lies from its place, on a Supernote (TASK-0182)', () => {
  // The planned border lines of one Draw on a page of 1920 x 2560, and what the selection answered for them when the
  // sticker lay in the top left corner, its pixel (596, 1284) at (0, 0). The reads are worked out as the device made them.
  it.each([
    [1920, 2560, {x: 596, y: 1284}],
    [1404, 1872, {x: 436, y: 939}],
  ])('takes the whole number of pixels the sticker was moved by, on a page of %i x %i', (width, height, moved) => {
    const read = (at: Point) => ({
      x: width - 1 - Math.round(((width - 1 - at.x) * width) / (width - 1)) - moved.x,
      y: Math.round((at.y * height) / (height - 1)) - moved.y,
    });
    const s = width / 1920;
    const planned = [
      [604, 1298, 1831, 1298],
      [604, 1867, 1831, 1867],
      [604, 1905, 1831, 1905],
      [604, 2471, 1831, 2471],
      [604, 1298, 604, 1867],
      [1831, 1905, 1831, 2471],
    ].map((n, i) => {
      const [ax, ay, bx, by] = n.map(v => Math.round(v * s));
      return {tag: 'cp1|abc123|b' + i, a: {x: ax, y: ay}, b: {x: bx, y: by}};
    });
    const held = planned.map(l => ({userData: l.tag, geometry: {points: [read(l.a), read(l.b)]}}));
    const shift = placementShift(planned, held, {width, height})!;
    expect(shift.x).toBe(-moved.x);
    expect(shift.y).toBe(-moved.y);
  });
});

describe('where the sticker\'s box goes', () => {
  const planned = [
    {tag: 'cp1|aaaaaa|w1', a: p(386, 100), b: p(414, 100)},
    {tag: 'cp1|aaaaaa|b1', a: p(376, 97), b: p(376, 903)},
  ];
  const at = (dx: number, dy: number, swap = false) =>
    planned.map(l => ({userData: l.tag, geometry: {points: swap ? [p(l.b.x + dx, l.b.y + dy), p(l.a.x + dx, l.a.y + dy)] : [p(l.a.x + dx, l.a.y + dy), p(l.b.x + dx, l.b.y + dy)]}}));

  it('reads one shift from the lines the selection holds, in either order of their ends', () => {
    expect(placementShift(planned, at(100, 50))).toEqual({x: 100, y: 50});
    expect(placementShift(planned, at(-30, 7, true))).toEqual({x: -30, y: 7});
  });

  // As a Draw on a full page reads them back: every point is rounded to whole pixels twice, so lines of one sticker differ by
  // a pixel or two. On the Supernote one such difference threw the whole answer away, and the lines lay 30 to 40 px off (TASK-0150).
  const sheet = [
    {tag: 'g1', a: p(0, 24), b: p(1920, 24)},
    {tag: 'g2', a: p(24, 0), b: p(24, 2560)},
    {tag: 'w1', a: p(640, 1200), b: p(647, 1200)},
    {tag: 'b1', a: p(120, 120), b: p(1800, 120)},
    {tag: 'b2', a: p(1800, 120), b: p(1800, 900)},
    {tag: 'b3', a: p(1800, 900), b: p(120, 900)},
  ];
  /** The sheet read 72 px right and down, each end off by the given rounding. */
  const readOff = (off: number[][]) =>
    sheet.map((l, i) => ({userData: l.tag, geometry: {points: [p(l.a.x + 72 + off[i][0], l.a.y + 72 + off[i][1]), p(l.b.x + 72 + off[i][2], l.b.y + 72 + off[i][3])]}}));
  const ROUNDED = [
    [0, 0, 1, 0],
    [1, 1, -1, 0],
    [0, 1, 2, 1],
    [-1, 0, 0, -1],
    [0, 0, 0, 0],
    [30, 40, 30, 40],
  ];
  const near = (shift: {x: number; y: number} | null) => {
    expect(Math.abs(shift!.x - 72)).toBeLessThanOrEqual(1);
    expect(Math.abs(shift!.y - 72)).toBeLessThanOrEqual(1);
  };

  it('takes rounding differences of 2 px, a mark of 7 px and one line far off, and leaves only that line out', () => {
    const found = placement(sheet, readOff(ROUNDED));
    near(found.shift);
    near(placementShift(sheet, readOff(ROUNDED)));
    expect(found.kept).toBe(5);
    expect(found.left.map(l => l.tag)).toEqual(['b3']);
    expect(placementLine(found)).toContain('1 of 6 left out');
    expect(placementLine(found)).toContain('b3');
  });

  it('takes it too when lines are missing, as long as half of them agree', () => {
    near(placementShift(sheet, readOff(ROUNDED).slice(0, 3)));
    expect(placementShift(sheet, readOff(ROUNDED).slice(0, 2))).toBeNull();
    expect(placementShift(planned, at(100, 50).slice(1))).toEqual({x: 100, y: 50});
  });

  it('gives no shift when fewer than half of the lines agree', () => {
    expect(placementShift(planned, [])).toBeNull();
    const scaled = at(0, 0).map(el => ({...el, geometry: {points: el.geometry.points.map(q => p(q.x * 2, q.y * 2))}}));
    expect(placementShift(planned, scaled)).toBeNull();
    expect(placementShift([], [])).toBeNull();
  });

  it('moves the box and keeps its width and height, both ways', () => {
    const box = {left: 492, top: 391, right: 540, bottom: 1209};
    const back = boxMovedBack(box, {x: 120, y: -10.4});
    expect(back).toEqual({left: 372, top: 401, right: 420, bottom: 1219});
    const mid = boxFor(boundsOf(planned.flatMap(l => [l.a, l.b])), box);
    expect([mid.right - mid.left, mid.bottom - mid.top]).toEqual([48, 818]);
    expect((mid.left + mid.right) / 2).toBe(395);
    expect(sameBox(box, {...box, left: box.left + 1})).toBe(true);
    expect(sameBox(box, {...box, left: box.left + 2})).toBe(false);
  });
});

describe('what the page and the log say about undo', () => {
  const report = (over: Partial<DrawPlanReport>): DrawPlanReport => ({
    outcome: 'drawn',
    blackLines: 2,
    whiteMarks: 2,
    inserted: 4,
    clears: 0,
    removed: 0,
    oldLines: 0,
    oldRemoved: 0,
    oldKept: null,
    recounts: [],
    layerName: 'Panels',
    layerId: 1,
    layerCreated: false,
    reloaded: false,
    totalMs: 1234,
    undo: 'works',
    refusedStep: null,
    lassoHeld: null,
    leftOnLayer: false,
    ...over,
  });


  it('says in a plain sentence that undo cannot take the drawing away, and why', () => {
    expect(afterDrawPlanMessage(report({undo: 'refused', reloaded: true}))).toBe(
      "Drew 2 lines and 2 white marks on Panels. The Supernote's undo can't take this drawing away, because the Supernote refused a step of the way that keeps undo. Close this screen to see the page.",
    );
    expect(afterDrawPlanMessage(report({undo: 'works'}))).toBe('Drew 2 lines and 2 white marks on Panels. Close this screen to see the page.');
    expect(afterDrawPlanMessage(report({undo: 'lost'}))).toBe(UNDO_LOST_MESSAGE);
    expect(noUndoLine('clears')).toBe("The Supernote's undo can't take this Draw back, because it removed drawing to clear.");
    expect(noUndoLine('layers')).toBe("The Supernote's undo can't take this drawing away, because the old border lines are on another layer than the new ones.");
    expect(noUndoLine('strokes')).toBe("The Supernote's undo can't take this drawing away, because other lines or drawing lie among the old border lines.");
    expect(noUndoLine('works')).toBeNull();
    expect(afterDrawPlanMessage(report({outcome: 'not-drawn', undo: 'refused', inserted: 0, oldLines: 4, oldRemoved: 4}))).toBe(
      "The Supernote did not take the new lines, but 4 old border lines were already taken away. Close this screen and tap the Supernote's undo to bring them back.",
    );
    expect(noUndoLine(null)).toBeNull();
  });

  it('logs one line with the route and why', () => {
    expect(drawRouteLine(report({}))).toBe(
      'CPTIME draw: route sticker, undo works, because no clear was planned and every sticker step worked; outcome drawn, 4 inserted, 0 of 0 old lines taken away, left on the chosen layer no, 1234 ms',
    );
    expect(drawRouteLine(report({undo: 'lost', refusedStep: 'no selection box came for the sticker', inserted: 0}))).toBe(
      'CPTIME draw: route sticker, undo lost, because no selection box came for the sticker; outcome drawn, 0 inserted, 0 of 0 old lines taken away, left on the chosen layer no, 1234 ms',
    );
    expect(drawRouteLine(report({undo: 'layers', oldLines: 4, oldRemoved: 4, reloaded: true}))).toContain(
      'route file, undo layers, because the old lines are not on the chosen layer, and the lasso takes only the open layer;',
    );
    expect(drawRouteLine(report({outcome: 'moved', undo: null, inserted: 0}))).toBe(
      'CPTIME draw: route none, undo none, because nothing changed on the page; outcome moved, 0 inserted, 0 of 0 old lines taken away, left on the chosen layer no, 1234 ms',
    );
  });
});
