/**
 * Page set-up (TASK-0065): the page behind the row "Page set-up" under the picture, with what is chosen once for a page.
 * The table of values for this page and for new pages stands on top (TASK-0164), Panel layers is one row under it. With
 * "Template" chosen under the picture, the row Page stands under it with its drop-down (TASK-0166). "Update this page" is
 * left out when it is not offered: the row says why, and "No change" stands in its place. Nothing stands at the foot
 * (TASK-0170): the band of the working page says what Draw will make. A change works at once, as it did on the main page,
 * and ‹ only goes back. It has no device calls.
 * @format
 */

import React from 'react';
import {StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import {KeyboardRoom} from './KeyboardRoom';
import {ListWindow} from './ListWindow';
import {DropDown} from './DropDown';
import {BLACK, LINE, StatusBand, TEXT_SIZE, WHITE} from './Look';
import {SMALL_WINDOW} from './MainLayout';
import {PageTable, type PageTableProps} from './PageTable';
import {SettingRow, TitleBar} from './PanelPicker';
import {PAGE_SETUP_TITLE, PANEL_LAYERS_ROW, ROW_DESCRIPTIONS, WORKING_OUT_MESSAGE} from './plan';
import {TEMPLATE_ROW_DESCRIPTIONS, TEMPLATE_ROW_NAMES, type DrawAs, type PageChoice} from './template';

export type PageSetUpProps = {
  /** The values of this page and of new pages. */
  table: PageTableProps;
  /** What the last tap on "Use for new pages" took and left. */
  message?: string;
  /** The ticked Panel layers in a few words; a tap anywhere on their row opens the page of ticks. */
  panelLayers: string;
  onPanelLayers: () => void;
  /** What "Panels" under the picture is set to. */
  drawAs: DrawAs;
  /** The row Page, shown while "Template" is chosen. `says` stands in the row in place of what the two choices do. */
  pageRow: {value: PageChoice; choices: {value: PageChoice; label: string}[]; says: string | null; onPage: (page: PageChoice) => void};
  /** True while the plan is worked out again after a change of the margins. */
  working: boolean;
  onBack: () => void;
};

export function PageSetUp(p: PageSetUpProps): React.JSX.Element {
  const small = useWindowDimensions().width < SMALL_WINDOW;
  return (
    <View style={styles.page}>
      <TitleBar title={PAGE_SETUP_TITLE} onBack={p.onBack} />
      {/* Always there, so nothing moves when a message comes. */}
      <StatusBand text={p.working ? WORKING_OUT_MESSAGE : p.message ?? ''} lines={1} />
      <ListWindow>
        <PageTable {...p.table} />
        <View testID="page-set-up-rows" style={styles.rows}>
          <SettingRow name={PANEL_LAYERS_ROW} description={ROW_DESCRIPTIONS.layers} onPress={p.onPanelLayers}>
            <View style={styles.valueRow}>
              <Text testID="panel-layers-value" style={styles.value}>
                {p.panelLayers}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </SettingRow>
        </View>
        {p.drawAs === 'template' ? (
          <View testID="template-rows">
            <SettingRow name={TEMPLATE_ROW_NAMES.page} description={p.pageRow.says ?? TEMPLATE_ROW_DESCRIPTIONS.page}>
              <DropDown name={TEMPLATE_ROW_NAMES.page} value={p.pageRow.value} choices={p.pageRow.choices} onChange={p.pageRow.onPage} />
            </SettingRow>
          </View>
        ) : null}
        {small ? <KeyboardRoom /> : null}
      </ListWindow>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: WHITE},
  // The line under the table, as the lines under the rows.
  rows: {borderTopWidth: LINE, borderTopColor: BLACK, marginTop: 16},
  // The value and ›: a long value wraps beside ›, which keeps its place.
  valueRow: {flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: '100%'},
  value: {fontSize: TEXT_SIZE, lineHeight: 28, color: BLACK, flexShrink: 1},
  // › is a mark that says the row opens a page, not text.
  chevron: {fontSize: 40, color: BLACK, marginTop: -6},
});
