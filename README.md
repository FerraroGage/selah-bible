# Selah

A Bible app you can read or listen to, with 128 free translations in 67 languages, 171 stories,
the people who showed strength or courage, and a new verse every morning.

**Open it: https://ferrarogage.github.io/selah-bible/**

![Five Selah screens: Today, Psalm 23, Stories, Traits and Library](docs/screens.png)

## Put it on your device
Selah is a web app, so there's no account and nothing to download first. Open the link above, then:

- iPhone or iPad: in Safari, tap Share, then Add to Home Screen.
- Android: in Chrome, open the ⋮ menu and tap Install app or Add to Home screen.
- Mac: in Safari, choose File, then Add to Dock. In Chrome, use the install icon in the address bar.
- Windows, Linux or Chromebook: in Chrome or Edge, use the install icon in the address bar.

After the first visit the Berean Standard Bible works offline. To keep another translation offline, open Library and tap Save offline.

There's also a native Android app with a home-screen widget, but no signed download yet, so you have to
[build it yourself](#build-the-android-apk). The native iPhone project in `ios/` has never been compiled; see [docs/IOS.md](docs/IOS.md).

## What's in it
- There are 32 English translations and 96 in other languages, from Chinese and Hindi to Icelandic and Bislama, sorted from most to least popular. Buttons above the list find Catholic, Orthodox, Jewish, easy and word-for-word Bibles, or the Hebrew and Greek. [docs/TEXTS.md](docs/TEXTS.md) lists them all with their licenses and how the list is sorted.
- Compare puts a verse side by side in the translations you pick.
- Stories are tagged by era, people, kind and theme. "Surprise me" opens one at random.
- Traits lets you pick one, like strength or forgiveness, and shows who in the Bible had it. There are 14 traits and 76 moments, each with the verse where it happens and a link to the whole story.
- Reading plans run from three weeks in John to the whole Bible in a year, or you can make one from any book.
- Read-aloud highlights each verse as it goes and scrolls along. You can pick a voice for each language, change the speed and pitch, or set a sleep timer.
- Search is the box at the top of the Bible tab. It takes a reference (`jn 3:16`, `1 cor 13`), a book, a story or plain words, in any of the languages and with or without accents.
- The flowers are plants named in the Bible. If you like a plain page, turn off "Flowers and color" in Settings.
- You can change the page, accent color, typeface, spacing, tab bar and opening screen in Settings.
- Bookmarks, highlights and notes stay on your device. Export them from Saved if you want a backup.
- Eleven of the translations have a print-ready PDF in Library, listed with its page count and SHA-256.

There's no NIV, ESV or NLT because their publishers don't let other apps bundle the text. Selah links to each publisher's free reader instead.

## Known problems
- The Android app has been built but not tried on a real phone.
- Read-aloud uses the voices on your device, so how good it sounds varies, and a language only works if the device has a voice for it.
- The Douay-Rheims, CPDV and Vulgate number the Psalms differently, and the Septuagints number more than that, so some passages fall back to another translation and say so.

## Develop
```bash
npm install
npm run dev            # http://localhost:5173
npm run check:content  # verifies every story/trait/daily-verse reference against all texts
npm run typecheck
npm run build && npm run preview   # then, in another window:
npm test               # search, voices and the whole app in a browser (needs Playwright)
```
The web app needs Node 22 or newer. The Capacitor CLI needs **Node 24+**.

## Deploy the website
`.github/workflows/web.yml` typesets the PDFs, builds the site and commits it to the `gh-pages` branch on every push to `main`.
In a fork, copy the `gh-pages` branch too, then turn Pages on: Settings, Pages, Deploy from a branch, `gh-pages`.

It can also go to Cloudflare Pages if you add the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
To upload it from your own machine, run `npx wrangler login` once, then:
```bash
pip install typst pypdf && npm run pdfs   # typeset and check the 11 PDFs (about 6 minutes)
npm run deploy                            # builds and uploads dist/ to the Pages project "selah-bible"
```

## Build the Android APK
On your own machine you'll need the Android SDK and JDK 21:
```bash
VITE_PDF_BASE=https://ferrarogage.github.io/selah-bible/pdf/ npm run build:native
cd android && ./gradlew assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
```
Or let GitHub Actions build it (`.github/workflows/android.yml`); the APK shows up under the run's Artifacts.

A signed build for the Play Store needs four secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Make the keystore with
`keytool -genkey -v -keystore release.jks -alias selah -keyalg RSA -keysize 2048 -validity 10000`
and don't lose it, because every future update has to be signed with the same one. The PDFs aren't packed into the APK, since that would
make it huge. The app downloads them from the website; set the repository variable `PDF_BASE_URL` if yours is somewhere else.

**Widget:** long-press the home screen, open Widgets and pick Selah. What it shows (verse of the day,
pinned verse or continue reading) and its style are set in the app's Settings.

## Project layout
```
src/content/     stories.ts, traits.ts, votd.ts: curated content (edit freely, then npm run check:content)
src/lib/         bible data loading, references, storage, text-to-speech, widget bridge, router
src/pages/       Today, Read, Stories, Traits, Plans, Search (results inside Read), Saved, Library, Settings
public/data/     one JSON file per translation (built by scripts/build-data.mjs)
scripts/         data build, content checker, PDF typesetting (scripts/pdf)
android/         Capacitor Android project + VerseWidgetProvider / WidgetBridgePlugin
ios/             Capacitor iOS project + SelahWidget (WidgetKit) sources
DESIGN.md        design principles and what we deliberately avoid
```

## Licence and credits
The code is [MIT](LICENSE). The Bible texts in `public/data` are not: most are public domain, five are CC BY-SA 4.0, one is
CC BY 3.0 BR, and the Lexham English Bible is free to give away but not to sell. [docs/TEXTS.md](docs/TEXTS.md) has the credits and sources.
To rebuild them, run `scripts/fetch-sources.sh`.
Literata, Source Serif 4 and Gentium Book Plus (used in the PDFs) keep their own SIL Open Font License.
