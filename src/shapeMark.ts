/**
 * The mark that remembers the shape of panels without a border after a Draw (TASK-0117, part 2). Draw puts one white line of
 * 100 units from (2, 2) to (10, 10); its tag holds, for every panel without a border, the four corners and border widths.
 * It has no device calls.
 *
 * The tag is `cp1|<id>|s1|<counter>|<page width>x<page height>|<shapes>|<check>`. `s1` is the part "shapes, version 1". The
 * shapes are separated by ";", each as x,y of the four corners (top left, top right, bottom right, bottom left) and the
 * widths top,right,bottom,left, with one decimal. `check` is FNV-1a over the three fields before it. Later versions must keep
 * reading this (RISK-0015). The counter is the fourth field in every version.
 *
 * The highest readable counter counts, so no Draw has to delete an old mark. The mark is found by its tag, never by its
 * place: a piece the eraser cut keeps the whole tag and has no points.
 */
import type {KeptShape} from './edits';
import type {Point, Rect, Size} from './geometry';
import {boundsOf, isOwnMark, isShapeMarkPart, readTag} from './plan';

/** The most characters a mark's tag may have. A tag of 4000 came back whole; the oldest shapes beyond this are left out. */
export const MARK_TAG_MAX = 2000;
/** The characters before the settings: `cp1|k3x9a2|s1|`. */
const HEAD_CHARS = 14;
/** The part of the mark's tag. */
export const SHAPE_MARK_PART = 's1';
/**
 * The part of a mark that says more (TASK-0131): the layer it lies on holds every border of the page as this plugin's own
 * lines, so the page opens with that layer alone. Its settings are those of `s1`.
 */
export const SHAPE_MARK_EVERY_PART = 's2';
/** Where Draw puts the mark: a line of 100 units in the top left corner of the page. */
export const SHAPE_MARK_POINTS: [Point, Point] = [
  {x: 2, y: 2},
  {x: 10, y: 10},
];
/** How far the lasso reaches round a mark that is taken away, in page pixels. */
const MARK_LASSO_PAD_PX = 3;

/** The rectangle Draw lassoes to take old marks away. What it holds is checked like any other lasso. */
export function shapeMarkLasso(marks: {a: Point; b: Point}[], page: Size): Rect {
  const b = boundsOf(marks.flatMap(m => [m.a, m.b]));
  return {
    left: Math.max(0, Math.floor(b.left - MARK_LASSO_PAD_PX)),
    top: Math.max(0, Math.floor(b.top - MARK_LASSO_PAD_PX)),
    right: Math.min(page.width, Math.ceil(b.right + MARK_LASSO_PAD_PX)),
    bottom: Math.min(page.height, Math.ceil(b.bottom + MARK_LASSO_PAD_PX)),
  };
}

/** An element as far as a mark is concerned: its tag and its layer. */
export type Marked = {userData?: unknown; layerNum?: unknown};

/** The mark that counts on a page. `layer` is that of the element it was read from; `every` is true for an `s2` mark. */
export type ShapeMark = {shapes: KeptShape[]; counter: number; layer: number | null; every?: boolean};

const num = (v: number) => String(Math.round(v * 10) / 10);
const shapeText = ({corners, widths}: KeptShape) =>
  [...corners.flatMap(p => [p.x, p.y]), widths.top, widths.right, widths.bottom, widths.left].map(num).join();

/* eslint-disable no-bitwise -- FNV-1a is made of them. */
export function checkOf(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
/* eslint-enable no-bitwise */

/** The part of the tag after `cp1|<id>|s1|`. When the list is too long, the oldest shapes are left out. */
export function shapeMarkSettings(counter: number, page: Size, shapes: KeptShape[], max = MARK_TAG_MAX): string {
  const head = counter + '|' + Math.round(page.width) + 'x' + Math.round(page.height) + '|';
  const room = max - HEAD_CHARS - head.length - 9;
  const texts = shapes.map(shapeText);
  let from = texts.length;
  let length = -1;
  while (from > 0 && length + 1 + texts[from - 1].length <= room) {
    length += 1 + texts[--from].length;
  }
  const body = head + texts.slice(from).join(';');
  return body + '|' + checkOf(body);
}

function parseShape(text: string): KeptShape | null {
  const v = text.split(',').map(t => (/^-?[0-9]+(\.[0-9])?$/.test(t) ? Number(t) : NaN));
  if (v.length !== 12 || v.some(n => !Number.isFinite(n))) {
    return null;
  }
  const at = (i: number) => ({x: v[2 * i], y: v[2 * i + 1]});
  return {corners: [at(0), at(1), at(2), at(3)], widths: {top: v[8], right: v[9], bottom: v[10], left: v[11]}};
}

function parseSettings(settings: string, page: Size): {shapes: KeptShape[]; counter: number} | null {
  const fields = settings.split('|');
  if (fields.length !== 4 || fields[3] !== checkOf(fields.slice(0, 3).join('|'))) {
    return null;
  }
  const [counter, size, list] = fields;
  if (!/^[0-9]+$/.test(counter) || size !== Math.round(page.width) + 'x' + Math.round(page.height)) {
    return null;
  }
  const shapes = list === '' ? [] : list.split(';').map(parseShape);
  return shapes.every(s => s !== null) ? {shapes: shapes as KeptShape[], counter: Number(counter)} : null;
}

/**
 * The keyword of the text block that keeps the same shapes inside the picture "Template" makes the background
 * (TASK-0211, RISK-0015). Its text is "s1|" and then the settings of the mark, with every shape, since a picture has room.
 */
export const SHAPE_BLOCK_KEYWORD = 'ComicPanels shapes';
export const shapeBlockText = (page: Size, shapes: KeptShape[]): string => SHAPE_MARK_PART + '|' + shapeMarkSettings(1, page, shapes, Infinity);
/** The shapes such a text holds for a page of this size; none when it is missing, damaged, unknown or for another size. */
export function readShapeBlock(text: string | null, page: Size): KeptShape[] {
  const head = SHAPE_MARK_PART + '|';
  return text?.startsWith(head) ? parseSettings(text.slice(head.length), page)?.shapes ?? [] : [];
}

/** The tags of the marks among these elements, of any version. */
function marksOf(elements: Marked[]) {
  return elements.flatMap(el => {
    const tag = readTag(el?.userData);
    return tag && isOwnMark(tag.mark) && isShapeMarkPart(tag.part) ? [{tag, layer: typeof el.layerNum === 'number' ? el.layerNum : null}] : [];
  });
}

/** The mark that counts: the readable one for this page size with the highest counter, or null. */
export function readShapeMark(elements: Marked[], page: Size): ShapeMark | null {
  let best: ShapeMark | null = null;
  for (const {tag, layer} of marksOf(elements)) {
    const read = tag.part === SHAPE_MARK_PART || tag.part === SHAPE_MARK_EVERY_PART ? parseSettings(tag.settings, page) : null;
    if (read && (!best || read.counter > best.counter)) {
      best = {...read, layer, ...(tag.part === SHAPE_MARK_EVERY_PART ? {every: true} : {})};
    }
  }
  return best;
}

/**
 * The mark a Draw puts in when `wanted` are the panels without a border after it, or null when none is needed: the list is as
 * the page's mark has it, which for a page with no mark is empty, and `every` (when given) is what the mark says already.
 * `layer` is that of the mark it replaces, or null. `under` are the shapes the background picture holds (TASK-0211): a mark
 * wins over them, so a page with no mark, or one whose marks this Draw takes away (`taking`), gets an empty one when no panel
 * is without a border.
 */
export function nextShapeMark(
  elements: Marked[],
  page: Size,
  wanted: KeptShape[],
  every?: boolean,
  under: KeptShape[] = [],
  taking = false,
): {settings: string; layer: number | null; every?: boolean} | null {
  const now = readShapeMark(elements, page);
  const next = shapeMarkSettings(0, page, wanted);
  const listOf = (shapes: KeptShape[]) => shapes.map(shapeText).sort().join(';');
  // What would be read back, so a list cut short for its length is not put in again at every Draw.
  const kept = parseSettings(next, page)?.shapes ?? [];
  const says = every ?? !!now?.every;
  const overrules = wanted.length === 0 && under.length > 0 && (!now || taking);
  if (!overrules && listOf(kept) === listOf(now?.shapes ?? []) && says === !!now?.every) {
    return null;
  }
  return {settings: freshShapeMark(elements, page, wanted), layer: now?.layer ?? null, ...(says ? {every: true} : {})};
}

/** A mark of these shapes that counts above every mark among these elements. */
export function freshShapeMark(elements: Marked[], page: Size, shapes: KeptShape[]): string {
  const counters = marksOf(elements).map(({tag}) => Number(tag.settings.split('|')[0])).filter(n => Number.isInteger(n) && n > 0);
  return shapeMarkSettings(Math.max(0, ...counters) + 1, page, shapes);
}
