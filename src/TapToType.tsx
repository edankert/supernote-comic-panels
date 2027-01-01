/**
 * A text that becomes a text box only while somebody types in it (TASK-0213). The Supernote shows a text box the fast way,
 * in black and white only, and then every grey of the window turns black, also when nobody types. So every box of the plugin
 * is this one: until it is tapped it is plain text in the same place and look, and when the typing ends (the box is left,
 * "done", or the keyboard closes) it is plain text again. It has no device calls.
 * @format
 */
import React, {forwardRef, useEffect, useImperativeHandle, useRef, useState} from 'react';
import {Keyboard, StyleSheet, Text, TextInput, unstable_batchedUpdates, type TextInputProps} from 'react-native';

/**
 * How long after a box opens a "keyboard closed" is taken to be about the box before it, in ms, when no "keyboard shown"
 * came in between. Nobody opens a keyboard and closes it that fast.
 */
export const STRAY_HIDE_MS = 500;

/**
 * A list with the keyboard open keeps a tap on anything that is no text box to itself, only to close the keyboard. The plain
 * text is registered as one, so that a tap goes straight from one field to the next. Returns what takes it off again.
 */
function asTextBox(node: unknown): () => void {
  const state = require('react-native/Libraries/Components/TextInput/TextInputState');
  const {registerInput, unregisterInput} = state.default ?? state;
  registerInput?.(node);
  return () => unregisterInput?.(node);
}

export type TapToTypeProps = Omit<TextInputProps, 'autoFocus' | 'onBlur' | 'onFocus' | 'selectTextOnFocus'> & {
  /** What the plain text says; left out, `value`, and the placeholder when that is empty. */
  shown?: string;
  /** A tap selects the whole text; else the cursor stands behind it. */
  selectAll?: boolean;
  /** The box is open from the start, with the keyboard. */
  openAtStart?: boolean;
  /** A tap on the plain text. */
  onStart?: () => void;
  /** The typing has ended. */
  onEnd?: () => void;
};

/** `stop` leaves the box, as a tap elsewhere does. */
export type TapToTypeHandle = {stop: () => void};

export const TapToType = forwardRef<TapToTypeHandle, TapToTypeProps>(function TapToType(
  {shown, selectAll, openAtStart, onStart, onEnd, ...box},
  ref,
) {
  const [typing, setTyping] = useState(!!openAtStart);
  const input = useRef<TextInput>(null);
  const opened = useRef(0);
  const end = useRef(onEnd);
  end.current = onEnd;
  const stop = useRef(() => {
    input.current?.blur?.();
    setTyping(false);
  }).current;
  useImperativeHandle(ref, () => ({stop}), [stop]);
  const editable = box.editable !== false;
  const open = typing && editable;

  useEffect(() => {
    if (!open) {
      return;
    }
    let seen = false;
    const shownNow = Keyboard.addListener('keyboardDidShow', () => {
      seen = true;
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      if (!seen && Date.now() - opened.current < STRAY_HIDE_MS) {
        return;
      }
      // The keyboard closing is no tap: unbatched, every value it sets draws the whole page at once (TASK-0199).
      unstable_batchedUpdates(() => {
        end.current?.();
        stop();
      });
    });
    return () => {
      shownNow.remove();
      hidden.remove();
    };
  }, [open, stop]);

  const plain = useRef<Text>(null);
  useEffect(() => (!open && editable && plain.current ? asTextBox(plain.current) : undefined), [open, editable]);

  if (!open) {
    const value = shown ?? box.value ?? '';
    const hint = value === '' && box.placeholder !== undefined;
    return (
      <Text
        ref={plain}
        accessibilityRole="button"
        accessibilityLabel={box.accessibilityLabel}
        accessibilityValue={{text: value}}
        accessibilityState={{disabled: !editable}}
        numberOfLines={1}
        style={[box.style, styles.plain, hint && {color: box.placeholderTextColor}]}
        onPress={
          editable
            ? () => {
                opened.current = Date.now();
                onStart?.();
                setTyping(true);
              }
            : undefined
        }>
        {hint ? box.placeholder : value}
      </Text>
    );
  }
  return (
    <TextInput
      {...box}
      ref={input}
      autoFocus
      returnKeyType="done"
      selectTextOnFocus={selectAll}
      onFocus={() => {
        // The text can reach a new box after its focus does, so the cursor is placed once more here.
        const length = (box.value ?? '').length;
        input.current?.setSelection?.(selectAll ? 0 : length, length);
      }}
      onSubmitEditing={e => {
        box.onSubmitEditing?.(e);
        end.current?.();
        stop();
      }}
      onBlur={() => {
        end.current?.();
        setTyping(false);
      }}
    />
  );
});

const styles = StyleSheet.create({
  // A text box has its one line in the middle of its height.
  plain: {textAlignVertical: 'center'},
});
