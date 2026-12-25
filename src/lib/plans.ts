// Reading plans. A plan is a list of days, each a list of chapters like "JHN.3".
// Built-in plans have a fixed id; "book:ROM:2" means Romans at two chapters a day.
import { INDEX, bookName, booksOf } from './bible.ts';
import { getState, setState, type State } from './store.ts';
import { todayISO } from './bible.ts';

interface Builtin { id: string; title: string; about: string; days: number; books: string[] | 'NT' | 'ALL' }
export const PLANS: Builtin[] = [
  { id: 'john', title: 'The Gospel of John', about: 'A good first book. One chapter a day.', days: 21, books: ['JHN'] },
  { id: 'proverbs', title: 'Proverbs in a month', about: 'One short chapter of wisdom a day.', days: 31, books: ['PRO'] },
  { id: 'gospels', title: 'The four Gospels', about: 'Matthew, Mark, Luke and John, about three chapters a day.', days: 30, books: ['MAT', 'MRK', 'LUK', 'JHN'] },
  { id: 'psalms', title: 'All the Psalms', about: 'Two or three psalms a day.', days: 60, books: ['PSA'] },
  { id: 'paul', title: 'The letters of Paul', about: 'Romans to Philemon, about three chapters a day.', days: 30,
    books: ['ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM'] },
  { id: 'nt', title: 'The New Testament', about: 'Start to finish in three months.', days: 90, books: 'NT' },
  { id: 'year', title: 'The whole Bible in a year', about: 'Genesis to Revelation, three or four chapters a day.', days: 365, books: 'ALL' },
];

export interface Plan { id: string; title: string; about: string; days: string[][] }

export function planOf(id: string): Plan | null {
  if (!INDEX) return null;
  const all = booksOf('BSB');
  const chapters = (b: string) => Array.from({ length: all.find((x) => x.id === b)?.chapters ?? 0 }, (_, i) => `${b}.${i + 1}`);
  if (id.startsWith('book:')) {
    const [, b, n] = id.split(':');
    const list = chapters(b), per = Math.max(1, Number(n) || 1);
    if (!list.length) return null;
    const days = Array.from({ length: Math.ceil(list.length / per) }, (_, i) => list.slice(i * per, i * per + per));
    return { id, title: bookName(b), about: per === 1 ? 'One chapter a day' : `${per} chapters a day`, days };
  }
  const p = PLANS.find((x) => x.id === id);
  if (!p) return null;
  const books = p.books === 'ALL' ? all.map((x) => x.id) : p.books === 'NT' ? all.filter((x) => x.t === 'NT').map((x) => x.id) : p.books;
  const list = books.flatMap(chapters);
  const at = (d: number) => Math.round((d * list.length) / p.days);
  return { id, title: p.title, about: p.about, days: Array.from({ length: p.days }, (_, i) => list.slice(at(i), at(i + 1))) };
}

export function progress(plan: Plan, done: string[]) {
  const set = new Set(done);
  const next = plan.days.findIndex((d) => d.some((c) => !set.has(c)));
  const total = plan.days.reduce((n, d) => n + d.length, 0);
  return { set, day: next, finished: next < 0, pct: Math.round((set.size / total) * 100) };
}

export const chapterLabel = (key: string) => { const [b, c] = key.split('.'); return `${bookName(b)} ${c}`; };

export function startPlan(id: string) { setState((s) => ({ plans: { ...s.plans, [id]: { started: todayISO(), done: [] } } })); }
export function stopPlan(id: string) { setState((s) => { const plans = { ...s.plans }; delete plans[id]; return { plans }; }); }

/** Marks a chapter read (or not) everywhere, and returns a message if that finished a plan's day. */
export function markChapter(key: string, on: boolean): string | null {
  const s = getState();
  let msg: string | null = null;
  const read = { ...s.read };
  if (on) read[key] = todayISO(); else delete read[key];
  const plans: State['plans'] = {};
  for (const [id, p] of Object.entries(s.plans)) {
    const plan = planOf(id);
    const d = plan?.days.findIndex((x) => x.includes(key)) ?? -1;
    if (!plan || d < 0) { plans[id] = p; continue; }
    const done = on ? [...new Set([...p.done, key])] : p.done.filter((x) => x !== key);
    plans[id] = { ...p, done };
    if (on && !p.done.includes(key) && plan.days[d].every((x) => done.includes(x))) {
      msg = progress(plan, done).finished ? `You finished ${plan.title}` : `Day ${d + 1} of ${plan.title} done`;
    }
  }
  setState({ read, plans });
  return msg;
}
