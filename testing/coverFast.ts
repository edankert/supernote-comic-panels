/**
 * `coversPixel` for tests that ask about every pixel of a window: each line's answer function is made once, and a pixel far
 * from the line is answered without the distance work (TASK-0123). The answers are those of `coversPixel`
 * (`__tests__/coverFast.test.ts`). A line object must not be changed after it was first asked about.
 */
import {coverOf} from '../src/edits';
import type {Point} from '../src/geometry';

type Line = {a: Point; b: Point; widthPx: number; white: boolean};

const made = new WeakMap<Line, (x: number, y: number) => boolean>();

function make(l: Line): (x: number, y: number) => boolean {
  // Wider than anything the line reaches: half its width, the shift of its middle and the half pixel to the pixel's middle.
  const pad = Math.max(1, Math.round(l.widthPx)) + 2;
  const [x0, x1] = [Math.min(l.a.x, l.b.x) - pad, Math.max(l.a.x, l.b.x) + pad];
  const [y0, y1] = [Math.min(l.a.y, l.b.y) - pad, Math.max(l.a.y, l.b.y) + pad];
  const dx = l.b.x - l.a.x;
  const dy = l.b.y - l.a.y;
  const off = pad * Math.hypot(dx, dy);
  const on = coverOf(l);
  return (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && (off === 0 || Math.abs((x - l.a.x) * dy - (y - l.a.y) * dx) <= off) && on(x, y);
}

/**
 * Calls `put` for every pixel of the window `x0`..`x1`, `y0`..`y1` (both included, `x0` and `y0` whole) that the line covers,
 * row by row from the left. A line is a stretch with round ends, so what it covers of one row is one run: only the two ends
 * of the run are looked for, and the pixels between them are not asked (`__tests__/coverFast.test.ts`).
 */
export function paintHits(l: Line, x0: number, x1: number, y0: number, y1: number, put: (x: number, y: number) => void): void {
  const last = x0 + Math.floor(x1 - x0);
  for (let y = y0; y <= y1; y++) {
    let from = x0;
    while (from <= last && !hits(l, from, y)) {
      from++;
    }
    if (from > last) {
      continue;
    }
    let to = last;
    while (!hits(l, to, y)) {
      to--;
    }
    for (let x = from; x <= to; x++) {
      put(x, y);
    }
  }
}

export function hits(l: Line, x: number, y: number): boolean {
  let f = made.get(l);
  if (!f) {
    f = make(l);
    made.set(l, f);
  }
  return f(x, y);
}
