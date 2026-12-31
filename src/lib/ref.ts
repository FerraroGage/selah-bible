// Parsing and formatting of references like "GEN 1:1-2:3; GEN 21:8-21" or "PSA 23".
export interface Span { b: string; c1: number; v1: number; c2: number; v2: number } // v2 = 999 means "to end of chapter"

export function parseRef(ref: string): Span[] {
  return ref.split(';').map((part) => {
    const m = part.trim().match(/^([1-3A-Z][A-Z0-9]{1,2})\s+(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/);
    if (!m) throw new Error(`Bad reference: ${part}`);
    const [, b, c, v, x, y] = m;
    const c1 = +c;
    if (!v) return { b, c1, v1: 1, c2: x ? +x : c1, v2: 999 };
    const v1 = +v;
    if (y) return { b, c1, v1, c2: +x, v2: +y };
    if (x) return { b, c1, v1, c2: c1, v2: +x };
    return { b, c1, v1, c2: c1, v2: v1 };
  });
}

export function formatSpan(sp: Span, bookName: string): string {
  if (sp.v1 === 1 && sp.v2 === 999) return sp.c1 === sp.c2 ? `${bookName} ${sp.c1}` : `${bookName} ${sp.c1}–${sp.c2}`;
  if (sp.c1 !== sp.c2) return `${bookName} ${sp.c1}:${sp.v1}–${sp.c2}:${sp.v2}`;
  if (sp.v1 === sp.v2) return `${bookName} ${sp.c1}:${sp.v1}`;
  return `${bookName} ${sp.c1}:${sp.v1}–${sp.v2}`;
}

export function formatRef(ref: string, nameOf: (id: string) => string): string {
  const spans = parseRef(ref);
  return spans.map((sp, i) => {
    const prev = spans[i - 1];
    if (prev && prev.b === sp.b) return formatSpan(sp, '').trim();
    return formatSpan(sp, nameOf(sp.b));
  }).join('; ');
}

/** Yields [chapter, verse] pairs (1-based) for a span, given chapter lengths. */
export function* versesIn(sp: Span, chapterLen: (c: number) => number): Generator<[number, number]> {
  for (let c = sp.c1; c <= sp.c2; c++) {
    const len = chapterLen(c);
    const from = c === sp.c1 ? sp.v1 : 1;
    const to = c === sp.c2 ? Math.min(sp.v2, len) : len;
    for (let v = from; v <= to; v++) yield [c, v];
  }
}

/** Parses what a person types, e.g. "john 3:16", "1 cor 13", "ps 23:1-4". Returns an app reference or null. */
export function parseHuman(input: string, books: { id: string; name: string; abbr: string }[]): string | null {
  const m = input.trim().toLowerCase().replace(/\s+/g, ' ').match(/^((?:[1-3]|i{1,3})?\s?[a-z][a-z .]*?)\.?\s*(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
  if (!m) return null;
  let name = m[1].replace(/^iii\s?/, '3 ').replace(/^ii\s?/, '2 ').replace(/^i\s(?=[a-z])/, '1 ').replace(/\s+/g, ' ').trim();
  name = name.replace(/^([1-3])(?=[a-z])/, '$1 ');
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '');
  const aliases: Record<string, string> = { psalm: 'PSA', ps: 'PSA', pss: 'PSA', song: 'SNG', 'song of solomon': 'SNG', canticles: 'SNG', jn: 'JHN', mt: 'MAT', mk: 'MRK', lk: 'LUK', rev: 'REV', revelations: 'REV', phil: 'PHP', philem: 'PHM', jud: 'JDG', judg: 'JDG' };
  let book = aliases[name] ? books.find((b) => b.id === aliases[name]) : undefined;
  book ??= books.find((b) => norm(b.name) === norm(name) || norm(b.abbr) === norm(name));
  book ??= books.find((b) => norm(b.name).startsWith(norm(name)) && name.length >= 2);
  if (!book) return null;
  const [, , c, v, v2] = m;
  return v ? `${book.id} ${c}:${v}${v2 ? `-${v2}` : ''}` : `${book.id} ${c}`;
}
