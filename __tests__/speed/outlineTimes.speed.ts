/**
 * TASK-0199: what each press costs on the plan on outlines, with everything the working page then asks of the plan. Run it
 * without the JIT compiler, as `npm run speed:tablet` does; the tablet takes about 15 times as long:
 * `node --jitless node_modules/.bin/jest --runInBand --testMatch '**\/__tests__/speed/outlineTimes.speed.ts' --testPathIgnorePatterns /node_modules/`.
 * No screen is drawn.
 */
import {heldSnapTargets, selectAll, toggleAt, waysShown} from '../../src/outlineAsk';
import {linesShown, oldBordersInside, toDrawPanels} from '../../src/outlineDraw';
import {changeHeld, heldAgain, heldAt} from '../../src/outlineHeld';
import {addLine, addRequest, emptyPlan, gridOffered, planNow, pressWay, selectionAfter, type OutlineAttempt, type OutlinePlan} from '../../src/outlinePlan';
import {readOutlines} from '../../src/outlineRead';
import {borderOffShown, canMerge, changeSetting, pressBorderOff, settingsShown} from '../../src/outlineSettings';
import {boundsOf} from '../../src/outlineShape';
import {OPTIONS, templatePage, type TemplateKind} from '../../testing/templatePage';

const now = () => Number(process.hrtime.bigint()) / 1e6;
const rows: string[] = [];
function timed<T>(name: string, run: () => T): T {
  const t = now();
  const out = run();
  rows.push(name.padEnd(44) + (now() - t).toFixed(1).padStart(8) + ' ms');
  return out;
}
/** What the working page asks of the plan after a press, to show it. */
function shown(plan: OutlinePlan, ids: string[]) {
  planNow(plan);
  linesShown(plan);
  oldBordersInside(plan);
  selectAll(plan);
  waysShown(plan, ids);
  gridOffered(plan, ids);
  canMerge(plan, ids);
  borderOffShown(plan, ids);
  settingsShown(plan, ids, null, OPTIONS);
}
const press = (name: string, run: () => OutlineAttempt, ids: string[]) =>
  timed(name, () => {
    const attempt = run();
    shown(attempt.plan, ids);
    return attempt;
  });

it.each<TemplateKind>(['panels', 'slanted'])('the presses on the %s template', kind => {
  rows.length = 0;
  const page = templatePage(kind);
  let plan = timed('the read at the opening', () => emptyPlan(readOutlines(page)));
  timed('shown after the opening', () => shown(plan, []));
  const panels = planNow(plan).panels.filter(o => !o.open);
  const first = panels[0];
  const box = boundsOf(first.corners);
  const middle = {x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2};
  const picked = timed('select a panel', () => toggleAt(plan, [], middle));
  const ids = picked.selected;
  const line = press('a level line through it', () => addLine(plan, ids, {at: middle, direction: 'stacked', options: OPTIONS, snap: true}), ids);
  plan = line.plan;
  const one = planNow(plan).panels.filter(o => !o.open)[1].id;
  const grid = press('a grid of 3 x 3 on one panel', () => pressWay(plan, [one], {kind: 'grid', across: 3, down: 3}, OPTIONS), []);
  plan = grid.plan;
  const all = selectAll(plan);
  const panelNow = planNow(plan).panels.find(o => all.includes(o.id))!;
  const b = boundsOf(panelNow.corners);
  // The border right of the first panel, held over every row of its panel.
  const held = timed('hold a border', () => heldAt(plan, {x: panelNow.corners[1].x, y: (b.top + b.bottom) / 2}, []));
  expect(held).not.toBeNull();
  timed('what Snap offers it', () => heldSnapTargets(plan, held!));
  const moved = press('move it', () => changeHeld(plan, held!, {nudge: 'across', by: 1}), []);
  plan = moved.plan;
  const again = timed('hold it again', () => heldAgain(plan, held!));
  if (again) {
    const slanted = press('slant it', () => changeHeld(plan, again, {grip: 'to', to: {x: again.ends[1].x + 60, y: again.ends[1].y}, snap: false}), []);
    plan = slanted.plan;
  }
  const two = planNow(plan).panels.filter(o => !o.open).slice(0, 2).map(o => o.id);
  plan = press('a border width on two panels', () => changeSetting(plan, two, null, {width: 1000}, OPTIONS), two).plan;
  plan = press('border off on two panels', () => pressBorderOff(plan, two, OPTIONS), two).plan;
  plan = press('merge two panels', () => addRequest(plan, {kind: 'merge'}, two), []).plan;
  timed('after a merge, the selection', () => selectionAfter(plan, {plan, message: '', refused: [], made: []} as never, two));
  timed('what Draw gets', () => toDrawPanels(plan));
  plan = press('at worst: a grid of 3 x 3 on every panel', () => pressWay(plan, planNow(plan).panels.filter(o => !o.open).map(o => o.id), {kind: 'grid', across: 3, down: 3}, OPTIONS), []).plan;
  const many = planNow(plan).panels;
  for (const [name, run] of Object.entries<() => unknown>({
    linesShown: () => linesShown(plan),
    oldBordersInside: () => oldBordersInside(plan),
    selectAll: () => selectAll(plan),
    waysShown: () => waysShown(plan, []),
    gridOffered: () => gridOffered(plan, []),
    canMerge: () => canMerge(plan, []),
    borderOffShown: () => borderOffShown(plan, []),
    settingsShown: () => settingsShown(plan, [], null, OPTIONS),
  })) {
    const panel = many.find(o => !o.open)!;
    plan = addRequest(plan, {kind: 'style', look: {units: 800, penColor: 0}} as never, [panel.id]).plan;
    timed('  of which ' + name, run);
  }
  process.stdout.write('\n' + kind + ': ' + panels.length + ' panels at the opening, ' + planNow(plan).panels.length + ' at the end\n' + rows.join('\n') + '\n');
});
