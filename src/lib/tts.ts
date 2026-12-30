// Read-aloud. On the web this uses the browser's speech engine (Siri voices on Apple devices,
// Google / Microsoft neural voices elsewhere). Inside the Android / iOS app it uses the phone's
// native text-to-speech engine through a Capacitor plugin, because Android's WebView has no speech API.
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { useSyncExternalStore } from 'react';
import { toast } from '../components/ui.tsx';
import { INDEX } from './bible.ts';
import { autoVoice, breaths, rank, speakable, speechTag, type RawVoice, type Voice } from './speech.ts';

export type { Voice } from './speech.ts';
export interface Track { key: string; label: string; text: string }

const native = Capacitor.isNativePlatform();
const android = Capacitor.getPlatform() === 'android';
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
export const ttsAvailable = native || !!synth;
const device = () => navigator.languages ?? [navigator.language];

// ---------- voices ----------
let raw: RawVoice[] = [];
async function loadVoices(): Promise<RawVoice[]> {
  if (native) {
    // Android starts its speech engine in the background and has no voices until it is up
    for (let i = 0; i < 6; i++) {
      try { raw = (await TextToSpeech.getSupportedVoices()).voices; } catch { raw = []; }
      if (raw.length) break;
      await new Promise((r) => setTimeout(r, 400));
    }
  } else if (synth) {
    raw = synth.getVoices();
    if (!raw.length) {
      await new Promise((res) => { synth.onvoiceschanged = () => res(null); setTimeout(res, 1200); });
      raw = synth.getVoices();
    }
  }
  return raw;
}
if (ttsAvailable) loadVoices().catch(() => {}); // so the first tap on Listen already knows them
export async function listVoices(lang = 'en'): Promise<Voice[]> {
  await loadVoices();
  return rank(raw, lang, speechTag(lang, device()));
}

// ---------- player state ----------
interface PlayerState {
  tracks: Track[]; index: number; playing: boolean; title: string; sleepAt: number | null; onEnd?: () => void;
}
let ps: PlayerState = { tracks: [], index: 0, playing: false, title: '', sleepAt: null };
const subs = new Set<() => void>();
const set = (p: Partial<PlayerState>) => { ps = { ...ps, ...p }; subs.forEach((f) => f()); };
export const usePlayer = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ps);

export interface SpeechOptions { lang: string; voice: string | null; rate: number; pitch: number; old?: boolean }
let opts: SpeechOptions = { lang: 'en', voice: null, rate: 1, pitch: 1 };
/** Changes the speed or pitch of what is already playing, from the next thing said. */
export function configure(o: Partial<SpeechOptions>) { opts = { ...opts, ...o }; }

let token = 0; // increments whenever playback is interrupted, so stale callbacks are ignored
let sleepTimer: number | undefined;

/** A verse, or a piece of a long one. */
interface Unit { track: number; text: string }
interface Speaker { tag: string; id: string | null }

/** Picks the accent and voice, or null when this device can't speak the language at all. */
function speaker(): Speaker | null {
  const pick = (lang: string): Speaker | null => {
    const tag = speechTag(lang, device());
    const voices = rank(raw, lang, tag).filter((v) => !blocked.has(v.id));
    if (raw.length && !voices.length) return rank(raw, lang, tag).length ? { tag, id: null } : null;
    const chosen = voices.find((v) => v.id === opts.voice);
    const v = chosen ?? autoVoice(voices);
    if (v) return { tag: v.lang.replace(/_/g, '-'), id: v.id };
    // the device's own choice, but in an accent it has
    const near = voices.find((x) => x.lang.replace(/_/g, '-').toLowerCase() === tag.toLowerCase()) ?? voices[0];
    return { tag: near ? near.lang.replace(/_/g, '-') : tag, id: null };
  };
  // few devices have a Latin voice; an Italian one reads it the way the Church does
  return pick(opts.lang) ?? (opts.lang === 'la' ? pick('it') : null);
}

// Chrome can lose an utterance that nothing refers to any more, and then never says that it ended.
const speaking = new Set<SpeechSynthesisUtterance>();

function say(text: string, who: Speaker, add: boolean, started: () => void): Promise<void> {
  if (native) {
    const voice = who.id == null ? -1 : raw.findIndex((v) => v.voiceURI === who.id);
    started();
    return TextToSpeech.speak({
      text, lang: who.tag, rate: opts.rate, pitch: opts.pitch, volume: 1, category: 'playback',
      queueStrategy: add ? 1 : 0, ...(voice >= 0 ? { voice } : {}),
    });
  }
  return new Promise((resolve, reject) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = who.id == null ? undefined : synth!.getVoices().find((x) => x.voiceURI === who.id);
    if (v) u.voice = v;
    u.lang = who.tag;
    u.rate = opts.rate; u.pitch = opts.pitch;
    const done = () => { speaking.delete(u); resolve(); };
    u.onstart = started;
    u.onend = done;
    u.onerror = (e) => { speaking.delete(u); if (e.error === 'interrupted' || e.error === 'canceled') resolve(); else reject(new Error(e.error)); };
    speaking.add(u);
    synth!.speak(u);
  });
}

const blocked = new Set<string>(); // voices the device lists but couldn't use

/** Silences the engine. */
function hush() {
  if (native) return TextToSpeech.stop().catch(() => {});
  synth?.cancel(); synth?.resume?.();
  speaking.clear();
}

/** Starts from the current verse. `skip` leaves out pieces of it that were already said; `tries` counts restarts after trouble. */
function start(skip = 0, tries = 0) {
  const t = ++token;
  set({ playing: true });
  const go = () => { if (t === token) run(t, skip, tries); };
  if (native) hush()!.then(go);
  // a browser that was just told to stop ignores whatever follows at once, so give it a moment
  else if (synth!.speaking || synth!.pending) { hush(); setTimeout(go, 120); }
  else go();
}

function run(t: number, skip: number, tries: number) {
  const who = speaker();
  if (!who) {
    toast(`This device has no ${INDEX?.languages[opts.lang]?.name ?? 'matching'} voice yet. You can add one in its text-to-speech settings.`);
    return stop();
  }
  const first = ps.index;
  const units: Unit[] = ps.tracks.slice(first).flatMap((x, i) => breaths(speakable(x.text, opts.old)).map((text) => ({ track: first + i, text })));
  let next = skip, ended = skip, began = skip - 1, quiet = 0;

  /** Goes on from piece `i` with a fresh start. */
  const restart = (i: number, n: number) => {
    set({ index: units[i].track });
    start(i - units.findIndex((u) => u.track === units[i].track), n);
  };
  const reached = (i: number) => {
    ended = Math.max(ended, i); quiet = 0;
    if (ended < units.length) { if (units[ended].track !== ps.index) set({ index: units[ended].track }); return true; }
    token++;
    set({ playing: false });
    const cb = ps.onEnd; ps.onEnd = undefined; cb?.();
    return false;
  };
  const fail = (e: unknown) => {
    // a voice can be listed and still not work, for example when it isn't downloaded: go on without it
    if (who.id != null) { blocked.add(who.id); return restart(ended, tries); }
    if (tries < 5 && /not yet init/i.test(String((e as Error)?.message))) { setTimeout(() => { if (t === token) restart(ended, tries + 1); }, 400); return; }
    stop();
    toast(native ? 'Read-aloud failed. Check that a text-to-speech engine is installed.' : 'This browser couldn’t start read-aloud.');
  };
  // Hand the engine the next piece while it is still saying this one, so there is no gap between verses.
  // iOS doesn't reliably report the end of pieces that wait in line, so it gets one at a time.
  const ahead = native && !android ? 1 : 2;
  const feed = () => {
    while (t === token && next < units.length && next - ended < ahead) {
      const i = next++;
      say(units[i].text, who, i > skip, () => { began = Math.max(began, i); quiet = 0; })
        .then(() => { if (t === token && reached(i + 1)) feed(); }, (e) => { if (t === token) fail(e); });
    }
  };
  feed();
  // Browsers sometimes drop a piece without a word. If nothing has been heard for a few seconds, carry on from there.
  if (native) return;
  const watch = setInterval(() => {
    if (t !== token) return clearInterval(watch);
    if (document.hidden || synth!.speaking || synth!.pending) { quiet = 0; return; }
    if (++quiet < 4) return;
    clearInterval(watch);
    if (began >= ended) { if (reached(ended + 1)) restart(ended, tries); } // it was said; only the word that it ended got lost
    else if (tries < 2) restart(ended, tries + 1);
    else fail(new Error('silent'));
  }, 1000);
}

export function play(tracks: Track[], title: string, o: SpeechOptions, from = 0, onEnd?: () => void) {
  opts = o;
  set({ tracks, index: from, title, onEnd });
  start();
}
export function pause() { token++; hush(); set({ playing: false }); }
export function resume() { if (ps.tracks.length) start(); }
export function stop() { token++; hush(); clearTimeout(sleepTimer); set({ tracks: [], index: 0, playing: false, title: '', sleepAt: null, onEnd: undefined }); }
export function skip(delta: number) {
  set({ index: Math.max(0, Math.min(ps.tracks.length - 1, ps.index + delta)) });
  start();
}
export function setSleep(minutes: number | null) {
  clearTimeout(sleepTimer);
  if (!minutes) return set({ sleepAt: null });
  set({ sleepAt: Date.now() + minutes * 60000 });
  sleepTimer = window.setTimeout(() => stop(), minutes * 60000);
}
