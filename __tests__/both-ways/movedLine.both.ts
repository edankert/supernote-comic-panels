/**
 * Every case of `movedLine.test.ts` (TASK-0087), the owner's page with the level line moved down, worked out both ways, as
 * `planBothWays.test.ts` does for `requests.test.ts`: each call the cases make about a plan is worked out again on
 * outlines, and the test fails when an answer differs. Not part of `npm test`, as the page is the size of the Supernote's
 * and the taps all over it take about a minute: run it with `npm run both-ways`.
 */
import {sameGaps} from '../../src/layouts';
import {checkBothWays} from '../../testing/bothWays';

jest.mock('../../src/requests', () => jest.requireActual('../../testing/bothWays').bothWays(jest.requireActual('../../src/requests')));
jest.setTimeout(600_000);

afterEach(() => {
  const difference = checkBothWays({now: {gaps: sameGaps(48), units: 576}, lines: true, panelSpacing: 160, tapSpacing: 320});
  if (difference) {
    throw new Error('Cells and outlines differ: ' + difference);
  }
});

import '../movedLine.test';
