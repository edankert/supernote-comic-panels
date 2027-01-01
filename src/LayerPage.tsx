/**
 * The page "Layer" (TASK-0098), behind the row "Draw on layer" under the picture: the layers of the page, top first, with a
 * round ✓ on the one Draw will use, and "+ New layer" last. A tap on a layer picks it and goes back. A tap on "+ New layer" picks
 * it and stays, because its name can be typed in a box here. It has no device calls.
 * @format
 */

import React from 'react';
import {StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import {KeyboardRoom} from './KeyboardRoom';
import {BLACK, LINE, MARGIN, OFF_OPACITY, SENTENCE_SIZE, TEXT_SIZE, TICK_SIZE, Tick, WHITE} from './Look';
import {needsKeyboardRoom} from './MainLayout';
import {ListWindow} from './ListWindow';
import {SettingRow, TitleBar} from './PanelPicker';
import {NEW_LAYER_LABEL, NEW_LAYER_NAME_HINT, NO_FREE_LAYER_MESSAGE, SUBPAGE_TITLES, freeLayerId, layersTopFirst, type Layer, type LayerPick} from './plan';
import {TapToType} from './TapToType';

export type LayerPageProps = {
  layers: Layer[];
  pick: LayerPick;
  onPick: (pick: LayerPick) => void;
  /** The name a new layer gets, shown in the box while "+ New layer" is picked. */
  newName: string;
  onNewName: (name: string) => void;
  onBack: () => void;
};

export function LayerPage({layers, pick, onPick, newName, onNewName, onBack}: LayerPageProps): React.JSX.Element {
  const canMake = freeLayerId(layers) !== null;
  const room = needsKeyboardRoom(useWindowDimensions());
  return (
    <View style={styles.page}>
      <TitleBar title={SUBPAGE_TITLES.layer} onBack={onBack} />
      <ListWindow>
        {layersTopFirst(layers).map(l => (
          <SettingRow
            key={l.layerId}
            name={l.name}
            controlWidth={TICK_SIZE}
            onPress={() => {
              onPick(l.layerId);
              onBack();
            }}>
            {pick === l.layerId ? <Tick /> : null}
          </SettingRow>
        ))}
        <View testID="new-layer" style={canMake ? null : styles.off} needsOffscreenAlphaCompositing={!canMake}>
          <SettingRow name={NEW_LAYER_LABEL} controlWidth={TICK_SIZE} onPress={canMake ? () => onPick('new') : undefined}>
            {pick === 'new' ? <Tick /> : null}
          </SettingRow>
        </View>
        {canMake ? null : <Text style={styles.sentence}>{NO_FREE_LAYER_MESSAGE}</Text>}
        {canMake && pick === 'new' ? (
          <View style={styles.nameBox}>
            <TapToType
              accessibilityLabel={NEW_LAYER_NAME_HINT}
              style={styles.name}
              value={newName}
              onChangeText={onNewName}
              placeholder={NEW_LAYER_NAME_HINT}
              placeholderTextColor="#777777"
              autoCorrect={false}
            />
          </View>
        ) : null}
        {room ? <KeyboardRoom /> : null}
      </ListWindow>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: WHITE},
  off: {opacity: OFF_OPACITY},
  sentence: {fontSize: SENTENCE_SIZE, lineHeight: 26, color: BLACK, marginHorizontal: MARGIN, marginTop: 16},
  nameBox: {marginHorizontal: MARGIN, marginTop: 16},
  name: {minHeight: 52, borderWidth: LINE, borderColor: BLACK, paddingVertical: 10, paddingHorizontal: 14, fontSize: TEXT_SIZE, color: BLACK},
});
