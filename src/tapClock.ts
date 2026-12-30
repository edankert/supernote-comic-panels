/**
 * The clock of one tap on the plugin's pages, for its device log line (`tapTimeLine` in plan.ts, TASK-0076). The main page
 * tells it when a tap starts, how long the plan took, how long each render worked out its values, and when a render reached
 * the screen. It writes one line per tap, once no work for the tap is left. Nothing here calls the device, and nothing in it
 * throws: a line that cannot be written is dropped.
 */
import {afterLine, tapTimeLine, type TapTimes} from './plan';

/** Where `timePart` reports a part's time: the open tap's clock, set by the main page (TASK-0085). */
let partSink: ((name: string, ms: number) => void) | null = null;

/** Sends the time of each named part to `sink` from now on; null stops it. */
export function reportPartsTo(sink: ((name: string, ms: number) => void) | null): void {
  partSink = sink;
}

/** Runs `work` and reports its time under a short fixed name, such as "cells" or "ways", for the tap's log line. */
export function timePart<T>(name: string, work: () => T): T {
  if (!partSink) {
    return work();
  }
  const t0 = Date.now();
  try {
    return work();
  } finally {
    partSink(name, Date.now() - t0);
  }
}

export type TapClock = {
  /** A tap starts. A tap still open is written first, as far as it got. */
  begin(kind: string): void;
  /** Names the tap again, once the handler knows what it did, such as "select a panel". */
  name(kind: string): void;
  /** The handler of the tap has returned. */
  handled(): void;
  /** The plan was worked out: its time, and how many requests were worked out. */
  planned(ms: number, steps: number): void;
  /** A render of the main page worked out its values in this time. */
  rendered(ms: number): void;
  /** A render reached the screen. `idle` is true when no work for the tap waits; the line is then written. */
  committed(idle: boolean): void;
  /** Asked just after the handler: a tap that changed nothing on the screen is written now, when no work for it waits. */
  quiet(idle: boolean): void;
  /** A named part of the plan or of a render took this time; the line names the parts over PART_LOG_MS (TASK-0085). */
  part(name: string, ms: number): void;
  /** The work done once the last tap showed, by part: written on a line of its own that names that tap. */
  after(parts: Record<string, number>): void;
};

/**
 * A clock that reads the time with `now` and writes each line with `write`. `onCells` counts the panels looked up on the
 * cells because the kept outlines could not tell, since the plugin started (`cellLookups` in shapes.ts); the line shows
 * how many the tap added. `builds` counts, the same way, the walls of a line, Grid or Layout that had to be painted whole
 * because no walls worked out before would do (`stepWallsCounts` in stepWalls.ts). `lineCells` counts the lines that were
 * worked out on the cells because the kept outlines could not tell (`cutFallbacks` in cutOutlines.ts). `wallsAfter` counts
 * the times a plan whose last press was worked out on outlines still read its walls (`wallsAfterPress` in shapes.ts).
 */
export function tapClock(
  now: () => number,
  write: (line: string) => void,
  onCells: () => number = () => 0,
  builds: () => number = () => 0,
  lineCells: () => number = () => 0,
  wallsAfter: () => number = () => 0,
): TapClock {
  let lastKind = 'opening';
  let open: (TapTimes & {start: number; done: boolean; cellsBefore: number; buildsBefore: number; linesBefore: number; wallsBefore: number}) | null = null;
  const finish = () => {
    const t = open;
    open = null;
    if (!t) {
      return;
    }
    try {
      write(tapTimeLine({kind: t.kind, handler: t.handler, plan: t.plan, derived: t.derived, shown: now() - t.start, renders: t.renders, steps: t.steps, parts: t.parts, onCells: onCells() - t.cellsBefore, builds: builds() - t.buildsBefore, lineCells: lineCells() - t.linesBefore, wallsAfter: wallsAfter() - t.wallsBefore}));
    } catch {
      // A log line is never worth a failed tap.
    }
  };
  return {
    begin(kind) {
      finish();
      lastKind = kind;
      open = {kind, parts: {}, start: now(), done: false, handler: 0, plan: 0, derived: 0, shown: 0, renders: 0, steps: 0, cellsBefore: onCells(), buildsBefore: builds(), linesBefore: lineCells(), wallsBefore: wallsAfter()};
    },
    name(kind) {
      if (open) {
        open.kind = kind;
      }
      lastKind = kind;
    },
    handled() {
      if (open && !open.done) {
        open.done = true;
        open.handler = now() - open.start;
      }
    },
    planned(ms, steps) {
      if (open) {
        open.plan += ms;
        open.steps += steps;
      }
    },
    rendered(ms) {
      if (open) {
        open.derived += ms;
        open.renders++;
      }
    },
    committed(idle) {
      if (open && open.done && idle) {
        finish();
      }
    },
    quiet(idle) {
      if (open && open.done && idle && open.renders === 0) {
        finish();
      }
    },
    part(name, ms) {
      if (open?.parts) {
        open.parts[name] = (open.parts[name] ?? 0) + ms;
      }
    },
    after(parts) {
      try {
        write(afterLine(lastKind, parts));
      } catch {
        // A log line is never worth a failed tap.
      }
    },
  };
}
