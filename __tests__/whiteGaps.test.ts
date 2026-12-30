import type {Point, Size} from '../src/geometry';
import {PEN_UNITS_PER_PX} from '../src/pixels';
import {askedWidth, drawnWidth, offsetPoly, planGaps, type GapBorder, type GapInput, type GapLine, type GapPanel} from '../src/whiteGaps';
import {paintHits} from '../testing/coverFast';

const PAGE: Size = {width: 960, height: 1280};
const B = 8;

const rect = (l: number, t: number, r: number, b: number, width = B): GapPanel => ({
  corners: [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}],
  widths: [width, width, width, width],
});

/** The border lines of a panel as Draw sends them: end points so that the drawn pixels are centred on the corners. */
function bordersOf(panels: GapPanel[]): GapBorder[] {
  return panels.flatMap(p =>
    p.corners.flatMap((a, i) => {
      const w = p.widths[i];
      const b = p.corners[(i + 1) % p.corners.length];
      if (!w) {
        return [];
      }
      const o = w / 2 - Math.floor((w - 1) / 2);
      return [{a: {x: a.x - o, y: a.y - o}, b: {x: b.x - o, y: b.y - o}, widthPx: w}];
    }),
  );
}

const insidePoly = (x: number, y: number, poly: Point[]) =>
  poly.every((a, i) => {
    const b = poly[(i + 1) % poly.length];
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0;
  });

/** The pixels each line was seen to cover, by its ends and width: the same borders are asked about in many cases. */
const coveredBy = new Map<string, number[]>();

function pixelsOf(page: Size, l: GapBorder): number[] {
  const key = [page.width, page.height, l.a.x, l.a.y, l.b.x, l.b.y, l.widthPx].join();
  let out = coveredBy.get(key);
  if (!out) {
    out = [];
    const line = {...l, white: false};
    const r = l.widthPx + 2;
    const [x0, y0] = [Math.max(0, Math.floor(Math.min(l.a.x, l.b.x) - r)), Math.max(0, Math.floor(Math.min(l.a.y, l.b.y) - r))];
    const [x1, y1] = [Math.ceil(Math.min(page.width, Math.max(l.a.x, l.b.x) + r)) - 1, Math.ceil(Math.min(page.height, Math.max(l.a.y, l.b.y) + r)) - 1];
    const found = out;
    paintHits(line, x0, x1, y0, y1, (x, y) => found.push(y * page.width + x));
    coveredBy.set(key, out);
  }
  return out;
}

/** Which pixels a list of lines covers, by the Supernote's pixel rule. */
function paintMask(page: Size, lines: GapBorder[]): Uint8Array {
  const mask = new Uint8Array(page.width * page.height);
  for (const l of lines) {
    for (const i of pixelsOf(page, l)) {
      mask[i] = 1;
    }
  }
  return mask;
}

const drawnOf = (l: GapLine): GapBorder => ({a: l.a, b: l.b, widthPx: drawnWidth(l.units / PEN_UNITS_PER_PX)});

/**
 * Lays the white lines and then the new borders over a page that holds the old ones, and counts: gap pixels not white, pixels
 * inside a panel that turned white, and old border pixels that turned white. A pixel is a gap pixel when it lies outside the
 * outer edge of every border.
 */
function check(input: GapInput, white: GapLine[]) {
  const {page, panels} = input;
  const whiteMask = paintMask(page, [...input.existing, ...white].map(drawnOf));
  const newMask = paintMask(page, input.newBorders);
  const oldMask = paintMask(page, input.oldBorders);
  const outer = panels.map(p => offsetPoly(p.corners, p.widths.map(w => w / 2)));
  const inner = panels.map(p => offsetPoly(p.corners, p.widths.map(w => -w / 2)));
  const holes: [number, number][] = [];
  let inside = 0;
  let coveredBorder = 0;
  for (let y = 0; y < page.height; y++) {
    for (let x = 0; x < page.width; x++) {
      const i = y * page.width + x;
      const [cx, cy] = [x + 0.5, y + 0.5];
      if (oldMask[i] && whiteMask[i]) {
        coveredBorder++;
      }
      if (inner.some(p => insidePoly(cx, cy, p))) {
        inside += whiteMask[i] && !newMask[i] ? 1 : 0;
      } else if (!oldMask[i] && !newMask[i] && !outer.some(p => insidePoly(cx, cy, p)) && !whiteMask[i]) {
        holes.push([x, y]);
      }
    }
  }
  return {holes, inside, coveredBorder};
}

const gapInput = (panels: GapPanel[], way: 'new' | 'old', page: Size = PAGE): GapInput => ({
  page,
  panels,
  newBorders: way === 'new' ? bordersOf(panels) : [],
  oldBorders: way === 'old' ? bordersOf(panels) : [],
  existing: [],
});

/** Six panels in three rows of two, margins 60 px and gaps 24 px between the border middles' outer edges. */
function six(gapX = 32, gapY = 32): GapPanel[] {
  const out: GapPanel[] = [];
  const w = (960 - 120 - gapX) / 2;
  const h = (1280 - 120 - 2 * gapY) / 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const left = Math.round(60 + c * (w + gapX));
      const top = Math.round(60 + r * (h + gapY));
      out.push(rect(left, top, Math.round(left + w), Math.round(top + h)));
    }
  }
  return out;
}

/** Two panels with a slanted gap between them, and one below. */
const slanted: GapPanel[] = [
  {corners: [{x: 60, y: 60}, {x: 420, y: 60}, {x: 520, y: 600}, {x: 60, y: 600}], widths: [B, B, B, B]},
  {corners: [{x: 472, y: 60}, {x: 900, y: 60}, {x: 900, y: 600}, {x: 572, y: 600}], widths: [B, B, B, B]},
  rect(60, 640, 900, 1220),
];

const CASES: [string, GapPanel[], number][] = [
  ['six panels', six(), 8],
  ['unequal gaps', six(60, 24), 8],
  ['one panel alone', [rect(200, 300, 700, 900)], 20],
  ['wide margins', [rect(330, 500, 640, 760)], 20],
  ['a panel at the page edge', [rect(60, 60, 900, 600), rect(60, 640, 964, 1220)], 10],
  ['slanted gap', slanted, 14],
];

describe('the drawn widths of white lines (TASK-0121, probe TST-0024)', () => {
  test('a line comes out narrower than asked, and no wider than 216 px', () => {
    expect([12, 24, 48, 100, 200].map(drawnWidth)).toEqual([11, 22, 45, 96, 191]);
  });
  test('the asked width for a space gives a line that is no wider than the space', () => {
    for (const space of [3, 20, 24, 40, 96, 150, 191]) {
      expect(drawnWidth(askedWidth(space))).toBeLessThanOrEqual(space);
      expect(space - drawnWidth(askedWidth(space))).toBeLessThanOrEqual(1);
    }
    expect(askedWidth(500)).toBe(200);
  });
});

describe('the white lines of a panel layer, pixel by pixel', () => {
  for (const [name, panels, most] of CASES) {
    for (const way of ['new', 'old'] as const) {
      test(name + ', borders ' + (way === 'new' ? 'drawn after the white' : 'already on the page'), () => {
        const input = gapInput(panels, way);
        const {add} = planGaps(input);
        const got = check(input, add);
        expect(got.inside).toBe(0);
        expect(got.coveredBorder).toBe(0);
        // Nothing but specks in the corners stays.
        expect(got.holes.length).toBeLessThanOrEqual(way === 'new' ? 30 : 200);
        expect(add.length).toBeLessThanOrEqual(most);
        for (const l of add) {
          for (const p of [l.a, l.b]) {
            expect(p.x >= 0 && p.y >= 0 && p.x <= PAGE.width && p.y <= PAGE.height).toBe(true);
          }
          expect(l.units).toBeLessThanOrEqual(200 * PEN_UNITS_PER_PX);
        }
      });
    }
  }
  test('gaps of 0 between panels leave only the margin white', () => {
    const panels = [rect(60, 60, 480, 600), rect(480, 60, 900, 600)];
    const input = gapInput(panels, 'new');
    const got = check(input, planGaps(input).add);
    expect(got.inside).toBe(0);
    expect(got.holes.length).toBeLessThanOrEqual(30);
  });
  test('with no panels there is no white', () => {
    expect(planGaps({page: PAGE, panels: [], newBorders: [], oldBorders: [], existing: []})).toEqual({add: [], stale: []});
  });
});

describe('the white already on the page (TASK-0121)', () => {
  test('the white of the last Draw still fits: nothing is added and nothing taken away', () => {
    const panels = six();
    const first = planGaps(gapInput(panels, 'new'));
    const again = planGaps({...gapInput(panels, 'old'), existing: first.add});
    expect(again).toEqual({add: [], stale: []});
  });

  test('after a border moves, the old white in the panel goes and no gap stays open', () => {
    const before = six();
    const first = planGaps(gapInput(before, 'new'));
    // The gap between the rows moves 100 px down.
    const after = before.map((p, i) => {
      const [tl, , br] = p.corners;
      return i < 2 ? rect(tl.x, tl.y, br.x, br.y + 100) : i < 4 ? rect(tl.x, tl.y + 100, br.x, br.y) : p;
    });
    const input: GapInput = {...gapInput(after, 'new'), existing: first.add};
    const {add, stale} = planGaps(input);
    expect(stale.length).toBeGreaterThan(0);
    expect(add.length).toBeGreaterThan(0);
    const kept = first.add.filter((_l, i) => !stale.includes(i));
    expect(kept.length).toBeGreaterThan(0);
    const got = check({...input, existing: kept}, add);
    expect(got.inside).toBe(0);
    expect(got.holes.length).toBeLessThanOrEqual(30);
  });

  test('a border measured too wide leaves no strip beside its line, drawn or already there', () => {
    const panels = six();
    const wide = panels.map(p => ({...p, widths: p.widths.map(w => w + 4)}));
    for (const way of ['new', 'old'] as const) {
      const input = {...gapInput(panels, way), panels: wide};
      const got = check({...input, panels}, planGaps(input).add);
      expect([got.inside, got.coveredBorder, got.holes.length]).toEqual([0, 0, 0]);
    }
  });

  test('a new white line never covers a border already on the page', () => {
    const panels = six();
    const input: GapInput = {...gapInput(panels, 'old'), existing: []};
    expect(check(input, planGaps(input).add).coveredBorder).toBe(0);
  });

  test('not laying white only tells which lines reach into a panel', () => {
    const first = planGaps(gapInput(six(), 'new'));
    const moved = [rect(60, 60, 900, 1220)];
    const {add, stale} = planGaps({...gapInput(moved, 'new'), existing: first.add}, false);
    expect(add).toEqual([]);
    expect(stale.length).toBeGreaterThan(0);
  });
});
