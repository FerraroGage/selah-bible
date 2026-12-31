import { Fragment, type ReactNode } from 'react';
import type { PassageVerse } from '../lib/bible.ts';
import { langAttrs, verseKey, verseLabel } from '../lib/bible.ts';
import { useStore } from '../lib/store.ts';

/** Renders _supplied words_ in italics. */
function inline(text: string): ReactNode {
  if (!text.includes('_')) return text;
  return text.split('_').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>));
}

interface Props {
  verses: PassageVerse[];
  tr: string;
  selected?: Set<string>;
  speakingKey?: string | null;
  onVerse?: (key: string, v: PassageVerse) => void;
  layout?: 'paragraph' | 'verse';
  className?: string;
}

export function Scripture({ verses, tr, selected, speakingKey, onVerse, layout: forced, className = '' }: Props) {
  const s = useStore((s) => s);
  const layout = forced ?? s.layout;
  const blocks: { poetry: boolean; verses: PassageVerse[] }[] = [];
  for (const v of verses) {
    const poetry = v.flag === 'q' || v.flag === 's';
    const last = blocks[blocks.length - 1];
    const startsNew = !last || layout === 'verse' || v.flag === 'p' || v.flag === 's' || last.poetry !== poetry || (last.verses.length && last.verses[last.verses.length - 1].c !== v.c);
    if (startsNew) blocks.push({ poetry, verses: [v] });
    else last.verses.push(v);
  }
  let prevC = verses[0]?.c;
  const vn = (v: PassageVerse) => {
    const label = v.c !== prevC ? `${v.c}:${verseLabel(v)}` : verseLabel(v);
    prevC = v.c;
    return label;
  };
  const font = s.font === 'literata' ? '' : ` f-${s.font}`;

  const verseSpan = (v: PassageVerse, content: ReactNode, withNum: boolean, numLabel: string) => {
    const key = verseKey(v.b, v.c, v.v);
    const m = s.marks[key];
    const cls = ['v', m?.color && `hl-${m.color}`, selected?.has(key) && 'sel', speakingKey === key && 'speaking'].filter(Boolean).join(' ');
    return (
      <span className={cls} data-key={key} onClick={onVerse ? () => onVerse(key, v) : undefined}
        role={onVerse ? 'button' : undefined} tabIndex={onVerse ? 0 : undefined}
        onKeyDown={onVerse ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onVerse(key, v)) : undefined}>
        {withNum && <sup className="vn">{m?.saved ? <span className="mark">{numLabel}</span> : numLabel}</sup>}
        {content}
        {m?.note && <span className="note-dot" title="Has a note" />}
        {' '}
      </span>
    );
  };

  return (
    <div {...langAttrs(tr)} className={`scripture${font}${layout === 'verse' ? ' verse-mode' : ''}${s.verseNumbers ? '' : ' hide-vn'}${s.justify ? ' justify' : ''} ${className}`}>
      {blocks.map((bl, i) => (
        <p key={i} className={bl.poetry ? 'poetry' : undefined}>
          {bl.verses.map((v) => {
            const label = vn(v);
            if (!bl.poetry) return <Fragment key={v.v + '.' + v.c}>{verseSpan(v, inline(v.text.replace(/\n/g, ' ')), true, label)}</Fragment>;
            const lines = v.text.split('\n');
            return (
              <Fragment key={v.v + '.' + v.c}>
                {lines.map((ln, li) => (
                  <span className="line" key={li}>{verseSpan(v, inline(ln), li === 0, label)}</span>
                ))}
              </Fragment>
            );
          })}
        </p>
      ))}
    </div>
  );
}
