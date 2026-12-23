import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { toast } from './ui.tsx';

type InstallPrompt = Event & { prompt(): Promise<unknown> };

// Chrome fires this once, usually before Settings is open, so main.tsx imports this file early to catch it.
let saved: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const setSaved = (e: InstallPrompt | null) => { saved = e; listeners.forEach((f) => f()); };
if (!Capacitor.isNativePlatform()) {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); setSaved(e as InstallPrompt); });
  window.addEventListener('appinstalled', () => setSaved(null));
}

const STEPS = [
  { id: 'ios', name: 'iPhone or iPad', how: 'Open this page in Safari, tap Share, then Add to Home Screen.' },
  { id: 'android', name: 'Android', how: 'In Chrome, open the ⋮ menu and tap Install app or Add to Home screen.' },
  { id: 'mac', name: 'Mac', how: 'In Safari, choose File, then Add to Dock. In Chrome, use the install icon in the address bar.' },
  { id: 'desktop', name: 'Windows, Linux or Chromebook', how: 'In Chrome or Edge, use the install icon in the address bar.' },
];

function device() {
  const ua = navigator.userAgent;
  // iPads usually report themselves as Macs, but Macs have no touch screen.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return /Macintosh/.test(ua) ? 'mac' : 'desktop';
}

export function InstallHelp() {
  const [prompt, setPrompt] = useState(saved);
  useEffect(() => {
    const f = () => setPrompt(saved);
    f();
    listeners.add(f);
    return () => { listeners.delete(f); };
  }, []);
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
  if (Capacitor.isNativePlatform() || installed) return null;

  const mine = device();
  const steps = [...STEPS].sort((a, b) => Number(b.id === mine) - Number(a.id === mine));
  return (
    <section className="section">
      <div className="section-head"><h2 className="h2">Install Selah</h2></div>
      <p className="muted small">Selah opens from your home screen like any other app, and what you’ve already loaded works offline.</p>
      {prompt && (
        <button className="btn" onClick={() => {
          prompt.prompt().catch(() => toast('Use your browser’s menu to install'));
          setSaved(null); // the browser only lets each prompt be used once
        }}>Install on this device</button>
      )}
      <ul className="rows">
        {steps.map((d) => (
          <li key={d.id} className="row"><span className="grow"><div className="t">{d.name}</div><div className="s">{d.how}</div></span></li>
        ))}
      </ul>
    </section>
  );
}
