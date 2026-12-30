/**
 * The page the speed measurement and the tests of the kept answers work on: panels of this plugin in rows of two, the
 * user's pen strokes inside them, and a plan of up to 15 requests on it. Nothing here calls the device.
 */
import type {Point, Rect} from '../src/geometry';
import {sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag, type Layer} from '../src/plan';
import {addRequest, emptyPlan, type Plan, type PlanPage, type RequestDraft} from '../src/requests';

export const SIZE = {width: 1920, height: 2560};
export const MARGIN = sameMargins(120);
export const OPTIONS = {gaps: sameGaps(48), units: 576, penColor: 0};
export const LAYERS: Layer[] = [
  {layerId: 2, name: 'Panels'},
  {layerId: 0, name: 'Main Layer'},
  {layerId: -1, name: 'Background Layer'},
];
/** The layers ticked under Panel layers: the plugin's own layer and the layer the user draws on. */
export const TICKED = new Set([2, 0]);

const GAP = 48;
const AREA = {left: 120, top: 120, right: 1800, bottom: 2440};

/** The panels, two side by side in each row, reading order. */
export function panelRects(count: number): Rect[] {
  const rows = Math.ceil(count / 2);
  const w = (AREA.right - AREA.left - GAP) / 2;
  const h = Math.floor((AREA.bottom - AREA.top - GAP * (rows - 1)) / rows);
  return Array.from({length: count}, (_x, i) => {
    const left = AREA.left + (i % 2) * (w + GAP);
    const top = AREA.top + Math.floor(i / 2) * (h + GAP);
    return {left, top, right: left + w, bottom: top + h};
  });
}

export const middleOf = (r: Rect): Point => ({x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2});

/** One straight line of this plugin, 6 px wide, as the device gives it. */
function ownLine(ref: number, a: Point, b: Point): ReadElement {
  return {
    ref,
    el: {layerNum: 2, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 576}},
    points: [a, b],
    white: false,
    order: ref,
    straight: true,
    widthPx: 6,
  } as ReadElement;
}

/** A freehand dark stroke of the user, which is never a wall. `seed` picks its place inside a panel. */
function penStroke(ref: number, r: Rect, seed: number): ReadElement {
  let s = seed * 9301 + 49297;
  const next = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const start = {x: r.left + 20 + next() * (r.right - r.left - 140), y: r.top + 20 + next() * (r.bottom - r.top - 140)};
  const points = Array.from({length: 24}, (_x, k) => ({x: start.x + k * 4 + next() * 6, y: start.y + Math.sin(k / 3) * 30 + next() * 6}));
  return {ref, el: {type: 0, numInPage: ref, layerNum: 0, stroke: {penColor: 0}}, points, white: false, order: ref, straight: false} as ReadElement;
}

/** The page's elements: the four sides of each panel as lines of this plugin, then `strokes` pen strokes spread over the panels. */
export function pageElements(panels: number, strokes: number): ReadElement[] {
  const rects = panelRects(Math.max(panels, 1));
  const out: ReadElement[] = [];
  for (const r of panels > 0 ? rects : []) {
    const corners = [
      {x: r.left, y: r.top},
      {x: r.right, y: r.top},
      {x: r.right, y: r.bottom},
      {x: r.left, y: r.bottom},
    ];
    corners.forEach((c, i) => out.push(ownLine(out.length, c, corners[(i + 1) % 4])));
  }
  for (let k = 0; k < strokes; k++) {
    out.push(penStroke(out.length, rects[k % rects.length], k + 1));
  }
  return out;
}

/** The page as the main page hands it to the plan, with these elements. */
export function planPageOf(elements: ReadElement[]): PlanPage {
  const lines = pageLinesFor(null, SIZE, elements, TICKED, LAYERS);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN};
}

/**
 * The presses of a plan of `count` requests on a page of 10 panels: first an upright line through the middle of each panel,
 * then a level line through the left piece of each panel from the first on.
 */
export function drafts(count: number): RequestDraft[] {
  const rects = panelRects(10);
  const out: RequestDraft[] = [];
  for (let i = 0; i < count; i++) {
    if (i < 10) {
      const r = rects[i];
      const x = Math.round((r.left + r.right) / 2);
      out.push({kind: 'line', line: {a: {x, y: 0}, b: {x, y: SIZE.height}, direction: 'sideBySide'}, options: OPTIONS, panels: [middleOf(r)]});
    } else {
      const r = rects[i - 10];
      const y = Math.round((r.top + r.bottom) / 2);
      const inLeft = {x: Math.round(r.left + (r.right - r.left) / 4), y};
      out.push({kind: 'line', line: {a: {x: 0, y}, b: {x: SIZE.width, y}, direction: 'stacked'}, options: OPTIONS, panels: [inLeft]});
    }
  }
  return out;
}

/** The plan after these presses; throws when one is refused. */
export function planOf(page: PlanPage, list: RequestDraft[]): Plan {
  return list.reduce((plan, d) => {
    const done = addRequest(plan, d);
    if (!done.plan) {
      throw new Error('refused: ' + done.message);
    }
    return done.plan;
  }, emptyPlan(page));
}
