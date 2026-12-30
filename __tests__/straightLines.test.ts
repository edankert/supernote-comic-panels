/** TASK-0112: the correction of the points of a straight line before it is written (REF-0011, "The correction"). */
import {correctGeometry, correctPoint} from '../src/straightLines';

/**
 * How the Supernote writes and reads one axis of a point (REF-0011, "The sums"), written here on its own so that the test
 * does not take them from the code it tests. `stored` is the number of steps the page has along that axis.
 */
const readBack = (value: number, length: number, stored: number, flipped: boolean): number => {
  const from = (v: number) => (flipped ? length - 1 - v : v);
  const down = Math.round((from(value) * stored) / (length - 1));
  return from(Math.round((down * length) / stored));
};

describe.each([
  ['1920 x 2560', {width: 1920, height: 2560}, {across: 16224, down: 21632}],
  ['1404 x 1872', {width: 1404, height: 1872}, {across: 11864, down: 15819}],
])('every position of a %s page', (_name, page, stored) => {
  it.each(['x', 'y'] as const)('%s: the corrected write reads at most 1 px off, and no further in 20 rounds', axis => {
    const length = axis === 'x' ? page.width : page.height;
    const steps = axis === 'x' ? stored.across : stored.down;
    const flipped = axis === 'x';
    const worst = {off: 0, moved: 0};
    for (let p = 0; p < length; p++) {
      // What the plugin reads of a line that was drawn at p.
      const read = readBack(p, length, steps, flipped);
      let value = read;
      let first: number | null = null;
      for (let round = 0; round < 20; round++) {
        const corrected = correctPoint({x: value, y: value}, page)[axis];
        value = readBack(corrected, length, steps, flipped);
        first = first ?? value;
      }
      worst.off = Math.max(worst.off, Math.abs((first as number) - read));
      worst.moved = Math.max(worst.moved, Math.abs(value - (first as number)));
    }
    expect(worst.off).toBeLessThanOrEqual(1);
    expect(worst.moved).toBe(0);
  });

  it('without the correction some positions move (so the correction is needed)', () => {
    let moved = 0;
    for (let p = 0; p < page.height; p++) {
      const once = readBack(p, page.height, stored.down, false);
      moved += readBack(once, page.height, stored.down, false) !== once ? 1 : 0;
    }
    expect(moved).toBeGreaterThan(0);
  });
});

describe('correctGeometry', () => {
  const page = {width: 1920, height: 2560};
  const line = {type: 'straightLine', penWidth: 576, points: [{x: 100, y: 101}, {x: 900, y: 1801}]};

  it('returns a new geometry with each point corrected, and leaves the one given', () => {
    const before = JSON.parse(JSON.stringify(line));
    const made = correctGeometry(line, page) as typeof line;
    expect(made.points).toEqual(line.points.map(p => correctPoint(p, page)));
    expect(made.penWidth).toBe(576);
    expect(line).toEqual(before);
  });

  it('changes nothing for a page size the library does not list, or with no size', () => {
    expect(correctGeometry(line, {width: 1000, height: 1000})).toBe(line);
    expect(correctGeometry(line, undefined)).toBe(line);
  });

  it('does not correct a circle or an ellipse, which were not measured', () => {
    for (const type of ['GEO_circle', 'GEO_ellipse']) {
      const round = {...line, type};
      expect(correctGeometry(round, page)).toBe(round);
    }
  });
});
