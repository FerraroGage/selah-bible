import { buzz, setState, useStore, type Accent, type Font, type Theme } from '../lib/store.ts';
import { Seg } from './ui.tsx';

const THEMES: [Theme, string, string, string][] = [
  ['auto', 'Auto', 'linear-gradient(135deg,#fbf8f2 50%,#161411 50%)', '#8f877b'],
  ['paper', 'Paper', '#fbf8f2', '#24211c'], ['sepia', 'Sepia', '#f3e9d6', '#3a2e20'], ['night', 'Night', '#161411', '#e8e1d5'], ['black', 'Black', '#000', '#d6cfc3'],
];
const ACCENTS: [Accent, string][] = [['oxblood', 'Oxblood'], ['forest', 'Forest'], ['navy', 'Navy'], ['plum', 'Plum'], ['ochre', 'Ochre'], ['ink', 'Ink']];
const FONTS: [Font, string][] = [['literata', 'Literata'], ['garamond', 'Garamond'], ['source', 'Source Serif'], ['atkinson', 'Easy read'], ['system', 'Sans']];

export function Toggle({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="setting">
      <label htmlFor={id}>{label}{hint && <span className="hint">{hint}</span>}</label>
      <input id={id} className="toggle" type="checkbox" role="switch" checked={checked} onChange={(e) => { buzz(); onChange(e.target.checked); }} />
    </div>
  );
}

export function AccentPicker() {
  const accent = useStore((s) => s.accent);
  return (
    <div className="setting stack">
      <span>Accent color</span>
      <div className="accents" role="group" aria-label="Accent color">
        {ACCENTS.map(([id, name]) => (
          <button key={id} data-accent={id} aria-pressed={accent === id} aria-label={name} title={name} onClick={() => { buzz(); setState({ accent: id }); }}><i /></button>
        ))}
      </div>
    </div>
  );
}

export function TextSettings() {
  const s = useStore((s) => s);
  return (
    <div>
      <div className="setting stack">
        <span>Page</span>
        <div className="theme-swatches" role="group" aria-label="Page color">
          {THEMES.map(([id, label, bg, fg]) => (
            <button key={id} aria-pressed={s.theme === id} onClick={() => { buzz(); setState({ theme: id }); }}
              aria-label={id === 'auto' ? 'Match device' : label}><i style={{ background: bg, color: fg }}>Aa</i>{label}</button>
          ))}
        </div>
      </div>
      <div className="setting">
        <span>Text size</span>
        <div className="stepper">
          <button aria-label="Smaller text" disabled={s.fontSize <= 14} onClick={() => setState({ fontSize: s.fontSize - 1 })} style={{ fontSize: 14 }}>A</button>
          <span aria-live="polite">{s.fontSize}</span>
          <button aria-label="Larger text" disabled={s.fontSize >= 32} onClick={() => setState({ fontSize: s.fontSize + 1 })} style={{ fontSize: 21 }}>A</button>
        </div>
      </div>
      <div className="setting">
        <label htmlFor="lh">Line spacing</label>
        <input id="lh" type="range" min={1.35} max={2.1} step={0.05} value={s.lineHeight} onChange={(e) => setState({ lineHeight: +e.target.value })} />
      </div>
      <div className="setting stack">
        <span>Typeface</span>
        <div className="chips" role="group" aria-label="Typeface">
          {FONTS.map(([id, name]) => <button key={id} className={`chip f-${id}`} aria-pressed={s.font === id} onClick={() => setState({ font: id })}>{name}</button>)}
        </div>
      </div>
      <div className="setting">
        <span>Layout</span>
        <Seg label="Layout" value={s.layout} onChange={(layout) => setState({ layout })} options={[['paragraph', 'Paragraphs'], ['verse', 'By verse']]} />
      </div>
      <div className="setting">
        <span>Column width</span>
        <Seg label="Column width" value={s.measure} onChange={(measure) => setState({ measure })} options={[['narrow', 'Narrow'], ['normal', 'Normal'], ['wide', 'Wide']]} />
      </div>
      <Toggle id="vn" label="Verse numbers" checked={s.verseNumbers} onChange={(verseNumbers) => setState({ verseNumbers })} />
      <Toggle id="ju" label="Straight right edge" checked={s.justify} onChange={(justify) => setState({ justify })} />
    </div>
  );
}
