/**
 * The numbers at the foot of the column beside the page picture (TASK-0065, TASK-0098, TASK-0141): Columns and Rows while Grid
 * is in use, else the X and Y of the selected line, its two ends and its angle. With neither, the names stand there with "–",
 * grey. While the pen drags a line the numbers follow it, and only this block is drawn again. The block has one height,
 * whatever is in use, so nothing around it moves. It has no device calls.
 * @format
 */

import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {heldNumbers, type HeldLine} from './edits';
import {GRID_MAX} from './layouts';
import {penReadout, type PenNumbers} from './lineAtPen';
import {BLACK, LINE, OFF_OPACITY, TEXT_SIZE} from './Look';
import {SETTING_DROP_WIDTH} from './MainLayout';
import {FIELD_HEIGHT, numberStyles} from './NumberField';
import {GRID_ROW_NAMES, LINE_ANGLE_NAME, PLACE_NAMES, POSITION_END_NAMES, TOOL_LABELS, lineReadout, placeReadout, positionLabel} from './plan';

/** The height of a row, and the space under it, in screen units. */
const LINE_HEIGHT = FIELD_HEIGHT;
const LINE_GAP = 3;
/** Five rows: a selected line needs all five. */
export const TOOLS_HEIGHT = 5 * LINE_HEIGHT + 4 * LINE_GAP;

/** The names of the rows while nothing is in use: those of a level line. */
const IDLE_NAMES = [PLACE_NAMES.x, PLACE_NAMES.y, POSITION_END_NAMES.stacked.from, POSITION_END_NAMES.stacked.to, LINE_ANGLE_NAME];

/** One row: its name, then −, the value and +. Each button can be off by itself; with `idle` the whole row is grey. */
function NumberRow({name, value, less, more, idle = false, onStep}: {name: string; value: string; less: boolean; more: boolean; idle?: boolean; onStep: (by: 1 | -1) => void}): React.JSX.Element {
  const step = (by: 1 | -1, sign: string, on: boolean) => (
    <Pressable accessibilityLabel={name + ' ' + sign} accessibilityState={{disabled: !on}} disabled={!on} style={[numberStyles.step, !on && !idle && styles.off]} needsOffscreenAlphaCompositing={!on && !idle} onPress={() => onStep(by)}>
      <Text style={numberStyles.sign}>{sign}</Text>
    </Pressable>
  );
  return (
    <View testID="tool-row" style={[styles.row, idle && styles.off]} needsOffscreenAlphaCompositing={idle}>
      <Text style={styles.name} numberOfLines={2}>
        {name}
      </Text>
      <View testID="number-controls" style={styles.controls}>
        {step(-1, '−', less)}
        <Text style={[numberStyles.value, styles.value]} numberOfLines={1}>
          {value}
        </Text>
        {step(1, '+', more)}
      </View>
    </View>
  );
}

/** The row X or Y that the line does not move along, while Snap holds the line: the name of the place Snap put it on. */
function SnapRow({name}: {name: string}): React.JSX.Element {
  return (
    <View testID="tool-row" style={styles.row}>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

export type ToolsProps = {
  /** False while nothing can be planned: every button is off. */
  on: boolean;
  /** The numbers of Columns and Rows while Grid is in use, else null. */
  grid: {across: number; down: number} | null;
  onNumbers: (across: number, down: number) => void;
  /** The area inside the margins is selected, so the outer border can be drawn alone. */
  outer: boolean;
  /** The selected line, and whether it can slant: when it cannot, the buttons of its numbers are off. */
  held: HeldLine | null;
  slants: boolean;
  onStep: (part: 'from' | 'to' | 'angle' | 'across', by: 1 | -1) => void;
};

export function Tools({on, grid, onNumbers, outer, held, slants, onStep}: ToolsProps): React.JSX.Element {
  if (grid) {
    const count = (part: 'across' | 'down') => (
      <NumberRow
        name={GRID_ROW_NAMES[part]}
        value={String(grid[part])}
        less={on && grid[part] > 1}
        more={on && grid[part] < GRID_MAX}
        onStep={by => (part === 'across' ? onNumbers(grid.across + by, grid.down) : onNumbers(grid.across, grid.down + by))}
      />
    );
    return (
      <View testID="tools" style={styles.block}>
        {count('across')}
        {count('down')}
        {outer ? (
          <Pressable accessibilityLabel={TOOL_LABELS.outer} accessibilityState={{disabled: !on}} disabled={!on} style={[styles.outer, !on && styles.off]} needsOffscreenAlphaCompositing={!on} onPress={() => onNumbers(1, 1)}>
            <Text style={styles.outerText}>{TOOL_LABELS.outer}</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  return <LineNumbers on={on} held={held} slants={slants} onStep={onStep} />;
}

/**
 * The rows of a line: X, Y, its two ends and its angle. They show the pen's line while one is dragged or added; the place
 * Snap put it on is named in the row X or Y that the line does not move along.
 */
function LineNumbers({on, held, slants, onStep}: Pick<ToolsProps, 'on' | 'held' | 'slants' | 'onStep'>): React.JSX.Element {
  const [pen, setPen] = useState<PenNumbers | null>(null);
  useEffect(() => penReadout.listen(next => setPen(old => (old && next && JSON.stringify(old) === JSON.stringify(next) ? old : next))), []);
  const line = pen ?? held;
  if (!line) {
    return (
      <View testID="tools" style={styles.block}>
        {IDLE_NAMES.map(name => (
          <NumberRow key={name} name={name} value={positionLabel(null)} less={false} more={false} idle onStep={() => {}} />
        ))}
      </View>
    );
  }
  const ends = lineReadout(line.direction, pen ? {...heldNumbers(pen), degrees: pen.degrees} : heldNumbers(held!));
  const free = on && !pen;
  // A number that cannot change is grey with its buttons. While the pen drags, the numbers are live, so only the buttons are.
  const fixed = !pen && !(on && slants);
  return (
    <View testID="tools" style={styles.block}>
      {placeReadout(line).map(r =>
        r.moves ? (
          <NumberRow key={r.part} name={r.name} value={r.value} less={free} more={free} idle={!pen && !on} onStep={by => onStep('across', by)} />
        ) : pen?.name ? (
          <SnapRow key={r.part} name={pen.name} />
        ) : (
          <NumberRow key={r.part} name={r.name} value={r.value} less={false} more={false} idle={!pen} onStep={() => {}} />
        ),
      )}
      {ends.map(r => (
        <NumberRow key={r.part} name={r.name} value={r.value} less={free && slants} more={free && slants} idle={fixed} onStep={by => onStep(r.part, by)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {height: TOOLS_HEIGHT, gap: LINE_GAP},
  outer: {height: LINE_HEIGHT, borderWidth: LINE, borderColor: BLACK, alignItems: 'center', justifyContent: 'center'},
  outerText: {fontSize: TEXT_SIZE, lineHeight: 28, color: BLACK},
  off: {opacity: OFF_OPACITY},
  row: {height: LINE_HEIGHT, flexDirection: 'row', alignItems: 'center'},
  name: {flex: 1, fontSize: TEXT_SIZE, lineHeight: 26, fontWeight: '600', color: BLACK},
  controls: {width: SETTING_DROP_WIDTH, flexDirection: 'row', alignItems: 'center'},
  value: {lineHeight: 28},
});
