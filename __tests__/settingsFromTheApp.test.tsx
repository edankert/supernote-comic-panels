/**
 * TASK-0143: the page opens with the settings used last, and a pick is written down.
 * @format
 */

import React from 'react';
import {Pressable, Text, TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import App from '../App';
import {BORDER_COLOURS, BORDER_WIDTHS} from '../src/plan';
import {settingsText, readSettings} from '../src/settings';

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
  mockFile.text = settingsText({
    drawAs: 'lines',
    width: BORDER_WIDTHS[0],
    colour: BORDER_COLOURS[2],
    gaps: {sideBySide: 49, stacked: 13},
    margins: {top: 137, left: 1, bottom: 600, right: 49},
    snap: false,
  });
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  await settle();
  expect([chosen('Layer'), chosen('Template')]).toEqual([true, false]);
  expect(chosen(BORDER_COLOURS[2].label)).toBe(true);
  expect(chosen('Snap')).toBe(false);
  expect(mockFile.written).toEqual([]);
  // Typed to the pixel before a restart (TASK-0162): shown exactly, not only the values of the old lists.
  const shown = (name: string) => tree.root.findAllByType(TextInput).find(i => i.props.accessibilityLabel === name)!.props.value;
  expect([shown('Horizontal gap'), shown('Vertical gap')]).toEqual(['49 px', '13 px']);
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
