/**
 * TASK-0149: the settings and rows of the working page in the form of the other plugins.
 * @format
 */

import React from 'react';
import {Pressable, Text, View, TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {GapsRow} from '../src/GapsRow';
import {OPEN_ROW_HEIGHT, OpenRow, SideRow, marginsValue} from '../src/MainLayout';
import {PANELS_ROW_HEIGHT, PanelsRow} from '../src/PanelsRow';
import {TOOLS_HEIGHT, Tools} from '../src/Tools';
import {GAP_ICONS, GAP_ICON_SIZES} from '../src/toolIcons';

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

  it('the gaps are two rows named "Gap", each with a small picture of two panels and an arrow', () => {
    const root = render(<GapsRow gaps={{sideBySide: 48, stacked: 48}} onGap={() => {}} />);
    const rows = host(root, 'side-row');
    expect(rows.map(r => texts(r)[0])).toEqual(['Gap', 'Gap']);
    expect(rows.map(r => r.findByType(TextInput).props.accessibilityLabel)).toEqual(['Horizontal gap', 'Vertical gap']);
    expect(rows.map(r => host(r, 'gap-line').length)).toEqual([GAP_ICONS.sideBySide.length, GAP_ICONS.stacked.length]);
    for (const way of ['sideBySide', 'stacked'] as const) {
      const {width, height} = GAP_ICON_SIZES[way];
      expect(GAP_ICONS[way].length).toBeLessThanOrEqual(22);
      expect(GAP_ICONS[way].flatMap(l => [l.a, l.b]).filter(p => p.x < 0 || p.x > width || p.y < 0 || p.y > height)).toEqual([]);
    }
    // The second picture is the first one turned: the panels lie on top of each other.
    expect(GAP_ICONS.stacked.map(l => [l.a.y, l.a.x, l.b.y, l.b.x])).toEqual(GAP_ICONS.sideBySide.map(l => [l.a.x, l.a.y, l.b.x, l.b.y]));
  });
});

describe('the numbers', () => {
  const upright = {ref: {} as never, direction: 'sideBySide' as const, ends: [{x: 900, y: 200}, {x: 900, y: 1000}] as [{x: number; y: number}, {x: number; y: number}]};
  const tools = (held: unknown, slants = true) => render(<Tools on grid={null} onNumbers={() => {}} outer={false} held={held as never} slants={slants} onStep={() => {}} />);
  const rows = (root: Node) => host(root, 'tool-row');

  it('are five rows of one height, and a number that cannot change is grey, with its buttons', () => {
    const all = rows(tools(upright));
    expect(all.map(r => style(r).height)).toEqual(Array(5).fill(style(all[0]).height));
    expect(TOOLS_HEIGHT).toBe(5 * Number(style(all[0]).height) + 4 * 3);
    expect(all.map(r => texts(r).filter(t => t === '−' || t === '+').length)).toEqual([2, 2, 2, 2, 2]);
    // An upright line moves along X: Y cannot change.
    expect(all.map(r => style(r).opacity)).toEqual([undefined, 0.4, undefined, undefined, undefined]);
    expect(all[1].findAllByType(Pressable).map(p => p.props.disabled)).toEqual([true, true]);
  });

  it('has a bold name and a bold value', () => {
    const [name, , value] = rows(tools(upright))[0].findAllByType(Text);
    expect([style(name).fontWeight, style(value).fontWeight]).toEqual(['600', '700']);
  });

  it('greys the ends and the angle of a line that cannot slant', () => {
    expect(rows(tools(upright, false)).map(r => style(r).opacity)).toEqual([undefined, 0.4, 0.4, 0.4, 0.4]);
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
