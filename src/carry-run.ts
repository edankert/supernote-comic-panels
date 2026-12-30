/**
 * "Update this page" brings the drawing to the new page with one sticker for each layer (TASK-0114). The plugin writes
 * the sticker of a layer of strokes itself, from the saved note (`sticker-file.ts`, TASK-0151). For any other layer the
 * Supernote makes it from a selection of the whole layer, so a picture comes over as it is drawn.
 * This file holds the order of those steps and gets the device passed in. It deletes nothing and writes no item.
 *
 * The note app puts the pasted ink of a file the plugin wrote in the middle of the page, but answers getLassoRect right
 * after the insert with the place the ink had on its old page (seen 2026-12-29). So the selection is moved to exactly
 * that box, and only when it is the box of the ink in the saved note.
 *
 * Every call that acts on the screen (select, save the sticker, place it, move it) is made only while the Supernote
 * shows the page meant, checked before and after. A user who turns the page or opens another note stops the run.
 */

import {PANELS_LAYER_NAME, type Layer} from './plan';
import type {Rect} from './geometry';
import {boxFitsInk, type Ink} from './sticker-file';

export interface CarryDevice {
  saveNote(): Promise<boolean>;
  layers(notePath: string, page: number): Promise<Layer[] | null>;
  /** The note and page on the screen, or null when they cannot be read. */
  openPage(): Promise<{filePath: string; page: number} | null>;
  /** Which layer of the page is open and which are hidden. */
  setLayers(notePath: string, page: number, layers: Layer[]): Promise<boolean>;
  /** Selects everything inside `rect` on the open layer of the open page. */
  lasso(rect: Rect): Promise<'selected' | 'empty' | 'refused'>;
  /** The box of the selection, or null when there is none. */
  selectionBox(): Promise<Rect | null>;
  endSelection(): Promise<boolean>;
  /** Saves the selection as a sticker file; true only when the file is there, TAP_NEEDED when the Supernote answered 904. */
  saveSticker(path: string): Promise<boolean | typeof TAP_NEEDED>;
  /** Places a sticker on the open layer of the open page, selected. A call can answer true and place nothing. */
  insertSticker(path: string): Promise<boolean>;
  /** Moves the selection into `rect`. */
  moveSelection(rect: Rect): Promise<boolean>;
  jumpToPage(page: number): Promise<boolean>;
  /** How many items the saved page holds on a layer, or null. */
  itemsOnLayer(notePath: string, page: number, layerId: number): Promise<number | null>;
  wait(ms: number): Promise<void>;
  now(): number;
}

/** How long a layer change or a page turn takes to settle. */
export const CARRY_LOAD_MS = 1000;
/** How often and how long the box of a selection is asked for: 8 s in all. */
export const BOX_ASKS = 40;
export const BOX_WAIT_MS = 200;
/** How often a page turn or a layer change is looked for, CARRY_LOAD_MS apart, before the run gives up. */
export const LOOKS = 3;

/**
 * What `saveSticker` answers when the Supernote refuses it with code 904: it saves a sticker only after a plugin's button
 * in the lasso menu was tapped since it started (TASK-0151). Also what the run says it stopped at.
 */
export const TAP_NEEDED = 'the Supernote did not save a sticker (904)';

/**
 * A sticker to place. `box` is where its selection goes. For a file the plugin wrote it is null, and `ink` says where the
 * ink lay in the saved note: the selection goes to the box answered after the insert.
 */
export type Sticker = {layerId: number; path: string; box: Rect | null; ink?: Ink; ms?: number};

/** True for a layer the plugin made for its panels, or one ticked as a panel layer. */
export function isPanelLayer(layer: Layer, panelLayers: readonly number[]): boolean {
  const name = layer.name ?? '';
  return panelLayers.includes(layer.layerId) || name === PANELS_LAYER_NAME || new RegExp('^' + PANELS_LAYER_NAME + ' [0-9]+$').test(name);
}

type Step = <T>(label: string, run: () => Promise<T>, answer?: (value: T) => string) => Promise<T>;

const TURNED = 'another page was shown';

export function carrier(dev: CarryDevice, step: Step, note: string) {
  const shows = async (page: number): Promise<boolean> => {
    const now = await dev.openPage();
    return !!now && now.filePath === note && now.page === page;
  };

  /** True when the layers of a page could not be put back as they were after the stickers were saved. */
  let leftChanged = false;
  /** When a sticker that was sent a second time was first sent: the first one may still land. */
  let resent: number | null = null;

  /** Sets the open layer and which layers are visible, and reads that back. The background layer is left out: the Supernote refuses it. */
  async function setLayers(page: number, openId: number, visible: (l: Layer) => boolean): Promise<boolean> {
    const now = await dev.layers(note, page);
    // A layer the read does not list cannot be made the open one: nothing may then go on whatever layer is open.
    if (!now || !now.some(l => l.layerId === openId)) {
      return false;
    }
    const list = now.filter(l => l.layerId >= 0).map(l => ({...l, isCurrentLayer: l.layerId === openId, isVisible: visible(l)}));
    const same = (layers: Layer[]): boolean =>
      list.every(want => {
        const is = layers.find(l => l.layerId === want.layerId);
        return !!is && !!is.isCurrentLayer === want.isCurrentLayer && (is.isVisible !== false) === want.isVisible;
      });
    if (same(now)) {
      return true;
    }
    // modifyLayers writes the file, so what is on the screen only is saved first.
    if (!(await dev.saveNote()) || !(await step('modifyLayers ' + page + ', open ' + openId, () => dev.setLayers(note, page, list)))) {
      return false;
    }
    for (let look = 1; look <= LOOKS; look++) {
      await dev.wait(CARRY_LOAD_MS);
      const after = await dev.layers(note, page);
      if (after && same(after)) {
        return true;
      }
    }
    return false;
  }

  async function boxSoon(): Promise<Rect | null> {
    for (let asks = 1; ; asks++) {
      const box = await dev.selectionBox();
      if (box || asks >= BOX_ASKS) {
        return box;
      }
      await dev.wait(BOX_WAIT_MS);
    }
  }

  /** Ends a selection, and waits until the Supernote no longer reports it. */
  async function letGo(): Promise<void> {
    await dev.endSelection();
    for (let asks = 1; asks < BOX_ASKS && (await dev.selectionBox()) !== null; asks++) {
      await dev.wait(BOX_WAIT_MS);
    }
  }

  /** Selects one layer of the open page and saves it as a sticker, tried twice. Why not, or the sticker. */
  async function saveOne(page: number, layerId: number, path: string, whole: Rect): Promise<Sticker | string> {
    for (let attempt = 1; attempt <= 2; attempt++) {
      await letGo();
      if (!(await shows(page))) {
        return TURNED;
      }
      const got = await step('lassoElements, layer ' + layerId, () => dev.lasso(whole), v => v);
      if (!(await shows(page))) {
        return TURNED;
      }
      if (got === 'empty') {
        return 'nothing was selected on layer ' + layerId;
      }
      const box = got === 'selected' ? await boxSoon() : null;
      if (box) {
        const saved = await step('saveStickerByLasso, layer ' + layerId, () => dev.saveSticker(path));
        if (!(await shows(page))) {
          return TURNED;
        }
        if (saved === TAP_NEEDED) {
          return TAP_NEEDED;
        }
        if (saved) {
          return {layerId, path, box};
        }
      }
    }
    return 'the sticker of layer ' + layerId + ' was not saved';
  }

  /**
   * One sticker for each layer in `ids` of the page on the screen, in that order. Each layer is made the open and a
   * visible one while it is copied; the layers are put back as they were however this ends. `whenAllShown` runs after
   * the last sticker with every layer shown.
   */
  async function saveStickers(page: number, ids: number[], whole: Rect, pathOf: (layerId: number) => Promise<string>, whenAllShown?: () => Promise<void>): Promise<Sticker[] | string> {
    const were = await dev.layers(note, page);
    if (!were) {
      return 'the layers could not be read';
    }
    const openWas = were.find(l => l.isCurrentLayer)?.layerId ?? 0;
    const visibleWas = (l: Layer): boolean => (were.find(o => o.layerId === l.layerId) ?? l).isVisible !== false;
    const stickers: Sticker[] = [];
    let changed = false;
    /** False once the lasso was let go after the last sticker. */
    let selected = true;
    try {
      for (const layerId of ids) {
        const from = dev.now();
        const path = await pathOf(layerId);
        if (!(await shows(page))) {
          return TURNED;
        }
        changed = true;
        if (!(await setLayers(page, layerId, l => l.layerId === layerId || visibleWas(l)))) {
          return 'layer ' + layerId + ' could not be opened';
        }
        const made = await saveOne(page, layerId, path, whole);
        if (typeof made === 'string') {
          return made;
        }
        stickers.push({...made, ms: dev.now() - from});
      }
      if (whenAllShown) {
        changed = changed || were.some(l => l.layerId >= 0 && l.isVisible === false);
        await letGo();
        selected = false;
        // When they cannot all be shown, no picture is made, and the old page then stays.
        if (await setLayers(page, openWas, () => true)) {
          await whenAllShown();
        }
      }
      return stickers;
    } finally {
      if (changed) {
        // A call that throws here must not skip the putting back.
        if (selected) {
          await letGo().catch(() => {});
        }
        let back = false;
        for (let tries = 1; tries <= LOOKS && !back; tries++) {
          back = await setLayers(page, openWas, visibleWas).catch(() => false);
        }
        if (!back) {
          leftChanged = true;
          await step('the layers of the page were not put back as they were', async () => false);
        }
      }
    }
  }

  /**
   * Places each sticker on its layer of the page `page`, where it lay. A sticker sent while the page loads is dropped
   * though the call answers true, so the box is what counts. It is sent a second time only when 8 s brought no box and
   * a read shows the layer still empty. Gives null when every sticker is placed, or why not.
   */
  async function placeStickers(page: number, stickers: Sticker[]): Promise<string | null> {
    await step('jumpToPage ' + page, () => dev.jumpToPage(page));
    // A turn can take more than a second.
    for (let look = 1; look <= LOOKS; look++) {
      await dev.wait(CARRY_LOAD_MS);
      if (await shows(page)) {
        break;
      }
    }
    /** True when a sticker was sent and gave no answer: it may still land, so nothing more is sent. */
    let unanswered = false;
    try {
      for (const sticker of stickers) {
        if (!(await shows(page))) {
          return TURNED;
        }
        if (!(await setLayers(page, sticker.layerId, () => true))) {
          return 'layer ' + sticker.layerId + ' could not be opened on the new page';
        }
        await letGo();
        let box: Rect | null = null;
        let firstSent = 0;
        for (let sent = 1; !box && sent <= 2; sent++) {
          if (sent > 1) {
            resent = resent ?? firstSent;
            const there = (await dev.saveNote()) ? await step('read the new page before the sticker is sent again', () => dev.itemsOnLayer(note, page, sticker.layerId), v => String(v)) : null;
            if (there !== 0) {
              break;
            }
          }
          if (!(await shows(page))) {
            return TURNED;
          }
          firstSent = sent === 1 ? dev.now() : firstSent;
          try {
            await step('insertSticker, layer ' + sticker.layerId, () => dev.insertSticker(sticker.path));
          } catch (e) {
            unanswered = true;
            throw e;
          }
          box = await boxSoon();
        }
        if (!box) {
          return 'the sticker of layer ' + sticker.layerId + ' did not arrive';
        }
        if (!(await shows(page))) {
          return TURNED;
        }
        // A sticker the plugin wrote goes back to the box just answered, which is its old place; see the head of the file.
        if (sticker.ink && !boxFitsInk(box, sticker.ink)) {
          return 'the selection of layer ' + sticker.layerId + ' after the insert, ' + JSON.stringify(box) + ', does not lie where its ink lay, ' + JSON.stringify(sticker.ink.box);
        }
        const to = sticker.ink ? box : sticker.box;
        if (to && !(await step('resizeLassoRect, layer ' + sticker.layerId, () => dev.moveSelection(to)))) {
          return 'the sticker of layer ' + sticker.layerId + ' was not moved to its place';
        }
        await letGo();
        if (!(await shows(page))) {
          return TURNED;
        }
      }
      return null;
    } finally {
      if (!unanswered) {
        await letGo();
      }
    }
  }

  return {shows, setLayers, saveStickers, placeStickers, layersLeftChanged: () => leftChanged, resentAt: () => resent};
}
