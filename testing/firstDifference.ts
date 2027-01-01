/** Where two values differ, for the tests that compare large answers such as the cells of a page. */

/** How far two numbers may lie apart and still count as the same answer. */
export const TOLERANCE = 0.000001;

type Thing = Record<string, unknown>;
const isThing = (x: unknown): x is Thing => typeof x === 'object' && x !== null;
/** A value in a difference, cut short. */
function shown(x: unknown): string {
  if (ArrayBuffer.isView(x)) {
    return x.constructor.name + ' of ' + (x as Uint8Array).length;
  }
  let text: string;
  try {
    text = JSON.stringify(x) ?? String(x);
  } catch {
    text = String(x);
  }
  return text.length > 160 ? text.slice(0, 157) + '...' : text;
}

/**
 * How many bytes at the start of two arrays of bytes of one length are sure to be the same, found four bytes at a time: the
 * cells of a page are compared many times in a test (TASK-0123). 0 for any other arrays.
 */
function sameStart(p: Uint8Array, q: Uint8Array): number {
  if (p.BYTES_PER_ELEMENT !== 1 || q.BYTES_PER_ELEMENT !== 1 || p.byteOffset % 4 || q.byteOffset % 4) {
    return 0;
  }
  const words = Math.floor(p.length / 4);
  const a = new Uint32Array(p.buffer, p.byteOffset, words);
  const b = new Uint32Array(q.buffer, q.byteOffset, words);
  let i = 0;
  while (i < words && a[i] === b[i]) {
    i++;
  }
  return 4 * i;
}

/**
 * The first place where two answers differ, as a path and the two values; null when they agree. Functions are not compared. A key that holds `undefined` counts as missing.
 */
export function firstDifference(a: unknown, b: unknown, path = 'answer'): string | null {
  if (a === b) {
    return null;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= TOLERANCE || (Number.isNaN(a) && Number.isNaN(b)) ? null : `${path}: ${a} against ${b}`;
  }
  if (typeof a === 'function' && typeof b === 'function') {
    return null;
  }
  if (!isThing(a) || !isThing(b)) {
    return `${path}: ${shown(a)} against ${shown(b)}`;
  }
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    const [p, q] = [a as unknown as Uint8Array, b as unknown as Uint8Array];
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || p.length !== q.length) {
      return `${path}: ${shown(a)} against ${shown(b)}`;
    }
    for (let i = sameStart(p, q); i < p.length; i++) {
      if (p[i] !== q[i]) {
        return `${path}[${i}]: ${p[i]} against ${q[i]}`;
      }
    }
    return null;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return `${path}: ${shown(a)} against ${shown(b)}`;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return `${path}.length: ${a.length} against ${b.length} (${shown(a)} against ${shown(b)})`;
    }
    for (let i = 0; i < a.length; i++) {
      const d = firstDifference(a[i], b[i], `${path}[${i}]`);
      if (d) {
        return d;
      }
    }
    return null;
  }
  if (a instanceof Map || a instanceof Set) {
    return b instanceof Map || b instanceof Set ? firstDifference([...a], [...b], path) : `${path}: ${shown(a)} against ${shown(b)}`;
  }
  const [p, q] = [a as Thing, b as Thing];
  const keys = new Set([...Object.keys(p), ...Object.keys(q)]);
  for (const key of keys) {
    if (p[key] === undefined && q[key] === undefined) {
      continue;
    }
    const d = firstDifference(p[key], q[key], `${path}.${key}`);
    if (d) {
      return d;
    }
  }
  return null;
}
