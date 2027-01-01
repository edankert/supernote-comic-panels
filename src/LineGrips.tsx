/**
 * A selected line on a picture: the dashed line along its middle and its round grips (TASK-0064). The middle grip moves the
 * line and an end grip slants it. While the pen drags, a grey dashed line (`PenDashes`) shows the new place and the black
 * one stays at the old place; where Snap put the new place it is solid black, with a thin line across the page on what it
 * lines up with (TASK-0118). Only the pen's line is drawn again, because each redraw of an e-ink screen shows (TASK-0086).
 * What the drag asks for is handed on when the pen lifts. The grey line of a line to add is `PenDashes` too. The file also
 * holds whether Snap is on. It has no device calls.
 * @format
 */

import React, {useEffect, useImperativeHandle, useRef, useState, type Ref} from 'react';
import {StyleSheet, View, type GestureResponderEvent, useWindowDimensions} from 'react-native';
import {heldMiddle, heldNumbers, partOfLine, type HeldLine, type LineGrip} from './edits';
import type {Point, Rect, Size} from './geometry';
import {gripAtPen, guideLine, penReadout, type HeldTargets, type Mark, type PenShown} from './lineAtPen';
import {LineLabel, type LabelData, type LabelHandle} from './LineLabel';
import {SnapMarks, SnapRings} from './SnapMarks';
import {GRIP_NAMES} from './plan';

/** Snap: on until the user turns it off (TASK-0038), and kept for as long as the plugin runs. */
let snapMemory = true;
/** Whether Snap is on, as the main page last left it. */
export function snapIsOn(): boolean {
  return snapMemory;
}
export function keepSnap(on: boolean): void {
  snapMemory = on;
}

/** A handle let go after moving less than this many screen units was tapped, not dragged. */
const DRAG_MIN = 8;
/** The square round a handle that takes a touch, and the round dot drawn in it, in screen units. */
const HANDLE_TOUCH = 56;
const HANDLE_DOT = 36;
/** The open circle of a point that is not selected. */
const OPEN_DOT = 18;
/**
 * The dashed line along the middle of a selected line's gap, in screen units: each dash 12 long and 4 wide, 8 apart. It
 * is on the screen only; Draw puts nothing of it on the note (TASK-0036).
 */
const DASH = {length: 12, space: 8, width: 4};
/** The grey dashed line of a pen, in screen units: shorter dashes and thinner than the black ones, so the two look different. */
const PEN_DASH = {length: 8, space: 8, width: 3};
/** The pen's line where Snap put it (TASK-0118): one solid black stretch, as wide as the dashes of the selected line. */
const SNAPPED = {length: Number.MAX_VALUE, space: 0, width: 4};
/** The thin line across the page on what a snapped line lines up with, in screen units. */
const GUIDE = {length: Number.MAX_VALUE, space: 0, width: 1};
/**
 * How far, in page pixels, the cover over the old place of a dragged line reaches past each side of its gap, to hide its two
 * borders. It is also the most that half a border the line ends on can be.
 */
const OLD_PLACE_PX = 16;
/** Half the width of a border a line ends on, in page pixels, where no shade beside the line shows its edge. */
const END_HALF_PX = 4;
/** A panel is read in cells of 4 px, so its shade may stop this far short of a border, in page pixels. */
const SHADE_INSET_PX = 8;
/** What the shade of a selected panel (`rgba(0, 0, 0, 0.3)` in MainPagePicture.tsx) looks like over white. */
const SHADED_WHITE = '#b3b3b3';
/** How far past the cover over an old place, in page pixels, it asks whether the panel beside is selected. */
const SHADE_PROBE_PX = 4;
/** Shades that leave less than this between them, or to the end of the cover, in page pixels, are one. */
const SHADE_JOIN_PX = 12;
/** The width of the strips of a cover whose ends are not square to it, and how far strips lie over each other, in page pixels. */
const STRIP_PX = 4;
const SEAM_PX = 3;
/**
 * The least time between two paints of the grey line while the pen moves, in ms. One paint of the e-ink screen takes 40 to
 * 60 ms at best, so a paint asked for sooner only queues behind the last one.
 */
export const PEN_PAINT_MS = 60;

/**
 * The dashes of a line from `a` to `b`, as the places of short views. An upright or level dash is a plain box; a dash of
 * a slanted line is turned to its slant, as `lineStyle` in PlannedLines.tsx turns a slanted line. A dashed border style
 * is not used: Android draws it only with the same width on all four sides, and does not turn it.
 */
function dashStyles(a: Point, b: Point, dash: {length: number; space: number; width: number} = DASH): object[] {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length <= 0) {
    return [];
  }
  const ux = (b.x - a.x) / length;
  const uy = (b.y - a.y) / length;
  const degrees = (Math.atan2(uy, ux) * 180) / Math.PI;
  const out: object[] = [];
  for (let s = 0; s < length; s += dash.length + dash.space) {
    const e = Math.min(length, s + dash.length);
    // A last stub shorter than the line is wide looks like a speck, as in the gap between two rows (TASK-0207).
    if (s > 0 && e - s < dash.width) {
      break;
    }
    const p = {x: a.x + ux * s, y: a.y + uy * s};
    const q = {x: a.x + ux * e, y: a.y + uy * e};
    if (ux === 0) {
      out.push({left: p.x - dash.width / 2, top: Math.min(p.y, q.y), width: dash.width, height: Math.abs(q.y - p.y)});
    } else if (uy === 0) {
      out.push({left: Math.min(p.x, q.x), top: p.y - dash.width / 2, width: Math.abs(q.x - p.x), height: dash.width});
    } else {
      const len = e - s;
      const cx = (p.x + q.x) / 2;
      const cy = (p.y + q.y) / 2;
      out.push({left: cx - len / 2, top: cy - dash.width / 2, width: len, height: dash.width, transform: [{rotate: degrees + 'deg'}]});
    }
  }
  return out;
}

/**
 * What a handle does with a finger: where it went down, each move, and where it was lifted, as screen points. `inside` is
 * where in the handle's own square the finger went down, from its top left corner.
 */
type HandleMoves = {
  onGrant: (x: number, y: number, inside: Point) => void;
  onMove: (x: number, y: number) => void;
  onRelease: (x: number, y: number) => void;
  onCancel: () => void;
};

/**
 * A round handle: the selected one large and filled black with a white ring, the others small open circles (TASK-0205). All
 * take a touch over the same square. It takes the touch from the picture under it, so a drag moves
 * the grip of the selected line it stands for.
 */
function RoundGrip({label, selected, at, moves}: {label: string; selected: boolean; at: Point; moves: HandleMoves}): React.JSX.Element {
  const point = (e: GestureResponderEvent) => [e.nativeEvent.pageX, e.nativeEvent.pageY] as const;
  return (
    <View
      testID="line-grip"
      accessibilityLabel={label}
      accessibilityState={{selected}}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={e => {
        moves.onGrant(...point(e), {x: e.nativeEvent.locationX, y: e.nativeEvent.locationY});
        // A scrolling list round the picture takes no touch from here on (TASK-0168).
        return true;
      }}
      onResponderMove={e => moves.onMove(...point(e))}
      onResponderRelease={e => moves.onRelease(...point(e))}
      onResponderTerminate={moves.onCancel}
      style={[styles.at, styles.handle, {left: at.x - HANDLE_TOUCH / 2, top: at.y - HANDLE_TOUCH / 2}]}>
      <View testID="line-grip-dot" pointerEvents="none" style={selected ? styles.handleDot : styles.openDot} />
    </View>
  );
}

/** The black dashed line of the selected line, where the plan has it. */
function DashedLine({held, scale}: {held: HeldLine; scale: number}): React.JSX.Element {
  const [a, b] = held.ends;
  return (
    <View testID="line-dashes" pointerEvents="none" style={styles.layer}>
      {dashStyles({x: a.x * scale, y: a.y * scale}, {x: b.x * scale, y: b.y * scale}).map((d, i) => (
        <View key={i} testID="line-dash" style={[styles.at, styles.dash, d]} />
      ))}
    </View>
  );
}

/** A stretch along a line, as the distances of its two ends from the line's first end, in page pixels. */
type Stretch = [number, number];

/** The stretch of the line `p + d·t` that lies in `r`, or null; `d` is one unit long. */
function stretchIn(r: Rect, p: Point, d: Point): Stretch | null {
  let [from, to] = [-Infinity, Infinity];
  for (const [at, step, low, high] of [
    [p.x, d.x, r.left, r.right],
    [p.y, d.y, r.top, r.bottom],
  ]) {
    if (step === 0) {
      if (at < low || at >= high) {
        return null;
      }
    } else {
      const [u, v] = [(low - at) / step, (high - at) / step];
      from = Math.max(from, Math.min(u, v));
      to = Math.min(to, Math.max(u, v));
    }
  }
  return to > from ? [from, to] : null;
}

/** Stretches in order, with those that meet, or nearly, made one. */
function joined(stretches: Stretch[]): Stretch[] {
  const out: Stretch[] = [];
  for (const [from, to] of [...stretches].sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && from - last[1] < SHADE_JOIN_PX) {
      last[1] = Math.max(last[1], to);
    } else {
      out.push([from, to]);
    }
  }
  return out;
}

/**
 * The old place of a dragged line, its gap and the two borders beside it, covered so that it looks like what is around it
 * (TASK-0139, TASK-0153, TASK-0160): on each side of the line grey where the panel there is selected (`shades`), else
 * white. White is never painted under grey, so no rounding to screen pixels can show white in a grey place. The cover runs
 * up to the borders the line ends on, along their slant.
 */
function OldPlace({held, scale, shades}: {held: HeldLine & {gap?: number}; scale: number; shades: Rect[]}): React.JSX.Element {
  const [a, b] = held.ends;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  // Units along the line and across it.
  const d = {x: (b.x - a.x) / Math.max(1, length), y: (b.y - a.y) / Math.max(1, length)};
  const n = {x: -d.y, y: d.x};
  const half = (held.gap ?? 0) / 2 + OLD_PLACE_PX;
  const at = (t: number, u: number): Point => ({x: a.x + d.x * t + n.x * u, y: a.y + d.y * t + n.y * u});
  const sides = [1, -1] as const;
  /** Where the panel just beyond the cover is selected, on each side of the line. */
  const shaded = sides.map(side =>
    joined(shades.flatMap(r => {
      const found = stretchIn(r, at(0, side * (half + SHADE_PROBE_PX)), d);
      return found ? [found] : [];
    })),
  );
  /**
   * For each end of the line, the border it ends on: how far its inner edge lies from the end, and its unit inward normal.
   * The shade of a panel beside the line stops at that edge; with none, the border is taken to be a narrow one.
   */
  const borders = held.borders.map(([p, q], end) => {
    const wide = Math.max(1, Math.hypot(q.x - p.x, q.y - p.y));
    let m = {x: -(q.y - p.y) / wide, y: (q.x - p.x) / wide};
    if ((m.x * d.x + m.y * d.y) * (end === 0 ? 1 : -1) < 0) {
      m = {x: -m.x, y: -m.y};
    }
    const [along, across] = [m.x * d.x + m.y * d.y, m.x * n.x + m.y * n.y];
    // How far inside the border's middle each shade beside the line stops, square to the border.
    const reaches = shaded
      .flatMap((stretches, s) => stretches.map(([from, to]) => ((end === 0 ? from : to - length) * along + sides[s] * (half + SHADE_PROBE_PX) * across)))
      .filter(far => far >= 0 && far <= OLD_PLACE_PX + SHADE_INSET_PX);
    return {half: reaches.length > 0 ? Math.max(END_HALF_PX, Math.min(...reaches) - SHADE_INSET_PX) : END_HALF_PX, along, across};
  });
  /** How far along the line the cover runs, `u` across from its middle: to the inner edge of the border at each end. */
  const reach = (u: number): Stretch => {
    const [from, to] = borders.map(({half: inner, along, across}, end) => (end === 0 ? 0 : length) + (Math.abs(along) > 0.1 ? (inner - u * across) / along : end === 0 ? inner : -inner));
    return [from, to];
  };
  // Where the line meets both borders square: one strip over both sides when they look alike, else one for each side. Else
  // narrow strips, each as long as the borders let it be.
  const square = borders.every(border => Math.abs(border.across) < 0.01);
  const alike = JSON.stringify(shaded[0]) === JSON.stringify(shaded[1]);
  const count = square ? 1 : Math.ceil(half / STRIP_PX);
  const wide = half / count;
  /** How much further along a border may lie at one side of the cover than at the other: a shade that ends this near an end reaches it. */
  const skew = Math.max(...borders.map(({along, across}) => (Math.abs(along) > 0.1 ? Math.abs(across / along) : 0))) * (half + SHADE_PROBE_PX);
  /** Each strip from one place across to another, and the side whose shade it takes. The strips of both sides overlap, so no soft edge lets the picture through. */
  const strips =
    square && alike
      ? [{low: -half, high: half, s: 0}]
      : sides.flatMap((side, s) =>
          Array.from({length: count}, (_x, k) => {
            const [near, far] = [k * wide - (k === 0 ? SEAM_PX / 2 : 0), (k + 1) * wide + (k < count - 1 ? SEAM_PX : 0)];
            return {low: Math.min(side * near, side * far), high: Math.max(side * near, side * far), s};
          }),
        );
  const white: object[] = [];
  const grey: object[] = [];
  for (const {low, high, s} of strips) {
    // As long as the more inward of its two edges, so it never lies over a border.
    const [p, q] = [reach(low), reach(high)];
    const [from, to] = [Math.max(p[0], q[0]), Math.min(p[1], q[1])];
    if (to <= from) {
      continue;
    }
    const near = SHADE_JOIN_PX + skew;
    const greys = shaded[s].map(([x, y]): Stretch => [x - from < near ? from : x, to - y < near ? to : Math.min(y, to)]).filter(([x, y]) => y > x);
    const views = ([x, y]: Stretch) => {
      const [p0, p1] = [at(x, (low + high) / 2), at(y, (low + high) / 2)];
      return dashStyles({x: p0.x * scale, y: p0.y * scale}, {x: p1.x * scale, y: p1.y * scale}, {length: Number.MAX_VALUE, space: 0, width: (high - low) * scale});
    };
    let done = from;
    for (const [x, y] of [...greys, [to, to] as Stretch]) {
      if (x > done) {
        white.push(...views([done, x]));
      }
      if (y > x) {
        grey.push(...views([x, y]));
      }
      done = Math.max(done, y);
    }
  }
  return (
    <View pointerEvents="none" style={styles.layer}>
      {white.map((v, i) => (
        <View key={'w' + i} testID="old-place" style={[styles.at, styles.oldPlace, v]} />
      ))}
      {grey.map((v, i) => (
        <View key={'s' + i} testID="old-place-shade" style={[styles.at, styles.oldShade, v]} />
      ))}
    </View>
  );
}

/** The stretches of a grey line, in page pixels: one pair of ends for each. */
export type PenSegments = [Point, Point][];

/**
 * What a pen tells its line. `follow` asks for a paint of what `make` gives: at once when `now` is true or the last
 * paint is PEN_PAINT_MS old, else once that time is up, with what `make` gives then; `make` is called only for a paint.
 * `lifted` says the pen lifted: the line stays while the plan is worked out and goes once it is not. `clear` takes it away.
 */
export type PenHandle = {follow: (make: () => PenShown | null, now?: boolean) => void; lifted: () => void; clear: () => void};

let penPaintCount = 0;
/** How many times a grey line was painted since the plugin started; the tests count the paints of one drag with it. */
export function penPaints(): number {
  return penPaintCount;
}

/** True when two pen lines look the same and fall on the same screen units. */
function sameOnScreen(a: PenShown | null, b: PenShown | null, scale: number): boolean {
  if (!a || !b) {
    return a === b;
  }
  const near = (p: Point, q: Point) => Math.round(p.x * scale) === Math.round(q.x * scale) && Math.round(p.y * scale) === Math.round(q.y * scale);
  const same = (p: PenSegments, q: PenSegments) => p.length === q.length && p.every((s, i) => near(s[0], q[i][0]) && near(s[1], q[i][1]));
  const places = (l: PenShown) => [(l.rings ?? []).map((p): [Point, Point] => [p, p]), (l.marks ?? []).map((m): [Point, Point] => [m.at, m.at])];
  const [ofA, ofB] = [places(a), places(b)];
  return a.black === b.black && same(a.segments, b.segments) && same(a.guide ? [a.guide] : [], b.guide ? [b.guide] : []) && ofA.every((list, i) => same(list, ofB[i]));
}

/**
 * The line of a pen, grey and dashed, or solid black with its thin line where Snap put it: the line to add while the pen is down, or the new place of a dragged line. Its place is
 * its own state, so a move of the pen draws nothing else again. It is drawn again only when its place on the screen
 * changed, and at most once every PEN_PAINT_MS while the pen moves. `working` is true while the plan is worked out: a line
 * whose pen lifted stays until then.
 */
export function PenDashes({scale, working, ref}: {scale: number; working: boolean; ref: Ref<PenHandle>}): React.JSX.Element {
  const [line, setLine] = useState<PenShown | null>(null);
  const [lifts, setLifts] = useState(0);
  const shown = useRef<PenShown | null>(null);
  const last = useRef(-Infinity);
  const later = useRef<{timer: ReturnType<typeof setTimeout>; make: () => PenShown | null} | null>(null);
  const paint = (next: PenShown | null) => {
    last.current = Date.now();
    if (!sameOnScreen(next, shown.current, scale)) {
      shown.current = next;
      penPaintCount++;
      setLine(next);
    }
  };
  const cancel = () => {
    if (later.current) {
      clearTimeout(later.current.timer);
      later.current = null;
    }
  };
  useImperativeHandle(
    ref,
    () => ({
      follow: (make, now = false) => {
        const wait = PEN_PAINT_MS - (Date.now() - last.current);
        if (now || wait <= 0) {
          cancel();
          paint(make());
        } else if (later.current) {
          later.current.make = make;
        } else {
          const timer = setTimeout(() => {
            const asked = later.current;
            later.current = null;
            if (asked) {
              paint(asked.make());
            }
          }, wait);
          later.current = {timer, make};
        }
      },
      lifted: () => setLifts(n => n + 1),
      clear: () => {
        cancel();
        paint(null);
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scale],
  );
  // After a lift the line stays while the plan is worked out, and goes once it is not: planned, refused or dropped.
  useEffect(() => {
    if (lifts > 0 && !working) {
      cancel();
      shown.current = null;
      setLine(null);
    }
  }, [lifts, working]);
  useEffect(() => cancel, []);
  const views = ([a, b]: [Point, Point], dash: typeof PEN_DASH, id: string, style: object, key: string) =>
    dashStyles({x: a.x * scale, y: a.y * scale}, {x: b.x * scale, y: b.y * scale}, dash).map((d, i) => <View key={key + '-' + i} testID={id} style={[styles.at, style, d]} />);
  return (
    <View testID="pen-line" pointerEvents="none" style={styles.layer}>
      {line?.guide ? views(line.guide, GUIDE, 'pen-guide', styles.dash, 'guide') : null}
      {line?.marks ? <SnapMarks marks={line.marks} scale={scale} /> : null}
      {(line?.segments ?? []).flatMap((s, n) => (line?.black ? views(s, SNAPPED, 'pen-solid', styles.dash, 's' + n) : views(s, PEN_DASH, 'pen-dash', styles.penDash, 'd' + n)))}
      {line?.rings ? <SnapRings rings={line.rings} scale={scale} /> : null}
    </View>
  );
}

export type LineGripsProps = {
  /** The line with the grips: one line, or a line held as one with its pieces (`wholeLine` in requests.ts). */
  held: HeldLine & {gap?: number; pieces?: (HeldLine & {gap?: number})[]; run?: HeldLine & {gap?: number}};
  /** The page's size in page pixels, and how many screen units one page pixel takes. */
  page: Size;
  scale: number;
  /** False leaves the two end grips out: this line can move but not slant. */
  slants: boolean;
  /** True while the plan is worked out: the grey line then stays where the pen left it. */
  working: boolean;
  /** Whether Snap is on: an end grip's grey line then shows the angle Snap turns it to. */
  snap: boolean;
  /** Where Snap may put the line while its middle grip is dragged (`heldSnapTargets`); null or left out shows it at the pen. */
  targets?: HeldTargets | null;
  /** False while the page is not measured, so no place is marked yet. */
  marks?: boolean;
  /** The selected point of the line (TASK-0205), and a tap or a drag on another one. */
  point?: LineGrip;
  onPoint?: (grip: LineGrip) => void;
  /** The shade of the selected panels, in page pixels, so the old place of a dragged line can look like them. */
  shades?: Rect[];
  /** A grip was let go at a page point, once per drag. False when the drag was dropped and nothing will change. */
  onMoved: (grip: LineGrip, to: Point) => boolean | void;
};

/**
 * The selected line over a picture that takes taps: a layer that takes touches on the grips alone, so a tap beside them
 * reaches the picture. Where the touch squares of two grips overlap, the grip nearest the touch is dragged.
 */
export function LineGrips({held, page, scale, slants, working, snap, targets, marks = true, point = 'middle', onPoint, shades = [], onMoved}: LineGripsProps): React.JSX.Element {
  const label = useRef<LabelHandle>(null);
  /** The grip that is dragged, once it moves; its places are marked. */
  const [dragged, setDragged] = useState<LineGrip | null>(null);
  /** Whether Snap holds the line at rest: it took it where the last drag let it go. */
  const [kept, setKept] = useState<{held: HeldLine; black: boolean}>({held, black: false});
  /** What the pen showed last, and what was let go, for the line that comes back. */
  const shownByPen = useRef<LabelData | null>(null);
  const letGo = useRef<LabelData | null>(null);
  if (kept.held !== held) {
    const was = letGo.current;
    letGo.current = null;
    const there = !!was && [0, 1].every(i => Math.abs(was.ends[i].x - held.ends[i].x) <= 1 && Math.abs(was.ends[i].y - held.ends[i].y) <= 1);
    setKept({held, black: there && was!.black});
  }
  const places: Mark[] = !marks || !snap ? [] : targets?.marks?.(dragged) ?? [];
  const stop = () => {
    label.current?.show(null);
    shownByPen.current = null;
    setDragged(null);
  };
  /** What is drawn dashed: each piece of a line held as one, or the line itself. */
  const pieces = held.pieces ?? [held];
  const pen = useRef<PenHandle>(null);
  /** While the line is dragged, and after the lift until the new picture, its old place is out of sight (TASK-0139). */
  const [away, setAway] = useState<{held: HeldLine; lifted: boolean} | null>(null);
  const hidden = away !== null && away.held === held && (!away.lifted || working);
  // The new picture is there, or the move was refused: the line shows again, and the column shows its numbers.
  useEffect(() => {
    if (away && (away.held !== held || (away.lifted && !working))) {
      setAway(null);
      penReadout.set(null);
      stop();
    }
  }, [away, held, working]);
  useEffect(() => () => penReadout.set(null), []);
  /**
   * The drag now: its grip, where the finger went down on the screen, whether it moved far enough to be a drag, and how wide
   * the window was: a drag the tablet was turned under moves nothing (TASK-0184).
   */
  const drag = useRef<{grip: LineGrip; x: number; y: number; moved: boolean; window: number} | null>(null);
  const windowWidth = useWindowDimensions().width;
  const gripPlaces: Record<LineGrip, Point> = {from: held.ends[0], middle: heldMiddle(held), to: held.ends[1]};
  const grips: LineGrip[] = slants ? ['from', 'to', 'middle'] : ['middle'];
  /** The point that shows as selected: the one the pen drags, else the one chosen; a line that cannot slant has its middle. */
  const chosen: LineGrip = dragged ?? (grips.includes(point) ? point : 'middle');

  const nearest = (touch: Point): LineGrip => {
    const far = (g: LineGrip) => Math.hypot(gripPlaces[g].x * scale - touch.x, gripPlaces[g].y * scale - touch.y);
    return grips.reduce((best, g) => (far(g) < far(best) ? g : best));
  };
  /** The page point the grip lies on with the finger here: it moves as far as the finger did, and never off the page. */
  const gripAt = (grip: LineGrip, x: number, y: number, from: {x: number; y: number}): Point => ({
    x: Math.min(page.width, Math.max(0, gripPlaces[grip].x + (x - from.x) / scale)),
    y: Math.min(page.height, Math.max(0, gripPlaces[grip].y + (y - from.y) / scale)),
  });
  const follow = (x: number, y: number, last = false) => {
    const now = drag.current;
    if (!now || now.window !== windowWidth) {
      return;
    }
    now.moved = now.moved || Math.hypot(x - now.x, y - now.y) >= DRAG_MIN;
    if (now.moved) {
      if (!hidden) {
        setAway({held, lifted: false});
        setDragged(now.grip);
      }
      const at = gripAt(now.grip, x, y, now);
      // Arithmetic on the line, turned to Snap's angle for an end grip, and Snap's targets of the kept outlines for the middle grip.
      pen.current?.follow(() => {
        const {line, snapped, degrees, guide, across, ring} = gripAtPen(held, now.grip, at, snap, targets ?? null);
        const ends: [Point, Point] = [line.a, line.b];
        const turned = heldNumbers({...held, ends}).degrees;
        penReadout.set({direction: held.direction, ends, point: now.grip});
        const anchor = now.grip === 'from' ? line.a : now.grip === 'to' ? line.b : heldMiddle({...held, ends});
        shownByPen.current = {direction: held.direction, ends, degrees: turned, grip: now.grip, anchor, black: snapped !== null || degrees !== null};
        label.current?.show(shownByPen.current);
        // Each piece of a line held as one shows its own new place (TASK-0107, TASK-0147): moved as far across as the
        // whole line, or its own part of the turned line.
        const by = {x: line.a.x - held.ends[0].x, y: line.a.y - held.ends[0].y};
        const shift = (p: Point): Point => (held.direction === 'sideBySide' ? {x: p.x + by.x, y: p.y} : {x: p.x, y: p.y + by.y});
        const segmentOf = (piece: HeldLine): [Point, Point] => {
          if (now.grip === 'middle' && snapped !== 'gap') {
            return [shift(piece.ends[0]), shift(piece.ends[1])];
          }
          const own = partOfLine(piece, line);
          return own ? [own.a, own.b] : piece.ends;
        };
        return {
          segments: held.pieces ? held.pieces.map(segmentOf) : [[line.a, line.b] as [Point, Point]],
          black: snapped !== null || degrees !== null,
          guide: across ?? (guide === undefined ? null : guideLine(held.direction, guide, page)),
          rings: marks ? ring : undefined,
        };
      }, last);
    }
  };
  const movesOf = (grip: LineGrip): HandleMoves => ({
    onGrant: (x, y, inside) => {
      const corner = {x: gripPlaces[grip].x * scale - HANDLE_TOUCH / 2, y: gripPlaces[grip].y * scale - HANDLE_TOUCH / 2};
      drag.current = {grip: nearest({x: corner.x + inside.x, y: corner.y + inside.y}), x, y, moved: false, window: windowWidth};
    },
    onMove: follow,
    onRelease: (x, y) => {
      follow(x, y, true);
      const now = drag.current;
      drag.current = null;
      if (now && now.window !== windowWidth) {
        pen.current?.clear();
        setAway(null);
        penReadout.set(null);
        stop();
        return;
      }
      if (now) {
        // A tap on a point selects it, and so does a drag.
        onPoint?.(now.grip);
      }
      if (!now?.moved) {
        return;
      }
      // The grey line stays where the pen lifted while the move is worked out, and goes once it is.
      pen.current?.lifted();
      setAway({held, lifted: true});
      letGo.current = shownByPen.current;
      if (onMoved(now.grip, gripAt(now.grip, x, y, now)) === false) {
        letGo.current = null;
        pen.current?.clear();
        setAway(null);
        penReadout.set(null);
        stop();
      }
    },
    onCancel: () => {
      drag.current = null;
      pen.current?.clear();
      setAway(null);
      penReadout.set(null);
      stop();
    },
  });
  const restAt = gripPlaces[chosen];
  const rest: LabelData = {direction: held.direction, ends: held.ends, degrees: heldNumbers(held).degrees, grip: chosen, anchor: restAt, black: kept.black};
  return (
    <>
      {hidden
        ? (held.run ? [held.run] : pieces).map((piece, i) => <OldPlace key={i} held={piece} scale={scale} shades={shades} />)
        : pieces.map((piece, i) => <DashedLine key={i} held={piece} scale={scale} />)}
      <SnapMarks marks={places} scale={scale} />
      <PenDashes ref={pen} scale={scale} working={working} />
      <View testID="line-grips" pointerEvents="box-none" style={styles.layer}>
        {grips.map(g => (
          <RoundGrip key={g} label={GRIP_NAMES[held.direction][g]} selected={g === chosen} at={{x: gripPlaces[g].x * scale, y: gripPlaces[g].y * scale}} moves={movesOf(g)} />
        ))}
      </View>
      <LineLabel ref={label} rest={rest} page={page} scale={scale} />
    </>
  );
}

const styles = StyleSheet.create({
  at: {position: 'absolute'},
  layer: {position: 'absolute', left: 0, top: 0, right: 0, bottom: 0},
  dash: {backgroundColor: '#000000'},
  oldPlace: {backgroundColor: '#ffffff'},
  oldShade: {backgroundColor: SHADED_WHITE},
  penDash: {backgroundColor: '#808080'},
  handle: {width: HANDLE_TOUCH, height: HANDLE_TOUCH, alignItems: 'center', justifyContent: 'center'},
  openDot: {width: OPEN_DOT, height: OPEN_DOT, borderRadius: OPEN_DOT / 2, borderWidth: 3, borderColor: '#000000', backgroundColor: '#ffffff'},
  handleDot: {width: HANDLE_DOT, height: HANDLE_DOT, borderRadius: HANDLE_DOT / 2, borderWidth: 3, borderColor: '#ffffff', backgroundColor: '#000000'},
});
