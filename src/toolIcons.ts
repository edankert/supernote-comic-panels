/**
 * The names of the tools of the toolbar, and the small pictures beside "Gap" in the settings column as lines from a point to a
 * point (TASK-0149). The icons of the toolbar themselves are picture files (toolPictures.ts, TASK-0171). No device calls and
 * no React in this file.
 * @format
 */

import type {Point} from './geometry';

export type IconLine = {a: Point; b: Point; tone: 'ink'};

/** The tools of the toolbar. */
export type ToolName = 'stacked' | 'sideBySide' | 'grid' | 'merge' | 'snap' | 'selectAll' | 'deselectAll' | 'clear' | 'borderOff' | 'undo' | 'redo' | 'start' | 'layout';

// ---- The pictures beside "Gap" in the settings column (TASK-0149) --------------------------------------------------

/** The size of each of the two pictures, in screen units: two panels side by side, and the same turned a quarter. */
export const GAP_ICON_SIZES = {sideBySide: {width: 34, height: 26}, stacked: {width: 26, height: 34}};

const ink = (ax: number, ay: number, bx: number, by: number): IconLine => ({a: {x: ax, y: ay}, b: {x: bx, y: by}, tone: 'ink'});
/** The four sides of a panel. */
const panel = (left: number, right: number): IconLine[] => [ink(left, 1, right, 1), ink(right, 1, right, 25), ink(right, 25, left, 25), ink(left, 25, left, 1)];
/** Two panels next to each other with a double arrow across the gap between them. */
const BESIDE: IconLine[] = [...panel(1, 8), ...panel(26, 33), ink(11, 13, 23, 13), ink(11, 13, 15, 9), ink(11, 13, 15, 17), ink(23, 13, 19, 9), ink(23, 13, 19, 17)];
const turned = (p: {x: number; y: number}) => ({x: p.y, y: p.x});

export const GAP_ICONS: Record<'sideBySide' | 'stacked', IconLine[]> = {
  sideBySide: BESIDE,
  stacked: BESIDE.map(l => ({...l, a: turned(l.a), b: turned(l.b)})),
};
