/** Every sentence with which the plan on outlines refuses a press, or says what it left out (TASK-0199). */
import type {Point} from '../src/geometry';
import {whyNoSlant} from '../src/outlineAsk';
import {changeHeld, heldAt, removeHeld, whyNotHeld} from '../src/outlineHeld';
import {addLine, addRequest, emptyPlan, planNow, type OutlinePlan} from '../src/outlinePlan';
import * as words from '../src/plan';
import {box, border, pageWith, panel} from '../testing/outlinePanels';

const gaps = {sideBySide: 20, stacked: 20};
const options = {gaps, units: 768, penColor: 0};
const thin = {...options, gaps: {sideBySide: 9, stacked: 9}};
type D = 'sideBySide' | 'stacked';

/** Two panels beside each other, one below them, and an L. */
const two = () => emptyPlan(pageWith([box('p0', 80, 80, 340, 400), box('p1', 360, 80, 620, 400)]));
const three = () => emptyPlan(pageWith([box('p0', 80, 80, 340, 300), box('p1', 360, 80, 620, 300), box('p2', 80, 320, 500, 600)]));
const L: Point[] = [{x: 80, y: 80}, {x: 340, y: 80}, {x: 340, y: 320}, {x: 620, y: 320}, {x: 620, y: 600}, {x: 80, y: 600}];
const l = (by: 'own' | 'template' = 'own') => emptyPlan(pageWith([panel('l', L, border(8, by))]));
const inkOnly = () => emptyPlan(pageWith([{...panel('l', L, border(8, 'template')), ink: [{left: 84, top: 84, right: 336, bottom: 596}]}]));
/** Two panels that share the border between them. */
const shared = () => emptyPlan(pageWith([box('p0', 80, 80, 350, 400), box('p1', 350, 80, 620, 400)]));
/** One panel with slanted sides, so that a line can leave it by a side. */
const leaning = () => emptyPlan(pageWith([panel('s', [{x: 80, y: 80}, {x: 300, y: 80}, {x: 620, y: 600}, {x: 400, y: 600}])]));
const lying = () => emptyPlan(pageWith([panel('s', [{x: 80, y: 80}, {x: 620, y: 400}, {x: 620, y: 600}, {x: 80, y: 280}])]));
/** Two panels too far apart to have one gap between them. */
const apart = () => emptyPlan(pageWith([box('p0', 300, 80, 620, 400), box('p1', 40, 90, 160, 390)]));
/** A panel with a side at the left edge of the page. */
const atEdge = () => emptyPlan(pageWith([{...box('p0', 0, 80, 340, 400), sides: [border(), border(), border(), {...border(), state: 'edge'}]}]));

const line = (plan: OutlinePlan, d: D, x: number, y: number, selected: string[] = [], o = options) => addLine(plan, selected, {at: {x, y}, direction: d, options: o, snap: false}).message;
const across = (d: D, v: number, from = 80, to = 400) => ({place: d === 'sideBySide' ? {a: {x: v, y: from}, b: {x: v, y: to}, direction: d} : {a: {x: from, y: v}, b: {x: to, y: v}, direction: d}});
const move = (plan: OutlinePlan, at: Point, v: number) => {
  const held = heldAt(plan, at)!;
  const [a, b] = held.ends;
  return changeHeld(plan, held, held.direction === 'sideBySide' ? across('sideBySide', v, a.y, b.y) : across('stacked', v, a.x, b.x)).message;
};
const cutAt = (plan: OutlinePlan, d: D, x: number, y: number, selected: string[] = []) => addLine(plan, selected, {at: {x, y}, direction: d, options, snap: false}).plan;

const CASES: [string, () => string, string][] = [
  ['a line beside the selected panel', () => line(two(), 'sideBySide', 500, 200, ['p0']), words.LINE_NO_PANEL_MESSAGE],
  ['a line beside every panel', () => line(two(), 'sideBySide', 660, 200), words.LINE_NO_PANEL_ANY_MESSAGE],
  ['an upright line that leaves the selected panel by a side', () => line(leaning(), 'sideBySide', 340, 300, ['s']), words.VERTICAL_LINE_SIDES_MESSAGE],
  ['the same with none selected', () => line(leaning(), 'sideBySide', 340, 300), words.VERTICAL_LINE_ANY_SIDES_MESSAGE],
  ['a level line that leaves the selected panel by its top', () => line(lying(), 'stacked', 300, 340, ['s']), words.HORIZONTAL_LINE_SIDES_MESSAGE],
  ['the same with none selected', () => line(lying(), 'stacked', 300, 340), words.HORIZONTAL_LINE_ANY_SIDES_MESSAGE],
  ['a line too near a side', () => line(two(), 'sideBySide', 95, 200, ['p0']), words.lineTooNarrowLine(24)],
  ['a line through an L', () => line(l(), 'sideBySide', 200, 200, ['l']), words.NOT_RECTANGLE_MESSAGE],
  ['a gap too narrow for the borders', () => line(two(), 'sideBySide', 200, 200, ['p0'], thin), words.GAP_TOO_NARROW_MESSAGE],
  ['a Grid of too many panels', () => addRequest(two(), {kind: 'grid', across: 9, down: 1, options}, ['p0']).message, words.PANEL_TOO_SMALL_MESSAGE],
  ['a Merge of one panel', () => addRequest(two(), {kind: 'merge'}, ['p0']).message, words.MERGE_TWO_MESSAGE],
  ['a Merge of panels apart', () => addRequest(emptyPlan(pageWith([box('p0', 80, 80, 200, 200), box('p1', 400, 500, 620, 600)])), {kind: 'merge'}, ['p0', 'p1']).message, words.NOT_NEIGHBOURS_MESSAGE],
  ['Border off with nothing to take off', () => addRequest(two(), {kind: 'remove'}, []).message, words.SELECT_PANEL_FIRST_MESSAGE],
  ['Border off on a panel known by its ink only', () => addRequest(inkOnly(), {kind: 'remove'}, ['l']).message, words.NOT_FOUR_REMOVE_MESSAGE],
  ['Border off beside a shared border', () => addRequest(shared(), {kind: 'remove'}, ['p0']).message, words.SHARED_SIDE_STAYS_MESSAGE],
  ['another width for a shared border', () => addRequest(shared(), {kind: 'style', look: {units: 1200, penColor: 0}}, ['p0']).message, words.SHARED_SIDE_STYLE_MESSAGE],
  ['the width the border has', () => addRequest(two(), {kind: 'style', look: {units: 768, penColor: 0}}, ['p0']).message, words.SAME_STYLE_MESSAGE],
  ['a border moved too near a side', () => move(two(), {x: 350, y: 200}, 100), words.moveTooNarrowLine(24)],
  ['a border moved into another panel', () => move(apart(), {x: 300, y: 200}, 165), words.MOVE_INTO_PANEL_MESSAGE],
  ['an outer border sent to the page edge past another panel', () => move(apart(), {x: 300, y: 200}, 10), words.EDGE_PANEL_BETWEEN_MESSAGE],
  ['a border whose two sides do not end level', () => move(three(), {x: 200, y: 310}, 330), words.MOVE_NOT_ALONE_MESSAGE],
  ['a side at the page edge let go there', () => changeHeld(atEdge(), heldAt(atEdge(), {x: 10, y: 200})!, across('sideBySide', 4)).message, words.MOVE_BORDER_HINT_MESSAGE],
  ['a side at the page edge that is slanted', () => whyNoSlant(heldAt(atEdge(), {x: 10, y: 200})!), words.EDGE_SIDE_MESSAGE],
  ['a border of an L', () => whyNotHeld(l(), {x: 80, y: 300}), words.BORDER_NOT_HELD_MESSAGE],
  ['Merge on an outer border', () => removeHeld(two(), heldAt(two(), {x: 80, y: 200})!).message, words.OUTER_LINE_MESSAGE],
  ['Merge on a side at the page edge', () => removeHeld(atEdge(), heldAt(atEdge(), {x: 10, y: 200})!).message, words.EDGE_SIDE_MESSAGE],
];

test.each(CASES)('%s', (_name, message, want) => {
  expect(message()).toBe(want);
});

test('a line that cuts one panel and leaves another by its side says which it left', () => {
  const both = emptyPlan(pageWith([...leaning().page.panels, box('p1', 80, 640, 620, 800)]));
  expect(line(both, 'sideBySide', 340, 300)).toBe(words.VERTICAL_LINE_LEFT_MESSAGE);
});

test('a planned line that is moved keeps cutting every panel it cut', () => {
  const one = emptyPlan(pageWith([box('p0', 80, 80, 620, 400)]));
  const plan = cutAt(one, 'sideBySide', 300, 200);
  expect(move(plan, {x: 300, y: 200}, 660)).toBe(words.MOVED_LINE_MISSED_MESSAGE);
});

test('a later cut that no longer fits is named', () => {
  let plan = cutAt(emptyPlan(pageWith([box('p0', 80, 80, 620, 400)])), 'sideBySide', 300, 200);
  plan = cutAt(plan, 'sideBySide', 200, 200, [planNow(plan).panels[0].id]);
  expect(move(plan, {x: 300, y: 200}, 215)).toBe(words.laterRefusedLine('line', 'cut', 'narrow', 24));
});

test('a line that another line ends on cannot be merged away', () => {
  let plan = cutAt(emptyPlan(pageWith([box('p0', 80, 80, 620, 400)])), 'sideBySide', 300, 200);
  plan = cutAt(plan, 'stacked', 450, 240, [planNow(plan).panels[1].id]);
  expect(removeHeld(plan, heldAt(plan, {x: 300, y: 150})!).message).toBe(words.LINE_NOT_REMOVED_MESSAGE);
});
