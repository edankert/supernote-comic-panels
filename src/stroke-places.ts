/**
 * Where the dark freehand strokes of some layers lie, for the warning that a Draw's lasso will hold drawing. The opening
 * reads no points of a dark stroke (that takes seconds on a busy page), so they are read here, only when it matters.
 * @format
 */
import {placeOfErased} from './clear';
import type {Point, Rect} from './geometry';
import {boundsOf} from './plan';

type Accessor = {size(): Promise<number>; getRange(a: number, b: number): Promise<unknown>};
type Listed = {layerNum?: unknown; userData?: unknown; type?: unknown; stroke?: unknown; contoursSrc?: unknown; recognizeResult?: unknown};

async function all(acc: unknown): Promise<unknown[]> {
  const a = acc as Accessor | null | undefined;
  if (!a || typeof a.size !== 'function') {
    return [];
  }
  const n = await a.size();
  return n > 0 ? ((await a.getRange(0, n)) as unknown[]) : [];
}

/** Where one stroke lies: its shapes, only its box, or not known. */
export type StrokePlace = Point[][] | {box: Rect} | null;

/** The outlines of a stroke with no points, else its box made `held` times smaller; null when it has neither. */
async function placeWithoutPoints(el: Listed, outlines: boolean, held: number): Promise<StrokePlace> {
  if (outlines) {
    try {
      const shapes = placeOfErased(await all(el.contoursSrc), null);
      if (shapes.length > 0) {
        return shapes.map(c => [...c, c[0]]);
      }
    } catch {
      // the box, then
    }
  }
  const [box] = placeOfErased(null, el.recognizeResult);
  return box ? {box: boundsOf(box.map(p => ({x: p.x / held, y: p.y / held})))} : null;
}

/**
 * Where each stroke on these layers lies, by its place in the list: its points; for a partly erased stroke, which has none,
 * its outlines; else its box, which the Supernote gives `held` times too large while the tablet is held the other way from
 * the note (`heldBy`). Null for a stroke that has none of these: it may lie anywhere.
 */
export async function readStrokePlaces(items: Listed[], layers: ReadonlySet<number>, held: number = 1): Promise<Map<number, StrokePlace>> {
  const out = new Map<number, StrokePlace>();
  for (const [at, el] of items.entries()) {
    if (!el.stroke || typeof el.layerNum !== 'number' || !layers.has(el.layerNum)) {
      continue;
    }
    try {
      const points = (await all((el.stroke as {points?: unknown}).points)) as Point[];
      out.set(at, points.length > 0 ? [points] : await placeWithoutPoints(el, true, held));
    } catch {
      out.set(at, await placeWithoutPoints(el, false, held));
    }
  }
  return out;
}
