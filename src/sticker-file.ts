/**
 * "Update this page" copies a layer of the drawing with a .sticker file that the plugin writes itself from the saved note
 * (TASK-0151), so the Supernote's sticker save, which needs a tap in the lasso menu after each restart, is not called.
 * This file makes those bytes from a note file of the layout noteSN_FILE_VER_20260016, and compares the strokes of the new
 * page with their originals. No device call and no node or React Native API: the bytes come from the reader passed in.
 * It keeps the note's own bytes: each stroke record is copied as it is, except the layer number, which is 0 in every
 * sticker the Supernote's own stickers were read from. Anything it does not know is refused, never left out in silence.
 * A heading and a link on strokes go in too: the note app gives the pasted strokes new numbers, writes those into the
 * heading or link, and writes the block the note file keeps for it anew (seen on a Supernote, TASK-0151).
 * A layer it refuses goes the way of the lasso (`carry-run.ts`).
 */
/* eslint-disable no-bitwise -- bytes are put together and taken apart here */

import {drawnWidth} from './erased';
import type {Rect} from './geometry';
import {parseStroke, pixelPoint} from './note-file';

/** The bytes of a file, in slices: end is not included. The same shape as ByteReader in src/note-file.ts. */
export interface ByteReader {
  size: number;
  read(start: number, end: number): Promise<Uint8Array>;
}

export const NOTE_LAYOUT = 'noteSN_FILE_VER_20260016';
/** The layers of a page in a note file, by layer id. */
export const LAYERS = ['MAINLAYER', 'LAYER1', 'LAYER2', 'LAYER3'] as const;

/** Nothing in a note is bigger than this, so a larger length means the reading is out of step. */
const MAX_BLOCK = 64 * 1024 * 1024;
/** Pens whose records draw nothing: erasers (3, 4) and one more kind (9) the Supernote drops when it writes a sticker. */
const NO_INK_PENS = [3, 4, 9];
/** The pens seen on real pages and in real stickers. */
const INK_PENS = [1, 10, 11, 15, 16];
/** From this number on the record's type field names a heading, picture, text box or link. */
const FIRST_OBJECT_TYPE = 1000000;
const HIDDEN = -4;
/** The colour byte of a pixel with nothing on it, in a packed picture. */
const CLEAR = 0x62;
const ERASER_COLOR = 255;
/** What an eraser stroke did: removed whole strokes, cut strokes, or took a lasso's strokes away. */
const ERASER_CODES = [601, 602, 604];
export const PAGE_AT = 28;
export const LAYER_AT = 44;
/** The parts of a record the Supernote writes anew when it places a sticker (seen on a Supernote, TASK-0151). */
const SET_ON_INSERT = ['page', 'num', 'code'];
/** The element types of the plugin library that a sticker from the note file may hold: pen stroke, straight line, star. */
const STROKE_TYPES = [0, 700, 800];
/** The element types of a heading and a link, which name strokes, and the name the note file gives the block of each. */
const BLOCK_OF_TYPE: Record<number, NoteMark['kind']> = {100: 'TITLE', 600: 'LINKO'};
/**
 * The element types of a picture and a text box, and the type their record carries. A picture's record holds its images
 * itself, so nothing of it stays behind with the old page (seen on a Supernote, TASK-0151).
 */
const PICTURE_TYPE = 200;
const TEXT_BOX_TYPE = 500;
const PICTURE_RECORD = 2000000;
const TEXT_BOX_RECORD = 5000000;
const BOX_RECORD_OF_TYPE: Record<number, number> = {[PICTURE_TYPE]: PICTURE_RECORD, [TEXT_BOX_TYPE]: TEXT_BOX_RECORD};
/** The values of the list after the type of a picture or text box record, by their position. */
const [FONT_SIZE_AT, FITTED_AT] = [10, 14];
const IMAGES_AT = [12, 13];
/** A picture's place on the page, and the image as it is shown there, among those values. */
const [PLACE_AT, SHOWN_AT] = [4, 13];
/** How an image in a picture's record starts: the first four bytes of a PNG. */
const PNG_START = '\x89PNG';
/**
 * How far the other number that follows a text box's font size may lie from the old one at the new size. It went from 103
 * to 105 when the size went from 72 to 72.5625.
 */
const FITTED_ROOM = 2;
/** A five-point star, and the pen its record carries (seen on a Supernote, TASK-0151). */
const STAR_TYPE = 800;
const STAR_PEN = 5;
/**
 * The only words of a link's block that may differ on a copy: "none" on the old page, empty on the new one. Seen on a
 * Supernote with a link on strokes, which has no text, and the copied link still went to its target (TASK-0151).
 */
const EMPTIED_LINK_WORDS = ['FONTPATH', 'FULLTEXT', 'SHOWTEXT'];

/** What the maker needs to know of one record. */
export interface RecordFacts {
  num: number;
  pen: number;
  color: number;
  layer: number;
  /** 0 for a stroke in sight, -4 for one hidden behind its pieces. */
  status: number;
  code: number;
  /** The number of the hidden stroke this one is a piece of, or -1. */
  original: number;
  points: number;
  outlines: number;
  /** 0 for a pen stroke, 1000000 and up for a heading, picture, text box or link. */
  type: number;
  /** The kind of straight line, circle or star, or "others". */
  shape: string;
}

/** Where each named field of a record lies: [first byte, the byte after it]. */
export type Spans = Record<string, [number, number]>;

class Cursor {
  at = 0;
  spans: Spans = {};
  private named = 0;
  /** Names the bytes read since the last name. */
  name(field: string): void {
    this.spans[field] = [this.named, this.at];
    this.named = this.at;
  }
  private bytes: Uint8Array;
  private view: DataView;
  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  skip(size: number): void {
    if (size < 0 || this.at + size > this.bytes.length) {
      throw new Error('the record ends at byte ' + this.bytes.length + ', and byte ' + (this.at + size) + ' is wanted');
    }
    this.at += size;
  }
  int(): number {
    this.skip(4);
    return this.view.getInt32(this.at - 4, true);
  }
  count(size: number): number {
    const n = this.int();
    if (n < 0 || n * size > this.bytes.length - this.at) {
      throw new Error('a count of ' + n + ' does not fit, at byte ' + (this.at - 4));
    }
    return n;
  }
  sameOrNone(n: number, size: number, what: string): void {
    const count = this.count(size);
    if (count !== n && count !== 0) {
      throw new Error(count + ' ' + what + ' for ' + n + ' points');
    }
    this.skip(count * size);
  }
  list(size: number): number {
    const n = this.count(size);
    this.skip(n * size);
    return n;
  }
}

export function text(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 4096) {
    out += String.fromCharCode(...Array.from(bytes.subarray(i, i + 4096)));
  }
  return out;
}

function ascii(words: string): Uint8Array {
  const out = new Uint8Array(words.length);
  for (let i = 0; i < words.length; i++) {
    out[i] = words.charCodeAt(i);
  }
  return out;
}

/**
 * Reads a whole record, to its last byte, and names the bytes of each field. Throws when the bytes do not fit the layout
 * or some are left over.
 */
export function walkRecord(bytes: Uint8Array): {facts: RecordFacts; spans: Spans} {
  const c = new Cursor(bytes);
  const pen = c.int();
  c.name('pen');
  const color = c.int();
  c.name('color');
  c.skip(4);
  c.name('width');
  c.skip(PAGE_AT - 12);
  c.name('head 12');
  c.skip(4);
  c.name('page');
  c.skip(LAYER_AT - PAGE_AT - 4);
  c.name('head 32');
  const layer = c.int();
  c.name('layer');
  const name = bytes.subarray(48, 100);
  c.skip(100 - 48);
  c.name('shape');
  c.skip(28);
  c.name('head 100');
  c.skip(8);
  c.name('screen size');
  c.skip(208 - 136);
  c.name('head 136');
  const end = name.indexOf(0);
  const shape = text(name.subarray(0, end < 0 ? name.length : end));
  c.list(24); // the areas where the pen was off
  c.name('pen off areas');
  const points = c.list(8);
  c.name('points');
  c.sameOrNone(points, 2, 'pressures');
  c.name('pressures');
  c.sameOrNone(points, 4, 'angles');
  c.name('angles');
  c.sameOrNone(points, 1, 'draw flags');
  c.name('draw flags');
  c.list(8);
  c.name('list after flags');
  c.list(4);
  c.name('second list after flags');
  const status = c.int();
  c.name('status');
  const code = c.int();
  c.name('code');
  const num = c.int();
  c.name('num');
  c.skip(40);
  c.name('after num');
  c.list(4); // the numbers an eraser stroke or a heading works on
  c.name('named strokes');
  c.skip(10);
  c.name('before outlines');
  const outlines = c.count(4);
  for (let i = 0; i < outlines; i++) {
    c.list(8);
  }
  c.name('outlines');
  c.list(16);
  c.name('hierarchy');
  const original = c.int();
  c.name('original');
  c.skip(13);
  c.name('after original');
  c.list(4); // the eraser strokes that cut this piece
  c.name('cut by');
  c.skip(8);
  c.name('before type');
  const type = c.int();
  c.name('type');
  c.skip(1);
  for (let i = 0; i < 3; i++) {
    c.list(1);
  }
  c.skip(4);
  c.list(8);
  c.name('after type');
  c.list(1); // the text a plugin put on the stroke
  c.name('plugin text');
  c.skip(1);
  c.name('end');
  if (c.at !== bytes.length) {
    throw new Error(bytes.length - c.at + ' bytes of the record are not understood');
  }
  return {facts: {num, pen, color, layer, status, code, original, points, outlines, type, shape}, spans: c.spans};
}

export const lookAtRecord = (bytes: Uint8Array): RecordFacts => walkRecord(bytes).facts;

/** Whether a record draws ink that is in sight: no eraser or control record, and no hidden original. */
export function kindOfRecord(f: RecordFacts): 'ink' | 'eraser' | 'hidden' {
  if (NO_INK_PENS.includes(f.pen) || (f.color === ERASER_COLOR && ERASER_CODES.includes(f.code))) {
    return 'eraser';
  }
  return f.status === HIDDEN ? 'hidden' : 'ink';
}

/**
 * Whether a record is one in sight of a layer. The note file keeps old states of moved items as records with a status
 * of `OLD_STATES`, which the layer picture does not show and the library does not list: such a record counts only when
 * `listed`, the numbers of the items read, has its number. A record of any other status always counts, so one that is
 * not known sends its layer by the lasso.
 */
const OLD_STATES = [-5, -16, -99];
const isOldState = (f: RecordFacts, listed: ReadonlySet<number | undefined>): boolean => OLD_STATES.includes(f.status) && !listed.has(f.num);
const isInSight = (f: RecordFacts, layerId: number, listed: ReadonlySet<number | undefined>): boolean =>
  f.layer === layerId && kindOfRecord(f) === 'ink' && !isOldState(f, listed);

export async function exactly(file: ByteReader, start: number, end: number): Promise<Uint8Array> {
  if (!(start >= 0) || end > file.size || end < start || end - start > MAX_BLOCK) {
    throw new Error('bytes ' + start + ' to ' + end + ' are not in a file of ' + file.size);
  }
  const bytes = await file.read(start, end);
  if (bytes.length !== end - start) {
    throw new Error('the file gave ' + bytes.length + ' bytes of ' + (end - start));
  }
  return bytes;
}

export const uint = (bytes: Uint8Array, at = 0): number => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(at, true);
const int = (bytes: Uint8Array, at: number): number => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getInt32(at, true);

export async function block(file: ByteReader, position: number): Promise<Uint8Array> {
  const length = uint(await exactly(file, position, position + 4));
  return exactly(file, position + 4, position + 4 + length);
}

export function tags(bytes: Uint8Array): Map<string, string> {
  const out = new Map<string, string>();
  const words = text(bytes);
  const tag = /<([^:<>]+):([^<>]*)>/g;
  for (let m = tag.exec(words); m !== null; m = tag.exec(words)) {
    out.set(m[1], m[2]);
  }
  return out;
}

/** How many pixels a RATTA_RLE picture fills: a colour byte and a length byte, over and over. */
export function packedPixels(bytes: Uint8Array): number {
  let pixels = 0;
  let held: {color: number; length: number} | null = null;
  if (bytes.length % 2 !== 0) {
    throw new Error('the packed picture has an odd number of bytes');
  }
  for (let i = 0; i < bytes.length; i += 2) {
    const color = bytes[i];
    const length = bytes[i + 1];
    if (held !== null) {
      const long = ((held.length & 0x7f) + 1) << 7;
      const same: boolean = held.color === color;
      held = null;
      pixels += long;
      if (same) {
        pixels += length + 1;
        continue;
      }
    }
    if (length === 0xff) {
      pixels += 0x4000;
    } else if (length & 0x80) {
      held = {color, length};
    } else {
      pixels += length + 1;
    }
  }
  return held === null ? pixels : pixels + (((held.length & 0x7f) + 1) << 7);
}

/** Joins parts, each at the place the file so far ends, and says where each began. */
class Writer {
  parts: Uint8Array[] = [];
  at = 0;
  raw(bytes: Uint8Array): number {
    const from = this.at;
    this.parts.push(bytes);
    this.at += bytes.length;
    return from;
  }
  int(n: number): number {
    return this.raw(new Uint8Array([n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255]));
  }
  block(bytes: Uint8Array): number {
    const from = this.int(bytes.length);
    this.raw(bytes);
    return from;
  }
  done(): Uint8Array {
    const out = new Uint8Array(this.at);
    let at = 0;
    for (const part of this.parts) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  }
}

/** The bytes of a .sticker file. The blocks stand in the order the Supernote writes them. */
export function stickerFile(records: Uint8Array[], picture: Uint8Array, size: {width: number; height: number}, equipment: string, fileId: string): Uint8Array {
  const w = new Writer();
  w.raw(ascii(NOTE_LAYOUT.replace('note', 'stck')));
  const feature = w.block(
    ascii('<FILE_TYPE:STICKER><APPLY_EQUIPMENT:' + equipment + '><FILE_PARSE_TYPE:0><RATTA_ETMD:0><FILE_ID:' + fileId + '><ANTIALIASING_CONVERT:2>'),
  );
  const bitmap = w.block(picture);
  const trails = w.int(records.reduce((sum, r) => sum + 4 + r.length, 4));
  w.int(records.length);
  records.forEach(r => w.block(r));
  const rect = w.block(ascii('0,0,' + size.width + ',' + size.height));
  const footer = w.block(
    ascii('<FILE_FEATURE:' + feature + '><STICKERBITMAP:' + bitmap + '><STICKERRECT:' + rect + '><STICKERROTATION:1000><STICKERTRAILS:' + trails + '>'),
  );
  w.raw(ascii('tail'));
  w.int(footer);
  return w.done();
}

/** The records of a TOTALPATH block. A count below 0 means the block is packed, which no A5 X2 note was seen to be. */
export function recordsOf(body: Uint8Array): Uint8Array[] {
  const count = body.length < 4 ? -1 : int(body, 0);
  if (count < 0) {
    throw new Error('the block of strokes is packed or too short (count ' + count + ')');
  }
  const out: Uint8Array[] = [];
  let at = 4;
  for (let i = 0; i < count; i++) {
    const length = at + 4 <= body.length ? int(body, at) : -1;
    if (length < 0 || at + 4 + length > body.length) {
      throw new Error('the block of strokes ends early, at stroke ' + i + ' of ' + count);
    }
    out.push(body.subarray(at + 4, at + 4 + length));
    at += 4 + length;
  }
  if (at !== body.length) {
    throw new Error(body.length - at + ' bytes follow the last stroke');
  }
  return out;
}

/** The numbers of the strokes a record works on: for a heading or a link, the strokes it lies on. */
function namedStrokes(bytes: Uint8Array, spans: Spans): number[] {
  const [from, to] = spans['named strokes'];
  return Array.from({length: (to - from) / 4 - 1}, (_, i) => int(bytes, from + 4 + 4 * i));
}

/** Where the first list after a record's type starts and ends, its length included. */
function listAfterType(bytes: Uint8Array, spans: Spans): [number, number] {
  const at = spans['after type'][0] + 1;
  return [at, at + 4 + int(bytes, at)];
}

/** The values of that list, still in base64. */
function valuesAfterType(bytes: Uint8Array, spans: Spans): string[] {
  const [at, end] = listAfterType(bytes, spans);
  return text(bytes.subarray(at + 4, end)).split(',');
}

/** One base64 value as the bytes it stands for, a character for each. */
function decoded(value: string): string {
  let out = '';
  let [held, bits] = [0, 0];
  for (const char of value.replace(/[=]+$/, '')) {
    held = (held << 6) | BASE64.indexOf(char);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out += String.fromCharCode((held >> bits) & 255);
    }
  }
  return out;
}

/**
 * Where a heading, link, picture or text box record says it lies, "left,top,width,height", as the block of the note file
 * says it too: the fifth of the base64 values in the first list after the record's type. Empty when it is not there.
 */
function placeOf(bytes: Uint8Array, spans: Spans): string {
  const out = decoded(valuesAfterType(bytes, spans)[4] ?? '');
  return /^-?\d+(,-?\d+){3}$/.test(out) ? out : '';
}

/** A number the list after the type holds as words, or NaN. */
function numberAt(values: readonly string[], at: number): number {
  const words = decoded(values[at] ?? '');
  return /^\d+(\.\d+)?$/.test(words) ? Number(words) : NaN;
}

const isBox = (type: number): boolean => type === PICTURE_RECORD || type === TEXT_BOX_RECORD;

/** Why a picture or text box record cannot go into the file and be checked afterwards, or null. */
function boxTrouble(bytes: Uint8Array): string | null {
  const {facts, spans} = walkRecord(bytes);
  if (placeOf(bytes, spans) === '') {
    return 'does not say where it lies';
  }
  const values = valuesAfterType(bytes, spans);
  if (facts.type === PICTURE_RECORD) {
    return IMAGES_AT.every(at => decoded(values[at] ?? '').startsWith(PNG_START)) ? null : 'does not hold its images itself';
  }
  return numberAt(values, FONT_SIZE_AT) > 0 && numberAt(values, FITTED_AT) >= 0 ? null : 'has no font size that can be read';
}

/** A block the note file keeps for a heading or a link of a page, with its tags. */
export interface NoteMark {
  kind: 'TITLE' | 'LINKO';
  tags: Map<string, string>;
  /** True when the block's picture tag gives a position in the file where a block with something in it can be read. */
  picture: boolean;
}

/** How the names of a block's tags start: those of a link's block, `LINKO_` in the footer, start with LINK. */
const tagStart = (kind: NoteMark['kind']): string => (kind === 'TITLE' ? 'TITLE' : 'LINK');

/** The blocks of `marks` that say the place and the style of this record. */
function marksFor(marks: readonly NoteMark[], bytes: Uint8Array): NoteMark[] {
  const {facts, spans} = walkRecord(bytes);
  const place = placeOf(bytes, spans);
  return marks.filter(m => place !== '' && m.tags.get(tagStart(m.kind) + 'RECT') === place && m.tags.get(tagStart(m.kind) + 'STYLE') === String(facts.type));
}

/** True when a block with something in it lies at this position. Its bytes are not read. */
async function hasBlock(file: ByteReader, position: number): Promise<boolean> {
  if (!(position > 0) || position + 4 > file.size) {
    return false;
  }
  const length = uint(await exactly(file, position, position + 4));
  return length > 0 && position + 4 + length <= file.size;
}

/** One page of a note as far as the maker needs it. */
export interface PageOfNote {
  equipment: string;
  /** The tags of the page's own block. */
  own: Map<string, string>;
  records: Uint8Array[];
  marks: NoteMark[];
}

/** Reads the records of one page, counted from 0. Throws when the file does not fit the layout. */
export async function readPageOfNote(file: ByteReader, page: number): Promise<PageOfNote> {
  const version = text(await exactly(file, 0, NOTE_LAYOUT.length));
  if (version !== NOTE_LAYOUT) {
    throw new Error('unknown layout ' + version);
  }
  const equipment = tags(await block(file, NOTE_LAYOUT.length)).get('APPLY_EQUIPMENT');
  const footer = tags(await block(file, uint(await exactly(file, file.size - 4, file.size))));
  const at = Number(footer.get('PAGE' + (page + 1)));
  if (!(at > 0) || !equipment) {
    throw new Error('the file names no page ' + (page + 1) + ' or no equipment');
  }
  const own = tags(await block(file, at));
  if (own.get('ORIENTATION') !== '1000') {
    throw new Error('the page is turned: ' + own.get('ORIENTATION'));
  }
  const path = Number(own.get('TOTALPATH') ?? 0);
  const marks: NoteMark[] = [];
  for (const [key, markAt] of footer) {
    const found = /^(TITLE|LINKO)_(\d{4})/.exec(key);
    if (found && Number(found[2]) === page + 1 && Number(markAt) > 0) {
      const kind = found[1] as NoteMark['kind'];
      const said = tags(await block(file, Number(markAt)));
      marks.push({kind, tags: said, picture: await hasBlock(file, Number(said.get(tagStart(kind) + 'BITMAP')))});
    }
  }
  return {equipment, own, records: path > 0 ? recordsOf(await block(file, path)) : [], marks};
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Bytes as base64, for the module that writes the sticker file. */
export function encodeBase64(bytes: Uint8Array): string {
  // The app's engine has btoa, which is much quicker than the loop below.
  const builtIn = (globalThis as {btoa?: (s: string) => string}).btoa;
  if (builtIn) {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 8192)));
    }
    return builtIn(binary);
  }
  const parts: string[] = [];
  for (let from = 0; from < bytes.length; from += 3 * 4096) {
    let out = '';
    for (let i = from; i < Math.min(bytes.length, from + 3 * 4096); i += 3) {
      const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
      const chars = BASE64[n >> 18] + BASE64[(n >> 12) & 63] + BASE64[(n >> 6) & 63] + BASE64[n & 63];
      const left = bytes.length - i;
      out += left >= 3 ? chars : chars.slice(0, left + 1) + '='.repeat(3 - left);
    }
    parts.push(out);
  }
  return parts.join('');
}

/** The stored picture of one layer of a page, or null when the layer has none in RATTA_RLE. */
async function layerPicture(file: ByteReader, page: PageOfNote, layerId: number): Promise<Uint8Array | null> {
  const layerAt = Number(page.own.get(LAYERS[layerId]) ?? 0);
  const layerTags = layerAt > 0 ? tags(await block(file, layerAt)) : new Map<string, string>();
  const pictureAt = Number(layerTags.get('LAYERBITMAP') ?? 0);
  return pictureAt > 0 && layerTags.get('LAYERPROTOCOL') === 'RATTA_RLE' ? block(file, pictureAt) : null;
}

/** A packed picture of a whole page with nothing on it. */
export function blankPicture(size: {width: number; height: number}): Uint8Array {
  const out: number[] = [];
  let left = size.width * size.height;
  for (; left >= 0x4000; left -= 0x4000) {
    out.push(CLEAR, 0xff);
  }
  // A run over 128 pixels takes two pairs: ((first & 0x7f) + 1) * 128, then second + 1.
  if (left > 128) {
    const whole = Math.floor((left - 1) / 128);
    out.push(CLEAR, 0x80 | (whole - 1));
    left -= whole * 128;
  }
  if (left > 0) {
    out.push(CLEAR, left - 1);
  }
  return Uint8Array.from(out);
}

/** An item of the layer as the plugin library reads it: its kind and its number in the page. */
export interface LayerItem {
  type?: number;
  numInPage?: number;
}

export type LayerSticker =
  | {kind: 'file'; bytes: Uint8Array; originals: Uint8Array[]; marks: NoteMark[]; pieces: number; blank: boolean; oldStates: number}
  | {kind: 'lasso'; why: string};

/**
 * The sticker of one layer of a page, or why the layer goes the way of the lasso. It may hold pen strokes, straight
 * lines, stars, headings and links on strokes; a text box or picture goes by the lasso. `items` are all the items the plugin
 * library reads on that layer, and `keep` the numbers of those that come to the new page; the others went into the
 * template picture. The records in sight must be exactly those items, told by their number in the page. When an
 * item is left out, the picture in the file is a blank one, so the file holds no ink that is no stroke; the Supernote
 * draws the page from the records and uses the picture only to make a thumbnail (TASK-0151).
 */
export async function stickerOfLayer(
  file: ByteReader,
  page: PageOfNote,
  layerId: number,
  items: readonly LayerItem[],
  keep: readonly number[],
  size: {width: number; height: number},
  fileId: string,
): Promise<LayerSticker> {
  const lasso = (why: string): LayerSticker => ({kind: 'lasso', why});
  if (!LAYERS[layerId]) {
    return lasso('the note file has no layer of that number');
  }
  if (items.some(el => !STROKE_TYPES.includes(el.type as number) && !BLOCK_OF_TYPE[el.type as number] && !BOX_RECORD_OF_TYPE[el.type as number])) {
    return lasso('it holds an item that is no stroke, heading, link, picture or text box');
  }
  let inSight: {bytes: Uint8Array; f: RecordFacts}[];
  const listed = new Set(items.map(el => el.numInPage));
  try {
    inSight = page.records.map(bytes => ({bytes, f: lookAtRecord(bytes)})).filter(r => isInSight(r.f, layerId, listed));
  } catch (e) {
    return lasso('a stroke record is not understood: ' + (e instanceof Error ? e.message : String(e)));
  }
  const numbers = (list: (number | undefined)[]): string => [...list].sort((a, b) => Number(a) - Number(b)).join(',');
  const nums = inSight.map(r => r.f.num);
  if (new Set(nums).size !== nums.length || numbers(nums) !== numbers(items.map(el => el.numInPage))) {
    return lasso('the note file holds ' + nums.length + ' strokes in sight and the page reads ' + items.length + ', or their numbers differ');
  }
  const sent = inSight.filter(r => keep.includes(r.f.num));
  if (sent.length === 0 || sent.length !== keep.length) {
    return lasso('the strokes to copy are not all in the note file');
  }
  const kinds = new Map(items.map(el => [el.numInPage, BLOCK_OF_TYPE[el.type as number]]));
  const boxes = new Map(items.map(el => [el.numInPage, BOX_RECORD_OF_TYPE[el.type as number]]));
  // A heading or a link has no pen and its own type; every other record is a stroke.
  const stars = new Set(items.filter(el => el.type === STAR_TYPE).map(el => el.numInPage));
  const penKnown = (f: RecordFacts): boolean => INK_PENS.includes(f.pen) || (f.pen === STAR_PEN && stars.has(f.num));
  const typeWrong = (f: RecordFacts): boolean => {
    if (boxes.get(f.num)) {
      return f.pen !== 0 || f.type !== boxes.get(f.num);
    }
    if (kinds.get(f.num)) {
      return f.pen !== 0 || f.type < FIRST_OBJECT_TYPE || isBox(f.type);
    }
    return !penKnown(f) || f.type >= FIRST_OBJECT_TYPE;
  };
  const odd = sent.find(r => r.f.status !== 0 || r.f.color === ERASER_COLOR || typeWrong(r.f));
  if (odd) {
    return lasso('stroke ' + odd.f.num + ' has status ' + odd.f.status + ', colour ' + odd.f.color + ', pen ' + odd.f.pen + ' and type ' + odd.f.type);
  }
  const strokes = new Set(sent.filter(r => !kinds.get(r.f.num) && !boxes.get(r.f.num)).map(r => r.f.num));
  for (const {bytes, f} of sent) {
    const trouble = boxes.get(f.num) ? boxTrouble(bytes) : null;
    if (trouble !== null) {
      return lasso((f.type === PICTURE_RECORD ? 'picture ' : 'text box ') + f.num + ' ' + trouble);
    }
    const kind = kinds.get(f.num);
    if (!kind) {
      continue;
    }
    const name = (kind === 'TITLE' ? 'heading ' : 'link ') + f.num;
    const named = namedStrokes(bytes, walkRecord(bytes).spans);
    // The note app drops a name it has no pasted stroke for, and a link that is not on strokes has not been measured.
    if (named.length === 0 || !named.every(n => strokes.has(n))) {
      return lasso(name + ' lies on no stroke, or on one that does not come along');
    }
    if (!marksFor(page.marks, bytes).some(m => m.kind === kind)) {
      return lasso('the note file has no block for ' + name);
    }
  }
  const blank = sent.length !== inSight.length;
  const picture = blank ? blankPicture(size) : await layerPicture(file, page, layerId);
  if (picture === null) {
    return lasso('the layer has no picture in RATTA_RLE');
  }
  if (packedPixels(picture) !== size.width * size.height) {
    return lasso('the picture of the layer has ' + packedPixels(picture) + ' pixels');
  }
  const records = sent.map(r => {
    const copy = r.bytes.slice();
    copy.fill(0, LAYER_AT, LAYER_AT + 4);
    return copy;
  });
  return {
    kind: 'file',
    oldStates: page.records.map(lookAtRecord).filter(f => f.layer === layerId && kindOfRecord(f) === 'ink' && isOldState(f, listed)).length,
    bytes: stickerFile(records, picture, size, page.equipment, fileId),
    originals: sent.map(r => r.bytes.slice()),
    // Every block of the old page: the new page must have as many of each kind.
    marks: page.marks,
    pieces: sent.filter(r => r.f.original >= 0).length,
    blank,
  };
}

/** Where the ink of some strokes lies on their page, in its pixels: the box of their points, and the widest drawn line. A piece counts with its outlines. */
export interface Ink {
  box: Rect;
  widest: number;
}

export function inkOf(records: readonly Uint8Array[], size: {width: number; height: number}): Ink {
  let [left, top, right, bottom, widest] = [Infinity, Infinity, -Infinity, -Infinity, 0];
  for (const bytes of records) {
    const {facts, spans} = walkRecord(bytes);
    // The reader of strokes does not take every picture's record, and both kinds say where they lie.
    if (isBox(facts.type)) {
      const [x, y, width, height] = placeOf(bytes, spans).split(',').map(Number);
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + width), Math.max(bottom, y + height)];
      continue;
    }
    const stroke = parseStroke(bytes);
    widest = Math.max(widest, drawnWidth(stroke.width));
    // A piece of a partly erased stroke has no points, only outlines, which are in pixels.
    const at = stroke.points.length > 0 ? stroke.points.map(p => pixelPoint(p, stroke, size)) : stroke.contours.flat();
    for (const {x, y} of at) {
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
    }
  }
  return {box: {left, top, right, bottom}, widest};
}

/** How far inside the points a side of the selection box may lie: the box of a straight line can be 2 px short. */
const BOX_SHORT = 3;
/** How far beyond half the drawn width it may lie; the boxes seen were up to 8 px wider than the points on a side. */
const BOX_ROOM = 12;
/**
 * The note app makes a selection at least so wide and high, with the ink of a small drawing inside it (TASK-0180). 180 px
 * was seen on a Manta; on another model it may be smaller, which is taken too.
 */
const SMALLEST_SELECTION = 180;

/**
 * Whether the box of a selection is the box of this ink: the same size and the same place, within a few pixels. In a
 * direction in which the box is no larger than the smallest selection, the ink may lie anywhere inside it: near an edge
 * of the page the box may be shifted in.
 */
export function boxFitsInk(box: Rect, ink: Ink): boolean {
  const fits = (from: number, to: number, start: number, end: number): boolean => {
    const beyond = [start - from, to - end];
    const most = ink.widest / 2 + BOX_ROOM;
    return beyond.every(b => b >= -BOX_SHORT) && (to - from <= SMALLEST_SELECTION + BOX_SHORT || beyond.every(b => b <= most));
  };
  return fits(box.left, box.right, ink.box.left, ink.box.right) && fits(box.top, box.bottom, ink.box.top, ink.box.bottom);
}

/**
 * The tags two blocks of a heading or a link differ in, except the emptied link words. The position of the block's picture
 * is another for every copy, and the Supernote encodes the picture anew, so only its being there counts.
 */
function tagsDiffering(was: NoteMark, is: NoteMark): string[] {
  const bitmap = tagStart(was.kind) + 'BITMAP';
  return [...new Set([...was.tags.keys(), ...is.tags.keys()])].filter(name => {
    const [a, b] = [was.tags.get(name), is.tags.get(name)];
    if (name === bitmap) {
      return was.picture && !is.picture;
    }
    return a !== b && !(was.kind === 'LINKO' && EMPTIED_LINK_WORDS.includes(name) && a === 'none' && b === '');
  });
}

const wordFor = (kind: NoteMark['kind'] | undefined): string => (kind === 'TITLE' ? 'heading' : kind === 'LINKO' ? 'link' : 'heading or link');

/** Null when the new page has the blocks of one heading or link as the old page has them. */
function marksDiffer(original: Uint8Array, oldMarks: readonly NoteMark[], newMarks: readonly NoteMark[], layerId: number): string | null {
  const olds = marksFor(oldMarks, original);
  if (olds.length === 0) {
    return 'the old page has no block for a heading or link of layer ' + layerId;
  }
  const {kind} = olds[0];
  const word = wordFor(kind);
  const news = marksFor(newMarks, original).filter(m => m.kind === kind);
  const count = (marks: readonly NoteMark[]): number => marks.filter(m => m.kind === kind).length;
  if (news.length !== olds.length || count(newMarks) !== count(oldMarks)) {
    return 'the new page has ' + count(newMarks) + ' ' + word + ' blocks, ' + news.length + ' of them at the place of a ' + word + ' of layer ' + layerId + ', not ' + count(oldMarks) + ' and ' + olds.length;
  }
  const left = [...news];
  for (const was of olds) {
    const found = left.findIndex(is => tagsDiffering(was, is).length === 0);
    if (found < 0) {
      return 'the ' + word + ' block of layer ' + layerId + ' differs in ' + tagsDiffering(was, left[0]).join(', ');
    }
    left.splice(found, 1);
  }
  return null;
}

/** The records of a page that draw ink in sight on one layer. */
const inkOnLayer = (page: PageOfNote, layerId: number, listed: ReadonlySet<number | undefined>): Uint8Array[] =>
  page.records.filter(bytes => isInSight(lookAtRecord(bytes), layerId, listed));

const isObject = (bytes: Uint8Array): boolean => lookAtRecord(bytes).type >= FIRST_OBJECT_TYPE;

/** The bytes two records of one length differ in, outside the fields named. */
function bytesDiffering(was: Uint8Array, is: Uint8Array, spans: Spans, except: readonly string[]): number[] {
  const out: number[] = [];
  was.forEach((byte, k) => {
    if (byte !== is[k] && !except.some(name => k >= spans[name][0] && k < spans[name][1])) {
      out.push(k);
    }
  });
  return out;
}

/** Whether the copy of a heading or link names the copies of the strokes its original names. */
function namesCopies(was: Uint8Array, is: Uint8Array, spans: Spans, newNumber: ReadonlyMap<number, number>): boolean {
  // Both lists lie at the same bytes, since everything before them is alike.
  const names = namedStrokes(was, spans);
  const now = namedStrokes(is, spans);
  return int(is, spans['named strokes'][0]) === names.length && names.every((n, k) => newNumber.get(n) === now[k]);
}

/**
 * The values of the list after the type of an original and its copy, when every byte outside that list is equal but the
 * fields set on every insert, and both lists have as many values; else what differs. The list may be longer or shorter.
 */
function listsOf(was: Uint8Array, is: Uint8Array): {olds: string[]; news: string[]; differs: number[]} | string {
  const [a, b] = [walkRecord(was).spans, walkRecord(is).spans];
  const [[from, end], [isFrom, isEnd]] = [listAfterType(was, a), listAfterType(is, b)];
  if (from !== isFrom || was.length - end !== is.length - isEnd) {
    return 'record is ' + is.length + ' bytes, not ' + was.length;
  }
  const at = bytesDiffering(was.subarray(0, from), is, a, SET_ON_INSERT)[0];
  if (at !== undefined) {
    return 'differs at byte ' + at;
  }
  const after = was.subarray(end).findIndex((byte, k) => byte !== is[isEnd + k]);
  if (after >= 0) {
    return 'differs at byte ' + (end + after);
  }
  const [olds, news] = [valuesAfterType(was, a), valuesAfterType(is, b)];
  if (olds.length !== news.length) {
    return 'holds ' + news.length + ' values after its type, not ' + olds.length;
  }
  return {olds, news, differs: olds.flatMap((value, k) => (value === news[k] ? [] : [k]))};
}

/**
 * What keeps the copy of a text box from being its original, or null. Allowed beyond the fields set on every insert: the
 * note app fits the font size to the box again, so the size may differ by less than 1, and then the one other number that
 * follows it (`FITTED_AT`) too. The words, the font, the style, the box, the place and every other byte must be equal.
 */
function textBoxDiffers(was: Uint8Array, is: Uint8Array): string | null {
  const lists = listsOf(was, is);
  if (typeof lists === 'string') {
    return lists;
  }
  const {olds, news, differs} = lists;
  const other = differs.find(k => k !== FONT_SIZE_AT && k !== FITTED_AT);
  if (other !== undefined) {
    return 'differs in value ' + other + ' after its type';
  }
  const [size, newSize] = [numberAt(olds, FONT_SIZE_AT), numberAt(news, FONT_SIZE_AT)];
  if (!(Math.abs(newSize - size) < 1)) {
    return 'the font size went from ' + size + ' to ' + newSize;
  }
  const [fitted, newFitted] = [numberAt(olds, FITTED_AT), numberAt(news, FITTED_AT)];
  const follows = newSize === size ? newFitted === fitted : Math.abs(newFitted - (fitted * newSize) / size) <= FITTED_ROOM;
  return follows ? null : 'the number that follows the font size went from ' + fitted + ' to ' + newFitted;
}

/** The width and height of the box of a record's outlines, both ends counted, or null when it has no outline. */
function outlineSize(bytes: Uint8Array): [number, number] | null {
  const [from] = walkRecord(bytes).spans.outlines;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const [xs, ys]: [number[], number[]] = [[], []];
  let at = from + 4;
  for (let outline = view.getInt32(from, true); outline > 0; outline--) {
    const points = view.getInt32(at, true);
    at += 4;
    for (let k = 0; k < points; k++, at += 8) {
      xs.push(view.getFloat32(at, true));
      ys.push(view.getFloat32(at + 4, true));
    }
  }
  const across = (all: number[]): number => Math.floor(Math.max(...all)) - Math.floor(Math.min(...all)) + 1;
  return xs.length > 0 ? [across(xs), across(ys)] : null;
}

/** The width and height a PNG says it has, or an empty list when the value is no PNG. */
function pngSize(value: string): number[] {
  const bytes = decoded(value);
  const at = (from: number): number => [0, 1, 2, 3].reduce((sum, k) => sum * 256 + bytes.charCodeAt(from + k), 0);
  return bytes.startsWith(PNG_START) && bytes.length >= 24 ? [at(16), at(20)] : [];
}

/**
 * What keeps the copy of a picture from being its original, or null. Every byte must be equal but the fields set on every
 * insert, with one exception. A picture that was never resized says it is, for example, 100 wide while its outlines run
 * from 910 to 1010; the insert counts both ends, writes 101 and draws its shown image at that size (TASK-0151). So the
 * place may grow to what the unchanged outlines give, by 1 px at most, at the same left and top, with a shown image of
 * that size. The original image and the outlines stay byte for byte, so a copy of the copy comes out equal.
 */
function pictureDiffers(was: Uint8Array, is: Uint8Array): string | null {
  const lists = listsOf(was, is);
  if (typeof lists === 'string') {
    return lists;
  }
  const {olds, news, differs} = lists;
  if (differs.length === 0) {
    return null;
  }
  const other = differs.find(k => k !== PLACE_AT && k !== SHOWN_AT);
  if (other !== undefined) {
    return 'differs in value ' + other + ' after its type';
  }
  const [old, now] = [olds, news].map(values => decoded(values[PLACE_AT] ?? '').split(',').map(Number));
  const size = outlineSize(was);
  const shown = pngSize(news[SHOWN_AT] ?? '');
  const grown =
    differs.includes(PLACE_AT) &&
    size !== null &&
    now.length === 4 &&
    old[0] === now[0] &&
    old[1] === now[1] &&
    size.every((side, k) => now[2 + k] === side && (side === old[2 + k] || side === old[2 + k] + 1) && shown[k] === side);
  return grown ? null : 'its shown image differs, and its place went from ' + old.join(' ') + ' to ' + now.join(' ');
}

/** What differs between a picture or text box and its copy, or null. */
const boxDiffers = (was: Uint8Array, is: Uint8Array): string | null => (walkRecord(was).facts.type === PICTURE_RECORD ? pictureDiffers(was, is) : textBoxDiffers(was, is));

const newNumbers = (originals: readonly Uint8Array[], copies: readonly Uint8Array[]): Map<number, number> =>
  new Map(originals.slice(0, copies.length).map((was, i) => [lookAtRecord(was).num, lookAtRecord(copies[i]).num]));

/** How many offsets of a record a line of the log names. */
const OFFSETS_SAID = 12;

/**
 * One line for the log about each heading, link, picture and text box among the originals: what its copy on the new page differs in, told by
 * the names of fields and tags and by byte offsets, never by what they hold.
 */
export function objectLines(originals: readonly Uint8Array[], newPage: PageOfNote, layerId: number, oldMarks: readonly NoteMark[], listed: ReadonlySet<number | undefined> = new Set()): string[] {
  const copies = inkOnLayer(newPage, layerId, listed);
  const newNumber = newNumbers(originals, copies);
  const lines: string[] = [];
  originals.forEach((was, i) => {
    if (!isObject(was)) {
      return;
    }
    const olds = marksFor(oldMarks, was);
    const {facts, spans} = walkRecord(was);
    const is = copies[i];
    const said: string[] = [];
    if (isBox(facts.type)) {
      let differs: string | null = 'no record at its place';
      if (is && lookAtRecord(is).type === facts.type) {
        differs = boxDiffers(was, is);
      }
      lines.push((facts.type === PICTURE_RECORD ? 'picture ' : 'text box ') + (lines.length + 1) + ' of layer ' + layerId + ': ' + (differs ?? 'as the old one'));
      return;
    }
    if (!is || !isObject(is)) {
      said.push('no record at its place');
    } else if (is.length !== was.length) {
      said.push('record is ' + is.length + ' bytes, not ' + was.length);
    } else {
      const at = bytesDiffering(was, is, spans, [...SET_ON_INSERT, 'named strokes']);
      if (at.length > 0) {
        const fields = Object.keys(spans).filter(name => at.some(k => k >= spans[name][0] && k < spans[name][1]));
        said.push('record differs in ' + fields.join(', ') + ' at bytes ' + at.slice(0, OFFSETS_SAID).join(', '));
      }
      if (!namesCopies(was, is, spans, newNumber)) {
        said.push('record does not name the copies of its strokes');
      }
    }
    const kind = olds[0]?.kind;
    const differing = newPage.marks
      .filter(m => m.kind === kind && m.tags.get(tagStart(m.kind) + 'STYLE') === String(facts.type))
      .map(m => tagsDiffering(olds[0], m))
      .sort((a, b) => a.length - b.length)[0];
    const inBlock = !differing ? 'no block on the new page' : differing.length > 0 ? 'block differs in ' + differing.join(', ') : null;
    const name = wordFor(kind) + ' ' + (lines.length + 1) + ' of layer ' + layerId + ': ';
    if (said.length === 0) {
      lines.push(name + (inBlock ?? 'as the old one'));
    } else {
      lines.push(name + [...said, inBlock ?? 'block as the old one'].join('; '));
    }
  });
  return lines;
}

/**
 * Null when the strokes in sight on a layer of the new page are the originals, in the same order and count, byte for byte
 * except the page number, the number in the page and the origin code. A heading or link may also differ in the numbers
 * of the strokes it names, which must be the numbers the copies of those strokes now have, and its blocks in the note file
 * must be those of the old page, `oldMarks`. Else what differs, and `blame.object` is set when it is a heading or link.
 * `listed` has the numbers of the items read on that layer of the new page. Throws when a record of the new page is not understood.
 */
export function copiesDiffer(
  originals: readonly Uint8Array[],
  newPage: PageOfNote,
  layerId: number,
  oldMarks: readonly NoteMark[] = [],
  blame: {object: boolean} = {object: false},
  listed: ReadonlySet<number | undefined> = new Set(),
): string | null {
  const copies = inkOnLayer(newPage, layerId, listed);
  const objects = (records: readonly Uint8Array[]): number => records.filter(isObject).length;
  if (copies.length !== originals.length) {
    blame.object = objects(copies) !== objects(originals);
    return 'layer ' + layerId + ' holds ' + copies.length + ' strokes, not ' + originals.length;
  }
  if (new Set(copies.map(bytes => lookAtRecord(bytes).num)).size !== copies.length) {
    blame.object = objects(originals) > 0;
    return 'two strokes of layer ' + layerId + ' have the same number';
  }
  const newNumber = newNumbers(originals, copies);
  for (let i = 0; i < copies.length; i++) {
    const [was, is] = [originals[i], copies[i]];
    const {facts, spans} = walkRecord(was);
    blame.object = facts.type >= FIRST_OBJECT_TYPE;
    // A heading or a link names strokes and has a block in the note file; a picture and a text box have neither.
    const object = blame.object && !isBox(facts.type);
    if (isBox(facts.type)) {
      const unlike = boxDiffers(was, is);
      if (unlike !== null) {
        return (facts.type === PICTURE_RECORD ? 'picture ' : 'text box ') + (i + 1) + ' of layer ' + layerId + ': ' + unlike;
      }
      continue;
    }
    if (was.length !== is.length) {
      return 'stroke ' + (i + 1) + ' of layer ' + layerId + ' is ' + is.length + ' bytes, not ' + was.length;
    }
    const at = bytesDiffering(was, is, spans, object ? [...SET_ON_INSERT, 'named strokes'] : SET_ON_INSERT)[0];
    if (at !== undefined) {
      return 'stroke ' + (i + 1) + ' of layer ' + layerId + ' differs at byte ' + at;
    }
    if (object) {
      if (!namesCopies(was, is, spans, newNumber)) {
        return 'the heading or link ' + (i + 1) + ' of layer ' + layerId + ' does not name the copies of its strokes';
      }
      const unlike = marksDiffer(was, oldMarks, newPage.marks, layerId);
      if (unlike !== null) {
        return unlike;
      }
    }
  }
  blame.object = false;
  return null;
}
