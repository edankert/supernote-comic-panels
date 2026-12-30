/**
 * Random plans worked out both ways (FEAT-0011, TASK-0079): a few fixed seeds, so `npm test` stays quick. `npm run
 * both-ways` runs many more (`__tests__/both-ways/`). A failure prints the seed, the page, the shortest list of presses
 * that still differs and the first difference (`testing/randomPlans.ts`). The second part breaks the outlines way on
 * purpose and checks that the comparison sees it.
 */
import * as edits from '../src/edits';
import type {Point} from '../src/geometry';
import {sameGaps} from '../src/layouts';
import type {PlanPage} from '../src/requests';
import {checkSeed, shortest, report, type Case, type Look, type PageSpec, type Press} from '../testing/randomPlans';
import {inParts} from '../testing/inParts';

/** These tests take long, so they run in 4 files at the same time: this one and those that end on a number (TASK-0123). */
const it = inParts(4);

/** The panel under a tap every 40 page pixels after each press; the line under a tap every 80 after the last four. */
const LOOK: Look = {panelSpacing: 40, tapSpacing: 80, tapsAfter: 'last'};
/**
 * Two seeds of each kind of page: the seed picks the kind in turn (lines of this plugin, a template, a blank page). Seed 39
 * has a cut that slants across the whole page, as on the owner's page, and slants a border beside it again (`tiltedSeed`).
 * Seed 10 differs when a panel beside a change is kept without being read again (`nearPanelAfter`, TASK-0177).
 */
const SEEDS = [1, 2, 3, 4, 5, 6, 10, 39];

describe('random plans give the same answers on cells and on outlines', () => {
  it.each(SEEDS)('seed %i', seed => {
    const difference = checkSeed(seed, ['cells', 'outlines'], LOOK);
    if (difference) {
      throw new Error(difference);
    }
  });
});

describe('the comparison fails when the outlines way is broken on purpose (TASK-0079)', () => {
  const corners = (left: number, top: number, right: number, bottom: number): Point[] => [
    {x: left, y: top},
    {x: right, y: top},
    {x: right, y: bottom},
    {x: left, y: bottom},
  ];
  const page: PageSpec = {kind: 'own', size: {width: 700, height: 900}, margin: 60, panels: [corners(80, 80, 326, 820), corners(374, 80, 620, 820)], loose: null};
  const options = {gaps: sameGaps(48), units: 576, penColor: 0};
  const line = (x: number): Press => ({do: 'line', select: [{x: 200, y: 400}], at: {x, y: 400}, direction: 'sideBySide', snap: false, options});
  /** A press that changes nothing the broken part touches, so the shortest list leaves it out. */
  const clear: Press = {do: 'clear', select: [{x: 500, y: 400}]};
  const quick: Look = {panelSpacing: 80, tapSpacing: 160, tapsAfter: 'every'};

  /** The report for a case with one part of `edits.ts` broken on the outlines page only, twice, to see that it is the same. */
  function brokenRun<K extends 'planPageLine' | 'borderUnder'>(c: Case, name: K, broken: (actual: (typeof edits)[K], ...args: Parameters<(typeof edits)[K]>) => ReturnType<(typeof edits)[K]>): string[] {
    const actual = edits[name];
    let outlines: PlanPage | null = null;
    const spy = jest.spyOn(edits, name).mockImplementation(((...args: Parameters<(typeof edits)[K]>) => {
      const ctx = args[name === 'planPageLine' ? 4 : 3] as edits.PlanContext | null;
      return ctx && outlines && ctx.walls === outlines.walls ? broken(actual, ...args) : (actual as (...a: unknown[]) => unknown)(...args);
    }) as never);
    try {
      return [0, 1].map(() => {
        const found = shortest(c, ['cells', 'outlines'], quick, (_a, b) => {
          outlines = b;
        });
        return found ? report(found, c.presses.length, ['cells', 'outlines']) : '';
      });
    } finally {
      spy.mockRestore();
    }
  }

  it('a planned line 4 px off on outlines: the line is named, the press is the only one left, and a second run says the same', () => {
    const [first, again] = brokenRun({seed: 0, page, presses: [clear, line(200)]}, 'planPageLine', (actual, ...args) => {
      const r = actual(...args);
      const shift = (p: Point) => ({x: p.x + 4, y: p.y});
      return r.change ? {...r, change: {...r.change, lines: r.change.lines.map(l => ({...l, a: shift(l.a), b: shift(l.b)}))}} : r;
    });
    expect(first).toMatch(/after press 1 of the 1 left of 2: .*\.changes\[0\]\.lines\[0\]\.a\.x: \d+ against \d+/);
    expect(again).toBe(first);
  });

  it('another sentence for a refused line on outlines: the sentence is named', () => {
    const [first, again] = brokenRun({seed: 0, page, presses: [clear, line(92)]}, 'planPageLine', (actual, ...args) => {
      const r = actual(...args);
      return r.change ? r : {...r, message: r.message + ' (outlines)'};
    });
    expect(first).toMatch(/after press 1 of the 1 left of 2: answer\.attempt\.message: ".+" against ".+ \(outlines\)"/);
    expect(again).toBe(first);
  });

  it('no border under a tap on outlines: the tap is named', () => {
    const [first, again] = brokenRun({seed: 0, page, presses: [clear]}, 'borderUnder', () => null);
    expect(first).toMatch(/after press 0 of the 0 left of 1: answer\.probe\.taps\.\(\d+,\d+\)\.line: \{.+ against null/);
    expect(again).toBe(first);
  });
});
