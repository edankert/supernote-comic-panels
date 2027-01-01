/**
 * TASK-0190: the field typed in comes above the keyboard by itself, also held sideways, where the working page has no list.
 * A stand-in Supernote; where a field lies is given by the test.
 * @format
 */
import React from 'react';
import {Dimensions, Keyboard, TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {untilDue, watchTimers} from '../testing/untilDue';
import type {ReadElement} from '../src/panels';
import {LIFT_GAP, liftFor} from '../src/KeyboardLift';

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

const WINDOWS = [[1024, 1365], [994, 1325], [749, 998], [1365, 1024], [1325, 994], [998, 749]];
const windowOf = (width: number, height: number) => {
  const win = {width, height, scale: 1, fontScale: 1};
  act(() => Dimensions.set({window: win, screen: win}));
};

let listeners: Record<string, ((e: unknown) => void)[]> = {};
beforeEach(() => {
  listeners = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, run: (e: unknown) => void) => {
    (listeners[event] ??= []).push(run);
    return {remove: () => (listeners[event] = listeners[event].filter(h => h !== run))};
  }) as never);
  jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
  act(() => tree?.unmount());
  windowOf(1024, 1365);
});
const keyboard = (height: number | null) =>
  act(() => {
    (listeners[height === null ? 'keyboardDidHide' : 'keyboardDidShow'] ?? []).forEach(run => run({endCoordinates: {height: height ?? 0}}));
  });
const root = () => tree.root.findAll(n => n.props.nativeID === 'keyboard-lift' && typeof n.type === 'string')[0];
const lift = () => 0 - root().props.style.transform[0].translateY;
/** The focused text box lies `top` down the unmoved screen; it is measured where the screen then shows it. */
const focusAt = (top: number) =>
  jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockImplementation(
    () => ({measureInWindow: (run: (x: number, y: number, w: number, h: number) => void) => run(0, top - lift(), 100, 52)}) as never,
  );

describe('how far the screen goes up', () => {
  it.each(WINDOWS)('in a window of %i x %i', (_width, height) => {
    // Under the keyboard: its foot comes just above it, and it stays on the screen.
    const top = height - 100;
    const up = liftFor(top, 52, height, 400);
    expect(top + 52 - up).toBe(height - 400 - LIFT_GAP);
    expect(top - up).toBeGreaterThanOrEqual(0);
    // In sight anyway.
    expect(liftFor(100, 52, height, 400)).toBe(0);
  });

  it('never takes the top of the field off the screen', () => {
    expect(liftFor(10, 52, 100, 90)).toBe(10);
  });
});

it.each(WINDOWS)('the screen goes up for a covered field and stands as before without the keyboard, %i x %i', async (width, height) => {
  windowOf(width, height);
  mockNote.elements = [];
  await act(async () => {
    tree = TestRenderer.create(<App />);
  });
  await open();
  const sits = height - 150;
  focusAt(sits);
  for (const page of ['working', 'set-up']) {
    if (page === 'set-up') {
      await press('Page set-up');
    }
    expect(lift()).toBe(0);
    keyboard(380);
    expect(sits + 52 - lift()).toBe(height - 380 - LIFT_GAP);
    // Told again, as when another kind of keyboard opens: the screen stays where it is.
    keyboard(380);
    expect(sits + 52 - lift()).toBe(height - 380 - LIFT_GAP);
    keyboard(null);
    expect(lift()).toBe(0);
  }
});

it('moves nothing for a field that is in sight', async () => {
  windowOf(1365, 1024);
  await act(async () => {
    tree = TestRenderer.create(<App />);
  });
  await open();
  focusAt(200);
  keyboard(380);
  expect(lift()).toBe(0);
});
