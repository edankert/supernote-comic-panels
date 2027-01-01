/**
 * The device steps that turn partly erased strokes into normal pen strokes (FEAT-0010, TASK-0071). The Supernote's eraser
 * leaves pieces: strokes with an outline and no points. The whole stroke with its points stays in the note file, hidden. A
 * piece is rebuilt from the points of its hidden stroke that lie inside the piece's outline.
 *
 * There are two parts. `makeStrokes` makes the new strokes and changes nothing on the page. `putStrokes` puts them on the
 * page as a sticker, finds every one of them there, and only then deletes the pieces. `runRebuild` does both and writes one
 * "rebuild:" line to the device log.
 *
 * The device is passed in (`rebuildDevice` in supernote.ts is the real one), so __tests__/rebuildRun.test.ts runs every
 * path on a stand-in. The calculation is in erased.ts and the reading of the note file in note-file.ts.
 */
import {withBox} from './cleanup';
import {boxOfPoints, estimate, fromOriginal, inPlace, middlePressure, originalOf, type Sample, type Track} from './erased';
import type {Point, Rect, Size} from './geometry';
import {pixelPoint, readNote, type ByteReader, type NoteStroke} from './note-file';
import {
  LASSO_TRIES,
  LASSO_WAIT_MS,
  LAYER_LOAD_MS,
  READ_BACK_TRIES,
  READ_BACK_WAIT_MS,
  SETTLE_MS,
  STICKER_LAYER,
  STICKER_TRIES,
  boxFor,
  boxMovedBack,
  newDrawingId,
  pickableLayers,
  placementShift,
  sameBox,
  type Layer,
} from './plan';

/** One item as the device gives it. Its point lists are read and written with the list calls of `RebuildDevice`. */
export type DeviceStroke = Record<string, unknown>;

/** The lists of a stroke the run reads or writes, by their SDK names. */
export type ListName = 'points' | 'contoursSrc' | 'pressures' | 'flagDraw' | 'angles';

/** The open page: the note's path, the page's index (the first page is 0) and its size in pixels. */
export type RebuildPage = {filePath: string; page: number; size: Size};

/** A piece to delete: its number in the read that found the new strokes, and its layer. */
export type PieceOnPage = {num: number; layerId: number};

/** A file opened for reading. It is closed after use. */
export interface OpenNoteFile extends ByteReader {
  close(): void;
}

/** The device calls of a rebuild. None throws: a refusal or an odd answer comes back as false or null. */
export interface RebuildDevice {
  /** Asks for the permissions to read and write files; true when both are granted. */
  permit(): Promise<boolean>;
  saveNote(): Promise<boolean>;
  /** Every item of the page, all layers. */
  elements(open: RebuildPage): Promise<DeviceStroke[] | null>;
  layers(open: RebuildPage): Promise<Layer[] | null>;
  openFile(path: string): Promise<OpenNoteFile | null>;
  /** A new, empty pen stroke, not on the page yet. */
  createStroke(): Promise<DeviceStroke | null>;
  /** The number of entries of a list, 0 when it is empty, or null when it cannot be read. */
  listSize(el: DeviceStroke, list: ListName): Promise<number | null>;
  listRead(el: DeviceStroke, list: ListName, start: number, count: number): Promise<unknown[] | null>;
  /** Fills a list of a new stroke with these values. */
  listFill(el: DeviceStroke, list: ListName, values: unknown[]): Promise<boolean>;
  /** Closes the selection, if there is one. */
  closeLasso(): Promise<boolean>;
  openLayer(open: RebuildPage, layers: Layer[], layerId: number): Promise<boolean>;
  /** Writes the strokes to the plugin's sticker file; its path, or null. */
  writeSticker(strokes: DeviceStroke[]): Promise<string | null>;
  insertSticker(path: string): Promise<boolean>;
  lassoBox(): Promise<Rect | null>;
  /** The items the selection holds. */
  lassoItems(): Promise<DeviceStroke[] | null>;
  moveLasso(to: Rect): Promise<boolean>;
  /** Deletes what the selection holds. The run uses it only on its own sticker, just put in. */
  deleteLasso(): Promise<boolean>;
  /** Why this plugin cannot delete pieces at all, as a plain sentence, or null when it can. Asked before anything is written. */
  whyNoDelete(): string | null;
  /**
   * Deletes the pieces and nothing else, and keeps the hidden strokes of the other pieces. Null when it is done, and then
   * the open page and the note file agree; else a plain sentence that says why not. All pieces come in one call, because a
   * delete can shift the numbers of the items after it.
   */
  deletePieces(open: RebuildPage, pieces: PieceOnPage[]): Promise<string | null>;
  /**
   * Sends the new strokes once more after the pieces are gone, so the Supernote traces their outlines again without the
   * ink of the pieces. Null when it is done, else a plain sentence.
   */
  sendAgain(open: RebuildPage, strokes: DeviceStroke[]): Promise<string | null>;
  wait(ms: number): Promise<void>;
  now(): number;
  /** One line to the device log; the device adds the CPTIME prefix. */
  log(text: string): void;
  /** The words of the step that runs now, for the progress bar. */
  progress(label: string, fraction?: number): void;
}

/** What a caller's cut gets: the samples of one rebuilt stroke, with its pen type and its width in pen units. */
export type StrokeToCut = {samples: Sample[]; penType: unknown; units: number};

/**
 * One piece to rebuild, by its number on the page. `cut` gives the parts of a rebuilt stroke that stay; without it the
 * stroke stays whole. When nothing stays of any stroke of a piece, the piece is deleted and nothing comes in its place.
 */
export type RebuildAsk = {num: number; cut?: (stroke: StrokeToCut) => Sample[][]};

/**
 * Why a piece is left as it is:
 * - 'not-a-piece': no item with that number, or not a stroke with an outline and no points.
 * - 'moved': the user moved it, so it no longer lies inside its hidden stroke.
 * - 'gone': its hidden stroke is not in the note file.
 * - 'unknown-layout' and 'unreadable': the note file has another layout, or could not be read.
 * - 'not-made': no stroke could be made: too small to work out, refused by the Supernote, or cut into a single point.
 */
export type LeftWhy = 'not-a-piece' | 'moved' | 'gone' | 'unknown-layout' | 'unreadable' | 'not-made';
export type LeftPiece = {num: number; why: LeftWhy};

/** A new stroke, not on the page yet. `element` names the piece's own layer and page. */
export type MadeStroke = {tag: string; layerId: number; points: Point[]; element: DeviceStroke};
/** A piece that can go, with the strokes that take its place. */
export type MadePiece = {num: number; layerId: number; contours: Point[][]; strokes: MadeStroke[]};

/** What `makeStrokes` answers. With `failedStep` set nothing could be made, and `pieces` is empty. */
export type Made = {
  pieces: MadePiece[];
  left: LeftPiece[];
  failedStep: string | null;
  readPageMs: number;
  readFileMs: number;
  makeMs: number;
};

/**
 * How a rebuild ended:
 * - 'done': every piece in `rebuilt` is gone and its new strokes are on the page.
 * - 'nothing': there was no piece to rebuild; the page is as it was.
 * - 'not-read': the page or its layers could not be read; the page is as it was.
 * - 'not-ready': this plugin cannot delete pieces, so nothing was written.
 * - 'not-written': the Supernote refused new strokes. The pieces in `kept` are as they were.
 * - 'not-found': the new strokes were not all found, so no piece was deleted. They may lie over the pieces.
 * - 'not-removed': the new strokes are there, and the pieces in `kept` lie under them.
 * - 'unsure': the page may not be as planned, and the run cannot put it right.
 */
export type RebuildOutcome = 'done' | 'nothing' | 'not-read' | 'not-ready' | 'not-written' | 'not-found' | 'not-removed' | 'unsure';

export type PutReport = {
  outcome: RebuildOutcome;
  /** The pieces that are gone, by the numbers they were asked by. */
  rebuilt: number[];
  /** The pieces that could be rebuilt and are still on the page, or may be. */
  kept: number[];
  /** How many new strokes were found on the page. */
  strokes: number;
  failedStep: string | null;
  /** A plain sentence when the outcome is not 'done' or 'nothing'. */
  problem: string | null;
  /** True when the user is left on another layer than the one they were on. */
  leftOnLayer: boolean;
  /** True when the new strokes were sent once more after the pieces were gone (`sendAgain`). */
  sentAgain: boolean;
  writeMs: number;
};

export type RebuildReport = PutReport & {asked: number; left: LeftPiece[]; readPageMs: number; readFileMs: number; makeMs: number; totalMs: number};

/**
 * The mark in the `userData` of a new stroke. It has no digit after its letters, so `readTag` does not take it for a tag:
 * Clear and Remove treat the stroke as the user's drawing and not as a line of this plugin.
 */
export const REBUILT_MARK = 'rebuilt';
/** How far an end of a new stroke may lie from its place, in pixels. A sticker lands within 1 px. */
export const END_FOUND_PX = 2;
/** How far a corner of a piece's outline may differ between two reads of the page. */
const OUTLINE_SAME_PX = 0.5;

/** The sentences for an ending that is not as asked. */
export const REBUILD_PROBLEMS: Record<Exclude<RebuildOutcome, 'done' | 'nothing' | 'not-ready'>, string> = {
  'not-read': 'The page could not be read, so the partly erased strokes were left as they are.',
  'not-written': 'The Supernote did not take all new strokes. The partly erased strokes they were for are still there.',
  'not-found': 'The new strokes were not found on the page, so the partly erased strokes were kept. Some strokes may be there twice.',
  'not-removed': 'The new strokes are on the page, but some partly erased strokes were not removed. Those are there twice.',
  unsure: 'The page may not be as planned. Look at the partly erased strokes before you go on.',
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isPoint = (v: unknown): v is Point => isObject(v) && Number.isFinite(v.x) && Number.isFinite(v.y);
const isStroke = (el: DeviceStroke): boolean => el.type === 0;
const messageOf = (e: unknown): string => (e instanceof Error ? e.message : String(e));

// ---- Reading a piece ------------------------------------------------------------------------------------------------

/** The outline of an item that is a piece, or null when it is not one: a pen stroke with an outline and no points. */
async function pieceOutline(dev: RebuildDevice, el: DeviceStroke): Promise<Point[][] | null> {
  if (!isStroke(el) || (await dev.listSize(el, 'points')) !== 0) {
    return null;
  }
  const n = await dev.listSize(el, 'contoursSrc');
  const read = n === null || n === 0 ? null : await dev.listRead(el, 'contoursSrc', 0, n);
  if (read === null || read.length !== n || !read.every(c => Array.isArray(c) && c.every(isPoint))) {
    return null;
  }
  return (read as Point[][]).map(c => c.map(p => ({x: p.x, y: p.y})));
}

const sameOutline = (a: Point[][], b: Point[][]): boolean =>
  a.length === b.length &&
  a.every((c, i) => c.length === b[i].length && c.every((p, k) => Math.abs(p.x - b[i][k].x) <= OUTLINE_SAME_PX && Math.abs(p.y - b[i][k].y) <= OUTLINE_SAME_PX));

/** The strokes of the page in the note file, or why there are none. */
async function readFile(dev: RebuildDevice, open: RebuildPage): Promise<NoteStroke[] | 'unknown-layout' | 'unreadable'> {
  const file = await dev.openFile(open.filePath);
  if (file === null) {
    return 'unreadable';
  }
  try {
    const read = await readNote(file, open.page);
    if (read.kind === 'unknown-layout') {
      dev.log('rebuild step: the note file states the version ' + String(read.version) + ', which is not known');
      return 'unknown-layout';
    }
    if (read.page.bad.length > 0) {
      dev.log('rebuild step: ' + read.page.bad.length + ' strokes in the note file were not understood');
    }
    return read.page.strokes;
  } catch (e) {
    dev.log('rebuild step: the note file could not be read: ' + messageOf(e));
    return 'unreadable';
  } finally {
    try {
      file.close();
    } catch {
      // the strokes are read already
    }
  }
}

// ---- Making the strokes ---------------------------------------------------------------------------------------------

/** The new strokes for one piece as lists of samples, uncut, or why it is left. */
function samplesFor(piece: {num: number; contours: Point[][]}, strokes: NoteStroke[], units: number, size: Size): Sample[][] | LeftWhy {
  if (strokes.some(s => s.num === piece.num && !s.hidden && s.points.length > 0)) {
    // The file says it has points, so it is no piece, whatever the library answered.
    return 'not-a-piece';
  }
  const original = originalOf(strokes, piece.num);
  if (original === null || original.points.length === 0) {
    return 'gone';
  }
  const track: Track = {
    points: original.points.map(p => pixelPoint(p, original, size)),
    pressures: original.pressures,
    angles: original.angles,
    flags: original.flags,
    marks: null,
  };
  const rebuilt = fromOriginal(track, piece.contours, units, original.contours);
  if (rebuilt !== null) {
    return rebuilt.map(s => s.samples);
  }
  if (!inPlace(piece.contours, original.contours)) {
    return 'moved';
  }
  // A crumb the eraser left between two points of the hidden stroke holds none of them. Its outline gives the points.
  return estimate(piece.contours, units, middlePressure(original.pressures))?.map(s => s.samples) ?? 'not-made';
}

/** A new pen stroke with the pen, width and colour of the piece, or null when the Supernote does not take it whole. */
async function makeStroke(dev: RebuildDevice, open: RebuildPage, source: DeviceStroke, layerId: number, samples: Sample[], tag: string): Promise<MadeStroke | null> {
  const points = samples.map(s => ({x: Math.round(s.x), y: Math.round(s.y)}));
  const box = boxOfPoints(points);
  const el = box === null ? null : await dev.createStroke();
  if (el === null || box === null) {
    return null;
  }
  const from = isObject(source.stroke) ? source.stroke : {};
  const to = isObject(el.stroke) ? el.stroke : {};
  to.penType = from.penType;
  to.penColor = from.penColor;
  el.stroke = to;
  el.pageNum = open.page;
  el.layerNum = layerId;
  el.thickness = source.thickness;
  el.recognizeResult = withBox(source.recognizeResult, box);
  el.userData = tag;
  const lists: [ListName, unknown[]][] = [
    ['points', points],
    ['pressures', samples.map(s => Math.round(s.pressure))],
    ['flagDraw', samples.map(s => s.flag)],
  ];
  if (samples.every(s => s.angle !== null)) {
    lists.push(['angles', samples.map(s => s.angle)]);
  }
  for (const [name, values] of lists) {
    if (!(await dev.listFill(el, name, values))) {
      dev.log('rebuild step: the Supernote refused the ' + name + ' of a new stroke');
      return null;
    }
  }
  return {tag, layerId, points, element: el};
}

/**
 * Makes the new strokes for the pieces asked for. It saves the note, reads the page and the note file once for all of
 * them, and changes nothing on the page. A piece that cannot be rebuilt is left, with the reason in `left`. Never throws.
 */
export async function makeStrokes(dev: RebuildDevice, open: RebuildPage, asks: readonly RebuildAsk[]): Promise<Made> {
  const made: Made = {pieces: [], left: [], failedStep: null, readPageMs: 0, readFileMs: 0, makeMs: 0};
  const once = [...new Map(asks.map(a => [a.num, a])).values()];
  if (once.length === 0) {
    return made;
  }
  let t = dev.now();
  const lap = (): number => {
    const from = t;
    t = dev.now();
    return t - from;
  };
  try {
    dev.progress('Reading the page');
    const step = !(await dev.permit()) ? 'permission' : !(await dev.saveNote()) ? 'saveCurrentNote' : null;
    const items = step === null ? await dev.elements(open) : null;
    if (items === null) {
      return {...made, failedStep: step ?? 'getElements', readPageMs: lap()};
    }
    const byNum = new Map(items.map(el => [el.numInPage, el]));
    const found: {ask: RebuildAsk; el: DeviceStroke; layerId: number; contours: Point[][]}[] = [];
    for (const ask of once) {
      const el = byNum.get(ask.num);
      const contours = el === undefined ? null : await pieceOutline(dev, el);
      if (el === undefined || contours === null || typeof el.layerNum !== 'number') {
        made.left.push({num: ask.num, why: 'not-a-piece'});
      } else {
        found.push({ask, el, layerId: el.layerNum, contours});
      }
    }
    made.readPageMs = lap();
    if (found.length === 0) {
      return made;
    }

    dev.progress('Reading the note file');
    const strokes = await readFile(dev, open);
    made.readFileMs = lap();
    if (!Array.isArray(strokes)) {
      made.left.push(...found.map(f => ({num: f.ask.num, why: strokes})));
      return made;
    }

    const id = newDrawingId();
    let count = 0;
    for (const [i, {ask, el, layerId, contours}] of found.entries()) {
      dev.progress('Rebuilding strokes', i / found.length);
      const units = typeof el.thickness === 'number' ? el.thickness : 0;
      const whole = samplesFor({num: ask.num, contours}, strokes, units, open.size);
      if (!Array.isArray(whole)) {
        made.left.push({num: ask.num, why: whole});
        continue;
      }
      const penType = isObject(el.stroke) ? el.stroke.penType : undefined;
      const {cut} = ask;
      const parts = cut === undefined ? whole : whole.flatMap(samples => cut({samples, penType, units}));
      const piece: MadePiece = {num: ask.num, layerId, contours, strokes: []};
      for (const samples of parts) {
        // A stroke of one point would drop ink without a word, so the piece is left then.
        const stroke = samples.length < 2 ? null : await makeStroke(dev, open, el, layerId, samples, [REBUILT_MARK, id, ++count].join('|'));
        if (stroke === null) {
          break;
        }
        piece.strokes.push(stroke);
      }
      if (piece.strokes.length === parts.length) {
        made.pieces.push(piece);
      } else {
        made.left.push({num: ask.num, why: 'not-made'});
      }
    }
    made.makeMs = lap();
    return made;
  } catch (e) {
    return {...made, pieces: [], failedStep: 'threw: ' + messageOf(e)};
  }
}

// ---- Putting them on the page ---------------------------------------------------------------------------------------

/** The first and last point of a stroke, or null when they cannot be read. */
async function endsOf(dev: RebuildDevice, el: DeviceStroke): Promise<{a: Point; b: Point} | null> {
  const n = await dev.listSize(el, 'points');
  if (n === null || n < 2) {
    return null;
  }
  const a = (await dev.listRead(el, 'points', 0, 1))?.[0];
  const b = (await dev.listRead(el, 'points', n - 1, 1))?.[0];
  return isPoint(a) && isPoint(b) ? {a, b} : null;
}

const near = (p: Point, q: Point): boolean => Math.abs(p.x - q.x) <= END_FOUND_PX && Math.abs(p.y - q.y) <= END_FOUND_PX;
const lastOf = <T,>(list: T[]): T => list[list.length - 1];

/** The new strokes in a read of the page, by tag, layer and ends, or null when one is missing. */
async function findStrokes(dev: RebuildDevice, items: DeviceStroke[], strokes: MadeStroke[]): Promise<DeviceStroke[] | null> {
  const byTag = new Map(items.filter(isStroke).map(el => [el.userData, el]));
  const out: DeviceStroke[] = [];
  for (const s of strokes) {
    const el = byTag.get(s.tag);
    const ends = el === undefined || el.layerNum !== s.layerId ? null : await endsOf(dev, el);
    if (el === undefined || ends === null || !near(ends.a, s.points[0]) || !near(ends.b, lastOf(s.points))) {
      return null;
    }
    out.push(el);
  }
  return out;
}

/** Reads the page until `good` accepts a read; null when it never does. */
async function readUntil<T>(dev: RebuildDevice, open: RebuildPage, good: (items: DeviceStroke[]) => Promise<T | null>): Promise<{items: DeviceStroke[]; value: T} | null> {
  for (let i = 0; i < READ_BACK_TRIES; i++) {
    if (i > 0) {
      await dev.wait(READ_BACK_WAIT_MS);
    }
    const items = await dev.elements(open);
    const value = items === null ? null : await good(items);
    if (items !== null && value !== null) {
      return {items, value};
    }
  }
  return null;
}

/**
 * A piece in a read of the page: the item with its number when that still has its outline, else the only item on its layer
 * that has it. Null when there is none, or more than one. So a number that now names something else is never deleted.
 */
async function findPiece(dev: RebuildDevice, items: DeviceStroke[], piece: MadePiece): Promise<PieceOnPage | null> {
  const isIt = async (el: DeviceStroke): Promise<boolean> => {
    const contours = el.layerNum === piece.layerId && typeof el.numInPage === 'number' ? await pieceOutline(dev, el) : null;
    return contours !== null && sameOutline(contours, piece.contours);
  };
  const same = items.find(el => el.numInPage === piece.num);
  if (same !== undefined && (await isIt(same))) {
    return {num: piece.num, layerId: piece.layerId};
  }
  const others: number[] = [];
  for (const el of items) {
    if (el !== same && (await isIt(el))) {
      others.push(el.numInPage as number);
    }
  }
  return others.length === 1 ? {num: others[0], layerId: piece.layerId} : null;
}

/** How far the strokes the selection holds lie from their place, from their ends; null when they cannot be read. */
async function shiftOf(dev: RebuildDevice, strokes: MadeStroke[]): Promise<Point | null> {
  const held: {userData: string; geometry: {points: Point[]}}[] = [];
  for (const el of (await dev.lassoItems()) ?? []) {
    const ends = typeof el.userData === 'string' ? await endsOf(dev, el) : null;
    if (ends !== null) {
      held.push({userData: el.userData as string, geometry: {points: [ends.a, ends.b]}});
    }
  }
  return placementShift(
    strokes.map(s => ({tag: s.tag, a: s.points[0], b: lastOf(s.points)})),
    held as Parameters<typeof placementShift>[1],
  );
}

type Placed = {kind: 'placed'} | {kind: 'refused' | 'lost'; step: string};

/**
 * Puts the sticker on the open layer and moves its box to the strokes' place without changing its size. A sticker sent
 * while the note app is busy is dropped although the call answers success, so it is sent again when no box comes.
 * 'refused' means the page is as it was; 'lost' that new strokes may lie anywhere on it.
 */
async function placeSticker(dev: RebuildDevice, path: string, strokes: MadeStroke[]): Promise<Placed> {
  let box: Rect | null = null;
  for (let attempt = 1; attempt <= STICKER_TRIES && box === null; attempt++) {
    if (!(await dev.insertSticker(path))) {
      return attempt === 1 ? {kind: 'refused', step: 'insertSticker'} : {kind: 'lost', step: 'insertSticker, sent again'};
    }
    for (let i = 0; i < LASSO_TRIES && box === null; i++) {
      await dev.wait(LASSO_WAIT_MS);
      box = await dev.lassoBox();
    }
  }
  if (box === null) {
    return {kind: 'lost', step: 'no selection box came for the sticker'};
  }
  const shift = await shiftOf(dev, strokes);
  // Left as it was for landscape pages (TASK-0185): no page calls this file. Before one does, `boxFor` needs the page's size
  // and the sticker needs `stickerShift`, as in `placeSticker` of src/supernote.ts.
  const to = shift === null ? boxFor(boxOfPoints(strokes.flatMap(s => s.points)) as Rect, box) : boxMovedBack(box, shift);
  if (!sameBox(to, box) && !(await dev.moveLasso(to))) {
    if (await dev.deleteLasso()) {
      return {kind: 'refused', step: 'resizeLassoRect'};
    }
    await dev.closeLasso();
    return {kind: 'lost', step: 'resizeLassoRect, and the new strokes could not be taken away'};
  }
  await dev.closeLasso();
  await dev.wait(SETTLE_MS);
  return {kind: 'placed'};
}

/**
 * Puts the new strokes on the page and takes the pieces away, in this order:
 * 1. Stop when this plugin cannot delete pieces, so no stroke is ever put in beside a piece that cannot go.
 * 2. For each layer, the open one first: write the sticker, open the layer, put the sticker in, save the note. A refusal
 *    ends this step; the pieces it was for stay. Then open the user's layer again.
 * 3. Read the page until every new stroke is found, by its tag, layer and ends. When one is missing, no piece is deleted.
 * 4. Find the pieces in that same read, by number and outline, and delete them by their numbers in it, in one call.
 * 5. Read the page again: the new strokes are still there, and as many items fewer as were deleted. Only then do the
 *    pieces count as gone.
 * 6. Send the new strokes once more, for their outlines. A refusal here costs nothing.
 *
 * The new strokes go in first, so a refused write never costs the user ink. The price is the Supernote's undo list, which
 * the delete empties. Never throws.
 */
export async function putStrokes(dev: RebuildDevice, open: RebuildPage, pieces: readonly MadePiece[]): Promise<PutReport> {
  const started = dev.now();
  const report: PutReport = {
    outcome: 'nothing',
    rebuilt: [],
    kept: pieces.map(p => p.num),
    strokes: 0,
    failedStep: null,
    problem: null,
    leftOnLayer: false,
    sentAgain: false,
    writeMs: 0,
  };
  const end = (outcome: RebuildOutcome, failedStep: string | null = null, problem?: string): PutReport => ({
    ...report,
    outcome,
    failedStep,
    problem: problem ?? (outcome === 'done' || outcome === 'nothing' || outcome === 'not-ready' ? null : REBUILD_PROBLEMS[outcome]),
    writeMs: dev.now() - started,
  });
  if (pieces.length === 0) {
    return end('nothing');
  }
  /** Whether a sticker was sent, so the page may have changed. */
  let touched = false;
  try {
    const why = dev.whyNoDelete();
    if (why !== null) {
      return end('not-ready', 'the delete of the pieces', why);
    }
    if (!(await dev.saveNote())) {
      return end('not-written', 'saveCurrentNote');
    }
    const layers = await dev.layers(open);
    if (layers === null) {
      return end('not-read', 'getLayers');
    }

    dev.progress('Drawing the rebuilt strokes');
    await dev.closeLasso();
    const home = pickableLayers(layers).find(l => l.isCurrentLayer)?.layerId ?? null;
    const ids = [...new Set(pieces.map(p => p.layerId))].sort((a, b) => Number(b === home) - Number(a === home));
    let here = home;
    let stop: {outcome: 'not-written' | 'unsure'; step: string} | null = null;
    let saved = true;
    const placed: MadePiece[] = [];
    for (const layerId of ids) {
      const group = pieces.filter(p => p.layerId === layerId);
      const strokes = group.flatMap(p => p.strokes);
      if (strokes.length > 0) {
        // A sticker's elements must name layer 0; the sticker lands on the open layer.
        const path = await dev.writeSticker(strokes.map(s => ({...s.element, layerNum: STICKER_LAYER})));
        if (path === null) {
          stop = {outcome: 'not-written', step: 'convertElement2Sticker'};
          break;
        }
        if (here !== layerId) {
          if (!(await dev.openLayer(open, layers, layerId))) {
            stop = {outcome: 'not-written', step: 'modifyLayers'};
            break;
          }
          here = layerId;
          await dev.wait(LAYER_LOAD_MS);
        }
        touched = true;
        const put = await placeSticker(dev, path, strokes);
        saved = await dev.saveNote();
        if (put.kind !== 'placed') {
          stop = {outcome: put.kind === 'lost' ? 'unsure' : 'not-written', step: put.step};
          break;
        }
        if (!saved) {
          stop = {outcome: 'unsure', step: 'saveCurrentNote, after the sticker'};
          break;
        }
      }
      placed.push(...group);
    }
    if (here !== home) {
      // A change of layer loads the note again from its file, so it is not done while the file lacks the new strokes.
      report.leftOnLayer = home === null || !saved || !(await dev.openLayer(open, layers, home));
      if (!report.leftOnLayer) {
        await dev.wait(LAYER_LOAD_MS);
      }
    }
    if (placed.length === 0 && stop !== null) {
      return end(stop.outcome, stop.step);
    }

    dev.progress('Checking the rebuilt strokes');
    const wanted = placed.flatMap(p => p.strokes);
    const back = await readUntil(dev, open, items => findStrokes(dev, items, wanted));
    if (back === null) {
      return stop?.outcome === 'unsure' ? end('unsure', stop.step) : end('not-found', 'the new strokes on the page');
    }
    report.strokes = wanted.length;
    const going: {piece: MadePiece; at: PieceOnPage}[] = [];
    for (const piece of placed) {
      const at = await findPiece(dev, back.items, piece);
      if (at !== null && !going.some(g => g.at.num === at.num)) {
        going.push({piece, at});
      }
    }
    if (going.length > 0) {
      dev.progress('Removing the old strokes');
      const refused = await dev.deletePieces(
        open,
        going.map(g => g.at),
      );
      if (refused !== null) {
        dev.log('rebuild step: the pieces were not deleted: ' + refused);
        return stop?.outcome === 'unsure' ? end('unsure', stop.step) : end('not-removed', 'the delete of the pieces');
      }
      const after = await readUntil(dev, open, async items => (items.length === back.items.length - going.length ? findStrokes(dev, items, wanted) : null));
      if (after === null) {
        return end('unsure', 'the page read after the delete');
      }
      const gone = new Set(going.map(g => g.piece.num));
      report.rebuilt = report.kept.filter(n => gone.has(n));
      report.kept = report.kept.filter(n => !gone.has(n));
      if (after.value.length > 0) {
        const again = await dev.sendAgain(open, after.value);
        report.sentAgain = again === null;
        if (again !== null) {
          dev.log('rebuild step: the new strokes were not sent again: ' + again);
        }
      }
    }
    if (stop !== null) {
      return end(stop.outcome, stop.step);
    }
    return report.kept.length > 0 ? end('not-removed', 'a piece that is not on the page as it was read') : end('done');
  } catch (e) {
    return end(touched ? 'unsure' : 'not-written', 'threw: ' + messageOf(e));
  }
}

// ---- Both parts -----------------------------------------------------------------------------------------------------

/** How many pieces were left for each reason. */
export function leftCounts(left: readonly LeftPiece[]): Partial<Record<LeftWhy, number>> {
  const out: Partial<Record<LeftWhy, number>> = {};
  for (const {why} of left) {
    out[why] = (out[why] ?? 0) + 1;
  }
  return out;
}

/** The one log line of a run: the counts, the ending and the times. */
export function rebuildLogLine(r: RebuildReport): string {
  const left = Object.entries(leftCounts(r.left)).map(([why, n]) => why + ' ' + n);
  return (
    'rebuild: asked ' + r.asked + ', rebuilt ' + r.rebuilt.length + ', new strokes ' + r.strokes + ', kept ' + r.kept.length +
    ', left ' + r.left.length + (left.length > 0 ? ' (' + left.join(', ') + ')' : '') +
    ', ended ' + r.outcome + (r.failedStep !== null ? ' at ' + r.failedStep : '') +
    ', read page ' + r.readPageMs + ' ms, read file ' + r.readFileMs + ' ms, make ' + r.makeMs + ' ms, write ' + r.writeMs + ' ms, total ' + r.totalMs + ' ms'
  );
}

/** Rebuilds the pieces asked for on the open page: `makeStrokes`, then `putStrokes`. Writes one log line. Never throws. */
export async function runRebuild(dev: RebuildDevice, open: RebuildPage, asks: readonly RebuildAsk[]): Promise<RebuildReport> {
  const started = dev.now();
  const made = await makeStrokes(dev, open, asks);
  const put = await putStrokes(dev, open, made.pieces);
  const report: RebuildReport = {
    ...put,
    ...(made.failedStep !== null ? {outcome: 'not-read' as const, failedStep: made.failedStep, problem: REBUILD_PROBLEMS['not-read']} : {}),
    asked: new Set(asks.map(a => a.num)).size,
    left: made.left,
    readPageMs: made.readPageMs,
    readFileMs: made.readFileMs,
    makeMs: made.makeMs,
    totalMs: dev.now() - started,
  };
  dev.log(rebuildLogLine(report));
  return report;
}
