/**
 * The yardstick that predicts the tablet (TASK-0085): the owner's presses with version 0.0.17, replayed on pages like his with
 * the real functions, and timed per part. Run it without the JIT compiler, which is the nearest thing on a Mac to Hermes
 * on the Supernote: `npm run speed:tablet`. Not part of `npm test`.
 *
 * Each press is timed as the main page runs it: "plan" is the press itself, "derived" what the render after it works out
 * (each part by a short name), and "after" what the main page works out once the press shows (the outlines for the next
 * tap). The pages are 1920 by 2560 with a template whose ink is known pixel by pixel (`testing/templatePage.ts`): a ruled
 * template, so the page counts as new, and a template of six panels; and the page of `npm run speed` (`testing/tapPage.ts`).
 */
import {plannedLines, removedPageLines} from '../../src/edits';
import {wallBuilds} from '../../src/fastWalls';
import type {Point} from '../../src/geometry';
import {LINE_REACH_PX} from '../../src/plan';
import {
  addLine,
  addRequest,
  canMergeIn,
  changeSetting,
  changeLine,
  clearLabelsOf,
  emptyAreaOf,
  emptyPlan,
  heldLine,
  heldLineAt,
  heldSnapTargets,
  keptOutlinesShown,
  keptSelection,
  measureOneMore,
  outlinesKept,
  outlinesOf,
  pageIsNew,
  planChanges,
  pressWay,
  removeHeld,
  selectionAfter,
  selectionOf,
  borderOffDraft,
  borderOffShown,
  stepsWorkedOut,
  settingsShown,
  tapIsKnown,
  toggleAt,
  waysOffered,
  waysShown,
  whyNoLineAt,
  whyNoSlant,
  withPage,
  type HeldRef,
  type LineRef,
  type Plan,
  type PlanPage,
  type RequestDraft,
  type SettingChange,
} from '../../src/requests';
import {cutFallbacks, measureCounts} from '../../src/cutOutlines';
import {reportPartsTo} from '../../src/tapClock';
import {outlineCounts, wallsAfterPress} from '../../src/shapes';
import {stepWallsCounts} from '../../src/stepWalls';
import {OPTIONS, SLANTED_PANELS, startAgainPage, templatePage, templatePanels, type TemplateKind} from '../../testing/templatePage';
import {SIZE as SIZE_1920, middleOf, pageElements, planPageOf} from '../../testing/tapPage';
import {selectAllPoints} from '../../src/selectAll';

const now = () => Number(process.hrtime.bigint()) / 1e6;

/**
 * SPEED_PROFILE=1: a CPU profile of each press (the press and the render after it, "shown"), printed under the table as the
 * functions with the most time of their own and the most time with what they call. The profiler samples every 50 µs.
 */
const PROFILE = process.env.SPEED_PROFILE === '1' || process.env.SPEED_PROFILE === 'after';
/** SPEED_PROFILE=after: the profile covers what the main page works out after the press shows, instead of the press. */
const PROFILE_AFTER = process.env.SPEED_PROFILE === 'after';
type ProfileNode = {id: number; callFrame: {functionName: string; url: string; lineNumber: number}; hitCount?: number; children?: number[]};
const inspector = PROFILE ? require('inspector') : null;
const session = PROFILE ? new inspector.Session() : null;
if (session) {
  session.connect();
  session.post('Profiler.enable');
  session.post('Profiler.setSamplingInterval', {interval: 50});
}
function profileStart(): void {
  session?.post('Profiler.start');
}
function profileStop(): {nodes: ProfileNode[]} | null {
  let out: {nodes: ProfileNode[]} | null = null;
  session?.post('Profiler.stop', (_e: unknown, r: {profile: {nodes: ProfileNode[]}}) => (out = r.profile));
  return out;
}
/** Self and inclusive milliseconds by function, from a profile, scaled to the measured time. */
function profileSummary(profile: {nodes: ProfileNode[]}, ms: number): string {
  const byId = new Map(profile.nodes.map(n => [n.id, n]));
  const parent = new Map<number, number>();
  for (const n of profile.nodes) {
    for (const c of n.children ?? []) {
      parent.set(c, n.id);
    }
  }
  const key = (n: ProfileNode) => {
    const file = n.callFrame.url.split('/').slice(-1)[0];
    return (n.callFrame.functionName || '(anonymous)') + ' ' + file + ':' + (n.callFrame.lineNumber + 1);
  };
  const skip = (n: ProfileNode) => ['(root)', '(program)', '(idle)', '(garbage collector)'].includes(n.callFrame.functionName) && n.callFrame.url === '';
  const total = profile.nodes.reduce((s, n) => s + (skip(n) && n.callFrame.functionName !== '(garbage collector)' ? 0 : n.hitCount ?? 0), 0);
  const scale = total > 0 ? ms / total : 0;
  const self = new Map<string, number>();
  const incl = new Map<string, number>();
  for (const n of profile.nodes) {
    const hits = n.hitCount ?? 0;
    if (hits === 0 || (skip(n) && n.callFrame.functionName !== '(garbage collector)')) {
      continue;
    }
    self.set(key(n), (self.get(key(n)) ?? 0) + hits);
    const seen = new Set<string>();
    for (let id: number | undefined = n.id; id !== undefined; id = parent.get(id)) {
      const k = key(byId.get(id)!);
      if (!seen.has(k)) {
        seen.add(k);
        incl.set(k, (incl.get(k) ?? 0) + hits);
      }
    }
  }
  const top = (m: Map<string, number>, count: number) =>
    [...m.entries()]
      .filter(([k]) => !k.startsWith('(root)') && !k.startsWith('(program)'))
      .sort((a, b) => b[1] - a[1])
      .slice(0, count)
      .map(([k, h]) => '      ' + (h * scale).toFixed(1).padStart(6) + '  ' + k)
      .join('\n');
  // SPEED_PROFILE_CALLERS=name: the callers of the functions of that name, by the time spent in them (with what they call).
  const wanted = process.env.SPEED_PROFILE_CALLERS;
  let callers = '';
  if (wanted) {
    const by = new Map<string, number>();
    for (const n of profile.nodes) {
      const hits = n.hitCount ?? 0;
      if (hits === 0) {
        continue;
      }
      // The nearest frame of that name above this sample, and the frame that called it.
      for (let id: number | undefined = n.id; id !== undefined; id = parent.get(id)) {
        const node = byId.get(id)!;
        if (node.callFrame.functionName === wanted) {
          const up = parent.get(id);
          const k = up === undefined ? '(none)' : key(byId.get(up)!);
          by.set(k, (by.get(k) ?? 0) + hits);
          break;
        }
      }
    }
    callers = '\n    callers of ' + wanted + ':\n' + top(by, 15);
  }
  return '    own time:\n' + top(self, 25) + '\n    with what it calls:\n' + top(incl, 40) + callers;
}
const profiles: string[] = [];

/** Milliseconds per named part of one press. */
type Parts = Record<string, number>;
type Row = {name: string; plan: number; derived: number; after: number; parts: Parts; notes: string; way: string};

/**
 * Whether the press itself was worked out on the kept outlines or went to the cells: the requests it worked out, how many of
 * them on outlines, and whether walls were painted whole for it. '-' when it worked out no request.
 */
function wayCounts(): {worked: number; outlines: number; painted: number} {
  return {worked: stepsWorkedOut(), outlines: cutFallbacks().outlines, painted: wallBuilds() + stepWallsCounts().cells};
}
function wayOf(before: ReturnType<typeof wayCounts>): string {
  const now_ = wayCounts();
  const worked = now_.worked - before.worked;
  const onOutlines = now_.outlines - before.outlines;
  if (worked === 0) {
    return now_.painted > before.painted ? 'cells (walls)' : '-';
  }
  return onOutlines >= worked ? 'outlines' : onOutlines === 0 ? 'cells' : 'cells ' + (worked - onOutlines) + '/' + worked;
}

/** What the device log adds to a tap's line: lines worked out on the cells by reason, walls read after an outlines press, panels measured. */
function counters(): Record<string, number> {
  const f = cutFallbacks();
  const w = wallsAfterPress();
  const o = outlineCounts();
  const m = measureCounts();
  const out: Record<string, number> = {'panels measured': o.measured, 'sides from the cut': o.fromCut, 'panels carried': o.carried, 'looked up on cells': o.onCells, 'pieces measured': m.pieces, 'pieces from the cut': m.fromCut, 'measured again': m.again, 'kept unmeasured': m.kept, 'measured from the cells': m.fromCells};
  for (const [k, n] of Object.entries(f.cells)) {
    out['to cells: ' + k] = n;
  }
  for (const [k, n] of Object.entries(w.by)) {
    out['walls read: ' + k] = n;
  }
  out['walls built after outlines press'] = w.built;
  return out;
}
function notesSince(before: Record<string, number>): string {
  const now_ = counters();
  return Object.keys(now_)
    .filter(k => now_[k] !== (before[k] ?? 0))
    .map(k => k + ' ' + (now_[k] - (before[k] ?? 0)))
    .join('; ');
}

function timedPart<T>(parts: Parts, name: string, run: () => T): T {
  const t0 = now();
  try {
    return run();
  } finally {
    parts[name] = (parts[name] ?? 0) + now() - t0;
  }
}

/** What the main page works out in its render after a press, part by part, as `App.tsx` asks it. */
function derived(plan: Plan, points: Point[], line: HeldRef | null, parts: Parts): void {
  const isNew = timedPart(parts, 'new page', () => pageIsNew(plan));
  timedPart(parts, 'selection', () => selectionOf(plan, points));
  if (isNew) {
    timedPart(parts, 'empty area', () => emptyAreaOf(plan));
  }
  timedPart(parts, 'lines', () => {
    plannedLines(planChanges(plan));
    removedPageLines(planChanges(plan));
  });
  timedPart(parts, 'clear labels', () => clearLabelsOf(plan));
  const held = line ? timedPart(parts, 'held line', () => heldLine(plan, line)) : null;
  if (held) {
    timedPart(parts, 'slant', () => whyNoSlant(plan, held.ref));
  }
  if (points.length > 0) {
    timedPart(parts, 'ways offered', () => waysOffered(plan, points));
  }
  timedPart(parts, 'ways shown', () => waysShown(plan, points));
  const panels = selectionOf(plan, points).panels;
  timedPart(parts, 'border off button', () => borderOffShown(panels));
  timedPart(parts, 'kept outlines', () => keptOutlinesShown(plan));
  timedPart(parts, 'settings', () => settingsShown(plan, points, held?.ref ?? null, OPTIONS));
}

/**
 * The main page after the press has shown (TASK-0085): whether Merge is offered for the selection, and the
 * outlines for the next tap when the press did not keep them.
 */
function afterShown(plan: Plan, points: Point[], parts: Parts): number {
  const t0 = now();
  const selected = selectionOf(plan, points).panels;
  if (selected.length >= 2) {
    timedPart(parts, 'can merge', () => canMergeIn(plan, selected));
  }
  if (!outlinesKept(plan)) {
    timedPart(parts, 'outlines', () => outlinesOf(plan));
  }
  return now() - t0;
}

/**
 * What the main page measures while it waits for the next tap (TASK-0085, twelfth round): the sides of the kept panels no
 * tap asked about, one panel at a time. Not part of "after": a tap that comes in between waits for one panel at most, the
 * longest of them ("idle, longest").
 */
function whileIdle(plan: Plan, parts: Parts): void {
  let longest = 0;
  for (let more = true; more; ) {
    const t0 = now();
    more = measureOneMore(plan);
    const ms = now() - t0;
    parts.idle = (parts.idle ?? 0) + ms;
    longest = Math.max(longest, ms);
  }
  parts['idle, longest'] = longest;
}

/** A state of the replay: the plan, the selected points and the selected line, as the main page holds them. */
type View = {plan: Plan; points: Point[]; line: HeldRef | null};

function pressRow(name: string, before: View, run: (v: View, parts: Parts) => View | null): {row: Row; view: View} {
  const parts: Parts = {};
  const c0 = counters();
  const w0 = wayCounts();
  if (!PROFILE_AFTER) {
    profileStart();
  }
  const t0 = now();
  reportPartsTo((part, ms) => (parts['plan: ' + part] = (parts['plan: ' + part] ?? 0) + ms));
  const next = run(before, parts);
  reportPartsTo(null);
  const plan = now() - t0;
  const way = wayOf(w0);
  const view = next ?? before;
  const t1 = now();
  derived(view.plan, view.points, view.line, parts);
  const d = now() - t1;
  const profile = PROFILE_AFTER ? null : profileStop();
  if (profile) {
    profiles.push('  ' + name + ': shown ' + (plan + d).toFixed(1) + ' ms\n' + profileSummary(profile, plan + d));
  }
  if (PROFILE_AFTER && next) {
    profileStart();
  }
  const after = next ? afterShown(view.plan, view.points, parts) : 0;
  if (next) {
    whileIdle(view.plan, parts);
  }
  const afterProfile = PROFILE_AFTER && next ? profileStop() : null;
  if (afterProfile) {
    profiles.push('  ' + name + ': after ' + after.toFixed(1) + ' ms\n' + profileSummary(afterProfile, after));
  }
  return {row: {name, plan, derived: d, after, parts, notes: notesSince(c0), way}, view};
}

/**
 * A new line at a place. `inPanel`: the panel at that place is tapped first, as the owner does to cut one panel since TASK-0106
 * (with none selected a line cuts every panel it crosses), and the selection is as it was afterwards; the rows from before
 * that task keep what they measured. Without it the line is added with the selection as it is.
 */
function newLine(name: string, at: Point, direction: 'sideBySide' | 'stacked', expectRefused = false, inPanel = false) {
  return (v: View): View | null => {
    const done = addLine(v.plan, inPanel ? [at] : v.points, {at, direction, options: OPTIONS, snap: true});
    if (!done.plan !== expectRefused) {
      throw new Error(name + ': ' + (done.plan ? 'not refused' : 'refused: ' + done.message));
    }
    return done.plan ? {plan: done.plan, points: inPanel ? v.points : done.selection, line: done.line} : null;
  };
}

/** A planned line moved 40 px across itself by its middle grip. */
function moveLine(pick: (plan: Plan) => LineRef) {
  return (v: View): View | null => {
    const ref = pick(v.plan);
    const held = heldLine(v.plan, ref);
    if (!held) {
      throw new Error('no line');
    }
    const [a, b] = held.ends;
    const mid = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
    const to = held.direction === 'sideBySide' ? {x: mid.x + 40, y: mid.y} : {x: mid.x, y: mid.y + 40};
    const done = changeLine(v.plan, {line: ref, grip: 'middle', to, snap: true});
    if (!done.plan) {
      throw new Error('move refused: ' + done.message);
    }
    return {plan: done.plan, points: keptSelection(v.plan, done.plan, v.points), line: ref};
  };
}
const newest = (plan: Plan): LineRef => ({request: plan.steps[plan.steps.length - 1].request.id, line: 0});
const oldest = (plan: Plan): LineRef => ({request: plan.steps[0].request.id, line: 0});

/** A tap on the middle of a planned line, as the main page answers a tap on the picture. */
function selectLine(pick: (plan: Plan) => LineRef) {
  return (v: View): View | null => {
    const held = heldLine(v.plan, pick(v.plan));
    const [a, b] = held!.ends;
    const t = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
    tapIsKnown(v.plan, t, LINE_REACH_PX);
    const line = heldLineAt(v.plan, t, LINE_REACH_PX);
    if (!line) {
      const r = toggleAt(v.plan, v.points, t);
      whyNoLineAt(v.plan, t, LINE_REACH_PX);
      return {plan: v.plan, points: r.points, line: null};
    }
    return {plan: v.plan, points: v.points, line: line.ref};
  };
}

type Scene = {name: string; run: (v: View, parts: Parts) => View | null; undo?: boolean; redo?: boolean};

/** The owner's presses on a page that counts as new: three lines, moves, Undo, a selected line and a refused line. */
const NEW_PAGE: Scene[] = [
  {name: 'first line on a new page', run: newLine('first', {x: 962, y: 2441}, 'sideBySide', false, true)},
  {name: 'move the newest line', run: moveLine(newest)},
  {name: 'second line', run: newLine('second', {x: 1572, y: 1498}, 'stacked', false, true)},
  {name: 'third line', run: newLine('third', {x: 1450, y: 2281}, 'sideBySide', false, true)},
  {name: 'move the newest line', run: moveLine(newest)},
  {name: 'move the oldest line', run: moveLine(oldest)},
  {name: 'undo', run: () => null, undo: true},
  {name: 'select a planned line', run: selectLine(oldest)},
  {name: 'a refused line', run: newLine('refused', {x: 50, y: 700}, 'sideBySide', true)},
];

/** The same presses in the panels of a page whose template holds six panels. */
function panelScenes(): Scene[] {
  const [p0, , p2, p3] = templatePanels();
  return [
    {name: 'first line in a panel', run: newLine('first', middleOf(p0), 'sideBySide', false, true)},
    {name: 'move the newest line', run: moveLine(newest)},
    {name: 'second line', run: newLine('second', middleOf(p2), 'stacked', false, true)},
    {name: 'third line', run: newLine('third', {x: middleOf(p3).x, y: middleOf(p3).y}, 'sideBySide', false, true)},
    {name: 'move the newest line', run: moveLine(newest)},
    {name: 'move the oldest line', run: moveLine(oldest)},
    {name: 'undo', run: () => null, undo: true},
    {name: 'select a planned line', run: selectLine(oldest)},
    {name: 'a refused line', run: newLine('refused', {x: 50, y: middleOf(p3).y + 200}, 'sideBySide', true)},
  ];
}

/** Select all (TASK-0091), as the main page does it: one point in each kept panel, or the area inside the margins on a new page. */
function selectAll(v: View): View | null {
  const points = selectAllPoints(v.plan, pageIsNew(v.plan) ? emptyAreaOf(v.plan) : null);
  return {plan: v.plan, points, line: null};
}

/** A tap that selects or unselects the panel under it, as the main page answers a tap on the picture. */
function tapPanel(at: Point) {
  return (v: View): View | null => {
    tapIsKnown(v.plan, at, LINE_REACH_PX);
    const line = heldLineAt(v.plan, at, LINE_REACH_PX);
    if (line) {
      throw new Error('a line under the tap');
    }
    const r = toggleAt(v.plan, v.points, at);
    if (r.outcome !== 'added' && r.outcome !== 'removed') {
      throw new Error('no panel under the tap: ' + r.outcome);
    }
    return {plan: v.plan, points: r.points, line: null};
  };
}

/** Border off while it is black, as the main page asks: every border of the selected panels back (TASK-0119). */
function bringBack(v: View, parts: Parts): View | null {
  const draft = timedPart(parts, 'border off draft', () => borderOffDraft(selectionOf(v.plan, v.points).panels, OPTIONS));
  const done = draft && addRequest(v.plan, draft);
  if (!done?.plan) {
    throw new Error('Border off refused: ' + (done?.message ?? 'grey'));
  }
  return {plan: done.plan, points: v.points, line: null};
}

/** The owner's presses on his own page, a template with a slanted cut across two columns (`SLANTED_PANELS`). */
const SLANTED: Scene[] = [
  {name: 'select a panel', run: tapPanel({x: 700, y: 700})},
  {name: 'select a second panel', run: tapPanel({x: 1405, y: 1831})},
  {name: 'unselect it', run: tapPanel({x: 1405, y: 1831})},
  {name: 'first line in a slanted panel', run: newLine('first', {x: 743, y: 958}, 'stacked', false, true)},
  {name: 'move the newest line', run: moveLine(newest)},
  {name: 'second line', run: newLine('second', {x: 700, y: 600}, 'sideBySide', false, true)},
  {name: 'move the newest line', run: moveLine(newest)},
  {name: 'move the oldest line', run: moveLine(oldest)},
  {name: 'undo', run: () => null, undo: true},
  {name: 'select a planned line', run: selectLine(oldest)},
  // Select all came after this session (TASK-0091), so it goes last and leaves the owner's presses as they were.
  {name: 'select all', run: selectAll},
  {name: 'unselect all', run: selectOnly([])},
];


// ---- The other presses (TASK-0085, third round) ---------------------------------------------------------------------

/** Sets the selection as taps would leave it, with no line held; not one of the owner's presses, only the way to the next. */
function selectOnly(points: Point[]) {
  return (v: View): View | null => ({plan: v.plan, points, line: null});
}

/** A request from a button of the main page (`ask` in App.tsx): Merge, Remove of the selected panels, a Clear. */
function askFor(name: string, draft: (v: View) => RequestDraft) {
  return (v: View): View | null => {
    const done = addRequest(v.plan, draft(v));
    if (!done.plan) {
      throw new Error(name + ' refused: ' + done.message);
    }
    return {plan: done.plan, points: selectionAfter(done.plan), line: null};
  };
}
const merge = askFor('merge', v => ({kind: 'merge', options: OPTIONS, panels: v.points}));
const removePanels = askFor('remove', v => ({kind: 'remove', panels: v.points}));
const clearDrawing = askFor('clear', v => ({kind: 'clear', layerIds: [0], across: 'keep', counts: v.points.map(() => 3), panels: v.points}));

/** A pick on Border width, Border colour or Gaps (`pickSetting` in App.tsx). */
function pickSetting(name: string, change: SettingChange) {
  return (v: View): View | null => {
    const done = changeSetting(v.plan, v.points, v.line, change, OPTIONS);
    if (!done.plan || done.plan === v.plan) {
      throw new Error(name + ': ' + (done.plan ? 'nothing changed' : 'refused: ' + done.message));
    }
    return {plan: done.plan, points: done.selection, line: v.line};
  };
}

/** Remove with a line held (`removeHeld`). */
function removeLine(v: View): View | null {
  const done = removeHeld(v.plan, v.line!, OPTIONS);
  if (!done.plan) {
    throw new Error('remove line refused: ' + done.message);
  }
  return {plan: done.plan, points: v.points, line: null};
}

/** The held planned line slanted: its first end grip let go 60 px across the line. */
function slantLine(v: View): View | null {
  const held = heldLine(v.plan, v.line!)!;
  const [a] = held.ends;
  const to = held.direction === 'stacked' ? {x: a.x, y: a.y + 60} : {x: a.x + 60, y: a.y};
  const done = changeLine(v.plan, {line: v.line!, grip: 'from', to, snap: true});
  if (!done.plan || done.plan === v.plan) {
    throw new Error('slant refused: ' + done.message);
  }
  return {plan: done.plan, points: keptSelection(v.plan, done.plan, v.points), line: done.line};
}

/** A border on the page held at `at` and moved by its middle grip, `by` page pixels down or to the right. */
function moveBorder(at: Point, by: Point, alongToo = false) {
  return (v: View): View | null => {
    const line = heldLineAt(v.plan, at, LINE_REACH_PX);
    if (!line) {
      throw new Error('no border at ' + at.x + ',' + at.y);
    }
    const [a, b] = line.ends;
    const mid = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
    const done = changeLine(v.plan, {line: line.ref, grip: 'middle', to: {x: mid.x + by.x, y: mid.y + by.y}, snap: true, ...(alongToo ? {together: v.points} : {})});
    if (!done.plan || done.plan === v.plan) {
      throw new Error('border move refused: ' + done.message);
    }
    return {plan: done.plan, points: keptSelection(v.plan, done.plan, v.points), line: done.line};
  };
}

/** The held line moved by its middle grip, `by` page pixels. */
function moveHeld(by: Point) {
  return (v: View): View | null => {
    const held = heldLine(v.plan, v.line!)!;
    const [a, b] = held.ends;
    const done = changeLine(v.plan, {line: v.line!, grip: 'middle', to: {x: (a.x + b.x) / 2 + by.x, y: (a.y + b.y) / 2 + by.y}, snap: true});
    if (!done.plan || done.plan === v.plan) {
      throw new Error('held move refused: ' + done.message);
    }
    return {plan: done.plan, points: keptSelection(v.plan, done.plan, v.points), line: done.line};
  };
}

/** Holds the border on the page under `at`, as a tap on it does. */
function holdBorderAt(at: Point) {
  return (v: View): View | null => {
    const line = heldLineAt(v.plan, at, LINE_REACH_PX);
    if (!line) {
      throw new Error('no border at ' + at.x + ',' + at.y);
    }
    return {plan: v.plan, points: [], line: line.ref};
  };
}

/** Start again (`startAgain` in App.tsx): the page without its template, with this plugin's lines to take away. */
function startAgain(kind: TemplateKind) {
  return (v: View): View | null => {
    const {page, lines} = startAgainPage(kind);
    const done = addRequest(withPage(v.plan, page), {kind: 'start', lines, panels: []});
    if (!done.plan) {
      throw new Error('start again refused: ' + done.message);
    }
    return {plan: done.plan, points: selectionAfter(done.plan), line: null};
  };
}

/** Holds the newest planned line, as a tap on it does. */
const holdNewest = (v: View): View | null => ({plan: v.plan, points: v.points, line: newest(v.plan)});

/** What the first move of the held line's middle grip works out before the line follows the pen (`heldSnapTargets`). */
const firstDrag = (v: View): View | null => {
  const held = v.line && heldLine(v.plan, v.line);
  const targets = held && heldSnapTargets(v.plan, held.ref, v.points);
  if (!targets || targets({a: held.ends[0], b: held.ends[1], direction: held.direction}).length === 0) {
    throw new Error('no places for the held line');
  }
  return v;
};

const undo: Scene = {name: '  undo', run: () => null, undo: true};
/** A press followed by Undo. */
const andUndo = (name: string, run: Scene['run']): Scene[] => [{name, run}, undo];
/** Redo, then Undo again, so the presses after it start where they did (TASK-0111). Both only give back a plan that is kept. */
const redo: Scene = {name: '  redo', run: () => null, redo: true};

/** A point well inside a panel of the owner's page, from its four corners. */
const inside = (corners: Point[]): Point => ({x: corners.reduce((s, c) => s + c.x, 0) / 4, y: corners.reduce((s, c) => s + c.y, 0) / 4});

/**
 * Every other press on the owner's page, each followed by Undo: Remove, Merge, Border width, Border colour, Gaps, slanting a
 * planned line, moving a border on the page, Start again and Clear drawing.
 */
function otherPresses(kind: TemplateKind): Scene[] {
  const slanted = kind === 'slanted';
  const rects = templatePanels();
  const at = slanted ? SLANTED_PANELS.map(inside) : rects.map(middleOf);
  // Panels across a level gap, across the slanted cut (or an upright gap), and three into an L.
  const level = slanted ? [at[2], at[4]] : [at[0], at[2]];
  const cut = slanted ? [at[0], at[2]] : [at[0], at[1]];
  const ell = slanted ? [at[2], at[4], at[5]] : [at[0], at[1], at[2]];
  // The level border between the left foot strip and the panel above it; the slanted cut in the left column.
  const levelBorder = slanted ? {x: 527, y: 2268} : {x: middleOf(rects[0]).x, y: rects[0].bottom + 24};
  const lineAt = slanted ? {x: 743, y: 958} : middleOf(rects[0]);
  const foot = slanted ? at[4] : at[5];
  // The left side of a panel at the edge: the left foot strip on the owner's page, the first panel on the other.
  const outer = slanted ? {x: 117, y: 2370} : {x: rects[0].left, y: middleOf(rects[0]).y};
  const outerPanel = slanted ? at[4] : middleOf(rects[0]);
  return [
    {name: '(select one panel)', run: selectOnly([foot])},
    ...andUndo('remove the borders of a panel', removePanels),
    redo,
    undo,
    // TASK-0108: the empty place the border leaves.
    {name: '(take its border off)', run: removePanels},
    undo,
    // TASK-0117, TASK-0119: the borders off, and Border off black bringing them back to the kept shape.
    {name: '(select one panel)', run: selectOnly([foot])},
    {name: '(take its border off)', run: removePanels},
    {name: 'bring all four back', run: bringBack},
    undo,
    undo,
    {name: '(select nothing)', run: selectOnly([])},
    {name: '(hold an outer border on the page)', run: holdBorderAt(outer)},
    ...andUndo('take a held outer border off', removeLine),
    {name: '(select one panel)', run: selectOnly([foot])},
    {name: '(take its border off)', run: removePanels},
    {name: '(select nothing)', run: selectOnly([])},
    {name: 'tap an empty place', run: tapPanel(foot)},
    ...andUndo('border width, an empty place selected', pickSetting('width', {width: 864})),
    undo,
    {name: '(select one panel)', run: selectOnly([foot])},
    ...andUndo('border width, a panel selected', pickSetting('width', {width: 864})),
    ...andUndo('border colour, a panel selected', pickSetting('colour', {colour: 157})),
    ...andUndo('clear drawing, a panel selected', clearDrawing),
    {name: '(select two panels, a level gap)', run: selectOnly(level)},
    ...andUndo('merge across a level gap', merge),
    {name: '(select two panels, ' + (slanted ? 'the slanted cut)' : 'an upright gap)'), run: selectOnly(cut)},
    ...andUndo(slanted ? 'merge across the slanted cut' : 'merge across an upright gap', merge),
    {name: '(select three panels, an L)', run: selectOnly(ell)},
    ...andUndo('merge into an L', merge),
    {name: '(select nothing)', run: selectOnly([])},
    // TASK-0106: with none selected a line cuts every panel it crosses (the level one, a row; the upright one, a column).
    ...andUndo('a level line, none selected', newLine('a level line, none selected', slanted ? {x: 743, y: 958} : {x: 60, y: middleOf(rects[2]).y}, 'stacked')),
    ...andUndo('an upright line, none selected', newLine('an upright line, none selected', slanted ? {x: 700, y: 60} : {x: middleOf(rects[0]).x, y: 60}, 'sideBySide')),
    {name: 'move a level border on the page', run: moveBorder(levelBorder, {x: 0, y: -40})},
    // TASK-0139: the places are measured at the first drag after the move.
    {name: 'first drag after a moved border', run: firstDrag},
    undo,
    // TASK-0107: with none selected the borders in line go along.
    ...andUndo('move a level border and those in line', moveBorder(levelBorder, {x: 0, y: -40}, true)),
    ...andUndo('move an outer border and those in line', moveBorder(outer, {x: 40, y: 0}, true)),
    ...(slanted ? andUndo('move the slanted border on the page', moveBorder({x: 500, y: 1915}, {x: 0, y: -40})) : []),
    {name: '(hold a level border on the page)', run: holdBorderAt(levelBorder)},
    ...andUndo('remove the held border on the page', removeLine),
    {name: '(select nothing)', run: selectOnly([])},
    // An outer border on the page (TASK-0105): slanted with an end grip, the slanted one moved, and a line cut in its panel.
    {name: '(hold an outer border on the page)', run: holdBorderAt(outer)},
    {name: 'slant an outer border with an end grip', run: slantLine},
    {name: 'move the slanted outer border', run: moveHeld({x: 20, y: 0})},
    undo,
    {name: 'a line in the panel after the slant', run: newLine('a line after a slant', outerPanel, 'stacked', false, true)},
    undo,
    undo,
    {name: '(select nothing)', run: selectOnly([])},
    {name: '(a line, held)', run: newLine('a line', lineAt, 'stacked', false, true)},
    {name: '(hold it)', run: holdNewest},
    ...andUndo('border width, a line held', pickSetting('width', {width: 864})),
    ...andUndo('border colour, a line held', pickSetting('colour', {colour: 157})),
    ...andUndo('gaps, a line held', pickSetting('gaps', {gap: 'stacked', px: 32})),
    ...andUndo('slant the line with an end grip', slantLine),
    ...andUndo('remove the only planned line', removeLine),
    {name: '(a second line, in another panel)', run: newLine('a second line', slanted ? {x: 1392, y: 500} : middleOf(rects[1]), 'stacked', false, true)},
    {name: '(hold the first line)', run: v => ({plan: v.plan, points: v.points, line: oldest(v.plan)})},
    ...andUndo('remove the older of two planned lines', removeLine),
    {name: '(select nothing)', run: selectOnly([])},
    ...andUndo('border width, nothing selected', pickSetting('width', {width: 864})),
    ...andUndo('border colour, nothing selected', pickSetting('colour', {colour: 157})),
    ...andUndo('gaps, nothing selected', pickSetting('gaps', {gap: 'stacked', px: 32})),
    ...andUndo('start again', startAgain(kind)),
  ];
}

// ---- the owner's session on version 0.0.20 (TASK-0088, TASK-0085 fourth round) -----------------------------------------

const cutLine = (name: string, draft: RequestDraft) =>
  askFor(name, () => draft);
const uprightAt = (x: number, panels: Point[]): RequestDraft => ({kind: 'line', line: {a: {x, y: 0}, b: {x, y: 2560}, direction: 'sideBySide'}, options: OPTIONS, panels});
const levelAt = (y: number, panels: Point[]): RequestDraft => ({kind: 'line', line: {a: {x: 0, y}, b: {x: 1920, y}, direction: 'stacked'}, options: OPTIONS, panels});

/**
 * Seven cuts on a new page, one of them slanted, then one panel selected and a Border width picked: the session of the
 * log of version 0.0.20, in its order (as in `__tests__/stylePick.test.ts`).
 */
const SEVEN_CUTS: Scene[] = [
  {name: 'upright line', run: cutLine('upright 1339', uprightAt(1339, [{x: 900, y: 1200}]))},
  {name: 'slanted line across both halves', run: cutLine('slanted', {kind: 'line', line: {a: {x: 120, y: 1998}, b: {x: 1800, y: 318}, direction: 'stacked'}, options: OPTIONS, panels: [{x: 400, y: 600}, {x: 1600, y: 1500}]})},
  {name: 'a line after a slanted line', run: cutLine('upright 765', uprightAt(765, [{x: 400, y: 600}, {x: 400, y: 2300}]))},
  {name: 'level line, three panels', run: cutLine('level 2197', levelAt(2197, [{x: 400, y: 2300}, {x: 1000, y: 2300}, {x: 1600, y: 2300}]))},
  {name: 'level line, two panels', run: cutLine('level 1022', levelAt(1022, [{x: 400, y: 500}, {x: 1600, y: 1500}]))},
  {name: 'level line, one panel', run: cutLine('level 453', levelAt(453, [{x: 1000, y: 300}]))},
  {name: 'level line, one panel again', run: cutLine('level 1754', levelAt(1754, [{x: 1000, y: 1900}]))},
  {name: 'select one panel', run: tapPanel({x: 1579, y: 1679})},
  ...andUndo('border width, one panel after seven cuts', pickSetting('width', {width: 960})),
  ...andUndo('border colour, one panel after seven cuts', pickSetting('colour', {colour: 157})),
  // Not in the log of 0.0.20: Select all came later (TASK-0091), so it goes after the owner's presses and leaves them as they were.
  {name: 'select all', run: selectAll},
  {name: 'unselect all', run: selectOnly([])},
];

/**
 * ISS-0009 (version 0.0.51, TASK-0176): Grid 2 across and 4 down on an empty page, the lower four panels unselected, the
 * upright cut held beside the upper four and moved twice, then a lower piece and a level cut. The tablet logged 3.6 to 4.5 s
 * for such a move.
 */
function gridScenes(): Scene[] {
  const {width, height} = SIZE_1920;
  const column = width / 4;
  const row = (i: number) => height / 2 + (i - 1.5) * ((height - 240) / 4);
  const hold = (name: string, at: Point, points?: Point[]): Scene => ({
    name,
    run: v => {
      const line = heldLineAt(v.plan, at, LINE_REACH_PX, points ?? v.points);
      if (!line) {
        throw new Error(name + ': no cut there');
      }
      return {plan: v.plan, points: points ?? v.points, line: line.ref};
    },
  });
  const move = (name: string, by: Point): Scene => ({name, run: moveHeld(by)});
  const grid: Scene = {
    name: 'Grid of 2 by 4',
    run: v => {
      const done = pressWay(v.plan, [{x: width / 2, y: height / 2}], {kind: 'grid', across: 2, down: 4}, OPTIONS);
      if (!done.plan) {
        throw new Error('grid refused: ' + done.message);
      }
      return {plan: done.plan, points: done.selection, line: null};
    },
  };
  return [
    grid,
    ...[2, 3].flatMap(i => [column, 3 * column].map((x): Scene => ({name: 'unselect a lower panel', run: tapPanel({x, y: row(i)})}))),
    hold('hold the upright cut', {x: width / 2, y: row(0)}),
    {name: '(first drag)', run: firstDrag},
    move('move the held cut', {x: 60, y: 0}),
    move('move it again', {x: 60, y: 0}),
    hold('hold a lower piece, none selected', {x: width / 2 - 30, y: row(3)}, []),
    move('move the lower piece', {x: 60, y: 0}),
    hold('hold the middle level cut', {x: column, y: height / 2}, []),
    move('move the level cut', {x: 0, y: 40}),
  ];
}

/** The replay on a fresh page: every row, as the main page would log it. */
export function replay(page: PlanPage, scenes: Scene[], startPoints: (plan: Plan) => Point[]): Row[] {
  const rows: Row[] = [];
  const open = pressRow('open (calculation only)', {plan: emptyPlan(page), points: [], line: null}, (v, parts) => {
    derived(v.plan, [], null, parts);
    return {plan: v.plan, points: startPoints(v.plan), line: null};
  });
  rows.push(open.row);
  const history: View[] = [];
  let view = open.view;
  const undone: View[] = [];
  for (const s of scenes) {
    if (s.undo || s.redo) {
      const back = (s.redo ? undone : history).pop()!;
      (s.redo ? history : undone).push(view);
      const parts: Parts = {};
      const c0 = counters();
      const t1 = now();
      derived(back.plan, back.points, null, parts);
      rows.push({name: s.name, plan: 0, derived: now() - t1, after: 0, parts, notes: notesSince(c0), way: '-'});
      view = back;
      continue;
    }
    const before = view;
    const r = pressRow(s.name, view, s.run);
    rows.push(r.row);
    if (r.view.plan !== before.plan) {
      undone.length = 0;
      history.push(before);
    }
    view = r.view;
  }
  return rows;
}

const ROUNDS = Number(process.env.SPEED_ROUNDS ?? 1);
/** How many times as long the tablet takes as this measure, from the same presses in its log (10 to 27; TASK-0085). */
const TABLET_FACTOR = 15;
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

function table(title: string, runs: Row[][]): string {
  const first = runs[0];
  const lines = first.map((row, i) => {
    const pick = (f: (r: Row) => number) => median(runs.map(rs => f(rs[i])));
    const names = Object.keys(row.parts);
    const parts = names
      .map(n => [n, pick(r => r.parts[n] ?? 0)] as const)
      .filter(([, ms]) => ms >= 1)
      .sort((a, b) => b[1] - a[1])
      .map(([n, ms]) => n + ' ' + ms.toFixed(1))
      .join(', ') + (row.notes ? '  [' + row.notes + ']' : '');
    const [p, d, a] = [pick(r => r.plan), pick(r => r.derived), pick(r => r.after)];
    const tablet = Math.round(((p + d) * TABLET_FACTOR) / 10) * 10;
    return [row.name.padEnd(40), p.toFixed(1).padStart(8), d.toFixed(1).padStart(8), a.toFixed(1).padStart(8), (p + d).toFixed(1).padStart(8), String(tablet).padStart(7), ' ' + row.way.padEnd(13), ' ' + parts].join(' ');
  });
  return (
    title +
    '\n' +
    ['press'.padEnd(40), '    plan', ' derived', '   after', '   shown', ' tablet', ' way'.padEnd(14)].join(' ') +
    '  (ms, median of ' +
    ROUNDS +
    '; tablet = shown × ' +
    TABLET_FACTOR +
    '; way: what the press itself was worked out on; parts of 1 ms and more)\n' +
    lines.join('\n') +
    '\n'
  );
}

describe('a press on pages like the owner\'s (npm run speed:tablet)', () => {
  const out: string[] = [];
  afterAll(() => process.stdout.write('\n' + out.join('\n') + (PROFILE ? '\n' + profiles.join('\n') : '')));

  const centreOfArea = (plan: Plan) => {
    const a = emptyAreaOf(plan);
    return a ? [{x: (a.left + a.right) / 2, y: (a.top + a.bottom) / 2}] : [];
  };

  it('an empty page: a cut of a Grid of 2 by 4 moved (ISS-0009)', () => {
    const page = (): PlanPage => ({...planPageOf([]), planOn: 'outlines'});
    const runs = Array.from({length: ROUNDS}, () => replay(page(), gridScenes(), () => []));
    out.push(table('Empty page: a cut of a Grid of 2 by 4 moved', runs));
    profiles.push('^^ Grid of 2 by 4');
  });

  it('a page with a ruled template, which counts as new', () => {
    const runs = Array.from({length: ROUNDS}, () => replay(templatePage('ruled'), NEW_PAGE, centreOfArea));
    out.push(table('Ruled template, a new page', runs));
    profiles.push('^^ ruled template');
  });

  it("The owner's page: a template with a slanted cut across two columns", () => {
    const runs = Array.from({length: ROUNDS}, () => replay(templatePage('slanted'), SLANTED, () => []));
    out.push(table('Template with a slanted cut (the owner\'s page)', runs));
    profiles.push('^^ the owner\'s page');
  });

  it("The owner's page: the other presses, each followed by Undo", () => {
    const runs = Array.from({length: ROUNDS}, () => replay(templatePage('slanted'), otherPresses('slanted'), () => []));
    out.push(table("The owner's page: the other presses", runs));
    profiles.push("^^ the owner's page, the other presses");
  });

  it("The owner's page: a planned line moved after a panel's borders were taken off", () => {
    const at = SLANTED_PANELS.map(inside);
    const scenes: Scene[] = [
      {name: '(a line)', run: newLine('first', {x: 743, y: 958}, 'stacked', false, true)},
      {name: '(select one panel)', run: selectOnly([at[4]])},
      {name: '(take its border off)', run: removePanels},
      {name: 'move the line after a border was taken off', run: moveLine(oldest)},
    ];
    const runs = Array.from({length: ROUNDS}, () => replay(templatePage('slanted'), scenes, () => []));
    out.push(table("The owner's page: a planned line moved after a border was taken off", runs));
    profiles.push("^^ the owner's page, a line moved after a border was taken off");
  });

  it('the page of six panels: the other presses, each followed by Undo', () => {
    const runs = Array.from({length: ROUNDS}, () => replay(templatePage('panels'), otherPresses('panels'), () => []));
    out.push(table('Template of six panels: the other presses', runs));
    profiles.push('^^ six panels, the other presses');
  });

  it('a page whose template has six panels', () => {
    const runs = Array.from({length: ROUNDS}, () => replay(templatePage('panels'), panelScenes(), () => []));
    out.push(table('Template of six panels', runs));
  });

  it("The owner's session on 0.0.20: seven cuts on a new page, one panel selected, a Border width picked", () => {
    const runs = Array.from({length: ROUNDS}, () => replay({...planPageOf([]), planOn: 'outlines'}, SEVEN_CUTS, () => []));
    out.push(table('Seven cuts on a new page, then a pick on one panel (0.0.20)', runs));
  });

  it('the page of npm run speed: 10 panels of this plugin, no template', () => {
    const scenes: Scene[] = panelScenes().map(s => s);
    const runs = Array.from({length: ROUNDS}, () => replay({...planPageOf(pageElements(10, 400)), planOn: 'outlines'}, scenes, () => []));
    out.push(table('Panels of this plugin, no template', runs));
  });
});
