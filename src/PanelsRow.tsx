/**
 * The first row under the picture (TASK-0120, TASK-0142, TASK-0149): the name "Draw panels in" with a line that says what
 * the chosen way does, and two separate buttons at the right, "Layer" and "Template", the chosen one black, so the page
 * shows at any moment what Draw will make of the panels. It has no device calls.
 * @format
 */

import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {BLACK, LINE, TEXT_SIZE, WHITE} from './Look';
import {OPEN_ROW_HEIGHT, SETTING_DROP_WIDTH, rowStyles} from './MainLayout';
import {PANELS_ROW} from './plan';
import {DRAW_AS_CHOICES, type DrawAs} from './template';

/** The height of the row: that of the other rows under the picture. */
export const PANELS_ROW_HEIGHT = OPEN_ROW_HEIGHT;

export function PanelsRow({value, onChange}: {value: DrawAs; onChange: (value: DrawAs) => void}): React.JSX.Element {
  return (
    <View testID="panels-row" style={rowStyles.row}>
      <View style={rowStyles.text}>
        <Text style={rowStyles.name}>{PANELS_ROW}</Text>
        <Text style={rowStyles.sentence} numberOfLines={2}>
          {DRAW_AS_CHOICES.find(c => c.value === value)!.description}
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
  // Together as wide as the drop-downs of the column above, and ending where they end (TASK-0154).
  buttons: {flexDirection: 'row', gap: 10, width: SETTING_DROP_WIDTH},
  button: {flex: 1, height: 52, borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center'},
  chosen: {backgroundColor: BLACK},
  text: {fontSize: TEXT_SIZE, color: BLACK},
  chosenText: {color: WHITE},
});
