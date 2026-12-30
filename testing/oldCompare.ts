/**
 * The comparisons of src/template-run.ts as they were in version 0.0.49, before TASK-0157 made them quicker, copied
 * unchanged. __tests__/templateCompare.test.ts holds the quicker ones to the same answers and words. Change it only when
 * a rule of comparison changes on purpose.
 */
/* eslint-disable @typescript-eslint/no-unused-vars */
import {PEN_UNITS_PER_PX} from '../src/pixels';
import {WHITE_PEN} from '../src/plan';
import {INK_LISTS, type DeviceElement, type StrokeInk} from '../src/template-run';
import type {TemplateElement} from '../src/template';

/** What a copy of an item keeps (REF-0011): its kind, its layer and its number in the page. The uuid is not kept. */
const copyKey = (el: TemplateElement): string => el?.type + '|' + el?.layerNum + '|' + el?.numInPage;

/**
 * True when every item of `was` is in `now` with the same content (`copyContent` without the counts): the same kind,
 * layer and number in the page, and every plain field a read gives. With `exact`, `now` holds no other item, so the page
 * reads item for item as it did. Nothing rests on the uuid: a read hands it out anew, so it is no identity (TASK-0096,
 * "Ids are made per read"). Two items that read the same count as two.
 */
export function holdsSameItems(was: DeviceElement[], now: DeviceElement[], exact: boolean): boolean {
  return contentDiffers(was, now, false, false) === null && (!exact || was.length === now.length);
}

/**
 * True when `now` holds exactly the items of `was`, alike in every plain field but the number in the page, which may
 * differ, as after a delete on the same page.
 */
function sameItemsRenumbered(was: DeviceElement[], now: DeviceElement[]): boolean {
  const left = new Map<string, number>();
  for (const el of was) {
    const k = copyContent(el, false, false);
    left.set(k, (left.get(k) ?? 0) + 1);
  }
  for (const el of now) {
    const k = copyContent(el, false, false);
    const n = left.get(k) ?? 0;
    if (n === 0) {
      return false;
    }
    left.set(k, n - 1);
  }
  return was.length === now.length;
}

/** How many items of `found` match one item of `expected` each, one for one, by `key`. */
function matched(expected: DeviceElement[], found: DeviceElement[], key: (el: DeviceElement) => string): number {
  const left = new Map<string, number>();
  for (const el of expected) {
    left.set(key(el), (left.get(key(el)) ?? 0) + 1);
  }
  let n = 0;
  for (const el of found) {
    const k = key(el);
    if ((left.get(k) ?? 0) > 0) {
      n++;
      left.set(k, (left.get(k) ?? 0) - 1);
    }
  }
  return n;
}

/**
 * How a read of items compares with the items expected, for the device log and the reason on the page (TASK-0096): how
 * many each holds, how many items read are alike in every field compared (`copyContent` without the counts), and how
 * many are alike by kind, layer and, with `numbers`, number in the page. Without `numbers` the number in the page is
 * left out of both. It tells a copy that is older than the page (fewer items) from an item whose fields changed.
 */
export function itemsCompared(expected: DeviceElement[], found: DeviceElement[], numbers = true): string {
  const same = matched(expected, found, el => copyContent(el, false, numbers));
  const alike = matched(expected, found, el => (numbers ? copyKey(el) : el?.type + '|' + el?.layerNum));
  const by = numbers ? 'kind, layer and number' : 'kind and layer';
  return `${found.length} items read, ${expected.length} expected, ${same} alike in every field, ${alike} alike by ${by}`;
}

/**
 * True when every item of `found` is a copy of one item of `handed` (the items the run sent with insertElements), one for
 * one by kind, layer and number in the page, which a copy keeps (REF-0011). With `all`, every handed item has its copy.
 */
export function onlyCopiesOf(found: TemplateElement[], handed: TemplateElement[], all: boolean, numbers = true): boolean {
  const keyOf = (el: TemplateElement): string => (numbers ? copyKey(el) : el?.type + '|' + el?.layerNum);
  const left = new Map<string, number>();
  for (const el of handed) {
    if (typeof el?.numInPage !== 'number') {
      return false;
    }
    left.set(keyOf(el), (left.get(keyOf(el)) ?? 0) + 1);
  }
  for (const el of found) {
    const n = left.get(keyOf(el)) ?? 0;
    if (typeof el?.numInPage !== 'number' || n === 0) {
      return false;
    }
    left.set(keyOf(el), n - 1);
  }
  return !all || [...left.values()].every(n => n === 0);
}

/** A number as read, or null. */
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
/** A point as read, as [x, y], or null. */
const pointOf = (p: unknown): [number | null, number | null] | null => {
  const q = p as {x?: unknown; y?: unknown} | null | undefined;
  return q && typeof q === 'object' ? [num(q.x), num(q.y)] : null;
};

/**
 * One field a copy must keep: its name for the device log, its value as read, and whether the value may be written to
 * the log (`shown`). Values are shown only for short plain fields: numbers, a kind, and a text that is null or empty.
 */
type CopyField = {name: string; value: unknown; shown: 'value' | 'empty-text' | 'never'};

/**
 * The fields a copy of an item must keep (TASK-0096, review finding 4). They are everything a read gives as a plain
 * value: the kind, the layer, the number in the page, the tag (`userData`), the thickness, a pen stroke's pen kind and
 * colour, a line's kind, pen, colour, width, points and ellipse, and the item's box (`recognizeResult`). With
 * `withCounts`, also a pen stroke's two counts (its points and its outline), which only a read with the counts gives. A
 * pen stroke's points themselves, its pressures, its outline, its pen angles and which points are drawn sit behind the
 * Supernote's accessors: they are read with `TemplateDevice.strokeInk` and compared exactly by `inksDiffer` before the
 * old page is removed (fourth review), not here.
 */
function copyFields(el: DeviceElement, withCounts: boolean, numbers = true): CopyField[] {
  const stroke = el.stroke as Record<string, unknown> | null | undefined;
  const geo = el.geometry as Record<string, unknown> | null | undefined;
  const box = el.recognizeResult as Record<string, unknown> | null | undefined;
  const hasStroke = !!stroke && typeof stroke === 'object';
  const hasGeo = !!geo && typeof geo === 'object';
  const hasBox = !!box && typeof box === 'object';
  const field = (name: string, value: unknown, shown: CopyField['shown'] = 'value'): CopyField => ({name, value, shown});
  return [
    field('kind', el.type ?? null),
    field('layer', el.layerNum ?? null),
    field('number in the page', numbers ? el.numInPage ?? null : null),
    field('userData', typeof el.userData === 'string' ? el.userData : null, 'empty-text'),
    field('thickness', num(el.thickness)),
    field('pen stroke', hasStroke ? 'there' : null),
    field('pen colour', hasStroke ? num(stroke.penColor) : null),
    field('pen kind', hasStroke ? num(stroke.penType) : null),
    field('number of points', withCounts && el.type === 0 ? num(el.pointCount) : null),
    field('number of outline parts', withCounts && el.type === 0 ? num(el.contourCount) : null),
    field('line', hasGeo ? 'there' : null),
    field('line kind', hasGeo && typeof geo.type === 'string' ? geo.type : null),
    field('line colour', hasGeo ? num(geo.penColor) : null),
    field('line pen kind', hasGeo ? num(geo.penType) : null),
    field('line width', hasGeo ? num(geo.penWidth) : null),
    field('line points', hasGeo && Array.isArray(geo.points) ? geo.points.map(pointOf) : null, 'never'),
    field('ellipse centre', hasGeo ? pointOf(geo.ellipseCenterPoint) : null, 'never'),
    field('ellipse radii and angle', hasGeo ? [num(geo.ellipseMajorAxisRadius), num(geo.ellipseMinorAxisRadius), num(geo.ellipseAngle)] : null),
    field('box', hasBox ? [num(box.up_left_point_x), num(box.up_left_point_y), num(box.down_right_point_x), num(box.down_right_point_y)] : null),
    // Never a part's own page number, which names the new page on a copy.
    field('heading', partOf(el.title, ['X', 'Y', 'width', 'height', 'style', 'controlTrailNums'], numbers), 'never'),
    field('link', partOf(el.link, ['category', 'X', 'Y', 'width', 'height', 'style', 'linkType', 'destPath', 'destPage', 'fullText', 'showText', 'italic', 'fontSize', 'controlTrailNums'], numbers), 'never'),
    field('text box', partOf(el.textBox, ['fontSize', 'fontPath', 'textContentFull', 'textRect', 'textDigestData', 'textAlign', 'textBold', 'textItalics', 'textFrameWidthType', 'textFrameStyle', 'textEditable']), 'never'),
    field('star', partOf(el.fiveStar, ['points']), 'never'),
    field('picture', pictureRect(el.picture), 'never'),
  ];
}

/**
 * The named values of a part of an item, or null when the item has no such part. Without `numbers`, the list of the
 * items a heading or link covers counts by its length: a sticker's copies get new numbers (TASK-0114).
 */
function partOf(part: unknown, names: string[], numbers = true): unknown[] | null {
  if (!part || typeof part !== 'object') {
    return null;
  }
  return names.map(n => {
    const v = (part as Record<string, unknown>)[n] ?? null;
    return !numbers && n === 'controlTrailNums' && Array.isArray(v) ? v.length : v;
  });
}

/** Where a picture lies, or null. */
function pictureRect(picture: unknown): Array<number | null> | null {
  const r = (picture as {rect?: Record<string, unknown>} | null | undefined)?.rect;
  return r ? [num(r.left), num(r.top), num(r.right), num(r.bottom)] : null;
}

/** The fields of a straight line that may differ by 1 px between an item and its copy (REF-0011). */
const NEAR_FIELDS = new Set(['line points', 'ellipse centre', 'box']);

/** The fields of a picture's copy that may differ by 1 px: a sticker makes it 1 px wider and higher (TASK-0114). */
const PICTURE_FIELDS = new Set(['picture', 'box']);
/** The kind of a picture item. */
const PICTURE_KIND = 200;
/** True for a kind of item whose copy may lie 1 px off. */
const mayBeOff = (el: DeviceElement): boolean => el.type === 700 || el.type === PICTURE_KIND;

/** True when two values are alike with every number within 1. */
function within1(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= 1;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => within1(v, b[i]));
  }
  return a === b;
}

/**
 * True when the box of a straight line is what its own points and width give, within BOX_ROOM_PX: the Supernote's box of
 * the user's own line can be 2 px short, and the copy written from the same points gets the right one (TASK-0129). The
 * Supernote also rounds the sides: a line 1000 units wide, 10.4 px, got a left side 1.2 px off (TASK-0130).
 */
function boxFollows(line: CopyField[]): boolean {
  const value = (name: string): unknown => line.find(f => f.name === name)?.value;
  const [width, points] = [value('line width'), value('line points') as Array<[number, number] | null> | null];
  if (value('line kind') !== 'straightLine' || typeof width !== 'number' || !points || points.length < 2 || !points.every(p => p && p[0] !== null && p[1] !== null)) {
    return false;
  }
  const half = width / PEN_UNITS_PER_PX / 2;
  const [xs, ys] = [points.map(p => p![0]), points.map(p => p![1])];
  const box = value('box');
  const want = [Math.min(...xs) - half, Math.min(...ys) - half, Math.max(...xs) + half, Math.max(...ys) + half];
  return Array.isArray(box) && box.length === want.length && box.every((v, i) => typeof v === 'number' && Math.abs(v - want[i]) <= BOX_ROOM_PX);
}

/** How far a side of a straight line's box may lie from what its points and width give. The box is the Supernote's own. */
const BOX_ROOM_PX = 1.5;

/**
 * True when a copy reads like its original: every field equal, except those of a straight line in `NEAR_FIELDS`, and its
 * box, which may also follow from the copy's own points and width (`boxFollows`). The one rule for an item and its copy.
 */
function alikeFields(copy: CopyField[], original: CopyField[], isLine: boolean, isPicture = false): boolean {
  return unlikeFields(copy, original, isLine, isPicture).length === 0;
}

/** The names of the fields that keep a copy from reading like its original (`alikeFields`). */
function unlikeFields(copy: CopyField[], original: CopyField[], isLine: boolean, isPicture = false): string[] {
  return original.flatMap((f, i) =>
    JSON.stringify(f.value) === JSON.stringify(copy[i].value) ||
    (isPicture && PICTURE_FIELDS.has(f.name) && within1(f.value, copy[i].value)) ||
    (isLine && NEAR_FIELDS.has(f.name) && within1(f.value, copy[i].value)) ||
    (isLine && f.name === 'box' && boxFollows(copy))
      ? []
      : [f.name],
  );
}

/** At most this many differing items are named in the device log (TASK-0129). */
const DIFFERS_NAMED = 20;

/** What differs, item by item, at most `DIFFERS_NAMED` of them and then how many more. */
function named(differs: string[]): string {
  const more = differs.length - DIFFERS_NAMED;
  return differs.slice(0, DIFFERS_NAMED).join(' | ') + (more > 0 ? ' | and ' + more + ' more' : '');
}

/**
 * Everything a copy of an item must keep (`copyFields`), as one text to compare. This is what tells one item from
 * another: the uuid is made by each read (TASK-0096). Without `numbers` the number in the page is left out.
 */
export function copyContent(el: DeviceElement, withCounts: boolean, numbers = true): string {
  return JSON.stringify(copyFields(el, withCounts, numbers).map(f => f.value));
}

/** "the pen stroke on layer 2, number 4": which item, without its content. */
function itemWords(el: DeviceElement): string {
  const kind = el.type === 0 ? 'the pen stroke' : el.type === 700 ? 'the line' : 'the item of kind ' + String(el.type);
  return kind + ' on layer ' + String(el.layerNum) + ', number ' + String(el.numInPage);
}

/**
 * Which fields of `copy` differ from `original`, for the device log (review C). Both values are written only for a
 * short plain field (`CopyField.shown`); for a tag only when one side is null or empty; never for points.
 */
export function fieldsThatDiffer(copy: DeviceElement, original: DeviceElement, withCounts: boolean, only?: string[], numbers = true): string {
  const was = copyFields(original, withCounts, numbers);
  const now = copyFields(copy, withCounts, numbers);
  const words = (v: unknown): string => JSON.stringify(v) ?? 'nothing';
  const parts = was.flatMap((f, i) => {
    const after = now[i].value;
    if (JSON.stringify(f.value) === JSON.stringify(after) || (only && !only.includes(f.name))) {
      return [];
    }
    const showBoth = f.shown === 'value' || (f.shown === 'empty-text' && [f.value, after].some(v => v === null || v === ''));
    const plural = f.name.endsWith('points') || f.name.endsWith('angle');
    return [showBoth ? f.name + ' was ' + words(f.value) + ' and is ' + words(after) : f.name + (plural ? ' differ' : ' differs')];
  });
  return parts.join('; ');
}

/**
 * Null when each item of `found` has the same content (`copyContent`) as one item of `originals`, one for one, and,
 * with `all`, every original has its copy. Otherwise what differs, for the device log: the item (layer, kind, number)
 * and the fields that differ from the original with the same kind, layer and number (`fieldsThatDiffer`). Without
 * `asCopies` every field is compared exactly, as when one page is read twice.
 */
export function contentDiffers(found: DeviceElement[], originals: DeviceElement[], withCounts: boolean, all = true, asCopies = false): string | null {
  const left = [...originals];
  const unmatched: DeviceElement[] = [];
  // A copy made with a sticker has another number in the page, so copies are matched without it (TASK-0114).
  const numbers = !asCopies;
  const keyOf = (el: DeviceElement): string => (numbers ? copyKey(el) : el.type + '|' + el.layerNum);
  for (const el of found) {
    const k = copyContent(el, withCounts, numbers);
    let at = left.findIndex(o => copyContent(o, withCounts, numbers) === k);
    // With `asCopies`, `found` are copies of `originals`: a straight line and a picture may read 1 px off.
    if (at < 0 && asCopies && mayBeOff(el)) {
      at = left.findIndex(o => keyOf(o) === keyOf(el) && alikeFields(copyFields(el, withCounts, false), copyFields(o, withCounts, false), el.type === 700, el.type === PICTURE_KIND));
    }
    if (at < 0) {
      unmatched.push(el);
    } else {
      left.splice(at, 1);
    }
  }
  const differs = unmatched.map(el => {
    const of = left.findIndex(o => keyOf(o) === keyOf(el));
    return of >= 0 ? itemWords(el) + ': ' + fieldsThatDiffer(el, left.splice(of, 1)[0], withCounts, undefined, numbers) : itemWords(el) + ': no original of that kind, layer and number';
  });
  if (all) {
    differs.push(...left.map(o => 'no copy of ' + itemWords(o)));
  }
  return differs.length > 0 ? named(differs) : null;
}

/** The key of a pen stroke's ink: its layer and its number in the page, as `copyKey` of a pen stroke. */
const inkKey = (ink: StrokeInk): string => '0|' + ink.layerNum + '|' + ink.numInPage;

/** "the pen stroke on layer 2, number 4": which pen stroke, without what it draws. */
const strokeWords = (ink: StrokeInk): string => 'the pen stroke on layer ' + ink.layerNum + ', number ' + ink.numInPage;


/**
 * How the ink of `found` differs from that of `original`, or null when they are equal, compared exactly (fourth and
 * fifth review): every list in `INK_LISTS`, value for value. A list read on one page and not there on the other differs;
 * a failed list never counts as equal. The words give how many points differ and the largest difference in pixels, never
 * the points themselves.
 */
export function inkDiffers(found: StrokeInk, original: StrokeInk): string | null {
  const parts: string[] = [];
  for (const rule of INK_LISTS) {
    const a = found.lists[rule.name];
    const b = original.lists[rule.name];
    if (!a || !b || a.state === 'failed' || b.state === 'failed') {
      parts.push('its ' + rule.name + ' could not be read');
      continue;
    }
    if (a.state !== b.state) {
      parts.push('its ' + rule.name + ' is on one page only');
      continue;
    }
    if (a.state !== 'read' || b.state !== 'read') {
      continue;
    }
    if (a.values.length !== b.values.length) {
      parts.push(a.values.length + ' ' + rule.name + ' read, ' + b.values.length + ' expected');
      continue;
    }
    if (rule.name === 'points') {
      let differ = 0;
      let most = 0;
      a.values.forEach((p, i) => {
        const [x, y] = p as [number, number];
        const [ox, oy] = b.values[i] as [number, number];
        if (x !== ox || y !== oy) {
          differ += 1;
          most = Math.max(most, Math.hypot(x - ox, y - oy));
        }
      });
      if (differ > 0) {
        parts.push(differ + ' of ' + a.values.length + ' points differ, by up to ' + Math.round(most * 10) / 10 + ' px');
      }
    } else {
      const differ = a.values.filter((v, i) => JSON.stringify(v) !== JSON.stringify(b.values[i])).length;
      if (differ > 0) {
        parts.push(differ + ' of ' + a.values.length + ' ' + rule.name + ' differ');
      }
    }
  }
  return parts.length > 0 ? strokeWords(original) + ': ' + parts.join(', ') : null;
}

/**
 * How the ink read now differs from the ink expected, by layer and number, or null when every pen stroke of `expected`
 * is in `found` with equal ink and `found` holds no other (fourth review). Every stroke that differs is named (`named`).
 */
export function inksDiffer(found: StrokeInk[], expected: StrokeInk[]): string | null {
  const now = new Map(found.map(ink => [inkKey(ink), ink]));
  const differs = expected.flatMap(ink => {
    const there = now.get(inkKey(ink));
    const why = there ? inkDiffers(there, ink) : strokeWords(ink) + ': its points could not be found';
    return why ? [why] : [];
  });
  if (differs.length > 0) {
    return named(differs);
  }
  return found.length !== expected.length ? found.length + ' pen strokes read, ' + expected.length + ' expected' : null;
}

/**
 * How the ink of the copies on the new page differs from the ink of the originals, or null (TASK-0114). A sticker's
 * copies have new numbers, so each original is matched to one copy on the same layer that draws the same. A partly
 * erased stroke has no points: its copy must have the same outline, which must not be empty. Its eraser marks name
 * numbers of the old page and are not compared, as those of a whole stroke are not (`eraserNumbersChanged` counts them).
 */
export function inkCopiesDiffer(found: StrokeInk[], originals: StrokeInk[]): string | null {
  const left = [...found];
  const differs = originals.flatMap(ink => {
    const points = ink.lists.points;
    const piece = points?.state === 'read' && points.values.length === 0;
    const outline = ink.lists.contoursSrc;
    if (piece && !(outline?.state === 'read' && outline.values.length > 0)) {
      return [strokeWords(ink) + ': it has no points and no outline to compare'];
    }
    // The eraser marks of a whole stroke are numbered anew by a sticker too: its points and outline are what it draws.
    const comparable = withoutEraserMarks;
    const want = comparable(ink);
    const at = left.findIndex(o => o.layerNum === ink.layerNum && inkDiffers(comparable(o), want) === null);
    if (at >= 0) {
      left.splice(at, 1);
      return [];
    }
    const near = left.find(o => o.layerNum === ink.layerNum);
    return [near ? inkDiffers(comparable(near), want) ?? strokeWords(ink) + ': no copy' : strokeWords(ink) + ': no copy'];
  });
  if (differs.length > 0) {
    return named(differs);
  }
  return left.length > 0 ? left.length + ' pen strokes more than expected' : null;
}

const withoutEraserMarks = (one: StrokeInk): StrokeInk => ({...one, lists: {...one.lists, eraseLineTrailNums: {state: 'not-there'}}});

/** How many whole strokes have a copy that draws the same with other eraser marks, for the device log. */
export function eraserNumbersChanged(found: StrokeInk[], originals: StrokeInk[]): number {
  return originals.filter(ink => {
    const whole = ink.lists.points?.state === 'read' && ink.lists.points.values.length > 0;
    const same = found.filter(o => o.layerNum === ink.layerNum && inkDiffers(withoutEraserMarks(o), withoutEraserMarks(ink)) === null);
    return whole && same.length > 0 && !same.some(o => inkDiffers(o, ink) === null);
  }).length;
}

/**
 * Null when, layer by layer, the copies lie on each other in the order of their originals: each copy reads like the
 * original at the same place in the list as read. Otherwise the layers that differ.
 */
export function orderDiffers(found: DeviceElement[], originals: DeviceElement[]): string | null {
  const stacked = (list: DeviceElement[], layer: unknown): DeviceElement[] => list.filter(el => el.layerNum === layer);
  const layers = [...new Set(originals.map(el => el.layerNum))].filter(layer => {
    const [was, is] = [stacked(originals, layer), stacked(found, layer)];
    return was.length !== is.length || was.some((el, i) => contentDiffers([is[i]], [el], true, true, true) !== null);
  });
  return layers.length > 0 ? 'the items of layer ' + layers.join(', ') + ' lie in another order' : null;
}

/** Null unless a copy of a picture item has no picture where its original had one. */
export function pictureLost(found: DeviceElement[], originals: DeviceElement[]): string | null {
  const shown = (list: DeviceElement[]): number =>
    list.filter(el => el.type === PICTURE_KIND && !!(el.picture as {picturePath?: unknown} | null | undefined)?.picturePath).length;
  return shown(found) < shown(originals) ? 'a copied picture has no picture' : null;
}

/**
 * For each list, how many pen strokes had it read, not there and failed, for the device log (fifth review), such as
 * "points 4 read; contoursSrc 3 read, 1 not there". A list read empty is counted as read, and also named as empty.
 */
export function inkListCounts(ink: StrokeInk[]): string {
  return INK_LISTS.map(rule => {
    const states = ink.map(i => i.lists[rule.name]);
    const read = states.filter(s => s?.state === 'read');
    const empty = read.filter(s => s.state === 'read' && s.values.length === 0).length;
    const notThere = states.filter(s => s?.state === 'not-there').length;
    const failed = states.length - read.length - notThere;
    return rule.name + ' ' + read.length + ' read' + (empty > 0 ? ' (' + empty + ' empty)' : '') + ', ' + notThere + ' not there, ' + failed + ' failed';
  }).join('; ');
}

/**
 * How the small note's page differs from the items the picture should hold, or null: as many items, each like one of them
 * in kind and every field but its layer and its number, a straight line within 1 px. With a white mark among them, they
 * must also lie in the order given, or the mark might not cover what it covered.
 */
export function smallNoteDiffers(found: DeviceElement[], wanted: DeviceElement[]): string | null {
  if (found.length !== wanted.length) {
    return found.length + ' items read, ' + wanted.length + ' expected';
  }
  const fields = (el: DeviceElement): CopyField[] => copyFields(el, false, false).filter(f => f.name !== 'layer');
  const alike = (a: DeviceElement, b: DeviceElement): boolean => alikeFields(fields(a), fields(b), b.type === 700);
  const ordered = wanted.some(el => (el.geometry as {penColor?: unknown} | null | undefined)?.penColor === WHITE_PEN);
  const byNumber = [...found].sort((a, b) => (a.numInPage as number) - (b.numInPage as number));
  /** Which item differs and in what, against the expected item nearest to it (TASK-0130). */
  const unlike = (el: DeviceElement, among: DeviceElement[]): string => {
    const names = (w: DeviceElement) => unlikeFields(fields(el), fields(w), w.type === 700);
    const nearest = [...among].sort((a, b) => names(a).length - names(b).length)[0];
    return itemWords(el) + ': ' + fieldsThatDiffer(el, nearest, false, names(nearest));
  };
  if (ordered) {
    const at = byNumber.findIndex((el, i) => !alike(el, wanted[i]));
    if (at < 0) {
      return null;
    }
    const el = byNumber[at];
    return 'the items differ, or lie in another order: ' + (wanted.some(w => alike(el, w)) ? itemWords(el) + ' lies in another place in the order' : unlike(el, [wanted[at]]));
  }
  const left = [...wanted];
  for (const el of byNumber) {
    const at = left.findIndex(w => alike(el, w));
    if (at < 0) {
      return 'an item of kind ' + String(el.type) + ' differs from every item expected: ' + unlike(el, left);
    }
    left.splice(at, 1);
  }
  return null;
}

/**
 * `smallNoteDiffers` for a small note that also got planned lines (`added`, told apart by their tags). Each planned line
 * must be there once, with its ends, colour and width, and lie after the page's own items, so a white mark covers them.
 * A line made by createElement reads back with fields it was not given, so only those are compared.
 */
export function addedDiffers(found: DeviceElement[], wanted: DeviceElement[], added: DeviceElement[]): string | null {
  const tags = new Set(added.map(el => el.userData));
  const own = found.filter(el => tags.has(el.userData));
  const rest = found.filter(el => !tags.has(el.userData));
  if (own.length !== added.length) {
    return own.length + ' planned lines read, ' + added.length + ' expected';
  }
  const shape = (el: DeviceElement): unknown[] => {
    const geo = (el.geometry ?? {}) as {points?: unknown[]; penColor?: unknown; penWidth?: unknown};
    return [geo.penColor, geo.penWidth, (geo.points ?? []).map(pointOf)];
  };
  for (const el of added) {
    const there = own.find(o => o.userData === el.userData);
    const [a, b] = [shape(el), there ? shape(there) : []];
    if (!there) {
      return 'a planned line differs: it was not read';
    }
    const wrong = [a[0] !== b[0] ? 'line colour' : '', a[1] !== b[1] ? 'line width' : '', within1(a[2], b[2]) ? '' : 'line points'].filter(Boolean);
    if (wrong.length > 0) {
      return 'a planned line differs: ' + itemWords(there) + ': ' + wrong.join(', ');
    }
  }
  const last = Math.max(-1, ...rest.map(el => el.numInPage as number));
  if (own.some(el => (el.numInPage as number) <= last)) {
    return 'a planned line lies under an item of the page';
  }
  return smallNoteDiffers(rest, wanted);
}

