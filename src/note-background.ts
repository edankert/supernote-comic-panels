/**
 * Gives a page of a note another background by adding bytes at the end of the note file. No old byte changes, so
 * cutting the file back to its old length gives the old note again. The bytes are: the PNG, a new background layer block,
 * a new page block, a new footer, "tail" and the footer's address. Every block is a 4-byte little-endian length and then
 * its content. In the new blocks only PAGESTYLE, PAGESTYLEMD5, BGLAYER, LAYERBITMAP, the page's footer entry and DIRTY
 * (the note app's count of saves, raised by one) differ; a STYLE_ entry is added and the old ones stay.
 * The layout noteSN_FILE_VER_20260016 is the one known. A file of another version is taken too when the same table of
 * contents is found in it: "tail" and the footer's address at the end, the footer that ends where the file ends, the entry
 * of the page, its PAGESTYLE, PAGESTYLEMD5 and BGLAYER, and LAYERBITMAP in that block. It is refused only when one of
 * these is missing, since there is then no place to write to. It makes no device call: the bytes come from the reader passed in,
 * and the file is read only where an address points, never whole. Nothing else is imported, so another plugin can take the
 * file as it is. __tests__/note-background.test.ts, supernote-plugins-common REF-0011.
 * @format
 */

export const NOTE_VERSION = 'noteSN_FILE_VER_20260016';

/**
 * The version text at the start of the file, for the device log when it is not `NOTE_VERSION`. Nothing depends on it.
 */
export async function noteVersion(file: ByteReader): Promise<string> {
  return /^\w*/.exec(textOf(await file.read(0, Math.min(NOTE_VERSION.length, file.size))))![0];
}

/** How many bytes at the old end of the file say that it still ends as it was read. */
export const END_BYTES = 64;
/** How many of the added bytes tell them from anything else added there. */
export const START_BYTES = 256;

/** The bytes of a file, in slices: end is not included. */
export interface ByteReader {
  size: number;
  read(start: number, end: number): Promise<Uint8Array>;
}

export interface Background {
  /** What PAGESTYLE gets, such as "user_" and the picture's file name without ".png". */
  name: string;
  /** What PAGESTYLEMD5 gets. The note app writes the MD5 of the PNG, "_" and the picture file's inode. */
  md5: string;
  png: Uint8Array;
}

export interface Size {
  width: number;
  height: number;
}

/**
 * What to add. `length` and `end` are the file's length and last bytes as read: the bytes go on only a file that still
 * has both.
 */
export type Appended = {kind: 'bytes'; bytes: Uint8Array; length: number; end: Uint8Array} | {kind: 'refused'; why: string};

/** What is kept while bytes are being added, to cut off a write that broke off: see `brokenOff`. */
export interface AppendMark {
  /** The length of the file before. */
  length: number;
  /** Its last bytes then, as hex. */
  end: string;
  /** The first of the added bytes, as hex. */
  start: string;
  /** How many bytes are added. */
  added: number;
}

export const hexOf = (bytes: Uint8Array): string => Array.from(bytes, v => (v < 16 ? '0' : '') + v.toString(16)).join('');
export const fromHex = (hex: string): Uint8Array => Uint8Array.from(hex.match(/../g) ?? [], v => parseInt(v, 16));

export const appendMark = (added: {bytes: Uint8Array; length: number; end: Uint8Array}): AppendMark => ({
  length: added.length,
  end: hexOf(added.end),
  start: hexOf(added.bytes.subarray(0, START_BYTES)),
  added: added.bytes.length,
});

class Refused extends Error {}

const textOf = (bytes: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    out += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 8192)));
  }
  return out;
};
const bytesOf = (text: string): Uint8Array => Uint8Array.from(text, c => c.charCodeAt(0));
/** A new name as the file holds it, in UTF-8, one character for each byte, as the other blocks are read here. */
const inFile = (text: string): string => encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

export const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

async function intAt(file: ByteReader, at: number): Promise<number> {
  const b = await file.read(at, at + 4);
  return new DataView(b.buffer, b.byteOffset, 4).getInt32(0, true);
}

async function blockAt(file: ByteReader, at: number, what: string): Promise<Uint8Array> {
  if (!(at > 0 && at + 4 <= file.size)) {
    throw new Refused(what + ' points outside the file');
  }
  const length = await intAt(file, at);
  if (length < 0 || at + 4 + length > file.size) {
    throw new Refused(what + ' is longer than the file');
  }
  return file.read(at + 4, at + 4 + length);
}

/** The value of the one field of a block. */
function field(block: string, key: string, what: string): string {
  const found = block.split('<' + key + ':');
  if (found.length !== 2 || found[1].indexOf('>') < 0) {
    throw new Refused(what + (found.length > 2 ? ' has the field ' + key + ' twice' : ' has no field ' + key));
  }
  return found[1].slice(0, found[1].indexOf('>'));
}

/** The block with another value in that one field; everything else and the order stay. */
const withField = (block: string, key: string, value: string, what: string): string =>
  block.split('<' + key + ':' + field(block, key, what) + '>').join('<' + key + ':' + value + '>');

type Entry = [string, string];

/** The footer of the file as its entries, in order. */
async function footerOf(file: ByteReader): Promise<Entry[]> {
  if (file.size < 8 || textOf(await file.read(file.size - 8, file.size - 4)) !== 'tail') {
    throw new Refused('the file does not end in "tail" and an address');
  }
  const at = await intAt(file, file.size - 4);
  const block = await blockAt(file, at, 'the footer address');
  if (at + 4 + block.length !== file.size - 8) {
    throw new Refused('the footer does not end where the file ends');
  }
  const text = textOf(block);
  const entries: Entry[] = [];
  const found = /<([^<>:]+):([^<>]*)>/g;
  let read = 0;
  for (let m = found.exec(text); m && m.index === read; m = found.exec(text)) {
    entries.push([m[1], m[2]]);
    read = found.lastIndex;
  }
  if (read !== text.length || new Set(entries.map(e => e[0])).size !== entries.length) {
    throw new Refused('the footer does not fit the layout, or has an entry twice');
  }
  return entries;
}

const footerText = (entries: Entry[]): string => entries.map(([k, v]) => '<' + k + ':' + v + '>').join('');

/** The text of a page block; page counts from 0. */
async function pageBlock(file: ByteReader, footer: Entry[], page: number): Promise<string> {
  const entry = footer.find(e => e[0] === 'PAGE' + (page + 1));
  if (!entry) {
    throw new Refused('page ' + (page + 1) + ' is not found');
  }
  return textOf(await blockAt(file, Number(entry[1]), 'page ' + (page + 1)));
}

function pngSize(png: Uint8Array): Size {
  if (png.length < 24 || textOf(png.subarray(0, 8)) !== '\x89PNG\r\n\x1a\n' || textOf(png.subarray(12, 16)) !== 'IHDR') {
    throw new Refused('the picture is not a PNG');
  }
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return {width: view.getUint32(16), height: view.getUint32(20)};
}

const PNG_START = '\x89PNG\r\n\x1a\n';
/** The longest text block that is read, and how many blocks of a picture are looked at before its pixels. */
const TEXT_MAX = 1048576;
const BLOCKS_LOOKED_AT = 8;

/* eslint-disable no-bitwise -- the CRC of a PNG block is made of them. */
function crcOf(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let k = 0; k < 8; k++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}
/* eslint-enable no-bitwise */

/**
 * The PNG with a text block of its own (tEXt), which no program shows, right after its first block, so that
 * `backgroundText` needs only the start of the picture. The pixels do not change. Keyword and text are plain ASCII.
 */
export function withTextBlock(png: Uint8Array, keyword: string, text: string): Uint8Array {
  const data = bytesOf('tEXt' + keyword + '\0' + text);
  const block = new Uint8Array(data.length + 8);
  const view = new DataView(block.buffer);
  view.setUint32(0, data.length - 4);
  block.set(data, 4);
  view.setUint32(data.length + 4, crcOf(data));
  // The signature and the first block, IHDR, which has 13 bytes.
  const at = 8 + 12 + 13;
  const out = new Uint8Array(png.length + block.length);
  out.set(png.subarray(0, at));
  out.set(block, at);
  out.set(png.subarray(at), at + block.length);
  return out;
}

/**
 * The texts of the blocks with these keywords in the picture that is the background of this page (counted from 0), each
 * null when the background is no PNG with such a block before its pixels, or cannot be followed. It reads a few small
 * parts of the file.
 */
export async function backgroundTexts(file: ByteReader, page: number, keywords: readonly string[]): Promise<(string | null)[]> {
  const found: (string | null)[] = keywords.map(() => null);
  try {
    const {layer} = await backgroundOf(file, await footerOf(file), page);
    const at = Number(field(layer, 'LAYERBITMAP', 'the background layer'));
    if (!(at > 0 && at + 4 <= file.size)) {
      return found;
    }
    const length = await intAt(file, at);
    const start = at + 4;
    if (length < 8 || start + length > file.size || textOf(await file.read(start, start + 8)) !== PNG_START) {
      return found;
    }
    for (let pos = 8, block = 0; block < BLOCKS_LOOKED_AT && found.includes(null) && pos + 12 <= length; block++) {
      const head = await file.read(start + pos, start + pos + 8);
      const size = new DataView(head.buffer, head.byteOffset, 4).getUint32(0);
      const type = textOf(head.subarray(4, 8));
      if (type === 'IDAT' || type === 'IEND' || pos + 12 + size > length) {
        return found;
      }
      if (type === 'tEXt' && size <= TEXT_MAX) {
        const data = textOf(await file.read(start + pos + 8, start + pos + 8 + size));
        const i = keywords.findIndex(k => data.startsWith(k + '\0'));
        if (i >= 0) {
          found[i] ??= data.slice(keywords[i].length + 1);
        }
      }
      pos += 12 + size;
    }
    return found;
  } catch (e) {
    if (e instanceof Refused) {
      return found;
    }
    throw e;
  }
}

/** The text of one such block (`backgroundTexts`). */
export const backgroundText = async (file: ByteReader, page: number, keyword: string): Promise<string | null> => (await backgroundTexts(file, page, [keyword]))[0];

/** The page block of a page (counted from 0) and its background layer block, or a Refused. */
async function backgroundOf(file: ByteReader, footer: Entry[], page: number): Promise<{what: string; block: string; layer: string}> {
  const what = 'page ' + (page + 1);
  const block = await pageBlock(file, footer, page);
  field(block, 'PAGESTYLE', what);
  field(block, 'PAGESTYLEMD5', what);
  const layer = textOf(await blockAt(file, Number(field(block, 'BGLAYER', what)), 'the background layer'));
  field(layer, 'LAYERBITMAP', 'the background layer');
  return {what, block, layer};
}

/**
 * Null when the background of this page (counted from 0) can be changed, else why not: the file or the page's blocks
 * cannot be followed to the place where the background is named. Reads the footer and two blocks.
 */
export async function noteRefusal(file: ByteReader, page: number): Promise<string | null> {
  try {
    await backgroundOf(file, await footerOf(file), page);
    return null;
  } catch (e) {
    if (e instanceof Refused) {
      return e.message;
    }
    throw e;
  }
}

/** True when the file ends in a footer, "tail" and the footer's address, as after a whole write of the note app or this one. */
export async function endsWhole(file: ByteReader): Promise<boolean> {
  try {
    await footerOf(file);
    return true;
  } catch (e) {
    if (e instanceof Refused) {
      return false;
    }
    throw e;
  }
}

/** How many bytes are looked at in one read when the rest of a file must be zeros. */
const ZERO_PART = 1 << 16;

/**
 * True when the file holds a write of these bytes that broke off, so it can be cut back to `mark.length`: it still ends
 * there as it did, what follows begins as what was sent and is no longer than it, and the file does not end in a footer.
 * A power loss can also leave the file longer with zeros where the bytes should be: what follows may therefore be the
 * sent bytes up to some point and nothing but zeros from there to the end. A file the note app has saved since ends in a
 * footer, and a write that got through does too: neither is cut. `NoteAppend.cut` has the same rule.
 */
export async function brokenOff(file: ByteReader, mark: AppendMark): Promise<boolean> {
  const [end, start] = [fromHex(mark.end), fromHex(mark.start)];
  if (end.length === 0 || file.size <= mark.length || file.size > mark.length + mark.added || mark.length < end.length) {
    return false;
  }
  const after = Math.min(start.length, file.size - mark.length);
  if (!sameBytes(await file.read(mark.length - end.length, mark.length), end)) {
    return false;
  }
  const there = await file.read(mark.length, mark.length + after);
  let same = 0;
  while (same < after && there[same] === start[same]) {
    same++;
  }
  for (let at = mark.length + same; same < after && at < file.size; at += ZERO_PART) {
    if (!(await file.read(at, Math.min(file.size, at + ZERO_PART))).every(v => v === 0)) {
      return false;
    }
  }
  return !(await endsWhole(file));
}

/** The bytes to add at the end of the file, so that the page (counted from 0) of that size has this background. */
export async function backgroundBytes(file: ByteReader, page: number, size: Size, background: Background): Promise<Appended> {
  try {
    const {md5, png} = background;
    if (!/^[^<>:]+$/.test(background.name) || !/^[^<>:]+$/.test(md5)) {
      throw new Refused('the name or the MD5 of the picture has a character the note cannot hold');
    }
    const name = inFile(background.name);
    const footer = await footerOf(file);
    const {what, block: old, layer} = await backgroundOf(file, footer, page);
    const found = pngSize(png);
    if (found.width !== size.width || found.height !== size.height) {
      throw new Refused('the picture is ' + found.width + ' x ' + found.height + ' and the page ' + size.width + ' x ' + size.height);
    }
    const style = 'STYLE_' + name + md5;
    // A picture of this name and MD5 the note holds already is used again, when it is byte for byte this one.
    const held = footer.find(e => e[0] === style);
    if (held && !sameBytes(await blockAt(file, Number(held[1]), 'the picture ' + style), png)) {
      throw new Refused('the note holds another picture of that name and MD5');
    }

    const parts: Uint8Array[] = [];
    let end = file.size;
    const add = (content: Uint8Array): number => {
      const at = end;
      const block = new Uint8Array(4 + content.length);
      new DataView(block.buffer).setInt32(0, content.length, true);
      block.set(content, 4);
      parts.push(block);
      end += block.length;
      return at;
    };
    const pngAt = held ? Number(held[1]) : add(png);
    const layerAt = add(bytesOf(withField(layer, 'LAYERBITMAP', String(pngAt), 'the background layer')));
    let block = withField(old, 'PAGESTYLE', name, what);
    block = withField(block, 'PAGESTYLEMD5', md5, what);
    const pageAt = add(bytesOf(withField(block, 'BGLAYER', String(layerAt), what)));
    const entries = footer.map(([k, v]): Entry => [k, k === 'PAGE' + (page + 1) ? String(pageAt) : k === 'DIRTY' ? String(Number(v) + 1) : v]);
    if (!held) {
      const after = entries.map(e => e[0].startsWith('STYLE_')).lastIndexOf(true);
      entries.splice(after < 0 ? entries.length : after + 1, 0, [style, String(pngAt)]);
    }
    const footerAt = add(bytesOf(footerText(entries)));
    if (end + 8 > 0x7fffffff) {
      throw new Refused('the file would be too large for its addresses');
    }
    const last = new Uint8Array(8);
    last.set(bytesOf('tail'));
    new DataView(last.buffer).setInt32(4, footerAt, true);
    parts.push(last);
    const bytes = new Uint8Array(end + 8 - file.size);
    let at = 0;
    for (const part of parts) {
      bytes.set(part, at);
      at += part.length;
    }
    return {kind: 'bytes', bytes, length: file.size, end: await file.read(file.size - END_BYTES < 0 ? 0 : file.size - END_BYTES, file.size)};
  } catch (e) {
    if (e instanceof Refused) {
      return {kind: 'refused', why: e.message};
    }
    throw e;
  }
}
