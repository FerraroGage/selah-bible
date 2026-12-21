import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { Scripture } from '../components/Scripture.tsx';
import { Spinner, TopBar } from '../components/ui.tsx';
import { FEELINGS } from '../content/feelings.ts';
import { STORIES } from '../content/stories.ts';
import { getPassage, prettyRef, type Passage } from '../lib/bible.ts';
import { useStore } from '../lib/store.ts';
import { listen } from '../lib/listen.ts';

export function FeelList() {
  return (
    <div className="page">
      <header style={{ paddingTop: 28 }}>
        <div className="eyebrow">Scripture for where you are</div>
        <h1 className="h1">How are you feeling?</h1>
        <p className="lede">Choose what is closest. You’ll find short passages to read slowly, and stories of people who felt the same way.</p>
      </header>
      <ul className="rows feel-list" style={{ marginTop: 18 }}>
        {FEELINGS.map((f) => (
          <li key={f.id}><a className="row" href={`#/feel/${f.id}`}>
            <span className="grow"><div className="t">{f.label}</div><div className="s">{f.passages.length} passages · {STORIES.filter((s) => s.themes.includes(f.theme)).length} stories</div></span>
            <Icon name="next" size={18} className="chev" />
          </a></li>
        ))}
      </ul>
    </div>
  );
}

function PassageBlock({ refStr, note, tr }: { refStr: string; note: string; tr: string }) {
  const [p, setP] = useState<Passage | null>(null);
  useEffect(() => { getPassage(refStr, tr).then(setP); }, [refStr, tr]);
  const first = p?.verses[0];
  return (
    <div className="passage">
      <h3>
        <span>{prettyRef(refStr)} <span className="faint" style={{ fontWeight: 400 }}>· {p?.tr ?? tr}</span></span>
        <span style={{ display: 'flex' }}>
          <button className="icon-btn" aria-label={`Listen to ${prettyRef(refStr)}`} onClick={() => p && listen(p.verses, prettyRef(refStr), p.tr)}><Icon name="speaker" size={20} /></button>
          {first && <a className="icon-btn" aria-label="Open in Bible" href={`#/read/${first.b}/${first.c}?v=${first.v}`}><Icon name="read" size={20} /></a>}
        </span>
      </h3>
      <p className="why">{note}</p>
      {p ? <Scripture verses={p.verses} /> : <Spinner />}
    </div>
  );
}

export function FeelPage({ id }: { id: string }) {
  const f = FEELINGS.find((x) => x.id === id);
  const tr = useStore((s) => s.translation);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  if (!f) return <div className="page"><TopBar backTo="/feel" /><div className="empty"><div className="serif">Not found</div></div></div>;
  const themes = [f.theme, ...(f.extraThemes ?? [])];
  const stories = STORIES.filter((s) => s.themes.includes(f.theme)).concat(
    STORIES.filter((s) => !s.themes.includes(f.theme) && s.themes.some((t) => themes.includes(t))).slice(0, 4));
  return (
    <div className="page">
      <TopBar backTo="/feel" title={f.label} />
      <p className="lede serif" style={{ fontSize: 18, marginTop: 20, fontStyle: 'italic' }}>{f.intro}</p>
      {f.care && (
        <div className="care" role="note">
          <strong>You don’t have to carry this alone.</strong> If you’re thinking about hurting yourself, please reach out now:
          in the US call or text <a href="tel:988"><strong>988</strong></a> (Suicide &amp; Crisis Lifeline). Elsewhere, find a local line at{' '}
          <a href="https://findahelpline.com" target="_blank" rel="noreferrer">findahelpline.com</a>. Talking to a pastor, counselor or someone you trust can help too.
        </div>
      )}
      <section className="section">
        <div className="section-head"><h2 className="h2">Read slowly</h2></div>
        {f.passages.map((p) => <PassageBlock key={p.ref} refStr={p.ref} note={p.note} tr={tr} />)}
      </section>
      <section className="section">
        <div className="section-head"><h2 className="h2">People who felt this way</h2></div>
        <ul className="rows">
          {stories.map((s) => (
            <li key={s.id}><a className="row story-row" href={`#/stories/${s.id}`}>
              <span className="grow"><div className="t">{s.title}</div><div className="s">{s.summary}</div></span>
              <Icon name="next" size={18} className="chev" />
            </a></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
