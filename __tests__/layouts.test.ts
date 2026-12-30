import {
  DEFAULT_GAPS,
  DEFAULT_MARGINS,
  GAP_MAX,
  GAP_MIN,
  LAYOUTS,
  MARGIN_MAX,
  PREVIEW_SIZE,
  layoutPanels,
  layoutPreview,
  panelLines,
  sameMargins,
  splitPanel,
  type Gaps,
  type LayoutId,
  type Margins,
} from '../src/layouts';
import type {Rect} from '../src/geometry';

const PAGE = {width: 1404, height: 1872};
const COUNTS: Record<LayoutId, number> = {
  one: 1,
  rows2: 2,
  rows3: 3,
  rows4: 4,
  cols2: 2,
  grid2x2: 4,
  grid2x3: 6,
  grid3x3: 9,
  grid2x4: 8,
  wideTop: 3,
  wideBottom: 3,
  tallLeft: 3,
};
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
const sizes = MARGIN_SETS.flatMap(margin => GAP_SETS.map(gap => ({margin, gap})));

describe('layouts', () => {
  it('offers the twelve layouts, in the order of the brief', () => {
    expect(LAYOUTS.map(l => l.label)).toEqual([
      'One panel',
      '2 rows',
      '3 rows',
      '4 rows',
      '2 columns',
      '2 x 2',
      '2 columns x 3 rows',
      '3 x 3',
      '2 columns x 4 rows',
      'Wide on top, two below',
      'Two above, wide at the bottom',
      'Tall on the left, two at the right',
    ]);
  });
  it('starts on 120 px on every side and 48 px both ways; a margin goes to 600 px, a gap from 12 to 96 px', () => {
    expect(DEFAULT_MARGINS).toEqual({top: 120, left: 120, bottom: 120, right: 120});
    expect(DEFAULT_GAPS).toEqual({sideBySide: 48, stacked: 48});
    expect([MARGIN_MAX, GAP_MIN, GAP_MAX]).toEqual([600, 12, 96]);
  });
  for (const layout of LAYOUTS) {
    describe(layout.label, () => {
      it('has its number of panels, in whole pixels', () => {
        for (const {margin, gap} of sizes) {
          const panels = layoutPanels(PAGE, margin, gap, layout.id);
          expect(panels).toHaveLength(COUNTS[layout.id]);
          for (const r of panels) {
            expect([r.left, r.top, r.right, r.bottom].every(Number.isInteger)).toBe(true);
            expect(r.right).toBeGreaterThan(r.left);
            expect(r.bottom).toBeGreaterThan(r.top);
          }
        }
      });
      it('has no overlaps and stays inside the margins, filling them', () => {
        for (const {margin, gap} of sizes) {
          const panels = layoutPanels(PAGE, margin, gap, layout.id);
          for (const [i, a] of panels.entries()) {
            for (const b of panels.slice(i + 1)) {
              expect(overlap([a.left, a.right], [b.left, b.right]) && overlap([a.top, a.bottom], [b.top, b.bottom])).toBe(false);
            }
          }
          expect(Math.min(...panels.map(p => p.left))).toBe(margin.left);
          expect(Math.min(...panels.map(p => p.top))).toBe(margin.top);
          expect(Math.max(...panels.map(p => p.right))).toBe(PAGE.width - margin.right);
          expect(Math.max(...panels.map(p => p.bottom))).toBe(PAGE.height - margin.bottom);
        }
      });
      it('leaves exactly the side-by-side gap between panels side by side, and the one-above-the-other gap between panels one above the other', () => {
        for (const {margin, gap} of sizes) {
          const panels = layoutPanels(PAGE, margin, gap, layout.id);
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
        const panels = layoutPanels(PAGE, DEFAULT_MARGINS, 48, layout.id);
        const sorted = [...panels].sort((a, b) => a.top - b.top || a.left - b.left);
        expect(panels).toEqual(sorted);
      });
      it('has a small picture inside its own little page', () => {
        const small = layoutPreview(layout.id);
        expect(small).toHaveLength(COUNTS[layout.id]);
        for (const r of small) {
          expect(r.left).toBeGreaterThanOrEqual(0);
          expect(r.top).toBeGreaterThanOrEqual(0);
          expect(r.right).toBeLessThanOrEqual(PREVIEW_SIZE.width);
          expect(r.bottom).toBeLessThanOrEqual(PREVIEW_SIZE.height);
        }
      });
    });
  }
  it('shapes the three-panel layouts as named', () => {
    const [top, bl, br] = layoutPanels(PAGE, DEFAULT_MARGINS, 48, 'wideTop');
    expect(top.right - top.left).toBe(bl.right - bl.left + 48 + (br.right - br.left));
    const [ul, ur, bottom] = layoutPanels(PAGE, DEFAULT_MARGINS, 48, 'wideBottom');
    expect(bottom.left).toBe(ul.left);
    expect(bottom.right).toBe(ur.right);
    const [tall, tr, brr] = layoutPanels(PAGE, DEFAULT_MARGINS, 48, 'tallLeft');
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
