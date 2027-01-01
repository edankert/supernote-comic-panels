/**
 * The two gaps of the working page under the name "Gaps" on its line (TASK-0208): one row each, its name at the left and a
 * number field of 12 to 96 px at the right (TASK-0162). "Horizontal", the space between two panels on top of each other,
 * stands first, then "Vertical", the space between two panels side by side. A gap shows "Mixed" when the selected lines
 * differ in it.
 * @format
 */
import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {GAP_MAX, GAP_MIN, type Gaps} from './layouts';
import {BLACK, TEXT_SIZE} from './Look';
import {NUMBER_WIDTH, SectionName} from './MainLayout';
import {FIELD_HEIGHT, NumberField} from './NumberField';
import {GAP_DROP_DOWN_NAMES, GAP_NAMES, SECTION_NAMES} from './plan';

/** The two gaps in the order the screens show them: "Horizontal", then "Vertical". */
export const GAP_WAYS: (keyof Gaps)[] = ['stacked', 'sideBySide'];

/** The two gaps as the row shows them: a gap in page pixels, 'mixed', or null when it cannot be told. */
export type GapsShown = Record<keyof Gaps, number | 'mixed' | null>;

export type OnGap = (way: keyof Gaps, px: number) => void;

/** The name and the two rows. `onGap` takes a typed number, `onStep` a tap on − or + (left out, `onGap`). */
export function GapsRow({gaps, onGap, onStep}: {gaps: GapsShown; onGap: OnGap; onStep?: OnGap}): React.JSX.Element {
  return (
    <View testID="main-gaps" style={styles.section}>
      <SectionName name={SECTION_NAMES.gaps} />
      <View style={styles.rows}>
        {GAP_WAYS.map(way => (
          <View key={way} testID="gap-row" style={styles.row}>
            <Text style={styles.name}>{GAP_NAMES[way]}</Text>
            <View style={styles.box}>
              <NumberField name={GAP_DROP_DOWN_NAMES[way]} value={gaps[way]} min={GAP_MIN} max={GAP_MAX} onNumber={px => onGap(way, px)} onStep={onStep && (px => onStep(way, px))} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {paddingVertical: 2},
  rows: {gap: 3},
  row: {height: FIELD_HEIGHT, flexDirection: 'row', alignItems: 'center'},
  name: {flex: 1, fontSize: TEXT_SIZE, lineHeight: 26, fontWeight: '600', color: BLACK},
  box: {width: NUMBER_WIDTH},
});
