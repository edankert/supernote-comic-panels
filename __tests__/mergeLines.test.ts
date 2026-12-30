/**
 * TASK-0026: the upright black lines that close a merge line up with the borders they continue, and a split's new lines
 * reach the old border's outer edge. The template's borders are 8 px wide and start at odd pixels, as on the owner's tablet
 * (y 707..714 there), so the 4 px cells of the walls do not line up with them.
 */
import {sameMargins, sameGaps} from '../src/layouts';
import {inkMapFromRaw, type CellGrid} from '../src/pixels';
import {pageLinesFor, writeTag} from '../src/plan';
import type {ReadElement} from '../src/panels';
import {
  borderAt,
  continuation,
  lineBox,
  linePixels,
  panelAtPoint,
  planMerge,
  planSplit,
  trueBorder,
  type BorderCut,
  type LineChange,
  type PlannedLine,
  type SelectedPanel,
} from '../src/edits';
import type {Point, Rect} from '../src/geometry';

const PAGE = {width: 800, height: 1000};
const MARGIN = sameMargins(120);
const BORDER = 8;
/** Border width 0.5 (6 px, even) and 0.7 (9 px, odd), in pen units. */
const EVEN = 576;
const ODD = 864;

/** A picture of the page as the template gives it, as raw PNG rows: white, with a black border `thick` px wide inside each box. */
function picture(boxes: Rect[], thick: number): Uint8Array {
  const {width, height} = PAGE;
  const raw = new Uint8Array(height * (width * 4 + 1));
  raw.fill(255);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
  }
  for (const r of boxes) {
    for (let y = r.top; y < r.bottom; y++) {
      for (let x = r.left; x < r.right; x++) {
        if (x < r.left + thick || x >= r.right - thick || y < r.top + thick || y >= r.bottom - thick) {
          const i = y * (width * 4 + 1) + 1 + x * 4;
          raw[i] = 0;
          raw[i + 1] = 0;
          raw[i + 2] = 0;
        }
      }
    }
  }
  return raw;
}

/** The template's ink pixel by pixel, as the plan reads it. */
function pixelsOf(raw: Uint8Array) {
  const grid = inkMapFromRaw(raw, PAGE.width, PAGE.height, 1);
  return {width: PAGE.width, height: PAGE.height, ink: (x: number, y: number) => grid.cells[y * PAGE.width + x] === 1};
}

function select(walls: CellGrid, p: Point): SelectedPanel {
  const found = panelAtPoint(walls, PAGE, MARGIN, p);
  if ('kind' in found) {
    throw new Error('no panel at ' + JSON.stringify(p));
  }
  return found;
}
const middle = (r: Rect): Point => ({x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2});
const uprightBlacks = (lines: PlannedLine[]) => lines.filter(l => !l.white && l.a.x === l.b.x);

// Two template panels one above the other, 48 px apart, with their borders inside the boxes.
const UPPER: Rect = {left: 99, top: 99, right: 701, bottom: 451};
const LOWER: Rect = {left: 99, top: 499, right: 701, bottom: 901};

/**
 * The two template borders of page 16 and page 19: 8 px starting at an odd pixel (as at y 707),
 * and 9 px at x 157..165 and 1826..1834 (the same pixels modulo the 4 px cells, so the cells measure them alike).
 */
const TEMPLATES = [
  {thick: 8, upper: UPPER, lower: LOWER, left: [99, 106], right: [693, 700]},
  {thick: 9, upper: {...UPPER, left: 157, right: 635}, lower: {...LOWER, left: 157, right: 635}, left: [157, 165], right: [626, 634]},
];

describe('Merge of two template panels one above the other', () => {
  for (const t of TEMPLATES) {
    const raw = picture([t.upper, t.lower], t.thick);
    const template = inkMapFromRaw(raw, PAGE.width, PAGE.height);
    const page = pageLinesFor(template, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
    const walls = page.without(new Set());
    const ink = pixelsOf(raw);

    for (const units of [EVEN, ODD]) {
      it(`${t.thick} px borders, Border width ${units / 96} px: each closing line is drawn on exactly the pixels of the border it continues`, () => {
        const r = planMerge(walls, [select(walls, middle(t.upper)), select(walls, middle(t.lower))], {gaps: sameGaps(48), units}, {walls, changes: [], page, ink});
        if ('message' in r) {
          throw new Error(r.message);
        }
        const closers = uprightBlacks(r.change.lines).sort((p, q) => p.a.x - q.a.x);
        expect(closers).toHaveLength(2);
        // As wide as the border, whatever the Border width row says, and on the border's own pixels.
        expect(closers.map(l => l.widthPx)).toEqual([t.thick, t.thick]);
        expect(closers.map(l => linePixels(l.a.x, l.widthPx))).toEqual([t.left, t.right]);
        // Each white mark over the facing borders reaches under the closing lines, which are drawn over it, and not past
        // their outer edges, so no piece of the old border is left and the side borders keep their corners.
        const marks = r.change.lines.filter(l => l.white);
        expect(marks.length).toBeGreaterThan(0);
        for (const m of marks) {
          expect(lineBox(m).left).toBeLessThanOrEqual(t.left[1] + 1);
          expect(lineBox(m).left).toBeGreaterThan(t.left[0]);
          expect(lineBox(m).right).toBeGreaterThanOrEqual(t.right[0]);
          expect(lineBox(m).right).toBeLessThan(t.right[1] + 1);
        }
      });
    }

    it(`${t.thick} px borders without the template's pixels: the closing lines keep the Border width and the cells' middle, as before`, () => {
      const r = planMerge(walls, [select(walls, middle(t.upper)), select(walls, middle(t.lower))], {gaps: sameGaps(48), units: EVEN}, {walls, changes: [], page});
      if ('message' in r) {
        throw new Error(r.message);
      }
      expect(uprightBlacks(r.change.lines).map(l => l.widthPx)).toEqual([6, 6]);
    });
  }
});

describe('the pixels a line is drawn on', () => {
  it('page 19: a closing line planned at x 162, 10 px wide, is dark at x 158..167; an odd width is centred on its pixel', () => {
    expect(linePixels(162, 10)).toEqual([158, 167]);
    expect(linePixels(161, 9)).toEqual([157, 165]);
    expect(linePixels(710, 8)).toEqual([707, 714]);
  });

  it('the line that continues a border lies on its pixels: 9 px at 157..165 is planned at 161, 8 px at 707..714 at 710', () => {
    expect(continuation({centre: 161.5, thickness: 9})).toEqual({at: 161, units: 864, widthPx: 9});
    expect(continuation({centre: 711, thickness: 8})).toEqual({at: 710, units: 768, widthPx: 8});
  });

  it("a border is read to the pixel only where the cells' run is the template's ink", () => {
    const raw = picture([UPPER], BORDER);
    const template = inkMapFromRaw(raw, PAGE.width, PAGE.height);
    const ink = pixelsOf(raw);
    const from = {x: 112, y: 200};
    const cut = borderAt(template, from, 'left');
    // The cells give x 96..107 (middle 102, 12 px); the ink is x 99..106 (middle 103, 8 px).
    expect(cut).toEqual({centre: 102, thickness: 12});
    expect(trueBorder(cut as BorderCut, from, 'left', template.cell, ink)).toEqual({centre: 103, thickness: 8, exact: true});
    expect(trueBorder(cut as BorderCut, from, 'left', template.cell, null)).toEqual({centre: 102, thickness: 12, exact: false});
    // A wall with no template ink under it (a line drawn on a layer) is kept as the cells measure it.
    const blank = pixelsOf(picture([], BORDER));
    expect(trueBorder(cut as BorderCut, from, 'left', template.cell, blank).exact).toBe(false);
    // Ink that stops short of the cells' last cell: part of the wall is something else, so the cells stay.
    expect(trueBorder({centre: 104, thickness: 16}, from, 'left', template.cell, ink).exact).toBe(false);
  });
});

describe("Merge of two panels of this plugin's lines one above the other", () => {
  /** Each box as four black lines of this plugin, `units` wide. */
  const ownBoxes = (rects: Rect[], units: number): ReadElement[] =>
    rects.flatMap((r, k) =>
      [
        [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
        [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
        [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
        [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
      ].map(([a, b], i) => {
        const ref = k * 4 + i;
        return {
          ref,
          el: {layerNum: 1, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: units}},
          points: [a, b],
          white: false,
          order: ref,
          straight: true,
          widthPx: units / 96,
        };
      }),
    );
  // Lines at odd and even x, so the 4 px cells measure them a pixel or two off.
  const A: Rect = {left: 101, top: 100, right: 699, bottom: 450};
  const B: Rect = {left: 101, top: 498, right: 699, bottom: 900};

  for (const units of [EVEN, ODD]) {
    it(`with lines ${units / 96} px wide: the left and right outline are each one line on the old lines' pixels`, () => {
      const page = pageLinesFor(null, PAGE, ownBoxes([A, B], units), new Set([1]), [{layerId: 1, name: 'Panels'}]);
      const walls = page.without(new Set());
      const r = planMerge(walls, [select(walls, middle(A)), select(walls, middle(B))], {gaps: sameGaps(48), units: EVEN}, {walls, changes: [], page});
      if ('message' in r) {
        throw new Error(r.message);
      }
      const ups = uprightBlacks(r.change.lines).sort((p, q) => p.a.x - q.a.x);
      expect(ups.map(l => [l.a.x, Math.min(l.a.y, l.b.y), Math.max(l.a.y, l.b.y), l.units])).toEqual([
        [101, 100, 900, units],
        [699, 100, 900, units],
      ]);
      const old = lineBox({a: {x: 101, y: 100}, b: {x: 101, y: 450}, white: false, widthPx: units / 96, units, penColor: 0});
      expect([lineBox(ups[0]).left, lineBox(ups[0]).right]).toEqual([old.left, old.right]);
    });
  }
});

describe('Split of a template panel with 8 px borders at odd pixels', () => {
  const raw = picture([UPPER], BORDER);
  const template = inkMapFromRaw(raw, PAGE.width, PAGE.height);
  const page = pageLinesFor(template, PAGE, [], new Set([1]), [{layerId: 1, name: 'Panels'}]);
  const walls = page.without(new Set());
  const ink = pixelsOf(raw);

  for (const units of [EVEN, ODD]) {
    it(`with Border width ${units / 96} px: the new lines reach the old border's outer edge and not past it`, () => {
      const {change} = planSplit(walls, [select(walls, middle(UPPER))], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units}, {walls, changes: [], page, ink});
      const cuts = uprightBlacks((change as LineChange).lines);
      expect(cuts).toHaveLength(2);
      for (const l of cuts) {
        // The top border is ink at y 99..106 and the bottom border at y 443..450. A line's end is round
        // (TASK-0100), and the last pixel it covers is the border's outer pixel, whatever its width.
        expect([linePixels(Math.min(l.a.y, l.b.y), l.widthPx)[0], linePixels(Math.max(l.a.y, l.b.y), l.widthPx)[1]]).toEqual([99, 450]);
      }
    });
  }
});
