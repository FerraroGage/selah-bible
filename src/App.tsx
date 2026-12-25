import { useEffect, useState, type MouseEvent } from 'react';
import { Icon } from './components/Icon.tsx';
import { Player } from './components/Player.tsx';
import { Spinner, Toaster } from './components/ui.tsx';
import { loadIndex } from './lib/bible.ts';
import { go, useRoute } from './lib/router.ts';
import { buzz, setState, useStore } from './lib/store.ts';
import { SECTIONS } from './lib/sections.ts';
import { openTab } from './lib/nav.ts';
import { listVoices, ttsAvailable, usePlayer } from './lib/tts.ts';
import { startWidgetSync } from './lib/native.ts';
import { Today } from './pages/Today.tsx';
import { Read } from './pages/Read.tsx';
import { Stories, StoryPage } from './pages/Stories.tsx';
import { TraitList, TraitPage } from './pages/Traits.tsx';
import { PlanPage, Plans } from './pages/Plans.tsx';
import { Saved } from './pages/Saved.tsx';
import { Library } from './pages/Library.tsx';
import { Settings } from './pages/Settings.tsx';

function useAppearance() {
  const theme = useStore((s) => s.theme);
  const size = useStore((s) => s.fontSize);
  const lh = useStore((s) => s.lineHeight);
  const accent = useStore((s) => s.accent);
  const measure = useStore((s) => s.measure);
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = theme === 'auto' ? (mq.matches ? 'night' : 'paper') : theme;
      document.documentElement.dataset.theme = t;
      document.documentElement.style.background = '';
      document.documentElement.dataset.accent = accent;
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme, accent]);
  useEffect(() => {
    document.documentElement.style.setProperty('--text-size', `${size}px`);
    document.documentElement.style.setProperty('--text-leading', String(lh));
    document.documentElement.dataset.measure = measure;
  }, [size, lh, measure]);
}

export function App() {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const { parts, path } = useRoute();
  const player = usePlayer();
  useAppearance();
  useEffect(() => { loadIndex().then(() => { setReady(true); startWidgetSync(); }, () => setFailed(true)); }, []);

  // pick the most natural voice on this device once, so read-aloud sounds right the first time
  const voice = useStore((s) => s.voice);
  useEffect(() => { if (!voice && ttsAvailable) listVoices('en').then((v) => { if (v[0]) setState({ voice: v[0].id }); }).catch(() => {}); }, []);
  const chosen = useStore((s) => s.tabs);
  const tabs = chosen.map((id) => SECTIONS.find((x) => x.id === id)).filter((x) => x !== undefined);
  const rest = SECTIONS.filter((x) => !chosen.includes(x.id));

  const section = parts[0] ?? 'today';
  // Search and Comfort used to be their own pages; old links and home-screen shortcuts still land somewhere useful.
  useEffect(() => {
    if (section === 'search') go('/read' + path.slice('/search'.length), true);
    if (section === 'feel') go('/traits', true);
  }, [section, path]);
  const page = !ready ? (failed ? <div className="empty"><div className="serif">Couldn’t start</div><p>Check your internet connection and reload.</p></div> : <Spinner />)
    : section === 'read' ? <Read />
    : section === 'stories' ? (parts[1] ? <StoryPage id={parts[1]} /> : <Stories />)
    : section === 'traits' ? (parts[1] ? <TraitPage id={parts[1]} /> : <TraitList />)
    : section === 'plans' ? (parts[1] ? <PlanPage id={parts[1]} /> : <Plans />)
    : section === 'saved' ? <Saved />
    : section === 'library' ? <Library />
    : section === 'settings' ? <Settings />
    : <Today />;

  // on phones, whatever isn't in the tab bar is reached from the Today header; keep the bar to five items (HIG)
  const tabActive = (id: string) => (id === section || (id === 'today' && rest.some((m) => m.id === section)) ? 'page' : undefined);
  const tap = (id: string) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); buzz(); openTab(id); };

  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Main">
        <div className="brand">Selah<small>Read · Listen · Rest</small></div>
        {SECTIONS.map((t) => (
          <a key={t.id} href={`#/${t.id}`} onClick={tap(t.id)} aria-current={t.id === section ? 'page' : undefined} style={t.id === 'library' ? { marginTop: 18 } : undefined}>
            <Icon name={t.icon} size={20} />{t.label}
          </a>
        ))}
      </nav>
      <main className={'main' + (player.tracks.length ? ' with-player' : '')} key={section + (parts[1] ?? '')}>
        {section === 'today' && <MobileMore items={rest} />}
        {page}
      </main>
      <nav className="tabbar" aria-label="Main">
        {tabs.map((t) => (
          <a key={t.id} href={`#/${t.id}`} onClick={tap(t.id)} aria-current={tabActive(t.id)}>
            <Icon name={t.icon} size={24} />{t.label}
          </a>
        ))}
      </nav>
      <Player />
      <Toaster />
    </div>
  );
}

function MobileMore({ items }: { items: typeof SECTIONS }) {
  return (
    <div className="mobile-more" style={{ display: 'flex', justifyContent: 'flex-end', gap: 0, padding: '6px 8px 0', maxWidth: 720, margin: '0 auto' }}>
      {items.map((m) => <a key={m.id} className="icon-btn" href={`#/${m.id}`} aria-label={m.label} title={m.label}><Icon name={m.icon} /></a>)}
    </div>
  );
}
