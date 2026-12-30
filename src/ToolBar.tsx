/**
 * The toolbar at the top of the column beside the page picture (TASK-0098, TASK-0111): three rows of square buttons that show
 * an icon and no words. The first row adds and joins panels, the second works on the selection and the third on the whole page. Each button keeps its name for a screen reader. Every button is always there, so nothing under the
 * toolbar moves. It has no device calls.
 * @format
 */

import React from 'react';
import {Image, Pressable, StyleSheet, View} from 'react-native';
import {BLACK, LINE, WHITE} from './Look';
import {ADD_LINE_LABELS, SELECTION_BUTTONS, SNAP_LABEL, TOOL_LABELS} from './plan';
import type {ToolName} from './toolIcons';
import {GREY_AREA, OFF_GREY, OFF_GREY_AREA, picturesFor} from './toolPictures';

/** The width and height of a button, and the space between two of them, in screen units. */
export const TOOL_SIZE = 57;
const TOOL_GAP = 8;

/** The name of each button. */
export const TOOL_NAMES: Record<ToolName, string> = {
  stacked: ADD_LINE_LABELS.stacked,
  sideBySide: ADD_LINE_LABELS.sideBySide,
  grid: TOOL_LABELS.grid,
  layout: TOOL_LABELS.layout,
  selectAll: SELECTION_BUTTONS.selectAll,
  deselectAll: SELECTION_BUTTONS.deselectAll,
  merge: SELECTION_BUTTONS.merge,
  borderOff: SELECTION_BUTTONS.borderOff,
  redo: SELECTION_BUTTONS.redo,
  snap: SNAP_LABEL,
  undo: SELECTION_BUTTONS.undo,
  clear: SELECTION_BUTTONS.clear,
  start: TOOL_LABELS.start,
};

/**
 * The rows of the toolbar, top to bottom, five places across; null is a place left empty. Border off stands beside Clear
 * drawing (TASK-0119). Select all and Deselect all each keep their place and are grey when they
 * would change nothing (TASK-0101).
 */
export const TOOL_GROUPS: (ToolName | null)[][] = [
  ['stacked', 'sideBySide', 'grid', 'merge', 'snap'],
  ['selectAll', 'deselectAll', null, 'borderOff', 'clear'],
  ['undo', 'redo', null, 'start', 'layout'],
];

/** A button as the page asks for it: whether it can be used, whether it is black because it is in use, and what a tap does. */
export type ToolState = {on: boolean; chosen?: boolean; onPress: () => void};

/** The pictures of an icon, the grey areas under the ink. They change only with the colour, so a press elsewhere on the page draws none of them again. */
const Icon = React.memo(function Icon({name, colour, area}: {name: ToolName; colour: string; area: string}): React.JSX.Element {
  const pictures = picturesFor();
  const size = {width: pictures.iconSize, height: pictures.iconSize};
  const grey = pictures.greys[name];
  return (
    <View style={size} pointerEvents="none">
      {grey ? <Image testID="icon-grey" source={grey} fadeDuration={0} style={[styles.picture, size, {tintColor: area}]} /> : null}
      <Image testID="icon-picture" source={pictures.icons[name]} fadeDuration={0} style={[styles.picture, size, {tintColor: colour}]} />
    </View>
  );
});

export function ToolBar({tools}: {tools: Record<ToolName, ToolState>}): React.JSX.Element {
  return (
    <View testID="toolbar" style={styles.toolbar}>
      {TOOL_GROUPS.map(group => (
        <View key={group[0]} testID="tool-group" style={styles.group}>
          {group.map((name, place) => {
            if (!name) {
              return <View key={'empty' + place} style={styles.empty} />;
            }
            const {on, chosen = false, onPress} = tools[name];
            return (
              <Pressable
                key={name}
                accessibilityLabel={TOOL_NAMES[name]}
                accessibilityState={{disabled: !on, selected: chosen}}
                disabled={!on}
                style={[styles.button, chosen && styles.chosen, !on && styles.off, !on && chosen && styles.offChosen]}
                onPress={onPress}>
                <Icon name={name} colour={chosen ? WHITE : on ? BLACK : OFF_GREY} area={on ? GREY_AREA : OFF_GREY_AREA} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {gap: TOOL_GAP},
  group: {flexDirection: 'row', gap: TOOL_GAP},
  button: {width: TOOL_SIZE, height: TOOL_SIZE, borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center'},
  chosen: {backgroundColor: BLACK},
  // Plain grey and nothing see-through: see-through parts that overlap show a darker spot (TASK-0171).
  off: {borderColor: OFF_GREY},
  offChosen: {backgroundColor: OFF_GREY},
  picture: {position: 'absolute', left: 0, top: 0},
  empty: {width: TOOL_SIZE, height: TOOL_SIZE},
});
