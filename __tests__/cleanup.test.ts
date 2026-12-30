/**
 * TASK-0050: the rules of the clean-up press (src/cleanup.ts). Strokes across a border are cut at the border's inner edge,
 * strokes wholly outside every panel are deleted, strokes inside are left, and a stroke the user partly erased is never
 * cut. The pixel tests draw the cut pieces with a model of the pen's ink: a round end reaches half the drawn width past
 * its last point, the marker's flat end half a width along the stroke and half a width to each side.
 */
import type {Point} from '../src/geometry';
import {
  MARKER_ENDS_MESSAGE,
  MARKER_PEN_TYPE,
  MIN_LAST_STRETCH_PX,
  NO_PANELS_MESSAGE,
  PAGE_CHANGED_MESSAGE,
  clearanceAt,
  cleanUpMessage,
  cutStroke,
  flatReach,
  insideOfBorders,
  isPartlyErased,
  lineMiddle,
  partlyErasedLine,
  penReach,
  planCleanUp,
  unreadableLine,
  type CleanPanel,
  type CleanRead,
  type CleanUpCounts,
  type CleanUpSettings,
  type CutPiece,
  type StrokePlan,
} from '../src/cleanup';

// ---- The page of the tests ------------------------------------------------------------------------------------------

/** Two panels side by side. Border pixels 957 to 962 (6 px) on the left panel's right and 1017..1022 on the right panel's left. */
const LEFT: CleanPanel = {outline: [{x: 126, y: 126}, {x: 957, y: 126}, {x: 957, y: 1000}, {x: 126, y: 1000}]};
const RIGHT: CleanPanel = {outline: [{x: 1023, y: 126}, {x: 1794, y: 126}, {x: 1794, y: 1000}, {x: 1023, y: 1000}]};
const PANELS = [LEFT, RIGHT];
const SETTINGS: CleanUpSettings = {layerIds: [0, 1], across: 'cut'};

const FINELINER = 10;
const PRESSURE = 1;
const CALLIGRAPHY = 15;

/** A straight stroke from a to b with a point every 'step' pixels, on whole pixels. */
function line(a: Point, b: Point, step = 3): Point[] {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    out.push({x: Math.round(a.x + ((b.x - a.x) * i) / n), y: Math.round(a.y + ((b.y - a.y) * i) / n)});
  }
  return out.filter((p, i) => i === 0 || p.x !== out[i - 1].x || p.y !== out[i - 1].y);
}

let nextNum = 1;
/** A pen stroke as read from the page. */
function stroke(points: Point[] | null, o: {penType?: number; thickness?: number; layer?: number; color?: number; userData?: string; contours?: Point[][]; lists?: Record<string, unknown[]>} = {}): CleanRead {
  return {
    el: {
      type: 0,
      numInPage: nextNum++,
      layerNum: o.layer ?? 0,
      userData: o.userData,
      thickness: o.thickness ?? 1000,
      stroke: {penColor: o.color ?? 0, penType: o.penType ?? FINELINER},
      recognizeResult: {up_left_point_x: 0, up_left_point_y: 0, down_right_point_x: 1, down_right_point_y: 1, other: 'kept'},
    },
    points,
    lists: o.lists,
    contours: o.contours ?? (points ? [] : null),
  };
}

function only(reads: CleanRead[], panels = PANELS, settings = SETTINGS): StrokePlan {
  return planCleanUp(reads, panels, settings).strokes[0];
}

function piecesOf(p: StrokePlan): CutPiece[] {
  if (p.action !== 'cut') {
    throw new Error('not cut: ' + JSON.stringify(p));
  }
  return p.pieces;
}

const middle = (p: Point): Point => ({x: p.x + 0.5, y: p.y + 0.5});

/** How far the ink of a piece reaches outside a panel at its worst: the least clearance of any end or point, less its reach. */
function worstWhite(piece: CutPiece, panel: CleanPanel, penType: number, thickness: number): number {
  const {shape, widthPx} = penReach(penType, thickness);
  const pts = piece.points;
  let worst = Infinity;
  pts.forEach((p, i) => {
    const c = clearanceAt(panel.outline, middle(p));
    let reach = widthPx / 2;
    if (shape === 'flat' && (i === 0 || i === pts.length - 1) && pts.length > 1) {
      const q = i === 0 ? pts[1] : pts[pts.length - 2];
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      reach = flatReach(widthPx, {x: (p.x - q.x) / d, y: (p.y - q.y) / d}, c.away);
    }
    worst = Math.min(worst, c.clearance - reach);
  });
  return worst;
}

// ---- A pixel model of the pen's ink -----------------------------------------------------------------------------

const distToSegment = (p: Point, a: Point, b: Point): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
};

type Seg = {a: Point; b: Point; flatA: boolean; flatB: boolean};

/**
 * The stretches of ink of a piece: the path through the points' middles. A round pen has round ends. The marker's ends are
 * flat: its first and last stretch run on half a width past the end point and stop square there.
 */
function segmentsOf(points: Point[], widthPx: number, flat: boolean): Seg[] {
  const half = widthPx / 2;
  const m = points.map(middle);
  if (m.length === 1) {
    return [{a: m[0], b: m[0], flatA: false, flatB: false}];
  }
  const out = (end: Point, prev: Point): Point => {
    const d = Math.hypot(end.x - prev.x, end.y - prev.y);
    return {x: end.x + ((end.x - prev.x) / d) * half, y: end.y + ((end.y - prev.y) / d) * half};
  };
  if (flat) {
    m[0] = out(m[0], m[1]);
    m[m.length - 1] = out(m[m.length - 1], m[m.length - 2]);
  }
  return m.slice(1).map((b, i) => ({a: m[i], b, flatA: flat && i === 0, flatB: flat && i === m.length - 2}));
}

/** True when a stretch of ink covers the pixel (x, y): its middle lies less than half the width from the stretch. */
function covers(s: Seg, half: number, x: number, y: number): boolean {
  const c = {x: x + 0.5, y: y + 0.5};
  const dx = s.b.x - s.a.x;
  const dy = s.b.y - s.a.y;
  const l = Math.hypot(dx, dy);
  if (l === 0) {
    return Math.hypot(c.x - s.a.x, c.y - s.a.y) < half;
  }
  const along = ((c.x - s.a.x) * dx + (c.y - s.a.y) * dy) / l;
  const across = Math.abs((c.x - s.a.x) * dy - (c.y - s.a.y) * dx) / l;
  if (along >= 0 && along <= l) {
    return across < half;
  }
  if (along < 0) {
    return !s.flatA && Math.hypot(along, across) < half;
  }
  return !s.flatB && Math.hypot(along - l, across) < half;
}

/** Every ink pixel of the pieces inside a window. */
function inkPixels(pieces: CutPiece[], widthPx: number, flat: boolean, win: {left: number; top: number; right: number; bottom: number}): Point[] {
  const half = widthPx / 2;
  const segs = pieces
    .flatMap(p => segmentsOf(p.points, widthPx, flat))
    .filter(s => Math.max(s.a.x, s.b.x) + half >= win.left && Math.min(s.a.x, s.b.x) - half <= win.right + 1 && Math.max(s.a.y, s.b.y) + half >= win.top && Math.min(s.a.y, s.b.y) - half <= win.bottom + 1);
  const out: Point[] = [];
  for (let y = win.top; y <= win.bottom; y++) {
    // Only the segments the row touches are asked about its pixels.
    const row = segs.filter(s => Math.max(s.a.y, s.b.y) + half >= y && Math.min(s.a.y, s.b.y) - half <= y + 1);
    for (let x = win.left; row.length > 0 && x <= win.right; x++) {
      if (row.some(s => covers(s, half, x, y))) {
        out.push({x, y});
      }
    }
  }
  return out;
}

beforeEach(() => {
  nextNum = 1;
});

describe('TASK-0050', () => {
  describe('the reach of each pen', () => {
    test('a round pen reaches half its drawn width past its last point; one width unit draws 1/96 px', () => {
      expect(penReach(FINELINER, 1000)).toEqual({shape: 'round', widthPx: 1000 / 96, reach: 1000 / 192});
      expect(penReach(PRESSURE, 900).shape).toBe('round');
      expect(penReach(PRESSURE, 900).reach).toBeCloseTo(4.6875);
      expect(penReach(CALLIGRAPHY, 2400).shape).toBe('round');
      expect(penReach(CALLIGRAPHY, 2400).reach).toBeCloseTo(12.5);
      expect(penReach(16, 600).reach).toBeCloseTo(3.125);
      expect(penReach(undefined, 960).shape).toBe('round');
    });

    test('the marker ends flat: half its width straight at the border, more when it meets the border at a slant', () => {
      const marker = penReach(MARKER_PEN_TYPE, 3800);
      expect(marker.shape).toBe('flat');
      expect(marker.widthPx).toBeCloseTo(39.58, 1);
      expect(flatReach(40, {x: 1, y: 0}, {x: 1, y: 0})).toBeCloseTo(20);
      const d = Math.SQRT1_2;
      expect(flatReach(40, {x: d, y: d}, {x: 1, y: 0})).toBeCloseTo(40 * Math.SQRT1_2);
    });
  });

  describe('the panels', () => {
    test('a line this plugin planned at 710, 8 px wide, has its middle at 711; 9 px wide at 710.5', () => {
      expect(lineMiddle(710, 8)).toBe(711);
      expect(lineMiddle(710, 9)).toBe(710.5);
      expect(lineMiddle(710, 6)).toBe(711);
    });

    test('the inside of a rectangle of 6 px borders lies 3 px in from their middles', () => {
      const p = insideOfBorders([{x: 120, y: 120}, {x: 960, y: 120}, {x: 960, y: 1000}, {x: 120, y: 1000}], [6, 6, 6, 6]);
      expect(p.outline.map(q => ({x: Math.round(q.x * 1000) / 1000, y: Math.round(q.y * 1000) / 1000}))).toEqual([
        {x: 123, y: 123},
        {x: 957, y: 123},
        {x: 957, y: 997},
        {x: 123, y: 997},
      ]);
    });

    test('the inside of a panel with a slanted side runs parallel to that side', () => {
      const p = insideOfBorders([{x: 120, y: 120}, {x: 900, y: 120}, {x: 1000, y: 1000}, {x: 120, y: 1000}], [6, 6, 6, 6]);
      const c = clearanceAt(p.outline, {x: 950, y: 560});
      // The middle line passes x 950 at y 560; the inside starts 3 px in, square to the slant.
      expect(c.clearance).toBeCloseTo(-3, 5);
    });
  });

  describe('sorting the strokes', () => {
    test('a stroke wholly inside a panel is left', () => {
      const p = only([stroke(line({x: 300, y: 300}, {x: 800, y: 600}))]);
      expect(p).toMatchObject({action: 'leave', why: 'inside'});
    });

    test('a stroke wholly outside every panel is deleted: in the gap and in the margin', () => {
      const plan = planCleanUp([stroke(line({x: 980, y: 200}, {x: 1000, y: 900})), stroke(line({x: 20, y: 1200}, {x: 1800, y: 1300}))], PANELS, SETTINGS);
      expect(plan.strokes.map(s => [s.action, s.action === 'delete' ? s.why : ''])).toEqual([
        ['delete', 'outside'],
        ['delete', 'outside'],
      ]);
      expect(plan.deletes).toEqual([1, 2]);
      expect(plan.counts.deleted).toBe(2);
      expect(plan.message).toEqual([]);
    });

    test('a stroke across an upright border is cut at its inner edge, and the ink stops 0 to 1 px short of it', () => {
      const pieces = piecesOf(only([stroke(line({x: 600, y: 500}, {x: 990, y: 500}))]));
      expect(pieces).toHaveLength(1);
      const last = pieces[0].points[pieces[0].points.length - 1];
      const inkRight = last.x + 0.5 + 1000 / 192;
      expect(inkRight).toBeLessThanOrEqual(957);
      expect(inkRight).toBeGreaterThan(956);
      expect(pieces[0].points[0]).toEqual({x: 600, y: 500});
    });

    test('a stroke across the gap becomes one piece in each panel', () => {
      const pieces = piecesOf(only([stroke(line({x: 700, y: 400}, {x: 1300, y: 700}))]));
      expect(pieces.map(p => p.panel)).toEqual([0, 1]);
      expect(worstWhite(pieces[0], LEFT, FINELINER, 1000)).toBeGreaterThanOrEqual(0);
      expect(worstWhite(pieces[1], RIGHT, FINELINER, 1000)).toBeGreaterThanOrEqual(0);
      expect(worstWhite(pieces[0], LEFT, FINELINER, 1000)).toBeLessThan(1.5);
    });

    test('a stroke that leaves a panel and comes back becomes two pieces in it', () => {
      const pts = [...line({x: 700, y: 300}, {x: 990, y: 400}), ...line({x: 990, y: 400}, {x: 700, y: 500}).slice(1)];
      const pieces = piecesOf(only([stroke(pts)]));
      expect(pieces.map(p => p.panel)).toEqual([0, 0]);
    });

    test('a stroke across a slanted border is cut square to the slant', () => {
      const slanted = insideOfBorders([{x: 120, y: 120}, {x: 900, y: 120}, {x: 1000, y: 1000}, {x: 120, y: 1000}], [6, 6, 6, 6]);
      const pieces = piecesOf(only([stroke(line({x: 600, y: 560}, {x: 1100, y: 560}))], [slanted]));
      expect(pieces).toHaveLength(1);
      const white = worstWhite(pieces[0], slanted, FINELINER, 1000);
      expect(white).toBeGreaterThanOrEqual(0);
      expect(white).toBeLessThan(1.5);
    });

    test('a stroke into an L-shaped panel is cut at its inner corner too', () => {
      const ell: CleanPanel = {outline: [{x: 100, y: 100}, {x: 500, y: 100}, {x: 500, y: 300}, {x: 300, y: 300}, {x: 300, y: 500}, {x: 100, y: 500}]};
      const pieces = piecesOf(only([stroke(line({x: 200, y: 200}, {x: 600, y: 600}))], [ell]));
      expect(pieces).toHaveLength(1);
      expect(worstWhite(pieces[0], ell, FINELINER, 1000)).toBeGreaterThanOrEqual(0);
    });

    test('the cut ends are whole pixels, and the last stretch to each is at least 8 px long', () => {
      const pieces = piecesOf(only([stroke(line({x: 700, y: 400}, {x: 1300, y: 760}, 2))]));
      for (const piece of pieces) {
        const pts = piece.points;
        for (const p of pts) {
          expect(Number.isInteger(p.x) && Number.isInteger(p.y)).toBe(true);
        }
      }
      const head = pieces[1].points;
      const tail = pieces[0].points;
      expect(Math.hypot(head[1].x - head[0].x, head[1].y - head[0].y)).toBeGreaterThanOrEqual(MIN_LAST_STRETCH_PX);
      const n = tail.length;
      expect(Math.hypot(tail[n - 1].x - tail[n - 2].x, tail[n - 1].y - tail[n - 2].y)).toBeGreaterThanOrEqual(MIN_LAST_STRETCH_PX);
    });

    test('a stroke whose own end lies on the border loses that end too', () => {
      const pieces = piecesOf(only([stroke(line({x: 700, y: 500}, {x: 955, y: 500}))]));
      const last = pieces[0].points[pieces[0].points.length - 1];
      expect(last.x + 0.5 + 1000 / 192).toBeLessThanOrEqual(957);
    });

    test('no piece is shorter than its reach: a stroke that pokes a few pixels into a panel is deleted', () => {
      const plan = only([stroke(line({x: 990, y: 500}, {x: 945, y: 500}, 2))]);
      expect(plan).toMatchObject({action: 'delete', why: 'nothing-inside'});
      for (let i = 0; i < 40; i++) {
        const a = {x: 900 + ((i * 37) % 160), y: 200 + ((i * 53) % 600)};
        const b = {x: 920 + ((i * 71) % 140), y: 180 + ((i * 29) % 640)};
        const cut = cutStroke(line(a, b, 2), MARKER_PEN_TYPE, 3800, PANELS);
        if (cut.kind === 'cut') {
          for (const piece of cut.pieces) {
            expect(piece.length).toBeGreaterThanOrEqual(piece.reach);
          }
        }
      }
    });

    test('the Remove setting deletes a stroke across a border whole', () => {
      const p = only([stroke(line({x: 700, y: 400}, {x: 1300, y: 700}))], PANELS, {...SETTINGS, across: 'remove'});
      expect(p).toMatchObject({action: 'delete', why: 'across'});
    });

    test('only the ticked layers are cleaned, and never the template', () => {
      const out = stroke(line({x: 980, y: 200}, {x: 1000, y: 900}), {layer: 2});
      const bg = stroke(line({x: 980, y: 200}, {x: 1000, y: 900}), {layer: -1});
      const plan = planCleanUp([out, bg], PANELS, {layerIds: [0, -1], across: 'cut'});
      expect(plan.strokes.map(s => s.action === 'leave' && s.why)).toEqual(['layer', 'layer']);
    });

    test('with no panel on the page nothing changes, and the message says so', () => {
      const plan = planCleanUp([stroke(line({x: 980, y: 200}, {x: 1000, y: 900}))], [], SETTINGS);
      expect(plan.strokes[0].action).toBe('leave');
      expect(plan.deletes).toEqual([]);
      expect(plan.message).toEqual([NO_PANELS_MESSAGE]);
    });
  });

  describe('the marker', () => {
    test('a marker stroke is cut the same way, its flat end stops short of the border, and the message warns of uneven ends', () => {
      const plan = planCleanUp([stroke(line({x: 600, y: 400}, {x: 1300, y: 640}), {penType: MARKER_PEN_TYPE, thickness: 3800})], PANELS, SETTINGS);
      const p = plan.strokes[0];
      expect(p).toMatchObject({action: 'cut', marker: true});
      const pieces = piecesOf(p);
      expect(pieces).toHaveLength(2);
      expect(worstWhite(pieces[0], LEFT, MARKER_PEN_TYPE, 3800)).toBeGreaterThanOrEqual(0);
      expect(worstWhite(pieces[1], RIGHT, MARKER_PEN_TYPE, 3800)).toBeGreaterThanOrEqual(0);
      expect(plan.counts.markerCut).toBe(1);
      expect(plan.message).toEqual([MARKER_ENDS_MESSAGE]);
    });
  });

  describe('a stroke the user partly erased', () => {
    const box = (l: number, t: number, r: number, b: number): Point[] => [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}];

    test('is known by its empty points and its outline', () => {
      expect(isPartlyErased(stroke([], {contours: [box(10, 10, 20, 20)]}))).toBe(true);
      expect(isPartlyErased(stroke([], {contours: []}))).toBe(false);
      expect(isPartlyErased(stroke(null, {contours: [box(10, 10, 20, 20)]}))).toBe(false);
      expect(isPartlyErased(stroke([{x: 1, y: 1}], {contours: [box(10, 10, 20, 20)]}))).toBe(false);
    });

    test('inside a panel or across a border it is left as it is and counted; wholly outside it is deleted', () => {
      const inside = stroke([], {contours: [box(300, 300, 400, 320)]});
      const across = stroke([], {contours: [box(900, 300, 1100, 320)]});
      const outside = stroke([], {contours: [box(970, 300, 1010, 900)]});
      const touching = stroke([], {contours: [box(957.5, 300, 1010, 900)]});
      const plan = planCleanUp([inside, across, outside, touching], PANELS, SETTINGS);
      expect(plan.strokes.map(s => [s.action, 'why' in s ? s.why : ''])).toEqual([
        ['leave', 'partly-erased'],
        ['leave', 'partly-erased'],
        ['delete', 'partly-erased-outside'],
        ['leave', 'partly-erased'],
      ]);
      expect(plan.counts).toMatchObject({partlyErasedLeft: 3, partlyErasedDeleted: 1, deleted: 1, cut: 0});
      expect(plan.message).toEqual([partlyErasedLine(3)]);
    });

    test('an outline that holds a whole panel is not outside it', () => {
      const small: CleanPanel = {outline: box(500, 500, 520, 520)};
      const plan = planCleanUp([stroke([], {contours: [box(400, 400, 600, 600)]})], [small], SETTINGS);
      expect(plan.strokes[0]).toMatchObject({action: 'leave', why: 'partly-erased'});
    });

    test('is never cut, even with the Remove setting', () => {
      const plan = planCleanUp([stroke([], {contours: [box(900, 300, 1100, 320)]})], PANELS, {...SETTINGS, across: 'remove'});
      expect(plan.strokes[0]).toMatchObject({action: 'leave', why: 'partly-erased'});
    });
  });

  describe('what is never touched', () => {
    const across = (): Point[] => line({x: 700, y: 400}, {x: 1300, y: 700});

    test("this plugin's lines and white marks, white strokes, headings and links, lines and shapes, pictures and text", () => {
      const own = stroke(across(), {userData: 'cp1|k3x9a2|b1'});
      const ownMark = stroke(across(), {userData: 'cp2|k3x9a2|w1'});
      const white = stroke(across(), {color: 254});
      const headingStroke = stroke(across());
      const heading: CleanRead = {el: {type: 100, numInPage: nextNum++, layerNum: 0, title: {controlTrailNums: [headingStroke.el.numInPage as number]}}, points: null};
      const linkStroke = stroke(across());
      const link: CleanRead = {el: {type: 600, numInPage: nextNum++, layerNum: 0, link: {controlTrailNums: [linkStroke.el.numInPage as number]}}, points: null};
      const straight: CleanRead = {el: {type: 700, numInPage: nextNum++, layerNum: 0, geometry: {type: 'straightLine', points: [{x: 960, y: 100}, {x: 960, y: 1000}], penColor: 0}}, points: null};
      const shape: CleanRead = {el: {type: 700, numInPage: nextNum++, layerNum: 0, geometry: {type: 'GEO_polygon', points: [{x: 970, y: 100}, {x: 990, y: 100}, {x: 990, y: 300}], penColor: 0}}, points: null};
      const picture: CleanRead = {el: {type: 200, numInPage: nextNum++, layerNum: 0}, points: null};
      const text: CleanRead = {el: {type: 500, numInPage: nextNum++, layerNum: 0}, points: null};
      const plan = planCleanUp([own, ownMark, white, headingStroke, heading, linkStroke, link, straight, shape, picture, text], PANELS, SETTINGS);
      expect(plan.strokes.map(s => (s.action === 'leave' ? s.why : s.action))).toEqual([
        'own',
        'own',
        'white',
        'heading',
        'not-a-stroke',
        'heading',
        'not-a-stroke',
        'line-or-shape',
        'line-or-shape',
        'not-a-stroke',
        'not-a-stroke',
      ]);
      expect(plan.deletes).toEqual([]);
      expect(plan.message).toEqual([]);
    });

    test('a stroke with no points, no outline or no width is left and counted as unreadable', () => {
      const plan = planCleanUp([stroke(null), stroke([], {contours: []}), stroke(across(), {thickness: 0})], PANELS, SETTINGS);
      expect(plan.strokes.map(s => s.action === 'leave' && s.why)).toEqual(['unreadable', 'unreadable', 'unreadable']);
      expect(plan.message).toEqual([unreadableLine(3)]);
    });
  });

  describe('the lists of a cut stroke', () => {
    test('every list as long as the points is cut the same way; the new pressure lies between its neighbours; recognPoints get the new point', () => {
      const pts = line({x: 900, y: 500}, {x: 1000, y: 500}, 4);
      const n = pts.length;
      const lists = {
        pressures: pts.map((_, i) => 1000 + i * 10),
        flagDraw: pts.map(() => 1),
        recognPoints: pts.map((p, i) => ({x: p.x, y: p.y, flag: 0, timestamp: i})),
        markPenDirection: [{x: 0, y: 0}, {x: 0, y: 0}],
        eraseLineTrailNums: [],
        contoursSrc: [[{x: 1, y: 1}]],
      };
      const p = piecesOf(only([stroke(pts, {lists})]));
      expect(p).toHaveLength(1);
      const piece = p[0];
      const m = piece.points.length;
      expect(piece.lists.pressures).toHaveLength(m);
      expect(piece.lists.flagDraw).toHaveLength(m);
      expect(piece.lists.recognPoints).toHaveLength(m);
      expect(Object.keys(piece.lists).sort()).toEqual(['flagDraw', 'pressures', 'recognPoints']);
      expect(piece.asRead.sort()).toEqual(['contoursSrc', 'eraseLineTrailNums', 'markPenDirection']);
      const end = piece.points[m - 1];
      expect(piece.lists.recognPoints[m - 1]).toMatchObject({x: end.x, y: end.y});
      const pr = piece.lists.pressures as number[];
      expect(pr[m - 1]).toBeGreaterThanOrEqual(pr[m - 2]);
      expect(pr[m - 1]).toBeLessThanOrEqual(1000 + (n - 1) * 10);
      expect(pr.slice(0, m - 1)).toEqual(lists.pressures.slice(0, m - 1));
    });

    test('the box in recognizeResult fits the new points; its other fields stay', () => {
      const piece = piecesOf(only([stroke(line({x: 600, y: 400}, {x: 1300, y: 700}))]))[0];
      const xs = piece.points.map(p => p.x);
      const ys = piece.points.map(p => p.y);
      expect(piece.box).toEqual({left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)});
      expect(piece.recognizeResult).toEqual({
        up_left_point_x: piece.box.left,
        up_left_point_y: piece.box.top,
        down_right_point_x: piece.box.right,
        down_right_point_y: piece.box.bottom,
        other: 'kept',
      });
    });
  });

  describe('the message', () => {
    const none: CleanUpCounts = {deleted: 0, cut: 0, pieces: 0, markerCut: 0, partlyErasedLeft: 0, partlyErasedDeleted: 0, unreadable: 0};

    test('nothing to say: no sentence, even after cuts and deletes', () => {
      expect(cleanUpMessage({...none, deleted: 4, cut: 3, pieces: 5}, true)).toEqual([]);
    });

    test('one sentence per thing to say', () => {
      expect(partlyErasedLine(3)).toBe('3 strokes you partly erased were left as they are.');
      expect(partlyErasedLine(1)).toBe('1 stroke you partly erased was left as it is.');
      expect(unreadableLine(2)).toBe('2 strokes could not be read and were left as they are.');
      expect(unreadableLine(1)).toBe('1 stroke could not be read and was left as it is.');
      expect(MARKER_ENDS_MESSAGE).toBe('Marker ends may be uneven where they were cut.');
      expect(cleanUpMessage({...none, partlyErasedLeft: 3, unreadable: 1, markerCut: 2}, true)).toEqual([partlyErasedLine(3), unreadableLine(1), MARKER_ENDS_MESSAGE]);
      expect(cleanUpMessage(none, false)).toEqual([NO_PANELS_MESSAGE]);
      expect(NO_PANELS_MESSAGE).toBe('No panels were found on this page, so nothing was cleaned up.');
      expect(PAGE_CHANGED_MESSAGE).toBe('The page changed while cleaning up. Nothing was changed.');
    });
  });

  describe('pixels: no ink on a 6 px border', () => {
    /** Upright border on the pixels 957 to 962: the left panel ends at 957, the panel beyond at 963. */
    const NEAR: CleanPanel = {outline: [{x: 126, y: 126}, {x: 957, y: 126}, {x: 957, y: 1000}, {x: 126, y: 1000}]};
    const FAR: CleanPanel = {outline: [{x: 963, y: 126}, {x: 1794, y: 126}, {x: 1794, y: 1000}, {x: 963, y: 1000}]};
    const PENS: [number, number][] = [
      [FINELINER, 190],
      [FINELINER, 1000],
      [PRESSURE, 900],
      [CALLIGRAPHY, 2400],
      [MARKER_PEN_TYPE, 3800],
    ];
    const ANGLES = [0, 20, 45, 70];

    test.each(PENS)('pen type %i at %i units, crossing at 0, 20, 45 and 70 degrees, leaves no ink pixel on the border', (penType, units) => {
      const {widthPx, shape} = penReach(penType, units);
      for (const deg of ANGLES) {
        const r = (deg * Math.PI) / 180;
        const c = {x: 960, y: 560};
        const a = {x: c.x - 260 * Math.cos(r), y: c.y - 260 * Math.sin(r)};
        const b = {x: c.x + 260 * Math.cos(r), y: c.y + 260 * Math.sin(r)};
        const p = only([stroke(line(a, b, 3), {penType, thickness: units})], [NEAR, FAR]);
        const pieces = piecesOf(p);
        expect(pieces).toHaveLength(2);
        const ink = inkPixels(pieces, widthPx, shape === 'flat', {left: 930, top: 380, right: 990, bottom: 740});
        expect(ink.filter(q => q.x >= 957 && q.x <= 962)).toEqual([]);
        if (shape === 'round' && deg === 0) {
          // Pen ink stops 0 to 1 px short of the border, as measured on the tablet.
          expect(Math.max(...ink.filter(q => q.x < 957).map(q => q.x))).toBeGreaterThanOrEqual(955);
          expect(Math.min(...ink.filter(q => q.x > 962).map(q => q.x))).toBeLessThanOrEqual(964);
        }
      }
    });

    test('a slanted 6 px border: no ink pixel within its width', () => {
      const centre = [{x: 900, y: 120}, {x: 1000, y: 1000}];
      const near = insideOfBorders([{x: 120, y: 120}, centre[0], centre[1], {x: 120, y: 1000}], [0, 6, 0, 0]);
      const far = insideOfBorders([centre[0], {x: 1800, y: 120}, {x: 1800, y: 1000}, centre[1]], [0, 0, 0, 6]);
      const onBorder = (q: Point) => distToSegment({x: q.x + 0.5, y: q.y + 0.5}, centre[0], centre[1]) < 3;
      for (const [penType, units] of PENS) {
        const {widthPx, shape} = penReach(penType, units);
        const p = only([stroke(line({x: 700, y: 500}, {x: 1250, y: 620}, 3), {penType, thickness: units})], [near, far]);
        const pieces = piecesOf(p);
        expect(pieces).toHaveLength(2);
        const ink = inkPixels(pieces, widthPx, shape === 'flat', {left: 920, top: 460, right: 1010, bottom: 660});
        expect(ink.length).toBeGreaterThan(0);
        expect(ink.filter(onBorder)).toEqual([]);
      }
    });
  });
});
