/** The plan on outlines: what each request does, and what follows when an earlier one changes (TASK-0199). */
import {changeHeld, heldAt, removeHeld} from '../src/outlineHeld';
import {addLine, addRequest, areaOfPage, emptyPlan, planNow, pressed, pressWay, redoPress, selectionAfter, undoPress, withPage, type OutlineAttempt, type OutlinePlan, type OutlineStore} from '../src/outlinePlan';
import {borderOffShown, changeSetting, pressBorderOff, settingsShown} from '../src/outlineSettings';
import {box, border, pageWith, panel, text} from '../testing/outlinePanels';

const options = {gaps: {sideBySide: 20, stacked: 20}, units: 768, penColor: 0};
const shown = (plan: OutlinePlan) => planNow(plan).panels.map(text);
const states = (plan: OutlinePlan, i: number) => planNow(plan).panels[i].sides.map(s => s.state).join(' ');
const upright = (plan: OutlinePlan, x: number, y: number, selected: string[] = []) => addLine(plan, selected, {at: {x, y}, direction: 'sideBySide', options, snap: false});

/** Two panels beside each other with a gap of 20 px, drawn by the template. */
const two = () => emptyPlan(pageWith([box('p0', 80, 80, 340, 400, border(8, 'template')), box('p1', 360, 80, 620, 400, border(8, 'template'))]));
const blank = () => {
  const plan = emptyPlan(pageWith([]));
  return emptyPlan(pageWith([areaOfPage(plan)]));
};
const done = (a: OutlineAttempt) => {
  expect(a.message).toBe('');
  return a.plan;
};

test('a line cuts every panel it crosses, or the selected ones only', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 620, 300), box('p1', 80, 320, 620, 600)]));
  expect(shown(upright(plan, 300, 200).plan)).toHaveLength(4);
  expect(shown(upright(plan, 300, 200, ['p1']).plan)).toEqual(['80,80 620,80 620,300 80,300', '80,320 290,320 290,600 80,600', '310,320 620,320 620,600 310,600']);
});

test('a refused line changes nothing and says why', () => {
  const plan = two();
  const narrow = upright(plan, 95, 200, ['p0']);
  expect(narrow.plan).toBe(plan);
  expect(narrow.message).toContain('narrower than');
});

test('an earlier line that is moved takes the later cut along', () => {
  let plan = done(upright(emptyPlan(pageWith([box('p0', 80, 80, 620, 600)])), 300, 200));
  plan = done(addLine(plan, [planNow(plan).panels[0].id], {at: {x: 200, y: 300}, direction: 'stacked', options, snap: false}));
  const held = heldAt(plan, {x: 300, y: 500});
  expect(held?.request).toBe(1);
  plan = done(changeHeld(plan, held!, {place: {a: {x: 340, y: 80}, b: {x: 340, y: 600}, direction: 'sideBySide'}}));
  expect(plan.steps).toHaveLength(2);
  expect(shown(plan)).toEqual(['80,80 330,80 330,290 80,290', '350,80 620,80 620,600 350,600', '80,310 330,310 330,600 80,600']);
});

test('an earlier line stays when a later cut would leave a panel too narrow', () => {
  let plan = done(upright(emptyPlan(pageWith([box('p0', 80, 80, 620, 600)])), 300, 200));
  plan = done(upright(plan, 200, 200, [planNow(plan).panels[0].id]));
  const moved = changeHeld(plan, heldAt(plan, {x: 300, y: 500})!, {place: {a: {x: 215, y: 80}, b: {x: 215, y: 600}, direction: 'sideBySide'}});
  expect(moved.plan).toBe(plan);
  expect(moved.message).toContain('Undo');
});

test('a second Grid press for the same panels changes the first, and the same Grid again takes it out', () => {
  const plan = two();
  const grid = pressWay(plan, ['p0'], {kind: 'grid', across: 2, down: 1}, options);
  const pieces = selectionAfter(plan, grid, ['p0']);
  expect(pieces).toHaveLength(2);
  const other = pressWay(grid.plan, pieces, {kind: 'grid', across: 1, down: 2}, options);
  expect(other.plan.steps).toHaveLength(1);
  expect(shown(other.plan)).toEqual(['80,80 340,80 340,230 80,230', '360,80 620,80 620,400 360,400', '80,250 340,250 340,400 80,400']);
  expect(shown(pressWay(other.plan, selectionAfter(grid.plan, other, pieces), {kind: 'grid', across: 1, down: 1}, options).plan)).toEqual(shown(plan));
});

test('a line of a Grid that is moved makes the later Grid beside it even again', () => {
  let plan = pressWay(blank(), ['area'], {kind: 'grid', across: 2, down: 1}, options).plan;
  const left = planNow(plan).panels[0].id;
  plan = pressWay(done(addRequest(plan, {kind: 'clear', layerIds: [1], across: 'keep', counts: [1]}, [left])), [left], {kind: 'grid', across: 2, down: 1}, options).plan;
  const wide = planNow(plan).panels.map(o => o.corners[1].x - o.corners[0].x);
  expect(Math.abs(wide[0] - wide[1])).toBeLessThanOrEqual(1);
  plan = done(changeHeld(plan, heldAt(plan, {x: 350, y: 500})!, {place: {a: {x: 450, y: 60}, b: {x: 450, y: 840}, direction: 'sideBySide'}}));
  const now = planNow(plan).panels.map(o => o.corners[1].x - o.corners[0].x);
  expect(Math.abs(now[0] - now[1])).toBeLessThanOrEqual(1);
  expect(now[0]).toBeGreaterThan(wide[0] + 40);
});

test('a border between two panels of the page moves with both, and its gap can change', () => {
  let plan = two();
  plan = done(changeHeld(plan, heldAt(plan, {x: 350, y: 200})!, {place: {a: {x: 400, y: 80}, b: {x: 400, y: 400}, direction: 'sideBySide'}}));
  expect(shown(plan)).toEqual(['80,80 390,80 390,400 80,400', '410,80 620,80 620,400 410,400']);
  plan = done(changeHeld(plan, heldAt(plan, {x: 400, y: 200})!, {gap: 60}));
  expect(shown(plan)).toEqual(['80,80 370,80 370,400 80,400', '430,80 620,80 620,400 430,400']);
});

test('a border is slanted for two panels above one, in one request', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300), box('p2', 80, 320, 620, 600)]));
  const held = heldAt(plan, {x: 200, y: 310})!;
  expect(held.pieces).toHaveLength(1);
  const out = done(changeHeld(plan, held, {place: {a: {x: 80, y: 310}, b: {x: 620, y: 337}, direction: 'stacked'}}));
  expect(out.steps).toHaveLength(1);
  expect(planNow(out).panels.map(o => o.corners.map(c => Math.round(c.y)).join())).toEqual(['80,80,313,300', '80,80,327,314', '320,347,600,600']);
});

test('an outer border goes to the edge of the page and back', () => {
  let plan = two();
  plan = done(changeHeld(plan, heldAt(plan, {x: 620, y: 200})!, {place: {a: {x: 696, y: 80}, b: {x: 696, y: 400}, direction: 'sideBySide'}}));
  expect(states(plan, 1)).toBe('drawn edge drawn drawn');
  expect(shown(plan)[1]).toBe('360,80 700,80 700,400 360,400');
  const held = heldAt(plan, {x: 690, y: 200})!;
  expect(held.atEdge).toBe(true);
  plan = done(changeHeld(plan, held, {place: {a: {x: 600, y: 80}, b: {x: 600, y: 400}, direction: 'sideBySide'}}));
  expect(states(plan, 1)).toBe('drawn drawn drawn drawn');
  expect(shown(plan)[1]).toBe('360,80 600,80 600,400 360,400');
});

test('Merge with a line held joins the panels beside it, and an outer border stays', () => {
  const plan = two();
  expect(shown(done(removeHeld(plan, heldAt(plan, {x: 350, y: 200})!)))).toEqual(['80,80 620,80 620,400 80,400']);
  expect(removeHeld(plan, heldAt(plan, {x: 80, y: 200})!).plan).toBe(plan);
});

test('Border off is one switch: off, and back on the same corners', () => {
  const plan = two();
  expect(borderOffShown(plan, ['p0'])).toBe('white');
  const off = done(pressBorderOff(plan, ['p0'], options));
  expect(states(off, 0)).toBe('off off off off');
  expect(borderOffShown(off, ['p0'])).toBe('black');
  const back = pressBorderOff(off, ['p0'], options);
  expect(shown(back.plan)).toEqual(shown(plan));
  expect(planNow(back.plan).panels.flatMap(o => o.sides).every(s => s.state === 'drawn')).toBe(true);
});

test('Border off takes the sides of an L off too, and gives them back', () => {
  const corners = [{x: 80, y: 80}, {x: 340, y: 80}, {x: 340, y: 320}, {x: 620, y: 320}, {x: 620, y: 600}, {x: 80, y: 600}];
  for (const by of ['own', 'template'] as const) {
    const plan = emptyPlan(pageWith([panel('l', corners, border(8, by)), box('p1', 360, 80, 620, 300)]));
    const off = done(pressBorderOff(plan, ['l'], options));
    expect(states(off, 0)).toBe('off off off off off off');
    expect(borderOffShown(off, ['l'])).toBe('black');
    // The panel beside it still moves, and into the empty place too.
    expect(shown(done(changeHeld(off, heldAt(off, {x: 360, y: 200})!, {place: {a: {x: 330, y: 80}, b: {x: 330, y: 300}, direction: 'sideBySide'}})))).toContain('330,80 620,80 620,300 330,300');
    const back = done(pressBorderOff(off, ['l'], options));
    expect([shown(back), states(back, 0)]).toEqual([shown(plan), 'drawn drawn drawn drawn drawn drawn']);
  }
});

test('a width for one panel changes a border it shares for both', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 340, 400), box('p1', 340, 80, 620, 400)]));
  const out = changeSetting(plan, ['p0'], null, {width: 1200}, options);
  const [a, b] = planNow(out.plan).panels;
  expect(a.sides.map(s => s.units)).toEqual([1200, 1200, 1200, 1200]);
  expect(b.sides.map(s => s.units)).toEqual([768, 768, 768, 1200]);
  expect(settingsShown(out.plan, ['p1'], null, options).width).toBe('mixed');
});

test('Start again leaves the area inside the margins, and Undo and Redo go over it', () => {
  let store: OutlineStore<string[]> = {plan: two(), undo: [], redo: []};
  const before = store.plan;
  store = pressed(store, addRequest(store.plan, {kind: 'start'}, []).plan, []);
  expect(shown(store.plan)).toEqual(['60,60 640,60 640,840 60,840']);
  const back = undoPress(store, [])!;
  expect(back.store.plan).toBe(before);
  expect(shown(redoPress(back.store, [])!.store.plan)).toEqual(['60,60 640,60 640,840 60,840']);
});

test('on a page read again the requests are worked out again, and one that no longer fits is dropped with its sentence', () => {
  let plan = upright(two(), 200, 200, ['p0']).plan;
  plan = upright(plan, 500, 200, ['p1']).plan;
  // The second panel is gone from the page, such as after its layer was unticked.
  const {plan: next, dropped} = withPage(plan, pageWith([box('x', 80, 80, 340, 400)]));
  expect(next.steps).toHaveLength(1);
  expect(shown(next)).toEqual(['80,80 190,80 190,400 80,400', '210,80 340,80 340,400 210,400']);
  expect(dropped).toHaveLength(1);
});

test('two panels with a slanted border are merged into one, and an L keeps six corners', () => {
  const slanted = emptyPlan(pageWith([panel('p0', [{x: 80, y: 80}, {x: 340, y: 80}, {x: 300, y: 400}, {x: 80, y: 400}]), panel('p1', [{x: 360, y: 80}, {x: 620, y: 80}, {x: 620, y: 400}, {x: 320, y: 400}])]));
  expect(shown(done(addRequest(slanted, {kind: 'merge'}, ['p0', 'p1'])))).toEqual(['80,80 620,80 620,400 80,400']);
  const l = emptyPlan(pageWith([box('p0', 80, 80, 340, 300), box('p1', 80, 320, 620, 600)]));
  expect(shown(done(addRequest(l, {kind: 'merge'}, ['p0', 'p1'])))).toEqual(['80,80 340,80 340,320 620,320 620,600 80,600']);
});
