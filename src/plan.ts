/**
 * The rules of the plugin and every sentence its screens show. Nothing here calls the device or imports sn-plugin-lib, so it
 * is all unit-tested. The layouts are in layouts.ts, and the sorting for Clear is in clear.ts.
 */
import type {CutEnds, OwnLine, PageLines, PagePaint, SlantedLine, SnapKind, SplitWay} from './edits';
import type {Point, Rect, Size} from './geometry';
import type {Margins} from './layouts';
import {selectionRead} from './straightLines';
import {pageStrokeWalls, paintOrder, strokeBox} from './fastWalls';
import {CELL, PEN_UNITS_PER_PX, TEMPLATE_WALL_MIN_THICKNESS_PX, cellIn, emptyGrid, type CellGrid, type PageStroke} from './pixels';
import {stackRanks, tagMarkOf, wallKind, type PanelChoice, type PanelSources, type ReadElement, type WallEntry} from './panels';

/** The prefix of every line the plugin writes to the device log: `adb logcat -d -s ReactNativeJS | grep CPTIME`. */
export const LOG_PREFIX = 'CPTIME';

/**
 * The log line with the size of the plugin's window and of the main page's picture, in screen units, written once when the
 * main page first lays out its picture, so the tablet check can confirm the window size the layout assumes (TASK-0035).
 */
export function mainPageSizeLine(window: Size, picture: Size): string {
  const wh = (s: Size) => Math.round(s.width) + 'x' + Math.round(s.height);
  return LOG_PREFIX + ' main page: window ' + wh(window) + ', picture ' + wh(picture);
}

/**
 * The log line that says whether the page is new, so without a closed panel, and how long the look at the walls took
 * (TASK-0056). For example "CPTIME new page: yes, 6 ms".
 */
export function newPageLine(isNew: boolean, ms: number): string {
  return `${LOG_PREFIX} new page: ${isNew ? 'yes' : 'no'}, ${Math.round(ms)} ms`;
}

/**
 * The log line of the outlines measured after a press (FEAT-0011, TASK-0080): how many panels were measured, how many
 * were carried over from the plan before, and the time. For example "CPTIME outlines: 2 panels measured, 8 carried over, 30 ms".
 */
export function outlinesLine(measured: number, carried: number, ms: number): string {
  return `${LOG_PREFIX} outlines: ${plural(measured, 'panel', 'panels')} measured, ${carried} carried over, ${Math.round(ms)} ms`;
}

/**
 * The log line of the panels whose sides the main page measured while it waited for a tap (TASK-0085, twelfth round): how
 * many, the time in all, and the longest one, which is the most a tap waited. For example
 * "CPTIME while waiting: 6 panels measured, 120 ms, the longest 31 ms".
 */
export function whileWaitingLine(panels: number, ms: number, longest: number): string {
  return `${LOG_PREFIX} while waiting: ${plural(panels, 'panel', 'panels')} measured, ${Math.round(ms)} ms, the longest ${Math.round(longest)} ms`;
}

// ---- Working the plan out again (requests.ts, TASK-0058) ------------------------------------------------------------

/**
 * The log line of one working-out of the plan: how many requests the plan holds, the first one worked out (1 is the
 * oldest), and the time it took. For example "CPTIME replay: 10 requests, from request 3, 412 ms".
 */
export function replayLine(requests: number, from: number, ms: number): string {
  return `${LOG_PREFIX} replay: ${plural(requests, 'request', 'requests')}, from request ${from}, ${Math.round(ms)} ms`;
}

// ---- How long a tap takes (TASK-0076) --------------------------------------------------------------------------------

/**
 * The times of one tap on the plugin's pages, in ms. `handler`: the code that answers the tap. `plan`: the part of it, or of the
 * work after it, that works the plan out. `derived`: what the renders after the tap work out for the screen. `shown`: from the
 * tap until its last render reached the screen. `renders`: how many times the main page rendered for it. `steps`: how many
 * requests were worked out. `onCells`: how many panels the tap looked up on the cells because the kept outlines could not
 * tell (FEAT-0011); the line names them only when there are some. `wallsAfter`: how many times a plan whose last press was
 * worked out on outlines still read its walls of cells, because its kept panels could not answer (TASK-0081).
 */
export type TapTimes = {kind: string; handler: number; plan: number; derived: number; shown: number; renders: number; steps: number; onCells?: number; builds?: number; lineCells?: number; wallsAfter?: number; parts?: Record<string, number>};

/** A part of the plan or of a render is named on the tap's line when it took at least this long (TASK-0085). */
export const PART_LOG_MS = 20;

/** The parts that took PART_LOG_MS or more, longest first, such as "cells 412 ms, ways 96 ms"; empty when none did. */
export function partsText(parts: Record<string, number> | undefined): string {
  return Object.entries(parts ?? {})
    .filter(([, ms]) => ms >= PART_LOG_MS)
    .sort((a, b) => b[1] - a[1])
    .map(([name, ms]) => `${name} ${Math.round(ms)} ms`)
    .join(', ');
}

/**
 * The device log line of the work the main page does for a tap once the tap shows (TASK-0085): the outlines for the next
 * tap, whether Merge and Grid are offered. For example "CPTIME after add a line: outlines 120 ms, merge 35 ms".
 */
export function afterLine(kind: string, parts: Record<string, number>): string {
  const total = Object.values(parts).reduce((s, ms) => s + ms, 0);
  return `${LOG_PREFIX} after ${kind}: ${partsText(parts) || 'nothing over ' + PART_LOG_MS + ' ms'}, ${Math.round(total)} ms in all`;
}

/**
 * The device log line of one tap, such as "CPTIME tap time: move a line, handler 2 ms, plan 140 ms, derived 30 ms, shown
 * after 190 ms, 2 renders, 15 steps worked out", and ", 2 panels looked up on the cells" after it when the tap had to.
 * When a line, Grid or Layout of the tap had to paint the walls of the whole page, because no walls worked out before would
 * do (`stepWallsCounts` in stepWalls.ts), ", 3 whole paintings of the walls" ends it. Such a request paints only where its
 * lines lie otherwise (TASK-0081). When a line had to be worked out on the cells, because the kept outlines could not
 * tell (`cutFallbacks` in cutOutlines.ts), ", 2 lines worked out on the cells" follows. When a plan whose last press was
 * worked out on outlines still read its walls, ", walls read 1 time after an outlines press" comes last.
 * The screen's own e-ink refresh comes after "shown" and is not in it.
 */
export function tapTimeLine(t: TapTimes): string {
  const ms = (n: number) => Math.round(n) + ' ms';
  const onCells = t.onCells ? `, ${plural(t.onCells, 'panel', 'panels')} looked up on the cells` : '';
  const builds = t.builds ? `, ${plural(t.builds, 'whole painting', 'whole paintings')} of the walls` : '';
  const lineCells = t.lineCells ? `, ${plural(t.lineCells, 'line', 'lines')} worked out on the cells` : '';
  const wallsAfter = t.wallsAfter ? `, walls read ${plural(t.wallsAfter, 'time', 'times')} after an outlines press` : '';
  const parts = partsText(t.parts) ? `; parts: ${partsText(t.parts)}` : '';
  return `${LOG_PREFIX} tap time: ${t.kind}, handler ${ms(t.handler)}, plan ${ms(t.plan)}, derived ${ms(t.derived)}, shown after ${ms(t.shown)}, ${plural(t.renders, 'render', 'renders')}, ${plural(t.steps, 'step', 'steps')} worked out${onCells}${builds}${lineCells}${wallsAfter}${parts}`;
}

/** The device log line of one read of the device while the plugin opens, such as "CPTIME open: readLayers 120 ms". */
export function openReadLine(read: string, ms: number): string {
  return `${LOG_PREFIX} open: ${read} ${Math.round(ms)} ms`;
}

/** The device log line when the button press reaches the plugin and the opening starts (TASK-0092). */
export const OPEN_STARTED_LINE = `${LOG_PREFIX} open: started`;

/**
 * The device log line when the opened page first answers a tap: when the picture was set and when the page became usable,
 * both counted from the button press, such as "CPTIME open: page shown after 950 ms, usable after 1450 ms" (TASK-0092).
 */
export function usableLine(shownMs: number, usableMs: number): string {
  return `${LOG_PREFIX} open: page shown after ${Math.round(shownMs)} ms, usable after ${Math.round(usableMs)} ms`;
}

/** What the user did to an earlier request: moved a line, moved a border, changed something else, or took it off. */
export type EarlierChange = 'line' | 'border' | 'other' | 'remove';
/** What the later request does that can no longer be done. */
export type LaterWork = 'cut' | 'merge' | 'remove' | 'style' | 'move' | 'clear';
/** Why it can no longer be done: a panel gets too narrow, its panel is gone, its line misses a panel, or anything else. */
export type LaterProblem = 'narrow' | 'gone' | 'missed' | 'other';

const EARLIER_WORDS: Record<EarlierChange, string> = {
  line: 'The line cannot go there',
  border: 'The border cannot go there',
  other: 'This cannot be changed',
  remove: 'Merge cannot take this line off',
};
/** What was asked for after the change that now stands in the way, in the words of a user who does not know the plan. */
const LATER_WORDS: Record<LaterWork, string> = {
  cut: 'the cut you made',
  merge: 'the merge you made',
  remove: 'the borders you took off',
  style: 'the width or colour you picked',
  move: 'a border you moved',
  clear: 'the drawing you are clearing',
};

/**
 * The sentence when a change to an earlier request is refused because a request made after it could not be done any more.
 * It names what stands in the way and what the user can do about it.
 */
export function laterRefusedLine(change: EarlierChange, work: LaterWork, problem: LaterProblem, minPx: number): string {
  const thing = LATER_WORDS[work];
  const stands = `${thing} would not fit any more`;
  const reason = {
    narrow: `with ${thing} a panel would be narrower than ${minPx} px`,
    gone: stands,
    missed: 'a line you drew would miss a panel it cuts',
    other: stands,
  }[problem];
  const advice = change === 'line' || change === 'border' ? 'Move it less far, or take that back with Undo.' : 'Take that back with Undo first.';
  return `${EARLIER_WORDS[change]}: ${reason}. ${advice}`;
}

// ---- Layers ---------------------------------------------------------------------------------------------------------

/** The layer the panels go on when the page has it. */
export const PANELS_LAYER_NAME = 'Panels';

export type Layer = {name: string; layerId: number; isVisible?: boolean; isCurrentLayer?: boolean};

/** The background (template) layer's id; it is never listed or drawn on. */
export const BACKGROUND_LAYER_ID = -1;
/** The ids a layer the plugin makes can have: a page has Main Layer (0) and at most three more. */
export const EXTRA_LAYER_IDS = [1, 2, 3];

/** The layers a user can draw on: every layer except the background. */
export function pickableLayers(layers: Layer[]): Layer[] {
  return layers.filter(l => l.layerId !== BACKGROUND_LAYER_ID);
}

/** The layers in the order of the Supernote's Layers panel, top layer first, background left out. */
export function layersTopFirst(layers: Layer[]): Layer[] {
  return pickableLayers(layers);
}

/** The lowest of 1, 2 and 3 that no layer uses, or null when the page has all three. */
export function freeLayerId(layers: Layer[]): number | null {
  return EXTRA_LAYER_IDS.find(id => !layers.some(l => l.layerId === id)) ?? null;
}

/** The name a new layer starts with: "Panels", or "Panels 2", "Panels 3" when the page has that name. */
export function freshLayerName(layers: Layer[]): string {
  const names = new Set(pickableLayers(layers).map(l => l.name));
  if (!names.has(PANELS_LAYER_NAME)) {
    return PANELS_LAYER_NAME;
  }
  let n = 2;
  while (names.has(`${PANELS_LAYER_NAME} ${n}`)) {
    n++;
  }
  return `${PANELS_LAYER_NAME} ${n}`;
}

/** Which layer the panels go on: one the page has, or a new one with this name. */
export type LayerChoice = {kind: 'existing'; layerId: number} | {kind: 'new'; name: string};

/** What is picked on the page "Layer": the id of a layer the page has, or 'new' for a new layer. */
export type LayerPick = number | 'new';

/** The last line of the page "Layer", and what stands in the empty box for the name of a new layer. */
export const NEW_LAYER_LABEL = '+ New layer';
export const NEW_LAYER_NAME_HINT = 'Layer name';

/** The layer a pick on the page "Layer" means: an existing layer, or a new one with the name typed there. */
export function layerChoiceOf(pick: LayerPick, newName: string): LayerChoice {
  return pick === 'new' ? {kind: 'new', name: newName} : {kind: 'existing', layerId: pick};
}

/** The name the row "Draw on layer" shows: the layer Draw will use, or the name the new layer will get. */
export function layerRowValue(pick: LayerPick, newName: string, layers: Layer[]): string {
  if (pick === 'new') {
    return newName.trim() || NEW_LAYER_LABEL;
  }
  return layers.find(l => l.layerId === pick)?.name ?? NEW_LAYER_LABEL;
}

/**
 * The choice each time the screen opens: the layer called "Panels" when the page has it. Otherwise a new layer of that
 * name while an id of 1 to 3 is free. On a page with no free id, no new layer can be made, so it is the layer the user
 * was on (the current one), or the top layer.
 */
export function defaultLayerChoice(layers: Layer[]): LayerChoice {
  const usable = pickableLayers(layers);
  const found = usable.find(l => l.name === PANELS_LAYER_NAME);
  if (found) {
    return {kind: 'existing', layerId: found.layerId};
  }
  if (freeLayerId(layers) !== null || usable.length === 0) {
    return {kind: 'new', name: freshLayerName(layers)};
  }
  const start = usable.find(l => l.isCurrentLayer) ?? usable[0];
  return {kind: 'existing', layerId: start.layerId};
}

/**
 * The layer a choice means on this page, or null when it cannot be drawn on: an empty new name, an existing id the page no
 * longer has, or a new layer when no id of 1 to 3 is free. A new name the page already has means that layer. A really new
 * layer gets the LOWEST free id of 1 to 3.
 */
export function resolveLayerChoice(layers: Layer[], choice: LayerChoice): {layerId: number; name: string; exists: boolean} | null {
  const usable = pickableLayers(layers);
  if (choice.kind === 'existing') {
    const found = usable.find(l => l.layerId === choice.layerId);
    return found ? {layerId: found.layerId, name: found.name, exists: true} : null;
  }
  const name = choice.name.trim();
  if (name === '') {
    return null;
  }
  const same = usable.find(l => l.name === name);
  if (same) {
    return {layerId: same.layerId, name: same.name, exists: true};
  }
  const free = freeLayerId(layers);
  return free === null ? null : {layerId: free, name, exists: false};
}

export const NO_LAYERS_MESSAGE =
  "This is a real-time recognition note. These notes have no layers, so Comic Panels can't work in them. Use a standard note instead.";
export const NOTES_ONLY_MESSAGE = 'Comic Panels works in notes. It does not work in a PDF.';
export const NO_FREE_LAYER_MESSAGE = 'All three extra layers are in use, so no new layer can be made. Pick a layer from the list.';
export const EMPTY_LAYER_NAME_MESSAGE = 'Give the new layer a name.';
export const MISSING_LAYER_MESSAGE = 'The page no longer has the layer you picked. Pick a layer again.';
export const LAYER_NOT_MADE_MESSAGE = 'The Supernote did not make the new layer, so nothing was drawn.';

/** The error code the device gives when a plugin asks for the layers of a real-time recognition note. */
export const RECOGNITION_NOTE_ERROR_CODE = 804;

/** True for a Supernote note (layers, save and reload apply); false for a PDF or other document. */
export function isNoteFile(filePath: string): boolean {
  return filePath.toLowerCase().endsWith('.note');
}

/**
 * Whether the page can be drawn on, and the sentence to show. `layers` is null while a note's layers are still being read.
 * A note whose layer list holds only the background layer, or nothing, cannot be drawn on: that is a real-time
 * recognition note, which `readLayers` turns into an empty list.
 */
export function layersVerdict(layers: Layer[] | null, isNote: boolean): {canDraw: boolean; message: string | null} {
  if (!isNote) {
    return {canDraw: false, message: NOTES_ONLY_MESSAGE};
  }
  if (layers === null) {
    return {canDraw: false, message: null};
  }
  return pickableLayers(layers).length === 0 ? {canDraw: false, message: NO_LAYERS_MESSAGE} : {canDraw: true, message: null};
}

/** The sentence that says why a layer choice cannot be drawn on, or null when it can. */
export function layerProblem(layers: Layer[], choice: LayerChoice): string | null {
  if (resolveLayerChoice(layers, choice)) {
    return null;
  }
  if (choice.kind === 'existing') {
    return MISSING_LAYER_MESSAGE;
  }
  if (choice.name.trim() === '') {
    return EMPTY_LAYER_NAME_MESSAGE;
  }
  return NO_FREE_LAYER_MESSAGE;
}

/**
 * The line under the rows when the page has no free layer and no layer called "Panels": the panels start on an existing
 * layer, and this says why. Null otherwise.
 */
export function noFreeLayerLine(layers: Layer[], choice: LayerChoice): string | null {
  const usable = pickableLayers(layers);
  if (freeLayerId(layers) !== null || usable.length === 0 || usable.some(l => l.name === PANELS_LAYER_NAME)) {
    return null;
  }
  const target = resolveLayerChoice(layers, choice);
  return target
    ? `All three extra layers are in use, so no new layer can be made. The panels go on ${target.name}.`
    : NO_FREE_LAYER_MESSAGE;
}

// ---- The choices on the screen --------------------------------------------------------------------------------------

/** The pen colour a border has when no other is chosen: black. */
export const BORDER_PEN_COLOR = 0;

/**
 * The choices of the Border colour row: the name, the Supernote's pen colour, and the grey of its square on the screen
 * (TASK-0034). White is left out: the plugin tells its white marks from its borders by colour.
 */
export const BORDER_COLOURS = [
  {label: 'Black', penColor: 0, square: '#000000'},
  {label: 'Dark grey', penColor: 157, square: '#9d9d9d'},
  {label: 'Light grey', penColor: 201, square: '#c9c9c9'},
] as const;

/** A choice of the Border colour row. */
export type BorderColour = (typeof BORDER_COLOURS)[number];

/** The Border colour row starts on Black each time the plugin opens. */
export const DEFAULT_BORDER_COLOUR: BorderColour = BORDER_COLOURS[0];

/** How a planned line of each pen colour shows on the picture of the page. */
export const PEN_COLOUR_ON_SCREEN: Record<number, string> = {0: '#000000', 157: '#9d9d9d', 201: '#c9c9c9', 254: '#ffffff'};

/** The pen units the SDK takes for a line; it refuses less than 100. */
export const PEN_WIDTH_MIN = 100;

/**
 * The line widths: the Supernote's pen sizes 0.1 to 2.0 and the two thinner sizes 0.05 and 0.075, each as wide as the pen
 * of that size is drawn (pen units = measured pixels x 96). Thinnest first. The shared line-width standard, version 2.
 */
export const LINE_WIDTHS = [
  {size: 0.05, label: '0.05', units: 100, pixels: 'about 1 px'},
  {size: 0.075, label: '0.075', units: 144, pixels: 'about 1.5 px'},
  {size: 0.1, label: '0.1', units: 192, pixels: '2 px'},
  {size: 0.2, label: '0.2', units: 288, pixels: '3 px'},
  {size: 0.3, label: '0.3', units: 384, pixels: '4 px'},
  {size: 0.4, label: '0.4', units: 480, pixels: '5 px'},
  {size: 0.5, label: '0.5', units: 576, pixels: '6 px'},
  {size: 0.6, label: '0.6', units: 672, pixels: '7 px'},
  {size: 0.7, label: '0.7', units: 864, pixels: '9 px'},
  {size: 0.8, label: '0.8', units: 960, pixels: '10 px'},
  {size: 0.9, label: '0.9', units: 1056, pixels: '11 px'},
  {size: 1.0, label: '1.0', units: 1152, pixels: '12 px'},
  {size: 1.5, label: '1.5', units: 1728, pixels: '18 px'},
  {size: 2.0, label: '2.0', units: 2304, pixels: '24 px'},
];
export type LineWidth = (typeof LINE_WIDTHS)[number];

/**
 * The border widths the screen offers: 0.3 (4 px) and wider. A 3 px border is too thin to be found as a panel border once
 * it is part of a template (TASK-0032), so 0.2 is not offered (TASK-0045). LINE_WIDTHS keeps 0.2.
 */
export const BORDER_WIDTHS: LineWidth[] = LINE_WIDTHS.filter(w => w.size >= 0.3);
/**
 * The thinnest border line this plugin draws: 0.3, 4 px. A new line that would take the width of a thinner line already
 * on the page takes this width instead (TASK-0045).
 */
export const THINNEST_BORDER: LineWidth = BORDER_WIDTHS[0];
/** The width the screen starts on: 0.5. */
export const DEFAULT_BORDER_WIDTH: LineWidth = LINE_WIDTHS.find(w => w.size === 0.5) ?? BORDER_WIDTHS[0];
/**
 * The Border width choice that gives a split's new lines the width of the panel's template border (TASK-0031). Its value
 * is never a width.
 */
export const SAME_AS_TEMPLATE = 'template';
export const SAME_AS_TEMPLATE_LABEL = 'Same as template';
/** What the Border width row holds: a width, or "Same as template". */
export type BorderWidthChoice = LineWidth | typeof SAME_AS_TEMPLATE;
/** The choices of the Border width drop-down: each border width by its label, then "Same as template". */
export const BORDER_WIDTH_CHOICES: {value: number | typeof SAME_AS_TEMPLATE; label: string}[] = [
  ...BORDER_WIDTHS.map(w => ({value: w.size, label: w.label})),
  {value: SAME_AS_TEMPLATE, label: SAME_AS_TEMPLATE_LABEL},
];

/**
 * What the main page's Border width row holds for a value of its drop-down: "Same as template", the width of that size,
 * or the start width, 0.5, for a size the row does not offer, such as 0.2 (TASK-0045).
 */
export function borderWidthChoice(value: number | string): BorderWidthChoice {
  return value === SAME_AS_TEMPLATE ? SAME_AS_TEMPLATE : (BORDER_WIDTHS.find(w => w.size === value) ?? DEFAULT_BORDER_WIDTH);
}

/** What a settings row shows when the selected panels or lines differ (TASK-0061). It is no choice: picking it changes nothing. */
export const MIXED_LABEL = 'Mixed';
/** The value of "Mixed" in a drop-down, and of a width on the page that the row does not offer. */
export const NO_PICK = 'none';

/**
 * The Border width drop-down for what is selected (`settingsShown` in requests.ts): `units` is the width in pen units,
 * `SAME_AS_TEMPLATE`, 'mixed', or null when it cannot be told, which leaves the control empty. "Mixed", or a width on the page that
 * the row does not offer, such as a template border of 8 px, stands first in the list. `template` says whether "Same as
 * template" is offered.
 */
export function borderWidthRow(units: number | 'mixed' | typeof SAME_AS_TEMPLATE | null, template: boolean): {value: number | string | null; choices: {value: number | string | null; label: string}[]} {
  const offered = BORDER_WIDTH_CHOICES.filter(c => template || c.value !== SAME_AS_TEMPLATE);
  if (units === null || units === SAME_AS_TEMPLATE) {
    return {value: units, choices: offered};
  }
  const width = BORDER_WIDTHS.find(w => w.units === units);
  if (width) {
    return {value: width.size, choices: offered};
  }
  const label = units === 'mixed' ? MIXED_LABEL : LINE_WIDTHS.find(w => w.units === units)?.label ?? marginLabel(Math.round(units / PEN_UNITS_PER_PX));
  return {value: NO_PICK, choices: [{value: NO_PICK, label}, ...offered]};
}

/**
 * The message when "Same as template" finds no template border measured to the pixel on the panel, and the
 * new lines take another width (`templateWidths` in edits.ts).
 */
export function templateFallbackLine(px: number): string {
  return `No template border found here: new lines are ${px} px.`;
}

/** The message when "Same as template" takes the width of this plugin's own borders, such as 9 px (TASK-0164). */
export function ownWidthLine(px: number): string {
  return `New lines are ${px} px, as wide as borders the plugin drew on this page.`;
}

/** The "Across the border" choice: strokes that cross the border stay (Keep) or go too (Remove too). */
export type AcrossChoice = 'keep' | 'remove';
export const ACROSS_CHOICES: {value: AcrossChoice; label: string}[] = [
  {value: 'keep', label: 'Keep'},
  {value: 'remove', label: 'Remove too'},
];
export const ACROSS_DEFAULT: AcrossChoice = 'keep';

/** The rows of the main page and the pages it opens that have a name and a description. */
export type RowKey = 'layout' | 'margin' | 'gap' | 'width' | 'colour' | 'layer' | 'across';

export const ROW_NAMES: Record<RowKey, string> = {
  layout: 'Layout',
  margin: 'Margins',
  gap: 'Gaps',
  width: 'Border width',
  colour: 'Border colour',
  layer: 'Draw on layer',
  across: 'Across the border',
};

/** The longest row description, in characters, that fits on one line on the device. */
export const ROW_DESCRIPTION_MAX = 85;

/**
 * The one line under each row's name on Page set-up and the Clear page. The settings column shows only the names, to fit
 * beside the picture (TASK-0035); the README keeps these lines for its rows.
 */
export const ROW_DESCRIPTIONS: Record<RowKey | 'layers', string> = {
  layout: 'How the new panels sit in the panel. Tap to see each one drawn small.',
  margin: 'On a page with no panels, the space between each edge of the page and the new panels.',
  layers: 'Panels are found only from the lines on the ticked layers.',
  gap: 'The space between new panels: Horizontal from left to right, Vertical from top down.',
  width: "How wide the new borders are: a pen size, or the same as the template's borders.",
  colour: 'The colour of the new borders: black, dark grey or light grey.',
  layer: 'The new borders and the white marks go on this layer.',
  across: 'Keep leaves strokes that cross the border. Remove too clears them as well.',
};

/** The settings under the toolbar on the main page, top to bottom: they show and change what is selected (TASK-0065). */
export const MAIN_PAGE_ROWS: RowKey[] = ['width', 'colour', 'gap'];

/** The second row under the picture on the main page, and the title of the page it opens (TASK-0098). A title has a capital on every word. */
export const PAGE_SETUP_ROW = 'Page set-up';
/** The button of Page set-up that copies the column "This page" to "New pages" (TASK-0164). */
export const USE_FOR_NEW_PAGES_ROW = 'Use for new pages';
/** The two columns of values on Page set-up (TASK-0164). */
export const THIS_PAGE_COLUMN = 'This page';
export const NEW_PAGES_COLUMN = 'New pages';
/** The button of Page set-up that gives "This page" the values of "New pages", and the one for the defaults (TASK-0212). */
export const USE_FOR_THIS_PAGE_ROW = 'Use for this page';
export const RESET_ROW = 'Reset to defaults';
/** The sections of the table of Page set-up that have no name elsewhere. */
export const MARGINS_SECTION = 'Margins';
export const BORDERS_SECTION = 'Borders';
/** Said when "Use for this page" leaves the margins, since what is planned lies inside them. */
export const MARGINS_STAY_MESSAGE = 'The margins stay: planned panels lie inside them.';
/** Said too when the page's width is not in the list: which one new pages take. */
export function nearestWidthLine(label: string, px: number): string {
  return 'New pages take the border width ' + label + ", the nearest to this page's " + px + ' px.';
}
/** What the band says after that button: that the values were copied, and which of them the page itself does not show. */
export function takenMessage(missing: string[], outside: string[]): string {
  return [
    "New pages now start with this page's values.",
    missing.length > 0 ? 'Not on the page, so copied as shown: ' + missing.join(', ') + '.' : '',
    outside.length > 0 ? 'Outside the limits, so copied as shown: ' + outside.join(', ') + '.' : '',
  ]
    .filter(t => t !== '')
    .join(' ');
}
export const PAGE_SETUP_TITLE = 'Page Set-Up';
/**
 * What the row shows: what is chosen on Page set-up, such as "Margins 120 px. Panel layers: Background Layer, Panels." When the four margins differ, all four are named.
 */
export function pageSetupSummary({margins, panelLayers}: {margins: Margins; panelLayers: string}): string {
  const {top, left, bottom, right} = margins;
  const same = top === left && top === bottom && top === right;
  const sides = same ? `Margins ${marginLabel(top)}` : `Margins: top ${top}, left ${left}, bottom ${bottom}, right ${marginLabel(right)}`;
  return `${sides}. Panel layers: ${panelLayers}.`;
}

// ---- "Panels" and the saved templates (TASK-0120, TASK-0122) ---------------------------------------------------------

/** The row under the picture that chooses between a panel layer and a template: its name, which every text reads. */
export const PANELS_ROW = 'Draw panels in';

/** The row under the picture, the page it opens and the page "New" opens from there. */
export const TEMPLATES_ROW = 'Templates';
export const TEMPLATES_TITLE = 'Templates';
export const TEMPLATES_ROW_DESCRIPTION = 'Save this page as a template.';
export const NEW_TEMPLATE_TITLE = 'New Template';
export const NEW_TILE = 'New';
export const CANCEL_WORD = 'Cancel';
export const SAVE_WORD = 'Save';
export const RENAME_WORD = 'Rename';
export const DELETE_WORD = 'Delete';
export const SELECT_ALL_WORD = 'Select All';
export const OK_WORD = 'OK';
export const ADD_WORD = 'Add';
export const PREVIOUS_WORD = 'Previous';
export const NEXT_WORD = 'Next';
export const RENAME_TITLE = 'Rename the template';
export const RENAME_LINE = 'A name already there gets a number after it.';

/** The rows of "New Template". */
export const NAME_ROW = 'Name';
export const PAGE_TEMPLATE_TICK = "The page's template";
export const PANELS_TICK = 'Panels';
export const PANELS_TICK_DESCRIPTION = 'The border lines and white marks of Comic Panels, planned ones too.';
export const LAYER_TICK_DESCRIPTION = 'Everything on this layer that is yours.';
export const PICTURE_LINE = 'The picture of the template';
export const MAKING_PICTURE_MESSAGE = 'Making the picture…';
export const SAVING_TEMPLATE_MESSAGE = 'Saving the template…';
export const NAME_CHARACTER_LEFT_OUT = 'That character cannot be in a file name, so it was left out.';
export const NO_PICTURE_TICKED_MESSAGE = 'Tick something to put in the template.';
export const PANELS_IN_TEMPLATE_MESSAGE = "This page's template already draws panels, so they stay in the picture unless The page's template is unticked.";
export const START_AGAIN_TEMPLATE_MESSAGE = 'Start again leaves the old background out, so The page\'s template starts unticked.';
export const CLEARS_CHANGED_MESSAGE = 'The page changed since the planned Clear, so no picture was made.';

/** What the band says when the templates page could not do something. */
export const TEMPLATES_NOT_READ_MESSAGE = 'The templates in MyStyle/Comic Panels could not be read.';
export const TEMPLATES_READING_MESSAGE = 'Reading the templates…';
export const TEMPLATES_HINT_MESSAGE = 'Tap a template to add a page with it. Hold one to rename or delete it.';
export const NO_TEMPLATES_MESSAGE = 'Tap New to save this page as a template.';
export const ADDING_PAGE_MESSAGE = 'Adding the page…';
export const DELETING_MESSAGE = 'Deleting…';
export const RENAMING_MESSAGE = 'Renaming…';
export function tickedTemplatesMessage(n: number): string {
  return n === 0 ? 'No template ticked.' : n === 1 ? '1 template ticked.' : `${n} templates ticked.`;
}
export const DELETE_NOT_ALLOWED_MESSAGE = 'Comic Panels was not allowed to delete files, so nothing changed.';
export const RENAME_FAILED_MESSAGE = 'The template could not be renamed.';
export function renameLeftMessage(name: string): string {
  return `The template could not be renamed. A file "${name}.png" may be left there; you can delete it.`;
}
export function deleteFailedMessage(names: string[]): string {
  return `${names.map(n => '"' + n + '"').join(', ')} could not be deleted.`;
}
export function deleteTemplatesQuestion(names: string[]): string {
  return names.length === 1 ? `Delete the template "${names[0]}"? This cannot be undone.` : `Delete ${names.length} templates? This cannot be undone.`;
}
export const ADD_TEMPLATE_PAGE_QUESTION = "Add a page with this template after this one? The Supernote's undo cannot take the new page back; you can delete it yourself.";
export const ADD_PAGE_NOT_ALLOWED_MESSAGE = 'Comic Panels was not allowed to read and write the note, so no page was added.';
export const ADD_PAGE_NOT_SAVED_MESSAGE = 'The note could not be saved first, so no page was added.';
export const ADD_PAGE_FAILED_MESSAGE = 'The Supernote did not add the page.';
export function addedTemplatePageMessage(page: number, name: string): string {
  return `Page ${page} was added with the template "${name}". This page stays open.`;
}

/** The names of the four margin drop-downs, in the order the main page shows them: Top and Left, then Bottom and Right. */
export const MARGIN_SIDE_NAMES = {top: 'Top', left: 'Left', bottom: 'Bottom', right: 'Right'};
/** A margin as its drop-down shows it, such as "120 px". */
export function marginLabel(px: number): string {
  return px + ' px';
}

/**
 * The names of the two gaps (TASK-0208, decided 2026-12-31): "Horizontal" is the gap between panels on top of each
 * other, which runs from left to right as a line of "Horizontal line" does, and "Vertical" the gap between panels side by
 * side. The keys say how the panels stand (`sideBySide`, `stacked`), and settings.json keeps each value under its key.
 */
export const GAP_NAMES = {sideBySide: 'Vertical', stacked: 'Horizontal'};
/** The names a screen reader gives the two gap drop-downs. */
export const GAP_DROP_DOWN_NAMES = {sideBySide: 'Vertical gap', stacked: 'Horizontal gap'};

/** The word at the right of the main page's title bar: the one control that changes the note. */
export const DRAW_BUTTON_LABEL = 'Draw';
/** The word at the left of that bar: Cancel leaves the note as it was; Close is there after a Draw that changed the note. */
export const CANCEL_LABEL = 'Cancel';
export const CLOSE_LABEL = 'Close';
export const SCREEN_TITLE = 'Comic Panels';
export const CLEAR_PAGE_TITLE = 'Clear Drawing';
/** The title of the page the "?" of the band opens (TASK-0099). */
export const HELP_TITLE = 'Comic Panels Help';
/** The titles of the page Layout opens and of the page the row "Draw on layer" opens. Border width has no page: it is a drop-down. */
export const SUBPAGE_TITLES = {layout: 'Layout', layer: 'Layer'};

/** The band of the list of layouts on a page with panels (TASK-0103): a pick replaces them, and Undo brings them back. */
export const LAYOUT_REPLACES_MESSAGE = 'A layout replaces every panel on this page.';
/** The second sentence when the template's own panels stay in the page's background, because Draw does not rebuild the background. */
export const LAYOUT_TEMPLATE_STAYS_MESSAGE = "The template's panels stay in the background. To leave them out, choose Template under the picture.";
/** The band of the list of layouts: `replaces` when the page has panels, `templateStays` when the template's panels would stay behind the new ones. */
export function layoutBandLine(replaces: boolean, templateStays: boolean): string {
  return [replaces ? LAYOUT_REPLACES_MESSAGE : '', templateStays ? LAYOUT_TEMPLATE_STAYS_MESSAGE : ''].filter(s => s !== '').join(' ');
}

/** The row of the working page with the ticked layers, and the title of the list it opens. */
export const PANEL_LAYERS_ROW = 'Panel layers';
export const PANEL_LAYERS_TITLE = 'Panel Layers';
export const SELECT_HINT_MESSAGE = 'Tap a panel to select it. Tap it again to unselect it.';
export const NOTHING_TICKED_MESSAGE = 'Nothing is ticked. Tick a layer under Panel layers, so the panels can be found.';
export const NO_PANEL_THERE_MESSAGE = 'No panel was found there. Tap inside a panel.';
export const CLEAR_TICK_MESSAGE = 'Tick a layer to choose what to clear. Nothing is removed until a layer is ticked.';
export const CLEAR_PAGE_NOTE = 'Nothing is removed on this page. Go back with ‹ to plan the clear, and Draw removes the drawing.';
export const PICTURE_FAILED_MESSAGE = 'The picture of the page could not be shown. The panels are drawn as outlines instead.';
/** The title while Draw runs, and the band until its first step is known. */
export const DRAWING_MESSAGE = 'Drawing…';
export const COPY_FIRST_MESSAGE = 'Draw removes this drawing from the page. Make a copy of the note first, at least the first time.';
export const READING_TEMPLATE_MESSAGE = 'Reading the template…';
export const READING_PAGE_MESSAGE = 'Reading the page…';
export const PANEL_SEARCH_MESSAGE = 'Looking for the panel…';
/** Shown for one frame before the plan is worked out again, which freezes the page for as long as it takes (TASK-0058). */
export const WORKING_OUT_MESSAGE = 'Working it out…';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

// ---- The main page: selection, tools, Merge, Remove and Undo ---------------------------------------------------------

/** The words in front of the band, without a full stop: "No panel selected", "1 panel selected", "2 panels selected". */
export function selectionLine(count: number): string {
  if (count <= 0) {
    return 'No panel selected';
  }
  return count === 1 ? '1 panel selected' : `${count} panels selected`;
}

/** The names of the toolbar's buttons that work on the selection, and of Clear drawing, Undo and Redo. Select all and Deselect all are two buttons, each grey when it would change nothing (TASK-0101). Merge takes off a selected line, and Border off the borders of the selected panels (TASK-0111). */
export const SELECTION_BUTTONS = {selectAll: 'Select all', deselectAll: 'Deselect all', merge: 'Merge', borderOff: 'Border off', clear: 'Clear drawing', undo: 'Undo', redo: 'Redo'};
/** The band after Select all on a page where the kept outlines hold no panel. */
export const NO_PANEL_ON_PAGE_MESSAGE = 'No panel was found on this page.';
/**
 * The tools beside the two line buttons. Grid shows Columns and Rows, Layout opens the list of layouts, and Start again plans
 * an empty page (TASK-0062). "Outer border" draws the border of the area inside the margins, which Columns and Rows at 1
 * cannot ask for, since both show 1 there already.
 */
export const TOOL_LABELS = {grid: 'Grid', layout: 'Layout', start: 'Start again', outer: 'Outer border'};

// ---- Changes of borders already on the page (TASK-0039 to TASK-0042) ---------------------------------------------------

export const SELECT_PANEL_FIRST_MESSAGE = 'Select a panel on the main page first.';
/** A tap on an empty place beside a slanted border (TASK-0108). */
export const SLANTED_SPOT_MESSAGE = 'A border beside this empty place is slanted, so it cannot be used.';
export const SHARED_SIDE_STAYS_MESSAGE = 'One side is also the border of the panel next to it, so it stays. Merge the two panels to remove it.';
export const NOT_FOUR_REMOVE_MESSAGE = 'The border of this panel is not straight, so it cannot be taken off.';
export const NOTHING_DRAWN_MESSAGE = 'Comic Panels has drawn nothing on the ticked layers, so there is nothing to take away.';
export const TEMPLATE_PANELS_STAY_MESSAGE = "The template's panels stay. Select them and choose Border off to cover their borders in white.";
export const SHARED_SIDE_STYLE_MESSAGE = 'One side is shared with the panel next to it, so it changes for both.';
export const NOT_FOUR_STYLE_MESSAGE = 'This panel does not have four straight sides, so only the lines Comic Panels drew can change.';
export const SAME_STYLE_MESSAGE = 'The borders already have this width and colour.';

/** How far a border has moved: "0 px", "+24 px" or "−12 px" (TASK-0041). */
export function moveLabel(px: number): string {
  const n = Math.round(px);
  return n === 0 ? '0 px' : `${n > 0 ? '+' : '−'}${Math.abs(n)} px`;
}
export const MOVE_BORDER_HINT_MESSAGE = 'Move the border with − and +, or drag the round handle in the picture.';
/** The move would leave a panel narrower than the smallest panel (TASK-0041). */
export function moveTooNarrowLine(minPx: number): string {
  return `The border cannot go there: a panel would be narrower than ${minPx} px.`;
}
export const MOVE_INTO_PANEL_MESSAGE = 'The border cannot go there: it would run into another panel.';
export const MOVE_PAST_EDGE_MESSAGE = 'The border cannot go there: it would run past the edge of the page.';
/** The panels on the two sides of a border, and all further along that join them, do not end at the same places (TASK-0173). */
export const MOVE_NOT_ALONE_MESSAGE = 'The two sides of this border do not end level. Cut or merge panels until they do.';
export const MOVE_ACROSS_NOT_FOUR_MESSAGE = 'The panel across this border does not have four straight sides, so the border cannot move.';
export const MOVE_NOT_FOUR_MESSAGE = 'This panel does not have four straight sides, so its border cannot be moved.';
export const MOVE_NO_BORDER_MESSAGE = 'This side has no border to move.';
export const MOVE_SLANTED_SIDE_MESSAGE = 'This side is slanted, and only level and upright sides can move. Merge the two panels and cut again to change the slant.';
/** Why the end grips of a border on the page are left out, or a change of its slant is refused (TASK-0060). */
export const PAIR_NOT_FOUR_MESSAGE = 'The two panels beside this border do not have four straight sides together, so its slant cannot change.';
/** A border with no panel across it cannot be slanted or moved slanted while a side at its end is slanted too (TASK-0105). */
export const OUTER_SLANT_SIDES_MESSAGE = 'A side beside this border is slanted, so this border cannot be slanted.';
export const EDGE_PANEL_BETWEEN_MESSAGE = 'Another panel lies between this side and the page edge, so the side cannot go out to the edge.';
/** Why a side held at the page edge has no end grips, and what a press that cannot work on it says (TASK-0116). */
export const EDGE_SIDE_MESSAGE = 'This side is at the page edge. Drag its round grip into the panel to bring it back.';
export const EDGE_ALREADY_MESSAGE = 'This side is already at the edge of the page.';
export const EDGE_NOT_FOUR_MESSAGE = 'This panel does not have four straight sides, so a side cannot be pushed out.';

/**
 * The device log line of one change of borders on the page (TASK-0039, TASK-0040): the change, how many panels, the black
 * lines and white marks it plans, the lines of this plugin it takes away, and its sentence when it plans nothing. For
 * example "CPTIME edit preview: remove selected panels, 1 panel, 0 black lines, 4 white marks, 0 taken away".
 */
export function editPreviewLogLine(what: string, panels: number, n: {black: number; white: number; taken: number} | {message: string}): string {
  const head = `${LOG_PREFIX} edit preview: ${what}, ${plural(panels, 'panel', 'panels')}`;
  if ('message' in n) {
    return `${head}, nothing planned: ${n.message}`;
  }
  return `${head}, ${plural(n.black, 'black line', 'black lines')}, ${plural(n.white, 'white mark', 'white marks')}, ${n.taken} taken away`;
}

/**
 * The device log line of one change of a border that is on the page (TASK-0060): what was done with it, the black lines and
 * white marks it draws, and the lines of this plugin it takes away; or that it was refused, with its sentence. For example
 * "CPTIME border: moved +40 px, 6 black lines, 0 white marks, 6 taken away".
 */
export function borderLogLine(what: string, n: {black: number; white: number; taken: number} | {message: string}): string {
  if ('message' in n) {
    return `${LOG_PREFIX} border: ${what}: ${n.message}`;
  }
  return `${LOG_PREFIX} border: ${what}, ${plural(n.black, 'black line', 'black lines')}, ${plural(n.white, 'white mark', 'white marks')}, ${n.taken} taken away`;
}

/** The two rows of Grid: how many panels from left to right, and how many from top to bottom. */
export const GRID_ROW_NAMES = {across: 'Columns', down: 'Rows'};

/** Where a snapped line lies, as the band names it (TASK-0038). */
export const SNAP_WORDS: Record<SnapKind, string> = {
  middle: 'in the middle',
  third: 'at one third',
  'two-thirds': 'at two thirds',
  quarter: 'at one quarter',
  'three-quarters': 'at three quarters',
  gap: 'in line with another gap',
  border: 'in line with the outer border of another panel',
  margin: 'on the margin',
  corner: 'in line with a gap or a corner',
};
/**
 * The names of the two ends of a line (TASK-0038): a line between panels side by side runs from the top to
 * the bottom, a line between panels one above the other from the left to the right.
 */
export const POSITION_END_NAMES = {sideBySide: {from: 'Top end', to: 'Bottom end'}, stacked: {from: 'Left end', to: 'Right end'}};
/** A position in the readout, such as "412 px"; "–" when there is none. */
export function positionLabel(px: number | null): string {
  return px === null ? '–' : `${Math.round(px)} px`;
}
/** The angle of a held line, such as "15°" or "−2.5°": whole degrees, or one decimal (`heldNumbers` in edits.ts, TASK-0059). */
export function angleLabel(degrees: number): string {
  const tenths = Math.round(Math.abs(degrees) * 10);
  return `${degrees < 0 && tenths > 0 ? '−' : ''}${tenths / 10}°`;
}
/** The name of the row that moves the selected point of a line (TASK-0205). */
export const SELECTED_NAME = 'Selected';
/** The name of the row under it, which turns the line to whole degrees (TASK-0206). */
export const ANGLE_NAME = 'Angle';
/** The names of the sections at the foot of the column, each on a line across it (TASK-0208). */
export const SECTION_NAMES = {gaps: 'Gaps', line: 'Line', grid: 'Grid'};
/** The names of the three grips of a selected line (TASK-0064). */
export const GRIP_NAMES = {
  sideBySide: {...POSITION_END_NAMES.sideBySide, middle: 'Middle of the line'},
  stacked: {...POSITION_END_NAMES.stacked, middle: 'Middle of the line'},
};
/** The buttons that add a line at the next tap, and the band while one of them is on (TASK-0064). */
export const ADD_LINE_LABELS = {sideBySide: 'Vertical line', stacked: 'Horizontal line'};
export const ADD_LINE_HINT_MESSAGE = 'Tap where the line should go';
/** The band with no panel selected: the line cuts every panel it crosses (TASK-0106). Short, so that it takes two lines (TASK-0177). */
export const ADD_LINE_ANY_BAND = ADD_LINE_HINT_MESSAGE + '. It cuts every panel it crosses. To cut one, tap it before the button.';
/**
 * The band while a line button is on: what the line will cut, by the number of panels selected (TASK-0106). Under a warning
 * only that is said, in one line, so that the band does not grow and move the page (TASK-0177).
 */
export function addLineBand(selected: number, underWarning = false): string {
  const cut = selected === 0 ? 'The line cuts every panel it crosses.' : selected === 1 ? 'The line cuts the selected panel.' : `The line cuts the ${selected} selected panels.`;
  if (underWarning) {
    return cut;
  }
  return selected === 0 ? ADD_LINE_ANY_BAND : ADD_LINE_HINT_MESSAGE + '. ' + cut;
}
/** The Snap button: it is black while Snap is on (TASK-0064). */
export const SNAP_LABEL = 'Snap';
/** How near a line a tap selects it, in page pixels: beside its gap; in the gap it always does. */
export const LINE_REACH_PX = 24;
/** The band while a line is selected. */
export const LINE_SELECTED_MESSAGE = 'A line is selected. Drag a round grip to move it, or use − and +.';
/** The band after a line was added or moved and Snap put it somewhere: the place it snapped to, or its angle; '' when it did not snap. */
export function lineSnappedLine(snapped: SnapKind | null, degrees: number | null): string {
  return snapped === 'corner' ? `One end is ${SNAP_WORDS.corner}.` : snapped ? `The line is ${SNAP_WORDS[snapped]}.` : degrees !== null ? `The line is at ${angleLabel(degrees)}.` : '';
}
/** Why a tap on a border selects nothing: a panel beside it has another shape than four straight sides (TASK-0064). */
export const BORDER_NOT_HELD_MESSAGE = 'This border cannot be selected, because a panel beside it does not have four straight sides.';
/** Why Merge leaves a line where it is, when merging the panels beside it would leave another shape (TASK-0064). */
export const LINE_NOT_REMOVED_MESSAGE = 'Merge cannot take this line off, because another line ends on it. Merge that line first.';
/** Why Merge leaves a selected border that has no panel across it (TASK-0111). */
export const OUTER_LINE_MESSAGE = 'This border has no panel beyond it, so there is nothing to merge.';
/** A border in line with the dragged one that is not there any more when its turn comes (TASK-0107). */
export const LINE_NOT_MOVED_TOGETHER_MESSAGE = 'A border in line with this one could not be moved, so nothing moved.';
/** The sentence when a cut of the other direction would cross a slanted cut (TASK-0036). */
export const SLANTED_CROSS_MESSAGE = 'A slanted cut cannot be crossed. Make it straight or take it off first.';
export const NOT_RECTANGLE_MESSAGE = 'This panel does not have four straight sides, so it cannot be split. It can be merged or cleared.';
/** The sentence for a panel with a slanted side that could not be measured: a curved or ragged border (TASK-0067). */
export const SLANTED_NOT_OWN_MESSAGE = 'This panel has a slanted side that could not be measured as one straight border of even width, so it cannot be split or merged.';
/** The sentences for a line across the selected panels that cannot go where it was put (`planPageLine`, TASK-0057). */
export const LINE_NO_PANEL_MESSAGE = 'The line crosses none of the selected panels, so nothing was cut.';
export const VERTICAL_LINE_SIDES_MESSAGE = 'The line cannot go there: a vertical line must run from the top to the bottom of every selected panel it crosses.';
export const HORIZONTAL_LINE_SIDES_MESSAGE = 'The line cannot go there: a horizontal line must run from the left to the right of every selected panel it crosses.';
/** The same three sentences for a line added with no panel selected, which cuts every panel it crosses (TASK-0106). */
export const LINE_NO_PANEL_ANY_MESSAGE = 'The line crosses no panel, so nothing was cut.';
export const VERTICAL_LINE_ANY_SIDES_MESSAGE = 'The line cannot go there: a vertical line must run from the top to the bottom of every panel it crosses.';
export const HORIZONTAL_LINE_ANY_SIDES_MESSAGE = 'The line cannot go there: a horizontal line must run from the left to the right of every panel it crosses.';
/** Why a line added across several selected panels left one of them as it was, while it cut others (TASK-0087). */
export const VERTICAL_LINE_LEFT_MESSAGE = 'A vertical line cuts a panel only where it runs from its top to its bottom.';
export const HORIZONTAL_LINE_LEFT_MESSAGE = 'A horizontal line cuts a panel only where it runs from its left side to its right side.';
/** Why a planned line that was moved cannot go where it was let go: it must still cut each panel it cuts, and only those (TASK-0087). */
export const MOVED_VERTICAL_LINE_SIDES_MESSAGE = 'The line cannot go there: a vertical line must run from the top to the bottom of each panel it cuts.';
export const MOVED_HORIZONTAL_LINE_SIDES_MESSAGE = 'The line cannot go there: a horizontal line must run from the left to the right of each panel it cuts.';
export const MOVED_LINE_MISSED_MESSAGE = 'The line cannot go there: it would no longer cross every panel it cuts.';
export function lineTooNarrowLine(minPx: number): string {
  return `The line cannot go there: a part of a panel would be narrower than ${minPx} px.`;
}
/** The sentence when a gap is too narrow for the Border width (`gapTooNarrow` in edits.ts). */
/** A pick on Gaps that did not reach every gap beside the selected panels (TASK-0220). */
export const GAPS_STAY_MESSAGE = 'Some gaps beside the selected panels stay as they are.';
export const GAP_TOO_NARROW_MESSAGE = 'The gap is too narrow for this Border width, so the two lines would touch. Choose a wider gap or a thinner border.';
export const PANEL_TOO_SMALL_MESSAGE = 'This panel is too small to split this way. Choose fewer panels or a narrower gap.';
export const MERGE_TWO_MESSAGE = 'Select two or more panels that touch, then tap Merge.';
/** Merge across a gap with a slanted border on one side only, when that border is not one of this plugin's lines (TASK-0067). */
export const MERGE_SLANTED_GAP_MESSAGE = 'These panels cannot be merged. The gap between them is slanted on one side only.';
export const NOT_NEIGHBOURS_MESSAGE = 'These panels cannot be merged. Each one must touch another across one gap.';

/** The sentence after a split that some selected panels refused: how many were split, and why the rest were not. */
export function splitRefusedLine(split: number, refused: number, reason: string): string {
  const left = refused === 1 ? '1 panel was left as it was.' : `${refused} panels were left as they were.`;
  return `Split ${plural(split, 'panel', 'panels')}; ${left} ${reason}`;
}

/**
 * A way to split in a log line, such as "grid 3 across 1 down", "layout grid2x2", "tap vertical, 2 cuts at 0.42 and
 * 0.6 to 0.7" (each cut's ends as shares along the border, one number for a straight cut) or "none". Placed cuts that run both
 * ways name the direction of each group, such as "tap 3 cuts, vertical at 0.25 and 0.6, horizontal at 0.5".
 */
export function splitWayLogText(way: SplitWay | null): string {
  if (!way) {
    return 'none';
  }
  switch (way.kind) {
    case 'grid':
      return `grid ${way.across} across ${way.down} down`;
    case 'layout':
      return 'layout ' + way.layout;
    default: {
      const at = (cuts: CutEnds[]) => cuts.map(c => (c.from === c.to ? `${round2(c.from)}` : `${round2(c.from)} to ${round2(c.to)}`)).join(' and ');
      const directions = (['sideBySide', 'stacked'] as const).filter(d => way.cuts.some(c => c.direction === d));
      if (directions.length === 0) {
        return 'tap, 0 cuts';
      }
      if (directions.length === 1) {
        return `tap ${directionLogText(directions[0])}, ${plural(way.cuts.length, 'cut', 'cuts')} at ${at(way.cuts)}`;
      }
      const groups = directions.map(d => `${directionLogText(d)} at ${at(way.cuts.filter(c => c.direction === d))}`);
      return `tap ${plural(way.cuts.length, 'cut', 'cuts')}, ${groups.join(', ')}`;
    }
  }
}

const round2 = (v: number) => Math.round(v * 100) / 100;
const directionLogText = (d: 'sideBySide' | 'stacked') => (d === 'sideBySide' ? 'vertical' : 'horizontal');

/** How many white marks a plan has, and how many of them are slanted when some are: "3 white marks (1 slanted)" (TASK-0067). */
const whiteMarksText = (n: number, slanted: number = 0) => plural(n, 'white mark', 'white marks') + (slanted > 0 ? ` (${slanted} slanted)` : '');

/**
 * The device log line of one Grid or Layout planned: the way, how many panels it splits and leaves as they were,
 * the black lines and white marks it plans, the lines of this plugin it takes away, and how many changes were planned before
 * it. For example "CPTIME split preview: grid 2 across 1 down, 1 split, 0 left, 2 black lines,
 * 2 white marks, 0 taken away, 1 earlier change shown". When some of the panels split have a slanted side, the line says how
 * many after the number split, as in "1 split, 1 with a slanted side, 0 left" (TASK-0037). Slanted white marks are counted
 * after the white marks, as in "3 white marks (1 slanted)" (TASK-0067).
 */
export function splitPreviewLogLine(
  way: SplitWay | null,
  n: {split: number; left: number; black: number; white: number; whiteSlanted?: number; taken: number; earlier: number; slanted?: number},
): string {
  const lines = `${plural(n.black, 'black line', 'black lines')}, ${whiteMarksText(n.white, n.whiteSlanted)}`;
  const slanted = n.slanted ? `, ${n.slanted} with a slanted side` : '';
  return `${LOG_PREFIX} split preview: ${splitWayLogText(way)}, ${n.split} split${slanted}, ${n.left} left, ${lines}, ${n.taken} taken away, ${plural(n.earlier, 'earlier change', 'earlier changes')} shown`;
}

/**
 * The device log line of one merge planned on the main page: how many panels, how many of the gaps between them are
 * slanted, the black lines and white marks it plans, and the lines of this plugin it takes away (TASK-0037). For example
 * "CPTIME merge: 2 panels, 1 slanted gap, 2 black lines, 0 white marks, 6 taken away". A merge refused gives its sentence
 * instead of the lines.
 */
export function mergeLogLine(panels: number, outcome: {slantedGaps: number; black: number; white: number; whiteSlanted?: number; taken: number} | {message: string}): string {
  if ('message' in outcome) {
    return `${LOG_PREFIX} merge: ${plural(panels, 'panel', 'panels')}, refused: ${outcome.message}`;
  }
  const lines = `${plural(outcome.black, 'black line', 'black lines')}, ${whiteMarksText(outcome.white, outcome.whiteSlanted)}`;
  return `${LOG_PREFIX} merge: ${plural(panels, 'panel', 'panels')}, ${plural(outcome.slantedGaps, 'slanted gap', 'slanted gaps')}, ${lines}, ${outcome.taken} taken away`;
}

/** The line on the Clear page that says how many items Draw removes from the selected panels. */
export function clearPageCountLine(items: number, panels: number): string {
  return `Draw removes ${plural(items, 'item', 'items')} from ${plural(panels, 'panel', 'panels')}.`;
}

/** The label over a panel on the picture that has a clear planned: how many items Draw removes from it. */
export function clearCountLabel(count: number): string {
  return `${count} to clear`;
}

/** How many changes are planned, by kind, and how many items the planned clears remove. */
export type PlanCounts = {
  splits: number;
  merges: number;
  removals?: number;
  styles?: number;
  moves?: number;
  edges?: number;
  clears: number;
  items: number;
};

/**
 * The band of the main page while something is planned, such as "Planned: 1 split and 1 clear (3 items). Tap Draw
 * to put them on the note." Empty when nothing is planned.
 */
export function plannedLine(counts: PlanCounts): string {
  const parts = [
    counts.splits > 0 ? plural(counts.splits, 'split', 'splits') : '',
    counts.merges > 0 ? plural(counts.merges, 'merge', 'merges') : '',
    (counts.removals ?? 0) > 0 ? plural(counts.removals ?? 0, 'removal', 'removals') : '',
    (counts.styles ?? 0) > 0 ? plural(counts.styles ?? 0, 'border style change', 'border style changes') : '',
    (counts.moves ?? 0) > 0 ? plural(counts.moves ?? 0, 'border move', 'border moves') : '',
    (counts.edges ?? 0) > 0 ? plural(counts.edges ?? 0, 'side to the page edge', 'sides to the page edge') : '',
    counts.clears > 0 ? `${plural(counts.clears, 'clear', 'clears')} (${plural(counts.items, 'item', 'items')})` : '',
  ].filter(Boolean);
  if (parts.length === 0) {
    return '';
  }
  const list = parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
  return `Planned: ${list}. Tap Draw to put them on the note.`;
}

// ---- Warnings in the band -------------------------------------------------------------------------------------------

/*
 * What the band warns of before Draw, which closes the screen: the texts here are warnings, shown with the warning sign of
 * `StatusBand` (TASK-0133). Every other text of the band is an ordinary message.
 */

/**
 * "Layer on top" leaves an old border in sight inside a panel (TASK-0131): where it is, and what the user can do. A plugin
 * cannot hide the Background Layer, the user can (TASK-0136); the panel layer holds every border by then.
 */
export function oldBorderWarning({template, layers}: {template: boolean; layers: string[]}): string {
  const theirs = layers.join(' and ');
  if (template && theirs) {
    return `Old borders stay: the template and ${theirs}. Change both.`;
  }
  if (theirs) {
    return `An old border stays: your line on ${theirs}. Erase it.`;
  }
  return template ? 'An old border stays: it is in the template. Hide the Background Layer.' : '';
}

/** Why one undo will not take the coming Draw back, as far as it is known beforehand (TASK-0132). */
export function noUndoWarning(undo: UndoWay | null): string {
  const why: Partial<Record<UndoWay, string>> = {
    clears: 'it removes drawing',
    layers: 'old lines are on another layer',
    spread: 'old lines are on two layers',
    neighbours: 'a line lies too close',
    strokes: 'drawing lies between the old lines',
    'no-lasso': 'the old lines cannot be selected',
    'new-layer': 'it makes a new layer',
  };
  const because = undo ? why[undo] : undefined;
  return because ? `Undo cannot take this Draw back: ${because}.` : '';
}

// ---- Tags on the lines ----------------------------------------------------------------------------------------------

/** The mark this plugin writes into the `userData` of every element it draws: its letters and the format version. */
export const TAG_MARK = 'cp1';
const ID_PATTERN = /^[0-9a-z]{6}$/;

/** A new id for one tap on "Draw panels": six characters of 0-9 and a-z. */
export function newDrawingId(random: () => number = Math.random): string {
  return Math.floor(random() * 36 ** 6)
    .toString(36)
    .padStart(6, '0');
}

/** The text for an element's `userData`: the mark, the drawing id and the part, such as `cp1|k3x9a2|p1`. */
export function writeTag(id: string, part: string, mark: string = TAG_MARK): string {
  return [mark, id, part].join('|');
}

export type Tag = {mark: string; id: string; part: string; settings: string};

/** The tag in an element's `userData`, or null when it holds something else. */
export function readTag(userData: unknown): Tag | null {
  if (typeof userData !== 'string') {
    return null;
  }
  const [mark, id, part, ...rest] = userData.split('|');
  if (!/^[a-z]+[0-9]+$/.test(mark ?? '') || !ID_PATTERN.test(id ?? '') || !part) {
    return null;
  }
  return {mark, id, part, settings: rest.join('|')};
}

/** True for this plugin's own mark, in any format version (`cp1`, `cp2`…). */
export function isOwnMark(mark: string): boolean {
  return /^cp[0-9]+$/.test(mark);
}

/**
 * The part of a white mark's tag starts with this letter, such as `cp1|k3x9a2|w1`. A white mark is a white straight line
 * this plugin draws over part of an old border. Black lines have parts that start with "b".
 */
export const WHITE_MARK_PART = 'w';

/** True for the part of a white mark's tag: "w" and a number, such as `w1`. */
export function isWhiteMarkPart(part: string): boolean {
  return new RegExp('^' + WHITE_MARK_PART + '[0-9]+$').test(part);
}

/**
 * The part of a white gap line's tag: "g" and a number, such as `g1` (TASK-0121). Gap lines are the white lines Draw lays
 * over the gaps and the margin of a panel layer. They are no walls, no borders and no white marks over a border.
 */
export const GAP_LINE_PART = 'g';

export function isGapPart(part: string): boolean {
  return new RegExp('^' + GAP_LINE_PART + '[0-9]+$').test(part);
}

/** True for an element or a line with the tag of a white gap line. */
export function isGapLine(userData: unknown): boolean {
  const tag = readTag(userData);
  return !!tag && isOwnMark(tag.mark) && isGapPart(tag.part);
}

/**
 * The part of the tag of the mark that remembers the shape of panels without a border (`src/shapeMark.ts`, TASK-0117):
 * "s" and its version. The mark is a tiny white line, but no border and no white mark over one.
 */
export function isShapeMarkPart(part: string): boolean {
  return /^s[0-9]+$/.test(part);
}

/** True for an element or a line with the tag of such a mark, also a piece the eraser cut, which has no points. */
export function isShapeMark(userData: unknown): boolean {
  const tag = readTag(userData);
  return !!tag && isOwnMark(tag.mark) && isShapeMarkPart(tag.part);
}

/** True when the text is any drawing plugin's tag, or the plain text an older plugin wrote: the element is not the user's. */
export function isPluginTagged(userData: unknown): boolean {
  return readTag(userData) !== null || userData === 'tone-fill';
}

// ---- Panels this plugin drew ----------------------------------------------------------------------------------------

/** The part of a device element this module reads. Extra fields are allowed; any of these may be missing. */
export type LayerElement = {
  layerNum?: number;
  numInPage?: number;
  userData?: unknown;
  geometry?: {points?: {x: number; y: number}[] | null; type?: string; penWidth?: number; penColor?: number} | null;
  stroke?: {penColor?: number} | null;
};

/** True when the layer holds at least one line this plugin drew. */
export function hasOwnPanels(elements: LayerElement[], layerId: number): boolean {
  return elements.some(el => el?.layerNum === layerId && ownTag(el?.userData) !== null);
}

/** The band when the template is hidden, so not used, and the page shows no panel without it (TASK-0145). */
export const HIDDEN_TEMPLATE_MESSAGE = 'The Background Layer is hidden, so it is not used. Tick it under Panel layers to use it.';

/** Whether the Supernote says the template is hidden. A read that does not say it, or does not list it, is not hidden. */
export function templateHidden(layers: Layer[] | null): boolean {
  return layers?.some(l => l.layerId === BACKGROUND_LAYER_ID && l.isVisible === false) ?? false;
}

/**
 * The Panel layers ticked when a page opens: the template, and every layer that holds lines this plugin drew. No layer is
 * ticked for its name, so the user's own drawing on Main Layer cuts no panel until the user ticks that layer (TASK-0055).
 */
export function firstTicks(choices: PanelChoice[], elements: LayerElement[]): PanelSources {
  const layers = choices
    .filter((c): c is Extract<PanelChoice, {kind: 'layer'}> => c.kind === 'layer' && hasOwnPanels(elements, c.layerId))
    .map(c => ({name: c.name, layerId: c.layerId}));
  return {template: true, layers};
}

/**
 * The ticks of an opening: `sources` (the remembered ticks), with every layer that holds lines this plugin drew ticked too.
 * Without this, a layer unticked or unknown when the ticks were remembered could hide the panels this plugin drew on it, and
 * the page would look new (TASK-0056). The user can still untick the layer; that holds until the next opening.
 */
export function withOwnLayers(sources: PanelSources, choices: PanelChoice[], elements: LayerElement[]): PanelSources {
  const ids = new Set([...sources.layers, ...firstTicks(choices, elements).layers].map(l => l.layerId));
  const layers = choices
    .filter((c): c is Extract<PanelChoice, {kind: 'layer'}> => c.kind === 'layer' && ids.has(c.layerId))
    .map(c => ({name: c.name, layerId: c.layerId}));
  return {template: sources.template, layers};
}

/** How far past its end point a user's line may run on over a border, and how far short of one it may stop (TASK-0125). */
const LINE_OVERSHOOT_PX = 60;
const LINE_SHORT_PX = 12;
/** A line splits a panel only with this much open page along it, with no wall on either side of it either. */
const LINE_OPEN_PX = 64;

/**
 * The layers, of those not ticked, with a straight line of the user's own that is a panel border: dark, at least 4 px wide,
 * with no tag of any plugin, and running from one border to another across open page, so that it splits a panel
 * (TASK-0125). The borders are the template's walls and those of the ticked layers, and then the lines found before, so a
 * line that ends on another such line counts too. Freehand strokes, thin lines, lines that end inside a panel and lines
 * that lie along a border tick nothing. `skip` holds the names of the layers the user unticked. Cheap: the walls are only
 * worked out when such a line lies on such a layer.
 */
export function borderLineLayers(
  template: CellGrid | null,
  page: Size,
  elements: ReadElement[],
  ticked: ReadonlySet<number>,
  layers: Layer[],
  choices: PanelChoice[],
  skip: ReadonlySet<string>,
): {name: string; layerId: number}[] {
  const open = choices.flatMap(c => (c.kind === 'layer' && !ticked.has(c.layerId) && !skip.has(c.name) ? [{name: c.name, layerId: c.layerId}] : []));
  if (open.length === 0) {
    return [];
  }
  const asked = new Set(open.map(l => l.layerId));
  let lines = elements.flatMap(e => {
    const layerId = (e.el as {layerNum?: number}).layerNum;
    const width = e.widthPx ?? 0;
    if (!e.straight || e.white || !e.points || e.points.length < 2 || typeof layerId !== 'number' || !asked.has(layerId)) {
      return [];
    }
    if (tagMarkOf(e.el?.userData) !== null || width < TEMPLATE_WALL_MIN_THICKNESS_PX || wallKind(e.el as Parameters<typeof wallKind>[0], asked, null) !== 'line') {
      return [];
    }
    return [{a: e.points[0], b: e.points[e.points.length - 1], width, layerId}];
  });
  if (lines.length === 0) {
    return [];
  }
  const found = new Set<number>();
  const base = wallsForTicks(template, page, elements, ticked, layers);
  let walls = base;
  for (;;) {
    const splits = lines.filter(l => splitsPanel(l, base, walls));
    if (splits.length === 0) {
      break;
    }
    splits.forEach(l => found.add(l.layerId));
    lines = lines.filter(l => !splits.includes(l));
    walls = pageStrokeWalls(walls, splits.map((l, i): PageStroke => ({points: [l.a, l.b], white: false, order: i, straight: true, widthPx: l.width})));
  }
  return open.filter(l => found.has(l.layerId));
}

/** Both ends of the line meet a wall of `walls`, and somewhere between them it crosses open page of `base`. */
function splitsPanel(line: {a: Point; b: Point; width: number}, base: CellGrid, walls: CellGrid): boolean {
  const {a, b} = line;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < LINE_OPEN_PX) {
    return false;
  }
  const u = {x: (b.x - a.x) / length, y: (b.y - a.y) / length};
  const step = walls.cell / 2;
  const meets = (end: Point, out: number): boolean => {
    for (let t = -LINE_OVERSHOOT_PX; t <= LINE_SHORT_PX; t += step) {
      if (cellIn(walls, {x: end.x + out * t * u.x, y: end.y + out * t * u.y})) {
        return true;
      }
    }
    return false;
  };
  if (!meets(a, -1) || !meets(b, 1)) {
    return false;
  }
  const beside = line.width / 2 + 2 * walls.cell;
  let run = 0;
  for (let t = 0; t <= length; t += step) {
    const at = {x: a.x + t * u.x, y: a.y + t * u.y};
    const clear = [0, -beside, beside].every(d => !cellIn(base, {x: at.x - d * u.y, y: at.y + d * u.x}));
    run = clear ? run + step : 0;
    if (run >= LINE_OPEN_PX) {
      return true;
    }
  }
  return false;
}

// ---- The user's own lines that are panel borders (TASK-0130) ---------------------------------------------------------

/**
 * A straight line of the user's own that is a panel border: its layer, ends, width and colour in pen units. A read gives
 * no identity that holds, so a later read finds the line again by these.
 */
export type BorderLine = {layerNum: number; a: Point; b: Point; width: number; color: number};

/** A white mark must run along a line at least this far to show the line was a border. */
const COVERED_PX = 32;

type Segment = {a: Point; b: Point; width: number};

/** How far `p` lies from the segment. */
function distanceTo(p: Point, {a, b}: Segment): number {
  const length2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length2));
  return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y));
}

/**
 * True when `mark` runs along `line`, lying on it, for `COVERED_PX` or the whole of a shorter line. With `anyLength`, a
 * mark of any length counts when any of it lies along the line.
 */
export function runsAlong(mark: Segment, line: Segment, anyLength = false): boolean {
  const length = Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y);
  if (length === 0) {
    return false;
  }
  const u = {x: (line.b.x - line.a.x) / length, y: (line.b.y - line.a.y) / length};
  const reach = (mark.width + line.width) / 2;
  const off = (p: Point) => Math.abs((p.x - line.a.x) * u.y - (p.y - line.a.y) * u.x);
  if (off(mark.a) > reach || off(mark.b) > reach) {
    return false;
  }
  const along = [mark.a, mark.b].map(p => (p.x - line.a.x) * u.x + (p.y - line.a.y) * u.y);
  const covered = Math.min(length, Math.max(...along)) - Math.max(0, Math.min(...along));
  return anyLength ? covered > 0 : covered >= Math.min(COVERED_PX, length);
}

/** True when the whole line lies on walls: a side of a panel lies on it. */
function liesOnWalls(line: Segment, walls: CellGrid): boolean {
  const {a, b} = line;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < LINE_OPEN_PX) {
    return false;
  }
  const u = {x: (b.x - a.x) / length, y: (b.y - a.y) / length};
  const half = line.width / 2;
  for (let t = LINE_SHORT_PX; t <= length - LINE_SHORT_PX; t += walls.cell) {
    const at = {x: a.x + t * u.x, y: a.y + t * u.y};
    if (![0, -half, half].some(d => cellIn(walls, {x: at.x - d * u.y, y: at.y + d * u.x}))) {
      return false;
    }
  }
  return true;
}

/** The empty cells that reach the edge of the page: the page outside every panel. */
function openCells({cols, rows, cells}: CellGrid): Uint8Array {
  const open = new Uint8Array(cols * rows);
  const todo: number[] = [];
  const reach = (i: number) => {
    if (!cells[i] && !open[i]) {
      open[i] = 1;
      todo.push(i);
    }
  };
  for (let c = 0; c < cols; c++) {
    reach(c);
    reach((rows - 1) * cols + c);
  }
  for (let r = 0; r < rows; r++) {
    reach(r * cols);
    reach(r * cols + cols - 1);
  }
  while (todo.length > 0) {
    const i = todo.pop()!;
    const c = i % cols;
    if (c > 0) {
      reach(i - 1);
    }
    if (c < cols - 1) {
      reach(i + 1);
    }
    if (i >= cols) {
      reach(i - cols);
    }
    if (i + cols < cols * rows) {
      reach(i + cols);
    }
  }
  return open;
}

/**
 * The lines among `lines` that close off panels of their own on open page, such as a frame the user drew: both ends of
 * each meet a border or another of them, and the line stands outside every panel. A box drawn inside a panel is drawing.
 */
function frameLines<T extends Segment>(lines: T[], walls: CellGrid): T[] {
  const open = openCells(walls);
  const outside = (p: Point): boolean => {
    const c = Math.floor(p.x / walls.cell);
    const r = Math.floor(p.y / walls.cell);
    return c >= 0 && r >= 0 && c < walls.cols && r < walls.rows && open[r * walls.cols + c] === 1;
  };
  let left = lines.filter(({a, b, width}) => {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const d = width / 2 + 2 * walls.cell;
    const n = {x: ((a.y - b.y) / length) * d, y: ((b.x - a.x) / length) * d};
    const mid = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
    return length >= LINE_OPEN_PX && (outside({x: mid.x + n.x, y: mid.y + n.y}) || outside({x: mid.x - n.x, y: mid.y - n.y}));
  });
  for (;;) {
    const kept = left.filter(line => {
      const length = Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y);
      const u = {x: (line.b.x - line.a.x) / length, y: (line.b.y - line.a.y) / length};
      const meets = (end: Point, out: number): boolean => {
        for (let t = -LINE_OVERSHOOT_PX; t <= LINE_SHORT_PX; t += walls.cell / 2) {
          const p = {x: end.x + out * t * u.x, y: end.y + out * t * u.y};
          if (cellIn(walls, p) || left.some(other => other !== line && distanceTo(p, other) <= other.width / 2 + walls.cell)) {
            return true;
          }
        }
        return false;
      };
      return meets(line.a, -1) && meets(line.b, 1);
    });
    if (kept.length === left.length) {
      return kept;
    }
    left = kept;
  }
}

/**
 * The user's own dark straight lines on the ticked layers that are panel borders, for the new template: a white mark of
 * this plugin covers a stretch of the line, a side of a panel lies on it, it splits a panel (`splitsPanel`, TASK-0125),
 * or it is part of a frame on open page. Judged on the page without this plugin's white marks, so a border that was moved
 * or taken off still is one. Every other line is drawing: a line in the background cannot be erased. The walls are only
 * worked out when the page has such a line.
 */
export function userBorderLines(template: CellGrid | null, page: Size, elements: ReadElement[], ticked: ReadonlySet<number>, layers: Layer[]): BorderLine[] {
  let lines = elements.flatMap(e => {
    const el = e.el as {layerNum?: number; geometry?: {penWidth?: number; penColor?: number} | null};
    const width = e.widthPx ?? 0;
    if (!e.straight || e.white || !e.points || e.points.length < 2 || typeof el.layerNum !== 'number' || !el.geometry) {
      return [];
    }
    if (tagMarkOf(e.el?.userData) !== null || width < TEMPLATE_WALL_MIN_THICKNESS_PX || wallKind(e.el as Parameters<typeof wallKind>[0], ticked, null) !== 'line') {
      return [];
    }
    return [{a: e.points[0], b: e.points[e.points.length - 1], width, ref: e.ref, line: {layerNum: el.layerNum, a: e.points[0], b: e.points[e.points.length - 1], width: el.geometry.penWidth ?? 0, color: el.geometry.penColor ?? 0}}];
  });
  if (lines.length === 0) {
    return [];
  }
  const marks = elements.flatMap(e => {
    const tag = ownTag(e.el?.userData);
    return tag && isWhiteMarkPart(tag.part) && e.points && e.points.length >= 2 ? [{ref: e.ref, a: e.points[0], b: e.points[e.points.length - 1], width: e.widthPx ?? 0}] : [];
  });
  const taken = new Set([...lines.map(l => l.ref), ...marks.map(m => m.ref)]);
  const base = wallsForTicks(template, page, elements, ticked, layers, taken);
  const found: BorderLine[] = [];
  let walls = base;
  const take = (more: typeof lines): boolean => {
    if (more.length === 0) {
      return false;
    }
    found.push(...more.map(l => l.line));
    lines = lines.filter(l => !more.includes(l));
    walls = pageStrokeWalls(walls, more.map((l, i): PageStroke => ({points: [l.a, l.b], white: false, order: i, straight: true, widthPx: l.width})));
    return true;
  };
  take(lines.filter(l => marks.some(m => runsAlong(m, l)) || liesOnWalls(l, base)));
  for (;;) {
    if (!take(lines.filter(l => splitsPanel(l, base, walls))) && (lines.length === 0 || !take(frameLines(lines, walls)))) {
      return found;
    }
  }
}

function ownTag(userData: unknown): Tag | null {
  const tag = readTag(userData);
  return tag && isOwnMark(tag.mark) ? tag : null;
}

/** The lasso box as a rectangle in page pixels, or null when the box is not four numbers that make a box. */
export function lassoBox(box: {left?: unknown; top?: unknown; right?: unknown; bottom?: unknown} | null | undefined): Rect | null {
  if (!box) {
    return null;
  }
  const {left, top, right, bottom} = box;
  if (![left, top, right, bottom].every(v => typeof v === 'number' && Number.isFinite(v))) {
    return null;
  }
  const [l, t, r, b] = [left, top, right, bottom] as number[];
  return r < l || b < t ? null : {left: l, top: t, right: r, bottom: b};
}

// ---- The picked panel ------------------------------------------------------------------------------------------------

/**
 * The walls for the layers and the template that are ticked: the template's ink (or nothing, when no template is ticked),
 * then the ticked layers' lines and white strokes. A layer's dark freehand strokes are never walls. Pass `template` null
 * when the template is not ticked. The elements whose `ref` is in `taken` are left out: lines a planned change takes away.
 */
export function wallsForTicks(
  template: CellGrid | null,
  page: Size,
  elements: ReadElement[],
  ticked: ReadonlySet<number>,
  layers: Layer[],
  taken: ReadonlySet<number> = new Set(),
): CellGrid {
  // The same walls as wallsFromEntries in panels.ts, painted the quicker way of fastWalls.ts.
  const strokes = wallEntries(elements, ticked, layers).filter(e => !taken.has(e.ref)).map(e => e.stroke);
  return pageStrokeWalls(template ?? emptyGrid(page, CELL), strokes);
}

/** The strokes of the ticked layers that are walls, each with its `ref` and its layer's place in the stack. */
function wallEntries(elements: ReadElement[], ticked: ReadonlySet<number>, layers: Layer[]): WallEntry[] {
  const entries: WallEntry[] = [];
  const ranks = stackRanks(layers);
  for (const e of elements) {
    const kind = wallKind(e.el as Parameters<typeof wallKind>[0], ticked, null);
    if (kind === 'skip' || !e.points || isShapeMark(e.el?.userData) || isGapLine(e.el?.userData)) {
      continue;
    }
    entries.push({
      stroke: {points: e.points, white: e.white, order: e.order, straight: e.straight, widthPx: e.widthPx, layer: ranks.get((e.el as {layerNum?: number}).layerNum ?? -2) ?? 0},
      ref: e.ref,
    });
  }
  return entries;
}

/**
 * What the walls of `wallsForTicks` are painted from: the template (or an empty grid) and the strokes in the order they
 * are painted, each with the cells it can change. `src/stepWalls.ts` paints a part of the page again from it (TASK-0081).
 */
export function pagePaintFor(template: CellGrid | null, page: Size, elements: ReadElement[], ticked: ReadonlySet<number>, layers: Layer[]): PagePaint {
  const base = template ?? emptyGrid(page, CELL);
  const ordered = paintOrder(wallEntries(elements, ticked, layers).map(e => ({s: e.stroke, ref: e.ref})));
  return {base, strokes: ordered.map(({s, ref}) => ({stroke: s, ref, box: strokeBox(s, base.cell)}))};
}

/** A line's width in pen units when the device gives none: the least the SDK takes. */
const FALLBACK_UNITS = 100;

/**
 * This plugin's black lines on the ticked layers: straight, level or upright lines that carry this plugin's tag and are
 * walls (`wallKind`), and are not white marks. Split and Merge take such a line away when it is a panel's own border.
 */
export function ownPageLines(elements: ReadElement[], ticked: ReadonlySet<number>): OwnLine[] {
  return ownStraightLines(elements, ticked).filter(l => !isSlanted(l));
}

/**
 * This plugin's slanted black lines on the ticked layers: the lines of slanted cuts. Split and Merge take such a line away
 * when it is a slanted side of a panel they change (TASK-0037).
 */
export function ownSlantedPageLines(elements: ReadElement[], ticked: ReadonlySet<number>): OwnLine[] {
  return ownStraightLines(elements, ticked).filter(isSlanted);
}

/** True when a line is neither level nor upright, give or take a pixel. */
const isSlanted = (l: {a: Point; b: Point}) => Math.abs(l.a.x - l.b.x) > 1 && Math.abs(l.a.y - l.b.y) > 1;

/**
 * This plugin's white marks on the ticked layers: straight white lines with this plugin's tag. Only Start again
 * takes them away, which shows the template border under each again (TASK-0062). A white mark is listed with `white` set.
 */
export function ownWhiteMarks(elements: ReadElement[], ticked: ReadonlySet<number>): OwnLine[] {
  const out: OwnLine[] = [];
  for (const e of elements) {
    const tag = readTag(e.el?.userData);
    if (!tag || !isOwnMark(tag.mark) || isShapeMarkPart(tag.part) || isGapPart(tag.part) || !e.straight || !e.points || e.points.length < 2) {
      continue;
    }
    const white = isWhiteMarkPart(tag.part) || e.white || e.el?.geometry?.penColor === WHITE_PEN;
    const layer = e.el?.layerNum;
    if (!white || typeof layer !== 'number' || !ticked.has(layer)) {
      continue;
    }
    const a = e.points[0];
    const b = e.points[e.points.length - 1];
    const penWidth = e.el?.geometry?.penWidth;
    const units = typeof penWidth === 'number' && penWidth > 0 ? penWidth : e.widthPx ? Math.round(e.widthPx * PEN_UNITS_PER_PX) : FALLBACK_UNITS;
    out.push({kind: 'page', ref: e.ref, tag: e.el.userData as string, a: {x: a.x, y: a.y}, b: {x: b.x, y: b.y}, widthPx: e.widthPx ?? units / PEN_UNITS_PER_PX, units, penColor: WHITE_PEN, white: true});
  }
  return out;
}

/** This plugin's straight black lines on the ticked layers, slanted or not (`ownPageLines`). `thinToo` adds those too thin to be a wall. */
function ownStraightLines(elements: ReadElement[], ticked: ReadonlySet<number>, thinToo = false): OwnLine[] {
  const out: OwnLine[] = [];
  for (const e of elements) {
    const tag = readTag(e.el?.userData);
    if (!tag || !isOwnMark(tag.mark) || isWhiteMarkPart(tag.part) || isShapeMarkPart(tag.part) || isGapPart(tag.part) || e.white || !e.straight || !e.points || e.points.length < 2) {
      continue;
    }
    const layer = e.el?.layerNum;
    if (typeof layer !== 'number' || !ticked.has(layer) || (!thinToo && wallKind(e.el as Parameters<typeof wallKind>[0], ticked, null) !== 'line')) {
      continue;
    }
    const a = e.points[0];
    const b = e.points[e.points.length - 1];
    const penWidth = e.el?.geometry?.penWidth;
    const units = typeof penWidth === 'number' && penWidth > 0 ? penWidth : e.widthPx ? Math.round(e.widthPx * PEN_UNITS_PER_PX) : FALLBACK_UNITS;
    const colour = e.el?.geometry?.penColor;
    const penColor = typeof colour === 'number' ? colour : BORDER_PEN_COLOR;
    out.push({kind: 'page', ref: e.ref, tag: e.el.userData as string, a: {x: a.x, y: a.y}, b: {x: b.x, y: b.y}, widthPx: e.widthPx ?? units / PEN_UNITS_PER_PX, units, penColor});
  }
  return out;
}

/**
 * The straight dark lines on the ticked layers that count as borders (`wallKind`, so from 4 px wide) and are not this
 * plugin's: the user's own. Their ends and widths say exactly where a slanted side of a panel lies (TASK-0067). They have
 * no tag of this plugin, so no change ever takes one away.
 */
export function userStraightLines(elements: ReadElement[], ticked: ReadonlySet<number>): SlantedLine[] {
  const out: SlantedLine[] = [];
  for (const e of elements) {
    const tag = readTag(e.el?.userData);
    if ((tag && isOwnMark(tag.mark)) || e.white || !e.straight || !e.points || e.points.length < 2 || !e.widthPx) {
      continue;
    }
    if (wallKind(e.el as Parameters<typeof wallKind>[0], ticked, null) !== 'line') {
      continue;
    }
    const a = e.points[0];
    const b = e.points[e.points.length - 1];
    out.push({a: {x: a.x, y: a.y}, b: {x: b.x, y: b.y}, widthPx: e.widthPx});
  }
  return out;
}

/** The user's straight lines that can be panel borders, on any of these layers, with their layer (TASK-0131). */
export function userBorderStrokes(elements: ReadElement[], layerIds: ReadonlySet<number>): {a: Point; b: Point; widthPx: number; layerId: number; penColor: number}[] {
  return elements.flatMap(e => {
    const el = e.el as {layerNum?: number; userData?: string; geometry?: {penColor?: number}};
    const width = e.widthPx ?? 0;
    if (!e.straight || e.white || !e.points || e.points.length < 2 || typeof el.layerNum !== 'number' || !layerIds.has(el.layerNum)) {
      return [];
    }
    if (tagMarkOf(el.userData) !== null || width < TEMPLATE_WALL_MIN_THICKNESS_PX || wallKind(e.el as Parameters<typeof wallKind>[0], layerIds, null) !== 'line') {
      return [];
    }
    return [{a: e.points[0], b: e.points[e.points.length - 1], widthPx: width, layerId: el.layerNum, penColor: el.geometry?.penColor ?? 0}];
  });
}

/**
 * Why the panels saved in the background picture may not stand for the page as it is (TASK-0216), or null when they may.
 * The Background Layer must be shown and ticked, no ticked layer may add a wall or hold a line of this plugin, and no
 * straight line of the user's may wait to be told a border or not: that takes the template's walls. Lines on a layer the
 * user unticked (`skip`, by name) are left out, as at every opening.
 */
export function whyNotFromPicture(
  {hidden, ticks, elements, layers, skip}: {hidden: boolean; ticks: PanelSources; elements: ReadElement[]; layers: Layer[]; skip: ReadonlySet<string>},
): string | null {
  if (hidden) {
    return 'the Background Layer is hidden';
  }
  if (!ticks.template) {
    return 'the Background Layer is not ticked';
  }
  const ticked = new Set(ticks.layers.map(l => l.layerId));
  if (ownStraightLines(elements, ticked, true).length > 0) {
    return 'a ticked layer holds a line of this plugin';
  }
  if (wallEntries(elements, ticked, layers).length > 0) {
    return 'a ticked layer holds a line or a white stroke that can change the panels';
  }
  const left = new Set(layers.filter(l => skip.has(l.name) && !ticked.has(l.layerId)).map(l => l.layerId));
  const asked = new Set(elements.flatMap(e => (typeof e.el?.layerNum === 'number' && !left.has(e.el.layerNum) ? [e.el.layerNum] : [])));
  return userBorderStrokes(elements, asked).length > 0 ? 'a straight line of yours could split a panel' : null;
}

/**
 * The page's own lines for Split and Merge (`PageLines` in edits.ts): this plugin's black lines on the ticked layers, the
 * user's straight lines there, and the walls for the same ticks with some of them left out. The walls for the last set of lines left out are kept.
 */
export function pageLinesFor(template: CellGrid | null, page: Size, elements: ReadElement[], ticked: ReadonlySet<number>, layers: Layer[]): PageLines {
  let last: {key: string; walls: CellGrid} | null = null;
  let paint: PagePaint | null = null;
  return {
    lines: ownPageLines(elements, ticked),
    slanted: ownSlantedPageLines(elements, ticked),
    whites: ownWhiteMarks(elements, ticked),
    userLines: userStraightLines(elements, ticked),
    without: refs => {
      const key = [...refs].sort((x, y) => x - y).join(',');
      if (!last || last.key !== key) {
        last = {key, walls: wallsForTicks(template, page, elements, ticked, layers, refs)};
      }
      return last.walls;
    },
    paint: () => (paint ??= pagePaintFor(template, page, elements, ticked, layers)),
  };
}

/**
 * Every line and white mark this plugin drew on the page, on any layer, ticked or not, for Start again (TASK-0062). Border
 * lines under 4 px are in it too, although they are no walls. Nothing without this plugin's tag is ever in it.
 */
export function everyOwnLine(page: Size, elements: ReadElement[], layers: Layer[]): PageLines {
  const all = new Set(elements.flatMap(e => (typeof e.el?.layerNum === 'number' ? [e.el.layerNum] : [])));
  const lines = ownStraightLines(elements, all, true);
  const bare = pageLinesFor(null, page, elements, all, layers);
  return {...bare, lines: lines.filter(l => !isSlanted(l)), slanted: lines.filter(isSlanted), whites: [...(bare.whites ?? []), ...shapeMarkLines(elements)]};
}

/**
 * The marks of `src/shapeMark.ts` that have their two points, on any layer, as lines Start again takes away. A piece the
 * eraser cut has no points and stays; a newer mark with an empty list overrules it.
 */
function shapeMarkLines(elements: ReadElement[]): OwnLine[] {
  return elements.flatMap((e): OwnLine[] => {
    if (!isShapeMark(e.el?.userData) || !e.points || e.points.length < 2) {
      return [];
    }
    const a = e.points[0];
    const b = e.points[e.points.length - 1];
    const units = e.el?.geometry?.penWidth ?? FALLBACK_UNITS;
    return [{kind: 'page', ref: e.ref, tag: e.el.userData as string, a: {x: a.x, y: a.y}, b: {x: b.x, y: b.y}, widthPx: units / PEN_UNITS_PER_PX, units, penColor: WHITE_PEN, white: true}];
  });
}

/** How far, in page pixels, an end of a line on the page may lie from where the plan saw it, and still be that line. */
export const LINE_FOUND_PX = 2;

/** The part of a device element that finding a line of this plugin reads. */
export type ListedElement = {numInPage?: number; userData?: unknown; geometry?: {points?: Point[] | null; penColor?: number} | null};

/**
 * Where a line of this plugin lies in a list of the page's elements: the element with the same tag (this plugin's) and the
 * same two ends, give or take LINE_FOUND_PX, in either order. Its index in the list, or -1. An element without this
 * plugin's tag is never found, so Draw never deletes the user's drawing in its place. A white mark of this plugin is found
 * only when `white` is set, and then only a white mark (TASK-0039).
 */
export function findOwnLine(list: ListedElement[], line: {tag: string; a: Point; b: Point; white?: boolean}): number {
  const near = (p: Point | undefined, q: Point) => !!p && Math.abs(p.x - q.x) <= LINE_FOUND_PX && Math.abs(p.y - q.y) <= LINE_FOUND_PX;
  return list.findIndex(el => {
    const tag = readTag(el?.userData);
    if (!tag || !isOwnMark(tag.mark) || el.userData !== line.tag) {
      return false;
    }
    // A white mark is found only when one is asked for (Start again), and a black line only when one is.
    const white = isWhiteMarkPart(tag.part) || el.geometry?.penColor === WHITE_PEN;
    if (white !== !!line.white) {
      return false;
    }
    const pts = el.geometry?.points;
    if (!Array.isArray(pts) || pts.length < 2) {
      return false;
    }
    const a = pts[0];
    const b = pts[pts.length - 1];
    return (near(a, line.a) && near(b, line.b)) || (near(a, line.b) && near(b, line.a));
  });
}

/** How many times Draw reads the page after the insert to find the new lines, and how long it waits between reads. */
export const READ_BACK_TRIES = 4;
export const READ_BACK_WAIT_MS = 400;

/** The white pen's colour on the device. */
export const WHITE_PEN = 254;

export const TEMPLATE_UNREADABLE_MESSAGE = 'The template could not be read, so no panel was found and nothing can be cleared.';
export const UNTICK_TEMPLATE_MESSAGE = 'Untick Background Layer to find panels from the other layers alone.';
export const TEMPLATE_SIZE_MESSAGE = 'The template picture is not the size of the page, so no panel was found and nothing can be cleared.';
export const STROKES_UNREADABLE_MESSAGE = 'The lines on the page could not be read, so no panel was found and nothing can be cleared.';

// ---- What Draw on the main page reports -----------------------------------------------------------------------------

/**
 * How Draw on the main page ended. 'drawn': the planned clears ran and the lines went in. 'nothing': nothing was planned.
 * 'changed': a clear counted a different number than the main page showed, so nothing changed. 'moved': a line of this
 * plugin that a change takes away is not where the plan saw it, so nothing changed. 'not-removed': the Supernote refused
 * to delete, so nothing changed. 'not-drawn': the clears ran, but the Supernote refused the lines. 'turned': right before a
 * write to the page, the open note and page were not the ones Draw started on, so nothing more was put in (TASK-0156).
 */
export type DrawPlanOutcome = 'drawn' | 'nothing' | 'changed' | 'moved' | 'not-removed' | 'not-drawn' | 'turned';

/** Why a 'turned' Draw stopped: another note or page was open, or the Supernote gave no answer about which. */
export type Turned = 'other' | 'unknown';

/**
 * Why old border lines stayed on the note after the new lines went in. 'not-found': the new lines were not found when the
 * page was read back, so nothing old was deleted. 'refused': the Supernote did not delete them, or some were gone already.
 */
export type OldLinesKept = 'not-found' | 'refused';

/**
 * A planned clear counted again at Draw: `shown` is the number the main page showed, `now` the number the page gives now.
 * `now` is null when the clear's point lies in no panel any more.
 */
export type ClearRecountLine = {shown: number; now: number | null};

/**
 * What Draw on the main page did. `blackLines` and `whiteMarks` are the planned lines; `inserted` is how many went in.
 * `removed` is how many items the clears deleted. `oldLines` is how many of this plugin's lines the changes take away,
 * `oldRemoved` how many Draw deleted, and `oldKept` why the rest stayed (null when none stayed). `recounts` has one line
 * per planned clear, oldest first, so the main page can show the new counts after a 'changed' Draw. The layer fields are
 * null when only clears were planned.
 */
export type DrawPlanReport = {
  outcome: DrawPlanOutcome;
  /** The old white gap lines among `oldLines`. */
  oldGaps?: number;
  /** The new white gap lines (TASK-0121). */
  whiteGaps?: number;
  /** The new lines over borders of the template or of the user's drawing, put on the layer (TASK-0126). Not in `inserted`. */
  coverLines?: number;
  /** Whether the panel layer lies on top: it did already, Draw put it there, or it could not. Null when not asked for. */
  onTop?: 'already' | 'raised' | 'failed' | null;
  /** True when the chosen layer also holds the user's drawing, so it got no white gaps. */
  sharedLayer?: boolean;
  /** The layer that could not be put on top, when it is not the layer of this Draw's lines. */
  onTopName?: string;
  /**
   * How many lines that did not change were laid again, because the lasso could not hold the old lines alone and so took
   * the whole layer (TASK-0121). Not counted in `inserted`.
   */
  redrawn?: number;
  /** True when a line that was laid again by the file was not found on the note afterwards. */
  linesMissing?: boolean;
  /** Set with outcome 'turned'. */
  turned?: Turned;
  /** With 'turned': true when the Supernote had already taken a sticker, so lines may be on the page Draw started on. */
  stickerSent?: boolean;
  /** True when the sticker's lines, read from the page after the Draw, lie more than 4 px off their place (TASK-0150). */
  misplaced?: boolean;
  /** True when the new lines are not as long as planned after all was done (TASK-0188). */
  wrongSize?: boolean;
  blackLines: number;
  whiteMarks: number;
  inserted: number;
  clears: number;
  removed: number;
  oldLines: number;
  oldRemoved: number;
  oldKept: OldLinesKept | null;
  recounts: ClearRecountLine[];
  /** The lines this Draw wrote, by tag, at the points they were written at; the picture of "Template" takes them. */
  written?: {tag: string; a: Point; b: Point}[];
  layerName: string | null;
  layerId: number | null;
  layerCreated: boolean;
  reloaded: boolean;
  totalMs: number;
  /** Whether one undo takes this Draw away, and if not why (`UndoWay`). Null when nothing on the page changed. */
  undo: UndoWay | null;
  /** The step the Supernote refused, or what went wrong, when `undo` is 'refused' or 'lost'; for the log. */
  refusedStep: string | null;
  /** How many items the lasso round the old lines held, or null when no lasso was made. */
  lassoHeld: number | null;
  /** True when the user is left on the chosen layer, because the layer they were on could not be opened again. */
  leftOnLayer: boolean;
  /**
   * Where the new lines of a sticker landed, checked after the Draw (TASK-0089). 'chosen': on the chosen layer. 'other':
   * on another layer, named in `landedOn`. 'unknown': neither the selection nor a read of the page told the layer.
   * Missing or null when nothing was checked: the file way names the layer in every line it puts in.
   */
  landing?: 'chosen' | 'other' | 'unknown' | null;
  /** The layer the new lines landed on when it is not the chosen one (`landing` 'other'). */
  landedOn?: {layerId: number; name: string} | null;
};

/** The sentence when a planned clear counts a different number at Draw than the main page showed. */
export const DRAW_PAGE_CHANGED_MESSAGE =
  'The page changed after the drawing to clear was counted, so nothing was drawn or removed. The counts are new. Check them and tap Draw again.';
export const NOTHING_PLANNED_MESSAGE = 'Nothing is planned, so nothing was drawn.';
export const DRAW_NOT_REMOVED_MESSAGE = 'The Supernote did not remove the drawing to clear, so nothing was drawn or removed.';
/** The sentence when a border line that a change takes away is no longer where the plan saw it. */
export const DRAW_LINE_MOVED_MESSAGE =
  'A border line to be taken away is no longer where it was when the change was planned, so nothing was drawn or removed. Close the plugin, open it again and plan the change again.';

/** What a 'turned' Draw says: why it stopped, and what the page it started on is missing or has to be undone (TASK-0156). */
export function turnedLine(report: DrawPlanReport): string {
  const why = report.turned === 'unknown' ? 'Draw stopped because the Supernote did not say which page is open.' : 'Draw stopped because another page was open.';
  if (report.stickerSent) {
    return `${why} Check the page you started on, and tap undo there until it is as before.`;
  }
  if (report.oldRemoved > 0) {
    return `${why} Old lines are gone from the page you started on: tap undo there to get them back.`;
  }
  if (report.removed > 0) {
    return `${why} Drawing was removed from the page you started on, but no lines were drawn.`;
  }
  return `${why} Nothing new was drawn on the page you started on.`;
}

/** The sentence about old border lines that stayed on the note after the new lines went in. */
export function oldLinesKeptLine(report: DrawPlanReport): string {
  const kept = report.oldLines - report.oldRemoved;
  if (report.oldKept === 'not-found') {
    return `The new lines were not found on the note afterwards, so ${plural(kept, 'old border line was', 'old border lines were')} left under them.`;
  }
  return `The Supernote did not remove ${plural(kept, 'old border line', 'old border lines')}, so ${kept === 1 ? 'it is' : 'they are'} still under the new lines.`;
}

/** True when the new lines are on another layer than the chosen one, or Draw could not tell which layer (TASK-0089). */
export function landingProblem(report: DrawPlanReport): boolean {
  return report.landing === 'other' || report.landing === 'unknown';
}

/**
 * The sentence when the new lines of a sticker landed on another layer than the chosen one (TASK-0089). Draw deletes
 * nothing to repair it, so the sentence points to the Supernote's undo, which takes the sticker away in one tap.
 */
export function wrongLayerLine(report: DrawPlanReport): string {
  const n = report.inserted + (report.coverLines ?? 0) + (report.whiteGaps ?? 0) + (report.redrawn ?? 0);
  const whole = !!report.redrawn;
  const lines = whole ? `The ${n} lines of ${report.layerName ?? 'the layer'}` : n === 1 ? 'The new line' : `The ${n} new lines`;
  const landed = report.landedOn?.name ?? 'another layer';
  const chosen = report.layerName ?? 'the layer you chose';
  const old = whole ? 'the lines that were there' : `the old border ${report.oldRemoved === 1 ? 'line' : 'lines'}`;
  const back = report.oldRemoved > 0 ? `, and tap it once more to bring back ${old}` : '';
  return `${lines} went onto ${landed}, not onto ${chosen}. Close this screen and tap the Supernote's undo to take them away${back}, then open Comic Panels and draw them again.`;
}

/** The sentence when Draw could not tell which layer the new lines are on (TASK-0089). */
export function landingUnknownLine(report: DrawPlanReport): string {
  return `Comic Panels could not check which layer the new lines are on. Look in the Supernote's layer list: they belong on ${report.layerName ?? 'the layer you chose'}.`;
}

/** The band before Draw when the chosen layer gets no white gaps (TASK-0121). */
export function sharedLayerLine(name: string): string {
  return `${name} also holds your drawing, so it gets no white gaps.`;
}

/**
 * The band with nothing planned, when Draw still has the white gaps or the layer order to do, or when `borders` of the page
 * are not yet on the panel layer (TASK-0126).
 */
export function gapsWaitingLine(name: string, missing: boolean, under: boolean, borders = false): string {
  if (borders) {
    return `Draw puts every border of this page on ${name}.`;
  }
  if (!missing) {
    return `Draw puts ${name} on top.`;
  }
  return `Draw fills the gaps and the margin with white on ${name}${under ? ' and puts it on top' : ''}.`;
}

/** The sentence when `sortLayers` did not put the panel layer on top (TASK-0121). Nothing is taken back. */
export function layerNotOnTopLine(name: string | null): string {
  return `Comic Panels could not move ${name ?? 'the panel layer'} above the other layers. Move it to the top in the Supernote's layer list.`;
}

/** After a Draw that found no white to lay and nothing else to do (TASK-0121). */
export function noGapsNeededLine(name: string | null): string {
  return `The panels on ${name ?? 'the layer'} need no white gaps, so nothing was drawn.`;
}

/** When the lines of a layer that were lassoed to be laid again are not all on the note (TASK-0121). */
export const LINES_MISSING_MESSAGE = 'Not every line was found on the note afterwards. Look at the page before you draw again, because panel lines may be missing.';
export const WHOLE_UNDO_LOST_MESSAGE = "Panel lines may be missing or in the wrong place. Close this screen, look at the page, and tap the Supernote's undo until they are as before.";

/** The line on the main page after a Draw that left it open. No error text from the device: that goes to the log. */
export function afterDrawPlanMessage(report: DrawPlanReport): string {
  const reload =
    report.reloaded || report.undo === 'works' ? 'Close this screen to see the page.' : 'Could not reload the note; close and reopen it to see the page.';
  switch (report.outcome) {
    case 'nothing':
      return NOTHING_PLANNED_MESSAGE;
    case 'changed':
      return DRAW_PAGE_CHANGED_MESSAGE;
    case 'moved':
      return DRAW_LINE_MOVED_MESSAGE;
    case 'not-removed':
      return DRAW_NOT_REMOVED_MESSAGE;
    case 'turned':
      return turnedLine(report);
    case 'not-drawn':
      if (report.redrawn) {
        return `The Supernote did not take the lines, but the lines on ${report.layerName ?? 'the layer'} were already taken away. Close this screen and tap the Supernote's undo to bring them back.`;
      }
      if (report.oldRemoved > 0) {
        // The lasso took the old lines away before the Supernote refused the new ones.
        return [
          `The Supernote did not take the new lines, but ${plural(report.oldRemoved, 'old border line was', 'old border lines were')} already taken away.`,
          "Close this screen and tap the Supernote's undo to bring them back.",
        ].join(' ');
      }
      if (report.removed === 0) {
        return 'The Supernote did not take the lines, so nothing was drawn.';
      }
      return [
        `Removed ${plural(report.removed, 'item', 'items')} to clear, but the Supernote did not take the lines, so nothing was drawn.`,
        'Close the plugin and open it again before you plan more.',
      ].join(' ');
    default: {
      if (report.undo === 'lost') {
        return report.redrawn ? WHOLE_UNDO_LOST_MESSAGE : UNDO_LOST_MESSAGE;
      }
      if (report.landing === 'other') {
        return wrongLayerLine(report);
      }
      const parts: string[] = [];
      const drawn = [
        report.blackLines > 0 ? plural(report.blackLines, 'line', 'lines') : '',
        report.whiteMarks > 0 ? plural(report.whiteMarks, 'white mark', 'white marks') : '',
      ].filter(Boolean);
      if (drawn.length > 0) {
        parts.push(`Drew ${drawn.join(' and ')} on ${report.layerName ?? 'the layer'}${report.layerCreated ? ', a new layer' : ''}.`);
      }
      if (report.coverLines) {
        parts.push(`Put ${plural(report.coverLines, 'border line', 'border lines')} on ${report.layerName ?? 'the layer'}.`);
      }
      if (report.whiteGaps) {
        parts.push(`Filled the gaps and the margin with white on ${report.layerName ?? 'the layer'}.`);
      }
      if (report.onTop === 'failed') {
        parts.push(layerNotOnTopLine(report.onTopName ?? report.layerName));
      }
      if (report.linesMissing) {
        parts.push(LINES_MISSING_MESSAGE);
      }
      if (report.oldRemoved > 0) {
        const kind = report.oldGaps ? 'old line' : 'old border line';
        parts.push(`Took away ${plural(report.oldRemoved, kind, kind + 's')}.`);
      }
      if (report.oldKept !== null) {
        parts.push(oldLinesKeptLine(report));
      }
      if (report.clears > 0) {
        parts.push(`Removed ${plural(report.removed, 'item', 'items')} to clear.`);
      }
      const noUndo = noUndoLine(report.undo);
      if (noUndo) {
        parts.push(noUndo);
      }
      if (report.landing === 'unknown') {
        parts.push(landingUnknownLine(report));
      }
      parts.push(reload);
      return parts.join(' ');
    }
  }
}

// ---- A Draw that one undo takes away ---------------------------------------------------------------------------------

/*
 * The Supernote's undo takes lines away only when they went on the page as one sticker: the lines are written to a sticker
 * file, the sticker is put on the page, its selection box is moved to the lines' place, and closing the selection adds one
 * undo step. Old lines a change takes away go with the lasso first, which is an undo step of its own. Any call that works
 * on the note's file, and every reload of the note, empties the undo list.
 */

/**
 * Whether one tap on the Supernote's undo takes a Draw away, and if not, why.
 * - 'works': the lines went on the page as one sticker.
 * - 'clears': the Draw had planned clears. A clear deletes in the note's file and reloads the note.
 * - 'layers': the old lines a change takes away are not on the chosen layer. The lasso takes only the open layer.
 * - 'spread': nothing new is drawn, and the old lines to take away lie on more than one layer (TASK-0039).
 * - 'strokes': the lasso round the old lines held something else too, so it deleted nothing.
 * - 'neighbours': an item on the layer lies so close to the old lines that no lasso holds them without it
 *   (`oldLinesLasso`), so no lasso was made.
 * - 'refused': the Supernote refused a step of the sticker way (`refusedStep` names it).
 * - 'new-layer': the layer was made in this Draw, and NEW_LAYER_BY_FILE (supernote.ts) sends such a Draw through the
 *   note's file, because the open note may not open a layer made a moment before (TASK-0089).
 * In those seven, the Draw went in by way of the note's file, as before, and the note was reloaded.
 * - 'lost': lines may be on the page that the plugin could neither put in their place nor take away.
 */
export type UndoWay = 'works' | 'clears' | 'layers' | 'spread' | 'strokes' | 'neighbours' | 'no-lasso' | 'refused' | 'new-layer' | 'lost';

/** The layer every element of a sticker names. The Supernote refuses a sticker whose elements name another layer. */
export const STICKER_LAYER = 0;
/** The file the lines pass through, in the plugin's own folder. Each Draw writes it again. */
export const STICKER_FILE = 'panels.sticker';
/** `setLassoBoxState`'s number for closing the selection. */
export const LASSO_CLOSED = 2;
/** How many times Draw asks for the selection box of a sticker just put in, and how long it waits before each ask. */
export const LASSO_TRIES = 10;
export const LASSO_WAIT_MS = 200;
/** How many times Draw sends its sticker when no selection box comes for it. */
export const STICKER_TRIES = 2;
/** How long the Supernote gets to add a step to its undo list. It took up to 0.55 s after the last call. */
export const SETTLE_MS = 1500;
/**
 * How long Draw waits after it opened another layer, before the next step on the page. The note loads again after a change
 * of layer (about 0.6 s), and a sticker sent before that ends is dropped although the call answers success.
 */
export const LAYER_LOAD_MS = 1000;

/** The smallest box round the points. */
export function boundsOf(points: Point[]): Rect {
  const r = {left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity};
  for (const p of points) {
    r.left = Math.min(r.left, p.x);
    r.top = Math.min(r.top, p.y);
    r.right = Math.max(r.right, p.x);
    r.bottom = Math.max(r.bottom, p.y);
  }
  return r;
}

/** True for a page wider than high, as a note made landscape has. */
export const isLandscape = (size: Size): boolean => size.width > size.height;

/**
 * On a landscape page the Supernote measures a sticker as if the page were upright: its selection box stops at the short
 * side of the page (1930 px wide on 2560 x 1920, seen on a Manta; supernote-plugins-common REF-0004), and the lines stay
 * whole. How far to the left the points are moved before the sticker is written, in whole pixels: on a landscape page the
 * lines go to the left edge, so that the Supernote has something to measure, since lines that all lie right of that width
 * might bring no selection box (never tried). On an upright page nothing moves.
 */
export function stickerShift(bounds: Rect, page: Size): number {
  return isLandscape(page) ? Math.max(0, Math.floor(bounds.left)) : 0;
}

/**
 * Where the selection box of a sticker just put in must go so that its lines land in their place, when the lines cannot be
 * read back: the box keeps its width and height, and its middle goes to the middle of the lines. The Supernote puts a sticker
 * in the middle of the page, in a box a little wider than the lines. On a landscape page, lines wider than the short side
 * are only partly in the box, from their left, so the box goes by its left edge: a margin left of the lines, the margin
 * being the one the box shows in its height.
 */
export function boxFor(bounds: Rect, box: Rect, page?: Size): Rect {
  const width = Math.round(box.right - box.left);
  const height = Math.round(box.bottom - box.top);
  const cut = !!page && isLandscape(page) && bounds.right - bounds.left > page.height;
  const shown = Math.max(0, (height - (bounds.bottom - bounds.top)) / 2);
  // Lines as flat as one level line are in the smallest box, whose height says nothing about the margin at its side.
  const margin = shown > MOST_MARGIN_PX ? BOX_ADDS_PX / 2 : shown;
  // "+ 0" makes a -0 a 0.
  const left = Math.round(cut ? bounds.left - margin : (bounds.left + bounds.right - width) / 2) + 0;
  const top = Math.round((bounds.top + bounds.bottom - height) / 2);
  return {left, top, right: left + width, bottom: top + height};
}

/** The widest a box's margin beside its lines is taken to be; boxes were seen up to 8 px wider than the points. */
const MOST_MARGIN_PX = 40;

/** The box moved back by `shift`, in whole pixels, with its width and height kept. */
export function boxMovedBack(box: Rect, shift: Point): Rect {
  const width = Math.round(box.right - box.left);
  const height = Math.round(box.bottom - box.top);
  const left = Math.round(box.left - shift.x);
  const top = Math.round(box.top - shift.y);
  return {left, top, right: left + width, bottom: top + height};
}

/** How far, in page pixels, the lines of a sticker may lie from their place before Draw says so. */
export const OFF_PLACE_PX = 4;

/** True when lines that lie this far from their place are not in it. */
export function liesOff(shift: Point): boolean {
  return Math.abs(shift.x) > OFF_PLACE_PX || Math.abs(shift.y) > OFF_PLACE_PX;
}

/** The device log's line about where a sticker's lines lie, read from the page after the Draw (TASK-0150). */
export function placeLogLine(shift: Point | null): string {
  if (!shift) {
    return 'sticker: the lines could not be read back from the page';
  }
  const px = (v: number) => Math.round(v * 10) / 10;
  return 'sticker: the lines lie ' + px(shift.x) + ' px right and ' + px(shift.y) + ' px down of their place';
}

// ---- A tablet held the other way than the note (TASK-0188) ----------------------------------------------------------

/**
 * The share of its full size that `insertSticker` puts a sticker in at, when the tablet is held the other way than the
 * note: three quarters on a Manta. The note app then shows the page larger and lays the sticker on that picture as it is,
 * so the share is the page's width / the width it is shown at. That equals its short side / long side on the three models,
 * whose pages have the size of the screen. Lines, pen width and selection box shrink alike
 * (measured on a Manta, supernote-plugins-common REF-0004). With note and tablet held alike the
 * share is 1.
 */
export const shrunkShare = (page: Size): number => Math.min(page.width, page.height) / Math.max(page.width, page.height);

/** True when the window is wider than high and the note page is not, or the other way round. */
export const heldOtherWay = (win: Size, page: Size): boolean => win.width > win.height !== isLandscape(page);

/**
 * How much larger than on the page a sticker is made while the tablet is held the other way than the note: as many times
 * as the page is shown larger, so that it comes in at full size and is only moved.
 */
export const heldFactor = (page: Size): number => 1 / shrunkShare(page);

/**
 * How much larger than on the page the Supernote gives the thickness, the boxes and the text box sizes of the items of the
 * open page: `heldFactor` while it is held the other way from the note, else 1. Points and `penWidth` are those of the page
 * (seen on a Manta, TASK-0194).
 */
export const heldBy = (win: Size, page: Size): number => (heldOtherWay(win, page) ? heldFactor(page) : 1);

/** A line element as far as its size goes. */
type SizedElement = {geometry?: {points?: Point[]; penWidth?: number} | null};

/** The elements with every length `k` times as large, from the page's left top: points and pen widths. */
export function scaledElements<E extends Record<string, unknown>>(elements: E[], k: number): E[] {
  return elements.map(el => {
    const geometry = (el as SizedElement).geometry;
    if (!geometry?.points) {
      return el;
    }
    const points = geometry.points.map(p => ({...p, x: Math.round(p.x * k), y: Math.round(p.y * k)}));
    const width = geometry.penWidth === undefined ? {} : {penWidth: Math.round(geometry.penWidth * k)};
    return {...el, geometry: {...geometry, points, ...width}};
  });
}

/** The width and height the elements draw: their points, each widened by half of its pen (96 pen units a pixel). */
export function drawnSize(elements: Record<string, unknown>[]): Size {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const el of elements) {
    const geometry = (el as SizedElement).geometry;
    const half = (geometry?.penWidth ?? 0) / 96 / 2;
    for (const p of geometry?.points ?? []) {
      [left, top, right, bottom] = [Math.min(left, p.x - half), Math.min(top, p.y - half), Math.max(right, p.x + half), Math.max(bottom, p.y + half)];
    }
  }
  return {width: Math.max(0, right - left), height: Math.max(0, bottom - top)};
}

/** How far a side of a sticker file may be from the side of the lines sent: this share of it, and SENT_OFF_PX. */
const SENT_OFF_SHARE = 0.01;
const SENT_OFF_PX = 24;

/**
 * Whether the sticker file holds the lines as large as they were sent. Lines made larger reach past the page, and
 * whether the Supernote keeps them there was seen for a part of the way only. A side held at the smallest selection says
 * nothing.
 */
export function holdsSent(file: Size | null, sent: Size): boolean {
  const fits = (got: number, want: number) =>
    Math.abs(got - want) <= want * SENT_OFF_SHARE + SENT_OFF_PX || (want <= SMALLEST_BOX_PX && got <= SMALLEST_BOX_PX + SENT_OFF_PX);
  return !!file && fits(file.width, sent.width) && fits(file.height, sent.height);
}

/** How far past the larger page a white line may reach before `whiteReachesPast` says the larger file will not hold it. */
export const WHITE_PAST_PX = 24;

/**
 * How far, in px, the white lines among these elements reach past the edge of a page of this size: their points, widened
 * by half of the pen. Lines made larger for a tablet held the other way are set against the page made as much larger.
 * All three larger stickers the Manta made smaller than sent (2027-01-01, TASK-0219) had white lines reaching past it by
 * more than WHITE_PAST_PX. Why the file is that much smaller is not known, so black lines past the page say nothing.
 */
export function whiteReachesPast(elements: Record<string, unknown>[], page: Size): number {
  let past = 0;
  for (const el of elements) {
    const geometry = (el as {geometry?: {points?: Point[]; penWidth?: number; penColor?: number} | null}).geometry;
    if (geometry?.penColor !== WHITE_PEN) {
      continue;
    }
    const half = (geometry.penWidth ?? 0) / 96 / 2;
    for (const p of geometry.points ?? []) {
      past = Math.max(past, half - p.x, half - p.y, p.x + half - page.width, p.y + half - page.height);
    }
  }
  return past;
}

/** How far the box of a larger sticker may be from the size its file and `k` ask for and still be only moved. */
const LARGER_BOX_PX = 2;

/**
 * Where the box of a sticker made `k` times as large (`heldFactor`) goes. `bounds` hold the lines and the mark in their
 * places, `file` is the size of the sticker file, and `margin` how far inside its upper left corner the points begin, in
 * pixels of the file. The page shows the sticker at 1 / `k` of that, so the lines lie `margin / k` inside the box. Only
 * the box and the file say where it goes, never lines read back: those were read a little too large (seen on a Manta,
 * TASK-0191). A box of another size than `file / k`, as after the tablet was turned meanwhile, is asked for at that size.
 */
export function largerRect(bounds: Rect, margin: Point, box: Rect, file: Size, k: number): Rect {
  // One side of the rectangle: where it starts and how long it is. The Supernote makes no selection smaller than
  // SMALLEST_BOX_PX, so a box at that size round a smaller sticker keeps its size, with the sticker in its middle.
  const side = (from: number, measured: number, full: number): [number, number] => {
    if (Math.abs(measured - full) <= LARGER_BOX_PX) {
      return [Math.round(from), measured];
    }
    return measured > full && measured <= SMALLEST_BOX_PX + BOX_OFF_PX ? [Math.round(from + (full - measured) / 2), measured] : [Math.round(from), Math.round(full)];
  };
  const [left, width] = side(bounds.left - margin.x / k, box.right - box.left, file.width / k);
  const [top, height] = side(bounds.top - margin.y / k, box.bottom - box.top, file.height / k);
  return {left: left + 0, top: top + 0, right: left + 0 + width, bottom: top + 0 + height};
}

/** What the selection box of a sticker adds to the lines it measures, about, in page pixels. */
const BOX_ADDS_PX = 12;
/** The Supernote makes no selection smaller than this, so a box near it says nothing about the size of its lines. */
const SMALLEST_BOX_PX = 180;
/** How far the side of a box may be from what is expected of it: this share of it, and BOX_OFF_PX. */
const BOX_OFF_SHARE = 0.08;
const BOX_OFF_PX = 24;

/**
 * The size the box of a new sticker says it was put in at: 1, `shrunkShare`, or null when the box does not tell. The
 * longer side of the box is set against the longer side of the lines. On a landscape page a box may or may not be cut at
 * the short side (both were seen), so there, for lines wider than that, only the heights are set against each other.
 * It does not tell for lines so small that the smallest box may hide the difference,
 * or for a box that fits neither size.
 */
export function boxShare(bounds: Rect, box: Rect, page: Size): number | null {
  const small = shrunkShare(page);
  const width = bounds.right - bounds.left;
  const height = bounds.bottom - bounds.top;
  const mayBeCut = isLandscape(page) && width > page.height;
  const full = (mayBeCut ? height : Math.max(width, height)) + BOX_ADDS_PX;
  if (full * small <= SMALLEST_BOX_PX + BOX_OFF_PX) {
    return null;
  }
  const side = mayBeCut ? box.bottom - box.top : Math.max(box.right - box.left, box.bottom - box.top);
  const fits = (expected: number) => Math.abs(side - expected) <= expected * BOX_OFF_SHARE + BOX_OFF_PX;
  const share = Math.abs(side - full * small) < Math.abs(side - full) ? small : 1;
  return fits(full * share) ? share : null;
}

type TaggedLine = {tag: string; a: Point; b: Point};

/** A line shorter than this across and down says nothing about the size: reads are whole pixels, up to 1 off each. */
const LINE_TELLS_PX = 40;

const extentOf = (a: Point, b: Point): number => Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));

/** The two ends of each planned line as `held` has them, found by its tag. Lines that are not there are left out. */
function readEnds(planned: TaggedLine[], held: ListedElement[]): {line: TaggedLine; a: Point; b: Point}[] {
  const byTag = new Map(held.map(el => [el?.userData, el]));
  return planned.flatMap(line => {
    const pts = byTag.get(line.tag)?.geometry?.points;
    return Array.isArray(pts) && pts.length >= 2 ? [{line, a: pts[0], b: pts[pts.length - 1]}] : [];
  });
}

/** The size each line that is long enough was read at, as a share of its planned length. */
function lengthShares(planned: TaggedLine[], held: ListedElement[]): {length: number; share: number}[] {
  return readEnds(planned, held).flatMap(({line, a, b}) => {
    const length = extentOf(line.a, line.b);
    return length >= LINE_TELLS_PX ? [{length, share: extentOf(a, b) / length}] : [];
  });
}

const nearShare = (read: {length: number; share: number}, share: number): boolean =>
  Math.abs(read.share - share) * read.length <= Math.max(OFF_PLACE_PX, read.length * share * BOX_OFF_SHARE);

/** The one size the lines read back agree on, 1 or `shrunkShare`; null when none is read or they do not agree. */
export function linesShare(planned: TaggedLine[], held: ListedElement[] | null, page: Size): number | null {
  const reads = lengthShares(planned, held ?? []);
  const found = [1, shrunkShare(page)].filter(share => reads.length > 0 && reads.every(r => nearShare(r, share)));
  return found.length === 1 ? found[0] : null;
}

/**
 * The size the box of a new sticker says it was put in at when the size of its file is known (`getStickerSize`, which gave
 * the full size on a Manta also for a sticker put in small): the longer side of the box against the longer side of the
 * file, 1 or `shrunkShare`, else null. On a landscape page file and box are cut at the short side alike. A box near the
 * smallest selection says nothing when it is as large as the file: it is not known what the file of a very small sticker
 * gives, and were both held at the smallest size, a sticker put in small would read as full size.
 */
export function fileShare(file: Size | null, box: Rect, page: Size): number | null {
  if (!file || !(file.width > 0) || !(file.height > 0)) {
    return null;
  }
  const side = Math.max(box.right - box.left, box.bottom - box.top);
  const share = side / Math.max(file.width, file.height);
  if (Math.abs(share - shrunkShare(page)) <= FILE_OFF_SHARE) {
    return shrunkShare(page);
  }
  return Math.abs(share - 1) <= FILE_OFF_SHARE && side > SMALLEST_BOX_PX + BOX_OFF_PX ? 1 : null;
}

/** How far the box over the file may be from 1 or from `shrunkShare`: both are whole pixels. */
const FILE_OFF_SHARE = 0.05;

/**
 * The share each source gives for a new sticker (null: it does not tell), and the one Draw goes by. `file` is left out
 * when the size of the sticker file was not asked for.
 */
export type StickerSize = {file?: number | null; box: number | null; lines: number | null; window: number; used: number};

/**
 * The size a new sticker was put in at. The size of its file counts when it was asked for and tells (`fileShare`), else
 * the box when it tells. When neither does, lines read back small are
 * believed, since they cannot read small otherwise; lines read at full size may be the sticker's own points from before
 * it was shrunk, so then the way the tablet is held, told by the window, decides.
 */
export function stickerSize(planned: TaggedLine[], held: ListedElement[] | null, bounds: Rect, box: Rect, page: Size, win: Size, file?: Size | null): StickerSize {
  const small = shrunkShare(page);
  const byBox = boxShare(bounds, box, page);
  const byLines = linesShare(planned, held, page);
  const byWindow = heldOtherWay(win, page) ? small : 1;
  const byFile = file === undefined ? undefined : fileShare(file, box, page);
  return {file: byFile, box: byBox, lines: byLines, window: byWindow, used: byFile ?? byBox ?? (byLines === small ? small : byWindow)};
}

const middleOf = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2;
};

/**
 * The rectangle `resizeLassoRect` is asked for when a sticker was put in small: the box divided by the share, in whole
 * pixels, with the lines in their place. The Supernote scales the lines and the pen width with the box, from its left and
 * top edges, also the part right of a cut box (seen on a Manta). The lines read back say where the
 * box must go, at the small size or at full size. When none can be read, the box goes where `boxFor` puts one of that size.
 */
export function fullSizeRect(planned: TaggedLine[], held: ListedElement[] | null, bounds: Rect, box: Rect, page: Size, size: StickerSize): Rect {
  const boxWidth = box.right - box.left;
  const boxHeight = box.bottom - box.top;
  const width = Math.round(boxWidth / size.used);
  const height = Math.round(boxHeight / size.used);
  const ends = size.lines === size.used ? readEnds(planned, held ?? []) : [];
  if (ends.length === 0) {
    // Lines read at full size while the box is small (a Manta): they lie where they would with the box at this left and
    // top at full size, and the resize scales from those two edges (TASK-0189).
    const byMiddle = boxFor(bounds, {left: 0, top: 0, right: width, bottom: height}, page);
    const shift = size.lines === 1 ? placementShift(planned, held ?? [], page) : null;
    if (!shift) {
      // Nothing read back that tells: by the middle, the last way out.
      return byMiddle;
    }
    // A side held at the smallest selection is wider than its lines ask for, so its edge says nothing about where they
    // lie; across it the box goes by its middle. Lines so narrow reach no page edge.
    const tells = (side: number) => side > SMALLEST_BOX_PX + BOX_OFF_PX;
    const left = tells(boxWidth) ? Math.round(box.left - shift.x) + 0 : byMiddle.left;
    const top = tells(boxHeight) ? Math.round(box.top - shift.y) + 0 : byMiddle.top;
    return {left, top, right: left + width, bottom: top + height};
  }
  const lefts: number[] = [];
  const tops: number[] = [];
  for (const {line, a, b} of ends) {
    // The same way round as planned, or the two ends swapped.
    const same = (line.b.x - line.a.x) * (b.x - a.x) + (line.b.y - line.a.y) * (b.y - a.y) >= 0;
    for (const [want, is] of same ? [[line.a, a], [line.b, b]] : [[line.a, b], [line.b, a]]) {
      lefts.push(want.x - (is.x - box.left) * (width / boxWidth));
      tops.push(want.y - (is.y - box.top) * (height / boxHeight));
    }
  }
  const left = Math.round(middleOf(lefts)) + 0;
  const top = Math.round(middleOf(tops)) + 0;
  return {left, top, right: left + width, bottom: top + height};
}

/** How far the lengths in `held` are from the planned ones, in pixels: the middle one of the lines found. */
function lengthOff(planned: TaggedLine[], held: ListedElement[]): number {
  const off = readEnds(planned, held).map(({line, a, b}) => Math.abs(extentOf(a, b) - extentOf(line.a, line.b)));
  return off.length > 0 ? middleOf(off) : 0;
}

/**
 * The items of the selection of a new sticker with their points in page pixels (TASK-0189). On a landscape page a Manta
 * gives x times long side / short side and y times short side / long side (log of 2026-12-30); those are turned back. A
 * Supernote may read right, so the lengths planned say which of the two is meant: the lines at their full length turned back,
 * else as read, else at the small size (`shrunkShare`) turned back, else as read. When neither fits, whichever is closer in length. An upright page is left as read.
 */
export function inPageUnits<E extends ListedElement>(planned: TaggedLine[], held: E[], page: Size): E[] {
  if (!isLandscape(page)) {
    return held;
  }
  const [x, y] = [page.height / page.width, page.width / page.height];
  const turned = held.map(el => {
    const points = el?.geometry?.points;
    return Array.isArray(points) ? {...el, geometry: {...el.geometry, points: points.map(p => ({...p, x: p.x * x, y: p.y * y}))}} : el;
  });
  const fits = (list: E[], share: number) => {
    const reads = lengthShares(planned, list);
    return reads.length > 0 && reads.every(r => nearShare(r, share));
  };
  for (const share of [1, shrunkShare(page)]) {
    if (fits(turned, share)) {
      return turned;
    }
    if (fits(held, share)) {
      return held;
    }
  }
  return lengthOff(planned, turned) < lengthOff(planned, held) ? turned : held;
}

/** How far the length of a new line may be from its planned length before it counts as the wrong size, in page pixels. */
export const OFF_SIZE_PX = 6;

/** True when most of the new lines that are found are not as long as planned (TASK-0188). False when none is found. */
export function wrongSize(planned: TaggedLine[], list: ListedElement[]): boolean {
  const ends = readEnds(planned, list);
  const off = ends.filter(({line, a, b}) => Math.abs(extentOf(a, b) - extentOf(line.a, line.b)) > OFF_SIZE_PX);
  return off.length * 2 > ends.length;
}

/** The share of their planned length the new lines were read at, for the log; null when none tells. */
export function readShare(planned: TaggedLine[], list: ListedElement[] | null): number | null {
  const reads = lengthShares(planned, list ?? []);
  return reads.length > 0 ? middleOf(reads.map(r => r.share)) : null;
}

/** True when two boxes are the same, give or take a pixel. A box already in its place is not moved. */
export function sameBox(a: Rect, b: Rect): boolean {
  return [a.left - b.left, a.top - b.top, a.right - b.right, a.bottom - b.bottom].every(d => Math.abs(d) <= 1);
}

/**
 * How far apart, in page pixels, two shifts of one sticker may be and still count as the same shift. The Supernote gives
 * points back rounded to whole pixels, twice, so lines of one sticker differ by 1 or 2 px.
 */
export const SHIFT_AGREE_PX = 2;

/** How far the lines of a sticker lie from their place, and the lines that took no part in that answer. */
export type Placement = {
  /** Null when fewer than half of the planned lines lie the same way. */
  shift: Point | null;
  /** How many planned lines the answer rests on. */
  kept: number;
  /** The lines left out, with their ends as planned and as read; `read` is null when the line was not there. */
  left: {tag: string; planned: Point[]; read: Point[] | null}[];
};

/**
 * Where the lines of a sticker lie, read from the items of its selection or of the page. Each planned line is found by its
 * tag, and has a shift when both its ends moved the same way, either way round. The answer is the mean of the shifts that
 * lie near the middle one (the median), when those are at least half of the planned lines.
 *
 * `planned` holds the points as they were written. With the `page` size, a read is compared with what it would give for a
 * line that did not move, not with the written point: the Supernote reads a point up to 1 px further down and left than
 * it was written, and a shift taken from that put the sticker 1 px off (TASK-0182). The mean then leaves out the ends
 * whose read is not sure (`selectionRead`), while there is a sure one.
 */
export function placement(planned: {tag: string; a: Point; b: Point}[], held: ListedElement[], page?: Size): Placement {
  const agree = (p: Point, q: Point) => Math.abs(p.x - q.x) <= SHIFT_AGREE_PX && Math.abs(p.y - q.y) <= SHIFT_AGREE_PX;
  const diff = (p: Point, q: Point): Point => ({x: p.x - q.x, y: p.y - q.y});
  const apart = (d: Point[]) => Math.max(Math.abs(d[0].x - d[1].x), Math.abs(d[0].y - d[1].y));
  const byTag = new Map(held.map(el => [el?.userData, el]));
  const expected = (p: Point) => (page ? selectionRead(p, page) : {x: p.x, y: p.y, sureX: true, sureY: true});
  const lines = planned.map(l => {
    const pts = byTag.get(l.tag)?.geometry?.points;
    const read = Array.isArray(pts) && pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null;
    let shift: Point | null = null;
    /** How far each end lies from the read expected of it, with whether that read is sure. */
    let ends: {d: Point; sureX: boolean; sureY: boolean}[] = [];
    if (read) {
      const [a, b] = [expected(l.a), expected(l.b)];
      const straight = [diff(read[0], a), diff(read[1], b)];
      const turned = [diff(read[0], b), diff(read[1], a)];
      const same = apart(straight) <= apart(turned);
      const [d, e] = same ? straight : turned;
      shift = agree(d, e) ? {x: (d.x + e.x) / 2, y: (d.y + e.y) / 2} : null;
      ends = [d, e].map((moved, i) => ({d: moved, sureX: (same ? [a, b] : [b, a])[i].sureX, sureY: (same ? [a, b] : [b, a])[i].sureY}));
    }
    return {tag: l.tag, planned: [l.a, l.b], read, shift, ends};
  });
  const shifts = lines.flatMap(l => (l.shift ? [l.shift] : []));
  const median = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2;
  };
  const middle = shifts.length > 0 ? {x: median(shifts.map(s => s.x)), y: median(shifts.map(s => s.y))} : null;
  const near = middle ? shifts.filter(s => agree(s, middle)) : [];
  const enough = near.length >= Math.max(1, planned.length / 2);
  const nearEnds = lines.flatMap(l => (middle && l.shift && agree(l.shift, middle) ? l.ends : []));
  const mean = (values: number[]) => values.reduce((n, v) => n + v, 0) / values.length;
  const along = (sure: number[], all: number[]) => mean(sure.length > 0 ? sure : all);
  return {
    shift: enough
      ? {
          x: along(nearEnds.filter(n => n.sureX).map(n => n.d.x), near.map(s => s.x)),
          y: along(nearEnds.filter(n => n.sureY).map(n => n.d.y), near.map(s => s.y)),
        }
      : null,
    kept: near.length,
    left: lines.filter(l => !middle || !l.shift || !agree(l.shift, middle)).map(({tag, planned: p, read}) => ({tag, planned: p, read})),
  };
}

/** The shift of `placement`: null when it cannot be told, and then Draw places the box by its middle (`boxFor`). */
export function placementShift(planned: {tag: string; a: Point; b: Point}[], held: ListedElement[], page?: Size): Point | null {
  return placement(planned, held, page).shift;
}

/** The device log's line about the lines that took no part in a shift, with up to 5 of them; null when none was left out. */
export function placementLine(found: Placement): string | null {
  if (found.left.length === 0) {
    return null;
  }
  const at = (points: Point[] | null) => (points ? points.map(p => Math.round(p.x) + ',' + Math.round(p.y)).join(' ') : 'not there');
  const shown = found.left.slice(0, 5).map(l => l.tag + ' planned ' + at(l.planned) + ' read ' + at(l.read));
  return 'sticker: ' + found.left.length + ' of ' + (found.kept + found.left.length) + ' left out of the shift: ' + shown.join('; ');
}

/** How far, beyond half its pen width, the lasso reaches past an old line it must hold, in page pixels. */
export const LASSO_EDGE_PX = 2;
/** The lasso stays at least this many pixels short of the drawn edge of an item on the layer that must stay out. */
export const LASSO_CLEAR_PX = 1;
/** The least the lasso reaches past the middle of an old line along its side, in page pixels, so it still holds the line. */
export const LASSO_MIN_REACH_PX = 1;

/**
 * The rectangle Draw lassoes to take old lines away: the box round their ends, with each side placed by what lies along it.
 * The lasso also takes items that lie only partly inside it, so a line along a side would be caught whether it goes or
 * stays. A side along which an old line lies reaches out past that line, by half the widest old line and LASSO_EDGE_PX. A
 * side that old lines only end on is pulled in by the same amount, so a line that stays along that side (the outline of a
 * merge) stays out, while the old lines that end there still cross the rectangle. Whole pixels, inside the page.
 *
 * `keepOut` are the drawn boxes of the other items on the layer, such as a neighbour's border across a gap
 * (`lassoKeepOut`). A side that reaches out stops LASSO_CLEAR_PX short of every such box that lies wholly beyond the old
 * lines along that side. So the reach is worked out for each Draw from the gaps and widths on the page, not fixed. Null
 * when there are no lines, when the rectangle comes out empty, or when a box lies so close that the side would reach less
 * than LASSO_MIN_REACH_PX past the old lines' middle: the lasso cannot hold them without the neighbour.
 */
export function oldLinesLasso(lines: {a: Point; b: Point; widthPx: number}[], page: Size, keepOut: Rect[] = []): Rect | null {
  if (lines.length === 0) {
    return null;
  }
  const b = boundsOf(lines.flatMap(l => [l.a, l.b]));
  const half = Math.ceil(Math.max(...lines.map(l => l.widthPx)) / 2);
  const out = half + LASSO_EDGE_PX;
  const pull = half + LASSO_EDGE_PX;
  const near = (u: number, v: number) => Math.abs(u - v) <= 1;
  const alongX = (x: number) => lines.some(l => near(l.a.x, x) && near(l.b.x, x));
  const alongY = (y: number) => lines.some(l => near(l.a.y, y) && near(l.b.y, y));
  const reach = {left: alongX(b.left), top: alongY(b.top), right: alongX(b.right), bottom: alongY(b.bottom)};
  const r = {
    left: Math.max(0, Math.floor(reach.left ? b.left - out : b.left + pull)),
    top: Math.max(0, Math.floor(reach.top ? b.top - out : b.top + pull)),
    right: Math.min(page.width, Math.ceil(reach.right ? b.right + out : b.right - pull)),
    bottom: Math.min(page.height, Math.ceil(reach.bottom ? b.bottom + out : b.bottom - pull)),
  };
  if (r.right <= r.left || r.bottom <= r.top) {
    return null;
  }
  // The boxes beside each side, measured against the rectangle before any side is pulled back, so none is missed.
  const acrossX = (k: Rect) => k.top < r.bottom && k.bottom > r.top;
  const acrossY = (k: Rect) => k.left < r.right && k.right > r.left;
  const limited = {...r};
  for (const k of keepOut) {
    if (reach.left && acrossX(k) && k.right < b.left) {
      limited.left = Math.max(limited.left, Math.ceil(k.right + LASSO_CLEAR_PX));
    }
    if (reach.right && acrossX(k) && k.left > b.right) {
      limited.right = Math.min(limited.right, Math.floor(k.left - LASSO_CLEAR_PX));
    }
    if (reach.top && acrossY(k) && k.bottom < b.top) {
      limited.top = Math.max(limited.top, Math.ceil(k.bottom + LASSO_CLEAR_PX));
    }
    if (reach.bottom && acrossY(k) && k.top > b.bottom) {
      limited.bottom = Math.min(limited.bottom, Math.floor(k.top - LASSO_CLEAR_PX));
    }
  }
  const short =
    (reach.left && b.left - limited.left < LASSO_MIN_REACH_PX) ||
    (reach.top && b.top - limited.top < LASSO_MIN_REACH_PX) ||
    (reach.right && limited.right - b.right < LASSO_MIN_REACH_PX) ||
    (reach.bottom && limited.bottom - b.bottom < LASSO_MIN_REACH_PX);
  return short ? null : limited;
}

/** How far inside the rectangle a line must run for the lasso to be sure to hold it: a read point can be 1 px off. */
const LASSO_SURE_PX = 1;

/**
 * Whether a lasso round `rect` is sure to hold the straight line from `a` to `b`. The Supernote takes a straight line when
 * the rectangle only touches it (measured, supernote-plugins-common REF-0019). Only its middle line counts, and it must
 * run LASSO_SURE_PX inside the rectangle.
 */
export function lassoSureToHold(rect: Rect, a: Point, b: Point): boolean {
  let from = 0;
  let to = 1;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  for (const [step, room] of [
    [-dx, a.x - rect.left - LASSO_SURE_PX],
    [dx, rect.right - LASSO_SURE_PX - a.x],
    [-dy, a.y - rect.top - LASSO_SURE_PX],
    [dy, rect.bottom - LASSO_SURE_PX - a.y],
  ]) {
    if (step === 0) {
      if (room < 0) {
        return false;
      }
    } else if (step < 0) {
      from = Math.max(from, room / step);
    } else {
      to = Math.min(to, room / step);
    }
  }
  return from <= to;
}

/** An item of the page as Draw reads it before the lasso: what `lassoKeepOut` looks at. */
export type KeepOutElement = {layerNum?: number; geometry?: {points?: Point[] | null; penWidth?: number} | null};

/**
 * The drawn boxes of the items on a layer that the lasso round old lines must leave out: every item with geometry points
 * (this plugin's lines and white marks, and the user's straight lines) other than the old lines themselves (`skip`, their
 * indices in the list). Each box is the box round its points, wider by half its pen width. A freehand stroke has no
 * geometry points; when the lasso catches one, `lassoVerdict` sees it and deletes nothing.
 */
export function lassoKeepOut(elements: KeepOutElement[], skip: ReadonlySet<number>, layerId: number): Rect[] {
  const out: Rect[] = [];
  elements.forEach((el, i) => {
    const pts = el?.geometry?.points;
    if (skip.has(i) || el?.layerNum !== layerId || !Array.isArray(pts) || pts.length === 0) {
      return;
    }
    const pen = el.geometry?.penWidth;
    const half = typeof pen === 'number' && pen > 0 ? pen / PEN_UNITS_PER_PX / 2 : 0;
    const box = boundsOf(pts);
    out.push({left: box.left - half, top: box.top - half, right: box.right + half, bottom: box.bottom + half});
  });
  return out;
}

/** An old line as Draw found it on the page before the lasso: its tag and ends, and its number and layer in that read. */
export type FoundOldLine = {tag: string; a: Point; b: Point; white?: boolean; widthPx: number; num: number | null; layerNum: number | null};

/**
 * Whether what the lasso holds may be deleted: 'works' only when it is exactly the old lines. Each old line must be held
 * once, found by its tag and its ends (`findOwnLine`), on the chosen layer, and with the same `numInPage` as in the read
 * when the device gives one. 'strokes' when the lasso holds more items than there are old lines; 'refused' for any other
 * difference, such as items without this plugin's tag.
 */
export function lassoVerdict(held: (ListedElement & {layerNum?: number})[], old: FoundOldLine[], layerId: number): 'works' | 'strokes' | 'refused' {
  if (held.length > old.length) {
    return 'strokes';
  }
  const used = new Set<number>();
  for (const l of old) {
    const at = held.findIndex((el, i) => !used.has(i) && findOwnLine([el], l) === 0);
    if (at < 0) {
      return 'refused';
    }
    const el = held[at];
    if (el.layerNum !== layerId) {
      return 'refused';
    }
    if (typeof el.numInPage === 'number' && l.num !== null && el.numInPage !== l.num) {
      return 'refused';
    }
    used.add(at);
  }
  return used.size === held.length ? 'works' : 'refused';
}

/** The sentence when lines may be on the page that Draw could neither put in their place nor take away. */
export const UNDO_LOST_MESSAGE = 'The new lines may be in the wrong place. Close this screen, look at the page, and tap undo to take them away if they are.';

/** The sentence that undo will not take this Draw away, with the reason; null when it will, or when nothing changed. */
export function noUndoLine(undo: UndoWay | null): string | null {
  const start = "The Supernote's undo can't take this drawing away, because";
  switch (undo) {
    case 'clears':
      return "The Supernote's undo can't take this Draw back, because it removed drawing to clear.";
    case 'layers':
      return `${start} the old border lines are on another layer than the new ones.`;
    case 'spread':
      return "The Supernote's undo can't take this Draw back, because the lines it took away lie on more than one layer.";
    case 'strokes':
      return `${start} other lines or drawing lie among the old border lines.`;
    case 'no-lasso':
      return `${start} the old border lines could not be selected on their own.`;
    case 'neighbours':
      return `${start} another line lies too close to the old border lines to take them away on their own.`;
    case 'refused':
      return `${start} the Supernote refused a step of the way that keeps undo.`;
    case 'new-layer':
      return `${start} the lines went onto a new layer through the note's file.`;
    default:
      return null;
  }
}

/** Why a Draw took its route, in a few words for the log. */
function routeReason(report: DrawPlanReport): string {
  if (report.outcome === 'turned') {
    return report.turned === 'unknown' ? 'the open page could not be read before a write' : 'another page was open before a write';
  }
  switch (report.undo) {
    case null:
      return 'nothing changed on the page';
    case 'works':
      return 'no clear was planned and every sticker step worked';
    case 'clears':
      return plural(report.clears, 'clear was', 'clears were') + " planned, and a clear deletes in the note's file";
    case 'layers':
      return 'the old lines are not on the chosen layer, and the lasso takes only the open layer';
    case 'spread':
      return 'nothing new is drawn and the old lines lie on more than one layer, and the lasso takes only the open layer';
    case 'strokes':
      return 'the lasso round ' + plural(report.oldLines, 'old line', 'old lines') + ' held ' + plural(report.lassoHeld ?? 0, 'item', 'items');
    case 'neighbours':
      return 'another item on the layer lies too close to the old lines for a lasso that holds only them';
    case 'refused':
      return 'the Supernote refused ' + (report.refusedStep ?? 'a step');
    case 'new-layer':
      return 'the layer is made in this Draw, and NEW_LAYER_BY_FILE is on';
    default:
      return report.refusedStep ?? 'the sticker could not be placed';
  }
}

/**
 * The one device log line that says which way a Draw went and why, written when it ends. 'sticker': one undo takes it away.
 * 'file': it went in by way of the note's file, as before. 'none': nothing changed. For example
 * "CPTIME draw: route sticker, undo works, because no clear was planned and every sticker step worked; outcome drawn,
 * 4 inserted, 0 of 0 old lines taken away, left on the chosen layer no, 2310 ms".
 */
export function drawRouteLine(report: DrawPlanReport): string {
  const route = report.undo === null ? 'none' : report.undo === 'works' || report.undo === 'lost' ? 'sticker' : 'file';
  return (
    `${LOG_PREFIX} draw: route ${route}, undo ${report.undo ?? 'none'}, because ${routeReason(report)}; ` +
    `outcome ${report.outcome}, ${report.inserted} inserted, ${report.oldRemoved} of ${report.oldLines} old lines taken away, ` +
    `left on the chosen layer ${report.leftOnLayer ? 'yes' : 'no'}, ${landingWords(report)}${report.totalMs} ms`
  );
}

/** Where the new lines landed, for the route line: empty when it was not checked. */
function landingWords(report: DrawPlanReport): string {
  switch (report.landing) {
    case 'chosen':
      return 'new lines on the chosen layer, ';
    case 'other':
      return `new lines on layer ${report.landedOn?.layerId ?? '?'} (${report.landedOn?.name ?? '?'}), not the chosen layer, `;
    case 'unknown':
      return 'layer of the new lines not known, ';
    default:
      return '';
  }
}

/** How many blocks the draw's progress bar has. */
export const PROGRESS_BLOCKS = 20;

/** The steps of a draw, a split or a clear, in order, and how long each usually takes on the device, in seconds. */
export type DrawStage = 'template' | 'strokes' | 'panel' | 'save' | 'read' | 'draw' | 'remove';
export const DRAW_STAGES: {stage: DrawStage; seconds: number}[] = [
  {stage: 'template', seconds: 26},
  {stage: 'strokes', seconds: 6.5},
  {stage: 'panel', seconds: 1},
  {stage: 'save', seconds: 0.5},
  {stage: 'read', seconds: 6},
  {stage: 'draw', seconds: 8},
  {stage: 'remove', seconds: 3},
];

/** How long inserting one line usually takes on the device, in seconds. */
export const INSERT_SECONDS_PER_LINE = 0.175;
/** How long putting a sticker in and moving it to its place usually takes on the device, in seconds. */
export const PLACE_SECONDS = 4;

/**
 * How much of the whole draw is done, 0 to 1, for the one progress bar. Each step takes a share of the bar by its usual
 * length; the step running now uses its own estimate (`stepSeconds`). `fraction` is known progress within the step; without
 * it the step fills with `elapsed` against `stepSeconds` and stops at 90 % of its share. The template's share counts only
 * when it is read in this draw (`withTemplate`), the removing step only when planned clears remove drawing (`withRemove`). The
 * result never reaches 1, as the screen closes when the draw ends.
 */
export function drawShare(
  stage: DrawStage,
  fraction: number | undefined,
  elapsed: number,
  stepSeconds: number,
  withTemplate: boolean,
  withRemove: boolean = true,
  skip: DrawStage[] = [],
): number {
  const counted = DRAW_STAGES.filter(
    s =>
      (s.stage !== 'template' || withTemplate || stage === 'template') &&
      (s.stage !== 'remove' || withRemove || stage === 'remove') &&
      (!skip.includes(s.stage) || s.stage === stage),
  );
  const index = counted.findIndex(s => s.stage === stage);
  const own = Math.max(0.1, stepSeconds);
  const total = counted.reduce((sum, s, i) => sum + (i === index ? own : s.seconds), 0);
  const before = counted.slice(0, Math.max(0, index)).reduce((sum, s) => sum + s.seconds, 0);
  const inStep = fraction !== undefined ? Math.max(0, Math.min(1, fraction)) : Math.min(0.9, Math.max(0, elapsed) / own);
  return Math.min((PROGRESS_BLOCKS - 0.5) / PROGRESS_BLOCKS, (before + inStep * own) / total);
}

/** The progress bar for a share done (0 to 1): `PROGRESS_BLOCKS` blocks, ■ filled and □ empty. */
export function progressBar(share: number): string {
  const filled = Math.max(0, Math.min(PROGRESS_BLOCKS, Math.floor(share * PROGRESS_BLOCKS)));
  return '■'.repeat(filled) + '□'.repeat(PROGRESS_BLOCKS - filled);
}

/** How many pixels short of the end of a list still count as the end, so a list scrolled to its last row hides the marker. */
export const MORE_BELOW_TOLERANCE = 4;

/** Whether the "▼ More below" line shows under a list: the list is taller than its window and not scrolled to the end. */
export function showsMoreBelow(contentHeight: number, windowHeight: number, scrollY: number, tolerance: number = MORE_BELOW_TOLERANCE): boolean {
  if (contentHeight <= 0 || windowHeight <= 0) {
    return false;
  }
  return contentHeight - (Math.max(0, scrollY) + windowHeight) > tolerance;
}

// ---- Log lines of what Draw planned and what is on the page ---------------------------------------------------------

/*
 * These lines let the device log show, over USB, which lines and white marks are on a page and what a Draw asked for, so
 * the two can be compared without a new Draw (TASK-0021). Read them with `adb logcat -d -s ReactNativeJS | grep CPTIME`.
 */

/** A number for a log line: at most two decimals, and "none" when the device gave no number. */
function logNumber(v: unknown): string {
  return typeof v === 'number' && Number.isFinite(v) ? String(Math.round(v * 100) / 100) : 'none';
}

/** A point for a log line, such as "(774,707)". */
function logPoint(p: {x?: unknown; y?: unknown} | null | undefined): string {
  return '(' + logNumber(p?.x) + ',' + logNumber(p?.y) + ')';
}

/** Both ends of a list of points for a log line, such as "(774,707)-(774,1254)", with the count when it is not two. */
function logEnds(points: unknown): string {
  if (!Array.isArray(points) || points.length === 0) {
    return 'no points';
  }
  const ends = logPoint(points[0]) + '-' + logPoint(points[points.length - 1]);
  return points.length === 2 ? ends : ends + ' (' + points.length + ' points)';
}

/**
 * The log line Draw writes for one planned black line or white mark, before it changes anything. `tag` is the tag the line
 * goes on the page with, so the line can be matched with the line the opening logs (`ownElementLogLine`). For example
 * "CPTIME plan: white mark cp1|k3x9a2|w1 (786,710.5)-(800,710.5), 14 px, 1344 units, colour 254".
 */
export function plannedLineLogLine(line: {a: Point; b: Point; white: boolean; widthPx: number; units: number; penColor: number}, tag: string): string {
  const kind = line.white ? 'white mark' : 'black line';
  return `${LOG_PREFIX} plan: ${kind} ${tag} ${logEnds([line.a, line.b])}, ${logNumber(line.widthPx)} px, ${logNumber(line.units)} units, colour ${logNumber(line.penColor)}`;
}

/**
 * The log line Draw writes for one line of this plugin that the plan takes away, as the main page read it when it opened.
 * It has no colour: a line taken away is always one of this plugin's black lines. For example
 * "CPTIME plan: line taken away cp1|aaaaaa|b2 (774,707)-(774,1254), 10 px, 960 units".
 */
export function takenLineLogLine(line: {tag: string; a: Point; b: Point; widthPx: number; units: number}): string {
  return `${LOG_PREFIX} plan: line taken away ${line.tag} ${logEnds([line.a, line.b])}, ${logNumber(line.widthPx)} px, ${logNumber(line.units)} units`;
}

/** An element as the device lists it, with the fields the opening log reads. Any of them may be missing. */
export type LoggedElement = LayerElement & {thickness?: unknown};

/**
 * The log line the main page writes when it opens, for one element of the page that carries this plugin's tag, or null for
 * any other element. It gives the numbers as the device holds them: the tag, both ends, `geometry.penWidth`, `thickness`,
 * the pen colour, `numInPage` and `layerNum`. For example
 * "CPTIME on page: cp1|k3x9a2|w1 (786,710.5)-(800,710.5), penWidth 1344, thickness 1344, penColor 254, numInPage 12, layerNum 1".
 */
export function ownElementLogLine(el: LoggedElement): string | null {
  const tag = ownTag(el?.userData);
  if (!tag) {
    return null;
  }
  const g = el.geometry;
  const penColor = typeof g?.penColor === 'number' ? g.penColor : el.stroke?.penColor;
  return [
    `${LOG_PREFIX} on page: ${String(el.userData)} ${logEnds(g?.points)}`,
    `penWidth ${logNumber(g?.penWidth)}`,
    `thickness ${logNumber(el.thickness)}`,
    `penColor ${logNumber(penColor)}`,
    `numInPage ${logNumber(el.numInPage)}`,
    `layerNum ${logNumber(el.layerNum)}`,
  ].join(', ');
}

// ---- Keeping the tablet awake during a draw -------------------------------------------------------------------------

/*
 * The Supernote goes to sleep 20 s after the last touch, with the plugin's screen still showing, and nothing runs while it
 * sleeps. The tablet's vibration service holds a wake lock while it plays a pattern, and the Supernote has no vibration
 * motor, so a pattern that waits a long time and then "vibrates" for 1 ms keeps the tablet awake with nothing felt or
 * heard. The pattern ends by itself, so a hold is never left behind for long if the plugin's code dies. Each new request
 * replaces the pattern playing, so a draw asks for one long pattern and asks again only when it runs short.
 */

/** The shortest hold the plugin asks for. */
export const HOLD_MIN_MS = 60_000;
/** The longest hold the plugin asks for at once. */
export const HOLD_MAX_MS = 600_000;
/** The hold for a draw whose length the plugin cannot estimate when it asks. */
export const HOLD_UNKNOWN_MS = 300_000;
/** The draw asks again with a fresh pattern when less than this is left of the one playing. */
export const HOLD_REARM_MS = 30_000;
/** How often the draw checks whether the pattern runs short. */
export const HOLD_CHECK_MS = 5_000;

/**
 * How long to ask the tablet to stay awake for a draw expected to take `expectedSeconds`: twice that plus 30 s, at least
 * HOLD_MIN_MS and at most HOLD_MAX_MS, in whole milliseconds. Null, when the plugin cannot estimate the draw, gives HOLD_UNKNOWN_MS.
 */
export function holdMs(expectedSeconds: number | null): number {
  if (expectedSeconds === null || !Number.isFinite(expectedSeconds)) {
    return HOLD_UNKNOWN_MS;
  }
  const ms = Math.round(2 * Math.max(0, expectedSeconds) * 1000 + 30_000);
  return Math.min(HOLD_MAX_MS, Math.max(HOLD_MIN_MS, ms));
}

/** The pattern for the vibration service: wait `ms`, then vibrate 1 ms. A single duration would hold nothing. */
export function holdPattern(ms: number): number[] {
  return [ms, 1];
}

/** Whether the draw asks again: less than HOLD_REARM_MS is left of the pattern that ends at `heldUntilMs`. */
export function asksAgain(heldUntilMs: number, nowMs: number): boolean {
  return heldUntilMs - nowMs < HOLD_REARM_MS;
}

/**
 * The device log line with how long the template read took to leave out thin template lines (TASK-0032), for the native
 * reader and for the JavaScript one, for example "CPTIME template walls: native 1404x1872, 38 ms".
 */
export function templateWallsLine(reader: 'native' | 'JavaScript', width: number, height: number, ms: number): string {
  return `${LOG_PREFIX} template walls: ${reader} ${width}x${height}, ${Math.round(ms)} ms`;
}

/** The device log line when the vibration service took the request, for example "CPTIME awake: asked for 300 s". */
export function awakeAskedLine(ms: number): string {
  return `${LOG_PREFIX} awake: asked for ${Math.round(ms / 1000)} s`;
}

/** The device log line when asking threw. */
export function awakeFailedLine(message: string): string {
  return `${LOG_PREFIX} awake: asking failed: ${message}`;
}

/** The device log line when the draw gave the hold back. */
export const AWAKE_RELEASED_LINE = `${LOG_PREFIX} awake: released`;

/** The device log line when giving the hold back threw. */
export function awakeReleaseFailedLine(message: string): string {
  return `${LOG_PREFIX} awake: release failed: ${message}`;
}
