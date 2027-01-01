/**
 * TASK-0149: the settings and rows of the working page in the form of the other plugins.
 * @format
 */

import React from 'react';
import {Pressable, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {GapsRow} from '../src/GapsRow';
import {NUMBER_WIDTH, OPEN_ROW_HEIGHT, OpenRow, SETTINGS_WIDTH, SideRow, WIDTH_DROP_WIDTH, marginsValue} from '../src/MainLayout';
import {PANELS_ROW_HEIGHT, PanelsRow} from '../src/PanelsRow';
import {PageTable} from '../src/PageTable';
import {BORDER_COLOURS, BORDER_WIDTHS} from '../src/plan';
import {MARGIN} from '../src/Look';
import {SECTION_HEIGHT, TOOLS_HEIGHT, Tools} from '../src/Tools';
import {fieldValue, isPlainField} from '../testing/fields';

const render = (el: React.JSX.Element) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(el);
  });
  return tree.root;
};
type Node = TestRenderer.ReactTestInstance;
const host = (root: Node, id: string) => root.findAll(n => n.props?.testID === id && typeof n.type === 'string');
const style = (n: Node) => Object.assign({}, ...[n.props.style].flat(5).filter(Boolean)) as Record<string, number | string>;
const texts = (n: Node) => n.findAllByType(Text).map(t => [t.props.children].flat().join(''));

describe('one row for each setting in the column', () => {
  it('has a bold name at the left and the control at the right; the toolbar row can be left without a line', () => {
    const root = render(
      <>
        <SideRow name="Width">
          <Text>0.6</Text>
        </SideRow>
        <SideRow line={false}>
          <View />
        </SideRow>
      </>,
    );
    const [named, bare] = host(root, 'side-row');
    expect(style(named).flexDirection).toBe('row');
    expect(style(named).borderBottomWidth).toBe(1);
    expect(style(named.findAllByType(Text)[0]).fontWeight).toBe('600');
    expect(style(bare).borderBottomWidth ?? 0).toBe(0);
  });

  it('the gaps are two rows under the name "Gaps" on its line, "Horizontal" first, with no pictures (TASK-0208)', () => {
    const root = render(<GapsRow gaps={{sideBySide: 48, stacked: 31}} onGap={() => {}} />);
    expect(texts(host(root, 'section-name')[0])).toEqual(['Gaps']);
    expect(style(host(root, 'section-line')[0])).toMatchObject({flex: 1, height: 1, backgroundColor: '#000000'});
    const rows = host(root, 'gap-row');
    expect(rows.map(r => texts(r)[0])).toEqual(['Horizontal', 'Vertical']);
    // "Horizontal" holds the gap between panels on top of each other (`stacked`), "Vertical" the one between neighbours.
    expect(rows.map(r => r.find(isPlainField).props.accessibilityLabel)).toEqual(['Horizontal gap', 'Vertical gap']);
    expect(['Horizontal gap', 'Vertical gap'].map(name => fieldValue(root, name))).toEqual(['31 px', '48 px']);
    expect(rows.flatMap(r => host(r, 'gap-panel'))).toHaveLength(0);
  });
});

describe('the sizes of the column (TASK-0208)', () => {
  // Measured in Roboto at TEXT_SIZE, in units: the names semi-bold, the numbers bold, the drop-down's word plain.
  const NAMES = {Horizontal: 97.6, Vertical: 72.8, Selected: 82, Angle: 54.2, Columns: 83.6, Rows: 51.5};
  const NUMBERS = {'2560 px': 75.8, '90.0°': 50.4, Mixed: 57.6};

  it('leaves 12 units or more between every name and its − button, and room for the longest number', () => {
    for (const [name, width] of Object.entries(NAMES)) {
      expect([name, SETTINGS_WIDTH - NUMBER_WIDTH - width >= 12]).toEqual([name, true]);
    }
    for (const [value, width] of Object.entries(NUMBERS)) {
      expect([value, NUMBER_WIDTH - 2 * 48 >= width]).toEqual([value, true]);
    }
  });

  it('gives "Horizontal" and "Vertical" under "Gaps" their room on Page set-up, in the narrowest window too (TASK-0212)', () => {
    const margins = {top: 0, left: 0, bottom: 0, right: 0};
    const values = {margins, gaps: {sideBySide: 48, stacked: 48}, width: BORDER_WIDTHS[0], colour: BORDER_COLOURS[0], drawAs: 'lines' as const};
    const root = render(<PageTable thisPage={values} newPages={values} onMargins={() => {}} onNewMargin={() => {}} onNewGap={() => {}} onNewWidth={() => {}} onNewColour={() => {}} onNewDrawAs={() => {}} use={{on: false, onPress: () => {}}} back={{on: false, onPress: () => {}}} reset={{on: false, onPress: () => {}}} />);
    const widthOf = (id: string) => Number(style(host(root, id)[0]).width);
    // The names have what the two columns, the room between them and the margins leave, less the space after a name.
    const room = 749 - 2 * MARGIN - widthOf('column-this') - 88 - widthOf('column-new') - 6;
    expect(room).toBeGreaterThanOrEqual(NAMES.Horizontal);
    expect(texts(root)).toEqual(expect.arrayContaining(['Gaps', 'Horizontal', 'Vertical']));
  });

  it('gives Width room for "Same as template" and its arrow beside its name', () => {
    // The word, the box's room on both sides, the space before the arrow, the arrow and the two edges.
    expect(WIDTH_DROP_WIDTH).toBeGreaterThanOrEqual(168.9 + 2 * 14 + 12 + 20.6 + 2);
    expect(SETTINGS_WIDTH - WIDTH_DROP_WIDTH - 54.5).toBeGreaterThanOrEqual(12);
  });
});

describe('the section under the gaps (TASK-0205, TASK-0206, TASK-0208)', () => {
  const upright = {ref: {} as never, direction: 'sideBySide' as const, ends: [{x: 900, y: 200}, {x: 900, y: 1000}] as [{x: number; y: number}, {x: number; y: number}]};
  const tools = (held: unknown, grid: {across: number; down: number} | null = null, slants = true) => render(<Tools on grid={grid} onNumbers={() => {}} outer={!!grid} held={held as never} point="middle" slants={slants} onStep={() => {}} />);
  const rows = (root: Node) => host(root, 'tool-row');

  const name = (root: Node) => root.findAll(n => (n.type as unknown) === 'Text' && n.props.testID === 'section-text')[0];
  const line = (root: Node) => host(root, 'section-line')[0];
  const section = (root: Node) => host(root, 'tool-section')[0];
  const named = (root: Node) => rows(root).map(r => r.findAllByType(Text)[0].props.children);

  it('says "Line" with Selected and Angle, "Grid" with Columns and Rows, and is grey "Line" with "–" when nothing is selected', () => {
    const [held, grid, none] = [tools(upright), tools(upright, {across: 2, down: 3}), tools(null)];
    expect([name(held).props.children, named(held)]).toEqual(['Line', ['Selected', 'Angle']]);
    expect([name(grid).props.children, named(grid)]).toEqual(['Grid', ['Columns', 'Rows']]);
    expect([name(none).props.children, named(none)]).toEqual(['Line', ['Selected', 'Angle']]);
    expect([name(held), name(grid), name(none)].map(n => style(n).color)).toEqual(['#000000', '#000000', '#999999']);
    expect([line(held), line(grid), line(none)].map(n => style(n).backgroundColor)).toEqual(['#000000', '#000000', '#999999']);
    expect(rows(none).map(r => r.findAllByType(Text)[2].props.children)).toEqual(['–', '–']);
    expect(rows(none).map(r => Number(style(r).opacity) < 1)).toEqual([true, true]);
    expect(rows(held).map(r => style(r).opacity)).toEqual([undefined, undefined]);
    expect(rows(held).map(r => r.findAllByType(Text)[2].props.children)).toEqual(['900 px', '0°']);
    // A line that cannot slant keeps its angle, grey.
    const fixed = tools(upright, null, false);
    expect(rows(fixed).map(r => Number(style(r).opacity ?? 1) < 1)).toEqual([false, true]);
    // No frame is drawn round the rows.
    expect(style(section(held)).borderWidth).toBeUndefined();
  });

  it('has one height in every state, and so has the block with the outer border button under it, so nothing moves', () => {
    const all = [tools(upright), tools(upright, {across: 2, down: 3}), tools(null)];
    expect(new Set(all.map(r => style(section(r)).height))).toEqual(new Set([SECTION_HEIGHT]));
    expect(new Set(all.map(r => style(host(r, 'section-name')[0]).height)).size).toBe(1);
    expect(new Set(all.map(r => style(host(r, 'tools')[0]).height))).toEqual(new Set([TOOLS_HEIGHT]));
    const row = Number(style(rows(all[0])[0]).height);
    expect(TOOLS_HEIGHT).toBe(SECTION_HEIGHT + 8 + row);
    const [rowName, , value] = rows(all[0])[0].findAllByType(Text);
    expect([style(rowName).fontWeight, style(value).fontWeight]).toEqual(['600', '700']);
  });

  it('is grey with – and both buttons off with no line selected', () => {
    const [row] = rows(tools(null));
    expect(style(row).opacity).toBe(0.4);
    expect(texts(row)).toEqual(['Selected', '−', '–', '+']);
    expect(row.findAllByType(Pressable).map(p => p.props.disabled)).toEqual([true, true]);
  });
});

describe('the rows under the picture', () => {
  it('a row that opens a page has a bold name with a sentence under it, and its value and › at the right', () => {
    const root = render(<OpenRow name="Draw on layer" sentence="The layer the panels are drawn on." value="Panels" on onPress={() => {}} />);
    expect(texts(root)).toEqual(['Draw on layer', 'The layer the panels are drawn on.', 'Panels', '›']);
    const row = root.findByType(Pressable);
    expect(style(row).height).toBe(OPEN_ROW_HEIGHT);
    expect(style(row).borderTopWidth).toBeUndefined();
    expect(style(row.findAllByType(Text)[0]).fontWeight).toBe('600');
  });

  it('"Draw panels in" is as high as the other rows, with two separate buttons at the right', () => {
    const root = render(<PanelsRow value="lines" onChange={() => {}} />);
    expect(PANELS_ROW_HEIGHT).toBe(OPEN_ROW_HEIGHT);
    expect(texts(root)).toEqual(['Draw panels in', 'A top layer. Its white gaps hide the drawing underneath.', 'Layer', 'Template']);
    expect(style(host(root, 'panels-buttons')[0]).gap).toBeGreaterThan(0);
    expect(style(root.findAllByType(Text)[0]).fontWeight).toBe('600');
  });

  it('Page set-up shows the margins', () => {
    expect(marginsValue({top: 120, left: 120, bottom: 120, right: 120})).toBe('Margins 120 px');
    expect(marginsValue({top: 60, left: 120, bottom: 120, right: 100})).toBe('Margins: top 60, left 120, bottom 120, right 100 px');
  });
});
