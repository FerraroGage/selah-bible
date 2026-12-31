import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Icon } from './Icon.tsx';
import { Seg, Sheet, toast } from './ui.tsx';
import { TranslationList } from './Translations.tsx';
import { drawCard, type CardStyle } from '../lib/card.ts';
import { buzz, getState, setState, updateMark, useStore, type Highlight } from '../lib/store.ts';
import { INDEX, fallbackNote, getPassage, langAttrs, plain, prettyRef, trInfo, type PassageVerse } from '../lib/bible.ts';

const COLORS: Highlight[] = ['gold', 'sage', 'sky', 'rose'];

/** Collapses selected verse keys ("JHN.3.16") into a reference such as "JHN 3:16-18". */
export function keysToRef(keys: string[]): string {
  const vs = keys.map((k) => k.split('.')).map(([b, c, v]) => ({ b, c: +c, v: +v }))
    .sort((a, b) => a.c - b.c || a.v - b.v);
  if (!vs.length) return '';
  const f = vs[0], l = vs[vs.length - 1];
  if (f.c === l.c) return f.v === l.v ? `${f.b} ${f.c}:${f.v}` : `${f.b} ${f.c}:${f.v}-${l.v}`;
  return `${f.b} ${f.c}:${f.v}-${l.c}:${l.v}`;
}

/** Every verse in a selection, counting both ends of verses that are printed as one. */
const keysOf = (verses: PassageVerse[]) => verses.flatMap((v) => [v.v, ...(v.to ? [v.to] : [])].map((n) => `${v.b}.${v.c}.${n}`));

export async function shareText(text: string, title: string) {
  try {
    if (Capacitor.isNativePlatform()) return void (await Share.share({ text, title }));
    if (navigator.share) return void (await navigator.share({ text, title }));
  } catch { return; }
  await navigator.clipboard.writeText(text);
  toast('Copied to clipboard');
}

export function verseText(verses: PassageVerse[], tr: string) {
  const ref = prettyRef(keysToRef(keysOf(verses)));
  return `“${verses.map((v) => plain(v.text)).join(' ')}”\n— ${ref} (${tr})`;
}

export function VerseActions({ keys, verses, tr, onDone, onListen }: {
  keys: string[]; verses: PassageVerse[]; tr: string; onDone: () => void; onListen?: (fromKey: string) => void;
}) {
  const marks = useStore((s) => s.marks);
  const names = useStore((s) => s.colorNames);
  const [imageOpen, setImageOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const sel = verses.filter((v) => keys.includes(`${v.b}.${v.c}.${v.v}`));
  const ref = keysToRef(sel.length ? keysOf(sel) : keys);
  const allSaved = keys.every((k) => marks[k]?.saved);
  const color = keys.length && keys.every((k) => marks[k]?.color === marks[keys[0]]?.color) ? marks[keys[0]]?.color : undefined;

  const setColor = (c?: Highlight) => { buzz(); keys.forEach((k) => updateMark(k, (m) => ({ ...m, color: c }))); };
  const toggleSave = () => {
    keys.forEach((k) => updateMark(k, (m) => ({ ...m, saved: !allSaved })));
    toast(allSaved ? 'Removed from Saved' : 'Saved');
    if (!allSaved) onDone();
  };
  const copy = async () => { await navigator.clipboard.writeText(verseText(sel, tr)); toast('Copied'); onDone(); };

  return (
    <div className="verse-panel" role="region" aria-label={`Actions for ${prettyRef(ref)}`}>
      <div style={{ maxWidth: 640, margin: '0 auto' }} className="verse-actions">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <strong style={{ fontSize: 15 }}>{prettyRef(ref)}</strong>
          <button className="btn quiet" onClick={onDone}>Done</button>
        </div>
        <div className="swatches" role="group" aria-label="Highlight color">
          {COLORS.map((c) => (
            <button key={c} className="swatch" style={{ background: `var(--hl-${c})` }} aria-pressed={color === c}
              aria-label={`Highlight ${c}`} title={names[c]} onClick={() => setColor(color === c ? undefined : c)}>{color === c && <Icon name="check" size={18} />}</button>
          ))}
          {color && names[color] && <span className="faint small" style={{ alignSelf: 'center' }}>{names[color]}</span>}
          <button className="swatch none" aria-label="Remove highlight" onClick={() => setColor(undefined)}><Icon name="close" size={16} /></button>
        </div>
        <div className="action-grid">
          <button onClick={toggleSave}><Icon name={allSaved ? 'savedFill' : 'saved'} />{allSaved ? 'Saved' : 'Save'}</button>
          <button onClick={() => setNoteOpen(true)}><Icon name="note" />Note</button>
          <button onClick={copy}><Icon name="copy" />Copy</button>
          <button onClick={() => { shareText(verseText(sel, tr), prettyRef(ref)); onDone(); }}><Icon name="share" />Share</button>
          {!Capacitor.isNativePlatform() && <button onClick={() => setImageOpen(true)}><Icon name="image" />Picture</button>}
          {onListen && <button onClick={() => { onListen(keys.slice().sort()[0]); onDone(); }}><Icon name="speaker" />Listen</button>}
          <button onClick={() => setCompareOpen(true)}><Icon name="compare" />Compare</button>
          <button onClick={() => { setState({ pinned: ref }); toast('Pinned to Today and widgets'); onDone(); }}><Icon name="pin" />Pin</button>
        </div>
      </div>
      {noteOpen && <NoteSheet keyId={keys.slice().sort()[0]} label={prettyRef(ref)} onClose={() => setNoteOpen(false)} />}
      {imageOpen && <ImageSheet text={sel.map((v) => plain(v.text)).join(' ')} label={`${prettyRef(ref)} · ${tr}`} tr={tr} onClose={() => setImageOpen(false)} />}
      {compareOpen && <CompareSheet refStr={ref} tr={tr} onClose={() => setCompareOpen(false)} />}
    </div>
  );
}

function ImageSheet({ text, label, tr, onClose }: { text: string; label: string; tr: string; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [style, setStyle] = useState<CardStyle>(getState().flowers ? 'flowers' : 'paper');
  const [fits, setFits] = useState(true);
  useEffect(() => {
    // the card always uses the light version of the accent, whatever theme the app is in
    const probe = document.createElement('i');
    probe.dataset.accent = getState().accent;
    document.body.append(probe);
    const accent = getComputedStyle(probe).getPropertyValue('--accent-l').trim() || '#8a2f24';
    probe.remove();
    if (canvas.current) drawCard(canvas.current, text, label, style, accent, langAttrs(tr)).then(setFits);
  }, [text, label, style]);
  const send = () => canvas.current?.toBlob(async (blob) => {
    if (!blob) return toast('Couldn’t make the picture');
    const file = new File([blob], `${label.replace(/[^A-Za-z0-9]+/g, '-')}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Picture saved');
  }, 'image/png');
  return (
    <Sheet title="Share as a picture" onClose={onClose}>
      <canvas ref={canvas} className="card-preview" role="img" aria-label={`Picture of ${label}`} style={{ display: fits ? undefined : 'none' }} />
      {!fits && <p className="muted">That’s too much text for one picture. Pick fewer verses and try again.</p>}
      <div style={{ margin: '14px 0' }}><Seg label="Picture style" value={style} onChange={setStyle} options={[['flowers', 'Flowers'], ['paper', 'Paper'], ['night', 'Night'], ['accent', 'Color']]} /></div>
      <button className="btn primary" style={{ width: '100%' }} disabled={!fits} onClick={send}><Icon name="share" size={18} />Share or save</button>
    </Sheet>
  );
}

export function NoteSheet({ keyId, label, onClose }: { keyId: string; label: string; onClose: () => void }) {
  const [text, setText] = useState(() => getState().marks[keyId]?.note ?? '');
  const save = () => { updateMark(keyId, (m) => ({ ...m, note: text.trim() || undefined })); toast(text.trim() ? 'Note saved' : 'Note removed'); onClose(); };
  return (
    <Sheet title={`Note on ${label}`} onClose={onClose}>
      <textarea className="field" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="What stood out to you?" aria-label="Note" />
      <div className="btns" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={save}>Save note</button>
      </div>
    </Sheet>
  );
}

/** What Compare shows until the person chooses: this translation, then the most read ones in its language, and an English one beside other languages. */
export function compareDefaults(tr: string): string[] {
  const { lang } = trInfo(tr);
  const same = INDEX!.translations.filter((t) => t.lang === lang && t.id !== tr).map((t) => t.id);
  return lang === 'en' ? [tr, ...same.slice(0, 5)] : [tr, ...same.slice(0, 5), 'BSB', 'KJV'];
}

export function CompareSheet({ refStr, tr, onClose }: { refStr: string; tr: string; onClose: () => void }) {
  const chosen = useStore((s) => s.compare);
  const [choosing, setChoosing] = useState(false);
  const ids = useMemo(() => {
    const want = new Set(chosen?.length ? [tr, ...chosen] : compareDefaults(tr));
    return [tr, ...INDEX!.translations.map((t) => t.id).filter((id) => want.has(id) && id !== tr)];
  }, [chosen, tr]);
  const [rows, setRows] = useState<Record<string, { text?: string; note?: string }>>({});
  useEffect(() => {
    if (choosing) return;
    let live = true;
    (async () => {
      for (const id of ids) {
        let row;
        try {
          const p = await getPassage(refStr, id, true);
          const text = p.verses.map((v) => plain(v.text)).join(' ');
          row = p.fallbackFrom ? { note: `${fallbackNote(id, p.tr, refStr).split(', so')[0]}.` }
            : text ? { text } : { note: `The ${id} leaves this verse out.` };
        } catch { row = { note: 'Not saved on this device. Connect to the internet to see it.' }; }
        if (!live) return;
        setRows((r) => ({ ...r, [id]: row }));
      }
    })();
    return () => { live = false; };
  }, [refStr, ids, choosing]);
  const toggle = (id: string) => {
    if (id === tr) return toast(`You’re reading the ${tr}, so it always shows`);
    const now = ids.filter((x) => x !== tr);
    const next = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
    setState({ compare: next.length ? next : null });
  };
  if (choosing) return (
    <Sheet title="Choose what to compare" onClose={onClose}>
      <button className="btn primary" style={{ width: '100%' }} onClick={() => setChoosing(false)}>Compare {ids.length}</button>
      {chosen && <button className="btn quiet" style={{ marginTop: 6 }} onClick={() => setState({ compare: null })}>Back to the usual ones</button>}
      <TranslationList picked={ids} onPick={toggle} />
    </Sheet>
  );
  return (
    <Sheet title={`Compare ${prettyRef(refStr)}`} onClose={onClose}>
      {ids.map((id) => {
        const r = rows[id];
        return (
          <div key={id} className="compare-row">
            <h3><span>{id}</span><span className="faint small" style={{ fontWeight: 400 }}>{trInfo(id).name}</span></h3>
            {!r ? <p className="faint small">Loading…</p> : r.note ? <p className="why">{r.note}</p>
              : <p className="serif compare-text" {...langAttrs(id)}>{r.text}</p>}
          </div>
        );
      })}
      <button className="btn" style={{ width: '100%', marginTop: 18 }} onClick={() => setChoosing(true)}>Choose translations</button>
      <p className="faint small" style={{ marginTop: 16 }}>
        Want NIV, ESV or NLT? These are copyrighted, so they can’t be included here.{' '}
        <a className="link" href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(prettyRef(refStr))}&version=NIV;ESV;NLT`} target="_blank" rel="noreferrer">Compare them on Bible Gateway</a>.
      </p>
    </Sheet>
  );
}
