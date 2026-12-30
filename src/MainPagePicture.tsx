/**
 * The main page's picture of the page, fitted to its column and aligned to the top (TASK-0035). It shows the picture, or
 * the panel lines on white when there is no picture, what a plan paints white, the shade of the selected panels over that,
 * and whatever the caller draws over it: the page's edge, the dashed rectangle of the empty page, the planned lines and the clear counts. A tap gives the page
 * point under the finger. The selected line lies on top with its grips, the only things over the picture that take a touch.
 * While a line is added, a layer over the picture takes the pen instead: a grey line shows at the pen at once, follows it, and
 * the lift hands its place on as a tap (TASK-0086).
 * The drawing follows the picture of the shared PanelPicker, which the main page no longer uses, so the settings can sit
 * beside the picture. It has no device calls.
 * @format
 */

import React, {useEffect, useRef, useState} from 'react';
import {Image, Pressable, StyleSheet, View, type GestureResponderEvent} from 'react-native';
import {fitSize, viewToPage, type Point, type Rect, type Size} from './geometry';
import {LineGrips, PenDashes, penPaints, type PenHandle} from './LineGrips';
import {penReadout, type HeldTargets, type PenShown} from './lineAtPen';
import {BLACK, LINE, WHITE} from './Look';
import {LOG_PREFIX} from './plan';
import type {LineAsk, WholeLine} from './requests';

export type MainPagePictureProps = {
  /** The page's size in page pixels; null while the page is read. */
  page: Size | null;
  /** The file address of the picture, or null when there is none (the page is then drawn as an outline on white). */
  pictureUri: string | null;
  /** The selected panels' rectangles, in page pixels, shaded on the picture. */
  shades: Rect[];
  /** Where the panel lines are, in page pixels: drawn when there is no picture, so there is still something to tap in. */
  outlines: Rect[];
  /** A tap on the picture: its page point, and the time the finger was lifted (the touch event's `timestamp`, in ms). */
  onTap: (p: Point, time?: number) => void;
  onPictureShown: (ok: boolean) => void;
  /**
   * The selected line, drawn dashed with its grips. `slants` is false when it can move but not slant, `snap` says whether Snap is on, and
   * `working` is true while the plan is worked out. `targets` are where Snap may put it while its middle grip is dragged.
   */
  line?: {held: WholeLine; slants: boolean; snap: boolean; working: boolean; targets?: HeldTargets | null} | null;
  /** A grip of the selected line was let go. False when nothing will change. */
  onLine?: (ask: LineAsk) => boolean | void;
  /**
   * A line is being added: `at` says where its grey line shows with the pen at a page point, worked out with no planning.
   * The pen's lift is then handed to `onTap`, and a lift outside the picture to `onPenAway`.
   */
  adding?: {at: (p: Point) => PenShown} | null;
  onPenAway?: () => void;
  /** True while the plan is worked out: the grey line of a lifted pen stays until then. */
  working?: boolean;
  /**
   * True on a page that scrolls (TASK-0168): a layer over the picture takes the tap and keeps the list from scrolling
   * with a pen or finger that moves on the picture. A `Pressable` cannot do that.
   */
  holdsTouch?: boolean;
  /** The picture's size on the screen, each time it changes. */
  onFitted?: (shown: Size) => void;
  /** Drawn on the picture under the grey of the selected panels, as `renderOver` is over it: what a plan paints white (TASK-0165). */
  renderUnder?: (scale: number) => React.ReactNode;
  /** Drawn over the picture, given how many screen units one page pixel takes. Taps go through it. */
  renderOver?: (scale: number) => React.ReactNode;
};

/** The picture of the page with its layers; it fills its column's width or height, whichever it meets first. */
export function MainPagePicture(props: MainPagePictureProps): React.JSX.Element {
  const [box, setBox] = useState<Size | null>(null);
  const {page, pictureUri, shades, onFitted} = props;
  const shown = page && box ? fitSize(page, box) : null;
  const scale = page && shown && page.width > 0 ? shown.width / page.width : 1;
  const place = (r: Rect) => ({left: r.left * scale, top: r.top * scale, width: (r.right - r.left) * scale, height: (r.bottom - r.top) * scale});
  const shownWidth = shown?.width ?? 0;
  const shownHeight = shown?.height ?? 0;
  useEffect(() => {
    if (onFitted && shownWidth > 0 && shownHeight > 0) {
      onFitted({width: shownWidth, height: shownHeight});
    }
  }, [onFitted, shownWidth, shownHeight]);

  return (
    <View testID="main-picture-area" style={styles.pictureArea} onLayout={e => setBox({width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height})}>
      {page && shown ? (
        <Pressable
          style={{width: shown.width, height: shown.height}}
          onPress={e => props.onTap(viewToPage({x: e.nativeEvent.locationX, y: e.nativeEvent.locationY}, shown, page), e.nativeEvent.timestamp)}>
          {pictureUri ? (
            <Image
              source={{uri: pictureUri}}
              style={{width: shown.width, height: shown.height}}
              resizeMode="contain"
              onLoad={() => props.onPictureShown(true)}
              onError={() => props.onPictureShown(false)}
            />
          ) : (
            <View pointerEvents="none" style={[styles.outline, {width: shown.width, height: shown.height}]} />
          )}
          {pictureUri ? null : props.outlines.map((r, i) => <View key={'o' + i} pointerEvents="none" style={[styles.ink, place(r)]} />)}
          {props.renderUnder ? (
            <View pointerEvents="none" style={[styles.over, {width: shown.width, height: shown.height}]}>
              {props.renderUnder(scale)}
            </View>
          ) : null}
          {shades.map((r, i) => (
            <View key={i} pointerEvents="none" style={[styles.shade, place(r)]} />
          ))}
          {props.renderOver ? (
            <View pointerEvents="none" style={[styles.over, {width: shown.width, height: shown.height}]}>
              {props.renderOver(scale)}
            </View>
          ) : null}
          {props.holdsTouch ? <TapLayer shown={shown} page={page} onTap={props.onTap} /> : null}
          {props.adding ? <PenLayer shown={shown} page={page} scale={scale} adding={props.adding} working={props.working ?? false} onLift={props.onTap} onAway={props.onPenAway} /> : null}
          {props.line ? (
            <LineGrips
              held={props.line.held}
              page={page}
              scale={scale}
              shades={shades}
              slants={props.line.slants}
              working={props.line.working}
              snap={props.line.snap}
              targets={props.line.targets}
              onMoved={(grip, to) => (props.line ? props.onLine?.({line: props.line.held.ref, grip, to, snap: props.line.snap}) : false)}
            />
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * The tap on the picture of a page that scrolls. Its grant answers true, which is what keeps the native scrolling list
 * from taking the touch once the pen moves. A lift outside the picture is no tap.
 */
function TapLayer({shown, page, onTap}: {shown: Size; page: Size; onTap: (p: Point, time?: number) => void}): React.JSX.Element {
  return (
    <View
      testID="tap-layer"
      style={[styles.over, {width: shown.width, height: shown.height}]}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={() => true}
      onResponderRelease={e => {
        const q = {x: e.nativeEvent.locationX, y: e.nativeEvent.locationY};
        if (q.x >= 0 && q.y >= 0 && q.x <= shown.width && q.y <= shown.height) {
          onTap(viewToPage(q, shown, page), e.nativeEvent.timestamp);
        }
      }}
    />
  );
}

/**
 * The layer that takes the pen while a line is added. Pen down shows the grey line at once; each move asks for it again,
 * and it is drawn again only when its place on the screen changed, at most once every PEN_PAINT_MS. The lift draws it at
 * the lift's place and hands that place on as a tap, which plans the line once; the line stays while that is worked out.
 * Nothing is planned while the pen is down.
 */
function PenLayer(props: {
  shown: Size;
  page: Size;
  scale: number;
  adding: {at: (p: Point) => PenShown};
  working: boolean;
  onLift: (p: Point, time?: number) => void;
  onAway?: () => void;
}): React.JSX.Element {
  const pen = useRef<PenHandle>(null);
  // The numbers of the pen's line stay while it is planned, and go once it is.
  useEffect(() => () => penReadout.set(null), []);
  useEffect(() => {
    if (!props.working && !down.current) {
      penReadout.set(null);
    }
  }, [props.working]);
  /** Where the layer's top left corner lies on the screen, from the touch that started, and when it started. */
  const down = useRef<{x: number; y: number; at: number; paints: number} | null>(null);
  const local = (e: GestureResponderEvent): Point | null => {
    const o = down.current;
    return o && {x: e.nativeEvent.pageX - o.x, y: e.nativeEvent.pageY - o.y};
  };
  const pagePoint = (q: Point) => viewToPage(q, props.shown, props.page);
  const inside = (q: Point) => q.x >= 0 && q.y >= 0 && q.x <= props.shown.width && q.y <= props.shown.height;
  const show = (q: Point | null, now: boolean) => {
    const {at} = props.adding;
    pen.current?.follow(() => {
      const next = q ? at(pagePoint(q)) : null;
      penReadout.set(next?.numbers ?? null);
      return next;
    }, now);
  };
  return (
    <View
      testID="pen-layer"
      style={[styles.over, {width: props.shown.width, height: props.shown.height}]}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={e => {
        down.current = {x: e.nativeEvent.pageX - e.nativeEvent.locationX, y: e.nativeEvent.pageY - e.nativeEvent.locationY, at: Date.now(), paints: penPaints()};
        show({x: e.nativeEvent.locationX, y: e.nativeEvent.locationY}, true);
        // A scrolling list round the picture takes no touch from here on (TASK-0168).
        return true;
      }}
      onResponderMove={e => {
        const q = local(e);
        show(q && inside(q) ? q : null, false);
      }}
      onResponderRelease={e => {
        const q = local(e);
        const started = down.current;
        down.current = null;
        if (!q || !inside(q)) {
          pen.current?.clear();
          penReadout.set(null);
          props.onAway?.();
          return;
        }
        show(q, true);
        if (started) {
          console.log(LOG_PREFIX + ' pen line: ' + (penPaints() - started.paints) + ' paints in ' + (Date.now() - started.at) + ' ms');
        }
        pen.current?.lifted();
        props.onLift(pagePoint(q), e.nativeEvent.timestamp);
      }}
      onResponderTerminate={() => {
        down.current = null;
        pen.current?.clear();
        penReadout.set(null);
      }}>
      <PenDashes ref={pen} scale={props.scale} working={props.working} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Top-aligned, so the free room of a tall column lies under the picture and not above it.
  pictureArea: {flex: 1, alignItems: 'center', justifyContent: 'flex-start', backgroundColor: '#ffffff'},
  outline: {borderWidth: LINE, borderColor: BLACK, backgroundColor: WHITE},
  // No border: a slanted panel is shaded by hundreds of thin rectangles, and their borders would fill it with black.
  shade: {position: 'absolute', backgroundColor: 'rgba(0, 0, 0, 0.3)'},
  ink: {position: 'absolute', backgroundColor: '#000000'},
  over: {position: 'absolute', left: 0, top: 0, overflow: 'hidden'},
});
