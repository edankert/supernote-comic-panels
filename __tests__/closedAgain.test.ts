/**
 * A space without a border that later lines close again is found by the kept outlines as the cells find it (TASK-0124).
 * The page and the presses are the shortest list of seed 1180 of `npm run both-ways`, which failed once the white marks
 * became narrower.
 */
import {checkCarried} from '../src/shapes';
import {compareRuns, type Case} from '../testing/randomPlans';
import {addLine, addRequest, emptyPlan, selectionOf, toggleAt, type RequestDraft} from '../src/requests';
import {firstDifference, pageOn} from '../testing/bothWays';
import {box, pageOf} from '../testing/runPages';

const CASE = {
  seed: 1180,
  page: {
    kind: 'template',
    size: {width: 700, height: 900},
    margin: 100,
    panels: [
      [
        {x: 80, y: 80},
        {x: 620, y: 80},
        {x: 620, y: 316},
        {x: 80, y: 316},
      ],
      [
        {x: 80, y: 332},
        {x: 310, y: 332},
        {x: 310, y: 568},
        {x: 80, y: 568},
      ],
      [
        {x: 326, y: 332},
        {x: 620, y: 332},
        {x: 620, y: 568},
        {x: 326, y: 568},
      ],
      [
        {x: 80, y: 584},
        {x: 280, y: 584},
        {x: 280, y: 820},
        {x: 80, y: 820},
      ],
      [
        {x: 296, y: 584},
        {x: 620, y: 584},
        {x: 620, y: 820},
        {x: 296, y: 820},
      ],
    ],
    loose: null,
  },
  presses: [
    {
      do: 'hold',
      pick: 0.07981770881451666,
      then: 'nudge',
      grip: 'to',
      by: -17,
      snap: false,
      options: {
        gaps: {sideBySide: 48, stacked: 48},
        units: 576,
        penColor: 0,
      },
    },
    {
      do: 'remove',
      select: [
        {x: 523, y: 464},
        {x: 156, y: 648},
      ],
    },
    {
      do: 'off',
      select: [{x: 495, y: 354}],
      options: {
        gaps: {sideBySide: 48, stacked: 48},
        units: 1200,
        penColor: 0,
      },
    },
    {
      do: 'hold',
      pick: 0.02547642355784774,
      then: 'move',
      grip: 'to',
      by: -40,
      snap: false,
      options: {
        gaps: {sideBySide: 16, stacked: 48},
        units: 576,
        penColor: 157,
      },
    },
    {do: 'remove', select: [{x: 412, y: 243}]},
    {
      do: 'grid',
      select: [
        {x: 225, y: 682},
        {x: 209, y: 683},
        {x: 201, y: 208},
      ],
      across: 3,
      down: 3,
      options: {
        gaps: {sideBySide: 48, stacked: 48},
        units: 960,
        penColor: 0,
      },
    },
    {
      do: 'hold',
      pick: 0.5150365687441081,
      then: 'move',
      grip: 'from',
      by: -22,
      snap: true,
      options: {
        gaps: {sideBySide: 0, stacked: 48},
        units: 1200,
        penColor: 157,
      },
    },
    {
      do: 'hold',
      pick: 0.5716740842908621,
      then: 'remove',
      grip: 'to',
      by: 42,
      snap: false,
      options: {
        gaps: {sideBySide: 16, stacked: 16},
        units: 1200,
        penColor: 0,
      },
    },
  ],
} as unknown as Case;

it('the two ways find the same panels after a space is closed again', () => {
  checkCarried((kept, fresh) => firstDifference(kept, fresh, 'sides'));
  try {
    expect(
      compareRuns(CASE, ['cells', 'outlines'], {
        panelSpacing: 40,
        tapSpacing: 80,
        tapsAfter: 'last',
      }),
    ).toBeNull();
  } finally {
    checkCarried(null);
  }
});

/**
 * The ends of the lines of two Grids meet across the gutter between two panels, one cell high, though not in pixels: the
 * cells see a small closed space there, which the outlines alone take for the space round the panels. A tap and the
 * selection then ask the cells (TASK-0177: the throws in `stateFinder` and `selectedAt` had no test).
 */
describe('a space one cell high that the new lines close off', () => {
  const IN_IT = {x: 438, y: 576};
  const gridded = (way: 'cells' | 'outlines') => {
    const page = pageOn(pageOf([box(180, 332, 620, 568), box(339, 584, 620, 820)], 'template'), way);
    const options = {gaps: {sideBySide: 48, stacked: 48}, units: 960, penColor: 0};
    return addRequest(emptyPlan(page), {kind: 'grid', across: 2, down: 1, options, panels: [{x: 300, y: 450}, {x: 480, y: 700}]} as RequestDraft).plan!;
  };
  const bounds = (way: 'cells' | 'outlines') => selectionOf(gridded(way), [IN_IT]).panels.map(p => p.bounds);

  it('is a panel for a tap, on both ways', () => {
    expect([toggleAt(gridded('cells'), [], IN_IT).outcome, toggleAt(gridded('outlines'), [], IN_IT).outcome]).toEqual(['added', 'added']);
  });

  it('is the same selected panel on both ways, also for a line with it selected', () => {
    expect(bounds('cells')).toHaveLength(1);
    expect(bounds('outlines')).toEqual(bounds('cells'));
    const line = (way: 'cells' | 'outlines') =>
      addLine(gridded(way), [IN_IT], {at: {x: 438, y: 577}, direction: 'sideBySide', options: {gaps: {sideBySide: 0, stacked: 0}, units: 576, penColor: 0}, snap: false}).message;
    expect(line('outlines')).toBe(line('cells'));
  });
});

/**
 * A panel with a slanted side that a line does not cut, but that the line changes something beside, is read again
 * (`nearPanelAfter`, TASK-0177: keeping it unread failed no test). Both pages have two panels of the template side by side
 * above, parted by one slanted border; the single press is the shortest list of a random plan that showed it.
 */
describe('a panel with a slanted side beside a change is read again', () => {
  const corners = (...points: [number, number][]) => points.map(([x, y]) => ({x, y}));
  const templateCase = (margin: number, panels: ReturnType<typeof corners>[], at: {x: number; y: number}, snap: boolean, options: object): Case =>
    ({
      seed: 0,
      page: {kind: 'template', size: {width: 700, height: 900}, margin, panels, loose: null},
      presses: [{do: 'line', select: [], at, direction: 'sideBySide', snap, options}],
    }) as unknown as Case;

  it.each([
    [
      'a line that cuts only the panel below and ends on the border under the two slanted panels',
      templateCase(
        60,
        [corners([80, 80], [332, 80], [272, 450], [80, 450]), corners([332, 80], [620, 80], [620, 450], [272, 450]), corners([80, 450], [620, 450], [620, 820], [80, 820])],
        {x: 322, y: 450},
        false,
        {gaps: {sideBySide: 48, stacked: 48}, units: 960, penColor: 0},
      ),
    ],
    [
      'a line with no gap that cuts the panel on the other side of the slanted border',
      templateCase(
        100,
        [
          corners([80, 80], [394, 80], [310, 450], [80, 450]),
          corners([394, 80], [620, 80], [620, 450], [310, 450]),
          corners([80, 450], [291, 450], [291, 820], [80, 820]),
          corners([291, 450], [620, 450], [620, 820], [291, 820]),
        ],
        {x: 439, y: 570},
        true,
        {gaps: {sideBySide: 0, stacked: 48}, units: 1200, penColor: 157},
      ),
    ],
  ])('the two ways find the same after %s', (_name, c) => {
    expect(compareRuns(c, ['cells', 'outlines'], {panelSpacing: 40, tapSpacing: 80, tapsAfter: 'last'})).toBeNull();
  });
});
