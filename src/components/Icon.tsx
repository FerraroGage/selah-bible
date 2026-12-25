// A small, consistent icon set drawn for this app: 24px grid, 1.6px stroke, round joins.
const P: Record<string, string> = {
  today: 'M12 3.5v2M12 18.5v2M4.6 6.6l1.4 1.4M18 16l1.4 1.4M3.5 12h2M18.5 12h2M4.6 17.4 6 16M18 8l1.4-1.4M8.2 12a3.8 3.8 0 1 0 7.6 0 3.8 3.8 0 0 0-7.6 0Z',
  read: 'M12 6.5C10.3 5.2 7.6 4.5 4 4.5v13c3.6 0 6.3.7 8 2 1.7-1.3 4.4-2 8-2v-13c-3.6 0-6.3.7-8 2Zm0 0v13',
  stories: 'M5 4.5h9.5L19 9v10.5H5zM14.5 4.5V9H19M8.5 12.5h7M8.5 15.5h5',
  search: 'M10.8 17.1a6.3 6.3 0 1 0 0-12.6 6.3 6.3 0 0 0 0 12.6ZM15.4 15.4 20 20',
  saved: 'M7 3.8h10v16.4l-5-3.6-5 3.6z',
  savedFill: 'M7 3.8h10v16.4l-5-3.6-5 3.6z',
  heart: 'M12 19.5s-7.5-4.3-7.5-9.6A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.3c0 5.3-7.5 9.6-7.5 9.6Z',
  plans: 'M5 6h14v13.5H5zM5 10.3h14M9 3.8v4M15 3.8v4M9 15l2.1 2.1 3.9-3.9',
  image: 'M4.5 5h15v14h-15zM4.5 16l4.5-4.5 4 4 2.5-2.5 4 4M15.5 9h.01',
  library: 'M4.5 4.5h3v15h-3zM9.5 4.5h3v15h-3zM14.6 5.3l2.9-.8 3.9 14.5-2.9.8z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.2 13.7l1.3 1-1.8 3.1-1.6-.6a7 7 0 0 1-2 1.2l-.3 1.6h-3.6l-.3-1.6a7 7 0 0 1-2-1.2l-1.6.6-1.8-3.1 1.3-1a7 7 0 0 1 0-2.4l-1.3-1 1.8-3.1 1.6.6a7 7 0 0 1 2-1.2l.3-1.6h3.6l.3 1.6a7 7 0 0 1 2 1.2l1.6-.6 1.8 3.1-1.3 1a7 7 0 0 1 0 2.4Z',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8 5.5v13M16 5.5v13',
  back: 'M14.5 5.5 8 12l6.5 6.5',
  next: 'M9.5 5.5 16 12l-6.5 6.5',
  prev15: 'M6 6v5h5M6.5 11a6.5 6.5 0 1 1 1.7 5.2',
  close: 'M6 6l12 12M18 6 6 18',
  shuffle: 'M4 7h3.5c4.5 0 4.5 10 9 10H20M4 17h3.5c1.6 0 2.6-1.3 3.4-3M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5M13.1 10c.8-1.7 1.8-3 3.4-3H20',
  share: 'M12 15V4M8 7.5 12 3.5l4 4M6 11v8.5h12V11',
  copy: 'M8.5 8.5h10v11h-10zM5.5 15.5v-11h10',
  note: 'M5 19.5l1-4L16 5.5l3 3-10 10zM14 7.5l3 3',
  compare: 'M4.5 6h6v12h-6zM13.5 6h6v12h-6z',
  speaker: 'M4.5 9.5h3l4.5-4v13l-4.5-4h-3zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  moon: 'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z',
  type: 'M4.5 18.5 9 5.5l4.5 13M6.2 14h5.6M15 18.5l2.5-7 2.5 7M15.7 16.5h3.6',
  chevronDown: 'M6 9.5l6 6 6-6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  download: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14',
  external: 'M13.5 4.5h6v6M19.5 4.5 11 13M17 13.5v6H4.5V7H10',
  grip: 'M9 7h.01M15 7h.01M9 12h.01M15 12h.01M9 17h.01M15 17h.01',
  up: 'M6 14.5l6-6 6 6',
  down: 'M6 9.5l6 6 6-6',
  timer: 'M12 20a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM12 9.5V13l2 1.5M9.5 3.5h5',
  pin: 'M9 4.5h6l-1 5 3 3H7l3-3zM12 12.5v7',
  plus: 'M12 5v14M5 12h14',
};

export function Icon({ name, size = 22, className, title }: { name: keyof typeof P | string; size?: number; className?: string; title?: string }) {
  const filled = name === 'savedFill' || name === 'play';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}
      fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      {title && <title>{title}</title>}
      <path d={P[name] ?? ''} />
    </svg>
  );
}
