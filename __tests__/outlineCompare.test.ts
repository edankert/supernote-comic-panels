/**
 * The plan on outlines beside the plan of today, over random pages and presses (TASK-0199). Each case goes on until the two
 * plans differ, and every difference left is one of these, with its reason.
 */
import {compareCase, hasSharedBorders, plainCase} from '../testing/outlineCompare';
import {randomCase} from '../testing/randomPlans';

const SLANTED_BORDER_LOST = 'today Border off takes the whole slanted border away, also the stretch of the panel beside it';
const SHARED_BORDER_LOST = 'today Border off, a cut or a layout breaks a border that a neighbour which stays shares';
const EMPTY_PLACE_FOLLOWS = 'a border of the page moves beside a place without borders: today the place is cut or run into, or stays; now it follows';
const LATER_FITS = 'today refused because a later change would not fit; on outlines it does';
const STEP_IN_MERGE = 'a merge across a slanted gap: today the joined panel is left open or made straight, now it keeps its step';
const EDGE_OF_REACH = 'the pen lies within a pixel of the end of the reach of Snap, or an empty slanted place is measured by its box today';
const GAP_BESIDE = 'today a Gaps pick changes the whole Grid or line; now only the gaps beside the selected panels (TASK-0218)';
const L_COMES_BACK = 'Border off on an L: today only its new lines go, for good; now it is an empty place that comes back';

const SLANT_ENDS = 'Snap puts the ends of a slanted line on corners, gap ends and fractions; today it knows no ends of pieces (TASK-0204)';
const MIDDLE_PARTS = 'the middle grip of a slanted line takes it onto the parts at either end; today it knows no ends of pieces (TASK-0207)';
const ONE_PX = 'after a nudge of 1 px: finer than the cells the plan of today works on (TASK-0205)';

/** The press at which a case differs, by its seed. */
const GAPS: Record<number, [number, string]> = {
  15: [4, SLANTED_BORDER_LOST],
  32: [13, LATER_FITS],
  36: [11, EMPTY_PLACE_FOLLOWS],
  28: [0, MIDDLE_PARTS],
  31: [1, EDGE_OF_REACH],
  45: [1, MIDDLE_PARTS],
  54: [4, L_COMES_BACK],
  67: [0, STEP_IN_MERGE],
  76: [4, EDGE_OF_REACH],
  79: [1, SLANT_ENDS],
  73: [3, EMPTY_PLACE_FOLLOWS],
  84: [11, LATER_FITS],
  85: [4, ONE_PX],
  87: [1, EMPTY_PLACE_FOLLOWS],
  90: [3, GAP_BESIDE],
};
const SHARED: Record<number, [number, string]> = {
  1: [3, EMPTY_PLACE_FOLLOWS],
  6: [0, EDGE_OF_REACH],
  7: [1, SHARED_BORDER_LOST],
  11: [2, SHARED_BORDER_LOST],
  12: [2, SHARED_BORDER_LOST],
  15: [4, SLANTED_BORDER_LOST],
  25: [3, SHARED_BORDER_LOST],
  27: [9, SHARED_BORDER_LOST],
  28: [0, MIDDLE_PARTS],
};

const cases = (count: number) => Array.from({length: count}, (_x, i) => i + 1);

function differing(seeds: number[], gaps: boolean, known: Record<number, [number, string]>) {
  const found: string[] = [];
  let presses = 0;
  for (const seed of seeds) {
    if (gaps && hasSharedBorders(randomCase(seed))) {
      continue;
    }
    const r = compareCase(plainCase(randomCase(seed), gaps));
    presses += r.presses;
    if (r.difference?.index !== known[seed]?.[0]) {
      found.push(seed + ' #' + r.difference?.index + ' ' + r.difference?.press + ' ' + r.difference?.what);
    }
  }
  return {found, presses};
}

test('with gaps between the panels both plans give the same page', () => {
  // Seed 92 makes up for the presses seed 90 no longer reaches.
  const {found, presses} = differing([...cases(90), 92], true, GAPS);
  expect(found).toEqual([]);
  expect(presses).toBeGreaterThan(700);
});

test('with borders that panels share both plans give the same page', () => {
  // Seed 32 makes up for the presses seed 28 no longer reaches, since it now differs at its first.
  const {found, presses} = differing([...cases(30), 32], false, SHARED);
  expect(found).toEqual([]);
  expect(presses).toBeGreaterThan(250);
});
