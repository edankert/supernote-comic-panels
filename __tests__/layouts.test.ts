import {
  DEFAULT_GAPS,
  DEFAULT_MARGINS,
  GAP_MAX,
  GAP_MIN,
  LANDSCAPE_LAYOUTS,
  LAYOUT_SECTIONS,
  UPRIGHT_LAYOUTS,
  MARGIN_MAX,
  gridPanels,
  layoutPanels,
  panelLines,
  sameMargins,
  splitPanel,
  type Gaps,
  type Layout,
  type Margins,
} from '../src/layouts';
import type {Rect} from '../src/geometry';

const PAGE = {width: 1404, height: 1872};
const WIDE_PAGE = {width: 1872, height: 1404};
const overlap = (a: [number, number], b: [number, number]) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0;
/** Equal margins, and four unequal ones, each with the narrowest, the starting and the widest gap both ways, and two pairs of different gaps. */
const MARGIN_SETS: Margins[] = [sameMargins(0), sameMargins(120), sameMargins(300), {top: 60, left: 200, bottom: 240, right: 20}];
const GAP_SETS: Gaps[] = [
  {sideBySide: 12, stacked: 12},
  {sideBySide: 48, stacked: 48},
  {sideBySide: 96, stacked: 96},
  {sideBySide: 20, stacked: 40},
  {sideBySide: 72, stacked: 16},
];
/** The layouts as TASK-0214 names them: the panels of each row from the top, "large" for a row twice as high, "(2+1)" for a wide and a narrow panel. */
const UPRIGHT_ROWS = {
  '2 rows': '1-2; 2-1; large 1-3; 3-large 1; 2-3; 3-2',
  '3 rows': '1-2-1; 1-2-2; 2-1-2; 2-2-1; 1-2-3; 3-2-1; 1-3-3; 3-1-3; 3-3-1; 2-3-2; 3-2-3; (2+1)-(1+2)-(2+1)',
  '4 rows': '1-2-2-2; 2-1-2-2; 2-2-1-2; 2-2-2-1; 1-2-1-2; 2-1-2-1; 1-2-2-1; 2-1-1-2; 1-2-3-2; 2-3-2-3; 3-2-3-2; (2+1)-(1+2)-(2+1)-(1+2)',
};
const LANDSCAPE_ROWS = {
  '1 row': '(2+1); (1+2); (2+1+1); (1+2+1); (1+1+2); (2+1+2)',
  '2 rows': '1-2; 2-1; 1-3; 3-1; 2-3; 3-2; 1-4; 4-1; 3-4; 4-3; (2+1)-(1+2); (2+1+1)-(1+1+2)',
  '3 rows': '1-2-3; 1-3-3; 3-1-3; 3-3-1; 2-3-2; 3-2-3',
};

/** What a layout's panels show, row by row, in the words of the table above. */
function rowsOf(layout: Layout, page: {width: number; height: number}): string {
  const panels = layoutPanels(page, sameMargins(0), 12, layout.id);
  const tops = [...new Set(panels.map(p => p.top))];
  const rows = tops.map(top => panels.filter(p => p.top === top));
  const heights = rows.map(r => r[0].bottom - r[0].top);
  const low = Math.min(...heights);
  return rows
    .map((row, i) => {
      const widths = row.map(p => p.right - p.left);
      const narrow = Math.min(...widths);
      const uneven = widths.some(w => w > narrow * 1.5);
      const said = uneven ? '(' + widths.map(w => Math.round(w / narrow)).join('+') + ')' : String(row.length);
      return (heights[i] > low * 1.5 ? 'large ' : '') + said;
    })
    .join('-');
}

const samePanels = (a: Rect[], b: Rect[]) => JSON.stringify(a) === JSON.stringify(b);

const sizes = MARGIN_SETS.flatMap(margin => GAP_SETS.map(gap => ({margin, gap})));

describe('layouts', () => {
  it('offers 42 layouts for an upright note and 36 for a landscape note, by number of rows (TASK-0214)', () => {
    const counts = (set: Layout[]) => LAYOUT_SECTIONS.map(s => set.filter(l => l.section === s).length);
    expect(counts(UPRIGHT_LAYOUTS)).toEqual([0, 6, 12, 12, 12]);
    expect(counts(LANDSCAPE_LAYOUTS)).toEqual([6, 12, 6, 0, 12]);
    const all = [...UPRIGHT_LAYOUTS, ...LANDSCAPE_LAYOUTS];
    expect(new Set(all.map(l => l.id)).size).toBe(78);
    for (const set of [UPRIGHT_LAYOUTS, LANDSCAPE_LAYOUTS]) {
      expect(new Set(set.map(l => l.label)).size).toBe(set.length);
      // The sections stand together and in the order of the page.
      expect(set.map(l => LAYOUT_SECTIONS.indexOf(l.section))).toEqual(set.map(l => LAYOUT_SECTIONS.indexOf(l.section)).sort((a, b) => a - b));
    }
  });
  it.each([['upright', UPRIGHT_LAYOUTS, UPRIGHT_ROWS, PAGE], ['landscape', LANDSCAPE_LAYOUTS, LANDSCAPE_ROWS, WIDE_PAGE]] as const)('the %s rows are those of the table, in its order', (_n, set, expected, page) => {
    for (const [section, list] of Object.entries(expected)) {
      expect(set.filter(l => l.section === section).map(l => rowsOf(l, page)).join('; ')).toBe(list);
    }
  });
  it.each([['upright', UPRIGHT_LAYOUTS, PAGE], ['landscape', LANDSCAPE_LAYOUTS, WIDE_PAGE]] as const)('no %s layout is a plain grid, and no two are the same', (_n, set, page) => {
    const shown = set.map(l => layoutPanels(page, DEFAULT_MARGINS, 48, l.id));
    shown.forEach((panels, i) => {
      for (let across = 1; across <= 12; across++) {
        for (let down = 1; down <= 12; down++) {
          const grid = gridPanels({left: 120, top: 120, right: page.width - 120, bottom: page.height - 120}, across, down, 48);
          expect([set[i].id, across, down, samePanels(panels, grid)]).toEqual([set[i].id, across, down, false]);
        }
      }
      expect(shown.findIndex(other => samePanels(other, panels))).toBe(i);
    });
  });
  it('says a layout to a screen reader by its rows, or by what is tall or large', () => {
    const label = (id: string) => [...UPRIGHT_LAYOUTS, ...LANDSCAPE_LAYOUTS].find(l => l.id === id)!.label;
    expect(label('up:AA/BC/DE/FG')).toBe('4 rows: 1, 2, 2 and 2 panels');
    expect(label('up:AAA/AAA/BCD')).toBe('2 rows: 1 and 3 panels, the first row twice as high');
    expect(label('wide:AAB')).toBe('1 row: 2 panels, widths 2 and 1');
    expect(label('wide:AAB/CDD')).toBe('2 rows: 2 and 2 panels, widths 2 and 1, then 1 and 2');
    expect(label('up:AB/AC')).toBe('Tall left and two');
  });
  it('starts on 120 px on every side and 48 px both ways; a margin goes to 600 px, a gap from 12 to 96 px', () => {
    expect(DEFAULT_MARGINS).toEqual({top: 120, left: 120, bottom: 120, right: 120});
    expect(DEFAULT_GAPS).toEqual({sideBySide: 48, stacked: 48});
    expect([MARGIN_MAX, GAP_MIN, GAP_MAX]).toEqual([600, 12, 96]);
  });
  for (const [layout, page] of [...UPRIGHT_LAYOUTS.map(l => [l, PAGE] as const), ...LANDSCAPE_LAYOUTS.map(l => [l, WIDE_PAGE] as const)]) {
    describe(layout.id, () => {
      it('has its number of panels, in whole pixels', () => {
        for (const {margin, gap} of sizes) {
          const panels = layoutPanels(page, margin, gap, layout.id);
          expect(panels).toHaveLength(layout.cells.length);
          for (const r of panels) {
            expect([r.left, r.top, r.right, r.bottom].every(Number.isInteger)).toBe(true);
            expect(r.right).toBeGreaterThan(r.left);
            expect(r.bottom).toBeGreaterThan(r.top);
          }
        }
      });
      it('has no overlaps and stays inside the margins, filling them', () => {
        for (const {margin, gap} of sizes) {
          const panels = layoutPanels(page, margin, gap, layout.id);
          for (const [i, a] of panels.entries()) {
            for (const b of panels.slice(i + 1)) {
              expect(overlap([a.left, a.right], [b.left, b.right]) && overlap([a.top, a.bottom], [b.top, b.bottom])).toBe(false);
            }
          }
          expect(Math.min(...panels.map(p => p.left))).toBe(margin.left);
          expect(Math.min(...panels.map(p => p.top))).toBe(margin.top);
          expect(Math.max(...panels.map(p => p.right))).toBe(page.width - margin.right);
          expect(Math.max(...panels.map(p => p.bottom))).toBe(page.height - margin.bottom);
        }
      });
      it('leaves exactly the side-by-side gap between panels side by side, and the one-above-the-other gap between panels one above the other', () => {
        for (const {margin, gap} of sizes) {
          const panels = layoutPanels(page, margin, gap, layout.id);
          for (const a of panels) {
            const right = panels.filter(b => b.left >= a.right && overlap([a.top, a.bottom], [b.top, b.bottom]));
            if (right.length > 0) {
              expect(Math.min(...right.map(b => b.left)) - a.right).toBe(gap.sideBySide);
            }
            const below = panels.filter(b => b.top >= a.bottom && overlap([a.left, a.right], [b.left, b.right]));
            if (below.length > 0) {
              expect(Math.min(...below.map(b => b.top)) - a.bottom).toBe(gap.stacked);
            }
          }
        }
      });
      it('lists the panels in reading order', () => {
        const panels = layoutPanels(page, DEFAULT_MARGINS, 48, layout.id);
        const sorted = [...panels].sort((a, b) => a.top - b.top || a.left - b.left);
        expect(panels).toEqual(sorted);
      });
    });
  }
  it('shapes the three-panel layouts as named', () => {
    const [top, bl, br] = layoutPanels(PAGE, DEFAULT_MARGINS, 48, 'up:AA/BC');
    expect(top.right - top.left).toBe(bl.right - bl.left + 48 + (br.right - br.left));
    const [ul, ur, bottom] = layoutPanels(PAGE, DEFAULT_MARGINS, 48, 'up:AB/CC');
    expect(bottom.left).toBe(ul.left);
    expect(bottom.right).toBe(ur.right);
    const [tall, tr, brr] = layoutPanels(PAGE, DEFAULT_MARGINS, 48, 'up:AB/AC');
    expect(tall.bottom).toBe(brr.bottom);
    expect(tall.top).toBe(tr.top);
  });
  it('gives a panel four lines that meet at the corners', () => {
    const lines = panelLines({left: 10, top: 20, right: 110, bottom: 220});
    expect(lines.map(l => l.part)).toEqual(['top', 'right', 'bottom', 'left']);
    for (let i = 0; i < 4; i++) {
      expect(lines[i].points[1]).toEqual(lines[(i + 1) % 4].points[0]);
    }
  });
});

describe('splitting a panel', () => {
  const panel: Rect = {left: 120, top: 200, right: 920, bottom: 1000};
  const gap = 48;
  const SHARES = [
    {label: 'half', share: 1 / 2},
    {label: 'one third', share: 1 / 3},
    {label: 'two thirds', share: 2 / 3},
  ];
  for (const position of SHARES) {
    it(`cuts side by side at ${position.label}, leaving the outer edges and the gap`, () => {
      const [a, b] = splitPanel(panel, 'sideBySide', position.share, gap) as [Rect, Rect];
      expect(a.left).toBe(panel.left);
      expect(b.right).toBe(panel.right);
      expect([a.top, a.bottom, b.top, b.bottom]).toEqual([200, 1000, 200, 1000]);
      expect(b.left - a.right).toBe(gap);
      expect(a.right - a.left).toBe(Math.round((800 - gap) * position.share));
      expect(Number.isInteger(a.right) && Number.isInteger(b.left)).toBe(true);
    });
    it(`cuts one above the other at ${position.label}, leaving the outer edges and the gap`, () => {
      const [a, b] = splitPanel(panel, 'stacked', position.share, gap) as [Rect, Rect];
      expect(a.top).toBe(panel.top);
      expect(b.bottom).toBe(panel.bottom);
      expect([a.left, a.right, b.left, b.right]).toEqual([120, 920, 120, 920]);
      expect(b.top - a.bottom).toBe(gap);
      expect(a.bottom - a.top).toBe(Math.round((800 - gap) * position.share));
    });
  }
  it('refuses a panel too small for the gap', () => {
    expect(splitPanel({left: 0, top: 0, right: 40, bottom: 500}, 'sideBySide', 0.5, 48)).toBeNull();
    expect(splitPanel({left: 0, top: 0, right: 500, bottom: 40}, 'stacked', 0.5, 48)).toBeNull();
  });
});
