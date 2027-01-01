/**
 * What the screen shows at the old place of a dragged line (TASK-0160), pixel by pixel: the picture with its shades, its
 * planned lines and the line's grips, painted by testing/screenPixels.ts.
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
import {addLine, changeLine, emptyPlan, heldLineAt, planChanges, planWalls, pressWay, wholeLine, type Plan, type PlanPage, type WholeLine} from '../src/requests';
import {fixed} from '../testing/fixed';
import {DENSITY, paintScreen, type Screen} from '../testing/screenPixels';

const SIZE = {width: 1920, height: 2560};
/** The picture's size on an A5 X2, in screen units. */
const SHOWN = {width: 615, height: 820};
const SCALE = SHOWN.width / SIZE.width;
/** Where the picture's corner may lie between two screen pixels. */
/** Where the picture's corner may lie between two screen pixels; the tests take turns. */
const ORIGINS = [{x: 30.5, y: 101}, {x: 30, y: 59.3}, {x: 31.27, y: 88.8}];
let turn = 0;
const OPTIONS = {gaps: {sideBySide: 48, stacked: 48}, units: 800, penColor: 0};
const GREY = 179;

type El = {a: Point; b: Point; w: number};
const box = (l: number, t: number, r: number, b: number): El[] =>
  [[l, t, r, t], [l, b, r, b], [l, t, l, b], [r, t, r, b]].map(([x0, y0, x1, y1]) => ({a: {x: x0, y: y0}, b: {x: x1, y: y1}, w: 8}));

function pageOf(els: El[]): PlanPage {
  const elements = els.map(
    (e, ref): ReadElement => ({
      ref,
      el: {layerNum: 0, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [e.a, e.b], penColor: 0, penWidth: e.w * 100}},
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

// Held here: in a test run each look-up of a global such as `Math` is slow, and the loops below make millions.
const {hypot, max, min} = Math;

/** Whether a point lies on a line with round ends. */
function onLine(x: number, y: number, {a, b, w}: El): boolean {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = min(1, max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
  return hypot(x - a.x - t * dx, y - a.y - t * dy) <= w / 2;
}

/** What the screen is drawn from: the held line, the planned lines, the grey of the selected panels and the page's borders. */
type Scene = {line: WholeLine; lines: ReturnType<typeof plannedLines>; gone: ReturnType<typeof removedPageLines>; shades: Rect[]; els: El[]};
type Source = {plan: Plan; at: Point; els: El[]};
function sceneAt(source: () => Source, selection: Point[]): Scene {
  return fixed<Scene>('oldPlacePixels', () => {
    const {plan, at, els} = source();
    const held = heldLineAt(plan, at, 40, selection);
    if (!held) {
      throw new Error('nothing to hold at ' + at.x + ',' + at.y);
    }
    const shades: Rect[] = selection.flatMap(p => {
      const found = panelAtPoint(planWalls(plan), SIZE, plan.page.margin, p);
      if ('kind' in found) {
        throw new Error('no panel at ' + p.x + ',' + p.y);
      }
      return found.rects;
    });
    const changes = planChanges(plan);
    return {line: wholeLine(plan, held.ref, selection)!, lines: plannedLines(changes), gone: removedPageLines(changes), shades, els};
  });
}

/** The screen before a drag of the middle grip, and during it. */
function screens(scene: Scene, origin: Point): {before: Screen; during: Screen} {
  /** The screen pixels round the old place: nothing else is looked at. */
  const ends = (scene.line.pieces ?? [scene.line]).flatMap(p => p.ends);
  const [xs, ys] = [ends.map(e => (e.x * SCALE + origin.x) * DENSITY), ends.map(e => (e.y * SCALE + origin.y) * DENSITY)];
  const clip = {left: Math.floor(Math.min(...xs)) - 60, right: Math.ceil(Math.max(...xs)) + 60, top: Math.floor(Math.min(...ys)) - 60, bottom: Math.ceil(Math.max(...ys)) + 60};
  const {line, shades, els, lines, gone} = scene;
  const picture = (x: number, y: number) => (els.some(e => onLine(x / SCALE, y / SCALE, e)) ? 0 : 255);
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(
      <MainPagePicture
        page={SIZE}
        pictureUri="file://page.png"
        shades={shades}
        outlines={[]}
        onTap={() => {}}
        onPictureShown={() => {}}
        line={{held: line, slants: true, snap: false, working: false}}
        renderUnder={scale => <PlannedLinesView part="under" lines={lines} gone={gone} scale={scale} />}
        renderOver={scale => <PlannedLinesView part="over" lines={lines} gone={gone} scale={scale} />}
      />,
    );
  });
  const area = tree.root.find(n => (n.type as unknown) === 'View' && n.props.testID === 'main-picture-area');
  act(() => area.props.onLayout({nativeEvent: {layout: SHOWN}}));
  const paint = () => {
    const json = tree.toJSON() as any;
    // The grips, the dashes and the label are left out: the dots would hide the ends of the old place, and the dashes are no
    // border.
    const bare = (n: any): any => ({...n, children: (n.children ?? []).filter((c: any) => !['line-grips', 'line-dashes', 'line-label'].includes(c.props?.testID)).map((c: any) => (typeof c === 'string' ? c : bare(c)))});
    return paintScreen(bare(json.children[0]), SHOWN, picture, origin, clip);
  };
  const before = paint();
  const grip = tree.root.findAll(n => (n.type as unknown) === 'View' && n.props.testID === 'line-grip').pop()!;
  const event = (dx: number, dy: number) => ({nativeEvent: {pageX: 300 + dx, pageY: 300 + dy, locationX: 28, locationY: 28}});
  const across = line.direction === 'sideBySide';
  act(() => grip.props.onResponderGrant(event(0, 0)));
  act(() => grip.props.onResponderMove(event(across ? 90 : 0, across ? 0 : 90)));
  const during = paint();
  act(() => tree.unmount());
  return {before, during};
}

/**
 * The pixels of the old place that are not as their surroundings: along each piece, between the borders it ends on and as
 * wide as its gap and two borders of 8, grey beside a selected panel and white elsewhere. Also the
 * pixels of the borders the pieces end on that are no longer black.
 */
function wrong(scene: Scene, origin: Point, selected: (side: 1 | -1, piece: number) => boolean, endHalf = 4): {white: number; grey: number; black: number; lostBorder: number; seen: number} {
  const {before, during} = screens(scene, origin);
  const pieces = scene.line.pieces ?? [scene.line];
  const count = {white: 0, grey: 0, black: 0, lostBorder: 0, seen: 0};
  const px = SCALE * DENSITY;
  /** One screen pixel, in page pixels: the pixels on an edge may go either way. */
  const one = 1 / px;
  pieces.forEach((piece, i) => {
    const [a, b] = piece.ends;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const d = {x: (b.x - a.x) / length, y: (b.y - a.y) / length};
    const n = {x: -d.y, y: d.x};
    /** How far a point lies inside the borders the piece ends on, from their middles. */
    // What does not depend on the point is worked out once: this is asked about every pixel.
    const across = piece.borders.map(([u, v], k) => {
      const l = Math.hypot(v.x - u.x, v.y - u.y);
      const m = {x: -(v.y - u.y) / l, y: (v.x - u.x) / l};
      return {m, sign: Math.sign((d.x * m.x + d.y * m.y) * (k === 0 ? 1 : -1)), e: piece.ends[k]};
    });
    const inside = (p: Point) => {
      let least = Infinity;
      for (let k = 0; k < across.length; k++) {
        const {m, sign, e} = across[k];
        least = Math.min(least, sign * ((p.x - e.x) * m.x + (p.y - e.y) * m.y));
      }
      return least;
    };
    const reach = piece.gap / 2 + 4;
    const corners = [a, b].flatMap(e => [-1, 1].map(s => ({x: (e.x + s * (reach + 8) * n.x) * SCALE + origin.x, y: (e.y + s * (reach + 8) * n.y) * SCALE + origin.y})));
    const span = (values: number[]): [number, number] => [Math.max(0, Math.floor(Math.min(...values) * DENSITY) - 12), Math.ceil(Math.max(...values) * DENSITY) + 12];
    const [west, east] = span(corners.map(c => c.x));
    const [top, bottom] = span(corners.map(c => c.y));
    for (let y = top; y < Math.min(bottom, during.height); y++) {
      for (let x = west; x < Math.min(east, during.width); x++) {
        const p = {x: ((x + 0.5) / DENSITY - origin.x) / SCALE, y: ((y + 0.5) / DENSITY - origin.y) / SCALE};
        const t = (p.x - a.x) * d.x + (p.y - a.y) * d.y;
        const u = (p.x - a.x) * n.x + (p.y - a.y) * n.y;
        if (t < -8 || t > length + 8 || Math.abs(u) > reach - one) {
          continue;
        }
        const k = y * during.width + x;
        const into = inside(p);
        if (into <= endHalf - one && into >= -endHalf + one) {
          // On a border the piece ends on: what was black there stays black.
          count.lostBorder += before.grey[k] < 60 && during.grey[k] > 60 ? 1 : 0;
        } else if (into > endHalf + 2 * one) {
          const left = selected(-1, i);
          const right = selected(1, i);
          if (left !== right && Math.abs(u) < 2 * one) {
            continue;
          }
          const grey = u < 0 ? left : right;
          const got = during.grey[k];
          count.seen++;
          count.white += grey && got > GREY + 8 ? 1 : 0;
          count.grey += !grey && got < 247 && got > 60 ? 1 : 0;
          count.black += got < (grey ? GREY - 8 : 247) && (grey || got <= 60) ? 1 : 0;
        }
      }
    }
  });
  return count;
}
const CLEAN = {white: 0, grey: 0, black: 0, lostBorder: 0};
const check = (scene: Scene, selected: (side: 1 | -1, piece: number) => boolean) => {
  const {seen, ...found} = wrong(scene, ORIGINS[turn++ % ORIGINS.length], selected);
  expect(seen).toBeGreaterThan(1000);
  expect(found).toEqual(CLEAN);
};

// With the line running down, side 1 of it is the left panel (the unit across it points to the left).
const LEFT = 1;

describe.each([['planned', false], ['on the page', true]] as const)('a Grid of 2 by 4 on an empty page (the log of 14:43), %s', (_how, onPage) => {
  const source = (at: Point) => (): Source => {
    const planned = must(pressWay(emptyPlan(pageOf([])), [{x: 960, y: 1280}], {kind: 'grid', across: 2, down: 4}, OPTIONS)).plan;
    const els = onPage ? plannedLines(planChanges(planned)).map(l => ({a: l.a, b: l.b, w: l.units / 100})) : [];
    return {plan: onPage ? emptyPlan(pageOf(els)) : planned, at, els};
  };
  /** Three of the four rows, so the line is held in three pieces and two places where they end show. */
  const rows = [392, 984, 1576];
  const beside = (xs: readonly number[]) => rows.flatMap(y => xs.map(x => ({x, y})));

  it.each([
    ['both sides selected', [500, 1400], () => true],
    ['the left side selected', [500], (s: number) => s === LEFT],
    ['the right side selected', [1400], (s: number) => s !== LEFT],
  ] as const)('a line held in three pieces, %s', (_name, xs, selected) => {
    const scene = sceneAt(source({x: 960, y: 392}), beside(xs));
    expect(scene.line.pieces).toHaveLength(3);
    check(scene, selected);
  });

  it('the line with none selected', () => {
    check(sceneAt(source({x: 960, y: 392}), []), () => false);
  });
});

/** Two panels above each other, or beside each other, to cut across both. */
const PAGES: Record<SplitDirection, El[]> = {
  sideBySide: [...box(120, 120, 1800, 1100), ...box(120, 1148, 1800, 2440)],
  stacked: [...box(120, 120, 936, 2440), ...box(984, 120, 1800, 2440)],
};
/** The page with both cut by one straight line, or by a slanted one: planned, or as the next opening reads it. */
function cut(direction: SplitDirection, lean: number, onPage: boolean): Source {
  const upright = direction === 'sideBySide';
  const pt = (across: number, along: number): Point => (upright ? {x: across, y: along} : {x: along, y: across});
  const [from, to] = upright ? [120, 1100] : [120, 936];
  const middle = (from + to) / 2;
  const els = PAGES[direction];
  let done = must(addLine(emptyPlan(pageOf(els)), [pt(400, middle)], {at: pt(900 + lean / 2, middle), direction, options: OPTIONS, snap: false}));
  if (lean !== 0) {
    for (const [grip, across, along] of [['from', 900, from], ['to', 900 + lean, to]] as const) {
      done = must(changeLine(done.plan, {line: done.line!, grip, to: pt(across, along), snap: false})) as typeof done;
    }
  }
  const at = pt(900 + lean / 2 + lean / 8, middle + (to - from) / 8);
  if (!onPage) {
    return {plan: done.plan, els, at};
  }
  const changes = planChanges(done.plan);
  const gone = new Set(removedPageLines(changes).map(l => l.ref));
  const drawn = [...els.filter((_e, i) => !gone.has(i)), ...plannedLines(changes).map(l => ({a: l.a, b: l.b, w: l.units / 100}))];
  return {plan: emptyPlan(pageOf(drawn)), els: drawn, at};
}

describe.each([
  ['upright', 'sideBySide', 0],
  ['level', 'stacked', 0],
  ['slanted, running down', 'sideBySide', 150],
  ['slanted, running across', 'stacked', 150],
] as const)('a line %s', (_name, direction, lean) => {
  /** The side of the line toward the left of the page, or the top. */
  const FIRST = direction === 'sideBySide' ? LEFT : -1;

  describe.each([['planned', false], ['on the page', true]] as const)('%s', (_how, onPage) => {
    const source = () => cut(direction, lean, onPage);
    // The two sides of the line, and one of them, as `cut` names them.
    const [from, to] = direction === 'sideBySide' ? [120, 1100] : [120, 936];
    const along = (a: number): Point => (direction === 'sideBySide' ? {x: a, y: (from + to) / 2} : {x: (from + to) / 2, y: a});
    const sides = [along(400), along(1500)];
    it('with both sides selected', () => {
      check(sceneAt(source, sides), () => true);
    });
    it('with one side selected', () => {
      check(sceneAt(source, [sides[0]]), s => s === FIRST);
    });
    it('with none selected', () => {
      const scene = sceneAt(source, []);
      check(scene, () => false);
    });
  });
});
