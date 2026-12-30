/**
 * The settings used last (TASK-0143): the text of the small file that holds them, and when it is read and written. The
 * device is passed in. Nothing here is waited for by a tap, and a file that cannot be read or written never stops the plugin.
 *
 * What was used last is held apart from what the column shows: a page can open with settings of its own (TASK-0163), and
 * those are never written from the working page. They are the "New pages" of Page set-up (TASK-0164): only a change there, or
 * the button "Use for new pages", writes them (TASK-0166), and there one margin or one gap is set alone.
 * @format
 */

import {GAP_MAX, GAP_MIN, MARGIN_MAX, DEFAULT_GAPS, DEFAULT_MARGINS, type Gaps, type Margins} from './layouts';
import {BORDER_COLOURS, BORDER_WIDTHS, SAME_AS_TEMPLATE, type BorderColour, type BorderWidthChoice} from './plan';
import {DRAW_AS_CHOICES, type DrawAs} from './template';

export type Settings = {drawAs: DrawAs; width: BorderWidthChoice; colour: BorderColour; gaps: Gaps; margins: Margins; snap: boolean};
export type SettingName = keyof Settings;

/** Written into the file. A file of another version is read the same way: each value that still exists is kept. */
export const SETTINGS_VERSION = 1;

export function settingsText(s: Settings): string {
  return JSON.stringify({
    version: SETTINGS_VERSION,
    drawAs: s.drawAs,
    width: s.width === SAME_AS_TEMPLATE ? SAME_AS_TEMPLATE : s.width.size,
    colour: s.colour.penColor,
    gaps: s.gaps,
    margins: s.margins,
    snap: s.snap,
  });
}

type Fields = Record<string, unknown>;
const fieldsOf = (v: unknown): Fields | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Fields) : null);

/** The values of `names` that are whole numbers from `min` to `max`, the others at their defaults; undefined when none is. */
function numbers<K extends string>(value: unknown, defaults: Record<K, number>, min: number, max: number): Record<K, number> | undefined {
  const fields = fieldsOf(value);
  const inRange = (v: unknown) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
  const found = fields ? (Object.keys(defaults) as K[]).filter(k => inRange(fields[k])) : [];
  return found.length === 0 ? undefined : found.reduce((all, k) => ({...all, [k]: fields![k] as number}), {...defaults});
}

/** The settings the text holds. A missing or broken text gives none, and a value that does not exist is left out. */
export function readSettings(text: string | null | undefined): Partial<Settings> {
  let file: Fields | null = null;
  try {
    file = fieldsOf(JSON.parse(text || 'null'));
  } catch {
    file = null;
  }
  if (!file) {
    return {};
  }
  const {drawAs, width, colour, snap} = file;
  const found: Partial<Settings> = {
    drawAs: DRAW_AS_CHOICES.find(c => c.value === drawAs)?.value,
    width: width === SAME_AS_TEMPLATE ? SAME_AS_TEMPLATE : BORDER_WIDTHS.find(w => w.size === width),
    colour: BORDER_COLOURS.find(c => c.penColor === colour),
    gaps: numbers(file.gaps, DEFAULT_GAPS, GAP_MIN, GAP_MAX),
    margins: numbers(file.margins, DEFAULT_MARGINS, 0, MARGIN_MAX),
    snap: typeof snap === 'boolean' ? snap : undefined,
  };
  return Object.fromEntries(Object.entries(found).filter(([, v]) => v !== undefined));
}

export type SettingsDevice = {read: () => Promise<string | null>; write: (text: string) => Promise<void>};

/** What one change sets: a whole value, or only some of the margins or gaps. */
export type SettingValue<K extends SettingName> = K extends 'margins' ? Partial<Margins> : K extends 'gaps' ? Partial<Gaps> : Settings[K];

/** The settings with one change in them. */
function withValue(s: Settings, name: SettingName, value: unknown): Settings {
  return {...s, [name]: name === 'margins' || name === 'gaps' ? {...s[name], ...(value as object)} : value};
}

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * `load` reads the file, once when it works, and hands `apply` what it holds, without the settings the user has changed
 * since the plugin started; of the margins and gaps only those changed are left as they are. `changed` takes that one
 * setting of the moment as used last, or the value given, which may be some of the margins or gaps, and writes all of those
 * behind the back of the tap. Nothing is written before the file was read, so a pick does not write the defaults over the
 * rest: a change after a read that failed reads again first, and when that fails too the file stays as it is (TASK-0177).
 * The change still counts until the plugin stops, and goes into the file with the next change or opening that reads it.
 * Writes follow each other, so the last one stays. `last` answers what was used last.
 */
export function createSettingsStore(device: SettingsDevice, current: () => Settings, log: (line: string) => void) {
  /** The changes made before the file was handed over, which what it holds does not replace. */
  const early: [SettingName, unknown][] = [];
  let loading: Promise<void> | null = null;
  let writing: Promise<void> = Promise.resolve();
  let used: Settings = current();
  /** What the file held when it was read, or null while it has not been. */
  let found: Partial<Settings> | null = null;
  let applied = false;
  const changedEarly = () => early.reduce((s, [name, value]) => withValue(s, name, value), {...used, ...found});

  const read = async (): Promise<void> => {
    const saved = readSettings(await device.read());
    if (!found) {
      found = saved;
      used = changedEarly();
    }
  };

  const load = (apply: (saved: Partial<Settings>) => void): Promise<void> => {
    if (!loading) {
      loading = (async () => {
        try {
          if (!found) {
            await read();
          }
          // What the file says for a setting changed early is replaced by what stands now, part by part.
          const merged: Fields = {...found};
          for (const [name] of early) {
            if (name === 'margins' || name === 'gaps') {
              merged[name] = used[name];
            } else {
              delete merged[name];
            }
          }
          applied = true;
          apply(merged as Partial<Settings>);
        } catch (e) {
          loading = null;
          log('settings: not read: ' + why(e));
        }
      })();
    }
    return loading;
  };

  const changed = <K extends SettingName>(name: K, value: SettingValue<K> = current()[name] as SettingValue<K>): void => {
    if (!applied) {
      early.push([name, value]);
    }
    used = withValue(used, name, value);
    const before = loading ?? Promise.resolve();
    writing = writing.then(async () => {
      try {
        await before;
        if (!found) {
          await read();
        }
        await device.write(settingsText(used));
      } catch (e) {
        log('settings: not saved: ' + why(e));
      }
    });
  };

  return {load, changed, last: (): Settings => used};
}
