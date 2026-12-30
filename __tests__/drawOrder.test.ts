/**
 * The page's lines are painted in the order of the Supernote's list, not by their numbers in the page (TASK-0145): after two
 * Draws the second one's items can have lower numbers than the first one's. No Supernote is needed.
 */
import {applyPageStrokes, emptyGrid} from '../src/pixels';
import {readPageElements} from '../src/supernote';

jest.mock('sn-plugin-lib', () => ({PluginManager: {}, FileUtils: {}, PluginNoteAPI: {}, PluginCommAPI: {}, PluginFileAPI: {}}));

const PAGE = {filePath: '/Note/a.note', page: 0, size: {width: 400, height: 400}};
const line = (numInPage: number, penColor: number, penWidth: number) => ({numInPage, layerNum: 1, type: 700, geometry: {type: 'straightLine', penColor, penWidth, points: [{x: 40, y: 200}, {x: 360, y: 200}]}});
let logs: string[] = [];
beforeEach(() => {
  logs = [];
  jest.spyOn(console, 'log').mockImplementation((l: string) => {
    logs.push(l);
  });
});
afterEach(() => jest.restoreAllMocks());

/** True when the walls hold the middle of the line. */
const wallAt = async (list: ReturnType<typeof line>[]) => {
  const read = await readPageElements(PAGE, list);
  const grid = emptyGrid(PAGE.size);
  const {walls} = applyPageStrokes(grid, read.map(r => ({points: r.points!, white: r.white, order: r.order, straight: r.straight, widthPx: r.widthPx, layer: 0})));
  return walls.cells[Math.floor(200 / grid.cell) * grid.cols + Math.floor(200 / grid.cell)] === 1;
};

describe('TASK-0145 lines are painted in the order drawn', () => {
  // A white mark of a second Draw, over a black line of a first one: numbers 16 and 700.
  it('a later white mark with a lower number still covers the line before it', async () => {
    expect(await wallAt([line(700, 0, 576), line(16, 254, 960)])).toBe(false);
    expect(logs.filter(l => l.includes('numbers run against the list'))).toHaveLength(1);
  });

  it('a later line with a lower number still lies on the white mark before it', async () => {
    expect(await wallAt([line(700, 254, 960), line(16, 0, 576)])).toBe(true);
  });

  it('says nothing when the numbers follow the list, and keeps each number for the deletes', async () => {
    const list = [line(3, 0, 576), line(9, 254, 960)];
    const read = await readPageElements(PAGE, list);
    expect(read.map(r => (r.el as {numInPage: number}).numInPage)).toEqual([3, 9]);
    expect(logs.filter(l => l.includes('against the list'))).toEqual([]);
  });
});
