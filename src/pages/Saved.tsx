import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { Seg, toast } from '../components/ui.tsx';
import { NoteSheet } from '../components/VerseActions.tsx';
import { bookName, loadTranslation, plain, type TranslationData } from '../lib/bible.ts';
import { exportBackup, importBackup, updateMark, useStore, type Highlight, type Mark } from '../lib/store.ts';
import { STORIES } from '../content/stories.ts';

type Tab = 'saved' | 'highlights' | 'notes' | 'stories';
const COLORS: Highlight[] = ['gold', 'sage', 'sky', 'rose'];

export function Saved() {
  const marks = useStore((s) => s.marks);
  const savedStories = useStore((s) => s.savedStories);
  const tr = useStore((s) => s.translation);
  const [tab, setTab] = useState<Tab>('saved');
  const [color, setColor] = useState<Highlight | null>(null);
  const [data, setData] = useState<TranslationData | null>(null);
  const [editing, setEditing] = useState<Mark | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { loadTranslation(tr).then(setData); }, [tr]);

  const all = Object.values(marks).sort((a, b) => b.at - a.at);
  const list = tab === 'saved' ? all.filter((m) => m.saved)
    : tab === 'highlights' ? all.filter((m) => m.color && (!color || m.color === color))
    : tab === 'notes' ? all.filter((m) => m.note) : [];
  const text = (key: string) => { const [b, c, v] = key.split('.'); return data?.[b]?.c[+c - 1]?.[+v - 1] ?? ''; };

  const doExport = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `selah-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const doImport = async (f: File) => {
    try { importBackup(await f.text()); toast('Backup restored'); } catch (e) { toast((e as Error).message); }
  };

  const counts = { saved: all.filter((m) => m.saved).length, highlights: all.filter((m) => m.color).length, notes: all.filter((m) => m.note).length, stories: savedStories.length };

  return (
    <div className="page">
      <header style={{ paddingTop: 28 }}><h1 className="h1">Saved</h1></header>
      <div style={{ marginTop: 14 }}>
        <Seg label="Show" value={tab} onChange={setTab} options={[
          ['saved', `Verses ${counts.saved || ''}`], ['highlights', `Highlights ${counts.highlights || ''}`],
          ['notes', `Notes ${counts.notes || ''}`], ['stories', `Stories ${counts.stories || ''}`]]} />
      </div>
      {tab === 'highlights' && (
        <div className="swatches" style={{ display: 'flex', gap: 12, padding: '14px 0 0' }} role="group" aria-label="Filter by colour">
          <button className="chip" aria-pressed={!color} onClick={() => setColor(null)}>All</button>
          {COLORS.map((c) => <button key={c} className="swatch" aria-label={`Only ${c}`} aria-pressed={color === c} style={{ background: `var(--hl-${c})` }} onClick={() => setColor(color === c ? null : c)} />)}
        </div>
      )}

      {tab !== 'stories' && (
        list.length === 0 ? (
          <div className="empty">
            <div className="serif">{tab === 'saved' ? 'No saved verses yet' : tab === 'notes' ? 'No notes yet' : 'No highlights yet'}</div>
            <p>While reading, tap a verse to save it, highlight it or write a note.</p>
          </div>
        ) : (
          <ul className="rows" style={{ marginTop: 6 }}>
            {list.map((m) => {
              const [b, c, v] = m.key.split('.');
              return (
                <li key={m.key} className="hit" style={{ display: 'flex', gap: 10 }}>
                  <a href={`#/read/${b}/${c}?v=${v}`} style={{ flex: 1, textDecoration: 'none', minWidth: 0 }}>
                    <div className="ref">{m.color && <span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 5, background: `var(--hl-${m.color})`, marginRight: 6, border: '1px solid var(--rule)' }} />}{bookName(b)} {c}:{v}</div>
                    <div className="txt">{plain(text(m.key))}</div>
                    {m.note && <p className="muted" style={{ margin: '6px 0 0', fontSize: 14.5, borderLeft: '2px solid var(--accent)', paddingLeft: 10 }}>{m.note}</p>}
                  </a>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <button className="icon-btn" aria-label="Edit note" onClick={() => setEditing(m)}><Icon name="note" size={19} /></button>
                    <button className="icon-btn" aria-label="Remove" onClick={() => updateMark(m.key, (x) => (tab === 'saved' ? { ...x, saved: false } : tab === 'notes' ? { ...x, note: undefined } : { ...x, color: undefined }))}><Icon name="close" size={18} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}

      {tab === 'stories' && (savedStories.length === 0 ? (
        <div className="empty"><div className="serif">No saved stories</div><p>Tap the bookmark on any story to keep it here.</p></div>
      ) : (
        <ul className="rows" style={{ marginTop: 6 }}>
          {savedStories.map((id) => STORIES.find((s) => s.id === id)).filter(Boolean).map((s) => (
            <li key={s!.id}><a className="row story-row" href={`#/stories/${s!.id}`}><span className="grow"><div className="t">{s!.title}</div><div className="s">{s!.summary}</div></span><Icon name="next" size={18} className="chev" /></a></li>
          ))}
        </ul>
      ))}

      <section className="section">
        <div className="section-head"><span className="eyebrow">Backup</span></div>
        <p className="muted small">Your saved verses, highlights and notes are stored on this device only. Export a backup file to keep them safe or move them to another device.</p>
        <div className="btns">
          <button className="btn" onClick={doExport}><Icon name="download" size={18} />Export backup</button>
          <button className="btn" onClick={() => file.current?.click()}>Restore from file</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
        </div>
      </section>
      {editing && <NoteSheet keyId={editing.key} label={`${bookName(editing.key.split('.')[0])} ${editing.key.split('.').slice(1).join(':')}`} onClose={() => setEditing(null)} />}
    </div>
  );
}
