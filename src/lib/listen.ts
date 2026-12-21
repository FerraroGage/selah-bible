import { configure, play } from './tts.ts';
import { getState } from './store.ts';
import { trInfo, type PassageVerse } from './bible.ts';

/** Starts reading a list of verses aloud with the person's chosen voice and speed. */
export function listen(verses: PassageVerse[], title: string, tr: string, startKey?: string, onEnd?: () => void) {
  const s = getState();
  const lang = trInfo(tr)?.lang === 'es' ? 'es-ES' : 'en-US';
  configure({ voice: lang.startsWith('en') ? s.voice : null, rate: s.rate, pitch: s.pitch, lang });
  const tracks = verses.map((v) => ({ key: `${v.b}.${v.c}.${v.v}`, label: `${v.c}:${v.v}`, text: v.text }));
  const start = Math.max(0, startKey ? tracks.findIndex((t) => t.key === startKey) : 0);
  play(tracks, title, start, onEnd);
}
