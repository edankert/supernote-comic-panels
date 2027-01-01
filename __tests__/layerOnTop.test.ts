/**
 * TASK-0131 and TASK-0132, the rules with no device: which white "Layer on top" still draws, when the band warns that an old
 * border stays in sight, and when it says that undo will not take a Draw back.
 */
import {foreseenNoUndo, whiteKeeper} from '../src/drawWhite';
import {noUndoWarning, oldBorderWarning, writeTag} from '../src/plan';
import {nextShapeMark, readShapeMark, SHAPE_MARK_EVERY_PART} from '../src/shapeMark';
import type {Point} from '../src/geometry';
import {SIZE} from '../testing/templatePage';

const panelOf = (l: number, t: number, r: number, b: number) => ({corners: [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}], widths: [6, 6, 6, 6]});
const PANEL = panelOf(100, 100, 700, 900);
const across = (y: number, widthPx = 8) => ({a: {x: 100, y}, b: {x: 700, y}, widthPx});

describe('the white "Layer on top" still draws', () => {
  it('is none that crosses a panel, all outside one and all under a black line', () => {
    const keeps = whiteKeeper([PANEL], [across(100)]);
    expect(keeps(across(500))).toBe(false);
    expect(keeps(across(950))).toBe(true);
    expect(keeps(across(100, 8))).toBe(true);
    expect(whiteKeeper([], [])(across(500))).toBe(false);
  });
});

describe('the warnings of the band', () => {
  it('name the template, the layer or both', () => {
    expect(oldBorderWarning({template: true, layers: []})).toBe('An old border stays: it is in the template. Hide the Background Layer.');
    expect(oldBorderWarning({template: false, layers: ['Main Layer']})).toContain('Main Layer');
    expect(oldBorderWarning({template: true, layers: ['Main Layer']})).toContain('the template and Main Layer');
    expect(oldBorderWarning({template: false, layers: []})).toBe('');
    expect(noUndoWarning(null)).toBe('');
  });

  it('give each reason known beforehand for which undo will not take a Draw back (TASK-0132)', () => {
    const tag = writeTag('dddddd', 'b1');
    const item = (userData: string, layerNum: number, a: Point, b: Point) => ({userData, layerNum, type: 700, geometry: {type: 'straightLine', points: [a, b], penColor: 0, penWidth: 576}});
    const old = item(tag, 1, {x: 100, y: 100}, {x: 700, y: 100});
    const other = item(writeTag('dddddd', 'b2'), 0, {x: 100, y: 300}, {x: 700, y: 300});
    const input = {page: SIZE, clears: 0, removed: new Set([tag]), target: {layerId: 1, exists: true}, adds: true, newLayerByFile: false, items: [old]};
    expect(foreseenNoUndo(input)).toBeNull();
    expect(foreseenNoUndo({...input, clears: 1})).toBe('clears');
    expect(foreseenNoUndo({...input, target: {layerId: 0, exists: true}})).toBe('layers');
    expect(foreseenNoUndo({...input, adds: false, removed: new Set([tag, other.userData]), items: [old, other]})).toBe('spread');
    expect(foreseenNoUndo({...input, removed: new Set(), target: {layerId: 3, exists: false}, newLayerByFile: true})).toBe('new-layer');
    const mine = {userData: '', layerNum: 1, type: 700, geometry: {type: 'straightLine', points: [{x: 300, y: 104}, {x: 400, y: 104}], penColor: 0, penWidth: 576}};
    expect(foreseenNoUndo({...input, items: [old, mine]})).toBe('neighbours');
    for (const why of ['clears', 'layers', 'spread', 'neighbours', 'new-layer'] as const) {
      expect(noUndoWarning(why)).toContain('Undo cannot take this Draw back');
    }
  });
});

describe('the mark that says the layer holds every border', () => {
  const marked = (every: boolean | undefined, part: string) => {
    const next = nextShapeMark([], SIZE, [], every);
    return next ? [{userData: writeTag('dddddd', part) + '|' + next.settings, layerNum: 1}] : [];
  };

  it('is written when what it says changes, and read back', () => {
    expect(nextShapeMark([], SIZE, [])).toBeNull();
    const on = marked(true, SHAPE_MARK_EVERY_PART);
    expect(readShapeMark(on, SIZE)).toMatchObject({every: true, layer: 1, shapes: []});
    expect(nextShapeMark(on, SIZE, [], true)).toBeNull();
    expect(nextShapeMark(on, SIZE, [])).toBeNull();
    expect(nextShapeMark(on, SIZE, [], false)).toMatchObject({layer: 1});
  });
});
