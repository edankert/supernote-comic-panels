/**
 * The words and pictures of the page "Comic Panels Help", which the "?" of the band opens (TASK-0099). A word in quotes is a
 * word of the screens, taken from the code that shows it. The icons are the pictures of toolPictures.ts, the same ones the toolbar
 * draws. Nothing is worked out before the page first asks for it, so opening the plugin takes no longer. No device calls.
 * @format
 */

import type {Point, Rect} from './geometry';
import type {HelpFigure, HelpLine, HelpPicture, HelpTopic} from './HelpPage';
import {BLACK, MARGIN} from './Look';
import {ACROSS_CHOICES, ADD_LINE_LABELS, DRAW_BUTTON_LABEL, GRID_ROW_NAMES, NEW_LAYER_LABEL, PAGE_SETUP_ROW, THIS_PAGE_COLUMN, NEW_PAGES_COLUMN, PANEL_LAYERS_ROW, ROW_NAMES, SELECTION_BUTTONS, SNAP_LABEL, TOOL_LABELS, DELETE_WORD, NEW_TILE, PANELS_ROW, RENAME_WORD, TEMPLATES_ROW, TEMPLATES_TITLE} from './plan';
import {GAP_ROW_NAME} from './GapsRow';
import {SETTING_NAMES} from './MainLayout';
import {TEMPLATE_LABEL} from './panels';
import {TEMPLATE_WALL_MIN_THICKNESS_PX} from './pixels';
import {DRAW_AS_CHOICES, PAGE_CHOICES} from './template';
import {TOOL_GROUPS, TOOL_NAMES, TOOL_SIZE} from './ToolBar';
import type {ToolName} from './toolIcons';
import {GREY_AREA, picturesFor} from './toolPictures';

/** The space HelpPage.tsx leaves between two pictures. */
const FIGURE_GAP = 20;
/** Buttons in a row of the help page: the longest row of the toolbar, so each row of icons is a row of the toolbar. */
const IN_ROW = 5;
/**
 * The least width of an icon's picture. Its name stands under it in that width. Five of them fit a Nomad's window of 749
 * (TASK-0168), where a name of two words may take two lines; on the A5 X2 each is wide enough for one.
 */
const ICON_ROOM = 120;

const line = (a: Point, b: Point, tone: HelpLine['tone']): HelpLine => ({a, b, tone});
const at = (x: number, y: number): Point => ({x, y});

/** The sides of a shape, from each corner to the next and back to the first. */
const outline = (tone: HelpLine['tone'], ...corners: Point[]): HelpLine[] => corners.map((c, i) => line(c, corners[(i + 1) % corners.length], tone));
const box = (r: Rect, tone: HelpLine['tone'] = 'ink') => outline(tone, at(r.left, r.top), at(r.right, r.top), at(r.right, r.bottom), at(r.left, r.bottom));
const grey = (r: Rect) => ({left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top});

/** A button as the toolbar shows it: a thin frame with the icon in its middle. */
function buttonFigure(name: ToolName, width: number): HelpFigure {
  const pictures = picturesFor();
  const size = pictures.iconSize;
  const place = {left: (TOOL_SIZE - size) / 2, top: (TOOL_SIZE - size) / 2, width: size, height: size};
  const area = pictures.greys[name];
  const images = [...(area ? [{...place, source: area, tint: GREY_AREA}] : []), {...place, source: pictures.icons[name], tint: BLACK}];
  const frame = box({left: 1, top: 1, right: TOOL_SIZE - 1, bottom: TOOL_SIZE - 1}, 'guide');
  return {picture: {width, height: TOOL_SIZE + 5, lines: frame, images}, text: TOOL_NAMES[name]};
}

/** An empty place of the toolbar, so the icons stand in the rows and columns of the toolbar (TASK-0111). */
const emptyFigure = (width: number): HelpFigure => ({picture: {width, height: TOOL_SIZE + 5, lines: []}});

/** The pictures of panels: two next to each other, with a gap of 12 between them. */
const WIDE = {width: 200, height: 130};
const BOTH: Rect = {left: 4, top: 8, right: 196, bottom: 122};
const LEFT: Rect = {...BOTH, right: 94};
const RIGHT: Rect = {...BOTH, left: 106};
const picture = (lines: HelpLine[], greys: Rect[] = []): HelpPicture => ({...WIDE, lines, greys: greys.map(grey)});

/** A round grip, drawn as eight short lines. */
const grip = (p: Point): HelpLine[] => outline('ink', ...Array.from({length: 8}, (_x, i) => at(p.x + 5 * Math.cos((i * Math.PI) / 4), p.y + 5 * Math.sin((i * Math.PI) / 4))));
/** A selected line from `a` to `b`: dashed, with a grip in the middle and one at each end. */
const selected = (a: Point, b: Point): HelpLine[] => [line(a, b, 'lasso'), ...[a, at((a.x + b.x) / 2, (a.y + b.y) / 2), b].flatMap(grip)];

const PAGE: Rect = {left: 2, top: 2, right: 148, bottom: 194};
const AREA: Rect = {left: 14, top: 14, right: 136, bottom: 182};
const pagePicture = (lines: HelpLine[], greys: Rect[] = []): HelpPicture => ({width: 200, height: 196, lines: [...box(PAGE, 'guide'), ...lines], greys: greys.map(grey)});

/** A scribble, for the user's own drawing in a panel. */
const SCRIBBLE = [at(24, 90), at(34, 44), at(46, 92), at(56, 40), at(66, 88), at(76, 50)];
const scribble = SCRIBBLE.slice(1).map((p, i) => line(SCRIBBLE[i], p, 'ink'));

const TEMPLATE = DRAW_AS_CHOICES.find(c => c.value === 'template')!.label;
const LINES = DRAW_AS_CHOICES.find(c => c.value === 'lines')!.label;
const UPDATE = PAGE_CHOICES.find(c => c.value === 'update')!.label;
const REMOVE_TOO = ACROSS_CHOICES.find(c => c.value === 'remove')!.label;
const {selectAll, deselectAll, merge, borderOff, clear, undo, redo} = SELECTION_BUTTONS;

function makeTopics(windowWidth: number): HelpTopic[] {
  const iconWidth = Math.max(ICON_ROOM, Math.floor((windowWidth - 2 * MARGIN - (IN_ROW - 1) * FIGURE_GAP) / IN_ROW));
  return [
    {
      name: 'The Buttons',
      figures: TOOL_GROUPS.flat().map(name => (name ? buttonFigure(name, iconWidth) : emptyFigure(iconWidth))),
      steps: ['A black button is in use. A grey button cannot be used now.', `"${selectAll}" is grey when every panel is selected, and "${deselectAll}" when nothing is selected.`],
    },
    {
      name: 'Start a Page',
      figures: [
        {picture: pagePicture(box(AREA, 'lasso'), [AREA]), text: 'A page with no panels'},
        {picture: pagePicture([...box({...AREA, bottom: 92}), ...box({...AREA, top: 104, right: 69}), ...box({...AREA, top: 104, left: 81})]), text: 'The same page after two lines'},
      ],
      steps: [
        'A page with no panels opens with one panel selected: the area inside the margins.',
        `Cut it with "${ADD_LINE_LABELS.stacked}" or "${ADD_LINE_LABELS.sideBySide}", or with "${TOOL_LABELS.grid}" and its "${GRID_ROW_NAMES.across}" and "${GRID_ROW_NAMES.down}".`,
        `Or tap "${TOOL_LABELS.layout}" and pick the panels of a whole page. It replaces every panel the page has.`,
        `"${PAGE_SETUP_ROW}" shows "${THIS_PAGE_COLUMN}" beside "${NEW_PAGES_COLUMN}". The arrow button copies left to right.`,
        `"${TOOL_LABELS.start}" plans to take away every line and white mark this plugin drew on the page.`,
      ],
    },
    {
      name: 'Add a Line',
      figures: [
        {picture: picture([...box(BOTH), line(at(100, BOTH.top), at(100, BOTH.bottom), 'lasso')], [BOTH]), text: 'While the pen is down'},
        {picture: picture([...box(LEFT), ...box(RIGHT)]), text: 'After the pen lifts'},
      ],
      steps: [
        `Tap "${ADD_LINE_LABELS.stacked}" or "${ADD_LINE_LABELS.sideBySide}". The button turns black.`,
        'Put the pen on the picture and move it. Lift it where the grey dashed line should stay.',
        'It cuts the selected panels it crosses, or every panel it crosses when none is selected.',
        `With "${SNAP_LABEL}" on, a line near a gap, a fraction or an outer border snaps there.`,
        'A snapped line turns solid black. A thin line across the page shows what it lines up with.',
      ],
    },
    {
      name: 'Move or Slant a Line',
      figures: [
        {picture: picture([...box(LEFT), ...box(RIGHT), ...selected(at(100, BOTH.top), at(100, BOTH.bottom))]), text: 'A selected line'},
        {
          picture: picture([
            ...outline('ink', at(BOTH.left, BOTH.top), at(114, BOTH.top), at(74, BOTH.bottom), at(BOTH.left, BOTH.bottom)),
            ...outline('ink', at(126, BOTH.top), at(BOTH.right, BOTH.top), at(BOTH.right, BOTH.bottom), at(86, BOTH.bottom)),
            ...selected(at(120, BOTH.top), at(80, BOTH.bottom)),
          ]),
          text: 'The same line, slanted',
        },
      ],
      steps: [
        'Tap a line to select it. It turns dashed and gets round grips.',
        'Drag a middle grip to move a line. An outer border comes off at the page edge, and drags back.',
        'Lines that line up move as one: those in selected panels you tap, else all of them.',
        'Drag an end grip to slant it. A slanted line snaps to gaps and corners beside it.',
        'For small steps, tap − and +. Those of X or Y move the whole line.',
      ],
    },
    {
      name: 'Select, Merge and Border off',
      figures: [
        {picture: picture([...box(LEFT), ...box(RIGHT)], [LEFT, RIGHT]), text: 'Two selected panels'},
        {picture: picture(box(BOTH)), text: `After "${merge}"`},
      ],
      steps: [
        `Tap a panel to select it, or unselect it. "${selectAll}" takes all, "${deselectAll}" none.`,
        `Select two or more panels that touch across a gap, then tap "${merge}" to make them one.`,
        `With a line selected, "${merge}" takes it off, and the panels beside it become one.`,
        `"${borderOff}" takes selected panels' borders off, not the drawing. Black, it puts them back.`,
        'It keeps its shape, outlined in grey. Tap the empty place to use it again.',
      ],
    },
    {
      name: 'Width, Colour and Gaps',
      figures: [
        {picture: picture([...box({...LEFT, right: 97}), ...box({...RIGHT, left: 103})]), text: 'A small gap'},
        {picture: picture([...box({...LEFT, right: 84}), ...box({...RIGHT, left: 116})]), text: 'A wide gap'},
      ],
      steps: [
        `With panels selected, "${SETTING_NAMES.width}" and "${SETTING_NAMES.colour}" change the borders of those panels.`,
        'With a line selected, they change the two borders beside its gap.',
        'With nothing selected, they change every planned line.',
        `"${GAP_ROW_NAME}" sets the space between panels, left to right, then top down. Tap a number to type.`,
        `What you pick is for this page. The arrow button on ${PAGE_SETUP_ROW} keeps it.`,
      ],
    },
    {
      name: 'Clear Drawing',
      figures: [
        {picture: picture([...box(LEFT), ...box(RIGHT), ...scribble], [LEFT]), text: 'A selected panel with drawing'},
        {picture: picture([...box(LEFT), ...box(RIGHT)]), text: `After "${DRAW_BUTTON_LABEL}"`},
      ],
      steps: [
        `Select the panels, then tap "${clear}".`,
        'Tick the layers to clear. The line at the top says how many items will go.',
        `Strokes that cross the border stay, unless you choose "${REMOVE_TOO}". Partly erased ones always stay.`,
        'Tap ‹ to plan it. Nothing is removed yet.',
        `"${DRAW_BUTTON_LABEL}" removes the drawing. The Supernote's undo may not bring it back, so copy the note first.`,
      ],
    },
    {
      name: 'Panel Layers and Draw on Layer',
      steps: [
        `Tap "${PAGE_SETUP_ROW}", then "${PANEL_LAYERS_ROW}". Tick the layers whose lines are borders of panels.`,
        `"${TEMPLATE_LABEL}" is the template of the page. When you hide it, it starts unticked.`,
        `Lines under ${TEMPLATE_WALL_MIN_THICKNESS_PX} px are no borders. A layer with your straight border lines starts ticked.`,
        `"${ROW_NAMES.layer}" picks the layer for new lines. It is grey when the choice changes nothing.`,
        `With "${NEW_LAYER_LABEL}", "${DRAW_BUTTON_LABEL}" makes a new layer with the name you type.`,
      ],
    },
    {
      name: 'Draw and Undo',
      steps: [
        `Everything you do is only a plan. The note changes when you tap "${DRAW_BUTTON_LABEL}".`,
        `"${undo}" in the toolbar takes back the last thing you planned, and "${redo}" brings it back.`,
        `The plugin closes after every "${DRAW_BUTTON_LABEL}". A dialog tells you when "${DRAW_BUTTON_LABEL}" did not finish, or its lines are off.`,
        'Tap undo once for new lines, once more for old ones, and once for a moved layer.',
        'A black triangle with an exclamation mark warns what Draw will do that you may not expect.',
      ],
    },
    {
      name: `${LINES} or ${TEMPLATE}`,
      steps: [
        `"${PANELS_ROW}", the first row under the picture, chooses "${LINES}" or "${TEMPLATE}" for this page.`,
        `With "${LINES}", "${DRAW_BUTTON_LABEL}" puts the panel lines on the layer under "${ROW_NAMES.layer}".`,
        `With "${TEMPLATE}", panels, your straight lines too, become a page's background the eraser leaves alone.`,
        `With "${UPDATE}", on ${PAGE_SETUP_ROW}, "${DRAW_BUTTON_LABEL}" may replace the page. Undo cannot take it back.`,
        `After "${DRAW_BUTTON_LABEL}" as "${TEMPLATE}", a panel without a border is worked out again and may differ.`,
      ],
    },
    {
      name: 'White Gaps',
      steps: [
        `With "${LINES}", "${DRAW_BUTTON_LABEL}" puts every panel border on one layer.`,
        'It fills gaps and margin with white and moves that layer to the top.',
        `A layer with your drawing gets no white and stays put. "${ROW_NAMES.layer}" says which.`,
        `With "${LINES}", no white goes inside a panel. The band names old borders that stay.`,
        `With "${TEMPLATE}", "${DRAW_BUTTON_LABEL}" moves the panel layer under your drawing.`,
      ],
    },
    {
      name: TEMPLATES_TITLE,
      steps: [
        `Tap "${TEMPLATES_ROW}", under "${PANELS_ROW}", to see the templates you saved.`,
        `Tap "${NEW_TILE}" to save this page. Type a name and tick what goes into the picture.`,
        'The picture holds the planned lines too. Saving draws nothing on this page.',
        'Tap a saved template to add a page with it after this one. Undo cannot remove it.',
        `Hold a template to choose several. Then "${RENAME_WORD}" or "${DELETE_WORD}" them.`,
      ],
    },
  ];
}

/** The topics as last worked out, and the width of the window they are for. */
let made: {width: number; topics: HelpTopic[]} | null = null;

/** The topics for a window of this width. They are worked out at the first call, and again only for another width. */
export function helpTopics(windowWidth: number): HelpTopic[] {
  if (made?.width !== windowWidth) {
    made = {width: windowWidth, topics: makeTopics(windowWidth)};
  }
  return made.topics;
}
