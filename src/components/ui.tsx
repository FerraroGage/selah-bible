import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon.tsx';
import { back } from '../lib/router.ts';

export function Sheet({ title, onClose, children, label }: { title?: ReactNode; onClose: () => void; children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    ref.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label ?? (typeof title === 'string' ? title : undefined)} tabIndex={-1} ref={ref}>
        <div className="grabber" />
        <div className="sheet-head">
          <div className="h2" style={{ fontSize: 18 }}>{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </>
  );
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

let toastSet: ((s: string | null) => void) | null = null;
export const toast = (msg: string) => toastSet?.(msg);
export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { toastSet = setMsg; return () => { toastSet = null; }; }, []);
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(null), 2200); return () => clearTimeout(t); } }, [msg]);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

export const Spinner = () => <div className="spinner" role="progressbar" aria-label="Loading" />;
