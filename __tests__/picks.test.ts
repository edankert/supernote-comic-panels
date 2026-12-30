import {emptyGrid, type CellGrid} from '../src/pixels';
import {wallsForTicks, type Layer} from '../src/plan';
import type {ReadElement} from '../src/panels';

describe('the walls for the ticked layers', () => {
  const layers: Layer[] = [
    {name: 'Background Layer', layerId: -1},
    {name: 'Main Layer', layerId: 0},
    {name: 'Sketch', layerId: 1},
  ];
  const line = (ref: number, layerNum: number, userData?: string): ReadElement => {
    const points = [{x: 20, y: 300}, {x: 60, y: 300}];
    return {
      ref,
      el: {numInPage: ref, layerNum, userData, geometry: {points, penColor: 0}} as ReadElement['el'],
      points,
      white: false,
      order: ref,
      straight: true,
    };
  };
  const at = (g: CellGrid, x: number, y: number) => g.cells[(y / 4) * g.cols + x / 4];

  it('a line on a ticked layer is a wall; on an unticked layer it is not', () => {
    const blank = emptyGrid({width: 400, height: 400});
    expect(at(wallsForTicks(null, {width: 400, height: 400}, [line(1, 1)], new Set([0]), layers), 40, 300)).toBe(0);
    expect(at(wallsForTicks(null, {width: 400, height: 400}, [line(1, 1)], new Set([1]), layers), 40, 300)).toBe(1);
    expect(blank.cells.every(v => v === 0)).toBe(true);
  });

  it('a white straight line clears the dark line under it, and is no wall itself', () => {
    const white = {...line(2, 0), white: true, el: {...line(2, 0).el, geometry: {...line(2, 0).el.geometry, penColor: 254}}} as ReadElement;
    const size = {width: 400, height: 400};
    expect(at(wallsForTicks(null, size, [white], new Set([0]), layers), 40, 300)).toBe(0);
    expect(at(wallsForTicks(null, size, [line(1, 0), white], new Set([0]), layers), 40, 300)).toBe(0);
  });

  it('a panel border this plugin drew is a wall only on its own ticked layer', () => {
    const border = line(2, 2, 'cp1|aaaaaa|p1');
    expect(at(wallsForTicks(null, {width: 400, height: 400}, [border], new Set([0]), layers), 40, 300)).toBe(0);
    expect(at(wallsForTicks(null, {width: 400, height: 400}, [border], new Set([0, 2]), layers.concat([{name: 'Panels', layerId: 2}])), 40, 300)).toBe(1);
  });

  it('lines tagged by another plugin are never walls', () => {
    expect(at(wallsForTicks(null, {width: 400, height: 400}, [line(3, 0, 'zz1|aaaaaa|p1')], new Set([0]), layers), 40, 300)).toBe(0);
  });
});
