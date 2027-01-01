/**
 * The Layout page (TASK-0214): the set of the note's shape, the size of its pictures in every window, and pictures that
 * follow the margins, gaps, border width and colour of the page.
 * @format
 */
import React from 'react';
import {Dimensions, PixelRatio, View} from 'react-native';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {LANDSCAPE_LAYOUTS, UPRIGHT_LAYOUTS, layoutPanels, sameGaps, sameMargins} from '../src/layouts';
import {LayoutPage, layoutTiles} from '../src/LayoutPage';
import {MORE_BELOW_HEIGHT} from '../src/geometry';
import {BAR_HEIGHT, FRAME, bandHeight} from '../src/Look';

const UPRIGHT = {width: 1920, height: 2560};
const LANDSCAPE = {width: 2560, height: 1920};
const COUNTS = {upright: [6, 12, 12, 12], landscape: [6, 12, 6, 12]};
const NOTES = [['upright', UPRIGHT, COUNTS.upright], ['landscape', LANDSCAPE, COUNTS.landscape]] as const;

/** The height of the title bar, a band of two lines, the headings, the lines of pictures and the list's empty room under them. */
function used(counts: number[], perLine: number, height: number): number {
  const lines = counts.reduce((n, c) => n + Math.ceil(c / perLine), 0);
  return BAR_HEIGHT + bandHeight(2) + counts.length * 32 + lines * (height + 2 * (FRAME + 2) + 4) + MORE_BELOW_HEIGHT;
}

describe.each(NOTES)('the pictures of an %s note', (name, page, counts) => {
  it.each([[1024, 1365], [994, 1325], [1365, 1024], [1325, 994]])('all fit in a window of %i x %i', (width, height) => {
    const tiles = layoutTiles({width, height}, page, [...counts]);
    expect(used([...counts], tiles.perLine, tiles.height)).toBeLessThanOrEqual(height);
    expect(tiles.width).toBeGreaterThanOrEqual(90);
    expect(tiles.width + 2 * (FRAME + 2)).toBeLessThanOrEqual(tiles.column);
    expect(tiles.perLine).toBe(name === 'upright' && width > height ? 12 : 6);
  });
  it.each([[749, 998], [998, 749]])('are whole and easy to tap in a window of %i x %i', (width, height) => {
    const tiles = layoutTiles({width, height}, page, [...counts]);
    expect(tiles.perLine).toBe(6);
    expect(tiles.width).toBeGreaterThanOrEqual(96);
    expect(tiles.height).toBeGreaterThanOrEqual(46);
    expect(tiles.perLine * (tiles.width + 2 * (FRAME + 2))).toBeLessThanOrEqual(width);
  });
});

type Shown = {margins?: ReturnType<typeof sameMargins>; gaps?: {sideBySide: number; stacked: number}; units?: number; penColor?: number; page?: {width: number; height: number}; chosen?: string | null; window?: [number, number]};

function render({margins = sameMargins(120), gaps = sameGaps(48), units = 576, penColor = 0, page = UPRIGHT, chosen = null, window = [1024, 1365]}: Shown = {}) {
  const size = {width: window[0], height: window[1], scale: 1.875, fontScale: 1};
  act(() => Dimensions.set({window: size, screen: size}));
  const picked: string[] = [];
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(<LayoutPage page={page} margins={margins} options={{gaps, units, penColor}} chosen={chosen} note="" onPick={id => picked.push(id)} onBack={() => {}} />);
  });
  const views = (id: string) => tree.root.findAll(n => (n.type as unknown) === 'View' && n.props.testID === id);
  const style = (n: ReactTestRenderer.ReactTestInstance) => Object.assign({}, ...[n.props.style].flat(3).filter(Boolean)) as Record<string, number & string>;
  /** The panels of the picture of a layout, by its place on the page. */
  const panels = (i: number) => views('layout-page-picture')[i].findAll(n => (n.type as unknown) === 'View' && n.props.testID === 'layout-panel').map(style);
  return {tree, views, style, panels, picked};
}

afterAll(() => {
  const size = {width: 750, height: 1334, scale: 2, fontScale: 2};
  act(() => Dimensions.set({window: size, screen: size}));
});

describe('the Layout page', () => {
  it.each([[[1024, 1365]], [[1365, 1024]]] as const)('shows the set of the note\'s shape in a window of %s, in order, each with its name', window => {
    for (const [page, set] of [[UPRIGHT, UPRIGHT_LAYOUTS], [LANDSCAPE, LANDSCAPE_LAYOUTS]] as const) {
      const {views} = render({page, window: [...window]});
      expect(views('layout-frame').map(v => v.props.accessibilityLabel)).toEqual(set.map(l => l.label));
    }
  });

  it('marks the layout in use with a black frame and says so, and a tap picks a layout', () => {
    const {views, style, picked} = render({chosen: UPRIGHT_LAYOUTS[3].id});
    const frames = views('layout-frame');
    expect(frames.map(f => style(f).borderColor)).toEqual(UPRIGHT_LAYOUTS.map((_l, i) => (i === 3 ? '#000000' : '#ffffff')));
    expect(frames.map(f => f.props.accessibilityState.selected)).toEqual(UPRIGHT_LAYOUTS.map((_l, i) => i === 3));
    // Nothing moves with the mark: every picture has the same frame.
    expect(new Set(frames.map(f => style(f).borderWidth))).toEqual(new Set([FRAME]));
    act(() => frames[5].props.onClick());
    expect(picked).toEqual([UPRIGHT_LAYOUTS[5].id]);
  });

  it('draws the panels where the margins and gaps put them on the note page, in its shape', () => {
    for (const [margins, gaps, page] of [[sameMargins(120), sameGaps(48), UPRIGHT], [{top: 90, left: 400, bottom: 300, right: 60}, {sideBySide: 24, stacked: 96}, UPRIGHT], [sameMargins(0), sameGaps(12), LANDSCAPE]] as const) {
      const {views, style, panels} = render({margins, gaps, page});
      const set = page === UPRIGHT ? UPRIGHT_LAYOUTS : LANDSCAPE_LAYOUTS;
      const picture = style(views('layout-page-picture')[0]);
      expect(picture.width / picture.height).toBeCloseTo(page.width / page.height, 1);
      const scale = picture.width / page.width;
      set.forEach((l, i) => {
        const drawn = panels(i);
        const meant = layoutPanels(page, margins, gaps, l.id);
        expect(drawn).toHaveLength(meant.length);
        drawn.forEach((d, k) => {
          // The border lies on the panel's edge, half to each side, inside the page's outline of 1.
          const half = d.borderWidth / 2;
          expect(d.left + 1 + half).toBeCloseTo(meant[k].left * scale, 5);
          expect(d.top + 1 + half).toBeCloseTo(meant[k].top * scale, 5);
          expect(d.width - d.borderWidth).toBeCloseTo((meant[k].right - meant[k].left) * scale, 5);
          expect(d.height - d.borderWidth).toBeCloseTo((meant[k].bottom - meant[k].top) * scale, 5);
        });
      });
    }
  });

  it('draws the border in its width and colour, at least one pixel of the screen wide', () => {
    const thin = render({units: 576, penColor: 157}).panels(0)[0];
    expect([thin.borderWidth, thin.borderColor]).toEqual([1 / PixelRatio.get(), '#9d9d9d']);
    const wide = render({units: 96 * 40, penColor: 201});
    const picture = wide.style(wide.views('layout-page-picture')[0]);
    expect(wide.panels(0)[0].borderWidth).toBeCloseTo((40 * picture.width) / UPRIGHT.width, 5);
    expect(wide.panels(0)[0].borderColor).toBe('#c9c9c9');
    expect(render().tree.root.findAllByType(View).length).toBeLessThan(450);
  });
});
