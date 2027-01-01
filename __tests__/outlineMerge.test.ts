/** Merge on outlines (TASK-0199). */
import {areaOf, type Outline} from '../src/outlineShape';
import {mergedOutline} from '../src/outlineMerge';
import {facingAt, borderSidesOf, isLevel, middleOf} from '../src/outlineSides';
import {border, box, panel, text} from '../testing/outlinePanels';

const merge = (chosen: Outline[], rest: Outline[] = []) => {
  const m = mergedOutline(chosen, [...chosen, ...rest]);
  return m && text(m);
};
const [a, b, c, d] = [box('a', 0, 0, 100, 100), box('b', 116, 0, 200, 100), box('c', 0, 148, 100, 300), box('d', 116, 148, 200, 300)];

test('two panels side by side become one rectangle', () => {
  expect(merge([a, b])).toBe('0,0 200,0 200,100 0,100');
});

test('three of four panels become an L with exact corners', () => {
  expect(merge([a, b, c], [d])).toBe('0,0 200,0 200,100 100,100 100,300 0,300');
});

test('four panels become one, with nothing left where the gaps cross', () => {
  expect(merge([a, b, c, d])).toBe('0,0 200,0 200,300 0,300');
});

test('a wide panel over two', () => {
  const wide = box('w', 0, 0, 200, 100);
  expect(merge([wide, c, d])).toBe('0,0 200,0 200,300 0,300');
  expect(merge([wide, d], [c])).toBe('0,0 200,0 200,300 116,300 116,100 0,100');
});

test('panels that share a border', () => {
  expect(merge([a, box('e', 100, 0, 200, 100)])).toBe('0,0 200,0 200,100 0,100');
});

test('a slanted gap between two panels goes', () => {
  const l = panel('l', [{x: 0, y: 0}, {x: 92, y: 0}, {x: 132, y: 200}, {x: 0, y: 200}]);
  const r = panel('r', [{x: 108, y: 0}, {x: 300, y: 0}, {x: 300, y: 200}, {x: 148, y: 200}]);
  expect(merge([l, r])).toBe('0,0 300,0 300,200 0,200');
});

test('panels with another one between them do not touch', () => {
  expect(merge([a, box('f', 130, 0, 200, 100)], [box('g', 106, 0, 124, 100)])).toBeNull();
  expect(merge([a, d], [b, c])).toBeNull();
});

test('the longer of two sides that become one gives the width', () => {
  const m = mergedOutline([box('a', 0, 0, 100, 100, border(6)), box('b', 116, 0, 300, 100, border(9))], [a, b])!;
  expect(m.sides.map(s => s.units / 96)).toEqual([9, 9, 9, 6]);
});

test('a U of five panels keeps its area', () => {
  const g = [0, 1, 2, 3, 4, 5].map(i => box('g' + i, (i % 3) * 110, Math.floor(i / 3) * 110, (i % 3) * 110 + 100, Math.floor(i / 3) * 110 + 100));
  const m = mergedOutline([g[0], g[1], g[2], g[3], g[5]], g)!;
  expect(m.corners).toHaveLength(8);
  expect(areaOf(m.corners)).toBe(320 * 210 - 120 * 110);
});

test('a border with two panels on one side is one border, and one with ends apart is not level', () => {
  const wide = box('w', 0, 0, 200, 100);
  const at = (panels: Outline[]) => facingAt(borderSidesOf(panels), borderSidesOf(panels).find(s => s.panel === 'w' && s.side === 2)!);
  const run = at([wide, c, d]);
  expect([run.low.length, run.high.length, isLevel(run)]).toEqual([1, 2, true]);
  expect(middleOf(run)).toEqual({line: [{x: 0, y: 124}, {x: 200, y: 124}], gap: 48});
  expect(isLevel(at([wide, c]))).toBe(false);
});
