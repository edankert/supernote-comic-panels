/**
 * Remembers where a tap finds no panel because the empty space there reaches all four edges of the page (TASK-0076). The
 * panel finder in panels.ts keeps the panels it found for each set of walls, but not such spaces, so every tap in the
 * margin, and every look round a border near the margin, flood-filled the whole space again. Here that space is kept for
 * each set of walls, keyed by the walls object itself: new walls start with nothing remembered, and the spaces go with the
 * walls they belong to.
 */
import type {Point} from './geometry';
import {findPanel as findPanelOnWalls, panelIsKnown, type PanelFind} from './panels';
import {cellIn, cellOf, floodFill, nearestEmptyCell, type CellGrid} from './pixels';

/**
 * The panels found on walls of one family: walls worked out from each other for one page (`src/stepWalls.ts`). Each is
 * kept with the walls it was found on.
 */
type Found = Extract<PanelFind, {kind: 'panel'}>;
const families = new WeakMap<CellGrid, {found: {panel: Found; walls: CellGrid}[]}>();

/** How many panels a family keeps, the last found first. */
const FAMILY_KEEP = 200;

/**
 * Puts walls in the family of other walls. A panel found on walls of the family is the panel on these walls too when the
 * cells of its box, one cell wider all round, are the same on both: the fill from an empty cell in it then meets the same
 * cells and the same walls round them, and fills the same small shapes inside.
 */
export function carryPanels(from: CellGrid, to: CellGrid, changed: Box[]): void {
  cameFrom.set(to, {from, changed});
  let family = families.get(from);
  if (!family) {
    family = {found: []};
    families.set(from, family);
  }
  families.set(to, family);
}

/** A box of cells: first and last column and row. */
type Box = {c0: number; c1: number; r0: number; r1: number};

/** For walls worked out from other walls, those walls and the boxes of cells outside which nothing differs. */
const cameFrom = new WeakMap<CellGrid, {from: CellGrid; changed: Box[]}>();

/** How many walls back a space reaching every edge is looked for. */
const OPEN_STEPS = 24;

/**
 * The space reaching all four edges that holds the point's empty cell, found before on walls these walls were worked out
 * from, when it is still that space here: no cell that differs lies in it or next to it. Then its cells are still empty and
 * the walls round it are still walls, so the fill from the point meets the same cells. Null otherwise.
 */
function carriedOpen(walls: CellGrid, p: Point): CellGrid | null {
  const at = cellOf(walls, p);
  if (!at || walls.cells[at.row * walls.cols + at.col] !== 0) {
    return null;
  }
  const i = at.row * walls.cols + at.col;
  const {cols, rows} = walls;
  const changed: Box[] = [];
  let link = cameFrom.get(walls);
  for (let k = 0; link && k < OPEN_STEPS; k++) {
    changed.push(...link.changed);
    const old: CellGrid = link.from;
    link = cameFrom.get(old);
    if (old.cols !== cols || old.rows !== rows || old.cell !== walls.cell) {
      return null;
    }
    const space = (openSpaces.get(old) ?? []).find(s => s.cells[i] === 1);
    if (!space) {
      continue;
    }
    const near = (c: number, r: number) =>
      space.cells[r * cols + c] === 1 || (c > 0 && space.cells[r * cols + c - 1] === 1) || (c < cols - 1 && space.cells[r * cols + c + 1] === 1) || (r > 0 && space.cells[(r - 1) * cols + c] === 1) || (r < rows - 1 && space.cells[(r + 1) * cols + c] === 1);
    for (const b of changed) {
      for (let r = Math.max(0, b.r0); r <= Math.min(rows - 1, b.r1); r++) {
        for (let c = Math.max(0, b.c0); c <= Math.min(cols - 1, b.c1); c++) {
          if (old.cells[r * cols + c] !== walls.cells[r * cols + c] && near(c, r)) {
            return null;
          }
        }
      }
    }
    return space;
  }
  return null;
}

/** True when two walls hold the same cells in a box of cells. */
function sameIn(a: CellGrid, b: CellGrid, c0: number, c1: number, r0: number, r1: number): boolean {
  const {cols} = a;
  for (let r = r0; r <= r1; r++) {
    for (let i = r * cols + c0, end = r * cols + c1; i <= end; i++) {
      if (a.cells[i] !== b.cells[i]) {
        return false;
      }
    }
  }
  return true;
}

/** The panel found before on walls of the family that holds the point's empty cell, when its cells are the same here. */
function carried(walls: CellGrid, p: Point): Found | null {
  const family = families.get(walls);
  const at = family && cellOf(walls, p);
  if (!family || !at || walls.cells[at.row * walls.cols + at.col] !== 0) {
    return null;
  }
  const i = at.row * walls.cols + at.col;
  const {cols, rows, cell} = walls;
  for (const {panel, walls: then} of family.found) {
    if (panel.region.cells[i] !== 1 || then.cols !== cols || then.rows !== rows || then.cell !== cell) {
      continue;
    }
    const c0 = Math.max(0, Math.floor(panel.bounds.left / cell) - 1);
    const c1 = Math.min(cols - 1, Math.ceil(panel.bounds.right / cell));
    const r0 = Math.max(0, Math.floor(panel.bounds.top / cell) - 1);
    const r1 = Math.min(rows - 1, Math.ceil(panel.bounds.bottom / cell));
    if (then === walls || sameIn(then, walls, c0, c1, r0, r1)) {
      return panel;
    }
  }
  return null;
}

const tally = {carried: 0, carriedOpen: 0, panel: 0, open: 0, other: 0};

/** How many answers were carried from other walls, and how many were filled: a panel, a space reaching every edge, other. */
export function findCounts(): typeof tally {
  return {...tally};
}

/**
 * The panels answered on each set of walls, carried or found, in the order they were answered. The finder of panels.ts
 * answers a point in a panel it found before with that panel, also a point on a wall inside it; a carried panel is
 * answered the same way, so the answers do not depend on whether a panel was carried or found.
 */
const answered = new WeakMap<CellGrid, Found[]>();

/** The panel answered before on these walls whose cells hold the point, or null. */
function answeredAt(walls: CellGrid, p: Point): Found | null {
  return (answered.get(walls) ?? []).find(f => cellIn(f.region, p)) ?? null;
}

/** Keeps a panel found on these walls, so other walls of the family can carry it. */
function keepFound(walls: CellGrid, found: PanelFind): void {
  if (found.kind === 'panel') {
    const list = answered.get(walls) ?? [];
    if (!list.includes(found)) {
      answered.set(walls, [...list, found]);
    }
  }
  const family = families.get(walls);
  if (family && found.kind === 'panel' && !family.found.some(f => f.panel === found)) {
    family.found.unshift({panel: found, walls});
    family.found.length = Math.min(family.found.length, FAMILY_KEEP);
  }
}

/** For each set of walls, the empty spaces found to reach all four edges of the page. */
const openSpaces = new WeakMap<CellGrid, CellGrid[]>();

const WHOLE_PAGE: PanelFind = {kind: 'none', reason: 'whole-page'};

/** True when the point's own cell is empty and lies in a space found before to reach all four edges. */
function inOpenSpace(walls: CellGrid, p: Point): boolean {
  const spaces = openSpaces.get(walls);
  const at = spaces && cellOf(walls, p);
  if (!spaces || !at) {
    return false;
  }
  const i = at.row * walls.cols + at.col;
  // On a wall cell the finder starts from the nearest empty cell, which may lie in another space, so it is asked again.
  return walls.cells[i] === 0 && spaces.some(s => s.cells[i] === 1);
}

/**
 * The same answer as `findPanel` in panels.ts. A point whose own empty cell lies in a space found before to reach all four
 * edges is answered "whole-page" at once; when the finder answers "whole-page" for a new space, that space is remembered.
 */
export function findPanel(walls: CellGrid, p: Point): PanelFind {
  if (inOpenSpace(walls, p)) {
    return WHOLE_PAGE;
  }
  const before = answeredAt(walls, p);
  if (before) {
    return before;
  }
  const kept = carried(walls, p);
  if (kept) {
    tally.carried++;
    keepFound(walls, kept);
    return kept;
  }
  const space = carriedOpen(walls, p);
  if (space) {
    tally.carriedOpen++;
    openSpaces.set(walls, [...(openSpaces.get(walls) ?? []), space]);
    return WHOLE_PAGE;
  }
  const found = findPanelOnWalls(walls, p);
  tally[found.kind === 'panel' ? 'panel' : found.kind === 'none' && found.reason === 'whole-page' ? 'open' : 'other']++;
  keepFound(walls, found);
  if (found.kind === 'none' && found.reason === 'whole-page') {
    // The finder flood-filled from this cell and reached every edge; the same fill is kept.
    const start = cellOf(walls, p);
    const open = start && nearestEmptyCell(walls, start);
    if (open) {
      openSpaces.set(walls, [...(openSpaces.get(walls) ?? []), floodFill(walls, open)]);
    }
  }
  return found;
}

/** True when `findPanel` answers the point with no search: a panel found before, or a space found before to reach every edge. */
export function answerIsKnown(walls: CellGrid, p: Point): boolean {
  return panelKnown(walls, p) || inOpenSpace(walls, p);
}

/** True when `findPanel` answers the point with a panel answered before on these walls, found or carried. */
export function panelKnown(walls: CellGrid, p: Point): boolean {
  return panelIsKnown(walls, p) || answeredAt(walls, p) !== null;
}
