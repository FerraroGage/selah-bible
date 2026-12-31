import { play } from './tts.ts';
import { getState } from './store.ts';
import { trInfo, verseLabel, type PassageVerse } from './bible.ts';

/** Starts reading a list of verses aloud, in the language they are written in. */
export function listen(verses: PassageVerse[], title: string, tr: string, startKey?: string, onEnd?: () => void) {
  const s = getState();
  const { lang } = trInfo(tr);
  const tracks = verses.map((v) => ({ key: `${v.b}.${v.c}.${v.v}`, label: `${v.c}:${verseLabel(v)}`, text: v.text }));
  const start = Math.max(0, startKey ? tracks.findIndex((t) => t.key === startKey) : 0);
  play(tracks, title, { lang, voice: s.voices[lang] ?? null, rate: s.rate, pitch: s.pitch, old: tr === 'GNV' || tr === 'TNT' || tr === 'WYC' }, start, onEnd);
}
