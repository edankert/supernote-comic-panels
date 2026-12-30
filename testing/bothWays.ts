/**
 * The comparison of the two ways a plan can be worked out (FEAT-0011, TASK-0079): on the page's 4 px cells, as the plugin has
 * always done, and on panel outlines. Each answer of `src/requests.ts` is worked out on a page with `planOn` 'cells' and
 * again on the same page with `planOn` 'outlines', and the two answers must agree: the planned changes, the sentences, the
 * refusals, the held lines, the selection, the panel and the border under a tap, the slant check, the ways offered and the
 * settings shown. Numbers may differ by at most `TOLERANCE`. Nothing here calls the device.
 *
 * Two uses:
 * - `bothWays` wraps the module for `jest.mock`, so the cases of `__tests__/requests.test.ts` run unchanged on cells while
 *   every call is noted; `checkBothWays` then repeats the noted calls on outlines and compares (`__tests__/planBothWays.test.ts`).
 * - `probe` asks a plan every question a tap on the working page asks, for the random plans (`testing/randomPlans.ts`).
 *
 * This file must not import `src/requests.ts` itself: under `jest.mock` that import would be the wrapped module.
 */
import type {LineOptions, SelectedPanel} from '../src/edits';
import type {Point} from '../src/geometry';
import {LINE_REACH_PX} from '../src/plan';
import type * as RequestsModule from '../src/requests';
import type {HeldRef, Plan, PlanOn, PlanPage} from '../src/requests';

type Requests = typeof RequestsModule;

/** How far two numbers may lie apart and still count as the same answer. */
export const TOLERANCE = 0.000001;

type Thing = Record<string, unknown>;
const isThing = (x: unknown): x is Thing => typeof x === 'object' && x !== null;
const isPlain = (x: unknown): x is Thing => isThing(x) && (Object.getPrototypeOf(x) === Object.prototype || Array.isArray(x));
/** A plan: its page, its steps and the number of the next request. */
export const isPlan = (x: unknown): x is Plan => isPlain(x) && 'steps' in x && 'page' in x && 'nextId' in x;
/** The page a plan is worked out on: its cells, its size and its margins. */
export const isPage = (x: unknown): x is PlanPage => isPlain(x) && 'walls' in x && 'size' in x && 'margin' in x && !('changes' in x);

// ---- Comparing two answers ------------------------------------------------------------------------------------------

/** A value in a difference, cut short. */
function shown(x: unknown): string {
  if (ArrayBuffer.isView(x)) {
    return x.constructor.name + ' of ' + (x as Uint8Array).length;
  }
  let text: string;
  try {
    text = JSON.stringify(x) ?? String(x);
  } catch {
    text = String(x);
  }
  return text.length > 160 ? text.slice(0, 157) + '...' : text;
}

/**
 * How many bytes at the start of two arrays of bytes of one length are sure to be the same, found four bytes at a time: the
 * cells of a page are compared many times in a test (TASK-0123). 0 for any other arrays.
 */
function sameStart(p: Uint8Array, q: Uint8Array): number {
  if (p.BYTES_PER_ELEMENT !== 1 || q.BYTES_PER_ELEMENT !== 1 || p.byteOffset % 4 || q.byteOffset % 4) {
    return 0;
  }
  const words = Math.floor(p.length / 4);
  const a = new Uint32Array(p.buffer, p.byteOffset, words);
  const b = new Uint32Array(q.buffer, q.byteOffset, words);
  let i = 0;
  while (i < words && a[i] === b[i]) {
    i++;
  }
  return 4 * i;
}

/**
 * The first place where two answers differ, as a path and the two values; null when they agree. A plan is compared without
 * its page, which differs in `planOn` only. Functions are not compared. A key that holds `undefined` counts as missing.
 */
export function firstDifference(a: unknown, b: unknown, path = 'answer'): string | null {
  if (a === b) {
    return null;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= TOLERANCE || (Number.isNaN(a) && Number.isNaN(b)) ? null : `${path}: ${a} against ${b}`;
  }
  if (typeof a === 'function' && typeof b === 'function') {
    return null;
  }
  if (!isThing(a) || !isThing(b)) {
    return `${path}: ${shown(a)} against ${shown(b)}`;
  }
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    const [p, q] = [a as unknown as Uint8Array, b as unknown as Uint8Array];
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || p.length !== q.length) {
      return `${path}: ${shown(a)} against ${shown(b)}`;
    }
    for (let i = sameStart(p, q); i < p.length; i++) {
      if (p[i] !== q[i]) {
        return `${path}[${i}]: ${p[i]} against ${q[i]}`;
      }
    }
    return null;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return `${path}: ${shown(a)} against ${shown(b)}`;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return `${path}.length: ${a.length} against ${b.length} (${shown(a)} against ${shown(b)})`;
    }
    for (let i = 0; i < a.length; i++) {
      const d = firstDifference(a[i], b[i], `${path}[${i}]`);
      if (d) {
        return d;
      }
    }
    return null;
  }
  if (a instanceof Map || a instanceof Set) {
    return b instanceof Map || b instanceof Set ? firstDifference([...a], [...b], path) : `${path}: ${shown(a)} against ${shown(b)}`;
  }
  const skip = isPlan(a) && isPlan(b) ? 'page' : isPage(a) && isPage(b) ? 'planOn' : null;
  const [p, q] = [a as Thing, b as Thing];
  const keys = new Set([...Object.keys(p), ...Object.keys(q)]);
  for (const key of keys) {
    if (key === skip || (p[key] === undefined && q[key] === undefined)) {
      continue;
    }
    const d = firstDifference(p[key], q[key], `${path}.${key}`);
    if (d) {
      return d;
    }
  }
  return null;
}

// ---- The same plan on the other way ---------------------------------------------------------------------------------

const otherPages = new WeakMap<PlanPage, PlanPage>();
/** The same page worked out the other way. The same page gives the same copy, so `withPage` still sees one page. */
export function pageOn(page: PlanPage, planOn: PlanOn): PlanPage {
  if ((page.planOn ?? 'cells') === planOn) {
    return page;
  }
  const known = otherPages.get(page);
  if (known) {
    return known;
  }
  const other = {...page, planOn};
  otherPages.set(page, other);
  return other;
}

/** For a plan on cells, the plan the same presses made on outlines. */
const shadows = new WeakMap<Plan, Plan>();

/**
 * The plan on outlines that goes with a plan on cells: the one the same calls made, or else a copy on the outlines page.
 * The copy has steps of its own, so nothing kept with a step on cells (`keptOf` in requests.ts) is used on outlines.
 */
function shadowOf(plan: Plan): Plan {
  const known = shadows.get(plan);
  if (known) {
    return known;
  }
  const copy = {...plan, page: pageOn(plan.page, 'outlines'), steps: plan.steps.map(s => ({...s}))};
  shadows.set(plan, copy);
  return copy;
}

/** The arguments of a call with each plan and page swapped for its outlines twin. Parts without one stay the same objects. */
function onOutlinesArgs(x: unknown, depth = 0): unknown {
  if (isPlan(x)) {
    return shadowOf(x);
  }
  if (isPage(x)) {
    return pageOn(x, 'outlines');
  }
  if (depth > 4 || !isPlain(x)) {
    return x;
  }
  if (Array.isArray(x)) {
    const out = x.map(v => onOutlinesArgs(v, depth + 1));
    return out.some((v, i) => v !== x[i]) ? out : x;
  }
  const out: Thing = {};
  let changed = false;
  for (const [key, v] of Object.entries(x)) {
    out[key] = onOutlinesArgs(v, depth + 1);
    changed ||= out[key] !== v;
  }
  return changed ? out : x;
}

/** True when a call is about a plan or a page, so it can be worked out both ways. */
function aboutAPlan(x: unknown, depth = 0): boolean {
  if (isPlan(x) || isPage(x)) {
    return true;
  }
  if (depth > 3 || !isPlain(x)) {
    return false;
  }
  return Object.values(x).some(v => aboutAPlan(v, depth + 1));
}

/** Notes each plan on outlines as the twin of the plan on cells in the same place of the two answers. */
function pairPlans(cells: unknown, outlines: unknown, depth = 0): void {
  if (isPlan(cells) && isPlan(outlines)) {
    if (!shadows.has(cells)) {
      shadows.set(cells, outlines);
    }
    return;
  }
  if (depth > 4 || !isPlain(cells) || !isPlain(outlines)) {
    return;
  }
  const [c, o] = [cells as Thing, outlines as Thing];
  for (const key of Object.keys(c)) {
    pairPlans(c[key], o[key], depth + 1);
  }
}

// ---- Every call of a test, both ways ----------------------------------------------------------------------------------

type Call = {name: string; args: unknown[]; result?: unknown; error?: unknown};
let actualModule: Requests | null = null;
let calls: Call[] = [];

/**
 * The module for `jest.mock('../src/requests', ...)`: each function answers on cells as before, and each call about a plan
 * is noted, to be worked out again on outlines after the test (`checkBothWays`). Working it out later keeps a test that
 * counts calls with `jest.spyOn` counting only its own.
 */
export function bothWays(actual: Requests): Requests {
  actualModule = actual;
  const wrapped: Thing = {};
  for (const name of Object.keys(actual)) {
    const value = (actual as unknown as Thing)[name];
    if (typeof value !== 'function') {
      wrapped[name] = value;
      continue;
    }
    const fn = value as (...args: unknown[]) => unknown;
    wrapped[name] = (...args: unknown[]) => {
      if (!aboutAPlan(args)) {
        return fn(...args);
      }
      try {
        const result = fn(...args);
        calls.push({name, args, result});
        return result;
      } catch (error) {
        calls.push({name, args, error});
        throw error;
      }
    };
  }
  return wrapped as unknown as Requests;
}

/** The presses: the calls whose answer holds a new plan. Such a plan is asked every question of a tap (`probe`) both ways. */
const PRESSES = new Set(['addRequest', 'changeRequest', 'removeRequest', 'workOutAll', 'changeLine', 'addLine', 'removeHeld', 'pressWay', 'changeSetting', 'withPage', 'emptyPlan']);

/**
 * Works the calls noted since the last check out again on outlines, in the same order, and compares each answer with the
 * one on cells. Each plan a press made is also asked the cheap questions of a tap (`probe` without lines and taps), and the
 * last one every question in `last`. The first difference, with the call it came from, or null.
 */
export function checkBothWays(last: Questions): string | null {
  const noted = calls;
  calls = [];
  const mod = actualModule;
  if (!mod) {
    return null;
  }
  const fns = mod as unknown as Record<string, (...args: unknown[]) => unknown>;
  const probed = new Set<Plan>();
  let newest: {plan: Plan; where: string} | null = null;
  for (const [i, call] of noted.entries()) {
    const args = onOutlinesArgs(call.args) as unknown[];
    let result: unknown;
    let error: unknown;
    try {
      result = fns[call.name](...args);
    } catch (e) {
      error = e;
    }
    const where = `call ${i + 1} of ${noted.length}, ${call.name}`;
    if ((call.error === undefined) !== (error === undefined)) {
      return `${where}: ${call.error === undefined ? 'answered' : 'threw ' + String(call.error)} on cells, ${error === undefined ? 'answered' : 'threw ' + String(error)} on outlines`;
    }
    const d = call.error !== undefined ? firstDifference(String(call.error), String(error), 'error') : firstDifference(call.result, result);
    if (d) {
      return `${where}: ${d}`;
    }
    pairPlans(call.result, result);
    const made = call.result && PRESSES.has(call.name) ? (isPlan(call.result) ? call.result : (call.result as {plan?: Plan | null}).plan) : null;
    if (made && !probed.has(made)) {
      probed.add(made);
      newest = {plan: made, where};
      const p = probeBoth(mod, made, shadowOf(made), {now: last.now, lines: false, panelSpacing: null, tapSpacing: null});
      if (p) {
        return `${where}, the plan it made: ${p}`;
      }
    }
  }
  const p = newest && probeBoth(mod, newest.plan, shadowOf(newest.plan), last);
  return p ? `${newest?.where}, the last plan made: ${p}` : null;
}

// ---- Every question of a tap ------------------------------------------------------------------------------------------

/** What the page takes from a panel. */
export function panelView(panel: SelectedPanel | undefined | null) {
  return panel ? {point: panel.point, bounds: panel.bounds, rects: panel.rects, emptyPage: panel.emptyPage, region: panel.region} : null;
}

/** The taps of a probe: every `spacing` page pixels, the first half a spacing in from the corner. */
export function tapsOver(plan: Plan, spacing: number): Point[] {
  const {width, height} = plan.page.size;
  const taps: Point[] = [];
  for (let y = spacing / 2; y < height; y += spacing) {
    for (let x = spacing / 2; x < width; x += spacing) {
      taps.push({x, y});
    }
  }
  return taps;
}

/**
 * Which questions a probe asks. `now` are the settings for new lines. `lines` asks about each line that can be held;
 * `panelSpacing` and `tapSpacing` are the distances between taps in page pixels, null for none. On cells the line under a
 * tap costs 4 to 40 ms a tap and a slant check up to 70 ms, so the costly questions are asked on fewer plans.
 */
export type Questions = {now: LineOptions; lines: boolean; panelSpacing: number | null; tapSpacing: number | null};

/**
 * Every question the working page asks a plan, as one answer to compare.
 * - For the selection after the newest press: the panels, the ways offered and shown, and the settings shown.
 * - The held lines (`heldLines`) and the cells with the planned lines (`planWalls`).
 * - With `lines`, for each planned line that can be held and each border found under a tap: where it lies (`heldLine`),
 *   its slant check (`whyNoSlant`) and the settings shown while it is held.
 * - Whether the page is new, its dashed area, the numbers of the planned clears, and whether the selection can be merged.
 * - With `panelSpacing`, whether Merge is offered for pairs and a triple of the panels found under the taps (`merges`).
 * - With `panelSpacing`, for taps that far apart: the panel under the tap (`panelsAt`), and what the tap does to the
 *   selection after the newest press (`toggleAt`).
 * - With `tapSpacing`, for taps that far apart: the line or border under the tap (`heldLineAt`) and why there is none
 *   (`whyNoLineAt`).
 * `tapIsKnown` is left out: it says how much work a tap takes, which is what the outlines change, not what the tap finds.
 */
export function probe(mod: Requests, plan: Plan, {now, lines, panelSpacing, tapSpacing}: Questions) {
  const refs = new Map<string, HeldRef>();
  const held = mod.heldLines(plan);
  held.forEach(l => refs.set(JSON.stringify(l.ref), l.ref));
  // Keyed by the tap, so a difference names the place: `probe.taps.(200,40).line`.
  const byTap = <T>(spacing: number | null, ask: (p: Point) => T): Record<string, T> => Object.fromEntries((spacing ? tapsOver(plan, spacing) : []).map(p => [`(${p.x},${p.y})`, ask(p)]));
  const taps = byTap(tapSpacing, p => {
    const line = mod.heldLineAt(plan, p, LINE_REACH_PX);
    if (line) {
      refs.set(JSON.stringify(line.ref), line.ref);
    }
    return {line, why: mod.whyNoLineAt(plan, p, LINE_REACH_PX)};
  });
  const selection = mod.selectionAfter(plan);
  const selected = mod.panelsAt(plan, selection);
  const panels = byTap(panelSpacing, p => ({panel: panelView(mod.panelsAt(plan, [p])[0]), toggle: mod.toggleAt(plan, selection, p)}));
  // Whether Merge is offered for other selections: each panel found under the taps with the next one and the one after,
  // and the first three together, so panels that face each other and panels that do not are both asked about.
  const distinct: SelectedPanel[] = [];
  for (const p of panelSpacing ? tapsOver(plan, panelSpacing) : []) {
    const found = mod.panelsAt(plan, [p])[0];
    if (found && !found.emptyPage && !distinct.some(d => d.bounds.left === found.bounds.left && d.bounds.top === found.bounds.top && d.bounds.right === found.bounds.right && d.bounds.bottom === found.bounds.bottom)) {
      distinct.push(found);
    }
  }
  const merges = distinct.flatMap((d, i) => [distinct[i + 1], distinct[i + 2]].flatMap(e => (e ? [mod.canMergeIn(plan, [d, e])] : [])));
  if (distinct.length >= 3) {
    merges.push(mod.canMergeIn(plan, distinct.slice(0, 3)));
  }
  // In this order the first difference names the plainest question: the lines asked about come from the taps.
  return {
    selection,
    selected: selected.map(panelView),
    page: {isNew: mod.pageIsNew(plan), emptyArea: mod.emptyAreaOf(plan), clears: mod.clearLabelsOf(plan), mergeable: mod.canMergeIn(plan, selected), resolved: mod.selectionOf(plan, selection)},
    ways: mod.waysOffered(plan, selection),
    shown: mod.waysShown(plan, selection),
    settings: mod.settingsShown(plan, selection, null, now),
    held,
    taps,
    panels,
    merges,
    lines: [...(lines ? refs.values() : [])].map(ref => ({ref, line: mod.heldLine(plan, ref), noSlant: mod.whyNoSlant(plan, ref), settings: mod.settingsShown(plan, selection, ref, now)})),
    walls: mod.planWalls(plan),
  };
}

/** The first difference between the answers of a plan on cells and its twin on outlines to every question of a tap. */
export function probeBoth(mod: Requests, cells: Plan, outlines: Plan, how: Questions): string | null {
  return firstDifference(probe(mod, cells, how), probe(mod, outlines, how), 'probe');
}
