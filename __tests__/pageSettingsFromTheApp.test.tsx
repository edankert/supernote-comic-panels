/**
 * TASK-0163: a page with panels opens with its own numbers, any other page with the values set last, and opening sets
 * nothing. A stand-in Supernote gives the lines of the page and the settings file, all made up.
 * @format
 */
import React from 'react';
import {Dimensions, Pressable, Text, TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {untilDue, watchTimers} from '../testing/untilDue';
import type {ReadElement} from '../src/panels';

let mockPress: ((e: {id: number}) => void) | null = null;
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
      mockPress = l.onButtonPress;
      return {remove: () => {}};
    },
  },
}));

const mockNote = {
  elements: [] as ReadElement[],
  settings: null as string | null,
  /** When set, the picture of the page waits for this, so the page cannot be used before. */
  held: null as Promise<void> | null,
  written: [] as string[],
  log: [] as string[],
};
jest.mock('../src/supernote', () => {
  const {emptyGrid} = jest.requireActual('../src/pixels');
  const {LAYERS} = jest.requireActual('../testing/tapPage');
  return {
    closeScreen: jest.fn(),
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readCurrentPage: async () => ({filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}}),
    readLayers: async () => LAYERS,
    readOwnElements: async () => mockNote.elements.map(e => e.el),
    readOwnList: async () => ({own: mockNote.elements.map(e => e.el), list: []}),
    saveNote: async () => {},
    readPageElements: async () => mockNote.elements,
    readTemplateMap: async (page: {size: unknown}) => ({map: emptyGrid(page.size), note: null, timings: null}),
    makePagePicture: async () => {
      await mockNote.held;
      return 'file:///page.png';
    },
    readTemplateFacts: async () => null,
    takeUnfinishedRun: async () => null,
    readSettingsText: async () => mockNote.settings,
    writeSettingsText: async (text: string) => {
      mockNote.settings = text;
      mockNote.written.push(text);
    },
    timed: (_label: string, run: () => unknown) => run(),
  };
});

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';
import {BORDER_COLOURS, BORDER_WIDTHS, ROW_NAMES, USE_FOR_NEW_PAGES_ROW, writeTag} from '../src/plan';
import {settingsText} from '../src/settings';

let tree: TestRenderer.ReactTestRenderer;
/** Several rounds, since effects and the timers they set run only between two calls of `act`. */
// As long as the sleeps here were: a timer of up to this long is waited for.
watchTimers(30);
const settle = () => untilDue(act);
const open = async () => {
  act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
  await settle();
};
const button = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label)!;
const press = async (label: string) => {
  const found = button(label) ?? tree.root.findAllByType(Pressable).find(p => p.findAllByType(Text).some(t => [t.props.children].flat().join('') === label))!;
  act(() => found.props.onPress());
  await settle();
};
const chosen = (label: string) => button(label).props.accessibilityState?.selected === true;
const gap = (name: string) => tree.root.findAllByType(TextInput).find(i => i.props.accessibilityLabel === name)!.props.value;
const margins = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat().join('')).find(t => /^Margins/.test(t) && t.includes('px'))!;
const width = () => tree.root.findAll(n => n.props.name === ROW_NAMES.width && n.props.choices !== undefined)[0].props.value;
const shown = () => [margins().split('.')[0], gap('Horizontal gap'), gap('Vertical gap'), width()];

const LAST_VALUES = {drawAs: 'template' as const, width: BORDER_WIDTHS[0], colour: BORDER_COLOURS[0], gaps: {sideBySide: 50, stacked: 50}, margins: {top: 50, right: 50, bottom: 50, left: 50}, snap: true};
const LAST = settingsText(LAST_VALUES);
const AS_LAST = ['Margins 50 px', '50 px', '50 px', BORDER_WIDTHS[0].size];

/** Four panels of this plugin's lines: margins 100 all round, gaps 30 and 40, grey borders 9 px wide (0.7). */
const PANELS: ReadElement[] = [
  [100, 100],
  [975, 100],
  [100, 1300],
  [975, 1300],
].flatMap(([left, top], panel) => {
  const corners = [{x: left, y: top}, {x: left + 845, y: top}, {x: left + 845, y: top === 100 ? 1260 : 2460}, {x: left, y: top === 100 ? 1260 : 2460}];
  return corners.map((a, i) => {
    const ref = panel * 4 + i;
    const points = [a, corners[(i + 1) % 4]];
    const colour = BORDER_COLOURS[1].penColor;
    return {ref, el: {type: 700, layerNum: 2, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {type: 'straightLine', points, penColor: colour, penWidth: 864}}, points, white: false, order: ref, straight: true, widthPx: 9} as ReadElement;
  });
});
const OF_PAGE = ['Margins 100 px', '30 px', '40 px', 0.7];

beforeAll(async () => {
  const win = {width: 1024, height: 1365, scale: 1, fontScale: 1};
  Dimensions.set({window: win, screen: win});
  jest.spyOn(console, 'log').mockImplementation((...words: unknown[]) => {
    mockNote.log.push(words.join(' '));
  });
  mockNote.settings = LAST;
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  await settle();
});
afterAll(() => act(() => tree.unmount()));
beforeEach(() => {
  Object.assign(mockNote, {elements: [], held: null, written: [], log: []});
});

it('a page without panels shows the values set last', async () => {
  await open();
  expect(shown()).toEqual(AS_LAST);
  expect(chosen('Template')).toBe(true);
});

it('a page with panels shows its own numbers, writes nothing, plans nothing and says where they came from', async () => {
  mockNote.elements = PANELS;
  await open();
  expect(shown()).toEqual(OF_PAGE);
  expect([chosen(BORDER_COLOURS[1].label), chosen('Layer')]).toEqual([true, true]);
  expect(mockNote.written).toEqual([]);
  expect(button('Undo').props.disabled).toBe(true);
  expect(mockNote.log.filter(l => l.includes('settings: ')).map(l => l.slice(l.indexOf('settings: ')))).toEqual([
    'settings: as last set; drawAs from the page',
    'settings: margins from the page; gaps from the page; width from the page; colour from the page',
  ]);
});

it('an empty page opened after it shows the values set last again', async () => {
  await open();
  expect(shown()).toEqual(AS_LAST);
  expect([chosen(BORDER_COLOURS[0].label), chosen('Template')]).toEqual([true, true]);
  expect(mockNote.written).toEqual([]);
});

it('a pick made before the page is measured wins', async () => {
  let release = () => {};
  mockNote.held = new Promise<void>(r => (release = r));
  mockNote.elements = PANELS;
  await open();
  await press(BORDER_COLOURS[2].label);
  release();
  await settle();
  expect([chosen(BORDER_COLOURS[2].label), shown()]).toEqual([true, OF_PAGE]);
  // The pick is for this page, so nothing is written (TASK-0166).
  expect(mockNote.written).toEqual([]);
});

it('"Use for new pages" sets the numbers the page shows already, so an empty page starts with them', async () => {
  mockNote.settings = LAST;
  mockNote.elements = PANELS;
  await open();
  expect(shown()).toEqual(OF_PAGE);
  await press('Page set-up');
  await press(USE_FOR_NEW_PAGES_ROW);
  await press('Back');
  mockNote.elements = [];
  await open();
  expect(shown()).toEqual(OF_PAGE);
});
