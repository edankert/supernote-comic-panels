/** TASK-0199: a planned clear is counted inside the outline of its panel. No Supernote needed. */
import {outlineClearLabels, panelClears, regionOfOutline} from '../src/outlineClear';
import {plannedClears} from '../src/outlineAsk';
import {addRequest, emptyPlan, planNow} from '../src/outlinePlan';
import {readOutlines} from '../src/outlineRead';
import {cellIn} from '../src/pixels';
import {emptyPlan as oldEmpty, selectionOf} from '../src/requests';
import {pageFor} from '../testing/outlinePages';
import type {PageSpec} from '../testing/randomPlans';

const SIZE = {width: 700, height: 900};
const PANELS: PageSpec['panels'] = [
  [{x: 60, y: 60}, {x: 360, y: 60}, {x: 300, y: 840}, {x: 60, y: 840}],
  [{x: 400, y: 60}, {x: 640, y: 60}, {x: 640, y: 840}, {x: 340, y: 840}],
];
const page = () => pageFor({kind: 'own', size: SIZE, margin: 60, panels: PANELS, loose: null});

it('the cells of an outline are the cells a tap found, but for a cell at a border', () => {
  const p = page();
  const panels = planNow(emptyPlan(readOutlines(p))).panels;
  const old = oldEmpty(p);
  for (const point of [{x: 150, y: 400}, {x: 550, y: 400}]) {
    const now = regionOfOutline(panels.find(o => cellIn(regionOfOutline(o, SIZE), point))!, SIZE);
    const before = selectionOf(old, [point]).panels[0].region;
    let [differ, atBorder] = [0, 0];
    for (let r = 0; r < now.rows; r++) {
      for (let c = 0; c < now.cols; c++) {
        const i = r * now.cols + c;
        if (now.cells[i] !== before.cells[i]) {
          differ++;
          // Both sets hold a cell next to it: the difference is at the edge of the panel, one or two cells wide.
          const around = [-2, -1, 0, 1, 2].flatMap(d => [d, d * now.cols]);
          const near = (g: typeof now) => around.some(d => g.cells[i + d] === 1) && around.some(d => g.cells[i + d] === 0);
          atBorder += near(now) || near(before) ? 1 : 0;
        }
      }
    }
    expect(atBorder).toBe(differ);
  }
});

it('each planned clear keeps the count of its own panel, and a panel cleared twice shows the sum', () => {
  let plan = emptyPlan(readOutlines(page()));
  const [a, b] = planNow(plan).panels;
  plan = addRequest(plan, {kind: 'clear', layerIds: [0], across: 'keep', counts: [2, 5]}, [a.id, b.id]).plan;
  plan = addRequest(plan, {kind: 'clear', layerIds: [1], across: 'remove', counts: [1]}, [b.id]).plan;
  const clears = panelClears(plannedClears(plan));
  expect(clears.map(c => [c.panel.id, c.count, c.across])).toEqual([[a.id, 2, 'keep'], [b.id, 5, 'keep'], [b.id, 1, 'remove']]);
  expect(outlineClearLabels(plannedClears(plan)).map(l => l.count)).toEqual([2, 6]);});
