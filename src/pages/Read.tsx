import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { Between, Picture, plantOf } from '../components/Art.tsx';
import { Icon } from '../components/Icon.tsx';
import { Scripture } from '../components/Scripture.tsx';
import { Sheet, Spinner, toast } from '../components/ui.tsx';
import { TextSettings } from '../components/TextSettings.tsx';
import { VerseActions } from '../components/VerseActions.tsx';
import { INDEX, bookById, booksOf, bookName, chapterVerses, langAttrs, loadTranslation, todayISO, trInfo, type PassageVerse, type TranslationData } from '../lib/bible.ts';
import { buzz, getState, setState, useStore } from '../lib/store.ts';
import { cameBack } from '../lib/nav.ts';
import { chapterLabel, markChapter } from '../lib/plans.ts';
import { useWakeLock } from '../lib/platform.ts';
import { go, useRoute } from '../lib/router.ts';
import { listen } from '../lib/listen.ts';
import { usePlayer } from '../lib/tts.ts';
import { parseHuman } from '../lib/ref.ts';
import { SearchResults, openRef } from './Search.tsx';
import { TranslationList, licenseOf } from '../components/Translations.tsx';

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
  const [boxFocused, setBoxFocused] = useState(false);
  const searches = useStore((s) => s.searches);
  const isRead = useStore((s) => !!s.read[`${b}.${c}`]);
  const follow = useStore((s) => s.followAudio);
  const immersive = useStore((s) => s.immersive);
  useWakeLock(useStore((s) => s.keepAwake));

  useEffect(() => { const t = setTimeout(() => setFound(q.trim()), 220); return () => clearTimeout(t); }, [q]);
  // Keep the search in the address, so going back from a verse returns to the results.
  useEffect(() => {
    const [path, qs = ''] = (location.hash.slice(1) || '/read').split('?');
    const params = new URLSearchParams(qs);
    if (!path.startsWith('/read') || (params.get('q') ?? '') === found) return;
    if (found) params.set('q', found); else params.delete('q');
    history.replaceState(history.state, '', `#${path}${params.size ? `?${params}` : ''}`);
  }, [found]);
  useEffect(() => {
    const f = () => { const v = new URLSearchParams(location.hash.split('?')[1]).get('q') ?? ''; setQ(v); setFound(v); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);

  useEffect(() => { setData(null); setError(null); loadTranslation(tr).then(setData, (e) => setError(String(e.message || e))); }, [tr]);

  const book = data?.[b];
  const books = useMemo(() => (INDEX ? booksOf(tr) : []), [tr]);
  const bi = books.findIndex((x) => x.id === b);

  const verses: PassageVerse[] = useMemo(() => chapterVerses(book, b, c), [book, b, c]);
  const missing = data && !verses.length;

  // remember place and the day's reading
  useEffect(() => {
    if (!verses.length || searching) return;
    const here = `${b}.${c}`;
    setState((s) => ({ position: { b, c }, recent: [here, ...s.recent.filter((x) => x !== here)].slice(0, 8), readDays: s.readDays.includes(todayISO()) ? s.readDays : [...s.readDays, todayISO()].slice(-400) }));
    setSel(new Set());
    if (focus && !cameBack()) {
      requestAnimationFrame(() => {
        const v = verses.find((x) => (x.to ?? x.v) >= +focus);  // it may be printed with the one before
        if (!v || v.v > +focus) return;
        document.querySelector(`[data-key="${b}.${c}.${v.v}"]`)?.scrollIntoView({ block: 'center' });
        setSel(new Set([`${b}.${c}.${v.v}`]));
      });
    }
  }, [verses, b, c, focus, searching]);

  const nums = books[bi]?.nums ?? [];
  const before = nums.filter((n) => n < c).at(-1), after = nums.find((n) => n > c);
  const prev = bi < 0 ? null : before ? { b, c: before } : bi > 0 ? { b: books[bi - 1].id, c: books[bi - 1].nums.at(-1)! } : null;
  const next = bi < 0 ? null : after ? { b, c: after } : bi < books.length - 1 ? { b: books[bi + 1].id, c: books[bi + 1].nums[0] } : null;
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

  // slide the bars away while reading down the page, and bring them back on the way up
  useEffect(() => {
    const root = document.documentElement;
    const show = () => { delete root.dataset.bars; };
    if (!immersive || searching || sel.size || picker) { show(); return; }
    let y = scrollY;
    const f = () => {
      const d = scrollY - y;
      if (Math.abs(d) < 12) return;
      const nearEnd = innerHeight + scrollY > root.scrollHeight - 160;
      if (d > 0 && scrollY > 160 && !nearEnd) root.dataset.bars = 'hidden'; else show();
      y = scrollY;
    };
    addEventListener('scroll', f, { passive: true });
    return () => { removeEventListener('scroll', f); show(); };
  }, [immersive, searching, sel.size, picker]);

  // swipe sideways to turn the chapter
  const page = useRef<HTMLElement>(null);
  const [turn, setTurn] = useState<'next' | 'prev' | ''>('');
  const swipe = useRef<{ x: number; y: number; on: boolean } | null>(null);
  const turnTo = (dir: 'next' | 'prev') => { const to = dir === 'next' ? next : prev; if (to) { buzz(); setTurn(dir); go(href(to).slice(1)); } };
  const touch = {
    onTouchStart: (e: TouchEvent) => {
      const t = e.touches[0];
      // leave the screen edges to the phone's own back gesture
      swipe.current = e.touches.length === 1 && t.clientX > 28 && t.clientX < innerWidth - 28 ? { x: t.clientX, y: t.clientY, on: false } : null;
    },
    onTouchMove: (e: TouchEvent) => {
      const s = swipe.current; if (!s) return;
      const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
      if (!s.on) {
        if (Math.abs(dy) > 12 || getSelection()?.toString()) { swipe.current = null; return; }
        if (Math.abs(dx) < 16) return;
        s.on = true;
      }
      if (page.current) page.current.style.transform = `translateX(${dx * ((dx < 0 ? next : prev) ? 0.5 : 0.12)}px)`;
    },
    onTouchEnd: (e: TouchEvent) => {
      const s = swipe.current; swipe.current = null;
      if (page.current) page.current.style.transform = '';
      if (!s?.on) return;
      const dx = e.changedTouches[0].clientX - s.x;
      if (Math.abs(dx) > 70) turnTo(dx < 0 ? 'next' : 'prev');
    },
    onTouchCancel: () => { swipe.current = null; if (page.current) page.current.style.transform = ''; },
  };

  const mark = (on: boolean) => { buzz(); const m = markChapter(`${b}.${c}`, on); if (m) toast(m); };

  const title = `${bookName(b)} ${c}`;
  const startListening = (fromKey?: string) =>
    listen(verses, title, tr, fromKey, () => { mark(true); if (next) { go(href(next).slice(1)); setTimeout(() => window.dispatchEvent(new Event('selah:continue')), 400); } });
  // keep reading into the next chapter when audio reaches the end
  useEffect(() => {
    const f = () => startListening();
    addEventListener('selah:continue', f);
    return () => removeEventListener('selah:continue', f);
  });

  const toggle = (key: string) => { buzz(); setSel((s) => { const n = new Set(s); n.has(key) ? n.delete(key) : n.add(key); return n; }); };
  const speakingKey = player.playing || player.tracks.length ? player.tracks[player.index]?.key : null;
  // keep the verse being read aloud in view, unless the person has just scrolled somewhere else
  const touched = useRef(0);
  useEffect(() => {
    const f = () => { touched.current = Date.now(); };
    addEventListener('wheel', f, { passive: true }); addEventListener('touchmove', f, { passive: true });
    return () => { removeEventListener('wheel', f); removeEventListener('touchmove', f); };
  }, []);
  useEffect(() => {
    if (!speakingKey || !follow || Date.now() - touched.current < 5000) return;
    const el = document.querySelector(`[data-key="${speakingKey}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 110 || r.bottom > innerHeight - 190) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [speakingKey, follow]);
  // the action panel slides up from the bottom, so nudge the page if it would cover the verse just tapped
  useEffect(() => {
    if (!sel.size) return;
    let live = true;
    const check = () => {
      const panel = document.querySelector<HTMLElement>('.verse-panel'), el = document.querySelector('.v.sel');
      if (!live || !panel || !el) return;
      const over = el.getBoundingClientRect().bottom - panel.offsetTop + 16;
      if (over > 0) window.scrollBy({ top: over, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    check();
    // on a first visit the typeface can arrive after the tap and move the text, so look again once it settles
    const again = setTimeout(() => document.fonts.ready.then(() => requestAnimationFrame(check)), 450);
    const stop = () => { live = false; clearTimeout(again); };
    addEventListener('touchmove', stop, { passive: true, once: true });
    addEventListener('wheel', stop, { passive: true, once: true });
    return () => { stop(); removeEventListener('touchmove', stop); removeEventListener('wheel', stop); };
  }, [sel.size > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const isPsalm = b === 'PSA';

  return (
    <div className="page">
      <form className="search-box reader-search" role="search" onSubmit={(e) => {
        e.preventDefault();
        const jump = parseHuman(q, books);
        rememberSearch(q);
        if (jump) openRef(jump);
        box.current?.blur();
      }}>
        <Icon name="search" size={18} />
        <input ref={box} className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setBoxFocused(true)} onBlur={() => setBoxFocused(false)} enterKeyHint="search"
          placeholder="Search words, John 3:16, stories" aria-label="Search the Bible" autoComplete="off" />
        {searching && <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => { setQ(''); setFound(''); }}><Icon name="close" size={18} /></button>}
      </form>
      {boxFocused && !searching && searches.length > 0 && (
        <div className="chips recent-searches" onPointerDown={(e) => e.preventDefault()}>
          {searches.map((x) => <button key={x} className="chip" onClick={() => setQ(x)}>{x}</button>)}
          <button className="chip quiet" onClick={() => setState({ searches: [] })}>Clear</button>
        </div>
      )}
      {searching ? <div onClickCapture={(e) => { if ((e.target as HTMLElement).closest('a')) rememberSearch(q); }}><SearchResults q={found} tr={tr} data={data} /></div> : <>
      <div className="topbar reader-top">
        <button className="ref-btn" onClick={() => setPicker('book')} aria-label={`Choose book and chapter, currently ${title}`}>
          {title}<Icon name="chevronDown" size={16} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button className="tr-btn" onClick={() => setPicker('tr')} aria-label={`Translation: ${trInfo(tr)?.name}`}>{tr}</button>
          <button className="icon-btn" disabled={!verses.length} onClick={() => startListening()} aria-label="Listen to this chapter"><Icon name="speaker" /></button>
          <button className="icon-btn" onClick={() => setPicker('text')} aria-label="Text settings"><Icon name="type" /></button>
        </div>
      </div>

      {error && <div className="empty"><div className="serif">Couldn’t load this translation</div><p>{error}. Check your connection, or download it for offline use in Library.</p></div>}
      {!data && !error && <Spinner />}
      {missing && <div className="empty"><Picture name="tailpiece" className="tailpiece" /><div className="serif">{bi < 0 ? bookName(b) : title} isn’t in the {tr}</div><p>{bi >= 0 ? <>This Bible divides {bookName(b)} differently. <a className="link" href={href({ b, c: nums.reduce((a, n) => (Math.abs(n - c) < Math.abs(a - c) ? n : a), nums[0]) })}>Go to the nearest chapter</a>, or choose another translation.</>
        : trInfo(tr).partial && bookById(b).t === (trInfo(tr).partial!.startsWith('Old') ? 'NT' : 'OT') ? `The ${trInfo(tr).name} has the ${trInfo(tr).partial!.replace(' only', '')} only.`
        : bookById(b).t === 'DC' ? 'It’s one of the books that Catholic or Orthodox Bibles add. The buttons above the list of translations show those.' : 'Try another translation.'}</p>
        <button className="btn" onClick={() => setPicker('tr')}>Choose another</button></div>}
      {verses.length > 0 && (
        <article ref={page} key={`${b}.${c}`} className={turn && `turn-${turn}`} {...touch}>
          <div className="running-head">{bookName(b)}</div>
          <Between plant={plantOf(b)}><span className="chapter-num" aria-label={`${isPsalm ? 'Psalm' : 'Chapter'} ${c}`}>{c}</span></Between>
          {book?.h?.[c - 1] && <p className="psalm-heading serif" {...langAttrs(tr)}>{book.h[c - 1]}</p>}
          <Scripture verses={verses} tr={tr} selected={sel} speakingKey={speakingKey} onVerse={toggle} />
          <Picture name="tailpiece" className="tailpiece" />
          <div className="mark-read">
            <button className={'btn' + (isRead ? ' done' : '')} aria-pressed={isRead} onClick={() => mark(!isRead)}>
              <Icon name="check" size={18} />{isRead ? 'Read' : 'Mark as read'}
            </button>
          </div>
          <nav className="chapter-nav" aria-label="Chapters">
            {prev ? <a href={href(prev)}><Icon name="back" size={18} />{bookName(prev.b)} {prev.c}</a> : <span />}
            {next ? <a href={href(next)}>{bookName(next.b)} {next.c}<Icon name="next" size={18} /></a> : <span />}
          </nav>
          <p className="faint small" style={{ textAlign: 'center', maxWidth: 'var(--measure)', margin: '0 auto' }}>
            {trInfo(tr).name} · {licenseOf(tr)} ·{' '}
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

function rememberSearch(q: string) {
  const t = q.trim();
  if (t.length > 1) setState((s) => ({ searches: [t, ...s.searches.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6) }));
}

export function BookPicker({ current, tr, onClose }: { current: { b: string; c: number }; tr: string; onClose: () => void }) {
  const books = booksOf(tr);
  const [open, setOpen] = useState<string | null>(null);
  const [testament, setTestament] = useState<'OT' | 'NT'>(() => (books.find((x) => x.id === current.b)?.t === 'NT' ? 'NT' : 'OT'));
  const picked = books.find((x) => x.id === open);
  const read = useStore((s) => s.read);
  const recent = getState().recent.filter((k) => k !== `${current.b}.${current.c}` && books.some((x) => x.id === k.split('.')[0])).slice(0, 4);
  const both = books.some((x) => x.t === 'NT') && books.some((x) => x.t !== 'NT');
  const readIn = (id: string) => Object.keys(read).filter((k) => k.startsWith(id + '.')).length;
  const groups = [...new Set(books.filter((x) => (!both || (testament === 'NT' ? x.t === 'NT' : x.t !== 'NT'))).map((x) => x.group))];
  return (
    <Sheet title={picked ? picked.name : 'Books'} onClose={onClose}>
      {picked ? (
        <>
          <button className="btn quiet" style={{ marginLeft: -10 }} onClick={() => setOpen(null)}><Icon name="back" size={18} />All books</button>
          <div className="chapter-grid">
            {picked.nums.map((n) => n - 1).map((i) => (
              <button key={i} className={[picked.id === current.b && i + 1 === current.c && 'cur', read[`${picked.id}.${i + 1}`] && 'read'].filter(Boolean).join(' ')}
                aria-label={`Chapter ${i + 1}${read[`${picked.id}.${i + 1}`] ? ', read' : ''}`}
                onClick={() => { go(`/read/${picked.id}/${i + 1}`); onClose(); }}>{i + 1}</button>
            ))}
          </div>
        </>
      ) : (
        <>
          {recent.length > 0 && (
            <div style={{ margin: '4px 0 16px' }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>Recent</div>
              <div className="chips">{recent.map((k) => <a key={k} className="chip" href={`#/read/${k.replace('.', '/')}`}>{chapterLabel(k)}</a>)}</div>
            </div>
          )}
          {both && <div style={{ margin: '4px 0 8px' }}>
            <div className="seg" role="group" aria-label="Testament">
              <button aria-pressed={testament === 'OT'} onClick={() => setTestament('OT')}>Old Testament</button>
              <button aria-pressed={testament === 'NT'} onClick={() => setTestament('NT')}>New Testament</button>
            </div>
          </div>}
          {groups.map((g) => (
            <div key={g} className="book-group">
              <div className="eyebrow">{g}</div>
              <div className="book-list">
                {books.filter((x) => x.group === g).map((x) => (
                  <button key={x.id} className={x.id === current.b ? 'cur' : ''} onClick={() => (x.nums.length === 1 ? (go(`/read/${x.id}/${x.nums[0]}`), onClose()) : setOpen(x.id))}>{x.name}{readIn(x.id) > 0 && <span className="faint small">{readIn(x.id)}/{x.nums.length}</span>}</button>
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
      <TranslationList current={cur} onPick={(id) => { setState({ translation: id }); onClose(); }} />
      <p className="faint small" style={{ marginTop: 14 }}>All of these are free to read, copy and share. See <a className="link" href="#/library">Library</a> for how the list is sorted, and for NIV, ESV, NLT and others.</p>
    </Sheet>
  );
}
