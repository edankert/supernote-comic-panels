/**
 * Every case of `requests.test.ts`, worked out both ways (FEAT-0011, TASK-0079). The cases run unchanged on cells and keep
 * their own checks. Each call they make about a plan is then worked out again on outlines, and the test fails when an answer
 * differs, or when a plan a press made answers a tap differently (`checkBothWays` in `testing/bothWays.ts`). While no part
 * of the planning runs on outlines (`onOutlines` in requests.ts), the two ways run the same code and always agree.
 */
import {sameGaps} from '../src/layouts';
import {checkBothWays} from '../testing/bothWays';

jest.mock('../src/requests', () => jest.requireActual('../testing/bothWays').bothWays(jest.requireActual('../src/requests')));

afterEach(() => {
  // Each plan a press made is asked the cheap questions; the last plan of each case is asked about each line that can be
  // held, the panel under a tap every 80 page pixels and the line under a tap every 160 (`probe` in testing/bothWays.ts).
  const difference = checkBothWays({now: {gaps: sameGaps(48), units: 576}, lines: true, panelSpacing: 80, tapSpacing: 160});
  if (difference) {
    throw new Error('Cells and outlines differ: ' + difference);
  }
});

import './requests.test';
