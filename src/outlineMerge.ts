/**
 * Merge on outlines (TASK-0199): the panels chosen and the gaps between them become one panel, an L or any other shape too.
 * Each gap between two facing sides is bridged, and the outside of all of it together is the new outline. No device calls.
 * @format
 */
import {MERGE_REACH_PX} from './edits';
import type {Point} from './geometry';
import {alongOf, areaOf, inside, lengthOf, meet, sideOf, tidied, type Outline, type OutlineSide, type Through} from './outlineShape';
import {borderSidesOf, facingSides, LEVEL_PX, placedSide, type PlacedSide} from './outlineSides';

export type Shape = {corners: Point[]; sides: OutlineSide[]};

/** Two points this near are one corner. */
const SAME_PX = 0.05;
const samePlace = (a: Point, b: Point) => Math.abs(a.x - b.x) < SAME_PX && Math.abs(a.y - b.y) < SAME_PX;

/** The sides next to a side, at its left or top end and at its other end. */
function endSides(s: PlacedSide): [number, number] {
  const n = s.o.corners.length;
  const [before, after] = [(s.side + n - 1) % n, (s.side + 1) % n];
  return alongOf(s.d, sideOf(s.o, s.side)[0]) <= alongOf(s.d, sideOf(s.o, s.side)[1]) ? [before, after] : [after, before];
}

/** The part of the gap between two facing sides that joins them, clockwise. Where one side goes on past the other, the shorter panel's end is carried across. */
function bridge(a: PlacedSide, b: PlacedSide): Shape {
  const ends = ([0, 1] as const).map(i => {
    const [pa, pb] = [a.line[i], b.line[i]];
    const [va, vb] = [alongOf(a.d, pa), alongOf(b.d, pb)];
    const [sa, sb] = [a.o.sides[endSides(a)[i]], b.o.sides[endSides(b)[i]]];
    if (Math.abs(va - vb) <= LEVEL_PX) {
      return {pa, pb, look: a.to - a.from >= b.to - b.from ? sa : sb};
    }
    const aShorter = i === 0 ? va > vb : va < vb;
    const [short, long] = aShorter ? [a, b] : [b, a];
    const side = endSides(short)[i];
    const across = meet(sideOf(short.o, side), long.line) ?? long.line[i];
    return aShorter ? {pa, pb: across, look: sa} : {pa: across, pb, look: sb};
  });
  const corners = [ends[0].pa, ends[0].pb, ends[1].pb, ends[1].pa];
  const sides = [ends[0].look, b.o.sides[b.side], ends[1].look, a.o.sides[a.side]];
  return areaOf(corners) >= 0 ? {corners, sides} : {corners: [...corners].reverse(), sides: [sides[2], sides[1], sides[0], sides[3]]};
}

/** The outside of shapes that touch or overlap, clockwise; holes are filled. */
export function outsideOf(shapes: Shape[]): Shape | null {
  const edges = shapes.flatMap(s => s.corners.map((a, i) => ({a, b: s.corners[(i + 1) % s.corners.length], look: s.sides[i], of: s})));
  type Edge = {a: Point; b: Point; look: OutlineSide};
  const kept: Edge[] = [];
  for (const e of edges) {
    const line: Through = [e.a, e.b];
    const length = lengthOf(line);
    if (length < SAME_PX) {
      continue;
    }
    // Cut the edge at every corner on it and every edge across it, then keep the parts with nothing beyond them.
    const cuts = [0, 1];
    for (const f of edges) {
      for (const p of [f.a, meet(line, [f.a, f.b])]) {
        if (p) {
          const t = ((p.x - e.a.x) * (e.b.x - e.a.x) + (p.y - e.a.y) * (e.b.y - e.a.y)) / (length * length);
          const off = Math.abs((p.x - e.a.x) * (e.b.y - e.a.y) - (p.y - e.a.y) * (e.b.x - e.a.x)) / length;
          if (off < SAME_PX && t * length > SAME_PX && (1 - t) * length > SAME_PX) {
            cuts.push(t);
          }
        }
      }
    }
    cuts.sort((p, q) => p - q);
    const at = (t: number): Point => ({x: e.a.x + (e.b.x - e.a.x) * t, y: e.a.y + (e.b.y - e.a.y) * t});
    const out = {x: ((e.b.y - e.a.y) / length) * SAME_PX * 2, y: ((e.a.x - e.b.x) / length) * SAME_PX * 2};
    for (let i = 1; i < cuts.length; i++) {
      const [a, b, m] = [at(cuts[i - 1]), at(cuts[i]), at((cuts[i - 1] + cuts[i]) / 2)];
      const beyond = {x: m.x + out.x, y: m.y + out.y};
      if ((cuts[i] - cuts[i - 1]) * length > SAME_PX && !shapes.some(s => inside(s.corners, beyond)) && !kept.some(k => samePlace(k.a, a) && samePlace(k.b, b))) {
        kept.push({a, b, look: e.look});
      }
    }
  }
  const loops: Shape[] = [];
  while (kept.length) {
    const loop = [kept.splice(0, 1)[0]];
    while (!samePlace(loop[loop.length - 1].b, loop[0].a)) {
      const end = loop[loop.length - 1];
      const next = kept.map((k, i) => ({k, i})).filter(({k}) => Math.hypot(k.a.x - end.b.x, k.a.y - end.b.y) < 4 * SAME_PX);
      if (next.length === 0) {
        break;
      }
      loop.push(kept.splice(next[0].i, 1)[0]);
    }
    loops.push({corners: loop.map(l => l.a), sides: loop.map(l => l.look)});
  }
  return loops.reduce<Shape | null>((best, l) => (l.corners.length > 2 && (!best || areaOf(l.corners) > areaOf(best.corners)) ? l : best), null);
}

/** The panels joined into one outline without an id, or null when one of them touches none of the others across a gap. */
export function mergedOutline(chosen: Outline[], all: Outline[]): Omit<Outline, 'id'> | null {
  const sides = borderSidesOf(all);
  const ids = new Set(chosen.map(o => o.id));
  const bridges: Shape[] = [];
  const joined = new Set([chosen[0].id]);
  const pairs: [string, string][] = [];
  for (const o of chosen) {
    for (let i = 0; i < o.sides.length; i++) {
      const s = placedSide(o, i);
      if (!s.low || o.sides[i].state !== 'drawn') {
        continue;
      }
      for (const t of facingSides(sides, s, MERGE_REACH_PX, true).filter(f => ids.has(f.panel))) {
        pairs.push([s.panel, t.panel]);
        bridges.push(bridge(s, t));
      }
    }
  }
  for (let grew = true; grew; ) {
    grew = false;
    for (const [a, b] of pairs) {
      if (joined.has(a) !== joined.has(b)) {
        joined.add(a).add(b);
        grew = true;
      }
    }
  }
  if (joined.size < chosen.length) {
    return null;
  }
  const out = outsideOf([...chosen, ...bridges]);
  return out && tidied(out.corners, out.sides);
}
