/**
 * Straight lines under 4 px on a ticked layer are not panel borders (TASK-0054), checked through the functions the pages
 * use: the walls for the ticks, the empty page, the panel a tap is in, and the lines Split and Merge may take away.
 */
import {emptyPageArea} from '../src/edits';
import type {Point} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import {findPanel, resolvePicks, type ReadElement} from '../src/panels';
import {ownPageLines, userBorderLines, wallsForTicks, type Layer} from '../src/plan';
import {PEN_UNITS_PER_PX} from '../src/pixels';

const PAGE = {width: 800, height: 1000};
const MARGIN = sameMargins(120);
const LAYERS: Layer[] = [{layerId: 0, name: 'Main Layer'}];
const TICKED = new Set([0]);

const line = (ref: number, a: Point, b: Point, units: number, userData = ''): ReadElement => {
  const points = [a, b];
  const el = {type: 700, numInPage: ref, layerNum: 0, userData, thickness: units, geometry: {points, penColor: 0, penWidth: units}};
  return {ref, el, points, white: false, order: ref, straight: true, widthPx: units / PEN_UNITS_PER_PX};
};
const walls = (els: ReadElement[]) => wallsForTicks(null, PAGE, els, TICKED, LAYERS);
/** The four 6 px borders of one panel, from (160, 160) to (640, 840). */
const PANEL = [
  line(0, {x: 160, y: 160}, {x: 640, y: 160}, 576),
  line(1, {x: 640, y: 160}, {x: 640, y: 840}, 576),
  line(2, {x: 640, y: 840}, {x: 160, y: 840}, 576),
  line(3, {x: 160, y: 840}, {x: 160, y: 160}, 576),
];
const LEFT = {x: 250, y: 500};
const RIGHT = {x: 550, y: 500};
const across = (units: number) => line(4, {x: 400, y: 160}, {x: 400, y: 840}, units);

describe('straight lines under 4 px on a ticked layer (TASK-0054)', () => {
  it('a page whose only box has thin lines counts as empty', () => {
    const at = (units: number) => emptyPageArea(walls(PANEL.map(l => line(l.ref, l.points![0], l.points![1], units))), PAGE, MARGIN);
    expect(at(383)).toEqual({left: 120, top: 120, right: 680, bottom: 880});
    expect(at(384)).toBeNull();
  });

  it('a 4 px line that crosses a whole panel gives two panels, and a thinner one leaves one', () => {
    expect(resolvePicks(walls([...PANEL, across(384)]), [LEFT, RIGHT]).panels).toHaveLength(2);
    expect(resolvePicks(walls([...PANEL, across(383)]), [LEFT, RIGHT]).panels).toHaveLength(1);
    expect(findPanel(walls([...PANEL, across(384)]), LEFT).kind).toBe('panel');
  });

  it('a line of this plugin under 4 px is no border, so Split and Merge do not take it away', () => {
    const own = (ref: number, units: number) => line(ref, {x: 200, y: 300 + ref * 100}, {x: 600, y: 300 + ref * 100}, units, 'cp1|aaaaaa|b' + ref);
    expect(ownPageLines([own(1, 288), own(2, 384)], TICKED)).toEqual([expect.objectContaining({kind: 'page', ref: 2})]);
  });

  it('a thin line of the user is no border that goes into the template', () => {
    const borders = (units: number) => userBorderLines(null, PAGE, [...PANEL, across(units)], TICKED, LAYERS).length;
    expect([borders(383), borders(384)]).toEqual([4, 5]);
  });
});
