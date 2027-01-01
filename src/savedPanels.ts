/**
 * The panels that Draw with "Template" saves inside the picture it makes the background (TASK-0216, way A), so that the next
 * opening need not measure them. A second text block of the PNG, beside that of the shapes without a border (`shapeMark.ts`).
 * The text is part of the picture, so another background takes it away. No device calls.
 *
 * The text is `p1|<page width>x<page height>|<panels>|<check>`. Panels are separated by ";", their sides by "/", clockwise.
 * A side is "x,y,width,colour": the corner it starts at (exact, not rounded), its border's width in whole pixels and its pen
 * colour. `check` is FNV-1a over what stands before it.
 *
 * A panel is saved only when a reading of the painted picture would find it: else nothing is saved at all.
 * @format
 */
import type {DrawPanels} from './draw-panels';
import type {Point, Size} from './geometry';
import {MOST_SIDES} from './measureSides';
import {checkOf} from './shapeMark';

export const PANELS_BLOCK_KEYWORD = 'ComicPanels panels';
const VERSION = 'p1';

/** The template reading finds no border thinner than this, and no slanted one shorter than this, in page pixels. */
const LEAST_BORDER_PX = 4;
const LEAST_SLANTED_PX = 150;
/** How far a border must stay from the page edge: nearer, the open page beside it can read as a panel. */
const CLEAR_OF_EDGE_PX = 8;
/** No panel smaller than this each way is saved: the reading drops the smallest. */
const LEAST_PANEL_PX = 48;

/** One side: the corner it starts at, its width in pixels and its pen colour. */
export type SavedSide = {corner: Point; width: number; colour: number};
export type SavedPanels = {panels: SavedSide[][]} | {why: string};

const slanted = (a: Point, b: Point) => Math.abs(a.x - b.x) > 1 && Math.abs(a.y - b.y) > 1;

/** Why these panels cannot be saved exactly, or null. */
function notSaved({panels, lines, width, height}: DrawPanels): string | null {
  if (panels.length === 0) {
    return 'there is no panel';
  }
  if (lines.length > 0) {
    return 'a line is the side of no panel';
  }
  for (const p of panels) {
    if (p.kind !== 'sides') {
      return 'a border is not straight';
    }
    const {corners, sides} = p;
    const [xs, ys] = [corners.map(c => c.x), corners.map(c => c.y)];
    if (Math.max(...xs) - Math.min(...xs) < LEAST_PANEL_PX || Math.max(...ys) - Math.min(...ys) < LEAST_PANEL_PX) {
      return 'a panel is very small';
    }
    const out = CLEAR_OF_EDGE_PX + Math.max(...sides.map(s => s.width)) / 2;
    if (Math.min(...xs, ...ys) < out || Math.max(...xs) > width - out || Math.max(...ys) > height - out) {
      return 'a border is at the page edge';
    }
    const next = (i: number) => corners[(i + 1) % corners.length];
    if (corners.length !== 4 && (corners.length < 4 || corners.length > MOST_SIDES || corners.some((c, i) => slanted(c, next(i))))) {
      return 'a panel has neither four sides nor only level and upright ones';
    }
    // The reading can count the open page beside such a panel as a panel too.
    if (sides.some(s => !s.there)) {
      return 'a side of a panel has no border';
    }
    if (sides.some(s => s.width < LEAST_BORDER_PX)) {
      return 'a border is thinner than 4 px';
    }
    if (corners.some((c, i) => slanted(c, next(i)) && Math.hypot(next(i).x - c.x, next(i).y - c.y) < LEAST_SLANTED_PX)) {
      return 'a slanted border is short';
    }
  }
  return null;
}

/** The text of the block for what Draw paints, or why none is saved. */
export function panelsBlockText(draw: DrawPanels): {text: string} | {why: string} {
  const why = notSaved(draw);
  if (why !== null) {
    return {why};
  }
  const panels = draw.panels.map(p => (p.kind === 'sides' ? p.corners.map((c, i) => [c.x, c.y, p.sides[i].width, p.sides[i].colour].join()).join('/') : ''));
  const body = [VERSION, draw.width + 'x' + draw.height, panels.join(';')].join('|');
  return {text: body + '|' + checkOf(body)};
}

const NUMBER = /^-?[0-9]+(\.[0-9]+)?(e-?[0-9]+)?$/;

function sideOfText(text: string): SavedSide | null {
  const v = text.split(',').map(t => (NUMBER.test(t) ? Number(t) : NaN));
  return v.length === 4 && v.every(n => Number.isFinite(n)) ? {corner: {x: v[0], y: v[1]}, width: v[2], colour: v[3]} : null;
}

/** What the block says about a page of this size, or why it is not used. */
export function readPanelsBlock(text: string | null, page: Size): SavedPanels {
  if (text === null) {
    return {why: 'the background picture keeps no panels'};
  }
  const fields = text.split('|');
  if (fields[0] !== VERSION) {
    return {why: 'the panels in the picture are of an unknown version'};
  }
  if (fields.length !== 4 || fields[3] !== checkOf(fields.slice(0, 3).join('|'))) {
    return {why: 'the panels in the picture are damaged'};
  }
  if (fields[1] !== page.width + 'x' + page.height) {
    return {why: 'the panels in the picture are for a page of another size'};
  }
  const panels = fields[2].split(';').map(p => p.split('/').map(sideOfText));
  return panels.every(p => p.length >= 4 && p.every(s => s !== null && s.width >= LEAST_BORDER_PX)) ? {panels: panels as SavedSide[][]} : {why: 'the panels in the picture are damaged'};
}
