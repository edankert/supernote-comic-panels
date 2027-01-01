/**
 * The plan on outlines beside the plan of today on pages of other shapes: borders with several panels on a side, outer
 * borders dragged to the edge and back, and L shapes, each on an upright page and on one wider than high (TASK-0199). Every
 * difference left has its reason.
 */
import {shapedCase, turnedCase} from '../testing/outlineCases';
import {compareCase, plainCase} from '../testing/outlineCompare';

const WHOLE_LINE = 'today only the tapped piece is held when panels lie several on a side; now every border in line with it is';
const LATER_FITS = 'today refused because a later change would not fit; on outlines it does';
const EDGE_OF_REACH = 'the pen lies within a pixel of the end of the reach of Snap';
const PANEL_LOST = 'today a panel between two slanted outer borders is left open';
const DOUBLE_WIDTH = 'today the moved side of a template panel is planned 12 px wide where the border is 6';
const MARGIN_IS_PANEL = 'today the margin is taken for a panel once lines close it at the page edge';
const TOO_NARROW = 'today a panel at the page edge gets narrower than a panel may be';
const L_COMES_BACK = 'Border off on an L: today only its new lines go, for good; now it is an empty place that comes back';
const L_IN_THE_WAY = 'today refused as if a panel lay there; it is the empty side of a joined panel';

const SLANT_ENDS = 'Snap puts the ends of a slanted line on corners, gap ends and fractions; today it knows no ends of pieces (TASK-0204)';
const ONE_PX = 'after a nudge of 1 px: finer than the cells the plan of today works on (TASK-0205)';

type Known = Record<number, [number, string]>;
const RUNS: Known = {1: [3, EDGE_OF_REACH], 3: [2, SLANT_ENDS], 6: [6, ONE_PX], 7: [1, ONE_PX], 10: [3, PANEL_LOST]};
const RUNS_TURNED: Known = {1: [3, EDGE_OF_REACH], 3: [3, EDGE_OF_REACH], 5: [1, WHOLE_LINE], 6: [4, EDGE_OF_REACH], 10: [3, PANEL_LOST]};
const EDGES: Known = {2: [4, TOO_NARROW], 3: [8, MARGIN_IS_PANEL], 6: [3, MARGIN_IS_PANEL], 8: [2, LATER_FITS], 10: [2, DOUBLE_WIDTH], 11: [2, DOUBLE_WIDTH]};
const EDGES_TURNED: Known = {3: [4, MARGIN_IS_PANEL], 4: [3, SLANT_ENDS], 8: [2, LATER_FITS], 9: [6, EDGE_OF_REACH], 10: [2, DOUBLE_WIDTH], 11: [3, SLANT_ENDS]};
const L: Known = {1: [5, L_COMES_BACK], 10: [7, L_COMES_BACK]};
const L_TURNED: Known = {1: [5, L_COMES_BACK], 2: [5, L_COMES_BACK], 10: [5, PANEL_LOST], 11: [4, L_IN_THE_WAY]};

const SEEDS = Array.from({length: 12}, (_x, i) => i + 1);

test.each([
  ['several panels on a side', 'runs', RUNS, RUNS_TURNED],
  ['outer borders to the edge and back', 'edges', EDGES, EDGES_TURNED],
  ['L shapes', 'L', L, L_TURNED],
] as const)('%s: both plans give the same page, upright and wider than high', (_name, way, upright, turned) => {
  const found: string[] = [];
  let presses = 0;
  for (const known of [upright, turned]) {
    for (const seed of SEEDS) {
      const one = plainCase(shapedCase(seed, way), true);
      const r = compareCase(known === turned ? turnedCase(one) : one);
      presses += r.presses;
      if (r.difference?.index !== known[seed]?.[0]) {
        found.push((known === turned ? 'turned ' : '') + seed + ' #' + r.difference?.index + ' ' + r.difference?.press + ' ' + r.difference?.what);
      }
    }
  }
  expect(found).toEqual([]);
  expect(presses).toBeGreaterThan(110);
});
