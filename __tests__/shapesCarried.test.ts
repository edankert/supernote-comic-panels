/**
 * The kept outlines of random plans (FEAT-0011, TASK-0080): every panel carried over from the plan before is measured again
 * and must be the same, and cells and outlines must answer the same. The tests of the outlines on one page are in
 * `shapes.test.ts`. These take long, so they run in 2 files at the same time: this one and `shapesCarried2.test.ts`
 * (TASK-0123, `testing/inParts.ts`).
 */
import type {PanelSides} from '../src/edits';
import {checkCarried, outlineCounts} from '../src/shapes';
import {firstDifference} from '../testing/firstDifference';
import {checkSeed, type Look} from '../testing/randomPlans';

const compare = (kept: PanelSides, fresh: PanelSides) => firstDifference(kept, fresh, 'sides');

beforeAll(() => checkCarried(compare));
afterAll(() => checkCarried(null));

/** The seeds of each of the two files. Both hold seeds whose plans carry panels over (2, 4 and 6), which the last test needs. */
const SEEDS = /2\.test\.ts$/.test(expect.getState().testPath ?? '') ? [4, 5, 6] : [1, 2, 3];

describe('carried panels are the same as measured again, on random plans', () => {
  const LOOK: Look = {panelSpacing: 80, tapSpacing: 80, tapsAfter: 'every'};
  it.each(SEEDS)('seed %i', seed => {
    const difference = checkSeed(seed, ['cells', 'outlines'], LOOK);
    if (difference) {
      throw new Error(difference);
    }
  });

  // It is about the plans its own file ran, so it runs in both.
  it('carried some panels over and measured others', () => {
    const counts = outlineCounts();
    expect(counts.carried).toBeGreaterThan(0);
    expect(counts.measured).toBeGreaterThan(0);
  });
});
