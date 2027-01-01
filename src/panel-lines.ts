/**
 * The lines "Layer" lays (TASK-0198): one straight line of this plugin for every side of every panel as Draw gets them
 * (`draw-panels.ts`), and the lines of an earlier Draw they take the place of. No device calls.
 *
 * A side runs from corner to corner of the middle lines. A line of width W is written `penShift(W)` short of them, and its
 * round ends reach W/2 past its points. So an end lies on the middle of the border it meets when both are as wide, and is
 * moved by half the difference when they are not, along the line, so that it ends at that border's outer edge. Two panels
 * that share a border get one line.
 * @format
 */
import type {DrawPanels} from './draw-panels';
import {penShift} from './panel-picture';
import type {InkPixels} from './inkPixels';
import type {OwnLine, PlannedLine} from './edits';
import type {Point} from './geometry';
import {nearestPenColour} from './coverLines';
import {PEN_UNITS_PER_PX} from './pixels';
import {isGapPart, isOwnMark, isShapeMark, isWhiteMarkPart, PEN_WIDTH_MIN, readTag, WHITE_PEN} from './plan';

/** How far apart two ends may lie for a line on the page to be the line a side asks for, in px. */
const SAME_PX = 1;

/** A border to lay: its ends on the middle lines, how far each end is moved outwards, its width and colour. */
type Run = {a: Point; b: Point; width: number; colour: number; ta: number; tb: number};

const sub = (p: Point, q: Point) => ({x: p.x - q.x, y: p.y - q.y});
const unit = (p: Point) => {
  const n = Math.hypot(p.x, p.y) || 1;
  return {x: p.x / n, y: p.y / n};
};

/** Every side of every panel, and the lines that are the side of none, before two that are one are made one. */
function runs({panels, lines}: DrawPanels): Run[] {
  const out: Run[] = [];
  const free = (l: {a: Point; b: Point; width: number; colour: number}) => out.push({...l, ta: 0, tb: 0});
  for (const panel of panels) {
    if (panel.kind === 'ink') {
      panel.lines.forEach(free);
      continue;
    }
    const {corners, sides} = panel;
    const n = corners.length;
    sides.forEach((s, i) => {
      if (!s.there) {
        return;
      }
      const [a, b] = [corners[i], corners[(i + 1) % n]];
      const u = unit(sub(b, a));
      // Half the difference to the border met at a corner, measured along this side.
      const past = (j: number) => {
        const other = sides[j];
        const v = unit(sub(corners[(j + 1) % n], corners[j]));
        const sin = Math.abs(u.x * v.y - u.y * v.x);
        return other.there && sin > 0.2 ? (other.width - s.width) / (2 * sin) : 0;
      };
      out.push({a, b, width: s.width, colour: s.colour, ta: past((i + n - 1) % n), tb: past((i + 1) % n)});
    });
  }
  lines.forEach(free);
  return out;
}

/** The two runs as one, when they lie on one straight line, are alike and meet or overlap; else null. */
function joined(p: Run, q: Run): Run | null {
  if (p.width !== q.width || p.colour !== q.colour) {
    return null;
  }
  const u = unit(sub(p.b, p.a));
  const along = (v: Point) => (v.x - p.a.x) * u.x + (v.y - p.a.y) * u.y;
  const off = (v: Point) => Math.abs((v.x - p.a.x) * -u.y + (v.y - p.a.y) * u.x);
  if (off(q.a) > SAME_PX || off(q.b) > SAME_PX) {
    return null;
  }
  const ends = (r: Run) => [
    {at: along(r.a), p: r.a, t: r.ta},
    {at: along(r.b), p: r.b, t: r.tb},
  ].sort((x, y) => x.at - y.at);
  const [p0, p1] = ends(p);
  const [q0, q1] = ends(q);
  if (q0.at > p1.at + SAME_PX || p0.at > q1.at + SAME_PX) {
    return null;
  }
  // At an end both share, the one that reaches further counts.
  const low = Math.abs(p0.at - q0.at) <= SAME_PX ? (p0.t >= q0.t ? p0 : q0) : p0.at < q0.at ? p0 : q0;
  const high = Math.abs(p1.at - q1.at) <= SAME_PX ? (p1.t >= q1.t ? p1 : q1) : p1.at > q1.at ? p1 : q1;
  return {a: low.p, b: high.p, width: p.width, colour: p.colour, ta: low.t, tb: high.t};
}

/** The lines to lay for these panels, black and grey ones, with their points as they are written. */
export function panelLines(panels: DrawPanels): PlannedLine[] {
  const out: Run[] = [];
  for (let run of runs(panels)) {
    for (let i = 0; i < out.length; ) {
      const one = joined(out[i], run);
      if (one) {
        run = one;
        out.splice(i, 1);
        i = 0;
      } else {
        i++;
      }
    }
    out.push(run);
  }
  return out.map(({a, b, width, colour, ta, tb}) => {
    const u = unit(sub(b, a));
    const shift = penShift(width);
    const at = (p: Point, by: number) => ({x: Math.round(p.x + u.x * by - shift), y: Math.round(p.y + u.y * by - shift)});
    const units = Math.max(PEN_WIDTH_MIN, Math.round(width * PEN_UNITS_PER_PX));
    return {a: at(a, -ta), b: at(b, tb), white: false, widthPx: width, units, penColor: nearestPenColour(colour)};
  });
}

/** An item of the page as far as this file reads it. */
export type LaidItem = {userData?: unknown; layerNum?: unknown; geometry?: {points?: Point[] | null; penWidth?: unknown; penColor?: unknown} | null};

export type Replacement = {lines: PlannedLine[]; old: (OwnLine & {kind: 'page'})[]};

/** This plugin's black lines and white marks on these layers. White gap lines and the shape mark have their own rules. */
function ownLines(items: LaidItem[], layers: ReadonlySet<number>): (OwnLine & {kind: 'page'})[] {
  return items.flatMap((el, ref) => {
    const tag = readTag(el.userData);
    const points = el.geometry?.points;
    const units = el.geometry?.penWidth;
    if (!tag || !isOwnMark(tag.mark) || isShapeMark(el.userData as string) || isGapPart(tag.part) || typeof el.layerNum !== 'number' || !layers.has(el.layerNum) || !points || points.length < 2 || typeof units !== 'number') {
      return [];
    }
    const penColor = typeof el.geometry?.penColor === 'number' ? el.geometry.penColor : 0;
    const white = isWhiteMarkPart(tag.part) || penColor === WHITE_PEN;
    return [{kind: 'page' as const, ref, tag: el.userData as string, a: points[0], b: points[points.length - 1], units, widthPx: units / PEN_UNITS_PER_PX, penColor, white: white || undefined}];
  });
}

/**
 * What a "Layer" Draw lays and takes away: every line of this plugin on these layers goes, and every side of every panel
 * is laid again. A line that is laid where one already is keeps its width. When the page's lines are already these, nothing
 * changes. With `keep` (the layer holds drawing of the user's too) the lines that are right stay, so the Supernote's undo
 * still works where the lasso can hold the others.
 */
export function replacement(panels: DrawPanels, items: LaidItem[], layers: readonly number[], keep: boolean): Replacement {
  const old = ownLines(items, new Set(layers));
  const taken = new Set<number>();
  const near = (p: Point, q: Point) => Math.abs(p.x - q.x) <= SAME_PX && Math.abs(p.y - q.y) <= SAME_PX;
  const wanted = panelLines(panels).map(line => {
    const at = old.findIndex(
      (o, i) =>
        !taken.has(i) && !o.white && o.penColor === line.penColor && Math.abs(o.widthPx - line.widthPx) <= SAME_PX && ((near(o.a, line.a) && near(o.b, line.b)) || (near(o.a, line.b) && near(o.b, line.a))),
    );
    if (at < 0) {
      return {line, there: false};
    }
    taken.add(at);
    return {line: {...line, units: old[at].units, widthPx: old[at].widthPx}, there: true};
  });
  if (taken.size === old.length && wanted.every(w => w.there)) {
    return {lines: [], old: []};
  }
  return keep
    ? {lines: wanted.filter(w => !w.there).map(w => w.line), old: old.filter((_o, i) => !taken.has(i))}
    : {lines: wanted.map(w => w.line), old};
}

/** The share of a side that must have the template's ink under it for the side to lie in the template. */
const IN_TEMPLATE_SHARE = 0.8;

/** True when a border of these panels lies in the page's template, whose ink `ink` holds (TASK-0200). */
export function templateHoldsPanels(panels: DrawPanels, ink: InkPixels): boolean {
  if (panels.panels.some(p => p.kind === 'ink')) {
    return true;
  }
  return panels.panels.some(panel => {
    if (panel.kind !== 'sides') {
      return false;
    }
    const {corners, sides} = panel;
    return sides.some((s, i) => {
      if (!s.there) {
        return false;
      }
      const [a, b] = [corners[i], corners[(i + 1) % corners.length]];
      const steps = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 8));
      let inked = 0;
      for (let k = 0; k <= steps; k++) {
        inked += ink.ink(Math.floor(a.x + ((b.x - a.x) * k) / steps), Math.floor(a.y + ((b.y - a.y) * k) / steps)) ? 1 : 0;
      }
      return inked >= IN_TEMPLATE_SHARE * (steps + 1);
    });
  });
}
