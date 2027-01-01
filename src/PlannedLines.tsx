/**
 * The planned changes of the main page drawn over a picture of the page: border lines in their colour (black, dark grey or
 * light grey), white marks in white, lines
 * of this plugin that a change takes away hidden under white, and a label with the number to clear on each panel that has
 * a clear planned. A level or upright line is a plain view as large as the part of the page it covers; a slanted line (a
 * slanted cut) is a thin view turned to its slant. It also draws the page's edge and its margins, on every page. It has no device calls.
 * @format
 */

import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {WHITE_EDGE_PX, WHITE_MARK_PAD_PX, lineBox, spanOf, type OwnLine, type PlannedLine} from './edits';
import type {Point, Rect, Size} from './geometry';
import type {Margins} from './layouts';
import {LINE, TEXT_SIZE} from './Look';
import {PEN_COLOUR_ON_SCREEN, clearCountLabel} from './plan';

/**
 * Where a line of `widthPx` sits on the screen. A level or upright line: the part of the page it covers (`lineBox`). A
 * slanted line: a view as long as the line plus its width and as high as its width, centred on the line's middle and
 * turned by the line's slant, so it shows as a thin slanted line and not as the box round it.
 */
export function lineStyle(l: {a: Point; b: Point; widthPx: number}, scale: number, origin: Point): object {
  if (spanOf(l)) {
    const b = lineBox({...l, white: false, units: 0, penColor: 0});
    return {
      left: (b.left - origin.x) * scale,
      top: (b.top - origin.y) * scale,
      width: Math.max(1, (b.right - b.left) * scale),
      height: Math.max(1, (b.bottom - b.top) * scale),
    };
  }
  const length = (Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y) + l.widthPx) * scale;
  const height = Math.max(1, l.widthPx * scale);
  const cx = ((l.a.x + l.b.x) / 2 - origin.x) * scale;
  const cy = ((l.a.y + l.b.y) / 2 - origin.y) * scale;
  const degrees = (Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x) * 180) / Math.PI;
  return {left: cx - length / 2, top: cy - height / 2, width: length, height, transform: [{rotate: degrees + 'deg'}]};
}

/**
 * How much further a white mark reaches to each side on the picture than on the page, in page pixels (TASK-0165). The mark
 * ends WHITE_EDGE_PX past its border, and a picture shown at half size has a soft edge there that would stay as a hairline.
 * A line taken away (`gone`) is covered WHITE_MARK_PAD_PX past its width, which reaches as far.
 */
const SOFT_EDGE_PX = WHITE_MARK_PAD_PX - WHITE_EDGE_PX;

/** Where a white mark shows: as `lineStyle`, and SOFT_EDGE_PX wider to each side, but no longer, so it takes no end of a border it meets. */
function markStyle(l: PlannedLine, scale: number, origin: Point): object {
  const s = lineStyle(l, scale, origin) as {left: number; top: number; width: number; height: number};
  const by = SOFT_EDGE_PX * scale;
  const span = spanOf(l);
  // A slanted line is a turned view whose height is its width, so it grows as a level one does.
  return span && !span.level ? {...s, left: s.left - by, width: s.width + 2 * by} : {...s, top: s.top - by, height: s.height + 2 * by};
}

type Shown = {a: Point; b: Point; widthPx: number};

/** Whether two lines, as wide as they are drawn, share any of the page. */
function overlap(p: Shown, q: Shown): boolean {
  const reach = (p.widthPx + q.widthPx) / 2 + SOFT_EDGE_PX;
  const side = (a: Point, b: Point, c: Point) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  const far = (c: Point, a: Point, b: Point) => {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const t = Math.min(1, Math.max(0, ((c.x - a.x) * dx + (c.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(c.x - a.x - t * dx, c.y - a.y - t * dy);
  };
  return (
    (side(p.a, p.b, q.a) * side(p.a, p.b, q.b) < 0 && side(q.a, q.b, p.a) * side(q.a, q.b, p.b) < 0) ||
    far(p.a, q.a, q.b) < reach ||
    far(p.b, q.a, q.b) < reach ||
    far(q.a, p.a, p.b) < reach ||
    far(q.b, p.a, p.b) < reach
  );
}

/** A rectangle in the frame of a line: `u` runs along it, `v` across it. */
type Span = {u0: number; u1: number; v0: number; v1: number};

/** The frame a line's pieces are worked out in: page x and y for a level or upright line, else along and across the line. */
function frameOf(l: Shown): {ux: number; uy: number; level: boolean | null} {
  const span = spanOf(l);
  if (span) {
    return {ux: span.level ? 1 : 0, uy: span.level ? 0 : 1, level: span.level};
  }
  const length = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y);
  return {ux: (l.b.x - l.a.x) / length, uy: (l.b.y - l.a.y) / length, level: null};
}

/** The four corners of what a line covers on the page as it is shown, `grow` wider to each side. */
function cornersOf(l: Shown, grow: number): Point[] {
  const span = spanOf(l);
  if (span) {
    const b = lineBox({...l, white: false, units: 0, penColor: 0});
    const [gx, gy] = span.level ? [0, grow] : [grow, 0];
    return [
      {x: b.left - gx, y: b.top - gy},
      {x: b.right + gx, y: b.top - gy},
      {x: b.right + gx, y: b.bottom + gy},
      {x: b.left - gx, y: b.bottom + gy},
    ];
  }
  const {ux, uy} = frameOf(l);
  const [ex, ey] = [(ux * l.widthPx) / 2, (uy * l.widthPx) / 2];
  const half = l.widthPx / 2 + grow;
  const [nx, ny] = [-uy * half, ux * half];
  return [
    {x: l.a.x - ex + nx, y: l.a.y - ey + ny},
    {x: l.b.x + ex + nx, y: l.b.y + ey + ny},
    {x: l.b.x + ex - nx, y: l.b.y + ey - ny},
    {x: l.a.x - ex - nx, y: l.a.y - ey - ny},
  ];
}

/** `from` without `cut`: at most the two ends beside it and the two sides of its middle. */
function without(from: Span, cut: Span): Span[] {
  const {u0, u1, v0, v1} = from;
  const [a, b] = [Math.max(u0, cut.u0), Math.min(u1, cut.u1)];
  if (a >= b || Math.max(v0, cut.v0) >= Math.min(v1, cut.v1)) {
    return [from];
  }
  return [
    {u0, u1: a, v0, v1},
    {u0: b, u1, v0, v1},
    {u0: a, u1: b, v0, v1: cut.v0},
    {u0: a, u1: b, v0: cut.v1, v1},
  ].filter(s => s.u1 - s.u0 > 0.01 && s.v1 - s.v0 > 0.01);
}

/** How far from along or across a line a white mark may lean and still be cut out as a rectangle of the line's frame. */
const ALIGNED = 0.01;

/**
 * The views of what of a border line no white mark of `whites` covers, for above the grey (TASK-0165). A mark along or
 * across the line is cut out as it is. A mark at another angle is cut across the whole width of the line, from where it
 * first meets the line to where it last does, so no white of it is painted over.
 */
function uncovered(l: Shown, whites: Shown[], scale: number, origin: Point): object[] {
  const {ux, uy, level} = frameOf(l);
  const to = (p: Point) => ({u: p.x * ux + p.y * uy, v: p.y * ux - p.x * uy});
  const span = (points: {u: number; v: number}[]): Span => ({
    u0: Math.min(...points.map(p => p.u)),
    u1: Math.max(...points.map(p => p.u)),
    v0: Math.min(...points.map(p => p.v)),
    v1: Math.max(...points.map(p => p.v)),
  });
  const base = span(cornersOf(l, 0).map(to));
  let pieces = [base];
  for (const w of whites) {
    const shape = cornersOf(w, SOFT_EDGE_PX).map(to);
    let cut = span(shape);
    const [du, dv] = [shape[1].u - shape[0].u, shape[1].v - shape[0].v];
    if (Math.min(Math.abs(du), Math.abs(dv)) > ALIGNED * Math.hypot(du, dv)) {
      // The places along the line where the mark's edges cross its two sides and its middle.
      const at = [base.v0 + 0.01, (base.v0 + base.v1) / 2, base.v1 - 0.01].flatMap(v =>
        shape.flatMap((p, i) => {
          const q = shape[(i + 1) % 4];
          return (p.v - v) * (q.v - v) < 0 ? [p.u + ((q.u - p.u) * (v - p.v)) / (q.v - p.v)] : [];
        }),
      );
      if (at.length === 0) {
        continue;
      }
      cut = {u0: Math.min(...at), u1: Math.max(...at), v0: base.v0, v1: base.v1};
    }
    pieces = pieces.flatMap(p => without(p, cut));
  }
  return pieces.map(p => {
    if (level !== null) {
      const [left, right, top, bottom] = level ? [p.u0, p.u1, p.v0, p.v1] : [-p.v1, -p.v0, p.u0, p.u1];
      return {left: (left - origin.x) * scale, top: (top - origin.y) * scale, width: (right - left) * scale, height: (bottom - top) * scale};
    }
    const [u, v] = [(p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2];
    const [width, height] = [(p.u1 - p.u0) * scale, (p.v1 - p.v0) * scale];
    const cx = (u * ux - v * uy - origin.x) * scale;
    const cy = (u * uy + v * ux - origin.y) * scale;
    return {left: cx - width / 2, top: cy - height / 2, width, height, transform: [{rotate: (Math.atan2(uy, ux) * 180) / Math.PI + 'deg'}]};
  });
}

/** The box round a line's ends, out by its half width and `grow` to every side. */
function boxOf(l: Shown, grow: number): Rect {
  const by = l.widthPx / 2 + grow + 1;
  return {left: Math.min(l.a.x, l.b.x) - by, top: Math.min(l.a.y, l.b.y) - by, right: Math.max(l.a.x, l.b.x) + by, bottom: Math.max(l.a.y, l.b.y) + by};
}

/**
 * Planned lines over a picture, in the order Draw puts them in, so a black line lies over a white mark drawn before it.
 * The lines on the page that a change takes away (`gone`) come first, each covered in white a few pixels wider than the
 * line, so the picture shows them gone. `scale` is how many screen units one page pixel takes; `origin` is the page point
 * at the top left of the picture.
 *
 * The grey of a selected panel lies between two `part`s (TASK-0165): 'under' holds what is white, so no white mark shows
 * in a grey panel, and 'over' the border lines, which stay black or their grey above it. A border line that a later white
 * mark crosses lies 'under' with the white, in order, so the mark still covers it, and what no such mark covers of it is
 * painted again 'over', in order with the other borders, so it keeps its colour in a grey panel and the order of the
 * colours holds. Without `part` all are drawn.
 */
export function PlannedLinesView({
  lines,
  gone = [],
  old = [],
  scale,
  origin = {x: 0, y: 0},
  part,
}: {
  lines: PlannedLine[];
  gone?: OwnLine[];
  /** Old borders that stay in sight under the covered lines (TASK-0131). */
  old?: {a: Point; b: Point; widthPx: number; penColor: number}[];
  scale: number;
  origin?: Point;
  part?: 'under' | 'over';
}): React.JSX.Element {
  const colour = (penColor: number) => ({backgroundColor: PEN_COLOUR_ON_SCREEN[penColor] ?? '#000000'});
  /** The white lines, each with the box round it, so most pairs are told apart at once on a plan with many lines. */
  const marks = lines.map((l, at) => ({l, at, box: boxOf(l, SOFT_EDGE_PX)})).filter(m => m.l.white);
  /** The white lines from `from` on that share any of the page with this line. */
  const marksOn = (l: Shown, from: number) => {
    const b = boxOf(l, 0);
    return marks.filter(m => m.at >= from && m.box.left < b.right && b.left < m.box.right && m.box.top < b.bottom && b.top < m.box.bottom && overlap(l, m.l)).map(m => m.l);
  };
  /** A border line drawn before the white lines from `from` on, as this part shows it. */
  const border = (l: Shown & {penColor: number}, from: number, key: string, testID: string) => {
    const later = part ? marksOn(l, from) : [];
    const view = (style: object, id: string, at: string) => <View key={at} testID={id} pointerEvents="none" style={[styles.at, style, colour(l.penColor)]} />;
    if (later.length === 0) {
      return part === 'under' ? null : view(lineStyle(l, scale, origin), testID, key);
    }
    return part === 'under' ? view(lineStyle(l, scale, origin), testID, key) : uncovered(l, later, scale, origin).map((s, n) => view(s, testID + '-over', key + ':' + n));
  };
  return (
    <>
      {part === 'over'
        ? null
        : gone.map((l, i) => (
            <View key={'g' + i} testID="removed-line" pointerEvents="none" style={[styles.at, lineStyle({...l, widthPx: l.widthPx + 2 * WHITE_MARK_PAD_PX}, scale, origin), styles.white]} />
          ))}
      {old.map((l, i) => border(l, 0, 'o' + i, 'old-border'))}
      {lines.map((l, i) =>
        !l.white ? (
          border(l, i + 1, String(i), 'planned-black')
        ) : part !== 'over' ? (
          <View key={i} testID="planned-white" pointerEvents="none" style={[styles.at, markStyle(l, scale, origin), styles.white]} />
        ) : null,
      )}
    </>
  );
}

/** The width of the page outline, in screen units. */
export const EMPTY_PAGE_FRAME_WIDTH = LINE;

/**
 * A thin black frame at the edge of the page, shown on every page whose size is known, so the white page does not melt
 * into the white screen (TASK-0033). It is only on the screen; Draw puts nothing of it on the note.
 */
export function PageEdgeView({page, scale}: {page: Size; scale: number}): React.JSX.Element {
  return <View testID="page-outline" pointerEvents="none" style={[styles.corner, styles.frame, {width: page.width * scale, height: page.height * scale}]} />;
}

/** A dot of a margin line and the room from one to the next, in screen units. */
export const MARGIN_DOT = {size: 2, step: 7};

/**
 * The four margins of the page as dotted lines (TASK-0204), each from one side of the page to the other; on a page with no
 * panels they show the area that a tap selects. Drawn under the borders, on the screen only; Draw puts nothing of it on the
 * note. Dots are small views, since Android draws a dotted border only with the same width on all four sides. Drawn again
 * only when a margin or the scale changes.
 */
export const MarginLines = React.memo(
  function Lines({margin, page, scale}: {margin: Margins; page: Size; scale: number}): React.JSX.Element {
    const [width, height] = [page.width * scale, page.height * scale];
    const {size, step} = MARGIN_DOT;
    const start = 0;
    const line = (side: keyof Margins, level: boolean, at: number) => {
      const across = Math.round(at * scale) - size / 2;
      const count = Math.ceil((level ? width : height) / step);
      return (
        <View key={side} testID={'margin-' + side} pointerEvents="none" style={[styles.at, {left: level ? start : across, top: level ? across : start, width: level ? width : size, height: level ? size : height}]}>
          {Array.from({length: count}, (_x, i) => (
            <View key={i} style={[styles.at, styles.dot, {left: level ? i * step : start, top: level ? start : i * step, width: size, height: size}]} />
          ))}
        </View>
      );
    };
    return (
      <>
        {line('top', true, margin.top)}
        {line('bottom', true, page.height - margin.bottom)}
        {line('left', false, margin.left)}
        {line('right', false, page.width - margin.right)}
      </>
    );
  },
  (a, b) => a.scale === b.scale && a.page.width === b.page.width && a.page.height === b.page.height && (['top', 'left', 'bottom', 'right'] as const).every(k => a.margin[k] === b.margin[k]),
);

/** The kept outlines: thin, grey, short dashes, in screen units. */
export const KEPT_DASH = {length: 6, gap: 6, width: LINE, colour: '#808080'};

/**
 * The panels without a border whose shape is kept (TASK-0117), as grey dashed outlines on the screen only. One with level and
 * upright sides is one dashed frame; a slanted one is short views along its four sides. The selected line differs: black,
 * longer dashes, four times as wide and with round grips. So does the line under the pen, which runs straight across the panels.
 */
export function KeptOutlinesView({outlines, scale}: {outlines: Point[][]; scale: number}): React.JSX.Element {
  return (
    <>
      {outlines.map((corners, k) => {
        const [tl, tr, br, bl] = corners;
        if (Math.abs(tl.y - tr.y) <= 2 && Math.abs(bl.y - br.y) <= 2 && Math.abs(tl.x - bl.x) <= 2 && Math.abs(tr.x - br.x) <= 2) {
          const half = KEPT_DASH.width / 2;
          return (
            <View
              key={k}
              testID="kept-outline"
              pointerEvents="none"
              style={[styles.at, styles.kept, {left: tl.x * scale - half, top: tl.y * scale - half, width: (br.x - tl.x) * scale + 2 * half, height: (br.y - tl.y) * scale + 2 * half}]}
            />
          );
        }
        return (
          <React.Fragment key={k}>
            {corners.flatMap((a, i) => {
              const b = corners[(i + 1) % corners.length];
              const length = Math.hypot(b.x - a.x, b.y - a.y) * scale;
              const count = Math.max(1, Math.round(length / (KEPT_DASH.length + KEPT_DASH.gap)));
              const at = (t: number) => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t});
              return Array.from({length: count}, (_x, n) => (
                <View
                  key={i + ':' + n}
                  testID="kept-outline-dash"
                  pointerEvents="none"
                  style={[styles.at, styles.keptDash, lineStyle({a: at(n / count), b: at((n + 0.5) / count), widthPx: KEPT_DASH.width / scale}, scale, {x: 0, y: 0})]}
                />
              ));
            })}
          </React.Fragment>
        );
      })}
    </>
  );
}

/** The width and height of a label with the number to clear, in screen units. */
const LABEL = {width: 150, height: 36};

/** One label per panel with a clear planned, centred on the label's page point. */
export function ClearLabels({labels, scale}: {labels: {at: Point; count: number}[]; scale: number}): React.JSX.Element {
  return (
    <>
      {labels.map((l, i) => (
        <View
          key={i}
          testID="clear-count"
          pointerEvents="none"
          style={[styles.at, styles.label, {left: l.at.x * scale - LABEL.width / 2, top: l.at.y * scale - LABEL.height / 2}]}>
          <Text style={styles.labelText}>{clearCountLabel(l.count)}</Text>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  at: {position: 'absolute'},
  corner: {position: 'absolute', left: 0, top: 0},
  white: {backgroundColor: '#ffffff'},
  frame: {borderWidth: EMPTY_PAGE_FRAME_WIDTH, borderColor: '#000000'},
  dot: {backgroundColor: '#000000'},
  kept: {borderWidth: LINE, borderColor: KEPT_DASH.colour, borderStyle: 'dashed'},
  keptDash: {backgroundColor: KEPT_DASH.colour},
  label: {width: LABEL.width, height: LABEL.height, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center'},
  labelText: {fontSize: TEXT_SIZE, color: '#ffffff'},
});
