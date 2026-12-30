import { useState } from 'react';
import { Icon } from './Icon.tsx';
import { Sheet } from './ui.tsx';
import { usePlayer, pause, resume, skip, stop, setSleep, configure } from '../lib/tts.ts';
import { setState, useStore } from '../lib/store.ts';
import { Toggle } from './TextSettings.tsx';

const SPEEDS = [0.75, 0.85, 0.95, 1.1, 1.25, 1.5];

export function Player() {
  const p = usePlayer();
  const [open, setOpen] = useState(false);
  const rate = useStore((s) => s.rate);
  const follow = useStore((s) => s.followAudio);
  if (!p.tracks.length) return null;
  const cur = p.tracks[p.index];
  const left = p.sleepAt ? Math.max(0, Math.round((p.sleepAt - Date.now()) / 60000)) : null;
  return (
    <div className="player" role="region" aria-label="Audio player">
      <button className="grow" onClick={() => setOpen(true)} aria-label="Listening options">
        <div className="pt">{p.title}</div>
        <div className="ps">{cur?.label} · {rate}×{left != null && ` · stops in ${left} min`}</div>
      </button>
      <button className="icon-btn" onClick={() => skip(-1)} aria-label="Previous verse"><Icon name="back" /></button>
      <button className="icon-btn" onClick={() => (p.playing ? pause() : resume())} aria-label={p.playing ? 'Pause' : 'Play'}>
        <Icon name={p.playing ? 'pause' : 'play'} />
      </button>
      <button className="icon-btn" onClick={() => skip(1)} aria-label="Next verse"><Icon name="next" /></button>
      <button className="icon-btn" onClick={stop} aria-label="Stop"><Icon name="close" /></button>
      <div className="bar"><i style={{ width: `${((p.index + 1) / p.tracks.length) * 100}%` }} /></div>
      {open && (
        <Sheet title="Listening" onClose={() => setOpen(false)}>
          <div className="setting stack">
            <span>Speed</span>
            <div className="chips" role="group" aria-label="Speed">
              {SPEEDS.map((r) => <button key={r} className="chip" aria-pressed={rate === r} onClick={() => { setState({ rate: r }); configure({ rate: r }); if (p.playing) skip(0); }}>{r}×</button>)}
            </div>
          </div>
          <div className="setting stack">
            <span>Sleep timer</span>
            <div className="chips" role="group" aria-label="Sleep timer">
              {[null, 5, 10, 15, 30, 60].map((m) => <button key={String(m)} className="chip" aria-pressed={m === null ? !p.sleepAt : false} onClick={() => { setSleep(m); setOpen(false); }}>{m ? `${m} min` : 'Off'}</button>)}
            </div>
          </div>
          <Toggle id="fa" label="Scroll along with the voice" checked={follow} onChange={(followAudio) => setState({ followAudio })} />
          <p className="faint small">Voices are in <a className="link" href="#/settings" onClick={() => setOpen(false)}>Settings</a>.</p>
        </Sheet>
      )}
    </div>
  );
}
