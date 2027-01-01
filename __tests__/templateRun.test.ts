/**
 * The device steps of "Draw as: Template" (TASK-0047) against a stand-in Supernote. The stand-in keeps notes, pictures
 * and folders as files. getElements of the open note gives the note as it was at the last reloadFile, as on the device;
 * a note that is not open is read straight from its file. A picture's MD5 is made from what the page showed, so the
 * tests can tell which picture a page has. Every call is written to \`calls\`, so the order can be checked.
 */
import {backgroundText, backgroundTexts, sameBytes} from '../src/note-background';
import {backgroundNote, pngOf} from '../testing/backgroundNote';
import {correctGeometry} from '../src/straightLines';
import {coversPixel} from '../src/edits';
import {drawnWidth} from '../src/whiteGaps';
import {defaultLayerChoice, isShapeMark, resolveLayerChoice, type BorderLine, type Layer} from '../src/plan';
import type {PictureSpec} from '../src/panel-picture';
import {panelChoices, sourcesAfterRemember} from '../src/panels';
import {SHAPE_BLOCK_KEYWORD, readShapeBlock, shapeBlockText, shapeMarkSettings} from '../src/shapeMark';
import type {KeptShape} from '../src/edits';
import {goesInPicture, isOwnItem, templateDrawLine, templateReportLine, templateUnfinished, ADDED_PAGE_MAYBE_TEXT, NOTHING_CHANGED_TEXT, type TemplateChoices} from '../src/template';
import {type RunMark, type TemplateOptions, BACKGROUND_FILE, NOTE_COPY_FILE, PICTURE_NOTE_FILE, PLANNED_LINES_NEED_DRAW, TEMPLATE_RELOAD_WAIT_MS, isInFolder,
  runTemplate as deviceRun, CALL_LIMIT_MS, type DeviceElement, type TemplateDevice} from '../src/template-run';

const PLUGIN = '/data/plugin';
const NOTE = '/storage/emulated/0/Note/Comic.note';
const MYSTYLE = '/storage/emulated/0/MyStyle/Comic Panels';
const PICTURE = PLUGIN + '/template.png';
const COPY = PLUGIN + '/' + NOTE_COPY_FILE;

type El = DeviceElement & {label: string};
type Page = {template: string; layers: Layer[]; elements: El[]};
type NoteFile = {kind: 'note'; pages: Page[]};
type PngFile = {kind: 'png'; md5: string};

/** What a Draw of these tests paints; the stand-in does not look into it. */
const SPEC: PictureSpec = {width: 1920, height: 2560, old: null, fills: [], panels: 0, borders: 0};

/**
 * A run as the plugin starts it: a saved template picks the items of its picture (New Template, Page "No change"), and a
 * Draw brings the picture to paint (TASK-0197).
 */
function runTemplate(dev: TemplateDevice, open: Parameters<typeof deviceRun>[1], choices: TemplateChoices, ticks: readonly number[], background: Parameters<typeof deviceRun>[4], opts: TemplateOptions = {}) {
  if (!opts.pick) {
    if (choices.page === 'none') {
      opts = {pick: {goes: el => goesInPicture(el, ticks), add: []}, ...opts};
    } else {
      (dev as unknown as StandIn).userLines = opts.borders ?? [];
      opts = {picture: SPEC, ...opts};
    }
  }
  return deviceRun(dev, open, choices, ticks, background, opts);
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
/** Numbers the items of a page in order. Each item has a uuid that stays with it, as a read on the Supernote gives one. */
const numbered = (els: El[]): El[] => els.map((el, i) => ({...el, numInPage: i, uuid: (el.uuid as string | undefined) ?? 'id-' + el.label}));


/** The calls that can be made to fail, by name. */
type FailName = 'setLayers' | 'lasso' | 'saveSticker' | 'insertSticker' | 'moveSelection' | 'deleteOpenPageItems' | 'deleteLayers' | 'paintPicture' | 'permit' | 'saveNote' | 'copyFile' | 'makePicture' | 'insertPage' | 'insertLayer' | 'insertElements' | 'removePage' | 'clearLayer' | 'keyWords' | 'makeTemplatePicture' | 'createNote';

/** An item as the Supernote works it out: a line's thickness and box from its points and width, a stroke's as it was. */
const worked = (el: El, was: El | undefined = el): El => {
  const geo = el.geometry as {points?: {x: number; y: number}[]; penWidth: number} | undefined;
  if (!geo?.points) {
    return was.thickness === undefined ? el : {...el, thickness: was.thickness, recognizeResult: was.recognizeResult};
  }
  const [xs, ys, half] = [geo.points.map(p => p.x), geo.points.map(p => p.y), geo.penWidth / 96 / 2];
  const box = {up_left_point_x: Math.min(...xs) - half, up_left_point_y: Math.min(...ys) - half, down_right_point_x: Math.max(...xs) + half, down_right_point_y: Math.max(...ys) + half};
  return {...el, thickness: geo.penWidth, recognizeResult: box};
};

/** An item as a read of the open page gives it while the tablet is held the other way from the note. */
const larger = (el: El, by: number): El => {
  if (by === 1) {
    return el;
  }
  const grown = (o: unknown) => Object.fromEntries(Object.entries(o as Record<string, number>).map(([k, v]) => [k, Math.round(v * by)]));
  const text = el.textBox as {textRect: Record<string, number>; fontSize: number} | undefined;
  return {
    ...el,
    ...(typeof el.thickness === 'number' ? {thickness: Math.round(el.thickness * by)} : {}),
    ...(el.recognizeResult ? {recognizeResult: grown(el.recognizeResult)} : {}),
    ...(text ? {textBox: {...text, textRect: grown(text.textRect), fontSize: text.fontSize * by}} : {}),
  } as El;
};

class StandIn implements TemplateDevice {
  // "Update this page" writes into the note file; its own tests are at the end of this file, with a stand-in that keeps the bytes of the note file.
  fileNumber = async (): Promise<number | null> => null;
  fileSize = async (_path: string): Promise<number | null> => null;
  readRange = async (_path: string, _start: number, _length: number): Promise<Uint8Array | null> => null;
  keepBackup = async (): Promise<boolean> => false;
  appendToNote = async (_path: string, _length: number, _end: Uint8Array, _data: Uint8Array): Promise<boolean | null> => false;
  cutNote = async (_path: string, _length: number, _end: Uint8Array, _start: Uint8Array, _added: number): Promise<boolean> => false;
  keepRunMark = async (_mark: RunMark): Promise<boolean> => false;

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
  clock = 0;
  /** The page on the screen, which the sticker calls act on. */
  open = {filePath: NOTE, page: 0};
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
    }).map(el => (path === NOTE && page === this.open.page ? larger(el, this.held) : el));
  };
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
  /**
   * How many times too large the reads of the open page give thickness, box and text box sizes: `heldFactor` while the
   * tablet is held the other way from the note (TASK-0194, seen on a Manta). Points and `penWidth` are those of the page,
   * and so is every read of another note.
   */
  held = 1;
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
  /** A page added to the note has another size than `size`: what getPageSize answers for it, null for no answer. */
  addedSize: {width: number; height: number} | null | undefined;
  pageSize = async (_path: string, page: number) => (page === 1 && this.addedSize !== undefined ? this.addedSize : this.size);
  makePicture = async (path: string, page: number, png: string) => {
    if (!this.call('generateNotePng ' + (path === COPY ? 'copy' : path) + ' -> ' + png, 'makePicture')) {
      return false;
    }
    const p = this.note(path).pages[page];
    this.files.set(png, {kind: 'png', md5: 'md5(' + p.template + '+' + p.elements.map(el => el.label + (el.off ? '@' + JSON.stringify(el.off) : '')).join('+') + ')'});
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
    if (!this.call('insertElements ' + els.length, 'insertElements')) {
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
      const item = {...counts, ...el, uuid: 'new-' + el.label};
      // The Supernote works out thickness and box anew; what it was sent of them does not count.
      return this.held === 1 ? item : worked(item, was);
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
    return this.call('jumpToPage ' + page);
  };
  private act(text: string, name?: FailName): boolean {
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
  deleteLayers = async (path: string, page: number, layerIds: number[]) => {
    if (!this.act('deleteLayers ' + page + ' ' + layerIds.join(','), 'deleteLayers')) {
      return false;
    }
    const p = this.note(path).pages[page];
    p.layers = p.layers.filter(l => !layerIds.includes(l.layerId));
    p.elements = numbered(p.elements.filter(el => !layerIds.includes(el.layerNum as number)));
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
  /** What a picture shows: the names in its template and of its items. 'BLANK' and a white template show nothing. */
  private shows(png: string): string[] {
    const f = this.files.get(png);
    return f && f.kind === 'png' ? f.md5.split(/[()+]/).filter(w => !['', 'md5', 'white', 'style_white', 'BLANK'].includes(w)) : [];
  }
  /** The user's own lines a Draw takes off the page. */
  userLines: BorderLine[] = [];
  /** Stands for the painting of the Android module: the picture shows the old background and the items that leave the page. */
  written = new Map<string, Uint8Array>();
  writeFile = async (path: string, data: Uint8Array): Promise<boolean> => {
    this.written.set(path, data);
    return this.call('writeFile ' + path, 'paintPicture');
  };
  paintPicture = async (png: string, _spec: PictureSpec, _oldPath: string): Promise<boolean> => {
    if (!this.call('panelPicture -> ' + png, 'paintPicture')) {
      return false;
    }
    const p = this.note().pages[this.open.page];
    const theirs = (el: El) => el.type === 700 && !el.userData && this.userLines.some(l => JSON.stringify([l.a, l.b]) === JSON.stringify((el.geometry as {points: unknown}).points));
    const leaving = p.elements.filter(el => (isOwnItem(el) && !isShapeMark(el.userData)) || theirs(el));
    this.files.set(png, {kind: 'png', md5: 'md5(' + p.template + '+' + leaving.map(el => el.label).join('+') + ')'});
    return true;
  };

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
const run = (dev: StandIn, c: Partial<TemplateChoices>) => runTemplate(dev, {filePath: NOTE, page: 0}, choose(c), PANEL_LAYERS, 'page');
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
    expect(dev.calls.some(c => c.startsWith('copyFile') || c.startsWith('createNote') || c.startsWith('insertElements'))).toBe(false);
    const after = dev.calls.slice(dev.calls.indexOf('panelPicture -> ' + PICTURE) + 1);
    expect(after).toEqual(['getNoteTotalPageNum', 'insertNotePage 1 ' + PICTURE, 'getNoteTotalPageNum', 'reloadFile', 'getNotePageTemplate 1', ...PROOF, 'jumpToPage 1']);
    expect(templateReportLine(report)).toBe('Page 2 is a new empty page with the panels as its template.');
  });

  it('a failed save stops the run before anything is copied or written', async () => {
    const dev = new StandIn(comicPage());
    dev.fails.add('saveNote');
    const report = await run(dev, {page: 'add'});
    expect(report).toMatchObject({outcome: 'not-saved', failedStep: 'saveCurrentNote'});
    expect(dev.calls).toEqual(['permit', 'saveNote']);
    expect(templateReportLine(report)).toBe('The note could not be saved, so no template was made and nothing changed. (Stopped at: the note could not be saved.)');
  });

  it('a picture that is not written stops the run: the note and MyStyle are untouched', async () => {
    const dev = new StandIn(comicPage());
    const before = clone(dev.note());
    dev.fails.add('paintPicture');
    const report = await run(dev, {page: 'add', save: true});
    expect(report).toMatchObject({outcome: 'no-picture', failedStep: 'the picture was not written', saved: false});
    expect(dev.note()).toEqual(before);
    expect(dev.writes()).toEqual([]);
    expect(dev.files.has(COPY)).toBe(false);
    expect(dev.calls.some(c => c.startsWith('insertNotePage'))).toBe(false);
  });

  it('makes no saved template while an item cannot be read one by one', async () => {
    const page = comicPage();
    page.elements.push({label: 'odd', type: 0, userData: '', pointCount: 3, contourCount: 1} as El);
    const dev = new StandIn(page);
    const report = await run(dev, {page: 'none'});
    expect(report.outcome).toBe('unreadable');
    expect(dev.calls).toEqual(['permit', 'saveNote', 'getLayers 0', 'getElements note 0 with counts']);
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
    const report = await run(dev, {page: 'add'});
    expect(report).toMatchObject({outcome: 'not-kept', leftInMyStyle: false, saved: false});
    expect(dev.calls.some(c => c.startsWith('insertNotePage'))).toBe(false);
  });

  it('deletes a picture an earlier run left, and never deletes outside the plugin folder', async () => {
    const dev = new StandIn(comicPage());
    dev.files.set(COPY, {kind: 'note', pages: []});
    dev.files.set(PICTURE, {kind: 'png', md5: 'an earlier picture'});
    await run(dev, {page: 'add', save: false});
    const deletes = dev.calls.filter(c => c.startsWith('deleteFile'));
    // The picture an earlier run left goes before this one is painted, and the new one stays for the page.
    expect(deletes).toEqual(['deleteFile ' + PICTURE]);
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
    const report = await run(dev, {page: 'add', save: false});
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

  it('writes one template: line with its time for each step, and waits after each reload', async () => {
    const dev = new StandIn(comicPage());
    const waits: number[] = [];
    dev.wait = async ms => {
      waits.push(ms);
    };
    await run(dev, {page: 'add', save: true});
    expect(dev.logs.every(l => l.startsWith('template: '))).toBe(true);
    for (const label of ['save note', 'paint the picture', 'insertNotePage 1', 'jumpToPage 1']) {
      expect(dev.logs.some(l => new RegExp('^template: ' + label + ': ok, \\d+ ms$').test(l))).toBe(true);
    }
    expect(dev.logs[dev.logs.length - 1]).toMatch(/^template: ended done, \d+ ms$/);
    expect(waits.filter(ms => ms === TEMPLATE_RELOAD_WAIT_MS).length).toBeGreaterThan(0);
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
    {name: 'wrong background', choices: {page: 'add', save: false}, prepare: dev => (dev.wrongTemplate = 'white')},
  ];
  it.each(cases)('$name', async ({choices, prepare}) => {
    const standIn = new StandIn(comicPage(), 1);
    prepare?.(standIn);
    const {dev, seen} = recorded(standIn);
    await runTemplate(dev, {filePath: NOTE, page: 0}, choose(choices), PANEL_LAYERS, 'page');
    expect(seen.length).toBeGreaterThan(0);
    // An item sent carries the uuid the read gave it; the stand-in makes one per read (`sameIds`), so it is put back.
  });
});

describe('TASK-0063 after a Start again the picture starts from white', () => {
  const runWhite = (dev: TemplateDevice, c: Partial<TemplateChoices>, panelLayers = PANEL_LAYERS) => runTemplate(dev, {filePath: NOTE, page: 0}, choose(c), panelLayers, 'white');
  /** A page whose old template has panels of its own. */
  const oldPanels = (): Page => ({...comicPage(), template: 'old panels'});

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

  it('the Supernote puts the added page before the open one: the open page is not removed', async () => {
    const dev = withPages(theirs());
    const before = clone(dev.note().pages);
    dev.placeAt = () => 0;
    const report = await run(dev, {page: 'add', save: false});
    expect(removed(dev)).toEqual([]);
    expect(dev.note().pages.slice(1)).toEqual(before);
    // Third review: page 1 is not where the run asked for the page, so it is not named.
    expect(report).toMatchObject({newPageLeft: true, newPageUnsure: true, pageNumber: null});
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

  it('ids are made per read, the limit: an item drawn again alike in every field compared, with another uuid, is not seen, and the page is replaced', async () => {
    // What TASK-0096 says is weaker than an id: a stroke's points are compared only by their number.
    const dev = withPages(theirs());
    atReload(dev, 2, () => {
      const els = dev.note().pages[0].elements;
      els[1] = {...els[1], uuid: 'drawn again'};
    });
    const report = await run(dev, {page: 'add', save: false});
    expect(report).toMatchObject({outcome: 'done'});
  });

  it('ids are made per read: an item with no uuid on the open page is no obstacle, since nothing is compared by uuid', async () => {
    const dev = new StandIn(comicPage());
    delete dev.note().pages[0].elements[2].uuid;
    dev.shown = clone(dev.note());
    dev.sameIds = true;
    const report = await run(dev, {page: 'add', save: false});
    expect(report).toMatchObject({outcome: 'done'});
  });

  it('a page that comes or goes while the picture is made stops the run before a page is added', async () => {
    const dev = withPages(theirs());
    const paint = dev.paintPicture;
    dev.paintPicture = async (png, spec, oldPath) => {
      dev.note().pages.push({template: 'their grid', layers: [MAIN], elements: []});
      return paint(png, spec, oldPath);
    };
    const report = await run(dev, {page: 'add', save: false});
    expect(report).toMatchObject({outcome: 'page-not-added', failedStep: 'the page count changed since the page was read'});
    expect(dev.calls.some(c => c.startsWith('insertNotePage') || c.startsWith('removeNotePage'))).toBe(false);
  });

  it('review finding 3: the white page in the copy lands at the end: nothing is put on another page, and no picture is made', async () => {
    const dev = withPages({template: 'lined', layers: [MAIN], elements: []});
    const before = clone(dev.note().pages);
    dev.copyPlaceAt = (_asked, pages) => pages;
    const report = await runTemplate(dev, {filePath: NOTE, page: 0}, choose({page: 'none'}), PANEL_LAYERS, 'white');
    expect(report).toMatchObject({outcome: 'no-picture', failedStep: 'the white page in the copy, before anything is put on it: the page that followed the open one is not right after the white page (its template is another)'});
    expect(dev.calls.some(c => c.startsWith('generateNotePng') || c.startsWith('insertLayer') || c.startsWith('insertElements'))).toBe(false);
    // The white page went into the plugin's copy only; the user's note is as it was.
    expect(dev.writes()).toEqual(['insertNotePage 1 style_white']);
    expect(dev.note().pages).toEqual(before);
  });

  it('review finding 5: a ticked Panel layer that is hidden stops the run before anything is copied', async () => {
    const page = comicPage();
    page.layers = page.layers.map(l => (l.layerId === 1 ? {...l, isVisible: false} : l));
    const dev = new StandIn(page, 1);
    const report = await run(dev, {page: 'none'});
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
        copied.pages[0].elements = copied.pages[0].elements.map((el, i) => (i === 1 ? {...el, layerNum: 0} : el));
      }
      return done;
    };
    const report = await run(dev, {page: 'none'});
    expect(report).toMatchObject({outcome: 'no-picture', failedStep: 'the copy does not hold the page: 8 items read, 8 expected, 7 alike in every field, 7 alike by kind, layer and number'});
    expect(dev.writes()).toEqual([]);
  });

  it('review finding 6: the template of the open page cannot be read: the run stops, since a failed read is no proof', async () => {
    const dev = withPages(theirs());
    const md5 = dev.pageTemplateMd5;
    dev.pageTemplateMd5 = async (path, page) => (path === NOTE && page === 0 ? null : md5(path, page));
    const report = await run(dev, {page: 'add', save: false});
    expect(report).toMatchObject({outcome: 'not-read', failedStep: 'getNotePageTemplate'});
    expect(dev.writes()).toEqual([]);
  });

  it('review finding 6: the template of the page after the open one cannot be read: the run stops', async () => {
    const dev = withPages(theirs());
    const md5 = dev.pageTemplateMd5;
    // Only the read before the page is added fails: page 1 is the user's page then.
    dev.pageTemplateMd5 = async (path, page) => (path === NOTE && page === 1 && !dev.calls.some(c => c.startsWith('insertNotePage')) ? null : md5(path, page));
    const report = await run(dev, {page: 'add', save: false});
    expect(report).toMatchObject({outcome: 'not-read', failedStep: 'getNotePageTemplate'});
    expect(dev.writes()).toEqual([]);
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
      name: 'an item of the copy lies on another layer',
      words: 'the copy of the note did not read the same as the page (8 items read, 8 expected, 7 alike in every field, 7 alike by kind, layer and number)',
      prepare: dev => copyRead(dev, 1, els => els && els.map((el, i) => (i === 1 ? {...el, layerNum: 0} : el))),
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
    const report = await run(dev, {page: 'none'});
    expect(report.outcome).toBe('no-picture');
    expect(templateReportLine(report)).toBe(`The template picture could not be made, so nothing changed. (Stopped at: ${words}.)`);
    expect(dev.writes()).toEqual([]);
  });

  // ---- Third review (TASK-0096): a page is named only where the run asked for it, and twins refuse ----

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

  it('third review: the page after is alike but for one item: not a twin, and the run goes on', async () => {
    const dev = new StandIn(comicPage());
    const copy = clone(dev.note().pages[0]);
    copy.elements[1] = {...copy.elements[1], thickness: 7} as El;
    dev.note().pages.push(copy);
    dev.shown = clone(dev.note());
    const report = await run(dev, {page: 'add', save: false});
    expect(report.outcome).toBe('done');
  });


  // ---- Fourth review (TASK-0096): the old page goes only when every copy draws exactly what its original draws ----



});

describe('TASK-0112 Update this page on ordinary pages', () => {
  const SIZE = {width: 1920, height: 2560};
  const SMALL = PLUGIN + '/' + PICTURE_NOTE_FILE;
  const BEHIND = PLUGIN + '/' + BACKGROUND_FILE;
  type Options = {removeOldPage?: boolean};
  /** A run that is given the page's size, as makePageTemplate gives it, and keeps the old page unless told not to. */
  const update = (dev: StandIn, c: Partial<TemplateChoices> = {}, opts: Options = {removeOldPage: false}, size: {width: number; height: number} | undefined = SIZE) =>
    runTemplate(dev, {filePath: NOTE, page: 0, size}, choose({page: 'add', save: false, ...c}), PANEL_LAYERS, 'page', opts as TemplateOptions);
  /** A straight line of the user, not the plugin's. */
  const line = (layerNum: number): El => ({label: 'line' + n++, type: 700, layerNum, userData: '', geometry: {type: 'straightLine', penWidth: 576, penColor: 0, points: [{x: 100, y: 101}, {x: 901, y: 1803}]} as El['geometry']});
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
    ['another place', el => {
      const g = el.geometry as {points: {x: number; y: number}[]};
      return {...el, geometry: {...g, points: g.points.map(p => ({x: p.x + 3, y: p.y}))} as El['geometry']};
    }],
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
    runTemplate(dev, {filePath: NOTE, page: 0, size}, choose({page: 'add', save: false, ...c}), TICKS, 'page', {borders});
  const picture = (dev: StandIn) => (dev.files.get(PICTURE) as PngFile).md5;

  it('an empty page gets the line in its background too', async () => {
    const dev = new StandIn(movedPage());
    expect(await go(dev, {page: 'add'})).toMatchObject({outcome: 'done'});
    expect(picture(dev)).toBe('md5(white+mine+white+moved)');
    expect(dev.calls.some(c => c.startsWith('copyFile') || c.startsWith('createNote'))).toBe(false);
  });

  it('a chosen line that reads elsewhere by a few pixels stops the run before anything is made', async () => {
    const dev = new StandIn(movedPage());
    const report = await go(dev, {}, [{...BORDERS[0], a: {x: 100, y: 705}, b: {x: 900, y: 705}}]);
    expect(report).toMatchObject({outcome: 'page-changed', failedStep: 'a border line of your own could not be found again'});
    expect(dev.writes()).toEqual([]);
    expect(templateDrawLine(null, report)).toBe('No new page was made, as this page changed meanwhile.');
  });
});

describe('review of 2026-12-28: no way to lose ink', () => {
  const go = (dev: StandIn) => runTemplate(dev, {filePath: NOTE, page: 0, size: {width: 1920, height: 2560}}, choose({page: 'add', save: false}), PANEL_LAYERS, 'page');
  const sk = (layerNum: number, label: string, extra: Partial<El> = {}): El => ({...stroke(layerNum, extra), label});
  const small = (...els: El[]): StandIn => new StandIn({template: 'white', layers: clone(LAYERS), elements: [border(1), ...els]}, 1);
  const told = (report: Awaited<ReturnType<typeof runTemplate>>) => templateUnfinished(report, {drewLines: false});

  describe('1: the look of the two pages is compared before the removal', () => {

    describe('the soft edge of an old border beside a white line (TASK-0152)', () => {
      const gap: El = {label: 'gap', type: 700, layerNum: 1, userData: 'cp1|abc123|g1', geometry: {penWidth: 960, penColor: 254, points: [{x: 10, y: 20}, {x: 900, y: 20}]}} as El;

      const unused = (dev: StandIn) => dev.logs.filter(l => l.startsWith('template: the picture of the old template is not used'));

      it('writes no such line when the picture is used', async () => {
        const dev = small(gap, sk(2, 'ink'));
        await go(dev);
        expect(unused(dev)).toEqual([]);
      });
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

  describe('7: the layers of the old page', () => {
    const putBack = (dev: StandIn, refusals: number) => {
      const real = dev.setLayers;
      dev.setLayers = async (path, page, layers) => {
        const back = page === 0 && layers.find(l => l.isCurrentLayer)?.layerId === 0;
        return back && refusals-- > 0 ? false : real(path, page, layers);
      };
    };
    const page = (): StandIn => small(sk(2, 'ink'));

    it('tries again when putting them back is refused', async () => {
      const dev = page();
      putBack(dev, 1);
      const report = await go(dev);
      expect(report.layersNotPutBack).toBeUndefined();
      expect(dev.note().pages[0].layers.find(l => l.isCurrentLayer)?.layerId).toBe(0);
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
  });

});

describe('second review of 2026-12-28: repairs before a first try', () => {
  const SIZE = {width: 1920, height: 2560};
  const go = (dev: StandIn, borders: {layerNum: number; a: {x: number; y: number}; b: {x: number; y: number}; width: number; color: number}[] = [], ticks = PANEL_LAYERS) =>
    runTemplate(dev, {filePath: NOTE, page: 0, size: SIZE}, choose({page: 'add', save: false}), ticks, 'page', {borders});
  const sk = (layerNum: number, label: string, extra: Partial<El> = {}): El => ({...stroke(layerNum, extra), label});
  const lineAt = (label: string, layerNum: number, userData: string, y: number, color = 0, penWidth = 960): El =>
    ({label, type: 700, layerNum, userData, geometry: {type: 'straightLine', penWidth, penColor: color, points: [{x: 100, y}, {x: 900, y}]}}) as unknown as El;
  const small = (...els: El[]): StandIn => new StandIn({template: 'white', layers: clone(LAYERS), elements: [lineAt('plan', 1, 'cp1|abc123|b1', 900), ...els]}, 1);
  const told = (report: Awaited<ReturnType<typeof runTemplate>>) => templateUnfinished(report, {drewLines: false});

  describe('6 and 7: a call that ran out of time, and true words', () => {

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
  });
});

describe('a hidden Background Layer does not stop Draw (TASK-0197)', () => {
  const HIDDEN_TEMPLATE: Layer = {layerId: -1, name: 'Background Layer', isVisible: false};
  const hiddenOne = (template: string): Page => {
    const page = comicPage();
    return {...page, template, layers: [...page.layers.filter(l => l.layerId !== -1), HIDDEN_TEMPLATE]};
  };

  it.each(['ruled', 'style_white'])('adds a page over the template %s', async template => {
    const dev = new StandIn(hiddenOne(template));
    const report = await run(dev, {page: 'add'});
    expect(report.outcome).toBe('done');
  });
});

/**
 * TASK-0185: "Template" on a landscape page.
 */
describe('TASK-0185 Draw with "Template" on a landscape page', () => {
  const SIZES = [
    {width: 2560, height: 1920},
    {width: 1872, height: 1404},
  ];
  const landscape = (size: {width: number; height: number}): StandIn => {
    const dev = new StandIn(comicPage(), 1);
    dev.size = size;
    return dev;
  };
  const go = (dev: StandIn, c: Partial<TemplateChoices> = {page: 'add', save: false}) =>
    runTemplate(dev, {filePath: NOTE, page: 0, size: dev.size}, choose(c), PANEL_LAYERS, 'page');
  it.each(SIZES)('Add an empty page at $width x $height gives a page of that size', async size => {
    const dev = landscape(size);
    expect(await go(dev, {page: 'add', save: false})).toMatchObject({outcome: 'done', pageNumber: 2});
    expect(dev.note().pages).toHaveLength(3);
  });

  it.each(SIZES)('a template saved by name at $width x $height is made from a landscape small note', async size => {
    const dev = landscape(size);
    expect(await go(dev, {page: 'none'})).toMatchObject({outcome: 'done', saved: true});
    expect(dev.calls.filter(c => c.startsWith('createNote')).every(c => c.endsWith(' landscape'))).toBe(true);
    expect(dev.calls.some(c => c.startsWith('createNote'))).toBe(true);
  });

  type Point = {x: number; y: number};
  const line = (label: string, a: Point, b: Point, penColor = 0, part = 'b' + label, extra: Partial<El> = {}): El =>
    ({label, type: 700, layerNum: 1, userData: 'cp1|abc123|' + part, geometry: {type: 'straightLine', penWidth: 576, penColor, points: [a, b]}, ...extra}) as El;
  /** Panel lines near all four sides of the page, a slanted one and a white mark, and the user's own drawing. */
  const linedPage = ({width, height}: {width: number; height: number}): Page => ({
    template: 'white',
    layers: clone(LAYERS),
    elements: [
      line('top', {x: 90, y: 90}, {x: width - 90, y: 90}),
      line('foot', {x: 90, y: height - 90}, {x: width - 90, y: height - 90}),
      line('left', {x: 90, y: 90}, {x: 90, y: height - 90}),
      line('right', {x: width - 90, y: 90}, {x: width - 90, y: height - 90}),
      line('slant', {x: width - 700, y: 90}, {x: width - 500, y: height - 90}),
      line('gap', {x: 200, y: height / 2}, {x: width - 800, y: height / 2}, 254, 'w1'),
      {label: 'stroke1', type: 0, layerNum: 2, userData: '', pointCount: 30, contourCount: 8},
    ],
  });
  const PLANNED = ({width, height}: {width: number; height: number}): El[] => [
    line('planned', {x: width / 2, y: 90}, {x: width / 2, y: height - 90}, 0, 'b90', {pageNum: 0, layerNum: 0}),
  ];
  const RUNS = ['a template saved by name', 'a saved template with a planned line'] as const;
  it.each(SIZES.flatMap(size => RUNS.map(run => [run, size.width, size.height] as const)))(
    '%s at %i x %i puts every panel line within 1 px of its place in the small note',
    async (how, width, height) => {
      const size = {width, height};
      const dev = landscape(size);
      dev.note().pages[0] = {...linedPage(size), elements: linedPage(size).elements.map((el, i) => ({...el, numInPage: i, uuid: 'id-' + el.label}))};
      dev.shown = clone(dev.note());
      const sent: El[] = [];
      const insert = dev.insertElements;
      dev.insertElements = async (path, page, els) => {
        if (path === PLUGIN + '/' + PICTURE_NOTE_FILE) {
          sent.push(...(clone(els) as El[]));
        }
        return insert(path, page, els);
      };
      const planned = how === 'a saved template with a planned line' ? PLANNED(size) : [];
      const report =
        how === 'a template saved by name'
          ? await go(dev, {page: 'none'})
          : await runTemplate(dev, {filePath: NOTE, page: 0, size}, choose({page: 'none', save: true}), [], 'page', {pick: {goes: el => String(el.userData).startsWith('cp'), add: clone(planned) as unknown as DeviceElement[]}});
      expect(report.outcome).toBe('done');
      expect(dev.logs).toContain('template: picture made from a small note');
      const wanted = [...linedPage(size).elements.filter(el => el.type === 700), ...planned];
      expect(sent.map(el => el.userData).sort()).toEqual(wanted.map(el => el.userData).sort());
      for (const was of wanted) {
        const is = sent.find(el => el.userData === was.userData)!;
        const points = (el: El) => (el.geometry as {points: Point[]}).points;
        points(was).forEach((p, i) => {
          const q = points(is)[i];
          // The white mark, a level one, goes a pixel shorter at each end into the small note on purpose (TASK-0172).
          const along = was.label === 'gap' ? 2 : 1;
          expect([was.label, Math.abs(q.x - p.x) <= along, Math.abs(q.y - p.y) <= 1]).toEqual([was.label, true, true]);
        });
      }
    },
  );

  const UNFIT: [string, {width: number; height: number} | null][] = [
    ['of the other direction', {width: 1920, height: 2560}],
    ['of an unknown size', null],
  ];
  it.each(UNFIT.flatMap(u => ['add'].map(page => [u[0], page as 'add', u[1]] as const)))(
    'a new page %s is taken away and the old page stays (%s)',
    async (_name, page, added) => {
      const dev = landscape(SIZES[0]);
      dev.addedSize = added;
      const old = clone(dev.note().pages[0]);
      const report = await go(dev, {page, save: false});
      expect(report.outcome).toBe('wrong-background');
      expect(templateUnfinished(report, {drewLines: false})).toBeTruthy();
      expect(dev.note().pages[0]).toEqual(old);
      expect(dev.note().pages).toHaveLength(2);
    },
  );
});

/**
 * TASK-0194: the stand-in of "Update this page". The open note is also a file of bytes, as src/note-background.ts reads
 * one. An append adds to those bytes, and a reload shows the picture whose MD5 the newest footer names for the page.
 * Deleting with deleteOpenPageItems keeps the hidden originals of partly erased strokes, as the Supernote does;
 * deleteElements would not, so no run may call it on the user's note.
 */
class NoteStandIn extends StandIn {
  bytes = backgroundNote([{records: [Uint8Array.from([1, 2, 3])]}, {}]);
  readonly first = this.bytes.slice();
  pngs = new Map<string, Uint8Array>();
  backup: Uint8Array | null = null;
  marks: RunMark[] = [];
  /** How the append goes: whole, only a part and then an error, or other bytes than were sent with a "yes". */
  write: 'whole' | 'part' | 'other' = 'whole';
  /** A reload leaves the screen as it was. */
  staleReload = false;
  /** Something the note app does between the read of the file and the append. */
  meanwhile: (() => void) | null = null;

  private pngOfPage(path: string): Uint8Array | null {
    const f = this.files.get(path);
    return f && f.kind === 'png' ? this.written.get(path) ?? this.pngs.get(path) ?? pngOf(this.size.width, this.size.height, f.md5) : null;
  }
  fileNumber = async () => 77;
  fileSize = async (path: string) => (path === NOTE ? this.bytes.length : this.pngOfPage(path)?.length ?? null);
  readRange = async (path: string, start: number, length: number) => (path === NOTE ? this.bytes : this.pngOfPage(path))?.slice(start, start + length) ?? null;
  keepBackup = async () => {
    this.calls.push('keepBackup');
    this.backup = this.bytes.slice();
    return true;
  };
  keepRunMark = async (mark: RunMark) => {
    this.calls.push(mark.append ? 'run.json with the length' : 'run.json');
    this.marks.push(mark);
    if (mark.append) {
      this.meanwhile?.();
    }
    return true;
  };
  appendToNote = async (_path: string, length: number, end: Uint8Array, data: Uint8Array) => {
    this.calls.push('appendToNote');
    if (this.bytes.length !== length || !sameBytes(this.bytes.subarray(length - end.length), end)) {
      return false;
    }
    const sent = this.write === 'part' ? data.subarray(0, 100) : this.write === 'other' ? data.map((v, i) => (i === 300 ? v ^ 1 : v)) : data;
    this.bytes = Uint8Array.from([...Array.from(this.bytes), ...Array.from(sent)]);
    return this.write === 'part' ? null : true;
  };
  cutNote = async (_path: string, length: number) => {
    this.calls.push('cutNote');
    this.bytes = this.bytes.slice(0, length);
    return true;
  };
  /** The MD5 in the page block that the newest footer names for the first page. */
  namedMd5(): string {
    const text = String.fromCharCode(...Array.from(this.bytes));
    const int = (at: number) => new DataView(this.bytes.buffer, this.bytes.byteOffset + at, 4).getInt32(0, true);
    const block = (at: number) => text.slice(at + 4, at + 4 + int(at));
    const page = Number(/<PAGE1:(\d+)>/.exec(block(int(this.bytes.length - 4)))![1]);
    return /<PAGESTYLEMD5:([^>]*)>/.exec(block(page))![1];
  }
  private readonly plainReload = this.reload;
  reloadNow = async () => {
    const md5 = this.namedMd5();
    if (md5 !== '0' && !this.staleReload) {
      this.note().pages[0].template = md5.replace(/_77$/, '');
    }
    return this.plainReload();
  };

  constructor(page: Page = comicPage()) {
    super(page, 1);
    this.reload = this.reloadNow;
  }
}

describe('TASK-0194 Update this page gives the open page a new background in the note file', () => {
  const items = (dev: StandIn) => dev.note().pages[0].elements.map(el => el.label);
  const update = (dev: NoteStandIn, opts: TemplateOptions = {}, ticks = PANEL_LAYERS) => runTemplate(dev, {filePath: NOTE, page: 0, size: dev.size}, choose({page: 'update', save: false}), ticks, 'page', opts);
  const erasedAnd = (): Page => {
    const page = comicPage();
    const more: El[] = [
      {label: 'piece', type: 0, layerNum: 1, userData: '', pointCount: -1, contourCount: 3},
      {label: 'heading', type: 100, layerNum: 0, userData: ''},
      {label: 'image', type: 200, layerNum: 0, userData: ''},
      {label: 'words', type: 500, layerNum: 0, userData: ''},
      {label: 'link', type: 600, layerNum: 0, userData: ''},
      {label: 'star', type: 800, layerNum: 0, userData: ''},
    ];
    return {...page, elements: [...page.elements, ...more]};
  };
  const PLUGINS = ['border0', 'border2', 'white3', 'border6'];
  const nothingWritten = (dev: NoteStandIn) => {
    expect(dev.bytes).toEqual(dev.first);
    expect(dev.calls.some(c => c.startsWith('deletePageElements') || c === 'reloadFile' || c === 'insertNotePage')).toBe(false);
    expect(items(dev)).toEqual(items(new NoteStandIn()));
  };

  it('adds to the note file, then takes off only the lines the picture holds, and everything else stays', async () => {
    const dev = new NoteStandIn(erasedAnd());
    const all = items(dev);
    const report = await update(dev);
    expect(report).toMatchObject({outcome: 'done', page: 'update', pageNumber: 1});
    expect(dev.bytes.subarray(0, dev.first.length)).toEqual(dev.first);
    expect(dev.backup).toEqual(dev.first);
    expect(dev.note().pages).toHaveLength(2);
    expect(dev.note().pages[0].template).toBe(PANELS_MD5);
    expect(items(dev)).toEqual(all.filter(l => !PLUGINS.includes(l)));
    expect(dev.calls.some(c => /insertNotePage|removeNotePage|insertLayer|clearLayerElements \d+ in \/storage|^deleteElements .*Note/.test(c))).toBe(false);
    expect(dev.note().pages[0].layers.find(l => l.isCurrentLayer)?.layerId).toBe(0);
    expect(dev.marks.map(m => [m.note, m.page, !!m.append])).toEqual([[NOTE, 0, true], [NOTE, 0, false]]);
    const order = dev.calls.filter(c => /^(panelPicture|keepBackup|run\.json|appendToNote|reloadFile|deletePageElements)/.test(c)).map(c => c.replace(/ \d.*$/, ''));
    expect(order).toEqual(['panelPicture -> ' + PICTURE.replace(/ .*/, ''), 'keepBackup', 'run.json with the length', 'appendToNote', 'run.json', 'reloadFile', 'deletePageElements']);
    for (const name of ['the note saved', 'the note backed up', 'the background changed', 'the lines deleted']) {
      expect(dev.logs.some(l => l.startsWith('template: part "' + name + '"'))).toBe(true);
    }
    expect(templateUnfinished(report, {drewLines: false})).toBeNull();
  });

  it('"Replace" after a "Layer" Draw changes the background and takes no line off the page (TASK-0200)', async () => {
    const dev = new NoteStandIn(erasedAnd());
    const all = items(dev);
    const report = await update(dev, {keepLines: true});
    expect(report).toMatchObject({outcome: 'done', page: 'update'});
    expect(dev.note().pages[0].template).toBe(PANELS_MD5);
    expect(items(dev)).toEqual(all);
    expect(dev.calls.some(c => c.startsWith('deletePageElements'))).toBe(false);
    expect(dev.backup).toEqual(dev.first);
  });

  it.each([
    [2560, 1920, 1],
    [1872, 1404, 1],
    [2560, 1920, 4 / 3],
    [1920, 2560, 4 / 3],
  ])('"Replace" changes the background of a %d x %d page with the tablet held at %d and takes nothing off it (TASK-0200)', async (width, height, held) => {
    const dev = new NoteStandIn(erasedAnd());
    dev.size = {width, height};
    const all = items(dev);
    expect(await update(dev, {keepLines: true, held})).toMatchObject({outcome: 'done', page: 'update'});
    expect(dev.note().pages[0].template).toBe(PANELS_MD5);
    expect(items(dev)).toEqual(all);
    expect(dev.calls.some(c => c.startsWith('deletePageElements'))).toBe(false);
  });

  it('takes the user\'s own border line that is in the picture off the page, and no other line of theirs', async () => {
    const lineAt = (label: string, userData: string, y: number): El =>
      ({label, type: 700, layerNum: 0, userData, geometry: {type: 'straightLine', penWidth: 960, penColor: 0, points: [{x: 100, y}, {x: 900, y}]}}) as unknown as El;
    const page = comicPage();
    const dev = new NoteStandIn({...page, elements: [...page.elements, lineAt('mine', '', 700), lineAt('sketch', '', 300)]});
    const report = await update(dev, {borders: [{layerNum: 0, a: {x: 100, y: 700}, b: {x: 900, y: 700}, width: 960, color: 0}]}, [1, 0]);
    expect(report.outcome).toBe('done');
    expect(dev.note().pages[0].template).toContain('mine');
    expect(items(dev)).toContain('sketch');
    expect(items(dev)).not.toContain('mine');
  });

  /** A comic page whose items have the sizes a Supernote gives, with a border line of the user's and a sketch line. */
  const sized = (): Page => {
    const lineAt = (label: string, userData: string, y: number): El =>
      ({label, type: 700, layerNum: 0, userData, geometry: {type: 'straightLine', penWidth: 960, penColor: 0, points: [{x: 100, y}, {x: 900, y}]}}) as unknown as El;
    const page = comicPage();
    const elements = [...page.elements, lineAt('mine', '', 700), lineAt('sketch', '', 300)].map((el, i) => {
      if (el.type === 0) {
        return {...el, thickness: 600, recognizeResult: {up_left_point_x: 30, up_left_point_y: 60, down_right_point_x: 90, down_right_point_y: 120}};
      }
      const geo = el.geometry as {points?: unknown; penWidth: number};
      return worked({...el, geometry: {type: 'straightLine', points: [{x: 100, y: 800 + 40 * i}, {x: 900, y: 800 + 40 * i}], ...geo} as El['geometry']});
    });
    return {...page, elements};
  };
  const MINE: TemplateOptions = {borders: [{layerNum: 0, a: {x: 100, y: 700}, b: {x: 900, y: 700}, width: 960, color: 0}]};

  describe.each<[string, {width: number; height: number}]>([
    ['upright', {width: 1920, height: 2560}],
    ['landscape', {width: 2560, height: 1920}],
  ])('a %s note with the tablet held the other way (TASK-0194, found on a Manta with 1.0.2)', (_how, size) => {
    const held = () => {
      const dev = new NoteStandIn(sized());
      dev.size = size;
      dev.held = 4 / 3;
      return dev;
    };

    it('paints the picture and takes the lines of the panels off, with no other note made', async () => {
      const dev = held();
      expect((await update(dev, MINE, [1, 0])).outcome).toBe('done');
      expect(dev.calls.some(c => c.startsWith('createNote') || c.startsWith('copyFile ' + NOTE) || c.startsWith('insertElements'))).toBe(false);
      expect(dev.note().pages[0].template).toContain('mine');
      expect(items(dev)).toContain('sketch');
      expect(items(dev).filter(l => l === 'mine' || l.startsWith('border') || l.startsWith('white'))).toEqual([]);
    });

  });

  it('sends a text box of a saved template to the small note at its own size, held the other way (TASK-0194)', async () => {
    const textBox = {textRect: {left: 300, top: 600, right: 900, bottom: 750}, fontSize: 72, textContentFull: 'words'};
    const page = comicPage();
    const dev = new NoteStandIn({...page, elements: [...page.elements, {label: 'words', type: 500, layerNum: 0, userData: '', textBox} as El]});
    dev.held = 4 / 3;
    let sentBox: unknown;
    const insert = dev.insertElements;
    dev.insertElements = async (path, at, els) => {
      sentBox = els.find(el => el.type === 500)?.textBox;
      return insert(path, at, els);
    };
    const report = await runTemplate(dev, {filePath: NOTE, page: 0, size: dev.size}, choose({page: 'none'}), [], 'page', {pick: {goes: el => el.type === 500, add: []}, held: 4 / 3});
    expect(report).toMatchObject({outcome: 'done', saved: true});
    expect(dev.logs).toContain('template: picture made from a small note');
    expect(sentBox).toEqual(textBox);
  });


  it('writes nothing when the note cannot be backed up, and says so', async () => {
    const dev = new NoteStandIn();
    dev.keepBackup = async () => false;
    const report = await update(dev);
    expect(report.outcome).toBe('no-backup');
    expect(templateUnfinished(report, {drewLines: false})).toMatch('could not be backed up');
    nothingWritten(dev);
  });

  it('changes the background of a note file of another version too (TASK-0197)', async () => {
    const dev = new NoteStandIn();
    dev.bytes.set([...'20230015'].map(c => c.charCodeAt(0)), 'noteSN_FILE_VER_'.length);
    dev.first.set(dev.bytes);
    const report = await update(dev);
    expect(report.outcome).toBe('done');
    expect(dev.calls).toContain('reloadFile');
  });

  it('writes nothing when the note app saved after the file was read', async () => {
    const dev = new NoteStandIn();
    dev.meanwhile = () => (dev.bytes = Uint8Array.from([...Array.from(dev.bytes), 7]));
    const report = await update(dev);
    expect(report.outcome).toBe('page-changed');
    expect(dev.bytes).toEqual(Uint8Array.from([...Array.from(dev.first), 7]));
    expect(dev.calls).not.toContain('cutNote');
    expect(dev.calls).not.toContain('reloadFile');
    expect(dev.marks[dev.marks.length - 1].append).toBeUndefined();
  });

  it('writes nothing when another page is on the screen by the time of the write', async () => {
    const dev = new NoteStandIn();
    dev.meanwhile = () => (dev.open = {filePath: NOTE, page: 1});
    expect((await update(dev)).outcome).toBe('page-changed');
    expect(dev.calls).not.toContain('appendToNote');
    expect(dev.bytes).toEqual(dev.first);
  });

  it.each(['part', 'other'] as const)('cuts the file back when the added bytes do not read back (%s)', async write => {
    const dev = new NoteStandIn();
    dev.write = write;
    const report = await update(dev);
    expect(report.outcome).toBe('not-changed');
    expect(dev.calls).toContain('cutNote');
    expect(dev.bytes).toEqual(dev.first);
    expect(dev.calls).not.toContain('reloadFile');
    expect(dev.marks[dev.marks.length - 1].append).toBeUndefined();
  });

  it.each(['stale', 'refused'])('deletes nothing and cuts nothing when the page does not show the new picture (%s reload)', async how => {
    const dev = new NoteStandIn();
    dev.staleReload = how === 'stale';
    if (how === 'refused') {
      dev.fails.add('reload' as FailName);
      dev.reload = async () => false;
    }
    const report = await update(dev);
    expect(report.outcome).toBe('not-shown');
    expect(dev.bytes.length).toBeGreaterThan(dev.first.length);
    expect(dev.calls).not.toContain('cutNote');
    expect(dev.calls.some(c => c.startsWith('deletePageElements'))).toBe(false);
    expect(items(dev)).toEqual(items(new NoteStandIn()));
    expect(templateUnfinished(report, {drewLines: false})).toBeTruthy();
  });

  it('says the lines are left when a delete fails, and puts the layers back', async () => {
    const dev = new NoteStandIn();
    dev.fails.add('deleteOpenPageItems');
    const report = await update(dev);
    expect(report.outcome).toBe('lines-left');
    expect(items(dev)).toEqual(items(new NoteStandIn()));
    expect(dev.note().pages[0].layers.find(l => l.isCurrentLayer)?.layerId).toBe(0);
    expect(templateUnfinished(report, {drewLines: false})).toBeTruthy();
  });

  it('deletes nothing on a page that was turned away after the reload', async () => {
    const dev = new NoteStandIn();
    const reload = dev.reload;
    dev.reload = async () => {
      const ok = await reload();
      dev.open = {filePath: NOTE, page: 1};
      return ok;
    };
    const report = await update(dev);
    expect(report.outcome).not.toBe('done');
    expect(dev.calls.some(c => c.startsWith('deletePageElements'))).toBe(false);
  });

  it('changes a landscape page, and refuses a picture that is not of the page\'s size', async () => {
    const wide = new NoteStandIn();
    wide.size = {width: 2560, height: 1920};
    expect((await update(wide)).outcome).toBe('done');
    const unfit = new NoteStandIn();
    unfit.size = {width: 2560, height: 1920};
    unfit.pngs.set(PICTURE, pngOf(1920, 2560));
    expect((await update(unfit)).outcome).toBe('refused');
    nothingWritten(unfit);
  });
});

describe('TASK-0203 Update this page takes the emptied panel layer away', () => {
  const update = (dev: NoteStandIn, opts: TemplateOptions = {}) => runTemplate(dev, {filePath: NOTE, page: 0, size: dev.size}, choose({page: 'update', save: false}), PANEL_LAYERS, 'page', opts);
  /** Panels holds nothing but this plugin's lines, unless `more` puts something on it. */
  const linesOnly = (more: El[] = [], layers: Layer[] = LAYERS): Page => {
    n = 0;
    return {template: 'white', layers: clone(layers), elements: [border(1), border(1), white(1), stroke(2), stroke(0), border(1), ...more]};
  };
  const openOn = (id: number): Layer[] => LAYERS.map(l => ({...l, isCurrentLayer: l.layerId === id}));
  const layerIds = (dev: StandIn) => dev.note().pages[0].layers.map(l => l.layerId);
  const deletes = (dev: StandIn) => dev.calls.filter(c => c.startsWith('deleteLayers'));
  const stays = (dev: StandIn) => {
    expect(deletes(dev)).toEqual([]);
    expect(layerIds(dev)).toEqual([2, 1, 0, -1]);
  };
  const done = async (dev: NoteStandIn) => {
    const report = await update(dev);
    expect(report).toMatchObject({outcome: 'done', failedStep: null});
    expect(report.layersNotPutBack).toBeUndefined();
    expect(templateUnfinished(report, {drewLines: false})).toBeNull();
    return report;
  };

  it('deletes it as the last step, after the lines and a fresh read, and has the note read again', async () => {
    const dev = new NoteStandIn(linesOnly());
    await done(dev);
    expect(layerIds(dev)).toEqual([2, 0, -1]);
    expect(dev.note().pages[0].elements.map(el => el.layerNum)).toEqual([2, 0]);
    const after = dev.calls.slice(dev.calls.findIndex(c => c.startsWith('deletePageElements')));
    expect(after.filter(c => /^(saveNote|deletePageElements|modifyLayers|getLayers|getElements|deleteLayers|reloadFile)/.test(c))).toEqual([
      'deletePageElements 0 layer 1 0,1,2,5',
      // The lines deleted and the layers put back as they were.
      'saveNote',
      'getLayers 0',
      'saveNote',
      'modifyLayers 0 open 0',
      'getLayers 0',
      // The empty layers.
      'saveNote',
      'getLayers 0',
      'getElements note 0',
      'deleteLayers 0 1',
      'reloadFile',
      'getLayers 0',
    ]);
    expect(dev.logs).toContain('template: layers before: 2 "Ink", 1 "Panels", 0 "Main Layer" open, -1 "Background Layer"');
    expect(dev.logs.some(l => l.startsWith('template: deleteLayers 1: ok'))).toBe(true);
    expect(dev.logs).toContain('template: layers after: 2 "Ink", 0 "Main Layer" open, -1 "Background Layer"');
  });

  it('opens another layer first when the emptied one is the open one', async () => {
    const dev = new NoteStandIn(linesOnly([], openOn(1)));
    await done(dev);
    expect(layerIds(dev)).toEqual([2, 0, -1]);
    expect(dev.note().pages[0].layers.find(l => l.isCurrentLayer)?.layerId).toBe(0);
    const at = dev.calls.findIndex(c => c.startsWith('deleteLayers'));
    expect(dev.calls.slice(0, at).filter(c => c.startsWith('modifyLayers')).pop()).toBe('modifyLayers 0 open 0');
  });

  /** This plugin's shape mark on Panels; `counter` makes the newer one count. */
  const mark = (counter: number, shapes: number, layerNum = 1): El => {
    const shape = {corners: [{x: 200, y: 200}, {x: 800, y: 200}, {x: 800, y: 1000}, {x: 200, y: 1000}], widths: {top: 6, right: 6, bottom: 6, left: 6}};
    const size = {width: 1920, height: 2560};
    return {label: 'mark' + counter, type: 700, layerNum, userData: 'cp1|abc123|s2|' + shapeMarkSettings(counter, size, shapes ? [shape as never] : []), geometry: {penWidth: 100, penColor: 254}};
  };
  const marksLeft = (dev: StandIn) => dev.note().pages[0].elements.filter(el => isShapeMark(el.userData)).map(el => el.label);

  it.each<[string, El[]]>([
    ['a mark with no shapes', [mark(1, 0)]],
    ['a mark that holds a shape', [mark(1, 1)]],
    ['an older and a newer mark', [mark(2, 1), mark(1, 1)]],
  ])('%s goes with the lines, and the layer goes (TASK-0211)', async (_what, marks) => {
    const dev = new NoteStandIn(linesOnly(marks));
    await done(dev);
    expect(marksLeft(dev)).toEqual([]);
    expect(layerIds(dev)).toEqual([2, 0, -1]);
  });

  it('a layer that 1.0.6 left with only such a mark goes with it', async () => {
    const dev = new NoteStandIn({template: 'white', layers: clone(LAYERS), elements: [mark(1, 0), stroke(2)]});
    await done(dev);
    expect(marksLeft(dev)).toEqual([]);
    expect(layerIds(dev)).toEqual([2, 0, -1]);
  });

  it('keeps the shapes inside the new background, byte for byte, with no item of this plugin left on a layer (TASK-0211)', async () => {
    const size = {width: 1920, height: 2560};
    const shape = {corners: [{x: 200, y: 200}, {x: 800, y: 200}, {x: 800, y: 1000}, {x: 200, y: 1000}], widths: {top: 6, right: 6, bottom: 6, left: 6}} as KeptShape;
    const dev = new NoteStandIn(linesOnly([mark(1, 1)]));
    await update(dev, {shapes: {keyword: SHAPE_BLOCK_KEYWORD, text: shapeBlockText(size, [shape])}});
    expect(marksLeft(dev)).toEqual([]);
    expect(layerIds(dev)).toEqual([2, 0, -1]);
    const [png] = [...dev.written.values()];
    // The note holds the whole picture as it lies in the plugin's folder, and the next opening reads the shapes from it.
    expect(Buffer.from(dev.bytes).includes(Buffer.from(png))).toBe(true);
    const file = {size: dev.bytes.length, read: async (from: number, to: number) => dev.bytes.subarray(from, to)};
    expect(readShapeBlock(await backgroundText(file, 0, SHAPE_BLOCK_KEYWORD), size)).toEqual([shape]);
  });

  it('keeps the panels in a second text block, behind the one of the shapes, and writes the picture once (TASK-0216)', async () => {
    const dev = new NoteStandIn(linesOnly());
    const writes: Uint8Array[] = [];
    const write = dev.writeFile.bind(dev);
    dev.writeFile = async (path, bytes) => {
      writes.push(bytes);
      return write(path, bytes);
    };
    await update(dev, {shapes: {keyword: SHAPE_BLOCK_KEYWORD, text: 's1|x'}, panels: {keyword: 'ComicPanels panels', text: 'p1|y'}});
    const file = {size: dev.bytes.length, read: async (from: number, to: number) => dev.bytes.subarray(from, to)};
    expect(await backgroundTexts(file, 0, [SHAPE_BLOCK_KEYWORD, 'ComicPanels panels'])).toEqual(['s1|x', 'p1|y']);
    // Earlier versions look for the shapes: their block stays the first.
    const png = Buffer.from(writes[writes.length - 1]);
    expect(png.indexOf(SHAPE_BLOCK_KEYWORD)).toBeLessThan(png.indexOf('ComicPanels panels'));
    expect(writes.filter(w => Buffer.from(w).includes('ComicPanels panels'))).toHaveLength(1);
  });

  it('writes nothing into the note when the shapes cannot be put into the picture (TASK-0211)', async () => {
    const dev = new NoteStandIn(linesOnly());
    dev.writeFile = async () => false;
    const report = await update(dev, {shapes: {keyword: SHAPE_BLOCK_KEYWORD, text: 's1|x'}});
    expect(report).toMatchObject({outcome: 'no-picture', failedStep: expect.stringContaining('shapes')});
    expect(dev.calls).not.toContain('appendToNote');
  });

  it.each<[string, Partial<El>]>([
    ['a pen stroke', {type: 0, pointCount: 30, contourCount: 8}],
    ['a partly erased stroke', {type: 0, pointCount: -1, contourCount: 3}],
    ['a heading', {type: 100}],
    ['a picture', {type: 200}],
    ['a text box', {type: 500}],
    ['a link', {type: 600}],
    ["a line of the user's", {type: 700, geometry: {penWidth: 576, penColor: 0}}],
    ['a star', {type: 800}],
    ['an item of a kind the plugin does not know', {type: 4242}],
  ])('keeps the layer with %s on it', async (_what, item) => {
    const dev = new NoteStandIn(linesOnly([{label: 'kept', layerNum: 1, userData: '', type: 0, ...item} as El]));
    await done(dev);
    stays(dev);
    expect(dev.note().pages[0].elements.map(el => el.label)).toContain('kept');
  });

  it('keeps every layer when an item does not say its layer', async () => {
    const dev = new NoteStandIn(linesOnly([{label: 'lost', type: 900, userData: ''} as El]));
    await done(dev);
    stays(dev);
  });

  it('takes away an empty "Panels" it took no line off, and another layer it took its lines off', async () => {
    const empty = new NoteStandIn({template: 'white', layers: clone(LAYERS), elements: [stroke(0)]});
    await done(empty);
    expect(layerIds(empty)).toEqual([2, 0, -1]);
    const named = new NoteStandIn(linesOnly([], LAYERS.map(l => (l.layerId === 1 ? {...l, name: 'Borders'} : l))));
    await done(named);
    expect(layerIds(named)).toEqual([2, 0, -1]);
  });

  it('keeps an empty layer of another name that it took no line of its own off', async () => {
    const dev = new NoteStandIn({template: 'white', layers: LAYERS.map(l => (l.layerId === 1 ? {...l, name: 'Borders'} : l)), elements: [stroke(0)]});
    await done(dev);
    stays(dev);
  });

  it('never takes Main Layer, emptied or not', async () => {
    const dev = new NoteStandIn({template: 'white', layers: [MAIN], elements: [border(0), border(0)]});
    await done(dev);
    expect(deletes(dev)).toEqual([]);
    expect(layerIds(dev)).toEqual([0]);
  });

  it('keeps a hidden layer', async () => {
    const dev = new NoteStandIn(linesOnly([], LAYERS.map(l => (l.layerId === 1 ? {...l, isVisible: false} : l))));
    await done(dev);
    stays(dev);
  });

  it('keeps the layer of "Replace", which holds the panels, and an empty one too', async () => {
    const dev = new NoteStandIn({template: 'white', layers: clone(LAYERS), elements: [stroke(0)]});
    expect((await update(dev, {keepLines: true})).outcome).toBe('done');
    stays(dev);
  });

  /** Makes something go wrong once the lines are deleted and the layers are put back. */
  const onceTheLinesAreGone = (dev: NoteStandIn, spoil: () => void) => {
    const log = dev.log;
    dev.log = text => {
      log(text);
      if (text.startsWith('template: part "the lines deleted"')) {
        spoil();
      }
    };
  };

  it.each<[string, (dev: NoteStandIn) => void]>([
    ['the note cannot be saved', dev => (dev.saveNote = async () => false)],
    ['the items cannot be read', dev => (dev.elements = async () => null)],
    ['the layers cannot be read', dev => (dev.layers = async () => null)],
  ])('keeps the layer when %s, and the Draw is done', async (_what, spoil) => {
    const dev = new NoteStandIn(linesOnly());
    onceTheLinesAreGone(dev, () => spoil(dev));
    await done(dev);
    stays(dev);
  });

  it('keeps the layer when another page is shown after the lines were deleted', async () => {
    const dev = new NoteStandIn(linesOnly());
    onceTheLinesAreGone(dev, () => (dev.open = {filePath: NOTE, page: 1}));
    await done(dev);
    stays(dev);
  });

  it('keeps the open layer when no other layer can be opened', async () => {
    const dev = new NoteStandIn(linesOnly([], openOn(1).map(l => (l.layerId === 0 || l.layerId === 2 ? {...l, isVisible: false} : l))));
    await done(dev);
    stays(dev);
  });

  it('a refused delete leaves the Draw done, and only the log says it', async () => {
    const dev = new NoteStandIn(linesOnly());
    dev.fails.add('deleteLayers');
    await done(dev);
    expect(layerIds(dev)).toEqual([2, 1, 0, -1]);
    expect(dev.logs).toContain('template: the empty layers stay: the Supernote did not delete them');
  });

  it('a delete with no answer leaves the Draw done after its time limit', async () => {
    jest.useFakeTimers();
    try {
      const dev = new NoteStandIn(linesOnly());
      dev.deleteLayers = () => new Promise<boolean>(() => {});
      const running = done(dev);
      await jest.advanceTimersByTimeAsync(CALL_LIMIT_MS + 1000);
      await running;
      expect(dev.logs).toContain('template: deleteLayers gave no answer in 30 s');
      expect(dev.logs).toContain('template: the empty layers stay: threw: deleteLayers gave no answer');    } finally {
      jest.useRealTimers();
    }
  });

  it('a "Layer" Draw afterwards makes "Panels" again, also when it was the ticked and picked layer', async () => {
    const dev = new NoteStandIn(linesOnly());
    await done(dev);
    const left = dev.note().pages[0].layers;
    const choice = defaultLayerChoice(left);
    expect(choice).toEqual({kind: 'new', name: 'Panels'});
    expect(resolveLayerChoice(left, choice)).toEqual({layerId: 1, name: 'Panels', exists: false});
    // The tick remembered by name finds no layer and ticks nothing else.
    const ticks = sourcesAfterRemember(panelChoices(left, {layerIds: [], names: []}), {template: true, layers: [{name: 'Panels', layerId: 1}]}, {template: true, layers: []});
    expect(ticks).toEqual({template: true, layers: []});
  });
});
