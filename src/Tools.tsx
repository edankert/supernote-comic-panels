/**
 * The section at the foot of the column beside the page picture (TASK-0065, TASK-0098, TASK-0205, TASK-0206, TASK-0208),
 * with its name on a line across the column: "Grid" with Columns and Rows while Grid is in use, else "Line" with the rows
 * "Selected", the place of the selected point, and "Angle". With no line the name, its line and the rows are grey. While the
 * pen drags a line the numbers follow it, and only this block is drawn again. It always has the place of two rows, and the
 * block has one height, so nothing around it moves. Under the rows stands the button of Grid's outer border. It has no
 * device calls.
 * @format
 */

import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {heldNumbers, type HeldLine, type LineGrip} from './edits';
import {GRID_MAX} from './layouts';
import {penReadout, pointText, type PenNumbers} from './lineAtPen';
import {BLACK, LINE, OFF_OPACITY, TEXT_SIZE} from './Look';
import {NUMBER_WIDTH, SECTION_NAME_HEIGHT, SectionName} from './MainLayout';
import {FIELD_HEIGHT, numberStyles} from './NumberField';
import {ANGLE_NAME, SECTION_NAMES, GRID_ROW_NAMES, GRIP_NAMES, SELECTED_NAME, TOOL_LABELS, angleLabel, positionLabel} from './plan';

/** The height of a row, and the space under it, in screen units. */
const LINE_HEIGHT = FIELD_HEIGHT;
const LINE_GAP = 3;
/** The name on its line and two rows. */
export const SECTION_HEIGHT = SECTION_NAME_HEIGHT + 2 * LINE_HEIGHT + LINE_GAP;
/** The space between the rows and the button under them. */
const UNDER_GAP = 8;
/** The section and, under it, the place of the outer border button of Grid, which is kept, so nothing moves. */
export const TOOLS_HEIGHT = SECTION_HEIGHT + UNDER_GAP + LINE_HEIGHT;

/** The name on its line, grey when `idle`, the two rows, and `under` below them. */
function Section({name, idle = false, under, children}: {name: string; idle?: boolean; under?: React.ReactNode; children: React.ReactNode}): React.JSX.Element {
  return (
    <View testID="tools" style={styles.block}>
      <View testID="tool-section" style={styles.section}>
        <SectionName name={name} idle={idle} />
        <View style={styles.rows}>{children}</View>
      </View>
      {under}
    </View>
  );
}

/** One row: its name, then −, the value and +. Each button can be off by itself; with `idle` the whole row is grey. */
function NumberRow({name, says = name, value, less, more, idle = false, onStep}: {name: string; says?: string; value: string; less: boolean; more: boolean; idle?: boolean; onStep: (by: 1 | -1) => void}): React.JSX.Element {
  const step = (by: 1 | -1, sign: string, on: boolean) => (
    <Pressable accessibilityLabel={says + ' ' + sign} accessibilityState={{disabled: !on}} disabled={!on} style={[numberStyles.step, !on && !idle && styles.off]} needsOffscreenAlphaCompositing={!on && !idle} onPress={() => onStep(by)}>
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

export type ToolsProps = {
  /** False while nothing can be planned: every button is off. */
  on: boolean;
  /** The numbers of Columns and Rows while Grid is in use, else null. */
  grid: {across: number; down: number} | null;
  onNumbers: (across: number, down: number) => void;
  /** The area inside the margins is selected, so the outer border can be drawn alone. */
  outer: boolean;
  /** The selected line, and its selected point: its middle, or an end, which only a line that can slant has. */
  held: HeldLine | null;
  point: LineGrip;
  /** Whether that line can slant: when it cannot, the row "Angle" is grey. */
  slants: boolean;
  onStep: (part: 'selected' | 'angle', by: 1 | -1) => void;
};

export function Tools({on, grid, onNumbers, outer, held, point, slants, onStep}: ToolsProps): React.JSX.Element {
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
      <Section
        name={SECTION_NAMES.grid}
        under={
          outer ? (
            <Pressable accessibilityLabel={TOOL_LABELS.outer} accessibilityState={{disabled: !on}} disabled={!on} style={[styles.outer, !on && styles.off]} needsOffscreenAlphaCompositing={!on} onPress={() => onNumbers(1, 1)}>
              <Text style={styles.outerText}>{TOOL_LABELS.outer}</Text>
            </Pressable>
          ) : null
        }>
        {count('across')}
        {count('down')}
      </Section>
    );
  }
  return <LineRows on={on} held={held} point={point} slants={slants} onStep={onStep} />;
}

/**
 * The rows of a line: "Selected" (TASK-0205), where the selected point lies, with − and + that move it by one page pixel, and
 * "Angle" (TASK-0206), with − and + that turn the line to the next whole degree. They show the pen's line while one is
 * dragged or added; with no line both are grey with "–".
 */
function LineRows({on, held, point, slants, onStep}: Pick<ToolsProps, 'on' | 'held' | 'point' | 'slants' | 'onStep'>): React.JSX.Element {
  const [pen, setPen] = useState<PenNumbers | null>(null);
  useEffect(() => penReadout.listen(next => setPen(old => (old && next && JSON.stringify(old) === JSON.stringify(next) ? old : next))), []);
  const line = pen ?? held;
  const meant = pen ? pen.point : point;
  const free = on && !!held && !pen;
  const idle = !pen && (!held || !on);
  return (
    <Section name={SECTION_NAMES.line} idle={idle}>
      <NumberRow
        name={SELECTED_NAME}
        says={line ? GRIP_NAMES[line.direction][meant] : SELECTED_NAME}
        value={line ? pointText(line, meant) : positionLabel(null)}
        less={free}
        more={free}
        idle={idle}
        onStep={by => onStep('selected', by)}
      />
      {/* A line that cannot slant keeps its angle, and the row is grey. */}
      <NumberRow
        name={ANGLE_NAME}
        value={line ? angleLabel(heldNumbers(line).degrees) : positionLabel(null)}
        less={free && slants}
        more={free && slants}
        idle={!pen && (idle || !slants)}
        onStep={by => onStep('angle', by)}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  block: {height: TOOLS_HEIGHT, gap: UNDER_GAP},
  section: {height: SECTION_HEIGHT},
  rows: {gap: LINE_GAP},
  outer: {height: LINE_HEIGHT, borderWidth: LINE, borderColor: BLACK, alignItems: 'center', justifyContent: 'center'},
  outerText: {fontSize: TEXT_SIZE, lineHeight: 28, color: BLACK},
  off: {opacity: OFF_OPACITY},
  row: {height: LINE_HEIGHT, flexDirection: 'row', alignItems: 'center'},
  name: {flex: 1, fontSize: TEXT_SIZE, lineHeight: 26, fontWeight: '600', color: BLACK},
  controls: {width: NUMBER_WIDTH, flexDirection: 'row', alignItems: 'center'},
  value: {lineHeight: 28},
});
