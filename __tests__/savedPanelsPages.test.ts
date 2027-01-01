/**
 * The panels taken from the text in the background picture beside those measured on that picture (TASK-0216).
 * @format
 */
import type {DrawPanels} from '../src/draw-panels';
import {toDrawPanels} from '../src/outlineDraw';
import {emptyPlan} from '../src/outlinePlan';
import {cornersOf, type Outline, type OutlinePage} from '../src/outlineShape';
import {sameMargins} from '../src/layouts';
import {border, box, panel} from '../testing/outlinePanels';
import {fromText, furthest, looks, reread, type Opening} from '../testing/savedPage';
import {panelsBlockText, readPanelsBlock} from '../src/savedPanels';
import {SIZE, SLANTED_PANELS} from '../testing/templatePage';

const MARGIN = sameMargins(120);
const OPENING: Opening = {size: SIZE, margin: MARGIN};
const drawOf = (panels: Outline[], margin = MARGIN): DrawPanels => toDrawPanels(emptyPlan({size: SIZE, margin, panels, loose: []} as OutlinePage));

function compare(draw: DrawPanels, opening: Opening = OPENING) {
  const read = reread(draw, opening).panels;
  const text = fromText(draw, opening);
  if (!('page' in text)) {
    throw new Error(text.why);
  }
  expect(text.page.panels.map(o => o.id)).toEqual(read.map(o => o.id));
  expect(text.page.panels.map(looks)).toEqual(read.map(looks));
  // A pixel of rounding.
  text.page.panels.forEach((o, i) => expect(furthest(o, read[i])).toBeLessThanOrEqual(1));
  expect(text.page.loose).toEqual([]);
}

test('straight panels in three colours and widths', () => {
  compare(
    drawOf([
      box('p0', 120, 120, 900, 900, border(8, 'own', 0)),
      box('p1', 948, 120, 1800, 900, border(8, 'own', 157)),
      box('p2', 120, 948, 900, 1700, border(6, 'own', 201)),
      box('p3', 948, 948, 1800, 1700, border(12, 'own', 157)),
      box('p4', 120, 1748, 1800, 2440, border(4, 'own', 0)),
    ]),
  );
});

test.each([0, 4, 8, 12, 16, 20])('with a margin of %i px the panels are as a reading finds them, or nothing is saved', margin => {
  const [right, bottom] = [SIZE.width - margin, SIZE.height - margin];
  const draw = drawOf([box('p0', margin, margin, 900, 900), box('p1', 948, margin, right, 900), box('p2', margin, 948, right, bottom)], sameMargins(margin));
  const opening = {size: SIZE, margin: sameMargins(margin)};
  const text = fromText(draw, opening);
  if (margin < 12) {
    expect(text).toEqual({why: 'a border is at the page edge'});
  } else {
    compare(draw, opening);
  }
});

test('a panel with a side without a border is not saved', () => {
  const o = box('p0', 120, 120, 1800, 2440);
  const draw = drawOf([{...o, sides: o.sides.map((s, i) => (i === 0 ? {...s, state: 'edge' as const} : s))}]);
  expect(fromText(draw, OPENING)).toEqual({why: 'a side of a panel has no border'});
});

test('slanted panels, as on the page with slanted gaps', () => {
  compare(drawOf(SLANTED_PANELS.map((c, i) => panel('p' + i, c))));
});

/** Why a tick keeps the saved panels rather than reading the picture again (`whyNotFromPicture`). */
test('two borders close together are read as one wide one, and the saved panels are not', () => {
  // Width 0.7 (9 px) and the smallest gap, which the screen offers.
  const draw = drawOf([box('p0', 120, 120, 900, 900, border(9)), box('p1', 912, 120, 1800, 900, border(9))]);
  expect(reread(draw, {...OPENING, gaps: 12}).panels.map(looks)[0].sides[1]).toBe('drawn 21 0');
  const made = panelsBlockText(draw) as {text: string};
  const saved = readPanelsBlock(made.text, SIZE) as {panels: {width: number}[][]};
  expect(saved.panels.map(sides => sides.map(s => s.width))).toEqual([[9, 9, 9, 9], [9, 9, 9, 9]]);
});

test('an L of level and upright sides beside a panel', () => {
  const l = panel('p0', [{x: 120, y: 120}, {x: 900, y: 120}, {x: 900, y: 948}, {x: 1800, y: 948}, {x: 1800, y: 2440}, {x: 120, y: 2440}]);
  compare(drawOf([l, box('p1', 948, 120, 1800, 900)]));
});

test('a panel without a border comes from its shape, as on a reading', () => {
  const widths = {top: 8, right: 8, bottom: 8, left: 8};
  const shapes = [{corners: cornersOf({left: 948, top: 120, right: 1800, bottom: 900}) as never, widths}];
  const draw = drawOf([box('p0', 120, 120, 900, 900), box('p2', 120, 948, 1800, 2440)]);
  compare(draw, {...OPENING, shapes});
});

test('a page with room for an empty place is read, and so is one the reading could not tell', () => {
  const three = drawOf([box('p0', 120, 120, 900, 900), box('p1', 948, 120, 1800, 900), box('p2', 120, 948, 900, 1700)]);
  expect(reread(three, OPENING).panels.some(o => o.open)).toBe(true);
  expect(fromText(three, OPENING)).toEqual({why: 'there is room for an empty place, which only a reading finds'});
  // The page's margins are narrower than the ones set now: nothing changes. Wider ones leave room beside the panels.
  const full = drawOf([box('p0', 300, 300, 1620, 2260)]);
  expect(fromText(full, OPENING)).toHaveProperty('why');
  expect(fromText(full, {size: SIZE, margin: sameMargins(300)})).toHaveProperty('page');
});
