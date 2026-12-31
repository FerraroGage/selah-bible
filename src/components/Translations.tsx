import { useState, type ReactNode } from 'react';
import { Icon } from './Icon.tsx';
import { INDEX, booksOf, langOf, trInfo, type Kind, type TranslationInfo } from '../lib/bible.ts';
import { fold } from '../lib/search.ts';

export const licenseOf = (tr: string) => trInfo(tr).license ?? 'Public domain';
const LICENSES: Record<string, string> = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', 'CC BY 3.0 BR': 'https://creativecommons.org/licenses/by/3.0/br/',
};
export function License({ tr }: { tr: string }) {
  const name = licenseOf(tr);
  return LICENSES[name] ? <a className="link" href={LICENSES[name]} target="_blank" rel="noreferrer">{name}</a> : <>{name}</>;
}
/** The buttons above the list, for people who look for a kind of Bible and don't know its name. */
const KINDS: [Kind, string, string][] = [
  ['easy', 'Easy to read', 'Plain, everyday words'], ['literal', 'Word for word', 'Close to the Hebrew and Greek'], ['catholic', 'Catholic', 'With the books Catholic Bibles have'],
  ['orthodox', 'Orthodox', 'With the books Orthodox Bibles have, or long used in Orthodox churches'], ['jewish', 'Jewish', 'The Hebrew Bible, or with Hebrew names'], ['first', 'First languages', 'The Hebrew and Greek, and the oldest translations'],
];
const isKind = (t: TranslationInfo, k: Kind | null) => !k || !!t.kinds?.includes(k);

export const describe = (t: TranslationInfo) =>
  [t.lang === 'en' ? '' : langOf(t.id).name, t.style, t.year, t.partial ?? (t.catholic || t.more ? `${booksOf(t.id).length} books` : '')].filter(Boolean).join(' · ');

function matches(t: TranslationInfo, q: string) {
  const l = langOf(t.id);
  const hay = fold(`${t.id} ${t.name} ${l.name} ${l.own ?? ''} ${t.style} ${t.year} ${t.catholic || t.more ? 'apocrypha deuterocanon' : ''} ${(t.kinds ?? []).map((k) => KINDS.find((x) => x[0] === k)![1]).join(' ')} ${t.partial ?? ''}`);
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
  const [kind, setKind] = useState<Kind | null>(null);
  const found = INDEX!.translations.filter((t) => isKind(t, kind) && matches(t, q));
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
  // someone whose phone isn't in English sees their own language first
  const own = (navigator.languages ?? [navigator.language]).map((l) => INDEX!.languages[l.split('-')[0]] ?? (/^zh/i.test(l) ? INDEX!.languages['zh-Hans'] : undefined)).find(Boolean)?.name ?? 'English';
  const mine = (t: TranslationInfo) => own !== 'English' && !langOf(t.id).old && langOf(t.id).name === own;
  const groups: [string, string, TranslationInfo[]][] = [
    [own, 'Your language', found.filter(mine)],
    ['English', 'Most read first', found.filter((t) => t.lang === 'en')],
    ['Other languages', 'Most spoken first', found.filter((t) => t.lang !== 'en' && !langOf(t.id).old && !mine(t))],
    ['First languages', 'As it was first written, and early translations', found.filter((t) => langOf(t.id).old)],
  ];
  return (
    <>
      <div className="search-box">
        <Icon name="search" size={18} />
        <input className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find by name or language" aria-label="Find a translation" autoComplete="off" />
        {q && <button type="button" className="icon-btn" aria-label="Clear" onClick={() => setQ('')}><Icon name="close" size={18} /></button>}
      </div>
      <div className="chips kinds" role="group" aria-label="Kind of Bible">
        <button className="chip" aria-pressed={!kind} onClick={() => setKind(null)}>All</button>
        {KINDS.map(([id, name]) => <button key={id} className="chip" aria-pressed={kind === id} onClick={() => setKind(kind === id ? null : id)}>{name}</button>)}
      </div>
      {kind && <p className="muted small" style={{ margin: '12px 0 0' }}>{KINDS.find((x) => x[0] === kind)![2]}.</p>}
      {groups.map(([name, order, list]) => list.length > 0 && (
        <section key={name} className="tr-group" aria-label={name}>
          <div className="tr-group-head"><span className="eyebrow">{name}</span><span className="faint small">{order}</span></div>
          <ul className="rows">{list.map(row)}</ul>
        </section>
      ))}
      {!found.length && <p className="muted small" style={{ padding: '14px 0' }}>None of the {INDEX!.translations.filter((t) => isKind(t, kind)).length} {kind ? 'in this group' : 'translations here'} match “{q.trim()}”.{/\b(niv|esv|nlt|nkjv|csb|nasb|nrsv|msg|message|new international|new living|english standard)\b/i.test(q) && ' It’s copyrighted, so it can’t be included. Library has a link to read it free.'}</p>}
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
