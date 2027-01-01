/**
 * Pages for the plan on outlines (TASK-0199): the random pages of `randomPlans.ts`, with the cells of a template taken from
 * its ink pixel by pixel, as the plugin reads a real one, so its borders are measured to the pixel.
 */
import type {InkPixels} from '../src/inkPixels';
import {emptyGrid, type CellGrid} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import type {PlanPage} from '../src/requests';
import {buildPage, type PageSpec} from './randomPlans';

const LAYERS = [{layerId: 1, name: 'Panels'}];

function cellsOf(ink: InkPixels): CellGrid {
  const grid = emptyGrid({width: ink.width, height: ink.height});
  for (let y = 0; y < ink.height; y++) {
    for (let x = 0; x < ink.width; x++) {
      if (ink.ink(x, y)) {
        grid.cells[Math.floor(y / grid.cell) * grid.cols + Math.floor(x / grid.cell)] = 1;
      }
    }
  }
  return grid;
}

export function pageFor(spec: PageSpec): PlanPage {
  const page = buildPage(spec, 'outlines');
  if (spec.kind !== 'template' || !page.ink) {
    return page;
  }
  const lines = pageLinesFor(cellsOf(page.ink), spec.size, [], new Set([1]), LAYERS);
  return {...page, lines, walls: lines.without(new Set())};
}
