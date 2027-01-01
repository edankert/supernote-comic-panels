/**
 * A stand-in for `src/pageNumbers.ts` in the tests of the working page that are about other things: the page opens with
 * the values set last, as if it showed none of its own. Their stand-in pages have lines with no width and no settings in
 * mind. What a page with panels shows at an opening (TASK-0163) is tested in `pageSettingsFromTheApp.test.tsx`.
 */
import type {takeFromOutlines} from '../src/pageNumbers';

export const asLastSet = () => ({
  ...jest.requireActual('../src/pageNumbers'),
  hasBorderLines: () => false,
  numbersAtOpening: (_outlines: unknown, _size: unknown, current: Parameters<typeof takeFromOutlines>[2]) => ({...current, width: null, colour: null, missing: [], outside: []}),
});
