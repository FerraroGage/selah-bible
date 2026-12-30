import { useSyncExternalStore } from 'react';

export type Theme = 'auto' | 'paper' | 'sepia' | 'night' | 'black';
export type Accent = 'oxblood' | 'forest' | 'navy' | 'plum' | 'ochre' | 'ink';
export type Font = 'literata' | 'garamond' | 'source' | 'atkinson' | 'system';
export type Section = 'today' | 'read' | 'stories' | 'traits' | 'plans' | 'saved' | 'library' | 'settings';
export type Highlight = 'gold' | 'sage' | 'sky' | 'rose';
export type WidgetId = 'votd' | 'plan' | 'continue' | 'traits' | 'story' | 'pinned' | 'saved' | 'streak';

export interface Mark { key: string; at: number; color?: Highlight; saved?: boolean; note?: string }
export interface State {
  translation: string;
  theme: Theme;
  fontSize: number;       // px
  lineHeight: number;
  verseNumbers: boolean;
  layout: 'paragraph' | 'verse';
  font: Font;
  accent: Accent;
  flowers: boolean;       // the flower art and tinted panels
  measure: 'narrow' | 'normal' | 'wide';
  justify: boolean;
  immersive: boolean;     // hide the bars while scrolling down a chapter
  keepAwake: boolean;
  haptics: boolean;
  followAudio: boolean;   // scroll along with read-aloud
  name: string;
  tabs: Section[];        // what sits in the phone tab bar, in order
  start: 'today' | 'read' | 'stories' | 'plans';
  colorNames: Partial<Record<Highlight, string>>;
  recent: string[];       // chapters lately opened, "JHN.3"
  searches: string[];
  /** Translations shown in Compare. null picks the most read ones in the same language. */
  compare: string[] | null;
  read: Record<string, string>;                               // chapter -> day it was marked read
  plans: Record<string, { started: string; done: string[] }>;
  position: { b: string; c: number } | null;
  marks: Record<string, Mark>;      // keyed by "BOOK.c.v"
  savedStories: string[];
  pinned: string | null;            // reference pinned to home and widgets
  widgets: { id: WidgetId; on: boolean }[];
  nativeWidget: { content: 'votd' | 'pinned' | 'continue'; style: 'paper' | 'night' };
  /** The read-aloud voice chosen for each language, e.g. { en: "…" }. A language that isn't here uses the device's own voice. */
  voices: Record<string, string>;
  rate: number;
  pitch: number;
  readDays: string[];               // ISO dates on which a chapter was opened
  storyOrder: 'chronological' | 'parables' | 'miracles' | 'people' | 'themes';
}

const DEFAULT: State = {
  translation: 'BSB', theme: 'auto', fontSize: 19, lineHeight: 1.65, verseNumbers: true, layout: 'paragraph', font: 'literata',
  accent: 'oxblood', flowers: true, measure: 'normal', justify: false, immersive: true, keepAwake: false, haptics: true, followAudio: true,
  name: '', tabs: ['today', 'read', 'stories', 'traits', 'saved'], start: 'today', colorNames: {}, recent: [], searches: [], compare: null, read: {}, plans: {},
  position: null, marks: {}, savedStories: [], pinned: 'PSA 46:1',
  widgets: [
    { id: 'votd', on: true }, { id: 'continue', on: true }, { id: 'plan', on: true }, { id: 'traits', on: true }, { id: 'story', on: true },
    { id: 'pinned', on: true }, { id: 'saved', on: true }, { id: 'streak', on: false },
  ],
  nativeWidget: { content: 'votd', style: 'paper' },
  voices: {}, rate: 0.95, pitch: 1, readDays: [], storyOrder: 'chronological',
};

const KEY = 'selah:v1';
function load(): State {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const s = { ...DEFAULT, ...raw } as State;
    // Before 0.3.0 the app picked one voice by itself. On Android that was "English Australia" for everyone, only because
    // it comes first in the alphabet, and inside the apps it was a position in a list that changes. Neither is worth keeping.
    const old = raw.voice as string | null | undefined;
    if (old && !raw.voices && !/^\d+$/.test(old) && !/Android/.test(navigator.userAgent)) s.voices = { en: old };
    delete (s as { voice?: unknown }).voice;
    // the Comfort widget became Traits; keep its place and on/off choice
    s.widgets = s.widgets.map((w) => ((w.id as string) === 'feelings' ? { ...w, id: 'traits' } : w));
    // keep widgets list complete if new widgets were added in an update
    for (const w of DEFAULT.widgets) if (!s.widgets.some((x) => x.id === w.id)) s.widgets.splice(DEFAULT.widgets.indexOf(w), 0, w);
    return s;
  } catch { return { ...DEFAULT }; }
}

let state = load();
const subs = new Set<() => void>();
let saveTimer: number | undefined;
export const getState = () => state;
export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...p };
  subs.forEach((f) => f());
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(save, 150);
}
function save() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  localStorage.setItem(KEY, JSON.stringify(state));
  onSaved.forEach((f) => f(state));
}
// don't lose the last tap if the app is closed right after it
const flush = () => { if (saveTimer !== undefined) save(); };
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
export const onSaved = new Set<(s: State) => void>();
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state));
}

export function updateMark(key: string, fn: (m: Mark) => Mark | null) {
  setState((s) => {
    const marks = { ...s.marks };
    const next = fn(marks[key] ?? { key, at: Date.now() });
    if (!next || (!next.color && !next.saved && !next.note)) delete marks[key];
    else marks[key] = { ...next, at: Date.now() };
    return { marks };
  });
}

/** Look, reading and layout choices. Included in backups, and what "Reset settings" puts back. */
const PREFS = ['translation', 'theme', 'accent', 'flowers', 'fontSize', 'lineHeight', 'verseNumbers', 'layout', 'font', 'measure', 'justify', 'immersive',
  'keepAwake', 'haptics', 'followAudio', 'compare', 'tabs', 'start', 'widgets', 'nativeWidget', 'rate', 'pitch'] as const;
const pick = (s: State, keys: readonly (keyof State)[]) => Object.fromEntries(keys.map((k) => [k, s[k]])) as Partial<State>;
export const resetPrefs = () => setState(pick(DEFAULT, PREFS.filter((k) => k !== 'translation')));

export function exportBackup() {
  const { marks, savedStories, pinned, readDays, read, plans, name, colorNames, position } = state;
  return JSON.stringify({ app: 'selah', version: 2, exported: new Date().toISOString(), marks, savedStories, pinned, readDays, read, plans, name, colorNames, position,
    prefs: pick(state, PREFS) }, null, 2);
}
export function importBackup(json: string) {
  const d = JSON.parse(json);
  if (d.app !== 'selah') throw new Error('This file is not a Selah backup.');
  const prefs = Object.fromEntries(PREFS.filter((k) => d.prefs?.[k] !== undefined).map((k) => [k, d.prefs[k]]));
  setState((s) => ({
    ...prefs,
    marks: { ...s.marks, ...d.marks },
    savedStories: [...new Set([...s.savedStories, ...(d.savedStories ?? [])])],
    pinned: d.pinned ?? s.pinned,
    readDays: [...new Set([...s.readDays, ...(d.readDays ?? [])])].sort(),
    read: { ...s.read, ...d.read },
    plans: { ...s.plans, ...d.plans },
    name: d.name || s.name,
    colorNames: { ...s.colorNames, ...d.colorNames },
    position: d.position ?? s.position,
  }));
}

/** A small tap you can feel, on phones that support it. */
export const buzz = () => { if (state.haptics) navigator.vibrate?.(8); };

export function streak(days: string[], today: string): number {
  const set = new Set(days);
  let n = 0;
  const d = new Date(today + 'T12:00:00');
  if (!set.has(today)) d.setDate(d.getDate() - 1); // today not read yet still keeps yesterday's streak alive
  for (;;) {
    const iso = d.toISOString().slice(0, 10);
    if (!set.has(iso)) return n;
    n++; d.setDate(d.getDate() - 1);
  }
}
