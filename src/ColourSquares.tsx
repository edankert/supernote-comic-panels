/**
 * A row of colour squares: each square is filled with its own colour, and a black frame marks the picked one. A tap on a
 * square picks it. Each square has the colour's name for the reader of the screen. It imports only react and react-native.
 * @format
 */

import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';

/** One square: the value it sets, the colour's name, and the colour it is filled with. */
export type ColourSquare<T> = {value: T; label: string; square: string};

/** The side of a square, in screen units. */
export const SQUARE_SIZE = 44;
/** The white space and the frame round each square: a square with its frame is SQUARE_SIZE + 2 x (4 + 4) = 60 wide. */
const FRAME_PAD = 4;
const FRAME_WIDTH = 4;

/** The squares side by side, the picked one framed in black. */
export function ColourSquares<T>({choices, value, onPick}: {choices: readonly ColourSquare<T>[]; value: T; onPick: (value: T) => void}): React.JSX.Element {
  return (
    <View style={styles.squares}>
      {choices.map(c => {
        const on = c.value === value;
        return (
          <Pressable
            key={c.label}
            accessibilityLabel={c.label}
            accessibilityState={{selected: on}}
            style={[styles.frame, on && styles.frameOn]}
            onPress={() => onPick(c.value)}>
            <View testID="colour-square" style={[styles.square, {backgroundColor: c.square}]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  squares: {flexDirection: 'row', alignItems: 'center'},
  frame: {padding: FRAME_PAD, borderWidth: FRAME_WIDTH, borderColor: '#ffffff'},
  frameOn: {borderColor: '#000000'},
  // The 1-unit black edge keeps a light square visible on the white screen.
  square: {width: SQUARE_SIZE, height: SQUARE_SIZE, borderWidth: 1, borderColor: '#000000'},
});
