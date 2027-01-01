/**
 * The planned clears of a plan on outlines as Draw, the saved template and the picture count them (TASK-0199): the panel of
 * each is its outline, turned into the cells inside its borders. No device calls.
 * @format
 */
import {plannedClears, type PlannedClear} from './outlineAsk';
import {middleIn, type OutlinePlan} from './outlinePlan';
import {boundsOf, inPanel, type Outline} from './outlineShape';
import {emptyGrid, type CellGrid} from './pixels';
import type {Point, Size} from './geometry';
import type {AcrossChoice} from './plan';

/** The cells whose middle lies inside a panel and not on its border. */
export function regionOfOutline(o: Outline, size: Size): CellGrid {
  const grid = emptyGrid(size);
  const {cell, cols, rows, cells} = grid;
  const boxes = o.ink ?? [boundsOf(o.corners)];
  for (const b of boxes) {
    for (let r = Math.max(0, Math.floor(b.top / cell)); r < Math.min(rows, Math.ceil(b.bottom / cell)); r++) {
      for (let c = Math.max(0, Math.floor(b.left / cell)); c < Math.min(cols, Math.ceil(b.right / cell)); c++) {
        if (inPanel(o, {x: (c + 0.5) * cell, y: (r + 0.5) * cell})) {
          cells[r * cols + c] = 1;
        }
      }
    }
  }
  return grid;
}

/** One planned clear of one panel: what was asked, how many items the Clear page showed, and the panel. */
export type PanelClear = {layerIds: number[]; across: AcrossChoice; count: number; point: Point; panel: Outline};

/** The planned clears one by one, each with the count of its own panel. */
export function panelClears(planned: PlannedClear[]): PanelClear[] {
  return planned.flatMap(({request, panels}) =>
    panels.map(panel => ({
      layerIds: request.layerIds,
      across: request.across,
      count: request.counts[request.panels.indexOf(panel.id)] ?? 0,
      point: middleIn(panel),
      panel,
    })),
  );
}

/** The planned clears as Draw and the saved template count them: each with the cells of its panel (`CountedClear` in supernote.ts). */
export function countedClears(planned: PlannedClear[], size: Size): {layerIds: number[]; across: AcrossChoice; count: number; region: CellGrid}[] {
  return panelClears(planned).map(({layerIds, across, count, panel}) => ({layerIds, across, count, region: regionOfOutline(panel, size)}));
}

/**
 * The plan `next` with every planned clear counted again whose panel is another shape than in `was`, so the picture shows,
 * and Draw asks for, what the panel holds now. A clear keeps its number when `count` cannot tell.
 */
export function recounted(was: OutlinePlan, next: OutlinePlan, count: (panel: Outline, layerIds: number[], across: AcrossChoice) => number | null, always = false): OutlinePlan {
  const before = new Map(plannedClears(was).map(c => [c.request.id, c.panels]));
  const after = new Map(plannedClears(next).map(c => [c.request.id, c.panels]));
  let changed = false;
  const steps = next.steps.map(step => {
    const {request} = step;
    if (request.kind !== 'clear') {
      return step;
    }
    const counts = [...request.counts];
    for (const panel of after.get(request.id) ?? []) {
      const old = before.get(request.id)?.find(o => o.id === panel.id);
      if (!always && (!old || JSON.stringify(old.corners) === JSON.stringify(panel.corners))) {
        continue;
      }
      const at = request.panels.indexOf(panel.id);
      const now = count(panel, request.layerIds, request.across);
      if (now !== null && now !== counts[at]) {
        counts[at] = now;
        changed = true;
      }
    }
    return {...step, request: {...request, counts}};
  });
  return changed ? {...next, steps} : next;
}

/** The number each panel with a planned clear shows on the picture: its clears added up. */
export function outlineClearLabels(planned: PlannedClear[]): {at: Point; count: number}[] {
  const out = new Map<string, {at: Point; count: number}>();
  for (const c of panelClears(planned)) {
    const label = out.get(c.panel.id);
    if (label) {
      label.count += c.count;
    } else {
      out.set(c.panel.id, {at: c.point, count: c.count});
    }
  }
  return [...out.values()];
}
