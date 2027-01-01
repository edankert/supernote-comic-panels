/**
 * The label beside the pen with the place and the angle of a line (TASK-0204). It keeps what the pen tells it in its own
 * state, so a move of the pen draws nothing else again, and it takes no touch. It has no device calls.
 * @format
 */

import React, {useImperativeHandle, useState, type Ref} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {Point, Size} from './geometry';
import {labelPlace, labelText, type LabelledLine} from './lineAtPen';
import {BLACK, LINE, TEXT_SIZE, WHITE} from './Look';

/** A labelled line with the page point under the pen, and `black` while Snap holds it. */
export type LabelData = LabelledLine & {anchor: Point; black: boolean};
/** `show` gives the line under the pen; null goes back to what the label shows at rest. */
export type LabelHandle = {show: (data: LabelData | null) => void};

export function LineLabel({rest = null, page, scale, ref}: {rest?: LabelData | null; page: Size; scale: number; ref: Ref<LabelHandle>}): React.JSX.Element | null {
  const [pen, setPen] = useState<LabelData | null>(null);
  useImperativeHandle(ref, () => ({show: data => setPen(old => (old && data && JSON.stringify(old) === JSON.stringify(data) ? old : data))}), []);
  const data = pen ?? rest;
  if (!data) {
    return null;
  }
  const at = (p: Point) => ({x: p.x * scale, y: p.y * scale});
  const text = labelText(data);
  const place = labelPlace(text, data.direction, [at(data.ends[0]), at(data.ends[1])], at(data.anchor), {width: page.width * scale, height: page.height * scale});
  return (
    <View testID="line-label" pointerEvents="none" style={[styles.label, place, data.black && styles.taken]}>
      <Text style={[styles.words, data.black && styles.takenWords]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: WHITE, borderWidth: LINE, borderColor: BLACK},
  taken: {backgroundColor: BLACK},
  words: {fontSize: TEXT_SIZE, lineHeight: 28, fontWeight: '600', color: BLACK},
  takenWords: {color: WHITE},
});
