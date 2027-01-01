/**
 * The plan on outlines against results recorded from the plugin's own code on 2027-01-01 (TASK-0217): about 300 cases of random
 * presses, on random pages and on pages with several panels on a side, outer borders and L shapes. See
 * `testing/outlinePresses.ts`.
 */
import {inParts} from '../testing/inParts';
import {CASES, runCase, type Run} from '../testing/outlinePresses';

const fs: {readFileSync(path: string, as: 'utf8'): string; writeFileSync(path: string, text: string): void} = require('fs');
const env = (globalThis as unknown as {process: {env: Record<string, string | undefined>}}).process.env;
const FILE = __dirname + '/../testing/fixed/outlinePresses.json';
const PARTS = 10;

const it = inParts(1);
const recorded = (): Record<string, Run> => JSON.parse(fs.readFileSync(FILE, 'utf8'));

it('records the cases when asked', () => {
  if (env.RECORD_FIXED) {
    const lines = CASES.map(c => JSON.stringify(c.name) + ':' + JSON.stringify(runCase(c.make())));
    fs.writeFileSync(FILE, '{\n' + lines.join(',\n') + '\n}\n');
  }
  expect(Object.keys(recorded())).toEqual(CASES.map(c => c.name));
});

it.each(Array.from({length: PARTS}, (_x, i) => i))('the cases of part %d give what was recorded', part => {
  const was = recorded();
  const differing: string[] = [];
  let presses = 0;
  CASES.forEach((c, i) => {
    if (i % PARTS !== part) {
      return;
    }
    const is = runCase(c.make());
    presses += is.presses.length;
    const first = is.presses.findIndex((p, k) => p !== was[c.name].presses[k]);
    if (first >= 0 || is.presses.length !== was[c.name].presses.length) {
      differing.push(c.name + ' at ' + first + ': ' + was[c.name].presses[first] + ' -> ' + is.presses[first]);
    } else {
      expect([c.name, is.panels]).toEqual([c.name, was[c.name].panels]);
    }
  });
  expect(differing.slice(0, 5)).toEqual([]);
  expect(presses).toBeGreaterThan(150);
});
