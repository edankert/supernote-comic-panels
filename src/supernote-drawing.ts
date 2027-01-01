/**
 * The device call for the picture of the page with the user's drawing only (TASK-0199, step 5): the Supernote writes the
 * background to a file, and the plugin's Android module takes it out of the picture of the page, with this plugin's lines
 * and the user's panel borders by their areas (`DrawingPicture.kt`); the background stays in the areas of `keep`. Null when
 * that cannot be done; the page then shows the picture as it is.
 * @format
 */
import {NativeModules} from 'react-native';
import {FileUtils, PluginFileAPI, PluginManager} from 'sn-plugin-lib';
import type {Point} from './geometry';
import {LOG_PREFIX} from './plan';

type Module = {drawingPicture?: (page: string, back: string, out: string, erase: number[][], keep: number[][]) => Promise<boolean>};

const rows = (polygons: Point[][]) => polygons.map(poly => poly.flatMap(p => [p.x, p.y]));

/** The last picture written, deleted when the next one is made. */
let last: string | null = null;

const drop = async (path: string): Promise<void> => {
  try {
    await FileUtils.deleteFile(path);
  } catch {
    // a leftover picture is small
  }
};

export async function makeDrawingPicture(
  page: {filePath: string; page: number},
  pictureUri: string,
  background: boolean,
  erase: Point[][],
  keep: Point[][] = [],
): Promise<string | null> {
  const mod = (NativeModules as Record<string, unknown>).ComicPanelsTemplateDecoder as Module | undefined;
  if (!mod?.drawingPicture) {
    return null;
  }
  const started = Date.now();
  let back = '';
  try {
    const dir = (await PluginManager.getPluginDirPath()) as string | null | undefined;
    if (!dir) {
      return null;
    }
    const folder = dir.endsWith('/') ? dir : dir + '/';
    if (background) {
      back = folder + 'drawing-back-' + started + '.png';
      const made = (await PluginFileAPI.generateNoteTemplatePng(page.filePath, page.page, back)) as {success?: boolean; result?: unknown} | null;
      if (!made?.success || made.result === false) {
        console.log(LOG_PREFIX + ' drawing picture: the background could not be written');
        return null;
      }
    }
    const out = folder + 'drawing-' + started + '.png';
    await mod.drawingPicture(pictureUri.replace(/^file:\/\//, ''), back, out, rows(erase), rows(keep));
    if (last) {
      await drop(last);
    }
    last = out;
    console.log(LOG_PREFIX + ' drawing picture: ' + (Date.now() - started) + ' ms');
    return 'file://' + out;
  } catch (e) {
    console.log(LOG_PREFIX + ' drawing picture: ' + (e instanceof Error ? e.message : String(e)));
    return null;
  } finally {
    if (back) {
      await drop(back);
    }
  }
}
