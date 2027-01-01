/**
 * The panels of today's plan as Draw gets them (`draw-panels.ts`): the only file between the planner and Draw (TASK-0197).
 * A planner that holds the panels itself replaces it, and every reading of the old background's ink for measuring is here.
 * No device calls.
 * @format
 */
import {plannedLines, removedPageLines, type KeptShape, type OwnLine} from '../src/edits';
import type {Point, Size} from '../src/geometry';
import type {InkPixels} from '../src/inkPixels';
import {fourMiddles, fromLine, manyMiddles, middleOf, outline, whole, type PageLine} from '../src/measureSides';
export {outlineOfRects, type PageLine} from '../src/measureSides';
import {PEN_UNITS_PER_PX} from '../src/pixels';
import type {ReadElement} from '../src/panels';
import {ownPageLines, ownSlantedPageLines, ownWhiteMarks, type BorderLine} from '../src/plan';
import {panelsAfter, planChanges, shapesToMark, type Plan} from '../src/requests';
import {drawnWidth} from '../src/whiteGaps';
import type {DrawLine, DrawPanel, DrawPanels} from '../src/draw-panels';
import {lineQuad, ringOf} from '../src/panel-picture';
import type {KeptPanel} from '../src/shapes';

/** A panel without straight sides keeps the old ink this far round it at least. */
const RING_PX = 24;
/** The share of a line that may lie outside the panels' borders before the line is kept as a line of its own. */
const OUTSIDE_SHARE = 0.1;

/** True when the point is inside the polygon or within `room` of its edge. */
function touches(p: Point, poly: Point[], room: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[i], poly[j]];
    const n = fromLine(p, a, b);
    if (Math.abs(n.across) <= room && n.along >= -room && n.along <= n.length + room) {
      return true;
    }
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/** True when the line lies on the panels' borders, so it is no line of its own. */
function painted(l: DrawLine, fills: {poly: Point[]}[]): boolean {
  const count = Math.max(2, Math.ceil(Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y) / 8));
  let outside = 0;
  for (let i = 0; i <= count; i++) {
    const p = {x: l.a.x + ((l.b.x - l.a.x) * i) / count, y: l.a.y + ((l.b.y - l.a.y) * i) / count};
    if (!fills.some(f => touches(p, f.poly, 2))) {
      outside++;
    }
  }
  return outside <= (count + 1) * OUTSIDE_SHARE;
}

export type TodaysPanels = {
  size: Size;
  /** Every closed panel after the plan (`panelsAfter`). */
  panels: KeptPanel[];
  /** The straight lines that are part of the panels: the planned black ones, this plugin's that stay and the user's borders. */
  lines: PageLine[];
  /** The white marks, planned and on the page: the old background's ink under them is gone. */
  whites: PageLine[];
  /** The old background's ink, null when the new one starts from white. */
  ink: InkPixels | null;
  /** The panels whose borders are taken off (`shapesToMark`). */
  kept: KeptShape[];
};

export function panelsFromPlan({size, panels, lines, whites, ink, kept}: TodaysPanels): DrawPanels {
  const out: DrawPanel[] = [];
  const fills: {poly: Point[]}[] = [];
  const without = whites.map(w => lineQuad(middleOf(w)));
  for (const k of panels) {
    const b = k.bounds;
    // The space outside all panels reaches every edge of the page, and is no panel.
    if (b.left <= 0 && b.top <= 0 && b.right >= size.width && b.bottom >= size.height) {
      continue;
    }
    const middles = fourMiddles(k, lines, ink) ?? manyMiddles(k, lines, ink, size);
    const outlined = middles && outline(middles);
    if (outlined) {
      out.push(outlined);
      fills.push(...ringOf(outlined));
    } else {
      const ring = Math.max(RING_PX, ...(k.sides.kind === 'other' ? k.sides.lines.map(l => whole(l.widthPx) + 4) : []));
      out.push({kind: 'ink', inside: k.found.rects, ring, lines: [], without});
    }
  }
  const further = lines.map(l => ({...middleOf(l), colour: l.penColor})).filter(l => !painted(l, fills));
  return {width: size.width, height: size.height, panels: out, lines: further, kept: kept.map(({corners, widths}) => ({corners, widths}))};
}

/** What the working page holds, for the panels of its plan. */
export type PagePlan = {
  plan: Plan;
  /** The page's elements as read at the opening, and the ticked layers whose lines are part of the panels. */
  elements: ReadElement[];
  ticked: ReadonlySet<number>;
  /** The user's own straight lines that are panel borders (`userBorderLines`). */
  userBorders: BorderLine[];
  /** False when the new background starts from white, after Start again. */
  oldBackground: boolean;
};

/** The panels of the working page's plan as Draw gets them. */
export function panelsOfPlan({plan, elements, ticked, userBorders, oldBackground}: PagePlan): DrawPanels {
  const changes = planChanges(plan);
  const planned = plannedLines(changes);
  const gone = removedPageLines(changes);
  const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
  const stays = (l: OwnLine) => l.kind === 'page' && !gone.some(g => g.kind === 'page' && g.tag === l.tag && same(g.a, l.a) && same(g.b, l.b));
  const known = (l: OwnLine): PageLine => ({a: l.a, b: l.b, widthPx: l.widthPx, penColor: l.penColor ?? 0});
  const lines: PageLine[] = [
    ...userBorders.map(l => ({a: l.a, b: l.b, widthPx: l.width / PEN_UNITS_PER_PX, penColor: l.color})),
    ...[...ownPageLines(elements, ticked), ...ownSlantedPageLines(elements, ticked)].filter(stays).map(known),
    ...planned.filter(l => !l.white).map(l => ({a: l.a, b: l.b, widthPx: l.units / PEN_UNITS_PER_PX, penColor: l.penColor})),
  ];
  const whites: PageLine[] = [
    ...ownWhiteMarks(elements, ticked).filter(stays).map(known),
    ...planned.filter(l => l.white).map(l => ({a: l.a, b: l.b, widthPx: drawnWidth(l.units / PEN_UNITS_PER_PX), penColor: l.penColor})),
  ];
  return panelsFromPlan({size: plan.page.size, panels: panelsAfter(plan), lines, whites, ink: oldBackground ? plan.page.ink ?? null : null, kept: shapesToMark(plan)});
}
