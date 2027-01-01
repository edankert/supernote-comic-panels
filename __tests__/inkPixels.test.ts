import {LAZY_BLOCK_BYTES, base64Bytes, inkPixelsFromBits, inkPixelsFromGrid, lazyBase64Bytes, poolCells} from '../src/inkPixels';
import {inkMapFromRaw, templateWalls, unpackInkBits} from '../src/pixels';

/** A small picture as raw PNG rows (filter 0), white with the given pixels black. */
function picture(width: number, height: number, black: [number, number][]): Uint8Array {
  const raw = new Uint8Array(height * (width * 4 + 1)).fill(255);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
  }
  for (const [x, y] of black) {
    const i = y * (width * 4 + 1) + 1 + x * 4;
    raw[i] = raw[i + 1] = raw[i + 2] = 0;
  }
  return raw;
}

/** Packs one bit per pixel as the native decoder does: pixel i is bit (i % 8) of byte (i / 8), lowest bit first. */
function pack(width: number, height: number, black: [number, number][]): string {
  const bytes = new Uint8Array(Math.ceil((width * height) / 8));
  for (const [x, y] of black) {
    const i = y * width + x;
    bytes[Math.floor(i / 8)] |= 1 << i % 8; // eslint-disable-line no-bitwise
  }
  return Buffer.from(bytes).toString('base64');
}

describe("the template's ink pixel by pixel", () => {
  const W = 13;
  const H = 7;
  const black: [number, number][] = [[0, 0], [5, 1], [12, 6], [7, 3], [8, 3]];

  it('decoded a block at a time when asked (TASK-0092), base64 gives the same bytes as decoded at once', () => {
    let seed = 7;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648);
    // Lengths that end with two, one and no "=", and that end inside and at the edge of a block.
    for (const n of [1, 2, 3, LAZY_BLOCK_BYTES - 1, LAZY_BLOCK_BYTES, LAZY_BLOCK_BYTES + 1, 3 * LAZY_BLOCK_BYTES + 2]) {
      const bytes = Uint8Array.from({length: n}, () => next() % 256);
      const text = Buffer.from(bytes).toString('base64');
      const lazy = lazyBase64Bytes(text)!;
      expect(lazy.length).toBe(n);
      // Read from the end first, so a later block is filled before an earlier one.
      const got = new Uint8Array(n);
      for (let i = n - 1; i >= 0; i--) {
        const block = Math.floor(i / LAZY_BLOCK_BYTES);
        if (lazy.done[block] === 0) {
          lazy.fill(block);
        }
        got[i] = lazy.bytes[i];
      }
      expect([...got]).toEqual([...base64Bytes(text)]);
    }
  });

  it('base64 with line breaks or other characters is decoded at once, as before', () => {
    expect(lazyBase64Bytes('AAEC\n/w==')).toBeNull();
    expect(lazyBase64Bytes('AAE')).toBeNull();
    const bits = Buffer.from(Uint8Array.from({length: 12}, (_, i) => i * 21)).toString('base64');
    const wrapped = bits.slice(0, 8) + '\n' + bits.slice(8);
    const a = inkPixelsFromBits(bits, 12, 8);
    const b = inkPixelsFromBits(wrapped, 12, 8);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 12; x++) {
        expect(b.ink(x, y)).toBe(a.ink(x, y));
      }
    }
  });

  it('the check of the text runs no regular expression over it, whatever its size (TASK-0092, review finding 5)', () => {
    const text = Buffer.from(Uint8Array.from({length: 600000}, (_, i) => (i * 7) % 256)).toString('base64');
    const test = jest.spyOn(RegExp.prototype, 'test');
    const exec = jest.spyOn(RegExp.prototype, 'exec');
    try {
      const lazy = lazyBase64Bytes(text)!;
      expect(lazy.length).toBe(600000);
      expect(test).not.toHaveBeenCalled();
      expect(exec).not.toHaveBeenCalled();
    } finally {
      test.mockRestore();
      exec.mockRestore();
    }
  });

  it('a text of the right length with a letter that is not base64 is noticed when its block is read: a line says so, and the pixels are those of the full decode (TASK-0092, review finding 5)', () => {
    const SIDE = 64;
    const bytes = Uint8Array.from({length: (SIDE * SIDE) / 8}, (_, i) => (i * 37) % 256);
    const good = Buffer.from(bytes).toString('base64');
    const bad = good.slice(0, 100) + '*' + good.slice(101);
    const lines: string[] = [];
    const pixels = inkPixelsFromBits(bad, SIDE, SIDE, line => lines.push(line));
    const full = base64Bytes(bad);
    for (let y = 0; y < SIDE; y++) {
      for (let x = 0; x < SIDE; x++) {
        const p = y * SIDE + x;
        // eslint-disable-next-line no-bitwise
        const want = (p >> 3) < full.length && ((full[p >> 3] >> (p & 7)) & 1) === 1;
        expect(pixels.ink(x, y)).toBe(want);
      }
    }
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('not plain base64');
  });

  it('too few bits for the picture are refused, decoded at once or a block at a time', () => {
    const short = Buffer.from(new Uint8Array(4)).toString('base64');
    expect(() => inkPixelsFromBits(short, 12, 8)).toThrow();
    expect(() => inkPixelsFromBits(short.slice(0, 4) + '\n' + short.slice(4), 12, 8)).toThrow();
  });

  it('reads base64 as the bytes it holds, skipping padding and line breaks', () => {
    expect([...base64Bytes('AAEC/w==')]).toEqual([0, 1, 2, 255]);
    expect([...base64Bytes('AAEC\n/w==')]).toEqual([0, 1, 2, 255]);
  });

  it('white stretches passed over at once give the same bytes as read letter by letter (TASK-0216)', () => {
    let seed = 216;
    const next = (n: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % n;
    };
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    /** Every letter read by itself. */
    const plain = (text: string) => {
      const all = [...text].map(c => letters.indexOf(c)).filter(v => v >= 0).map(v => v.toString(2).padStart(6, '0')).join('');
      return Array.from({length: Math.floor(all.length / 8)}, (_x, i) => parseInt(all.slice(i * 8, i * 8 + 8), 2));
    };
    for (let round = 0; round < 500; round++) {
      // Runs of 'A' of any length at any place, other letters, and now and then a line break or padding, which shift the groups.
      const text = Array.from({length: 1 + next(8)}, () => {
        const what = next(10);
        return what < 5 ? 'A'.repeat(next(60)) : what < 9 ? Array.from({length: next(12)}, () => letters[next(64)]).join('') : '\n=*'[next(3)];
      }).join('');
      expect([text, [...base64Bytes(text)]]).toEqual([text, plain(text)]);
    }
  });

  it("the native decoder's packed bits give the same pixels as the cell-per-pixel map, and nothing off the picture", () => {
    const bits = pack(W, H, black);
    const packed = inkPixelsFromBits(bits, W, H);
    const grid = inkPixelsFromGrid(unpackInkBits(bits, W, H, 1));
    const fromRaw = inkPixelsFromGrid(inkMapFromRaw(picture(W, H, black), W, H, 1));
    for (let y = -1; y <= H; y++) {
      for (let x = -1; x <= W; x++) {
        const want = black.some(([bx, by]) => bx === x && by === y);
        expect([packed.ink(x, y), grid.ink(x, y), fromRaw.ink(x, y)]).toEqual([want, want, want]);
      }
    }
    expect(() => inkPixelsFromBits('AA==', W, H)).toThrow();
  });

  it('pooled into 4 px cells with no ink left out, the pixels give the same walls as reading the picture in 4 px cells', () => {
    const raw = picture(W, H, black);
    // Limits of 1 px keep every ink pixel, so only the pooling of templateWalls is compared.
    expect(templateWalls(inkMapFromRaw(raw, W, H, 1), 4, 1, 1)).toEqual(inkMapFromRaw(raw, W, H, 4));
    expect(poolCells(inkMapFromRaw(raw, W, H, 1), 4)).toEqual(inkMapFromRaw(raw, W, H, 4));
    expect(() => poolCells(inkMapFromRaw(raw, W, H, 4), 4)).toThrow();
    expect(() => templateWalls(inkMapFromRaw(raw, W, H, 4), 4)).toThrow();
  });
});
