/** Reading a page into outlines, once at the opening (TASK-0199). */
import {readOutlines} from '../src/outlineRead';
import type {PageSpec} from '../testing/randomPlans';
import {pageFor} from '../testing/outlinePages';
import {text} from '../testing/outlinePanels';

const rect = (l: number, t: number, r: number, b: number) => [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}];
const spec = (kind: PageSpec['kind'], panels: PageSpec['panels']): PageSpec => ({kind, size: {width: 700, height: 900}, margin: 60, panels, loose: null});
const read = (s: PageSpec) => readOutlines(pageFor(s));

test.each(['own', 'template'] as const)('two panels of the %s page, with the middle of each border', kind => {
  const {panels, loose} = read(spec(kind, [rect(80, 80, 340, 400), rect(360, 80, 620, 400)]));
  expect(panels.map(p => p.id)).toEqual(['p0', 'p1', 'p2']);
  // The empty rest of the page below them is a place where a panel can go, as a tap there always said.
  const [open] = panels.splice(2);
  expect([open.open, open.sides.map(s => s.state)]).toEqual([true, ['off', 'off', 'off', 'off']]);
  // A line of this plugin 6 px wide at 80 covers the pixels 78 to 83, so its middle is 81.
  const o = kind === 'own' ? 1 : 0;
  const near = panels.map(p => p.corners.flatMap(c => [c.x, c.y]));
  [[80, 80, 340, 80, 340, 400, 80, 400], [360, 80, 620, 80, 620, 400, 360, 400]].forEach((want, i) => want.forEach((v, j) => expect(Math.abs(near[i][j] - v - o)).toBeLessThanOrEqual(1)));
  expect(new Set(panels.flatMap(p => p.sides.map(s => s.by)))).toEqual(new Set([kind]));
  expect(new Set(panels.flatMap(p => p.sides.map(s => s.state)))).toEqual(new Set(['drawn']));
  expect(loose).toEqual([]);
});

test('a slanted border keeps its slant', () => {
  const [o] = read(spec('own', [[{x: 80, y: 80}, {x: 400, y: 80}, {x: 340, y: 400}, {x: 80, y: 400}]])).panels;
  expect(text(o)).toBe('81,81 401,81 341,401 81,401');
});

test('an L drawn with this plugin\'s lines has its six corners', () => {
  const l = [[80, 80], [600, 80], [600, 300], [300, 300], [300, 600], [80, 600]].map(([x, y]) => ({x, y}));
  const lines = l.map((a, i) => ({a, b: l[(i + 1) % 6]}));
  const page = pageFor(spec('own', lines.map(({a, b}) => [a, b, b, a])));
  const [o] = readOutlines(page).panels;
  expect(text(o)).toBe('81,81 601,81 601,301 301,301 301,601 81,601');
});

test('an L of the template has its six corners and sides of its own', () => {
  const l = [[80, 80], [600, 80], [600, 300], [300, 300], [300, 600], [80, 600]].map(([x, y]) => ({x, y}));
  const [o] = read(spec('template', l.map((a, i) => [a, l[(i + 1) % 6], l[(i + 1) % 6], a]))).panels;
  expect(o.ink).toBeUndefined();
  expect(o.corners).toHaveLength(6);
  o.corners.forEach((c, i) => expect(Math.hypot(c.x - l[i].x, c.y - l[i].y)).toBeLessThanOrEqual(2));
  expect(new Set(o.sides.map(s => s.by))).toEqual(new Set(['template']));
});

test('a grey border of the template keeps its grey, for a change that draws it anew', () => {
  const page = pageFor(spec('template', [rect(80, 80, 620, 400)]));
  const [o] = readOutlines({...page, ink: {...page.ink!, grey: () => 0x9d}}).panels;
  expect(o.sides.map(s => [s.by, s.penColor])).toEqual(Array(4).fill(['template', 0x9d]));
});

test('a page without panels is the area inside the margins', () => {
  const [o] = read(spec('blank', [])).panels;
  expect([o.area, text(o)]).toEqual([true, '60,60 640,60 640,840 60,840']);
});
