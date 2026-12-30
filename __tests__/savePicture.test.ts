/**
 * What goes into the picture of a saved template (TASK-0122): the ticks at the start, and which items of the page each
 * tick brings in.
 * @format
 */

import {goesInSave, newTemplateName, nothingTicked, saveBackground, startSaveTicks, typedName, type LeftOut, type SaveTicks} from '../src/savePicture';
import type {TemplateElement} from '../src/template';

const item = (layerNum: number, numInPage: number, extra: Record<string, unknown> = {}) => ({type: 0, layerNum, numInPage, userData: '', ...extra}) as unknown as TemplateElement;
const border = (layerNum: number, numInPage: number, part = 'b1', ends = [{x: 0, y: 0}, {x: 100, y: 0}]) =>
  item(layerNum, numInPage, {type: 700, userData: 'cp1|abc123|' + part, geometry: {points: ends, penColor: part.startsWith('w') ? 254 : 0, penWidth: 576}});
const NONE: LeftOut = {lines: [], nums: new Set()};

const PAGE = [border(1, 0), item(1, 1), border(2, 2, 'w1'), item(0, 3), item(2, 4)];
const goes = (ticks: SaveTicks, leftOut: LeftOut = NONE) => PAGE.filter(el => goesInSave(el, ticks, leftOut)).map(el => el.numInPage);

describe('the ticks of a new template (TASK-0122)', () => {
  it('start on the page template and the panels, and no layer', () => {
    expect(startSaveTicks(false)).toEqual({template: true, panels: true, layers: []});
  });

  it('start without the page template after a Start again', () => {
    expect(startSaveTicks(true)).toEqual({template: false, panels: true, layers: []});
  });

  it('give the panels of this plugin on every layer and nothing of the user with the start ticks', () => {
    expect(goes(startSaveTicks(false))).toEqual([0, 2]);
    expect(saveBackground(startSaveTicks(false))).toBe('page');
  });

  it('give the background only without the panels', () => {
    const ticks = {template: true, panels: false, layers: []};
    expect(goes(ticks)).toEqual([]);
    expect(saveBackground(ticks)).toBe('page');
  });

  it('add the user items of a ticked layer, with and without the panels', () => {
    expect(goes({template: true, panels: true, layers: [1]})).toEqual([0, 1, 2]);
    expect(goes({template: true, panels: false, layers: [1]})).toEqual([1]);
    expect(goes({template: true, panels: false, layers: [0, 2]})).toEqual([3, 4]);
  });

  it('give a white background without the page template', () => {
    expect(saveBackground({template: false, panels: true, layers: []})).toBe('white');
  });

  it('leave out a panel line that is planned to be taken away, found by its tag and ends', () => {
    const taken = {tag: 'cp1|abc123|b1', a: {x: 100, y: 0}, b: {x: 0, y: 0}};
    expect(goes(startSaveTicks(false), {lines: [taken], nums: new Set()})).toEqual([2]);
  });

  it('leave out an item a planned clear removes, but never a panel line', () => {
    expect(goes({template: true, panels: true, layers: [0, 1, 2]}, {lines: [], nums: new Set([1, 3])})).toEqual([0, 2, 4]);
    expect(goes(startSaveTicks(false), {lines: [], nums: new Set([0])})).toEqual([0, 2]);
  });

  it('know when nothing at all is ticked', () => {
    expect(nothingTicked({template: false, panels: false, layers: []})).toBe(true);
    expect(nothingTicked({template: true, panels: false, layers: []})).toBe(false);
    expect(nothingTicked({template: false, panels: false, layers: [0]})).toBe(false);
  });
});

describe('the name of a new template (TASK-0122)', () => {
  it('starts on the first "Template" number no file has, whatever its capitals', () => {
    expect(newTemplateName([])).toBe('Template 1');
    expect(newTemplateName(['template 1.png', 'Template 2.png'])).toBe('Template 3');
  });

  it('loses a character a file name cannot hold while it is typed', () => {
    expect(typedName('My page')).toEqual({name: 'My page', removed: false});
    expect(typedName('a/b:c?"<d>|*\\e')).toEqual({name: 'abcde', removed: true});
    expect(typedName('tab\there')).toEqual({name: 'tabhere', removed: true});
  });
});
