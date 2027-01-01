/**
 * The end of a Draw on the working page (TASK-0144). The device calls of Draw are stand-ins that answer as each test says. No Supernote is needed.
 */
import React from 'react';
import {Image, Pressable, Text, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';

let mockPress: ((e: {id: number}) => void) | null = null;
const mockDevice = {
  calls: [] as string[],
  /** What the dialog answers: true the right button, false the left one, null when it threw, 'never' when it is tapped away. */
  answer: false as boolean | null | 'never',
  dialogs: [] as string[][],
  draw: {outcome: 'drawn'} as Record<string, unknown> | 'throws' | 'hangs',
  made: {outcome: 'done'} as Record<string, unknown>,
  close: 'closes' as 'closes' | 'rejects' | 'never',
  /** A run that never ended, or null. */
  unfinishedRun: null as {page: number; how: 'add' | 'update' | null} | null,
  templateHangs: false,
  /** Ends a Draw that hangs. */
  drawDone: null as ((report?: Record<string, unknown>) => void) | null,
  /** True while the time limit of a whole drawing is not to run out (TASK-0156). */
  holdLimit: false,
  /** When true, the run that never ended is still being cut; `cutDone` ends it. */
  cutting: false,
  cutDone: null as (() => void) | null,
  saves: 0,
  /** Ends a template run that hangs. */
  madeDone: null as (() => void) | null,
};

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
  const layers = [{layerId: 0, name: 'Main Layer'}, {layerId: 1, name: 'Panels'}, {layerId: -1, name: 'Background Layer'}];
  return {
    ...actual,
    setProgressListener: jest.fn(),
    whileAwake: (_ms: number, run: () => unknown) => run(),
    closeScreen: async () => {
      mockDevice.calls.push('close');
      if (mockDevice.close === 'rejects') {
        throw new Error('closePluginView');
      }
      if (mockDevice.close === 'never') {
        await new Promise(() => {});
      }
    },
    takeUnfinishedRun: async (_p: unknown, noCutLeft: () => void) => {
      if (mockDevice.cutting) {
        await new Promise<void>(done => (mockDevice.cutDone = done));
      }
      noCutLeft();
      const page = mockDevice.unfinishedRun;
      mockDevice.unfinishedRun = null;
      return page;
    },
    showScreen: async () => {
      mockDevice.calls.push('show');
      return true;
    },
    askUnfinished: async (text: string, close: string, openAgain: string) => {
      mockDevice.calls.push('dialog');
      mockDevice.dialogs.push([text, close, openAgain]);
      return mockDevice.answer === 'never' ? new Promise(() => {}) : mockDevice.answer;
    },
    readCurrentPage: async () => {
      mockDevice.calls.push('open');
      return {filePath: '/Note/a.note', page: 0, size: {width: 1920, height: 2560}};
    },
    readLassoBox: async () => null,
    saveNote: async () => {
      mockDevice.saves++;
    },
    readLayers: async () => layers,
    readOwnElements: async () => [LINE],
    readOwnList: async () => ({own: [LINE], list: [LINE]}),
    readPageElements: async () => [{ref: 0, el: LINE, points: LINE.geometry.points, white: false, order: 0, straight: true, widthPx: 6}],
    makePagePicture: async () => 'file:///page.png',
    readTemplateMap: async () => ({map: emptyGrid({width: 1920, height: 2560}), pixels: {ink: () => false}, note: null, timings: null}),
    readTemplateFacts: async () => ({items: [], noteRefusal: null}),
    drawPlan: async () => {
      mockDevice.calls.push('drawPlan');
      if (mockDevice.draw === 'hangs') {
        return new Promise(resolve => (mockDevice.drawDone = report => resolve(report ?? {outcome: 'drawn'})));
      }
      if (mockDevice.draw === 'throws') {
        throw new Error('broke');
      }
      return {blackLines: 1, whiteMarks: 0, inserted: 1, removed: 0, oldLines: 0, oldRemoved: 0, oldKept: null, recounts: [], layerName: 'Panels', layerId: 1, reloaded: true, totalMs: 1, undo: 'works', ...mockDevice.draw};
    },
    makePageTemplate: async (_p: unknown, choices: {page: string}, _l: unknown, _b: unknown) => {
      mockDevice.calls.push('makePageTemplate');
      if (mockDevice.templateHangs) {
        await new Promise<void>(resolve => (mockDevice.madeDone = resolve));
      }
      return {name: '', saved: false, page: choices.page, failedStep: null, ...mockDevice.made};
    },
  };
});

import App from '../App';
import {BUTTON_COMIC_PANELS} from '../src/buttons';
import {DRAW_ERROR_TEXT, LINES_LEFT_TEXT, NOTHING_CHANGED_TEXT, NOT_SHOWN_TEXT, NO_BACKUP_TEXT, PAGE_MOVED_ON_TEXT, PART_DONE_TEXT, unfinishedRunText, DRAW_UNDER_WAY_TEXT} from '../src/template';

const realSetTimeout = globalThis.setTimeout;
beforeAll(() => {
  // The pause before the page closes is not waited out.
  const start = realSetTimeout as unknown as (...args: unknown[]) => unknown;
  globalThis.setTimeout = ((run: () => void, ms?: number, ...rest: unknown[]) =>
    mockDevice.holdLimit && ms === 300_000 ? start(() => {}, 0) : start(run, ms && ms >= 100 ? 1 : ms, ...rest)) as unknown as typeof setTimeout;
  jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterAll(() => {
  globalThis.setTimeout = realSetTimeout;
});

let tree: TestRenderer.ReactTestRenderer;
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
  expect([label, !!button(label).props.disabled]).toEqual([label, false]);
  await act(async () => {
    await button(label).props.onPress();
  });
  await settle();
};
const band = () =>
  tree.root
    .findAll(n => n.props.testID === 'status-band' && typeof n.type === 'string')[0]
    .findAllByType(Text)
    .map(t => [t.props.children].flat().join(''))
    .join(' ');
const reopen = async () => {
  act(() => mockPress!({id: BUTTON_COMIC_PANELS}));
  await settle();
};
const open = async (mode: 'Layer' | 'Template') => {
  act(() => {
    tree = TestRenderer.create(<App />);
  });
  await reopen();
  for (const area of tree.root.findAllByType(View).filter(v => v.props.onLayout && v.props.style?.alignItems === 'center')) {
    act(() => area.props.onLayout({nativeEvent: {layout: {width: 960, height: 1280}}}));
  }
  const img = tree.root.findAllByType(Image)[0];
  if (img?.props.onLoad) {
    act(() => img.props.onLoad());
  }
  await press(mode);
};
/** A Draw that has something to do: with "Layer" it takes the line away, with "Template" it moves the layer under the drawing. */
const draw = async (mode: 'Layer' | 'Template') => {
  await open(mode);
  if (mode === 'Layer') {
    await press('Start again');
  }
  mockDevice.calls = [];
  await press('Draw');
};
beforeEach(() => {
  Object.assign(mockDevice, {calls: [], answer: false, dialogs: [], draw: {outcome: 'drawn'}, made: {outcome: 'done'}, close: 'closes', unfinishedRun: null, templateHangs: false, drawDone: null, holdLimit: false, madeDone: null, cutting: false, cutDone: null, saves: 0});
});
afterEach(() => act(() => tree.unmount()));

describe('TASK-0194 a write to the note file that broke off is cut off before the note is saved', () => {
  it('saves the note only when the cut of the opening has ended', async () => {
    mockDevice.cutting = true;
    act(() => {
      tree = TestRenderer.create(<App />);
    });
    await reopen();
    expect(mockDevice.saves).toBe(0);
    mockDevice.cutting = false;
    await act(async () => mockDevice.cutDone!());
    await settle();
    expect(mockDevice.saves).toBe(1);
  });
});

describe('TASK-0144 a dialog says when Draw did not finish', () => {
  it.each(['Layer', 'Template'] as const)('after a good Draw with "%s" the screen closes and no dialog shows', async mode => {
    await draw(mode);
    expect(mockDevice.calls).toContain('close');
    expect(mockDevice.dialogs).toEqual([]);
  });

  it('shows one dialog after the screen closed, with "Close" at the left; "Close" does nothing more', async () => {
    mockDevice.draw = {outcome: 'changed'};
    await draw('Layer');
    expect(mockDevice.calls).toEqual(['drawPlan', 'close', 'dialog']);
    expect(mockDevice.dialogs).toEqual([[PAGE_MOVED_ON_TEXT, 'Close', 'Open again']]);
    await reopen();
    expect(band()).not.toContain(PAGE_MOVED_ON_TEXT);
  });

  it('"Open again" shows the screen and reads the page anew, as a press on the button does', async () => {
    mockDevice.draw = {outcome: 'changed'};
    mockDevice.answer = true;
    await draw('Layer');
    expect(mockDevice.calls).toEqual(['drawPlan', 'close', 'dialog', 'show', 'open']);
  });

  it.each([
    ['the dialog threw', null],
    ['the dialog was never answered', 'never'],
  ] as const)('when %s, the next opening says it once in the band, and the plugin goes on working', async (_how, answer) => {
    mockDevice.draw = {outcome: 'changed'};
    mockDevice.answer = answer;
    await draw('Layer');
    await reopen();
    expect(band()).toContain(PAGE_MOVED_ON_TEXT);
    await reopen();
    expect(band()).not.toContain(PAGE_MOVED_ON_TEXT);
  });

  it('a Draw that threw says so', async () => {
    mockDevice.draw = 'throws';
    await draw('Layer');
    expect(mockDevice.dialogs.map(d => d[0])).toEqual([DRAW_ERROR_TEXT]);
  });

  it.each([
    ['the new background does not show', {outcome: 'not-shown', page: 'update'}, NOT_SHOWN_TEXT],
    ['lines stayed on the page', {outcome: 'lines-left', page: 'update'}, LINES_LEFT_TEXT],
    ['the note could not be backed up', {outcome: 'no-backup', page: 'update'}, NO_BACKUP_TEXT],
    ['nothing changed', {outcome: 'not-changed', page: 'update'}, NOTHING_CHANGED_TEXT],
  ])('with "Template", when %s', async (_how, made, text) => {
    mockDevice.made = made;
    await draw('Template');
    expect(mockDevice.dialogs.map(d => d[0])).toEqual([text]);
  });
});

describe('review of 2026-12-28: the end of a Draw', () => {
  describe.each(['Layer', 'Template'] as const)('6: with "%s", when the screen does not close', mode => {
    it.each(['rejects', 'never'] as const)('closePluginView %s: the dialog still shows and Draw is not left busy', async how => {
      mockDevice.close = how;
      mockDevice.draw = {outcome: 'changed'};
      mockDevice.made = {outcome: 'not-changed'};
      await draw(mode);
      await settle();
      expect(mockDevice.dialogs).toHaveLength(1);
      expect(band()).not.toContain('Drawing');
    });
  });

  it('8: a new Draw clears the words kept from an earlier one', async () => {
    mockDevice.draw = {outcome: 'changed'};
    mockDevice.answer = null;
    await draw('Layer');
    act(() => tree.unmount());
    // The next Draw is good, before any opening has shown the words.
    mockDevice.draw = {outcome: 'drawn'};
    await draw('Layer');
    await reopen();
    expect(band()).not.toContain(PAGE_MOVED_ON_TEXT);
  });

  it('5: the next opening says once that the last Draw did not finish, and names the page', async () => {
    mockDevice.unfinishedRun = {page: 1, how: 'update'};
    await open('Layer');
    expect(band()).toContain(unfinishedRunText({page: 1, how: 'update'}));
    await reopen();
    expect(band()).not.toContain(unfinishedRunText({page: 1, how: 'update'}));
  });

  // TASK-0197: with "Template" no line is drawn, so only "Layer" has a drawing that can hang.
  it.each(['Layer'] as const)('second review 5: with "%s", a drawing that never answers frees the screen, says it may have done a part, and no other Draw starts until it ends', async mode => {
    mockDevice.draw = 'hangs';
    await open(mode);
    await press('Start again');
    mockDevice.calls = [];
    await press('Draw');
    await settle();
    expect(mockDevice.calls).toEqual(['drawPlan', 'close', 'dialog']);
    expect(mockDevice.dialogs.map(d => d[0])).toEqual([PART_DONE_TEXT]);
    act(() => tree.unmount());
    mockDevice.calls = [];
    await open(mode);
    await press('Start again');
    await press('Draw');
    expect(mockDevice.calls).not.toContain('drawPlan');
    expect(band()).toContain(DRAW_UNDER_WAY_TEXT);
    await act(async () => mockDevice.drawDone!());
    await settle();
    mockDevice.draw = {outcome: 'drawn'};
    await press('Draw');
    expect(mockDevice.calls).toContain('drawPlan');
  });

  it('5: a screen mounted anew does not start a second run while one is under way', async () => {
    mockDevice.holdLimit = true;
    mockDevice.templateHangs = true;
    await open('Template');
    mockDevice.calls = [];
    // Not awaited: this Draw never ends.
    await act(async () => {
      button('Draw').props.onPress();
    });
    await settle();
    expect(mockDevice.calls).toContain('makePageTemplate');
    act(() => tree.unmount());
    await open('Template');
    mockDevice.calls = [];
    await press('Draw');
    expect(mockDevice.calls).not.toContain('makePageTemplate');
    expect(mockDevice.calls).not.toContain('drawPlan');
    expect(band()).toContain(DRAW_UNDER_WAY_TEXT);
    // The run ends, so the lock of Draw is free for the tests below.
    await act(async () => mockDevice.madeDone!());
    await settle();
  });
});

describe('TASK-0156 the plugin opened again while a Draw still waits', () => {
  const cancel = () => button('Cancel');
  /** Draw, without waiting for its end: this one stands still. */
  const startDraw = async (mode: 'Layer' | 'Template') => {
    await open(mode);
    if (mode === 'Layer') {
      await press('Start again');
    }
    mockDevice.calls = [];
    await act(async () => {
      button('Draw').props.onPress();
    });
    await settle();
  };
  /** A Draw that stands still, and a press on the plugin's button meanwhile. */
  const waiting = async (mode: 'Layer' | 'Template') => {
    mockDevice.holdLimit = true;
    if (mode === 'Layer') {
      mockDevice.draw = 'hangs';
    } else {
      mockDevice.templateHangs = true;
    }
    await startDraw(mode);
    mockDevice.calls = [];
    await reopen();
  };
  const goOn = async (mode: 'Layer' | 'Template') => {
    await act(async () => (mode === 'Layer' ? mockDevice.drawDone!() : mockDevice.madeDone!()));
    await settle();
    await settle();
  };

  it.each(['Layer', 'Template'] as const)('with "%s" says that the last Draw is under way, and Cancel works', async mode => {
    await waiting(mode);
    expect(band()).toContain(DRAW_UNDER_WAY_TEXT);
    expect(!!cancel().props.disabled).toBe(false);
    expect(!!button('Draw').props.disabled).toBe(true);
    // Nothing is read while the old Draw may still write.
    expect(mockDevice.calls).toEqual([]);
    await press('Cancel');
    expect(mockDevice.calls).toEqual(['close']);
    await goOn(mode);
  });

  it.each(['Layer', 'Template'] as const)('with "%s" the old Draw ends without closing the screen, and the page is read anew and can be used', async mode => {
    await waiting(mode);
    await goOn(mode);
    expect(mockDevice.calls).not.toContain('close');
    expect(mockDevice.calls).toContain('open');
    expect(band()).not.toContain(DRAW_UNDER_WAY_TEXT);
    expect(!!cancel().props.disabled).toBe(false);
  });

  it('says in the dialog and the band what a stopped Draw left out', async () => {
    mockDevice.holdLimit = true;
    mockDevice.draw = 'hangs';
    mockDevice.answer = 'never';
    await startDraw('Layer');
    await reopen();
    mockDevice.calls = [];
    await act(async () => mockDevice.drawDone!({outcome: 'turned', turned: 'other', removed: 0}));
    await settle();
    await settle();
    const said = 'Draw stopped because another page was open. Nothing new was drawn on the page you started on.';
    expect(mockDevice.dialogs.map(d => d[0])).toEqual([said]);
    expect(band()).toContain(said);
    expect(mockDevice.calls).not.toContain('close');
  });
});
