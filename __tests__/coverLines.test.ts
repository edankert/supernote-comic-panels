/**
 * TASK-0126: with "Layer on top" every side of every panel is a line of this plugin on the panel layer. The page is the
 * template of six panels of `testing/templatePage.ts`; the lines are drawn pixel by pixel (`coversPixel`).
 */
import {planChanges, addRequest, borderSides, emptyPlan, whitePanels, type Plan, type RequestDraft} from '../src/requests';
import {panelAtPoint, plannedLines, removedPageLines, type PlannedLine} from '../src/edits';
import {coverLines} from '../src/coverLines';
import {sameGaps} from '../src/layouts';
import type {Point} from '../src/geometry';
import {coversOf, planOf, readBack, readElement, showingInk, templateKindPage} from '../testing/coverPage';
import {MARGIN, SIZE, templatePanels} from '../testing/templatePage';

const page = templateKindPage('panels');
const covers = coversOf(page);
const drawn = readBack(page, covers);
const panels = templatePanels();
const mid = (i: number): Point => ({x: (panels[i].left + panels[i].right) / 2, y: (panels[i].top + panels[i].bottom) / 2});
const ink = (x: number, y: number) => page.ink!.ink(x, y);

describe('the lines over every border', () => {
  it('cover every side of the six panels, with the template\'s width and black', () => {
    expect(covers).toHaveLength(24);
    for (const l of covers) {
      expect(l.widthPx).toBe(8);
      expect(l.penColor).toBe(0);
    }
    for (const r of panels) {
      // Every ink pixel of the panel's four borders, the rounded corners left out.
      const w = {left: r.left + 6, top: r.top - 4, right: r.right - 7, bottom: r.top + 3};
      expect(showingInk(ink, covers, w)).toEqual([]);
      expect(showingInk(ink, covers, {...w, top: r.bottom - 4, bottom: r.bottom + 3})).toEqual([]);
      expect(showingInk(ink, covers, {left: r.left - 4, top: r.top + 6, right: r.left + 3, bottom: r.bottom - 7})).toEqual([]);
      expect(showingInk(ink, covers, {left: r.right - 4, top: r.top + 6, right: r.right + 3, bottom: r.bottom - 7})).toEqual([]);
    }
  });

  it('leave nothing to add the second time, and the same panels with the same corners', () => {
    expect(coversOf(drawn, drawn.items)).toEqual([]);
    const own = covers.map((l, i) => ({a: l.a, b: l.b, units: l.units, ref: i}));
    expect(own).toHaveLength(24);
    for (let i = 0; i < 6; i++) {
      const before = panelAtPoint(page.walls, SIZE, MARGIN, mid(i));
      const after = panelAtPoint(drawn.walls, SIZE, MARGIN, mid(i));
      // The walls grow a plugin line to whole 4 px cells, so the panel inside it may be one cell smaller.
      const b = 'kind' in before ? null : before.bounds;
      const a = 'kind' in after ? null : after.bounds;
      for (const k of ['left', 'top', 'right', 'bottom'] as const) {
        expect(Math.abs(a![k] - b![k])).toBeLessThanOrEqual(4);
      }
    }
  });
});

type Draft = RequestDraft extends infer D ? (D extends unknown ? Omit<D, 'panels'> : never) : never;

/** The plan after one request on the page as read back with the covers on the panel layer. */
function planned(draft: Draft, points: Point[]): {plan: Plan; lines: PlannedLine[]; gone: Set<number>} {
  const done = addRequest(planOf(drawn), {...draft, panels: points} as RequestDraft);
  if (!done.plan) {
    throw new Error(done.message);
  }
  const changes = planChanges(done.plan);
  return {plan: done.plan, lines: plannedLines(changes), gone: new Set(removedPageLines(changes).map(l => l.ref))};
}

const OPT = {gaps: sameGaps(48), units: 768, penColor: 0};
/** The template ink the plan leaves showing in a window: covered neither by a white mark nor by a black line that stays. */
function showing(r: ReturnType<typeof planned>, win: {left: number; top: number; right: number; bottom: number}): string[] {
  const staying = drawn.items.filter(e => !r.gone.has(e.ref)).map(e => ({a: e.points![0], b: e.points![1], widthPx: e.widthPx!, white: false}));
  return showingInk(ink, [...staying, ...r.lines], win);
}
const whites = (r: ReturnType<typeof planned>) => r.lines.filter(l => l.white).length;

describe('a change after the lines were laid over every border', () => {
  const [p0, p1] = [panels[0], panels[1]];

  it('a Merge takes the lines away and covers the old borders between the panels', () => {
    const r = planned({kind: 'merge', options: OPT}, [mid(0), mid(1)]);
    expect(whites(r)).toBeGreaterThan(0);
    expect(showing(r, {left: p0.right - 8, top: p0.top + 10, right: p1.left + 7, bottom: p0.bottom - 10})).toEqual([]);
  });

  it('a moved border covers the old one', () => {
    const r = planned({kind: 'move', side: 'bottom', distance: -40}, [mid(0)]);
    expect(whites(r)).toBeGreaterThan(0);
    expect(showing(r, {left: p0.left + 10, top: p0.bottom - 4, right: p0.right - 10, bottom: p0.bottom + 3})).toEqual([]);
  });

  it('Border off covers the four old borders', () => {
    const r = planned({kind: 'remove'} as never, [mid(0)]);
    expect(whites(r)).toBeGreaterThan(0);
    expect(showing(r, {left: p0.left + 10, top: p0.top - 4, right: p0.right - 10, bottom: p0.top + 3})).toEqual([]);
    expect(showing(r, {left: p0.left - 4, top: p0.top + 10, right: p0.left + 3, bottom: p0.bottom - 10})).toEqual([]);
    expect(showing(r, {left: p0.right - 4, top: p0.top + 10, right: p0.right + 3, bottom: p0.bottom - 10})).toEqual([]);
    expect(showing(r, {left: p0.left + 10, top: p0.bottom - 4, right: p0.right - 10, bottom: p0.bottom + 3})).toEqual([]);
  });

  it('a thinner Border width covers the old border outside the new line', () => {
    const r = planned({kind: 'style', style: {units: 384, penColor: 0}} as never, [mid(0)]);
    expect(whites(r)).toBeGreaterThan(0);
    expect(showing(r, {left: p0.left + 10, top: p0.bottom - 4, right: p0.right - 10, bottom: p0.bottom + 3})).toEqual([]);
  });
});

describe('a line across two panels after the lines were laid over every border', () => {
  it('leaves no old border in the new gap', () => {
    const y = (panels[0].top + panels[0].bottom) / 2;
    const r = planned({kind: 'line', line: {direction: 'stacked', a: {x: panels[0].left - 20, y}, b: {x: panels[1].right + 20, y}}, options: OPT}, [mid(0), mid(1)]);
    // The outer upright borders are interrupted by the gap: nothing of the old ones shows in it.
    expect(whites(r)).toBeGreaterThan(0);
    expect(showing(r, {left: panels[0].left - 4, top: y - 16, right: panels[0].left + 3, bottom: y + 16})).toEqual([]);
    expect(showing(r, {left: panels[1].right - 4, top: y - 16, right: panels[1].right + 3, bottom: y + 16})).toEqual([]);
  });
});

describe('Start again after the lines were laid over every border', () => {
  it('takes the lines away and lays no white, so the template shows as it is', () => {
    const r = planned({kind: 'start', lines: drawn.lines ?? null}, []);
    expect(whites(r)).toBe(0);
  });
});

describe('the lines over a slanted template', () => {
  const slanted = templateKindPage('slanted');
  const lines = coversOf(slanted);
  const after = readBack(slanted, lines);

  it('lie on every side, the slanted ones too, and nothing is left to add the second time', () => {
    expect(lines.length).toBeGreaterThan(12);
    expect(lines.some(l => l.a.x !== l.b.x && l.a.y !== l.b.y)).toBe(true);
    expect(coversOf(after, after.items)).toEqual([]);
  });

  it('are read again as one border for each side, with the same corners', () => {
    const was = borderSides(emptyPlan(slanted));
    const now = borderSides(emptyPlan(after));
    expect(now).toHaveLength(was.length);
    const far = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);
    for (const s of was) {
      const off = Math.min(...now.map(t => Math.max(far(s.a, t.a), far(s.b, t.b))));
      expect(off).toBeLessThanOrEqual(3);
    }
  });
});

describe('a line of the user that is a border (TASK-0125)', () => {
  const x = mid(0).x;
  const theirs = readElement({x, y: panels[0].top}, {x, y: panels[0].bottom}, 576, {layer: 0, ref: 500, penColor: 157});
  const withUser = readBack(page, [], [theirs]);
  const lines = coversOf(withUser, withUser.items);
  const along = lines.filter(l => l.a.x === l.b.x && Math.abs(l.a.x - x) <= 2);

  it('gets one covering line of its width and colour', () => {
    expect(along).toHaveLength(1);
    expect(along[0].widthPx).toBeGreaterThanOrEqual(theirs.widthPx!);
    expect(along[0].penColor).toBe(157);
  });
});

describe('a page with some borders on the panel layer and the rest in the template (0.0.39)', () => {
  const half = coversOf(page).slice(0, 9);
  const some = readBack(page, half);

  it('gets lines only for the rest', () => {
    const rest = coversOf(some, some.items);
    expect(rest.length).toBe(24 - 9);
  });
});

describe('a new gap through a template panel (TASK-0146)', () => {
  const p = panels[0];
  const x = mid(0).x;
  /** The covers of a Draw of one upright or slanted cut through the first panel. */
  const cut = (slant: number, gap: number) => {
    const done = addRequest(planOf(page), {kind: 'line', line: {direction: 'sideBySide', a: {x: x - slant, y: p.top - 20}, b: {x: x + slant, y: p.bottom + 20}}, options: {...OPT, gaps: sameGaps(gap)}, panels: [mid(0)]} as RequestDraft);
    if (!done.plan) {
      throw new Error(done.message);
    }
    const own = plannedLines(planChanges(done.plan)).filter(l => !l.white);
    return coverLines(borderSides(done.plan), own, [], page.ink, whitePanels(done.plan));
  };
  /** Where the middle of the cut crosses the height `y`. */
  const cutAt = (slant: number, y: number) => x - slant + (2 * slant * (y - p.top + 20)) / (p.bottom - p.top + 40);
  /** The level covers that lie on the border at height `y` and run over `at`. */
  const over = (lines: {a: Point; b: Point}[], y: number, at: number) => lines.filter(l => l.a.y === l.b.y && Math.abs(l.a.y - y) <= 5 && Math.min(l.a.x, l.b.x) < at && Math.max(l.a.x, l.b.x) > at);

  it.each([['an upright', 0], ['a slanted', 100]])('%s cut: no border runs over the gap, at the top or at the bottom', (_name, slant) => {
    const lines = cut(slant, 48);
    for (const y of [p.top, p.bottom - 1]) {
      expect(over(lines, y, cutAt(slant, y))).toEqual([]);
    }
  });

  it('a cut with no gap still gets one line along the top and one along the bottom', () => {
    const lines = cut(0, 0);
    for (const y of [p.top, p.bottom - 1]) {
      expect(over(lines, y, x)).toHaveLength(1);
    }
  });
});
