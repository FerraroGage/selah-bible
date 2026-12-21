import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Icon } from '../components/Icon.tsx';
import { toast } from '../components/ui.tsx';
import { INDEX, loadTranslation } from '../lib/bible.ts';
import { setState, useStore } from '../lib/store.ts';

interface PdfEntry { id: string; name: string; file: string; bytes: number; pages: number; sha256: string; verses: number }
const PDF_BASE = (import.meta.env.VITE_PDF_BASE as string | undefined) || import.meta.env.BASE_URL + 'pdf/';

// Popular translations that are under copyright. Their publishers don't allow them to be bundled
// or redistributed as PDFs, so we link to where each publisher lets people read them for free.
const LICENSED = [
  { id: 'NIV', name: 'New International Version', by: 'Biblica', url: 'https://www.biblegateway.com/versions/New-International-Version-NIV-Bible/' },
  { id: 'ESV', name: 'English Standard Version', by: 'Crossway', url: 'https://www.esv.org/' },
  { id: 'NLT', name: 'New Living Translation', by: 'Tyndale House', url: 'https://www.biblegateway.com/versions/New-Living-Translation-NLT-Bible/' },
  { id: 'NKJV', name: 'New King James Version', by: 'Thomas Nelson', url: 'https://www.biblegateway.com/versions/New-King-James-Version-NKJV-Bible/' },
  { id: 'CSB', name: 'Christian Standard Bible', by: 'Holman', url: 'https://read.csbible.com/' },
  { id: 'NASB', name: 'New American Standard Bible', by: 'Lockman Foundation', url: 'https://www.biblegateway.com/versions/New-American-Standard-Bible-NASB/' },
  { id: 'NRSVue', name: 'New Revised Standard Version, Updated', by: 'National Council of Churches', url: 'https://www.biblegateway.com/versions/New-Revised-Standard-Version-Updated-Edition-NRSVue-Bible/' },
  { id: 'MSG', name: 'The Message', by: 'NavPress', url: 'https://www.biblegateway.com/versions/Message-MSG-Bible/' },
];

const mb = (n: number) => `${(n / 1048576).toFixed(1)} MB`;

export function Library() {
  const cur = useStore((s) => s.translation);
  const [pdfs, setPdfs] = useState<PdfEntry[] | null>(null);
  const [offline, setOffline] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch(PDF_BASE + 'manifest.json').then((r) => (r.ok ? r.json() : [])).then(setPdfs).catch(() => setPdfs([]));
    if (Capacitor.isNativePlatform()) setOffline(Object.fromEntries(INDEX!.translations.map((t) => [t.id, true])));
    else if ('caches' in window) {
      caches.keys().then(async (names) => {
        const got: Record<string, boolean> = {};
        for (const n of names) {
          const c = await caches.open(n);
          for (const t of INDEX!.translations) if (await c.match(new URL(`data/${t.id}.json`, location.href.split('#')[0]).href, { ignoreSearch: true })) got[t.id] = true;
        }
        setOffline(got);
      });
    }
  }, []);

  const download = async (id: string) => {
    await loadTranslation(id);
    setOffline((o) => ({ ...o, [id]: true }));
    toast(`${id} is ready to read offline`);
  };

  return (
    <div className="page">
      <header style={{ paddingTop: 28 }}>
        <h1 className="h1">Library</h1>
        <p className="lede">Eleven complete Bibles, all in the public domain, so they can be read, shared and printed freely.</p>
      </header>

      <section className="section">
        <div className="section-head"><h2 className="h2">Translations</h2></div>
        <ul className="rows">
          {INDEX!.translations.map((t) => (
            <li key={t.id}>
              <div className={'row tr-row' + (t.id === cur ? ' cur' : '')} style={{ alignItems: 'flex-start' }}>
                <span className="code" style={{ paddingTop: 3 }}>{t.id}</span>
                <span className="grow">
                  <button style={{ textAlign: 'left', width: '100%' }} onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id}>
                    <div className="t">{t.name}</div>
                    <div className="s">{t.style} · {t.year}{t.catholic ? ' · 73 books' : ''}</div>
                  </button>
                  {open === t.id && (
                    <div style={{ paddingTop: 8 }}>
                      <p className="muted small" style={{ margin: '0 0 8px' }}>{t.note}</p>
                      <div className="kv"><span>Verses</span><span>{t.verses.toLocaleString()}</span><span>Books</span><span>{t.books.length}</span><span>Checksum</span><code>{t.sha}</code></div>
                    </div>
                  )}
                  <div className="btns" style={{ marginTop: 8 }}>
                    {t.id === cur ? <span className="small" style={{ color: 'var(--accent)', fontWeight: 600, padding: '6px 0' }}>Reading now</span>
                      : <button className="btn" style={{ minHeight: 34, fontSize: 13.5 }} onClick={() => { setState({ translation: t.id }); toast(`Now reading the ${t.id}`); }}>Read this</button>}
                    {offline[t.id] ? <span className="faint small" style={{ padding: '6px 0', display: 'inline-flex', gap: 4, alignItems: 'center' }}><Icon name="check" size={15} />Offline</span>
                      : <button className="btn quiet" style={{ minHeight: 34, fontSize: 13.5 }} onClick={() => download(t.id)}>Save offline</button>}
                  </div>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="section">
        <div className="section-head"><h2 className="h2">PDF downloads</h2></div>
        <p className="muted small">Complete, print-ready Bibles typeset from the same verified text as the app. Each file’s page count, verse count and SHA-256 checksum are listed so you can confirm your copy is complete and unaltered.</p>
        {pdfs === null && <p className="faint small">Loading…</p>}
        {pdfs?.length === 0 && <p className="faint small">PDFs are not available in this build.</p>}
        <ul className="rows">
          {pdfs?.map((p) => (
            <li key={p.id} className="row" style={{ alignItems: 'flex-start' }}>
              <span className="grow">
                <div className="t">{p.name}</div>
                <div className="s">{p.pages.toLocaleString()} pages · {p.verses.toLocaleString()} verses · {mb(p.bytes)}</div>
                <code className="faint" style={{ fontSize: 10.5, wordBreak: 'break-all', display: 'block', marginTop: 4 }}>SHA-256 {p.sha256}</code>
              </span>
              <a className="btn" href={PDF_BASE + p.file} download target="_blank" rel="noreferrer" aria-label={`Download ${p.name} PDF`}><Icon name="download" size={18} />PDF</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="section">
        <div className="section-head"><h2 className="h2">NIV, ESV, NLT and others</h2></div>
        <p className="muted small">
          These popular translations are copyrighted. Their publishers don’t allow them to be bundled in other apps or shared as PDFs,
          and PDFs of them found online are usually unauthorized copies. You can read them free through the publishers’ own sites:
        </p>
        <ul className="rows">
          {LICENSED.map((l) => (
            <li key={l.id}><a className="row tr-row" href={l.url} target="_blank" rel="noreferrer">
              <span className="code">{l.id}</span>
              <span className="grow"><div className="t">{l.name}</div><div className="s">© {l.by}</div></span>
              <Icon name="external" size={18} className="chev" />
            </a></li>
          ))}
        </ul>
      </section>

      <section className="section">
        <div className="section-head"><span className="eyebrow">Sources</span></div>
        <p className="faint small">
          Texts come from public-domain editions maintained by the scrollmapper Bible Databases project and eBible.org’s World English Bible.
          Each was checked for completeness (31,102 verses in the standard 66-book canon; versions with alternative versification vary slightly) before being included.
          Data built {INDEX!.generated}.
        </p>
      </section>
    </div>
  );
}
