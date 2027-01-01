/**
 * Where the points begin in a sticker file (TASK-0191), and the base64 of bytes. Every byte here is made up.
 * @format
 */
import {encodeBase64, stickerInkStart, type ByteReader} from '../src/sticker-file';
import {PAGE, strokeBytes, type StrokeSpec} from '../testing/noteBytes';

const le = (v: number): number[] => [0, 8, 16, 24].map(shift => (v >>> shift) & 0xff);
const chars = (s: string): number[] => Array.from(s, c => c.charCodeAt(0));
const reader = (bytes: Uint8Array): ByteReader => ({size: bytes.length, read: async (start, end) => bytes.slice(start, end)});

/** A sticker file holding these strokes: the block of strokes, the footer that names it, and the footer's address. */
function sticker(strokes: StrokeSpec[]): Uint8Array {
  const records = strokes.map(strokeBytes);
  const trails = [...le(records.length), ...records.flatMap(r => [...le(r.length), ...r])];
  const footer = chars('<STICKERTRAILS:4>');
  const out = [...chars('stic'), ...le(trails.length), ...trails];
  return new Uint8Array([...out, ...le(footer.length), ...footer, ...le(out.length)]);
}
const startOf = (strokes: StrokeSpec[]) => stickerInkStart(reader(sticker(strokes)), Math.min(PAGE.width, PAGE.height));

describe('TASK-0191 where the points of a sticker file begin', () => {
  it('gives the pixel of the leftmost and highest point of all strokes', async () => {
    const at = await startOf([
      {num: 1, points: [{x: 30, y: 200}, {x: 300, y: 250}]},
      {num: 2, points: [{x: 90, y: 40}, {x: 95, y: 400}]},
    ]);
    expect(Math.abs(at!.x - 30)).toBeLessThan(1);
    expect(Math.abs(at!.y - 40)).toBeLessThan(1);
  });

  it('reads the points of a stroke that says 0.75 as of any other (TASK-0193)', async () => {
    const at = await startOf([{num: 1, points: [{x: 30, y: 200}], scale: 0.75}]);
    expect(Math.abs(at!.x - 30)).toBeLessThan(1);
    expect(Math.abs(at!.y - 200)).toBeLessThan(1);
  });

  it('gives null for a sticker with no record', async () => {
    expect(await startOf([])).toBeNull();
  });

  it('throws on bytes that are no sticker', async () => {
    await expect(stickerInkStart(reader(new Uint8Array(40)), PAGE.width)).rejects.toThrow();
  });
});

describe('the base64 of bytes', () => {
  it('pads a last group of one or two bytes', () => {
    expect([1, 2, 3].map(n => encodeBase64(new Uint8Array(chars('abc'.slice(0, n)))))).toEqual(['YQ==', 'YWI=', 'YWJj']);
  });
});
