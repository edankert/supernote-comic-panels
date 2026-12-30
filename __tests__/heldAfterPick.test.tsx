/** After a pick or a move, a line held by its place on the page is still the same pieces (TASK-0153, review fault). */

import type {Point} from '../src/geometry';
import {heldMiddle, plannedLines, removedPageLines} from '../src/edits';
import {sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag} from '../src/plan';
import {
  addLine,
  changeLine,
  changeSetting,
  emptyPlan,
  heldLineAt,
  measureOneMore,
  outlinesOf,
  planChanges,
  removeHeld,
  settingsShown,
  wholeLine,
  type HeldRef,
  type Plan,
  type PlanPage,
  type SettingChange,
  type WholeLine,
} from '../src/requests';
import {keptPanels} from '../src/shapes';
import type {SplitDirection} from '../src/layouts';

const SIZE = {width: 1920, height: 2560};
type El = {a: Point; b: Point; w: number; white: boolean; colour?: number};
const box = (l: number, t: number, r: number, b: number): El[] =>
  [
    [l, t, r, t],
    [l, b, r, b],
    [l, t, l, b],
    [r, t, r, b],
  ].map(([x0, y0, x1, y1]) => ({a: {x: x0, y: y0}, b: {x: x1, y: y1}, w: 8, white: false}));

function pageOf(els: El[]): PlanPage {
  const elements = els.map(
    (e, ref): ReadElement => ({
      ref,
      el: {layerNum: 0, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [e.a, e.b], penColor: e.white ? 254 : e.colour ?? 0, penWidth: e.w * 100}},
      points: [e.a, e.b],
      white: e.white,
      order: ref,
      straight: true,
      widthPx: e.w,
    }),
  );
  const lines = pageLinesFor(null, SIZE, elements, new Set([0]), [{layerId: 0, name: 'Main Layer'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(120), planOn: 'outlines'};
}
const open = (els: El[]): Plan => {
  const plan = emptyPlan(pageOf(els));
  outlinesOf(plan);
  return plan;
};
function drawn(els: El[], plan: Plan): El[] {
  const changes = planChanges(plan);
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  return [...els.filter((_e, i) => !gone.has(i)), ...plannedLines(changes).map(l => ({a: l.a, b: l.b, w: l.units / 100, white: !!l.white, colour: l.penColor ?? 0}))];
}
const OPTIONS = {gaps: {sideBySide: 48, stacked: 48}, units: 800, penColor: 0};

const must = <T extends {plan: Plan | null; message: string}>(a: T): T & {plan: Plan} => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a as T & {plan: Plan};
};
const panels = (plan: Plan) => {
  while (measureOneMore(plan)) {}
  return keptPanels(outlinesOf(plan)).length;
};

/** Two panels in a row (`n` 1) or four in a square (`n` 2) with the cut drawn already, and a tap on it. */
type Case = {name: string; els: El[]; at: Point; d: SplitDirection; pieces: number; panels: number};
const ROWS: [number, number][] = [
  [120, 1256],
  [1304, 2440],
];
/** A slanted cut through one row or both, made by the plugin and drawn: then read again. */
function slanted(rows: number): El[] {
  const base = ROWS.flatMap(([a, b]) => box(120, a, 1800, b));
  let plan = open(base);
  const x = (y: number) => 900 + (y - 1280) * 0.08;
  for (const [a, b] of ROWS.slice(0, rows)) {
    const y = (a + b) / 2;
    const added = must(addLine(plan, [{x: 400, y}], {at: {x: x(y), y}, direction: 'sideBySide', options: OPTIONS, snap: false}));
    plan = added.plan;
    let line: HeldRef = added.line!;
    for (const [grip, end] of [['from', a], ['to', b]] as const) {
      const done = must(changeLine(plan, {line, grip, to: {x: x(end), y: end}, snap: false}));
      [plan, line] = [done.plan, done.line];
    }
  }
  return drawn(base, plan);
}
const CASES: Case[] = [
  {name: 'upright, two pieces', d: 'sideBySide', pieces: 2, panels: 4, at: {x: 960, y: 600}, els: [...box(120, 120, 936, 1256), ...box(984, 120, 1800, 1256), ...box(120, 1304, 936, 2440), ...box(984, 1304, 1800, 2440)]},
  {name: 'level, two pieces', d: 'stacked', pieces: 2, panels: 4, at: {x: 500, y: 1280}, els: [...box(120, 120, 936, 1256), ...box(984, 120, 1800, 1256), ...box(120, 1304, 936, 2440), ...box(984, 1304, 1800, 2440)]},
  {name: 'slanted, two pieces', d: 'sideBySide', pieces: 2, panels: 4, at: {x: 900 + (688 - 1280) * 0.08, y: 688}, els: slanted(2)},
  {name: 'upright, one piece', d: 'sideBySide', pieces: 1, panels: 2, at: {x: 960, y: 600}, els: [...box(120, 120, 936, 2440), ...box(984, 120, 1800, 2440)]},
  {name: 'level, one piece', d: 'stacked', pieces: 1, panels: 2, at: {x: 500, y: 1280}, els: [...box(120, 120, 1800, 1256), ...box(120, 1304, 1800, 2440)]},
  {name: 'slanted, one piece', d: 'sideBySide', pieces: 1, panels: 3, at: {x: 900 + (688 - 1280) * 0.08, y: 688}, els: slanted(1)},
];

const piecesOf = (w: WholeLine) => w.pieces ?? [w];
const tap = (plan: Plan, c: Case) => heldLineAt(plan, c.at, 24)!.ref;
const across = (c: Case, p: Point) => (c.d === 'sideBySide' ? p.x : p.y);

describe.each(CASES)('$name', c => {
  const plan = open(c.els);
  const ref = tap(plan, c);
  const pick = (p: Plan, change: SettingChange) => must(changeSetting(p, [], ref, change, OPTIONS));
  const gap = (p: Plan, px: number) => pick(p, {gap: c.d, px});
  const state = (p: Plan) => {
    const w = wholeLine(p, ref, [])!;
    return {pieces: piecesOf(w).length, gaps: piecesOf(w).map(l => Math.round(l.gap)), middles: piecesOf(w).map(l => Math.round(across(c, heldMiddle(l))))};
  };
  const all = (v: number) => Array(c.pieces).fill(v);
  /** Move, slant and Merge on the pieces of `p`, whatever came before. */
  const moveAndMerge = (p: Plan) => {
    const before = state(p);
    const moved = must(changeLine(p, {line: ref, together: [], nudge: 'across', by: 1}));
    const now = wholeLine(moved.plan, moved.line!, [])!;
    expect(piecesOf(now)).toHaveLength(c.pieces);
    expect(piecesOf(now).map(l => Math.round(across(c, heldMiddle(l))))).not.toEqual(before.middles);
    expect(piecesOf(now).map(l => Math.round(l.gap))).toEqual(before.gaps);
    const turned = must(changeLine(p, {line: ref, together: [], nudge: 'angle', by: 1}));
    const slant = wholeLine(turned.plan, turned.line!, [])!;
    expect(piecesOf(slant)).toHaveLength(c.pieces);
    expect(piecesOf(slant).map(l => Math.round(l.gap))).toEqual(before.gaps);
    const merged = must(removeHeld(p, ref, OPTIONS, []));
    expect(panels(merged.plan)).toBe(panels(p) - c.pieces);
  };

  it('holds as many pieces after a Gap pick, which move and Merge', () => {
    const q = gap(plan, 72).plan;
    expect(state(q)).toEqual({...state(plan), gaps: all(72)});
    expect(panels(q)).toBe(c.panels);
    expect(settingsShown(q, [], wholeLine(q, ref, [])!.ref, OPTIONS).gaps[c.d]).toBe(72);
    moveAndMerge(q);
  });

  it('takes a second Gap pick on the same pieces, and each press is one step back', () => {
    const q = gap(plan, 72).plan;
    const r = gap(q, 36).plan;
    expect(state(r)).toEqual({...state(plan), gaps: all(36)});
    expect(panels(r)).toBe(c.panels);
    moveAndMerge(r);
    // Undo goes back to the plan before the press: the first pick, then the page.
    expect(state(q).gaps).toEqual(all(72));
    expect(state(plan).gaps).toEqual(all(48));
  });

  it('keeps the pieces after a Width and a Colour pick', () => {
    for (const change of [{width: 1600}, {colour: 157}] as const) {
      const q = pick(plan, change).plan;
      expect(q).not.toBe(plan);
      const shown = settingsShown(q, [], wholeLine(q, ref, [])!.ref, OPTIONS);
      expect('width' in change ? shown.width : shown.colour).toBe('width' in change ? 1600 : 157);
      const r = gap(q, 72).plan;
      expect(state(r)).toEqual({...state(plan), gaps: all(72)});
      moveAndMerge(r);
    }
  });

  it('holds the same pieces after a move, then takes a Gap pick', () => {
    const moved = must(changeLine(plan, {line: ref, together: [], nudge: 'across', by: 1}));
    const q = must(changeSetting(moved.plan, [], moved.line!, {gap: c.d, px: 72}, OPTIONS)).plan;
    const w = wholeLine(q, moved.line!, [])!;
    expect(piecesOf(w)).toHaveLength(c.pieces);
    expect(piecesOf(w).map(l => Math.round(l.gap))).toEqual(all(72));
    expect(panels(q)).toBe(c.panels);
    must(changeLine(q, {line: moved.line!, together: [], nudge: 'across', by: 1}));
    must(removeHeld(q, moved.line!, OPTIONS, []));
  });
});
