/**
 * The fault found on 0.0.42 (TASK-0126) on `testing/borderedPage.ts`: a Draw with nothing planned laid lines over borders
 * that already had one, and a Merge of four panels left short pieces of border in the gaps.
 */
import {plannedLines, removedPageLines} from '../src/edits';
import {sameGaps} from '../src/layouts';
import type {Point} from '../src/geometry';
import {coverWork} from '../src/drawWhite';
import {addRequest, borderSides, emptyPlan, planChanges, type RequestDraft} from '../src/requests';
import {ownersPage, USER_UPRIGHTS} from '../testing/borderedPage';
import {coversOf, showingInk, PANEL_LAYER} from '../testing/coverPage';

const covers = (options: Parameters<typeof ownersPage>[0]) => {
  const {page, items} = ownersPage(options);
  return coversOf(page, items);
};

describe('a page whose panel layer already has a line on every border', () => {
  it('gets no line more, with the template 1 to 2 px beside it and a line of the user 4 px beside it', () => {
    // Only the user's own borders with no line of this plugin near them still get one.
    const lines = covers({});
    expect(lines.map(l => l.a.x).sort((a, b) => a - b)).toEqual([595, 631, 778, 808]);
    for (const l of lines) {
      expect(l.a.x).toBe(l.b.x);
      expect(l.widthPx).toBe(10);
      expect(l.penColor).toBe(0);
    }
  });

  it('gets no line at all without the lines of the user', () => {
    expect(covers({users: false})).toEqual([]);
  });
});

describe('the colour of a covering line', () => {
  const {page, items} = ownersPage({own: false});
  const sides = borderSides(emptyPlan(page));
  const lines = (userBorders: {a: Point; b: Point; widthPx: number}[], extra = items) =>
    coverWork({panels: [], userBorders, lay: true, sides, ink: page.ink}, extra.map(e => e.el as never), null, [], new Set());
  /** A grey line along the left border of the template, on this layer. */
  const grey = (layerNum: number, penWidth: number) => ({el: {layerNum, userData: '', geometry: {points: [{x: 137, y: 135}, {x: 137, y: 2424}], penColor: 157, penWidth}} as never});
  const left = (found: ReturnType<typeof lines>) => found.filter(l => l.a.x === l.b.x && Math.abs(l.a.x - 135) <= 4);

  it('is never that of a thin line, nor of a line on a layer that is not ticked', () => {
    for (const [layerNum, penWidth] of [[0, 192], [2, 960]]) {
      const found = left(lines(page.lines!.userLines!, [...items, grey(layerNum, penWidth) as never]));
      expect(found.length).toBeGreaterThan(0);
      expect(found.every(l => l.penColor === 0)).toBe(true);
    }
  });

  it('is that of a ticked line of the user that is a border', () => {
    const greyed = items.map(e => ((e.el as {layerNum: number}).layerNum === 0 ? {...e, el: {...(e.el as object), geometry: {points: e.points, penColor: 157, penWidth: 1000}} as never} : e));
    const at = lines(page.lines!.userLines!, greyed).filter(l => l.a.x === l.b.x && USER_UPRIGHTS.some(([x]) => Math.abs(x - l.a.x) <= 2));
    expect(at.length).toBeGreaterThan(0);
    expect(at.every(l => l.penColor === 157)).toBe(true);
  });
});

const OPT = {gaps: sameGaps(48), units: 960, penColor: 0};
const merge = (page: ReturnType<typeof ownersPage>['page'], panels: Point[]) => {
  const done = addRequest(emptyPlan(page), {kind: 'merge', options: OPT, panels} as RequestDraft);
  if (!done.plan) {
    throw new Error(done.message);
  }
  return planChanges(done.plan);
};

describe('a Merge of four panels, three side by side over one', () => {
  const four: Point[] = [{x: 1217, y: 1621}, {x: 494, y: 1606}, {x: 938, y: 2120}, {x: 669, y: 1591}];
  /** A black line that stays inside the merged panel: between its top and bottom borders, off its outer sides. */
  const inside = (l: {a: Point; b: Point}) => {
    const [x, y] = [(l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2];
    return x > 160 && x < 1760 && y > 1320 && y < 2400;
  };

  it('leaves no short pieces of border', () => {
    const {page} = ownersPage();
    const changes = merge(page, four);
    const black = plannedLines(changes).filter(l => !l.white);
    expect(black.filter(inside)).toEqual([]);
    const gone = new Set(removedPageLines(changes).map(l => l.ref));
    const staying = ownersPage().items.filter(e => !gone.has(e.ref) && !e.white && (e.el as {layerNum: number}).layerNum === PANEL_LAYER);
    expect(staying.filter(e => inside({a: e.points![0], b: e.points![1]}))).toEqual([]);
  });

  it('on the template alone covers the borders between them also where the two panels meet the one below', () => {
    // Row 3 is cut in two by the lines of the user at x 595 and 631; row 4 is one panel.
    const {page} = ownersPage({own: false});
    const changes = merge(page, [four[1], four[0], four[2]]);
    const lines = plannedLines(changes);
    expect(lines.filter(l => !l.white).filter(inside)).toEqual([]);
    const ink = (x: number, y: number) => page.ink!.ink(x, y);
    // Between the two upright lines of the user, the bottom border of row 3 and the top border of row 4 are gone too.
    expect(showingInk(ink, lines, {left: 590, top: 1833, right: 640, bottom: 1884})).toEqual([]);
  });
});
