/**
 * The random presses of `randomPlans.ts` and `outlineCases.ts` made on the plan on outlines, and what each press left, as short
 * text (TASK-0217). `__tests__/outlineFixed.test.ts` compares that text with `testing/fixed/outlinePresses.json`, which was
 * recorded from the plugin's code on 2027-01-01, while the older planner it had been checked against was still there. The
 * record says "as on that day", not "as a second planner works it out". Record again, only when a change of behaviour is
 * meant: `RECORD_FIXED=1 npx jest outlineFixed`, and read the differences in git.
 */
import type {LineOptions} from '../src/edits';
import type {Point} from '../src/geometry';
import {addLine, addRequest, emptyPlan, panelAt, planNow, pressed, pressWay, selectionAfter, undoPress, type OutlineAttempt, type OutlinePlan, type OutlineStore} from '../src/outlinePlan';
import {changeHeld, heldAt, heldLines, removeHeld, type HeldBorder} from '../src/outlineHeld';
import {readOutlines} from '../src/outlineRead';
import {changeSetting, pressBorderOff} from '../src/outlineSettings';
import {sideOf, widthOf, type Outline} from '../src/outlineShape';
import {BORDER_PEN_COLOR} from '../src/plan';
import {shapedCase, turnedCase} from './outlineCases';
import {pageFor} from './outlinePages';
import {text} from './outlinePanels';
import {randomCase, type Case, type Press} from './randomPlans';

/**
 * A case with one width and colour, those of the page's own lines, and no loose line in a panel, so more of the presses
 * change something.
 */
export function plainCase(c: Case, gaps = true): Case {
  const gap = (px: number) => (px || !gaps ? px : 16);
  const presses = c.presses
    .filter(p => p.do !== 'setting' || 'gap' in p.change)
    .map(p => ('options' in p ? {...p, options: {...p.options, units: 576, penColor: BORDER_PEN_COLOR, gaps: {sideBySide: gap(p.options.gaps.sideBySide), stacked: gap(p.options.gaps.stacked)}}} : p))
    .map(p => (p.do === 'setting' && 'gap' in p.change ? {...p, change: {...p.change, px: gap(p.change.px)}} : p));
  return {...c, page: {...c.page, loose: null}, presses};
}

/** True when two panels of the page share a border: they have a corner in common. */
export const hasSharedBorders = (c: Case): boolean => {
  const all = c.page.panels.flat().map(p => p.x + ',' + p.y);
  return new Set(all).size < all.length;
};

const upTo = (n: number) => Array.from({length: n}, (_x, i) => i + 1);

/** Every case, by name, made only when asked for. */
export const CASES: {name: string; make: () => Case}[] = [
  ...upTo(120)
    .filter(seed => !hasSharedBorders(randomCase(seed)))
    .map(seed => ({name: 'gaps ' + seed, make: () => plainCase(randomCase(seed), true)})),
  ...upTo(45).map(seed => ({name: 'shared ' + seed, make: () => plainCase(randomCase(seed), false)})),
  ...upTo(60).map(seed => ({name: 'any ' + seed, make: () => randomCase(seed)})),
  ...(['runs', 'edges', 'L'] as const).flatMap(way =>
    upTo(12).flatMap(seed => [
      {name: way + ' ' + seed, make: (): Case => plainCase(shapedCase(seed, way), true)},
      {name: way + ' ' + seed + ' turned', make: (): Case => turnedCase(plainCase(shapedCase(seed, way), true))},
    ]),
  ),
];

type State = {now: OutlineStore<string[]>; selected: string[]};
type Turn = {state: State; message: string; changed: boolean; held?: string};

const round = (v: number) => Math.round(v * 10) / 10 || 0;
const at = (p: Point) => round(p.x) + ',' + round(p.y);

function panelText(o: Outline): string {
  const sides = o.sides.map(s => s.state[0] + (s.state === 'drawn' ? widthOf(s) + ':' + s.penColor + s.by[0] : '')).join(' ');
  const ink = o.ink ? ' ink ' + o.ink.map(r => [r.left, r.top, r.right, r.bottom].map(round).join(',')).join(' ') : '';
  return text(o) + ' | ' + sides + (o.area ? ' area' : '') + (o.open ? ' open' : '') + ink;
}

const heldText = (h: HeldBorder): string => h.direction[0] + ' ' + h.ends.map(at).join(' ') + ' gap ' + round(h.gap) + ' pieces ' + h.pieces.length + (h.outer ? ' outer' : '') + (h.atEdge ? ' edge' : '') + (h.blocked ? ' ' + h.blocked : '');

/** Places where a border can be held: the middles of the lines that can be held and of the panels' sides. */
function places(plan: OutlinePlan): Point[] {
  const out = heldLines(plan).map(h => ({x: (h.ends[0].x + h.ends[1].x) / 2, y: (h.ends[0].y + h.ends[1].y) / 2}));
  for (const o of planNow(plan).panels) {
    o.corners.forEach((_c, i) => {
      const [c, d] = sideOf(o, i);
      const length = Math.hypot(d.x - c.x, d.y - c.y) || 1;
      out.push({x: (c.x + d.x) / 2 + ((d.y - c.y) / length) * 6, y: (c.y + d.y) / 2 - ((d.x - c.x) / length) * 6});
    });
  }
  return out.map(p => ({x: Math.round(p.x), y: Math.round(p.y)}));
}

/** A place on a line that can be held where a tap holds a line of its direction. */
function onLine(plan: OutlinePlan, pick: number): Point | undefined {
  const lines = heldLines(plan);
  const line = lines[Math.floor(pick * lines.length)];
  if (!line) {
    return undefined;
  }
  const along = (t: number) => ({x: Math.round(line.ends[0].x + (line.ends[1].x - line.ends[0].x) * t), y: Math.round(line.ends[0].y + (line.ends[1].y - line.ends[0].y) * t)});
  return [0.5, 0.35, 0.65, 0.2, 0.8].map(along).find(p => heldAt(plan, p)?.direction === line.direction);
}


function turn(state: State, p: Press): Turn {
  const next = state.now.plan;
  const none = (held?: string): Turn => ({state, message: '', changed: false, held});
  const done = (b: OutlineAttempt, ids: string[], held?: string): Turn => {
    const changed = b.plan !== next;
    const to = changed ? {selected: selectionAfter(next, b, ids), now: pressed(state.now, b.plan, ids)} : {...state, selected: ids};
    return {state: to, message: b.message, changed, held};
  };
  const choose = (taps: Point[]): string[] => [...new Set(taps.flatMap(q => panelAt(next, q)?.id ?? []))];
  const hold = (where: Point | undefined, h: {then: 'move' | 'slant' | 'remove' | 'nudge' | 'width' | 'gap'; grip: 'from' | 'to'; by: number; snap: boolean; options: LineOptions}, selected: string[]): Turn => {
    const now = where ? heldAt(next, where, selected) : null;
    if (!now) {
      return none('nothing held');
    }
    const held = heldText(now);
    if (h.then === 'remove') {
      return now.outer ? none(held) : done(removeHeld(next, now), [], held);
    }
    if (h.then === 'width' || h.then === 'gap') {
      const px = h.options.gaps[now.direction];
      const change = h.then === 'width' ? {width: h.options.units} : {gap: now.direction, px: Math.abs(px - now.gap) > 4 ? px : now.gap > 24 ? 16 : 48};
      return done(changeSetting(next, selected, now, change, h.options), selected, held);
    }
    if (h.then === 'nudge') {
      return done(changeHeld(next, now, {nudge: h.grip, by: h.by < 0 ? -1 : 1}), selected, held);
    }
    const grip = h.then === 'move' ? 'middle' : h.grip;
    const from = grip === 'middle' ? {x: (now.ends[0].x + now.ends[1].x) / 2, y: (now.ends[0].y + now.ends[1].y) / 2} : now.ends[grip === 'from' ? 0 : 1];
    const to = now.direction === 'sideBySide' ? {x: from.x + h.by, y: from.y} : {x: from.x, y: from.y + h.by};
    return done(changeHeld(next, now, {grip, to, snap: h.snap}), selected, held);
  };
  switch (p.do) {
    case 'line': {
      const ids = choose(p.select);
      return done(addLine(next, ids, {at: p.at, direction: p.direction, options: p.options, snap: p.snap}), ids);
    }
    case 'grid':
    case 'layout': {
      const ids = choose(p.select);
      const way = p.do === 'grid' ? {kind: 'grid' as const, across: p.across, down: p.down} : {kind: 'layout' as const, layout: p.layout};
      return done(pressWay(next, ids, way, p.options), ids);
    }
    case 'merge': {
      const ids = choose(p.select);
      return done(addRequest(next, {kind: 'merge'}, ids), ids);
    }
    case 'remove': {
      const ids = choose(p.select);
      return done(addRequest(next, {kind: 'remove'}, ids), ids);
    }
    case 'clear': {
      const ids = choose(p.select);
      return done(addRequest(next, {kind: 'clear', layerIds: [1], across: 'keep', counts: ids.map((_x, i) => i + 1)}, ids), ids);
    }
    case 'off': {
      const ids = choose(p.select);
      return done(pressBorderOff(next, ids, p.options), ids);
    }
    case 'setting': {
      const ids = choose(p.select);
      return done(changeSetting(next, ids, null, p.change, p.options), ids);
    }
    case 'start':
      return done(addRequest(next, {kind: 'start'}, []), state.selected);
    case 'undo': {
      const back = undoPress(state.now, state.selected);
      return back ? {state: {now: back.store, selected: back.view}, message: '', changed: true} : none();
    }
    case 'earlier':
      return p.then === 'remove' ? none() : hold(onLine(next, p.pick), {then: 'move', grip: 'from', by: p.by, snap: false, options: p.options}, state.selected);
    case 'hold': {
      const list = places(next);
      return hold(list[Math.floor(p.pick * list.length)], p, state.selected);
    }
    case 'part': {
      const several = heldLines(next).filter(h => h.pieces.length > 1);
      const whole = several[Math.floor(p.pick * several.length)];
      const piece = whole?.pieces[Math.floor(p.piece * whole.pieces.length)];
      if (!piece) {
        return none();
      }
      const ids = [...new Set([...piece.low, ...piece.high].map(s => s.panel))];
      const middle = {x: (piece.line[0].x + piece.line[1].x) / 2, y: (piece.line[0].y + piece.line[1].y) / 2};
      return hold(middle, {...p, then: p.then === 'merge' ? 'remove' : p.then}, planNow(next).panels.filter(o => ids.includes(o.id)).map(o => o.id));
    }
  }
}

/** What a case leaves: the panels as texts, each kept once, and for the opening and each press which of them there are. */
export type Run = {panels: string[]; presses: string[]};

export function runCase(c: Case): Run {
  const page = pageFor(c.page);
  let state: State = {now: {plan: emptyPlan(readOutlines({...page, gaps: undefined})), undo: [], redo: []}, selected: []};
  const panels: string[] = [];
  const indexOf = (s: string) => (panels.indexOf(s) + 1 || panels.push(s)) - 1;
  const pageText = () => {
    const plan = state.now.plan;
    const now = planNow(plan);
    const loose = now.loose.map(l => at(l.a) + ' ' + at(l.b) + ' ' + l.units).join(';');
    const picked = now.panels.flatMap((o, i) => (state.selected.includes(o.id) ? [i] : []));
    return now.panels.map(o => indexOf(panelText(o))).join(',') + (picked.length ? ' sel ' + picked.join(',') : '') + (loose ? ' loose ' + loose : '');
  };
  const presses = [pageText()];
  for (const p of c.presses) {
    const t = turn(state, p);
    state = t.state;
    const name = p.do + ('then' in p ? ' ' + p.then : '');
    presses.push(name + (t.held ? ' [' + t.held + ']' : '') + (t.changed ? ' changed' : '') + (t.message ? ' "' + t.message + '"' : '') + ' => ' + pageText());
  }
  return {panels, presses};
}
