/**
 * TASK-0131 and TASK-0132, the rules with no device: which white "Layer on top" still draws, when the band warns that an old
 * border stays in sight, and when it says that undo will not take a Draw back. The page is the template of six panels of
 * `testing/templatePage.ts`.
 */
import {plannedLines, removedPageLines} from '../src/edits';
import {foreseenNoUndo, oldBordersInSight, sightOf, whiteKeeper} from '../src/drawWhite';
import {sameGaps} from '../src/layouts';
import {PEN_UNITS_PER_PX} from '../src/pixels';
import {noUndoWarning, oldBorderWarning, writeTag} from '../src/plan';
import {addRequest, borderSides, everySideKnown, planChanges, planPanels, type RequestDraft} from '../src/requests';
import {nextShapeMark, readShapeMark, SHAPE_MARK_EVERY_PART} from '../src/shapeMark';
import type {Point} from '../src/geometry';
import {planOf, templateKindPage} from '../testing/coverPage';
import {SIZE, templatePanels} from '../testing/templatePage';

const page = templateKindPage('panels');
const rects = templatePanels();
const mid = (i: number): Point => ({x: (rects[i].left + rects[i].right) / 2, y: (rects[i].top + rects[i].bottom) / 2});
const panelOf = (l: number, t: number, r: number, b: number) => ({corners: [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}], widths: [6, 6, 6, 6]});
const PANEL = panelOf(100, 100, 700, 900);
const across = (y: number, widthPx = 8) => ({a: {x: 100, y}, b: {x: 700, y}, widthPx});

describe('the white "Layer on top" still draws', () => {
  it('is none that crosses a panel, all outside one and all under a black line', () => {
    const keeps = whiteKeeper([PANEL], [across(100)]);
    expect(keeps(across(500))).toBe(false);
    expect(keeps(across(950))).toBe(true);
    expect(keeps(across(100, 8))).toBe(true);
    expect(whiteKeeper([], [])(across(500))).toBe(false);
  });
});

describe('an old border in sight', () => {
  const layers = [{layerId: 0, name: 'Main Layer'}, {layerId: 1, name: 'Panels'}];
  const userLine = {a: {x: 100, y: 500}, b: {x: 700, y: 500}, widthPx: 6, layerId: 0, penColor: 0};
  const base = {panels: [PANEL], black: [], places: [across(500)], ink: null, userLines: [], layers};

  it("names the user's layer, or the template, and says nothing under a black line or outside a panel", () => {
    expect(oldBordersInSight({...base, userLines: [userLine]})).toMatchObject({template: false, layers: ['Main Layer']});
    expect(oldBordersInSight({...base, ink: {ink: (_x: number, y: number) => y >= 497 && y < 503} as never})).toMatchObject({template: true, layers: []});
    expect(oldBordersInSight({...base, userLines: [userLine], black: [across(500, 8)]})).toMatchObject({template: false, layers: []});
    expect(oldBordersInSight({...base, userLines: [userLine], panels: [panelOf(100, 600, 700, 900)]})).toMatchObject({layers: []});
    expect(oldBordersInSight({...base, userLines: [userLine]}).stretches.length).toBeGreaterThan(0);
  });

  type Draft = RequestDraft extends infer D ? (D extends unknown ? Omit<D, 'panels'> : never) : never;
  const sight = (draft: Draft, points: Point[]) => {
    const done = addRequest(planOf(page), {...draft, panels: points} as RequestDraft);
    const changes = planChanges(done.plan!);
    const lines = plannedLines(changes).map(l => ({a: l.a, b: l.b, widthPx: l.units / PEN_UNITS_PER_PX, white: l.white}));
    const out = sightOf({panels: planPanels(done.plan!), lines, removed: removedPageLines(changes), items: [], sides: borderSides(done.plan!), ink: page.ink, userLines: [], layers});
    return {...out, lines, plan: done.plan!};
  };

  it('is not in sight on a layer that is hidden in the Supernote (TASK-0136)', () => {
    const seen = (hidden: number[]) =>
      sightOf({
        panels: [PANEL],
        lines: [{...across(500), white: true}, {...across(700), white: true}],
        removed: [],
        items: [],
        sides: [],
        ink: {ink: (_x: number, y: number) => y >= 497 && y < 503} as never,
        userLines: [{...userLine, a: {x: 100, y: 700}, b: {x: 700, y: 700}}],
        layers: [{layerId: -1, name: 'Background Layer'}, ...layers].map(l => ({...l, isVisible: !hidden.includes(l.layerId)})),
      }).old;
    expect(seen([])).toMatchObject({template: true, layers: ['Main Layer']});
    expect(seen([-1])).toMatchObject({template: false, layers: ['Main Layer']});
    expect(seen([0])).toMatchObject({template: true, layers: []});
    expect(seen([-1, 0])).toMatchObject({template: false, layers: [], stretches: []});
  });

  const options = {gaps: sameGaps(48), units: 768, penColor: 0};

  it('is in the template after a Merge and after Border off, and no white crosses the panel', () => {
    for (const [draft, points] of [[{kind: 'merge', options}, [mid(0), mid(1)]], [{kind: 'remove'}, [mid(0)]]] as [Draft, Point[]][]) {
      const s = sight(draft, points);
      expect(s.old.template).toBe(true);
      // What white is left is only the stubs past the corners.
      const whites = s.lines.filter(l => l.white && s.keeps(l));
      expect(whites.filter(l => Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y) > 16 && l.a.y > rects[0].top + 20 && l.a.y < rects[0].bottom - 20)).toEqual([]);
    }
  });

  it('is not there after a Grid, which covers nothing old', () => {
    expect(sight({kind: 'grid', across: 2, down: 1, options}, [mid(0)]).old.template).toBe(false);
  });

  it('knows that every panel of the template page has four sides', () => {
    expect(everySideKnown(planOf(page))).toBe(true);
  });
});

describe('the warnings of the band', () => {
  it('name the template, the layer or both', () => {
    expect(oldBorderWarning({template: true, layers: []})).toBe('An old border stays: it is in the template. Hide the Background Layer.');
    expect(oldBorderWarning({template: false, layers: ['Main Layer']})).toContain('Main Layer');
    expect(oldBorderWarning({template: true, layers: ['Main Layer']})).toContain('the template and Main Layer');
    expect(oldBorderWarning({template: false, layers: []})).toBe('');
    expect(noUndoWarning(null)).toBe('');
  });

  it('give each reason known beforehand for which undo will not take a Draw back (TASK-0132)', () => {
    const tag = writeTag('dddddd', 'b1');
    const item = (userData: string, layerNum: number, a: Point, b: Point) => ({userData, layerNum, type: 700, geometry: {type: 'straightLine', points: [a, b], penColor: 0, penWidth: 576}});
    const old = item(tag, 1, {x: 100, y: 100}, {x: 700, y: 100});
    const other = item(writeTag('dddddd', 'b2'), 0, {x: 100, y: 300}, {x: 700, y: 300});
    const input = {page: SIZE, clears: 0, removed: new Set([tag]), target: {layerId: 1, exists: true}, adds: true, newLayerByFile: false, items: [old]};
    expect(foreseenNoUndo(input)).toBeNull();
    expect(foreseenNoUndo({...input, clears: 1})).toBe('clears');
    expect(foreseenNoUndo({...input, target: {layerId: 0, exists: true}})).toBe('layers');
    expect(foreseenNoUndo({...input, adds: false, removed: new Set([tag, other.userData]), items: [old, other]})).toBe('spread');
    expect(foreseenNoUndo({...input, removed: new Set(), target: {layerId: 3, exists: false}, newLayerByFile: true})).toBe('new-layer');
    const mine = {userData: '', layerNum: 1, type: 700, geometry: {type: 'straightLine', points: [{x: 300, y: 104}, {x: 400, y: 104}], penColor: 0, penWidth: 576}};
    expect(foreseenNoUndo({...input, items: [old, mine]})).toBe('neighbours');
    for (const why of ['clears', 'layers', 'spread', 'neighbours', 'new-layer'] as const) {
      expect(noUndoWarning(why)).toContain('Undo cannot take this Draw back');
    }
  });
});

describe('the mark that says the layer holds every border', () => {
  const marked = (every: boolean | undefined, part: string) => {
    const next = nextShapeMark([], SIZE, [], every);
    return next ? [{userData: writeTag('dddddd', part) + '|' + next.settings, layerNum: 1}] : [];
  };

  it('is written when what it says changes, and read back', () => {
    expect(nextShapeMark([], SIZE, [])).toBeNull();
    const on = marked(true, SHAPE_MARK_EVERY_PART);
    expect(readShapeMark(on, SIZE)).toMatchObject({every: true, layer: 1, shapes: []});
    expect(nextShapeMark(on, SIZE, [], true)).toBeNull();
    expect(nextShapeMark(on, SIZE, [])).toBeNull();
    expect(nextShapeMark(on, SIZE, [], false)).toMatchObject({layer: 1});
  });
});
