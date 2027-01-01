/**
 * Straight lines that are read and written again (TASK-0112; supernote-plugins-common REF-0011, "The sums" and "The
 * correction"). The note stores a point in finer units than pixels. The Supernote writes a point with the page's size
 * minus one and reads it with the page's size, so a read can be 1 px off, and a copy of a copy would move again. Pure
 * functions with no device calls (__tests__/straightLines.test.ts).
 */
import type {Size} from './geometry';

/**
 * The stored size of a page of each size the Supernote has, down and across, as sn-plugin-lib 0.2.5 gives them
 * (src/utils/PointUtils.ts: `getRealMaxX` is the stored size down, `getRealMaxY` across). Only the 1920 x 2560 page was
 * measured; the other sizes are calculated. A note file of a landscape Manta states 16224 down and 21632 across for its
 * 2560 x 1920 page, as listed here; how a point is read back there was not measured (TASK-0185).
 */
const STORED_SIZES: Record<string, {down: number; across: number}> = {
  '1920x2560': {down: 21632, across: 16224},
  '1404x1872': {down: 15819, across: 11864},
  '2560x3414': {down: 28854, across: 21632},
  '1872x2496': {down: 21098, across: 15819},
  '2560x1920': {down: 16224, across: 21632},
  '1872x1404': {down: 11864, across: 15819},
  '3414x2560': {down: 21632, across: 28854},
  '2496x1872': {down: 15819, across: 21098},
};

/** How one axis is written to the note and read back: `at` is the pixel, the answer the pixel read. */
type Trip = (at: number) => number;

/** Down the page: written as y × stored / (height − 1), read as stored × height / stored size. */
const downTrip = (height: number, stored: number): Trip => y => Math.round((Math.round((y * stored) / (height - 1)) * height) / stored);
/** Across the page, which is stored from the right edge. */
const acrossTrip = (width: number, stored: number): Trip => x =>
  width - 1 - Math.round((Math.round(((width - 1 - x) * stored) / (width - 1)) * width) / stored);

/**
 * The pixel to write so that the next read gives `read` again: of `read`, `read` − 1 and `read` + 1 the first that does.
 * When none does, `fallback`. A value that is no pixel of the page stays as it is.
 */
function corrected(read: number, last: number, trip: Trip, fallback: number): number {
  // A line on the page's edge reads 1 px outside it (the last pixel down reads as the page's height), and is corrected too.
  if (!Number.isInteger(read) || read < -1 || read > last + 1) {
    return read;
  }
  const found = [read, read - 1, read + 1].find(c => c >= 0 && c <= last && trip(c) === read);
  return found ?? fallback;
}

/** A point as read, corrected for writing on a page of this size; unchanged for a size that is not listed. */
export function correctPoint<P extends {x: number; y: number}>(point: P, page: Size): P {
  const stored = STORED_SIZES[page.width + 'x' + page.height];
  if (!stored) {
    return point;
  }
  const {width: w, height: h} = page;
  return {
    ...point,
    x: corrected(point.x, w - 1, acrossTrip(w, stored.across), w - 1 - Math.round(((w - 1 - point.x) * (w - 1)) / w)),
    y: corrected(point.y, h - 1, downTrip(h, stored.down), Math.round((point.y * (h - 1)) / h)),
  };
}

/**
 * What a read of the page gives for a point written at this pixel: the two sums above, with the place kept in the note's
 * finer units between them. Unchanged for a size that is not listed.
 */
export function pageRead(point: {x: number; y: number}, page: Size): {x: number; y: number} {
  const stored = STORED_SIZES[page.width + 'x' + page.height];
  return stored ? {x: acrossTrip(page.width, stored.across)(point.x), y: downTrip(page.height, stored.down)(point.y)} : {x: point.x, y: point.y};
}

/**
 * What the selection of a sticker just put in reads for a point written into it at this pixel, before the whole number of
 * pixels the sticker was moved by is taken off (TASK-0182). The pixel is read with the page's size minus one against the
 * page's size, in one rounding. For some pixels near the middle of the page a read of the page gives another answer; which
 * of the two the selection gives there was not measured, so `sureX` and `sureY` are false for them.
 */
export function selectionRead(point: {x: number; y: number}, page: Size): {x: number; y: number; sureX: boolean; sureY: boolean} {
  if (!STORED_SIZES[page.width + 'x' + page.height]) {
    return {x: point.x, y: point.y, sureX: true, sureY: true};
  }
  const {width: w, height: h} = page;
  const x = w - 1 - Math.round(((w - 1 - point.x) * w) / (w - 1));
  const y = Math.round((point.y * h) / (h - 1));
  const of = pageRead(point, page);
  return {x, y, sureX: of.x === x, sureY: of.y === y};
}

/** The kinds of geometry that are ellipses: their reads were not measured, so they are not corrected. */
const NOT_CORRECTED = new Set(['GEO_circle', 'GEO_ellipse']);

/**
 * The geometry of an item of type 700 with its points corrected for writing again, or the geometry as it was: with no
 * page size, a size that is not listed, an ellipse or circle, or no list of points. The geometry given is not changed.
 */
export function correctGeometry<G>(geometry: G, page: Size | undefined): G {
  const geo = geometry as {type?: unknown; points?: unknown} | null | undefined;
  if (!page || !STORED_SIZES[page.width + 'x' + page.height] || !geo || typeof geo !== 'object' || !Array.isArray(geo.points) || NOT_CORRECTED.has(String(geo.type))) {
    return geometry;
  }
  const points = (geo.points as Array<{x: number; y: number}>).map(p => (p && typeof p === 'object' ? correctPoint(p, page) : p));
  return {...geo, points} as G;
}
