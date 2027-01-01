/**
 * The numbers of the panels already on the page, from the sides the taps read (`panelSidesOfPlan`): the four margins and the
 * two gaps to the pixel (TASK-0162), the border width most sides have and the colour of this plugin's borders (TASK-0163).
 * The main page shows them when it opens, and "Use for new pages" sets them. A border counts by the place of a line of this
 * plugin that would cover its pixels, so a new border drawn with the numbers lies on the old one. It has no device calls.
 */
import {MIN_PANEL_PX, OWN_SIDE_REACH_PX, SIDES, ownLinesNow, spanOf, type OwnLine, type PanelSides, type Side} from './edits';
import type {Point, Rect, Size} from './geometry';
import {PEN_UNITS_PER_PX} from './pixels';
import {BORDER_COLOURS, BORDER_PEN_COLOR, BORDER_WIDTHS, SAME_AS_TEMPLATE, isGapPart, isOwnMark, isShapeMarkPart, isWhiteMarkPart, readTag, type BorderColour, type BorderWidthChoice, type LineWidth} from './plan';
import type {SettingName, Settings} from './settings';
import {GAP_MAX, GAP_MIN, MARGIN_MAX, type Gaps, type Margins} from './layouts';
import {panelBoundsOfPlan, panelSidesOfPlan, planChanges, shapesToMark, type Plan} from './requests';
import type {DrawAs} from './template';
import {sideOf, widthOf, type Outline} from './outlineShape';
import {penShift} from './panel-picture';

/** The names the message uses, in the order they are named. */
export const MARGIN_NAMES: Record<keyof Margins, string> = {top: 'top margin', left: 'left margin', bottom: 'bottom margin', right: 'right margin'};
export const GAP_NAMES: Record<keyof Gaps, string> = {stacked: 'horizontal gap', sideBySide: 'vertical gap'};

/** What a look at the page gives: the numbers to set, and the names of those the page does not show or shows outside the limits. */
export type Taken = {margins: Margins; gaps: Gaps; width: BorderWidthChoice | null; widthPx?: number | null; colour: BorderColour | null; missing: string[]; outside: string[]};
export const WIDTH_NAME = 'border width';

/** Lines of two panels this close together are one shared border, not a gap. */
const SHARED_PX = 2;
/** A side whose two ends differ by no more than this is level or upright. */
const LEVEL_PX = 1;
/** Borders further apart than this are no gap: the space holds no panel. */
const APART_MAX_PX = 160;
/** How much the leans of the two borders of a slanted gap may differ, as pixels across for each pixel along. */
const LEAN = 0.026;

type Straight = {at: number; lo: number; hi: number};
type Slant = {from: number; to: number; lean: number; at: (along: number) => number};
type Read = {straight: Partial<Record<Side, Straight>>; slant: Partial<Record<Side, Slant>>; widths: number[]; colours: number[]};

const isLevel = (side: Side) => side === 'top' || side === 'bottom';

/** The line of this plugin that is one side's border, or undefined. */
function lineOf(side: Side, facts: Extract<PanelSides, {kind: 'rect'}>['sides'][Side], lines: OwnLine[]): OwnLine | undefined {
  const level = isLevel(side);
  const middle = (facts.lo + facts.hi) / 2;
  return (
    facts.own ??
    lines.find(l => {
      const s = spanOf(l);
      return s !== null && s.level === level && Math.abs(s.across - facts.cut.centre) <= OWN_SIDE_REACH_PX && s.from <= middle && s.to >= middle;
    })
  );
}

/** The place of one straight side: of a line of this plugin there, else of the border measured to the pixel; else unknown. */
function placeOf(own: OwnLine | undefined, facts: Extract<PanelSides, {kind: 'rect'}>['sides'][Side]): number | null {
  const span = own ? spanOf(own) : null;
  if (span) {
    return Math.round(span.across);
  }
  // A measured border runs from pixel edge to pixel edge; a line is placed by the pixel it covers in the middle.
  const {centre, thickness, exact} = facts.cut;
  return exact ? Math.round(centre - thickness / 2) + Math.floor((thickness - 1) / 2) : null;
}

function read(sides: PanelSides, own: OwnLine[]): Read | null {
  if (sides.kind === 'other') {
    return null;
  }
  const out: Read = {straight: {}, slant: {}, widths: [], colours: []};
  for (const side of SIDES) {
    const facts = sides.sides[side];
    if (!facts.cut.found) {
      continue;
    }
    const level = isLevel(side);
    const line = lineOf(side, facts, own);
    // A line of this plugin says its width in pen units; another border is measured, and counts only to the pixel.
    const px = line ? line.units / PEN_UNITS_PER_PX : facts.slant ? facts.slant.widthPx : facts.cut.exact ? facts.cut.thickness : 0;
    if (Math.round(px) > 0) {
      out.widths.push(Math.round(px));
    }
    if (line) {
      out.colours.push(line.penColor ?? BORDER_PEN_COLOR);
    }
    if (facts.slant) {
      const along = (p: Point) => (level ? p.x : p.y);
      const across = (p: Point) => (level ? p.y : p.x);
      const [a, b] = along(facts.slant.a) <= along(facts.slant.b) ? [facts.slant.a, facts.slant.b] : [facts.slant.b, facts.slant.a];
      const lean = (across(b) - across(a)) / (along(b) - along(a));
      out.slant[side] = {from: along(a), to: along(b), lean, at: s => across(a) + lean * (s - along(a))};
      continue;
    }
    const at = placeOf(line, facts);
    if (at !== null) {
      out.straight[side] = {at, lo: facts.lo, hi: facts.hi};
    }
  }
  return out;
}

function boundsOf(o: Outline): Rect {
  const [xs, ys] = [o.corners.map(c => c.x), o.corners.map(c => c.y)];
  return {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)};
}

const overlap = (a: {lo: number; hi: number}, b: {lo: number; hi: number}) => Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo);

/** The distances from each panel's side `near` to the side `far` of the nearest panels beyond it, along straight borders. */
function straightGaps(panels: Read[], near: Side, far: Side): number[] {
  return panels.flatMap(p => {
    const from = p.straight[near];
    if (!from) {
      return [];
    }
    const distances = panels.flatMap(q => {
      const to = q.straight[far];
      const d = to ? to.at - from.at : 0;
      return to && d > SHARED_PX && d <= APART_MAX_PX && overlap(from, to) >= MIN_PANEL_PX ? [d] : [];
    });
    const nearest = Math.min(...distances);
    return distances.filter(d => d <= nearest + 1);
  });
}

/** The same along slanted borders that lean alike, measured straight across. */
function slantedGaps(panels: Read[], near: Side, far: Side): number[] {
  return panels.flatMap(p => {
    const from = p.slant[near];
    if (!from) {
      return [];
    }
    return panels.flatMap(q => {
      const to = q.slant[far];
      if (!to || Math.abs(from.lean - to.lean) > LEAN) {
        return [];
      }
      const [a, b] = [Math.max(from.from, to.from), Math.min(from.to, to.to)];
      const d = to.at((a + b) / 2) - from.at((a + b) / 2);
      return b - a >= MIN_PANEL_PX && d > SHARED_PX && d <= APART_MAX_PX ? [Math.round(d)] : [];
    });
  });
}

/** The value that occurs most; the smaller one of two that occur as often. */
export function mostOf(values: number[]): number | null {
  const counts = new Map<number, number>();
  values.forEach(v => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? null;
}

/** The width of the list that is as wide as most sides, else "Same as template"; null when no side has a border. */
export function widthChoice(sides: number[]): BorderWidthChoice | null {
  const px = mostOf(sides);
  return px === null ? null : BORDER_WIDTHS.find(w => Math.round(w.units / PEN_UNITS_PER_PX) === px) ?? SAME_AS_TEMPLATE;
}

/** True when a border line of this plugin is among these elements, its tagged ones. */
export function hasBorderLines(elements: {userData?: unknown}[]): boolean {
  return elements.some(e => {
    const tag = readTag(e?.userData);
    return !!tag && isOwnMark(tag.mark) && !isWhiteMarkPart(tag.part) && !isGapPart(tag.part) && !isShapeMarkPart(tag.part);
  });
}

/** Where each value that was taken, or not, came from, for the log. */
export function takenSources(taken: Taken, picked: ReadonlySet<SettingName>, planned: boolean): string {
  const not = [...taken.missing, ...taken.outside];
  const source = (setting: SettingName, names: string[]): string => {
    if (picked.has(setting)) {
      return 'a pick';
    }
    const left = names.filter(n => not.includes(n)).length;
    return left === 0 ? 'the page' : left === names.length ? 'last used' : 'the page and last used';
  };
  return [
    'margins from ' + (planned ? 'last used, as something is planned' : source('margins', Object.values(MARGIN_NAMES))),
    'gaps from ' + source('gaps', Object.values(GAP_NAMES)),
    'width from ' + source('width', [WIDTH_NAME]),
    'colour from ' + (picked.has('colour') ? 'a pick' : taken.colour ? 'the page' : 'last used'),
  ].join('; ');
}

/**
 * What the page shows before the limits: null where it shows nothing. A margin is not on the page when a panel lies further
 * out than every straight border of that side and has no straight border there: one that runs to the page edge, is slanted
 * or is an L. `all` is every panel, with where it lies.
 */
function measure(panels: Read[], all: {read: Read | null; bounds: Rect}[], size: Size) {
  const margin = (side: Side): number | null => {
    const low = side === 'top' || side === 'left';
    const values = panels.flatMap(p => (p.straight[side] ? [p.straight[side]!.at] : []));
    if (values.length === 0) {
      return null;
    }
    const outermost = low ? Math.min(...values) : Math.max(...values);
    if (all.some(p => !p.read?.straight[side] && (low ? p.bounds[side] < outermost : p.bounds[side] > outermost))) {
      return null;
    }
    return low ? outermost : (side === 'bottom' ? size.height : size.width) - outermost;
  };
  const gap = (near: Side, far: Side) => {
    const straight = straightGaps(panels, near, far);
    return mostOf(straight.length > 0 ? straight : slantedGaps(panels, near, far));
  };
  return {
    margins: {top: margin('top'), left: margin('left'), bottom: margin('bottom'), right: margin('right')},
    gaps: {sideBySide: gap('right', 'left'), stacked: gap('bottom', 'top')},
  };
}

/** One side of a panel on outlines, as `read` says it of a measured side. */
function readOutline(o: Outline, planned: boolean): Read | null {
  if (o.ink) {
    return null;
  }
  const out: Read = {straight: {}, slant: {}, widths: [], colours: []};
  if (o.corners.length !== 4) {
    return null;
  }
  SIDES.forEach((side, i) => {
    const s = o.sides[i];
    const w = widthOf(s);
    if (w === 0) {
      return;
    }
    out.widths.push(w);
    if (s.by === 'own') {
      out.colours.push(s.penColor);
    }
    const level = isLevel(side);
    const along = (p: Point) => (level ? p.x : p.y);
    const across = (p: Point) => (level ? p.y : p.x);
    const [a, b] = sideOf(o, i);
    const [p, q] = along(a) <= along(b) ? [a, b] : [b, a];
    if (Math.abs(across(q) - across(p)) <= LEVEL_PX) {
      // The place of a line is its middle without the shift of its width. A border the plan laid on the margins has its middle
      // on the margin itself.
      out.straight[side] = {at: Math.round((across(p) + across(q)) / 2 - (planned ? 0 : penShift(w))), lo: along(p), hi: along(q)};
      return;
    }
    const lean = (across(q) - across(p)) / (along(q) - along(p));
    out.slant[side] = {from: along(p), to: along(q), lean, at: x => across(p) + lean * (x - along(p))};
  });
  return out;
}

/** The margins, gaps, width and colour of the panels of the plan; `current` stays where the page shows nothing or something outside the limits. */
export function takeFromPage(plan: Plan, current: {margins: Margins; gaps: Gaps}): Taken {
  const {size, lines} = plan.page;
  const own = ownLinesNow(planChanges(plan), lines).filter(l => !l.white);
  const bounds = panelBoundsOfPlan(plan);
  const all = panelSidesOfPlan(plan).map((s, i) => ({read: read(s, own), bounds: bounds[i]}));
  const panels = all.flatMap(p => p.read ?? []);
  // A panel whose border is taken off still lies there: its margin is not that of the next row.
  const bare = shapesToMark(plan).map(({corners}) => {
    const [xs, ys] = [corners.map(c => c.x), corners.map(c => c.y)];
    return {read: null, bounds: {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)}};
  });
  return taken(panels, [...all, ...bare], size, current);
}

/**
 * The same from panels on outlines (TASK-0199): `planNow(plan).panels`. A panel with a border taken off still lies where
 * its corners are. The area of a new page and the empty places found at the opening are no panels. `planned` says that the
 * plan made every panel here, on a page that had none.
 */
export function takeFromOutlines(outlines: Outline[], size: Size, current: {margins: Margins; gaps: Gaps}, planned = false): Taken {
  const all = outlines
    .filter(o => !o.area && !o.open)
    .map(o => ({read: readOutline(o, planned), bounds: boundsOf(o)}));
  return taken(all.flatMap(p => p.read ?? []), all, size, current);
}

function taken(panels: Read[], all: {read: Read | null; bounds: Rect}[], size: Size, current: {margins: Margins; gaps: Gaps}): Taken {
  const found = measure(panels, all, size);
  const colour = mostOf(panels.flatMap(p => p.colours));
  const out: Taken = {
    margins: {...current.margins},
    gaps: {...current.gaps},
    width: widthChoice(panels.flatMap(p => p.widths)),
    widthPx: mostOf(panels.flatMap(p => p.widths)),
    colour: BORDER_COLOURS.find(c => c.penColor === colour) ?? null,
    missing: [],
    outside: [],
  };
  for (const side of Object.keys(MARGIN_NAMES) as (keyof Margins)[]) {
    const px = found.margins[side];
    if (px === null) {
      out.missing.push(MARGIN_NAMES[side]);
    } else if (px < 0 || px > MARGIN_MAX) {
      out.outside.push(MARGIN_NAMES[side]);
    } else {
      out.margins[side] = px;
    }
  }
  // Two margins that leave no room for a panel stay as they were.
  for (const [a, b, room] of [['left', 'right', size.width], ['top', 'bottom', size.height]] as const) {
    if (room - out.margins[a] - out.margins[b] < MIN_PANEL_PX) {
      for (const side of [a, b]) {
        if (out.margins[side] !== current.margins[side]) {
          out.margins[side] = current.margins[side];
          out.outside.push(MARGIN_NAMES[side]);
        }
      }
    }
  }
  for (const way of Object.keys(GAP_NAMES) as (keyof Gaps)[]) {
    const px = found.gaps[way];
    if (px === null) {
      out.missing.push(GAP_NAMES[way]);
    } else if (px < GAP_MIN || px > GAP_MAX) {
      out.outside.push(GAP_NAMES[way]);
    } else {
      out.gaps[way] = px;
    }
  }
  if (out.width === null) {
    out.missing.push(WIDTH_NAME);
  }
  return out;
}

/** What the working page takes at an opening: the same numbers. A name of its own, so that tests of other things can leave the page at the values set last. */
export function numbersAtOpening(outlines: Outline[], size: Size, current: {margins: Margins; gaps: Gaps}): Taken {
  return takeFromOutlines(outlines, size, current);
}

/** The width of the list nearest to `px`, the thinner one when two are equally near. */
export function nearestWidth(px: number): LineWidth {
  const off = (w: LineWidth) => Math.abs(Math.round(w.units / PEN_UNITS_PER_PX) - px);
  return BORDER_WIDTHS.reduce((best, w) => (off(w) < off(best) ? w : best));
}

/** The values of one column of Page set-up; the working page uses those of "This page". */
export type ColumnValues = Pick<Settings, 'margins' | 'gaps' | 'width' | 'colour' | 'drawAs'>;

/** One value of a column, such as 'width' or 'margins.top'. */
export type ValueKey = `margins.${keyof Margins}` | `gaps.${keyof Gaps}` | 'width' | 'colour' | 'drawAs';

/** What the page shows: its measured numbers (null before it is measured), and "Layer" when it has this plugin's borders. */
export type Shows = {page: Taken | null; drawAs: DrawAs | null};

/** True when the page shows this value. */
export function pageShows({page, drawAs}: Shows, key: ValueKey): boolean {
  if (key === 'drawAs') {
    return drawAs !== null;
  }
  if (!page) {
    return false;
  }
  if (key === 'width' || key === 'colour') {
    return page[key] !== null;
  }
  const [group, part] = key.split('.') as ['margins' | 'gaps', string];
  const name = group === 'margins' ? MARGIN_NAMES[part as keyof Margins] : GAP_NAMES[part as keyof Gaps];
  return !page.missing.includes(name) && !page.outside.includes(name);
}

/**
 * Which value counts for "This page", the one place that says it (TASK-0164): set by hand for this page, else what the page
 * shows, else the value set last. An empty page with nothing planned (`isNew`) is a new page: it shows nothing of its own,
 * so every value not set by hand is the one set last.
 */
export function columnValues(o: {current: ColumnValues; last: ColumnValues; shows: Shows; byHand: ReadonlySet<ValueKey>; isNew: boolean}): ColumnValues {
  const {current, last, shows, byHand, isNew} = o;
  const one = <T>(key: ValueKey, now: T, set: T, page: () => T): T => (byHand.has(key) ? now : !isNew && pageShows(shows, key) ? page() : set);
  const margin = (side: keyof Margins) => one(`margins.${side}`, current.margins[side], last.margins[side], () => shows.page!.margins[side]);
  const gap = (way: keyof Gaps) => one(`gaps.${way}`, current.gaps[way], last.gaps[way], () => shows.page!.gaps[way]);
  return {
    margins: {top: margin('top'), right: margin('right'), bottom: margin('bottom'), left: margin('left')},
    gaps: {sideBySide: gap('sideBySide'), stacked: gap('stacked')},
    width: one('width', current.width, last.width, () => shows.page!.width!),
    colour: one('colour', current.colour, last.colour, () => shows.page!.colour!),
    drawAs: one('drawAs', current.drawAs, last.drawAs, () => shows.drawAs!),
  };
}
