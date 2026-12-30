/**
 * The comparisons of a "Template" run (TASK-0157): the quicker ones give the same answers and the same words as the old
 * ones (testing/oldCompare.ts), and on the sizes of the owner's test they take few steps. Steps are counted, not timed.
 */
import * as now from '../src/template-run';
import type {DeviceElement, InkList, StrokeInk} from '../src/template-run';
import * as old from '../testing/oldCompare';

let seed = 1;
/** A number from 0 to n - 1, the same on every run. */
const rnd = (n: number): number => {
  seed = (seed * 48271) % 2147483647;
  return seed % n;
};
const pick = <T,>(list: readonly T[]): T => list[rnd(list.length)];

/** An item from a small set of values, so duplicates and copies 1 px off come often. */
function item(): DeviceElement {
  const type = pick([0, 0, 700, 700, 200, 500]);
  const x = pick([10, 11, 12, 40]);
  const el: Record<string, unknown> = {type, layerNum: rnd(2), numInPage: rnd(5), thickness: pick([1, 1, 2]), userData: pick(['', '', 'cp1', null]), uuid: 'u' + rnd(1000)};
  if (type === 0) {
    el.stroke = {penColor: pick([0, 157]), penType: 1};
    el.pointCount = pick([3, 4]);
    el.contourCount = pick([1, 2]);
  }
  if (type === 700) {
    el.geometry = {type: 'straightLine', penColor: pick([0, 0, 254]), penType: 10, penWidth: pick([200, 1000]), points: [{x, y: 5}, {x: x + 100, y: 5}]};
  }
  if (type === 200) {
    el.picture = {rect: {left: x, top: 1, right: x + 50, bottom: 60}, picturePath: 'p'};
  }
  el.recognizeResult = {up_left_point_x: x, up_left_point_y: pick([4, 4, 7]), down_right_point_x: x + 100, down_right_point_y: 6};
  if (type === 500 && rnd(2)) {
    el.title = {X: x, Y: 1, width: 5, height: 5, style: 1, controlTrailNums: pick([[1, 2], [2, 3]])};
  }
  return el as DeviceElement;
}

const items = (n: number): DeviceElement[] => Array.from({length: n}, item);
/** The list as it was, or shuffled, or with a few items changed, left out or added: what two reads can look like. */
function variant(list: DeviceElement[]): DeviceElement[] {
  const out = list.map(el => JSON.parse(JSON.stringify(el)) as DeviceElement);
  if (rnd(3) === 0) {
    out.sort(() => rnd(3) - 1);
  }
  for (let change = rnd(4); change > 0 && out.length > 0; change--) {
    const at = rnd(out.length);
    const what = rnd(4);
    if (what === 0) {
      out.splice(at, 1);
    } else if (what === 1) {
      out.splice(at, 0, item());
    } else {
      const el = out[at] as {recognizeResult: {up_left_point_x: number}; geometry?: {points: {x: number}[]}; numInPage: number};
      if (what === 2) {
        el.recognizeResult.up_left_point_x += pick([1, 1, 3]);
        el.geometry?.points.forEach(p => (p.x += 1));
      } else {
        el.numInPage += 1;
      }
    }
  }
  return out;
}

const LISTS = now.INK_LISTS.map(r => r.name);
const read = (values: unknown[]): InkList => ({state: 'read', values});
function ink(): StrokeInk {
  const n = pick([0, 2, 2, 3]);
  const start = pick([1, 1, 2, Number.NaN]);
  const lists = {} as StrokeInk['lists'];
  for (const name of LISTS) {
    lists[name] = read(Array.from({length: n}, (_, i) => (name === 'points' ? [start + i, 5] : rnd(12) ? i : i + 1)));
  }
  lists.eraseLineTrailNums = pick<InkList>([{state: 'not-there'}, read([1]), read([2]), read([1])]);
  lists.contoursSrc = pick<InkList>([{state: 'not-there'}, read([]), read([[1, 2]]), read([[1, 3]])]);
  if (rnd(30) === 0) {
    lists[pick(LISTS)] = {state: 'failed'};
  }
  return {layerNum: rnd(2), numInPage: rnd(6), lists};
}
const inks = (n: number): StrokeInk[] => Array.from({length: n}, ink);
function inkVariant(list: StrokeInk[]): StrokeInk[] {
  const out = list.map(i => ({...i, lists: {...i.lists}}));
  if (rnd(2)) {
    out.sort(() => rnd(3) - 1);
  }
  for (let change = rnd(4); change > 0 && out.length > 0; change--) {
    const at = rnd(out.length);
    const what = rnd(4);
    if (what === 0) {
      out.splice(at, 1);
    } else if (what === 1) {
      out.splice(at, 0, ink());
    } else if (what === 2) {
      out[at].lists.eraseLineTrailNums = read([rnd(3)]);
    } else {
      out[at] = {...ink(), layerNum: out[at].layerNum, numInPage: out[at].numInPage};
    }
  }
  return out;
}

describe('the quicker comparisons answer as the old ones did (TASK-0157)', () => {
  test('lists of items, on random lists with duplicates and 1 px differences', () => {
    seed = 7;
    for (let run = 0; run < 1500; run++) {
      const a = items(rnd(9));
      // Now and then more than 20 differing items, so the words end with "and N more".
      const b = run % 100 === 0 ? items(30) : rnd(8) === 0 ? items(rnd(9)) : variant(a);
      for (const exact of [true, false]) {
        expect(now.holdsSameItems(a, b, exact)).toBe(old.holdsSameItems(a, b, exact));
      }
      for (const counts of [true, false]) {
        for (const all of [true, false]) {
          for (const asCopies of [true, false]) {
            expect(now.contentDiffers(b, a, counts, all, asCopies)).toBe(old.contentDiffers(b, a, counts, all, asCopies));
          }
        }
      }
      expect(now.orderDiffers(b, a)).toBe(old.orderDiffers(b, a));
      expect(now.smallNoteDiffers(b, a)).toBe(old.smallNoteDiffers(b, a));
    }
  });

  test('the points of pen strokes, on random strokes with duplicates and failed lists', () => {
    seed = 11;
    for (let run = 0; run < 3000; run++) {
      const a = inks(rnd(7));
      const b = rnd(8) === 0 ? inks(rnd(7)) : inkVariant(a);
      expect(now.inksDiffer(b, a)).toBe(old.inksDiffer(b, a));
      expect(now.inkCopiesDiffer(b, a)).toBe(old.inkCopiesDiffer(b, a));
      expect(now.eraserNumbersChanged(b, a)).toBe(old.eraserNumbersChanged(b, a));
    }
  });
});

describe('few steps on the sizes of the owner\'s test (TASK-0157)', () => {
  let steps = 0;
  /** A line item that counts every look at its kind. */
  const counted = (i: number): DeviceElement => {
    const el = {layerNum: 0, numInPage: i, geometry: {type: 'straightLine', penColor: 0, penType: 10, penWidth: 200, points: [{x: i, y: 1}, {x: i, y: 90}]}};
    return Object.defineProperty(el, 'type', {enumerable: true, get: () => {
      steps++;
      return 700;
    }}) as unknown as DeviceElement;
  };
  const page = (n: number): DeviceElement[] => Array.from({length: n}, (_, i) => counted(i));

  test('118 items next to 1561 are not twins, and nothing is compared', () => {
    const [mine, beside] = [page(118), page(1561)];
    steps = 0;
    expect(now.holdsSameItems(beside, mine, true)).toBe(false);
    expect(steps).toBe(0);
  });

  test('two pages of 1561 items are compared with one look or a few at each item', () => {
    const [was, is] = [page(1561), page(1561).reverse()];
    steps = 0;
    expect(now.holdsSameItems(was, is, true)).toBe(true);
    expect(steps).toBeLessThanOrEqual(10 * 3122);
  });

  test('118 copies are matched to their originals without comparing each with each', () => {
    const [was, is] = [page(118), page(118)];
    steps = 0;
    expect(now.contentDiffers(is, was, true, true, true)).toBeNull();
    expect(now.orderDiffers(is, was)).toBeNull();
    expect(now.smallNoteDiffers(is, was)).toBeNull();
    expect(steps).toBeLessThanOrEqual(40 * 236);
  });

  /** A stroke that counts every look at its lists. */
  const stroke = (i: number, eraser: number): StrokeInk => {
    const lists = {} as StrokeInk['lists'];
    for (const name of LISTS) {
      lists[name] = read(Array.from({length: 100}, (_, p) => (name === 'points' ? [i + p, i] : p)));
    }
    lists.eraseLineTrailNums = read([eraser]);
    const out = {layerNum: 0, numInPage: i};
    return Object.defineProperty(out, 'lists', {enumerable: true, get: () => {
      steps++;
      return lists;
    }}) as StrokeInk;
  };

  test.each([
    ['in the same order', false, 0],
    ['in another order', true, 0],
    ['with their eraser marks numbered anew', false, 500],
  ])('86 copies of strokes %s are each compared with few others', (_, turned, shift) => {
    const originals = Array.from({length: 86}, (_x, i) => stroke(i, i));
    const copies = Array.from({length: 86}, (_x, i) => stroke(i, i + shift));
    if (turned) {
      copies.reverse();
    }
    steps = 0;
    expect(now.inkCopiesDiffer(copies, originals)).toBeNull();
    expect(now.eraserNumbersChanged(copies, originals)).toBe(shift ? 86 : 0);
    expect(steps).toBeLessThanOrEqual(30 * 86);
  });
});
