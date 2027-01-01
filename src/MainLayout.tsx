/**
 * The parts of the main page's layout: the picture on the left, one narrow column on the right with the toolbar, the settings
 * and the numbers, and four rows: over the full width under both held upright, under the picture alone held sideways, the short
 * ones two beside each other (TASK-0212)
 * (TASK-0035, TASK-0098, TASK-0149, TASK-0184). `mainColumns` works out
 * where the two columns go from the width the page has. `SettingsColumn` holds the rows; `SideRow` is one row, its name at
 * the left and its control at the right; `OpenRow` is a row under the picture that opens a page of its own. It has no device
 * calls.
 * @format
 */

import React, {createContext, useContext, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {BLACK, GREY, LINE, MARGIN, OFF_OPACITY, SENTENCE_SIZE, TEXT_SIZE} from './Look';
import type {Margins} from './layouts';
import {marginLabel} from './plan';

/** The most room the chosen value of a row under the picture takes; a value that must stay on one line may take more. */
const VALUE_ROOM = 420;
const WIDE_VALUE_ROOM = 660;
/** The same in a row held sideways that is too narrow for one line: the sentence keeps room beside two lines of margins. */
const LOW_VALUE_ROOM = 340;
/** And in one of two rows beside each other. */
const HALF_VALUE_ROOM = '50%';
/** The space between the screen's left and right edges and the two columns, in screen units. */
export const MAIN_EDGE = MARGIN;
/** The space between the picture column and the settings column. */
export const MAIN_COLUMN_GAP = 16;
/** That space held sideways, where an upright line stands in the middle of it (TASK-0184). */
export const DIVIDED_COLUMN_GAP = 24;
/** The width of the settings column. */
export const SETTINGS_WIDTH = 332;
/** The space between the band under the title bar and the top of both columns. */
export const MAIN_COLUMNS_TOP = 12;
/** The width of a drop-down in a row of the column: "Same as template" fits in it on one line. */
export const SETTING_DROP_WIDTH = 240;
/** The width of the drop-down of Width on the working page: "Same as template" with its arrow, 232 units in Roboto, fits (TASK-0208). */
export const WIDTH_DROP_WIDTH = 236;
/** The width of − number + in every number row of the working page: "2560 px" fits between the buttons (TASK-0208). */
export const NUMBER_WIDTH = 196;
/** The height of the name of a section of the column, with its line. */
export const SECTION_NAME_HEIGHT = 28;
/** The height of a row under the picture: its name, and a sentence of up to two lines under it. */
export const OPEN_ROW_HEIGHT = 77;
/** Its least height held sideways, where the height is short: a sentence of two lines makes it higher (TASK-0184). */
export const LOW_ROW_HEIGHT = 64;

/**
 * A window narrower than the A5 X2's is a smaller Supernote's (TASK-0168): everything under the band of the working page is
 * a list there, which scrolls when it is higher than the room it has.
 */
export const SMALL_WINDOW = 1024;
/** True for a window wider than high: the tablet is held sideways (TASK-0184). */
export function isSideways({width, height}: {width: number; height: number}): boolean {
  return width > height;
}

/**
 * True where the on-screen keyboard can lie over a text box, so a list gets room for it: on a smaller Supernote, and on
 * any held sideways, where the keyboard covers more of the low window.
 */
export function needsKeyboardRoom(window: {width: number; height: number}): boolean {
  return window.width < SMALL_WINDOW || isSideways(window);
}

/**
 * In a window narrower than this the margins on the row Page set-up may take two lines.
 */
export const NARROW_WINDOW = 960;

/** The names of the two settings of the column, shorter than the names a screen reader gets (`ROW_NAMES`). */
export const SETTING_NAMES = {width: 'Width', colour: 'Colour'};

/** The sentences under the names of the rows that open a page. */
export const LAYER_ROW_SENTENCE = 'The layer the panels are drawn on.';
export const LAYER_ROW_OFF_SENTENCE = 'The template uses no layer.';
export const SETUP_ROW_SENTENCE = 'Margins and the values for new pages.';
export const PANEL_LAYERS_ROW_SENTENCE = 'Layers that hold panels.';
/** The space between two rows that stand beside each other (TASK-0212). */
export const PAIR_GAP = 32;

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
export function mainColumns(width: number, gap: number = MAIN_COLUMN_GAP): {picture: ColumnPlace; settings: ColumnPlace} {
  const pictureWidth = Math.max(0, width - 2 * MAIN_EDGE - gap - SETTINGS_WIDTH);
  return {
    picture: {left: MAIN_EDGE, width: pictureWidth},
    settings: {left: MAIN_EDGE + pictureWidth + gap, width: SETTINGS_WIDTH},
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
export function SettingsColumn({children, divided}: {children: React.ReactNode; divided?: boolean}): React.JSX.Element {
  const [room, setRoom] = useState<number | null>(null);
  /** The height of the rows with their usual spacing; measured only while that spacing is used. */
  const [need, setNeed] = useState<number | null>(null);
  const tight = room !== null && need !== null && need > room;
  return (
    <View testID="settings-column" style={[styles.column, divided && styles.columnDivided]} onLayout={e => setRoom(e.nativeEvent.layout.height)}>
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

/** The upright line between the two columns held sideways, as high as the higher one, in the middle of the space between. */
export function ColumnLine(): React.JSX.Element {
  return <View testID="column-line" style={styles.columnLine} />;
}

/**
 * One row of the settings column, with a black line under it unless `line` is false. With a name it is the bold name, and
 * `mark` beside it, at the left and the control at the right; without one the control takes the row. `join` puts it close
 * to the row above or below it (TASK-0206).
 */
export function SideRow({name, mark, line = true, join, children}: {name?: string; mark?: React.ReactNode; line?: boolean; join?: 'above' | 'below'; children: React.ReactNode}): React.JSX.Element {
  const tight = useContext(TightContext);
  return (
    <View testID="side-row" style={[styles.row, line && styles.lined, name !== undefined && styles.named, tight && styles.rowTight, join && styles[join]]}>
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

/** The name of a section of the column in bold at the left, with a line beside it over the rest (TASK-0208). Grey when `idle`. */
export function SectionName({name, idle = false}: {name: string; idle?: boolean}): React.JSX.Element {
  return (
    <View testID="section-name" style={styles.section}>
      <Text testID="section-text" style={[styles.name, styles.bold, idle && styles.idleName]}>
        {name}
      </Text>
      <View testID="section-line" style={[styles.sectionLine, idle && styles.idleLine]} />
    </View>
  );
}

/**
 * Two rows under the picture beside each other, each half as wide (TASK-0212); `stacked` leaves them under each other, where
 * the column is too narrow for two.
 */
export function PairRow({stacked, children}: {stacked: boolean; children: React.ReactNode}): React.JSX.Element {
  return stacked ? (
    <>{children}</>
  ) : (
    <View testID="pair-row" style={styles.pair}>
      {React.Children.map(children, c => (
        <View style={styles.half}>{c}</View>
      ))}
    </View>
  );
}

type OpenRowProps = {
  name: string;
  /** In two parts, the first is cut with … when both do not fit on one line. */
  sentence: string | {cut: string; kept: string};
  value?: string;
  oneLine?: boolean;
  low?: boolean;
  /** One of two rows beside each other: less room between the sentence and the value. */
  half?: boolean;
  /** False for a row that does something at once and opens no page: no ›. */
  opens?: boolean;
  on: boolean;
  onPress: () => void;
};

/**
 * A row under the picture: its bold name with a sentence under it, and at the right what is chosen and ›. A tap anywhere on
 * it opens a page. While it is off it is grey and takes no tap.
 */
export function OpenRow({name, sentence, value = '', oneLine = false, low = false, half = false, opens = true, on, onPress}: OpenRowProps): React.JSX.Element {
  return (
    <Pressable accessibilityLabel={name} accessibilityState={{disabled: !on}} disabled={!on} style={[low ? rowStyles.lowRow : rowStyles.row, !on && styles.off]} needsOffscreenAlphaCompositing={!on} onPress={onPress}>
      <View style={[rowStyles.text, half && styles.halfText]}>
        <Text style={rowStyles.name}>{name}</Text>
        {typeof sentence === 'string' ? (
          <Text style={rowStyles.sentence} numberOfLines={2}>
            {sentence}
          </Text>
        ) : (
          <View style={styles.parts}>
            <Text style={[rowStyles.sentence, styles.cut]} numberOfLines={1} ellipsizeMode="tail">
              {sentence.cut}
            </Text>
            <Text style={rowStyles.sentence}>{sentence.kept}</Text>
          </View>
        )}
      </View>
      <View style={[styles.chosen, {maxWidth: oneLine ? WIDE_VALUE_ROOM : half ? HALF_VALUE_ROOM : low ? LOW_VALUE_ROOM : VALUE_ROOM}]}>
        {value !== '' ? (
          <Text style={styles.value} numberOfLines={oneLine ? 1 : 2}>
            {value}
          </Text>
        ) : null}
        {opens ? <Text style={styles.chevron}>›</Text> : null}
      </View>
    </Pressable>
  );
}

/** The rows under the picture, also "Draw panels in" (`PanelsRow.tsx`): the name and sentence at the left. */
export const rowStyles = StyleSheet.create({
  // One height for every row, so a long value moves nothing.
  row: {height: OPEN_ROW_HEIGHT, borderBottomWidth: LINE, borderBottomColor: BLACK, flexDirection: 'row', alignItems: 'center'},
  // Sideways: at least LOW_ROW_HEIGHT, and higher when the sentence takes two lines, so no text is cut.
  lowRow: {minHeight: LOW_ROW_HEIGHT, paddingVertical: 4, borderBottomWidth: LINE, borderBottomColor: BLACK, flexDirection: 'row', alignItems: 'center'},
  text: {flex: 1, marginRight: 24},
  name: {fontSize: TEXT_SIZE, lineHeight: 26, fontWeight: '600', color: BLACK},
  sentence: {fontSize: SENTENCE_SIZE, lineHeight: 24, color: BLACK},
});

const styles = StyleSheet.create({
  column: {width: SETTINGS_WIDTH, marginLeft: MAIN_COLUMN_GAP},
  columnDivided: {marginLeft: (DIVIDED_COLUMN_GAP - LINE) / 2},
  columnLine: {width: LINE, marginLeft: (DIVIDED_COLUMN_GAP - LINE) / 2, backgroundColor: BLACK},
  row: {paddingVertical: 10},
  lined: {borderBottomWidth: LINE, borderBottomColor: BLACK},
  rowTight: {paddingVertical: 4},
  // Two rows that belong together: little space between them.
  above: {paddingTop: 2},
  below: {paddingBottom: 2},
  named: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  label: {flexDirection: 'row', alignItems: 'center', gap: 10},
  name: {fontSize: TEXT_SIZE, lineHeight: 28, color: BLACK},
  bold: {fontWeight: '600'},
  section: {height: SECTION_NAME_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 12},
  sectionLine: {flex: 1, height: LINE, backgroundColor: BLACK},
  idleName: {color: GREY},
  idleLine: {backgroundColor: GREY},
  off: {opacity: OFF_OPACITY},
  pair: {flexDirection: 'row', gap: PAIR_GAP},
  half: {flex: 1},
  halfText: {marginRight: 12},
  parts: {flexDirection: 'row'},
  cut: {flexShrink: 1},
  // The value and ›, in a column of their own at the right: a long value wraps beside ›, which keeps its place.
  chosen: {flexDirection: 'row', alignItems: 'center', gap: 14},
  value: {fontSize: TEXT_SIZE, lineHeight: 28, color: BLACK, flexShrink: 1},
  // › is a mark that says the row opens a page, not text.
  chevron: {fontSize: 40, lineHeight: 46, color: BLACK, marginTop: -6},
});
