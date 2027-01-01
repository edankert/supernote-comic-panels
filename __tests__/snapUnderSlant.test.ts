/**
 * A line beside a slanted row border snaps to the opening of a slanted gap in the next row (TASK-0210): a page of three rows
 * whose borders rise to the right, the middle one cut by a slanted line, and the same page turned on its side.
 * @format
 */
import type {Point} from '../src/geometry';
import {gripAtPen} from '../src/lineAtPen';
import {sameMargins} from '../src/layouts';
import {heldSnapTargets, lineAtPen} from '../src/outlineAsk';
import {changeHeld, heldAt} from '../src/outlineHeld';
import {addLine, emptyPlan, planNow, type OutlinePlan} from '../src/outlinePlan';
import {bordersOf} from '../src/outlineSnap';
import {panel} from '../testing/outlinePanels';

const options = {gaps: {sideBySide: 38, stacked: 38}, units: 0.7 * 96, penColor: 0};

/** The page as it stands, or with x and y swapped: then the rows are columns and an upright line is a level one. */
function turnedPage(turned: boolean) {
  const at = (x: number, y: number): Point => (turned ? {x: y, y: x} : {x, y});
  const d = turned ? ('stacked' as const) : ('sideBySide' as const);
  const quad = (id: string, [tl, tr, br, bl]: [number, number][]) => panel(id, (turned ? [tl, bl, br, tr] : [tl, tr, br, bl]).map(([x, y]) => at(x, y)));
  const empty = emptyPlan({
    size: turned ? {width: 2560, height: 1920} : {width: 1920, height: 2560},
    margin: sameMargins(88),
    loose: [],
    panels: [
      quad('r1', [[158, 88], [1831, 88], [1831, 654], [158, 981]]),
      quad('r2', [[158, 1018], [1831, 692], [1831, 1536], [158, 1863]]),
      quad('r3', [[158, 1901], [1831, 1574], [1831, 2467], [158, 2467]]),
    ],
  });
  /** A line across the panel there, straight. */
  const cut = (plan: OutlinePlan, x: number, y: number, id: string) => addLine(plan, [id], {at: at(x, y), direction: d, options, snap: false}).plan;
  /** The middle row cut by a line through (995, 850) and (1225, 1755). */
  const straight = cut(empty, 1100, 1300, 'r2');
  const plan = changeHeld(straight, heldAt(straight, at(1100, 1300))!, {place: {a: at(995, 850), b: at(1225, 1755), direction: d}}).plan;
  const across = (p: Point) => (turned ? p.y : p.x);
  const gap = bordersOf(planNow(plan).panels).find(b => b.d === d && b.gap > 1)!;
  const idAt = (p: OutlinePlan, y: number) => planNow(p).panels.find(o => o.id.startsWith('r') && o.corners.every(c => Math.abs((turned ? c.x : c.y) - y) < 700))!.id;
  return {turned, at, d, plan, cut, across, top: across(gap.line[0]), bottom: across(gap.line[1]), idAt};
}

describe.each([
  ['upright lines in slanted rows', false],
  ['level lines in slanted columns', true],
])('%s', (_name, turned) => {
  const page = turnedPage(turned);
  const {at, d, plan, cut, across, top, bottom} = page;
  const panels = () => planNow(plan).panels;
  const rows: [string, string, number, number][] = [
    ['under the gap', 'r3', 2100, bottom],
    ['over the gap', 'r1', 500, top],
  ];

  it.each(rows)('a new line %s snaps to the end of the gap that faces it, from both sides', (_where, id, y, end) => {
    for (const off of [-30, 30]) {
      const shown = lineAtPen(plan, [id], at(end + off, y), d, 38, true);
      expect([off, shown.snapped, Math.round(shown.at)]).toEqual([off, 'gap', Math.round(end)]);
      const made = addLine(plan, [id], {at: at(end + off, y), direction: d, options, snap: true});
      expect(made.snapped).toBe('gap');
    }
  });

  it.each(rows)('a held line %s snaps to it, from both sides', (_where, id, y, end) => {
    for (const off of [-150, 150]) {
      const cutPlan = cut(plan, end + off, y, id);
      const held = heldAt(cutPlan, at(end + off, y))!;
      const targets = heldSnapTargets(cutPlan, held);
      const [a, b] = held.ends;
      for (const near of [-30, 30]) {
        const pen = gripAtPen(held, 'middle', {x: (a.x + b.x) / 2 + (turned ? 0 : near - off), y: (a.y + b.y) / 2 + (turned ? near - off : 0)}, true, targets);
        expect([off, near, pen.snapped, Math.round(across(pen.line.a))]).toEqual([off, near, 'gap', Math.round(end)]);
      }
      expect(targets.marks!('middle').some(m => Math.abs(across(m.at) - end) < 1)).toBe(true);
    }
  });

  it('a gap of the same row gives no place, also beside a slanted border', () => {
    const middleRow = panels().filter(o => o.id !== 'r1' && o.id !== 'r3');
    for (const o of middleRow) {
      for (const near of [top, bottom]) {
        for (const off of [-40, 40]) {
          const shown = lineAtPen(plan, [o.id], at(near + off, 1300), d, 38, true);
          expect([o.id, near, off, shown.snapped]).not.toEqual([o.id, near, off, 'gap']);
        }
      }
    }
  });

  it('a slanted line far from the gap still snaps to it', () => {
    const straight = cut(plan, 1670, 2100, 'r3');
    const slanted = changeHeld(straight, heldAt(straight, at(1670, 2100))!, {place: {a: at(1615, 1900), b: at(1743, 2400), direction: d}});
    expect(slanted.plan).not.toBe(straight);
    const held = heldAt(slanted.plan, at(1670, 2115))!;
    const targets = heldSnapTargets(slanted.plan, held);
    // Where the line of the gap, carried on, passes the middle of this line.
    const gap = bordersOf(panels()).find(e => e.d === d && e.gap > 1)!;
    const [a, b] = held.ends;
    const mid = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
    const along = (p: Point) => (turned ? p.x : p.y);
    const run = (across(gap.line[1]) - across(gap.line[0])) / (along(gap.line[1]) - along(gap.line[0]));
    const onGap = across(gap.line[0]) + run * (along(mid) - along(gap.line[0]));
    const pen = gripAtPen(held, 'middle', turned ? {x: mid.x, y: onGap - 20} : {x: onGap - 20, y: mid.y}, true, targets);
    // Both ends lie on the line of the gap, carried on.
    const offGap = (p: Point) => Math.abs(across(p) - across(gap.line[0]) - run * (along(p) - along(gap.line[0])));
    expect(pen.snapped).toBe('gap');
    expect(Math.max(offGap(pen.line.a), offGap(pen.line.b))).toBeLessThan(1);
  });
});
