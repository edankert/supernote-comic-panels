/**
 * The list of layouts that the Layout tool opens (TASK-0065): each layout by name, with its panels drawn small. The one
 * in use has a black frame round its picture and a tick. A tap on one puts it on the page and goes back; ‹ goes back with nothing changed. It has no device calls.
 * @format
 */

import React from 'react';
import {StyleSheet, View} from 'react-native';
import {LAYOUTS, PREVIEW_SIZE, layoutPreview, type LayoutId} from './layouts';
import {BLACK, FRAME, LINE, StatusBand, WHITE} from './Look';
import {ListWindow, SettingRow, TICK_SIZE, Tick, TitleBar} from './PanelPicker';
import {SUBPAGE_TITLES} from './plan';

/** A small drawing of a layout: its panels as boxes on a small page. */
export function LayoutPicture({id}: {id: LayoutId}): React.JSX.Element {
  return (
    <View style={[styles.pictureBox, {width: PREVIEW_SIZE.width, height: PREVIEW_SIZE.height}]}>
      {layoutPreview(id).map((r, i) => (
        <View key={i} style={[styles.pictureBorder, {left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top}]} />
      ))}
    </View>
  );
}

export function LayoutPage({chosen, note, onPick, onBack}: {chosen: LayoutId | null; note: string; onPick: (id: LayoutId) => void; onBack: () => void}): React.JSX.Element {
  return (
    <View style={styles.page}>
      <TitleBar title={SUBPAGE_TITLES.layout} onBack={onBack} />
      <StatusBand text={note} lines={1} />
      <ListWindow>
        {LAYOUTS.map(l => (
          <SettingRow key={l.id} name={l.label} onPress={() => onPick(l.id)}>
            <View style={styles.valueRow}>
              <View testID="layout-frame" style={[styles.frame, l.id === chosen && styles.frameOn]}>
                <LayoutPicture id={l.id} />
              </View>
              {l.id === chosen ? <Tick /> : <View style={styles.tickSpace} />}
            </View>
          </SettingRow>
        ))}
      </ListWindow>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: WHITE},
  valueRow: {flexDirection: 'row', alignItems: 'center', gap: 14},
  tickSpace: {width: TICK_SIZE, height: TICK_SIZE},
  // Every picture has the frame, white unless it is the one in use, so nothing moves with it.
  frame: {padding: FRAME, borderWidth: FRAME, borderColor: WHITE},
  frameOn: {borderColor: BLACK},
  pictureBox: {borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE},
  pictureBorder: {position: 'absolute', borderWidth: LINE, borderColor: BLACK},
});
