/**
 * Sorting what is on a page for Clear, and the rules around it. Pure functions with no device calls, so they are
 * unit-tested. Clear removes the user's drawing, so every rule here errs towards keeping.
 */
import type {Point, Rect} from './geometry';
import {cellOf, type CellGrid} from './pixels';
import {WHITE_PEN, isOwnMark, readTag, pickableLayers, type AcrossChoice, type Layer} from './plan';

// ---- What the page holds --------------------------------------------------------------------------------------------

/** The element type numbers of the SDK. */
export const TYPE_STROKE = 0;
export const TYPE_TITLE = 100;
export const TYPE_LINK = 600;
export const TYPE_GEO = 700;

/** The part of a device element this module reads. Any of these may be missing. */
export type RawElement = {
  type?: number;
  numInPage?: number;
  layerNum?: number;
  userData?: unknown;
  stroke?: {penColor?: number} | null;
  geometry?: {
    type?: string;
    points?: Point[] | null;
    penColor?: number;
    ellipseCenterPoint?: Point | null;
    ellipseMajorAxisRadius?: number;
    ellipseMinorAxisRadius?: number;
    ellipseAngle?: number;
  } | null;
  title?: {controlTrailNums?: number[]} | null;
  /** A stroke's box on the page; only read for a stroke with no points and no outline. */
  recognizeResult?: unknown;
  link?: {controlTrailNums?: number[]} | null;
};

export type ItemKind = 'stroke' | 'line' | 'polygon' | 'ellipse' | 'other';

/** One element of the page, reduced to what sorting needs. */
export type Item = {
  num: number | null;
  layerId: number | null;
  kind: ItemKind;
  /** Carries this plugin's own tag. */
  own: boolean;
  white: boolean;
  /** A stroke that belongs to a heading or a link. */
  heading: boolean;
  points: Point[];
  ellipse: {c: Point; rx: number; ry: number; angle: number} | null;
  /**
   * Only for a stroke the user partly erased, which has no points: the closed shapes where its ink is, from its outline or
   * else its box (TASK-0175). Clear leaves such a stroke; this only tells where it lies, so the Clear page can say so.
   */
  erased?: Point[][];
};

/** Where a stroke with no points lies: its outline `contoursSrc`, else its box; nothing when it has neither. */
export function placeOfErased(contours: unknown, box: unknown): Point[][] {
  const shapes = (Array.isArray(contours) ? contours : []).map(c => (Array.isArray(c) ? c.filter(finite) : [])).filter(c => c.length >= 3);
  if (shapes.length > 0) {
    return shapes;
  }
  const b = (box ?? {}) as Record<string, unknown>;
  const [left, top, right, bottom] = [b.up_left_point_x, b.up_left_point_y, b.down_right_point_x, b.down_right_point_y] as number[];
  if (![left, top, right, bottom].every(v => Number.isFinite(v)) || right <= left || bottom <= top) {
    return [];
  }
  return [[{x: left, y: top}, {x: right, y: top}, {x: right, y: bottom}, {x: left, y: bottom}]];
}

/** The stroke numbers that headings and links hold. Their strokes are the heading's or the link's, not drawing to clear. */
export function headingNumbers(elements: RawElement[]): Set<number> {
  const nums = new Set<number>();
  for (const el of elements) {
    const held = el?.type === TYPE_TITLE ? el.title?.controlTrailNums : el?.type === TYPE_LINK ? el.link?.controlTrailNums : undefined;
    if (Array.isArray(held)) {
      held.forEach(n => typeof n === 'number' && nums.add(n));
    }
  }
  return nums;
}

const finite = (p: unknown): p is Point => !!p && Number.isFinite((p as Point).x) && Number.isFinite((p as Point).y);

/**
 * One element as an Item. `strokePoints` are the points of a stroke, which the device gives apart from the element, as are
 * `contours`, its outline, asked for only when there are no points. Handwriting
 * is type 0, a line or shape is type 700; everything else (pictures, text, headings, links, stars) is 'other' and never sorted.
 */
export function toItem(el: RawElement, strokePoints: Point[] | null, headings: Set<number>, contours?: unknown): Item {
  const num = typeof el?.numInPage === 'number' ? el.numInPage : null;
  const tag = readTag(el?.userData);
  const base = {
    num,
    layerId: typeof el?.layerNum === 'number' ? el.layerNum : null,
    own: !!tag && isOwnMark(tag.mark),
    white: false,
    heading: num !== null && headings.has(num),
    points: [] as Point[],
    ellipse: null as Item['ellipse'],
  };
  if (el?.type === TYPE_STROKE) {
    const item: Item = {...base, kind: 'stroke', white: el.stroke?.penColor === WHITE_PEN, points: (strokePoints ?? []).filter(finite)};
    // Points read and found empty. Points that could not be read (null) say nothing about the eraser.
    const place = strokePoints?.length === 0 ? placeOfErased(contours, el.recognizeResult) : [];
    return place.length > 0 ? {...item, erased: place} : item;
  }
  const g = el?.type === TYPE_GEO ? el.geometry : null;
  if (!g) {
    return {...base, kind: 'other'};
  }
  const white = g.penColor === WHITE_PEN;
  if (g.type === 'GEO_circle' || g.type === 'GEO_ellipse') {
    const major = g.ellipseMajorAxisRadius;
    const minor = g.ellipseMinorAxisRadius;
    if (finite(g.ellipseCenterPoint) && typeof major === 'number' && major > 0) {
      const rx = major;
      const ry = typeof minor === 'number' && minor > 0 ? minor : major;
      return {...base, kind: 'ellipse', white, ellipse: {c: g.ellipseCenterPoint, rx, ry, angle: Number(g.ellipseAngle) || 0}};
    }
    return {...base, kind: 'other'};
  }
  const points = Array.isArray(g.points) ? g.points.filter(finite) : [];
  return {...base, kind: g.type === 'GEO_polygon' ? 'polygon' : 'line', white, points};
}

// ---- Sampling -------------------------------------------------------------------------------------------------------

/** The most pixels between two samples along a path. */
export const SAMPLE_STEP_PX = 4;
/** How far outside the panel's inside a stroke may still be and count as inside, so a stroke that touches the border is inside. */
export const TOUCH_GROW_PX = 12;

/** Points along a path with at most `step` pixels between them; the corners are always samples. */
export function samplePath(points: Point[], closed: boolean = false, step: number = SAMPLE_STEP_PX): Point[] {
  if (points.length === 0) {
    return [];
  }
  const out: Point[] = [points[0]];
  const path = closed && points.length > 2 ? [...points, points[0]] : points;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 1; k <= n; k++) {
      out.push({x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n});
    }
  }
  return out;
}

/** The outline of an ellipse, sampled. The device does not say whether its angle is in degrees or radians, so both are sampled. */
export function sampleEllipse(e: NonNullable<Item['ellipse']>, step: number = SAMPLE_STEP_PX): Point[] {
  const n = Math.max(16, Math.ceil((2 * Math.PI * Math.max(e.rx, e.ry)) / step));
  const angles = e.angle === 0 || e.rx === e.ry ? [0] : [e.angle, (e.angle * Math.PI) / 180];
  const out: Point[] = [];
  for (const a of angles) {
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    for (let k = 0; k < n; k++) {
      const t = (2 * Math.PI * k) / n;
      const [x, y] = [e.rx * Math.cos(t), e.ry * Math.sin(t)];
      out.push({x: e.c.x + x * cos - y * sin, y: e.c.y + x * sin + y * cos});
    }
  }
  return out;
}

/** The samples of an item; empty when it has no usable path. */
export function samplesOf(item: Item): Point[] {
  if (item.kind === 'ellipse') {
    return item.ellipse ? sampleEllipse(item.ellipse) : [];
  }
  return item.kind === 'other' ? [] : samplePath(item.points, item.kind === 'polygon');
}

// ---- The panel's area -----------------------------------------------------------------------------------------------

/** The panel Clear works in: one this plugin drew (its rectangle and the half of its border width) or one found from the template. */
export type ClearPanel = {kind: 'own'; rect: Rect; halfBorder: number} | {kind: 'region'; region: CellGrid; edgeLayers: number[]};

export type PanelArea = {inside: (p: Point) => boolean; near: (p: Point) => boolean};

function inRegion(region: CellGrid, p: Point): boolean {
  const at = cellOf(region, p);
  return !!at && region.cells[at.row * region.cols + at.col] === 1;
}

const DIRECTIONS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7, 0.7],
  [-0.7, 0.7],
  [0.7, -0.7],
  [-0.7, -0.7],
];

/** The inside of the panel, and the inside grown by TOUCH_GROW_PX. */
export function areaOf(panel: ClearPanel, grow: number = TOUCH_GROW_PX): PanelArea {
  if (panel.kind === 'own') {
    const {rect, halfBorder: h} = panel;
    const within = (p: Point, d: number) => p.x >= rect.left + h - d && p.x <= rect.right - h + d && p.y >= rect.top + h - d && p.y <= rect.bottom - h + d;
    return {inside: p => within(p, 0), near: p => within(p, grow)};
  }
  const {region} = panel;
  return {
    inside: p => inRegion(region, p),
    near: p => {
      if (inRegion(region, p)) {
        return true;
      }
      for (let d = region.cell; d <= grow + region.cell - 1; d += region.cell) {
        const r = Math.min(d, grow);
        if (DIRECTIONS.some(([dx, dy]) => inRegion(region, {x: p.x + dx * r, y: p.y + dy * r}))) {
          return true;
        }
      }
      return false;
    },
  };
}

export type Where = 'inside' | 'crossing' | 'outside';

/**
 * Where an item lies. Outside: no sample in the panel's inside. Inside: every sample in the inside grown by 12 px. Crossing:
 * the rest. An item with no samples is 'outside', so it is never touched.
 */
export function whereIs(item: Item, area: PanelArea): Where {
  const samples = samplesOf(item);
  if (samples.length === 0 || !samples.some(area.inside)) {
    return 'outside';
  }
  return samples.every(area.near) ? 'inside' : 'crossing';
}

// ---- Sorting the page -----------------------------------------------------------------------------------------------

/** Why an item is never removed, or null when it may be. */
export type Protection = 'panel' | 'white' | 'heading' | 'other' | 'unreadable' | null;

export function protectionOf(item: Item): Protection {
  if (item.kind === 'other') {
    return 'other';
  }
  if (item.own) {
    return 'panel';
  }
  if (item.white) {
    return 'white';
  }
  if (item.heading) {
    return 'heading';
  }
  return item.num === null || item.layerId === null || samplesOf(item).length === 0 ? 'unreadable' : null;
}

export type Entry = {num: number; layerId: number; where: 'inside' | 'crossing'};
export type KeptCounts = {panel: number; edge: number; white: number; heading: number};
/** A partly erased stroke in or across a panel: its place in the items read, so it counts once for several panels. */
export type ErasedStroke = {id: number; layerId: number};

/**
 * A dark ruled line or shape on a ticked layer (the layers the panel was picked from). It counts as an edge of the panel, so
 * Clear keeps it and the screen says so. Freehand strokes are never edges.
 */
function isEdgeLine(item: Item, panel: ClearPanel): boolean {
  return panel.kind === 'region' && item.layerId !== null && panel.edgeLayers.includes(item.layerId) && item.kind !== 'stroke';
}

/**
 * Sorts every item. `entries` are the items that may be removed and lie inside or across the border. `kept` counts the items
 * that never are (lines of this plugin, white strokes, strokes of headings and links) and still touch the panel.
 */
export function sortPage(items: Item[], panel: ClearPanel): {entries: Entry[]; kept: KeptCounts; erased: ErasedStroke[]} {
  const area = areaOf(panel);
  const entries: Entry[] = [];
  const kept: KeptCounts = {panel: 0, edge: 0, white: 0, heading: 0};
  const erased: ErasedStroke[] = [];
  for (const [id, item] of items.entries()) {
    const why = protectionOf(item);
    if (why === 'unreadable' && item.erased && item.layerId !== null) {
      if (item.erased.some(points => whereIs({...item, kind: 'polygon', points}, area) !== 'outside')) {
        erased.push({id, layerId: item.layerId});
      }
    }
    if (why === 'other' || why === 'unreadable') {
      continue;
    }
    if (!why && isEdgeLine(item, panel)) {
      kept.edge += samplesOf(item).some(area.near) ? 1 : 0;
      continue;
    }
    const where = whereIs(item, area);
    if (where === 'outside') {
      continue;
    }
    if (why) {
      kept[why] += 1;
    } else {
      entries.push({num: item.num as number, layerId: item.layerId as number, where});
    }
  }
  return {entries, kept, erased};
}

/** How many partly erased strokes lie on these layers, each once however many panels it lies in. */
export function erasedCount(erased: ErasedStroke[], layerIds: number[]): number {
  return new Set(erased.filter(e => layerIds.includes(e.layerId)).map(e => e.id)).size;
}

// ---- Layers, ticks and numbers --------------------------------------------------------------------------------------

export type ClearLayer = {layerId: number; name: string; inside: number; crossing: number; isCurrent: boolean};

/** The layers (not the background) that hold something removable in or across the panel, in the order of the Layers panel. */
export function clearLayers(entries: Entry[], layers: Layer[]): ClearLayer[] {
  return pickableLayers(layers)
    .map(l => ({
      layerId: l.layerId,
      name: l.name,
      inside: entries.filter(e => e.layerId === l.layerId && e.where === 'inside').length,
      crossing: entries.filter(e => e.layerId === l.layerId && e.where === 'crossing').length,
      isCurrent: !!l.isCurrentLayer,
    }))
    .filter(l => l.inside + l.crossing > 0);
}

/** The layer ticked at first: the layer the user was on when it has items inside, otherwise the layer with the most inside. */
export function suggestedTicks(rows: ClearLayer[]): number[] {
  const current = rows.find(r => r.isCurrent && r.inside > 0);
  if (current) {
    return [current.layerId];
  }
  const most = rows.reduce<ClearLayer | null>((best, r) => (best === null || r.inside > best.inside ? r : best), null);
  return most ? [most.layerId] : [];
}

/** The numbers to remove: the entries on the ticked layers, across-the-border ones only when asked. Ascending, no repeats. */
export function removalNumbers(entries: Entry[], ticked: number[], removeCrossing: boolean): number[] {
  const nums = entries.filter(e => ticked.includes(e.layerId) && (e.where === 'inside' || removeCrossing)).map(e => e.num);
  return [...new Set(nums)].sort((a, b) => a - b);
}

/** True when the two lists hold the same numbers. */
export function sameNumbers(a: number[], b: number[]): boolean {
  const x = [...a].sort((p, q) => p - q);
  const y = [...b].sort((p, q) => p - q);
  return x.length === y.length && x.every((n, i) => n === y[i]);
}

/** A planned clear as Draw needs it: the ticked layers, the choice "Across the border" and the number the main page showed. */
export type PlannedClear = {layerIds: number[]; across: AcrossChoice; count: number};

/** A planned clear counted again: the number shown, the number now (null when it has no panel now), and the numbers now. */
export type ClearRecount = {shown: number; now: number | null; nums: number[]};

/**
 * Counts every planned clear again on the page as read now, with the same rules as the Clear page. `regions[i]` is the
 * panel of `clears[i]`, or null when its point lies in no panel now. `edgeLayers` are the ticked Panel layers: their ruled
 * lines are the panels' edges and are kept. Each clear is counted on the whole page as read, not on the page left by the
 * clears before it. `same` is true only when every clear has its panel and counts the number the main page showed.
 * `all` holds the numbers of every clear together, ascending and once each, so Draw deletes them in one call: deleting in
 * several calls would shift the numbers of the items after the first delete.
 */
export function recountClears(
  items: Item[],
  clears: PlannedClear[],
  regions: (CellGrid | null)[],
  edgeLayers: number[],
): {recounts: ClearRecount[]; same: boolean; all: number[]} {
  const recounts = clears.map((c, i): ClearRecount => {
    const region = regions[i];
    if (!region) {
      return {shown: c.count, now: null, nums: []};
    }
    const sorted = sortPage(items, {kind: 'region', region, edgeLayers});
    const nums = removalNumbers(sorted.entries, c.layerIds, c.across === 'remove');
    return {shown: c.count, now: nums.length, nums};
  });
  const same = recounts.every(r => r.now === r.shown);
  const all = [...new Set(recounts.flatMap(r => r.nums))].sort((a, b) => a - b);
  return {recounts, same, all};
}

/**
 * How many items a clear removes in a panel (`region`), with the rules Draw counts it with (`recountClears`). The main page
 * uses it when a planned clear's panel changed shape (TASK-0059).
 */
export function countClear(items: Item[], region: CellGrid, layerIds: number[], across: AcrossChoice, edgeLayers: number[]): number {
  return recountClears(items, [{layerIds, across, count: 0}], [region], edgeLayers).all.length;
}

// ---- Sentences ------------------------------------------------------------------------------------------------------

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** The line under a layer in the list, such as "34 inside, 2 across the border". */
export function layerCountLine(inside: number, crossing: number): string {
  return [inside > 0 ? `${inside} inside` : '', crossing > 0 ? `${crossing} across the border` : ''].filter(Boolean).join(', ');
}

/** What the band adds to what Draw removes, when partly erased strokes stay (TASK-0175). */
export function erasedStayLine(n: number): string {
  return `${count(n, 'partly erased stroke stays', 'partly erased strokes stay')}.`;
}

/** What the band says when nothing can be cleared and partly erased strokes are why. */
export function onlyErasedMessage(n: number): string {
  return `Nothing to clear. ${count(n, 'partly erased stroke stays', 'partly erased strokes stay')}, because Clear cannot remove ${n === 1 ? 'it' : 'them'}.`;
}

/** What Clear keeps whatever the choices are, with the counts found in this panel. */
export function keptLine(kept: KeptCounts, erased: number = 0): string {
  const parts = [
    erased > 0 ? count(erased, 'partly erased stroke', 'partly erased strokes') : '',
    kept.panel > 0 ? count(kept.panel, 'line of a Comic Panels panel', 'lines of Comic Panels panels') : '',
    kept.edge > 0 ? count(kept.edge, 'ruled line or shape that counts as a panel edge', 'ruled lines or shapes that count as panel edges') : '',
    kept.white > 0 ? count(kept.white, 'white stroke', 'white strokes') : '',
    kept.heading > 0 ? count(kept.heading, 'stroke of a heading or link', 'strokes of headings and links') : '',
  ].filter(Boolean);
  const never = 'Pictures, text boxes, headings and links are never removed.';
  return parts.length > 0 ? `Kept: ${parts.join(', ')}. ${never}` : `Nothing in the panel is protected. ${never}`;
}

export const NOTHING_TO_CLEAR_MESSAGE = 'There is no drawing to clear in the selected panels.';
