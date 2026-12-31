import { useEffect, useRef, useState } from 'react';
import { Garland, Picture } from '../components/Art.tsx';
import { Icon } from '../components/Icon.tsx';
import { Seg, Sheet, toast } from '../components/ui.tsx';
import { NoteSheet } from '../components/VerseActions.tsx';
import { INDEX, bookName, getPassage, langAttrs, plain } from '../lib/bible.ts';
import { exportBackup, getState, importBackup, setState, updateMark, useStore, type Highlight, type Mark } from '../lib/store.ts';
import { fold } from '../lib/search.ts';
import { STORIES } from '../content/stories.ts';

type Tab = 'saved' | 'highlights' | 'notes' | 'stories';
const COLORS: Highlight[] = ['gold', 'sage', 'sky', 'rose'];

export function Saved() {
  const marks = useStore((s) => s.marks);
  const savedStories = useStore((s) => s.savedStories);
  const tr = useStore((s) => s.translation);
  const [tab, setTab] = useState<Tab>('saved');
  const [color, setColor] = useState<Highlight | null>(null);
  const [editing, setEditing] = useState<Mark | null>(null);
  const file = useRef<HTMLInputElement>(null);
  // Each verse in the current translation, or in another when that one doesn't have it.
  const [texts, setTexts] = useState<Record<string, { text: string; tr: string }>>({});
  const keys = Object.keys(marks).sort().join();
  useEffect(() => {
    let live = true;
    Promise.all(keys.split(',').filter(Boolean).map(async (k) => {
      const [b, c, v] = k.split('.');
      const p = await getPassage(`${b} ${c}:${v}`, tr).catch(() => null);
      return [k, { text: p?.verses.map((x) => plain(x.text)).join(' ') ?? '', tr: p?.tr ?? tr }] as const;
    })).then((all) => { if (live) setTexts(Object.fromEntries(all)); });
    return () => { live = false; };
  }, [tr, keys]);

  const names = useStore((s) => s.colorNames);
  const [byBook, setByBook] = useState(false);
  const [find, setFind] = useState('');
  const [naming, setNaming] = useState(false);
  const order = (k: string) => { const [b, c, v] = k.split('.'); return (INDEX?.books.findIndex((x) => x.id === b) ?? 0) * 1e6 + +c * 1e3 + +v; };
  const text = (key: string) => texts[key]?.text ?? '';
  const from = (key: string) => texts[key]?.tr ?? tr;
  const everything = Object.values(marks).sort((a, b) => (byBook ? order(a.key) - order(b.key) : b.at - a.at));
  const needle = fold(find.trim());
  const all = everything.filter((m) => !needle || fold(`${bookName(m.key.split('.')[0])} ${m.key.split('.').slice(1).join(':')} ${m.note ?? ''} ${text(m.key)}`).includes(needle));
  const remove = (m: Mark) => {
    updateMark(m.key, (x) => (tab === 'saved' ? { ...x, saved: false } : tab === 'notes' ? { ...x, note: undefined } : { ...x, color: undefined }));
    toast(tab === 'notes' ? 'Note removed' : 'Removed', { label: 'Undo', run: () => setState({ marks: { ...getState().marks, [m.key]: m } }) });
  };
  const list = tab === 'saved' ? all.filter((m) => m.saved)
    : tab === 'highlights' ? all.filter((m) => m.color && (!color || m.color === color))
    : tab === 'notes' ? all.filter((m) => m.note) : [];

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
      <Garland />
      <div style={{ marginTop: 14 }}>
        <Seg label="Show" value={tab} onChange={setTab} options={[
          ['saved', `Verses ${counts.saved || ''}`], ['highlights', `Highlights ${counts.highlights || ''}`],
          ['notes', `Notes ${counts.notes || ''}`], ['stories', `Stories ${counts.stories || ''}`]]} />
      </div>
      {tab !== 'stories' && everything.length > 5 && (
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input className="field" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find in saved" aria-label="Find in saved" style={{ fontSize: 16, flex: 1, minWidth: 0 }} />
          <Seg label="Order" value={byBook ? 'book' : 'new'} onChange={(v) => setByBook(v === 'book')} options={[['new', 'Newest'], ['book', 'Bible order']]} />
        </div>
      )}
      {tab === 'highlights' && (
        <div className="swatches" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: '14px 0 0' }} role="group" aria-label="Filter by color">
          <button className="chip" aria-pressed={!color} onClick={() => setColor(null)}>All</button>
          {COLORS.map((c) => <button key={c} className="swatch" title={names[c]} aria-label={`Only ${names[c] ?? c}`} aria-pressed={color === c} style={{ background: `var(--hl-${c})` }} onClick={() => setColor(color === c ? null : c)} />)}
          <button className="chip quiet" onClick={() => setNaming(true)}>Name colors</button>
        </div>
      )}

      {tab !== 'stories' && (
        list.length === 0 ? (
          <div className="empty">
            <Picture name="tailpiece" className="tailpiece" />
            <div className="serif">{needle ? 'Nothing matches' : tab === 'saved' ? 'No saved verses yet' : tab === 'notes' ? 'No notes yet' : 'No highlights yet'}</div>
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
                    <div className="txt" {...langAttrs(from(m.key))}>{text(m.key)}</div>
                    {m.note && <p className="muted" style={{ margin: '6px 0 0', fontSize: 14.5, borderLeft: '2px solid var(--accent)', paddingLeft: 10 }}>{m.note}</p>}
                  </a>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <button className="icon-btn" aria-label="Edit note" onClick={() => setEditing(m)}><Icon name="note" size={19} /></button>
                    <button className="icon-btn" aria-label="Remove" onClick={() => remove(m)}><Icon name="close" size={18} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}

      {tab === 'stories' && (savedStories.length === 0 ? (
        <div className="empty"><Picture name="tailpiece" className="tailpiece" /><div className="serif">No saved stories</div><p>Tap the bookmark on any story to keep it here.</p></div>
      ) : (
        <ul className="rows" style={{ marginTop: 6 }}>
          {savedStories.map((id) => STORIES.find((s) => s.id === id)).filter(Boolean).map((s) => (
            <li key={s!.id}><a className="row story-row" href={`#/stories/${s!.id}`}><span className="grow"><div className="t">{s!.title}</div><div className="s">{s!.summary}</div></span><Icon name="next" size={18} className="chev" /></a></li>
          ))}
        </ul>
      ))}

      <section className="section">
        <div className="section-head"><span className="eyebrow">Backup</span></div>
        <p className="muted small">Your saved verses, notes, plans and settings are stored on this device only. Export a backup file to keep them safe or move them to another device.</p>
        <div className="btns">
          <button className="btn" onClick={doExport}><Icon name="download" size={18} />Export backup</button>
          <button className="btn" onClick={() => file.current?.click()}>Restore from file</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
        </div>
      </section>
      {naming && (
        <Sheet title="What your colors mean" onClose={() => setNaming(false)}>
          <p className="muted small" style={{ marginTop: 0 }}>For example gold for promises and blue for prayers. The name shows when you highlight a verse.</p>
          {COLORS.map((c) => (
            <div key={c} className="setting">
              <span className="swatch" style={{ background: `var(--hl-${c})` }} />
              <input className="field" style={{ fontSize: 16 }} maxLength={24} value={names[c] ?? ''} placeholder={c[0].toUpperCase() + c.slice(1)} aria-label={`Name for ${c}`}
                onChange={(e) => setState((s) => ({ colorNames: { ...s.colorNames, [c]: e.target.value || undefined } }))} />
            </div>
          ))}
        </Sheet>
      )}
      {editing && <NoteSheet keyId={editing.key} label={`${bookName(editing.key.split('.')[0])} ${editing.key.split('.').slice(1).join(':')}`} onClose={() => setEditing(null)} />}
    </div>
  );
}
