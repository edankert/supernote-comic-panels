/**
 * TASK-0124, changed by TASK-0172: with "Template" a white mark over an old border takes no more beside it than the
 * border's soft edge, up to 2 px past the dark ink (the template seen fades over 2 px), and no border that stays loses a
 * pixel. With "Layer" no white goes inside a panel at all (TASK-0131, tested with the Draw). The page is drawn pixel by pixel as after Draw (`coversPixel`): the template's ink, the white marks,
 * then the black lines. The numbers are those of a page of 0.0.39: a template border of 131..139 and a new one of 10 px.
 */
import {hits} from '../testing/coverFast';
import {sameGaps, sameMargins} from '../src/layouts';
import {CELL, type CellGrid} from '../src/pixels';
import {inkPixelsFromGrid, poolCells} from '../src/inkPixels';
import {pageLinesFor, writeTag} from '../src/plan';
import type {ReadElement} from '../src/panels';
import {drawnWidth} from '../src/whiteGaps';
import {PEN_UNITS_PER_PX} from '../src/pixels';
import {
  panelAtPoint,
  planMerge,
  planMoveBorder,
  planRemove,
  planSplit,
  planStyle,
  type LineChange,
  type PlannedLine,
  type SelectedPanel,
} from '../src/edits';
import type {Point, Rect} from '../src/geometry';

const PAGE = {width: 1920, height: 2560};
const MARGIN = sameMargins(120);
const WIN: Rect = {left: 100, top: 100, right: 760, bottom: 560};

type Page = {
  ink: (x: number, y: number) => boolean;
  walls: CellGrid;
  page: ReturnType<typeof pageLinesFor>;
  inkPx: ReturnType<typeof inkPixelsFromGrid>;
};

function makePage(
  paint: (set: (x: number, y: number) => void) => void,
  elements: ReadElement[] = [],
): Page {
  const {width, height} = PAGE;
  const cells = new Uint8Array(width * height);
  paint((x, y) => (cells[y * width + x] = 1));
  const grid = {cols: width, rows: height, cell: 1, cells};
  const inkPx = inkPixelsFromGrid(grid);
  const page = pageLinesFor(
    poolCells(grid, CELL),
    PAGE,
    elements,
    new Set([1]),
    [{layerId: 1, name: 'Panels'}],
  );
  return {
    ink: (x, y) => cells[y * width + x] === 1,
    walls: page.without(new Set()),
    page,
    inkPx,
  };
}

const rect = (
  set: (x: number, y: number) => void,
  l: number,
  t: number,
  r: number,
  b: number,
) => {
  for (let y = t; y <= b; y++) {
    for (let x = l; x <= r; x++) {
      set(x, y);
    }
  }
};
/** A panel border 9 px wide (131..139 on the low sides) around the inside given. */
const box = (
  set: (x: number, y: number) => void,
  l: number,
  t: number,
  r: number,
  b: number,
) => {
  rect(set, l, t, l + 8, b);
  rect(set, r - 8, t, r, b);
  rect(set, l, t, r, t + 8);
  rect(set, l, b - 8, r, b);
};
/** Two panels side by side, each with its own border. The first inside is x 140..391, y 140..491. */
const twoBoxes = () =>
  makePage(s => {
    box(s, 131, 131, 400, 500);
    box(s, 448, 131, 717, 500);
  });

const ctx = (p: Page) => ({
  walls: p.walls,
  changes: [],
  page: p.page,
  ink: p.inkPx,
});
function select(p: Page, at: Point): SelectedPanel {
  const found = panelAtPoint(p.walls, PAGE, MARGIN, at);
  if ('kind' in found) {
    throw new Error('no panel');
  }
  return found;
}
const linesOf = (r: object): PlannedLine[] =>
  (r as {change: LineChange}).change.lines;

/** A white line is drawn narrower than asked (`drawnWidth`); the plan's `units` are what is asked. */
const asDrawn = (l: PlannedLine) =>
  l.white ? {...l, widthPx: drawnWidth(l.units / PEN_UNITS_PER_PX)} : l;

/**
 * The white pixels inside the panels (`inside`) farther than 2 px from the old ink, the pixels of the old ink that must
 * go (`mustGo`) which still show, and those of a border that stays (`stays`) under white and no black line.
 */
function look(
  p: Page,
  lines: PlannedLine[],
  inside: Rect[],
  mustGo: (x: number, y: number) => boolean,
  stays: (x: number, y: number) => boolean = () => false,
) {
  const drawn = lines.map(asDrawn);
  const whites = drawn.filter(l => l.white);
  const blacks = drawn.filter(l => !l.white);
  const strip: string[] = [];
  const left: string[] = [];
  const lost: string[] = [];
  for (let y = WIN.top; y <= WIN.bottom; y++) {
    for (let x = WIN.left; x <= WIN.right; x++) {
      const black = blacks.some(l => hits(l, x, y));
      if (black) {
        continue;
      }
      const white = whites.some(l => hits(l, x, y));
      if (
        white &&
        inside.some(
          r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom,
        )
      ) {
        let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) {
          for (let dx = -2; dx <= 2 && !near; dx++) {
            near = p.ink(x + dx, y + dy);
          }
        }
        if (!near) {
          strip.push(x + ',' + y);
        }
      }
      if (!white && p.ink(x, y) && mustGo(x, y)) {
        left.push(x + ',' + y);
      }
      if (white && p.ink(x, y) && stays(x, y)) {
        lost.push(x + ',' + y);
      }
    }
  }
  return {strip: strip.slice(0, 12), left: left.slice(0, 12), lost: lost.slice(0, 12)};
}
const CLEAN = {strip: [], left: [], lost: []};
const FIRST_INSIDE: Rect = {left: 140, top: 140, right: 391, bottom: 491};
const SECOND_INSIDE: Rect = {left: 457, top: 140, right: 708, bottom: 491};
const inFirstBorder = (x: number, y: number) =>
  x <= 400 && x >= 131 && y >= 131 && y <= 500;
const AT: Point = {x: 260, y: 300};
/** The second panel's border, which a change of the first leaves alone. */
const inSecondBorder = (x: number, y: number) => x >= 448 && x <= 717 && y >= 131 && y <= 500;
/** The outer sides of both panels, which a Merge keeps. */
const outerSides = (x: number) => x <= 139 || x >= 709;

describe('a white mark leaves no white strip inside a panel', () => {
  const two = twoBoxes();
  for (const [name, units] of [
    ['10 px, as on the page', 960],
    ['thinner, 4 px', 384],
    ['wider, 24 px', 2304],
  ] as const) {
    it('a Border width pick: ' + name, () => {
      const lines = linesOf(
        planStyle(two.walls, [select(two, AT)], {units, penColor: 0}, ctx(two)),
      );
      expect(lines.some(l => l.white)).toBe(true);
      expect(look(two, lines, [FIRST_INSIDE], inFirstBorder, inSecondBorder)).toEqual(CLEAN);
    });
  }

  it('Border off', () => {
    const lines = linesOf(
      planRemove(two.walls, [select(two, AT)], 'selected', ctx(two)),
    );
    expect(look(two, lines, [FIRST_INSIDE], inFirstBorder, inSecondBorder)).toEqual(CLEAN);
  });

  it('a moved border', () => {
    const lines = linesOf(
      planMoveBorder(
        two.walls,
        [select(two, AT)],
        'bottom',
        -40,
        ctx(two),
        PAGE,
      ),
    );
    expect(
      look(
        two,
        lines,
        [{...FIRST_INSIDE, bottom: 451}],
        (x, y) => y >= 492 && x >= 140 && x <= 391,
        inSecondBorder,
      ),
    ).toEqual(CLEAN);
  });

  it('Merge', () => {
    const lines = linesOf(
      planMerge(
        two.walls,
        [select(two, AT), select(two, {x: 580, y: 300})],
        {gaps: sameGaps(48), units: 960, penColor: 0},
        ctx(two),
      ),
    );
    expect(
      look(
        two,
        lines,
        [FIRST_INSIDE, SECOND_INSIDE],
        (x, y) => x >= 392 && x <= 456 && y >= 140 && y <= 491,
        outerSides,
      ),
    ).toEqual(CLEAN);
  });

  it('a Grid', () => {
    const lines = linesOf(
      planSplit(
        two.walls,
        [select(two, AT)],
        {kind: 'grid', across: 1, down: 2},
        {gaps: sameGaps(48), units: 960},
        ctx(two),
      ),
    );
    expect(
      look(
        two,
        lines,
        [
          {...FIRST_INSIDE, bottom: 280},
          {...FIRST_INSIDE, top: 352},
        ],
        () => false,
      ),
    ).toEqual(CLEAN);
  });

  it('a slanted border', () => {
    // The left side runs from x 135 at the top to x 215 at the bottom, 8 px wide.
    const at = (y: number) => 135 + (80 * (y - 135)) / 360;
    const p = makePage(s => {
      rect(s, 131, 131, 600, 138);
      rect(s, 131, 492, 600, 499);
      rect(s, 593, 131, 600, 499);
      for (let y = 131; y <= 499; y++) {
        for (let x = 120; x <= 240; x++) {
          if (
            Math.abs((x + 0.5 - at(y + 0.5)) * (360 / Math.hypot(80, 360))) < 4
          ) {
            s(x, y);
          }
        }
      }
    });
    for (const units of [384, 960]) {
      const lines = linesOf(
        planStyle(
          p.walls,
          [select(p, {x: 400, y: 300})],
          {units, penColor: 0},
          ctx(p),
        ),
      );
      const inside = Array.from({length: 351}, (_x, i) => ({
        left: Math.ceil(at(141 + i)) + 6,
        right: 591,
        top: 141 + i,
        bottom: 141 + i,
      }));
      // A slanted mark's ends are whole pixels, so it may lie half a pixel off the old border: 2 px past the ink, not 1.
      expect(
        look(p, lines, inside, (x, y) => x < 300 && y > 145 && y < 485),
      ).toEqual(CLEAN);
    }
  });

  describe("the user's own border lines, 10 px wide", () => {
    const el = (a: Point, b: Point, num: number): ReadElement => ({
      ref: num,
      el: {
        layerNum: 1,
        numInPage: num,
        userData: '',
        geometry: {points: [a, b], penColor: 0, penWidth: 960},
      },
      points: [a, b],
      white: false,
      order: num,
      straight: true,
      widthPx: 10,
    });
    const h = (y: number, x0: number, x1: number): [Point, Point] => [
      {x: x0, y},
      {x: x1, y},
    ];
    const v = (x: number, y0: number, y1: number): [Point, Point] => [
      {x, y: y0},
      {x, y: y1},
    ];
    const ends = [
      h(135, 135, 396),
      v(396, 135, 496),
      h(496, 135, 396),
      v(135, 135, 496),
      h(135, 452, 713),
      v(713, 135, 496),
      h(496, 452, 713),
      v(452, 135, 496),
    ];
    const p = makePage(
      () => {},
      ends.map(([a, b], i) => el(a, b, i)),
    );
    // The lines' pixels once, as old ink: only the window is asked about.
    const drawnInk = new Uint8Array(PAGE.width * WIN.bottom + PAGE.width * 2);
    for (const [a, b] of ends) {
      const l = {a, b, widthPx: 10, white: false};
      for (let y = WIN.top - 1; y <= WIN.bottom + 1; y++) {
        for (let x = WIN.left - 1; x <= WIN.right + 1; x++) {
          if (hits(l, x, y)) {
            drawnInk[y * PAGE.width + x] = 1;
          }
        }
      }
    }
    const ink = (x: number, y: number) => drawnInk[y * PAGE.width + x] === 1;
    const q = {...p, ink};
    const inside: Rect[] = [
      {left: 141, top: 141, right: 390, bottom: 490},
      {left: 458, top: 141, right: 707, bottom: 490},
    ];
    const none = () => false;
    it('a Border width pick', () => {
      for (const units of [384, 960]) {
        const planned = linesOf(
          planStyle(q.walls, [select(q, AT)], {units, penColor: 0}, ctx(q)),
        );
        expect(
          look(
            q,
            planned,
            inside,
            (x, y) => x >= 120 && x <= 401 && y >= 120 && y <= 520,
          ),
        ).toEqual(CLEAN);
      }
    });
    it('Border off', () => {
      expect(
        look(
          q,
          linesOf(planRemove(q.walls, [select(q, AT)], 'selected', ctx(q))),
          inside,
          x => x <= 401,
        ),
      ).toEqual(CLEAN);
    });
    it('a moved border', () => {
      const planned = linesOf(
        planMoveBorder(q.walls, [select(q, AT)], 'bottom', -40, ctx(q), PAGE),
      );
      expect(look(q, planned, [{...inside[0], bottom: 450}], none)).toEqual(
        CLEAN,
      );
    });
    it('Merge', () => {
      const r = planMerge(
        q.walls,
        [select(q, AT), select(q, {x: 580, y: 300})],
        {gaps: sameGaps(48), units: 960, penColor: 0},
        ctx(q),
      );
      expect(look(q, linesOf(r), inside, none)).toEqual(CLEAN);
    });
  });
});

describe('a page read again after the narrow marks', () => {
  const two = twoBoxes();
  /** The planned lines as the next opening reads them: this plugin's lines on layer 1, a white one as wide as it is drawn. */
  const readBack = (lines: PlannedLine[]): ReadElement[] =>
    lines.map(asDrawn).map((l, ref) => {
      const tag = writeTag('aaaaaa', (l.white ? 'w' : 'b') + (ref + 1));
      const points = [l.a, l.b];
      return {
        ref,
        el: {
          layerNum: 1,
          numInPage: ref,
          userData: tag,
          geometry: {points, penColor: l.penColor, penWidth: l.units},
        } as never,
        points,
        white: !!l.white,
        order: ref,
        straight: true,
        widthPx: l.widthPx,
      };
    });
  const reopened = (lines: PlannedLine[]) =>
    pageLinesFor(two.walls, PAGE, readBack(lines), new Set([1]), [
      {layerId: 1, name: 'Panels'},
    ]).without(new Set());
  const boundsAt = (walls: CellGrid, at: Point) =>
    select({...two, walls}, at).bounds;
  const near = (a: Rect, b: Rect) =>
    Math.max(
      Math.abs(a.left - b.left),
      Math.abs(a.top - b.top),
      Math.abs(a.right - b.right),
      Math.abs(a.bottom - b.bottom),
    );

  it.each([
    ['10 px', 960],
    ['4 px', 384],
    ['24 px', 2304],
  ])(
    'finds the same panel after a Border width pick of %s, with one border and not two',
    (_name, units) => {
      const walls = reopened(
        linesOf(
          planStyle(
            two.walls,
            [select(two, AT)],
            {units, penColor: 0},
            ctx(two),
          ),
        ),
      );
      // At most two cells (8 px) from where it was, or half the new border more.
      expect(near(boundsAt(walls, AT), FIRST_INSIDE)).toBeLessThanOrEqual(12);
      // No second panel appears between the old border and the new one.
      for (let x = 118; x <= 156; x += 2) {
        const found = panelAtPoint(walls, PAGE, MARGIN, {x, y: 300});
        if (!('kind' in found)) {
          expect(found.bounds.right - found.bounds.left).toBeGreaterThan(40);
        }
      }
    },
  );

  it('finds the border where it was moved to', () => {
    const walls = reopened(
      linesOf(
        planMoveBorder(
          two.walls,
          [select(two, AT)],
          'bottom',
          -40,
          ctx(two),
          PAGE,
        ),
      ),
    );
    expect(
      near(boundsAt(walls, AT), {...FIRST_INSIDE, bottom: 451}),
    ).toBeLessThanOrEqual(8);
  });
});
