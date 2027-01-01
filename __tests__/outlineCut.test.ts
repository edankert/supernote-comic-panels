/** Lines, Grid and layouts on a panel's outline (TASK-0199). */
import '../testing/plainGrids';
import type {LineOptions} from '../src/edits';
import {bordersBack, crosses, cutInTwo, gapTooThin, newUnits, splitEvenly} from '../src/outlineCut';
import type {Outline} from '../src/outlineShape';
import {border, box, panel, text} from '../testing/outlinePanels';

const look = {units: 768, penColor: 0, request: 1};
const options: LineOptions = {units: 768, gaps: {sideBySide: 16, stacked: 48}};
const pieces = (cut: ReturnType<typeof cutInTwo>) => (typeof cut === 'string' ? cut : cut.map(text));

test('an upright line cuts a rectangle in two, the gap apart', () => {
  expect(pieces(cutInTwo(box('p0', 100, 100, 500, 300), 'sideBySide', [{x: 300, y: 0}, {x: 300, y: 900}], 16, look))).toEqual(['100,100 292,100 292,300 100,300', '308,100 500,100 500,300 308,300']);
});

test('a slanted line has its gap measured along the page', () => {
  expect(pieces(cutInTwo(box('p0', 100, 100, 500, 300), 'stacked', [{x: 100, y: 180}, {x: 500, y: 220}], 20, look))).toEqual(['100,100 500,100 500,210 100,170', '100,190 500,230 500,300 100,300']);
});

test('the pieces keep the outer sides, and the new side knows its request', () => {
  const o = {...box('p0', 100, 100, 500, 300), sides: [border(4), border(5), border(6), border(7)]};
  const cut = cutInTwo(o, 'sideBySide', [{x: 300, y: 0}, {x: 300, y: 9}], 16, look) as Omit<Outline, 'id'>[];
  expect(cut.map(p => p.sides.map(s => s.units / 96))).toEqual([[4, 8, 6, 7], [4, 5, 6, 8]]);
  expect(cut[0].sides[1].request).toBe(1);
});

test('a line that ends on a side beside the panel, and one too near a border, are refused', () => {
  expect(cutInTwo(box('p0', 100, 100, 500, 300), 'stacked', [{x: 100, y: 180}, {x: 300, y: 320}], 16, look)).toBe('sides');
  expect(cutInTwo(box('p0', 100, 100, 500, 300), 'sideBySide', [{x: 130, y: 0}, {x: 130, y: 9}], 16, look)).toBe('narrow');
});

test('a line along a border crosses no panel', () => {
  const o = box('p0', 100, 100, 500, 300);
  expect(crosses(o, [{x: 102, y: 0}, {x: 102, y: 9}])).toBe(false);
  expect(crosses(o, [{x: 110, y: 0}, {x: 110, y: 9}])).toBe(true);
});

test('a Grid keeps the outer sides and puts its borders on whole pixels', () => {
  const g = splitEvenly(box('p0', 100.5, 100, 500.5, 400), {kind: 'grid', across: 2, down: 2}, options.gaps, {upright: 768, level: 768}, 0)!;
  expect(g.map(text)).toEqual(['100.5,100 293,100 293,226 100.5,226', '309,100 500.5,100 500.5,226 309,226', '100.5,274 293,274 293,400 100.5,400', '309,274 500.5,274 500.5,400 309,400']);
});

test('a Grid follows the slanted sides of a panel', () => {
  const o = panel('p0', [{x: 0, y: 0}, {x: 400, y: 0}, {x: 300, y: 300}, {x: 0, y: 300}]);
  const g = splitEvenly(o, {kind: 'grid', across: 2, down: 1}, {sideBySide: 0, stacked: 0}, {upright: 768, level: 768}, 0)!;
  expect(g.map(text)).toEqual(['0,0 200,0 150,300 0,300', '200,0 400,0 300,300 150,300']);
});

test('a layout spans its cells, and a panel too small for it gives none', () => {
  const g = splitEvenly(box('p0', 0, 0, 400, 400), {kind: 'layout', layout: 'grid2x2'}, {sideBySide: 0, stacked: 0}, {upright: 768, level: 768}, 0);
  expect(g).toHaveLength(4);
  expect(splitEvenly(box('p0', 0, 0, 60, 60), {kind: 'grid', across: 3, down: 1}, options.gaps, {upright: 768, level: 768}, 0)).toBeNull();
});

test('"Same as template" takes the thinner border that runs the same way', () => {
  const o = {...box('p0', 0, 0, 400, 400), sides: [border(9, 'template'), border(6, 'template'), border(7, 'template'), border(5, 'template')]};
  const same = {...options, matchTemplate: true} as LineOptions;
  expect(newUnits(o, same)).toEqual({upright: 5 * 96, level: 7 * 96});
  expect(newUnits(box('p1', 0, 0, 400, 400, border(6)), same)).toEqual({upright: 6 * 96, level: 6 * 96});
});

test('a gap of 0 is a shared border, and any other needs 4 px of white', () => {
  expect([0, 11, 12].map(g => gapTooThin(g, 768))).toEqual([false, true, false]);
});

test('an empty place gets its borders back in the width chosen', () => {
  const off = {...border(6), state: 'off' as const};
  expect(bordersBack({...box('p0', 0, 0, 400, 400), sides: [off, off, off, off]}, options).sides.every(s => s.state === 'drawn' && s.units === 768)).toBe(true);
});
