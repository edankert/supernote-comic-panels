/** The plain geometry of a panel as its outline (TASK-0199). */
import {areaOf, cornersOf, inside, keepsShape, meet, onPixels, stretchesInside, tidied, widthOf, withSides, type Outline, type OutlineSide} from '../src/outlineShape';

const drawn = (units = 768): OutlineSide => ({state: 'drawn', units, penColor: 0, by: 'own'});
const box = (left: number, top: number, right: number, bottom: number): Outline => ({id: 'p0', corners: cornersOf({left, top, right, bottom}), sides: [drawn(), drawn(), drawn(), drawn()]});

test('a border lies on whole pixels: an even width has its middle on a whole number, an odd one on a half', () => {
  expect(onPixels(100.3, 768)).toBe(100);
  expect(onPixels(100.3, 864)).toBe(100.5);
});

test('a side without a border has no width, and keeps the one it had', () => {
  expect(widthOf(drawn())).toBe(8);
  expect(widthOf({...drawn(), state: 'off'})).toBe(0);
});

test('a side on another line moves the two corners at its ends', () => {
  const o = withSides(box(0, 0, 100, 200), new Map([[1, [{x: 150, y: 0}, {x: 130, y: 200}]]]))!;
  expect(o.corners).toEqual([{x: 0, y: 0}, {x: 150, y: 0}, {x: 130, y: 200}, {x: 0, y: 200}]);
});

test('a side that lies on the line of its neighbour gives no panel', () => {
  expect(withSides(box(0, 0, 100, 200), new Map([[1, [{x: 0, y: 0}, {x: 100, y: 0}]]]))).toBeNull();
  expect(meet([{x: 0, y: 0}, {x: 9, y: 0}], [{x: 0, y: 5}, {x: 9, y: 5}])).toBeNull();
});

test('a panel must stay wide enough between its borders, and not turn inside out', () => {
  const was = box(0, 0, 100, 200);
  expect(keepsShape(was, box(0, 0, 32, 200), 24, true)).toBe(true);
  expect(keepsShape(was, box(0, 0, 31, 200), 24, true)).toBe(false);
  expect(keepsShape(was, box(0, 0, 31, 200), 24, false)).toBe(true);
  expect(keepsShape(was, withSides(was, new Map([[1, [{x: -50, y: 0}, {x: -50, y: 9}]]]))!, 24, false)).toBe(false);
});

test('the inside of an L, and a line through it', () => {
  const l = [{x: 0, y: 0}, {x: 100, y: 0}, {x: 100, y: 50}, {x: 40, y: 50}, {x: 40, y: 100}, {x: 0, y: 100}];
  expect(areaOf(l)).toBe(7000);
  expect(inside(l, {x: 20, y: 80})).toBe(true);
  expect(inside(l, {x: 80, y: 80})).toBe(false);
  expect(stretchesInside(l, [{x: -100, y: 75}, {x: 100, y: 75}])).toEqual([[0.5, 0.7]]);
});

test('a corner on a straight line is none, and the longer side gives the border', () => {
  const t = tidied([{x: 60, y: 0}, {x: 100, y: 0.5}, {x: 100, y: 50}, {x: 0, y: 50}, {x: 0, y: 0}], [drawn(576), drawn(), drawn(), drawn(), drawn(1200)]);
  expect(t.corners).toEqual([{x: 0, y: 0}, {x: 100, y: 0.5}, {x: 100, y: 50}, {x: 0, y: 50}]);
  expect(t.sides[0].units).toBe(1200);
});
