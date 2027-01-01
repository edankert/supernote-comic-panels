/**
 * The quick search for the largest rectangle of a spot (`largestFree` in src/spots.ts, TASK-0216) answers as the plain
 * one it took the place of, on many random pages.
 * @format
 */
import {MIN_PANEL_PX} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {largestFree} from '../src/spots';

/** EDGE_PX of src/spots.ts. */
const EDGE = 1;

/** Every pair of sides, with every box read for each of them, as the rule was first written (TASK-0108). */
function plain(boxes: Rect[], area: Rect, p: Point): Rect | null {
  const xs = [...new Set([area.left, area.right, ...boxes.flatMap(b => [b.left, b.right])])].filter(x => x >= area.left && x <= area.right).sort((a, b) => a - b);
  let best: Rect | null = null;
  let size = 0;
  for (const left of xs.filter(x => x < p.x)) {
    for (const right of xs.filter(x => x > p.x && x - left >= MIN_PANEL_PX)) {
      let {top, bottom} = area;
      for (const box of boxes) {
        if (box.left >= right - EDGE || box.right <= left + EDGE) {
          continue;
        }
        if (box.bottom <= p.y) {
          top = Math.max(top, box.bottom);
        } else if (box.top >= p.y) {
          bottom = Math.min(bottom, box.top);
        } else {
          top = bottom = p.y;
        }
      }
      if (bottom - top >= MIN_PANEL_PX && (right - left) * (bottom - top) > size) {
        best = {left, top, right, bottom};
        size = (right - left) * (bottom - top);
      }
    }
  }
  return best;
}

test('the quick search answers as the plain one on random pages', () => {
  let seed = 216;
  const next = (n: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  const area = {left: 100, top: 100, right: 1800, bottom: 2400};
  let found = 0;
  let none = 0;
  for (let page = 0; page < 4000; page++) {
    // On every other page the sides lie on a coarse grid, so that sides, points and sizes often fall together.
    const step = page % 2 ? 50 : 1;
    const at = (n: number) => next(Math.floor(n / step) + 1) * step + (page % 4 === 3 ? next(3) - 1 : 0);
    const boxes = Array.from({length: next(14)}, (): Rect => {
      const [left, top] = [at(1900), at(2500)];
      // Some are lines, with no width or no height.
      const [width, height] = [next(5) ? at(700) : 0, next(5) ? at(900) : 0];
      return {left, top, right: left + width, bottom: top + height};
    });
    const p = {x: 101 + at(1600), y: 101 + at(2200)};
    const want = plain(boxes, area, p);
    expect([page, largestFree(boxes, area, p)]).toEqual([page, want]);
    want ? found++ : none++;
  }
  // Both answers are met often.
  expect(Math.min(found, none)).toBeGreaterThan(300);
});
