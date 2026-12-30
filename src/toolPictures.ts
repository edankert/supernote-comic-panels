/**
 * The pictures of the toolbar's icons and of the arrow of Page set-up (TASK-0171), made by scripts/make-icons.js. A Supernote
 * has 1.875 pixels to a unit (Manta, Nomad) or 1.4125 (A5 X), and React Native takes no such scale in a file name: the build
 * accepts 1, 1.5, 2, 3 and 4 only. So each size has its own file, chosen here, and shown at exactly its pixels. A picture is
 * black on nothing and takes its colour from tintColor. No device calls.
 * @format
 */

import {PixelRatio, type ImageSourcePropType} from 'react-native';
import type {ToolName} from './toolIcons';

/** The plain grey of a button that cannot be used, for its frame and its ink; nothing is see-through (TASK-0171). */
export const OFF_GREY = '#999999';
/** The grey areas of an icon, and the paler ones of a grey button. */
export const GREY_AREA = '#c8c8c8';
export const OFF_GREY_AREA = '#e9e9e9';

export type Pictures = {
  /** The width and height to show an icon and the arrow in, in units. */
  iconSize: number;
  arrowSize: number;
  icons: Record<ToolName, ImageSourcePropType>;
  greys: Partial<Record<ToolName, ImageSourcePropType>>;
  arrow: ImageSourcePropType;
};

/** The pixels scripts/make-icons.js gives a square of 41 units and one of 18. */
const set = (ratio: number, pictures: Pick<Pictures, 'icons' | 'greys' | 'arrow'>): Pictures => ({iconSize: Math.ceil(41 * ratio) / ratio, arrowSize: Math.ceil(18 * ratio) / ratio, ...pictures});

const LARGE = set(1.875, {
  icons: {
    stacked: require('../assets/icons/stacked_300.png'),
    sideBySide: require('../assets/icons/sidebyside_300.png'),
    grid: require('../assets/icons/grid_300.png'),
    merge: require('../assets/icons/merge_300.png'),
    snap: require('../assets/icons/snap_300.png'),
    selectAll: require('../assets/icons/selectall_300.png'),
    deselectAll: require('../assets/icons/deselectall_300.png'),
    borderOff: require('../assets/icons/borderoff_300.png'),
    clear: require('../assets/icons/clear_300.png'),
    undo: require('../assets/icons/undo_300.png'),
    redo: require('../assets/icons/redo_300.png'),
    start: require('../assets/icons/start_300.png'),
    layout: require('../assets/icons/layout_300.png'),
  },
  greys: {selectAll: require('../assets/icons/selectall_grey_300.png')},
  arrow: require('../assets/icons/arrow_300.png'),
});

const SMALL = set(1.4125, {
  icons: {
    stacked: require('../assets/icons/stacked_226.png'),
    sideBySide: require('../assets/icons/sidebyside_226.png'),
    grid: require('../assets/icons/grid_226.png'),
    merge: require('../assets/icons/merge_226.png'),
    snap: require('../assets/icons/snap_226.png'),
    selectAll: require('../assets/icons/selectall_226.png'),
    deselectAll: require('../assets/icons/deselectall_226.png'),
    borderOff: require('../assets/icons/borderoff_226.png'),
    clear: require('../assets/icons/clear_226.png'),
    undo: require('../assets/icons/undo_226.png'),
    redo: require('../assets/icons/redo_226.png'),
    start: require('../assets/icons/start_226.png'),
    layout: require('../assets/icons/layout_226.png'),
  },
  greys: {selectAll: require('../assets/icons/selectall_grey_226.png')},
  arrow: require('../assets/icons/arrow_226.png'),
});

/** The set for a screen with `ratio` pixels to a unit: the one made for it, else the nearer one. */
export const picturesFor = (ratio: number = PixelRatio.get()): Pictures => (ratio < (1.875 + 1.4125) / 2 ? SMALL : LARGE);
