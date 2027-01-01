/**
 * TASK-0197: the picture "Template" paints, pixel by pixel. A page whose template is a picture of panels, painted again from
 * the measured panels, is that picture; painted again and again, nothing drifts.
 * @format
 */
import type {InkPixels} from '../src/inkPixels';
import {poolCells} from '../src/inkPixels';
import {panelPicture, rasterise, type PictureSpec} from '../src/panel-picture';
import {panelsFromPlan, type PageLine} from '../testing/panelsFromPlan';
import type {DrawPanels} from '../src/draw-panels';
import {CELL} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import {addLine, changeLine, emptyPlan, heldLineAt, outlinesOf, panelsAfter, type Plan, type PlanPage} from '../src/requests';
import {COVER_LAYERS, PANEL_LAYER, templateKindPage} from '../testing/coverPage';
import {SIZE} from '../testing/templatePage';

type Band = [number, number, number, number];

/** A page whose template holds these bands of ink, each left, top, right, bottom with the last pixel counted. */
function bandPage(bands: Band[]): PlanPage {
  const cells = new Uint8Array(SIZE.width * SIZE.height);
  for (const [l, t, r, b] of bands) {
    for (let y = t; y <= b; y++) {
      cells.fill(1, y * SIZE.width + l, y * SIZE.width + r + 1);
    }
  }
  const ink: InkPixels = {width: SIZE.width, height: SIZE.height, ink: (x, y) => x >= 0 && y >= 0 && x < SIZE.width && y < SIZE.height && cells[y * SIZE.width + x] === 1};
  return onInk(templateKindPage('panels'), ink, cells);
}

function onInk(page: PlanPage, ink: InkPixels, cells: Uint8Array): PlanPage {
  const template = poolCells({cols: SIZE.width, rows: SIZE.height, cell: 1, cells}, CELL);
  const lines = pageLinesFor(template, SIZE, [], new Set([PANEL_LAYER, 0]), COVER_LAYERS);
  return {...page, ink, walls: lines.without(new Set()), lines};
}

const specOf = (page: PlanPage, lines: PageLine[] = []): PictureSpec =>
  panelPicture(drawOf(page, lines), true);

const drawOf = (page: PlanPage, lines: PageLine[] = []): DrawPanels => panelsFromPlan({size: SIZE, panels: panelsAfter(emptyPlan(page)), lines, whites: [], ink: page.ink ?? null, kept: []});

const none: DrawPanels = {width: SIZE.width, height: SIZE.height, panels: [], lines: [], kept: []};

/** The page as the next opening reads this picture: its dark pixels are the ink. */
function reread(page: PlanPage, picture: Int16Array): PlanPage {
  const cells = Uint8Array.from(picture, v => (v >= 0 && v < 128 ? 1 : 0));
  const ink: InkPixels = {width: SIZE.width, height: SIZE.height, ink: (x, y) => x >= 0 && y >= 0 && x < SIZE.width && y < SIZE.height && cells[y * SIZE.width + x] === 1};
  return onInk(page, ink, cells);
}

/** How many pixels differ between the picture and the ink, with the first few. */
function differ(picture: Int16Array, ink: InkPixels): {count: number; first: string[]} {
  let count = 0;
  const first: string[] = [];
  for (let y = 0; y < SIZE.height; y++) {
    for (let x = 0; x < SIZE.width; x++) {
      if (picture[y * SIZE.width + x] >= 0 !== ink.ink(x, y)) {
        count++;
        if (first.length < 6) {
          first.push(x + ',' + y + (ink.ink(x, y) ? ' missing' : ' added'));
        }
      }
    }
  }
  return {count, first};
}

/** Four bands round a rectangle given by its outer pixels, `w` wide. */
const frame = (l: number, t: number, r: number, b: number, w: number): Band[] => [
  [l, t, r, t + w - 1],
  [l, b - w + 1, r, b],
  [l, t, l + w - 1, b],
  [r - w + 1, t, r, b],
];

it('paints six straight panels again to the last pixel', () => {
  const bands: Band[] = [0, 1, 2].flatMap(row => [...frame(117, 117 + row * 780, 940, 852 + row * 780, 8), ...frame(980, 117 + row * 780, 1803, 852 + row * 780, 8)]);
  const page = bandPage(bands);
  const spec = specOf(page);
  expect([spec.panels, spec.borders]).toEqual([6, 24]);
  expect(differ(rasterise(spec), page.ink!)).toEqual({count: 0, first: []});
});

it('keeps each border its own width, also two panels on one border and a panel at the page edge', () => {
  const bands = [
    ...frame(120, 120, 900, 1200, 8),
    ...frame(960, 120, 1800, 1200, 12),
    // Two panels that share the border between them.
    ...frame(120, 1300, 1800, 2400, 5),
    [958, 1300, 962, 2400] as Band,
    // At the left edge of the page.
    ...frame(0, 2440, 700, 2559, 9),
  ];
  const page = bandPage(bands);
  const spec = specOf(page);
  expect(spec.panels).toBe(5);
  expect(differ(rasterise(spec), page.ink!)).toEqual({count: 0, first: []});
});

it('paints an L-shaped panel as six sides, to the last pixel', () => {
  const l: Band[] = [
    [200, 200, 1609, 209],
    [200, 200, 209, 2009],
    [200, 2000, 809, 2009],
    [800, 1000, 809, 2009],
    [800, 1000, 1609, 1009],
    [1600, 200, 1609, 1009],
  ];
  // A thin line inside, too thin to be a border: it goes with the old background.
  const page = bandPage([...l, [300, 600, 700, 601]]);
  expect(drawOf(page).panels.map(x => (x.kind === 'sides' ? x.corners.length : x.kind))).toEqual([6]);
  const picture = rasterise(specOf(page), page.ink!);
  expect(differ(picture, bandPage(l).ink!)).toEqual({count: 0, first: []});
});

it('starts from white after Start again: no old ink', () => {
  const page = templateKindPage('panels');
  const spec = panelPicture(none, false);
  expect(rasterise(spec, page.ink!).every(v => v === -1)).toBe(true);
});

it('paints a line in its pen colour', () => {
  const lines = [{a: {x: 101, y: 501}, b: {x: 401, y: 501}, width: 6, colour: 157}];
  const picture = rasterise(panelPicture({...none, lines}, false));
  // The pixels of the line's width on both sides of it, and as far past its ends.
  expect([497, 498, 503, 504].map(y => picture[y * SIZE.width + 250])).toEqual([-1, 157, 157, -1]);
  expect([97, 98, 403, 404].map(x => picture[500 * SIZE.width + x])).toEqual([-1, 157, 157, -1]);
});

it('changes nothing in a third and fourth round, slanted borders too', () => {
  const page = templateKindPage('slanted');
  let at = page;
  const pictures: Int16Array[] = [];
  const counts: number[] = [];
  for (let round = 0; round < 4; round++) {
    const spec = specOf(at);
    counts.push(spec.panels);
    pictures.push(rasterise(spec, at.ink!));
    at = reread(at, pictures[round]);
  }
  expect(counts).toEqual([6, 6, 6, 6]);
  const between = (i: number, j: number) => pictures[i].reduce((n, v, k) => n + (v >= 0 !== pictures[j][k] >= 0 ? 1 : 0), 0);
  expect([between(1, 2), between(2, 3)]).toEqual([0, 0]);
});

it('has nothing but the borders of the plan after two rounds of slanting one', () => {
  const options = {gaps: {sideBySide: 48, stacked: 48}, units: 800, penColor: 0};
  const inRow = {x: 500, y: 1200};
  const picture = (plan: Plan) => {
    const spec = panelPicture(panelsFromPlan({size: SIZE, panels: panelsAfter(plan), lines: [], whites: [], ink: plan.page.ink ?? null, kept: []}), true);
    // Panels with straight sides only, so not one pixel of the old picture is taken over.
    expect([spec.panels, spec.old]).toEqual([2, null]);
    return rasterise(spec, plan.page.ink!);
  };
  const open = (page: PlanPage) => {
    const plan = emptyPlan(page);
    outlinesOf(plan);
    return plan;
  };
  const start = open(bandPage(frame(120, 120, 1800, 2440, 8)));
  const cut = addLine(start, [inRow], {at: {x: 960, y: 1200}, direction: 'sideBySide', options, snap: false});
  const first = changeLine(cut.plan!, {line: cut.line!, grip: 'to', to: {x: 1160, y: 2440}, snap: false});
  const one = picture(first.plan!);
  const again = open(reread(first.plan!.page, one));
  const held = heldLineAt(again, {x: 1060, y: 1200}, 60)!;
  const second = changeLine(again, {line: held.ref, together: [inRow], grip: 'to', to: {x: 800, y: 2440}, snap: false});
  const two = picture(second.plan!);
  // Where the border lay after the first round nothing is left.
  expect(two[1900 * SIZE.width + 1115]).toBe(-1);
  const third = picture(open(reread(second.plan!.page, two)));
  // The borders read again lie where they were planned, to within a pixel at their edges, and stay there from then on.
  const inkNear = (p: Int16Array, i: number) => [-1, 0, 1].some(k => p[i + k] >= 0);
  expect(two.some((v, i) => (v >= 0 && !inkNear(third, i)) || (third[i] >= 0 && !inkNear(two, i)))).toBe(false);
  const fourth = picture(open(reread(second.plan!.page, third)));
  expect(third.reduce((n, v, i) => n + (v >= 0 !== fourth[i] >= 0 ? 1 : 0), 0)).toBe(0);
});

it.each([
  [1404, 1872],
  [1872, 1404],
  [2560, 1920],
])('paints a page of %d x %d by its own size', (width, height) => {
  const side = {width: 8, colour: 0, there: true};
  const [dark, light] = [157, 201].map(colour => ({...side, colour}));
  const spec = panelPicture(
    {...none, width, height, panels: [{kind: 'sides', corners: [{x: 104, y: 104}, {x: width - 104, y: 104}, {x: width - 104, y: height - 104}, {x: 104, y: height - 104}], sides: [side, dark, light, side]}]},
    true,
  );
  const out = rasterise(spec);
  expect(out).toHaveLength(width * height);
  expect([0, 157, 201].every(grey => out.includes(grey))).toBe(true);
  expect(out.reduce((n, v) => n + (v >= 0 ? 1 : 0), 0)).toBe((width - 200) * (height - 200) - (width - 216) * (height - 216));
});

/** The next opening's read of a picture with greys: every painted pixel is ink, and the greys keep their pen colour. */
function rereadGreys(page: PlanPage, picture: Int16Array): PlanPage {
  const cells = Uint8Array.from(picture, v => (v >= 0 ? 1 : 0));
  const inside = (x: number, y: number) => x >= 0 && x < SIZE.width && y >= 0 && y < SIZE.height;
  const ink: InkPixels = {
    width: SIZE.width,
    height: SIZE.height,
    ink: (x, y) => inside(x, y) && cells[y * SIZE.width + x] === 1,
    grey: (x, y) => (inside(x, y) && picture[y * SIZE.width + x] > 0 ? picture[y * SIZE.width + x] : 0),
  };
  return onInk(page, ink, cells);
}

it.each(['panels', 'slanted'] as const)('reads black, dark grey and light grey sides back, mixed in one panel: %s (TASK-0201)', kind => {
  const page = templateKindPage(kind);
  const first = drawOf(page);
  const painted: DrawPanels = {
    ...first,
    panels: first.panels.map((panel, p) => (panel.kind === 'sides' ? {...panel, sides: panel.sides.map((s, i) => ({...s, colour: [0, 157, 201][(p + i) % 3]}))} : panel)),
  };
  const read = drawOf(rereadGreys(page, rasterise(panelPicture(painted, false))));
  const sides = (d: DrawPanels) => d.panels.map(panel => (panel.kind === 'sides' ? panel.sides.map(s => [s.colour, s.width]) : panel.kind));
  expect(sides(read)).toEqual(sides(painted));
  read.panels.forEach((panel, p) => {
    const was = painted.panels[p];
    if (panel.kind === 'sides' && was.kind === 'sides') {
      panel.corners.forEach((c, i) => expect(Math.hypot(c.x - was.corners[i].x, c.y - was.corners[i].y)).toBeLessThanOrEqual(1.5));
    }
  });
});
