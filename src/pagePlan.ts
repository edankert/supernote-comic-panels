/**
 * What the working page reads off the plan on outlines (TASK-0199): the panels as Draw gets them with the user's lines
 * that are borders on open page, the places white must leave free, the shade of a selected panel, the lines the picture
 * shows, the held border as the grips draw it and the words of what is planned. No device calls.
 * @format
 */
import type {DrawLine, DrawPanels} from './draw-panels';
import type {InkPixels} from './inkPixels';
import {whiteKeeper} from './drawWhite';
import type {ReadElement} from './panels';
import {WHITE_EDGE_PX, type HeldLine, type PlannedLine} from './edits';
import type {Point, Rect} from './geometry';
import {oldBordersInside, linesShown, toDrawPanels, type OldBorder} from './outlineDraw';
import {startsAgain} from './outlineAsk';
import type {HeldBorder} from './outlineHeld';
import {newUnits} from './outlineCut';
import {emptyPlan, planNow, type OutlineAttempt, type OutlinePlan} from './outlinePlan';
import {boundsOf, distanceTo, rectOf, sideOf, widthOf, type Outline, type Through} from './outlineShape';
import {rowRuns} from './panel-picture';
import {PEN_UNITS_PER_PX} from './pixels';
import {BACKGROUND_LAYER_ID, BORDER_PEN_COLOR, PEN_WIDTH_MIN, ownWidthLine, templateFallbackLine, userBorderStrokes, type BorderLine} from './plan';
import type {GapPanel} from './whiteGaps';

/** Two lines are one when their ends lie this near, in page pixels. */
const SAME_END_PX = 1.5;
const along = (side: Through, line: Through) => distanceTo(line, side[0]) <= SAME_END_PX && distanceTo(line, side[1]) <= SAME_END_PX;

/** The user's straight lines that are borders and were a side of no panel as the page was read: the plan cannot move them. */
function openBorders(plan: OutlinePlan, borders: BorderLine[]): DrawLine[] {
  const sides = startsAgain(plan) ? [] : plan.page.panels.filter(o => !o.area).flatMap(o => o.sides.map((_s, i) => sideOf(o, i)));
  return borders.flatMap(l => {
    const width = Math.max(1, Math.round(l.width / PEN_UNITS_PER_PX));
    const line: DrawLine = {a: l.a, b: l.b, width, colour: l.color};
    const on = (p: Point) => sides.some(s => distanceTo(s, p) <= width / 2 + SAME_END_PX);
    return on(l.a) && on(l.b) && on({x: (l.a.x + l.b.x) / 2, y: (l.a.y + l.b.y) / 2}) ? [] : [line];
  });
}

/** What Draw gets for the plan: its panels, and the user's border lines on open page, which leave the page with "Template". */
export function panelsToDraw(plan: OutlinePlan, userBorders: BorderLine[] = []): DrawPanels {
  const draw = toDrawPanels(plan);
  return {...draw, lines: [...draw.lines, ...openBorders(plan, userBorders)]};
}

/** True when every panel has sides Draw can lay a line over (TASK-0131). */
export const everySideKnown = (draw: DrawPanels): boolean => draw.panels.every(p => p.kind === 'sides');

/** How far round the cells of a panel known by its ink only the white stays off. */
const INK_BORDER_PX = 12;

const rectCorners = (r: Rect): Point[] => [
  {x: r.left, y: r.top},
  {x: r.right, y: r.top},
  {x: r.right, y: r.bottom},
  {x: r.left, y: r.bottom},
];

/** Every place white keeps off (TASK-0121): the panels, the kept shapes without a border and the empty places found at the opening. */
export function whitePanelsOf({panels, kept, open}: DrawPanels): GapPanel[] {
  const out: GapPanel[] = panels.flatMap(p => {
    if (p.kind === 'sides') {
      return [{corners: p.corners, widths: p.sides.map(s => (s.there ? s.width : 0))}];
    }
    const g = INK_BORDER_PX / 2;
    return p.inside.map(r => ({corners: rectCorners({left: r.left - g, top: r.top - g, right: r.right + g, bottom: r.bottom + g}), widths: [2 * g, 2 * g, 2 * g, 2 * g]}));
  });
  out.push(...kept.map(k => ({corners: k.corners, widths: [k.widths.top, k.widths.right, k.widths.bottom, k.widths.left]})));
  // With no panel on the page there is nothing to lay white round.
  if (out.length === 0) {
    return out;
  }
  return [...out, ...(open ?? []).map(corners => ({corners, widths: corners.map(() => 0)}))];
}

/** How high the strips of a slanted or odd shade are, in page pixels. */
const STRIP_PX = 8;

/** The inside of a selected panel as rectangles the picture shades. */
export function shadeRects(o: Outline): Rect[] {
  if (o.ink) {
    return o.ink;
  }
  const inset = (i: number) => (o.sides[i].state === 'drawn' ? widthOf(o.sides[i]) / 2 : 0);
  const rect = o.corners.length === 4 ? rectOf(o) : null;
  if (rect) {
    return o.area ? [rect] : [{left: rect.left + inset(3), top: rect.top + inset(0), right: rect.right - inset(1), bottom: rect.bottom - inset(2)}];
  }
  const b = boundsOf(o.corners);
  const by = o.sides.reduce((most, _s, i) => Math.max(most, inset(i)), 0);
  const out: Rect[] = [];
  for (let top = b.top + by; top < b.bottom - by; top += STRIP_PX) {
    const bottom = Math.min(top + STRIP_PX, b.bottom - by);
    for (const [from, to] of rowRuns(o.corners, Math.floor((top + bottom) / 2))) {
      if (to - from > 2 * by) {
        out.push({left: from + by, top, right: to - by, bottom});
      }
    }
  }
  return out;
}

// A side with no line of the user's under it came from the template only where the template has ink there.
const inked = ({a, b, width}: OldBorder, ink: InkPixels) =>
  [0.25, 0.5, 0.75].some(f => {
    const p = {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f};
    const level = Math.abs(a.x - b.x) > Math.abs(a.y - b.y);
    for (let d = -Math.ceil(width / 2); d <= width / 2; d++) {
      if (ink.ink(Math.round(p.x + (level ? 0 : d)), Math.round(p.y + (level ? d : 0)))) {
        return true;
      }
    }
    return false;
  });

/** The borders of the template that lie under this plugin's lines: the picture shows them again once those lines are gone. */
export function templateUnderOwn(inside: OldBorder[], ink: InkPixels | null): OldBorder[] {
  return ink ? inside.filter(o => o.by === 'own' && inked(o, ink)) : [];
}

/** The template and the layers of the user's whose old borders lie inside a panel, as the band names them (TASK-0131). */
export function oldBorderNames(inside: OldBorder[], elements: ReadElement[], layers: {layerId: number; name: string; isVisible?: boolean}[], ink: InkPixels | null): {template: boolean; layers: string[]} {
  const hidden = new Set(layers.filter(l => l.isVisible === false).map(l => l.layerId));
  const theirs = inside.filter(o => o.by === 'user');
  const strokes = theirs.length ? userBorderStrokes(elements, new Set(layers.map(l => l.layerId))).filter(s => !hidden.has(s.layerId)) : [];
  const ids = new Set(strokes.filter(s => theirs.some(o => along([o.a, o.b], [s.a, s.b]))).map(s => s.layerId));
  return {
    template: !!ink && !hidden.has(BACKGROUND_LAYER_ID) && inside.some(o => o.by !== 'user' && inked(o, ink)),
    layers: layers.filter(l => ids.has(l.layerId)).map(l => l.name),
  };
}

export type PictureLines = {
  /** White over what left, then the borders, in the order they are drawn. */
  lines: PlannedLine[];
  /** Old borders of the template or of the user's own that stay in sight inside a panel with "Layer" (TASK-0131). */
  old: {a: Point; b: Point; widthPx: number; penColor: number}[];
};

const planned = (a: Point, b: Point, widthPx: number, penColor: number, white: boolean): PlannedLine => ({a, b, widthPx, penColor, white, units: Math.max(PEN_WIDTH_MIN, Math.round(widthPx * PEN_UNITS_PER_PX))});

/**
 * The sides of the page as it was read that the plan no longer has: white covers them on a picture that still shows them.
 * With "Layer" a border of the template or of the user's own inside a panel stays in sight (TASK-0131).
 */
export function goneSides(plan: OutlinePlan, onLayer = false): PlannedLine[] {
  const now = linesShown(plan).filter(l => !l.off);
  const again = startsAgain(plan);
  const keeps = onLayer ? whiteKeeper(whitePanelsOf(toDrawPanels(plan)), now.map(l => ({a: l.a, b: l.b, widthPx: l.width}))) : null;
  return plan.page.panels
    .filter(o => !o.area && !o.ink)
    .flatMap(o =>
      o.sides.flatMap((s, i) => {
        const side = sideOf(o, i);
        const stays = s.state !== 'drawn' || (again && s.by !== 'own') || now.some(l => l.width === widthOf(s) && l.colour === s.penColor && along(side, [l.a, l.b]));
        const white = planned(side[0], side[1], widthOf(s) + 2 * WHITE_EDGE_PX, BORDER_PEN_COLOR, true);
        return stays || (keeps && s.by !== 'own' && !keeps(white)) ? [] : [white];
      }),
    );
}

/**
 * The borders the picture shows. `drawn` says the picture is the one of the drawing only, so every border is drawn on it.
 * Else it is the page as the Supernote shows it, and only what differs is painted: white over what left, then what is new.
 */
export function pictureLines(plan: OutlinePlan, userBorders: BorderLine[], drawn: boolean, onLayer: boolean, under: OldBorder[] = []): PictureLines {
  const shown = [...linesShown(plan).filter(l => !l.off), ...openBorders(plan, userBorders)];
  const was = drawn ? [] : linesShown(emptyPlan(plan.page)).filter(l => !l.off);
  const news = shown.filter(l => !was.some(w => w.width === l.width && w.colour === l.colour && along([l.a, l.b], [w.a, w.b]) && along([w.a, w.b], [l.a, l.b])));
  return {
    lines: [...(drawn ? [] : goneSides(plan, onLayer)), ...news.map(l => planned(l.a, l.b, l.width, l.colour, false))],
    old: onLayer ? [...oldBordersInside(plan), ...under].map(o => ({a: o.a, b: o.b, widthPx: o.width, penColor: BORDER_PEN_COLOR})) : [],
  };
}

/** A held line as the picture and the column draw it. */
export type ShownHeld = HeldLine & {gap: number; atEdge?: true; pieces?: (HeldLine & {gap: number})[]};

/** The held border as the grips draw it: its pieces each with the borders its ends slide on. */
export function heldShown(held: HeldBorder): ShownHeld {
  const {direction, ends, borders, gap, pieces, atEdge} = held;
  const slide = (end: Point, [p, q]: [Point, Point]): [Point, Point] => [end, {x: end.x + q.x - p.x, y: end.y + q.y - p.y}];
  return {
    direction,
    ends,
    borders,
    gap,
    ...(atEdge ? {atEdge: true as const} : {}),
    ...(pieces.length > 1 ? {pieces: pieces.filter(p => !p.empty).map(p => ({direction: p.d, ends: p.line, gap: p.gap, borders: [slide(p.line[0], borders[0]), slide(p.line[1], borders[1])] as HeldLine['borders']}))} : {}),
  };
}

/** What is planned, counted for the band's words ("Planned: 2 splits and 1 merge."). */
export function stepCounts({steps}: OutlinePlan) {
  const out = {splits: 0, merges: 0, removals: 0, styles: 0, moves: 0, edges: 0, clears: 0, items: 0};
  for (const {request: r} of steps) {
    if (r.kind === 'line' || r.kind === 'grid' || r.kind === 'layout') {
      out.splits++;
    } else if (r.kind === 'merge') {
      out.merges++;
    } else if (r.kind === 'remove' || r.kind === 'start') {
      out.removals++;
    } else if (r.kind === 'style') {
      out.styles++;
    } else if (r.kind === 'border') {
      r.pieces.some(p => p.edge) ? out.edges++ : out.moves++;
    } else {
      out.clears += r.panels.length;
      out.items += r.counts.reduce((a, b) => a + b, 0);
    }
  }
  return out;
}

/** True when the plan has no panel: only the area inside the margins. */
export const hasNoPanel = (plan: OutlinePlan): boolean => {
  const {panels} = planNow(plan);
  return panels.length === 1 && !!panels[0].area;
};

/**
 * What the band says when "Same as template" found no border of the template in any panel the press cut, else ''. This
 * plugin's own borders of the width the new lines get give it to them, so no template border was looked for in vain.
 */
export function fallbackLine(before: OutlinePlan, done: OutlineAttempt): string {
  const step = done.plan.steps.length > before.steps.length ? done.plan.steps[done.plan.steps.length - 1] : null;
  if (!step || !('options' in step.request) || !step.request.options.matchTemplate) {
    return '';
  }
  const {options, panels} = step.request;
  const cut = planNow(before).panels.filter(o => panels.includes(o.id));
  if (!cut.length || cut.some(o => o.sides.some(s => s.state === 'drawn' && s.by === 'template'))) {
    return '';
  }
  const px = Math.round(newUnits(cut[0], options).upright / PEN_UNITS_PER_PX);
  const own = planNow(before).panels.some(o => o.sides.some(s => s.state === 'drawn' && s.by === 'own' && Math.round(widthOf(s)) === px));
  return (own ? ownWidthLine : templateFallbackLine)(px);
}
