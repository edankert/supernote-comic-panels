/**
 * The borders of the panels on the working page, over the picture of the user's drawing (TASK-0199, step 5). One input,
 * `DrawPanels`: the lines "Layer" would lay for them (`panel-lines.ts`). Whoever plans the panels fills that in. No device
 * calls.
 * @format
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import type {DrawPanels} from './draw-panels';
import {panelLines} from './panel-lines';
import {PEN_COLOUR_ON_SCREEN} from './plan';
import {lineStyle} from './PlannedLines';

export function PanelLinesView({panels, scale}: {panels: DrawPanels; scale: number}): React.JSX.Element {
  return (
    <>
      {panelLines(panels).map((l, i) => (
        <View key={'panel' + i} testID="panel-line" pointerEvents="none" style={[styles.line, lineStyle(l, scale, {x: 0, y: 0}), {backgroundColor: PEN_COLOUR_ON_SCREEN[l.penColor]}]} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({line: {position: 'absolute'}});
