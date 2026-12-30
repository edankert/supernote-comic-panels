/**
 * The walls after some planned changes, worked out from walls already worked out for other changes (TASK-0081). The walls
 * after a change are its lines painted over the page (`wallsWithPlan` in edits.ts). Painting them all again for every
 * step of a plan was most of the time a plan took to be worked out again. Here the walls of the nearest changes already
 * worked out are copied, and only the cells that the lines in which they differ can reach are painted again: from the
 * template and the page's strokes, then every planned line that reaches them, in the order `wallsWithPlan` paints them.
 * A line added on top of the same changes is painted on the copy as it is. A cell comes out as the whole painting gives
 * it; `checkStepWalls` makes every answer compare itself with the whole painting, and the tests turn it on.
 */
import {paintStrokes, strokeBox, type CellBox} from './fastWalls';
import {carryNewPage, plannedLines, removedPageLines, type PageLines, type PlannedChange} from './edits';
import {carryPanels} from './openSpaces';
import type {CellGrid, PageStroke} from './pixels';

/** Walls already worked out: the planned lines painted on them, each as a stroke with its text, and the page lines taken away. */
type Known = {walls: CellGrid; lines: {stroke: PageStroke; text: string; box: CellBox | null}[]; gone: ReadonlySet<number>};

/** How many walls one page keeps to start from, the last used first: the walls after a step, and others. */
const KEEP_STEPS = 32;
const KEEP_OTHERS = 8;

let patched = 0;
let whole = 0;
let others = 0;
let check = false;

/** How many walls were worked out from other walls since the start. */
export function stepWallsPatched(): number {
  return patched;
}

/**
 * How many walls were worked out from other walls (`patched`), how many had to be painted whole because no walls to
 * start from would do (`whole`: a page line taken away on a page whose strokes are not known), and how many were painted
 * whole after a request of a kind still worked out on cells (`cells`), since the start.
 */
export function stepWallsCounts(): {patched: number; whole: number; cells: number} {
  return {patched, whole, cells: others};
}

/** Makes every answer compare itself, cell by cell, with the walls painted whole, and throw when they differ. For the tests. */
export function checkStepWalls(on: boolean): void {
  check = on;
}

const meets = (a: CellBox, b: CellBox) => a.c0 <= b.c1 && b.c0 <= a.c1 && a.r0 <= b.r1 && b.r0 <= a.r1;

/** The walls for some changes on one page, and the walls it has worked out so far. */
export type StepWalls = {
  /** The walls after the changes: worked out from other walls, or painted whole by `build` when that is not possible. */
  walls: (changes: PlannedChange[], build: () => CellGrid) => CellGrid;
  /**
   * Keeps the walls after a step, so later walls can start from them first. `painted` is true when they were painted
   * whole, after a request of a kind still worked out on cells.
   */
  keep: (changes: PlannedChange[], walls: CellGrid, painted?: boolean) => void;
};

/** The walls maker for a page: its walls without anything planned, and its lines. */
export function stepWallsFor(root: CellGrid, page: PageLines | null): StepWalls {
  const steps: Known[] = [{walls: root, lines: [], gone: new Set()}];
  let rest: Known[] = [];
  let byRef: Map<number, CellBox[]> | null = null;
  const seenLines = new Map<string, Known['lines'][number]>();
  const refBoxes = (ref: number): CellBox[] => {
    if (!byRef) {
      byRef = new Map();
      for (const s of page?.paint?.().strokes ?? []) {
        if (s.box) {
          byRef.set(s.ref, [...(byRef.get(s.ref) ?? []), s.box]);
        }
      }
    }
    return byRef.get(ref) ?? [];
  };
  const describe = (changes: PlannedChange[]): Known => {
    const lines = plannedLines(changes).map(l => {
      const text = l.a.x + ' ' + l.a.y + ' ' + l.b.x + ' ' + l.b.y + ' ' + l.widthPx + ' ' + (l.white ? 1 : 0);
      let line = seenLines.get(text);
      if (!line) {
        // The order of a planned line only sorts the lines of one painting; here they are painted in the order given.
        const stroke: PageStroke = {points: [l.a, l.b], white: l.white, order: 0, straight: true, widthPx: l.widthPx};
        line = {stroke, text, box: strokeBox(stroke, root.cell)};
        seenLines.set(text, line);
      }
      return line;
    });
    const gone = page ? new Set(removedPageLines(changes).map(l => l.ref)) : new Set<number>();
    return {walls: root, lines, gone};
  };
  const remember = (k: Known) => {
    rest = [k, ...rest.slice(0, KEEP_OTHERS - 1)];
  };
  /**
   * The lines in which two sets of walls differ, when the lines they share come in the same order in both: then a cell
   * that none of the differing lines reaches is painted by the same lines in the same order. Null when the order differs.
   */
  const between = (a: Known, b: Known, count: Map<string, number>): {gone: Known['lines']; added: Known['lines']; ontop: boolean} | null => {
    let k = 0;
    while (k < a.lines.length && k < b.lines.length && a.lines[k].text === b.lines[k].text) {
      k++;
    }
    if (k === a.lines.length) {
      return {gone: [], added: b.lines.slice(k), ontop: true};
    }
    const shared = new Map<string, number>();
    for (const l of a.lines) {
      const n = count.get(l.text) ?? 0;
      if ((shared.get(l.text) ?? 0) < n) {
        shared.set(l.text, (shared.get(l.text) ?? 0) + 1);
      }
    }
    const keep = (lines: Known['lines']) => {
      const left = new Map(shared);
      const kept: string[] = [];
      const out: Known['lines'] = [];
      for (const l of lines) {
        const n = left.get(l.text) ?? 0;
        if (n > 0) {
          left.set(l.text, n - 1);
          kept.push(l.text);
        } else {
          out.push(l);
        }
      }
      return {kept, out};
    };
    const x = keep(a.lines);
    const y = keep(b.lines);
    if (x.kept.length !== y.kept.length || x.kept.some((t, i) => t !== y.kept[i])) {
      return {gone: a.lines.slice(k), added: b.lines.slice(k), ontop: false};
    }
    return {gone: x.out, added: y.out, ontop: false};
  };
  const differ = (a: ReadonlySet<number>, b: ReadonlySet<number>) => [...a].filter(x => !b.has(x)).concat([...b].filter(x => !a.has(x)));
  return {
    keep: (changes, walls, painted = false) => {
      const was = rest.find(k => k.walls === walls);
      rest = rest.filter(k => k !== was);
      if (painted) {
        others++;
      }
      steps.splice(1, 0, was ?? {...describe(changes), walls});
      if (steps.length > KEEP_STEPS) {
        steps.length = KEEP_STEPS;
      }
    },
    walls: (changes, build) => {
      const want = describe(changes);
      if (want.lines.length === 0 && want.gone.size === 0) {
        return root;
      }
      const paint = page?.paint?.() ?? null;
      let best: {from: Known; diff: NonNullable<ReturnType<typeof between>>; refs: number[]; cost: number} | null = null;
      const count = new Map<string, number>();
      for (const l of want.lines) {
        count.set(l.text, (count.get(l.text) ?? 0) + 1);
      }
      // The walls that differ least are looked for first: a walls with more or fewer lines differs in at least that many.
      const order = [...steps, ...rest]
        .map(from => ({from, refs: differ(from.gone, want.gone)}))
        .filter(x => x.refs.length === 0 || paint)
        .map(x => ({...x, least: Math.abs(x.from.lines.length - want.lines.length) + x.refs.length}))
        .sort((x, y) => x.least - y.least);
      for (const {from, refs, least} of order) {
        if (best && least >= best.cost) {
          break;
        }
        const diff = between(from, want, count);
        if (!diff) {
          continue;
        }
        const cost = diff.gone.length + diff.added.length + refs.length;
        if (!best || cost < best.cost) {
          best = {from, diff, refs, cost};
        }
      }
      if (!best) {
        whole++;
        const painted = build();
        remember({...want, walls: painted});
        return painted;
      }
      const {from, diff, refs} = best;
      const {cols, rows} = root;
      const cells = new Uint8Array(from.walls.cells);
      const out: CellGrid = {...root, cells};
      const all: CellBox = {c0: 0, c1: cols - 1, r0: 0, r1: rows - 1};
      const boxes: CellBox[] = [];
      if (diff.ontop && refs.length === 0) {
        // Only lines added on top: they are painted last, so they are painted on the copy as they are.
        paintStrokes(out, diff.added.map(l => l.stroke), all);
        boxes.push(...diff.added.flatMap(l => l.box ?? []));
      } else {
        boxes.push(...diff.gone.flatMap(l => l.box ?? []));
        boxes.push(...diff.added.flatMap(l => l.box ?? []));
        boxes.push(...refs.flatMap(refBoxes));
        const goneBoxes = [...want.gone].flatMap(refBoxes);
        for (const raw of boxes) {
          const box = {c0: Math.max(0, raw.c0), c1: Math.min(cols - 1, raw.c1), r0: Math.max(0, raw.r0), r1: Math.min(rows - 1, raw.r1)};
          if (box.c0 > box.c1 || box.r0 > box.r1) {
            continue;
          }
          // The page under the box: the page's walls as they are, unless a line taken away reaches the box.
          const fromPaint = paint !== null && goneBoxes.some(b => meets(b, box));
          const under = fromPaint && paint ? paint.base : root;
          for (let r = box.r0; r <= box.r1; r++) {
            cells.set(under.cells.subarray(r * cols + box.c0, r * cols + box.c1 + 1), r * cols + box.c0);
          }
          if (fromPaint && paint) {
            paintStrokes(out, paint.strokes.filter(s => s.box && meets(s.box, box) && !want.gone.has(s.ref)).map(s => s.stroke), box);
          }
          const lines = want.lines.filter(l => l.box !== null && meets(l.box, box));
          paintStrokes(out, lines.map(l => l.stroke), box);
        }
      }
      patched++;
      carryNewPage(from.walls, out, boxes);
      carryPanels(from.walls, out, boxes);
      if (check) {
        const painted = build();
        const at = painted.cells.findIndex((v, i) => v !== cells[i]);
        if (at >= 0) {
          throw new Error('Step walls differ from the whole painting at cell ' + (at % cols) + ', ' + Math.floor(at / cols));
        }
      }
      remember({...want, walls: out});
      return out;
    },
  };
}
