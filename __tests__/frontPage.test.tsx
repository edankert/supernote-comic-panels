/**
 * TASK-0154: templates and messages on the front page.
 * @format
 */

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {LAYER_ON_TOP_SENTENCE, LAYER_STAYS_SENTENCE, layerPlaceSentence, whiteWork, type PageItem} from '../src/drawWhite';
import {DEFAULT_GAPS, DEFAULT_MARGINS} from '../src/layouts';
import {SETTING_DROP_WIDTH} from '../src/MainLayout';
import {DEFAULT_BORDER_COLOUR, DEFAULT_BORDER_WIDTH} from '../src/plan';
import {PageSetUp} from '../src/PageSetUp';
import {PanelsRow} from '../src/PanelsRow';
import {bandRefusal, LINES_ONLY_MESSAGE} from '../src/template';

const own = {numInPage: 1, layerNum: 1, userData: 'cp1|aaaaaa|b1', type: 700, geometry: {type: 'straightLine', points: [{x: 131, y: 60}, {x: 1789, y: 60}], penColor: 0, penWidth: 576}};
const stroke = {numInPage: 2, layerNum: 2, type: 0};

describe('what the row "Draw on layer" says about the layer', () => {
  const items = [own, stroke] as unknown as PageItem[];
  const request = {panels: [], userBorders: [], lay: true};

  it('a layer with only this plugin\'s lines, an empty one and a new one go on top; one with a drawing stays', () => {
    expect([1, 3, null].map(id => layerPlaceSentence(items, id))).toEqual(Array(3).fill(LAYER_ON_TOP_SENTENCE));
    expect(layerPlaceSentence(items, 2)).toBe(LAYER_STAYS_SENTENCE);
    expect(LAYER_STAYS_SENTENCE).toContain('drawing is on it');
  });

  it('says what Draw decides: Draw moves a layer only where whiteWork calls it its own', () => {
    for (const id of [1, 2, 3, null]) {
      const moves = whiteWork(request, items, {width: 1920, height: 2560}, id, [], new Set()).ownLayer;
      expect([id, layerPlaceSentence(items, id) === LAYER_ON_TOP_SENTENCE]).toEqual([id, moves]);
    }
  });
});

const render = (el: React.JSX.Element) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(el);
  });
  return tree.root;
};
const style = (n: TestRenderer.ReactTestInstance) => Object.assign({}, ...[n.props.style].flat(5).filter(Boolean)) as Record<string, number>;

describe('the front page rows', () => {
  it('the two buttons "Layer" and "Template" are together as wide as the drop-down of Width', () => {
    const root = render(<PanelsRow value="template" onChange={() => {}} />);
    const box = root.findAll(n => n.props?.testID === 'panels-buttons' && typeof n.type === 'string')[0];
    expect(style(box).width).toBe(SETTING_DROP_WIDTH);
  });

  it('Page set-up has no row Templates', () => {
    const values = {margins: DEFAULT_MARGINS, gaps: DEFAULT_GAPS, width: DEFAULT_BORDER_WIDTH, colour: DEFAULT_BORDER_COLOUR, drawAs: 'lines' as const};
    const nothing = () => {};
    const table = {thisPage: values, newPages: values, onMargins: nothing, onNewMargin: nothing, onNewGap: nothing, onNewWidth: nothing, onNewColour: nothing, onNewDrawAs: nothing, use: {on: false, onPress: nothing}};
    const root = render(
      <PageSetUp table={table} panelLayers="Panels" onPanelLayers={() => {}} drawAs="lines" pageRow={{value: 'update', choices: [], says: null, onPage: nothing}} working={false} onBack={() => {}} />,
    );
    expect(root.findAll(n => n.props?.name === 'Templates')).toHaveLength(0);
  });

  it('the refusal in the band says why, and what to do instead with the row Templates where it now is', () => {
    const blockers = {quotes: 1, unknown: 0};
    expect(bandRefusal(blockers)).toBe('This page cannot be updated: it has a quote or digest text. Save it under Templates instead.');
    expect(bandRefusal({quotes: 0, unknown: 0})).toBe('');
    expect(LINES_ONLY_MESSAGE).toBe('Draw only draws the lines and makes no template.');
  });
});
