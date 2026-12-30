import { useEffect, useMemo, useState } from 'react';
import { Between, ERA_LOOK, Garland, Mark, Picture } from '../components/Art.tsx';
import { Icon } from '../components/Icon.tsx';
import { Scripture } from '../components/Scripture.tsx';
import { Seg, Spinner, TopBar, toast } from '../components/ui.tsx';
import { ERAS, STORIES, type Story, type Theme } from '../content/stories.ts';
import { fallbackNote, getPassage, prettyRef, type Passage } from '../lib/bible.ts';
import { buzz, setState, useStore, type State } from '../lib/store.ts';
import { go, useRoute } from '../lib/router.ts';
import { listen } from '../lib/listen.ts';
import { usePlayer } from '../lib/tts.ts';

export const THEME_LABELS: Record<Theme, string> = {
  anxiety: 'Anxiety & worry', sadness: 'Sadness', suffering: 'Suffering', strength: 'Strength', grief: 'Grief & loss', fear: 'Fear',
  loneliness: 'Loneliness', guilt: 'Guilt & failure', anger: 'Anger', doubt: 'Doubt', gratitude: 'Gratitude', waiting: 'Waiting',
  courage: 'Courage', forgiveness: 'Forgiveness', hope: 'Hope', purpose: 'Calling & purpose', provision: 'Provision',
  faith: 'Faith', love: 'Love & friendship', temptation: 'Temptation', family: 'Family', wisdom: 'Wisdom',
};

const HEAVY: Theme[] = ['sadness', 'suffering', 'grief', 'anxiety'];

type Order = State['storyOrder'];
const ORDERS: [Order, string][] = [['chronological', 'Timeline'], ['parables', 'Parables'], ['miracles', 'Miracles'], ['people', 'People'], ['themes', 'Themes']];

export function orderedStories(order: Order): Story[] {
  if (order === 'parables') return STORIES.filter((s) => s.kind === 'parable');
  if (order === 'miracles') return STORIES.filter((s) => s.kind === 'miracle');
  return STORIES;
}

const randomStory = () => go(`/stories/${STORIES[Math.floor(Math.random() * STORIES.length)].id}`);

function StoryRow({ s, sub }: { s: Story; sub?: string }) {
  const saved = useStore((st) => st.savedStories.includes(s.id));
  return (
    <li><a className="row story-row" href={`#/stories/${s.id}`}>
      <span className="grow">
        <div className="t">{s.title}{saved && <Icon name="savedFill" size={13} className="faint" />}</div>
        <div className="s">{sub ?? s.summary}</div>
      </span>
      <span className="r">{prettyRef(s.ref.split(';')[0])}</span>
    </a></li>
  );
}

export function Stories() {
  const order = useStore((s) => s.storyOrder);
  const { query } = useRoute();
  const person = query.get('person');
  const theme = query.get('theme') as Theme | null;

  const people = useMemo(() => {
    const m = new Map<string, number>();
    STORIES.forEach((s) => s.people.forEach((p) => m.set(p, (m.get(p) ?? 0) + 1)));
    return [...m].sort((a, b) => a[0].localeCompare(b[0]));
  }, []);

  if (person || theme) {
    const list = STORIES.filter((s) => (person ? s.people.includes(person) : s.themes.includes(theme!)));
    return (
      <div className="page">
        <TopBar backTo="/stories" title={person ?? THEME_LABELS[theme!]} />
        <p className="lede" style={{ marginTop: 16 }}>{list.length} {list.length === 1 ? 'story' : 'stories'}, in the order they happened.</p>
        {theme && HEAVY.includes(theme) && (
          <div className="care" role="note">
            <strong>You don’t have to carry this alone.</strong> If you’re thinking about hurting yourself, please reach out now:
            in the US call or text <a href="tel:988"><strong>988</strong></a> (Suicide &amp; Crisis Lifeline). Elsewhere, find a local line at{' '}
            <a href="https://findahelpline.com" target="_blank" rel="noreferrer">findahelpline.com</a>.
          </div>
        )}
        <ul className="rows" style={{ marginTop: 8 }}>{list.map((s) => <StoryRow key={s.id} s={s} />)}</ul>
      </div>
    );
  }

  return (
    <div className="page">
      <header style={{ paddingTop: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div>
          <div className="eyebrow">{STORIES.length} stories</div>
          <h1 className="h1">Stories</h1>
        </div>
        <button className="btn" onClick={randomStory}><Icon name="shuffle" size={18} />Surprise me</button>
      </header>
      <Garland />
      <div style={{ marginTop: 18 }}><Seg label="Browse by" value={order} options={ORDERS} onChange={(storyOrder) => setState({ storyOrder })} /></div>

      {order === 'chronological' && ERAS.map((era, i) => {
        const list = STORIES.filter((s) => s.era === era.name);
        return (
          <section key={era.name} className="era">
            <div className={`era-head panel tint-${ERA_LOOK[era.name][1]}`}>
              <div>
                <div className="eyebrow"><span className="n">{String(i + 1).padStart(2, '0')}</span> {era.span}</div>
                <h2 className="h2">{era.name}</h2>
                <p className="muted small">{era.blurb}</p>
              </div>
              <Picture name={ERA_LOOK[era.name][0]} className="sprig" />
            </div>
            <ul className="rows">{list.map((s) => <StoryRow key={s.id} s={s} />)}</ul>
          </section>
        );
      })}

      {(order === 'parables' || order === 'miracles') && (
        <section className="era">
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            {order === 'parables' ? 'The short stories Jesus told to explain the kingdom of God.' : 'Signs and wonders, from the Red Sea to the early church.'}
          </p>
          <ul className="rows">{orderedStories(order).map((s) => <StoryRow key={s.id} s={s} />)}</ul>
        </section>
      )}

      {order === 'people' && (
        <section className="era">
          <div className="person-index">
            {people.map(([p, n]) => <a key={p} href={`#/stories?person=${encodeURIComponent(p)}`}><span>{p}</span><span className="faint small">{n}</span></a>)}
          </div>
        </section>
      )}

      {order === 'themes' && (
        <section className="era">
          <ul className="rows">
            {(Object.keys(THEME_LABELS) as Theme[]).map((t, i) => {
              const n = STORIES.filter((s) => s.themes.includes(t)).length;
              return <li key={t}><a className="row" href={`#/stories?theme=${t}`}><Mark n={i} /><span className="grow t serif" style={{ fontSize: 18 }}>{THEME_LABELS[t]}</span><span className="r">{n}</span><Icon name="next" size={18} className="chev" /></a></li>;
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

export function StoryPage({ id }: { id: string }) {
  const st = STORIES.find((s) => s.id === id);
  const tr = useStore((s) => s.translation);
  const order = useStore((s) => s.storyOrder);
  const saved = useStore((s) => s.savedStories.includes(id));
  const [p, setP] = useState<Passage | null>(null);
  const player = usePlayer();
  useEffect(() => { setP(null); if (st) getPassage(st.ref, tr).then(setP); }, [st, tr]);
  if (!st) return <div className="page"><TopBar backTo="/stories" /><div className="empty"><div className="serif">Story not found</div></div></div>;

  const list = order === 'parables' || order === 'miracles' ? orderedStories(order) : STORIES;
  const i = list.findIndex((s) => s.id === id);
  const prev = list[i - 1], next = list[i + 1];
  const first = p?.verses[0];
  const speakingKey = player.tracks.length ? player.tracks[player.index]?.key : null;

  return (
    <div className="page">
      <TopBar backTo="/stories" title="" ruled={false} right={
        <>
          <button className="icon-btn" aria-label="Random story" onClick={randomStory}><Icon name="shuffle" /></button>
          <button className={'icon-btn' + (saved ? ' on' : '')} aria-label={saved ? 'Remove from saved' : 'Save story'} onClick={() => {
            setState((s) => ({ savedStories: saved ? s.savedStories.filter((x) => x !== id) : [...s.savedStories, id] }));
            buzz();
            toast(saved ? 'Removed from Saved' : 'Story saved');
          }}><Icon name={saved ? 'savedFill' : 'saved'} /></button>
        </>
      } />
      <header className={`story-hero panel tint-${ERA_LOOK[st.era][1]}`}>
        <Between plant={ERA_LOOK[st.era][0]}><span /></Between>
        <div className="kind">{st.kind} · {st.era}</div>
        <h1 className="h1">{st.title}</h1>
        <div className="muted small" style={{ fontWeight: 500 }}>{prettyRef(st.ref)} · {p?.tr ?? tr}</div>
        <p className="summary">{st.summary}</p>
        <div className="btns">
          <button className="btn primary" disabled={!p} onClick={() => p && listen(p.verses, st.title, p.tr)}><Icon name="play" size={16} />Listen</button>
          {first && <a className="btn" href={`#/read/${first.b}/${first.c}?v=${first.v}`}>Open in Bible</a>}
        </div>
        <div className="chips" style={{ marginTop: 16 }}>
          {st.people.slice(0, 4).map((x) => <a key={x} className="chip" href={`#/stories?person=${encodeURIComponent(x)}`}>{x}</a>)}
          {st.themes.slice(0, 3).map((t) => <a key={t} className="chip" href={`#/stories?theme=${t}`} style={{ color: 'var(--ink-2)' }}>{THEME_LABELS[t]}</a>)}
        </div>
      </header>
      {p?.fallbackFrom && <p className="fallback-note">{fallbackNote(p.fallbackFrom, p.tr, st.ref)}</p>}
      {p ? <Scripture verses={p.verses} tr={p.tr} speakingKey={speakingKey} /> : <Spinner />}
      <Picture name="tailpiece" className="tailpiece" />
      <nav className="chapter-nav" aria-label="More stories">
        {prev ? <a href={`#/stories/${prev.id}`}><Icon name="back" size={18} />{prev.title}</a> : <span />}
        {next ? <a href={`#/stories/${next.id}`} style={{ textAlign: 'right' }}>{next.title}<Icon name="next" size={18} /></a> : <span />}
      </nav>
    </div>
  );
}
