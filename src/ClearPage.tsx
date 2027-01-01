/**
 * The Clear page: the layers that hold drawing in the selected panels, each with a tick box and its counts, and "Across the
 * border" with Keep and Remove too. The band under the title says what Draw will remove with these choices. Nothing is removed here. ‹ goes back to the main page and hands it the clear as a request
 * (requests.ts); Draw on the main page removes the drawing. The page reads nothing itself: the main page sorts the page and passes what it found.
 * @format
 */

import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {BLACK, BOX_SIZE, LINE, MARGIN, SENTENCE_SIZE, StatusBand, TEXT_SIZE, TickBox, WHITE} from './Look';
import {ListWindow} from './ListWindow';
import {SettingRow, TitleBar} from './PanelPicker';
import {
  NOTHING_TO_CLEAR_MESSAGE,
  clearLayers,
  erasedCount,
  erasedStayLine,
  keptLine,
  layerCountLine,
  onlyErasedMessage,
  removalNumbers,
  type Entry,
  type ErasedStroke,
  type KeptCounts,
} from './clear';
import {
  ACROSS_CHOICES,
  CLEAR_PAGE_NOTE,
  CLEAR_PAGE_TITLE,
  CLEAR_TICK_MESSAGE,
  COPY_FIRST_MESSAGE,
  READING_PAGE_MESSAGE,
  ROW_DESCRIPTIONS,
  ROW_NAMES,
  clearPageCountLine,
  pickableLayers,
  type AcrossChoice,
  type Layer,
} from './plan';
import type {OutlineBody} from './outlineChange';

/** The clear as the page hands it over: the ticked layers, Across the border, and the items to remove in each panel. */
export type ClearRequest = Extract<OutlineBody, {kind: 'clear'}>;

/**
 * What the page holds in one selected panel: the items that may be removed, the counts of what is always kept, and the
 * partly erased strokes, which are kept too.
 */
export type PanelContents = {entries: Entry[]; kept: KeptCounts; erased: ErasedStroke[]};

export type ClearPageProps = {
  layers: Layer[];
  /** One per selected panel, in the order of the selection; null while the page is read. */
  contents: PanelContents[] | null;
  /** The sentence when the page could not be read; empty otherwise. */
  error: string;
  ticked: number[];
  across: AcrossChoice;
  onToggle: (layerId: number) => void;
  onAcross: (v: AcrossChoice) => void;
  /** ‹: the clear, with one count per selected panel in their order, or null while the page is read or when nothing is ticked. */
  onBack: (request: ClearRequest | null) => void;
};

/** How many items Draw removes from each panel with these choices. */
function clearCounts(contents: PanelContents[], ticked: number[], across: AcrossChoice): number[] {
  return contents.map(c => removalNumbers(c.entries, ticked, across === 'remove').length);
}

export function ClearPage(props: ClearPageProps): React.JSX.Element {
  const {contents} = props;
  const entries = contents ? contents.flatMap(c => c.entries) : [];
  const rows = clearLayers(entries, props.layers);
  const kept = (contents ?? []).reduce<KeptCounts>(
    (sum, c) => ({panel: sum.panel + c.kept.panel, edge: sum.edge + c.kept.edge, white: sum.white + c.kept.white, heading: sum.heading + c.kept.heading}),
    {panel: 0, edge: 0, white: 0, heading: 0},
  );
  const counts = contents ? clearCounts(contents, props.ticked, props.across) : [];
  const items = counts.reduce((a, b) => a + b, 0);
  const asked = (): ClearRequest | null => (items > 0 ? {kind: 'clear', layerIds: [...props.ticked], across: props.across, counts} : null);
  /**
   * The partly erased strokes that stay: on the ticked layers, and on every layer with no box to tick, such as one that
   * holds nothing else (TASK-0177). A layer the user left unticked is not counted.
   */
  const erased = erasedCount(
    (contents ?? []).flatMap(c => c.erased),
    pickableLayers(props.layers)
      .map(l => l.layerId)
      .filter(id => props.ticked.includes(id) || !rows.some(r => r.layerId === id)),
  );
  /** What the band says: what went wrong or is going on, or else what these choices come to. */
  const said =
    props.error !== ''
      ? props.error
      : !contents
        ? READING_PAGE_MESSAGE
        : rows.length === 0
          ? erased > 0
            ? onlyErasedMessage(erased)
            : NOTHING_TO_CLEAR_MESSAGE
          : props.ticked.length === 0
            ? CLEAR_TICK_MESSAGE
            : [clearPageCountLine(items, contents.length), erased > 0 ? erasedStayLine(erased) : ''].filter(Boolean).join(' ');
  return (
    <View style={styles.container}>
      <TitleBar title={CLEAR_PAGE_TITLE} onBack={() => props.onBack(asked())} />
      <StatusBand text={said} lines={1} />
      <ListWindow>
        {props.error !== '' || !contents ? null : (
          <>
            {rows.map(r => (
              <SettingRow key={r.layerId} name={r.name} description={layerCountLine(r.inside, r.crossing)} controlWidth={BOX_SIZE} onPress={() => props.onToggle(r.layerId)}>
                <TickBox ticked={props.ticked.includes(r.layerId)} />
              </SettingRow>
            ))}
            <SettingRow name={ROW_NAMES.across} description={ROW_DESCRIPTIONS.across}>
              <View style={styles.choiceGroup}>
                {ACROSS_CHOICES.map(c => (
                  <Pressable key={c.value} accessibilityLabel={c.label} style={[styles.choice, c.value === props.across && styles.choiceOn]} onPress={() => props.onAcross(c.value)}>
                    <Text style={[styles.choiceText, c.value === props.across && styles.choiceOnText]}>{c.label}</Text>
                  </Pressable>
                ))}
              </View>
            </SettingRow>
            <Text style={styles.found}>{keptLine(kept, erased)}</Text>
            <Text style={styles.found}>{COPY_FIRST_MESSAGE}</Text>
            <Text style={styles.found}>{CLEAR_PAGE_NOTE}</Text>
          </>
        )}
      </ListWindow>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: WHITE},
  found: {fontSize: SENTENCE_SIZE, lineHeight: 26, color: BLACK, marginHorizontal: MARGIN, marginTop: 16},
  choiceGroup: {flexDirection: 'row', alignSelf: 'stretch', gap: 10},
  choice: {flex: 1, minHeight: 52, borderWidth: LINE, borderColor: BLACK, paddingVertical: 8, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center'},
  choiceOn: {backgroundColor: BLACK},
  choiceText: {fontSize: TEXT_SIZE, color: BLACK},
  choiceOnText: {color: WHITE},
});
