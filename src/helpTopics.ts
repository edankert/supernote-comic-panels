/**
 * The words and pictures of the page "Comic Panels Help", which the "?" of the band opens (TASK-0099). A word in quotes is a
 * word of the screens, taken from the code that shows it. The icons are the pictures of toolPictures.ts, the same ones the toolbar
 * draws. Nothing is worked out before the page first asks for it, so opening the plugin takes no longer. No device calls.
 * @format
 */

import type {Point, Rect} from './geometry';
import type {HelpFigure, HelpLine, HelpPicture, HelpTopic} from './HelpPage';
import {BLACK, MARGIN} from './Look';
import {ACROSS_CHOICES, ADD_LINE_LABELS, DRAW_BUTTON_LABEL, GAP_NAMES, SECTION_NAMES, GRID_ROW_NAMES, NEW_LAYER_LABEL, PAGE_SETUP_ROW, THIS_PAGE_COLUMN, NEW_PAGES_COLUMN, PANEL_LAYERS_ROW, ROW_NAMES, ANGLE_NAME, SELECTED_NAME, SELECTION_BUTTONS, SNAP_LABEL, TOOL_LABELS, DELETE_WORD, NEW_TILE, PANELS_ROW, RENAME_WORD, TEMPLATES_ROW, TEMPLATES_TITLE} from './plan';
import {BACKUP_ROW} from './backup';
import {SETTING_NAMES} from './MainLayout';
import {TEMPLATE_LABEL} from './panels';
import {TEMPLATE_WALL_MIN_THICKNESS_PX} from './pixels';
import {DRAW_AS_CHOICES} from './template';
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

/** A round point of a line, drawn as eight short lines. */
const grip = (p: Point, radius: number): HelpLine[] => outline('ink', ...Array.from({length: 8}, (_x, i) => at(p.x + radius * Math.cos((i * Math.PI) / 4), p.y + radius * Math.sin((i * Math.PI) / 4))));
/** A selected line from `a` to `b`: dashed, with a point at each end and the larger, selected one in the middle. */
const selected = (a: Point, b: Point): HelpLine[] => [line(a, b, 'lasso'), ...grip(a, 4), ...grip(at((a.x + b.x) / 2, (a.y + b.y) / 2), 7), ...grip(b, 4)];
/** The dotted lines at the page margins, from one page side to the other. */
const margins = (): HelpLine[] => [
  ...[AREA.top, AREA.bottom].map(y => line(at(PAGE.left, y), at(PAGE.right, y), 'lasso')),
  ...[AREA.left, AREA.right].map(x => line(at(x, PAGE.top), at(x, PAGE.bottom), 'lasso')),
];

const PAGE: Rect = {left: 2, top: 2, right: 148, bottom: 194};
const AREA: Rect = {left: 14, top: 14, right: 136, bottom: 182};
const pagePicture = (lines: HelpLine[], greys: Rect[] = []): HelpPicture => ({width: 200, height: 196, lines: [...box(PAGE, 'guide'), ...lines], greys: greys.map(grey)});

/** A scribble, for the user's own drawing in a panel. */
const SCRIBBLE = [at(24, 90), at(34, 44), at(46, 92), at(56, 40), at(66, 88), at(76, 50)];
const scribble = SCRIBBLE.slice(1).map((p, i) => line(SCRIBBLE[i], p, 'ink'));

const TEMPLATE = DRAW_AS_CHOICES.find(c => c.value === 'template')!.label;
const LINES = DRAW_AS_CHOICES.find(c => c.value === 'lines')!.label;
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
        {picture: pagePicture(margins(), [AREA]), text: 'A page with no panels'},
        {picture: pagePicture([...box({...AREA, bottom: 92}), ...box({...AREA, top: 104, right: 69}), ...box({...AREA, top: 104, left: 81})]), text: 'The same page after two lines'},
      ],
      steps: [
        'A page with no panels opens with one panel selected: the area inside the dotted margin lines.',
        `Cut it with "${ADD_LINE_LABELS.stacked}" or "${ADD_LINE_LABELS.sideBySide}", or with "${TOOL_LABELS.grid}" and its "${GRID_ROW_NAMES.across}" and "${GRID_ROW_NAMES.down}".`,
        `Or tap "${TOOL_LABELS.layout}" and pick the panels of a whole page. It replaces every panel the page has.`,
        `"${PAGE_SETUP_ROW}" shows "${THIS_PAGE_COLUMN}" beside "${NEW_PAGES_COLUMN}". The arrows → and ← copy all values across.`,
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
        'Move the pen over the picture; its place shows beside it. Lift where the line should stay.',
        'It cuts the selected panels it crosses, or every panel it crosses when none is selected.',
        `With "${SNAP_LABEL}" on, a line near a gap, a fraction or an outer border snaps to its mark.`,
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
        'Tap a line to select it. It gets three round points; the large black one is selected.',
        'Drag the middle point to move a line. An outer border comes off at the page edge, and drags back.',
        'Lines that line up move as one: those in selected panels you tap, else all of them.',
        'Tap or drag an end to select it. A dragged end snaps to gaps, corners and round angles.',
        `"${SELECTED_NAME}": − and + move the point by 1 px. "${ANGLE_NAME}": to whole degrees.`,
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
        `With panels selected, "${SETTING_NAMES.width}", "${SETTING_NAMES.colour}" and "${SECTION_NAMES.gaps}" change those panels' borders.`,
        'With a line selected, they change its borders; with nothing selected, every planned line.',
        `Under "${SECTION_NAMES.gaps}", "${GAP_NAMES.stacked}" is between panels on top of each other, "${GAP_NAMES.sideBySide}" between neighbouring panels.`,
        'Tap a number to type it.',
        `What you pick is for this page. The arrow → on ${PAGE_SETUP_ROW} keeps it.`,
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
        `Tap "${PANEL_LAYERS_ROW}", under the picture. Tick the layers whose lines are borders of panels.`,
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
        `The plugin closes after every "${DRAW_BUTTON_LABEL}". A dialog tells you when "${DRAW_BUTTON_LABEL}" did not finish.`,
        'Tap undo once for new lines, once more for old ones, and once for a moved layer.',
        'A black triangle with an exclamation mark warns what Draw will do that you may not expect.',
      ],
    },
    {
      name: `${LINES} or ${TEMPLATE}`,
      steps: [
        `"${PANELS_ROW}", the first row under the picture, chooses "${LINES}" or "${TEMPLATE}" for this page.`,
        `With "${LINES}", "${DRAW_BUTTON_LABEL}" puts lines on "${ROW_NAMES.layer}" and offers a white template.`,
        `With "${TEMPLATE}", the panels replace the page's background. The eraser leaves it alone.`,
        `"${DRAW_BUTTON_LABEL}" as "${TEMPLATE}" changes this page. Undo cannot take it back; "${BACKUP_ROW}" keeps the old note.`,
        `A panel without a border keeps its shape after "${DRAW_BUTTON_LABEL}", with "${LINES}" and with "${TEMPLATE}".`,
      ],
    },
    {
      name: 'White Gaps',
      steps: [
        `With "${LINES}", "${DRAW_BUTTON_LABEL}" puts every panel border on one layer.`,
        'It fills gaps and margin with white and moves that layer to the top.',
        `A layer with your drawing gets no white and stays put. "${ROW_NAMES.layer}" says which.`,
        `With "${LINES}", no white goes inside a panel. The band names old borders that stay.`,
        `With "${TEMPLATE}", no line goes on a layer, and your drawing stays.`,
      ],
    },
    {
      name: TEMPLATES_TITLE,
      steps: [
        `Tap "${TEMPLATES_ROW}", under the picture, to see the templates you saved.`,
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
