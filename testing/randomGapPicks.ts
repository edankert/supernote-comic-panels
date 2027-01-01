/**
 * Random plans and random picks on Gaps, checked for what every pick must keep (TASK-0220). The plans are made of a first
 * Grid or Layout, lines, Grids, moved borders, Merge, Border off and Width picks; most are then taken as a page read back,
 * with or without 1 px of reading error. No device calls.
 * @format
 */
import {LANDSCAPE_LAYOUTS, UPRIGHT_LAYOUTS, sameMargins, type SplitDirection} from '../src/layouts';
import {areaIn} from '../src/outlineChange';
import {changeHeld, heldLines} from '../src/outlineHeld';
import {addLine, addRequest, emptyPlan, planNow, pressWay, selectionAfter, type OutlineAttempt, type OutlinePlan} from '../src/outlinePlan';
import {changeSetting, pressBorderOff, settingsShown} from '../src/outlineSettings';
import {boundsOf, isSpot, type Outline} from '../src/outlineShape';
import {bordersOf} from '../src/outlineSnap';
import {pageWith, text} from './outlinePanels';

const options = {gaps: {sideBySide: 24, stacked: 24}, units: 768, penColor: 0};

function random(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (a: number, b: number) => a + Math.floor(next() * (b - a + 1));
  const any = <T>(list: readonly T[]) => list[Math.floor(next() * list.length)];
  return {next, int, any};
}
type Random = ReturnType<typeof random>;

function randomPlan(r: Random): OutlinePlan {
  const land = r.next() < 0.3;
  const size = land ? {width: 2560, height: 1920} : {width: 1920, height: 2560};
  const margin = sameMargins(120);
  let plan = emptyPlan({...pageWith([areaIn({size, margin})]), size, margin});
  const keep = (out: OutlineAttempt | undefined) => {
    plan = out?.plan ?? plan;
  };
  const step = () => {
    const {panels} = planNow(plan);
    const real = panels.filter(o => !o.area && !isSpot(o));
    const selected = real.length ? [...new Set(Array.from({length: r.int(1, 3)}, () => r.any(real).id))] : panels.map(o => o.id);
    const gap = () => r.any([12, 24, 24, 30, 48, 96]);
    const now = {...options, gaps: {sideBySide: gap(), stacked: gap()}, units: r.any([384, 768, 768, 864])};
    const k = r.next();
    if (panels[0]?.area) {
      const way = r.next() < 0.5 ? {kind: 'layout' as const, layout: r.any(land ? LANDSCAPE_LAYOUTS : UPRIGHT_LAYOUTS).id} : {kind: 'grid' as const, across: r.int(1, 5), down: r.int(1, 5)};
      keep(pressWay(plan, ['area'], way, now));
    } else if (k < 0.35) {
      const box = boundsOf(r.any(panels).corners);
      const at = {x: box.left + r.next() * (box.right - box.left), y: box.top + r.next() * (box.bottom - box.top)};
      keep(addLine(plan, r.next() < 0.3 ? [] : selected, {at, direction: r.any(['sideBySide', 'stacked'] as const), options: now, snap: r.next() < 0.5}));
    } else if (k < 0.5) {
      keep(pressWay(plan, selected, {kind: 'grid', across: r.int(1, 3), down: r.int(1, 3)}, now));
    } else if (k < 0.75) {
      const lines = heldLines(plan);
      if (lines.length) {
        const held = r.any(lines);
        const by = r.int(-90, 90);
        const moved = (p: {x: number; y: number}) => (held.direction === 'sideBySide' ? {x: p.x + by, y: p.y} : {x: p.x, y: p.y + by});
        keep(changeHeld(plan, held, r.next() < 0.5 ? {gap: r.any([12, 24, 40, 70])} : {place: {a: moved(held.ends[0]), b: moved(held.ends[1]), direction: held.direction}}));
      }
    } else if (k < 0.8) {
      keep(addRequest(plan, {kind: 'merge'}, selected));
    } else if (k < 0.9) {
      keep(pressBorderOff(plan, selected, now));
    } else {
      keep(changeSetting(plan, selected, null, {width: r.any([384, 768, 864])}, now));
    }
  };
  step();
  for (let i = r.int(0, 4); i > 0; i--) {
    step();
  }
  if (r.next() < 0.6) {
    const off = r.next() < 0.5;
    const {panels, loose} = planNow(plan);
    const read = new Map<string, number>();
    const at = (key: string, v: number) => {
      const k = key + Math.round(v * 2);
      read.set(k, read.get(k) ?? (off ? r.int(-1, 1) : 0));
      return v + (read.get(k) as number);
    };
    const list = panels.map((o, n) =>
      o.area ? o : {...o, id: 'p' + n, corners: o.corners.map(c => ({x: at('x', c.x), y: at('y', c.y)})), sides: o.sides.map(({request: _, ...side}) => side)},
    );
    plan = emptyPlan({...plan.page, panels: list, loose});
    for (let i = r.int(0, 2); i > 0; i--) {
      step();
    }
  }
  return plan;
}

const ways: SplitDirection[] = ['sideBySide', 'stacked'];
const gapsOf = (panels: Outline[], d: SplitDirection) => bordersOf(panels).filter(b => b.d === d && b.gap >= 1 && b.low.length > 0 && b.high.length > 0);
const keyOf = (b: ReturnType<typeof gapsOf>[number]) => [...b.low, ...b.high].map(s => s.panel + ':' + s.side).sort().join();
const pageOf = (plan: OutlinePlan) => planNow(plan).panels.map(text).join(' | ');

/** What was wrong with the picks on the plan of one seed; none is what every pick must give. */
export function gapPickFaults(seed: number): string[] {
  const r = random(seed);
  const plan = randomPlan(r);
  const {panels} = planNow(plan);
  if (panels[0]?.area) {
    return [];
  }
  const all = panels.map(o => o.id);
  const faults: string[] = [];
  for (let n = 0; n < 3; n++) {
    const d = r.any(ways);
    const px = r.any([12, 20, 33, 48, 60, 96]);
    const selected = n === 0 ? all : [...new Set(Array.from({length: r.int(1, 3)}, () => r.any(all)))];
    const say = (what: string) => faults.push([seed, n, d, px, selected.join(' '), what].join(' '));
    const pick = (on: OutlinePlan, ids: string[], gap: number) => changeSetting(on, ids, null, {gap: d, px: gap}, options);
    const out = pick(plan, selected, px);
    if (out.plan === plan) {
      continue;
    }
    const now = planNow(out.plan).panels;
    if (now.length !== panels.length) {
      say('panels');
    }
    if (!out.message) {
      const shown = settingsShown(out.plan, selected, null, options).gaps[d];
      if (gapsOf(now, d).some(b => !b.empty && [...b.low, ...b.high].some(s => selected.includes(s.panel)) && Math.round(b.gap) !== px)) {
        say('a gap beside them was left');
      }
      if (shown !== px && gapsOf(now, d).some(b => [...b.low, ...b.high].some(s => selected.includes(s.panel)))) {
        say('the row shows ' + shown);
      }
    }
    // A gap no selected panel touches keeps its width.
    for (const way of ways) {
      const was = new Map(gapsOf(panels, way).map(b => [keyOf(b), b]));
      for (const b of gapsOf(now, way)) {
        const before = was.get(keyOf(b));
        if (before && ![...b.low, ...b.high].some(s => selected.includes(s.panel)) && Math.abs(before.gap - b.gap) > 1) {
          say(way + ' gap of others ' + before.gap + ' to ' + b.gap);
        }
      }
    }
    if (pageOf(pick(out.plan, selected, px).plan) !== pageOf(out.plan)) {
      say('the same pick again changed the page');
    }
    if (selectionAfter(plan, out, selected).sort().join() !== [...selected].sort().join()) {
      say('selection');
    }
    const [two, direct] = [pick(out.plan, all, px + 7), pick(plan, all, px + 7)];
    if (!two.message && !direct.message && pageOf(two.plan) !== pageOf(direct.plan)) {
      say('all after a part is not one pick of all');
    }
  }
  return faults;
}
