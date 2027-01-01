/**
 * Builds a small note file with page and layer blocks, "tail" and STYLE entries, as src/note-background.ts reads it, for
 * the unit tests. It is not part of the plugin.
 * @format
 */
import {NOTE_VERSION} from '../src/note-background';

export interface PageSpec {
  records?: Uint8Array[];
  style?: string;
  md5?: string;
}

export const WHITE_RLE = Uint8Array.from([0x62, 0xff, 0x62, 0xff]);

/** A PNG's first 24 bytes, with its size, and a few bytes after them. */
export function pngOf(width: number, height: number, body = 'made up'): Uint8Array {
  const head = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82];
  const be = (n: number) => [24, 16, 8, 0].map(by => Math.floor(n / 2 ** by) % 256);
  return Uint8Array.from([...head, ...be(width), ...be(height), ...Array.from(body, c => c.charCodeAt(0))]);
}

export function backgroundNote(pages: PageSpec[], version = NOTE_VERSION): Uint8Array {
  const bytes: number[] = Array.from(version, c => c.charCodeAt(0));
  const int = (n: number) => [0, 8, 16, 24].map(by => Math.floor(n / 2 ** by) % 256);
  const block = (content: ArrayLike<number>): number => {
    const at = bytes.length;
    bytes.push(...int(content.length), ...Array.from(content));
    return at;
  };
  const text = (value: string) => block(Array.from(value, c => c.charCodeAt(0)));
  const white = block(WHITE_RLE);
  const footer = pages.map((page, i) => {
    const records = page.records ?? [];
    const paths = records.length === 0 ? 0 : block([...int(records.length), ...records.flatMap(r => [...int(r.length), ...Array.from(r)])]);
    const layer = text('<LAYERTYPE:NOTE><LAYERNAME:BGLAYER><LAYERBITMAP:' + white + '><LAYERRECOGN:0>');
    const at = text(
      '<PAGESTYLE:' + (page.style ?? 'style_white') + '><PAGESTYLEMD5:' + (page.md5 ?? '0') + '><LAYERINFO:[{"layerId"#0}]><MAINLAYER:0><BGLAYER:' + layer + '><TOTALPATH:' + paths + '><ORIENTATION:1000>',
    );
    return '<PAGE' + (i + 1) + ':' + at + '>';
  });
  const at = text(footer.join('') + '<DIRTY:3><FILE_FEATURE:24><STYLE_style_white:' + white + '>');
  bytes.push(...Array.from('tail', c => c.charCodeAt(0)), ...int(at));
  return Uint8Array.from(bytes);
}
