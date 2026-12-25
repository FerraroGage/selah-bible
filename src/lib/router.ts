// Hash routing works the same on Cloudflare Pages, inside the native app, and when opened from a widget.
import { useSyncExternalStore } from 'react';

const get = () => (location.hash.replace(/^#/, '') || '/today');
export function useRoute() {
  const path = useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, get);
  const [p, q = ''] = path.split('?');
  return { parts: p.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q), path };
}
export const go = (path: string, replace = false) => {
  if (replace) history.replaceState(history.state, '', '#' + path), dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = path;
};
export const back = (fallback: string) => (history.length > 1 ? history.back() : go(fallback));
