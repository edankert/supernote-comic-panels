/**
 * The pages "Templates" and "New Template" (TASK-0122), with a stand-in device.
 * @format
 */

import 'react-native';
import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Image, Pressable, Text, TextInput} from 'react-native';
import {
  NAME_CHARACTER_LEFT_OUT,
  NO_PICTURE_TICKED_MESSAGE,
  NO_TEMPLATES_MESSAGE,
  PANELS_IN_TEMPLATE_MESSAGE,
  START_AGAIN_TEMPLATE_MESSAGE,
  TEMPLATES_HINT_MESSAGE,
} from '../src/plan';
import {bandHeight} from '../src/Look';
import type {SaveTicks} from '../src/savePicture';
import type {TemplateReport} from '../src/template';
import type {TemplateFile} from '../src/templates-run';
import {TemplatesPages, type TemplatesDevice} from '../src/TemplatesPages';

const file = (name: string): TemplateFile => ({path: '/storage/emulated/0/MyStyle/Comic Panels/' + name + '.png', name, modified: 1});
const report = (over: Partial<TemplateReport> = {}): TemplateReport => ({outcome: 'done', name: 'Template 1', saved: true, page: 'none', failedStep: null, ...over});

function standIn(files: TemplateFile[] = []) {
  const calls: unknown[][] = [];
  const device: TemplatesDevice = {
    list: async () => {
      calls.push(['list']);
      return [...files];
    },
    remove: async paths => {
      calls.push(['remove', paths]);
      return {outcome: 'done', failed: []};
    },
    rename: async (path, name) => {
      calls.push(['rename', path, name]);
      return {outcome: 'done', name};
    },
    add: async path => {
      calls.push(['add', path]);
      return {outcome: 'added', page: 3};
    },
    make: async (name: string, ticks: SaveTicks, preview: boolean) => {
      calls.push(['make', name, ticks, preview]);
      return preview ? report({saved: false, picture: '/plugin/template.png'}) : report({name});
    },
  };
  return {calls, device};
}

let tree: renderer.ReactTestRenderer;
const added: number[] = [];
let backed = 0;
const settle = () => act(async () => {
  await new Promise(resolve => setTimeout(resolve, 0));
});
const mount = async (device: TemplatesDevice, props: {startsAgain?: boolean; panelsInTemplate?: boolean} = {}) => {
  act(() => {
    tree = renderer.create(
      <TemplatesPages
        device={device}
        layers={[{layerId: 1, name: 'Sketch'}, {layerId: 0, name: 'Main Layer'}]}
        startsAgain={props.startsAgain ?? false}
        panelsInTemplate={props.panelsInTemplate ?? false}
        onBack={() => backed++}
        onPageAdded={page => added.push(page)}
      />,
    );
  });
  await settle();
};
afterEach(() => act(() => tree.unmount()));

const find = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label);
const press = async (label: string) => {
  const p = find(label)!;
  expect(p.props.disabled).toBeFalsy();
  act(() => {
    p.props.onPress();
  });
  await settle();
};
const hold = async (label: string) => {
  act(() => {
    find(label)!.props.onLongPress();
  });
  await settle();
};
const texts = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat().join('')).join('\n');
const type = async (label: string, text: string) => {
  act(() => {
    tree.root.findAllByType(TextInput).find(t => t.props.accessibilityLabel === label)!.props.onChangeText(text);
  });
  await settle();
};
const makes = (calls: unknown[][]) => calls.filter(c => c[0] === 'make');

describe('the page Templates', () => {
  it('has a band one line high, on "New Template" too (TASK-0170)', async () => {
    await mount(standIn().device);
    const heights = () => tree.root.findAll(n => n.props.testID === 'status-band' && typeof n.type === 'string').map(n => Object.assign({}, ...[n.props.style].flat().filter(Boolean)).minHeight);
    expect(heights()).toEqual([bandHeight(1)]);
    await press('New');
    expect(heights()).toEqual([bandHeight(1)]);
  });

  it('shows New first, then the saved templates in the order given', async () => {
    const {device} = standIn([file('B'), file('A')]);
    await mount(device);
    const labels = tree.root.findAllByType(Pressable).map(p => p.props.accessibilityLabel);
    expect(labels.filter(l => ['New', 'B', 'A'].includes(l))).toEqual(['New', 'B', 'A']);
    expect(texts()).toContain(TEMPLATES_HINT_MESSAGE);
    expect(tree.root.findAllByType(Image).map(i => i.props.source.uri)).toEqual(['file:///storage/emulated/0/MyStyle/Comic%20Panels/B.png', 'file:///storage/emulated/0/MyStyle/Comic%20Panels/A.png']);
  });

  it('says how to start with none saved', async () => {
    await mount(standIn().device);
    expect(texts()).toContain(NO_TEMPLATES_MESSAGE);
  });

  it('shows one screen of tiles at a time, with Next and Previous', async () => {
    const files = Array.from({length: 40}, (_, i) => file('T' + i));
    await mount(standIn(files).device);
    const shown = () => tree.root.findAllByType(Image).length;
    const first = shown();
    expect(first).toBeLessThan(20);
    expect(find('T39')).toBeUndefined();
    await press('Next');
    expect(find('New')).toBeUndefined();
    expect(shown()).toBeLessThan(21);
    await press('Previous');
    expect(shown()).toBe(first);
  });

  it('adds a page on a tap and tells the working page', async () => {
    const {calls, device} = standIn([file('A')]);
    added.length = 0;
    await mount(device);
    await press('A');
    expect(calls).toContainEqual(['add', file('A').path]);
    expect(added).toEqual([3]);
    expect(texts()).toContain('Page 3 was added with the template "A". This page stays open.');
  });

  it('says so when the page could not be added', async () => {
    const {device} = standIn([file('A')]);
    device.add = async () => ({outcome: 'failed'});
    added.length = 0;
    await mount(device);
    await press('A');
    expect(texts()).toContain('The Supernote did not add the page.');
    expect(added).toEqual([]);
  });

  it('holding a tile ticks it; a tap then ticks and does not add; Delete removes the ticked', async () => {
    const {calls, device} = standIn([file('A'), file('B')]);
    await mount(device);
    await hold('A');
    expect(find('Rename')!.props.disabled).toBeFalsy();
    expect(find('New')!.props.disabled).toBe(true);
    await press('B');
    expect(find('Rename')!.props.disabled).toBe(true);
    await press('Delete');
    expect(calls).toContainEqual(['remove', [file('A').path, file('B').path]]);
    expect(calls.some(c => c[0] === 'add')).toBe(false);
  });

  it('Select All ticks every saved template and Cancel leaves ticking', async () => {
    const {device} = standIn([file('A'), file('B')]);
    await mount(device);
    await hold('A');
    await press('Select All');
    expect(texts()).toContain('2 templates ticked.');
    await press('Cancel');
    expect(find('Delete')).toBeUndefined();
  });

  it('says which could not be deleted', async () => {
    const {device} = standIn([file('A')]);
    device.remove = async () => ({outcome: 'done', failed: ['A']});
    await mount(device);
    await hold('A');
    await press('Delete');
    expect(texts()).toContain('"A" could not be deleted.');
  });

  it('renames the one ticked, taking out what a file name cannot hold', async () => {
    const {calls, device} = standIn([file('A')]);
    await mount(device);
    await hold('A');
    await press('Rename');
    await type('Rename the template', 'My/grid');
    expect(texts()).toContain(NAME_CHARACTER_LEFT_OUT);
    await press('OK');
    expect(calls).toContainEqual(['rename', file('A').path, 'Mygrid']);
  });
});

describe('the page New Template', () => {
  const nameBox = () => tree.root.findAllByType(TextInput)[0];

  it('starts on a free name, the page template and the panels ticked, and shows the picture', async () => {
    const {calls, device} = standIn([file('Template 1')]);
    await mount(device);
    await press('New');
    expect(nameBox().props.value).toBe('Template 2');
    expect(makes(calls)).toEqual([['make', 'Template 2', {template: true, panels: true, layers: []}, true]]);
    expect(tree.root.findAllByType(Image).map(i => i.props.source.uri)).toEqual([expect.stringMatching(/^file:\/\/\/plugin\/template\.png\?/)]);
    expect(find('Save')!.props.disabled).toBeFalsy();
  });

  it('makes the picture again for a tick, and saves with exactly the ticks shown', async () => {
    const {calls, device} = standIn();
    await mount(device);
    await press('New');
    await press('Panels');
    await press('Sketch');
    await press('Save');
    expect(makes(calls).pop()).toEqual(['make', 'Template 1', {template: true, panels: false, layers: [1]}, false]);
    expect(texts()).toContain('The template "Template 1" is saved in MyStyle/Comic Panels.');
    expect(find('New')).toBeDefined();
  });

  it('greys Save with an empty name and with nothing ticked', async () => {
    const {device} = standIn();
    await mount(device);
    await press('New');
    await type('Name', '   ');
    expect(find('Save')!.props.disabled).toBe(true);
    await type('Name', 'x');
    await press("The page's template");
    await press('Panels');
    expect(find('Save')!.props.disabled).toBe(true);
    expect(texts()).toContain(NO_PICTURE_TICKED_MESSAGE);
  });

  it('takes a character a file name cannot hold out while typing, and says so', async () => {
    const {device} = standIn();
    await mount(device);
    await press('New');
    await type('Name', 'a:b');
    expect(nameBox().props.value).toBe('ab');
    expect(texts()).toContain(NAME_CHARACTER_LEFT_OUT);
  });

  it('starts without the page template after a Start again, and says why', async () => {
    const {calls, device} = standIn();
    await mount(device, {startsAgain: true});
    await press('New');
    expect(makes(calls)[0][2]).toEqual({template: false, panels: true, layers: []});
    expect(texts()).toContain(START_AGAIN_TEMPLATE_MESSAGE);
  });

  it('says that the panels stay when the page template already draws panels and the tick is off', async () => {
    await mount(standIn().device, {panelsInTemplate: true});
    await press('New');
    expect(texts()).not.toContain(PANELS_IN_TEMPLATE_MESSAGE);
    await press('Panels');
    expect(texts()).toContain(PANELS_IN_TEMPLATE_MESSAGE);
  });

  it('keeps the page open and says why when the save fails', async () => {
    const {device} = standIn();
    const make = device.make;
    device.make = async (name, ticks, preview) => (preview ? make(name, ticks, preview) : report({outcome: 'not-kept', saved: false, failedStep: 'copyFile to MyStyle'}));
    await mount(device);
    await press('New');
    await press('Save');
    expect(texts()).toContain('The template was not saved');
    expect(find('Save')).toBeDefined();
  });

  it('Cancel goes back to the tiles without saving', async () => {
    const {calls, device} = standIn();
    await mount(device);
    await press('New');
    await press('Cancel');
    expect(find('New')).toBeDefined();
    expect(makes(calls).every(c => c[3] === true)).toBe(true);
  });
});
