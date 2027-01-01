/**
 * Thin wrappers around sn-plugin-lib. Every call to the device lives here; the rules and the sentences are in plan.ts,
 * layouts.ts and clear.ts.
 */
import {Inflate} from 'pako';
import {Dimensions, NativeModules, Vibration} from 'react-native';
import {readRunMarkText, writeRunMarkText} from './supernote-settings';
import {BACKUP_FILE} from './backup';
export {readSettingsText, writeSettingsText} from './supernote-settings';
import {FileUtils, NativeUIUtils, PluginCommAPI, PluginFileAPI, PluginManager, PluginNoteAPI} from 'sn-plugin-lib';
import {headingNumbers, recountClears, toItem, type Item, type RawElement} from './clear';
import type {Margins} from './layouts';
import {EMPTY_PAGE_MARGIN, clearPanels, plannedClears, plannedLines, removedPageLines, type PageLines, type PlannedChange} from './edits';
import type {Point, Rect, Size} from './geometry';
import {tagMarkOf, type ReadElement} from './panels';
import type {PictureSpec} from './panel-picture';
import {SHAPE_MARK_EVERY_PART, SHAPE_MARK_PART, SHAPE_MARK_POINTS, freshShapeMark, nextShapeMark, readShapeMark, shapeMarkLasso, type Marked} from './shapeMark';
import type {KeptShape} from './edits';
import {inkPixelsFromBits, inkPixelsFromGrid, withGreys, type InkPixels} from './inkPixels';
import {CELL, PEN_UNITS_PER_PX, inkMapRows, parsePng, templateWalls, unpackInkBits, type CellGrid} from './pixels';
import {decodeBase64} from './note-file';
import {REBUILD_PROBLEMS, runRebuild, type DeviceStroke, type ListName, type OpenNoteFile, type RebuildAsk, type RebuildDevice, type RebuildReport} from './rebuild-run';
import {goesInSave, saveBackground, type SaveTicks} from './savePicture';
import {encodeBase64, stickerInkStart} from './sticker-file';
import {backgroundTexts, brokenOff, fromHex, noteRefusal, noteVersion, NOTE_VERSION, type AppendMark, type ByteReader} from './note-background';
import {MAIN_LAYER_ID, type PictureBackground, type TemplateChoices, type TemplateElement, type TemplateReport} from './template';
import {deleteHalfSaved, isTemplateFile, type TemplateFilesDevice} from './templates-run';
import {isInFolder, runTemplate, type TextBlock, type DeviceElement, type TemplateDevice} from './template-run';
import {
  CANCEL_WORD,
  CLEARS_CHANGED_MESSAGE,
  AWAKE_RELEASED_LINE,
  BORDER_PEN_COLOR,
  HOLD_CHECK_MS,
  INSERT_SECONDS_PER_LINE,
  LASSO_CLOSED,
  LASSO_TRIES,
  LASSO_WAIT_MS,
  LAYER_LOAD_MS,
  LAYER_NOT_MADE_MESSAGE,
  LOG_PREFIX,
  NOTES_ONLY_MESSAGE,
  PEN_WIDTH_MIN,
  PLACE_SECONDS,
  PROGRESS_BLOCKS,
  READ_BACK_TRIES,
  READ_BACK_WAIT_MS,
  RECOGNITION_NOTE_ERROR_CODE,
  SETTLE_MS,
  STICKER_FILE,
  STICKER_LAYER,
  STICKER_TRIES,
  TEMPLATE_SIZE_MESSAGE,
  TEMPLATE_UNREADABLE_MESSAGE,
  WHITE_PEN,
  GAP_LINE_PART,
  isGapPart,
  isWhiteMarkPart,
  asksAgain,
  awakeAskedLine,
  awakeFailedLine,
  awakeReleaseFailedLine,
  boundsOf,
  boxFor,
  isLandscape,
  stickerShift,
  boxMovedBack,
  drawRouteLine,
  type Turned,
  holdPattern,
  isNoteFile,
  isOwnMark,
  liesOff,
  placeLogLine,
  holdMs,
  findOwnLine,
  isShapeMark,
  layerProblem,
  lassoBox,
  lassoKeepOut,
  lassoVerdict,
  newDrawingId,
  oldLinesLasso,
  lassoSureToHold,
  whiteReachesPast,
  WHITE_PAST_PX,
  ownElementLogLine,
  pickableLayers,
  placement,
  placementLine,
  stickerSize,
  heldOtherWay,
  heldBy,
  heldFactor,
  scaledElements,
  drawnSize,
  holdsSent,
  largerRect,
  shrunkShare,
  fullSizeRect,
  inPageUnits,
  wrongSize,
  readShare,
  type StickerSize,
  SHIFT_AGREE_PX,
  plannedLineLogLine,
  readTag,
  resolveLayerChoice,
  sameBox,
  takenLineLogLine,
  templateWallsLine,
  writeTag,
  type DrawPlanReport,
  type DrawStage,
  type FoundOldLine,
  type KeepOutElement,
  type Layer,
  type LayerChoice,
  type LayerElement,
  type BorderLine,
  type ListedElement,
  type OldLinesKept,
  type UndoWay,
  landingProblem,
  type AcrossChoice,
} from './plan';
import type {CoverLine} from './coverLines';
import type {Replacement} from './panel-lines';
import {coverWork, isOwnLayer, layerLines, whiteAfresh, whiteKeeper, whiteWork, type LayerLine, type PageItem, type WhiteRequest, type WhiteWork} from './drawWhite';
import {correctPoint} from './straightLines';
import {drawnWidth} from './whiteGaps';

/** Pen colours the SDK accepts. */
export const PEN_COLOR = {black: 0, darkGray: 157, lightGray: 201, white: WHITE_PEN} as const;
/** 10 is the technical (fineliner) pen. */
export const PEN_TYPE_TECHNICAL = 10;

type ApiResponse<T> = {success: boolean; result?: T; error?: {code?: number; message?: string}};

export type PageInfo = {filePath: string; page: number; size: Size};

/** Permission names; each must also be listed under "uses-permissions" in PluginConfig.json. */
export const FILE_READ = 'plugin.permission.FILE:READ';
export const FILE_WRITE = 'plugin.permission.FILE:WRITE';
/** Asked before a saved template is deleted or renamed; without it the Supernote closes the plugin on a delete (REF-0019). */
export const FILE_DELETE = 'plugin.permission.FILE:DELETE';

const WHY: Record<string, string> = {
  [FILE_READ]: 'Comic Panels reads the page size, the layers, the drawing and the selection of the open note.',
  [FILE_WRITE]: 'Comic Panels adds panel borders to the open note and removes drawing from it when you ask.',
  [FILE_DELETE]: 'Comic Panels deletes or renames a saved template when you ask.',
};

/** Writes one line to the device log with the plugin's prefix. */
function logLine(text: string): void {
  console.log(LOG_PREFIX + ' ' + text);
}

/**
 * Logs what the device answered, for the log only. The screen never shows the device's own error text; it shows a plain
 * sentence from plan.ts.
 */
function logFailure(label: string, res: ApiResponse<unknown> | null | undefined): void {
  logLine(label + ' failed: ' + describeError(res));
}

/**
 * Makes sure the plugin holds a permission. The firmware refuses read calls (error 1503) and write calls (1501) until
 * the plugin has it. If it is missing, this shows the device's "Don't allow / Allow this time only / Always allow"
 * dialog; 1 and 2 grant it, 0 and -1 (cancelled) do not. "Allow this time only" ends when the plugin closes, so this
 * runs before every use, as Supernote's permission guide recommends.
 */
export async function ensurePermission(permission: string): Promise<void> {
  const has = (await PluginManager.hasPermission(permission)) as number;
  if (has > 0) {
    return;
  }
  const choice = (await PluginManager.requestPermission(permission, WHY[permission])) as number;
  if (!(choice > 0)) {
    throw new Error(`Permission ${permission} was not granted.`);
  }
}

/** Reads the open file, its current page and that page's size in pixels. */
export async function readCurrentPage(): Promise<PageInfo> {
  await ensurePermission(FILE_READ);
  const pathRes = (await PluginCommAPI.getCurrentFilePath()) as ApiResponse<string>;
  if (!pathRes?.success || !pathRes.result) {
    logFailure('getCurrentFilePath', pathRes);
    throw new Error('The Supernote did not say which note is open.');
  }
  const pageRes = (await PluginCommAPI.getCurrentPageNum()) as ApiResponse<number>;
  if (!pageRes?.success || typeof pageRes.result !== 'number') {
    logFailure('getCurrentPageNum', pageRes);
    throw new Error('The Supernote did not say which page is open.');
  }
  const sizeRes = (await PluginFileAPI.getPageSize(pathRes.result, pageRes.result)) as ApiResponse<Size>;
  if (!sizeRes?.success || !sizeRes.result) {
    logFailure('getPageSize', sizeRes);
    throw new Error('The Supernote did not say how big the page is.');
  }
  return {filePath: pathRes.result, page: pageRes.result, size: sizeRes.result};
}

/**
 * Runs one step of a draw and writes how long it took to the device log (logcat, tag ReactNativeJS, prefix CPTIME), so a
 * slow draw can be traced over USB.
 */
export async function timed<T>(label: string, run: () => Promise<T>): Promise<T> {
  const t = Date.now();
  try {
    return await run();
  } finally {
    console.log(LOG_PREFIX + ' ' + label + ' ' + (Date.now() - t) + ' ms');
  }
}


/** Closes the plugin's screen. */
export async function closeScreen(): Promise<void> {
  await PluginManager.closePluginView();
}

/** Opens the plugin's screen again after it was closed; false when the Supernote does not. */
export async function showScreen(): Promise<boolean> {
  try {
    return (await PluginManager.showPluginView()) === true;
  } catch (e) {
    logLine('showPluginView: threw: ' + messageOf(e));
    return false;
  }
}

/**
 * The Supernote's own dialog over the note after a Draw that did not finish (TASK-0144): true for the word at the right,
 * false for the one at the left, null when the dialog could not be shown.
 */
export async function askUnfinished(text: string, close: string, openAgain: string): Promise<boolean | null> {
  const answer = await bareCall('draw: showRattaDialog', () => NativeUIUtils.showRattaDialog(text, close, openAgain, false));
  return typeof answer === 'boolean' ? answer : null;
}

/** Who hears about each step of a draw: the screen, to show what is happening. */
type ProgressListener = (stage: DrawStage, label: string, fraction?: number, expectedSeconds?: number) => void;
let progressListener: ProgressListener | null = null;

/** Sets the one listener for draw progress; null removes it. */
export function setProgressListener(listener: ProgressListener | null): void {
  progressListener = listener;
}

/**
 * Tells the screen the step that runs now (`stage`, for its place in the whole draw, and `label`, the words shown): with
 * the share of the step done (0 to 1) when the plugin can see it, and with how long the step usually takes, so the
 * screen can fill the bar by time.
 */
function say(stage: DrawStage, label: string, fraction?: number, expectedSeconds?: number): void {
  progressListener?.(stage, label, fraction, expectedSeconds);
}

// ---- Keeping the tablet awake during a draw ---------------------------------------------------------------------------

/** The message of a thrown value. */
function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/**
 * Asks the tablet's vibration service to play a pattern that waits `ms` and then vibrates 1 ms; the service holds the
 * tablet awake while the pattern plays. Gives true when the call did not throw. Never throws: the host may
 * not offer the vibration module, and a failure here must not fail the draw.
 */
function askToStayAwake(ms: number): boolean {
  try {
    Vibration.vibrate(holdPattern(ms));
  } catch (e) {
    console.log(awakeFailedLine(messageOf(e)));
    return false;
  }
  console.log(awakeAskedLine(ms));
  return true;
}

/** Stops the pattern, so the tablet may sleep again. Never throws. */
function letTabletSleep(): void {
  try {
    Vibration.cancel();
  } catch (e) {
    console.log(awakeReleaseFailedLine(messageOf(e)));
    return;
  }
  console.log(AWAKE_RELEASED_LINE);
}

/**
 * Runs a draw with the tablet held awake, so it does not stand still while the tablet sleeps. Call it before
 * the draw's first device call. It asks the vibration service for a pattern of `holdForMs`, checks every HOLD_CHECK_MS
 * and asks again when less than HOLD_REARM_MS of the pattern is left (asksAgain), and stops the pattern when `run`
 * ends, also when it throws. A failed request is logged and the draw goes on without a hold.
 */
export async function whileAwake<T>(holdForMs: number, run: () => Promise<T>): Promise<T> {
  /** When the pattern playing now ends; null when no request is in force. */
  let heldUntil: number | null = null;
  /** True once the vibration service took a request during this draw, so the pattern is stopped at the end. */
  let everHeld = false;
  const ask = (now: number): void => {
    if (askToStayAwake(holdForMs)) {
      heldUntil = now + holdForMs;
      everHeld = true;
    } else {
      heldUntil = null;
    }
  };
  ask(Date.now());
  const timer = setInterval(() => {
    const now = Date.now();
    if (heldUntil !== null && asksAgain(heldUntil, now)) {
      ask(now);
    }
  }, HOLD_CHECK_MS);
  try {
    return await run();
  } finally {
    clearInterval(timer);
    if (everHeld) {
      letTabletSleep();
    }
  }
}

/** Lets the screen redraw during long plugin work. */
const letScreenUpdate = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/** The share of the template's decode time spent unpacking the picture; the row unfilter takes the rest. Measured on the device: unpack 11.8 s, unfilter 14.1 s. */
const UNPACK_SHARE = 0.45;

/**
 * PNG bytes to an ink map, like `inkMapFromPng`, but in parts: it unpacks 64 KB at a time and unfilters 64 rows at a
 * time, telling the screen the share done after each part and letting it redraw. Before, the decode held the plugin
 * for about 22 s with the screen frozen.
 */
async function decodeTemplate(png: Uint8Array, label: string, cell: number = CELL): Promise<CellGrid & {width: number; height: number}> {
  const info = parsePng(png);
  const t0 = Date.now();
  const unpack = new Inflate();
  let shown = -1;
  const part = 8 * 1024;
  const total = info.idat.length;
  for (let at = 0; at < total || at === 0; at += part) {
    const end = Math.min(at + part, total);
    unpack.push(info.idat.subarray(at, end), end >= total);
    if (unpack.err) {
      throw new Error('Could not unpack the template picture: ' + unpack.msg);
    }
    const share = total > 0 ? (UNPACK_SHARE * end) / total : UNPACK_SHARE;
    if (Math.floor(share * PROGRESS_BLOCKS) !== shown) {
      shown = Math.floor(share * PROGRESS_BLOCKS);
      say('template', label, share, 26);
      await letScreenUpdate();
    }
    if (total === 0) {
      break;
    }
  }
  const t1 = Date.now();
  const rows = inkMapRows(unpack.result, info.width, info.height, cell);
  let step = rows.next();
  while (!step.done) {
    // The screen redraws only when another block fills: each redraw costs time and an e-ink refresh.
    const share = UNPACK_SHARE + (1 - UNPACK_SHARE) * step.value;
    if (Math.floor(share * PROGRESS_BLOCKS) !== shown) {
      shown = Math.floor(share * PROGRESS_BLOCKS);
      say('template', label, share, 26);
      await letScreenUpdate();
    }
    step = rows.next();
  }
  console.log(LOG_PREFIX + ' panel: template unpack ' + (t1 - t0) + ' ms, unfilter ' + (Date.now() - t1) + ' ms');
  return {...step.value, width: info.width, height: info.height};
}

/** The template step's label on the screen. */
export const TEMPLATE_STEP = 'Reading the template';


export type TemplateTimings = {cached: boolean; generateMs: number; readMs: number; decodeMs: number; strokesMs: number | null; strokeCount: number | null};

/** Saves the open note, so file calls see what is on the page. Stops with a plain sentence when the save fails. */
export async function saveNote(): Promise<void> {
  const saved = (await PluginNoteAPI.saveCurrentNote()) as ApiResponse<boolean>;
  if (!saved?.success || saved.result === false) {
    logFailure('saveCurrentNote', saved);
    throw new Error('Could not save the note first, so nothing was changed.');
  }
}

/**
 * The page's layers, background included, for the layer row. Saves the note first so the file matches the screen; a failed
 * save does not stop the read. `saved` true skips that save: the opening saved the note just before, and the user cannot
 * change the note while the plugin's screen is open (TASK-0092). A real-time recognition note answers with error 804 and
 * has no layers: the list is empty.
 */
export async function readLayers(page: PageInfo, saved: boolean = false): Promise<Layer[] | null> {
  if (!isNoteFile(page.filePath)) {
    return null;
  }
  if (!saved) {
    try {
      await saveNote();
    } catch {
      // read what the file holds
    }
  }
  const res = (await PluginFileAPI.getLayers(page.filePath, page.page)) as ApiResponse<Layer[]>;
  if (isRecognitionNote(res)) {
    return [];
  }
  if (!res?.success || !Array.isArray(res.result)) {
    logFailure('getLayers', res);
    throw new Error('The Supernote did not list the layers of this page.');
  }
  return res.result;
}

/** The lasso box, in page pixels, or null when the box cannot be read (nothing is lassoed). */
export async function readLassoBox(): Promise<Rect | null> {
  await ensurePermission(FILE_READ);
  const res = (await PluginCommAPI.getLassoRect()) as unknown as ApiResponse<Record<string, unknown>>;
  logLine('lasso rect: ' + JSON.stringify(res));
  return res?.success ? lassoBox(res.result as Record<string, unknown>) : null;
}

/** The straight-line geometry the SDK takes for an element; a curve has many points. */
function lineGeometry(points: Point[], style: {penColor: number; penWidth: number}) {
  return {
    showLassoAfterInsert: false,
    penColor: style.penColor,
    penType: PEN_TYPE_TECHNICAL,
    penWidth: style.penWidth,
    type: 'straightLine',
    points,
    ellipseCenterPoint: null,
    ellipseMajorAxisRadius: 0,
    ellipseMinorAxisRadius: 0,
    ellipseAngle: 0,
  };
}

/**
 * Builds one element per line, each tagged with the drawing id and its part in `userData`. `createElement` answers
 * {success, result: Element}; the element is the result.
 */
export async function makeElements(
  lines: ElementLine[],
  pageNum: number,
  layerId: number,
  style: {penColor: number; penWidth: number},
  drawingId: string,
): Promise<Record<string, unknown>[]> {
  const elements: Record<string, unknown>[] = [];
  for (const line of lines) {
    const created = (await PluginCommAPI.createElement(700)) as ApiResponse<Record<string, unknown>>;
    if (!created?.success || !created.result) {
      logFailure('createElement', created);
      throw new Error('The Supernote would not make a line, so nothing was drawn.');
    }
    const el = created.result;
    el.pageNum = pageNum;
    el.layerNum = layerId;
    el.geometry = lineGeometry(line.points, {penColor: line.penColor ?? style.penColor, penWidth: line.penWidth ?? style.penWidth});
    el.userData = writeTag(drawingId, line.part) + (line.settings ? '|' + line.settings : '');
    elements.push(el);
  }
  return elements;
}

/**
 * The straight lines of one drawing: the part names the panel (`p1`, `p2`…) or the line (`b1`, `w1`…) and goes into the
 * tag. A line's own `penColor` and `penWidth` (pen units) win over the style given to `makeElements`.
 */
export type ElementLine = {part: string; points: Point[]; penColor?: number; penWidth?: number; settings?: string};

/** The page's elements as the device lists them. Never throws the device's own text: it goes to the log. */
async function listElements(page: PageInfo, save: boolean): Promise<Record<string, any>[]> {
  if (save) {
    await timed('page: save note', () => saveNote());
  }
  const listed = (await logged<Record<string, any>[]>('page: getElements', () => PluginFileAPI.getElements(page.page, page.filePath))) as ApiResponse<Record<string, any>[]>;
  if (!listed?.success || !Array.isArray(listed.result)) {
    logFailure('getElements', listed);
    throw new Error('The Supernote did not list what is on the page.');
  }
  return listed.result;
}

const lightElement = (el: Record<string, any>): LayerElement => ({
  layerNum: el.layerNum,
  numInPage: el.numInPage,
  userData: el.userData,
  geometry: el.geometry ? {points: el.geometry.points, type: el.geometry.type, penWidth: el.geometry.penWidth, penColor: el.geometry.penColor} : null,
});

/**
 * The elements of the page that carry this plugin's tag, with their geometry. A failed save does not stop the read. Each
 * one is written to the device log as the device holds it (`ownElementLogLine`), so the log of an opening shows exactly
 * which lines and white marks of this plugin are on the page.
 */
export async function readOwnElements(page: PageInfo): Promise<LayerElement[]> {
  return (await readOwnList(page)).own;
}

/**
 * The page's elements as the device lists them, and this plugin's among them as `readOwnElements` gives them, from one
 * `getElements`. The opening passes `list` on to `readPageElements`, so the page is listed once (TASK-0092). `saved` true
 * skips the save, as in `readLayers`.
 */
export async function readOwnList(page: PageInfo, saved: boolean = false): Promise<{own: LayerElement[]; list: Record<string, any>[]}> {
  if (!saved) {
    try {
      await saveNote();
    } catch {
      // read what the file holds
    }
  }
  const list = await listElements(page, false);
  const own = list.filter(el => {
    const tag = readTag(el?.userData);
    return !!tag && isOwnMark(tag.mark);
  });
  for (const el of own) {
    const line = ownElementLogLine(el);
    if (line) {
      console.log(line);
    }
  }
  return {own: own.map(lightElement), list};
}

// ---- Clear ----------------------------------------------------------------------------------------------------------

/** The page's elements as Items, how many there are, and the elements as the device listed them. */
export type PageRead = {items: Item[]; total: number; elements: Record<string, any>[]};

/**
 * Every element of the page as an Item: strokes with their points, lines and shapes with theirs, and the numbers held by
 * headings and links. The note is saved first and must save, because Clear works on what the file holds; `save` false
 * skips that save for a caller that has just saved. `outlines` true also reads the outline of each stroke with no points,
 * which the Clear page needs to say where partly erased strokes lie (TASK-0175); Draw does not ask for it.
 */
export async function readPageItems(page: PageInfo, label: string = 'Reading the page', save: boolean = true, outlines: boolean = false): Promise<PageRead> {
  const list = await listElements(page, save);
  const headings = headingNumbers(list as RawElement[]);
  const items: Item[] = [];
  const held = heldBy(Dimensions.get('window'), page.size);
  let shown = -1;
  for (const [i, el] of list.entries()) {
    let points: Point[] | null = null;
    if (el?.type === 0) {
      const acc = el?.stroke?.points;
      if (acc && typeof acc.size === 'function') {
        const n = await acc.size();
        points = n > 0 ? ((await acc.getRange(0, n)) as Point[]) : [];
      }
    }
    const contours = outlines && points?.length === 0 ? await outlineOf(el?.contoursSrc) : null;
    // Only an erased stroke with no outline is placed by its box, which is given too large while held the other way.
    const boxed = held !== 1 && points?.length === 0 && el.recognizeResult;
    const raw = boxed ? {...el, recognizeResult: Object.fromEntries(Object.entries(el.recognizeResult as Record<string, number>).map(([k, v]) => [k, typeof v === 'number' ? v / held : v]))} : el;
    items.push(toItem(raw as RawElement, points, headings, contours));
    const block = Math.floor((i / Math.max(1, list.length)) * PROGRESS_BLOCKS);
    if (block !== shown) {
      shown = block;
      say('read', label, i / Math.max(1, list.length), 6);
      await letScreenUpdate();
    }
  }
  return {items, total: list.length, elements: list};
}

/** A stroke's outline, `contoursSrc`; null when it has none or it cannot be read, so its box is used. */
async function outlineOf(acc: any): Promise<unknown[] | null> {
  try {
    const n = await acc.size();
    return n > 0 ? await acc.getRange(0, n) : null;
  } catch {
    return null;
  }
}

// ---- Draw on the main page ------------------------------------------------------------------------------------------

/** True when a device answer says the call worked. */
function worked(res: ApiResponse<unknown> | null | undefined): boolean {
  return !!res?.success && res.result !== false;
}

/** A device answer in a few words for the log: "ok", "ok, 12 items", or the device's error. */
function answerOf(res: ApiResponse<unknown> | null | undefined): string {
  if (worked(res)) {
    const result = res?.result;
    return Array.isArray(result) ? 'ok, ' + result.length + ' items' : 'ok';
  }
  return describeError(res);
}

/**
 * Runs one device call and writes its answer and its time to the device log with the prefix CPTIME, such as
 * "CPTIME draw: insertElements 12: ok, 340 ms". A call that throws is logged as "threw" and the error goes on.
 */
async function logged<T>(label: string, run: () => Promise<unknown>): Promise<ApiResponse<T> | null> {
  const t = Date.now();
  let answer = 'threw';
  try {
    const res = (await run()) as ApiResponse<T> | null;
    answer = answerOf(res);
    return res;
  } finally {
    logLine(label + ': ' + answer + ', ' + (Date.now() - t) + ' ms');
  }
}

// ---- The sticker way: a Draw that one undo takes away -----------------------------------------------------------------

/** One device step, logged with its answer and its time (`logged`). True when the device did it; a throw counts as a refusal. */
async function accepted(label: string, run: () => Promise<unknown>): Promise<boolean> {
  try {
    return worked(await logged<unknown>(label, run));
  } catch {
    return false;
  }
}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Makes one layer of the page the open one. The Background Layer is left out of the list: the device refuses it (error 107). */
function openLayer(page: PageInfo, layers: Layer[], layerId: number): Promise<boolean> {
  const list = pickableLayers(layers).map(l => ({layerId: l.layerId, name: l.name, isCurrentLayer: l.layerId === layerId, isVisible: l.isVisible !== false}));
  return accepted('draw: modifyLayers, open ' + layerId, () => PluginFileAPI.modifyLayers(page.filePath, page.page, list));
}

/** True when no other layer of the page lies above this one. `getLayers` lists the top layer first. */
export function isOnTop(layers: readonly Layer[], layerId: number): boolean {
  return layers.find(l => l.layerId >= 0)?.layerId === layerId;
}

/** Puts the layer above every other layer (TASK-0121). */
async function raiseLayer(page: PageInfo, layerId: number): Promise<{onTop: 'already' | 'raised' | 'failed'; layers: Layer[] | null}> {
  const moved = await moveLayer(page, layerId);
  return {onTop: moved.state === 'moved' ? 'raised' : moved.state, layers: moved.layers};
}

/**
 * Puts the layer above every other layer, with one `sortLayers` call that names every layer, top first, and never the
 * background (-1). Nothing is called when it is there already, so no undo step is added. `getLayers` is asked again
 * afterwards; no reload, which would empty the Supernote's undo list.
 */
async function moveLayer(page: PageInfo, layerId: number): Promise<{state: 'already' | 'moved' | 'failed'; layers: Layer[] | null}> {
  const read = () => resultOf<Layer[]>('draw: getLayers, for the layer order', () => PluginFileAPI.getLayers(page.filePath, page.page));
  try {
    const before = await read();
    if (!Array.isArray(before)) {
      return {state: 'failed', layers: null};
    }
    if (isOnTop(before, layerId)) {
      return {state: 'already', layers: before};
    }
    const others = before.map(l => l.layerId).filter(id => id >= 0 && id !== layerId);
    const ids = [layerId, ...others];
    const sorted = await logged<boolean>('draw: sortLayers ' + JSON.stringify(ids), () => PluginFileAPI.sortLayers(page.filePath, page.page, ids));
    const after = await read();
    const done = worked(sorted) && Array.isArray(after) && isOnTop(after, layerId);
    return {state: done ? 'moved' : 'failed', layers: Array.isArray(after) ? after : null};
  } catch {
    // `logged` wrote the error; the lines stay where they are.
    return {state: 'failed', layers: null};
  }
}

/**
 * Opens the chosen layer before Draw works on the page, then waits LAYER_LOAD_MS, so the note has loaded again before the
 * lasso or the sticker. Gives false, with no wait, when the device refused the layer.
 */
async function openLayerForPage(page: PageInfo, layers: Layer[], layerId: number): Promise<boolean> {
  if (!(await openLayer(page, layers, layerId))) {
    return false;
  }
  logLine('layer: opened ' + layerId + ', waiting ' + LAYER_LOAD_MS + ' ms for the note to load');
  await wait(LAYER_LOAD_MS);
  return true;
}

/** True when the page's list says this layer, and no other, is the open one. `getLayers` tells the truth about it. */
async function isOpenLayer(page: PageInfo, layerId: number): Promise<boolean> {
  const now = await resultOf<Layer[]>('draw: getLayers, after opening ' + layerId, () => PluginFileAPI.getLayers(page.filePath, page.page));
  const open = Array.isArray(now) ? pickableLayers(now).filter(l => l.isCurrentLayer).map(l => l.layerId) : null;
  logLine('layer: the file says the open layer is ' + (open === null ? 'not known' : open.join(', ') || 'none'));
  return open?.length === 1 && open[0] === layerId;
}

/**
 * Waits for the layer that `insertLayer` made and opened, and checks that it is the open one (TASK-0089). `insertLayer`
 * makes the note app load the page again: it reads the list of layers when the load starts and writes it back when it ends,
 * 100 to 135 ms after `insertLayer` has answered. A `modifyLayers` sent before that is written over although it answers
 * success, so none is sent; LAYER_LOAD_MS is well past the load. When the layer is not the open one after that, it is
 * opened once as a layer that already exists is. False when it is still not open: then no sticker may be sent, since a
 * sticker lands on the open layer.
 */
async function openedNewLayer(page: PageInfo, layers: Layer[], layerId: number): Promise<boolean> {
  logLine('layer: made and opened ' + layerId + ', waiting ' + LAYER_LOAD_MS + ' ms for the note to load');
  await wait(LAYER_LOAD_MS);
  if (await isOpenLayer(page, layerId)) {
    return true;
  }
  return (await openLayerForPage(page, layers, layerId)) && (await isOpenLayer(page, layerId));
}

/** Closes the selection. The device answers with an error (904) when there is none; that is not a failure here. */
function closeLasso(): Promise<boolean> {
  return accepted('draw: setLassoBoxState ' + LASSO_CLOSED, () => PluginCommAPI.setLassoBoxState(LASSO_CLOSED));
}

/** The element with its line `by` pixels further left; the one given is not changed. */
function movedLeft(el: Record<string, unknown>, by: number): Record<string, unknown> {
  const geometry = el.geometry as {points: Point[]} | undefined;
  return geometry ? {...el, geometry: {...geometry, points: geometry.points.map(p => ({x: p.x - by, y: p.y}))}} : el;
}

/**
 * Writes the elements to the plugin's sticker file, in their order, `by` pixels further left (`stickerShift`: 0 on an
 * upright page). The file's path, or null when the device does not write it.
 */
async function writeSticker(given: Record<string, unknown>[], by: number, k = 1): Promise<string | null> {
  const moved = by === 0 ? given : given.map(el => movedLeft(el, by));
  const elements = k === 1 ? moved : scaledElements(moved, k);
  try {
    const machineType = (await PluginManager.getDeviceType()) as unknown;
    const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
    if (typeof machineType !== 'number' || !dir) {
      logLine('sticker: device type ' + String(machineType) + ', plugin folder ' + (dir ? 'known' : 'unknown'));
      return null;
    }
    const stickerPath = (dir.endsWith('/') ? dir : dir + '/') + STICKER_FILE;
    const written = await accepted('draw: convertElement2Sticker ' + elements.length, () =>
      PluginCommAPI.convertElement2Sticker({machineType, elements: elements as never, stickerPath}),
    );
    return written ? stickerPath : null;
  } catch (e) {
    logLine('sticker: ' + messageOf(e));
    return null;
  }
}

/** A sticker whose lines were made `k` times as large as on the page, the size of its file, and how far inside it the points begin. */
type Larger = {k: number; file: Size; margin: Point};

/** Where the points begin in a sticker file (`stickerInkStart`), or null when the file does not tell. */
async function inkStartOf(path: string, shortPx: number): Promise<Point | null> {
  try {
    const open = await openNoteFile(path);
    try {
      return await stickerInkStart(open, shortPx);
    } finally {
      open.close();
    }
  } catch (e) {
    logLine('sticker: where its lines begin was not read: ' + messageOf(e));
    return null;
  }
}

/**
 * The sticker of a Draw. With the tablet held the other way than the note the page is shown larger, and the Supernote
 * lays a sticker on that picture as it is; so the lines are made as much larger, and the sticker then comes in at full
 * size. The file must hold them at that size (`holdsSent`); else the sticker is written as ever, comes in small and is
 * made larger on the page (`placeSticker`). When white lines reach so far past the page that the file is known not to
 * hold them (`whiteReachesPast`), the larger sticker is not made at all.
 */
async function writeStickerForView(given: Record<string, unknown>[], by: number, page: Size, hasLines: boolean): Promise<{path: string; larger?: Larger} | null> {
  const k = hasLines && heldOtherWay(Dimensions.get('window'), page) ? heldFactor(page) : 1;
  const larger = k === 1 ? [] : scaledElements(given.map(el => movedLeft(el, by)), k);
  const past = k === 1 ? 0 : whiteReachesPast(larger, {width: page.width * k, height: page.height * k});
  if (past > WHITE_PAST_PX) {
    logLine(
      'sticker: larger: not made, because a white line would reach ' + Math.round(past) +
        ' px past the larger page, which its file was not seen to hold; it is written at the page size and made larger on the page',
    );
  } else if (k !== 1) {
    const path = await writeSticker(given, by, k);
    const file = path ? await stickerFileSize(path) : null;
    const sent = drawnSize(larger);
    const said =
      'sticker: larger: the lines ' + Math.round(k * 1000) / 1000 + ' times as large, ' + Math.round(sent.width) + 'x' + Math.round(sent.height) +
      ', the file ' + (file ? file.width + 'x' + file.height : 'not told');
    if (path && file && holdsSent(file, sent)) {
      // The file says where its points begin; else they are taken to lie in the middle of it.
      const read = await inkStartOf(path, Math.min(page.width, page.height));
      const points = boundsOf(larger.flatMap(el => (el as {geometry?: {points?: Point[]}}).geometry?.points ?? []));
      const margin = read ?? {x: (file.width - (points.right - points.left)) / 2, y: (file.height - (points.bottom - points.top)) / 2};
      logLine(said + ', its points begin ' + Math.round(margin.x) + ' and ' + Math.round(margin.y) + ' px inside' + (read ? '' : ', taken from its size'));
      return {path, larger: {k, file, margin}};
    }
    logLine(said + (path ? '' : ', not written') + ', so it is written at the page size and made larger on the page');
  }
  const path = await writeSticker(given, by);
  return path ? {path} : null;
}

/**
 * Whether another note or page is open than the one Draw started on, asked right before a write that goes to the open page
 * or adds lines: when the plugin's screen is closed, the waits of Draw stand still, and the user can turn the page
 * meanwhile (TASK-0156). Null when it is the same page; 'unknown' when the Supernote gives no answer, and then nothing
 * may be written either. No wait of Draw comes between this and the write.
 */
async function turnedAway(page: PageInfo): Promise<Turned | null> {
  try {
    const open = await inTime(DRAW_READ_LIMIT_MS, 'the read of the open page', Promise.all([
      resultOf<string>('draw: getCurrentFilePath', () => PluginCommAPI.getCurrentFilePath()),
      resultOf<number>('draw: getCurrentPageNum', () => PluginCommAPI.getCurrentPageNum()),
    ]));
    const [filePath, number] = open;
    if (typeof filePath !== 'string' || typeof number !== 'number') {
      logLine('draw: the Supernote did not say which page is open, so nothing more is put in');
      return 'unknown';
    }
    if (filePath === page.filePath && number === page.page) {
      return null;
    }
    logLine('draw: page ' + number + ' of ' + filePath + ' is open, not page ' + page.page + ' of ' + page.filePath + ', so nothing more is put in');
    return 'other';
  } catch (e) {
    logLine('draw: ' + messageOf(e));
    return 'unknown';
  }
}

/**
 * Takes this plugin's old lines away with one lasso, which undo can bring back. A lasso takes everything in its rectangle
 * on the open layer, so Draw reads what it holds first and deletes nothing unless that is exactly the old lines. Otherwise
 * the selection is closed and the old lines stay for the file way.
 */
async function lassoAway(
  old: FoundOldLine[],
  page: PageInfo,
  layerId: number,
  keepOut: Rect[],
  rect: Rect | null = oldLinesLasso(old, page.size, keepOut),
): Promise<{undo: 'works' | 'strokes' | 'refused'; step: string | null; held: number | null} | {undo: 'turned'; turned: Turned}> {
  if (!rect) {
    return {undo: 'refused', step: 'a lasso round the old lines, which came out empty', held: null};
  }
  const turned = await turnedAway(page);
  if (turned) {
    return {undo: 'turned', turned};
  }
  if (!(await accepted('draw: lassoElements ' + JSON.stringify(rect), () => PluginCommAPI.lassoElements(rect)))) {
    return {undo: 'refused', step: 'lassoElements', held: null};
  }
  let undo: 'works' | 'strokes' | 'refused' = 'refused';
  let step: string | null = 'getLassoElements';
  let held: number | null = null;
  try {
    const res = (await logged<(ListedElement & {layerNum?: number})[]>('draw: getLassoElements', () => PluginCommAPI.getLassoElements())) as ApiResponse<
      (ListedElement & {layerNum?: number})[]
    > | null;
    const list = worked(res) ? res?.result : null;
    if (Array.isArray(list)) {
      held = list.length;
      undo = lassoVerdict(list, old, layerId);
      step = undo === 'refused' ? 'a lasso that held exactly the old lines' : null;
      const tagged = list.filter(el => readTag(el?.userData) !== null).length;
      logLine('lasso: holds ' + list.length + ', tagged ' + tagged + ', old lines ' + old.length + ': ' + undo);
    }
  } catch {
    // logged by `logged`
  }
  if (undo === 'works' && !(await accepted('draw: deleteLassoElements ' + old.length, () => PluginCommAPI.deleteLassoElements()))) {
    undo = 'refused';
    step = 'deleteLassoElements';
  }
  if (undo !== 'works') {
    await closeLasso();
    return {undo, step, held};
  }
  await wait(SETTLE_MS);
  return {undo, step: null, held};
}

/** The selection box of a sticker just put in, which comes a moment after it. Null when it does not come. */
async function placedBox(): Promise<Rect | null> {
  for (let i = 0; i < LASSO_TRIES; i++) {
    await wait(LASSO_WAIT_MS);
    const box = await readLassoBox().catch(() => null);
    if (box) {
      return box;
    }
  }
  return null;
}

/** A new line as the selection or a read of the page gives it: its tag and, when the device gives it, its layer. */
type LandedElement = ListedElement & {layerNum?: number};

/**
 * How far the new lines lie from their place, read from the selection (`placementShift`), and the items the selection
 * held, whose layers `checkLanding` reads. Both null when they cannot be read.
 */
async function readShift(planned: {tag: string; a: Point; b: Point}[], size: Size): Promise<{shift: Point | null; held: LandedElement[] | null}> {
  try {
    const res = (await logged<LandedElement[]>('draw: getLassoElements, the new lines', () => PluginCommAPI.getLassoElements())) as ApiResponse<LandedElement[]> | null;
    const list = worked(res) ? res?.result : null;
    if (!Array.isArray(list)) {
      return {shift: null, held: null};
    }
    const read = inPageUnits(planned, list, size);
    if (read !== list) {
      logLine('sticker: the selection gave the points of a landscape page in other units, which are turned back');
    }
    const found = placement(planned, read, size);
    const left = placementLine(found);
    if (left) {
      logLine(left);
    }
    return {shift: found.shift, held: read};
  } catch {
    return {shift: null, held: null};
  }
}

/** The layer of each new line, found by its tag; null when a line is missing or the device gave no layer for it. */
function layersOfTags(list: readonly LandedElement[] | null, tags: readonly string[]): number[] | null {
  if (!list) {
    return null;
  }
  const out: number[] = [];
  for (const tag of tags) {
    const el = list.find(e => e?.userData === tag);
    if (!el || typeof el.layerNum !== 'number') {
      return null;
    }
    out.push(el.layerNum);
  }
  return out;
}

/**
 * Which layer the new lines of a sticker landed on (TASK-0089). On the tablet with 0.0.20 a layer made by `insertLayer`
 * in the same Draw was not opened, and the sticker landed on Main Layer while every step answered success. So Draw checks.
 *
 * The selection that held the new lines (`held`) tells the layer when every line in it names a layer other than 0, or
 * when the chosen layer is 0 and no other layer was opened. A sticker's lines all name layer 0 in the sticker file
 * (STICKER_LAYER), so a 0 there does not tell where they landed. Then, and when the selection gave no layer, the page is
 * read (`readPage`; the note was saved just before) and each new line is found by its tag. Reads only: never deletes.
 */
async function checkLanding(
  tags: readonly string[],
  chosen: {layerId: number; name: string},
  held: readonly LandedElement[] | null,
  switched: boolean,
  layers: readonly Layer[],
  readPage: () => Promise<readonly LandedElement[]>,
): Promise<{landing: 'chosen' | 'other' | 'unknown'; landedOn: {layerId: number; name: string} | null}> {
  const nameOf = (id: number): string => layers.find(l => l.layerId === id)?.name ?? (id === 0 ? 'Main Layer' : 'Layer ' + id);
  const decide = (found: number[], by: string) => {
    const other = found.find(id => id !== chosen.layerId);
    logLine(
      'landing: ' + found.length + ' new lines on layers ' + JSON.stringify([...new Set(found)]) + ', chosen ' + chosen.layerId + ' (' + chosen.name + '), read from ' + by,
    );
    return other === undefined ? {landing: 'chosen' as const, landedOn: null} : {landing: 'other' as const, landedOn: {layerId: other, name: nameOf(other)}};
  };
  const fromSelection = layersOfTags(held, tags);
  if (fromSelection && (fromSelection.every(id => id !== STICKER_LAYER) || (chosen.layerId === STICKER_LAYER && !switched))) {
    return decide(fromSelection, 'the selection');
  }
  try {
    const fromPage = layersOfTags(await readPage(), tags);
    if (fromPage) {
      return decide(fromPage, 'the page');
    }
  } catch {
    // logged by listElements
  }
  logLine('landing: the layer of the new lines is not known; chosen ' + chosen.layerId + ' (' + chosen.name + ')');
  return {landing: 'unknown', landedOn: null};
}

/** Where the new lines lie in one read of the page, or null when the read does not tell. Logged. */
function shiftInList(planned: {tag: string; a: Point; b: Point}[], list: readonly LandedElement[] | null, size: Size): Point | null {
  const found = list ? placement(planned, [...list], size) : null;
  const left = found && placementLine(found);
  if (left) {
    logLine(left);
  }
  logLine(placeLogLine(found?.shift ?? null));
  return found?.shift ?? null;
}

/**
 * Whether the new lines of a sticker lie more than OFF_PLACE_PX off, read from the page after the note was saved
 * (TASK-0150). The Supernote can give the list as it was a moment before, so lines that seem off or are not found are read
 * again after a wait, and only two reads with the same shift say so. A read that fails or gives no answer changes nothing,
 * and no line is moved or taken away here. The selection cannot tell: after a move it still answers with the old box.
 * The length of the lines is checked with the same reads (`wrongSize`, TASK-0188), and `after` is what was read last.
 */
async function lieOff(
  planned: {tag: string; a: Point; b: Point}[],
  list: readonly LandedElement[] | null,
  again: () => Promise<readonly LandedElement[] | null>,
  size: Size,
): Promise<{off: boolean; small: boolean; after: readonly LandedElement[] | null}> {
  if (!list) {
    logLine(placeLogLine(null));
    return {off: false, small: false, after: null};
  }
  const first = shiftInList(planned, list, size);
  const firstSmall = wrongSize(planned, [...list]);
  if (first && !liesOff(first) && !firstSmall) {
    return {off: false, small: false, after: list};
  }
  await wait(READ_BACK_WAIT_MS);
  const next = await again();
  const second = shiftInList(planned, next, size);
  const same = (a: number, b: number) => Math.abs(a - b) <= SHIFT_AGREE_PX;
  return {
    off: !!first && !!second && liesOff(second) && same(first.x, second.x) && same(first.y, second.y),
    small: firstSmall && !!next && wrongSize(planned, [...next]),
    after: next ?? list,
  };
}

/**
 * True when the selection, read now, holds each of these tags once and nothing else: then a delete of the selection takes
 * only what Draw put in. A read that fails or gives no list proves nothing (TASK-0177).
 */
async function holdsExactly(tags: readonly string[]): Promise<boolean> {
  try {
    const res = (await logged<LandedElement[]>('draw: getLassoElements, before the new lines are taken away', () => PluginCommAPI.getLassoElements())) as ApiResponse<LandedElement[]> | null;
    const list = worked(res) ? res?.result : null;
    const held = Array.isArray(list) ? list.map(el => el?.userData) : null;
    const exactly = !!held && held.length === tags.length && tags.every(t => held.includes(t));
    if (!exactly) {
      logLine('sticker: the selection does not show only the new lines, so nothing is deleted');
    }
    return exactly;
  } catch {
    return false;
  }
}

/** How long the size of a sticker file is waited for; with no answer Draw goes by what it has (TASK-0188). */
const STICKER_SIZE_LIMIT_MS = 5000;

/** The full size of a sticker file, or null when it is refused, gives no answer in time or is no size. It stops nothing. */
async function stickerFileSize(path: string): Promise<Size | null> {
  try {
    const res = await inTime(STICKER_SIZE_LIMIT_MS, 'the size of the sticker', logged<Size>('draw: getStickerSize', () => PluginCommAPI.getStickerSize(path)));
    return worked(res) && res?.result && res.result.width > 0 && res.result.height > 0 ? res.result : null;
  } catch (e) {
    logLine('sticker: its size was not told: ' + messageOf(e));
    return null;
  }
}

/** What the log says about the size of a sticker, without what was read after it was placed (TASK-0188). */
function sizeLine(bounds: Rect, box: Rect, size: StickerSize, asked: Rect): string {
  const share = (v: number | null) => (v === null ? 'not told' : String(Math.round(v * 1000) / 1000));
  return (
    'sticker: size: box ' + JSON.stringify(box) + ', lines ' + Math.round(bounds.right - bounds.left) + 'x' + Math.round(bounds.bottom - bounds.top) +
    ', by the sticker file ' + (size.file === undefined ? 'not asked' : share(size.file)) + ', by the box ' + share(size.box) + ', by the lines read back ' + share(size.lines) + ', by the window ' + share(size.window) +
    ', used ' + share(size.used) + ', asked for ' + JSON.stringify(asked)
  );
}

/**
 * Puts the sticker on the open layer and its lines in their place. This is one step for the Supernote's undo. When no
 * selection box comes, the sticker was not placed, so it is sent once more. The box is moved and not resized, because a
 * resize changes the lines. The one exception is a sticker the Supernote put in small because the tablet is held the
 * other way than the note (`stickerSize`, TASK-0188): its box is asked for at full size (`fullSizeRect`). A sticker whose lines were made larger for that (`larger`,
 * `writeStickerForView`) is only moved, by its box and its file (`largerRect`, TASK-0191). Where another goes: back by the shift read from the lines it holds, turned back first on a
 * landscape page (`inPageUnits`); only when they cannot be read, with its middle on the middle of the lines, which is wrong
 * when white runs past the page edge, since the Supernote cuts the box there on some sides only (TASK-0189). When the box cannot be moved, the new lines are taken away
 * again and the answer is 'refused', but only when the selection still shows exactly the elements of the sticker
 * (`holdsExactly`); otherwise nothing is deleted. 'lost' means lines may be on the page that Draw could neither place nor
 * take away.
 */
export async function placeSticker(
  page: PageInfo,
  stickerPath: string,
  planned: {tag: string; a: Point; b: Point}[],
  also: Point[] = [],
  /** The tag of every element of the sticker. */
  tags: string[] = planned.map(l => l.tag),
  /** How far to the left of their places the lines were written into the sticker (`stickerShift`). */
  by = 0,
  /** Given when the lines were written larger than the page has them (`writeStickerForView`). */
  larger?: Larger,
): Promise<{undo: 'works' | 'refused' | 'lost'; step: string | null; held?: LandedElement[] | null; size?: string} | {undo: 'turned'; turned: Turned; sent: boolean}> {
  let box: Rect | null = null;
  for (let attempt = 1; attempt <= STICKER_TRIES && !box; attempt++) {
    if (attempt > 1) {
      logLine('sticker: no selection box after ' + LASSO_TRIES + ' asks, so the sticker is sent again');
    }
    const turned = await turnedAway(page);
    if (turned) {
      return {undo: 'turned', turned, sent: attempt > 1};
    }
    if (!(await accepted(attempt === 1 ? 'draw: insertSticker' : 'draw: insertSticker, again', () => PluginCommAPI.insertSticker(stickerPath)))) {
      // A refusal of the second sticker comes after a first one the device took, so the page is not known.
      return attempt === 1 ? {undo: 'refused', step: 'insertSticker'} : {undo: 'lost', step: 'insertSticker, sent again'};
    }
    box = await placedBox();
  }
  if (!box) {
    return {undo: 'lost', step: 'no selection box came for the sticker'};
  }
  // The box came after a wait: on another page it would be a selection of the user's, which must not be moved.
  const turned = await turnedAway(page);
  if (turned) {
    return {undo: 'turned', turned, sent: true};
  }
  // The lines are read where the sticker holds them, `by` pixels left of their places.
  const written = by === 0 ? planned : planned.map(l => ({tag: l.tag, a: {x: l.a.x - by, y: l.a.y}, b: {x: l.b.x - by, y: l.b.y}}));
  // The lines and the box are as large in the sticker as they were made, so they are told apart at that size.
  const k = larger?.k ?? 1;
  const times = (p: Point) => ({x: p.x * k, y: p.y * k});
  const inSticker = larger ? written.map(l => ({tag: l.tag, a: times(l.a), b: times(l.b)})) : written;
  const {shift, held} = await readShift(inSticker, page.size);
  const bounds = boundsOf([...planned.flatMap(l => [l.a, l.b]), ...also]);
  const inStickerBounds = larger ? {left: bounds.left * k, top: bounds.top * k, right: bounds.right * k, bottom: bounds.bottom * k} : bounds;
  // A sticker of the mark alone, with no planned line in it, is only ever moved: it is found by its tag, wherever it lies.
  const win = Dimensions.get('window');
  let size = planned.every(l => isShapeMark(l.tag)) ? null : stickerSize(inSticker, held, inStickerBounds, box, page.size, win, larger?.file);
  // The size of the file is asked for only when something speaks for a small sticker, so that a Draw with the tablet held
  // like the note makes the calls it always made.
  const small = shrunkShare(page.size);
  if (size && !larger && (size.window === small || size.box === small || size.lines === small)) {
    size = stickerSize(written, held, bounds, box, page.size, win, await stickerFileSize(stickerPath));
    // Another wait, so the same question as before the box is moved or resized.
    const since = await turnedAway(page);
    if (since) {
      return {undo: 'turned', turned: since, sent: true};
    }
  }
  // A larger sticker goes by its box and its file alone: the lines read back are a little too large there.
  const rect = larger
    ? largerRect(bounds, larger.margin, box, larger.file, k)
    : size && size.used !== 1
      ? fullSizeRect(planned, held, bounds, box, page.size, size)
      : shift
        ? boxMovedBack(box, {x: shift.x - by, y: shift.y})
        : boxFor(bounds, box, page.size);
  const said = size ? sizeLine(inStickerBounds, box, size, rect) : undefined;
  if (isLandscape(page.size)) {
    // What a landscape page does is measured on one Manta only, so the log says it all (RISK-0017).
    logLine('sticker: landscape page ' + page.size.width + 'x' + page.size.height + ', written ' + by + ' px further left, box ' + JSON.stringify(box) + ', shift read ' + JSON.stringify(shift) + ', to ' + JSON.stringify(rect));
  }
  if (larger) {
    const moved = rect.right - rect.left === box.right - box.left && rect.bottom - rect.top === box.bottom - box.top;
    logLine('sticker: box ' + JSON.stringify(box) + (moved ? ' came in at full size and is only moved, to ' : ' did not come in at full size, so it is asked for at full size, to ') + JSON.stringify(rect));
  } else if (size && size.used !== 1) {
    logLine('sticker: box ' + JSON.stringify(box) + ' was put in small, so it is asked for at full size, to ' + JSON.stringify(rect));
  } else {
    logLine('sticker: box ' + JSON.stringify(box) + ', placed by ' + (shift ? 'the lines read back, shift ' + JSON.stringify(shift) : 'its middle, so the lines may lie off') + ', to ' + JSON.stringify(rect));
  }
  if (!sameBox(rect, box)) {
    if (!(await accepted('draw: resizeLassoRect ' + JSON.stringify(rect), () => PluginCommAPI.resizeLassoRect(rect)))) {
      if (said) {
        logLine(said + ', which the Supernote refused');
      }
      const proven = await holdsExactly(tags);
      if (proven && (await accepted('draw: deleteLassoElements, the new lines', () => PluginCommAPI.deleteLassoElements()))) {
        return {undo: 'refused', step: 'resizeLassoRect'};
      }
      await closeLasso();
      return {undo: 'lost', step: 'resizeLassoRect, and the new lines could not be taken away'};
    }
  }
  await closeLasso();
  await wait(SETTLE_MS);
  return {undo: 'works', step: null, held, size: said};
}

/** What Draw on the main page needs besides the planned changes. */
/** A planned clear and the cells of its panel; null when it has none. */
export type CountedClear = {layerIds: number[]; across: AcrossChoice; count: number; region: CellGrid | null};

export type DrawPlanOptions = {
  /** The layer in the Layer row. */
  layer: LayerChoice;
  /**
   * The panels of the plan, for the white gaps (TASK-0121). With `lay` the chosen layer gets white over the gaps and the
   * margin and is put on top, when it holds only this plugin's lines; old white that reaches into a panel goes either way.
   */
  white?: WhiteRequest;
  /**
   * With "Template" (TASK-0197): the Draw puts in no line and takes none away; it only removes what the planned clears say,
   * and writes the mark when `kept` asks for one.
   */
  noLines?: boolean;
  /**
   * With "Layer" (TASK-0198): the lines of every side of every panel, and the lines of earlier Draws they take the place
   * of (`panel-lines.ts`). They are drawn and taken away in place of those of the changes, whose white marks are not drawn.
   */
  replace?: Replacement;
  /** Start again: the shape marks of the page, found in this Draw's fresh read, go too (TASK-0199). */
  takeMarks?: boolean;
  /**
   * The planned clears with the cells of each one's panel already found, as the plan on outlines gives them
   * (`countedClears` in outlineClear.ts, TASK-0199). Given, the clears of the changes are not read and no panel is looked for.
   */
  clears?: CountedClear[];
  /**
   * The walls the main page finds panels on, without the planned lines (`wallsForTicks` in plan.ts). Draw finds each
   * planned clear's panel on these walls with the changes planned before it (`clearPanels` in edits.ts).
   */
  walls: CellGrid;
  /** The layers ticked under Panel layers: their ruled lines are the panels' edges, and a clear keeps them. */
  edgeLayers: number[];
  /** The four margins of the empty-page panel; EMPTY_PAGE_MARGIN unless the screen gives others. */
  margin?: Margins;
  /** This plugin's lines on the page, so the panel of a clear planned after a change that takes lines away is found. */
  pageLines?: PageLines | null;
  /** Sends a Draw that makes its layer the file way; NEW_LAYER_BY_FILE unless given (TASK-0089). For the tests. */
  newLayerByFile?: boolean;
  /**
   * What the mark that remembers the shape of panels without a border needs (`src/shapeMark.ts`, TASK-0117): every element
   * of the page as the main page read it, and the shapes of the panels without a border after the plan. Left out, no mark.
   */
  kept?: {elements: Marked[]; shapes: KeptShape[]; every?: boolean; under?: KeptShape[]};
};

/**
 * Off. When on, a Draw that has to make its layer goes in by way of the note's file, which lands the lines on the new
 * layer (seen on the tablet with 0.0.20, TASK-0089). Off, such a Draw goes as one sticker on the new layer, which
 * `insertLayer` itself opens (`openedNewLayer`), and Draw checks where the lines landed (`checkLanding`). The file way costs the Supernote's undo for that Draw, and
 * `insertElements` with `reloadFile` removes every hidden whole stroke of the page, those the note keeps of partly erased
 * strokes, while the visible pieces stay (supernote-event-probe TST-0016, FEAT-0010).
 * The owner decides whether to turn it on.
 */
export const NEW_LAYER_BY_FILE = false;

/**
 * Draw on the main page: the one call that changes the note. A Draw with no planned clear goes on the page as one sticker,
 * so one tap on the Supernote's undo takes it away (the sticker way). Any other Draw, and any Draw where the Supernote
 * refuses a step of the sticker way, goes in by way of the note's file (the file way), which empties the undo list. The
 * report's `undo` says which way it went and why, and one device log line says the same (`drawRouteLine`).
 *
 * Both ways start alike:
 * 1. Save the note, and check the layer in the Layer row.
 * 2. Read the page again. Count every planned clear again, with the rules of the Clear page (clear.ts), and find every line
 *    of this plugin that the changes take away, by its tag and its ends. When a count differs from what the main page
 *    showed, or a line is not where the plan saw it, stop: nothing has changed. The report holds the new counts.
 * 3. Build the elements: every black line (pen colour 0) and white mark (pen colour 254), tagged with this plugin's tag and
 *    one new drawing id, in the order `plannedLines` gives, so each change's white marks lie under its black lines.
 *
 * The sticker way, when nothing is planned to clear, the old lines lie on the chosen layer, and a lasso can hold them while
 * it leaves out every other item on that layer with geometry points (`oldLinesLasso` with `lassoKeepOut`):
 * 4. Write the elements, all naming layer 0 (`STICKER_LAYER`), to the plugin's sticker file.
 * 5. Close a selection the user left open.
 * 6. Open the chosen layer, because a sticker lands on the open layer. A new layer is made with `insertLayer`, which opens
 *    it: wait while the note loads and check that it is the open one (`openedNewLayer`). A layer that exists is opened with
 *    `modifyLayers` when another is open, and Draw waits while the note loads.
 * 7. When the changes take lines away: lasso the rectangle round them, short of those items (`oldLinesLasso`), and delete by the lasso only when
 *    it holds exactly those lines (`lassoVerdict`). The lasso is an undo step of its own, so a second undo brings them back.
 * 8. Put the sticker in, wait for its selection box, move the box to the lines' place without changing its size, and close
 *    the selection: that adds one undo step.
 * 9. Save the note and open the user's layer again. No reload.
 *
 * The file way, as before: delete the items of every clear in one `deleteElements` call (one call, because a delete shifts
 * the numbers of the items after it), put every line in with one `insertElements` on the chosen layer, and reload. When
 * the changes take lines away and the lasso did not take them: read the page until every new line is found, find the old
 * lines again in that read, delete them by their numbers in it, and reload again. When the new lines are not found,
 * nothing old is deleted and the report says so. A layer opened for the sticker way is closed again first.
 *
 * Every way out after `insertLayer` opened the new layer opens the user's layer again, also an error.
 *
 * Only lines with this plugin's tag that lie where the plan saw them are ever deleted as old lines, on either way. A layer
 * the Layer row cannot use, or a save that fails, stops Draw with a plain sentence before anything changes. Before step 1,
 * Draw writes one device log line per planned line and per line taken away (`plannedLineLogLine` and `takenLineLogLine`).
 */
export async function drawPlan(page: PageInfo, changes: PlannedChange[], opts: DrawPlanOptions): Promise<DrawPlanReport> {
  const onError: {openUsersLayer: (() => Promise<void>) | null} = {openUsersLayer: null};
  try {
    return await runDrawPlan(page, changes, opts, onError);
  } catch (e) {
    await onError.openUsersLayer?.();
    throw e;
  }
}

/** How long a read before Draw writes may take: a short one, and the save and the read of the page. */
export const DRAW_READ_LIMIT_MS = 60_000;
export const DRAW_PAGE_LIMIT_MS = 180_000;

/** A read or the save before anything is written: when it gives no answer, Draw stops and the page is as it was. */
async function beforeWriting<T>(ms: number, what: string, work: Promise<T>): Promise<T> {
  try {
    return await inTime(ms, what, work);
  } catch (e) {
    throw /gave no answer in/.test(messageOf(e)) ? Object.assign(new Error(messageOf(e) + ', so nothing was changed.'), {nothingChanged: true}) : e;
  }
}

/** This plugin's shape marks on the page, as old lines a Draw takes away. */
function shapeMarksOn(elements: Marked[]): ReturnType<typeof removedPageLines> {
  return elements.flatMap((el, ref) => {
    const tag = el.userData;
    const points = (el as PageItem).geometry?.points;
    if (typeof tag !== 'string' || !isShapeMark(tag) || !points || points.length < 2) {
      return [];
    }
    const units = (el as {geometry?: {penWidth?: number}}).geometry?.penWidth ?? PEN_WIDTH_MIN;
    return [{kind: 'page' as const, ref, tag, a: points[0], b: points[points.length - 1], units, widthPx: units / PEN_UNITS_PER_PX, penColor: WHITE_PEN, white: true}];
  });
}

/** The steps of `drawPlan`. It fills `onError` once `insertLayer` may have opened another layer than the user's. */
async function runDrawPlan(
  page: PageInfo,
  changes: PlannedChange[],
  opts: DrawPlanOptions,
  onError: {openUsersLayer: (() => Promise<void>) | null},
): Promise<DrawPlanReport> {
  await ensurePermission(FILE_WRITE);
  const started = Date.now();
  if (!isNoteFile(page.filePath)) {
    throw new Error(NOTES_ONLY_MESSAGE);
  }
  const planned = opts.noLines ? [] : opts.replace?.lines.map((l, i) => ({...l, part: 'b' + (i + 1)})) ?? plannedLines(changes);
  const clears = opts.clears ?? plannedClears(changes);
  // The marks Start again takes away are not lines, so they come from the changes either way.
  let old: ReturnType<typeof removedPageLines> = opts.noLines ? [] : opts.replace ? [...opts.replace.old, ...removedPageLines(changes).filter(l => isShapeMark(l.tag))] : removedPageLines(changes);
  const white = opts.white ?? null;
  /** The black lines, which go in after the white, so the white may run under them. */
  const newBorders = planned.filter(l => !l.white).map(l => ({a: l.a, b: l.b, widthPx: l.units / PEN_UNITS_PER_PX}));
  // "Layer on top" lays no white inside a panel (TASK-0131): a white mark that would hide something there is left out.
  const keeps = white?.lay ? whiteKeeper(white.panels, newBorders) : null;
  const lines = keeps ? planned.filter(l => !l.white || keeps({a: l.a, b: l.b, widthPx: drawnWidth(l.units / PEN_UNITS_PER_PX)})) : planned;
  /**
   * The mark this Draw puts in, when the panels without a border are no longer as the page's mark has them, or when what it
   * says of the layer changes (TASK-0131), which is known only after the page is read.
   */
  let mark = opts.kept ? nextShapeMark(opts.kept.elements, page.size, opts.kept.shapes, undefined, opts.kept.under, !!opts.takeMarks) : null;
  /** The old lines without the marks, which Start again takes away too: every count and every rule about borders is these. */
  const borders = old.filter(l => !isShapeMark(l.tag));
  const report: DrawPlanReport = {
    outcome: 'nothing',
    blackLines: lines.filter(l => !l.white).length,
    whiteMarks: lines.filter(l => l.white).length,
    inserted: 0,
    clears: clears.length,
    removed: 0,
    oldLines: borders.length,
    oldRemoved: 0,
    oldKept: null,
    recounts: [],
    layerName: null,
    layerId: null,
    layerCreated: false,
    reloaded: false,
    totalMs: 0,
    undo: null,
    refusedStep: null,
    lassoHeld: null,
    leftOnLayer: false,
    whiteGaps: 0,
    coverLines: 0,
    onTop: null,
    sharedLayer: false,
    redrawn: 0,
  };
  const end = (outcome: DrawPlanReport['outcome']): DrawPlanReport => {
    const done = {...report, outcome, totalMs: Date.now() - started};
    console.log(drawRouteLine(done));
    return done;
  };
  const reload = async (): Promise<boolean> => {
    try {
      return worked(await logged<boolean>('draw: reloadFile', () => PluginCommAPI.reloadFile()));
    } catch {
      return false;
    }
  };
  // A change can take old lines away and draw nothing new (such as Border off, TASK-0039).
  if (lines.length === 0 && clears.length === 0 && old.length === 0 && !mark && !white) {
    return end('nothing');
  }
  const drawingId = newDrawingId();
  // What this Draw asks for, line by line, before anything changes, so the log can be set beside what lands on the page.
  for (const l of lines) {
    console.log(plannedLineLogLine(l, writeTag(drawingId, l.part)));
  }
  for (const l of old) {
    console.log(takenLineLogLine(l));
  }
  const markPart = (every?: boolean) => (every ? SHAPE_MARK_EVERY_PART : SHAPE_MARK_PART);
  const markLineOf = (part: string, settings: string): ElementLine => ({part, points: SHAPE_MARK_POINTS, penColor: WHITE_PEN, penWidth: PEN_WIDTH_MIN, settings});
  /** What the mark of this Draw says of the layer (`ShapeMark.every`); undefined for "Template", which leaves it as it is. */
  let every: boolean | undefined;

  say('save', 'Saving the note', undefined, 0.5);
  const saved = await beforeWriting(DRAW_PAGE_LIMIT_MS, 'the save', logged<boolean>('draw: saveCurrentNote', () => PluginNoteAPI.saveCurrentNote()));
  if (!worked(saved)) {
    throw new Error('Could not save the note first, so nothing was changed.');
  }
  let layers: Layer[] = [];
  let target: {layerId: number; name: string; exists: boolean} | null = null;
  if (lines.length > 0 || old.length > 0 || mark || white) {
    const layersRes = await beforeWriting(DRAW_READ_LIMIT_MS, 'the list of layers', logged<Layer[]>('draw: getLayers', () => PluginFileAPI.getLayers(page.filePath, page.page)));
    if (!layersRes?.success || !Array.isArray(layersRes.result)) {
      throw new Error('The Supernote did not list the layers of this page, so nothing was drawn.');
    }
    layers = layersRes.result;
  }
  if (lines.length > 0) {
    target = resolveLayerChoice(layers, opts.layer);
    if (!target) {
      throw new Error(layerProblem(layers, opts.layer) ?? LAYER_NOT_MADE_MESSAGE);
    }
    report.layerName = target.name;
    report.layerId = target.layerId;
  }
  /**
   * The layer that gets the white and lies on top. It is the layer of this Draw only when lines or white go on it: a Draw
   * that only takes lines away and lays no white keeps the layer they lie on, so the lasso can take them.
   */
  const panelLayer = white?.lay && white.panels.length > 0 ? resolveLayerChoice(layers, opts.layer) : null;
  /** The page as read after the save, when this Draw needs it. */
  let pageItems: PageItem[] = [];
  let pageElements: Marked[] = [];

  let toDelete: number[] = [];
  let work: WhiteWork | null = null;
  /** The lines that put every border of the panels on the layer (TASK-0126). */
  let covers: CoverLine[] = [];
  /** The old lines that go: the ones the plan takes away, and white gap lines that no longer fit. */
  let gone: {tag: string; a: Point; b: Point; white?: boolean; widthPx: number}[] = old;
  let found: FoundOldLine[] = [];
  /** The other items on the chosen layer, which the lasso round the old lines must leave out (`lassoKeepOut`). */
  let keepOut: Rect[] = [];
  if (clears.length > 0 || old.length > 0 || white || opts.takeMarks) {
    const read = await beforeWriting(DRAW_PAGE_LIMIT_MS, 'the read of the page', timed('draw: read page', () => readPageItems(page, 'Checking the page', false)));
    if (clears.length > 0) {
      const regions = opts.clears?.map(c => c.region) ?? clearPanels(opts.walls, page.size, opts.margin ?? EMPTY_PAGE_MARGIN, changes, opts.pageLines ?? null).map(p => p?.region ?? null);
      const recount = recountClears(read.items, clears, regions, opts.edgeLayers);
      report.recounts = recount.recounts.map(r => ({shown: r.shown, now: r.now}));
      if (!recount.same) {
        logLine('draw: the page changed, counts shown ' + recount.recounts.map(r => r.shown).join(',') + ', now ' + recount.recounts.map(r => r.now ?? 'no panel').join(','));
        return end('changed');
      }
      toDelete = recount.all;
    }
    pageItems = read.elements as PageItem[];
    pageElements = read.elements as Marked[];
    if (opts.takeMarks && !opts.noLines) {
      old = [...old.filter(l => !isShapeMark(l.tag)), ...shapeMarksOn(pageElements)];
    }
    if (white) {
      // From this fresh read, not the one of the opening: the layer may hold the user's drawing by now.
      const chosenHere = target ?? panelLayer;
      const layerId = chosenHere ? (chosenHere.exists ? chosenHere.layerId : null) : -1;
      covers = coverWork(white, read.elements as PageItem[], layerId, newBorders, new Set(old.map(l => l.tag)));
      // The white may run under the lines over the borders as under every black line.
      newBorders.push(...covers.map(c => ({a: c.a, b: c.b, widthPx: c.widthPx})));
      work = whiteWork(white, read.elements as PageItem[], page.size, layerId, newBorders, new Set(old.map(l => l.tag)));
      const whites = [...work.stale, ...work.marks];
      gone = [...old, ...whites.map(g => ({tag: g.tag, a: g.a, b: g.b, white: true, widthPx: drawnWidth(g.units / PEN_UNITS_PER_PX)}))];
      report.oldLines = borders.length + whites.length;
      if (white.lay && opts.kept) {
        // The layer holds every border when Draw covers every side of every panel on a layer of this plugin's lines only.
        every = white.panels.length > 0 && work.ownLayer && (!!opts.kept.every || !!readShapeMark(pageElements, page.size)?.every);
        mark = nextShapeMark(opts.kept.elements, page.size, opts.kept.shapes, every, opts.kept.under, !!opts.takeMarks);
      }
      report.oldGaps = work.stale.length;
      report.sharedLayer = !!panelLayer && !work.ownLayer;
      if (covers.length > 0) {
        logLine('draw: ' + covers.length + ' lines over borders that the layer does not hold yet');
      }
      if (!target && panelLayer && (work.add.length > 0 || covers.length > 0)) {
        target = panelLayer;
        report.layerName = target.name;
        report.layerId = target.layerId;
      }
      logLine('draw: white gaps: ' + work.add.length + ' new, ' + work.stale.length + ' to take away, the layer holds ' + (work.ownLayer ? 'only this plugin\'s lines' : 'other items too'));
    }
    const at = gone.map(l => findOwnLine(read.elements, l));
    const missing = gone.filter((_l, i) => at[i] < 0);
    if (missing.length > 0) {
      logLine('draw: ' + missing.length + ' old lines not where the plan saw them: ' + missing.map(l => l.tag + ' ' + JSON.stringify([l.a, l.b])).join('; '));
      return end('moved');
    }
    found = gone.map((l, i) => {
      const el = read.elements[at[i]];
      return {
        tag: l.tag,
        a: l.a,
        b: l.b,
        white: l.white,
        widthPx: l.widthPx,
        num: typeof el?.numInPage === 'number' ? el.numInPage : null,
        layerNum: typeof el?.layerNum === 'number' ? el.layerNum : null,
      };
    });
    if (!target && lines.length === 0) {
      // Nothing new to draw: the layer is the one the old lines lie on, when they all lie on one. No layer is made.
      const on = new Set((borders.length > 0 ? found.filter(f => !isShapeMark(f.tag)) : found).map(f => f.layerNum));
      const only = on.size === 1 ? [...on][0] : null;
      const layer = only === null ? undefined : layers.find(l => l.layerId === only);
      if (layer) {
        target = {layerId: layer.layerId, name: layer.name, exists: true};
        report.layerName = layer.name;
        report.layerId = layer.layerId;
      }
    }
    if (target) {
      // Old marks are taken by a lasso of their own after the lines', so the lines' lasso leaves them out like any other item.
      keepOut = lassoKeepOut(read.elements as KeepOutElement[], new Set(at.filter((_i, i) => !isShapeMark(gone[i].tag))), target.layerId);
    }
  }
  /** The new white gap lines, which go in before every other line. */
  const gapParts: ElementLine[] = (work?.add ?? []).map((g, i) => ({part: GAP_LINE_PART + (i + 1), points: [g.a, g.b], penColor: WHITE_PEN, penWidth: g.units}));
  /** The lines over borders, numbered after the planned black lines, which they go in after. */
  const coverParts: ElementLine[] = covers.map((c, i) => ({part: 'b' + (lines.length + i + 1), points: [c.a, c.b], penColor: c.penColor, penWidth: c.units}));
  /** Every new line, in the order it goes in. */
  const drawn = [...gapParts, ...lines.map(l => ({part: l.part, points: [l.a, l.b]})), ...coverParts].map(l => ({part: l.part, a: l.points[0], b: l.points[1]}));
  report.coverLines = coverParts.length;
  report.whiteGaps = gapParts.length;
  /** The panel layer, when it is to lie on top: it gets lines in this Draw, or holds border lines of this plugin. */
  const raise =
    panelLayer && work?.ownLayer && (target?.layerId === panelLayer.layerId || (panelLayer.exists && bordered(pageItems, panelLayer.layerId))) ? panelLayer : null;
  const toRaise = !!raise && raise.exists && !isOnTop(layers, raise.layerId);
  if (drawn.length === 0 && gone.length === 0 && clears.length === 0 && !mark && !toRaise) {
    return end('nothing');
  }
  if (!target && toRaise && drawn.length === 0 && gone.length === 0 && clears.length === 0) {
    target = raise;
    report.layerName = raise!.name;
    report.layerId = raise!.layerId;
  }
  if (mark && drawn.length === 0 && gone.length === 0 && clears.length === 0) {
    // Only the mark: it goes on the layer of the mark it overrules, or on the chosen one. No layer is made for a mark.
    const of = mark.layer;
    const layer = layers.find(l => l.layerId === of);
    const chosenLayer = resolveLayerChoice(layers, opts.layer);
    target = layer ? {layerId: layer.layerId, name: layer.name, exists: true} : chosenLayer?.exists ? chosenLayer : null;
    if (!target) {
      return end('nothing');
    }
    report.layerName = target.name;
    report.layerId = target.layerId;
  }
  const markLine = mark ? markLineOf(markPart(mark.every), mark.settings) : null;
  const markTag = writeTag(drawingId, markPart(mark?.every)) + '|' + (mark?.settings ?? '');
  if (mark) {
    logLine('draw: a mark for the panels without a border' + (mark.every ? ', on a layer with every border' : '') + ': ' + markTag);
  }
  const foundBorders = found.filter(f => !isShapeMark(f.tag));
  // A mark's lasso is told by its tag, ends and layer: the numbers in the read are stale once the lines are lassoed away.
  const foundMarks = found.filter(f => isShapeMark(f.tag)).map(f => ({...f, num: null}));

  // Which way: the sticker way, which one undo takes away, unless a clear is planned or the old lines lie on another layer.
  let undo: UndoWay = 'works';
  const chosen = target?.layerId ?? null;
  if (clears.length > 0) {
    undo = 'clears';
  } else if (chosen === null) {
    // Only when nothing new is drawn: the old lines lie on more than one layer, so no one layer holds them for the lasso.
    undo = 'spread';
  } else if (found.some(f => f.layerNum !== chosen)) {
    undo = 'layers';
  } else if (target && !target.exists && drawn.length > 0 && (opts.newLayerByFile ?? NEW_LAYER_BY_FILE)) {
    undo = 'new-layer';
  } else if (foundBorders.length > 0 && oldLinesLasso(foundBorders, page.size) && !oldLinesLasso(foundBorders, page.size, keepOut)) {
    undo = 'neighbours';
  }

  /** The lines of this Draw as they go in by the sticker or the file: what is new, or the whole layer laid again. */
  type Laid = {parts: ElementLine[]; lines: {tag: string; a: Point; b: Point}[]; markLine: ElementLine | null; markTag: string};
  const fresh: Laid = {
    parts: [...gapParts, ...lines.map(l => ({part: l.part, points: [l.a, l.b], penColor: l.penColor, penWidth: l.units})), ...coverParts],
    lines: drawn.map(l => ({tag: writeTag(drawingId, l.part), a: l.a, b: l.b})),
    markLine,
    markTag,
  };
  /**
   * Every item on the chosen layer, when the whole layer can be taken with one lasso and laid again (TASK-0121): the fresh
   * read lists nothing on it but this plugin's straight lines, every line that goes lies on it, and no clear is planned.
   * Null otherwise.
   */
  const layer =
    clears.length === 0 && target?.exists && foundBorders.length > 0 && found.every(f => f.layerNum === chosen) && isOwnLayer(pageItems, target.layerId)
      ? layerLines(pageItems, target.layerId)
      : null;
  /** How many lines of the layer are laid again, and how many white lines go with them. */
  let relaid = {redrawn: 0, gaps: 0};
  const wholeLayer = (all: LayerLine[]): Laid => {
    const goes = new Set(gone.map(l => findOwnLine(pageElements as ListedElement[], l)));
    const staying = all
      .filter(l => !goes.has(l.at) && !isShapeMark(l.tag) && !(white?.lay && isGapPart(l.part)))
      .sort((a, b) => (a.num ?? a.at) - (b.num ?? b.at));
    const afresh = white?.lay ? whiteAfresh(white, pageItems, page.size, target!.layerId, staying, newBorders, new Set(old.map(l => l.tag))) : work?.add ?? [];
    const gaps: ElementLine[] = afresh.map((g, i) => ({part: GAP_LINE_PART + (i + 1), points: [g.a, g.b], penColor: WHITE_PEN, penWidth: g.units}));
    // Part numbers above every new one, so each line has a tag of its own and is counted when it is looked for.
    const first = gaps.length + lines.length + coverParts.length;
    const kept = staying.map((l, i) => ({
      part: l.part[0] + (first + i + 1),
      points: [correctPoint(l.a, page.size), correctPoint(l.b, page.size)],
      penColor: l.penColor,
      penWidth: l.units,
      settings: l.settings || undefined,
    }));
    const own = [...lines.map(l => ({part: l.part, points: [l.a, l.b], penColor: l.penColor, penWidth: l.units})), ...coverParts];
    // The mark is on the layer the lasso takes, so it is made again, with the shapes of now.
    const marked = !!mark || all.some(l => isShapeMark(l.tag) && !goes.has(l.at));
    const settings = marked ? freshShapeMark([...(opts.kept?.elements ?? []), ...pageElements], page.size, opts.kept?.shapes ?? readShapeMark(pageElements, page.size)?.shapes ?? []) : '';
    const says = markPart(every ?? readShapeMark(pageElements, page.size)?.every);
    // The points as they are written: a line that stays is compared with where it was put, not with its old read.
    const ends = [...gaps, ...kept, ...own].map(o => [o.part, o.points[0], o.points[1]] as const);
    relaid = {redrawn: staying.length, gaps: gaps.length};
    return {
      parts: [...gaps, ...kept, ...own],
      lines: ends.map(([part, a, b]) => ({tag: writeTag(drawingId, part), a, b})),
      markLine: marked ? markLineOf(says, settings) : null,
      markTag: writeTag(drawingId, says) + '|' + settings,
    };
  };
  const build = async (what: Laid, layerNum: number): Promise<Record<string, unknown>[]> => {
    const parts = what.markLine ? [what.markLine, ...what.parts] : what.parts;
    // Each line has its own colour and width; the style only fills in what a line leaves out.
    return parts.length === 0
      ? []
      : timed('draw: makeElements ' + parts.length, () => makeElements(parts, page.page, layerNum, {penColor: BORDER_PEN_COLOR, penWidth: PEN_WIDTH_MIN}, drawingId));
  };

  /** True when the whole layer is taken and laid again. */
  let whole = false;
  // A lasso round the old lines takes every line its rectangle touches. When the read of the layer already shows one that
  // stays in it, that lasso would be refused, after a sticker written for nothing, so the whole layer is taken at once.
  const small = undo === 'works' && layer && foundBorders.length > 0 ? oldLinesLasso(foundBorders, page.size, keepOut) : null;
  const crowded = !!small && !!layer?.some(l => !foundBorders.some(f => f.tag === l.tag) && lassoSureToHold(small, l.a, l.b));
  if ((undo === 'neighbours' || crowded) && layer) {
    logLine(
      'draw: the whole layer is taken at once, because ' +
        (crowded ? 'a lasso round the old lines would also hold a line that stays' : 'another line lies too close to the old lines for a lasso round them'),
    );
    undo = 'works';
    whole = true;
  }
  let laid = whole ? wholeLayer(layer!) : fresh;
  let elements: Record<string, unknown>[] = [];
  if (target) {
    // A sticker's elements must name layer 0; the sticker lands on the open layer.
    elements = await build(laid, undo === 'works' ? STICKER_LAYER : target.layerId);
  }
  /** How far to the left of their places the lines of a sticker are written: 0 but on a landscape page. */
  const leftOf = (what: Laid): number =>
    stickerShift(boundsOf([...what.lines.flatMap(l => [l.a, l.b]), ...(what.markLine?.points ?? [])]), page.size);
  // The sticker file is written before anything on the page changes, so most refusals come while the page is untouched.
  let stickerPath: string | null = null;
  /** Set when the lines of that file were made larger than on the page (`writeStickerForView`). */
  let larger: Larger | undefined;
  /** The sticker of the elements as they are now; its path, or null when it was not written. */
  const writeNew = async (): Promise<string | null> => {
    const made = await writeStickerForView(elements, leftOf(laid), page.size, laid.lines.length > 0);
    larger = made?.larger;
    return made?.path ?? null;
  };
  /** Back to the new lines alone, after the whole layer could not be used. Nothing has been deleted when this is called. */
  const freshAgain = async () => {
    whole = false;
    laid = fresh;
    stickerPath = null;
    elements = await build(fresh, target!.layerId);
  };
  // With nothing new to draw there is no sticker: the lasso takes the old lines away, and one undo brings them back.
  if (undo === 'works' && elements.length > 0) {
    stickerPath = await writeNew();
    if (!stickerPath) {
      if (!whole && drawn.length === 0) {
        // Only the mark: it is left out, so the old lines still go with the lasso and no line is put in by the file.
        elements = [];
      } else {
        undo = 'refused';
        report.refusedStep = 'convertElement2Sticker';
        if (whole) {
          await freshAgain();
        }
      }
    }
  }
  if (undo === 'works') {
    // A selection the user left open (made before they opened the plugin) would be taken for the new lines, or
    // deleted with the old ones. It is closed before another layer is opened.
    await closeLasso();
  }
  const home = pickableLayers(layers).find(l => l.isCurrentLayer)?.layerId ?? null;
  let switched = false;
  /** Opens the layer the user was on again. True when they are left on the chosen layer. */
  const leave = async (): Promise<boolean> => switched && (home === null || !(await openLayer(page, layers, home)));
  /**
   * Ends a Draw whose page is no longer the open one: nothing more is put in. The user's layer is opened again in the file,
   * after a save, and the note is not loaded again, which would empty the undo list.
   */
  const stop = async (turned: Turned, stickerSent = false): Promise<DrawPlanReport> => {
    report.turned = turned;
    report.stickerSent = stickerSent;
    report.undo = null;
    if (switched) {
      report.leftOnLayer = (await accepted('draw: saveCurrentNote', () => PluginNoteAPI.saveCurrentNote())) ? await leave() : true;
    }
    return end('turned');
  };
  if (target && !target.exists) {
    const {layerId, name} = target;
    // For the sticker way insertLayer opens the layer itself. The file way names the layer in every line.
    const opens = undo === 'works';
    layers = [{layerId, name, isCurrentLayer: opens, isVisible: true}, ...layers];
    if (opens && home !== null) {
      const sentAt = Date.now();
      onError.openUsersLayer = async () => {
        // Not inside the load that insertLayer starts, which would write over it.
        await wait(Math.max(0, sentAt + LAYER_LOAD_MS - Date.now()));
        await openLayer(page, layers, home);
      };
    }
    const made = await logged<boolean>('draw: insertLayer ' + layerId, () =>
      PluginFileAPI.insertLayer(page.filePath, page.page, {layerId, name, isCurrentLayer: opens, isVisible: true}),
    );
    if (!made?.success) {
      // No layer was made, so the user's layer is still the open one.
      onError.openUsersLayer = null;
      throw new Error(LAYER_NOT_MADE_MESSAGE);
    }
    report.layerCreated = true;
  }

  if (undo === 'works' && target && !target.exists) {
    switched = true;
    if (!(await openedNewLayer(page, layers, target.layerId))) {
      undo = 'refused';
      report.refusedStep = 'modifyLayers';
    }
  } else if (undo === 'works' && target && home !== target.layerId && (drawn.length > 0 || !!markLine || found.length > 0)) {
    switched = await openLayerForPage(page, layers, target.layerId);
    if (!switched) {
      undo = 'refused';
      report.refusedStep = 'modifyLayers';
    } else {
      // For the log only (TASK-0089): which layer the file now calls the open one. Nothing depends on it.
      const now = await resultOf<Layer[]>('draw: getLayers, after opening ' + target.layerId, () => PluginFileAPI.getLayers(page.filePath, page.page));
      logLine('layer: the file says the open layer is ' + (Array.isArray(now) ? (now.find(l => l.isCurrentLayer)?.layerId ?? 'none') : 'not known'));
    }
  }
  if (undo !== 'works' && whole) {
    await freshAgain();
  }
  /** The old lines and marks a lasso took away; the file way takes the rest. */
  const lassoed = new Set<string>();
  if (undo === 'works' && target) {
    if (!whole && foundBorders.length > 0) {
      say('remove', 'Taking away ' + foundBorders.length + (foundBorders.length === 1 ? ' old line' : ' old lines'), undefined, 3);
      const taken = await lassoAway(foundBorders, page, target.layerId, keepOut);
      if (taken.undo === 'turned') {
        return stop(taken.turned);
      }
      report.lassoHeld = taken.held;
      undo = taken.undo;
      if (taken.undo === 'works') {
        report.oldRemoved = foundBorders.length;
        foundBorders.forEach(f => lassoed.add(f.tag));
      } else {
        report.refusedStep = taken.step;
        // The lasso round the old lines alone caught something else, or came out empty. Nothing was deleted, so the
        // whole layer is tried, with a sticker that holds all of it, written before the lasso.
        if (layer && taken.step !== 'deleteLassoElements' && taken.step !== 'lassoElements') {
          laid = wholeLayer(layer);
          elements = await build(laid, STICKER_LAYER);
          stickerPath = elements.length > 0 ? await writeNew() : null;
          if (stickerPath || elements.length === 0) {
            whole = true;
            undo = 'works';
            report.refusedStep = null;
          } else {
            await freshAgain();
          }
        }
      }
    }
    if (undo === 'works' && whole) {
      const all: FoundOldLine[] = layer!.map(l => ({tag: l.tag, a: l.a, b: l.b, white: l.penColor === WHITE_PEN || isWhiteMarkPart(l.part), widthPx: l.units / PEN_UNITS_PER_PX, num: l.num, layerNum: target!.layerId}));
      say('remove', 'Taking away ' + all.length + (all.length === 1 ? ' line' : ' lines'), undefined, 3);
      const taken = await lassoAway(all, page, target.layerId, [], {left: 0, top: 0, right: page.size.width, bottom: page.size.height});
      if (taken.undo === 'turned') {
        return stop(taken.turned);
      }
      report.lassoHeld = taken.held;
      undo = taken.undo;
      if (taken.undo === 'works') {
        report.oldRemoved = foundBorders.length;
        report.redrawn = relaid.redrawn;
        report.whiteGaps = relaid.gaps;
        all.forEach(f => lassoed.add(f.tag));
      } else {
        report.refusedStep = taken.step;
        await freshAgain();
      }
    }
    if (undo === 'works' && !whole && foundMarks.length > 0) {
      // An old mark that the lasso cannot take stays: the newer mark overrules it, so no Draw goes by the file for it.
      const taken = await lassoAway(foundMarks, page, target.layerId, [], shapeMarkLasso(foundMarks, page.size));
      if (taken.undo === 'turned') {
        return stop(taken.turned);
      }
      if (taken.undo === 'works') {
        foundMarks.forEach(f => lassoed.add(f.tag));
      }
    }
  }
  let held: LandedElement[] | null = null;
  /** The log's line about the size of the sticker, which gets what was read after it (TASK-0188). */
  let sized: string | null = null;
  if (undo === 'works' && stickerPath) {
    if (laid.lines.length > 0) {
      say('draw', 'Drawing ' + laid.lines.length + (laid.lines.length === 1 ? ' line' : ' lines'), undefined, PLACE_SECONDS);
    }
    const placed = await placeSticker(
      page,
      stickerPath,
      laid.lines.length > 0 ? laid.lines : [{tag: laid.markTag, a: SHAPE_MARK_POINTS[0], b: SHAPE_MARK_POINTS[1]}],
      laid.markLine ? laid.markLine.points : [],
      // Every element of the sticker: its lines, and the mark.
      laid.lines.length > 0 ? [...laid.lines.map(l => l.tag), ...(laid.markLine ? [laid.markTag] : [])] : [laid.markTag],
      leftOf(laid),
      larger,
    );
    if (placed.undo === 'turned') {
      return stop(placed.turned, placed.sent);
    }
    // A mark that is not where it belongs does no harm, since it is read by its tag; nothing goes by the file for it.
    if (laid.lines.length > 0) {
      undo = placed.undo;
      report.refusedStep = placed.step;
      held = placed.held ?? null;
      sized = placed.size ?? null;
    }
  }
  if (undo === 'refused' && laid.lines.length === 0 && gone.length === 0 && clears.length === 0 && laid.markLine) {
    // Only the mark, and its layer could not be opened: it is left out.
    undo = 'works';
    stickerPath = null;
    elements = [];
  }
  report.undo = undo;
  report.written = laid.lines;

  if (undo === 'works' || undo === 'lost') {
    report.inserted = undo === 'works' ? lines.length : 0;
    report.coverLines = undo === 'works' ? coverParts.length : 0;
    // The page holds lines the file does not yet, so the note is saved before the layer changes in the file.
    const kept = await accepted('draw: saveCurrentNote', () => PluginNoteAPI.saveCurrentNote());
    if (undo === 'works' && stickerPath && laid.lines.length > 0) {
      // One read of the page, which both checks use.
      let read: Promise<LandedElement[]> | null = null;
      const freshRead = () => inTime(DRAW_READ_LIMIT_MS, 'the page read after the sticker', listElements(page, false) as Promise<LandedElement[]>);
      const readPage = () => (read ??= freshRead());
      const orNull = (reading: Promise<LandedElement[]>) =>
        reading.catch(e => {
          logLine('sticker: ' + messageOf(e));
          return null;
        });
      if (target) {
        const checked = await checkLanding(laid.lines.map(l => l.tag), target, held, switched, layers, readPage);
        report.landing = checked.landing;
        report.landedOn = checked.landedOn;
      }
      const lies = await lieOff(laid.lines, await orNull(readPage()), () => orNull(freshRead()), page.size);
      if (lies.off) {
        report.misplaced = true;
      }
      if (lies.small) {
        report.wrongSize = true;
      }
      if (sized) {
        const share = readShare(laid.lines, lies.after && [...lies.after]);
        logLine(sized + ', read after: ' + (share === null ? 'no line found' : 'lines at ' + Math.round(share * 1000) / 1000 + ' of their length'));
        sized = null;
      }
    }
    if (sized) {
      logLine(sized + ', read after: nothing, the Draw did not get that far');
      sized = null;
    }
    // The layer goes on top only after the new lines are saved and known to lie on it.
    if (undo === 'works' && raise && !landingProblem(report) && !report.wrongSize) {
      const raised = kept ? await raiseLayer(page, raise.layerId) : null;
      report.onTop = raised?.onTop ?? 'failed';
      report.onTopName = raise.name;
      layers = raised?.layers ?? layers;
    }
    report.leftOnLayer = kept ? await leave() : switched;
    return end('drawn');
  }

  // The file way.
  if (switched || report.oldRemoved > 0) {
    // The page changed where the file has not (old lines lassoed away), so the note is saved before the file changes.
    await accepted('draw: saveCurrentNote', () => PluginNoteAPI.saveCurrentNote());
  }
  // The mark goes in by the file only beside other lines: insertElements takes the hidden strokes off the page, so it is
  // never called for the mark alone.
  // When the whole layer was lassoed and the sticker then failed, `elements` holds all of it, and all of it goes in.
  const fileElements = chosen === null || laid.lines.length === 0 ? [] : elements.map(el => ({...el, layerNum: chosen}));
  /** After a refusal: opens the user's layer again when the sticker way opened another, and reloads. */
  const settle = async (): Promise<boolean> => {
    report.leftOnLayer = await leave();
    return reload();
  };
  if (toDelete.length > 0) {
    const turned = await turnedAway(page);
    if (turned) {
      return stop(turned);
    }
    say('remove', 'Removing ' + toDelete.length + (toDelete.length === 1 ? ' item' : ' items'), undefined, 3);
    const del = await logged<boolean>('draw: deleteElements ' + toDelete.length, () => PluginFileAPI.deleteElements(page.filePath, page.page, toDelete));
    if (!worked(del)) {
      report.reloaded = report.layerCreated || switched ? await settle() : false;
      return end('not-removed');
    }
    report.removed = toDelete.length;
  }
  if (fileElements.length > 0) {
    const turned = await turnedAway(page);
    if (turned) {
      return stop(turned);
    }
    say('draw', 'Drawing ' + laid.lines.length + (laid.lines.length === 1 ? ' line' : ' lines'), undefined, Math.max(1, fileElements.length * INSERT_SECONDS_PER_LINE));
    const res = await logged<boolean>('draw: insertElements ' + fileElements.length, () => PluginFileAPI.insertElements(page.filePath, page.page, fileElements));
    if (!worked(res)) {
      if (report.redrawn) {
        // No reload: it would empty the undo list, which is what brings the lassoed lines back.
        report.leftOnLayer = await leave();
      } else {
        report.reloaded = await settle();
      }
      return end('not-drawn');
    }
    report.inserted = lines.length;
    report.coverLines = coverParts.length;
  }
  if (raise) {
    const raised = await raiseLayer(page, raise.layerId);
    report.onTop = raised.onTop;
    report.onTopName = raise.name;
    layers = raised.layers ?? layers;
  }
  report.reloaded = await reload();
  // After the reload, which gives the read the note's list of now. Every line laid is looked for, new or not.
  if (report.redrawn && fileElements.length > 0) {
    report.linesMissing = !(await readWith(page, laid.lines.map(l => l.tag)));
  }
  const rest = gone.filter(l => !lassoed.has(l.tag));
  if (rest.length > 0) {
    const tags = [...laid.lines.map(l => l.tag), ...(laid.markLine && fileElements.length > 0 ? [laid.markTag] : [])];
    const taken = await takeOldLines(page, tags, rest);
    if (taken.turned && report.inserted === 0) {
      // Nothing new is on the page: it stops as at the other writes. With new lines in, the old ones are only kept.
      return stop(taken.turned);
    }
    report.oldRemoved += taken.removed;
    report.oldKept = taken.kept;
    if (taken.deleted > 0) {
      report.reloaded = await reload();
    }
  }
  if (switched) {
    // The user's layer, opened again in the file, is shown once the note loads again.
    report.reloaded = (await settle()) && report.reloaded;
  }
  return end('drawn');
}

/**
 * The page, read until every one of these tags is on it: the device can give the list from before an insert for a moment
 * after it. Null when they are not all found.
 */
async function readWith(page: PageInfo, tags: string[]): Promise<Record<string, any>[] | null> {
  for (let i = 0; i < READ_BACK_TRIES; i++) {
    if (i > 0) {
      await new Promise<void>(resolve => setTimeout(resolve, READ_BACK_WAIT_MS));
    }
    let read: Record<string, any>[];
    try {
      read = await listElements(page, false);
    } catch {
      continue;
    }
    const held = new Set(read.map(el => el?.userData));
    if (tags.every(t => held.has(t))) {
      return read;
    }
    logLine('draw: read back ' + (i + 1) + ': new lines not found yet');
  }
  return null;
}

/** True when the layer holds a border line of this plugin. */
const bordered = (items: PageItem[], layerId: number): boolean =>
  items.some(el => {
    const tag = readTag(el.userData);
    return el.layerNum === layerId && !!tag && isOwnMark(tag.mark) && /^b[0-9]+$/.test(tag.part);
  });

/**
 * Takes this plugin's old lines off the page after the new lines went in. The page is read until every new line (by its
 * tag) is found: the device can give the list from before the insert for a moment after it. Only then are the old lines
 * found again in that read, by their tags and ends, and deleted by their numbers in it, in one call. When the new lines
 * are never found, nothing is deleted.
 */
async function takeOldLines(
  page: PageInfo,
  newTags: string[],
  old: {tag: string; a: Point; b: Point; white?: boolean}[],
): Promise<{removed: number; kept: OldLinesKept | null; deleted: number; turned?: Turned}> {
  const borders = old.filter(l => !isShapeMark(l.tag)).length;
  // A mark left behind does no harm, since the newer one overrules it, so only border lines are reported as kept.
  const keptAs = (why: OldLinesKept, removed: number) => (removed < borders ? why : null);
  say('remove', 'Checking the new lines', undefined, 3);
  const list = await readWith(page, newTags);
  if (!list) {
    logLine('draw: the new lines were not found, so the old lines were kept');
    return {removed: 0, kept: keptAs('not-found', 0), deleted: 0};
  }
  const found = list;
  const numbers: number[] = [];
  let removed = 0;
  for (const l of old) {
    const at = findOwnLine(found, l);
    if (at >= 0) {
      const tag = readTag(found[at]?.userData);
      // Never delete an element without this plugin's tag on this route.
      if (tag && isOwnMark(tag.mark)) {
        const n = found[at].numInPage;
        // The list's own order can differ from the page's numbers: with no number, which item would go is not known.
        if (typeof n !== 'number') {
          logLine('draw: an old line has no number in the page, so the old lines were kept');
          return {removed: 0, kept: keptAs('refused', 0), deleted: 0};
        }
        if (!numbers.includes(n)) {
          numbers.push(n);
          removed += isShapeMark(l.tag) ? 0 : 1;
        }
      }
    }
  }
  if (numbers.length === 0) {
    return {removed: 0, kept: keptAs('refused', 0), deleted: 0};
  }
  const turned = await turnedAway(page);
  if (turned) {
    return {removed: 0, kept: keptAs('refused', 0), deleted: 0, turned};
  }
  say('remove', 'Taking away ' + numbers.length + (numbers.length === 1 ? ' old line' : ' old lines'), undefined, 3);
  const del = await logged<boolean>('draw: deleteElements old lines ' + numbers.length, () => PluginFileAPI.deleteElements(page.filePath, page.page, numbers));
  if (!worked(del)) {
    return {removed: 0, kept: keptAs('refused', 0), deleted: 0};
  }
  return {removed, kept: keptAs('refused', removed), deleted: numbers.length};
}

// ---- The picture of the page ----------------------------------------------------------------------------------------

type InkMap = CellGrid & {width: number; height: number};
/** Ink maps by the template's name and md5 and the size of the page. Module state survives closing and reopening the plugin screen, not a plugin restart. */
const inkMaps = new Map<string, {map: InkMap; pixels: InkPixels | null}>();

/**
 * The plugin's own Android module that decodes the template picture (TemplateDecoderModule.kt in
 * android/app/src/main/java/com/comicpanels/). The name is this plugin's own: every plugin runs in one host process.
 */
export const TEMPLATE_DECODER_MODULE = 'ComicPanelsTemplateDecoder';
/** How long the native decode usually takes, in seconds, for the bar on the screen. The JavaScript decode takes about 26. */
const TEMPLATE_SECONDS_NATIVE = 1;

/** The module's answer. `wallMs` comes only with the walls (a cell above 1): the time spent leaving out thin template lines. */
type NativeInkMap = {width: number; height: number; cols: number; rows: number; cell: number; bits: string; ms: number; wallMs?: number; dark?: string; light?: string};
type NativeDecoder = {inkMapFromPng(path: string, cell: number): Promise<NativeInkMap>};

/**
 * Decodes the template picture in the plugin's Android module, which runs the platform's own PNG decoder (about half a
 * second instead of about 25 s). Returns null, after logging why, when the module is missing or fails; the caller then
 * decodes in JavaScript. With the map comes the template's ink pixel by pixel (a second answer of the module, one bit per
 * pixel), which places merge lines on a border's own pixels (TASK-0026); it is null, after logging why, when that answer
 * fails, and the lines then lie on the 4 px cells as before.
 */
async function decodeTemplateNative(path: string): Promise<{map: InkMap; pixels: InkPixels | null} | null> {
  try {
    const mod = (NativeModules as Record<string, unknown>)[TEMPLATE_DECODER_MODULE] as NativeDecoder | undefined;
    if (!mod || typeof mod.inkMapFromPng !== 'function') {
      logLine('panel: native decode unavailable: module not found');
      return null;
    }
    const t = Date.now();
    const r = await mod.inkMapFromPng(path, CELL);
    if (!r || r.cell !== CELL || !(r.width > 0) || !(r.height > 0) || r.cols !== Math.ceil(r.width / CELL) || r.rows !== Math.ceil(r.height / CELL)) {
      throw new Error('the module answered a grid that does not match its picture');
    }
    if (typeof r.wallMs !== 'number') {
      // A module built before TASK-0032 keeps thin template lines; the JavaScript read leaves them out.
      throw new Error('the module did not leave out thin template lines');
    }
    const grid = unpackInkBits(r.bits, r.cols, r.rows, r.cell);
    logLine('panel: native decode ' + (Date.now() - t) + ' ms (in Kotlin ' + Math.round(r.ms) + ' ms)');
    console.log(templateWallsLine('native', r.width, r.height, r.wallMs));
    const map = {...grid, width: r.width, height: r.height};
    return {map, pixels: await nativePixels(mod, path, r.width, r.height)};
  } catch (e) {
    logLine('panel: native decode unavailable: ' + messageOf(e));
    return null;
  }
}

/** The template's ink pixel by pixel from the Android module (cell 1), or null after logging why. */
async function nativePixels(mod: NativeDecoder, path: string, width: number, height: number): Promise<InkPixels | null> {
  try {
    const t = Date.now();
    const r = await mod.inkMapFromPng(path, 1);
    if (!r || r.cell !== 1 || r.width !== width || r.height !== height || r.cols !== width || r.rows !== height) {
      throw new Error('the module answered pixels that do not match its picture');
    }
    const read = (bits: string) => inkPixelsFromBits(bits, width, height, line => logLine('panel: native pixels: ' + line));
    const pixels = withGreys(read(r.bits), r.dark ? read(r.dark) : null, r.light ? read(r.light) : null);
    logLine('panel: native pixels ' + (Date.now() - t) + ' ms (in Kotlin ' + Math.round(r.ms) + ' ms)');
    return pixels;
  } catch (e) {
    logLine('panel: native pixels unavailable: ' + messageOf(e) + '; the template is read again at the next opening');
    return null;
  }
}

/**
 * The page template as an ink map (one cell per 4 x 4 pixels), from the cache when this template was read before.
 * First time: the SDK renders the template to a PNG in the plugin's own folder, and the plugin's Android module decodes
 * it (about half a second). When that module is missing or fails, the plugin reads the file with fetch and decodes it
 * with pako and its own row unfilter (about 25 s on the device). Then the file is deleted.
 */
async function readTemplateInkMap(
  page: PageInfo,
  onReading?: () => void,
): Promise<{map: InkMap; pixels: InkPixels | null; timings: TemplateTimings}> {
  await ensurePermission(FILE_READ);
  const info = (await PluginFileAPI.getNotePageTemplate(page.filePath, page.page)) as ApiResponse<{name?: string; md5?: string}>;
  if (!info?.success || !info.result) {
    throw new Error('getNotePageTemplate failed: ' + describeError(info));
  }
  // Every built-in template has the md5 "0" (seen on a Manta, TASK-0215), so the name and the size of the page count too.
  const key = [info.result.name || 'template', info.result.md5 || '', page.size.width + 'x' + page.size.height].join('-');
  const hit = inkMaps.get(key);
  if (hit) {
    return {map: hit.map, pixels: hit.pixels, timings: {cached: true, generateMs: 0, readMs: 0, decodeMs: 0, strokesMs: null, strokeCount: null}};
  }
  onReading?.();
  say('template', TEMPLATE_STEP, 0, TEMPLATE_SECONDS_NATIVE);
  const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
  if (!dir) {
    throw new Error('The plugin has no folder to write the template picture to.');
  }
  const path = (dir.endsWith('/') ? dir : dir + '/') + 'template-' + key.replace(/[^A-Za-z0-9_-]/g, '') + '.png';
  const t0 = Date.now();
  const gen = (await timed('panel: generateNoteTemplatePng', () => PluginFileAPI.generateNoteTemplatePng(page.filePath, page.page, path))) as ApiResponse<boolean>;
  if (!gen?.success || gen.result === false) {
    throw new Error('generateNoteTemplatePng failed: ' + describeError(gen));
  }
  const t1 = Date.now();
  const native = await decodeTemplateNative(path);
  let map: InkMap;
  let pixels: InkPixels | null;
  let t2 = Date.now();
  if (native) {
    ({map, pixels} = native);
    // The native read has no file read of its own: its time counts as the decode.
    say('template', TEMPLATE_STEP, 1, TEMPLATE_SECONDS_NATIVE);
    t2 = t1;
  } else {
    const bytes = new Uint8Array(await (await fetch('file://' + path)).arrayBuffer());
    t2 = Date.now();
    // decodeTemplate tells the screen the JavaScript decode's 26 s from its first part on. It reads one cell per pixel,
    // which gives the pixels, kept whole for trueBorder. The walls leave out thin template lines and are pooled into 4 px cells.
    const fine = await decodeTemplate(bytes, TEMPLATE_STEP, 1);
    pixels = inkPixelsFromGrid(fine);
    const tw = Date.now();
    map = {...templateWalls(fine, CELL), width: fine.width, height: fine.height};
    console.log(templateWallsLine('JavaScript', fine.width, fine.height, Date.now() - tw));
  }
  const t3 = Date.now();
  try {
    await FileUtils.deleteFile(path);
  } catch {
    // the file is small; leaving it does no harm
  }
  // A template whose pixels could not be read is not kept, so the next read tries again (TASK-0092).
  if (pixels !== null) {
    inkMaps.set(key, {map, pixels});
  }
  return {map, pixels, timings: {cached: false, generateMs: t1 - t0, readMs: t2 - t1, decodeMs: t3 - t2, strokesMs: null, strokeCount: null}};
}


/**
 * The template of the page as an ink map. The decode takes about 26 s, so the tablet is kept awake while it runs. `saved`
 * true skips the save first, as in `readLayers`.
 */
export async function readTemplateMap(
  page: PageInfo,
  saved: boolean = false,
): Promise<{map: CellGrid | null; pixels: InkPixels | null; note: string | null; timings: TemplateTimings | null}> {
  try {
    if (!saved) {
      await timed('panel: save note', () => saveNote());
    }
    const {map, pixels, timings} = await timed('panel: template', () => whileAwake(holdMs(26), () => readTemplateInkMap(page)));
    if (Math.abs(map.width - page.size.width) > 1 || Math.abs(map.height - page.size.height) > 1) {
      return {map: null, pixels: null, note: TEMPLATE_SIZE_MESSAGE, timings};
    }
    return {map, pixels, note: null, timings};
  } catch (e) {
    logLine('panel: template failed: ' + messageOf(e));
    return {map: null, pixels: null, note: TEMPLATE_UNREADABLE_MESSAGE, timings: null};
  }
}

/** A straight line's width on the page: a white mark of this plugin shows narrower than it was asked for (`drawnWidth`). */
function shownWidthPx(el: Record<string, any>, held: number): number | undefined {
  const w = strokeWidthPx(el, held);
  return w !== undefined && el.geometry?.penColor === WHITE_PEN && tagMarkOf(el.userData) !== null ? drawnWidth(w) : w;
}

/**
 * An element's drawn width in page pixels, or undefined: a line's `penWidth`, which is that of the page. A pen stroke has
 * only its `thickness`, which the Supernote gives `held` times as large (`heldBy`, TASK-0194).
 */
function strokeWidthPx(el: Record<string, any>, held: number): number | undefined {
  const t = typeof el?.geometry?.penWidth === 'number' ? el.geometry.penWidth : typeof el?.thickness === 'number' ? el.thickness / held : undefined;
  return t !== undefined && t > 0 ? t / PEN_UNITS_PER_PX : undefined;
}

/**
 * Lines are painted in the order of the list the Supernote gives, which was the order drawn on the one page seen. The numbers
 * in the page are not: after two Draws the second one's items had numbers from 16 and the first one's from 690. Where the
 * two disagree, the log says so.
 */
function logOrder(list: Record<string, any>[]): void {
  let last = -Infinity;
  let against = 0;
  let first = '';
  for (const [at, el] of list.entries()) {
    const num = el?.numInPage;
    if (typeof num !== 'number') {
      continue;
    }
    if (num < last) {
      against++;
      first = first || 'place ' + at + ' in the list has number ' + num + ' after ' + last;
    }
    last = num;
  }
  if (against > 0) {
    logLine('order: the numbers run against the list ' + against + ' times, first: ' + first + '; painted in the order of the list');
  }
}

/**
 * Every element of the page, read once: one getElements call, then the points of each straight line and each white
 * freehand stroke. Dark freehand strokes are never walls, so their points are not read (that takes seconds on a busy page).
 * The walls for any set of ticks are worked out from this list in memory (plan.ts), so ticking a layer makes no device call.
 * `listed` is the list `readOwnList` read a moment before in the same opening; the page is then not listed again.
 */
export async function readPageElements(page: PageInfo, listed?: Record<string, any>[]): Promise<ReadElement[]> {
  const list = listed ?? (await listElements(page, false));
  logOrder(list);
  const held = heldBy(Dimensions.get('window'), page.size);
  const out: ReadElement[] = [];
  for (const [ref, el] of list.entries()) {
    // The place in the list, not the number in the page: see logOrder. The number stays in `el`, which the deletes use.
    const order = ref;
    const pts = el?.geometry?.points;
    if (Array.isArray(pts) && pts.length >= 2) {
      // The walls read the thickness off the element (panels.ts), and held the other way it is given too large.
      if (typeof el.geometry.penWidth === 'number' && el.geometry.penWidth > 0 && el.thickness !== el.geometry.penWidth) {
        el.thickness = el.geometry.penWidth;
      }
      out.push({ref, el, points: pts as Point[], white: el.geometry?.penColor === WHITE_PEN, order, straight: true, widthPx: shownWidthPx(el, held)});
      continue;
    }
    const acc = el?.stroke?.points;
    if (el?.stroke?.penColor === WHITE_PEN && acc && typeof acc.size === 'function') {
      const n = await acc.size();
      const points = n > 0 ? ((await acc.getRange(0, n)) as Point[]) : [];
      out.push({ref, el, points: points.length > 0 ? points : null, white: true, order, straight: false, widthPx: strokeWidthPx(el, held)});
      continue;
    }
    out.push({ref, el, points: null, white: false, order, straight: false});
  }
  return out;
}

/** The picture the page shows or last showed; the next picture deletes it. */
let picturePath: string | null = null;
/** The number of the last picture asked for. Each opening asks for one picture. */
let picturesAsked = 0;

/**
 * A picture of the page, with its template, in the plugin's own folder; null when it cannot be made. Saves the note first;
 * `saved` true skips that save, as in `readLayers`. Each opening asks for one picture. A picture that answers after a later
 * opening asked for its own belongs to an opening nobody sees: only its own file is deleted and it answers null, so it never
 * deletes the picture of a later opening, whichever the Supernote answers first (TASK-0092).
 */
export async function makePagePicture(page: PageInfo, saved: boolean = false): Promise<string | null> {
  const mine = ++picturesAsked;
  try {
    if (!saved) {
      await timed('panel: save note', () => saveNote());
    }
    const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
    if (!dir) {
      throw new Error('The plugin has no folder to write the picture to.');
    }
    const path = (dir.endsWith('/') ? dir : dir + '/') + 'picker-' + Date.now() + '-' + mine + '.png';
    const res = (await timed('panel: generateNotePng', () =>
      PluginFileAPI.generateNotePng({notePath: page.filePath, page: page.page, times: 1, pngPath: path, type: 1}),
    )) as ApiResponse<boolean>;
    if (!res?.success || res.result === false) {
      logFailure('generateNotePng', res);
      return null;
    }
    if (mine !== picturesAsked) {
      logLine('picture dropped, a later opening asked for its own: ' + path);
      try {
        await FileUtils.deleteFile(path);
      } catch {
        // a leftover picture is small
      }
      return null;
    }
    logLine('picture made: ' + path);
    const old = picturePath;
    picturePath = path;
    if (old) {
      try {
        await FileUtils.deleteFile(old);
      } catch {
        // a leftover picture is small
      }
    }
    return 'file://' + path;
  } catch (e) {
    logLine('panel: picture failed: ' + messageOf(e));
    return null;
  }
}

// ---- Draw as: Template ----------------------------------------------------------------------------------------------

/**
 * Runs one device call that answers a bare value (FileUtils, getPluginDirPath) and logs its answer and time with the
 * prefix CPTIME. A throw gives undefined.
 */
async function bareCall(label: string, run: () => Promise<unknown>): Promise<unknown> {
  const t = Date.now();
  let shown = 'threw';
  try {
    const value = await run();
    shown = JSON.stringify(value) ?? String(value);
    return value;
  } catch (e) {
    shown = 'threw: ' + messageOf(e);
    return undefined;
  } finally {
    logLine(label + ': ' + (shown.length > 200 ? shown.slice(0, 200) + '…' : shown) + ', ' + (Date.now() - t) + ' ms');
  }
}

/** A device call answered with {success, result}: its result when it worked, else null. Never throws. */
async function resultOf<T>(label: string, run: () => Promise<unknown>): Promise<T | null> {
  try {
    const res = await logged<T>(label, run);
    return worked(res) ? ((res?.result ?? null) as T | null) : null;
  } catch {
    return null;
  }
}

/** The size of an item's point list (`size()` of its accessor), or null when it cannot be read. The library answers -1 for an empty list. */
async function listSize(acc: unknown): Promise<number | null> {
  try {
    const size = (acc as {size?: () => Promise<unknown>} | null)?.size;
    if (typeof size !== 'function') {
      return null;
    }
    const n = await size.call(acc);
    return typeof n === 'number' ? n : null;
  } catch {
    return null;
  }
}

/** The plugin's own folder without a slash at the end, or null. */
async function ownFolder(): Promise<string | null> {
  const dir = await bareCall('template: getPluginDirPath', () => PluginManager.getPluginDirPath());
  return typeof dir === 'string' && dir !== '' ? dir.replace(/\/+$/, '') : null;
}

/** The Kotlin module that reads a part of a note file, backs it up and adds to its end (FileBytesModule.kt), or null. */
const FILE_BYTES_MODULE = 'ComicPanelsFileBytes';
type FileBytes = {
  fileSize(path: string): Promise<number>;
  readRange(path: string, start: number, length: number): Promise<string>;
  inode(path: string): Promise<number>;
  copyNote(from: string, to: string, replace: boolean, info: string): Promise<boolean>;
  appendToNote(path: string, length: number, end: string, data: string): Promise<boolean>;
  cutNote(path: string, length: number, end: string, start: string, added: number, size: number): Promise<boolean>;
  writeBytes(path: string, data: string): Promise<boolean>;
};
/** Base64 to bytes: with the engine's own atob where there is one, which is much quicker. */
function fromBase64(data: string): Uint8Array {
  const builtIn = (globalThis as {atob?: (s: string) => string}).atob;
  if (!builtIn) {
    return decodeBase64(data);
  }
  const binary = builtIn(data);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}
const fileBytes = (): FileBytes | null => ((NativeModules as Record<string, unknown>)[FILE_BYTES_MODULE] as FileBytes | undefined) ?? null;

/**
 * The Supernote as the template run uses it (template-run.ts). Every call logs one CPTIME line with its answer and time,
 * and none throws. `deleteFile` deletes only in the plugin's own folder: the plugin does not ask for the permission to
 * delete files, and never deletes a file of the user's or one in MyStyle.
 */
export const templateDevice: TemplateDevice = {
  permit: async () => {
    try {
      await ensurePermission(FILE_READ);
      await ensurePermission(FILE_WRITE);
      return true;
    } catch (e) {
      logLine('template: permission: ' + messageOf(e));
      return false;
    }
  },
  saveNote: () => accepted('template: saveCurrentNote', () => PluginNoteAPI.saveCurrentNote()),
  pluginDir: () => ownFolder(),
  layers: async (notePath, page) => {
    const list = await resultOf<Layer[]>('template: getLayers ' + page, () => PluginFileAPI.getLayers(notePath, page));
    return Array.isArray(list) ? list : null;
  },
  elements: async (notePath, page, counts) => {
    const list = await resultOf<DeviceElement[]>('template: getElements ' + page, () => PluginFileAPI.getElements(page, notePath));
    if (!Array.isArray(list)) {
      return null;
    }
    if (!counts) {
      return list;
    }
    // Copies, so the items as read are never sent back with fields of the plugin's own.
    const out: DeviceElement[] = [];
    for (const el of list) {
      if (el?.type === 0) {
        out.push({...el, pointCount: await listSize((el.stroke as Record<string, unknown> | null)?.points), contourCount: await listSize(el.contoursSrc)});
      } else {
        out.push({...el});
      }
    }
    return out;
  },
  pageCount: async notePath => {
    const n = await resultOf<number>('template: getNoteTotalPageNum', () => PluginFileAPI.getNoteTotalPageNum(notePath));
    return typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : null;
  },
  exists: async path => {
    const value = await bareCall('template: exists ' + path, () => FileUtils.exists(path));
    return typeof value === 'boolean' ? value : null;
  },
  makeDir: async path => (await bareCall('template: makeDir ' + path, () => FileUtils.makeDir(path))) === true,
  // FileUtils.listFiles answers null for an empty folder and rejects one that does not exist; for each file it gives
  // {path, type} (RTNFileModule.listFiles, sn-plugin-lib 0.2.5). On the tablet with 0.0.20 the empty MyStyle/Comic Panels
  // answered null and stopped every template (TASK-0090). A throw comes back as undefined from bareCall: not listed.
  listFiles: async folder => {
    const value: unknown = await bareCall('template: listFiles ' + folder, () => FileUtils.listFiles(folder));
    if (value === null) {
      return [];
    }
    if (!Array.isArray(value)) {
      return null;
    }
    return value
      .map(entry => (typeof entry === 'string' ? entry : typeof entry?.path === 'string' ? (entry.path as string) : null))
      .filter((p): p is string => p !== null);
  },
  copyFile: async (from, to) => (await bareCall('template: copyFile ' + from + ' -> ' + to, () => FileUtils.copyFile(from, to))) === true,
  deleteFile: async path => {
    if (!isInFolder(path, await ownFolder())) {
      logLine('template: refused to delete ' + path + ': not in the plugin folder');
      return false;
    }
    await bareCall('template: deleteFile ' + path, () => FileUtils.deleteFile(path));
    return (await bareCall('template: exists ' + path, () => FileUtils.exists(path))) === false;
  },
  fileMd5: async path => {
    const value = await bareCall('template: getFileMD5 ' + path, () => FileUtils.getFileMD5(path));
    return typeof value === 'string' && value.trim() !== '' ? value.trim().toLowerCase() : null;
  },
  clearLayer: (notePath, page, layerId) => accepted('template: clearLayerElements ' + layerId, () => PluginFileAPI.clearLayerElements(notePath, page, layerId)),
  deleteElements: (notePath, page, nums) => accepted('template: deleteElements ' + nums.length, () => PluginFileAPI.deleteElements(notePath, page, nums)),
  makeTemplatePicture: (notePath, page, pngPath) =>
    accepted('template: generateNoteTemplatePng ' + pngPath, () => PluginFileAPI.generateNoteTemplatePng(notePath, page, pngPath)),
  createNote: (notePath, template, portrait) =>
    accepted('template: createNote ' + notePath, () => PluginFileAPI.createNote({notePath, template, mode: 0, isPortrait: portrait})),
  pageSize: async (notePath, page) => {
    const size = await resultOf<{width?: unknown; height?: unknown}>('template: getPageSize ' + page, () => PluginFileAPI.getPageSize(notePath, page));
    return size && typeof size.width === 'number' && typeof size.height === 'number' ? {width: size.width, height: size.height} : null;
  },
  makePicture: (notePath, page, pngPath) =>
    accepted('template: generateNotePng ' + pngPath, () => PluginFileAPI.generateNotePng({notePath, page, times: 1, pngPath, type: 1})),
  pageTemplateName: async (notePath, page) => {
    const t = await resultOf<{name?: unknown}>('template: getNotePageTemplate ' + page, () => PluginFileAPI.getNotePageTemplate(notePath, page));
    return t && typeof t === 'object' && typeof t.name === 'string' ? t.name : null;
  },
  pageTemplateMd5: async (notePath, page) => {
    const t = await resultOf<{md5?: unknown}>('template: getNotePageTemplate ' + page, () => PluginFileAPI.getNotePageTemplate(notePath, page));
    if (t === null || typeof t !== 'object') {
      // The read failed: never taken for "no template" (TASK-0096, review finding 6).
      return null;
    }
    const md5 = typeof t.md5 === 'string' || typeof t.md5 === 'number' ? String(t.md5) : '';
    // The answer is the picture's MD5, "_" and the number of the file on the disk (REF-0011); '' when it names none.
    return md5.split('_')[0].trim().toLowerCase();
  },
  openPage: async () => {
    const filePath = await resultOf<string>('template: getCurrentFilePath', () => PluginCommAPI.getCurrentFilePath());
    const page = await resultOf<number>('template: getCurrentPageNum', () => PluginCommAPI.getCurrentPageNum());
    return typeof filePath === 'string' && typeof page === 'number' ? {filePath, page} : null;
  },
  setLayers: (notePath, page, layers) =>
    accepted('template: modifyLayers ' + page, () =>
      PluginFileAPI.modifyLayers(
        notePath,
        page,
        layers.map(l => ({layerId: l.layerId, name: l.name, isCurrentLayer: l.isCurrentLayer === true, isVisible: l.isVisible !== false})),
      ),
    ),
  fileSize: async path => {
    const mod = fileBytes();
    return mod ? mod.fileSize(path).catch(() => null) : null;
  },
  readRange: async (path, start, length) => {
    const mod = fileBytes();
    return mod ? mod.readRange(path, start, length).then(fromBase64, () => null) : null;
  },
  fileNumber: async path => {
    const mod = fileBytes();
    return mod ? mod.inode(path).catch(() => null) : null;
  },
  keepBackup: async (notePath, page) => {
    const mod = fileBytes();
    const dir = await ownFolder();
    if (!mod || dir === null) {
      return false;
    }
    try {
      const size = await mod.fileSize(notePath);
      const info = JSON.stringify({note: notePath, page: page + 1, date: new Date().toISOString(), size});
      return (await mod.copyNote(notePath, dir + '/' + BACKUP_FILE, true, info)) === true;
    } catch (e) {
      logLine('template: the backup of the note: ' + messageOf(e));
      return false;
    }
  },
  writeFile: async (path, data) => {
    const mod = fileBytes();
    return mod ? mod.writeBytes(path, encodeBase64(data)).then(ok => ok === true, () => false) : false;
  },
  appendToNote: async (path, length, end, data) => {
    const mod = fileBytes();
    if (!mod) {
      return false;
    }
    try {
      return await mod.appendToNote(path, length, encodeBase64(end), encodeBase64(data));
    } catch (e) {
      logLine('template: appendToNote: ' + messageOf(e));
      return null;
    }
  },
  cutNote: async (path, length, end, start, added, size) => {
    const mod = fileBytes();
    if (!mod) {
      return false;
    }
    try {
      return await mod.cutNote(path, length, encodeBase64(end), encodeBase64(start), added, size);
    } catch (e) {
      logLine('template: cutNote: ' + messageOf(e));
      return false;
    }
  },
  keepRunMark: mark => markRun(JSON.stringify({...mark, how: 'update'})),
  deleteOpenPageItems: (page, layerId, nums) =>
    accepted('template: deletePageElements ' + nums.length + ' on layer ' + layerId, () => PluginCommAPI.deletePageElements(nums, page, layerId)),
  paintPicture: async (png, spec, oldPath) => {
    const mod = (NativeModules as Record<string, unknown>)[TEMPLATE_DECODER_MODULE] as {panelPicture?: (...args: unknown[]) => Promise<unknown>} | undefined;
    const paint = mod?.panelPicture;
    if (!paint) {
      logLine('template: panelPicture is not there');
      return false;
    }
    const areas = (rects: Rect[]) => rects.map(r => [r.left, r.top, r.right, r.bottom]);
    const flat = (poly: Point[]) => poly.flatMap(q => [q.x, q.y]);
    const old = spec.old;
    const answer = await bareCall('template: panelPicture', () =>
      paint(png, spec.width, spec.height, oldPath, areas(old?.keep ?? []), areas(old?.not ?? []), (old?.erase ?? []).map(flat), spec.fills.map(f => [f.grey, ...flat(f.poly)])),
    );
    return answer === true;
  },
  insertPage: (notePath, page, template) => accepted('template: insertNotePage ' + page, () => PluginFileAPI.insertNotePage({notePath, page, template})),
  deleteLayers: (notePath, page, layerIds) => accepted('template: deleteLayers ' + JSON.stringify(layerIds), () => PluginFileAPI.deleteLayers(notePath, page, layerIds)),
  insertLayer: (notePath, page, layer) => accepted('template: insertLayer ' + layer.layerId, () => PluginFileAPI.insertLayer(notePath, page, layer)),
  insertElements: (notePath, page, elements) =>
    accepted('template: insertElements ' + elements.length, () => PluginFileAPI.insertElements(notePath, page, elements as unknown as object[])),
  removePage: (notePath, page) => accepted('template: removeNotePage ' + page, () => PluginFileAPI.removeNotePage(notePath, page)),
  reload: () => accepted('template: reloadFile', () => PluginCommAPI.reloadFile()),
  jumpToPage: page => accepted('template: jumpToPage ' + page, () => PluginCommAPI.jumpToPage(page)),
  wait: ms => wait(ms),
  now: () => Date.now(),
  log: text => logLine(text),
  progress: (label, fraction) => say('draw', label, fraction),
};

/** How long a template run usually takes at most, in seconds, for holding the tablet awake. */
const TEMPLATE_SECONDS = 60;

/**
 * Draw as: Template. Makes the open page's template from its panels with the main page's choices (`choices`: Name, Save
 * as template, Page) and the layers ticked under Panel layers (`panelLayers`), following the steps of `runTemplate` in
 * template-run.ts. `background` 'white' leaves the page's old background out of the picture (after Start again,
 * TASK-0063). The tablet is held awake while it runs. Never throws: the report says what happened, and
 * `templateReportLine` (template.ts) gives the sentence for the message line.
 */
export async function makePageTemplate(
  page: PageInfo,
  choices: TemplateChoices,
  panelLayers: readonly number[],
  background: PictureBackground = 'page',
  opts: {borders?: BorderLine[]; picture?: PictureSpec; keepLines?: boolean; shapes?: TextBlock; panels?: TextBlock} = {},
): Promise<TemplateReport> {
  if (!isNoteFile(page.filePath)) {
    return {outcome: 'not-read', name: choices.name, saved: false, page: choices.page, failedStep: 'not a note'};
  }
  // Kept while a page may be added, so the next opening can say that the run never ended.
  const marked = choices.page !== 'none';
  const mark = JSON.stringify({note: page.filePath, page: page.page, how: choices.page});
  /** True when bytes may still be being added to the note: run.json then keeps its length for the next opening. */
  let pending = false;
  if (marked) {
    endedMark = null;
    await markRun(mark);
  }
  try {
    const report = await whileAwake(holdMs(TEMPLATE_SECONDS), () => runTemplate(templateDevice, {filePath: page.filePath, page: page.page, size: page.size}, choices, panelLayers, background, opts));
    pending = report.appendPending === true;
    return report;
  } catch (e) {
    logLine('template: threw: ' + messageOf(e));
    return {outcome: 'failed', name: choices.name, saved: false, page: choices.page, failedStep: messageOf(e)};
  } finally {
    if (marked && !pending) {
      // Remembered too, since clearing the file may fail: a run that ended never warns while the plugin runs.
      endedMark = mark;
      logLine((await markRun('')) ? 'template: run.json at the end is empty' : 'template: run.json at the end was not emptied');
    }
  }
}

/** How long the write and the read of the mark may take, so a settings module that never answers holds no Draw. */
const MARK_LIMIT_MS = 2000;
/** The mark of the last run that ended, as long as the plugin runs. */
let endedMark: string | null = null;

/** The value, or a rejection when none came in `ms`. */
function inTime<T>(ms: number, what: string, work: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(what + ' gave no answer in ' + ms / 1000 + ' s')), ms);
    work.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      (e: unknown) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

/** The mark of a run, or null when it cannot be read in time. */
async function readMark(): Promise<string | null> {
  try {
    return (await inTime(MARK_LIMIT_MS, 'the mark of the run', readRunMarkText())) || '';
  } catch (e) {
    logLine('template: the mark of a run was not read: ' + messageOf(e));
    return null;
  }
}

/** Writes the mark of a run under way, or clears it with ''. A mark that cannot be written costs only its warning. */
async function markRun(text: string): Promise<boolean> {
  try {
    await inTime(MARK_LIMIT_MS, 'the write of the mark', writeRunMarkText(text));
    return true;
  } catch (e) {
    logLine('template: the mark of the run was not written: ' + messageOf(e));
    return false;
  }
}

/** A run on this note that never ended: the page as the user counts, and whether it was "Update this page". */
export type UnfinishedRun = {page: number; how: 'add' | 'update' | null};

/** How long the opening waits for the cut of a broken-off write before it saves the note. After it no cut starts. */
export const CUT_LIMIT_MS = 10_000;

/**
 * Cuts a note back to the length it had before a run added to it, when the write broke off (`brokenOff`, never after the
 * note app has saved the note). The cut itself refuses when the file is no longer as long as it was looked at. False when
 * the file could not be looked at or cut, and the length is then kept for the next opening; also when `late` says that
 * the opening has stopped waiting, so that no cut starts beside its save.
 */
async function cutBrokenOff(note: string, append: AppendMark, late: () => boolean): Promise<boolean> {
  const size = await templateDevice.fileSize(note);
  if (size === null) {
    return false;
  }
  const file = {
    size,
    read: async (start: number, end: number) => {
      const bytes = await templateDevice.readRange(note, start, end - start);
      if (!bytes) {
        throw new Error('the note could not be read');
      }
      return bytes;
    },
  };
  if (!(await brokenOff(file, append))) {
    return true;
  }
  if (late()) {
    logLine('template: a write that broke off was found too late to be cut; the note stays as it is');
    return false;
  }
  const cut = await templateDevice.cutNote(note, append.length, fromHex(append.end), fromHex(append.start), append.added, size);
  logLine('template: a write that broke off: the note of ' + size + ' bytes was ' + (cut ? '' : 'not ') + 'cut back to ' + append.length);
  return cut;
}

/** `cutBrokenOff` with CUT_LIMIT_MS; false when it did not end in that time or failed. */
async function cutInTime(note: string, append: AppendMark): Promise<boolean> {
  let late = false;
  try {
    return await inTime(CUT_LIMIT_MS, 'the cut of a write that broke off', cutBrokenOff(note, append, () => late));
  } catch (e) {
    logLine('template: ' + messageOf(e));
    return false;
  } finally {
    late = true;
  }
}

/**
 * The run on this note that never ended, or null. A write to a note file that broke off is cut back first, whatever note
 * it was. `noCutLeft` is called as soon as this call will cut nothing any more: the opening saves the note only then, so
 * that no save falls between the look at the file and its cut. Read once: the mark is cleared. Never throws.
 */
export async function takeUnfinishedRun(page: PageInfo, noCutLeft: () => void = () => {}): Promise<UnfinishedRun | null> {
  try {
    const text = await readMark();
    if (text !== null && text === endedMark) {
      noCutLeft();
      await markRun('');
      return null;
    }
    const mark = JSON.parse(text || 'null') as {note?: unknown; page?: unknown; how?: unknown; append?: AppendMark} | null;
    if (typeof mark?.note !== 'string' || typeof mark.page !== 'number') {
      return null;
    }
    const here = mark.note === page.filePath;
    if (mark.append) {
      if (!(await cutInTime(mark.note, mark.append))) {
        return null;
      }
    }
    noCutLeft();
    if (mark.append && !here) {
      await markRun(JSON.stringify({note: mark.note, page: mark.page, how: mark.how}));
    }
    if (!here) {
      return null;
    }
    await markRun('');
    return {page: mark.page + 1, how: mark.how === 'add' || mark.how === 'update' ? mark.how : null};
  } catch (e) {
    logLine('template: the mark of an earlier run was not read: ' + messageOf(e));
    return null;
  } finally {
    noCutLeft();
  }
}

/**
 * The text block with this keyword in the picture that is the open page's background, read from the note file in a few
 * small parts, or null when there is none or anything cannot be read (TASK-0211). Never throws.
 */
export async function readBackgroundText(page: PageInfo, keywords: readonly string[]): Promise<(string | null)[]> {
  try {
    const size = await templateDevice.fileSize(page.filePath);
    if (size === null) {
      return keywords.map(() => null);
    }
    const file: ByteReader = {
      size,
      read: async (start, end) => {
        const bytes = await templateDevice.readRange(page.filePath, start, end - start);
        if (!bytes) {
          throw new Error('the note could not be read');
        }
        return bytes;
      },
    };
    return await backgroundTexts(file, page.page, keywords);
  } catch (e) {
    logLine('template: the picture of the page was not read for its texts: ' + messageOf(e));
    return keywords.map(() => null);
  }
}

/**
 * Whether "Update this page" can be done on this note: the version of its file and the page's blocks
 * (`noteRefusal`, note-background.ts). Null when it can, else why not for the device log. It reads a few small parts of
 * the file, never the whole note. Never throws.
 */
export async function readNoteRefusal(page: PageInfo): Promise<string | null> {
  const size = await templateDevice.fileSize(page.filePath);
  if (size === null) {
    return 'the note file cannot be read';
  }
  const file: ByteReader = {
    size,
    read: async (start, end) => {
      const bytes = await templateDevice.readRange(page.filePath, start, end - start);
      if (!bytes) {
        throw new Error('the note could not be read');
      }
      return bytes;
    },
  };
  const version = await noteVersion(file);
  if (version !== NOTE_VERSION) {
    logLine('template: the note file is of the version ' + version + ', not ' + NOTE_VERSION);
  }
  return noteRefusal(file, page.page);
}

/**
 * What the main page needs before Draw as Template: the page's items and why "Update this page" cannot change this note
 * file (null when it can). Null when the items cannot be read; Draw then checks again
 * (`runTemplate`). Never throws.
 */
export async function readTemplateFacts(
  page: PageInfo,
): Promise<{items: TemplateElement[]; noteRefusal: string | null} | null> {
  if (!isNoteFile(page.filePath)) {
    return null;
  }
  try {
    const items = await timed('template: read page for Update this page', () => templateDevice.elements(page.filePath, page.page, false));
    const refusal = await timed('template: look at the note file', () => readNoteRefusal(page));
    return items ? {items, noteRefusal: refusal} : null;
  } catch (e) {
    logLine('template: read page failed: ' + messageOf(e));
    return null;
  }
}

// ---- Partly erased strokes ------------------------------------------------------------------------------------------

/** The part of the library's list accessor the rebuild uses. `setRange` replaces the entries from index to endIndex, both included. */
type ListAccessor = {
  size(): Promise<number>;
  getRange(start: number, count: number): Promise<unknown[]>;
  setRange(index: number, endIndex: number, values: unknown[]): Promise<boolean>;
};

/** One list of an item: `angles` and `contoursSrc` belong to the item, the others to its stroke. Null when it has none. */
function listOf(el: DeviceStroke, list: ListName): ListAccessor | null {
  const owner = (list === 'angles' || list === 'contoursSrc' ? el : el.stroke) as Record<string, unknown> | null | undefined;
  const acc = owner?.[list] as Partial<ListAccessor> | null | undefined;
  return acc && typeof acc.size === 'function' && typeof acc.getRange === 'function' && typeof acc.setRange === 'function' ? (acc as ListAccessor) : null;
}

/** A blob as React Native has it: it can be released. */
type FileBlob = Blob & {close?: () => void};

/** How long the device gets to open a file. */
const OPEN_FILE_MS = 15000;

/**
 * Opens a file for reading, through React Native's own blobs, because the library has no call that reads a file. A slice
 * comes as a data URL, and the text after its comma is base64. A slice shares the file's blob, so only that is released.
 */
async function openNoteFile(path: string): Promise<OpenNoteFile> {
  const blob = await new Promise<FileBlob>((resolve, reject) => {
    const request = new XMLHttpRequest();
    // Each part by itself, so a # or a ? in a note's name does not end the path.
    request.open('GET', 'file://' + path.split('/').map(encodeURIComponent).join('/'));
    request.responseType = 'blob';
    request.timeout = OPEN_FILE_MS;
    request.onload = () => {
      // Reading the response can throw, and then the promise would never end.
      try {
        const answer = request.response as FileBlob | null;
        if (answer && answer.size > 0) {
          resolve(answer);
        } else {
          answer?.close?.();
          reject(new Error('the file came back empty'));
        }
      } catch (e) {
        reject(e);
      }
    };
    request.onerror = () => reject(new Error('the file could not be opened'));
    request.ontimeout = () => reject(new Error('opening the file took too long'));
    request.send();
  });
  return {
    size: blob.size,
    read: (start, end) =>
      new Promise<Uint8Array>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const url = String(reader.result);
          resolve(decodeBase64(url.slice(url.indexOf(',') + 1)));
        };
        reader.onerror = () => reject(new Error('the file could not be read'));
        reader.readAsDataURL(blob.slice(start, end));
      }),
    close: () => blob.close?.(),
  };
}

/** Why no piece is deleted yet. */
export const PIECE_DELETE_NOT_MEASURED =
  'Not measured yet: which delete keeps the whole strokes behind the other partly erased strokes. So nothing was changed.';

/**
 * THE ONE PLACE WHERE THE DELETE OF PIECES IS BOUND (TASK-0071). It refuses until TASK-0068 has measured on a Supernote
 * which delete call keeps the hidden whole strokes of the other pieces on the page. A guess here could remove them for
 * good, and nobody would see it. While `whyNoDelete` gives a sentence, a rebuild writes nothing to the page.
 *
 * Once it is measured:
 * - `whyNoDelete` answers null.
 * - `deletePieces` makes the measured call, once for all pieces, and answers null when it worked. The page call takes one
 *   layer; when pieces lie on several, a first call may shift the numbers for the next. After it, the open page and the note
 *   file must agree: a page call is followed by a save, a file call by a reload.
 * - `sendAgain` writes the strokes in place with the call that is found to keep the hidden strokes. That one is not
 *   among the measurements of TASK-0068. It may go on refusing: the new strokes then keep the outline they have.
 */
const PIECE_DELETE: Pick<RebuildDevice, 'whyNoDelete' | 'deletePieces' | 'sendAgain'> = {
  whyNoDelete: () => PIECE_DELETE_NOT_MEASURED,
  deletePieces: async () => PIECE_DELETE_NOT_MEASURED,
  sendAgain: async () => 'Not measured yet: whether changing a stroke in place keeps the hidden strokes.',
};

/**
 * The Supernote as the rebuild of partly erased strokes uses it (rebuild-run.ts). None of the calls throws. The calls for
 * one stroke are not logged one by one, since a page can have hundreds.
 */
export const rebuildDevice: RebuildDevice = {
  permit: templateDevice.permit,
  saveNote: () => accepted('rebuild step: saveCurrentNote', () => PluginNoteAPI.saveCurrentNote()),
  elements: async open => {
    const list = await resultOf<DeviceStroke[]>('rebuild step: getElements', () => PluginFileAPI.getElements(open.page, open.filePath));
    return Array.isArray(list) ? list : null;
  },
  layers: async open => {
    const list = await resultOf<Layer[]>('rebuild step: getLayers', () => PluginFileAPI.getLayers(open.filePath, open.page));
    return Array.isArray(list) ? list : null;
  },
  openFile: async path => {
    try {
      return await openNoteFile(path);
    } catch (e) {
      logLine('rebuild step: open the note file: ' + messageOf(e));
      return null;
    }
  },
  createStroke: async () => {
    try {
      const res = (await PluginCommAPI.createElement(0)) as ApiResponse<DeviceStroke> | null;
      return worked(res) ? res?.result ?? null : null;
    } catch {
      return null;
    }
  },
  listSize: async (el, list) => {
    // The library answers -1 for an empty list.
    const n = await listSize(listOf(el, list));
    return n === null ? null : Math.max(0, n);
  },
  listRead: async (el, list, start, count) => {
    try {
      const values = await listOf(el, list)?.getRange(start, count);
      return Array.isArray(values) ? values : null;
    } catch {
      return null;
    }
  },
  listFill: async (el, list, values) => {
    try {
      const acc = listOf(el, list);
      return acc !== null && (await acc.setRange(0, Math.max(0, await acc.size()) - 1, values)) === true;
    } catch {
      return false;
    }
  },
  closeLasso: () => closeLasso(),
  openLayer: (open, layers, layerId) => openLayer(open, layers, layerId),
  writeSticker: strokes => writeSticker(strokes, 0),
  insertSticker: path => accepted('rebuild step: insertSticker', () => PluginCommAPI.insertSticker(path)),
  lassoBox: () => readLassoBox().catch(() => null),
  lassoItems: async () => {
    const list = await resultOf<DeviceStroke[]>('rebuild step: getLassoElements', () => PluginCommAPI.getLassoElements());
    return Array.isArray(list) ? list : null;
  },
  moveLasso: to => accepted('rebuild step: resizeLassoRect ' + JSON.stringify(to), () => PluginCommAPI.resizeLassoRect(to)),
  deleteLasso: () => accepted('rebuild step: deleteLassoElements, the new strokes', () => PluginCommAPI.deleteLassoElements()),
  ...PIECE_DELETE,
  wait: ms => wait(ms),
  now: () => Date.now(),
  log: text => logLine(text),
  progress: (label, fraction) => say('draw', label, fraction),
};

/** How long a rebuild may take, in seconds, for holding the tablet awake: 400 pieces took about 56 s in all (measured). */
const rebuildSeconds = (pieces: number): number => 10 + 0.15 * pieces;

/**
 * Turns partly erased strokes on the open page into normal pen strokes, by the steps of `runRebuild` in rebuild-run.ts.
 * Only the strokes asked for, by their numbers on the page, are touched. No page calls this yet, and until the delete of
 * the pieces is bound (`PIECE_DELETE`) it answers 'not-ready' and writes nothing. Never throws.
 */
export async function rebuildStrokes(page: PageInfo, asks: readonly RebuildAsk[]): Promise<RebuildReport> {
  const failed = (failedStep: string): RebuildReport => ({
    outcome: 'not-read',
    rebuilt: [],
    kept: [],
    strokes: 0,
    failedStep,
    problem: REBUILD_PROBLEMS['not-read'],
    leftOnLayer: false,
    sentAgain: false,
    asked: asks.length,
    left: [],
    readPageMs: 0,
    readFileMs: 0,
    makeMs: 0,
    writeMs: 0,
    totalMs: 0,
  });
  if (!isNoteFile(page.filePath)) {
    return failed('not a note');
  }
  try {
    return await whileAwake(holdMs(rebuildSeconds(asks.length)), () => runRebuild(rebuildDevice, page, asks));
  } catch (e) {
    logLine('rebuild step: threw: ' + messageOf(e));
    return failed(messageOf(e));
  }
}

/** A real-time recognition note has no layers; the device refuses getLayers on it with code 804. */
function isRecognitionNote(res: ApiResponse<unknown> | null | undefined): boolean {
  return !!res && !res.success && Number(res.error?.code) === RECOGNITION_NOTE_ERROR_CODE;
}

export function describeError(res: ApiResponse<unknown> | null | undefined): string {
  if (!res) {
    return 'no response';
  }
  if (res.error) {
    return `${res.error.message ?? 'unknown error'} (code ${res.error.code ?? '?'})`;
  }
  return `unexpected result ${JSON.stringify(res.result)}`;
}

// ---- The saved templates (TASK-0122) ---------------------------------------------------------------------------------

/** What a save of the page as a template needs from the working page: what is ticked, and the plan the picture shows. */
export type SavedTemplateRequest = {
  name: string;
  ticks: SaveTicks;
  changes: PlannedChange[];
  /** The page's walls, the page's own lines and the ticked Panel layers, to count a planned Clear again as Draw does. */
  walls: CellGrid | null;
  pageLines: PageLines | null;
  margin: Margins;
  edgeLayers: number[];
  /** The planned clears as the plan on outlines gives them, read in place of those of the changes (`CountedClear`). */
  clears?: CountedClear[];
  /** With a plan on the page: every line its panels want, and the lines of earlier Draws they take the place of. */
  anew?: Replacement;
  /** True to make the picture in the plugin's own folder only, to show it before it is saved. */
  preview: boolean;
};

/**
 * Makes the picture of a saved template, and unless `preview` keeps it in MyStyle/Comic Panels. The note is saved, as the
 * template run does before it reads the page, and nothing else in it changes: nothing is inserted into it, reloaded or
 * deleted. The picture holds what the ticks say, with the plan as Draw would leave it.
 */
export async function makeSavedTemplate(page: PageInfo, o: SavedTemplateRequest): Promise<TemplateReport> {
  const choices: TemplateChoices = {drawAs: 'template', name: o.name, save: true, page: 'none'};
  const stopped = (outcome: TemplateReport['outcome'], failedStep: string, refusal?: string): TemplateReport => ({outcome, name: o.name, saved: false, page: 'none', failedStep, refusal});
  if (!isNoteFile(page.filePath)) {
    return stopped('not-read', 'not a note');
  }
  try {
    return await whileAwake(holdMs(TEMPLATE_SECONDS), async () => {
      const clears = o.clears ?? plannedClears(o.changes);
      let nums: number[] = [];
      // A Clear takes away the user's own items, which are in the picture only on a ticked layer.
      if (clears.length > 0 && o.ticks.layers.length > 0) {
        const read = await readPageItems(page, 'Checking the page');
        const regions = o.clears?.map(c => c.region) ?? (o.walls ? clearPanels(o.walls, page.size, o.margin, o.changes, o.pageLines).map(p => p?.region ?? null) : clears.map(() => null));
        const recount = recountClears(read.items, clears, regions, o.edgeLayers);
        if (!recount.same) {
          return stopped('refused', 'a planned Clear counts other items now', CLEARS_CHANGED_MESSAGE);
        }
        nums = recount.all;
      }
      const lines = !o.ticks.panels ? [] : o.anew ? o.anew.lines.map((l, i) => ({...l, part: 'b' + (i + 1)})) : plannedLines(o.changes);
      const parts = lines.map(l => ({part: l.part, points: [l.a, l.b], penColor: l.penColor, penWidth: l.units}));
      const add = lines.length > 0 ? await makeElements(parts, 0, MAIN_LAYER_ID, {penColor: BORDER_PEN_COLOR, penWidth: PEN_WIDTH_MIN}, newDrawingId()) : [];
      const leftOut = {lines: o.anew ? o.anew.old : removedPageLines(o.changes), nums: new Set(nums), whiteGaps: !!o.anew || o.changes.length > 0};
      const pick = {goes: (el: DeviceElement) => goesInSave(el, o.ticks, leftOut), add: add as DeviceElement[], preview: o.preview};
      const held = heldBy(Dimensions.get('window'), page.size);
      const report = await runTemplate(templateDevice, {filePath: page.filePath, page: page.page, size: page.size}, choices, [], saveBackground(o.ticks), {pick, held});
      // The run found no file of this name right before it copied, so what is there now is its own unfinished copy.
      return report.leftInMyStyle && (await deleteHalfSaved(templateFilesDevice, report.name)) ? {...report, leftInMyStyle: false} : report;
    });
  } catch (e) {
    logLine('template: threw: ' + messageOf(e));
    return stopped('failed', messageOf(e));
  }
}

/** A file's address for an Image, with each part of the path encoded: a template's name may hold spaces and "#". */
export const fileUri = (path: string): string => 'file://' + path.split('/').map(encodeURIComponent).join('/');

/**
 * The Supernote as the Templates page uses it (templates-run.ts). Every call logs one line, and none throws. The
 * dialog answers true only for the word at the right (measured, supernote-plugins-common REF-0014).
 */
export const templateFilesDevice: TemplateFilesDevice = {
  ask: async (question, yes) => (await bareCall('templates: showRattaDialog', () => NativeUIUtils.showRattaDialog(question, CANCEL_WORD, yes, false))) === true,
  permit: () => templateDevice.permit(),
  permitDelete: async () => {
    try {
      await ensurePermission(FILE_DELETE);
      return true;
    } catch (e) {
      logLine('templates: permission: ' + messageOf(e));
      return false;
    }
  },
  exists: path => templateDevice.exists(path),
  listFiles: folder => templateDevice.listFiles(folder),
  modified: async paths => {
    const mod = (NativeModules as Record<string, unknown>)[TEMPLATE_DECODER_MODULE] as {modifiedTimes?: (p: string[]) => Promise<unknown>} | undefined;
    const times = typeof mod?.modifiedTimes === 'function' ? await bareCall('templates: modifiedTimes ' + paths.length, () => mod.modifiedTimes!(paths)) : null;
    return paths.map((_p, i) => (Array.isArray(times) && typeof times[i] === 'number' && times[i] > 0 ? (times[i] as number) : null));
  },
  fileMd5: path => templateDevice.fileMd5(path),
  copyFile: (from, to) => templateDevice.copyFile(from, to),
  deleteTemplateFile: async path => {
    if (!isTemplateFile(path)) {
      logLine('templates: refused to delete ' + path + ': not a saved template');
      return false;
    }
    await bareCall('templates: deleteFile ' + path, () => FileUtils.deleteFile(path));
    return (await bareCall('templates: exists ' + path, () => FileUtils.exists(path))) === false;
  },
  saveNote: () => templateDevice.saveNote(),
  pageCount: notePath => templateDevice.pageCount(notePath),
  insertPage: (notePath, page, template) => templateDevice.insertPage(notePath, page, template),
  pageSize: (notePath, page) => templateDevice.pageSize(notePath, page),
  reload: () => templateDevice.reload(),
  wait: ms => templateDevice.wait(ms),
  log: text => logLine('templates: ' + text),
};
