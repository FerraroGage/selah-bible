# Selah

A Bible app for the web, Android and iPhone. You can read or listen to eleven public-domain
translations, browse 171 stories, find passages for a hard day, save and highlight verses,
and get a new verse every morning.

| | |
|---|---|
| **Web** | An installable PWA that deploys to Cloudflare Pages. After the first visit it works offline. |
| **Android** | A Capacitor app with a native home-screen widget. Build the APK yourself or let GitHub Actions do it. |
| **iPhone / iPad** | Works right now as a home-screen web app (Safari › Share › Add to Home Screen). If you have a Mac, you can build a native app with a WidgetKit widget from `ios/`; see [docs/IOS.md](docs/IOS.md). |

## What it does
- **Translations.** All of them are public domain: BSB, WEB, KJV, ASV, NHEB, BBE, YLT, Webster, Douay-Rheims (73 books), Geneva 1599 and Reina-Valera 1909.
- **Stories.** 171 hand-picked passages, tagged by era, people, kind (story, parable, miracle, poem, teaching) and theme. Hit “Surprise me” and it opens one at random.
- **Comfort.** Pick how you feel (anxious, sad, suffering, needing strength, grieving, afraid, lonely, guilty, angry, doubting, uncertain or thankful) and you get passages to read slowly plus stories of people who felt the same way. The heavier ones also show a crisis-line note.
- **Read-aloud.** It reads verse by verse and highlights the verse it's on. The best-sounding voice on the device gets picked automatically (you can change it), and there's speed, pitch, a sleep timer and auto-continue into the next chapter. Inside the Android and iOS apps it uses the phone's own text-to-speech.
- **Search.** Type a reference (`jn 3:16`, `1 cor 13`), a book, a story, or plain words. Full-text search has an all-words or exact-phrase switch and a testament filter.
- **Saved.** Bookmarks, four highlight colours, notes and saved stories, with export and import so you can back them up.
- **Today screen.** A verse of the day (264 verses in rotation), a pinned verse, and widgets you can turn on, off or reorder.
- **PDFs.** Every translation gets a typeset, print-ready PDF. After each one is built, a script checks that the first verse, the last verse and 40 random verses made it in, and the app lists each file with its page count and SHA-256.
- **Reading.** Set in Literata, with paper, sepia and night pages, adjustable size and spacing, paragraph or verse-by-verse layout, and poetry broken into lines. You can also compare a verse across every translation.

So why no NIV, ESV or NLT? Those are copyrighted, and their publishers don't allow other apps to bundle the text or hand out PDFs of it. The app links to each publisher's free reader instead, and every chapter has a “Read in NIV / ESV / NLT” link.

## Develop
```bash
npm install
npm run dev            # http://localhost:5173
npm run check:content  # verifies every story/comfort/daily-verse reference against all texts
npm run typecheck
npm run build && npm run preview && node tests/smoke.mjs   # end-to-end smoke test
```
The web app needs Node 22 or newer. The Capacitor CLI needs **Node 24+**.

## Deploy the web app (Cloudflare Pages)
Run `npx wrangler login` once. After that:
```bash
pip install typst pypdf && npm run pdfs   # typeset + verify the 11 PDFs (~6 min)
npm run deploy                            # builds and uploads dist/ to Pages project "selah-bible"
```
You can also push to GitHub and let `.github/workflows/web.yml` handle it. It needs two repository secrets, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Build the Android APK
On your own machine you'll need the Android SDK and JDK 21:
```bash
VITE_PDF_BASE=https://<your-site>.pages.dev/pdf/ npm run build:native
cd android && ./gradlew assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
```
Or let GitHub Actions build it (`.github/workflows/android.yml`); the APK shows up under the run's Artifacts.

A signed build for the Play Store needs four secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Make the keystore with
`keytool -genkey -v -keystore release.jks -alias selah -keyalg RSA -keysize 2048 -validity 10000`
and don't lose it, because every future update has to be signed with the same one. Also set the repository variable `PDF_BASE_URL`
so the app knows where to download PDFs from your website. They aren't packed into the APK, since that would make it huge.

**Widget:** long-press the home screen, open Widgets and pick Selah. What it shows (verse of the day,
pinned verse or continue reading) and its style are set in the app's Settings.

## Project layout
```
src/content/     stories.ts, feelings.ts, votd.ts: curated content (edit freely, then npm run check:content)
src/lib/         bible data loading, references, storage, text-to-speech, widget bridge, router
src/pages/       Today, Read, Stories, Feel (Comfort), Search, Saved, Library, Settings
public/data/     one JSON file per translation (built by scripts/build-data.mjs)
scripts/         data build, content checker, PDF typesetting (scripts/pdf)
android/         Capacitor Android project + VerseWidgetProvider / WidgetBridgePlugin
ios/             Capacitor iOS project + SelahWidget (WidgetKit) sources
DESIGN.md        design principles and what we deliberately avoid
```

## Text sources and licences
The Bible texts are public domain and come from scrollmapper/bible_databases, plus the World English Bible via TehShrike/world-english-bible.
To rebuild them, run `scripts/fetch-sources.sh`. Fonts are Literata and Source Serif 4 (OFL), with Gentium Book Plus (OFL) for the PDFs.
