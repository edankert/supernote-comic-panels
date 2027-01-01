/**
 * The front page lines up (TASK-0167): the − and + of every number row have one shape and stand above each other, the + of
 * "New" is drawn from two lines, and four different margins stay on one line.
 */
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {GapsRow} from '../src/GapsRow';
import {OpenRow, NUMBER_WIDTH, marginsValue} from '../src/MainLayout';
import {TemplatesPages, type TemplatesDevice} from '../src/TemplatesPages';
import {Tools} from '../src/Tools';
import {TEMPLATES_ROW_DESCRIPTION} from '../src/plan';
import {isPlainField} from '../testing/fields';

const flat = (style: any): any => (Array.isArray(style) ? Object.assign({}, ...style.map(flat)) : style || {});
function render(node: React.ReactElement) {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(node);
  });
  return tree.root;
}
/** The − and + of the number rows, as their styles without the grey of a button that is off. */
const buttons = (root: TestRenderer.ReactTestInstance) =>
  root
    .findAll(n => (n.type as unknown) === 'View' && / [−+]$/.test(n.props.accessibilityLabel ?? ''))
    .map(n => ({...flat(n.props.style), opacity: undefined}));

it('the − and + of the gaps and of the numbers under them have one shape, in a place of one width', () => {
  const gaps = render(<GapsRow gaps={{sideBySide: 48, stacked: 48}} onGap={() => {}} />);
  const tools = render(<Tools on grid={{across: 2, down: 2}} onNumbers={() => {}} outer={false} held={null} point="middle" slants onStep={() => {}} />);
  const idle = render(<Tools on grid={null} onNumbers={() => {}} outer={false} held={null} point="middle" slants onStep={() => {}} />);
  const shapes = [...buttons(gaps), ...buttons(tools), ...buttons(idle)];
  expect(shapes).toHaveLength(4 + 4 + 4);
  expect(new Set(shapes.map(s => JSON.stringify(s))).size).toBe(1);
  for (const root of [tools, idle]) {
    const controls = root.findAll(n => (n.type as unknown) === 'View' && n.props.testID === 'number-controls');
    expect(controls.length).toBeGreaterThan(0);
    expect(controls.every(c => flat(c.props.style).width === NUMBER_WIDTH)).toBe(true);
  }
  // The numbers have one size and weight.
  const value = (root: TestRenderer.ReactTestInstance, type: string) =>
    root.findAll(n => (n.type as unknown) === type && flat(n.props.style).textAlign === 'center').map(n => [flat(n.props.style).fontSize, flat(n.props.style).fontWeight]);
  const gapNumber = gaps.findAll(isPlainField)[0];
  expect(value(tools, 'Text')[0]).toEqual([flat(gapNumber.props.style).fontSize, flat(gapNumber.props.style).fontWeight]);
});

it('four different margins stay on one line, with room for the longest', () => {
  const words = marginsValue({top: 600, left: 600, bottom: 600, right: 599});
  const root = render(<OpenRow name="Page set-up" sentence="Margins and panel layers." value={words} oneLine on onPress={() => {}} />);
  const shown = root.findAll(n => (n.type as unknown) === 'Text' && n.props.children === words)[0];
  expect(shown.props.numberOfLines).toBe(1);
  // About 11 units a letter at this size.
  const chosen = root.findAll(n => (n.type as unknown) === 'View' && flat(n.props.style).maxWidth !== undefined)[0];
  expect(flat(chosen.props.style).maxWidth).toBeGreaterThanOrEqual(words.length * 11);});

it('the row Templates says what a tap on it can do on an empty folder', () => {
  expect(TEMPLATES_ROW_DESCRIPTION).toBe('Save this page as a template.');
});

it('the + of "New" is two thin lines that cross, as on the sticker page, and no character', async () => {
  const device = {list: async () => []} as unknown as TemplatesDevice;
  const root = render(<TemplatesPages device={device} layers={[]} startsAgain={false} panelsInTemplate={false} onBack={() => {}} onPageAdded={() => {}} />);
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  const line = (id: string) => flat(root.findAll(n => (n.type as unknown) === 'View' && n.props.testID === id)[0].props.style);
  expect([line('plus-across').width, line('plus-across').height]).toEqual([44, 2]);
  expect([line('plus-down').width, line('plus-down').height]).toEqual([2, 44]);
  expect(root.findAll(n => (n.type as unknown) === 'Text' && n.props.children === '+')).toHaveLength(0);
});
