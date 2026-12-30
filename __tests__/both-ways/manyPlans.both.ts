/**
 * Many random plans worked out both ways (FEAT-0011, TASK-0079). Not part of `npm test`: run it with `npm run both-ways`.
 * That command (`scripts/both-ways.js`) runs this file in several processes at the same time. Each takes the next seed
 * nobody has taken: it makes a file named after the seed in `BOTH_WAYS_CLAIMS`, holding `BOTH_WAYS_OWNER`. Every tenth plan is also worked out twice on cells, to show that the
 * comparison itself gives no difference where there is none. A line per plan tells the command which plans were compared, and after how
 * many comparisons of an answer or of the two plans.
 * It prints what the plans reached: the kinds of press that gave a new plan, and the plans with slanted sides, L
 * shapes and borders with no gap. `BOTH_WAYS_SEEDS` sets how many seeds (300 when not set). Each panel the kept outlines
 * carry over from the plan before is measured again and must be the same (TASK-0080), and the counts of panels measured,
 * carried over and looked up on the cells are printed.
 */
import {writeFileSync} from 'fs';
import {join} from 'path';
import {checkCarried, outlineCounts} from '../../src/shapes';
import {checkSpotPanels} from '../../src/spots';
import {checkStepWalls, stepWallsCounts} from '../../src/stepWalls';
import {findCounts} from '../../src/openSpaces';
import {firstDifference} from '../../testing/bothWays';
import {checkSeed, comparisonsMade, randomCase, reached, type Look} from '../../testing/randomPlans';

const COUNT = Number(process.env.BOTH_WAYS_SEEDS ?? 300);
const CLAIMS = process.env.BOTH_WAYS_CLAIMS;
const OWNER = process.env.BOTH_WAYS_OWNER ?? '';
const SEEDS = Array.from({length: COUNT}, (_x, i) => 1000 + i);

/** True when this process may compare the seed: no other has taken it. Without `BOTH_WAYS_CLAIMS` every seed is its own. */
function take(seed: number): boolean {
  if (!CLAIMS) {
    return true;
  }
  try {
    writeFileSync(join(CLAIMS, String(seed)), OWNER, {flag: 'wx'});
    return true;
  } catch (error) {
    if ((error as {code?: string}).code === 'EEXIST') {
      return false;
    }
    throw error;
  }
}
const LOOK: Look = {panelSpacing: 40, tapSpacing: 80, tapsAfter: 'last'};

jest.setTimeout(3_600_000);

it(`random plans of ${SEEDS.length} seeds: cells against outlines, and cells against cells`, () => {
  const failures: string[] = [];
  const t0 = Date.now();
  checkCarried((kept, fresh) => firstDifference(kept, fresh, 'sides'));
  checkStepWalls(true);
  checkSpotPanels((carried, fresh) => firstDifference(carried, fresh, 'obstacles'));
  const mine: number[] = [];
  for (const seed of SEEDS) {
    if (!take(seed)) {
      continue;
    }
    mine.push(seed);
    const before = comparisonsMade();
    for (const ways of [['cells', 'outlines'], ['cells', 'cells']] as const) {
      if (ways[1] === 'cells' && seed % 10 !== 0) {
        continue;
      }
      const d = checkSeed(seed, [...ways], LOOK);
      if (d) {
        failures.push(d);
        process.stdout.write(`\nDIFFERENCE ${d}\n`);
      }
    }
    process.stdout.write(`\nCOMPARED ${seed} after ${comparisonsMade() - before} comparisons\n`);
  }
  const counts: Record<string, number> = {};
  mine.forEach(seed => reached(randomCase(seed), counts));
  const lines = Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, n]) => `  ${k}: ${n}`);
  checkCarried(null);
  checkStepWalls(false);
  checkSpotPanels(null);
  const o = outlineCounts();
  const w = stepWallsCounts();
  const f = findCounts();
  process.stdout.write(
    `${mine.length} seeds in ${Math.round((Date.now() - t0) / 1000)} s, ${failures.length} with a difference. Outlines: ${o.measured} panels measured, ${o.carried} carried over, ${o.onCells} looked up on the cells (${o.why.wallCell} taps on a wall cell, ${o.why.notKept} panels not kept, ${o.why.outside} asked from outside their cells). Walls: ${w.patched} worked out from other walls, ${w.whole} painted whole for want of walls to start from, ${w.cells} painted whole after a request of a kind that paints its walls whole. Panels: ${f.carried} carried to new walls, ${f.carriedOpen} spaces reaching every edge carried, ${f.panel + f.open + f.other} filled. What the plans reached:\n${lines.join('\n')}\n`,
  );
  expect(failures).toEqual([]);
});
