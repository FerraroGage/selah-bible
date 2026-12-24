import { useMemo, useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon.tsx';
import { Seg, Spinner } from '../components/ui.tsx';
import { INDEX, bookName, booksOf, plain, prettyRef, type TranslationData } from '../lib/bible.ts';
import { parseHuman } from '../lib/ref.ts';
import { go } from '../lib/router.ts';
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

/** Results for the search box at the top of the Bible tab. `data` is the translation the reader already loaded. */
export function SearchResults({ q, tr, data }: { q: string; tr: string; data: TranslationData | null }) {
  const [mode, setMode] = useState<'all' | 'phrase'>('all');
  const [scope, setScope] = useState<'all' | 'OT' | 'NT'>('all');

  const books = INDEX ? booksOf(tr) : [];
  const jump = parseHuman(q, books);
  const bookHits = q.length >= 2 ? books.filter((b) => fold(b.name).includes(fold(q))).slice(0, 6) : [];
  const storyHits = q.length >= 3 ? STORIES.filter((s) => fold(`${s.title} ${s.summary} ${s.people.join(' ')}`).includes(fold(q))).slice(0, 8) : [];
  const text = useMemo(() => (data && q.length >= 3 && !jump ? searchText(data, q, mode, scope, books.map((b) => b.id)) : null),
    [data, q, mode, scope, jump, tr]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      {q.length < 3 && !jump && !bookHits.length && <p className="faint small">Keep typing…</p>}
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

      {q.length >= 3 && !jump && (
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
              <div className="txt">{mark(h.text, q, mode)}</div>
            </a>
          ))}
          {text && text.total > text.hits.length && <p className="faint small">Showing the first {text.hits.length}. Add another word to narrow it down.</p>}
          {text && text.total === 0 && <div className="empty"><div className="serif">No verses found</div><p>Try fewer words, or switch to “All words”.</p></div>}
        </section>
      )}
    </div>
  );
}

export function openRef(ref: string) {
  const m = ref.match(/^(\S+) (\d+)(?::(\d+))?/)!;
  go(`/read/${m[1]}/${m[2]}${m[3] ? `?v=${m[3]}` : ''}`);
}
