/**
 * A template the user hid is not used to find panels (TASK-0145). The device reads are stand-ins that answer as each test
 * says. No Supernote is needed. That a Supernote reports the Background Layer as hidden has not been seen on one.
 */
import React from 'react';
import {Image, Pressable, Text, TextInput, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';

let mockPress: ((e: {id: number}) => void) | null = null;
const mockDevice = {
  /** What getLayers says about the Background Layer. */
  background: true,
  /** The lines of this plugin on the layer "Panels". */
  lines: false,
  /** Four lines of this plugin that close a panel. */
  boxed: false,
  /** The name of the page's template. */
  templateName: 'ruled',
};

jest.mock('../src/pageNumbers', () => require('../testing/asLastSet').asLastSet());
jest.mock('sn-plugin-lib', () => ({
  PluginManager: {
    registerButtonListener: (l: {onButtonPress: (e: {id: number}) => void}) => {
      mockPress = l.onButtonPress;
      return {remove: () => {}};
    },
    hasPermission: async () => 1,
    getDeviceType: async () => 5,
    getPluginDirPath: async () => '/plugin',
  },
  FileUtils: {},
  PluginNoteAPI: {},
  PluginCommAPI: {},
  PluginFileAPI: {},
}));

jest.mock('../src/supernote', () => {
  const actual = jest.requireActual('../src/supernote');
  const {emptyGrid} = jest.requireActual('../src/pixels');
  const LINE = {numInPage: 1, layerNum: 1, userData: 'cp1|aaaaaa|b1', type: 700, geometry: {type: 'straightLine', points: [{x: 131, y: 60}, {x: 1789, y: 60}], penColor: 0, penWidth: 576}};
  const line = (n: number, a: number[], b: number[]) => ({...LINE, numInPage: n, userData: 'cp1|aaaaaa|b' + n, geometry: {...LINE.geometry, points: [{x: a[0], y: a[1]}, {x: b[0], y: b[1]}]}});
  // One closed panel, so the page has panels although its template is not used.
  const BOX = [line(1, [131, 60], [1789, 60]), line(2, [1789, 60], [1789, 1200]), line(3, [1789, 1200], [131, 1200]), line(4, [131, 1200], [131, 60])];
  const lines = () => (mockDevice.boxed ? BOX : mockDevice.lines ? [LINE] : []);
  return {
    ...actual,
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    closeScreen: async () => {},
    takeUnfinishedRun: async () => null,
    showScreen: async () => true,
    readKeyWordCount: async () => 0,
    readCurrentPage: async () => ({filePath: '/Note/a.note', page: 0, size: {width: 1920, height: 2560}}),
    readLassoBox: async () => null,
    saveNote: async () => {},
    readLayers: async () => [
      {layerId: 0, name: 'Main Layer', isVisible: true},
      {layerId: 1, name: 'Panels', isVisible: true},
      {layerId: -1, name: 'Background Layer', isVisible: mockDevice.background},
    ],
    readOwnElements: async () => lines(),
    readOwnList: async () => ({own: lines(), list: lines()}),
    readPageElements: async () => lines().map((el, ref) => ({ref, el, points: el.geometry.points, white: false, order: ref, straight: true, widthPx: 6})),
    makePagePicture: async () => 'file:///page.png',
    readTemplateMap: async () => ({map: emptyGrid({width: 1920, height: 2560}), pixels: {ink: () => false}, note: null, timings: null}),
    readTemplateFacts: async () => ({items: [], keyWords: 0, templateName: mockDevice.templateName}),
  };
});

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';
import {EMPTY_LAYER_NAME_MESSAGE, HIDDEN_TEMPLATE_MESSAGE} from '../src/plan';
import {HIDDEN_TEMPLATE_REFUSAL} from '../src/template';
import {LAYER_ROW_OFF_SENTENCE, LAYER_ROW_SENTENCE} from '../src/MainLayout';

let tree: TestRenderer.ReactTestRenderer;
const logs: string[] = [];
const realSetTimeout = globalThis.setTimeout;
beforeAll(() => {
  jest.spyOn(console, 'log').mockImplementation((line: string) => {
    logs.push(String(line));
  });
});
const settle = () =>
  act(async () => {
    for (let i = 0; i < 100; i++) {
      await Promise.resolve();
    }
    await new Promise<void>(resolve => realSetTimeout(() => resolve(), 10));
  });
const button = (label: string) =>
  tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label) ?? tree.root.findAllByType(Pressable).find(p => p.findAllByType(Text).some(t => t.props.children === label))!;
const press = async (label: string) => {
  await act(async () => {
    await button(label).props.onPress();
  });
  await settle();
};
const layOut = () => {
  for (const area of tree.root.findAllByType(View).filter(v => v.props.onLayout && v.props.style?.alignItems === 'center')) {
    act(() => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
  }
  const img = tree.root.findAllByType(Image)[0];
  if (img?.props.onLoad) {
    act(() => img.props.onLoad());
  }
};
const open = async () => {
  act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
  await settle();
  layOut();
  await settle();
};
const band = () =>
  tree.root
    .findAll(n => n.props.testID === 'status-band' && typeof n.type === 'string')[0]
    .findAllByType(Text)
    .map(t => [t.props.children].flat().join(''))
    .join(' ');
const ticked = async () => {
  await press('Page set-up');
  const shown = tree.root.findAll(n => n.props.testID === 'panel-layers-value' && typeof n.type === 'string')[0].props.children as string;
  await press('Back');
  layOut();
  return shown;
};
const tick = async (name: string) => {
  await press('Page set-up');
  await press('Panel layers');
  await press(name);
  await press('Back');
  await press('Back');
  layOut();
};

// The ticks are remembered while the plugin runs, so the tests below run in this order.
describe('TASK-0145 a hidden template is not used to find panels', () => {
  beforeAll(() => {
    act(() => {
      tree = TestRenderer.create(<App />);
    });
  });
  afterAll(() => act(() => tree.unmount()));

  it('is not ticked at a first opening, and the log says it is hidden', async () => {
    Object.assign(mockDevice, {background: false, lines: true});
    await open();
    expect(await ticked()).toBe('Panels');
    expect(logs.some(l => l.includes('Background Layer is hidden'))).toBe(true);
  });

  it('says so when the page then has no panels', async () => {
    Object.assign(mockDevice, {background: false, lines: true});
    await open();
    expect(band()).toContain(HIDDEN_TEMPLATE_MESSAGE);
    Object.assign(mockDevice, {lines: false});
    await open();
    expect(band()).toContain(HIDDEN_TEMPLATE_MESSAGE);
  });

  it('is ticked again when the user shows it, and says nothing', async () => {
    Object.assign(mockDevice, {background: true, lines: true});
    await open();
    expect(await ticked()).toBe('Background Layer, Panels');
    expect(band()).not.toContain(HIDDEN_TEMPLATE_MESSAGE);
    expect(logs.some(l => l.includes('Background Layer is shown'))).toBe(true);
  });

  it('is not ticked while hidden, even when the remembered ticks name it', async () => {
    Object.assign(mockDevice, {background: true, lines: true});
    await open();
    await tick('Main Layer');
    expect(await ticked()).toBe('Background Layer, Main Layer, Panels');
    Object.assign(mockDevice, {background: false});
    await open();
    expect(await ticked()).toBe('Main Layer, Panels');
  });

  it('a tick on a layer while it is hidden does not forget that the template was ticked', async () => {
    Object.assign(mockDevice, {background: false, lines: true});
    await open();
    await tick('Main Layer');
    expect(await ticked()).toBe('Panels');
    Object.assign(mockDevice, {background: true});
    await open();
    expect(await ticked()).toBe('Background Layer, Panels');
  });

  it('is used when the user ticks it by hand, until the next opening', async () => {
    Object.assign(mockDevice, {background: false, lines: true});
    await open();
    await tick('Background Layer');
    expect(await ticked()).toBe('Background Layer, Panels');
    await open();
    expect(await ticked()).toBe('Panels');
  });
});

const texts = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat().join(''));
const isOn = (label: string) => !button(label).props.disabled;

describe('"Template" with the Background Layer hidden', () => {
  beforeAll(() => {
    act(() => {
      tree = TestRenderer.create(<App />);
    });
  });
  afterAll(() => act(() => tree.unmount()));

  it('says before Draw that the layer is hidden, and Draw on layer is on', async () => {
    Object.assign(mockDevice, {background: false, boxed: true, templateName: 'ruled'});
    await open();
    expect(band()).toContain(HIDDEN_TEMPLATE_REFUSAL);
    expect(band()).not.toContain('Add an empty page');
    expect(texts()).toContain(LAYER_ROW_SENTENCE);
  });

  it('is not said for a plain white template, nor with the layer shown', async () => {
    Object.assign(mockDevice, {background: false, boxed: true, templateName: 'style_white'});
    await open();
    expect(band()).not.toContain(HIDDEN_TEMPLATE_REFUSAL);
    Object.assign(mockDevice, {background: true, templateName: 'ruled'});
    await open();
    expect(band()).not.toContain(HIDDEN_TEMPLATE_REFUSAL);
  });
});

describe('an empty name for a new layer, with "Template"', () => {
  beforeAll(async () => {
    act(() => {
      tree = TestRenderer.create(<App />);
    });
    Object.assign(mockDevice, {background: true, lines: true, boxed: false});
    await open();
    await press('Layer');
    await press('Draw on layer');
    await press('+ New layer');
    await act(async () => tree.root.findByType(TextInput).props.onChangeText(''));
    await press('Back');
    layOut();
    await press('Template');
  });
  afterAll(() => act(() => tree.unmount()));

  it('does not stop a Draw that draws no line, and the row stays grey', () => {
    expect(isOn('Draw')).toBe(true);
    expect(band()).not.toContain(EMPTY_LAYER_NAME_MESSAGE);
    expect(texts()).toContain(LAYER_ROW_OFF_SENTENCE);
  });

  it('keeps Draw on layer on when Draw has lines to draw first, so the name can be given', async () => {
    await press('Start again');
    expect(isOn('Draw')).toBe(false);
    expect(band()).toContain(EMPTY_LAYER_NAME_MESSAGE);
    expect(texts()).toContain(LAYER_ROW_SENTENCE);
  });
});
