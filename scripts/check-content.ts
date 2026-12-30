// Verifies every reference in the curated content against every shipped translation,
// and that quoted phrases in story summaries really occur in at least one translation.
// Run: node scripts/check-content.ts
import fs from 'node:fs';
import { STORIES } from '../src/content/stories.ts';
import { TRAITS } from '../src/content/traits.ts';
import { VOTD } from '../src/content/votd.ts';
import { parseRef, versesIn } from '../src/lib/ref.ts';

type Book = { c: string[][] };
const index = JSON.parse(fs.readFileSync('public/data/index.json', 'utf8'));
const data: Record<string, Record<string, Book>> = {};
for (const t of index.translations) data[t.id] = JSON.parse(fs.readFileSync(`public/data/${t.id}.json`, 'utf8'));

let errors = 0, warnings = 0;
const err = (m: string) => { errors++; console.log('ERROR', m); };
const warn = (m: string) => { warnings++; console.log('warn ', m); };

function check(label: string, ref: string, strict: string[]) {
  let spans;
  try { spans = parseRef(ref); } catch (e) { return err(`${label}: ${(e as Error).message}`); }
  for (const tr of Object.keys(data)) {
    for (const sp of spans) {
      if (OWN[tr].includes(sp.b)) continue;
      const bk = data[tr][sp.b];
      if (!bk) { if (strict.includes(tr)) err(`${label}: ${tr} has no book ${sp.b}`); continue; }
      const len = (c: number) => bk.c[c - 1]?.length ?? 0;
      const ok = sp.c2 <= bk.c.length && sp.v1 <= len(sp.c1) && (sp.v2 === 999 || sp.v2 <= len(sp.c2));
      if (!ok) { (strict.includes(tr) ? err : warn)(`${label}: ${ref} out of range in ${tr}`); continue; }
      const n = [...versesIn(sp, len)].filter(([c, v]) => bk.c[c - 1][v - 1]).length;
      if (!n) (strict.includes(tr) ? err : warn)(`${label}: ${ref} is empty in ${tr}`);
    }
  }
}

// The app shows another translation when one numbers a book its own way or doesn't have it. Everywhere else a reference has to work.
const STRICT: string[] = index.translations.filter((t: { ownNumbers?: string[]; partial?: string }) => !t.ownNumbers && !t.partial).map((t: { id: string }) => t.id);
const OWN: Record<string, string[]> = Object.fromEntries(index.translations.map((t: { id: string; ownNumbers?: string[] }) => [t.id, t.ownNumbers ?? []]));
const ids = new Set<string>();
for (const s of STORIES) {
  if (ids.has(s.id)) err(`duplicate story id ${s.id}`);
  ids.add(s.id);
  check(`story ${s.id}`, s.ref, STRICT);
}
// Each trait moment must sit inside the story it links to.
for (const t of TRAITS) for (const m of t.moments) {
  check(`trait ${t.id}`, m.verse, STRICT);
  const story = STORIES.find((s) => s.id === m.story);
  if (!story) { err(`trait ${t.id}: no story ${m.story}`); continue; }
  const keys = (ref: string) => parseRef(ref).flatMap((sp) => [...versesIn(sp, (c) => data.BSB[sp.b].c[c - 1].length)].map(([c, v]) => `${sp.b}.${c}.${v}`));
  const inside = new Set(keys(story.ref));
  if (!keys(m.verse).every((k) => inside.has(k))) err(`trait ${t.id}: ${m.verse} is outside ${m.story} (${story.ref})`);
}
const seen = new Set<string>();
for (const v of VOTD) { if (seen.has(v)) warn(`VOTD duplicate ${v}`); seen.add(v); check('votd', v, STRICT); }

// Quoted phrases in summaries should be real Scripture wording, not paraphrase dressed as a quote.
const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
const corpus = ['BSB', 'WEB', 'KJV', 'ASV', 'NHEB'].map((t) =>
  Object.fromEntries(Object.entries(data[t]).map(([b, bk]) => [b, norm(bk.c.flat().join(' '))])));
for (const s of STORIES) {
  for (const q of s.summary.match(/“([^”]+)”/g) ?? []) {
    const phrase = norm(q.slice(1, -1).split('…')[0]);
    const books = new Set(parseRef(s.ref).map((sp) => sp.b));
    const hit = corpus.some((c) => [...books].some((b) => c[b]?.includes(phrase)));
    if (!hit) warn(`story ${s.id}: quote not found verbatim: ${q}`);
  }
}
console.log(`\n${STORIES.length} stories, ${TRAITS.length} traits (${TRAITS.reduce((n, t) => n + t.moments.length, 0)} moments), ${VOTD.length} daily verses — ${errors} errors, ${warnings} warnings`);
if (errors) process.exit(1);
