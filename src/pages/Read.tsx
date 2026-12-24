import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { Scripture } from '../components/Scripture.tsx';
import { Sheet, Spinner } from '../components/ui.tsx';
import { TextSettings } from '../components/TextSettings.tsx';
import { VerseActions } from '../components/VerseActions.tsx';
import { INDEX, booksOf, bookName, loadTranslation, todayISO, trInfo, type PassageVerse, type TranslationData } from '../lib/bible.ts';
import { setState, useStore } from '../lib/store.ts';
import { go, useRoute } from '../lib/router.ts';
import { listen } from '../lib/listen.ts';
import { usePlayer } from '../lib/tts.ts';
import { parseHuman } from '../lib/ref.ts';
import { SearchResults, openRef } from './Search.tsx';

export function Read() {
  const { parts, query } = useRoute();
  const tr = useStore((s) => s.translation);
  const position = useStore((s) => s.position);
  const b = parts[1] ?? position?.b ?? 'JHN';
  const c = Number(parts[2] ?? (parts[1] ? 1 : position?.c ?? 1));
  const focus = query.get('v');
  const [data, setData] = useState<TranslationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picker, setPicker] = useState<'book' | 'tr' | 'text' | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const player = usePlayer();
  const [q, setQ] = useState(query.get('q') ?? '');
  const [found, setFound] = useState(q.trim());   // q after a short pause, so typing stays quick
  const box = useRef<HTMLInputElement>(null);
  const searching = q.trim() !== '';

  useEffect(() => { const t = setTimeout(() => setFound(q.trim()), 220); return () => clearTimeout(t); }, [q]);
  // Keep the search in the address, so going back from a verse returns to the results.
  useEffect(() => {
    const [path, qs = ''] = (location.hash.slice(1) || '/read').split('?');
    const params = new URLSearchParams(qs);
    if (!path.startsWith('/read') || (params.get('q') ?? '') === found) return;
    if (found) params.set('q', found); else params.delete('q');
    history.replaceState(null, '', `#${path}${params.size ? `?${params}` : ''}`);
  }, [found]);
  useEffect(() => {
    const f = () => { const v = new URLSearchParams(location.hash.split('?')[1]).get('q') ?? ''; setQ(v); setFound(v); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);

  useEffect(() => { setData(null); setError(null); loadTranslation(tr).then(setData, (e) => setError(String(e.message || e))); }, [tr]);

  const book = data?.[b];
  const missing = data && (!book || !book.c[c - 1]);
  const books = useMemo(() => (INDEX ? booksOf(tr) : []), [tr]);
  const bi = books.findIndex((x) => x.id === b);

  const verses: PassageVerse[] = useMemo(() => {
    if (!book?.c[c - 1]) return [];
    return book.c[c - 1].map((text, i) => ({ b, c, v: i + 1, text, flag: book.f[c - 1]?.[i] ?? '-' })).filter((v) => v.text);
  }, [book, b, c]);

  // remember place and the day's reading
  useEffect(() => {
    if (!verses.length || searching) return;
    setState((s) => ({ position: { b, c }, readDays: s.readDays.includes(todayISO()) ? s.readDays : [...s.readDays, todayISO()].slice(-400) }));
    setSel(new Set());
    if (focus) {
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-key="${b}.${c}.${focus}"]`);
        el?.scrollIntoView({ block: 'center' });
        setSel(new Set([`${b}.${c}.${focus}`]));
      });
    } else window.scrollTo(0, 0);
  }, [verses, b, c, focus, searching]);

  const prev = bi < 0 ? null : c > 1 ? { b, c: c - 1 } : bi > 0 ? { b: books[bi - 1].id, c: books[bi - 1].chapters } : null;
  const next = bi < 0 ? null : c < books[bi].chapters ? { b, c: c + 1 } : bi < books.length - 1 ? { b: books[bi + 1].id, c: 1 } : null;
  const href = (x: { b: string; c: number }) => `#/read/${x.b}/${x.c}`;

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select') || picker || searching) return;
      if (e.key === 'ArrowLeft' && prev) go(href(prev).slice(1));
      if (e.key === 'ArrowRight' && next) go(href(next).slice(1));
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });

  const title = `${bookName(b)} ${c}`;
  const startListening = (fromKey?: string) =>
    listen(verses, title, tr, fromKey, () => { if (next) { go(href(next).slice(1)); setTimeout(() => window.dispatchEvent(new Event('selah:continue')), 400); } });
  // keep reading into the next chapter when audio reaches the end
  useEffect(() => {
    const f = () => startListening();
    addEventListener('selah:continue', f);
    return () => removeEventListener('selah:continue', f);
  });

  const toggle = (key: string) => setSel((s) => { const n = new Set(s); n.has(key) ? n.delete(key) : n.add(key); return n; });
  const speakingKey = player.playing || player.tracks.length ? player.tracks[player.index]?.key : null;
  const isPsalm = b === 'PSA';

  return (
    <div className="page">
      <form className="search-box reader-search" role="search" onSubmit={(e) => {
        e.preventDefault();
        const jump = parseHuman(q, books);
        if (jump) openRef(jump);
        box.current?.blur();
      }}>
        <Icon name="search" size={18} />
        <input ref={box} className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search"
          placeholder="Search words, John 3:16, stories" aria-label="Search the Bible" autoComplete="off" />
        {searching && <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => { setQ(''); setFound(''); }}><Icon name="close" size={18} /></button>}
      </form>
      {searching ? <SearchResults q={found} tr={tr} data={data} /> : <>
      <div className="topbar reader-top">
        <button className="ref-btn" onClick={() => setPicker('book')} aria-label={`Choose book and chapter, currently ${title}`}>
          {title}<Icon name="chevronDown" size={16} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button className="tr-btn" onClick={() => setPicker('tr')} aria-label={`Translation: ${trInfo(tr)?.name}`}>{tr}</button>
          <button className="icon-btn" onClick={() => startListening()} aria-label="Listen to this chapter"><Icon name="speaker" /></button>
          <button className="icon-btn" onClick={() => setPicker('text')} aria-label="Text settings"><Icon name="type" /></button>
        </div>
      </div>

      {error && <div className="empty"><div className="serif">Couldn’t load this translation</div><p>{error}. Check your connection, or download it for offline use in Library.</p></div>}
      {!data && !error && <Spinner />}
      {missing && <div className="empty"><div className="serif">{bookName(b)} isn’t in the {tr}</div><p>Try another translation.</p></div>}
      {verses.length > 0 && (
        <article>
          <div className="running-head">{bookName(b)}</div>
          <span className="chapter-num" aria-label={`${isPsalm ? 'Psalm' : 'Chapter'} ${c}`}>{c}</span>
          {book?.h?.[c - 1] && <p className="psalm-heading serif">{book.h[c - 1]}</p>}
          <Scripture verses={verses} selected={sel} speakingKey={speakingKey} onVerse={toggle} />
          <nav className="chapter-nav" aria-label="Chapters">
            {prev ? <a href={href(prev)}><Icon name="back" size={18} />{bookName(prev.b)} {prev.c}</a> : <span />}
            {next ? <a href={href(next)}>{bookName(next.b)} {next.c}<Icon name="next" size={18} /></a> : <span />}
          </nav>
          <p className="faint small" style={{ textAlign: 'center', maxWidth: 'var(--measure)', margin: '0 auto' }}>
            {trInfo(tr).name} · Public domain ·{' '}
            <a className="link" href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(title)}&version=NIV`} target="_blank" rel="noreferrer">Read in NIV / ESV / NLT ↗</a>
          </p>
        </article>
      )}

      </>}

      {!searching && sel.size > 0 && <VerseActions keys={[...sel]} verses={verses} tr={tr} onDone={() => setSel(new Set())} onListen={startListening} />}
      {picker === 'book' && <BookPicker current={{ b, c }} tr={tr} onClose={() => setPicker(null)} />}
      {picker === 'tr' && <TranslationPicker onClose={() => setPicker(null)} />}
      {picker === 'text' && <Sheet title="Text" onClose={() => setPicker(null)}><TextSettings /></Sheet>}
    </div>
  );
}

export function BookPicker({ current, tr, onClose }: { current: { b: string; c: number }; tr: string; onClose: () => void }) {
  const books = booksOf(tr);
  const [open, setOpen] = useState<string | null>(null);
  const [testament, setTestament] = useState<'OT' | 'NT'>(() => (books.find((x) => x.id === current.b)?.t === 'NT' ? 'NT' : 'OT'));
  const picked = books.find((x) => x.id === open);
  const groups = [...new Set(books.filter((x) => (testament === 'NT' ? x.t === 'NT' : x.t !== 'NT')).map((x) => x.group))];
  return (
    <Sheet title={picked ? picked.name : 'Books'} onClose={onClose}>
      {picked ? (
        <>
          <button className="btn quiet" style={{ marginLeft: -10 }} onClick={() => setOpen(null)}><Icon name="back" size={18} />All books</button>
          <div className="chapter-grid">
            {Array.from({ length: picked.chapters }, (_, i) => (
              <button key={i} className={picked.id === current.b && i + 1 === current.c ? 'cur' : ''}
                onClick={() => { go(`/read/${picked.id}/${i + 1}`); onClose(); }}>{i + 1}</button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div style={{ margin: '4px 0 8px' }}>
            <div className="seg" role="group" aria-label="Testament">
              <button aria-pressed={testament === 'OT'} onClick={() => setTestament('OT')}>Old Testament</button>
              <button aria-pressed={testament === 'NT'} onClick={() => setTestament('NT')}>New Testament</button>
            </div>
          </div>
          {groups.map((g) => (
            <div key={g} className="book-group">
              <div className="eyebrow">{g}</div>
              <div className="book-list">
                {books.filter((x) => x.group === g).map((x) => (
                  <button key={x.id} className={x.id === current.b ? 'cur' : ''} onClick={() => (x.chapters === 1 ? (go(`/read/${x.id}/1`), onClose()) : setOpen(x.id))}>{x.name}</button>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </Sheet>
  );
}

export function TranslationPicker({ onClose }: { onClose: () => void }) {
  const cur = useStore((s) => s.translation);
  return (
    <Sheet title="Translation" onClose={onClose}>
      <ul className="rows">
        {INDEX!.translations.map((t) => (
          <li key={t.id}>
            <button className={'row tr-row' + (t.id === cur ? ' cur' : '')} onClick={() => { setState({ translation: t.id }); onClose(); }}>
              <span className="code">{t.id}</span>
              <span className="grow"><div className="t">{t.name}</div><div className="s">{t.style} · {t.year}</div></span>
              {t.id === cur && <Icon name="check" className="chev" />}
            </button>
          </li>
        ))}
      </ul>
      <p className="faint small" style={{ marginTop: 14 }}>Every translation here is in the public domain, so it can be read, copied and shared freely. See Library for NIV, ESV and others.</p>
    </Sheet>
  );
}
