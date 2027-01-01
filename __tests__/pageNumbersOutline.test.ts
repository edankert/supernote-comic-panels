/** TASK-0199: the numbers of a page from its panels as outlines are the numbers the old read gave. No Supernote needed. */
import {sameGaps, sameMargins} from '../src/layouts';
import {emptyPlan, planNow} from '../src/outlinePlan';
import {readOutlines} from '../src/outlineRead';
import {takeFromOutlines, takeFromPage, type Taken} from '../src/pageNumbers';
import {emptyPlan as oldEmpty} from '../src/requests';
import {fixed} from '../testing/fixed';
import {pageFor} from '../testing/outlinePages';
import type {PageSpec} from '../testing/randomPlans';

const START = {margins: sameMargins(120), gaps: sameGaps(48)};
const SIZE = {width: 700, height: 900};
const rect = (l: number, t: number, r: number, b: number) => [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}];

const PAGES: [string, PageSpec['panels']][] = [
  ['four panels', [rect(60, 60, 320, 420), rect(360, 60, 640, 420), rect(60, 470, 320, 840), rect(360, 470, 640, 840)]],
  ['two panels side by side', [rect(80, 80, 340, 800), rect(360, 80, 620, 800)]],
  ['a slanted gap', [[{x: 60, y: 60}, {x: 360, y: 60}, {x: 300, y: 840}, {x: 60, y: 840}], [{x: 400, y: 60}, {x: 640, y: 60}, {x: 640, y: 840}, {x: 340, y: 840}]]],
];

describe.each(['own', 'template'] as const)('a %s page', kind => {
  it.each(PAGES)('with %s', (_name, panels) => {
    const page = pageFor({kind, size: SIZE, margin: 60, panels, loose: null});
    const old = fixed<Taken>('pageNumbersOutline', () => takeFromPage(oldEmpty(page), START));
    const now = takeFromOutlines(planNow(emptyPlan(readOutlines(page))).panels, SIZE, START);
    expect(now).toEqual(old);
  });
});

it('a new page shows nothing', () => {
  const page = pageFor({kind: 'own', size: SIZE, margin: 60, panels: [], loose: null});
  const now = takeFromOutlines(planNow(emptyPlan(readOutlines(page))).panels, SIZE, START);
  expect(now.margins).toEqual(START.margins);
  expect(now.missing.length).toBe(7);
});
