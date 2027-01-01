import '../testing/plainGrids';
import {
  moveLabel,
  ACROSS_DEFAULT,
  BORDER_WIDTHS,
  BORDER_WIDTH_CHOICES,
  SAME_AS_TEMPLATE,
  THINNEST_BORDER,
  borderWidthChoice,
  borderWidthRow,
  templateFallbackLine,
  DEFAULT_BORDER_WIDTH,
  DRAW_BUTTON_LABEL,
  LINE_WIDTHS,
  MIXED_LABEL,
  NO_PICK,
  PANELS_LAYER_NAME,
  PEN_WIDTH_MIN,
  ROW_DESCRIPTIONS,
  ROW_DESCRIPTION_MAX,
  ROW_NAMES,
  SUBPAGE_TITLES,
  MARGIN_SIDE_NAMES,
  MAIN_PAGE_ROWS,
  clearCountLabel,
  clearPageCountLine,
  defaultLayerChoice,
  drawShare,
  freeLayerId,
  freshLayerName,
  firstTicks,
  newPageLine,
  withOwnLayers,
  hasOwnPanels,
  layerChoiceOf,
  layerProblem,
  layerRowValue,
  holdMs,
  holdPattern,
  isOwnMark,
  isPluginTagged,
  lassoBox,
  layersVerdict,
  newDrawingId,
  plannedLine,
  progressBar,
  readTag,
  resolveLayerChoice,
  marginLabel,
  splitPreviewLogLine,
  splitWayLogText,
  SLANTED_NOT_OWN_MESSAGE,
  NOT_RECTANGLE_MESSAGE,
  mergeLogLine,
  writeTag,
  awakeAskedLine,
  asksAgain,
  ownElementLogLine,
  plannedLineLogLine,
  takenLineLogLine,
  POSITION_END_NAMES,
  positionLabel,
  lineSnappedLine,
  type Layer,
  type LayerElement,
  NOTHING_DRAWN_MESSAGE,
  NO_FREE_LAYER_MESSAGE,
  NOT_FOUR_REMOVE_MESSAGE,
  NOT_FOUR_STYLE_MESSAGE,
  SAME_STYLE_MESSAGE,
  SELECT_PANEL_FIRST_MESSAGE,
  SHARED_SIDE_STAYS_MESSAGE,
  SHARED_SIDE_STYLE_MESSAGE,
  TEMPLATE_PANELS_STAY_MESSAGE,
  editPreviewLogLine,
  ownWhiteMarks,
  findOwnLine,
  WHITE_PEN,
} from '../src/plan';
import {panelChoices} from '../src/panels';

const L = (layerId: number, name = 'L' + layerId, extra: Partial<Layer> = {}): Layer => ({layerId, name, ...extra});
const bg = L(-1, 'Background');
const main = L(0, 'Main Layer', {isCurrentLayer: true});

describe('which layer a new layer gets', () => {
  it('takes 1 on a page with only the Main Layer', () => {
    expect(freeLayerId([bg, main])).toBe(1);
  });
  it('takes the lowest free id when the page is partly full', () => {
    expect(freeLayerId([bg, main, L(1)])).toBe(2);
  });
  it('fills a gap: ids 1 and 3 used gives 2', () => {
    expect(freeLayerId([bg, main, L(1), L(3)])).toBe(2);
    expect(resolveLayerChoice([bg, main, L(1), L(3)], {kind: 'new', name: 'Panels'})).toEqual({layerId: 2, name: 'Panels', exists: false});
  });
  it('has no id on a full page', () => {
    const full = [bg, main, L(1), L(2), L(3)];
    expect(freeLayerId(full)).toBeNull();
    expect(resolveLayerChoice(full, {kind: 'new', name: 'Panels'})).toBeNull();
  });
  it('uses an existing layer of the same name instead of making one', () => {
    expect(resolveLayerChoice([bg, main, L(2, 'Panels')], {kind: 'new', name: 'Panels'})).toEqual({layerId: 2, name: 'Panels', exists: true});
  });
  it('refuses an empty name and a missing layer', () => {
    expect(resolveLayerChoice([bg, main], {kind: 'new', name: '  '})).toBeNull();
    expect(resolveLayerChoice([bg, main], {kind: 'existing', layerId: 3})).toBeNull();
  });
});

describe('the layer the screen starts on', () => {
  it('is the layer called Panels when the page has it', () => {
    expect(defaultLayerChoice([bg, main, L(1, PANELS_LAYER_NAME)])).toEqual({kind: 'existing', layerId: 1});
  });
  it('is a new layer called Panels on an empty page', () => {
    expect(defaultLayerChoice([bg, main])).toEqual({kind: 'new', name: 'Panels'});
  });
  it('numbers a fresh name when another layer has it', () => {
    expect(freshLayerName([bg, main, L(1, 'Panels')])).toBe('Panels 2');
    expect(freshLayerName([bg, main, L(1, 'Panels'), L(2, 'Panels 2')])).toBe('Panels 3');
  });
  it('is the current layer on a full page', () => {
    expect(defaultLayerChoice([bg, main, L(1), L(2), L(3)])).toEqual({kind: 'existing', layerId: 0});
  });
  it('is the first layer on a full page with no current layer', () => {
    expect(defaultLayerChoice([bg, L(0, 'Main Layer'), L(1), L(2), L(3)])).toEqual({kind: 'existing', layerId: 0});
  });
});

describe('layersVerdict', () => {
  it('refuses a PDF, waits for layers, refuses a recognition note', () => {
    expect(layersVerdict(null, false).canDraw).toBe(false);
    expect(layersVerdict(null, true)).toEqual({canDraw: false, message: null});
    const r = layersVerdict([], true);
    expect(r.canDraw).toBe(false);
    expect(r.message).toMatch(/no layers/);
    expect(layersVerdict([bg, main], true).canDraw).toBe(true);
  });
});

describe('tags', () => {
  it('writes and reads back', () => {
    const tag = writeTag('k3x9a2', 'p1');
    expect(tag).toBe('cp1|k3x9a2|p1');
    expect(readTag(tag)).toEqual({mark: 'cp1', id: 'k3x9a2', part: 'p1', settings: ''});
  });
  it('makes ids of six characters', () => {
    for (let i = 0; i < 50; i++) {
      expect(newDrawingId()).toMatch(/^[0-9a-z]{6}$/);
    }
    expect(newDrawingId(() => 0)).toBe('000000');
  });
  it('rejects text that is not a tag', () => {
    expect(readTag(undefined)).toBeNull();
    expect(readTag('hello')).toBeNull();
    expect(readTag('cp1|short|x')).toBeNull();
  });
  it('knows every plugin tag and the old tone-fill text', () => {
    expect(isPluginTagged('fg1|abc123|x')).toBe(true);
    expect(isPluginTagged('tone-fill')).toBe(true);
    expect(isPluginTagged('my note')).toBe(false);
  });
});


describe('the lines this plugin drew', () => {
  const pts = [{x: 110, y: 110}, {x: 190, y: 190}];
  const el = (num: number, userData: unknown, layerNum = 1): LayerElement => ({numInPage: num, layerNum, userData, geometry: {points: pts}});
  it('knows its own mark in any format version', () => {
    expect(isOwnMark('cp1')).toBe(true);
    expect(isOwnMark('cp2')).toBe(true);
    expect(isOwnMark('cg1')).toBe(false);
  });
  it('knows which layers hold its lines', () => {
    expect(hasOwnPanels([el(1, 'cp1|aaaaaa|p1'), el(2, 'fg1|aaaaaa|p1', 2)], 1)).toBe(true);
    expect(hasOwnPanels([el(1, 'cp1|aaaaaa|p1'), el(2, 'fg1|aaaaaa|p1', 2)], 2)).toBe(false);
  });

  describe('the Panel layers ticked when a page opens (TASK-0055)', () => {
    const own = 'cp1|aaaaaa|p1';
    const choices = panelChoices([L(2, 'Panels'), L(1, 'Sketch'), L(0, 'Main Layer'), bg], {layerIds: [], names: []});
    it('leave Main Layer out when it holds none of this plugin\'s lines', () => {
      const page = [el(1, own, 2), el(2, '', 0), el(3, 'fg1|aaaaaa|p1', 0)];
      expect(firstTicks(choices, page)).toEqual({template: true, layers: [{name: 'Panels', layerId: 2}]});
    });
    it('hold Main Layer when this plugin drew on it', () => {
      expect(firstTicks(choices, [el(1, own, 0)])).toEqual({template: true, layers: [{name: 'Main Layer', layerId: 0}]});
    });
    it('leave out a layer that is only named "Panels"', () => {
      expect(firstTicks(choices, [el(1, own, 1), el(2, '', 2)])).toEqual({template: true, layers: [{name: 'Sketch', layerId: 1}]});
    });
    it('hold two layers with this plugin\'s lines, in the order of the list', () => {
      expect(firstTicks(choices, [el(1, own, 0), el(2, own, 2)])).toEqual({
        template: true,
        layers: [{name: 'Panels', layerId: 2}, {name: 'Main Layer', layerId: 0}],
      });
    });
    it('are the template alone on a page with none of its lines', () => {
      expect(firstTicks(choices, [])).toEqual({template: true, layers: []});
      expect(firstTicks(choices, [el(1, '', 0), el(2, 'cg1|aaaaaa|p1', 1)])).toEqual({template: true, layers: []});
    });
    it('hold a layer with this plugin\'s lines over remembered ticks, in the order of the list; the rest stays as remembered (TASK-0056)', () => {
      const remembered = {template: false, layers: [{name: 'Main Layer', layerId: 0}]};
      expect(withOwnLayers(remembered, choices, [el(1, own, 1)])).toEqual({template: false, layers: [{name: 'Sketch', layerId: 1}, {name: 'Main Layer', layerId: 0}]});
      expect(withOwnLayers(remembered, choices, [el(1, own, 0)])).toEqual(remembered);
      expect(withOwnLayers(remembered, choices, [el(1, '', 1)])).toEqual(remembered);
    });
    it('the log line says whether the page is new and how long the look took', () => {
      expect([newPageLine(true, 5.6), newPageLine(false, 0)]).toEqual(['CPTIME new page: yes, 6 ms', 'CPTIME new page: no, 0 ms']);
    });
  });
});

describe('line widths', () => {
  it('follows the standard', () => {
    expect(LINE_WIDTHS.map(w => [w.size, w.units])).toEqual([
      [0.05, 100], [0.075, 144], [0.1, 192], [0.2, 288], [0.3, 384], [0.4, 480], [0.5, 576],
      [0.6, 672], [0.7, 864], [0.8, 960], [0.9, 1056], [1.0, 1152], [1.5, 1728], [2.0, 2304],
    ]);
    expect(LINE_WIDTHS.map(w => w.pixels)).toEqual([
      'about 1 px', 'about 1.5 px', '2 px', '3 px', '4 px', '5 px', '6 px', '7 px', '9 px', '10 px', '11 px', '12 px', '18 px', '24 px',
    ]);
  });
  it('never goes under what the SDK accepts, and the screen starts at 0.5', () => {
    expect(Math.min(...LINE_WIDTHS.map(w => w.units))).toBe(PEN_WIDTH_MIN);
    expect(DEFAULT_BORDER_WIDTH.size).toBe(0.5);
    expect(BORDER_WIDTHS.map(w => w.size)).toEqual([0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.5, 2.0]);
  });
  it('offers no border under 4 px: 0.2 (3 px) stays in the line widths but not in Border width (TASK-0045)', () => {
    expect(THINNEST_BORDER).toMatchObject({size: 0.3, units: 384, pixels: '4 px'});
    expect(Math.min(...BORDER_WIDTHS.map(w => w.units))).toBe(384);
    expect(LINE_WIDTHS.some(w => w.size === 0.2)).toBe(true);
    expect(BORDER_WIDTH_CHOICES.map(c => c.label)).toEqual(['0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.5', '2.0', 'Same as template']);
  });
  it('a width the Border width row does not offer falls back to 0.5, on the main page (TASK-0045)', () => {
    expect(borderWidthChoice(0.2)).toBe(DEFAULT_BORDER_WIDTH);
    expect(borderWidthChoice(0.1)).toBe(DEFAULT_BORDER_WIDTH);
    expect(borderWidthChoice(0.3)).toBe(BORDER_WIDTHS[0]);
    expect(borderWidthChoice(1.0)).toMatchObject({size: 1.0, units: 1152});
    expect(borderWidthChoice(SAME_AS_TEMPLATE)).toBe(SAME_AS_TEMPLATE);
  });
});


describe('screen text', () => {
  it('keeps every row description to one line', () => {
    for (const text of Object.values(ROW_DESCRIPTIONS)) {
      expect(text.length).toBeLessThanOrEqual(ROW_DESCRIPTION_MAX);
    }
    // Panel layers has its name from its own page.
    expect([...Object.keys(ROW_NAMES), 'layers'].sort()).toEqual(Object.keys(ROW_DESCRIPTIONS).sort());
  });
  it('Border width is a drop-down of every border width by its label, then "Same as template", and opens no page', () => {
    expect(BORDER_WIDTH_CHOICES).toEqual([...BORDER_WIDTHS.map(w => ({value: w.size, label: w.label})), {value: SAME_AS_TEMPLATE, label: 'Same as template'}]);
    // The value of "Same as template" is never a width.
    expect(BORDER_WIDTHS.some(w => (w.size as unknown) === SAME_AS_TEMPLATE)).toBe(false);
    expect(BORDER_WIDTH_CHOICES.map(c => c.label)).toContain(DEFAULT_BORDER_WIDTH.label);
    expect(SUBPAGE_TITLES).toEqual({layout: 'Layout', layer: 'Layer'});
    expect('width' in SUBPAGE_TITLES).toBe(false);
  });
  it('Border width shows the width of what is selected; "Mixed" or a width it does not offer stands first in the list (TASK-0061)', () => {
    expect(borderWidthRow(576, true)).toEqual({value: 0.5, choices: BORDER_WIDTH_CHOICES});
    expect(borderWidthRow(SAME_AS_TEMPLATE, true)).toEqual({value: SAME_AS_TEMPLATE, choices: BORDER_WIDTH_CHOICES});
    const drawn = BORDER_WIDTH_CHOICES.slice(0, -1);
    expect(borderWidthRow(960, false)).toEqual({value: 0.8, choices: drawn});
    expect(borderWidthRow(null, false)).toEqual({value: null, choices: drawn});
    expect(borderWidthRow('mixed', false)).toEqual({value: NO_PICK, choices: [{value: NO_PICK, label: MIXED_LABEL}, ...drawn]});
    // 3 px has a name of its own; 8 px has none.
    expect(borderWidthRow(288, false).choices[0]).toEqual({value: NO_PICK, label: '0.2'});
    expect(borderWidthRow(768, false).choices[0]).toEqual({value: NO_PICK, label: '8 px'});
  });
  it('the message line states the width "Same as template" falls back to (TASK-0031)', () => {
    expect(templateFallbackLine(6)).toBe('No template border found here: new lines are 6 px.');
    expect(templateFallbackLine(4)).toBe('No template border found here: new lines are 4 px.');
  });
  it('starts on the choices the owner asked for', () => {
    expect(ACROSS_DEFAULT).toBe('keep');
    expect(PANELS_LAYER_NAME).toBe('Panels');
    expect(DRAW_BUTTON_LABEL).toBe('Draw');
  });
  it('the working page has the rows Border width, Border colour and Gaps', () => {
    expect(MAIN_PAGE_ROWS).toEqual(['width', 'colour', 'gap']);
    expect(ROW_DESCRIPTIONS.margin).toBe('On a page with no panels, the space between each edge of the page and the new panels.');
    expect(ROW_DESCRIPTIONS.margin.length).toBeLessThanOrEqual(ROW_DESCRIPTION_MAX);
  });
  it('the Margins row has its four sides in page pixels', () => {
    expect(MARGIN_SIDE_NAMES).toEqual({top: 'Top', left: 'Left', bottom: 'Bottom', right: 'Right'});
    expect(marginLabel(120)).toBe('120 px');
    expect(ROW_NAMES.margin).toBe('Margins');
  });
  it('says what is planned, and what a planned clear removes', () => {
    expect(plannedLine({splits: 0, merges: 0, clears: 0, items: 0})).toBe('');
    expect(plannedLine({splits: 1, merges: 1, clears: 2, items: 3})).toBe('Planned: 1 split, 1 merge and 2 clears (3 items). Tap Draw to put them on the note.');
    expect(plannedLine({splits: 2, merges: 0, clears: 0, items: 0})).toBe('Planned: 2 splits. Tap Draw to put them on the note.');
    expect(clearCountLabel(1)).toBe('1 to clear');
    expect(clearPageCountLine(1, 2)).toBe('Draw removes 1 item from 2 panels.');
  });
  it('draws a progress bar of 20 squares', () => {
    expect(progressBar(0)).toBe('□'.repeat(20));
    expect(progressBar(0.5)).toBe('■'.repeat(10) + '□'.repeat(10));
  });
  it('leaves out the steps a flow does not take', () => {
    const all = drawShare('draw', 0.5, 0, 8, false);
    const fewer = drawShare('draw', 0.5, 0, 8, false, true, ['remove']);
    expect(fewer).toBeGreaterThan(all);
  });
});

describe('lasso box', () => {
  it('is null unless it is four numbers that make a box', () => {
    expect(lassoBox({left: 100, top: 200, right: 300, bottom: 600})).toEqual({left: 100, top: 200, right: 300, bottom: 600});
    expect(lassoBox(null)).toBeNull();
    expect(lassoBox({left: 'a'})).toBeNull();
  });
});

describe('keeping the tablet awake', () => {
  it('holds 300 s when the length is unknown, and logs with CPTIME', () => {
    expect(holdMs(null)).toBe(300_000);
    expect(holdPattern(300_000)).toEqual([300_000, 1]);
    expect(awakeAskedLine(300_000)).toBe('CPTIME awake: asked for 300 s');
  });
  it('clamps and asks again under 30 s', () => {
    expect(holdMs(1)).toBe(60_000);
    expect(holdMs(100000)).toBe(600_000);
    expect(asksAgain(1000 + 29_000, 1000)).toBe(true);
    expect(asksAgain(1000 + 31_000, 1000)).toBe(false);
  });
});


describe('the log lines of what Draw planned and what is on the page', () => {
  it('gives a black line its tag, both ends, its width in pixels and pen units, and its colour', () => {
    const black = {a: {x: 774, y: 707}, b: {x: 774, y: 1254}, white: false, widthPx: 10, units: 960, penColor: 0};
    expect(plannedLineLogLine(black, 'cp1|k3x9a2|b1')).toBe('CPTIME plan: black line cp1|k3x9a2|b1 (774,707)-(774,1254), 10 px, 960 units, colour 0');
  });
  it('gives a white mark the same, with two decimals at most', () => {
    const white = {a: {x: 786.25, y: 710.5}, b: {x: 800.125, y: 710.5}, white: true, widthPx: 14.0004, units: 1344, penColor: 254};
    expect(plannedLineLogLine(white, 'cp1|k3x9a2|w1')).toBe('CPTIME plan: white mark cp1|k3x9a2|w1 (786.25,710.5)-(800.13,710.5), 14 px, 1344 units, colour 254');
  });
  it('gives a line taken away its old tag, both ends and its width, and no colour', () => {
    const old = {kind: 'page' as const, ref: 7, tag: 'cp1|aaaaaa|b2', a: {x: 774, y: 707}, b: {x: 774, y: 1254}, widthPx: 10, units: 960};
    expect(takenLineLogLine(old)).toBe('CPTIME plan: line taken away cp1|aaaaaa|b2 (774,707)-(774,1254), 10 px, 960 units');
  });
  it('gives an element of this plugin on the page its tag, ends, penWidth, thickness, penColor, numInPage and layerNum', () => {
    const el = {
      userData: 'cp1|k3x9a2|w1',
      numInPage: 12,
      layerNum: 1,
      thickness: 1344,
      geometry: {type: 'straightLine', points: [{x: 786, y: 710.5}, {x: 800, y: 710.5}], penWidth: 1344, penColor: 254},
    };
    expect(ownElementLogLine(el)).toBe('CPTIME on page: cp1|k3x9a2|w1 (786,710.5)-(800,710.5), penWidth 1344, thickness 1344, penColor 254, numInPage 12, layerNum 1');
  });
  it('writes "none" for a number the device left out, and counts the points when there are more than two', () => {
    const el = {userData: 'cp2|k3x9a2|b4', geometry: {points: [{x: 1, y: 2}, {x: 3, y: 4}, {x: 5, y: 6}]}};
    expect(ownElementLogLine(el)).toBe('CPTIME on page: cp2|k3x9a2|b4 (1,2)-(5,6) (3 points), penWidth none, thickness none, penColor none, numInPage none, layerNum none');
    expect(ownElementLogLine({userData: 'cp1|k3x9a2|b1', geometry: null})).toBe(
      'CPTIME on page: cp1|k3x9a2|b1 no points, penWidth none, thickness none, penColor none, numInPage none, layerNum none',
    );
  });
  it('writes nothing for the user\'s drawing or another plugin\'s tag', () => {
    const pts = {points: [{x: 0, y: 0}, {x: 10, y: 0}]};
    expect(ownElementLogLine({userData: '', geometry: pts})).toBeNull();
    expect(ownElementLogLine({userData: 'fg1|k3x9a2|p1', geometry: pts})).toBeNull();
    expect(ownElementLogLine({userData: 'tone-fill', geometry: pts})).toBeNull();
  });
});

describe('the page "Layer" (TASK-0098)', () => {
  it('turns a pick into the choice Draw takes: a layer of the page, or a new one with the typed name', () => {
    const layers = [L(1, 'Panels'), main, bg];
    expect(layerChoiceOf('new', 'Borders')).toEqual({kind: 'new', name: 'Borders'});
    expect(layerChoiceOf(1, 'Borders')).toEqual({kind: 'existing', layerId: 1});
    expect(resolveLayerChoice(layers, layerChoiceOf('new', freshLayerName(layers)))).toEqual({layerId: 2, name: 'Panels 2', exists: false});
    // A typed name the page already has means that layer.
    expect(resolveLayerChoice(layers, layerChoiceOf('new', ' Panels '))).toEqual({layerId: 1, name: 'Panels', exists: true});
  });
  it('the row shows the name of the layer, or the name the new layer will get', () => {
    const layers = [L(1, 'Sketch'), main, bg];
    expect(layerRowValue(1, 'Panels', layers)).toBe('Sketch');
    expect(layerRowValue('new', ' Panels ', layers)).toBe('Panels');
    expect(layerRowValue('new', '  ', layers)).toBe('+ New layer');
  });
  it('an empty name for a new layer gets its own sentence, also on a page with no free layer', () => {
    expect(layerProblem([main, bg], {kind: 'new', name: ' '})).toBe('Give the new layer a name.');
    expect(layerProblem([L(3), L(2), L(1), main, bg], {kind: 'new', name: 'X'})).toBe(NO_FREE_LAYER_MESSAGE);
    expect(layerProblem([main, bg], {kind: 'new', name: 'X'})).toBeNull();
  });
});

describe('the log lines of a planned Grid, layout and merge', () => {
  it('one line per Grid or layout planned: the way, the counts, the lines planned and the earlier changes shown', () => {
    expect(splitPreviewLogLine({kind: 'grid', across: 2, down: 1}, {split: 1, left: 0, black: 2, white: 2, taken: 0, earlier: 1})).toBe(
      'CPTIME split preview: grid 2 across 1 down, 1 split, 0 left, 2 black lines, 2 white marks, 0 taken away, 1 earlier change shown',
    );
    expect(splitPreviewLogLine(null, {split: 0, left: 0, black: 0, white: 0, taken: 0, earlier: 0})).toBe(
      'CPTIME split preview: none, 0 split, 0 left, 0 black lines, 0 white marks, 0 taken away, 0 earlier changes shown',
    );
    // A panel with a slanted side split (TASK-0037): the line says how many, after the number split.
    expect(splitPreviewLogLine({kind: 'grid', across: 2, down: 1}, {split: 1, left: 0, black: 8, white: 0, taken: 4, earlier: 1, slanted: 1})).toBe(
      'CPTIME split preview: grid 2 across 1 down, 1 split, 1 with a slanted side, 0 left, 8 black lines, 0 white marks, 4 taken away, 1 earlier change shown',
    );
    // A slanted side of the template or the user's drawing: the line says how many of the white marks are slanted (TASK-0067).
    expect(splitPreviewLogLine({kind: 'grid', across: 2, down: 1}, {split: 1, left: 0, black: 8, white: 3, whiteSlanted: 1, taken: 0, earlier: 0, slanted: 1})).toBe(
      'CPTIME split preview: grid 2 across 1 down, 1 split, 1 with a slanted side, 0 left, 8 black lines, 3 white marks (1 slanted), 0 taken away, 0 earlier changes shown',
    );
    expect(splitWayLogText({kind: 'layout', layout: 'grid2x2'})).toBe('layout grid2x2');
    expect(splitWayLogText({kind: 'tap', cuts: [{direction: 'stacked', from: 0.4167, to: 0.4167}]})).toBe('tap horizontal, 1 cut at 0.42');
    expect(splitWayLogText({kind: 'tap', cuts: [{direction: 'sideBySide', from: 0.25, to: 0.25}, {direction: 'sideBySide', from: 0.6, to: 0.7}]})).toBe('tap vertical, 2 cuts at 0.25 and 0.6 to 0.7');
    expect(splitWayLogText({kind: 'tap', cuts: []})).toBe('tap, 0 cuts');
    // Cuts both ways: each direction with its own cuts (TASK-0036).
    expect(
      splitWayLogText({
        kind: 'tap',
        cuts: [
          {direction: 'stacked', from: 0.5, to: 0.5},
          {direction: 'sideBySide', from: 0.25, to: 0.25},
          {direction: 'sideBySide', from: 0.6, to: 0.6},
        ],
      }),
    ).toBe('tap 3 cuts, vertical at 0.25 and 0.6, horizontal at 0.5');
  });
  it('one line per merge (TASK-0037): the panels, the slanted gaps, the lines planned and taken away, or why it was refused', () => {
    expect(mergeLogLine(2, {slantedGaps: 1, black: 2, white: 0, taken: 6})).toBe('CPTIME merge: 2 panels, 1 slanted gap, 2 black lines, 0 white marks, 6 taken away');
    expect(mergeLogLine(3, {slantedGaps: 0, black: 1, white: 2, taken: 0})).toBe('CPTIME merge: 3 panels, 0 slanted gaps, 1 black line, 2 white marks, 0 taken away');
    expect(mergeLogLine(2, {slantedGaps: 1, black: 2, white: 4, whiteSlanted: 2, taken: 0})).toBe(
      'CPTIME merge: 2 panels, 1 slanted gap, 2 black lines, 4 white marks (2 slanted), 0 taken away',
    );
    expect(mergeLogLine(2, {message: SLANTED_NOT_OWN_MESSAGE})).toBe('CPTIME merge: 2 panels, refused: ' + SLANTED_NOT_OWN_MESSAGE);
  });
  it('the sentences that say why a panel cannot be split, in plain words', () => {
    expect(SLANTED_NOT_OWN_MESSAGE).toBe('This panel has a slanted side that could not be measured as one straight border of even width, so it cannot be split or merged.');
    expect(NOT_RECTANGLE_MESSAGE).toBe('This panel does not have four straight sides, so it cannot be split. It can be merged or cleared.');
  });
});

describe('a line snaps and shows its position (TASK-0038)', () => {
  it('the two ends of a line have names, and a position is in whole pixels', () => {
    expect(POSITION_END_NAMES.sideBySide).toEqual({from: 'Top end', to: 'Bottom end'});
    expect(POSITION_END_NAMES.stacked).toEqual({from: 'Left end', to: 'Right end'});
    expect(positionLabel(411.6)).toBe('412 px');
    expect(positionLabel(null)).toBe('–');
  });
  it('the message line names where a snapped line lies', () => {
    expect(lineSnappedLine('middle', null)).toBe('The line is in the middle.');
    expect(lineSnappedLine('third', null)).toBe('The line is at one third.');
    expect(lineSnappedLine('two-thirds', null)).toBe('The line is at two thirds.');
    expect(lineSnappedLine('gap', null)).toBe('The line is in line with another gap.');
    expect(lineSnappedLine('corner', null)).toBe('One end is in line with a gap or a corner.');
    expect(lineSnappedLine('border', null)).toBe('The line is in line with the outer border of another panel.');
    expect(lineSnappedLine(null, null)).toBe('');
  });
});

describe('Remove and a new border style (TASK-0039, TASK-0040)', () => {
  it('the main page counts removals and border style changes in its planned line', () => {
    expect(plannedLine({splits: 0, merges: 0, removals: 1, styles: 0, clears: 0, items: 0})).toBe('Planned: 1 removal. Tap Draw to put them on the note.');
    expect(plannedLine({splits: 1, merges: 0, removals: 2, styles: 1, clears: 0, items: 0})).toBe('Planned: 1 split, 2 removals and 1 border style change. Tap Draw to put them on the note.');
  });

  it('a moved border and a side to the page edge: the distance label and the planned line (TASK-0041, TASK-0042)', () => {
    expect([0, 24, -12, 3.6].map(moveLabel)).toEqual(['0 px', '+24 px', '−12 px', '+4 px']);
    expect(plannedLine({splits: 0, merges: 0, moves: 1, edges: 2, clears: 0, items: 0})).toBe('Planned: 1 border move and 2 sides to the page edge. Tap Draw to put them on the note.');
  });

  it('the sentences of Remove and Border style', () => {
    expect(SELECT_PANEL_FIRST_MESSAGE).toBe('Select a panel on the main page first.');
    expect(SHARED_SIDE_STAYS_MESSAGE).toBe('One side is also the border of the panel next to it, so it stays. Merge the two panels to remove it.');
    expect(NOT_FOUR_REMOVE_MESSAGE).toBe('The border of this panel is not straight, so it cannot be taken off.');
    expect(NOTHING_DRAWN_MESSAGE).toBe('Comic Panels has drawn nothing on the ticked layers, so there is nothing to take away.');
    expect(TEMPLATE_PANELS_STAY_MESSAGE).toBe("The template's panels stay. Select them and choose Border off to cover their borders in white.");
    expect(SHARED_SIDE_STYLE_MESSAGE).toBe('One side is shared with the panel next to it, so it changes for both.');
    expect(NOT_FOUR_STYLE_MESSAGE).toBe('This panel does not have four straight sides, so only the lines Comic Panels drew can change.');
    expect(SAME_STYLE_MESSAGE).toBe('The borders already have this width and colour.');
  });

  it('one device log line per change of drawn borders', () => {
    expect(editPreviewLogLine('remove selected panels', 1, {black: 0, white: 4, taken: 0})).toBe('CPTIME edit preview: remove selected panels, 1 panel, 0 black lines, 4 white marks, 0 taken away');
    expect(editPreviewLogLine('remove all panels', 0, {message: NOTHING_DRAWN_MESSAGE})).toBe('CPTIME edit preview: remove all panels, 0 panels, nothing planned: ' + NOTHING_DRAWN_MESSAGE);
  });

  it("this plugin's white marks on the ticked layers are listed, and findOwnLine finds one only when asked for a white mark", () => {
    const el = (ref: number, userData: string, penColor: number, layerNum = 1) => ({
      ref,
      el: {layerNum, numInPage: ref, userData, geometry: {points: [{x: 10, y: 20}, {x: 110, y: 20}], penColor, penWidth: 1344}},
      points: [{x: 10, y: 20}, {x: 110, y: 20}],
      white: penColor === WHITE_PEN,
      order: ref,
      straight: true,
      widthPx: 14,
    });
    const elements = [el(0, writeTag('aaaaaa', 'w1'), WHITE_PEN), el(1, writeTag('aaaaaa', 'b1'), 0), el(2, '', WHITE_PEN), el(3, writeTag('aaaaaa', 'w2'), WHITE_PEN, 2)];
    const marks = ownWhiteMarks(elements as never, new Set([1]));
    expect(marks.map(m => [m.kind === 'page' ? m.ref : -1, m.white])).toEqual([[0, true]]);
    const list = elements.map(e => e.el);
    const mark = {tag: writeTag('aaaaaa', 'w1'), a: {x: 10, y: 20}, b: {x: 110, y: 20}};
    expect(findOwnLine(list, mark)).toBe(-1);
    expect(findOwnLine(list, {...mark, white: true})).toBe(0);
    expect(findOwnLine(list, {tag: writeTag('aaaaaa', 'b1'), a: mark.a, b: mark.b, white: true})).toBe(-1);
  });
});
