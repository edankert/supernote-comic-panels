/**
 * The .sticker file the plugin writes from the saved note, and the comparison of the copies with their originals
 * (TASK-0151). Every byte here is made up in testing/stickerNote.ts.
 * @format
 */
import {blankPicture, boxFitsInk, copiesDiffer, inkOf, lookAtRecord, objectLines, packedPixels, readPageOfNote, recordsOf, stickerOfLayer, LAYER_AT, type PageOfNote} from '../src/sticker-file';
import {note, picture, reader, record, SIZE, type Mark, type Page} from '../testing/stickerNote';

const INK = picture(SIZE, 0x61);
const made = async (page: Page) => {
  const file = reader(note([page]));
  return {file, page: await readPageOfNote(file, 0)};
};
/** Three strokes of layer 1, one piece among them, with a hidden original and an eraser stroke. */
const DRAWING: Page = {
  records: [
    record({num: 0, layer: 1}),
    record({num: 9, layer: 1, hidden: true}),
    record({num: 1, layer: 1, original: 9}),
    record({num: 8, layer: 1, penType: 3, color: 255, code: 601}),
    record({num: 2, layer: 1}),
    record({num: 3, layer: 2}),
  ],
  pictures: {LAYER1: INK, LAYER2: INK},
};
const ITEMS = [0, 1, 2].map(numInPage => ({type: 0, numInPage}));

/** The records and the picture inside a .sticker file. */
function opened(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const block = (at: number) => bytes.subarray(at + 4, at + 4 + view.getUint32(at, true));
  const footer = String.fromCharCode(...block(view.getUint32(bytes.length - 4, true)));
  const at = (name: string) => Number(new RegExp('<' + name + ':(\\d+)>').exec(footer)![1]);
  return {records: recordsOf(block(at('STICKERTRAILS'))), picture: block(at('STICKERBITMAP'))};
}

const sticker = async (keep: number[], items = ITEMS, page = DRAWING, layer = 1) => {
  const read = await made(page);
  return stickerOfLayer(read.file, read.page, layer, items, keep, SIZE, 'F1');
};

describe('TASK-0151 the selection box after the insert against the ink in the saved note', () => {
  // Seen on the Supernote on 2026-12-29: 5 strokes, their points and the box getLassoRect answered.
  const ink = {box: {left: 224, top: 623, right: 1789, bottom: 2311}, widest: 5};
  const seen = {left: 216, top: 618, right: 1794, bottom: 2317};

  it('takes the box seen for the box of that ink', () => {
    expect(boxFitsInk(seen, ink)).toBe(true);
  });

  it.each([
    ['in the middle of the page', {left: 171, top: 430, right: 1749, bottom: 2129}],
    ['moved by 20 px', {...seen, left: 236, right: 1814}],
    ['40 px higher', {...seen, top: 578}],
  ])('does not take a box %s', (_what, box) => {
    expect(boxFitsInk(box, ink)).toBe(false);
  });

  it('takes a box a wide line reaches out to', () => {
    const wide = {left: 184, top: 583, right: 1829, bottom: 2351};
    expect(boxFitsInk(wide, ink)).toBe(false);
    expect(boxFitsInk(wide, {...ink, widest: 60})).toBe(true);
  });

  // TASK-0180, seen on a Manta on 2026-12-30: the selection is at least 180 px wide and high, with small ink at its middle.
  it.each([
    ['one line of handwriting', {left: 412, top: 899, right: 617, bottom: 997}, {left: 404, top: 858, right: 624, bottom: 1038}],
    ['small in both directions', {left: 600, top: 700, right: 608, bottom: 708}, {left: 514, top: 614, right: 694, bottom: 794}],
    ['one upright line', {left: 600, top: 300, right: 603, bottom: 900}, {left: 512, top: 292, right: 692, bottom: 908}],
    ['with the smaller smallest box another model may have', {left: 600, top: 700, right: 700, bottom: 708}, {left: 592, top: 636, right: 728, bottom: 772}],
    // What the Supernote answers near an edge of the page was not seen: the box centred past the edge, or shifted in.
    ['near the left edge, the box past it', {left: 4, top: 700, right: 30, bottom: 720}, {left: -73, top: 620, right: 107, bottom: 800}],
    ['near the left edge, the box shifted in', {left: 4, top: 700, right: 30, bottom: 720}, {left: 0, top: 620, right: 180, bottom: 800}],
    ['in the far corner, the box past it', {left: 1900, top: 2540, right: 1918, bottom: 2558}, {left: 1819, top: 2459, right: 1999, bottom: 2639}],
    ['in the far corner, the box shifted in', {left: 1900, top: 2540, right: 1918, bottom: 2558}, {left: 1740, top: 2380, right: 1920, bottom: 2560}],
  ])('takes the box of small ink: %s (TASK-0180)', (_what, box, seenBox) => {
    expect(boxFitsInk(seenBox, {box, widest: 5})).toBe(true);
  });

  it.each([
    ['that lies beside the ink', {left: 700, top: 600, right: 880, bottom: 780}],
    ['in the middle of the page', {left: 870, top: 1190, right: 1050, bottom: 1370}],
    ['far larger than the smallest selection', {left: 450, top: 550, right: 850, bottom: 950}],
    ['narrower than the ink', {left: 601, top: 560, right: 605, bottom: 740}],
  ])('does not take for small ink a box %s (TASK-0180)', (_what, box) => {
    expect(boxFitsInk(box, {box: {left: 590, top: 640, right: 616, bottom: 660}, widest: 5})).toBe(false);
  });

  it('works out the box and the widest line of the strokes of records', () => {
    const records = [record({num: 1, width: 960, points: [{x: 10, y: 20}, {x: 30, y: 40}]}), record({num: 2, width: 96, points: [{x: 5, y: 60}]})];
    expect(inkOf(records, SIZE)).toEqual({box: {left: 5, top: 20, right: 30, bottom: 60}, widest: 10});
  });

  it('counts a piece of a partly erased stroke with its outline, since it has no points', () => {
    const outline = [{x: 100, y: 7}, {x: 120, y: 7}, {x: 120, y: 15}];
    const records = [record({num: 1, width: 96, points: [], contours: [outline], original: 4}), record({num: 2, width: 96, points: [{x: 30, y: 40}]})];
    expect(inkOf(records, SIZE).box).toEqual({left: 30, top: 7, right: 120, bottom: 40});
  });
});

describe('TASK-0151 a sticker file written from the saved note', () => {
  it('holds the strokes in sight of one layer, the pieces too, with the layer number 0 and the layer picture', async () => {
    const answer = await sticker([0, 1, 2]);
    expect(answer).toMatchObject({kind: 'file', pieces: 1, blank: false});
    if (answer.kind !== 'file') {
      return;
    }
    const inside = opened(answer.bytes);
    expect(inside.records.map(r => lookAtRecord(r).num)).toEqual([0, 1, 2]);
    expect(inside.records.map(r => lookAtRecord(r).layer)).toEqual([0, 0, 0]);
    expect(Array.from(inside.picture)).toEqual(Array.from(INK));
    expect(answer.originals.map(r => lookAtRecord(r).layer)).toEqual([1, 1, 1]);
  });

  it('leaves out the strokes that went into the template, and then holds a blank picture', async () => {
    const answer = await sticker([1]);
    expect(answer).toMatchObject({kind: 'file', blank: true});
    if (answer.kind !== 'file') {
      return;
    }
    const inside = opened(answer.bytes);
    expect(inside.records.map(r => lookAtRecord(r).num)).toEqual([1]);
    expect(Array.from(inside.picture)).toEqual(Array.from(blankPicture(SIZE)));
  });

  it.each([
    [1, 1],
    [128, 1],
    [129, 1],
    [256, 1],
    [16383, 1],
    [16385, 1],
    [1404, 1872],
    [1920, 2560],
  ])('a blank picture of %i x %i fills that many pixels and no other colour', (width, height) => {
    const bytes = blankPicture({width, height});
    expect(packedPixels(bytes)).toBe(width * height);
    expect(bytes.filter((_, i) => i % 2 === 0).every(c => c === 0x62)).toBe(true);
  });

  it.each([
    ['a text box', {items: [...ITEMS.slice(1), {type: 500, numInPage: 0}]}],
    ['a number the file does not have', {items: [...ITEMS.slice(1), {type: 0, numInPage: 7}]}],
    ['a stroke the read does not name', {items: ITEMS.slice(1)}],
    ['a pen it does not know', {page: {...DRAWING, records: [record({num: 0, layer: 1, penType: 77}), ...DRAWING.records.slice(1)]}}],
    ['a stroke whose record is that of a heading', {page: {...DRAWING, records: [record({num: 0, layer: 1, type: 1000000}), ...DRAWING.records.slice(1)]}}],
    ['a record it cannot read', {page: {...DRAWING, records: [...DRAWING.records, new Uint8Array(20)]}}],
    ['no layer picture', {page: {...DRAWING, pictures: {}}}],
    ['a picture of another size', {page: {...DRAWING, pictures: {LAYER1: picture({width: 10, height: 10})}}}],
  ])('leaves a layer with %s to the lasso', async (_what, change: {items?: typeof ITEMS; page?: Page}) => {
    expect((await sticker([0, 1, 2], change.items ?? ITEMS, change.page ?? DRAWING)).kind).toBe('lasso');
  });

  it('refuses a note of another version', async () => {
    const bytes = note([DRAWING]);
    bytes[bytes.indexOf(54, 4)] = 55;
    await expect(readPageOfNote(reader(bytes), 0)).rejects.toThrow('unknown layout');
  });
});

describe('TASK-0151 the copies on the new page against their originals', () => {
  const originals = async (): Promise<Uint8Array[]> => {
    const answer = await sticker([0, 1, 2]);
    return answer.kind === 'file' ? answer.originals : [];
  };
  const pageOf = (records: Uint8Array[]): PageOfNote => ({equipment: 'N5', own: new Map(), records, marks: []});
  const changed = (r: Uint8Array, at: number): Uint8Array => {
    const copy = r.slice();
    copy[at] = (copy[at] + 1) % 256;
    return copy;
  };

  it('page number, number in the page and origin code may differ', async () => {
    const was = await originals();
    const is = was.map((_, i) => record({num: 40 + i, layer: 1, page: 2, code: 5, ...(i === 1 ? {original: 9} : {})}));
    expect(copiesDiffer(was, pageOf(is), 1)).toBeNull();
  });

  it('any other byte, a missing, an added or a swapped stroke differs', async () => {
    const was = await originals();
    expect(copiesDiffer(was, pageOf([changed(was[0], 8), was[1], was[2]]), 1)).toMatch(/differs at byte 8/);
    expect(copiesDiffer(was, pageOf([changed(was[0], LAYER_AT + 1), was[1], was[2]]), 1)).not.toBeNull();
    expect(copiesDiffer(was, pageOf([was[0], was[1], changed(was[2], was[2].length - 1)]), 1)).toMatch(/stroke 3/);
    expect(copiesDiffer(was, pageOf(was.slice(1)), 1)).toMatch(/holds 2 strokes, not 3/);
    expect(copiesDiffer(was, pageOf([...was, was[0]]), 1)).toMatch(/holds 4/);
    expect(copiesDiffer(was, pageOf([was[1], was[0], was[2]]), 1)).not.toBeNull();
  });

  it('throws on a record of the new page that it cannot read', async () => {
    expect(() => copiesDiffer([], pageOf([new Uint8Array(12)]), 1)).toThrow();
  });
});

/** A heading over stroke 1 and a link on strokes 0 and 2, all on layer 1, with their blocks. */
const HEAD = {penType: 0, type: 1201000, layer: 1, place: '10,20,30,40'};
const LINKED = {penType: 0, type: 20000000, layer: 1, place: '50,60,70,80'};
const TITLE: Mark = {kind: 'TITLE', tags: {TITLESEQNO: '0', TITLERECT: HEAD.place, TITLERECTORI: HEAD.place, TITLEBITMAP: 'picture', TITLESTYLE: '1201000'}};
const LINKO: Mark = {
  kind: 'LINKO',
  tags: {LINKBITMAP: 'picture', LINKSTYLE: '20000000', LINKRECT: LINKED.place, LINKRECTORI: LINKED.place, LINKFILE: 'L25vdGU=', PAGEID: 'P1', FONTPATH: 'none', FULLTEXT: 'none', SHOWTEXT: 'none'},
};
const NAMES = {
  records: [
    record({num: 0, layer: 1}),
    record({num: 1, layer: 1}),
    record({num: 2, layer: 1}),
    record({num: 3, ...HEAD, eraserDid: [1]}),
    record({num: 4, ...LINKED, eraserDid: [0, 2]}),
  ],
  pictures: {LAYER1: INK},
  marks: [TITLE, LINKO],
};
const NAME_ITEMS = [0, 0, 0, 100, 600].map((type, numInPage) => ({type, numInPage}));
const ALL = [0, 1, 2, 3, 4];

/** The copies of NAMES on the new page: numbers from 7 on, the heading and the link naming those. */
const COPIES = [
  record({num: 7, layer: 1, page: 2}),
  record({num: 8, layer: 1, page: 2}),
  record({num: 9, layer: 1, page: 2}),
  record({num: 10, ...HEAD, page: 2, eraserDid: [8]}),
  record({num: 11, ...LINKED, page: 2, eraserDid: [7, 9]}),
];
const retagged = (mark: Mark, tags: Record<string, string>): Mark => ({kind: mark.kind, tags: {...mark.tags, ...tags}});
const EMPTIED = {FONTPATH: '', FULLTEXT: '', SHOWTEXT: ''};
const NEW_MARKS = [TITLE, retagged(LINKO, EMPTIED)];

describe('TASK-0151 headings and links in a sticker file written from the saved note', () => {
  it('holds the heading and the link with their strokes, and keeps their blocks of the old page', async () => {
    const answer = await sticker(ALL, NAME_ITEMS, NAMES);
    expect(answer).toMatchObject({kind: 'file', blank: false});
    if (answer.kind !== 'file') {
      return;
    }
    expect(opened(answer.bytes).records.map(r => lookAtRecord(r).type)).toEqual([0, 0, 0, 1201000, 20000000]);
    expect(answer.marks.map(m => m.kind)).toEqual(['TITLE', 'LINKO']);
  });

  const withRecord = (i: number, r: Uint8Array): Page => ({...NAMES, records: NAMES.records.map((was, k) => (k === i ? r : was))});
  it.each([
    ['a heading that names a stroke that does not come along', {keep: [0, 2, 3, 4]}],
    ['a link that names no stroke', {page: withRecord(4, record({num: 4, ...LINKED, eraserDid: []}))}],
    ['a heading that names another heading or link', {page: withRecord(3, record({num: 3, ...HEAD, eraserDid: [4]}))}],
    ['a heading that does not say where it lies', {page: withRecord(3, record({num: 3, ...HEAD, place: undefined, eraserDid: [1]}))}],
    ['a heading with no block in the note', {page: {...NAMES, marks: [LINKO]}}],
    ['a link whose block has another style', {page: {...NAMES, marks: [TITLE, retagged(LINKO, {LINKSTYLE: '30000000'})]}}],
    ['a heading with a pen', {page: withRecord(3, record({num: 3, ...HEAD, penType: 10, eraserDid: [1]}))}],
    ['a heading item whose record is a stroke', {page: withRecord(3, record({num: 3, layer: 1}))}],
  ])('leaves a layer with %s to the lasso', async (_what, change: {keep?: number[]; page?: Page}) => {
    expect((await sticker(change.keep ?? ALL, NAME_ITEMS, change.page ?? NAMES)).kind).toBe('lasso');
  });

  const differ = async (records: Uint8Array[], marks: Mark[]) => {
    const answer = await sticker(ALL, NAME_ITEMS, NAMES);
    const after = await made({records, pictures: {LAYER1: INK}, marks});
    const before = await made(NAMES);
    return answer.kind === 'file' ? copiesDiffer(answer.originals, after.page, 1, before.page.marks) : 'not made';
  };

  it('takes copies that name the new numbers, with the link words "none" now empty', async () => {
    expect(await differ(COPIES, NEW_MARKS)).toBeNull();
    expect(await differ(COPIES, [TITLE, LINKO])).toBeNull();
  });

  const swapped = (i: number, r: Uint8Array) => COPIES.map((was, k) => (k === i ? r : was));
  it.each([
    ['a heading that names another stroke', swapped(3, record({num: 10, ...HEAD, page: 2, eraserDid: [9]}))],
    ['a heading that still names the old number', swapped(3, record({num: 10, ...HEAD, page: 2, eraserDid: [1]}))],
    ['a link that names one stroke fewer', swapped(4, record({num: 11, ...LINKED, page: 2, eraserDid: [7]}))],
    ['a link at another place', swapped(4, record({num: 11, ...LINKED, page: 2, place: '51,60,70,80', eraserDid: [7, 9]}))],
  ])('does not take %s', async (_what, records) => {
    expect(await differ(records, NEW_MARKS)).not.toBeNull();
  });

  const [NEW_TITLE, NEW_LINKO] = NEW_MARKS;
  it.each([
    ['no block for the heading', [NEW_LINKO]],
    ['two blocks for the heading', [NEW_TITLE, NEW_TITLE, NEW_LINKO]],
    ['a heading block at another place', [retagged(NEW_TITLE, {TITLERECT: '11,20,30,40'}), NEW_LINKO]],
    ['a heading block whose first place is another', [retagged(NEW_TITLE, {TITLERECTORI: '11,20,30,40'}), NEW_LINKO]],
    ['a heading block of another number in the list', [retagged(NEW_TITLE, {TITLESEQNO: '1'}), NEW_LINKO]],
    ['a link block with another target', [NEW_TITLE, retagged(NEW_LINKO, {LINKFILE: 'L290aGVy'})]],
    ['a link block with another target page', [NEW_TITLE, retagged(NEW_LINKO, {PAGEID: 'P2'})]],
    ['link words that are not empty', [NEW_TITLE, retagged(NEW_LINKO, {FULLTEXT: 'x'})]],
  ])('does not take a new page with %s', async (_what, marks) => {
    expect(await differ(COPIES, marks)).toMatch(/heading|link/);
  });

  it('allows "none" to become empty only in the three link words proven harmless, and not back', async () => {
    const answer = await sticker(ALL, NAME_ITEMS, NAMES);
    const before = await made({...NAMES, marks: [TITLE, retagged(LINKO, EMPTIED)]});
    const after = await made({records: COPIES, pictures: {LAYER1: INK}, marks: [TITLE, LINKO]});
    expect(answer.kind === 'file' ? copiesDiffer(answer.originals, after.page, 1, before.page.marks) : 'not made').not.toBeNull();
  });
});

describe('TASK-0151 what the review of the headings and links found', () => {
  const answered = async () => {
    const answer = await sticker(ALL, NAME_ITEMS, NAMES);
    if (answer.kind !== 'file') {
      throw new Error(answer.why);
    }
    return answer;
  };
  const after = async (records: Uint8Array[], marks: Mark[]) => (await made({records, pictures: {LAYER1: INK}, marks})).page;
  const [NEW_TITLE, NEW_LINKO] = NEW_MARKS;
  const without = (mark: Mark, name: string): Mark => ({kind: mark.kind, tags: Object.fromEntries(Object.entries(mark.tags).filter(([n]) => n !== name))});

  it.each([
    ['a heading picture at 0', [retagged(NEW_TITLE, {TITLEBITMAP: '0'}), NEW_LINKO]],
    ['a heading picture "none"', [retagged(NEW_TITLE, {TITLEBITMAP: 'none'}), NEW_LINKO]],
    ['no heading picture', [without(NEW_TITLE, 'TITLEBITMAP'), NEW_LINKO]],
    ['a link picture past the end of the file', [NEW_TITLE, retagged(NEW_LINKO, {LINKBITMAP: '99999999'})]],
  ])('does not take a new page with %s', async (_what, marks) => {
    const before = (await made(NAMES)).page.marks;
    expect(copiesDiffer((await answered()).originals, await after(COPIES, marks), 1, before)).toMatch(/(TITLE|LINK)BITMAP/);
  });

  it('refuses two copies on a layer with the same number', async () => {
    const records = [record({num: 0, layer: 1}), record({num: 2, layer: 1})];
    expect(copiesDiffer(records, {equipment: 'N5', own: new Map(), marks: [], records: [record({num: 7, layer: 1}), record({num: 7, layer: 1})]}, 1)).toMatch(/same number/);
  });

  it('says whether a heading or link is what differs', async () => {
    const before = (await made(NAMES)).page.marks;
    const {originals} = await answered();
    const blamed = async (records: Uint8Array[], marks: Mark[]) => {
      const blame = {object: false};
      expect(copiesDiffer(originals, await after(records, marks), 1, before, blame)).not.toBeNull();
      return blame.object;
    };
    expect(await blamed(COPIES, [NEW_LINKO])).toBe(true);
    expect(await blamed([...COPIES.slice(0, 3), record({num: 10, ...HEAD, page: 2, place: '11,20,30,40', eraserDid: [8]}), COPIES[4]], NEW_MARKS)).toBe(true);
    expect(await blamed(COPIES.slice(0, 4), NEW_MARKS)).toBe(true);
    expect(await blamed([record({num: 7, layer: 1, color: 157}), ...COPIES.slice(1)], NEW_MARKS)).toBe(false);
  });

  it('gives one line for each heading and link, with the names and places that differ and nothing of the content', async () => {
    const before = (await made(NAMES)).page.marks;
    const {originals} = await answered();
    expect(objectLines(originals, await after(COPIES, NEW_MARKS), 1, before)).toEqual(['heading 1 of layer 1: as the old one', 'link 2 of layer 1: as the old one']);
    const marks = [retagged(NEW_TITLE, {TITLERECTORI: '11,20,30,40', TITLESEQNO: '1'}), NEW_LINKO];
    const records = [...COPIES.slice(0, 4), record({num: 11, ...LINKED, page: 2, place: '51,60,70,80', eraserDid: [7, 9]})];
    const lines = objectLines(originals, await after(records, marks), 1, before);
    expect(lines[0]).toBe('heading 1 of layer 1: block differs in TITLESEQNO, TITLERECTORI');
    expect(lines[1]).toMatch(/^link 2 of layer 1: record differs in after type at bytes \d+(, \d+)*; block as the old one$/);
  });

  it.each([
    ['a star record with pen 5', 800, 'file'],
    ['a stroke record with pen 5', 0, 'lasso'],
  ])('takes %s the way it should', async (_what, type, kind) => {
    const page = {records: [record({num: 0, layer: 1, penType: 5})], pictures: {LAYER1: INK}};
    expect((await sticker([0], [{type, numInPage: 0}], page)).kind).toBe(kind);
  });
});

describe('TASK-0151 old states of moved items in the note file', () => {
  // Seen in real notes: -5 where a picture was moved, -16 and -99 on pen strokes. The library lists none of them.
  const OLD = [record({num: 20, layer: 1, status: -5}), record({num: 21, layer: 1, status: -16}), record({num: 22, layer: 1, status: -99})];
  const PAGE_WITH_OLD: Page = {...DRAWING, records: [OLD[0], ...DRAWING.records, ...OLD.slice(1)]};
  const pageOf = (records: Uint8Array[]): PageOfNote => ({equipment: 'N5', own: new Map(), records, marks: []});
  const originals = async (): Promise<Uint8Array[]> => {
    const answer = await sticker([0, 1, 2], ITEMS, PAGE_WITH_OLD);
    return answer.kind === 'file' ? answer.originals : [];
  };

  it('neither sends nor counts them, and uses the picture of the layer', async () => {
    const answer = await sticker([0, 1, 2], ITEMS, PAGE_WITH_OLD);
    expect(answer).toMatchObject({kind: 'file', blank: false});
    if (answer.kind !== 'file') {
      return;
    }
    const inside = opened(answer.bytes);
    expect(inside.records.map(r => lookAtRecord(r).num)).toEqual([0, 1, 2]);
    expect(Array.from(inside.picture)).toEqual(Array.from(INK));
  });

  it('leaves the layer to the lasso when the read lists one', async () => {
    const items = [...ITEMS, {type: 0, numInPage: 21}];
    expect((await sticker([0, 1, 2, 21], items, PAGE_WITH_OLD)).kind).toBe('lasso');
  });

  it('leaves the layer to the lasso when one has the number of a stroke the read lists', async () => {
    const page = {...DRAWING, records: [...DRAWING.records, record({num: 2, layer: 1, status: -16})]};
    expect((await sticker([0, 1, 2], ITEMS, page)).kind).toBe('lasso');
  });

  it('still leaves the layer to the lasso for a stroke of status 0 that the read does not list', async () => {
    const page = {...PAGE_WITH_OLD, records: [...PAGE_WITH_OLD.records, record({num: 23, layer: 1})]};
    expect((await sticker([0, 1, 2], ITEMS, page)).kind).toBe('lasso');
  });

  it.each([1, 7, -1, -3])('leaves the layer to the lasso for an unlisted record of status %i, which is not known as an old state', async status => {
    const page = {...DRAWING, records: [...DRAWING.records, record({num: 24, layer: 1, status})]};
    expect((await sticker([0, 1, 2], ITEMS, page)).kind).toBe('lasso');
  });

  it('says how many it left out, for the device log', async () => {
    expect(await sticker([0, 1, 2], ITEMS, PAGE_WITH_OLD)).toMatchObject({kind: 'file', oldStates: 3});
    expect(await sticker([0, 1, 2], ITEMS)).toMatchObject({kind: 'file', oldStates: 0});
  });

  it('does not count them on the new page', async () => {
    const was = await originals();
    expect(copiesDiffer(was, pageOf([OLD[1], ...was, OLD[2]]), 1)).toBeNull();
  });

  it('counts one on the new page that the read of that page lists', async () => {
    const was = await originals();
    expect(copiesDiffer(was, pageOf([...was, OLD[1]]), 1, [], undefined, new Set([0, 1, 2, 21]))).toBe('layer 1 holds 4 strokes, not 3');
  });

  it('does not take a copy with another status for the original, listed or not', async () => {
    const was = await originals();
    const old = record({num: 2, layer: 1, status: -5});
    expect(copiesDiffer(was, pageOf([was[0], was[1], old]), 1)).not.toBeNull();
    expect(copiesDiffer(was, pageOf([was[0], was[1], old]), 1, [], undefined, new Set([0, 1, 2]))).not.toBeNull();
  });

  it('does not let one take the place of a heading in the lines for the log', () => {
    const heading = record({num: 3, ...HEAD});
    const old = record({num: 30, ...HEAD, status: -16});
    const lines = objectLines([heading], {...pageOf([old, heading]), marks: [TITLE].map(m => ({kind: m.kind, tags: new Map(Object.entries(m.tags)), picture: true}))}, 1, []);
    expect(lines[0]).not.toContain('no record');
    expect(lines[0]).not.toContain('record differs');
  });
});

/** A picture record as the note app writes it: the two images stand in the record itself. The bytes here are made up. */
const PNG = '\x89PNG\r\n\x1a\nmade up';
const PICTURE = {penType: 0, type: 2000000, layer: 1, place: '100,200,164,101', values: {12: PNG, 13: PNG + ' scaled'}};
/** A text box record: font size, font, words, style and a number that follows the size. */
const TEXT = {penType: 0, type: 5000000, layer: 1, place: '300,400,230,104', values: {10: '72.000000', 11: '/fonts/a.ttf', 12: 'Textbox', 13: '0,0,1', 14: '103'}};
const textWith = (values: Record<number, string>, more: object = {}) => record({num: 5, page: 2, ...TEXT, ...more, values: {...TEXT.values, ...values}});
const pictureWith = (more: object = {}) => record({num: 4, page: 2, ...PICTURE, ...more});
const BOXES: Page = {
  records: [record({num: 0, layer: 1}), record({num: 1, ...PICTURE}), record({num: 2, ...TEXT})],
  pictures: {LAYER1: INK},
};
const BOX_ITEMS = [0, 200, 500].map((type, numInPage) => ({type, numInPage}));

describe('TASK-0151 pictures and text boxes in a sticker file written from the saved note', () => {
  it('holds them with their strokes, with the layer number 0', async () => {
    const answer = await sticker([0, 1, 2], BOX_ITEMS, BOXES);
    expect(answer).toMatchObject({kind: 'file', blank: false});
    if (answer.kind !== 'file') {
      return;
    }
    expect(opened(answer.bytes).records.map(r => lookAtRecord(r).type)).toEqual([0, 2000000, 5000000]);
    expect(answer.marks).toEqual([]);
  });

  const withRecord = (i: number, r: Uint8Array): Page => ({...BOXES, records: BOXES.records.map((was, k) => (k === i ? r : was))});
  it.each([
    ['a picture whose record holds no image', {page: withRecord(1, record({num: 1, ...PICTURE, values: {12: 'none', 13: 'none'}}))}],
    ['a picture whose record holds one image only', {page: withRecord(1, record({num: 1, ...PICTURE, values: {12: PNG}}))}],
    ['a picture item whose record is a stroke', {page: withRecord(1, record({num: 1, layer: 1}))}],
    ['a text box item whose record is a picture', {page: withRecord(2, record({num: 2, ...PICTURE}))}],
    ['a text box whose size cannot be read', {page: withRecord(2, record({num: 2, ...TEXT, values: {...TEXT.values, 10: 'none'}}))}],
    ['a text box that does not say where it lies', {page: withRecord(2, record({num: 2, ...TEXT, place: undefined}))}],
    ['a digest text box', {items: [BOX_ITEMS[0], BOX_ITEMS[1], {type: 501, numInPage: 2}]}],
  ])('leaves a layer with %s to the lasso', async (_what, change: {items?: typeof BOX_ITEMS; page?: Page}) => {
    expect((await sticker([0, 1, 2], change.items ?? BOX_ITEMS, change.page ?? BOXES)).kind).toBe('lasso');
  });

  const originals = [record({num: 1, ...PICTURE}), record({num: 2, ...TEXT})];
  const differ = (records: Uint8Array[], blame = {object: false}) => copiesDiffer(originals, {equipment: 'N5', own: new Map(), marks: [], records}, 1, [], blame);

  it('takes a picture that is the same in every byte but its number and page, and a text box', () => {
    expect(differ([pictureWith(), textWith({})])).toBeNull();
  });

  it.each([
    ['another image', {values: {12: PNG, 13: PNG + ' scaleD'}}],
    ['a place 1 px wider', {place: '100,200,165,101'}],
    ['no image', {values: {12: PNG, 13: 'none'}}],
  ])('does not take a picture with %s, and blames it', (_what, change) => {
    const blame = {object: false};
    expect(differ([pictureWith(change), textWith({})], blame)).not.toBeNull();
    expect(blame.object).toBe(true);
  });

  it.each<[string, Record<number, string>]>([
    ['the font size the note app fits to the box', {10: '72.562500', 14: '105'}],
    ['a font size just under 1 px smaller', {10: '71.100000', 14: '102'}],
  ])('takes a text box copy with %s', (_what, values) => {
    expect(differ([pictureWith(), textWith(values)])).toBeNull();
  });

  it('takes a font size whose text is one digit longer', () => {
    const was = [record({num: 2, ...TEXT, values: {...TEXT.values, 10: '9.500000', 14: '14'}})];
    expect(copiesDiffer(was, {equipment: 'N5', own: new Map(), marks: [], records: [textWith({10: '10.000000', 14: '15'})]}, 1)).toBeNull();
  });

  it.each<[string, Record<number, string>, object]>([
    ['a font size 1 px larger', {10: '73.000000', 14: '105'}, {}],
    ['another number beside the same font size', {14: '105'}, {}],
    ['a number that does not follow the font size', {10: '72.562500', 14: '120'}, {}],
    ['other words', {10: '72.562500', 12: 'Textbos'}, {}],
    ['another font', {11: '/fonts/b.ttf'}, {}],
    ['another style', {13: '0,1,1'}, {}],
    ['another place', {}, {place: '301,400,230,104'}],
    ['another colour', {}, {color: 157}],
  ])('does not take a text box copy with %s', (_what, values, more) => {
    const blame = {object: false};
    expect(differ([pictureWith(), textWith(values, more)], blame)).not.toBeNull();
    expect(blame.object).toBe(true);
  });

  it('takes the box of a picture or text box from where it says it lies', () => {
    expect(inkOf([record({num: 1, ...PICTURE})], SIZE).box).toEqual({left: 100, top: 200, right: 264, bottom: 301});
    expect(inkOf([record({num: 2, ...TEXT})], SIZE)).toEqual({box: {left: 300, top: 400, right: 530, bottom: 504}, widest: 0});
  });

  it('gives one line for each picture and text box, with names only', () => {
    const lines = objectLines(originals, {equipment: 'N5', own: new Map(), marks: [], records: [pictureWith({place: '100,200,165,101'}), textWith({12: 'secret'})]}, 1, []);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^picture 1 of layer 1: differs in value \d+ after its type$/);
    expect(lines[1]).toMatch(/^text box 2 of layer 1: /);
    expect(lines.join()).not.toContain('secret');
  });
});

describe('TASK-0151 a picture that was never resized comes out 1 px larger', () => {
  /** A PNG's first 24 bytes, with its size, and something that stands for its content. */
  const png = (w: number, h: number, body = '') => {
    const be = (n: number) => String.fromCharCode(...[24, 16, 8, 0].map(by => Math.floor(n / 2 ** by) % 256));
    return '\x89PNG\r\n\x1a\n\0\0\0\rIHDR' + be(w) + be(h) + body;
  };
  /** The corners of a picture 100 px wide and high at 910, 1230, as the record keeps them in its outlines. */
  const corners = [[{x: 1010, y: 1330}, {x: 1010, y: 1230}, {x: 910, y: 1230}, {x: 910, y: 1330}, {x: 1010, y: 1330}]];
  const shown = (w: number, h: number, more: {values?: Record<number, string>; contours?: typeof corners; left?: number} = {}) => {
    const place = [more.left ?? 910, 1230, w, h].join(',');
    return record({num: 1, page: 2, ...PICTURE, place, contours: more.contours ?? corners, values: {5: '910,1230,100,100', 12: png(96, 96), 13: png(w, h), ...more.values}});
  };
  const differ = (was: Uint8Array, is: Uint8Array) => copiesDiffer([was], {equipment: 'N5', own: new Map(), marks: [], records: [is]}, 1);

  it('takes the copy whose place is what its outlines give, both ends counted', () => {
    expect(differ(shown(100, 100), shown(101, 101))).toBeNull();
    // And the copy of that copy is exact: it cannot grow again.
    expect(differ(shown(101, 101), shown(101, 101))).toBeNull();
  });

  it.each([
    ['grew once more', shown(101, 101), shown(102, 102)],
    ['is 2 px wider', shown(100, 100), shown(102, 101)],
    ['moved', shown(100, 100), shown(101, 101, {left: 911})],
    ['holds another original image', shown(100, 100), shown(101, 101, {values: {12: png(96, 96, 'x')}})],
    ['shows an image of another size than its place', shown(100, 100), shown(101, 101, {values: {13: png(100, 100)}})],
    ['has other outlines', shown(100, 100), shown(101, 101, {contours: [[...corners[0].slice(1), {x: 1011, y: 1330}]]})],
    ['keeps its place and shows another image', shown(101, 101), shown(101, 101, {values: {13: png(101, 101, 'x')}})],
    ['shrank', shown(101, 101), shown(100, 100)],
  ])('does not take a copy that %s', (_what, was, is) => {
    expect(differ(was, is)).not.toBeNull();
  });
});
