/**
 * Random plans worked out both ways (FEAT-0011, TASK-0079). A seed makes a page and a list of presses; the presses are made
 * on the page twice, once worked out on cells and once on outlines, and after each press the two must answer every question
 * of the working page the same (`probe` in `testing/bothWays.ts`). On a difference the list is made as short as it can be
 * while a difference stays, and the seed, the page, the presses left and the first difference are printed.
 *
 * The presses are data that do not depend on the plan, so a shorter list can be tried again. Only a selected line is found
 * from the plan: the press holds a number from 0 to 1 that picks one of the lines and borders there are.
 *
 * Three kinds of page: lines of this plugin, a template (with its ink pixel by pixel) and a blank page. The panels are in
 * rows of one or two, with gaps of 0, 16 or 48 px, sometimes a slanted cut between two panels and sometimes a loose
 * straight line inside a panel. On a quarter of the seeds the cut between two rows slants across the whole page, as on
 * the owner's page, so the panels above and below it have a slanted side (`tiltedSeed`). The presses reach the other awkward pages themselves: L shapes by Merge, thin gaps and
 * slanted lines by a moved end grip.
 */
import {heldMiddle, isConvexRegion, isRectangle, plannedLines, removedPageLines, type LineGrip, type LineOptions} from '../src/edits';
import type {Point, Size} from '../src/geometry';
import type {InkPixels} from '../src/inkPixels';
import {sameMargins, type LayoutId} from '../src/layouts';
import type {PanelSources, ReadElement} from '../src/panels';
import {applyPageStrokes, emptyGrid, type PageStroke} from '../src/pixels';
import {LINE_REACH_PX, pageLinesFor, writeTag} from '../src/plan';
import {FIRST_LAYOUTS} from './plainGrids';
import * as requests from '../src/requests';
import type {Attempt, Plan, PlanOn, PlanPage, PlanStore, SettingChange} from '../src/requests';
import {firstDifference, probe, tapsOver} from './bothWays';

type Requests = typeof requests;

// ---- Random numbers ---------------------------------------------------------------------------------------------------

/** Numbers from 0 to 1 that start from a seed, the same each time (mulberry32). */
/* eslint-disable no-bitwise -- the generator is defined in bits */
export function randomFrom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* eslint-enable no-bitwise */

// ---- Pages ------------------------------------------------------------------------------------------------------------

export type PageKind = 'own' | 'template' | 'blank';
/** A side from corner to corner. */
type Segment = [Point, Point];
/**
 * A page as data: its kind, size and margin, each panel by its four corners (top left, top right, bottom right, bottom
 * left), and a loose straight line, or null.
 */
export type PageSpec = {kind: PageKind; size: Size; margin: number; panels: Point[][]; loose: Segment | null};

const SIZE: Size = {width: 700, height: 900};
const LAYERS = [
  {layerId: 1, name: 'Panels'},
  {layerId: 2, name: 'Other'},
];
const TICKED = new Set([1]);
const BORDER_PX = 6;

/**
 * A random page of this kind: 1 to 3 rows of 1 or 2 panels. With `tilt`, the cut between two rows slants across the whole
 * page: the bottom corners of one row and the top corners of the next move up or down by the same slope. `tilt` is a stream
 * of numbers of its own, so the rest of the page and the presses are the same as without it.
 */
export function randomPage(kind: PageKind, next: () => number, tilt: (() => number) | null = null): PageSpec {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)];
  const margin = pick([60, 100]);
  if (kind === 'blank') {
    const y = 200 + Math.round(next() * 400);
    return {kind, size: SIZE, margin, panels: [], loose: next() < 0.5 ? [{x: 200, y}, {x: 420, y}] : null};
  }
  const area = {left: 80, top: 80, right: SIZE.width - 80, bottom: SIZE.height - 80};
  const gap = pick([0, 16, 48]);
  const rows = 1 + Math.floor(next() * 3);
  const height = (area.bottom - area.top - gap * (rows - 1)) / rows;
  const panels: Point[][] = [];
  let slanted = false;
  for (let r = 0; r < rows; r++) {
    const top = Math.round(area.top + r * (height + gap));
    const bottom = Math.round(top + height);
    if (next() < 0.4) {
      panels.push([{x: area.left, y: top}, {x: area.right, y: top}, {x: area.right, y: bottom}, {x: area.left, y: bottom}]);
      continue;
    }
    // Two panels side by side; the cut between them slants by up to 60 px once on a page.
    const middle = Math.round(area.left + (area.right - area.left) * (0.35 + next() * 0.3));
    const lean: number = !slanted && next() < 0.35 ? Math.round((next() - 0.5) * 120) : 0;
    slanted ||= lean !== 0;
    const half = gap / 2;
    panels.push([{x: area.left, y: top}, {x: middle - half + lean, y: top}, {x: middle - half - lean, y: bottom}, {x: area.left, y: bottom}]);
    panels.push([{x: middle + half + lean, y: top}, {x: area.right, y: top}, {x: area.right, y: bottom}, {x: middle + half - lean, y: bottom}]);
  }
  if (tilt && rows >= 2) {
    // The cut below row k rises or falls by 20 to 80 px from the left of the area to the right, about its middle.
    const k = Math.floor(tilt() * (rows - 1));
    const rise = (tilt() < 0.5 ? -1 : 1) * (20 + tilt() * 60);
    const bottomK = Math.round(Math.round(area.top + k * (height + gap)) + height);
    const topNext = Math.round(area.top + (k + 1) * (height + gap));
    const dy = (x: number) => Math.round(rise * ((x - area.left) / (area.right - area.left) - 0.5));
    for (const q of panels) {
      for (const c of q) {
        if (c.y === bottomK || c.y === topNext) {
          c.y += dy(c.x);
        }
      }
    }
  }
  // A loose line in the first panel: it starts at the panel's left side and ends inside it.
  const first = panels[0];
  const y = Math.round((first[0].y + first[3].y) / 2);
  const loose: Segment | null = next() < 0.3 ? [{x: first[0].x, y}, {x: Math.round(first[0].x + (first[1].x - first[0].x) / 2), y}] : null;
  return {kind, size: SIZE, margin, panels, loose};
}

/** The sides of the panels, each drawn once: two panels with no gap share a side. */
function sidesOf(spec: PageSpec): Segment[] {
  const out: Segment[] = [];
  const key = ([a, b]: Segment) => [a, b].map(p => p.x + ',' + p.y).sort().join(' ');
  const seen = new Set<string>();
  for (const q of spec.panels) {
    for (let i = 0; i < 4; i++) {
      const s: Segment = [q[i], q[(i + 1) % 4]];
      if (!seen.has(key(s))) {
        seen.add(key(s));
        out.push(s);
      }
    }
  }
  return out;
}

function element(ref: number, [a, b]: Segment, userData: string): ReadElement {
  return {ref, el: {layerNum: 1, numInPage: ref, userData, geometry: {points: [a, b], penColor: 0, penWidth: 576}}, points: [a, b], white: false, order: ref, straight: true, widthPx: BORDER_PX} as ReadElement;
}

/** True when a point lies within half a border's width of a segment. */
function onSegment(p: Point, [a, b]: Segment): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) <= BORDER_PX / 2;
}

/** The template's ink pixel by pixel: the pixels within half a border's width of a side. */
function inkOf(size: Size, segments: Segment[]): InkPixels {
  const {width, height} = size;
  const cells = new Uint8Array(width * height);
  const pad = BORDER_PX / 2 + 1;
  for (const s of segments) {
    const [x0, x1] = [Math.max(0, Math.floor(Math.min(s[0].x, s[1].x) - pad)), Math.min(width - 1, Math.ceil(Math.max(s[0].x, s[1].x) + pad))];
    const [y0, y1] = [Math.max(0, Math.floor(Math.min(s[0].y, s[1].y) - pad)), Math.min(height - 1, Math.ceil(Math.max(s[0].y, s[1].y) + pad))];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (onSegment({x: x + 0.5, y: y + 0.5}, s)) {
          cells[y * width + x] = 1;
        }
      }
    }
  }
  return {width, height, ink: (x, y) => x >= 0 && y >= 0 && x < width && y < height && cells[y * width + x] === 1};
}

/** The page a spec describes, built afresh: two pages of one spec share no object, so nothing kept for one helps the other. */
export function buildPage(spec: PageSpec, planOn: PlanOn): PlanPage {
  const sides = sidesOf(spec);
  const loose = spec.loose ? [spec.loose] : [];
  let elements: ReadElement[] = [];
  let template = null;
  let ink: InkPixels | null = null;
  if (spec.kind === 'template') {
    const strokes = [...sides, ...loose].map(([a, b], order): PageStroke => ({points: [a, b], white: false, order, straight: true, widthPx: BORDER_PX}));
    template = applyPageStrokes(emptyGrid(spec.size), strokes).walls;
    ink = inkOf(spec.size, [...sides, ...loose]);
  } else {
    elements = sides.map((s, i) => element(i, s, writeTag('aaaaaa', 'b' + (i + 1))));
    elements.push(...loose.map((s, i) => element(sides.length + i, s, '')));
  }
  const lines = pageLinesFor(template, spec.size, elements, TICKED, LAYERS);
  return {walls: lines.without(new Set()), lines, ink, size: spec.size, margin: sameMargins(spec.margin), planOn};
}

// ---- Presses ----------------------------------------------------------------------------------------------------------

/**
 * One press as data. `select` are the taps that choose the panels first. A press on a line (`hold`) picks one of the
 * lines and borders that can be held (`pick`, 0 to 1) and moves it, slants it, nudges it or takes it away. `earlier` moves
 * a planned line, or takes an earlier request out (`removeRequest`).
 */
export type Press =
  | {do: 'line'; select: Point[]; at: Point; direction: 'sideBySide' | 'stacked'; snap: boolean; options: LineOptions}
  | {do: 'grid'; select: Point[]; across: number; down: number; options: LineOptions}
  | {do: 'layout'; select: Point[]; layout: LayoutId; options: LineOptions}
  | {do: 'merge'; select: Point[]; options: LineOptions}
  | {do: 'remove'; select: Point[]}
  | {do: 'off'; select: Point[]; options: LineOptions}
  | {do: 'setting'; select: Point[]; change: SettingChange; options: LineOptions}
  | {do: 'clear'; select: Point[]}
  | {do: 'start'}
  | {do: 'hold'; pick: number; then: 'move' | 'slant' | 'remove' | 'nudge'; grip: 'from' | 'to'; by: number; snap: boolean; options: LineOptions}
  | {do: 'earlier'; pick: number; then: 'move' | 'remove'; by: number; options: LineOptions}
  | {do: 'undo'}
  | {do: 'part'; pick: number; piece: number; then: PartChange; grip: 'from' | 'to'; by: number; snap: boolean; options: LineOptions};

/** A change to a cut held with only some of its panels selected (TASK-0158). */
export type PartChange = 'move' | 'slant' | 'merge' | 'width' | 'gap';

/** A seed's page and presses. */
export type Case = {seed: number; page: PageSpec; presses: Press[]};

const KINDS: PageKind[] = ['own', 'template', 'blank'];
const REGULAR: Press['do'][] = ['line', 'line', 'grid', 'layout', 'merge', 'remove', 'setting', 'clear', 'hold', 'hold', 'hold', 'start'];

/** True for the seeds whose page has a slanted cut between two rows (`randomPage`); seeds 1 to 6 of `npm test` keep theirs. */
export const tiltedSeed = (seed: number): boolean => seed % 8 === 5 || seed % 8 === 7;

/** The page and the presses of a seed: 3 to 12 presses of every kind, then an earlier line moved, an earlier request taken out, and Undo. The seed picks the kind of page too, in turn. */
export function randomCase(seed: number): Case {
  const next = randomFrom(seed);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)];
  const kind = KINDS[seed % KINDS.length];
  const page = randomPage(kind, next, tiltedSeed(seed) ? randomFrom(seed * 7919 + 13) : null);
  const point = (): Point => ({x: Math.round(40 + next() * (page.size.width - 80)), y: Math.round(40 + next() * (page.size.height - 80))});
  const select = () => Array.from({length: 1 + Math.floor(next() * 3)}, point);
  const options = (): LineOptions => {
    const gap = pick([0, 16, 48]);
    return {gaps: {sideBySide: gap, stacked: next() < 0.7 ? gap : pick([16, 48])}, units: pick([576, 960, 1200]), penColor: pick([0, 0, 157])};
  };
  const by = () => Math.round((next() - 0.5) * 160);
  const presses: Press[] = [];
  const count = 3 + Math.floor(next() * 10);
  for (let i = 0; i < count; i++) {
    let what = pick(REGULAR);
    // Start again is rare, and never first: it would leave nothing to work on.
    if (what === 'start' && (i === 0 || next() < 0.5)) {
      what = 'line';
    }
    switch (what) {
      case 'line':
        presses.push({do: 'line', select: next() < 0.3 ? [] : select(), at: point(), direction: next() < 0.5 ? 'sideBySide' : 'stacked', snap: next() < 0.5, options: options()});
        break;
      case 'grid':
        presses.push({do: 'grid', select: select(), across: 1 + Math.floor(next() * 3), down: 1 + Math.floor(next() * 3), options: options()});
        break;
      case 'layout':
        presses.push({do: 'layout', select: [{x: page.size.width / 2, y: page.size.height / 2}], layout: pick(FIRST_LAYOUTS), options: options()});
        break;
      case 'merge':
        presses.push({do: 'merge', select: Array.from({length: 2 + Math.floor(next() * 2)}, point), options: options()});
        break;
      case 'remove':
        presses.push({do: 'remove', select: select()});
        break;
      case 'setting': {
        const change: SettingChange = pick<SettingChange>([{width: pick([576, 960, 1200])}, {colour: pick([0, 157, 201])}, {gap: pick(['sideBySide', 'stacked'] as const), px: pick([0, 16, 48])}]);
        presses.push({do: 'setting', select: next() < 0.3 ? [] : select(), change, options: options()});
        break;
      }
      case 'clear':
        presses.push({do: 'clear', select: select()});
        break;
      case 'start':
        presses.push({do: 'start'});
        break;
      default:
        presses.push({do: 'hold', pick: next(), then: pick(['move', 'move', 'slant', 'remove', 'nudge'] as const), grip: pick(['from', 'to'] as const), by: by(), snap: next() < 0.5, options: options()});
    }
  }
  // Border off (TASK-0117, TASK-0119), from numbers of their own, so the other presses of a seed stay: borders taken off and
  // put back, or a line or a Grid in the kept shape, sometimes with other presses between.
  const own = randomFrom(seed * 6007 + 11);
  const anywhere = (): Point => ({x: Math.round(40 + own() * (page.size.width - 80)), y: Math.round(40 + own() * (page.size.height - 80))});
  for (let i = 1 + Math.floor(own() * 3); i > 0; i--) {
    const meant = Array.from({length: 1 + Math.floor(own() * 3)}, anywhere);
    const gap = [0, 16, 48][Math.floor(own() * 3)];
    const picked: LineOptions = {gaps: {sideBySide: gap, stacked: gap}, units: own() < 0.5 ? 576 : 1200, penColor: own() < 0.7 ? 0 : 157};
    const off: Press = {do: 'off', select: meant, options: picked};
    const then: Press =
      own() < 0.5
        ? off
        : own() < 0.5
          ? {do: 'line', select: meant, at: meant[0], direction: own() < 0.5 ? 'sideBySide' : 'stacked', snap: own() < 0.5, options: picked}
          : {do: 'grid', select: meant, across: 1 + Math.floor(own() * 2), down: 1 + Math.floor(own() * 2), options: picked};
    const first = 1 + Math.floor(own() * presses.length);
    presses.splice(first, 0, off);
    if (own() < 0.8) {
      presses.splice(first + 1 + (own() < 0.6 ? 0 : Math.floor(own() * (presses.length - first))), 0, then);
    }
  }
  presses.push({do: 'earlier', pick: next(), then: 'move', by: by(), options: options()});
  presses.push({do: 'earlier', pick: next(), then: 'remove', by: 0, options: options()});
  presses.push({do: 'undo'});
  return {seed, page, presses};
}

// ---- Making the presses -----------------------------------------------------------------------------------------------

const TICKS: PanelSources = {template: true, layers: []};

/** The working page in short: the plan with Undo, and the selected panels. */
type State = {store: PlanStore; selection: Point[]};

/** The lines and borders a press on a line can pick from: the planned lines, then a border tap beside each side of each panel. */
function holdable(mod: Requests, plan: Plan): Point[] {
  const out = mod.heldLines(plan).map(heldMiddle);
  const seen = new Set<string>();
  for (const p of tapsOver(plan, 100)) {
    const panel = mod.panelsAt(plan, [p])[0];
    const key = panel && JSON.stringify(panel.bounds);
    if (!panel || panel.emptyPage || seen.has(key)) {
      continue;
    }
    seen.add(key);
    const {left, top, right, bottom} = panel.bounds;
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    out.push({x, y: top - 6}, {x: right + 6, y}, {x, y: bottom + 6}, {x: left - 6, y});
  }
  return out;
}

/** What a press answered, without the plan objects themselves (the plan is compared through the probe and `firstDifference`). */
type Answer = {attempt: Attempt | null; detail?: unknown};

/** Makes one press on the working page, as the page would: a new plan is pressed into the store, and the selection follows. */
function press(mod: Requests, state: State, p: Press): {state: State; answer: Answer} {
  const plan = state.store.plan;
  const choose = (points: Point[]) => mod.panelsAt(plan, points).map(x => x.point);
  const done = (attempt: Attempt & {selection?: Point[]}, selection: Point[], detail?: unknown) => {
    if (!attempt.plan || attempt.plan === plan) {
      return {state: {...state, selection}, answer: {attempt, detail}};
    }
    const after = attempt.selection ?? mod.keptSelection(plan, attempt.plan, selection);
    return {state: {store: mod.pressed(state.store, attempt.plan, {selection, ticks: TICKS}), selection: after}, answer: {attempt, detail}};
  };
  switch (p.do) {
    case 'line': {
      const selection = choose(p.select);
      return done(mod.addLine(plan, selection, {at: p.at, direction: p.direction, options: p.options, snap: p.snap}), selection);
    }
    case 'grid':
    case 'layout': {
      const selection = choose(p.select);
      const way = p.do === 'grid' ? {kind: 'grid' as const, across: p.across, down: p.down} : {kind: 'layout' as const, layout: p.layout};
      return done(mod.pressWay(plan, selection, way, p.options), selection);
    }
    case 'merge':
    case 'remove':
    case 'clear': {
      const selection = choose(p.select);
      const body = p.do === 'merge' ? {kind: 'merge' as const, options: p.options} : p.do === 'remove' ? {kind: 'remove' as const} : {kind: 'clear' as const, layerIds: [1], across: 'keep' as const, counts: selection.map((_x, i) => i + 1)};
      return done(mod.addRequest(plan, {...body, panels: selection}), selection);
    }
    case 'off': {
      const selection = choose(p.select);
      const panels = mod.panelsAt(plan, selection);
      const draft = mod.borderOffDraft(panels, p.options) ?? {kind: 'remove' as const, panels: selection};
      // The selection stays, as on the page. The outlines of the kept shapes are compared too.
      const attempt = mod.addRequest(plan, draft);
      return done({...attempt, selection}, selection, {button: mod.borderOffShown(panels), outlines: attempt.plan ? mod.keptOutlinesShown(attempt.plan) : null});
    }
    case 'setting': {
      const selection = choose(p.select);
      return done(mod.changeSetting(plan, selection, null, p.change, p.options), selection);
    }
    case 'start':
      return done(mod.addRequest(plan, {kind: 'start', lines: plan.page.lines, panels: []}), state.selection);
    case 'hold': {
      const places = holdable(mod, plan);
      const at = places[Math.floor(p.pick * places.length)];
      const held = at && mod.heldLineAt(plan, at, LINE_REACH_PX);
      if (!held) {
        return {state, answer: {attempt: null, detail: {at, held: null}}};
      }
      const detail = {at, held, noSlant: mod.whyNoSlant(plan, held.ref)};
      if (p.then === 'remove') {
        return done(mod.removeHeld(plan, held.ref, p.options), [], detail);
      }
      if (p.then === 'nudge') {
        return done(mod.changeLine(plan, {line: held.ref, nudge: p.grip, by: p.by < 0 ? -1 : 1}), state.selection, detail);
      }
      const upright = held.direction === 'sideBySide';
      const shift = (q: Point): Point => (upright ? {x: q.x + p.by, y: q.y} : {x: q.x, y: q.y + p.by});
      const grip: LineGrip = p.then === 'move' ? 'middle' : p.grip;
      const from = grip === 'middle' ? heldMiddle(held) : held.ends[grip === 'from' ? 0 : 1];
      // The borders in line go along with a middle grip, of the selected panels or of all of them (TASK-0107).
      return done(mod.changeLine(plan, {line: held.ref, grip, to: shift(from), snap: p.snap, together: state.selection}), state.selection, detail);
    }
    case 'earlier': {
      if (p.then === 'remove') {
        const step = plan.steps[Math.floor(p.pick * plan.steps.length)];
        return step ? done(mod.removeRequest(plan, step.request.id), state.selection, {id: step.request.id}) : {state, answer: {attempt: null}};
      }
      const lines = mod.heldLines(plan);
      const held = lines[Math.floor(p.pick * lines.length)];
      if (!held) {
        return {state, answer: {attempt: null}};
      }
      const middle = heldMiddle(held);
      const to = held.direction === 'sideBySide' ? {x: middle.x + p.by, y: middle.y} : {x: middle.x, y: middle.y + p.by};
      return done(mod.changeLine(plan, {line: held.ref, grip: 'middle', to, snap: false, together: state.selection}), state.selection, {ref: held.ref});
    }
    case 'part': {
      const found = partOf(mod, plan, p.pick, p.piece);
      if (!found) {
        return {state, answer: {attempt: null, detail: {held: null}}};
      }
      const {held, selection, whole} = found;
      const detail = {held, selection, whole};
      if (p.then === 'merge') {
        return done(mod.removeHeld(plan, held.ref, p.options), [], detail);
      }
      if (p.then === 'width' || p.then === 'gap') {
        const change: SettingChange = p.then === 'width' ? {width: p.options.units} : {gap: held.direction, px: otherGap(held, p.options.gaps[held.direction])};
        return done(mod.changeSetting(plan, selection, held.ref, change, p.options), selection, detail);
      }
      const shift = (q: Point): Point => (held.direction === 'sideBySide' ? {x: q.x + p.by, y: q.y} : {x: q.x, y: q.y + p.by});
      const grip: LineGrip = p.then === 'move' ? 'middle' : p.grip;
      const from = grip === 'middle' ? heldMiddle(held) : held.ends[grip === 'from' ? 0 : 1];
      return done(mod.changeLine(plan, {line: held.ref, grip, to: shift(from), snap: p.snap, together: selection}), selection, detail);
    }
    case 'undo': {
      const back = mod.undoPress(state.store);
      return back ? {state: {store: back.store, selection: back.view.selection}, answer: {attempt: null, detail: back.view}} : {state, answer: {attempt: null}};
    }
  }
}

// ---- A cut held in part (TASK-0158) -----------------------------------------------------------------------------------

/**
 * A line that lies across several panels, held with the panels beside one of its pieces selected (`pick` chooses the line,
 * `piece` the piece, 0 to 1), so that the other pieces are not held. Null when no line is held in part that way.
 */
function partOf(mod: Requests, plan: Plan, pick: number, piece: number) {
  const several = holdable(mod, plan).flatMap(at => {
    const h = mod.heldLineAt(plan, at, LINE_REACH_PX);
    const w = h ? mod.wholeLine(plan, h.ref, []) : null;
    return w?.pieces && w.pieces.length > 1 ? [w] : [];
  });
  const whole = several[Math.floor(pick * several.length)];
  if (!whole?.pieces) {
    return null;
  }
  const meant = whole.pieces[Math.floor(piece * whole.pieces.length)];
  const m = heldMiddle(meant);
  const beside = [-60, 60].map(d => (meant.direction === 'sideBySide' ? {x: m.x + d, y: m.y} : {x: m.x, y: m.y + d}));
  const selection = mod.panelsAt(plan, beside).filter(x => !x.emptyPage).map(x => x.point);
  const tapped = selection.length > 0 ? mod.heldLineAt(plan, m, LINE_REACH_PX, selection) : null;
  const held = tapped ? mod.wholeLine(plan, tapped.ref, selection) : null;
  return held && (held.pieces?.length ?? 1) < whole.pieces.length ? {whole, held, selection} : null;
}

/** A gap other than the held line has, so that the pick changes something. */
const otherGap = (held: {gap: number}, px: number): number => (Math.abs(px - held.gap) > 4 ? px : held.gap > 24 ? 16 : 48);

/**
 * True when a pixel's change is a border 1 px to the side: the pixel's new value was beside it before, and its old value is
 * beside it now. A slanted side drawn again longer can lie 1 px off where it was.
 */
function nearly(was: Uint8Array, is: Uint8Array, width: number, k: number): boolean {
  const beside = [-width - 1, -width, -width + 1, -1, 1, width - 1, width, width + 1];
  return beside.some(d => was[k + d] === is[k]) && beside.some(d => is[k + d] === was[k]);
}

/** The page's pixels as the lines of a plan leave them: its own lines, then each planned line and white mark in order. */
export function inkNow(plan: Plan, template: Segment[]): Uint8Array {
  const {width, height} = plan.page.size;
  const pixels = new Uint8Array(width * height);
  const changes = requests.planChanges(plan);
  const paint = (a: Point, b: Point, widthPx: number, value: number) => {
    const half = widthPx / 2;
    const [x0, x1] = [Math.max(0, Math.floor(Math.min(a.x, b.x) - half)), Math.min(width - 1, Math.ceil(Math.max(a.x, b.x) + half))];
    const [y0, y1] = [Math.max(0, Math.floor(Math.min(a.y, b.y) - half)), Math.min(height - 1, Math.ceil(Math.max(a.y, b.y) + half))];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const long = dx * dx + dy * dy || 1;
    const covered = (x: number, y: number) => {
      const t = Math.max(0, Math.min(1, ((x + 0.5 - a.x) * dx + (y + 0.5 - a.y) * dy) / long));
      return Math.hypot(x + 0.5 - a.x - t * dx, y + 0.5 - a.y - t * dy) <= half;
    };
    // The line has round ends, so what it covers of a row is one run: its two ends are looked for and the rest filled.
    for (let y = y0; y <= y1; y++) {
      let from = x0;
      while (from <= x1 && !covered(from, y)) {
        from++;
      }
      if (from > x1) {
        continue;
      }
      let to = x1;
      while (!covered(to, y)) {
        to--;
      }
      pixels.fill(value, y * width + from, y * width + to + 1);
    }
  };
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  for (const [a, b] of template) {
    paint(a, b, BORDER_PX, 1);
  }
  for (const l of plan.page.lines?.lines ?? []) {
    if (!(l.kind === 'page' && gone.has(l.ref))) {
      paint(l.a, l.b, l.widthPx, 1);
    }
  }
  for (const l of plannedLines(changes)) {
    paint(l.a, l.b, l.widthPx, l.white ? 0 : 1);
  }
  return pixels;
}

/** How far into a row that is not held its pixels are compared from, so a border the held row shares is left out. */
const PART_MARGIN_PX = 12;

/**
 * Makes a part case's presses on cells and checks each change of a cut held in part: in the rows of the pieces that are not
 * held, no pixel is other than before. Returns what differs, or null. `counts` gets how often each change was made.
 */
export function rowsNotHeld(c: Case, counts: Record<string, number> = {}): string | null {
  let state: State = {store: requests.emptyStore(buildPage(c.page, 'cells')), selection: []};
  // The template's own lines are no lines of the plan: they are painted under it, and a white mark covers them.
  const template = c.page.kind === 'template' ? [...sidesOf(c.page), ...(c.page.loose ? [c.page.loose] : [])] : [];
  for (const [i, p] of c.presses.entries()) {
    const before = state.store.plan;
    const {state: after, answer} = press(requests, state, p);
    state = after;
    const plan = state.store.plan;
    if (p.do !== 'part' || plan === before) {
      continue;
    }
    counts[p.then] = (counts[p.then] ?? 0) + 1;
    const {held, whole} = answer.detail as {held: requests.WholeLine; whole: requests.WholeLine};
    const upright = held.direction === 'sideBySide';
    const range = (l: {ends: Point[]}) => l.ends.map(e => (upright ? e.y : e.x)).sort((a, b) => a - b);
    const mine = (held.pieces ?? [held]).map(range);
    const others = (whole.pieces ?? [])
      .map(range)
      .filter(([lo, hi]) => mine.every(([a, b]) => hi <= a + PART_MARGIN_PX || lo >= b - PART_MARGIN_PX))
      .map(([lo, hi]) => [Math.ceil(lo + PART_MARGIN_PX), Math.floor(hi - PART_MARGIN_PX)]);
    const [was, is] = [inkNow(before, template), inkNow(plan, template)];
    const {width} = plan.page.size;
    for (let k = 0; k < was.length; k++) {
      // Most pixels are as before: nothing else is worked out for them.
      if (was[k] === is[k]) {
        continue;
      }
      const x = k % width;
      const y = Math.floor(k / width);
      const along = upright ? y : x;
      if (was[k] !== is[k] && others.some(([lo, hi]) => along >= lo && along <= hi) && !nearly(was, is, width, k)) {
        return `seed ${c.seed}, press ${i + 1} (${p.then}): the pixel ${x},${y} of a row not held changed from ${was[k]} to ${is[k]}. Page: ${JSON.stringify(c.page)} Presses: ${JSON.stringify(c.presses.slice(0, i + 1))}`;
      }
    }
  }
  return null;
}

/**
 * The page and the presses of a part case: a page of at least two rows, a cut made in one go (a line across the page, or a
 * Grid of 2 columns on the blank page), then changes that hold it with only some of its panels selected, now and then with
 * Undo between.
 */
export function partCase(seed: number): Case {
  const next = randomFrom(seed * 4801 + 29);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)];
  const kind = KINDS[seed % KINDS.length];
  const tilt = seed % 4 === 1 ? randomFrom(seed * 7919 + 13) : null;
  let page = randomPage(kind, next, tilt);
  while (kind !== 'blank' && new Set(page.panels.map(q => q[0].y)).size < 2) {
    page = randomPage(kind, next, tilt);
  }
  // Rows with no gap between them share their side: rounding leaves some 1 px apart, which would draw two borders there.
  const ys = page.panels.flatMap(q => q.map(c => c.y));
  for (const c of page.panels.flat()) {
    c.y = ys.includes(c.y - 1) ? c.y - 1 : c.y;
  }
  const options = (): LineOptions => {
    const gap = pick([0, 16, 48]);
    return {gaps: {sideBySide: gap, stacked: gap}, units: pick([576, 960, 1200]), penColor: 0};
  };
  const across = Math.round(page.size.width * (0.3 + next() * 0.4));
  const presses: Press[] = [
    kind === 'blank'
      ? {do: 'grid', select: [{x: page.size.width / 2, y: page.size.height / 2}], across: 2, down: pick([2, 3, 4]), options: options()}
      : {do: 'line', select: [], at: {x: across, y: page.size.height / 2}, direction: 'sideBySide', snap: false, options: options()},
  ];
  for (let i = 3 + Math.floor(next() * 3); i > 0; i--) {
    const then = pick(['move', 'move', 'slant', 'merge', 'width', 'gap'] as const);
    presses.push({do: 'part', pick: next(), piece: next(), then, grip: pick(['from', 'to'] as const), by: Math.round((next() - 0.5) * 160), snap: next() < 0.5, options: options()});
    if (next() < 0.2) {
      presses.push({do: 'undo'});
    }
  }
  return {seed, page, presses};
}

/** A part case both ways, as `checkSeed` does for a seed: the report of the shortest failing list, or null. */
export function checkPartCase(seed: number, ways: [PlanOn, PlanOn], look: Look): string | null {
  const c = partCase(seed);
  const found = shortest(c, ways, look);
  return found ? report(found, c.presses.length, ways) : null;
}

// ---- Both ways, side by side ------------------------------------------------------------------------------------------

/**
 * How closely each plan is looked at: the panel under a tap every `panelSpacing` page pixels after every press, and the
 * line under a tap every `tapSpacing` after the presses in `tapsAfter` (`'last'`: the last four presses, where the
 * earlier line is moved, the earlier request taken out and Undo pressed; `'every'`: after each).
 */
export type Look = {panelSpacing: number; tapSpacing: number; tapsAfter: 'last' | 'every'};

const NOW: LineOptions = {gaps: {sideBySide: 48, stacked: 48}, units: 576, penColor: 0};

/** Where two runs of a case first differ: the number of the press (0 is the page before any press) and the difference. */
export type Difference = {press: number; text: string};

let comparisons = 0;
/** How often `compareRuns` has compared two answers or two plans, so a run can show how much it compared (TASK-0123). */
export const comparisonsMade = (): number => comparisons;

/**
 * Makes a case's presses on two pages built from its spec, one for each way, and compares the answers after each press.
 * `pages` is told the two pages, so a test can break one way on purpose.
 */
export function compareRuns(c: Case, ways: [PlanOn, PlanOn], look: Look, pages?: (a: PlanPage, b: PlanPage) => void): Difference | null {
  const [pa, pb] = ways.map(w => buildPage(c.page, w));
  pages?.(pa, pb);
  let a: State = {store: requests.emptyStore(pa), selection: []};
  let b: State = {store: requests.emptyStore(pb), selection: []};
  const lookAt = (after: number, taps: boolean): Difference | null => {
    const how = {now: NOW, lines: true, panelSpacing: look.panelSpacing, tapSpacing: taps ? look.tapSpacing : null};
    comparisons++;
    const d = firstDifference({selection: a.selection, plan: a.store.plan, probe: probe(requests, a.store.plan, how)}, {selection: b.selection, plan: b.store.plan, probe: probe(requests, b.store.plan, how)});
    return d ? {press: after, text: d} : null;
  };
  const first = lookAt(0, look.tapsAfter === 'every');
  if (first) {
    return first;
  }
  for (const [i, p] of c.presses.entries()) {
    const x = press(requests, a, p);
    const y = press(requests, b, p);
    a = x.state;
    b = y.state;
    comparisons++;
    const d = firstDifference(x.answer, y.answer);
    if (d) {
      return {press: i + 1, text: d};
    }
    const looked = lookAt(i + 1, look.tapsAfter === 'every' || i >= c.presses.length - 4);
    if (looked) {
      return looked;
    }
  }
  return null;
}

/**
 * The shortest list of presses, found by taking one press out at a time, that still gives a difference. It is a list that
 * still fails, not always the shortest that could.
 */
export function shortest(c: Case, ways: [PlanOn, PlanOn], look: Look, pages?: (a: PlanPage, b: PlanPage) => void): {c: Case; difference: Difference} | null {
  let best = compareRuns(c, ways, look, pages);
  if (!best) {
    return null;
  }
  let now = {...c, presses: c.presses.slice(0, best.press)};
  for (let i = now.presses.length - 1; i >= 0; i--) {
    const fewer = {...now, presses: now.presses.filter((_p, k) => k !== i)};
    const d = compareRuns(fewer, ways, look, pages);
    if (d) {
      now = {...fewer, presses: fewer.presses.slice(0, d.press)};
      best = d;
      i = Math.min(i, now.presses.length);
    }
  }
  return {c: now, difference: best};
}

/** The report of a difference: the seed, the page, the shortest list of presses and the first difference. */
export function report(found: {c: Case; difference: Difference}, all: number, ways: [PlanOn, PlanOn]): string {
  const {c, difference} = found;
  return [
    `${ways[0]} and ${ways[1]} differ on seed ${c.seed} (a page of kind '${c.page.kind}').`,
    `First difference, after press ${difference.press} of the ${c.presses.length} left of ${all}: ${difference.text}`,
    `Page: ${JSON.stringify(c.page)}`,
    'Presses:',
    ...c.presses.map((p, i) => `  ${i + 1}. ${JSON.stringify(p)}`),
  ].join('\n');
}

/**
 * The differences between cells and outlines that a random plan may show. An entry names the seed, the start of the
 * first difference as the report prints it (such as `answer.plan.steps[2].changes[0].lines[1].a.x: 412 against 413`),
 * and the rounding accident behind it. The list is empty, and every entry needs its reason (FEAT-0011, RISK-0010).
 */
export const ALLOWED_DIFFERENCES: readonly {seed: number; difference: string; why: string}[] = [];

/**
 * Runs one seed both ways and returns the report of its shortest failing list, or null when the two ways agree or the
 * difference is on `ALLOWED_DIFFERENCES`.
 */
export function checkSeed(seed: number, ways: [PlanOn, PlanOn], look: Look, pages?: (a: PlanPage, b: PlanPage) => void): string | null {
  const c = randomCase(seed);
  const found = shortest(c, ways, look, pages);
  if (!found || ALLOWED_DIFFERENCES.some(a => a.seed === seed && found.difference.text.startsWith(a.difference))) {
    return null;
  }
  return report(found, c.presses.length, ways);
}


// ---- What the random plans reach --------------------------------------------------------------------------------------

/**
 * What the presses of a case reached on cells, to show that the random plans come to the awkward pages: how many presses
 * of each kind gave a new plan, and how many plans had a panel with a slanted side, an L or another shape, a slanted
 * planned line, or a border with no gap under a held line.
 */
export function reached(c: Case, into: Record<string, number>): void {
  const add = (key: string) => {
    into[key] = (into[key] ?? 0) + 1;
  };
  let state: State = {store: requests.emptyStore(buildPage(c.page, 'cells')), selection: []};
  add('page ' + c.page.kind + (c.page.loose ? ' with a loose line' : ''));
  for (const p of c.presses) {
    const before = state.store.plan;
    const {state: after, answer} = press(requests, state, p);
    state = after;
    const plan = state.store.plan;
    add(p.do + (plan !== before ? ' gave a new plan' : answer.attempt ? ' refused' : ' found nothing to do'));
    const held = (answer.detail as {held?: {ends: Point[]} | null} | undefined)?.held;
    if (p.do === 'hold' && plan !== before && plan.steps[plan.steps.length - 1]?.request.kind === 'slant') {
      add('slants of a border on the page' + (held && held.ends[0].x !== held.ends[1].x && held.ends[0].y !== held.ends[1].y ? ', the border slanted before' : ''));
    }
    const shapes = new Set<string>();
    const seen = new Set<string>();
    for (const t of tapsOver(plan, 60)) {
      const panel = requests.panelsAt(plan, [t])[0];
      const key = panel && JSON.stringify(panel.bounds);
      if (!panel || panel.emptyPage || seen.has(key)) {
        continue;
      }
      seen.add(key);
      shapes.add(isRectangle(panel) ? 'rectangle' : isConvexRegion(panel) ? 'slanted side' : 'L or other shape');
    }
    shapes.forEach(s => add('plans with a panel: ' + s));
    if (requests.heldLines(plan).some(l => l.ends[0].x !== l.ends[1].x && l.ends[0].y !== l.ends[1].y)) {
      add('plans with a slanted planned line');
    }
    if (holdable(requests, plan).some(at => requests.heldLineAt(plan, at, LINE_REACH_PX)?.gap === 0)) {
      add('plans with a border with no gap');
    }
  }
}
