/**
 * A number of pixels as Page set-up and the Gap rows show it (TASK-0162): −, the number with "px", and +. The number is plain
 * text, and a tap on it puts a text box there (TASK-0213, `TapToType.tsx`) and opens the keyboard; what is typed counts when the keyboard is closed, on "done", when the field is left and when the page is
 * left. It has no device calls.
 * @format
 */
import React, {useEffect, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {BLACK, LINE, OFF_OPACITY, TEXT_SIZE} from './Look';
import {MIXED_LABEL, marginLabel} from './plan';
import {TapToType, type TapToTypeHandle} from './TapToType';

/** How high the row of one number is, and how wide its − and +. */
export const FIELD_HEIGHT = 52;
const STEP_WIDTH = 48;

/**
 * The − and + and the number between them, the same in every number row of the column (TASK-0167): the gaps here, and Grid,
 * X, Y, the ends and the angle in Tools.tsx.
 */
export const numberStyles = StyleSheet.create({
  step: {width: STEP_WIDTH, height: FIELD_HEIGHT, borderWidth: LINE, borderColor: BLACK, alignItems: 'center', justifyContent: 'center'},
  // − and + are marks, not text.
  sign: {fontSize: 26, lineHeight: 32, color: BLACK},
  value: {flex: 1, fontSize: TEXT_SIZE, fontWeight: '700', color: BLACK, textAlign: 'center'},
});

/** The fields that are on the screen; each takes what is typed in it when asked. */
const fields = new Set<() => boolean>();

/** Takes what is typed in a field now, before another tap acts on the old number. True when there was something typed. */
export function commitTypedNumber(): boolean {
  return [...fields].map(commit => commit()).some(Boolean);
}

/** A whole number as typed, "px" after it or not; null for anything else. */
const typed = (text: string): number | null => {
  const word = text.trim().replace(/\s*px$/, '');
  return /^\d+$/.test(word) ? Number(word) : null;
};

export type NumberFieldProps = {
  /** What the field is, such as "Top margin": the name of the number and of its − and +. */
  name: string;
  value: number | 'mixed' | null;
  min: number;
  max: number;
  /** A typed number, inside the limits and not the one shown. */
  onNumber: (px: number) => void;
  /** A tap on − or +; left out, `onNumber`. */
  onStep?: (px: number) => void;
};

export function NumberField(p: NumberFieldProps): React.JSX.Element {
  const [draft, setDraft] = useState<string | null>(null);
  const draftRef = useRef<string | null>(null);
  /** True once the text was changed: a field that was only tapped counts for nothing (TASK-0164). */
  const changed = useRef(false);
  const box = useRef<TapToTypeHandle>(null);
  const latest = useRef(p);
  latest.current = p;
  const keep = (text: string | null) => {
    draftRef.current = text;
    setDraft(text);
  };
  const commit = useRef(() => {
    const text = draftRef.current;
    if (text === null) {
      return false;
    }
    keep(null);
    if (!changed.current) {
      return false;
    }
    changed.current = false;
    const {value, min, max, onNumber} = latest.current;
    const px = typed(text);
    if (px !== null) {
      const within = Math.min(max, Math.max(min, px));
      if (within !== value) {
        onNumber(within);
      }
    }
    return true;
  }).current;
  useEffect(() => {
    fields.add(commit);
    return () => {
      fields.delete(commit);
      commit();
    };
  }, [commit]);

  const number = typeof p.value === 'number' ? p.value : null;
  const formatted = p.value === 'mixed' ? MIXED_LABEL : p.value === null ? '–' : marginLabel(p.value);
  const step = (by: 1 | -1, sign: string) => {
    const on = number !== null && (by < 0 ? number > p.min : number < p.max);
    return (
      <Pressable
        accessibilityLabel={p.name + ' ' + sign}
        accessibilityState={{disabled: !on}}
        disabled={!on}
        style={[numberStyles.step, !on && styles.off]}
        needsOffscreenAlphaCompositing={!on}
        onPress={() => {
          // A number typed and not yet taken counts first: the step goes on from it.
          const px = (changed.current ? typed(draftRef.current ?? '') : null) ?? number!;
          changed.current = false;
          if (draftRef.current !== null) {
            keep(null);
          }
          box.current?.stop();
          (p.onStep ?? p.onNumber)(Math.min(p.max, Math.max(p.min, px + by)));
        }}>
        <Text style={numberStyles.sign}>{sign}</Text>
      </Pressable>
    );
  };
  return (
    <View style={styles.row}>
      {step(-1, '−')}
      <TapToType
        ref={box}
        accessibilityLabel={p.name}
        style={[numberStyles.value, styles.value]}
        value={draft === null ? formatted : changed.current ? draft : String(number ?? '')}
        shown={formatted}
        keyboardType="number-pad"
        selectAll
        onStart={() => {
          changed.current = false;
          keep(number === null ? '' : String(number));
        }}
        onChangeText={text => {
          changed.current = true;
          keep(text);
        }}
        onEnd={commit}
      />
      {step(1, '+')}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {height: FIELD_HEIGHT, flexDirection: 'row', alignItems: 'center'},
  off: {opacity: OFF_OPACITY},
  // A text box has padding of its own, and must be as high as the row to take a tap anywhere in it.
  value: {height: FIELD_HEIGHT, padding: 0},
});
