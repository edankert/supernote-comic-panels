/**
 * The plan on outlines beside the plan the plugin has today (TASK-0199): the random presses of `randomPlans.ts` made on both,
 * and after each press the panels, their borders, the sentence and the held line compared. The first thing that differs is
 * the answer for a seed.
 */
import {heldMiddle, plannedLines, removedPageLines, type LineOptions, type OwnLine} from '../src/edits';
import type {Point} from '../src/geometry';
import {addLine, addRequest, emptyPlan, middleIn, panelAt, planNow, pressed, pressWay, selectionAfter, undoPress, type OutlineAttempt, type OutlinePlan, type OutlineStore} from '../src/outlinePlan';
import {changeHeld, heldAt, heldLines, removeHeld, type HeldBorder} from '../src/outlineHeld';
import {readOutlines} from '../src/outlineRead';
import {changeSetting, pressBorderOff} from '../src/outlineSettings';
import {areaOf, distanceTo, inPanel, inside, isSpot, sideOf, widthOf, type Outline} from '../src/outlineShape';
import {fourMiddles} from '../src/measureSides';
import {penShift} from '../src/panel-picture';
import {BORDER_PEN_COLOR, LINE_REACH_PX, MERGE_SLANTED_GAP_MESSAGE, MOVE_SLANTED_SIDE_MESSAGE, OUTER_SLANT_SIDES_MESSAGE, PAIR_NOT_FOUR_MESSAGE, SLANTED_NOT_OWN_MESSAGE} from '../src/plan';
import * as old from '../src/requests';
import type {Plan, PlanPage, PlanStore} from '../src/requests';
import {pageFor} from './outlinePages';
import type {Case, Press} from './randomPlans';

/** Corners and widths may differ by the pixel the old plan rounds by. */
export const NEAR_PX = 2.5;

/** `measured`: this side's width was read from cells and ink, so ink of a border beside it can be in it. */
type Drawn = {corners: Point[] | null; widths: number[]; measured: boolean[]; colours: number[]; area: number; middle: Point};

type Side = {a: Point; b: Point; width: number; colour: number};

/** The line that draws a side: the last one that lies along its middle half within the 4 px cells it was read on. */
function drawnAlong(m: Side, lines: {a: Point; b: Point; widthPx: number; penColor: number}[]): Side | null {
  const at = (t: number) => ({x: m.a.x + (m.b.x - m.a.x) * t, y: m.a.y + (m.b.y - m.a.y) * t});
  const hit = [...lines].reverse().find(l => {
    const o = penShift(l.widthPx);
    const [a, b] = [{x: l.a.x + o, y: l.a.y + o}, {x: l.b.x + o, y: l.b.y + o}];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return [0.25, 0.5, 0.75].every(t => {
      const p = at(t);
      const along = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length;
      return along > -8 && along < length + 8 && Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / length < 7;
    });
  });
  const o = hit ? penShift(hit.widthPx) : 0;
  return hit ? {a: {x: hit.a.x + o, y: hit.a.y + o}, b: {x: hit.b.x + o, y: hit.b.y + o}, width: hit.widthPx, colour: hit.penColor} : null;
}

/** The panels of the old plan as Draw reads them from it. */
function oldPanels(plan: Plan): Drawn[] {
  const changes = old.planChanges(plan);
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  const page = plan.page.lines;
  const own = [...(page?.lines ?? []), ...(page?.slanted ?? [])].filter((l: OwnLine) => l.kind === 'page' && !gone.has(l.ref));
  const lines = [...own, ...plannedLines(changes)].filter(l => !l.white).map(l => ({a: l.a, b: l.b, widthPx: l.widthPx, penColor: l.penColor ?? BORDER_PEN_COLOR}));
  return old
    .panelsAfter(plan)
    .filter(k => k.bounds.right - k.bounds.left >= 24 && k.bounds.bottom - k.bounds.top >= 24)
    .map(k => {
      // The cells give a border's width only to 4 px, so a side takes the line drawn along it.
      const read = fourMiddles(k, lines, plan.page.ink ?? null);
      const along = read?.map(m => drawnAlong(m, lines));
      const middles = read?.map((m, i) => along?.[i] ?? m) ?? null;
      const cells = k.found.rects.reduce((s, r) => s + (r.right - r.left) * (r.bottom - r.top), 0);
      const big = k.found.rects.reduce((b, r) => ((r.right - r.left) * (r.bottom - r.top) > (b.right - b.left) * (b.bottom - b.top) ? r : b));
      const middle = {x: (big.left + big.right) / 2, y: (big.top + big.bottom) / 2};
      if (!middles) {
        return {corners: null, widths: [], measured: [], colours: [], area: cells, middle};
      }
      const corners = middles.map((m, i) => {
        const p = middles[(i + 3) % 4];
        const [dx, dy, ex, ey] = [p.b.x - p.a.x, p.b.y - p.a.y, m.b.x - m.a.x, m.b.y - m.a.y];
        const t = ((m.a.x - p.a.x) * ey - (m.a.y - p.a.y) * ex) / (dx * ey - dy * ex);
        return {x: p.a.x + dx * t, y: p.a.y + dy * t};
      });
      return {corners, widths: middles.map(m => m.width), measured: middles.map((_m, i) => !along?.[i]), colours: middles.map(m => m.colour), area: areaOf(corners), middle};
    });
}

const short = (ps: Point[]) => ps.map(p => Math.round(p.x * 10) / 10 + ',' + Math.round(p.y * 10) / 10).join(' ');

/** A panel the 4 px cells of the old plan may not see: its smallest room inside is little over the 24 px a panel needs. */
const isNarrow = (o: Outline) => o.sides.some((s, i) => o.corners.length === 4 && widthBetween(o, i) - (widthOf(s) + widthOf(o.sides[(i + 2) % 4])) / 2 < 34);
const widthBetween = (o: Outline, i: number) => Math.min(...[0, 1].map(k => distanceTo(sideOf(o, i), o.corners[(i + 2 + k) % 4])));

/** True when a panel's middle lies in a shape. */
const insideShape = (corners: Point[], o: Outline) => inside(corners, middleIn(o));

/** What differs between the panels of the two plans, or null. */
function panelDifference(plan: Plan, next: OutlinePlan): string | null {
  const was = oldPanels(plan);
  const all = planNow(next).panels;
  const real = all.filter(o => !o.area && o.sides.every(s => s.state !== 'off'));
  const free = [...real];
  for (const p of was) {
    const at = free.findIndex(o => inPanel(o, p.middle));
    if (at < 0) {
      return 'only the old plan has a panel at ' + short([p.middle]) + ': ' + (p.corners ? short(p.corners) : 'area ' + p.area);
    }
    const [o] = free.splice(at, 1);
    if (!p.corners || o.corners.length !== 4) {
      const inner = areaOf(o.corners) - o.corners.reduce((s, c, i) => s + (Math.hypot(o.corners[(i + 1) % o.corners.length].x - c.x, o.corners[(i + 1) % o.corners.length].y - c.y) * widthOf(o.sides[i])) / 2, 0);
      const around = o.corners.reduce((s, c, i) => s + Math.hypot(o.corners[(i + 1) % o.corners.length].x - c.x, o.corners[(i + 1) % o.corners.length].y - c.y), 0);
      if (!p.corners !== (o.corners.length !== 4) || Math.abs(inner - p.area) > around * 4) {
        return 'shape: old ' + (p.corners ? short(p.corners) : 'area ' + p.area) + ', new ' + short(o.corners) + ' area ' + Math.round(inner);
      }
      continue;
    }
    const off = Math.max(...p.corners.map((c, i) => Math.hypot(c.x - o.corners[i].x, c.y - o.corners[i].y)));
    if (off > NEAR_PX) {
      return 'corners ' + off.toFixed(1) + ' px apart: old ' + short(p.corners) + ', new ' + short(o.corners);
    }
    const widths = o.sides.map(widthOf);
    if (widths.some((w, i) => Math.abs(w - p.widths[i]) > (p.measured[i] ? 6 : 1))) {
      return 'widths: old ' + p.widths.join() + ', new ' + widths.join() + ' at ' + short([p.middle]);
    }
    if (o.sides.some((s, i) => s.state === 'drawn' && s.penColor !== p.colours[i])) {
      return 'colours: old ' + p.colours.join() + ', new ' + o.sides.map(s => s.penColor).join() + ' at ' + short([p.middle]);
    }
  }
  if (free.length) {
    return 'only the new plan has a panel: ' + short(free[0].corners);
  }
  // The old plan can go on keeping a place whose borders came back and which was then split; the panels there say it is gone.
  const kept = old.shapesToMark(plan).filter(k => !real.some(o => insideShape(k.corners, o)));
  // The old plan keeps no place of another shape, such as an L; on outlines it can come back (outlinePlan.test).
  const spots = all.filter(o => o.corners.length === 4 && !o.open && !o.area && o.sides.some(s => s.state === 'off'));
  const alike = kept.length === spots.length && kept.every(k => spots.some(o => k.corners.every((c, i) => Math.hypot(c.x - o.corners[i].x, c.y - o.corners[i].y) <= NEAR_PX)));
  return alike ? null : 'empty places: old ' + kept.map(k => short(k.corners)).join(' | ') + ', new ' + spots.map(o => short(o.corners)).join(' | ');
}

type State = {bare: PlanPage; was: PlanStore; now: OutlineStore<string[]>; oldSelected: Point[]; selected: string[]};
type Turn = {state: State; oldMessage: string | null; newMessage: string | null; oldChanged: boolean; newChanged: boolean; note?: string; skip?: string};

/** Places where a border can be held: the middles of the old plan's lines and of the sides of its panels. */
function places(plan: Plan): Point[] {
  const out = old.heldLines(plan).map(heldMiddle);
  for (const {corners} of oldPanels(plan)) {
    corners?.forEach((c, i) => {
      const d = corners[(i + 1) % 4];
      const length = Math.hypot(d.x - c.x, d.y - c.y);
      out.push({x: (c.x + d.x) / 2 + ((d.y - c.y) / length) * 6, y: (c.y + d.y) / 2 - ((d.x - c.x) / length) * 6});
    });
  }
  return out.map(p => ({x: Math.round(p.x), y: Math.round(p.y)}));
}

function heldDifference(was: old.WholeLine | null, now: HeldBorder | null): string | null {
  if (!was || !now) {
    return !was === !now ? null : 'held: ' + (was ? 'only the old plan holds ' + short(was.ends) : 'only the new plan holds ' + short((now as HeldBorder).ends));
  }
  if (was.direction !== now.direction) {
    return 'held: old ' + short(was.ends) + ', new ' + short(now.ends);
  }
  const off = Math.max(...was.ends.map((p, i) => Math.hypot(p.x - now.ends[i].x, p.y - now.ends[i].y)));
  return off > 14 ? 'held ends ' + off.toFixed(1) + ' px apart: old ' + short(was.ends) + ', new ' + short(now.ends) : null;
}

/** A place on a planned line where both plans hold the same way: not where it crosses another. */
function onLine(plan: Plan, next: OutlinePlan, pick: number): Point | undefined {
  const lines = old.heldLines(plan);
  const line = lines[Math.floor(pick * lines.length)];
  const at = (t: number) => ({x: Math.round(line.ends[0].x + (line.ends[1].x - line.ends[0].x) * t), y: Math.round(line.ends[0].y + (line.ends[1].y - line.ends[0].y) * t)});
  // Right between two rows, or where it crosses another, a tap can mean either.
  const {panels} = planNow(next);
  const besidePanels = (p: Point) => [-1, 1].every(s => [12, 30, 60].some(v => panels.some(o => inPanel(o, line.direction === 'sideBySide' ? {x: p.x + s * v, y: p.y} : {x: p.x, y: p.y + s * v}))));
  const alike = (p: Point) => besidePanels(p) && old.heldLineAt(plan, p, LINE_REACH_PX, [])?.direction === heldAt(next, p)?.direction;
  return line && [0.5, 0.35, 0.65, 0.2, 0.8].map(at).find(alike);
}

/** One press on both plans. */
function turn(state: State, p: Press): Turn {
  const plan = state.was.plan;
  const next = state.now.plan;
  const done = (a: {plan: Plan | null; message: string; selection?: Point[]}, b: OutlineAttempt, points: Point[], ids: string[], note?: string | null): Turn => {
    const [oldChanged, newChanged] = [!!a.plan && a.plan !== plan, b.plan !== next];
    const to = {...state, oldSelected: points, selected: ids};
    if (oldChanged && a.plan) {
      to.oldSelected = a.selection ?? old.keptSelection(plan, a.plan, points);
      to.was = old.pressed(state.was, a.plan, {selection: points, ticks: {template: true, layers: new Set([1])} as never});
    }
    if (newChanged) {
      to.selected = selectionAfter(next, b, ids);
      to.now = pressed(state.now, b.plan, ids);
    }
    return {state: to, oldMessage: a.message, newMessage: b.message, oldChanged, newChanged, ...(note ? {note} : {})};
  };
  // On a border and right beside it the old plan goes by the nearest empty 4 px cell, so a tap there can mean either side.
  const sure = (q: Point) => planNow(next).panels.every(o => o.sides.every((_s, i) => distanceTo(sideOf(o, i), q) > 9));
  const choose = (taps: Point[]): [Point[], string[]] => {
    // A gap closed all round is a panel to the old plan; the panels themselves are compared after every press.
    const points = taps.filter(q => sure(q) && (old.panelsAt(plan, [q]).length > 0) === !!panelAt(next, q));
    const ids = [...new Set(points.flatMap(q => (panelAt(next, q) ? [(panelAt(next, q) as Outline).id] : [])))];
    return [old.panelsAt(plan, points).map(x => x.point), ids];
  };
  /** An old press with the selection the page takes after it. */
  const asked = (a: old.Attempt) => (a.plan ? {...a, selection: old.selectionAfter(a.plan)} : a);
  const none = (note?: string | null): Turn => ({state, oldMessage: null, newMessage: null, oldChanged: false, newChanged: false, ...(note ? {note} : {})});
  switch (p.do) {
    case 'line': {
      const [points, ids] = choose(p.select);
      // With no closed panel on the page and none selected, the old plan cuts the area inside the margins.
      if (!ids.length && planNow(next).panels.every(o => !o.area && isSpot(o))) {
        return none();
      }
      return done(old.addLine(plan, points, {at: p.at, direction: p.direction, options: p.options, snap: p.snap}), addLine(next, ids, {at: p.at, direction: p.direction, options: p.options, snap: p.snap}), points, ids, points.length !== ids.length ? 'selected: old ' + points.length + ', new ' + ids.length : null);
    }
    case 'grid':
    case 'layout': {
      const [points, ids] = choose(p.select);
      if (p.do === 'layout' && !old.layoutInPlace(plan, points)) {
        const a: Omit<ReturnType<typeof old.replaceWithLayout>, 'before'> & {before?: unknown} = old.replaceWithLayout(plan, state.bare, plan.page.lines, p.layout, p.options, points);
        delete a.before;
        return done(a, pressWay(next, ids, {kind: 'layout', layout: p.layout}, p.options), points, ids);
      }
      const way = p.do === 'grid' ? {kind: 'grid' as const, across: p.across, down: p.down} : {kind: 'layout' as const, layout: p.layout};
      return done(old.pressWay(plan, points, way, p.options), pressWay(next, ids, way, p.options), points, ids);
    }
    case 'merge': {
      const [points, ids] = choose(p.select);
      if (ids.some(id => planNow(next).panels.some(o => o.id === id && isSpot(o)))) {
        return none();
      }
      return done(asked(old.addRequest(plan, {kind: 'merge', options: p.options, panels: points})), addRequest(next, {kind: 'merge'}, ids), points, ids);
    }
    case 'remove': {
      const [points, ids] = choose(p.select);
      return done({...old.addRequest(plan, {kind: 'remove', panels: points}), selection: points}, addRequest(next, {kind: 'remove'}, ids), points, ids);
    }
    case 'clear': {
      const [points, ids] = choose(p.select);
      return done(asked(old.addRequest(plan, {kind: 'clear', layerIds: [1], across: 'keep', counts: points.map((_x, i) => i + 1), panels: points})), addRequest(next, {kind: 'clear', layerIds: [1], across: 'keep', counts: ids.map((_x, i) => i + 1)}, ids), points, ids);
    }
    case 'off': {
      const [points, ids] = choose(p.select);
      const draft = old.borderOffDraft(old.panelsAt(plan, points), p.options) ?? {kind: 'remove' as const, panels: points};
      return done({...old.addRequest(plan, draft), selection: points}, pressBorderOff(next, ids, p.options), points, ids);
    }
    case 'setting': {
      const [points, ids] = choose(p.select);
      return done(old.changeSetting(plan, points, null, p.change, p.options), changeSetting(next, ids, null, p.change, p.options), points, ids);
    }
    case 'start':
      return done(asked(old.addRequest(old.withPage(plan, state.bare), {kind: 'start', lines: plan.page.lines, panels: []})), addRequest(next, {kind: 'start'}, []), state.oldSelected, state.selected);
    case 'undo': {
      const a = old.undoPress(state.was);
      const b = undoPress(state.now, state.selected);
      if (!a || !b) {
        return none();
      }
      return {...none(), oldChanged: true, newChanged: true, state: {...state, was: a.store, now: b.store, oldSelected: a.view.selection, selected: b.view}};
    }
    case 'earlier':
      if (p.then === 'remove') {
        // The page has no press that takes out any earlier request.
        return none();
      }
      return hold(state, onLine(plan, next, p.pick), {then: 'move', grip: 'from', by: p.by, snap: false, options: p.options}, done, none);
    case 'hold': {
      const list = places(plan);
      return hold(state, list[Math.floor(p.pick * list.length)], p, done, none);
    }
    case 'part': {
      const several = heldLines(next).filter(h => h.pieces.length > 1);
      const whole = several[Math.floor(p.pick * several.length)];
      const piece = whole?.pieces[Math.floor(p.piece * whole.pieces.length)];
      if (!piece) {
        return none();
      }
      const ids = [...new Set([...piece.low, ...piece.high].map(s => s.panel))];
      const points = planNow(next).panels.filter(o => ids.includes(o.id)).map(o => ({x: o.corners.reduce((s, c) => s + c.x / 4, 0), y: o.corners.reduce((s, c) => s + c.y / 4, 0)}));
      const at = {x: (piece.line[0].x + piece.line[1].x) / 2, y: (piece.line[0].y + piece.line[1].y) / 2};
      const then = p.then === 'merge' ? 'remove' : p.then;
      return hold({...state, oldSelected: old.panelsAt(plan, points).map(x => x.point), selected: ids}, at, {...p, then}, done, none);
    }
  }
}

type Hold = {then: 'move' | 'slant' | 'remove' | 'nudge' | 'width' | 'gap'; grip: 'from' | 'to'; by: number; snap: boolean; options: LineOptions};

function hold(state: State, at: Point | undefined, p: Hold, done: (a: old.Attempt, b: OutlineAttempt, points: Point[], ids: string[], note?: string | null) => Turn, none: (note?: string | null) => Turn): Turn {
  const plan = state.was.plan;
  const next = state.now.plan;
  const tapped = at ? old.heldLineAt(plan, at, LINE_REACH_PX, state.oldSelected) : null;
  const was = tapped && old.wholeLine(plan, tapped.ref, state.oldSelected);
  const now = at ? heldAt(next, at, state.selected) : null;
  const note = heldDifference(was, now);
  if (!was || !now || !tapped) {
    return none(note);
  }
  if (p.then === 'remove') {
    const outer = [old.isOuterBorder(plan, tapped.ref), now.outer];
    if (outer[0] || outer[1]) {
      return none(outer[0] === outer[1] ? null : 'outer: old ' + outer[0] + ', new ' + outer[1]);
    }
    return done(old.removeHeld(plan, tapped.ref, p.options, state.oldSelected), removeHeld(next, now), [], [], note);
  }
  if (p.then === 'width' || p.then === 'gap') {
    const px = p.options.gaps[was.direction];
    const change = p.then === 'width' ? {width: p.options.units} : {gap: was.direction, px: Math.abs(px - was.gap) > 4 ? px : was.gap > 24 ? 16 : 48};
    return done(old.changeSetting(plan, state.oldSelected, tapped.ref, change, p.options), changeSetting(next, state.selected, now, change, p.options), state.oldSelected, state.selected, note);
  }
  const upright = was.direction === 'sideBySide';
  const shift = (q: Point): Point => (upright ? {x: q.x + p.by, y: q.y} : {x: q.x, y: q.y + p.by});
  if (p.then === 'nudge') {
    const by = p.by < 0 ? -1 : 1;
    return done(old.changeLine(plan, {line: tapped.ref, nudge: p.grip, by, together: state.oldSelected}), changeHeld(next, now, {nudge: p.grip, by}), state.oldSelected, state.selected, note);
  }
  const grip = p.then === 'move' ? 'middle' : p.grip;
  const from = (h: {ends: [Point, Point]}) => (grip === 'middle' ? {x: (h.ends[0].x + h.ends[1].x) / 2, y: (h.ends[0].y + h.ends[1].y) / 2} : h.ends[grip === 'from' ? 0 : 1]);
  return done(old.changeLine(plan, {line: tapped.ref, grip, to: shift(from(was)), snap: p.snap, together: state.oldSelected}), changeHeld(next, now, {grip, to: shift(from(now)), snap: p.snap}), state.oldSelected, state.selected, note);
}

/** Both plans go on with the panels the old one keeps selected, so one other rule for that does not hide the rest of a case. */
function withSameSelection(state: State): State {
  const ids = [...new Set(state.oldSelected.flatMap(p => panelAt(state.now.plan, p)?.id ?? []))];
  if (!ids.length && state.selected.length) {
    // The old plan loses the panels a moved border belongs to when it cannot find them again.
    const points = planNow(state.now.plan).panels.filter(o => state.selected.includes(o.id)).map(middleIn);
    selections.count++;
    return {...state, oldSelected: old.panelsAt(state.was.plan, points).map(x => x.point)};
  }
  if (ids.length !== state.selected.length || ids.some(id => !state.selected.includes(id))) {
    selections.count++;
  }
  return {...state, selected: ids};
}

/** Where the two plans hold a border by other ends, by what differs. What the press does is still compared. */
export const helds = new Map<string, string>();

/** How often the two plans kept other panels selected. */
export const selections = {count: 0};

/** Refusals of the old plan that only its way of working needed: the new one does these. */
const ALLOWED_NOW = [OUTER_SLANT_SIDES_MESSAGE, PAIR_NOT_FOUR_MESSAGE, SLANTED_NOT_OWN_MESSAGE, MERGE_SLANTED_GAP_MESSAGE, MOVE_SLANTED_SIDE_MESSAGE];

/** Where the two plans refuse a press with another sentence, by the two sentences. */
export const sentences = new Map<string, string[]>();

/** The first difference of a case: the press, what kind of difference it is, and what it is. `presses` counts the presses compared. */
export type Difference = {seed: number; index: number; press: string; kind: string; what: string; presses: number};

/**
 * A case with one width and colour, those of the page's own lines, and no loose line in a panel: the two plans differ on purpose
 * where the pieces of a cut take a new width or colour, so this shows what else differs.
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

export function compareCase(c: Case & {looks?: boolean}, seen?: (state: State, turn: Turn, press: Press, index: number) => void): {difference: Difference | null; presses: number} {
  const page = pageFor(c.page);
  const plan = old.emptyPlan(page);
  // Start again unticks every layer and the template.
  const bare = pageFor({...c.page, kind: 'blank', panels: [], loose: null});
  let state: State = {bare, was: {plan, undo: []}, now: {plan: emptyPlan(readOutlines({...page, gaps: undefined})), undo: [], redo: []}, oldSelected: [], selected: []};
  const start = panelDifference(state.was.plan, state.now.plan);
  if (start) {
    return {difference: {seed: c.seed, index: -1, press: c.page.kind, kind: 'opening', what: start, presses: 0}, presses: 0};
  }
  let count = 0;
  let restyled = false;
  for (const [index, p] of c.presses.entries()) {
    if (planNow(state.now.plan).panels.some(o => !o.area && isNarrow(o))) {
      break;
    }
    const t = turn(state, p);
    seen?.(state, t, p, index);
    if (t.skip) {
      break;
    }
    const name = p.do + ('then' in p ? ' ' + p.then : '') + ('snap' in p && p.snap ? ' snap' : '');
    const found = (kind: string, what: string) => ({difference: {seed: c.seed, index, press: name, kind, what, presses: count}, presses: count});
    if (t.note) {
      helds.set(t.note, c.seed + '#' + index);
    }
    if (t.note && !t.oldChanged && !t.newChanged) {
      return found('held', t.note);
    }
    if (t.newChanged && !t.oldChanged && ALLOWED_NOW.includes(t.oldMessage ?? '')) {
      return {difference: null, presses: count};
    }
    if (t.oldChanged !== t.newChanged) {
      if (restyled && (p.do === 'setting' || /too narrow for this Border width/.test((t.oldMessage ?? '') + (t.newMessage ?? '')))) {
        return {difference: null, presses: count};
      }
      return found(t.oldChanged ? 'only old does it' : 'only new does it', 'old: ' + t.oldMessage + ' | new: ' + t.newMessage);
    }
    if (!t.oldChanged && t.oldMessage !== t.newMessage) {
      // Nothing changed on either side, so the case goes on.
      const both = t.oldMessage + ' => ' + t.newMessage;
      sentences.set(both, [...(sentences.get(both) ?? []), c.seed + '#' + index]);
    }
    if (planNow(t.state.now.plan).panels.some(o => !o.area && isNarrow(o))) {
      break;
    }
    const what = t.oldChanged ? panelDifference(t.state.was.plan, t.state.now.plan) : null;
    if (what && /^(widths|colours)/.test(what) && (restyled || (['line', 'grid', 'layout'].includes(p.do) && c.looks))) {
      // The old plan draws the outer borders of a panel it cuts again, in the look chosen for the new line; the new one keeps them.
      restyled = true;
    } else if (what) {
      return found(what.split(/[ :]/)[0], what + (isSpot(planNow(t.state.now.plan).panels[0]) ? ' (spot)' : ''));
    }
    count++;
    state = withSameSelection(t.state);
  }
  return {difference: null, presses: count};
}
