/** TASK-0098, TASK-0111: the toolbar has one button for each tool, in the rows the owner chose, and no two pictures are the same file. */
import {TOOL_GROUPS, TOOL_NAMES, TOOL_SIZE} from '../src/ToolBar';
import type {ToolName} from '../src/toolIcons';
import {picturesFor} from '../src/toolPictures';

const buttons = TOOL_GROUPS.flat().filter((n): n is ToolName => n !== null);

describe('the icons of the toolbar', () => {
  it.each([1.875, 1.4125])('there is one picture for every button at %s, each button has a name, and each stands in the toolbar once', ratio => {
    const {icons, iconSize} = picturesFor(ratio);
    expect([...buttons].sort()).toEqual(Object.keys(icons).sort());
    expect(Object.keys(TOOL_NAMES).sort()).toEqual([...buttons].sort());
    expect(new Set(Object.values(TOOL_NAMES)).size).toBe(buttons.length);
    expect(new Set(Object.values(icons).map(s => JSON.stringify(s))).size).toBe(buttons.length);
    // The picture fits inside the border of the button.
    expect(iconSize).toBeLessThanOrEqual(TOOL_SIZE - 2);
  });

  it('the toolbar is the three rows of TASK-0119, with the places left empty', () => {
    expect(TOOL_GROUPS.map(row => row.map(n => n && TOOL_NAMES[n]))).toEqual([
      ['Horizontal line', 'Vertical line', 'Grid', 'Merge', 'Snap'],
      ['Select all', 'Deselect all', null, 'Border off', 'Clear drawing'],
      ['Undo', 'Redo', null, 'Start again', 'Layout'],
    ]);
  });
});
