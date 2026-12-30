/**
 * TASK-0142: the row that chooses between a layer and a template says what it is for and what the chosen one does.
 * @format
 */

import React from 'react';
import {Text} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {PANELS_ROW_HEIGHT, PanelsRow} from '../src/PanelsRow';
import {PANELS_ROW} from '../src/plan';
import {DRAW_AS_CHOICES, type DrawAs} from '../src/template';

const texts = (value: DrawAs): string[] => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<PanelsRow value={value} onChange={() => {}} />);
  });
  return tree.root.findAllByType(Text).map(t => String(t.props.children));
};

it('is called "Draw panels in" and its buttons "Layer" and "Template"', () => {
  expect(PANELS_ROW).toBe('Draw panels in');
  expect(DRAW_AS_CHOICES.map(c => c.label)).toEqual(['Layer', 'Template']);
});

it('says under its name what the chosen one does', () => {
  const layer = 'A top layer. Its white gaps hide the drawing underneath.';
  const template = "Part of the page's template. No extra layer, hides nothing.";
  expect(texts('lines')).toEqual(['Draw panels in', layer, 'Layer', 'Template']);
  expect(texts('template')).toEqual(['Draw panels in', template, 'Layer', 'Template']);
});

it('is as high as the other rows under the picture (TASK-0149)', () => {
  expect(PANELS_ROW_HEIGHT).toBe(77);
});
