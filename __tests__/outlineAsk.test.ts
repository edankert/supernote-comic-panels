/** What the working page asks the plan on outlines (TASK-0199). */
import {gripAtPen} from '../src/lineAtPen';
import {heldSnapTargets, lineAtPen, plannedClears, selectAll, startsAgain, toggleAt, waysShown, whyNoSlant} from '../src/outlineAsk';
import {changeHeld, heldAt} from '../src/outlineHeld';
import {addLine, addRequest, emptyPlan, planNow, pressWay, type OutlinePlan} from '../src/outlinePlan';
import type {LineGrip} from '../src/edits';
import {box, pageWith, panel} from '../testing/outlinePanels';

const options = {gaps: {sideBySide: 20, stacked: 20}, units: 768, penColor: 0};
const three = () => emptyPlan(pageWith([box('p0', 80, 80, 300, 300), box('p1', 320, 80, 620, 300), box('p2', 80, 320, 620, 600)]));

test('a tap selects a panel, a second tap takes it out, and a tap in the margin does nothing', () => {
  const plan = three();
  const one = toggleAt(plan, [], {x: 100, y: 100});
  expect(one).toEqual({selected: ['p0'], outcome: 'added'});
  expect(toggleAt(plan, one.selected, {x: 200, y: 200})).toEqual({selected: [], outcome: 'removed'});
  expect(toggleAt(plan, ['p0'], {x: 20, y: 20})).toEqual({selected: ['p0'], outcome: 'none'});
});

test('Select all leaves out a place without its borders, and a tap still selects it', () => {
  const plan = addRequest(three(), {kind: 'remove'}, ['p1']).plan;
  expect(selectAll(plan)).toEqual(['p0', 'p2']);
  expect(toggleAt(plan, [], {x: 400, y: 200}).selected).toEqual(['p1']);
});

test('the open Grid shows its numbers while its panels are selected', () => {
  const grid = pressWay(three(), ['p2'], {kind: 'grid', across: 3, down: 2}, options);
  expect(waysShown(grid.plan, grid.made)).toEqual({across: 3, down: 2, layout: null});
  expect(waysShown(grid.plan, ['p0'])).toEqual({across: 1, down: 1, layout: null});
});

test('the line at the pen lies where the lift plans it, with Snap on and off', () => {
  const plan = three();
  for (const snap of [true, false]) {
    for (let x = 90; x < 620; x += 7) {
      const pen = {x, y: 450};
      const shown = lineAtPen(plan, ['p2'], pen, 'sideBySide', 20, snap);
      const out = addLine(plan, ['p2'], {at: pen, direction: 'sideBySide', options, snap});
      if (out.plan !== plan) {
        const [a, b] = planNow(out.plan).panels.filter(o => out.made.includes(o.id));
        expect(Math.abs((a.corners[1].x + b.corners[0].x) / 2 - shown.at)).toBeLessThanOrEqual(0.5);
        expect(out.snapped ?? null).toBe(shown.snapped);
      }
    }
  }
});

test('the line at the pen runs from border to border, along a slanted one too', () => {
  const plan = emptyPlan(pageWith([panel('p0', [{x: 100, y: 100}, {x: 500, y: 200}, {x: 500, y: 600}, {x: 100, y: 600}])]));
  expect(lineAtPen(plan, [], {x: 300, y: 300}, 'sideBySide', 20, false).spans).toEqual([[150, 600]]);
  expect(lineAtPen(plan, [], {x: 50, y: 300}, 'sideBySide', 20, false).spans).toEqual([[0, 900]]);
});

test('a held line shows at the pen where letting go puts it', () => {
  const plan = three();
  const held = heldAt(plan, {x: 310, y: 200})!;
  const targets = heldSnapTargets(plan, held);
  const drags: [LineGrip, {x: number; y: number}][] = [['middle', {x: 352, y: 190}], ['middle', {x: 314, y: 190}], ['middle', {x: 405, y: 190}], ['to', {x: 318, y: 300}], ['to', {x: 420, y: 300}]];
  for (const [grip, to] of drags) {
    const shown = gripAtPen(held, grip, to, true, targets).line;
    const again = heldAt(changeHeld(plan, held, {grip, to, snap: true}).plan, {x: (shown.a.x + shown.b.x) / 2, y: 190})!;
    expect(Math.abs(again.ends[0].x - shown.a.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(again.ends[1].x - shown.b.x)).toBeLessThanOrEqual(1);
  }
});

test('only a side at the edge of the page is without a slant', () => {
  const held = heldAt(three(), {x: 620, y: 200})!;
  expect(whyNoSlant(held)).toBe('');
  expect(whyNoSlant({...held, atEdge: true})).not.toBe('');
});

test('a planned clear keeps the panel it was asked for when a later line cuts it', () => {
  const cleared = addRequest(three(), {kind: 'clear', layerIds: [1], across: 'keep', counts: [4]}, ['p2']).plan;
  const plan: OutlinePlan = addLine(cleared, ['p2'], {at: {x: 300, y: 450}, direction: 'sideBySide', options, snap: false}).plan;
  expect(plannedClears(plan).map(c => [c.request.counts, c.panels.map(o => o.id)])).toEqual([[[4], ['p2']]]);
  expect(startsAgain(plan)).toBe(false);
  expect(startsAgain(addRequest(plan, {kind: 'start'}, []).plan)).toBe(true);
});
