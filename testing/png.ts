/**
 * Reads a PNG of 8 bits a channel with an alpha channel, the kind scripts/make-icons.js writes, for the tests of the icons.
 * @format
 */
import {readFileSync} from 'fs';
import {inflate} from 'pako';

export function readPng(path: string) {
  const file = readFileSync(path);
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  if (file[24] !== 8 || file[25] !== 6 || file[28] !== 0) {
    throw new Error(path + ': not an 8-bit RGBA picture without interlacing');
  }
  const parts: Buffer[] = [];
  for (let at = 8; at < file.length; at += file.readUInt32BE(at) + 12) {
    if (file.toString('ascii', at + 4, at + 8) === 'IDAT') {
      parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
    }
  }
  const data = inflate(Buffer.concat(parts));
  const stride = width * 4;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = data[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const corner = x >= 4 && y > 0 ? pixels[(y - 1) * stride + x - 4] : 0;
      const p = left + up - corner;
      const near = Math.abs(p - left) <= Math.abs(p - up) && Math.abs(p - left) <= Math.abs(p - corner) ? left : Math.abs(p - up) <= Math.abs(p - corner) ? up : corner;
      const add = [0, left, up, Math.floor((left + up) / 2), near][filter];
      pixels[y * stride + x] = (data[y * (stride + 1) + 1 + x] + add) % 256;
    }
  }
  let onlyBlack = true;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > 0 && pixels[i] + pixels[i + 1] + pixels[i + 2] > 0) {
      onlyBlack = false;
    }
  }
  return {width, height, pixels, onlyBlack, alpha: (x: number, y: number) => pixels[y * stride + x * 4 + 3]};
}
