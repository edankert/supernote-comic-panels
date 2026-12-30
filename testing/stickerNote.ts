/**
 * A small note file built in code, for the tests of src/sticker-file.ts: header, pages with stroke records and one packed
 * picture per layer, and a footer, in the layout that file reads. Nothing here is from a real note.
 * @format
 */
/* eslint-disable no-bitwise -- numbers are written byte by byte here */
import {walkRecord} from '../src/sticker-file';
import {base64, PAGE, strokeBytes, type StrokeSpec} from './noteBytes';

/** strokeBytes stores points for this page size. */
export const SIZE = PAGE;

export interface Rec extends StrokeSpec {
  layer?: number;
  page?: number;
  type?: number;
  /** Where a heading or link record says it lies, "left,top,width,height". */
  place?: string;
  /** The record's status: 0 as the note app writes a stroke, -4 hidden, and others where it keeps an old state. */
  status?: number;
  /** Values of the list after the type, by their position, for a picture or a text box. They need `place`. */
  values?: Record<number, string>;
}

/** A block of the note file for a heading or a link, with its tags. */
export interface Mark {
  kind: 'TITLE' | 'LINKO';
  /** A value 'picture' is written as the position of a block of its own. */
  tags: Record<string, string>;
}

const chars = (s: string): number[] => Array.from(s, c => c.charCodeAt(0));

/** A record the maker reads to its last byte, with the layer and the page number at their places. */
export function record(spec: Rec): Uint8Array {
  const bytes = Uint8Array.from(strokeBytes({points: [{x: 10, y: 20}, {x: 30, y: 40}], rest: 38, ...spec}));
  const view = new DataView(bytes.buffer);
  view.setInt32(28, spec.page ?? 1, true);
  view.setInt32(44, spec.layer ?? 0, true);
  // The type follows the 8 bytes after the list of cutting strokes, 38 - 8 bytes before the end.
  view.setInt32(bytes.length - 30, spec.type ?? 0, true);
  if (spec.status !== undefined) {
    view.setInt32(walkRecord(bytes).spans.status[0], spec.status, true);
  }
  if (spec.place === undefined) {
    return bytes;
  }
  // The first list after the type, empty until now: 20 values, each in base64 and followed by a comma, the fifth and the sixth being the place.
  const values = ['0', '0', String(spec.type ?? 0), 'none', spec.place, spec.place, ...new Array(14).fill('none')];
  Object.entries(spec.values ?? {}).forEach(([at, value]) => (values[Number(at)] = value));
  const list = chars(values.map(v => base64(Uint8Array.from(chars(v))) + ',').join(''));
  const at = bytes.length - 25;
  const out = new Uint8Array(bytes.length + list.length);
  out.set(bytes.subarray(0, at));
  new DataView(out.buffer).setInt32(at, list.length, true);
  out.set(list, at + 4);
  out.set(bytes.subarray(at + 4), at + 4 + list.length);
  return out;
}

/** A packed picture of width x height pixels of one colour, or with one pixel of another colour first. */
export function picture(size = SIZE, first = 0x62): Uint8Array {
  // Packed once for each size and first pixel; every caller gets its own copy.
  const key = size.width + 'x' + size.height + ' ' + first;
  let packed = pictures.get(key);
  if (!packed) {
    packed = pack(size, first);
    pictures.set(key, packed);
  }
  return packed.slice();
}

const pictures = new Map<string, Uint8Array>();

function pack(size: {width: number; height: number}, first: number): Uint8Array {
  const out: number[] = first === 0x62 ? [] : [first, 0];
  let left = size.width * size.height - (first === 0x62 ? 0 : 1);
  while (left > 0) {
    const n = Math.min(left, 128);
    out.push(0x62, n - 1);
    left -= n;
  }
  return Uint8Array.from(out);
}

export interface Page {
  records: Uint8Array[];
  /** The pictures of the layers, by name. A layer with records needs one. */
  pictures: Partial<Record<'MAINLAYER' | 'LAYER1' | 'LAYER2' | 'LAYER3', Uint8Array>>;
  marks?: Mark[];
}

export function note(pages: Page[]): Uint8Array {
  const out: number[] = Array.from('noteSN_FILE_VER_20260016', c => c.charCodeAt(0));
  const int = (n: number) => out.push(n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255);
  const block = (body: ArrayLike<number>): number => {
    const at = out.length;
    int(body.length);
    for (let i = 0; i < body.length; i++) {
      out.push(body[i]);
    }
    return at;
  };
  const textBlock = (s: string) => block(Array.from(s, c => c.charCodeAt(0)));
  textBlock('<APPLY_EQUIPMENT:N5>');
  const footer = pages.map((page, i) => {
    const body: number[] = [];
    const le = (n: number) => body.push(n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255);
    le(page.records.length);
    page.records.forEach(r => {
      le(r.length);
      r.forEach(b => body.push(b));
    });
    const path = page.records.length > 0 ? block(body) : 0;
    const layers = Object.entries(page.pictures).map(([name, p]) => {
      const bitmap = block(p as Uint8Array);
      return '<' + name + ':' + textBlock('<LAYERPROTOCOL:RATTA_RLE><LAYERBITMAP:' + bitmap + '>') + '>';
    });
    const marks = (page.marks ?? []).map((m, k) => {
      const words = Object.entries(m.tags).map(([name, value]) => '<' + name + ':' + (value === 'picture' ? block([1, 2, 3]) : value) + '>').join('');
      return '<' + m.kind + '_' + String(i + 1).padStart(4, '0') + String(k).padStart(16, '0') + ':' + textBlock(words) + '>';
    });
    return '<PAGE' + (i + 1) + ':' + textBlock('<ORIENTATION:1000><TOTALPATH:' + path + '>' + layers.join('')) + '>' + marks.join('');
  });
  int(textBlock(footer.join('')));
  return Uint8Array.from(out);
}

export const reader = (bytes: Uint8Array) => ({size: bytes.length, read: async (start: number, end: number) => bytes.slice(start, end)});
