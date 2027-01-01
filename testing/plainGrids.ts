/**
 * The plain grids that the Layout page offered up to 1.0.9, and its one panel (TASK-0214 took them off the page, as Grid
 * makes them). Tests of other things plan with them by name, so this adds them to the layouts the planner knows. They are in
 * neither set of the Layout page. Import it for its effect.
 */
import {LAYOUTS, type Layout} from '../src/layouts';

const grid = (id: string, label: string, rows: number, cols: number): Layout => ({
  id,
  label,
  section: 'Tall and large',
  rows,
  cols,
  cells: Array.from({length: rows * cols}, (_, i) => ({row: Math.floor(i / cols), col: i % cols, rows: 1, cols: 1})),
});

export const PLAIN_GRIDS: Layout[] = [
  grid('one', 'One panel', 1, 1),
  grid('rows2', '2 rows', 2, 1),
  grid('rows3', '3 rows', 3, 1),
  grid('rows4', '4 rows', 4, 1),
  grid('cols2', '2 columns', 1, 2),
  grid('grid2x2', '2 x 2', 2, 2),
  grid('grid2x3', '2 columns x 3 rows', 3, 2),
  grid('grid3x3', '3 x 3', 3, 3),
  grid('grid2x4', '2 columns x 4 rows', 4, 2),
];

LAYOUTS.push(...PLAIN_GRIDS);

/**
 * The twelve layouts of the page up to 1.0.9, in its order, by the names the planner knows now: the last three are the
 * layouts of the same cells in today's set. A random case drawn from these presses what it pressed before.
 */
export const FIRST_LAYOUTS: string[] = [...PLAIN_GRIDS.map(l => l.id), 'up:AA/BC', 'up:AB/CC', 'up:AB/AC'];
