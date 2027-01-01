/**
 * Page set-up (TASK-0065): the page behind the row "Page set-up" under the picture, with what is chosen once for a page: the
 * table of values for this page and for new pages (`PageTable`, TASK-0164, TASK-0212). Nothing stands at its foot
 * (TASK-0170): the band of the working page says what Draw will make. A change works at once, as it did on the main page,
 * and ‹ only goes back. It has no device calls.
 * @format
 */

import React from 'react';
import {StyleSheet, View, useWindowDimensions} from 'react-native';
import {KeyboardRoom} from './KeyboardRoom';
import {ListWindow} from './ListWindow';
import {StatusBand, WHITE} from './Look';
import {needsKeyboardRoom} from './MainLayout';
import {PageTable, type PageTableProps} from './PageTable';
import {TitleBar} from './PanelPicker';
import {PAGE_SETUP_TITLE, WORKING_OUT_MESSAGE} from './plan';

export type PageSetUpProps = {
  /** The values of this page and of new pages. */
  table: PageTableProps;
  /** What the last tap on an arrow took and left. */
  message?: string;
  /** True while the plan is worked out again after a change of the margins. */
  working: boolean;
  onBack: () => void;
};

export function PageSetUp(p: PageSetUpProps): React.JSX.Element {
  const room = needsKeyboardRoom(useWindowDimensions());
  return (
    <View style={styles.page}>
      <TitleBar title={PAGE_SETUP_TITLE} onBack={p.onBack} />
      {/* Always there, so nothing moves when a message comes. */}
      <StatusBand text={p.working ? WORKING_OUT_MESSAGE : p.message ?? ''} lines={1} />
      <ListWindow>
        <PageTable {...p.table} />
        {room ? <KeyboardRoom /> : null}
      </ListWindow>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: WHITE},
});
