/**
 * One request worked out on the panels it finds (TASK-0199): the panels after it, or the sentence that says why not. A
 * request names its panels by their ids, so it can be worked out again after an earlier one changed. No device calls.
 * @format
 */
import {isNoSplit, MIN_PANEL_PX, type ClearChange, type EvenWay, type LineOptions} from './edits';
import type {LayoutId, SplitDirection} from './layouts';
import {withBorders, type BorderPiece} from './outlineBorder';
import {bordersBack, colourOf, crosses, cutInTwo, gapTooThin, newUnits, splitEvenly} from './outlineCut';
import {mergedOutline} from './outlineMerge';
import {cornersOf, isSpot, sideOf, distanceTo, type LooseLine, type Outline, type OutlinePage, type OutlineSide, type SideRef, type Through} from './outlineShape';
import {borderSidesOf, facingSides, placedSide} from './outlineSides';
import {
  BORDER_PEN_COLOR,
  GAP_TOO_NARROW_MESSAGE,
  LINE_NO_PANEL_MESSAGE,
  MERGE_TWO_MESSAGE,
  NOT_FOUR_REMOVE_MESSAGE,
  NOT_NEIGHBOURS_MESSAGE,
  NOT_RECTANGLE_MESSAGE,
  PANEL_TOO_SMALL_MESSAGE,
  SAME_STYLE_MESSAGE,
  SELECT_PANEL_FIRST_MESSAGE,
  SHARED_SIDE_STAYS_MESSAGE,
  SHARED_SIDE_STYLE_MESSAGE,
  HORIZONTAL_LINE_SIDES_MESSAGE,
  VERTICAL_LINE_SIDES_MESSAGE,
  lineTooNarrowLine,
  type LaterProblem,
} from './plan';

/** A border's width in pen units and its pen colour. */
export type Look = {units: number; penColor: number};

/**
 * What was asked for.
 * - 'line': one line across its panels, by its middle line; 'grid' and 'layout': several at once.
 * - 'merge': its panels become one, or with `groups` the panels of each group.
 * - 'border': borders at new places, a slant and a new gap too, everything held together as one request.
 * - 'remove': Border off. 'style': a width and colour for the sides of its panels, or with `sides` for those only.
 * - 'clear': the drawing in its panels, as the Clear page counted it. 'start': Start again.
 */
export type OutlineBody =
  | {kind: 'line'; line: Through; direction: SplitDirection; options: LineOptions}
  | {kind: 'grid'; across: number; down: number; options: LineOptions}
  | {kind: 'layout'; layout: LayoutId; options: LineOptions}
  | {kind: 'merge'; groups?: string[][]}
  // `within` is the Grid or the Layout whose line this moves, planned right after it. `gaps` marks a pick on Gaps, which a
  // later pick for the same gaps takes out again.
  | {kind: 'border'; pieces: BorderPiece[]; within?: number; gaps?: true}
  | {kind: 'remove'}
  | {kind: 'style'; look: Partial<Look>; sides?: SideRef[]}
  | {kind: 'clear'; layerIds: number[]; across: ClearChange['across']; counts: number[]}
  | {kind: 'start'};

export type Refused = {panel: string; message: string};
/**
 * The panels after a request. `done` are the panels it changed and `made` the ones it left in their place. `touched` are
 * the requests whose lines a 'border' request moved: such a line is not held as a whole any more.
 */
export type Changed = {panels: Outline[]; loose: LooseLine[]; done: string[]; made: string[]; refused: Refused[]; message: string; touched?: number[]};
export type NotChanged = {message: string; problem: LaterProblem; refused?: Refused[]};

/** The way a 'grid' or 'layout' request splits. */
export const wayOf = (b: OutlineBody): EvenWay | null => (b.kind === 'grid' ? {kind: 'grid', across: b.across, down: b.down} : b.kind === 'layout' ? {kind: 'layout', layout: b.layout} : null);

/** The area inside the margins, the one place of a page without panels. */
export function areaIn({size, margin}: Pick<OutlinePage, 'size' | 'margin'>): Outline {
  const side: OutlineSide = {state: 'off', units: 768, penColor: BORDER_PEN_COLOR, by: 'own'};
  return {id: 'area', corners: cornersOf({left: margin.left, top: margin.top, right: size.width - margin.right, bottom: size.height - margin.bottom}), sides: [side, side, side, side], area: true};
}

const inOrder = (panels: Outline[]): Outline[] => {
  const box = (o: Outline) => ({top: Math.min(...o.corners.map(p => p.y)), left: Math.min(...o.corners.map(p => p.x))});
  return panels.map(o => ({o, ...box(o)})).sort((p, q) => (Math.abs(p.top - q.top) > 8 ? p.top - q.top : p.left - q.left)).map(({o}) => o);
};

/** The sides of other panels that are the same border as this one: no gap between them. */
export function sharedWith(panels: Outline[], o: Outline, side: number): SideRef[] {
  const s = placedSide(o, side);
  return facingSides(borderSidesOf(panels), s, 2).map(({panel, side: i}) => ({panel, side: i}));
}

function split(panels: Outline[], chosen: Outline[], id: number, one: (o: Outline) => Omit<Outline, 'id'>[] | {message: string; problem: LaterProblem}): Omit<Changed, 'loose'> | NotChanged {
  const pieces = new Map<string, Outline[]>();
  const refused: Refused[] = [];
  let first: NotChanged | null = null;
  for (const o of chosen) {
    const parts = one(o);
    if ('message' in parts) {
      refused.push({panel: o.id, message: parts.message});
      first ??= parts;
    } else {
      pieces.set(o.id, parts.map((p, i) => ({...p, id: `${id}/${pieces.size}/${i}`})));
    }
  }
  if (!pieces.size) {
    return {...(first ?? {message: '', problem: 'other'}), refused};
  }
  return {panels: inOrder(panels.flatMap(o => pieces.get(o.id) ?? [o])), done: [...pieces.keys()], made: [...pieces.values()].flat().map(o => o.id), refused, message: ''};
}

function cutLine(panels: Outline[], chosen: Outline[], r: Extract<OutlineBody, {kind: 'line'}>, id: number): Omit<Changed, 'loose'> | NotChanged {
  const crossed = chosen.filter(o => crosses(o, r.line));
  if (!crossed.length) {
    return {message: LINE_NO_PANEL_MESSAGE, problem: 'missed'};
  }
  const upright = r.direction === 'sideBySide';
  const gap = r.options.gaps[r.direction];
  // One line has one width: "Same as template" takes the thinnest of the panels it cuts.
  const units = Math.min(...crossed.filter(o => o.corners.length === 4).map(o => newUnits(o, r.options)[upright ? 'upright' : 'level']));
  return split(panels, crossed, id, o => {
    if (o.corners.length !== 4 || o.ink) {
      return {message: NOT_RECTANGLE_MESSAGE, problem: 'other'};
    }
    if (gapTooThin(gap, units)) {
      return {message: GAP_TOO_NARROW_MESSAGE, problem: 'other'};
    }
    const parts = cutInTwo(bordersBack(o, r.options), r.direction, r.line, gap, {units, penColor: colourOf(r.options), request: id});
    if (parts === 'sides') {
      return {message: upright ? VERTICAL_LINE_SIDES_MESSAGE : HORIZONTAL_LINE_SIDES_MESSAGE, problem: 'missed'};
    }
    return parts === 'narrow' ? {message: lineTooNarrowLine(MIN_PANEL_PX), problem: 'narrow'} : parts;
  });
}

function splitWay(panels: Outline[], chosen: Outline[], way: EvenWay, options: LineOptions, id: number): Omit<Changed, 'loose'> | NotChanged {
  // Grid 1 by 1 splits nothing; it gives an empty place its borders back.
  const back = isNoSplit(way, false);
  const meant = back ? chosen.filter(isSpot) : chosen;
  return split(panels, meant, id, o => {
    // A place of any shape gets its borders back; only one with four corners can be split.
    if (back && !o.ink) {
      return [bordersBack(o, options)];
    }
    if (o.corners.length !== 4 || o.ink) {
      return {message: NOT_RECTANGLE_MESSAGE, problem: 'other'};
    }
    const units = newUnits(o, options);
    const parts = splitEvenly(bordersBack(o, options), way, options.gaps, units, colourOf(options), id);
    const across = parts?.some(p => p.sides[1].request === id) && gapTooThin(options.gaps.sideBySide, units.upright);
    const down = parts?.some(p => p.sides[2].request === id) && gapTooThin(options.gaps.stacked, units.level);
    if (across || down) {
      return {message: GAP_TOO_NARROW_MESSAGE, problem: 'other'};
    }
    return parts ?? {message: PANEL_TOO_SMALL_MESSAGE, problem: 'narrow'};
  });
}

function bordersOff(panels: Outline[], chosen: Outline[]): Omit<Changed, 'loose'> | NotChanged {
  const real = chosen.filter(o => !o.area && o.sides.some(s => s.state === 'drawn'));
  const refused: Refused[] = [];
  let message = '';
  const now = new Map<string, Outline>();
  for (const o of real) {
    if (o.ink) {
      refused.push({panel: o.id, message: NOT_FOUR_REMOVE_MESSAGE});
      continue;
    }
    const sides = o.sides.map((s, i): OutlineSide => {
      if (s.state !== 'drawn') {
        return s;
      }
      if (sharedWith(panels, o, i).some(n => !chosen.some(c => c.id === n.panel))) {
        message = SHARED_SIDE_STAYS_MESSAGE;
        return s;
      }
      return {...s, state: 'off'};
    });
    if (sides.some((s, i) => s !== o.sides[i])) {
      now.set(o.id, {...o, sides});
    }
  }
  if (!now.size) {
    return {message: refused[0]?.message ?? (message || (chosen.some(o => isSpot(o) && !o.open && !o.area) ? '' : SELECT_PANEL_FIRST_MESSAGE)), problem: 'other', refused};
  }
  return {panels: panels.map(o => now.get(o.id) ?? o), done: [...now.keys()], made: [...now.keys()], refused, message: refused[0]?.message ?? message};
}

const differs = (s: OutlineSide, look: Partial<Look>): boolean => (Object.keys(look) as (keyof Look)[]).some(k => s[k] !== look[k]);

function restyled(panels: Outline[], chosen: Outline[], r: Extract<OutlineBody, {kind: 'style'}>): Omit<Changed, 'loose'> | NotChanged {
  const byId = new Map(panels.map(o => [o.id, o]));
  const wanted = new Map<string, Set<number>>();
  const add = (ref: SideRef) => wanted.set(ref.panel, (wanted.get(ref.panel) ?? new Set()).add(ref.side));
  let message = '';
  const refs = r.sides ?? chosen.flatMap(o => o.sides.map((_s, side) => ({panel: o.id, side})));
  for (const ref of refs) {
    const o = byId.get(ref.panel);
    const s = o?.sides[ref.side];
    if (!o || !s) {
      return {message: '', problem: 'gone'};
    }
    if (o.ink || s.state === 'edge' || (s.state === 'off' && o.sides.some(t => t.state !== 'off'))) {
      continue;
    }
    add(ref);
    if (s.state === 'drawn') {
      for (const n of sharedWith(panels, o, ref.side)) {
        // A border two panels share is one border: it changes for both.
        message = refs.some(q => q.panel === n.panel && q.side === n.side) ? message : SHARED_SIDE_STYLE_MESSAGE;
        add(n);
      }
    }
  }
  const done: string[] = [];
  const now = panels.map(o => {
    const which = wanted.get(o.id);
    if (!which || ![...which].some(i => o.sides[i].state === 'off' || differs(o.sides[i], r.look))) {
      return o;
    }
    done.push(o.id);
    const rest = {...o};
    delete rest.area;
    delete rest.open;
    return {...rest, sides: o.sides.map((s, i): OutlineSide => (which.has(i) ? {...s, ...r.look, state: 'drawn', by: 'own'} : s))};
  });
  return done.length ? {panels: now, done, made: done, refused: [], message} : {message: refs.length ? SAME_STYLE_MESSAGE : '', problem: 'other'};
}

function mergedGroups(panels: Outline[], groups: string[][], id: number): Omit<Changed, 'loose'> | NotChanged {
  let now = panels;
  const [done, made]: [string[], string[]] = [[], []];
  for (const [i, group] of groups.entries()) {
    const chosen = group.map(g => now.find(o => o.id === g));
    const one = chosen.every(Boolean) ? merged(now, chosen as Outline[], `${id}/${i}`) : ({message: '', problem: 'gone'} as const);
    if (!('panels' in one)) {
      return one;
    }
    now = one.panels;
    done.push(...one.done);
    made.push(...one.made);
  }
  return {panels: now, done, made, refused: [], message: ''};
}

function merged(panels: Outline[], chosen: Outline[], id: string): Omit<Changed, 'loose'> | NotChanged {
  if (chosen.length < 2 || chosen.some(o => o.area || isSpot(o) || o.ink)) {
    return {message: MERGE_TWO_MESSAGE, problem: 'other'};
  }
  const one = mergedOutline(chosen, panels);
  if (!one) {
    return {message: NOT_NEIGHBOURS_MESSAGE, problem: 'other'};
  }
  const gone = new Set(chosen.map(o => o.id));
  return {panels: inOrder([...panels.filter(o => !gone.has(o.id)), {...one, id}]), done: [...gone], made: [id], refused: [], message: ''};
}

/** The page after one request. The panels it names must all be there, else the answer is 'gone'. */
export function changed(page: OutlinePage, now: {panels: Outline[]; loose: LooseLine[]}, r: OutlineBody & {id: number; panels: string[]}): Changed | NotChanged {
  const {panels, loose} = now;
  const chosen = r.panels.map(id => panels.find(o => o.id === id));
  if (chosen.some(o => !o)) {
    return {message: '', problem: 'gone'};
  }
  const picked = chosen as Outline[];
  const with_ = (c: Omit<Changed, 'loose'> | NotChanged): Changed | NotChanged => ('panels' in c ? {...c, loose} : c);
  switch (r.kind) {
    case 'line':
      return with_(cutLine(panels, picked, r, r.id));
    case 'grid':
    case 'layout':
      return with_(splitWay(panels, picked, wayOf(r) as EvenWay, r.options, r.id));
    case 'merge':
      return with_(mergedGroups(panels, r.groups ?? [r.panels], r.id));
    case 'remove':
      return with_(bordersOff(panels, picked));
    case 'style':
      return with_(restyled(panels, picked, r));
    case 'border': {
      const out = withBorders(panels, loose, r.pieces, page.size);
      if (!out || 'message' in out) {
        return {message: out?.message ?? '', problem: out ? 'narrow' : 'gone'};
      }
      const refs = r.pieces.flatMap(p => [...p.low, ...p.high]);
      const touched = refs.map(ref => panels.find(o => o.id === ref.panel)?.sides[ref.side].request).filter((v): v is number => v !== undefined);
      const done = [...new Set(refs.map(ref => ref.panel))];
      return {...out, done, made: done, refused: [], message: '', touched: [...new Set(touched)]};
    }
    case 'clear':
      if (!picked.length) {
        return {message: '', problem: 'other'};
      }
      return {panels, loose, done: r.panels, made: r.panels, refused: [], message: ''};
    case 'start':
      return {panels: [areaIn(page)], loose: [], done: [], made: ['area'], refused: [], message: ''};
  }
}

/** True when a point lies on a border of a panel, within half its width and a little more. */
export const onBorder = (o: Outline, i: number, p: {x: number; y: number}, reach: number): boolean => distanceTo(sideOf(o, i), p) <= reach;
