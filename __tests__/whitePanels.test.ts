import {gapState, isOwnLayer, type PageItem} from '../src/drawWhite';
import {firstDifference} from '../testing/firstDifference';
import type {ReadElement} from '../src/panels';
import {emptyGrid} from '../src/pixels';
import {isGapLine, ownWhiteMarks, userStraightLines, wallsForTicks, writeTag, WHITE_PEN} from '../src/plan';
import {goesInSave} from '../src/savePicture';
import {goesInPicture, pictureCopyPlan, type TemplateElement} from '../src/template';

const GAP = writeTag('abcdef', 'g1');
const BLACK = writeTag('abcdef', 'b1');
const line = (userData: string, layerNum = 1, penColor = userData === GAP ? WHITE_PEN : 0) => ({
  type: 700,
  layerNum,
  numInPage: 1,
  userData,
  geometry: {type: 'straightLine', points: [{x: 100, y: 500}, {x: 900, y: 500}], penColor, penWidth: 9600},
});
const read = (el: ReturnType<typeof line>): ReadElement =>
  ({ref: 0, el: el as unknown as ReadElement['el'], points: el.geometry.points, white: el.geometry.penColor === WHITE_PEN, order: 0, straight: true, widthPx: 100});
const LAYERS = [
  {layerId: 1, name: 'Panels'},
  {layerId: 0, name: 'Main Layer'},
];

describe('a white gap line is no wall, no border and no white mark (TASK-0121)', () => {
  const els = [read(line(GAP))];
  const size = {width: 1000, height: 1200};
  const ticked = new Set([1]);

  test('it is told by its part', () => {
    expect([isGapLine(GAP), isGapLine(BLACK), isGapLine(writeTag('abcdef', 'w1'))]).toEqual([true, false, false]);
  });

  test('it changes no wall: a black line under it stays a wall', () => {
    const black = read(line(BLACK));
    const without = wallsForTicks(null, size, [black], ticked, LAYERS);
    const withGap = wallsForTicks(null, size, [black, {...read(line(GAP)), order: 1, ref: 1}], ticked, LAYERS);
    expect(firstDifference(withGap.cells, without.cells)).toBeNull();
    expect(firstDifference(wallsForTicks(null, size, els, ticked, LAYERS).cells, emptyGrid(size).cells)).toBeNull();
  });

  test('it is no white mark and no line of the user', () => {
    expect(ownWhiteMarks(els, ticked)).toEqual([]);
    expect(userStraightLines(els, ticked)).toEqual([]);  });

  test('with "Template" it is not in the picture', () => {
    const items = [line(GAP), line(BLACK)].map((el, i) => ({...el, numInPage: i})) as unknown as TemplateElement[];
    expect(items.map(el => goesInPicture(el, [1]))).toEqual([false, true]);
    expect(pictureCopyPlan(items, [], [1]).deleteNums).toEqual([0]);
  });

  test('a saved template holds it with the lines, as the page shows it, but not while something is planned', () => {
    const el = line(GAP) as unknown as TemplateElement;
    const ticks = {panels: true} as Parameters<typeof goesInSave>[1];
    expect(goesInSave(el, ticks, {lines: [], nums: new Set()})).toBe(true);
    expect(goesInSave(el, ticks, {lines: [], nums: new Set(), whiteGaps: true})).toBe(false);
  });
});

describe('what the main page tells about the white before Draw (TASK-0121)', () => {
  const layers = [{layerId: 0}, {layerId: 1}, {layerId: -1}];
  const state = (items: PageItem[], planned = false, exists = true) => gapState(items, layers, {layerId: 1, exists}, planned);

  test('a layer with border lines and no white, under another layer', () => {
    expect(state([line(BLACK)])).toEqual({shared: false, missing: true, under: true});
    expect(state([line(BLACK), line(GAP)])).toEqual({shared: false, missing: false, under: true});
  });
  test('a layer that also holds the user\'s drawing', () => {
    expect(state([line(BLACK), line('')])).toEqual({shared: true, missing: false, under: false});
    expect(isOwnLayer([line('', 0)], 1)).toBe(true);
  });
  test('nothing to do on a layer with no border line of this plugin, or one still to be made', () => {
    for (const s of [state([]), state([line('')]), state([line(BLACK)], false, false)]) {
      expect(s).toEqual({shared: false, missing: false, under: false});
    }
  });
});

