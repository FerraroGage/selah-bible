// Takes out what a digital copy added around the words of a Bible: note marks, stray numbers, formatting codes and broken letters.
// The words themselves stay as they are. Each entry says what that copy has.

/** Runs the replacements one after another. */
const sub = (...pairs) => (s) => pairs.reduce((t, [a, b]) => t.replace(a, b), s);
const oldNumbers = [/\s*[([]\D{0,2}\d+[:.]\d+[)\]]\s*/g, ' ']; // "(13:1)", "[20:43]", "(H5:20)": the verse's number in another numbering
const suppliedSquare = [/\[([^\][]*)\]/g, '_$1_']; // supplied words, shown in italics by the app
const danda = [/৷/g, '।'];
/** T4T writes "◄first wording/second wording►" and marks figures of speech with codes for translators, like [MET]. */
const t4t = (s) => {
  let t = s.replace(/\s*\[[A-Z]{2,4}(?:\s*[,/;]\s*[A-Z]{2,4})*\]/g, '').replace(/</g, '◄').replace(/>/g, '►');
  for (let i = 0; i < 3; i++) t = t.replace(/◄([^◄►]*)►/g, (_, x) => {
    const [first, ...more] = x.split('/').map((y) => y.trim());
    return more.length ? `${first} (or, ${more.join('; or, ')})` : first;
  });
  return t.replace(/[◄►]/g, '').replace(/\{([^}]*)\}/g, '(or, $1)').replace(/[{}]/g, '').replace(/\)(?=[\p{L}“‘])/gu, ') ');
};

const POLISH = {
  KJVA: sub([/^…$/, '']),
  T4T: t4t,
  LXXE: sub([/\s\*(?=\s)/g, '']),
  WYC: sub([/`/g, '']), // opens a gloss, never closed
  AKJV: sub([/¶/g, '']), RV1865: sub([/¶/g, '']),
  BES: sub([/\u200b/g, '']), MG1865: sub([/\u200b/g, ''], [/―\s*/g, '— '], [/\*/g, '']),
  PDDPT: sub([/\[\[|\]\]/g, '']),
  CRAM: sub([/\*{3}[^*]*\*{3}/g, ''], [/<[^>]*>/g, ''], [/\(\* /g, '('], [/[{}]/g, '']),
  DBYF: sub([/[*✶✝]\s*/g, ''], suppliedSquare),
  ELB: sub(oldNumbers), DKL: sub(oldNumbers), DKC: sub(oldNumbers),
  MENG: sub([/\s*###.*$/s, '']),
  RIV: sub([/\x85/g, '…']),
  BUNGO: sub([/\\/g, ''], [/\]\([ぁ-ん]+\)\}/g, ''], [/[／○]/g, '']),
  IRVBEN: sub(danda), IRVASM: sub(danda), IRVODI: sub([/\|/g, '।']),
  IRVGUJ: sub([/\[\[/g, '['], [/\]\]/g, ']']),
  IRVMAR: sub([/\u0090/g, ''], [/(\d), (?=\d{3}\b)/g, '$1,']), IRVTAM: sub([/ஒரு தாலந்து\/ 35 கிலோ\./g, 'ஒரு தாலந்து.']),
  UCV: sub([/\u200e/g, ' ']),
  TULB: sub([/[\0-\x08\x80-\x9f]/g, ''], [/ni isa sa kanila">/g, 'ni isa sa kanila."'], [/\s\*$/, '']),
  ILOULB: sub([/\s\*$/, ''], [/`/g, "'"]), CEBULB: sub([/_/g, ''], [/`/g, '']),
  KULISH: sub([/\*/g, ''], [/_/g, ' '], [/(?<![\p{L}])([БГДЖКЛМНПРСТФХЦЧШЩ]) (?=[а-яіїє]{3})/gu, '$1']),
  CANIS: sub(oldNumbers, [/(?<=[\p{L}!?.,])\d+/gu, '']),
  SV1917: sub([/<\/?b>/g, ''], [/ ovanifrån; jfr v\. 31\.$/, ''], [/ 22:20\.$/, ''], [/;? på denna namnets betydelse hänsyftas också i v\. 20\.$/, '']),
  KAROLI: sub([/&/g, '\n'], [/(?<=Izráel!|mint)\]/g, ''], [/@/g, ''], suppliedSquare, [/[[\]]/g, ''], [/õ/g, 'ő'], [/Õ/g, 'Ő'], [/û/g, 'ű'], [/Û/g, 'Ű']),
  BKR: sub([/\{([^}]*)\}/g, '_$1_']),
  OBBR: sub([/\*/g, ''], [/\s*\/\/\s*/g, '\n'], [/\n?but we need 1 line!!\n?/g, '\n'], [/^\[1\.31—2\.1\]\s*/, ''], [/^-11 /, ''], [/ vatu 0,/, ' vatu,']),
  NENO: sub([/\/\//g, '']),
  HEBM: sub([/\s*#THE UNBOUND BIBLE.*$/s, ''], [/\[\([^)]*\d\) ([^\]]*)\]/, '$1']),
  NB1930: sub([/\s*\/?\s*<\*[^>]*>/g, ''], [/\*/g, ''], [/Ã¦/g, 'æ'], [/Ã¸/g, 'ø'], [/[<>]/g, '']),
  LEVNB: sub([/(dedup)?\$1/g, ''], [/`/g, '’']),
  PR1938: sub([/\s*Valitse luku[\d\s]*Sivusto päivitetty.*$/s, ''], [/\s*\{\d+:\d+\}\s*/g, ' '], [/\(\/:\d+\)\s*/g, ''], [/<FO>/g, ''], [/^\[\]$/, ''], [/<Fo>/g, ''], [/\s\d+:$/, ''], [/ \d+N\d+\. \d+\. /g, ' '], [/(?<=sotajoukkoja\.) 9 (?=Ja linna)/, ' ']),
  BIB1776: sub([/\s*\(H?\s?\d+(:\d+)?\)\s*/g, ' '], [/ (?:Hebr\. |Ps\. |2 Aika K\. )?\d+: ?\d+(?:, etc)?\.$/, ''], [/ 5:28 (?=ja kuin Akior)/, ' '], [/! 0, jospa/, '! O, jospa'], [/ ?§/g, ''], [/päin&/g, 'päin'], [/\s\*(?=\s)/g, ''], [/´/g, '’'], [/^\[\]$/, '']),
  CHRAS: sub([/^1\s*(?=\{)/, ''], oldNumbers, [/[{}§]/g, '']),
  GLUCK: sub([/^\d+[.,]\s*/, ''], [/\*/g, ''], [/(?<=vadonim\.) 2\./, '']),
  ESPER: sub([/\ufffd/g, '’'], [/\*/g, '']),
  WLC: sub([/[\d\s]+$/, '']),
  CSL: sub([/\|$/, '.'], [/\|/g, ','], [/ \d+(?= )/g, '']),
};

/** Reads one translation ({ book: { chapter: { verse: text } } }) and cleans it in place. */
export function polish(id, t) {
  const f = POLISH[id];
  for (const b in t) for (const c in t[b]) {
    const ch = t[b][c];
    for (const v of Object.keys(ch).map(Number).sort((x, y) => x - y)) {
      if (f) ch[v] = f(ch[v]);
      // a bracket that opens the next verse
      if (/\s*\[$/.test(ch[v])) { ch[v] = ch[v].replace(/\s*\[$/, ''); if (ch[v + 1]) ch[v + 1] = `[${ch[v + 1]}`; }
    }
  }
  if (id === 'BIB1776') t.BAR[3] = { 1: t.BAR[3][1] }; // the copy repeats this verse in place of the other 36
  if (id === 'PESH') { // two verses run together
    const m = t.MRK[9][49].split(/\s50\s/);
    [t.MRK[9][49], t.MRK[9][50]] = m;
  }
  if (id === 'HEBM') for (const b in t) for (const c in t[b]) for (const v in t[b][c]) {
    // "]73-63[" (36-37 written backwards): the first verse holds both
    const m = t[b][c][v].match(/^\](\d+)-(\d+)\[([\s\S]*)$/);
    if (!m) continue;
    const [last, first] = [m[1], m[2]].map((n) => +[...n].reverse().join(''));
    if (+v === first) t[b][c][v] = `\u0004${last - first}\u0004${m[3]}`; else delete t[b][c][v];
  }
  if (id === 'SV1917') for (const at of ['MAT 17:21', 'MAT 18:11', 'MAT 21:44', 'MAT 23:14', 'MRK 7:16', 'MRK 9:44', 'MRK 9:46', 'MRK 11:26', 'MRK 15:28', 'JHN 5:4', 'ACT 8:37', 'NEH 7:68']) {
    // it leaves this verse out, and the copy gave its number to the next one
    const [b, c, v] = at.split(/[ :]/), ch = t[b][c];
    if (ch[v] && !ch[+v + 1]) { ch[+v + 1] = ch[v]; delete ch[v]; }
  }
  if (id === 'KULISH' || id === 'UCV') for (const b in t) for (const c in t[b]) for (const v in t[b][c]) {
    // some verses are printed with the one before, without saying so
    const ch = t[b][c];
    if (ch[v] && !/^\u0004/.test(ch[v]) && !ch[+v + 1]) ch[v] = `\u00041\u0004${ch[v]}`;
  }
  // a copy can say verses that are printed as one several times over, once for each number
  for (const b in t) for (const c in t[b]) {
    const ch = t[b][c];
    for (const v of Object.keys(ch).map(Number).sort((x, y) => x - y)) {
      let n = 0;
      while (ch[v]?.length > 40 && ch[v + n + 1] === ch[v]) delete ch[v + ++n];
      if (n) ch[v] = `\u0004${n}\u0004${ch[v]}`;
    }
  }
  return t;
}
