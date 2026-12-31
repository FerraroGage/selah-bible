// The Bibles added in 0.5.0: where each text comes from and how it is cleaned up.
import fs from 'node:fs';
import path from 'node:path';
import * as S from './sources.mjs';
import { BOOKS } from './canon.mjs';
import { move } from './new-translations.mjs';

/** Book names in the scrollmapper files that differ from the ones in canon.mjs. */
const ALSO = { 'I Esdras': '1ES', 'II Esdras': '2ES', 'Additions to Esther': 'ESG', 'Esther (Greek)': 'ESG', 'Prayer of Azariah': 'S3Y', Susanna: 'SUS',
  'Bel and the Dragon': 'BEL', 'Prayer of Manasses': 'MAN', 'Epistle of Jeremiah': 'LJE', 'III Maccabees': '3MA', 'IV Maccabees': '4MA' };
const shift = (ch, from, to, by, into = ch) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`${ch}:${from + i}`, `${into}:${from + i + by}`]));
// Kulish starts Leviticus 6 seven verses later than English Bibles do.
const KULISH = { ...shift('LEV 5', 20, 26, -19, 'LEV 6'), 'LEV 5:27': 'LEV 6:7', ...shift('LEV 6', 1, 22, 7) };
const bare = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}]/gu, '');

/** Fills the verses that the eBible corpus leaves out (the ones Hebrew Bibles number differently) from another copy of the same translation. */
function fillFrom(main, file, theirs = S.beblia(file)) {
  const out = structuredClone(main);
  let filled = 0, same = 0, both = 0;
  for (const b in main) {
    for (const c in theirs[b]) for (const v in theirs[b][c]) if (main[b][c]?.[v]) { both++; same += bare(main[b][c][v]).slice(0, 40) === bare(theirs[b][c][v]).slice(0, 40) ? 1 : 0; }
    for (const c in theirs[b]) for (const v in theirs[b][c]) if (!out[b][c]?.[v] && theirs[b][c][v]) { (out[b][c] ??= {})[v] = theirs[b][c][v]; filled++; }
  }
  if (!filled) throw new Error(`${file}: nothing filled`);
  if (same / both < 0.7) console.warn(`${file}: an older printing; ${Math.round((same / both) * 100)}% of the verses begin the same`);
  return out;
}

/** Moves the parts of Daniel and Esther that only Greek and Latin Bibles have into books of their own, and gives Daniel 3 and 4 their English numbers. */
function additions(t) {
  const out = structuredClone(t), put = (b, c, v, x) => { if (x) ((out[b] ??= {})[c] ??= {})[v] = x; };
  if (t.DAN?.[3]?.[60]) {
    for (let v = 24; v <= 100; v++) delete out.DAN[3][v];
    for (let v = 24; v <= 90; v++) put('S3Y', 1, v - 23, t.DAN[3][v]);
    for (let v = 91; v <= 97; v++) put('DAN', 3, v - 67, t.DAN[3][v]);
    if (t.DAN[3][100] && !t.DAN[4][36]) {
      out.DAN[4] = {};
      for (let v = 98; v <= 100; v++) put('DAN', 4, v - 97, t.DAN[3][v]);
      for (const v in t.DAN[4]) put('DAN', 4, +v + 3, t.DAN[4][v]);
    }
  }
  if (t.DAN?.[13]) { out.SUS = { 1: t.DAN[13] }; delete out.DAN[13]; }
  if (t.DAN?.[14]) { out.BEL = { 1: t.DAN[14] }; delete out.DAN[14]; }
  for (const c in t.EST ?? {}) for (const v in t.EST[c]) if (+c > 10 || (+c === 10 && +v > 3)) { put('ESG', c, v, t.EST[c][v]); delete out.EST[c][v]; }
  for (const c in out.EST ?? {}) if (+c > 10) delete out.EST[c];
  return out;
}

export function loadMore(src, { mixed: hebrewToEnglish, settle, inStep }) {
  const mixed = (t) => inStep(settle(hebrewToEnglish(settle(t))));
  const at = (...p) => path.join(src, ...p);
  const eb = (f) => S.vref(at('ebible/corpus', `${f}.txt`), at('ebible'));
  const whole = (f, other) => fillFrom(eb(f), at('Holy-Bible-XML-Format', `${other}Bible.xml`));
  const biblica = (repo) => S.usfm(at(`aq-${repo}`, fs.readdirSync(at(`aq-${repo}`)).find((x) => fs.existsSync(at(`aq-${repo}`, x, 'usfm'))), 'usfm'));
  const usfx = (f) => S.usfx(at('open-bibles', `${f}.usfx.xml`));
  const irv = (l) => S.usfm(at(`fbi-${l}`, 'usfm'));
  const beblia = (f) => S.beblia(at('Holy-Bible-XML-Format', `${f}Bible.xml`));
  const osis = (f) => S.osis(at('open-bibles', `${f}.osis.xml`));
  const newTestament = (t) => Object.fromEntries(Object.entries(t).filter(([b]) => BOOKS.find((x) => x.id === b).t === 'NT'));
  const door43 = (repo) => S.usfm(at(repo, 'USFM'));
  const sm = (f) => {
    const out = {};
    for (const b of JSON.parse(fs.readFileSync(at('bible_databases/formats/json', `${f}.json`), 'utf8')).books) {
      const id = ALSO[b.name] ?? BOOKS.find((x) => x.src === b.name)?.id;
      if (!id) continue;
      for (const c of b.chapters) for (const v of c.verses) if (v.text?.trim()) ((out[id] ??= {})[c.chapter] ??= {})[v.verse] = v.text;
    }
    return out;
  };
  // The corpus copy has the usual psalm numbers but lacks Daniel and the parts that Hebrew Bibles number differently; the other copy numbers the psalms like the Vulgate.
  const canisius = () => {
    const main = eb('nld-nld1939'), other = settle(additions(beblia('Dutch1939'))), out = fillFrom(main, null, { ...other, PSA: {} });
    for (const b of ['DAN', 'S3Y', 'SUS', 'BEL', 'ESG']) out[b] = other[b];
    out.BAR[6] = sm('NlCanisius1939').BAR[6]; // the Letter of Jeremiah
    return out;
  };
  // Greek Bibles keep Nehemiah in the same book as Ezra, as chapters 11 to 23.
  const splitEzra = (t) => {
    const EZR = {}, NEH = {};
    for (const c in t.EZR) if (+c > 10) NEH[c - 10] = t.EZR[c]; else EZR[c] = t.EZR[c];
    return { ...t, EZR, NEH };
  };
  const brenton = () => splitEzra(S.usfm(at('modern-brenton-septuagint/data/source/usfm')));
  const GREEK = { '1Esd': '1ES', PrMan: 'MAN', Wis: 'WIS', Sir: 'SIR', EpJer: 'LJE', Sus: 'SUS', Bel: 'BEL', Dan: 'DAG', Esth: 'ESG', Ezra: 'EZR', '3Macc': '3MA', '4Macc': '4MA', '1Macc': '1MA', '2Macc': '2MA', Ps: 'PSA', Song: 'SNG', Ezek: 'EZK', Obad: 'OBA', Jonah: 'JON' };
  const greekSeptuagint = () => {
    const out = {};
    for (const f of fs.readdirSync(at('septuaginta/data/el'))) {
      const name = f.replace('.json', ''), id = GREEK[name] ?? BOOKS.find((b) => b.abbr.replace(/ /g, '') === name)?.id ?? BOOKS.find((b) => b.name === name)?.id;
      if (!id) continue;
      for (const c of JSON.parse(fs.readFileSync(at('septuaginta/data/el', f), 'utf8')).chapters) for (const v of c.verses) {
        const ch = ((out[id] ??= {})[c.n] ??= {}), text = [v.d === true ? '' : v.d, v.t].filter(Boolean).join(' ');
        ch[v.n] = ch[v.n] ? `${ch[v.n]} ${text}` : text;
      }
    }
    for (const t of [out]) if (t.PSA[151]) { t.PS2 = { 1: t.PSA[151] }; delete t.PSA[151]; }
    return splitEzra(out);
  };
  return {
    // English
    AKJV: () => sm('AKJV'), UKJV: () => sm('UKJV'), ACV: () => sm('ACV'), KJVA: () => sm('KJVA'), T4T: () => mixed(eb('eng-eng_t4t')), 
    TNT: () => eb('eng-engtnt'), TCENT: () => eb('eng-engtcent'), TCNT: () => sm('Twenty'), OEB: () => newTestament(sm('OEB')), WYC: () => sm('Wycliffe'),
    // The first languages
    WLC: () => mixed(sm('WLC')), LXX: () => greekSeptuagint(), LXXE: () => brenton(), WEBBE: () => move(S.usfm(at('ENG-B-WEBBE2020-pd-Johnson/PSFM')), { 'ROM 14:24': 'ROM 16:25', 'ROM 14:25': 'ROM 16:26', 'ROM 14:26': 'ROM 16:27' }), BYZ: () => eb('grc-grcbyz'), SBLG: () => biblica('SBLGNT'), PESH: () => sm('Peshitta'), CSL: () => sm('CSlElizabeth'),
    // More Bibles in languages Selah already had
    CCB: () => biblica('BiblicaOpenChineseContemporary2023Simplified'), CCBT: () => biblica('BiblicaOpenChineseContemporary2023Traditional'),
    HIRV: () => biblica('IndianRevisedVersion'), HCV: () => biblica('OpenHindiContemporaryVersion'),
    BES: () => usfx('spa-bes'), PDDPT: () => usfx('spa-pddpt'), RV1865: () => sm('SpaRV1865'), NAV: () => biblica('BiblicaOpenNewArabicVersion2012'),
    CRAM: () => mixed(additions(sm('FreCrampon'))), DBYF: () => mixed(sm('FreJND')), ONBV: () => usfx('por-onbv'),
    ELB: () => sm('GerElb1905'), MENG: () => mixed(sm('GerMenge')), SCH: () => mixed(sm('GerSch')), VCB: () => biblica('BiblicaOpenVietnameseContemporaryBible2015'),
    TULB: () => door43('FIL-B-ULB2019-cc'), DIO: () => mixed(beblia('Italian1649')), PSZ: () => eb('pol-polsz'), CANIS: () => canisius(),
    // New languages
    IRVBEN: () => irv('Bengali'), INDNT: () => biblica('BiblicaOpenIndonesianContemporaryNewTestament2025'), UCV: () => S.beblia(at('Holy-Bible-XML-Format/UrduUCVBible.xml')), IRVURD: () => irv('Urdu_Devanagari'), BUNGO: () => sm('JapBungo'),
    IRVMAR: () => irv('Marathi'), IRVTEL: () => irv('Telugu'), OHCB: () => biblica('BiblicaOpenHausaContemporaryBible2020'), NENO: () => biblica('OpenKiswahiliContemporaryVersion'),
    IRVTAM: () => irv('Tamil'), PCB: () => biblica('BiblicaOpenPersianContemporaryBible2022'), IRVPUN: () => irv('Punjabi'), IRVGUJ: () => irv('Gujarati'),
    IRVKAN: () => irv('Kannada'), YCB: () => whole('yor-yor', 'Yoruba2014'), IGCB: () => biblica('BiblicaOpenIgboContemporaryBible2020'), JUDSON: () => fillFrom(sm('BurJudson'), at('Holy-Bible-XML-Format/BurmeseBible.xml')),
    OLIN: () => mixed(eb('lin-lin')), IRVMAL: () => irv('Malayalam'), IRVODI: () => irv('Odiya'), NNCV: () => biblica('BiblicaOpenNepaliContemporaryVersion'),
    CEBULB: () => door43('CEB-B-ULB2019-CC-PSFM'), IRVASM: () => irv('Assamese'), CCL: () => whole('nya-nya', 'Chewa2016'),
    BDSC: () => whole('sna-sna', 'ShonaBDSC'), BSA: () => whole('hat-hatbsa', 'HaitianBSA'), KULISH: () => mixed(move(beblia('Ukrainian1905'), KULISH)),
    RCCV: () => usfx('ron-rccv'), DKC: () => mixed(beblia('Serbian')), DKL: () => mixed(beblia('SerbianLatin')),
    KAROLI: () => mixed(osis('hun-karoli')), EIV: () => eb('hun-hun'), BKR: () => sm('CzeBKR'), SNC: () => eb('ces-ceslb'), VAMVAS: () => sm('GreVamvas'),
    SV1917: () => mixed(osis('swe-swedish')), DAN: () => mixed(osis('dan-danish')), NB1930: () => mixed(osis('nor-norwegian')), LEVNB: () => eb('nob-noblb'),
    PR1938: () => sm('FinPR'), BIB1776: () => sm('FinBiblia'), HEBM: () => sm('HebModern'), MG1865: () => mixed(sm('Mg1865')),
    KSS: () => whole('ckb-ckb', 'Kurdish'), OLCB: () => whole('lug-lug', 'LugandaEEEE'), KGNK: () => whole('kik-kik', 'Kikuyu2013'), ONLT: () => whole('luo-luo', 'Luo2020'),
    OAL: () => whole('ewe-ewe', 'Ewe2020'), AKNA: () => whole('twi-twi', 'TwiAkuapem'), ILOULB: () => door43('ILO-B-ULB2019-cc-PSFM'),
    CHRAS: () => sm('SloChraska'), GLUCK: () => sm('LvGluck8'), ISLNT: () => newTestament(eb('isl-isl')), OBBR: () => biblica('OpenBislamaBibleRevised'), ESPER: () => sm('Esperanto'),
  };
}
