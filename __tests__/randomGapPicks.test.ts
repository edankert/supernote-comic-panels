/**
 * TASK-0220: random plans and random picks on Gaps. No device calls.
 * @format
 */
import {gapPickFaults} from '../testing/randomGapPicks';

test('random picks on Gaps keep their rules', () => {
  expect(Array.from({length: 300}, (_, i) => gapPickFaults(i + 1)).flat()).toEqual([]);
});
