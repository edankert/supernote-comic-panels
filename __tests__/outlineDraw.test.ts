/** What the plan on outlines hands to Draw, to the picture and to the band (TASK-0199). */
import {linesShown, oldBordersInside, toDrawPanels} from '../src/outlineDraw';
import {changeHeld, heldAt} from '../src/outlineHeld';
import {whitePanelsOf} from '../src/pagePlan';
import {addRequest, emptyPlan} from '../src/outlinePlan';
import {border, box, pageWith, panel} from '../testing/outlinePanels';

const old = border(8, 'template');
const two = (side = old, loose = {}) => emptyPlan(pageWith([box('p0', 80, 80, 340, 400, side), box('p1', 360, 80, 620, 400, side)], Object.values(loose)));

test('a panel goes to Draw by its corners and sides, a line in the margin as a line', () => {
  const out = toDrawPanels(two(border(6), [{a: {x: 0, y: 40}, b: {x: 700, y: 40}, units: 576, penColor: 157, by: 'own'}]));
  expect([out.width, out.height, out.panels.length, out.kept]).toEqual([700, 900, 2, []]);
  expect(out.panels[0]).toEqual({kind: 'sides', corners: [{x: 80, y: 80}, {x: 340, y: 80}, {x: 340, y: 400}, {x: 80, y: 400}], sides: Array(4).fill({width: 6, colour: 0, there: true})});
  expect(out.lines).toEqual([{a: {x: 0, y: 40}, b: {x: 700, y: 40}, width: 6, colour: 157}]);
});

test('a line of the user or of the template in the margin is no line of Draw', () => {
  expect(toDrawPanels(two(old, [{a: {x: 0, y: 40}, b: {x: 700, y: 40}, units: 576, penColor: 0, by: 'user'}])).lines).toEqual([]);
});

test('a place without its borders is kept with the widths it gets back, and is no panel', () => {
  const out = toDrawPanels(addRequest(two(), {kind: 'remove'}, ['p0']).plan);
  expect(out.panels).toHaveLength(1);
  expect(out.kept).toEqual([{corners: [{x: 80, y: 80}, {x: 340, y: 80}, {x: 340, y: 400}, {x: 80, y: 400}], widths: {top: 8, right: 8, bottom: 8, left: 8}}]);
});

test('an L without its borders is dashed on the picture, the note does not remember it, and no white is laid over it', () => {
  const l = panel('l', [{x: 80, y: 80}, {x: 340, y: 80}, {x: 340, y: 320}, {x: 620, y: 320}, {x: 620, y: 600}, {x: 80, y: 600}]);
  const plan = addRequest(emptyPlan(pageWith([l])), {kind: 'remove'}, ['l']).plan;
  expect([toDrawPanels(plan).panels, toDrawPanels(plan).kept]).toEqual([[], []]);
  expect(linesShown(plan).filter(s => s.off)).toHaveLength(6);
  expect(toDrawPanels(plan).open).toEqual([l.corners]);
  // Beside a panel, the white over the gaps and the margin goes round the panel and leaves the place free.
  const beside = addRequest(emptyPlan(pageWith([l, box('p1', 80, 620, 620, 820)])), {kind: 'remove'}, ['l']).plan;
  expect(whitePanelsOf(toDrawPanels(beside)).map(p => [p.corners, p.widths])).toContainEqual([l.corners, [0, 0, 0, 0, 0, 0]]);
});

test('the picture shows a place without its borders dashed', () => {
  const lines = linesShown(addRequest(two(), {kind: 'remove'}, ['p0']).plan);
  expect(lines.filter(l => l.off)).toHaveLength(4);
  expect(lines.filter(l => !l.off)).toHaveLength(4);
});

test('an old border is in sight where a new panel covers its place, and not where the new border lies on it', () => {
  const plan = two();
  expect(oldBordersInside(plan)).toEqual([]);
  const merged = addRequest(plan, {kind: 'merge'}, ['p0', 'p1']).plan;
  expect(oldBordersInside(merged).map(l => [l.a.x, l.b.x, l.width, l.by])).toEqual([[340, 340, 8, 'template'], [360, 360, 8, 'template']]);
  const moved = changeHeld(plan, heldAt(plan, {x: 350, y: 200})!, {place: {a: {x: 400, y: 80}, b: {x: 400, y: 400}, direction: 'sideBySide'}}).plan;
  // The old right border of the first panel, and the left one of the second, lie in the first panel now.
  expect(oldBordersInside(moved).map(l => l.a.x)).toEqual([340, 360]);
});

test('lines of this plugin leave the page at Draw, so none of them is an old border in sight', () => {
  const plan = two(border(8, 'own'));
  expect(oldBordersInside(addRequest(plan, {kind: 'merge'}, ['p0', 'p1']).plan)).toEqual([]);
});
