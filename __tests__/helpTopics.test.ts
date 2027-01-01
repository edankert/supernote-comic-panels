/** TASK-0099: the words and pictures of the page "Comic Panels Help". What the page looks like is tested in screen.test.tsx. */
import {helpTopics} from '../src/helpTopics';
import {TEMPLATE_WALL_MIN_THICKNESS_PX} from '../src/pixels';
import {TOOL_GROUPS, TOOL_NAMES, TOOL_SIZE} from '../src/ToolBar';
import {picturesFor} from '../src/toolPictures';

const topics = helpTopics(1024);
const steps = topics.flatMap(t => t.steps ?? []);
const figures = topics.flatMap(t => t.figures ?? []);

describe('the topics of the help page (TASK-0099)', () => {
  it('are the nine of TASK-0099 the two of TASK-0120 and TASK-0122 and the one of TASK-0121, in order', () => {
    expect(topics.map(t => t.name)).toEqual([
      'The Buttons',
      'Start a Page',
      'Add a Line',
      'Move or Slant a Line',
      'Select, Merge and Border off',
      'Width, Colour and Gaps',
      'Clear Drawing',
      'Panel Layers and Draw on Layer',
      'Draw and Undo',
      'Layer or Template',
      'White Gaps',
      'Templates',
    ]);
  });

  it('each has one to five steps, and each step is at most 20 words and ends with a full stop', () => {
    expect(topics.filter(t => !t.steps || t.steps.length < 1 || t.steps.length > 5).map(t => t.name)).toEqual([]);
    expect(steps.filter(s => s.split(/\s+/).length > 20)).toEqual([]);
    expect(steps.filter(s => !/\.$/.test(s))).toEqual([]);
  });

  it('Add a Line says what Snap takes: a gap, a fraction, an outer border (TASK-0140)', () => {
    const snap = topics.find(t => t.name === 'Add a Line')!.steps!.filter(s => s.includes('Snap'));
    expect(snap).toHaveLength(1);
    expect(snap[0]).toMatch(/near a gap, a fraction or an outer border/);
  });

  it('Add a Line says that the line cuts the selected panels, or every panel it crosses when none is selected (TASK-0106)', () => {
    const lineSteps = topics.find(t => t.name === 'Add a Line')!.steps!;
    expect(lineSteps).toContain('It cuts the selected panels it crosses, or every panel it crosses when none is selected.');
    expect(lineSteps.join(' ')).not.toMatch(/panel under the pen/);
  });

  it('Select, Merge and Border off says that the empty place a removed border leaves can be tapped and used again (TASK-0108)', () => {
    const own = topics.find(t => t.name === 'Select, Merge and Border off')!.steps!;
    expect(own.join(' ')).toMatch(/Tap the empty place to use it again/);
    expect(own.join(' ')).toMatch(/not the drawing/);
  });

  it('The Buttons shows every icon with its name, in the rows of the toolbar with their empty places, with the pictures of the toolbar', () => {
    const places = topics[0].figures!;
    expect(places.map(f => f.text)).toEqual(TOOL_GROUPS.flat().map(n => (n ? TOOL_NAMES[n] : undefined)));
    const {icons, greys, iconSize} = picturesFor();
    const inset = (TOOL_SIZE - iconSize) / 2;
    const place = {left: inset, top: inset, width: iconSize, height: iconSize};
    TOOL_GROUPS.flat().forEach((name, i) => {
      if (!name) {
        expect([places[i].picture.lines, places[i].picture.images]).toEqual([[], undefined]);
        return;
      }
      const area = greys[name] ? [{...place, source: greys[name], tint: '#c8c8c8'}] : [];
      expect(places[i].picture.images).toEqual([...area, {...place, source: icons[name], tint: '#000000'}]);
      // Only the thin frame of the button is drawn with lines.
      expect(places[i].picture.lines.map(l => l.tone)).toEqual(Array(4).fill('guide'));
    });
  });

  it('says what Merge does with a line, what Border off does, and that Redo brings back what Undo took (TASK-0111)', () => {
    expect(steps).toContain('With a line selected, "Merge" takes it off, and the panels beside it become one.');
    expect(steps).toContain('"Border off" takes selected panels\' borders off, not the drawing. Black, it puts them back.');
    expect(steps).toContain('It keeps its shape, outlined in grey. Tap the empty place to use it again.');
    expect(steps).toContain('A panel without a border keeps its shape after "Draw", with "Layer" and with "Template".');
    // With the side buttons gone, the drag to the page edge is the way to take off one outer border (TASK-0119).
    expect(steps).toContain('Drag the middle point to move a line. An outer border comes off at the page edge, and drags back.');
    expect(steps).toContain('"Undo" in the toolbar takes back the last thing you planned, and "Redo" brings it back.');
    expect(steps.join(' ')).not.toMatch(/"Remove"/);
  });

  it('every line stays inside its picture, and the page has a modest number of them', () => {
    for (const {picture} of figures) {
      for (const p of picture.lines.flatMap(l => [l.a, l.b])) {
        expect([p.x >= 0 && p.x <= picture.width, p.y >= 0 && p.y <= picture.height]).toEqual([true, true]);
      }
    }
    expect(figures.reduce((n, f) => n + f.picture.lines.length, 0)).toBeLessThan(470);
  });

  it('is worked out once for a width', () => {
    expect(helpTopics(1024)).toBe(topics);
    expect(helpTopics(1404)[0].figures![0].picture.width).toBeGreaterThan(topics[0].figures![0].picture.width);
  });

  it('says what the code does: the width of a border, and that the plugin closes after every Draw', () => {
    expect(steps.filter(s => s.includes(TEMPLATE_WALL_MIN_THICKNESS_PX + ' px'))).toHaveLength(1);
    expect(steps.filter(s => s.startsWith('The plugin closes after every "Draw"'))).toHaveLength(1);
    // The sign of the band (TASK-0133).
    expect(steps.filter(s => s.startsWith('A black triangle'))).toHaveLength(1);
  });
});
