/**
 * TASK-0175: the read for the Clear page gets the outline of a partly erased stroke, which has no points; the reads of
 * Draw do not ask for it, so Draw makes the calls it made before.
 */
const mockList = <T,>(values: T[] | null) => ({
  size: jest.fn(async () => {
    if (!values) {
      throw new Error('no list');
    }
    // The library counts an empty list as -1.
    return values.length || -1;
  }),
  getRange: jest.fn(async () => values),
});
let mockElements: unknown[] = [];
jest.mock('sn-plugin-lib', () => ({
  PluginCommAPI: {},
  PluginFileAPI: {getElements: async () => ({success: true, result: mockElements})},
  PluginManager: {},
  PluginNoteAPI: {saveCurrentNote: async () => ({success: true, result: true})},
  FileUtils: {},
}));

import {readPageItems} from '../src/supernote';

const PAGE = {filePath: '/n.note', page: 0, size: {width: 1404, height: 1872}};
const outline = [{x: 10, y: 10}, {x: 50, y: 10}, {x: 50, y: 16}];
const stroke = (num: number, contours: unknown) => ({type: 0, numInPage: num, layerNum: 0, stroke: {penColor: 0, points: mockList([])}, contoursSrc: contours});

it('reads the outline of a stroke with no points only when asked, and a list that cannot be read breaks nothing', async () => {
  const good = mockList([outline]);
  mockElements = [stroke(1, good), stroke(2, mockList(null))];
  const plain = await readPageItems(PAGE, 'x', false);
  expect(good.size).not.toHaveBeenCalled();
  expect(plain.items.map(i => i.erased)).toEqual([undefined, undefined]);
  const asked = await readPageItems(PAGE, 'x', false, true);
  expect(asked.items.map(i => i.erased)).toEqual([[outline], undefined]);
});
