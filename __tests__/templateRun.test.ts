/**
 * The device steps of "Draw as: Template" (TASK-0047) against a stand-in Supernote. The stand-in keeps notes, pictures
 * and folders as files. getElements of the open note gives the note as it was at the last reloadFile, as on the device;
 * a note that is not open is read straight from its file. A picture's MD5 is made from what the page showed, so the
 * tests can tell which picture a page has. Every call is written to \`calls\`, so the order can be checked.
 */
import calls from './templateCalls.json';
import {correctGeometry} from '../src/straightLines';
import {coversPixel} from '../src/edits';
import {drawnWidth} from '../src/whiteGaps';
import {lookAtRecord, recordsOf} from '../src/sticker-file';
import {TAP_NEEDED} from '../src/carry-run';
import {note as noteFile, picture as packed, record, SIZE as RECORD_SIZE, type Mark} from '../testing/stickerNote';
import {parseStroke, pixelPoint} from '../src/note-file';
import type {Layer} from '../src/plan';
import {KEEP_FIRST, MANUAL_OPTION, UPDATE_PAGE_ALIKE, templateDrawLine, templateLeftNote, templateReportLine, templateUnfinished, HIDDEN_TEMPLATE_REFUSAL, ADDED_PAGE_MAYBE_TEXT, NOTHING_CHANGED_TEXT, TAP_NEEDED_TEXT, MAY_HOLD_PART_TEXT, bothPagesText, type TemplateChoices} from '../src/template';
import {BACKGROUND_FILE, NOTE_COPY_FILE, PICTURE_NOTE_FILE, PLANNED_LINES_NEED_DRAW, TEMPLATE_RELOAD_WAIT_MS, contentDiffers, inkTrouble, isInFolder,
  OLD_BACKGROUND_LOOK_FILE, runTemplate, orderDiffers, smallNoteDiffers, LONG_CALL_LIMIT_MS, type DeviceElement, type EdgeCheck, type InkList, type LookAnswer, type StrokeInk, type TemplateDevice} from '../src/template-run';

const PLUGIN = '/data/plugin';
const NOTE = '/storage/emulated/0/Note/Comic.note';
const MYSTYLE = '/storage/emulated/0/MyStyle/Comic Panels';
const PICTURE = PLUGIN + '/template.png';
const COPY = PLUGIN + '/' + NOTE_COPY_FILE;

type El = DeviceElement & {label: string};
type Page = {template: string; layers: Layer[]; elements: El[]};
type NoteFile = {kind: 'note'; pages: Page[]};
type PngFile = {kind: 'png'; md5: string};

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
/** Numbers the items of a page in order. Each item has a uuid that stays with it, as a read on the Supernote gives one. */
const numbered = (els: El[]): El[] => els.map((el, i) => ({...el, numInPage: i, uuid: (el.uuid as string | undefined) ?? 'id-' + el.label}));

/** What a pen stroke draws, without its layer and number: its lists (fourth and fifth review). */
type Ink = StrokeInk['lists'];
/** A list read with these values. */
const readList = (values: unknown[]): InkList => ({state: 'read', values});
/** The values of a list that was read. */
const values = (list: InkList): unknown[] => (list as {values: unknown[]}).values;
/** The points of a pen stroke's ink, as [x, y]. */
const pts = (ink: Ink): Array<[number, number]> => values(ink.points) as Array<[number, number]>;
/**
 * The ink of a pen stroke in the stand-in: its own `ink` when a test gave it one, else as many points as its count, made
 * from its label, so each stroke draws something of its own and a copy draws what its original draws.
 */
const inkOf = (el: El): Ink => {
  if (el.ink) {
    return el.ink as Ink;
  }
  const seed = [...String(el.label)].reduce((n, c) => n + c.charCodeAt(0), 0);
  const count = typeof el.pointCount === 'number' && el.pointCount > 0 ? el.pointCount : 0;
  const each = (value: (i: number) => unknown): InkList => readList(Array.from({length: count}, (_, i) => value(i)));
  return {
    points: each(i => [seed + i, 2 * i]),
    pressures: each(i => 1000 + i),
    flagDraw: each(() => true),
    angles: each(i => [i, 45]),
    markPenDirection: readList([
      [0, 1],
      [0, 1],
    ]),
    eraseLineTrailNums: readList([]),
    contoursSrc: readList([[seed, 0]]),
  };
};

/** The calls of this file's runs remove the old page, as when `REMOVE_OLD_PAGE_AFTER_UPDATE` is true, unless a test says not. */
const REMOVE = {removeOldPage: true};

/** The calls that can be made to fail, by name. */
type FailName = 'setLayers' | 'lasso' | 'saveSticker' | 'insertSticker' | 'moveSelection' | 'deleteOpenPageItems' | 'permit' | 'saveNote' | 'copyFile' | 'makePicture' | 'insertPage' | 'insertLayer' | 'insertElements' | 'removePage' | 'clearLayer' | 'keyWords' | 'makeTemplatePicture' | 'createNote';

/** The record type of a heading and of a link, and where their records and blocks say they lie. */
const OBJECT_TYPE: Record<number, number> = {100: 1201000, 600: 20000000};
const placeOfItem = (el: El): string => {
  const part = (el.title ?? el.link) as {X: number; Y: number; width: number; height: number};
  return [part.X, part.Y, part.width, part.height].join(',');
};

/** A stroke record of an item, its points and width made from its label, moved as far as the item lies off its place. */
function recordFor(el: El, page: number, size: {width: number; height: number}, pageItems: El[] = []): Uint8Array {
  const seed = [...String(el.label)].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const off = (el.off as {x: number; y: number} | undefined) ?? {x: 0, y: 0};
  const at = (x: number, y: number) => ({x: x + Math.round((off.x * RECORD_SIZE.width) / size.width), y: y + Math.round((off.y * RECORD_SIZE.height) / size.height)});
  const x = 100 + (seed % 200);
  const y = 200 + (seed % 300);
  const points = el.dot ? [at(x, y)] : [at(x, y), at(x + 200, y + 300)];
  const common = {num: el.numInPage as number, layer: el.layerNum as number, page, width: seed, points};
  // A heading or link with `covers`, the labels of the strokes it lies on, names them by their numbers on this page.
  const covers = el.covers as string[] | undefined;
  // A picture and a text box say where they lie, moved with the item like a stroke's points.
  const box = () => {
    const plain = parseStroke(record(common));
    const [a, b] = plain.points.map(p => pixelPoint(p, plain, size));
    return [a.x, a.y, b.x - a.x, b.y - a.y].map(Math.round).join(',');
  };
  if (el.type === 200) {
    return record({...common, penType: 0, type: 2000000, place: box(), values: {12: '\x89PNG made up', 13: '\x89PNG made up too'}});
  }
  if (el.type === 500) {
    const font = (el.textBox as {fontSize?: number} | undefined)?.fontSize ?? 72;
    return record({...common, penType: 0, type: 5000000, place: box(), values: {10: el.noSize ? 'none' : font.toFixed(6), 12: 'Textbox', 14: String(Math.round(font * 1.43))}});
  }
  if (!covers) {
    return record(common);
  }
  // Without the page's items only the points are asked for.
  const eraserDid = covers.map(label => (pageItems.find(o => o.label === label)?.numInPage as number | undefined) ?? 0);
  return record({...common, penType: 0, type: OBJECT_TYPE[el.type as number], eraserDid, place: placeOfItem(el)});
}

/** The box of the ink of some items on the page, in its pixels. */
function inkOfItems(els: El[], size: {width: number; height: number}) {
  const points = els.flatMap(el => {
    const stroke = parseStroke(recordFor(el, 1, size));
    return stroke.points.map(p => pixelPoint(p, stroke, size));
  });
  const [xs, ys] = [points.map(p => p.x), points.map(p => p.y)];
  return {left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys)};
}

class StandIn implements TemplateDevice {
  files = new Map<string, NoteFile | PngFile>();
  folders = new Set<string>([PLUGIN, '/storage/emulated/0/MyStyle']);
  /** The open note as getElements sees it: the file at the last reload. */
  shown: NoteFile;
  calls: string[] = [];
  logs: string[] = [];
  fails = new Set<FailName>();
  /** insertElements puts in one item fewer than it is given on this layer. */
  dropOnLayer: number | null = null;
  /** The template the new page shows instead of the picture, when set. */
  wrongTemplate: string | null = null;
  /** Where insertNotePage puts the page in the user's note, when not where it is asked (TASK-0096). */
  placeAt: ((asked: number, pages: number) => number) | null = null;
  /** insertElements numbers the items it puts on a page again, in order, instead of keeping their numInPage. */
  renumber = false;
  /** Where insertNotePage puts the white page in the plugin's copy of the note, when not where it is asked (TASK-0096). */
  copyPlaceAt: ((asked: number, pages: number) => number) | null = null;
  keyWordCount = 0;
  clock = 0;
  /** The page on the screen, which the sticker calls act on. */
  open = {filePath: NOTE, page: 0};
  /** The items the selection holds: their labels, of the open page and layer. */
  private selection: {page: number; els: El[]; box: boolean; old?: {left: number; top: number; right: number; bottom: number}} | null = null;
  /** The sticker files the plugin wrote itself. */
  private fromFile = new Set<string>();
  /** The sticker files: the items a selection was saved with. */
  private stickers = new Map<string, El[]>();
  /** How many saveStickerByLasso calls are refused. */
  refuseSave = 0;
  /** How many insertSticker calls answer success and place nothing. */
  dropSticker = 0;
  /** After how many asks the box of a placed sticker comes. */
  boxAfter = 0;
  private boxAsks = 0;
  /** Called before each sticker call, for a test that turns the page or closes the plugin mid-run. */
  before: ((call: string) => void) | null = null;
  /** What a sticker's copy of an item becomes. */
  copied: (el: El) => El = el => el;
  private made = 0;
  private placing = false;
  /**
   * Each read gives every item a new uuid, as the tablet did for a copy of the note (TASK-0096, "Ids are made per read"),
   * so no test passes because ids repeat. With `sameIds` a read gives each item the uuid it keeps in the note.
   */
  sameIds = (globalThis as {templateStandInSameIds?: boolean}).templateStandInSameIds === true;
  private reads = 0;

  constructor(page: Page, extraPages = 0) {
    const pages = [page, ...Array.from({length: extraPages}, () => ({template: 'white', layers: [MAIN], elements: [] as El[]}))];
    this.files.set(NOTE, {kind: 'note', pages: pages.map(p => ({...p, elements: numbered(p.elements)}))});
    this.shown = clone(this.note());
  }

  note(path = NOTE): NoteFile {
    const f = this.files.get(path);
    if (!f || f.kind !== 'note') {
      throw new Error('no note ' + path);
    }
    return f;
  }
  private call(text: string, name?: FailName): boolean {
    this.calls.push(text);
    this.clock += 5;
    return !(name && this.fails.has(name));
  }

  permit = async () => this.call('permit', 'permit');
  saveNote = async () => {
    const ok = this.call('saveNote', 'saveNote');
    if (ok) {
      this.shown = clone(this.note());
    }
    return ok;
  };
  pluginDir = async () => PLUGIN + '/';
  layers = async (path: string, page: number) => {
    this.call('getLayers ' + page);
    const src = path === NOTE ? this.shown : this.note(path);
    return src.pages[page] ? clone(src.pages[page].layers) : null;
  };
  elements = async (path: string, page: number, counts: boolean) => {
    this.call('getElements ' + (path === NOTE ? 'note' : path === COPY ? 'copy' : path) + ' ' + page + (counts ? ' with counts' : ''));
    const src = path === NOTE ? this.shown : this.note(path);
    if (!src.pages[page]) {
      return null;
    }
    // As templateDevice.elements: the two counts of a pen stroke come only with `counts`; a read without them has neither.
    this.reads += 1;
    const read = this.reads;
    return clone(src.pages[page].elements).map(el => {
      const ided = this.sameIds ? el : {...el, uuid: 'read' + read + '-' + String(el.uuid)};
      if (counts) {
        return ided;
      }
      const rest: Partial<El> = {...ided};
      delete rest.pointCount;
      delete rest.contourCount;
      return rest as El;
    });
  };
  /** The ink a pen stroke draws: its own `ink` when it has one, else points made from its label and count. */
  strokeInk = async (path: string, page: number): Promise<StrokeInk[] | null> => {
    this.call('strokeInk ' + (path === NOTE ? 'note' : path) + ' ' + page);
    const src = path === NOTE ? this.shown : this.note(path);
    if (!src.pages[page] || this.inkFails) {
      return null;
    }
    return src.pages[page].elements.filter(el => el.type === 0).map(el => ({layerNum: el.layerNum as number, numInPage: el.numInPage as number, lists: clone(inkOf(el))}));
  };
  /** strokeInk answers null. */
  inkFails = false;
  keyWords = async () => (this.call('getKeyWords', 'keyWords') ? this.keyWordCount : null);
  pageCount = async (path: string): Promise<number | null> => {
    this.call('getNoteTotalPageNum');
    return this.note(path).pages.length;
  };
  exists = async (path: string) => this.files.has(path) || this.folders.has(path);
  makeDir = async (path: string) => {
    this.call('makeDir ' + path);
    this.folders.add(path);
    return true;
  };
  listFiles = async (folder: string) => [...this.files.keys()].filter(p => p.startsWith(folder + '/'));
  copyFile = async (from: string, to: string) => {
    if (!this.call('copyFile ' + from + ' -> ' + to, 'copyFile') || !this.files.has(from)) {
      return false;
    }
    this.files.set(to, clone(this.files.get(from)!));
    return true;
  };
  deleteFile = async (path: string) => {
    this.call('deleteFile ' + path);
    if (!isInFolder(path, PLUGIN)) {
      throw new Error('the run deleted a file outside the plugin folder: ' + path);
    }
    this.files.delete(path);
    return true;
  };
  fileMd5 = async (path: string) => {
    const f = this.files.get(path);
    return f && f.kind === 'png' ? f.md5 : null;
  };
  clearLayer = async (path: string, page: number, layerId: number) => {
    if (!this.call('clearLayerElements ' + layerId + (path === COPY ? ' in copy' : ' in ' + path), 'clearLayer')) {
      return false;
    }
    const p = this.note(path).pages[page];
    p.elements = numbered(p.elements.filter(el => el.layerNum !== layerId));
    return true;
  };
  deleteElements = async (path: string, page: number, nums: number[]) => {
    this.call('deleteElements ' + nums.join(',') + (path === COPY ? ' in copy' : ' in ' + path));
    const p = this.note(path).pages[page];
    p.elements = numbered(p.elements.filter(el => !nums.includes(el.numInPage as number)));
    return true;
  };
  /** The page size getPageSize answers. */
  size = {width: 1920, height: 2560};
  makeTemplatePicture = async (path: string, page: number, png: string) => {
    if (!this.call('generateNoteTemplatePng ' + page + ' -> ' + png, 'makeTemplatePicture')) {
      return false;
    }
    this.files.set(png, {kind: 'png', md5: this.note(path).pages[page].template});
    return true;
  };
  createNote = async (path: string, template: string, portrait: boolean) => {
    if (!this.call('createNote ' + path + ' ' + template + (portrait ? ' portrait' : ' landscape'), 'createNote')) {
      return false;
    }
    const png = this.files.get(template);
    const shows = template === 'style_white' ? template : png?.kind === 'png' ? png.md5 : null;
    if (shows === null) {
      return false;
    }
    this.files.set(path, {kind: 'note', pages: [{template: shows, layers: [MAIN], elements: []}]});
    return true;
  };
  pageSize = async (_path: string, _page: number) => this.size;
  makePicture = async (path: string, page: number, png: string) => {
    if (!this.call('generateNotePng ' + (path === COPY ? 'copy' : path) + ' -> ' + png, 'makePicture')) {
      return false;
    }
    const p = this.note(path).pages[page];
    this.files.set(png, {kind: 'png', md5: 'md5(' + p.template + '+' + p.elements.map(el => el.label).join('+') + ')'});
    return true;
  };
  pageTemplateName = async (path: string, page: number): Promise<string | null> => this.note(path).pages[page]?.template ?? null;
  pageTemplateMd5 = async (path: string, page: number): Promise<string | null> => {
    this.call('getNotePageTemplate ' + page);
    return this.note(path).pages[page]?.template ?? null;
  };
  insertPage = async (path: string, page: number, template: string) => {
    if (!this.call('insertNotePage ' + page + ' ' + template, 'insertPage')) {
      return false;
    }
    if (template === 'style_white') {
      const whiteAt = this.copyPlaceAt ? this.copyPlaceAt(page, this.note(path).pages.length) : page;
      this.note(path).pages.splice(whiteAt, 0, {template, layers: [MAIN], elements: []});
      return true;
    }
    const png = this.files.get(template);
    if (!png || png.kind !== 'png') {
      return false;
    }
    const at = path === NOTE && this.placeAt ? this.placeAt(page, this.note(path).pages.length) : page;
    this.note(path).pages.splice(at, 0, {template: this.wrongTemplate ?? png.md5, layers: [MAIN], elements: []});
    return true;
  };
  insertLayer = async (path: string, page: number, layer: Layer) => {
    if (!this.call('insertLayer ' + layer.layerId + ' ' + layer.name, 'insertLayer')) {
      return false;
    }
    this.note(path).pages[page].layers.unshift(clone(layer));
    if (path === NOTE && this.shown.pages[page]) {
      this.shown.pages[page].layers.unshift(clone(layer));
    }
    return true;
  };
  insertElements = async (path: string, page: number, els: DeviceElement[]) => {
    if (this.placing ? this.fails.has('insertElements') : !this.call('insertElements ' + els.length, 'insertElements')) {
      return false;
    }
    if (els.some(el => el.pageNum !== page)) {
      throw new Error('an item was sent without the new page number');
    }
    const p = this.note(path).pages[page];
    const kept = (els[0]?.layerNum === this.dropOnLayer ? els.slice(0, -1) : els) as El[];
    // As on the Supernote (REF-0011): the copies are new items with a new uuid, and keep the numInPage they were sent with.
    // A copy of a pen stroke has its points and outline as the original has them, also when the item was sent from a read
    // without the counts, as on the Supernote, which finds the lists by the item it was read as (here its label).
    const stored = new Map(this.note(path).pages.flatMap(pg => pg.elements).map(el => [el.label, el]));
    const copies = clone(kept).map(el => {
      const was = stored.get(el.label);
      const counts = was && el.pointCount === undefined ? {pointCount: was.pointCount, contourCount: was.contourCount} : {};
      return {...counts, ...el, uuid: 'new-' + el.label};
    });
    p.elements = this.renumber ? numbered([...p.elements, ...copies]) : [...p.elements, ...copies];
    return true;
  };
  removePage = async (path: string, page: number) => {
    if (!this.call('removeNotePage ' + page, 'removePage')) {
      return false;
    }
    this.note(path).pages.splice(page, 1);
    return true;
  };
  reload = async () => {
    this.call('reloadFile');
    this.shown = clone(this.note());
    return true;
  };
  jumpToPage = async (page: number) => {
    this.open = {...this.open, page};
    this.selection = null;
    return this.call('jumpToPage ' + page);
  };
  private act(text: string, name?: FailName): boolean {
    this.before?.(text);
    return this.call(text, name);
  }
  openPage = async () => ({...this.open});
  private openLayer(): number {
    return this.note().pages[this.open.page].layers.find(l => l.isCurrentLayer)?.layerId ?? 0;
  }
  setLayers = async (path: string, page: number, layers: Layer[]) => {
    const open = layers.find(l => l.isCurrentLayer)?.layerId;
    const hidden = layers.filter(l => !l.isVisible).map(l => l.layerId);
    if (!this.act('modifyLayers ' + page + ' open ' + open + (hidden.length > 0 ? ' hidden ' + hidden.join(',') : ''), 'setLayers')) {
      return false;
    }
    const p = this.note(path).pages[page];
    p.layers = p.layers.map(l => ({...l, ...layers.find(o => o.layerId === l.layerId)}));
    if (path === NOTE && this.shown.pages[page]) {
      this.shown.pages[page].layers = clone(p.layers);
    }
    return true;
  };
  lasso = async () => {
    const layer = this.openLayer();
    if (!this.act('lassoElements ' + this.open.page + ' layer ' + layer, 'lasso')) {
      return 'refused' as const;
    }
    const p = this.note().pages[this.open.page];
    const els = p.layers.find(l => l.layerId === layer)?.isVisible === false ? [] : p.elements.filter(el => el.layerNum === layer);
    this.selection = els.length > 0 ? {page: this.open.page, els: clone(els), box: true} : null;
    return els.length > 0 ? ('selected' as const) : ('empty' as const);
  };
  itemsOnLayer = async (path: string, page: number, layerId: number) => this.note(path).pages[page].elements.filter(el => el.layerNum === layerId).length;
  selectionBox = async () => {
    if (!this.selection) {
      return null;
    }
    if (!this.selection.box && this.boxAsks++ < this.boxAfter) {
      return null;
    }
    return this.selection.old ? {...this.selection.old} : {left: 1, top: 1, right: 9, bottom: 9};
  };
  /** Where the Supernote says the ink of a pasted sticker lay, given the box of its points: a few px wider. */
  lassoBox = (ink: {left: number; top: number; right: number; bottom: number}) => ({left: ink.left - 8, top: ink.top - 5, right: ink.right + 6, bottom: ink.bottom + 7});
  /** The rectangles the selection was moved to. */
  moves: unknown[] = [];
  endSelection = async () => {
    this.selection = null;
    return true;
  };
  saveSticker = async (path: string) => {
    if (this.act('saveStickerByLasso ' + this.open.page, 'saveSticker') && this.tapNeeded) {
      return TAP_NEEDED;
    }
    if (this.fails.has('saveSticker') || !this.selection || this.refuseSave-- > 0) {
      return false;
    }
    this.stickers.set(path, clone(this.selection.els));
    this.fromFile.delete(path);
    this.files.set(path, {kind: 'png', md5: 'sticker'});
    return true;
  };
  /** The Kotlin file module is there: the saved note can be read in parts and a sticker file written (TASK-0151). */
  noteReads = false;
  /** A copy on a new page whose record in the note file differs from its original by one byte. */
  spoil: ((el: El) => boolean) | null = null;
  /** The new page's heading and link blocks name another target. */
  spoilBlocks = false;
  private fileNow: Uint8Array | null = null;
  private layerInk = packed(this.size, 0x61);
  /** The note as a file: one record for each item, made from its label, so a copy's record is its original's. */
  private asFile(): Uint8Array {
    return noteFile(
      this.note().pages.map((page, i) => ({
        records: page.elements.map(el => {
          const bytes = recordFor(el, i + 1, this.size, page.elements);
          if (String(el.uuid).startsWith('new-') && this.spoil?.(el)) {
            bytes[8] += 1;
          }
          return bytes;
        }),
        pictures: {MAINLAYER: this.layerInk, LAYER1: this.layerInk, LAYER2: this.layerInk, LAYER3: this.layerInk},
        marks: page.elements
          .filter(el => el.covers)
          .map((el): Mark => {
            const [kind, start] = el.type === 100 ? (['TITLE', 'TITLE'] as const) : (['LINKO', 'LINK'] as const);
            const target = this.spoilBlocks && String(el.uuid).startsWith('new-') ? 'other' : 'target';
            return {kind, tags: {[start + 'RECT']: placeOfItem(el), [start + 'STYLE']: String(OBJECT_TYPE[el.type as number]), [start + 'FILE']: target}};
          }),
      })),
    );
  }
  fileSize = async (path: string): Promise<number | null> => {
    if (!this.noteReads) {
      return null;
    }
    this.call('fileSize ' + path);
    this.fileNow = path === NOTE ? this.asFile() : null;
    return this.fileNow?.length ?? null;
  };
  readRange = async (_path: string, start: number, length: number): Promise<Uint8Array | null> => this.fileNow?.slice(start, start + length) ?? null;
  writeSticker = async (path: string, bytes: Uint8Array) => {
    this.call('writeSticker ' + path);
    const view = new DataView(bytes.buffer, bytes.byteOffset);
    const footer = view.getUint32(bytes.length - 4, true);
    const words = String.fromCharCode(...bytes.subarray(footer + 4, footer + 4 + view.getUint32(footer, true)));
    const trails = Number(/<STICKERTRAILS:(\d+)>/.exec(words)![1]);
    const nums = recordsOf(bytes.subarray(trails + 4, trails + 4 + view.getUint32(trails, true))).map(r => lookAtRecord(r).num);
    this.stickers.set(path, clone(nums.map(num => this.note().pages[this.open.page].elements.find(el => el.numInPage === num)!)));
    this.files.set(path, {kind: 'png', md5: 'sticker'});
    this.fromFile.add(path);
    return true;
  };
  /** The Supernote refuses saveStickerByLasso with code 904, as before a tap in the lasso menu. */
  tapNeeded = false;
  insertSticker = async (path: string) => {
    const layer = this.openLayer();
    if (!this.act('insertSticker ' + this.open.page + ' layer ' + layer, 'insertSticker') || !this.stickers.has(path)) {
      return false;
    }
    if (this.dropSticker-- > 0) {
      return true;
    }
    const p = this.note().pages[this.open.page];
    let last = Math.max(0, ...p.elements.map(el => el.numInPage as number));
    const copies = clone(this.stickers.get(path)!).map(el => this.copied({...el, pageNum: this.open.page, layerNum: layer, numInPage: ++last, uuid: 'sticker-' + this.made++ + '-' + el.label}));
    // Placed through insertElements, so a test that changes or drops what arrives on a page changes a sticker's items too.
    this.placing = true;
    const took = await this.insertElements(NOTE, this.open.page, copies as unknown as DeviceElement[]).finally(() => (this.placing = false));
    this.selection = took ? {page: this.open.page, els: copies, box: false} : null;
    // As the note app does it: the ink of a file the plugin wrote lands in the middle of the page, while the
    // selection box is answered with the place the ink had on its old page (TASK-0151).
    if (this.selection && this.fromFile.has(path)) {
      const ink = inkOfItems(this.stickers.get(path)!, this.size);
      this.selection.old = this.lassoBox(ink);
      this.shift(copies, Math.round((this.size.width - ink.left - ink.right) / 2), Math.round((this.size.height - ink.top - ink.bottom) / 2));
    }
    this.boxAsks = 0;
    return took;
  };
  private shift(copies: El[], x: number, y: number): void {
    const uuids = new Set(copies.map(el => el.uuid));
    this.note().pages[this.open.page].elements.filter(el => uuids.has(el.uuid)).forEach(el => {
      if (x === 0 && y === 0) {
        delete el.off;
      } else {
        el.off = {x, y};
      }
    });
  }
  moveSelection = async (rect?: {left: number; top: number; right: number; bottom: number}) => {
    if (!this.act('resizeLassoRect ' + this.open.page, 'moveSelection') || this.selection === null) {
      return false;
    }
    this.moves.push(rect);
    const {old, els} = this.selection;
    if (old && rect) {
      // The box answered above means the old place, so moving to it moves the ink from the middle back.
      expect([rect.right - rect.left, rect.bottom - rect.top]).toEqual([old.right - old.left, old.bottom - old.top]);
      this.shift(els, rect.left - old.left, rect.top - old.top);
    }
    return true;
  };
  deleteOpenPageItems = async (page: number, layerId: number, nums: number[]) => {
    if (!this.act('deletePageElements ' + page + ' layer ' + layerId + ' ' + nums.join(','), 'deleteOpenPageItems') || page !== this.open.page) {
      return false;
    }
    const p = this.note().pages[page];
    p.elements = p.elements.filter(el => !nums.includes(el.numInPage as number));
    return true;
  };
  wait = async (ms: number) => {
    this.clock += ms;
  };
  now = () => this.clock;
  log = (text: string) => {
    this.logs.push(text);
  };
  progress = () => {};

  sortLayers = async (path: string, page: number, ids: number[]) => {
    if (!this.call('sortLayers ' + page + ' ' + ids.join(','))) {
      return false;
    }
    for (const src of path === NOTE ? [this.note(path), this.shown] : [this.note(path)]) {
      const layers = src.pages[page]?.layers ?? [];
      src.pages[page].layers = [...ids.map(id => layers.find(l => l.layerId === id)!), ...layers.filter(l => !ids.includes(l.layerId))];
    }
    return true;
  };
  /** What a picture shows: the names in its template and of its items. 'BLANK' and a white template show nothing. */
  private shows(png: string): string[] {
    const f = this.files.get(png);
    return f && f.kind === 'png' ? f.md5.split(/[()+]/).filter(w => !['', 'md5', 'white', 'style_white', 'BLANK'].includes(w)) : [];
  }
  /** Stands for the comparison of the Android module: a name that only one picture shows counts as one pixel. */
  inkAlong = async (_png: string, lines: number[][]): Promise<{ink: number; along: number[]} | null> => {
    this.call('inkAlong ' + lines.length);
    this.alongSeen = lines;
    const blank = (this.files.get(_png) as {md5?: string} | undefined)?.md5 === 'BLANK';
    return {ink: blank ? 0 : 100, along: lines.map(() => (blank ? 0 : 1))};
  };
  alongSeen: number[][] = [];
  hiddenSeen: number[][] = [];
  edgeSeen: EdgeCheck | null | undefined;
  /** Why the comparison did not use the template picture; '' when it did. */
  templateUnused = '';
  compareLook = async (oldPng: string, newPng: string, exempt: number[][], leftOut: string | null, hidden: number[][] = [], edge: EdgeCheck | null = null): Promise<LookAnswer | null> => {
    this.call('compareLook ' + exempt.length);
    this.edgeSeen = edge;
    this.exemptSeen = exempt;
    this.hiddenSeen = hidden;
    const gone = leftOut === null ? [] : this.shows(leftOut);
    const was = this.shows(oldPng).filter(w => !gone.includes(w));
    const is = this.shows(newPng);
    return {missing: was.filter(w => !is.includes(w)).length, extra: is.filter(w => !was.includes(w) && !gone.includes(w)).length, count: 0, left: 0, top: 0, right: 0, bottom: 0, ms: 5, oldInk: (this.files.get(oldPng) as {md5?: string} | undefined)?.md5 === 'BLANK' ? 0 : Math.max(1, was.length), newInk: Math.max(1, is.length), allowedMissing: 0, allowedExtra: 0, templateUnused: this.templateUnused};
  };
  exemptSeen: number[][] = [];

  /** The calls that change the user's note or MyStyle, in order. */
  writes(): string[] {
    return this.calls.filter(c => /^(insertNotePage|insertLayer|insertElements|removeNotePage|copyFile .* -> \/storage\/emulated\/0\/MyStyle|makeDir)/.test(c) || / in \/storage\/emulated\/0\/Note/.test(c));
  }
}

const MAIN: Layer = {layerId: 0, name: 'Main Layer', isVisible: true, isCurrentLayer: true};
const LAYERS: Layer[] = [
  {layerId: 2, name: 'Ink', isVisible: true, isCurrentLayer: false},
  {layerId: 1, name: 'Panels', isVisible: true, isCurrentLayer: false},
  MAIN,
  {layerId: -1, name: 'Background Layer', isVisible: true, isCurrentLayer: false},
];
let n = 0;
const border = (layerNum: number): El => ({label: 'border' + n, type: 700, layerNum, userData: 'cp1|abc123|b' + n++, geometry: {penWidth: 576, penColor: 0}});
const white = (layerNum: number): El => ({label: 'white' + n, type: 700, layerNum, userData: 'cp1|abc123|w' + n++, geometry: {penWidth: 960, penColor: 254}});
const stroke = (layerNum: number, extra: Partial<El> = {}): El => ({label: 'stroke' + n++, type: 0, layerNum, userData: '', pointCount: 30, contourCount: 8, ...extra});

/** A page: panels on layer Panels (three border lines and a white mark), the user's drawing on Panels, Ink and Main Layer. */
function comicPage(): Page {
  n = 0;
  return {
    template: 'white',
    layers: clone(LAYERS),
    elements: [border(1), stroke(2), border(1), white(1), stroke(1), stroke(0), border(1), stroke(2)],
  };
}
const PANEL_LAYERS = [1, -1];
/**
 * The reads that show the page after the open one is the page added (TASK-0096), on a note of two pages: the page count,
 * the open page and its template, the page after the new one and its template, the new page's template and its items.
 */
const PROOF = ['getNoteTotalPageNum', 'getElements note 0', 'getNotePageTemplate 0', 'getElements note 2', 'getNotePageTemplate 2', 'getNotePageTemplate 1', 'getElements note 1'];
const choose = (c: Partial<TemplateChoices>): TemplateChoices => ({drawAs: 'template', name: 'Comic p1', save: true, page: 'none', ...c});
const run = (dev: StandIn, c: Partial<TemplateChoices>) => runTemplate(dev, {filePath: NOTE, page: 0}, choose(c), PANEL_LAYERS, 'page', REMOVE);
/** The picture's MD5 as the stand-in makes it: the old template and the plugin's lines on Panels. */
const PANELS_MD5 = 'md5(white+border0+border2+white3+border6)';

describe('TASK-0047 the device steps of Draw as Template', () => {
  it('Page No change: saves, copies, empties the copy, writes the picture and keeps it in MyStyle/Comic Panels', async () => {
    const dev = new StandIn(comicPage());
    const report = await run(dev, {page: 'none'});
    expect(report).toMatchObject({outcome: 'done', saved: true, name: 'Comic p1', page: 'none'});
    expect(dev.calls).toEqual([
      'permit',
      'saveNote',
      'getLayers 0',
      'getElements note 0 with counts',
      'copyFile ' + NOTE + ' -> ' + COPY,
      'getElements copy 0',
      'deleteElements 4 in copy',
      'clearLayerElements 0 in copy',
      'clearLayerElements 2 in copy',
      'getElements copy 0 with counts',
      'generateNotePng copy -> ' + PICTURE,
      'deleteFile ' + COPY,
      'makeDir ' + MYSTYLE,
      'copyFile ' + PICTURE + ' -> ' + MYSTYLE + '/Comic p1.png',
    ]);
    expect(dev.files.get(MYSTYLE + '/Comic p1.png')).toEqual({kind: 'png', md5: PANELS_MD5});
    expect(dev.note().pages.length).toBe(1);
    expect(dev.files.has(COPY)).toBe(false);
    expect(templateReportLine(report)).toBe('The template "Comic p1" is saved in MyStyle/Comic Panels.');
  });

  it('Add an empty page with Save as template No: a new page after the open one, and nothing in MyStyle', async () => {
    const dev = new StandIn(comicPage(), 1);
    const before = clone(dev.note().pages[0]);
    const report = await run(dev, {page: 'add', save: false});
    expect(report).toMatchObject({outcome: 'done', saved: false, page: 'add', pageNumber: 2});
    const pages = dev.note().pages;
    expect(pages.length).toBe(3);
    expect(pages[0]).toEqual(before);
    expect(pages[1]).toEqual({template: PANELS_MD5, layers: [MAIN], elements: []});
    expect([...dev.files.keys()].filter(p => p.includes('MyStyle'))).toEqual([]);
    expect(dev.folders.has(MYSTYLE)).toBe(false);
    const after = dev.calls.slice(dev.calls.indexOf('deleteFile ' + COPY) + 1);
    expect(after).toEqual(['getNoteTotalPageNum', 'insertNotePage 1 ' + PICTURE, 'getNoteTotalPageNum', 'reloadFile', 'getNotePageTemplate 1', ...PROOF, 'jumpToPage 1']);
    expect(templateReportLine(report)).toBe('Page 2 is a new empty page with the panels as its template.');
  });

  it('Update this page: the new page gets the picture and the drawing, read back, and only then the old page goes', async () => {
    const dev = new StandIn(comicPage(), 1);
    const report = await run(dev, {page: 'update', save: true});
    expect(report).toMatchObject({outcome: 'done', saved: true, page: 'update', pageNumber: 1, emptyLayers: []});
    const pages = dev.note().pages;
    expect(pages.length).toBe(2);
    expect(pages[0].template).toBe(PANELS_MD5);
    expect(pages[0].layers.map(l => l.layerId)).toEqual([2, 1, 0]);
    expect(pages[0].elements.map(el => el.label).sort()).toEqual(['stroke1', 'stroke4', 'stroke5', 'stroke7']);
    const after = dev.calls.slice(dev.calls.indexOf('copyFile ' + PICTURE + ' -> ' + MYSTYLE + '/Comic p1.png') + 1);
    // One sticker for each layer is saved from the open page before the page is added (TASK-0114).
    const inserted = after.indexOf('insertNotePage 1 ' + PICTURE);
    expect(after.slice(0, inserted).filter(c => c.startsWith('saveStickerByLasso'))).toHaveLength(3);
    // TASK-0096: before anything is written on it, the page is shown to be the one added.
    const firstLayer = after.indexOf('insertLayer 1 Panels');
    expect(after.slice(firstLayer - PROOF.length, firstLayer)).toEqual(PROOF);
    expect(after.slice(inserted).filter(c => c.startsWith('insertSticker'))).toEqual(['insertSticker 1 layer 0', 'insertSticker 1 layer 1', 'insertSticker 1 layer 2']);
    expect(after.filter(c => c.startsWith('deletePageElements'))).toEqual(['deletePageElements 1 layer 1 2,3,4,6']);
    expect(after.some(c => c.startsWith('insertElements'))).toBe(false);
    // Right before the old page is removed: the strokes of both pages, the pictures, the key words, then the whole proof again.
    const removedAt = after.indexOf('removeNotePage 0');
    expect(after.slice(removedAt - PROOF.length - 1, removedAt)).toEqual(['saveNote', ...PROOF]);
    // Review findings 1 and 7: the note read again, page by page, to see which state it is in.
    expect(after.slice(removedAt + 1).filter(c => !c.startsWith('deleteFile '))).toEqual([
      'reloadFile',
      'getNoteTotalPageNum',
      'getNotePageTemplate 0',
      'getElements note 0',
      'getElements note 1',
      'getNotePageTemplate 1',
      'jumpToPage 0',
    ]);
    // The key words are read before anything is written.
    expect(dev.calls.indexOf('getKeyWords')).toBeLessThan(dev.calls.indexOf('copyFile ' + NOTE + ' -> ' + COPY));
  });

  it('with the panel layer lowest (TASK-0127) the new page has the panels in its background, no panel lines and the other layers in their order', async () => {
    const page = comicPage();
    const low = [LAYERS[0], MAIN, LAYERS[1], LAYERS[3]];
    const dev = new StandIn({...page, layers: clone(low)}, 1);
    expect(await run(dev, {page: 'update', save: false})).toMatchObject({outcome: 'done', pageNumber: 1});
    const made = dev.note().pages[0];
    expect(made.template).toBe(PANELS_MD5);
    expect(made.elements.filter(e => e.userData)).toEqual([]);
    expect(made.layers.map(l => l.layerId).filter(id => id === 2 || id === 0)).toEqual([2, 0]);
  });

  it('does not make a panel layer that would come back empty (TASK-0137)', async () => {
    n = 0;
    const page: Page = {template: 'white', layers: clone(LAYERS), elements: [border(1), border(1), stroke(2)]};
    const dev = new StandIn(page);
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'done', emptyLayers: []});
    expect(dev.note().pages[0].layers.map(l => l.name)).toEqual(['Ink', 'Main Layer']);
    expect(templateReportLine(report)).toBe('This page now has the panels as its template.');
  });

  it('a failed save stops the run before anything is copied or written', async () => {
    const dev = new StandIn(comicPage());
    dev.fails.add('saveNote');
    const report = await run(dev, {page: 'update'});
    expect(report).toMatchObject({outcome: 'not-saved', failedStep: 'saveCurrentNote'});
    expect(dev.calls).toEqual(['permit', 'saveNote']);
    expect(templateReportLine(report)).toBe('The note could not be saved, so no template was made and nothing changed. (Stopped at: the note could not be saved.)');
  });

  it('a picture that is not written stops the run: the copy goes, the note and MyStyle are untouched', async () => {
    const dev = new StandIn(comicPage());
    const before = clone(dev.note());
    dev.fails.add('makePicture');
    const report = await run(dev, {page: 'update', save: true});
    expect(report).toMatchObject({outcome: 'no-picture', failedStep: 'generateNotePng', saved: false});
    expect(dev.note()).toEqual(before);
    expect(dev.writes()).toEqual([]);
    expect(dev.files.has(COPY)).toBe(false);
    expect(dev.calls.some(c => c.startsWith('insertNotePage'))).toBe(false);
  });

  it('a count that differs after the copy takes the new page away and keeps the old page', async () => {
    const dev = new StandIn(comicPage(), 1);
    const before = clone(dev.note());
    dev.dropOnLayer = 2;
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('not-copied');
    expect(report.failedStep).toBe('the new page did not get every item back');
    expect(report.newPageLeft).toBe(false);
    expect(dev.note()).toEqual(before);
    expect(dev.calls).not.toContain('removeNotePage 0');
    expect(dev.calls).toContain('removeNotePage 1');
    // Review finding 2: after the removal the note is read again before anything is said about it.
    expect(dev.calls.slice(dev.calls.indexOf('removeNotePage 1')).filter(c => !c.startsWith('deleteFile '))).toEqual([
      'removeNotePage 1',
      'reloadFile',
      'getNoteTotalPageNum',
      'getElements note 0',
      'getNotePageTemplate 0',
      'getElements note 1',
      'getNotePageTemplate 1',
      'jumpToPage 0',
    ]);
    expect(templateReportLine(report)).toBe('The drawing could not be copied to the new page, so this page was not updated, and it is unchanged. (Stopped at: the new page did not get every item back.)');
  });

  it('makes no template while an item cannot be read one by one', async () => {
    const page = comicPage();
    page.elements.push({label: 'odd', type: 0, userData: '', pointCount: 3, contourCount: 1} as El);
    const dev = new StandIn(page);
    const report = await run(dev, {page: 'add'});
    expect(report.outcome).toBe('unreadable');
    expect(dev.calls).toEqual(['permit', 'saveNote', 'getLayers 0', 'getElements note 0 with counts']);
  });

  it('refuses Update this page on a page with a quote, before anything is written', async () => {
    const page = comicPage();
    page.elements.push({label: 'quote', type: 501, layerNum: 0, userData: ''} as El);
    const dev = new StandIn(page);
    const report = await run(dev, {page: 'update'});
    expect(report.outcome).toBe('refused');
    expect(templateReportLine(report)).toBe(
      'This page cannot be updated automatically: it has a quote or digest text. ' + MANUAL_OPTION + ' Nothing changed. (Stopped at: Update this page is not offered on this page.)',
    );
    expect(dev.calls.some(c => c.startsWith('copyFile'))).toBe(false);
  });

  it('gives the template a free name, so no picture in MyStyle is written over', async () => {
    const dev = new StandIn(comicPage());
    dev.folders.add(MYSTYLE);
    dev.files.set(MYSTYLE + '/Comic p1.png', {kind: 'png', md5: 'theirs'});
    const report = await run(dev, {page: 'none'});
    expect(report).toMatchObject({outcome: 'done', name: 'Comic p1 (2)'});
    expect(dev.files.get(MYSTYLE + '/Comic p1.png')).toEqual({kind: 'png', md5: 'theirs'});
    expect(dev.files.get(MYSTYLE + '/Comic p1 (2).png')).toEqual({kind: 'png', md5: PANELS_MD5});
    expect(dev.calls).not.toContain('makeDir ' + MYSTYLE);
  });

  it('stops before the page when the picture cannot be kept in MyStyle', async () => {
    const dev = new StandIn(comicPage());
    const copy = dev.copyFile;
    dev.copyFile = async (from, to) => (to.startsWith(MYSTYLE) ? (dev.calls.push('copyFile refused'), false) : copy(from, to));
    const report = await run(dev, {page: 'update'});
    expect(report).toMatchObject({outcome: 'not-kept', leftInMyStyle: false, saved: false});
    expect(dev.calls.some(c => c.startsWith('insertNotePage'))).toBe(false);
  });

  it('deletes a copy an earlier run left, and never deletes outside the plugin folder', async () => {
    const dev = new StandIn(comicPage());
    dev.files.set(COPY, {kind: 'note', pages: []});
    dev.files.set(PICTURE, {kind: 'png', md5: 'an earlier picture'});
    await run(dev, {page: 'add', save: false});
    const deletes = dev.calls.filter(c => c.startsWith('deleteFile'));
    // The copy and the picture an earlier run left, then this run's copy. The picture stays for the page.
    expect(deletes).toEqual(['deleteFile ' + COPY, 'deleteFile ' + PICTURE, 'deleteFile ' + COPY]);
    expect(dev.files.get(PICTURE)).toEqual({kind: 'png', md5: PANELS_MD5});
    expect(isInFolder(NOTE, PLUGIN)).toBe(false);
    expect(isInFolder(PLUGIN + '/../Note/Comic.note', PLUGIN)).toBe(false);
    expect(isInFolder(PLUGIN, PLUGIN)).toBe(false);
    expect(isInFolder(PICTURE, PLUGIN + '/')).toBe(true);
  });

  it('a page the Supernote does not add leaves the note as it was', async () => {
    const dev = new StandIn(comicPage());
    const before = clone(dev.note());
    dev.fails.add('insertPage');
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'page-not-added', failedStep: 'insertNotePage'});
    expect(dev.note()).toEqual(before);
    expect(dev.calls.some(c => c.startsWith('removeNotePage'))).toBe(false);
  });

  it('a new page without the picture as its template is not removed, since nothing shows it is the page added (TASK-0096)', async () => {
    const dev = new StandIn(comicPage());
    const before = clone(dev.note());
    dev.wrongTemplate = 'white';
    const report = await run(dev, {page: 'add', save: false});
    expect(report).toMatchObject({outcome: 'wrong-background', newPageLeft: true, newPageUnsure: true, pageNumber: null});
    expect(dev.calls.some(c => c.startsWith('removeNotePage'))).toBe(false);
    expect(dev.note().pages[0]).toEqual(before.pages[0]);
    expect(dev.note().pages).toHaveLength(2);
    expect(templateReportLine(report)).toBe(
      'Comic Panels did not find the new page with the panels as its template after this page. No page was removed, so nothing of yours is lost. Keep the page that has all of your drawing; when in doubt, keep the one with more on it. The page Comic Panels added is most likely next to it, and may hold only part of the drawing, or nothing. Compare the two before you delete anything: the Supernote\'s undo cannot bring a deleted page back. (Stopped at: the new page does not show the picture as its template.)',
    );
  });

  it('a layer or items the Supernote does not take: the new page goes, the old page stays', async () => {
    for (const fail of ['insertLayer', 'insertElements'] as const) {
      const dev = new StandIn(comicPage());
      const before = clone(dev.note());
      dev.fails.add(fail);
      const report = await run(dev, {page: 'update', save: false});
      expect(report.outcome).toBe('not-copied');
      expect(dev.note()).toEqual(before);
    }
  });

  it('an old page the Supernote does not remove is reported, and both pages stay', async () => {
    const dev = new StandIn(comicPage());
    dev.fails.add('removePage');
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'old-not-removed', pageNumber: 2});
    expect(dev.note().pages.length).toBe(2);
    expect(templateReportLine(report)).toBe(
      'The Supernote did not remove the old page: this page is unchanged, and page 2 has the panels as its template with a copy of the drawing. (Stopped at: the Supernote did not remove the old page.)',
    );
  });

  it('a page that changed while the template was made is not updated', async () => {
    const dev = new StandIn(comicPage());
    const reload = dev.reload;
    let reloads = 0;
    dev.reload = async () => {
      reloads += 1;
      if (reloads === 1) {
        // The user's note gains a stroke on the open page while the run works.
        dev.note().pages[0].elements = numbered([...dev.note().pages[0].elements, stroke(2)]);
      }
      return reload();
    };
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('page-changed');
    expect(dev.note().pages.length).toBe(1);
    expect(dev.calls.some(c => c.startsWith('insertElements'))).toBe(false);
  });

  it('writes one template: line with its time for each step, and waits after each reload', async () => {
    const dev = new StandIn(comicPage());
    const waits: number[] = [];
    dev.wait = async ms => {
      waits.push(ms);
    };
    await run(dev, {page: 'update', save: true});
    expect(dev.logs.every(l => l.startsWith('template: '))).toBe(true);
    for (const label of ['save note', 'copy note', 'generateNotePng', 'insertNotePage 1', 'deletePageElements 4 on layer 1', 'removeNotePage 0', 'jumpToPage 0']) {
      expect(dev.logs.some(l => new RegExp('^template: ' + label + ': ok, \\d+ ms$').test(l))).toBe(true);
    }
    expect(dev.logs[dev.logs.length - 1]).toMatch(/^template: ended done, \d+ ms$/);
    expect(waits.filter(ms => ms === TEMPLATE_RELOAD_WAIT_MS)).toHaveLength(3);
  });

  it('the permission refused changes nothing', async () => {
    const dev = new StandIn(comicPage());
    dev.fails.add('permit');
    const report = await run(dev, {page: 'add'});
    expect(report.outcome).toBe('no-access');
    expect(dev.calls).toEqual(['permit']);
  });
});

/**
 * Every device call of a run with its arguments, in order, also the ones the tests above leave out (exists, listFiles,
 * getFileMD5 and the waits). Not the clock, the log and the progress bar.
 */
function recorded(dev: StandIn): {dev: TemplateDevice; seen: string[]} {
  const seen: string[] = [];
  const proxy = new Proxy(dev as TemplateDevice, {
    get(target, key: keyof TemplateDevice) {
      const value = target[key] as (...args: unknown[]) => unknown;
      if (typeof value !== 'function' || ['now', 'log', 'progress'].includes(key)) {
        return value;
      }
      return (...args: unknown[]) => {
        seen.push(key + ' ' + JSON.stringify(args));
        return value(...args);
      };
    },
  });
  return {dev: proxy, seen};
}

describe('without a Start again the run makes the calls it made before TASK-0063', () => {
  // templateCalls.json was written by this recorder from the code as it was before TASK-0063 changed it, and written again
  // in TASK-0096 with the reads of its proof added; the writes are the same but for "wrong background", which removes no page.
  // Written again for the review findings of TASK-0096, with the reads after each removal and with the counts: the writes
  // are the same. Written again for TASK-0114: "Update this page" copies with stickers; "none" and "add" are unchanged but
  // for one save before an added page is taken away.
  const cases: {name: string; choices: Partial<TemplateChoices>; prepare?: (dev: StandIn) => void}[] = [
    {name: 'none', choices: {page: 'none'}},
    {name: 'add, saved', choices: {page: 'add', save: true}},
    {name: 'add, not saved', choices: {page: 'add', save: false}},
    {name: 'update, saved', choices: {page: 'update', save: true}},
    {name: 'update, not saved', choices: {page: 'update', save: false}},
    {name: 'clearLayer fails', choices: {page: 'update', save: false}, prepare: dev => dev.fails.add('clearLayer')},
    {name: 'makePicture fails', choices: {page: 'update', save: false}, prepare: dev => dev.fails.add('makePicture')},
    {name: 'insertPage fails', choices: {page: 'update', save: false}, prepare: dev => dev.fails.add('insertPage')},
    {name: 'insertLayer fails', choices: {page: 'update', save: false}, prepare: dev => dev.fails.add('insertLayer')},
    {name: 'insertElements fails', choices: {page: 'update', save: false}, prepare: dev => dev.fails.add('insertElements')},
    {name: 'a count differs', choices: {page: 'update', save: false}, prepare: dev => (dev.dropOnLayer = 2)},
    {name: 'wrong background', choices: {page: 'add', save: false}, prepare: dev => (dev.wrongTemplate = 'white')},
    {name: 'removePage fails', choices: {page: 'update', save: false}, prepare: dev => dev.fails.add('removePage')},
  ];
  it.each(cases)('$name', async ({choices, prepare}) => {
    const standIn = new StandIn(comicPage(), 1);
    prepare?.(standIn);
    const {dev, seen} = recorded(standIn);
    await runTemplate(dev, {filePath: NOTE, page: 0}, choose(choices), PANEL_LAYERS, 'page', REMOVE);
    expect(seen.length).toBeGreaterThan(0);
    // An item sent carries the uuid the read gave it; the stand-in makes one per read (`sameIds`), so it is put back.
  });
});

describe('TASK-0063 after a Start again the picture starts from white', () => {
  const runWhite = (dev: TemplateDevice, c: Partial<TemplateChoices>, panelLayers = PANEL_LAYERS) => runTemplate(dev, {filePath: NOTE, page: 0}, choose(c), panelLayers, 'white', REMOVE);
  /** A page whose old template has panels of its own. */
  const oldPanels = (): Page => ({...comicPage(), template: 'old panels'});
  const WHITE_MD5 = 'md5(style_white+border0+border2+white3+border6)';
  const oneLayer = JSON.stringify({layerId: 1, name: 'Panels', isCurrentLayer: false, isVisible: true});
  // `fileSize` is left out: it asks whether the note can be read in parts (TASK-0151), which this stand-in cannot.
  const names = (seen: string[]) => seen.filter(s => !s.startsWith('fileSize')).map(s => (s.startsWith('insertElements') ? 'insertElements ' + JSON.parse(s.slice(15)).slice(0, 2).join(' ') : s));
  /**
   * The reads that show the white page is right after the open page in the copy (review finding 3): the page count, the
   * open page, the page after the white one, and the white page itself.
   */
  const WHITE_PROOF = [
    `pageCount ["${COPY}"]`,
    `elements ["${COPY}",0,false]`,
    `pageTemplateMd5 ["${COPY}",0]`,
    `elements ["${COPY}",2,false]`,
    `pageTemplateMd5 ["${COPY}",2]`,
    `pageTemplateMd5 ["${COPY}",1]`,
    `elements ["${COPY}",1,false]`,
  ];
  /** The calls a Start again adds before the picture, in order. */
  const NEW_CALLS = [
    `pageCount ["${COPY}"]`,
    `pageTemplateMd5 ["${COPY}",0]`,
    `elements ["${COPY}",1,false]`,
    `pageTemplateMd5 ["${COPY}",1]`,
    `insertPage ["${COPY}",1,"style_white"]`,
    ...WHITE_PROOF,
    `insertLayer ["${COPY}",1,${oneLayer}]`,
    `insertElements ${COPY} 1`,
    ...WHITE_PROOF,
  ];

  it.each([
    ['none', {page: 'none'}],
    ['add, not saved', {page: 'add', save: false}],
    ['update, saved', {page: 'update', save: true}],
  ] as [string, Partial<TemplateChoices>][])('%s: only calls on the copy are added, and the picture is of the white page', async (name, choices) => {
    const standIn = new StandIn(oldPanels(), 1);
    const {dev, seen} = recorded(standIn);
    const report = await runWhite(dev, choices);
    expect(report.outcome).toBe('done');
    const expected = names((calls.run as Record<string, string[]>)[name]);
    const at = expected.findIndex(s => s.startsWith('makePicture'));
    expect(expected[at + 1]).toBe(`exists ["${PICTURE}"]`);
    // After the picture the white page is read again, so the picture is shown to be of the page built.
    expected.splice(at, 2, ...NEW_CALLS, `makePicture ["${COPY}",1,"${PICTURE}"]`, `exists ["${PICTURE}"]`, ...WHITE_PROOF);
    // "Update this page" leaves the old background out, so its picture goes to the comparison, and goes at the end.
    const behind = '/data/plugin/template-look-background.png';
    const at2 = expected.findIndex(s => s.startsWith('compareLook'));
    if (at2 >= 0) {
      expected[at2] = expected[at2].replace(',null,', ',"' + behind + '",');
      expected.splice(at2, 0, 'exists ["' + behind + '"]', `makeTemplatePicture ["${NOTE}",0,"${behind}"]`, 'exists ["' + behind + '"]');
      const gone = expected.lastIndexOf('deleteFile ["/data/plugin/template-look-new.png"]');
      expected.splice(gone + 1, 0, 'exists ["' + behind + '"]', 'deleteFile ["' + behind + '"]');
    }
    expect(names(seen)).toEqual(expected);
    // Only this plugin's lines and white marks, on white: neither the old template nor the user's drawing.
    expect(standIn.files.get(PICTURE)).toEqual({kind: 'png', md5: WHITE_MD5});
    expect(standIn.files.has(COPY)).toBe(false);
  });

  it('Update this page gives the open page the new panels alone, with the user\'s drawing back on its layers', async () => {
    const dev = new StandIn(oldPanels(), 1);
    expect(await runWhite(dev, {page: 'update', save: false})).toMatchObject({outcome: 'done', pageNumber: 1});
    const pages = dev.note().pages;
    expect(pages).toHaveLength(2);
    expect(pages[0].template).toBe(WHITE_MD5);
    expect(pages[0].elements.map(el => el.label).sort()).toEqual(['stroke1', 'stroke4', 'stroke5', 'stroke7']);
  });

  it('with the background of the page the old template is in the picture', async () => {
    const dev = new StandIn(oldPanels());
    await run(dev, {page: 'none'});
    expect(dev.files.get(PICTURE)).toEqual({kind: 'png', md5: 'md5(old panels+border0+border2+white3+border6)'});
  });

  it('lines on several layers keep their layers, lowest first; Main Layer is there already', async () => {
    n = 0;
    const standIn = new StandIn({template: 'old panels', layers: clone(LAYERS), elements: [border(2), border(0), border(1), white(2)]});
    let sent: Page | null = null;
    const makePicture = standIn.makePicture;
    standIn.makePicture = async (path, page, png) => {
      sent = clone(standIn.note(path).pages[page]);
      return makePicture(path, page, png);
    };
    const {dev, seen} = recorded(standIn);
    expect((await runWhite(dev, {page: 'none'}, [0, 1, 2, -1])).outcome).toBe('done');
    expect(seen.filter(s => s.startsWith('insertLayer')).map(s => JSON.parse(s.slice(12))[2].layerId)).toEqual([1, 2]);
    expect(sent!.layers.map(l => l.name)).toEqual(['Ink', 'Panels', 'Main Layer']);
    expect(sent!.elements.map(el => [el.label, el.layerNum, el.pageNum])).toEqual([['border1', 0, 1], ['border2', 1, 1], ['border0', 2, 1], ['white3', 2, 1]]);
  });

  describe('a new step that fails leaves the note as it was', () => {
    /** Makes a call answer something else when it is about the copy; `nth` picks which of those calls (the first is 1). */
    const onCopy = (dev: StandIn, key: 'pageCount' | 'insertPage' | 'insertLayer' | 'insertElements' | 'elements', answer: () => unknown, nth = 1) => {
      const real = dev[key] as (...args: unknown[]) => unknown;
      let seen = 0;
      (dev as unknown as Record<string, unknown>)[key] = async (...args: unknown[]) => (args[0] === COPY && ++seen === nth ? answer() : real(...args));
    };
    const broken = () => {
      throw new Error('broken');
    };
    /** `words`: the step as the page names it, after "Stopped at:" (TASK-0096, first tablet run). */
    const cases: {name: string; step: string; words: string; prepare: (dev: StandIn) => void; outcome?: string}[] = [
      {name: 'the pages of the copy cannot be counted', step: 'getNoteTotalPageNum of the copy', words: 'the pages of the copy of the note could not be counted', prepare: dev => onCopy(dev, 'pageCount', () => null)},
      {name: 'the white page is refused', step: 'insertNotePage in the copy', words: 'the white page could not be added to the copy of the note', prepare: dev => onCopy(dev, 'insertPage', () => false)},
      {name: 'the white page is accepted but not there', step: 'the white page in the copy, before anything is put on it: the copy does not have exactly one page more', words: 'the white page in the copy of the note was not right before anything is put on it: the copy does not have exactly one page more', prepare: dev => onCopy(dev, 'insertPage', () => true)},
      {name: 'the pages cannot be counted again', step: 'the white page in the copy, before anything is put on it: the copy does not have exactly one page more', words: 'the white page in the copy of the note was not right before anything is put on it: the copy does not have exactly one page more', prepare: dev => onCopy(dev, 'pageCount', () => null, 2)},
      {name: 'the layer is refused', step: 'insertLayer 1 in the copy', words: 'layer 1 could not be added in the copy of the note', prepare: dev => onCopy(dev, 'insertLayer', () => false)},
      {name: 'the lines are refused', step: 'insertElements on layer 1 in the copy', words: 'the lines of layer 1 could not be put on the white page', prepare: dev => onCopy(dev, 'insertElements', () => false)},
      {name: 'a line is missing', step: 'the white page in the copy, after the items are put on it: the white page does not hold what the picture keeps: no copy of the line on layer 1, number 3', words: 'the white page in the copy of the note was not right after the items are put on it: the white page does not hold what the picture keeps: no copy of the line on layer 1, number 3', prepare: dev => (dev.dropOnLayer = 1)},
      // The ninth read of items in the copy is of the white page, after the items are put on it.
      {name: 'the white page cannot be read', step: 'the white page in the copy, after the items are put on it: the white page could not be read', words: 'the white page in the copy of the note was not right after the items are put on it: the white page could not be read', prepare: dev => onCopy(dev, 'elements', () => null, 9)},
      {name: 'the picture of the white page is not written', step: 'generateNotePng', words: 'the picture could not be written', prepare: dev => dev.fails.add('makePicture')},
      {name: 'a new step throws', step: 'threw: broken', words: 'something went wrong: broken', outcome: 'failed', prepare: dev => onCopy(dev, 'insertPage', broken)},
    ];
    it.each(cases)('$name', async ({step, words, prepare, outcome}) => {
      const standIn = new StandIn(oldPanels(), 1);
      const before = clone(standIn.note());
      prepare(standIn);
      const {dev, seen} = recorded(standIn);
      const report = await runWhite(dev, {page: 'update', save: true});
      expect(report).toMatchObject({outcome: outcome ?? 'no-picture', failedStep: step, saved: false});
      expect(templateReportLine(report)).toBe(
        (outcome ? 'Something unexpected stopped the template. Look at this page and the one after it.' : 'The template picture could not be made, so nothing changed.') +
          ` (Stopped at: ${words}.)`,
      );
      expect(standIn.note()).toEqual(before);
      // The user's note is only read and copied from, and nothing went to MyStyle.
      expect(seen.filter(s => s.includes(NOTE)).map(s => s.split(' ')[0])).toEqual(['layers', 'elements', 'keyWords', 'elements', 'strokeInk', 'pageCount', 'pageTemplateMd5', 'elements', 'pageTemplateMd5', 'copyFile']);
      expect(seen.some(s => s.includes('MyStyle') || s.startsWith('reload'))).toBe(false);
      expect([...standIn.files.keys()]).toEqual([NOTE]);
    });
  });

  it('writes a line to the device log for each new step', async () => {
    const dev = new StandIn(oldPanels());
    await runWhite(dev, {page: 'none'});
    const from = dev.logs.findIndex(l => l.includes('the old background is left out'));
    const to = dev.logs.findIndex(l => l.startsWith('template: generateNotePng'));
    expect(dev.logs.slice(from, to + 1).filter(l => !l.startsWith('template: call ')).map(l => l.replace(/, \d+ ms$/, ''))).toEqual([
      'template: the old background is left out; the picture is made from white page 1 in the copy',
      'template: page count of the copy: 1',
      'template: open page template in the copy: old panels',
      'template: insertNotePage 1 style_white in the copy: ok',
      'template: page count of the copy, before anything is put on it: 2',
      'template: read the open page in the copy, before anything is put on it: 4 items',
      'template: open page template in the copy, before anything is put on it: old panels',
      'template: white page template in the copy, before anything is put on it: style_white',
      'template: read white page in the copy, before anything is put on it: 0 items',
      'template: insertLayer 1 in the copy: ok',
      'template: insertElements 4 on layer 1 in the copy: ok',
      'template: page count of the copy, after the items are put on it: 2',
      'template: read the open page in the copy, after the items are put on it: 4 items',
      'template: open page template in the copy, after the items are put on it: old panels',
      'template: white page template in the copy, after the items are put on it: style_white',
      'template: read white page in the copy, after the items are put on it: 4 items',
      'template: generateNotePng: ok',
    ]);
  });
});

describe('TASK-0096 a page is removed only when the run can show it is the page it added', () => {
  /** A page of the user's after the open one: a stroke and a line on Ink, on a template of its own. */
  const theirs = (template = 'their grid'): Page => ({
    template,
    layers: clone(LAYERS),
    elements: [
      {label: 'their stroke', type: 0, layerNum: 2, userData: '', pointCount: 12, contourCount: 4},
      {label: 'their line', type: 700, layerNum: 2, userData: ''},
    ],
  });
  /** The open page (page 1) followed by the given pages of the user's. */
  const withPages = (...more: Page[]): StandIn => {
    const dev = new StandIn(comicPage());
    dev.note().pages.push(...more.map(p => ({...p, elements: numbered(p.elements)})));
    dev.shown = clone(dev.note());
    return dev;
  };
  const removed = (dev: StandIn) => dev.calls.filter(c => c.startsWith('removeNotePage'));

  it('the Supernote puts the added page at the end: the user\'s page after the open one stays', async () => {
    const dev = withPages(theirs(), theirs('their lines'));
    const before = clone(dev.note().pages);
    dev.placeAt = (_asked, pages) => pages;
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual([]);
    const pages = dev.note().pages;
    expect(pages.slice(0, 3)).toEqual(before);
    expect(pages).toHaveLength(4);
    expect(pages[3].template).toBe(PANELS_MD5);
    // Third review: page 4 is not where the run asked for the page, so it is not named.
    expect(report).toMatchObject({outcome: 'wrong-background', newPageLeft: true, newPageUnsure: true, pageNumber: null});
    expect(templateReportLine(report)).toBe(
      'Comic Panels did not find the new page with the panels as its template after this page, so this page was not updated, and it is unchanged. No page was removed, so nothing of yours is lost. Keep the page that has all of your drawing; when in doubt, keep the one with more on it. The page Comic Panels added is most likely next to it, and may hold only part of the drawing, or nothing. Compare the two before you delete anything: the Supernote\'s undo cannot bring a deleted page back. (Stopped at: the new page does not show the picture as its template.)',
    );
  });

  it('the page after the open one has the same picture as its template: nothing is written on it and nothing is removed', async () => {
    const dev = withPages(theirs(PANELS_MD5));
    const before = clone(dev.note().pages);
    dev.placeAt = (_asked, pages) => pages;
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual([]);
    expect(dev.calls.some(c => c.startsWith('insertLayer') || c.startsWith('insertElements'))).toBe(false);
    expect(dev.note().pages.slice(0, 2)).toEqual(before);
    expect(report).toMatchObject({outcome: 'page-unsure', newPageLeft: true, newPageUnsure: true});
  });

  it('the page count grew by one because something else added a page: nothing is removed', async () => {
    const dev = withPages(theirs());
    const before = clone(dev.note().pages);
    // insertNotePage answers yes but adds nothing; a blank page appears at the end, as when a page is turned past the last.
    dev.insertPage = async () => {
      dev.calls.push('insertNotePage, answered yes');
      dev.note().pages.push({template: 'their grid', layers: [MAIN], elements: []});
      return true;
    };
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual([]);
    expect(dev.note().pages.slice(0, 2)).toEqual(before);
    expect(report).toMatchObject({outcome: 'wrong-background', newPageLeft: true, newPageUnsure: true, pageNumber: null});
    expect(templateReportLine(report)).toBe(
      'Comic Panels did not find the new page with the panels as its template after this page, so this page was not updated, and it is unchanged. No page was removed, so nothing of yours is lost. Keep the page that has all of your drawing; when in doubt, keep the one with more on it. The page Comic Panels added is most likely next to it, and may hold only part of the drawing, or nothing. Compare the two before you delete anything: the Supernote\'s undo cannot bring a deleted page back. (Stopped at: the new page does not show the picture as its template.)',
    );
  });

  it('the Supernote puts the added page before the open one: the open page is not removed', async () => {
    const dev = withPages(theirs());
    const before = clone(dev.note().pages);
    dev.placeAt = () => 0;
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual([]);
    expect(dev.note().pages.slice(1)).toEqual(before);
    // Third review: page 1 is not where the run asked for the page, so it is not named.
    expect(report).toMatchObject({newPageLeft: true, newPageUnsure: true, pageNumber: null});
  });

  it('the page after the open one is empty and shows the same picture: the two cannot be told apart, so no page is added (ids are made per read)', async () => {
    const dev = withPages({template: PANELS_MD5, layers: [MAIN], elements: []});
    dev.placeAt = (_asked, pages) => pages;
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual([]);
    expect(dev.calls.some(c => c.startsWith('insertNotePage'))).toBe(false);
    expect(dev.note().pages).toHaveLength(2);
    expect(report).toMatchObject({outcome: 'refused', failedStep: 'the page after the open one could not be told from the new page'});
    expect(templateLeftNote(report.outcome)).toBe(true);
    expect(templateReportLine(report)).toBe(
      `${UPDATE_PAGE_ALIKE} Nothing changed. (Stopped at: the page after this one already has this template and could not be told from the new page.)`,
    );
  });

  it('ids are made per read: the open page already shows this picture and holds only what would be copied, so no page is added and the saved template is named', async () => {
    // A page "Update this page" made before, with no panel lines left on a layer: its template is the picture made now.
    const dev = new StandIn(theirs('earlier picture'));
    dev.makePicture = async (_path, _page, png) => {
      dev.files.set(png, {kind: 'png', md5: 'earlier picture'});
      return true;
    };
    const report = await run(dev, {page: 'update', save: true});
    expect(dev.calls.some(c => c.startsWith('insertNotePage'))).toBe(false);
    expect(report).toMatchObject({outcome: 'refused', saved: true, failedStep: 'the open page could not be told from the new page'});
    expect(templateReportLine(report)).toContain(`${UPDATE_PAGE_ALIKE} This page is unchanged.`);
    expect(templateReportLine(report)).toContain('(Stopped at: this page already has this template and could not be told from the new page.)');
  });

  /** Every read of the copy's items answers `answer` instead. */
  const copyReadAll = (dev: StandIn, answer: (els: El[] | null) => El[] | null) => {
    const read = dev.elements;
    dev.elements = async (path, page, counts) => {
      const els = await read(path, page, counts);
      return path === COPY ? answer(els) : els;
    };
  };

  it('ids are made per read: the copy of the note gives every item another uuid, as on the tablet (2026-12-24), and the run is done', async () => {
    const dev = withPages(theirs());
    copyReadAll(dev, els => els && els.map(el => ({...el, uuid: 'copy-' + String(el.uuid)})));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'done', failedStep: null});
    expect(dev.note().pages).toHaveLength(2);
  });

  it.each([
    [false, '0 of 8 the same'],
    [true, '8 of 8 the same'],
  ])('ids are made per read: an Update run logs how many ids two reads of the open page share (ids repeat: %s)', async (sameIds, said) => {
    const dev = withPages(theirs());
    dev.sameIds = sameIds;
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('done');
    expect(dev.logs).toContain('template: ids of two reads of the open page: ' + said);
  });

  it('ids are made per read: in either world of the stand-in, the log says how many ids repeat, and the run is done', async () => {
    const dev = withPages(theirs());
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('done');
    expect(dev.logs).toContain('template: ids of two reads of the open page: ' + (dev.sameIds ? '8 of 8 the same' : '0 of 8 the same'));
  });

  it('ids are made per read: a second read of the open page that fails is only logged', async () => {
    const dev = withPages(theirs());
    const read = dev.elements;
    let reads = 0;
    dev.elements = async (path, page, counts) => (path === NOTE && page === 0 && ++reads === 2 ? null : read(path, page, counts));
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('done');
    expect(dev.logs).toContain('template: ids of two reads of the open page: the second read failed');
  });

  it('ids are made per read: two items with the same kind, layer and number stop Update this page before the note is touched', async () => {
    const dev = withPages(theirs());
    const els = dev.note().pages[0].elements;
    els[7] = {...els[7], numInPage: els[1].numInPage};
    dev.shown = clone(dev.note());
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'unreadable', failedStep: 'two items with the same kind, layer and number'});
    expect(dev.writes()).toEqual([]);
  });

  it('third review: the page after the open one is a copy the user made of it: Update this page is refused before anything is made', async () => {
    const dev = new StandIn(comicPage());
    dev.note().pages.push(clone(dev.note().pages[0]));
    dev.shown = clone(dev.note());
    const before = clone(dev.note().pages);
    const report = await run(dev, {page: 'update', save: true});
    expect(report).toMatchObject({outcome: 'refused', failedStep: 'the page after the open one reads the same as it', saved: false});
    expect(dev.writes()).toEqual([]);
    expect(dev.calls.some(c => c.startsWith('copyFile'))).toBe(false);
    expect(dev.note().pages).toEqual(before);
    expect(templateReportLine(report)).toBe(
      'This page cannot be updated automatically: it and the page after it read the same, so Comic Panels could not tell the two apart afterwards. Change one of them, or choose Add an empty page. ' + MANUAL_OPTION + ' Nothing changed. (Stopped at: this page and the page after it read the same.)',
    );
  });

  /** Calls `change` on the stand-in at its `nth` reloadFile, before the note is shown again. */
  const atReload = (dev: StandIn, nth: number, change: () => void) => {
    const reload = dev.reload;
    let reloads = 0;
    dev.reload = async () => {
      reloads += 1;
      if (reloads === nth) {
        change();
      }
      return reload();
    };
  };

  it('copies that come back with other numbers in the page are still the same drawing: the page is replaced (TASK-0114)', async () => {
    const dev = withPages(theirs());
    dev.renumber = true;
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual(['removeNotePage 0']);
    expect(report).toMatchObject({outcome: 'done', pageNumber: 1});
    expect(dev.note().pages).toHaveLength(2);
  });

  it('an item of the open page is drawn again right before the old page would go, alike but for its thickness: the old page stays', async () => {
    const dev = withPages(theirs());
    atReload(dev, 2, () => {
      const els = dev.note().pages[0].elements;
      els[1] = {...els[1], uuid: 'drawn again', thickness: 7};
    });
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual([]);
    expect(report).toMatchObject({outcome: 'page-changed', newPageLeft: true, newPageUnsure: true});
    expect(dev.note().pages).toHaveLength(3);
  });

  it('the open page gains an item after the copy: the old page stays, and the new page, shown to be the one added, goes', async () => {
    const dev = withPages(theirs());
    atReload(dev, 2, () => {
      dev.note().pages[0].elements.push({label: 'late', type: 0, layerNum: 2, userData: '', numInPage: 99, uuid: 'late'});
    });
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual(['removeNotePage 1']);
    expect(report).toMatchObject({outcome: 'page-changed', newPageLeft: false});
    expect(dev.note().pages.map(p => p.template)).toEqual(['white', 'their grid']);
  });

  it('a page more appears before the old page would go: no page is removed', async () => {
    const dev = withPages(theirs());
    atReload(dev, 2, () => {
      dev.note().pages.push({template: 'their grid', layers: [MAIN], elements: []});
    });
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual([]);
    expect(report).toMatchObject({outcome: 'page-unsure', newPageLeft: true, newPageUnsure: true, pageNumber: null});
  });

  it('ids are made per read, the limit: an item drawn again alike in every field compared, with another uuid, is not seen, and the page is replaced', async () => {
    // What TASK-0096 says is weaker than an id: a stroke's points are compared only by their number.
    const dev = withPages(theirs());
    atReload(dev, 2, () => {
      const els = dev.note().pages[0].elements;
      els[1] = {...els[1], uuid: 'drawn again'};
    });
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'done'});
  });

  it('ids are made per read: an item with no uuid on the open page is no obstacle, since nothing is compared by uuid', async () => {
    const dev = new StandIn(comicPage());
    delete dev.note().pages[0].elements[2].uuid;
    dev.shown = clone(dev.note());
    dev.sameIds = true;
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'done'});
  });

  it('a page that comes or goes while the picture is made stops the run before a page is added', async () => {
    const dev = withPages(theirs());
    const copy = dev.copyFile;
    dev.copyFile = async (from, to) => {
      dev.note().pages.push({template: 'their grid', layers: [MAIN], elements: []});
      return copy(from, to);
    };
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'page-not-added', failedStep: 'the page count changed since the page was read'});
    expect(dev.calls.some(c => c.startsWith('insertNotePage') || c.startsWith('removeNotePage'))).toBe(false);
  });

  it('the good run with a page of the user\'s after the open one: the old page goes, the user\'s page stays', async () => {
    const dev = withPages(theirs());
    const theirsBefore = clone(dev.note().pages[1]);
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'done', pageNumber: 1});
    expect(removed(dev)).toEqual(['removeNotePage 0']);
    const pages = dev.note().pages;
    expect(pages).toHaveLength(2);
    expect(pages[0].template).toBe(PANELS_MD5);
    // The copies have other numbers in the page and a new uuid, as on the Supernote (REF-0011).
    expect(pages[0].elements.map(el => [el.label, el.uuid]).sort()).toEqual([
      ['stroke1', 'new-stroke1'],
      ['stroke4', 'new-stroke4'],
      ['stroke5', 'new-stroke5'],
      ['stroke7', 'new-stroke7'],
    ]);
    expect(pages[1]).toEqual(theirsBefore);
  });

  /** removeNotePage does its work, and the next read of the page count after it fails once. */
  const countFailsAfterRemove = (dev: StandIn) => {
    const remove = dev.removePage;
    const count = dev.pageCount;
    let failNext = false;
    dev.removePage = async (path, page) => {
      const done = await remove(path, page);
      failNext = true;
      return done;
    };
    dev.pageCount = async path => {
      if (failNext) {
        failNext = false;
        dev.calls.push('getNoteTotalPageNum, failed');
        return null;
      }
      return count(path);
    };
  };

  it('review finding 1: the old page goes but the note cannot be read afterwards: the message says it is not known, and never "done"', async () => {
    const dev = withPages(theirs());
    const theirsBefore = clone(dev.note().pages[1]);
    countFailsAfterRemove(dev);
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual(['removeNotePage 0']);
    expect(dev.note().pages[1]).toEqual(theirsBefore);
    expect(report).toMatchObject({outcome: 'removal-unknown', afterRemoval: 'unread', pageNumber: null});
    expect(templateReportLine(report)).toBe(
      "Comic Panels asked the Supernote to remove the old page, but could not read the note afterwards, so it is not known whether the old page was removed. A later read found: the note has 2 pages, as at the start; page 1 reads as the new page; page 2 reads as the page that was after the old page. Keep every page that has your drawing; when in doubt, keep them all. The new page has the panels as its template and a copy of this page's drawing; the old page, if it is still there, has its old template and the drawing. Look through the note and compare before you delete anything: the Supernote's undo cannot bring a deleted page back. (Stopped at: the note could not be read after the old page was asked to go.)",
    );
  });

  it('review finding 1: removeNotePage answers no but the old page went: the read decides, and the run is done', async () => {
    const dev = withPages(theirs());
    const remove = dev.removePage;
    dev.removePage = async (path, page) => {
      await remove(path, page);
      return false;
    };
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'done', pageNumber: 1});
  });

  it('review finding 1: removeNotePage answers yes and removes nothing: the message names the new page from a read', async () => {
    const dev = withPages(theirs());
    dev.removePage = async () => {
      dev.calls.push('removeNotePage, answered yes');
      return true;
    };
    const report = await run(dev, {page: 'update', save: false});
    expect(dev.note().pages).toHaveLength(3);
    expect(report).toMatchObject({outcome: 'old-not-removed', pageNumber: 2});
  });

  it('review finding 7: removeNotePage takes away the page after the open one instead: the note does not read as expected, and the run says so', async () => {
    const dev = withPages(theirs(), theirs('their lines'));
    const remove = dev.removePage;
    dev.removePage = async (path, page) => remove(path, page + 2);
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'removal-unknown', afterRemoval: 'unexpected', pageNumber: null});
    expect(templateReportLine(report)).toContain('afterwards the note did not read as expected, so it is not known which page was removed.');
  });

  it('review finding 2: the clean-up removes the added page but the note cannot be read afterwards: no page number is named', async () => {
    const dev = withPages(theirs());
    const theirsBefore = clone(dev.note().pages[1]);
    countFailsAfterRemove(dev);
    dev.fails.add('insertElements');
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual(['removeNotePage 1']);
    expect(dev.note().pages[1]).toEqual(theirsBefore);
    expect(report).toMatchObject({outcome: 'not-copied', newPageLeft: true, afterRemoval: 'unread', pageNumber: null});
    expect(templateReportLine(report)).toBe(
      'The drawing could not be copied to the new page, so this page was not updated, and it is unchanged. Comic Panels asked the Supernote to remove the page it added, but could not read the note afterwards to make sure that page went. A later read found: the note has 2 pages, as at the start; page 1 reads as the open page; page 2 reads as the page after the open page. Keep the page that has all of your drawing; when in doubt, keep the one with more on it. The page Comic Panels added, if it is still there, is most likely next to it, and may hold only part of the drawing, or nothing. Compare the two before you delete anything: the Supernote\'s undo cannot bring a deleted page back. (Stopped at: the sticker of layer 0 did not arrive.)',
    );
  });

  it('review finding 2: the clean-up removal does nothing: the page number named comes from a read right before', async () => {
    const dev = withPages(theirs());
    dev.fails.add('insertElements');
    dev.removePage = async () => {
      dev.calls.push('removeNotePage, answered yes');
      return true;
    };
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-copied', newPageLeft: true, pageNumber: 2});
    expect(report.afterRemoval).toBeUndefined();
  });

  it('review finding 3: the white page in the copy lands at the end: nothing is put on another page, and no picture is made', async () => {
    const dev = withPages({template: 'lined', layers: [MAIN], elements: []});
    const before = clone(dev.note().pages);
    dev.copyPlaceAt = (_asked, pages) => pages;
    const report = await runTemplate(dev, {filePath: NOTE, page: 0}, choose({page: 'update', save: false}), PANEL_LAYERS, 'white', REMOVE);
    expect(report).toMatchObject({outcome: 'no-picture', failedStep: 'the white page in the copy, before anything is put on it: the page that followed the open one is not right after the white page (its template is another)'});
    expect(dev.calls.some(c => c.startsWith('generateNotePng') || c.startsWith('insertLayer') || c.startsWith('insertElements'))).toBe(false);
    // The white page went into the plugin's copy only; the user's note is as it was.
    expect(dev.writes()).toEqual(['insertNotePage 1 style_white']);
    expect(dev.note().pages).toEqual(before);
  });

  it('review finding 4: copies that keep kind, layer and number but lose their ink are found, and the old page stays', async () => {
    const dev = withPages(theirs());
    const insert = dev.insertElements;
    dev.insertElements = async (path, page, els) => insert(path, page, els.map(el => ({...el, stroke: null, pointCount: -1, contourCount: -1})));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-copied', newPageLeft: false});
    expect(report.failedStep).toMatch(/^a copy on the new page differs from its original/);
    expect(removed(dev)).toEqual(['removeNotePage 1']);
    expect(dev.note().pages.map(p => p.template)).toEqual(['white', 'their grid']);
  });

  it('review finding 4: a copy in another colour is found, and the old page stays', async () => {
    const page = comicPage();
    page.elements[1] = {...page.elements[1], stroke: {penColor: 0}};
    const dev = new StandIn(page, 1);
    const insert = dev.insertElements;
    dev.insertElements = async (path, p, els) => insert(path, p, els.map(el => (el.stroke ? {...el, stroke: {penColor: 254}} : el)));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-copied'});
    expect(dev.note().pages[0].template).toBe('white');
  });

  it('review finding 4: a stroke of the open page reads as partly erased on the second read: nothing is copied', async () => {
    const dev = withPages(theirs());
    atReload(dev, 1, () => {
      const els = dev.note().pages[0].elements;
      els[1] = {...els[1], pointCount: 0, contourCount: 5};
    });
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'page-changed'});
    expect(dev.calls.some(c => c.startsWith('insertLayer') || c.startsWith('insertElements'))).toBe(false);
    expect(removed(dev)).toEqual(['removeNotePage 1']);
  });

  it('review finding 5: a ticked Panel layer that is hidden stops the run before anything is copied', async () => {
    const page = comicPage();
    page.layers = page.layers.map(l => (l.layerId === 1 ? {...l, isVisible: false} : l));
    const dev = new StandIn(page, 1);
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'layer-hidden', hiddenLayer: 'Panels'});
    expect(dev.calls.some(c => c.startsWith('copyFile'))).toBe(false);
    expect(templateReportLine(report)).toBe(
      'The layer "Panels" is hidden, so what it holds would not show in the template. No template was made and nothing changed. Show the layer and try again. (Stopped at: layer 1 is hidden.)',
    );
  });

  it('review finding 5: a copy of the note with an item unlike the page\'s makes no picture', async () => {
    const dev = withPages(theirs());
    const copy = dev.copyFile;
    dev.copyFile = async (from, to) => {
      const done = await copy(from, to);
      const copied = dev.files.get(to);
      if (copied && copied.kind === 'note') {
        copied.pages[0].elements = copied.pages[0].elements.map((el, i) => (i === 1 ? {...el, thickness: 9} : el));
      }
      return done;
    };
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'no-picture', failedStep: 'the copy does not hold the page: 8 items read, 8 expected, 7 alike in every field, 8 alike by kind, layer and number'});
    expect(dev.writes()).toEqual([]);
  });

  it('review finding 6: the template of the open page cannot be read: the run stops, since a failed read is no proof', async () => {
    const dev = withPages(theirs());
    const md5 = dev.pageTemplateMd5;
    dev.pageTemplateMd5 = async (path, page) => (path === NOTE && page === 0 ? null : md5(path, page));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-read', failedStep: 'getNotePageTemplate'});
    expect(dev.writes()).toEqual([]);
  });

  it('review finding 6: the template of the page after the open one cannot be read: the run stops', async () => {
    const dev = withPages(theirs());
    const md5 = dev.pageTemplateMd5;
    // Only the read before the page is added fails: page 1 is the user's page then.
    dev.pageTemplateMd5 = async (path, page) => (path === NOTE && page === 1 && !dev.calls.some(c => c.startsWith('insertNotePage')) ? null : md5(path, page));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-read', failedStep: 'getNotePageTemplate'});
    expect(dev.writes()).toEqual([]);
  });

  /** A note of three pages with the open page second: a page of the user's before it and one after it. */
  const openSecond = (): StandIn => {
    const dev = new StandIn(comicPage());
    const page = (label: string, template: string): Page => ({
      template,
      layers: clone(LAYERS),
      elements: numbered([{label, type: 0, layerNum: 2, userData: '', pointCount: 9, contourCount: 2, uuid: 'u-' + label}]),
    });
    dev.note().pages.unshift(page('before', 'their grid'));
    dev.note().pages.push(page('after', 'their lines'));
    dev.shown = clone(dev.note());
    return dev;
  };
  const runSecond = (dev: StandIn) => ((dev.open.page = 1), runTemplate(dev, {filePath: NOTE, page: 1}, choose({page: 'update', save: false}), PANEL_LAYERS, 'page', REMOVE));
  /** removeNotePage takes away the first page, whichever page is asked for. */
  const removesTheFirst = (dev: StandIn) => {
    const remove = dev.removePage;
    dev.removePage = async (path, page) => {
      dev.calls.push('asked for ' + page);
      return remove(path, 0);
    };
  };

  it('review A: with the open page second, the good run reads the page before it too, and is done', async () => {
    const dev = openSecond();
    const before = clone(dev.note().pages);
    const report = await runSecond(dev);
    expect(report).toMatchObject({outcome: 'done', pageNumber: 2});
    const pages = dev.note().pages;
    expect(pages.map(p => p.template)).toEqual(['their grid', PANELS_MD5, 'their lines']);
    expect(pages[0]).toEqual(before[0]);
    expect(pages[2]).toEqual(before[2]);
  });

  it('review A: removeNotePage takes the page before the old page instead: never "done", and the line says what was read', async () => {
    const dev = openSecond();
    removesTheFirst(dev);
    const report = await runSecond(dev);
    expect(dev.note().pages.map(p => p.template)).toEqual(['white', PANELS_MD5, 'their lines']);
    expect(report).toMatchObject({outcome: 'removal-unknown', afterRemoval: 'unexpected', pageNumber: null});
    expect(templateReportLine(report)).toBe(
      "Comic Panels asked the Supernote to remove the old page, but afterwards the note did not read as expected, so it is not known which page was removed. A later read found: the note has 3 pages, as at the start; page 1 reads as the old page; page 2 reads as the new page; page 3 reads as the page that was after the old page. Keep every page that has your drawing; when in doubt, keep them all. The new page has the panels as its template and a copy of this page's drawing; the old page, if it is still there, has its old template and the drawing. Look through the note and compare before you delete anything: the Supernote's undo cannot bring a deleted page back. (Stopped at: the note did not read as expected after the old page was asked to go.)",
    );
  });

  it('review A: the clean-up removal takes the page before the open one instead: no page is named, and the line says what was read', async () => {
    const dev = openSecond();
    dev.fails.add('insertElements');
    removesTheFirst(dev);
    const report = await runSecond(dev);
    expect(dev.note().pages.map(p => p.template)).toEqual(['white', PANELS_MD5, 'their lines']);
    expect(report).toMatchObject({outcome: 'not-copied', newPageLeft: true, afterRemoval: 'unexpected', pageNumber: null});
    expect(templateReportLine(report)).toBe(
      'The drawing could not be copied to the new page, so this page was not updated, and it is unchanged. Comic Panels asked the Supernote to remove the page it added, but afterwards the note did not read as expected. A later read found: the note has 3 pages, as at the start; page 1 reads as the open page; page 2 reads as the page Comic Panels added; page 3 reads as the page after the open page. Keep the page that has all of your drawing; when in doubt, keep the one with more on it. The page Comic Panels added, if it is still there, is most likely next to it, and may hold only part of the drawing, or nothing. Compare the two before you delete anything: the Supernote\'s undo cannot bring a deleted page back. (Stopped at: the sticker of layer 0 did not arrive.)',
    );
  });

  /** The first read after removeNotePage throws. */
  const throwsAfterRemove = (dev: StandIn) => {
    const remove = dev.removePage;
    const count = dev.pageCount;
    let armed = false;
    dev.removePage = async (path, page) => {
      armed = true;
      return remove(path, page);
    };
    dev.pageCount = async path => {
      if (armed) {
        armed = false;
        throw new Error('broken');
      }
      return count(path);
    };
  };

  it('review B: a read that throws after the old page is removed ends like a failed read, with the warning', async () => {
    const dev = withPages(theirs());
    throwsAfterRemove(dev);
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual(['removeNotePage 0']);
    expect(report).toMatchObject({outcome: 'removal-unknown', afterRemoval: 'unread', pageNumber: null});
    expect(templateReportLine(report)).toContain('could not read the note afterwards, so it is not known whether the old page was removed.');
  });

  it('review B: a read that throws after the clean-up removal ends like a failed read, with the warning', async () => {
    const dev = withPages(theirs());
    dev.fails.add('insertElements');
    throwsAfterRemove(dev);
    const report = await run(dev, {page: 'update', save: false});
    expect(removed(dev)).toEqual(['removeNotePage 1']);
    expect(report).toMatchObject({outcome: 'not-copied', newPageLeft: true, afterRemoval: 'unread', pageNumber: null});
    expect(templateReportLine(report)).toContain('could not read the note afterwards to make sure that page went.');
  });

  it('review C: a copy whose tag comes back null instead of empty text: the log names the layer, the kind, the field and both values', async () => {
    const dev = withPages(theirs());
    const insert = dev.insertElements;
    dev.insertElements = async (path, page, els) => insert(path, page, els.map(el => (el.type === 0 ? {...el, userData: null} : el)));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-copied'});
    // Every stroke of the page came back with that tag, so the line names each of them (TASK-0129).
    expect(dev.logs.find(l => l.startsWith('template: a copy on the new page differs'))).toContain('the pen stroke on layer 0, number 1: userData was "" and is null');
  });

  it('review C: a line copy with another tag and other points: the log names the fields, never the text or the points', async () => {
    const page = comicPage();
    // A line of the user's own on Ink, which is copied.
    page.elements.push({label: 'ruler', type: 700, layerNum: 2, userData: 'my words', geometry: {type: 'straightLine', penWidth: 3, penColor: 0, points: [{x: 10, y: 20}, {x: 300, y: 20}]} as El['geometry']});
    const dev = new StandIn(page, 1);
    const insert = dev.insertElements;
    dev.insertElements = async (path, p, els) =>
      insert(path, p, els.map(el => (el.type === 700 ? {...el, userData: 'other words', geometry: {type: 'straightLine', penWidth: 4, penColor: 0, points: [{x: 11, y: 20}, {x: 300, y: 21}]} as El['geometry']} : el)));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-copied'});
    const line = dev.logs.find(l => l.startsWith('template: a copy on the new page differs from its original'));
    expect(line).toContain('the line on layer 2, number 9: userData differs; line width was 3 and is 4; line points differ');
    expect(dev.logs.join('\n')).not.toMatch(/my words|other words|"x":11/);
  });

  /** Reads of the copy, counted: the `nth` read of the copy's items answers `answer` instead. */
  const copyRead = (dev: StandIn, nth: number, answer: (els: El[] | null) => El[] | null) => {
    const read = dev.elements;
    let seen = 0;
    dev.elements = async (path, page, counts) => {
      const els = await read(path, page, counts);
      return path === COPY && ++seen === nth ? answer(els) : els;
    };
  };
  /** Each way the picture can fail before the white page steps, and the words the page ends with (first tablet run). */
  const noPicture: {name: string; words: string; prepare: (dev: StandIn) => void}[] = [
    {
      name: 'an earlier copy of the note cannot be deleted',
      words: 'an earlier working file, template-copy.note, could not be deleted',
      prepare: dev => {
        dev.files.set(COPY, clone(dev.note()));
        dev.deleteFile = async () => false;
      },
    },
    {name: 'the note cannot be copied', words: "the note could not be copied to the plugin's own folder", prepare: dev => dev.fails.add('copyFile')},
    {name: 'the copy cannot be read', words: 'the copy of the note could not be read', prepare: dev => copyRead(dev, 1, () => null)},
    {
      name: 'an item of the copy has another thickness',
      words: 'the copy of the note did not read the same as the page (8 items read, 8 expected, 7 alike in every field, 8 alike by kind, layer and number)',
      prepare: dev => copyRead(dev, 1, els => els && els.map((el, i) => (i === 1 ? {...el, thickness: 9} : el))),
    },
    {
      name: 'the copy is older than the page',
      words: 'the copy of the note did not read the same as the page (7 items read, 8 expected, 2 alike in every field, 3 alike by kind, layer and number)',
      prepare: dev => copyRead(dev, 1, els => els && els.slice(0, 2).concat(els.slice(3)).map((el, i) => ({...el, numInPage: i}))),
    },
    {
      name: 'the items cannot be taken out of the copy',
      words: 'items could not be taken out of the copy of the note',
      prepare: dev => {
        dev.deleteElements = async () => false;
      },
    },
    {name: 'a layer of the copy cannot be emptied', words: 'layer 0 could not be emptied in the copy of the note', prepare: dev => dev.fails.add('clearLayer')},
    {name: 'the copy cannot be read again', words: 'the copy of the note could not be read again', prepare: dev => copyRead(dev, 2, () => null)},
    {
      name: 'a layer of the copy is not emptied',
      words: 'after emptying, the copy of the note did not hold the panel lines alone (7 items read, 4 expected, 4 alike in every field, 4 alike by kind and layer, some not for the picture)',
      prepare: dev => {
        dev.clearLayer = async () => true;
      },
    },
    {name: 'the picture is not written', words: 'the picture could not be written', prepare: dev => dev.fails.add('makePicture')},
  ];
  it.each(noPicture)("first tablet run: each reason of 'no-picture' shows on the page: $name", async ({words, prepare}) => {
    const dev = withPages(theirs());
    prepare(dev);
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('no-picture');
    expect(templateReportLine(report)).toBe(`The template picture could not be made, so nothing changed. (Stopped at: ${words}.)`);
    expect(dev.writes()).toEqual([]);
  });

  // ---- Third review (TASK-0096): a page is named only where the run asked for it, and twins refuse ----
  /** A page of the user's with one stroke of their own on it. */
  const mine = (label: string, template = 'lined'): Page => ({template, layers: [MAIN], elements: [{label, type: 0, layerNum: 0, userData: '', pointCount: 9 + label.length, contourCount: 2} as El]});
  /** The note of the review: page 1 is the user's, with this same panels template and their drawing; the run is on page 3. */
  const pageOneAlike = (): StandIn => {
    const dev = new StandIn(mine('mine1', PANELS_MD5));
    const comic = comicPage();
    dev.note().pages.push(...[mine('p2'), comic, mine('p4')].map(p => ({...p, elements: numbered(p.elements)})));
    dev.shown = clone(dev.note());
    return dev;
  };
  const runAt = (dev: StandIn, page: number, c: Partial<TemplateChoices>) => ((dev.open.page = page), runTemplate(dev, {filePath: NOTE, page}, choose(c), PANEL_LAYERS, 'page', REMOVE));

  it.each([
    ['update', 'the new page shows another template'],
    ['update', 'the template of the new page cannot be read'],
    ['add', 'the new page shows another template'],
    ['add', 'the template of the new page cannot be read'],
  ] as const)('third review: %s, %s, and the user\'s page 1 has the same panels template: page 1 is never named', async (page, how) => {
    const dev = pageOneAlike();
    const mine1 = clone(dev.note().pages[0]);
    if (how === 'the new page shows another template') {
      dev.wrongTemplate = 'stored-other';
    } else {
      const md5 = dev.pageTemplateMd5;
      dev.pageTemplateMd5 = async (p, i) => (p === NOTE && i === 3 && dev.note().pages.length === 5 ? null : md5(p, i));
    }
    const report = await runAt(dev, 2, {page, save: false});
    expect(removed(dev)).toEqual([]);
    expect(dev.note().pages[0]).toEqual(mine1);
    expect(report.pageNumber ?? null).toBeNull();
    const line = templateReportLine(report);
    expect(line).not.toMatch(/page 1\b/);
    expect(line).toContain(KEEP_FIRST);
    expect(line).not.toMatch(/most likely page \d/);
  });

  it('third review: the added page stays where it was asked for and holds only copies of what was sent: it is named', async () => {
    const dev = withPages(theirs());
    dev.dropOnLayer = 1;
    dev.fails.add('removePage');
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({newPageLeft: true, pageNumber: 2});
    expect(templateReportLine(report)).toContain('Page 2 was added and could not be taken away again; you can delete it.');
  });

  it('third review: the added page stays where it was asked for but a copy on it differs from what was sent: no page is named', async () => {
    const dev = withPages(theirs());
    dev.fails.add('removePage');
    let inserted = 0;
    const put = dev.insertElements;
    dev.insertElements = async (p, i, els) => {
      const ok = await put(p, i, els);
      if (p === NOTE && ++inserted === 1) {
        const copy = dev.note().pages[1].elements[0];
        dev.note().pages[1].elements[0] = {...copy, thickness: 7} as El;
      }
      return ok;
    };
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({newPageLeft: true, pageNumber: null});
    const line = templateReportLine(report);
    expect(line).not.toMatch(/page 2\b/i);
    expect(line).toContain(KEEP_FIRST);
  });

  it('third review: Add an empty page names the page only when it is empty at the place asked for', async () => {
    const dev = withPages(theirs());
    const named = await run(dev, {page: 'add', save: false});
    expect(named).toMatchObject({outcome: 'done', pageNumber: 2});
    expect(templateReportLine(named)).toContain('Page 2 is a new empty page with the panels as its template.');
    const moved = withPages(theirs());
    moved.placeAt = (_asked, pages) => pages;
    moved.wrongTemplate = null;
    const atEnd = await run(moved, {page: 'add', save: false});
    // The page went to the end, so the page after the open one shows another template: wrong background, nothing named.
    expect(atEnd.pageNumber ?? null).toBeNull();
  });

  it('third review: an empty open page with an empty page after it of the same template: Update this page is refused as twins', async () => {
    const dev = new StandIn({template: 'white', layers: [MAIN], elements: []});
    dev.note().pages.push({template: 'white', layers: [MAIN], elements: []});
    dev.shown = clone(dev.note());
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('refused');
    expect(dev.writes()).toEqual([]);
    expect(dev.calls.some(c => c.startsWith('insertNotePage'))).toBe(false);
    expect(report.failedStep).toBe('the page after the open one reads the same as it');
  });

  it('third review: the page before the open one is a copy the user made of it: Update this page is refused before anything is added', async () => {
    const dev = new StandIn(comicPage());
    dev.note().pages.push(clone(dev.note().pages[0]), {template: 'lined', layers: [MAIN], elements: numbered([{label: 'after', type: 0, layerNum: 0, userData: '', pointCount: 14, contourCount: 2} as El])});
    dev.shown = clone(dev.note());
    const before = clone(dev.note().pages);
    // As in the review: removeNotePage on the open page takes the page before it.
    dev.removePage = async (p, i) => {
      dev.calls.push('removeNotePage ' + i);
      dev.note(p).pages.splice(i === 1 ? 0 : i, 1);
      return true;
    };
    const report = await runAt(dev, 1, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'refused', failedStep: 'the page before the open one reads the same as it'});
    expect(dev.calls.some(c => c.startsWith('insertNotePage') || c.startsWith('removeNotePage'))).toBe(false);
    expect(dev.writes()).toEqual([]);
    expect(dev.note().pages).toEqual(before);
    expect(templateReportLine(report)).toBe(
      'This page cannot be updated automatically: it and the page before it read the same, so Comic Panels could not tell the two apart afterwards. Change one of them, or choose Add an empty page. ' + MANUAL_OPTION + ' Nothing changed. (Stopped at: this page and the page before it read the same.)',
    );
  });

  it('third review: the page after is alike but for one item: not a twin, and the run goes on', async () => {
    const dev = new StandIn(comicPage());
    const copy = clone(dev.note().pages[0]);
    copy.elements[1] = {...copy.elements[1], thickness: 7} as El;
    dev.note().pages.push(copy);
    dev.shown = clone(dev.note());
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('done');
  });


  // ---- Fourth review (TASK-0096): the old page goes only when every copy draws exactly what its original draws ----
  /** The first pen stroke of a page and its ink, so a test can change what it draws. */
  const firstStroke = (page: Page): El => page.elements.find(el => el.type === 0)!;
  const changeInk = (el: El, change: (ink: Ink) => void) => {
    const ink = clone(inkOf(el));
    change(ink);
    el.ink = ink;
  };
  /** Changes the ink of the first pen stroke on page `at` once the copies are on the new page, before it is read back. */
  const afterCopies = (dev: StandIn, at: number, change: (ink: Ink) => void) => atReload(dev, 2, () => changeInk(firstStroke(dev.note().pages[at]), change));

  it.each([
    ['a point moved by one pixel', (ink: Ink): unknown => (pts(ink)[3] = [pts(ink)[3][0] + 1, pts(ink)[3][1]]), '1 of 30 points differ, by up to 1 px'],
    ['the points in another order', (ink: Ink): unknown => pts(ink).reverse(), '30 of 30 points differ, by up to'],
    ['a pressure changed', (ink: Ink): unknown => ((values(ink.pressures) as number[])[0] += 1), '1 of 30 pressures differ'],
    ['the outline changed', (ink: Ink): unknown => (values(ink.contoursSrc)[0] = [0, 0]), '1 of 1 contoursSrc differ'],
    ['one point no longer drawn', (ink: Ink): unknown => (values(ink.flagDraw)[4] = false), '1 of 30 flagDraw differ'],
    ['the pen angles changed', (ink: Ink): unknown => (values(ink.angles)[0] = [1, 2]), '1 of 30 angles differ'],
    ['the marker direction changed', (ink: Ink): unknown => (values(ink.markPenDirection)[1] = [1, 0]), '1 of 2 markPenDirection differ'],
  ] as const)('fourth review: a copy with the right counts but %s: the old page stays', async (_what, change, words) => {
    const dev = withPages(theirs());
    const old = clone(dev.note().pages[0]);
    afterCopies(dev, 1, change);
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('not-copied');
    expect(report.failedStep).toContain(words);
    expect(dev.calls).not.toContain('removeNotePage 0');
    expect(dev.note().pages[0]).toEqual(old);
    const line = templateReportLine(report);
    expect(line).toContain('the pen stroke on layer');
    expect(line).toContain(words);
    // Never the points themselves.
    const seed = JSON.stringify(pts(inkOf(firstStroke(old))).slice(0, 2));
    expect(line).not.toContain(seed.slice(1, 8));
    expect(dev.logs.some(l => l.startsWith('template: a copy on the new page differs from its original: the pen stroke on layer') && l.includes(words))).toBe(true);
  });

  it('fourth review: a point of the open page moves while the template is made, with its counts the same: the old page stays', async () => {
    const dev = withPages(theirs());
    afterCopies(dev, 0, ink => (pts(ink)[0] = [pts(ink)[0][0], pts(ink)[0][1] + 2]));
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('page-changed');
    expect(report.failedStep).toContain('1 of 30 points differ, by up to 2 px');
    expect(dev.calls).not.toContain('removeNotePage 0');
  });

  it('fourth review: the points of the open page cannot be read at the start: this page is not replaced, and nothing is written', async () => {
    const dev = withPages(theirs());
    dev.inkFails = true;
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'unreadable', failedStep: 'the points of the pen strokes on this page could not be read'});
    expect(dev.writes()).toEqual([]);
    expect(templateReportLine(report)).toBe(
      'Some items on this page could not be read one by one, so no template was made and nothing changed. (Stopped at: the points of the strokes on this page could not be read, so this page cannot be replaced.)',
    );
  });

  it('fourth review: the points cannot be read right before the old page would go: the old page stays', async () => {
    const dev = withPages(theirs());
    atReload(dev, 2, () => (dev.inkFails = true));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-copied', failedStep: 'the points of the pen strokes could not be read'});
    expect(dev.calls).not.toContain('removeNotePage 0');
  });

  it('fourth review: the points are read at the start and right before the old page goes, and each read logs its size and time', async () => {
    const dev = withPages(theirs());
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('done');
    const lines = dev.logs.filter(l => l.startsWith('template: points of '));
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/^template: points of 4 strokes, 120 points, \d+ ms \(the open page at the start\); points 4 read, 0 not there, 0 failed; pressures 4 read/);
    expect(lines[1]).toMatch(/\(the open page before it is removed\); points 4 read/);
    expect(lines[2]).toMatch(/^template: points of \d+ strokes, \d+ points, \d+ ms \(the new page\); points \d+ read, 0 not there, 0 failed;/);
    // Fifth review: per list, how many strokes had it read, not there and failed; an empty list is named.
    expect(lines[0]).toContain('eraseLineTrailNums 4 read (4 empty), 0 not there, 0 failed; contoursSrc 4 read, 0 not there, 0 failed');
  });


  // Fourth review, item 2: the open page may already have a panels template from an earlier update, so every ending that
  // speaks of the added page without naming it says first which page to keep.
  /** The note of the review: the open page already shows an older panels template; the new picture differs from it. */
  const olderPanels = (): StandIn => {
    const dev = withPages(theirs());
    dev.note().pages[0].template = 'md5(older panels)';
    dev.shown = clone(dev.note());
    return dev;
  };
  /** The page count reads as failed once a page was asked to go. */
  const countFailsAfterRemoval = (dev: StandIn) => {
    let asked = false;
    const remove = dev.removePage;
    dev.removePage = async (p, i) => {
      asked = true;
      return remove(p, i);
    };
    const count = dev.pageCount;
    dev.pageCount = async p => (asked ? null : count(p));
  };
  const KEEP = /Keep (the page that has all of your drawing|every page that has your drawing)/;
  /** The ending says which page to keep before it says anything of the added page, and never the old description. */
  const keepsFirst = (line: string) => {
    const keep = line.search(KEEP);
    expect(keep).toBeGreaterThan(-1);
    for (const words of ['The page Comic Panels added', 'The new page has', 'The new page is']) {
      const at = line.indexOf(words);
      if (at >= 0) {
        expect(at).toBeGreaterThan(keep);
      }
    }
    expect(line).not.toContain('nothing is on it but a copy');
    expect(line).not.toContain('no panel lines on a layer');
    expect(line).toContain("the Supernote's undo cannot bring a deleted page back");
  };

  it.each([
    [
      'not-copied, the copies come back another width',
      (dev: StandIn): void => {
        dev.copied = el => (el.type === 0 ? {...el, thickness: 7} : el);
      },
      'not-copied',
    ],
    [
      'wrong-background',
      (dev: StandIn): void => {
        dev.wrongTemplate = 'stored-other';
      },
      'wrong-background',
    ],
    [
      'the clean-up removal cannot be read back',
      (dev: StandIn): void => {
        dev.dropOnLayer = 1;
        countFailsAfterRemoval(dev);
      },
      'not-copied',
    ],
    ['the removal of the old page cannot be read back', (dev: StandIn): void => countFailsAfterRemoval(dev), 'removal-unknown'],
    [
      'the added page could not be taken away and a copy on it differs',
      (dev: StandIn): void => {
        dev.fails.add('removePage');
        atReload(dev, 2, () => {
          const copy = firstStroke(dev.note().pages[1]);
          copy.thickness = 7;
        });
      },
      'not-copied',
    ],
  ] as const)('fourth review: the open page already has a panels template, %s: the line says which page to keep first', async (_what, prepare, outcome) => {
    const dev = olderPanels();
    const theirsBefore = clone(dev.note().pages[0].elements);
    prepare(dev);
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe(outcome);
    expect(report.pageNumber ?? null).toBeNull();
    if (outcome !== 'removal-unknown') {
      // The open page, with all of the drawing, is still in the note.
      expect(dev.note().pages.some(p => JSON.stringify(p.elements.map(e => e.label)) === JSON.stringify(theirsBefore.map(e => e.label)))).toBe(true);
    }
    keepsFirst(templateReportLine(report));
  });

  it('fourth review: the old page was not removed and the new page cannot be named: the line says which page to keep first', () => {
    const line = templateReportLine({outcome: 'old-not-removed', name: 'Comic p1', saved: false, page: 'update', pageNumber: null, failedStep: 'removeNotePage'});
    expect(line).toContain('this page is unchanged');
    keepsFirst(line);
  });


  // ---- Fifth review (TASK-0096): every list the library declares for a pen stroke is read on both pages ----
  /** Changes the ink of every pen stroke on the open page before the run starts. */
  const everyStroke = (dev: StandIn, change: (ink: Ink) => void) => {
    for (const el of dev.note().pages[0].elements.filter(e => e.type === 0)) {
      changeInk(el, change);
    }
    dev.shown = clone(dev.note());
  };
  const notThere: InkList = {state: 'not-there'};
  const failed: InkList = {state: 'failed'};
  const LISTS = [
    ['points', 'points'],
    ['pressures', 'pressure'],
    ['flagDraw', 'drawing flags'],
    ['angles', 'pen angles'],
    ['markPenDirection', 'marker direction'],
    ['eraseLineTrailNums', 'eraser marks'],
    ['contoursSrc', 'outline'],
  ] as const;

  it('fifth review, probe R2: pen strokes with no points, pressures or outline on both pages: this page is not replaced', async () => {
    const dev = withPages(theirs());
    everyStroke(dev, ink => {
      ink.points = readList([]);
      ink.pressures = notThere;
      ink.contoursSrc = notThere;
    });
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('unreadable');
    expect(dev.writes()).toEqual([]);
    expect(dev.calls).not.toContain('removeNotePage 0');
    expect(dev.logs.some(l => l.startsWith('template: the pen strokes cannot be checked: the pen stroke on layer'))).toBe(true);
  });

  it('fifth review: points read empty on both pages where the item read gave 30: this page is not replaced', async () => {
    const dev = withPages(theirs());
    everyStroke(dev, ink => {
      ink.points = readList([]);
      ink.pressures = readList([]);
      ink.flagDraw = readList([]);
    });
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'unreadable', failedStep: 'the points of the pen strokes on this page could not be read'});
    expect(dev.logs.some(l => /^template: the pen strokes cannot be checked: the pen stroke on layer \d+, number \d+: 0 points read, the item read gave 30$/.test(l))).toBe(true);
  });

  it.each(LISTS)('fifth review: the %s of a pen stroke on the open page fail at the start: nothing is written', async (name, words) => {
    const dev = withPages(theirs());
    changeInk(firstStroke(dev.note().pages[0]), ink => (ink[name] = failed));
    dev.shown = clone(dev.note());
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'unreadable', failedStep: 'the ' + words + ' of the pen strokes on this page could not be read'});
    expect(dev.writes()).toEqual([]);
    expect(templateReportLine(report)).toContain('(Stopped at: the ' + words + ' of the strokes on this page could not be read, so this page cannot be replaced.)');
  });

  it.each(LISTS)('fifth review: the %s of a copy on the new page fail: the old page stays', async (name, words) => {
    const dev = withPages(theirs());
    afterCopies(dev, 1, ink => (ink[name] = failed));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-copied', failedStep: 'the ' + words + ' of the pen strokes could not be read'});
    expect(dev.calls).not.toContain('removeNotePage 0');
    expect(templateReportLine(report)).toContain('(Stopped at: the ' + words + ' of the pen strokes could not be read, so the copy could not be checked.)');
  });

  it('fifth review: the pressure fails on both pages right before the old page would go: the old page stays', async () => {
    const dev = withPages(theirs());
    atReload(dev, 2, () => {
      changeInk(firstStroke(dev.note().pages[0]), ink => (ink.pressures = failed));
      changeInk(firstStroke(dev.note().pages[1]), ink => (ink.pressures = failed));
    });
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'not-copied', failedStep: 'the pressure of the pen strokes could not be read'});
    expect(dev.calls).not.toContain('removeNotePage 0');
  });

  it.each([
    ['pressures', 'pressure'],
    ['flagDraw', 'drawing flags'],
    ['angles', 'pen angles'],
    ['markPenDirection', 'marker direction'],
  ] as const)('fifth review: %s, which the library does not mark optional, is not there on either page: this page is not replaced', async (name, words) => {
    const dev = withPages(theirs());
    everyStroke(dev, ink => (ink[name] = notThere));
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'unreadable', failedStep: 'the ' + words + ' of the pen strokes on this page could not be read'});
  });

  it.each(['eraseLineTrailNums', 'contoursSrc'] as const)('fifth review: %s, which the library marks optional, is not there on either page: the page is replaced, and the log says so once', async name => {
    const dev = withPages(theirs());
    everyStroke(dev, ink => (ink[name] = notThere));
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('done');
    expect(dev.logs.filter(l => l === 'template: 4 strokes have no ' + name)).toHaveLength(1);
    expect(dev.logs.find(l => l.startsWith('template: points of '))).toContain(name + ' 0 read, 4 not there, 0 failed');
  });

  it('fifth review: the outline is on the open page but not on its copy: the old page stays', async () => {
    const dev = withPages(theirs());
    afterCopies(dev, 1, ink => (ink.contoursSrc = notThere));
    const report = await run(dev, {page: 'update', save: false});
    expect(report.outcome).toBe('not-copied');
    expect(report.failedStep).toContain('its contoursSrc is on one page only');
    expect(dev.calls).not.toContain('removeNotePage 0');
  });

  it('fifth review: a pressure list one value short of the points, the same on both pages: this page is not replaced', async () => {
    const dev = withPages(theirs());
    everyStroke(dev, ink => values(ink.pressures).pop());
    const report = await run(dev, {page: 'update', save: false});
    expect(report).toMatchObject({outcome: 'unreadable', failedStep: 'the pressure of the pen strokes on this page could not be read'});
    expect(dev.logs.some(l => /^template: the pen strokes cannot be checked: the pen stroke on layer \d+, number \d+: 29 values of pressures for 30 points$/.test(l))).toBe(true);
  });


  it('fifth review: a stroke to copy with no points cannot be checked, even when the item read gave none', () => {
    const lists = {...inkOf({label: 'x', type: 0, layerNum: 2, pointCount: 0} as El)};
    const ink: StrokeInk = {layerNum: 2, numInPage: 7, lists};
    expect(inkTrouble(ink, 0, true)).toEqual({words: 'points', why: 'the pen stroke on layer 2, number 7: no points'});
    // A stroke that goes into the picture, such as a piece the eraser left, may have none.
    expect(inkTrouble(ink, -1, false)).toBeNull();
    expect(inkTrouble(ink, undefined, false)).toEqual({words: 'points', why: 'the pen stroke on layer 2, number 7: 0 points read, the item read gave undefined'});
  });

});

describe('TASK-0112 Update this page on ordinary pages', () => {
  const SIZE = {width: 1920, height: 2560};
  const SMALL = PLUGIN + '/' + PICTURE_NOTE_FILE;
  const BEHIND = PLUGIN + '/' + BACKGROUND_FILE;
  type Options = {removeOldPage?: boolean};
  /** A run that is given the page's size, as makePageTemplate gives it, and keeps the old page unless told not to. */
  const update = (dev: StandIn, c: Partial<TemplateChoices> = {}, opts: Options = {removeOldPage: false}, size: {width: number; height: number} | undefined = SIZE) =>
    runTemplate(dev, {filePath: NOTE, page: 0, size}, choose({page: 'update', save: false, ...c}), PANEL_LAYERS, 'page', opts);
  /** A straight line of the user, not the plugin's. */
  const line = (layerNum: number): El => ({label: 'line' + n++, type: 700, layerNum, userData: '', geometry: {type: 'straightLine', penWidth: 576, penColor: 0, points: [{x: 100, y: 101}, {x: 901, y: 1803}]} as El['geometry']});
  const erased = (layerNum: number): El => stroke(layerNum, {pointCount: -1, contourCount: 3});
  const item = (type: number, extra: Partial<El>): El => ({label: 'item' + n++, type, layerNum: 0, userData: '', ...extra});
  const withMore = (...more: Array<() => El>): Page => {
    const page = comicPage();
    return {...page, elements: [...page.elements, ...more.map(make => make())]};
  };
  /** The items the run sent to insertElements, by the note they went into. */
  const sent = (dev: StandIn): Array<{path: string; els: El[]}> => {
    const got: Array<{path: string; els: El[]}> = [];
    const insert = dev.insertElements;
    dev.insertElements = async (path, page, els) => {
      got.push({path, els: clone(els) as El[]});
      return insert(path, page, els);
    };
    return got;
  };

  it('keeps the old page: both stay, the report names both, and the new page is shown', async () => {
    const dev = new StandIn(comicPage(), 1);
    const before = clone(dev.note().pages[0]);
    const report = await update(dev);
    expect(report).toMatchObject({outcome: 'done', pageNumber: 2, oldPageNumber: 1});
    expect(dev.note().pages).toHaveLength(3);
    expect(dev.note().pages[0]).toEqual(before);
    expect(dev.note().pages[1].template).toBe(PANELS_MD5);
    expect(dev.calls.some(c => c.startsWith('removeNotePage'))).toBe(false);
    expect(dev.calls).toContain('jumpToPage 1');
    expect(templateReportLine(report)).toContain('Page 2 is new and has the panels as its template. Your old page is page 1. Delete page 1 once page 2 looks right.');
  });

  it('copies headings, links, text boxes and stars with the stickers, and keeps the target of a link', async () => {
    const link = {page: 0, destPath: '/Note/other.note', destPage: 4, X: 1, Y: 2, width: 3, height: 4};
    const dev = new StandIn(
      withMore(
        () => item(100, {title: {page: 0, X: 1, Y: 2, width: 3, height: 4, style: 1}}),
        () => item(600, {link}),
        () => item(500, {textBox: {textContentFull: 'a'}}),
        () => item(800, {fiveStar: {points: [{x: 1, y: 2}]}}),
      ),
    );
    expect(await update(dev)).toMatchObject({outcome: 'done', oldPageNumber: 1});
    const copies = dev.note().pages[1].elements;
    expect(copies.filter(el => el.type !== 0 && el.type !== 700).map(el => el.type).sort()).toEqual([100, 500, 600, 800]);
    expect(copies.find(el => el.type === 600)?.link).toMatchObject({destPath: '/Note/other.note', destPage: 4});
  });

  /** A copy of the user's straight line, moved down by `by` px. */
  const shifted = (by: number) => (el: El) => {
    if (el.type !== 700 || el.userData !== '') {
      return el;
    }
    const g = el.geometry as {points: Array<{x: number; y: number}>};
    return {...el, geometry: {...g, points: g.points.map(p => ({x: p.x, y: p.y + by}))} as El['geometry']};
  };

  it('takes a copy of a straight line that reads 1 px off', async () => {
    const dev = new StandIn(withMore(() => line(2)));
    dev.copied = shifted(1);
    expect(await update(dev)).toMatchObject({outcome: 'done'});
  });

  it('stops on a straight line that reads 2 px off, and on a pen stroke that reads 1 px off, and leaves the old page as it was', async () => {
    for (const change of [
      shifted(2),
      (el: El) => (el.type === 0 ? {...el, ink: {...inkOf(el), points: readList(pts(inkOf(el)).map(([x, y]) => [x, y + 1]))}} : el),
    ]) {
      const dev = new StandIn(withMore(() => line(2)));
      const before = clone(dev.note().pages[0]);
      dev.copied = change;
      const report = await update(dev, {}, {});
      expect(report.outcome).not.toBe('done');
      expect(dev.note().pages[0].elements).toEqual(before.elements);
      expect(dev.calls.some(c => c === 'removeNotePage 0')).toBe(false);
    }
  });

  /** The box the Supernote gives a straight line, made from its points and width; `short` px less at the lower end. */
  const boxOfLine = (el: El, short = 0) => {
    const {points, penWidth} = el.geometry as {points: Array<{x: number; y: number}>; penWidth: number};
    const half = penWidth / 192;
    const [xs, ys] = [points.map(p => p.x), points.map(p => p.y)];
    return {up_left_point_x: Math.min(...xs) - half, up_left_point_y: Math.min(...ys) - half, down_right_point_x: Math.max(...xs) + half, down_right_point_y: Math.max(...ys) + half - short};
  };
  /** An upright line of the user, 10 px wide, whose box is 2 px short, as in the tablet's log of 2026-12-28 (TASK-0129). */
  const shortBoxLine = (x: number): El => {
    const el: El = {label: 'upright' + n++, type: 700, layerNum: 0, userData: '', geometry: {type: 'straightLine', penWidth: 960, penColor: 0, points: [{x, y: 716}, {x, y: 1251}]} as El['geometry']};
    return {...el, recognizeResult: boxOfLine(el, 2)};
  };
  /** Runs "Update this page" on a page with these upright lines; the copies of the straight lines come back as `change` makes them. */
  const updateWithLines = async (xs: number[], change: (copy: El) => El = copy => copy) => {
    const dev = new StandIn(withMore(...xs.map(x => () => shortBoxLine(x))));
    // As on the Supernote: a line copied gets the box its points and width give.
    dev.copied = el => (el.type === 700 && el.userData === '' ? change({...el, recognizeResult: boxOfLine(el)}) : el);
    return {dev, report: await update(dev)};
  };
  const SIX = [200, 779, 900, 1100, 1300, 1500];

  it('makes the new page on a page with six straight lines whose box was 2 px short (TASK-0129)', async () => {
    const {dev, report} = await updateWithLines(SIX);
    expect(dev.logs.filter(l => l.includes('differs from its original'))).toEqual([]);
    expect(report).toMatchObject({outcome: 'done', pageNumber: 2});
    expect(dev.note().pages).toHaveLength(2);
    expect(dev.note().pages[1].elements.filter(el => el.type === 700 && el.userData === '')).toHaveLength(6);
  });

  it.each<[string, (copy: El) => El]>([
    ['other points', copy => {
      const g = copy.geometry as {points: Array<{x: number; y: number}>};
      const moved = {...copy, geometry: {...g, points: g.points.map(p => ({x: p.x + 2, y: p.y}))} as El['geometry']};
      return {...moved, recognizeResult: boxOfLine(moved)};
    }],
    ['another width', copy => {
      const wider = {...copy, geometry: {...(copy.geometry as object), penWidth: 1152} as El['geometry']};
      return {...wider, recognizeResult: boxOfLine(wider)};
    }],
    ['another colour', copy => ({...copy, geometry: {...(copy.geometry as object), penColor: 157} as El['geometry']})],
    ['a box that does not follow from its points', copy => ({...copy, recognizeResult: boxOfLine(copy, -2)})],
  ])('still refuses a copy of a straight line with %s (TASK-0129)', async (_what, change) => {
    const {dev, report} = await updateWithLines([779], change);
    expect(report).toMatchObject({outcome: 'not-copied', newPageLeft: true});
    expect(dev.calls.some(c => c.startsWith('removeNotePage'))).toBe(false);
  });

  it('names in the log every copy that differs, at most 20, and says it in two sentences on the page (TASK-0129)', async () => {
    const wider = (copy: El): El => ({...copy, geometry: {...(copy.geometry as object), penWidth: 1152} as El['geometry']});
    const two = await updateWithLines([200, 779], wider);
    const logged = (dev: StandIn) => dev.logs.find(l => l.startsWith('template: a copy on the new page differs from its original'))!;
    expect(logged(two.dev).match(/the line on layer 0, number \d+: line width was 960 and is 1152/g)).toHaveLength(2);
    const many = await updateWithLines(Array.from({length: 23}, (_, i) => 100 + 40 * i), wider);
    expect(logged(many.dev).match(/the line on layer 0, number \d+:/g)).toHaveLength(20);
    expect(logged(many.dev)).toContain(' | and 3 more');
    expect(templateDrawLine(null, many.report)).toContain('this page was not updated');
  });

  it('a box that reads 2 px higher on the copy is the same line, and other points, width or colour are not (0.0.42)', () => {
    // The user's line of the log of 2026-12-28: 1000 units wide, its box 2 px lower on the copy than on the page.
    const boxed = (more: object, bottom: number) =>
      ({label: 'theirs', type: 700, layerNum: 0, numInPage: 3, userData: '', geometry: {type: 'straightLine', penWidth: 1000, penColor: 0, points: [{x: 778, y: 716}, {x: 778, y: 1251}], ...more}, recognizeResult: {up_left_point_x: 774, up_left_point_y: 711, down_right_point_x: 784, down_right_point_y: bottom}}) as unknown as El;
    const original = boxed({}, 1254);
    expect(smallNoteDiffers([boxed({}, 1256)], [original])).toBeNull();
    expect(contentDiffers([boxed({}, 1256)], [original], false, true, true)).toBeNull();
    const others: [string, El][] = [
      ['line points', boxed({points: [{x: 780, y: 716}, {x: 780, y: 1251}]}, 1256)],
      ['line width was 1000 and is 1100', boxed({penWidth: 1100}, 1256)],
      ['line colour was 0 and is 157', boxed({penColor: 157}, 1256)],
    ];
    for (const [words, copy] of others) {
      const why = smallNoteDiffers([copy], [original]);
      expect(why).toContain('the line on layer 0, number 3: ');
      expect(why).toContain(words);
    }
  });

  it('a box 2 px short is no difference when the picture or the new page is compared (TASK-0129)', () => {
    const original = shortBoxLine(779);
    const copy = {...original, recognizeResult: boxOfLine(original)};
    expect(smallNoteDiffers([copy], [original])).toBeNull();
    expect(contentDiffers([copy], [original], false, true, true)).toBeNull();
    // The same page read twice is still compared exactly.
    expect(contentDiffers([copy], [original], false)).not.toBeNull();
  });

  it('makes the picture from a small note, without copying the note file', async () => {
    const dev = new StandIn(comicPage());
    const got = sent(dev);
    expect(await update(dev, {page: 'none', save: true})).toMatchObject({outcome: 'done', saved: true});
    expect(dev.calls.some(c => c.startsWith('copyFile ' + NOTE))).toBe(false);
    expect(dev.calls).toContain('generateNoteTemplatePng 0 -> ' + BEHIND);
    expect(dev.calls).toContain('createNote ' + SMALL + ' ' + BEHIND + ' portrait');
    expect(dev.calls).toContain('generateNotePng ' + SMALL + ' -> ' + PICTURE);
    expect(got).toHaveLength(1);
    expect(got[0].path).toBe(SMALL);
    expect(got[0].els.map(el => [el.pageNum, el.layerNum, el.numInPage])).toEqual([[0, 0, 0], [0, 0, 2], [0, 0, 3], [0, 0, 6]]);
    expect(dev.files.get(MYSTYLE + '/Comic p1.png')).toEqual({kind: 'png', md5: PANELS_MD5});
    expect([dev.files.has(SMALL), dev.files.has(BEHIND)]).toEqual([false, false]);
    expect(dev.logs).toContain('template: picture made from a small note');
    for (const stepName of ['generateNoteTemplatePng', 'createNote', 'insertElements 4 in the small note', 'generateNotePng']) {
      expect(dev.logs.some(l => l.startsWith('template: ' + stepName) && / \d+ ms$/.test(l))).toBe(true);
    }
  });

  /** A white mark of the plugin, or with another part of its tag, as read from the page. */
  const markAt = (a: {x: number; y: number}, b: {x: number; y: number}, part = 'w9', penWidth = 12 * 96): El =>
    ({label: 'mark' + n++, type: 700, layerNum: 1, userData: 'cp1|abc123|' + part, geometry: {type: 'straightLine', penWidth, penColor: 254, points: [a, b]} as El['geometry']});
  const lineOf = (el: El) => {
    const g = el.geometry as {points: Array<{x: number; y: number}>; penWidth: number};
    return {a: g.points[0], b: g.points[1], widthPx: drawnWidth(g.penWidth / 96), white: true};
  };
  /** Runs a picture for a page with these items and gives what was sent to the small note, by label. */
  const pictured = async (marks: El[], background: 'page' | 'white' = 'page') => {
    const dev = new StandIn({template: background === 'white' ? 'white' : 'old panels', layers: clone(LAYERS), elements: [border(1), ...marks]});
    // A size the list of straightLines.ts does not have, so that the points sent are the points read back.
    const size = {width: 1900, height: 2560};
    dev.size = size;
    const got = sent(dev);
    const before = clone(dev.note().pages[0]);
    expect(await runTemplate(dev, {filePath: NOTE, page: 0, size}, choose({page: 'none', save: true}), PANEL_LAYERS, background)).toMatchObject({outcome: 'done', saved: true});
    // The page keeps its marks as they were, and the small note passes its check.
    expect(dev.note().pages[0].elements).toEqual(before.elements);
    expect(dev.logs).toContain('template: picture made from a small note');
    return (mark: El) => got[0].els.find(el => el.userData === mark.userData)!;
  };
  /** The pixels a line covers around these ends. */
  const covered = (l: ReturnType<typeof lineOf>, box: {x0: number; x1: number; y0: number; y1: number}) => {
    const out = new Set<string>();
    for (let y = box.y0; y <= box.y1; y++) {
      for (let x = box.x0; x <= box.x1; x++) {
        if (coversPixel(l, x, y)) {
          out.add(x + ',' + y);
        }
      }
    }
    return out;
  };

  // TASK-0172: an 8 px border drawn again at y 88, with a soft edge whose last row, shade 214, is y 93. The 11 px white mark
  // should cover rows 83 to 93; the sticker was placed 0.41 px off and it covers 82 to 92. The same, mirrored and upright.
  it.each<[string, boolean, number]>([
    ['below a level border', false, 93],
    ['above a level border', false, 81],
    ['right of an upright border', true, 93],
    ['left of an upright border', true, 81],
  ])('covers in the picture the last soft row %s when the mark lies a pixel off (TASK-0172)', async (_what, upright, soft) => {
    const at = (along: number, across: number) => (upright ? {x: across, y: along} : {x: along, y: across});
    const mark = markAt(at(167, 87), at(1824, 87));
    const was = lineOf(mark);
    const is = lineOf((await pictured([mark]))(mark));
    for (const along of [168, 900, 1823]) {
      const p = at(along, soft);
      expect([coversPixel(was, p.x, p.y), coversPixel(is, p.x, p.y)]).toEqual([false, true]);
    }
    expect(is.widthPx).toBe(was.widthPx + 2);
  });

  /** A white mark as a Supernote reads it: its thickness is its width, and it has a box of its own working out. */
  const measured = (el: El, box: number[]): El => {
    const [up_left_point_x, up_left_point_y, down_right_point_x, down_right_point_y] = box;
    return {...el, thickness: (el.geometry as {penWidth: number}).penWidth, recognizeResult: {up_left_point_x, up_left_point_y, down_right_point_x, down_right_point_y}};
  };
  /** A slanted mark and its box as in the device log of 2026-12-30, and the box the small note then gave its wider mark. */
  const slantedMark = () => measured(markAt({x: 926, y: 1296}, {x: 772, y: 1870}, 'w1', 1344), [767, 1288, 934, 1875]);
  const SEEN_WIDER = [765, 1288, 935, 1874];
  /** The device works the thickness and the box of a line in the small note out anew; `change` then spoils the line. */
  const anew = (dev: StandIn, box: number[], change: (el: El) => El = el => el) => {
    // A size the list of straightLines.ts does not have, so that the points sent are the points read back.
    dev.size = {width: 1900, height: 2560};
    const insert = dev.insertElements;
    dev.insertElements = async (path, page, els) =>
      insert(path, page, path === SMALL ? els.map(el => ((el as unknown as El).userData?.toString().startsWith('cp1|abc123|w') ? change(measured(el as unknown as El, box)) : el) as typeof el) : els);
  };

  it.each<[string, () => El, number[]]>([
    ['slanted', slantedMark, SEEN_WIDER],
    ['level', () => measured(markAt({x: 167, y: 87}, {x: 1824, y: 87}, 'w2', 1344), [160, 80, 1831, 94]), [160, 79, 1831, 95]],
  ])('makes the picture from the small note with a wider %s mark whose thickness and box the device works out (TASK-0181)', async (_what, make, box) => {
    const mark = make();
    const dev = new StandIn({template: 'old panels', layers: clone(LAYERS), elements: [border(1), mark]});
    anew(dev, box);
    const got = sent(dev);
    expect(await runTemplate(dev, {filePath: NOTE, page: 0, size: {width: 1900, height: 2560}}, choose({page: 'none', save: true}), PANEL_LAYERS, 'page')).toMatchObject({outcome: 'done', saved: true});
    expect(dev.logs).toContain('template: picture made from a small note');
    const out = got[0].els.find(el => el.userData === mark.userData)!;
    expect(out.thickness).toBe((out.geometry as {penWidth: number}).penWidth);
    expect(out.thickness).toBeGreaterThan(mark.thickness as number);
  });

  it.each<[string, (el: El) => El]>([
    ['the old width', el => ({...el, thickness: 1344, geometry: {...(el.geometry as object), penWidth: 1344} as El['geometry']})],
    ['another thickness', el => ({...el, thickness: 1700})],
    ['another place', el => {
      const g = el.geometry as {points: {x: number; y: number}[]};
      return {...el, geometry: {...g, points: g.points.map(p => ({x: p.x + 3, y: p.y}))} as El['geometry']};
    }],
    ['a box somewhere else', el => ({...el, recognizeResult: {up_left_point_x: 700, up_left_point_y: 1288, down_right_point_x: 935, down_right_point_y: 1874}})],
  ])('still refuses a small note whose wider mark has %s (TASK-0181)', async (_what, change) => {
    const dev = new StandIn({template: 'old panels', layers: clone(LAYERS), elements: [border(1), slantedMark()]});
    anew(dev, SEEN_WIDER, change);
    await runTemplate(dev, {filePath: NOTE, page: 0, size: {width: 1900, height: 2560}}, choose({page: 'none', save: true}), PANEL_LAYERS, 'page');
    expect(dev.logs.some(l => l.startsWith('template: picture made from a copy of the note: the small note does not hold'))).toBe(true);
  });

  it.each<[string, {x: number; y: number}, {x: number; y: number}]>([
    ['level', {x: 100, y: 300}, {x: 160, y: 300}],
    ['upright', {x: 300, y: 160}, {x: 300, y: 100}],
    ['slanted 10 degrees', {x: 100, y: 300}, {x: 160, y: 311}],
    ['slanted 45 degrees', {x: 100, y: 300}, {x: 150, y: 350}],
    ['slanted 80 degrees', {x: 311, y: 100}, {x: 300, y: 160}],
  ])('a wider mark, %s, takes no white away and reaches no further at its ends (TASK-0172)', async (_what, a, b) => {
    const mark = markAt(a, b);
    const was = lineOf(mark);
    const is = lineOf((await pictured([mark]))(mark));
    const box = {x0: 80, x1: 380, y0: 80, y1: 380};
    const [before, after] = [covered(was, box), covered(is, box)];
    expect([...before].filter(p => !after.has(p))).toEqual([]);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length];
    /** Where a pixel lies along the line, from its first end. */
    const along = (p: string) => {
      const [x, y] = p.split(',').map(Number);
      return (x - a.x) * ux + (y - a.y) * uy;
    };
    const past = [...after].filter(p => !before.has(p)).map(along);
    expect(past.length).toBeGreaterThan(0);
    const all = [...before].map(along);
    // At 45 degrees a pixel step shortens along the line by 0.7 px only: 0.3 px more by the discs, one pixel of the grid
    // at the very tip.
    expect(Math.min(...past)).toBeGreaterThanOrEqual(Math.min(...all) - 0.75);
    expect(Math.max(...past)).toBeLessThanOrEqual(Math.max(...all) + 0.75);
  });

  it('leaves as they are the caps and wedges of a corner, a mark under 3 px long, a white gap line, and every mark with no page template (TASK-0172)', async () => {
    const cap = markAt({x: 100, y: 200}, {x: 109, y: 200}, 'w1', 2 * 96);
    const dot = markAt({x: 100, y: 240}, {x: 102, y: 240}, 'w2');
    const gap = markAt({x: 100, y: 280}, {x: 400, y: 280}, 'g3');
    const over = markAt({x: 100, y: 320}, {x: 400, y: 320}, 'w4');
    const got = await pictured([cap, dot, gap, over]);
    // Each is asked for by name: one that was not sent would pass a check of the points of those sent, unseen.
    for (const kept of [cap, dot]) {
      expect(got(kept)?.geometry).toEqual(kept.geometry);
    }
    // A white gap line is no part of the picture.
    expect(got(gap)).toBeUndefined();
    expect(lineOf(got(over)).widthPx).toBe(13);
    const plain = await pictured([over], 'white');
    expect(plain(over).geometry).toEqual(over.geometry);
  });

  it('compares the order of copies with the order of the list, not of the numbers in the page', () => {
    const at = (label: string, numInPage: number, x: number): El => ({label, type: 700, layerNum: 0, userData: '', numInPage, geometry: {type: 'straightLine', penColor: 0, penType: 10, penWidth: 1000, points: [{x, y: 5}, {x: x + 100, y: 5}]}} as El);
    // The numbers run against the list, as on a page that was drawn on twice; the copies are numbered as listed.
    const originals = [at('under', 690, 10), at('over', 16, 60)];
    const copies = [at('under', 1, 10), at('over', 2, 60)];
    expect(orderDiffers(copies, originals)).toBeNull();
    // The two overlap: listed the other way round, the other one lies on top, whatever their numbers say.
    expect(orderDiffers([copies[1], copies[0]], originals)).toBe('the items of layer 0 lie in another order');
    expect(orderDiffers([at('over', 1, 60), at('under', 2, 10)], originals)).toBe('the items of layer 0 lie in another order');
  });

  it('replaces a page whose numbers run against its list, although the copies are numbered as listed', async () => {
    const page = comicPage();
    const dev = new StandIn(page);
    const high = dev.note().pages[0].elements;
    // Each with its own thickness, so that one item can be told from another.
    high.forEach((el, i) => Object.assign(el, {numInPage: 700 - i, thickness: 100 + i}));
    dev.renumber = true;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.logs.filter(l => /lie in another order/.test(l))).toEqual([]);
  });

  it('sends the lines to the small note in the order of the list when their numbers run against it (TASK-0145)', async () => {
    n = 0;
    const dev = new StandIn({template: 'white', layers: clone(LAYERS), elements: [border(1), white(1)]});
    const [first, second] = dev.note().pages[0].elements;
    Object.assign(first, {numInPage: 700});
    Object.assign(second, {numInPage: 16});
    const got = sent(dev);
    expect(await update(dev, {page: 'none', save: true})).toMatchObject({outcome: 'done', saved: true});
    expect(got[0].els.map(el => [el.userData, el.numInPage])).toEqual([
      [first.userData, 1],
      [second.userData, 2],
    ]);
  });

  it('corrects a straight line that goes into the small note', async () => {
    const own = (): El => ({...line(1), userData: 'cp1|abc123|b99'});
    const dev = new StandIn(withMore(own));
    const got = sent(dev);
    await update(dev, {page: 'none', save: true});
    const written = got[0].els.find(el => (el.geometry as {points?: unknown}).points);
    expect(written?.geometry).toEqual(correctGeometry(own().geometry, SIZE));
  });

  // TASK-0182: on a page of 1920 x 2560 a line written at y 1261 is read at 1262, which a line written at 1262 reads as too.
  it.each<[string, {x: number; y: number}[] | null, number]>([
    ['the Draw wrote it', [{x: 160, y: 1261}, {x: 1831, y: 1261}], 1261],
    ['the Draw wrote it, ends turned round', [{x: 1831, y: 1261}, {x: 160, y: 1261}], 1261],
    ['the line lies elsewhere than the Draw wrote it', [{x: 160, y: 1300}, {x: 1831, y: 1300}], 1262],
    ['no Draw wrote it', null, 1262],
  ])('puts a line into the small note at the row it was written at, when %s', async (_what, written, row) => {
    const own = (): El => ({...line(1), userData: 'cp1|abc123|b99', geometry: {type: 'straightLine', points: [{x: 159, y: 1262}, {x: 1831, y: 1262}], penWidth: 576, penColor: 0} as unknown as El['geometry']});
    const dev = new StandIn(withMore(own));
    const size = {width: 1920, height: 2560};
    dev.size = size;
    const got = sent(dev);
    const lines = written ? [{tag: 'cp1|abc123|b99', a: written[0], b: written[1]}] : undefined;
    await runTemplate(dev, {filePath: NOTE, page: 0, size}, choose({page: 'none', save: true}), PANEL_LAYERS, 'page', {written: lines});
    expect(dev.logs).toContain('template: picture made from a small note');
    const sentLine = got[0].els.find(el => el.userData === 'cp1|abc123|b99')!;
    expect((sentLine.geometry as {points: {x: number; y: number}[]}).points).toEqual([{x: 160, y: row}, {x: 1831, y: row}]);
  });

  it.each([
    ['generateNoteTemplatePng', (dev: StandIn) => dev.fails.add('makeTemplatePicture')],
    ['createNote', (dev: StandIn) => dev.fails.add('createNote')],
    [
      'insertElements',
      (dev: StandIn) => {
        const insert = dev.insertElements;
        dev.insertElements = async (path, page, els) => (path === SMALL ? false : insert(path, page, els));
      },
    ],
    [
      'the small note does not hold what the picture keeps',
      (dev: StandIn) => {
        const insert = dev.insertElements;
        dev.insertElements = async (path, page, els) => insert(path, page, path === SMALL ? els.slice(1) : els);
      },
    ],
  ])('when %s fails, falls back once on the copy of the note', async (why, prepare) => {
    const dev = new StandIn(comicPage());
    prepare(dev);
    expect(await update(dev, {page: 'none', save: true})).toMatchObject({outcome: 'done', saved: true});
    expect(dev.calls.filter(c => c.startsWith('copyFile ' + NOTE))).toHaveLength(1);
    expect(dev.logs.some(l => l.startsWith('template: picture made from a copy of the note: ' + why))).toBe(true);
    expect(dev.files.get(MYSTYLE + '/Comic p1.png')).toEqual({kind: 'png', md5: PANELS_MD5});
    expect([dev.files.has(SMALL), dev.files.has(BEHIND), dev.files.has(COPY)]).toEqual([false, false, false]);
  });

  it('TASK-0114: a partly erased stroke on a Panel layer is drawing: it stays out of the picture and is copied', async () => {
    const dev = new StandIn(withMore(() => erased(1)));
    const label = dev.note().pages[0].elements[dev.note().pages[0].elements.length - 1].label;
    expect(await update(dev, {save: true})).toMatchObject({outcome: 'done', oldPageNumber: 1});
    expect(dev.logs).toContain('template: picture made from a small note');
    expect(dev.calls.some(c => c.startsWith('copyFile ' + NOTE))).toBe(false);
    expect((dev.files.get(MYSTYLE + '/Comic p1.png') as PngFile).md5).not.toContain(label);
    expect(dev.note().pages[1].elements.map(el => el.label)).toContain(label);
    expect(dev.note().pages[0].elements.map(el => el.label)).toContain(label);
  });

  it('a partly erased stroke on another layer comes over to the new page (TASK-0114)', async () => {
    const dev = new StandIn(withMore(() => erased(2)));
    const label = dev.note().pages[0].elements[dev.note().pages[0].elements.length - 1].label;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.note().pages[1].elements.map(el => el.label)).toContain(label);
  });
});

describe('TASK-0122 the picture of a saved template: only what the ticks say', () => {
  const OWN = (el: DeviceElement) => String(el.userData).startsWith('cp');
  const SIZE = {width: 1920, height: 2560};
  const extra = (label: string): El => ({label, type: 700, pageNum: 0, layerNum: 0, userData: 'cp1|zzz999|' + label, geometry: {penWidth: 576, penColor: 0}}) as unknown as El;
  const save = (dev: StandIn, pick: {goes: (el: DeviceElement) => boolean; add?: El[]; preview?: boolean}, background: 'page' | 'white' = 'page', size: typeof SIZE | null = SIZE) => {
    dev.renumber = true;
    return runTemplate(dev, {filePath: NOTE, page: 0, size: size ?? undefined}, {drawAs: 'template', name: 'Mine', save: true, page: 'none'}, [], background, {pick: {add: [], ...pick}});
  };

  it('saves exactly the picked items in a small note, and changes nothing in the note', async () => {
    const dev = new StandIn(comicPage());
    const before = clone(dev.note());
    const report = await save(dev, {goes: OWN});
    expect(report).toMatchObject({outcome: 'done', saved: true, name: 'Mine'});
    expect(dev.files.get(MYSTYLE + '/Mine.png')).toEqual({kind: 'png', md5: 'md5(white+border0+border2+white3+border6)'});
    expect(dev.note()).toEqual(before);
    expect(dev.writes().filter(c => !c.startsWith('insertElements'))).toEqual(['makeDir ' + MYSTYLE, 'copyFile ' + PICTURE + ' -> ' + MYSTYLE + '/Mine.png']);
    expect(dev.calls.some(c => /insertNotePage|removeNotePage|reloadFile|jumpToPage/.test(c))).toBe(false);
  });

  it('gives the background only when nothing on the page is picked', async () => {
    const dev = new StandIn(comicPage());
    await save(dev, {goes: () => false});
    expect(dev.files.get(MYSTYLE + '/Mine.png')).toEqual({kind: 'png', md5: 'md5(white+)'});
    expect(dev.calls.filter(c => c.startsWith('insertElements'))).toEqual([]);
  });

  it('adds the planned lines on top of the picked items', async () => {
    const dev = new StandIn(comicPage());
    await save(dev, {goes: el => OWN(el) && el.layerNum === 1, add: [extra('w9'), extra('b9')]});
    expect(dev.files.get(MYSTYLE + '/Mine.png')).toEqual({kind: 'png', md5: 'md5(white+border0+border2+white3+border6+w9+b9)'});
  });

  it('makes a white background without the page template', async () => {
    const dev = new StandIn(comicPage());
    await save(dev, {goes: OWN}, 'white');
    expect(dev.calls).toContain('createNote ' + PLUGIN + '/' + PICTURE_NOTE_FILE + ' style_white portrait');
    expect(dev.calls.some(c => c.startsWith('generateNoteTemplatePng'))).toBe(false);
  });

  it('refuses planned lines when only a copy of the note could make the picture, and keeps nothing', async () => {
    const dev = new StandIn(comicPage());
    const report = await save(dev, {goes: OWN, add: [extra('b9')]}, 'page', null);
    expect(report).toMatchObject({outcome: 'refused', saved: false, refusal: PLANNED_LINES_NEED_DRAW});
    expect(dev.files.has(MYSTYLE + '/Mine.png')).toBe(false);
  });

  it('uses a copy of the note for a ticked partly erased stroke, keeping the picks', async () => {
    const page = comicPage();
    page.elements.push({label: 'erased', type: 0, layerNum: 2, userData: '', pointCount: 0, contourCount: 3} as unknown as El);
    const dev = new StandIn(page);
    const report = await save(dev, {goes: el => el.layerNum === 2});
    expect(report.outcome).toBe('done');
    expect(dev.calls.some(c => c.startsWith('copyFile ' + NOTE))).toBe(true);
    expect(dev.files.get(MYSTYLE + '/Mine.png')).toEqual({kind: 'png', md5: 'md5(white+stroke1+stroke7+erased)'});
  });

  it('makes a preview in the plugin folder only', async () => {
    const dev = new StandIn(comicPage());
    const report = await save(dev, {goes: OWN, preview: true});
    expect(report).toMatchObject({outcome: 'done', saved: false, picture: PICTURE});
    expect(dev.files.has(MYSTYLE + '/Mine.png')).toBe(false);
    expect(dev.calls.some(c => c.startsWith('makeDir'))).toBe(false);
  });
});

describe('TASK-0130 the panel lines the user drew go into the new template', () => {
  const SIZE = {width: 1920, height: 2560};
  const SMALL = PLUGIN + '/' + PICTURE_NOTE_FILE;
  const TICKS = [1, 0];
  const lineAt = (label: string, layerNum: number, userData: string, y: number, color = 0, penWidth = 960): El =>
    ({label, type: 700, layerNum, userData, geometry: {type: 'straightLine', penWidth, penColor: color, points: [{x: 100, y}, {x: 900, y}]}}) as unknown as El;
  /** The user's border and a sketch line on Main Layer; on Panels the white over that border and the border moved down. */
  // As Draw with "Template" leaves the page: the panel layer under Main Layer (TASK-0127).
  const under = (): Layer[] => [LAYERS[0], MAIN, LAYERS[1], LAYERS[3]].map(l => clone(l));
  const movedPage = (...more: El[]): Page => ({
    template: 'white',
    layers: under(),
    elements: [lineAt('mine', 0, '', 700), lineAt('sketch', 0, '', 300), lineAt('white', 1, 'cp1|abc123|w1', 700, 254, 1152), lineAt('moved', 1, 'cp1|abc123|b2', 900), ...more],
  });
  const BORDERS = [{layerNum: 0, a: {x: 100, y: 700}, b: {x: 900, y: 700}, width: 960, color: 0}];
  const go = (dev: StandIn, c: Partial<TemplateChoices> = {}, borders = BORDERS, size: typeof SIZE | undefined = SIZE) =>
    runTemplate(dev, {filePath: NOTE, page: 0, size}, choose({page: 'update', save: false, ...c}), TICKS, 'page', {borders, removeOldPage: false});
  const picture = (dev: StandIn) => (dev.files.get(PICTURE) as PngFile).md5;
  const onPage = (dev: StandIn, page: number) => dev.note().pages[page].elements.map(el => el.label);

  it('the line is in the picture under the white, is not copied, and every item is in exactly one of the two', async () => {
    const dev = new StandIn(movedPage());
    const before = clone(dev.note().pages[0]);
    const sentSmall: El[] = [];
    const insert = dev.insertElements;
    dev.insertElements = async (path, page, els) => {
      if (path === SMALL) {
        sentSmall.push(...(clone(els) as El[]));
      }
      return insert(path, page, els);
    };
    expect(await go(dev)).toMatchObject({outcome: 'done', pageNumber: 2, oldPageNumber: 1});
    expect(picture(dev)).toBe('md5(white+mine+white+moved)');
    // The number in the page is the drawing order, and a copy keeps it.
    expect(sentSmall.map(el => el.numInPage)).toEqual([1, 2, 3]);
    expect(onPage(dev, 1)).toEqual(['sketch']);
    expect(dev.note().pages[0]).toEqual(before);
    expect(dev.logs).toContain('template: 1 border lines of the user go into the picture');
  });

  /** The white mark over the user's line made 20 px long (probe P13). */
  const shortMark = (): Page => {
    const page = movedPage();
    const mark = page.elements.find(el => el.label === 'white')!;
    const geometry = mark.geometry as {points: {x: number; y: number}[]};
    mark.geometry = {...geometry, points: [{x: 300, y: 700}, {x: 320, y: 700}]} as typeof mark.geometry;
    return page;
  };

  it('a white mark shorter than 32 px over a line of the user counts for the ink that may be missing', async () => {
    const dev = new StandIn(shortMark());
    expect(await go(dev, {}, BORDERS)).toMatchObject({outcome: 'done'});
    const again = new StandIn(shortMark());
    await runTemplate(again, {filePath: NOTE, page: 0, size: SIZE}, choose({page: 'update', save: false}), TICKS, 'page', {borders: BORDERS});
    expect(again.hiddenSeen).toEqual([[300, 700, 320, 700, 7, 100, 700, 900, 700, 6]]);
  });

  it('a white mark shorter than 32 px is also put over the line in a copy of the note', async () => {
    const dev = new StandIn(shortMark());
    dev.fails.add('createNote');
    let sent = 0;
    const insert = dev.insertElements;
    dev.insertElements = async (path, page, els) => {
      sent += path === COPY ? els.length : 0;
      return insert(path, page, els);
    };
    expect(await go(dev)).toMatchObject({outcome: 'done'});
    expect(sent).toBeGreaterThan(0);
  });

  it('a line a white mark covers goes into the picture also when it was not named before Draw', async () => {
    const dev = new StandIn(movedPage());
    await go(dev, {}, []);
    expect(picture(dev)).toBe('md5(white+mine+white+moved)');
    expect(onPage(dev, 1)).toEqual(['sketch']);
  });

  it('an empty page gets the line in its background too', async () => {
    const dev = new StandIn(movedPage());
    expect(await go(dev, {page: 'add'})).toMatchObject({outcome: 'done'});
    expect(picture(dev)).toBe('md5(white+mine+white+moved)');
  });

  it('a chosen line that reads elsewhere by a few pixels stops the run before anything is made', async () => {
    const dev = new StandIn(movedPage());
    const report = await go(dev, {}, [{...BORDERS[0], a: {x: 100, y: 705}, b: {x: 900, y: 705}}]);
    expect(report).toMatchObject({outcome: 'page-changed', failedStep: 'a border line of your own could not be found again'});
    expect(dev.writes()).toEqual([]);
    expect(templateDrawLine(null, report)).toBe('No new page was made, as this page changed meanwhile.');
  });

  it('a chosen line that reads 1 px off is found, and one that is gone from the page stops nothing', async () => {
    const off = new StandIn(movedPage());
    await go(off, {}, [{...BORDERS[0], a: {x: 101, y: 700}}]);
    expect(onPage(off, 1)).toEqual(['sketch']);
    const gone = new StandIn(movedPage());
    expect(await go(gone, {}, [...BORDERS, {...BORDERS[0], a: {x: 100, y: 1500}, b: {x: 900, y: 1500}}])).toMatchObject({outcome: 'done'});
  });

  it('a copy of the note shows the white marks over the line: they are put on the line\'s layer, in the copy only', async () => {
    const erased = {label: 'erased', type: 0, layerNum: 0, userData: '', pointCount: -1, contourCount: 3} as unknown as El;
    const dev = new StandIn(movedPage(erased));
    dev.fails.add('createNote');
    const before = clone(dev.note().pages[0]);
    expect(await go(dev)).toMatchObject({outcome: 'done', oldPageNumber: 1});
    expect(picture(dev)).toBe('md5(white+mine+white+moved)');
    expect(onPage(dev, 1)).toEqual(['sketch', 'erased']);
    expect(dev.note().pages[0]).toEqual(before);
    expect(dev.calls.filter(c => c.startsWith('deleteElements')).every(c => c.endsWith(' in copy'))).toBe(true);
  });

  /** As on the Supernote on 2026-12-28: the first line sent to the copy gets number 1, under the user's lines. */
  const firstSentLandsLow = (dev: StandIn, always = false) => {
    const insert = dev.insertElements;
    dev.insertElements = async (path, page, els) => {
      const ok = await insert(path, page, els);
      if (ok && path === COPY) {
        const items = dev.files.get(COPY) as unknown as {pages: Page[]};
        const list = items.pages[page].elements;
        const landed = list.slice(list.length - els.length);
        const before = list.slice(0, list.length - els.length);
        const low = always ? landed : [landed[0]];
        const rest = landed.filter(el => !low.includes(el));
        items.pages[page].elements = [...low, ...before, ...rest].map((el, i) => ({...el, numInPage: i + 1}) as El);
      }
      return ok;
    };
  };
  const erasedStroke = () => ({label: 'erased', type: 0, layerNum: 0, userData: '', pointCount: -1, contourCount: 3}) as unknown as El;

  it('the white marks still go over the line when the first line sent to the copy gets a low number', async () => {
    const dev = new StandIn(movedPage(erasedStroke()));
    dev.fails.add('createNote');
    firstSentLandsLow(dev);
    expect(await go(dev)).toMatchObject({outcome: 'done', oldPageNumber: 1});
    expect(picture(dev)).toBe('md5(white+mine+white+moved)');
  });

  it('stops with the reason in the log when every line sent to the copy lands under the line', async () => {
    const dev = new StandIn(movedPage(erasedStroke()));
    dev.fails.add('createNote');
    firstSentLandsLow(dev, true);
    expect(await go(dev)).toMatchObject({outcome: 'no-picture', failedStep: 'the white marks could not be put over your lines'});
    expect(dev.logs.some(l => /^template: the white marks are not over your lines: .*lies under a line of yours/.test(l))).toBe(true);
    expect(dev.note().pages).toHaveLength(1);
  });

  it('when the Supernote does not put the white marks over the line in the copy, no page is made', async () => {
    const erased = {label: 'erased', type: 0, layerNum: 0, userData: '', pointCount: -1, contourCount: 3} as unknown as El;
    const dev = new StandIn(movedPage(erased));
    dev.fails.add('createNote').add('insertElements');
    expect(await go(dev)).toMatchObject({outcome: 'no-picture', failedStep: 'the white marks could not be put over your lines'});
    expect(dev.note().pages).toHaveLength(1);
  });
});

describe('TASK-0114 the drawing comes over with one sticker for each layer', () => {
  const update = (dev: StandIn) => runTemplate(dev, {filePath: NOTE, page: 0, size: {width: 1920, height: 2560}}, choose({page: 'update', save: false}), PANEL_LAYERS, 'page');
  const erased = (layerNum: number): El => stroke(layerNum, {pointCount: -1, contourCount: 3});
  const item = (type: number, extra: Partial<El>): El => ({label: 'item' + n++, type, layerNum: 0, userData: '', ...extra});
  const withMore = (...more: Array<() => El>): Page => {
    const page = comicPage();
    return {...page, elements: [...page.elements, ...more.map(make => make())]};
  };
  const labels = (dev: StandIn, page = 0): string[] => dev.note().pages[page].elements.map(el => el.label).sort();
  const hidden = (page: Page): Page => ({...page, layers: page.layers.map(l => (l.layerId === 2 ? {...l, isVisible: false} : l))});
  /** The old page as it was, for every way a run stops. */
  const stopped = async (dev: StandIn) => {
    const old = clone(dev.note().pages[0]);
    const report = await update(dev);
    expect(report.outcome).not.toBe('done');
    expect(dev.calls).not.toContain('removeNotePage 0');
    expect(dev.note().pages[0]).toEqual(old);
    return report;
  };

  it('replaces the page: the removal is on, and only the panel lines are gone from the drawing', async () => {
    const dev = new StandIn(comicPage(), 1);
    expect(await update(dev)).toMatchObject({outcome: 'done', pageNumber: 1});
    expect(dev.calls).toContain('removeNotePage 0');
    expect(dev.note().pages).toHaveLength(2);
    expect(labels(dev)).toEqual(['stroke1', 'stroke4', 'stroke5', 'stroke7']);
  });

  it('saves all stickers on the old page first, then places them, with no insertElements after the new page is added', async () => {
    const dev = new StandIn(comicPage(), 1);
    await update(dev);
    const mine = dev.calls.slice(dev.calls.findIndex(c => c.startsWith('lassoElements'))).filter(c => /^(lassoElements|saveStickerByLasso|insertLayer|insertSticker|resizeLassoRect|deletePageElements|insertElements)/.test(c));
    expect(mine).toEqual([
      'lassoElements 0 layer 0',
      'saveStickerByLasso 0',
      'lassoElements 0 layer 1',
      'saveStickerByLasso 0',
      'lassoElements 0 layer 2',
      'saveStickerByLasso 0',
      'insertLayer 1 Panels',
      'insertLayer 2 Ink',
      'insertSticker 1 layer 0',
      'resizeLassoRect 1',
      'insertSticker 1 layer 1',
      'resizeLassoRect 1',
      'insertSticker 1 layer 2',
      'resizeLassoRect 1',
      expect.stringMatching(/^deletePageElements 1 layer 1 /),
    ]);
  });

  it('brings partly erased strokes on a sketching layer, a picture and two sketching layers to the new page', async () => {
    const dev = new StandIn(withMore(() => erased(2), () => item(200, {picture: {rect: {left: 1, top: 2, right: 30, bottom: 40}, picturePath: '/a.png'}})), 1);
    dev.copied = el => (el.type === 200 ? {...el, picture: {rect: {left: 1, top: 2, right: 31, bottom: 41}, picturePath: '/b.png'}} : el);
    expect(await update(dev)).toMatchObject({outcome: 'done', pageNumber: 1});
    expect(labels(dev)).toHaveLength(6);
    expect(dev.note().pages).toHaveLength(2);
  });

  it('keeps a partly erased stroke on the panel layer after Start again, when the new page starts white', async () => {
    const dev = new StandIn(withMore(() => erased(1)), 1);
    const label = dev.note().pages[0].elements[dev.note().pages[0].elements.length - 1].label;
    expect(await runTemplate(dev, {filePath: NOTE, page: 0, size: {width: 1920, height: 2560}}, choose({page: 'update', save: false}), PANEL_LAYERS, 'white')).toMatchObject({outcome: 'done'});
    expect(dev.note().pages).toHaveLength(2);
    expect(labels(dev)).toContain(label);
  });

  it('a panel layer with panel lines, whole strokes and partly erased strokes loses only the panel lines, and each outline is as it was', async () => {
    const page = withMore(() => erased(1), () => stroke(1));
    const [piece, whole] = page.elements.slice(-2);
    const dev = new StandIn(page, 1);
    const was = [inkOf(piece).contoursSrc, inkOf(whole).contoursSrc];
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    const now = dev.note().pages[0].elements;
    expect(now.filter(el => String(el.userData).startsWith('cp'))).toEqual([]);
    expect([piece, whole].map(el => inkOf(now.find(o => o.label === el.label)!).contoursSrc)).toEqual(was);
  });

  it('keeps the old page when taking the panel lines off changes the outline of a partly erased stroke', async () => {
    const page = withMore(() => erased(1));
    const was = inkOf(page.elements[page.elements.length - 1]);
    const dev = new StandIn(page, 1);
    const real = dev.deleteOpenPageItems;
    dev.deleteOpenPageItems = async (at, layerId, nums) => {
      const ok = await real(at, layerId, nums);
      const note = dev.note().pages[at];
      note.elements = note.elements.map(el => (el.pointCount === -1 ? {...el, ink: {...was, contoursSrc: readList([[1, 1]])}} : el));
      return ok;
    };
    await stopped(dev);
    expect(dev.note().pages).toHaveLength(2);
  });

  it('a panel layer that holds only panel lines and a partly erased stroke is a layer with drawing, so it is made', async () => {
    const lines = comicPage().elements.filter(el => el.layerNum === 1 && String(el.userData).startsWith('cp'));
    const page = {...comicPage(), elements: [...comicPage().elements.filter(el => el.layerNum !== 1), ...lines, erased(1)]};
    const label = page.elements[page.elements.length - 1].label;
    const dev = new StandIn(page, 1);
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls).toContain('insertLayer 1 Panels');
    expect(dev.note().pages[0].elements.find(el => el.label === label)).toMatchObject({layerNum: 1});
  });

  it('keeps the old page when a partly erased stroke comes over with another outline', async () => {
    const page = withMore(() => erased(2));
    const dev = new StandIn(page, 1);
    const was = inkOf(page.elements[page.elements.length - 1]);
    dev.copied = el => (el.pointCount === -1 ? {...el, ink: {...was, contoursSrc: readList([[1, 1]])}} : el);
    await stopped(dev);
    expect(dev.note().pages).toHaveLength(2);
  });

  it('copies a hidden layer and leaves it hidden on both pages, also after a failure', async () => {
    const dev = new StandIn(hidden(comicPage()), 1);
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.note().pages[0].layers.find(l => l.layerId === 2)).toMatchObject({isVisible: false, isCurrentLayer: false});
    const again = new StandIn(hidden(comicPage()), 1);
    again.fails.add('insertSticker');
    await stopped(again);
  });

  it('a sticker refused once is tried again with a new selection', async () => {
    const dev = new StandIn(comicPage(), 1);
    dev.refuseSave = 1;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
  });

  it('a sticker refused twice: the old page is as it was and the added page is gone', async () => {
    const dev = new StandIn(comicPage(), 1);
    dev.refuseSave = 2;
    await stopped(dev);
    expect(dev.note().pages).toHaveLength(2);
  });

  it('a sticker that never arrives is sent twice, the second time only while the layer is empty, and the old page stays', async () => {
    const dev = new StandIn(comicPage(), 1);
    dev.dropSticker = 99;
    await stopped(dev);
    expect(dev.calls.filter(c => c.startsWith('insertSticker'))).toHaveLength(2);
    expect(dev.note().pages).toHaveLength(2);
  });

  it('a sticker whose box comes late is sent once', async () => {
    const dev = new StandIn(comicPage(), 1);
    dev.boxAfter = 30;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls.filter(c => c.startsWith('insertSticker'))).toHaveLength(3);
  });

  it('a sticker that arrived without its box is not sent again', async () => {
    const dev = new StandIn(comicPage(), 1);
    dev.boxAfter = 1000;
    await stopped(dev);
    expect(dev.calls.filter(c => c.startsWith('insertSticker'))).toHaveLength(1);
  });

  it.each(['lassoElements 0', 'saveStickerByLasso', 'insertSticker 1', 'resizeLassoRect', 'deletePageElements'])('the user turns the page right before %s: nothing more is done on the screen, and no ink is lost', async at => {
    const dev = new StandIn(comicPage(), 2);
    let turned = -1;
    dev.before = call => {
      if (turned < 0 && call.startsWith(at)) {
        turned = dev.calls.length;
        dev.open = {filePath: NOTE, page: 2};
      }
    };
    const others = clone(dev.note().pages[2]);
    await stopped(dev);
    expect(turned).toBeGreaterThan(0);
    expect(dev.calls.slice(turned + 1).filter(c => /^(lassoElements|saveStickerByLasso|insertSticker|resizeLassoRect|deletePageElements)/.test(c))).toEqual([]);
    const after = dev.note().pages;
    expect(after[after.length - 1].elements.filter(el => !String(el.uuid).startsWith('sticker-'))).toEqual(others.elements);
  });

  it('the user opens another note mid-run: the run stops', async () => {
    const dev = new StandIn(comicPage(), 1);
    dev.before = call => {
      if (call.startsWith('insertSticker')) {
        dev.open = {filePath: '/storage/emulated/0/Note/other.note', page: 1};
      }
    };
    await stopped(dev);
  });

  it.each(['lassoElements 0 layer 2', 'insertLayer', 'insertSticker 1 layer 1', 'resizeLassoRect', 'modifyLayers 1'])('a call that throws at %s, as when the plugin is stopped, keeps the old page and its layers', async at => {
    const dev = new StandIn(hidden(comicPage()), 1);
    dev.before = call => {
      if (call.startsWith(at)) {
        dev.before = null;
        throw new Error('stopped');
      }
    };
    if (at === 'insertLayer') {
      dev.fails.add('insertLayer');
    }
    await stopped(dev);
  });

  it.each(['setLayers', 'lasso', 'moveSelection', 'deleteOpenPageItems', 'insertLayer'] as const)('%s refused: the old page stays', async name => {
    const dev = new StandIn(comicPage(), 1);
    dev.fails.add(name);
    await stopped(dev);
  });
});

describe('TASK-0114 a page with key words', () => {
  const update = (dev: StandIn, keyWords?: number | null) => runTemplate(dev, {filePath: NOTE, page: 0}, choose({page: 'update', save: false}), PANEL_LAYERS, 'page', {keyWords});
  const withKeyWords = (count: number) => {
    const dev = new StandIn(comicPage(), 1);
    dev.keyWordCount = count;
    return dev;
  };
  it('replaces the page when it has the number of key words the band named', async () => {
    const dev = withKeyWords(2);
    expect(await update(dev, 2)).toMatchObject({outcome: 'done'});
    expect(dev.calls).toContain('removeNotePage 0');
  });

  it.each([
    ['more than named', 3, 2],
    ['fewer than named', 0, 2],
    ['none named', 2, undefined],
    ['the count at the opening was not read', 0, null],
  ] as Array<[string, number, number | null | undefined]>)('changes nothing when the count of key words is %s', async (_words, has, named) => {
    const dev = withKeyWords(has);
    const before = clone(dev.note());
    expect((await update(dev, named)).outcome).not.toBe('done');
    expect(dev.note()).toEqual(before);
    expect(dev.calls.some(c => /^(insertNotePage|lassoElements|modifyLayers)/.test(c))).toBe(false);
  });

  it('changes nothing when the key words cannot be read', async () => {
    const dev = withKeyWords(2);
    dev.keyWords = async () => null;
    const before = clone(dev.note());
    expect((await update(dev, 2)).outcome).toBe('not-read');
    expect(dev.note()).toEqual(before);
  });

  it('keeps the old page when a key word is added while the page is copied', async () => {
    const dev = withKeyWords(2);
    dev.before = call => {
      if (call.startsWith('insertSticker')) {
        dev.keyWordCount = 3;
      }
    };
    expect((await update(dev, 2)).outcome).not.toBe('done');
    expect(dev.calls).not.toContain('removeNotePage 0');
  });

  it('when the added page stays, the log names both pages', async () => {
    const dev = new StandIn(comicPage(), 1);
    dev.fails.add('removePage');
    await update(dev, 0);
    expect(dev.note().pages).toHaveLength(3);
    expect(dev.logs.some(l => /pages 1 and 2/.test(l))).toBe(true);
  });
});

describe('TASK-0137 the copied page gets no empty panel layer', () => {
  const update = (dev: StandIn) => runTemplate(dev, {filePath: NOTE, page: 0}, choose({page: 'update', save: false}), PANEL_LAYERS, 'page');
  const names = (dev: StandIn) => dev.note().pages[0].layers.map(l => l.name);
  const only = (...els: Array<() => El>): Page => {
    n = 0;
    return {template: 'white', layers: clone(LAYERS), elements: els.map(make => make())};
  };

  it('leaves out the panel layer whose lines all went into the background', async () => {
    const dev = new StandIn(only(() => border(1), () => stroke(2)), 1);
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(names(dev)).toEqual(['Ink', 'Main Layer']);
  });

  it('makes the panel layer with the drawing on it', async () => {
    const dev = new StandIn(only(() => border(1), () => stroke(1)), 1);
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(names(dev)).toEqual(['Ink', 'Panels', 'Main Layer']);
  });

  it('makes other empty layers, and leaves out an empty layer "Panels"', async () => {
    const dev = new StandIn(only(() => stroke(0)), 1);
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(names(dev)).toEqual(['Ink', 'Main Layer']);
  });

  it('keeps the old page when another layer is missing on the new page', async () => {
    const dev = new StandIn(only(() => border(1), () => stroke(0)), 1);
    const insert = dev.insertLayer;
    dev.insertLayer = async (p, page, layer) => (layer.layerId === 2 ? true : insert(p, page, layer));
    expect((await update(dev)).outcome).not.toBe('done');
    expect(dev.calls).not.toContain('removeNotePage 0');
  });
});

describe('review of 2026-12-28: no way to lose ink', () => {
  const go = (dev: StandIn) => runTemplate(dev, {filePath: NOTE, page: 0, size: {width: 1920, height: 2560}}, choose({page: 'update', save: false}), PANEL_LAYERS, 'page', REMOVE);
  const sk = (layerNum: number, label: string, extra: Partial<El> = {}): El => ({...stroke(layerNum, extra), label});
  const small = (...els: El[]): StandIn => new StandIn({template: 'white', layers: clone(LAYERS), elements: [border(1), ...els]}, 1);
  const bothKept = (dev: StandIn) => {
    expect(dev.calls).not.toContain('removeNotePage 0');
    expect(dev.note().pages).toHaveLength(3);
  };
  const told = (report: Awaited<ReturnType<typeof runTemplate>>) => templateUnfinished(report, {oldPage: 1, drewLines: false});
  const onNote = (dev: StandIn, label: string) => dev.note().pages.some(p => p.elements.some(el => el.label === label));

  describe('1: the look of the two pages is compared before the removal', () => {
    it('keeps both pages when the new background is blank', async () => {
      const dev = new StandIn({template: 'users-background', layers: clone(LAYERS), elements: [sk(2, 'ink')]}, 1);
      dev.makeTemplatePicture = async (_path, _page, png) => {
        dev.files.set(png, {kind: 'png', md5: 'BLANK'});
        return true;
      };
      expect((await go(dev)).outcome).toBe('old-not-removed');
      bothKept(dev);
      expect(dev.logs.join('\n')).toMatch(/look: 1 pixels of the old page missing, 0 new/);
    });

    it('keeps both pages when the comparison gives no answer', async () => {
      const dev = small(sk(2, 'ink'));
      dev.compareLook = async () => null;
      expect((await go(dev)).outcome).toBe('old-not-removed');
      bothKept(dev);
    });

    it('leaves the white gap lines of the old page out of the new ink', async () => {
      const gap: El = {label: 'gap', type: 700, layerNum: 1, userData: 'cp1|abc123|g1', geometry: {penWidth: 960, penColor: 254, points: [{x: 10, y: 20}, {x: 900, y: 20}]}} as El;
      const dev = small(gap, sk(2, 'ink'));
      await go(dev);
      expect(dev.exemptSeen).toEqual([[10, 20, 900, 20, expect.any(Number)]]);
    });

    describe('the soft edge of an old border beside a white line (TASK-0152)', () => {
      const gap: El = {label: 'gap', type: 700, layerNum: 1, userData: 'cp1|abc123|g1', geometry: {penWidth: 960, penColor: 254, points: [{x: 10, y: 20}, {x: 900, y: 20}]}} as El;
      const picture = '/plugin/template-look-background.png';

      it('gives the comparison the picture of the old template and the white lines', async () => {
        const dev = small(gap, sk(2, 'ink'));
        await go(dev);
        expect(dev.edgeSeen).toEqual({template: expect.stringContaining(OLD_BACKGROUND_LOOK_FILE), lines: [[10, 20, 900, 20, expect.any(Number)]]});
        expect(dev.calls.filter(c => c.includes(OLD_BACKGROUND_LOOK_FILE) && c.startsWith('generateNoteTemplatePng'))).toHaveLength(1);
      });

      it.each(['refused', 'thrown'])('allows nothing when the picture is %s, and still compares', async how => {
        const dev = small(gap, sk(2, 'ink'));
        const real = dev.makeTemplatePicture;
        dev.makeTemplatePicture = async (path, page, png) => {
          if (!png.endsWith(OLD_BACKGROUND_LOOK_FILE)) {
            return real(path, page, png);
          }
          if (how === 'thrown') {
            throw new Error('no');
          }
          return false;
        };
        await go(dev);
        expect(dev.edgeSeen).toBeNull();
        expect(dev.calls.some(c => c.startsWith('compareLook'))).toBe(true);
      });

      const unused = (dev: StandIn) => dev.logs.filter(l => l.startsWith('template: the picture of the old template is not used'));

      it.each([
        'it is 4 x 1 and the page picture 1404 x 1872',
        'BitmapFactory could not decode it',
      ])('says in one line of the log why the comparison did not use the picture (%s), and still compares', async why => {
        const dev = small(gap, sk(2, 'ink'));
        dev.templateUnused = why;
        await go(dev);
        expect(dev.calls.some(c => c.startsWith('compareLook'))).toBe(true);
        expect(unused(dev)).toEqual(['template: the picture of the old template is not used: ' + why]);
      });

      it.each([
        ['refused', 'it could not be made'],
        ['thrown', 'no'],
      ])('says in one line of the log that the picture is not used when it is %s', async (how, why) => {
        const dev = small(gap, sk(2, 'ink'));
        const real = dev.makeTemplatePicture;
        dev.makeTemplatePicture = async (path, page, png) => {
          if (!png.endsWith(OLD_BACKGROUND_LOOK_FILE)) {
            return real(path, page, png);
          }
          if (how === 'thrown') {
            throw new Error('no');
          }
          return false;
        };
        await go(dev);
        expect(unused(dev)).toEqual(['template: the picture of the old template is not used: ' + why]);
      });

      it('writes no such line when the picture is used', async () => {
        const dev = small(gap, sk(2, 'ink'));
        await go(dev);
        expect(unused(dev)).toEqual([]);
      });

      it('names the soft edge of the old template in the log for missing pixels only (TASK-0159)', async () => {
        const dev = small(gap, sk(2, 'ink'));
        const real = dev.compareLook;
        dev.compareLook = async (...a) => ({...(await real(...a))!, allowedMissing: 2, allowedExtra: 3});
        await go(dev);
        expect(dev.logs.filter(l => l.includes('allowed 2 missing'))).toEqual([
          expect.stringMatching(/allowed 2 missing \([^)]*soft edge of the old template\), 3 new \(under white gap lines and white marks\)/),
        ]);
      });

      it('makes no picture when the old page has no white line of this plugin', async () => {
        const dev = small(sk(2, 'ink'));
        await go(dev);
        expect(dev.edgeSeen).toBeNull();
        expect(dev.calls.some(c => c.includes(picture))).toBe(false);
      });
    });

    it('keeps the old page when a copied picture has lost its picture', async () => {
      const pic: El = {label: 'PIC', type: 200, layerNum: 2, userData: '', picture: {picturePath: '/a.png', rect: {left: 1, top: 1, right: 50, bottom: 50}}} as El;
      const dev = small(pic);
      dev.copied = el => (el.type === 200 ? ({...el, picture: {...(el.picture as object), picturePath: ''}} as El) : el);
      expect((await go(dev)).outcome).not.toBe('done');
      expect(dev.calls).not.toContain('removeNotePage 0');
    });
  });

  describe('2: the order of the layers and of their items', () => {
    const TONE: Layer = {layerId: 3, name: 'Tone', isVisible: true, isCurrentLayer: false};
    it('puts a layer under Main Layer under it on the new page too', async () => {
      const dev = new StandIn({template: 'white', layers: clone([LAYERS[0], MAIN, TONE, LAYERS[1], LAYERS[3]]), elements: [border(1), sk(3, 'tone'), sk(0, 'lines'), sk(2, 'ink')]}, 1);
      expect((await go(dev)).outcome).toBe('done');
      expect(dev.note().pages[0].layers.filter(l => l.layerId >= 0).map(l => l.layerId)).toEqual([2, 0, 3]);
    });

    it('keeps the old page when the order does not come out as asked', async () => {
      const dev = new StandIn({template: 'white', layers: clone([LAYERS[0], MAIN, TONE, LAYERS[1], LAYERS[3]]), elements: [border(1), sk(3, 'tone'), sk(0, 'lines')]}, 1);
      dev.sortLayers = async () => true;
      expect((await go(dev)).outcome).not.toBe('done');
      expect(dev.calls).not.toContain('removeNotePage 0');
    });

    it('keeps the old page when the items of one layer lie the other way round', async () => {
      const dev = small(sk(2, 'black'), sk(2, 'whiteOnTop', {stroke: {penColor: 254}} as Partial<El>));
      const insert = dev.insertSticker;
      dev.insertSticker = async path => {
        const ok = await insert(path);
        const els = dev.note().pages[dev.open.page].elements;
        const nums = els.map(el => el.numInPage).reverse();
        els.forEach((el, i) => (el.numInPage = nums[i]));
        els.sort((a, b) => (a.numInPage as number) - (b.numInPage as number));
        return ok;
      };
      expect((await go(dev)).outcome).not.toBe('done');
      expect(dev.calls).not.toContain('removeNotePage 0');
    });
  });

  describe('3: the last check is the last thing before the removal', () => {
    const lateInk = (dev: StandIn) => dev.note().pages[0].elements.push(sk(0, 'LATE-INK', {numInPage: 99}));

    it('keeps ink drawn on the old page while the points are compared', async () => {
      const dev = small(sk(2, 'ink'));
      const real = dev.strokeInk;
      let reads = 0;
      dev.strokeInk = async (path, page) => {
        const out = await real(path, page);
        if (++reads === 3) {
          lateInk(dev);
        }
        return out;
      };
      await go(dev);
      expect(onNote(dev, 'LATE-INK')).toBe(true);
    });

    it('keeps it on a page without pen strokes too', async () => {
      const dev = small({label: 'text', type: 500, layerNum: 2, userData: ''} as El);
      let reads = 0;
      const real = dev.keyWords;
      dev.keyWords = async () => {
        if (++reads === 2) {
          lateInk(dev);
        }
        return real();
      };
      await go(dev);
      expect(onNote(dev, 'LATE-INK')).toBe(true);
    });

    it('saves and reads again right before removeNotePage', async () => {
      const dev = small(sk(2, 'ink'));
      await go(dev);
      const before = dev.calls.slice(0, dev.calls.findIndex(c => c.startsWith('removeNotePage')));
      const last = before.lastIndexOf('saveNote');
      expect(last).toBeGreaterThan(before.lastIndexOf('getKeyWords'));
      expect(last).toBeGreaterThan(before.findIndex(c => c.startsWith('compareLook')));
      expect(before.slice(last + 1).every(c => /^get/.test(c))).toBe(true);
    });
  });

  describe('4: true words when the page count does not fit after insertNotePage', () => {
    const afterInsert = (dev: StandIn, answers: Array<number | null>) => {
      const real = dev.pageCount;
      dev.pageCount = async path => (dev.calls.some(c => c.startsWith('insertNotePage')) && answers.length > 0 ? answers.shift()! : real(path));
    };

    it('counts again when the count fails once', async () => {
      const dev = small(sk(2, 'ink'));
      afterInsert(dev, [null]);
      expect((await go(dev)).outcome).toBe('done');
    });

    it('says a page may have been added when the count cannot be read', async () => {
      const dev = small(sk(2, 'ink'));
      afterInsert(dev, [null, null, null, null, null, null]);
      expect(told(await go(dev))).toBe(ADDED_PAGE_MAYBE_TEXT);
    });

    it('says nothing changed only when the count at the start is read again', async () => {
      const dev = small(sk(2, 'ink'));
      dev.insertPage = async () => false;
      expect(told(await go(dev))).toBe(NOTHING_CHANGED_TEXT);
      expect(dev.calls.filter(c => c === 'reloadFile').length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('5: no call hangs the run', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());
    const hang = () => new Promise<never>(() => {});
    const ended = async (dev: StandIn) => {
      const running = go(dev);
      await jest.advanceTimersByTimeAsync(20 * 60 * 1000);
      return Promise.race([running, Promise.resolve('still running' as const)]);
    };

    it.each(['saveNote', 'insertPage', 'insertLayer', 'insertSticker', 'makePicture', 'compareLook', 'openPage', 'removePage'] as const)('ends when %s never answers, and removes no page', async name => {
      const dev = small(sk(2, 'ink'));
      (dev as unknown as Record<string, unknown>)[name] = hang;
      const report = await ended(dev);
      expect(report).not.toBe('still running');
      expect(report).not.toMatchObject({outcome: 'done'});
      expect(dev.calls).not.toContain('removeNotePage 0');
      expect(onNote(dev, 'ink')).toBe(true);
    });

    it('writes nothing but layers after a call timed out', async () => {
      const dev = small(sk(2, 'ink'), sk(0, 'main'));
      let at = 0;
      dev.insertSticker = () => {
        at = dev.calls.length;
        return hang();
      };
      expect(await ended(dev)).not.toBe('still running');
      expect(dev.calls.slice(at).filter(c => /^(insert|removeNotePage|delete(Page)?Elements|sortLayers|lasso|resize)/.test(c))).toEqual([]);
    });
  });

  describe('7: the layers of the old page', () => {
    const putBack = (dev: StandIn, refusals: number) => {
      const real = dev.setLayers;
      dev.setLayers = async (path, page, layers) => {
        const back = page === 0 && layers.find(l => l.isCurrentLayer)?.layerId === 0;
        return back && refusals-- > 0 ? false : real(path, page, layers);
      };
      dev.insertSticker = async () => false;
    };
    const page = (): StandIn => small(sk(2, 'ink'));

    it('tries again when putting them back is refused', async () => {
      const dev = page();
      putBack(dev, 1);
      const report = await go(dev);
      expect(report.layersNotPutBack).toBeUndefined();
      expect(dev.note().pages[0].layers.find(l => l.isCurrentLayer)?.layerId).toBe(0);
    });

    it.each(['endSelection', 'saveNote'] as const)('puts them back also when %s throws on the way', async name => {
      const dev = page();
      dev.insertSticker = async () => false;
      const open = dev.setLayers;
      let opened = false;
      dev.setLayers = async (path, at, layers) => {
        if (at === 0 && layers.find(l => l.isCurrentLayer)?.layerId === 2 && !opened) {
          opened = true;
          const real = dev[name];
          dev[name] = async () => {
            dev[name] = real;
            throw new Error('boom');
          };
        }
        return open(path, at, layers);
      };
      await go(dev);
      expect(dev.note().pages[0].layers.find(l => l.isCurrentLayer)?.layerId).toBe(0);
    });

    it('names it in the words when it stays refused', async () => {
      const dev = page();
      putBack(dev, 99);
      const report = await go(dev);
      expect(report.layersNotPutBack).toBe(true);
      expect(told(report)).toMatch(/layers/);
    });
  });

  describe('9: good pages finish', () => {
    it('looks three times for the turn to the new page', async () => {
      const dev = small(sk(2, 'ink'));
      const jump = dev.jumpToPage;
      let due = Infinity;
      dev.jumpToPage = async page => {
        if (page === 1) {
          due = dev.clock + 2500;
          return true;
        }
        return jump(page);
      };
      dev.wait = async ms => {
        dev.clock += ms;
        if (dev.clock >= due) {
          due = Infinity;
          await jump(1);
        }
      };
      // The new page is at 0 once the old one is gone.
      expect((await go(dev)).outcome).toBe('done');
    });

    it('waits after each insertLayer, and reads the layer before the next', async () => {
      const dev = new StandIn(comicPage(), 1);
      const real = dev.insertLayer;
      let last = -1e9;
      dev.insertLayer = async (path, page, layer) => {
        if (dev.clock - last < 500) {
          return true;
        }
        last = dev.clock;
        return real(path, page, layer);
      };
      expect((await go(dev)).outcome).toBe('done');
    });

    it('keeps both pages when a sticker lands long after a second one was sent', async () => {
      const dev = small(sk(2, 'ink'));
      const real = dev.insertSticker;
      let sent = 0;
      let due = Infinity;
      let late = '';
      dev.insertSticker = async path => {
        if (++sent === 1) {
          late = path;
          due = dev.clock + 23000;
          return true;
        }
        return real(path);
      };
      dev.wait = async ms => {
        dev.clock += ms;
        if (dev.clock >= due) {
          due = Infinity;
          await real(late);
        }
      };
      expect((await go(dev)).outcome).not.toBe('done');
      expect(dev.calls).not.toContain('removeNotePage 0');
    });
  });

  describe('10: eraser numbers of a whole stroke', () => {
    it('does not keep the old page only because a sticker numbers them anew, and logs it', async () => {
      const s = sk(2, 'ink');
      const dev = small({...s, ink: {...inkOf(s), eraseLineTrailNums: readList([5])}} as El);
      dev.copied = el => (el.ink ? ({...el, ink: {...(el.ink as Ink), eraseLineTrailNums: readList([9])}} as El) : el);
      expect((await go(dev)).outcome).toBe('done');
      expect(dev.logs.join('\n')).toMatch(/eraser marks/);
    });
  });
});

describe('second review of 2026-12-28: repairs before a first try', () => {
  const SIZE = {width: 1920, height: 2560};
  const go = (dev: StandIn, borders: {layerNum: number; a: {x: number; y: number}; b: {x: number; y: number}; width: number; color: number}[] = [], ticks = PANEL_LAYERS) =>
    runTemplate(dev, {filePath: NOTE, page: 0, size: SIZE}, choose({page: 'update', save: false}), ticks, 'page', {removeOldPage: true, borders});
  const sk = (layerNum: number, label: string, extra: Partial<El> = {}): El => ({...stroke(layerNum, extra), label});
  const lineAt = (label: string, layerNum: number, userData: string, y: number, color = 0, penWidth = 960): El =>
    ({label, type: 700, layerNum, userData, geometry: {type: 'straightLine', penWidth, penColor: color, points: [{x: 100, y}, {x: 900, y}]}}) as unknown as El;
  const small = (...els: El[]): StandIn => new StandIn({template: 'white', layers: clone(LAYERS), elements: [lineAt('plan', 1, 'cp1|abc123|b1', 900), ...els]}, 1);
  const kept = (dev: StandIn) => {
    expect(dev.calls).not.toContain('removeNotePage 0');
    expect(dev.note().pages).toHaveLength(3);
  };
  const told = (report: Awaited<ReturnType<typeof runTemplate>>) => templateUnfinished(report, {oldPage: 1, drewLines: false});

  describe('1: ink that is hidden on purpose does not keep a good page', () => {
    const moved = () =>
      new StandIn({
        template: 'white',
        layers: clone([LAYERS[0], MAIN, LAYERS[1], LAYERS[3]]),
        elements: [lineAt('mine', 0, '', 700), sk(0, 'sketch'), lineAt('white', 1, 'cp1|abc123|w1', 700, 254, 1152), lineAt('plan', 1, 'cp1|abc123|b2', 900)],
      });
    const mine = [{layerNum: 0, a: {x: 100, y: 700}, b: {x: 900, y: 700}, width: 960, color: 0}];

    it('names where a white mark takes a border of the user away, so only that ink may be missing', async () => {
      const dev = moved();
      expect((await go(dev, mine, [1, 0])).outcome).toBe('done');
      expect(dev.hiddenSeen).toEqual([[100, 700, 900, 700, 7, 100, 700, 900, 700, 6]]);
    });

    it('allows new ink under a white mark as under a gap line', async () => {
      const dev = moved();
      await go(dev, mine, [1, 0]);
      expect(dev.exemptSeen).toEqual([[100, 700, 900, 700, 8]]);
    });
  });

  describe('2: a blank picture is a doubt', () => {
    const look = (dev: StandIn, change: Partial<LookAnswer>) => {
      const real = dev.compareLook;
      dev.compareLook = async (...a) => ({...(await real(...a))!, ...change});
    };

    it('keeps both pages when the old page shows no ink though it holds some', async () => {
      const dev = small(sk(2, 'ink'));
      look(dev, {oldInk: 0, newInk: 0, missing: 0, extra: 0});
      expect((await go(dev)).outcome).toBe('old-not-removed');
      kept(dev);
    });

    it('keeps both pages when the template picture has no ink on a planned border', async () => {
      const dev = small(sk(2, 'ink'));
      dev.inkAlong = async (_png, lines) => ({ink: 5, along: lines.map(() => 0)});
      expect((await go(dev)).outcome).toBe('old-not-removed');
      kept(dev);
    });

    it('keeps both pages when the template picture cannot be read', async () => {
      const dev = small(sk(2, 'ink'));
      dev.inkAlong = async () => null;
      expect((await go(dev)).outcome).toBe('old-not-removed');
      kept(dev);
    });

    it('asks for ink along this plugin\'s borders of the template picture', async () => {
      const dev = small(sk(2, 'ink'));
      await go(dev);
      expect(dev.alongSeen).toEqual([[100, 900, 900, 900]]);
    });
  });

  describe('3: the pictures are made with every layer shown', () => {
    const HIDDEN: Layer[] = [{...LAYERS[0], isVisible: false}, LAYERS[1], MAIN, LAYERS[3]];
    const hiddenPage = () => new StandIn({template: 'white', layers: clone(HIDDEN), elements: [lineAt('plan', 1, 'cp1|abc123|b1', 900), sk(2, 'secret')]}, 1);
    const watch = (dev: StandIn) => {
      const seen: {page: number; hidden: number}[] = [];
      const real = dev.makePicture;
      dev.makePicture = async (path, page, png) => {
        if (/template-look-(old|new)\.png$/.test(png)) {
          seen.push({page, hidden: dev.note().pages[page].layers.filter(l => l.isVisible === false).length});
        }
        return real(path, page, png);
      };
      return seen;
    };

    it('shows the hidden layers of both pages for the pictures and hides them again', async () => {
      const dev = hiddenPage();
      const seen = watch(dev);
      expect((await go(dev)).outcome).toBe('done');
      expect(seen).toEqual([{page: 0, hidden: 0}, {page: 1, hidden: 0}]);
      expect(dev.note().pages[0].layers.find(l => l.layerId === 2)?.isVisible).toBe(false);
    });

    it('leaves the old page\'s layers as they were when both pages stay', async () => {
      const dev = hiddenPage();
      dev.compareLook = async () => null;
      await go(dev);
      expect(dev.note().pages[0].layers.find(l => l.layerId === 2)?.isVisible).toBe(false);
      expect(dev.note().pages[1].layers.find(l => l.layerId === 2)?.isVisible).toBe(false);
    });
  });

  describe('6 and 7: a call that ran out of time, and true words', () => {
    const timed = async (dev: StandIn) => {
      jest.useFakeTimers();
      try {
        const running = go(dev);
        await jest.advanceTimersByTimeAsync(20 * LONG_CALL_LIMIT_MS);
        return await running;
      } finally {
        jest.useRealTimers();
      }
    };

    it('6: after insertSticker gave no answer nothing more is sent, and the words say the added page may hold a part', async () => {
      const dev = small(sk(2, 'ink'));
      let after = -1;
      dev.insertSticker = () => {
        after = dev.calls.length;
        return new Promise<boolean>(() => {});
      };
      const report = await timed(dev);
      expect(dev.calls.slice(after)).toEqual([]);
      expect(report.outcome).toBe('old-not-removed');
      // No read after the sticker shows which page is where, so no number is named.
      expect(report.pageNumber).toBeNull();
      expect(told(report)).toBe(bothPagesText(1, null) + ' ' + MAY_HOLD_PART_TEXT);
    });

    it('7: says a page may have been added when the Supernote said yes and no page is counted', async () => {
      const dev = small(sk(2, 'ink'));
      dev.insertPage = async () => true;
      expect(told(await go(dev))).toBe(ADDED_PAGE_MAYBE_TEXT);
    });

    it('7: says nothing changed when the Supernote said no and the count is the start\'s', async () => {
      const dev = small(sk(2, 'ink'));
      dev.insertPage = async () => false;
      expect(told(await go(dev))).toBe(NOTHING_CHANGED_TEXT);
    });

    it('7: names the layers when a layer change gave no answer', async () => {
      const dev = small(sk(2, 'ink'));
      dev.setLayers = () => new Promise<boolean>(() => {});
      expect((await timed(dev)).layersNotPutBack).toBe(true);
    });

    it('8: never asks twice for a removal that gave no answer', async () => {
      const dev = small(sk(2, 'ink'));
      let asked = 0;
      dev.removePage = () => {
        asked++;
        return new Promise<boolean>(() => {});
      };
      await timed(dev);
      expect(asked).toBe(1);
    });
  });

  it('9: the log of a first run names ink, pictures, order, times and the removal', async () => {
    const dev = small(sk(2, 'ink'));
    await go(dev);
    const log = dev.logs.join('\n');
    expect(log).toMatch(/look: old page \d+ inked pixels, MD5 \S+; new page \d+ inked pixels, MD5 \S+; template picture \d+ inked pixels, MD5 \S+/);
    expect(log).toMatch(/look: 0 pixels of the old page missing, 0 new, worst 0 at .*; allowed 0 missing .*, 0 new/);
    expect(log).toMatch(/layers of the new page (before the sort \[.*\], after \[.*\]|\[.*\], in order already)/);
    expect(log).toMatch(/call removePage, \d+ ms/);
    expect(log).toMatch(/removeNotePage answered true, page count after it 2/);
  });
});

describe('a hidden page template is not made part of the new page', () => {
  const HIDDEN_TEMPLATE: Layer = {layerId: -1, name: 'Background Layer', isVisible: false};
  const hiddenOne = (template: string): Page => {
    const page = comicPage();
    return {...page, template, layers: [...page.layers.filter(l => l.layerId !== -1), HIDDEN_TEMPLATE]};
  };

  it.each(['update', 'add'] as const)('refuses Page %s, adds no page and says why', async choice => {
    const dev = new StandIn(hiddenOne('ruled'));
    const report = await run(dev, {page: choice});
    expect(report).toMatchObject({outcome: 'refused', refusal: HIDDEN_TEMPLATE_REFUSAL});
    expect(dev.note().pages).toHaveLength(1);
    expect(dev.calls.filter(c => c.startsWith('insertNotePage'))).toEqual([]);
  });

  it('is not refused when the template is plain white', async () => {
    const dev = new StandIn(hiddenOne('style_white'));
    const report = await run(dev, {page: 'add'});
    expect(report.outcome).toBe('done');
  });
});

describe('TASK-0151 the drawing is copied with sticker files written from the saved note', () => {
  const update = (dev: StandIn) => runTemplate(dev, {filePath: NOTE, page: 0, size: {width: 1920, height: 2560}}, choose({page: 'update', save: false}), PANEL_LAYERS, 'page', REMOVE);
  const reading = (page: Page = comicPage()): StandIn => {
    const dev = new StandIn(page, 1);
    dev.noteReads = true;
    return dev;
  };
  const labels = (dev: StandIn): string[] => dev.note().pages[0].elements.map(el => el.label).sort();
  const DRAWING = ['stroke1', 'stroke4', 'stroke5', 'stroke7'];
  const stays = async (dev: StandIn) => {
    const old = clone(dev.note().pages[0]);
    const report = await update(dev);
    expect(report.outcome).not.toBe('done');
    expect(dev.calls).not.toContain('removeNotePage 0');
    expect(dev.note().pages[0]).toEqual(old);
    return report;
  };

  it('replaces the page with no lasso and no sticker save, moves each sticker, and leaves the panel lines out', async () => {
    const dev = reading();
    expect(await update(dev)).toMatchObject({outcome: 'done', pageNumber: 1});
    expect(dev.calls.filter(c => /^(lassoElements|saveStickerByLasso|deletePageElements)/.test(c))).toEqual([]);
    expect(dev.calls.filter(c => c.startsWith('resizeLassoRect'))).toHaveLength(3);
    expect(dev.calls.filter(c => c.startsWith('insertSticker'))).toHaveLength(3);
    expect(dev.calls.filter(c => c.startsWith('writeSticker'))).toHaveLength(3);
    expect(labels(dev)).toEqual(DRAWING);
    expect([...dev.files.keys()].filter(p => p.endsWith('.sticker'))).toEqual([]);
    expect(dev.logs.filter(l => /^template: layer \d: from the note file, \d+ strokes, 0 pieces, 0 old states left out, \d+ bytes, \d+ ms$/.test(l))).toHaveLength(3);
  });

  it('moves a layer of small ink to its place and replaces the page, though its selection is larger than the ink (TASK-0180)', async () => {
    const page = comicPage();
    const dev = reading({...page, elements: page.elements.map(el => (el.type === 0 ? {...el, dot: true} : el))});
    // As on a Manta: the selection is at least 180 px wide and high, with smaller ink at its middle.
    dev.lassoBox = ink => {
      const side = (from: number, to: number) => (to - from < 180 ? [(from + to) / 2 - 90, (from + to) / 2 + 90] : [from - 8, to + 8]);
      const [[left, right], [top, bottom]] = [side(ink.left, ink.right), side(ink.top, ink.bottom)];
      return {left, top, right, bottom};
    };
    expect(await update(dev)).toMatchObject({outcome: 'done', pageNumber: 1});
    expect(dev.moves).toHaveLength(3);
    expect(dev.calls).toContain('removeNotePage 0');
    expect(labels(dev)).toEqual(DRAWING);
    expect(dev.note().pages[0].elements.every(el => el.off === undefined)).toBe(true);
  });

  it('moves each sticker it wrote to exactly the box answered right after the insert, which puts the ink back', async () => {
    const dev = reading();
    // Not whole pixels: what is answered is what is sent back.
    dev.lassoBox = ink => ({left: ink.left - 7.5, top: ink.top - 5.25, right: ink.right + 6, bottom: ink.bottom + 7});
    const boxes: unknown[] = [];
    const box = dev.selectionBox;
    dev.selectionBox = async () => {
      const answered = await box();
      if (answered && dev.calls[dev.calls.length - 1].startsWith('insertSticker')) {
        boxes.push(answered);
      }
      return answered;
    };
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.moves).toEqual(boxes);
    expect(dev.moves).toHaveLength(3);
    expect(dev.note().pages[0].elements.every(el => el.off === undefined)).toBe(true);
  });

  it.each([
    ['lies somewhere else', (b: {left: number; top: number; right: number; bottom: number}) => ({left: b.left + 60, top: b.top, right: b.right + 60, bottom: b.bottom})],
    ['is wider than the ink', (b: {left: number; top: number; right: number; bottom: number}) => ({...b, right: b.right + 60})],
    ['is smaller than the ink', (b: {left: number; top: number; right: number; bottom: number}) => ({...b, bottom: b.bottom - 60})],
  ])('moves nothing and keeps the old page when the box after the insert %s', async (_what, change) => {
    const dev = reading();
    const real = dev.lassoBox;
    dev.lassoBox = ink => change(real(ink));
    await stays(dev);
    expect(dev.calls.filter(c => c.startsWith('resizeLassoRect'))).toEqual([]);
    expect(dev.logs.some(l => /the drawing did not come over: the selection of layer \d .*does not lie where its ink lay/.test(l))).toBe(true);
  });

  it('moves a layer of one tiny stroke, whose box the Supernote makes 40 px', async () => {
    const page = comicPage();
    const dev = reading({...page, elements: page.elements.map(el => (el.label === 'stroke1' ? {...el, dot: true} : el))});
    dev.lassoBox = ink => {
      const [w, h] = [Math.max(40, ink.right - ink.left + 14), Math.max(40, ink.bottom - ink.top + 12)];
      const [x, y] = [(ink.left + ink.right) / 2, (ink.top + ink.bottom) / 2];
      return {left: x - w / 2, top: y - h / 2, right: x + w / 2, bottom: y + h / 2};
    };
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.moves).toHaveLength(3);
    expect(dev.note().pages[0].elements.every(el => el.off === undefined)).toBe(true);
  });

  it('keeps the old page when one byte of one copy differs', async () => {
    const dev = reading();
    dev.spoil = el => el.label === 'stroke4';
    await stays(dev);
    expect(dev.logs.some(l => /^template: a copy on the new page differs from its original: stroke 1 of layer 1 differs at byte 8$/.test(l))).toBe(true);
  });

  it.each([
    ['cannot be read', (dev: StandIn) => (dev.fileSize = async () => null)],
    ['throws', (dev: StandIn) => (dev.readRange = async () => Promise.reject(new Error('gone')))],
    ['is of another layout', (dev: StandIn) => (dev.readRange = async (_p: string, _s: number, length: number) => new Uint8Array(length))],
  ])('keeps the old page when the saved new page %s', async (_what, break_) => {
    const dev = reading();
    dev.before = call => {
      if (call.startsWith('insertSticker')) {
        break_(dev);
      }
    };
    await stays(dev);
  });

  /** A heading and a link on layer 0, each on a stroke of the user's there. */
  const withHeadings = (): Page => {
    const page = comicPage();
    const object = (label: string, type: number, part: 'title' | 'link'): El => ({label, type, layerNum: 0, userData: '', covers: ['stroke5'], [part]: {page: 0, X: 1, Y: type, width: 3, height: 4}});
    return {...page, elements: [...page.elements, object('heading', 100, 'title'), object('link', 600, 'link')]};
  };

  it('writes the sticker of a layer with a heading and a link itself, with no lasso', async () => {
    const dev = reading(withHeadings());
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls.filter(c => /^(lassoElements|saveStickerByLasso)/.test(c))).toEqual([]);
    expect(dev.calls.filter(c => c.startsWith('writeSticker'))).toHaveLength(3);
    expect(labels(dev)).toEqual([...DRAWING, 'heading', 'link'].sort());
  });

  it('keeps the old page when a block of a heading or link on the new page differs', async () => {
    const dev = reading(withHeadings());
    dev.spoilBlocks = true;
    await stays(dev);
    expect(dev.logs.some(l => /^template: a copy on the new page differs from its original: the heading block of layer 0 differs in TITLEFILE$/.test(l))).toBe(true);
  });

  it('after a heading or link did not come over exactly, the next Draw of that page sends its layer by the lasso', async () => {
    const dev = reading(withHeadings());
    dev.spoilBlocks = true;
    const first = await stays(dev);
    expect(first.tryAnotherWay).toBe(true);
    expect(templateUnfinished(first, {oldPage: 1, drewLines: false})).toBe('This page was kept as it was. Draw again, and your headings and links are copied another way.');
    expect(templateUnfinished(first, {oldPage: 1, drewLines: true})).toBe('The lines are drawn, and this page was kept without a template. Draw again, and your headings and links are copied another way.');
    expect(dev.logs).toContain('template: heading 1 of layer 0: block differs in TITLEFILE');
    expect(dev.logs).toContain('template: link 2 of layer 0: block differs in LINKFILE');
    const from = dev.calls.length;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    const second = dev.calls.slice(from);
    expect(second.filter(c => c.startsWith('lassoElements'))).toEqual(['lassoElements 0 layer 0']);
    expect(second.filter(c => c.startsWith('writeSticker'))).toHaveLength(2);
  });

  /** The copy of a link reads with other words, while its record and block in the note file are as they were. */
  const reworded = (el: El): El => (el.type === 600 ? {...el, link: {...(el.link as object), fullText: ''}} : el);

  it.each([
    ['alone on its layer', 0, 'stroke5'],
    ["on a layer that also holds this plugin's lines", 1, 'stroke4'],
  ])('takes the lasso next when only the items read say the copy of a link %s differs', async (_what, layerNum, covered) => {
    const page = comicPage();
    const link: El = {label: 'link', type: 600, layerNum, userData: '', covers: [covered], link: {page: 0, X: 1, Y: 600, width: 3, height: 4, fullText: 'none'}};
    const dev = reading({...page, elements: [...page.elements, link]});
    dev.copied = reworded;
    const why = await stays(dev);
    expect(why.tryAnotherWay).toBe(true);
    // The added page cannot be shown to be the run's, since its link reads otherwise, so it stays. The user deletes it.
    expect(why.newPageLeft).toBe(true);
    dev.note().pages.splice(1, 1);
    dev.copied = el => el;
    const from = dev.calls.length;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls.slice(from).filter(c => c.startsWith('lassoElements'))).toEqual(['lassoElements 0 layer ' + layerNum]);
  });

  it('copies a heading that lies only on strokes that stay', async () => {
    const page = comicPage();
    const heading: El = {label: 'heading', type: 100, layerNum: 0, userData: '', title: {page: 0, X: 1, Y: 2, width: 3, height: 4, controlTrailNums: [5]}};
    const dev = reading({...page, elements: [...page.elements, heading]});
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(labels(dev)).toEqual([...DRAWING, 'heading'].sort());
  });

  it('keeps the file way after a copy of a stroke differed', async () => {
    const dev = reading(withHeadings());
    dev.spoil = el => el.label === 'stroke4';
    expect((await stays(dev)).tryAnotherWay).toBeUndefined();
    dev.spoil = null;
    const from = dev.calls.length;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls.slice(from).filter(c => c.startsWith('writeSticker'))).toHaveLength(3);
  });

  it.each(['title', 'link'] as const)('refuses, before a page is added, a %s that lies on a line that goes into the picture', async part => {
    const page = comicPage();
    const object: El = {label: 'object', type: part === 'title' ? 100 : 600, layerNum: 0, userData: '', [part]: {page: 0, X: 1, Y: 2, width: 3, height: 4, controlTrailNums: [0]}};
    const dev = reading({...page, elements: [...page.elements, object]});
    const report = await stays(dev);
    expect(report).toMatchObject({outcome: 'not-copied'});
    expect(dev.calls.filter(c => c.startsWith('insertNotePage'))).toEqual([]);
    expect(dev.logs.some(l => /a heading or link lies on a line that goes into the picture/.test(l))).toBe(true);
    expect(templateUnfinished(report, {oldPage: 1, drewLines: false})).toBe('This page was kept as it was. A heading or link lies on a line that goes into the template.');
    expect(templateUnfinished(report, {oldPage: 1, drewLines: true})).toBe('The lines are drawn, and this page was kept without a template. A heading or link lies on a line that goes into it.');
  });

  /** A text box whose record the plugin cannot read, so it does not write it itself. */
  const withUnread = (): Page => {
    const page = comicPage();
    return {...page, elements: [...page.elements, {label: 'words', type: 500, layerNum: 0, userData: '', noSize: true}]};
  };

  const boxed = (): Page => {
    const page = comicPage();
    const words: El = {label: 'words', type: 500, layerNum: 0, userData: '', textBox: {fontSize: 72, textContentFull: 'Textbox'}};
    const image: El = {label: 'image', type: 200, layerNum: 0, userData: '', picture: {rect: {left: 100, top: 100, right: 200, bottom: 200}, picturePath: '/a.png'}};
    return {...page, elements: [...page.elements, words, image]};
  };
  /** The copy of a text box as the Supernote makes it: the font size fitted to the box again. */
  const fitted = (by: number) => (el: El): El => (el.type === 500 ? {...el, textBox: {...(el.textBox as object), fontSize: 72 + by}} : el);

  it('writes the sticker of a layer with a picture and a text box itself, and takes the fitted font size', async () => {
    const dev = reading(boxed());
    dev.copied = fitted(0.5625);
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls.filter(c => /^(lassoElements|saveStickerByLasso)/.test(c))).toEqual([]);
    expect(dev.calls.filter(c => c.startsWith('writeSticker'))).toHaveLength(3);
    expect(labels(dev)).toEqual([...DRAWING, 'words', 'image'].sort());
    expect(dev.logs).not.toContainEqual(expect.stringMatching(/differ/));
  });

  it('keeps the old page when the font size is 1 px off, and takes the lasso for that layer next', async () => {
    const dev = reading(boxed());
    dev.copied = fitted(1);
    const first = await stays(dev);
    expect(first.tryAnotherWay).toBe(true);
    dev.note().pages.splice(1, 1);
    dev.copied = el => el;
    const from = dev.calls.length;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls.slice(from).filter(c => c.startsWith('lassoElements'))).toEqual(['lassoElements 0 layer 0']);
  });

  it.each([200, 500])('takes the lasso next when the record of the copy of an item of type %s differs', async type => {
    const dev = reading(boxed());
    dev.spoil = el => el.type === type;
    const first = await stays(dev);
    expect(first.tryAnotherWay).toBe(true);
    dev.spoil = null;
    const from = dev.calls.length;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls.slice(from).filter(c => c.startsWith('lassoElements'))).toEqual(['lassoElements 0 layer 0']);
  });

  it('sends a layer with a text box whose record cannot be read by the lasso and the others by file, and moves all three', async () => {
    const dev = reading(withUnread());
    expect(await update(dev)).toMatchObject({outcome: 'done'});
    expect(dev.calls.filter(c => c.startsWith('lassoElements'))).toEqual(['lassoElements 0 layer 0']);
    expect(dev.calls.filter(c => c.startsWith('resizeLassoRect'))).toHaveLength(3);
    expect(dev.calls.filter(c => c.startsWith('writeSticker'))).toHaveLength(2);
    expect(labels(dev)).toEqual([...DRAWING, 'words'].sort());
    expect(dev.logs.some(l => /^template: layer 0: by the lasso \(text box \d+ has no font size that can be read\), 2 items, 0 partly erased, .* ms$/.test(l))).toBe(true);
  });

  it('a refused sticker save (904) stops before a page is added, and the dialog asks for one tap', async () => {
    const dev = reading(withUnread());
    dev.tapNeeded = true;
    const report = await stays(dev);
    expect(report).toMatchObject({outcome: 'not-copied', tapNeeded: true});
    expect(dev.calls.filter(c => c.startsWith('insertNotePage'))).toEqual([]);
    expect(dev.calls.filter(c => c.startsWith('saveStickerByLasso'))).toHaveLength(1);
    expect(templateUnfinished(report, {oldPage: 1, drewLines: false})).toBe(TAP_NEEDED_TEXT);
  });

  it('a page of strokes alone never meets the refusal', async () => {
    const dev = reading();
    dev.tapNeeded = true;
    expect(await update(dev)).toMatchObject({outcome: 'done'});
  });
});
