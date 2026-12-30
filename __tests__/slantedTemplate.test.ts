/**
 * TASK-0138: the panels of a template with slanted borders, read by the template reader, are found with their slants.
 */
import {emptyPlan, outlinesOf, selectionOf, toggleAt} from '../src/requests';
import {keptPanels} from '../src/shapes';
import {SLANTED_PANELS, templatePage} from '../testing/templatePage';

it('a tap in each panel of a slanted template selects that panel, with its slanted sides', () => {
  const plan = emptyPlan(templatePage('slanted', 0, true));
  const kept = keptPanels(outlinesOf(plan));
  const got = SLANTED_PANELS.slice(0, 4).map(corners => {
    const middle = {x: corners.reduce((n, c) => n + c.x, 0) / 4, y: corners.reduce((n, c) => n + c.y, 0) / 4 + 60};
    const panel = selectionOf(plan, toggleAt(plan, [], middle).points).panels[0];
    const found = panel && kept.find(k => k.region === panel.region);
    if (!found || found.sides.kind !== 'quad') {
      return panel ? 'not a panel with four sides' : 'nothing';
    }
    const near = found.sides.quad.corners.every((c, i) => Math.hypot(c.x - corners[i].x, c.y - corners[i].y) < 16);
    return near ? 'found' : JSON.stringify(found.sides.quad.corners);
  });
  expect(got).toEqual(['found', 'found', 'found', 'found']);
});
