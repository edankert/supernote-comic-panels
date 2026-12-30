/**
 * What goes into the picture of a saved template (TASK-0122). The user ticks the page's own template, the panels and any
 * layer. "The panels" are this plugin's border lines and white marks, on any layer. A ticked layer brings the user's own
 * items on it. The picture shows what the page shows now, so a line planned to be taken away and an item a planned Clear
 * removes are left out; planned new lines are added by the device step (`savePageTemplate`). No device calls.
 */
import {findOwnLine, isGapLine} from './plan';
import {BAD_NAME_CHARS, freeTemplateName, isOwnItem, type PictureBackground, type TemplateElement} from './template';
import type {Point} from './geometry';

/** The ticks of "New Template": the page's own template, the panels, and the ids of the ticked layers. */
export type SaveTicks = {template: boolean; panels: boolean; layers: readonly number[]};

/** What a plan takes off the page: its own lines (tag and ends) and the numbers in the page a planned Clear removes. */
export type LeftOut = {
  lines: readonly {tag: string; a: Point; b: Point; white?: boolean}[];
  nums: ReadonlySet<number>;
  /** True while something is planned: the white gap lines are as the page was, so they are left out (TASK-0121). */
  whiteGaps?: boolean;
};

/**
 * The template and the panels are ticked, and no layer (the owner, 2026-12-27). After a Start again the old background is what
 * the user asked to leave, so the page's template starts unticked.
 */
export function startSaveTicks(startsAgain: boolean): SaveTicks {
  return {template: !startsAgain, panels: true, layers: []};
}

export function nothingTicked(t: SaveTicks): boolean {
  return !t.template && !t.panels && t.layers.length === 0;
}

export function saveBackground(t: SaveTicks): PictureBackground {
  return t.template ? 'page' : 'white';
}

/** True when this item of the page goes into the picture. */
export function goesInSave(el: TemplateElement, ticks: SaveTicks, leftOut: LeftOut): boolean {
  if (isOwnItem(el)) {
    return ticks.panels && !(leftOut.whiteGaps && isGapLine(el.userData)) && !leftOut.lines.some(line => findOwnLine([el as never], line) === 0);
  }
  return typeof el?.layerNum === 'number' && ticks.layers.includes(el.layerNum) && !(typeof el.numInPage === 'number' && leftOut.nums.has(el.numInPage));
}

/** What is typed in a name box, with every character a file name cannot hold taken out; `removed` says one was. */
export function typedName(text: string): {name: string; removed: boolean} {
  const name = [...text].filter(c => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127).join('').replace(BAD_NAME_CHARS, '');
  return {name, removed: name !== text};
}

/** The name "New Template" starts with: "Template 1", or the first such number no file has. */
export function newTemplateName(taken: readonly string[]): string {
  for (let n = 1; ; n++) {
    const name = 'Template ' + n;
    if (freeTemplateName(name, taken) === name) {
      return name;
    }
  }
}
