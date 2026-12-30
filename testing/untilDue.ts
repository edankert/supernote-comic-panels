/**
 * Waiting in the tests of the app for what a tap set going, with no sleep (TASK-0164): a timer of a few milliseconds is
 * waited for until it has run, and no longer. A test calls `watchTimers` once, before the app is loaded.
 */
const due = new Set<unknown>();
let limit = 0;

/**
 * Notes every timer of at most `ms` from here on until it has run or is cleared. Returns a call that puts the timers back.
 */
export function watchTimers(ms: number): () => void {
  limit = ms;
  const [set, clear] = [globalThis.setTimeout, globalThis.clearTimeout];
  const start = set as unknown as (run: (...args: unknown[]) => void, wait?: number, ...rest: unknown[]) => unknown;
  globalThis.setTimeout = ((run: (...args: unknown[]) => void, wait?: number, ...rest: unknown[]) => {
    if ((wait ?? 0) > limit) {
      return start(run, wait, ...rest);
    }
    const id: unknown = start(
      (...args: unknown[]) => {
        due.delete(id);
        run(...args);
      },
      wait,
      ...rest,
    );
    due.add(id);
    return id;
  }) as unknown as typeof setTimeout;
  globalThis.clearTimeout = ((id: Parameters<typeof clearTimeout>[0]) => {
    due.delete(id);
    clear(id);
  }) as typeof clearTimeout;
  return () => {
    globalThis.setTimeout = set;
    globalThis.clearTimeout = clear;
    due.clear();
  };
}

/**
 * Lets everything that is due run, and what it sets going, inside `act`: until no noted timer waits after two turns in a
 * row. A timer that keeps setting itself stops the test.
 */
export async function untilDue(act: (run: () => Promise<void>) => PromiseLike<unknown>): Promise<void> {
  let quiet = 0;
  for (let turns = 0; quiet < 2; turns++) {
    if (turns > 20000) {
      throw new Error('a timer is always due');
    }
    await act(() => new Promise<void>(resolve => setImmediate(resolve)));
    quiet = due.size === 0 ? quiet + 1 : 0;
  }
}
