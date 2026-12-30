/**
 * A panel with one to three sides off, as version 0.0.37 could make it (TASK-0109): it is found again from the page alone, and
 * Border off gives it its borders back (TASK-0119). No button takes one side off any more; the requests that did are still
 * worked out, and are made here as they were. Each plan is made both ways.
 */
import type {Point, Rect} from '../src/geometry';
import type {ReadElement} from '../src/panels';
import type {SelectedPanel, Side} from '../src/edits';
import {writeTag} from '../src/plan';
import {addRequest, changeSetting, emptyPlan, panelsAt, planChanges, selectionOf, borderOffDraft, borderOffShown, toggleAt, type RequestDraft, type Plan, type PlanOn} from '../src/requests';
import {pageOn} from '../testing/bothWays';
import {OPTIONS, middleOf, planPageOf} from '../testing/tapPage';
import {OPTIONS as TEMPLATE_OPTIONS, templatePage, templatePanels} from '../testing/templatePage';

const GAP = 48;
const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
const WAYS: PlanOn[] = ['cells', 'outlines'];

function ownLine(ref: number, a: Point, b: Point, widthPx = 6): ReadElement {
  return {
    ref,
    el: {layerNum: 2, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 576}},
    points: [a, b],
    white: false,
    order: ref,
    straight: true,
    widthPx,
  } as ReadElement;
}

/** A straight line the user drew on a layer, with no tag of this plugin. */
function userLine(ref: number, a: Point, b: Point): ReadElement {
  return {ref, el: {type: 700, layerNum: 2, numInPage: ref, userData: '', geometry: {points: [a, b], penColor: 0, penWidth: 800}}, points: [a, b], white: false, order: ref, straight: true, widthPx: 8} as ReadElement;
}

const corners = (r: Rect): Point[] => [
  {x: r.left, y: r.top},
  {x: r.right, y: r.top},
  {x: r.right, y: r.bottom},
  {x: r.left, y: r.bottom},
];

const sideLine = (r: Rect, side: Side): [Point, Point] => {
  const c = corners(r);
  const i = SIDES.indexOf(side);
  return [c[i], c[(i + 1) % 4]];
};

/** Panels filling the area inside the margins, `across` by `down`, `gap` apart, in reading order. */
function grid(across: number, down: number, gap = GAP): Rect[] {
  const w = (1680 - gap * (across - 1)) / across;
  const h = (2320 - gap * (down - 1)) / down;
  return Array.from({length: across * down}, (_x, i) => {
    const left = 120 + (i % across) * (w + gap);
    const top = Math.round(120 + Math.floor(i / across) * (h + gap));
    return {left, top, right: left + w, bottom: Math.round(top + h)};
  });
}

function pageOfLines(lines: [Point, Point][], draw = ownLine): ReadElement[] {
  return lines.map(([a, b], i) => draw(i, a, b));
}
const rectLines = (rects: Rect[], without: {i: number; sides: Side[]}[] = []): [Point, Point][] =>
  rects.flatMap((r, i) => SIDES.filter(s => !without.some(w => w.i === i && w.sides.includes(s))).map(s => sideLine(r, s)));

const planOn = (elements: ReadElement[], way: PlanOn): Plan => emptyPlan(pageOn(planPageOf(elements), way));

function select(plan: Plan, ...at: Point[]): Point[] {
  return at.reduce((points, p) => {
    const r = toggleAt(plan, points, p);
    if (r.outcome !== 'added') {
      throw new Error('no panel at ' + p.x + ',' + p.y + ': ' + r.outcome);
    }
    return r.points;
  }, [] as Point[]);
}

/** What the sides of the selected panels are: 'black' when all have the side, 'white' when one lacks it, 'grey' for no panel with four sides. */
function sidesOf(panels: SelectedPanel[]) {
  const has = panels.map(p => p.has ?? (p.spot ? {top: false, right: false, bottom: false, left: false} : {top: true, right: true, bottom: true, left: true}));
  const points = (side: Side, want: boolean) => panels.filter((_p, i) => has[i][side] === want).map(p => p.point);
  return {has, having: (side: Side) => points(side, true), lacking: (side: Side) => points(side, false)};
}

const shownAt = (plan: Plan, points: Point[]) => selectionOf(plan, points).panels;

/** The request a side's button made (TASK-0109): the side off where all panels have it, else on where it lacks. */
function sideDraft(panels: SelectedPanel[], side: Side, options = OPTIONS): RequestDraft {
  const {having, lacking} = sidesOf(panels);
  return lacking(side).length === 0 ? {kind: 'remove', side, panels: having(side)} : {kind: 'add', side, options, panels: lacking(side)};
}

function tap(plan: Plan, points: Point[], button: Side | 'off', options = OPTIONS): Plan {
  const panels = shownAt(plan, points);
  const draft = button !== 'off' ? sideDraft(panels, button, options) : borderOffDraft(panels, options) ?? {kind: 'remove' as const, panels: points};
  const done = addRequest(plan, draft);
  if (!done.plan) {
    throw new Error('refused: ' + done.message);
  }
  return done.plan;
}

const colours = (plan: Plan, points: Point[]) => {
  const {lacking} = sidesOf(shownAt(plan, points));
  return SIDES.map(s => (lacking(s).length === 0 ? 'black' : 'white'));
};
const allBlackBut = (...off: Side[]) => SIDES.map(s => (off.includes(s) ? 'white' : 'black'));

/** The whole rectangle, give or take a border's width. */
function expectBounds(plan: Plan, points: Point[], r: Rect) {
  const [panel] = panelsAt(plan, points);
  for (const side of SIDES) {
    expect([side, Math.abs(panel.bounds[side] - r[side]) <= 8 ? 'near' : panel.bounds[side]]).toEqual([side, 'near']);
  }
}

type Change = {lines: {a: Point; b: Point; white: boolean}[]; removes?: {a: Point; b: Point}[]};
const lastChange = (plan: Plan) => planChanges(plan).slice(-1)[0] as unknown as Change;

describe.each(WAYS)('panels with sides off, planned on %s (TASK-0109)', way => {
  const rects = grid(3, 3);
  const r = rects[4];
  const at = middleOf(r);

  it('a whole panel has all four sides and Border off white', () => {
    const plan = planOn(pageOfLines(rectLines(rects)), way);
    const points = select(plan, at);
    expect(colours(plan, points)).toEqual(allBlackBut());
    expect(borderOffShown(shownAt(plan, points))).toBe('white');
  });

  it.each(SIDES)('%s off takes that one line of this plugin away, and on puts it back', side => {
    const plan = planOn(pageOfLines(rectLines(rects)), way);
    const points = select(plan, at);
    const off = tap(plan, points, side);
    expect(off.steps).toHaveLength(1);
    expect(lastChange(off).lines.filter(l => l.white)).toEqual([]);
    expect(lastChange(off).removes).toHaveLength(1);
    expect(colours(off, points)).toEqual(allBlackBut(side));
    expectBounds(off, points, r);
    const on = tap(off, points, side);
    expect(on.steps).toHaveLength(2);
    expect(colours(on, points)).toEqual(allBlackBut());
    expectBounds(on, points, r);
  });

  it.each(SIDES)('with %s off the panel is found from the page alone, with the sides that are there', side => {
    const plan = planOn(pageOfLines(rectLines(rects, [{i: 4, sides: [side]}])), way);
    const points = select(plan, at);
    expect(colours(plan, points)).toEqual(allBlackBut(side));
    expectBounds(plan, points, r);
  });

  it.each<[Side, Side]>([
    ['top', 'bottom'],
    ['top', 'right'],
    ['bottom', 'left'],
    ['left', 'right'],
  ])('with %s and %s off the place is still the panel', (a, b) => {
    const plan = planOn(pageOfLines(rectLines(rects, [{i: 4, sides: [a, b]}])), way);
    const points = select(plan, at);
    expect(colours(plan, points)).toEqual(allBlackBut(a, b));
    expectBounds(plan, points, r);
  });

  it.each(SIDES)('with only %s left the panel is found', side => {
    const plan = planOn(pageOfLines(rectLines(rects, [{i: 4, sides: SIDES.filter(s => s !== side)}])), way);
    const points = select(plan, at);
    expect(colours(plan, points)).toEqual(allBlackBut(...SIDES.filter(s => s !== side)));
    expectBounds(plan, points, r);
  });

  it.each([0, 1, 3, 8])('panel %i at the edge of the page works with a side off', i => {
    for (const side of SIDES) {
      const plan = planOn(pageOfLines(rectLines(rects, [{i, sides: [side]}])), way);
      const points = select(plan, middleOf(rects[i]));
      expect(colours(plan, points)).toEqual(allBlackBut(side));
      expectBounds(plan, points, rects[i]);
    }
  });

  it('Border off on a panel with a side off is black, and a tap brings all four back', () => {
    const plan = planOn(pageOfLines(rectLines(rects, [{i: 4, sides: ['top']}])), way);
    const points = select(plan, at);
    expect(borderOffShown(shownAt(plan, points))).toBe('black');
    const on = tap(plan, points, 'off');
    expect(on.steps).toHaveLength(1);
    expect(colours(on, points)).toEqual(allBlackBut());
    expect(borderOffShown(shownAt(on, points))).toBe('white');
    expectBounds(on, points, r);
    // Off again: the empty places keep the shape, and black brings it back.
    const off = tap(on, points, 'off');
    expect(borderOffShown(shownAt(off, points))).toBe('black');
    expectBounds(tap(off, points, 'off'), points, r);
  });

  it('several panels: a side goes off all, and goes on those that lack it', () => {
    const plan = planOn(pageOfLines(rectLines(rects, [{i: 0, sides: ['top']}])), way);
    const points = select(plan, middleOf(rects[0]), middleOf(rects[4]));
    expect(colours(plan, points)[0]).toBe('white');
    const on = tap(plan, points, 'top');
    expect(lastChange(on).lines).toHaveLength(1);
    expect(on.steps).toHaveLength(1);
    const off = tap(on, points, 'top');
    expect(lastChange(off).removes).toHaveLength(2);
    expect(colours(off, points)).toEqual(allBlackBut('top'));
  });

  it('a side shared with no gap stays, and the band says so', () => {
    const touching = grid(2, 1, 0);
    const lines = [...rectLines([touching[0]]), ...rectLines([touching[1]], [{i: 0, sides: ['left']}])];
    const plan = planOn(pageOfLines(lines), way);
    const points = select(plan, middleOf(touching[0]));
    const done = addRequest(plan, sideDraft(shownAt(plan, points), 'right'));
    expect(done.message).toContain('next to it');
    const off = tap(plan, points, 'top');
    const after = addRequest(off, sideDraft(shownAt(off, points), 'right'));
    expect(after.message).toContain('next to it');
  });

  it('template borders get white marks on one side only, and the side comes back', () => {
    const panels = templatePanels();
    const plan = emptyPlan(pageOn(templatePage('panels'), way));
    const points = select(plan, middleOf(panels[2]));
    for (const side of SIDES) {
      const off = tap(plan, points, side, TEMPLATE_OPTIONS);
      const change = lastChange(off);
      expect(change.lines.filter(l => l.white).length).toBeGreaterThan(0);
      const level = side === 'top' || side === 'bottom';
      for (const l of change.lines.filter(x => x.white)) {
        expect(Math.abs((level ? l.a.y : l.a.x) - panels[2][side])).toBeLessThanOrEqual(8);
      }
      expect(colours(off, points)).toEqual(allBlackBut(side));
      expectBounds(off, points, panels[2]);
      const on = tap(off, points, side, TEMPLATE_OPTIONS);
      expect(colours(on, points)).toEqual(allBlackBut());
    }
  });

  it("the user's own straight lines get white marks, and the panel is found with a side off", () => {
    const three = pageOfLines(rectLines([r], [{i: 0, sides: ['right']}]), userLine);
    const whole = planOn(pageOfLines(rectLines([r]), userLine), way);
    const off = tap(whole, select(whole, at), 'right');
    expect(lastChange(off).lines.some(l => l.white)).toBe(true);
    const plan = planOn([...three, ...pageOfLines(rectLines([rects[0]]))], way);
    const points = select(plan, at);
    expect(colours(plan, points)).toEqual(allBlackBut('right'));
  });

  it('a new page: a lone panel with sides off is found, and put back', () => {
    const plan = planOn(pageOfLines(rectLines([r], [{i: 0, sides: ['bottom']}])), way);
    const points = select(plan, at);
    expect(colours(plan, points)).toEqual(allBlackBut('bottom'));
    expectBounds(plan, points, r);
    expect(colours(tap(plan, points, 'bottom'), points)).toEqual(allBlackBut());
  });

  it('a panel taken apart on a page of its own comes back side by side', () => {
    let plan = planOn(pageOfLines(rectLines([r])), way);
    const points = select(plan, at);
    for (const side of ['top', 'right'] as Side[]) {
      plan = tap(plan, points, side);
    }
    expect(colours(plan, points)).toEqual(allBlackBut('top', 'right'));
    plan = tap(plan, points, 'top');
    expect(colours(plan, points)).toEqual(allBlackBut('right'));
  });

  it('a side put back is the line that was taken off, corner to corner', () => {
    const plan = planOn(pageOfLines(rectLines(rects)), way);
    const points = select(plan, at);
    for (const side of SIDES) {
      const on = tap(tap(plan, points, side), points, side);
      const [line] = lastChange(on).lines;
      const [a, b] = sideLine(r, side);
      const ends = [line.a, line.b].sort((p, q) => p.x + p.y - q.x - q.y);
      const want = [a, b].sort((p, q) => p.x + p.y - q.x - q.y);
      ends.forEach((p, i) => {
        expect(Math.abs(p.x - want[i].x)).toBeLessThanOrEqual(2);
        expect(Math.abs(p.y - want[i].y)).toBeLessThanOrEqual(2);
      });
    }
  });

  it('a shape that is no rectangle leaves Border off white', () => {
    const l = [{x: 120, y: 120}, {x: 1000, y: 120}, {x: 1000, y: 800}, {x: 600, y: 800}, {x: 600, y: 1500}, {x: 120, y: 1500}];
    const plan = planOn(pageOfLines(l.map((p, i) => [p, l[(i + 1) % l.length]])), way);
    expect(borderOffShown(shownAt(plan, select(plan, {x: 300, y: 300})))).toBe('white');
  });

  it('a line, a Grid and a Border width pick work in a panel with a side off, and its old borders are planned once', () => {
    const plan = planOn(pageOfLines(rectLines(rects, [{i: 4, sides: ['top']}])), way);
    const points = select(plan, at);
    for (const draft of [
      {kind: 'line' as const, line: {a: {x: 0, y: at.y}, b: {x: 1920, y: at.y}, direction: 'stacked' as const}, options: OPTIONS, panels: points},
      {kind: 'grid' as const, across: 2, down: 1, options: OPTIONS, panels: points},
    ]) {
      const done = addRequest(plan, draft);
      expect(done.message).toBe('');
      expect(lastChange(done.plan!).removes).toHaveLength(3);
      expect(lastChange(done.plan!).lines).toHaveLength(8);
    }
  });

  it.each([{width: 1000}, {colour: 157}])('a pick of %o changes only the sides that are there, and brings none back', change => {
    for (const side of SIDES) {
      const plan = planOn(pageOfLines(rectLines(rects, [{i: 4, sides: [side]}])), way);
      const points = select(plan, at);
      const picked = changeSetting(plan, points, null, change, OPTIONS);
      expect(picked.message).toBe('');
      expect(picked.plan!.steps).toHaveLength(1);
      expect(lastChange(picked.plan!).removes).toHaveLength(3);
      expect(lastChange(picked.plan!).lines).toHaveLength(3);
      expect(colours(picked.plan!, picked.selection)).toEqual(allBlackBut(side));
      // The same pick again plans nothing more.
      const again = changeSetting(picked.plan!, picked.selection, null, change, OPTIONS);
      expect(again.plan?.steps.length).toBe(1);
    }
  });

  it('a pick after a side button keeps the side off, and on a place with no borders it gives all four back', () => {
    const plan = planOn(pageOfLines(rectLines(rects)), way);
    const points = select(plan, at);
    const off = tap(plan, points, 'top');
    const picked = changeSetting(off, points, null, {width: 1000}, OPTIONS).plan!;
    expect(colours(picked, points)).toEqual(allBlackBut('top'));
    expect(lastChange(picked).lines).toHaveLength(3);
    const none = tap(plan, points, 'off');
    const framed = changeSetting(none, points, null, {width: 1000}, OPTIONS).plan!;
    expect(colours(framed, points)).toEqual(allBlackBut());
  });

  it('a pick on a template panel with a side off brings that side back neither', () => {
    const at2 = middleOf(templatePanels()[2]);
    const plan = emptyPlan(pageOn(templatePage('panels'), way));
    const points = select(plan, at2);
    const off = tap(plan, points, 'top', TEMPLATE_OPTIONS);
    const picked = changeSetting(off, points, null, {colour: 157}, TEMPLATE_OPTIONS);
    expect(picked.message).toBe('');
    expect(lastChange(picked.plan!).lines.filter(l => !l.white)).toHaveLength(3);
    expect(colours(picked.plan!, picked.selection)).toEqual(allBlackBut('top'));
  });

  it.each(SIDES)('with a side off every panel, each is found where it was, not a gap further on (%s)', side => {
    const two = grid(2, 3);
    const plan = planOn(pageOfLines(rectLines(two)), way);
    const off = tap(plan, select(plan, ...two.map(middleOf)), side);
    for (const panel of two) {
      expectBounds(off, select(off, middleOf(panel)), panel);
    }
  });

  it('with several panels selected, each follows its own rule', () => {
    const [a, b, c] = [rects[0], rects[2], rects[6]];
    const plan = planOn(pageOfLines(rectLines(rects, [{i: 2, sides: ['left']}, {i: 6, sides: SIDES}])), way);
    const points = select(plan, middleOf(a), middleOf(b), middleOf(c));
    const picked = changeSetting(plan, points, null, {width: 1000}, OPTIONS);
    expect(picked.message).toBe('');
    expect(colours(picked.plan!, [middleOf(a)])).toEqual(allBlackBut());
    expect(colours(picked.plan!, [middleOf(b)])).toEqual(allBlackBut('left'));
    expect(colours(picked.plan!, [middleOf(c)])).toEqual(allBlackBut());
  });

  it('a pick with nothing selected keeps a side off', () => {
    const plan = planOn(pageOfLines(rectLines(rects)), way);
    const cut = addRequest(plan, {kind: 'grid', across: 2, down: 1, options: OPTIONS, panels: select(plan, at)}).plan!;
    const left = {x: r.left + 40, y: at.y};
    const points = select(cut, left);
    const off = tap(cut, points, 'top');
    const restyled = changeSetting(off, points, null, {colour: 157}, OPTIONS).plan!;
    for (const change of [{width: 1000}, {colour: 201}]) {
      const picked = changeSetting(restyled, [], null, change, OPTIONS);
      expect(picked.plan).not.toBeNull();
      expect(colours(picked.plan!, points)).toEqual(allBlackBut('top'));
    }
  });

  it('a slanted panel loses a straight side and gets it back, and a slanted side comes off', () => {
    const plan = emptyPlan(pageOn(templatePage('slanted'), way));
    const points = select(plan, {x: 300, y: 300});
    expect(colours(plan, points)).toEqual(allBlackBut());
    const off = addRequest(plan, sideDraft(shownAt(plan, points), 'bottom', TEMPLATE_OPTIONS));
    expect(off.plan).not.toBeNull();
    expect(lastChange(off.plan!).lines.every(l => l.white)).toBe(true);
  });

  it('with nothing selected Border off is grey', () => {
    expect(borderOffShown([])).toBe('grey');
  });
});

describe.each(WAYS)('one side button after another, planned on %s (TASK-0109)', way => {
  it('finds every panel where it is after sides were taken off, put back and taken off again', () => {
    const rects = grid(3, 2);
    let plan = planOn(pageOfLines(rectLines(rects)), way);
    const at = rects.map(middleOf);
    const points = select(plan, at[0]);
    const presses: [Point[], Side][] = [[points, 'top'], [points, 'top'], [points, 'left']];
    for (const [who, side] of presses) {
      plan = tap(plan, who, side);
      // Each press is looked at, as the page does, so the panels it left closed are known.
      expectBounds(plan, who, rects[0]);
    }
    expect(colours(plan, points)).toEqual(allBlackBut('left'));
    const next = select(plan, at[1]);
    plan = tap(plan, next, 'right');
    expectBounds(plan, next, rects[1]);
    expectBounds(plan, points, rects[0]);
    at.slice(2).forEach((p, i) => expectBounds(plan, select(plan, p), rects[i + 2]));
  });
});

