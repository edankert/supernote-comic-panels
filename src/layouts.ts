/**
 * The panel layouts, and splitting one panel in two. Pure functions of a page size, margins and gaps: no Supernote APIs,
 * so they are unit-tested. Coordinates are page pixels (origin top-left); a panel is the rectangle its four border lines
 * run along, in whole pixels.
 */
import type {Rect, Size} from './geometry';

export type LayoutId =
  | 'one'
  | 'rows2'
  | 'rows3'
  | 'rows4'
  | 'cols2'
  | 'grid2x2'
  | 'grid2x3'
  | 'grid3x3'
  | 'grid2x4'
  | 'wideTop'
  | 'wideBottom'
  | 'tallLeft';

/** A panel's place on the layout's grid: its first row and column, and how many rows and columns it spans. */
type Cell = {row: number; col: number; rows: number; cols: number};

export type Layout = {id: LayoutId; label: string; rows: number; cols: number; cells: Cell[]};

const full = (rows: number, cols: number): Cell[] => {
  const cells: Cell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      cells.push({row, col, rows: 1, cols: 1});
    }
  }
  return cells;
};

export const LAYOUTS: Layout[] = [
  {id: 'one', label: 'One panel', rows: 1, cols: 1, cells: full(1, 1)},
  {id: 'rows2', label: '2 rows', rows: 2, cols: 1, cells: full(2, 1)},
  {id: 'rows3', label: '3 rows', rows: 3, cols: 1, cells: full(3, 1)},
  {id: 'rows4', label: '4 rows', rows: 4, cols: 1, cells: full(4, 1)},
  {id: 'cols2', label: '2 columns', rows: 1, cols: 2, cells: full(1, 2)},
  {id: 'grid2x2', label: '2 x 2', rows: 2, cols: 2, cells: full(2, 2)},
  {id: 'grid2x3', label: '2 columns x 3 rows', rows: 3, cols: 2, cells: full(3, 2)},
  {id: 'grid3x3', label: '3 x 3', rows: 3, cols: 3, cells: full(3, 3)},
  {id: 'grid2x4', label: '2 columns x 4 rows', rows: 4, cols: 2, cells: full(4, 2)},
  {
    id: 'wideTop',
    label: 'Wide on top, two below',
    rows: 2,
    cols: 2,
    cells: [
      {row: 0, col: 0, rows: 1, cols: 2},
      {row: 1, col: 0, rows: 1, cols: 1},
      {row: 1, col: 1, rows: 1, cols: 1},
    ],
  },
  {
    id: 'wideBottom',
    label: 'Two above, wide at the bottom',
    rows: 2,
    cols: 2,
    cells: [
      {row: 0, col: 0, rows: 1, cols: 1},
      {row: 0, col: 1, rows: 1, cols: 1},
      {row: 1, col: 0, rows: 1, cols: 2},
    ],
  },
  {
    id: 'tallLeft',
    label: 'Tall on the left, two at the right',
    rows: 2,
    cols: 2,
    cells: [
      {row: 0, col: 0, rows: 2, cols: 1},
      {row: 0, col: 1, rows: 1, cols: 1},
      {row: 1, col: 1, rows: 1, cols: 1},
    ],
  },
];

/** The four margins of the empty page, in page pixels: the space between each edge of the page and the new panels. */
export type Margins = {top: number; left: number; bottom: number; right: number};
/** The widest margin the Margins numbers take, in page pixels; the narrowest is 0. */
export const MARGIN_MAX = 600;
/** The same margin on all four sides. */
export function sameMargins(px: number): Margins {
  return {top: px, left: px, bottom: px, right: px};
}
/** The margins the plugin starts on each time it is started: 120 px on every side. */
export const DEFAULT_MARGINS: Margins = sameMargins(120);

/**
 * The two gaps between new panels, in page pixels, each measured between the middles of the two borders: `sideBySide`
 * between panels side by side (between columns), `stacked` between panels one above the other (between rows). The keys
 * are the values of SplitDirection, so a cut's gap is `gaps[direction]`.
 */
export type Gaps = {sideBySide: number; stacked: number};
/** The same gap both ways. */
export function sameGaps(px: number): Gaps {
  return {sideBySide: px, stacked: px};
}
/** Two gaps, or one gap for both ways. */
export function gapsOf(gap: number | Gaps): Gaps {
  return typeof gap === 'number' ? sameGaps(gap) : gap;
}
/** The narrowest and widest gap the Gap numbers take, in page pixels. */
export const GAP_MIN = 12;
export const GAP_MAX = 96;
/** The gaps the plugin starts on each time it is started: 48 px both ways. */
export const DEFAULT_GAPS: Gaps = sameGaps(48);

export function layoutById(id: LayoutId): Layout {
  return LAYOUTS.find(l => l.id === id) ?? LAYOUTS[0];
}

/**
 * The panels of a layout, in reading order (top to bottom, then left to right). The page less the four margins is cut into
 * equal columns and rows, with the side-by-side gap between columns and the one-above-the-other gap between rows (one
 * number is both); a panel that spans two cells takes the gap between them too. Edges are whole pixels, and every gap is
 * exactly as wide as its value.
 */
export function layoutPanels(page: Size, margins: Margins, gap: number | Gaps, id: LayoutId): Rect[] {
  const layout = layoutById(id);
  const area = {left: margins.left, top: margins.top, right: page.width - margins.right, bottom: page.height - margins.bottom};
  return placeCells(area, layout.rows, layout.cols, layout.cells, gap);
}

/**
 * The panels of a grid of `rows` by `cols` cells laid over a rectangle, in reading order. The rectangle is cut into equal
 * columns with the side-by-side gap between them, and equal rows with the one-above-the-other gap between them; a panel
 * that spans two cells takes the gap between them too. The outer edges of the outer panels are the rectangle's own edges.
 * Edges are whole pixels when the rectangle's are.
 */
function placeCells(area: Rect, rows: number, cols: number, cells: Cell[], gap: number | Gaps): Rect[] {
  const {sideBySide: across, stacked: down} = gapsOf(gap);
  const colWidth = (area.right - area.left - (cols - 1) * across) / cols;
  const rowHeight = (area.bottom - area.top - (rows - 1) * down) / rows;
  // The last column and row end on the area's own edge, also when that edge lies on half a pixel: a panel measured to the
  // pixel can have a border of odd thickness on one side and even on the other (TASK-0021).
  const x = (col: number, end: boolean) => (end && col === cols - 1 ? area.right : area.left + Math.round((col + (end ? 1 : 0)) * colWidth) + col * across);
  const y = (row: number, end: boolean) => (end && row === rows - 1 ? area.bottom : area.top + Math.round((row + (end ? 1 : 0)) * rowHeight) + row * down);
  return cells
    .map(c => ({
      left: x(c.col, false),
      top: y(c.row, false),
      right: x(c.col + c.cols - 1, true),
      bottom: y(c.row + c.rows - 1, true),
    }))
    .sort((a, b) => a.top - b.top || a.left - b.left);
}

/** A layout fitted inside a panel: the same panels as on a page, with the panel's border where the margin was. */
export function fitLayout(panel: Rect, gap: number | Gaps, id: LayoutId): Rect[] {
  const layout = layoutById(id);
  return placeCells(panel, layout.rows, layout.cols, layout.cells, gap);
}

/** The most panels across, and down, that the Grid way to split offers. */
export const GRID_MAX = 6;

/** A panel cut into `across` columns and `down` rows of equal panels, with the gaps between them, in reading order. */
export function gridPanels(panel: Rect, across: number, down: number, gap: number | Gaps): Rect[] {
  const cols = Math.max(1, Math.round(across));
  const rows = Math.max(1, Math.round(down));
  const cells: Cell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      cells.push({row, col, rows: 1, cols: 1});
    }
  }
  return placeCells(panel, rows, cols, cells, gap);
}

/** A small page for the picture of a layout on the screen. */
export const PREVIEW_SIZE: Size = {width: 66, height: 90};

/** The panels of a layout on the small page, for the picture next to its name. */
export function layoutPreview(id: LayoutId): Rect[] {
  return layoutPanels(PREVIEW_SIZE, sameMargins(4), 4, id);
}

/** The four border lines of a panel as point pairs: top, right, bottom, left, each meeting the next at a corner. */
export function panelLines(r: Rect): {part: string; points: {x: number; y: number}[]}[] {
  const side = (name: string, a: [number, number], b: [number, number]) => ({part: name, points: [{x: a[0], y: a[1]}, {x: b[0], y: b[1]}]});
  return [
    side('top', [r.left, r.top], [r.right, r.top]),
    side('right', [r.right, r.top], [r.right, r.bottom]),
    side('bottom', [r.right, r.bottom], [r.left, r.bottom]),
    side('left', [r.left, r.bottom], [r.left, r.top]),
  ];
}

// ---- Splitting one panel --------------------------------------------------------------------------------------------

export type SplitDirection = 'sideBySide' | 'stacked';

/**
 * The two panels a panel becomes. The first is the left (or upper) one and takes `share` of the room that is left after the
 * gap. The outer edges stay where they were. Null when a panel would be less than 1 px wide.
 */
export function splitPanel(panel: Rect, direction: SplitDirection, share: number, gap: number): [Rect, Rect] | null {
  if (direction === 'sideBySide') {
    const first = Math.round((panel.right - panel.left - gap) * share);
    if (first < 1 || panel.right - panel.left - gap - first < 1) {
      return null;
    }
    const edge = panel.left + first;
    return [
      {...panel, right: edge},
      {...panel, left: edge + gap},
    ];
  }
  const first = Math.round((panel.bottom - panel.top - gap) * share);
  if (first < 1 || panel.bottom - panel.top - gap - first < 1) {
    return null;
  }
  const edge = panel.top + first;
  return [
    {...panel, bottom: edge},
    {...panel, top: edge + gap},
  ];
}
