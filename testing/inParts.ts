/**
 * Runs the tests of one long file in several files at the same time (TASK-0115), as one file can use only one core. The test
 * file calls `const it = inParts(3)`, and two files beside it, with 2 and 3 at the end of the name, import it. Each of the
 * three then runs every third test: the file name says which part it is. Each test runs in exactly one of them.
 * A test must not rely on what the test before it left behind, and a `describe` with a `beforeEach` needs at least as many
 * tests as there are parts: jest refuses a `beforeEach` with no test beside it.
 */
type Test = (name: string, work: () => void | Promise<void>, timeout?: number) => void;
type Each = <T>(cases: readonly T[]) => (name: string, work: (...values: T extends readonly unknown[] ? T : [T]) => void | Promise<void>, timeout?: number) => void;

export function inParts(parts: number): Test & {each: Each} {
  const part = Number(/(\d+)\.test\.tsx?$/.exec(expect.getState().testPath ?? '')?.[1] ?? 1) - 1;
  let count = 0;
  const mine = () => count++ % parts === part;
  const one: Test = (name, work, timeout) => {
    if (mine()) {
      it(name, work as () => void, timeout);
    }
  };
  const each: Each = cases => (name, work, timeout) => {
    const kept = cases.filter(mine);
    if (kept.length > 0) {
      it.each(kept as never[])(name, work as never, timeout);
    }
  };
  return Object.assign(one, {each});
}
