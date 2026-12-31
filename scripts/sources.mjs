// Readers for the source formats, and the renumbering that puts every translation on the English verse grid.
// Each reader returns { [BOOK]: { [chapter]: { [verse]: text } } }.
import fs from 'node:fs';
import path from 'node:path';
import { BOOKS } from './canon.mjs';

const PROTESTANT = BOOKS.filter((b) => b.t !== 'DC').map((b) => b.id);
const KNOWN = new Set(BOOKS.map((b) => b.id));
/** Marks a verse that holds more than one: "3-5" in the source becomes verse 3 with 2 more joined to it. */
export const joined = (more) => `\u0004${more}\u0004`;
const OSIS = ('Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos '
  + 'Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet '
  + '1John 2John 3John Jude Rev').split(' ');
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const unescape = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#'
  ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITIES[e] ?? m));
const read = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
const put = (out, b, c, v, text) => {
  const ch = ((out[b] ??= {})[c] ??= {});
  ch[v] = ch[v] ? `${ch[v]} ${text}` : text;
};

export function osis(file) {
  const out = {};
  for (const [, b, c, v, body] of read(file).matchAll(/<verse osisID=['"](\w+)\.(\d+)\.(\d+)['"][^>]*>([\s\S]*?)<\/verse>/g)) {
    put(out, PROTESTANT[OSIS.indexOf(b)], +c, +v, unescape(body.replace(/<note[\s\S]*?<\/note>/g, '').replace(/<[^>]+>/g, '')));
  }
  return out;
}

export function zefania(file) {
  const out = {};
  for (const [, n, book] of read(file).matchAll(/<BIBLEBOOK bnumber="(\d+)"[^>]*>([\s\S]*?)<\/BIBLEBOOK>/g)) {
    if (+n > 66) continue;
    for (const [, c, chapter] of book.matchAll(/<CHAPTER cnumber="(\d+)"[^>]*>([\s\S]*?)<\/CHAPTER>/g)) {
      for (const [, v, body] of chapter.matchAll(/<VERS vnumber="(\d+)"[^>]*>([\s\S]*?)<\/VERS>/g)) {
        put(out, PROTESTANT[n - 1], +c, +v, unescape(body.replace(/<(NOTE|XREF)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '')));
      }
    }
  }
  return out;
}

export function usfx(file) {
  const out = {};
  for (const [, b, raw] of read(file).matchAll(/<book id="(\w+)">([\s\S]*?)<\/book>/g)) {
    if (!KNOWN.has(b)) continue;
    // notes, cross references, headings and speaker names are not part of the verse
    const body = raw.replace(/<(f|x|s|h|toc|id|ide|rem|cl|cp|rq)\b[^>]*?(?:\/>|>[\s\S]*?<\/\1>)/g, '')
      .replace(/<p sfm="(?:sp|qa|s\d?|r|ms\d?|mr|mt\d?|is|ip|ib|iot|cl)"[^>]*?(?:\/>|>[\s\S]*?<\/p>)/g, '');
    let c = 0, v = 0, heading = '';
    for (const [token] of body.matchAll(/<c id="\d+"[^>]*>|<v id="[^"]+"[^>]*>|<ve\b[^>]*>|<d\b[^>]*>[\s\S]*?<\/d>|<q\b[^>]*>|<[^>]+>|[^<]+/g)) {
      if (token.startsWith('<c ')) { c = +token.match(/\d+/)[0]; v = 0; heading = ''; }
      else if (token.startsWith('<v ')) { v = +token.match(/\d+/)[0]; if (heading) { put(out, b, c, v, `${heading} `); heading = ''; } }
      else if (token.startsWith('<ve')) v = 0;
      else if (/^<d\b/.test(token)) heading = unescape(token.replace(/<[^>]+>/g, '')).trim();
      else if (/^<add\b/.test(token)) { if (v) put(out, b, c, v, '\u0001'); }
      else if (token === '</add>') { if (v) put(out, b, c, v, '\u0002'); }
      else if (/^<q\b/.test(token)) { if (v && out[b]?.[c]?.[v]) put(out, b, c, v, '\u0003'); }
      else if (token[0] !== '<' && v) { const ch = ((out[b] ??= {})[c] ??= {}); ch[v] = (ch[v] ?? '') + unescape(token); }
    }
  }
  for (const b in out) for (const c in out[b]) for (const v in out[b][c]) {
    out[b][c][v] = out[b][c][v].replace(/\s*\u0003\s*/g, '\n').replace(/ ?\u0001\s*/g, ' _').replace(/\s*\u0002/g, '_');
  }
  return out;
}

/** The XML of the Beblia collection: books, chapters and verses by number. */
export function beblia(file) {
  const out = {};
  for (const [, n, book] of read(file).matchAll(/<book number="(\d+)">([\s\S]*?)<\/book>/g)) {
    for (const [, c, chapter] of book.matchAll(/<chapter number="(\d+)">([\s\S]*?)<\/chapter>/g)) {
      for (const [, v, body] of chapter.matchAll(/<verse number="(\d+)"[^>]*>([\s\S]*?)<\/verse>/g)) if (PROTESTANT[n - 1] && body.trim()) put(out, PROTESTANT[n - 1], +c, +v, unescape(body).trim());
    }
  }
  return out;
}

/** USFM: one file, or a folder with one file per book. */
export function usfm(from) {
  const out = {};
  const files = fs.statSync(from).isDirectory() ? fs.readdirSync(from).filter((f) => /\.(p\.)?u?sfm$/i.test(f)).sort().map((f) => path.join(from, f)) : [from];
  const all = files.map(read).join('\n').replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
  for (const part of all.split(/^(?=\\id )/m)) {
    const b = part.match(/^\\id (\w{3})/)?.[1];
    if (!KNOWN.has(b)) continue;
    const body = part.replace(/\\(f|x|ef|fe)\s[\s\S]*?\\\1\*/g, '').replace(/\\bk\*?/g, '').replace(/[ \t]*\\v (?=\d)/g, '\n\\v ');
    let c = 0, v = 0, title = '';
    for (const line of body.split('\n')) {
      const [, tag, , rest] = line.match(/^\\(\w+)(\s+|$)([\s\S]*)$/) ?? [, '', '', line];
      if (tag === 'c') { c = parseInt(rest, 10); v = 0; title = ''; continue; }
      let text = rest;
      if (tag === 'v') {
        v = parseInt(rest, 10);
        const last = +(rest.match(/^\d+\w?[\s\u200e\u200f]*[-–‑,][\s\u200e\u200f]*(\d+)/)?.[1] ?? v);
        if (last > v && !out[b]?.[c]?.[v]) ((out[b] ??= {})[c] ??= {})[v] = joined(last - v);
        text = `${title} ${rest.replace(/^\d+[\d,\u200e\u200f–‑-]*\w?\s*/, '')}`; title = '';
      } else if (tag === 'd') { title = rest.trim(); continue; }
      else if (/^q\d?$/.test(tag)) { if (!v && c && rest.trim()) { title += ` ${rest.trim()}`; continue; } text = `\u0003${rest}`; }
      else if (tag && !/^(p|m|pi\d?|mi|nb|li\d?|pc|qr|qc|qm\d?|pmo?|b)$/.test(tag)) continue; // headings, book titles, notes about the edition
      if (v && c) {
        text = text.replace(/\\add\s/g, '_').replace(/\\add\*/g, '_').replace(/\\\+?\w+\*/g, '').replace(/\\\+?\w+\s?/g, '').replace(/\/\//g, '').replace(/~/g, ' ');
        const ch = ((out[b] ??= {})[c] ??= {});
        ch[v] = `${ch[v] ?? ''} ${text}`;
      }
    }
  }
  for (const b in out) for (const c in out[b]) for (const v in out[b][c]) out[b][c][v] = out[b][c][v].replace(/\s*\u0003\s*/g, '\n').trim();
  return out;
}

/** One JSON file per book: { book, chapters: [{ chapter, verses: [{ verse, text }] }] }. */
export function bookFiles(dir) {
  const out = {};
  for (const b of PROTESTANT) {
    const { src, name } = BOOKS.find((x) => x.id === b);
    const f = [name, src, ...(b === 'SNG' ? ['Song Of Solomon', 'Song of Solomon'] : [])].map((n) => path.join(dir, `${n}.json`)).find((x) => fs.existsSync(x));
    if (!f) { console.warn(`${dir}: no file for ${b}`); continue; }
    for (const ch of JSON.parse(read(f)).chapters) for (const v of ch.verses) put(out, b, +ch.chapter, +v.verse, v.text);
  }
  return out;
}

/** eBible corpus: one verse per line, in the order of vref.txt. */
export function vref(file, dir) {
  const refs = read(path.join(dir, 'metadata/vref.txt')).split('\n');
  const out = {};
  let last = null, more = 0;
  read(file).split('\n').forEach((text, i) => {
    const m = refs[i]?.match(/^(\w{3}) (\d+):(\d+)$/);
    if (!m || !text || !KNOWN.has(m[1])) return;
    if (text === '<range>') {
      if (!last || last[0] !== m[1] || last[1] !== +m[2]) return;
      const [b, c, v] = last;
      out[b][c][v] = joined(++more) + out[b][c][v].replace(/^\u0004\d+\u0004/, '');
    } else { put(out, m[1], +m[2], +m[3], text); last = [m[1], +m[2], +m[3]]; more = 0; }
  });
  return out;
}

/** One JSON file per chapter, in folders named after the books. */
export function chapters(dir) {
  const out = {};
  const folders = PROTESTANT.map((id) => (id === 'SNG' ? 'songofsongs' : BOOKS.find((b) => b.id === id).name.toLowerCase().replace(/ /g, '')));
  PROTESTANT.forEach((b, i) => {
    let at = path.join(dir, 'books', folders[i], 'chapters');
    if (b === 'SNG' && !fs.existsSync(at)) at = at.replace('songofsongs', 'songofsolomon');
    if (!fs.existsSync(at)) return;
    for (const f of fs.readdirSync(at)) {
      if (!f.endsWith('.json')) continue;
      const seen = new Set();
      for (const { verse, text } of JSON.parse(read(path.join(at, f))).data) {
        const v = parseInt(verse, 10);
        if (!v || seen.has(`${v}|${text}`)) continue;
        seen.add(`${v}|${text}`);
        put(out, b, parseInt(f, 10), v, text);
      }
    }
  });
  return out;
}

/** Hebrew/continental numbering -> English numbering, from the eBible corpus's eng.vrs ("ENGLISH = ORIGINAL"). */
export function loadNumbering(dir) {
  const map = new Map();
  for (const line of read(path.join(dir, 'metadata/eng.vrs')).split('\n')) {
    const m = line.match(/^(\w{3}) (\d+):(\d+)(?:-(\d+))? = (\w{3}) (\d+):(\d+)(?:-(\d+))?\s*$/);
    if (!m) continue;
    const [, b, c, v1, v2, ob, oc, o1, o2] = m;
    const n = +(v2 ?? v1) - +v1, on = +(o2 ?? o1) - +o1;
    for (let i = 0; i <= Math.max(n, on); i++) map.set(`${ob} ${oc}:${+o1 + i}`, [b, +c, +v1 + Math.min(i, n)]);
  }
  return map;
}

/** Chapter lengths in Hebrew/continental numbering. */
export function loadGrid(dir) {
  const grid = {};
  for (const [, b, list] of read(path.join(dir, 'metadata/org.vrs')).matchAll(/^(\w{3}) (1:\d+(?: \d+:\d+)*)\s*$/gm)) {
    grid[b] ??= list.split(' ').map((x) => +x.split(':')[1]);
  }
  return grid;
}

/** Re-divides a book into the chapters of `grid` when it has the same number of verses but breaks chapters elsewhere. */
export function rechunk(text, grid) {
  const out = {};
  for (const b of Object.keys(text)) {
    const cs = Object.keys(text[b]).map(Number).sort((x, y) => x - y);
    const flat = cs.flatMap((c) => Object.keys(text[b][c]).map(Number).sort((x, y) => x - y).map((v) => text[b][c][v]));
    const want = grid[b];
    const differs = want?.some((n, i) => Object.keys(text[b][i + 1] ?? {}).length !== n);
    if (!differs || flat.length !== want.reduce((n, x) => n + x, 0)) { out[b] = text[b]; continue; }
    let at = 0;
    out[b] = Object.fromEntries(want.map((n, i) => [i + 1, Object.fromEntries(Array.from({ length: n }, (_, v) => [v + 1, flat[at++]]))]));
  }
  return out;
}

export function toEnglish(text, map) {
  const out = {};
  for (const b of Object.keys(text)) for (const c of Object.keys(text[b]).map(Number)) for (const v of Object.keys(text[b][c]).map(Number)) {
    const [eb, ec, ev] = map.get(`${b} ${c}:${v}`) ?? [b, c, v];
    put(out, eb, ec, ev, text[b][c][v]);
  }
  return out;
}

/** Fits a text to the verse grid of a reference translation, so verses line up when comparing. Returns c[chapter][verse] arrays. */
export function onGrid(text, grid, report) {
  const out = {};
  for (const [b, lens] of Object.entries(grid)) {
    if (!text[b]) continue;
    out[b] = lens.map((len, ci) => {
      const ch = text[b][ci + 1] ?? {};
      const vs = Array.from({ length: len }, (_, i) => (ch[i + 1] ?? '').trim());
      if (ch[0]) vs[0] = `${ch[0]} ${vs[0]}`;                       // a psalm title that has its own number in the source
      for (const v of Object.keys(ch).map(Number)) {
        if (v > len) { vs[len - 1] += ` ${ch[v]}`; report?.(`${b} ${ci + 1}:${v} joined to verse ${len}`); }
      }
      vs.forEach((t, i) => { if (!t) report?.(`${b} ${ci + 1}:${i + 1} empty`); });
      return vs;
    });
  }
  return out;
}
