/** TASK-0035: where the main page's two columns go, and the log line with the window and picture sizes. */
import React from 'react';
import {Text} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {MAIN_COLUMN_GAP, MAIN_EDGE, SETTINGS_WIDTH, SettingsColumn, SideRow, mainColumns} from '../src/MainLayout';
import {fitSize} from '../src/geometry';
import {mainPageSizeLine} from '../src/plan';

describe('the main page layout', () => {
  it('on the A5 X2 window of 1024 units puts the picture from 30 to 646 and the settings from 662 to 994 (TASK-0097)', () => {
    expect(mainColumns(1024)).toEqual({picture: {left: 30, width: 616}, settings: {left: 662, width: 332}});
  });

  it('keeps the settings column 332 wide and gives the picture what is left, on any width', () => {
    for (const width of [800, 1024, 1404]) {
      const {picture, settings} = mainColumns(width);
      expect(settings.width).toBe(SETTINGS_WIDTH);
      expect(picture.left).toBe(MAIN_EDGE);
      expect(settings.left).toBe(picture.left + picture.width + MAIN_COLUMN_GAP);
      expect(settings.left + settings.width + MAIN_EDGE).toBe(width);
    }
    expect(mainColumns(100).picture.width).toBe(0);
  });

  it('fits a 3 by 4 page into the picture column at 616 x 821', () => {
    const shown = fitSize({width: 1920, height: 2560}, {width: 616, height: 868});
    expect(shown.width).toBe(616);
    expect(Math.round(shown.height)).toBe(821);
  });
});

describe('the log line of the window size', () => {
  it('gives the window and the picture in whole screen units, with the CPTIME prefix', () => {
    expect(mainPageSizeLine({width: 1024, height: 1365}, {width: 616, height: 821.33})).toBe('CPTIME main page: window 1024x1365, picture 616x821');
  });
});

describe('the settings column', () => {
  it('gives its rows less space between them when they are taller than the room it has, and the usual space when they fit', () => {
    let view!: TestRenderer.ReactTestRenderer;
    act(() => {
      view = TestRenderer.create(
        <SettingsColumn>
          <SideRow name="Layer">
            <Text>Panels</Text>
          </SideRow>
        </SettingsColumn>,
      );
    });
    const host = (id: string) => view.root.findAll(n => n.props.testID === id && typeof n.type === 'string')[0];
    const [column, inner] = view.root.findAll(n => typeof n.type === 'string' && typeof n.props.onLayout === 'function');
    expect(column).toBe(host('settings-column'));
    const padding = () => (Object.assign({}, ...[host('side-row').props.style].flat()) as {paddingVertical: number}).paddingVertical;
    const layout = (target: TestRenderer.ReactTestInstance, height: number) =>
      act(() => target.props.onLayout({nativeEvent: {layout: {width: 332, height}}}));
    expect(padding()).toBe(10);
    layout(column, 1000);
    layout(inner, 776);
    expect(padding()).toBe(10);
    // A lower window: the rows need 776 and the column has 700.
    layout(column, 700);
    expect(padding()).toBe(4);
    // It still asks for its usual height, so the space it is in can give it back.
    expect((Object.assign({}, inner.props.style) as {minHeight?: number}).minHeight).toBe(776);
    // The smaller height the tighter rows measure does not count; the column stays tight until it has room again.
    layout(inner, 720);
    expect(padding()).toBe(4);
    layout(column, 900);
    expect(padding()).toBe(10);
    act(() => view.unmount());
  });
});
