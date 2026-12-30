import { useEffect, useState } from 'react';
import { Garland, Mark, Picture } from '../components/Art.tsx';
import { Icon } from '../components/Icon.tsx';
import { Scripture } from '../components/Scripture.tsx';
import { Spinner, TopBar } from '../components/ui.tsx';
import { TRAITS, type Moment } from '../content/traits.ts';
import { STORIES } from '../content/stories.ts';
import { getPassage, prettyRef, type Passage } from '../lib/bible.ts';
import { useStore } from '../lib/store.ts';
import { listen } from '../lib/listen.ts';

export function TraitList() {
  return (
    <div className="page">
      <header style={{ paddingTop: 28 }}>
        <h1 className="h1">When someone showed…</h1>
        <p className="lede">Pick a trait to see who in the Bible showed it, and the moment they did.</p>
      </header>
      <Garland />
      <ul className="rows trait-list" style={{ marginTop: 6 }}>
        {TRAITS.map((t, i) => (
          <li key={t.id}><a className="row" href={`#/traits/${t.id}`}>
            <Mark n={i} />
            <span className="grow">
              <div className="t">{t.label}</div>
              <div className="s">{[...new Set(t.moments.map((m) => m.who))].slice(0, 3).join(' · ')}</div>
            </span>
            <span className="r">{t.moments.length}</span>
            <Icon name="next" size={18} className="chev" />
          </a></li>
        ))}
      </ul>
    </div>
  );
}

function MomentBlock({ m, tr }: { m: Moment; tr: string }) {
  const [p, setP] = useState<Passage | null>(null);
  useEffect(() => { getPassage(m.verse, tr).then(setP); }, [m.verse, tr]);
  const story = STORIES.find((s) => s.id === m.story)!;
  return (
    <article className="moment">
      <div className="kind">{m.who}</div>
      <h2 className="h2">{m.when}</h2>
      <p className="how">{m.how}</p>
      {p ? <Scripture verses={p.verses} tr={p.tr} /> : <Spinner />}
      <div className="moment-foot">
        <span className="faint small">{prettyRef(m.verse)} · {p?.tr ?? tr}</span>
        <button className="icon-btn" aria-label={`Listen to ${prettyRef(m.verse)}`} onClick={() => p && listen(p.verses, m.when, p.tr)}><Icon name="speaker" size={20} /></button>
        <a className="btn" href={`#/stories/${m.story}`} aria-label={`Read the whole story: ${story.title}`}>Read the story</a>
      </div>
    </article>
  );
}

export function TraitPage({ id }: { id: string }) {
  const t = TRAITS.find((x) => x.id === id);
  const tr = useStore((s) => s.translation);
  if (!t) return <div className="page"><TopBar backTo="/traits" /><div className="empty"><div className="serif">Not found</div></div></div>;
  return (
    <div className="page">
      <TopBar backTo="/traits" title={t.label} />
      {t.moments.map((m) => <MomentBlock key={m.story} m={m} tr={tr} />)}
      <Picture name="tailpiece" className="tailpiece" />
    </div>
  );
}
