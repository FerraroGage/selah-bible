// Small things that make the web version feel at home on a device.
import { useEffect } from 'react';
import { toast } from '../components/ui.tsx';

/** Keeps the screen on while the calling page is open. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null, live = true;
    const get = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((l) => { if (live) lock = l; else l.release(); }, () => {});
    };
    get();
    document.addEventListener('visibilitychange', get); // the browser drops the lock when the app is hidden
    return () => { live = false; document.removeEventListener('visibilitychange', get); lock?.release(); };
  }, [on]);
}

export function startPlatform() {
  // ask the browser not to clear bookmarks and notes when storage runs low
  navigator.storage?.persist?.().catch(() => {});
  const sw = navigator.serviceWorker;
  if (sw?.controller) sw.addEventListener('controllerchange', () => toast('Selah was updated', { label: 'Reload', run: () => location.reload() }));
}
