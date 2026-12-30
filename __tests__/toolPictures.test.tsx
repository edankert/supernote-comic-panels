/**
 * TASK-0171: the icons of the toolbar and the arrow of Page set-up are pictures made from the shapes the owner chose
 * (docs/reference/assets/2026-12-29-toolbar-icons-drawing-2.json) by scripts/make-icons.js, and a grey button is plain grey.
 * @format
 */
import {createHash} from 'crypto';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import React from 'react';
import {Image, Pressable} from 'react-native';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import shapes from '../docs/reference/assets/2026-12-29-toolbar-icons-drawing-2.json';
import {TOOL_GROUPS, ToolBar, type ToolState} from '../src/ToolBar';
import {OFF_GREY, OFF_GREY_AREA, picturesFor} from '../src/toolPictures';
import type {ToolName} from '../src/toolIcons';
import {readPng} from '../testing/png';

const ROOT = join(__dirname, '..');
const DIR = join(ROOT, 'assets', 'icons');
const names = TOOL_GROUPS.flat().filter((n): n is ToolName => n !== null);
/** Pixels to a unit, the number in the file name, and the pixel sizes of an icon and of the arrow. */
const SETS = [
  {ratio: 1.875, dpi: 300, icon: 77, arrow: 34},
  {ratio: 1.4125, dpi: 226, icon: 58, arrow: 26},
];

const png = (name: string, dpi: number) => readPng(join(DIR, name.toLowerCase() + '_' + dpi + '.png'));

/** The box around what is painted, in pixels. */
function painted({width, height, alpha}: ReturnType<typeof readPng>) {
  let left = width, top = height, right = 0, bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha(x, y) > 127) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = Math.max(bottom, y + 1);
      }
    }
  }
  return {left, top, right, bottom};
}

describe('the pictures of the icons (TASK-0171)', () => {
  it('were made from the shapes as they are now', () => {
    const now = createHash('sha256').update(readFileSync(join(ROOT, 'docs/reference/assets/2026-12-29-toolbar-icons-drawing-2.json'))).digest('hex');
    expect(JSON.parse(readFileSync(join(DIR, 'made-from.json'), 'utf8')).sha256).toBe(now);
    expect(Object.keys(shapes.icons).sort()).toEqual([...names].sort());
  });

  it.each(SETS)('at $ratio there are all 13, the arrow and the grey areas, black on nothing, in their size', ({dpi, icon, arrow}) => {
    const all = [...names.map(n => [n, icon] as const), ['selectAll_grey', icon] as const, ['arrow', arrow] as const];
    const seen = new Set<string>();
    for (const [name, size] of all) {
      expect([name, existsSync(join(DIR, name.toLowerCase() + '_' + dpi + '.png'))]).toEqual([name, true]);
      const p = png(name, dpi);
      expect([name, p.width, p.height]).toEqual([name, size, size]);
      expect([name, p.onlyBlack]).toEqual([name, true]);
      const box = painted(p);
      expect([name, box.right - box.left > size / 2, box.bottom - box.top > size / 2]).toEqual([name, true, true]);
      // A corner of the square is left clear: the ground is see-through.
      expect([name, p.alpha(0, 0)]).toEqual([name, 0]);
      seen.add(p.pixels.toString('base64'));
    }
    expect(seen.size).toBe(all.length);
  });

  it.each(SETS)('at $ratio the arrow lies in the middle of its square, to 1 unit, and is at least as large as +', ({ratio, dpi, arrow}) => {
    const box = painted(png('arrow', dpi));
    expect(Math.abs((box.left + box.right) / 2 - arrow / 2)).toBeLessThanOrEqual(ratio);
    expect(Math.abs((box.top + box.bottom) / 2 - arrow / 2)).toBeLessThanOrEqual(ratio);
    expect((box.right - box.left) / ratio).toBeGreaterThanOrEqual(13);
    expect((box.bottom - box.top) / ratio).toBeGreaterThanOrEqual(13);
  });

  it.each(SETS)('at $ratio Deselect all is cut through beside its stroke', ({ratio, dpi}) => {
    // The left side of the right panel is cut at unit (23.5, 14), beside the stroke, and whole at (23.5, 30).
    const at = (x: number, y: number) => png('deselectAll', dpi).alpha(Math.floor(x * ratio), Math.floor(y * ratio));
    expect(at(23.5, 14)).toBe(0);
    expect(at(23.5, 30)).toBeGreaterThan(127);
    expect(at(20.5, 20.5)).toBeGreaterThan(127);
  });

  it('the pictures are chosen by the pixels to a unit of the screen, and are then as many pixels as the screen paints', () => {
    for (const {ratio, dpi, icon, arrow} of SETS) {
      const set = picturesFor(ratio);
      expect((set.icons.grid as unknown as {testUri: string}).testUri).toContain('grid_' + dpi + '.png');
      expect([set.iconSize * ratio, set.arrowSize * ratio]).toEqual([expect.closeTo(icon, 5), expect.closeTo(arrow, 5)]);
    }
  });
});

describe('the toolbar shows the pictures', () => {
  const show = (state: Partial<ToolState>): ReactTestRenderer => {
    const tools = Object.fromEntries(names.map(n => [n, {on: true, onPress: () => {}, ...state}])) as Record<ToolName, ToolState>;
    let tree!: ReactTestRenderer;
    act(() => {
      tree = create(<ToolBar tools={tools} />);
    });
    return tree;
  };
  const flat = (s: unknown): Record<string, unknown> => Object.assign({}, ...[s].flat(3).filter(Boolean));
  const images = (tree: ReactTestRenderer, id: string) => tree.root.findAllByType(Image).filter(i => i.props.testID === id);
  const frames = (tree: ReactTestRenderer) => tree.root.findAllByType(Pressable).map(p => flat(p.props.style));

  it.each([
    [{on: true}, '#000000', '#c8c8c8', '#000000', '#ffffff'],
    [{on: true, chosen: true}, '#ffffff', '#c8c8c8', '#000000', '#000000'],
    [{on: false}, OFF_GREY, OFF_GREY_AREA, OFF_GREY, '#ffffff'],
    [{on: false, chosen: true}, '#ffffff', OFF_GREY_AREA, OFF_GREY, OFF_GREY],
  ])('as %j: the ink, the grey area, the frame and the ground are plain colours, nothing see-through', (state, ink, area, border, ground) => {
    const tree = show(state);
    const inks = images(tree, 'icon-picture');
    expect(inks).toHaveLength(13);
    expect(new Set(inks.map(i => flat(i.props.style).tintColor))).toEqual(new Set([ink]));
    expect(inks.map(i => i.props.fadeDuration)).toEqual(Array(13).fill(0));
    expect(images(tree, 'icon-grey').map(i => flat(i.props.style).tintColor)).toEqual([area]);
    expect(new Set(frames(tree).map(f => [f.borderColor, f.backgroundColor, f.opacity].join()))).toEqual(new Set([[border, ground, undefined].join()]));
  });
});

describe('every other grey view is made paler as one picture', () => {
  it.each(['App.tsx', 'src/Tools.tsx', 'src/NumberField.tsx', 'src/MainLayout.tsx', 'src/LayerPage.tsx', 'src/TemplatesPages.tsx'])('%s', file => {
    const source = readFileSync(join(ROOT, file), 'utf8');
    const off = source.match(/styles\.off\b/g)!.length;
    expect(source.match(/needsOffscreenAlphaCompositing/g)?.length ?? 0).toBe(off);
  });
});
