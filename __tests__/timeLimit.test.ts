/**
 * The warning about a test run that takes too long (TASK-0123): `npm test` and `npm run both-ways` print it when over a
 * limit, and it never changes the result of the run (`testing/timeLimit.js`).
 */
import os from 'os';

const {LIMITS, warningOf, TimeLimit} = require('../testing/timeLimit');

const busy = {atStart: 14.25, atEnd: 16, cores: 12};
const file = (name: string, seconds: number) => ({testFilePath: '/project/__tests__/' + name, perfStats: {runtime: seconds * 1000}});

/** What the reporter prints for a run of this length with these files, run as `event` with these choices of jest. */
function printed(seconds: number, files: ReturnType<typeof file>[], choices: object = {}, event = 'test'): string[] {
  const before = process.env.npm_lifecycle_event;
  process.env.npm_lifecycle_event = event;
  const write = jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
  const now = jest.spyOn(Date, 'now').mockReturnValue(1000000);
  try {
    const reporter = new TimeLimit({rootDir: '/project', testPathPattern: '', testNamePattern: '', ...choices});
    const results = Object.freeze({startTime: 1000000 - seconds * 1000, testResults: Object.freeze(files.map(f => Object.freeze(f))), success: true});
    reporter.onRunStart();
    expect(reporter.onRunComplete(new Set(), results)).toBeUndefined();
    expect(reporter.getLastError()).toBeUndefined();
    return write.mock.calls.map(c => String(c[0]));
  } finally {
    now.mockRestore();
    write.mockRestore();
    process.env.npm_lifecycle_event = before;
  }
}

it('keeps the limits the owner chose', () => {
  expect(LIMITS).toEqual({run: 60, file: 20, bothWays: 180});
});

it('says nothing when the run and each file are under their limits', () => {
  expect(printed(60, [file('a.test.ts', 20), file('b.test.ts', 3)])).toEqual([]);
});

it('over the limit of the run: names the limit, the time and how busy the Mac was', () => {
  const [line, ...more] = printed(72.4, [file('a.test.ts', 12)]);
  expect(more).toEqual([]);
  expect(line).toContain('npm test took 72 s; the limit is 60 s.');
  expect(line).toMatch(/Load of the Mac: [\d.]+ at the start, [\d.]+ at the end, on \d+ cores\./);
  expect(line).not.toContain('a.test.ts');
});

it('names each file over its limit, the slowest first, also when the run is under its own', () => {
  const [line] = printed(45, [file('a.test.ts', 21), file('b.test.ts', 4), file('c.test.tsx', 33.6)]);
  expect(line).toContain('Files over 20 s: __tests__/c.test.tsx 34 s, __tests__/a.test.ts 21 s.');
  expect(line).not.toContain('b.test.ts');
  expect(line).not.toContain('npm test took');
});

it('says nothing for a run of only some tests, or for a run that is not npm test', () => {
  const slow = [file('a.test.ts', 90)];
  expect(printed(90, slow, {testPathPattern: 'a.test'})).toEqual([]);
  expect(printed(90, slow, {testNamePattern: 'one test'})).toEqual([]);
  expect(printed(90, slow, {onlyChanged: true})).toEqual([]);
  expect(printed(90, slow, {onlyFailures: true})).toEqual([]);
  for (const event of ['speed', 'speed:tablet', 'both-ways', '']) {
    expect(printed(90, slow, {}, event)).toEqual([]);
  }
});

it('the comparison of plans has the same line above 3 minutes', () => {
  expect(warningOf({name: 'npm run both-ways', limit: LIMITS.bothWays, seconds: 180, load: busy})).toBeNull();
  expect(warningOf({name: 'npm run both-ways', limit: LIMITS.bothWays, seconds: 250, load: busy})).toBe(
    'TIME LIMIT: npm run both-ways took 250 s; the limit is 180 s. Load of the Mac: 14.3 at the start, 16.0 at the end, on 12 cores.',
  );
  expect(os.cpus().length).toBeGreaterThan(0);
});
