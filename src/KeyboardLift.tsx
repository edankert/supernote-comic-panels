/**
 * Moves the plugin's screen up while the keyboard lies over the field being typed in (TASK-0190), as when the Supernote is
 * held sideways, where the working page has no list to scroll. The screen goes up only as far as brings the field above
 * the keyboard, and stands as before when the keyboard closes. The layout does not change: the screen is only drawn
 * higher. It goes by the height the tablet reports for the keyboard, never by the model. It has no device calls.
 * @format
 */
import React, {useEffect, useRef, useState} from 'react';
import {Keyboard, TextInput, View, useWindowDimensions} from 'react-native';

/** The space left between the field and the keyboard. */
export const LIFT_GAP = 8;

/**
 * How far up the screen goes: 0 when the field, which lies `top` to `top + height` on the screen as it stands unmoved, is
 * above a keyboard `keyboard` high in a window `window` high; else its foot comes LIFT_GAP above the keyboard. Its top
 * never goes past the top of the window.
 */
export function liftFor(top: number, height: number, window: number, keyboard: number): number {
  const over = top + height - (window - keyboard);
  return over > 0 ? Math.max(0, Math.min(over + LIFT_GAP, top)) : 0;
}

export function KeyboardLift({children}: {children: React.ReactNode}): React.JSX.Element {
  const [lift, setLift] = useState(0);
  const lifted = useRef(0);
  const window = useWindowDimensions().height;
  const tall = useRef(window);
  tall.current = window;
  useEffect(() => {
    const move = (by: number) => {
      lifted.current = by;
      setLift(by);
    };
    const shown = Keyboard.addListener('keyboardDidShow', e => {
      const keyboard = e.endCoordinates.height;
      // The text box that has the keyboard; its row, with − and + beside a number, is as high as the box.
      TextInput.State.currentlyFocusedInput()?.measureInWindow((_x, y, _width, height) => {
        // What is measured is where the box is drawn now, the screen perhaps already moved up.
        move(liftFor(y + lifted.current, height, tall.current, keyboard));
      });
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => move(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return (
    <View collapsable={false} nativeID="keyboard-lift" style={{flex: 1, transform: [{translateY: 0 - lift}]}}>
      {children}
    </View>
  );
}
