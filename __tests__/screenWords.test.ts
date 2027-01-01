/**
 * TASK-0065: the words on the screen. A line is Vertical or Horizontal, a Grid has Columns and Rows, and the gaps are
 * Horizontal and Vertical. The older words said the same things less clearly, so no text uses them any more.
 */
import {readFileSync, readdirSync} from 'fs';
import {join} from 'path';
import ts from 'typescript';
import {ADD_LINE_LABELS, GAP_NAMES, GRID_ROW_NAMES, SELECTION_BUTTONS, SNAP_LABEL, TOOL_LABELS, pageSetupSummary} from '../src/plan';

const SRC = join(__dirname, '..', 'src');
const OLD_PHRASES = /side by side|above and below|one above the other/i;

/** Every text in a source file: strings, the parts of a template string, and the text between JSX tags. Comments are not among them. */
function textsOf(name: string): string[] {
  const file = ts.createSourceFile(name, readFileSync(join(SRC, name), 'utf8'), ts.ScriptTarget.Latest, true, name.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) || ts.isJsxText(node)) {
      out.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return out;
}

describe('the words on the screen (TASK-0065)', () => {
  it('no text in src/plan.ts says "side by side", "above and below" or "one above the other"', () => {
    const texts = textsOf('plan.ts');
    // The walk does find the texts: a whole one, and the parts round a number.
    expect(texts).toContain('Page set-up');
    expect(texts.length).toBeGreaterThan(300);
    expect(texts.filter(t => OLD_PHRASES.test(t))).toEqual([]);
  });

  it('nor does a text in any other source file', () => {
    const files = readdirSync(SRC).filter(f => /\.tsx?$/.test(f));
    expect(files).toContain('template.ts');
    expect(files.flatMap(f => textsOf(f).filter(t => OLD_PHRASES.test(t)).map(t => f + ': ' + t))).toEqual([]);
  });

  it('names lines, Grid, gaps, tools and buttons the same way everywhere', () => {
    expect(Object.values(ADD_LINE_LABELS)).toEqual(['Vertical line', 'Horizontal line']);
    expect(GRID_ROW_NAMES).toEqual({across: 'Columns', down: 'Rows'});
    // Named after the way the gap runs (TASK-0208): "Horizontal" lies between panels on top of each other.
    expect(GAP_NAMES).toEqual({sideBySide: 'Vertical', stacked: 'Horizontal'});
    expect(TOOL_LABELS).toEqual({grid: 'Grid', layout: 'Layout', start: 'Start again', outer: 'Outer border'});
    expect(Object.values(SELECTION_BUTTONS)).toEqual(['Select all', 'Deselect all', 'Merge', 'Border off', 'Clear drawing', 'Undo', 'Redo']);
    expect(SNAP_LABEL).toBe('Snap');
  });

  it('the row Page set-up names one margin when all four are the same, and else all four (TASK-0098)', () => {
    const rest = {panelLayers: 'Background Layer, Panels'};
    expect(pageSetupSummary({margins: {top: 120, left: 120, bottom: 120, right: 120}, ...rest})).toBe('Margins 120 px. Panel layers: Background Layer, Panels.');
    expect(pageSetupSummary({margins: {top: 60, left: 120, bottom: 80, right: 0}, ...rest})).toBe('Margins: top 60, left 120, bottom 80, right 0 px. Panel layers: Background Layer, Panels.');
  });
});
