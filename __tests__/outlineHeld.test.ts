/** The line at a tap, the numbers it is moved by and the places it snaps to, on outlines (TASK-0199). */
import {changeHeld, heldAgain, heldAt, whyNotHeld} from '../src/outlineHeld';
import {addLine, addRequest, emptyPlan, planNow} from '../src/outlinePlan';
import {MOVE_INTO_PANEL_MESSAGE, moveTooNarrowLine} from '../src/plan';
import {box, pageWith, panel, text} from '../testing/outlinePanels';

const options = {gaps: {sideBySide: 20, stacked: 20}, units: 768, penColor: 0};
/** Two rows of two panels, the gaps of the rows in line. */
const four = () => emptyPlan(pageWith([box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300), box('p2', 80, 320, 340, 600), box('p3', 360, 320, 620, 600)]));

test('gaps in line are one line, however they came', () => {
  const held = heldAt(four(), {x: 350, y: 200})!;
  expect([held.direction, held.gap, held.pieces.length]).toEqual(['sideBySide', 20, 2]);
  expect(held.ends).toEqual([{x: 350, y: 80}, {x: 350, y: 600}]);
});

test('beside a selected panel only the pieces beside selected panels are held', () => {
  expect(heldAt(four(), {x: 350, y: 200}, ['p0'])!.pieces).toHaveLength(1);
  // The tapped piece lies beside no selected panel, so all are held.
  expect(heldAt(four(), {x: 350, y: 200}, ['p2'])!.pieces).toHaveLength(2);
});

test('a panel that is not cut ends a line', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 340, 200), box('p1', 360, 80, 620, 200), box('p2', 80, 220, 620, 400), box('p3', 80, 420, 340, 600), box('p4', 360, 420, 620, 600)]));
  expect(heldAt(plan, {x: 350, y: 150})!.pieces).toHaveLength(1);
});

test('a piece a little off the line does not make another piece be skipped', () => {
  // The middles of the three gaps lie at 316, 324 and 319: each is found from every other one, or from none.
  const row = (y: number, i: number, l: number, r: number) => [box('a' + i, l, 80, r, y - 8), box('b' + i, l, y + 8, r, 600)];
  const plan = emptyPlan(pageWith([...row(324, 0, 80, 244), ...row(324, 1, 260, 423), ...row(319, 2, 439, 522)]));
  const counts = [160, 340, 480].map(x => heldAt(plan, {x, y: 321})!.pieces.length);
  expect(counts).toEqual([3, 3, 3]);
});

test('all pieces of a line move together, or none does', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300), box('p2', 80, 320, 340, 600), box('p3', 360, 320, 390, 600)]));
  const held = heldAt(plan, {x: 350, y: 200})!;
  const to = (x: number) => changeHeld(plan, held, {place: {a: {x, y: 80}, b: {x, y: 600}, direction: 'sideBySide'}});
  expect(to(400).plan).toBe(plan);
  expect(planNow(to(300).plan).panels.map(o => o.corners[0].x + ' ' + o.corners[1].x)).toEqual(['80 290', '310 620', '80 290', '310 390']);
});

test('a held line snaps to the middle of its room and to a gap beside it, and not with Snap off', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 300, 300), box('p1', 320, 80, 620, 300), box('p2', 80, 320, 390, 600), box('p3', 410, 320, 620, 600)]));
  const held = heldAt(plan, {x: 310, y: 200})!;
  const to = (x: number, snap: boolean) => changeHeld(plan, held, {grip: 'middle', to: {x, y: 190}, snap});
  expect([to(375, true).snapped, text(planNow(to(375, true).plan).panels[0])]).toEqual(['gap', '80,80 390,80 390,300 80,300']);
  expect(text(planNow(to(375, false).plan).panels[0])).toBe('80,80 365,80 365,300 80,300');
});

test('an end grip turns a line, and close to straight it is straight', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 340, 600), box('p1', 360, 80, 620, 600)]));
  const held = heldAt(plan, {x: 350, y: 300})!;
  const turned = changeHeld(plan, held, {grip: 'to', to: {x: 420, y: 600}, snap: false});
  expect(text(planNow(turned.plan).panels[0])).toBe('80,80 340,80 410,600 80,600');
  const near = changeHeld(turned.plan, heldAgain(turned.plan, held)!, {grip: 'to', to: {x: 356, y: 600}, snap: true});
  // The middle of the panel pulls first (TASK-0204: a place comes before a round angle), and it makes the line straight.
  expect([near.snapped, text(planNow(near.plan).panels[0])]).toEqual(['middle', expect.stringMatching(/^80,80 3\d\d,80 (3\d\d),600 80,600$/)]);
});

test('a new line snaps to the middle of the panel it cuts', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 620, 600)]));
  const out = addLine(plan, [], {at: {x: 341, y: 200}, direction: 'sideBySide', options, snap: true});
  expect([out.snapped, planNow(out.plan).panels[0].corners[1].x]).toEqual(['middle', 340]);
});

test('no border of an L is held, and a line in one says why', () => {
  const plan = emptyPlan(pageWith([panel('l', [{x: 80, y: 80}, {x: 340, y: 80}, {x: 340, y: 320}, {x: 620, y: 320}, {x: 620, y: 600}, {x: 80, y: 600}])]));
  expect(heldAt(plan, {x: 80, y: 300})).toBeNull();
  expect(whyNotHeld(plan, {x: 80, y: 300})).not.toBe('');
  expect(addLine(plan, ['l'], {at: {x: 200, y: 200}, direction: 'sideBySide', options, snap: false}).message).not.toBe('');
});

test('beside an L the border of a panel with four sides is held as an outer one, and the L stays', () => {
  const l = panel('l', [{x: 80, y: 80}, {x: 340, y: 80}, {x: 340, y: 320}, {x: 620, y: 320}, {x: 620, y: 600}, {x: 80, y: 600}]);
  const plan = emptyPlan(pageWith([l, box('p1', 360, 80, 620, 300)]));
  const held = heldAt(plan, {x: 350, y: 200})!;
  expect([held.outer, held.ends]).toEqual([true, [{x: 360, y: 80}, {x: 360, y: 300}]]);
  const to = (x: number) => changeHeld(plan, held, {place: {a: {x, y: 80}, b: {x, y: 300}, direction: 'sideBySide'}});
  expect(planNow(to(400).plan).panels.map(text)).toEqual([text(l), '400,80 620,80 620,300 400,300']);
  expect([to(330).plan === plan, to(330).message]).toEqual([true, MOVE_INTO_PANEL_MESSAGE]);
});

test('a border with an L and another panel across it is held too', () => {
  const l = panel('l', [{x: 80, y: 80}, {x: 250, y: 80}, {x: 250, y: 320}, {x: 440, y: 320}, {x: 440, y: 600}, {x: 80, y: 600}]);
  const plan = emptyPlan(pageWith([l, box('p1', 270, 80, 620, 300), box('p2', 460, 320, 620, 600)]));
  for (const x of [350, 540]) {
    const held = heldAt(plan, {x, y: 302})!;
    expect([held.outer, held.ends]).toEqual([true, [{x: 270, y: 300}, {x: 620, y: 300}]]);
  }
  expect(heldAt(plan, {x: 540, y: 318})!.ends).toEqual([{x: 460, y: 320}, {x: 620, y: 320}]);
});

/** The panels after the border at a tap was let go at another place, and what was said. */
const letGo = (plan: ReturnType<typeof four>, tap: {x: number; y: number}, a: {x: number; y: number}, b: {x: number; y: number}) => {
  const out = changeHeld(plan, heldAt(plan, tap)!, {place: {a, b, direction: a.y === b.y ? 'stacked' : 'sideBySide'}});
  return {message: out.message, panels: planNow(out.plan).panels.map(text)};
};

test('a border beside a place without borders is held as an outer one, and the place follows', () => {
  const plan = addRequest(four(), {kind: 'remove'}, ['p1', 'p3']).plan;
  expect(heldAt(plan, {x: 340, y: 200})!.outer).toBe(true);
  const out = letGo(plan, {x: 340, y: 200}, {x: 320, y: 80}, {x: 320, y: 600});
  expect(out.panels.slice(0, 2)).toEqual(['80,80 320,80 320,300 80,300', '340,80 620,80 620,300 340,300']);
});

test('a place without borders follows a border that gets slanted', () => {
  const plan = addRequest(emptyPlan(pageWith([box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300)])), {kind: 'remove'}, ['p1']).plan;
  const out = letGo(plan, {x: 340, y: 200}, {x: 300, y: 80}, {x: 340, y: 300});
  expect(out).toEqual({message: '', panels: ['80,80 300,80 340,300 80,300', '320,80 620,80 620,300 360,300']});
});

test('a place without borders never stops a border: with no room left for it, it goes', () => {
  const plan = addRequest(emptyPlan(pageWith([box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300)])), {kind: 'remove'}, ['p1']).plan;
  expect(letGo(plan, {x: 340, y: 200}, {x: 600, y: 80}, {x: 600, y: 300})).toEqual({message: '', panels: ['80,80 600,80 600,300 80,300']});
  // Sent to the edge of the page as well.
  expect(letGo(plan, {x: 340, y: 200}, {x: 695, y: 80}, {x: 695, y: 300}).panels).toHaveLength(1);
});

test('in a row with a panel, a place without borders moves like one', () => {
  const plan = addRequest(emptyPlan(pageWith([box('top', 80, 80, 620, 300), box('p1', 80, 320, 340, 600), box('p2', 360, 320, 620, 600)])), {kind: 'remove'}, ['p2']).plan;
  expect(letGo(plan, {x: 200, y: 310}, {x: 80, y: 350}, {x: 620, y: 350})).toEqual({message: '', panels: ['80,80 620,80 620,340 80,340', '80,360 340,360 340,600 80,600', '360,360 620,360 620,600 360,600']});
});

test('a place without borders that ends elsewhere is no reason to refuse a move', () => {
  const plan = addRequest(emptyPlan(pageWith([box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300), box('p2', 80, 320, 500, 600)])), {kind: 'remove'}, ['p2']).plan;
  const out = letGo(plan, {x: 200, y: 300}, {x: 80, y: 280}, {x: 340, y: 280});
  expect(out.message).toBe('');
  expect(out.panels[0]).toBe('80,80 340,80 340,280 80,280');
});

test('a slanted outer border leaves as much room inside its panel as a straight one', () => {
  const plan = emptyPlan(pageWith([box('p0', 80, 80, 340, 300)]));
  // 28 px from middle to middle at the top is 20 px between the borders; 34 px is 26.
  expect(letGo(plan, {x: 80, y: 200}, {x: 312, y: 80}, {x: 80, y: 300}).message).toBe(moveTooNarrowLine(24));
  expect(letGo(plan, {x: 80, y: 200}, {x: 306, y: 80}, {x: 80, y: 300}).panels).toEqual(['306,80 340,80 340,300 80,300']);
});
