/**
 * A cut made in one go held in part (TASK-0158): random pages and changes, worked out on cells and on outlines, and no
 * pixel of a row that is not held may change. `npm run both-ways` runs many more seeds (`partHolds.both.ts`).
 */
import * as requests from '../src/requests';
import {buildPage, checkPartCase, inkNow, partCase, rowsNotHeld, type Look} from '../testing/randomPlans';

const LOOK: Look = {panelSpacing: 80, tapSpacing: 160, tapsAfter: 'last'};

describe('random changes to a cut held with only some of its panels selected (TASK-0158)', () => {
  const counts: Record<string, number> = {};

  it('change no pixel of the rows that are not held', () => {
    for (const seed of [3, 6, 10, 19, 33, 46, 94]) {
      expect(rowsNotHeld(partCase(seed), counts)).toBeNull();
    }
  });

  it('come to every kind of change', () => {
    for (const then of ['move', 'slant', 'merge', 'width', 'gap']) {
      expect([then, (counts[then] ?? 0) >= 1]).toEqual([then, true]);
    }
  });

  // Seed 75 differs when a rectangle beside a moved border is not read again (`nearPanelAfter`, TASK-0177).
  it.each([2, 5, 75])('give the same answers on cells and on outlines, seed %i', seed => {
    expect(checkPartCase(seed, ['cells', 'outlines'], LOOK)).toBeNull();
  });
});

/*
 * Found by the random changes: a template row cut with no gap, and the border of one half moved. The white mark over the old
 * border ran on along the other half, whose border was not drawn again, and the whole line could not be moved at all.
 */
describe('a border of the template cut with no gap, moved in part or whole (TASK-0158)', () => {
  const corners = [{x: 80, y: 474}, {x: 620, y: 474}, {x: 620, y: 820}, {x: 80, y: 820}];
  const template = corners.map((a, i): [(typeof corners)[number], (typeof corners)[number]] => [a, corners[(i + 1) % 4]]);
  const CUT = 371;
  const options = {gaps: {sideBySide: 0, stacked: 0}, units: 1200, penColor: 0};
  const cutRow = (planOn: 'cells' | 'outlines') => {
    const page = buildPage({kind: 'template', size: {width: 700, height: 900}, margin: 60, panels: [corners], loose: null}, planOn);
    return requests.addLine(requests.emptyPlan(page), [], {at: {x: CUT, y: 600}, direction: 'sideBySide', snap: false, options}).plan!;
  };
  /** Moves the bottom border under `at`, held with the panels under `selection`, by its grip. */
  const move = (plan: requests.Plan, x: number, selection: {x: number; y: number}[], grip: 'from' | 'middle' | 'to', to: {x: number; y: number}) => {
    const held = requests.heldLineAt(plan, {x, y: 821}, 24, selection)!;
    return requests.changeLine(plan, {line: held.ref, grip, to, snap: false, together: selection});
  };
  const inkAt = (pixels: Uint8Array, x: number, y: number) => pixels[y * 700 + x];

  describe.each(['cells', 'outlines'] as const)('%s', planOn => {
    it.each([
      ['left', 200, 'middle', {x: 200, y: 869}],
      ['right', 500, 'middle', {x: 500, y: 869}],
      ['left', 200, 'to', {x: CUT, y: 860}],
      ['right', 500, 'from', {x: CUT, y: 860}],
    ] as const)('the %s half alone changes no pixel of the other (grip %s)', (half, x, grip, to) => {
      const plan = cutRow(planOn);
      const moved = move(plan, x, [{x, y: 650}], grip, to);
      expect(moved.message).toBe('');
      const [before, after] = [inkNow(plan, template), inkNow(moved.plan!, template)];
      const [from, end] = half === 'left' ? [384, 640] : [50, 358];
      let changed = 0;
      for (let y = 0; y < 900; y++) {
        for (let k = from; k < end; k++) {
          changed += inkAt(before, k, y) === inkAt(after, k, y) ? 0 : 1;
        }
      }
      expect(changed).toBe(0);
    });

    it.each([
      ['both panels', [{x: 226, y: 650}, {x: 500, y: 650}]],
      ['nothing', []],
    ] as const)('with %s selected the whole border moves', (_name, selection) => {
      // With nothing selected the border is held as the page holds it: by a tap with the panels not yet chosen.
      const moved = move(cutRow(planOn), 200, [...selection], 'middle', {x: 200, y: 869});
      expect(moved.message).toBe('');
      const after = inkNow(moved.plan!, template);
      for (const x of [200, 500]) {
        expect([inkAt(after, x, 869), inkAt(after, x, 821)]).toEqual([1, 0]);
      }
    });
  });
});
