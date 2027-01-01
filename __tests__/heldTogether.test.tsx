/**
 * Lines held together also after a move and beside selected panels (TASK-0153): an outer border of a panel with a slanted
 * side snaps to the outer borders of other panels, and the old place of a dragged cut looks like what is around it.
 */
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {LineGrips} from '../src/LineGrips';
import {MainPagePicture} from '../src/MainPagePicture';
import type {Point, Rect} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import type {ReadElement} from '../src/panels';
import {pageLinesFor, writeTag} from '../src/plan';
import {heldSnapTargets} from '../src/outlineAsk';
import {changeHeld, heldAgain, heldAt} from '../src/outlineHeld';
import {emptyPlan} from '../src/outlinePlan';
import {readOutlines, type PageToRead} from '../src/outlineRead';

const SIZE = {width: 1920, height: 2560};
/** A panel as its four corners: top left, top right, bottom right, bottom left. */
const quad = (tl: number, tr: number, br: number, bl: number, top: number, bottom: number): Point[] => [
  {x: tl, y: top},
  {x: tr, y: top},
  {x: br, y: bottom},
  {x: bl, y: bottom},
];
function pageOf(panels: Point[][]): PageToRead {
  const sides = panels.flatMap(p => p.map((a, i): [Point, Point] => [a, p[(i + 1) % p.length]]));
  const elements = sides.map(
    ([a, b], ref): ReadElement => ({ref, el: {layerNum: 0, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {points: [a, b], penColor: 0, penWidth: 960}}, points: [a, b], white: false, order: ref, straight: true, widthPx: 10}),
  );
  const lines = pageLinesFor(null, SIZE, elements, new Set([0]), [{layerId: 0, name: 'Main Layer'}]);
  return {walls: lines.without(new Set()), lines, size: SIZE, margin: sameMargins(120)};
}

describe('the outer border of a panel with a slanted side (TASK-0153)', () => {
  // The top row reaches the margins; the rows below stop 13 px short of them. The right panels have a slanted left side.
  const PANELS = [
    quad(119, 900, 900, 119, 119, 668),
    quad(1150, 1801, 1801, 950, 119, 668),
    quad(133, 900, 900, 133, 710, 1255),
    quad(1150, 1788, 1788, 950, 710, 1255),
  ];
  it('snaps to the outer borders of the other panels, and still to the margin', () => {
    const plan = emptyPlan(readOutlines(pageOf(PANELS)));
    const held = heldAt(plan, {x: 1801, y: 400}, [], 24)!;
    const targets = heldSnapTargets(plan, held)({a: held.ends[0], b: held.ends[1], direction: held.direction});
    const at = (kind: string) => targets.filter(t => t.kind === kind).map(t => Math.round(t.at));
    expect(at('margin')).toEqual([1800]);
    expect(at('border')).toContain(1789);
    const moved = changeHeld(plan, held, {grip: 'middle', to: {x: 1785, y: 393}, snap: true});
    expect(moved.message).toBe('');
    expect(Math.round(heldAgain(moved.plan, held)!.ends[0].x)).toBe(1789);
  });
});

describe('the old place of a dragged cut looks like what is around it (TASK-0153)', () => {
  const held = {direction: 'sideBySide' as const, ends: [{x: 960, y: 200}, {x: 960, y: 1000}] as [Point, Point], borders: [
    [{x: 100, y: 200}, {x: 1800, y: 200}],
    [{x: 100, y: 1000}, {x: 1800, y: 1000}],
  ] as [[Point, Point], [Point, Point]], gap: 48};
  const rect = (left: number, right: number): Rect => ({left, right, top: 150, bottom: 1050});
  const LEFT = rect(200, 931);
  const RIGHT = rect(989, 1700);
  /** The grey patches and white covers, in screen units, while the middle grip is dragged. */
  function dragged(shades: Rect[]) {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(
        <MainPagePicture
          page={SIZE}
          pictureUri={null}
          outlines={[]}
          shades={shades}
          line={{held: held as never, slants: false, working: false, snap: false}}
          onTap={() => {}}
          onPictureShown={() => {}}
        />,
      );
    });
    act(() => tree.root.findByProps({testID: 'main-picture-area'}).props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
    expect(tree.root.findByType(LineGrips)).toBeTruthy();
    const grip = tree.root.findAll(n => n.props.accessibilityLabel === 'Middle of the line' && typeof n.props.onResponderGrant === 'function')[0].props;
    const touch = (x: number) => ({nativeEvent: {pageX: x, pageY: 300, locationX: 28, locationY: 28}});
    act(() => grip.onResponderGrant(touch(480)));
    act(() => grip.onResponderMove(touch(600)));
    const boxes = (id: string) => tree.root.findAll(n => n.props.testID === id && typeof n.type === 'string').map(n => Object.assign({}, ...[n.props.style].flat()));
    const out = {white: boxes('old-place').length, grey: boxes('old-place-shade').map(s => [s.left, s.left + s.width, s.backgroundColor])};
    act(() => tree.unmount());
    return out;
  }
  // Half scale: the cover is (48 + 32) / 2 = 40 wide, from 460 to 500.
  it('is grey between two selected panels, over the whole cover', () => {
    // No white view under the grey (TASK-0160).
    expect(dragged([LEFT, RIGHT])).toEqual({white: 0, grey: [[460, 500, '#b3b3b3']]});
  });
  it('is grey only on the side of the selected panel', () => {
    // The two halves overlap by 1.5 page pixels, so nothing shows between them.
    expect(dragged([RIGHT])).toEqual({white: 1, grey: [[479.25, 500, '#b3b3b3']]});
  });
  it('is white with no panel selected', () => {
    expect(dragged([])).toEqual({white: 1, grey: []});
  });
});
