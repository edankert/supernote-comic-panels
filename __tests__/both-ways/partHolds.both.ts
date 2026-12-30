/**
 * Many random changes to a cut held in part (TASK-0158), worked out on cells and on outlines, as `partHolds.test.ts` does
 * for a few seeds. No pixel of a row that is not held may change. Run with `npm run both-ways`. Seeds 42 and 75 once showed a
 * fault each (TASK-0176): a tap in the margin after borders went to the page edge, and a side drawn on to the edge too thick.
 */
import {checkPartCase, partCase, rowsNotHeld, type Look} from '../../testing/randomPlans';

jest.setTimeout(600_000);

const LOOK: Look = {panelSpacing: 160, tapSpacing: 320, tapsAfter: 'last'};

it('changes to a cut held in part: cells against outlines, and the rows not held', () => {
  const failures: string[] = [];
  const counts: Record<string, number> = {};
  // The first 60, and seed 75.
  for (const seed of [...Array.from({length: 60}, (_x, i) => i + 1), 75]) {
    const difference = rowsNotHeld(partCase(seed), counts) ?? (seed % 2 === 0 ? checkPartCase(seed, ['cells', 'outlines'], LOOK) : null);
    if (difference) {
      failures.push(difference);
      process.stdout.write(`\nDIFFERENCE ${difference}\n`);
    }
  }
  process.stdout.write(`\nChanges made to cuts held in part: ${JSON.stringify(counts)}\n`);
  expect(failures).toEqual([]);
});
