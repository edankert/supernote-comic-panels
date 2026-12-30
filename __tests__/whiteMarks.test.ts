/**
 * TASK-0021: white marks clear the old border right up to the new black lines, with no stub left beside a line and no
 * notch cut in a border that stays. The tests draw the plan pixel by pixel with the pixel model measured on the tablet
 * (`coversPixel`): the template's ink, then the white marks with their round ends, then the black lines with their round
 * ends. The numbers are those of page 19 of the owner's note (1920 x 2560 page pixels).
 */

import {inParts} from '../testing/inParts';
import {hits, paintHits} from '../testing/coverFast';
import {sameGaps, sameMargins} from '../src/layouts';
import {CELL, floodFill, type CellGrid} from '../src/pixels';
import {inkPixelsFromGrid, poolCells, type InkPixels} from '../src/inkPixels';
import {MOVE_SLANTED_SIDE_MESSAGE, SHARED_SIDE_STAYS_MESSAGE, SHARED_SIDE_STYLE_MESSAGE, SLANTED_NOT_OWN_MESSAGE, pageLinesFor, writeTag} from '../src/plan';
import type {ReadElement} from '../src/panels';
import {planMoveBorder, planToEdge, planRemove, planStyle, coversPixel, linePixels, newPanels, panelAtPoint, panelFrame, planMerge, planPageLine, borderUnder, planSlantBorder, removedPageLines, fourSidedPanel, planSplit, plannedLines, slantedWhites, lineSnapTargets, snapLine, snapTargets, splitShape, wallsWithPlan, type LineChange, type PageLine, type PlannedLine, type QuadFrame, type SelectedPanel, type SlantBorder, type SplitWay} from '../src/edits';
import type {Point, Rect} from '../src/geometry';

/** These tests take long, so they run in 6 files at the same time: this one and those that end on a number (TASK-0115). */
const it = inParts(6);

/** Page 19 of the owner's note: 1920 x 2560, the same pixels as the screenshot. */
const PAGE = {width: 1920, height: 2560};
const MARGIN = sameMargins(120);
const WHITE = 254;

/** A template: its ink pixel by pixel (cell 1), from bands of ink given as pixel rectangles, first and last pixel included. */
function template(bands: Rect[]): {grid: CellGrid; ink: InkPixels; walls4: CellGrid} {
  const {width, height} = PAGE;
  const cells = new Uint8Array(width * height);
  for (const b of bands) {
    for (let y = b.top; y <= b.bottom; y++) {
      cells.fill(1, y * width + b.left, y * width + b.right + 1);
    }
  }
  const grid = {cols: width, rows: height, cell: 1, cells};
  return {grid, ink: inkPixelsFromGrid(grid), walls4: poolCells(grid, CELL)};
}

/** The four border bands of a template panel, each border given by its first and last pixel. */
function box(left: [number, number], top: [number, number], right: [number, number], bottom: [number, number]): Rect[] {
  return [
    {left: left[0], right: left[1], top: top[0], bottom: bottom[1]},
    {left: right[0], right: right[1], top: top[0], bottom: bottom[1]},
    {left: left[0], right: right[1], top: top[0], bottom: top[1]},
    {left: left[0], right: right[1], top: bottom[0], bottom: bottom[1]},
  ];
}

/**
 * The page in a window after Draw, by the pixel model: the template's ink black, then the white marks, then the black lines
 * in their colour (white marks go in first). Pixel values 0..255; 255 is the page.
 */
function raster(ink: InkPixels, lines: PlannedLine[], win: Rect): (x: number, y: number) => number {
  const w = win.right - win.left + 1;
  const h = win.bottom - win.top + 1;
  const px = new Uint8Array(w * h).fill(255);
  for (let y = win.top; y <= win.bottom; y++) {
    for (let x = win.left; x <= win.right; x++) {
      if (ink.ink(x, y)) {
        px[(y - win.top) * w + x - win.left] = 0;
      }
    }
  }
  for (const l of [...lines.filter(q => q.white), ...lines.filter(q => !q.white)]) {
    const x0 = Math.max(win.left, Math.floor(Math.min(l.a.x, l.b.x) - l.widthPx - 2));
    const x1 = Math.min(win.right, Math.ceil(Math.max(l.a.x, l.b.x) + l.widthPx + 2));
    const y0 = Math.max(win.top, Math.floor(Math.min(l.a.y, l.b.y) - l.widthPx - 2));
    const y1 = Math.min(win.bottom, Math.ceil(Math.max(l.a.y, l.b.y) + l.widthPx + 2));
    paintHits(l, x0, x1, y0, y1, (x, y) => (px[(y - win.top) * w + x - win.left] = l.penColor));
  }
  return (x, y) => px[(y - win.top) * w + x - win.left];
}

function select(walls: CellGrid, p: Point): SelectedPanel {
  const found = panelAtPoint(walls, PAGE, MARGIN, p);
  if ('kind' in found) {
    throw new Error('no panel at ' + JSON.stringify(p));
  }
  return found;
}

/**
 * True for a pixel beside the round end of a new black line: the line with a square end as long as its round end would
 * cover it, within `deep` px of the line's side. Clearing it only rounds the corner of the new panel (TASK-0100).
 */
function besideRoundEnd(blacks: PlannedLine[], deep = 2): (x: number, y: number) => boolean {
  return (x, y) =>
    blacks.some(l => {
      const len = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y);
      const u = {x: (l.b.x - l.a.x) / len, y: (l.b.y - l.a.y) / len};
      const mid = l.widthPx % 2 ? 0 : 0.5;
      const d = {x: x - l.a.x - mid, y: y - l.a.y - mid};
      const s = d.x * u.x + d.y * u.y;
      const off = Math.abs(d.x * -u.y + d.y * u.x);
      const past = Math.max(-s, s - len);
      return past > 0 && past <= l.widthPx / 2 + 0.5 && off <= l.widthPx / 2 + 0.5 && off >= l.widthPx / 2 - deep - 0.5 && !hits(l, x, y);
    });
}

/**
 * Checks a page after Draw in a window: every pixel of an old border that must go is white; every other pixel of the
 * template's ink is not white (it stays black, or a new line is drawn over it, or it lies beside a new line's round end); and white lies only where `whiteAllowed`
 * says. Returns the pixels that break each rule.
 */
function check(ink: InkPixels, lines: PlannedLine[], win: Rect, mustGo: (x: number, y: number) => boolean, whiteAllowed: (x: number, y: number) => boolean) {
  const at = raster(ink, lines, win);
  const blacks = lines.filter(l => !l.white);
  const underLine = (x: number, y: number) => blacks.some(l => hits(l, x, y));
  const left: Point[] = [];
  const notched: Point[] = [];
  const stray: Point[] = [];
  const corner = besideRoundEnd(blacks);
  for (let y = win.top; y <= win.bottom; y++) {
    for (let x = win.left; x <= win.right; x++) {
      const v = at(x, y);
      if (ink.ink(x, y) && mustGo(x, y) && !underLine(x, y) && v !== WHITE) {
        left.push({x, y});
      }
      if (ink.ink(x, y) && !mustGo(x, y) && v === WHITE && !corner(x, y)) {
        notched.push({x, y});
      }
      if (v === WHITE && !whiteAllowed(x, y)) {
        stray.push({x, y});
      }
    }
  }
  return {left, notched, stray};
}

const line = (a: Point, b: Point, widthPx: number, white = false): PlannedLine => ({a, b, widthPx, white, units: widthPx * 96, penColor: white ? WHITE : 0});
const BLACKS = [0, 157, 201];
/** Border width 0.3, 0.5, 0.7, 0.8 and 2.0: 4, 6, 9, 10 and 24 px. */
const UNITS = [384, 576, 864, 960, 2304];

/** The first and last pixel a black line covers on row y (an x span), as if the line went on past its ends. */
function spanOnRow(l: PlannedLine, y: number): [number, number] {
  const len = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y);
  const ux = (l.b.x - l.a.x) / len;
  const uy = (l.b.y - l.a.y) / len;
  const long = {...l, a: {x: l.a.x - ux * 200, y: l.a.y - uy * 200}, b: {x: l.b.x + ux * 200, y: l.b.y + uy * 200}};
  const xs: number[] = [];
  const mid = Math.round(l.a.x + ((l.b.x - l.a.x) * (y - l.a.y)) / (l.b.y - l.a.y));
  for (let x = mid - 40; x <= mid + 40; x++) {
    if (coversPixel(long, x, y)) {
      xs.push(x);
    }
  }
  return [Math.min(...xs), Math.max(...xs)];
}

describe('the pixel model of a straight line (coversPixel)', () => {
  it('covers across a line the pixels of linePixels, for every width from 1 to 24 px, white or black', () => {
    for (let w = 1; w <= 24; w++) {
      for (const white of [false, true]) {
        const l = line({x: 100, y: 50}, {x: 100, y: 150}, w, white);
        const xs = [];
        for (let x = 60; x <= 140; x++) {
          if (coversPixel(l, x, 100)) {
            xs.push(x);
          }
        }
        expect([xs[0], xs[xs.length - 1]]).toEqual(linePixels(100, w));
        expect(xs).toHaveLength(w);
      }
    }
  });

  it('page 19: the black lines planned at x 921 and 969 (6 px) and x 162 (10 px) are dark at x 919..924, 967..972 and 158..167', () => {
    expect(spanOnRow(line({x: 921, y: 691}, {x: 921, y: 1262}, 6), 900)).toEqual([919, 924]);
    expect(spanOnRow(line({x: 969, y: 691}, {x: 969, y: 1262}, 6), 900)).toEqual([967, 972]);
    expect(spanOnRow(line({x: 162, y: 1862}, {x: 162, y: 1900}, 10), 1880)).toEqual([158, 167]);
    // A black line has round ends: a half circle of half its width past each end point (TASK-0100).
    const b1 = line({x: 921, y: 691}, {x: 921, y: 1262}, 6);
    const covered = [688, 689, 690, 691, 1262, 1263, 1264, 1265, 1266].filter(y => coversPixel(b1, 921, y));
    expect(covered).toEqual([689, 690, 691, 1262, 1263, 1264, 1265]);
    expect([coversPixel(b1, 919, 689), coversPixel(b1, 924, 1265)]).toEqual([false, false]);
  });

  it("page 19: the round ends of the 20 px white mark at y 694 match the screenshot's cleared pixels within one pixel", () => {
    const w1 = line({x: 934, y: 694}, {x: 956, y: 694}, 20, true);
    const first = (y: number) => {
      let x = 900;
      while (!coversPixel(w1, x, y)) {
        x++;
      }
      return x;
    };
    // The first cleared x on each row of the top border, y 688..696, read from the screenshot (threshold 128).
    const measured = [927, 926, 926, 926, 926, 926, 926, 926, 926];
    const modelled = measured.map((_, i) => first(688 + i));
    modelled.forEach((x, i) => expect(Math.abs(x - measured[i])).toBeLessThanOrEqual(1));
    expect(modelled).toEqual([927, 927, 926, 926, 925, 925, 925, 925, 925]);
  });

  it('page 19: the mark planned before this fix leaves the old border dark at x 925..926 beside the line at 919..924', () => {
    const t = template([{left: 157, right: 1732, top: 688, bottom: 696}]);
    const lines = [line({x: 934, y: 694}, {x: 956, y: 694}, 20, true), line({x: 921, y: 691}, {x: 921, y: 1262}, 6), line({x: 969, y: 691}, {x: 969, y: 1262}, 6)];
    const at = raster(t.ink, lines, {left: 900, top: 680, right: 1000, bottom: 700});
    const dark = [];
    for (let y = 688; y <= 696; y++) {
      for (let x = 925; x <= 966; x++) {
        if (at(x, y) === 0) {
          dark.push(x);
        }
      }
    }
    expect(dark.length).toBeGreaterThan(0);
    expect(Math.min(...dark)).toBe(925);
    expect(dark.filter(x => x < 940).every(x => x === 925 || x === 926)).toBe(true);
  });
});

// Page 19's panel: its upright borders at x 157..165 (9 px) and 1724..1732, so a Grid 2 across with a 48 px gap puts the
// new lines at x 921 and 969, as on the tablet. Its top border is y 688..696 (9 px); its bottom border y 1255..1262 (8 px).
const SPLIT_BANDS = box([157, 165], [688, 696], [1724, 1732], [1255, 1262]);
const SPLIT_ROWS = [
  [688, 696],
  [1255, 1262],
];

describe('Split of a template panel: the white marks clear the old border between the new lines and nothing else', () => {
  const t = template(SPLIT_BANDS);
  const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const walls = page.without(new Set());
  const split = (way: Parameters<typeof planSplit>[2], units: number, penColor: number, ink: InkPixels | null) => {
    const {change} = planSplit(walls, [select(walls, {x: 900, y: 1000})], way, {gaps: sameGaps(48), units, penColor}, {walls, changes: [], page, ink});
    return (change as LineChange).lines;
  };
  const onBorder = (y: number) => SPLIT_ROWS.some(([a, b]) => y >= a && y <= b);
  /** The pixels of the two new lines on a row, first line first, as if the lines went on past their ends. */
  const rowsOf = (lines: PlannedLine[]) => {
    const ups = lines.filter(l => !l.white && Math.abs(l.a.y - l.b.y) > 100).sort((p, q) => p.a.x + p.b.x - q.a.x - q.b.x);
    const seen = new Map<number, [number, number][]>();
    return (y: number) => {
      if (!seen.has(y)) {
        seen.set(y, [spanOnRow(ups[0], y), spanOnRow(ups[1], y)]);
      }
      return seen.get(y) as [number, number][];
    };
  };
  /** Between the two new lines on a row: past the first line's pixels and before the second's. */
  const between = (lines: PlannedLine[]) => {
    const at = rowsOf(lines);
    return (x: number, y: number) => x > at(y)[0][1] && x < at(y)[1][0];
  };
  /** Not past the far edge of either new line, as if the lines went on past their ends. */
  const notPast = (lines: PlannedLine[]) => {
    const at = rowsOf(lines);
    return (x: number, y: number) => x >= at(y)[0][0] && x <= at(y)[1][1];
  };
  const WINDOWS = [
    {left: 880, top: 670, right: 1010, bottom: 715},
    {left: 880, top: 1235, right: 1010, bottom: 1280},
  ];
  const checkSplit = (lines: PlannedLine[]) => {
    const inside = between(lines);
    const all = WINDOWS.map(win => check(t.ink, lines, win, (x, y) => onBorder(y) && inside(x, y), notPast(lines)));
    return {left: all.flatMap(r => r.left), notched: all.flatMap(r => r.notched), stray: all.flatMap(r => r.stray)};
  };

  for (const units of UNITS) {
    for (const penColor of units === 576 ? BLACKS : [0]) {
      it(`Grid 2 across, Border width ${units / 96} px, colour ${penColor}: no stub, no notch, no white past the lines`, () => {
        const lines = split({kind: 'grid', across: 2, down: 1}, units, penColor, t.ink);
        expect(checkSplit(lines)).toEqual({left: [], notched: [], stray: []});
        // The new lines' round ends run from the top border's outer pixel to the bottom border's outer pixel.
        const ups = lines.filter(l => !l.white && l.a.x === l.b.x && l.a.x > 500 && l.a.x < 1500);
        expect(ups.map(l => [linePixels(Math.min(l.a.y, l.b.y), l.widthPx)[0], linePixels(Math.max(l.a.y, l.b.y), l.widthPx)[1]])).toEqual([
          [688, 1262],
          [688, 1262],
        ]);
      });
    }
  }

  it('the narrowest gap (12 px) with the thinnest border (4 px): a mark across the border, between the lines, clears it all', () => {
    const {change} = planSplit(walls, [select(walls, {x: 900, y: 1000})], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(12), units: 384}, {walls, changes: [], page, ink: t.ink});
    const lines = (change as LineChange).lines;
    expect(checkSplit(lines)).toEqual({left: [], notched: [], stray: []});
  });

  it('with the template read to the pixel, the mark over the 9 px top border is 11 px wide with its middle on the border\'s middle, y 692.5', () => {
    const marks = split({kind: 'grid', across: 2, down: 1}, 576, 0, t.ink).filter(l => l.white);
    const top = marks.find(m => m.a.y < 1000) as PlannedLine;
    expect(top.widthPx).toBe(11);
    // An odd width lies on the middle of its pixel: the line at y 692 covers y 687..697, whose middle is 692.5.
    expect(top.a.y).toBe(692);
    expect(linePixels(top.a.y, top.widthPx)).toEqual([687, 697]);
  });

  it("without the template's pixels the mark is sized on the 4 px cells, as on page 19 (cells y 688..699, 12 px), and still notches nothing", () => {
    for (const units of UNITS) {
      const lines = split({kind: 'grid', across: 2, down: 1}, units, 0, null);
      const top = lines.find(l => l.white && l.a.y < 1000) as PlannedLine;
      expect(top.widthPx).toBeGreaterThanOrEqual(14);
      const r = checkSplit(lines);
      expect(r.notched).toEqual([]);
      expect(r.stray).toEqual([]);
    }
  });

  for (const cut of [
    {from: 0.5, to: 0.5},
    {from: 0.3, to: 0.6},
  ]) {
    for (const units of [384, 576, 2304]) {
      it(`A placed cut from ${cut.from} to ${cut.to}, Border width ${units / 96} px: no stub, no notch, no white past the lines`, () => {
        const lines = split({kind: 'tap', cuts: [{...cut, direction: 'sideBySide'}]}, units, 0, t.ink);
        const inside = between(lines);
        // A slanted cut gets a second, slanted mark beside each line, for the wedge the first mark's round end misses.
        const marks = lines.filter(l => l.white).length;
        if (cut.from === cut.to) {
          expect(marks).toBe(2);
        } else {
          expect(marks).toBeGreaterThan(2);
        }
        for (const win of [
          {left: 400, top: 670, right: 1500, bottom: 715},
          {left: 400, top: 1235, right: 1500, bottom: 1280},
        ]) {
          const r = check(t.ink, lines, win, (x, y) => onBorder(y) && inside(x, y), notPast(lines));
          expect(r).toEqual({left: [], notched: [], stray: []});
        }
      });
    }
  }
});

/**
 * TASK-0036: placed cuts both ways on page 19's template panel. The side-by-side and one-above-the-other gaps differ.
 * The pieces are planned as Grid's are, so the checks are those of Grid: every pixel of the old border inside a gap goes
 * white, every other pixel of it stays dark, and no black line runs through a gap, not even where two gaps cross.
 */
describe('Placed cuts both ways on a template border measured to the pixel (TASK-0036)', () => {
  const t = template(SPLIT_BANDS);
  const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const walls = page.without(new Set());
  const GAPS = {sideBySide: 48, stacked: 32};
  /** The panel's outer edges: the first and last pixel of its template borders. */
  const OUTER = {left: 157, top: 688, right: 1732, bottom: 1262};
  const CASES = [
    {name: 'one cut each way', across: [0.5], down: [0.5]},
    {name: 'two cuts each way', across: [0.3, 0.65], down: [0.35, 0.7]},
  ];
  for (const c of CASES) {
    for (const units of [384, 576, 2304]) {
      it(`${c.name}, Border width ${units / 96} px: no old border pixel stays in a gap, none is notched, and no black line runs through a gap`, () => {
        const way: SplitWay = {
          kind: 'tap',
          cuts: [...c.across.map(s => ({direction: 'sideBySide' as const, from: s, to: s})), ...c.down.map(s => ({direction: 'stacked' as const, from: s, to: s}))],
        };
        const panel = select(walls, {x: 900, y: 1000});
        const {change, refused} = planSplit(walls, [panel], way, {gaps: GAPS, units}, {walls, changes: [], page, ink: t.ink});
        expect(refused).toEqual([]);
        const lines = (change as LineChange).lines;
        const parts = newPanels(panelFrame(walls, panel, t.ink).rect, way, GAPS) as Rect[];
        expect(parts).toHaveLength((c.across.length + 1) * (c.down.length + 1));
        const w = units / 96;
        const blackLines = lines.filter(l => !l.white);
        /** The new black line along a piece's side: upright at x, or level at y (the pieces' edges lie on half pixels). */
        const lineAt = (level: boolean, at: number) => {
          const l = blackLines.find(k => (level ? k.a.y === k.b.y && Math.abs(k.a.y - at) <= 1 : k.a.x === k.b.x && Math.abs(k.a.x - at) <= 1));
          if (!l) {
            throw new Error('no line at ' + at);
          }
          return level ? l.a.y : l.a.x;
        };
        // The gaps as the pixels strictly between the two new lines on either side of each.
        const cols = [...new Map(parts.map(p => [p.left, p])).values()].sort((p, q) => p.left - q.left);
        const rows = [...new Map(parts.map(p => [p.top, p])).values()].sort((p, q) => p.top - q.top);
        const open = (lo: number, hi: number): [number, number] => [linePixels(lo, w)[1] + 1, linePixels(hi, w)[0] - 1];
        const colGaps = cols.slice(1).map((p, i) => open(lineAt(false, cols[i].right), lineAt(false, p.left)));
        const rowGaps = rows.slice(1).map((p, i) => open(lineAt(true, rows[i].bottom), lineAt(true, p.top)));
        expect(colGaps.map(([a, b]) => b - a + 1)).toEqual(colGaps.map(() => 48 - w));
        expect(rowGaps.map(([a, b]) => b - a + 1)).toEqual(rowGaps.map(() => 32 - w));
        // Asked about every pixel, so the pairs are not taken apart each time.
        const holds = (gaps: typeof colGaps, at: number) => {
          for (let i = 0; i < gaps.length; i++) {
            if (at >= gaps[i][0] && at <= gaps[i][1]) {
              return true;
            }
          }
          return false;
        };
        const inGap = (x: number, y: number) => holds(colGaps, x) || holds(rowGaps, y);
        const at = raster(t.ink, lines, OUTER);
        const corner = besideRoundEnd(blackLines);
        const stays: Point[] = [];
        const notched: Point[] = [];
        const through: Point[] = [];
        for (let y = OUTER.top; y <= OUTER.bottom; y++) {
          for (let x = OUTER.left; x <= OUTER.right; x++) {
            const v = at(x, y);
            if (inGap(x, y)) {
              // Inside a gap: the page shows white (a mark) or the page itself, never ink or a black line.
              if (v !== WHITE && v !== 255) {
                (t.ink.ink(x, y) ? stays : through).push({x, y});
              }
              if (blackLines.some(l => hits(l, x, y))) {
                through.push({x, y});
              }
            } else if (t.ink.ink(x, y) && v === WHITE && !corner(x, y)) {
              notched.push({x, y});
            }
          }
        }
        expect({stays, notched, through}).toEqual({stays: [], notched: [], through: []});
        // A white mark where each gap meets the old border: two per column gap, two per row gap.
        expect(lines.filter(l => l.white)).toHaveLength(2 * colGaps.length + 2 * rowGaps.length);
      });
    }
  }
});

/**
 * Page 19's merge: two template panels one above the other. The upright borders are 9 px at x 157..165 and 1826..1834, the
 * upper panel's bottom border y 1858..1866 (9 px) and the lower panel's top border y 1896..1903 (8 px). The second
 * template has 8 px upright borders at x 157..164 and 1827..1834.
 */
const MERGES = [
  {name: '9 px upright borders', left: [157, 165] as [number, number], right: [1826, 1834] as [number, number]},
  {name: '8 px upright borders', left: [157, 164] as [number, number], right: [1827, 1834] as [number, number]},
];

describe('Merge of two template panels one above the other: the white marks clear the facing borders and nothing else', () => {
  for (const m of MERGES) {
    const t = template([...box(m.left, [1400, 1408], m.right, [1858, 1866]), ...box(m.left, [1896, 1903], m.right, [2300, 2308])]);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const merge = (units: number, penColor: number, ink: InkPixels | null) => {
      const r = planMerge(walls, [select(walls, {x: 900, y: 1600}), select(walls, {x: 900, y: 2100})], {gaps: sameGaps(48), units, penColor}, {walls, changes: [], page, ink});
      if ('message' in r) {
        throw new Error(r.message);
      }
      return r.change.lines;
    };
    const inside = (x: number) => x > m.left[1] && x < m.right[0];
    const facing = (y: number) => (y >= 1858 && y <= 1866) || (y >= 1896 && y <= 1903);
    const WINDOW = {left: 140, top: 1840, right: 1850, bottom: 1920};

    for (const units of UNITS) {
      for (const penColor of units === 576 ? BLACKS : [0]) {
        it(`${m.name}, Border width ${units / 96} px, colour ${penColor}: no stub, no notch, no white past the upright borders`, () => {
          const lines = merge(units, penColor, t.ink);
          const r = check(t.ink, lines, WINDOW, (x, y) => facing(y) && inside(x), x => inside(x));
          expect(r).toEqual({left: [], notched: [], stray: []});
          // The closing lines continue the upright borders from the upper border's top pixel to the lower border's bottom pixel.
          const closers = lines.filter(l => !l.white && l.a.x === l.b.x).sort((p, q) => p.a.x - q.a.x);
          expect(closers.map(l => linePixels(l.a.x, l.widthPx))).toEqual([m.left, m.right]);
          expect(closers.map(l => [Math.min(l.a.y, l.b.y), Math.max(l.a.y, l.b.y)])).toEqual([
            [1858, 1903],
            [1858, 1903],
          ]);
        });
      }
    }

    it(`${m.name}, without the template's pixels: the marks notch no border that stays`, () => {
      for (const units of UNITS) {
        const r = check(t.ink, merge(units, 0, null), WINDOW, (x, y) => facing(y) && inside(x), x => inside(x));
        expect(r.notched).toEqual([]);
        expect(r.stray).toEqual([]);
      }
    });
  }
});

/**
 * TASK-0031: Border width "Same as template". A Grid 2 by 2 split of a template panel whose borders are 8 or 9 px wide, at
 * odd and even pixels: the upright new lines take the width of the left and right borders, the level ones that of the top
 * and bottom borders, the thinner where the two differ.
 */
const TEMPLATES = [
  // left 9 px (odd first pixel), right 8 px (even), top 9 px (even), bottom 8 px (odd): 8 px each way.
  {name: 'left 9, right 8, top 9, bottom 8', bands: box([157, 165], [688, 696], [1724, 1731], [1255, 1262]), upright: 8, level: 8},
  // left 8 px (even), right 9 px (odd), top 9 px (odd), bottom 9 px (even): 8 px upright, 9 px level.
  {name: 'left 8, right 9, top 9, bottom 9', bands: box([158, 165], [689, 697], [1723, 1731], [1254, 1262]), upright: 8, level: 9},
  // left 9 px (even), right 9 px (odd), top 8 px (odd), bottom 9 px (odd): 9 px upright, 8 px level.
  {name: 'left 9, right 9, top 8, bottom 9', bands: box([158, 166], [689, 696], [1723, 1731], [1255, 1263]), upright: 9, level: 8},
];

/** The pixels a black line covers on column x (a y span), as if the line went on past its ends. */
function spanOnColumn(l: PlannedLine, x: number): [number, number] {
  const flip = (p: Point) => ({x: p.y, y: p.x});
  return spanOnRow({...l, a: flip(l.a), b: flip(l.b)}, x);
}

describe('Border width "Same as template": a split\'s new lines are as wide as the template borders they run beside (TASK-0031)', () => {
  for (const tpl of TEMPLATES) {
    const t = template(tpl.bands);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const options = {gaps: sameGaps(48), units: 576, matchTemplate: true};
    const plan = () => planSplit(walls, [select(walls, {x: 900, y: 1000})], {kind: 'grid', across: 2, down: 2}, options, {walls, changes: [], page, ink: t.ink});

    it(`${tpl.name}: Grid 2 by 2 draws upright lines ${tpl.upright} px and level lines ${tpl.level} px wide, on whole pixels`, () => {
      const r = plan();
      expect(r.fallbackPx).toBeUndefined();
      const lines = (r.change as LineChange).lines.filter(l => !l.white);
      const ups = lines.filter(l => l.a.x === l.b.x);
      const levels = lines.filter(l => l.a.y === l.b.y);
      expect(ups.length).toBeGreaterThan(0);
      expect(levels.length).toBeGreaterThan(0);
      expect(ups.length + levels.length).toBe(lines.length);
      expect(new Set(ups.map(l => l.widthPx))).toEqual(new Set([tpl.upright]));
      expect(new Set(ups.map(l => l.units))).toEqual(new Set([tpl.upright * 96]));
      expect(new Set(levels.map(l => l.widthPx))).toEqual(new Set([tpl.level]));
      expect(new Set(levels.map(l => l.units))).toEqual(new Set([tpl.level * 96]));
      // On whole pixels: each line's ends lie on whole numbers, so linePixels gives its pixels exactly.
      expect(lines.every(l => [l.a.x, l.a.y, l.b.x, l.b.y].every(Number.isInteger))).toBe(true);
    });

    it(`${tpl.name}: the white marks leave no stub, notch no border and put no white past the new lines`, () => {
      const lines = (plan().change as LineChange).lines;
      const blacks = lines.filter(l => !l.white);
      // The two new upright lines that cross the top and bottom borders, and the two level ones that cross the sides.
      const ups = blacks.filter(l => l.a.x === l.b.x && Math.abs(l.a.x - 945) < 100).sort((p, q) => p.a.x - q.a.x);
      const levels = blacks.filter(l => l.a.y === l.b.y && Math.abs(l.a.y - 975) < 100).sort((p, q) => p.a.y - q.a.y);
      // box() gives the bands in the order left, right, top, bottom.
      const [lb, rb, tb, bb] = tpl.bands;
      const across = [
        {lo: tb.top, hi: tb.bottom}, // the top border's rows
        {lo: bb.top, hi: bb.bottom},
      ];
      const sides = [
        {lo: lb.left, hi: lb.right}, // the left border's columns
        {lo: rb.left, hi: rb.right},
      ];
      // Each pair as two lines across the whole page, so their pixels are known on every row or column of a window.
      const tall = (l: PlannedLine): PlannedLine => ({...l, a: {x: l.a.x, y: 0}, b: {x: l.a.x, y: PAGE.height}});
      const wide = (l: PlannedLine): PlannedLine => ({...l, a: {x: 0, y: l.a.y}, b: {x: PAGE.width, y: l.a.y}});
      const first = tall(ups[0]);
      const second = tall(ups.find(l => l.a.x > ups[0].a.x + 10) as PlannedLine);
      const upper = wide(levels[0]);
      const lower = wide(levels.find(l => l.a.y > levels[0].a.y + 10) as PlannedLine);
      for (const rows of across) {
        const win = {left: first.a.x - 30, top: rows.lo - 18, right: second.a.x + 30, bottom: rows.hi + 18};
        const go = (x: number, y: number) => y >= rows.lo && y <= rows.hi && x > spanOnRow(first, y)[1] && x < spanOnRow(second, y)[0];
        const allowed = (x: number, y: number) => x >= spanOnRow(first, y)[0] && x <= spanOnRow(second, y)[1];
        expect(check(t.ink, lines, win, go, allowed)).toEqual({left: [], notched: [], stray: []});
      }
      for (const cols of sides) {
        const win = {left: cols.lo - 18, top: upper.a.y - 30, right: cols.hi + 18, bottom: lower.a.y + 30};
        const go = (x: number, y: number) => x >= cols.lo && x <= cols.hi && y > spanOnColumn(upper, x)[1] && y < spanOnColumn(lower, x)[0];
        const allowed = (x: number, y: number) => y >= spanOnColumn(upper, x)[0] && y <= spanOnColumn(lower, x)[1];
        expect(check(t.ink, lines, win, go, allowed)).toEqual({left: [], notched: [], stray: []});
      }
    });
  }

  it('a panel with only cell-measured borders (no template pixels): the lines take Border width\'s fallback, 6 px, and the plan says so', () => {
    const t = template(TEMPLATES[0].bands);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const r = planSplit(walls, [select(walls, {x: 900, y: 1000})], {kind: 'grid', across: 2, down: 2}, {gaps: sameGaps(48), units: 576, matchTemplate: true}, {walls, changes: [], page, ink: null});
    expect(r.fallbackPx).toBe(6);
    const lines = (r.change as LineChange).lines.filter(l => !l.white);
    expect(new Set(lines.map(l => l.units))).toEqual(new Set([576]));
  });

  it('without the choice, the same split keeps Border width for every line and states no fallback', () => {
    const t = template(TEMPLATES[1].bands);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const r = planSplit(walls, [select(walls, {x: 900, y: 1000})], {kind: 'grid', across: 2, down: 2}, {gaps: sameGaps(48), units: 384}, {walls, changes: [], page, ink: t.ink});
    expect(r.fallbackPx).toBeUndefined();
    expect(new Set((r.change as LineChange).lines.filter(l => !l.white).map(l => l.units))).toEqual(new Set([384]));
  });

  it('a placed cut with the choice: it takes the upright borders\' width, and its marks pass the same checks', () => {
    const tpl = TEMPLATES[1];
    const t = template(tpl.bands);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const r = planSplit(walls, [select(walls, {x: 900, y: 1000})], {kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.5, to: 0.5}]}, {gaps: sameGaps(48), units: 576, matchTemplate: true}, {walls, changes: [], page, ink: t.ink});
    const lines = (r.change as LineChange).lines;
    const ups = lines.filter(l => !l.white && l.a.x === l.b.x && l.a.x > 500 && l.a.x < 1500).sort((p, q) => p.a.x - q.a.x);
    expect(ups.map(l => l.widthPx)).toEqual([tpl.upright, tpl.upright]);
    const [, , tb, bb] = tpl.bands;
    for (const rows of [tb, bb]) {
      const win = {left: ups[0].a.x - 30, top: rows.top - 18, right: ups[1].a.x + 30, bottom: rows.bottom + 18};
      const go = (x: number, y: number) => y >= rows.top && y <= rows.bottom && x > spanOnRow(ups[0], y)[1] && x < spanOnRow(ups[1], y)[0];
      const allowed = (x: number, y: number) => x >= spanOnRow(ups[0], y)[0] && x <= spanOnRow(ups[1], y)[1];
      expect(check(t.ink, lines, win, go, allowed)).toEqual({left: [], notched: [], stray: []});
    }
  });
});

/**
 * TASK-0037: a panel with a slanted side, split again. Page 19's template panel is first cut by a slanted cut; its
 * left half then has the template's top, left and bottom borders and this plugin's slanted line on the right. The page
 * after Draw is drawn pixel by pixel in the order Draw puts the lines in (`plannedLines`): change by change, white marks
 * before black lines, and a line a later change takes away left out.
 */
describe('Split of a panel with a slanted side, pixel by pixel (TASK-0037)', () => {
  const t = template(SPLIT_BANDS);
  const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const walls = page.without(new Set());
  const ctx = (changes: LineChange[]) => ({walls, changes, page, ink: t.ink});
  const first = planSplit(walls, [select(walls, {x: 900, y: 1000})], {kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.4, to: 0.6}]}, {gaps: sameGaps(48), units: 576}, ctx([])).change as LineChange;
  const after = wallsWithPlan(walls, [first], page);
  /** The slanted line on the left of the first cut: the left half's right side. */
  const side = first.lines.filter(l => !l.white && l.a.x !== l.b.x).sort((p, q) => p.a.x - q.a.x)[0];
  const longer = (l: PlannedLine): PlannedLine => {
    const len = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y);
    const u = {x: (l.b.x - l.a.x) / len, y: (l.b.y - l.a.y) / len};
    return {...l, a: {x: l.a.x - u.x * 400, y: l.a.y - u.y * 400}, b: {x: l.b.x + u.x * 400, y: l.b.y + u.y * 400}};
  };
  /**
   * The pixels past the outer edge of a slanted line `l` as if it went on past its ends: not covered by it, and on its far
   * side from the left half, toward the first cut's gap.
   */
  /** The other slanted line of the first cut, and the page point on row y half way between the two. */
  const otherSide = first.lines.filter(l => !l.white && l.a.x !== l.b.x).sort((p, q) => p.a.x - q.a.x)[1];
  const gapPoint = (y: number): Point => {
    const x = (l: PlannedLine) => l.a.x + ((l.b.x - l.a.x) * (y - l.a.y)) / (l.b.y - l.a.y);
    return {x: Math.round((x(side) + x(otherSide)) / 2), y};
  };
  const pastOuterEdge = (l: PlannedLine) => {
    const long = longer(l);
    return (x: number, y: number) => !hits(long, x, y) && (l.b.x - l.a.x) * (y - l.a.y) - (l.b.y - l.a.y) * (x - l.a.x) < 0;
  };
  /** The page in a window after Draw, the lines in Draw's order. Pixel values 0..255; 255 is the page. */
  const drawn = (lines: PlannedLine[], win: Rect) => {
    const w = win.right - win.left + 1;
    const px = new Uint8Array(w * (win.bottom - win.top + 1)).fill(255);
    for (let y = win.top; y <= win.bottom; y++) {
      for (let x = win.left; x <= win.right; x++) {
        if (t.ink.ink(x, y)) {
          px[(y - win.top) * w + x - win.left] = 0;
        }
      }
    }
    for (const l of lines) {
      const x0 = Math.max(win.left, Math.floor(Math.min(l.a.x, l.b.x) - l.widthPx - 2));
      const x1 = Math.min(win.right, Math.ceil(Math.max(l.a.x, l.b.x) + l.widthPx + 2));
      const y0 = Math.max(win.top, Math.floor(Math.min(l.a.y, l.b.y) - l.widthPx - 2));
      const y1 = Math.min(win.bottom, Math.ceil(Math.max(l.a.y, l.b.y) + l.widthPx + 2));
      paintHits(l, x0, x1, y0, y1, (x, y) => (px[(y - win.top) * w + x - win.left] = l.penColor));
    }
    return (x: number, y: number) => px[(y - win.top) * w + x - win.left];
  };
  /** The page pixels reached from `start` through paper and white, never through ink, inside the window. */
  const reach = (at: (x: number, y: number) => number, win: Rect, start: Point) => {
    const w = win.right - win.left + 1;
    const seen = new Uint8Array(w * (win.bottom - win.top + 1));
    const todo: Point[] = [start];
    seen[(start.y - win.top) * w + start.x - win.left] = 1;
    while (todo.length) {
      const p = todo.pop() as Point;
      for (const q of [{x: p.x + 1, y: p.y}, {x: p.x - 1, y: p.y}, {x: p.x, y: p.y + 1}, {x: p.x, y: p.y - 1}]) {
        if (q.x < win.left || q.x > win.right || q.y < win.top || q.y > win.bottom) {
          continue;
        }
        const k = (q.y - win.top) * w + q.x - win.left;
        if (!seen[k] && at(q.x, q.y) >= WHITE) {
          seen[k] = 1;
          todo.push(q);
        }
      }
    }
    return (p: Point) => seen[(p.y - win.top) * w + p.x - win.left] === 1;
  };
  const split = (way: SplitWay, units: number) => {
    const {change, refused, slanted} = planSplit(after, [select(after, {x: 400, y: 1000})], way, {gaps: sameGaps(48), units}, ctx([first]));
    expect(refused).toEqual([]);
    expect(slanted).toBe(1);
    return change as LineChange;
  };
  /** Where a line that is not level crosses row y. */
  const xOn = (l: PlannedLine, y: number) => l.a.x + ((l.b.x - l.a.x) * (y - l.a.y)) / (l.b.y - l.a.y);
  const WIN: Rect = {left: 140, top: 670, right: 1300, bottom: 1280};

  it('the first cut leaves a left half with four straight sides, the slanted one this plugin\'s line', () => {
    expect(side.a.y).toBeLessThan(side.b.y);
    expect(side.b.x - side.a.x).toBeGreaterThan(200);
    const left = select(after, {x: 400, y: 1000});
    expect(planSplit(after, [left], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units: 576}, ctx([first])).refused).toEqual([]);
  });

  for (const units of [384, 576, 2304]) {
    it(`a level cut, Border width ${units / 96} px: no white crack where it meets the slanted side, no black past the slanted side's outer edge, and the template border in the gap cleared`, () => {
      const second = split({kind: 'tap', cuts: [{direction: 'stacked', from: 0.5, to: 0.5}]}, units);
      // The slanted side is this plugin's line: it is taken away and drawn again in two pieces, with no white mark over it.
      expect(second.removes).toEqual([expect.objectContaining({kind: 'planned', a: side.a, b: side.b})]);
      const level = second.lines.filter(l => !l.white && l.a.y === l.b.y);
      expect(level).toHaveLength(2);
      const [upper, lower] = level.sort((p, q) => p.a.y - q.a.y);
      // The slanted side is drawn again in two pieces on the old line, in the Border width.
      const pieces = second.lines.filter(l => !l.white && l.a.x !== l.b.x && l.a.y !== l.b.y);
      expect(pieces).toHaveLength(2);
      for (const p of pieces) {
        expect(p.widthPx).toBe(units / 96);
        for (const end of [p.a, p.b]) {
          expect(Math.abs((side.b.x - side.a.x) * (end.y - side.a.y) - (side.b.y - side.a.y) * (end.x - side.a.x)) / Math.hypot(side.b.x - side.a.x, side.b.y - side.a.y)).toBeLessThan(0.75);
        }
      }
      // No black pixel of the cut lies past the outer edge of the slanted side as drawn again.
      const pastSide = pastOuterEdge(pieces[0]);
      const past: Point[] = [];
      for (const l of level) {
        for (let y = Math.floor(l.a.y - l.widthPx); y <= l.a.y + l.widthPx; y++) {
          for (let x = 140; x <= 1300; x++) {
            if (hits(l, x, y) && pastSide(x, y)) {
              past.push({x, y});
            }
          }
        }
      }
      expect(past).toEqual([]);
      // No white crack: the paper inside each new panel is closed off from the gap between them and from the first cut's gap.
      const lines = plannedLines([first, second]);
      const at = drawn(lines, WIN);
      const gapMiddle = {x: 400, y: Math.round((upper.a.y + lower.a.y) / 2)};
      const firstGap = gapPoint(800);
      expect(at(firstGap.x, firstGap.y)).toBe(255);
      for (const inside of [{x: 400, y: 800}, {x: 400, y: 1180}]) {
        const seen = reach(at, WIN, inside);
        expect([seen(gapMiddle), seen(firstGap)]).toEqual([false, false]);
      }
      // The gap itself opens into the first cut's gap: no black line closes it at the slanted side.
      expect(reach(at, WIN, gapMiddle)(firstGap)).toBe(true);
      // Where the gap meets the template's left border, every pixel of that border between the two lines is white, and no
      // other pixel of the template's ink is white.
      const [u0] = linePixels(upper.a.y, upper.widthPx);
      const [, l1] = linePixels(lower.a.y, lower.widthPx);
      const inGap = (y: number) => y > linePixels(upper.a.y, upper.widthPx)[1] && y < linePixels(lower.a.y, lower.widthPx)[0];
      const r = check(t.ink, second.lines, {left: 140, top: u0 - 30, right: 200, bottom: l1 + 30}, (x, y) => x <= 165 && inGap(y), (x, y) => y >= u0 && y <= l1);
      expect(r).toEqual({left: [], notched: [], stray: []});
    });

    it(`Grid 2 across, Border width ${units / 96} px: the new cut clears the template's top and bottom borders between its lines and notches nothing`, () => {
      const second = split({kind: 'grid', across: 2, down: 1}, units);
      const cut = second.lines.filter(l => !l.white && l.a.x !== l.b.x && Math.max(l.a.x, l.b.x) < Math.min(side.a.x, side.b.x) - 10).sort((p, q) => p.a.x - q.a.x);
      expect(cut).toHaveLength(2);
      const [p, q] = cut;
      const between = (x: number, y: number) => x > spanOnRow(p, y)[1] && x < spanOnRow(q, y)[0];
      const notPast = (x: number, y: number) => x >= spanOnRow(p, y)[0] && x <= spanOnRow(q, y)[1];
      for (const [top, bottom] of SPLIT_ROWS) {
        const y = (top + bottom) / 2;
        const x = Math.round((xOn(p, y) + xOn(q, y)) / 2);
        const win = {left: x - 80, top: top - 20, right: x + 80, bottom: bottom + 20};
        const r = check(t.ink, second.lines, win, (px, py) => py >= top && py <= bottom && between(px, py), notPast);
        // The narrow mark's round end (TASK-0124) takes up to 5 pixels of the old border at one corner beside a slanted
        // line 24 px wide; no other width does.
        expect({left: r.left, stray: r.stray}).toEqual({left: [], stray: []});
        expect(r.notched.length).toBeLessThanOrEqual(units === 2304 ? 5 : 0);
      }
      // Each new panel is closed: its paper does not reach the gap of the new cut or the first cut's gap.
      const at = drawn(plannedLines([first, second]), WIN);
      const gap = {x: Math.round((xOn(p, 1000) + xOn(q, 1000)) / 2), y: 1000};
      const firstGap = gapPoint(800);
      for (const inside of [{x: Math.round(xOn(p, 1000)) - 60, y: 1000}, {x: Math.round(xOn(q, 1000)) + 60, y: 1000}]) {
        const seen = reach(at, WIN, inside);
        expect([seen(gap), seen(firstGap)]).toEqual([false, false]);
      }
    });
  }
});

describe('A line snaps in line with the gap of the panels beside it, pixel by pixel (TASK-0038)', () => {
  // Two template panels on top with a gap between their 9 px borders at x 932..940 and 980..988 (middle x 960), and one
  // wide panel below them from x 157 to 1843, whose middle is x 1000.
  const BANDS = [
    ...box([157, 165], [157, 165], [932, 940], [1000, 1008]),
    ...box([980, 988], [157, 165], [1835, 1843], [1000, 1008]),
    ...box([157, 165], [1048, 1056], [1835, 1843], [2400, 2408]),
  ];
  const t = template(BANDS);
  const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const walls = page.without(new Set());
  const ctx = {walls, changes: [], page, ink: t.ink};
  const OPTIONS = {gaps: sameGaps(48), units: 576, matchTemplate: true};

  it('a line put at x 950 lands on x 960, and its black lines cover the same pixel columns as the borders of the gap above', () => {
    const panel = select(walls, {x: 1000, y: 1700});
    const cs = splitShape(walls, panel, ctx);
    const targets = snapTargets(walls, cs, 'sideBySide', ctx);
    // A 9 px line on x 936 covers x 932..940 and one on x 984 covers 980..988, so the line between them lies on x 960.
    expect(targets.find(g => g.kind === 'gap')?.at).toBe(960);
    const s = snapLine({direction: 'sideBySide', a: {x: 950, y: 1048}, b: {x: 950, y: 2408}}, targets);
    expect(s?.snapped).toBe('gap');
    expect([s?.line.a.x, s?.line.b.x]).toEqual([960, 960]);
    const {change} = planPageLine(walls, [panel], s?.line as PageLine, OPTIONS, ctx);
    const upright = (change as LineChange).lines.filter(l => !l.white && l.a.x === l.b.x && l.a.x > 200 && l.a.x < 1800);
    expect(upright).toHaveLength(2);
    // On a row in the middle of the new panels, the pixels the two new lines cover are the columns of the borders above.
    const columns = (y: number) => {
      const xs: number[] = [];
      for (let x = 900; x <= 1020; x++) {
        if (upright.some(l => coversPixel(l, x, y))) {
          xs.push(x);
        }
      }
      return xs;
    };
    const above: number[] = [];
    for (let x = 900; x <= 1020; x++) {
      if (t.ink.ink(x, 600)) {
        above.push(x);
      }
    }
    expect(above).toEqual([...range(932, 940), ...range(980, 988)]);
    expect(columns(1700)).toEqual(above);
  });

  it('a line put near that gap (TASK-0140) lands so that its black lines cover the same pixel columns as the gap\'s two borders', () => {
    const panel = select(walls, {x: 1000, y: 1700});
    const targets = lineSnapTargets(walls, [panel], {direction: 'sideBySide', a: {x: 900, y: 1048}, b: {x: 900, y: 2408}}, 48, ctx);
    // The gap between the borders on x 932..940 and 980..988 has its middle on x 960.
    expect(targets.filter(b => b.kind === 'gap').map(b => b.at)).toContain(960);
    const s = snapLine({direction: 'sideBySide', a: {x: 920, y: 1048}, b: {x: 920, y: 2408}}, targets);
    expect([s?.snapped, s?.line.a.x]).toEqual(['gap', 960]);
    const {change} = planPageLine(walls, [panel], s?.line as PageLine, OPTIONS, ctx);
    const upright = (change as LineChange).lines.filter(l => !l.white && l.a.x === l.b.x && l.a.x > 200 && l.a.x < 1800);
    const covered = [];
    for (let x = 860; x <= 1020; x++) {
      if (upright.some(l => coversPixel(l, x, 1700))) {
        covered.push(x);
      }
    }
    expect(covered).toEqual([...range(932, 940), ...range(980, 988)]);
  });
});

describe('Remove of a template panel in a row of three covers its four borders in white, pixel by pixel (TASK-0039)', () => {
  // Three template panels in a row on page 19's numbers: 9 px borders, the top at y 688..696, the bottom at y 1255..1262,
  // 48 px gaps between the panels at x 661..708 and x 1173..1220.
  const LEFT = box([157, 165], [688, 696], [652, 660], [1255, 1262]);
  const MIDDLE = box([709, 717], [688, 696], [1164, 1172], [1255, 1262]);
  const RIGHT = box([1221, 1229], [688, 696], [1724, 1732], [1255, 1262]);
  const inBand = (bands: Rect[], x: number, y: number) => bands.some(b => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom);
  const WIN: Rect = {left: 140, top: 670, right: 1750, bottom: 1280};
  const LAYOUTS: {name: string; bands: Rect[]}[] = [
    {name: 'three boxes', bands: [...LEFT, ...MIDDLE, ...RIGHT]},
    // The top and bottom borders run across the whole row, through the gaps.
    {
      name: 'top and bottom borders running across the row',
      bands: [...LEFT, ...MIDDLE, ...RIGHT, {left: 157, right: 1732, top: 688, bottom: 696}, {left: 157, right: 1732, top: 1255, bottom: 1262}],
    },
  ];
  for (const layout of LAYOUTS) {
    it(`${layout.name}: the middle panel's borders turn white, the neighbours' stay black, and no stub is left in the gaps`, () => {
      const t = template(layout.bands);
      const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
      const walls = page.without(new Set());
      const ctx = {walls, changes: [], page, ink: t.ink};
      const r = planRemove(walls, [select(walls, {x: 940, y: 1000})], 'selected', ctx);
      expect(r.message).toBe('');
      const change = r.change as LineChange;
      expect(change.lines.filter(l => !l.white)).toEqual([]);
      expect(change.removes).toBeUndefined();
      const at = raster(t.ink, change.lines, WIN);
      const bad = {notWhite: [] as Point[], neighbourWhite: [] as Point[], stub: [] as Point[]};
      for (let y = WIN.top; y <= WIN.bottom; y++) {
        for (let x = WIN.left; x <= WIN.right; x++) {
          const v = at(x, y);
          const neighbour = inBand([...LEFT, ...RIGHT], x, y);
          if (inBand(MIDDLE, x, y) && v !== WHITE) {
            bad.notWhite.push({x, y});
          }
          if (neighbour && v === WHITE) {
            bad.neighbourWhite.push({x, y});
          }
          const gap = (x >= 661 && x <= 708) || (x >= 1173 && x <= 1220);
          if (gap && v === 0) {
            bad.stub.push({x, y});
          }
        }
      }
      expect({notWhite: bad.notWhite.slice(0, 5), neighbourWhite: bad.neighbourWhite.slice(0, 5), stub: bad.stub.slice(0, 5)}).toEqual({notWhite: [], neighbourWhite: [], stub: []});
    });
  }
});

describe('Border style on a template panel: a 9 px border becomes a 4 px dark grey line, pixel by pixel (TASK-0040)', () => {
  const t = template(SPLIT_BANDS);
  const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const walls = page.without(new Set());
  const ctx = {walls, changes: [], page, ink: t.ink};
  const DARK_GREY = 157;
  const WIN: Rect = {left: 130, top: 660, right: 1760, bottom: 1290};

  it('no black pixel of the old border is left, and the four corners are closed', () => {
    const r = planStyle(walls, [select(walls, {x: 900, y: 1000})], {units: 384, penColor: DARK_GREY}, ctx);
    expect(r.message).toBe('');
    const lines = (r.change as LineChange).lines;
    const news = lines.filter(l => !l.white);
    expect(news.map(l => [l.widthPx, l.penColor])).toEqual(Array(4).fill([4, DARK_GREY]));
    const at = raster(t.ink, lines, WIN);
    const black: Point[] = [];
    for (let y = WIN.top; y <= WIN.bottom; y++) {
      for (let x = WIN.left; x <= WIN.right; x++) {
        if (at(x, y) === 0) {
          black.push({x, y});
        }
      }
    }
    expect(black.slice(0, 5)).toEqual([]);
    // Each new line lies inside the old border it replaces: 4 px on the border's middle pixels.
    const upright = news.filter(l => l.a.x === l.b.x).map(l => linePixels(l.a.x, 4));
    const level = news.filter(l => l.a.y === l.b.y).map(l => linePixels(l.a.y, 4));
    expect(upright.sort((p, q) => p[0] - q[0])).toEqual([
      [160, 163],
      [1727, 1730],
    ]);
    expect(level.sort((p, q) => p[0] - q[0])).toEqual([
      [691, 694],
      [1257, 1260],
    ]);
    // At each corner, the square where an upright and a level new line meet is all dark grey, and so are the pixels
    // next to it along both lines: no white pixel between two new lines.
    // Only the pixels beside a round end may be white: the corner is a little rounded (TASK-0100).
    const rounded = besideRoundEnd(news);
    for (const [x0, x1] of upright) {
      for (const [y0, y1] of level) {
        for (let y = y0 - 4; y <= y1 + 4; y++) {
          for (let x = x0 - 4; x <= x1 + 4; x++) {
            const onUpright = x >= x0 && x <= x1 && y >= level[0][0] && y <= level[1][1];
            const onLevel = y >= y0 && y <= y1 && x >= upright[0][0] && x <= upright[1][1];
            if ((onUpright || onLevel) && !(rounded(x, y) && at(x, y) !== 0)) {
              expect([x, y, at(x, y)]).toEqual([x, y, DARK_GREY]);
            }
          }
        }
      }
    }
  });
});

function range(a: number, b: number): number[] {
  return Array.from({length: b - a + 1}, (_, i) => a + i);
}

describe('Move border on page 19: the gap between two template panels moves, pixel by pixel (TASK-0041)', () => {
  const LEFT = box([157, 165], [688, 696], [652, 660], [1255, 1262]);
  const MIDDLE = box([709, 717], [688, 696], [1164, 1172], [1255, 1262]);
  const RIGHT = box([1221, 1229], [688, 696], [1724, 1732], [1255, 1262]);
  const TOP_ROW: Rect = {left: 157, right: 1732, top: 688, bottom: 696};
  const BOTTOM_ROW: Rect = {left: 157, right: 1732, top: 1255, bottom: 1262};
  const WIN: Rect = {left: 100, top: 660, right: 1760, bottom: 1290};
  const inBand = (bands: Rect[], x: number, y: number) => bands.some(b => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom);
  /**
   * The pixels of the page after Draw that differ from a template of exactly the expected bands: black where none should be,
   * or not black where one should. The corner of two new lines is rounded (TASK-0100), so the pixels beside their round ends
   * are not counted.
   */
  function differences(bands: Rect[], lines: PlannedLine[], ink: InkPixels) {
    const at = raster(ink, lines, WIN);
    const rounded = besideRoundEnd(lines.filter(l => !l.white), 4);
    const extra: Point[] = [];
    const missing: Point[] = [];
    for (let y = WIN.top; y <= WIN.bottom; y++) {
      for (let x = WIN.left; x <= WIN.right; x++) {
        const want = inBand(bands, x, y);
        if (want && at(x, y) !== 0 && !rounded(x, y)) {
          missing.push({x, y});
        }
        if (!want && at(x, y) === 0) {
          extra.push({x, y});
        }
      }
    }
    return {extra: extra.slice(0, 5), missing: missing.slice(0, 5), counts: [extra.length, missing.length]};
  }
  const NONE = {extra: [], missing: [], counts: [0, 0]};
  function planOn(bands: Rect[], p: Point, side: 'top' | 'left' | 'bottom' | 'right', d: number) {
    const t = template(bands);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const ctx = {walls, changes: [], page, ink: t.ink};
    return {t, r: planMoveBorder(walls, [select(walls, p)], side, d, ctx, PAGE)};
  }

  it('the gap between the left and middle panels moved 40 px right: the page is exactly that of a template with the gap there', () => {
    const {t, r} = planOn([...LEFT, ...MIDDLE, ...RIGHT], {x: 400, y: 1000}, 'right', 40);
    expect(r.message).toBe('');
    const lines = (r.change as LineChange).lines;
    // Two white marks over the old facing borders and two over the middle panel's top and bottom, which get shorter.
    expect(lines.filter(l => l.white).length).toBeGreaterThanOrEqual(4);
    const want = [...box([157, 165], [688, 696], [692, 700], [1255, 1262]), ...box([749, 757], [688, 696], [1164, 1172], [1255, 1262]), ...RIGHT];
    expect(differences(want, lines, t.ink)).toEqual(NONE);
  });

  it('the same gap moved 40 px left, from the middle panel: the left panel gets shorter and the middle one longer', () => {
    const {t, r} = planOn([...LEFT, ...MIDDLE, ...RIGHT], {x: 940, y: 1000}, 'left', -40);
    expect(r.message).toBe('');
    const want = [...box([157, 165], [688, 696], [612, 620], [1255, 1262]), ...box([669, 677], [688, 696], [1164, 1172], [1255, 1262]), ...RIGHT];
    expect(differences(want, (r.change as LineChange).lines, t.ink)).toEqual(NONE);
  });

  it('with the top and bottom borders running across the row, they stay and only the facing borders move', () => {
    const bands = [...LEFT, ...MIDDLE, ...RIGHT, TOP_ROW, BOTTOM_ROW];
    const {t, r} = planOn(bands, {x: 400, y: 1000}, 'right', 40);
    expect(r.message).toBe('');
    const want = [...box([157, 165], [688, 696], [692, 700], [1255, 1262]), ...box([749, 757], [688, 696], [1164, 1172], [1255, 1262]), ...RIGHT, TOP_ROW, BOTTOM_ROW];
    expect(differences(want, (r.change as LineChange).lines, t.ink)).toEqual(NONE);
  });

  it("a side facing the margin moves alone: the left panel's left border 40 px out and 40 px in", () => {
    for (const d of [-40, 40]) {
      const {t, r} = planOn([...LEFT, ...MIDDLE, ...RIGHT], {x: 400, y: 1000}, 'left', d);
      expect(r.message).toBe('');
      const want = [...box([157 + d, 165 + d], [688, 696], [652, 660], [1255, 1262]), ...MIDDLE, ...RIGHT];
      expect([d, differences(want, (r.change as LineChange).lines, t.ink)]).toEqual([d, NONE]);
    }
  });

  it('the top of the middle panel, facing the margin, moves 40 px up alone', () => {
    const {t, r} = planOn([...LEFT, ...MIDDLE, ...RIGHT], {x: 940, y: 1000}, 'top', -40);
    expect(r.message).toBe('');
    const want = [...LEFT, ...box([709, 717], [648, 656], [1164, 1172], [1255, 1262]), ...RIGHT];
    expect(differences(want, (r.change as LineChange).lines, t.ink)).toEqual(NONE);
  });
});

describe('A panel beside this one that shares its border keeps its own top and bottom, pixel by pixel (TASK-0060)', () => {
  // Two panels with one upright border between them and no gap; one top and one bottom border run on across both.
  const ROWS: [number, number][] = [
    [688, 696],
    [1255, 1263],
  ];
  const UPRIGHTS: [number, number][] = [
    [157, 165],
    [652, 660],
    [1164, 1172],
  ];
  const WIN: Rect = {left: 0, top: 0, right: 1300, bottom: 1400};
  const FIRST: Point = {x: 400, y: 1000};
  const SECOND: Point = {x: 900, y: 1000};
  const upright = ([left, right]: [number, number], top: number, bottom: number): Rect => ({left, right, top, bottom});
  const level = ([top, bottom]: [number, number], left: number, right: number): Rect => ({left, right, top, bottom});
  const uprights = UPRIGHTS.map(x => upright(x, 688, 1263));
  const all = [...uprights, ...ROWS.map(y => level(y, 157, 1172))];

  for (const user of [false, true]) {
    const t = template(user ? uprights : all);
    const shown = template(all).ink;
    const rows = ROWS.map(([y0, y1]) => line({x: 157, y: (y0 + y1) / 2}, {x: 1172, y: (y0 + y1) / 2}, 9));
    const elements: ReadElement[] = user ? rows.map((l, i) => ({ref: i, el: {layerNum: 1, numInPage: i, userData: '', geometry: {points: [l.a, l.b], penColor: 0, penWidth: 864}}, points: [l.a, l.b], white: false, order: i, straight: true, widthPx: 9})) : [];
    const page = pageLinesFor(t.walls4, PAGE, elements, new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const ctx = {walls, changes: [], page, ink: t.ink};
    const who = user ? 'of the user' : 'of the template';
    const planned = (r: {change: LineChange | null; message: string}) => {
      expect(['', SHARED_SIDE_STYLE_MESSAGE]).toContain(r.message);
      return (r.change as LineChange).lines;
    };
    /** How many pixels are black and should not be, and how many are not and should be. */
    const differs = (lines: PlannedLine[], want: Rect[]) => {
      const inOne = (list: Rect[], x: number, y: number) => list.some(b => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom);
      const at = raster(shown, lines, WIN);
      const out = {extra: 0, missing: 0};
      for (let y = WIN.top; y <= WIN.bottom; y++) {
        for (let x = WIN.left; x <= WIN.right; x++) {
          const black = inOne(want, x, y);
          out.extra += !black && at(x, y) === 0 ? 1 : 0;
          out.missing += black && at(x, y) !== 0 ? 1 : 0;
        }
      }
      return out;
    };
    const second = [upright(UPRIGHTS[1], 688, 1263), upright(UPRIGHTS[2], 688, 1263), ...ROWS.map(y => level(y, 652, 1172))];

    it(`Move border, the top border ${who}: the first panel gets smaller and the page is exactly that panel beside the untouched one`, () => {
      for (const [side, d] of [['top', 40], ['bottom', -40]] as const) {
        const [top, bottom] = side === 'top' ? [728, 1263] : [688, 1223];
        const want = [...second, upright(UPRIGHTS[0], top, bottom), level([top, top + 8], 157, 660), level([bottom - 8, bottom], 157, 660)];
        expect([side, differs(planned(planMoveBorder(walls, [select(walls, FIRST)], side, d, ctx, PAGE)), want)]).toEqual([side, {extra: 0, missing: 0}]);
      }
    });

    it(`To page edge, the top border ${who}: only the first panel's part of it goes`, () => {
      const want = [...second, upright(UPRIGHTS[0], 0, 1263), upright(UPRIGHTS[1], 0, 1263), level(ROWS[1], 157, 660)];
      expect(differs(planned(planToEdge(walls, [select(walls, FIRST)], 'top', ctx, PAGE)), want)).toEqual({extra: 0, missing: 0});
    });

    it(`Border style on one panel, the top border ${who}: the other panel's part keeps every pixel and both panels stay closed`, () => {
      for (const units of [384, 2304]) {
        const at = raster(shown, planned(planStyle(walls, [select(walls, FIRST)], {units, penColor: 0}, ctx)), WIN);
        let missing = 0;
        for (const [y0, y1] of ROWS) {
          for (let y = y0; y <= y1; y++) {
            for (let x = 661; x <= 1172; x++) {
              missing += at(x, y) === 0 ? 0 : 1;
            }
          }
        }
        expect(missing).toBe(0);
        const w = WIN.right + 1;
        const black = {cols: w, rows: WIN.bottom + 1, cell: 1, cells: Uint8Array.from({length: w * (WIN.bottom + 1)}, (_, i) => (at(i % w, Math.floor(i / w)) === 0 ? 1 : 0))};
        const inside = (p: Point) => floodFill(black, {col: p.x, row: p.y}).cells;
        expect([inside(FIRST)[0], inside(SECOND)[0], inside(FIRST)[SECOND.y * w + SECOND.x]]).toEqual([0, 0, 0]);
      }
    });
  }
});

describe('Move border and To page edge on lines of this plugin, pixel by pixel (TASK-0041, TASK-0042)', () => {
  // Two panels of this plugin's 6 px lines with a 48 px gap between the lines' middles, and the page as Draw leaves it:
  // the lines not taken away, then the white marks, then the new black lines.
  const A: Rect = {left: 300, top: 700, right: 800, bottom: 1300};
  const B: Rect = {left: 848, top: 700, right: 1400, bottom: 1300};
  const WIN: Rect = {left: 200, top: 600, right: 1500, bottom: 1400};
  const sides = (r: Rect): [Point, Point][] => [
    [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
    [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
    [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
    [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
  ];
  const elements = (rects: Rect[]): ReadElement[] =>
    rects.flatMap((r, k) =>
      sides(r).map(([a, b], i) => {
        const ref = k * 4 + i;
        return {ref, el: {layerNum: 1, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 576}}, points: [a, b], white: false, order: ref, straight: true, widthPx: 6};
      }),
    );
  const blackSet = (lines: PlannedLine[]) => {
    const at = raster(inkPixelsFromGrid({cols: PAGE.width, rows: PAGE.height, cell: 1, cells: new Uint8Array(PAGE.width * PAGE.height)}), lines, WIN);
    const out = new Set<string>();
    for (let y = WIN.top; y <= WIN.bottom; y++) {
      for (let x = WIN.left; x <= WIN.right; x++) {
        if (at(x, y) === 0) {
          out.add(x + ',' + y);
        }
      }
    }
    return out;
  };
  const diff = (got: Set<string>, want: Set<string>) => ({extra: [...got].filter(p => !want.has(p)).slice(0, 5), missing: [...want].filter(p => !got.has(p)).slice(0, 5)});
  function after(rects: Rect[], p: Point, side: 'top' | 'left' | 'bottom' | 'right', d: number | 'edge') {
    const els = elements(rects);
    const page = pageLinesFor(null, PAGE, els, new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const ctx = {walls, changes: [], page};
    const r = d === 'edge' ? planToEdge(walls, [select(walls, p)], side, ctx, PAGE) : planMoveBorder(walls, [select(walls, p)], side, d, ctx, PAGE);
    expect(r.message).toBe('');
    const change = r.change as LineChange;
    const gone = new Set((change.removes ?? []).map(l => (l.kind === 'page' ? l.ref : -1)));
    const kept = els.filter(e => !gone.has(e.ref)).map(e => line((e.points as Point[])[0], (e.points as Point[])[1], 6));
    return blackSet([...kept, ...change.lines]);
  }
  const drawn = (rects: Rect[]) => blackSet(rects.flatMap(r => sides(r).map(([a, b]) => line(a, b, 6))));

  it('the gap moved 40 px right: the page is that of the two panels drawn with the gap there', () => {
    expect(diff(after([A, B], {x: 500, y: 1000}, 'right', 40), drawn([{...A, right: 840}, {...B, left: 888}]))).toEqual({extra: [], missing: []});
  });

  it('the gap moved 40 px left from the right panel', () => {
    expect(diff(after([A, B], {x: 1100, y: 1000}, 'left', -40), drawn([{...A, right: 760}, {...B, left: 808}]))).toEqual({extra: [], missing: []});
  });

  it('a side with no panel across moves alone: the top of A 40 px up and 40 px down', () => {
    for (const d of [-40, 40]) {
      expect([d, diff(after([A, B], {x: 500, y: 1000}, 'top', d), drawn([{...A, top: 700 + d}, B]))]).toEqual([d, {extra: [], missing: []}]);
    }
  });

  it('To page edge, Top out of A: its left and right lines run on to y 0 and B stays (TASK-0042)', () => {
    const open = [
      line({x: 300, y: 0}, {x: 300, y: 1300}, 6),
      line({x: 800, y: 0}, {x: 800, y: 1300}, 6),
      line({x: 300, y: 1300}, {x: 800, y: 1300}, 6),
      ...sides(B).map(([a, b]) => line(a, b, 6)),
    ];
    expect(diff(after([A, B], {x: 500, y: 1000}, 'top', 'edge'), blackSet(open))).toEqual({extra: [], missing: []});
  });
});

describe('To page edge on page 19: a template panel pushes its top out, pixel by pixel (TASK-0042)', () => {
  // Four template panels, two by two, with 9 px borders and 48 px gaps.
  const TL = box([157, 165], [688, 696], [952, 960], [1000, 1008]);
  const TR = box([1009, 1017], [688, 696], [1724, 1732], [1000, 1008]);
  const BL = box([157, 165], [1057, 1065], [952, 960], [1255, 1262]);
  const BR = box([1009, 1017], [1057, 1065], [1724, 1732], [1255, 1262]);
  const WIN: Rect = {left: 0, top: 0, right: 1919, bottom: 1400};
  const inBand = (bands: Rect[], x: number, y: number) => bands.some(b => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom);
  function differences(bands: Rect[], lines: PlannedLine[], ink: InkPixels) {
    const at = raster(ink, lines, WIN);
    const extra: Point[] = [];
    const missing: Point[] = [];
    for (let y = WIN.top; y <= WIN.bottom; y++) {
      for (let x = WIN.left; x <= WIN.right; x++) {
        const want = inBand(bands, x, y);
        if (want && at(x, y) !== 0) {
          missing.push({x, y});
        }
        if (!want && at(x, y) === 0) {
          extra.push({x, y});
        }
      }
    }
    return {extra: extra.slice(0, 5), missing: missing.slice(0, 5), counts: [extra.length, missing.length]};
  }
  const NONE = {extra: [], missing: [], counts: [0, 0]};
  function planOn(bands: Rect[], p: Point, side: 'top' | 'left' | 'bottom' | 'right') {
    const t = template(bands);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    return {t, r: planToEdge(walls, [select(walls, p)], side, {walls, changes: [], page, ink: t.ink}, PAGE)};
  }
  /** The top-left panel after Top out: its left and right borders run on up to y 0, and it has no top. */
  const OUT = [
    {left: 157, right: 165, top: 0, bottom: 1008},
    {left: 952, right: 960, top: 0, bottom: 1008},
    {left: 157, right: 960, top: 1000, bottom: 1008},
  ];

  it('four separate panels: the top border goes, the left and right ones run on to y 0, and the other panels stay', () => {
    const {t, r} = planOn([...TL, ...TR, ...BL, ...BR], {x: 550, y: 850}, 'top');
    expect(r.message).toBe('');
    expect(differences([...OUT, ...TR, ...BL, ...BR], (r.change as LineChange).lines, t.ink)).toEqual(NONE);
  });

  it('a top border running across the gap to the next panel: the white mark runs across the gap up to it, and its top-left corner stays closed', () => {
    const ROW: Rect = {left: 157, right: 1732, top: 688, bottom: 696};
    const {t, r} = planOn([...TL, ...TR, ...BL, ...BR, ROW], {x: 550, y: 850}, 'top');
    expect(r.message).toBe('');
    const lines = (r.change as LineChange).lines;
    // One white mark along the top runs from the left panel's left edge to the right panel's left border.
    const long = lines.filter(l => l.white && l.a.y === l.b.y && Math.abs(l.a.x - l.b.x) > 800);
    expect(long).toHaveLength(1);
    expect(Math.max(long[0].a.x, long[0].b.x)).toBeLessThan(1009);
    expect(differences([...OUT, ...TR, ...BL, ...BR], lines, t.ink)).toEqual(NONE);
  });

  it('a frame round the page of panels is cut between the left and right borders, which run on through it', () => {
    const FRAME = box([100, 105], [600, 605], [1800, 1805], [1350, 1355]);
    const {t, r} = planOn([...FRAME, ...TL, ...TR, ...BL, ...BR], {x: 550, y: 850}, 'top');
    expect(r.message).toBe('');
    const cut = [FRAME[0], FRAME[1], FRAME[3], {left: 100, right: 165, top: 600, bottom: 605}, {left: 952, right: 1805, top: 600, bottom: 605}];
    expect(differences([...cut, ...OUT, ...TR, ...BL, ...BR], (r.change as LineChange).lines, t.ink)).toEqual(NONE);
  });

  it('the left border of the bottom-left panel out to x 0', () => {
    const {t, r} = planOn([...TL, ...TR, ...BL, ...BR], {x: 550, y: 1150}, 'left');
    expect(r.message).toBe('');
    const want = [...TL, ...TR, ...BR, {left: 0, right: 960, top: 1057, bottom: 1065}, {left: 0, right: 960, top: 1255, bottom: 1262}, {left: 952, right: 960, top: 1057, bottom: 1262}];
    expect(differences(want, (r.change as LineChange).lines, t.ink)).toEqual(NONE);
  });
});

/**
 * TASK-0057: one line across two template panels one above the other, with different corners. Every pixel of an old border
 * in the gap goes white, no other pixel of a border does, and the border lines of both panels lie on the same pixels.
 */
describe('One line across two template panels, pixel by pixel (TASK-0057)', () => {
  const GAP = 48;
  const UPPER = box([157, 165], [688, 696], [1724, 1732], [1255, 1262]);
  const CASES = [
    {name: 'with a gap between them', bands: [...UPPER, ...box([302, 309], [1311, 1319], [1650, 1657], [1900, 1907])], rows: [[688, 696], [1255, 1262], [1311, 1319], [1900, 1907]]},
    {name: 'that share a border', bands: [...UPPER, ...box([157, 165], [1255, 1262], [1724, 1732], [1900, 1907])], rows: [[688, 696], [1255, 1262], [1900, 1907]]},
  ];
  const LINES = [
    {name: 'straight', x0: 945, x1: 945},
    {name: 'slanted', x0: 700, x1: 1100},
    {name: 'slanted by 9 px over the page', x0: 940, x1: 949},
  ];
  for (const c of CASES) {
    const t = template(c.bands);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    for (const l of LINES) {
      for (const units of [384, 576, 2304]) {
        it(`panels ${c.name}, a ${l.name} line, Border width ${units / 96} px: no stub in the gap and no notch beside it`, () => {
          const panels = [select(walls, {x: 500, y: 1000}), select(walls, {x: 500, y: 1600})];
          const r = planPageLine(walls, panels, {a: {x: l.x0, y: 688}, b: {x: l.x1, y: 1907}, direction: 'sideBySide'}, {gaps: sameGaps(GAP), units}, {walls, changes: [], page, ink: t.ink});
          const lines = (r.change as LineChange).lines;
          const ups = lines.filter(q => !q.white).sort((p, q) => p.a.x + p.b.x - q.a.x - q.b.x);
          expect(ups).toHaveLength(4);
          const pairOf = (upper: boolean) => ups.filter(q => Math.max(q.a.y, q.b.y) < 1300 === upper).sort((p, q) => p.a.x + p.b.x - q.a.x - q.b.x);
          const [over, under] = [pairOf(true), pairOf(false)];
          if (l.x0 === l.x1) {
            expect(over.map(q => q.a.x)).toEqual(under.map(q => q.a.x));
            const marks = lines.filter(q => q.white);
            expect(marks).toHaveLength(c.rows.length);
          }
          // A border the two panels share is opened once: one mark along it, and at most one beside each slanted line.
          expect(lines.filter(q => q.white && q.a.y === q.b.y)).toHaveLength(c.rows.length);
          for (const [top, bottom] of c.rows) {
            const shared = c.rows.length === 3 && top === 1255;
            const pairs = shared ? [over, under] : [top < 1300 ? over : under];
            const spans = new Map<number, [number, number, number, number]>();
            // Between the lines on a row, and not past their far edges. On a shared border both panels' lines count.
            const at = (y: number) => {
              const known = spans.get(y);
              if (known) {
                return known;
              }
              const s = pairs.map(q => [...spanOnRow(q[0], y), ...spanOnRow(q[1], y)]);
              const out: [number, number, number, number] = [Math.min(...s.map(q => q[0])), Math.max(...s.map(q => q[1])), Math.min(...s.map(q => q[2])), Math.max(...s.map(q => q[3]))];
              spans.set(y, out);
              return out;
            };
            const win = {left: 600, top: top - 18, right: 1200, bottom: bottom + 18};
            const mustGo = (x: number, y: number) => y >= top && y <= bottom && x > at(y)[1] && x < at(y)[2];
            const allowed = (x: number, y: number) => x >= at(y)[0] && x <= at(y)[3];
            expect(check(t.ink, lines, win, mustGo, allowed)).toEqual({left: [], notched: [], stray: []});
          }
        });
      }
    }
  }
});

/**
 * TASK-0067: a slanted border of the template or of the user's own drawing gets one white mark along the slant, and short ones
 * beside the borders that stay at its ends. Drawn pixel by pixel: two panels side by side with 8 px level and upright
 * template borders and, between them, a slanted gap (each panel its own slanted border) or one slanted border they share.
 * The template keeps only ink in runs of 48 px, so an 8 px border can be slanted by about 9 degrees at most: 3 and 8 degrees
 * for the template, with grey edges, and 15, 30 and 45 degrees for the user's line.
 */
describe('White marks along a slanted border that this plugin did not draw, pixel by pixel (TASK-0067)', () => {
  /** With `ownFirst` the first slanted border is a line of this plugin instead. */
  type SlantCase = {deg: number; widthPx: number; user: boolean; lean: -1 | 1; gap: number; ownFirst?: boolean};
  const TOP: [number, number] = [157, 164];
  const BOTTOM: [number, number] = [760, 767];
  const {width} = PAGE;

  function slantPage({deg, widthPx, user, lean, gap, ownFirst = false}: SlantCase) {
    const slope = Math.tan((deg * Math.PI) / 180) * lean;
    const cos = Math.cos((deg * Math.PI) / 180);
    const run = Math.round(slope * (BOTTOM[0] - TOP[0]));
    const x0 = lean > 0 ? 700 : 700 - run;
    const right = Math.max(x0, x0 + run) + gap + 400;
    const slants = (gap ? [x0, x0 + gap] : [x0]).map(x => line({x, y: 160}, {x: x + run, y: 763}, widthPx));
    /** The middle of slanted border `i` on row y, and how far a pixel's middle lies outside that border. */
    const mid = (i: number, y: number) => x0 + (i ? gap : 0) + slope * (y - 160.5) + 0.5;
    const off = (i: number, x: number, y: number) => Math.abs(x + 0.5 - mid(i, y + 0.5)) * cos - widthPx / 2;
    const cells = new Uint8Array(width * PAGE.height);
    for (let y = TOP[0]; y <= BOTTOM[1]; y++) {
      const level = y <= TOP[1] || y >= BOTTOM[0];
      const [l0, l1] = [Math.round(mid(0, y + 0.5)), Math.round(mid(slants.length - 1, y + 0.5))];
      for (let x = 157; x <= right; x++) {
        const slanted = !user && slants.some((_, i) => !(ownFirst && i === 0) && off(i, x, y) < 0);
        if ((level && (x <= l0 || x >= l1)) || x <= 164 || x >= right - 7 || slanted) {
          cells[y * width + x] = 1;
        }
      }
    }
    const grid = {cols: width, rows: PAGE.height, cell: 1, cells};
    const ink = inkPixelsFromGrid(grid);
    const drawn = user ? slants : ownFirst ? [slants[0]] : [];
    const elements: ReadElement[] = drawn.map((l, i) => ({ref: i, el: {layerNum: 1, numInPage: i, userData: ownFirst && i === 0 ? writeTag('aaaaaa', 'b1') : '', geometry: {points: [l.a, l.b], penColor: 0, penWidth: widthPx * 96}}, points: [l.a, l.b], white: false, order: i, straight: true, widthPx}));
    const page = pageLinesFor(poolCells(grid, CELL), PAGE, elements, new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    /** A pixel of a slanted border, the grey ones beside a template border's ink included. */
    const inSlant = (x: number, y: number) => y >= TOP[0] && y <= BOTTOM[1] && slants.some((l, i) => Math.abs(x - mid(i, y)) < 2 * widthPx + 4 && (user ? hits(l, x, y) : off(i, x, y) < 0.5));
    const dark = (x: number, y: number) => ink.ink(x, y) || inSlant(x, y);
    const panels = [select(walls, {x: 300, y: 460}), select(walls, {x: right - 200, y: 460})];
    return {ink, walls, mid, off, inSlant, dark, panels, right, count: slants.length, corner: 2 * widthPx + 8, ctx: {walls, changes: [] as LineChange[], page, ink}};
  }
  type SlantPage = ReturnType<typeof slantPage>;

  /**
   * The page near the slanted borders after Draw: `left` the pixels of the old slanted borders between the two level borders that still
   * show, `notched` the white pixels of the level borders, which stay there, `reach` how far a white mark goes past an old border, and `cornerReach` the same beside a level border,
   * where a short mark lies along that border.
   */
  function afterDraw(s: SlantPage, lines: PlannedLine[]) {
    /** The lines a row touches: only those are asked about its pixels. */
    const onRow = (list: PlannedLine[], y: number) => list.filter(l => Math.min(l.a.y, l.b.y) - l.widthPx <= y && Math.max(l.a.y, l.b.y) + l.widthPx >= y);
    const covers = (list: PlannedLine[], x: number, y: number) => {
      for (let i = 0; i < list.length; i++) {
        if (hits(list[i], x, y)) {
          return true;
        }
      }
      return false;
    };
    const blacks = lines.filter(l => !l.white);
    const marks = lines.filter(l => l.white);
    const left: Point[] = [];
    const notched: Point[] = [];
    let reach = 0;
    let cornerReach = 0;
    for (let y = TOP[0] - 20; y <= BOTTOM[1] + 20; y++) {
      const level = y <= TOP[1] || y >= BOTTOM[0];
      const [rowMarks, rowBlacks] = [onRow(marks, y), onRow(blacks, y)];
      const end = s.mid(s.count - 1, y) + 30;
      for (let x = Math.floor(s.mid(0, y) < s.mid(s.count - 1, y) ? s.mid(0, y) : s.mid(s.count - 1, y)) - 30; x <= end; x++) {
        const white = covers(rowMarks, x, y);
        if (white && !level) {
          const past = s.count > 1 ? Math.min(s.off(0, x, y), s.off(1, x, y)) : s.off(0, x, y);
          const byCorner = y <= TOP[1] + s.corner || y >= BOTTOM[0] - s.corner;
          reach = byCorner ? reach : Math.max(reach, past);
          cornerReach = byCorner ? Math.max(cornerReach, past) : cornerReach;
        }
        if (covers(rowBlacks, x, y)) {
          continue;
        }
        const old = s.inSlant(x, y);
        if (!white) {
          if (old && !level) {
            left.push({x, y});
          }
          continue;
        }
        if (s.ink.ink(x, y) && level) {
          notched.push({x, y});
        }
      }
    }
    return {left, notched, reach, cornerReach};
  }

  /** Each page without its lines, for `closedOff`. */
  const bares = new WeakMap<SlantPage, Uint8Array>();
  /** True when no way through paper or white leads from one point to the other. */
  function closedOff(s: SlantPage, lines: PlannedLine[], from: Point, to: Point): boolean {
    const w = s.right + 60;
    const h = 860;
    // The page: 1 where a way may go. Each line is drawn over the pixels near it on each row, white marks first.
    let bare = bares.get(s);
    if (!bare) {
      bare = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          bare[y * w + x] = s.dark(x, y) ? 0 : 1;
        }
      }
      bares.set(s, bare);
    }
    const open = bare.slice();
    for (const l of [...lines.filter(q => q.white), ...lines.filter(q => !q.white)]) {
      const [dx, dy] = [l.b.x - l.a.x, l.b.y - l.a.y];
      const reach = l.widthPx + 2;
      for (let y = Math.max(0, Math.floor(Math.min(l.a.y, l.b.y) - reach)); y <= Math.min(h - 1, Math.max(l.a.y, l.b.y) + reach); y++) {
        const x = l.a.x + (Math.abs(dy) > 1 ? (dx * (y - l.a.y)) / dy : 0);
        const [x0, x1] = Math.abs(dy) > 1 ? [x - 2 * reach, x + 2 * reach] : [Math.min(l.a.x, l.b.x) - reach, Math.max(l.a.x, l.b.x) + reach];
        paintHits(l, Math.max(0, Math.floor(x0)), Math.min(w - 1, x1), y, y, k => (open[y * w + k] = l.white ? 1 : 0));
      }
    }
    const start = from.y * w + from.x;
    const todo = [start];
    open[start] = 2;
    while (todo.length > 0) {
      const k = todo.pop() as number;
      const x = k % w;
      // One by one, with no list of the four made for each pixel.
      if (x > 0 && open[k - 1] === 1) {
        open[k - 1] = 2;
        todo.push(k - 1);
      }
      if (x < w - 1 && open[k + 1] === 1) {
        open[k + 1] = 2;
        todo.push(k + 1);
      }
      if (open[k - w] === 1) {
        open[k - w] = 2;
        todo.push(k - w);
      }
      if (open[k + w] === 1) {
        open[k + w] = 2;
        todo.push(k + w);
      }
    }
    return open[to.y * w + to.x] !== 2;
  }

  const OUT: Point = {x: 60, y: 460};
  const change = (r: {change: LineChange | null} | {message: string}): LineChange => (r as {change: LineChange}).change;
  const BORDERS = [
    {deg: 3, widthPx: 8, user: false},
    {deg: 8, widthPx: 8, user: false},
    ...[15, 30, 45].flatMap(deg => [4, 6, 9, 24].map(widthPx => ({deg, widthPx, user: true}))),
  ];
  for (const b of BORDERS) {
    for (const lean of [1, -1] as const) {
      for (const gap of lean > 0 && b.widthPx <= 9 ? [48] : [0]) {
        it(`${b.deg} degrees ${lean > 0 ? 'to the right' : 'to the left'}, ${b.widthPx} px, ${b.user ? "the user's line" : 'the template'}, ${gap ? 'a gap' : 'one shared border'}: a split and a merge leave no old pixel, cut no notch and reach at most about 2 px past the border`, () => {
          const s = slantPage({...b, lean, gap});
          const [first, second] = s.panels;
          for (const units of b.widthPx === 8 ? [384, 2304] : [576]) {
            const o = {gaps: sameGaps(48), units};
            const plans = [
              planSplit(s.walls, [first], {kind: 'grid', across: 2, down: 1}, o, s.ctx),
              planSplit(s.walls, [first, second], {kind: 'grid', across: 1, down: 2}, o, s.ctx),
              planMerge(s.walls, [first, second], o, s.ctx),
            ];
            plans.forEach((p, i) => {
              const c = change(p);
              expect(c.removes).toBeUndefined();
              // Split of the first panel only: the second panel's own slanted border stays.
              const r = afterDraw(i === 0 && gap ? {...s, count: 1, inSlant: (x, y) => s.inSlant(x, y) && x < s.mid(0, y) + 24} : s, c.lines);
              expect({plan: i, left: r.left, notched: r.notched}).toEqual({plan: i, left: [], notched: []});
              expect(r.reach).toBeGreaterThan(0.4);
              // Up to 2.6 px: a slanted mark covers the soft edge of the old border too (TASK-0172).
              expect(r.reach).toBeLessThanOrEqual(2.6);
              expect(r.cornerReach).toBeLessThanOrEqual(b.widthPx > 9 ? 14.5 : 9);
              expect(slantedWhites(c.lines)).toBeGreaterThan(0);
            });
          }
        });
      }
    }
  }

  for (const c of [
    {deg: 8, widthPx: 8, user: false, lean: 1, gap: 48},
    {deg: 45, widthPx: 6, user: true, lean: -1, gap: 0},
  ] as SlantCase[]) {
    it(`${c.deg} degrees, ${c.user ? "the user's line" : 'the template'}: the new panels are closed after a split, a new style, a moved border and a side pushed to the page edge`, () => {
      const s = slantPage(c);
      const [first, second] = s.panels;
      const o = {gaps: sameGaps(48), units: 576};
      const upper = {x: 300, y: 300};
      const split = change(planSplit(s.walls, [first], {kind: 'grid', across: 1, down: 2}, o, s.ctx)).lines;
      expect([closedOff(s, split, upper, {x: 300, y: 620}), closedOff(s, split, upper, OUT), closedOff(s, split, upper, second.point)]).toEqual([true, true, true]);
      const style = change(planStyle(s.walls, [first], {units: 384, penColor: 0}, s.ctx)).lines;
      expect([closedOff(s, style, first.point, OUT), closedOff(s, style, first.point, second.point)]).toEqual([true, true]);
      for (const d of [-30, 20]) {
        const r = planMoveBorder(s.walls, [first], 'left', d, s.ctx, PAGE);
        expect(r.message).toBe('');
        expect(closedOff(s, change(r).lines, first.point, OUT)).toBe(true);
      }
      const up = change(planMoveBorder(s.walls, [first], 'bottom', -30, s.ctx, PAGE)).lines;
      expect([closedOff(s, up, first.point, {x: 300, y: 763}), closedOff(s, up, first.point, second.point)]).toEqual([true, true]);
      const edge = change(planToEdge(s.walls, [first], 'top', s.ctx, PAGE)).lines;
      expect(closedOff(s, edge, first.point, {x: 60, y: 60})).toBe(true);
      expect(closedOff(s, edge, first.point, {x: 300, y: 20})).toBe(false);
    });
  }

  for (const c of [
    {deg: 8, widthPx: 8, user: false, lean: 1, gap: 0},
    {deg: 30, widthPx: 6, user: true, lean: 1, gap: 0},
    {deg: 45, widthPx: 6, user: true, lean: -1, gap: 0},
  ] as SlantCase[]) {
    it(`${c.deg} degrees ${c.lean > 0 ? 'to the right' : 'to the left'}, a shared border ${c.user ? 'of the user' : 'of the template'}: a border moved in, a side out to the page edge and a new style on one panel leave the other one closed (TASK-0060)`, () => {
      const s = slantPage(c);
      const [first, second] = s.panels;
      for (const [one, other] of [
        [first, second],
        [second, first],
      ]) {
        const plans = {
          top: planMoveBorder(s.walls, [one], 'top', 30, s.ctx, PAGE),
          bottom: planMoveBorder(s.walls, [one], 'bottom', -30, s.ctx, PAGE),
          edge: planToEdge(s.walls, [one], 'top', s.ctx, PAGE),
          style: planStyle(s.walls, [one], {units: 384, penColor: 0}, s.ctx),
          wide: planStyle(s.walls, [one], {units: 2304, penColor: 0}, s.ctx),
        };
        const open = Object.entries(plans).filter(([name, p]) => {
          const {lines} = change(p);
          // White on the other panel's top and bottom border, more than 24 px from the shared border.
          let notched = 0;
          for (const y of [160, 763]) {
            for (let x = 170; x < s.right - 10; x++) {
              const others = Math.sign(x - s.mid(0, y)) === (other === second ? 1 : -1) && s.off(0, x, y) > 24;
              notched += others && lines.some(l => l.white && hits(l, x, y)) ? 1 : 0;
            }
          }
          return notched > 0 || !closedOff(s, lines, other.point, OUT) || !closedOff(s, lines, other.point, one.point) || (name !== 'edge' && !closedOff(s, lines, one.point, OUT));
        });
        expect(open.map(([name]) => name)).toEqual([]);
      }
    });
  }

  it('a slanted template border is measured from its pixels: the corners lie within 1 px of the drawn ones and the width is right', () => {
    for (const deg of [3, 8]) {
      for (const lean of [1, -1] as const) {
        const s = slantPage({deg, widthPx: 8, user: false, lean, gap: 48});
        for (const [i, side] of (['right', 'left'] as const).entries()) {
          const four = fourSidedPanel(s.walls, s.panels[i], s.ctx) as {quad: QuadFrame};
          const f = four.quad.sides[side];
          expect(f).toMatchObject({slanted: true, own: null});
          expect(Math.round((f.line as SlantBorder).widthPx)).toBe(8);
          // The middles of the top border, pixel rows 157 to 164, and the bottom one, rows 760 to 767, counted from the pixels' edges.
          expect(Math.abs(f.a.y - (TOP[0] + TOP[1] + 1) / 2)).toBeLessThan(1);
          expect(Math.abs(f.b.y - (BOTTOM[0] + BOTTOM[1] + 1) / 2)).toBeLessThan(1);
          for (const p of [f.a, f.b]) {
            // A pen coordinate lies half a pixel before the middle of an even-width line (`penShift`), so 1 px in all.
            expect(Math.abs(p.x + 0.5 - s.mid(i, p.y + 0.5))).toBeLessThan(1);
          }
        }
      }
    }
  });

  it('Move border and To page edge beside a slanted border: a border that get longer gets a black line along the same slant, one that gets shorter a white mark on the part past the new corner', () => {
    const s = slantPage({deg: 8, widthPx: 8, user: false, lean: 1, gap: 48});
    const slope = Math.tan((8 * Math.PI) / 180);
    const slanted = (lines: PlannedLine[], white: boolean) => lines.filter(l => l.white === white && Math.hypot(l.a.x - l.b.x, l.a.y - l.b.y) > 16 && l.a.x !== l.b.x && l.a.y !== l.b.y);
    const down = change(planMoveBorder(s.walls, [s.panels[0]], 'bottom', 30, s.ctx, PAGE));
    expect(slanted(down.lines, true)).toEqual([]);
    const [longer] = slanted(down.lines, false);
    // Its ends lie on whole pixels, so over its length it may lean one pixel more or less.
    expect(Math.abs(longer.b.x - longer.a.x - slope * (longer.b.y - longer.a.y))).toBeLessThan(1);
    expect(longer.widthPx).toBe(8);
    for (const p of [longer.a, longer.b]) {
      expect(Math.abs(p.x + 1 - s.mid(0, p.y + 1))).toBeLessThan(1);
    }
    const up = change(planMoveBorder(s.walls, [s.panels[0]], 'bottom', -30, s.ctx, PAGE));
    expect(slanted(up.lines, false)).toEqual([]);
    expect(slanted(up.lines, true).length).toBeGreaterThan(0);
    for (const l of [up.lines, down.lines]) {
      expect(l.filter(q => q.white && Math.min(q.a.y, q.b.y) < 700)).toEqual([]);
    }
    // The slanted side itself does not move, as for a slanted line of this plugin.
    expect(planMoveBorder(s.walls, [s.panels[0]], 'right', 20, s.ctx, PAGE)).toEqual({change: null, message: MOVE_SLANTED_SIDE_MESSAGE});
  });

  it("a merge with this plugin's line on one side of the slanted gap and a template border on the other takes the first away and covers the second", () => {
    const s = slantPage({deg: 8, widthPx: 8, user: false, lean: 1, gap: 48, ownFirst: true});
    const c = change(planMerge(s.walls, s.panels, {gaps: sameGaps(48), units: 576}, s.ctx));
    expect((c.removes ?? []).map(l => (l.kind === 'page' ? l.ref : l))).toEqual([0]);
    const marks = c.lines.filter(l => l.white);
    let left = 0;
    let onOwn = 0;
    for (let y = TOP[1] + 1; y < BOTTOM[0]; y++) {
      for (let x = Math.floor(s.mid(0, y)) - 20; x <= s.mid(1, y) + 20; x++) {
        const white = marks.some(l => hits(l, x, y));
        left += s.off(1, x, y) < 0.5 && !white && !c.lines.some(l => !l.white && hits(l, x, y)) ? 1 : 0;
        onOwn += s.off(0, x, y) < -0.5 && white ? 1 : 0;
      }
    }
    expect({left, onOwn}).toEqual({left: 0, onOwn: 0});
    expect(slantedWhites(c.lines)).toBeGreaterThan(0);
  });

  it('Remove: a slanted border of one panel goes and that of the other stays whole; a shared one stays, and the message says so', () => {
    for (const gap of [48, 0]) {
      const s = slantPage({deg: 8, widthPx: 8, user: false, lean: 1, gap});
      const r = planRemove(s.walls, [s.panels[0]], 'selected', s.ctx);
      expect(r.message).toBe(gap ? '' : SHARED_SIDE_STAYS_MESSAGE);
      const marks = change(r).lines;
      const covered = (x: number, y: number) => marks.some(l => hits(l, x, y));
      let left = 0;
      let notched = 0;
      for (let y = TOP[0]; y <= BOTTOM[1]; y++) {
        for (let x = 157; x <= s.right; x++) {
          const near = s.off(0, x, y);
          const own = x < s.mid(0, y) && near > 1;
          const level = y <= TOP[1] || y >= BOTTOM[0];
          if (s.dark(x, y) && (own || (gap > 0 && near < 0.5)) && !covered(x, y)) {
            left++;
          }
          // What stays: the other panel's borders, and the ink of a shared slanted border.
          const other = x > s.mid(0, y) && near > 6;
          if (s.ink.ink(x, y) && (other || (gap === 0 && near < 0 && !level)) && covered(x, y)) {
            notched++;
          }
        }
      }
      expect({gap, left, notched}).toEqual({gap, left: 0, notched: 0});
    }
  });

  it('One line across two panels that share a slanted border: the border is covered once and drawn again as four pieces that meet the line, the same for both panels', () => {
    for (const b of [{deg: 8, widthPx: 8, user: false}, {deg: 30, widthPx: 6, user: true}]) {
      const s = slantPage({...b, lean: 1, gap: 0});
      const r = planPageLine(s.walls, s.panels, {a: {x: 200, y: 460}, b: {x: 900, y: 460}, direction: 'stacked'}, {gaps: sameGaps(48), units: 576}, s.ctx);
      expect(r.message).toBe('');
      const lines = (r.change as LineChange).lines;
      expect(r.change?.removes).toBeUndefined();
      const pieces = lines.filter(l => !l.white && Math.abs(l.a.x - l.b.x) > 1 && Math.abs(l.a.y - l.b.y) > 1);
      expect(pieces).toHaveLength(2);
      const got = afterDraw(s, lines);
      expect([got.left, got.notched]).toEqual([[], []]);
      // The gap runs through the shared border, from one panel's part to the other's.
      const gapY = 460;
      expect(closedOff(s, lines, {x: 300, y: gapY}, {x: s.right - 200, y: gapY})).toBe(false);
      expect(closedOff(s, lines, {x: 300, y: 300}, {x: 300, y: gapY})).toBe(true);
      // With only the first panel selected, the border stays whole: the other panel's side has no gap in it.
      const one = planPageLine(s.walls, [s.panels[0]], {a: {x: 200, y: 460}, b: {x: 900, y: 460}, direction: 'stacked'}, {gaps: sameGaps(48), units: 576}, s.ctx);
      const kept = (one.change as LineChange).lines;
      expect(slantedWhites(kept)).toBe(0);
      expect(closedOff(s, kept, {x: 300, y: gapY}, {x: s.right - 200, y: gapY})).toBe(true);
      expect(closedOff(s, kept, {x: 300, y: 300}, {x: 300, y: gapY})).toBe(true);
    }
  });

  it('a curved slanted template border and one of uneven width are refused with their sentence, and nothing is planned', () => {
    const page = (edge: (y: number) => [number, number]) => {
      const bands: Rect[] = [];
      for (let y = 157; y <= 767; y++) {
        const [from, to] = edge(y);
        bands.push(y <= 164 || y >= 760 ? {left: 157, right: to, top: y, bottom: y} : {left: 157, right: 164, top: y, bottom: y});
        bands.push({left: from, right: to, top: y, bottom: y});
      }
      const t = template(bands);
      const lines = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
      const walls = lines.without(new Set());
      return {walls, ctx: {walls, changes: [], page: lines, ink: t.ink}, panel: select(walls, {x: 300, y: 460})};
    };
    const straight = (y: number) => Math.round(700 + (y - 157) * 0.12);
    const curved = page(y => [straight(y) + Math.round(24 * Math.sin(((y - 157) / 610) * Math.PI)), straight(y) + Math.round(24 * Math.sin(((y - 157) / 610) * Math.PI)) + 7]);
    const uneven = page(y => [straight(y), straight(y) + 7 + Math.round((y - 157) / 40)]);
    const even = page(y => [straight(y), straight(y) + 7]);
    const o = {gaps: sameGaps(48), units: 576};
    const way: SplitWay = {kind: 'grid', across: 2, down: 1};
    expect(planSplit(even.walls, [even.panel], way, o, even.ctx).refused).toEqual([]);
    for (const p of [curved, uneven]) {
      expect(planSplit(p.walls, [p.panel], way, o, p.ctx)).toEqual({change: null, refused: [{point: p.panel.point, message: SLANTED_NOT_OWN_MESSAGE}]});
      expect(planMoveBorder(p.walls, [p.panel], 'left', 20, p.ctx, PAGE)).toEqual({change: null, message: SLANTED_NOT_OWN_MESSAGE});
      expect(planPageLine(p.walls, [p.panel], {a: {x: 200, y: 460}, b: {x: 900, y: 460}, direction: 'stacked'}, o, p.ctx).message).toBe(SLANTED_NOT_OWN_MESSAGE);
    }
  });
});

describe('A slanted gap that is on the page moves, pixel by pixel (TASK-0060)', () => {
  const [W, H] = [1500, 900];
  const LAYER = [{layerId: 1, name: 'Panels'}];
  const [ONE, TWO, OUTSIDE]: Point[] = [{x: 260, y: 460}, {x: 1200, y: 460}, {x: 60, y: 460}];
  /** Paints lines over a page in the order Draw puts them in; true is black. */
  const paint = (page: Uint8Array, lines: PlannedLine[]) => {
    const out = page.slice();
    for (const l of lines) {
      const steep = Math.abs(l.b.y - l.a.y) > Math.abs(l.b.x - l.a.x);
      const r = 2 * l.widthPx + 4;
      for (let y = Math.max(0, Math.floor(Math.min(l.a.y, l.b.y) - r)); y <= Math.min(H - 1, Math.max(l.a.y, l.b.y) + r); y++) {
        const x = steep ? l.a.x + ((l.b.x - l.a.x) * (y - l.a.y)) / (l.b.y - l.a.y) : 0;
        const [x0, x1] = steep ? [x - r, x + r] : [Math.min(l.a.x, l.b.x) - r, Math.max(l.a.x, l.b.x) + r];
        paintHits(l, Math.max(0, Math.floor(x0)), Math.min(W - 1, x1), y, y, k => (out[y * W + k] = l.white ? 0 : 1));
      }
    }
    return out;
  };
  /** The pixels reached from a point without crossing black. */
  const reached = (page: Uint8Array, from: Point) => {
    const seen = new Uint8Array(W * H);
    const todo = [from.y * W + from.x];
    seen[todo[0]] = 1;
    while (todo.length > 0) {
      const k = todo.pop() as number;
      const x = k % W;
      for (const q of [x > 0 ? k - 1 : k, x < W - 1 ? k + 1 : k, k - W, k + W]) {
        if (q >= 0 && q < W * H && !page[q] && !seen[q]) {
          seen[q] = 1;
          todo.push(q);
        }
      }
    }
    return seen;
  };
  const at = (seen: Uint8Array, p: Point) => seen[p.y * W + p.x] === 1;
  /** The black lines of two panels in one frame, x 160..1300 and y 160..764, with a slanted gap from x0 at the top to x1 at the bottom, as this plugin draws them. */
  function drawnGap(x0: number, x1: number): PlannedLine[] {
    const s: [Point, Point][] = [[{x: 160, y: 160}, {x: 1300, y: 160}], [{x: 1300, y: 160}, {x: 1300, y: 764}], [{x: 1300, y: 764}, {x: 160, y: 764}], [{x: 160, y: 764}, {x: 160, y: 160}]];
    const frame = s.map(([a, b]) => line(a, b, 6));
    const els = elementsOf(frame);
    const page = pageLinesFor(null, PAGE, els, new Set([1]), LAYER);
    const walls = page.without(new Set());
    const r = planPageLine(walls, [select(walls, ONE)], {a: {x: x0, y: 160}, b: {x: x1, y: 764}, direction: 'sideBySide'}, {gaps: sameGaps(48), units: 576}, {walls, changes: [], page});
    const c = r.change as LineChange;
    const gone = new Set(removedPageLines([c]).map(l => l.ref));
    return [...frame.filter((_, i) => !gone.has(i)), ...plannedLines([c])];
  }
  const elementsOf = (lines: PlannedLine[]): ReadElement[] =>
    lines.map((l, i) => ({ref: i, el: {layerNum: 1, numInPage: i, userData: writeTag('aaaaaa', 'b' + (i + 1)), geometry: {points: [l.a, l.b], penColor: 0, penWidth: l.units}}, points: [l.a, l.b], white: false, order: i, straight: true, widthPx: l.widthPx}));

  for (const own of [true, false]) {
    for (const [name, da, db] of [['40 px to the right', 40, 40], ['40 px to the left', -40, -40], ['to another slant', -30, 30]] as const) {
      it(`${own ? 'lines of this plugin' : 'borders of the template'}, ${name}: no black pixel of the old borders is left, and the corners are closed`, () => {
        const old = drawnGap(700, 780);
        const before = paint(new Uint8Array(W * H), old);
        const cells = new Uint8Array(PAGE.width * PAGE.height);
        for (let y = 0; y < H; y++) {
          cells.set(before.subarray(y * W, (y + 1) * W), y * PAGE.width);
        }
        const grid = {cols: PAGE.width, rows: PAGE.height, cell: 1, cells};
        const ink = own ? null : inkPixelsFromGrid(grid);
        const page = pageLinesFor(own ? null : poolCells(grid, CELL), PAGE, own ? elementsOf(old) : [], new Set([1]), LAYER);
        const walls = page.without(new Set());
        const ctx = {walls, changes: [], page, ink};
        const held = borderUnder(walls, {x: 740, y: 460}, 24, ctx)!;
        const [a, b] = held.ends;
        expect([a.x, b.x].map((x, i) => Math.abs(x - [700, 780][i]) <= 1.5)).toEqual([true, true]);
        expect(Math.abs(held.gap - 48)).toBeLessThanOrEqual(1.5);
        const r = planSlantBorder(walls, held.panel, held.side, {a: {...a, x: a.x + da}, b: {...b, x: b.x + db}, direction: 'sideBySide'}, held.options, ctx);
        expect(r.message).toBe('');
        const gone = new Set(removedPageLines(r.changes).map(l => l.ref));
        const lines = plannedLines(r.changes);
        expect(own ? lines.some(l => l.white) : gone.size > 0).toBe(false);
        const after = paint(own ? paint(new Uint8Array(W * H), old.filter((_, i) => !gone.has(i))) : before, lines);
        // The page as this plugin draws it with the gap at the new place: any other black pixel is a rest of the old one.
        const want = paint(new Uint8Array(W * H), drawnGap(700 + da, 780 + db));
        const around = (px: number) => Array.from({length: 2 * px + 1}, (_, i) => i - px);
        const near = (k: number, page2: Uint8Array, px = 2) => around(px).some(dy => around(px).some(dx => page2[k + dy * W + dx] === 1));
        const fresh = paint(new Uint8Array(W * H), lines.filter(l => !l.white));
        const left: Point[] = [];
        const missing: Point[] = [];
        for (let k = 3 * W; k < W * (H - 3); k++) {
          // The end of a new slanted line may stand up to 3 px past the border it ends on, at its corner.
          if (after[k] && !near(k, want, fresh[k] ? 3 : 2)) {
            left.push({x: k % W, y: Math.floor(k / W)});
          }
          if (want[k] && !near(k, after)) {
            missing.push({x: k % W, y: Math.floor(k / W)});
          }
        }
        expect({left: left.slice(0, 5), missing: missing.slice(0, 5)}).toEqual({left: [], missing: []});
        // How far white goes past an old slanted border, away from the corners: 5 px, as over any border (TASK-0067).
        const marks = paint(new Uint8Array(W * H), lines.filter(l => l.white).map(l => ({...l, white: false})));
        let reach = 0;
        for (let y = 200; y <= 720; y++) {
          for (let x = 600; x <= 900; x++) {
            for (let d = 0; marks[y * W + x] && d < 12 && !before[y * W + x - d] && !before[y * W + x + d]; d++) {
              reach = Math.max(reach, d + 1);
            }
          }
        }
        expect(own ? reach : reach >= 1 && reach <= 3).toBe(own ? 0 : true);
        const [one, two] = [reached(after, ONE), reached(after, TWO)];
        const gap = {x: Math.round((a.x + b.x + da + db) / 2), y: 460};
        expect([at(one, TWO), at(one, OUTSIDE), at(one, gap), at(two, OUTSIDE), at(two, gap)]).toEqual([false, false, false, false, false]);
      });
    }
  }
});

describe('A template border that was moved is removed again (TASK-0060)', () => {
  it('Move border and then Merge in one plan leave one panel with no black pixel between its borders', () => {
    const [l, m] = [box([157, 165], [688, 696], [652, 660], [1255, 1262]), box([709, 717], [688, 696], [1164, 1172], [1255, 1262])];
    const t = template([...l, ...m]);
    const page = pageLinesFor(t.walls4, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const ctx = {walls, changes: [] as LineChange[], page, ink: t.ink};
    const moved = planMoveBorder(walls, [select(walls, {x: 400, y: 1000})], 'right', 40, ctx, PAGE).change as LineChange;
    const now = wallsWithPlan(walls, [moved], page);
    const merged = planMerge(now, [select(now, {x: 400, y: 1000}), select(now, {x: 950, y: 1000})], {gaps: sameGaps(48), units: 864}, {...ctx, changes: [moved]});
    const lines = plannedLines([moved, (merged as {change: LineChange}).change]);
    const win = {left: 140, top: 670, right: 1190, bottom: 1280};
    // In the order Draw puts them in: change by change.
    const black = new Set<string>();
    const inside: Point[] = [];
    const open: Point[] = [];
    for (let y = win.top; y <= win.bottom; y++) {
      for (let x = win.left; x <= win.right; x++) {
        let i = lines.length - 1;
        while (i >= 0 && !(Math.min(lines[i].a.x, lines[i].b.x) - 24 <= x && Math.max(lines[i].a.x, lines[i].b.x) + 24 >= x && hits(lines[i], x, y))) {
          i--;
        }
        const last = lines[i];
        if (last ? !last.white : t.ink.ink(x, y)) {
          black.add(x + ',' + y);
          if (x > 168 && x < 1161 && y > 699 && y < 1252) {
            inside.push({x, y});
          }
        }
      }
    }
    for (let x = 160; x <= 1168; x++) {
      if (!black.has(x + ',692') || !black.has(x + ',1258')) {
        open.push({x, y: 692});
      }
    }
    expect({inside: inside.slice(0, 5), open: open.slice(0, 5)}).toEqual({inside: [], open: []});
  });
});
