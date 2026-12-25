import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon.tsx';
import { back } from '../lib/router.ts';
import { holdBack } from '../lib/nav.ts';

export function Sheet({ title, onClose, children, label }: { title?: ReactNode; onClose: () => void; children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const [leaving, setLeaving] = useState(false);
  const leave = () => { setLeaving(true); setTimeout(() => close.current(), 170); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && leave();
    addEventListener('keydown', k);
    const release = holdBack(() => close.current());
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true });
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', k); release(); document.body.style.overflow = prev; };
  }, []);

  // pull the header down to close, like a native sheet
  const drag = useRef<{ y: number; t: number } | null>(null);
  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || matchMedia('(min-width: 700px)').matches) return;
    drag.current = { y: e.clientY, t: e.timeStamp };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (drag.current && ref.current) { ref.current.style.transition = 'none'; ref.current.style.transform = `translateY(${Math.max(0, e.clientY - drag.current.y)}px)`; }
  };
  const up = (e: PointerEvent) => {
    if (!drag.current || !ref.current) return;
    const dy = e.clientY - drag.current.y, speed = dy / Math.max(1, e.timeStamp - drag.current.t);
    drag.current = null;
    ref.current.style.transition = '';
    if (dy > 110 || (dy > 24 && speed > 0.6)) leave();
    else ref.current.style.transform = '';
  };

  return createPortal(
    <>
      <div className={'scrim' + (leaving ? ' leaving' : '')} onClick={leave} />
      <div className={'sheet' + (leaving ? ' leaving' : '')} role="dialog" aria-modal="true" aria-label={label ?? (typeof title === 'string' ? title : undefined)} tabIndex={-1} ref={ref}>
        <div className="sheet-grip" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <div className="grabber" />
          <div className="sheet-head">
            <div className="h2" style={{ fontSize: 18 }}>{title}</div>
            <button className="icon-btn" onClick={leave} aria-label="Close"><Icon name="close" /></button>
          </div>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </>, document.body);
}

export function TopBar({ title, backTo, right, ruled = true }: { title?: ReactNode; backTo?: string; right?: ReactNode; ruled?: boolean }) {
  return (
    <div className={'topbar' + (ruled ? ' ruled' : '')}>
      {backTo ? <button className="icon-btn" onClick={() => back(backTo)} aria-label="Back"><Icon name="back" /></button> : <span style={{ width: 44 }} />}
      <div className="title">{title}</div>
      <div style={{ minWidth: 44, display: 'flex', justifyContent: 'flex-end' }}>{right}</div>
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => <button key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

interface ToastAction { label: string; run: () => void }
let toastSet: ((t: { msg: string; action?: ToastAction } | null) => void) | null = null;
export const toast = (msg: string, action?: ToastAction) => toastSet?.({ msg, action });
export function Toaster() {
  const [t, setT] = useState<{ msg: string; action?: ToastAction } | null>(null);
  useEffect(() => { toastSet = setT; return () => { toastSet = null; }; }, []);
  useEffect(() => { if (t) { const id = setTimeout(() => setT(null), t.action ? 6000 : 2200); return () => clearTimeout(id); } }, [t]);
  return t ? (
    <div className="toast" role="status">{t.msg}
      {t.action && <button onClick={() => { t.action!.run(); setT(null); }}>{t.action.label}</button>}
    </div>
  ) : null;
}

export const Spinner = () => <div className="spinner" role="progressbar" aria-label="Loading" />;
