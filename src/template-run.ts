/**
 * The device steps of "Draw panels in: Template" (FEAT-0007, TASK-0047): the picture of the page's panels is made from a
 * small note or a copy of the note, and then either the open page gets it as its background ("Update this page"), or a new
 * page after it does ("Add an empty page"), or it is only kept in MyStyle/Comic Panels (a template saved by name).
 *
 * "Update this page" changes the background in the note file (TASK-0194; supernote-plugins-common REF-0011, "The note keeps
 * the picture's file unchanged"): the plugin only adds bytes at the end of the file (`note-background.ts`), checks them,
 * has the Supernote read the note again, and only then deletes from the page the lines that are now in the background.
 * Nothing on the page is copied anywhere.
 *
 * The device is passed in (`templateDevice` in supernote.ts is the real one), so __tests__/templateRun.test.ts runs every
 * path on a stand-in. The rules come from template.ts. Every step writes one "template:" line with its time to the device
 * log. Never throws: every ending is a TemplateReport.
 */
import type {Size} from './geometry';
import type {PictureSpec} from './panel-picture';
import {PEN_UNITS_PER_PX} from './pixels';
import {isLandscape, PANELS_LAYER_NAME, WHITE_PEN, isWhiteMarkPart, readTag, type BorderLine, type Layer} from './plan';
import {correctGeometry} from './straightLines';
import {askedAtLeast, drawnWidth} from './whiteGaps';
import {appendMark, backgroundBytes, sameBytes, withTextBlock, START_BYTES, type AppendMark, type ByteReader} from './note-background';
import {
  NOTE_REFUSAL_TEXT,
  MAIN_LAYER_ID,
  TEMPLATE_FOLDER,
  WHITE_TEMPLATE,
  chosenBorders,
  freeTemplateName,
  isOwnItem,
  isPartlyErased,
  pictureCopyPlan,
  templatePicturePath,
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
 * The device calls of a template run. None throws: a refusal or an odd answer comes back as false or null. A call that
 * reads the open note after a change to its file comes after `reload`.
 */
/** What run.json keeps while a run is under way; with `append`, while bytes are being added to the note file. */
export type RunMark = {note: string; page: number; append?: AppendMark};

/**
 * The device calls of a template run. None throws: a refusal or an odd answer comes back as false or null. A call that
 * reads the open note after a change to its file comes after `reload`.
 */
export interface TemplateDevice {
  /** How much ink a picture has, and along each segment [x1, y1, x2, y2] in px; null when it cannot be read. */
  /** Paints `spec` and writes it as a PNG to `png`; `oldPath` is the old background's picture, or ''. */
  paintPicture(png: string, spec: PictureSpec, oldPath: string): Promise<boolean>;
  /** Writes a whole file in place of the one there; false when it could not. */
  writeFile(path: string, data: Uint8Array): Promise<boolean>;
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
  /** The size of a file in bytes; null when the plugin cannot read files in parts (TASK-0151). */
  fileSize(path: string): Promise<number | null>;
  /** `length` bytes of a file from `start`; null when they cannot be read. */
  readRange(path: string, start: number, length: number): Promise<Uint8Array | null>;
  /** The number of a file on the disk (its inode), which a page's template MD5 ends in; null when it cannot be read. */
  fileNumber(path: string): Promise<number | null>;
  /**
   * Adds `data` at the end of a note file, only while it is `length` long and ends in `end`. True when it was added,
   * false when nothing was written because the file is not so, null when the write failed and may have added a part.
   */
  appendToNote(path: string, length: number, end: Uint8Array, data: Uint8Array): Promise<boolean | null>;
  /** Cuts a note file back to `length`, only while it is `size` long and what follows is what was added (`NoteAppend.cut`). */
  cutNote(path: string, length: number, end: Uint8Array, start: Uint8Array, added: number, size: number): Promise<boolean>;
  /** Writes run.json; false when it could not. */
  keepRunMark(mark: RunMark): Promise<boolean>;
  /**
   * Keeps a copy of the note file in the plugin's own folder, under one name that the next run writes over, with the
   * note's path, the page, the date and the size beside it. False when it could not; the last copy then stays.
   */
  keepBackup(notePath: string, page: number): Promise<boolean>;
  /** The note and page on the screen, or null when they cannot be read. */
  openPage(): Promise<{filePath: string; page: number} | null>;
  /** Which layer of the page is open and which are hidden. */
  setLayers(notePath: string, page: number, layers: Layer[]): Promise<boolean>;
  pageCount(notePath: string): Promise<number | null>;
  exists(path: string): Promise<boolean | null>;
  makeDir(path: string): Promise<boolean>;
  listFiles(folder: string): Promise<string[] | null>;
  copyFile(from: string, to: string): Promise<boolean>;
  /** Deletes a file in the plugin's own folder; refuses any other path. */
  deleteFile(path: string): Promise<boolean>;
  fileMd5(path: string): Promise<string | null>;
  clearLayer(notePath: string, page: number, layerId: number): Promise<boolean>;
  /** Takes layers away from a page with what is on them (deleteLayers, TASK-0203). The run asks only for empty ones. */
  deleteLayers(notePath: string, page: number, layerIds: number[]): Promise<boolean>;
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
/** How long a layer change takes to settle. */
export const LAYER_LOAD_MS = 1000;

const LONG_CALLS = ['saveNote', 'elements', 'reload', 'makeTemplatePicture', 'createNote', 'makePicture', 'paintPicture', 'insertPage', 'insertElements', 'removePage', 'copyFile', 'fileMd5', 'clearLayer', 'deleteElements', 'readRange', 'appendToNote', 'cutNote', 'keepBackup', 'writeFile'];
const SHORT_CALLS = ['permit', 'pluginDir', 'layers', 'openPage', 'setLayers', 'jumpToPage', 'pageCount', 'exists', 'makeDir', 'listFiles', 'deleteFile', 'pageTemplateMd5', 'pageTemplateName', 'pageSize', 'insertLayer', 'deleteOpenPageItems', 'deleteLayers', 'fileSize', 'fileNumber', 'keepRunMark'];
/** The calls that write on a note or into MyStyle. After a call ran out of time none of these is made: it may still be running. */
const NO_WRITE_AFTER_TIMEOUT = new Set(['createNote', 'insertPage', 'insertLayer', 'insertElements', 'removePage', 'copyFile', 'makeDir', 'clearLayer', 'deleteElements', 'deleteOpenPageItems', 'deleteLayers', 'appendToNote', 'cutNote', 'keepBackup']);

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
          if (!['openPage', 'exists', 'fileSize', 'readRange'].includes(name)) {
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
/** The old background of a page as the Supernote writes it, for the ink a new picture keeps (TASK-0197). */
export const OLD_PICTURE_FILE = 'template-old.png';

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
 * Supernote's accessors: they are not read (TASK-0192). Whether a copy looks as its original does is what the pictures of
 * the two pages say (`lookDiffers`).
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
const NEAR_FIELDS = new Set(['line points', 'ellipse centre']);

/**
 * What the plugin writes of an item: `copyFields` without the thickness and the box. The Supernote works both out itself,
 * and on the open page it gives them larger while the tablet is held the other way from the note (TASK-0194, seen on a
 * Manta), so an item of that page is not compared by them with the same item of another note file.
 */
function writtenFields(el: DeviceElement, numbers: boolean): CopyField[] {
  return copyFields(el, false, numbers).filter(f => f.name !== 'thickness' && f.name !== 'box');
}

/** `writtenFields` as one text, without the number in the page: what tells the user's border lines in every read. */
const writtenContent = (el: DeviceElement): string => JSON.stringify(writtenFields(el, false).map(f => f.value));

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
 * True when a line in the small note reads like the line it was written from: every field equal, except those of a straight
 * line in `NEAR_FIELDS`, which may differ by 1.
 */
function alikeFields(copy: CopyField[], original: CopyField[], isLine: boolean): boolean {
  // Stops at the first field that differs.
  return original.every((f, i) => alikeField(copy, f, i, isLine));
}

/** The names of the fields that keep a copy from reading like its original (`alikeFields`). */
function unlikeFields(copy: CopyField[], original: CopyField[], isLine: boolean): string[] {
  return original.flatMap((f, i) => (alikeField(copy, f, i, isLine) ? [] : [f.name]));
}

/** True when field `i` of a copy reads like the field `f` of its original. */
function alikeField(copy: CopyField[], f: CopyField, i: number, isLine: boolean): boolean {
  const is = copy[i].value;
  return (
    // The same number, word or nothing needs no text made of it.
    f.value === is ||
    JSON.stringify(f.value) === JSON.stringify(is) ||
    (isLine && NEAR_FIELDS.has(f.name) && within1(f.value, is))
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
 * and the fields that differ from the original with the same kind, layer and number (`fieldsThatDiffer`).
 */
export function contentDiffers(found: DeviceElement[], originals: DeviceElement[], withCounts: boolean, all = true): string | null {
  // The content of each original is made into a text once, and found by it (TASK-0157).
  const places = new Map<string, number>();
  const left = new Set(originals);
  for (const el of originals) {
    const k = copyContent(el, withCounts);
    places.set(k, (places.get(k) ?? 0) + 1);
  }
  const unmatched: DeviceElement[] = [];
  for (const el of found) {
    const k = copyContent(el, withCounts);
    const n = places.get(k) ?? 0;
    const same = n > 0 ? [...left].find(o => copyContent(o, withCounts) === k) : undefined;
    if (same) {
      places.set(k, n - 1);
      left.delete(same);
    } else {
      unmatched.push(el);
    }
  }
  // Words are made only for the items that are named; the others are counted.
  const differs: string[] = [];
  let total = 0;
  for (const el of unmatched) {
    const original = [...left].find(o => copyKey(o) === copyKey(el));
    if (original) {
      left.delete(original);
    }
    if (total++ < DIFFERS_NAMED) {
      differs.push(itemWords(el) + ': ' + (original ? fieldsThatDiffer(el, original, withCounts) : 'no original of that kind, layer and number'));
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
 * How the small note's page differs from the items the picture should hold, or null: as many items, each like one of them
 * in kind and every field the plugin writes (`writtenFields`) but its layer and its number, a straight line within 1 px.
 * With a white mark among them, they must also lie in the order given, or the mark might not cover what it covered.
 */
export function smallNoteDiffers(found: DeviceElement[], wanted: DeviceElement[]): string | null {
  if (found.length !== wanted.length) {
    return found.length + ' items read, ' + wanted.length + ' expected';
  }
  const made = new Map<DeviceElement, CopyField[]>();
  const fields = (el: DeviceElement): CopyField[] => {
    let out = made.get(el);
    if (!out) {
      made.set(el, (out = writtenFields(el, false).filter(f => f.name !== 'layer')));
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

/** How often a page count or a layer change is looked for before the run gives up on it. */
const PAGE_LOOKS = 3;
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

/**
 * An item of the open page with a text box of its own size, when the Supernote gave it `held` times as large
 * (TASK-0194): another note takes what it is sent as it is. Lines and strokes need nothing: the Supernote works their
 * thickness and box out itself.
 */
function atPageSize(el: DeviceElement, held: number): DeviceElement {
  const box = el.textBox as {textRect?: Record<string, number>; fontSize?: number} | null | undefined;
  if (held === 1 || !box?.textRect) {
    return el;
  }
  const textRect = Object.fromEntries(Object.entries(box.textRect).map(([side, v]) => [side, Math.round(v / held)]));
  const size = typeof box.fontSize === 'number' ? {fontSize: box.fontSize / held} : {};
  return copyWith(el, {textBox: copyWith(box, {textRect, ...size})});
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
 * the white marks and this plugin's lines.
 *
 * 1. Save the note. A save that fails stops the run, and nothing changes.
 * 2. Read the page: layers and items. An item that cannot be left out of the picture stops the run (`unreadable`). With
 *    "Add an empty page" the page count, the open page and the pages beside it are read too.
 * 3. The picture. With the page's size known and no partly erased stroke going into it (only a saved template with a
 *    ticked layer can take one), it is made from a small note of one page (`pictureFromSmallNote`). Otherwise, and when a
 *    step of that way fails: copy the note to the plugin's own folder, check the copy holds the page's items, empty in it
 *    every layer that keeps nothing (clearLayerElements) after deleting the other items that do not go in
 *    (deleteElements), and check that exactly the kept items are left. Write the picture of that page to the plugin's own
 *    folder (generateNotePng) and delete the copy, in every path. With `background` 'white' the picture is of a white page
 *    added to the copy instead (`whitePageInCopy`). That page is only in the copy.
 * 4. With Save as template Yes, copy the picture to MyStyle/Comic Panels under a name no file there has, and check its
 *    MD5. Nothing in MyStyle is ever deleted or written over. With No, MyStyle is not touched.
 * 5. Page "No change": done.
 * 6. "Add an empty page": add a page after the open one with the picture, check the page count grew by one, reload, check
 *    the new page shows the picture (its MD5), and show it. When a check fails the new page is removed again, only with
 *    proof, read right before, that it is the page added (TASK-0096, `noProof`). Without that proof no page is removed
 *    and none is named.
 * 7. "Update this page" (`changeBackground`): check the picture has ink on every border that will leave the page; save;
 *    read the end of the note file, its footer and the page's blocks; check the open note and page are still the ones meant;
 *    keep the file's length in run.json; add the new background at the end of the file; read the added bytes back, and cut
 *    them off when they are wrong; reload; check the Supernote names the new picture for the page; delete from the page the
 *    lines that are now in the background, layer by layer, found in a fresh read. These are the only checks
 *    (2026-12-31): the items of the page are not counted and no pictures of the page are compared, since nothing is copied.
 *    Last, the panel layers this leaves empty are taken away (`removeEmptied`, TASK-0203).
 */

/** A text block of the painted picture. */
export type TextBlock = {keyword: string; text: string};
export type TemplateOptions = {
  pick?: PicturePick;
  borders?: BorderLine[];
  /** What Draw paints: the panels as the plugin shows them (`panelPicture`). Every run of a Draw has it; a saved template has `pick`. */
  picture?: PictureSpec;
  /**
   * How much larger the Supernote gives the sizes of the open page than they are (`heldBy`): 1, or `heldFactor` while it is
   * held the other way from the note. A text box of a saved template is sent to the small note at its own size.
   */
  held?: number;
  /** True when nothing leaves the page: the background alone changes (TASK-0200). */
  keepLines?: boolean;
  /**
   * The text that keeps the shapes of the panels without a border, put into the painted picture as a text block
   * (TASK-0211). Nothing of this plugin stays on a layer.
   */
  shapes?: TextBlock;
  /** The panels as painted, in a second text block, so that the next opening need not measure them (TASK-0216). */
  panels?: TextBlock;
};
export async function runTemplate(
  device: TemplateDevice,
  open: OpenPage,
  choices: TemplateChoices,
  panelLayers: readonly number[],
  background: PictureBackground = 'page',
  {pick, borders = [], picture: spec, held: heldBig = 1, keepLines = false, shapes, panels}: TemplateOptions = {},
): Promise<TemplateReport> {
  const timedOut: {call: string | null} = {call: null};
  const dev = limited(device, timedOut);
  const started = dev.now();
  /** True once a page may have been added to the user's note, for the words when the run stops on an error. */
  let pageAdded = false;
  /**
   * The user's own lines that go into the picture, found in the first read of this run and told in every later read by
   * what they hold (`writtenContent`), so one rule chooses the picture and what is deleted.
   */
  const ownLines = new Set<string>();
  const isUserLine = (el: TemplateElement): boolean => el.type === 700 && ownLines.has(writtenContent(el as DeviceElement));
  /**
   * True for an item of the open page that the new picture holds. For a Draw these are the items that leave the page: this
   * plugin's lines on any layer, its white marks, gap lines and shape marks too, and the user's lines that are panel
   * borders. A saved template picks its own.
   */
  const goes: (el: TemplateElement) => boolean = keepLines
    ? () => false
    : pick
    ? (pick.goes as (el: TemplateElement) => boolean)
    : el => isOwnItem(el) || isUserLine(el);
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
  /** Where the part of the run now under way began. */
  let partStart = started;
  /** Says how long the part of the run that just ended took, from the end of the one before (TASK-0192). */
  const part = (name: string): void => {
    const now = dev.now();
    dev.log('template: part "' + name + '": ' + (now - partStart) + ' ms');
    partStart = now;
  };
  const reload = async (why: string): Promise<void> => {
    await step('reloadFile, ' + why, () => dev.reload());
    await dev.wait(TEMPLATE_RELOAD_WAIT_MS);
  };
  /** Files of this run in the plugin's own folder that go at the end. */
  const scratch: string[] = [];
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
  /** The MD5 of the picture the new page is given, in lower case. */
  let pictureMd5: string | null = null;
  /** True when the layers of the page could not be put back as they were after the lines were deleted. */
  let layersLeftChanged = false;
  /** True while the empty layers are taken away: what goes wrong there is not said on the screen (TASK-0203). */
  let emptying = false;
  /** True once the new background is in the note file and the Supernote has shown it. */
  let shown = false;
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
    if (!(e instanceof Stop) && pageAdded) {
      report.newPageLeft = true;
    }
    // Once the background is shown, anything that goes wrong leaves lines on the page, and nothing else.
    const stop = e instanceof Stop ? e : new Stop(shown ? 'lines-left' : 'failed', threw);
    ending = {...report, outcome: stop.outcome, failedStep: stop.step};
  }
  try {
    await dropScratch();
  } catch {
    // a leftover copy is deleted by the next run
  }
  part('the end of the run');
  const done = {...ending, totalMs: dev.now() - started, ...(layersLeftChanged || (!emptying && timedOut.call === 'setLayers') ? {layersNotPutBack: true} : {})};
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
    const layers = await step('read layers', () => dev.layers(note, open.page), v => (v ? v.length + ' layers' : 'failed'));
    // "Add an empty page" and a template saved by name read the two counts of each pen stroke, as before.
    const items = await step('read items', () => dev.elements(note, open.page, pageChoice !== 'update'), itemsSaid);
    if (pluginDir === '' || !layers || !items) {
      throw new Stop('not-read', pluginDir === '' ? 'getPluginDirPath' : !layers ? 'getLayers' : 'getElements');
    }
    if (!pick) {
      const mine = chosenBorders(items, panelLayers, borders);
      if (mine.unsure > 0) {
        throw new Stop('page-changed', 'a border line of your own could not be found again');
      }
      mine.lines.forEach(el => ownLines.add(writtenContent(el)));
      if (mine.lines.length > 0) {
        dev.log('template: ' + mine.lines.length + ' border lines of the user go into the picture');
      }
    }
    // Only a saved template is made from the page's items; Draw paints the plan.
    const copyPlan = pick ? pictureCopyPlan(items, layers, panelLayers, goes) : null;
    if (copyPlan) {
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
    }
    // What tells the open page and the page after it from the page this run adds (TASK-0096): read before the note is
    // touched, and read again before any page is removed.
    if (pageChoice === 'add') {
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
    }

    part('the page read at the start');
    // 3. The picture: for a Draw painted from the plan, for a saved template made by the Supernote from the page's items.
    dev.progress('Making the template picture');
    const picture = templatePicturePath(choices.name, false, pluginDir);
    if (picture === note || !isInFolder(picture, pluginDir)) {
      throw new Stop('no-picture', 'a file of the run would be the note itself');
    }
    if (copyPlan) {
      await pictureOfItems(pluginDir, picture, items, layers, copyPlan);
    } else {
      await paintPicture(pluginDir, picture);
    }

    if (pick?.preview) {
      return {...report, outcome: 'done', picture};
    }

    // 4. Save as template: the picture is copied to MyStyle/Comic Panels under a free name.
    if (save) {
      dev.progress('Saving the template');
      await keepInMyStyle(picture);
    }

    // 5. The page.
    if (pageChoice === 'none') {
      return {...report, outcome: 'done'};
    }
    part('the picture made');
    if (pageChoice === 'update') {
      return changeBackground(pluginDir, picture, items, layers);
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
    // A landscape page only: whether insertNotePage adds a page of the same size and direction there was never seen.
    if (open.size && isLandscape(open.size)) {
      const made = await step('page size of the new page', () => dev.pageSize(note, newPage), v => (v ? v.width + ' x ' + v.height : 'failed'));
      const want = open.size.width + ' x ' + open.size.height;
      const is = made ? made.width + ' x ' + made.height : 'not known';
      dev.log('template: the open page is ' + want + ', the new page ' + is);
      if (is !== want) {
        await takeNewPageAway(newPage, before, []);
        throw new Stop('wrong-background', 'the new page is ' + is + ', not ' + want);
      }
    }

    // The message names the page only when a read right now shows it empty at the place asked for, the pages around it
    // as at the start (TASK-0096, third review).
    const unnamed = await noProof(newPage, before, [], true);
    await step('jumpToPage ' + newPage, () => dev.jumpToPage(newPage));
    return {...report, outcome: 'done', pageNumber: unnamed ? null : newPage + 1};
  }

  // ---- "Update this page" (TASK-0194) --------------------------------------------------------------------------------

  /** True while the Supernote shows the note of this run at `page`. */
  async function shows(page: number): Promise<boolean> {
    const now = await dev.openPage();
    return !!now && now.filePath === note && now.page === page;
  }

  /** The picture of a saved template: from a small note in the plugin's own folder, or else from a copy of the note. */
  async function pictureOfItems(pluginDir: string, picture: string, items: DeviceElement[], layers: Layer[], copyPlan: PictureCopyPlan): Promise<void> {
    const forPicture = items.filter(goes);
    const erased = forPicture.filter(isPartlyErased).length;
    if (erased > 0 && background === 'white') {
      report.refusal = ERASED_NEEDS_BACKGROUND;
      throw new Stop('refused', 'a partly erased stroke and no page template');
    }
    // Only a saved template with a ticked layer can take a partly erased stroke into its picture. A written copy of such a
    // stroke is not drawn, so only the copy of the note file shows it.
    const why = !open.size ? 'the page size is not known' : erased > 0 ? erased + ' partly erased strokes go into the picture' : await pictureFromSmallNote(pluginDir, picture, forPicture, layers, open.size);
    if (why === null) {
      dev.log('template: picture made from a small note');
      return;
    }
    dev.log('template: picture made from a copy of the note: ' + why);
    if (planned.length > 0) {
      report.refusal = PLANNED_LINES_NEED_DRAW;
      throw new Stop('refused', 'planned lines cannot go into a copy of the note');
    }
    await pictureFromNoteCopy(pluginDir, picture, items, layers, copyPlan);
  }

  /**
   * The picture of a Draw (TASK-0197): `spec` painted on a see-through ground of the page's size and written as a PNG.
   * Where the spec keeps ink of the old background, the Supernote writes that background to a file first.
   */
  async function paintPicture(pluginDir: string, picture: string): Promise<void> {
    if (!spec) {
      throw new Stop('no-picture', 'a Draw with no picture to paint');
    }
    dev.log('template: the picture has ' + spec.panels + ' panels and ' + spec.borders + ' borders, ' + spec.width + ' x ' + spec.height);
    let oldPath = '';
    if (spec.old) {
      oldPath = pluginDir + '/' + OLD_PICTURE_FILE;
      scratch.push(oldPath);
      if (!(await step('write the old background to a file', () => dev.makeTemplatePicture(note, open.page, oldPath)))) {
        throw new Stop('no-picture', 'the old background could not be read');
      }
    }
    // Deleted before it is written, so an old picture is never taken for a new one.
    if (await dev.exists(picture)) {
      await dev.deleteFile(picture);
    }
    if (!(await step('paint the picture', () => dev.paintPicture(picture, spec, oldPath))) || (await dev.exists(picture)) !== true) {
      throw new Stop('no-picture', 'the picture was not written');
    }
    // The shapes go in last and so stand first in the picture, where earlier versions have them.
    const blocks = [panels, shapes].filter((b): b is TextBlock => !!b);
    if (blocks.length > 0) {
      // Before the MD5 is taken: the file, its MD5 and the bytes added to the note are the same picture.
      const painted = await dev.fileSize(picture);
      const png = painted === null ? null : await dev.readRange(picture, 0, painted);
      if (!png || !(await step('keep the shapes in the picture', () => dev.writeFile(picture, blocks.reduce((p, b) => withTextBlock(p, b.keyword, b.text), png))))) {
        throw new Stop('no-picture', 'the texts of the shapes and the panels could not be put into the picture');
      }
    }
  }

  /** The note file, read in parts; null when the plugin cannot do that. */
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
   * Gives the open page the picture as its background by adding to the end of the note file, then deletes from the page
   * the lines that the picture holds. Nothing before the reload changes what the Supernote shows.
   */
  async function changeBackground(pluginDir: string, picture: string, items: DeviceElement[], layers: Layer[]): Promise<TemplateReport> {
    report.pageNumber = open.page + 1;
    dev.progress('Backing up the note');
    if (!(await step('save note before the backup', () => dev.saveNote()))) {
      throw new Stop('not-saved', 'saveCurrentNote');
    }
    part('the note saved');
    if (!(await step('back up the note', () => dev.keepBackup(note, open.page)))) {
      throw new Stop('no-backup', 'the note could not be backed up');
    }
    part('the note backed up');

    dev.progress('Changing the background');
    const size = open.size ?? (await step('page size', () => dev.pageSize(note, open.page), v => (v ? v.width + ' x ' + v.height : 'failed')));
    const md5 = (await dev.fileMd5(picture))?.toLowerCase() ?? null;
    const inode = await dev.fileNumber(picture);
    const length = await dev.fileSize(picture);
    const png = length === null ? null : await dev.readRange(picture, 0, length);
    if (!size || !md5 || inode === null || !png) {
      throw new Stop('not-changed', 'the page size or the picture could not be read');
    }
    const file = await noteReader();
    if (!file) {
      throw new Stop('not-changed', 'the note file cannot be read');
    }
    const name = 'user_' + fileNameOf(picture).replace(/\.png$/i, '');
    const added = await backgroundBytes(file, open.page, size, {name, md5: md5 + '_' + inode, png});
    if (added.kind === 'refused') {
      report.refusal = NOTE_REFUSAL_TEXT;
      throw new Stop('refused', added.why);
    }
    const mark = appendMark(added);
    const unmark = async (): Promise<void> => {
      report.appendPending = !(await dev.keepRunMark({note, page: open.page}));
    };
    if (!(await step('keep the length of the note in run.json', () => dev.keepRunMark({note, page: open.page, append: mark})))) {
      throw new Stop('not-changed', 'run.json could not be written');
    }
    report.appendPending = true;
    if (!(await shows(open.page))) {
      await unmark();
      throw new Stop('page-changed', 'another page or note is open');
    }
    let wrote: boolean | null = null;
    try {
      wrote = await step(
        'add ' + added.bytes.length + ' bytes to the note file of ' + added.length,
        () => dev.appendToNote(note, added.length, added.end, added.bytes),
        v => (v ? 'ok' : v === false ? 'the file is not as it was read' : 'failed'),
      );
    } catch (e) {
      dev.log('template: appendToNote: threw: ' + (e instanceof Error ? e.message : String(e)));
    }
    if (wrote === false) {
      await unmark();
      throw new Stop('page-changed', 'the note file changed while the background was made');
    }
    const now = await dev.fileSize(note);
    const back = now !== null && now >= added.length + added.bytes.length ? await dev.readRange(note, added.length, added.bytes.length) : null;
    if (wrote !== true || !back || !sameBytes(back, added.bytes)) {
      dev.log('template: the added bytes were not read back; the note file is ' + now + ' bytes long');
      // After a call that gave no answer the write may still be running: the next opening looks at the file.
      if (timedOut.call === null) {
        if (now !== null && now > added.length) {
          await step('cut the note file back to ' + added.length, () => dev.cutNote(note, added.length, added.end, added.bytes.subarray(0, START_BYTES), added.bytes.length, now));
        }
        if ((await dev.fileSize(note)) === added.length) {
          await unmark();
        } else {
          // A save of the note app ends the file in a footer again, whatever lies before it.
          await step('save note after a cut that was not made', () => dev.saveNote());
        }
      }
      throw new Stop('not-changed', 'the added bytes were not read back');
    }
    await unmark();

    if (!(await step('reloadFile, after the new background', () => dev.reload()))) {
      throw new Stop('not-shown', 'reloadFile');
    }
    await dev.wait(TEMPLATE_RELOAD_WAIT_MS);
    const there = await readMd5(note, open.page, 'page template after the reload');
    if (there !== md5) {
      dev.log('template: the picture has MD5 ' + md5 + ', the page names ' + there);
      throw new Stop('not-shown', 'the Supernote does not name the new picture for this page');
    }
    shown = true;
    part('the background changed');
    await deleteLines(items, layers);
    part('the lines deleted');
    // A saved template picks its own items, and "Replace" keeps its layer, which holds the panels.
    if (!pick && !keepLines) {
      await removeEmptied(items, layers);
    }
    return {...report, outcome: 'done'};
  }

  /**
   * Takes away the panel layers this Draw leaves empty: a layer it took this plugin's lines off, or the plugin's own
   * "Panels" (TASK-0203). A layer goes only when a fresh read lists nothing at all on it, of any kind, and it is shown;
   * Main Layer and the Background Layer never go. It is the last step of the Draw and never fails it: when anything is
   * unsure the layer stays, and the device log says why.
   */
  async function removeEmptied(items: DeviceElement[], layers: Layer[]): Promise<void> {
    const mine = new Set(items.filter(el => goes(el) && isOwnItem(el)).map(el => el.layerNum));
    const asked = new Set(layers.filter(l => l.layerId > MAIN_LAYER_ID && (mine.has(l.layerId) || l.name === PANELS_LAYER_NAME)).map(l => l.layerId));
    if (asked.size === 0) {
      return;
    }
    emptying = true;
    const listed = (list: Layer[]): string => list.map(l => l.layerId + ' "' + l.name + '"' + (l.isCurrentLayer ? ' open' : '') + (l.isVisible === false ? ' hidden' : '')).join(', ');
    const keep = (why: string): void => dev.log('template: the empty layers stay: ' + why);
    /** The layers of the page and those of them that can go, as read now; null, with the reason logged, when not sure. */
    const look = async (): Promise<{now: Layer[]; empty: number[]} | null> => {
      const now = await dev.layers(note, open.page);
      const fresh = now && (await readItems(note, open.page, 'read the page, for the empty layers'));
      if (!now || !fresh) {
        keep('the page could not be read');
        return null;
      }
      // An item that does not say its layer could be on any of them.
      if (fresh.some(el => typeof el?.layerNum !== 'number')) {
        keep('an item does not say its layer');
        return null;
      }
      const used = new Set(fresh.map(el => el.layerNum));
      const empty = now.filter(l => asked.has(l.layerId) && l.isVisible !== false && !used.has(l.layerId)).map(l => l.layerId);
      return {now, empty};
    };
    try {
      if (!(await dev.saveNote())) {
        keep('the note could not be saved');
        return;
      }
      let seen = await look();
      if (!seen) {
        return;
      }
      const openOne = seen.now.find(l => l.isCurrentLayer && seen!.empty.includes(l.layerId));
      if (openOne) {
        // Another layer is opened first: Main Layer where it is shown.
        const others = seen.now.filter(l => l.layerId >= 0 && l.isVisible !== false && !seen!.empty.includes(l.layerId));
        const other = others.find(l => l.layerId === MAIN_LAYER_ID) ?? others[0];
        const shownNow = seen.now;
        if (!other || !(await shows(open.page)) || !(await setLayers(other.layerId, l => shownNow.find(o => o.layerId === l.layerId)?.isVisible !== false))) {
          keep('layer ' + openOne.layerId + ' is open and no other layer could be opened');
          return;
        }
        seen = await look();
        if (!seen) {
          return;
        }
      }
      const {now, empty} = seen;
      if (empty.length === 0) {
        keep('none of ' + [...asked].join(', ') + ' is shown and empty');
        return;
      }
      if (now.some(l => l.isCurrentLayer && empty.includes(l.layerId)) || !(await shows(open.page))) {
        keep('layer ' + empty.join(', ') + ' is open, or another page is shown');
        return;
      }
      dev.log('template: layers before: ' + listed(now));
      if (!(await step('deleteLayers ' + empty.join(', '), () => dev.deleteLayers(note, open.page, empty)))) {
        keep('the Supernote did not delete them');
      } else {
        // The open note still has the old list of layers, and its next save would write it back.
        await reload('after the empty layers');
      }
      const after = await dev.layers(note, open.page);
      dev.log('template: layers after: ' + (after ? listed(after) : 'not read'));
    } catch (e) {
      keep('threw: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      part('the empty layers');
    }
  }

  /** Sets the open layer and which layers are visible, and reads that back. The background layer is left out: the Supernote refuses it. */
  async function setLayers(openId: number, visible: (l: Layer) => boolean): Promise<boolean> {
    const now = await dev.layers(note, open.page);
    // A layer the read does not list cannot be made the open one: nothing may then go on whatever layer is open.
    if (!now || !now.some(l => l.layerId === openId)) {
      return false;
    }
    const list = now.filter(l => l.layerId >= 0).map(l => ({...l, isCurrentLayer: l.layerId === openId, isVisible: visible(l)}));
    const same = (layers: Layer[]): boolean =>
      list.every(want => {
        const is = layers.find(l => l.layerId === want.layerId);
        return !!is && !!is.isCurrentLayer === want.isCurrentLayer && (is.isVisible !== false) === want.isVisible;
      });
    if (same(now)) {
      return true;
    }
    // modifyLayers writes the file, so what is on the screen only is saved first.
    if (!(await dev.saveNote()) || !(await step('modifyLayers, open ' + openId, () => dev.setLayers(note, open.page, list)))) {
      return false;
    }
    for (let look = 1; look <= PAGE_LOOKS; look++) {
      await dev.wait(LAYER_LOAD_MS);
      const after = await dev.layers(note, open.page);
      if (after && same(after)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Deletes from the open page the lines the background now holds: this plugin's lines and the user's lines that are panel
   * borders, found in a fresh read right before each layer's delete, since a delete can change the numbers. The delete is
   * the one that keeps the hidden originals of partly erased strokes (supernote-plugins-common REF-0016). Throws
   * 'lines-left' when not all of them could be deleted.
   */
  async function deleteLines(items: DeviceElement[], layers: Layer[]): Promise<void> {
    const leaving = items.filter(goes);
    const ids = [...new Set(leaving.map(el => el.layerNum as number))];
    if (ids.length === 0) {
      return;
    }
    dev.progress('Taking the lines off the page');
    const openWas = layers.find(l => l.isCurrentLayer)?.layerId ?? MAIN_LAYER_ID;
    const visibleWas = (l: Layer): boolean => (layers.find(o => o.layerId === l.layerId) ?? l).isVisible !== false;
    const why: string[] = [];
    let changed = false;
    try {
      for (const layerId of ids) {
        if (!(await shows(open.page))) {
          why.push('another page was shown');
          break;
        }
        changed = true;
        if (!(await setLayers(layerId, l => l.layerId === layerId || visibleWas(l)))) {
          why.push('layer ' + layerId + ' could not be opened');
          continue;
        }
        const fresh = (await dev.saveNote()) ? await readItems(note, open.page, 'read the page, for the lines of layer ' + layerId) : null;
        if (!fresh) {
          why.push('the page could not be read');
          continue;
        }
        const mine = fresh.filter(el => el.layerNum === layerId && goes(el) && typeof el.numInPage === 'number');
        const expected = leaving.filter(el => el.layerNum === layerId).length;
        if (mine.length < expected) {
          why.push('only ' + mine.length + ' of ' + expected + ' lines were found on layer ' + layerId);
        }
        if (mine.length === 0) {
          continue;
        }
        if (!(await shows(open.page))) {
          why.push('another page was shown');
          break;
        }
        const nums = mine.map(el => el.numInPage as number).sort((a, b) => a - b);
        if (!(await step('deletePageElements ' + nums.length + ' on layer ' + layerId, () => dev.deleteOpenPageItems(open.page, layerId, nums)))) {
          why.push('the lines could not be deleted from layer ' + layerId);
        }
      }
      if (!(await dev.saveNote())) {
        dev.log('template: the note could not be saved after the lines were deleted');
      }
    } finally {
      if (changed) {
        const back = await setLayers(openWas, visibleWas).catch(() => false);
        if (!back) {
          layersLeftChanged = true;
          dev.log('template: the layers of the page were not put back as they were');
        }
      }
    }
    if (why.length > 0) {
      throw new Stop('lines-left', why.join('; '));
    }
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
        // The picked items may be pen strokes, so the page is read again for them.
        const fresh = wanted.length > 0 ? await step('read items for the picture', () => dev.elements(note, open.page, false), itemsSaid) : [];
        const byKey = new Map((fresh ?? []).map(el => [copyKey(el), el]));
        // Lowest layer first (getLayers lists the top one first), then as listed: white marks still cover what they covered.
        const stacked = stackOrder(layers, wanted);
        // The small note is compared by number, so numbers that run against the list are sent anew.
        const against = wanted.some((el, i) => i > 0 && (el.numInPage as number) < (wanted[i - 1].numInPage as number));
        const inOrder = [...wanted].sort(stacked);
        const send: DeviceElement[] = [];
        for (const item of inOrder) {
          const read = byKey.get(copyKey(item));
          if (!read || copyContent(read, false) !== copyContent(item, false)) {
            return 'the items for the picture did not read the same again';
          }
          const el = atPageSize(read, heldBig);
          el.pageNum = 0;
          el.layerNum = MAIN_LAYER_ID;
          // The number in the page is the drawing order, and a copy keeps it, so it says the order wanted.
          if (against) {
            el.numInPage = send.length + 1;
          }
          const asSent = wider(el);
          el.geometry = correctGeometry(asSent.geometry, size);
          if (asSent !== el && typeof el.thickness === 'number') {
            // The thickness of the narrower mark is not sent along with the wider width.
            el.thickness = asSent.thickness;
          }
          send.push(el);
        }
        const [kept, added] = [inOrder.map(el => wider(atPageSize(el, heldBig))), planned.map(wider)];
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
    // The copy is matched to the page item by item, by kind, layer and number only: copyFile made it, and its reads are not
    // larger when those of the open page are (TASK-0194). The uuid is new with every read (TASK-0096).
    if (inCopy.length !== items.length || !onlyCopiesOf(inCopy, items, true)) {
      const how = itemsCompared(items, inCopy);
      dev.log('template: the copy does not hold the page: ' + how);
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
    // Copy is compared with copy from here on.
    const keptItems = inCopy.filter(goes);
    if (!left) {
      throw new Stop('no-picture', 'the copy could not be read again');
    }
    if (left.length !== copyPlan.kept || !left.every(goes) || !sameItemsRenumbered(keptItems, left)) {
      const how = itemsCompared(keptItems, left, false) + (left.every(goes) ? '' : ', some not for the picture');
      dev.log('template: the copy holds other items than the picture keeps: ' + how + '; ' + (contentDiffers(left, keptItems, false) ?? 'the same items'));
      throw new Stop('no-picture', 'the copy holds other items than the picture keeps: ' + how);
    }
    const white = background === 'white' ? await whitePageInCopy(copyPath, left, layers) : null;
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
  async function readsAs(at: number, was: PageRead, exact: boolean, what: string, read?: DeviceElement[]): Promise<string | null> {
    const now = read ?? (await readItems(note, at, 'read ' + what + ', for the proof'));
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
    if (pictureMd5 && md5 === pictureMd5 && onlyCopiesOf(items, handed, false, false) && contentDiffers(items, handed, false, false) === null) {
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
    const unlike = contentDiffers(there, handed, false, exact);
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
  async function noProof(newPage: number, before: number, handed: DeviceElement[], exact: boolean, openRead?: DeviceElement[]): Promise<NoProof | null> {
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
    if (await readsAs(open.page, start, exact, 'the open page', openRead)) {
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
    return there && onlyCopiesOf(there, handed, false, false) && contentDiffers(there, handed, false, false) === null ? newPage + 1 : null;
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
