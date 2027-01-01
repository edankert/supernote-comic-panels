/** The picture of a run page after a slant, pixel by pixel with round line ends, against the picture it should be (TASK-0173). */
import {plannedLines, removedPageLines} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {planChanges, type Plan} from '../src/requests';
import {hits} from './coverFast';
import {SIZE, WIDTH, sidesOf, turned} from './runPages';

type Line = {a: Point; b: Point; widthPx: number; white?: boolean};

/** The panels as they should be: the sides towards the border on lines half a gap of 48 px from its middle line, `middle` a y at an x. */
function idealLines(
  above: Rect[],
  below: Rect[],
  middle: (x: number) => number,
): Line[] {
  return [
    ...above.map(r => ({r, near: true})),
    ...below.map(r => ({r, near: false})),
  ].flatMap(({r, near}) => {
    const y = (x: number) => middle(x) + (near ? -24 : 24);
    const [tl, tr, br, bl] = near
      ? [
          {x: r.left, y: r.top},
          {x: r.right, y: r.top},
          {x: r.right, y: y(r.right)},
          {x: r.left, y: y(r.left)},
        ]
      : [
          {x: r.left, y: y(r.left)},
          {x: r.right, y: y(r.right)},
          {x: r.right, y: r.bottom},
          {x: r.left, y: r.bottom},
        ];
    return [
      [tl, tr],
      [tr, br],
      [br, bl],
      [bl, tl],
    ].map(([a, b]) => ({a, b, widthPx: WIDTH}));
  });
}

/** The pixels that some line covers, grown by `by` px on each side. */
function cover(lines: Line[], by: number): Uint8Array {
  const out = new Uint8Array(SIZE.width * SIZE.height);
  for (const l of lines) {
    paint(out, {...l, widthPx: l.widthPx + 2 * by}, 1);
  }
  return out;
}

function paint(on: Uint8Array, l: Line, value: number): void {
  const reach = Math.ceil(l.widthPx / 2) + 2;
  const [x0, x1] = [
    Math.max(0, Math.floor(Math.min(l.a.x, l.b.x)) - reach),
    Math.min(SIZE.width - 1, Math.ceil(Math.max(l.a.x, l.b.x)) + reach),
  ];
  const [y0, y1] = [
    Math.max(0, Math.floor(Math.min(l.a.y, l.b.y)) - reach),
    Math.min(SIZE.height - 1, Math.ceil(Math.max(l.a.y, l.b.y)) + reach),
  ];
  // A long slanted line is painted near the line alone: along x when it is nearly level, along y when nearly upright.
  const [dx, dy] = [l.b.x - l.a.x, l.b.y - l.a.y];
  const flat = Math.abs(dx) >= Math.abs(dy);
  // One object for all the pixels of the line: `hits` works out a line's answer function once for each object.
  const line = {...l, white: !!l.white};
  const set = (x: number, y: number) => {
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && hits(line, x, y)) {
      on[y * SIZE.width + x] = value;
    }
  };
  const [from, to] = flat ? [x0, x1] : [y0, y1];
  for (let u = from; u <= to; u++) {
    const t = Math.max(
      0,
      Math.min(1, flat ? (u - l.a.x) / (dx || 1) : (u - l.a.y) / (dy || 1)),
    );
    const c = Math.round(flat ? l.a.y + t * dy : l.a.x + t * dx);
    for (let v = c - reach; v <= c + reach; v++) {
      flat ? set(u, v) : set(v, u);
    }
  }
}

/**
 * The page's lines, then what the plan takes away and draws, against the ideal panels. `specks`: dark pixels more than
 * `slack` px off every ideal line. `holes`: pixels well inside an ideal line that are white.
 */
export function picture(
  plan: Plan,
  above: Rect[],
  below: Rect[],
  middle: (x: number) => number,
  slack: number,
  upright = false,
): {specks: string[]; holes: string[]} {
  const changes = planChanges(plan);
  const gone = new Set(removedPageLines(changes).map(r => r.ref));
  const old = [...above, ...below]
    .flatMap(sidesOf)
    .map(([a, b]) => ({a, b, widthPx: WIDTH}));
  const on = new Uint8Array(SIZE.width * SIZE.height);
  old.filter((_l, i) => !gone.has(i)).forEach(l => paint(on, l, 1));
  plannedLines(changes).forEach(l => paint(on, l, l.white ? 0 : 1));
  // On an upright border `middle` is an x at a y: the panels are turned for the level rule and the lines turned back.
  const flip = (p: Point) => ({x: p.y, y: p.x});
  const ideal = upright
    ? idealLines(above.map(turned), below.map(turned), middle).map(l => ({
        ...l,
        a: flip(l.a),
        b: flip(l.b),
      }))
    : idealLines(above, below, middle);
  const near = cover(ideal, slack);
  const core = cover(ideal, -slack);
  const specks: string[] = [];
  const holes: string[] = [];
  for (let i = 0; i < on.length; i++) {
    if (on[i] === 1 && !near[i]) {
      specks.push((i % SIZE.width) + ',' + Math.floor(i / SIZE.width));
    }
    if (on[i] === 0 && core[i]) {
      holes.push((i % SIZE.width) + ',' + Math.floor(i / SIZE.width));
    }
  }
  return {specks, holes};
}
