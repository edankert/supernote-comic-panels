/**
 * Values the tests take as given, recorded in `testing/fixed/*.json` (TASK-0217). They are the plans that the planner of up
 * to 1.1.1 made for these pages: changes for Draw, outlines of pages and the like. That planner is gone, the code under
 * test is the code that reads them. Each value is found by the name of the test that asks for it and its turn in that test.
 */
const fs: {readFileSync(path: string, as: 'utf8'): string; writeFileSync(path: string, text: string): void; existsSync(path: string): boolean} = require('fs');
const env = (globalThis as unknown as {process: {env: Record<string, string | undefined>}}).process.env;

const fileOf = (name: string) => __dirname + '/fixed/' + name + '.json';
const read = new Map<string, Record<string, unknown>>();
const turns = new Map<string, number>();

function replacer(_key: string, v: unknown): unknown {
  if (v instanceof Uint8Array) {
    return {$bytes: v.length, ones: Array.from(v).flatMap((x, i): (number | [number, number])[] => (x === 0 ? [] : x === 1 ? [i] : [[i, x]]))};
  }
  if (v instanceof Set) {
    return {$set: [...v]};
  }
  if (v instanceof Map) {
    return {$map: [...v]};
  }
  if (typeof v === 'function' || (typeof v === 'number' && !Number.isFinite(v))) {
    throw new Error('cannot be recorded: ' + String(v));
  }
  return v;
}

function reviver(_key: string, v: unknown): unknown {
  const o = v as {$bytes?: number; ones?: (number | [number, number])[]; $set?: unknown[]; $map?: [unknown, unknown][]} | null;
  if (o && typeof o === 'object') {
    if (o.$bytes !== undefined) {
      const bytes = new Uint8Array(o.$bytes);
      for (const e of o.ones!) {
        const [at, value] = typeof e === 'number' ? [e, 1] : e;
        bytes[at] = value;
      }
      return bytes;
    }
    if (o.$set) {
      return new Set(o.$set);
    }
    if (o.$map) {
      return new Map(o.$map);
    }
  }
  return v;
}

const load = (name: string): Record<string, unknown> => (fs.existsSync(fileOf(name)) ? JSON.parse(fs.readFileSync(fileOf(name), 'utf8')) : {});

/** The next value of this name for the test that runs, a fresh copy each time. */
export function fixed<T>(name: string, make?: () => T): T {
  const test = expect.getState().currentTestName ?? '';
  const of = name + '|' + test;
  const turn = (turns.get(of) ?? 0) + 1;
  turns.set(of, turn);
  const key = test + '#' + turn;
  if (env.RECORD_FIXED && make) {
    const all = load(name);
    all[key] = JSON.parse(JSON.stringify(make(), replacer));
    const lines = Object.keys(all).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(all[k]));
    fs.writeFileSync(fileOf(name), '{\n' + lines.join(',\n') + '\n}\n');
    read.delete(name);
  }
  if (!read.has(name)) {
    read.set(name, load(name));
  }
  const value = read.get(name)![key];
  if (value === undefined) {
    throw new Error('testing/fixed/' + name + '.json has nothing for "' + key + '"');
  }
  return JSON.parse(JSON.stringify(value), reviver) as T;
}
