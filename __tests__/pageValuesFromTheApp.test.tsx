/**
 * TASK-0164, the review of 2026-12-29: which value "This page" shows (set by hand, then the page, then those set last), and
 * when. A stand-in Supernote gives the lines of the page and the settings file, all made up.
 * @format
 */
import {untilDue, watchTimers} from '../testing/untilDue';
import type {ReadElement} from '../src/panels';
import {fieldValue, openField} from '../testing/fields';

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
  /** When set, the read of the page's lines waits for this. */
  lateLines: null as Promise<void> | null,
  /** When set, the settings file is read only after this. */
  lateSettings: null as Promise<void> | null,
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
    readPageElements: async () => {
      await mockNote.lateLines;
      return mockNote.elements;
    },
    readTemplateMap: async (page: {size: unknown}) => ({map: emptyGrid(page.size), note: null, timings: null}),
    makePagePicture: async () => {
      await mockNote.held;
      return 'file:///page.png';
    },
    readTemplateFacts: async () => null,
    takeUnfinishedRun: async () => null,
    readSettingsText: async () => {
      await mockNote.lateSettings;
      return mockNote.settings;
    },
    writeSettingsText: async (text: string) => {
      mockNote.settings = text;
    },
    timed: (_label: string, run: () => unknown) => run(),
  };
});

let React: typeof import('react');
let Renderer: typeof import('react-test-renderer');
let plan: typeof import('../src/plan');
let BUTTON: number;
let settingsText: typeof import('../src/settings').settingsText;
let tree: import('react-test-renderer').ReactTestRenderer;

const act = (run: () => unknown) => Renderer.act(run as () => void);
// As long as the sleeps here were: a timer of up to this long is waited for.
watchTimers(30);
const settle = () => untilDue(Renderer.act);
const open = async () => {
  act(() => mockPress!({id: BUTTON}));
  await settle();
};
const all = (test: (props: Record<string, any>) => boolean) => tree.root.findAll(n => test(n.props));
const button = (label: string) => all(p => p.accessibilityLabel === label && 'onPress' in p)[0];
const press = async (label: string) => {
  const found = button(label);
  act(() => found.props.onPress());
  await settle();
};
const type = async (name: string, text: string) => {
  const box = openField(tree.root, name);
  act(() => box.props.onChangeText(text));
  act(() => box.props.onSubmitEditing());
  await settle();
};
const textsIn = (n: import('react-test-renderer').ReactTestInstance) => n.findAll(t => (t.type as unknown) === 'Text').map(t => [t.props.children].flat().join('')).join(' ');
const cell = (id: string) => textsIn(all(p => p.testID === id)[0]);
const texts = () => textsIn(tree.root);
const selected = (label: string) => button(label).props.accessibilityState?.selected === true;
const off = (label: string) => all(p => p.accessibilityLabel === label && 'onPress' in p).every(n => !!n.props.disabled || n.props.accessibilityState?.disabled === true);
const newWidth = () => all(p => p.name === plan.ROW_NAMES.width + ', new pages' && p.choices !== undefined)[0].props.value;
const chooseNewWidth = async (size: number | string) => {
  act(() => all(p => p.name === plan.ROW_NAMES.width + ', new pages' && p.choices !== undefined)[0].props.onChange(size));
  await settle();
};
const margins = (suffix = '') => ['Top', 'Left', 'Bottom', 'Right'].map(s => fieldValue(tree.root, s + ' margin' + suffix));
const gaps = () => [cell('this-gap-sideBySide'), cell('this-gap-stacked')];
const buttonOn = () => button('Use for new pages') !== undefined;
const newLayer = () => (selected('Layer, new pages') ? 'Layer' : 'Template');

/** A run of the plugin: its modules loaded anew. `file` is what the settings file holds. */
const run = async (file: {[k: string]: unknown} = {}) => {
  jest.resetModules();
  React = require('react');
  Renderer = require('react-test-renderer');
  plan = require('../src/plan');
  BUTTON = require('../src/buttons').BUTTON_COMIC_PANELS;
  settingsText = require('../src/settings').settingsText;
  const {BORDER_WIDTHS, BORDER_COLOURS} = plan;
  mockNote.settings = settingsText({drawAs: 'template', width: BORDER_WIDTHS[0], colour: BORDER_COLOURS[0], gaps: {sideBySide: 50, stacked: 50}, margins: {top: 50, right: 50, bottom: 50, left: 50}, snap: true, ...file});
  require('react-native').Dimensions.set({window: {width: 1024, height: 1365, scale: 1, fontScale: 1}});
  const App = require('../App').default;
  act(() => {
    tree = Renderer.create(React.createElement(App));
  });
  await settle();
};
beforeAll(() => jest.spyOn(console, 'log').mockImplementation(() => {}));
// The first load of the plugin's modules is turned into JavaScript here, which takes seconds on a cold cache and a busy
// Mac. Without this the first test paid for it and went over jest's 5 s, and the test after it failed in its wake.
beforeAll(() => {
  require('../App');
}, 30_000);
beforeEach(() => Object.assign(mockNote, {elements: [], held: null, lateLines: null, lateSettings: null}));
afterEach(() => act(() => tree.unmount()));

const hold = (which: 'held' | 'lateLines' | 'lateSettings') => {
  let release = () => {};
  mockNote[which] = new Promise<void>(r => (release = r));
  return () => release();
};
/** What was held arrives, and only what needs no timer runs: the page can be used and is not measured yet. */
const arrive = async (release: () => void) => {
  await Renderer.act(async () => {
    release();
    for (let i = 0; i < 20; i++) {
      await null;
    }
  });
};

/** Panels of this plugin's lines, dark grey, from their left, top, right and bottom. */
const panels = (boxes: number[][], px = 9): ReadElement[] => {
  const {BORDER_COLOURS, writeTag} = plan;
  return boxes.flatMap(([left, top, right, bottom], panel) => {
    const corners = [{x: left, y: top}, {x: right, y: top}, {x: right, y: bottom}, {x: left, y: bottom}];
    return corners.map((a, i) => {
      const ref = panel * 4 + i;
      const points = [a, corners[(i + 1) % 4]];
      const el = {type: 700, layerNum: 2, numInPage: ref, userData: writeTag('aaaaaa', 'b' + (ref + 1)), geometry: {type: 'straightLine', points, penColor: BORDER_COLOURS[1].penColor, penWidth: px * 96}};
      return {ref, el, points, white: false, order: ref, straight: true, widthPx: px} as ReadElement;
    });
  });
};
const FOUR = [
  [100, 100, 945, 1260],
  [975, 100, 1820, 1260],
  [100, 1300, 945, 2460],
  [975, 1300, 1820, 2460],
];
const hundred = ['100 px', '100 px', '100 px', '100 px'];
const fifty = ['50 px', '50 px', '50 px', '50 px'];

it('2: a tick taken off and put back measures the page again', async () => {
  await run();
  mockNote.elements = panels(FOUR);
  await open();
  await press('Page set-up');
  expect([margins(), gaps()]).toEqual([hundred, ['30 px', '40 px']]);
  // The list of Panel layers is behind a row of the working page (TASK-0212).
  const tick = async () => {
    await press(plan.PANEL_LAYERS_ROW);
    act(() => all(p => p.name === 'Panels' && !!p.onPress)[0].props.onPress());
    await settle();
    await press('Back');
    await press('Page set-up');
  };
  await press('Back');
  await tick();
  expect([margins(), gaps()]).toEqual([fifty, ['50 px', '50 px']]);
  await press('Back');
  await tick();
  expect([margins(), gaps()]).toEqual([hundred, ['30 px', '40 px']]);
});

it('2 and 8: nothing measured is taken while something is planned, and the page is measured when the plan is empty again', async () => {
  await run();
  const release = hold('lateLines');
  mockNote.elements = panels(FOUR);
  await open();
  await arrive(release);
  // The page is read into panels in the next idle moment.
  await settle();
  act(() => button('Select all').props.onPress());
  act(() => button('Grid').props.onPress());
  act(() => button('Columns +').props.onPress());
  expect(button('Undo').props.disabled).toBe(false);
  await settle();
  await press('Page set-up');
  // The page was measured as it was read, before anything could be planned, and the plan changes none of the numbers.
  expect([margins(), gaps()]).toEqual([hundred, ['30 px', '40 px']]);
  await press('Back');
  await press('Undo');
  await press('Page set-up');
  expect([margins(), gaps()]).toEqual([hundred, ['30 px', '40 px']]);
});

it('2: "Use for new pages" is on when something is planned, also with equal columns', async () => {
  await run();
  await open();
  await press('Page set-up');
  expect(buttonOn()).toBe(false);
  await press('Back');
  await press('Layout');
  act(() => all(p => p.accessibilityLabel === require('../src/layouts').UPRIGHT_LAYOUTS[1].label && !!p.onPress)[0].props.onPress());
  await settle();
  await press('Page set-up');
  expect([margins(), buttonOn()]).toEqual([fifty, true]);
  // The button measures what the picture shows, the planned layout, and puts that in both columns.
  await type('Right margin, new pages', '90');
  await press('Use for new pages');
  expect([margins(), margins(', new pages'), buttonOn()]).toEqual([fifty, fifty, true]);
});

it('3: a settings file read late leaves "Layer" as the page gave it', async () => {
  const settings = hold('lateSettings');
  await run();
  const picture = hold('held');
  mockNote.elements = panels(FOUR);
  await open();
  await Renderer.act(async () => settings());
  await settle();
  picture();
  await settle();
  await press('Page set-up');
  expect([cell('this-drawAs'), margins(), cell('this-width')]).toEqual(['Layer', hundred, '0.7']);
});

it('4: a pick for new pages during the opening of an empty page is that page\'s too', async () => {
  await run();
  const picture = hold('held');
  await open();
  await press('Page set-up');
  await press('Layer, new pages');
  picture();
  await settle();
  expect([cell('this-drawAs'), newLayer(), buttonOn()]).toEqual(['Layer', 'Layer', false]);
});

it('4: after an Undo back to an empty page the columns show the new values, and what was set by hand stays', async () => {
  await run();
  await open();
  await press('Layout');
  act(() => all(p => p.accessibilityLabel === require('../src/layouts').UPRIGHT_LAYOUTS[1].label && !!p.onPress)[0].props.onPress());
  await settle();
  await press('Page set-up');
  await type('Right margin, new pages', '90');
  await type('Vertical gap, new pages', '22');
  await press('Back');
  await press('Undo');
  // A colour set by hand on this page stays on this page, also after an Undo to an empty plan (TASK-0166).
  await press(plan.BORDER_COLOURS[1].label);
  await press('Layout');
  act(() => all(p => p.accessibilityLabel === require('../src/layouts').UPRIGHT_LAYOUTS[1].label && !!p.onPress)[0].props.onPress());
  await settle();
  await press('Page set-up');
  await press(plan.BORDER_COLOURS[2].label + ', new pages');
  await press('Back');
  await press('Undo');
  await press('Page set-up');
  expect(cell('this-colour')).toBe(plan.BORDER_COLOURS[1].label);
  await press('Back');
  await press('Page set-up');
  // The button is on because the colour differs from the one for new pages.
  expect([margins(), gaps(), buttonOn()]).toEqual([['50 px', '50 px', '50 px', '90 px'], ['22 px', '50 px'], true]);
});

it('5: margins that arrive do not move an area the user selected; they wait until it is not selected', async () => {
  const settings = hold('lateSettings');
  await run({margins: {top: 300, right: 300, bottom: 300, left: 300}});
  await open();
  await press('Deselect all');
  await press('Select all');
  await Renderer.act(async () => settings());
  await settle();
  expect(off('Deselect all')).toBe(false);
  await press('Page set-up');
  expect(margins()[0]).not.toBe('300 px');
  await press('Back');
  await press('Deselect all');
  await press('Page set-up');
  expect(margins()[0]).toBe('300 px');
});

it('6: a width that is not in the list is shown as it is, and new pages get the nearest, the thinner of two', async () => {
  await run();
  mockNote.elements = panels(FOUR, 8);
  await open();
  await press('Page set-up');
  expect(cell('this-width')).toBe('8 px');
  await press('Use for new pages');
  expect([newWidth(), cell('this-width')]).toEqual([0.6, '8 px']);
  expect(texts()).toContain('0.6, the nearest to this page\'s 8 px');
});

it('6: "Same as template" picked by the user is copied as it is', async () => {
  await run();
  mockNote.elements = panels(FOUR, 8);
  await open();
  act(() => all(p => p.name === plan.ROW_NAMES.width && p.choices !== undefined)[0].props.onChange(plan.SAME_AS_TEMPLATE));
  await settle();
  await press('Page set-up');
  await chooseNewWidth(plan.BORDER_WIDTHS[0].size);
  await press('Use for new pages');
  expect([newWidth(), cell('this-width')]).toEqual([plan.SAME_AS_TEMPLATE, 'Same as template']);
});

/** A tap on the picture, in pixels of the page. */
const tap = (x: number, y: number) => {
  const picture = all(p => p.style?.width === 960 && !!p.onPress)[0];
  act(() => picture.props.onPress({nativeEvent: {locationX: x / 2, locationY: y / 2, timestamp: Date.now()}}));
};

it('3: a pick of "Template" for new pages never changes a page with panels, also not after an Undo', async () => {
  await run({drawAs: 'lines'});
  // Panels of the user's own lines: the page says nothing about "Layer".
  mockNote.elements = panels(FOUR).map(e => ({...e, el: {...e.el, userData: ''}}));
  await open();
  // The user ticks the layer with those lines.
  await press(plan.PANEL_LAYERS_ROW);
  act(() => all(p => p.name === 'Panels' && !!p.onPress)[0].props.onPress());
  await settle();
  await press('Back');
  await press('Page set-up');
  expect(margins()).toEqual(hundred);
  await press('Template, new pages');
  expect([cell('this-drawAs'), newLayer()]).toEqual(['Layer', 'Template']);
  await press('Back');
  await press('Select all');
  await press('Grid');
  await press('Columns +');
  await press('Undo');
  await press('Undo');
  await press('Page set-up');
  expect(cell('this-drawAs')).toBe('Layer');
});

it('5: the numbers of the page are taken as it is read, and an empty place tapped then stays selected', async () => {
  await run();
  const lines = hold('lateLines');
  mockNote.elements = panels(FOUR.slice(0, 3));
  await open();
  act(() => all(p => p.testID === 'main-picture-area' && !!p.onLayout)[0].props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
  await arrive(lines);
  await settle();
  tap(1845, 1900);
  await settle();
  expect(texts()).toContain('1 panel selected');
  tap(500, 600);
  await settle();
  expect(texts()).toContain('2 panels selected');
  await press('Page set-up');
  expect(margins()).toEqual(hundred);
});

it('2: a margin typed after "Use for new pages" with a plan leaves the other three as they are shown', async () => {
  await run();
  const release = hold('lateLines');
  mockNote.elements = panels(FOUR);
  await open();
  await arrive(release);
  // The page is read into panels in the next idle moment.
  await settle();
  act(() => button('Select all').props.onPress());
  act(() => button('Grid').props.onPress());
  act(() => button('Columns +').props.onPress());
  await settle();
  await press('Page set-up');
  await press('Use for new pages');
  expect(margins()).toEqual(hundred);
  await type('Top margin', '120');
  expect(margins()).toEqual(['120 px', '100 px', '100 px', '100 px']);
});
