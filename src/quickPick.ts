/**
 * Quick taps on − or + of a gap are planned once, after a short pause (TASK-0162). The number shows at once. Whatever else is
 * tapped before the pause is over, or while that planning runs, waits for it and then acts on the new plan, so nothing is
 * lost. It has no device calls.
 */
import {useEffect, useRef, useState} from 'react';
import {unstable_batchedUpdates} from 'react-native';
import {commitTypedNumber} from './NumberField';

/** The pause after the last tap on − or + before the change is planned. */
export const QUICK_PICK_PAUSE_MS = 800;

export type QuickPick<K> = {way: K; px: number};

export function useQuickPick<K>(apply: (way: K, px: number) => void, running: () => boolean, working: boolean, keep: (way: K, px: number) => void) {
  const [pending, setPending] = useState<QuickPick<K> | null>(null);
  const [rounds, setRounds] = useState(0);
  const waiting = useRef<QuickPick<K> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** True from the moment a pick is planned until the page was drawn with it. */
  const applied = useRef(false);
  /** The tap that waits for the pick. */
  const next = useRef<(() => void) | null>(null);
  const applyNow = useRef(apply);
  applyNow.current = apply;
  /** Each tap's handler as the last render made it, so a tap that waited acts on the page as it is then. */
  const handlers = useRef(new Map<string, (...args: never[]) => unknown>());

  const stop = () => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };
  const start = () => {
    stop();
    // A timer is no tap handler: unbatched, every value the pick sets draws the whole page at once (TASK-0199).
    timer.current = setTimeout(() => unstable_batchedUpdates(() => void flush()), QUICK_PICK_PAUSE_MS);
  };
  /** Plans the waiting pick now. True when there was one, so what comes next has to wait for the page. */
  function flush(): boolean {
    const pick = waiting.current;
    if (!pick) {
      return false;
    }
    if (running()) {
      start();
      return true;
    }
    stop();
    waiting.current = null;
    applied.current = true;
    setPending(null);
    setRounds(n => n + 1);
    applyNow.current(pick.way, pick.px);
    return true;
  }

  useEffect(() => {
    if (running() || working) {
      return;
    }
    if (next.current && flush()) {
      return;
    }
    applied.current = false;
    const run = next.current;
    next.current = null;
    run?.();
    // Only a planning that ended or a new pick is a reason to look; `running` and `flush` are made anew at each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rounds, working]);
  const keepNow = useRef(keep);
  keepNow.current = keep;
  /** Hands a waiting pick to `keep`, without planning it, and forgets the tap that waits. */
  const drop = () => {
    stop();
    const pick = waiting.current;
    waiting.current = null;
    next.current = null;
    if (pick) {
      keepNow.current(pick.way, pick.px);
      setPending(null);
    }
  };
  // The plugin closes with a pick still waiting: it is kept too.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => drop, []);

  const step = (way: K, px: number) => {
    if (waiting.current && waiting.current.way !== way) {
      flush();
    }
    waiting.current = {way, px};
    setPending(waiting.current);
    start();
  };

  return {
    /** The pick the column shows before it is planned. */
    pending,
    /** A tap on − or +. */
    step,
    /** A typed number: planned at once. */
    pick: (way: K, px: number) => {
      step(way, px);
      flush();
    },
    /** The handler of another tap: a waiting pick is planned first. */
    after:
      <A extends unknown[], R>(kind: string, run: (...args: A) => R) => {
        handlers.current.set(kind, run as (...args: never[]) => unknown);
        return (...args: A): R => {
          commitTypedNumber();
          if (flush() || applied.current) {
            next.current = () => (handlers.current.get(kind) as unknown as (...a: A) => R)(...args);
            return undefined as R;
          }
          return run(...args);
        };
      },
    /** When the plan goes: a waiting pick is handed to `keep` only. */
    drop,
  };
}
