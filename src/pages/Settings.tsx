import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AccentPicker, TextSettings, Toggle } from '../components/TextSettings.tsx';
import { Seg, toast } from '../components/ui.tsx';
import { InstallHelp } from '../components/InstallHelp.tsx';
import { SECTIONS } from '../lib/sections.ts';
import { Garland } from '../components/Art.tsx';
import { Icon } from '../components/Icon.tsx';
import { buzz, resetPrefs, setState, useStore, type Section } from '../lib/store.ts';
import { getPassage, langOf, trInfo } from '../lib/bible.ts';
import { listVoices, ttsAvailable, play, type Voice } from '../lib/tts.ts';

export function Settings() {
  const s = useStore((s) => s);
  // the voice belongs to a language, so this follows the translation being read
  const { lang } = trInfo(s.translation);
  const language = langOf(s.translation).name;
  const [voices, setVoices] = useState<Voice[] | null>(null);
  useEffect(() => { setVoices(null); listVoices(lang).then(setVoices).catch(() => setVoices([])); }, [lang]);
  const preview = async (voice: string | null = s.voices[lang] ?? null) => {
    const p = await getPassage('JHN 3:16', s.translation);
    const spoken = trInfo(p.tr).lang;
    play([{ key: 'preview', label: 'Preview', text: p.verses[0].text }], 'Voice preview', { voice: spoken === lang ? voice : null, rate: s.rate, pitch: s.pitch, lang: spoken, old: p.tr === 'GNV' });
  };
  const choose = (id: string) => {
    const next = { ...s.voices };
    if (id) next[lang] = id; else delete next[lang];
    setState({ voices: next });
    preview(id || null);
  };
  const native = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  return (
    <div className="page">
      <header style={{ paddingTop: 28 }}><h1 className="h1">Settings</h1></header>
      <Garland />

      <section className="section">
        <div className="section-head"><h2 className="h2">Look</h2></div>
        <div className="sample-host"><div className={`scripture${s.font === 'literata' ? '' : ` f-${s.font}`}${s.justify ? ' justify' : ''}`} aria-hidden="true">
          <p>{s.verseNumbers && <sup className="vn">1</sup>}The LORD is my shepherd; I shall not want. {s.verseNumbers && <sup className="vn">2</sup>}He makes me lie down in green pastures; He leads me beside quiet waters.</p>
        </div></div>
        <AccentPicker />
        <Toggle id="fl" label="Flowers and color" hint="Drawings of the plants of the Bible, and tinted panels." checked={s.flowers} onChange={(flowers) => setState({ flowers })} />
        <TextSettings />
      </section>

      <section className="section">
        <div className="section-head"><h2 className="h2">While reading</h2></div>
        <Toggle id="im" label="Full screen while scrolling" hint="The bars slide away as you read and come back when you scroll up." checked={s.immersive} onChange={(immersive) => setState({ immersive })} />
        {'wakeLock' in navigator && <Toggle id="ka" label="Keep the screen on" checked={s.keepAwake} onChange={(keepAwake) => setState({ keepAwake })} />}
        {'vibrate' in navigator && <Toggle id="ha" label="Vibrate on tap" checked={s.haptics} onChange={(haptics) => setState({ haptics })} />}
      </section>

      <section className="section">
        <div className="section-head"><h2 className="h2">Your app</h2></div>
        <div className="setting">
          <label htmlFor="nm">Your name<span className="hint">Used in the greeting. It stays on this device.</span></label>
          <input id="nm" className="field" style={{ width: 150, fontSize: 16 }} maxLength={24} autoComplete="off" value={s.name} onChange={(e) => setState({ name: e.target.value })} />
        </div>
        <div className="setting stack">
          <span>Open the app on</span>
          <Seg label="Open the app on" value={s.start} onChange={(start) => setState({ start })} options={[['today', 'Today'], ['read', 'Bible'], ['stories', 'Stories'], ['plans', 'Plans']]} />
        </div>
        <TabPicker />
      </section>

      <section className="section">
        <div className="section-head"><h2 className="h2">Listening</h2></div>
        {!ttsAvailable ? <p className="muted small">This browser doesn’t support read-aloud.</p> : (
          <>
            <div className="setting">
              <label htmlFor="voice">Voice<span className="hint">For {language}, which you’re reading now</span></label>
              <select id="voice" className="field" value={voices?.some((v) => v.id === s.voices[lang]) ? s.voices[lang] : ''} onChange={(e) => choose(e.target.value)} style={{ maxWidth: 210 }}>
                <option value="">Automatic</option>
                {voices?.map((v) => <option key={v.id} value={v.id}>{v.name}{v.quality >= 40 ? ' ★' : ''}{platform === 'android' && !v.local ? ' (online)' : ''}</option>)}
              </select>
            </div>
            <div className="setting">
              <label htmlFor="rate">Speed</label>
              <span className="faint small">{s.rate.toFixed(2)}×</span>
              <input id="rate" type="range" min={0.6} max={1.6} step={0.05} value={s.rate} onChange={(e) => setState({ rate: +e.target.value })} />
            </div>
            <div className="setting">
              <label htmlFor="pitch">Pitch</label>
              <input id="pitch" type="range" min={0.7} max={1.3} step={0.05} value={s.pitch} onChange={(e) => setState({ pitch: +e.target.value })} />
            </div>
            <div className="setting"><span>Hear a sample</span><button className="btn" onClick={() => preview()}><Icon name="play" size={15} />Preview</button></div>
            {voices?.length === 0 && <p className="small">This device has no {language} voice yet.</p>}
            <p className="faint small">
              Automatic uses the best voice this device has in your accent. Voices marked ★ are high-quality “natural” voices. {platform === 'ios' || /iPhone|iPad|Mac/.test(navigator.userAgent)
                ? 'On iPhone and iPad you can download better ones under Settings › Accessibility › Spoken Content › Voices; choose an “Enhanced” or “Premium” voice.'
                : platform === 'android' || /Android/.test(navigator.userAgent) ? 'On Android, the voices come from Speech Services by Google. Pick and download better ones in your phone’s Settings: search there for “text-to-speech”.'
                : 'Microsoft Edge and Chrome include natural online voices; on Apple devices, download Enhanced or Premium voices in Spoken Content settings.'}
            </p>
          </>
        )}
      </section>

      <section className="section">
        <div className="section-head"><h2 className="h2">Home-screen widget</h2></div>
        <div className="setting">
          <span>Shows</span>
          <Seg label="Widget shows" value={s.nativeWidget.content} onChange={(content) => setState({ nativeWidget: { ...s.nativeWidget, content } })}
            options={[['votd', 'Verse of the day'], ['pinned', 'Pinned verse'], ['continue', 'Continue']]} />
        </div>
        <div className="setting">
          <span>Style</span>
          <Seg label="Widget style" value={s.nativeWidget.style} onChange={(style) => setState({ nativeWidget: { ...s.nativeWidget, style } })}
            options={[['paper', 'Paper'], ['night', 'Night']]} />
        </div>
        <p className="faint small">
          {native ? 'Long-press your home screen, tap Widgets (or +), and add Selah. Changes here update the widget automatically.'
            : 'Home-screen widgets need the Android app. In the browser, use the Today screen instead, and tap Edit there to arrange it.'}
        </p>
      </section>

      <InstallHelp />

      <section className="section">
        <div className="section-head"><h2 className="h2">About</h2></div>
        <p className="muted small">Selah {__VERSION__} · a quiet place to read. Every Scripture text here is free to read and share; Library says who made each one. Your data never leaves this device. Backups are in Saved.</p>
        <button className="btn" onClick={() => {
          if (confirm('Put every setting back to how it started? Your saved verses, notes and plans are kept.')) {
            resetPrefs();
            toast('Settings reset');
          }
        }}>Reset settings</button>
      </section>
    </div>
  );
}

/** Phones only: choose up to five tabs. Today always stays, because it links to everything that isn't in the bar. */
function TabPicker() {
  const tabs = useStore((s) => s.tabs);
  const list = [...tabs, ...SECTIONS.map((x) => x.id).filter((id) => !tabs.includes(id))];
  const move = (i: number, d: number) => { const t = tabs.slice(); [t[i], t[i + d]] = [t[i + d], t[i]]; setState({ tabs: t }); };
  const flip = (id: Section) => {
    if (tabs.includes(id)) return tabs.length > 3 ? setState({ tabs: tabs.filter((x) => x !== id) }) : toast('Keep at least three tabs');
    if (tabs.length >= 5) return toast('Five tabs fit. Turn one off first.');
    setState({ tabs: [...tabs, id] });
  };
  return (
    <div className="tab-picker">
      <div className="setting" style={{ borderBottom: 0, paddingBottom: 0 }}><span>Tab bar<span className="hint">Pick up to five. The rest stay at the top of Today.</span></span></div>
      <ul className="rows">
        {list.map((id) => {
          const x = SECTIONS.find((y) => y.id === id);
          if (!x) return null;
          const i = tabs.indexOf(id), on = i >= 0;
          return (
            <li key={id} className="row" style={{ gap: 6 }}>
              <Icon name={x.icon} size={20} />
              <span className="grow t" style={{ marginLeft: 8 }}>{x.label}</span>
              {on && <button className="icon-btn" aria-label={`Move ${x.label} left`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={20} /></button>}
              {on && <button className="icon-btn" aria-label={`Move ${x.label} right`} disabled={i === tabs.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={20} /></button>}
              <input className="toggle" type="checkbox" role="switch" checked={on} disabled={id === 'today'} aria-label={`${x.label} in the tab bar`} onChange={() => { buzz(); flip(id); }} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
