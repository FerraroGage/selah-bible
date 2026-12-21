import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon.tsx';
import { Seg, Spinner } from '../components/ui.tsx';
import { INDEX, bookName, booksOf, loadTranslation, plain, prettyRef, type TranslationData } from '../lib/bible.ts';
import { parseHuman } from '../lib/ref.ts';
import { useStore } from '../lib/store.ts';
import { go, useRoute } from '../lib/router.ts';
import { STORIES } from '../content/stories.ts';

interface Hit { b: string; c: number; v: number; text: string }
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, "'");

function searchText(data: TranslationData, q: string, mode: 'all' | 'phrase', scope: string, order: string[]): { hits: Hit[]; total: number } {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return { hits: [], total: 0 };
  const phrase = fold(q).trim();
  const bounded = words.map((w) => new RegExp(`(^|[^a-z'])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'));
  const hits: Hit[] = [];
  let total = 0;
  for (const b of order) {
    const bk = data[b];
    if (!bk) continue;
    const t = INDEX!.books.find((x) => x.id === b)!.t;
    if (scope === 'OT' && t === 'NT') continue;
    if (scope === 'NT' && t !== 'NT') continue;
    bk.c.forEach((vs, ci) => vs.forEach((text, vi) => {
      if (!text) return;
      const f = fold(plain(text));
      const ok = mode === 'phrase' ? f.includes(phrase) : bounded.every((r) => r.test(f));
      if (ok) { total++; if (hits.length < 300) hits.push({ b, c: ci + 1, v: vi + 1, text }); }
    }));
  }
  return { hits, total };
}

function mark(text: string, q: string, mode: 'all' | 'phrase'): ReactNode {
  const t = plain(text);
  const terms = mode === 'phrase' ? [q.trim()] : q.trim().split(/\s+/);
  const re = new RegExp(`(${terms.filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return t.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

export function Search() {
  const { query } = useRoute();
  const tr = useStore((s) => s.translation);
  const [q, setQ] = useState(query.get('q') ?? '');
  const [debounced, setDebounced] = useState(q);
  const [mode, setMode] = useState<'all' | 'phrase'>('all');
  const [scope, setScope] = useState<'all' | 'OT' | 'NT'>('all');
  const [data, setData] = useState<TranslationData | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { loadTranslation(tr).then(setData); }, [tr]);
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 220); return () => clearTimeout(t); }, [q]);
  useEffect(() => { history.replaceState(null, '', `#/search${debounced ? `?q=${encodeURIComponent(debounced)}` : ''}`); }, [debounced]);
  useEffect(() => { if (!q) input.current?.focus(); }, []);

  const books = INDEX ? booksOf(tr) : [];
  const jump = debounced ? parseHuman(debounced, books) : null;
  const bookHits = debounced.length >= 2 ? books.filter((b) => fold(b.name).includes(fold(debounced))).slice(0, 6) : [];
  const storyHits = debounced.length >= 3 ? STORIES.filter((s) => fold(`${s.title} ${s.summary} ${s.people.join(' ')}`).includes(fold(debounced))).slice(0, 8) : [];
  const text = useMemo(() => (data && debounced.length >= 3 && !jump ? searchText(data, debounced, mode, scope, books.map((b) => b.id)) : null),
    [data, debounced, mode, scope, jump, tr]); // eslint-disable-line react-hooks/exhaustive-deps

  const suggestions = ['peace', 'do not be afraid', 'shepherd', 'love one another', 'strength', 'John 3:16', 'Psalm 23', 'Ruth'];

  return (
    <div className="page">
      <header style={{ paddingTop: 28 }}><h1 className="h1">Search</h1></header>
      <form className="search-box" role="search" onSubmit={(e) => { e.preventDefault(); if (jump) openRef(jump); input.current?.blur(); }}>
        <Icon name="search" size={18} />
        <input ref={input} className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search"
          placeholder="Words, a reference like John 3:16, a book or a story" aria-label="Search the Bible" autoComplete="off" />
      </form>
      {!debounced && (
        <section className="section" style={{ marginTop: 20 }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>Try</div>
          <div className="chips">{suggestions.map((s) => <button key={s} className="chip" onClick={() => setQ(s)}>{s}</button>)}</div>
        </section>
      )}

      {jump && (
        <a className="row" href="#" onClick={(e) => { e.preventDefault(); openRef(jump); }} style={{ marginTop: 8 }}>
          <Icon name="read" />
          <span className="grow"><div className="t">Go to {prettyRef(jump)}</div><div className="s">{tr}</div></span>
          <Icon name="next" size={18} className="chev" />
        </a>
      )}

      {bookHits.length > 0 && (
        <section className="section" style={{ marginTop: 20 }}>
          <div className="section-head"><span className="eyebrow">Books</span></div>
          <ul className="rows">{bookHits.map((b) => (
            <li key={b.id}><a className="row" href={`#/read/${b.id}/1`}><span className="grow t">{b.name}</span><span className="r">{b.chapters} ch.</span></a></li>
          ))}</ul>
        </section>
      )}

      {storyHits.length > 0 && (
        <section className="section" style={{ marginTop: 20 }}>
          <div className="section-head"><span className="eyebrow">Stories</span></div>
          <ul className="rows">{storyHits.map((s) => (
            <li key={s.id}><a className="row story-row" href={`#/stories/${s.id}`}><span className="grow"><div className="t">{s.title}</div><div className="s">{prettyRef(s.ref)}</div></span></a></li>
          ))}</ul>
        </section>
      )}

      {debounced.length >= 3 && !jump && (
        <section className="section" style={{ marginTop: 20 }}>
          <div className="section-head" style={{ flexWrap: 'wrap' }}>
            <span className="eyebrow">{text ? `${text.total.toLocaleString()} verses in the ${tr}` : 'Verses'}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
            <Seg label="Match" value={mode} onChange={setMode} options={[['all', 'All words'], ['phrase', 'Exact phrase']]} />
            <Seg label="Testament" value={scope} onChange={setScope} options={[['all', 'Whole Bible'], ['OT', 'Old'], ['NT', 'New']]} />
          </div>
          {!text && <Spinner />}
          {text?.hits.map((h) => (
            <a key={`${h.b}.${h.c}.${h.v}`} className="hit" href={`#/read/${h.b}/${h.c}?v=${h.v}`}>
              <div className="ref">{bookName(h.b)} {h.c}:{h.v}</div>
              <div className="txt">{mark(h.text, debounced, mode)}</div>
            </a>
          ))}
          {text && text.total > text.hits.length && <p className="faint small">Showing the first {text.hits.length}. Add another word to narrow it down.</p>}
          {text && text.total === 0 && <div className="empty"><div className="serif">No verses found</div><p>Try fewer words, or switch to “All words”.</p></div>}
        </section>
      )}
    </div>
  );
}

function openRef(ref: string) {
  const m = ref.match(/^(\S+) (\d+)(?::(\d+))?/)!;
  go(`/read/${m[1]}/${m[2]}${m[3] ? `?v=${m[3]}` : ''}`);
}
