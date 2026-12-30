/**
 * TASK-0143: the settings used last, written to a small file and read back. The device is stood in.
 * @format
 */

import {NativeModules} from 'react-native';
import {DEFAULT_GAPS, DEFAULT_MARGINS} from '../src/layouts';
import {BORDER_COLOURS, BORDER_WIDTHS, SAME_AS_TEMPLATE} from '../src/plan';
import {createSettingsStore, readSettings, settingsText, type Settings} from '../src/settings';
import {readSettingsText, writeSettingsText} from '../src/supernote-settings';

jest.mock('sn-plugin-lib', () => ({PluginManager: {getPluginDirPath: jest.fn(async () => '/plugins/abc')}}));

const CHOSEN: Settings = {
  drawAs: 'lines',
  width: BORDER_WIDTHS[BORDER_WIDTHS.length - 1],
  colour: BORDER_COLOURS[2],
  gaps: {sideBySide: 20, stacked: 96},
  margins: {top: 0, left: 20, bottom: 300, right: 40},
  snap: false,
};
const START: Settings = {drawAs: 'template', width: BORDER_WIDTHS[0], colour: BORDER_COLOURS[0], gaps: DEFAULT_GAPS, margins: DEFAULT_MARGINS, snap: true};

describe('the text of the file', () => {
  it('keeps every setting and reads it back', () => {
    expect(readSettings(settingsText(CHOSEN))).toEqual(CHOSEN);
    const same: Settings = {...CHOSEN, width: SAME_AS_TEMPLATE};
    expect(readSettings(settingsText(same))).toEqual(same);
  });

  it('keeps any whole number within the limits, not only those of the old lists (TASK-0162)', () => {
    const typed: Settings = {...CHOSEN, gaps: {sideBySide: 49, stacked: 13}, margins: {top: 137, left: 1, bottom: 600, right: 301}};
    expect(readSettings(settingsText(typed))).toEqual(typed);
    expect(readSettings(JSON.stringify({gaps: {sideBySide: 97, stacked: 12.5}, margins: {top: 601, left: -1, bottom: 0.5, right: '7'}}))).toEqual({});
  });

  it.each([null, '', 'not json', '{"drawAs":', '[1]', 'null', '7'])('gives nothing, so the defaults stay, for %p', text => {
    expect(readSettings(text)).toEqual({});
  });

  it('leaves out a value that no longer exists, and keeps the others, whatever the version', () => {
    const text = JSON.stringify({version: 9, drawAs: 'picture', width: 99, colour: 5, gaps: {sideBySide: 11, stacked: 24}, margins: {top: -20, left: 'x', bottom: 40, right: 1000}, snap: 'yes'});
    expect(readSettings(text)).toEqual({gaps: {sideBySide: DEFAULT_GAPS.sideBySide, stacked: 24}, margins: {...DEFAULT_MARGINS, bottom: 40}});
  });
});

describe('the store', () => {
  const flush = () => new Promise(r => setImmediate(r));
  const make = (read: () => Promise<string | null>, write = jest.fn(async (_t: string) => {})) => {
    const now = {...START};
    const log = jest.fn();
    const store = createSettingsStore({read, write}, () => now, log);
    return {now, store, write, log};
  };

  it('reads once and hands over what the file holds', async () => {
    const read = jest.fn(async () => settingsText(CHOSEN));
    const {store} = make(read);
    const apply = jest.fn();
    await store.load(apply);
    await store.load(apply);
    expect(read).toHaveBeenCalledTimes(1);
    expect(apply.mock.calls).toEqual([[CHOSEN]]);
  });

  it('writes the settings of the moment after a change, without being waited for', async () => {
    const {now, store, write} = make(async () => null);
    now.drawAs = 'lines';
    expect(store.changed('drawAs')).toBeUndefined();
    await flush();
    expect(readSettings(write.mock.calls[0][0])).toEqual({...START, drawAs: 'lines'});
  });

  it('a change made before the file was read wins over the file, and nothing is written over the rest first', async () => {
    let answer!: (t: string) => void;
    const {now, store, write} = make(() => new Promise(r => (answer = r)));
    const apply = jest.fn(saved => Object.assign(now, saved));
    store.load(apply);
    now.snap = true;
    store.changed('snap');
    await flush();
    expect(write).not.toHaveBeenCalled();
    answer(settingsText(CHOSEN));
    await flush();
    const rest: Partial<Settings> = {...CHOSEN};
    delete rest.snap;
    expect(apply.mock.calls).toEqual([[rest]]);
    expect(readSettings(write.mock.calls[0][0])).toEqual({...CHOSEN, snap: true});
  });

  it('a read that fails changes nothing, is tried again at the next load, and never throws', async () => {
    const read = jest.fn(async (): Promise<string | null> => {
      throw new Error('no module');
    });
    const {store, log} = make(read);
    const apply = jest.fn();
    await store.load(apply);
    await store.load(apply);
    expect(read).toHaveBeenCalledTimes(2);
    expect(apply).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith('settings: not read: no module');
  });

  // TASK-0177: nothing is written over a file that was not read.
  it('a change after a read that failed leaves the file as it is when it cannot be read, and keeps the pick', async () => {
    const {store, write, log} = make(async () => {
      throw new Error('busy');
    });
    await store.load(jest.fn());
    store.changed('snap', false);
    await flush();
    await flush();
    expect(write).not.toHaveBeenCalled();
    expect(store.last().snap).toBe(false);
    expect(log).toHaveBeenCalledWith('settings: not saved: busy');
  });

  it('a change after a read that failed reads again and writes the pick over what is saved, not the defaults', async () => {
    const read = jest.fn(async (): Promise<string | null> => settingsText(CHOSEN));
    read.mockRejectedValueOnce(new Error('busy'));
    const {store, write} = make(read);
    const apply = jest.fn();
    await store.load(apply);
    store.changed('snap', true);
    await flush();
    await flush();
    expect(readSettings(write.mock.calls[0][0])).toEqual({...CHOSEN, snap: true});
    expect(store.last()).toEqual({...CHOSEN, snap: true});
    // The next opening takes up the file, without the setting picked.
    await store.load(apply);
    const rest: Partial<Settings> = {...CHOSEN};
    delete rest.snap;
    expect(apply.mock.calls).toEqual([[rest]]);
  });

  it('a write that fails is logged and the next one still runs', async () => {
    const write = jest.fn(async (_t: string) => {
      throw new Error('full');
    });
    const {store, log} = make(async () => null, write);
    store.changed('snap');
    store.changed('snap');
    await flush();
    await flush();
    expect(write).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith('settings: not saved: full');
  });
});

describe('the file in the folder of the plugin', () => {
  it('is read and written by the module of the plugin', async () => {
    const module = {read: jest.fn(async () => '{}'), write: jest.fn(async () => true)};
    NativeModules.ComicPanelsSettings = module;
    expect(await readSettingsText()).toBe('{}');
    await writeSettingsText('x');
    expect(module.read).toHaveBeenCalledWith('/plugins/abc/settings.json');
    expect(module.write).toHaveBeenCalledWith('/plugins/abc/settings.json', 'x');
  });

  it('rejects when the module is missing', async () => {
    delete NativeModules.ComicPanelsSettings;
    await expect(readSettingsText()).rejects.toThrow('ComicPanelsSettings');
    await expect(writeSettingsText('x')).rejects.toThrow('ComicPanelsSettings');
  });
});
