// The translations added in 0.3.0: where each text comes from and how it is cleaned up.
import path from 'node:path';
import * as S from './sources.mjs';

const each = (t, f) => Object.fromEntries(Object.entries(t).map(([b, cs]) => [b, Object.fromEntries(Object.entries(cs).map(([c, vs]) =>
  [c, Object.fromEntries(Object.entries(vs).map(([v, x]) => [v, f(x, `${b} ${c}:${v}`)]))]))]));
const supplied = (s) => s.replace(/\[([^\][]*)\]/g, '_$1_').replace(/[[\]]/g, '');   // [added words] -> italics
const unbracket = (s) => s.replace(/[[\]]/g, '');

// Two verses are cut short in the copy we use; these are the full verses from ebible.org/engfbv/ZEC01.htm.
const FBV_FIXES = {
  'ZEC 1:19': '“What are these?” I asked the angel I was talking to. “These are the horns that scattered Judah, Israel, and Jerusalem,” he replied.',
  'ZEC 1:21': '“What are these men coming to do?” I asked. The angel replied, “The four horns—these nations—scattered Judah, humbling the people so that they could not lift up their heads. These craftsmen have to come to terrify these nations, and to destroy them—those who used their power against the land of Judah, scattering the people.”',
};

/** Fills verses that `main` lacks from `other` (the eBible corpus leaves out verses that Hebrew Bibles number differently). */
const fill = (main, other) => {
  const out = structuredClone(main);
  for (const b in other) for (const c in other[b]) for (const v in other[b][c]) ((out[b] ??= {})[c] ??= {})[v] ??= other[b][c][v];
  return out;
};

/** The Statenvertaling copy tucks verses that English Bibles number differently into the verse before: "[ (Psalms 51:20) … ]". */
const unfold = (t) => {
  const out = {};
  for (const b in t) for (const c in t[b]) for (const v in t[b][c]) {
    const parts = t[b][c][v].split(/\[ \((?:\w+ )+(\d+):(\d+)\)/);
    const save = (cc, vv, x) => { ((out[b] ??= {})[cc] ??= {})[vv] = x.replace(/\s\]\s*$/, '').trim(); };
    save(c, v, parts[0]);
    for (let i = 1; i < parts.length; i += 3) save(parts[i], parts[i + 1], parts[i + 2]);
  }
  return out;
};

/** Some copies number most chapters like English Bibles and the rest like Hebrew ones (or the other way round). Converts only the ones that need it. */
const sortOut = (t, english, hebrew, map) => {
  const out = {}, add = (b, c, vs) => { const ch = ((out[b] ??= {})[c] ??= {}); for (const v in vs) ch[v] = ch[v] ? `${ch[v]} ${vs[v]}` : vs[v]; };
  for (const b in t) for (const c in t[b]) {
    const n = Math.max(...Object.keys(t[b][c]).map(Number)), en = english[b][c - 1];
    if (n !== en && n === hebrew[b][c - 1]) {
      const moved = S.toEnglish({ [b]: { [c]: t[b][c] } }, map);
      for (const mb in moved) for (const mc in moved[mb]) add(mb, mc, moved[mb][mc]);
    } else if (b === 'PSA' && n === en + 1) {   // the title takes up verse 1
      add(b, c, Object.fromEntries(Object.entries(t[b][c]).map(([v, x]) => [v - 1, x])));
    } else add(b, c, t[b][c]);
  }
  return out;
};

const without = (t, ref) => { const [b, c, v] = ref.split(/[ :]/); delete t[b][c][v]; return t; };

/** Puts verses that a source keeps elsewhere where English Bibles have them: { 'ROM 14:24': 'ROM 16:25' }. */
const move = (t, moves) => {
  const out = structuredClone(t), at = (r) => r.split(/[ :]/);
  for (const from of Object.keys(moves)) { const [b, c, v] = at(from); delete out[b][c][v]; }
  for (const [from, to] of Object.entries(moves).sort(([x], [y]) => x.localeCompare(y, 'en', { numeric: true }))) {
    const [b, c, v] = at(from), [tb, tc, tv] = at(to), ch = (out[tb][tc] ??= {});
    if (t[b][c][v] === undefined) throw new Error(`nothing to move at ${from}`);
    ch[tv] = ch[tv] ? `${ch[tv]} ${t[b][c][v]}` : t[b][c][v];
  }
  return out;
};
const shift = (ch, from, to, by) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`${ch}:${from + i}`, `${ch}:${from + i + by}`]));
// The Synodal Bible prints the Greek additions to Daniel 3 as verses 24 to 90.
const SYNODAL = Object.fromEntries(Array.from({ length: 77 }, (_, i) => [`DAN 3:${i + 24}`, i < 67 ? 'DAN 3:23' : i < 74 ? `DAN 3:${i - 43}` : `DAN 4:${i - 73}`]));
SYNODAL['ISA 63:20'] = 'ISA 64:1';
Object.assign(SYNODAL, { 'SNG 1:17': 'SNG 1:17' }, shift('SNG 1', 1, 16, 1));
// This copy also runs the closing praise of Romans (14:24-26) on into chapters 15 and 16, and keeps two proverbs English Bibles don't have.
Object.assign(SYNODAL, { 'ROM 15:1': 'ROM 16:25', 'ROM 15:2': 'ROM 16:26', 'ROM 15:3': 'ROM 16:27', 'ROM 16:1': 'ROM 15:31', 'ROM 16:2': 'ROM 15:32', 'ROM 16:3': 'ROM 15:33' },
  shift('ROM 15', 4, 33, -3), shift('ROM 16', 4, 27, -3), shift('PRO 13', 14, 26, -1), shift('PRO 18', 8, 25, -1));
const CUV = { '1CH 21:31': '1CH 22:1', ...shift('1CH 22', 1, 18, 1) };
const STATEN = { 'EXO 5:24': 'EXO 6:1', ...shift('EXO 6', 1, 29, 1), 'HOS 1:12': 'HOS 2:1', ...shift('HOS 2', 1, 22, 1), 'NEH 8:1': 'NEH 7:73', ...shift('NEH 8', 2, 19, -1) };
const ACTS_24 = shift('ACT 24', 7, 25, 1);   // the WMB copy closes the gap where Acts 24:7 is left out, and prints its last verse twice
const DOXOLOGY = { 'ROM 14:24': 'ROM 16:25', 'ROM 14:25': 'ROM 16:26', 'ROM 14:26': 'ROM 16:27' };

/** Segond divides these chapters elsewhere, and this copy has one verse number broken in two ("11" and "5" for 115). */
const segond = (t, english) => {
  const out = structuredClone(t);
  const [v11, v115] = t.PSA[119][11].split(/\n5(?=É)/);
  out.PSA[119][11] = v11; out.PSA[119][115] = v115;
  for (const [b, from, to] of [['JOB', 38, 41], ['ECC', 11, 12]]) {
    const part = {};
    for (let c = from; c <= to; c++) { part[c] = t[b][c]; delete out[b][c]; }
    const want = english[b].map((n, i) => (i + 1 >= from && i + 1 <= to ? n : 0));
    const fixed = S.rechunk({ [b]: part }, { [b]: want })[b];
    for (let c = from; c <= to; c++) out[b][c] = fixed[c];
  }
  return out;
};

const chineseNotes = (s) => s.replace(/〔[^〕]*〕/g, '').replace(/（有古卷[^（）]*）/g, '').trim() || s;

export function loadNew(src, grid) {
  const at = (...p) => path.join(src, ...p);
  const eb = (f) => S.vref(at('ebible/corpus', f), at('ebible'));
  const numbering = S.loadNumbering(at('ebible'));
  const hebrew = S.loadGrid(at('ebible'));
  const english = (t) => S.toEnglish(t, numbering);
  const mixed = (t) => sortOut(t, grid, hebrew, numbering);
  const ob = (f) => at('open-bibles', f);
  const chapters = (id) => S.chapters(at('bible-api/bibles', id));
  return {
    RV: () => each(english(eb('eng-eng_rv.txt')), (s) => unbracket(s).replace('go1d', 'gold')),
    DBY: () => each(S.zefania(ob('eng-darby.zefania.xml')), (s) => supplied(s).replace(/[*{}]/g, '')),
    LSV: () => each(chapters('en-lsv'), (s) => supplied(s).replace(/\s*\|\|\s*/g, '\n')),
    FBV: () => each(fill(eb('eng-engfbv.txt'), chapters('en-fbv')), (s, ref) => FBV_FIXES[ref] && s.length < FBV_FIXES[ref].length ? FBV_FIXES[ref] : s),
    WMB: () => each(move(without(fill(S.bookFiles(at('Bible-wmb')), eb('eng-engwmb.txt')), 'ACT 24:26'), { ...DOXOLOGY, ...ACTS_24 }), (s) => unbracket(s).replace(/`/g, '’')),
    ULB: () => S.usfm(at('ENG-B-ULB2019-cc-PSFM/PSFM')),
    LEB: () => each(S.usfm(at('ENG-B-LEB2012-cc-USFM')), (s) => s.replace(/[⌞⌟⸤⸥*]/g, '').replace(/〚/g, '[').replace(/〛/g, ']')),
    JPS: () => each(chapters('en-ojps'), (s) => s.replace(/\(\d+-\d+\)\s*/g, '')),
    VBL: () => S.usfx(ob('spa-vbl.usfx.xml')),
    BLIVRE: () => S.usfx(ob('por-blivre.usfx.xml')),
    LSG: () => each(mixed(segond(S.usfm(at('FRA-B-LSG1910-PD-UBS/p.sfm')), grid)), unbracket),
    LUT: () => each(mixed(S.osis(ob('deu-luther1912.osis.xml'))), unbracket),
    RIV: () => each(S.osis(ob('ita-riveduta.osis.xml')), (s) => s.replace(/\u0092/g, '’').replace(/}/g, '').replace(/\(H[\d:-]+\)\s*/g, '')),
    SV: () => mixed(S.rechunk(move(unfold(S.zefania(ob('dut-statenvertaling.zefania.xml'))), STATEN), { JOB: hebrew.JOB })),
    BG: () => each(mixed(S.osis(ob('pol-gdanska.osis.xml'))), (s) => s.replace(/\b\d+\.\d+\s+/g, '').replace(/^"?>/, '').replace(/_/g, ' ').replace(/Gałą˙/g, 'gałąź')),
    SYN: () => each(move(mixed(move(S.zefania(ob('rus-synodal.zefania.xml')), { '1SA 21:16': '1SA 21:15' })), SYNODAL), (s) => s.replace(/\(\d+:\d+\)\s*/g, '').replace(/\s*\|\s*/g, ' ').replace(/\[([^\][]{1,60})\]/g, '_$1_')),
    // 〔…〕 and （有古卷…） hold the translators' notes ("or", "the original has", "some copies"). A verse that is only such a note keeps it.
    CUVS: () => each(move(S.usfx(ob('chi-cuv-simp.usfx.xml')), CUV), chineseNotes),
    CUV: () => each(move(S.usfx(ob('chi-cuv.usfx.xml')), CUV), chineseNotes),
    VIE: () => each(S.osis(ob('vie-cadman.osis.xml')), (s) => s.replace(/\(\d+ ?-:?\d+\)\s*/g, '').replace(/₫/g, '.')),
    ADB: () => S.osis(ob('tgl-tagalog.osis.xml')),
    SVD: () => english(eb('arb-arb_vd.txt')),
    HULB: () => each(S.usfm(at('HIN-B-ULB2019-cc-PSFM/USFM')), (s) => unbracket(s).replace(/\*/g, '').replace(/\s*\([^()]*\d+:\d+[^()]*\)/g, '')),
  };
}
