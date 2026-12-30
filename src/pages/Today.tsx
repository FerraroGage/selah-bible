import { useEffect, useState } from 'react';
import { Mark, Meadow, Picture, TINTS, ERA_LOOK, plantOf } from '../components/Art.tsx';
import { Icon } from '../components/Icon.tsx';
import { Sheet, toast } from '../components/ui.tsx';
import { shareText, verseText } from '../components/VerseActions.tsx';
import { bookName, getPassage, plain, prettyRef, langAttrs, todayISO, type Passage } from '../lib/bible.ts';
import { setState, streak, updateMark, useStore, type WidgetId } from '../lib/store.ts';
import { votdRef } from '../lib/native.ts';
import { listen } from '../lib/listen.ts';
import { STORIES } from '../content/stories.ts';
import { TRAITS } from '../content/traits.ts';
import { planOf, progress } from '../lib/plans.ts';
import { DayChapters } from './Plans.tsx';

const WIDGET_NAMES: Record<WidgetId, string> = {
  votd: 'Verse of the day', plan: 'Reading plan', continue: 'Continue reading', traits: 'When someone showed…', story: 'A story to read',
  pinned: 'Pinned verse', saved: 'Recently saved', streak: 'Reading rhythm',
};

function usePassage(ref: string | null, tr: string) {
  const [p, setP] = useState<Passage | null>(null);
  useEffect(() => { setP(null); if (ref) getPassage(ref, tr).then(setP).catch(() => setP(null)); }, [ref, tr]);
  return p;
}

export function Today() {
  const widgets = useStore((s) => s.widgets);
  const [editing, setEditing] = useState(false);
  const name = useStore((s) => s.name);
  const now = new Date();
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const hour = now.getHours();
  const greeting = hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="page">
      <header className="today-date" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="eyebrow">{date}</div>
          <h1 className="h1">{greeting}{name && `, ${name}`}</h1>
        </div>
        <button className="btn quiet" onClick={() => setEditing(true)} style={{ marginTop: 4 }}>Edit</button>
      </header>
      {widgets.filter((w) => w.on).map((w) => <Widget key={w.id} id={w.id} />)}
      {editing && <EditWidgets onClose={() => setEditing(false)} />}
    </div>
  );
}

function Widget({ id }: { id: WidgetId }) {
  switch (id) {
    case 'votd': return <VerseOfDay />;
    case 'continue': return <Continue />;
    case 'plan': return <PlanTile />;
    case 'traits': return <Traits />;
    case 'story': return <StoryTile />;
    case 'pinned': return <Pinned />;
    case 'saved': return <RecentSaved />;
    case 'streak': return <Streak />;
  }
}

function VerseOfDay() {
  const tr = useStore((s) => s.translation);
  const ref = votdRef();
  const p = usePassage(ref, tr);
  const key = p?.verses[0] && `${p.verses[0].b}.${p.verses[0].c}.${p.verses[0].v}`;
  const saved = useStore((s) => (key ? !!s.marks[key]?.saved : false));
  const first = p?.verses[0];
  return (
    <section className="votd panel tint-rose" aria-label="Verse of the day">
      <div className="eyebrow">Verse of the day</div>
      <blockquote style={{ minHeight: 72 }} {...(p ? langAttrs(p.tr) : {})}>{p ? p.verses.map((v) => plain(v.text)).join(' ') : '\u00a0'}</blockquote>
      <cite>{prettyRef(ref)} · {p?.tr ?? tr}</cite>
      <div className="actions">
        <button className="icon-btn" aria-label="Listen" onClick={() => p && listen(p.verses, prettyRef(ref), p.tr)}><Icon name="speaker" /></button>
        <button className={'icon-btn' + (saved ? ' on' : '')} aria-label={saved ? 'Saved' : 'Save'} onClick={() => {
          p?.verses.forEach((v) => updateMark(`${v.b}.${v.c}.${v.v}`, (m) => ({ ...m, saved: !saved })));
          toast(saved ? 'Removed from Saved' : 'Saved');
        }}><Icon name={saved ? 'savedFill' : 'saved'} /></button>
        <button className="icon-btn" aria-label="Share" onClick={() => p && shareText(verseText(p.verses, p.tr), prettyRef(ref))}><Icon name="share" /></button>
        {first && <a className="btn quiet" href={`#/read/${first.b}/${first.c}?v=${first.v}`}>Read in context</a>}
      </div>
      <Meadow />
    </section>
  );
}

function Continue() {
  const pos = useStore((s) => s.position);
  const tr = useStore((s) => s.translation);
  const p = usePassage(pos ? `${pos.b} ${pos.c}:1-3` : 'JHN 1:1-3', tr);
  const target = pos ?? { b: 'JHN', c: 1 };
  return (
    <section className="tile">
      <div className="tile-head"><span className="eyebrow">{pos ? 'Continue reading' : 'Start reading'}</span></div>
      <a className="with-art" href={`#/read/${target.b}/${target.c}`}>
        <div>
        <div className="big">{bookName(target.b)} {target.c}</div>
        <p className="muted serif" {...(p ? langAttrs(p.tr) : {})} style={{ margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {p?.verses.map((v) => plain(v.text)).join(' ')}
        </p>
        </div>
        <Picture name={plantOf(target.b)} className="sprig" />
      </a>
      {!pos && <p className="faint small">The Gospel of John is a good place to begin.</p>}
    </section>
  );
}

function PlanTile() {
  const mine = useStore((s) => s.plans);
  const active = Object.keys(mine).map(planOf).filter((p) => p !== null).filter((p) => !progress(p, mine[p.id].done).finished);
  return (
    <section className="tile">
      <div className="tile-head"><span className="eyebrow">Reading plan</span><a className="link" href="#/plans">{active.length ? 'All plans' : 'Browse'}</a></div>
      {active.length === 0 ? <p className="muted" style={{ margin: 0 }}>Pick a plan and today’s chapters will be waiting here.</p> : active.map((p) => {
        const g = progress(p, mine[p.id].done);
        return (
          <div key={p.id} style={{ marginBottom: 10 }}>
            <a href={`#/plans/${encodeURIComponent(p.id)}`} style={{ textDecoration: 'none' }}><div className="big">{p.title}</div><div className="faint small">Day {g.day + 1} of {p.days.length}</div></a>
            <DayChapters chapters={p.days[g.day]} done={g.set} />
          </div>
        );
      })}
    </section>
  );
}

function Traits() {
  return (
    <section className="tile">
      <div className="tile-head"><span className="eyebrow">When someone showed…</span><a className="link" href="#/traits">All</a></div>
      <div className="chips" style={{ marginTop: 4 }}>
        {TRAITS.slice(0, 8).map((t, i) => <a key={t.id} className={`chip tint-${TINTS[i % 4]}`} href={`#/traits/${t.id}`}>{t.label}</a>)}
      </div>
    </section>
  );
}

function StoryTile() {
  const [i, setI] = useState(() => (Number(todayISO().replace(/-/g, '')) * 7) % STORIES.length);
  const st = STORIES[i];
  return (
    <section className={`tile panel tint-${ERA_LOOK[st.era][1]}`}>
      <div className="tile-head">
        <span className="eyebrow">A story to read</span>
        <button className="icon-btn" aria-label="Another story" onClick={() => setI(Math.floor(Math.random() * STORIES.length))}><Icon name="shuffle" size={20} /></button>
      </div>
      <a href={`#/stories/${st.id}`} style={{ textDecoration: 'none' }}>
        <div className="kind">{st.kind} · {prettyRef(st.ref)}</div>
        <div className="big">{st.title}</div>
        <p className="muted" style={{ margin: 0 }}>{st.summary}</p>
      </a>
      <Picture name={ERA_LOOK[st.era][0]} className="sprig corner" />
    </section>
  );
}

function Pinned() {
  const pinned = useStore((s) => s.pinned);
  const tr = useStore((s) => s.translation);
  const p = usePassage(pinned, tr);
  if (!pinned) return null;
  return (
    <section className="tile">
      <div className="tile-head"><span className="eyebrow">Pinned</span>
        <button className="icon-btn" aria-label="Unpin" onClick={() => { setState({ pinned: null }); toast('Unpinned', { label: 'Undo', run: () => setState({ pinned }) }); }}><Icon name="close" size={18} /></button></div>
      <p className="quote" {...(p ? langAttrs(p.tr) : {})}>{p?.verses.map((v) => plain(v.text)).join(' ')}</p>
      <span className="faint small">{prettyRef(pinned)} · {p?.tr ?? tr}</span>
      <p className="faint small" style={{ marginTop: 8 }}>Tap any verse while reading and choose Pin to change this.</p>
    </section>
  );
}

function RecentSaved() {
  const marks = useStore((s) => s.marks);
  const recent = Object.values(marks).filter((m) => m.saved || m.note).sort((a, b) => b.at - a.at).slice(0, 3);
  return (
    <section className="tile">
      <div className="tile-head"><span className="eyebrow">Recently saved</span><a className="link" href="#/saved">All</a></div>
      {recent.length === 0 ? <p className="muted" style={{ margin: 0 }}>Verses you save or write notes on will show up here.</p> : (
        <ul className="rows">
          {recent.map((m) => {
            const [b, c, v] = m.key.split('.');
            return <li key={m.key}><a className="row" href={`#/read/${b}/${c}?v=${v}`}>
              <span className="grow"><div className="t">{bookName(b)} {c}:{v}</div>{m.note && <div className="s">{m.note}</div>}</span>
              <Icon name="next" size={18} className="chev" />
            </a></li>;
          })}
        </ul>
      )}
    </section>
  );
}

function Streak() {
  const days = useStore((s) => s.readDays);
  const today = todayISO();
  const n = streak(days, today);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  return (
    <section className="tile">
      <div className="tile-head"><span className="eyebrow">Reading rhythm</span></div>
      <div className="big">{n === 0 ? 'Open a chapter to begin' : `${n} day${n === 1 ? '' : 's'} in a row`}</div>
      <div className="streak-dots" aria-label="Last seven days">
        {week.map((d) => <span key={+d} className={days.includes(todayISO(d)) ? 'on' : ''} title={d.toDateString()}>{days.includes(todayISO(d)) && <Mark n={0} />}{d.toLocaleDateString(undefined, { weekday: 'narrow' })}</span>)}
      </div>
    </section>
  );
}

function EditWidgets({ onClose }: { onClose: () => void }) {
  const widgets = useStore((s) => s.widgets);
  const move = (i: number, d: number) => {
    const w = widgets.slice(); const j = i + d;
    if (j < 0 || j >= w.length) return;
    [w[i], w[j]] = [w[j], w[i]];
    setState({ widgets: w });
  };
  return (
    <Sheet title="Today’s layout" onClose={onClose}>
      <p className="muted small" style={{ marginTop: 0 }}>Choose what appears on Today and in what order.</p>
      <ul className="rows">
        {widgets.map((w, i) => (
          <li key={w.id} className="row" style={{ gap: 6 }}>
            <input className="toggle" type="checkbox" checked={w.on} aria-label={`Show ${WIDGET_NAMES[w.id]}`}
              onChange={(e) => setState({ widgets: widgets.map((x) => (x.id === w.id ? { ...x, on: e.target.checked } : x)) })} />
            <span className="grow t" style={{ marginLeft: 8 }}>{WIDGET_NAMES[w.id]}</span>
            <button className="icon-btn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={20} /></button>
            <button className="icon-btn" aria-label="Move down" disabled={i === widgets.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={20} /></button>
          </li>
        ))}
      </ul>
      <p className="faint small">Home-screen widgets for your phone are set up in Settings.</p>
      <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={onClose}>Done</button>
    </Sheet>
  );
}
