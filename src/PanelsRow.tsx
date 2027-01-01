/**
 * The first row under the picture (TASK-0120, TASK-0142, TASK-0149): the name "Draw panels in" with a line that says what
 * the chosen way does, and two separate buttons at the right, "Layer" and "Template", the chosen one black, so the page
 * shows at any moment what Draw will make of the panels. While "Template" cannot change this page, the line says why
 * (TASK-0212). It has no device calls.
 * @format
 */

import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {BLACK, LINE, TEXT_SIZE, WHITE} from './Look';
import {OPEN_ROW_HEIGHT, rowStyles} from './MainLayout';
import {PANELS_ROW} from './plan';
import {DRAW_AS_CHOICES, type DrawAs} from './template';

/** The height of the row: that of the other rows under the picture. */
export const PANELS_ROW_HEIGHT = OPEN_ROW_HEIGHT;

export function PanelsRow({value, low, refused, onChange}: {value: DrawAs; low?: boolean; refused?: string | null; onChange: (value: DrawAs) => void}): React.JSX.Element {
  return (
    <View testID="panels-row" style={low ? rowStyles.lowRow : rowStyles.row}>
      <View style={rowStyles.text}>
        <Text style={rowStyles.name}>{PANELS_ROW}</Text>
        <Text style={rowStyles.sentence} numberOfLines={2}>
          {refused || DRAW_AS_CHOICES.find(c => c.value === value)!.description}
        </Text>
      </View>
      <View testID="panels-buttons" style={styles.buttons}>
        {DRAW_AS_CHOICES.map(c => (
          <Pressable
            key={c.value}
            accessibilityLabel={c.label}
            accessibilityState={{selected: c.value === value}}
            style={[styles.button, c.value === value && styles.chosen]}
            onPress={() => onChange(c.value)}>
            <Text style={[styles.text, c.value === value && styles.chosenText]}>{c.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Each button as wide as its word with the same room beside it, whatever the column above has (TASK-0208).
  buttons: {flexDirection: 'row', gap: 8},
  button: {paddingHorizontal: 20, height: 48, borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center'},
  chosen: {backgroundColor: BLACK},
  text: {fontSize: TEXT_SIZE, color: BLACK},
  chosenText: {color: WHITE},
});
