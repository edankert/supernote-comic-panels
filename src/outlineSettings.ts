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
import {addRequest, changeRequests, planNow, type OutlineAttempt, type OutlinePlan, type OutlineRequest} from './outlinePlan';
import {isSpot, type Outline, type OutlineSide} from './outlineShape';
import {placedSide} from './outlineSides';
import {mostOf} from './pageNumbers';
import {BORDER_PEN_COLOR, GAP_TOO_NARROW_MESSAGE, SAME_AS_TEMPLATE, SELECT_PANEL_FIRST_MESSAGE} from './plan';

type Shown<T> = T | 'mixed' | null;
export type OutlineSettings = {width: Shown<number | typeof SAME_AS_TEMPLATE>; colour: Shown<number>; gaps: Record<SplitDirection, Shown<number>>; template: boolean};
/** One pick in a row: a width in pen units, a pen colour, or the gap of one direction. */
export type OutlineSetting = {width: number; matchTemplate?: boolean} | {colour: number} | {gap: SplitDirection; px: number};

const one = <T>(values: T[]): Shown<T> => (values.length === 0 ? null : values.every(v => v === values[0]) ? values[0] : 'mixed');
/** Each side read back from the page lies up to 1 px off, so two gaps drawn alike may differ by this much. The row shows one number then. */
const GAP_READ_OFF_PX = 4;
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
    const values = ids.length ? gapsBeside(planNow(plan).panels, d, ids).map(b => Math.round(b.gap)) : [];
    return values.length ? (Math.max(...values) - Math.min(...values) <= GAP_READ_OFF_PX ? (mostOf(values) as number) : 'mixed') : now.gaps[d];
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

/**
 * A gap picked with panels selected (TASK-0218): every gap of that direction beside or between them changes, planned or on
 * the page, each around its own middle, as one step. A planned line or Grid whose gaps all lie beside them is changed itself,
 * so a Grid stays even. Every other gap moves its borders as a held line does. When one cannot change, none does.
 */
function changeGaps(plan: OutlinePlan, selected: string[], change: Extract<OutlineSetting, {gap: SplitDirection}>): OutlineAttempt {
  const d = change.gap;
  const {panels} = planNow(plan);
  const meant = gapsBeside(panels, d, selected);
  const all = gapsBeside(panels, d, panels.map(o => o.id));
  const madeBy = (id: number) => (b: (typeof all)[number]) => [...b.low, ...b.high].some(s => s.o.sides[s.side].request === id);
  const whole = plan.steps.map(s => s.request).filter(r => {
    const gaps = all.filter(madeBy(r.id));
    return gaps.length > 0 && gaps.every(g => meant.includes(g));
  });
  const first = changeRequestGaps(plan, whole, change);
  const refused = (message: string): OutlineAttempt => ({plan, message, refused: [], made: []});
  if (first.plan === plan && first.message) {
    return first;
  }
  const now = gapsBeside(planNow(first.plan).panels, d, selected);
  // A second pick for the same borders changes the first: its pieces take the new gap, and the ones it had not are added.
  const last = first.plan.steps[first.plan.steps.length - 1]?.request;
  const sideKeys = (refs: {panel: string; side: number}[]) => refs.map(s => s.panel + ':' + s.side);
  const meantSides = new Set(sideKeys(now.flatMap(b => [...b.low, ...b.high])));
  const piecesSides = (p: BorderPiece) => sideKeys([...p.low, ...p.high]);
  const again = last?.kind === 'border' && last.within === undefined && last.pieces.every(p => p.gap !== undefined && piecesSides(p).every(k => meantSides.has(k))) ? last : null;
  const had = new Set(again?.pieces.flatMap(piecesSides));
  const other = now.filter(b => Math.abs(b.gap - change.px) >= 0.5 && ![...b.low, ...b.high].every(s => had.has(s.panel + ':' + s.side)));
  const {pieces, message} = gapPieces(first.plan, other, change.px);
  if (message) {
    return refused(message);
  }
  const added = pieces.filter(p => !piecesSides(p).some(k => had.has(k)));
  const differs = !!again?.pieces.some(p => p.gap !== change.px);
  if (!pieces.length && !differs) {
    return first;
  }
  const out =
    again && added.length === pieces.length
      ? changeRequests(first.plan, [again.id], 'other', r => (r.kind === 'border' ? {...r, pieces: [...r.pieces.map(p => ({...p, gap: change.px})), ...added]} : r))
      : addRequest(first.plan, {kind: 'border', pieces}, []);
  // The panels keep their ids, so the selection stays as it is.
  return out.plan === first.plan ? refused(out.message) : {...out, made: []};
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
      return held.direction === change.gap && !held.outer && Math.abs(held.gap - change.px) >= 0.5 ? changeHeld(plan, held, {gap: change.px}) : none;
    }
    if (selected.length) {
      return changeGaps(plan, panels.map(o => o.id), change);
    }
    const meant = requestsBeside(plan, planNow(plan).panels).filter(b => b.directions.has(change.gap)).map(b => b.request);
    return changeRequestGaps(plan, meant, change);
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
