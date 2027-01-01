/**
 * The panels of a page as the plan holds them and as Draw gets them (TASK-0197, TASK-0199): the one thing the two share.
 * Types only: no rules, no device calls, and no import from the planner or from Draw.
 *
 * All places are page pixels in line coordinates, as a pen line's points are: a level border at y with width W covers the
 * rows `linePixels(y, W)`. They may hold fractions; whoever draws a level or upright border rounds it to whole pixels.
 * @format
 */
import type {Point, Size} from './geometry';

/**
 * One side of a panel. `drawn`: the border is there. `off`: its border was taken off, and width and colour are kept for
 * when it comes back. `edge`: the panel ends at the edge of the page and has no border there.
 */
export type PanelSide = {state: 'drawn' | 'off' | 'edge'; widthPx: number; penColor: number};

/**
 * One panel. `corners` go round clockwise from the top left one, on the middle lines of its borders: four for most, more
 * for an L. `sides[i]` runs from `corners[i]` to the next corner, so there are as many sides as corners. `oldInk` is true
 * for a panel of an old template whose border is no straight line: its corners only go round it, and Draw takes its border
 * from the old picture. Such a panel cannot be cut, moved or merged.
 */
export type PanelOutline = {corners: Point[]; sides: PanelSide[]; oldInk?: true};

/** A straight border line that is no side of a panel, such as one in the margin. */
export type LooseLine = {a: Point; b: Point; widthPx: number; penColor: number};

/**
 * Every panel of the page, reading order, and the lines beside them. Two panels that share a border with no gap both have
 * it as a side, on the same place with the same width and colour; whoever draws it draws it once.
 */
export type PagePanels = {size: Size; panels: PanelOutline[]; loose: LooseLine[]};
