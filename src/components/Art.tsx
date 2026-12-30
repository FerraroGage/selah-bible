import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { INDEX } from '../lib/bible.ts';
import { useStore } from '../lib/store.ts';

// The flowers are drawn by scripts/art. They load after the page, and each part is stored once and reused.
interface Drawing { w: number; h: number; s: string }
interface Art { parts: string; pictures: Record<string, Drawing> }
let art: Art | null = null, wanted: Promise<void> | null = null;
const waiting = new Set<() => void>();
const subscribe = (f: () => void) => { waiting.add(f); return () => { waiting.delete(f); }; };
export const loadArt = async () => {
  wanted ??= import('../art/pictures.json').then((m) => { art = m.default as Art; waiting.forEach((f) => f()); }, () => { wanted = null; });
  await wanted;
  return art;
};
const useArt = () => useSyncExternalStore(subscribe, () => art);

export type Plant = 'anemone' | 'pomegranate' | 'almond' | 'wheat' | 'olive' | 'vine';
export const MARKS = 8;

/** Holds the parts every picture is put together from. */
export function ArtParts() {
  const on = useStore((s) => s.flowers), a = useArt();
  useEffect(() => { if (on) loadArt(); }, [on]);
  if (!on || !a) return null;
  return <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}><defs dangerouslySetInnerHTML={{ __html: a.parts }} /></svg>;
}

/** `fit` is the svg preserveAspectRatio: "slice" pictures fill their box and are cut at the sides. */
export function Picture({ name, className = '', fit = 'xMidYMid meet' }: { name: string; className?: string; fit?: string }) {
  const on = useStore((s) => s.flowers), p = useArt()?.pictures[name];
  if (!on) return null;
  return <svg className={`art ${className}`} data-art={name} viewBox={p && `0 0 ${p.w} ${p.h}`} preserveAspectRatio={fit} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: p?.s ?? '' }} />;
}

export const Meadow = () => <Picture name="meadow" className="meadow" fit="xMidYMax slice" />;
export const Garland = () => <Picture name="garland" className="garland" fit="xMidYMid slice" />;
export const Mark = ({ n }: { n: number }) => <Picture name={`mark${n % MARKS}`} className="mark-art" />;

/** Something with the same sprig on either side of it, like the headpiece of a printed book. */
export function Between({ plant, children }: { plant: Plant; children: ReactNode }) {
  return <div className="between"><Picture name={plant} className="sprig" />{children}<Picture name={plant} className="sprig flip" /></div>;
}

/** Each part of the Bible has the plant it is known for. */
const BY_GROUP: Record<string, Plant> = {
  Law: 'pomegranate', History: 'wheat', Wisdom: 'anemone', Prophets: 'almond', Deuterocanon: 'olive', Gospels: 'anemone', Church: 'vine', Letters: 'olive', Prophecy: 'vine',
};
export const plantOf = (book: string): Plant => BY_GROUP[INDEX?.books.find((b) => b.id === book)?.group ?? ''] ?? 'anemone';
export const ERA_LOOK: Record<string, [Plant, string]> = {
  Beginnings: ['pomegranate', 'sage'], Patriarchs: ['olive', 'wheat'], Exodus: ['almond', 'sky'], 'Conquest & Judges': ['wheat', 'rose'], Kingdom: ['anemone', 'sage'],
  'Prophets & Kings': ['almond', 'wheat'], 'Exile & Return': ['olive', 'rose'], 'Life of Jesus': ['anemone', 'sky'], 'Teachings of Jesus': ['wheat', 'sage'], 'The Early Church': ['vine', 'wheat'], 'The Promise Ahead': ['pomegranate', 'rose'],
};
export const TINTS = ['rose', 'wheat', 'sage', 'sky'];
