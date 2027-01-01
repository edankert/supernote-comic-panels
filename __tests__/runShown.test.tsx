/**
 * What the working page shows for a border with several panels on a side while it is dragged (TASK-0173): the old place
 * over the whole run, the numbers of the line under the pen, and X, Y, the ends and the angle in the column.
 */
import React from 'react';
import {Text} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {heldNumbers} from '../src/edits';
import {penReadout, type PenNumbers} from '../src/lineAtPen';
import {LineGrips} from '../src/LineGrips';
import {heldSnapTargets, lineAtPen} from '../src/outlineAsk';
import {changeHeld, heldAt} from '../src/outlineHeld';
import {emptyPlan} from '../src/outlinePlan';
import {readOutlines} from '../src/outlineRead';
import {heldShown} from '../src/pagePlan';
import {Tools} from '../src/Tools';
import {SHAPES, SIZE, pageOf} from '../testing/runPages';

const [, above, below] = SHAPES[0];
const page = readOutlines(pageOf([...above, ...below], 'plugin'));
const SCALE = 0.5;

const rows = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAll(n => n.props.testID === 'tool-row' && typeof n.type === 'string').map(r => r.findAllByType(Text).map(x => x.props.children).join(' '));

it('the column shows the middle of the whole border, and the grips and the old place go over the whole run', () => {
  const plan = emptyPlan(page);
  const found = heldAt(plan, {x: 238, y: 500})!;
  const held = heldShown(found);
  expect(held.ends.map(e => Math.round(e.x))).toEqual([101, 701]);
  expect(held.ends.map(e => Math.round(e.y))).toEqual([501, 501]);
  expect(heldNumbers(held).degrees).toBe(0);
  const told: (PenNumbers | null)[] = [];
  const stop = penReadout.listen(n => told.push(n));
  let grips!: TestRenderer.ReactTestRenderer;
  let column!: TestRenderer.ReactTestRenderer;
  act(() => {
    column = TestRenderer.create(<Tools on grid={null} onNumbers={() => {}} outer={false} held={held} point="middle" slants onStep={() => {}} />);
    grips = TestRenderer.create(<LineGrips held={held} page={SIZE} scale={SCALE} slants working={false} snap={false} targets={heldSnapTargets(plan, found)} onMoved={() => true} />);
  });
  expect(rows(column)).toEqual(['Selected − 501 px +', 'Angle − 0° +']);
  const grip = (label: string) => grips.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onResponderGrant === 'function')[0].props;
  const labels = grips.root.findAll(n => typeof n.props.onResponderGrant === 'function' && typeof n.type === 'string').map(n => n.props.accessibilityLabel);
  expect(labels).toHaveLength(3);
  const at = (x: number, y: number) => ({nativeEvent: {pageX: x, pageY: y, locationX: 28, locationY: 28}});
  const oldPlaces = () => grips.root.findAll(n => typeof n.type === 'function' && n.type.name === 'OldPlace').map(n => n.props.held.ends.map((e: {x: number}) => Math.round(e.x)));
  // The high end 60 page pixels down: one old place over the whole run, and the numbers of the slanted line.
  act(() => grip(labels[1]).onResponderGrant(at(100, 100)));
  act(() => grip(labels[1]).onResponderMove(at(100, 100 + 60 * SCALE)));
  expect(oldPlaces()).toEqual([[101, 701]]);
  const last = told[told.length - 1]!;
  expect(last.ends.map(e => [Math.round(e.x), Math.round(e.y)])).toEqual([[101, 501], [701, 561]]);
  // The dragged end is selected: the row says where it lies.
  expect(rows(column)[0]).toContain('561 px');
  act(() => grip(labels[1]).onResponderRelease(at(100, 100 + 60 * SCALE)));
  stop();
  act(() => {
    grips.unmount();
    column.unmount();
  });
});

it('the grey line of a new line is shown across the panels of a slanted run', () => {
  const plan = emptyPlan(page);
  const found = heldAt(plan, {x: 238, y: 500})!;
  const slanted = changeHeld(plan, found, {grip: 'to', to: {x: heldShown(found).ends[1].x, y: 560}, snap: false}).plan;
  expect(slanted).not.toBe(plan);
  const upright = lineAtPen(slanted, [], {x: 238, y: 900}, 'sideBySide', 48, false);
  expect(upright.known).toBe(true);
  // One stretch in the panel above, one in the panel below, each ending on the slanted border.
  expect(upright.spans).toHaveLength(2);
  const [top, bottom] = [...upright.spans].sort((a, b) => a[0] - b[0]);
  const middle = 500 + (60 * (238 - 100)) / 600;
  expect(Math.abs(top[1] - (middle - 24))).toBeLessThanOrEqual(10);
  expect(Math.abs(bottom[0] - (middle + 24))).toBeLessThanOrEqual(10);
});
