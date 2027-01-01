/**
 * TASK-0143: the page opens with the settings used last, and a pick is written down.
 * @format
 */

import React from 'react';
import {Pressable, Text} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import App from '../App';
import {BORDER_COLOURS, BORDER_WIDTHS} from '../src/plan';
import {readSettings} from '../src/settings';
import {fieldValue} from '../testing/fields';

const mockFile = {text: null as string | null, written: [] as string[]};

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: jest.fn(() => ({remove: jest.fn()})),
  },
  PluginCommAPI: {},
  PluginFileAPI: {},
  PluginNoteAPI: {},
  FileUtils: {},
}));

jest.mock('../src/supernote', () => ({
  setProgressListener: jest.fn(),
  closeScreen: jest.fn(),
  readSettingsText: jest.fn(async () => mockFile.text),
  writeSettingsText: jest.fn(async (text: string) => {
    mockFile.written.push(text);
  }),
}));

let tree: TestRenderer.ReactTestRenderer;
const settle = () => act(async () => new Promise<void>(r => setImmediate(() => r())));
const button = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label)!;
const button2 = (words: string) => tree.root.findAllByType(Pressable).find(p => p.findAllByType(Text).some(t => t.props.children === words))!;
const chosen = (label: string) => button(label).props.accessibilityState?.selected === true;

it('opens with the choices of the file; a pick on the working page is not written down (TASK-0166)', async () => {
  // As 1.0.5 wrote it, when "Horizontal" meant side by side: 49 typed under its "Horizontal" (the gap between
  // neighbouring panels, `sideBySide`) and 13 under its "Vertical". Each keeps its place and shows under its new name (TASK-0208).
  mockFile.text = `{"version":1,"drawAs":"lines","width":${BORDER_WIDTHS[0].size},"colour":${BORDER_COLOURS[2].penColor},"gaps":{"sideBySide":49,"stacked":13},"margins":{"top":137,"left":1,"bottom":600,"right":49},"snap":false}`;
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  await settle();
  expect([chosen('Layer'), chosen('Template')]).toEqual([true, false]);
  expect(chosen(BORDER_COLOURS[2].label)).toBe(true);
  expect(chosen('Snap')).toBe(false);
  expect(mockFile.written).toEqual([]);
  // Typed to the pixel before a restart (TASK-0162): shown exactly, not only the values of the old lists.
  const shown = (name: string) => fieldValue(tree.root, name);
  expect([shown('Vertical gap'), shown('Horizontal gap')]).toEqual(['49 px', '13 px']);
  act(() => button2('Page set-up').props.onPress());
  await settle();
  expect(['Top', 'Left', 'Bottom', 'Right'].map(s => shown(s + ' margin'))).toEqual(['137 px', '1 px', '600 px', '49 px']);
  act(() => button('Back').props.onPress());
  await settle();

  act(() => button('Template').props.onPress());
  await settle();
  expect(chosen('Template')).toBe(true);
  expect(mockFile.written).toEqual([]);
  // Snap has no column: it is still written, and takes nothing of this page's picks with it.
  act(() => button('Snap').props.onPress());
  await settle();
  expect(mockFile.written).toHaveLength(1);
  expect(readSettings(mockFile.written[0])).toMatchObject({
    drawAs: 'lines',
    colour: BORDER_COLOURS[2],
    gaps: {sideBySide: 49, stacked: 13},
    margins: {top: 137, left: 1, bottom: 600, right: 49},
    snap: true,
  });
  act(() => tree.unmount());
});
