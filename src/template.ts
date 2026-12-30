/**
 * The rules of "Draw as: Template" (FEAT-0007, TASK-0046): which items go into the template picture, which come back on
 * the page after "Update this page", when "Update this page" is not offered and why, the template's name, which choices
 * go together, the warning about borders under 4 px, and every sentence these show. Pure functions with no device calls,
 * so they are unit-tested (__tests__/template.test.ts). The device steps that use them live in supernote.ts.
 */
import {tagMarkOf} from './panels';
import {TEMPLATE_WALL_MIN_THICKNESS_PX, PEN_UNITS_PER_PX} from './pixels';
import {
  BACKGROUND_LAYER_ID,
  WHITE_PEN,
  afterDrawPlanMessage,
  layerNotAtBottomLine,
  isGapLine,
  isOwnMark,
  isWhiteMarkPart,
  landingProblem,
  readTag,
  runsAlong,
  turnedLine,
  type BorderLine,
  type DrawPlanReport,
  type Layer,
} from './plan';
import {startsAgain, type Plan} from './requests';

// ---- What the page holds --------------------------------------------------------------------------------------------

/** The element type numbers of the SDK (Element.TYPE_* in sn-plugin-lib 0.2.5). */
export const ELEMENT_TYPES = {
  stroke: 0,
  heading: 100,
  picture: 200,
  text: 500,
  quoteText: 501,
  digestText: 502,
  link: 600,
  line: 700,
  star: 800,
} as const;

/**
 * Whether "Update this page" removes the old page once the new one is checked. It was false while the copy was made
 * with insertElements (the owner, 2026-12-27: "for now let's do that but I think we should turn this off before the
 * release."). With `false` the old page stays beside the new one and the user deletes it.
 */
export const REMOVE_OLD_PAGE_AFTER_UPDATE: boolean = true;

/** The layers a plugin can write items onto: Main Layer (0) and the three extra layers. The SDK refuses any other number. */
export const COPY_LAYER_IDS = [0, 1, 2, 3];

/** Main Layer. Every page has it and it cannot be removed, so it is never offered for removal. */
export const MAIN_LAYER_ID = 0;

/**
 * One item of the page as the device step reads it. The two counts are read with the item's accessors, since the device
 * gives them only that way: pointCount from `stroke.points.size()`, contourCount from `contoursSrc.size()`. The library
 * answers -1 for an empty list. They are needed for pen strokes only (type 0).
 */
export type TemplateElement = {
  type?: number;
  numInPage?: number;
  layerNum?: number;
  userData?: unknown;
  thickness?: number;
  geometry?: {penWidth?: number; penColor?: number} | null;
  stroke?: {penColor?: number} | null;
  pointCount?: number | null;
  contourCount?: number | null;
};

/** True for an item this plugin drew: a border line or a white mark, both tagged `cp` and digits. */
export function isOwnItem(el: TemplateElement): boolean {
  const tag = readTag(el?.userData);
  return !!tag && isOwnMark(tag.mark);
}

/** The Panel layers that can hold items: the ticks of the main page without the Background Layer. */
function itemLayers(panelLayers: readonly number[]): Set<number> {
  return new Set(panelLayers.filter(id => id !== BACKGROUND_LAYER_ID && COPY_LAYER_IDS.includes(id)));
}

/**
 * True for an item that goes into the template picture: one of this plugin's lines or white marks on a Panel layer. Nothing
 * of the user's drawing does, a stroke they partly erased neither: the sticker carries it, so it stays on its layer and
 * can still be erased (TASK-0114).
 */
export function goesInPicture(el: TemplateElement, panelLayers: readonly number[]): boolean {
  return !isGapLine(el?.userData) && isOwnItem(el) && typeof el?.layerNum === 'number' && itemLayers(panelLayers).has(el.layerNum);
}

// ---- The copy of the note the picture is made from ------------------------------------------------------------------

/**
 * What to empty in the copy of the note before the picture is made, so the picture holds the page's background and this
 * plugin's lines and white marks on the Panel layers, and nothing else. `clearLayerIds`: layers that keep nothing, to be
 * emptied whole (`clearLayerElements`). `deleteNums`: the numbers of the other items on layers that keep some, ascending.
 * `kept`: how many items stay in the picture. `unreadable`: items with no number or no layer, which cannot be taken out
 * one by one; the picture would show them, so the device step makes no template while it is above 0.
 */
export type PictureCopyPlan = {clearLayerIds: number[]; deleteNums: number[]; kept: number; unreadable: number};

export function pictureCopyPlan(
  elements: TemplateElement[],
  layers: Layer[],
  panelLayers: readonly number[],
  /** Which items go into the picture; a saved template picks its own (TASK-0122). */
  goes: (el: TemplateElement) => boolean = el => goesInPicture(el, panelLayers),
): PictureCopyPlan {
  const keepsSome = new Set<number>();
  for (const el of elements) {
    if (goes(el)) {
      keepsSome.add(el.layerNum as number);
    }
  }
  const layerIds = new Set<number>(layers.map(l => l.layerId).filter(id => COPY_LAYER_IDS.includes(id)));
  elements.forEach(el => typeof el?.layerNum === 'number' && COPY_LAYER_IDS.includes(el.layerNum) && layerIds.add(el.layerNum));
  const deleteNums: number[] = [];
  let kept = 0;
  let unreadable = 0;
  for (const el of elements) {
    if (goes(el)) {
      kept += 1;
    } else if (typeof el?.layerNum !== 'number' || !COPY_LAYER_IDS.includes(el.layerNum)) {
      unreadable += 1;
    } else if (keepsSome.has(el.layerNum)) {
      if (typeof el.numInPage === 'number') {
        deleteNums.push(el.numInPage);
      } else {
        unreadable += 1;
      }
    }
  }
  const clearLayerIds = [...layerIds].filter(id => !keepsSome.has(id)).sort((a, b) => a - b);
  return {clearLayerIds, deleteNums: [...new Set(deleteNums)].sort((a, b) => a - b), kept, unreadable};
}

// ---- The background of the picture ----------------------------------------------------------------------------------

/**
 * What lies behind this plugin's lines in the picture. 'page': the page's present background. 'white': nothing, so the
 * old background is left out, a ruled or decorated one too (TASK-0063).
 */
export type PictureBackground = 'page' | 'white';

/** The Supernote's own white template, by the name insertNotePage takes (REF-0011, "Only the full path works"). */
export const WHITE_TEMPLATE = 'style_white';

/** White while the plan holds a Start again; the page's background otherwise, also after Start again was undone. */
export function pictureBackground(plan: Plan | null | undefined): PictureBackground {
  return startsAgain(plan) ? 'white' : 'page';
}

// ---- What comes back after "Update this page" -----------------------------------------------------------------------

/** One layer of the new page: its number and name, the items it gets back (their numbers on the old page) and how many. */
export type LayerBack = {layerId: number; name: string; nums: number[]; count: number};

/**
 * What the new page gets back, layer by layer, in the order of the layer numbers. Every item comes back except what is
 * in the picture now (`goesInPicture`): this plugin's lines and white marks on the Panel
 * layers, and the user's own lines that are panel borders (`goes`, TASK-0130). This plugin's lines on a layer that
 * is not a Panel layer are not in the picture, so they come back. Each layer of the page is listed, also one that gets
 * nothing back. `count` is what the read-back of the new page must find on that layer. `empty` names the layers that
 * held items before and get none back, except Main Layer, which cannot be removed; the main page offers to remove them.
 */
export function comeBack(
  elements: TemplateElement[],
  layers: Layer[],
  panelLayers: readonly number[],
  /** Which items go into the picture, so are not copied: the run adds the user's panel borders (TASK-0130). */
  goes: (el: TemplateElement) => boolean = el => goesInPicture(el, panelLayers),
): {layers: LayerBack[]; total: number; empty: LayerBack[]} {
  const byId = new Map<number, LayerBack>();
  const held = new Set<number>();
  const nameOf = (id: number) => layers.find(l => l.layerId === id)?.name ?? (id === MAIN_LAYER_ID ? 'Main Layer' : `Layer ${id}`);
  const entry = (id: number): LayerBack => {
    let e = byId.get(id);
    if (!e) {
      e = {layerId: id, name: nameOf(id), nums: [], count: 0};
      byId.set(id, e);
    }
    return e;
  };
  layers.filter(l => COPY_LAYER_IDS.includes(l.layerId)).forEach(l => entry(l.layerId));
  for (const el of elements) {
    if (typeof el?.layerNum !== 'number' || !COPY_LAYER_IDS.includes(el.layerNum)) {
      continue;
    }
    held.add(el.layerNum);
    const e = entry(el.layerNum);
    // A white gap line is neither in the picture nor copied: with "Template" there are no white gaps (TASK-0121).
    if (!goes(el) && !isGapLine(el.userData)) {
      e.count += 1;
      if (typeof el.numInPage === 'number') {
        e.nums.push(el.numInPage);
      }
    }
  }
  const list = [...byId.values()].sort((a, b) => a.layerId - b.layerId);
  list.forEach(e => e.nums.sort((a, b) => a - b));
  const empty = list.filter(e => e.count === 0 && held.has(e.layerId) && e.layerId !== MAIN_LAYER_ID);
  return {layers: list, total: list.reduce((n, e) => n + e.count, 0), empty};
}

/** A layer whose read-back count differs from the count it should have. */
export type CountDiffers = {layerId: number; name: string; expected: number; found: number};

/**
 * The layers of the new page whose read-back count differs from `comeBack`'s count; empty when every count matches,
 * and only then may the old page be removed. `found` maps a layer number to the count read back; a layer missing from
 * it counts 0.
 */
export function countsDiffer(expected: LayerBack[], found: ReadonlyMap<number, number> | Record<number, number>): CountDiffers[] {
  const get = (id: number): number => (found instanceof Map ? found.get(id) : (found as Record<number, number>)[id]) ?? 0;
  return expected.filter(e => get(e.layerId) !== e.count).map(e => ({layerId: e.layerId, name: e.name, expected: e.count, found: get(e.layerId)}));
}

// ---- When "Update this page" is not offered -------------------------------------------------------------------------

/** What on the page stops "Update this page", with how many of each. */
export type UpdateBlockers = {
  /** Quote and digest texts (types 501 and 502): a copy of them was not measured. */
  quotes: number;
  /** Items of a type the plugin does not know, or with no layer it can write to. */
  unknown: number;
};

/**
 * True for a pen stroke the user partly erased: its points list is empty and its outline is not (RISK-0006). A copy of
 * such a stroke, written with an insert call, is stored but not drawn; a sticker carries it.
 */
export function isPartlyErased(el: TemplateElement): boolean {
  return el?.type === ELEMENT_TYPES.stroke && typeof el.pointCount === 'number' && el.pointCount <= 0 && typeof el.contourCount === 'number' && el.contourCount > 0;
}

/** The kinds that are copied as they are (REF-0011, "What a copy keeps"): heading, link, text box and star. */
const COPIED_TYPES: number[] = [ELEMENT_TYPES.heading, ELEMENT_TYPES.link, ELEMENT_TYPES.text, ELEMENT_TYPES.star];

/**
 * Counts what stops "Update this page" on the page: quote and digest texts, and items of an unknown type or on a layer
 * the plugin cannot write to. A pen stroke whose two counts were not read, or that has neither points nor an outline,
 * counts as unknown. Pictures and partly erased strokes come over with a sticker (TASK-0114). Key words do not stop it:
 * they are warned of before Draw (`keyWordsWarning`). What goes into the picture is not copied, so it stops nothing.
 */
export function updateBlockers(elements: TemplateElement[], panelLayers: readonly number[]): UpdateBlockers {
  const out: UpdateBlockers = {quotes: 0, unknown: 0};
  for (const el of elements) {
    const type = el?.type;
    const writable = typeof el?.layerNum === 'number' && COPY_LAYER_IDS.includes(el.layerNum);
    if (type === ELEMENT_TYPES.quoteText || type === ELEMENT_TYPES.digestText) {
      out.quotes += 1;
    } else if (type === ELEMENT_TYPES.picture) {
      out.unknown += writable ? 0 : 1;
    } else if (type === ELEMENT_TYPES.stroke || type === ELEMENT_TYPES.line) {
      if (goesInPicture(el, panelLayers)) {
        continue;
      }
      if (!writable) {
        out.unknown += 1;
      } else if (type === ELEMENT_TYPES.stroke && !isPartlyErased(el) && (typeof el.pointCount !== 'number' || el.pointCount <= 0)) {
        out.unknown += 1;
      }
    } else if (typeof type !== 'number' || !COPIED_TYPES.includes(type) || !writable) {
      out.unknown += 1;
    }
  }
  return out;
}

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : `${n} ${many}`);

/** "a, b and c". */
function listWords(parts: string[]): string {
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/**
 * What the user can do by hand on a page the plugin does not update (TASK-0112; the owner, 2026-12-27). The lines Draw puts
 * on the page stay on top of the same lines in the background, and Start again takes them off.
 */
export const MANUAL_OPTION =
  "Instead, tap Templates, and save this page as a template. Then set it on this page with the Supernote's own page template setting. Your drawing stays as it is. To take drawn panel lines off the page afterwards, tap Start again, then Draw.";

/**
 * Why "Update this page" is not offered and what to do instead, as the sentences the main page shows, or null when it is
 * offered. For example "This page cannot be updated automatically: it has a quote or digest text. Instead, …".
 */
export function updateRefusal(blockers: UpdateBlockers): string | null {
  const parts = blockerParts(blockers);
  return parts === '' ? null : `This page cannot be updated automatically: it has ${parts}. ${MANUAL_OPTION}`;
}

/** What on the page stops "Update this page", as words, or '' when nothing does. */
function blockerParts(blockers: UpdateBlockers): string {
  return listWords(
    [
      blockers.quotes > 0 ? plural(blockers.quotes, 'a quote or digest text', 'quote or digest texts') : '',
      blockers.unknown > 0 ? plural(blockers.unknown, 'an item Comic Panels cannot copy', 'items Comic Panels cannot copy') : '',
    ].filter(Boolean),
  );
}

/**
 * The same in the band of the working page, which has room for a few lines only (TASK-0154): why, and what to do
 * instead. It shows only when Draw makes no template, with `LINES_ONLY_MESSAGE` behind it; with "Add an empty page" the
 * refusal changes nothing Draw does. Page set-up says it in full (`updateRefusal`).
 */
export function bandRefusal(blockers: UpdateBlockers): string {
  const parts = blockerParts(blockers);
  return parts === '' ? '' : `This page cannot be updated: it has ${parts}. Save it under Templates instead.`;
}

// ---- What the band warns of before "Update this page" ----------------------------------------------------------------

/** The warning for the key words that go with the old page, or '' when there are none (TASK-0114; the owner, 2026-12-28). */
export function keyWordsWarning(count: number): string {
  if (!(count > 0)) {
    return '';
  }
  return count === 1 ? '1 key word will be lost: the Supernote cannot copy it.' : `${count} key words will be lost: the Supernote cannot copy them.`;
}

/** "Update this page" takes the old page away, which undo cannot take back (TASK-0113). */
export const TEMPLATE_PAGE_REPLACED = 'Draw replaces this page.';
export const TEMPLATE_PAGE_REPLACED_WARNING = `${TEMPLATE_PAGE_REPLACED} Undo cannot take it back.`;

// ---- What the dialog says when Draw did not finish (TASK-0144) ------------------------------------------------------

export const UNFINISHED_CLOSE = 'Close';
export const UNFINISHED_OPEN_AGAIN = 'Open again';
export const NOTHING_CHANGED_TEXT = 'Draw did not finish. This page is as it was. Open again to try once more.';
/** When the Supernote would not save a sticker: what the user does about it, in two sentences (TASK-0151). */
export const TAP_NEEDED_TEXT = "Draw did not finish and added no page. Lasso something, tap a plugin's button in the lasso menu once, and draw again.";
/** The same after a Draw that had drawn the planned lines first. Another Draw makes the template from them. */
export const TAP_NEEDED_LINES_TEXT = "The lines are drawn, but the page got no template. Lasso something, tap a plugin's button in the lasso menu once, and draw again.";
export const PAGE_MOVED_ON_TEXT = 'The page changed meanwhile. Draw changed nothing. Open again to try once more.';
export const KEY_WORDS_CHANGED_TEXT = 'The key words are not as the warning said. Draw changed nothing. Open again to see the count.';
export const LINES_ONLY_DONE_TEXT = 'The lines are drawn, but no template was made. Open again to try once more.';
export const DRAW_ERROR_TEXT = 'Draw stopped with an error. It may have done only a part. Check this page.';
export const UNDO_LINES_TEXT = 'The new lines did not go in, and old ones are gone. Tap undo on this page.';
export const REMOVED_NOT_DRAWN_TEXT = 'Drawing was removed, but no lines were drawn. Check this page.';
export const OLD_LINES_STAYED_TEXT = 'Draw did only a part. Some old lines are still here. Check this page.';
export const WRONG_LAYER_TEXT = 'The new lines may be on another layer. Tap undo on this page to take them away.';
export const PART_DONE_TEXT = 'Draw did only a part. Check this page before you go on.';
export const PANELS_MISPLACED_TEXT = 'The new panel lines are not in their place. Tap undo on this page until they are gone.';
export const LAYER_NOT_MOVED_TEXT = 'The lines are drawn, but their layer did not move. Move it in the list of layers.';
export const PAGE_UNKNOWN_TEXT = 'Draw did not finish. Keep every page with your drawing until you have compared them.';
export const EXTRA_PAGE_TEXT = 'Draw did not finish, and an added page may be left. Compare it before you delete a page.';
export const ADDED_PAGE_MAYBE_TEXT = 'Draw did not finish. A page may have been added after this one. Look before you delete a page.';
export const LAYERS_LEFT_TEXT = 'Draw did not finish. Some layers of this page may still be hidden. Check the list of layers.';
export const MAY_HOLD_PART_TEXT = 'The new page may hold only a part.';
export const CHECK_LAYERS_TEXT = 'Check the layers of the old page too.';
export const DRAW_UNDER_WAY_TEXT = 'The last Draw is still under way. Wait a moment.';
/** For the band, once, when the plugin opens and finds that a Draw never ended. `page` counts from 1. */
export const unfinishedRunText = (page: number): string => `The last Draw did not finish. Compare page ${page} and page ${page + 1} before you delete anything.`;

/** Both pages stayed: `old` and `added` as the user counts them; `added` is null when no read showed the added page. */
export function bothPagesText(old: number, added: number | null): string {
  return added === null ? PAGE_UNKNOWN_TEXT : `Page ${old} was not replaced, and page ${added} is new. Keep page ${old} until you have compared them.`;
}

/** What the dialog says when the next Draw of this page copies its headings and links by the lasso (TASK-0151). */
export const ANOTHER_WAY_TEXT = 'This page was kept as it was. Draw again, and your headings and links are copied another way.';
/** The same after a Draw that had drawn the planned lines first. */
export const ANOTHER_WAY_LINES_TEXT = 'The lines are drawn, and this page was kept without a template. Draw again, and your headings and links are copied another way.';

/** What the dialog says when a heading or link lies on a line that goes into the template (TASK-0151). */
export const ON_PICTURE_LINE_TEXT = 'This page was kept as it was. A heading or link lies on a line that goes into the template.';
/** The same after a Draw that had drawn the planned lines first. */
export const ON_PICTURE_LINE_LINES_TEXT = 'The lines are drawn, and this page was kept without a template. A heading or link lies on a line that goes into it.';

/** What the dialog says after a template run, or null when it did what the band promised. */
export function templateUnfinished(made: TemplateReport, opts: {oldPage: number; drewLines: boolean}): string | null {
  const said = unfinishedText(made, opts);
  if (said === null || !made.layersNotPutBack) {
    return said;
  }
  // "This page is as it was" would not be true.
  return said === NOTHING_CHANGED_TEXT || said === PAGE_MOVED_ON_TEXT ? LAYERS_LEFT_TEXT : said + ' ' + CHECK_LAYERS_TEXT;
}

function unfinishedText(made: TemplateReport, opts: {oldPage: number; drewLines: boolean}): string | null {
  if (made.outcome === 'done') {
    return null;
  }
  if (made.outcome === 'removal-unknown' || made.afterRemoval) {
    return PAGE_UNKNOWN_TEXT;
  }
  if (made.outcome === 'old-not-removed' || made.newPageLeft) {
    const both = made.page === 'update' ? bothPagesText(opts.oldPage, made.pageNumber ?? null) : EXTRA_PAGE_TEXT;
    return made.mayHoldPart ? both + ' ' + MAY_HOLD_PART_TEXT : both;
  }
  if (made.failedStep?.startsWith('key words')) {
    return KEY_WORDS_CHANGED_TEXT;
  }
  if (made.pageMayBeAdded) {
    return ADDED_PAGE_MAYBE_TEXT;
  }
  // Before the sentence about drawn lines: without the tap a next Draw fails the same way.
  if (made.tapNeeded) {
    return opts.drewLines ? TAP_NEEDED_LINES_TEXT : TAP_NEEDED_TEXT;
  }
  if (made.onPictureLine) {
    return opts.drewLines ? ON_PICTURE_LINE_LINES_TEXT : ON_PICTURE_LINE_TEXT;
  }
  if (made.tryAnotherWay && made.outcome === 'not-copied') {
    return opts.drewLines ? ANOTHER_WAY_LINES_TEXT : ANOTHER_WAY_TEXT;
  }
  if (opts.drewLines) {
    return LINES_ONLY_DONE_TEXT;
  }
  return made.outcome === 'page-changed' ? PAGE_MOVED_ON_TEXT : NOTHING_CHANGED_TEXT;
}

/** What the dialog says after a Draw of lines, or null when it did what the band promised. */
export function drawUnfinished(report: DrawPlanReport): string | null {
  switch (report.outcome) {
    case 'nothing':
      return null;
    case 'changed':
    case 'moved':
      return PAGE_MOVED_ON_TEXT;
    case 'not-removed':
      return OLD_LINES_STAYED_TEXT;
    case 'turned':
      return turnedLine(report);
    case 'not-drawn':
      if (report.redrawn || report.oldRemoved > 0) {
        return UNDO_LINES_TEXT;
      }
      return report.removed > 0 ? REMOVED_NOT_DRAWN_TEXT : NOTHING_CHANGED_TEXT;
    default:
      if (report.undo === 'lost' || report.linesMissing) {
        return PART_DONE_TEXT;
      }
      if (landingProblem(report)) {
        return WRONG_LAYER_TEXT;
      }
      if (report.misplaced) {
        return PANELS_MISPLACED_TEXT;
      }
      if (report.oldKept !== null) {
        return OLD_LINES_STAYED_TEXT;
      }
      return report.onTop === 'failed' || report.onBottom === 'failed' ? LAYER_NOT_MOVED_TEXT : null;
  }
}

// ---- The template's name and where its picture goes -----------------------------------------------------------------

/** The folder the template pictures go in when Save as template is Yes. The Supernote lists every picture in MyStyle. */
export const TEMPLATE_FOLDER = '/storage/emulated/0/MyStyle/Comic Panels';
/** The folder as the user knows it, for the sentences. */
export const TEMPLATE_FOLDER_SHOWN = 'MyStyle/Comic Panels';
/** The one picture in the plugin's own folder when Save as template is No. Each run writes over it (REF-0011). */
export const PLUGIN_TEMPLATE_FILE = 'template.png';
/** The name when nothing is left of the note's name. */
export const FALLBACK_TEMPLATE_NAME = 'Comic Panels';

/** Characters a file name cannot hold, besides control characters: slashes and : * ? " < > |. */
export const BAD_NAME_CHARS = /[\\/:*?"<>|]/g;

/** The text with every character a file name cannot hold made "-": those of BAD_NAME_CHARS and control characters. */
function fileSafe(text: string): string {
  const noControl = [...text].map(c => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 ? '-' : c)).join('');
  return noControl.replace(BAD_NAME_CHARS, '-');
}

/** A name as a file name can hold it: each character it cannot hold becomes "-", ".png" at the end goes, spaces at the ends go. */
export function cleanTemplateName(name: string): string {
  const clean = fileSafe(String(name ?? ''))
    .trim()
    .replace(/\.png$/i, '')
    .trim();
  return clean === '' ? FALLBACK_TEMPLATE_NAME : clean;
}

/**
 * The name cleaned (`cleanTemplateName`) and made free in the folder: a name already taken gets " (2)", " (3)" and so on,
 * so no picture is written over. `taken` are the file names in the folder, with or without ".png". The Supernote's
 * storage does not tell capitals apart, so neither does this.
 */
export function freeTemplateName(name: string, taken: readonly string[]): string {
  const base = cleanTemplateName(name);
  const used = new Set(taken.map(t => String(t).replace(/\.png$/i, '').toLowerCase()));
  if (!used.has(base.toLowerCase())) {
    return base;
  }
  for (let n = 2; ; n++) {
    const candidate = `${base} (${n})`;
    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
}

/**
 * Where the picture is written: `MyStyle/Comic Panels/<name>.png` with Save as template Yes, so the Supernote lists it;
 * the one file in the plugin's own folder with No.
 */
export function templatePicturePath(name: string, saveAsTemplate: boolean, pluginDir: string): string {
  if (saveAsTemplate) {
    return `${TEMPLATE_FOLDER}/${cleanTemplateName(name)}.png`;
  }
  return `${pluginDir.replace(/\/+$/, '')}/${PLUGIN_TEMPLATE_FILE}`;
}

// ---- The choices and which go together ------------------------------------------------------------------------------

/** The row PANELS_ROW under the picture: the page's panels become its template, or the lines go on a layer. */
export type DrawAs = 'template' | 'lines';
/** The two buttons of that row (TASK-0120), left to right, and the line under them for the chosen one (TASK-0142). */
export const DRAW_AS_CHOICES: {value: DrawAs; label: string; description: string}[] = [
  {value: 'lines', label: 'Layer', description: 'A top layer. Its white gaps hide the drawing underneath.'},
  {value: 'template', label: 'Template', description: "Part of the page's template. No extra layer, hides nothing."},
];
/** It starts on Template (the planner's assumption in FEAT-0007; the owner can overrule it). */
export const DEFAULT_DRAW_AS: DrawAs = 'template';

/** Page: what happens in the open note. */
export type PageChoice = 'none' | 'update' | 'add';
export const PAGE_CHOICES: {value: PageChoice; label: string}[] = [
  {value: 'none', label: 'No change'},
  {value: 'update', label: 'Update this page'},
  {value: 'add', label: 'Add an empty page'},
];
/**
 * Page starts on Update this page (the owner, 2026-12-24, TASK-0095): a Draw gives the open page its panels as its background,
 * and with Save as template No nothing is written to MyStyle. Where it is refused, `settleTemplateChoices` moves Page to
 * No change without fixing Save on Yes, so that Draw draws only the lines and makes no template (`makesNoTemplate`).
 */
export const DEFAULT_PAGE: PageChoice = 'update';

/**
 * A Draw never writes a file to MyStyle (the owner, 2026-12-23, TASK-0090): its picture stays in the plugin's own folder,
 * written over by the next Draw, and a page that gets it keeps its own copy inside the note. Saving a template under a
 * name is a tap of its own, on the page "New Template" (TASK-0122).
 */
export const DEFAULT_SAVE = false;

/**
 * True when a Draw with these settled choices makes no template: Draw as Template with Page No change and Save as template
 * No. That happens only when "Update this page" was refused (`settleTemplateChoices`). Draw then draws only the planned
 * lines, as with "Lines on a layer", and the template run is not called.
 */
export function makesNoTemplate(choices: TemplateChoices): boolean {
  return choices.drawAs === 'template' && choices.page === 'none' && !choices.save;
}

/**
 * True when a Draw as Template has only clears to do and nothing would go into the new background (TASK-0135): no line of
 * this plugin stays on the page and no straight line of the user's is a panel border (`userBorders`, null while the page has
 * not looked yet). Such a Draw makes no template and adds no page, and nothing before it says it will. "Add an empty page"
 * adds its page all the same.
 */
export function templateAddsNothing(facts: {choices: TemplateChoices; changes: readonly {kind: string}[]; ownLines: boolean; userBorders: boolean | null}): boolean {
  const {choices, changes, ownLines, userBorders} = facts;
  const clearsOnly = changes.length > 0 && changes.every(c => c.kind === 'clear');
  return choices.drawAs === 'template' && choices.page === 'update' && clearsOnly && !ownLines && userBorders === false;
}

/** The names of the rows. */
export const TEMPLATE_ROW_NAMES = {page: 'Page'};

/**
 * What the band says when "Layer on top" or "Template" is tapped (TASK-0120): what Draw will do now. It promises no white
 * gaps and no layer on top, which TASK-0121 builds.
 */
export function panelsSentence(choices: {drawAs: DrawAs; page: PageChoice}): string {
  if (choices.drawAs === 'lines') {
    return 'Draw puts the lines on the layer under "Draw on layer".';
  }
  // Page "No change": "Update this page" is not offered, and Draw saves nothing, so there is no template to make.
  if (choices.page === 'none') {
    return 'Draw only draws the lines here and makes no template.';
  }
  return choices.page === 'add'
    ? 'Draw adds a page with the panels as its background.'
    : REMOVE_OLD_PAGE_AFTER_UPDATE
      ? 'Draw replaces this page, with the panels as its background.'
      : 'Draw adds a copy of this page, panels as background.';
}

export type TemplateChoices = {drawAs: DrawAs; name: string; save: boolean; page: PageChoice};

/** The choices when the plugin opens. */
export function startTemplateChoices(name: string): TemplateChoices {
  return {drawAs: DEFAULT_DRAW_AS, name, save: DEFAULT_SAVE, page: DEFAULT_PAGE};
}

/**
 * The choices made to fit together. The Page choices are "Update this page" and "Add an empty page" (TASK-0122). When
 * "Update this page" is not offered (`refusal` is its sentence), "No change" takes its place, and a Page that was on it
 * goes there: that Draw draws only the lines and makes no template (`makesNoTemplate`), and writes nothing to MyStyle
 * (TASK-0095). Where it is offered, a Page left on No change goes back to it.
 */
export function settleTemplateChoices(
  choices: TemplateChoices,
  refusal: string | null,
  hiddenTemplate: boolean = false,
): {choices: TemplateChoices; pageChoices: {value: PageChoice; label: string}[]} {
  if (hiddenTemplate) {
    return {choices: {...choices, page: 'none'}, pageChoices: PAGE_CHOICES.filter(c => c.value === 'none')};
  }
  const refused = refusal !== null && choices.page === 'update';
  const page = refused ? 'none' : refusal === null && choices.page === 'none' ? 'update' : choices.page;
  return {
    choices: {...choices, page},
    pageChoices: PAGE_CHOICES.filter(c => c.value !== (refusal === null ? 'none' : 'update')),
  };
}

/** Why "Template" makes no new page while the page's template is hidden. */
export const HIDDEN_TEMPLATE_REFUSAL = 'The Background Layer is hidden. Show it to use "Template".';

/**
 * True when a new page must not be made because the open page's template is hidden. The new page's background would be
 * made from that template, and no Supernote has shown that a hidden one stays out of it. Not refused when the picture
 * starts from white (`pictureBackground`), or when the page's template is plain white, so it has nothing to hide.
 * `templateName` is what the Supernote calls the template, null when it could not be read.
 */
export function hiddenTemplateRefused(hidden: boolean, templateName: string | null, background: PictureBackground): boolean {
  return hidden && background === 'page' && templateName !== WHITE_TEMPLATE;
}

// ---- Borders under 4 px ---------------------------------------------------------------------------------------------

/** A border line thinner than this, in pen units, is not found as a panel border once it is in a template (4 px). */
export const THIN_BORDER_UNITS = TEMPLATE_WALL_MIN_THICKNESS_PX * PEN_UNITS_PER_PX;

/**
 * How many of this plugin's border lines on the Panel layers are under 4 px: the template reader drops template ink under
 * 4 px (`TEMPLATE_WALL_MIN_THICKNESS_PX`), so in the new template they are no panel borders. White marks are not
 * borders and are not counted. A line whose width the device does not give is not counted. The page's background needs
 * no count of its own: the same reader reads it today, so a background line under 4 px is no border today either.
 */
export function thinBorderCount(elements: TemplateElement[], panelLayers: readonly number[]): number {
  let n = 0;
  for (const el of elements) {
    if (el?.type !== ELEMENT_TYPES.line || !goesInPicture(el, panelLayers)) {
      continue;
    }
    const tag = readTag(el.userData);
    if (!tag || isWhiteMarkPart(tag.part) || el.geometry?.penColor === WHITE_PEN) {
      continue;
    }
    const width = typeof el.geometry?.penWidth === 'number' && el.geometry.penWidth > 0 ? el.geometry.penWidth : el.thickness;
    if (typeof width === 'number' && width > 0 && width < THIN_BORDER_UNITS) {
      n += 1;
    }
  }
  return n;
}

/** The warning about borders under 4 px, or null when there are none. Draw stays on ("Warn", TASK-0035). */
export function thinBorderLine(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  return count === 1
    ? '1 border under 4 px will not count as a panel border in the new template.'
    : `${count} borders under 4 px will not count as panel borders in the new template.`;
}

// ---- Sentences ------------------------------------------------------------------------------------------------------

/**
 * Shown before Draw while Page is "Update this page": what Draw does to the page, and that the Supernote's undo cannot take
 * it back, since adding the page empties the undo list (RISK-0007, TASK-0095).
 */
export const CANNOT_UNDO_MESSAGE = REMOVE_OLD_PAGE_AFTER_UPDATE
  ? "Draw replaces this page with a copy that has the panels as its background. The Supernote's undo cannot take this back."
  : "Draw adds a copy of this page after it, with the panels as its background, and keeps this page. The Supernote's undo cannot take this back.";

/** Shown before Draw when Draw makes no template (`makesNoTemplate`): "Update this page" is refused and Save is No. */
export const LINES_ONLY_MESSAGE = 'Draw only draws the lines and makes no template.';

/** Shown on Page set-up and in the band while the picture starts from white (`pictureBackground`). */
export const OLD_BACKGROUND_OUT_MESSAGE = 'The old background is left out.';

/**
 * The sentences of the message line for the template choices, in order: that Draw replaces the page and undo cannot take
 * it back while "Update this page" is chosen, or that Draw makes no template (`makesNoTemplate`), that the old background is left out when `background` is 'white', why "Update this page" is not offered, and the warning about borders under 4 px. Empty with Draw as "Lines on a layer".
 */
export function templateNotes(
  choices: TemplateChoices,
  refusal: string | null,
  thinBorders: number,
  background: PictureBackground = 'page',
): string[] {
  if (choices.drawAs !== 'template') {
    return [];
  }
  return [
    choices.page === 'update' ? CANNOT_UNDO_MESSAGE : makesNoTemplate(choices) ? LINES_ONLY_MESSAGE : null,
    background === 'white' && !makesNoTemplate(choices) ? OLD_BACKGROUND_OUT_MESSAGE : null,
    refusal,
    thinBorderLine(thinBorders),
  ].filter((s): s is string => !!s);
}

/**
 * How a template run ended. 'done': everything chosen happened. 'not-saved': the note could not be saved, so nothing was
 * made. 'no-picture': the picture was not written, so nothing changed. 'page-not-added': the picture is written, but the
 * Supernote did not add the page. 'counts-differ': the new page did not get every item back, so it was removed again and
 * the old page stays.
 *
 * The device steps (template-run.ts, TASK-0047) end in these too, each before the old page is touched:
 * 'no-access': the plugin was not allowed to read and write files. 'not-read': the Supernote did not list the page's
 * items, layers, key words or pages. 'unreadable': an item has no number or no layer, so it cannot be left out of the
 * picture or copied one by one (pictureCopyPlan's `unreadable`). 'refused': "Update this page" is not offered on the page
 * as it is now (`refusal` holds why). 'not-kept': the picture could not be put in MyStyle/Comic Panels. 'wrong-background':
 * the new page did not show the picture as its template. 'page-changed': the open page no longer held what was read at
 * the start. 'not-copied': a layer or the items could not be put on the new page. 'old-not-removed': the new page is
 * complete, but the Supernote did not remove the old page, so both are in the note, as a read after the removal showed.
 * 'page-unsure': the run could not show that the page at the new page's place is the page it added (TASK-0096), so it
 * wrote nothing more and removed no page. 'layer-hidden': a hidden layer holds panel lines that go into the picture
 * (`hiddenLayer` names it), so nothing was made. 'removal-unknown': the old page was asked to go, but the read after it
 * failed or did not show either state (`afterRemoval`), so it is not known which page went. 'failed': something
 * unexpected stopped the run.
 */
export type TemplateOutcome =
  | 'done'
  | 'not-saved'
  | 'no-picture'
  | 'page-not-added'
  | 'counts-differ'
  | 'no-access'
  | 'not-read'
  | 'unreadable'
  | 'refused'
  | 'not-kept'
  | 'wrong-background'
  | 'page-changed'
  | 'not-copied'
  | 'old-not-removed'
  | 'page-unsure'
  | 'layer-hidden'
  | 'removal-unknown'
  | 'failed';

/**
 * One page that was there at the start, as a page read after a removal can show it (TASK-0096, review A): 'before' the
 * page before the open one, 'open' the open page (the old page), 'new' the page the run added, 'after' the page after
 * the open one.
 */
export type PageRole = 'before' | 'open' | 'new' | 'after';

/**
 * What the reads after a removal found (review A): the page count now and at the start, and for each page read, as the
 * user counts pages, which pages of the start it reads as (none, one, or two that cannot be told apart), or 'unread'.
 */
export type SeenAfterRemoval = {pages: number | null; pagesAtStart: number; at: {page: number; is: PageRole[] | 'unread'}[]};

export type TemplateReport = {
  /** The picture written in the plugin's own folder, when the run stopped after it for a preview (TASK-0122). */
  picture?: string;
  outcome: TemplateOutcome;
  name: string;
  /** The picture is in MyStyle/Comic Panels (Save as template Yes). */
  saved: boolean;
  page: PageChoice;
  /** The page number the user sees of the page made or updated. */
  pageNumber?: number | null;
  /** With Page "Update this page": the old page was kept, and this is its number as the user counts (`REMOVE_OLD_PAGE_AFTER_UPDATE`). */
  oldPageNumber?: number | null;
  /** The layers that got nothing back (`comeBack`'s `empty`). */
  emptyLayers?: string[];
  /** The layers whose count differed (`countsDiffer`). */
  differ?: CountDiffers[];
  /** Why "Update this page" was not offered, with the outcome 'refused' (`updateRefusal`). */
  refusal?: string | null;
  /**
   * The new page could not be taken away again after a failed update or a wrong background. `pageNumber` is its number
   * only when a read right before showed it at the place asked for, holding nothing but what the run sent (third review).
   */
  newPageLeft?: boolean;
  /**
   * With newPageLeft: the run could not show which page it added, so it removed none, and names none (TASK-0096, third
   * review).
   */
  newPageUnsure?: boolean;
  /**
   * A page was removed, and the read right after it failed ('unread') or showed neither the page gone nor the page kept
   * ('unexpected'), so it is not known which page went (TASK-0096, review findings 1 and 2). No page number is named then.
   */
  afterRemoval?: 'unread' | 'unexpected';
  /**
   * With afterRemoval: what the note read as after the removal (review A), so the message can say which page is where.
   * Unset when those reads threw.
   */
  seenAfterRemoval?: SeenAfterRemoval;
  /** The hidden layer that holds panel lines for the picture, with the outcome 'layer-hidden'. */
  hiddenLayer?: string;
  /** A copy to MyStyle/Comic Panels failed but a file of that name may be there, with the outcome 'not-kept'. */
  leftInMyStyle?: boolean;
  /** The step that stopped the run, for the device log, such as "insertNotePage". */
  failedStep?: string | null;
  /** How long the run took, for the device log. */
  totalMs?: number;
  /** With the outcome 'page-not-added': the count at the start was not read again, so a page may have been added. */
  pageMayBeAdded?: boolean;
  /** The Supernote refused to save a sticker until a plugin's button in the lasso menu is tapped (904, TASK-0151). */
  tapNeeded?: boolean;
  /** The plugin's copy of a heading or link did not come over exactly, and the next Draw of the page copies it by the lasso (TASK-0151). */
  tryAnotherWay?: boolean;
  /** No page was added: a heading or link lies on a line that goes into the picture, so it could not be copied (TASK-0151). */
  onPictureLine?: boolean;
  /** A sticker gave no answer: the new page may hold only a part of the drawing. */
  mayHoldPart?: boolean;
  /** Which layer of the open page is open and which are hidden could not be put back. */
  layersNotPutBack?: boolean;
};

/** Why the copy to MyStyle/Comic Panels was not made, from the step that stopped it (TASK-0090). */
function notKeptReason(r: TemplateReport): string {
  switch (r.failedStep) {
    case 'makeDir':
      return `The folder ${TEMPLATE_FOLDER_SHOWN} could not be made`;
    case 'listFiles':
      return `The Supernote did not list the files in ${TEMPLATE_FOLDER_SHOWN}, so Comic Panels could not choose a free name there`;
    case 'the name is taken':
      return `A file named "${r.name}.png" is in ${TEMPLATE_FOLDER_SHOWN} already`;
    case 'copyFile to MyStyle':
      return `The copy of the template to ${TEMPLATE_FOLDER_SHOWN} did not arrive whole`;
    default:
      return `The template could not be copied to ${TEMPLATE_FOLDER_SHOWN}`;
  }
}

/**
 * The first words of every ending that speaks of the added page without naming it (TASK-0096, fourth review): which page
 * to keep. The open page may already have a panels template from an earlier update, so no description of the added page
 * tells the two apart, and the open page holds the strokes a failed copy left out.
 */
export const KEEP_FIRST = 'Keep the page that has all of your drawing; when in doubt, keep the one with more on it.';

/** The last words of those endings: compare first, since a deleted page cannot come back. */
const COMPARE_FIRST = "Compare the two before you delete anything: the Supernote's undo cannot bring a deleted page back.";

/**
 * What the message line adds when a page was added and the run could not show which one it is, so it removed no page
 * (TASK-0096). It names no page (third review). It says first which page to keep, then that the added page lies most
 * likely next to it and may hold only part of the drawing (fourth review).
 */
function addedPageLine(): string {
  return ` No page was removed, so nothing of yours is lost. ${KEEP_FIRST} The page Comic Panels added is most likely next to it, and may hold only part of the drawing, or nothing. ${COMPARE_FIRST}`;
}

/**
 * What the message line adds when the run removed the page it added and the read after it failed or did not show the page
 * gone (TASK-0096, review finding 2): no page number, and a warning to look before deleting anything.
 */
function unsureRemovalLine(afterRemoval: 'unread' | 'unexpected', seen: SeenAfterRemoval | undefined): string {
  const what =
    afterRemoval === 'unread'
      ? ' Comic Panels asked the Supernote to remove the page it added, but could not read the note afterwards to make sure that page went.'
      : ' Comic Panels asked the Supernote to remove the page it added, but afterwards the note did not read as expected.';
  return `${what}${seenLine(seen, true)} ${KEEP_FIRST} The page Comic Panels added, if it is still there, is most likely next to it, and may hold only part of the drawing, or nothing. ${COMPARE_FIRST}`;
}

/**
 * What the reads after a removal found, in words (review A). The open page is "the old page" after the old page was asked
 * to go, and "the open page" after the added page was asked to go (`cleanUp`).
 */
function seenLine(seen: SeenAfterRemoval | undefined, cleanUp: boolean): string {
  if (!seen) {
    return '';
  }
  const words: Record<PageRole, string> = cleanUp
    ? {before: 'the page before the open page', open: 'the open page', new: 'the page Comic Panels added', after: 'the page after the open page'}
    : {before: 'the page that was before the old page', open: 'the old page', new: 'the new page', after: 'the page that was after the old page'};
  const count =
    seen.pages === null
      ? 'the page count could not be read'
      : seen.pages === seen.pagesAtStart
        ? `the note has ${seen.pages} pages, as at the start`
        : `the note has ${seen.pages} pages, and had ${seen.pagesAtStart} at the start`;
  const pages = seen.at.map(({page, is}) =>
    is === 'unread'
      ? `page ${page} could not be read`
      : is.length === 0
        ? `page ${page} reads as none of the pages read at the start`
        : `page ${page} reads as ${is.map(r => words[r]).join(' or ')}`,
  );
  return ` A later read found: ${[count, ...pages].join('; ')}.`;
}

/**
 * Why "Update this page" stops before anything is made when the page before or after this one reads the same as it, the
 * template too (TASK-0096, third review): after a removal no read could tell which of the two the Supernote took.
 */
export function updateTwinRefusal(side: 'before' | 'after'): string {
  return `This page cannot be updated automatically: it and the page ${side} it read the same, so Comic Panels could not tell the two apart afterwards. Change one of them, or choose Add an empty page. ${MANUAL_OPTION}`;
}

/**
 * Why "Update this page" stops after the picture is made, when this page or a page next to it already shows the picture
 * and holds nothing the new page would not hold (TASK-0096, "Ids are made per read"). Such a page reads as the new page
 * would, so the run could not tell the two apart, and it adds no page.
 */
export const UPDATE_PAGE_ALIKE = `This page or a page next to it already has this template, with nothing on it that the new page would not get. Comic Panels could not tell that page from the new one, so it added no page. ${MANUAL_OPTION}`;

/**
 * The step that stopped a template run, in plain words a user can read out (TASK-0096, first tablet run): `failedStep`
 * as the run sets it, worded for the page. A reason with details after a colon keeps them. Unknown steps show as they are.
 */
export function stoppedAtWords(step: string): string {
  const pageWords: Record<string, string> = {'the open page': 'this page', 'the page after the open one': 'the page after this one', 'the page before the open one': 'the page before this one'};
  const fixed: Record<string, string> = {
    permission: 'the Supernote did not give the permission to read and write the note',
    saveCurrentNote: 'the note could not be saved',
    getPluginDirPath: "the plugin's own folder was not known",
    getLayers: 'the layers of this page could not be read',
    getElements: 'the items on this page could not be read',
    getKeyWords: 'the key words of this page could not be read',
    getNoteTotalPageNum: 'the pages of the note could not be counted',
    getNotePageTemplate: 'the template of a page could not be read',
    'items with no number or no layer': 'some items on this page have no number or no layer',
    'a border line of your own could not be found again': 'a border line you drew could not be found again',
    'the white marks could not be put over your lines': 'the white marks could not be put over your lines in the copy of the note',
    'items to copy with no number': 'some items to copy have no number',
    'two items with the same kind, layer and number': 'two items on this page have the same kind, layer and number',
    'Update this page is not offered': 'Update this page is not offered on this page',
    'the page after the open one': 'the page after this one could not be read',
    'the page before the open one reads the same as it': 'this page and the page before it read the same',
    'the page after the open one reads the same as it': 'this page and the page after it read the same',
    'the page before the open one': 'the page before this one could not be read',
    'a file of the run would be the note itself': 'a working file would have been the note itself',
    copyFile: "the note could not be copied to the plugin's own folder",
    'the copy could not be read': 'the copy of the note could not be read',
    'the copy could not be read again': 'the copy of the note could not be read again',
    deleteElements: 'items could not be taken out of the copy of the note',
    generateNotePng: 'the picture could not be written',
    'getNoteTotalPageNum of the copy': 'the pages of the copy of the note could not be counted',
    'the open page in the copy': 'this page could not be read in the copy of the note',
    'the page after the open one in the copy': 'the page after this one could not be read in the copy of the note',
    'insertNotePage in the copy': 'the white page could not be added to the copy of the note',
    'the page count changed since the page was read': 'a page came or went while the picture was made',
    insertNotePage: 'the new page was not added',
    'the new page could not be read back': 'the new page could not be read back',
    'layers missing on the new page': 'layers were missing on the new page',
    'read back': 'the new page did not get every item back',
    'the new page holds other items than were copied': 'the new page holds other items than were copied',
    removeNotePage: 'the Supernote did not remove the old page',
    'the Supernote did not save a sticker (904)': 'the Supernote did not save a sticker; tap a plugin button in the lasso menu once',
    'the note after removeNotePage: unread': 'the note could not be read after the old page was asked to go',
    'the note after removeNotePage: unexpected': 'the note did not read as expected after the old page was asked to go',
    makeDir: 'the folder could not be made',
    listFiles: 'the files in the folder could not be listed',
    'the name is taken': 'a template of that name is there already',
    'copyFile to MyStyle': 'the copy to MyStyle did not arrive whole',
    'not a note': 'the open file is not a note',
    'the MD5 of the picture could not be read': 'the picture could not be checked',
    'the new page does not show the picture': 'the new page does not show the picture as its template',
  };
  const patterns: [RegExp, (...m: string[]) => string][] = [
    [/^the copy does not hold the page: (.*)$/s, d => `the copy of the note did not read the same as the page (${d})`],
    [/^the copy holds other items than the picture keeps: (.*)$/s, d => `after emptying, the copy of the note did not hold the panel lines alone (${d})`],
    [/^an earlier (.+) could not be deleted$/s, f => `an earlier working file, ${f}, could not be deleted`],
    [/^clearLayerElements (\S+)$/s, l => `layer ${l} could not be emptied in the copy of the note`],
    [/^the white page in the copy, ([^:]+): (.*)$/s, (w, d) => `the white page in the copy of the note was not right ${w}: ${d}`],
    [/^insertLayer (\S+) in the copy$/s, l => `layer ${l} could not be added in the copy of the note`],
    [/^insertElements on layer (\S+) in the copy$/s, l => `the lines of layer ${l} could not be put on the white page`],
    [/^layer (\S+) is hidden$/s, l => `layer ${l} is hidden`],
    [/^(the open page|the page after the open one|the page before the open one) could not be told from the new page$/s, p => `${pageWords[p] ?? p} already has this template and could not be told from the new page`],
    [/^the open page does not hold what was read: (.*)$/s, d => `this page did not read the same as at the start (${d})`],
    [/^the open page changed: (.*)$/s, d => `this page changed while the template was made: ${d}`],
    [/^insertLayer (\S+)$/s, l => `layer ${l} could not be added to the new page`],
    [/^items of layer (\S+) not found again$/s, l => `the items of layer ${l} were not found again`],
    [/^insertElements on layer (\S+)$/s, l => `the items of layer ${l} could not be put on the new page`],
    [/^a copy on the new page differs from its original: (.*)$/s, d => `a copy on the new page is not like its original: ${d}`],
    // TASK-0096, fourth and fifth review: a list of the pen strokes, such as their points or pressure, that could not be read.
    [/^the ([a-z ]+) of the pen strokes on this page could not be read$/s, l => `the ${l} of the strokes on this page could not be read, so this page cannot be replaced`],
    [/^the ([a-z ]+) of the pen strokes could not be read$/s, l => `the ${l} of the pen strokes could not be read, so the copy could not be checked`],
    [/^threw: (.*)$/s, d => `something went wrong: ${d}`],
  ];
  if (fixed[step] !== undefined) {
    return fixed[step];
  }
  for (const [pattern, words] of patterns) {
    const m = pattern.exec(step);
    if (m) {
      return words(...m.slice(1));
    }
  }
  return step;
}

/** Longest reason the page shows after "Stopped at:", so the message line stays readable. */
const STOPPED_AT_MAX = 240;

/**
 * What a template run reports to the user. Every ending but 'done' that names the step that stopped it ends with that
 * step in plain words (`stoppedAtWords`), such as "(Stopped at: the picture could not be written.)", so the user can
 * read it out (TASK-0096, first tablet run).
 */
export function templateReportLine(r: TemplateReport): string {
  const line = reportSentence(r);
  if (r.outcome === 'done' || !r.failedStep) {
    return line;
  }
  const words = stoppedAtWords(r.failedStep).replace(/\.+$/, '');
  const shown = words.length > STOPPED_AT_MAX ? words.slice(0, STOPPED_AT_MAX - 1) + '…' : words;
  return `${line} (Stopped at: ${shown}.)`;
}

/** The sentence for the message line, without the step that stopped the run. */
function reportSentence(r: TemplateReport): string {
  const savedLine = r.saved ? `The template "${r.name}" is saved in ${TEMPLATE_FOLDER_SHOWN}.` : '';
  const pageWord = typeof r.pageNumber === 'number' ? `Page ${r.pageNumber}` : 'The new page';
  const left = !r.newPageLeft
    ? ''
    : r.afterRemoval
      ? unsureRemovalLine(r.afterRemoval, r.seenAfterRemoval)
      : r.newPageUnsure
        ? addedPageLine()
        : typeof r.pageNumber === 'number'
          ? ` ${pageWord} was added and could not be taken away again; you can delete it.`
          : addedPageLine();
  const withSaved = (text: string): string => [text + left, savedLine].filter(Boolean).join(' ');
  switch (r.outcome) {
    case 'no-access':
      return 'Comic Panels was not allowed to read and write the note, so nothing changed.';
    case 'not-read':
      return 'The Supernote did not say what is on this page, so no template was made and nothing changed.';
    case 'unreadable':
      return 'Some items on this page could not be read one by one, so no template was made and nothing changed.';
    case 'refused':
      // A refusal after the picture was saved to MyStyle says so (UPDATE_PAGE_ALIKE); the note is unchanged either way.
      return r.saved ? withSaved(`${r.refusal ?? 'Update this page is not offered on this page.'} This page is unchanged.`) : `${r.refusal ?? 'Update this page is not offered on this page.'} Nothing changed.`;
    case 'not-kept': {
      const rest = r.leftInMyStyle ? 'nothing changed in the note' : 'nothing changed';
      const leftFile = r.leftInMyStyle ? ` A file "${r.name}.png" may be left there; you can delete it.` : '';
      return `${notKeptReason(r)}. The template was not saved, and ${rest}.${leftFile}`;
    }
    case 'wrong-background':
      return withSaved(
        r.page === 'update'
          ? 'Comic Panels did not find the new page with the panels as its template after this page, so this page was not updated, and it is unchanged.'
          : 'Comic Panels did not find the new page with the panels as its template after this page.',
      );
    case 'page-unsure':
      return withSaved('Comic Panels could not make sure which page the Supernote added, so this page was not updated, and it is unchanged.');
    case 'page-changed':
      return withSaved('This page changed while the template was made, so it was not updated, and it is unchanged.');
    case 'not-copied':
      return withSaved('The drawing could not be copied to the new page, so this page was not updated, and it is unchanged.');
    case 'old-not-removed':
      return withSaved(
        typeof r.pageNumber === 'number'
          ? `The Supernote did not remove the old page: this page is unchanged, and ${pageWord.toLowerCase()} has the panels as its template with a copy of the drawing.`
          : `The Supernote did not remove the old page: this page is unchanged. ${KEEP_FIRST} The new page is most likely next to it, with the panels as its template and a copy of the drawing. ${COMPARE_FIRST}`,
      );
    case 'removal-unknown': {
      const what =
        r.afterRemoval === 'unexpected'
          ? 'Comic Panels asked the Supernote to remove the old page, but afterwards the note did not read as expected, so it is not known which page was removed.'
          : 'Comic Panels asked the Supernote to remove the old page, but could not read the note afterwards, so it is not known whether the old page was removed.';
      return withSaved(
        `${what}${seenLine(r.seenAfterRemoval, false)} Keep every page that has your drawing; when in doubt, keep them all. The new page has the panels as its template and a copy of this page's drawing; the old page, if it is still there, has its old template and the drawing. Look through the note and compare before you delete anything: the Supernote's undo cannot bring a deleted page back.`,
      );
    }
    case 'layer-hidden':
      return `The layer "${r.hiddenLayer ?? ''}" is hidden, so what it holds would not show in the template. No template was made and nothing changed. Show the layer and try again.`;
    case 'failed':
      return withSaved('Something unexpected stopped the template. Look at this page and the one after it.');
    case 'not-saved':
      return 'The note could not be saved, so no template was made and nothing changed.';
    case 'no-picture':
      return 'The template picture could not be made, so nothing changed.';
    case 'page-not-added':
      return [savedLine, r.pageMayBeAdded ? 'A page may have been added after this one.' : r.page === 'update' ? 'The Supernote did not add the new page, so this page is unchanged.' : 'The Supernote did not add the new page.']
        .filter(Boolean)
        .join(' ');
    case 'counts-differ': {
      const first = (r.differ ?? [])[0];
      const which = first ? ` ${first.name} got ${first.found} of ${first.expected} items back.` : '';
      return withSaved(`This page was not updated, and it is unchanged.${which}`);
    }
    case 'done': {
      const parts = [savedLine];
      if (r.page === 'add') {
        parts.push(typeof r.pageNumber === 'number' ? `${pageWord} is a new empty page with the panels as its template.` : 'A new empty page with the panels as its template was added.');
      } else if (r.page === 'update') {
        const kept = r.oldPageNumber;
        parts.push(
          typeof kept === 'number'
            ? `Page ${r.pageNumber} is new and has the panels as its template. Your old page is page ${kept}. Delete page ${kept} once page ${r.pageNumber} looks right.`
            : 'This page now has the panels as its template.',
        );
        const empty = r.emptyLayers ?? [];
        if (empty.length > 0) {
          const where = typeof kept === 'number' ? ` on page ${r.pageNumber}` : ' now';
          parts.push(`${listWords(empty)} ${empty.length === 1 ? 'is' : 'are'} empty${where}.`);
        }
      }
      return parts.filter(Boolean).join(' ') || 'The template picture is made.';
    }
  }
}

// ---- The user's own lines that are panel borders (TASK-0130) --------------------------------------------------------

/*
 * A straight line the user drew as a panel border, for example with Smart Straight Line, goes into the template picture
 * like this plugin's lines, and is not copied to the new page. `userBorderLines` (plan.ts) chooses them before Draw, from
 * the page as it is; `chosenBorders` finds them again in the read the template is made from.
 */

/** How far off a read may give an end of a line that was chosen, and how near another line makes it unsure. */
const SAME_LINE_PX = 2;
const NEAR_LINE_PX = 8;

type LineItem = TemplateElement & {geometry?: {points?: {x: number; y: number}[] | null; penWidth?: number; penColor?: number} | null};

/**
 * The lines of `items` that are the user's panel borders: those chosen before Draw (`borders`), found again by layer,
 * ends (within 2 px), width and colour, and any line a white mark of this plugin now covers a stretch of, since Draw may
 * have just covered it. `unsure` counts the chosen lines that no line matches although one lies close by: the run cannot
 * tell which line it is, so it makes no page. A chosen line that is gone from the page is in neither.
 */
export function chosenBorders<T extends TemplateElement>(items: T[], panelLayers: readonly number[], borders: readonly BorderLine[]): {lines: T[]; unsure: number} {
  const layers = itemLayers(panelLayers);
  const ends = (el: TemplateElement) => (el as LineItem).geometry?.points;
  const usable = items.filter(el => el.type === ELEMENT_TYPES.line && typeof el.layerNum === 'number' && (ends(el)?.length ?? 0) >= 2);
  const own = usable.filter(el => isOwnItem(el) && !isGapLine(el.userData) && isWhiteMarkPart(readTag(el.userData)!.part));
  const theirs = usable.filter(el => tagMarkOf(el.userData) === null && el.geometry?.penColor !== WHITE_PEN && layers.has(el.layerNum as number));
  const segment = (el: TemplateElement) => {
    const points = ends(el)!;
    return {a: points[0], b: points[points.length - 1], width: ((el as LineItem).geometry?.penWidth ?? 0) / PEN_UNITS_PER_PX};
  };
  const near = (el: TemplateElement, line: BorderLine, px: number): boolean => {
    const {a, b} = segment(el);
    const by = (p: {x: number; y: number}, q: {x: number; y: number}) => Math.hypot(p.x - q.x, p.y - q.y) <= px;
    return el.layerNum === line.layerNum && ((by(a, line.a) && by(b, line.b)) || (by(a, line.b) && by(b, line.a)));
  };
  const chosen = new Set<T>(theirs.filter(el => segment(el).width * PEN_UNITS_PER_PX >= THIN_BORDER_UNITS && own.some(mark => runsAlong(segment(mark), segment(el)))));
  let unsure = 0;
  for (const line of borders) {
    const same = theirs.filter(el => near(el, line, SAME_LINE_PX) && el.geometry?.penColor === line.color && (el as LineItem).geometry?.penWidth === line.width);
    same.forEach(el => chosen.add(el));
    if (same.length === 0 && theirs.some(el => near(el, line, NEAR_LINE_PX))) {
      unsure += 1;
    }
  }
  return {lines: theirs.filter(el => chosen.has(el)), unsure};
}

// ---- Draw as Template on the main page ------------------------------------------------------------------------------

/** What the row Page on Page set-up says under its name. */
export const TEMPLATE_ROW_DESCRIPTIONS = {
  page: REMOVE_OLD_PAGE_AFTER_UPDATE
    ? 'Update this page gives this page the panels as its background. Add an empty page adds a page after it with them.'
    : 'Update this page adds a copy of this page with the panels as its background, and keeps this one. Add an empty page adds a page with only the panels.',
};

/** Shown while the page is read to find out whether "Update this page" can be offered; Draw waits with that Page. */
export const CHECKING_UPDATE_MESSAGE = 'Checking whether this page can be updated…';
/** Added to the sentence of a Draw whose lines did not go in: the template is made only after they did. */
export const NO_TEMPLATE_MADE_MESSAGE = 'No template was made.';

/** The layers whose lines of this plugin go into the template: the ticked Panel layers and the layer Draw drew on. */
export function templateLayers(ticked: readonly number[], drawLayer: number | null | undefined): number[] {
  return typeof drawLayer === 'number' && !ticked.includes(drawLayer) ? [...ticked, drawLayer] : [...ticked];
}

/**
 * True when the page holds something of this plugin for the template: a border line or white mark on a Panel layer. With
 * nothing planned, Draw as Template is on only then.
 */
export function hasTemplateLines(elements: TemplateElement[], panelLayers: readonly number[]): boolean {
  return elements.some(el => isOwnItem(el) && goesInPicture(el, panelLayers));
}

/** How many planned black lines are under 4 px: like `thinBorderCount`, for the lines Draw puts in first. */
export function thinPlannedCount(lines: {white: boolean; units: number}[]): number {
  return lines.filter(l => !l.white && l.units > 0 && l.units < THIN_BORDER_UNITS).length;
}

/**
 * True when the template may follow the lines Draw put in: every planned line went in where it was planned and every old
 * line went out, on the chosen layer (TASK-0089). Otherwise the template would hold lines that are wrong, so none is made.
 */
export function templateMayFollow(report: DrawPlanReport): boolean {
  return report.outcome === 'drawn' && report.undo !== 'lost' && report.oldKept === null && !report.misplaced && !landingProblem(report);
}

/** The endings of a template run that leave the note as it was, so Draw can be tapped again when nothing was drawn first. */
const NOTE_UNCHANGED: TemplateOutcome[] = ['no-access', 'not-saved', 'not-read', 'unreadable', 'refused', 'layer-hidden', 'no-picture', 'not-kept'];

/** True when a template run ended with the note as it was before it. */
export function templateLeftNote(outcome: TemplateOutcome): boolean {
  return NOTE_UNCHANGED.includes(outcome);
}

/** The message line after a Draw as Template whose lines did not go in, or were not all where they belong. */
export function noTemplateLine(report: DrawPlanReport): string {
  return `${afterDrawPlanMessage(report)} ${NO_TEMPLATE_MADE_MESSAGE}`;
}

/**
 * The one sentence after a Draw that made no new page and left nothing behind (TASK-0129), or null for an ending that
 * keeps its whole text: one with a page left or removed unsurely, a saved or missing permission, or an unexpected stop.
 * `drewSomething` is true when the line before it says what was drawn, so "as it was" would deny that.
 */
function noNewPageLine(r: TemplateReport, drewSomething: boolean): string | null {
  if (r.newPageLeft || r.afterRemoval || r.saved) {
    return null;
  }
  const plain = drewSomething ? 'No new page was made, and nothing else on this page changed.' : 'No new page was made, and this page is as it was.';
  switch (r.outcome) {
    case 'not-copied':
    case 'counts-differ':
    case 'wrong-background':
    case 'no-picture':
    case 'page-not-added':
    case 'page-unsure':
    case 'not-read':
    case 'unreadable':
    case 'not-saved':
      return plain;
    case 'page-changed':
      return 'No new page was made, as this page changed meanwhile.';
    case 'layer-hidden':
      return `No new page, as the layer "${r.hiddenLayer ?? ''}" is hidden: show it and tap Draw again.`;
    case 'refused': {
      const twin = /^the page (before|after) the open one reads the same as it$/.exec(r.failedStep ?? '');
      if (twin) {
        return `No new page, as this page and the page ${twin[1]} it read the same: change one, or choose Add an empty page.`;
      }
      return r.failedStep?.endsWith('could not be told from the new page') ? 'No new page, as this page or a page next to it already has this template.' : null;
    }
    default:
      return null;
  }
}

/**
 * The message line after a Draw as Template that reached the template: what was drawn first, when anything was, and
 * then what the template run did (`templateReportLine`). A run that made no new page says so in one sentence, without the
 * step that stopped it, which the device log holds (`noNewPageLine`, TASK-0129). `underOwnLines` is the name of the
 * panel layer when it holds the panels and lines of the user that are borders lie over it (TASK-0130), else null.
 */
export function templateDrawLine(draw: DrawPlanReport | null, made: TemplateReport, underOwnLines: string | null = null): string {
  const parts: string[] = [];
  if (draw) {
    const drawn = [
      draw.blackLines > 0 ? plural(draw.blackLines, '1 line', 'lines') : '',
      draw.whiteMarks > 0 ? plural(draw.whiteMarks, '1 white mark', 'white marks') : '',
    ].filter(Boolean);
    if (drawn.length > 0) {
      parts.push(`Drew ${drawn.join(' and ')}${draw.layerName ? ` on ${draw.layerName}` : ''}.`);
    }
    if (draw.oldRemoved > 0) {
      const removed = `${plural(draw.oldRemoved, '1 old border line', 'old border lines')}.`;
      // One sentence for what was drawn and taken away, so the line stays short.
      parts.push(parts.length > 0 ? `${parts.pop()!.slice(0, -1)} and took away ${removed}` : `Took away ${removed}`);
    }
    if (draw.onBottom === 'failed') {
      parts.push(layerNotAtBottomLine(draw.onBottomName ?? draw.layerName));
    }
  }
  const short = noNewPageLine(made, parts.length > 0);
  if (short) {
    // The panels are lines on the panel layer now, under the user's panel lines, which the new page would have hidden.
    if (underOwnLines !== null) {
      const over = `The panels are on ${underOwnLines}; your own lines show over them.`;
      return [...parts, short.startsWith('No new page was made, and') ? 'No new page was made.' : short, over].join(' ');
    }
    return [...parts, short].join(' ');
  }
  const line = templateReportLine(made);
  // After lines were drawn, "nothing changed" would deny them: the template run changed nothing else (TASK-0090).
  parts.push(parts.length > 0 ? line.replace(/nothing changed/g, 'nothing else changed').replace(/Nothing changed/g, 'Nothing else changed') : line);
  return parts.join(' ');
}
