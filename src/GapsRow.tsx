/**
 * The two gaps of the settings column, one row each (TASK-0149): the name "Gap", a small picture of two panels with an arrow
 * between them, and a number field of 12 to 96 px (TASK-0162). The first row is the space between two panels next to each
 * other, the second the space between two panels on top of each other. A gap shows "Mixed" when the selected lines differ
 * in it.
 * @format
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {GAP_MAX, GAP_MIN, type Gaps} from './layouts';
import {BLACK} from './Look';
import {SETTING_DROP_WIDTH, SideRow} from './MainLayout';
import {NumberField} from './NumberField';
import {GAP_DROP_DOWN_NAMES} from './plan';
import {GAP_ICONS, GAP_ICON_SIZES} from './toolIcons';

/** The name of both rows; the picture beside it says which gap. */
export const GAP_ROW_NAME = 'Gap';

/** How thick the lines of the pictures are. */
const PICTURE_LINE = 2;

/** The two gaps as the row shows them: a gap in page pixels, 'mixed', or null when it cannot be told. */
export type GapsShown = Record<keyof Gaps, number | 'mixed' | null>;

export type OnGap = (way: keyof Gaps, px: number) => void;

/** The picture of one gap, drawn from the lines of toolIcons.ts. */
export function GapPicture({way}: {way: keyof Gaps}): React.JSX.Element {
  return (
    <View style={GAP_ICON_SIZES[way]} pointerEvents="none">
      {GAP_ICONS[way].map(({a, b}, i) => {
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        return (
          <View
            key={i}
            testID="gap-line"
            // Longer than the line by its thickness and round at the ends, so corners are whole and arrow tips are round (TASK-0171).
            style={[styles.line, {left: (a.x + b.x - length - PICTURE_LINE) / 2, top: (a.y + b.y - PICTURE_LINE) / 2, width: length + PICTURE_LINE, transform: [{rotate: Math.atan2(b.y - a.y, b.x - a.x) + 'rad'}]}]}
          />
        );
      })}
    </View>
  );
}

/** One gap: its row. */
function GapRow({way, gaps, onGap, onStep}: {way: keyof Gaps; gaps: GapsShown; onGap: OnGap; onStep?: OnGap}): React.JSX.Element {
  return (
    <SideRow name={GAP_ROW_NAME} mark={<GapPicture way={way} />}>
      <View style={styles.box}>
        <NumberField name={GAP_DROP_DOWN_NAMES[way]} value={gaps[way]} min={GAP_MIN} max={GAP_MAX} onNumber={px => onGap(way, px)} onStep={onStep && (px => onStep(way, px))} />
      </View>
    </SideRow>
  );
}

/** The two gap rows: side by side first. `onGap` takes a typed number, `onStep` a tap on − or + (left out, `onGap`). */
export function GapsRow({gaps, onGap, onStep}: {gaps: GapsShown; onGap: OnGap; onStep?: OnGap}): React.JSX.Element {
  return (
    <View testID="main-gaps">
      <GapRow way="sideBySide" gaps={gaps} onGap={onGap} onStep={onStep} />
      <GapRow way="stacked" gaps={gaps} onGap={onGap} onStep={onStep} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {width: SETTING_DROP_WIDTH},
  line: {position: 'absolute', height: PICTURE_LINE, borderRadius: PICTURE_LINE / 2, backgroundColor: BLACK},
});
