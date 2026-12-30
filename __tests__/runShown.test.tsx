/**
 * What the working page shows for a border with several panels on a side while it is dragged (TASK-0173): the old place
 * over the whole run, the numbers of the line under the pen, and X, Y, the ends and the angle in the column.
 */
import React from 'react';
import {Text} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {heldNumbers} from '../src/edits';
import {lineAtPen, penReadout, warmLinePreview, type PenNumbers} from '../src/lineAtPen';
import {LineGrips} from '../src/LineGrips';
import {changeLine, emptyPlan, heldSnapTargets, outlinesOf, wholeLine} from '../src/requests';
import {Tools} from '../src/Tools';
import {pageOn} from '../testing/bothWays';
import {SHAPES, SIZE, done, hold, pageOf} from '../testing/runPages';

const [, above, below] = SHAPES[0];
const page = pageOn(pageOf([...above, ...below], 'plugin'), 'outlines');
const SCALE = 0.5;

const rows = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAll(n => n.props.testID === 'tool-row' && typeof n.type === 'string').map(r => r.findAllByType(Text).map(x => x.props.children).join(' '));

it('the column shows the middle of the whole border, and the grips and the old place go over the whole run', () => {
  const plan = emptyPlan(page);
  const ref = hold(plan, {x: 238, y: 500}, []).ref;
  const held = wholeLine(plan, ref, [])!;
  expect(held.ends.map(e => Math.round(e.x))).toEqual([100, 700]);
  expect(held.ends.map(e => Math.round(e.y))).toEqual([500, 500]);
  expect(heldNumbers(held).degrees).toBe(0);
  const told: (PenNumbers | null)[] = [];
  const stop = penReadout.listen(n => told.push(n));
  let grips!: TestRenderer.ReactTestRenderer;
  let column!: TestRenderer.ReactTestRenderer;
  act(() => {
    column = TestRenderer.create(<Tools on grid={null} onNumbers={() => {}} outer={false} held={held} slants onStep={() => {}} />);
    grips = TestRenderer.create(<LineGrips held={held} page={SIZE} scale={SCALE} slants working={false} snap={false} targets={heldSnapTargets(plan, ref)} onMoved={() => true} />);
  });
  expect(rows(column).slice(0, 2)).toEqual(['X − 400 px +', 'Y − 500 px +']);
  const grip = (label: string) => grips.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onResponderGrant === 'function')[0].props;
  const labels = grips.root.findAll(n => typeof n.props.onResponderGrant === 'function' && typeof n.type === 'string').map(n => n.props.accessibilityLabel);
  expect(labels).toHaveLength(3);
  const at = (x: number, y: number) => ({nativeEvent: {pageX: x, pageY: y, locationX: 28, locationY: 28}});
  const oldPlaces = () => grips.root.findAll(n => typeof n.type === 'function' && n.type.name === 'OldPlace').map(n => n.props.held.ends.map((e: {x: number}) => Math.round(e.x)));
  // The high end 60 page pixels down: one old place over the whole run, and the numbers of the slanted line.
  act(() => grip(labels[1]).onResponderGrant(at(100, 100)));
  act(() => grip(labels[1]).onResponderMove(at(100, 100 + 60 * SCALE)));
  expect(oldPlaces()).toEqual([[100, 700]]);
  const last = told[told.length - 1]!;
  expect(last.ends.map(e => [Math.round(e.x), Math.round(e.y)])).toEqual([[100, 500], [700, 560]]);
  expect(last.degrees).toBeCloseTo((Math.atan2(60, 600) * 180) / Math.PI, 1);
  expect(rows(column)[1]).toContain('530 px');
  act(() => grip(labels[1]).onResponderRelease(at(100, 100 + 60 * SCALE)));
  stop();
  act(() => {
    grips.unmount();
    column.unmount();
  });
});

it('the grey line of a new line is shown across the panels of a slanted run', () => {
  const plan = emptyPlan(page);
  const line = hold(plan, {x: 238, y: 500}, []);
  const whole = wholeLine(plan, line.ref, [])!;
  const slanted = done(changeLine(plan, {line: line.ref, grip: 'to', to: {x: whole.ends[1].x, y: 560}, snap: false}));
  // The working page measures the panels while it waits for a tap; the pen reads what was measured.
  outlinesOf(slanted);
  warmLinePreview(slanted);
  const upright = lineAtPen(slanted, [], {x: 238, y: 900}, 'sideBySide', 48, false);
  expect(upright.known).toBe(true);
  // One stretch in the panel above, one in the panel below, each ending on the slanted border.
  expect(upright.spans).toHaveLength(2);
  const [top, bottom] = [...upright.spans].sort((a, b) => a[0] - b[0]);
  const middle = 500 + (60 * (238 - 100)) / 600;
  expect(Math.abs(top[1] - (middle - 24))).toBeLessThanOrEqual(10);
  expect(Math.abs(bottom[0] - (middle + 24))).toBeLessThanOrEqual(10);
});
