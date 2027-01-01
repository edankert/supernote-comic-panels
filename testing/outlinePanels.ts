/** Panels as outlines for the tests of the plan on outlines (TASK-0199). */
import type {Point} from '../src/geometry';
import {sameMargins} from '../src/layouts';
import {cornersOf, type DrawnBy, type LooseLine, type Outline, type OutlinePage, type OutlineSide} from '../src/outlineShape';

/** A border that is there, 8 px wide and black unless said otherwise. */
export const border = (px = 8, by: DrawnBy = 'own', penColor = 0): OutlineSide => ({state: 'drawn', units: px * 96, penColor, by});

/** A panel with these corners, clockwise from the top left one, and the same border all round. */
export const panel = (id: string, corners: Point[], side = border()): Outline => ({id, corners, sides: corners.map(() => side)});
export const box = (id: string, left: number, top: number, right: number, bottom: number, side = border()): Outline => panel(id, cornersOf({left, top, right, bottom}), side);

/** A page 700 by 900 with these panels, and a margin of 60. */
export const pageWith = (panels: Outline[], loose: LooseLine[] = []): OutlinePage => ({size: {width: 700, height: 900}, margin: sameMargins(60), panels, loose});

/** Corners as short text, rounded to a tenth of a pixel: "0,0 100,0 100,200 0,200". */
export const text = (o: {corners: Point[]}): string => o.corners.map(p => [p.x, p.y].map(v => Math.round(v * 10) / 10 || 0).join(',')).join(' ');
