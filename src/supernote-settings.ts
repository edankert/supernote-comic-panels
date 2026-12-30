/**
 * The device calls for the settings used last (TASK-0143): one small file, settings.json, in the plugin's own folder, which
 * needs no permission and was seen to stay when a new version was installed over the old one. It is read and written by the
 * plugin's own Android module (SettingsModule.kt), since sn-plugin-lib has no call that writes a text. src/supernote.ts
 * exports these.
 * @format
 */

import {NativeModules} from 'react-native';
import {PluginManager} from 'sn-plugin-lib';

const SETTINGS_MODULE = 'ComicPanelsSettings';

type NativeSettings = {read: (path: string) => Promise<string | null>; write: (path: string, text: string) => Promise<unknown>};

async function settingsFile(name = 'settings.json'): Promise<{module: NativeSettings; path: string}> {
  const module = (NativeModules as Record<string, unknown>)[SETTINGS_MODULE] as NativeSettings | undefined;
  if (!module) {
    throw new Error('The module ' + SETTINGS_MODULE + ' is not there');
  }
  const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
  if (!dir) {
    throw new Error("The plugin's own folder is not known");
  }
  return {module, path: dir.replace(/\/$/, '') + '/' + name};
}

/** The text of the file, or null when there is none. */
export async function readSettingsText(): Promise<string | null> {
  const {module, path} = await settingsFile();
  return module.read(path);
}

export async function writeSettingsText(text: string): Promise<void> {
  const {module, path} = await settingsFile();
  await module.write(path, text);
}

/** A second small file beside the settings: the mark that a run is under way, and on which note and page. '' when none is. */
const RUN_MARK_FILE = 'run.json';

export async function readRunMarkText(): Promise<string | null> {
  const {module, path} = await settingsFile(RUN_MARK_FILE);
  return module.read(path);
}

export async function writeRunMarkText(text: string): Promise<void> {
  const {module, path} = await settingsFile(RUN_MARK_FILE);
  await module.write(path, text);
}
