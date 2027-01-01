/**
 * What the rows Width, Colour and Gap show and change on the plan of outlines (TASK-0199), and Border off. No device calls.
 * @format
 */
import type {LineOptions} from './edits';
import type {SplitDirection} from './layouts';
import type {Look} from './outlineChange';
import {mergedOutline} from './outlineMerge';
import type {BorderPiece} from './outlineBorder';
import {gapTooThin} from './outlineCut';
import {changeHeld, drawnSides, gapPieces, gapsBeside, lookOf, type HeldBorder} from './outlineHeld';
import {bordersOf, type PageBorder} from './outlineSnap';
import {addRequest, changeRequests, planNow, type OutlineAttempt, type OutlinePlan, type OutlineRequest} from './outlinePlan';
import {acrossAt, acrossOf, isSpot, type Outline, type OutlineSide} from './outlineShape';
import {facingSides, placedSide, type PlacedSide} from './outlineSides';
import {mostOf} from './pageNumbers';
import {BORDER_PEN_COLOR, GAPS_STAY_MESSAGE, GAP_TOO_NARROW_MESSAGE, SAME_AS_TEMPLATE, SELECT_PANEL_FIRST_MESSAGE} from './plan';

type Shown<T> = T | 'mixed' | null;
export type OutlineSettings = {width: Shown<number | typeof SAME_AS_TEMPLATE>; colour: Shown<number>; gaps: Record<SplitDirection, Shown<number>>; template: boolean};
/** One pick in a row: a width in pen units, a pen colour, or the gap of one direction. */
export type OutlineSetting = {width: number; matchTemplate?: boolean} | {colour: number} | {gap: SplitDirection; px: number};

const one = <T>(values: T[]): Shown<T> => (values.length === 0 ? null : values.every(v => v === values[0]) ? values[0] : 'mixed');
/** Each side read back from the page lies up to 1 px off, so two gaps drawn alike may differ by this much. The row shows one number then. */
const GAP_READ_OFF_PX = 4;
/** A planned gap between slanted borders is measured across at one place, which can differ by this much. */
const GAP_SLANTED_OFF_PX = 1;

const sideKey = (s: {panel: string; side: number}) => s.panel + ':' + s.side;
const sidesOfGap = (b: PageBorder) => [...b.low, ...b.high];
const keysOfGaps = (gaps: PageBorder[]) => new Set(gaps.flatMap(sidesOfGap).map(sideKey));

/** Every gap of one direction between two panels, also one between places without borders. */
const everyGap = (panels: Outline[], d: SplitDirection): PageBorder[] => bordersOf(panels).filter(b => b.d === d && b.gap >= 1 && b.low.length > 0 && b.high.length > 0);
const besideAny = (gaps: PageBorder[], selected: string[]) => gaps.filter(b => sidesOfGap(b).some(s => selected.includes(s.panel)));

/** The sides whose gap the plan set, exact to the pixel: those of its own lines and of a pick or move with a gap. */
function plannedSides(plan: OutlinePlan): (s: PlacedSide) => boolean {
  const set = new Set(plan.steps.flatMap(({request: r}) => (r.kind === 'border' ? r.pieces.flatMap(p => (p.gap === undefined ? [] : [...p.low, ...p.high].map(sideKey))) : [])));
  return s => s.o.sides[s.side].request !== undefined || set.has(sideKey(s));
}

/**
 * The number a Gaps row shows for the selected panels, or null with no gap beside them. Planned gaps that differ show
 * "mixed"; the room of GAP_READ_OFF_PX is only for gaps read from the page (TASK-0220).
 */
function gapShown(plan: OutlinePlan, selected: string[], d: SplitDirection): Shown<number> {
  const planned = plannedSides(plan);
  const isPlanned = (b: PageBorder) => sidesOfGap(b).every(planned);
  const all = besideAny(everyGap(planNow(plan).panels, d), selected);
  // Places without borders only count when there is no other gap, and only planned ones.
  const drawn = all.filter(b => !b.empty);
  const gaps = drawn.length ? drawn : all.filter(isPlanned);
  if (!gaps.length) {
    return null;
  }
  const values = gaps.map(b => Math.round(b.gap));
  const sure = gaps.filter(isPlanned);
  const exact = sure.map(b => Math.round(b.gap));
  const spread = (list: number[]) => (list.length ? Math.max(...list) - Math.min(...list) : 0);
  const room = sure.some(b => Math.abs(acrossOf(d, b.line[0]) - acrossOf(d, b.line[1])) > 1e-6) ? GAP_SLANTED_OFF_PX : 0;
  return spread(exact) > room || spread(values) > GAP_READ_OFF_PX ? 'mixed' : mostOf(exact.length ? exact : values);
}

/** True when a gap of one direction beside a selected panel is not `px` wide: one that no pick reaches, or that was left. */
function gapStays(panels: Outline[], selected: string[], d: SplitDirection, px: number): boolean {
  const gaps = everyGap(panels, d);
  if (besideAny(gaps, selected).some(b => Math.round(b.gap) !== px)) {
    return true;
  }
  // The gaps nothing pairs: beside a panel known only by its ink, between borders that lean differently, and wide ones.
  const paired = keysOfGaps(bordersOf(panels).filter(b => b.low.length && b.high.length));
  // A page read with a wide space between two panels has an `open` place in it, which the user never made.
  const all = panels.flatMap(o => (o.area || o.open ? [] : o.sides.map((_s, i) => placedSide(o, i))));
  return all.some(s => {
    if (!selected.includes(s.panel) || s.o.sides[s.side].state !== 'drawn' || paired.has(sideKey(s))) {
      return false;
    }
    return facingSides(all, s, Infinity, true).some(t => {
      const at = (Math.max(s.from, t.from) + Math.min(s.to, t.to)) / 2;
      const gap = Math.abs(acrossAt(d, t.line, at) - acrossAt(d, s.line, at));
      return s.d === d && t.o.sides[t.side].state === 'drawn' && gap >= 1 && Math.round(gap) !== px;
    });
  });
}
const pick = (plan: OutlinePlan, selected: string[]): Outline[] => planNow(plan).panels.filter(o => selected.includes(o.id) && !o.area);

/** The planned lines beside these panels, by request, with the ways their lines run there. */
function requestsBeside(plan: OutlinePlan, panels: Outline[]): {request: OutlineRequest; directions: Set<SplitDirection>}[] {
  const found = new Map<number, Set<SplitDirection>>();
  for (const o of panels) {
    o.sides.forEach((s, i) => {
      if (s.request !== undefined) {
        found.set(s.request, (found.get(s.request) ?? new Set()).add(placedSide(o, i).d));
      }
    });
  }
  return plan.steps.flatMap(({request}) => (found.has(request.id) ? [{request, directions: found.get(request.id) as Set<SplitDirection>}] : []));
}

/** The values the rows show: those of the held border or of the selected panels, else the values for new lines (`now`). */
export function settingsShown(plan: OutlinePlan, selected: string[], held: HeldBorder | null, now: LineOptions): OutlineSettings {
  const own = {width: now.matchTemplate ? SAME_AS_TEMPLATE : now.units, colour: now.penColor ?? BORDER_PEN_COLOR} as const;
  const panels = pick(plan, selected);
  const sides = held ? lookOf(held) : panels.flatMap(o => o.sides.filter(s => s.state === 'drawn'));
  const ids = panels.map(o => o.id);
  const gapOf = (d: SplitDirection): Shown<number> => {
    if (held) {
      return held.direction === d && !held.outer ? Math.round(held.gap) : now.gaps[d];
    }
    // With no panel selected the borders are not looked for: every press asks this.
    return (ids.length ? gapShown(plan, ids, d) : null) ?? now.gaps[d];
  };
  const gaps = {sideBySide: gapOf('sideBySide'), stacked: gapOf('stacked')};
  return sides.length ? {width: one(sides.map(s => s.units)), colour: one(sides.map(s => s.penColor)), gaps, template: false} : {...own, gaps, template: true};
}

/** The width and colour after a pick: the one not picked stays as it is, the thinnest width and the first colour from the top clockwise. */
function lookAfter(sides: OutlineSide[], change: {width: number} | {colour: number}, now: LineOptions): Partial<Look> {
  const drawn = sides.filter(s => s.state === 'drawn');
  // A pick changes what it names: borders that differ in the other value keep theirs. An empty place gets both.
  if (drawn.length) {
    return 'width' in change ? {units: change.width} : {penColor: change.colour};
  }
  return 'width' in change
    ? {units: change.width, penColor: drawn[0]?.penColor ?? now.penColor ?? BORDER_PEN_COLOR}
    : {units: drawn.length ? Math.min(...drawn.map(s => s.units)) : now.units, penColor: change.colour};
}

const withOption = (r: OutlineRequest, change: OutlineSetting): OutlineRequest => {
  if ('gap' in change) {
    return 'options' in r ? {...r, options: {...r.options, gaps: {...r.options.gaps, [change.gap]: change.px}}} : r;
  }
  if (r.kind === 'style') {
    return {...r, look: 'width' in change ? {...r.look, units: change.width} : {...r.look, penColor: change.colour}};
  }
  return 'options' in r ? {...r, options: 'width' in change ? {...r.options, units: change.width, matchTemplate: change.matchTemplate} : {...r.options, penColor: change.colour}} : r;
};

/** These requests with a new gap, each worked out again. The same plan and no message when none of them has another one. */
function changeRequestGaps(plan: OutlinePlan, meant: OutlineRequest[], change: Extract<OutlineSetting, {gap: SplitDirection}>): OutlineAttempt {
  const none: OutlineAttempt = {plan, message: '', refused: [], made: []};
  const ids = meant.filter(r => 'options' in r && r.options.gaps[change.gap] !== change.px).map(r => r.id);
  // The borders may have been made wider since the cut was asked for: the new gap must hold the width they have now.
  const widths = planNow(plan).panels.flatMap(o => o.sides.flatMap(s => (s.state === 'drawn' && s.request !== undefined && ids.includes(s.request) ? [s.units] : [])));
  if (widths.length && gapTooThin(change.px, Math.max(...widths))) {
    return {...none, message: GAP_TOO_NARROW_MESSAGE};
  }
  return ids.length ? changeRequests(plan, ids, 'other', r => withOption(r, change)) : none;
}

/** Where every border lies, to tell whether a pick changed anything. */
const pageOf = (plan: OutlinePlan): string => JSON.stringify(planNow(plan).panels.map(o => [o.id, o.corners, o.sides.map(s => [s.state, s.units])]));

/**
 * The plan without what earlier picks on Gaps did to these sides (`gone`), so that the next pick starts from the page a first
 * pick would have found. A pick that cannot be taken out, since something planned after it needs it, stays.
 */
function withoutGapPicks(plan: OutlinePlan, gone: (s: {panel: string; side: number}) => boolean): OutlinePlan {
  const covered = (p: BorderPiece) => [...p.low, ...p.high].every(gone);
  const ids = plan.steps.flatMap(({request: r}) => (r.kind === 'border' && r.gaps && r.pieces.some(covered) ? [r.id] : []));
  if (!ids.length) {
    return plan;
  }
  return changeRequests(plan, ids, 'other', r => {
    const pieces = r.kind === 'border' ? r.pieces.filter(p => !covered(p)) : [];
    return r.kind === 'border' && pieces.length ? {...r, pieces} : null;
  }).plan;
}

/**
 * A gap picked with panels selected (TASK-0218): every gap of that direction beside or between them changes, planned or on
 * the page, each around its own middle, as one step. A planned line or Grid whose gaps all lie beside them is changed itself,
 * so a Grid stays even. Every other gap moves its borders as a held line does. When one cannot change, none does. What an
 * earlier pick did to the same gaps is taken out first (TASK-0220).
 */
function changeGaps(plan: OutlinePlan, selected: string[], change: Extract<OutlineSetting, {gap: SplitDirection}>): OutlineAttempt {
  const d = change.gap;
  const px = change.px;
  const stays = (next: OutlinePlan) => (gapStays(planNow(next).panels, selected, d, px) ? GAPS_STAY_MESSAGE : '');
  const none = (message: string): OutlineAttempt => ({plan, message, refused: [], made: []});
  const beside = besideAny(everyGap(planNow(plan).panels, d), selected);
  // A pick of the number that every gap beside them has already changes nothing.
  if (beside.length && beside.every(b => Math.round(b.gap) === px)) {
    return none(stays(plan));
  }
  const sides = keysOfGaps(beside);
  const base = withoutGapPicks(plan, s => sides.has(sideKey(s)));
  const {panels} = planNow(base);
  const all = everyGap(panels, d);
  const meant = besideAny(all, selected);
  const madeBy = (id: number) => (b: PageBorder) => sidesOfGap(b).some(s => s.o.sides[s.side].request === id);
  const whole = base.steps.map(s => s.request).filter(r => {
    const gaps = all.filter(madeBy(r.id));
    return gaps.length > 0 && gaps.every(g => meant.includes(g));
  });
  const first = changeRequestGaps(base, whole, change);
  if (first.plan === base && first.message) {
    return none(first.message);
  }
  const now = gapsBeside(planNow(first.plan).panels, d, selected);
  const other = now.filter(b => Math.round(b.gap) !== px);
  const {pieces, message} = gapPieces(first.plan, other, px, keysOfGaps(now));
  if (message) {
    return none(message);
  }
  const out = pieces.length ? addRequest(first.plan, {kind: 'border', pieces, gaps: true}, []) : first;
  if (pieces.length && out.plan === first.plan) {
    return none(out.message);
  }
  // Taking an earlier pick out and putting the same one back is no step.
  if (out.plan === plan || pageOf(out.plan) === pageOf(plan)) {
    return none(stays(plan));
  }
  // The panels keep their ids, so the selection stays as it is.
  return {...out, message: out.message || stays(out.plan), made: []};
}

/**
 * A pick in a row. With a border held it changes that border, with panels selected their borders, or for a gap every gap
 * beside or between them, and with nothing selected every planned line.
 */
export function changeSetting(plan: OutlinePlan, selected: string[], held: HeldBorder | null, change: OutlineSetting, now: LineOptions): OutlineAttempt {
  const none: OutlineAttempt = {plan, message: '', refused: [], made: []};
  const panels = pick(plan, selected);
  if ('gap' in change) {
    if (held) {
      return held.direction === change.gap && !held.outer && Math.round(held.gap) !== change.px ? changeHeld(plan, held, {gap: change.px}) : none;
    }
    if (selected.length) {
      return changeGaps(plan, panels.map(o => o.id), change);
    }
    // Every planned line: also where an earlier pick for some panels set another gap on it.
    const base = withoutGapPicks(plan, s => planNow(plan).panels.find(o => o.id === s.panel)?.sides[s.side].request !== undefined);
    const meant = requestsBeside(base, planNow(base).panels).filter(b => b.directions.has(change.gap)).map(b => b.request);
    const out = changeRequestGaps(base, meant, change);
    return out.plan === base && out.message ? {...out, plan} : out.plan === base ? {...none, plan: base} : out;
  }
  if (!held && !selected.length) {
    const ids = plan.steps.map(s => s.request).filter(r => JSON.stringify(withOption(r, change)) !== JSON.stringify(r)).map(r => r.id);
    return ids.length ? changeRequests(plan, ids, 'other', r => withOption(r, change)) : none;
  }
  const sides = held ? drawnSides(held).map(({panel, side}) => ({panel, side})) : undefined;
  const look = lookAfter(held ? lookOf(held) : panels.flatMap(o => o.sides), change, now);
  const ids = held ? [] : panels.map(o => o.id);
  if (!held && !ids.length) {
    return none;
  }
  // A second pick for the same borders changes the first.
  const last = plan.steps[plan.steps.length - 1]?.request;
  if (last?.kind === 'style' && JSON.stringify([last.sides, last.panels]) === JSON.stringify([sides, ids])) {
    return changeRequests(plan, [last.id], 'other', r => (r.kind === 'style' ? {...r, look: {...r.look, ...look}} : r));
  }
  return addRequest(plan, {kind: 'style', look, ...(sides ? {sides} : {})}, ids);
}

/** Border off: grey with no panel selected, black when none of the selected ones has all its borders, and then a tap brings them back. */
export function borderOffShown(plan: OutlinePlan, selected: string[]): 'grey' | 'white' | 'black' {
  const panels = pick(plan, selected);
  return panels.length === 0 ? 'grey' : panels.every(isSpot) ? 'black' : 'white';
}

/** A tap on Border off: the borders of the selected panels go, or come back when all of them are off. */
export function pressBorderOff(plan: OutlinePlan, selected: string[], options: LineOptions): OutlineAttempt {
  const shown = borderOffShown(plan, selected);
  const ids = pick(plan, selected).map(o => o.id);
  if (shown === 'grey') {
    return {plan, message: SELECT_PANEL_FIRST_MESSAGE, refused: [], made: []};
  }
  return shown === 'black' ? addRequest(plan, {kind: 'grid', across: 1, down: 1, options}, ids) : addRequest(plan, {kind: 'remove'}, ids);
}

/** Merge can be used with two or more selected panels that have all their borders. */
export const canMerge = (plan: OutlinePlan, selected: string[]): boolean => {
  const panels = pick(plan, selected);
  return panels.length >= 2 && !panels.some(o => o.area || isSpot(o) || o.ink) && mergedOutline(panels, planNow(plan).panels) !== null;
};
