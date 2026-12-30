/**
 * TASK-0029: the Border colour row. New border lines take the chosen pen colour (black 0, dark grey 157, light grey 201);
 * white marks stay white (254).
 */
import {sameGaps, sameMargins} from '../src/layouts';
import {applyPageStrokes, emptyGrid, type CellGrid, type PageStroke} from '../src/pixels';
import {
  BORDER_COLOURS,
  BORDER_PEN_COLOR,
  DEFAULT_BORDER_COLOUR,
  MAIN_PAGE_ROWS,
  PEN_COLOUR_ON_SCREEN,
  ROW_DESCRIPTIONS,
  ROW_DESCRIPTION_MAX,
  ROW_NAMES,
  WHITE_PEN,
} from '../src/plan';
import {PEN_COLOR} from '../src/supernote';
import {newPanels, panelAtPoint, planMerge, planSplit, type LineOptions, type PlannedLine, type SelectedPanel, type SplitWay} from '../src/edits';
import type {Point, Rect} from '../src/geometry';

jest.mock('sn-plugin-lib', () => ({}));

const PAGE = {width: 800, height: 1000};
const P: Rect = {left: 100, top: 100, right: 700, bottom: 900};
const DARK_GREY: LineOptions = {gaps: sameGaps(48), units: 576, penColor: 157};

/** Template borders: a wall drawn by the template, not by this plugin, so a split or merge gives it white marks. */
function wallsOf(rects: Rect[]): CellGrid {
  const strokes: PageStroke[] = rects
    .flatMap(r => [
      [{x: r.left, y: r.top}, {x: r.right, y: r.top}],
      [{x: r.right, y: r.top}, {x: r.right, y: r.bottom}],
      [{x: r.right, y: r.bottom}, {x: r.left, y: r.bottom}],
      [{x: r.left, y: r.bottom}, {x: r.left, y: r.top}],
    ])
    .map((points, order) => ({points, white: false, order, straight: true, widthPx: 6}));
  return applyPageStrokes(emptyGrid(PAGE), strokes).walls;
}
function select(walls: CellGrid, p: Point): SelectedPanel {
  const found = panelAtPoint(walls, PAGE, sameMargins(120), p);
  if ('kind' in found) {
    throw new Error('no panel at ' + JSON.stringify(p));
  }
  return found;
}
const black = (lines: PlannedLine[]) => lines.filter(l => !l.white);
const whites = (lines: PlannedLine[]) => lines.filter(l => l.white);

describe('the Border colour row', () => {
  it('offers exactly Black, Dark grey and Light grey, with the pen colours the Supernote takes and the grey of each square, and starts on Black', () => {
    expect(BORDER_COLOURS).toEqual([
      {label: 'Black', penColor: 0, square: '#000000'},
      {label: 'Dark grey', penColor: 157, square: '#9d9d9d'},
      {label: 'Light grey', penColor: 201, square: '#c9c9c9'},
    ]);
    expect(BORDER_COLOURS.map(c => c.penColor)).toEqual([PEN_COLOR.black, PEN_COLOR.darkGray, PEN_COLOR.lightGray]);
    // Each square shows the grey that a planned line of its pen colour shows on the picture (TASK-0034).
    for (const c of BORDER_COLOURS) {
      expect(c.square).toBe(PEN_COLOUR_ON_SCREEN[c.penColor]);
    }
    expect(BORDER_COLOURS.map(c => c.penColor as number)).not.toContain(WHITE_PEN);
    expect(DEFAULT_BORDER_COLOUR.penColor).toBe(BORDER_PEN_COLOR);
    expect(BORDER_PEN_COLOR).toBe(0);
  });

  it('sits under Border width, and the descriptions of both rows fit on one line', () => {
    expect(MAIN_PAGE_ROWS.indexOf('colour')).toBe(MAIN_PAGE_ROWS.indexOf('width') + 1);
    expect(ROW_NAMES.colour).toBe('Border colour');
    expect(ROW_DESCRIPTIONS.width.length).toBeLessThanOrEqual(ROW_DESCRIPTION_MAX);
    expect(ROW_DESCRIPTIONS.width).not.toMatch(/black/i);
    expect(ROW_DESCRIPTIONS.colour.length).toBeLessThanOrEqual(ROW_DESCRIPTION_MAX);
  });

  it('shows planned lines on the picture in their colour', () => {
    expect(PEN_COLOUR_ON_SCREEN).toEqual({0: '#000000', 157: '#9d9d9d', 201: '#c9c9c9', 254: '#ffffff'});
  });
});

describe('new lines in the chosen colour, white marks in white', () => {
  it('a split in dark grey gives border lines with pen colour 157; the white marks over the template border stay 254', () => {
    const walls = wallsOf([P]);
    const ways: SplitWay[] = [
      {kind: 'grid', across: 2, down: 2},
      {kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.3, to: 0.6}]},
    ];
    for (const way of ways) {
      const {change} = planSplit(walls, [select(walls, {x: 400, y: 500})], way, DARK_GREY);
      expect(black(change!.lines).length).toBeGreaterThan(0);
      expect(black(change!.lines).every(l => l.penColor === 157)).toBe(true);
      expect(whites(change!.lines).length).toBeGreaterThan(0);
      expect(whites(change!.lines).every(l => l.penColor === WHITE_PEN)).toBe(true);
    }
  });

  it('a merge of two template panels in dark grey closes the gap with lines of pen colour 157 and white marks of 254', () => {
    const halves = newPanels(P, {kind: 'grid', across: 2, down: 1}, 48) as Rect[];
    const walls = wallsOf(halves);
    const r = planMerge(walls, [select(walls, {x: 200, y: 500}), select(walls, {x: 600, y: 500})], DARK_GREY);
    if ('message' in r) {
      throw new Error(r.message);
    }
    expect(black(r.change.lines).length).toBeGreaterThan(0);
    expect(black(r.change.lines).every(l => l.penColor === 157)).toBe(true);
    expect(whites(r.change.lines).every(l => l.penColor === WHITE_PEN)).toBe(true);
  });

  it('with no colour given the lines are black, as before', () => {
    const walls = wallsOf([P]);
    const {change} = planSplit(walls, [select(walls, {x: 400, y: 500})], {kind: 'grid', across: 2, down: 1}, {gaps: sameGaps(48), units: 576});
    expect(black(change!.lines).every(l => l.penColor === 0)).toBe(true);
  });
});
