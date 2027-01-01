/**
 * Another background for a page by adding to the end of a note file (TASK-0194): what is added, what is refused, and
 * when a write that broke off may be cut off again.
 * @format
 */
import {END_BYTES, NOTE_VERSION, appendMark, backgroundBytes, backgroundText, backgroundTexts, withTextBlock, brokenOff, endsWhole, noteRefusal, noteVersion, type ByteReader} from '../src/note-background';
import {backgroundNote, pngOf} from '../testing/backgroundNote';
import {crc32, deflateSync} from 'zlib';

const PAGE = {width: 1920, height: 2560};
const reader = (bytes: Uint8Array): ByteReader => ({size: bytes.length, read: async (a, b) => bytes.subarray(a, b)});
const record = (n: number) => Uint8Array.from([n, n, n]);
const NOTE = backgroundNote([{records: [record(1)]}, {records: [record(2), record(3)]}, {}]);
const bg = (name = 'user_a', png = pngOf(1920, 2560)) => ({name, md5: 'abc_1', png});
const join = (a: Uint8Array, b: Uint8Array) => Uint8Array.from([...Array.from(a), ...Array.from(b)]);
const text = (bytes: Uint8Array) => String.fromCharCode(...Array.from(bytes));

async function added(note: Uint8Array, page = 1, background = bg(), size = PAGE) {
  const made = await backgroundBytes(reader(note), page, size, background);
  if (made.kind !== 'bytes') {
    throw new Error(made.why);
  }
  return made;
}
const changed = async (note: Uint8Array, page = 1, background = bg()) => join(note, (await added(note, page, background)).bytes);
const why = async (note: Uint8Array, page = 1, background = bg(), size = PAGE) => {
  const made = await backgroundBytes(reader(note), page, size, background);
  return made.kind === 'refused' ? made.why : '';
};
/** The note with one text in it written as another of the same length. */
const spoiled = (from: string, to: string, note = NOTE) => {
  expect(text(note)).toContain(from);
  return Uint8Array.from(text(note).replace(from, to), c => c.charCodeAt(0));
};

test('only bytes are added: the new footer names the new page, and the old STYLE entries stay', async () => {
  const made = await added(NOTE);
  expect(made.length).toBe(NOTE.length);
  expect(made.end).toEqual(NOTE.subarray(NOTE.length - END_BYTES));
  const tail = text(made.bytes);
  expect(tail).toContain('<PAGESTYLE:user_a><PAGESTYLEMD5:abc_1>');
  expect(tail).toContain('<STYLE_style_white:24><STYLE_user_aabc_1:' + NOTE.length + '>');
  expect(tail).toContain('<DIRTY:4>');
  expect(tail.slice(-8, -4)).toBe('tail');
  const out = join(NOTE, made.bytes);
  expect(await endsWhole(reader(out))).toBe(true);
  expect(await noteRefusal(reader(out), 1)).toBeNull();
});

test('a second change keeps the first STYLE entry, and a picture the note holds is not added again', async () => {
  const once = await changed(NOTE);
  const twice = await added(once, 1, bg('user_b'));
  expect(text(twice.bytes)).toMatch(/<STYLE_user_aabc_1:\d+><STYLE_user_babc_1:\d+>/);
  const again = await added(once, 1);
  expect(again.bytes.length).toBeLessThan((await added(NOTE)).bytes.length);
});

test('refuses with a plain reason and adds nothing', async () => {
  expect(await why(NOTE, 3)).toBe('page 4 is not found');
  expect(await why(spoiled('<BGLAYER:', '<XGLAYER:'), 0)).toBe('page 1 has no field BGLAYER');
  expect(await why(spoiled('<MAINLAYER:0>', '<BGLAYER:000>'), 0)).toBe('page 1 has the field BGLAYER twice');
  expect(await why(spoiled('tail', 'liat'))).toMatch('"tail"');
  expect(await why(spoiled('<DIRTY:3>', 'xDIRTY:3>'))).toMatch('footer does not fit');
  expect(await why(join(NOTE, Uint8Array.from([0])))).toMatch('"tail"');
  expect(await why(NOTE, 1, bg('user_a', record(1)))).toBe('the picture is not a PNG');
  expect(await noteRefusal(reader(NOTE), 1)).toBeNull();
});

test.each(['noteSN_FILE_VER_20230015', NOTE_VERSION.replace('6', '7'), 'noteSN_FILE_VER_2027', 'noteSN_FILE_VER_20270001_long'])(
  'a file of the version %s gets its background, since the way to it is found',
  async version => {
    const note = backgroundNote([{records: [record(1)]}], version);
    expect(await noteRefusal(reader(note), 0)).toBeNull();
    const out = await changed(note, 0);
    expect(await endsWhole(reader(out))).toBe(true);
    expect(text(out)).toContain('<PAGESTYLE:user_a>');
    expect(await noteVersion(reader(note))).toBe(version.slice(0, NOTE_VERSION.length));
    // A write that broke off is found in it too.
    const made = await added(note, 0);
    expect(await brokenOff(reader(join(note, made.bytes.subarray(0, 40))), appendMark(made))).toBe(true);
  },
);

test('refused only when the page entry, the background entry or the end of the file is missing', async () => {
  const other = backgroundNote([{}], 'noteSN_FILE_VER_20270001');
  expect(await noteRefusal(reader(spoiled('<PAGE1:', '<XAGE1:', other)), 0)).toBe('page 1 is not found');
  expect(await noteRefusal(reader(spoiled('<BGLAYER:', '<XGLAYER:', other)), 0)).toBe('page 1 has no field BGLAYER');
  expect(await noteRefusal(reader(spoiled('<LAYERBITMAP:', '<XAYERBITMAP:', other)), 0)).toBe('the background layer has no field LAYERBITMAP');
  expect(await noteRefusal(reader(other.subarray(0, other.length - 3)), 0)).toMatch('"tail"');
});

test('a landscape page takes only a picture of its own size', async () => {
  const wide = {width: 2560, height: 1920};
  expect(await why(NOTE, 1, bg(), wide)).toBe('the picture is 1920 x 2560 and the page 2560 x 1920');
  expect(await why(NOTE, 1, bg('user_a', pngOf(2560, 1920)), wide)).toBe('');
});

test('only a write that broke off counts as one', async () => {
  const made = await added(NOTE);
  const mark = appendMark(made);
  const part = (n: number) => join(NOTE, made.bytes.subarray(0, n));
  for (const n of [1, 10, 300, made.bytes.length - 1]) {
    expect(await brokenOff(reader(part(n)), mark)).toBe(true);
  }
  // Nothing added, the whole write, more than was sent, other bytes, an old part that changed.
  expect(await brokenOff(reader(NOTE), mark)).toBe(false);
  expect(await brokenOff(reader(part(made.bytes.length)), mark)).toBe(false);
  expect(await brokenOff(reader(join(part(made.bytes.length), Uint8Array.from([0]))), mark)).toBe(false);
  expect(await brokenOff(reader(join(NOTE, Uint8Array.from([9, 9, 9]))), mark)).toBe(false);
  const other = part(10);
  other[NOTE.length - 2] ^= 1;
  expect(await brokenOff(reader(other), mark)).toBe(false);
  // The note app saved after the broken write: its file ends in a footer again.
  expect(await brokenOff(reader(join(part(10), NOTE.subarray(NOTE.length - 200))), {...mark, added: 1e6})).toBe(false);
});

test('also a write a power loss left as zeros, whole or from some point on, and nothing else', async () => {
  const made = await added(NOTE);
  const mark = appendMark(made);
  const zeros = (sent: number, n: number) => join(join(NOTE, made.bytes.subarray(0, sent)), new Uint8Array(n));
  for (const [sent, n] of [[0, 1], [0, made.bytes.length], [10, 30], [10, made.bytes.length - 10]]) {
    expect(await brokenOff(reader(zeros(sent, n)), mark)).toBe(true);
  }
  // Longer than what was sent, something else after the zeros, and an old part that changed.
  expect(await brokenOff(reader(zeros(0, made.bytes.length + 1)), mark)).toBe(false);
  expect(await brokenOff(reader(join(zeros(10, 20), Uint8Array.from([7]))), mark)).toBe(false);
  const other = zeros(0, 30);
  other[NOTE.length - 2] ^= 1;
  expect(await brokenOff(reader(other), mark)).toBe(false);
  // Read in parts: a byte far behind the first part counts too.
  const long = join(NOTE, new Uint8Array(200_000));
  expect(await brokenOff(reader(long), {...mark, added: 1e6})).toBe(true);
  long[long.length - 1] = 1;
  expect(await brokenOff(reader(long), {...mark, added: 1e6})).toBe(false);
});

describe('a text of its own inside the background picture (TASK-0211)', () => {
  const size = {width: 1920, height: 2560};
  const chunks = (png: Uint8Array) => {
    const file = Buffer.from(png);
    const out: {type: string; data: Buffer; crc: number}[] = [];
    for (let at = 8; at < file.length; at += file.readUInt32BE(at) + 12) {
      const end = at + 8 + file.readUInt32BE(at);
      out.push({type: file.toString('ascii', at + 4, at + 8), data: file.subarray(at + 8, end), crc: file.readUInt32BE(end)});
    }
    return out;
  };
  const chunk = (type: string, data: Buffer): Buffer => {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 'latin1');
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  };
  /** A whole grey PNG of the page's size. */
  const real = (): Uint8Array => {
    const head = Buffer.alloc(13);
    head.writeUInt32BE(size.width, 0);
    head.writeUInt32BE(size.height, 4);
    head[8] = 8;
    const pixels = deflateSync(Buffer.alloc((size.width + 1) * size.height, 0));
    return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', pixels), chunk('IEND', Buffer.alloc(0))]));
  };
  const noteWith = async (png: Uint8Array) => {
    const bytes = backgroundNote([{}]);
    const appended = await backgroundBytes(reader(bytes), 0, size, {name: 'user_t', md5: 'abc_7', png});
    if (appended.kind !== 'bytes') {
      throw new Error(appended.why);
    }
    return Uint8Array.from([...Array.from(bytes), ...Array.from(appended.bytes)]);
  };

  it('is a tEXt block right after IHDR, with a right CRC, and every other block as it was', () => {
    const png = real();
    const made = chunks(withTextBlock(png, 'key', 'some text'));
    expect(made.map(c => c.type)).toEqual(['IHDR', 'tEXt', ...chunks(png).slice(1).map(c => c.type)]);
    expect([made[0], ...made.slice(2)]).toEqual(chunks(png));
    expect(made[1].data.toString('latin1')).toBe('key\0some text');
    // The CRC as zlib computes it over the type and the data.
    expect(made[1].crc).toBe(crc32(Buffer.from('tEXtkey\0some text', 'latin1')));
  });

  it('is read from the note that took the picture, and only under its own keyword', async () => {
    const bytes = await noteWith(withTextBlock(real(), 'key', 'some text'));
    expect(await backgroundText(reader(bytes), 0, 'key')).toBe('some text');
    expect(await backgroundText(reader(bytes), 0, 'other')).toBeNull();
  });

  it('gives the texts of several keywords at once, each null when it is not there (TASK-0216)', async () => {
    const bytes = await noteWith(withTextBlock(withTextBlock(real(), 'two', 'second'), 'one', 'first'));
    expect(await backgroundTexts(reader(bytes), 0, ['one', 'two', 'three'])).toEqual(['first', 'second', null]);
    expect(await backgroundTexts(reader(Uint8Array.from([1, 2, 3])), 0, ['one', 'two'])).toEqual([null, null]);
  });

  it('is null for a picture without it, a background that is no PNG, and a page that is not there', async () => {
    expect(await backgroundText(reader(await noteWith(real())), 0, 'key')).toBeNull();
    expect(await backgroundText(reader(backgroundNote([{}])), 0, 'key')).toBeNull();
    expect(await backgroundText(reader(backgroundNote([{}])), 4, 'key')).toBeNull();
    expect(await backgroundText(reader(Uint8Array.from([1, 2, 3])), 0, 'key')).toBeNull();
  });
});
