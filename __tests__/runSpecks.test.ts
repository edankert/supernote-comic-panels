/**
 * No speck of an old side stays when a border with several panels on a side is slanted: the page's lines and then the
 * planned ones are painted with round ends (TASK-0173, the check of 23:13). Pages of the template are left out, since
 * their borders have no line with a width to paint.
 */
import {changeLine, emptyPlan} from '../src/requests';
import {pageOn} from '../testing/bothWays';
import {SHAPES, pageOf, hold, done} from '../testing/runPages';
import {picture} from '../testing/runPicture';

for (const [name, above, below] of SHAPES) {
  for (const kind of ['plugin', 'user'] as const) {
    it(
      name +
        ', ' +
        kind +
        ': no dark pixel off the new borders, and none missing',
      () => {
        const plan = emptyPlan(
          pageOn(pageOf([...above, ...below], kind), 'cells'),
        );
        const line = hold(plan, {x: 200, y: 500}, []).ref;
        const left: string[] = [];
        for (const grip of ['from', 'to'] as const) {
          for (const y of [380, 620]) {
            const a = done(
              changeLine(plan, {
                line,
                grip,
                to: {x: grip === 'to' ? 700 : 100, y},
                snap: false,
              }),
            );
            // The border's middle goes from the end that stays, at 500, to the end that was dragged, at y.
            const [atLeft, atRight] = grip === 'to' ? [500, y] : [y, 500];
            const {specks, holes} = picture(
              a,
              above,
              below,
              x => atLeft + ((atRight - atLeft) * (x - 100)) / 600,
              1,
            );
            if (specks.length + holes.length > 0) {
              left.push(
                grip +
                  ' ' +
                  y +
                  ' specks ' +
                  specks.slice(0, 6).join(' ') +
                  ' holes ' +
                  holes.slice(0, 6).join(' '),
              );
            }
          }
        }
        expect(left).toEqual([]);
      },
    );
  }
}
