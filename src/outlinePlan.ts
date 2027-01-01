/**
 * The plan on outlines (TASK-0199): a list of requests on the page as it was read, each worked out on the panels the one
 * before it left. Changing an earlier request works out the ones after it again. No device calls.
 * @format
 */
import {gapsUsed, isNoSplit, MIN_PANEL_PX, snapLine, type LineOptions, type SnapKind} from './edits';
import type {Point} from './geometry';
import type {Gaps, SplitDirection} from './layouts';
import {crosses} from './outlineCut';
import {areaIn, changed, wayOf, type Changed, type OutlineBody, type Refused} from './outlineChange';
import {areaOf, distanceTo, inPanel, inside, isSpot, rectOf, sideOf, type LooseLine, type Outline, type OutlinePage, type Through} from './outlineShape';
import {linePlaces} from './outlineSnap';
import {
  HORIZONTAL_LINE_ANY_SIDES_MESSAGE,
  HORIZONTAL_LINE_LEFT_MESSAGE,
  HORIZONTAL_LINE_SIDES_MESSAGE,
  LINE_NO_PANEL_ANY_MESSAGE,
  LINE_NO_PANEL_MESSAGE,
  MOVED_HORIZONTAL_LINE_SIDES_MESSAGE,
  MOVED_LINE_MISSED_MESSAGE,
  MOVED_VERTICAL_LINE_SIDES_MESSAGE,
  VERTICAL_LINE_ANY_SIDES_MESSAGE,
  VERTICAL_LINE_LEFT_MESSAGE,
  VERTICAL_LINE_SIDES_MESSAGE,
  laterRefusedLine,
  splitRefusedLine,
  type EarlierChange,
  type LaterWork,
} from './plan';
import type {EvenWay} from './edits';

export type OutlineRequest = OutlineBody & {id: number; panels: string[]};
export type OutlineStep = {request: OutlineRequest; after: Changed};
export type OutlinePlan = {page: OutlinePage; steps: OutlineStep[]; nextId: number};

/** The answer to a press. `plan` is the same plan when nothing changed, and `message` then says why. `made` are the panels it left. */
export type OutlineAttempt = {plan: OutlinePlan; message: string; refused: Refused[]; made: string[]; snapped?: SnapKind | null; degrees?: number | null};

export const emptyPlan = (page: OutlinePage): OutlinePlan => ({page, steps: [], nextId: 1});

type Now = {panels: Outline[]; loose: LooseLine[]};
const after = (page: OutlinePage, steps: OutlineStep[]): Now => (steps.length ? steps[steps.length - 1].after : page);
/** The panels and the lines that belong to none, as the plan leaves them. */
export const planNow = (plan: OutlinePlan): Now => after(plan.page, plan.steps);
export const panelById = (plan: OutlinePlan, id: string): Outline | undefined => planNow(plan).panels.find(o => o.id === id);
/** A tap this far outside still means a panel, or a place without its borders, in page pixels. */
const ON_BORDER_PX = {panel: 1, spot: 8};

/** The panel or empty place at a point: a panel first, and on a border the nearest one. */
export function panelAt(plan: OutlinePlan, p: Point): Outline | null {
  const {panels} = planNow(plan);
  const here = [panels.filter(o => inPanel(o, p)), panels.filter(o => inside(o.corners, p))].find(list => list.length);
  if (here) {
    return here.find(o => !isSpot(o)) ?? here[0];
  }
  const near = panels.filter(o => !o.area).map(o => ({o, off: Math.min(...o.corners.map((_c, i) => distanceTo(sideOf(o, i), p)))})).filter(({o, off}) => off <= ON_BORDER_PX[isSpot(o) ? 'spot' : 'panel']);
  return near.length ? near.reduce((a, b) => (b.off < a.off ? b : a)).o : null;
}

const same = (plan: OutlinePlan, message: string, refused: Refused[] = []): OutlineAttempt => ({plan, message, refused, made: []});

/** A new request at the end of the plan. A line, a Grid or a layout keeps only the panels it could split. */
export function addRequest(plan: OutlinePlan, body: OutlineBody, panels: string[]): OutlineAttempt {
  const request: OutlineRequest = {...body, id: plan.nextId, panels};
  // Start again leaves nothing of the requests before it, so they go; Undo has them.
  const before = body.kind === 'start' ? [] : plan.steps;
  const out = changed(plan.page, after(plan.page, before), request);
  if (!('panels' in out)) {
    return same(plan, out.message, out.refused);
  }
  const splits = body.kind === 'line' || wayOf(body) !== null;
  const step = {request: splits ? {...request, panels: out.done} : request, after: out};
  const message = out.refused.length && wayOf(body) ? splitRefusedLine(out.done.length, out.refused.length, out.refused[0].message) : out.message;
  return {plan: {...plan, steps: [...before, step], nextId: plan.nextId + 1}, message, refused: out.refused, made: out.made};
}

/** What a later request does, for the sentence that says it no longer fits. */
const WORK: Record<OutlineBody['kind'], LaterWork> = {line: 'cut', grid: 'cut', layout: 'cut', merge: 'merge', border: 'move', remove: 'remove', style: 'style', clear: 'clear', start: 'remove'};

/** The words of a refused line, when it is one that was moved: it must keep cutting every panel it cut. */
const MOVED_WORDS = new Map([
  [LINE_NO_PANEL_MESSAGE, MOVED_LINE_MISSED_MESSAGE],
  [VERTICAL_LINE_SIDES_MESSAGE, MOVED_VERTICAL_LINE_SIDES_MESSAGE],
  [HORIZONTAL_LINE_SIDES_MESSAGE, MOVED_HORIZONTAL_LINE_SIDES_MESSAGE],
]);
const ANY_WORDS = new Map([
  [LINE_NO_PANEL_MESSAGE, LINE_NO_PANEL_ANY_MESSAGE],
  [VERTICAL_LINE_SIDES_MESSAGE, VERTICAL_LINE_ANY_SIDES_MESSAGE],
  [HORIZONTAL_LINE_SIDES_MESSAGE, HORIZONTAL_LINE_ANY_SIDES_MESSAGE],
]);

/**
 * The plan with these requests from `from` on, worked out again. A request in `own` was changed by the user and answers with
 * its own sentence; any other that no longer fits is named in the sentence. A request must do all it did before.
 */
function workOut(plan: OutlinePlan, from: number, requests: OutlineRequest[], own: number[], how: EarlierChange): OutlineAttempt {
  const steps = plan.steps.slice(0, from);
  let made: string[] = [];
  let message = '';
  for (const r of requests) {
    const out = changed(plan.page, after(plan.page, steps), r);
    const splits = r.kind === 'line' || wayOf(r) !== null;
    if (!('panels' in out) || (splits && out.done.length < r.panels.length)) {
      const missed = 'panels' in out && !out.refused.length;
      const said = 'panels' in out ? out.refused[0]?.message ?? LINE_NO_PANEL_MESSAGE : out.message;
      if (own.includes(r.id)) {
        return same(plan, MOVED_WORDS.get(said) ?? said, out.refused);
      }
      return same(plan, laterRefusedLine(how, WORK[r.kind], 'problem' in out ? out.problem : missed ? 'missed' : 'other', MIN_PANEL_PX));
    }
    if (own.includes(r.id)) {
      made = out.made;
      message = out.message;
    }
    steps.push({request: r, after: out});
  }
  return {plan: {...plan, steps}, message, refused: [], made};
}

/** Earlier requests changed (`change` gives the new one, or null to take it out), and everything after them worked out again. */
export function changeRequests(plan: OutlinePlan, ids: number[], how: EarlierChange, change: (r: OutlineRequest) => OutlineRequest | null): OutlineAttempt {
  const from = plan.steps.findIndex(s => ids.includes(s.request.id));
  if (from < 0) {
    return same(plan, '');
  }
  const requests = plan.steps.slice(from).flatMap(({request: r}) => {
    const now = ids.includes(r.id) ? change(r) : r;
    return now ? [now] : [];
  });
  return workOut(plan, from, requests, ids, how);
}

/** A new request right after an earlier step, and everything after it worked out again. */
export function insertAfter(plan: OutlinePlan, step: number, body: OutlineBody): OutlineAttempt {
  const request: OutlineRequest = {...body, id: plan.nextId, panels: []};
  const out = workOut(plan, step + 1, [request, ...plan.steps.slice(step + 1).map(s => s.request)], [request.id], 'line');
  return out.plan === plan ? out : {...out, plan: {...out.plan, nextId: plan.nextId + 1}};
}

/** The request taken out, as Undo out of turn does. */
export const removeRequest = (plan: OutlinePlan, id: number): OutlineAttempt => changeRequests(plan, [id], 'remove', () => null);

/**
 * The plan on another reading of the page, such as after other ticks under Panel layers. A panel that lies where one lay keeps its
 * id, and the requests are worked out again; one that no longer fits is dropped, and `dropped` holds its sentence.
 */
export function withPage(plan: OutlinePlan, page: OutlinePage): {plan: OutlinePlan; dropped: string[]} {
  const old = plan.page.panels;
  const ids = new Set<string>();
  let free = old.length;
  const panels = page.panels.map(o => {
    const was = old.find(w => !ids.has(w.id) && !!w.area === !!o.area && sameRoom(w, o));
    const id = was?.id ?? (o.area ? 'area' : 'p' + free++);
    ids.add(id);
    return {...o, id};
  });
  let next: OutlinePlan = {page: {...page, panels}, steps: [], nextId: plan.nextId};
  const dropped: string[] = [];
  for (const {request} of plan.steps) {
    // Start again takes this plugin's lines off. Panels read now that have none of them are the user's or the template's,
    // whose layers were ticked since: they stay as read.
    if (request.kind === 'start' && !next.page.panels.some(o => o.sides.some(s => s.state === 'drawn' && s.by === 'own'))) {
      const after = {panels: next.page.panels, loose: []};
      next = {...next, steps: [...next.steps, {request, after: {...after, done: [], made: after.panels.map(o => o.id), refused: [], message: ''}}]};
      continue;
    }
    const a = workOut(next, next.steps.length, [request], [], 'other');
    if (a.plan === next) {
      dropped.push(a.message);
    } else {
      next = a.plan;
    }
  }
  return {plan: next, dropped};
}

/** True when two outlines are the same place on the page: the middle of each lies in the other and they are about as large. */
function sameRoom(a: Outline, b: Outline): boolean {
  const [p, q] = [areaOf(a.corners), areaOf(b.corners)];
  return inPanel(a, middleIn(b)) && inPanel(b, middleIn(a)) && Math.min(p, q) > 0.8 * Math.max(p, q);
}

/** A point well inside a panel: the middle of its corners, or beside its longest side when that lies outside, as in an L. */
export function middleIn(o: Outline): Point {
  if (o.ink?.length) {
    const r = o.ink.reduce((best, s) => ((s.right - s.left) * (s.bottom - s.top) > (best.right - best.left) * (best.bottom - best.top) ? s : best));
    return {x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2};
  }
  const n = o.corners.length;
  const middle = {x: o.corners.reduce((s, p) => s + p.x / n, 0), y: o.corners.reduce((s, p) => s + p.y / n, 0)};
  if (n === 4 && inPanel(o, middle)) {
    return middle;
  }
  // From the middle of each side straight in: the deepest place found.
  const deep = o.corners.map((a, i) => {
    const b = o.corners[(i + 1) % n];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [m, inward] = [{x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}, {x: -(b.y - a.y) / length, y: (b.x - a.x) / length}];
    let far = 0;
    while (far < length && inPanel(o, {x: m.x + inward.x * (far + 16), y: m.y + inward.y * (far + 16)})) {
      far += 8;
    }
    return {p: {x: m.x + (inward.x * (far + 8)) / 2, y: m.y + (inward.y * (far + 8)) / 2}, room: Math.min(far, length)};
  });
  return deep.reduce((best, d) => (d.room > best.room ? d : best)).p;
}

// ---- Line, Grid and Layout ------------------------------------------------------------------------------------------

/** What a line with nothing selected cuts: every panel, or the area inside the margins of a page without panels. */
const everyPanel = (panels: Outline[]) => panels.filter(o => o.area || !isSpot(o));

export type NewLine = {at: Point; direction: SplitDirection; options: LineOptions; snap: boolean};

/** A straight line where the pen lifted, across the selected panels, or across every panel with none selected. It snaps first. */
export function addLine(plan: OutlinePlan, selected: string[], {at, direction, options, snap}: NewLine): OutlineAttempt {
  const {panels} = planNow(plan);
  const chosen = selected.length ? panels.filter(o => selected.includes(o.id)) : everyPanel(panels);
  const line: Through = [at, direction === 'sideBySide' ? {x: at.x, y: at.y + 1} : {x: at.x + 1, y: at.y}];
  const ids = chosen.map(o => o.id);
  const go = (l: Through) => addRequest(plan, {kind: 'line', line: l, direction, options}, ids);
  const places = snap ? linePlaces(panels, chosen.filter(o => crosses(o, line)), direction, at, options.gaps[direction]) : [];
  const hit = snapLine({a: line[0], b: line[0], direction}, places);
  let out = hit ? go(alongPage(direction, hit.line.a)) : null;
  if (!out || out.plan === plan) {
    out = go(line);
  } else {
    out = {...out, snapped: hit?.snapped};
  }
  if (out.plan === plan) {
    return selected.length ? out : {...out, message: ANY_WORDS.get(out.message) ?? out.message};
  }
  const left = out.refused[0]?.message;
  const sides = left === VERTICAL_LINE_SIDES_MESSAGE ? VERTICAL_LINE_LEFT_MESSAGE : left === HORIZONTAL_LINE_SIDES_MESSAGE ? HORIZONTAL_LINE_LEFT_MESSAGE : left;
  return sides ? {...out, message: sides} : out;
}

const alongPage = (d: SplitDirection, p: Point): Through => [p, d === 'sideBySide' ? {x: p.x, y: p.y + 1} : {x: p.x + 1, y: p.y}];

/** The Grid or layout that a next tap on − or + changes: the newest request, while exactly its panels are selected. */
export function openWay(plan: OutlinePlan, selected: string[]): {way: EvenWay; id: number; gaps: Gaps} | null {
  const last = plan.steps[plan.steps.length - 1];
  const way = last && wayOf(last.request);
  return way && 'options' in last.request && last.after.made.length === selected.length && last.after.made.every(m => selected.includes(m)) ? {way, id: last.request.id, gaps: last.request.options.gaps} : null;
}

/** Grid can be used with at least one panel selected, each a rectangle or a place of four corners without its borders. */
export function gridOffered(plan: OutlinePlan, selected: string[]): boolean {
  const panels = planNow(plan).panels.filter(o => selected.includes(o.id));
  return panels.length > 0 && panels.every(o => !o.ink && o.corners.length === 4 && (isSpot(o) || rectOf(o) !== null));
}

/** Grid or a layout on the selected panels: it changes the one that is open, else it is a new request. A layout on a page with panels starts again first. */
export function pressWay(plan: OutlinePlan, selected: string[], way: EvenWay, options: LineOptions): OutlineAttempt {
  const body: OutlineBody = way.kind === 'grid' ? {kind: 'grid', across: way.across, down: way.down, options} : {kind: 'layout', layout: way.layout, options};
  if (way.kind === 'grid' && !gridOffered(plan, selected)) {
    return same(plan, '');
  }
  const open = openWay(plan, selected);
  const last = plan.steps[plan.steps.length - 1]?.request;
  if (open && open.way.kind === way.kind && 'options' in last) {
    if (isNoSplit(way, last.panels.includes('area')) && !isNoSplit(open.way, false)) {
      return removeRequest(plan, open.id);
    }
    // It keeps its own width, colour and gaps; a gap it did not use yet is the one for new lines.
    const used = gapsUsed(open.way);
    const gap = (d: SplitDirection) => (used.includes(d) ? last.options : options).gaps[d];
    const kept = {...last.options, gaps: {sideBySide: gap('sideBySide'), stacked: gap('stacked')}};
    return changeRequests(plan, [open.id], 'other', r => ({...body, options: kept, id: r.id, panels: r.panels}) as OutlineRequest);
  }
  if (way.kind === 'grid') {
    return addRequest(plan, body, selected);
  }
  const {panels} = planNow(plan);
  const cleared = panels.length === 1 && panels[0].area ? plan : addRequest(plan, {kind: 'start'}, []).plan;
  const out = addRequest(cleared, body, ['area']);
  return out.plan === cleared ? {...out, plan} : out;
}

/** The area Start again leaves. */
export const areaOfPage = (plan: OutlinePlan): Outline => areaIn(plan.page);

// ---- The selection ---------------------------------------------------------------------------------------------------

/**
 * The selection after a press: a selected panel that was cut gives way to its pieces, one that is still there stays, and one
 * the plan has no more gives way to the panel in its place. After Start again the area inside the margins is selected.
 */
export function selectionAfter(before: OutlinePlan, attempt: OutlineAttempt, selected: string[]): string[] {
  const {plan} = attempt;
  const last = plan.steps[plan.steps.length - 1];
  if (last && last !== before.steps[before.steps.length - 1] && last.request.kind === 'start') {
    return ['area'];
  }
  if (last && last.request.id === before.nextId && (last.request.kind === 'merge' || last.request.kind === 'clear')) {
    return [];
  }
  // A new layout, or another one, selects its panels. A gap pick that works a layout out again keeps the selection.
  const newLayout = (r: OutlineRequest) => r.kind === 'layout' && !before.steps.some(s => s.request.id === r.id && s.request.kind === 'layout' && s.request.layout === r.layout);
  if (last && last !== before.steps[before.steps.length - 1] && newLayout(last.request)) {
    return attempt.made;
  }
  const was = before.steps[before.steps.length - 1];
  if (last && was && last !== was && last.request.id === was.request.id && wayOf(last.request) && was.after.made.every(id => selected.includes(id))) {
    // Another tap on − or + of the open Grid: its pieces, wherever they lie now.
    const others = selected.filter(id => !was.after.made.includes(id));
    return [...others, ...last.after.made];
  }
  const {panels} = planNow(plan);
  const out = selected.flatMap(id => {
    if (panels.some(o => o.id === id) && !attempt.made.includes(id)) {
      return [id];
    }
    const was = panelById(before, id);
    if (!was) {
      return [];
    }
    // The pieces of a cut have their middles in the panel they came from.
    const pieces = panels.filter(o => attempt.made.includes(o.id) && inPanel(was, middleIn(o)));
    const there = pieces.length ? pieces : panels.filter(o => inPanel(o, middleIn(was)));
    return there.map(o => o.id);
  });
  return [...new Set(out)];
}

// ---- Undo and Redo ---------------------------------------------------------------------------------------------------

/** One press that Undo takes back, with what the screen showed (`view`). */
export type OutlineEntry<V> = {plan: OutlinePlan; view: V};
export type OutlineStore<V> = {plan: OutlinePlan; undo: OutlineEntry<V>[]; redo: OutlineEntry<V>[]};
export const pressed = <V>(store: OutlineStore<V>, plan: OutlinePlan, view: V): OutlineStore<V> => ({plan, undo: [...store.undo, {plan: store.plan, view}], redo: []});

function takeBack<V>(store: OutlineStore<V>, now: V, from: 'undo' | 'redo', to: 'undo' | 'redo'): {store: OutlineStore<V>; view: V} | null {
  const last = store[from][store[from].length - 1];
  return last ? {store: {...store, plan: last.plan, [from]: store[from].slice(0, -1), [to]: [...store[to], {plan: store.plan, view: now}]}, view: last.view} : null;
}
export const undoPress = <V>(store: OutlineStore<V>, now: V) => takeBack(store, now, 'undo', 'redo');
export const redoPress = <V>(store: OutlineStore<V>, now: V) => takeBack(store, now, 'redo', 'undo');
