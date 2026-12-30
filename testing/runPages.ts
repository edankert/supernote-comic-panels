/** Made-up pages with a border that has several panels on a side, for the tests of TASK-0173. */
import type {Point, Rect} from '../src/geometry';
import {sameGaps, sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {applyPageStrokes, emptyGrid, type PageStroke} from '../src/pixels';
import {panelAtPoint} from '../src/edits';
import {pageLinesFor, writeTag} from '../src/plan';
import {
  changeLine,
  heldLineAt,
  planWalls,
  wholeLine,
  type Attempt,
  type LineAttempt,
  type Plan,
  type PlanOn,
  type PlanPage,
} from '../src/requests';

export const SIZE = {width: 800, height: 1000};
export const MARGIN = sameMargins(100);
export const OPTIONS = {gaps: sameGaps(48), units: 576};
export const WIDTH = 6;
export type Kind = 'plugin' | 'user' | 'template';
export const KINDS: Kind[] = ['plugin', 'user', 'template'];
export const WAYS: PlanOn[] = ['cells', 'outlines'];

export const sidesOf = (r: Rect): [Point, Point][] => [
  [
    {x: r.left, y: r.top},
    {x: r.right, y: r.top},
  ],
  [
    {x: r.right, y: r.top},
    {x: r.right, y: r.bottom},
  ],
  [
    {x: r.right, y: r.bottom},
    {x: r.left, y: r.bottom},
  ],
  [
    {x: r.left, y: r.bottom},
    {x: r.left, y: r.top},
  ],
];

export function pageOf(rects: Rect[], kind: Kind): PlanPage {
  const layers = [{layerId: 1, name: 'Panels'}];
  const all = rects.flatMap(sidesOf);
  if (kind === 'template') {
    const walls = applyPageStrokes(
      emptyGrid(SIZE),
      all.map(
        ([a, b], order): PageStroke => ({
          points: [a, b],
          white: false,
          order,
          straight: true,
          widthPx: WIDTH,
        }),
      ),
    ).walls;
    const lines = pageLinesFor(walls, SIZE, [], new Set([1]), layers);
    return {
      walls: lines.without(new Set()),
      lines,
      size: SIZE,
      margin: MARGIN,
    };
  }
  const elements = all.map(
    ([a, b], ref): ReadElement => ({
      ref,
      el: {
        layerNum: 1,
        numInPage: ref,
        userData: kind === 'plugin' ? writeTag('aaaaaa', 'b' + (ref + 1)) : '',
        geometry: {points: [a, b], penColor: 0, penWidth: 576},
      },
      points: [a, b],
      white: false,
      order: ref,
      straight: true,
      widthPx: WIDTH,
    }),
  );
  const lines = pageLinesFor(null, SIZE, elements, new Set([1]), layers);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: MARGIN};
}

export const box = (
  left: number,
  top: number,
  right: number,
  bottom: number,
): Rect => ({left, top, right, bottom});
export const turned = (r: Rect): Rect => box(r.top, r.left, r.bottom, r.right);
export const middle = (r: Rect): Point => ({
  x: (r.left + r.right) / 2,
  y: (r.top + r.bottom) / 2,
});

/** Level borders, on a page as wide as high enough to be turned too: the panels above the gap at y 500, then those below. */
export const SHAPES: [string, Rect[], Rect[]][] = [
  [
    'two above one',
    [box(100, 100, 376, 476), box(424, 100, 700, 476)],
    [box(100, 524, 700, 800)],
  ],
  [
    'one above three',
    [box(100, 100, 700, 476)],
    [box(100, 524, 260, 800), box(308, 524, 492, 800), box(540, 524, 700, 800)],
  ],
  [
    'two above two others',
    [box(100, 100, 300, 476), box(348, 100, 700, 476)],
    [box(100, 524, 500, 800), box(548, 524, 700, 800)],
  ],
];

export const boundsAt = (plan: Plan, p: Point): Rect => {
  const found = panelAtPoint(planWalls(plan), SIZE, MARGIN, p);
  if ('kind' in found) {
    throw new Error('no panel at ' + p.x + ',' + p.y);
  }
  return found.bounds;
};
export const near = (a: number, b: number) => (Math.abs(a - b) <= 4 ? b : a);
export const nearly = (r: Rect, w: Rect): Rect =>
  box(
    near(r.left, w.left),
    near(r.top, w.top),
    near(r.right, w.right),
    near(r.bottom, w.bottom),
  );

export function done(a: Attempt): Plan {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a.plan;
}
export const hold = (plan: Plan, at: Point, selection: Point[]) => {
  const line = heldLineAt(plan, at, 12, selection);
  if (!line) {
    throw new Error('nothing to hold at ' + at.x + ',' + at.y);
  }
  return line;
};
/** The border under `at` moved by `by` across itself with its middle grip. */
export function drag(
  plan: Plan,
  at: Point,
  by: number,
  selection: Point[] = [],
  snap = false,
): LineAttempt {
  const line = hold(plan, at, selection);
  const whole = wholeLine(plan, line.ref, selection)!;
  const mid = {
    x: (whole.ends[0].x + whole.ends[1].x) / 2,
    y: (whole.ends[0].y + whole.ends[1].y) / 2,
  };
  const to =
    line.direction === 'sideBySide'
      ? {x: mid.x + by, y: mid.y}
      : {x: mid.x, y: mid.y + by};
  return changeLine(plan, {
    line: line.ref,
    grip: 'middle',
    to,
    snap,
    together: selection,
  });
}
