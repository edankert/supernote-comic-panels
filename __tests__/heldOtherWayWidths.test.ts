/**
 * The widths and boxes the plugin takes from the open page while the tablet is held the other way from the note
 * (TASK-0194). The stand-in gives thickness and box 4/3 larger then, as a Manta did with 1.0.2; points and penWidth stay
 * those of the page.
 */
import {Dimensions} from 'react-native';
import {readPageElements, readPageItems} from '../src/supernote';

let mockBy = 1;
const grow = (v: number) => Math.round(v * mockBy);

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {hasPermission: async () => 1},
  FileUtils: {},
  PluginNoteAPI: {},
  PluginCommAPI: {},
  PluginFileAPI: {
    getElements: async () => ({
      success: true,
      result: [
        {type: 700, numInPage: 0, layerNum: 0, userData: null, thickness: grow(960), geometry: {points: [{x: 100, y: 300}, {x: 900, y: 300}], type: 'straightLine', penWidth: 960, penColor: 0}},
        {type: 0, numInPage: 1, layerNum: 0, userData: null, thickness: grow(600), stroke: {penColor: 254, points: {size: async () => 1, getRange: async () => [{x: 5, y: 5}]}}},
        {type: 0, numInPage: 2, layerNum: 0, userData: null, stroke: {penColor: 0, points: {size: async () => 0, getRange: async () => []}},
          recognizeResult: {up_left_point_x: grow(300), up_left_point_y: grow(600), down_right_point_x: grow(600), down_right_point_y: grow(900)}},
      ],
    }),
  },
}));

beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => {}));
afterEach(() => {
  jest.restoreAllMocks();
});

describe.each<[string, {width: number; height: number}, boolean]>([
  ['an upright note, the tablet upright', {width: 1920, height: 2560}, false],
  ['an upright note, the tablet sideways', {width: 1920, height: 2560}, true],
  ['a landscape note, the tablet sideways', {width: 2560, height: 1920}, false],
  ['a landscape note, the tablet upright', {width: 2560, height: 1920}, true],
])('%s', (_what, size, other) => {
  const page = {filePath: '/storage/emulated/0/Note/test.note', page: 0, size};

  beforeEach(() => {
    const wide = size.width > size.height !== other;
    Dimensions.set({window: {width: wide ? 1365 : 1024, height: wide ? 1024 : 1365, scale: 1, fontScale: 1}});
    mockBy = other ? 4 / 3 : 1;
  });

  it('takes each width as it is on the page', async () => {
    const [line, white] = await readPageElements(page);
    expect(line.widthPx).toBe(10);
    expect((line.el as {thickness?: number}).thickness).toBe(960);
    expect(white.widthPx).toBe(600 / 96);
  });

  it('places an erased stroke by its box on the page', async () => {
    const {items} = await readPageItems(page, 'Reading', false);
    expect(items[2].erased).toEqual([[{x: 300, y: 600}, {x: 600, y: 600}, {x: 600, y: 900}, {x: 300, y: 900}]]);
  });
});
