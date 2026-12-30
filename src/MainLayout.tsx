/**
 * The parts of the main page's layout: the picture on the left, one narrow column on the right with the toolbar, the settings
 * and the numbers, and four rows over the full width under both (TASK-0035, TASK-0098, TASK-0149). `mainColumns` works out
 * where the two columns go from the width the page has. `SettingsColumn` holds the rows; `SideRow` is one row, its name at
 * the left and its control at the right; `OpenRow` is a row under the picture that opens a page of its own. It has no device
 * calls.
 * @format
 */

import React, {createContext, useContext, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {BLACK, LINE, MARGIN, OFF_OPACITY, SENTENCE_SIZE, TEXT_SIZE} from './Look';
import type {Margins} from './layouts';
import {marginLabel} from './plan';

/** The most room the chosen value of a row under the picture takes; a value that must stay on one line may take more. */
const VALUE_ROOM = 420;
const WIDE_VALUE_ROOM = 660;
/** The space between the screen's left and right edges and the two columns, in screen units. */
export const MAIN_EDGE = MARGIN;
/** The space between the picture column and the settings column. */
export const MAIN_COLUMN_GAP = 16;
/** The width of the settings column. */
export const SETTINGS_WIDTH = 332;
/** The space between the band under the title bar and the top of both columns. */
export const MAIN_COLUMNS_TOP = 12;
/** The width of a drop-down in a row of the column: "Same as template" fits in it on one line. */
export const SETTING_DROP_WIDTH = 240;
/** The height of a row under the picture: its name, and a sentence of up to two lines under it. */
export const OPEN_ROW_HEIGHT = 77;

/**
 * A window narrower than the A5 X2's is a smaller Supernote's (TASK-0168): everything under the band of the working page is
 * a list there, which scrolls when it is higher than the room it has.
 */
export const SMALL_WINDOW = 1024;
/**
 * In a window narrower than this the margins on the row Page set-up may take two lines.
 */
export const NARROW_WINDOW = 960;

/** The names of the two settings of the column, shorter than the names a screen reader gets (`ROW_NAMES`). */
export const SETTING_NAMES = {width: 'Width', colour: 'Colour'};

/** The sentences under the names of the rows that open a page. */
export const LAYER_ROW_SENTENCE = 'The layer the panels are drawn on.';
export const LAYER_ROW_OFF_SENTENCE = 'The template uses no layer.';
export const SETUP_ROW_SENTENCE = 'Margins and panel layers.';

/** What the row Page set-up shows at the right: the margins, all four named when they differ. */
export function marginsValue({top, left, bottom, right}: Margins): string {
  const same = top === left && top === bottom && top === right;
  return same ? `Margins ${marginLabel(top)}` : `Margins: top ${top}, left ${left}, bottom ${bottom}, right ${marginLabel(right)}`;
}

/** A column's left edge and width, in screen units from the left of the page. */
export type ColumnPlace = {left: number; width: number};

/**
 * Where the two columns go on a page `width` wide: the settings column keeps SETTINGS_WIDTH at the right, and the picture
 * column takes the rest. On a window 1024 wide the picture column runs from 30 to 646 and the settings column from 662
 * to 994.
 */
export function mainColumns(width: number): {picture: ColumnPlace; settings: ColumnPlace} {
  const pictureWidth = Math.max(0, width - 2 * MAIN_EDGE - MAIN_COLUMN_GAP - SETTINGS_WIDTH);
  return {
    picture: {left: MAIN_EDGE, width: pictureWidth},
    settings: {left: MAIN_EDGE + pictureWidth + MAIN_COLUMN_GAP, width: SETTINGS_WIDTH},
  };
}

/** True when the rows of the settings column need less space between them to fit its height. */
const TightContext = createContext(false);

/**
 * The settings column: the rows top to bottom, beside the picture column and as high as the taller of the two. It measures the
 * rows and the room it has. When the rows are taller than the room, as on a window lower than the one measured on the A5 X2,
 * the rows take less space between them, so nothing has to scroll. It then still asks for the height of its usual rows, so
 * they come back as soon as there is room again.
 */
export function SettingsColumn({children}: {children: React.ReactNode}): React.JSX.Element {
  const [room, setRoom] = useState<number | null>(null);
  /** The height of the rows with their usual spacing; measured only while that spacing is used. */
  const [need, setNeed] = useState<number | null>(null);
  const tight = room !== null && need !== null && need > room;
  return (
    <View testID="settings-column" style={styles.column} onLayout={e => setRoom(e.nativeEvent.layout.height)}>
      <TightContext.Provider value={tight}>
        <View
          style={tight && {minHeight: need}}
          onLayout={e => {
            if (!tight) {
              setNeed(e.nativeEvent.layout.height);
            }
          }}>
          {children}
        </View>
      </TightContext.Provider>
    </View>
  );
}

/**
 * One row of the settings column, with a black line under it unless `line` is false. With a name it is the bold name, and
 * `mark` beside it, at the left and the control at the right; without one the control takes the row.
 */
export function SideRow({name, mark, line = true, children}: {name?: string; mark?: React.ReactNode; line?: boolean; children: React.ReactNode}): React.JSX.Element {
  const tight = useContext(TightContext);
  return (
    <View testID="side-row" style={[styles.row, line && styles.lined, name !== undefined && styles.named, tight && styles.rowTight]}>
      {name !== undefined ? (
        <View style={styles.label}>
          <Text style={[styles.name, styles.bold]}>{name}</Text>
          {mark}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/**
 * A row under the picture, over the full width: its bold name with a sentence under it, and at the right what is chosen and ›.
 * A tap anywhere on it opens a page. While it is off it is grey and takes no tap.
 */
export function OpenRow({name, sentence, value = '', oneLine = false, on, onPress}: {name: string; sentence: string; value?: string; oneLine?: boolean; on: boolean; onPress: () => void}): React.JSX.Element {
  return (
    <Pressable accessibilityLabel={name} accessibilityState={{disabled: !on}} disabled={!on} style={[rowStyles.row, !on && styles.off]} needsOffscreenAlphaCompositing={!on} onPress={onPress}>
      <View style={rowStyles.text}>
        <Text style={rowStyles.name}>{name}</Text>
        <Text style={rowStyles.sentence} numberOfLines={2}>
          {sentence}
        </Text>
      </View>
      <View style={[styles.chosen, {maxWidth: oneLine ? WIDE_VALUE_ROOM : VALUE_ROOM}]}>
        {value !== '' ? (
          <Text style={styles.value} numberOfLines={oneLine ? 1 : 2}>
            {value}
          </Text>
        ) : null}
        <Text style={styles.chevron}>›</Text>
      </View>
    </Pressable>
  );
}

/** The rows under the picture, also "Draw panels in" (`PanelsRow.tsx`): the name and sentence at the left. */
export const rowStyles = StyleSheet.create({
  // One height for every row, so a long value moves nothing.
  row: {height: OPEN_ROW_HEIGHT, borderBottomWidth: LINE, borderBottomColor: BLACK, flexDirection: 'row', alignItems: 'center'},
  text: {flex: 1, marginRight: 24},
  name: {fontSize: TEXT_SIZE, lineHeight: 26, fontWeight: '600', color: BLACK},
  sentence: {fontSize: SENTENCE_SIZE, lineHeight: 24, color: BLACK},
});

const styles = StyleSheet.create({
  column: {width: SETTINGS_WIDTH, marginLeft: MAIN_COLUMN_GAP},
  row: {paddingVertical: 10},
  lined: {borderBottomWidth: LINE, borderBottomColor: BLACK},
  rowTight: {paddingVertical: 4},
  named: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  label: {flexDirection: 'row', alignItems: 'center', gap: 10},
  name: {fontSize: TEXT_SIZE, lineHeight: 28, color: BLACK},
  bold: {fontWeight: '600'},
  off: {opacity: OFF_OPACITY},
  // The value and ›, in a column of their own at the right: a long value wraps beside ›, which keeps its place.
  chosen: {flexDirection: 'row', alignItems: 'center', gap: 14},
  value: {fontSize: TEXT_SIZE, lineHeight: 28, color: BLACK, flexShrink: 1},
  // › is a mark that says the row opens a page, not text.
  chevron: {fontSize: 40, lineHeight: 46, color: BLACK, marginTop: -6},
});
