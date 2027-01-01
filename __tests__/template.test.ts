import {
  CANNOT_UNDO_MESSAGE,
  OLD_BACKGROUND_OUT_MESSAGE,
  DEFAULT_DRAW_AS,
  DEFAULT_PAGE,
  LINES_ONLY_MESSAGE,
  BAND_NOTE_REFUSAL,
  THIN_BORDER_UNITS,
  freeTemplateName,
  goesInPicture,
  makesNoTemplate,
  pictureBackground,
  pictureCopyPlan,
  drawChoices,
  HIDDEN_BACKGROUND_LINE,
  startTemplateChoices,
  stoppedAtWords,
  templateAddsNothing,
  templateNotes,
  templatePicturePath,
  templateDrawLine,
  templateReportLine,
  thinBorderCount,
  thinBorderLine,
  type TemplateElement,
  DRAW_ERROR_TEXT,
  LINES_LEFT_TEXT,
  NOT_SHOWN_TEXT,
  NO_BACKUP_TEXT,
  NO_BACKUP_LINES_TEXT,
  LAYERS_LEFT_TEXT,
  CHECK_LAYERS_TEXT,
  NOTE_REFUSAL_TEXT,
  unfinishedRunText,
  EXTRA_PAGE_TEXT,
  LAYER_NOT_MOVED_TEXT,
  LINES_ONLY_DONE_TEXT,
  NOTHING_CHANGED_TEXT,
  OLD_LINES_STAYED_TEXT,
  PAGE_MOVED_ON_TEXT,
  PAGE_UNKNOWN_TEXT,
  PART_DONE_TEXT,
  REMOVED_NOT_DRAWN_TEXT,
  UNDO_LINES_TEXT,
  WRONG_LAYER_TEXT,
  drawUnfinished,
  templateUnfinished,
  type TemplateReport,
} from '../src/template';
import {sameGaps, sameMargins} from '../src/layouts';
import type {DrawPlanReport, Layer} from '../src/plan';
import {emptyGrid} from '../src/pixels';
import {addRequest, emptyPlan, pressed, undoPress} from '../src/requests';

const LAYERS: Layer[] = [
  {name: 'Main Layer', layerId: 0},
  {name: 'Panels', layerId: 1},
  {name: 'Ink', layerId: 2},
  {name: 'Background Layer', layerId: -1},
];
/** The Panel layers ticked on the main page: Panels and the Background Layer. */
const PANEL_LAYERS = [1, -1];

let num = 0;
/** One of this plugin's border lines, 6 px (576 units) unless given. */
const border = (layerNum: number, penWidth = 576): TemplateElement => ({type: 700, numInPage: num++, layerNum, userData: 'cp1|abc123|b' + num, geometry: {penWidth, penColor: 0}});
/** One of this plugin's white marks. */
const white = (layerNum: number): TemplateElement => ({type: 700, numInPage: num++, layerNum, userData: 'cp1|abc123|w' + num, geometry: {penWidth: 960, penColor: 254}});
/** A pen stroke of the user's, with points. */
const userStroke = (layerNum: number, extra: Partial<TemplateElement> = {}): TemplateElement => ({type: 0, numInPage: num++, layerNum, userData: '', stroke: {penColor: 0}, pointCount: 40, contourCount: 12, ...extra});
/** A straight line the user drew with Smart Straight Line. */
const userLine = (layerNum: number): TemplateElement => ({type: 700, numInPage: num++, layerNum, userData: '', geometry: {penWidth: 192, penColor: 0}});

beforeEach(() => {
  num = 0;
});

describe('TASK-0046', () => {
  describe('what goes into the picture', () => {
    it('keeps only the plugin\'s lines and white marks on a Panel layer, and empties the other layers whole', () => {
      const page = [border(1), white(1), userStroke(1), userLine(1), border(1), userStroke(2), userStroke(0), border(2)];
      expect(page.map(el => goesInPicture(el, PANEL_LAYERS))).toEqual([true, true, false, false, true, false, false, false]);
      const plan = pictureCopyPlan(page, LAYERS, PANEL_LAYERS);
      expect(plan).toEqual({clearLayerIds: [0, 2], deleteNums: [2, 3], kept: 3, unreadable: 0});
    });

    it('takes a tag of another plugin, or no tag, for the user\'s drawing', () => {
      const other: TemplateElement = {type: 700, numInPage: 1, layerNum: 1, userData: 'tg1|abc123|b1', geometry: {penWidth: 576}};
      const tone: TemplateElement = {type: 0, numInPage: 2, layerNum: 1, userData: 'tone-fill', pointCount: 3, contourCount: 1};
      expect(goesInPicture(other, PANEL_LAYERS)).toBe(false);
      expect(goesInPicture(tone, PANEL_LAYERS)).toBe(false);
    });

    it('leaves out the plugin\'s lines on a layer that is not ticked', () => {
      const plan = pictureCopyPlan([border(1), border(2)], LAYERS, [1]);
      expect(plan.clearLayerIds).toEqual([0, 2]);
      expect(plan.kept).toBe(1);
    });

    it('counts an item with no number on a layer that keeps lines as unreadable', () => {
      const plan = pictureCopyPlan([border(1), {type: 0, layerNum: 1, pointCount: 3, contourCount: 1}], LAYERS, PANEL_LAYERS);
      expect(plan.unreadable).toBe(1);
    });
  });

  describe('the name', () => {
    it('turns characters a file name cannot hold into "-", and falls back on Comic Panels when nothing is left', () => {
      expect(freeTemplateName('a\\b\u0007c.png', [])).toBe('a-b-c');
      expect(freeTemplateName('   ', [])).toBe('Comic Panels');
    });

    it('gets " (2)", " (3)" when the name is taken, whatever the capitals', () => {
      expect(freeTemplateName('Chapter 2 p5', ['Other.png'])).toBe('Chapter 2 p5');
      expect(freeTemplateName('Chapter 2 p5', ['chapter 2 P5.png'])).toBe('Chapter 2 p5 (2)');
      expect(freeTemplateName('Chapter 2 p5', ['Chapter 2 p5.png', 'Chapter 2 p5 (2).png', 'Chapter 2 p5 (3)'])).toBe('Chapter 2 p5 (4)');
    });

    it('puts the picture in MyStyle/Comic Panels with Save as template Yes, and in the plugin folder with No', () => {
      expect(templatePicturePath('Chapter 2 p5', true, '/data/plugin/')).toBe('/storage/emulated/0/MyStyle/Comic Panels/Chapter 2 p5.png');
      expect(templatePicturePath('Chapter 2 p5', false, '/data/plugin/')).toBe('/data/plugin/template.png');
    });
  });

  describe('which choices go together', () => {
    it('starts on Template, and a Draw updates the open page and writes no file to MyStyle (TASK-0090, TASK-0095, TASK-0209)', () => {
      expect(DEFAULT_DRAW_AS).toBe('template');
      expect(DEFAULT_PAGE).toBe('update');
      expect(startTemplateChoices('Chapter 2 p5')).toEqual({drawAs: 'template', name: 'Chapter 2 p5', save: false, page: 'update'});
      const choices = drawChoices('template', null);
      expect(choices).toEqual({drawAs: 'template', name: '', save: false, page: 'update'});
      expect(makesNoTemplate(choices)).toBe(false);
    });

    it('makes no template where the background cannot be changed, and updates again where it can (TASK-0122, TASK-0209)', () => {
      const refused = drawChoices('template', 'not offered');
      expect(refused).toEqual({drawAs: 'template', name: '', save: false, page: 'none'});
      expect(makesNoTemplate(refused)).toBe(true);
      expect(makesNoTemplate(drawChoices('lines', 'not offered'))).toBe(false);
      expect(drawChoices('template', null).page).toBe('update');
    });

    it('a refusal names the two ways left, "Layer" and Templates (TASK-0209)', () => {
      // The band shows the first and the third one after the other, so the ways stand there once.
      for (const text of [NOTE_REFUSAL_TEXT, `${BAND_NOTE_REFUSAL} ${LINES_ONLY_MESSAGE}`]) {
        expect(text.match(/"Layer".*?Templates/g)).toHaveLength(1);
        expect(text).not.toMatch(/Update this page|Add an empty page/);
      }
    });

    it('makes no template only with Draw as Template, Page No change and Save as template No', () => {
      const base = {drawAs: 'template', name: 'x', save: false, page: 'none'} as const;
      expect(makesNoTemplate(base)).toBe(true);
      expect(makesNoTemplate({...base, drawAs: 'lines'})).toBe(false);
      expect(makesNoTemplate({...base, save: true})).toBe(false);
      expect(makesNoTemplate({...base, page: 'update'})).toBe(false);
      expect(makesNoTemplate({...base, page: 'add'})).toBe(false);
    });
  });

  describe('borders under 4 px', () => {
    it('counts the plugin\'s border lines under 4 px on the Panel layers, not its white marks or other lines', () => {
      const thin = {...border(1, 288)};
      const thinWhite: TemplateElement = {...white(1), geometry: {penWidth: 192, penColor: 254}};
      const page = [thin, border(1, 288), border(1, THIN_BORDER_UNITS), border(1), thinWhite, border(2, 288), userLine(1)];
      expect(THIN_BORDER_UNITS).toBe(384);
      expect(thinBorderCount(page, PANEL_LAYERS)).toBe(2);
    });

    it('takes the width from thickness when the line has no pen width', () => {
      const el: TemplateElement = {type: 700, numInPage: 1, layerNum: 1, userData: 'cp1|abc123|b1', thickness: 288, geometry: {penColor: 0}};
      expect(thinBorderCount([el], PANEL_LAYERS)).toBe(1);
    });

    it('says how many there are in one sentence', () => {
      expect(thinBorderLine(0)).toBeNull();
      expect(thinBorderLine(1)).toBe('1 border under 4 px will not count as a panel border in the new template.');
      expect(thinBorderLine(2)).toBe('2 borders under 4 px will not count as panel borders in the new template.');
    });
  });

  describe('the texts', () => {
    it('says that Draw replaces the page and undo cannot take it back with "Template", then why it is refused, then the thin borders', () => {
      const choices = startTemplateChoices('x');
      expect(templateNotes(choices, null, 0)).toEqual([CANNOT_UNDO_MESSAGE]);
      expect(CANNOT_UNDO_MESSAGE).toBe(
        "Draw replaces this page's background with the panels. The Supernote's undo cannot take this back.",
      );
      expect(templateNotes({...choices, page: 'add'}, 'Refused.', 2)).toEqual(['Refused.', thinBorderLine(2)]);
      expect(templateNotes({...choices, drawAs: 'lines', page: 'update'}, 'Refused.', 2)).toEqual([]);
    });

    it('says that Draw is off when the background cannot be changed and Save is No, and leaves out the background sentence (TASK-0095)', () => {
      const settled = drawChoices('template', 'Refused.');
      expect(LINES_ONLY_MESSAGE).toBe('Draw is off. Choose "Layer", or save the page under Templates.');
      expect(templateNotes(settled, null, 0)).toEqual([LINES_ONLY_MESSAGE]);
      expect(templateNotes(settled, null, 1, 'white')).toEqual([LINES_ONLY_MESSAGE, thinBorderLine(1)]);
      expect(templateNotes({...settled, save: true}, null, 0)).toEqual([]);
    });

    it('makes no page when only a clear is planned and nothing goes into the background (TASK-0135)', () => {
      const facts = {choices: startTemplateChoices(''), changes: [{kind: 'clear'}], ownLines: false, userBorders: false};
      expect(templateAddsNothing(facts)).toBe(true);
      expect(templateAddsNothing({...facts, changes: [{kind: 'clear'}, {kind: 'split'}]})).toBe(false);
      // Nothing planned: no clear to do on its own, so nothing changes about such a page.
      expect(templateAddsNothing({...facts, changes: []})).toBe(false);
      expect(templateAddsNothing({...facts, ownLines: true})).toBe(false);
      expect(templateAddsNothing({...facts, userBorders: true})).toBe(false);
      // Not looked yet: the band warns of the page.
      expect(templateAddsNothing({...facts, userBorders: null})).toBe(false);
      expect(templateAddsNothing({...facts, choices: {...facts.choices, page: 'add'}})).toBe(false);
      expect(templateAddsNothing({...facts, choices: {...facts.choices, drawAs: 'lines'}})).toBe(false);
    });

    it('names no template in any sentence of a run that saved none, in the good ending and in a failed one (TASK-0102)', () => {
      const unsaved = {name: 'Secret name', saved: false};
      const done = templateReportLine({...unsaved, outcome: 'done', page: 'update'});
      expect(done).toBe('This page now has the panels as its background.');
      expect(templateDrawLine(null, {...unsaved, outcome: 'done', page: 'update'})).not.toContain('Secret name');
      const failed = templateReportLine({...unsaved, outcome: 'wrong-background', page: 'update'});
      expect(failed).not.toContain('Secret name');
      expect(templateDrawLine(null, {...unsaved, outcome: 'wrong-background', page: 'update'})).not.toContain('Secret name');
      // With Save Yes the name is named, as before.
      expect(templateReportLine({name: 'Secret name', saved: true, outcome: 'done', page: 'none'})).toContain('"Secret name"');
    });

    it('promises no name in the row texts or the notes before Draw while Save is No (TASK-0102)', () => {
      const start = startTemplateChoices('Secret name');
      expect(templateNotes(start, null, 0).join(' ')).not.toContain('Secret name');
    });

    it('reports what a finished run did', () => {
      const base = {name: 'Chapter 2 p5', saved: true};
      expect(templateReportLine({...base, outcome: 'done', page: 'none'})).toBe('The template "Chapter 2 p5" is saved in MyStyle/Comic Panels.');
      expect(templateReportLine({...base, outcome: 'done', page: 'add', pageNumber: 6})).toBe(
        'The template "Chapter 2 p5" is saved in MyStyle/Comic Panels. Page 6 is a new empty page with the panels as its template.',
      );
      expect(templateReportLine({...base, outcome: 'not-saved', page: 'update'})).toBe('The note could not be saved, so no template was made and nothing changed.');
      expect(templateReportLine({...base, outcome: 'no-picture', page: 'add'})).toBe('The template picture could not be made, so nothing changed.');
      expect(templateReportLine({...base, outcome: 'page-not-added', page: 'update'})).toBe(
        'The template "Chapter 2 p5" is saved in MyStyle/Comic Panels. The Supernote did not add the new page.',
      );
    });

    it('reports each way the device steps can stop (TASK-0047)', () => {
      const base = {name: 'Chapter 2 p5', saved: false, page: 'update' as const};
      expect(templateReportLine({...base, outcome: 'no-access'})).toBe('Comic Panels was not allowed to read and write the note, so nothing changed.');
      expect(templateReportLine({...base, outcome: 'not-read'})).toBe('The Supernote did not say what is on this page, so no template was made and nothing changed.');
      expect(templateReportLine({...base, outcome: 'unreadable'})).toBe('Some items on this page could not be read one by one, so no template was made and nothing changed.');
      expect(templateReportLine({...base, outcome: 'refused', refusal: 'Update this page is not offered: this page has a link. Add an empty page instead.'})).toBe(
        'Update this page is not offered: this page has a link. Add an empty page instead. Nothing changed.',
      );
      // TASK-0090: the sentence says why the copy to MyStyle was not made.
      expect(templateReportLine({...base, outcome: 'not-kept', failedStep: 'listFiles'})).toBe(
        'The Supernote did not list the files in MyStyle/Comic Panels, so Comic Panels could not choose a free name there. The template was not saved, and nothing changed. (Stopped at: the files in the folder could not be listed.)',
      );
      expect(templateReportLine({...base, outcome: 'not-kept', failedStep: 'makeDir'})).toBe('The folder MyStyle/Comic Panels could not be made. The template was not saved, and nothing changed. (Stopped at: the folder could not be made.)');
      expect(templateReportLine({...base, outcome: 'not-kept', failedStep: 'the name is taken'})).toBe(
        'A file named "Chapter 2 p5.png" is in MyStyle/Comic Panels already. The template was not saved, and nothing changed. (Stopped at: a template of that name is there already.)',
      );
      expect(templateReportLine({...base, outcome: 'not-kept', failedStep: 'copyFile to MyStyle', leftInMyStyle: true})).toBe(
        'The copy of the template to MyStyle/Comic Panels did not arrive whole. The template was not saved, and nothing changed in the note. A file "Chapter 2 p5.png" may be left there; you can delete it. (Stopped at: the copy to MyStyle did not arrive whole.)',
      );
      expect(templateReportLine({...base, outcome: 'wrong-background', saved: true})).toBe(
        'Comic Panels did not find the new page with the panels as its template after this page. The template "Chapter 2 p5" is saved in MyStyle/Comic Panels.',
      );
      // TASK-0096: no page removed, since the run could not show which page it added.
      expect(templateReportLine({...base, outcome: 'page-unsure', pageNumber: 9, newPageLeft: true, newPageUnsure: true})).toBe(
        'Comic Panels could not make sure which page the Supernote added. No page was removed, so nothing of yours is lost. Keep the page that has all of your drawing; when in doubt, keep the one with more on it. The page Comic Panels added is most likely next to it, and may hold only part of the drawing, or nothing. Compare the two before you delete anything: the Supernote\'s undo cannot bring a deleted page back.',
      );
      expect(templateReportLine({...base, outcome: 'wrong-background', pageNumber: null, newPageLeft: true, newPageUnsure: true})).toBe(
        'Comic Panels did not find the new page with the panels as its template after this page. No page was removed, so nothing of yours is lost. Keep the page that has all of your drawing; when in doubt, keep the one with more on it. The page Comic Panels added is most likely next to it, and may hold only part of the drawing, or nothing. Compare the two before you delete anything: the Supernote\'s undo cannot bring a deleted page back.',
      );
      expect(templateReportLine({...base, outcome: 'wrong-background', pageNumber: 6, newPageLeft: true})).toBe(
        'Comic Panels did not find the new page with the panels as its template after this page. Page 6 was added and could not be taken away again; you can delete it.',
      );
      expect(templateReportLine({...base, outcome: 'page-changed'})).toBe('This page changed while the template was made, so it was not updated.');
      expect(templateReportLine({...base, outcome: 'failed'})).toBe('Something unexpected stopped the template. Look at this page and the one after it.');
    });

    it('names no other plugin and never says shape tool', () => {
      const texts = [
        templateReportLine({name: 'x', saved: true, outcome: 'done', page: 'update'}),
        NOTE_REFUSAL_TEXT,
        NO_BACKUP_TEXT,
        NOT_SHOWN_TEXT,
        LINES_LEFT_TEXT,
        thinBorderLine(3) ?? '',
        CANNOT_UNDO_MESSAGE,
        LINES_ONLY_MESSAGE,
      ].join(' ');
      expect(texts).not.toMatch(/shape tool/i);
    });
  });
});

describe('the background of the picture (TASK-0063)', () => {
  const size = {width: 800, height: 1000};
  const before = emptyPlan({walls: emptyGrid(size), lines: null, size, margin: sameMargins(120)});
  const started = addRequest(before, {kind: 'start', lines: null, panels: []}).plan!;

  it('is the page\'s own without a Start again, white with one, and the page\'s own again after it was undone', () => {
    expect([pictureBackground(null), pictureBackground(before)]).toEqual(['page', 'page']);
    expect(pictureBackground(started)).toBe('white');
    const back = undoPress(pressed({plan: before, undo: []}, started, {selection: [], ticks: {template: true, layers: []}}));
    expect(pictureBackground(back?.store.plan)).toBe('page');
  });

  it('stays white when more is planned after the Start again', () => {
    const options = {gaps: sameGaps(48), units: 576, penColor: 0};
    const grid = addRequest(started, {kind: 'grid', across: 2, down: 1, options, panels: [{x: 400, y: 500}]});
    expect(grid.plan?.steps).toHaveLength(2);
    expect(pictureBackground(grid.plan)).toBe('white');
  });

  it('a sentence says that the old background is left out, only with white and Draw as Template', () => {
    const choices = startTemplateChoices('a p1');
    expect(OLD_BACKGROUND_OUT_MESSAGE).toBe('The old background is left out.');
    expect(templateNotes({...choices, page: 'add'}, null, 0)).toEqual([]);
    expect(templateNotes({...choices, page: 'add'}, null, 0, 'white')).toEqual([OLD_BACKGROUND_OUT_MESSAGE]);
    expect(templateNotes({...choices, page: 'update'}, null, 0, 'white')).toEqual([CANNOT_UNDO_MESSAGE, OLD_BACKGROUND_OUT_MESSAGE]);
    expect(templateNotes({...choices, drawAs: 'lines'}, null, 0, 'white')).toEqual([]);
  });
});

describe('TASK-0096 first tablet run: the page says which step stopped the template', () => {
  it('words each step plainly, keeps the details after a colon, and shows an unknown step as it is', () => {
    expect(stoppedAtWords('a file of the run would be the note itself')).toBe('a working file would have been the note itself');
    expect(stoppedAtWords('getElements')).toBe('the items on this page could not be read');
    expect(stoppedAtWords('something new')).toBe('something new');
  });

  it('adds the step to every ending but done, and nothing when no step is named', () => {
    const base = {name: 'Comic p1', saved: false, page: 'update', pageNumber: null} as const;
    expect(templateReportLine({...base, outcome: 'no-picture', failedStep: 'generateNotePng'})).toBe('The template picture could not be made, so nothing changed. (Stopped at: the picture could not be written.)');
    expect(templateReportLine({...base, outcome: 'no-picture', failedStep: null})).toBe('The template picture could not be made, so nothing changed.');
    expect(templateReportLine({...base, outcome: 'done', failedStep: 'generateNotePng'})).toBe('This page now has the panels as its background.');
    const long = templateReportLine({...base, outcome: 'no-picture', failedStep: 'x'.repeat(400)});
    expect(long.length).toBeLessThan(320);
    expect(long.endsWith('….)')).toBe(true);
  });
});

describe('TASK-0090 the line after lines were drawn and the template was not saved', () => {
  it('says what was drawn, why the template was not saved, and that nothing else changed', () => {
    const drawn = {outcome: 'drawn', blackLines: 52, whiteMarks: 0, oldRemoved: 0, layerName: 'Panels'} as DrawPlanReport;
    const made = {outcome: 'not-kept', name: 'Comic p1', saved: false, page: 'none', failedStep: 'listFiles'} as const;
    expect(templateDrawLine(drawn, made)).toBe(
      'Drew 52 lines on Panels. The Supernote did not list the files in MyStyle/Comic Panels, so Comic Panels could not choose a free name there. The template was not saved, and nothing else changed. (Stopped at: the files in the folder could not be listed.)',
    );
    expect(templateDrawLine(null, made)).toBe(
      'The Supernote did not list the files in MyStyle/Comic Panels, so Comic Panels could not choose a free name there. The template was not saved, and nothing changed. (Stopped at: the files in the folder could not be listed.)',
    );
    expect(templateDrawLine(drawn, {...made, outcome: 'no-access', failedStep: 'permission'})).toBe(
      'Drew 52 lines on Panels. Comic Panels was not allowed to read and write the note, so nothing else changed. (Stopped at: the Supernote did not give the permission to read and write the note.)',
    );
  });
});

describe('TASK-0129 the line on the working page after a Draw that made no new page', () => {
  const drawn = {outcome: 'drawn', blackLines: 4, whiteMarks: 0, oldRemoved: 2, layerName: 'Panels'} as DrawPlanReport;
  const made = {outcome: 'wrong-background', name: 'Comic p1', saved: false, page: 'add', pageNumber: null, newPageLeft: false} as const;
  const copyStep = 'a copy on the new page differs from its original: the line on layer 0, number 24: box was [774,711,784,1254] and is [774,711,784,1256]';

  it('says in two sentences what was drawn and that no new page was made, without the reason', () => {
    expect(templateDrawLine(drawn, {...made, failedStep: copyStep})).toBe('Drew 4 lines on Panels and took away 2 old border lines. No new page was made, and nothing else on this page changed.');
    expect(templateDrawLine(null, {...made, failedStep: copyStep})).toBe('No new page was made, and this page is as it was.');
    // With the panels on the panel layer under panel lines of the user, the sentence says where the panels are (0.0.42).
    const under = 'No new page was made. The panels are on Panels; your own lines show over them.';
    expect(templateDrawLine(null, {...made, failedStep: copyStep}, 'Panels')).toBe(under);
    expect(templateDrawLine(drawn, {...made, failedStep: copyStep}, 'Panels')).toBe('Drew 4 lines on Panels and took away 2 old border lines. ' + under);
    for (const outcome of ['wrong-background', 'no-picture', 'page-not-added', 'page-unsure', 'not-read', 'unreadable', 'not-saved'] as const) {
      expect(templateDrawLine(null, {...made, outcome, failedStep: 'read back'})).toBe('No new page was made, and this page is as it was.');
    }
  });

  it('says a hidden layer or a changed page, in one sentence', () => {
    expect(templateDrawLine(null, {...made, outcome: 'layer-hidden', hiddenLayer: 'Ink', failedStep: 'layer 2 is hidden'})).toBe('No new page was made, as the layer "Ink" is hidden: show it and tap Draw again.');
    expect(templateDrawLine(null, {...made, outcome: 'page-changed', failedStep: 'x'})).toBe('No new page was made, as this page changed meanwhile.');
    expect(templateDrawLine(null, {...made, page: 'update', outcome: 'not-changed', failedStep: 'x'})).toBe('The background was not changed, and this page is as it was.');
  });

  it('keeps the whole warning when a page was left behind', () => {
    const left = {...made, newPageLeft: true, newPageUnsure: true, failedStep: copyStep};
    expect(templateDrawLine(null, left)).toBe(templateReportLine(left));
  });
});

describe('TASK-0144 what the dialog says after a Draw', () => {
  const made = (more: object) => ({outcome: 'done', page: 'update', failedStep: null, ...more}) as unknown as TemplateReport;
  const opts = {drewLines: false};

  it.each([
    ['done', {}, null],
    ['the note could not be backed up', {outcome: 'no-backup'}, NO_BACKUP_TEXT],
    ['the new background does not show', {outcome: 'not-shown'}, NOT_SHOWN_TEXT],
    ['lines stayed on the page', {outcome: 'lines-left'}, LINES_LEFT_TEXT],
    ['an added page is left after "Add an empty page"', {outcome: 'wrong-background', page: 'add', newPageLeft: true}, EXTRA_PAGE_TEXT],
    ['the page changed', {outcome: 'page-changed'}, PAGE_MOVED_ON_TEXT],
    ['the added bytes did not read back', {outcome: 'not-changed'}, NOTHING_CHANGED_TEXT],
    ['nothing changed and a layer stayed hidden', {outcome: 'not-changed', layersNotPutBack: true}, LAYERS_LEFT_TEXT],
    ['lines stayed and a layer stayed hidden', {outcome: 'lines-left', layersNotPutBack: true}, LINES_LEFT_TEXT + ' ' + CHECK_LAYERS_TEXT],
  ])('when %s', (_how, more, text) => {
    expect(templateUnfinished(made(more), opts)).toBe(text);
  });

  it('says that only the lines were drawn when Draw drew them before the template failed', () => {
    expect(templateUnfinished(made({outcome: 'not-changed'}), {drewLines: true})).toBe(LINES_ONLY_DONE_TEXT);
    expect(templateUnfinished(made({outcome: 'no-backup'}), {drewLines: true})).toBe(NO_BACKUP_LINES_TEXT);
  });

  it('TASK-0194: a run that never ended is told for what it was doing', () => {
    expect(unfinishedRunText({page: 2, how: 'update'})).toBe('The last Draw did not finish. Check the background and lines of page 2.');
    expect(unfinishedRunText({page: 2, how: 'add'})).toBe('The last Draw did not finish. Compare page 2 and page 3 before you delete anything.');
    expect(unfinishedRunText({page: 2, how: null})).toBe(unfinishedRunText({page: 2, how: 'add'}));
  });

  const report = (more: object) => ({outcome: 'drawn', undo: 'works', oldKept: null, linesMissing: false, redrawn: 0, removed: 0, oldRemoved: 0, ...more}) as unknown as DrawPlanReport;
  it.each([
    ['a good Draw', {}, null],
    ['nothing to do', {outcome: 'nothing'}, null],
    ['a Draw that only lost undo', {undo: 'lost'}, PART_DONE_TEXT],
    ['the page changed', {outcome: 'changed'}, PAGE_MOVED_ON_TEXT],
    ['old lines stayed', {outcome: 'not-removed'}, OLD_LINES_STAYED_TEXT],
    ['old lines went and the new ones did not come', {outcome: 'not-drawn', oldRemoved: 1}, UNDO_LINES_TEXT],
    ['drawing was removed and no line came', {outcome: 'not-drawn', removed: 1}, REMOVED_NOT_DRAWN_TEXT],
    ['no line came', {outcome: 'not-drawn'}, NOTHING_CHANGED_TEXT],
    ['the layer was not moved', {onTop: 'failed'}, LAYER_NOT_MOVED_TEXT],
  ])('after a Draw of lines: %s', (_how, more, text) => {
    expect(drawUnfinished(report(more))).toBe(text);
  });

  it('each text is at most three sentences', () => {
    for (const text of [PAGE_UNKNOWN_TEXT, NO_BACKUP_TEXT, NO_BACKUP_LINES_TEXT, NOT_SHOWN_TEXT, LINES_LEFT_TEXT, EXTRA_PAGE_TEXT, PAGE_MOVED_ON_TEXT, NOTHING_CHANGED_TEXT, LINES_ONLY_DONE_TEXT, PART_DONE_TEXT, OLD_LINES_STAYED_TEXT, UNDO_LINES_TEXT, REMOVED_NOT_DRAWN_TEXT, LAYER_NOT_MOVED_TEXT, WRONG_LAYER_TEXT, DRAW_ERROR_TEXT]) {
      expect([text, text.split(/[.!?](?:\s|$)/).filter(Boolean).length <= 3]).toEqual([text, true]);
    }
  });
});

describe('a hidden Background Layer and "Template"', () => {
  it('has one sentence for the band', () => {
    expect(HIDDEN_BACKGROUND_LINE).toBe('The Background Layer is hidden. Show it to see the panels.');
  });
});
