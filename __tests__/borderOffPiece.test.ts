/**
 * A panel that lies in open space can take its name from a Border off: the cells find it by that name, the kept outlines
 * did not, and refused to move a border that the cells let move (seed 1108 of `npm run both-ways`).
 */
import {compareRuns, randomCase, type Press} from '../testing/randomPlans';

const gaps = (by: number) => ({sideBySide: by, stacked: by});

/** The six presses that are left of the seed. */
const PRESSES: Press[] = [
  {do: 'line', select: [{x: 199, y: 87}, {x: 188, y: 508}, {x: 461, y: 308}], at: {x: 198, y: 152}, direction: 'stacked', snap: true, options: {gaps: gaps(48), units: 1200, penColor: 157}},
  {do: 'off', select: [{x: 404, y: 239}, {x: 390, y: 522}], options: {gaps: gaps(16), units: 576, penColor: 0}},
  {do: 'grid', select: [{x: 404, y: 239}, {x: 390, y: 522}], across: 1, down: 1, options: {gaps: gaps(16), units: 576, penColor: 0}},
  {do: 'hold', pick: 0.27021595113910735, then: 'move', grip: 'to', by: 27, snap: true, options: {gaps: gaps(16), units: 1200, penColor: 0}},
  {do: 'line', select: [{x: 604, y: 478}, {x: 306, y: 156}, {x: 463, y: 131}], at: {x: 255, y: 449}, direction: 'stacked', snap: false, options: {gaps: gaps(48), units: 576, penColor: 0}},
  {do: 'earlier', pick: 0.4933899943716824, then: 'move', by: -41, options: {gaps: gaps(0), units: 960, penColor: 0}},
];

it('cells and outlines agree when a later line cuts a panel named by a Border off', () => {
  const c = {...randomCase(1108), presses: PRESSES};
  expect(compareRuns(c, ['cells', 'outlines'], {panelSpacing: 40, tapSpacing: 80, tapsAfter: 'last'})).toBeNull();
});
