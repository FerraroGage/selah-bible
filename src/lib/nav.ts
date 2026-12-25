// Makes hash navigation behave like a native app: going back returns to the same scroll position,
// each tab remembers where you left it, and the back button closes an open sheet before leaving the page.
import { go } from './router.ts';

let id = Date.now();
let cur = 0;
let curPath = '';
let returned = false;              // true when the last move went back to somewhere already visited
let pending: number | null = null; // scroll position a tab switch wants
let restoring = false;
const pos = new Map<number, number>();
const tabs = new Map<string, { path: string; y: number }>();
const sheets: (() => void)[] = [];

const pathNow = () => location.hash.slice(1) || '/today';
const sectionOf = (p: string) => p.split(/[/?]/)[1] ?? 'today';
export const cameBack = () => returned;

function scrollTo(y: number) {
  const until = performance.now() + 1500;
  restoring = true;
  const stop = () => { restoring = false; removeEventListener('wheel', stop); removeEventListener('touchstart', stop); };
  addEventListener('wheel', stop, { passive: true });
  addEventListener('touchstart', stop, { passive: true });
  const step = () => {
    if (!restoring) return;
    // the page may still be loading its text, so wait until it is tall enough
    if (document.documentElement.scrollHeight - innerHeight >= y || performance.now() > until) { window.scrollTo(0, y); stop(); }
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function sync() {
  const k = history.state?.k as number | undefined;
  if (k && k === cur) return;
  tabs.set(sectionOf(curPath), { path: curPath.replace(/\?v=.*$/, ''), y: pos.get(cur) ?? 0 });
  let y = pending ?? 0;
  if (k && pos.has(k)) { cur = k; y = pos.get(k)!; returned = true; }
  else { cur = ++id; returned = pending != null; history.replaceState({ ...history.state, k: cur }, ''); }
  pending = null;
  curPath = pathNow();
  scrollTo(y);
}

export function startNav() {
  history.scrollRestoration = 'manual';
  cur = ++id;
  curPath = pathNow();
  history.replaceState({ k: cur }, '');
  addEventListener('scroll', () => { if (!restoring) pos.set(cur, scrollY); }, { passive: true });
  addEventListener('popstate', () => {
    if (sheets.length && !history.state?.sheet) sheets[sheets.length - 1]();
    else if (!sheets.length && history.state?.sheet) return history.back(); // skip the placeholder a closed sheet left behind
    sync();
  });
  addEventListener('hashchange', sync);
}

/** Tapping the current tab scrolls to the top, then goes to its first page. Other tabs reopen where they were left. */
export function openTab(tab: string) {
  if (sectionOf(pathNow()) === tab) {
    if (scrollY > 8) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    else if (tab !== 'read' && pathNow() !== `/${tab}`) go(`/${tab}`);
    return;
  }
  const last = tabs.get(tab);
  pending = last?.y ?? 0;
  go(last?.path ?? `/${tab}`);
}

/** Registers an open sheet so the back button closes it. Returns the clean-up function. */
export function holdBack(close: () => void) {
  sheets.push(close);
  if (!history.state?.sheet) history.pushState({ k: cur, sheet: true }, '');
  return () => {
    sheets.splice(sheets.indexOf(close), 1);
    setTimeout(() => { if (!sheets.length && history.state?.sheet) history.back(); });
  };
}
