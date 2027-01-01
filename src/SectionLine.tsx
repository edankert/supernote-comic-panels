/**
 * The heading of a section, as on Page set-up: its name in bold and a line that runs on to the end of its room
 * (TASK-0212, TASK-0214). The caller gives the room. It has no device calls.
 * @format
 */
import React from 'react';
import {StyleSheet, Text, View, type StyleProp, type ViewStyle} from 'react-native';
import {BLACK, LINE, TEXT_SIZE} from './Look';

export function SectionLine({name, style, lineTestID}: {name: string; style?: StyleProp<ViewStyle>; lineTestID?: string}): React.JSX.Element {
  return (
    <View style={[styles.heading, style]}>
      <Text style={styles.name}>{name}</Text>
      <View testID={lineTestID} style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {flexDirection: 'row', alignItems: 'center', gap: 12},
  name: {fontSize: TEXT_SIZE, fontWeight: '700', color: BLACK},
  line: {flex: 1, height: LINE, backgroundColor: BLACK},
});
