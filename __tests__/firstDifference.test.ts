import {firstDifference} from '../testing/firstDifference';

// The cells of a page are compared four bytes at a time (TASK-0123): the first byte that differs must still be the one named.
it('names the first byte that differs between two arrays of bytes, wherever it lies', () => {
  for (const length of [1, 4, 7, 8, 11]) {
    const a = Uint8Array.from({length}, (_x, i) => i);
    expect(firstDifference(a, a.slice(), 'cells')).toBeNull();
    for (let i = 0; i < length; i++) {
      const b = a.slice();
      b[i] += 1;
      b[length - 1] += i < length - 1 ? 1 : 0;
      expect(firstDifference(a, b, 'cells')).toBe(`cells[${i}]: ${a[i]} against ${b[i]}`);
    }
  }
  const whole = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  expect(firstDifference(whole.subarray(1), Uint8Array.from([1, 2, 3, 4, 9, 6, 7, 8]), 'cells')).toBe('cells[4]: 5 against 9');
});
