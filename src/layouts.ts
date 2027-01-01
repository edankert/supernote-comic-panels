/**
 * The panel layouts, and splitting one panel in two. Pure functions of a page size, margins and gaps: no Supernote APIs,
 * so they are unit-tested. Coordinates are page pixels (origin top-left); a panel is the rectangle its four border lines
 * run along, in whole pixels.
 */
import type {Rect, Size} from './geometry';

/** A layout's name in the plan and in the device log: its set and its picture, such as "up:AB/AC". */
export type LayoutId = string;

/** A panel's place on the layout's grid: its first row and column, and how many rows and columns it spans. */
type Cell = {row: number; col: number; rows: number; cols: number};

/** The sections of the Layout page, in their order: by number of rows, then panels over more than one row. */
export const LAYOUT_SECTIONS = ['1 row', '2 rows', '3 rows', '4 rows', 'Tall and large'] as const;
export type LayoutSection = (typeof LAYOUT_SECTIONS)[number];

export type Layout = {id: LayoutId; label: string; section: LayoutSection; rows: number; cols: number; cells: Cell[]};

/**
 * A layout from its picture: one word for each row of the grid, split by "/", and one letter for each panel. "AB/AC" is a
 * tall panel on the left with two beside it. The cells are in the order of the letters.
 */
function drawn(set: 'up' | 'wide', picture: string, section: LayoutSection, label: string): Layout {
  const lines = picture.split('/');
  const cells = [...new Set(lines.join(''))].sort().map(letter => {
    const rows = lines.flatMap((line, row) => (line.includes(letter) ? [row] : []));
    const line = lines[rows[0]];
    const col = line.indexOf(letter);
    return {row: rows[0], col, rows: rows.length, cols: line.lastIndexOf(letter) - col + 1};
  });
  return {id: `${set}:${picture}`, label, section, rows: lines.length, cols: lines[0].length, cells};
}

const ORDINALS = ['first', 'second', 'third', 'fourth'];
const listed = (items: (string | number)[]) => (items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]);

/**
 * A layout of rows of panels side by side. A row of the picture that is written twice is one row twice as high. Its name for
 * a screen reader says the panels in each row, from the top, and then what is uneven: the widths within a row, and a row
 * that is higher.
 */
function inRows(set: 'up' | 'wide', picture: string): Layout {
  const lines = picture.split('/');
  const rows = lines.filter((line, i) => line !== lines[i - 1]);
  const widths = rows.map(line => [...new Set(line)].map(letter => line.split(letter).length - 1));
  const counts = widths.map(w => w.length);
  const section = LAYOUT_SECTIONS[rows.length - 1];
  const uneven = widths.filter(w => w.some(x => x !== w[0])).map(listed);
  const high = rows.flatMap((line, i) => (lines.indexOf(line) < lines.lastIndexOf(line) ? [`the ${ORDINALS[i]} row twice as high`] : []));
  const label = [`${section}: ${listed(counts)} panels`, ...(uneven.length ? ['widths ' + uneven.join(', then ')] : []), ...high].join(', ');
  return drawn(set, picture, section, label);
}

const tallAndLarge = (set: 'up' | 'wide', list: [string, string][]) => list.map(([label, picture]) => drawn(set, picture, 'Tall and large', label));

/**
 * The layouts of a note held upright (TASK-0214), in the order of the page. None of them is a plain grid, which Grid makes.
 */
export const UPRIGHT_LAYOUTS: Layout[] = [
  ...[
    // 2 rows
    'AA/BC', 'AB/CC', 'AAA/AAA/BCD', 'ABC/DDD/DDD', 'AAABBB/CCDDEE', 'AABBCC/DDDEEE',
    // 3 rows
    'AA/BC/DD', 'AA/BC/DE', 'AB/CC/DE', 'AB/CD/EE', 'AAAAAA/BBBCCC/DDEEFF', 'AABBCC/DDDEEE/FFFFFF', 'AAA/BCD/EFG', 'ABC/DDD/EFG', 'ABC/DEF/GGG', 'AAABBB/CCDDEE/FFFGGG', 'AABBCC/DDDEEE/FFGGHH', 'AAB/CDD/EEF',
    // 4 rows
    'AA/BC/DE/FG', 'AB/CC/DE/FG', 'AB/CD/EE/FG', 'AB/CD/EF/GG', 'AA/BC/DD/EF', 'AB/CC/DE/FF', 'AA/BC/DE/FF', 'AB/CC/DD/EF', 'AAAAAA/BBBCCC/DDEEFF/GGGHHH', 'AAABBB/CCDDEE/FFFGGG/HHIIJJ', 'AABBCC/DDDEEE/FFGGHH/IIIJJJ', 'AAB/CDD/EEF/GHH',
  ].map(picture => inRows('up', picture)),
  ...tallAndLarge('up', [
    ['Tall left and two', 'AB/AC'],
    ['Two and tall right', 'AB/CB'],
    ['Tall left and three', 'AB/AC/AD'],
    ['Three and tall right', 'AB/CB/DB'],
    ['Large at the top left and five around it', 'AAB/AAC/DEF'],
    ['Large at the bottom right and five around it', 'ABC/DFF/EFF'],
    ['Large on top, then two rows of two', 'AA/AA/BC/DE'],
    ['Two rows of two, then large', 'AB/CD/EE/EE'],
    ['Two, then large, then two', 'AB/CC/CC/DE'],
    ['Tall at the top left and bottom right, two beside each', 'AB/AC/DE/FE'],
    ['Tall left and four', 'AB/AC/AD/AE'],
    ['Four and tall right', 'AB/CB/DB/EB'],
  ]),
];

/** The layouts of a landscape note, a page wider than high. */
export const LANDSCAPE_LAYOUTS: Layout[] = [
  ...[
    // 1 row
    'AAB', 'ABB', 'AABC', 'ABBC', 'ABCC', 'AABCC',
    // 2 rows
    'AA/BC', 'AB/CC', 'AAA/BCD', 'ABC/DDD', 'AAABBB/CCDDEE', 'AABBCC/DDDEEE', 'AAAA/BCDE', 'ABCD/EEEE', 'AAAABBBBCCCC/DDDEEEFFFGGG', 'AAABBBCCCDDD/EEEEFFFFGGGG', 'AAB/CDD', 'AABC/DEFF',
    // 3 rows
    'AAAAAA/BBBCCC/DDEEFF', 'AAA/BCD/EFG', 'ABC/DDD/EFG', 'ABC/DEF/GGG', 'AAABBB/CCDDEE/FFFGGG', 'AABBCC/DDDEEE/FFGGHH',
  ].map(picture => inRows('wide', picture)),
  ...tallAndLarge('wide', [
    ['Tall left and two', 'AB/AC'],
    ['Two and tall right', 'AB/CB'],
    ['Tall left and two by two', 'ABC/ADE'],
    ['Two by two and tall right', 'ABC/DEC'],
    ['Tall in the middle, two on each side', 'ABC/DBE'],
    ['Two in the middle, a tall one on each side', 'ABC/ADC'],
    ['Two tall and two', 'ABC/ABD'],
    ['Two and two tall', 'ABC/DBC'],
    ['Large left and three', 'AAB/AAC/AAD'],
    ['Three and large right', 'ABB/CBB/DBB'],
    ['Large at the top left and five around it', 'AAB/AAC/DEF'],
    ['Large at the bottom right and five around it', 'ABC/DFF/EFF'],
  ]),
];

/** Every layout of both sets, where the planner finds one by its name. */
export const LAYOUTS: Layout[] = [...UPRIGHT_LAYOUTS, ...LANDSCAPE_LAYOUTS];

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
