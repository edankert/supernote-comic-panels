/**
 * The pages "Templates" and "New Template" (TASK-0122), behind the row "Templates" under the picture. "Templates" shows tiles:
 * "New", then the saved templates of MyStyle/Comic Panels, newest first. A tap on a tile asks to add a page with it;
 * holding one turns the bar black, with "Cancel", "Rename", "Delete" and "Select All" and a tick box on every tile. Only one
 * screen of tiles is loaded at a time, so many full-size pictures are never decoded together. "New Template" holds the
 * name, a tick for each thing that can go into the picture, and the picture itself, made with the same steps as the save.
 * The device is passed in; it has no device calls of its own.
 * @format
 */

import React, {useEffect, useRef, useState} from 'react';
import {Image, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View} from 'react-native';
import {BAR_HEIGHT, BLACK, GREY, LINE, MARGIN, OFF_OPACITY, SENTENCE_SIZE, StatusBand, TEXT_SIZE, TickBox, TitleBar, WHITE} from './Look';
import {
  ADDING_PAGE_MESSAGE,
  ADD_PAGE_FAILED_MESSAGE,
  ADD_PAGE_NOT_ALLOWED_MESSAGE,
  ADD_PAGE_NOT_SAVED_MESSAGE,
  CANCEL_WORD,
  DELETE_NOT_ALLOWED_MESSAGE,
  DELETE_WORD,
  DELETING_MESSAGE,
  LAYER_TICK_DESCRIPTION,
  MAKING_PICTURE_MESSAGE,
  NAME_CHARACTER_LEFT_OUT,
  NAME_ROW,
  NEW_TEMPLATE_TITLE,
  NEW_TILE,
  NEXT_WORD,
  NO_PICTURE_TICKED_MESSAGE,
  NO_TEMPLATES_MESSAGE,
  OK_WORD,
  PAGE_TEMPLATE_TICK,
  PANELS_IN_TEMPLATE_MESSAGE,
  PANELS_TICK,
  PANELS_TICK_DESCRIPTION,
  PICTURE_LINE,
  PREVIOUS_WORD,
  RENAME_FAILED_MESSAGE,
  RENAME_LINE,
  RENAME_TITLE,
  RENAME_WORD,
  RENAMING_MESSAGE,
  SAVE_WORD,
  SAVING_TEMPLATE_MESSAGE,
  SELECT_ALL_WORD,
  START_AGAIN_TEMPLATE_MESSAGE,
  TEMPLATES_HINT_MESSAGE,
  TEMPLATES_NOT_READ_MESSAGE,
  TEMPLATES_READING_MESSAGE,
  TEMPLATES_TITLE,
  addedTemplatePageMessage,
  deleteFailedMessage,
  renameLeftMessage,
  tickedTemplatesMessage,
} from './plan';
import {nothingTicked, newTemplateName, startSaveTicks, typedName, type SaveTicks} from './savePicture';
import {templateReportLine, type TemplateReport} from './template';
import type {AddPageResult, DeleteResult, RenameResult, TemplateFile} from './templates-run';

/** What the pages ask of the device. */
export type TemplatesDevice = {
  list(): Promise<TemplateFile[] | null>;
  remove(paths: string[]): Promise<DeleteResult>;
  rename(path: string, name: string): Promise<RenameResult>;
  add(path: string): Promise<AddPageResult>;
  /** Makes the picture; with `preview` it is not kept in MyStyle. */
  make(name: string, ticks: SaveTicks, preview: boolean): Promise<TemplateReport>;
};

export type TemplatesPagesProps = {
  device: TemplatesDevice;
  /** The layers of the page that can be ticked, top first. */
  layers: {layerId: number; name: string}[];
  /** Start again is planned, so the page's template starts unticked. */
  startsAgain: boolean;
  /** The page's own template is known to draw closed panels. */
  panelsInTemplate: boolean;
  onBack: () => void;
  /** A page was added after the open one; its number as the user counts. */
  onPageAdded: (page: number) => void;
};

const COLUMNS = 4;
const TILE_GAP = 24;
const NAME_LINE = 36;
const PAGER_HEIGHT = 70;
/** The length and thickness of the lines of the + of "New". */
const PLUS_SIZE = 44;
const PLUS_LINE = 2;
/** How long a tile is held before the tick boxes come, in ms: React Native's own half second. */
const HOLD_MS = 500;

/** A file's address for an Image, with each part of the path encoded. */
const uriOf = (path: string): string => 'file://' + path.split('/').map(encodeURIComponent).join('/');

export function TemplatesPages(p: TemplatesPagesProps): React.JSX.Element {
  const {device} = p;
  const [view, setView] = useState<'tiles' | 'new'>('tiles');
  const [files, setFiles] = useState<TemplateFile[] | null>(null);
  const [busy, setBusy] = useState(TEMPLATES_READING_MESSAGE);
  const [message, setMessage] = useState('');
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  const reload = async (): Promise<TemplateFile[]> => {
    const listed = await device.list().catch(() => null);
    if (mounted.current) {
      setFiles(listed ?? []);
      if (!listed) {
        setMessage(TEMPLATES_NOT_READ_MESSAGE);
      }
    }
    return listed ?? [];
  };
  /** Runs one device job with its sentence in the band; no press does anything meanwhile. */
  const run = async (label: string, job: () => Promise<void>) => {
    setBusy(label);
    setMessage('');
    try {
      await job();
    } catch (e) {
      console.log('CPTIME templates: ' + (e instanceof Error ? e.message : String(e)));
    }
    if (mounted.current) {
      setBusy('');
    }
  };
  useEffect(() => {
    reload().then(() => mounted.current && setBusy(''));
    // The list is read when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (view === 'new') {
    return (
      <NewTemplate
        {...p}
        files={files ?? []}
        onCancel={() => {
          setMessage('');
          setView('tiles');
        }}
        onSaved={line => {
          setView('tiles');
          run(TEMPLATES_READING_MESSAGE, async () => {
            await reload();
            setMessage(line);
          });
        }}
      />
    );
  }
  return (
    <Tiles
      {...p}
      files={files}
      busy={busy}
      message={message}
      onNew={() => {
        setMessage('');
        setView('new');
      }}
      onUse={file =>
        run(ADDING_PAGE_MESSAGE, async () => {
          const result = await device.add(file.path);
          if (result.outcome === 'added') {
            setMessage(addedTemplatePageMessage(result.page, file.name));
            p.onPageAdded(result.page);
          } else if (result.outcome !== 'no') {
            setMessage(result.outcome === 'not-allowed' ? ADD_PAGE_NOT_ALLOWED_MESSAGE : result.outcome === 'not-saved' ? ADD_PAGE_NOT_SAVED_MESSAGE : ADD_PAGE_FAILED_MESSAGE);
          }
        })
      }
      onDelete={(paths, done) =>
        run(DELETING_MESSAGE, async () => {
          const result = await device.remove(paths);
          if (result.outcome === 'no') {
            return;
          }
          await reload();
          done();
          setMessage(result.outcome === 'not-allowed' ? DELETE_NOT_ALLOWED_MESSAGE : result.failed.length > 0 ? deleteFailedMessage(result.failed) : '');
        })
      }
      onRename={(path, name, done) =>
        run(RENAMING_MESSAGE, async () => {
          const result = await device.rename(path, name);
          await reload();
          done();
          if (result.outcome === 'not-allowed') {
            setMessage(DELETE_NOT_ALLOWED_MESSAGE);
          } else if (result.outcome === 'failed') {
            setMessage(result.left ? renameLeftMessage(result.left) : RENAME_FAILED_MESSAGE);
          }
        })
      }
    />
  );
}

type TilesProps = TemplatesPagesProps & {
  files: TemplateFile[] | null;
  busy: string;
  message: string;
  onNew: () => void;
  onUse: (file: TemplateFile) => void;
  onDelete: (paths: string[], done: () => void) => void;
  onRename: (path: string, name: string, done: () => void) => void;
};

function Tiles(p: TilesProps): React.JSX.Element {
  const {width, height} = useWindowDimensions();
  /** The ticked files; null while the bar is white and a tap uses a tile. */
  const [ticks, setTicks] = useState<string[] | null>(null);
  const [at, setAt] = useState(0);
  const [renaming, setRenaming] = useState<{path: string; text: string; line: string} | null>(null);
  const files = p.files ?? [];
  const tileWidth = Math.max(60, Math.floor((width - 2 * MARGIN - (COLUMNS - 1) * TILE_GAP) / COLUMNS));
  const tileHeight = Math.round((tileWidth * 4) / 3);
  const rows = Math.max(1, Math.floor((height - BAR_HEIGHT - 80 - PAGER_HEIGHT) / (tileHeight + NAME_LINE + TILE_GAP)));
  const perPage = rows * COLUMNS;
  // "New" is the first tile of the first screen.
  const all: (TemplateFile | null)[] = [null, ...files];
  const pages = Math.max(1, Math.ceil(all.length / perPage));
  const page = Math.min(at, pages - 1);
  const shown = all.slice(page * perPage, (page + 1) * perPage);
  const working = p.busy !== '';
  const end = () => setTicks(null);
  const toggle = (path: string) => setTicks(t => (t ?? []).includes(path) ? (t ?? []).filter(x => x !== path) : [...(t ?? []), path]);
  const ticked = ticks ?? [];
  const band = p.busy || p.message || (ticks !== null ? tickedTemplatesMessage(ticked.length) : files.length > 0 ? TEMPLATES_HINT_MESSAGE : NO_TEMPLATES_MESSAGE);

  return (
    <View testID="templates-page" style={styles.page}>
      {ticks === null ? (
        <TitleBar title={TEMPLATES_TITLE} onBack={() => (working ? undefined : p.onBack())} />
      ) : (
        <View testID="manage-bar" style={styles.bar}>
          <BarButton label={CANCEL_WORD} on={!working} onPress={end} />
          <View style={styles.barRight}>
            <BarButton label={RENAME_WORD} on={!working && ticked.length === 1} onPress={() => setRenaming({path: ticked[0], text: files.find(f => f.path === ticked[0])?.name ?? '', line: RENAME_LINE})} />
            <BarButton label={DELETE_WORD} on={!working && ticked.length > 0} onPress={() => p.onDelete(ticked, end)} />
            <BarButton label={SELECT_ALL_WORD} on={!working && files.length > 0} onPress={() => setTicks(files.map(f => f.path))} />
          </View>
        </View>
      )}
      <StatusBand text={band} lines={1} />
      <View style={styles.grid}>
        {p.files === null
          ? null
          : shown.map(file =>
              file === null ? (
                <Pressable
                  key="new"
                  accessibilityLabel={NEW_TILE}
                  accessibilityState={{disabled: working || ticks !== null}}
                  disabled={working || ticks !== null}
                  style={[{width: tileWidth}, ticks !== null && styles.off]}
                  needsOffscreenAlphaCompositing={ticks !== null}
                  onPress={p.onNew}>
                  <View style={[styles.tile, {width: tileWidth, height: tileHeight}]}>
                    <View testID="plus-across" style={styles.plusAcross} />
                    <View testID="plus-down" style={styles.plusDown} />
                  </View>
                  <Text style={styles.tileName} numberOfLines={1}>
                    {NEW_TILE}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  key={file.path}
                  accessibilityLabel={file.name}
                  accessibilityState={{checked: ticks === null ? undefined : ticked.includes(file.path)}}
                  disabled={working}
                  delayLongPress={HOLD_MS}
                  style={{width: tileWidth}}
                  onPress={() => (ticks === null ? p.onUse(file) : toggle(file.path))}
                  onLongPress={() => setTicks(t => (t === null ? [file.path] : t.includes(file.path) ? t : [...t, file.path]))}>
                  <View style={[styles.tile, {width: tileWidth, height: tileHeight}]}>
                    <Image source={{uri: uriOf(file.path)}} style={{width: tileWidth - 2 * LINE, height: tileHeight - 2 * LINE}} resizeMode="contain" resizeMethod="resize" />
                    {ticks !== null ? (
                      <View style={styles.tickCorner}>
                        <TickBox ticked={ticked.includes(file.path)} />
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.tileName} numberOfLines={1}>
                    {file.name}
                  </Text>
                </Pressable>
              ),
            )}
      </View>
      {pages > 1 ? (
        <View style={styles.pager}>
          <PageButton label={PREVIOUS_WORD} on={page > 0 && !working} onPress={() => setAt(page - 1)} />
          <Text style={styles.pageNumber}>
            {page + 1} of {pages}
          </Text>
          <PageButton label={NEXT_WORD} on={page < pages - 1 && !working} onPress={() => setAt(page + 1)} />
        </View>
      ) : null}
      {renaming ? (
        <View testID="rename-box" style={styles.cover}>
          <View style={styles.box}>
            <Text style={styles.boxTitle}>{RENAME_TITLE}</Text>
            <TextInput
              accessibilityLabel={RENAME_TITLE}
              style={styles.input}
              value={renaming.text}
              autoFocus
              autoCorrect={false}
              onChangeText={text => {
                const typed = typedName(text);
                setRenaming({path: renaming.path, text: typed.name, line: typed.removed ? NAME_CHARACTER_LEFT_OUT : RENAME_LINE});
              }}
            />
            <Text style={styles.boxLine}>{renaming.line}</Text>
            <View style={styles.boxButtons}>
              <PageButton label={CANCEL_WORD} on onPress={() => setRenaming(null)} />
              <PageButton
                label={OK_WORD}
                on={renaming.text.trim() !== ''}
                onPress={() => {
                  const {path, text} = renaming;
                  setRenaming(null);
                  p.onRename(path, text, end);
                }}
              />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function BarButton({label, on, onPress}: {label: string; on: boolean; onPress: () => void}): React.JSX.Element {
  return (
    <Pressable accessibilityLabel={label} accessibilityState={{disabled: !on}} disabled={!on} style={styles.barButton} onPress={onPress}>
      <Text style={[styles.barText, !on && styles.barTextOff]}>{label}</Text>
    </Pressable>
  );
}

function PageButton({label, on, onPress}: {label: string; on: boolean; onPress: () => void}): React.JSX.Element {
  return (
    <Pressable accessibilityLabel={label} accessibilityState={{disabled: !on}} disabled={!on} style={[styles.button, !on && styles.off]} needsOffscreenAlphaCompositing={!on} onPress={onPress}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

type NewProps = TemplatesPagesProps & {files: TemplateFile[]; onCancel: () => void; onSaved: (line: string) => void};

function NewTemplate(p: NewProps): React.JSX.Element {
  const [name, setName] = useState(() => newTemplateName(p.files.map(f => f.name)));
  const [nameLine, setNameLine] = useState('');
  const [ticks, setTicks] = useState<SaveTicks>(() => startSaveTicks(p.startsAgain));
  const [busy, setBusy] = useState('');
  const [failed, setFailed] = useState('');
  const [picture, setPicture] = useState<string | null>(null);
  const made = useRef(0);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  const preview = async (next: SaveTicks) => {
    setPicture(null);
    setFailed('');
    if (nothingTicked(next)) {
      return;
    }
    setBusy(MAKING_PICTURE_MESSAGE);
    try {
      const report = await p.device.make(name, next, true);
      if (!mounted.current) {
        return;
      }
      if (report.outcome === 'done' && report.picture) {
        made.current += 1;
        // The same file is written every time, so the address differs, or the old picture would be shown.
        setPicture(uriOf(report.picture) + '?n=' + made.current + '-' + Date.now());
      } else {
        setFailed(templateReportLine(report));
      }
    } catch (e) {
      console.log('CPTIME templates: ' + (e instanceof Error ? e.message : String(e)));
    }
    if (mounted.current) {
      setBusy('');
    }
  };
  useEffect(() => {
    preview(ticks);
    // Once when the page opens; a tick makes it again itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = (next: SaveTicks) => {
    setTicks(next);
    preview(next);
  };
  const save = async () => {
    setBusy(SAVING_TEMPLATE_MESSAGE);
    setFailed('');
    try {
      const report = await p.device.make(name, ticks, false);
      if (report.outcome === 'done' && report.saved) {
        p.onSaved(templateReportLine(report));
        return;
      }
      setFailed(templateReportLine(report));
    } catch (e) {
      console.log('CPTIME templates: ' + (e instanceof Error ? e.message : String(e)));
    }
    if (mounted.current) {
      setBusy('');
    }
  };
  const working = busy !== '';
  const notes = [
    failed,
    nameLine,
    nothingTicked(ticks) ? NO_PICTURE_TICKED_MESSAGE : '',
    p.panelsInTemplate && ticks.template && !ticks.panels ? PANELS_IN_TEMPLATE_MESSAGE : '',
    p.startsAgain && !ticks.template ? START_AGAIN_TEMPLATE_MESSAGE : '',
  ].filter(Boolean);
  const tickRows: {label: string; description?: string; ticked: boolean; toggle: () => SaveTicks}[] = [
    {label: PAGE_TEMPLATE_TICK, ticked: ticks.template, toggle: () => ({...ticks, template: !ticks.template})},
    {label: PANELS_TICK, description: PANELS_TICK_DESCRIPTION, ticked: ticks.panels, toggle: () => ({...ticks, panels: !ticks.panels})},
    ...p.layers.map(l => ({
      label: l.name,
      description: LAYER_TICK_DESCRIPTION,
      ticked: ticks.layers.includes(l.layerId),
      toggle: () => ({...ticks, layers: ticks.layers.includes(l.layerId) ? ticks.layers.filter(id => id !== l.layerId) : [...ticks.layers, l.layerId]}),
    })),
  ];

  return (
    <View testID="new-template-page" style={styles.page}>
      <TitleBar
        title={NEW_TEMPLATE_TITLE}
        leave={{label: CANCEL_WORD, on: !working, onPress: p.onCancel}}
        action={{label: SAVE_WORD, on: !working && name.trim() !== '' && !nothingTicked(ticks), onPress: save}}
      />
      <StatusBand text={busy || notes.join(' ')} lines={1} />
      <View style={styles.row}>
        <Text style={styles.rowName}>{NAME_ROW}</Text>
        <TextInput
          accessibilityLabel={NAME_ROW}
          style={[styles.input, styles.nameInput]}
          value={name}
          editable={!working}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="done"
          onChangeText={text => {
            const typed = typedName(text);
            setName(typed.name);
            setNameLine(typed.removed ? NAME_CHARACTER_LEFT_OUT : '');
          }}
        />
      </View>
      <ScrollView style={styles.ticks}>
        {tickRows.map(r => (
          <Pressable key={r.label} accessibilityLabel={r.label} accessibilityState={{checked: r.ticked, disabled: working}} disabled={working} style={styles.row} onPress={() => change(r.toggle())}>
            <View style={styles.rowText}>
              <Text style={styles.rowName}>{r.label}</Text>
              {r.description ? <Text style={styles.rowDescription}>{r.description}</Text> : null}
            </View>
            <TickBox ticked={r.ticked} />
          </Pressable>
        ))}
      </ScrollView>
      <Text style={styles.pictureLine}>{PICTURE_LINE}</Text>
      <View style={styles.preview}>{picture ? <Image testID="template-preview" source={{uri: picture}} style={styles.previewImage} resizeMode="contain" resizeMethod="resize" /> : null}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: WHITE},
  bar: {height: BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', backgroundColor: BLACK},
  barRight: {flex: 1, flexDirection: 'row', justifyContent: 'flex-end'},
  barButton: {height: BAR_HEIGHT, paddingHorizontal: MARGIN, justifyContent: 'center'},
  barText: {fontSize: TEXT_SIZE, color: WHITE},
  barTextOff: {color: GREY},
  off: {opacity: OFF_OPACITY},
  grid: {flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: MARGIN, paddingTop: TILE_GAP, gap: TILE_GAP},
  tile: {borderWidth: LINE, borderColor: BLACK, alignItems: 'center', justifyContent: 'center'},
  // The + of "New": two lines that cross in the middle of the tile, as on the Supernote's own sticker page (TASK-0167).
  plusAcross: {position: 'absolute', width: PLUS_SIZE, height: PLUS_LINE, backgroundColor: BLACK},
  plusDown: {position: 'absolute', width: PLUS_LINE, height: PLUS_SIZE, backgroundColor: BLACK},
  tileName: {fontSize: SENTENCE_SIZE, lineHeight: NAME_LINE, color: BLACK, textAlign: 'center'},
  tickCorner: {position: 'absolute', left: 10, top: 10},
  pager: {height: PAGER_HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: MARGIN, position: 'absolute', left: 0, right: 0, bottom: 0},
  pageNumber: {fontSize: TEXT_SIZE, color: BLACK},
  button: {minHeight: 52, minWidth: 140, borderWidth: LINE, borderColor: BLACK, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20},
  buttonText: {fontSize: TEXT_SIZE, color: BLACK},
  cover: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.12)'},
  box: {marginTop: 200, width: '80%', padding: MARGIN, backgroundColor: WHITE, borderWidth: LINE, borderColor: BLACK},
  boxTitle: {fontSize: TEXT_SIZE, fontWeight: '700', color: BLACK, marginBottom: 16},
  boxLine: {fontSize: SENTENCE_SIZE, color: BLACK, marginVertical: 12},
  boxButtons: {flexDirection: 'row', justifyContent: 'space-between'},
  input: {minHeight: 52, borderWidth: LINE, borderColor: BLACK, paddingHorizontal: 14, fontSize: TEXT_SIZE, color: BLACK},
  nameInput: {flex: 1},
  row: {marginHorizontal: MARGIN, minHeight: 70, paddingVertical: 10, borderBottomWidth: LINE, borderBottomColor: BLACK, flexDirection: 'row', alignItems: 'center', gap: 20},
  rowText: {flex: 1},
  rowName: {fontSize: TEXT_SIZE, color: BLACK},
  rowDescription: {fontSize: SENTENCE_SIZE, lineHeight: 26, color: BLACK},
  ticks: {flexGrow: 0},
  pictureLine: {fontSize: SENTENCE_SIZE, color: BLACK, marginHorizontal: MARGIN, marginTop: 10},
  preview: {flex: 1, margin: MARGIN, alignItems: 'center', justifyContent: 'center'},
  previewImage: {width: '100%', height: '100%'},
});
