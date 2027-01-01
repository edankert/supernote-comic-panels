/**
 * The page read once into panels as outlines, when it is opened or other layers are ticked (TASK-0199). The panels are
 * found and measured on the page's cells and the template's pixels as before; the plan then needs neither. No device calls.
 * @format
 */
import {MIN_PANEL_PX, isNewPage, type KeptShape, type OwnLine, type PageLines, type PlanContext} from './edits';
import type {Point, Rect, Size} from './geometry';
import type {InkPixels} from './inkPixels';
import {DEFAULT_GAPS, type Gaps, type Margins} from './layouts';
import {areaIn} from './outlineChange';
import type {SavedSide} from './savedPanels';
import {outsideOf} from './outlineMerge';
import {boundsOf, cornersOf, distanceTo, inPanel, inside, lengthOf, sideOf, tidied, unitsOf, withSides, type DrawnBy, type LooseLine, type Outline, type OutlinePage, type OutlineSide, type Through} from './outlineShape';
import {leanOf, placedSide} from './outlineSides';
import {fourMiddles, manyMiddles, type Middle as SideMiddle} from './measureSides';
import {penShift} from './panel-picture';
import type {CellGrid} from './pixels';
import {BORDER_PEN_COLOR} from './plan';
import {keptPanels, measureOutlines, type KeptPanel} from './shapes';
import {largestFree, spotRect, spotSidesShown} from './spots';

/** What the page is read from: its walls, the lines on it, the template's ink, and the shapes its mark remembers. */
export type PageToRead = {walls: CellGrid; lines: PageLines | null; ink?: InkPixels | null; size: Size; margin: Margins; shapes?: KeptShape[]; gaps?: Gaps};

/** A line of the page by its middle line. */
type Middle = {line: Through; by: DrawnBy; units: number; penColor: number};

const middleOf = (l: {a: Point; b: Point; widthPx: number}): Through => {
  const o = penShift(Math.max(1, Math.round(l.widthPx)));
  return [{x: l.a.x + o, y: l.a.y + o}, {x: l.b.x + o, y: l.b.y + o}];
};

/** This plugin's border lines and the user's straight ones. */
function middlesOn(lines: PageLines | null): Middle[] {
  const own = [...(lines?.lines ?? []), ...(lines?.slanted ?? [])].filter((l: OwnLine) => !l.white);
  return [
    ...own.map((l): Middle => ({line: middleOf(l), by: 'own', units: l.units, penColor: l.penColor ?? BORDER_PEN_COLOR})),
    ...(lines?.userLines ?? []).map((l): Middle => ({line: middleOf(l), by: 'user', units: unitsOf(l.widthPx), penColor: BORDER_PEN_COLOR})),
  ];
}

/** A line lies along a side when it is this near at the side's quarters, in page pixels. */
const ALONG_PX = 3;
const at = (line: Through, t: number): Point => ({x: line[0].x + (line[1].x - line[0].x) * t, y: line[0].y + (line[1].y - line[0].y) * t});

/** The line that draws a side: it lies along most of it. */
const lineOn = (side: Through, lines: Middle[], reach = ALONG_PX): Middle | undefined => lines.find(l => [0.25, 0.5, 0.75].filter(t => distanceTo(l.line, at(side, t)) <= reach).length >= 2);

/** A side of the panels with the line that draws it, else with the width and the grey measured in the template (TASK-0201). */
const sideFrom = (line: Through, width: number, lines: Middle[], colour = BORDER_PEN_COLOR): OutlineSide => {
  const m = lineOn(line, lines);
  return {state: 'drawn', units: m?.by === 'own' ? m.units : unitsOf(width), penColor: m?.penColor ?? colour, by: m?.by ?? 'template'};
};

/** How near the page's edge a side without a border lies when it is a side at the edge, in page pixels. */
const AT_EDGE_PX = 8;

/** A panel from what was measured: the middle lines of its sides, clockwise. */
function measured(id: string, middles: SideMiddle[], lines: Middle[], size: Size): Outline | null {
  const edge = ({a, b}: {a: Point; b: Point}) => [a, b].every(p => p.x <= AT_EDGE_PX) || [a, b].every(p => p.y <= AT_EDGE_PX) || [a, b].every(p => p.x >= size.width - AT_EDGE_PX) || [a, b].every(p => p.y >= size.height - AT_EDGE_PX);
  const onEdge = (p: Point): Point => ({x: p.x <= AT_EDGE_PX ? 0 : p.x >= size.width - AT_EDGE_PX ? size.width : p.x, y: p.y <= AT_EDGE_PX ? 0 : p.y >= size.height - AT_EDGE_PX ? size.height : p.y});
  const sides = middles.map((m): OutlineSide => (m.width > 0 ? sideFrom([m.a, m.b], m.width, lines, m.colour) : {state: 'edge', units: 768, penColor: BORDER_PEN_COLOR, by: 'own'}));
  const through = new Map(
    middles.map((m, i): [number, Through] => {
      // A line of this plugin says itself where it lies.
      const own = sides[i].state === 'drawn' ? lineOn([m.a, m.b], lines.filter(l => l.by === 'own')) : undefined;
      return [i, own ? own.line : sides[i].state === 'edge' && edge(m) ? [onEdge(m.a), onEdge(m.b)] : [m.a, m.b]];
    }),
  );
  return withSides({id, corners: middles.map(m => m.a), sides}, through);
}

/** How far a side read on cells may lie from the line that draws it, in page pixels. */
const CELLS_OFF_PX = 14;

/** A panel of another shape, such as an L, when a straight line draws each of its sides; null when one has none. */
function otherSides(id: string, k: KeptPanel, lines: Middle[]): Outline | null {
  const out = outsideOf(k.found.rects.map(r => ({corners: cornersOf(r), sides: cornersOf(r).map((): OutlineSide => ({state: 'drawn', units: 768, penColor: BORDER_PEN_COLOR, by: 'own'}))})));
  if (!out) {
    return null;
  }
  const o: Outline = {id, ...tidied(out.corners, out.sides)};
  const found = o.sides.map((_s, i) => {
    const side = sideOf(o, i);
    const p = placedSide(o, i);
    return lines.filter(l => Math.abs(leanOf(l.line, p.d)) < 0.02).sort((a, b) => distanceTo(a.line, at(side, 0.5)) - distanceTo(b.line, at(side, 0.5))).find(l => [0.25, 0.5, 0.75].every(t => distanceTo(l.line, at(side, t)) <= CELLS_OFF_PX));
  });
  return found.every(Boolean) ? withSides(o, new Map(found.map((m, i) => [i, (m as Middle).line])), found.map((m): OutlineSide => ({state: 'drawn', units: (m as Middle).units, penColor: (m as Middle).penColor, by: (m as Middle).by}))) : null;
}

/** How far apart the places are where an empty place is looked for. */
const SPOT_STEP_PX = 48;

/** The shapes a page remembers, as empty places, but those a panel lies in. */
function shapeSpots(shapes: KeptShape[], panels: Outline[]): Outline[] {
  const out: Outline[] = [];
  for (const {corners, widths} of shapes) {
    const middle = {x: corners.reduce((s, c) => s + c.x / 4, 0), y: corners.reduce((s, c) => s + c.y / 4, 0)};
    if (![...panels, ...out].some(o => inPanel(o, middle))) {
      out.push({id: '', corners: [...corners], sides: [widths.top, widths.right, widths.bottom, widths.left].map(offSide)});
    }
  }
  return out;
}

const offSide = (width: number): OutlineSide => ({state: width > 0 ? 'off' : 'edge', units: unitsOf(width || 8), penColor: BORDER_PEN_COLOR, by: 'own'});

/** The places an empty place is looked for at. */
function spotPlaces({size, margin}: {size: Size; margin: Margins}): Point[] {
  const out: Point[] = [];
  for (let y = margin.top + SPOT_STEP_PX / 2; y < size.height - margin.bottom; y += SPOT_STEP_PX) {
    for (let x = margin.left + SPOT_STEP_PX / 2; x < size.width - margin.right; x += SPOT_STEP_PX) {
      out.push({x, y});
    }
  }
  return out;
}

/** The empty places of the page: the shapes its mark remembers, and the ones its other panels leave room for. */
function spotsOn(p: PageToRead, ctx: PlanContext, panels: Outline[], lines: Middle[], kept: () => KeptPanel[]): Outline[] {
  const out = shapeSpots(p.shapes ?? [], panels);
  const taken = (q: Point) => [...panels, ...out].some(o => inPanel(o, q));
  if (!panels.length) {
    return out;
  }
  const {size, margin, walls} = p;
  for (const q of spotPlaces(p)) {
    const rect = taken(q) ? null : spotRect(walls, ctx, size, margin, p.gaps ?? DEFAULT_GAPS, q, kept);
    if (rect && rect !== 'slanted' && q.x > rect.left && q.x < rect.right && q.y > rect.top && q.y < rect.bottom) {
      const has = spotSidesShown(walls, rect);
      const corners = cornersOf(rect);
      const o: Outline = {id: '', open: true, corners, sides: [has.top, has.right, has.bottom, has.left].map((there, i) => (there ? sideFrom([corners[i], corners[(i + 1) % 4]], 8, lines) : offSide(8)))};
      if (!out.some(s => inPanel(s, {x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2}))) {
        out.push(o);
      }
    }
  }
  return out;
}

/** The parts of this plugin's lines that are a side of no panel. */
function looseOn(panels: Outline[], lines: Middle[]): LooseLine[] {
  const STEP = 8;
  const sides = panels.flatMap(o => o.sides.map((_s, j) => sideOf(o, j)));
  const reach = ALONG_PX + 2;
  return lines.filter(l => l.by === 'own').flatMap(l => {
    // Only a side whose box comes near the line can lie under one of its places.
    const [x0, x1] = [Math.min(l.line[0].x, l.line[1].x) - reach, Math.max(l.line[0].x, l.line[1].x) + reach];
    const [y0, y1] = [Math.min(l.line[0].y, l.line[1].y) - reach, Math.max(l.line[0].y, l.line[1].y) + reach];
    const near = sides.filter(s => Math.min(s[0].x, s[1].x) <= x1 && Math.max(s[0].x, s[1].x) >= x0 && Math.min(s[0].y, s[1].y) <= y1 && Math.max(s[0].y, s[1].y) >= y0);
    const count = Math.max(1, Math.round(lengthOf(l.line) / STEP));
    const out: LooseLine[] = [];
    let from: number | null = null;
    for (let i = 0; i <= count + 1; i++) {
      const place = i <= count ? at(l.line, i / count) : null;
      const free = place !== null && !near.some(s => distanceTo(s, place) <= reach);
      if (free) {
        from ??= i;
      } else if (from !== null) {
        if ((i - 1 - from) * STEP >= MIN_PANEL_PX) {
          out.push({a: at(l.line, from / count), b: at(l.line, (i - 1) / count), units: l.units, penColor: l.penColor, by: l.by});
        }
        from = null;
      }
    }
    return out;
  });
}

const big = (b: Rect) => b.right - b.left >= MIN_PANEL_PX && b.bottom - b.top >= MIN_PANEL_PX;

/** The page as panels, with ids p0, p1 and on in reading order, and the area inside the margins on a page that has none. */
export function readOutlines(p: PageToRead): OutlinePage {
  const ink = p.ink ?? null;
  const ctx: PlanContext = {walls: p.walls, changes: [], page: p.lines, ink};
  const lines = middlesOn(p.lines);
  const pictureLines = [...(p.lines?.lines ?? []), ...(p.lines?.slanted ?? [])].filter(l => !l.white).map(l => ({a: l.a, b: l.b, widthPx: l.widthPx, penColor: l.penColor ?? BORDER_PEN_COLOR}));
  const measuredPanels = isNewPage(p.walls) ? [] : keptPanels(measureOutlines(p.walls, ctx));
  const found = measuredPanels.filter(k => big(k.bounds));
  const panels = found.map((k): Outline => {
    const middles = fourMiddles(k, pictureLines, ink) ?? manyMiddles(k, pictureLines, ink, p.size);
    const o = middles ? measured('', middles, lines, p.size) : otherSides('', k, lines);
    const none: OutlineSide = {state: 'drawn', units: 768, penColor: BORDER_PEN_COLOR, by: 'template'};
    return o ?? {id: '', corners: cornersOf(k.bounds), sides: [none, none, none, none], ink: k.found.rects};
  });
  // The empty places are looked for around the panels just measured, so no panel is measured twice.
  const all = [...panels, ...spotsOn(p, ctx, panels, lines, () => measuredPanels)];
  return pageOf(p, all, looseOn(all, lines));
}

/** The panels in reading order, with ids p0, p1 and on, and the area inside the margins on a page that has none. */
function pageOf({size, margin}: {size: Size; margin: Margins}, all: Outline[], loose: LooseLine[]): OutlinePage {
  const top = (o: Outline) => Math.min(...o.corners.map(c => c.y));
  const left = (o: Outline) => Math.min(...o.corners.map(c => c.x));
  all.sort((a, b) => (Math.abs(top(a) - top(b)) > 8 ? top(a) - top(b) : left(a) - left(b)));
  const page = {size, margin};
  return {...page, panels: all.length ? all.map((o, i) => ({...o, id: 'p' + i})) : [areaIn(page)], loose};
}

/** The page cut into the rectangles a panel covers, for one with only level and upright sides; its box for any other. */
function coveredBy(o: Outline): Rect[] {
  const level = o.corners.every((c, i) => {
    const d = o.corners[(i + 1) % o.corners.length];
    return Math.abs(c.x - d.x) <= 1 || Math.abs(c.y - d.y) <= 1;
  });
  if (o.corners.length === 4 || !level) {
    return [boundsOf(o.corners)];
  }
  const [xs, ys] = [o.corners.map(c => c.x), o.corners.map(c => c.y)].map(v => [...new Set(v)].sort((a, b) => a - b));
  return xs.slice(1).flatMap((right, i) =>
    ys.slice(1).flatMap((bottom, j) => (inside(o.corners, {x: (xs[i] + right) / 2, y: (ys[j] + bottom) / 2}) ? [{left: xs[i], top: ys[j], right, bottom}] : [])),
  );
}

/** How far a panel measured on cells may lie inside its true border, which gives an empty place that much more room. */
const CELL_SLACK_PX = 4;

/** A side that leans at least this far off level or upright, in page pixels, is one the spot rule keeps away from. */
const CLEARLY_SLANTED_PX = 16;

const SIDE_NAMES = ['top', 'right', 'bottom', 'left'] as const;

/**
 * Whether a reading could find an empty place of its own between these panels: the rule of `spotRect` (`spots.ts`) on the
 * panels' boxes alone, which hold all the ink of such a picture. As there, a rectangle beside a slanted side is no empty
 * place. It is asked with the panels grown by the gaps as they are and a little less, as a reading measures to a pixel or
 * two.
 */
function hasRoom(p: {size: Size; margin: Margins; gaps?: Gaps}, panels: Outline[], all: Outline[]): boolean {
  const gaps = p.gaps ?? DEFAULT_GAPS;
  const area = {left: p.margin.left, top: p.margin.top, right: p.size.width - p.margin.right, bottom: p.size.height - p.margin.bottom};
  const covered = panels.flatMap(o => {
    const slanted = o.corners.length === 4 ? SIDE_NAMES.filter((_s, i) => leans(o.corners[i], o.corners[(i + 1) % 4])) : [];
    return coveredBy(o).map(box => ({box, slanted}));
  });
  const free = spotPlaces(p).filter(q => !all.some(o => inPanel(o, q)));
  return [0, CELL_SLACK_PX].some(slack => {
    const [x, y] = [gaps.sideBySide - slack, gaps.stacked - slack];
    const boxes = covered.map(({box: r, slanted}) => ({box: {left: r.left - x, top: r.top - y, right: r.right + x, bottom: r.bottom + y}, slanted}));
    const alone = boxes.map(b => b.box);
    return free.some(q => {
      // No rectangle holds a point that lies inside a box.
      if (alone.some(b => q.x > b.left + 1 && q.x < b.right - 1 && q.y > b.top + 1 && q.y < b.bottom - 1)) {
        return false;
      }
      const r = largestFree(alone, area, q);
      if (!r) {
        return false;
      }
      const near = (a: number, b: number) => Math.abs(a - b) <= 1;
      return !boxes.some(({box, slanted}) => {
        const across = box.left < r.right && box.right > r.left;
        const along = box.top < r.bottom && box.bottom > r.top;
        return slanted.some(side =>
          side === 'left' ? along && near(box.left, r.right) : side === 'right' ? along && near(box.right, r.left) : side === 'top' ? across && near(box.top, r.bottom) : across && near(box.bottom, r.top),
        );
      });
    });
  });
}

const leans = (a: Point, b: Point) => Math.min(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= CLEARLY_SLANTED_PX;

/** What the panels of a picture are made into a page with: as `PageToRead`, with nothing to read. */
export type SavedPage = {size: Size; margin: Margins; shapes?: KeptShape[]; gaps?: Gaps};

/**
 * The page from the panels saved in its background picture (`savedPanels.ts`), as `readOutlines` reads that picture, with
 * nothing measured. Null with the reason when only a reading can tell the page.
 */
export function outlinesFromSaved(saved: SavedSide[][], p: SavedPage): {page: OutlinePage} | {why: string} {
  const panels: Outline[] = [];
  for (const sides of saved) {
    const middles = sides.map((s, i): SideMiddle => ({a: s.corner, b: sides[(i + 1) % sides.length].corner, width: s.width, colour: s.colour, there: true}));
    const o = measured('', middles, [], p.size);
    if (!o) {
      return {why: 'the panels in the picture are damaged'};
    }
    panels.push(o);
  }
  const all = [...panels, ...shapeSpots(p.shapes ?? [], panels)];
  return hasRoom(p, panels, all) ? {why: 'there is room for an empty place, which only a reading finds'} : {page: pageOf(p, all, [])};
}
