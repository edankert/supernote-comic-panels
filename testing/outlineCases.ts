/**
 * Pages for the comparison of the two plans that the random ones seldom reach (TASK-0199): borders with several panels on a side,
 * lines in line, outer borders dragged to the edge and back, and L shapes, each also turned to a page wider than high.
 */
import type {SplitDirection} from '../src/layouts';
import type {Point, Rect} from '../src/geometry';
import {cornersOf} from '../src/outlineShape';
import {randomCase, randomFrom, type Case, type PageKind, type Press} from './randomPlans';

const SIZE = {width: 700, height: 900};
const box = (left: number, top: number, right: number, bottom: number): Rect => ({left, top, right, bottom});

/** The page kinds by name, each with its panels: the gap between them is 20 px. */
export const PAGES: Record<string, Rect[]> = {
  'two above one': [box(80, 80, 340, 440), box(360, 80, 620, 440), box(80, 460, 620, 820)],
  'one above three': [box(80, 80, 620, 440), box(80, 460, 240, 820), box(260, 460, 440, 820), box(460, 460, 620, 820)],
  'two above two others': [box(80, 80, 270, 440), box(290, 80, 620, 440), box(80, 460, 420, 820), box(440, 460, 620, 820)],
  'one beside two': [box(80, 80, 340, 820), box(360, 80, 620, 400), box(360, 420, 620, 820)],
  'two rows of two': [box(80, 80, 340, 440), box(360, 80, 620, 440), box(80, 460, 340, 820), box(360, 460, 620, 820)],
  'four in the corners of one': [box(80, 80, 250, 300), box(270, 80, 620, 300), box(80, 320, 250, 820), box(270, 320, 440, 820), box(460, 320, 620, 820)],
};
const NAMES = Object.keys(PAGES);

const at = (r: Rect): Point => ({x: Math.round((r.left + r.right) / 2), y: Math.round((r.top + r.bottom) / 2)});
const OPTIONS = {gaps: {sideBySide: 20, stacked: 20}, units: 576, penColor: 0};

/** The presses that belong to a kind of page, before the ones the seed picks. */
function firstPresses(rects: Rect[], next: () => number, way: 'runs' | 'edges' | 'L'): Press[] {
  const hold = (then: 'move' | 'slant' | 'nudge', by: number, snap: boolean): Press => ({do: 'hold', pick: next(), then, grip: next() < 0.5 ? 'from' : 'to', by: Math.round(by), snap, options: OPTIONS});
  const small = () => (next() - 0.5) * 120;
  if (way === 'edges') {
    // Outer borders lie 80 px from the edge: far enough to reach it, or a little less.
    return Array.from({length: 5}, () => hold(next() < 0.8 ? 'move' : 'slant', (next() < 0.5 ? -1 : 1) * (50 + next() * 40), next() < 0.5));
  }
  if (way === 'L') {
    const three = [...rects].sort(() => next() - 0.5).slice(0, 3).map(at);
    return [{do: 'merge', select: three, options: OPTIONS}, hold('move', small(), true), {do: 'setting', select: [three[0]], change: {width: 960}, options: OPTIONS}, hold('slant', small(), false), {do: 'off', select: [three[0]], options: OPTIONS}];
  }
  return Array.from({length: 4}, () => hold((['move', 'slant', 'nudge', 'move'] as const)[Math.floor(next() * 4)], small(), next() < 0.5));
}

/** A page of one of these kinds with presses that fit it, then some random ones. */
export function shapedCase(seed: number, way: 'runs' | 'edges' | 'L'): Case & {name: string} {
  const next = randomFrom(seed * 1013 + way.length);
  const name = NAMES[seed % NAMES.length];
  const rects = PAGES[name];
  const kind: PageKind = Math.floor(seed / NAMES.length) % 2 ? 'template' : 'own';
  const more = randomCase(seed).presses.filter(p => p.do !== 'start').slice(0, 5);
  return {seed, name, page: {kind, size: SIZE, margin: 60, panels: rects.map(cornersOf), loose: null}, presses: [...firstPresses(rects, next, way), ...more]};
}

const swap = ({x, y}: Point): Point => ({x: y, y: x});
const other = (d: SplitDirection): SplitDirection => (d === 'sideBySide' ? 'stacked' : 'sideBySide');

/** The same page and presses with left and right for top and bottom: a page wider than high. */
export function turnedCase<C extends Case>(c: C): C {
  const press = (p: Press): Press => {
    let q = {...p} as Press;
    if ('select' in q) {
      q = {...q, select: q.select.map(swap)};
    }
    if ('options' in q) {
      const {gaps} = q.options;
      q = {...q, options: {...q.options, gaps: {sideBySide: gaps.stacked, stacked: gaps.sideBySide}}};
    }
    if (q.do === 'line') {
      return {...q, at: swap(q.at), direction: other(q.direction)};
    }
    if (q.do === 'grid') {
      return {...q, across: q.down, down: q.across};
    }
    return q.do === 'setting' && 'gap' in q.change ? {...q, change: {...q.change, gap: other(q.change.gap)}} : q;
  };
  const {size, panels, loose} = c.page;
  const page = {...c.page, size: {width: size.height, height: size.width}, panels: panels.map(q => [q[0], q[3], q[2], q[1]].map(swap)), loose: loose && (loose.map(swap) as [Point, Point])};
  return {...c, page, presses: c.presses.map(press)};
}
