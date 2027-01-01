/**
 * The page that the Layout tool opens (TASK-0065, TASK-0214): the layouts of the note's shape as pictures in a grid, in
 * sections by their number of rows. A picture has the shape of the note page and shows the margins, gaps, border width and
 * colour that a tap uses. The one in use has a thick black frame. A tap puts a layout on the page and goes back; ‹ goes back
 * with nothing changed. A screen reader hears the name of each. It has no device calls.
 * @format
 */
import React from 'react';
import {PixelRatio, Pressable, StyleSheet, useWindowDimensions, View} from 'react-native';
import type {LineOptions} from './edits';
import {MORE_BELOW_HEIGHT, type Size} from './geometry';
import {LANDSCAPE_LAYOUTS, LAYOUT_SECTIONS, UPRIGHT_LAYOUTS, layoutPanels, type Layout, type LayoutId, type Margins} from './layouts';
import {ListWindow} from './ListWindow';
import {BAR_HEIGHT, BLACK, FRAME, GREY, LINE, MARGIN, StatusBand, WHITE, bandHeight} from './Look';
import {TitleBar} from './PanelPicker';
import {PEN_UNITS_PER_PX} from './pixels';
import {PEN_COLOUR_ON_SCREEN, SUBPAGE_TITLES, isLandscape} from './plan';
import {SectionLine} from './SectionLine';

/** The page drawn before the note's page is read: an upright page of a Manta. */
const UNREAD_PAGE: Size = {width: 1920, height: 2560};
const IN_A_LINE = 6;
/** The white between a picture and its frame. */
const FRAME_ROOM = 2;
/** What a picture takes round itself on each side. */
const ROUND = FRAME + FRAME_ROOM;
const HEADING_HEIGHT = 32;
/** The room under a line of pictures. */
const LINE_SPACE = 4;
/** A picture is not made narrower than this to keep the page from scrolling. */
const LEAST_WIDTH = 96;
/** Twelve stand in a line only when each still gets this width; else six do. */
const LEAST_OF_TWELVE = 90;

/** How the pictures stand: so many in a line, each `width` by `height` units, in columns `column` wide. */
export type Tiles = {perLine: number; column: number; width: number; height: number};

/**
 * The size of the pictures: as large as lets every line fit under the title bar and a band of two lines, at most as wide as
 * its column, and not narrower than `LEAST_WIDTH` for the sake of the height; then the page scrolls. An upright note on a
 * tablet held sideways has twelve in a line, a section of six on the left half.
 */
export function layoutTiles(window: Size, page: Size, counts: number[]): Tiles {
  const column = (n: number) => (window.width - 2 * MARGIN) / n;
  const twelve = !isLandscape(page) && window.width > window.height && column(2 * IN_A_LINE) - 2 * ROUND >= LEAST_OF_TWELVE;
  const perLine = twelve ? 2 * IN_A_LINE : IN_A_LINE;
  const lines = counts.reduce((sum, n) => sum + Math.ceil(n / perLine), 0);
  // The list keeps `MORE_BELOW_HEIGHT` of empty room under its last line (`src/ListWindow.tsx`), which has to fit too.
  const room = window.height - BAR_HEIGHT - bandHeight(2) - counts.length * HEADING_HEIGHT - MORE_BELOW_HEIGHT;
  // Whole units of height, so that rounding a picture's height cannot add up over the lines.
  const fits = (Math.floor(room / lines - 2 * ROUND - LINE_SPACE) * page.width) / page.height;
  const width = Math.floor(Math.min(column(perLine) - 2 * ROUND, Math.max(LEAST_WIDTH, fits)));
  return {perLine, column: column(perLine), width, height: Math.round((width * page.height) / page.width)};
}

type Look = {page: Size; margins: Margins; options: LineOptions};

/** A small drawing of a layout on the note page, with one view for the page and one for each panel. */
function LayoutPicture({id, size, look: {page, margins, options}}: {id: LayoutId; size: Size; look: Look}): React.JSX.Element {
  const scale = size.width / page.width;
  // A new layout takes `options.units`, also with "Same as template": the empty area has no border to take a width from
  // (`__tests__/layoutCuts.test.ts`).
  const border = Math.max(1 / PixelRatio.get(), (options.units / PEN_UNITS_PER_PX) * scale);
  // The note's own border drawn small, at least one pixel of the screen; not a line of the page's look.
  const onNote = {borderWidth: border, borderColor: PEN_COLOUR_ON_SCREEN[options.penColor ?? 0]};
  // A border lies on the panel's edge, half to each side; a child is placed inside the page's own outline.
  const out = border / 2 + LINE;
  return (
    <View testID="layout-page-picture" style={[styles.picture, size]}>
      {layoutPanels(page, margins, options.gaps, id).map((r, i) => (
        <View
          key={i}
          testID="layout-panel"
          style={[styles.panel, onNote, {left: r.left * scale - out, top: r.top * scale - out, width: Math.max(0, r.right - r.left) * scale + border, height: Math.max(0, r.bottom - r.top) * scale + border}]}
        />
      ))}
    </View>
  );
}

export function LayoutPage({
  page,
  margins,
  options,
  chosen,
  note,
  onPick,
  onBack,
}: {
  page: Size | null;
  margins: Margins;
  options: LineOptions;
  chosen: LayoutId | null;
  note: string;
  onPick: (id: LayoutId) => void;
  onBack: () => void;
}): React.JSX.Element {
  const window = useWindowDimensions();
  const look = {page: page ?? UNREAD_PAGE, margins, options};
  const set = isLandscape(look.page) ? LANDSCAPE_LAYOUTS : UPRIGHT_LAYOUTS;
  const sections = LAYOUT_SECTIONS.map(name => ({name, layouts: set.filter(l => l.section === name)})).filter(s => s.layouts.length > 0);
  const tiles = layoutTiles(window, look.page, sections.map(s => s.layouts.length));
  const size = {width: tiles.width, height: tiles.height};
  const tile = (l: Layout) => (
    <Pressable
      key={l.id}
      testID="layout-frame"
      accessibilityLabel={l.label}
      accessibilityState={{selected: l.id === chosen}}
      // Every picture has the frame, white unless it is the one in use, so nothing moves with it.
      style={[styles.frame, {marginHorizontal: (tiles.column - tiles.width) / 2 - ROUND}, l.id === chosen && styles.frameOn]}
      onPress={() => onPick(l.id)}>
      <LayoutPicture id={l.id} size={size} look={look} />
    </Pressable>
  );
  return (
    <View style={styles.page}>
      <TitleBar title={SUBPAGE_TITLES.layout} onBack={onBack} />
      <StatusBand text={note} lines={1} />
      <ListWindow>
        {sections.map(({name, layouts}) => (
          <View key={name} style={styles.section}>
            <SectionLine name={name} style={[styles.heading, tiles.perLine > IN_A_LINE && layouts.length <= IN_A_LINE && styles.half]} />
            {Array.from({length: Math.ceil(layouts.length / tiles.perLine)}, (_, i) => (
              <View key={i} testID="layout-line" style={styles.line}>
                {layouts.slice(i * tiles.perLine, (i + 1) * tiles.perLine).map(tile)}
              </View>
            ))}
          </View>
        ))}
      </ListWindow>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: WHITE},
  section: {paddingHorizontal: MARGIN},
  heading: {height: HEADING_HEIGHT},
  half: {width: '50%'},
  line: {flexDirection: 'row', marginBottom: LINE_SPACE},
  panel: {position: 'absolute'},
  frame: {padding: FRAME_ROOM, borderWidth: FRAME, borderColor: WHITE},
  frameOn: {borderColor: BLACK},
  picture: {borderWidth: LINE, borderColor: GREY, backgroundColor: WHITE},
});
