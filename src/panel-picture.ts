/**
 * What "Template" paints (TASK-0197): every side of every panel as Draw gets it (`draw-panels.ts`), as polygons with a grey
 * each, on a see-through ground of the page's size. No device calls. `rasterise` paints it pixel by pixel as
 * `PicturePaint.kt` does, so the tests can look at every pixel.
 *
 * Coordinates are continuous: pixel (x, y) covers x to x + 1, and it is painted when its middle lies inside a polygon. A
 * level or upright side lies on exactly the pixels of its border, with hard edges. Slanted sides have hard edges too: the
 * readers count a pixel as ink only above an alpha of 128, so a soft edge would be read as a width that depends on the
 * angle. A panel is a ring with mitred corners.
 * @format
 */
import type {Point, Rect} from './geometry';
import type {InkPixels} from './inkPixels';
import type {DrawLine, DrawPanels, OutlinedPanel} from './draw-panels';
import {offsetPoly} from './whiteGaps';

export type Fill = {poly: Point[]; grey: number};

/** The old picture's ink is kept inside `keep` and outside `not`, and nowhere under `erase`. */
export type OldInk = {keep: Rect[]; not: Rect[]; erase: Point[][]};

export type PictureSpec = {width: number; height: number; old: OldInk | null; fills: Fill[]; panels: number; borders: number};

/** How far a straight line of this plugin of a whole width is drawn from its points (`coversPixel`). */
export const penShift = (widthPx: number): number => widthPx / 2 - Math.floor((widthPx - 1) / 2);

/** The pixels of a straight line by its middle line, with square ends as far past its ends as half its width. */
export function lineQuad({a, b, width}: {a: Point; b: Point; width: number}): Point[] {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const u = length < 0.01 ? {x: 1, y: 0} : {x: (b.x - a.x) / length, y: (b.y - a.y) / length};
  const h = width / 2;
  const at = (p: Point, along: number, across: number) => ({x: p.x + u.x * along - u.y * across, y: p.y + u.y * along + u.x * across});
  return [at(a, -h, h), at(b, h, h), at(b, h, -h), at(a, -h, -h)];
}

/** Each side of a panel as a piece of its ring, the corners mitred; nothing for a side without a border. */
export function ringOf({corners, sides}: OutlinedPanel): Fill[] {
  const n = corners.length;
  const half = sides.map(s => (s.there ? s.width / 2 : 0));
  const outer = offsetPoly(corners, half);
  const inner = offsetPoly(
    corners,
    half.map(h => -h),
  );
  return sides.flatMap((s, i) => (half[i] > 0 ? [{poly: [outer[i], outer[(i + 1) % n], inner[(i + 1) % n], inner[i]], grey: s.colour}] : []));
}

/**
 * The picture of these panels. `old` is false when it starts from white (after Start again), so no ink of the old background
 * is kept.
 */
export function panelPicture({width, height, panels, lines}: DrawPanels, old: boolean): PictureSpec {
  const fills: Fill[] = [];
  const keep: Rect[] = [];
  const not: Rect[] = [];
  const erase: Point[][] = [];
  const more: DrawLine[] = [];
  for (const panel of panels) {
    if (panel.kind === 'sides') {
      fills.push(...ringOf(panel));
    } else {
      more.push(...panel.lines);
      if (old) {
        const r = panel.ring;
        keep.push(...panel.inside.map(q => ({left: q.left - r, top: q.top - r, right: q.right + r, bottom: q.bottom + r})));
        not.push(...panel.inside);
        erase.push(...panel.without);
      }
    }
  }
  fills.push(...[...more, ...lines].map(l => ({poly: lineQuad(l), grey: l.colour})));
  return {width, height, old: keep.length > 0 ? {keep, not, erase} : null, fills, panels: panels.length, borders: fills.length};
}

/** The runs of pixels [from, to) of row y that lie inside the polygon. */
export function rowRuns(poly: Point[], y: number): [number, number][] {
  const middle = y + 0.5;
  const xs: number[] = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[i], poly[j]];
    if (a.y > middle !== b.y > middle) {
      xs.push(a.x + ((b.x - a.x) * (middle - a.y)) / (b.y - a.y));
    }
  }
  xs.sort((p, q) => p - q);
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < xs.length; i += 2) {
    // A pixel whose middle lies on the left edge is in, on the right edge out; the small number takes up rounding.
    out.push([Math.ceil(xs[i] - 0.5 - 1e-6), Math.ceil(xs[i + 1] - 0.5 - 1e-6)]);
  }
  return out;
}

/** The pixels of the picture: -1 see-through, else the grey. */
export function rasterise(spec: PictureSpec, oldInk: InkPixels | null = null): Int16Array {
  const {width, height, old} = spec;
  const out = new Int16Array(width * height).fill(-1);
  const paint = (poly: Point[], grey: number) => {
    const ys = poly.map(p => p.y);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(height, Math.ceil(Math.max(...ys))); y++) {
      for (const [from, to] of rowRuns(poly, y)) {
        out.fill(grey, y * width + Math.max(0, from), y * width + Math.max(0, Math.min(width, to)));
      }
    }
  };
  if (old && oldInk) {
    const rect = (r: Rect, value: (i: number, x: number, y: number) => number) => {
      for (let y = Math.max(0, Math.floor(r.top)); y < Math.min(height, Math.ceil(r.bottom)); y++) {
        for (let x = Math.max(0, Math.floor(r.left)); x < Math.min(width, Math.ceil(r.right)); x++) {
          out[y * width + x] = value(y * width + x, x, y);
        }
      }
    };
    old.keep.forEach(r => rect(r, (i, x, y) => (oldInk.ink(x, y) ? 0 : out[i])));
    old.not.forEach(r => rect(r, () => -1));
    old.erase.forEach(poly => paint(poly, -1));
  }
  spec.fills.forEach(f => paint(f.poly, f.grey));
  return out;
}
