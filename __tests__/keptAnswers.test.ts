/**
 * Answers kept with a plan or with a set of walls (TASK-0076): the lines that can be held, the border under a tap, whether a
 * held border may slant, the values of the column, and whether Merge can work. A kept answer is never given for another
 * plan, other walls or another selection, and over a run of taps, changes and Undo every answer equals the one worked out
 * afresh. A refused slant is still refused, with the same sentence, when it is tried.
 */
import {canMerge, resolveSelection} from '../src/edits';
import type {Point} from '../src/geometry';
import {LINE_REACH_PX, OUTER_SLANT_SIDES_MESSAGE} from '../src/plan';
import type {CellGrid} from '../src/pixels';
import {
  addRequest,
  changeLine,
  changeSetting,
  heldLine,
  heldLineAt,
  heldLines,
  planWalls,
  removeHeld,
  selectionAfter,
  settingsShown,
  whyNoSlant,
  type HeldRef,
  type Plan,
} from '../src/requests';
import {MARGIN, OPTIONS, SIZE, drafts, middleOf, pageElements, panelRects, planOf, planPageOf} from '../testing/tapPage';

const page = planPageOf(pageElements(10, 40));
const rects = panelRects(10);
/** The same plan as a new object, so nothing kept for the plan counts; what each step keeps is still shared. */
const afresh = (plan: Plan): Plan => ({...plan});
/** The same walls as a new grid, so nothing kept for the walls counts. */
const freshWalls = (g: CellGrid): CellGrid => ({...g, cells: new Uint8Array(g.cells)});

/** Below the left piece of the fifth panel, after five upright lines. A slant of it leaves the side above with a slanted side at its end. */
const BESIDE_L: Point = {x: 300, y: 1515};
/** The gap between the first two panels, and between the last two. */
/** The upright border beside the slanted one. */
const BESIDE_SLANT: Point = {x: 100, y: 1150};
const GAP: Point = {x: (rects[0].right + rects[1].left) / 2, y: rects[0].top + 100};
const LAST_GAP: Point = {x: (rects[8].right + rects[9].left) / 2, y: rects[8].top + 100};

describe('a held border that may not slant', () => {
  it('is refused with the same sentence when the slant is tried, whether or not the answer was asked before', () => {
    const five = planOf(page, drafts(5));
    const below = heldLineAt(five, BESIDE_L, LINE_REACH_PX)!;
    const plan = changeLine(five, {line: below.ref, grip: 'from', to: {x: below.ends[0].x, y: below.ends[0].y + 60}, snap: false}).plan!;
    const held = heldLineAt(plan, BESIDE_SLANT, LINE_REACH_PX)!;
    expect('at' in held.ref).toBe(true);
    const slant = (p: Plan) => {
      const [a] = held.ends;
      return changeLine(p, {line: held.ref, grip: 'from', to: {x: a.x + 40, y: a.y}, snap: false});
    };
    const tried = afresh(plan);
    const first = slant(tried);
    expect(first.plan).toBeNull();
    const why = whyNoSlant(plan, held.ref);
    expect(why).toBe(OUTER_SLANT_SIDES_MESSAGE);
    expect(first.message).toBe(why);
    expect(whyNoSlant(plan, held.ref)).toBe(why);
    const again = slant(plan);
    expect([again.plan, again.message]).toEqual([null, why]);
    expect(whyNoSlant(tried, held.ref)).toBe(why);
  });

  it('a border that may slant answers "" in this plan, though another border was refused in it', () => {
    const plan = planOf(page, drafts(5));
    whyNoSlant(plan, heldLineAt(plan, BESIDE_L, LINE_REACH_PX)!.ref);
    const gap = heldLineAt(plan, GAP, LINE_REACH_PX)!;
    expect(whyNoSlant(plan, gap.ref)).toBe('');
  });
});

describe('a kept answer is for its own plan, walls and selection only', () => {
  it('another plan has its own held lines', () => {
    const five = planOf(page, drafts(5));
    const six = addRequest(five, drafts(6)[5]).plan!;
    expect(heldLines(five)).toHaveLength(5);
    expect(heldLines(six)).toHaveLength(6);
    expect(heldLines(five)).toHaveLength(5);
  });

  it('the column shows the values of the selection and the settings asked about, not of an earlier question', () => {
    const plan = planOf(page, drafts(1));
    const wide = {...OPTIONS, units: 960};
    const inPlanned = [{x: rects[0].left + 100, y: middleOf(rects[0]).y}];
    expect(settingsShown(plan, [], null, OPTIONS).width).toBe(576);
    expect(settingsShown(plan, [], null, wide).width).toBe(960);
    expect(settingsShown(plan, inPlanned, null, wide).width).toBe(576);
    const restyled = changeSetting(plan, [], null, {width: 960}, OPTIONS).plan!;
    expect(settingsShown(restyled, inPlanned, null, wide).width).toBe(960);
    expect(settingsShown(plan, inPlanned, null, wide).width).toBe(576);
  });

  it('Merge is asked again for other walls and for other panels', () => {
    const plan = planOf(page, drafts(1));
    const walls = planWalls(plan);
    const pieces = resolveSelection(walls, SIZE, MARGIN, selectionAfter(plan)).panels;
    const apart = resolveSelection(walls, SIZE, MARGIN, [middleOf(rects[0]), middleOf(rects[9])]).panels;
    expect(canMerge(walls, pieces)).toBe(true);
    expect(canMerge(walls, apart)).toBe(false);
    expect(canMerge(walls, pieces)).toBe(true);
    const other = planWalls(planOf(page, []));
    const across = resolveSelection(other, SIZE, MARGIN, selectionAfter(plan)).panels;
    expect(across).toHaveLength(1);
    expect(canMerge(other, across)).toBe(false);
  });
});

describe('over taps, changes and Undo the kept answers equal the answers worked out afresh', () => {
  /** The answers the main page asks of a plan, with the selections and held lines of a few taps. */
  const answers = (plan: Plan, walls: CellGrid) => {
    const taps: Point[] = [GAP, LAST_GAP, BESIDE_L, middleOf(rects[0]), middleOf(rects[3]), {x: 60, y: 1280}, ...plan.steps.slice(-2).flatMap((_s, i) => heldLines(plan).slice(i, i + 1).map(l => l.ends[0]))];
    const refs: HeldRef[] = [...heldLines(plan).map(l => l.ref), ...taps.flatMap(t => heldLineAt(plan, t, LINE_REACH_PX)?.ref ?? [])];
    const selections: Point[][] = [[], [middleOf(rects[0])], selectionAfter(plan), [middleOf(rects[2]), middleOf(rects[3])]];
    return {
      lines: heldLines(plan),
      at: taps.map(t => heldLineAt(plan, t, LINE_REACH_PX)),
      held: refs.map(r => heldLine(plan, r)),
      slants: refs.map(r => whyNoSlant(plan, r)),
      shown: selections.flatMap(s => [settingsShown(plan, s, null, OPTIONS), ...refs.slice(0, 2).map(r => settingsShown(plan, s, r, {...OPTIONS, units: 960}))]),
      merge: selections.map(s => canMerge(walls, resolveSelection(walls, SIZE, MARGIN, s).panels)),
    };
  };

  it('plans of 0, 1, 5 and 12 requests, a moved line, a slanted border, a removed line, and back again', () => {
    const plans = [0, 1, 5, 12].map(n => planOf(page, drafts(n)));
    const twelve = plans[3];
    const ref: HeldRef = {request: twelve.steps[11].request.id, line: 0};
    const held = heldLine(twelve, ref)!;
    const tries: string[] = [];
    const sure = (a: {plan: Plan | null; message: string}) => {
      tries.push(a.message);
      if (!a.plan) {
        throw new Error('refused: ' + tries.join(' / '));
      }
      return a.plan;
    };
    const moved = sure(changeLine(twelve, {line: ref, grip: 'middle', to: {x: (held.ends[0].x + held.ends[1].x) / 2, y: held.ends[0].y + 30}, snap: false}));
    const gap = heldLineAt(moved, LAST_GAP, LINE_REACH_PX)!;
    const slanted = sure(changeLine(moved, {line: gap.ref, grip: 'to', to: {x: gap.ends[1].x + 40, y: gap.ends[1].y}, snap: false}));
    const removed = sure(removeHeld(slanted, ref, OPTIONS));
    for (const plan of [...plans, moved, slanted, removed, slanted, moved, twelve, plans[1], plans[0]]) {
      const kept = answers(plan, planWalls(plan));
      const keptAgain = answers(plan, planWalls(plan));
      const copy = afresh(plan);
      const worked = answers(copy, freshWalls(planWalls(copy)));
      expect(keptAgain).toEqual(kept);
      expect(kept).toEqual(worked);
    }
  });
});
