/**
 * TASK-0164: Page set-up shows "This page" beside "New pages". A stand-in Supernote gives the lines of the page and the
 * settings file, all made up.
 * @format
 */
import React from 'react';
import {Dimensions} from 'react-native';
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
  held: null as Promise<void> | null,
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
    },
    timed: (_label: string, run: () => unknown) => run(),
  };
});

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';
import {BORDER_COLOURS, BORDER_WIDTHS, ROW_NAMES, writeTag} from '../src/plan';
import {createSettingsStore, readSettings, settingsText, type Settings} from '../src/settings';

let tree: TestRenderer.ReactTestRenderer;
// As long as the sleeps here were: a timer of up to this long is waited for.
watchTimers(30);
const settle = () => untilDue(act);
const open = async () => {
  act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
  await settle();
};
// Found by their props, so they work after a restart too, which loads the modules anew.
const all = (test: (props: Record<string, any>) => boolean) => tree.root.findAll(n => test(n.props));
const button = (label: string) => all(p => p.accessibilityLabel === label && 'onPress' in p)[0];
const press = async (label: string) => {
  const found = button(label);
  act(() => found.props.onPress());
  await settle();
};
const field = (name: string) => all(p => p.accessibilityLabel === name && !!p.onChangeText)[0];
const type = async (name: string, text: string) => {
  act(() => field(name).props.onFocus());
  act(() => field(name).props.onChangeText(text));
  act(() => field(name).props.onSubmitEditing());
  await settle();
};
const textsIn = (n: TestRenderer.ReactTestInstance) => n.findAll(t => (t.type as unknown) === 'Text').map(t => [t.props.children].flat().join('')).join(' ');
const cell = (id: string) => textsIn(all(p => p.testID === id)[0]);
const texts = () => textsIn(tree.root);
const selected = (label: string) => button(label).props.accessibilityState?.selected === true;
const newWidth = () => all(p => p.name === ROW_NAMES.width + ', new pages' && p.choices !== undefined)[0].props.value;
const SIDES = ['Top', 'Left', 'Bottom', 'Right'];
/** The left column: margins, gaps, width, colour, Layer or Template. */
const thisPage = () => [...SIDES.map(s => field(s + ' margin').props.value), cell('this-gap-sideBySide'), cell('this-gap-stacked'), cell('this-width'), cell('this-colour'), cell('this-drawAs')];
const newPages = () => [
  ...SIDES.map(s => field(s + ' margin, new pages').props.value),
  field('Horizontal gap, new pages').props.value,
  field('Vertical gap, new pages').props.value,
  newWidth(),
  BORDER_COLOURS.find(c => selected(c.label + ', new pages'))!.label,
  selected('Layer, new pages') ? 'Layer' : 'Template',
];
const buttonOn = () => button('Use for new pages') !== undefined;
const saved = () => readSettings(mockNote.settings) as Settings;

const LAST_VALUES = {drawAs: 'template' as const, width: BORDER_WIDTHS[0], colour: BORDER_COLOURS[0], gaps: {sideBySide: 50, stacked: 50}, margins: {top: 50, right: 50, bottom: 50, left: 50}, snap: true};
const fifty = ['50 px', '50 px', '50 px', '50 px'];
const LAST_LEFT = [...fifty, '50 px', '50 px', BORDER_WIDTHS[0].label, BORDER_COLOURS[0].label, 'Template'];
const LAST_RIGHT = [...fifty, '50 px', '50 px', BORDER_WIDTHS[0].size, BORDER_COLOURS[0].label, 'Template'];
const hundred = ['100 px', '100 px', '100 px', '100 px'];
const PAGE_LEFT = [...hundred, '30 px', '40 px', '0.7', BORDER_COLOURS[1].label, 'Layer'];

/** Panels of this plugin's lines, 9 px wide (0.7) and dark grey, from their left, top, right and bottom. */
const panels = (boxes: number[][]): ReadElement[] =>
  boxes.flatMap(([left, top, right, bottom], panel) => {
    const corners = [{x: left, y: top}, {x: right, y: top}, {x: right, y: bottom}, {x: left, y: bottom}];
    return corners.map((a, i) => {
      const ref = panel * 4 + i;
      const points = [a, corners[(i + 1) % 4]];
      const el = {type: 700, layerNum: 2, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {type: 'straightLine', points, penColor: BORDER_COLOURS[1].penColor, penWidth: 864}};
      return {ref, el, points, white: false, order: ref, straight: true, widthPx: 9} as ReadElement;
    });
  });
const FOUR = panels([
  [100, 100, 945, 1260],
  [975, 100, 1820, 1260],
  [100, 1300, 945, 2460],
  [975, 1300, 1820, 2460],
]);
const ONE = panels([[100, 100, 1820, 2460]]);

beforeAll(async () => {
  const win = {width: 1024, height: 1365, scale: 1, fontScale: 1};
  Dimensions.set({window: win, screen: win});
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockNote.settings = settingsText(LAST_VALUES);
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  await settle();
});
afterAll(() => act(() => tree.unmount()));

/** A new run of the plugin's screen is not needed for the file: each test writes it and opens with these values last set. */
const start = async (elements: ReadElement[]) => {
  mockNote.elements = [];
  mockNote.held = null;
  await open();
  // Back to the same values last set, whatever the test before left.
  await press('Page set-up');
  for (const s of SIDES) {
    await type(s + ' margin, new pages', '50');
  }
  await type('Horizontal gap, new pages', '50');
  await type('Vertical gap, new pages', '50');
  act(() => all(p => p.name === ROW_NAMES.width + ', new pages' && p.choices !== undefined)[0].props.onChange(BORDER_WIDTHS[0].size));
  await press(BORDER_COLOURS[0].label + ', new pages');
  await press('Template, new pages');
  await press('Back');
  mockNote.elements = elements;
  await open();
  await press('Page set-up');
};

it('an empty page with nothing planned has two equal columns and a grey button', async () => {
  await start([]);
  expect([thisPage(), newPages(), buttonOn()]).toEqual([LAST_LEFT, LAST_RIGHT, false]);
  expect(texts()).toContain('This page');
  expect(texts()).toContain('New pages');
});

it('a page with panels shows its own values at the left and those last set at the right', async () => {
  await start(FOUR);
  expect([thisPage(), newPages(), buttonOn()]).toEqual([PAGE_LEFT, LAST_RIGHT, true]);
});

it('a change at the right leaves a page with a plan as it is', async () => {
  await start(FOUR);
  await press('Back');
  await press('Select all');
  await press('Border off');
  const working = () => [all(p => p.testID === 'planned-black').length, all(p => p.testID === 'planned-white').length, button('Undo').props.disabled, button('Redo').props.disabled, texts()];
  const before = working();
  await press('Page set-up');
  const left = thisPage();
  await type('Top margin, new pages', '200');
  await type('Horizontal gap, new pages', '22');
  await press(BORDER_COLOURS[2].label + ', new pages');
  await press('Layer, new pages');
  expect(thisPage()).toEqual(left);
  expect(newPages()).toEqual(['200 px', '50 px', '50 px', '50 px', '22 px', '50 px', BORDER_WIDTHS[0].size, BORDER_COLOURS[2].label, 'Layer']);
  expect(saved()).toMatchObject({margins: {top: 200, left: 50}, gaps: {sideBySide: 22, stacked: 50}, colour: BORDER_COLOURS[2], drawAs: 'lines'});
  await press('Back');
  expect(working()).toEqual(before);
});

it('a margin typed at the left stays at the left (TASK-0166)', async () => {
  await start(FOUR);
  await type('Top margin', '130');
  expect([thisPage()[0], newPages().slice(0, 6)]).toEqual(['130 px', fifty.concat('50 px', '50 px')]);
});

it('a gap and a colour set on the working page do not show at the right (TASK-0166)', async () => {
  await start(FOUR);
  await press('Back');
  await type('Vertical gap', '44');
  await press(BORDER_COLOURS[2].label);
  await press('Page set-up');
  expect(newPages()).toEqual([...fifty, '50 px', '50 px', BORDER_WIDTHS[0].size, BORDER_COLOURS[0].label, 'Template']);
  expect([thisPage()[5], thisPage()[7]]).toEqual(['44 px', BORDER_COLOURS[2].label]);
});

it('"Use for new pages" copies the left column, goes grey, and the next empty page starts with it', async () => {
  await start(FOUR);
  await press('Use for new pages');
  expect(texts()).toContain("New pages now start with this page's values.");
  expect(newPages()).toEqual([...hundred, '30 px', '40 px', 0.7, BORDER_COLOURS[1].label, 'Layer']);
  expect([thisPage(), buttonOn()]).toEqual([PAGE_LEFT, false]);
  mockNote.elements = [];
  await open();
  await press('Page set-up');
  expect(thisPage()).toEqual(PAGE_LEFT);
});

it('a value the page cannot show is copied as it is shown, and is named', async () => {
  await start(ONE);
  await type('Horizontal gap, new pages', '22');
  // A change for new pages leaves this page as it is, and the button copies the whole column over it (TASK-0166).
  expect(thisPage()[4]).toBe('50 px');
  await press('Use for new pages');
  expect(texts()).toContain('Not on the page, so copied as shown: horizontal gap, vertical gap.');
  expect(newPages().slice(0, 6)).toEqual([...hundred, '50 px', '50 px']);
});

it('on an empty page a change at the right changes both columns and plans nothing', async () => {
  await start([]);
  await type('Left margin, new pages', '70');
  await type('Vertical gap, new pages', '33');
  act(() => all(p => p.name === ROW_NAMES.width + ', new pages' && p.choices !== undefined)[0].props.onChange(0.7));
  await settle();
  await press('Layer, new pages');
  expect(thisPage()).toEqual(['50 px', '70 px', '50 px', '50 px', '50 px', '33 px', '0.7', BORDER_COLOURS[0].label, 'Layer']);
  expect(buttonOn()).toBe(false);
  await press('Back');
  expect(button('Undo').props.disabled).toBe(true);
});

it('a value set at the right before an empty page is measured is the value of that page too', async () => {
  await start([]);
  await press('Back');
  let release = () => {};
  mockNote.held = new Promise<void>(r => (release = r));
  await open();
  await press('Page set-up');
  await type('Horizontal gap, new pages', '22');
  release();
  await settle();
  expect([thisPage()[4], newPages()[4]]).toEqual(['22 px', '22 px']);
});

it('a value set before the file was read keeps the rest of the file', async () => {
  let text = settingsText(LAST_VALUES);
  const store = createSettingsStore({read: async () => text, write: async t => {
    text = t;
  }}, () => ({...LAST_VALUES, gaps: {sideBySide: 30, stacked: 30}}), () => {});
  let applied: Partial<Settings> = {};
  store.changed('gaps', {stacked: 44});
  await store.load(s => (applied = s));
  await settle();
  expect([store.last().gaps, applied.gaps, readSettings(text).gaps]).toEqual(Array(3).fill({sideBySide: 50, stacked: 44}));
});

it('the band says whose width the new lines take when the plugin\'s own borders have one that is not in the list', async () => {
  // 8 px is no width of the list.
  const eight = FOUR.map(e => ({...e, widthPx: 8, el: {...e.el, geometry: {...(e.el as any).geometry, penWidth: 768}}}) as ReadElement);
  await start(eight);
  expect(cell('this-width')).toBe('8 px');
  await press('Back');
  await press('Select all');
  await press('Grid');
  await press('Columns +');
  expect(texts()).toContain('New lines are 8 px, as wide as borders the plugin drew on this page.');
  expect(texts()).not.toContain('No template border found');
});

// Last: it loads the modules anew.
it('after a restart the right column is what was last set there', async () => {
  await start(FOUR);
  await type('Bottom margin, new pages', '90');
  act(() => tree.unmount());
  await settle();
  jest.resetModules();
  const Fresh = require('react');
  const Renderer = require('react-test-renderer');
  const FreshApp = require('../App').default;
  require('react-native').Dimensions.set({window: {width: 1024, height: 1365, scale: 1, fontScale: 1}});
  mockNote.elements = [];
  Renderer.act(() => {
    tree = Renderer.create(Fresh.createElement(FreshApp));
  });
  const wait = () => untilDue(Renderer.act);
  await wait();
  Renderer.act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
  await wait();
  Renderer.act(() => button('Page set-up').props.onPress());
  await wait();
  expect([field('Bottom margin').props.value, field('Bottom margin, new pages').props.value]).toEqual(['90 px', '90 px']);
  Renderer.act(() => tree.unmount());
  tree = {unmount: () => {}} as TestRenderer.ReactTestRenderer;
});
