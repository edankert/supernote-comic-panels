/* eslint-disable no-bitwise -- base64 and the packed pixels are defined in bits */
/**
 * The template's ink pixel by pixel. The walls (pixels.ts) keep the page as cells of 4 x 4 pixels, which is enough to find
 * panels but not to say where a border's edges are: an 8 px border at y 707..714 fills the cells of y 704..715, whose middle
 * is a pixel off the border's own middle. Split and Merge read the true edges here (`trueBorder` in edits.ts). Pure; the
 * device reads in supernote.ts make these from the template picture.
 */
import type {CellGrid} from './pixels';

/** The template's ink, one answer per pixel: `ink(x, y)` is true when the pixel in column x and row y is ink. */
export type InkPixels = {width: number; height: number; ink: (x: number, y: number) => boolean; grey?: (x: number, y: number) => number};

/** The ink with the pen colour of its grey pixels, 157 or 201, and 0 for any other pixel (TASK-0201). */
export function withGreys(pixels: InkPixels, dark: InkPixels | null, light: InkPixels | null): InkPixels {
  if (!dark && !light) {
    return pixels;
  }
  return {...pixels, grey: (x, y) => (dark?.ink(x, y) ? 157 : light?.ink(x, y) ? 201 : 0)};
}

/** The pixels of an ink map with one cell per pixel (`cell` 1), such as `inkMapRows(raw, width, height, 1)` gives. */
export function inkPixelsFromGrid(grid: CellGrid): InkPixels {
  if (grid.cell !== 1) {
    throw new Error('An ink map of ' + grid.cell + ' px cells has no pixels to read.');
  }
  const {cols, rows, cells} = grid;
  return {width: cols, height: rows, ink: (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && cells[y * cols + x] === 1};
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** A stretch of base64 that stands for bytes of zero, as most of a page's pixels are: white. */
const NO_INK = 'A'.repeat(16);

/**
 * The bytes of a base64 text. Padding and line breaks are skipped. A stretch of `NO_INK` that starts where a group of four
 * letters starts is passed over at once, since the bytes are zero already: on a page with nine panels reading every pixel
 * block of a 1920 x 2560 page took 55 ms on the Mac without the JIT and now takes 14 ms (TASK-0216).
 */
export function base64Bytes(text: string): Uint8Array {
  const lookup = new Int16Array(128).fill(-1);
  for (let i = 0; i < BASE64.length; i++) {
    lookup[BASE64.charCodeAt(i)] = i;
  }
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let acc = 0;
  let bits = 0;
  let at = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    // 65 is 'A', six bits of zero. With no bits waiting, a group of four starts here.
    if (code === 65 && bits === 0 && text.startsWith(NO_INK, i)) {
      at += (NO_INK.length / 4) * 3;
      i += NO_INK.length - 1;
      continue;
    }
    const v = code < 128 ? lookup[code] : -1;
    if (v < 0) {
      continue;
    }
    acc = ((acc << 6) | v) & 0xffffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at++] = (acc >> bits) & 0xff;
    }
  }
  return out.subarray(0, at);
}

/**
 * The pixels from the native decoder's answer at one cell per pixel: `bits` is base64, and pixel i = y * width + x is bit
 * (i % 8) of byte (i / 8), from the lowest bit, as `unpackInkBits` in pixels.ts reads it. The bits stay packed (about 330 KB
 * for a page of 1404 x 1872), because Split and Merge read only a few hundred pixels. For the same reason they are decoded
 * from base64 one block at a time, when a pixel in the block is first read (`lazyBase64Bytes`, TASK-0092). `note` gets a
 * line for the device log when the block decode cannot be used and the text is decoded at once.
 */
export function inkPixelsFromBits(bits: string, width: number, height: number, note?: (line: string) => void): InkPixels {
  const need = Math.ceil((width * height) / 8);
  let lazy: ReturnType<typeof lazyBase64Bytes> = null;
  try {
    lazy = lazyBase64Bytes(bits, note);
  } catch (e) {
    note?.('the block decode failed, so the pixels are decoded at once: ' + (e instanceof Error ? e.message : String(e)));
  }
  if (!lazy) {
    const bytes = base64Bytes(bits);
    if (bytes.length < need) {
      throw new Error('The native template decode returned fewer pixels than its size says.');
    }
    return {
      width,
      height,
      ink: (x, y) => x >= 0 && y >= 0 && x < width && y < height && ((bytes[(y * width + x) >> 3] >> ((y * width + x) & 7)) & 1) === 1,
    };
  }
  if (lazy.length < need) {
    throw new Error('The native template decode returned fewer pixels than its size says.');
  }
  const {bytes, done, fill} = lazy;
  return {
    width,
    height,
    ink: (x, y) => {
      if (x < 0 || y < 0 || x >= width || y >= height) {
        return false;
      }
      const p = y * width + x;
      const i = p >> 3;
      if (done[Math.floor(i / LAZY_BLOCK_BYTES)] === 0) {
        fill(Math.floor(i / LAZY_BLOCK_BYTES));
      }
      return ((bytes[i] >> (p & 7)) & 1) === 1;
    },
  };
}

/** The bytes in one block of `lazyBase64Bytes`: a multiple of 3, so a block starts at a whole group of four letters. */
export const LAZY_BLOCK_BYTES = 3072;

/**
 * The bytes of a base64 text, to be decoded one block of LAZY_BLOCK_BYTES at a time: `fill(block)` decodes that block into
 * `bytes` and marks it in `done`. Once its block is filled, `bytes[i]` is `base64Bytes(text)[i]`; `length` is the number
 * of bytes. The full decode of a template's pixels took 52 ms on the Mac without the JIT, about 0.8 s on the tablet, and a
 * press reads a few thousand pixels at most (TASK-0092).
 *
 * The check reads only the text's length and its last two letters, never the whole text: a regular expression over 1 MB
 * was never tried on the tablet's engine. Null when the length is not a multiple of four, as with line breaks: the caller
 * then decodes at once. A letter that is not base64 is found when its block is filled, because that block then gives fewer
 * bytes than it should. From then on the whole text is decoded at once, as `base64Bytes` reads it, and `note` gets a line.
 */
export function lazyBase64Bytes(
  text: string,
  note?: (line: string) => void,
): {length: number; bytes: Uint8Array; done: Uint8Array; fill: (block: number) => void} | null {
  const n = text.length;
  if (n % 4 !== 0) {
    return null;
  }
  const EQUALS = 61;
  const pad = n > 0 && text.charCodeAt(n - 1) === EQUALS ? (text.charCodeAt(n - 2) === EQUALS ? 2 : 1) : 0;
  const length = Math.max(0, (n / 4) * 3 - pad);
  const bytes = new Uint8Array(length);
  const done = new Uint8Array(Math.ceil(length / LAZY_BLOCK_BYTES));
  let whole = false;
  const fill = (block: number) => {
    const from = block * LAZY_BLOCK_BYTES;
    const end = Math.min(length, from + LAZY_BLOCK_BYTES);
    if (whole || from >= end) {
      return;
    }
    const part = base64Bytes(text.slice((from / 3) * 4, Math.ceil(end / 3) * 4));
    if (part.length < end - from) {
      whole = true;
      const all = base64Bytes(text);
      bytes.fill(0);
      bytes.set(all.subarray(0, length));
      done.fill(1);
      note?.('the template\'s pixels are not plain base64 (block ' + block + ' gave ' + part.length + ' of ' + (end - from) + ' bytes), so they are decoded at once');
      return;
    }
    bytes.set(part.subarray(0, end - from), from);
    done[block] = 1;
  };
  return {length, bytes, done, fill};
}

/**
 * An ink map with one cell per pixel pooled into cells of `cell` pixels: a cell is ink when any pixel in it is, the rule of
 * `inkMapRows` in pixels.ts. It keeps every ink pixel, thin ones too; the template read makes its walls with
 * `templateWalls` in pixels.ts instead, which leaves out thin template lines first (TASK-0032).
 */
export function poolCells(grid: CellGrid, cell: number): CellGrid {
  if (grid.cell !== 1) {
    throw new Error('Only an ink map of 1 px cells can be pooled.');
  }
  const cols = Math.ceil(grid.cols / cell);
  const rows = Math.ceil(grid.rows / cell);
  const cells = new Uint8Array(cols * rows);
  for (let y = 0; y < grid.rows; y++) {
    const line = grid.cells.subarray(y * grid.cols, (y + 1) * grid.cols);
    const rowStart = Math.floor(y / cell) * cols;
    for (let x = line.indexOf(1); x >= 0; x = line.indexOf(1, x + 1)) {
      cells[rowStart + Math.floor(x / cell)] = 1;
    }
  }
  return {cols, rows, cell, cells};
}
