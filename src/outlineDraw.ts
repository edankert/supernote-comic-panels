/**
 * What the plan on outlines hands on (TASK-0199): the panels for Draw, the lines for the picture, and the old borders that
 * would stay in sight inside a panel. No device calls.
 * @format
 */
import type {DrawPanel, DrawPanels, KeptPanelShape} from './draw-panels';
import type {Point} from './geometry';
import {planNow, type OutlinePlan} from './outlinePlan';
import {boundsOf, distanceTo, inside, isSpot, lengthOf, sideOf, widthOf, type DrawnBy, type LooseLine, type Outline, type OutlineSide, type Through} from './outlineShape';
import {PEN_UNITS_PER_PX} from './pixels';

const pxOf = (units: number) => Math.max(1, Math.round(units / PEN_UNITS_PER_PX));

/** How far the old ink round a panel known by its ink only reaches, in page pixels. */
const INK_RING_PX = 12;

/** True when a side lies on a side that a panel with all its borders draws. */
const drawnBeside = (panels: Outline[], [a, b]: Through): boolean =>
  panels.some(o => !isSpot(o) && o.sides.some((s, i) => s.state === 'drawn' && distanceTo(sideOf(o, i), a) < 1.5 && distanceTo(sideOf(o, i), b) < 1.5));

/**
 * The panels as Draw gets them. A place that lacks a border is no panel there: its shape is kept on the note with the width of
 * every border it had, and a border it still has goes along as a line, unless the panel beside it draws that one.
 */
export function toDrawPanels(plan: OutlinePlan): DrawPanels {
  const {panels, loose} = planNow(plan);
  const {width, height} = plan.page.size;
  const real = panels.filter(o => !o.area);
  const places = real.filter(isSpot);
  const kept = places.filter(o => !o.open && !o.ink && o.corners.length === 4);
  const left = places.flatMap(o => o.sides.flatMap((s, i) => (s.state === 'drawn' && !drawnBeside(real, sideOf(o, i)) ? [{line: sideOf(o, i), s}] : [])));
  const widthKept = (s: OutlineSide) => (s.state === 'edge' ? 0 : pxOf(s.units));
  // The white of "Layer" leaves these places free: found open at the opening, or emptied with more than the four corners the
  // note's mark holds, such as an L.
  const open = places.filter(o => o.open || (!o.ink && o.corners.length !== 4)).map(o => o.corners);
  return {
    width,
    height,
    ...(open.length ? {open} : {}),
    panels: real
      .filter(o => !isSpot(o))
      .map((o): DrawPanel =>
        o.ink
          ? {kind: 'ink', inside: o.ink, ring: INK_RING_PX, lines: [], without: []}
          : {kind: 'sides', corners: o.corners, sides: o.sides.map(s => ({width: widthOf(s), colour: s.penColor, there: s.state === 'drawn'}))},
      ),
    lines: [
      ...loose.filter(l => l.by === 'own').map(l => ({a: l.a, b: l.b, width: pxOf(l.units), colour: l.penColor})),
      ...left.map(({line: [a, b], s}) => ({a, b, width: pxOf(s.units), colour: s.penColor})),
    ],
    kept: kept.map((o): KeptPanelShape => ({
      corners: o.corners as KeptPanelShape['corners'],
      widths: {top: widthKept(o.sides[0]), right: widthKept(o.sides[1]), bottom: widthKept(o.sides[2]), left: widthKept(o.sides[3])},
    })),
  };
}

/** A border for the picture by its middle line; `off` is the dashed outline of a place without its borders. */
export type ShownLine = {a: Point; b: Point; width: number; colour: number; off?: true};

/** The borders the picture shows, each side once, and the lines that belong to no panel. */
export function linesShown(plan: OutlinePlan): ShownLine[] {
  const {panels, loose} = planNow(plan);
  return [
    ...panels.filter(o => !o.area && !o.open && !o.ink).flatMap(o =>
      o.sides.flatMap((s, i): ShownLine[] => {
        const [a, b] = sideOf(o, i);
        return s.state === 'edge' ? [] : [{a, b, width: pxOf(s.units), colour: s.penColor, ...(s.state === 'off' ? {off: true as const} : {})}];
      }),
    ),
    ...loose.map((l: LooseLine) => ({a: l.a, b: l.b, width: pxOf(l.units), colour: l.penColor})),
  ];
}

/** An old border must show for at least this much inside a panel to be named, in page pixels. */
const SHOWS_PX = 12;
const STEP_PX = 4;

/** A stretch of an old border that would lie inside a panel after a Draw with "Layer", and who drew it. */
export type OldBorder = {a: Point; b: Point; width: number; by: DrawnBy};

/**
 * The borders of the template and of the user's own lines, as they were read at the opening, that now lie inside a panel. A
 * place without its borders counts as one, since an old border round it stays in sight as well. With `underOwn` this plugin's
 * lines as read count too: the template may hold a border under one, and it shows when the line is gone.
 */
export function oldBordersInside(plan: OutlinePlan, underOwn = false): OldBorder[] {
  // The band and the picture both ask after every change, so the answer is kept for each plan.
  let all = oldFound.get(plan);
  if (!all) {
    all = findOldBorders(plan);
    oldFound.set(plan, all);
  }
  return underOwn ? all : all.filter(o => o.by !== 'own');
}

const oldFound = new WeakMap<OutlinePlan, OldBorder[]>();

function findOldBorders(plan: OutlinePlan): OldBorder[] {
  const {panels} = planNow(plan);
  const places = panels.filter(o => !o.area && !o.ink);
  const boxes = places.map(o => boundsOf(o.corners));
  const out: OldBorder[] = [];
  for (const was of plan.page.panels) {
    was.sides.forEach((s, i) => {
      if (s.state !== 'drawn' || (s.by === 'own' && s.request !== undefined) || was.ink) {
        return;
      }
      const line = sideOf(was, i);
      const width = widthOf(s);
      const count = Math.max(1, Math.round(lengthOf(line) / STEP_PX));
      const at = (k: number): Point => ({x: line[0].x + ((line[1].x - line[0].x) * k) / count, y: line[0].y + ((line[1].y - line[0].y) * k) / count});
      let from: number | null = null;
      // Only panels whose box comes near this side can show it: every other one is left out before its sides are read.
      const reach = boundsOf(line);
      const near = places.filter((_o, n) => boxes[n].left <= reach.right + width && boxes[n].right >= reach.left - width && boxes[n].top <= reach.bottom + width && boxes[n].bottom >= reach.top - width);
      for (let k = 0; k <= count + 1; k++) {
        const shows = k <= count && near.some(o => showsIn(o, at(k), width));
        if (shows) {
          from ??= k;
        } else if (from !== null) {
          const piece: Through = [at(from), at(k - 1)];
          const twice = out.some(p => distanceTo([p.a, p.b], piece[0]) < 1 && distanceTo([p.a, p.b], piece[1]) < 1);
          if (lengthOf(piece) >= SHOWS_PX && !twice) {
            out.push({a: piece[0], b: piece[1], width, by: s.by});
          }
          from = null;
        }
      }
    });
  }
  return out;
}

/** True when an old border's middle at a point shows in a panel: past the inner edge of the new border, or on a side that is off. */
function showsIn(o: Outline, p: Point, width: number): boolean {
  if (o.sides.some((s, i) => s.state === 'off' && distanceTo(sideOf(o, i), p) < width / 2)) {
    return true;
  }
  return inside(o.corners, p) && o.sides.every((s, i) => distanceTo(sideOf(o, i), p) > widthOf(s) / 2 + (s.state === 'drawn' ? 1 : 0));
}
