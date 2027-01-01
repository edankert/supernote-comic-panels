/**
 * What a Draw does with the white gap lines (TASK-0121), from the panels of the plan and the page's items. No device calls:
 * Draw passes a fresh read of the page, the main page the one of the opening.
 */
import {coverLines, ownBlackLines, userLinesOf, type BorderSide, type CoverLine} from './coverLines';
import type {Point, Size} from './geometry';
import {coversPixel} from './edits';
import type {InkPixels} from './inkPixels';
import {BACKGROUND_LAYER_ID} from './panels';
import {PEN_UNITS_PER_PX} from './pixels';
import type {StrokePlace} from './stroke-places';
import {WHITE_PEN, isGapLine, isGapPart, isWhiteMarkPart, isOwnMark, isShapeMark, lassoKeepOut, oldLinesLasso, readTag, type KeepOutElement, type UndoWay} from './plan';
import {drawnWidth, planGaps, type GapBorder, type GapLine, type GapPanel} from './whiteGaps';

/** True when the segment from a to b has a point in the rectangle. */
function crosses(a: Point, b: Point, r: {left: number; top: number; right: number; bottom: number}): boolean {
  let from = 0;
  let to = 1;
  const clip = (p: number, q: number): boolean => {
    if (p === 0) {
      return q >= 0;
    }
    const t = q / p;
    from = p < 0 ? Math.max(from, t) : from;
    to = p < 0 ? to : Math.min(to, t);
    return from <= to;
  };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return clip(-dx, a.x - r.left) && clip(dx, r.right - a.x) && clip(-dy, a.y - r.top) && clip(dy, r.bottom - a.y);
}

/** What the white is worked out from, besides the page's items. */
export type WhiteRequest = {
  panels: GapPanel[];
  /** The user's straight lines that are borders on the ticked layers. */
  userBorders: GapBorder[];
  /** False with "Template": no new white, only old white that reaches into a panel is taken away. */
  lay: boolean;
  /** The sides of the panels of the plan (`borderSides`), for the lines Draw lays over every border (TASK-0126). */
  sides?: BorderSide[];
  /** The template's ink pixel by pixel, to lay those lines where the old borders lie. */
  ink?: InkPixels | null;
};

/** An item as `getElements` lists it, as far as this file reads it. */
export type PageItem = {
  userData?: unknown;
  layerNum?: unknown;
  numInPage?: unknown;
  geometry?: {points?: Point[] | null; penWidth?: unknown; penColor?: unknown} | null;
};

/** A gap line on the page. */
export type OldGap = {tag: string; a: Point; b: Point; units: number; layerNum: number};

export type WhiteWork = {
  /** True when the layer holds nothing but this plugin's own items, or Draw makes it. */
  ownLayer: boolean;
  /** The new white lines, empty when white is not laid or none is needed. */
  add: GapLine[];
  /** The old white lines that go: they reach into a panel or, with no panels, all of them. */
  stale: OldGap[];
  /** The old white marks that go: they hide something inside a panel. */
  marks: OldGap[];
};

const ends = (el: PageItem): [Point, Point] | null => {
  const pts = el.geometry?.points;
  return Array.isArray(pts) && pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null;
};

const penWidth = (el: PageItem): number | null => (typeof el.geometry?.penWidth === 'number' && el.geometry.penWidth > 0 ? el.geometry.penWidth : null);

export function gapLinesOf(items: PageItem[]): OldGap[] {
  return items.flatMap(el => {
    const e = ends(el);
    const units = penWidth(el);
    return e && units && typeof el.layerNum === 'number' && isGapLine(el.userData) ? [{tag: el.userData as string, a: e[0], b: e[1], units, layerNum: el.layerNum}] : [];
  });
}

/** True when nothing on this layer is anything but this plugin's own. */
export function isOwnLayer(items: PageItem[], layerId: number): boolean {
  return items.every(el => {
    if (el.layerNum !== layerId) {
      return true;
    }
    const tag = readTag(el.userData);
    return !!tag && isOwnMark(tag.mark);
  });
}

/**
 * True when Draw with "Layer" may move this layer to the top: it holds only this plugin's lines, or it is still to be made
 * (`layerId` null). Draw asks it (`WhiteWork.ownLayer`), and so does the row "Draw on layer" (TASK-0154).
 */
export function goesOnTop(items: PageItem[], layerId: number | null): boolean {
  return layerId === null || isOwnLayer(items, layerId);
}

export const LAYER_ON_TOP_SENTENCE = 'Goes to the top.';
export const LAYER_STAYS_SENTENCE = 'Stays in place: your drawing is on it.';

/** What the row "Draw on layer" says while "Layer" is chosen. */
export function layerPlaceSentence(items: PageItem[], layerId: number | null): string {
  return goesOnTop(items, layerId) ? LAYER_ON_TOP_SENTENCE : LAYER_STAYS_SENTENCE;
}

/** This plugin's black lines on the page that stay, whatever layer they are on. */
function stayingBorders(items: PageItem[], removed: ReadonlySet<string>): GapBorder[] {
  return items.flatMap(el => {
    const tag = readTag(el.userData);
    const e = ends(el);
    const units = penWidth(el);
    if (!tag || !isOwnMark(tag.mark) || !e || !units || removed.has(el.userData as string)) {
      return [];
    }
    if (isGapLine(el.userData) || isShapeMark(el.userData) || isWhiteMarkPart(tag.part) || el.geometry?.penColor === WHITE_PEN) {
      return [];
    }
    return [{a: e[0], b: e[1], widthPx: units / PEN_UNITS_PER_PX}];
  });
}

/** What the main page knows about the white before Draw, from the items of the opening: no geometry is worked out. */
export type GapState = {
  /** The chosen layer also holds the user's drawing, so it gets no white gaps. */
  shared: boolean;
  /** The chosen layer holds border lines of this plugin and no white gap line. */
  missing: boolean;
  /** The chosen layer holds border lines of this plugin and lies under another layer. */
  under: boolean;
};

export const NO_GAP_STATE: GapState = {shared: false, missing: false, under: false};

/**
 * `layers` are listed top first; `planned` is true when something is planned. With nothing planned, Draw has something to
 * do only on a layer that holds border lines of this plugin: a page whose panels are only in the template is not filled
 * unasked, it gets its white with the first Draw that draws a line.
 */
export function gapState(items: PageItem[], layers: {layerId: number}[], target: {layerId: number; exists: boolean}, planned: boolean): GapState {
  const bordered =
    target.exists &&
    items.some(el => {
      const tag = readTag(el.userData);
      return el.layerNum === target.layerId && !!tag && isOwnMark(tag.mark) && /^b[0-9]+$/.test(tag.part);
    });
  if (target.exists && !isOwnLayer(items, target.layerId)) {
    return {shared: planned || bordered, missing: false, under: false};
  }
  if (!bordered) {
    return NO_GAP_STATE;
  }
  return {
    shared: false,
    missing: !gapLinesOf(items).some(l => l.layerNum === target.layerId),
    under: layers.find(l => l.layerId >= 0)?.layerId !== target.layerId,
  };
}

/** A line of the chosen layer as it is laid again when the whole layer is lassoed. `at` is its index in the read. */
export type LayerLine = {at: number; tag: string; part: string; settings: string; a: Point; b: Point; units: number; penColor: number; num: number | null};

/**
 * Every item of the layer as one of this plugin's straight lines, or null when one of them cannot be laid again: the user's
 * drawing, or a piece the eraser cut, which has no two points.
 */
export function layerLines(items: PageItem[], layerId: number): LayerLine[] | null {
  const out: LayerLine[] = [];
  for (let at = 0; at < items.length; at++) {
    const el = items[at];
    if (el.layerNum !== layerId) {
      continue;
    }
    const tag = readTag(el.userData);
    const geo = el.geometry;
    const units = penWidth(el);
    const points = geo?.points;
    if (!tag || !isOwnMark(tag.mark) || !units || typeof geo?.penColor !== 'number' || !Array.isArray(points) || points.length !== 2) {
      return null;
    }
    out.push({at, tag: el.userData as string, part: tag.part, settings: tag.settings, a: points[0], b: points[1], units, penColor: geo.penColor, num: typeof el.numInPage === 'number' ? el.numInPage : null});
  }
  return out;
}

/**
 * The white of a layer whose lines are all laid again: planned afresh, under every black line of the layer, old or new, so
 * only the borders of other layers, of the template and of the user limit it. `staying` are the layer's lines that stay.
 */
export function whiteAfresh(request: WhiteRequest, items: PageItem[], page: Size, layerId: number, staying: LayerLine[], newBorders: GapBorder[], removed: ReadonlySet<string>): GapLine[] {
  const black = staying.filter(l => l.penColor !== WHITE_PEN && !isWhiteMarkPart(l.part) && !isGapPart(l.part) && !l.part.startsWith('s'));
  const under = black.map(l => ({a: l.a, b: l.b, widthPx: l.units / PEN_UNITS_PER_PX}));
  const others = items.filter(el => el.layerNum !== layerId);
  const input = {page, panels: request.panels, newBorders: [...newBorders, ...under], oldBorders: [...stayingBorders(others, removed), ...request.userBorders]};
  return planGaps({...input, existing: []}, request.lay).add;
}

/**
 * The lines that put every border of the panels on the layer (TASK-0126): none with "Template", or when the layer holds the
 * user's drawing. `layerId` is the layer, null when Draw makes it; `newBorders` are the black lines this Draw adds anyway.
 */
export function coverWork(request: WhiteRequest, items: PageItem[], layerId: number | null, newBorders: GapBorder[], removed: ReadonlySet<string>): CoverLine[] {
  if (!request.lay || !request.sides || (layerId !== null && !isOwnLayer(items, layerId))) {
    return [];
  }
  const own = [...(layerId === null ? [] : ownBlackLines(items, layerId, removed)), ...newBorders];
  // A line gives a border its colour only when it is a border itself: straight, on a ticked layer (`userBorders`).
  const ticked = (l: {a: Point; b: Point}) => request.userBorders.some(u => Math.hypot(u.a.x - l.a.x, u.a.y - l.a.y) <= 2 && Math.hypot(u.b.x - l.b.x, u.b.y - l.b.y) <= 2);
  return coverLines(request.sides, own, userLinesOf(items).filter(ticked), request.ink, request.panels);
}

// ---- No white inside a panel (TASK-0131) ------------------------------------------------------------------------------

/** How much wider than it is a black line counts as covering, in px, so a sliver beside a border is not counted. */
const BLACK_SPARE_PX = 2;
/** How far apart along a line its pixels are looked at. */
const ALONG_PX = 4;

/** True when the point lies inside one of the panels, more than half a pixel from its sides. Corners go clockwise. */
function insidePanel(panels: GapPanel[], p: Point): boolean {
  return panels.some(({corners}) =>
    corners.every((a, i) => {
      const b = corners[(i + 1) % corners.length];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      return length === 0 || ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / length > 0.5;
    }),
  );
}

/** Tells whether a black line of `black` covers a pixel. */
function coveredBy(black: GapBorder[]): (x: number, y: number) => boolean {
  const lines = black.map(l => {
    const widthPx = Math.max(1, Math.round(l.widthPx)) + BLACK_SPARE_PX;
    const reach = widthPx + 1;
    return {
      line: {a: l.a, b: l.b, widthPx, white: false, units: 0, penColor: 0},
      left: Math.min(l.a.x, l.b.x) - reach,
      right: Math.max(l.a.x, l.b.x) + reach,
      top: Math.min(l.a.y, l.b.y) - reach,
      bottom: Math.max(l.a.y, l.b.y) + reach,
    };
  });
  return (x, y) => lines.some(l => x >= l.left && x <= l.right && y >= l.top && y <= l.bottom && coversPixel(l.line, x, y));
}

/** The pixels along a line, `spare` px past each side of it: at every step along it, its pixels across. */
function pixelsOf(l: GapBorder, spare: number): {x: number; y: number; t: number; s: number}[] {
  const length = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y);
  const u = length > 0 ? {x: (l.b.x - l.a.x) / length, y: (l.b.y - l.a.y) / length} : {x: 1, y: 0};
  const half = Math.floor(Math.max(1, l.widthPx) / 2) + spare;
  const out: {x: number; y: number; t: number; s: number}[] = [];
  for (let t = 0; t <= length; t += ALONG_PX) {
    for (let s = -half; s <= half; s++) {
      out.push({x: Math.floor(l.a.x + u.x * t - u.y * s), y: Math.floor(l.a.y + u.y * t + u.x * s), t, s});
    }
  }
  return out;
}

/**
 * Says which white marks "Layer on top" still draws: those that hide nothing inside a panel. A mark hides something where
 * it lies inside a panel and no black line of `black` covers it. With no panel at all no mark is drawn.
 */
export function whiteKeeper(panels: GapPanel[], black: GapBorder[]): (white: GapBorder) => boolean {
  const covered = coveredBy(black);
  const boxes = panels.map(({corners}) => ({left: Math.min(...corners.map(c => c.x)), right: Math.max(...corners.map(c => c.x)), top: Math.min(...corners.map(c => c.y)), bottom: Math.max(...corners.map(c => c.y))}));
  return white => {
    if (panels.length === 0) {
      return false;
    }
    // Only a panel whose box comes near the mark can hold one of its pixels.
    const reach = white.widthPx + 2;
    const [left, right] = [Math.min(white.a.x, white.b.x) - reach, Math.max(white.a.x, white.b.x) + reach];
    const [top, bottom] = [Math.min(white.a.y, white.b.y) - reach, Math.max(white.a.y, white.b.y) + reach];
    const near = panels.filter((_p, i) => boxes[i].left <= right && boxes[i].right >= left && boxes[i].top <= bottom && boxes[i].bottom >= top);
    return !pixelsOf({...white, widthPx: Math.max(1, white.widthPx - 2)}, 0).some(p => insidePanel(near, {x: p.x + 0.5, y: p.y + 0.5}) && !covered(p.x, p.y));
  };
}

/** This plugin's white marks over old borders that are on the page, on any layer; those in `removed` left out. */
export function pageWhiteMarks(items: PageItem[], removed: ReadonlySet<string>): OldGap[] {
  return items.flatMap(el => {
    const tag = readTag(el.userData);
    const e = ends(el);
    const units = penWidth(el);
    if (!tag || !isOwnMark(tag.mark) || !e || !units || typeof el.layerNum !== 'number' || removed.has(el.userData as string)) {
      return [];
    }
    const white = !isGapPart(tag.part) && !isShapeMark(el.userData) && (isWhiteMarkPart(tag.part) || el.geometry?.penColor === WHITE_PEN);
    return white ? [{tag: el.userData as string, a: e[0], b: e[1], units, layerNum: el.layerNum}] : [];
  });
}

/** Old borders that stay in sight inside a panel: whether the template holds one, and the layers of the user's own. */
export type OldBorders = {template: boolean; layers: string[]; stretches: (GapBorder & {penColor: number})[]};

export const NO_OLD_BORDERS: OldBorders = {template: false, layers: [], stretches: []};

/** An old border of the user's own: a straight line and its layer. */
export type OldUserLine = GapBorder & {layerId: number; penColor: number};

export type InSight = {
  panels: GapPanel[];
  /** Every black line of this plugin after the Draw. */
  black: GapBorder[];
  /** Where an old border may come into sight: the lines taken away and the white marks that are not drawn. */
  places: GapBorder[];
  /** The template's ink pixel by pixel, null when it was not read. */
  ink: InkPixels | null | undefined;
  userLines: OldUserLine[];
  layers: {layerId: number; name: string}[];
};

/** How far past a place an old border is looked for, in px: it may be a few px wider than the line that lay on it. */
const SEARCH_PX = 3;
/** A border in sight runs at least this far; anything shorter is a corner or a border that only crosses. */
const IN_SIGHT_PX = 16;

/**
 * The one rule for "an old border stays in sight" (TASK-0131): along the places, a pixel that is ink of the template or of a
 * straight line of the user's, inside a panel and under no black line. It gives whether the template holds one, the names
 * of the user's layers that do, and the stretches, for the picture.
 */
export function oldBordersInSight({panels, black, places, ink, userLines, layers}: InSight): OldBorders {
  const covered = coveredBy(black);
  const theirs = userLines.map(u => ({...u, has: coveredBy([{...u, widthPx: u.widthPx - BLACK_SPARE_PX}])}));
  let template = false;
  const ids = new Set<number>();
  const stretches: OldBorders['stretches'] = [];
  for (const place of panels.length > 0 ? places : []) {
    const rows = new Map<number, {x: number; y: number; s: number; user: (typeof theirs)[number] | null}[]>();
    for (const p of pixelsOf(place, SEARCH_PX)) {
      const dark = !!ink?.ink(p.x, p.y);
      const user = theirs.find(u => u.has(p.x, p.y)) ?? null;
      if ((dark || user) && insidePanel(panels, {x: p.x + 0.5, y: p.y + 0.5}) && !covered(p.x, p.y)) {
        const row = rows.get(p.t) ?? [];
        row.push({x: p.x, y: p.y, s: p.s, user});
        rows.set(p.t, row);
      }
    }
    let run: number[] = [];
    const end = () => {
      if (run.length > 1 && run[run.length - 1] - run[0] >= IN_SIGHT_PX) {
        const all = run.flatMap(t => rows.get(t)!);
        const user = all.find(p => p.user)?.user ?? null;
        if (user) {
          ids.add(user.layerId);
        } else {
          template = true;
        }
        const length = Math.hypot(place.b.x - place.a.x, place.b.y - place.a.y) || 1;
        const u = {x: (place.b.x - place.a.x) / length, y: (place.b.y - place.a.y) / length};
        const across = [Math.min(...all.map(p => p.s)), Math.max(...all.map(p => p.s))];
        const s = (across[0] + across[1]) / 2;
        const at = (t: number) => ({x: place.a.x + u.x * t - u.y * s, y: place.a.y + u.y * t + u.x * s});
        stretches.push({a: at(run[0]), b: at(run[run.length - 1]), widthPx: across[1] - across[0] + 1, penColor: user?.penColor ?? 0});
      }
      run = [];
    };
    for (const t of [...rows.keys()].sort((a, b) => a - b)) {
      if (run.length > 0 && t - run[run.length - 1] > ALONG_PX) {
        end();
      }
      run.push(t);
    }
    end();
  }
  return {template, layers: layers.filter(l => ids.has(l.layerId)).map(l => l.name), stretches};
}

/**
 * What "Layer on top" leaves of the old borders after the next Draw, as the band and the picture show it: which planned
 * white marks are drawn all the same, and what stays in sight.
 */
export function sightOf(input: {
  panels: GapPanel[];
  /** Every planned line. */
  lines: (GapBorder & {white: boolean})[];
  /** The lines of this plugin that Draw takes away. */
  removed: (GapBorder & {tag: string; white?: boolean})[];
  items: PageItem[];
  sides: GapBorder[];
  ink: InkPixels | null | undefined;
  userLines: OldUserLine[];
  /** As `getLayers` gives them: what lies on a hidden layer is not in sight (TASK-0136). */
  layers: {layerId: number; name: string; isVisible?: boolean}[];
}): {keeps: (white: GapBorder) => boolean; old: OldBorders} {
  const {panels, lines, removed, items, sides, layers} = input;
  const hidden = new Set(layers.filter(l => l.isVisible === false).map(l => l.layerId));
  const ink = hidden.has(BACKGROUND_LAYER_ID) ? null : input.ink;
  const userLines = input.userLines.filter(u => !hidden.has(u.layerId));
  const black = lines.filter(l => !l.white);
  const gone = new Set(removed.map(l => l.tag));
  const keeps = whiteKeeper(panels, black);
  // A white mark is drawn a little narrower than it is asked for.
  const drawn = (w: GapBorder) => ({a: w.a, b: w.b, widthPx: drawnWidth(w.widthPx)});
  const marks = pageWhiteMarks(items, gone)
    .map(m => drawn({a: m.a, b: m.b, widthPx: m.units / PEN_UNITS_PER_PX}))
    .filter(m => !keeps(m));
  const places = [...removed.filter(l => !l.white), ...lines.filter(l => l.white && !keeps(drawn(l))), ...marks];
  const old = oldBordersInSight({panels, black: [...black, ...stayingBorders(items, gone), ...sides], places, ink, userLines, layers});
  return {keeps: w => keeps(drawn(w)), old};
}

/**
 * Why one undo will not take the next Draw back, as far as the page tells it beforehand (TASK-0132), else null. The rules
 * are those of `drawPlan`: a Clear, old lines on another layer or on several, a layer made by way of the file, old lines
 * that no lasso holds without a neighbour, and a lasso that would hold something else too (TASK-0198). A lasso takes
 * whatever lies even partly in its rectangle: here lines and the user's strokes (`strokes`, from `readStrokePlaces`; one
 * whose place is not known counts as lying in it). Old lines round which no rectangle can be made, such as one short line
 * or one that leans a few pixels, are taken away without undo when the layer holds drawing too.
 * Pictures, text boxes and circles are not looked at.
 */
export function foreseenNoUndo(input: {
  items: PageItem[];
  page: Size;
  clears: number;
  /** The tags of this plugin's lines the Draw takes away. */
  removed: ReadonlySet<string>;
  /** The chosen layer. */
  target: {layerId: number; exists: boolean} | null;
  /** True when new lines go on the chosen layer. */
  adds: boolean;
  newLayerByFile: boolean;
  /** Where the dark strokes lie, by their place in `items`. */
  strokes?: ReadonlyMap<number, StrokePlace> | null;
}): UndoWay | null {
  const {items, page, clears, removed, target, adds, newLayerByFile, strokes} = input;
  if (clears > 0) {
    return 'clears';
  }
  const at = items.flatMap((el, i) => (removed.has(el.userData as string) && !isShapeMark(el.userData) ? [i] : []));
  const on = new Set(at.map(i => items[i].layerNum));
  const chosen = adds && target ? target.layerId : on.size === 1 ? [...on][0] : null;
  if (at.length > 0 && chosen === null) {
    return 'spread';
  }
  if ([...on].some(l => l !== chosen)) {
    return 'layers';
  }
  if (adds && target && !target.exists && newLayerByFile) {
    return 'new-layer';
  }
  const old = at.flatMap(i => {
    const e = ends(items[i]);
    const units = penWidth(items[i]);
    return e && units ? [{a: e[0], b: e[1], widthPx: units / PEN_UNITS_PER_PX}] : [];
  });
  if (old.length === 0 || typeof chosen !== 'number' || isOwnLayer(items, chosen)) {
    return null;
  }
  if (!oldLinesLasso(old, page)) {
    return 'no-lasso';
  }
  const gone = new Set(at);
  const rect = oldLinesLasso(old, page, lassoKeepOut(items as KeepOutElement[], gone, chosen));
  if (!rect) {
    return 'neighbours';
  }
  const held = items.some((el, i) => {
    if (gone.has(i) || el.layerNum !== chosen) {
      return false;
    }
    const half = (penWidth(el) ?? 0) / PEN_UNITS_PER_PX / 2;
    const grown = {left: rect.left - half, top: rect.top - half, right: rect.right + half, bottom: rect.bottom + half};
    const line = el.geometry?.points;
    const stroke = strokes?.get(i);
    if (stroke === null) {
      return true;
    }
    if (stroke && 'box' in stroke) {
      const b = stroke.box;
      return b.left <= grown.right && b.right >= grown.left && b.top <= grown.bottom && b.bottom >= grown.top;
    }
    const shapes = Array.isArray(line) && line.length > 0 ? [line] : stroke ?? [];
    return shapes.some(s => s.some((p, k) => crosses(s[Math.max(0, k - 1)], p, grown)));
  });
  return held ? 'strokes' : null;
}

/**
 * The white work of a Draw: `layerId` is the chosen layer, null when Draw makes it. `newBorders` go in after the white,
 * `removed` are the tags of the lines this Draw takes away.
 */
export function whiteWork(
  request: WhiteRequest,
  items: PageItem[],
  page: Size,
  layerId: number | null,
  newBorders: GapBorder[],
  removed: ReadonlySet<string>,
): WhiteWork {
  const ownLayer = goesOnTop(items, layerId);
  const all = gapLinesOf(items);
  const here = all.filter(l => l.layerNum === layerId);
  const elsewhere = all.filter(l => l.layerNum !== layerId);
  const input = {page, panels: request.panels, newBorders, oldBorders: [...stayingBorders(items, removed), ...request.userBorders]};
  const main = planGaps({...input, existing: here}, request.lay && ownLayer);
  const rest = planGaps({...input, existing: elsewhere}, false);
  // White marks of earlier versions that hide something inside a panel go too (TASK-0131).
  const keeps = request.lay && request.panels.length > 0 ? whiteKeeper(request.panels, [...newBorders, ...stayingBorders(items, removed)]) : null;
  const marks = keeps ? pageWhiteMarks(items, removed).filter(m => !keeps({a: m.a, b: m.b, widthPx: drawnWidth(m.units / PEN_UNITS_PER_PX)})) : [];
  return {ownLayer, add: main.add, stale: [...main.stale.map(i => here[i]), ...rest.stale.map(i => elsewhere[i])], marks};
}
