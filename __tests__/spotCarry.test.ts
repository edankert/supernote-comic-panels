/**
 * A spot takes the closed panels that nothing near changed from the walls read last (TASK-0109), so a spot after
 * another press does not measure the whole page. Every panel taken over must measure as it does on the new walls. The first try at
 * this kept every panel that held no pressed point, without looking whether its cells or borders had changed, and gave a
 * difference between the two ways of planning. The seeds it failed on press the side buttons, which are gone (TASK-0119),
 * so these are seeds whose plans still take panels over.
 */
import {checkSpotPanels} from '../src/spots';
import {firstDifference} from '../testing/firstDifference';
import {checkSeed} from '../testing/randomPlans';
import {inParts} from '../testing/inParts';

jest.setTimeout(120_000);

/** These tests take long, so they run in 2 files at the same time: this one and those that end on a number (TASK-0123). */
const it = inParts(2);

afterEach(() => checkSpotPanels(null));

it.each([1000, 1003, 1008])('seed %i: every panel taken over measures the same, and cells and outlines agree', seed => {
  let checked = 0;
  checkSpotPanels((carried, fresh) => {
    checked++;
    return firstDifference(carried, fresh, 'obstacles');
  });
  expect(checkSeed(seed, ['cells', 'outlines'], {panelSpacing: 40, tapSpacing: 80, tapsAfter: 'last'})).toBeNull();
  expect(checked).toBeGreaterThan(0);
});
