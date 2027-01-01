/**
 * The panels as Draw gets them (TASK-0197, TASK-0198): the one thing Draw takes from the plan. "Template" paints them as a
 * picture and "Layer" lays them as lines. Whoever plans the panels fills this in, so the planner can be replaced without
 * touching Draw. No device calls, and no import of the planner.
 *
 * Coordinates are continuous page pixels: pixel (x, y) covers x to x + 1. A border 8 px wide on the rows 100 to 107 has its
 * middle line at y 104. A line of this plugin with ends a and b and width W has its middle at a and b moved by
 * `penShift(W)` (`panel-picture.ts`).
 * @format
 */
import type {Point, Rect} from './geometry';

/** One side of a panel: its border's width in whole pixels, its pen colour, and whether the border is there (Border off). */
export type DrawSide = {width: number; colour: number; there: boolean};

/** A straight border line by the two ends of its middle line. */
export type DrawLine = {a: Point; b: Point; width: number; colour: number};

/**
 * A panel whose sides are straight. `corners` lie where the middle lines of its borders meet, clockwise on the page, at
 * least three of them; `sides[i]` runs from `corners[i]` to the next one. A side that is not there keeps its corners.
 */
export type OutlinedPanel = {kind: 'sides'; corners: Point[]; sides: DrawSide[]};

/**
 * A panel whose border cannot be given side by side. `inside` is the panel's inside. Its border is `lines` and, in a
 * picture, the ink of the old background at most `ring` px round the inside and in none of the areas of `without`.
 */
export type InkPanel = {kind: 'ink'; inside: Rect[]; ring: number; lines: DrawLine[]; without: Point[][]};

export type DrawPanel = OutlinedPanel | InkPanel;

/**
 * A panel whose borders are all taken off, as the mark on the note keeps it (`shapeMark.ts`): four corners, top left first
 * and clockwise, and the width each side gets back.
 */
export type KeptPanelShape = {corners: [Point, Point, Point, Point]; widths: {top: number; right: number; bottom: number; left: number}};

export type DrawPanels = {
  /** The page's size in pixels. */
  width: number;
  height: number;
  panels: DrawPanel[];
  /** Border lines that are the side of no panel here, such as a line on open page. */
  lines: DrawLine[];
  kept: KeptPanelShape[];
  /** Empty places found at the opening, by their corners: no panel there, and "Layer" keeps them free of white (TASK-0121). */
  open?: Point[][];
};
