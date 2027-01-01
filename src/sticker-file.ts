/**
 * Two small jobs on bytes. "Layer" reads where the points begin in the .sticker file the Supernote made from the lines it
 * was handed (TASK-0191), and the plugin turns bytes into base64 for its Android module. No device call and no node or
 * React Native API: the bytes come from the reader passed in.
 */
/* eslint-disable no-bitwise -- bytes are put together and taken apart here */

import {parseStroke} from './note-file';

/** The bytes of a file, in slices: end is not included. The same shape as ByteReader in src/note-file.ts. */
export interface ByteReader {
  size: number;
  read(start: number, end: number): Promise<Uint8Array>;
}

/** Nothing in a note is bigger than this, so a larger length means the reading is out of step. */
const MAX_BLOCK = 64 * 1024 * 1024;
function text(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 4096) {
    out += String.fromCharCode(...Array.from(bytes.subarray(i, i + 4096)));
  }
  return out;
}

async function exactly(file: ByteReader, start: number, end: number): Promise<Uint8Array> {
  if (!(start >= 0) || end > file.size || end < start || end - start > MAX_BLOCK) {
    throw new Error('bytes ' + start + ' to ' + end + ' are not in a file of ' + file.size);
  }
  const bytes = await file.read(start, end);
  if (bytes.length !== end - start) {
    throw new Error('the file gave ' + bytes.length + ' bytes of ' + (end - start));
  }
  return bytes;
}

const uint = (bytes: Uint8Array, at = 0): number => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(at, true);
const int = (bytes: Uint8Array, at: number): number => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getInt32(at, true);

async function block(file: ByteReader, position: number): Promise<Uint8Array> {
  const length = uint(await exactly(file, position, position + 4));
  return exactly(file, position + 4, position + 4 + length);
}

function tags(bytes: Uint8Array): Map<string, string> {
  const out = new Map<string, string>();
  const words = text(bytes);
  const tag = /<([^:<>]+):([^<>]*)>/g;
  for (let m = tag.exec(words); m !== null; m = tag.exec(words)) {
    out.set(m[1], m[2]);
  }
  return out;
}

/**
 * How far inside the upper left corner of a sticker file its strokes' points begin, in the file's pixels; null when it
 * holds no point. `shortPx` is the short side of the page in pixels: a sticker of a landscape page too states its points
 * across the short side (seen on a Manta, TASK-0191).
 */
export async function stickerInkStart(file: ByteReader, shortPx: number): Promise<{x: number; y: number} | null> {
  const footer = tags(await block(file, uint(await exactly(file, file.size - 4, file.size))));
  const records = recordsOf(await block(file, Number(footer.get('STICKERTRAILS'))));
  let [x, y] = [Infinity, Infinity];
  for (const record of records) {
    const stroke = parseStroke(record);
    for (const p of stroke.points) {
      const unit = stroke.maxAcross / shortPx;
      [x, y] = [Math.min(x, (stroke.maxAcross - p.b) / unit), Math.min(y, p.a / unit)];
    }
  }
  return Number.isFinite(x) && Number.isFinite(y) ? {x, y} : null;
}

/** The records of a TOTALPATH block. A count below 0 means the block is packed, which no A5 X2 note was seen to be. */
function recordsOf(body: Uint8Array): Uint8Array[] {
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
