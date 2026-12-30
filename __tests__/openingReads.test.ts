/**
 * The reads of the opening with the note already saved (TASK-0092). sn-plugin-lib is a small stand-in that counts calls:
 * a read told the note was saved makes no save of its own, and the page's elements are listed once for both of their uses.
 * Without the flag every read still saves first, as before.
 */
import {makePagePicture, readLayers, readOwnList, readPageElements, readTemplateMap} from '../src/supernote';

const mockCalls: string[] = [];
/** The files the stand-in deleted, the pictures it was asked to write, and the answers it holds back. */
const mockFiles = {deleted: [] as string[], pictures: [] as string[], held: [] as (() => void)[], hold: false};

jest.mock('sn-plugin-lib', () => ({
  PluginManager: {hasPermission: async () => 1, getPluginDirPath: async () => '/plugin'},
  FileUtils: {
    deleteFile: async (p: string) => {
      mockFiles.deleted.push(p);
      return true;
    },
  },
  PluginNoteAPI: {
    saveCurrentNote: async () => {
      mockCalls.push('saveCurrentNote');
      return {success: true, result: true};
    },
  },
  PluginCommAPI: {},
  PluginFileAPI: {
    getLayers: async () => {
      mockCalls.push('getLayers');
      return {success: true, result: [{layerId: 0, name: 'Main Layer', isVisible: true}]};
    },
    getElements: async () => {
      mockCalls.push('getElements');
      return {
        success: true,
        result: [
          {numInPage: 0, layerNum: 0, userData: null, geometry: {points: [{x: 1, y: 1}, {x: 9, y: 1}], type: 'straightLine', penWidth: 100, penColor: 0}},
          {numInPage: 1, layerNum: 0, userData: 'cp1|k3x9a2|b1', geometry: {points: [{x: 1, y: 5}, {x: 9, y: 5}], type: 'straightLine', penWidth: 100, penColor: 0}},
        ],
      };
    },
    generateNotePng: async (opts: {pngPath: string}) => {
      mockCalls.push('generateNotePng');
      mockFiles.pictures.push(opts.pngPath);
      if (mockFiles.hold) {
        await new Promise<void>(resolve => mockFiles.held.push(resolve));
      }
      return {success: true, result: true};
    },
    getNotePageTemplate: async () => {
      mockCalls.push('getNotePageTemplate');
      return {success: false, error: {message: 'stand-in'}};
    },
  },
}));

const PAGE = {filePath: '/storage/emulated/0/Note/test.note', page: 0, size: {width: 1404, height: 1872}};

beforeEach(() => {
  mockCalls.length = 0;
  Object.assign(mockFiles, {deleted: [], pictures: [], held: [], hold: false});
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the reads of the opening', () => {
  it('told that the note was saved, no read saves it again', async () => {
    await readLayers(PAGE, true);
    await makePagePicture(PAGE, true);
    await readTemplateMap(PAGE, true);
    const {own, list} = await readOwnList(PAGE, true);
    await readPageElements(PAGE, list);
    expect(mockCalls).not.toContain('saveCurrentNote');
    expect(mockCalls.filter(c => c === 'getElements')).toHaveLength(1);
    expect(own.map(el => el.numInPage)).toEqual([1]);
  });

  it('the one list gives the walls the same elements as a list of their own', async () => {
    const {list} = await readOwnList(PAGE, true);
    const fromList = await readPageElements(PAGE, list);
    const own = await readPageElements(PAGE);
    expect(fromList).toEqual(own);
    expect(fromList).toHaveLength(2);
  });

  it('not told, each read saves the note first, as before', async () => {
    await readLayers(PAGE);
    expect(mockCalls).toEqual(['saveCurrentNote', 'getLayers']);
    mockCalls.length = 0;
    await makePagePicture(PAGE);
    expect(mockCalls).toEqual(['saveCurrentNote', 'generateNotePng']);
    mockCalls.length = 0;
    await readOwnList(PAGE);
    expect(mockCalls).toEqual(['saveCurrentNote', 'getElements']);
    mockCalls.length = 0;
    await readTemplateMap(PAGE);
    expect(mockCalls.slice(0, 2)).toEqual(['saveCurrentNote', 'getNotePageTemplate']);
  });
});

describe('the pictures of two quick openings (TASK-0092, review finding 1)', () => {
  const answersHeld = async (n: number) => {
    for (let i = 0; i < 100 && mockFiles.held.length < n; i++) {
      await Promise.resolve();
    }
    expect(mockFiles.held).toHaveLength(n);
  };

  it('the picture of an earlier opening that answers last deletes no picture of the later one, and is not shown', async () => {
    mockFiles.hold = true;
    const first = makePagePicture(PAGE, true);
    await answersHeld(1);
    const second = makePagePicture(PAGE, true);
    await answersHeld(2);
    const [one, two] = mockFiles.pictures;
    expect(one).not.toBe(two);
    // The Supernote answers the later call first.
    mockFiles.held[1]();
    expect(await second).toBe('file://' + two);
    mockFiles.held[0]();
    expect(await first).toBeNull();
    expect(mockFiles.deleted).not.toContain(two);
    expect(mockFiles.deleted).toContain(one);
    // The next opening's picture takes the place of the one shown, which only then goes.
    mockFiles.hold = false;
    const third = await makePagePicture(PAGE, true);
    expect(third).toBe('file://' + mockFiles.pictures[2]);
    expect(mockFiles.deleted).toContain(two);
    expect(mockFiles.deleted).not.toContain(mockFiles.pictures[2]);
  });

  it('answered in order, the earlier picture is dropped as well, and the later one stays', async () => {
    mockFiles.hold = true;
    const first = makePagePicture(PAGE, true);
    await answersHeld(1);
    const second = makePagePicture(PAGE, true);
    await answersHeld(2);
    const [one, two] = mockFiles.pictures;
    mockFiles.held[0]();
    expect(await first).toBeNull();
    mockFiles.held[1]();
    expect(await second).toBe('file://' + two);
    expect(mockFiles.deleted).toContain(one);
    expect(mockFiles.deleted).not.toContain(two);
  });
});
