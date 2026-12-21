// Bridges the web app to native home-screen widgets (Android AppWidget / iOS WidgetKit).
// The app writes a small JSON snapshot; the widget reads it and picks today's entry itself,
// so the widget stays correct for two weeks even if the app is not opened.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { go } from './router.ts';
import { getPassage, plain, prettyRef, bookName, todayISO, dayOfYear } from './bible.ts';
import { VOTD } from '../content/votd.ts';
import { getState, onSaved, type State } from './store.ts';

interface WidgetBridgePlugin { update(o: { json: string }): Promise<void>; consumeRoute(): Promise<{ route: string | null }> }
const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

export const votdRef = (d = new Date()) => VOTD[(dayOfYear(d) - 1 + VOTD.length) % VOTD.length];

let last = '';
async function push(s: State) {
  if (!Capacitor.isNativePlatform()) return;
  const days = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    const ref = votdRef(d);
    const p = await getPassage(ref, s.translation);
    days.push({ date: todayISO(d), ref: `${prettyRef(ref)} · ${p.tr}`, text: p.verses.map((v) => plain(v.text)).join(' ') });
  }
  let pinned = null;
  if (s.pinned) {
    const p = await getPassage(s.pinned, s.translation);
    pinned = { ref: `${prettyRef(s.pinned)} · ${p.tr}`, text: p.verses.map((v) => plain(v.text)).join(' ') };
  }
  const json = JSON.stringify({
    content: s.nativeWidget.content, style: s.nativeWidget.style, days, pinned,
    continue: s.position ? { ref: `${bookName(s.position.b)} ${s.position.c}`, url: `#/read/${s.position.b}/${s.position.c}` } : null,
  });
  if (json === last) return;
  last = json;
  await WidgetBridge.update({ json }).catch(() => {});
}

/** Opens the page a widget tap asked for. */
async function followWidgetTap() {
  const r = await WidgetBridge.consumeRoute().catch(() => null);
  if (r?.route) go(r.route);
}

export function startWidgetSync() {
  if (!Capacitor.isNativePlatform()) return;
  onSaved.add((s) => { push(s); });
  push(getState());
  followWidgetTap();
  App.addListener('resume', () => { followWidgetTap(); push(getState()); });
  // iOS widgets open the app with selah://open?route=/read/JHN/3
  App.addListener('appUrlOpen', ({ url }) => {
    const route = new URL(url).searchParams.get('route');
    if (route?.startsWith('/')) go(route);
  });
}
