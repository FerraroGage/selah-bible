import { setState, useStore, type Theme } from '../lib/store.ts';
import { Seg } from './ui.tsx';

export function TextSettings() {
  const s = useStore((s) => s);
  const themes: [Theme, string, string, string][] = [
    ['auto', 'Auto', 'linear-gradient(135deg,#fbf8f2 50%,#161411 50%)', '#5e574e'],
    ['paper', 'Aa', '#fbf8f2', '#24211c'], ['sepia', 'Aa', '#f3e9d6', '#3a2e20'], ['night', 'Aa', '#161411', '#e8e1d5'],
  ];
  return (
    <div>
      <div className="setting">
        <span>Page</span>
        <div className="theme-swatches" role="group" aria-label="Page colour">
          {themes.map(([id, label, bg, fg]) => (
            <button key={id} aria-pressed={s.theme === id} onClick={() => setState({ theme: id })} style={{ background: bg, color: fg }}
              aria-label={id === 'auto' ? 'Match device' : id}>{label}</button>
          ))}
        </div>
      </div>
      <div className="setting">
        <label htmlFor="fs">Text size</label>
        <span className="faint small" style={{ width: 34, textAlign: 'right' }}>{s.fontSize}</span>
        <input id="fs" type="range" min={14} max={30} step={1} value={s.fontSize} onChange={(e) => setState({ fontSize: +e.target.value })} />
      </div>
      <div className="setting">
        <label htmlFor="lh">Line spacing</label>
        <input id="lh" type="range" min={1.35} max={2.1} step={0.05} value={s.lineHeight} onChange={(e) => setState({ lineHeight: +e.target.value })} />
      </div>
      <div className="setting">
        <span>Typeface</span>
        <Seg label="Typeface" value={s.font} onChange={(font) => setState({ font })} options={[['literata', 'Literata'], ['source', 'Source Serif'], ['system', 'Sans']]} />
      </div>
      <div className="setting">
        <span>Layout</span>
        <Seg label="Layout" value={s.layout} onChange={(layout) => setState({ layout })} options={[['paragraph', 'Paragraphs'], ['verse', 'Verse by verse']]} />
      </div>
      <div className="setting">
        <label htmlFor="vn">Verse numbers</label>
        <input id="vn" className="toggle" type="checkbox" checked={s.verseNumbers} onChange={(e) => setState({ verseNumbers: e.target.checked })} />
      </div>
    </div>
  );
}
