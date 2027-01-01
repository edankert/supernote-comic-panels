/**
 * The places Snap takes, drawn on the picture (TASK-0204): a short thin line, on white so that it shows on a black
 * border, and a ring round the one a line took. On the screen only, and no touch. No device calls.
 * @format
 */

import React from 'react';
import {StyleSheet, View} from 'react-native';
import type {Point} from './geometry';
import type {Mark} from './lineAtPen';
import {BLACK, WHITE} from './Look';

/** The sizes of a mark in screen units: a short line and a ring. */
export const TICK = {length: 14, width: 2, edge: 2};
export const RING = 20;

const box = (p: Point, width: number, height: number) => ({left: p.x - width / 2, top: p.y - height / 2, width, height});

/** The marks, drawn once for a list of them. */
export const SnapMarks = React.memo(function Marks({marks, scale}: {marks: Mark[]; scale: number}): React.JSX.Element {
  return (
    <>
      {marks.map((m, i) => {
        const p = {x: m.at.x * scale, y: m.at.y * scale};
        const [width, length] = [TICK.width, TICK.length];
        const size = (w: number, l: number) => (m.upright ? box(p, w, l) : box(p, l, w));
        return (
          <React.Fragment key={i}>
            <View pointerEvents="none" style={[styles.at, styles.white, size(width + 2 * TICK.edge, length)]} />
            <View testID="snap-tick" pointerEvents="none" style={[styles.at, styles.ink, size(width, length)]} />
          </React.Fragment>
        );
      })}
    </>
  );
});

/** A ring round each place a snapped line took. */
export function SnapRings({rings, scale}: {rings: Point[]; scale: number}): React.JSX.Element {
  return (
    <>
      {rings.map((r, i) => (
        <View key={i} testID="snap-ring" pointerEvents="none" style={[styles.at, styles.ring, box({x: r.x * scale, y: r.y * scale}, RING, RING)]} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  at: {position: 'absolute'},
  ink: {backgroundColor: BLACK},
  white: {backgroundColor: WHITE},
  ring: {borderWidth: 3, borderColor: BLACK, borderRadius: RING / 2},
});
