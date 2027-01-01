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

// ---- When "Update this page" is not offered -------------------------------------------------------------------------

/**
 * True for a pen stroke the user partly erased: its points list is empty and its outline is not (RISK-0006). A copy of
 * such a stroke, written with an insert call, is stored but not drawn.
 */
export function isPartlyErased(el: TemplateElement): boolean {
  return el?.type === ELEMENT_TYPES.stroke && typeof el.pointCount === 'number' && el.pointCount <= 0 && typeof el.contourCount === 'number' && el.contourCount > 0;
}

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : `${n} ${many}`);

/**
 * In the band of the working page when the note file does not let Draw with "Template" change the background (TASK-0194,
 * TASK-0209). It shows with `LINES_ONLY_MESSAGE`. The row "Draw panels in" says why (`NOTE_REFUSAL_ROW`).
 */
export const BAND_NOTE_REFUSAL = "This page's background cannot be changed.";

/**
 * Why the background cannot be changed, for the row "Draw panels in" of the working page (TASK-0212). There is one reason:
 * the note file cannot be followed to the place where the background is named (`noteRefusal`, note-background.ts). The band
 * says what to do instead (`LINES_ONLY_MESSAGE`), so the row says only why, in two lines at most.
 */
export const NOTE_REFUSAL_ROW = 'Comic Panels cannot read how the note file keeps this page.';

/** Why nothing was changed, for the report and the device log of a Draw that was refused. The device log says where it stopped. */
export const NOTE_REFUSAL_TEXT = "Comic Panels cannot change this page's background: it does not know how this page is kept in the note file. Choose \"Layer\", or save this page under Templates.";

// ---- What the band warns of before "Update this page" ----------------------------------------------------------------

/** "Update this page" changes the background, which undo cannot take back (TASK-0113). */
export const TEMPLATE_PAGE_REPLACED = 'Panels replace the background.';
export const TEMPLATE_PAGE_REPLACED_WARNING = `${TEMPLATE_PAGE_REPLACED} Undo cannot take it back.`;

// ---- What the dialog says when Draw did not finish (TASK-0144) ------------------------------------------------------

export const UNFINISHED_CLOSE = 'Close';
export const UNFINISHED_OPEN_AGAIN = 'Open again';
export const NOTHING_CHANGED_TEXT = 'Draw did not finish. This page is as it was. Open again to try once more.';
export const PAGE_MOVED_ON_TEXT = 'The page changed meanwhile. Draw changed nothing. Open again to try once more.';
/** The note could not be copied to the plugin's folder first, so nothing was written into it (TASK-0194). */
export const NO_BACKUP_TEXT = 'The note could not be backed up, so its background was not changed.';
export const NO_BACKUP_LINES_TEXT = 'The lines are drawn, but the note could not be backed up, so its background was not changed.';
/** The new background is in the file, and the Supernote did not name it for the page: no line was deleted. */
export const NOT_SHOWN_TEXT = 'The Supernote did not show the new background, so no line was deleted.';
/** The background is in, and not every line in it could be deleted from the page. */
export const LINES_LEFT_TEXT = 'The background is changed, but some panel lines may still lie on top of it.';
export const LINES_ONLY_DONE_TEXT = 'The lines are drawn, but no template was made. Open again to try once more.';
export const DRAW_ERROR_TEXT = 'Draw stopped with an error. It may have done only a part. Check this page.';
export const UNDO_LINES_TEXT = 'The new lines did not go in, and old ones are gone. Tap undo on this page.';
export const REMOVED_NOT_DRAWN_TEXT = 'Drawing was removed, but no lines were drawn. Check this page.';
export const OLD_LINES_STAYED_TEXT = 'Draw did only a part. Some old lines are still here. Check this page.';
export const WRONG_LAYER_TEXT = 'The new lines may be on another layer. Tap undo on this page to take them away.';
export const PART_DONE_TEXT = 'Draw did only a part. Check this page before you go on.';

export const LAYER_NOT_MOVED_TEXT = 'The lines are drawn, but their layer did not move. Move it in the list of layers.';
export const PAGE_UNKNOWN_TEXT = 'Draw did not finish. Keep every page with your drawing until you have compared them.';
export const EXTRA_PAGE_TEXT = 'Draw did not finish, and an added page may be left. Compare it before you delete a page.';
export const ADDED_PAGE_MAYBE_TEXT = 'Draw did not finish. A page may have been added after this one. Look before you delete a page.';
export const LAYERS_LEFT_TEXT = 'Draw did not finish. Some layers of this page may still be hidden. Check the list of layers.';
export const CHECK_LAYERS_TEXT = 'Check the layers of this page too.';
export const DRAW_UNDER_WAY_TEXT = 'The last Draw is still under way. Wait a moment.';
/**
 * For the band, once, when the plugin opens and finds that a Draw never ended. `page` counts from 1; `how` is what the Draw
 * was doing, null when the mark does not say.
 */
export function unfinishedRunText({page, how}: {page: number; how: 'add' | 'update' | null}): string {
  return how === 'update'
    ? `The last Draw did not finish. Check the background and lines of page ${page}.`
    : `The last Draw did not finish. Compare page ${page} and page ${page + 1} before you delete anything.`;
}

/** What the dialog says after a template run, or null when it did what the band promised. */
export function templateUnfinished(made: TemplateReport, opts: {drewLines: boolean}): string | null {
  const said = unfinishedText(made, opts);
  if (said === null || !made.layersNotPutBack) {
    return said;
  }
  // "This page is as it was" would not be true.
  return said === NOTHING_CHANGED_TEXT || said === PAGE_MOVED_ON_TEXT ? LAYERS_LEFT_TEXT : said + ' ' + CHECK_LAYERS_TEXT;
}

function unfinishedText(made: TemplateReport, opts: {drewLines: boolean}): string | null {
  switch (made.outcome) {
    case 'done':
      return null;
    case 'no-backup':
      return opts.drewLines ? NO_BACKUP_LINES_TEXT : NO_BACKUP_TEXT;
    case 'not-shown':
      return NOT_SHOWN_TEXT;
    case 'lines-left':
      return LINES_LEFT_TEXT;
  }
  if (made.afterRemoval) {
    return PAGE_UNKNOWN_TEXT;
  }
  if (made.newPageLeft) {
    return EXTRA_PAGE_TEXT;
  }
  if (made.pageMayBeAdded) {
    return ADDED_PAGE_MAYBE_TEXT;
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
      if (report.oldKept !== null) {
        return OLD_LINES_STAYED_TEXT;
      }
      return report.onTop === 'failed' ? LAYER_NOT_MOVED_TEXT : null;
  }
}

/**
 * What the dialog says after a Draw with "Template" whose lines do not let the template follow (`templateMayFollow`). Lines
 * that lie off or are not at full size are not a reason to take anything back: it says that no template was made
 * (TASK-0189), and the device log has the numbers.
 */
export function noTemplateUnfinished(report: DrawPlanReport): string {
  return drawUnfinished(report) ?? (report.outcome === 'drawn' && (report.misplaced || report.wrongSize) ? LINES_ONLY_DONE_TEXT : PART_DONE_TEXT);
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

/**
 * What a template run does in the open note. A Draw is always 'update', or 'none' when the background cannot be changed
 * (TASK-0209); a template saved by name is 'none'. Nothing asks for 'add' any more: the run code for it goes with the
 * old planner (TASK-0199, step 6).
 */
export type PageChoice = 'none' | 'update' | 'add';
/**
 * A Draw with "Template" gives the open page its panels as its background (the owner, 2026-12-24, TASK-0095; the only way
 * since TASK-0209). Where that is refused, `drawChoices` gives 'none' without fixing Save on Yes, so that Draw draws only
 * the lines and makes no template (`makesNoTemplate`).
 */
export const DEFAULT_PAGE: PageChoice = 'update';

/**
 * A Draw never writes a file to MyStyle (the owner, 2026-12-23, TASK-0090): its picture stays in the plugin's own folder,
 * written over by the next Draw, and a page that gets it keeps its own copy inside the note. Saving a template under a
 * name is a tap of its own, on the page "New Template" (TASK-0122).
 */
export const DEFAULT_SAVE = false;

/**
 * True when a Draw with these settled choices makes no template: Draw as Template with Page 'none' and Save as template
 * No. That happens only when "Update this page" was refused (`drawChoices`). Draw then draws only the planned
 * lines, as with "Lines on a layer", and the template run is not called.
 */
export function makesNoTemplate(choices: TemplateChoices): boolean {
  return choices.drawAs === 'template' && choices.page === 'none' && !choices.save;
}

/**
 * True when a Draw as Template has only clears to do and nothing would go into the new background (TASK-0135): no line of
 * this plugin stays on the page and no straight line of the user's is a panel border (`userBorders`, null while the page has
 * not looked yet). Such a Draw makes no template, and nothing before it says it will.
 */
export function templateAddsNothing(facts: {choices: TemplateChoices; changes: readonly {kind: string}[]; ownLines: boolean; userBorders: boolean | null}): boolean {
  const {choices, changes, ownLines, userBorders} = facts;
  const clearsOnly = changes.length > 0 && changes.every(c => c.kind === 'clear');
  return choices.drawAs === 'template' && choices.page === 'update' && clearsOnly && !ownLines && userBorders === false;
}


/**
 * What the band says when "Layer on top" or "Template" is tapped (TASK-0120): what Draw will do now. It promises no white
 * gaps and no layer on top, which TASK-0121 builds.
 */
export function panelsSentence(choices: {drawAs: DrawAs; page: PageChoice}): string {
  if (choices.drawAs === 'lines') {
    return 'Draw puts the lines on the layer under "Draw on layer".';
  }
  // 'none': the background cannot be changed, and Draw saves nothing, so there is no template to make.
  return choices.page === 'none' ? 'Draw only draws the lines here and makes no template.' : 'Draw gives this page the panels as its background.';
}

export type TemplateChoices = {drawAs: DrawAs; name: string; save: boolean; page: PageChoice};

/** The choices when the plugin opens. */
export function startTemplateChoices(name: string): TemplateChoices {
  return {drawAs: DEFAULT_DRAW_AS, name, save: DEFAULT_SAVE, page: DEFAULT_PAGE};
}

/**
 * The choices of a Draw from the working page: the open page gets the new background (TASK-0209). When it cannot be
 * changed (`refusal` is the sentence why), 'none': that Draw draws only the lines and makes no template
 * (`makesNoTemplate`), and writes nothing to MyStyle (TASK-0095).
 */
export function drawChoices(drawAs: DrawAs, refusal: string | null): TemplateChoices {
  return {drawAs, name: '', save: DEFAULT_SAVE, page: refusal === null ? DEFAULT_PAGE : 'none'};
}

/** In the band before a Draw with "Template" while the Background Layer is hidden (TASK-0197). */
export const HIDDEN_BACKGROUND_LINE = 'The Background Layer is hidden. Show it to see the panels.';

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
 * Shown before Draw with "Template": what Draw does to the page, and that the Supernote's undo cannot take
 * it back, since adding the page empties the undo list (RISK-0007, TASK-0095).
 */
export const CANNOT_UNDO_MESSAGE = "Draw replaces this page's background with the panels. The Supernote's undo cannot take this back.";

/** Shown before Draw when Draw makes no template (`makesNoTemplate`): the background cannot be changed and Save is No. */
export const LINES_ONLY_MESSAGE = 'Draw is off. Choose "Layer", or save the page under Templates.';

/** Shown on Page set-up and in the band while the picture starts from white (`pictureBackground`). */
export const OLD_BACKGROUND_OUT_MESSAGE = 'The old background is left out.';

/**
 * The sentences of the message line for the template choices, in order: that Draw replaces the background and undo cannot
 * take it back, or that Draw makes no template (`makesNoTemplate`), that the old background is left out when
 * `background` is 'white', why the background cannot be changed, and the warning about borders under 4 px. Empty with
 * Draw as "Lines on a layer".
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
 * made. 'no-picture': the picture was not written, or holds no ink on a border, so nothing changed. 'page-not-added': the
 * picture is written, but the Supernote did not add the page.
 *
 * The device steps (template-run.ts) end in these too: 'no-access': the plugin was not allowed to read and write files.
 * 'not-read': the Supernote did not list the page's items, layers or pages. 'unreadable': an item has no number or no layer,
 * so it cannot be left out of the picture (pictureCopyPlan's `unreadable`). 'refused': "Update this page" cannot be done on
 * this note file, or the Background Layer is hidden (`refusal` holds why). 'not-kept': the picture could not be put in
 * MyStyle/Comic Panels. 'wrong-background': the new page did not show the picture as its template. 'page-changed': the open
 * note or page, or the note file, was no longer what was read. 'no-backup': the note could not be copied to the plugin's
 * folder, so nothing was written into it. 'not-changed': the new background did not get into the note file. 'not-shown':
 * the Supernote did not name the new picture for the page, so no line was deleted. 'lines-left': the background is changed
 * and not every line in it was deleted. 'page-unsure': the run could not show that the page at the new page's place is the
 * page it added (TASK-0096), so it removed no page. 'layer-hidden': a hidden layer holds panel lines that go into the
 * picture (`hiddenLayer` names it), so nothing was made. 'failed': something unexpected stopped the run.
 */
export type TemplateOutcome =
  | 'done'
  | 'not-saved'
  | 'no-picture'
  | 'page-not-added'
  | 'no-access'
  | 'not-read'
  | 'unreadable'
  | 'refused'
  | 'not-kept'
  | 'wrong-background'
  | 'page-changed'
  | 'no-backup'
  | 'not-changed'
  | 'not-shown'
  | 'lines-left'
  | 'page-unsure'
  | 'layer-hidden'
  | 'failed';

/**
 * One page that was there at the start, as a page read after a removal can show it (TASK-0096, review A): 'before' the
 * page before the open one, 'open' the open page, 'new' the page the run added, 'after' the page after the open one.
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
  /** Why the background was not changed, with the outcome 'refused' (`noteRefusalText`). */
  refusal?: string | null;
  /**
   * The new page could not be taken away again after a wrong background. `pageNumber` is its number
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
  /** Bytes may still be being added to the note file: run.json keeps its length for the next opening. */
  appendPending?: boolean;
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
  return `${what}${seenLine(seen)} ${KEEP_FIRST} The page Comic Panels added, if it is still there, is most likely next to it, and may hold only part of the drawing, or nothing. ${COMPARE_FIRST}`;
}

/** What the reads after a removal of the added page found, in words (review A). */
function seenLine(seen: SeenAfterRemoval | undefined): string {
  if (!seen) {
    return '';
  }
  const words: Record<PageRole, string> = {before: 'the page before the open page', open: 'the open page', new: 'the page Comic Panels added', after: 'the page after the open page'};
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
 * The step that stopped a template run, in plain words a user can read out (TASK-0096, first tablet run): `failedStep`
 * as the run sets it, worded for the page. A reason with details after a colon keeps them. Unknown steps show as they are.
 */
export function stoppedAtWords(step: string): string {
  const fixed: Record<string, string> = {
    permission: 'the Supernote did not give the permission to read and write the note',
    saveCurrentNote: 'the note could not be saved',
    getPluginDirPath: "the plugin's own folder was not known",
    getLayers: 'the layers of this page could not be read',
    getElements: 'the items on this page could not be read',
    getNoteTotalPageNum: 'the pages of the note could not be counted',
    getNotePageTemplate: 'the template of a page could not be read',
    'items with no number or no layer': 'some items on this page have no number or no layer',
    'a border line of your own could not be found again': 'a border line you drew could not be found again',
    'the white marks could not be put over your lines': 'the white marks could not be put over your lines in the copy of the note',
    'the page after the open one': 'the page after this one could not be read',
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
    'the template picture has no ink on a border, or cannot be read': 'the template picture could not be checked',
    'another page or note is open': 'another page or note was open',
    'the note file changed while the background was made': 'the note file changed meanwhile',
    'the note could not be backed up': 'the note could not be backed up',
    'run.json could not be written': 'the plugin could not keep a note of what it was doing',
    'the page size or the picture could not be read': 'the page size or the picture could not be read',
    'the note file cannot be read': 'the note file cannot be read',
    'the added bytes were not read back': 'the new background did not get into the note file',
    reloadFile: 'the Supernote did not read the note again',
    'the Supernote does not name the new picture for this page': 'the Supernote did not show the new background',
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
      // A refusal after the picture was saved to MyStyle says so; the note is unchanged either way.
      return r.saved ? withSaved(`${r.refusal ?? 'The background of this page cannot be changed.'} This page is unchanged.`) : `${r.refusal ?? 'The background of this page cannot be changed.'} Nothing changed.`;
    case 'not-kept': {
      const rest = r.leftInMyStyle ? 'nothing changed in the note' : 'nothing changed';
      const leftFile = r.leftInMyStyle ? ` A file "${r.name}.png" may be left there; you can delete it.` : '';
      return `${notKeptReason(r)}. The template was not saved, and ${rest}.${leftFile}`;
    }
    case 'wrong-background':
      return withSaved('Comic Panels did not find the new page with the panels as its template after this page.');
    case 'page-unsure':
      return withSaved('Comic Panels could not make sure which page the Supernote added.');
    case 'page-changed':
      return withSaved('This page changed while the template was made, so it was not updated.');
    case 'no-backup':
      return withSaved(NO_BACKUP_TEXT);
    case 'not-changed':
      return withSaved('The new background did not get into the note file, so this page was not updated.');
    case 'not-shown':
      return withSaved(NOT_SHOWN_TEXT);
    case 'lines-left':
      return withSaved(LINES_LEFT_TEXT);
    case 'layer-hidden':
      return `The layer "${r.hiddenLayer ?? ''}" is hidden, so what it holds would not show in the template. No template was made and nothing changed. Show the layer and try again.`;
    case 'failed':
      return withSaved('Something unexpected stopped the template. Look at this page and the one after it.');
    case 'not-saved':
      return 'The note could not be saved, so no template was made and nothing changed.';
    case 'no-picture':
      return 'The template picture could not be made, so nothing changed.';
    case 'page-not-added':
      return [savedLine, r.pageMayBeAdded ? 'A page may have been added after this one.' : 'The Supernote did not add the new page.'].filter(Boolean).join(' ');
    case 'done': {
      const parts = [savedLine];
      if (r.page === 'add') {
        parts.push(typeof r.pageNumber === 'number' ? `${pageWord} is a new empty page with the panels as its template.` : 'A new empty page with the panels as its template was added.');
      } else if (r.page === 'update') {
        parts.push('This page now has the panels as its background.');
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

/** Shown while the page is read to find out whether its background can be changed; Draw waits meanwhile. */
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
  return report.outcome === 'drawn' && report.undo !== 'lost' && report.oldKept === null && !report.misplaced && !report.wrongSize && !landingProblem(report);
}

/** The endings of a template run that leave the note as it was, so Draw can be tapped again when nothing was drawn first. */
const NOTE_UNCHANGED: TemplateOutcome[] = ['no-access', 'not-saved', 'not-read', 'unreadable', 'refused', 'layer-hidden', 'no-picture', 'not-kept', 'no-backup'];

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
  const made = r.page === 'update' ? 'The background was not changed' : 'No new page was made';
  const plain = made + (drewSomething ? ', and nothing else on this page changed.' : ', and this page is as it was.');
  switch (r.outcome) {
    case 'wrong-background':
    case 'no-picture':
    case 'page-not-added':
    case 'page-unsure':
    case 'not-read':
    case 'unreadable':
    case 'not-saved':
    case 'no-backup':
    case 'not-changed':
      return plain;
    case 'page-changed':
      return made + ', as this page changed meanwhile.';
    case 'layer-hidden':
      return `${made}, as the layer "${r.hiddenLayer ?? ''}" is hidden: show it and tap Draw again.`;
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
  }
  const short = noNewPageLine(made, parts.length > 0);
  if (short) {
    // The panels are lines on the panel layer now, under the user's panel lines, which the new page would have hidden.
    if (underOwnLines !== null) {
      const over = `The panels are on ${underOwnLines}; your own lines show over them.`;
      return [...parts, short.includes(', and ') ? short.split(', and ')[0] + '.' : short, over].join(' ');
    }
    return [...parts, short].join(' ');
  }
  const line = templateReportLine(made);
  // After lines were drawn, "nothing changed" would deny them: the template run changed nothing else (TASK-0090).
  parts.push(parts.length > 0 ? line.replace(/nothing changed/g, 'nothing else changed').replace(/Nothing changed/g, 'Nothing else changed') : line);
  return parts.join(' ');
}

/** Asked when Draw is tapped with "Layer" and the page's template has panels (TASK-0200), with the two buttons under it. */
export const REPLACE_TEMPLATE_QUESTION = "This page's template has panels on it. Replace it with a plain white background? Ruled lines or other things on it go too, and undo cannot bring it back.";
export const KEEP_TEMPLATE_WORD = 'Keep';
export const REPLACE_TEMPLATE_WORD = 'Replace';
/** Said after a "Replace" that stopped: the panels are on the page and the old template is still under them. */
export const TEMPLATE_NOT_REPLACED_TEXT = 'The panels are on the page, but the template was not replaced.';
