// Read-aloud. On the web this uses the browser's speech engine (Siri voices on Apple devices,
// Google / Microsoft neural voices elsewhere). Inside the Android / iOS app it uses the phone's
// native text-to-speech engine through a Capacitor plugin, because Android's WebView has no speech API.
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { useSyncExternalStore } from 'react';
import { toast } from '../components/ui.tsx';

export interface Voice { id: string; name: string; lang: string; quality: number; local: boolean }
export interface Track { key: string; label: string; text: string }

const native = Capacitor.isNativePlatform();
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
export const ttsAvailable = native || !!synth;

/** Higher is better. Premium/enhanced/neural voices sound far more natural than the defaults. */
function score(name: string, local: boolean) {
  const n = name.toLowerCase();
  let q = 0;
  if (/premium/.test(n)) q += 60;
  if (/enhanced|neural|natural/.test(n)) q += 45;
  if (/siri/.test(n)) q += 35;
  if (/google/.test(n)) q += 25;
  if (/online/.test(n)) q += 10;
  if (/(ava|zoe|evan|nathan|samantha|daniel|serena|allison|tom|aria|jenny|guy|libby|sonia|ryan)/.test(n)) q += 8;
  if (/(compact|espeak|robot|zarvox|bad news|bells|bubbles|cellos|whisper|jester|organ|superstar|trinoids|wobble|bahh|boing|albert|fred|junior|ralph|kathy)/.test(n)) q -= 80;
  if (local) q += 2;
  return q;
}

let nativeVoices: SpeechSynthesisVoice[] = [];
export async function listVoices(lang = 'en'): Promise<Voice[]> {
  let raw: { name: string; lang: string; localService: boolean; voiceURI: string }[] = [];
  if (native) {
    const r = await TextToSpeech.getSupportedVoices();
    nativeVoices = r.voices as unknown as SpeechSynthesisVoice[];
    raw = r.voices.map((v, i) => ({ name: v.name, lang: v.lang, localService: v.localService, voiceURI: String(i) }));
  } else if (synth) {
    raw = synth.getVoices();
    if (!raw.length) {
      await new Promise((res) => { synth.onvoiceschanged = () => res(null); setTimeout(res, 1200); });
      raw = synth.getVoices();
    }
  }
  return raw
    .filter((v) => v.lang.toLowerCase().startsWith(lang))
    .map((v) => ({ id: v.voiceURI, name: v.name, lang: v.lang, local: v.localService, quality: score(v.name, v.localService) }))
    .sort((a, b) => b.quality - a.quality || a.name.localeCompare(b.name));
}

/** Text tuned for the ear: small caps LORD read as "Lord", italics markers removed. */
export function speakable(t: string) {
  return t.replace(/_/g, '').replace(/\bLORD\b/g, 'Lord').replace(/\bGOD\b/g, 'God').replace(/\n/g, ', ').replace(/\s+/g, ' ');
}

// ---------- player state ----------
interface PlayerState {
  tracks: Track[]; index: number; playing: boolean; title: string; sleepAt: number | null; onEnd?: () => void;
}
let ps: PlayerState = { tracks: [], index: 0, playing: false, title: '', sleepAt: null };
const subs = new Set<() => void>();
const set = (p: Partial<PlayerState>) => { ps = { ...ps, ...p }; subs.forEach((f) => f()); };
export const usePlayer = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ps);

let opts = { voice: null as string | null, rate: 1, pitch: 1, lang: 'en-US' };
export function configure(o: Partial<typeof opts>) { opts = { ...opts, ...o }; }

let token = 0; // increments whenever playback is interrupted, so stale callbacks are ignored
let sleepTimer: number | undefined;

async function speakOne(text: string, t: number): Promise<void> {
  if (native) {
    const voiceIdx = opts.voice != null ? Number(opts.voice) : undefined;
    await TextToSpeech.speak({
      text, lang: opts.lang, rate: opts.rate, pitch: opts.pitch, volume: 1, category: 'playback',
      ...(voiceIdx != null && !Number.isNaN(voiceIdx) && nativeVoices[voiceIdx] ? { voice: voiceIdx } : {}),
    });
    return;
  }
  return new Promise((resolve, reject) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = synth!.getVoices().find((x) => x.voiceURI === opts.voice);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = opts.lang;
    u.rate = opts.rate; u.pitch = opts.pitch;
    u.onend = () => resolve();
    u.onerror = (e) => (e.error === 'interrupted' || e.error === 'canceled' ? resolve() : reject(e.error));
    // Chrome stops long utterances after ~15 s unless nudged; one verse at a time keeps us well under that.
    if (t === token) synth!.speak(u);
  });
}

async function run() {
  const t = ++token;
  set({ playing: true });
  while (t === token && ps.index < ps.tracks.length) {
    if (ps.sleepAt && Date.now() >= ps.sleepAt) { stop(); return; }
    try { await speakOne(speakable(ps.tracks[ps.index].text), t); } catch {
      stop();
      toast(native ? 'Read-aloud failed. Check that a text-to-speech engine is installed.' : 'This browser couldn’t start read-aloud.');
      return;
    }
    if (t !== token) return;
    if (ps.index + 1 < ps.tracks.length) set({ index: ps.index + 1 });
    else { set({ playing: false }); const cb = ps.onEnd; ps.onEnd = undefined; cb?.(); return; }
  }
}

async function halt() {
  token++;
  if (native) await TextToSpeech.stop().catch(() => {});
  else synth?.cancel();
}

export function play(tracks: Track[], title: string, start = 0, onEnd?: () => void) {
  halt().then(() => { set({ tracks, index: start, title, onEnd }); run(); });
}
export function pause() { halt(); set({ playing: false }); }
export function resume() { if (ps.tracks.length) run(); }
export function stop() { halt(); clearTimeout(sleepTimer); set({ tracks: [], index: 0, playing: false, title: '', sleepAt: null, onEnd: undefined }); }
export function skip(delta: number) {
  const i = Math.max(0, Math.min(ps.tracks.length - 1, ps.index + delta));
  halt().then(() => { set({ index: i }); run(); });
}
export function setSleep(minutes: number | null) {
  clearTimeout(sleepTimer);
  if (!minutes) return set({ sleepAt: null });
  const at = Date.now() + minutes * 60000;
  set({ sleepAt: at });
  sleepTimer = window.setTimeout(() => stop(), minutes * 60000);
}
