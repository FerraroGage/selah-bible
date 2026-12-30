import { useState, type ReactNode } from 'react';
import { Icon } from './Icon.tsx';
import { INDEX, langOf, trInfo, type TranslationInfo } from '../lib/bible.ts';
import { fold } from '../lib/search.ts';

export const licenseOf = (tr: string) => trInfo(tr).license ?? 'Public domain';
export const describe = (t: TranslationInfo) =>
  [t.lang === 'en' ? '' : langOf(t.id).name, t.style, t.year, t.partial ?? (t.catholic ? '73 books' : '')].filter(Boolean).join(' · ');

function matches(t: TranslationInfo, q: string) {
  const l = langOf(t.id);
  const hay = fold(`${t.id} ${t.name} ${l.name} ${l.own ?? ''} ${t.style} ${t.year} ${t.catholic ? 'catholic' : ''} ${t.partial ?? ''}`);
  return fold(q).split(/\s+/).every((w) => hay.includes(w));
}

/** The list of translations, most read first, with a box to find one by name or language. Used by the reader, Library and Compare. */
export function TranslationList({ current, onPick, picked, children }: {
  current?: string; onPick?: (id: string) => void;
  /** Lets more than one be chosen, as in Compare. */
  picked?: string[];
  /** Draws a row's own contents instead of a simple button. */
  children?: (t: TranslationInfo) => ReactNode;
}) {
  const [q, setQ] = useState('');
  const found = INDEX!.translations.filter((t) => matches(t, q));
  const row = (t: TranslationInfo) => {
    const on = picked ? picked.includes(t.id) : t.id === current;
    if (children) return <li key={t.id}>{children(t)}</li>;
    return (
      <li key={t.id}>
        <button className={'row tr-row' + (on ? ' cur' : '')} aria-pressed={on} onClick={() => onPick?.(t.id)}>
          <span className="code">{t.id}</span>
          <span className="grow"><div className="t">{t.name}</div><div className="s">{describe(t)}</div></span>
          {on && <Icon name="check" className="chev" />}
        </button>
      </li>
    );
  };
  const groups: [string, string, TranslationInfo[]][] = [
    ['English', 'Most read first', found.filter((t) => t.lang === 'en')],
    ['Other languages', 'Most spoken first', found.filter((t) => t.lang !== 'en')],
  ];
  return (
    <>
      <div className="search-box">
        <Icon name="search" size={18} />
        <input className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find by name or language" aria-label="Find a translation" autoComplete="off" />
        {q && <button type="button" className="icon-btn" aria-label="Clear" onClick={() => setQ('')}><Icon name="close" size={18} /></button>}
      </div>
      {groups.map(([name, order, list]) => list.length > 0 && (
        <section key={name} className="tr-group" aria-label={name}>
          <div className="tr-group-head"><span className="eyebrow">{name}</span><span className="faint small">{order}</span></div>
          <ul className="rows">{list.map(row)}</ul>
        </section>
      ))}
      {!found.length && <p className="muted small" style={{ padding: '14px 0' }}>None of the {INDEX!.translations.length} translations here match “{q.trim()}”.{/\b(niv|esv|nlt|nkjv|csb|nasb|nrsv|msg|message|new international|new living|english standard)\b/i.test(q) && ' It’s copyrighted, so it can’t be included. Library has a link to read it free.'}</p>}
    </>
  );
}

/** Turns [words](https://…) in a credit line into links. */
export function Credit({ text }: { text: string }) {
  return <>{text.split(/(\[[^\]]+\]\(https:[^)]+\))/).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\((https:[^)]+)\)$/);
    return m ? <a key={i} className="link" href={m[2]} target="_blank" rel="noreferrer">{m[1]}</a> : part;
  })}</>;
}
