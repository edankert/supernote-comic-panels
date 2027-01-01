/**
 * The table of Page set-up (TASK-0164): the columns "This page" and "New pages", in the sections Margins, Gaps, Borders and
 * "Draw panels in" (TASK-0212). "This page" shows what the working page uses; only its margins are set here, since the other
 * values are set on the working page. "New pages" shows the values last set, and every one is set here. Between the two
 * columns runs an open strip with one upright line, which no section line crosses; on it, halfway down the table, stand the
 * arrows "→" and "←" (`Arrows`), which copy a whole column to the other. Under the table, "Reset to defaults" sets "New
 * pages" to the values the plugin starts with. The table is built row by row, so a name and its two values are always level.
 * It has no device calls.
 * @format
 */
import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {ColourSquares} from './ColourSquares';
import {DropDown} from './DropDown';
import {GAP_WAYS} from './GapsRow';
import type {Size} from './geometry';
import {GAP_MAX, GAP_MIN, type Gaps, type Margins} from './layouts';
import {BLACK, LINE, MARGIN, TEXT_SIZE, WHITE} from './Look';
import {SETTING_DROP_WIDTH, SETTING_NAMES} from './MainLayout';
import {marginLimit} from './MarginsGrid';
import {NumberField} from './NumberField';
import {
  BORDER_COLOURS,
  BORDER_WIDTH_CHOICES,
  BORDERS_SECTION,
  GAP_DROP_DOWN_NAMES,
  GAP_NAMES,
  MARGINS_SECTION,
  MARGIN_SIDE_NAMES,
  NEW_PAGES_COLUMN,
  PANELS_ROW,
  RESET_ROW,
  ROW_NAMES,
  SECTION_NAMES,
  SAME_AS_TEMPLATE,
  SAME_AS_TEMPLATE_LABEL,
  THIS_PAGE_COLUMN,
  USE_FOR_NEW_PAGES_ROW,
  USE_FOR_THIS_PAGE_ROW,
  marginLabel,
} from './plan';
import {SectionLine} from './SectionLine';
import type {Settings} from './settings';
import {DRAW_AS_CHOICES, type DrawAs} from './template';
import {OFF_GREY, picturesFor} from './toolPictures';

/** The values of one column. */
export type PageValues = Pick<Settings, 'margins' | 'gaps' | 'width' | 'colour' | 'drawAs'> & {
  /** The width of the page's borders when no width of the list is it, shown in place of "Same as template". */
  widthPx?: number | null;
};

export type PageTableProps = {
  thisPage: PageValues;
  newPages: PageValues;
  /** The open page, for the limits of the margins. */
  page?: Size | null;
  /** A margin of this page typed or stepped. */
  onMargins: (m: Margins) => void;
  onNewMargin: (side: keyof Margins, px: number) => void;
  onNewGap: (way: keyof Gaps, px: number) => void;
  /** A value of BORDER_WIDTH_CHOICES. */
  onNewWidth: (value: number | string) => void;
  onNewColour: (penColor: number) => void;
  onNewDrawAs: (value: DrawAs) => void;
  /** The button "Use for new pages": grey while both columns are the same. */
  use: {on: boolean; onPress: () => void};
  /** The button "Use for this page": grey while both columns are the same. */
  back: {on: boolean; onPress: () => void};
  /** "Reset to defaults": grey while "New pages" holds the defaults. */
  reset: {on: boolean; onPress: () => void};
};

/** The width of the column "This page"; "New pages" is as wide as the drop-downs of the working page. */
const THIS_WIDTH = 200;
/** The strip between the two columns: the line in its middle, and the arrows on the line. */
const BETWEEN = 88;
const SIDES: (keyof Margins)[] = ['top', 'left', 'bottom', 'right'];
/** Said after the name of a control of the right column, to tell it from the left one. */
const FOR_NEW = ', new pages';

const marginName = (side: keyof Margins) => MARGIN_SIDE_NAMES[side] + ' margin';

/** A row: the name of the value, then its two cells with the strip between them. */
function Row({name, left, right, head}: {name?: string; left: React.ReactNode; right: React.ReactNode; head?: boolean}): React.JSX.Element {
  return (
    <View testID={head ? 'table-head' : undefined} style={styles.row}>
      <View testID="row-name" style={styles.name}>
        {name ? <Text style={styles.text}>{name}</Text> : null}
      </View>
      <View testID="column-this" style={styles.left}>
        {left}
      </View>
      <View style={styles.room} />
      <View testID="column-new" style={styles.right}>
        {right}
      </View>
    </View>
  );
}

/** The name of a section with its line, which stops at the strip and goes on in the column "New pages". */
function Section({name}: {name: string}): React.JSX.Element {
  return (
    <View testID="table-section" style={styles.section}>
      <SectionLine name={name} style={styles.sectionLeft} lineTestID="section-line-this" />
      <View style={styles.room} />
      <View style={styles.sectionRight}>
        <View testID="section-line-new" style={styles.newLine} />
      </View>
    </View>
  );
}

/** One arrow button; "←" is the picture of "→" turned round. */
function Arrow({name, id, picture, turned, on, onPress}: {name: string; id: string; picture: string; turned?: boolean; on: boolean; onPress: () => void}): React.JSX.Element {
  const pictures = picturesFor();
  // A picture, since the Supernote's font has no arrow and the one Android takes instead sits low and small (TASK-0171).
  const arrow = <Image testID={picture} source={pictures.arrow} fadeDuration={0} style={[{width: pictures.arrowSize, height: pictures.arrowSize, tintColor: on ? BLACK : OFF_GREY}, turned && styles.turned]} />;
  return (
    <View testID={id}>
      {on ? (
        <Pressable accessibilityLabel={name} style={styles.use} onPress={onPress}>
          {arrow}
        </Pressable>
      ) : (
        <View style={[styles.use, styles.useOff]}>{arrow}</View>
      )}
    </View>
  );
}

/** The two arrows, "→" over "←". Where they stand is said in this one place: halfway down the strip (TASK-0212). */
function Arrows({use, back}: {use: PageTableProps['use']; back: PageTableProps['back']}): React.JSX.Element {
  return (
    <View testID="arrows" style={styles.between}>
      <Arrow name={USE_FOR_NEW_PAGES_ROW} id="use-for-new-pages" picture="arrow-picture" on={use.on} onPress={use.onPress} />
      <Arrow name={USE_FOR_THIS_PAGE_ROW} id="use-for-this-page" picture="arrow-back-picture" turned on={back.on} onPress={back.onPress} />
    </View>
  );
}

/** A value of "This page" that is only shown here. */
function Shown({id, value}: {id: string; value: string}): React.JSX.Element {
  return (
    <View testID={id}>
      <Text style={styles.shown}>{value}</Text>
    </View>
  );
}

export function PageTable(p: PageTableProps): React.JSX.Element {
  const {thisPage: here, newPages: next} = p;
  return (
    <View style={styles.page}>
    <View testID="page-table" style={styles.table}>
      <Row head left={<Text style={styles.head}>{THIS_PAGE_COLUMN}</Text>} right={<Text style={styles.head}>{NEW_PAGES_COLUMN}</Text>} />
      <Section name={MARGINS_SECTION} />
      {SIDES.map(side => (
        <Row
          key={side}
          name={MARGIN_SIDE_NAMES[side]}
          left={<NumberField name={marginName(side)} value={here.margins[side]} min={0} max={marginLimit(side, here.margins, p.page ?? null)} onNumber={px => p.onMargins({...here.margins, [side]: px})} />}
          right={<NumberField name={marginName(side) + FOR_NEW} value={next.margins[side]} min={0} max={marginLimit(side, next.margins, p.page ?? null)} onNumber={px => p.onNewMargin(side, px)} />}
        />
      ))}
      <Section name={SECTION_NAMES.gaps} />
      {GAP_WAYS.map(way => (
        <Row
          key={way}
          name={GAP_NAMES[way]}
          left={<Shown id={'this-gap-' + way} value={marginLabel(here.gaps[way])} />}
          right={<NumberField name={GAP_DROP_DOWN_NAMES[way] + FOR_NEW} value={next.gaps[way]} min={GAP_MIN} max={GAP_MAX} onNumber={px => p.onNewGap(way, px)} />}
        />
      ))}
      <Section name={BORDERS_SECTION} />
      <Row
        name={SETTING_NAMES.width}
        left={<Shown id="this-width" value={here.width !== SAME_AS_TEMPLATE ? here.width.label : here.widthPx ? marginLabel(here.widthPx) : SAME_AS_TEMPLATE_LABEL} />}
        right={
          <DropDown<number | string>
            name={ROW_NAMES.width + FOR_NEW}
            value={next.width === SAME_AS_TEMPLATE ? SAME_AS_TEMPLATE : next.width.size}
            choices={BORDER_WIDTH_CHOICES}
            onChange={p.onNewWidth}
          />
        }
      />
      <Row
        name={SETTING_NAMES.colour}
        left={<Shown id="this-colour" value={here.colour.label} />}
        right={<ColourSquares<number> choices={BORDER_COLOURS.map(c => ({value: c.penColor, label: c.label + FOR_NEW, square: c.square}))} value={next.colour.penColor} onPick={p.onNewColour} />}
      />
      <Section name={PANELS_ROW} />
      <Row
        left={<Shown id="this-drawAs" value={DRAW_AS_CHOICES.find(c => c.value === here.drawAs)!.label} />}
        right={
          <View style={styles.buttons}>
            {DRAW_AS_CHOICES.map(c => (
              <Pressable
                key={c.value}
                accessibilityLabel={c.label + FOR_NEW}
                accessibilityState={{selected: c.value === next.drawAs}}
                style={[styles.button, c.value === next.drawAs && styles.chosen]}
                onPress={() => p.onNewDrawAs(c.value)}>
                <Text style={[styles.text, c.value === next.drawAs && styles.chosenText]}>{c.label}</Text>
              </Pressable>
            ))}
          </View>
        }
      />
      <View testID="column-line" style={styles.line} />
      <Arrows use={p.use} back={p.back} />
    </View>
      <View testID="reset-row" style={styles.foot}>
        <Pressable accessibilityLabel={RESET_ROW} accessibilityState={{disabled: !p.reset.on}} disabled={!p.reset.on} style={[styles.reset, !p.reset.on && styles.useOff]} onPress={p.reset.onPress}>
          <Text style={[styles.text, !p.reset.on && styles.offText]}>{RESET_ROW}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {marginHorizontal: MARGIN, marginTop: 8},
  table: {},
  row: {minHeight: 60, flexDirection: 'row'},
  name: {flex: 1, justifyContent: 'center', paddingRight: 6},
  // A name wider than its room takes two lines; its row is one row for all three columns, so they stay level.
  left: {width: THIS_WIDTH, justifyContent: 'center'},
  room: {width: BETWEEN},
  right: {width: SETTING_DROP_WIDTH, justifyContent: 'center'},
  section: {height: 40, flexDirection: 'row'},
  sectionLeft: {flex: 1},
  sectionRight: {width: SETTING_DROP_WIDTH, justifyContent: 'center'},
  newLine: {height: LINE, backgroundColor: BLACK},
  foot: {borderTopWidth: LINE, borderTopColor: BLACK, marginTop: 8, paddingVertical: 10, alignItems: 'flex-end'},
  reset: {width: SETTING_DROP_WIDTH, height: 52, borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center'},
  offText: {color: OFF_GREY},
  turned: {transform: [{scaleX: -1}]},
  head: {fontSize: TEXT_SIZE, fontWeight: '700', color: BLACK, textAlign: 'center'},
  text: {fontSize: TEXT_SIZE, color: BLACK},
  shown: {fontSize: TEXT_SIZE, color: BLACK, textAlign: 'center'},
  buttons: {flexDirection: 'row', gap: 10},
  button: {flex: 1, height: 52, borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center'},
  chosen: {backgroundColor: BLACK},
  chosenText: {color: WHITE},
  line: {position: 'absolute', top: 0, bottom: 0, right: SETTING_DROP_WIDTH + (BETWEEN - LINE) / 2, width: LINE, backgroundColor: BLACK},
  between: {position: 'absolute', top: 0, bottom: 0, right: SETTING_DROP_WIDTH, width: BETWEEN, justifyContent: 'center', alignItems: 'center', gap: 12},
  // White, so the line between the columns does not show through.
  use: {width: 52, height: 56, borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center'},
  useOff: {borderColor: OFF_GREY},
});
