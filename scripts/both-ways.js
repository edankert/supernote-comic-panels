#!/usr/bin/env node
/**
 * Compares many random plans worked out on cells and on outlines. Run by `npm run both-ways` (TASK-0115).
 * The plans of `__tests__/both-ways/manyPlans.both.ts` are worked through by several processes at the same time, with
 * `movedLine.both.ts` beside them. Each process takes the next plan nobody has taken, so all of them end together however
 * long each plan takes. `BOTH_WAYS_JOBS` sets how many run at once (one for each core when not set) and `BOTH_WAYS_SEEDS`
 * how many plans there are (300 when not set).
 * Node 24.14.0 sometimes crashes while it frees memory, so a process that is ended by a signal starts again, at most twice,
 * and takes the plans it had not finished. The run passes only when every process passed and every plan reported that it
 * was compared. A run over 3 minutes says so
 * in a line that starts with "TIME LIMIT" and passes all the same (TASK-0123).
 */
const {spawn} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {LIMITS, loadNow, warningOf} = require('../testing/timeLimit');

const ROOT = path.join(__dirname, '..');
const JEST = path.join(ROOT, 'node_modules', 'jest', 'bin', 'jest.js');
const SEEDS = Number(process.env.BOTH_WAYS_SEEDS ?? 300);
const JOBS = Number(process.env.BOTH_WAYS_JOBS ?? os.cpus().length);
const CONFIG = path.join(ROOT, 'testing', 'jest.both-ways.config.js');
const STARTS = 3;

/** Runs one test file in its own process. Resolves {code, signal, out}. */
function runFile(name, env) {
  return new Promise(resolve => {
    const args = [JEST, '-c', CONFIG, '--runInBand', '--testMatch', `**/__tests__/both-ways/${name}`];
    const child = spawn(process.execPath, args, {cwd: ROOT, env: {...process.env, ...env}});
    let out = '';
    const take = data => {
      out += data;
    };
    child.stdout.on('data', take);
    child.stderr.on('data', take);
    child.on('error', error => resolve({code: 1, signal: null, out: out + error.message}));
    child.on('close', (code, signal) => resolve({code, signal, out}));
  });
}

async function main() {
  if (![SEEDS, JOBS].every(n => Number.isInteger(n) && n > 0)) {
    throw new Error('BOTH_WAYS_SEEDS and BOTH_WAYS_JOBS must be whole numbers above 0.');
  }
  const started = Date.now();
  const atStart = loadNow();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'both-ways-'));
  const log = path.join(dir, 'output.txt');
  // A process takes a plan by making the file with its number here; only one process can make it.
  const claims = path.join(dir, 'claims');
  fs.mkdirSync(claims);
  const env = {BOTH_WAYS_SEEDS: String(SEEDS), BOTH_WAYS_CLAIMS: claims};
  const work = [
    {label: 'the moved line', name: 'movedLine.both.ts'},
    {label: 'cuts held in part', name: 'partHolds.both.ts'},
  ];
  for (let job = 0; job < Math.min(JOBS, SEEDS); job++) {
    work.push({label: `process ${job + 1}`, name: 'manyPlans.both.ts'});
  }
  const compared = new Set();
  const failed = [];
  let differences = 0;
  let comparisons = 0;
  /** After a crash, gives back the plans this process had taken and not finished, so they are taken again. */
  const giveBack = owner => {
    for (const seed of fs.readdirSync(claims)) {
      if (!compared.has(seed) && fs.readFileSync(path.join(claims, seed), 'utf8') === owner) {
        fs.rmSync(path.join(claims, seed));
      }
    }
  };
  /** Counts what one start of a process printed. */
  const take = out => {
    for (const m of out.matchAll(/^COMPARED (\d+) after (\d+) comparisons$/gm)) {
      compared.add(m[1]);
      comparisons += Number(m[2]);
    }
    const found = out.match(/^DIFFERENCE [\s\S]*?(?=^COMPARED )/gm) ?? [];
    differences += found.length;
    found.forEach(text => console.log(text.trim().split('\n').map(line => line.slice(0, 600)).join('\n')));
    return found.length;
  };
  const next = async () => {
    for (let item = work.shift(); item; item = work.shift()) {
      let res;
      let found = 0;
      for (let start = 1; start <= STARTS; start++) {
        const owner = `${item.label}, start ${start}`;
        res = await runFile(item.name, {...env, BOTH_WAYS_OWNER: owner});
        fs.appendFileSync(log, `\n===== ${owner}, code ${res.code}, signal ${res.signal}\n${res.out}`);
        found += take(res.out);
        if (!res.signal) {
          break;
        }
        giveBack(owner);
        console.log(`${item.label}: the process ended with ${res.signal}${start < STARTS ? ', so it starts again' : ''}.`);
      }
      if (res.code !== 0) {
        failed.push(item.label);
        if (found === 0) {
          console.log(`${item.label} failed:\n${res.out.slice(-3000)}`);
        }
      }
    }
  };
  await Promise.all(Array.from({length: JOBS}, next));
  const seconds = Math.round((Date.now() - started) / 1000);
  console.log(`${compared.size} of ${SEEDS} plans compared (${comparisons} comparisons) in ${seconds} s, ${differences} with a difference. ${failed.length ? 'Failed: ' + failed.join(', ') + '.' : 'Every process passed.'} All output: ${log}`);
  process.exitCode = failed.length === 0 && differences === 0 && compared.size === SEEDS ? 0 : 1;
  const warning = warningOf({name: 'npm run both-ways', limit: LIMITS.bothWays, seconds, load: {atStart, atEnd: loadNow(), cores: os.cpus().length}});
  if (warning) {
    console.log(warning);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
