/**
 * A line drawn across four panels, then re-slanted in one row, is no longer one line (TASK-0169). Moving what is left of
 * it must not move the re-slanted row too, and a gap that closes must leave the template's border as it was. The page is
 * made up: four panels under each other in a page template, with 8 px borders.
 */
import {describe, expect, it} from '@jest/globals';
import {plannedLines} from '../src/edits';
import type {Point} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import {applyPageStrokes, emptyGrid, type PageStroke} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import {addLine, addRequest, changeLine, emptyPlan, heldLineAt, planChanges, wholeLine, type Attempt, type LineAttempt, type Plan, type PlanPage} from '../src/requests';
import {hits} from '../testing/coverFast';

const OPTIONS = {gaps: {sideBySide: 48, stacked: 37}, units: 864, penColor: 0};
const ROWS = [[88, 654], [692, 1258], [1296, 1862], [1900, 2466]];

/** The page, every place in it times `k`: 1 is a page of 1920 by 2560, 0.73125 one of 1404 by 1872. */
function fourRows(k: number) {
  const n = (v: number) => Math.round(v * k);
  const at = (x: number, y: number): Point => ({x: n(x), y: n(y)});
  const size = {width: n(1920), height: n(2560)};
  const rows = ROWS.map(([t, b]) => [n(t), n(b)]);
  const [left, right] = [n(161), n(1830)];
  const strokes = rows.flatMap(([t, b]) => {
    const c = [{x: left, y: t}, {x: right, y: t}, {x: right, y: b}, {x: left, y: b}];
    return c.map((p, i): PageStroke => ({points: [p, c[(i + 1) % 4]], white: false, order: i, straight: true, widthPx: 8}));
  });
  const walls = applyPageStrokes(emptyGrid(size), strokes).walls;
  /** The template's ink, pixel by pixel. */
  const ink = (x: number, y: number) => rows.some(([t, b]) => x >= left - 4 && x < right + 4 && y >= t - 4 && y < b + 4 && (x < left + 4 || x >= right - 4 || y < t + 4 || y >= b - 4));
  const lines = pageLinesFor(walls, size, [], new Set([0, -1]), [
    {layerId: 0, name: 'Main Layer'},
    {layerId: -1, name: 'Background Layer'},
  ]);
  const page: PlanPage = {
    walls: lines.without(new Set()),
    lines,
    ink: {...size, ink},
    size,
    margin: {...sameMargins(n(88)), left: n(161), bottom: n(94), right: n(90)},
    planOn: 'outlines',
  };
  return {page, ink, at, n};
}

const taken = (a: Attempt | LineAttempt): {plan: Plan; line: LineAttempt['line']} => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return {plan: a.plan, line: (a as LineAttempt).line};
};

/** The vertical line across all four panels, and the two panels of the top row it was held by. */
function cut(k: number) {
  const made = fourRows(k);
  const sel = [made.at(1648, 435), made.at(1103, 376)];
  const added = taken(addLine(emptyPlan(made.page), [], {at: made.at(1376, 338), direction: 'sideBySide', options: OPTIONS, snap: true}));
  return {...made, sel, plan: added.plan};
}

/** The pixels in a window that the plan leaves other than the template's ink: black where there was none, or white. */
function changed(plan: Plan, ink: (x: number, y: number) => boolean, win: {left: number; top: number; right: number; bottom: number}): string[] {
  // One object for each line, made once: `hits` works out a line's answer function once for each object.
  const lines = plannedLines(planChanges(plan)).map(l => ({a: l.a, b: l.b, widthPx: l.widthPx, white: !!l.white}));
  const out: string[] = [];
  for (let y = win.top; y <= win.bottom; y++) {
    for (let x = win.left; x <= win.right; x++) {
      const over = lines.filter(l => hits(l, x, y)).pop();
      const black = over ? !over.white : ink(x, y);
      if (black !== ink(x, y)) {
        out.push((black ? 'black ' : 'white ') + x + ',' + y);
      }
    }
  }
  return out;
}

describe.each([1, 0.73125])('a line cut across four panels and re-slanted in the top one, page times %s (TASK-0169)', k => {
  it('leaves the old gap of the top row as the template had it, after a slant and after a Merge', () => {
    const {plan, sel, at, n, ink} = cut(k);
    const held = heldLineAt(plan, at(1378, 534), n(40), sel)!;
    const slanted = taken(changeLine(plan, {line: held.ref, together: sel, place: {a: at(1544, 88), b: at(1050, 654), direction: 'sideBySide'}}));
    const merged = taken(addRequest(plan, {kind: 'merge', options: OPTIONS, panels: [at(700, 375), at(1600, 375)]}));
    for (const after of [slanted.plan, merged.plan]) {
      for (const y of [88, 654]) {
        expect(changed(after, ink, {left: n(1340), top: n(y) - 12, right: n(1412), bottom: n(y) + 12}).slice(0, 5)).toEqual([]);
      }
    }
  });

  it('moves the rest of the line, also after other rows were slanted, and leaves those rows alone', () => {
    const made = cut(k);
    const {sel, at, n} = made;
    const top = heldLineAt(made.plan, at(1378, 534), n(40), sel)!;
    let plan = taken(changeLine(made.plan, {line: top.ref, together: sel, place: {a: at(1376, 88), b: at(1050, 654), direction: 'sideBySide'}})).plan;
    // Rows 2 to 4 are still one line: they are slanted together, and then row 2 alone.
    const rest = heldLineAt(plan, at(1371, 1035), n(40), sel)!;
    // Row 1 is no part of it: it starts in row 2 and ends at the foot of row 4.
    const [start, end] = wholeLine(plan, rest.ref, sel)!.ends;
    expect(Math.abs(start.y - n(694))).toBeLessThan(4);
    expect(Math.abs(end.y - n(2466))).toBeLessThan(4);
    const x = (y: number) => 1376 - 0.2786 * (y - 1296);
    const first = taken(changeLine(plan, {line: rest.ref, together: sel, grip: 'from', to: at(x(694), 694), snap: false}));
    plan = taken(changeLine(first.plan, {line: first.line, together: sel, grip: 'to', to: at(1050, 2466), snap: false})).plan;
    const two = [at(1470, 1013), at(787, 986)];
    const second = heldLineAt(plan, at(x(975) + 4, 975), n(40), two)!;
    plan = taken(changeLine(plan, {line: second.ref, together: two, place: {a: at(1050, 692), b: at(1376, 1258), direction: 'sideBySide'}})).plan;
    // The border lines of rows 1 and 2, without the number each one has in its tag.
    const above = (p: Plan) => plannedLines(planChanges(p)).filter(l => Math.max(l.a.y, l.b.y) < n(1270)).map(({part: _part, ...l}) => l);
    const low = heldLineAt(plan, at(x(1612), 1612), n(40), two)!;
    for (const [from, to] of [[1376, 1218], [1376, 1376], [1300, 1050], [1500, 1050], [700, 700], [1600, 900]]) {
      const a = taken(changeLine(plan, {line: low.ref, together: two, grip: 'from', to: at(from, 1296), snap: false}));
      const b = taken(changeLine(a.plan, {line: a.line, together: two, grip: 'to', to: at(to, 2466), snap: false}));
      expect(above(b.plan)).toEqual(above(plan));
    }
  });
});
