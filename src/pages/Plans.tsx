import { useState } from 'react';
import { Garland, Mark } from '../components/Art.tsx';
import { Icon } from '../components/Icon.tsx';
import { Seg, Sheet, TopBar, toast } from '../components/ui.tsx';
import { booksOf } from '../lib/bible.ts';
import { PLANS, chapterLabel, markChapter, planOf, progress, startPlan, stopPlan } from '../lib/plans.ts';
import { buzz, getState, setState, useStore } from '../lib/store.ts';
import { go } from '../lib/router.ts';

const planPath = (id: string) => `/plans/${encodeURIComponent(id)}`;

export function DayChapters({ chapters, done }: { chapters: string[]; done: Set<string> }) {
  return (
    <ul className="rows">
      {chapters.map((k) => {
        const [b, c] = k.split('.');
        const on = done.has(k);
        return (
          <li key={k} className="row" style={{ paddingRight: 0 }}>
            <button className={'tick' + (on ? ' on' : '')} aria-pressed={on} aria-label={`${chapterLabel(k)} read`}
              onClick={() => { buzz(); const m = markChapter(k, !on); if (m) toast(m); }}>{on && <Icon name="check" size={16} />}</button>
            <a className="grow t" style={{ textDecoration: 'none', opacity: on ? 0.6 : 1 }} href={`#/read/${b}/${c}`}>{chapterLabel(k)}</a>
            <Icon name="next" size={18} className="chev" />
          </li>
        );
      })}
    </ul>
  );
}

export function Meter({ pct, label }: { pct: number; label: string }) {
  return <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}><i style={{ width: `${pct}%` }} /></div>;
}

export function Plans() {
  const mine = useStore((s) => s.plans);
  const [custom, setCustom] = useState(false);
  const active = Object.keys(mine).map((id) => planOf(id)).filter((p) => p !== null);
  return (
    <div className="page">
      <header style={{ paddingTop: 28 }}>
        <h1 className="h1">Reading plans</h1>
        <p className="lede">Go at your own pace. If you miss a day, the plan waits for you.</p>
      </header>
      <Garland />
      {active.length > 0 && (
        <section className="section">
          <div className="section-head"><h2 className="h2">Yours</h2></div>
          <ul className="rows">
            {active.map((p) => {
              const g = progress(p, mine[p.id].done);
              return (
                <li key={p.id}><a className="row" href={`#${planPath(p.id)}`}>
                  <span className="grow">
                    <div className="t">{p.title}</div>
                    <div className="s">{g.finished ? 'Finished' : `Day ${g.day + 1} of ${p.days.length}`}</div>
                    <Meter pct={g.pct} label={`${p.title} progress`} />
                  </span>
                  <span className="r">{g.pct}%</span>
                </a></li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="section">
        <div className="section-head"><h2 className="h2">Start one</h2></div>
        <ul className="rows">
          {PLANS.map((p, i) => !mine[p.id] && (
            <li key={p.id}><a className="row" href={`#${planPath(p.id)}`}>
              <Mark n={i} />
              <span className="grow"><div className="t">{p.title}</div><div className="s">{p.about}</div></span>
              <span className="r">{p.days} days</span>
            </a></li>
          ))}
          <li><button className="row" onClick={() => setCustom(true)}>
            <span className="grow"><div className="t">Make your own</div><div className="s">Any book, at the pace you choose.</div></span>
            <Icon name="plus" size={20} className="chev" />
          </button></li>
        </ul>
      </section>
      {custom && <CustomPlan onClose={() => setCustom(false)} />}
    </div>
  );
}

function CustomPlan({ onClose }: { onClose: () => void }) {
  const [book, setBook] = useState('ROM');
  const [per, setPer] = useState<'1' | '2' | '3' | '5'>('1');
  const id = `book:${book}:${per}`;
  const days = planOf(id)?.days.length ?? 0;
  return (
    <Sheet title="Make your own plan" onClose={onClose}>
      <div className="setting">
        <label htmlFor="pb">Book</label>
        <select id="pb" className="field" value={book} onChange={(e) => setBook(e.target.value)}>
          {booksOf('BSB').map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>
      <div className="setting">
        <span>Chapters a day</span>
        <Seg label="Chapters a day" value={per} onChange={setPer} options={[['1', '1'], ['2', '2'], ['3', '3'], ['5', '5']]} />
      </div>
      <p className="muted small">That takes {days} {days === 1 ? 'day' : 'days'}.</p>
      <button className="btn primary" style={{ width: '100%' }} onClick={() => { if (!getState().plans[id]) startPlan(id); go(planPath(id)); }}>Start plan</button>
    </Sheet>
  );
}

export function PlanPage({ id }: { id: string }) {
  const mine = useStore((s) => s.plans[id]);
  const [day, setDay] = useState<number | null>(null);
  const p = planOf(id);
  if (!p) return <div className="page"><TopBar backTo="/plans" /><div className="empty"><div className="serif">Plan not found</div></div></div>;
  const g = progress(p, mine?.done ?? []);
  const stop = () => {
    const before = getState().plans[id];
    stopPlan(id);
    toast('Plan removed', { label: 'Undo', run: () => setState((s) => ({ plans: { ...s.plans, [id]: before } })) });
  };
  return (
    <div className="page">
      <TopBar backTo="/plans" title={p.title} />
      <p className="lede" style={{ marginTop: 18 }}>{p.about} {mine ? '' : `It takes ${p.days.length} days.`}</p>
      {mine ? <Meter pct={g.pct} label="Progress" /> : <button className="btn primary" style={{ marginTop: 16 }} onClick={() => { startPlan(id); buzz(); }}>Start this plan</button>}
      {mine && (
        <section className="section" style={{ marginTop: 24 }}>
          <div className="section-head"><h2 className="h2">{g.finished ? 'You finished this plan' : `Day ${g.day + 1}`}</h2><span className="faint small">{g.set.size} chapters read</span></div>
          {!g.finished && <DayChapters chapters={p.days[g.day]} done={g.set} />}
        </section>
      )}
      <section className="section">
        <div className="section-head"><h2 className="h2">All days</h2></div>
        <ul className="rows">
          {p.days.map((d, i) => {
            const done = !!mine && d.every((k) => g.set.has(k));
            const [first, last] = [chapterLabel(d[0]), chapterLabel(d[d.length - 1])];
            const same = d[0].split('.')[0] === d[d.length - 1].split('.')[0];
            return (
              <li key={i}><button className="row" onClick={() => setDay(i)}>
                <span className="r" style={{ width: 52 }}>Day {i + 1}</span>
                <span className="grow t" style={{ fontSize: 15 }}>{d.length === 1 ? first : same ? `${first}–${d[d.length - 1].split('.')[1]}` : `${first} – ${last}`}</span>
                {done && <Icon name="check" size={18} className="chev" title="Done" />}
              </button></li>
            );
          })}
        </ul>
      </section>
      {mine && <button className="btn" style={{ margin: '20px 0' }} onClick={stop}>Remove this plan</button>}
      {day !== null && <Sheet title={`Day ${day + 1}`} onClose={() => setDay(null)}><DayChapters chapters={p.days[day]} done={g.set} /></Sheet>}
    </div>
  );
}
