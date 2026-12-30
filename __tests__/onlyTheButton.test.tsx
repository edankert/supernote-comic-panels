/**
 * TASK-0166: a value changed for this page stays on this page. Only the button "Use for new pages", or a change under
 * "New pages", changes what a new page starts with. The row Page stands on Page set-up. A stand-in Supernote gives the
 * lines of the page and the settings file, all made up.
 * @format
 */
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
  /** When set, the read of the page's lines waits for this. */
  lateLines: null as Promise<void> | null,
  /** When set, the settings file is read only after this. */
  lateSettings: null as Promise<void> | null,
  /** What the read of the page's items for "Update this page" answers. */
  facts: null as {items: unknown[]; keyWords: number; templateName: null} | null,
  /** True when the Background Layer of the page is hidden. */
  hidden: false,
};
jest.mock('../src/supernote', () => {
  const {emptyGrid} = jest.requireActual('../src/pixels');
  const {LAYERS} = jest.requireActual('../testing/tapPage');
  return {
    closeScreen: jest.fn(),
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    readCurrentPage: async () => ({filePath: '/a.note', page: 0, size: {width: 1920, height: 2560}}),
    readLayers: async () => (mockNote.hidden ? LAYERS.map((l: {layerId: number}) => (l.layerId === -1 ? {...l, isVisible: false} : l)) : LAYERS),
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
    readTemplateFacts: async () => mockNote.facts,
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
const field = (name: string) => all(p => p.accessibilityLabel === name && !!p.onChangeText)[0];
const type = async (name: string, text: string) => {
  act(() => field(name).props.onFocus());
  act(() => field(name).props.onChangeText(text));
  act(() => field(name).props.onSubmitEditing());
  await settle();
};
const textsIn = (n: import('react-test-renderer').ReactTestInstance) => n.findAll(t => (t.type as unknown) === 'Text').map(t => [t.props.children].flat().join('')).join(' ');
const cell = (id: string) => textsIn(all(p => p.testID === id)[0]);
const texts = () => textsIn(tree.root);
const rows = (id: string) => textsIn(all(p => p.testID === id)[0]);
const selected = (label: string) => button(label).props.accessibilityState?.selected === true;
const newWidth = () => all(p => p.name === plan.ROW_NAMES.width + ', new pages' && p.choices !== undefined)[0].props.value;
const chooseNewWidth = async (size: number | string) => {
  act(() => all(p => p.name === plan.ROW_NAMES.width + ', new pages' && p.choices !== undefined)[0].props.onChange(size));
  await settle();
};
const margins = (suffix = '') => ['Top', 'Left', 'Bottom', 'Right'].map(s => field(s + ' margin' + suffix).props.value);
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
beforeEach(() => Object.assign(mockNote, {elements: [], held: null, lateLines: null, lateSettings: null, facts: null, hidden: false}));
afterEach(() => act(() => tree.unmount()));

const hold = (which: 'held' | 'lateLines' | 'lateSettings') => {
  let release = () => {};
  mockNote[which] = new Promise<void>(r => (release = r));
  return () => release();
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
const fifty = ['50 px', '50 px', '50 px', '50 px'];

/** What the settings file holds. */
const saved = () => JSON.parse(mockNote.settings!);
const frontWidth = () => all(p => p.name === plan.ROW_NAMES.width && p.choices !== undefined)[0];
const chooseWidth = async (size: number) => {
  act(() => frontWidth().props.onChange(size));
  await settle();
};
/** The column "New pages": margins, gaps, width, colour and "Layer" or "Template". */
const newPages = () => [...margins(', new pages'), field('Horizontal gap, new pages').props.value, field('Vertical gap, new pages').props.value, newWidth(), plan.BORDER_COLOURS.find(c => selected(c.label + ', new pages'))!.label, newLayer()];
/** The column "This page". */
const thisPage = () => [...margins(), ...gaps(), cell('this-width'), cell('this-colour'), cell('this-drawAs')];
const AT_START = () => ['50 px', '50 px', '50 px', '50 px', '50 px', '50 px', plan.BORDER_WIDTHS[0].size, plan.BORDER_COLOURS[0].label, 'Template'];
const SHOWN_AT_START = () => [...fifty, '50 px', '50 px', plan.BORDER_WIDTHS[0].label, plan.BORDER_COLOURS[0].label, 'Template'];
const SHOWN_PICKED = () => ['70 px', '50 px', '50 px', '50 px', '22 px', '33 px', plan.BORDER_WIDTHS[2].label, plan.BORDER_COLOURS[2].label, 'Layer'];
/** Every value of this page changed: on the working page, and the top margin on Page set-up. */
const pickAll = async () => {
  await type('Horizontal gap', '22');
  await type('Vertical gap', '33');
  await chooseWidth(plan.BORDER_WIDTHS[2].size);
  await press(plan.BORDER_COLOURS[2].label);
  await press('Layer');
  await press('Page set-up');
  await type('Top margin', '70');
};

it('a margin, the width, the colour, both gaps and "Layer" picked for this page leave the settings file and "New pages" alone', async () => {
  await run();
  await open();
  const before = mockNote.settings;
  await pickAll();
  expect(mockNote.settings).toBe(before);
  expect(thisPage()).toEqual(SHOWN_PICKED());
  expect(newPages()).toEqual(AT_START());
  expect(buttonOn()).toBe(true);
});

it('"Use for new pages" copies every one of them, and the next empty page starts with them', async () => {
  await run();
  await open();
  await pickAll();
  await press('Use for new pages');
  expect(saved()).toMatchObject({drawAs: 'lines', width: plan.BORDER_WIDTHS[2].size, colour: plan.BORDER_COLOURS[2].penColor, gaps: {sideBySide: 22, stacked: 33}, margins: {top: 70, left: 50, bottom: 50, right: 50}});
  expect(buttonOn()).toBe(false);
  await open();
  await press('Page set-up');
  expect(thisPage()).toEqual(SHOWN_PICKED());
});

it('the button copies the whole left column, also a value the page cannot show that was changed at the right', async () => {
  await run();
  mockNote.elements = panels([FOUR[0]]);
  await open();
  await press('Page set-up');
  await type('Horizontal gap, new pages', '22');
  expect(gaps()).toEqual(['50 px', '50 px']);
  await press('Use for new pages');
  expect(saved().gaps).toEqual({sideBySide: 50, stacked: 50});
  expect(texts()).toContain('Not on the page, so copied as shown: horizontal gap, vertical gap.');
  expect(buttonOn()).toBe(false);
});

it('a pick for this page stays over other pages of the plugin and an Undo back to an empty page, and is gone at the next opening', async () => {
  await run();
  await open();
  await pickAll();
  await press('Back');
  await press('Layout');
  act(() => all(p => p.name === require('../src/layouts').LAYOUTS[1].label && !!p.onPress)[0].props.onPress());
  await settle();
  await press('Undo');
  await press('Page set-up');
  expect(thisPage()).toEqual(SHOWN_PICKED());
  await open();
  await press('Page set-up');
  expect(thisPage()).toEqual(SHOWN_AT_START());
  expect(newPages()).toEqual(AT_START());
});

it('a pick made before the settings file is read stays on this page, and the file keeps its values', async () => {
  const release = hold('lateSettings');
  await run({width: 'same', colour: 0});
  const before = mockNote.settings;
  await open();
  await chooseWidth(plan.BORDER_WIDTHS[2].size);
  await Renderer.act(async () => release());
  await settle();
  await press('Page set-up');
  expect(cell('this-width')).toBe(plan.BORDER_WIDTHS[2].label);
  expect(mockNote.settings).toBe(before);
});

it('Snap stays remembered, and writing it takes no pick of this page along', async () => {
  await run();
  await open();
  await chooseWidth(plan.BORDER_WIDTHS[2].size);
  await press('Snap');
  expect(saved()).toMatchObject({snap: false, width: plan.BORDER_WIDTHS[0].size});
});

it('a pick under "New pages" counts for an empty page, unless that value was set for this page by hand', async () => {
  await run();
  await open();
  await chooseWidth(plan.BORDER_WIDTHS[2].size);
  await press('Page set-up');
  await type('Top margin', '70');
  await chooseNewWidth(plan.BORDER_WIDTHS[1].size);
  await type('Top margin, new pages', '90');
  await type('Left margin, new pages', '90');
  await type('Vertical gap, new pages', '33');
  await type('Vertical gap, new pages', '34');
  expect(cell('this-width')).toBe(plan.BORDER_WIDTHS[2].label);
  expect(margins()).toEqual(['70 px', '90 px', '50 px', '50 px']);
  expect(gaps()).toEqual(['50 px', '34 px']);
  expect(saved()).toMatchObject({width: plan.BORDER_WIDTHS[1].size, margins: {top: 90, left: 90}, gaps: {stacked: 34}});
});

it.each([1024, 994, 749])('in a window %i wide the button on the line shows only the arrow picture, and is plain grey while the columns are the same (TASK-0170, TASK-0171)', async width => {
  await run();
  require('react-native').Dimensions.set({window: {width, height: 1365, scale: 1, fontScale: 1}});
  await open();
  await press('Page set-up');
  const place = () => tree.root.findAll(n => n.props.testID === 'use-for-new-pages' && typeof n.type === 'string')[0];
  expect(textsIn(place())).toBe('');
  const flat = (s: unknown): Record<string, unknown> => Object.assign({}, ...[s].flat(3).filter(Boolean));
  const picture = () => place().findAll(n => n.props.testID === 'arrow-picture' && typeof n.type !== 'string')[0];
  const look = () => {
    const frame = flat(place().findAll(n => typeof n.type === 'string' && flat(n.props.style).width === 52)[0].props.style);
    return [frame.borderColor, frame.backgroundColor, frame.opacity, flat(picture().props.style).tintColor];
  };
  expect([buttonOn(), look()]).toEqual([false, ['#999999', '#ffffff', undefined, '#999999']]);
  await type('Top margin, new pages', '90');
  await type('Top margin', '70');
  expect([buttonOn(), look()]).toEqual([true, ['#000000', '#ffffff', undefined, '#000000']]);
  expect(textsIn(all(p => p.testID === 'table-head')[0])).toBe('This page New pages');
});

it('the row Page stands on Page set-up while "Template" is chosen, and no page opens from it', async () => {
  await run();
  await open();
  await press('Page set-up');
  const row = () => all(p => p.name === 'Page' && p.choices !== undefined)[0];
  expect(row().props.value).toBe('update');
  expect(all(p => p.accessibilityLabel === 'Save as template')).toHaveLength(0);
  expect(texts()).toContain(require('../src/template').TEMPLATE_ROW_DESCRIPTIONS.page);
  expect(all(p => p.testID === 'template-summary')).toHaveLength(0);
  act(() => row().props.onChange('add'));
  await settle();
  await press('Back');
  await press('Page set-up');
  expect(row().props.value).toBe('add');
  await press('Layer, new pages');
  expect([cell('this-drawAs'), row() === undefined]).toEqual(['Layer', true]);
});

it('where "Update this page" is refused, Page set-up says why and shows "No change"', async () => {
  await run();
  mockNote.facts = {items: [{type: 501, numInPage: 1, layerNum: 0}], keyWords: 0, templateName: null};
  await open();
  await press('Page set-up');
  const row = all(p => p.name === 'Page' && p.choices !== undefined)[0];
  expect(row.props.choices.find((c: {value: string}) => c.value === row.props.value).label).toBe('No change');
  expect(texts()).toContain('it has a quote or digest text');
  expect(rows('template-rows')).toContain(require('../src/template').LINES_ONLY_MESSAGE);
});

it('the colour squares on Page set-up have their own colours', async () => {
  await run();
  await open();
  await press('Page set-up');
  for (const name of [plan.BORDER_COLOURS[1].label + ', new pages', plan.BORDER_COLOURS[2].label + ', new pages']) {
    expect(button(name)).toBeDefined();
  }
  const fills = all(p => p.testID === 'colour-square').map(n => (Object.assign({}, ...[n.props.style].flat()) as {backgroundColor: string}).backgroundColor);
  expect([...new Set(fills)]).toEqual(['#000000', '#9d9d9d', '#c9c9c9']);
});

// The faults the review of 2026-12-29 found.

/** Picks the second layout of the list, which plans a change. */
const planLayout = async () => {
  await press('Layout');
  const {LAYOUTS} = require('../src/layouts');
  act(() => all(p => p.name === LAYOUTS[1].label && !!p.onPress)[0].props.onPress());
  await settle();
};

it('on a page with panels, a value the page does not show keeps what it opened with, also after a plan and Undo', async () => {
  await run();
  mockNote.elements = panels([FOUR[0]]);
  await open();
  await press('Page set-up');
  const before = thisPage();
  await type('Horizontal gap, new pages', '22');
  await type('Vertical gap, new pages', '23');
  expect(thisPage()).toEqual(before);
  await press('Back');
  await planLayout();
  await press('Undo');
  await press('Page set-up');
  expect(thisPage()).toEqual(before);
});

it('"Use for new pages" takes a margin that was typed and not yet confirmed while something is planned', async () => {
  await run();
  await open();
  await planLayout();
  await press('Page set-up');
  await type('Left margin', '60');
  act(() => field('Top margin').props.onFocus());
  act(() => field('Top margin').props.onChangeText('70'));
  await press('Use for new pages');
  expect(margins()).toEqual(['70 px', '60 px', '50 px', '50 px']);
  expect(margins(', new pages')).toEqual(['70 px', '60 px', '50 px', '50 px']);
  expect(saved().margins).toEqual({top: 70, left: 60, bottom: 50, right: 50});
});

it('after a tap on the picture before the lines are read, the button copies "Template", which the column shows', async () => {
  await run();
  mockNote.elements = panels(FOUR);
  const release = hold('lateLines');
  await open();
  const picture = all(p => typeof p.onTap === 'function' && typeof p.onPictureShown === 'function')[0];
  act(() => picture.props.onTap({x: 500, y: 600}, Date.now()));
  await settle();
  await Renderer.act(async () => release());
  await settle();
  await press('Page set-up');
  expect(cell('this-drawAs')).toBe('Template');
  await press('Use for new pages');
  expect(cell('this-drawAs')).toBe('Template');
  expect(saved().drawAs).toBe('template');
  expect(newLayer()).toBe('Template');
});

it('after Start again the button keeps a shown "8 px", and "New pages" gets the nearest width of the list', async () => {
  await run();
  mockNote.elements = panels(FOUR, 8);
  await open();
  await press('Start again');
  await press('Page set-up');
  expect(cell('this-width')).toBe('8 px');
  await press('Use for new pages');
  expect(cell('this-width')).toBe('8 px');
  const {nearestWidth} = require('../src/pageNumbers');
  expect(saved().width).toEqual(nearestWidth(8).size);
});

it('with a hidden Background Layer the row Page says why there is "No change"', async () => {
  mockNote.hidden = true;
  mockNote.facts = {items: [], keyWords: 0, templateName: null};
  await run();
  await open();
  await press('Page set-up');
  expect(texts()).toContain('No change');
  expect(textsIn(all(p => p.testID === 'template-rows')[0])).toContain(require('../src/template').HIDDEN_TEMPLATE_REFUSAL);
});

it('Page set-up has nothing at its foot; a line stands above "Panel layers" (TASK-0170)', async () => {
  await run({drawAs: 'template'});
  await open();
  await press('Page set-up');
  expect(all(p => p.testID === 'template-notes')).toHaveLength(0);
  // The last text of the page belongs to the row Page: what it says of its two choices.
  const {TEMPLATE_ROW_DESCRIPTIONS, CANNOT_UNDO_MESSAGE} = require('../src/template');
  expect(rows('template-rows')).toContain(TEMPLATE_ROW_DESCRIPTIONS.page);
  expect(texts()).not.toContain(CANNOT_UNDO_MESSAGE);
  const box = all(p => p.testID === 'page-set-up-rows' && p.style !== undefined)[0];
  const {LINE, BLACK} = require('../src/Look');
  expect(Object.assign({}, ...[box.props.style].flat())).toMatchObject({borderTopWidth: LINE, borderTopColor: BLACK});
});

it('the band is one line high on the pages that open from the working page, and two on it (TASK-0170)', async () => {
  await run();
  await open();
  const {bandHeight} = require('../src/Look');
  const heights = () => tree.root.findAll(n => n.props.testID === 'status-band' && typeof n.type === 'string').map(n => Object.assign({}, ...[n.props.style].flat().filter(Boolean)).minHeight);
  expect(heights()).toEqual([bandHeight(2)]);
  await press('Page set-up');
  expect(heights()).toEqual([bandHeight(1)]);
  act(() => all(p => p.name === plan.PANEL_LAYERS_ROW && !!p.onPress)[0].props.onPress());
  await settle();
  expect(heights()).toEqual([bandHeight(1)]);
  await press('Back');
  await press('Back');
  await press('Layout');
  expect(heights()).toEqual([bandHeight(1)]);
});

it('the band of the Clear page is one line high (TASK-0170)', async () => {
  await run();
  const {ClearPage} = require('../src/ClearPage');
  const {bandHeight} = require('../src/Look');
  const nothing = () => {};
  act(() => {
    tree = Renderer.create(React.createElement(ClearPage, {layers: [], contents: null, error: '', ticked: [], across: 'keep', onToggle: nothing, onAcross: nothing, onBack: nothing}));
  });
  const band = tree.root.findAll(n => n.props.testID === 'status-band' && typeof n.type === 'string')[0];
  expect(Object.assign({}, ...[band.props.style].flat().filter(Boolean)).minHeight).toBe(bandHeight(1));
});
