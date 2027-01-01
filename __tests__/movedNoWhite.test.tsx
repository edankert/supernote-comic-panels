/**
 * What the screen shows where a border was before its line was moved and let go (TASK-0165), pixel by pixel: the picture
 * with the soft edge a half size picture has, the shades of the selected panels and the planned lines, as the main page
 * stacks them. No white is left inside a selected panel, no grey in a gap, and no rest of the old border shows.
 */
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {panelAtPoint, plannedLines, removedPageLines} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {sameMargins, type SplitDirection} from '../src/layouts';
import {MainPagePicture} from '../src/MainPagePicture';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag} from '../src/plan';
import {PlannedLinesView} from '../src/PlannedLines';
import {addLine, changeLine, emptyPlan, heldLineAt, planChanges, planWalls, wholeLine, type Plan, type PlanPage} from '../src/requests';
import {fixed} from '../testing/fixed';
import {DENSITY, paintScreen} from '../testing/screenPixels';

const SIZE = {width: 1920, height: 2560};
const SHOWN = {width: 615, height: 820};
const SCALE = SHOWN.width / SIZE.width;
const ORIGIN = {x: 30.5, y: 101};
const OPTIONS = {gaps: {sideBySide: 48, stacked: 48}, units: 800, penColor: 0};
const GREY = 179;
/** How far past a border of the picture its soft edge reaches, in page pixels. */
const SOFT = 2;

type El = {a: Point; b: Point; w: number; own: boolean};
const box = (l: number, t: number, r: number, b: number, own: boolean): El[] =>
  [[l, t, r, t], [l, b, r, b], [l, t, l, b], [r, t, r, b]].map(([x0, y0, x1, y1]) => ({a: {x: x0, y: y0}, b: {x: x1, y: y1}, w: 8, own}));

function pageOf(els: El[]): PlanPage {
  const elements = els.map(
    (e, ref): ReadElement => ({
      ref,
      el: {layerNum: 0, numInPage: ref, userData: e.own ? writeTag('aaaaaa', 'b' + (ref + 1)) : '', geometry: {points: [e.a, e.b], penColor: 0, penWidth: e.w * 100}},
      points: [e.a, e.b],
      white: false,
      order: ref,
      straight: true,
      widthPx: e.w,
    }),
  );
  const lines = pageLinesFor(null, SIZE, elements, new Set([0]), [{layerId: 0, name: 'Main Layer'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(120), planOn: 'outlines'};
}
const must = <T extends {plan: Plan | null; message: string}>(a: T): T & {plan: Plan} => {
  if (!a.plan) {
    throw new Error('refused: ' + a.message);
  }
  return a as T & {plan: Plan};
};

const {hypot, max, min} = Math;
/** How far a point lies from the middle of a line, which has round ends. */
function away(x: number, y: number, a: Point, b: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = min(1, max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
  return hypot(x - a.x - t * dx, y - a.y - t * dy);
}

/** Two panels above each other, or beside each other, cut across by one line. */
const PAGES: Record<SplitDirection, (own: boolean) => El[]> = {
  sideBySide: own => [...box(120, 120, 1800, 1100, own), ...box(120, 1148, 1800, 2440, own)],
  stacked: own => [...box(120, 120, 936, 2440, own), ...box(984, 120, 1800, 2440, own)],
};

/**
 * The page as read with the cut on it, then its line moved by 150 and let go. `own` says whose the borders are: this
 * plugin's, which a move takes away, or the user's, which a move covers in white.
 */
function moved(direction: SplitDirection, lean: number, own: boolean) {
  const upright = direction === 'sideBySide';
  const pt = (across: number, along: number): Point => (upright ? {x: across, y: along} : {x: along, y: across});
  const [from, to] = upright ? [120, 1100] : [120, 936];
  const middle = (from + to) / 2;
  const data = fixed<{els: El[]; lines: ReturnType<typeof plannedLines>; gone: ReturnType<typeof removedPageLines>; panels: {point: Point; rects: Rect[]}[]}>('movedNoWhite', () => {
  const els = PAGES[direction](own);
  let done = must(addLine(emptyPlan(pageOf(els)), [pt(400, middle)], {at: pt(900 + lean / 2, middle), direction, options: OPTIONS, snap: false}));
  if (lean !== 0) {
    for (const [grip, across, along] of [['from', 900, from], ['to', 900 + lean, to]] as const) {
      done = must(changeLine(done.plan, {line: done.line!, grip, to: pt(across, along), snap: false})) as typeof done;
    }
  }
  const changes = planChanges(done.plan);
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  const drawn: El[] = [...els.filter((_e, i) => !gone.has(i)), ...plannedLines(changes).filter(l => !l.white).map(l => ({a: l.a, b: l.b, w: l.units / 100, own}))];
  const read = emptyPlan(pageOf(drawn));
  const sides = [pt(400, middle), pt(1500, middle)];
  const at = pt(900 + lean / 2 + lean / 8, middle + (to - from) / 8);
  const held = heldLineAt(read, at, 40, sides)!;
  const line = wholeLine(read, held.ref, sides)!;
  const after = must(changeLine(read, {line: line.ref, grip: 'middle', to: pt(1100 + lean / 2, middle), snap: false})).plan;
  const planned = planChanges(after);
  /** The rectangles of the panel at a point of the side's panel after the move. */
  const rectsAt = (p: Point): Rect[] => {
    const found = panelAtPoint(planWalls(after), SIZE, after.page.margin, p);
    if ('kind' in found) {
      throw new Error('no panel at ' + p.x + ',' + p.y);
    }
    return found.rects;
  };
  const panels = [pt(400, (from + to) / 2), pt(1600, (from + to) / 2)].map(p => ({point: p, rects: rectsAt(p)}));
  return {els: drawn, lines: plannedLines(planned), gone: removedPageLines(planned), panels};
  });
  return {...data, pt, from, to, lean};
}

/** The pixels round the old place that are not as their surroundings: grey inside a selected panel, else white. */
function wrong(scene: ReturnType<typeof moved>, selection: Point[]) {
  const {els, lines, gone} = scene;
  const shades: Rect[] = selection.flatMap(p => scene.panels.find(x => x.point.x === p.x && x.point.y === p.y)!.rects);
  const picture = (x: number, y: number) => {
    const [px, py] = [x / SCALE, y / SCALE];
    let least = 255;
    for (const e of els) {
      const d = away(px, py, e.a, e.b) - e.w / 2;
      least = min(least, d <= 0 ? 0 : d <= SOFT ? 100 : 255);
    }
    return least;
  };
  let tree!: TestRenderer.ReactTestRenderer;
  const view = (part: 'under' | 'over') => (scale: number) => <PlannedLinesView part={part} lines={lines} gone={gone} scale={scale} />;
  act(() => {
    tree = TestRenderer.create(
      <MainPagePicture page={SIZE} pictureUri="file://page.png" shades={shades} outlines={[]} onTap={() => {}} onPictureShown={() => {}} renderUnder={view('under')} renderOver={view('over')} />,
    );
  });
  const area = tree.root.find(n => (n.type as unknown) === 'View' && n.props.testID === 'main-picture-area');
  act(() => area.props.onLayout({nativeEvent: {layout: SHOWN}}));
  // The old borders: the lines of the page that the move takes away or covers.
  // What goes: a line of the page taken away, or the stretch of one that a white mark covers.
  const old: El[] = [
    ...els.filter((_e, i) => gone.some(g => g.ref === i)),
    ...lines.flatMap(l => (l.white ? els.filter(e => away(l.a.x, l.a.y, e.a, e.b) <= 3 && away(l.b.x, l.b.y, e.a, e.b) <= 3).slice(0, 1).map(e => ({...e, a: l.a, b: l.b})) : [])),
  ];
  expect(old.length).toBeGreaterThan(0);
  const near = old.flatMap(e => [e.a, e.b]);
  const xs = near.map(p => (p.x * SCALE + ORIGIN.x) * DENSITY);
  const ys = near.map(p => (p.y * SCALE + ORIGIN.y) * DENSITY);
  const clip = {left: Math.floor(min(...xs)) - 12, right: Math.ceil(max(...xs)) + 12, top: Math.floor(min(...ys)) - 12, bottom: Math.ceil(max(...ys)) + 12};
  const screen = paintScreen((tree.toJSON() as any).children[0], SHOWN, picture, ORIGIN, clip);
  act(() => tree.unmount());
  const black = lines.filter(l => !l.white);
  const staying = els.filter((e, i) => !gone.some(g => g.ref === i) && !lines.some(l => l.white && away(l.a.x, l.a.y, e.a, e.b) <= 3 && away(l.b.x, l.b.y, e.a, e.b) <= 3));
  const inShade = (x: number, y: number) => shades.some(r => x >= r.left && x < r.right && y >= r.top && y < r.bottom);
  const count = {white: 0, grey: 0, rest: 0, seenGrey: 0, seenWhite: 0};
  for (const e of old) {
    const length = hypot(e.b.x - e.a.x, e.b.y - e.a.y);
    for (let y = max(0, clip.top); y < min(screen.height, clip.bottom); y++) {
      for (let x = max(0, clip.left); x < min(screen.width, clip.right); x++) {
        const p = {x: ((x + 0.5) / DENSITY - ORIGIN.x) / SCALE, y: ((y + 0.5) / DENSITY - ORIGIN.y) / SCALE};
        const t = ((p.x - e.a.x) * (e.b.x - e.a.x) + (p.y - e.a.y) * (e.b.y - e.a.y)) / length;
        // Along the old border, away from its ends, and as far to the sides as its soft edge.
        if (t < 20 || t > length - 20 || away(p.x, p.y, e.a, e.b) > e.w / 2 + SOFT) {
          continue;
        }
        // Where a border is now, or one that stays, its ink may show.
        if ([...black.map(l => ({a: l.a, b: l.b, w: l.units / 100})), ...staying].some(k => away(p.x, p.y, k.a, k.b) <= k.w / 2 + SOFT + 4)) {
          continue;
        }
        const around = [-3, 0, 3].flatMap(dx => [-3, 0, 3].map(dy => inShade(p.x + dx, p.y + dy)));
        const got = screen.grey[y * screen.width + x];
        if (around.every(Boolean)) {
          count.seenGrey++;
          count.white += got > GREY + 8 ? 1 : 0;
          count.rest += got < GREY - 8 ? 1 : 0;
        } else if (!around.some(Boolean)) {
          count.seenWhite++;
          count.grey += got > GREY - 8 && got < GREY + 8 ? 1 : 0;
          count.rest += got < 247 && !(got > GREY - 8 && got < GREY + 8) ? 1 : 0;
        }
      }
    }
  }
  return count;
}

describe.each([
  ['upright', 'sideBySide', 0],
  ['level', 'stacked', 0],
  ['slanted, running down', 'sideBySide', 150],
  ['slanted, running across', 'stacked', 150],
] as const)('a line %s, moved and let go', (_name, direction, lean) => {
  describe.each([['this plugin drew', true], ['the user drew', false]] as const)('with borders %s', (_whose, own) => {
    const scene = moved(direction, lean, own);
    const [from, to] = direction === 'sideBySide' ? [120, 1100] : [120, 936];
    // One panel on each side of the line after the move.
    const sides = [scene.pt(400, (from + to) / 2), scene.pt(1600, (from + to) / 2)];

    it.each([
      ['both selected', sides],
      ['the first selected', sides.slice(0, 1)],
      ['the second selected', sides.slice(1)],
      ['none selected', []],
    ] as const)('%s', (_sel, selection) => {
      const {seenGrey, seenWhite, ...found} = wrong(scene, [...selection]);
      expect(seenGrey + seenWhite).toBeGreaterThan(100);
      expect(found).toEqual({white: 0, grey: 0, rest: 0});
    });
  });
});
