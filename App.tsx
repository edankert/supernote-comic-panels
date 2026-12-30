/**
 * Plugin screen, opened by the toolbar button "Comic Panels". There is one working page: a
 * picture of the page with its panels on the left, and one column on the right with a toolbar of icons, the settings of the
 * lines and the numbers of what is in use. Two rows over the full width stand under both: Draw on layer and Page set-up. Each
 * shows what is chosen and opens a page. The black title bar has Cancel at the left and Draw at the right, and the band under
 * it holds every message, which also says how many panels are selected. Nothing on the page moves when another tool is used.
 *
 * A tap on a panel selects it, and a second tap unselects it; a tap on a line selects the line. Every press plans a change
 * that exists only in the plugin until Draw, and the picture shows every planned line at once. Draw is the only control that
 * changes the note. Page set-up opens a page with the values of this page and of new pages, Panel layers and, with "Template", the row Page. The row "Draw panels in" says what Draw makes: with
 * "Layer" it draws the planned lines and closes the plugin; with "Template" it draws them and then makes the
 * page's panels its template (FEAT-0007), with the choice of the row Page on Page set-up, and stays open to say what it did. Cancel
 * leaves the note as it was. The round "?" at the right end of the band opens the help page.
 * @format
 */

import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Keyboard, StyleSheet, Text, View, unstable_batchedUpdates, useWindowDimensions, type GestureResponderEvent} from 'react-native';
import {PluginManager} from 'sn-plugin-lib';
import {BUTTON_COMIC_PANELS, BUTTON_PANEL} from './src/buttons';
import {clearLayers, countClear, sortPage, suggestedTicks, type Item} from './src/clear';
import {ClearPage, type ClearRequest, type PanelContents} from './src/ClearPage';
import {ColourSquares} from './src/ColourSquares';
import {DropDown, DropDownHost} from './src/DropDown';
import {
  clearLabels,
  planCounts,
  plannedClears,
  plannedLines,
  slantedWhites,
  isNewPage,
  removedPageLines,
  keepsSides,
  type SelectedPanel,
  ownLinesNow,
} from './src/edits';
import {fitSize, type Point, type Size} from './src/geometry';
import {DEFAULT_GAPS, DEFAULT_MARGINS, type Gaps, type LayoutId, type Margins, type SplitDirection} from './src/layouts';
import {GapsRow, type OnGap} from './src/GapsRow';
import {commitTypedNumber} from './src/NumberField';
import {GAP_NAMES, MARGIN_NAMES, WIDTH_NAME, columnValues, hasBorderLines, nearestWidth, numbersAtOpening, pageShows, takeFromPage, takenSources, type ColumnValues, type Shows, type Taken, type ValueKey} from './src/pageNumbers';
import type {PageValues} from './src/PageTable';
import {useQuickPick} from './src/quickPick';
import {HelpPage} from './src/HelpPage';
import {helpTopics} from './src/helpTopics';
import {LayerPage} from './src/LayerPage';
import {KeyboardRoom} from './src/KeyboardRoom';
import {LayoutPage} from './src/LayoutPage';
import {BAND_HEIGHT, BAND_LINE, BAR_HEIGHT, BLACK, BOX_SIZE, MARGIN, OFF_OPACITY, StatusBand, TEXT_SIZE, TickBox, WHITE} from './src/Look';
import {
  LAYER_ROW_OFF_SENTENCE,
  LAYER_ROW_SENTENCE,
  MAIN_COLUMNS_TOP,
  NARROW_WINDOW,
  OPEN_ROW_HEIGHT,
  OpenRow,
  SETTING_DROP_WIDTH,
  SETTING_NAMES,
  SETUP_ROW_SENTENCE,
  SMALL_WINDOW,
  SettingsColumn,
  SideRow,
  mainColumns,
  marginsValue,
} from './src/MainLayout';
import {MainPagePicture} from './src/MainPagePicture';
import {keepSnap, snapIsOn} from './src/LineGrips';
import {createSettingsStore, settingsText, type SettingName, type SettingValue} from './src/settings';
import {lineAtPen, penShown, warmLinePreview} from './src/lineAtPen';
import {PageSetUp} from './src/PageSetUp';
import {ListWindow, SettingRow, TitleBar, type PickerRow} from './src/PanelPicker';
import {
  ACROSS_DEFAULT,
  addLineBand,
  BORDER_COLOURS,
  CANCEL_LABEL,
  CLOSE_LABEL,
  hasOwnPanels,
  noUndoWarning,
  oldBorderWarning,
  TEMPLATE_PAGE_ADDED,
  TEMPLATES_ROW,
  TEMPLATES_ROW_DESCRIPTION,
  TEMPLATE_PAGE_WARNING,
  userBorderStrokes,
  DEFAULT_BORDER_COLOUR,
  DEFAULT_BORDER_WIDTH,
  DRAWING_MESSAGE,
  DRAW_BUTTON_LABEL,
  EMPTY_LAYER_NAME_MESSAGE,
  HELP_TITLE,
  LINE_REACH_PX,
  LINE_SELECTED_MESSAGE,
  LOG_PREFIX,
  MAIN_PAGE_ROWS,
  MIXED_LABEL,
  nearestWidthLine,
  takenMessage,
  ownWidthLine,
  NOTHING_TICKED_MESSAGE,
  HIDDEN_TEMPLATE_MESSAGE,
  templateHidden,
  NO_PICK,
  NO_PANEL_ON_PAGE_MESSAGE,
  NO_PANEL_THERE_MESSAGE,
  OUTER_LINE_MESSAGE,
  PAGE_SETUP_ROW,
  PANEL_LAYERS_TITLE,
  PANEL_SEARCH_MESSAGE,
  PICTURE_FAILED_MESSAGE,
  READING_PAGE_MESSAGE,
  SAME_AS_TEMPLATE,
  READING_TEMPLATE_MESSAGE,
  ROW_NAMES,
  SCREEN_TITLE,
  SELECT_HINT_MESSAGE,
  SLANTED_SPOT_MESSAGE,
  STROKES_UNREADABLE_MESSAGE,
  UNTICK_TEMPLATE_MESSAGE,
  WORKING_OUT_MESSAGE,
  afterDrawPlanMessage,
  borderWidthChoice,
  borderWidthRow,
  defaultLayerChoice,
  drawShare,
  everyOwnLine,
  borderLineLayers,
  userBorderLines,
  firstTicks,
  newPageLine,
  outlinesLine,
  whileWaitingLine,
  withOwnLayers,
  holdMs,
  isNoteFile,
  layoutBandLine,
  freshLayerName,
  layerChoiceOf,
  layerRowValue,
  editPreviewLogLine,
  mergeLogLine,
  layerProblem,
  layersVerdict,
  lineSnappedLine,
  mainPageSizeLine,
  noFreeLayerLine,
  openReadLine,
  OPEN_STARTED_LINE,
  plannedLine,
  progressBar,
  replayLine,
  resolveLayerChoice,
  selectionLine,
  splitPreviewLogLine,
  splitRefusedLine,
  templateFallbackLine,
  pageLinesFor,
  usableLine,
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
  isGapLine,
  sharedLayerLine,
} from './src/plan';
import {NO_GAP_STATE, NO_OLD_BORDERS, coverWork, foreseenNoUndo, gapState, isAtBottom, isOwnLayer, layerPlaceSentence, sightOf} from './src/drawWhite';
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
import {
  addLine,
  addRequest,
  borderWorkLine,
  changeLine,
  changeSetting,
  countedChanges,
  emptyPlan,
  heldLine,
  heldSnapTargets,
  heldLineAt,
  keptSelection,
  planChanges,
  emptyAreaOf,
  canMergeIn,
  measureOneMore,
  outlinesKept,
  outlinesOf,
  pageIsNew,
  wholeLine,
  wholeLineKnown,
  layoutInPlace,
  pressWay,
  replaceWithLayout,
  selectionOf,
  tapIsKnown,
  toggleAt,
  selectionAfter,
  settingsShown,
  startsAgain,
  stepsWorkedOut,
  pressed,
  removeHeld,
  borderOffDraft,
  borderOffShown,
  keptOutlinesShown,
  shapesToMark,
  whitePanels,
  planPanels,
  everySideKnown,
  borderSides,
  isOuterBorder,
  redoPress,
  undoPress,
  waysOffered,
  waysShown,
  whyNoLineAt,
  whyNoSlant,
  withPage,
  type Attempt,
  type HeldRef,
  type LineAsk,
  type Plan,
  type PlanPage,
  type PlanStore,
  type PlanView,
  type RequestDraft,
  type SelectionAttempt,
  type SettingChange,
} from './src/requests';
import {readShapeMark, type Marked} from './src/shapeMark';
import type {InkPixels} from './src/inkPixels';
import {selectAllPoints} from './src/selectAll';
import {reportPartsTo, tapClock, timePart, type TapClock} from './src/tapClock';
import {stepWallsCounts} from './src/stepWalls';
import {cutFallbacks} from './src/cutOutlines';
import {cellLookups, outlineCounts, wallsAfterPress} from './src/shapes';
import {ClearLabels, EmptyAreaView, KeptOutlinesView, PageEdgeView, PlannedLinesView} from './src/PlannedLines';
import {PANELS_ROW_HEIGHT, PanelsRow} from './src/PanelsRow';
import {TemplatesPages, type TemplatesDevice} from './src/TemplatesPages';
import {addTemplatePage, deleteTemplates, listTemplates, renameTemplate} from './src/templates-run';
import {ToolBar, type ToolState} from './src/ToolBar';
import {Tools} from './src/Tools';
import type {ToolName} from './src/toolIcons';
import {
  HIDDEN_TEMPLATE_REFUSAL,
  hiddenTemplateRefused,
  CANNOT_UNDO_MESSAGE,
  LINES_ONLY_MESSAGE,
  CHECKING_UPDATE_MESSAGE,
  DEFAULT_DRAW_AS,
  DEFAULT_PAGE,
  NO_TEMPLATE_MADE_MESSAGE,
  cleanTemplateName,
  hasTemplateLines,
  makesNoTemplate,
  noTemplateLine,
  panelsSentence,
  pictureBackground,
  settleTemplateChoices,
  templateDrawLine,
  templateLayers,
  templateLeftNote,
  templateMayFollow,
  templateAddsNothing,
  templateNotes,
  thinBorderCount,
  thinPlannedCount,
  updateBlockers,
  updateRefusal,
  bandRefusal,
  DRAW_ERROR_TEXT,
  KEY_WORDS_CHANGED_TEXT,
  NOTHING_CHANGED_TEXT,
  PART_DONE_TEXT,
  REMOVE_OLD_PAGE_AFTER_UPDATE,
  TEMPLATE_PAGE_REPLACED,
  TEMPLATE_PAGE_REPLACED_WARNING,
  UNFINISHED_CLOSE,
  DRAW_UNDER_WAY_TEXT,
  unfinishedRunText,
  UNFINISHED_OPEN_AGAIN,
  drawUnfinished,
  keyWordsWarning,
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
  readKeyWordCount,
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
/** How long the screen waits for `closePluginView` before it goes on. */
const CLOSE_WAIT_MS = 5000;
/** How long the count of key words may take before Draw, and the whole drawing of the lines. */
const KEY_WORDS_WAIT_MS = 30_000;
const DRAW_WAIT_MS = 300_000;

/** The value, or a rejection with `else` when none came in `ms`. */
function within<T>(ms: number, work: Promise<T>, otherwise: () => Error): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([work, new Promise<never>((_, no) => (timer = setTimeout(() => no(otherwise()), ms)))]).finally(() => clearTimeout(timer));
}
/**
 * Drops the ticks kept for pages a template run changed. A page updated with its new template opens with the template
 * ticked again. When a page was added, the pages after it have other numbers; so they do after an update that keeps the old
 * page (`oldPageNumber`, TASK-0112), and that page keeps its ticks.
 */
function forgetPageTicks(p: PageInfo, made: {outcome: string; page: PageChoice; oldPageNumber?: number | null}, noteUnchanged: boolean): void {
  if (made.page === 'none' || noteUnchanged) {
    return;
  }
  if (made.page === 'update' && made.outcome === 'done' && typeof made.oldPageNumber !== 'number') {
    pageTicks.delete(pageKey(p));
    return;
  }
  for (const [key, kept] of pageTicks) {
    if (kept.page.filePath === p.filePath && kept.page.page > p.page) {
      pageTicks.delete(key);
    }
  }
}
/** What "Panels" under the picture is set to is kept like the settings above. Page starts on Update this page at each opening. */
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
 * A working-out that took less than this, in ms on the device's clock, lets the next one run at once with no "Working it
 * out…" drawn first (TASK-0085): on the e-ink screen that extra render costs about 150 ms, more than a second's wait is
 * worth telling.
 */
const QUICK_WORK_MS = 1000;

/**
 * The page on the screen. ‹ goes back to the main page from Clear drawing, the layouts, Layer, the help and Page set-up, and to Page set-up
 * from the Panel layers, which open from there.
 */
type SubPage = 'main' | 'clear' | 'layouts' | 'layer' | 'setup' | 'layers' | 'templates' | 'help';
/** The steps a Draw on the main page does not take, so the progress bar leaves them out. */
const DRAW_SKIPPED: DrawStage[] = ['template', 'strokes', 'panel'];

const NO_TEMPLATE: TemplateState = {state: 'off', map: null, pixels: null, note: null};
/** The template's walls in 4 px cells, and its ink pixel by pixel (`pixels`), which puts merge lines on a border's own pixels. */
type TemplateState = {state: 'off' | 'reading' | 'ready'; map: CellGrid | null; pixels: InkPixels | null; note: string | null};
const NO_SOURCES: PanelSources = {template: false, layers: []};
/**
 * What the page holds for the question whether "Update this page" is offered: its items with the counts of each pen
 * stroke, and its key words. Read once per opening, only with Draw as Template; `items` null when the read failed.
 */
type TemplateFacts = {state: 'off' | 'reading' | 'ready'; items: TemplateElement[] | null; keyWords: number; templateName?: string | null};
const NO_FACTS: TemplateFacts = {state: 'off', items: null, keyWords: 0};
const HIDDEN = {layerIds: [], names: []};

/**
 * The Clear page that is open: the selected panels, what the page holds in each (null while it is read), the sentence when
 * the read failed, and the choices made on the page.
 */
type ClearEdit = {panels: SelectedPanel[]; analyses: PanelContents[] | null; error: string; ticked: number[]; across: AcrossChoice};

/** True when a Draw changed the note: the lines went in, or something was taken away before the lines were refused. */
function drawChangedNote(report: DrawPlanReport): boolean {
  return report.outcome === 'drawn' || (report.outcome === 'not-drawn' && (report.removed > 0 || report.oldRemoved > 0));
}

/** What a working-out did, for its log line: how many requests the plan has, and the first one worked out. */
type Worked = Pick<Attempt, 'requests' | 'from'>;

/** True when the same layers and the template are ticked, in any order. */
function sameTicks(a: PanelSources, b: PanelSources): boolean {
  return a.template === b.template && a.layers.length === b.layers.length && a.layers.every(l => b.layers.some(m => m.layerId === l.layerId));
}

/** The lines a press planned: how many are black and white, and how many old lines it takes away. No lines when it was refused. */
function lastChange(done: Attempt | null) {
  const change = done?.plan?.steps[done.plan.steps.length - 1].changes[0];
  return change && change.kind !== 'clear' ? change : null;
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
/** The title bar, the band with its two lines, and the space under it, where the picture starts. */
const PICTURE_TOP = BAR_HEIGHT + BAND_HEIGHT + MAIN_COLUMNS_TOP;
/** What the window keeps under the picture: the rows, and three more lines for warnings and messages in the band (TASK-0154). */
const UNDER_PICTURE_HEIGHT = ROWS_HEIGHT + 3 * BAND_LINE;

function App(): React.JSX.Element {
  /** When this render started: the values worked out until the page is returned count for the tap's log line. */
  const renderStart = Date.now();
  const [subPage, setSubPage] = useState<SubPage>('main');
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
  /** The Gaps value now, which the sides of an empty place between panels follow (spots.ts). */
  const spotGapsRef = useRef(gaps);
  spotGapsRef.current = gaps;
  const untickedRef = useRef<Point[]>([]);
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
  const [measured, setMeasured] = useState<{plan: Plan; taken: Taken} | null>(null);
  const measuredPlan = useRef<Plan | null>(null);
  /** True once this opening's page has given its numbers (TASK-0163). */
  const measuredOnce = useRef(false);
  /** True while the numbers wait for an area the user selected. */
  const numbersWait = useRef(false);
  /** Counts the readings of the settings file, which can end after the page was opened. */
  const [settingsRead, setSettingsRead] = useState(0);
  /** What the values were last worked out from, so that each is taken once. */
  const appliedFrom = useRef<{source: unknown; read: number} | null>(null);
  const settingsLogged = useRef('');
  /** The selection a new page opened with by itself, which the user has not chosen. */
  const autoPoints = useRef<Point[] | null>(null);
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
  /** The margins the plan reads. Those measured on a page with panels change what it reads without building it again. */
  const marginRef = useRef(margin);
  marginRef.current = margin;
  const [builtMargin, setBuiltMargin] = useState(margin);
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
    setBuiltMargin(marginMemory);
  };

  // ---- Draw as Template ----------------------------------------------------------------------------------------------
  /** "Draw panels in": "Template" makes the page's panels its template after the lines go in; "Layer" only draws them. */
  const [drawAs, setDrawAsState] = useState<DrawAs>(drawAsMemory);
  const setDrawAs = (v: DrawAs) => {
    drawAsMemory = v;
    byHand.current.add('drawAs');
    setDrawAsState(v);
  };
  const [pageChoice, setPageChoice] = useState<PageChoice>(DEFAULT_PAGE);
  const [facts, setFacts] = useState<TemplateFacts>(NO_FACTS);

  // ---- What the opening reads ----------------------------------------------------------------------------------------
  /** The page's elements, read once per opening; the walls for any ticks are worked out from them. */
  const [elements, setElements] = useState<ReadElement[] | null>(null);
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
    clockRef.current = tapClock(Date.now, logLine, cellLookups, () => stepWallsCounts().whole, () => cutFallbacks().total, () => wallsAfterPress().total);
    const made = clockRef.current;
    reportPartsTo((name, ms) => made.part(name, ms));
  }
  const clock = clockRef.current;

  // ---- The selection and the planned changes ------------------------------------------------------------------------
  /** The selected panels, kept as the page points of the taps that selected them. */
  const [points, setPointsState] = useState<Point[]>([]);
  const pointsRef = useRef<Point[]>([]);
  const choosePoints = (v: Point[]) => {
    pointsRef.current = v;
    setPointsState(v);
  };
  /**
   * What was asked, one request per press that planned something: a split, a merge, or the clears of one visit to the Clear
   * page, with the changes worked out from it (requests.ts). Undo takes back one press. Null until the first.
   */
  const [store, setStoreState] = useState<PlanStore | null>(null);
  const storeRef = useRef<PlanStore | null>(null);
  const chooseStore = (v: PlanStore | null) => {
    storeRef.current = v;
    setStoreState(v);
  };
  /** The selected line, by its name in the plan: a planned one, or a border that is on the page (TASK-0064). */
  const [lineRef, setLineRefState] = useState<HeldRef | null>(null);
  const lineNow = useRef<HeldRef | null>(null);
  const holdLine = (v: HeldRef | null) => {
    lineNow.current = v;
    setLineRefState(v);
  };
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
  /** A change of the margins that waits for "Working it out…" to be drawn; "Use for new pages" takes it first. */
  const waitingMargins = useRef<Margins | null>(null);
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
    numbersWait.current = false;
    measuredPlan.current = null;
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
    setBuiltMargin(marginMemory);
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
  /** True while the panel under a tap is looked for; the main page then says so. */
  const [searching, setSearching] = useState(false);
  /** True while the plan is worked out again after a change of ticks or margins; the page then says so. */
  const [working, setWorking] = useState(false);
  /**
   * The panel search now, or the plan being worked out (`plan` true): `running` while it waits for the screen or runs, and
   * `last`, the touch times (ms, the clock of the touch events) from the tap that started the last one to its end.
   */
  const search = useRef<{running: boolean; plan: boolean; last: {from: number; to: number} | null}>({running: false, plan: false, last: null});
  /** The last touch on the screen: its touch time, and when it came in on the clock of `Date.now`. */
  const lastTouch = useRef<{time: number; at: number} | null>(null);
  /** The working-out that is on its way to the screen: the touch that asked for it and when it started. */
  const work = useRef<{touch: {time: number; at: number} | null; start: number; done: Worked | null | void} | null>(null);
  /** How long the last working-out took, in ms: under QUICK_WORK_MS the next one runs at once (`workThen`). */
  const lastWorkMs = useRef(0);
  /** True when no panel search and no working-out of the plan waits for the screen or runs. */
  const idle = () => !search.current.running;
  /** How deep `timePlan` runs now: only the outermost run is counted, so a request inside a working-out counts once. */
  const planDepth = useRef(0);
  /** Runs work that works the plan out, and counts its time and the requests it worked out for the tap's log line. */
  const timePlan = <T,>(run: () => T): T => {
    const t0 = Date.now();
    const steps = stepsWorkedOut();
    planDepth.current++;
    try {
      return run();
    } finally {
      if (--planDepth.current === 0) {
        clock.planned(Date.now() - t0, stepsWorkedOut() - steps);
      }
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
        setTimeout(() => clock.quiet(idle()), 0);
      }
    };
  /** The gap pick of this render, and what takes a waiting one as this page's gap, unplanned, when its plan goes (TASK-0162). */
  const gapPick = useRef<OnGap>(() => {});
  const gapKeep = useRef<OnGap>(() => {});
  /** True while the screen closes or opens anew: nothing is planned, and only a number under "New pages" is still written. */
  const leaving = useRef(false);
  const quick = useQuickPick<keyof Gaps>((way, px) => gapPick.current(way, px), () => search.current.running, working, (way, px) => gapKeep.current(way, px));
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
    openStart.current = Date.now();
    openShown.current = null;
    openSaved.current = null;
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
      setFacts(NO_FACTS);
      setPageChoice(DEFAULT_PAGE);
      setMessage('');
      setSpent(false);
      setNotice('');
      setNoteChanged(false);
      setPage(null);
      setLayers(null);
      setElements(null);
      setLoaded(false);
      setPicture(null);
      setPictureFailed(false);
      setTpl(NO_TEMPLATE);
      setSightInk(null);
      setSources(NO_SOURCES);
      setLinesUnchecked(false);
      setOpenedOwn(false);
      choosePoints([]);
      chooseStore(null);
      holdLine(null);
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
      if (!drawUnderWay) {
        // A Draw that never ended, for instance because the plugin was stopped: said once, and not waited for.
        Promise.resolve()
          .then(() => takeUnfinishedRun(p))
          .then(first => first !== null && !stale() && setNotice([unfinishedRunText(first), keptWords].filter(Boolean).join(' ')))
          .catch(() => {});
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
      if (stale()) {
        return;
      }
      unstable_batchedUpdates(() => {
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
    if (!page || !sources.template || tpl.state !== 'off') {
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
  }, [page, sources.template, tpl.state]);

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
  /** The page the plan is worked out on. Other ticks or margins give another one. */
  /** The shapes of panels without a border that the page's mark holds (`src/shapeMark.ts`). */
  const markShapes = useMemo(() => (elements && page ? (readShapeMark(elements.map(e => e.el as Marked), page.size)?.shapes ?? []) : []), [elements, page]);

  const planPage = useMemo((): PlanPage | null => {
    if (!walls || !page) {
      return null;
    }
    const count: PlanPage['countClear'] = (region, layerIds, across) => (pageItems.current ? countClear(pageItems.current, region, layerIds, across, tickedIds) : null);
    return {walls, lines: pageLines, ink, size: page.size, get margin() { return marginRef.current; }, countClear: count, planOn: 'outlines', spotGaps: () => spotGapsRef.current, shapes: markShapes};
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the margins are read through a ref, rebuilt for a set one
  }, [walls, page, pageLines, ink, builtMargin, tickedIds, markShapes]);
  /** The plan on the page as it is ticked now, also after an Undo; as it was last while the page has no walls. */
  const plan = useMemo(() => (planPage ? withPage(store?.plan ?? emptyPlan(planPage), planPage) : store?.plan ?? null), [store, planPage]);
  const changes = useMemo(() => (plan ? planChanges(plan) : []), [plan]);
  /** After Start again the ticks are this page's own. */
  const ownTicks = openedOwn || startsAgain(plan);
  /** Panels can be looked for: something is ticked, or Start again was pressed, and then the planned lines may be the only walls. */
  const canFind = anyTicked || ownTicks;
  /** The walls with the planned lines on top, less the lines a change takes away: every tap and every plan finds its panels on these. */
  /**
   * The plan once its page is read, else null: every tap and every value shown waits for it. Its walls are not built here:
   * a plan whose last press was worked out on panel outlines answers from them (FEAT-0011), and the others build their
   * walls at the first question that needs them.
   */
  const planReady = useMemo(() => (planPage && plan ? plan : null), [planPage, plan]);
  /** Whether the page is new: no closed panel on the ticked layers. Worked out here first, so the log has the whole time it took. */
  const newPage = useMemo(() => {
    if (!planReady || !plan || !canFind) {
      return false;
    }
    const t0 = Date.now();
    const answer = pageIsNew(plan);
    console.log(newPageLine(answer, Date.now() - t0));
    return answer;
  }, [planReady, plan, canFind]);
  const lines = useMemo(() => plannedLines(changes), [changes]);
  const gone = useMemo(() => removedPageLines(changes), [changes]);
  const labels = useMemo(() => (walls && page ? timePart('clear', () => clearLabels(walls, page.size, margin, changes, pageLines)) : []), [walls, page, margin, changes, pageLines]);
  const selection = useMemo(
    () => (planReady && plan && page && canFind ? timePart('select', () => selectionOf(plan, points)) : null),
    // The sides of an empty place follow the Gaps value, which the plan reads through a ref (spotGapsRef).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [planReady, plan, page, canFind, points, gaps],
  );
  const selected = useMemo(() => selection?.panels ?? [], [selection]);
  /** The page inside the margins, shown dashed, when a tap there would select the page as one panel (TASK-0027). */
  const emptyArea = useMemo(() => (planReady && plan && page && newPage ? emptyAreaOf(plan) : null), [planReady, plan, page, newPage]);
  /**
   * True when every panel Select all would select is selected. It is worked out only while a panel is selected, from the kept
   * outlines that Select all reads too (cached per plan), so the opening measures no panel for it.
   */
  const allSelected = useMemo(
    // Select all leaves empty places out (TASK-0108), so a selected one does not count.
    () => selected.length > 0 && !!plan && !!planReady && !!canFind && selected.filter(p => !p.spot).length >= selectAllPoints(plan, emptyArea).length,
    [selected, plan, planReady, canFind, emptyArea],
  );
  const pictureReading = !loaded || (page !== null && sources.template && tpl.state !== 'ready');

  /**
   * After a change of Panel layers, of the margin or of the plan, a selected panel whose point lies in no panel leaves the
   * selection, and two points in one panel count once. With nothing ticked nothing stays selected, except after Start again.
   */
  useEffect(() => {
    if (!planReady) {
      return;
    }
    if (!canFind) {
      if (pointsRef.current.length > 0) {
        choosePoints([]);
      }
      return;
    }
    if (!selection) {
      return;
    }
    // A panel that a tick or a margin took away leaves the selection; the empty place it left does not take its choice over.
    const lost = untickedRef.current;
    untickedRef.current = [];
    const kept = selection.panels.filter(p => !(p.spot && lost.some(q => q.x === p.point.x && q.y === p.point.y)));
    if (kept.length !== pointsRef.current.length) {
      choosePoints(kept.map(p => p.point));
    }
  }, [planReady, canFind, selection]);
  /** Keeps the selected panels that have a border, before a tick or a margin changes what is a panel. */
  const noteSelected = () => {
    untickedRef.current = selected.filter(p => !p.spot).map(p => p.point);
  };

  const logTap = (t: Point, outcome: string) => {
    console.log(LOG_PREFIX + ' tap at ' + Math.round(t.x) + ',' + Math.round(t.y) + ': ' + outcome);
  };

  /**
   * The first walls of an opening: a new page opens with the area inside the margins selected as one panel, and taps queued
   * before that are dropped, because one of them would unselect it. On any other page the queued taps are applied.
   */
  useEffect(() => {
    if (!planReady || !plan || !page || !canFind) {
      return;
    }
    const first = !started.current;
    started.current = true;
    const taps = queued.current;
    queued.current = [];
    if (first && emptyArea) {
      taps.forEach(t => logTap(t, 'queued, dropped: a new page opens selected'));
      autoPoints.current = [{x: (emptyArea.left + emptyArea.right) / 2, y: (emptyArea.top + emptyArea.bottom) / 2}];
      choosePoints(autoPoints.current);
      return;
    }
    if (taps.length === 0) {
      return;
    }
    let cur = pointsRef.current;
    let note = '';
    for (const t of taps) {
      const r = toggleAt(plan, cur, t);
      cur = r.points;
      note = r.outcome === 'added' || r.outcome === 'removed' ? '' : r.outcome === 'slanted-spot' ? SLANTED_SPOT_MESSAGE : NO_PANEL_THERE_MESSAGE;
      logTap(t, 'queued, ' + r.outcome);
    }
    choosePoints(cur);
    setMessage(note);
    // Only new walls let the queued taps be answered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planReady]);

  /**
   * One tap. With a line button black it places the line. On a line, planned or on the page, it selects that line. Else it
   * selects the panel under it, or unselects it when it is selected (`toggleAt` in requests.ts), and no line is selected
   * any more. A tap on neither changes nothing. No page opens.
   */
  const onTap = (t: Point) => {
    if (!planReady || !plan || !page) {
      if (pictureReading) {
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
    // A page with no closed panel has no line to select, and no search is needed there.
    const lined = canPlan && plan && !newPage ? plan : null;
    const line = lined && heldLineAt(lined, t, LINE_REACH_PX, pointsRef.current);
    if (line) {
      holdLine(line.ref);
      setMessage('');
      logTap(t, 'line selected');
      clock.name('at' in line.ref ? 'select a border' : 'select a planned line');
      return;
    }
    const r = toggleAt(plan, pointsRef.current, t);
    const hit = r.outcome === 'added' || r.outcome === 'removed';
    clock.name(r.outcome === 'added' ? 'select a panel' : r.outcome === 'removed' ? 'unselect a panel' : 'tap in no panel');
    if (hit) {
      choosePoints(r.points);
      holdLine(null);
    }
    setMessage(hit ? '' : (lined && whyNoLineAt(lined, t, LINE_REACH_PX)) || (r.outcome === 'slanted-spot' ? SLANTED_SPOT_MESSAGE : NO_PANEL_THERE_MESSAGE));
    logTap(t, r.outcome);
  };
  /**
   * A tap on the picture. A tap made while a panel search runs neither selects nor unselects. The search blocks the
   * JavaScript thread, so such a tap waits in a queue and arrives only after the search has ended: it is known by its touch
   * time, which falls inside the last search. A tap that arrives while the search waits for the screen is ignored too, and
   * so is a tap during Draw. A tap that needs no search is answered at once: on a panel found before with nothing new near it, on a new page, and
   * one that places a line, which has a sentence of its own; otherwise "Looking for the panel…" is shown and drawn
   * before the search starts.
   */
  const screenTap = (t: Point, time?: number) => {
    const sr = search.current;
    const last = sr.last;
    if (drawing.current || sr.running || (time !== undefined && last !== null && time >= last.from && time <= last.to)) {
      logTap(t, 'ignored, made during a panel search or a draw');
      clock.name('tap ignored');
      return;
    }
    if (!planReady || !plan || !canFind || newPage || (canPlan && adding) || tapIsKnown(plan, t, LINE_REACH_PX)) {
      onTap(t);
      return;
    }
    const run = opened.current;
    sr.running = true;
    sr.plan = false;
    const t0 = Date.now();
    setSearching(true);
    // One frame for the sentence to be drawn, then the search.
    requestAnimationFrame(() =>
      setTimeout(() => {
        try {
          // A search for a page that has opened again since is dropped.
          if (run === opened.current) {
            onTap(t);
          }
        } finally {
          sr.running = false;
          sr.last = time === undefined ? null : {from: time, to: time + (Date.now() - t0)};
          setSearching(false);
        }
      }, 0),
    );
  };

  /**
   * Runs a change that builds the walls again under the planned lines: other ticks, other margins, or a planned line that
   * moves. With lines planned this can take long and freezes the page, so "Working it out…" is shown and drawn first, as `screenTap` does for a panel
   * search, and every touch made meanwhile is ignored (`dropTouch`). With nothing planned it runs at once, unless `show` is true. `run` may give the
   * requests it worked out, for the log line; null when it worked out none. The answer is false when the change was dropped.
   */
  const workThen = (run: () => Worked | null | void, show = false): boolean => {
    const sr = search.current;
    if (drawing.current) {
      return false;
    }
    if (!show && !storeRef.current?.plan.steps.length) {
      timePlan(run);
      return true;
    }
    if (sr.running) {
      return false;
    }
    const opening = opened.current;
    const touch = lastTouch.current;
    sr.running = true;
    sr.plan = true;
    if (show && lastWorkMs.current < QUICK_WORK_MS) {
      // A press on a line (added, moved or taken off) when the last working-out was quick: this one runs at once, in one
      // render with its answer, and "Working it out…" is not drawn first (TASK-0085). On the e-ink screen that render costs
      // more than the sentence is worth.
      const now: NonNullable<typeof work.current> = {touch, start: Date.now(), done: undefined};
      unstable_batchedUpdates(() => {
        now.done = timePlan(run);
      });
      lastWorkMs.current = Date.now() - now.start;
      workEnded(now);
      return true;
    }
    setWorking(true);
    requestAnimationFrame(() =>
      setTimeout(() => {
        const now: NonNullable<typeof work.current> = {touch, start: Date.now(), done: undefined};
        work.current = now;
        // One render for all of it: outside a press React would render, and build the walls, after each change of a state.
        unstable_batchedUpdates(() => {
          if (opening === opened.current) {
            now.done = timePlan(run);
          }
          setWorking(false);
        });
        lastWorkMs.current = Date.now() - now.start;
      }, 0),
    );
    return true;
  };
  /** The end of a working-out: the walls are built while the page renders, so its time is known only once that is done. */
  useLayoutEffect(() => {
    const w = work.current;
    if (working || !w) {
      return;
    }
    work.current = null;
    workEnded(w);
  }, [working]);
  /** What a working-out leaves when it ends: touches made meanwhile are ignored, and the log line of the requests. */
  function workEnded(w: NonNullable<typeof work.current>) {
    const now = Date.now();
    search.current.running = false;
    search.current.last = w.touch && {from: w.touch.time, to: w.touch.time + (now - w.touch.at)};
    const {requests, from} = w.done ?? {requests: storeRef.current?.plan.steps.length ?? 0, from: 1};
    if (requests > 0 && w.done !== null) {
      console.log(replayLine(requests, from, now - w.start));
    }
  }
  /** After each render that reached the screen: the tap's log line is written once no work for it is left. */
  useLayoutEffect(() => {
    clock.committed(idle());
  });
  /**
   * Asked for every touch before any control gets it. True, and the touch does nothing, when it was made while the plan was
   * worked out: such a touch waits in a queue and arrives only afterwards, so it is known by its touch time.
   */
  const dropTouch = (e: GestureResponderEvent): boolean => {
    const time = e.nativeEvent.timestamp;
    const {running, plan: ofPlan, last} = search.current;
    if (ofPlan && (running || (last !== null && time >= last.from && time <= last.to))) {
      console.log(LOG_PREFIX + ' touch ignored, made while the plan was worked out');
      return true;
    }
    lastTouch.current = {time, at: Date.now()};
    return false;
  };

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
    workThen(() => {
      noteSelected();
      if (ownTicks && page) {
        pageTicks.set(pageKey(page), {page, ticks: next});
      } else {
        sourcesMemory = c.kind === 'template' ? next : keepingHidden(next);
      }
      setSources(next);
      setMessage('');
      // A tick put on also ticks the layers of the user's lines that split a panel; unticking adds nothing (TASK-0128).
      if (c.kind === 'template' ? next.template : next.layers.some(l => l.layerId === c.layerId)) {
        setLinesUnchecked(true);
      }
    });
  };
  const changeMargin = (v: Margins) => {
    setSetupMessage('');
    waitingMargins.current = v;
    const taken = workThen(() => {
      // Not when "Use for new pages" has taken it already.
      if (waitingMargins.current === v) {
        waitingMargins.current = null;
        noteSelected();
        setMargin(v);
      }
    });
    if (!taken) {
      waitingMargins.current = null;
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
    // A margin typed or stepped just before this tap counts first, also while its planning waits.
    const waiting = waitingMargins.current;
    if (waiting) {
      waitingMargins.current = null;
      noteSelected();
      setMargin(waiting);
    }
    const last = settingsStore.last();
    const taken = takeFromPage(plan, {margins: last.margins, gaps: last.gaps});
    // "Layer" or "Template" is copied as the column shows it, so the page's own says nothing here.
    const shows: Shows = {page: taken, drawAs: null};
    const here = {...columnNow(), margins: waiting ?? shownMargins ?? marginMemory};
    // With the values here as those "set last", what the page does not show stays.
    const next = columnValues({current: here, last: here, shows, byHand: byHand.current, isNew: false});
    const has = (key: ValueKey) => byHand.current.has(key) || pageShows(shows, key);
    // A width in px that the planned page no longer shows stays as the column shows it.
    const px = next.width === SAME_AS_TEMPLATE && !byHand.current.has('width') ? (pageShows(shows, 'width') ? taken.widthPx : pageWidthPx) ?? null : null;
    showValues(next, true);
    setPageWidthPx(px);
    // A layout, or lines in the area inside the margins, would move with other margins: that plan keeps its own.
    const onMargins = plan.steps.some(({request: q}) => q.kind === 'layout' || q.kind === 'start' || q.panels.some(ref => ref.kind === 'margins' || ref.kind === 'spot'));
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
  /**
   * Gives "This page" the value that counts for each row (`columnValues`): at the first numbers of an opening, after other
   * ticks, when the plan is empty again and when the settings file was read late. Nothing is taken while something is
   * planned. Numbers that arrive by themselves move no area the user selected: they wait until it is not selected.
   */
  const applyColumns = () => {
    if (plan && plan.steps.length > 0) {
      // Once the plan is empty again, also when that is the very plan measured before, the values are taken anew.
      appliedFrom.current = null;
      return;
    }
    if (drawing.current || spent) {
      return;
    }
    let taken: Taken | null = null;
    if (measured && measured.plan === plan) {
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
    const moves = (newMargins && selected.some(p => p.emptyPage || p.spot)) || (newGaps && selected.some(p => p.spot));
    const arriving = !measuredOnce.current || numbersWait.current || (done !== null && done.read !== settingsRead);
    const wait = moves && arriving && pointsRef.current !== autoPoints.current;
    numbersWait.current = wait;
    showValues(next, !wait);
    setPageWidthPx(next.width === SAME_AS_TEMPLATE && !isNew && !byHand.current.has('width') ? taken?.widthPx ?? null : null);
    setShownMargins(null);
    if (newMargins && !wait) {
      marginMemory = next.margins;
      setMarginState(marginMemory);
      // With no panel to read them from, the area inside them is built again, and a selected empty page goes with it.
      const missing = taken?.missing;
      if (!missing || Object.values(MARGIN_NAMES).every(n => missing.includes(n))) {
        setBuiltMargin(marginMemory);
        if (page && selected.length > 0 && selected.every(p => p.emptyPage)) {
          const again = [{x: (marginMemory.left + page.size.width - marginMemory.right) / 2, y: (marginMemory.top + page.size.height - marginMemory.bottom) / 2}];
          autoPoints.current = pointsRef.current === autoPoints.current ? again : autoPoints.current;
          choosePoints(again);
        }
      }
    }
    if (taken) {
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
  }, [usable, measured, plan, settingsRead, selected, loaded, canFind, spent]);
  // Margins shown only for "Use for new pages" go with the next press.
  useEffect(() => setShownMargins(null), [store]);
  /** Start again needs only the page's own lines, so it is also on with nothing ticked and with a template that could not be read. */
  const canStart = !!page && !!layers && !!elements && !pictureReading && !noLayers && !busy && !spent;

  /** What the screen shows besides the plan, for Undo to bring back. */
  const viewNow = (): PlanView => ({selection: pointsRef.current, ticks: sources, line: lineNow.current});

  /**
   * One press that asks for a change: the request goes into the plan. After a split the new panels are selected; after any
   * other change a new selection starts (`selectionAfter`). A press whose change cannot
   * be done leaves both as they were, and the answer holds the sentence. No walls are built for the picture: a press worked
   * out on panel outlines needs none, and the questions after any other press build them when they ask.
   */
  const ask = (draft: RequestDraft, keep = false): Attempt | null => {
    if (!plan || !planPage) {
      return null;
    }
    const t0 = Date.now();
    const done = timePlan(() => addRequest(plan, draft));
    console.log(replayLine(done.requests, done.from, Date.now() - t0));
    if (done.plan) {
      chooseStore(pressed({plan, undo: storeRef.current?.undo ?? []}, done.plan, viewNow()));
      choosePoints(keep ? pointsRef.current : selectionAfter(done.plan));
      holdLine(null);
      setAdding(null);
    }
    return done;
  };
  const selectedPoints = selected.map(p => p.point);

  /**
   * A held line moved, slanted or turned: a planned one (TASK-0059) or a border that is on the page (TASK-0060). It changes an earlier request, so every later one is worked out
   * again: that goes through `workThen`. A refused move leaves the plan as it was, with the sentence that says why. The
   * same panels stay selected, also when the line moved over the tap that selected one, and the line stays selected under its name afterwards. Undo takes the move back.
   * False when the change was dropped.
   */
  const moveLine = (change: LineAsk): boolean => {
    if (!plan || !canPlan) {
      return false;
    }
    return workThen(() => {
      // A dragged border takes those in line with it along: of the selected panels, or all of them (TASK-0107).
      const done = changeLine(plan, {...change, together: pointsRef.current});
      setMessage(done.message || lineSnappedLine(done.snapped, done.degrees));
      if (done.plan === plan) {
        return null;
      }
      if (done.border) {
        console.log(borderWorkLine(done));
      }
      if (done.plan) {
        chooseStore(pressed({plan, undo: storeRef.current?.undo ?? []}, done.plan, viewNow()));
        const kept = keptSelection(plan, done.plan, pointsRef.current);
        choosePoints(kept);
        // A border moved to the page edge is not a line any more.
        const still = heldLine(done.plan, done.line) ? done.line : null;
        // The pieces that go with it are found before the page shows, so no piece shows alone first (TASK-0153).
        if (still) {
          wholeLine(done.plan, still, kept);
        }
        holdLine(still);
      }
      return done;
    }, true);
  };

  /** Places a line at a tap (`addLine`): it is selected at once, and the button is off again. A line that is refused leaves the button on. */
  const placeLine = (at: Point, direction: SplitDirection) => {
    if (!plan) {
      return;
    }
    workThen(() => {
      const done = addLine(plan, pointsRef.current, {at, direction, options, snap});
      logTap(at, done.plan ? 'line added' : 'line refused');
      setMessage(done.message || lineSnappedLine(done.snapped, null));
      if (done.plan) {
        chooseStore(pressed({plan, undo: storeRef.current?.undo ?? []}, done.plan, viewNow()));
        choosePoints(done.selection);
        holdLine(done.line);
        setAdding(null);
      }
      return done;
    }, true);
  };

  /** Merge with a line selected: the line goes off the page (`removeHeld`). The panels beside it stay selected. */
  const removeLine = () => {
    const ref = lineNow.current;
    if (!plan || !canPlan || !ref) {
      return;
    }
    workThen(() => {
      const done = removeHeld(plan, ref, options, pointsRef.current);
      setMessage(done.message);
      if (done.border) {
        console.log(borderWorkLine(done));
      }
      if (done.plan) {
        chooseStore(pressed({plan, undo: storeRef.current?.undo ?? []}, done.plan, viewNow()));
        holdLine(null);
      }
      return done;
    }, true);
  };

  /**
   * The selected line as it lies now, with the pieces in line with it held as one (TASK-0147), or null; and why it cannot
   * slant, '' when it can.
   */
  // While panels are still to be measured, the tapped piece shows first, and the pieces in line with it a frame later.
  const [, setLineFound] = useState(0);
  const alone = !!(plan && planReady && canPlan && lineRef && !wholeLineKnown(plan, lineRef, points));
  const held = useMemo(() => (plan && planReady && canPlan && lineRef ? timePart('held line', () => (alone ? heldLine(plan, lineRef) : wholeLine(plan, lineRef, points))) : null), [plan, planReady, canPlan, lineRef, points, alone]);
  useEffect(() => {
    if (alone && plan && lineRef) {
      requestAnimationFrame(() =>
        setTimeout(() => {
          wholeLine(plan, lineRef, points);
          setLineFound(n => n + 1);
        }, 0),
      );
    }
  }, [alone, plan, lineRef, points]);
  // Where Snap may put the held line while its middle grip is dragged, read from the kept outlines when the drag asks.
  const heldTargets = useMemo(() => (plan && held ? heldSnapTargets(plan, held.ref, points) : null), [plan, held, points]);
  /** What Border off shows: read from the selected panels, once for a step (TASK-0119). */
  const offState = useMemo(() => (plan && planReady && canPlan ? borderOffShown(selected) : 'grey'), [plan, planReady, canPlan, selected]);
  /** The panels without a border whose shape is kept, outlined in the picture (TASK-0117). */
  const keptOutlines = useMemo(() => (planReady ? timePart('kept shapes', () => keptOutlinesShown(planReady)) : []), [planReady]);
  const noSlant = useMemo(() => (plan && held ? timePart('slant', () => whyNoSlant(plan, held.ref)) : ''), [plan, held]);
  /** Whether Grid and Layout are offered for the selected panels, and the Columns, Rows and layout they show (TASK-0061). */
  const ways = useMemo(() => (plan && planReady && canPlan ? timePart('ways shown', () => waysShown(plan, points)) : null), [plan, planReady, canPlan, points]);

  /**
   * Work for a press that waits until the press shows (TASK-0085): whether Merge is offered for the selection, and the
   * outlines of the panels (FEAT-0011) for the taps that follow, of which only the panels near the press are measured
   * again. Merge shows as not offered until then. The work gets a line of its own in the device log, naming the tap.
   */
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new key whenever an input of the work below changes
  const laterFor = useMemo(() => ({}), [plan, planReady, canPlan, canFind, points, selected]);
  const [later, setLater] = useState<{for: object; mergeable: boolean} | null>(null);
  const mergeable = later?.for === laterFor && later.mergeable;
  /** Whether Grid and Layout are offered for the selected panels (TASK-0061); worked out with the press, as Grid shows at once. */
  const offered = useMemo(() => (plan && planReady && canPlan && points.length > 0 ? timePart('grid', () => waysOffered(plan, points)) : {grid: false, layout: false}), [plan, planReady, canPlan, points]);
  useEffect(() => {
    let cancelled = false;
    const parts: Record<string, number> = {};
    const time = <T,>(name: string, part: () => T): T => {
      const t0 = Date.now();
      try {
        return part();
      } finally {
        parts[name] = Date.now() - t0;
      }
    };
    // Merge first, as soon as the press has been handed to the screen; the outlines after anything else that waits.
    Promise.resolve().then(() => {
      if (!cancelled) {
        setLater({for: laterFor, mergeable: planReady && canPlan && selected.length >= 2 ? time('merge', () => canMergeIn(planReady, selected)) : false});
      }
    });
    // While the page waits for a tap, the sides of the panels no tap asked about are measured, one panel at a time, so a
    // tap waits for one panel at most and finds the rest measured (TASK-0085, twelfth round). A new press stops it.
    let waitingId: ReturnType<typeof setTimeout> | null = null;
    const waiting = {panels: 0, ms: 0, longest: 0};
    const measureWhileWaiting = () => {
      waitingId = null;
      if (cancelled || !plan || !planReady || !canFind) {
        return;
      }
      const t0 = Date.now();
      // The first step finds the outlines when the press did not keep them, and measures no panel.
      const found = outlinesKept(plan);
      const more = measureOneMore(plan);
      const ms = Date.now() - t0;
      waiting.ms += ms;
      waiting.longest = Math.max(waiting.longest, ms);
      if (more) {
        waiting.panels += found ? 1 : 0;
        waitingId = setTimeout(measureWhileWaiting, 0);
      } else {
        if (waiting.panels > 0) {
          console.log(whileWaitingLine(waiting.panels, waiting.ms, waiting.longest));
        }
        // The page's own numbers, in idle time, once for each plan with nothing planned.
        if (plan.steps.length === 0 && measuredPlan.current !== plan) {
          measuredPlan.current = plan;
          const last = settingsStore.last();
          setMeasured({plan, taken: numbersAtOpening(plan, {margins: last.margins, gaps: last.gaps})});
        }
      }
    };
    const id = setTimeout(() => {
      if (plan && planReady && canFind && plan.steps.length > 0 && !outlinesKept(plan)) {
        const before = outlineCounts();
        time('outlines', () => outlinesOf(plan));
        const after = outlineCounts();
        console.log(outlinesLine(after.measured - before.measured, after.carried - before.carried, parts.outlines));
      }
      if (Object.keys(parts).length > 0) {
        clock.after(parts);
      }
      waitingId = setTimeout(measureWhileWaiting, 0);
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
      if (waitingId !== null) {
        clearTimeout(waitingId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- laterFor changes with every input the work reads
  }, [laterFor]);
  const gridNow = gridOpen && offered.grid && !held && !adding ? ways : null;
  // A line that went with a change of ticks or of the plan is not selected any more.
  useEffect(() => {
    if (plan && planReady && canPlan && lineRef && !held) {
      holdLine(null);
    }
  }, [plan, planReady, canPlan, lineRef, held]);

  /** What Border width, Border colour and Gaps show: the values of the selected panels, or the settings for new lines (TASK-0061). */
  const shown = useMemo(
    () => (plan && planReady && canFind ? timePart('settings', () => settingsShown(plan, points, held?.ref ?? null, options, alone)) : null),
    [plan, planReady, canFind, points, held, options, alone],
  );
  const widthRow = borderWidthRow(shown ? shown.width : options.matchTemplate ? SAME_AS_TEMPLATE : options.units, shown?.template ?? true);
  const colourShown = shown ? shown.colour : colour.penColor;

  /**
   * A pick on Border width, Border colour or Gaps. It changes what is selected, or with nothing selected every planned line,
   * and Undo takes that back; `keep` makes the value the setting for the next new lines too. A refused pick changes neither, and the
   * band says why.
   */
  const pickSetting = (change: SettingChange, keep: () => void) => {
    if (!plan || !canPlan) {
      keep();
      return;
    }
    workThen(() => {
      const done = changeSetting(plan, pointsRef.current, held?.ref ?? null, change, options);
      if (!done.plan) {
        setMessage(done.message);
        return done;
      }
      keep();
      if (done.plan === plan) {
        if (done.message !== '') {
          setMessage(done.message);
        }
        return null;
      }
      setMessage(done.message);
      chooseStore(pressed({plan, undo: storeRef.current?.undo ?? []}, done.plan, viewNow()));
      choosePoints(done.selection);
      return done;
    });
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
   * changes the same Grid or layout. A press that cannot be done changes nothing, and the band says why.
   */
  const placeWay = (way: {kind: 'grid'; across: number; down: number} | {kind: 'layout'; layout: LayoutId}) => {
    if (!plan || !canPlan) {
      return;
    }
    // A layout where it cannot go on the selection replaces every panel: Start again and the layout are one press (TASK-0103).
    const replacing = way.kind === 'layout' && !layoutInPlace(plan, pointsRef.current);
    if (replacing && !(canStart && page && layers && elements)) {
      return;
    }
    workThen(() => {
      let planBefore = plan;
      let done: SelectionAttempt;
      if (way.kind === 'layout' && replacing && page && layers && elements) {
        const bare = pageLinesFor(null, page.size, elements, new Set(), layers);
        const empty: PlanPage = {walls: bare.without(new Set()), lines: bare, size: page.size, margin, planOn: 'outlines', shapes: markShapes};
        const replaced = replaceWithLayout(plan, empty, everyOwnLine(page.size, elements, layers), way.layout, options, pointsRef.current);
        planBefore = replaced.before;
        done = replaced;
      } else {
        done = pressWay(plan, pointsRef.current, way, options);
      }
      // The step this press made or changed; a Grid put back at 1 by 1 leaves the plan and has none.
      const made = done.plan && done.plan.steps.length >= plan.steps.length ? done.plan.steps[done.from - 1] : undefined;
      const change = made && made.changes[0].kind !== 'clear' ? made.changes[0] : null;
      const drawn = change?.lines ?? [];
      // One device log line per press, so a split that looks wrong on the tablet can be checked afterwards.
      console.log(
        splitPreviewLogLine(way, {
          split: change?.points.length ?? 0,
          left: done.refused.length,
          black: drawn.filter(l => !l.white).length,
          white: drawn.filter(l => l.white).length,
          whiteSlanted: slantedWhites(drawn),
          taken: change?.removes?.length ?? 0,
          earlier: done.from - 1,
          slanted: done.report.slanted,
        }),
      );
      if (!done.plan) {
        setMessage(done.message);
        return done;
      }
      chooseStore(pressed({plan: planBefore, undo: storeRef.current?.undo ?? []}, done.plan, viewNow()));
      if (replacing && page) {
        // As after Start again: the ticks under Panel layers are this page's own and all off.
        pageTicks.set(pageKey(page), {page, ticks: NO_SOURCES});
        setSources(NO_SOURCES);
      }
      choosePoints(done.selection);
      holdLine(null);
      setAdding(null);
      const {refused} = done;
      const {fallbackPx} = done.report;
      // This plugin's own borders of that width give it to the new lines, so no template border was looked for in vain.
      const ownWidth = fallbackPx !== undefined && ownLinesNow(planChanges(planBefore), planBefore.page.lines).some(o => !o.white && Math.round(o.units / PEN_UNITS_PER_PX) === fallbackPx);
      setMessage(
        change && refused.length > 0
          ? splitRefusedLine(change.points.length, refused.length, refused[0].message)
          : fallbackPx !== undefined
            ? (ownWidth ? ownWidthLine : templateFallbackLine)(fallbackPx)
            : done.message,
      );
      return done;
    });
  };

  const openLayouts = () => {
    setAdding(null);
    setMessage('');
    setSubPage('layouts');
  };

  /** Border off: the borders of the selected panels come off the page (`planRemove`); while it is black, all four come back. */
  const borderOff = () => {
    const back = borderOffDraft(selected, options);
    const taken = selected.filter(p => !p.emptyPage || keepsSides(p)).map(p => p.point);
    const done = back ? ask(back) : taken.length > 0 ? ask({kind: 'remove', panels: taken}) : null;
    if (!done) {
      return;
    }
    const change = lastChange(done);
    const drawn = change?.lines ?? [];
    console.log(
      editPreviewLogLine(
        'remove selected panels',
        change?.points.length ?? selected.length,
        change ? {black: drawn.filter(l => !l.white).length, white: drawn.filter(l => l.white).length, taken: change.removes?.length ?? 0} : {message: done.message},
      ),
    );
    setMessage(done.message);
  };

  /** Merge: the selected line comes off when there is one, else the selected panels become one. */
  const merge = () => {
    if (!planReady || !canPlan) {
      return;
    }
    if (held) {
      if (plan && isOuterBorder(plan, held.ref)) {
        setMessage(OUTER_LINE_MESSAGE);
      } else {
        removeLine();
      }
      return;
    }
    const done = ask({kind: 'merge', options, panels: selectedPoints});
    if (!done) {
      return;
    }
    // One device log line per merge, so a merge that looks wrong on the tablet can be checked afterwards (TASK-0037).
    const change = lastChange(done);
    const merged = change?.lines ?? [];
    console.log(
      mergeLogLine(
        selected.length,
        !change
          ? {message: done.message}
          : {slantedGaps: done.report.slantedGaps ?? 0, black: merged.filter(l => !l.white).length, white: merged.filter(l => l.white).length, whiteSlanted: slantedWhites(merged), taken: change.removes?.length ?? 0},
      ),
    );
    setMessage(done.message);
  };

  /**
   * Start again (TASK-0062): plans to take off every line and white mark this plugin drew, on every layer, turns every tick
   * under Panel layers off and selects the area inside the margins. The lines are gathered before the ticks go off. It is
   * one press, which Undo takes back, and nothing changes on the note until Draw.
   */
  const startAgain = () => {
    if (!canStart || !page || !layers || !elements) {
      return;
    }
    workThen(() => {
      const bare = pageLinesFor(null, page.size, elements, new Set(), layers);
      const empty: PlanPage = {walls: bare.without(new Set()), lines: bare, size: page.size, margin, planOn: 'outlines', shapes: markShapes};
      const before = plan ?? emptyPlan(empty);
      const done = addRequest(withPage(before, empty), {kind: 'start', lines: everyOwnLine(page.size, elements, layers), panels: []});
      setMessage(done.message);
      if (!done.plan) {
        return done;
      }
      chooseStore(pressed({plan: before, undo: storeRef.current?.undo ?? []}, done.plan, viewNow()));
      pageTicks.set(pageKey(page), {page, ticks: NO_SOURCES});
      setSources(NO_SOURCES);
      choosePoints(selectionAfter(done.plan));
      holdLine(null);
      setAdding(null);
      return done;
    });
  };

  /**
   * Undo: the plan, the selection and the ticks under Panel layers come back as they were before the last press.
   * Nothing is worked out for the plan. When the ticks differ, the walls are built again, as after a change of ticks. When
   * Start again itself is taken back, the page has no ticks of its own any more, and the ticks for all pages stay as they were.
   */
  const undo = () => goTo(storeRef.current && undoPress(storeRef.current, viewNow()));
  /** Redo: what the last Undo took back comes back, with the selection and the ticks it had then. */
  const redo = () => goTo(storeRef.current && redoPress(storeRef.current, viewNow()));
  const goTo = (back: ReturnType<typeof undoPress>) => {
    if (!back) {
      return;
    }
    const {ticks, selection: before, line} = back.view;
    const staysOwn = openedOwn || startsAgain(back.store.plan);
    const goBack = () => {
      if (page && !staysOwn) {
        pageTicks.delete(pageKey(page));
      } else if (page && startsAgain(back.store.plan)) {
        // Redo of Start again: the page has ticks of its own once more.
        pageTicks.set(pageKey(page), {page, ticks});
      }
      chooseStore(back.store);
      choosePoints(before);
      holdLine(line ?? null);
      setAdding(null);
      setMessage('');
    };
    if (sameTicks(ticks, sources)) {
      goBack();
      return;
    }
    workThen(() => {
      if (page && staysOwn) {
        pageTicks.set(pageKey(page), {page, ticks});
      } else if (!ownTicks) {
        sourcesMemory = keepingHidden(ticks);
      }
      setSources(ticks);
      goBack();
    });
  };

  /**
   * Clear drawing: opens the Clear page for the selected panels and sorts the page in each of them, with one read of the
   * page. The layer with the most to clear starts ticked.
   */
  const openClear = () => {
    if (!page || !canPlan || !anyTicked || selected.length === 0 || selected.some(p => p.spot)) {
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
        const found = panels.map(p => sortPage(items, {kind: 'region', region: p.region, edgeLayers: tickedIds}));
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
      ask({...request, counts: some(request.counts), panels: some(clearEdit.panels).map(p => p.point)});
    }
    setClearEdit(null);
    setSubPage('main');
  };

  // ---- What Draw as Template says before Draw --------------------------------------------------------------------------

  /**
   * The page's items and key words, read once per opening when Draw as is Template, for "Update this page". The read makes
   * one device call per pen stroke, so it waits until the page is usable and does not slow the reads before (TASK-0092).
   */
  useEffect(() => {
    if (!usable || !page || drawAs !== 'template' || facts.state !== 'off' || !layerVerdict.canDraw) {
      return;
    }
    const run = opened.current;
    setFacts({...NO_FACTS, state: 'reading'});
    readTimed('readTemplateFacts', () => readTemplateFacts(page, templateHidden(layers))).then(f => {
      if (run === opened.current) {
        setFacts(f ? {state: 'ready', items: f.items, keyWords: f.keyWords, templateName: f.templateName} : {...NO_FACTS, state: 'ready'});
      }
    });
  }, [usable, page, drawAs, facts.state, layerVerdict.canDraw, layers]);

  const plainElements = useMemo(() => (elements ?? []).map(e => e.el as TemplateElement), [elements]);
  /** The layers whose lines go into the template: the ticked ones and, when lines are planned, the layer they go on. */
  const templateLayersNow = useMemo(() => templateLayers(tickedIds, lines.length > 0 ? layerTarget?.layerId : null), [tickedIds, lines, layerTarget?.layerId]);
  /** After Start again the new template leaves the page's old background out; the band and Page set-up say so (TASK-0063). */
  const background = pictureBackground(plan);
  const refusal = useMemo(
    () => (facts.items ? updateRefusal(updateBlockers(facts.items, templateLayersNow)) : null),
    [facts, templateLayersNow],
  );
  /** A hidden template would be made part of the new page, so no new page is made until it is shown. */
  const hiddenBehind = drawAs === 'template' && background === 'page' && templateHidden(layers);
  const hiddenRefused = hiddenBehind && facts.state === 'ready' && hiddenTemplateRefused(true, facts.templateName ?? null, background);
  const settled = useMemo(() => settleTemplateChoices({drawAs, name: '', save: false, page: pageChoice}, refusal, hiddenRefused), [drawAs, pageChoice, refusal, hiddenRefused]);
  /**
   * What the list of layouts says before a pick (TASK-0103): a layout replaces every panel of a page that has panels, and the
   * template's panels stay when Draw does not rebuild the page's background. Worked out only while that list is open.
   */
  const layoutNoteNow = (): string => {
    if (!plan || !planReady) {
      return '';
    }
    const stays = drawAs !== 'template' || settled.choices.page !== 'update';
    const templatePanels = tpl.state === 'ready' && tpl.map !== null && !isNewPage(tpl.map);
    return layoutBandLine(!pageIsNew(plan), stays && templatePanels);
  };
  const checkingUpdate = drawAs === 'template' && (settled.choices.page === 'update' || hiddenBehind) && facts.state !== 'ready';
  /** Draw as Template that makes no template: "Update this page" is refused and Save is No, so Draw only draws the lines. */
  const linesOnly = drawAs === 'template' && makesNoTemplate(settled.choices);
  /** This plugin's border lines under 4 px that the template would hold: those on the page that stay, and the planned ones. */
  const thinBorders = useMemo(() => {
    if (drawAs !== 'template' || !elements) {
      return 0;
    }
    const goneRefs = new Set(gone.flatMap(l => (l.kind === 'page' ? [l.ref] : [])));
    const staying = elements.filter(e => !goneRefs.has(e.ref)).map(e => e.el as TemplateElement);
    return thinBorderCount(staying, templateLayersNow) + thinPlannedCount(lines);
  }, [drawAs, elements, gone, lines, templateLayersNow]);
  const updateLine = drawAs !== 'template' ? '' : checkingUpdate ? CHECKING_UPDATE_MESSAGE : hiddenRefused ? HIDDEN_TEMPLATE_REFUSAL : linesOnly && facts.items ? bandRefusal(updateBlockers(facts.items, templateLayersNow)) : '';

  // ---- Draw ----------------------------------------------------------------------------------------------------------


  /**
   * A Draw of a Start again with no line drawn after it takes this plugin's lines off the page, so the page has no ticks of
   * its own any more: the next opening uses the usual ticks and looks for the user's lines. With new lines the ticks stay,
   * so that the old template does not come back into the plan (TASK-0128).
   */
  const forgetStartAgainTicks = (p: PageInfo, report: DrawPlanReport) => {
    if (drawChangedNote(report) && startsAgain(plan) && !plannedLines(changes).some(l => !l.white)) {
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
    if (!page || !walls || drawing.current || (changes.length === 0 && !gapsWaiting) || !mayDraw(page)) {
      return;
    }
    drawing.current = true;
    waitingDraw.current = true;
    const startedIn = opened.current;
    // Draw changes the note: a template read after it saves first.
    openSaved.current = null;
    drawRun.current = {peak: 0, full: false, withRemove: plannedClears(changes).length > 0 || gone.length > 0};
    setBusy(true);
    setMessage('');
    let said = '';
    let unfinished: string | null = null;
    try {
      await whileAwake(holdMs(null), async () => {
        const report = await drawPlanWatched(page, changes, {layer: layerChoice, walls, edgeLayers: tickedIds, margin, pageLines, kept: {elements: plainElements, shapes: plan ? shapesToMark(plan) : markShapes, every: plan && drawAs !== 'template' ? everySideKnown(plan) : undefined}, white: whiteRequest(), lower: drawAs === 'template'});
        console.log(LOG_PREFIX + ' draw: ' + report.outcome + ', ' + report.inserted + ' lines, ' + report.removed + ' removed, ' + report.totalMs + ' ms');
        forgetStartAgainTicks(page, report);
        const nothingToLay = changes.length === 0 && report.outcome === 'nothing';
        const why = report.sharedLayer && layerTarget ? sharedLayerLine(layerTarget.name) : noGapsNeededLine(layerTarget?.name ?? null);
        said = nothingToLay ? why : afterDrawPlanMessage(report);
        unfinished = drawUnfinished(report);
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
    const chosen = {...settled.choices, name: cleanTemplateName(settled.choices.name)};
    // No template is to be made: the template run would turn Save to Yes with Page No change, so it is not called (TASK-0095).
    if (makesNoTemplate(chosen)) {
      await draw();
      return;
    }
    // The user's own lines that are panel borders, from the page as it is before Draw writes anything (TASK-0130).
    const borders = userBorderLines(sources.template ? tpl.map : null, page.size, elements ?? [], new Set(tickedIds), layers ?? []);
    // A clear alone that leaves nothing for a new background is done as any Draw is, with no template run (TASK-0135).
    if (templateAddsNothing({choices: chosen, changes, ownLines: ownLinesGoIn(), userBorders: borders.length > 0})) {
      await draw();
      return;
    }
    if (!mayDraw(page)) {
      return;
    }
    drawing.current = true;
    waitingDraw.current = true;
    const startedIn = opened.current;
    // Draw changes the note: a template read after it saves first.
    openSaved.current = null;
    drawRun.current = {peak: 0, full: false, withRemove: plannedClears(changes).length > 0 || gone.length > 0};
    setBusy(true);
    setMessage('');
    let said = '';
    let unfinished: string | null = null;
    try {
      // "Update this page" loses the key words, so only as many as the band named: otherwise Draw changes nothing (TASK-0114).
      // A page whose facts were not read got no warning, so it named none.
      const named = facts.items ? facts.keyWords : 0;
      const noCount = () => Object.assign(new Error('The key words were not counted, so nothing was changed.'), {nothingChanged: true});
      if (chosen.page === 'update' && (await within(KEY_WORDS_WAIT_MS, readKeyWordCount(page), noCount)) !== named) {
        said = KEY_WORDS_CHANGED_TEXT;
        unfinished = KEY_WORDS_CHANGED_TEXT;
        return;
      }
      let report: DrawPlanReport | null = null;
      // With nothing planned Draw still moves the panel layer under the drawing when it is not there (TASK-0127).
      const lies = !!layerTarget?.exists && !!layers && !isAtBottom(layers, layerTarget.layerId) && isOwnLayer(plainElements, layerTarget.layerId);
      if (changes.length > 0 || lies) {
        const done = await whileAwake(holdMs(null), () => drawPlanWatched(page, changes, {layer: layerChoice, walls, edgeLayers: tickedIds, margin, pageLines, kept: {elements: plainElements, shapes: plan ? shapesToMark(plan) : markShapes}, white: whiteRequest(), lower: true}));
        report = done;
        console.log(LOG_PREFIX + ' draw: ' + done.outcome + ', ' + done.inserted + ' lines, ' + done.removed + ' removed, ' + done.totalMs + ' ms');
        forgetStartAgainTicks(page, done);
        if (!templateMayFollow(done) && !(changes.length === 0 && done.outcome === 'nothing')) {
          said = noTemplateLine(done);
          unfinished = drawUnfinished(done) ?? PART_DONE_TEXT;
          return;
        }
      }
      drawRun.current = {peak: 0, full: false, withRemove: false};
      const made = await makePageTemplate(page, chosen, templateLayers(tickedIds, report?.layerId), background, {borders, keyWords: named, written: report?.written});
      console.log(LOG_PREFIX + ' template: ' + made.outcome + ', page ' + made.page + ', saved ' + made.saved + (made.failedStep ? ', at ' + made.failedStep : ''));
      forgetPageTicks(page, made, templateLeftNote(made.outcome));
      const panelLayer = report?.layerName ?? layers?.find(l => layerTarget?.exists && l.layerId === layerTarget.layerId)?.name;
      const panelsThere = (report?.blackLines ?? 0) > 0 || hasTemplateLines(plainElements.filter(e => !isShapeMark(e.userData)), tickedIds);
      said = templateDrawLine(report, made, borders.length > 0 && panelsThere && panelLayer ? panelLayer : null);
      unfinished = templateUnfinished(made, {oldPage: page.page + 1, drewLines: report?.outcome === 'drawn'}) ?? (report ? drawUnfinished(report) : null);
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

  // With "Template", Draw is on also with nothing planned when a Panel layer holds lines of this plugin; with Page "Update
  // this page" it waits until the page is checked. When it makes no template (`linesOnly`), it is on as with "Lines on a layer".
  // With "Layer on top", a Draw also lays the white gaps and puts the layer on top, so it is on with nothing planned
  // when the white is missing or the layer lies under another (TASK-0121). Told from the items alone, so no tap waits for it.
  const gapFacts = useMemo(
    () =>
      drawAs !== 'template' && ready && layers && layerTarget
        ? gapState(plainElements, layers, layerTarget, changes.length > 0)
        : NO_GAP_STATE,
    [drawAs, ready, layers, layerTarget, plainElements, changes],
  );
  /**
   * How many borders of the page are not yet on the panel layer (TASK-0126). Worked out after the page shows, while it waits,
   * so no tap waits for it.
   */
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new key whenever an input of the work below changes
  const coversFor = useMemo(() => ({}), [drawAs, ready, plan, changes, layerTarget, plainElements]);
  const [covers, setCovers] = useState<{for: object; missing: number} | null>(null);
  /**
   * What "Layer on top" leaves of the old borders (TASK-0131): which white marks Draw still draws, and what stays in sight.
   * Worked out while the page waits, so no tap waits for it. With the template unticked its ink is read here, apart from the
   * walls, which it must not change.
   */
  const [sightInk, setSightInk] = useState<{pixels: InkPixels | null} | null>(null);
  const lays = drawAs !== 'template' && changes.length > 0;
  useEffect(() => {
    if (!lays || !page || sources.template || sightInk !== null || (gone.length === 0 && !lines.some(l => l.white))) {
      return;
    }
    const run = opened.current;
    setSightInk({pixels: null});
    readTimed('readTemplateMap', () => readTemplateMap(page, openSaved.current === run)).then(res => {
      if (run === opened.current) {
        setSightInk({pixels: res.pixels});
      }
    });
  }, [lays, page, sources.template, sightInk, gone, lines]);
  const oldInk = sources.template ? ink : sightInk?.pixels;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new key whenever an input of the work below changes
  const sightFor = useMemo(() => ({}), [lays, ready, plan, changes, plainElements, elements, layers, oldInk]);
  const [sight, setSight] = useState<({for: object} & ReturnType<typeof sightOf>) | null>(null);
  useEffect(() => {
    if (!lays || !ready || !plan || !layers) {
      return;
    }
    const id = setTimeout(() => {
      const userLines = userBorderStrokes(elements ?? [], new Set(layers.map(l => l.layerId)));
      const inPx = (ls: typeof lines) => ls.map(l => ({a: l.a, b: l.b, widthPx: l.units / PEN_UNITS_PER_PX, white: l.white}));
      setSight({
        for: sightFor,
        ...sightOf({panels: planPanels(plan), lines: inPx(lines), removed: gone, items: plainElements, sides: borderSides(plan), ink: oldInk, userLines, layers}),
      });
    }, 0);
    return () => clearTimeout(id);
  }, [sightFor, lays, ready, plan, layers, elements, lines, gone, plainElements, oldInk]);
  const seen = lays && sight?.for === sightFor ? sight : null;
  const oldBorders = seen?.old ?? NO_OLD_BORDERS;
  /** The warning keeps what was last seen while the plan is looked at again, so the band does not flicker (TASK-0133). */
  const seenOld = (lays ? sight?.old : null) ?? NO_OLD_BORDERS;
  /** The planned lines as the picture shows them: with "Layer on top" only the white marks Draw draws. */
  const shownLines = drawAs === 'template' ? lines : lines.filter(l => !l.white || !!seen?.keeps({a: l.a, b: l.b, widthPx: l.units / PEN_UNITS_PER_PX}));
  /** Why one undo will not take the Draw back, as far as the page knows it (TASK-0132). */
  const noUndo = useMemo(
    () =>
      changes.length > 0 && page && layerTarget
        ? foreseenNoUndo({
            items: plainElements,
            page: page.size,
            clears: plannedClears(changes).length,
            removed: new Set(gone.map(l => l.tag)),
            target: layerTarget,
            adds: lines.length > 0,
            newLayerByFile: NEW_LAYER_BY_FILE,
          })
        : null,
    [changes, page, layerTarget, plainElements, gone, lines],
  );
  useEffect(() => {
    if (drawAs === 'template' || !ready || !plan || changes.length > 0 || !layerTarget) {
      return;
    }
    const id = setTimeout(() => {
      const request = {panels: [], userBorders: [], lay: true, sides: borderSides(plan), ink: plan.page.ink};
      const missing = coverWork(request, plainElements, layerTarget.exists ? layerTarget.layerId : null, [], new Set()).length;
      setCovers({for: coversFor, missing});
    }, 0);
    return () => clearTimeout(id);
  }, [coversFor, drawAs, ready, plan, changes, layerTarget, plainElements]);
  const bordersWaiting = covers?.for === coversFor && covers.missing > 0;
  /**
   * With "Template" and nothing planned, a page whose panels are only the user's own lines can be made a template too
   * (TASK-0130). Looked for after the page shows, and only when no line of this plugin turns Draw on already.
   */
  const ownPanelLines = drawAs === 'template' && hasTemplateLines(plainElements.filter(e => !isShapeMark(e.userData)), tickedIds);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new key whenever an input of the work below changes
  const userLinesFor = useMemo(() => ({}), [drawAs, ready, page, elements, layers, sources.template, tpl.map, tickedIds]);
  const [userLines, setUserLines] = useState<{for: object; any: boolean} | null>(null);
  useEffect(() => {
    if (drawAs !== 'template' || !ready || !page || !elements || !layers || ownPanelLines || changes.some(c => c.kind !== 'clear') || userLines?.for === userLinesFor) {
      return;
    }
    const id = setTimeout(() => {
      const any = userBorderLines(sources.template ? tpl.map : null, page.size, elements, new Set(tickedIds), layers).length > 0;
      setUserLines({for: userLinesFor, any});
    }, 0);
    return () => clearTimeout(id);
  }, [userLinesFor, userLines, drawAs, ready, page, elements, layers, ownPanelLines, changes, sources.template, tpl.map, tickedIds]);
  const templateWaits = ownPanelLines || (userLines?.for === userLinesFor && userLines.any);
  /** This plugin's lines that would go into the new background, those on the layer Draw draws on too. */
  const ownLinesGoIn = () => hasTemplateLines(plainElements.filter(e => !isShapeMark(e.userData)), templateLayers(tickedIds, layerTarget?.exists ? layerTarget.layerId : null));
  /** A clear alone that leaves nothing for a new background: Draw adds no page, and nothing says it will (TASK-0135). */
  const noNewPage = templateAddsNothing({choices: settled.choices, changes, ownLines: drawAs === 'template' && ownLinesGoIn(), userBorders: userLines?.for === userLinesFor ? userLines.any : null});
  /**
   * The notes about Draw as "Template", in the band under the warnings (TASK-0154). "Draw replaces this page ... undo
   * cannot take this back" is left to the warning of the band, which says it once Draw would do it.
   */
  // With a hidden template the band says why no template is made, and the advice of LINES_ONLY_MESSAGE would not work.
  const notes =
    loaded && !noLayers && !spent && !noNewPage
      ? templateNotes(settled.choices, null, thinBorders, background).filter(t => t !== CANNOT_UNDO_MESSAGE && (!hiddenRefused || t !== LINES_ONLY_MESSAGE))
      : [];
  const gapsWaiting = changes.length === 0 && (gapFacts.missing || gapFacts.under || bordersWaiting);
  /** What Draw hands to `drawPlan` for the white; nothing when no white is to be laid and none is on the page. */
  const whiteRequest = () => {
    const lay = drawAs !== 'template';
    if (!plan || (!lay && !plainElements.some(e => isGapLine(e.userData)))) {
      return undefined;
    }
    return {panels: whitePanels(plan), userBorders: pageLines?.userLines ?? [], lay, ...(lay ? {sides: borderSides(plan), ink: plan.page.ink} : {})};
  };
  /**
   * True while Draw will make a template and the choice of layer leaves nothing on a page the user keeps; the row "Draw on
   * layer" is then grey (TASK-0149). With "Add an empty page" the open page stays, with the planned lines on that layer
   * (TASK-0154). A new layer with no name keeps the row on when Draw draws on it first, so the name can be given.
   */
  const openPageKeepsLines = settled.choices.page === 'add' && lines.length > 0;
  const noLayerUsed = drawAs === 'template' && !linesOnly && !openPageKeepsLines && !(layerUnnamed && changes.length > 0);
  /** The sentence of that row. With "Layer" it says whether the chosen layer goes on top (TASK-0154). */
  const layerSentence = noLayerUsed
    ? LAYER_ROW_OFF_SENTENCE
    : drawAs !== 'template' && elements && layerTarget
      ? layerPlaceSentence(plainElements, layerTarget.exists ? layerTarget.layerId : null)
      : LAYER_ROW_SENTENCE;
  /** A new layer needs its name only when Draw draws on it. */
  const nameNeeded = layerUnnamed && !noLayerUsed;
  const canDraw =
    ready &&
    !busy &&
    !spent &&
    !nameNeeded &&
    (drawAs === 'template' && !linesOnly
      ? !checkingUpdate && (changes.length > 0 ? layerTarget !== null : templateWaits)
      : (changes.length > 0 || gapsWaiting) && layerTarget !== null);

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
        // The gaps are two rows of their own, each with its picture.
        key === 'width' || key === 'colour' ? (
          <SideRow key={key} name={SETTING_NAMES[key]}>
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
    if (!plan || !planReady || !canFind || drawing.current) {
      return;
    }
    clock.name('select all');
    const all = selectAllPoints(plan, emptyArea);
    if (all.length === 0) {
      setMessage(NO_PANEL_ON_PAGE_MESSAGE);
      return;
    }
    choosePoints(all);
    holdLine(null);
    setMessage('');
  };
  /** Deselect all: every panel and the selected line are let go in one change. Nothing is planned. */
  const deselectAll = () => {
    clock.name('deselect all');
    choosePoints([]);
    holdLine(null);
    setMessage('');
  };
  const anySelected = selected.length > 0 || held !== null;
  const pressLine = tapped('line button', (v: SplitDirection | null) => {
    setAdding(v);
    setMessage('');
    // The first line on a page with nothing planned needs the page's kept panels; they are made once the button shows, so the pen can read them (TASK-0086).
    const now = plan;
    if (v && now) {
      requestAnimationFrame(() => setTimeout(() => warmLinePreview(now), 0));
    }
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
    clear: {on: canPlan && anyTicked && selected.length > 0 && !selected.some(p => p.spot), onPress: tapped('open Clear', openClear)},
    start: {on: canStart, onPress: tapped('start again', startAgain)},
  };

  /**
   * The warning of the band (TASK-0133): only what the next Draw does that the user may not expect, what cannot be taken
   * back first. It stays while Draw would still do it. While Draw runs the band shows only the progress.
   */
  const addsPage = drawAs === 'template' && !linesOnly && !noNewPage && canDraw;
  const replaces = REMOVE_OLD_PAGE_AFTER_UPDATE && settled.choices.page === 'update';
  const warning = spent
    ? ''
    : [
        notice,
        // First, so no other warning hides what is lost.
        addsPage && replaces ? keyWordsWarning(facts.keyWords) : '',
        noUndoWarning(noUndo),
        !addsPage ? '' : replaces ? (noUndo ? TEMPLATE_PAGE_REPLACED : TEMPLATE_PAGE_REPLACED_WARNING) : noUndo ? TEMPLATE_PAGE_ADDED : TEMPLATE_PAGE_WARNING,
        oldBorderWarning(seenOld),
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
    if (!sources.template && !ownTicks && templateHidden(layers) && (!canFind || newPage) && !(hiddenRefused && canDraw)) {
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
    const planLine = plannedLine(planCounts(plan ? countedChanges(plan) : [])) || (held ? (held.atEdge ? '' : LINE_SELECTED_MESSAGE) : selected.length === 0 ? hint : '');
    const name = layerTarget?.name ?? '';
    const gapLine = gapFacts.shared ? sharedLayerLine(name) : gapsWaiting ? hinted(gapsWaitingLine(name, gapFacts.missing, gapFacts.under, bordersWaiting)) : '';
    // After a tap on "Panels" the sentence about the chosen value stands in place of the hint and the plan. When Draw has
    // white or borders to lay, that line says what Draw does, so it stands alone and the band keeps its height (TASK-0130).
    const chosen = message === PANELS_SAID;
    const said = chosen && !(gapsWaiting && !gapFacts.shared) ? hinted(panelsSentence(settled.choices)) : '';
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
  const openPage = quick.after('open a page', (to: 'layer' | 'setup' | 'templates' | 'help') => {
    if (!drawing.current) {
      setAdding(null);
      setSetupMessage('');
      setSubPage(to);
    }
  });

  const pickerRows: PickerRow[] = choices.map(c => ({key: choiceKey(c), label: choiceLabel(c), ticked: isTicked(sources, c)}));

  if (subPage === 'layers') {
    return (
      <View style={styles.container} onStartShouldSetResponderCapture={dropTouch}>
        <TitleBar title={PANEL_LAYERS_TITLE} onBack={() => setSubPage('setup')} />
        <StatusBand text={working ? WORKING_OUT_MESSAGE : ''} lines={1} />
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
      use: {on: !!plan && ready && !busy && !spent && (plan.steps.length > 0 || differ(thisPage) !== differ(last)), onPress: tapped('use for new pages', useForNewPages)},
    };
    return (
      <View testID="page-set-up" style={styles.container} onStartShouldSetResponderCapture={dropTouch}>
        <DropDownHost>
          <PageSetUp
            table={table}
            message={setupMessage}
            panelLayers={sourcesSummary(sources)}
            onPanelLayers={() => setSubPage('layers')}
            drawAs={drawAs}
            pageRow={{
              value: settled.choices.page,
              choices: settled.pageChoices,
              // A hidden Background Layer refuses a new page too, and is the reason to show first.
              says: hiddenRefused
                ? HIDDEN_TEMPLATE_REFUSAL
                : checkingUpdate
                  ? CHECKING_UPDATE_MESSAGE
                  : refusal && [refusal, !noNewPage && makesNoTemplate(settled.choices) ? LINES_ONLY_MESSAGE : ''].filter(t => t !== '').join(' '),
              onPage: setPageChoice,
            }}
            working={working}
            onBack={() => setSubPage('main')}
          />
        </DropDownHost>
      </View>
    );
  }

  if (subPage === 'templates' && page && walls && layers) {
    const device: TemplatesDevice = {
      list: () => listTemplates(templateFilesDevice),
      remove: paths => deleteTemplates(templateFilesDevice, paths),
      rename: (path, name) => renameTemplate(templateFilesDevice, path, name),
      add: path => addTemplatePage(templateFilesDevice, {filePath: page.filePath, page: page.page}, path),
      make: (name, ticks, preview) => {
        // The save writes the note, so a template read after it saves first.
        openSaved.current = null;
        // After a Draw the plan is in the note already.
        return makeSavedTemplate(page, {name, ticks, changes: spent ? [] : changes, walls, pageLines, margin, edgeLayers: tickedIds, preview});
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

  const columns = mainColumns(pageWidth ?? win.width);
  const scrolls = win.width < SMALL_WINDOW;
  /** What is under the band: a list on a smaller Supernote, which scrolls when it is too high, else the views as they are. */
  const Body = scrolls ? ListWindow : React.Fragment;
  /**
   * The picture fills the width of its column, but gives up height when the rows and the room for a higher band need it;
   * on a page that scrolls it keeps its width. The height is rounded up, so a picture that fills the width keeps it.
   */
  const pictureRoom = scrolls ? Number.MAX_SAFE_INTEGER : win.height - PICTURE_TOP - UNDER_PICTURE_HEIGHT;
  const pictureFit = fitSize(page?.size ?? USUAL_PAGE, {width: columns.picture.width, height: pictureRoom});
  const pictureHeight = Math.ceil(pictureFit.height);
  /** How many panels are selected, in front of the page's sentence. Left out after a Draw that changed the note, whose sentences are the longest. */
  const countLine = loaded && !noLayers && !spent && !warning && notes.length === 0 ? selectionLine(selected.length) + '. ' : '';
  const reading = !loaded ? READING_PAGE_MESSAGE : page === null ? '' : READING_TEMPLATE_MESSAGE;
  const bandLine = pictureReading ? reading : working ? WORKING_OUT_MESSAGE : searching ? PANEL_SEARCH_MESSAGE : [countLine + pageLine, ...notes].filter(t => t !== '').join(' ');

  return (
    <View testID="main-page" style={styles.container} onStartShouldSetResponderCapture={dropTouch}>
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
          action={{label: DRAW_BUTTON_LABEL, on: canDraw, onPress: quick.after('draw', drawAs === 'template' && !linesOnly ? drawTemplate : draw)}}
        />
        {busy ? <StatusBand text={step ? step.label : DRAWING_MESSAGE} squares={drawBar()} /> : <StatusBand text={bandLine} warning={warning} onHelp={() => openPage('help')} />}
        <View testID="main-columns" style={styles.columns} onLayout={e => setPageWidth(e.nativeEvent.layout.width)}>
          <Body>
            <View testID="columns" style={styles.both}>
              <View testID="picture-column" style={{width: columns.picture.width}}>
                <View testID="picture-space" style={[styles.pictureSpace, {height: pictureHeight}]}>
                  <MainPagePicture
                    page={page?.size ?? null}
                    pictureUri={noPicture ? null : picture}
                    shades={selected.flatMap(p => p.rects)}
                    outlines={outlines}
                    onTap={tapped('picture tap', (t: Point, time?: number) => screenTap(t, time))}
                    onPictureShown={ok => !ok && setPictureFailed(true)}
                    line={held && !adding ? {held, slants: noSlant === '', snap, working, targets: heldTargets} : null}
                    onLine={tapped('move a line', moveLine)}
                    adding={canPlan && adding && plan ? {at: (p: Point) => penShown(lineAtPen(plan, pointsRef.current, p, adding, options.gaps[adding], snap), plan.page.size)} : null}
                    onPenAway={tapped('pen lifted outside the picture', () => setMessage(NO_PANEL_THERE_MESSAGE))}
                    working={working}
                    onFitted={logSizes}
                    holdsTouch={scrolls}
                    renderUnder={scale => <PlannedLinesView part="under" lines={shownLines} gone={gone} old={oldBorders.stretches} scale={scale} />}
                    renderOver={
                      page
                        ? scale => (
                            <>
                              <PageEdgeView page={page.size} scale={scale} />
                              {emptyArea ? <EmptyAreaView area={emptyArea} scale={scale} /> : null}
                              <KeptOutlinesView outlines={keptOutlines} scale={scale} />
                              <PlannedLinesView part="over" lines={shownLines} gone={gone} old={oldBorders.stretches} scale={scale} />
                              <ClearLabels labels={labels} scale={scale} />
                            </>
                          )
                        : undefined
                    }
                  />
                </View>
              </View>
              <SettingsColumn>
                <SideRow>
                  <ToolBar tools={tools} />
                </SideRow>
                {settingRows}
                <SideRow line={false}>
                  <Tools
                    on={canPlan}
                    grid={gridNow}
                    onNumbers={tapped('grid', (across: number, down: number) => placeWay({kind: 'grid', across, down}))}
                    outer={selected.length === 1 && selected[0].emptyPage === true}
                    held={adding ? null : held}
                    slants={noSlant === ''}
                    onStep={tapped('nudge a line', (part: 'from' | 'to' | 'angle' | 'across', by: 1 | -1) => held && moveLine({line: held.ref, nudge: part, by}))}
                  />
                </SideRow>
              </SettingsColumn>
            </View>
            <View testID="under-rows" style={styles.underRows}>
              <PanelsRow value={drawAs} onChange={quick.after('draw panels in', choosePanels)} />
              <OpenRow
                name={TEMPLATES_ROW}
                sentence={TEMPLATES_ROW_DESCRIPTION}
                // The save reads the page and its walls, so the row waits for the opening's reads.
                on={!busy && loaded && page !== null && walls !== null && layers !== null}
                onPress={() => openPage('templates')}
              />
              <OpenRow
                name={ROW_NAMES.layer}
                sentence={layerSentence}
                value={layerRowValue(layerPick, newLayerName, layers ?? [])}
                on={layers !== null && !noLayers && !noLayerUsed}
                onPress={() => openPage('layer')}
              />
              <OpenRow name={PAGE_SETUP_ROW} sentence={SETUP_ROW_SENTENCE} value={marginsValue(shownMargins ?? margin)} oneLine={win.width >= NARROW_WINDOW} on onPress={() => openPage('setup')} />
            </View>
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
  off: {opacity: OFF_OPACITY},
  // The colour squares, with "Mixed" beside them when the selected panels differ.
  colourRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  widthBox: {width: SETTING_DROP_WIDTH},
  mixed: {fontSize: TEXT_SIZE, color: BLACK},
});

export default App;
