/**
 * The mark that remembers the shape of panels without a border after a Draw (TASK-0117, part 2): the text of its tag, which
 * later versions must keep reading (RISK-0015), and which mark of a page counts.
 */
import type {KeptShape} from '../src/edits';
import {isShapeMarkPart, readTag, writeTag} from '../src/plan';
import {MARK_TAG_MAX, nextShapeMark, readShapeBlock, readShapeMark, shapeBlockText, shapeMarkSettings} from '../src/shapeMark';

const SIZE = {width: 1920, height: 2560};

const shape = (x: number, y: number, w = 500, h = 700): KeptShape => ({
  corners: [
    {x, y},
    {x: x + w, y},
    {x: x + w, y: y + h},
    {x, y: y + h},
  ],
  widths: {top: 6, right: 6, bottom: 0, left: 10.5},
});
const slanted: KeptShape = {
  corners: [
    {x: 100.4, y: 120},
    {x: 900, y: 120.3},
    {x: 870.7, y: 800},
    {x: 100, y: 800},
  ],
  widths: {top: 6, right: 8, bottom: 6, left: 6},
};

const tagOf = (counter: number, shapes: KeptShape[], size = SIZE, id = 'k3x9a2') => writeTag(id, 's1') + '|' + shapeMarkSettings(counter, size, shapes);
const item = (userData: string, layerNum = 1) => ({userData, layerNum});

describe('the tag of the mark', () => {
  it('is a tag of this plugin with a part that is neither a border nor a white mark', () => {
    const tag = readTag(tagOf(3, [shape(100, 100)]))!;
    expect(tag.mark).toBe('cp1');
    expect(isShapeMarkPart(tag.part)).toBe(true);
    expect(['b1', 'w1', 'p1', 'g1'].some(isShapeMarkPart)).toBe(false);
  });

  it('gives the corners, the border widths and the counter back', () => {
    const list = [shape(100, 100), slanted];
    expect(readShapeMark([item(tagOf(3, list), 0)], SIZE)).toEqual({shapes: list, counter: 3, layer: 0});
  });

  it('gives an empty list back as an empty list', () => {
    expect(readShapeMark([item(tagOf(4, []))], SIZE)).toEqual({shapes: [], counter: 4, layer: 1});
  });

  it('is ignored when it is damaged, from another version or for a page of another size, never guessed at', () => {
    const good = tagOf(3, [shape(100, 100)]);
    for (const bad of [good.slice(0, -3), good.replace('600', '601'), good.replace('|s1|', '|s3|'), 'cp1|k3x9a2|s1|x', 'cp1|k3x9a2|s1', good.replace('|3|', '|4|')]) {
      expect([bad, readShapeMark([item(bad)], SIZE)]).toEqual([bad, null]);
    }
    expect(readShapeMark([item(good)], {width: 1404, height: 1872})).toBeNull();
  });

  it('lets the highest readable counter win, copies of one counter being one mark', () => {
    const two = item(tagOf(2, [shape(100, 100)]));
    const five = item(tagOf(5, []));
    expect(readShapeMark([two, five, two], SIZE)).toMatchObject({counter: 5, shapes: []});
    expect(readShapeMark([five, five, two], SIZE)).toMatchObject({counter: 5});
    // A damaged newer one is passed over.
    expect(readShapeMark([two, item(tagOf(9, []).slice(0, -2))], SIZE)).toMatchObject({counter: 2});
  });

  it('stays far below 4000 characters with very many panels, keeping the newest shapes', () => {
    const many = Array.from({length: 200}, (_x, i) => shape(10 + i, 20 + i));
    const text = tagOf(1, many);
    expect(text.length).toBeLessThanOrEqual(MARK_TAG_MAX);
    const read = readShapeMark([item(text)], SIZE)!;
    expect(read.shapes.length).toBeGreaterThan(30);
    expect(read.shapes[read.shapes.length - 1]).toEqual(many[199]);
  });
});

describe('the mark a Draw puts in', () => {
  const one = [shape(100, 100)];

  it('is none on a page that never had a panel without a border', () => {
    expect(nextShapeMark([], SIZE, [])).toBeNull();
  });

  it('is the first mark when there is a shape to keep', () => {
    const next = nextShapeMark([item('cp1|aaaaaa|b1')], SIZE, one)!;
    expect(next.layer).toBeNull();
    expect(readShapeMark([item('cp1|k3x9a2|s1|' + next.settings)], SIZE)).toMatchObject({counter: 1, shapes: one});
  });

  it('is none when the list has not changed, also in another order', () => {
    const two = [shape(100, 100), shape(900, 100)];
    expect(nextShapeMark([item(tagOf(1, two))], SIZE, [two[1], two[0]])).toBeNull();
  });

  it('has an empty list and a higher counter when no panel without a border is left', () => {
    const next = nextShapeMark([item(tagOf(1, one), 0)], SIZE, [])!;
    expect(next.layer).toBe(0);
    expect(readShapeMark([item('cp1|k3x9a2|s1|' + next.settings), item(tagOf(1, one))], SIZE)).toMatchObject({counter: 2, shapes: []});
  });

  it('counts past a mark it cannot read, such as one of a later version', () => {
    const later = 'cp1|zzzzzz|s2|7|something new';
    const next = nextShapeMark([item(later), item(tagOf(1, []))], SIZE, one)!;
    expect(next.settings.split('|')[0]).toBe('8');
  });
});

describe('the same shapes inside the background picture (TASK-0211)', () => {
  it('come back from their text, also more than a tag has room for', () => {
    const many = Array.from({length: 60}, (_, i) => shape(10 + i, 20, 100, 100));
    expect(shapeBlockText(SIZE, many).length).toBeGreaterThan(MARK_TAG_MAX);
    expect(readShapeBlock(shapeBlockText(SIZE, many), SIZE)).toEqual(many);
    expect(shapeBlockText(SIZE, [slanted]).startsWith('s1|1|1920x2560|')).toBe(true);
  });

  it('are none when the text is missing, damaged, of an unknown version or for another page size', () => {
    const good = shapeBlockText(SIZE, [slanted]);
    for (const bad of [null, '', good.slice(0, -1), good.replace('s1|', 's9|'), good.replace('900', '901')]) {
      expect(readShapeBlock(bad, SIZE)).toEqual([]);
    }
    expect(readShapeBlock(good, {width: 1404, height: 1872})).toEqual([]);
  });

  it('are overruled by an empty mark when no panel is without a border and no mark says so already', () => {
    const under = [shape(100, 100)];
    expect(nextShapeMark([], SIZE, [], false)).toBeNull();
    const mark = nextShapeMark([], SIZE, [], false, under)!;
    expect(readShapeMark([item(writeTag('k3x9a2', 's1') + '|' + mark.settings)], SIZE)?.shapes).toEqual([]);
    const empty = [item(tagOf(2, []))];
    expect(nextShapeMark(empty, SIZE, [], false, under)).toBeNull();
    // Unless this Draw takes the marks away.
    expect(nextShapeMark(empty, SIZE, [], false, under, true)).not.toBeNull();
  });
});
