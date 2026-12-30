/**
 * The time limits of the tests (TASK-0123, chosen by the owner on 2026-12-28): `npm test` at most 60 s, one test file at most
 * 20 s, `npm run both-ways` at most 3 minutes. A run that goes over prints one line that starts with "TIME LIMIT"; it never
 * fails the run, as the Mac may be busy with the tests of another project. The line gives the load of the Mac, so a slow run
 * on a busy Mac can be told from slow tests.
 *
 * `TimeLimit` is a jest reporter (`jest.config.js`). It speaks only for a whole run started with `npm test`.
 * `scripts/both-ways.js` uses `warningOf` itself. Plain JavaScript, as node loads both without a transform.
 */
const os = require('os');
const path = require('path');

/** In seconds. */
const LIMITS = {run: 60, file: 20, bothWays: 180};

/** The load now: the average number of processes that ran or waited in the last minute. */
const loadNow = () => os.loadavg()[0];

/** The warning for a run, or null when the run and every file are within their limits. */
function warningOf({name, limit, seconds, files = [], fileLimit = LIMITS.file, load}) {
  const slow = files.filter(f => f.seconds > fileLimit).sort((a, b) => b.seconds - a.seconds);
  if (seconds <= limit && slow.length === 0) {
    return null;
  }
  const said = [];
  if (seconds > limit) {
    said.push(`${name} took ${Math.round(seconds)} s; the limit is ${limit} s.`);
  }
  if (slow.length > 0) {
    said.push(`Files over ${fileLimit} s: ${slow.map(f => `${f.name} ${Math.round(f.seconds)} s`).join(', ')}.`);
  }
  said.push(`Load of the Mac: ${load.atStart.toFixed(1)} at the start, ${load.atEnd.toFixed(1)} at the end, on ${load.cores} cores.`);
  return 'TIME LIMIT: ' + said.join(' ');
}

/** True for a run of every test file started with `npm test`: the limits are about that run only. */
function isWholeRun(config) {
  return process.env.npm_lifecycle_event === 'test' && !config.testPathPattern && !config.testNamePattern && !config.onlyChanged && !config.onlyFailures && !config.findRelatedTests && !config.shard;
}

class TimeLimit {
  constructor(globalConfig) {
    this.config = globalConfig;
    this.atStart = loadNow();
  }

  onRunStart() {
    this.atStart = loadNow();
  }

  onRunComplete(_contexts, results) {
    if (!isWholeRun(this.config)) {
      return;
    }
    const files = results.testResults.map(r => ({name: path.relative(this.config.rootDir, r.testFilePath), seconds: r.perfStats.runtime / 1000}));
    const load = {atStart: this.atStart, atEnd: loadNow(), cores: os.cpus().length};
    const warning = warningOf({name: 'npm test', limit: LIMITS.run, seconds: (Date.now() - results.startTime) / 1000, files, load});
    if (warning) {
      process.stderr.write(`\n${warning}\n`);
    }
  }

  getLastError() {}
}

module.exports = TimeLimit;
Object.assign(module.exports, {LIMITS, warningOf, loadNow, TimeLimit});
