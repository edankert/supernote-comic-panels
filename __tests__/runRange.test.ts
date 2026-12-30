/** A border with several panels on a side slants over its whole range, whoever drew it (TASK-0173, the check of 23:13). */
import {changeLine, emptyPlan} from '../src/requests';
import {pageOn} from '../testing/bothWays';
import {SHAPES, KINDS, WAYS, pageOf, hold, turned} from '../testing/runPages';

const PLACES = Array.from({length: 21}, (_, i) => 300 + 20 * i);

/** The three pages of runPages, and the same pages turned, where the border is upright. */
const PAGES = SHAPES.flatMap(([name, above, below]) => [
  {name, rects: [...above, ...below], upright: false, kinds: KINDS},
  {
    name: name + ', turned',
    rects: [...above, ...below].map(turned),
    upright: true,
    kinds: ['user'] as const,
  },
]);

for (const {name, rects, upright, kinds} of PAGES) {
  for (const kind of kinds) {
    it(
      name + ', ' + kind + ': either end goes to every place from 300 to 700',
      () => {
        const refused: string[] = [];
        for (const way of WAYS) {
          const plan = emptyPlan(pageOn(pageOf(rects, kind), way));
          const line = hold(
            plan,
            upright ? {x: 500, y: 200} : {x: 200, y: 500},
            [],
          ).ref;
          for (const grip of ['from', 'to'] as const) {
            for (const across of PLACES) {
              const along = grip === 'to' ? 700 : 100;
              const a = changeLine(plan, {
                line,
                grip,
                to: upright ? {x: across, y: along} : {x: along, y: across},
                snap: false,
              });
              if (!a.plan) {
                refused.push(way + ' ' + grip + ' ' + across + ' ' + a.message);
              }
            }
          }
        }
        expect(refused).toEqual([]);
      },
    );
  }
}
