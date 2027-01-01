/**
 * Plugin screen, opened by the toolbar button "Comic Panels". There is one working page: a
 * picture of the page with its panels on the left, and one column on the right with a toolbar of icons, the settings of the
 * lines and the numbers of what is in use. Four rows stand under the picture: Draw panels in, Templates, Draw on layer and Page
 * set-up; held upright over the full width under both columns, held sideways as wide as the picture. The last three open a page. The black title bar has Cancel at the left and Draw at the right, and the band under
 * it holds every message, which also says how many panels are selected. Nothing on the page moves when another tool is used.
 *
 * A tap on a panel selects it, and a second tap unselects it; a tap on a line selects the line. Every press plans a change
 * that exists only in the plugin until Draw, and the picture shows every planned line at once. Draw is the only control that
 * changes the note. Page set-up opens a page with the values of this page and of new pages. The row "Draw panels in" says what Draw makes: with
 * "Layer" it draws the planned lines and closes the plugin; with "Template" it draws them and then makes the
 * page's panels its template (FEAT-0007): the open page gets them as its background. Cancel
 * leaves the note as it was. The round "?" at the right end of the band opens the help page.
 * @format
 */

import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {panelPicture} from './src/panel-picture';
import {fallbackLine, everySideKnown, hasNoPanel, heldShown, oldBorderNames, panelsToDraw, pictureLines, shadeRects, stepCounts, templateUnderOwn, whitePanelsOf} from './src/pagePlan';
import {canMerge, borderOffShown, changeSetting, pressBorderOff, settingsShown, type OutlineSetting} from './src/outlineSettings';
import {changeHeld, heldAgain, heldAt, heldLines, removeHeld, whyNotHeld, type HeldAsk, type HeldBorder} from './src/outlineHeld';
import {heldSnapTargets, lineAtPen, plannedClears, selectAll as selectAllIds, startsAgain, toggleAt, waysShown, whyNoSlant} from './src/outlineAsk';
import {addLine, addRequest, emptyPlan, gridOffered, openWay, planNow, pressed, pressWay, redoPress, selectionAfter, undoPress, withPage, type OutlineAttempt, type OutlinePlan, type OutlineStore} from './src/outlinePlan';
import {areaIn} from './src/outlineChange';
import {countedClears, outlineClearLabels, recounted, regionOfOutline} from './src/outlineClear';
import {oldBordersInside} from './src/outlineDraw';
import {outlinesFromSaved, readOutlines} from './src/outlineRead';
import {panelsBlockText, readPanelsBlock, PANELS_BLOCK_KEYWORD, type SavedPanels} from './src/savedPanels';
import {isSpot, type Outline, type OutlinePage} from './src/outlineShape';
import {panelLines, replacement, templateHoldsPanels} from './src/panel-lines';
import {PanelLinesView} from './src/PanelLines';
import {makeDrawingPicture} from './src/supernote-drawing';
import {lineQuad, penShift} from './src/panel-picture';
import {Keyboard, StyleSheet, Text, View, unstable_batchedUpdates, useWindowDimensions} from 'react-native';
import {PluginManager} from 'sn-plugin-lib';
import {BUTTON_COMIC_PANELS, BUTTON_PANEL} from './src/buttons';
import {clearLayers, countClear, sortPage, suggestedTicks, type Item} from './src/clear';
import {ClearPage, type ClearRequest, type PanelContents} from './src/ClearPage';
import {ColourSquares} from './src/ColourSquares';
import {DropDown, DropDownHost} from './src/DropDown';
import {isNewPage, type LineGrip} from './src/edits';
import {MORE_BELOW_HEIGHT, fitSize, type Point, type Size} from './src/geometry';
import {DEFAULT_GAPS, DEFAULT_MARGINS, type Gaps, type LayoutId, type Margins, type SplitDirection} from './src/layouts';
import {GapsRow, type OnGap} from './src/GapsRow';
import {commitTypedNumber} from './src/NumberField';
import {GAP_NAMES, MARGIN_NAMES, WIDTH_NAME, columnValues, hasBorderLines, nearestWidth, pageShows, numbersAtOpening, takeFromOutlines, takenSources, type ColumnValues, type Shows, type Taken, type ValueKey} from './src/pageNumbers';
import type {PageValues} from './src/PageTable';
import {useQuickPick} from './src/quickPick';
import {HelpPage} from './src/HelpPage';
import {helpTopics} from './src/helpTopics';
import {LayerPage} from './src/LayerPage';
import {KeyboardRoom} from './src/KeyboardRoom';
import {KeyboardLift} from './src/KeyboardLift';
import {LayoutPage} from './src/LayoutPage';
import {BAND_HEIGHT, BAND_LINE, BAR_HEIGHT, BLACK, BOX_SIZE, MARGIN, OFF_OPACITY, StatusBand, TEXT_SIZE, TickBox, WHITE} from './src/Look';
import {
  LAYER_ROW_OFF_SENTENCE,
  LAYER_ROW_SENTENCE,
  MAIN_COLUMNS_TOP,
  NARROW_WINDOW,
  OPEN_ROW_HEIGHT,
  LOW_ROW_HEIGHT,
  OpenRow,
  WIDTH_DROP_WIDTH,
  SETTING_NAMES,
  PANEL_LAYERS_ROW_SENTENCE,
  PairRow,
  SETUP_ROW_SENTENCE,
  SMALL_WINDOW,
  isSideways,
  ColumnLine,
  DIVIDED_COLUMN_GAP,
  SettingsColumn,
  SideRow,
  mainColumns,
  marginsValue,
} from './src/MainLayout';
import {MainPagePicture} from './src/MainPagePicture';
import {keepSnap, snapIsOn} from './src/LineGrips';
import {createSettingsStore, settingsText, type SettingName, type SettingValue} from './src/settings';
import {penShown} from './src/lineAtPen';
import {PageSetUp} from './src/PageSetUp';
import {BACKUP_ACTION, BACKUP_NONE, BACKUP_ROW, backupSentence, COPYING_BACKUP_TEXT, type Backup} from './src/backup';
import {putBackupBack, readBackup} from './src/supernote-backup';
import {ListWindow} from './src/ListWindow';
import {SettingRow, TitleBar, type PickerRow} from './src/PanelPicker';
import {
  ACROSS_DEFAULT,
  addLineBand,
  BORDER_COLOURS,
  CANCEL_LABEL,
  CLOSE_LABEL,
  hasOwnPanels,
  noUndoWarning,
  oldBorderWarning,
  TEMPLATES_ROW,
  TEMPLATES_ROW_DESCRIPTION,
  DEFAULT_BORDER_COLOUR,
  MARGINS_STAY_MESSAGE,
  PANEL_LAYERS_ROW,
  DEFAULT_BORDER_WIDTH,
  DRAWING_MESSAGE,
  DRAW_BUTTON_LABEL,
  EMPTY_LAYER_NAME_MESSAGE,
  HELP_TITLE,
  LINE_SELECTED_MESSAGE,
  LOG_PREFIX,
  MAIN_PAGE_ROWS,
  MIXED_LABEL,
  nearestWidthLine,
  takenMessage,
  NOTHING_TICKED_MESSAGE,
  HIDDEN_TEMPLATE_MESSAGE,
  GAPS_STAY_MESSAGE,
  templateHidden,
  NO_PICK,
  NO_PANEL_ON_PAGE_MESSAGE,
  NO_PANEL_THERE_MESSAGE,
  PAGE_SETUP_ROW,
  PANEL_LAYERS_TITLE,
  PICTURE_FAILED_MESSAGE,
  READING_PAGE_MESSAGE,
  SAME_AS_TEMPLATE,
  READING_TEMPLATE_MESSAGE,
  ROW_NAMES,
  SCREEN_TITLE,
  SELECT_HINT_MESSAGE,
  STROKES_UNREADABLE_MESSAGE,
  UNTICK_TEMPLATE_MESSAGE,
  WORKING_OUT_MESSAGE,
  afterDrawPlanMessage,
  borderWidthChoice,
  borderWidthRow,
  defaultLayerChoice,
  drawShare,
  borderLineLayers,
  userBorderLines,
  ownPageLines,
  ownSlantedPageLines,
  firstTicks,
  newPageLine,
  withOwnLayers,
  holdMs,
  isNoteFile,
  layoutBandLine,
  freshLayerName,
  layerChoiceOf,
  layerRowValue,
  layerProblem,
  layersVerdict,
  lineSnappedLine,
  mainPageSizeLine,
  noFreeLayerLine,
  openReadLine,
  OPEN_STARTED_LINE,
  plannedLine,
  progressBar,
  resolveLayerChoice,
  selectionLine,
  pageLinesFor,
  usableLine,
  whyNotFromPicture,
  heldBy,
  wallsForTicks,
  isShapeMark,
  type AcrossChoice,
  type BorderColour,
  type BorderWidthChoice,
  type DrawPlanReport,
  type DrawStage,
  type Layer,
  type LayerChoice,
  type LayerPick,
  type RowKey,
  pickableLayers,
  gapsWaitingLine,
  noGapsNeededLine,
  sharedLayerLine,
} from './src/plan';
import {NO_GAP_STATE, foreseenNoUndo, gapState, isOwnLayer, layerPlaceSentence} from './src/drawWhite';
import {readStrokePlaces, type StrokePlace} from './src/stroke-places';
import {
  choiceKey,
  choiceLabel,
  isTicked,
  panelChoices,
  sourcesAfterRemember,
  sourcesSummary,
  toggleChoice,
  type PanelSources,
  type ReadElement,
} from './src/panels';
import {PEN_UNITS_PER_PX, regionRectangles, type CellGrid} from './src/pixels';
import type {KeptShape} from './src/edits';
import {readShapeBlock, readShapeMark, shapeBlockText, SHAPE_BLOCK_KEYWORD, type Marked} from './src/shapeMark';
import type {InkPixels} from './src/inkPixels';
import {reportPartsTo, tapClock, type TapClock} from './src/tapClock';
import {ClearLabels, MarginLines, KeptOutlinesView, PageEdgeView, PlannedLinesView} from './src/PlannedLines';
import {PANELS_ROW_HEIGHT, PanelsRow} from './src/PanelsRow';
import {TemplatesPages, type TemplatesDevice} from './src/TemplatesPages';
import {addTemplatePage, deleteTemplates, listTemplates, renameTemplate} from './src/templates-run';
import {ToolBar, type ToolState} from './src/ToolBar';
import {Tools} from './src/Tools';
import type {ToolName} from './src/toolIcons';
import {
  HIDDEN_BACKGROUND_LINE,
  CANNOT_UNDO_MESSAGE,
  CHECKING_UPDATE_MESSAGE,
  DEFAULT_DRAW_AS,
  NO_TEMPLATE_MADE_MESSAGE,
  cleanTemplateName,
  makesNoTemplate,
  noTemplateLine,
  noTemplateUnfinished,
  panelsSentence,
  drawChoices,
  templateDrawLine,
  templateLayers,
  templateLeftNote,
  templateMayFollow,
  templateAddsNothing,
  isOwnItem,
  templateNotes,
  thinPlannedCount,
  NOTE_REFUSAL_ROW,
  BAND_NOTE_REFUSAL,
  DRAW_ERROR_TEXT,
  NOTHING_CHANGED_TEXT,
  PART_DONE_TEXT,
  TEMPLATE_PAGE_REPLACED,
  REPLACE_TEMPLATE_QUESTION,
  KEEP_TEMPLATE_WORD,
  REPLACE_TEMPLATE_WORD,
  TEMPLATE_NOT_REPLACED_TEXT,
  TEMPLATE_PAGE_REPLACED_WARNING,
  UNFINISHED_CLOSE,
  DRAW_UNDER_WAY_TEXT,
  unfinishedRunText,
  UNFINISHED_OPEN_AGAIN,
  drawUnfinished,
  templateUnfinished,
  type DrawAs,
  type PageChoice,
  type TemplateElement,
} from './src/template';
import {
  askUnfinished,
  takeUnfinishedRun,
  closeScreen,
  drawPlan,
  showScreen,
  NEW_LAYER_BY_FILE,
  makePagePicture,
  makePageTemplate,
  makeSavedTemplate,
  templateFilesDevice,
  readCurrentPage,
  readLayers,
  readOwnList,
  readPageElements,
  readPageItems,
  readSettingsText,
  writeSettingsText,
  readBackgroundText,
  readTemplateFacts,
  readTemplateMap,
  saveNote,
  setProgressListener,
  timed,
  whileAwake,
  type PageInfo,
} from './src/supernote';


/*
 * The choices below are kept for as long as the plugin runs: the screen is rebuilt on each button press, and a module
 * variable outlives it. The selection and the planned changes start again on each opening (the ticks of Panel layers are
 * remembered by name in sourcesMemory, or in pageTicks after Start again); a layer is found by its name.
 */
const MARGIN_SIDES = Object.keys(MARGIN_NAMES) as (keyof Margins)[];
const GAP_WAYS = Object.keys(GAP_NAMES) as (keyof Gaps)[];
let gapMemory: Gaps = DEFAULT_GAPS;
let widthMemory: BorderWidthChoice = DEFAULT_BORDER_WIDTH;
let colourMemory: BorderColour = DEFAULT_BORDER_COLOUR;
let marginMemory: Margins = DEFAULT_MARGINS;
let acrossMemory: AcrossChoice = ACROSS_DEFAULT;
let sourcesMemory: PanelSources | null = null;
/** The names of the layers the user unticked under Panel layers: the user's own lines on them tick nothing (TASK-0125). */
const untickedByHand = new Set<string>();
/**
 * The ticks of the pages on which Start again was pressed, by note and page (`pageKey`). They hold for that page only: kept
 * in sourcesMemory they would hide the template's panels of every other page (TASK-0062).
 */
const pageTicks = new Map<string, {page: PageInfo; ticks: PanelSources}>();
const pageKey = (p: PageInfo) => p.page + '|' + p.filePath;
/** What the dialog after a Draw said, by page, kept until it is answered, for the band of the next opening (TASK-0144). */
const unfinishedPages = new Map<string, string>();
/** True while a Draw of this run of the plugin is under way, also when the screen was mounted anew meanwhile. */
let drawUnderWay = false;
/** A drawing that was not waited for any longer; the lock of Draw stays until it ends. */
let abandonedDraw: Promise<unknown> | null = null;
/** How long the opening waits for the shapes kept in the page's background picture; after that there are none. */
const SHAPE_BLOCK_WAIT_MS = 2000;
/** How long the screen waits for `closePluginView` before it goes on. */
const CLOSE_WAIT_MS = 5000;
const DRAW_WAIT_MS = 300_000;

/** The value, or a rejection with `else` when none came in `ms`. */
function within<T>(ms: number, work: Promise<T>, otherwise: () => Error): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([work, new Promise<never>((_, no) => (timer = setTimeout(() => no(otherwise()), ms)))]).finally(() => clearTimeout(timer));
}
/**
 * Drops the ticks kept for pages a template run changed. A page updated with its new background opens with the
 * template ticked again: only its ticks are dropped. When a page was added, the pages after it have other numbers, so their
 * ticks are dropped.
 */
function forgetPageTicks(p: PageInfo, made: {outcome: string; page: PageChoice}, noteUnchanged: boolean): void {
  if (made.page === 'none' || noteUnchanged) {
    return;
  }
  if (made.page === 'update' && made.outcome === 'done') {
    pageTicks.delete(pageKey(p));
    return;
  }
  for (const [key, kept] of pageTicks) {
    if (kept.page.filePath === p.filePath && kept.page.page > p.page) {
      pageTicks.delete(key);
    }
  }
}
/** What "Panels" under the picture is set to is kept like the settings above. */
let drawAsMemory: DrawAs = DEFAULT_DRAW_AS;
/** The settings above and Snap are kept in a file too, for the next run (TASK-0143). No tap waits for it. */
const settingsStore = createSettingsStore(
  {read: () => readSettingsText(), write: text => writeSettingsText(text)},
  () => ({drawAs: drawAsMemory, width: widthMemory, colour: colourMemory, gaps: gapMemory, margins: marginMemory, snap: snapIsOn()}),
  line => logLine(line),
);

/** The squares of the Border colour row: one per colour, filled with its own grey, with the pen colour as the value. */
const COLOUR_SQUARES = BORDER_COLOURS.map(c => ({value: c.penColor, label: c.label, square: c.square}));

/** In `message`: the sentence about the chosen value of "Panels", which is worked out again as the page is checked. */
const PANELS_SAID = '\u0000panels';

/**
 * The page on the screen. ‹ goes back to the main page from Clear drawing, the layouts, Layer, the help and Page set-up, and to Page set-up
 * from the Panel layers, which open from the main page.
 */
type SubPage = 'main' | 'clear' | 'layouts' | 'layer' | 'setup' | 'layers' | 'templates' | 'help';
/** The steps a Draw on the main page does not take, so the progress bar leaves them out. */
const DRAW_SKIPPED: DrawStage[] = ['template', 'strokes', 'panel'];

const NO_TEMPLATE: TemplateState = {state: 'off', map: null, pixels: null, note: null};
/** The template's walls in 4 px cells, and its ink pixel by pixel (`pixels`), which puts merge lines on a border's own pixels. */
type TemplateState = {state: 'off' | 'reading' | 'ready'; map: CellGrid | null; pixels: InkPixels | null; note: string | null};
const NO_SOURCES: PanelSources = {template: false, layers: []};
/**
 * What the page holds for the question whether the background can be changed: its items, and why the note file does not
 * let the background be changed (null when it does). Read once per opening, only with Draw as Template; `items` null when
 * the read failed.
 */
type TemplateFacts = {state: 'off' | 'reading' | 'ready'; items: TemplateElement[] | null; noteRefusal: string | null};
const NO_FACTS: TemplateFacts = {state: 'off', items: null, noteRefusal: null};
const HIDDEN = {layerIds: [], names: []};

/**
 * The Clear page that is open: the selected panels, what the page holds in each (null while it is read), the sentence when
 * the read failed, and the choices made on the page.
 */
type ClearEdit = {panels: Outline[]; analyses: PanelContents[] | null; error: string; ticked: number[]; across: AcrossChoice};

/** True when a Draw changed the note: the lines went in, or something was taken away before the lines were refused. */
function drawChangedNote(report: DrawPlanReport): boolean {
  return report.outcome === 'drawn' || (report.outcome === 'not-drawn' && (report.removed > 0 || report.oldRemoved > 0));
}

/** What Undo brings back besides the plan. */
type PlanView = {selection: string[]; ticks: PanelSources; line: HeldBorder | null};
type PlanStore = OutlineStore<PlanView>;

const sameMargins = (a: Margins, b: Margins): boolean => a.top === b.top && a.left === b.left && a.bottom === b.bottom && a.right === b.right;

/** True when the same layers and the template are ticked, in any order. */
function sameTicks(a: PanelSources, b: PanelSources): boolean {
  return a.template === b.template && a.layers.length === b.layers.length && a.layers.every(l => b.layers.some(m => m.layerId === l.layerId));
}

/** Writes one line to the device log. Logging never stops the plugin: a line that cannot be written is dropped. */
function logLine(line: string): void {
  try {
    console.log(line);
  } catch {
    // Nothing to do: the log is only for reading afterwards.
  }
}

/**
 * Runs one read of the device while the plugin opens and writes its time to the device log (`openReadLine`), whether it
 * answers or throws. The read itself is called as before.
 */
async function readTimed<T>(name: string, read: () => Promise<T>): Promise<T> {
  const t0 = Date.now();
  try {
    return await read();
  } finally {
    logLine(openReadLine(name, Date.now() - t0));
  }
}

/** The shape of a Supernote page, 3 to 4. It stands in for the page while that is read, so nothing under the picture jumps. */
const USUAL_PAGE: Size = {width: 1920, height: 2560};

/** The white space that parts the column from the rows under it; there is no line there (TASK-0149). */
const UNDER_ROWS_TOP = 2;
/** The rows under the picture and the column: Layer or Template (TASK-0142), then the three that open a page (TASK-0098). */
const ROWS_HEIGHT = UNDER_ROWS_TOP + PANELS_ROW_HEIGHT + 3 * OPEN_ROW_HEIGHT;
/**
 * The same held sideways, where the rows are lower and stand in the picture's column (TASK-0184): the space over them, the
 * rows, and the space under the last one.
 */
const SIDE_ROWS_GAP = 5;
const SIDE_ROWS_FOOT = 4;
const SIDE_ROWS_HEIGHT = SIDE_ROWS_GAP + 4 * LOW_ROW_HEIGHT + SIDE_ROWS_FOOT;
/** The title bar, the band with its two lines, and the space under it, where the picture starts. */
const PICTURE_TOP = BAR_HEIGHT + BAND_HEIGHT + MAIN_COLUMNS_TOP;
/** What the window keeps under the picture: the rows, and three more lines for warnings and messages in the band (TASK-0154). */
const UNDER_PICTURE_HEIGHT = ROWS_HEIGHT + 3 * BAND_LINE;

function Screens(): React.JSX.Element {
  /** When this render started: the values worked out until the page is returned count for the tap's log line. */
  const renderStart = Date.now();
  const [subPage, setSubPage] = useState<SubPage>('main');
  /**
   * Where the list of the working page was left, so that going back from a page shows it there (TASK-0187). A page opened
   * from a row starts at its top, so every other list keeps no place.
   */
  const mainPlace = useRef(0);
  /** The window, and the width of the main page's columns as measured on the screen; the window's width until then. */
  const win = useWindowDimensions();
  const [pageWidth, setPageWidth] = useState<number | null>(null);
  /** True once the window and picture sizes are in the log; they are written once per run of the screen. */
  const sizesLogged = useRef(false);
  const logSizes = useCallback(
    (shown: Size) => {
      if (!sizesLogged.current) {
        sizesLogged.current = true;
        console.log(mainPageSizeLine({width: win.width, height: win.height}, shown));
      }
    },
    [win.width, win.height],
  );
  // For the log only: whether a Supernote tells a plugin that its keyboard is open, which KeyboardRoom goes by (TASK-0168).
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', e => console.log('CPTIME keyboard: shown, ' + Math.round(e.endCoordinates.height) + ' high'));
    return () => shown.remove();
  }, []);
  const [page, setPage] = useState<PageInfo | null>(null);
  const [layers, setLayers] = useState<Layer[] | null>(null);
  const [layerPick, setLayerPick] = useState<LayerPick>('new');
  /** The name a new layer gets. It starts as "Panels" or the next free name at each opening, and can be typed on the page "Layer". */
  const [newLayerName, setNewLayerName] = useState(() => freshLayerName([]));
  /** True while Draw runs. The ref answers a tap at once; the state redraws the screen. */
  const [busy, setBusy] = useState(false);
  const drawing = useRef(false);
  /** True while a Draw of this screen waits for its work, before it closes the screen. */
  const waitingDraw = useRef(false);
  /** The sentence of the band: a tap in no panel, a refusal, an error, or what a Draw that stayed open did. */
  const [message, setMessage] = useState('');
  /** What "Use for new pages" said, in the band of Page set-up. */
  const [setupMessage, setSetupMessage] = useState('');
  /** The backup the row "Backup" shows, undefined until it is read, once the page of an opening is loaded (TASK-0195, TASK-0212). */
  const [backup, setBackup] = useState<Backup | null | undefined>(undefined);
  const copyingBackup = useRef(false);
  /**
   * True after a Draw that changed the note but left the page open, or that found a line to take away moved: nothing more is
   * planned or drawn in this opening.
   */
  const [spent, setSpent] = useState(false);
  /** A Draw that did not finish on this page, when the dialog that said so was not answered (TASK-0144). */
  const [notice, setNotice] = useState('');
  /** The layer on which a Draw with nothing planned found no white to lay, in this opening (TASK-0121). */
  /** True after a Draw that changed the note and left the page open: the word at the left of the bar is then Close, not Cancel. */
  const [noteChanged, setNoteChanged] = useState(false);
  /** The two gaps of the Gaps row: between panels next to each other, and between panels on top of each other. */
  const [gaps, setGapState] = useState<Gaps>(gapMemory);
  /**
   * The values set by hand for this page since it opened, such as 'width' or 'gaps.stacked'. They go before what the page
   * shows and before those set last (`columnValues`, TASK-0164).
   */
  const byHand = useRef(new Set<ValueKey>());
  /** "Layer" when this plugin's border lines lie on a layer of the page, else null. */
  const pageDrawAs = useRef<DrawAs | null>(null);
  /** True once the user has tapped something since the opening: "Layer" or "Template" then never changes by itself. */
  const acted = useRef(false);
  /** True once "Layer" or "Template" was picked for new pages: an empty page takes that pick also after a tap. */
  const newDrawAsPicked = useRef(false);
  /** Redraws the column "New pages" when only the values last set changed. */
  const [, setLastShown] = useState(0);
  /** The numbers of the page as they were measured for one plan, with nothing planned. */
  const [measured, setMeasured] = useState<{read: OutlinePage; taken: Taken} | null>(null);
  /** True once this opening's page has given its numbers (TASK-0163). */
  const measuredOnce = useRef(false);
  /** True once the margins shown are those of this page, so they and the places beside them may be marked (TASK-0204). */
  const [marginsKnown, setMarginsKnown] = useState(false);
  /** True while the numbers wait for an area the user selected. */
  const numbersWait = useRef(false);
  /** Counts the readings of the settings file, which can end after the page was opened. */
  const [settingsRead, setSettingsRead] = useState(0);
  /** What the values were last worked out from, so that each is taken once. */
  const appliedFrom = useRef<{source: unknown; read: number} | null>(null);
  const settingsLogged = useRef('');
  /** The selection a new page opened with by itself, which the user has not chosen. */
  const autoPoints = useRef<string[] | null>(null);
  /** The width of the page's borders when no width of the list is it, for "This page". */
  const [pageWidthPx, setPageWidthPx] = useState<number | null>(null);
  /** The margins "Use for new pages" measured while something is planned: shown, and the plan keeps its own. */
  const [shownMargins, setShownMargins] = useState<Margins | null>(null);
  // A value picked for this page stays on this page: only "Use for new pages" and the column "New pages" change what a
  // new page starts with (TASK-0166). `byHand` keeps it over what the page shows and over the values set last.
  /** One gap set for this page. */
  const setGap = (way: keyof Gaps, px: number) => {
    gapMemory = {...gapMemory, [way]: px};
    byHand.current.add(`gaps.${way}`);
    setGapState(gapMemory);
  };
  const [width, setWidthState] = useState<BorderWidthChoice>(widthMemory);
  const setWidth = (v: BorderWidthChoice) => {
    widthMemory = v;
    byHand.current.add('width');
    setPageWidthPx(null);
    setWidthState(v);
  };
  /** The colour of the Border colour row: black, dark grey or light grey. */
  const [colour, setColourState] = useState<BorderColour>(colourMemory);
  const setColour = (v: BorderColour) => {
    colourMemory = v;
    byHand.current.add('colour');
    setColourState(v);
  };
  /** The four margins of the empty page, set on Page set-up. */
  const [margin, setMarginState] = useState<Margins>(marginMemory);
  /** The margins the page is read with. */
  const marginRef = useRef(margin);
  marginRef.current = margin;
  const setMargin = (v: Margins) => {
    // Only the margins that change are set by hand: the others may be measured (TASK-0164).
    const before = shownMargins ?? marginMemory;
    // Margins shown after "Use for new pages" become the page's own with the first one typed, so no other one jumps back.
    const changed: Partial<Margins> = {};
    for (const side of MARGIN_SIDES) {
      if (v[side] !== before[side]) {
        changed[side] = v[side];
        byHand.current.add(`margins.${side}`);
      }
    }
    marginMemory = {...before, ...changed};
    setShownMargins(null);
    setMarginState(marginMemory);
  };

  // ---- Draw as Template ----------------------------------------------------------------------------------------------
  /** "Draw panels in": "Template" makes the page's panels its template after the lines go in; "Layer" only draws them. */
  const [drawAs, setDrawAsState] = useState<DrawAs>(drawAsMemory);
  const setDrawAs = (v: DrawAs) => {
    drawAsMemory = v;
    byHand.current.add('drawAs');
    setDrawAsState(v);
  };
  const [facts, setFacts] = useState<TemplateFacts>(NO_FACTS);

  // ---- What the opening reads ----------------------------------------------------------------------------------------
  /** The page's elements, read once per opening; the walls for any ticks are worked out from them. */
  const [elements, setElements] = useState<ReadElement[] | null>(null);
  /** What the page's background picture holds, read at the opening (TASK-0211). */
  const [pictureShapes, setPictureShapes] = useState<KeptShape[]>([]);
  /** The panels the background picture keeps, or why it keeps none; null until the note has answered (TASK-0216). */
  const [savedPanels, setSavedPanels] = useState<SavedPanels | null>(null);
  /** True until this opening has said whether the page comes from the picture; a tick ends it. */
  const [trustOpen, setTrustOpen] = useState(true);
  /** True while the page is the one from the picture, so that it is used before the template is read. */
  const [fromPicture, setFromPicture] = useState(false);
  /** True once such a page can be used: the template is then read, for what Draw and the band need of it. */
  const [mapAsked, setMapAsked] = useState(false);
  /** True once the opening's reads are done (the picture included). */
  const [loaded, setLoaded] = useState(false);
  const [picture, setPicture] = useState<string | null>(null);
  const [pictureFailed, setPictureFailed] = useState(false);
  const [tpl, setTpl] = useState<TemplateState>(NO_TEMPLATE);
  const [sources, setSources] = useState<PanelSources>(NO_SOURCES);
  /**
   * True from the opening's first ticks, or from a tick put on by hand, until the layers have been checked for the user's
   * straight lines, which needs the page's lines and the template's walls. No panel is looked for until then, so the page is
   * never shown with fewer panels first (TASK-0125, TASK-0128).
   */
  const [linesUnchecked, setLinesUnchecked] = useState(false);
  /** True when this page opened with ticks of its own, kept from an earlier Start again on it. */
  const [openedOwn, setOpenedOwn] = useState(false);
  const opened = useRef(0);
  /** When the plugin was last opened, until the page first answers a tap (`usableLine`); null after that. */
  const openStart = useRef<number | null>(null);
  /** How long after the button press the opening set the picture, for `usableLine`; null until then. */
  const openShown = useRef<number | null>(null);
  /**
   * The opening whose one save of the note worked: its reads do not save again (TASK-0092). A Draw sets it back to null, so
   * a template read that starts after a Draw saves first, as before.
   */
  const openSaved = useRef<number | null>(null);
  /** The times of the tap now, for its device log line (`tapTimeLine`, TASK-0076). */
  const clockRef = useRef<TapClock | null>(null);
  if (!clockRef.current) {
    clockRef.current = tapClock(Date.now, logLine);
    const made = clockRef.current;
    reportPartsTo((name, ms) => made.part(name, ms));
  }
  const clock = clockRef.current;

  // ---- The selection and the planned changes ------------------------------------------------------------------------
  /** The selected panels, by their ids in the plan. */
  const [ids, setIdsState] = useState<string[]>([]);
  const idsRef = useRef<string[]>([]);
  const choose = (v: string[]) => {
    idsRef.current = v;
    setIdsState(v);
  };
  /**
   * The plan as it is after each press, for Undo and Redo (`outlinePlan.ts`). Null until the first.
   */
  const [store, setStoreState] = useState<PlanStore | null>(null);
  const storeRef = useRef<PlanStore | null>(null);
  const chooseStore = (v: PlanStore | null) => {
    storeRef.current = v;
    setStoreState(v);
  };
  /** The held line, as it was when it was taken or changed. */
  const [lineState, setLineState] = useState<HeldBorder | null>(null);
  const lineNow = useRef<HeldBorder | null>(null);
  /** The selected point of the held line (TASK-0205); a line that is tapped or added starts with its middle. */
  const [point, setPoint] = useState<LineGrip>('middle');
  const holdLine = (v: HeldBorder | null) => {
    lineNow.current = v;
    setLineState(v);
  };
  /** The page as it was read into panels (`outlineRead.ts`), at the opening and again after other ticks. */
  const [outline, setOutline] = useState<OutlinePage | null>(null);
  /** True while the page waits to be read. */
  const [rereading, setRereading] = useState(true);
  const readWanted = useRef(true);
  /** The line button that is black: the next tap on the picture places a line that way. */
  const [adding, setAdding] = useState<SplitDirection | null>(null);
  /** True while Grid is in use: Columns and Rows then show for the selected panels. A selected line shows its own numbers instead. */
  const [gridOpen, setGridOpen] = useState(false);
  /** Snap, kept like the settings above. */
  const [snap, setSnapState] = useState(snapIsOn);
  const setSnap = (v: boolean) => {
    keepSnap(v);
    settingsStore.changed('snap');
    setSnapState(v);
  };
  /**
   * The values for new pages as they were at this opening, or as the file read late holds them. A page that is not new
   * takes these for a value it does not show, so a later change under "New pages" leaves "This page" as it was (TASK-0166).
   */
  const openedWith = useRef(settingsStore.last());
  /** Takes up the settings of the last run, once; the setters that write them are not used (TASK-0143). */
  const loadSettings = () => {
    settingsStore.load(saved => {
      keepSnap(saved.snap ?? snapIsOn());
      setSnapState(snapIsOn());
      // The other values take what the file holds where nothing else counts (`applyColumns`).
      openedWith.current = settingsStore.last();
      setSettingsRead(n => n + 1);
    });
  };
  /**
   * The column of an opening starts on the values last set (`settings.json`), never on those measured on the page before.
   * Call it in the batch that starts the opening.
   */
  const showLastSet = () => {
    const last = settingsStore.last();
    openedWith.current = last;
    byHand.current = new Set();
    pageDrawAs.current = null;
    acted.current = false;
    newDrawAsPicked.current = false;
    measuredOnce.current = false;
    setMarginsKnown(false);
    numbersWait.current = false;
    appliedFrom.current = null;
    autoPoints.current = null;
    settingsLogged.current = '';
    setMeasured(null);
    setPageWidthPx(null);
    setShownMargins(null);
    gapMemory = last.gaps;
    widthMemory = last.width;
    colourMemory = last.colour;
    marginMemory = last.margins;
    drawAsMemory = last.drawAs;
    setGapState(gapMemory);
    setWidthState(widthMemory);
    setColourState(colourMemory);
    setMarginState(marginMemory);
    setDrawAsState(drawAsMemory);
  };
  /** The values of the column "This page" now. */
  const columnNow = (): ColumnValues => ({margins: marginMemory, gaps: gapMemory, width: widthMemory, colour: colourMemory, drawAs: drawAsMemory});
  /** Shows the gaps, the width, the colour and "Layer" or "Template" of `next`; the margins are set where they are asked for. */
  const showValues = (next: ColumnValues, gapsToo: boolean) => {
    if (gapsToo && JSON.stringify(next.gaps) !== JSON.stringify(gapMemory)) {
      gapMemory = next.gaps;
      setGapState(gapMemory);
    }
    widthMemory = next.width;
    colourMemory = next.colour;
    drawAsMemory = next.drawAs;
    setWidthState(widthMemory);
    setColourState(colourMemory);
    setDrawAsState(drawAsMemory);
  };
  const loadRef = useRef(loadSettings);
  loadRef.current = loadSettings;
  useEffect(() => loadRef.current(), []);
  const [clearEdit, setClearEdit] = useState<ClearEdit | null>(null);
  /** Counts the visits to the Clear page, so the answer of a read for an earlier visit changes nothing. */
  const clearRun = useRef(0);
  /** The page's items as the Clear page or a stopped Draw last read them, to count a planned clear again; null before that. */
  const pageItems = useRef<Item[] | null>(null);
  /** Taps that came before the walls were ready; they are applied once they are. */
  const queued = useRef<Point[]>([]);
  /** True once this opening's first walls were used: a new page then had its area selected. */
  const started = useRef(false);
  /** Runs work that works the plan out, and counts its time for the tap's log line. */
  const timePlan = <T,>(run: () => T): T => {
    const t0 = Date.now();
    try {
      return run();
    } finally {
      clock.planned(Date.now() - t0, 1);
    }
  };
  /**
   * The handler of one tap, run with the tap's clock: the tap gets one line in the device log with its kind, the time of the
   * handler and of what came after it (`tapTimeLine`).
   */
  const clocked =
    <A extends unknown[], R>(kind: string, run: (...args: A) => R) =>
    (...args: A): R => {
      clock.begin(kind);
      acted.current = true;
      try {
        return run(...args);
      } finally {
        clock.handled();
        setTimeout(() => clock.quiet(true), 0);
      }
    };
  /** The gap pick of this render, and what takes a waiting one as this page's gap, unplanned, when its plan goes (TASK-0162). */
  const gapPick = useRef<OnGap>(() => {});
  const gapKeep = useRef<OnGap>(() => {});
  /** True while the screen closes or opens anew: nothing is planned, and only a number under "New pages" is still written. */
  const leaving = useRef(false);
  const quick = useQuickPick<keyof Gaps>((way, px) => gapPick.current(way, px), () => false, false, (way, px) => gapKeep.current(way, px));
  /** `clocked`, and a quick tap on a gap that still waits for its pause is planned first (`useQuickPick`). */
  const tapped = <A extends unknown[], R>(kind: string, run: (...args: A) => R) => quick.after(kind, clocked(kind, run));
  /** Commits what is typed in a number field and drops a waiting gap, before the plan goes (TASK-0166). */
  const keepNumbers = () => {
    leaving.current = true;
    commitTypedNumber();
    quick.drop();
    leaving.current = false;
  };

  // ---- The progress bar of Draw --------------------------------------------------------------------------------------
  const [step, setStep] = useState<{stage: DrawStage; label: string; fraction?: number; expected?: number; since: number} | null>(null);
  const drawRun = useRef<{peak: number; full: boolean; withRemove: boolean}>({peak: 0, full: false, withRemove: false});
  const [, setTick] = useState(0);
  useEffect(() => {
    setProgressListener((stage, label, fraction, expected) =>
      setStep(prev => ({stage, label, fraction, expected, since: prev && prev.label === label ? prev.since : Date.now()})),
    );
    return () => setProgressListener(null);
  }, []);
  useEffect(() => {
    if (!busy) {
      setStep(null);
      return;
    }
    // Redraw each second, so the bar of a slow device call keeps filling and never looks stuck.
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [busy]);

  // ---- Opening the main page -----------------------------------------------------------------------------------------

  /**
   * Opens the main page. Every read of the opening is checked
   * against the run counter, so an answer to an older opening changes nothing.
   */
  const openMain = () => {
    keepNumbers();
    const run = ++opened.current;
    // A new opening starts at the top. The list of the working page gets the opening as its key, so one that was on the
    // screen is made anew.
    mainPlace.current = 0;
    openStart.current = Date.now();
    openShown.current = null;
    openSaved.current = null;
    readWanted.current = true;
    logLine(OPEN_STARTED_LINE);
    clearRun.current++;
    pageItems.current = null;
    queued.current = [];
    started.current = false;
    // One render for all of it (TASK-0092). A button press is not a press inside the page, so React would render the whole
    // page after each change of a state: 730 ms on the tablet before the first read, and an effect could start a read for
    // the page of the opening before.
    unstable_batchedUpdates(() => {
      showLastSet();
      setSubPage('main');
      setBackup(undefined);
      setFacts(NO_FACTS);
      setMessage('');
      setSpent(false);
      setNotice('');
      setNoteChanged(false);
      setPage(null);
      setLayers(null);
      setElements(null);
      setPictureShapes([]);
      setLoaded(false);
      setPicture(null);
      setPictureFailed(false);
      setTpl(NO_TEMPLATE);
      setSightInk(null);
      setSources(NO_SOURCES);
      setLinesUnchecked(false);
      setOpenedOwn(false);
      setPictureShapes([]);
      setSavedPanels(null);
      setTrustOpen(true);
      setFromPicture(false);
      setMapAsked(false);
      choose([]);
      chooseStore(null);
      holdLine(null);
      setOutline(null);
      setRereading(true);
      setAdding(null);
      setGridOpen(false);
      setSnapState(snapIsOn());
      setClearEdit(null);
      setLayerPick('new');
      setNewLayerName(freshLayerName([]));
    });
    // Opened again while a Draw still waits, for instance because the Supernote closed the screen: nothing is read while
    // that Draw may still write. The page says so and Cancel works; the Draw reads the page anew when it ends (TASK-0156).
    if (waitingDraw.current) {
      drawing.current = false;
      unstable_batchedUpdates(() => {
        setBusy(false);
        setMessage(DRAW_UNDER_WAY_TEXT);
        setLoaded(true);
      });
      return;
    }
    const stale = () => run !== opened.current;
    (async () => {
      const p = await readTimed('readCurrentPage', readCurrentPage);
      if (stale()) {
        return;
      }
      setPage(p);
      // Said once.
      const keptWords = unfinishedPages.get(pageKey(p)) ?? '';
      setNotice(keptWords);
      unfinishedPages.delete(pageKey(p));
      // A Draw that never ended, for instance because the plugin was stopped: said once. Only the cut of a write to the
      // note file that broke off is waited for, since it must be done before the note is saved (TASK-0194).
      let noCutLeft = Promise.resolve();
      if (!drawUnderWay) {
        noCutLeft = new Promise<void>(done => {
          Promise.resolve()
            .then(() => takeUnfinishedRun(p, done))
            .then(left => left !== null && !stale() && setNotice([unfinishedRunText(left), keptWords].filter(Boolean).join(' ')))
            .catch(() => {})
            .finally(done);
        });
      }
      await noCutLeft;
      if (stale()) {
        return;
      }
      // One save for the whole opening, before every read of the note (TASK-0092). The user cannot write on the note while
      // the plugin's screen is open, so the reads below see the note as this save left it. When it fails, each read saves
      // for itself, as before.
      const saved = isNoteFile(p.filePath) ? await readTimed('saveNote', () => saveNote().then(() => true, () => false)) : false;
      if (stale()) {
        return;
      }
      if (saved) {
        openSaved.current = run;
      }
      // Read after the save, beside the reads below: what an earlier Draw with "Template" kept in the background picture.
      const earlyTexts = isNoteFile(p.filePath)
        ? within(SHAPE_BLOCK_WAIT_MS, readTimed('readBackgroundText', () => readBackgroundText(p, [SHAPE_BLOCK_KEYWORD, PANELS_BLOCK_KEYWORD])), () => new Error('no answer'))
            .then(([shapes, panels]) => ({shapes: readShapeBlock(shapes, p.size), panels: readPanelsBlock(panels, p.size)}))
            .catch(() => ({shapes: [] as KeptShape[], panels: {why: 'the background picture could not be read'}}))
        : Promise.resolve({shapes: [] as KeptShape[], panels: {why: 'this is no note'}});
      // The panels as soon as they are there: the template waits for them only while the picture keeps some.
      earlyTexts.then(t => !stale() && setSavedPanels(t.panels));
      const found = await readTimed('readLayers', () => readLayers(p, saved));
      if (stale()) {
        return;
      }
      const canDraw = layersVerdict(found, isNoteFile(p.filePath)).canDraw;
      // The picture needs only the page, so it is made beside the reads below. It starts once the layers say the page can
      // be drawn on: a page the opening refuses, such as a note with real-time recognition, gets no picture, as before.
      // The screen still waits for it where it did.
      const earlyPicture = saved && canDraw ? readTimed('makePagePicture', () => makePagePicture(p, true)) : null;
      // One list of the page's elements serves this plugin's own lines here and the walls below. When the list fails, it
      // is tried once more after the picture is made, in case the Supernote refused it because the picture was being made.
      // When that fails too, the walls cannot be built, and the page says the strokes could not be read.
      let listed: Awaited<ReturnType<typeof readOwnList>> | null = null;
      let listFailed = false;
      if (found !== null && canDraw) {
        for (let attempt = 0; attempt < 2 && listed === null && !stale(); attempt++) {
          if (attempt > 0 && earlyPicture) {
            await earlyPicture.catch(() => null);
          }
          try {
            listed = await readTimed('readOwnElements', () => readOwnList(p, saved));
          } catch (e) {
            console.log(LOG_PREFIX + ' page lines failed: ' + (e as Error).message);
          }
        }
        listFailed = listed === null;
      }
      const own = found !== null && found.length > 0 && listed ? listed.own : [];
      if (stale()) {
        return;
      }
      // Draw on layer starts on "Panels" every time the page opens, or on a new layer, or on an existing one.
      const first = defaultLayerChoice(found ?? []);
      if (!canDraw) {
        unstable_batchedUpdates(() => {
          setLayers(found);
          setLayerPick(first.kind === 'existing' ? first.layerId : 'new');
          setNewLayerName(freshLayerName(found ?? []));
          setLoaded(true);
        });
        return;
      }
      // A template the user hid is not ticked, whatever the remembered ticks say (TASK-0145). That a Supernote says
      // "hidden" for the Background Layer has not been seen, so the log tells what it said.
      const hidden = templateHidden(found);
      console.log(LOG_PREFIX + ' layers: Background Layer is ' + (hidden ? 'hidden' : found?.some(l => l.layerId < 0) ? 'shown' : 'not in the layer list'));
      const choices = panelChoices(found ?? [], HIDDEN);
      const kept = pageTicks.get(pageKey(p));
      // A Draw that put every border of the page on the panel layer says so in its mark: that layer alone is ticked, so the
      // template and the user's own lines cut no merged panel again (TASK-0131).
      const everyOn = readShapeMark(own as Marked[], p.size);
      const borderLayer = everyOn?.every
        ? choices.find(c => c.kind === 'layer' && c.layerId === everyOn.layer && hasOwnPanels(own.filter(e => !isShapeMark((e as Marked).userData as string)), c.layerId))
        : undefined;
      unstable_batchedUpdates(() => {
        setLayers(found);
        setLayerPick(first.kind === 'existing' ? first.layerId : 'new');
        setNewLayerName(freshLayerName(found ?? []));
        setOpenedOwn(kept !== undefined);
        const ticks = withOwnLayers(kept ? sourcesAfterRemember(choices, kept.ticks, NO_SOURCES) : sourcesAfterRemember(choices, sourcesMemory, firstTicks(choices, own)), choices, own);
        setSources(borderLayer?.kind === 'layer' ? {template: false, layers: [{name: borderLayer.name, layerId: borderLayer.layerId}]} : hidden ? {...ticks, template: false} : ticks);
        // After Start again the ticks are this page's own, and stay as they are.
        setLinesUnchecked(kept === undefined && borderLayer === undefined);
      });
      // Lines that cannot be read leave no walls at all, so nothing can be selected: a panel found without them could be
      // too large, and a clear would then remove drawing outside the real panel.
      let els: ReadElement[] | null = null;
      if (!listFailed) {
        try {
          els = await readTimed('readPageElements', () => readPageElements(p, listed?.list));
        } catch (e) {
          console.log(LOG_PREFIX + ' page lines failed: ' + (e as Error).message);
        }
      }
      const blockShapes = (await earlyTexts).shapes;
      if (stale()) {
        return;
      }
      unstable_batchedUpdates(() => {
        setPictureShapes(blockShapes);
        // "Layer" when this plugin's border lines lie on a layer of the page; the numbers follow once it can be used.
        const layerLines = hasBorderLines(own);
        pageDrawAs.current = layerLines ? 'lines' : null;
        if (!byHand.current.has('drawAs') && !acted.current) {
          drawAsMemory = layerLines ? 'lines' : settingsStore.last().drawAs;
          setDrawAsState(drawAsMemory);
        }
        logLine('settings: as last set; drawAs from ' + (byHand.current.has('drawAs') ? 'a pick' : layerLines ? 'the page' : 'last used'));
        setElements(els);
        if (els === null) {
          setMessage(STROKES_UNREADABLE_MESSAGE);
        }
      });
      const pic = await (earlyPicture ?? readTimed('makePagePicture', () => makePagePicture(p)));
      if (stale()) {
        return;
      }
      unstable_batchedUpdates(() => {
        setPicture(pic);
        setPictureFailed(pic === null);
        setLoaded(true);
      });
    })().catch((e: Error) => {
      if (!stale()) {
        unstable_batchedUpdates(() => {
          setMessage(e.message);
          setLoaded(true);
        });
      }
    });
  };
  const openRef = useRef(openMain);
  openRef.current = openMain;

  useEffect(() => {
    const sub = PluginManager.registerButtonListener({
      onButtonPress: (event: {id: number}) => {
        // A read of the settings that failed is tried again.
        loadRef.current();
        // A press of the old lasso button can still arrive before it is taken away; it opens the same page.
        if (event.id === BUTTON_COMIC_PANELS || event.id === BUTTON_PANEL) {
          openRef.current();
        }
      },
    });
    return () => sub.remove();
  }, []);

  /** The pick of the page "Layer" as Draw takes it: a layer of the page, or a new one with its name. */
  const layerChoice: LayerChoice = useMemo(() => layerChoiceOf(layerPick, newLayerName), [layerPick, newLayerName]);
  /** True while a new layer is picked and its name is empty: Draw is off, and the band asks for a name. */
  const layerUnnamed = layerPick === 'new' && newLayerName.trim() === '';
  const isNote = page ? isNoteFile(page.filePath) : true;
  // The same object until the layers or the pick change: the count of the borders to draw waits on it, and a new one at
  // every render threw that count away and started it again (TASK-0126).
  const layerTarget = useMemo(() => (layers ? resolveLayerChoice(layers, layerChoice) : null), [layers, layerChoice]);
  const layerVerdict = layersVerdict(layers, isNote);
  const noLayers = page !== null && !layerVerdict.canDraw && layerVerdict.message !== null;

  // ---- The walls, the selection and the planned lines ----------------------------------------------------------------
  const choices = useMemo(() => panelChoices(layers ?? [], HIDDEN), [layers]);
  const tickedIds = useMemo(() => sources.layers.map(l => l.layerId), [sources]);
  const anyTicked = sources.template || tickedIds.length > 0;

  /** The template is read the first time the Background Layer is ticked, and kept for this opening. */
  useEffect(() => {
    // While the picture's panels may stand for the page, the template waits until that page can be used (TASK-0216).
    const waits = (trustOpen && (savedPanels === null || 'panels' in savedPanels)) || (fromPicture && !mapAsked);
    if (!page || !sources.template || tpl.state !== 'off' || waits) {
      return;
    }
    const run = opened.current;
    // Within the opening that saved the note, before any Draw, the template is read without saving again (TASK-0092).
    const saved = openSaved.current === run;
    setTpl({state: 'reading', map: null, pixels: null, note: null});
    readTimed('readTemplateMap', () => readTemplateMap(page, saved)).then(res => {
      if (run === opened.current) {
        setTpl({state: 'ready', map: res.map, pixels: res.pixels, note: res.note});
      }
    });
  }, [page, sources.template, tpl.state, trustOpen, savedPanels, fromPicture, mapAsked]);

  /** The template is ticked but could not be read: nothing can be selected until it is unticked. */
  const templateMissing = sources.template && tpl.state === 'ready' && tpl.map === null;

  /**
   * Ticks the layers with a straight line of the user's that splits a panel: at the opening (TASK-0125), and after a tick
   * put on by hand (TASK-0128).
   */
  useEffect(() => {
    if (!linesUnchecked || !page || !layers || (sources.template && tpl.state !== 'ready')) {
      return;
    }
    if (!elements) {
      if (loaded) {
        setLinesUnchecked(false);
      }
      return;
    }
    const more = borderLineLayers(sources.template ? tpl.map : null, page.size, elements, new Set(tickedIds), layers, choices, untickedByHand);
    unstable_batchedUpdates(() => {
      if (more.length > 0) {
        const ids = new Set([...tickedIds, ...more.map(l => l.layerId)]);
        const ticks = {template: sources.template, layers: choices.flatMap(c => (c.kind === 'layer' && ids.has(c.layerId) ? [{name: c.name, layerId: c.layerId}] : []))};
        // A page with ticks of its own opens with exactly those, so the added layers are kept with them.
        if (pageTicks.has(pageKey(page))) {
          pageTicks.set(pageKey(page), {page, ticks});
        }
        setSources(ticks);
      }
      setLinesUnchecked(false);
    });
  }, [linesUnchecked, page, layers, elements, loaded, sources.template, tickedIds, tpl, choices]);

  /** The walls of the page as it is, without the planned lines: Draw finds the panels of the planned clears on these. */
  const walls = useMemo(() => {
    if (!page || !layers || !elements || !layerVerdict.canDraw || linesUnchecked) {
      return null;
    }
    if (sources.template && tpl.map === null) {
      return null;
    }
    return wallsForTicks(sources.template ? tpl.map : null, page.size, elements, new Set(tickedIds), layers);
  }, [page, layers, elements, sources.template, tickedIds, tpl, layerVerdict.canDraw, linesUnchecked]);

  /** This plugin's lines on the ticked layers, and the walls with some of them left out: Split and Merge take such lines away. */
  const pageLines = useMemo(() => {
    if (!walls || !page || !layers || !elements) {
      return null;
    }
    return pageLinesFor(sources.template ? tpl.map : null, page.size, elements, new Set(tickedIds), layers);
  }, [walls, page, layers, elements, sources.template, tickedIds, tpl]);
  const ink = sources.template ? tpl.pixels : null;
  /** The shapes of panels without a border: those of the page's mark, or else of the background picture (TASK-0211). */
  const markShapes = useMemo(() => (elements && page ? (readShapeMark(elements.map(e => e.el as Marked), page.size)?.shapes ?? pictureShapes) : []), [elements, page, pictureShapes]);

  /** Takes the page as panels, read from the page or kept in its background picture. */
  const takeRead = (read: OutlinePage) => {
    if (!page) {
      return;
    }
    const last = settingsStore.last();
    const taken = numbersAtOpening(read.panels, page.size, {margins: last.margins, gaps: last.gaps});
    readWanted.current = false;
    unstable_batchedUpdates(() => {
      const now = storeRef.current;
      let panels = read.panels;
      if (now) {
        const again = withPage(now.plan, read);
        panels = planNow(again.plan).panels;
        // Other ticks change which lines are borders, and with that what a planned clear takes.
        const items = pageItems.current;
        const counted = items ? recounted(now.plan, again.plan, (o, layerIds, across) => countClear(items, regionOfOutline(o, page.size), layerIds, across, tickedIds), true) : again.plan;
        chooseStore({...now, plan: counted});
        if (again.dropped.length) {
          setMessage(again.dropped.join(' '));
        }
      }
      // The selected area of an empty page is the one panel found on it, after a tick that shows one.
      const found = panels.filter(o => !o.area && !isSpot(o));
      if (idsRef.current.includes('area') && !panels.some(o => o.area) && found.length === 1) {
        choose([found[0].id]);
      }
      setOutline(read);
      setMeasured({read, taken});
      setRereading(false);
    });
  };

  /**
   * At the opening and after a tick, takes the panels from the background picture when it keeps them and nothing on the
   * page can make a reading find others (TASK-0216); else the page is read as ever, and the log says why.
   */
  useEffect(() => {
    if (!trustOpen || !page || !savedPanels) {
      return;
    }
    if (!elements || !layers) {
      // The layers or the strokes could not be read: there is no page to take them for.
      if (loaded) {
        setTrustOpen(false);
      }
      return;
    }
    const t0 = Date.now();
    const why =
      'why' in savedPanels ? savedPanels.why : whyNotFromPicture({hidden: templateHidden(layers), ticks: sources, elements, layers, skip: untickedByHand});
    const made = why === null && 'panels' in savedPanels ? outlinesFromSaved(savedPanels.panels, {size: page.size, margin: marginRef.current, shapes: markShapes, gaps: gapMemory}) : {why: why as string};
    unstable_batchedUpdates(() => {
      setTrustOpen(false);
      if ('why' in made) {
        console.log(LOG_PREFIX + ' open: panels read from the page, because ' + made.why);
        return;
      }
      console.log(LOG_PREFIX + ' open: panels from the background picture, ' + made.page.panels.length + ' panels, ' + (Date.now() - t0) + ' ms');
      setFromPicture(true);
      setLinesUnchecked(false);
      takeRead(made.page);
    });
    // Asked once for an opening, as soon as its layers, strokes and texts are there, and once for each tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trustOpen, page, savedPanels, elements, layers, loaded]);

  /** The page is read into panels once its walls are there, while it waits: after the opening and after other ticks. */
  useEffect(() => {
    if (!walls || !page || !readWanted.current) {
      return;
    }
    const run = opened.current;
    let id: ReturnType<typeof setTimeout> | undefined;
    const readPage = () => {
      if (run !== opened.current) {
        return;
      }
      const t0 = Date.now();
      const read = readOutlines({walls, lines: pageLines, ink, size: page.size, margin: marginRef.current, shapes: markShapes, gaps: gapMemory});
      console.log(LOG_PREFIX + ' page read: ' + read.panels.length + ' panels, ' + (Date.now() - t0) + ' ms');
      takeRead(read);
    };
    // With something planned the band says "Working it out…", which gets a frame to be painted first.
    let frame: number | undefined;
    if (storeRef.current) {
      frame = requestAnimationFrame(() => (id = setTimeout(readPage, 0)));
    } else {
      id = setTimeout(readPage, 0);
    }
    return () => {
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `pageLines` is made anew for every change of the ticks
  }, [walls, page, pageLines, ink, markShapes, rereading]);

  const basePlan = useMemo(() => store?.plan ?? (outline ? emptyPlan(outline) : null), [store, outline]);
  /** The plan with the margins set now, which only the area of a page without panels and a new layout go by. */
  const plan = useMemo(() => {
    if (!basePlan || sameMargins(basePlan.page.margin, margin)) {
      return basePlan;
    }
    const area = areaIn({size: basePlan.page.size, margin});
    return withPage(basePlan, {...basePlan.page, margin, panels: basePlan.page.panels.map(o => (o.area ? area : o))}).plan;
  }, [basePlan, margin]);
  /** After Start again the ticks are this page's own. */
  const ownTicks = openedOwn || startsAgain(plan);
  /** Panels can be looked for: something is ticked, or Start again was pressed, and then the planned lines may be the only walls. */
  const canFind = anyTicked || ownTicks;
  /** The plan once its page is read, else null: every tap and every value shown waits for it. */
  const planReady = rereading ? null : plan;
  /** Whether the page is new: no closed panel on the ticked layers. */
  const newPage = !!planReady && canFind && hasNoPanel(planReady);
  const newPageSaid = useRef<OutlinePage | null>(null);
  useEffect(() => {
    if (planReady && canFind && outline && newPageSaid.current !== outline) {
      newPageSaid.current = outline;
      console.log(newPageLine(hasNoPanel(planReady), 0));
    }
  }, [planReady, canFind, outline]);
  const clearsPlanned = useMemo(() => (plan ? plannedClears(plan) : []), [plan]);
  const labels = useMemo(() => outlineClearLabels(clearsPlanned), [clearsPlanned]);
  const selected = useMemo(() => (planReady && canFind ? planNow(planReady).panels.filter(o => ids.includes(o.id)) : []), [planReady, canFind, ids]);
  /** True when every panel Select all would select is selected. Empty places are left out (TASK-0108). */
  const everyId = useMemo(() => (planReady ? selectAllIds(planReady) : []), [planReady]);
  const allSelected = !!planReady && !!canFind && selected.length > 0 && selected.filter(o => !isSpot(o)).length >= everyId.length;
  const pictureReading = !loaded || (page !== null && sources.template && tpl.state !== 'ready' && !fromPicture);

  /** After a change of Panel layers or of the plan, a panel that is not there any more leaves the selection. */
  useEffect(() => {
    if (!planReady) {
      return;
    }
    const there = canFind ? planNow(planReady).panels.map(o => o.id) : [];
    const kept = idsRef.current.filter(id => there.includes(id));
    if (kept.length !== idsRef.current.length) {
      choose(kept);
    }
  }, [planReady, canFind]);

  const logTap = (t: Point, outcome: string) => {
    console.log(LOG_PREFIX + ' tap at ' + Math.round(t.x) + ',' + Math.round(t.y) + ': ' + outcome);
  };

  /**
   * The first read of an opening: a new page opens with the area inside the margins selected as one panel, and taps queued
   * before that are dropped, because one of them would unselect it. On any other page the queued taps are applied.
   */
  useEffect(() => {
    if (!planReady || !canFind || pictureReading) {
      return;
    }
    const first = !started.current;
    started.current = true;
    const taps = queued.current;
    queued.current = [];
    if (first && newPage) {
      taps.forEach(t => logTap(t, 'queued, dropped: a new page opens selected'));
      autoPoints.current = ['area'];
      choose(autoPoints.current);
      return;
    }
    if (taps.length === 0) {
      return;
    }
    let cur = idsRef.current;
    let note = '';
    for (const t of taps) {
      const r = toggleAt(planReady, cur, t);
      cur = r.selected;
      note = r.outcome === 'none' ? NO_PANEL_THERE_MESSAGE : '';
      logTap(t, 'queued, ' + r.outcome);
    }
    choose(cur);
    setMessage(note);
    // Only a new read lets the queued taps be answered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planReady !== null && !pictureReading]);

  /**
   * One tap. With a line button black it places the line. On a line, planned or on the page, it selects that line. Else it
   * selects the panel under it, or unselects it when it is selected, and no line is selected any more. A tap on neither
   * changes nothing. No page opens.
   */
  const onTap = (t: Point) => {
    if (!planReady || !page || pictureReading) {
      if (pictureReading || rereading) {
        queued.current.push(t);
        logTap(t, 'queued');
      }
      clock.name('tap before the page is read');
      return;
    }
    if (!canFind) {
      return;
    }
    if (canPlan && adding) {
      clock.name('add a line');
      placeLine(t, adding);
      return;
    }
    // A page with no closed panel has no line to select.
    const lined = canPlan && !newPage ? planReady : null;
    const line = lined && heldAt(lined, t, idsRef.current);
    if (line) {
      holdLine(line);
      setPoint('middle');
      setMessage('');
      logTap(t, 'line selected');
      clock.name('select a line');
      return;
    }
    const r = toggleAt(planReady, idsRef.current, t);
    const hit = r.outcome !== 'none';
    clock.name(r.outcome === 'added' ? 'select a panel' : r.outcome === 'removed' ? 'unselect a panel' : 'tap in no panel');
    if (hit) {
      choose(r.selected);
      holdLine(null);
    }
    setMessage(hit ? '' : (lined && whyNotHeld(lined, t)) || NO_PANEL_THERE_MESSAGE);
    logTap(t, r.outcome);
  };
  /** A tap on the picture. A tap during Draw is ignored. */
  const screenTap = (t: Point) => {
    if (drawing.current) {
      logTap(t, 'ignored, made during a draw');
      clock.name('tap ignored');
      return;
    }
    onTap(t);
  };
  /** After each render that reached the screen: the tap's log line is written once no work for it is left. */
  useLayoutEffect(() => {
    clock.committed(true);
  });

  /** The ticks to remember: while the template is hidden its tick is off by itself, so what was remembered for it stays. */
  const keepingHidden = (ticks: PanelSources): PanelSources => (templateHidden(layers) && !ticks.template ? {...ticks, template: sourcesMemory?.template ?? true} : ticks);

  const toggleRow = (key: string) => {
    const c = choices.find(x => choiceKey(x) === key);
    if (!c) {
      return;
    }
    const next = toggleChoice(sources, c, choices);
    // A layer unticked here is not ticked again for the user's lines on it; one ticked again may be (TASK-0125).
    if (c.kind === 'layer') {
      if (next.layers.some(l => l.layerId === c.layerId)) {
        untickedByHand.delete(c.name);
      } else {
        untickedByHand.add(c.name);
      }
    }
    // While the page is read again a tick does nothing.
    if (drawing.current || (rereading && loaded && walls)) {
      return;
    }
    if (ownTicks && page) {
      pageTicks.set(pageKey(page), {page, ticks: next});
    } else {
      sourcesMemory = c.kind === 'template' ? next : keepingHidden(next);
    }
    readWanted.current = true;
    // The panels kept in the background picture are asked for again with these ticks (`whyNotFromPicture`), since a
    // reading of the picture can find other ones: two borders close together as one wide one, and no thin slanted border.
    setTrustOpen(!!savedPanels && 'panels' in savedPanels && !!elements && !!layers);
    setFromPicture(false);
    setRereading(true);
    setSources(next);
    setMessage('');
    // A tick put on also ticks the layers of the user's lines that split a panel; unticking adds nothing (TASK-0128).
    if (c.kind === 'template' ? next.template : next.layers.some(l => l.layerId === c.layerId)) {
      setLinesUnchecked(true);
    }
  };
  const changeMargin = (v: Margins) => {
    setSetupMessage('');
    if (!drawing.current) {
      setMargin(v);
    }
  };
  /**
   * "Use for new pages" (TASK-0164): measures the panels as the picture shows them, planned changes included, shows the
   * result under "This page" and copies that whole column to "New pages" (TASK-0166); the band names what the page does not
   * show. Nothing on the page changes.
   */
  const useForNewPages = () => {
    if (!plan) {
      return;
    }
    const last = settingsStore.last();
    const allPlanned = plan.page.panels.every(o => o.area) || startsAgain(plan);
    const taken = takeFromOutlines(planNow(plan).panels, plan.page.size, {margins: last.margins, gaps: last.gaps}, allPlanned);
    // "Layer" or "Template" is copied as the column shows it, so the page's own says nothing here.
    const shows: Shows = {page: taken, drawAs: null};
    const here = {...columnNow(), margins: shownMargins ?? marginMemory};
    // With the values here as those "set last", what the page does not show stays.
    const next = columnValues({current: here, last: here, shows, byHand: byHand.current, isNew: false});
    const has = (key: ValueKey) => byHand.current.has(key) || pageShows(shows, key);
    // A width in px that the planned page no longer shows stays as the column shows it.
    const px = next.width === SAME_AS_TEMPLATE && !byHand.current.has('width') ? (pageShows(shows, 'width') ? taken.widthPx : pageWidthPx) ?? null : null;
    showValues(next, true);
    setPageWidthPx(px);
    // A layout, or lines in the area inside the margins, would move with other margins: that plan keeps its own.
    const onMargins = plan.steps.some(({request: q}) => q.kind === 'layout' || q.kind === 'start' || q.panels.includes('area'));
    if (onMargins) {
      setShownMargins(next.margins);
    } else {
      marginMemory = next.margins;
      setMarginState(marginMemory);
    }
    settingsStore.changed('margins', next.margins);
    settingsStore.changed('gaps', next.gaps);
    const near = px === null ? null : nearestWidth(px);
    settingsStore.changed('width', near ?? next.width);
    const nearest = near && px !== null ? nearestWidthLine(near.label, px) : '';
    settingsStore.changed('colour', next.colour);
    settingsStore.changed('drawAs', next.drawAs);
    const unshown = (names: string[]) => names.filter(n => !MARGIN_SIDES.some(s => MARGIN_NAMES[s] === n && has(`margins.${s}`)) && !GAP_WAYS.some(w => GAP_NAMES[w] === n && has(`gaps.${w}`)) && !(n === WIDTH_NAME && has('width')));
    setSetupMessage([takenMessage(unshown(taken.missing), unshown(taken.outside)), nearest].filter(t => t !== '').join(' '));
    setLastShown(n => n + 1);
    console.log(LOG_PREFIX + ' use for new pages: ' + settingsText(settingsStore.last()));
  };

  /**
   * "Use for this page" (TASK-0212): this page takes every value of "New pages", as set by hand. No line or panel changes
   * and nothing is planned again; the values count for what is added or changed later. Margins that planned panels lie
   * inside stay, since the plan reads them and those panels would move. Nothing is written for new pages.
   */
  const useForThisPage = () => {
    const last = settingsStore.last();
    setSetupMessage('');
    const onMargins = !!plan && plan.steps.some(({request: q}) => q.kind === 'layout' || q.kind === 'start' || q.panels.includes('area'));
    if (onMargins) {
      const now = shownMargins ?? marginMemory;
      setSetupMessage(MARGIN_SIDES.some(side => now[side] !== last.margins[side]) ? MARGINS_STAY_MESSAGE : '');
    } else {
      MARGIN_SIDES.forEach(side => byHand.current.add(`margins.${side}`));
      marginMemory = last.margins;
      setMarginState(marginMemory);
      setShownMargins(null);
    }
    GAP_WAYS.forEach(way => setGap(way, last.gaps[way]));
    setWidth(last.width);
    setColour(last.colour);
    setDrawAs(last.drawAs);
    console.log(LOG_PREFIX + ' use for this page');
  };

  // ---- Planning ------------------------------------------------------------------------------------------------------
  // "Same as template": a split's lines take the template border's width, and fall back to the start width (TASK-0031).
  const options = useMemo(
    () => (width === SAME_AS_TEMPLATE ? {gaps, units: DEFAULT_BORDER_WIDTH.units, matchTemplate: true, penColor: colour.penColor} : {gaps, units: width.units, penColor: colour.penColor}),
    [gaps, width, colour],
  );
  const ready = !!planReady && !pictureReading && !noLayers && canFind && !templateMissing;
  const canPlan = ready && !busy && !spent;
  /**
   * The first render after an opening in which the page answers a tap writes how long the opening took to set the picture
   * and to answer a tap (`usableLine`).
   */
  const usable = loaded && !pictureReading && (ready || !canFind || noLayers || templateMissing || page === null || elements === null || !layerVerdict.canDraw);
  useLayoutEffect(() => {
    const start = openStart.current;
    if (start === null) {
      return;
    }
    if (loaded && openShown.current === null) {
      openShown.current = Date.now() - start;
    }
    if (usable) {
      openStart.current = null;
      logLine(usableLine(openShown.current ?? Date.now() - start, Date.now() - start));
    }
  }, [loaded, usable]);
  useEffect(() => {
    if (!fromPicture || !usable || mapAsked) {
      return;
    }
    // After the page is painted and answers.
    const id = setTimeout(() => setMapAsked(true), 0);
    return () => clearTimeout(id);
  }, [fromPicture, usable, mapAsked]);
  /**
   * Gives "This page" the value that counts for each row (`columnValues`): at the first numbers of an opening, after other
   * ticks, when the plan is empty again and when the settings file was read late. Nothing is taken while something is
   * planned. Numbers that arrive by themselves move no area the user selected: they wait until it is not selected.
   */
  const applyColumns = () => {
    if (plan && plan.steps.length > 0) {
      // A plan goes by the margins it has.
      setMarginsKnown(true);
      // Once the plan is empty again, also when that is the very plan measured before, the values are taken anew.
      appliedFrom.current = null;
      return;
    }
    if (drawing.current || spent) {
      return;
    }
    let taken: Taken | null = null;
    if (measured && measured.read === outline) {
      if (!usable) {
        return;
      }
      taken = measured.taken;
    } else if (measuredOnce.current && !(loaded && plan && !canFind)) {
      // This plan is not measured yet: what is shown stays until it is.
      return;
    }
    const source = taken ?? (canFind ? 'not measured' : 'nothing ticked');
    const done = appliedFrom.current;
    if (done && done.source === source && done.read === settingsRead) {
      return;
    }
    const here = columnNow();
    const shows: Shows = {page: taken, drawAs: pageDrawAs.current};
    const isNew = canFind && newPage;
    const next = columnValues({current: here, last: isNew ? settingsStore.last() : openedWith.current, shows, byHand: byHand.current, isNew});
    if (acted.current && !(isNew && newDrawAsPicked.current)) {
      next.drawAs = here.drawAs;
    }
    const newMargins = JSON.stringify(next.margins) !== JSON.stringify(here.margins);
    const newGaps = JSON.stringify(next.gaps) !== JSON.stringify(here.gaps);
    // Margins move an empty page and its empty places, gaps only the empty places.
    const moves = (newMargins && selected.some(p => p.area || isSpot(p))) || (newGaps && selected.some(isSpot));
    const arriving = !measuredOnce.current || numbersWait.current || (done !== null && done.read !== settingsRead);
    const wait = moves && arriving && idsRef.current !== autoPoints.current;
    numbersWait.current = wait;
    showValues(next, !wait);
    setPageWidthPx(next.width === SAME_AS_TEMPLATE && !isNew && !byHand.current.has('width') ? taken?.widthPx ?? null : null);
    setShownMargins(null);
    if (newMargins && !wait) {
      marginMemory = next.margins;
      setMarginState(marginMemory);
    }
    if (taken) {
      setMarginsKnown(true);
      measuredOnce.current = true;
      const set = new Set([...byHand.current].map(k => k.split('.')[0] as SettingName));
      const line = 'settings: ' + takenSources(taken, set, false);
      if (line !== settingsLogged.current) {
        settingsLogged.current = line;
        logLine(line);
      }
    }
    if (!wait) {
      appliedFrom.current = {source, read: settingsRead};
    }
  };
  useEffect(() => {
    applyColumns();
    // `applyColumns` is made anew at each render; these are what it takes values from, and what it waits for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usable, measured, outline, plan, settingsRead, selected, loaded, canFind, spent]);
  // Margins shown only for "Use for new pages" go with the next press.
  useEffect(() => setShownMargins(null), [store]);
  /** Start again needs only the page's own lines, so it is also on with nothing ticked and with a template that could not be read. */
  const canStart = !!page && !!layers && !!elements && !pictureReading && !noLayers && !busy && !spent;

  /** What the screen shows besides the plan, for Undo to bring back. */
  const viewNow = (): PlanView => ({selection: idsRef.current, ticks: sources, line: lineNow.current});
  /** Keeps a press that changed the plan `before`, so Undo takes it back. */
  const keep = (before: OutlinePlan, next: OutlinePlan) => chooseStore(pressed({plan: before, undo: storeRef.current?.undo ?? [], redo: []}, next, viewNow()));
  /** The border of the planned line `request` made, or the border the held one is now. */
  const lineOf = (next: OutlinePlan, request: number) => heldLines(next).find(h => h.pieces.some(p => [...p.low, ...p.high].some(s => s.o.sides[s.side].request === request))) ?? null;

  /**
   * One press that asks for a change of the plan. A press whose change cannot be done leaves the plan as it was, and the
   * band says why. After it the selection is the panels the change left (`selectionAfter`).
   */
  const press = (run: (p: OutlinePlan) => OutlineAttempt, then?: (done: OutlineAttempt, before: OutlinePlan) => void): OutlineAttempt | null => {
    if (!plan || !canPlan || drawing.current) {
      return null;
    }
    const worked = timePlan(() => run(plan));
    const items = pageItems.current;
    // A planned clear whose panel changed shape is counted again on the items the Clear page read.
    const done = worked.plan === plan || !items ? worked : {...worked, plan: recounted(plan, worked.plan, (o, layerIds, across) => countClear(items, regionOfOutline(o, plan.page.size), layerIds, across, tickedIds))};
    setMessage(done.message || fallbackLine(plan, done));
    if (done.plan !== plan) {
      keep(plan, done.plan);
      choose(selectionAfter(plan, done, idsRef.current));
      then?.(done, plan);
    }
    return done;
  };

  /** A held line moved, slanted, turned or widened: the line stays held, and the same panels selected. Undo takes it back. */
  const moveLine = (ask: HeldAsk): boolean => {
    const at = held;
    if (!at) {
      return false;
    }
    const done = press(
      p => changeHeld(p, at, ask),
      d => holdLine(heldAgain(d.plan, at)),
    );
    if (done) {
      setMessage(done.message || lineSnappedLine(done.snapped ?? null, done.degrees ?? null));
    }
    return !!done && done.plan !== plan;
  };

  /** Places a line at a tap (`addLine`): it is selected at once, and the button is off again. A line that is refused leaves the button on. */
  const placeLine = (at: Point, direction: SplitDirection) => {
    const done = press(
      p => addLine(p, idsRef.current, {at, direction, options, snap}),
      (d, before) => {
        holdLine(lineOf(d.plan, before.nextId));
        setPoint('middle');
        setAdding(null);
      },
    );
    logTap(at, done && done.plan !== plan ? 'line added' : 'line refused');
    if (done) {
      setMessage(done.message || (plan && fallbackLine(plan, done)) || lineSnappedLine(done.snapped ?? null, null));
    }
  };

  /** The held border as the page has it now, or null. */
  const held = useMemo(() => (planReady && canPlan && lineState ? heldAgain(planReady, lineState) : null), [planReady, canPlan, lineState]);
  const drawnHeld = useMemo(() => (held ? heldShown(held) : null), [held]);
  // Where Snap may put the held line while its middle grip is dragged, read from the panels when the drag asks.
  const heldTargets = useMemo(() => (planReady && held ? heldSnapTargets(planReady, held) : null), [planReady, held]);
  /** What Border off shows (TASK-0119). */
  const offState = planReady && canPlan ? borderOffShown(planReady, ids) : 'grey';
  /** The panels without a border whose shape is kept, outlined in the picture (TASK-0117). */
  const keptOutlines = useMemo(() => (planReady ? planNow(planReady).panels.filter(o => isSpot(o) && !o.open).map(o => o.corners) : []), [planReady]);
  const noSlant = held ? whyNoSlant(held) : '';
  /** The Columns, Rows and layout the selected panels show (TASK-0061), and whether Grid and Merge can be used. */
  const ways = planReady && canPlan ? waysShown(planReady, ids) : null;
  const offered = {grid: !!planReady && canPlan && selected.length > 0 && gridOffered(planReady, ids), layout: !!planReady && canPlan && selected.length > 0};
  const mergeable = !!planReady && canPlan && selected.length >= 2 && canMerge(planReady, ids);
  const gridNow = gridOpen && offered.grid && !held && !adding ? ways : null;
  // A line that went with a change of ticks or of the plan is not selected any more.
  useEffect(() => {
    if (planReady && canPlan && lineState && !held) {
      holdLine(null);
    }
  }, [planReady, canPlan, lineState, held]);

  /** What Border width, Border colour and Gaps show: the values of the selected panels, or the settings for new lines (TASK-0061). */
  const shown = useMemo(() => (planReady && canFind ? settingsShown(planReady, ids, held, options) : null), [planReady, canFind, ids, held, options]);
  const widthRow = borderWidthRow(shown ? shown.width : options.matchTemplate ? SAME_AS_TEMPLATE : options.units, shown?.template ?? true);
  const colourShown = shown ? shown.colour : colour.penColor;

  /**
   * A pick on Border width, Border colour or Gaps. It changes what is selected, or with nothing selected every planned line,
   * and Undo takes that back; `kept` makes the value the setting for the next new lines too. A refused pick changes neither, and
   * the band says why.
   */
  const pickSetting = (change: OutlineSetting, kept: () => void) => {
    if (!plan || !canPlan) {
      kept();
      return;
    }
    const at = held;
    const done = timePlan(() => changeSetting(plan, idsRef.current, at, change, options));
    if (done.plan === plan) {
      // A pick that found no gap it can change still counts for new lines.
      if (done.message === '' || done.message === GAPS_STAY_MESSAGE) {
        kept();
      }
      if (done.message !== '') {
        setMessage(done.message);
      }
      return;
    }
    kept();
    setMessage(done.message);
    keep(plan, done.plan);
    choose(selectionAfter(plan, done, idsRef.current));
    if (at) {
      holdLine(heldAgain(done.plan, at));
    }
  };
  const pickWidth = (value: number | string | null) => {
    if (value === null || value === NO_PICK) {
      return;
    }
    const v = borderWidthChoice(value);
    pickSetting(v === SAME_AS_TEMPLATE ? {width: DEFAULT_BORDER_WIDTH.units, matchTemplate: true} : {width: v.units}, () => setWidth(v));
  };
  const pickColour = (penColor: number) => pickSetting({colour: penColor}, () => setColour(BORDER_COLOURS.find(c => c.penColor === penColor) ?? DEFAULT_BORDER_COLOUR));
  const pickGap = (gap: keyof Gaps, px: number) => pickSetting({gap, px}, () => setGap(gap, px));
  gapKeep.current = setGap;
  gapPick.current = (gap, px) => (leaving.current ? gapKeep.current(gap, px) : clocked('pick a gap', pickGap)(gap, px));

  /** Grid: takes Columns and Rows in use, and puts a selected line or a line button down for them; or puts them away. */
  const pressGrid = () => {
    if (!gridNow) {
      holdLine(null);
      setAdding(null);
    }
    setGridOpen(!gridNow);
    setMessage('');
  };

  /**
   * A press on Columns, Rows, "Outer border" or a layout (`pressWay`). The panels it made stay selected, so the next press
   * changes the same Grid or layout. A layout on a page with panels replaces every panel: Start again and the layout are one
   * press (TASK-0103). A press that cannot be done changes nothing, and the band says why.
   */
  const placeWay = (way: {kind: 'grid'; across: number; down: number} | {kind: 'layout'; layout: LayoutId}) => {
    if (!plan || !canPlan) {
      return;
    }
    const replacing = way.kind === 'layout' && !hasNoPanel(plan) && openWay(plan, idsRef.current)?.way.kind !== 'layout';
    if (replacing && !canStart) {
      return;
    }
    press(
      p => pressWay(p, idsRef.current, way, options),
      () => {
        if (replacing && page) {
          // As after Start again: the ticks under Panel layers are this page's own and all off.
          pageTicks.set(pageKey(page), {page, ticks: NO_SOURCES});
          setSources(NO_SOURCES);
        }
        holdLine(null);
        setAdding(null);
      },
    );
  };

  const openLayouts = () => {
    setAdding(null);
    setMessage('');
    setSubPage('layouts');
  };

  /** Border off: the borders of the selected panels come off the page; while it is black, all four come back. */
  const borderOff = () => press(p => pressBorderOff(p, idsRef.current, options), () => holdLine(null));

  /** Merge: the selected line comes off when there is one, else the selected panels become one. */
  const merge = () => {
    if (!planReady || !canPlan) {
      return;
    }
    if (held) {
      press(p => removeHeld(p, held), () => holdLine(null));
      return;
    }
    press(p => addRequest(p, {kind: 'merge'}, idsRef.current), () => holdLine(null));
  };

  /**
   * Start again (TASK-0062): plans to take off every line and white mark this plugin drew, on every layer, turns every tick
   * under Panel layers off and selects the area inside the margins. It is one press, which Undo takes back, and nothing
   * changes on the note until Draw.
   */
  const startAgain = () => {
    if (!canStart || !page || drawing.current) {
      return;
    }
    const started = () => {
      pageTicks.set(pageKey(page), {page, ticks: NO_SOURCES});
      setSources(NO_SOURCES);
      holdLine(null);
      setAdding(null);
    };
    if (plan && !rereading) {
      press(p => addRequest(p, {kind: 'start'}, []), started);
      return;
    }
    // A page whose template cannot be read has no walls and is not read: Start again works on the bare page.
    const size = page.size;
    const bare: OutlinePage = {size, margin, panels: [areaIn({size, margin})], loose: []};
    keep(emptyPlan(bare), addRequest(emptyPlan(bare), {kind: 'start'}, []).plan);
    readWanted.current = false;
    setOutline(bare);
    setRereading(false);
    choose(['area']);
    setMessage('');
    started();
  };

  /**
   * Undo: the plan, the selection and the ticks under Panel layers come back as they were before the last press. When Start
   * again itself is taken back, the page has no ticks of its own any more, and the ticks for all pages stay as they were.
   */
  const undo = () => goTo(storeRef.current && undoPress(storeRef.current, viewNow()));
  /** Redo: what the last Undo took back comes back, with the selection and the ticks it had then. */
  const redo = () => goTo(storeRef.current && redoPress(storeRef.current, viewNow()));
  const goTo = (back: ReturnType<typeof undoPress<PlanView>>) => {
    if (!back || drawing.current) {
      return;
    }
    const {ticks, selection: before, line} = back.view;
    const staysOwn = openedOwn || startsAgain(back.store.plan);
    if (page && !staysOwn) {
      pageTicks.delete(pageKey(page));
    } else if (page && (startsAgain(back.store.plan) || !sameTicks(ticks, sources))) {
      // Redo of Start again: the page has ticks of its own once more.
      pageTicks.set(pageKey(page), {page, ticks});
    }
    if (!sameTicks(ticks, sources)) {
      if (!staysOwn && !ownTicks) {
        sourcesMemory = keepingHidden(ticks);
      }
      setSources(ticks);
    }
    chooseStore(back.store);
    choose(before);
    holdLine(line);
    setAdding(null);
    setMessage('');
  };

  /**
   * Clear drawing: opens the Clear page for the selected panels and sorts the page in each of them, with one read of the
   * page. The layer with the most to clear starts ticked.
   */
  const openClear = () => {
    if (!page || !canPlan || !anyTicked || selected.length === 0 || selected.some(isSpot)) {
      return;
    }
    const panels = selected;
    const run = ++clearRun.current;
    setMessage('');
    setClearEdit({panels, analyses: null, error: '', ticked: [], across: acrossMemory});
    setAdding(null);
    setSubPage('clear');
    whileAwake(holdMs(null), () => timed('clear: read page', () => readPageItems(page, undefined, true, true)))
      .then(({items}) => {
        if (run !== clearRun.current) {
          return;
        }
        // Kept, so a clear can be counted again when its panel changes shape.
        pageItems.current = items;
        const found = panels.map(p => sortPage(items, {kind: 'region', region: regionOfOutline(p, page.size), edgeLayers: tickedIds}));
        const all = found.flatMap(a => a.entries);
        const ticks = all.length > 0 ? suggestedTicks(clearLayers(all, layers ?? [])) : [];
        setClearEdit(e => (e ? {...e, analyses: found, ticked: ticks} : e));
      })
      .catch((e: Error) => {
        if (run === clearRun.current) {
          setClearEdit(c => (c ? {...c, error: e.message} : c));
        }
      });
  };

  /** ‹ on the Clear page: each selected panel with something to clear gets a planned clear, all as one request. */
  const leaveClear = (request: ClearRequest | null) => {
    clearRun.current++;
    if (clearEdit && request) {
      const some = <T,>(list: T[]) => list.filter((_x, i) => request.counts[i] > 0);
      press(p => addRequest(p, {...request, counts: some(request.counts)}, some(clearEdit.panels).map(o => o.id)), () => holdLine(null));
    }
    setClearEdit(null);
    setSubPage('main');
  };

  // ---- What Draw as Template says before Draw --------------------------------------------------------------------------

  /**
   * The page's items, and whether this note file lets the background be changed, read once per opening when Draw as is
   * Template. It waits until the page is usable and does not slow the reads before (TASK-0092).
   */
  useEffect(() => {
    if (!usable || !page || drawAs !== 'template' || facts.state !== 'off' || !layerVerdict.canDraw) {
      return;
    }
    const run = opened.current;
    setFacts({...NO_FACTS, state: 'reading'});
    readTimed('readTemplateFacts', () => readTemplateFacts(page)).then(f => {
      if (run === opened.current) {
        setFacts(f ? {state: 'ready', items: f.items, noteRefusal: f.noteRefusal} : {...NO_FACTS, state: 'ready'});
      }
    });
  }, [usable, page, drawAs, facts.state, layerVerdict.canDraw]);

  /** The backup is read when the opening's reads are done, so it does not stand in their way; its row is there all along. */
  useEffect(() => {
    if (!loaded) {
      return;
    }
    const run = opened.current;
    readBackup().then(b => {
      if (run === opened.current) {
        setBackup(b);
      }
    });
  }, [loaded]);

  const plainElements = useMemo(() => (elements ?? []).map(e => e.el as TemplateElement), [elements]);
  /** The user's straight lines that are panel borders, as the page was read (TASK-0130). */
  const borders = useMemo(
    () => (page && elements && layers ? userBorderLines(sources.template ? tpl.map : null, page.size, elements, new Set(tickedIds), layers) : []),
    [page, elements, layers, sources.template, tpl.map, tickedIds],
  );
  const again = !!plan && startsAgain(plan);
  /** What Draw paints, from the plan alone (TASK-0197, TASK-0199). */
  const toDraw = useMemo(() => (planReady ? panelsToDraw(planReady, borders) : null), [planReady, borders]);
  /**
   * With "Layer" every line of this plugin goes and every side of every panel is laid again (TASK-0198). Both lists are
   * empty when the page already is as it should be.
   */
  const anew = useMemo(() => {
    if (drawAs === 'template' || !toDraw || !canFind || !layers) {
      return null;
    }
    const chosen = layerTarget?.exists ? layerTarget.layerId : null;
    // With the user's drawing on that layer a lasso cannot take every line, so the lines that are right stay, for undo.
    const keepRight = !again && chosen !== null && !isOwnLayer(plainElements, chosen);
    return replacement(toDraw, plainElements, again ? layers.map(l => l.layerId) : templateLayers(tickedIds, chosen), keepRight);
  }, [drawAs, toDraw, canFind, layers, layerTarget?.exists, layerTarget?.layerId, plainElements, tickedIds, again]);
  const planned = plan?.steps.length ?? 0;
  const lines = useMemo(() => anew?.lines ?? [], [anew]);
  const gone = useMemo(() => anew?.old ?? [], [anew]);
  /** After Start again the new template leaves the page's old background out; the band and Page set-up say so (TASK-0063). */
  const background = again ? 'white' : 'page';
  const refusal = facts.noteRefusal ? NOTE_REFUSAL_ROW : null;
  const settled = useMemo(() => drawChoices(drawAs, refusal), [drawAs, refusal]);
  /** The new background of "Template" stays out of sight while the Background Layer is hidden, so the band says so. */
  const hiddenBehind = drawAs === 'template' && settled.page === 'update' && templateHidden(layers);
  /**
   * What the list of layouts says before a pick (TASK-0103): a layout replaces every panel of a page that has panels, and the
   * template's panels stay when Draw does not rebuild the page's background. Worked out only while that list is open.
   */
  const layoutNoteNow = (): string => {
    if (!plan || !planReady) {
      return '';
    }
    const stays = drawAs !== 'template' || settled.page !== 'update';
    const templatePanels = tpl.state === 'ready' ? tpl.map !== null && !isNewPage(tpl.map) : fromPicture;
    return layoutBandLine(!hasNoPanel(plan), stays && templatePanels);
  };
  const checkingUpdate = drawAs === 'template' && settled.page === 'update' && facts.state !== 'ready';
  /** Draw as "Template" on a page whose background cannot be changed: there is nothing Draw could do, so it is off. */
  const linesOnly = drawAs === 'template' && makesNoTemplate(settled);
  /** This plugin's border lines under 4 px that the template would hold: those on the page that stay, and the planned ones. */
  const thinBorders = useMemo(() => (drawAs === 'template' && toDraw ? thinPlannedCount(panelLines(toDraw)) : 0), [drawAs, toDraw]);
  const updateLine = drawAs !== 'template' ? '' : checkingUpdate ? CHECKING_UPDATE_MESSAGE : hiddenBehind ? HIDDEN_BACKGROUND_LINE : linesOnly && refusal !== null ? BAND_NOTE_REFUSAL : '';

  // ---- Draw ----------------------------------------------------------------------------------------------------------


  /**
   * A Draw of a Start again with no line drawn after it takes this plugin's lines off the page, so the page has no ticks of
   * its own any more: the next opening uses the usual ticks and looks for the user's lines. With new lines the ticks stay,
   * so that the old template does not come back into the plan (TASK-0128).
   */
  const forgetStartAgainTicks = (p: PageInfo, report: DrawPlanReport) => {
    if (drawChangedNote(report) && again && plan && hasNoPanel(plan)) {
      pageTicks.delete(pageKey(p));
    }
  };

  /**
   * The end of every Draw (TASK-0132): what the band would have said goes to the device log, the progress bar is shown
   * full for a moment, and the plugin's screen closes.
   */
  const closeAfterDraw = async (said: string, unfinished: string | null, at: PageInfo, startedIn: number) => {
    console.log(LOG_PREFIX + ' draw: said: ' + said);
    drawRun.current.full = true;
    setTick(t => t + 1);
    await new Promise<void>(resolve => setTimeout(resolve, 700));
    waitingDraw.current = false;
    // The plugin was opened again meanwhile: that screen is not this Draw's to close (TASK-0156).
    if (opened.current !== startedIn) {
      if (unfinished !== null) {
        tellUnfinished(unfinished, at);
      }
      return;
    }
    setSpent(true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const asked = Date.now();
      await Promise.race([closeScreen(), new Promise<never>((_, no) => (timer = setTimeout(() => no(new Error('no answer')), CLOSE_WAIT_MS)))]);
      console.log(LOG_PREFIX + ' draw: closePluginView answered after ' + (Date.now() - asked) + ' ms');
    } catch (e) {
      console.log(LOG_PREFIX + ' draw: the screen did not close: ' + (e as Error).message);
    } finally {
      clearTimeout(timer);
    }
    // The dialog shows also when the screen stayed.
    if (unfinished !== null) {
      // Not awaited: a dialog tapped away never answers, and Draw must not stay busy.
      tellUnfinished(unfinished, at);
    }
  };

  /**
   * The Supernote's dialog over the note after a Draw that did not do what the band promised (TASK-0144). "Open again"
   * takes the way of a press on the plugin's button. The words are kept for the band until the dialog is answered.
   */
  const tellUnfinished = async (text: string, at: PageInfo) => {
    console.log(LOG_PREFIX + ' draw: did not finish: ' + text);
    // Both pages may be there, so the next page is told too.
    const keys = [pageKey(at), pageKey({...at, page: at.page + 1})];
    keys.forEach(k => unfinishedPages.set(k, text));
    console.log(LOG_PREFIX + ' draw: showing the dialog');
    const openAgain = await askUnfinished(text, UNFINISHED_CLOSE, UNFINISHED_OPEN_AGAIN);
    console.log(LOG_PREFIX + ' draw: the dialog answered ' + String(openAgain));
    if (openAgain === null) {
      return;
    }
    keys.forEach(k => unfinishedPages.delete(k));
    if (openAgain && (await showScreen())) {
      loadRef.current();
      openRef.current();
    }
  };

  /**
   * Draw: every planned clear, black line and white mark goes on the note in one run (`drawPlan`), and the screen closes,
   * however the run ends (TASK-0132). What the band warns of is said before Draw.
   */
  /** False, with the words for it, while an earlier Draw is under way. A Draw that starts takes the words kept for its pages. */
  const mayDraw = (at: PageInfo): boolean => {
    if (drawUnderWay) {
      setMessage(DRAW_UNDER_WAY_TEXT);
      return false;
    }
    unfinishedPages.delete(pageKey(at));
    unfinishedPages.delete(pageKey({...at, page: at.page + 1}));
    setNotice('');
    drawUnderWay = true;
    return true;
  };

  /**
   * `drawPlan`, waited for at most `DRAW_WAIT_MS`. It may then be between taking lines away and putting new ones in, so
   * it is not stopped: the screen is freed, and no other Draw starts until it ends.
   */
  const drawPlanWatched = (...args: Parameters<typeof drawPlan>): ReturnType<typeof drawPlan> => {
    const running = drawPlan(...args);
    return within(DRAW_WAIT_MS, running, () => {
      abandonedDraw = running;
      return new Error('Draw gave no answer.');
    });
  };
  /** Frees the lock of Draw, once a drawing that was not waited for has ended too. */
  const freeDraw = () => {
    const left = abandonedDraw;
    abandonedDraw = null;
    if (left) {
      left.catch(() => {}).finally(() => (drawUnderWay = false));
    } else {
      drawUnderWay = false;
    }
  };

  /** The end of a Draw: the screen is free again, and a screen opened meanwhile reads the page as the Draw left it. */
  const endDraw = (startedIn: number) => {
    freeDraw();
    waitingDraw.current = false;
    drawing.current = false;
    setBusy(false);
    if (opened.current !== startedIn) {
      openRef.current();
    }
  };

  const draw = async () => {
    if (!page || !walls || !plan || !toDraw || drawing.current || (planned === 0 && !gapsWaiting) || !mayDraw(page)) {
      return;
    }
    drawing.current = true;
    waitingDraw.current = true;
    const startedIn = opened.current;
    // Draw changes the note: a template read after it saves first.
    openSaved.current = null;
    drawRun.current = {peak: 0, full: false, withRemove: plannedClears(plan).length > 0 || gone.length > 0};
    setBusy(true);
    setMessage('');
    let said = '';
    let unfinished: string | null = null;
    try {
      // Asked before anything is written (TASK-0200).
      const replace = templateHasPanels() && (await askUnfinished(REPLACE_TEMPLATE_QUESTION, KEEP_TEMPLATE_WORD, REPLACE_TEMPLATE_WORD)) === true;
      await whileAwake(holdMs(null), async () => {
        const report = await drawPlanWatched(page, [], {
          layer: layerChoice,
          walls,
          edgeLayers: tickedIds,
          margin,
          pageLines,
          clears: countedClears(plannedClears(plan), page.size),
          // "Template" puts no mark on the page: a clear done on the way to it leaves the shapes where they are.
          kept: drawAs === 'template' ? undefined : {elements: plainElements, shapes: toDraw.kept, every: everySideKnown(toDraw), under: pictureShapes},
          white: whiteRequest(),
          replace: anew ?? undefined,
          takeMarks: again,
        });
        console.log(LOG_PREFIX + ' draw: ' + report.outcome + ', ' + report.inserted + ' lines, ' + report.removed + ' removed, ' + report.totalMs + ' ms');
        forgetStartAgainTicks(page, report);
        const nothingToLay = planned === 0 && report.outcome === 'nothing';
        const why = report.sharedLayer && layerTarget ? sharedLayerLine(layerTarget.name) : noGapsNeededLine(layerTarget?.name ?? null);
        said = nothingToLay ? why : afterDrawPlanMessage(report);
        unfinished = drawUnfinished(report);
        // The panels are on the layer first, so a stop here leaves them and the old template.
        if (replace) {
          const made = report.outcome === 'nothing' || templateMayFollow(report) ? await replaceTemplate() : null;
          unfinished = made?.outcome === 'done' ? unfinished : unfinished ?? TEMPLATE_NOT_REPLACED_TEXT;
        }
      });
    } catch (e) {
      said = (e as Error).message;
      unfinished = (e as {nothingChanged?: boolean}).nothingChanged ? NOTHING_CHANGED_TEXT : abandonedDraw ? PART_DONE_TEXT : DRAW_ERROR_TEXT;
    }
    try {
      await closeAfterDraw(said, unfinished, page, startedIn);
    } finally {
      endDraw(startedIn);
    }
  };

  /**
   * Draw as Template: the planned lines go in first, exactly as with "Lines on a layer" (`drawPlan`). Only when every one
   * went in where it was planned is the template made (`makePageTemplate`), from the ticked Panel layers and the layer
   * the lines went on. After Start again it leaves the page's old background out (`pictureBackground`). With nothing
   * planned the template is made at once. The page stays open and says what happened.
   */
  const drawTemplate = async () => {
    if (!page || !walls || drawing.current) {
      return;
    }
    const chosen = {...settled, name: cleanTemplateName(settled.name)};
    // A clear alone that leaves nothing for a new background is done as any Draw is, with no template run (TASK-0135).
    if (templateAddsNothing({choices: chosen, changes: asked, ownLines: ownLinesGoIn(), userBorders: borders.length > 0})) {
      await draw();
      return;
    }
    if (!plan || !toDraw || !mayDraw(page)) {
      return;
    }
    drawing.current = true;
    waitingDraw.current = true;
    const startedIn = opened.current;
    // Draw changes the note: a template read after it saves first.
    openSaved.current = null;
    const clears = plan ? countedClears(plannedClears(plan), page.size) : [];
    drawRun.current = {peak: 0, full: false, withRemove: clears.length > 0};
    setBusy(true);
    setMessage('');
    let said = '';
    let unfinished: string | null = null;
    try {
      let report: DrawPlanReport | null = null;
      const began = Date.now();
      const picture = panelPicture(toDraw, background !== 'white');
      console.log(LOG_PREFIX + ' template: part "panels from the plan": ' + (Date.now() - began) + ' ms');
      // With "Template" no line goes on the page. Planned clears remove the user's drawing first.
      const drawOptions = {layer: layerChoice, walls, edgeLayers: tickedIds, margin, pageLines, noLines: true};
      if (clears.length > 0) {
        const done = await whileAwake(holdMs(null), () => drawPlanWatched(page, [], {...drawOptions, clears}));
        report = done;
        console.log(LOG_PREFIX + ' draw: ' + done.outcome + ', ' + done.removed + ' removed, ' + done.totalMs + ' ms');
        if (!templateMayFollow(done)) {
          said = noTemplateLine(done);
          unfinished = noTemplateUnfinished(done);
          return;
        }
      }
      drawRun.current = {peak: 0, full: false, withRemove: false};
      // The panels without a border are kept inside the picture itself, so that nothing of this plugin stays on a layer
      // and the panel layer is left empty (TASK-0211).
      const shapes = toDraw.kept.length > 0 ? {keyword: SHAPE_BLOCK_KEYWORD, text: shapeBlockText(page.size, toDraw.kept)} : undefined;
      const saved = panelsBlockText(toDraw);
      if ('why' in saved) {
        console.log(LOG_PREFIX + ' template: the picture keeps no panels, because ' + saved.why);
      }
      const panels = 'text' in saved ? {keyword: PANELS_BLOCK_KEYWORD, text: saved.text} : undefined;
      const made = await makePageTemplate(page, chosen, tickedIds, background, {borders, picture, shapes, panels});
      console.log(LOG_PREFIX + ' template: ' + made.outcome + ', page ' + made.page + ', saved ' + made.saved + (made.failedStep ? ', at ' + made.failedStep : ''));
      forgetPageTicks(page, made, templateLeftNote(made.outcome));
      said = templateDrawLine(report, made);
      unfinished = templateUnfinished(made, {drewLines: false}) ?? (report ? drawUnfinished(report) : null);
    } catch (e) {
      said = (e as Error).message + ' ' + NO_TEMPLATE_MADE_MESSAGE;
      unfinished = (e as {nothingChanged?: boolean}).nothingChanged ? NOTHING_CHANGED_TEXT : abandonedDraw ? PART_DONE_TEXT : DRAW_ERROR_TEXT;
    } finally {
      try {
        await closeAfterDraw(said, unfinished, page, startedIn);
      } finally {
        endDraw(startedIn);
      }
    }
  };

  const drawBar = () => {
    if (drawRun.current.full) {
      return progressBar(1);
    }
    const share = step ? drawShare(step.stage, step.fraction, (Date.now() - step.since) / 1000, step.expected ?? 1, false, drawRun.current.withRemove, DRAW_SKIPPED) : 0;
    drawRun.current.peak = Math.max(drawRun.current.peak, share);
    return progressBar(drawRun.current.peak);
  };

  // With "Template", Draw is on also with nothing planned when the page holds lines of this plugin or lines of the user's
  // that are panel borders; it waits until the page is checked, and it is off when the note
  // file does not take a background (`linesOnly`).
  // With "Layer on top", a Draw also lays the white gaps and puts the layer on top, so it is on with nothing planned
  // when the white is missing or the layer lies under another (TASK-0121). Told from the items alone, so no tap waits for it.
  const gapFacts = useMemo(
    () => (drawAs !== 'template' && ready && layers && layerTarget ? gapState(plainElements, layers, layerTarget, planned > 0) : NO_GAP_STATE),
    [drawAs, ready, layers, layerTarget, plainElements, planned],
  );
  /** A border of the page is not yet on the panel layer (TASK-0126). */
  const bordersWaiting = planned === 0 && lines.length > 0;
  /** The borders of the template and of the user's own that stay in sight inside a panel with "Layer" (TASK-0131). */
  const inside = useMemo(() => (drawAs !== 'template' && planReady && planned > 0 ? oldBordersInside(planReady, true) : []), [drawAs, planReady, planned]);
  /** The template's ink when the template is not ticked: read apart from the walls, which it must not change. */
  const [sightInk, setSightInk] = useState<{pixels: InkPixels | null} | null>(null);
  const needsSight = !sources.template && inside.some(o => o.by !== 'user');
  useEffect(() => {
    if (!needsSight || !page || sightInk !== null) {
      return;
    }
    const run = opened.current;
    setSightInk({pixels: null});
    readTimed('readTemplateMap', () => readTemplateMap(page, openSaved.current === run)).then(res => {
      if (run === opened.current) {
        setSightInk({pixels: res.pixels});
      }
    });
  }, [needsSight, page, sightInk]);
  const templateInk = sources.template ? tpl.pixels : sightInk?.pixels ?? null;
  const oldBorders = useMemo(() => oldBorderNames(inside, elements ?? [], layers ?? [], templateInk), [inside, elements, layers, templateInk]);
  const underOwn = useMemo(() => (templateHidden(layers) ? [] : templateUnderOwn(inside, templateInk)), [inside, templateInk, layers]);
  /**
   * The layers whose old lines go and that hold the user's drawing too: the lasso round those lines may hold some of it.
   * Where its strokes lie is read only then (TASK-0198).
   */
  const shared = useMemo(() => {
    const tags = new Set(gone.map(l => l.tag));
    const on = new Set(plainElements.flatMap(e => (tags.has(e.userData as string) && typeof e.layerNum === 'number' ? [e.layerNum] : [])));
    return [...on].filter(id => !isOwnLayer(plainElements, id)).join();
  }, [plainElements, gone]);
  const [strokePlaces, setStrokePlaces] = useState<{of: object; layers: string; held: number; places: Map<number, StrokePlace>} | null>(null);
  // A stroke's box comes too large while the tablet is held the other way from the note.
  const strokesHeld = page ? heldBy(win, page.size) : 1;
  const strokesWanted = planned > 0 && shared !== '';
  const strokesKnown = strokePlaces?.of === plainElements && strokePlaces.layers === shared && strokePlaces.held === strokesHeld;
  useEffect(() => {
    if (!strokesWanted || strokesKnown) {
      return;
    }
    let dropped = false;
    readStrokePlaces(plainElements, new Set(shared.split(',').map(Number)), strokesHeld).then(places => {
      if (!dropped) {
        setStrokePlaces({of: plainElements, layers: shared, held: strokesHeld, places});
      }
    });
    return () => {
      dropped = true;
    };
  }, [strokesWanted, strokesKnown, plainElements, shared, strokesHeld]);
  /** Why one undo will not take the Draw back, as far as the page knows it (TASK-0132). */
  const noUndo = useMemo(
    () =>
      planned > 0 && plan && page && layerTarget
        ? foreseenNoUndo({
            items: plainElements,
            page: page.size,
            clears: plannedClears(plan).length,
            // With "Template" no line goes on a layer: only a Clear is told here, and the background has its own warning.
            removed: new Set(gone.map(l => l.tag)),
            target: layerTarget,
            adds: lines.length > 0,
            newLayerByFile: NEW_LAYER_BY_FILE,
            strokes: strokesKnown ? strokePlaces!.places : null,
          })
        : null,
    [planned, plan, page, layerTarget, plainElements, gone, lines, strokesKnown, strokePlaces],
  );
  /** What the plan asked for, by kind, which the rules of "Template" go by. */
  const asked = useMemo(() => (plan?.steps ?? []).map(s => ({kind: s.request.kind})), [plan]);
  /** This plugin's lines and shape marks on any layer: "Template" takes them all off the page. */
  function ownLinesGoIn(): boolean {
    // A shape mark of an earlier version counts too: Draw moves its shapes into the picture (TASK-0211).
    return plainElements.some(e => isOwnItem(e));
  }
  /**
   * With "Template" and nothing planned, a page whose panels are only the user's own lines can be made a template too
   * (TASK-0130). Looked for after the page shows, and only when no line of this plugin turns Draw on already.
   */
  const ownPanelLines = drawAs === 'template' && ownLinesGoIn();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new key whenever an input of the work below changes
  const userLinesFor = useMemo(() => ({}), [drawAs, ready, page, elements, layers, sources.template, tpl.map, tickedIds]);
  const [userLines, setUserLines] = useState<{for: object; any: boolean} | null>(null);
  useEffect(() => {
    if (drawAs !== 'template' || !ready || !page || !elements || !layers || ownPanelLines || asked.some(c => c.kind !== 'clear') || userLines?.for === userLinesFor) {
      return;
    }
    const id = setTimeout(() => setUserLines({for: userLinesFor, any: borders.length > 0}), 0);
    return () => clearTimeout(id);
  }, [userLinesFor, userLines, drawAs, ready, page, elements, layers, ownPanelLines, asked, borders]);
  const templateWaits = ownPanelLines || (userLines?.for === userLinesFor && userLines.any);
  /** A clear alone that leaves nothing for a new background: Draw adds no page, and nothing says it will (TASK-0135). */
  const noNewPage = templateAddsNothing({choices: settled, changes: asked, ownLines: drawAs === 'template' && ownLinesGoIn(), userBorders: userLines?.for === userLinesFor ? userLines.any : null});
  /**
   * The notes about Draw as "Template", in the band under the warnings (TASK-0154). "Draw replaces this page ... undo
   * cannot take this back" is left to the warning of the band, which says it once Draw would do it.
   */
  const notes =
    loaded && !noLayers && !spent && !noNewPage
      ? templateNotes(settled, null, thinBorders, background).filter(t => t !== CANNOT_UNDO_MESSAGE)
      : [];
  const gapsWaiting = planned === 0 && (gapFacts.missing || gapFacts.under || bordersWaiting);
  /** What Draw hands to `drawPlan` for the white; nothing when no white is to be laid and none is on the page. */
  const whiteRequest = () => {
    // With "Template" no white is laid: the whole page's lines leave it for the new background.
    if (!toDraw || drawAs === 'template') {
      return undefined;
    }
    return {panels: whitePanelsOf(toDraw), userBorders: pageLines?.userLines ?? [], lay: true, ink};
  };
  /** True when Draw with "Layer" asks about the template: a border read as a panel's lies in it (TASK-0200). */
  const templateHasPanels = () => {
    if (!plan || !page || !ink || drawAs === 'template' || facts.noteRefusal || templateHidden(layers)) {
      return false;
    }
    return templateHoldsPanels(panelsToDraw(emptyPlan(plan.page)), ink);
  };
  /** Makes the background plain white and leaves every line on the page (TASK-0200). */
  const replaceTemplate = async () => {
    const picture = {width: page!.size.width, height: page!.size.height, old: null, fills: [], panels: 0, borders: 0};
    const choices = {...settled, name: cleanTemplateName(settled.name), page: 'update' as const, save: false};
    const made = await makePageTemplate(page!, choices, tickedIds, 'white', {picture, keepLines: true});
    console.log(LOG_PREFIX + ' template: replaced by white: ' + made.outcome + (made.failedStep ? ', at ' + made.failedStep : ''));
    return made;
  };
  /** With "Template" Draw puts no line on a layer, so the row "Draw on layer" is grey (TASK-0149, TASK-0197). */
  const noLayerUsed = drawAs === 'template';
  /** The sentence of that row. With "Layer" it says whether the chosen layer goes on top (TASK-0154). */
  const layerSentence = noLayerUsed
    ? LAYER_ROW_OFF_SENTENCE
    : elements && layerTarget
      ? layerPlaceSentence(plainElements, layerTarget.exists ? layerTarget.layerId : null)
      : LAYER_ROW_SENTENCE;
  /** A new layer needs its name only when Draw draws on it. */
  const nameNeeded = layerUnnamed && !noLayerUsed;
  // Draw needs the walls, which a page from the background picture gets a moment after it can be used (TASK-0216).
  const canDraw =
    ready &&
    walls !== null &&
    !busy &&
    !spent &&
    !nameNeeded &&
    (drawAs === 'template'
      ? !checkingUpdate && !linesOnly && (planned > 0 || templateWaits)
      : (planned > 0 || gapsWaiting) && layerTarget !== null);
  // ---- The picture of the drawing only, with the panels drawn over it (TASK-0199, step 5) ----------------------------
  /**
   * True once the page's panels are read and every border that would leave the picture is one of them: the template is
   * ticked and so is every layer with this plugin's lines, or Start again took them all. With "Template" the background
   * need not be ticked, since Draw replaces it (TASK-0210); a hidden one is left as it is.
   */
  const backgroundSorted = sources.template || (drawAs === 'template' && !templateHidden(layers));
  const panelsRead =
    !!planReady && !!page && !!elements && !!layers && !!measured && (!sources.template || tpl.state === 'ready') &&
    (again || (backgroundSorted && [...ownPageLines(elements, new Set(layers.map(l => l.layerId)))].length === ownPageLines(elements, new Set(tickedIds)).length));
  // A border that is not straight is only in the old picture, which must then stay; a page with no panel keeps it too.
  // A panel whose border is not straight keeps that border in the picture (`keep` below), as long as another does not.
  const heldPanels = panelsRead && toDraw && (toDraw.panels.some(x => x.kind === 'sides') || (toDraw.panels.length === 0 && again)) ? toDraw : null;
  /** The picture of the drawing, and the picture and the ticks it was made for. */
  const [drawing_, setDrawing] = useState<{from: string; ticks: string; uri: string} | null>(null);
  const drawingTicks = tickedIds.join() + (sources.template ? ' template' : '');
  const drawingAsked = useRef('');
  const wanted = !!heldPanels && !!picture && !pictureFailed;
  useEffect(() => {
    const asked = picture + ' ' + drawingTicks;
    if (!wanted || !picture || !page || !elements || !layers || drawingAsked.current === asked) {
      return;
    }
    drawingAsked.current = asked;
    const every = new Set(layers.map(l => l.layerId));
    const area = (a: Point, b: Point, width: number) => {
      const o = penShift(Math.round(width));
      return lineQuad({a: {x: a.x + o, y: a.y + o}, b: {x: b.x + o, y: b.y + o}, width: width + 3});
    };
    const erase = [
      ...[...ownPageLines(elements, every), ...ownSlantedPageLines(elements, every)].map(l => area(l.a, l.b, l.widthPx)),
      ...borders.map(l => area(l.a, l.b, l.width / PEN_UNITS_PER_PX)),
    ];
    const keep = (heldPanels?.panels ?? []).flatMap(x =>
      x.kind === 'ink' ? x.inside.map(r => [{x: r.left - x.ring, y: r.top - x.ring}, {x: r.right + x.ring, y: r.top - x.ring}, {x: r.right + x.ring, y: r.bottom + x.ring}, {x: r.left - x.ring, y: r.bottom + x.ring}]) : [],
    );
    const run = opened.current;
    makeDrawingPicture(page, picture, !templateHidden(layers), erase, keep).then(uri => {
      if (uri && run === opened.current) {
        setDrawing({from: picture, ticks: drawingTicks, uri});
      }
    });
    // Asked once for a picture and its ticks; the panels of that moment give the borders to keep.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, picture, drawingTicks, page, elements, layers, sources.template, tpl.map, tickedIds]);
  const drawnUri = wanted && drawing_?.from === picture && drawing_.ticks === drawingTicks ? drawing_.uri : null;

  /** What the picture paints on the page for the plan: white over what left, then the new borders. */
  const painted = useMemo(
    () => (planReady && canFind ? pictureLines(planReady, borders, !!drawnUri, drawAs !== 'template', underOwn) : null),
    [planReady, canFind, borders, drawnUri, drawAs, underOwn],
  );

  // ---- The pages -----------------------------------------------------------------------------------------------------

  /** The panel lines, drawn only when there is no picture; at most 1500, because each one is a view on the screen. */
  const noPicture = pictureFailed || picture === null;
  const outlines = useMemo(() => (walls && noPicture ? regionRectangles(walls).slice(0, 1500) : []), [walls, noPicture]);

  clock.rendered(Date.now() - renderStart);

  if (subPage === 'clear' && clearEdit) {
    const e = clearEdit;
    return (
      <View style={styles.container}>
        <ClearPage
          layers={layers ?? []}
          contents={e.analyses}
          error={e.error}
          ticked={e.ticked}
          across={e.across}
          onToggle={id => setClearEdit({...e, ticked: e.ticked.includes(id) ? e.ticked.filter(x => x !== id) : [...e.ticked, id]})}
          onAcross={v => {
            acrossMemory = v;
            setClearEdit({...e, across: v});
          }}
          onBack={tapped('clear', leaveClear)}
        />
      </View>
    );
  }

  const rowControls: Partial<Record<RowKey, React.ReactNode>> = {
    width: (
      <View style={styles.widthBox}>
        <DropDown name={ROW_NAMES.width} value={widthRow.value} choices={widthRow.choices} onChange={tapped('pick a border width', pickWidth)} />
      </View>
    ),
    colour: (
      <View style={styles.colourRow}>
        <ColourSquares<number | 'mixed' | null> choices={COLOUR_SQUARES} value={colourShown} onPick={tapped('pick a border colour', v => typeof v === 'number' && pickColour(v))} />
        {colourShown === 'mixed' ? <Text style={styles.mixed}>{MIXED_LABEL}</Text> : null}
      </View>
    ),
    gap: (
      <GapsRow gaps={quick.pending ? {...(shown?.gaps ?? gaps), [quick.pending.way]: quick.pending.px} : shown?.gaps ?? gaps} onGap={quick.pick} onStep={quick.step} />
    ),
  };
  /** False while a pick could do nothing. With nothing selected a pick changes every planned line, so the settings stay on. */
  const settingsOn = !pictureReading && !busy && !spent && !noLayers;
  // The settings under the toolbar, one row each. Their one-line descriptions are left out to fit the column; the README keeps them.
  const settingRows = (
    <View testID="settings" pointerEvents={settingsOn ? 'auto' : 'none'} style={settingsOn ? null : styles.off} needsOffscreenAlphaCompositing={!settingsOn}>
      {MAIN_PAGE_ROWS.map(key =>
        // The gaps are two rows of their own, under their name.
        key === 'width' || key === 'colour' ? (
          // The line of "Gaps" stands under Colour (TASK-0208).
          <SideRow key={key} name={SETTING_NAMES[key]} line={key !== 'colour'}>
            {rowControls[key]}
          </SideRow>
        ) : (
          <React.Fragment key={key}>{rowControls[key]}</React.Fragment>
        ),
      )}
    </View>
  );

  /**
   * Select all (TASK-0091): every panel a tap could select becomes the selection in one change, so the settings, the Merge
   * check and the repaint each run once. Nothing is planned, and the line that was selected is let go.
   */
  const selectAll = () => {
    if (!planReady || !canFind || drawing.current) {
      return;
    }
    clock.name('select all');
    const all = selectAllIds(planReady);
    if (all.length === 0) {
      setMessage(NO_PANEL_ON_PAGE_MESSAGE);
      return;
    }
    choose(all);
    holdLine(null);
    setMessage('');
  };
  /** Deselect all: every panel and the selected line are let go in one change. Nothing is planned. */
  const deselectAll = () => {
    clock.name('deselect all');
    choose([]);
    holdLine(null);
    setMessage('');
  };
  const anySelected = selected.length > 0 || held !== null;
  const pressLine = tapped('line button', (v: SplitDirection | null) => {
    setAdding(v);
    setMessage('');
  });
  const pressSnap = tapped('snap', setSnap);
  /** A line button: black while it waits for the pen. A press on the black one puts it down. */
  const lineTool = (direction: SplitDirection): ToolState => ({on: canPlan, chosen: canPlan && adding === direction, onPress: () => pressLine(adding === direction ? null : direction)});
  /** When each button of the toolbar can be used, when it is black, and what a tap does. */
  const tools: Record<ToolName, ToolState> = {
    stacked: lineTool('stacked'),
    sideBySide: lineTool('sideBySide'),
    grid: {on: canPlan && offered.grid, chosen: gridNow !== null, onPress: tapped('Grid button', pressGrid)},
    layout: {on: canPlan && (offered.layout || canStart), onPress: openLayouts},
    selectAll: {on: !busy && !!planReady && !!canFind && !allSelected, onPress: tapped('select all', selectAll)},
    deselectAll: {on: !busy && anySelected, onPress: tapped('deselect all', deselectAll)},
    merge: {on: canPlan && (held !== null || mergeable), onPress: tapped(held ? 'merge at a line' : 'merge', merge)},
    borderOff: {on: canPlan && offState !== 'grey', chosen: canPlan && offState === 'black', onPress: tapped('border off', borderOff)},
    snap: {on: canPlan, chosen: snap, onPress: () => pressSnap(!snap)},
    undo: {on: !busy && !spent && (store?.undo.length ?? 0) > 0, onPress: tapped('undo', undo)},
    redo: {on: !busy && !spent && (store?.redo?.length ?? 0) > 0, onPress: tapped('redo', redo)},
    clear: {on: canPlan && anyTicked && selected.length > 0 && !selected.some(isSpot), onPress: tapped('open Clear', openClear)},
    start: {on: canStart, onPress: tapped('start again', startAgain)},
  };

  /**
   * The warning of the band (TASK-0133): only what the next Draw does that the user may not expect, what cannot be taken
   * back first. It stays while Draw would still do it. While Draw runs the band shows only the progress.
   */
  const replacesBackground = drawAs === 'template' && !linesOnly && !noNewPage && canDraw;
  // Why Draw is off stands alone: what the Draw would do is said once it can be tapped.
  const warning = spent
    ? ''
    : [
        notice,
        noUndoWarning(noUndo),
        !replacesBackground ? '' : noUndo ? TEMPLATE_PAGE_REPLACED : TEMPLATE_PAGE_REPLACED_WARNING,
        oldBorderWarning(oldBorders),
      ].filter(t => t !== '').join(' ');
  /** An ordinary hint gives way to a warning or a note, which keeps the band low. */
  const hinted = (hint: string) => (warning || notes.length > 0 ? '' : hint);

  const pageLine = (() => {
    if (noLayers) {
      return layerVerdict.message ?? '';
    }
    if (message !== '' && message !== PANELS_SAID) {
      return nameNeeded && !spent ? message + ' ' + EMPTY_LAYER_NAME_MESSAGE : message;
    }
    if (!loaded) {
      return '';
    }
    if (!sources.template && !ownTicks && templateHidden(layers) && (!canFind || newPage) && !(hiddenBehind && planned > 0)) {
      return HIDDEN_TEMPLATE_MESSAGE;
    }
    if (!canFind) {
      return NOTHING_TICKED_MESSAGE;
    }
    if (templateMissing) {
      return [tpl.note, UNTICK_TEMPLATE_MESSAGE].join(' ');
    }
    const layerLine = layers && !noLayerUsed ? (layerProblem(layers, layerChoice) ?? noFreeLayerLine(layers, layerChoice)) : null;
    if (canPlan && adding) {
      // What the line will cut: the selected panels, or every panel it crosses when none is selected (TASK-0106).
      return addLineBand(selected.length, warning !== '');
    }
    // Borders waiting for Draw say what Draw does, so they stand in place of the hint: the band keeps its height, and the page
    // under it does not move (TASK-0126).
    const hint = gapsWaiting && bordersWaiting && !gapFacts.shared ? '' : SELECT_HINT_MESSAGE;
    const planLine = (plan ? plannedLine(stepCounts(plan)) : '') || (held ? (held.atEdge ? '' : LINE_SELECTED_MESSAGE) : selected.length === 0 ? hint : '');
    const name = layerTarget?.name ?? '';
    const gapLine = gapFacts.shared ? sharedLayerLine(name) : gapsWaiting ? hinted(gapsWaitingLine(name, gapFacts.missing, gapFacts.under, bordersWaiting)) : '';
    // After a tap on "Panels" the sentence about the chosen value stands in place of the hint and the plan. When Draw has
    // white or borders to lay, that line says what Draw does, so it stands alone and the band keeps its height (TASK-0130).
    const chosen = message === PANELS_SAID;
    const said = chosen && !(gapsWaiting && !gapFacts.shared) ? hinted(panelsSentence(settled)) : '';
    return [said, pictureFailed ? PICTURE_FAILED_MESSAGE : '', chosen ? '' : hinted(planLine), noSlant, gapLine, layerLine ?? '', updateLine].filter(t => t !== '').join(' ');
  })();

  /** A tap in the row "Panels": the value changes and the band says what Draw will do with it. */
  const choosePanels = (value: DrawAs) => {
    if (!drawing.current && !spent) {
      setDrawAs(value);
      setMessage(PANELS_SAID);
    }
  };
  /** Opens the page of a row under the picture, or the help. A line button that waits for the pen is put down. */
  const openPage = quick.after('open a page', (to: 'layer' | 'layers' | 'setup' | 'templates' | 'help') => {
    if (!drawing.current) {
      setAdding(null);
      setSetupMessage('');
      setSubPage(to);
    }
  });
  /** A tap on the row "Backup": the backup becomes a new note, and the band names it. */
  const restoreBackup = quick.after('copy the backup', () => {
    // One copy at a time, and none while a Draw runs.
    if (!backup || copyingBackup.current || drawing.current) {
      return;
    }
    copyingBackup.current = true;
    setAdding(null);
    setMessage(COPYING_BACKUP_TEXT);
    putBackupBack(backup).then(said => {
      setMessage(said);
      copyingBackup.current = false;
    });
  });
  const panelCount = sources.layers.length + (sources.template ? 1 : 0);

  const pickerRows: PickerRow[] = choices.map(c => ({key: choiceKey(c), label: choiceLabel(c), ticked: isTicked(sources, c)}));

  if (subPage === 'layers') {
    return (
      <View style={styles.container}>
        <TitleBar title={PANEL_LAYERS_TITLE} onBack={() => setSubPage('main')} />
        <StatusBand text={rereading && loaded && walls ? WORKING_OUT_MESSAGE : ''} lines={1} />
        <ListWindow>
          {pickerRows.map(r => (
            <SettingRow key={r.key} name={r.label} controlWidth={BOX_SIZE} onPress={tapped('tick a panel layer', () => toggleRow(r.key))}>
              <TickBox ticked={r.ticked} />
            </SettingRow>
          ))}
        </ListWindow>
      </View>
    );
  }

  if (subPage === 'setup') {
    const last = settingsStore.last();
    const thisPage: PageValues = {margins: shownMargins ?? margin, gaps, width, widthPx: pageWidthPx, colour, drawAs};
    /** An empty page with nothing planned is a new page: a value set for new pages is its value too. */
    const isNew = !!plan && ready && newPage && plan.steps.length === 0 && !busy && !spent;
    // `key` is the value of this page it stands for: one set for this page by hand stays, and one taken from here does not
    // count as set by hand.
    const setNew = <K extends SettingName>(name: K, value: SettingValue<K>, key: ValueKey, here: () => void) => {
      setSetupMessage('');
      settingsStore.changed(name, value);
      setLastShown(n => n + 1);
      if (isNew && !leaving.current && !byHand.current.has(key)) {
        here();
        byHand.current.delete(key);
      }
    };
    const differ = (v: PageValues) => JSON.stringify([v.margins.top, v.margins.left, v.margins.bottom, v.margins.right, v.gaps.sideBySide, v.gaps.stacked, v.width, v.widthPx ?? null, v.colour.penColor, v.drawAs]);
    const defaults: PageValues = {margins: DEFAULT_MARGINS, gaps: DEFAULT_GAPS, width: DEFAULT_BORDER_WIDTH, colour: DEFAULT_BORDER_COLOUR, drawAs: DEFAULT_DRAW_AS};
    /** "Reset to defaults" changes the column "New pages" only, also on an empty page. */
    const reset = () => {
      setSetupMessage('');
      settingsStore.changed('margins', DEFAULT_MARGINS);
      settingsStore.changed('gaps', DEFAULT_GAPS);
      settingsStore.changed('width', DEFAULT_BORDER_WIDTH);
      settingsStore.changed('colour', DEFAULT_BORDER_COLOUR);
      settingsStore.changed('drawAs', DEFAULT_DRAW_AS);
      setLastShown(n => n + 1);
    };
    const idle = !!plan && ready && !busy && !spent;
    const table = {
      thisPage,
      newPages: last,
      page: page?.size ?? null,
      onMargins: (v: Margins) => (leaving.current ? setMargin(v) : tapped('margins', changeMargin)(v)),
      onNewMargin: tapped('new pages margin', (side: keyof Margins, px: number) => setNew('margins', {[side]: px}, `margins.${side}`, () => changeMargin({...marginMemory, [side]: px}))),
      onNewGap: tapped('new pages gap', (way: keyof Gaps, px: number) => setNew('gaps', {[way]: px}, `gaps.${way}`, () => setGap(way, px))),
      onNewWidth: tapped('new pages width', (value: number | string) => setNew('width', borderWidthChoice(value), 'width', () => setWidth(borderWidthChoice(value)))),
      onNewColour: tapped('new pages colour', (penColor: number) => {
        const next = BORDER_COLOURS.find(c => c.penColor === penColor) ?? DEFAULT_BORDER_COLOUR;
        setNew('colour', next, 'colour', () => setColour(next));
      }),
      onNewDrawAs: tapped('new pages draw as', (value: DrawAs) => {
        newDrawAsPicked.current = true;
        setNew('drawAs', value, 'drawAs', () => setDrawAs(value));
      }),
      use: {on: idle && (plan!.steps.length > 0 || differ(thisPage) !== differ(last)), onPress: tapped('use for new pages', useForNewPages)},
      back: {on: idle && differ(thisPage) !== differ(last), onPress: tapped('use for this page', useForThisPage)},
      reset: {on: differ(last) !== differ(defaults), onPress: tapped('reset to defaults', reset)},
    };
    return (
      <View testID="page-set-up" style={styles.container}>
        <DropDownHost>
          <PageSetUp table={table} message={setupMessage} working={false} onBack={() => setSubPage('main')} />
        </DropDownHost>
      </View>
    );
  }

  if (subPage === 'templates' && page && walls && layers) {
    const device: TemplatesDevice = {
      list: () => listTemplates(templateFilesDevice),
      remove: paths => deleteTemplates(templateFilesDevice, paths),
      rename: (path, name) => renameTemplate(templateFilesDevice, path, name),
      add: path => addTemplatePage(templateFilesDevice, {filePath: page.filePath, page: page.page, size: page.size}, path),
      make: (name, ticks, preview) => {
        // The save writes the note, so a template read after it saves first.
        openSaved.current = null;
        // After a Draw the plan is in the note already.
        const toSave = !spent && planned > 0 && toDraw ? {anew: replacement(toDraw, plainElements, layers.map(l => l.layerId), false), clears: countedClears(plannedClears(plan!), page.size)} : {};
        return makeSavedTemplate(page, {name, ticks, changes: [], walls, pageLines, margin, edgeLayers: tickedIds, preview, ...toSave});
      },
    };
    return (
      <View style={styles.container}>
        <TemplatesPages
          device={device}
          layers={pickableLayers(layers)}
          startsAgain={background === 'white'}
          panelsInTemplate={tpl.state === 'ready' && tpl.map !== null && !isNewPage(tpl.map)}
          onBack={() => setSubPage('main')}
          onPageAdded={() => {
            openSaved.current = null;
            forgetPageTicks(page, {outcome: 'done', page: 'add'}, false);
            setNoteChanged(true);
          }}
        />
      </View>
    );
  }

  if (subPage === 'help') {
    return <HelpPage title={HELP_TITLE} topics={helpTopics(win.width)} onBack={() => setSubPage('main')} />;
  }

  if (subPage === 'layer') {
    return (
      <View style={styles.container}>
        <LayerPage layers={layers ?? []} pick={layerPick} onPick={setLayerPick} newName={newLayerName} onNewName={setNewLayerName} onBack={() => setSubPage('main')} />
      </View>
    );
  }

  if (subPage === 'layouts') {
    return (
      <View style={styles.container}>
        <LayoutPage
          page={page?.size ?? null}
          margins={margin}
          options={options}
          chosen={ways?.layout ?? null}
          note={layoutNoteNow()}
          onPick={tapped('layout', layout => {
            setSubPage('main');
            placeWay({kind: 'layout', layout});
          })}
          onBack={() => setSubPage('main')}
        />
      </View>
    );
  }

  /** Held sideways, the rows under the picture stand in its column, and the settings column keeps its full height. */
  const sideways = isSideways(win);
  const scrolls = win.width < SMALL_WINDOW;
  /** A Nomad held sideways: its column beside the settings is too narrow for two rows beside each other (TASK-0212). */
  const stacked = sideways && scrolls;
  const columns = mainColumns(pageWidth ?? win.width, sideways ? DIVIDED_COLUMN_GAP : undefined);
  /** What is under the band: a list on a smaller Supernote, which scrolls when it is too high, else the views as they are. */
  const Body = scrolls ? ListWindow : React.Fragment;
  const listProps = scrolls ? {place: mainPlace} : {};
  /**
   * The picture fills the width of its column, but gives up height when the rows and the room for a higher band need it;
   * on a smaller Supernote held upright it keeps its width. Sideways it takes all the height that is left: down to the
   * rows on a Manta or an A5 X, where nothing scrolls, and down to the bar "▼ More below" on a Nomad. The height is
   * rounded up, so a picture that fills the width keeps it.
   */
  const pictureRoom = sideways
    ? win.height - PICTURE_TOP - (scrolls ? MORE_BELOW_HEIGHT : SIDE_ROWS_HEIGHT)
    : scrolls
      ? Number.MAX_SAFE_INTEGER
      : win.height - PICTURE_TOP - UNDER_PICTURE_HEIGHT;
  const pictureFit = fitSize(page?.size ?? USUAL_PAGE, {width: columns.picture.width, height: pictureRoom});
  const pictureHeight = Math.ceil(pictureFit.height);
  /** How many panels are selected, in front of the page's sentence. Left out after a Draw that changed the note, whose sentences are the longest. */
  const countLine = loaded && !noLayers && !spent && !warning && notes.length === 0 ? selectionLine(selected.length) + '. ' : '';
  const reading = !loaded ? READING_PAGE_MESSAGE : page === null ? '' : READING_TEMPLATE_MESSAGE;
  const bandLine = pictureReading ? reading : loaded && rereading && walls ? WORKING_OUT_MESSAGE : [countLine + pageLine, ...notes].filter(t => t !== '').join(' ');

  const underRows = (
    <View testID="under-rows" style={sideways ? styles.columnRows : styles.underRows}>
      <PanelsRow low={sideways} value={drawAs} refused={linesOnly ? refusal : null} onChange={quick.after('draw panels in', choosePanels)} />
      <PairRow stacked={stacked}>
        <OpenRow
          low={sideways}
          half={!stacked}
          name={ROW_NAMES.layer}
          sentence={layerSentence}
          value={layerRowValue(layerPick, newLayerName, layers ?? [])}
          on={layers !== null && !noLayers && !noLayerUsed}
          onPress={() => openPage('layer')}
        />
        <OpenRow
          low={sideways}
          half={!stacked}
          name={PANEL_LAYERS_ROW}
          sentence={PANEL_LAYERS_ROW_SENTENCE}
          value={layers === null ? '' : panelCount > 1 ? panelCount + ' layers' : sourcesSummary(sources)}
          on={layers !== null}
          onPress={() => openPage('layers')}
        />
      </PairRow>
      <PairRow stacked={stacked}>
        <OpenRow
          low={sideways}
          half={!stacked}
          name={TEMPLATES_ROW}
          sentence={TEMPLATES_ROW_DESCRIPTION}
          // The save reads the page and its walls, so the row waits for the opening's reads.
          on={!busy && loaded && page !== null && walls !== null && layers !== null}
          onPress={() => openPage('templates')}
        />
        <OpenRow
          low={sideways}
          half={!stacked}
          name={BACKUP_ROW}
          sentence={backup ? backupSentence(backup) : backup === null ? BACKUP_NONE : ''}
          value={BACKUP_ACTION}
          opens={false}
          on={!!backup && !busy}
          onPress={restoreBackup}
        />
      </PairRow>
      <OpenRow low={sideways} name={PAGE_SETUP_ROW} sentence={SETUP_ROW_SENTENCE} value={marginsValue(shownMargins ?? margin)} oneLine={sideways ? !scrolls : win.width >= NARROW_WINDOW} on onPress={() => openPage('setup')} />
    </View>
  );

  return (
    <View testID="main-page" style={styles.container}>
      <DropDownHost>
        <TitleBar
          title={busy ? DRAWING_MESSAGE : SCREEN_TITLE}
          leave={{
            label: noteChanged ? CLOSE_LABEL : CANCEL_LABEL,
            on: !busy,
            onPress: () => {
              if (!drawing.current) {
                keepNumbers();
                closeScreen();
              }
            },
          }}
          action={{label: DRAW_BUTTON_LABEL, on: canDraw, onPress: quick.after('draw', drawAs === 'template' ? drawTemplate : draw)}}
        />
        {busy ? <StatusBand text={step ? step.label : DRAWING_MESSAGE} squares={drawBar()} /> : <StatusBand text={bandLine} warning={warning} onHelp={() => openPage('help')} />}
        <View testID="main-columns" style={styles.columns} onLayout={e => setPageWidth(e.nativeEvent.layout.width)}>
          <Body key={scrolls ? opened.current : 0} {...listProps}>
            <View testID="columns" style={styles.both}>
              <View testID="picture-column" style={{width: columns.picture.width}}>
                <View testID="picture-space" style={[styles.pictureSpace, {height: pictureHeight}]}>
                  <MainPagePicture
                    page={page?.size ?? null}
                    pictureUri={noPicture ? null : drawnUri ?? picture}
                    shades={selected.flatMap(shadeRects)}
                    outlines={outlines}
                    onTap={tapped('picture tap', (t: Point) => screenTap(t))}
                    onPictureShown={ok => !ok && setPictureFailed(true)}
                    line={drawnHeld && !adding ? {held: drawnHeld, slants: noSlant === '', snap, working: false, targets: heldTargets, marks: marginsKnown, point, onPoint: setPoint} : null}
                    onLine={tapped('move a line', moveLine)}
                    adding={
                      canPlan && adding && plan
                        ? {
                            at: (p: Point) => {
                              const line = lineAtPen(plan, idsRef.current, p, adding, options.gaps[adding], snap);
                              return penShown(marginsKnown ? line : {...line, marks: undefined}, plan.page.size);
                            },
                          }
                        : null
                    }
                    onPenAway={tapped('pen lifted outside the picture', () => setMessage(NO_PANEL_THERE_MESSAGE))}
                    working={false}
                    onFitted={logSizes}
                    holdsTouch={scrolls}
                    renderUnder={drawnUri || !painted ? undefined : scale => <PlannedLinesView part="under" lines={painted.lines} gone={[]} old={painted.old} scale={scale} />}
                    renderOver={
                      page
                        ? scale => (
                            <>
                              {marginsKnown && planReady ? <MarginLines margin={planReady.page.margin} page={page.size} scale={scale} /> : null}
                              <PageEdgeView page={page.size} scale={scale} />
                              <KeptOutlinesView outlines={keptOutlines} scale={scale} />
                              {drawnUri && heldPanels ? (
                                <PanelLinesView panels={heldPanels} scale={scale} />
                              ) : painted ? (
                                <PlannedLinesView part="over" lines={painted.lines} gone={[]} old={painted.old} scale={scale} />
                              ) : null}
                              <ClearLabels labels={labels} scale={scale} />
                            </>
                          )
                        : undefined
                    }
                  />
                </View>
                {sideways ? underRows : null}
              </View>
              {sideways ? <ColumnLine /> : null}
              <SettingsColumn divided={sideways}>
                <SideRow>
                  <ToolBar tools={tools} />
                </SideRow>
                {settingRows}
                <SideRow line={false}>
                  <Tools
                    on={canPlan}
                    grid={gridNow}
                    onNumbers={tapped('grid', (across: number, down: number) => placeWay({kind: 'grid', across, down}))}
                    outer={selected.length === 1 && !!selected[0].area}
                    held={adding ? null : drawnHeld}
                    point={noSlant === '' ? point : 'middle'}
                    slants={noSlant === ''}
                    onStep={tapped('nudge a line', (part: 'selected' | 'angle', by: 1 | -1) => held && moveLine(part === 'angle' ? {nudge: 'angle', about: point, by} : {nudge: noSlant !== '' || point === 'middle' ? 'across' : point, by}))}
                  />
                </SideRow>
              </SettingsColumn>
            </View>
            {sideways ? null : underRows}
            {scrolls ? <KeyboardRoom /> : null}
          </Body>
        </View>
      </DropDownHost>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: WHITE},
  // The space under the band: the picture and the column side by side, then the rows.
  columns: {flex: 1},
  // As high as the higher of the two columns, so the rows start under both. On a low window it gives up the height the rows need.
  both: {marginTop: MAIN_COLUMNS_TOP, marginLeft: MARGIN, flexShrink: 1, flexDirection: 'row'},
  // The picture's place. On a low window it gives up height with the columns.
  pictureSpace: {flexShrink: 1},
  underRows: {marginHorizontal: MARGIN, marginTop: UNDER_ROWS_TOP},
  // Sideways the rows are as wide as the picture's column.
  columnRows: {marginTop: SIDE_ROWS_GAP},
  off: {opacity: OFF_OPACITY},
  // The colour squares, with "Mixed" beside them when the selected panels differ.
  colourRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  widthBox: {width: WIDTH_DROP_WIDTH},
  mixed: {fontSize: TEXT_SIZE, color: BLACK},
});

/** The plugin's screen, moved up while the keyboard lies over the field typed in (TASK-0190). */
function App(): React.JSX.Element {
  return (
    <KeyboardLift>
      <Screens />
    </KeyboardLift>
  );
}

export default App;
