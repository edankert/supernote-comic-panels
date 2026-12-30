import {coversPixel} from '../src/edits';
import {hits, paintHits} from '../testing/coverFast';

it('the quick answer for a line and a pixel is the answer of coversPixel, around lines of every slant and width', () => {
  const differ: string[] = [];
  let covered = 0;
  const ends = [[0, 0], [30, 0], [0, 30], [30, 30], [-30, 17], [7, -30], [1, 1], [40, 3], [2.5, 29.25]];
  for (const [dx, dy] of ends) {
    for (const widthPx of [0.4, 1, 2, 3, 6, 9, 17, 24]) {
      for (const white of [false, true]) {
        const l = {a: {x: 50.25, y: 50}, b: {x: 50.25 + dx, y: 50 + dy}, widthPx, white};
        const painted = new Set<string>();
        paintHits(l, -10, 110, -10, 110, (x, y) => painted.add(x + ' ' + y));
        for (let y = -10; y <= 110; y++) {
          for (let x = -10; x <= 110; x++) {
            const want = coversPixel(l, x, y);
            covered += want ? 1 : 0;
            if (hits(l, x, y) !== want || painted.has(x + ' ' + y) !== want) {
              differ.push([dx, dy, widthPx, x, y].join(' '));
            }
          }
        }
      }
    }
  }
  expect(differ).toEqual([]);
  expect(covered).toBeGreaterThan(10000);
});
