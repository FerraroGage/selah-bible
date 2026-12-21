import { useState } from 'react';
import { Icon } from './Icon.tsx';
import { Sheet } from './ui.tsx';
import { usePlayer, pause, resume, skip, stop, setSleep } from '../lib/tts.ts';

export function Player() {
  const p = usePlayer();
  const [sleepOpen, setSleepOpen] = useState(false);
  if (!p.tracks.length) return null;
  const cur = p.tracks[p.index];
  const left = p.sleepAt ? Math.max(0, Math.round((p.sleepAt - Date.now()) / 60000)) : null;
  return (
    <div className="player" role="region" aria-label="Audio player">
      <div className="grow">
        <div className="pt">{p.title}</div>
        <div className="ps">{cur?.label}{left != null && ` · sleep in ${left} min`}</div>
      </div>
      <button className="icon-btn" onClick={() => skip(-1)} aria-label="Previous verse"><Icon name="back" /></button>
      <button className="icon-btn" onClick={() => (p.playing ? pause() : resume())} aria-label={p.playing ? 'Pause' : 'Play'}>
        <Icon name={p.playing ? 'pause' : 'play'} />
      </button>
      <button className="icon-btn" onClick={() => skip(1)} aria-label="Next verse"><Icon name="next" /></button>
      <button className={'icon-btn' + (p.sleepAt ? ' on' : '')} onClick={() => setSleepOpen(true)} aria-label="Sleep timer"><Icon name="timer" /></button>
      <button className="icon-btn" onClick={stop} aria-label="Stop"><Icon name="close" /></button>
      <div className="bar"><i style={{ width: `${((p.index + 1) / p.tracks.length) * 100}%` }} /></div>
      {sleepOpen && (
        <Sheet title="Sleep timer" onClose={() => setSleepOpen(false)}>
          <ul className="rows">
            {[null, 5, 10, 15, 30, 45, 60].map((m) => (
              <li key={String(m)}><button className="row" onClick={() => { setSleep(m); setSleepOpen(false); }}>
                <span className="grow t">{m ? `${m} minutes` : 'Off'}</span>
              </button></li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
