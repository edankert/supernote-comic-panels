/**
 * TASK-0165, two faults the review of 2026-12-29 found: a border that a later white mark touches showed too dark in a
 * selected panel, and where borders of two colours meet, the one planned first could lie on top. Painted pixels of the
 * picture as the main page stacks it, with made-up lines.
 * @format
 */
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import type {PlannedLine} from '../src/edits';
import type {Point, Rect} from '../src/geometry';
import {MainPagePicture} from '../src/MainPagePicture';
import {PlannedLinesView} from '../src/PlannedLines';
import {PEN_COLOUR_ON_SCREEN} from '../src/plan';
import {DENSITY, paintScreen} from '../testing/screenPixels';

const SIZE = {width: 700, height: 900};
const SHOWN = {width: 350, height: 450};
const SCALE = SHOWN.width / SIZE.width;
/** The whole page selected, so every pixel lies under the grey. */
const ALL: Rect[] = [{left: 0, top: 0, right: 700, bottom: 900}];
const DARK = 157;

const line = (a: Point, b: Point, penColor: number, white = false, widthPx = 20): PlannedLine => ({a, b, widthPx, units: widthPx * 100, penColor, white});
const at = (x: number, y: number): Point => ({x, y});

/** The greys at page points, of the lines shown over a white page with `shades` selected. */
function painted(lines: PlannedLine[], points: Point[], shades: Rect[] = ALL): number[] {
  const view = (part: 'under' | 'over') => (scale: number) => <PlannedLinesView part={part} lines={lines} scale={scale} />;
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(
      <MainPagePicture page={SIZE} pictureUri="file://page.png" shades={shades} outlines={[]} onTap={() => {}} onPictureShown={() => {}} renderUnder={view('under')} renderOver={view('over')} />,
    );
  });
  const area = tree.root.find(n => (n.type as unknown) === 'View' && n.props.testID === 'main-picture-area');
  act(() => area.props.onLayout({nativeEvent: {layout: SHOWN}}));
  const root = (tree.toJSON() as unknown as {children: Parameters<typeof paintScreen>[0][]}).children[0];
  const screen = paintScreen(root, SHOWN, () => 255);
  const out = points.map(p => Math.round(screen.grey[Math.floor(p.y * SCALE * DENSITY) * screen.width + Math.floor(p.x * SCALE * DENSITY)]));
  act(() => tree.unmount());
  return out;
}

const grey = 0x9d;
const [shadeOnWhite] = painted([], [at(350, 450)]);

it('the dark grey of the screen is the one these tests read', () => {
  expect(PEN_COLOUR_ON_SCREEN[grey]).toBe('#9d9d9d');
});

it.each([
  ['level', at(100, 300), at(600, 300), at(350, 250), at(350, 350), at(200, 300), at(500, 300)],
  ['upright', at(300, 100), at(300, 800), at(250, 450), at(350, 450), at(300, 200), at(300, 700)],
  ['slanted', at(100, 200), at(500, 600), at(250, 450), at(350, 350), at(200, 300), at(400, 500)],
])('a %s border that a later white mark crosses keeps its grey beside the mark, and the mark still covers it', (_kind, a, b, from, to, before, after) => {
  const lines = [line(a, b, grey), line(from, to, 0, true, 30)];
  const middle = at((from.x + to.x) / 2, (from.y + to.y) / 2);
  expect(painted(lines, [before, after, middle])).toEqual([DARK, DARK, shadeOnWhite]);
});

it('a border with a white mark along one side keeps the rest of its width', () => {
  const lines = [line(at(100, 300), at(600, 300), grey), line(at(100, 318), at(600, 318), 0, true, 16)];
  expect(painted(lines, [at(350, 295), at(350, 308)])).toEqual([DARK, shadeOnWhite]);
});

it.each([
  ['black', 'dark grey', 0, grey, DARK],
  ['dark grey', 'black', grey, 0, 0],
])('where a %s border meets a %s one planned later that a white mark crosses, the later one lies on top', (_a, _b, first, second, seen) => {
  const lines = [line(at(100, 300), at(600, 300), first), line(at(350, 100), at(350, 500), second), line(at(300, 150), at(400, 150), 0, true)];
  expect(painted(lines, [at(350, 300)])).toEqual([seen]);
});

it('a plan of 200 borders that white marks cross paints one short piece or two for each', () => {
  const lines = Array.from({length: 200}, (_x, i) => line(at(50, 20 + 4 * i), at(650, 20 + 4 * i), grey, false, 2));
  lines.push(...Array.from({length: 200}, (_x, i) => line(at(200 + i, 0), at(200 + i, 900), 0, true, 4)));
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<PlannedLinesView part="over" lines={lines} scale={0.5} />);
  });
  const pieces = tree.root.findAll(n => (n.type as unknown) === 'View' && n.props.testID === 'planned-black-over');
  expect(pieces.length).toBe(400);
});
