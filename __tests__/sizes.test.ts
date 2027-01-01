/**
 * TASK-0097: the sizes in the styles of the pages. Text is 21, 19, 18 or 16, lines are 1 thick and what cannot be used now has
 * an opacity of 0.4. The files copied from the shared look are left out: they are changed elsewhere.
 */
import {readFileSync, readdirSync} from 'fs';
import {join} from 'path';
import * as Look from '../src/Look';

const ROOT = join(__dirname, '..');
const SHARED = ['Look.tsx', 'PanelPicker.tsx', 'DropDown.tsx', 'HelpPage.tsx', 'ListWindow.tsx'];
const FILES = ['App.tsx', ...readdirSync(join(ROOT, 'src')).filter(f => f.endsWith('.tsx') && !SHARED.includes(f)).map(f => 'src/' + f)];
/** Styles of marks, which are drawn as characters but are no text: › and the − and + of a number. */
const MARKS = ['chevron', 'sign'];
/**
 * The white ring of a grip on the picture, the frame round a picked square or picture, and the border of a panel in a
 * picture of the Layout page, which is the note's own border drawn small (TASK-0214).
 */
const NOT_LINES = ['handleDot', 'openDot', 'ring', 'frame', 'const onNote = {borderWidth'];

type Found = {file: string; style: string; value: number};
/** Every use of a style property in the sources, with the name of the style it stands in, and its number. */
function uses(property: RegExp): Found[] {
  return FILES.flatMap(file =>
    readFileSync(join(ROOT, file), 'utf8')
      .split('\n')
      .flatMap(line => {
        const hit = line.match(property);
        if (!hit) {
          return [];
        }
        const text = hit[1];
        const local = readFileSync(join(ROOT, file), 'utf8').match(new RegExp('const ' + text + ' = ([\\w.]+);'))?.[1];
        const word = local ?? text;
        const value = /^[\d.]+$/.test(word) ? Number(word) : (Look as unknown as Record<string, number>)[word];
        return [{file, style: line.trim().split(':')[0], value}];
      }),
  );
}

describe('the sizes of the pages (TASK-0097)', () => {
  it('every text is 21, 19, 18 or 16', () => {
    const all = uses(/fontSize: ([\w.]+)/);
    expect(all.length).toBeGreaterThan(15);
    expect(all.filter(u => !MARKS.includes(u.style) && ![21, 19, 18, 16].includes(u.value))).toEqual([]);
  });

  it('every line and border is 1 thick', () => {
    const all = uses(/border(?:Top|Bottom|Left|Right)?Width: ([\w.]+)/);
    expect(all.length).toBeGreaterThan(10);
    expect(all.filter(u => !NOT_LINES.includes(u.style) && u.value !== 1)).toEqual([]);
  });

  it('what is off has an opacity of 0.4', () => {
    const all = uses(/opacity: ([\w.]+)/);
    expect(all.length).toBeGreaterThan(1);
    expect(all.filter(u => u.value !== 0.4)).toEqual([]);
  });
});
