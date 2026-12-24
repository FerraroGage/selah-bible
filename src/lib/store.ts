import { useSyncExternalStore } from 'react';

export type Theme = 'auto' | 'paper' | 'sepia' | 'night';
export type Highlight = 'gold' | 'sage' | 'sky' | 'rose';
export type WidgetId = 'votd' | 'continue' | 'traits' | 'story' | 'pinned' | 'saved' | 'streak';

export interface Mark { key: string; at: number; color?: Highlight; saved?: boolean; note?: string }
export interface State {
  translation: string;
  theme: Theme;
  fontSize: number;       // px
  lineHeight: number;
  verseNumbers: boolean;
  layout: 'paragraph' | 'verse';
  font: 'literata' | 'source' | 'system';
  position: { b: string; c: number } | null;
  marks: Record<string, Mark>;      // keyed by "BOOK.c.v"
  savedStories: string[];
  pinned: string | null;            // reference pinned to home and widgets
  widgets: { id: WidgetId; on: boolean }[];
  nativeWidget: { content: 'votd' | 'pinned' | 'continue'; style: 'paper' | 'night' };
  voice: string | null;
  rate: number;
  pitch: number;
  readDays: string[];               // ISO dates on which a chapter was opened
  storyOrder: 'chronological' | 'parables' | 'miracles' | 'people' | 'themes';
}

const DEFAULT: State = {
  translation: 'BSB', theme: 'auto', fontSize: 19, lineHeight: 1.65, verseNumbers: true, layout: 'paragraph', font: 'literata',
  position: null, marks: {}, savedStories: [], pinned: 'PSA 46:1',
  widgets: [
    { id: 'votd', on: true }, { id: 'continue', on: true }, { id: 'traits', on: true }, { id: 'story', on: true },
    { id: 'pinned', on: true }, { id: 'saved', on: true }, { id: 'streak', on: false },
  ],
  nativeWidget: { content: 'votd', style: 'paper' },
  voice: null, rate: 0.95, pitch: 1, readDays: [], storyOrder: 'chronological',
};

const KEY = 'selah:v1';
function load(): State {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const s = { ...DEFAULT, ...raw } as State;
    // the Comfort widget became Traits; keep its place and on/off choice
    s.widgets = s.widgets.map((w) => ((w.id as string) === 'feelings' ? { ...w, id: 'traits' } : w));
    // keep widgets list complete if new widgets were added in an update
    for (const w of DEFAULT.widgets) if (!s.widgets.some((x) => x.id === w.id)) s.widgets.push(w);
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
  saveTimer = window.setTimeout(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
    onSaved.forEach((f) => f(state));
  }, 150);
}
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

export function exportBackup() {
  const { marks, savedStories, pinned, readDays } = state;
  return JSON.stringify({ app: 'selah', version: 1, exported: new Date().toISOString(), marks, savedStories, pinned, readDays }, null, 2);
}
export function importBackup(json: string) {
  const d = JSON.parse(json);
  if (d.app !== 'selah') throw new Error('This file is not a Selah backup.');
  setState((s) => ({
    marks: { ...s.marks, ...d.marks },
    savedStories: [...new Set([...s.savedStories, ...(d.savedStories ?? [])])],
    pinned: d.pinned ?? s.pinned,
    readDays: [...new Set([...s.readDays, ...(d.readDays ?? [])])].sort(),
  }));
}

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
