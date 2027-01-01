/** The look of the bar "▼ More below" on the three lists that have one (FEAT-0017): a change of it is noticed here. */
import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {DropDown, DropDownHost} from '../src/DropDown';
import {ListWindow as PageList} from '../src/ListWindow';
import {LINE} from '../src/Look';
import {ListWindow as PickerList} from '../src/PanelPicker';

describe('the look of the bar "▼ More below"', () => {
  let tree: TestRenderer.ReactTestRenderer;
  const native = View.prototype as unknown as {measureInWindow: jest.Mock};
  afterEach(() => {
    act(() => tree.unmount());
    native.measureInWindow.mockReset();
  });

  const expectTheBar = () => {
    const text = tree.root.findAllByType(Text).filter(t => t.props.children === '▼ More below');
    expect(text).toHaveLength(1);
    expect(StyleSheet.flatten(text[0].props.style)).toMatchObject({fontSize: 20, fontWeight: '600', color: '#000000'});
    // In the middle of the bar, both ways.
    expect(StyleSheet.flatten(text[0].parent!.parent!.props.style)).toMatchObject({
      alignItems: 'center',
      justifyContent: 'center',
      borderTopWidth: 2 * LINE,
      borderTopColor: '#000000',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: expect.stringMatching(/^#(fff|ffffff)$/i),
    });
  };

  it.each([
    ['of a page', PageList],
    ['of the file the plugins share', PickerList],
  ])('is on the list %s', (_name, List) => {
    act(() => {
      tree = TestRenderer.create(
        <List>
          <Text>A row</Text>
        </List>,
      );
    });
    const scroll = tree.root.find(n => typeof n.props.onContentSizeChange === 'function' && typeof n.props.onLayout === 'function' && typeof n.type !== 'string' && n.props.scrollEventThrottle !== undefined);
    act(() => {
      scroll.props.onLayout({nativeEvent: {layout: {x: 0, y: 0, width: 800, height: 500}}});
      scroll.props.onContentSizeChange(800, 1000);
    });
    expectTheBar();
  });

  it('is on an open drop-down that is longer than its space', async () => {
    native.measureInWindow.mockImplementation(function (this: {props: {style?: object}}, done: (x: number, y: number, w: number, h: number) => void) {
      if ((StyleSheet.flatten(this.props.style) as {flex?: number} | undefined)?.flex === 1) {
        done(0, 0, 800, 400);
      } else {
        done(600, 100, 160, 52);
      }
    });
    act(() => {
      tree = TestRenderer.create(
        <DropDownHost>
          <DropDown name="Width" value={0} choices={Array.from({length: 10}, (_, i) => ({value: i, label: 'choice ' + i}))} onChange={() => {}} />
        </DropDownHost>,
      );
    });
    await act(async () => {
      await tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === 'Width')!.props.onPress();
    });
    expectTheBar();
  });
});
