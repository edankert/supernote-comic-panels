/**
 * The device steps of "Draw as: Template" (FEAT-0007, TASK-0047): the picture of the page's panels is made from a copy of
 * the note, kept in MyStyle/Comic Panels with Save as template Yes, and then the open note gets a new page with it, which
 * replaces the open page with "Update this page". The order is the one measured on a Supernote (supernote-plugins-common
 * REF-0011, "A page that exists gets a new background by being replaced"): save, copy, empty in the copy, picture, new
 * page, reload, layers and items, reload, read back and compare, and only then remove the old page.
 *
 * The device is passed in (`templateDevice` in supernote.ts is the real one), so __tests__/templateRun.test.ts runs every
 * path on a stand-in. The rules come from template.ts. Every step writes one "template:" line with its time to the device
 * log. Never throws: every ending is a TemplateReport for the main page's message line.
 */
import type {Size} from './geometry';
import {PEN_UNITS_PER_PX} from './pixels';
import {templateHidden, WHITE_PEN, isGapLine, isWhiteMarkPart, readTag, runsAlong, type BorderLine, type Layer} from './plan';
import {correctGeometry, pageRead} from './straightLines';
import {askedAtLeast, drawnWidth} from './whiteGaps';
import {copiesDiffer, objectLines, inkOf, readPageOfNote, stickerOfLayer, type ByteReader, type NoteMark} from './sticker-file';
import {CARRY_LOAD_MS, TAP_NEEDED, carrier, isPanelLayer, type CarryDevice, type Sticker} from './carry-run';
import {
  ELEMENT_TYPES,
  HIDDEN_TEMPLATE_REFUSAL, hiddenTemplateRefused, COPY_LAYER_IDS,
  MAIN_LAYER_ID,
  REMOVE_OLD_PAGE_AFTER_UPDATE,
  TEMPLATE_FOLDER,
  WHITE_TEMPLATE,
  chosenBorders,
  comeBack,
  countsDiffer,
  freeTemplateName,
  goesInPicture,
  isOwnItem,
  isPartlyErased,
  pictureCopyPlan,
  templatePicturePath,
  updateBlockers,
  updateRefusal,
  UPDATE_PAGE_ALIKE,
  updateTwinRefusal,
  type PageRole,
  type PictureBackground,
  type PictureCopyPlan,
  type SeenAfterRemoval,
  type TemplateChoices,
  type TemplateElement,
  type TemplateOutcome,
  type TemplateReport,
} from './template';

/** One item as the device read it. With `counts`, pen strokes carry pointCount and contourCount (TemplateElement). */
export type DeviceElement = TemplateElement & Record<string, unknown>;

/**
 * The names of the lists a pen stroke carries behind the Supernote's accessors, as sn-plugin-lib 0.2.5 declares them
 * (`node_modules/sn-plugin-lib/src/model/Element.ts`). On the stroke: `points`, `pressures`, `eraseLineTrailNums`,
 * `flagDraw` and `markPenDirection` (class Stroke, lines 741 to 771). On every item: `angles` and `contoursSrc` (class
 * Element, lines 519 and 530). `recognPoints` (line 776) is not read: the library's accessor drops every entry
 * (supernote-plugins-common REF-0004 line 173), and it holds what handwriting recognition read, not what is drawn.
 */
export type InkListName = 'points' | 'pressures' | 'flagDraw' | 'markPenDirection' | 'eraseLineTrailNums' | 'angles' | 'contoursSrc';

/**
 * One list of a pen stroke as a read answered (fifth review). 'read', with its values ([x, y] for points; an empty
 * list, which the library counts as -1, reads as no values); 'not-there', when the item has no such list; 'failed', when
 * the count or the read threw or answered something that is no list of that length.
 */
export type InkList = {state: 'read'; values: unknown[]} | {state: 'not-there'} | {state: 'failed'};

/** What one pen stroke draws (fourth and fifth review): each of its lists, by layer and number in the page. */
export type StrokeInk = {layerNum: number; numInPage: number; lists: Record<InkListName, InkList>};

/**
 * What the run asks of each list of a pen stroke (fifth review). `optional`: the library marks the list optional, so a
 * stroke without it on both pages is equal (`eraseLineTrailNums`: "optional; can be omitted when inserting a stroke",
 * Element.ts line 757; `contoursSrc`: "Optional in most cases (updates may omit it)", line 527). Every other list must be
 * read on both pages. `perPoint`: one value per point, as a plugin writes a stroke and cuts one (REF-0019 lines 342, 343
 * and 682: `pressures` and `flagDraw` as long as `points`; `angles` "when they have that length", so not checked).
 * `words` names the list on the screen.
 */
export const INK_LISTS: ReadonlyArray<{name: InkListName; words: string; optional: boolean; perPoint: boolean}> = [
  {name: 'points', words: 'points', optional: false, perPoint: true},
  {name: 'pressures', words: 'pressure', optional: false, perPoint: true},
  {name: 'flagDraw', words: 'drawing flags', optional: false, perPoint: true},
  {name: 'angles', words: 'pen angles', optional: false, perPoint: false},
  {name: 'markPenDirection', words: 'marker direction', optional: false, perPoint: false},
  {name: 'eraseLineTrailNums', words: 'eraser marks', optional: true, perPoint: false},
  {name: 'contoursSrc', words: 'outline', optional: true, perPoint: false},
];

/**
 * The device calls of a template run. None throws: a refusal or an odd answer comes back as false or null. A call that
 * reads the open note after a change to its file comes after `reload`.
 */
/**
 * What the Android module's comparison of two page pictures gives (`PageCompare.kt`): the inked pixels of each picture that
 * the other has no ink within 1 px of, and the 64 px square with the most of them (`count` pixels, inside the box).
 */
export type LookAnswer = {
  missing: number;
  extra: number;
  count: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
  ms: number;
  /** The inked pixels of each picture; a picture of a page with ink that has none is blank. */
  oldInk: number;
  newInk: number;
  /** Pixels that differ and were allowed: see `compareLook`. */
  allowedMissing: number;
  allowedExtra: number;
  /** Why the template picture of `EdgeCheck` was not used (another size, not readable); '' or absent when it was. */
  templateUnused?: string;
};
/**
 * The picture of the old page's template and this plugin's white lines [x1, y1, x2, y2, half width] on the old page: beside
 * them a soft edge of the old template may be gone (TASK-0152, TASK-0159).
 */
export type EdgeCheck = {template: string; lines: number[][]};
/** `ink`: the inked pixels of a picture; `along`: for each segment, the share of it that has ink at most 2 px away. */
export type InkAlong = {ink: number; along: number[]};

export interface TemplateDevice extends CarryDevice {
  /** The order of the layers of a page, top first, without the background (`sortLayers`). */
  sortLayers(notePath: string, page: number, ids: number[]): Promise<boolean>;
  /**
   * Compares two page pictures. `exempt` are segments [x1, y1, x2, y2, half width] in which the new picture may have ink
   * the old one has not. Ink of the old picture that is ink in `leftOut` too may be missing from the new one. `hidden`
   * are pairs of segments [x1, y1, x2, y2, half width, x1, y1, x2, y2, half width], a white mark and the border line of
   * the user's it takes away: ink of the old picture that lies in both may be missing. With `edge`, a pixel at the edge of
   * one of `edge.lines` may be missing where `edge.template` has ink, when it is paler than every pen or when it is a soft
   * edge of the template in the template's own shade, not a pen's. Null when it cannot be done.
   */
  compareLook(oldPng: string, newPng: string, exempt: number[][], leftOut: string | null, hidden: number[][], edge: EdgeCheck | null): Promise<LookAnswer | null>;
  /** How much ink a picture has, and along each segment [x1, y1, x2, y2] in px; null when it cannot be read. */
  inkAlong(png: string, segments: number[][]): Promise<InkAlong | null>;
  /** Deletes items of the page on the screen by their numbers, on one layer. Hidden originals stay (REF-0004). */
  deleteOpenPageItems(page: number, layerId: number, nums: number[]): Promise<boolean>;
  /** Asks for the permissions to read and write files; true when both are granted. */
  permit(): Promise<boolean>;
  saveNote(): Promise<boolean>;
  /** The plugin's own folder, or null. */
  pluginDir(): Promise<string | null>;
  layers(notePath: string, page: number): Promise<Layer[] | null>;
  /** The items of a page; with `counts`, copies of them with the two counts of each pen stroke added. */
  elements(notePath: string, page: number, counts: boolean): Promise<DeviceElement[] | null>;
  /**
   * What each pen stroke of a page draws, read in full from its lists (TASK-0096, fourth and fifth review): each list of
   * `INK_LISTS`, by layer and number in the page, as read, not there or failed. A read only; the items read for it are released. Null when
   * the page or the points of any pen stroke cannot be read.
   */
  strokeInk(notePath: string, page: number): Promise<StrokeInk[] | null>;
  /** The size of a file in bytes; null when the plugin cannot read files in parts (TASK-0151). */
  fileSize(path: string): Promise<number | null>;
  /** `length` bytes of a file from `start`; null when they cannot be read. */
  readRange(path: string, start: number, length: number): Promise<Uint8Array | null>;
  /** Writes a sticker file, which must be new, in the plugin's own folder. */
  writeSticker(path: string, bytes: Uint8Array): Promise<boolean>;
  keyWords(notePath: string, page: number): Promise<number | null>;
  pageCount(notePath: string): Promise<number | null>;
  exists(path: string): Promise<boolean | null>;
  makeDir(path: string): Promise<boolean>;
  listFiles(folder: string): Promise<string[] | null>;
  copyFile(from: string, to: string): Promise<boolean>;
  /** Deletes a file in the plugin's own folder; refuses any other path. */
  deleteFile(path: string): Promise<boolean>;
  fileMd5(path: string): Promise<string | null>;
  clearLayer(notePath: string, page: number, layerId: number): Promise<boolean>;
  deleteElements(notePath: string, page: number, nums: number[]): Promise<boolean>;
  /** Writes the picture of a page's template alone (generateNoteTemplatePng). */
  makeTemplatePicture(notePath: string, page: number, pngPath: string): Promise<boolean>;
  /** Makes a note of one page with this template (createNote). `template` is as for `insertPage`. */
  createNote(notePath: string, template: string, portrait: boolean): Promise<boolean>;
  /** The size of a page in pixels, or null. */
  pageSize(notePath: string, page: number): Promise<Size | null>;
  /** Writes the picture of a page (generateNotePng, type 1). */
  makePicture(notePath: string, page: number, pngPath: string): Promise<boolean>;
  /**
   * The MD5 of a page's template picture, without the "_" and number after it; '' when the Supernote names no MD5 for the
   * page's template; null only when the read failed, so a failed read is never taken for "no template" (review finding 6).
   */
  pageTemplateMd5(notePath: string, page: number): Promise<string | null>;
  /** What the Supernote calls the page's template; null when it cannot be read. */
  pageTemplateName(notePath: string, page: number): Promise<string | null>;
  /** Adds a page at `page`. `template` is the full path of a picture, or WHITE_TEMPLATE. */
  insertPage(notePath: string, page: number, template: string): Promise<boolean>;
  insertLayer(notePath: string, page: number, layer: Layer): Promise<boolean>;
  insertElements(notePath: string, page: number, elements: DeviceElement[]): Promise<boolean>;
  removePage(notePath: string, page: number): Promise<boolean>;
  reload(): Promise<boolean>;
  jumpToPage(page: number): Promise<boolean>;
  wait(ms: number): Promise<void>;
  now(): number;
  /** One line to the device log; the device adds the CPTIME prefix. */
  log(text: string): void;
  /** The words of the step that runs now, for the progress bar. */
  progress(label: string, fraction?: number): void;
}

/**
 * The open page: the note's path and the page's index (the first page is 0). With `size`, its size in pixels, straight
 * lines are corrected before they are written, and the picture is made without copying the note file (TASK-0112).
 */
export type OpenPage = {filePath: string; page: number; size?: Size};

/** The wait after each reloadFile, as in the measured run (REF-0011: 1.5 s after each reload). */
export const TEMPLATE_RELOAD_WAIT_MS = 1500;
/** How long a device call of the run may take before the run stops waiting for it: a short one, and one that reads or writes a page or a file. */
export const CALL_LIMIT_MS = 30_000;
export const LONG_CALL_LIMIT_MS = 180_000;
/** How long the run waits, after a sticker was sent a second time, for the first one to land before the last checks. */
export const LATE_STICKER_MS = 45_000;
/** The pictures of the old and of the new page that are compared before the old page goes (`compareLook`). */
export const OLD_LOOK_FILE = 'template-look-old.png';
export const NEW_LOOK_FILE = 'template-look-new.png';
export const OLD_BACKGROUND_LOOK_FILE = 'template-look-background.png';
/** The start of the line in the device log that says why the comparison went without the old template (TASK-0152). */
const EDGE_UNUSED = 'template: the picture of the old template is not used: ';

const LONG_CALLS = ['saveNote', 'elements', 'strokeInk', 'reload', 'makeTemplatePicture', 'createNote', 'makePicture', 'compareLook', 'inkAlong', 'insertPage', 'insertElements', 'removePage', 'copyFile', 'fileMd5', 'clearLayer', 'deleteElements', 'saveSticker', 'insertSticker', 'readRange', 'writeSticker'];
const SHORT_CALLS = ['permit', 'pluginDir', 'layers', 'openPage', 'setLayers', 'sortLayers', 'lasso', 'selectionBox', 'endSelection', 'moveSelection', 'jumpToPage', 'itemsOnLayer', 'keyWords', 'pageCount', 'exists', 'makeDir', 'listFiles', 'deleteFile', 'pageTemplateMd5', 'pageTemplateName', 'pageSize', 'insertLayer', 'deleteOpenPageItems', 'fileSize'];
/** The calls that write on a note or into MyStyle. After a call ran out of time none of these is made: it may still be running. */
const NO_WRITE_AFTER_TIMEOUT = new Set(['createNote', 'insertPage', 'insertLayer', 'sortLayers', 'insertElements', 'insertSticker', 'moveSelection', 'lasso', 'saveSticker', 'removePage', 'copyFile', 'makeDir', 'clearLayer', 'deleteElements', 'deleteOpenPageItems', 'writeSticker']);

/**
 * The device with a time limit on every call, so no call can leave the run hanging (review of 2026-12-28). A call that
 * runs out of time throws, and from then on the calls that write answer false without being made. The putting back of
 * layers (`setLayers`, and the save it needs) still goes through.
 */
function limited(dev: TemplateDevice, timedOut: {call: string | null}): TemplateDevice {
  const of = dev as unknown as Record<string, (...args: unknown[]) => Promise<unknown>>;
  const out: Record<string, unknown> = {
    wait: (ms: number) => dev.wait(ms),
    now: () => dev.now(),
    log: (text: string) => dev.log(text),
    progress: (label: string, fraction?: number) => dev.progress(label, fraction),
  };
  for (const name of [...LONG_CALLS, ...SHORT_CALLS]) {
    out[name] = (...args: unknown[]) => {
      if (timedOut.call !== null && NO_WRITE_AFTER_TIMEOUT.has(name)) {
        dev.log('template: ' + name + ' is not made after ' + timedOut.call + ' gave no answer');
        return Promise.resolve(false);
      }
      const limit = LONG_CALLS.includes(name) ? LONG_CALL_LIMIT_MS : CALL_LIMIT_MS;
      return new Promise((resolve, reject) => {
        const began = dev.now();
        const took = (): void => {
          if (!['selectionBox', 'openPage', 'exists', 'fileSize', 'readRange'].includes(name)) {
            dev.log('template: call ' + name + ', ' + (dev.now() - began) + ' ms');
          }
        };
        const timer = setTimeout(() => {
          timedOut.call = name;
          dev.log('template: ' + name + ' gave no answer in ' + limit / 1000 + ' s');
          reject(new Error(name + ' gave no answer'));
        }, limit);
        of[name](...args).then(
          value => {
            clearTimeout(timer);
            took();
            resolve(value);
          },
          (e: unknown) => {
            clearTimeout(timer);
            took();
            reject(e);
          },
        );
      });
    };
  }
  return out as unknown as TemplateDevice;
}
/** The copy of the note the picture is made from, in the plugin's own folder. A copy an earlier run left is deleted first. */
export const NOTE_COPY_FILE = 'template-copy.note';
/** The note of one page the picture is made from, in the plugin's own folder. */
export const PICTURE_NOTE_FILE = 'template-picture.note';
/** The open page's background alone, in the plugin's own folder: the template of that small note. */
export const BACKGROUND_FILE = 'template-background.png';

/** True when `path` lies inside `folder` (not the folder itself). The run deletes files only in the plugin's own folder. */
export function isInFolder(path: string, folder: string | null): boolean {
  if (!folder || !path) {
    return false;
  }
  const base = folder.replace(/\/+$/, '') + '/';
  return path.startsWith(base) && path.length > base.length && !path.slice(base.length).split('/').includes('..');
}

/** The last part of a path. */
const fileNameOf = (path: string): string => String(path).split('/').pop() ?? '';

/** How many items each layer holds. */
function countByLayer(elements: TemplateElement[]): Map<number, number> {
  const out = new Map<number, number>();
  for (const el of elements) {
    if (typeof el?.layerNum === 'number') {
      out.set(el.layerNum, (out.get(el.layerNum) ?? 0) + 1);
    }
  }
  return out;
}

/** What a copy of an item keeps (REF-0011): its kind, its layer and its number in the page. The uuid is not kept. */
const copyKey = (el: TemplateElement): string => el?.type + '|' + el?.layerNum + '|' + el?.numInPage;

/**
 * True when every item of `was` is in `now` with the same content (`copyContent` without the counts): the same kind,
 * layer and number in the page, and every plain field a read gives. With `exact`, `now` holds no other item, so the page
 * reads item for item as it did. Nothing rests on the uuid: a read hands it out anew, so it is no identity (TASK-0096,
 * "Ids are made per read"). Two items that read the same count as two.
 */
export function holdsSameItems(was: DeviceElement[], now: DeviceElement[], exact: boolean): boolean {
  // Pages with another number of items are told apart before any item is looked at (TASK-0157).
  if (was.length > now.length || (exact && was.length !== now.length)) {
    return false;
  }
  const left = new Map<string, number>();
  for (const el of now) {
    const k = copyContent(el, false);
    left.set(k, (left.get(k) ?? 0) + 1);
  }
  return was.every(el => {
    const k = copyContent(el, false);
    const n = left.get(k) ?? 0;
    left.set(k, n - 1);
    return n > 0;
  });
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
/** True for a kind of item whose copy may read a little differently: 1 px off, or a text box with its font size fitted again. */
const mayBeOff = (el: DeviceElement): boolean => el.type === 700 || el.type === PICTURE_KIND || el.type === ELEMENT_TYPES.text;

/**
 * True when the values of two text boxes differ only in the font size, by less than 1. The note app fits the size to the
 * box again when it inserts the copy, and 72 came out as 72.5625 (TASK-0151).
 */
function fontSizeAlike(a: unknown, b: unknown): boolean {
  if (!Array.isArray(a) || !Array.isArray(b) || typeof a[0] !== 'number' || typeof b[0] !== 'number') {
    return false;
  }
  return Math.abs(a[0] - b[0]) < 1 && JSON.stringify(a.slice(1)) === JSON.stringify(b.slice(1));
}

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
function alikeFields(copy: CopyField[], original: CopyField[], isLine: boolean, isPicture = false, isText = false): boolean {
  // Stops at the first field that differs.
  return original.every((f, i) => alikeField(copy, f, i, isLine, isPicture, isText));
}

/** The names of the fields that keep a copy from reading like its original (`alikeFields`). */
function unlikeFields(copy: CopyField[], original: CopyField[], isLine: boolean, isPicture = false): string[] {
  return original.flatMap((f, i) => (alikeField(copy, f, i, isLine, isPicture) ? [] : [f.name]));
}

/** True when field `i` of a copy reads like the field `f` of its original. */
function alikeField(copy: CopyField[], f: CopyField, i: number, isLine: boolean, isPicture: boolean, isText = false): boolean {
  const is = copy[i].value;
  return (
    // The same number, word or nothing needs no text made of it.
    f.value === is ||
    JSON.stringify(f.value) === JSON.stringify(is) ||
    (isPicture && PICTURE_FIELDS.has(f.name) && within1(f.value, is)) ||
    (isText && f.name === 'text box' && fontSizeAlike(f.value, is)) ||
    (isLine && NEAR_FIELDS.has(f.name) && within1(f.value, is)) ||
    (isLine && f.name === 'box' && boxFollows(copy))
  );
}

/** At most this many differing items are named in the device log (TASK-0129). */
const DIFFERS_NAMED = 20;

/** What differs, item by item, at most `DIFFERS_NAMED` of them and then how many more of `total`. */
function named(differs: string[], total = differs.length): string {
  const more = total - DIFFERS_NAMED;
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
  // A copy made with a sticker has another number in the page, so copies are matched without it (TASK-0114).
  const numbers = !asCopies;
  const keyOf = (el: DeviceElement): string => (numbers ? copyKey(el) : el.type + '|' + el.layerNum);
  // The content of each original is made into a text once, and found by it (TASK-0157).
  const places = new Map<string, number[]>();
  for (let i = originals.length - 1; i >= 0; i--) {
    const k = copyContent(originals[i], withCounts, numbers);
    const there = places.get(k);
    if (there) {
      there.push(i);
    } else {
      places.set(k, [i]);
    }
  }
  const taken = originals.map(() => false);
  const fields: CopyField[][] = [];
  const unmatched: DeviceElement[] = [];
  for (const el of found) {
    // The first original with the same content that no other item took: the last of `there`.
    const there = places.get(copyContent(el, withCounts, numbers));
    while (there && there.length > 0 && taken[there[there.length - 1]]) {
      there.pop();
    }
    let at = there?.pop() ?? -1;
    // With `asCopies`, `found` are copies of `originals`: a straight line and a picture may read 1 px off.
    if (at < 0 && asCopies && mayBeOff(el)) {
      const [key, mine] = [keyOf(el), copyFields(el, withCounts, false)];
      at = originals.findIndex(
        (o, i) => !taken[i] && keyOf(o) === key && alikeFields(mine, (fields[i] ??= copyFields(o, withCounts, false)), el.type === 700, el.type === PICTURE_KIND, el.type === ELEMENT_TYPES.text),
      );
    }
    if (at < 0) {
      unmatched.push(el);
    } else {
      taken[at] = true;
    }
  }
  const left = originals.filter((_, i) => !taken[i]);
  // Words are made only for the items that are named; the others are counted.
  const differs: string[] = [];
  let total = 0;
  for (const el of unmatched) {
    const of = left.findIndex(o => keyOf(o) === keyOf(el));
    const original = of >= 0 ? left.splice(of, 1)[0] : null;
    if (total++ < DIFFERS_NAMED) {
      differs.push(itemWords(el) + ': ' + (original ? fieldsThatDiffer(el, original, withCounts, undefined, numbers) : 'no original of that kind, layer and number'));
    }
  }
  if (all) {
    for (const o of left) {
      if (total++ < DIFFERS_NAMED) {
        differs.push('no copy of ' + itemWords(o));
      }
    }
  }
  return total > 0 ? named(differs, total) : null;
}

/**
 * For one original: whether an item is its copy, the same answer as `contentDiffers([copy], [original], true, true, true)`
 * being null, without the words. The content of each copy is made once and kept in `made`.
 */
function copyOf(original: DeviceElement, made: Map<DeviceElement, string> = new Map()): (copy: DeviceElement) => boolean {
  const content = copyContent(original, true, false);
  return copy => {
    let mine = made.get(copy);
    if (mine === undefined) {
      made.set(copy, (mine = copyContent(copy, true, false)));
    }
    return (
      mine === content ||
      (mayBeOff(copy) && copy.type === original.type && copy.layerNum === original.layerNum &&
        alikeFields(copyFields(copy, true, false), copyFields(original, true, false), copy.type === 700, copy.type === PICTURE_KIND, copy.type === ELEMENT_TYPES.text))
    );
  };
}

/** The key of a pen stroke's ink: its layer and its number in the page, as `copyKey` of a pen stroke. */
const inkKey = (ink: StrokeInk): string => '0|' + ink.layerNum + '|' + ink.numInPage;

/** "the pen stroke on layer 2, number 4": which pen stroke, without what it draws. */
const strokeWords = (ink: StrokeInk): string => 'the pen stroke on layer ' + ink.layerNum + ', number ' + ink.numInPage;

/**
 * Why the lists of one pen stroke cannot be checked, or null (fifth review): a list that failed, a list the library does
 * not mark optional that is not there, points whose number is not the `pointCount` the item read gave, no point at all
 * when `mustHavePoints`, or a list of one value per point with another length. `words` names the list for the screen.
 */
export function inkTrouble(ink: StrokeInk, pointCount: unknown, mustHavePoints: boolean): {words: string; why: string} | null {
  for (const rule of INK_LISTS) {
    const list = ink.lists[rule.name];
    if (!list || list.state === 'failed') {
      return {words: rule.words, why: strokeWords(ink) + ': its ' + rule.name + ' could not be read'};
    }
    if (list.state === 'not-there' && !rule.optional) {
      return {words: rule.words, why: strokeWords(ink) + ': it has no ' + rule.name};
    }
  }
  const points = ink.lists.points as {state: 'read'; values: unknown[]};
  const n = points.values.length;
  const expected = typeof pointCount === 'number' && Number.isInteger(pointCount) ? Math.max(0, pointCount) : null;
  if (expected === null || n !== expected) {
    return {words: 'points', why: strokeWords(ink) + ': ' + n + ' points read, the item read gave ' + String(pointCount)};
  }
  if (mustHavePoints && n < 1) {
    return {words: 'points', why: strokeWords(ink) + ': no points'};
  }
  // A piece the eraser left has no points and stays on the old page only, so its other lists need not fit its points.
  if (n === 0 && !mustHavePoints) {
    return null;
  }
  for (const rule of INK_LISTS) {
    const list = ink.lists[rule.name];
    if (rule.perPoint && list.state === 'read' && list.values.length !== n) {
      return {words: rule.words, why: strokeWords(ink) + ': ' + list.values.length + ' values of ' + rule.name + ' for ' + n + ' points'};
    }
  }
  return null;
}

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
 * True when `inkDiffers` would say nothing, found at the first difference. Without `eraser`, the eraser marks are not
 * looked at (`withoutEraserMarks`).
 */
function inkEqual(found: StrokeInk, original: StrokeInk, eraser = true): boolean {
  const [mine, theirs] = [found.lists, original.lists];
  return INK_LISTS.every(rule => {
    if (!eraser && rule.name === 'eraseLineTrailNums') {
      return true;
    }
    const a = mine[rule.name];
    const b = theirs[rule.name];
    if (!a || !b || a.state === 'failed' || b.state === 'failed' || a.state !== b.state) {
      return false;
    }
    if (a.state !== 'read' || b.state !== 'read') {
      return true;
    }
    if (a.values.length !== b.values.length) {
      return false;
    }
    if (rule.name === 'points') {
      return a.values.every((p, i) => {
        const [x, y] = p as [number, number];
        const [ox, oy] = b.values[i] as [number, number];
        return x === ox && y === oy;
      });
    }
    return a.values.every((v, i) => v === b.values[i] || JSON.stringify(v) === JSON.stringify(b.values[i]));
  });
}

/** What two equal strokes share for certain: the layer, the number of points and the first point. */
function inkShape(ink: StrokeInk): string {
  const points = ink.lists.points;
  if (points?.state !== 'read') {
    return ink.layerNum + '|no points';
  }
  const first = points.values[0] as [number, number] | undefined;
  return ink.layerNum + '|' + points.values.length + '|' + (first ? first[0] + ',' + first[1] : '');
}

/** The places of the strokes in `list` by their `inkShape`, so a stroke is compared only with those it can equal. */
function inkPlaces(list: StrokeInk[]): Map<string, number[]> {
  const out = new Map<string, number[]>();
  list.forEach((ink, i) => {
    const key = inkShape(ink);
    const there = out.get(key);
    if (there) {
      there.push(i);
    } else {
      out.set(key, [i]);
    }
  });
  return out;
}

/**
 * How the ink read now differs from the ink expected, by layer and number, or null when every pen stroke of `expected`
 * is in `found` with equal ink and `found` holds no other (fourth review). Every stroke that differs is named (`named`).
 */
export function inksDiffer(found: StrokeInk[], expected: StrokeInk[]): string | null {
  const now = new Map(found.map(ink => [inkKey(ink), ink]));
  const differs = expected.flatMap(ink => {
    const there = now.get(inkKey(ink));
    const why = !there ? strokeWords(ink) + ': its points could not be found' : inkEqual(there, ink) ? null : inkDiffers(there, ink);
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
  const places = inkPlaces(found);
  const taken = found.map(() => false);
  let paired = 0;
  const differs = originals.flatMap(ink => {
    const points = ink.lists.points;
    const piece = points?.state === 'read' && points.values.length === 0;
    const outline = ink.lists.contoursSrc;
    if (piece && !(outline?.state === 'read' && outline.values.length > 0)) {
      return [strokeWords(ink) + ': it has no points and no outline to compare'];
    }
    // The eraser marks of a whole stroke are numbered anew by a sticker too: its points and outline are what it draws.
    const at = places.get(inkShape(ink))?.find(i => !taken[i] && found[i].layerNum === ink.layerNum && inkEqual(found[i], ink, false));
    if (at !== undefined) {
      taken[at] = true;
      paired++;
      return [];
    }
    const near = found.find((o, i) => !taken[i] && o.layerNum === ink.layerNum);
    return [(near ? inkDiffers(withoutEraserMarks(near), withoutEraserMarks(ink)) : null) ?? strokeWords(ink) + ': no copy'];
  });
  if (differs.length > 0) {
    return named(differs);
  }
  return found.length > paired ? found.length - paired + ' pen strokes more than expected' : null;
}

const withoutEraserMarks = (one: StrokeInk): StrokeInk => ({...one, lists: {...one.lists, eraseLineTrailNums: {state: 'not-there'}}});

/** How many whole strokes have a copy that draws the same with other eraser marks, for the device log. */
export function eraserNumbersChanged(found: StrokeInk[], originals: StrokeInk[]): number {
  const places = inkPlaces(found);
  return originals.filter(ink => {
    const points = ink.lists.points;
    if (!(points?.state === 'read' && points.values.length > 0)) {
      return false;
    }
    const same = (places.get(inkShape(ink)) ?? []).filter(i => found[i].layerNum === ink.layerNum && inkEqual(found[i], ink, false));
    return same.length > 0 && !same.some(i => inkEqual(found[i], ink));
  }).length;
}

/**
 * Null when, layer by layer, the copies lie on each other in the order of their originals: each copy reads like the
 * original at the same place in the list as read. Otherwise the layers that differ. The list is the order the Supernote
 * paints in and the order of the records in the note file; the numbers in the page can run against it, and the copies
 * are numbered anew as listed (TASK-0151).
 */
export function orderDiffers(found: DeviceElement[], originals: DeviceElement[]): string | null {
  const stacked = (list: DeviceElement[], layer: unknown): DeviceElement[] => list.filter(el => el.layerNum === layer);
  const layers = [...new Set(originals.map(el => el.layerNum))].filter(layer => {
    const [was, is] = [stacked(originals, layer), stacked(found, layer)];
    return was.length !== is.length || was.some((el, i) => !copyOf(el)(is[i]));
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
  const made = new Map<DeviceElement, CopyField[]>();
  const fields = (el: DeviceElement): CopyField[] => {
    let out = made.get(el);
    if (!out) {
      made.set(el, (out = copyFields(el, false, false).filter(f => f.name !== 'layer')));
    }
    return out;
  };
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

/** One page as the run read it: the MD5 of its template ('' when the Supernote gave none) and its items. */
type PageRead = {md5: string; items: DeviceElement[]};

/**
 * What a read right after a removePage found (review findings 1, 2 and 7). 'unread': a read failed, so it is not known
 * which page went. 'unexpected': the note read, but not as either the page removed or the page kept would leave it.
 */
type AfterRemoval = 'unread' | 'unexpected';

/** Why the page at the new page's place cannot be shown to be the one this run added. 'open': the open page changed. */
type NoProof = {why: string; openChanged: boolean};

/** An ending of the run that has not reached the page, or that the page steps give. */
/** How often a page count or a new layer is read before the run gives up on it. */
const PAGE_LOOKS = 3;
/** The share of a border that must show ink in the template picture. */
const MIN_BORDER_INK = 0.5;

/** A straight line as [x1, y1, x2, y2, half width] in px, `room` px wider on each side than drawn; [] for any other item. */
function segmentOf(el: DeviceElement, room: number): number[][] {
  const geo = el.geometry as {points?: {x: number; y: number}[]; penWidth?: number} | null | undefined;
  if (el.type !== 700 || !geo?.points || geo.points.length < 2) {
    return [];
  }
  const [a, b] = [geo.points[0], geo.points[geo.points.length - 1]];
  return [[a.x, a.y, b.x, b.y, Math.ceil((geo.penWidth ?? 0) / PEN_UNITS_PER_PX / 2) + room]];
}

const isWhiteMark = (el: DeviceElement): boolean => {
  const tag = readTag(el.userData);
  return isOwnItem(el) && !!tag && isWhiteMarkPart(tag.part);
};

/** A white mark that shows narrower than this, in px, is a cap or a wedge beside a corner and lies over no border. */
const MARK_OVER_BORDER_PX = 5;

/**
 * A white mark over an old border as it goes into the small note of the picture of a template (TASK-0172): 1 px wider on
 * each side, so it also covers the soft edge of the border when the mark lies 1 px off on the page. Each end is taken in
 * by 1 px along the axis the line runs most on, so the wider line covers all that the mark covers and reaches no further
 * past its ends. Only the small note gets this: nothing reads it as a page again. Any other item is given as it is.
 *
 * The Supernote works out the thickness and the box of a line anew, so a mark read from the page gets those of the wider
 * line (TASK-0181): the thickness is the width, and the box grows by the half width gained and follows the moved ends.
 */
function widerMark(el: DeviceElement): DeviceElement {
  if (!isWhiteMark(el)) {
    return el;
  }
  const geo = el.geometry as {points?: {x: number; y: number}[]; penWidth?: number} | null | undefined;
  if (el.type !== 700 || geo?.points?.length !== 2 || !geo.penWidth) {
    return el;
  }
  const [a, b] = geo.points;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const shows = drawnWidth(geo.penWidth / PEN_UNITS_PER_PX);
  if (shows < MARK_OVER_BORDER_PX || Math.max(Math.abs(dx), Math.abs(dy)) < 3) {
    return el;
  }
  const step = Math.abs(dx) >= Math.abs(dy) ? {x: Math.sign(dx), y: 0} : {x: 0, y: Math.sign(dy)};
  const points = [{...a, x: a.x + step.x, y: a.y + step.y}, {...b, x: b.x - step.x, y: b.y - step.y}];
  const penWidth = askedAtLeast(shows + 2) * PEN_UNITS_PER_PX;
  const changed: Record<string, unknown> = {geometry: {...geo, points, penWidth}};
  // Only a line read from a page has them worked out; a line still planned is sent as it was made.
  if (el.thickness === geo.penWidth) {
    changed.thickness = penWidth;
    const box = el.recognizeResult as Record<string, unknown> | null | undefined;
    if (box && typeof box === 'object') {
      changed.recognizeResult = movedBox(box, {points: geo.points, penWidth: geo.penWidth}, {points, penWidth});
    }
  }
  return copyWith(el, changed);
}

/** A copy of an item of the device with these values. Such an item may have its readers on its prototype. */
const copyWith = <T extends object>(item: T, values: object): T => Object.assign(Object.create(Object.getPrototypeOf(item)), item, values);

type Line = {points: {x: number; y: number}[]; penWidth: number};

/**
 * The box of a line that became another: each side moved as far as that side moves on the box of the points, half the
 * width out. The Supernote's own box of a slanted line is up to 3 px off that, so only the change is worked out.
 */
function movedBox(box: Record<string, unknown>, was: Line, is: Line): Record<string, unknown> {
  const sides = ({points, penWidth}: Line): number[] => {
    const half = penWidth / PEN_UNITS_PER_PX / 2;
    const [xs, ys] = [points.map(p => p.x), points.map(p => p.y)];
    return [Math.min(...xs) - half, Math.min(...ys) - half, Math.max(...xs) + half, Math.max(...ys) + half];
  };
  const [before, after] = [sides(was), sides(is)];
  const moved = ['up_left_point_x', 'up_left_point_y', 'down_right_point_x', 'down_right_point_y'].map((name, i) => {
    const value = box[name];
    return [name, typeof value === 'number' ? value + after[i] - before[i] : value];
  });
  return copyWith(box, Object.fromEntries(moved));
}

/** A line that shows as ink: not white. */
const isDark = (el: DeviceElement): boolean => ((el.geometry as {penColor?: number} | null | undefined)?.penColor ?? 0) < WHITE_PEN;

/** True when the page holds something that shows as ink in a picture with every layer shown. */
function showsInk(items: DeviceElement[]): boolean {
  return items.some(el =>
    el.type === 700 ? isDark(el) && !isGapLine(el.userData) && !isWhiteMark(el) : el.type === 0 ? ((el.stroke as {penColor?: number} | null | undefined)?.penColor ?? 0) < WHITE_PEN : true,
  );
}

class Stop {
  constructor(public outcome: TemplateOutcome, public step: string) {}
}

/**
 * The picture of a saved template (TASK-0122), made with Page "No change": `goes` picks the items of the page, and `add`
 * holds the planned lines as elements of page 0 and layer 0, which are put on top of them. With `preview` the run ends
 * after the picture, in the plugin's own folder, and MyStyle is not touched. Draw passes none.
 */
export type PicturePick = {goes: (el: DeviceElement) => boolean; add: DeviceElement[]; preview?: boolean};

/** Planned lines can only be drawn into the small note, which shows no partly erased stroke and refuses a picture item. */
export const PLANNED_LINES_NEED_DRAW = 'The picture cannot hold planned lines together with what is ticked on this page. Tap Draw first, then save the template';
/** A white picture is built with insertElements, which would take the ink of a partly erased stroke out of it. */
export const ERASED_NEEDS_BACKGROUND = "A partly erased stroke can only go into a picture that has the page's own template. Tick it";

/**
 * Makes the page's template. `choices` are the main page's (Name, Save as template, Page); `panelLayers` the layers
 * ticked under Panel layers, whose border lines and white marks of this plugin go into the picture. `background` says what
 * lies behind them: the page's present background, or white after a Start again (`pictureBackground`, TASK-0063).
 * `borders` are the user's own lines that are panel borders (`userBorderLines`, TASK-0130): they go into the picture, under
 * the white marks and this plugin's lines, and are not copied to the new page.
 *
 * 1. Save the note. A save that fails stops the run, and nothing changes.
 * 2. Read the page: layers, items (with the two counts of each pen stroke), the page count, and the key words with
 *    "Update this page". An item that cannot be left out of the picture or copied stops the run (`unreadable`), and so
 *    does a page on which "Update this page" is not offered (`refused`).
 * 3. The picture. With the page's size known and no partly erased stroke going into it (only a saved template with a
 *    ticked layer can take one), it is made from a small note of
 *    one page (`pictureFromSmallNote`). Otherwise, and when a step of that way fails: copy the note to the plugin's own folder, check the copy holds the page's items, empty in it every layer that keeps
 *    nothing (clearLayerElements) after deleting the other items that do not go in (deleteElements), and check that exactly
 *    the kept items are left. Write the picture of that page to the plugin's own folder (generateNotePng) and delete the
 *    copy, in every path. With `background` 'white' the picture is of a white page added to the copy instead
 *    (`whitePageInCopy`). That page is only in the copy: the user's note is not touched before step 5.
 * 4. With Save as template Yes, copy the picture to MyStyle/Comic Panels under a name no file there has, and check its
 *    MD5. Nothing in MyStyle is ever deleted or written over. With No, MyStyle is not touched.
 * 5. Page "No change": done. Otherwise add a page after the open one with the picture from the plugin's own folder,
 *    check the page count grew by one, reload, and check the new page shows the picture (its MD5).
 * 6. "Add an empty page": show the new page. Done.
 * 7. "Update this page": read the open page again and check it holds what step 2 read; make each layer on the new page
 *    with the same number and name, and put its items there with each item's pageNum set to the new page; reload; read
 *    the new page's layers and items back and compare each layer's count (`countsDiffer`). Only when every check holds,
 *    remove the old page, reload and show the page. Otherwise the new page is removed again and the old page stays.
 *    While `removeOldPage` is false (`REMOVE_OLD_PAGE_AFTER_UPDATE`), the old page is not removed: the new page is
 *    shown and the report names both.
 *
 * A page is removed only with proof, read right before, that it is the page meant (TASK-0096, `noProof`): the new page
 * when a step fails, the old page at the end. Without that proof the run removes no page, names none, and says how to
 * recognise the added page, so the user can delete it by hand (third review). Before anything is added, "Update this
 * page" stops when the page before or after the open one reads the same as it, since no read could tell afterwards which
 * of the two was removed. After a removal the note is reloaded and read again, and the report
 * is worded from that read (`stateAfterReplacing`, `stateAfterTakingAway`), never from the answer or a count alone.
 */
/**
 * `keyWords` is the number of key words the band named before Draw, which "Update this page" loses; null when it could not
 * be read then, and left out when the band named none.
 */
export type TemplateOptions = {
  removeOldPage?: boolean;
  pick?: PicturePick;
  borders?: BorderLine[];
  keyWords?: number | null;
  /**
   * The lines the Draw before this run wrote (`DrawPlanReport.written`). The small note gets these points, since a read of
   * the page cannot tell every pixel from its neighbour (TASK-0182).
   */
  written?: {tag: string; a: {x: number; y: number}; b: {x: number; y: number}}[];
};

/**
 * The geometry of a line the Draw wrote, with the points it was written at, when the line was read where a line written
 * there is read, give or take 1 px; any other geometry as it is. `read` is the geometry corrected from the page's read.
 */
function asWritten<G>(tag: unknown, read: G, size: Size, written: NonNullable<TemplateOptions['written']>): G {
  const line = written.find(l => l.tag === tag);
  const points = (read as {points?: {x: number; y: number}[]} | null | undefined)?.points;
  if (!line || !points || points.length !== 2) {
    return read;
  }
  // Both sides in the terms of a read: `read` holds the pixels that give the page's read again.
  const near = (p: {x: number; y: number}, q: {x: number; y: number}) => {
    const [a, b] = [pageRead(p, size), pageRead(q, size)];
    return Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
  };
  const ends = near(points[0], line.a) && near(points[1], line.b) ? [line.a, line.b] : near(points[0], line.b) && near(points[1], line.a) ? [line.b, line.a] : null;
  return ends ? ({...(read as object), points: points.map((p, i) => ({...p, ...ends[i]}))} as G) : read;
}

/** The kinds the plugin writes itself that are more than strokes: the next Draw can send their layers by the lasso. */
const OBJECT_KINDS: number[] = [ELEMENT_TYPES.heading, ELEMENT_TYPES.link, ELEMENT_TYPES.picture, ELEMENT_TYPES.text];

/**
 * The pages, for each device as long as the plugin runs, on which the plugin's own copy of a heading, link, picture or
 * text box did not come over exactly: the next Draw copies their layers with such items by the lasso (TASK-0151).
 */
const lassoNext = new WeakMap<TemplateDevice, Set<string>>();

export async function runTemplate(
  device: TemplateDevice,
  open: OpenPage,
  choices: TemplateChoices,
  panelLayers: readonly number[],
  background: PictureBackground = 'page',
  {removeOldPage = REMOVE_OLD_PAGE_AFTER_UPDATE, pick, borders = [], keyWords: namedKeyWords, written: drawn = []}: TemplateOptions = {},
): Promise<TemplateReport> {
  const timedOut: {call: string | null} = {call: null};
  const dev = limited(device, timedOut);
  const started = dev.now();
  /** True once a page may have been added to the user's note, for the words when the run stops on an error. */
  let pageAdded = false;
  /**
   * The user's own lines that go into the picture, found in the first read of this run and told in every later read by
   * what they hold (`copyContent` without the number in the page), so one rule chooses the picture and the copies.
   */
  const ownLines = new Set<string>();
  const isUserLine = (el: TemplateElement): boolean => el.type === 700 && ownLines.has(copyContent(el as DeviceElement, false, false));
  /** True for an item of the open page that goes into the picture. */
  const goes: (el: TemplateElement) => boolean = pick
    ? (pick.goes as (el: TemplateElement) => boolean)
    : el => goesInPicture(el, panelLayers) || isUserLine(el);
  const planned = pick?.add ?? [];
  const note = open.filePath;
  const pageChoice = choices.page;
  // With Page "No change", Save as template is fixed on Yes (settleTemplateChoices): otherwise nothing would be made.
  const save = pageChoice === 'none' ? true : choices.save;
  const report: TemplateReport = {outcome: 'done', name: choices.name, saved: false, page: pageChoice, pageNumber: null, failedStep: null};
  const step = async <T,>(label: string, run: () => Promise<T>, answer?: (value: T) => string): Promise<T> => {
    const t = dev.now();
    let said = 'threw';
    try {
      const value = await run();
      said = answer ? answer(value) : value === false || value === null ? 'failed' : 'ok';
      return value;
    } finally {
      dev.log('template: ' + label + ': ' + said + ', ' + (dev.now() - t) + ' ms');
    }
  };
  const reload = async (why: string): Promise<void> => {
    await step('reloadFile, ' + why, () => dev.reload());
    await dev.wait(TEMPLATE_RELOAD_WAIT_MS);
  };
  /** Files of this run in the plugin's own folder that go at the end. */
  const scratch: string[] = [];
  /** The strokes of each layer the plugin wrote a sticker for, as they are in the saved note (TASK-0151). */
  const proofs = new Map<number, {originals: Uint8Array[]; marks: NoteMark[]}>();
  /** Why a layer goes the way of the lasso, for the log. */
  const lassoWhy = new Map<number, string>();
  /** The layers the plugin wrote a sticker for that holds a heading, link, picture or text box. */
  const objectLayers = new Set<number>();
  /** Told when the plugin's copy of one of those did not come over exactly: the next Draw goes another way. */
  const otherWayNext = (): void => {
    report.tryAnotherWay = true;
    const pages = lassoNext.get(device) ?? new Set<string>();
    lassoNext.set(device, pages.add(open.page + ' ' + note));
  };
  /**
   * The same when the items read say that one of those the plugin copied itself differs, which the note file may not
   * show: its record and block have no such words of a link as `fullText`.
   */
  const otherWayIfObjectDiffers = (found: DeviceElement[], originals: DeviceElement[]): void => {
    const mine = (el: DeviceElement): boolean => OBJECT_KINDS.includes(el.type as number) && objectLayers.has(el.layerNum as number);
    if (contentDiffers(found.filter(mine), originals.filter(mine), false, false, true) !== null) {
      otherWayNext();
    }
  };
  /** True once the plugin was able to tell the size of the note file. */
  let readsFiles = false;
  const dropScratch = async (): Promise<void> => {
    for (const path of scratch.splice(0)) {
      if ((await dev.exists(path)) === false) {
        continue;
      }
      const gone = await step('delete ' + fileNameOf(path), () => dev.deleteFile(path));
      if (!gone) {
        dev.log('template: ' + path + ' could not be deleted');
      }
    }
  };
  /**
   * The open page, the page after it and the page before it as read at the start (TASK-0096, review A); null where the
   * run adds no page, or where there is no such page.
   */
  let openAtStart: PageRead | null = null;
  let nextAtStart: PageRead | null = null;
  let prevAtStart: PageRead | null = null;
  /** The page count read at the start, where the run adds a page. */
  let pagesAtStart = 0;
  /** The plugin's own folder and the template picture, once known. */
  let pluginFolder = '';
  let templatePicture = '';
  /** What removeNotePage answered, for the log. */
  let removedAnswer: boolean | null = null;
  /** True when the picture of the old page was made, with every layer shown. */
  let oldLookMade = false;
  /** True when the picture of the new page was made, with every layer shown. */
  let newLookMade = false;
  /** A removePage was asked for: a throw from here on ends as a removal whose result is not known (review B). */
  let removalAsked = false;
  /** The MD5 of the picture the new page is given, in lower case. */
  let pictureMd5: string | null = null;
  const cargo = carrier(dev, step, note);
  /** The key words of the open page at the start, for "Update this page". */
  let keyWordsAtStart = 0;
  /** What each pen stroke of the open page drew at the start, read in full (fourth review); only for "Update this page". */
  let inkAtStart: StrokeInk[] = [];
  const itemsSaid = (v: DeviceElement[] | null): string => (v ? v.length + ' items' : 'failed');
  const countSaid = (v: number | null): string => (v === null ? 'failed' : String(v));
  /** How many reads failed so far: a read after a removal that fails says "not known", never "not removed". */
  let readFailures = 0;
  const failed = <T,>(v: T | null): T | null => {
    if (v === null) {
      readFailures += 1;
    }
    return v;
  };
  /** The MD5 of a page's template in lower case, '' when the page has none, or null when the read failed (finding 6). */
  const readMd5 = async (path: string, page: number, label: string): Promise<string | null> => {
    const v = failed(await step(label, () => dev.pageTemplateMd5(path, page), w => (w === null ? 'failed' : w === '' ? 'no template' : w)));
    return v === null ? null : v.toLowerCase();
  };
  const readItems = async (path: string, page: number, label: string, counts = false): Promise<DeviceElement[] | null> =>
    failed(await step(label, () => dev.elements(path, page, counts), itemsSaid));
  const readCount = async (path: string, label: string): Promise<number | null> => failed(await step(label, () => dev.pageCount(path), countSaid));
  let ending: TemplateReport;
  try {
    ending = await makeTemplate();
  } catch (e) {
    const threw = 'threw: ' + (e instanceof Error ? e.message : String(e));
    if (!(e instanceof Stop) && removalAsked) {
      // The old page was asked to go and a read after it threw: it is not known which page went (review B).
      dev.log('template: after removeNotePage: ' + threw);
      report.afterRemoval = 'unread';
      report.pageNumber = null;
    }
    if (!(e instanceof Stop) && !removalAsked && pageAdded) {
      report.newPageLeft = true;
    }
    const stop = e instanceof Stop ? e : new Stop(removalAsked ? 'removal-unknown' : 'failed', threw);
    ending = {...report, outcome: stop.outcome, failedStep: stop.step};
  }
  try {
    // A sticker that gave no answer may still be read by the Supernote: nothing more is sent, and its file stays.
    if (timedOut.call !== 'insertSticker') {
      await dropScratch();
    }
  } catch {
    // a leftover copy is deleted by the next run
  }
  const done = {...ending, totalMs: dev.now() - started, ...(cargo.layersLeftChanged() || timedOut.call === 'setLayers' ? {layersNotPutBack: true} : {})};
  if (pageChoice === 'update' && (done.newPageLeft || done.afterRemoval || done.outcome === 'old-not-removed' || done.outcome === 'removal-unknown')) {
    dev.log('template: not replaced: look at pages ' + (open.page + 1) + ' and ' + (open.page + 2) + ', and keep the one with all of the drawing');
  }
  dev.log('template: ended ' + done.outcome + (done.failedStep ? ' at ' + done.failedStep : '') + ', ' + done.totalMs + ' ms');
  return done;

  async function makeTemplate(): Promise<TemplateReport> {
    // 1. Permission and the save.
    dev.progress('Saving the note');
    if (!(await step('permission', () => dev.permit()))) {
      throw new Stop('no-access', 'permission');
    }
    if (!(await step('save note', () => dev.saveNote()))) {
      throw new Stop('not-saved', 'saveCurrentNote');
    }

    // 2. What the page holds.
    dev.progress('Reading the page');
    const pluginDir = (await step('plugin folder', () => dev.pluginDir()))?.replace(/\/+$/, '') ?? '';
    pluginFolder = pluginDir;
    const layers = await step('read layers', () => dev.layers(note, open.page), v => (v ? v.length + ' layers' : 'failed'));
    const items = await step('read items', () => dev.elements(note, open.page, true), v => (v ? v.length + ' items' : 'failed'));
    if (pluginDir === '' || !layers || !items) {
      throw new Stop('not-read', pluginDir === '' ? 'getPluginDirPath' : !layers ? 'getLayers' : 'getElements');
    }
    if (!pick && pageChoice !== 'none' && templateHidden(layers)) {
      const templateName = await step('name of the template', () => dev.pageTemplateName(note, open.page), v => v ?? 'failed');
      if (hiddenTemplateRefused(true, templateName, background)) {
        report.refusal = HIDDEN_TEMPLATE_REFUSAL;
        throw new Stop('refused', 'the Background Layer is hidden');
      }
    }
    if (!pick) {
      const mine = chosenBorders(items, panelLayers, borders);
      if (mine.unsure > 0) {
        throw new Stop('page-changed', 'a border line of your own could not be found again');
      }
      mine.lines.forEach(el => ownLines.add(copyContent(el, false, false)));
      if (mine.lines.length > 0) {
        dev.log('template: ' + mine.lines.length + ' border lines of the user go into the picture');
      }
    }
    const copyPlan = pictureCopyPlan(items, layers, panelLayers, goes);
    dev.log('template: picture keeps ' + copyPlan.kept + ', clears layers ' + JSON.stringify(copyPlan.clearLayerIds) + ', deletes ' + copyPlan.deleteNums.length + ', unreadable ' + copyPlan.unreadable);
    if (copyPlan.unreadable > 0) {
      throw new Stop('unreadable', 'items with no number or no layer');
    }
    // A hidden layer whose panel lines go into the picture might leave them out of it (review finding 5).
    const hidden = layers.find(l => l.isVisible === false && items.some(el => el.layerNum === l.layerId && goes(el)));
    if (hidden) {
      report.hiddenLayer = hidden.name;
      throw new Stop('layer-hidden', 'layer ' + hidden.layerId + ' is hidden');
    }
    const back = comeBack(items, layers, panelLayers, goes);
    if (pageChoice === 'update') {
      const keyWords = await step('read key words', () => dev.keyWords(note, open.page), v => (v === null ? 'failed' : v + ' key words'));
      if (keyWords === null) {
        throw new Stop('not-read', 'getKeyWords');
      }
      // The old page goes with its key words, so only with the number the band named (TASK-0114).
      if (removeOldPage && keyWords !== (namedKeyWords === undefined ? 0 : namedKeyWords)) {
        throw new Stop('page-changed', 'key words: ' + keyWords + ' on the page, ' + namedKeyWords + ' named before Draw');
      }
      keyWordsAtStart = keyWords;
      const refusal = updateRefusal(updateBlockers(items, panelLayers));
      if (refusal !== null) {
        report.refusal = refusal;
        throw new Stop('refused', 'Update this page is not offered');
      }
      if (back.layers.some(l => l.nums.length !== l.count)) {
        throw new Stop('unreadable', 'items to copy with no number');
      }
      // Each item is told from the others by its kind, layer and number in the page, never by its uuid (TASK-0096, "Ids
      // are made per read"). Two items alike in all three could not be told apart.
      if (new Set(items.map(copyKey)).size !== items.length) {
        throw new Stop('unreadable', 'two items with the same kind, layer and number');
      }
      await logIdsOfTwoReads(items);
      // What each pen stroke draws, its points, pressures and outline, read in full (fourth review). The old page is
      // removed only when every copy draws exactly the same, so a page whose points cannot be read is not replaced.
      const ink = await readInk(open.page, 'the open page at the start');
      const strokeKeys = new Set(items.filter(el => el.type === 0).map(copyKey));
      if (!ink || ink.length !== strokeKeys.size || !ink.every(i => strokeKeys.has(inkKey(i)))) {
        throw new Stop('unreadable', 'the points of the pen strokes on this page could not be read');
      }
      // Every list must be read, the points must be as many as the item read gave, and a stroke to copy needs at least
      // one point (fifth review). A piece the eraser left has none, and its outline is compared instead.
      const trouble = inksTrouble(ink, items, el => !goesInPicture(el, panelLayers) && !isPartlyErased(el));
      if (trouble) {
        throw new Stop('unreadable', 'the ' + trouble.words + ' of the pen strokes on this page could not be read');
      }
      // A list the library marks optional that a stroke does not have is said once per run (fifth review).
      for (const rule of INK_LISTS.filter(r => r.optional)) {
        const without = ink.filter(i => i.lists[rule.name].state === 'not-there').length;
        if (without > 0) {
          dev.log('template: ' + without + ' strokes have no ' + rule.name);
        }
      }
      inkAtStart = ink;
    }
    // What tells the open page and the page after it from the page this run adds (TASK-0096): read before the note is
    // touched, and read again before any page is removed.
    if (pageChoice !== 'none') {
      const pages = await step('page count at the start', () => dev.pageCount(note), countSaid);
      if (pages === null) {
        throw new Stop('not-read', 'getNoteTotalPageNum');
      }
      pagesAtStart = pages;
      // A template read that fails is no proof of anything, so it stops the run here (review finding 6).
      const openMd5 = await readMd5(note, open.page, 'open page template');
      if (openMd5 === null) {
        throw new Stop('not-read', 'getNotePageTemplate');
      }
      openAtStart = {md5: openMd5, items};
      if (open.page + 1 < pages) {
        const after = await step('read the page after the open one', () => dev.elements(note, open.page + 1, false), itemsSaid);
        if (!after) {
          throw new Stop('unreadable', 'the page after the open one');
        }
        const nextMd5 = await readMd5(note, open.page + 1, 'template of the page after the open one');
        if (nextMd5 === null) {
          throw new Stop('not-read', 'getNotePageTemplate');
        }
        nextAtStart = {md5: nextMd5, items: after};
      }
      // The page before the open one, so a removal of it in place of the old page shows (review A). Its items are
      // compared by content (`holdsSameItems`), and its template by its MD5.
      if (open.page > 0) {
        const prior = await step('read the page before the open one', () => dev.elements(note, open.page - 1, false), itemsSaid);
        if (!prior) {
          throw new Stop('unreadable', 'the page before the open one');
        }
        const prevMd5 = await readMd5(note, open.page - 1, 'template of the page before the open one');
        if (prevMd5 === null) {
          throw new Stop('not-read', 'getNotePageTemplate');
        }
        prevAtStart = {md5: prevMd5, items: prior};
      }
      // A page beside the open one that reads the same as it in every field compared, template too, is a twin: a page the
      // user duplicated, or two empty pages. After a removal no read could tell which of the two the Supernote took, so
      // "Update this page" stops before anything is made (TASK-0096, third review).
      if (pageChoice === 'update') {
        const twin = (p: PageRead | null): boolean => !!p && p.md5 === openMd5 && holdsSameItems(p.items, items, true);
        const side = twin(prevAtStart) ? 'before' : twin(nextAtStart) ? 'after' : null;
        if (side) {
          report.refusal = updateTwinRefusal(side);
          throw new Stop('refused', 'the page ' + side + ' the open one reads the same as it');
        }
      }
    }

    // 3. The picture, from a small note in the plugin's own folder, or else from a copy of the note.
    dev.progress('Making the template picture');
    const picture = templatePicturePath(choices.name, false, pluginDir);
    templatePicture = picture;
    if (picture === note || !isInFolder(picture, pluginDir)) {
      throw new Stop('no-picture', 'a file of the run would be the note itself');
    }
    const forPicture = items.filter(goes);
    const erased = forPicture.filter(isPartlyErased).length;
    if (pick && erased > 0 && background === 'white') {
      report.refusal = ERASED_NEEDS_BACKGROUND;
      throw new Stop('refused', 'a partly erased stroke and no page template');
    }
    // Only a saved template with a ticked layer can take a partly erased stroke into its picture (`goesInPicture` never
    // does). A written copy of such a stroke is not drawn, so only the copy of the note file shows it.
    const why = !open.size ? 'the page size is not known' : erased > 0 ? erased + ' partly erased strokes go into the picture' : await pictureFromSmallNote(pluginDir, picture, forPicture, layers, open.size);
    if (why === null) {
      dev.log('template: picture made from a small note');
    } else {
      dev.log('template: picture made from a copy of the note: ' + why);
      if (planned.length > 0) {
        report.refusal = PLANNED_LINES_NEED_DRAW;
        throw new Stop('refused', 'planned lines cannot go into a copy of the note');
      }
      await pictureFromNoteCopy(pluginDir, picture, items, layers, copyPlan);
    }

    if (pick?.preview) {
      return {...report, outcome: 'done', picture};
    }

    // 4. Save as template: the picture is copied to MyStyle/Comic Panels under a free name.
    if (save) {
      dev.progress('Saving the template');
      await keepInMyStyle(picture);
    }

    // 5. The new page.
    if (pageChoice === 'none') {
      return {...report, outcome: 'done'};
    }
    dev.progress('Adding the page');
    const before = await step('page count', () => dev.pageCount(note), v => (v === null ? 'failed' : String(v)));
    if (before === null) {
      throw new Stop('page-not-added', 'getNoteTotalPageNum');
    }
    if (before !== pagesAtStart) {
      // Another page came or went since the page was read: the page after the open one is not the one read.
      throw new Stop('page-not-added', 'the page count changed since the page was read');
    }
    const newPage = open.page + 1;
    report.pageNumber = newPage + 1;
    pictureMd5 = (await dev.fileMd5(picture))?.toLowerCase() ?? null;
    // A page of the start that shows this picture and holds only items like the ones to copy would read as the new page
    // does, now that the uuid tells nothing (TASK-0096, "Ids are made per read"). The run stops before it adds a page.
    /** "Update this page": the sticker of each layer that has something to copy, made before any page is added. */
    let stickers: Sticker[] = [];
    if (pageChoice === 'update') {
      const carried = new Set(back.layers.filter(l => l.count > 0).map(l => l.layerId));
      // Everything on a layer goes into its sticker, so this is what the new page holds until the extras are deleted.
      const alike = pictureMd5 ? likeTheNewPage(items.filter(el => carried.has(el.layerNum as number))) : null;
      if (alike) {
        report.refusal = UPDATE_PAGE_ALIKE;
        dev.log('template: ' + alike + ' shows the picture and holds only items like those to copy, so the new page could not be told from it');
        throw new Stop('refused', alike + ' could not be told from the new page');
      }
      report.pageNumber = null;
      // A line that goes into the picture is not on the new page, so a heading or link naming it would not come over.
      const stays = (el: DeviceElement): boolean => back.layers.some(l => l.layerId === el.layerNum && l.nums.includes(el.numInPage as number));
      const gone = new Set<unknown>(items.filter(el => !stays(el)).map(el => el.numInPage));
      const onGone = (el: DeviceElement): boolean =>
        ((el.title ?? el.link) as {controlTrailNums?: unknown[]} | null | undefined)?.controlTrailNums?.some(n => gone.has(n)) ?? false;
      if (items.some(el => stays(el) && onGone(el))) {
        dev.log('template: a heading or link lies on a line that goes into the picture, so it cannot be copied as it is');
        report.onPictureLine = true;
        throw new Stop('not-copied', 'a heading or link lies on a line that goes into the picture');
      }
      stickers = await makeStickers(pluginDir, layers, [...carried], items, back.layers);
      report.pageNumber = newPage + 1;
    }
    /** False only when the Supernote answered that it added no page. */
    let answered = true;
    try {
      answered = await step('insertNotePage ' + newPage, () => dev.insertPage(note, newPage, picture));
    } catch (e) {
      // The page may still come: the count below is read, and nothing more is written when the call ran out of time.
      dev.log('template: insertNotePage: threw: ' + (e instanceof Error ? e.message : String(e)));
    }
    let grown: number | null = null;
    for (let look = 1; look <= PAGE_LOOKS && grown !== before + 1; look++) {
      if (look > 1) {
        await reload('to count the pages again');
      }
      grown = await step('page count after insertNotePage', () => dev.pageCount(note), v => (v === null ? 'failed' : String(v)));
    }
    if (grown !== before + 1 || timedOut.call !== null) {
      // No page, or a count that does not fit: nothing is removed, since the new page cannot be told apart. "Nothing
      // changed" is said only when the count at the start was read again.
      report.pageNumber = null;
      report.pageMayBeAdded = answered !== false || grown !== before || timedOut.call !== null;
      throw new Stop('page-not-added', 'insertNotePage');
    }
    pageAdded = true;
    await reload('after insertNotePage');
    const shown = await readMd5(note, newPage, 'new page template');
    dev.log('template: picture MD5 ' + pictureMd5 + ', new page ' + shown);
    if (!pictureMd5 || shown === null || shown !== pictureMd5) {
      await takeNewPageAway(newPage, before, []);
      throw new Stop('wrong-background', !pictureMd5 ? 'the MD5 of the picture could not be read' : shown === null ? 'getNotePageTemplate' : 'the new page does not show the picture');
    }

    // 6. Add an empty page.
    if (pageChoice === 'add') {
      // The message names the page only when a read right now shows it empty at the place asked for, the pages around it
      // as at the start (TASK-0096, third review).
      const unnamed = await noProof(newPage, before, [], true);
      await step('jumpToPage ' + newPage, () => dev.jumpToPage(newPage));
      return {...report, outcome: 'done', pageNumber: unnamed ? null : newPage + 1};
    }

    // 7. Update this page.
    dev.progress('Copying the drawing');
    const fresh = await step('read page again', () => dev.elements(note, open.page, false), v => (v ? v.length + ' items' : 'failed'));
    // The same page read with the two counts of each pen stroke: the items sent are those of `fresh`, as the Supernote
    // gave them, and `counted` is what they are compared by (review finding 4). Both must hold the items of the start by
    // kind, layer and number, one for one; then by every field.
    const counted = await step('read page again, with the counts', () => dev.elements(note, open.page, true), itemsSaid);
    const sameKeys = (now: DeviceElement[]): boolean => onlyCopiesOf(now, items, true);
    if (!fresh || !counted || !sameKeys(fresh) || !sameKeys(counted)) {
      const how = !fresh || !counted ? 'it could not be read again' : itemsCompared(items, sameKeys(fresh) ? counted : fresh);
      dev.log('template: the open page does not hold what was read: ' + how);
      await takeNewPageAway(newPage, before, []);
      throw new Stop('page-changed', 'the open page does not hold what was read: ' + how);
    }
    const changedNow =
      contentDiffers(fresh, items, false) ??
      contentDiffers(counted, items, true) ??
      (updateRefusal(updateBlockers(counted, panelLayers)) !== null ? 'an item that stops Update this page' : null);
    if (changedNow) {
      dev.log('template: the open page changed since it was read: ' + changedNow);
      await takeNewPageAway(newPage, before, []);
      throw new Stop('page-changed', 'the open page changed: ' + changedNow);
    }
    const freshBack = comeBack(counted, layers, panelLayers, goes);
    if (freshBack.layers.some(l => l.nums.length !== l.count)) {
      await takeNewPageAway(newPage, before, []);
      throw new Stop('page-changed', 'items to copy with no number');
    }
    // Nothing is written on the page at the new page's place before it is shown to be the page this run added.
    const unproven = await noProof(newPage, before, [], true);
    if (unproven) {
      await takeNewPageAway(newPage, before, []);
      throw new Stop(unproven.openChanged ? 'page-changed' : 'page-unsure', unproven.why);
    }
    /** The items the new page ends with: what comes back, without what went into the picture. */
    const kept = counted.filter(el => freshBack.layers.some(l => l.layerId === el.layerNum && typeof el.numInPage === 'number' && l.nums.includes(el.numInPage)));
    /**
     * The new page may hold only copies of these: every item of a layer whose sticker the Supernote made, and what comes
     * back of a layer whose sticker the plugin wrote, which leaves the rest out.
     */
    const carried = counted.filter(el => stickers.some(s => s.layerId === el.layerNum && (s.box !== null || kept.includes(el))));
    const away = async (stopped: TemplateOutcome, reason: string): Promise<never> => {
      await takeNewPageAway(newPage, before, carried);
      throw new Stop(stopped, reason);
    };
    // The layers of the new page (TASK-0137): Main Layer, each layer that gets items, and each layer that was empty
    // before Draw, except an empty panel layer. A layer whose items all went into the background is not made.
    const wanted = layers.filter(
      l =>
        COPY_LAYER_IDS.includes(l.layerId) &&
        (l.layerId === MAIN_LAYER_ID ||
          kept.some(el => el.layerNum === l.layerId) ||
          (!counted.some(el => el.layerNum === l.layerId) && !isPanelLayer(l, panelLayers))),
    );
    // Lowest layer first, so each layer made lands on top of the one before, as on the open page (getLayers lists top first).
    for (const layer of [...wanted].reverse()) {
      if (layer.layerId === MAIN_LAYER_ID) {
        continue;
      }
      // Made visible, so its sticker can go on it; hidden again below.
      const made2 = await step('insertLayer ' + layer.layerId, () => dev.insertLayer(note, newPage, {layerId: layer.layerId, name: layer.name, isCurrentLayer: false, isVisible: true}));
      if (!made2) {
        await away('not-copied', 'insertLayer ' + layer.layerId);
      }
      // An insertLayer sent right after another can be written over, so each is waited for and read before the next.
      let there = false;
      for (let look = 1; look <= PAGE_LOOKS && !there; look++) {
        await dev.wait(CARRY_LOAD_MS);
        there = !!(await step('read the new page layers', () => dev.layers(note, newPage), v => (v ? v.length + ' layers' : 'failed')))?.some(l => l.layerId === layer.layerId);
      }
      if (!there) {
        await away('not-copied', 'layer ' + layer.layerId + ' is not on the new page');
      }
    }
    // Each new layer lands on top, so a layer under Main Layer would end up above it: the order of the open page is asked for.
    const order = wanted.map(l => l.layerId);
    const orderOf = (list: Layer[]): string => JSON.stringify(list.map(l => l.layerId).filter(id => id >= 0));
    const made3 = await step('read the new page layers', () => dev.layers(note, newPage), v => (v ? v.length + ' layers' : 'failed'));
    if (!made3) {
      await away('not-copied', 'the new page could not be read back');
    } else if (orderOf(made3) !== JSON.stringify(order) && !(await step('sortLayers ' + JSON.stringify(order), () => dev.sortLayers(note, newPage, order)))) {
      await away('not-copied', 'the layers of the new page could not be put in order');
    } else if (orderOf(made3) !== JSON.stringify(order)) {
      const sorted = await step('read the new page layers after the sort', () => dev.layers(note, newPage), v => (v ? v.length + ' layers' : 'failed'));
      dev.log('template: layers of the new page before the sort ' + orderOf(made3) + ', after ' + (sorted ? orderOf(sorted) : 'not read') + ', wanted ' + JSON.stringify(order));
    } else {
      dev.log('template: layers of the new page ' + orderOf(made3) + ', in order already');
    }

    let whyNot: string | null;
    try {
      whyNot = (await cargo.placeStickers(newPage, stickers)) ?? (await deleteExtras(newPage, carried, kept));
      // The new page's picture for the comparison is taken now, while the stickers have left every layer of it shown.
      if (whyNot === null && removeOldPage) {
        newLookMade = (await dev.saveNote()) && (await makeLook(newPage, NEW_LOOK_FILE));
      }
      // The layers as on the open page: which are hidden, and which is open.
      const openWas = wanted.find(l => l.isCurrentLayer)?.layerId ?? MAIN_LAYER_ID;
      const visibleWas = (l: Layer): boolean => (wanted.find(o => o.layerId === l.layerId) ?? l).isVisible !== false;
      if (whyNot === null && !((await dev.saveNote()) && (await cargo.setLayers(newPage, openWas, visibleWas)))) {
        whyNot = 'the new page could not be saved with its layers as on the open page';
      }
    } catch (e) {
      whyNot = 'threw: ' + (e instanceof Error ? e.message : String(e));
    }
    // A sticker that was sent and gave no answer may still land: the page shown is not turned and nothing more is sent.
    if (timedOut.call === 'insertSticker') {
      // No number: nothing was read since the sticker was sent, so no page is shown to be at a place (TASK-0151).
      report.pageNumber = null;
      report.mayHoldPart = true;
      throw new Stop('old-not-removed', 'insertSticker gave no answer');
    }
    if (whyNot !== null) {
      // The selection of a layer with a heading or link that does not lie where expected would do so at every Draw.
      const misplaced = /^the selection of layer (\d+) after the insert/.exec(whyNot);
      if (misplaced && objectLayers.has(Number(misplaced[1]))) {
        otherWayNext();
      }
      dev.log('template: the drawing did not come over: ' + whyNot);
      await away('not-copied', whyNot);
    }
    await reload('after the stickers');

    dev.progress('Checking the new page');
    const newLayers = await step('read new page layers', () => dev.layers(note, newPage), v => (v ? v.length + ' layers' : 'failed'));
    const newItems = await step('read new page items', () => dev.elements(note, newPage, true), v => (v ? v.length + ' items' : 'failed'));
    if (!newLayers || !newItems) {
      return await away('not-copied', 'the new page could not be read back');
    }
    const layerWords = (list: Layer[]): string =>
      JSON.stringify(
        list
          .filter(l => COPY_LAYER_IDS.includes(l.layerId))
          .map(l => [l.layerId, l.layerId === MAIN_LAYER_ID ? '' : l.name, l.isVisible !== false])
          .sort((a, b) => (a[0] as number) - (b[0] as number)),
      );
    if (layerWords(newLayers) !== layerWords(wanted) || orderOf(newLayers) !== JSON.stringify(order)) {
      dev.log('template: the layers of the new page are ' + layerWords(newLayers) + ' in the order ' + orderOf(newLayers) + ', expected ' + layerWords(wanted) + ' in ' + JSON.stringify(order));
      await away('not-copied', 'the layers of the new page are not as expected');
    }
    const expected = freshBack.layers.filter(l => wanted.some(w => w.layerId === l.layerId));
    const differ = countsDiffer(expected, countByLayer(newItems));
    dev.log('template: read back ' + JSON.stringify([...countByLayer(newItems)]) + ', expected ' + JSON.stringify(expected.map(l => [l.layerId, l.count])));
    if (differ.length > 0) {
      report.differ = differ;
      await away('counts-differ', 'read back');
    }
    // Each copy is compared with its original by every plain field a read gives, with the two counts of a pen stroke, so
    // a stroke that was whole and reads as partly erased differs (review finding 4).
    const unlike =
      contentDiffers(newItems, kept, true, true, true) ??
      (updateRefusal(updateBlockers(newItems, panelLayers)) !== null ? 'a copy holds an item that stops Update this page' : null) ??
      orderDiffers(newItems, kept) ??
      pictureLost(newItems, kept);
    if (unlike) {
      dev.log('template: a copy on the new page differs from its original: ' + unlike);
      // The items read, and then the note file, say whether a heading or link the plugin copied itself is among what differs.
      otherWayIfObjectDiffers(newItems, kept);
      await fileCopiesDiffer(newPage, newItems);
      await away('not-copied', 'a copy on the new page differs from its original: ' + unlike);
    }
    // Saved first, so ink drawn on either page since the start shows in the reads and keeps the old page.
    if (!(await step('save note before the last checks', () => dev.saveNote()))) {
      await away('not-copied', 'the note could not be saved before the last checks');
    }
    // The last checks, each read now: the note has one page more, the open page reads item for item as at the start, the
    // page after it has moved on by one, and the new page holds the picture and the copies only.
    const lastCheck = await noProof(newPage, before, kept, true);
    if (lastCheck) {
      await away(lastCheck.openChanged ? 'page-changed' : 'page-unsure', lastCheck.why);
    }
    // Every stroke of a layer the plugin copied itself, read from the saved note and compared with its original byte for
    // byte (TASK-0151). The checks below stay as they are.
    const bytesUnlike = await fileCopiesDiffer(newPage, newItems);
    if (bytesUnlike !== null) {
      dev.log('template: a copy on the new page differs from its original: ' + bytesUnlike);
      await away('not-copied', 'a copy on the new page differs from its original: ' + bytesUnlike);
    }
    // What each pen stroke draws, read now and compared exactly (fourth review): the open page's still as at the start, and
    // each copy's as one original's, point for point, pressure for pressure, and its outline. The old page is the only
    // good original, so a copy whose points moved even by a pixel keeps it.
    const oldInk = await readInk(open.page, 'the open page before it is removed');
    const newInk = oldInk ? await readInk(newPage, 'the new page') : null;
    if (!oldInk || !newInk) {
      return await away('not-copied', 'the points of the pen strokes could not be read');
    }
    // Each list read on both pages, as many points as each item read gave, and at least one on every whole stroke copied.
    const listTrouble =
      inksTrouble(oldInk, items, el => !goesInPicture(el, panelLayers) && !isPartlyErased(el)) ?? inksTrouble(newInk, newItems, el => !isPartlyErased(el));
    if (listTrouble) {
      await away('not-copied', 'the ' + listTrouble.words + ' of the pen strokes could not be read');
    }
    const oldMoved = inksDiffer(oldInk, inkAtStart);
    if (oldMoved) {
      dev.log('template: the open page changed since it was read: ' + oldMoved);
      await away('page-changed', 'the open page changed: ' + oldMoved);
    }
    const keptKeys = new Set(kept.filter(el => el.type === 0).map(copyKey));
    const renumbered = eraserNumbersChanged(newInk, inkAtStart.filter(ink => keptKeys.has(inkKey(ink))));
    if (renumbered > 0) {
      dev.log('template: the eraser marks of ' + renumbered + ' whole strokes are numbered anew; points and outlines are compared');
    }
    const inkUnlike = inkCopiesDiffer(newInk, inkAtStart.filter(ink => keptKeys.has(inkKey(ink))));
    if (inkUnlike) {
      dev.log('template: a copy on the new page differs from its original: ' + inkUnlike);
      await away('not-copied', 'a copy on the new page differs from its original: ' + inkUnlike);
    }

    if (!removeOldPage) {
      await step('jumpToPage ' + newPage, () => dev.jumpToPage(newPage));
      return {...report, outcome: 'done', pageNumber: newPage + 1, oldPageNumber: open.page + 1, emptyLayers: []};
    }

    // A first sticker may land after the second: it is waited for, so the last check sees it and keeps both pages.
    const resent = cargo.resentAt();
    if (resent !== null && dev.now() - resent < LATE_STICKER_MS) {
      await dev.wait(LATE_STICKER_MS - (dev.now() - resent));
    }

    // What the two pages look like, compared pixel by pixel: it catches what no field tells, such as a blank background.
    const unseen = await lookDiffers(items);
    if (unseen !== null) {
      dev.log('template: the two pages are not shown to look the same: ' + unseen);
      await jumpBack();
      report.pageNumber = await nameOfNewPage(newPage, kept);
      throw new Stop('old-not-removed', 'the look of the two pages');
    }

    // A key word added since would go with the old page without having been named.
    const keyWordsNow = await step('read key words again', () => dev.keyWords(note, open.page), v => (v === null ? 'failed' : v + ' key words'));
    if (keyWordsNow !== keyWordsAtStart) {
      await away('page-changed', 'key words changed while the page was copied');
    }

    // Last of all, right before the removal: saved, and the whole proof read again.
    if (!(await step('save note right before the removal', () => dev.saveNote()))) {
      await away('not-copied', 'the note could not be saved before the removal');
    }
    const atLast = await noProof(newPage, before, kept, true);
    if (atLast) {
      await away(atLast.openChanged ? 'page-changed' : 'page-unsure', atLast.why);
    }

    dev.progress('Replacing the page');
    removalAsked = true;
    removedAnswer = null;
    const removed = await step('removeNotePage ' + open.page, () => dev.removePage(note, open.page));
    removedAnswer = removed;
    if (!removed) {
      dev.log('template: removeNotePage did not answer yes; the read after it decides');
    }
    // Which state the note is in is read again, page by page, after a reload: never taken from the answer or a count alone
    // (review findings 1 and 7).
    await reload('after removeNotePage');
    const state = await stateAfterReplacing(before, kept);
    if (state !== 'replaced' && state !== 'kept') {
      report.seenAfterRemoval = await seenAfterRemoval(kept);
    }
    removalAsked = false;
    await jumpBack();
    if (state === 'kept') {
      report.pageNumber = await nameOfNewPage(newPage, kept);
      throw new Stop('old-not-removed', 'removeNotePage');
    }
    if (state !== 'replaced') {
      report.pageNumber = null;
      report.afterRemoval = state;
      throw new Stop('removal-unknown', 'the note after removeNotePage: ' + state);
    }
    return {...report, outcome: 'done', pageNumber: open.page + 1, emptyLayers: []};
  }

  /** Writes a picture of a page under a name no earlier run's file keeps; false when it could not. */
  async function makeLook(page: number, name: string): Promise<boolean> {
    try {
      const path = pluginFolder + '/' + name;
      await deleteEarlier(path);
      scratch.push(path);
      return !!(await step('generateNotePng ' + page + ', to compare', () => dev.makePicture(note, page, path))) && (await dev.exists(path)) === true;
    } catch (e) {
      dev.log('template: the picture of page ' + page + ' to compare: threw: ' + (e instanceof Error ? e.message : String(e)));
      return false;
    }
  }

  /** The picture of the old page's template for `compareLook`; null when it cannot be made, and then no edge is allowed. */
  async function edgeCheck(lines: number[][]): Promise<EdgeCheck | null> {
    try {
      const path = pluginFolder + '/' + OLD_BACKGROUND_LOOK_FILE;
      await deleteEarlier(path);
      scratch.push(path);
      const made = await step('generateNoteTemplatePng ' + open.page + ', to compare the edges', () => dev.makeTemplatePicture(note, open.page, path));
      if (made && (await dev.exists(path)) === true) {
        return {template: path, lines};
      }
      dev.log(EDGE_UNUSED + 'it could not be made');
      return null;
    } catch (e) {
      dev.log(EDGE_UNUSED + (e instanceof Error ? e.message : String(e)));
      return null;
    }
  }

  /**
   * Null when the picture of the old page and the one of the new page, both made with every layer shown, hold ink, show
   * it in the same places within 1 px, and the template picture has ink on this plugin's borders. Allowed: new ink under
   * the old page's white gap lines and white marks, missing ink where a white mark takes a border of the user's away, and
   * a soft edge of the old template beside those white lines (`EdgeCheck`). A picture or a comparison that fails is a doubt as well.
   */
  async function lookDiffers(items: DeviceElement[]): Promise<string | null> {
    try {
      if (!oldLookMade || !newLookMade) {
        return 'a picture of the ' + (!oldLookMade ? 'old' : 'new') + ' page could not be made';
      }
      const [oldLook, newLook] = [pluginFolder + '/' + OLD_LOOK_FILE, pluginFolder + '/' + NEW_LOOK_FILE];
      // After Start again the new page leaves the old background out, so ink of that background may be gone.
      let leftOut: string | null = null;
      if (background === 'white') {
        leftOut = pluginFolder + '/' + OLD_BACKGROUND_LOOK_FILE;
        await deleteEarlier(leftOut);
        scratch.push(leftOut);
        if (!(await step('generateNoteTemplatePng ' + open.page + ', to compare', () => dev.makeTemplatePicture(note, open.page, leftOut as string))) || (await dev.exists(leftOut)) !== true) {
          return 'the picture of the old background could not be made';
        }
      }
      const theirs = items.filter(isUserLine);
      const marks = items.filter(isWhiteMark);
      const runs = (mark: DeviceElement, line: DeviceElement, anyLength = false): boolean => {
        const [m, l] = [segmentOf(mark, 0)[0], segmentOf(line, 0)[0]];
        const as = (v: number[]) => ({a: {x: v[0], y: v[1]}, b: {x: v[2], y: v[3]}, width: 2 * v[4]});
        return !!m && !!l && runsAlong(as(m), as(l), anyLength);
      };
      const hidden = marks.flatMap(mark => theirs.filter(line => runs(mark, line, true)).map(line => [...segmentOf(mark, 1)[0], ...segmentOf(line, 1)[0]]));
      const whites = [...items.filter(el => isGapLine(el.userData)), ...marks];
      const free = whites.flatMap(el => segmentOf(el, 2));
      // After Start again all of the old background may be gone already (`leftOut`), so no edge is looked at.
      const edge = leftOut === null && whites.length > 0 ? await edgeCheck(whites.flatMap(el => segmentOf(el, 0))) : null;
      const look = await step('compare the two pictures', () => dev.compareLook(oldLook, newLook, free, leftOut, hidden, edge), v => (v ? 'ok' : 'failed'));
      if (!look) {
        return 'the pictures could not be compared';
      }
      if (look.templateUnused) {
        dev.log(EDGE_UNUSED + look.templateUnused);
      }
      // The template picture: ink along every border of this plugin that goes in, and along a border of the user's that no white mark covers.
      const inked = items.filter(el => goes(el) && el.type === 700 && isDark(el) && !isGapLine(el.userData) && !isWhiteMark(el) && (isOwnItem(el) || !marks.some(mark => runs(mark, el))));
      const along = await step('look for ink on the borders of the template picture', () => dev.inkAlong(templatePicture, inked.flatMap(el => segmentOf(el, 0).map(v => v.slice(0, 4)))), v => (v ? 'ok' : 'failed'));
      const md5 = async (path: string): Promise<string> => (await dev.fileMd5(path)) ?? 'not read';
      dev.log(
        'template: look: old page ' + look.oldInk + ' inked pixels, MD5 ' + (await md5(oldLook)) + '; new page ' + look.newInk + ' inked pixels, MD5 ' + (await md5(newLook)) +
          '; template picture ' + (along ? along.ink : 'not read') + ' inked pixels, MD5 ' + (await md5(templatePicture)),
      );
      dev.log(
        'template: look: ' + look.missing + ' pixels of the old page missing, ' + look.extra + ' new, worst ' + look.count + ' at ' +
          look.left + ',' + look.top + '-' + look.right + ',' + look.bottom + '; allowed ' + look.allowedMissing + ' missing (a border of yours under a white mark, the old background, or a soft edge of the old template), ' +
          look.allowedExtra + ' new (under white gap lines and white marks), ' + Math.round(look.ms) + ' ms',
      );
      if (along) {
        dev.log('template: look: ink along the borders of the template picture ' + JSON.stringify(along.along.map(v => Math.round(v * 100) / 100)));
      }
      if (showsInk(items) && look.oldInk === 0) {
        return 'the picture of the old page is blank';
      }
      if (!along || (inked.length > 0 && (along.ink === 0 || along.along.some(share => share < MIN_BORDER_INK)))) {
        return 'the template picture has no ink on a border, or cannot be read';
      }
      return look.missing > 0 || look.extra > 0 ? look.missing + ' pixels missing and ' + look.extra + ' new' : null;
    } catch (e) {
      return 'threw: ' + (e instanceof Error ? e.message : String(e));
    }
  }

  /** The saved note, read in parts; null when the plugin cannot do that. */
  async function noteReader(): Promise<ByteReader | null> {
    const size = await dev.fileSize(note);
    if (size === null) {
      return null;
    }
    return {
      size,
      read: async (start, end) => {
        const bytes = await dev.readRange(note, start, end - start);
        if (!bytes) {
          throw new Error('the note could not be read');
        }
        return bytes;
      },
    };
  }

  /**
   * The stickers the plugin writes itself (TASK-0151), by layer, for the layers of `ids` that hold strokes it knows. A
   * layer that is not in the answer goes the way of the lasso, and the log says why.
   */
  async function stickersFromNote(pluginDir: string, ids: number[], items: DeviceElement[], came: {layerId: number; nums: number[]}[], size: Size): Promise<Map<number, Sticker>> {
    const out = new Map<number, Sticker>();
    try {
      if ((await dev.fileSize(note)) === null) {
        throw new Error('the note file cannot be read');
      }
      readsFiles = true;
      // Saved first, so the file holds what is on the screen.
      if (!(await dev.saveNote())) {
        throw new Error('the note could not be saved');
      }
      const file = await noteReader();
      if (!file) {
        throw new Error('the note file cannot be read');
      }
      const page = await readPageOfNote(file, open.page);
      const byLassoNow = lassoNext.get(device)?.has(open.page + ' ' + note) ?? false;
      for (const layerId of ids) {
        const from = dev.now();
        const keep = came.find(l => l.layerId === layerId)?.nums ?? [];
        const holdsObjects = items.some(el => el.layerNum === layerId && OBJECT_KINDS.includes(el.type as number));
        if (byLassoNow && holdsObjects) {
          lassoWhy.set(layerId, 'a copy of a heading, link, picture or text box of this page by the note file did not come over exactly before');
          continue;
        }
        const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
        const made = await stickerOfLayer(file, page, layerId, items.filter(el => el.layerNum === layerId), keep, size, 'F' + stamp + '000000Panel' + String(layerId).padStart(8, '0'));
        if (made.kind === 'lasso') {
          lassoWhy.set(layerId, made.why);
          continue;
        }
        const path = pluginDir + '/update-layer-' + layerId + '.sticker';
        await deleteEarlier(path);
        scratch.push(path);
        if (!(await dev.writeSticker(path, made.bytes))) {
          lassoWhy.set(layerId, 'the file could not be written');
          continue;
        }
        out.set(layerId, {layerId, path, box: null, ink: inkOf(made.originals, size)});
        proofs.set(layerId, {originals: made.originals, marks: made.marks});
        if (holdsObjects) {
          objectLayers.add(layerId);
        }
        dev.log('template: layer ' + layerId + ': from the note file, ' + made.originals.length + ' strokes, ' + made.pieces + ' pieces, ' + made.oldStates + ' old states left out, ' + made.bytes.length + ' bytes, ' + (dev.now() - from) + ' ms');
      }
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      ids.filter(id => !out.has(id)).forEach(id => lassoWhy.set(id, why));
    }
    return out;
  }

  /** Null when every layer the plugin copied itself holds its items on the new page as `copiesDiffer` asks; else why not. */
  async function fileCopiesDiffer(newPage: number, newItems: DeviceElement[]): Promise<string | null> {
    if (proofs.size === 0) {
      return null;
    }
    try {
      const file = await noteReader();
      if (!file) {
        return 'the note file could not be read';
      }
      const page = await readPageOfNote(file, newPage);
      const listed = (layerId: number): Set<number | undefined> => new Set(newItems.filter(el => el.layerNum === layerId).map(el => el.numInPage));
      // Every heading and link is said before the first difference ends the check, so one log shows them all.
      for (const [layerId, {originals, marks}] of proofs) {
        objectLines(originals, page, layerId, marks, listed(layerId)).forEach(line => dev.log('template: ' + line));
      }
      for (const [layerId, {originals, marks}] of proofs) {
        const blame = {object: false};
        const unlike = copiesDiffer(originals, page, layerId, marks, blame, listed(layerId));
        if (unlike !== null) {
          if (blame.object) {
            otherWayNext();
          }
          return unlike;
        }
      }
      return null;
    } catch (e) {
      return 'the note file could not be read: ' + (e instanceof Error ? e.message : String(e));
    }
  }

  /**
   * One sticker for each layer of the open page that has something to copy, lowest layer first, saved in the plugin's
   * own folder: written by the plugin from the saved note where it can (TASK-0151), else saved by the Supernote. Before any page is added, so a sticker that cannot be made leaves the note as it was.
   */
  async function makeStickers(pluginDir: string, layers: Layer[], carried: number[], items: DeviceElement[], came: {layerId: number; nums: number[]}[]): Promise<Sticker[]> {
    // The old page is pictured here, while its layers are changed for the stickers anyway, with every layer shown.
    const look = removeOldPage
      ? async (): Promise<void> => {
          oldLookMade = await makeLook(open.page, OLD_LOOK_FILE);
        }
      : undefined;
    if (carried.length === 0 && !look) {
      return [];
    }
    dev.progress('Copying the drawing');
    const size = carried.length === 0 ? {width: 1, height: 1} : (open.size ?? (await step('page size', () => dev.pageSize(note, open.page), v => (v ? v.width + ' x ' + v.height : 'failed'))));
    if (!size) {
      throw new Stop('not-copied', 'the page size is not known');
    }
    // Lowest layer first (getLayers lists top first).
    const ids = layers.map(l => l.layerId).filter(id => carried.includes(id)).reverse();
    const written = ids.length > 0 ? await stickersFromNote(pluginDir, ids, items, came, size) : new Map<number, Sticker>();
    const byLasso = ids.filter(id => !written.has(id));
    let made: Sticker[] | string;
    try {
      made = await cargo.saveStickers(open.page, byLasso, {left: 0, top: 0, right: size.width - 1, bottom: size.height - 1}, async layerId => {
        const path = pluginDir + '/update-layer-' + layerId + '.sticker';
        await deleteEarlier(path);
        scratch.push(path);
        return path;
      }, look);
    } catch (e) {
      made = 'threw: ' + (e instanceof Error ? e.message : String(e));
    }
    if (typeof made === 'string') {
      dev.log('template: the drawing could not be copied: ' + made);
      if (made === TAP_NEEDED) {
        report.tapNeeded = true;
      }
      throw new Stop('not-copied', made);
    }
    for (const sticker of made) {
      const on = items.filter(el => el.layerNum === sticker.layerId);
      const bytes = readsFiles ? await dev.fileSize(sticker.path) : null;
      dev.log('template: layer ' + sticker.layerId + ': by the lasso (' + (lassoWhy.get(sticker.layerId) ?? 'no reason') + '), ' + on.length + ' items, ' + on.filter(isPartlyErased).length + ' partly erased, ' + (bytes ?? 'unknown') + ' bytes, ' + sticker.ms + ' ms');
    }
    const lasso = made;
    return ids.map(id => written.get(id) ?? (lasso.find(s => s.layerId === id) as Sticker));
  }

  /**
   * A sticker carries everything on its layer, also what went into the picture, such as this plugin's lines on a layer
   * with a drawing of the user's. Those copies are deleted from the new page, by their numbers in a read made now, and
   * only when every one can be told. `deleteElements` is not used: it would remove the hidden originals of partly erased
   * strokes. Gives null, or why not.
   */
  async function deleteExtras(newPage: number, carried: DeviceElement[], kept: DeviceElement[]): Promise<string | null> {
    const extra = carried.filter(el => !kept.includes(el));
    if (extra.length === 0) {
      return null;
    }
    if (!(await dev.saveNote())) {
      return 'the note could not be saved after the stickers';
    }
    const there = await step('read the new page, to take the panel lines off', () => dev.elements(note, newPage, true), itemsSaid);
    if (!there) {
      return 'the new page could not be read';
    }
    // Read all of the page before anything is taken off it, so the log says what differs.
    const unlike = contentDiffers(there, carried, false, false, true);
    if (unlike !== null) {
      otherWayIfObjectDiffers(there, carried);
      dev.log('template: a copy on the new page differs from its original: ' + unlike);
      // The caller says this after "Stopped at".
      return 'a copy on the new page differs from its original: ' + unlike;
    }
    if (there.length < carried.length) {
      return 'the new page did not get every item back';
    }
    const made = new Map<DeviceElement, string>();
    for (const layerId of [...new Set(extra.map(el => el.layerNum as number))]) {
      const left = there.filter(el => el.layerNum === layerId);
      for (const original of kept.filter(el => el.layerNum === layerId)) {
        const at = left.findIndex(copyOf(original, made));
        if (at < 0) {          return 'a copy on the new page differs from its original: on layer ' + layerId;
        }
        left.splice(at, 1);
      }
      const gone = extra.filter(el => el.layerNum === layerId);
      if (contentDiffers(left, gone, true, true, true) !== null || left.some(el => typeof el.numInPage !== 'number')) {
        return 'the panel lines on layer ' + layerId + ' could not be told from the drawing';
      }
      const visible = await cargo.setLayers(newPage, layerId, () => true);
      if (!visible || !(await cargo.shows(newPage))) {
        return 'layer ' + layerId + ' could not be opened on the new page';
      }
      const nums = left.map(el => el.numInPage as number).sort((a, b) => a - b);
      if (!(await step('deletePageElements ' + nums.length + ' on layer ' + layerId, () => dev.deleteOpenPageItems(newPage, layerId, nums)))) {
        return 'the panel lines could not be taken off layer ' + layerId;
      }
      if (!(await cargo.shows(newPage))) {
        return 'another page was shown';
      }
    }
    return null;
  }

  /** Deletes a file an earlier run left, so an old file is never taken for a new one. */
  async function deleteEarlier(path: string): Promise<void> {
    if ((await dev.exists(path)) !== false && !(await step('delete earlier ' + fileNameOf(path), () => dev.deleteFile(path)))) {
      throw new Stop('no-picture', 'an earlier ' + fileNameOf(path) + ' could not be deleted');
    }
  }

  /**
   * Makes the picture without copying the note file (TASK-0112; REF-0011, "The template's picture without copying the
   * note file"): the open page's background alone (`generateNoteTemplatePng`), a note of one page with it as template,
   * the items of the picture on that page's Main Layer in the order they lie on each other, and the picture of that page.
   * The straight lines are corrected before they are written, so they lie where the page's lines lie. Null when the
   * picture is made; otherwise why not, and the caller copies the note instead. Writes only in the plugin's own folder.
   */
  async function pictureFromSmallNote(pluginDir: string, picture: string, wanted: DeviceElement[], layers: Layer[], size: Size): Promise<string | null> {
    await deleteEarlier(picture);
    const small = pluginDir + '/' + PICTURE_NOTE_FILE;
    const behind = pluginDir + '/' + BACKGROUND_FILE;
    try {
      if ([small, behind].some(path => path === note || !isInFolder(path, pluginDir))) {
        return 'a file of the run would be the note itself';
      }
      await deleteEarlier(small);
      let template = WHITE_TEMPLATE;
      if (background === 'page') {
        await deleteEarlier(behind);
        scratch.push(behind);
        if (!(await step('generateNoteTemplatePng', () => dev.makeTemplatePicture(note, open.page, behind))) || (await dev.exists(behind)) !== true) {
          return 'generateNoteTemplatePng';
        }
        template = behind;
      }
      scratch.push(small);
      if (!(await step('createNote', () => dev.createNote(small, template, size.width < size.height))) || (await dev.exists(small)) !== true) {
        return 'createNote';
      }
      const made = await step('size of the small note', () => dev.pageSize(small, 0), v => (v ? v.width + ' x ' + v.height : 'failed'));
      if (!made || made.width !== size.width || made.height !== size.height) {
        return 'the small note has another page size';
      }
      // With no page template there is no soft edge to cover, and the marks go as they are.
      const wider = background === 'page' ? widerMark : (el: DeviceElement) => el;
      if (wanted.length > 0 || planned.length > 0) {
        // Read again, since the items with the counts are copies of the plugin's own and are never sent.
        const fresh = wanted.length > 0 ? await step('read items for the picture', () => dev.elements(note, open.page, false), itemsSaid) : [];
        const byKey = new Map((fresh ?? []).map(el => [copyKey(el), el]));
        // Lowest layer first (getLayers lists the top one first), then as listed: white marks still cover what they covered.
        const stacked = stackOrder(layers, wanted);
        // The small note is compared by number, so numbers that run against the list are sent anew.
        const against = wanted.some((el, i) => i > 0 && (el.numInPage as number) < (wanted[i - 1].numInPage as number));
        // With border lines of the user, they lie at the bottom, then the white marks, then this plugin's lines.
        const inOrder = [...wanted].sort((a, b) => (ownLines.size > 0 ? rank(a) - rank(b) : 0) || stacked(a, b));
        const send: DeviceElement[] = [];
        for (const item of inOrder) {
          const el = byKey.get(copyKey(item));
          if (!el || copyContent(el, false) !== copyContent(item, false)) {
            return 'the items for the picture did not read the same again';
          }
          el.pageNum = 0;
          el.layerNum = MAIN_LAYER_ID;
          // The number in the page is the drawing order, and a copy keeps it, so it says the order wanted.
          if (ownLines.size > 0 || against) {
            el.numInPage = send.length + 1;
          }
          const asSent = wider(el);
          el.geometry = asWritten(el.userData, correctGeometry(asSent.geometry, size), size, drawn);
          if (asSent !== el && typeof el.thickness === 'number') {
            // The thickness of the narrower mark is not sent along with the wider width.
            el.thickness = asSent.thickness;
          }
          send.push(el);
        }
        const [kept, added] = [inOrder.map(wider), planned.map(wider)];
        const all = [...send, ...added];
        if (!(await step('insertElements ' + all.length + ' in the small note', () => dev.insertElements(small, 0, all)))) {
          return 'insertElements';
        }
        const there = await step('read the small note', () => dev.elements(small, 0, false), itemsSaid);
        const unlike = !there ? 'it could not be read' : added.length > 0 ? addedDiffers(there, kept, added) : smallNoteDiffers(there, kept);
        if (unlike) {
          return 'the small note does not hold what the picture keeps: ' + unlike;
        }
      }
      if (!(await step('generateNotePng', () => dev.makePicture(small, 0, picture))) || (await dev.exists(picture)) !== true) {
        return 'generateNotePng of the small note';
      }
      return null;
    } catch (e) {
      return 'threw: ' + (e instanceof Error ? e.message : String(e));
    }
  }

  async function pictureFromNoteCopy(pluginDir: string, picture: string, items: DeviceElement[], layers: Layer[], copyPlan: PictureCopyPlan): Promise<void> {
    const copyPath = pluginDir + '/' + NOTE_COPY_FILE;
    if (copyPath === note || !isInFolder(copyPath, pluginDir)) {
      throw new Stop('no-picture', 'a file of the run would be the note itself');
    }
    for (const path of [copyPath, picture]) {
      await deleteEarlier(path);
    }
    scratch.push(copyPath);
    if (!(await step('copy note', () => dev.copyFile(note, copyPath)))) {
      throw new Stop('no-picture', 'copyFile');
    }
    const inCopy = await step('read copy', () => dev.elements(copyPath, open.page, false), v => (v ? v.length + ' items' : 'failed'));
    if (!inCopy) {
      throw new Stop('no-picture', 'the copy could not be read');
    }
    // The copy is matched to the page item by item, by content: kind, layer, number and every plain field (review finding
    // 5). The uuid is not compared: on the tablet the copy gave every item another one (TASK-0096, "Ids are made per read").
    if (!holdsSameItems(items, inCopy, true)) {
      const how = itemsCompared(items, inCopy);
      dev.log('template: the copy does not hold the page: ' + how + '; ' + (contentDiffers(inCopy, items, false) ?? 'the same items'));
      throw new Stop('no-picture', 'the copy does not hold the page: ' + how);
    }
    // The single items go first, in one call, while their numbers are still those of the read: emptying a layer first
    // could shift the numbers of the items after it.
    if (copyPlan.deleteNums.length > 0 && !(await step('deleteElements ' + copyPlan.deleteNums.length + ' in the copy', () => dev.deleteElements(copyPath, open.page, copyPlan.deleteNums)))) {
      throw new Stop('no-picture', 'deleteElements');
    }
    const onLayer = countByLayer(items);
    for (const layerId of copyPlan.clearLayerIds) {
      if ((onLayer.get(layerId) ?? 0) > 0 && !(await step('clearLayerElements ' + layerId + ' in the copy', () => dev.clearLayer(copyPath, open.page, layerId)))) {
        throw new Stop('no-picture', 'clearLayerElements ' + layerId);
      }
    }
    const left = await step('read copy again', () => dev.elements(copyPath, open.page, true), v => (v ? v.length + ' items' : 'failed'));
    const keptItems = items.filter(goes);
    if (!left) {
      throw new Stop('no-picture', 'the copy could not be read again');
    }
    if (left.length !== copyPlan.kept || !left.every(goes) || !sameItemsRenumbered(keptItems, left)) {
      const how = itemsCompared(keptItems, left, false) + (left.every(goes) ? '' : ', some not for the picture');
      dev.log('template: the copy holds other items than the picture keeps: ' + how + '; ' + (contentDiffers(left, keptItems, false) ?? 'the same items'));
      throw new Stop('no-picture', 'the copy holds other items than the picture keeps: ' + how);
    }
    const held = await whitesOverBorders(copyPath, left, layers);
    const white = background === 'white' ? await whitePageInCopy(copyPath, held, layers) : null;
    const picturePage = white ? white.page : open.page;
    // The picture stays in the plugin's own folder after the run, and the next run writes it again (templatePicturePath).
    // It is deleted before it is written, so an old picture is never taken for a new one.
    const made = await step('generateNotePng', () => dev.makePicture(copyPath, picturePage, picture));
    if (!made || (await dev.exists(picture)) !== true) {
      throw new Stop('no-picture', 'generateNotePng');
    }
    // The white page is still the page the run built, right after the open page: the picture is of it (review finding 3).
    await white?.check('after generateNotePng');
    // The copy of the note goes now.
    if (await step('delete copy', () => dev.deleteFile(copyPath))) {
      scratch.splice(scratch.indexOf(copyPath), 1);
    }
  }

  /**
   * Which of two items of `read` lies lower on the page: by layer (getLayers lists the top one first), then by place in the
   * list as it was read, which is the order drawn; the numbers in the page need not be (TASK-0145).
   */
  function stackOrder(layers: Layer[], read: DeviceElement[]): (a: DeviceElement, b: DeviceElement) => number {
    const stack = layers.map(l => l.layerId).reverse();
    const place = new Map(read.map((el, i) => [copyKey(el), i]));
    return (a, b) => stack.indexOf(a.layerNum as number) - stack.indexOf(b.layerNum as number) || (place.get(copyKey(a)) as number) - (place.get(copyKey(b)) as number);
  }

  /** The order in the picture when the user's border lines are in it (TASK-0130): theirs, the white marks, the rest. */
  function rank(el: DeviceElement): number {
    if (isUserLine(el)) {
      return 0;
    }
    return isWhite(el) ? 1 : 2;
  }

  function isWhite(el: DeviceElement): boolean {
    const tag = readTag(el.userData);
    return isOwnItem(el) && !!tag && isWhiteMarkPart(tag.part);
  }

  /**
   * A copy of the note shows the items by layer, so a border line of the user's on a layer above (Main Layer, with the
   * panel layer under it) would show over the white mark that takes it away. Then this plugin's items are taken off the
   * copy and put on again on the top layer that holds such a line, the white marks first, which lays them over it. Gives
   * the items the copy then holds; `kept` when there is nothing to move. Only the copy changes.
   */
  async function whitesOverBorders(copyPath: string, kept: DeviceElement[], layers: Layer[]): Promise<DeviceElement[]> {
    const theirs = kept.filter(isUserLine);
    const stacked = stackOrder(layers, kept);
    const segment = (el: DeviceElement) => {
      const geo = el.geometry as {points: {x: number; y: number}[]; penWidth?: number};
      return {a: geo.points[0], b: geo.points[geo.points.length - 1], width: (geo.penWidth ?? 0) / PEN_UNITS_PER_PX};
    };
    const hidden = kept.filter(el => isWhite(el) && theirs.some(line => stacked(el, line) < 0 && runsAlong(segment(el), segment(line), true)));
    if (hidden.length === 0) {
      return kept;
    }
    /** Stops the run, with the reason in the device log. */
    function fail(why: string): never {
      dev.log('template: the white marks are not over your lines: ' + why);
      throw new Stop('no-picture', 'the white marks could not be put over your lines');
    }
    const layerId = [...theirs].sort(stacked)[theirs.length - 1].layerNum as number;
    const own = kept.filter(isOwnItem).sort((a, b) => rank(a) - rank(b) || stacked(a, b));
    const nums = own.map(el => el.numInPage as number).sort((a, b) => a - b);
    // Read again, since the items with the counts are copies of the plugin's own and are never sent.
    const read = await step('read copy, to put the white marks on top', () => dev.elements(copyPath, open.page, false), itemsSaid);
    const byKey = new Map((read ?? []).map(el => [copyKey(el), el]));
    // The Supernote gave the first line sent a low number, under the user's lines (the log of 2026-12-28). So one more
    // copy of the first line is sent ahead of the others, and the lower of the two is deleted again.
    const again = await step('read copy, for one spare line', () => dev.elements(copyPath, open.page, false), itemsSaid);
    const spare = (again ?? []).find(el => copyKey(el) === copyKey(own[0]));
    const top = Math.max(0, ...kept.map(el => el.numInPage as number));
    const send: DeviceElement[] = [];
    for (const [item, el] of [[own[0], spare] as const, ...own.map(line => [line, byKey.get(copyKey(line))] as const)]) {
      if (!el || copyContent(el, false) !== copyContent(item, false)) {
        fail('an item did not read the same again');
      }
      el.pageNum = open.page;
      el.layerNum = layerId;
      el.numInPage = top + send.length + 1;
      el.geometry = correctGeometry(el.geometry, open.size);
      send.push(el);
    }
    const moved =
      (await step('deleteElements ' + nums.length + ' own items in the copy', () => dev.deleteElements(copyPath, open.page, nums))) &&
      (await step('insertElements ' + send.length + ' on layer ' + layerId + ' in the copy', () => dev.insertElements(copyPath, open.page, send)));
    const withSpare = moved ? await step('read copy with the white marks on top', () => dev.elements(copyPath, open.page, true), itemsSaid) : null;
    const twice = (withSpare ?? []).filter(el => isOwnItem(el) && el.userData === own[0].userData).sort((a, b) => (a.numInPage as number) - (b.numInPage as number));
    if (twice.length !== 2) {
      fail(withSpare ? 'the first line was read ' + twice.length + ' times, 2 expected' : 'the lines could not be put on the copy again');
    }
    const dropped = await step('deleteElements the spare line in the copy', () => dev.deleteElements(copyPath, open.page, [twice[0].numInPage as number]));
    const now = dropped ? await step('read copy without the spare line', () => dev.elements(copyPath, open.page, true), itemsSaid) : null;
    const rest = kept.filter(el => !isOwnItem(el));
    const there = (now ?? []).filter(isOwnItem);
    if (!now || !sameItemsRenumbered(rest, now.filter(el => !isOwnItem(el)))) {
      fail('the other items of the copy do not read as before');
    }
    const unlike = there.some(el => el.layerNum !== layerId) ? 'a line is on another layer' : smallNoteDiffers(there, own);
    if (unlike) {
      fail(unlike);
    }
    const highest = Math.max(...now.filter(el => isUserLine(el) && el.layerNum === layerId).map(el => el.numInPage as number));
    const low = there.filter(el => (el.numInPage as number) <= highest);
    if (low.length > 0) {
      fail(low.map(itemWords).join(', ') + ' lies under a line of yours, number ' + highest);
    }
    return [...now].sort((a, b) => (a.numInPage as number) - (b.numInPage as number));
  }

  /**
   * Adds a white page after the open one in the copy of the note, puts the items the picture keeps (`kept`, as read from
   * the copy) there on layers of the same number and name, and reads them back. Gives the number of that page, and
   * `check`, which reads again that it is still the page built (review finding 3). Every call takes the path of the copy,
   * which goes at the end of the run, so a step that fails leaves the user's note as it was. Nothing is put on the page
   * before a read shows that it is the white page added, right after the open page: the copy's page count grew by one,
   * the open page holds `kept` and its template as before, the page that followed it reads as before one place further
   * on, and the white page is empty and can be told from both. Not tried on a Supernote yet: each step has its own line
   * in the device log, so a walk shows where it stops.
   */
  async function whitePageInCopy(copyPath: string, kept: DeviceElement[], layers: Layer[]): Promise<{page: number; check: (when: string) => Promise<void>}> {
    const whitePage = open.page + 1;
    dev.log('template: the old background is left out; the picture is made from white page ' + whitePage + ' in the copy');
    const pages = await readCount(copyPath, 'page count of the copy');
    if (pages === null) {
      throw new Stop('no-picture', 'getNoteTotalPageNum of the copy');
    }
    const openMd5 = await readMd5(copyPath, open.page, 'open page template in the copy');
    if (openMd5 === null) {
      throw new Stop('no-picture', 'the open page in the copy');
    }
    let next: PageRead | null = null;
    if (whitePage < pages) {
      const els = await readItems(copyPath, whitePage, 'read the page after the open one in the copy');
      const md5 = await readMd5(copyPath, whitePage, 'template of the page after the open one in the copy');
      if (!els || md5 === null) {
        throw new Stop('no-picture', 'the page after the open one in the copy');
      }
      next = {md5, items: els};
    }
    const added = await step('insertNotePage ' + whitePage + ' ' + WHITE_TEMPLATE + ' in the copy', () => dev.insertPage(copyPath, whitePage, WHITE_TEMPLATE));
    if (!added) {
      throw new Stop('no-picture', 'insertNotePage in the copy');
    }
    /** Throws unless the page at `whitePage` is the white page added and holds only copies of `copied`, all of them. */
    const check = async (when: string, copied: DeviceElement[]): Promise<void> => {
      const stop = (why: string): Stop => {
        dev.log('template: the white page in the copy, ' + when + ': ' + why);
        return new Stop('no-picture', 'the white page in the copy, ' + when + ': ' + why);
      };
      if ((await readCount(copyPath, 'page count of the copy, ' + when)) !== pages + 1) {
        throw stop('the copy does not have exactly one page more');
      }
      const openNow = await readItems(copyPath, open.page, 'read the open page in the copy, ' + when);
      const openMd5Now = openNow ? await readMd5(copyPath, open.page, 'open page template in the copy, ' + when) : null;
      if (!openNow || openMd5Now !== openMd5 || !holdsSameItems(kept, openNow, true)) {
        throw stop('the open page does not read as before (' + (!openNow || openMd5Now === null ? 'it could not be read' : openMd5Now !== openMd5 ? 'its template is another' : itemsCompared(kept, openNow)) + ')');
      }
      if (next) {
        const nextNow = await readItems(copyPath, whitePage + 1, 'read the page after the white one in the copy, ' + when);
        const nextMd5Now = nextNow ? await readMd5(copyPath, whitePage + 1, 'template of the page after the white one in the copy, ' + when) : null;
        if (!nextNow || nextMd5Now !== next.md5 || !holdsSameItems(next.items, nextNow, true)) {
          const how = !nextNow || nextMd5Now === null ? 'it could not be read' : nextMd5Now !== next.md5 ? 'its template is another' : itemsCompared(next.items, nextNow);
          throw stop('the page that followed the open one is not right after the white page (' + how + ')');
        }
      }
      const md5 = await readMd5(copyPath, whitePage, 'white page template in the copy, ' + when);
      const there = await readItems(copyPath, whitePage, 'read white page in the copy, ' + when);
      if (md5 === null || !there) {
        throw stop('the white page could not be read');
      }
      // An empty page with the same template as the white page could not be told from it.
      if ((kept.length === 0 && md5 === openMd5) || (next && next.items.length === 0 && md5 === next.md5)) {
        throw stop('the white page cannot be told from the page beside it');
      }
      const unlike = contentDiffers(there, copied, false);
      if (unlike) {
        throw stop('the white page does not hold what the picture keeps: ' + unlike);
      }
    };
    await check('before anything is put on it', []);
    // Lowest layer first, as for "Update this page", so the layers lie on each other as on the open page.
    const held = countByLayer(kept);
    const order = layers.map(l => l.layerId).filter(id => held.has(id)).reverse();
    for (const layerId of order) {
      const was = layers.find(l => l.layerId === layerId);
      if (layerId === MAIN_LAYER_ID || !was) {
        continue;
      }
      const layer = {layerId, name: was.name, isCurrentLayer: was.isCurrentLayer ?? false, isVisible: was.isVisible ?? true};
      if (!(await step('insertLayer ' + layerId + ' in the copy', () => dev.insertLayer(copyPath, whitePage, layer)))) {
        throw new Stop('no-picture', 'insertLayer ' + layerId + ' in the copy');
      }
    }
    for (const layerId of order) {
      const els = kept.filter(el => el.layerNum === layerId);
      els.forEach(el => {
        el.pageNum = whitePage;
      });
      if (!(await step('insertElements ' + els.length + ' on layer ' + layerId + ' in the copy', () => dev.insertElements(copyPath, whitePage, els)))) {
        throw new Stop('no-picture', 'insertElements on layer ' + layerId + ' in the copy');
      }
    }
    await check('after the items are put on it', kept);
    return {page: whitePage, check: when => check(when, kept)};
  }

  /**
   * Copies the picture to MyStyle/Comic Panels under the chosen name, or the next free one (freeTemplateName), so no file
   * is written over. Checks the copy's MD5. Never deletes there: a copy that failed is reported, with a file that may be left.
   */
  async function keepInMyStyle(picture: string): Promise<void> {
    if ((await dev.exists(TEMPLATE_FOLDER)) !== true) {
      await step('makeDir ' + TEMPLATE_FOLDER, () => dev.makeDir(TEMPLATE_FOLDER));
      if ((await dev.exists(TEMPLATE_FOLDER)) !== true) {
        throw new Stop('not-kept', 'makeDir');
      }
    }
    const listed = await step('listFiles', () => dev.listFiles(TEMPLATE_FOLDER), v => (v ? v.length + ' files' : 'failed'));
    if (!listed) {
      throw new Stop('not-kept', 'listFiles');
    }
    const name = freeTemplateName(choices.name, listed.map(fileNameOf));
    const dest = templatePicturePath(name, true, '');
    if ((await dev.exists(dest)) !== false) {
      throw new Stop('not-kept', 'the name is taken');
    }
    report.name = name;
    const md5 = await dev.fileMd5(picture);
    const copied = await step('copy picture to ' + TEMPLATE_FOLDER, () => dev.copyFile(picture, dest));
    const there = await dev.exists(dest);
    const same = copied && there === true && md5 !== null && (await dev.fileMd5(dest)) === md5;
    if (!same) {
      report.leftInMyStyle = there !== false;
      throw new Stop('not-kept', 'copyFile to MyStyle');
    }
    report.saved = true;
  }

  /**
   * Null when the page at `at` reads as `was` did: the same template and the items read then, alike in every field
   * compared (`holdsSameItems`; with `exact`, no other). The uuid is not compared (TASK-0096, "Ids are made per read").
   */
  async function readsAs(at: number, was: PageRead, exact: boolean, what: string): Promise<string | null> {
    const now = await readItems(note, at, 'read ' + what + ', for the proof');
    const md5 = await readMd5(note, at, 'template of ' + what + ', for the proof');
    if (now && md5 !== null && md5 === was.md5 && holdsSameItems(was.items, now, exact)) {
      return null;
    }
    // What differs goes to the device log, so a run on the tablet shows which fields changed (first tablet run).
    const how = md5 === null ? 'its template could not be read' : !now ? 'its items could not be read' : md5 !== was.md5 ? 'its template is another' : itemsCompared(was.items, now);
    dev.log('template: ' + what + ' does not read as it did at the start: ' + how);
    return what + ' does not read as it did at the start';
  }

  /**
   * The first pen stroke of `ink` whose lists cannot be checked (`inkTrouble`), against the item of the same key in
   * `read`, a read with the counts; the reason goes to the device log. Null when every stroke can be checked.
   */
  function inksTrouble(ink: StrokeInk[], read: DeviceElement[], mustHavePoints: (el: DeviceElement) => boolean): {words: string; why: string} | null {
    const byKey = new Map(read.map(el => [copyKey(el), el]));
    for (const one of ink) {
      const el = byKey.get(inkKey(one));
      // A stroke with no item of its key is left to `inksDiffer`, which names it.
      const trouble = el ? inkTrouble(one, el.pointCount, mustHavePoints(el)) : null;
      if (trouble) {
        dev.log('template: the pen strokes cannot be checked: ' + trouble.why);
        return trouble;
      }
    }
    return null;
  }

  /**
   * What each pen stroke of a page draws (`StrokeInk`), with one log line that gives how many strokes and points were
   * read, how long it took, and per list how many strokes had it read, not there and failed: "template: points of N
   * strokes, M points, T ms (…); points 4 read, 0 not there, 0 failed; …". Null when the read fails or throws.
   */
  async function readInk(page: number, what: string): Promise<StrokeInk[] | null> {
    const t0 = dev.now();
    let ink: StrokeInk[] | null = null;
    try {
      ink = await dev.strokeInk(note, page);
    } catch (e) {
      dev.log('template: points of ' + what + ' threw: ' + (e instanceof Error ? e.message : String(e)));
    }
    if (!ink) {
      readFailures += 1;
      dev.log('template: points of ' + what + ': the read failed');
      return null;
    }
    const points = ink.reduce((n, i) => n + (i.lists.points?.state === 'read' ? i.lists.points.values.length : 0), 0);
    dev.log('template: points of ' + ink.length + ' strokes, ' + points + ' points, ' + (dev.now() - t0) + ' ms (' + what + '); ' + inkListCounts(ink));
    return ink;
  }

  /**
   * Logs how many ids (`uuid`) a second read of the open page repeats from the first (`first`), so a run on the tablet
   * settles whether two reads of one open note give the same ids (TASK-0096, "Ids are made per read"). Nothing depends
   * on it: a failed or throwing read is only logged.
   */
  async function logIdsOfTwoReads(first: DeviceElement[]): Promise<void> {
    try {
      const again = await step('read the open page a second time, for the ids', () => dev.elements(note, open.page, false), itemsSaid);
      const ids = new Set(first.map(el => el.uuid).filter(id => typeof id === 'string' && id !== ''));
      const same = (again ?? []).filter(el => typeof el.uuid === 'string' && ids.has(el.uuid)).length;
      dev.log('template: ids of two reads of the open page: ' + (again ? same + ' of ' + first.length + ' the same' : 'the second read failed'));
    } catch {
      dev.log('template: ids of two reads of the open page: the second read threw');
    }
  }

  /**
   * Which page of the start, if any, reads as the new page could (TASK-0096, "Ids are made per read"): it shows the
   * picture and holds only items whose kind, layer and number are among `toCopy` (an empty page when `toCopy` is empty).
   * Such a page could be taken for the new page, so no page may be removed on that reading. Null when every page of the
   * start can be told from the new page.
   */
  function likeTheNewPage(toCopy: DeviceElement[]): string | null {
    const like = (p: PageRead | null): boolean => !!p && !!pictureMd5 && p.md5 === pictureMd5 && onlyCopiesOf(p.items, toCopy, false, false);
    return like(openAtStart) ? 'the open page' : like(nextAtStart) ? 'the page after the open one' : like(prevAtStart) ? 'the page before the open one' : null;
  }

  /** Shows the open page again. A failure here changes nothing in the note, so it is only logged. */
  async function jumpBack(): Promise<void> {
    try {
      await step('jumpToPage ' + open.page, () => dev.jumpToPage(open.page));
    } catch {
      // the step's log line says it threw
    }
  }

  /**
   * Which pages of the start the page read now as `md5` and `items` can be (review A): the open page when it shows its
   * template and holds every item it held, alike in every field compared, the page before or after it when it reads
   * exactly as that page did, and the new page when it shows the picture and holds only copies of `handed`.
   */
  function rolesOf(md5: string, items: DeviceElement[], handed: DeviceElement[]): PageRole[] {
    const roles: PageRole[] = [];
    const same = (was: PageRead | null): boolean => !!was && md5 === was.md5 && holdsSameItems(was.items, items, true);
    if (same(prevAtStart)) {
      roles.push('before');
    }
    if (openAtStart && md5 === openAtStart.md5 && holdsSameItems(openAtStart.items, items, false)) {
      roles.push('open');
    }
    // Only items alike in every field to items the run sent: a page with anything else is never called the new page.
    if (pictureMd5 && md5 === pictureMd5 && onlyCopiesOf(items, handed, false, false) && contentDiffers(items, handed, false, false, true) === null) {
      roles.push('new');
    }
    if (same(nextAtStart)) {
      roles.push('after');
    }
    return roles;
  }

  /**
   * What the note reads as after a removal whose result is not known (review A), for the message: the page count, and
   * each page from the one before the open page to two after it, as the pages of the start it can be (`rolesOf`).
   */
  async function seenAfterRemoval(handed: DeviceElement[]): Promise<SeenAfterRemoval> {
    const pages = await readCount(note, 'page count, to say what the note holds');
    const at: SeenAfterRemoval['at'] = [];
    const last = Math.min((pages ?? pagesAtStart) - 1, open.page + 2);
    for (let p = Math.max(0, open.page - 1); p <= last; p++) {
      const md5 = await readMd5(note, p, 'template of page ' + p + ', to say what it is');
      const items = await readItems(note, p, 'read page ' + p + ', to say what it is');
      at.push({page: p + 1, is: md5 === null || !items ? 'unread' : rolesOf(md5, items, handed)});
    }
    dev.log('template: the note after the removal: ' + JSON.stringify({pages, at}));
    return {pages, pagesAtStart, at};
  }

  /**
   * Null when the page at `at` shows the picture this run made and holds only copies of `handed`, the items this run
   * sent, by kind, layer and number. With `exact`, every item sent has its copy there, alike in every plain field a read
   * gives (`contentDiffers`). No page of the start reads like this (`likeTheNewPage`, checked in `noProof`).
   */
  async function isNewPage(at: number, handed: DeviceElement[], exact: boolean): Promise<string | null> {
    const md5 = await readMd5(note, at, 'new page template, for the proof');
    if (md5 === null || md5 !== pictureMd5) {
      return 'the page does not show the picture this run made';
    }
    const there = await readItems(note, at, 'read the new page, for the proof');
    if (!there || !onlyCopiesOf(there, handed, exact, false)) {
      return 'the page holds other items than the copies this run sent';
    }
    // Every item there must read like an original in every plain field, so ink the user added is never taken for a copy.
    const unlike = contentDiffers(there, handed, false, exact, true);
    return unlike ? 'a copy on the page differs from its original: ' + unlike : null;
  }

  /**
   * Why the page at `newPage` cannot be shown to be the page this run added, or null when it can (TASK-0096). Every
   * value is read now, and a read that fails proves nothing. Items are compared by content, never by uuid, which a read
   * hands out anew ("Ids are made per read"). The proof, all of it:
   * 1. The note has exactly one page more than `before`.
   * 2. The open page is still at its place: it shows the template it had at the start, and holds every item read at the
   *    start, alike in kind, layer, number and every plain field. With `exact` it holds nothing else.
   * 3. The page that followed the open one at the start, if any, now follows the new page and reads exactly as it did.
   * 4. The page at `newPage` shows the picture this run made (its MD5).
   * 5. It holds only copies of the items this run sent (`handed`), one for one by kind, layer and number. With `exact`,
   *    every item sent has its copy there, alike in every plain field a read gives.
   * 6. No page of the start (the open page, the page after it, the page before it) could read as the new page: none shows
   *    the picture while holding only items like the copies (`likeTheNewPage`).
   * 7. The page before the open one, if any, reads exactly as it did at the start (review A).
   */
  async function noProof(newPage: number, before: number, handed: DeviceElement[], exact: boolean): Promise<NoProof | null> {
    const no = (why: string, openChanged = false): NoProof => {
      dev.log('template: no proof that page ' + newPage + ' is the page this run added: ' + why);
      return {why, openChanged};
    };
    const start = openAtStart;
    if (!start || !pictureMd5) {
      return no('nothing to compare with');
    }
    if ((await readCount(note, 'page count, for the proof')) !== before + 1) {
      return no('the note does not have exactly one page more than before');
    }
    if (await readsAs(open.page, start, exact, 'the open page')) {
      return no('the open page does not read as it did at the start', true);
    }
    const alike = likeTheNewPage(handed);
    if (alike) {
      const p = alike === 'the open page' ? start : alike === 'the page after the open one' ? nextAtStart : prevAtStart;
      return no(alike + (p && p.items.length === 0 ? ' holds nothing' : ' holds only items like the copies') + ' and shows the picture, so it cannot be told from the new page');
    }
    if (prevAtStart && (await readsAs(open.page - 1, prevAtStart, true, 'the page before the open one'))) {
      return no('the page before the open one does not read as it did at the start');
    }
    if (nextAtStart && (await readsAs(newPage + 1, nextAtStart, true, 'the page after the new one'))) {
      return no('the page that followed the open one is not right after the new page');
    }
    const notNew = await isNewPage(newPage, handed, exact);
    return notNew ? no(notNew) : null;
  }

  /**
   * Which state the note is in after removeNotePage on the old page, read page by page (review findings 1 and 7).
   * 'replaced': the note has as many pages as at the start, the new page is at the open page's place with the picture and
   * every copy, the page that followed the old one follows it, and the page before the old one is still before it, each
   * alike in every field compared (review A). So no page read reads as the old page: the new page shows the picture, and
   * no page of the start that does could pass for it (`likeTheNewPage`). 'kept': nothing was removed, and `noProof` still holds for
   * the new page after the old one. Otherwise what `AfterRemoval` says.
   */
  async function stateAfterReplacing(before: number, handed: DeviceElement[]): Promise<'replaced' | 'kept' | AfterRemoval> {
    const failsBefore = readFailures;
    const unknown = (why: string): AfterRemoval => {
      dev.log('template: after removeNotePage: ' + why);
      return readFailures > failsBefore ? 'unread' : 'unexpected';
    };
    const pages = await readCount(note, 'page count after removeNotePage');
    dev.log('template: removeNotePage answered ' + removedAnswer + ', page count after it ' + pages);
    if (pages === before + 1) {
      const still = await noProof(open.page + 1, before, handed, true);
      return still ? unknown('both pages should be there, but ' + still.why) : 'kept';
    }
    if (pages !== before || pages !== pagesAtStart) {
      return unknown('the note has ' + pages + ' pages, not ' + pagesAtStart);
    }
    const why =
      (await isNewPage(open.page, handed, true)) ??
      (nextAtStart ? await readsAs(open.page + 1, nextAtStart, true, 'the page that followed the old one') : null) ??
      (prevAtStart ? await readsAs(open.page - 1, prevAtStart, true, 'the page before the old one') : null);
    return why ? unknown(why) : 'replaced';
  }

  /**
   * Which state the note is in after removeNotePage on the page this run added (review finding 2). 'gone': the note has
   * as many pages as at the start, and the open page, the page after it and the page before it read as at the start. 'left': nothing was removed,
   * and `noProof` still holds for the new page. Otherwise what `AfterRemoval` says.
   */
  async function stateAfterTakingAway(newPage: number, before: number, handed: DeviceElement[]): Promise<'gone' | 'left' | AfterRemoval> {
    const failsBefore = readFailures;
    const unknown = (why: string): AfterRemoval => {
      dev.log('template: after taking the new page away: ' + why);
      return readFailures > failsBefore ? 'unread' : 'unexpected';
    };
    const pages = await readCount(note, 'page count after taking it away');
    if (pages === before + 1) {
      const still = await noProof(newPage, before, handed, false);
      return still ? unknown('the page should still be there, but ' + still.why) : 'left';
    }
    if (pages !== before || pages !== pagesAtStart || !openAtStart) {
      return unknown('the note has ' + pages + ' pages, not ' + pagesAtStart);
    }
    const why =
      (await readsAs(open.page, openAtStart, false, 'the open page')) ??
      (nextAtStart ? await readsAs(open.page + 1, nextAtStart, true, 'the page that followed the open one') : null) ??
      (prevAtStart ? await readsAs(open.page - 1, prevAtStart, true, 'the page before the open one') : null);
    return why ? unknown(why) : 'gone';
  }

  /**
   * The page number, as the user counts, to name for the page this run added at `newPage`, or null. Called only after
   * `noProof` found the page at the place the run asked for, the pages around it as at the start. A read right now must
   * also show it holds nothing but items alike in every field to items the run sent. A page that holds an item the run
   * did not send is never named (TASK-0096, third review).
   */
  async function nameOfNewPage(newPage: number, handed: DeviceElement[]): Promise<number | null> {
    const there = await readItems(note, newPage, 'read the new page, to name it');
    return there && onlyCopiesOf(there, handed, false, false) && contentDiffers(there, handed, false, false, true) === null ? newPage + 1 : null;
  }

  /**
   * Takes the page this run added away again, so the note is as it was, but only when `noProof` finds the proof that
   * the page at `newPage` is that page; `handed` are the items sent to it. Without the proof no page is removed, and the
   * report names no page (newPageUnsure). After a removal the note is read again
   * (`stateAfterTakingAway`), and a page number is named only when that read shows the page is the one added. Shows the
   * open page. Sets newPageLeft when the page stays, or when it is not known whether it went (afterRemoval), and then
   * says what the note read as (seenAfterRemoval, review A). A throw ends the clean-up as a failed read would: after the
   * removal as a removal whose result is not known, before it as no page removed (review B). The ending the caller stops
   * with stays.
   */
  async function takeNewPageAway(newPage: number, before: number, handed: DeviceElement[]): Promise<void> {
    let asked = false;
    try {
      // Saved first: a reload would drop what is only on the screen, such as ink drawn since.
      await step('save note before taking the new page away', () => dev.saveNote());
      await reload('before taking the new page away');
      const unproven = await noProof(newPage, before, handed, false);
      if (unproven === null) {
        asked = true;
        await step('removeNotePage ' + newPage + ', the new page', () => dev.removePage(note, newPage));
        await reload('after taking the new page away');
        const state = await stateAfterTakingAway(newPage, before, handed);
        report.newPageLeft = state !== 'gone';
        report.pageNumber = state === 'left' ? await nameOfNewPage(newPage, handed) : null;
        if (state === 'unread' || state === 'unexpected') {
          report.afterRemoval = state;
          report.seenAfterRemoval = await seenAfterRemoval(handed);
        }
      } else {
        // Without the proof no page is named either: the message says how to recognise the added page (third review).
        dev.log('template: no page is removed');
        report.newPageUnsure = true;
        report.pageNumber = null;
        report.newPageLeft = true;
      }
    } catch (e) {
      dev.log('template: taking the new page away threw: ' + (e instanceof Error ? e.message : String(e)));
      report.newPageLeft = true;
      report.pageNumber = null;
      if (asked) {
        report.afterRemoval = 'unread';
      } else {
        report.newPageUnsure = true;
      }
    }
    await jumpBack();
  }
}
