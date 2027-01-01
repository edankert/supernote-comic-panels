/**
 * TASK-0198: the lines "Layer" lays, one for each side of each panel.
 * @format
 */
import type {DrawPanels, DrawSide, OutlinedPanel} from '../src/draw-panels';
import {panelLines, replacement, templateHoldsPanels, type LaidItem} from '../src/panel-lines';
import {lineQuad, penShift, ringOf} from '../src/panel-picture';
import type {Point} from '../src/geometry';
import {panelsOfPlan} from '../testing/panelsFromPlan';
import {emptyGrid} from '../src/pixels';
import {pageLinesFor} from '../src/plan';
import {emptyPlan, type PlanPage} from '../src/requests';
import {COVER_LAYERS, PANEL_LAYER, readElement} from '../testing/coverPage';

const side = (width = 8, colour = 0): DrawSide => ({width, colour, there: true});
const box = (l: number, t: number, r: number, b: number, sides = [side(), side(), side(), side()]): OutlinedPanel => ({
  kind: 'sides',
  corners: [{x: l, y: t}, {x: r, y: t}, {x: r, y: b}, {x: l, y: b}],
  sides,
});
const draw = (...panels: OutlinedPanel[]): DrawPanels => ({width: 1920, height: 2560, panels, lines: [], kept: []});
/** The ends of the middle lines the written points stand for. */
const middles = (panels: DrawPanels) =>
  panelLines(panels).map(l => [l.a, l.b].map(q => [q.x + penShift(l.widthPx), q.y + penShift(l.widthPx)]));

it('lays one line for each side from corner to corner, on the pixels of the border', () => {
  const panel = box(104, 104, 904, 1204);
  expect(middles(draw(panel))).toEqual([
    [[104, 104], [904, 104]],
    [[904, 104], [904, 1204]],
    [[904, 1204], [104, 1204]],
    [[104, 1204], [104, 104]],
  ]);
  const top = panelLines(draw(panel))[0];
  const quad = lineQuad({a: {x: top.a.x + 1, y: top.a.y + 1}, b: {x: top.b.x + 1, y: top.b.y + 1}, width: 8});
  const ring = ringOf(panel)[0].poly;
  expect([quad[0].y, quad[2].y].sort((x, y) => x - y)).toEqual([...new Set(ring.map(q => q.y))].sort((x, y) => x - y));
});

it('gives two panels on one border one line, and several panels beside a long side one line', () => {
  expect(panelLines(draw(box(104, 104, 904, 1204), box(904, 104, 1704, 1204)))).toHaveLength(5);
  const lines = middles(draw(box(104, 104, 904, 604), box(104, 604, 904, 1204), box(904, 104, 1704, 1204)));
  expect(lines).toContainEqual([[904, 104], [904, 1204]]);
  // Top, bottom, left and right of the outer frame, and the two shared borders.
  expect(lines).toHaveLength(6);
});

it('keeps two borders that a gap parts apart', () => {
  expect(panelLines(draw(box(104, 104, 904, 1204), box(960, 104, 1704, 1204)))).toHaveLength(8);
});

it('ends a thin line at the outer edge of a wider one, and a wide line inside a thinner one', () => {
  const [top, right] = middles(draw(box(104, 104, 904, 1204, [side(8), side(16), side(8), side(8)])));
  // The top line reaches the 4 px further that the wider right side reaches, and the right side stops 4 px short.
  expect(top[1]).toEqual([908, 104]);
  expect(right[0]).toEqual([904, 108]);
});

it('lays nothing for a side without a border, and takes the nearest pen colour', () => {
  const lines = panelLines(draw(box(104, 104, 904, 1204, [{...side(), there: false}, side(8, 160), side(), side()])));
  expect(lines).toHaveLength(3);
  expect(lines[0].penColor).toBe(157);
});

const item = (tag: string, a: Point, b: Point, layerNum = 1, penWidth = 768): LaidItem => ({userData: tag, layerNum, geometry: {points: [a, b], penWidth, penColor: 0}});
const asItems = (panels: DrawPanels): LaidItem[] => panelLines(panels).map((l, i) => item('cp1|aaaaaa|b' + (i + 1), l.a, l.b));
const panel = draw(box(104, 104, 904, 1204));
const stale = item('cp1|bbbbbb|b1', {x: 400, y: 100}, {x: 400, y: 900});
const usersOwn: LaidItem = {layerNum: 1, geometry: {points: [{x: 1, y: 1}, {x: 9, y: 9}], penWidth: 300, penColor: 0}};

it('changes nothing when the page holds these lines already', () => {
  expect(replacement(panel, [...asItems(panel), usersOwn], [1], false)).toEqual({lines: [], old: []});
});

it('takes away every line of this plugin on the layer and lays every line again, and nothing of the user\'s', () => {
  const out = replacement(panel, [...asItems(panel).slice(0, 3), stale, usersOwn, item('cp1|cccccc|b1', {x: 0, y: 0}, {x: 9, y: 0}, 0)], [1], false);
  expect(out.lines).toHaveLength(4);
  expect(out.old.map(o => o.tag)).toEqual(['cp1|aaaaaa|b1', 'cp1|aaaaaa|b2', 'cp1|aaaaaa|b3', 'cp1|bbbbbb|b1']);
});

it('leaves the right lines where the layer holds drawing too, so undo still works', () => {
  const out = replacement(panel, [...asItems(panel).slice(0, 3), stale, usersOwn], [1], true);
  expect(out.lines).toHaveLength(1);
  expect(out.old.map(o => o.tag)).toEqual(['cp1|bbbbbb|b1']);
});

it('knows when a border of the panels lies in the template (TASK-0200)', () => {
  const panels = draw(box(104, 104, 904, 1204));
  expect(templateHoldsPanels(panels, {width: 1920, height: 2560, ink: (_x, y) => y >= 101 && y < 108})).toBe(true);
  expect(templateHoldsPanels(panels, {width: 1920, height: 2560, ink: () => false})).toBe(false);
  expect(templateHoldsPanels(panels, {width: 1920, height: 2560, ink: (x, y) => x > 400 && x < 420 && y > 101 && y < 108})).toBe(false);
});

it.each([
  [1920, 2560],
  [2560, 1920],
])('reads a %d x %d page after "Replace" as the same panels, all on the layer, with nothing left to lay (TASK-0200)', (width, height) => {
  const size = {width, height};
  const sides = [side(), side(), side(), side()];
  const half = width / 2;
  const laid: DrawPanels = {width, height, panels: [box(104, 104, half - 28, height - 104, sides), box(half + 28, 104, width - 104, height - 104, sides)], lines: [], kept: []};
  const elements = panelLines(laid).map((l, i) => readElement(l.a, l.b, l.units, {tag: 'cp1|abc123|b' + (i + 1), ref: i + 1, penColor: l.penColor}));
  // The background is white now, so the panels come from the lines on the layer alone.
  const ticked = new Set([PANEL_LAYER]);
  const lines = pageLinesFor(emptyGrid(size), size, elements, ticked, COVER_LAYERS);
  const page: PlanPage = {walls: lines.without(new Set()), lines, size, margin: {left: 0, top: 0, right: 0, bottom: 0}, planOn: 'outlines'};
  const read = panelsOfPlan({plan: emptyPlan(page), elements, ticked, userBorders: [], oldBackground: false});
  expect(read.panels).toHaveLength(2);
  read.panels.forEach(panel => {
    const was = laid.panels.find(x => x.kind === 'sides' && panel.kind === 'sides' && Math.abs(x.corners[0].x - panel.corners[0].x) <= 1) as OutlinedPanel;
    expect(panel.kind).toBe('sides');
    (panel as OutlinedPanel).corners.forEach((c, i) => expect(Math.hypot(c.x - was.corners[i].x, c.y - was.corners[i].y)).toBeLessThanOrEqual(1.5));
  });
  const again = replacement(
    read,
    elements.map(e => e.el as LaidItem),
    [PANEL_LAYER],
    false,
  );
  expect(again).toEqual({lines: [], old: []});
});

