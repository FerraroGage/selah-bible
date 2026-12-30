// Draws a verse as a picture to share, in the app's own colours.
export type CardStyle = 'paper' | 'night' | 'accent';
export const CARD_W = 1080, CARD_H = 1350;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, lang: string) {
  const lines: string[] = [];
  let line = '';
  if (lang.startsWith('zh')) { // no spaces to break at: break between characters, but never start a line with a closing mark
    for (const ch of text) {
      if (line && ctx.measureText(line + ch).width > width && !/[，。、；：！？」』）”’]/.test(ch)) { lines.push(line); line = ''; }
      line += ch;
    }
    return line ? [...lines, line] : lines;
  }
  for (const w of text.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > width) { lines.push(line); line = w; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** Returns false when the text is too long to read comfortably on one picture. */
export async function drawCard(canvas: HTMLCanvasElement, text: string, ref: string, style: CardStyle, accent: string, { lang, dir }: { lang: string; dir: 'ltr' | 'rtl' }): Promise<boolean> {
  const [bg, ink, soft, mark] = style === 'paper' ? ['#fbf8f2', '#24211c', '#5e574e', accent] : style === 'night' ? ['#161411', '#e8e1d5', '#b3aa9b', '#d8c9a8'] : [accent, '#fffaf0', '#f3e6d4', '#fffaf0'];
  await Promise.all([document.fonts.load("400 60px 'Source Serif 4 Variable'", text), document.fonts.load("600 34px 'Source Serif 4 Variable'", ref)]).catch(() => {});
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, CARD_W, CARD_H);
  const rtl = dir === 'rtl', x = rtl ? CARD_W - 110 : 110, room = CARD_H - 460;
  let size = 84, lines: string[] = [];
  for (; size >= 34; size -= 2) {
    ctx.font = `400 ${size}px 'Source Serif 4 Variable', Georgia, serif`;
    lines = wrap(ctx, text, CARD_W - 220, lang);
    if (lines.length * size * 1.42 <= room) break;
  }
  if (size < 34) return false;
  const lh = size * 1.42, top = 190 + (room - lines.length * lh) / 2;
  ctx.textAlign = rtl ? 'right' : 'left';
  ctx.fillStyle = mark; ctx.fillRect(rtl ? x - 64 : x, top - 40, 64, 5);
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic';
  ctx.direction = dir;
  lines.forEach((l, i) => ctx.fillText(l, x, top + size + i * lh));
  ctx.direction = 'ltr';
  ctx.fillStyle = soft;
  ctx.font = "600 36px 'Source Serif 4 Variable', Georgia, serif";
  ctx.fillText(ref, x, top + lines.length * lh + 90);
  return true;
}
