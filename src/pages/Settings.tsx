import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { TextSettings } from '../components/TextSettings.tsx';
import { Seg, toast } from '../components/ui.tsx';
import { InstallHelp } from '../components/InstallHelp.tsx';
import { Icon } from '../components/Icon.tsx';
import { setState, useStore } from '../lib/store.ts';
import { listVoices, ttsAvailable, configure, play, type Voice } from '../lib/tts.ts';

export function Settings() {
  const s = useStore((s) => s);
  const [voices, setVoices] = useState<Voice[]>([]);
  useEffect(() => { listVoices('en').then(setVoices).catch(() => setVoices([])); }, []);
  // choose the best-sounding voice automatically the first time
  useEffect(() => { if (!s.voice && voices[0]) setState({ voice: voices[0].id }); }, [voices, s.voice]);

  const preview = () => {
    configure({ voice: s.voice, rate: s.rate, pitch: s.pitch, lang: 'en-US' });
    play([{ key: 'preview', label: 'Preview', text: 'The LORD is my shepherd; I shall not want. He makes me lie down in green pastures.' }], 'Voice preview');
  };
  const native = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  return (
    <div className="page">
      <header style={{ paddingTop: 28 }}><h1 className="h1">Settings</h1></header>

      <section className="section">
        <div className="section-head"><h2 className="h2">Reading</h2></div>
        <TextSettings />
      </section>

      <section className="section">
        <div className="section-head"><h2 className="h2">Listening</h2></div>
        {!ttsAvailable ? <p className="muted small">This browser doesn’t support read-aloud.</p> : (
          <>
            <div className="setting">
              <label htmlFor="voice">Voice</label>
              <select id="voice" className="field" value={s.voice ?? ''} onChange={(e) => setState({ voice: e.target.value })} style={{ maxWidth: 230 }}>
                {voices.map((v) => <option key={v.id} value={v.id}>{v.name}{v.quality >= 40 ? ' ★' : ''}</option>)}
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
            <div className="setting"><span>Hear a sample</span><button className="btn" onClick={preview}><Icon name="play" size={15} />Preview</button></div>
            <p className="faint small">
              Voices marked ★ are high-quality “natural” voices. {platform === 'ios' || /iPhone|iPad|Mac/.test(navigator.userAgent)
                ? 'On iPhone and iPad you can download better ones under Settings › Accessibility › Spoken Content › Voices; choose an “Enhanced” or “Premium” voice.'
                : platform === 'android' ? 'On Android, install more voices under Settings › System › Languages › Text-to-speech, using Speech Services by Google.'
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
        <p className="muted small">Selah · a quiet place to read. All Scripture texts are public domain. Your data never leaves this device.</p>
        <button className="btn" onClick={() => {
          if (confirm('Reset reading settings to their defaults? Your saved verses and notes are kept.')) {
            setState({ fontSize: 19, lineHeight: 1.65, font: 'literata', layout: 'paragraph', verseNumbers: true, theme: 'auto', rate: 0.95, pitch: 1 });
            toast('Settings reset');
          }
        }}>Reset reading settings</button>
      </section>
    </div>
  );
}
