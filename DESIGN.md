# Design notes

I wanted Selah to feel like a well-made printed Bible that happens to live on your phone. A lot of
apps built quickly with AI end up looking like the same generic dashboard, and I tried hard not to.

## Things I left out on purpose
These are the usual signs that an interface was generated:
- Stock purple or blue gradients, frosted glass, glowing blobs.
- Inter, or any single sans-serif, used for everything.
- Emoji standing in for icons, icon sets that don't match, and status dots that don't mean anything.
- Grids of identical rounded cards with drop shadows and a coloured stripe down the left side.
- Three equal "feature boxes", a big centred hero, and marketing copy inside the product itself.
- Every element fighting for attention, and colour used just because.

## What I did instead
- **Type comes first.** Scripture is set in *Literata*, a typeface drawn for long reading on screens,
  at 18 to 19 px with a 1.6 line height and a line about 36em wide. The menus and buttons use the
  phone's own system font (SF Pro on Apple devices, Roboto on Android), so the app feels at home on either.
- **Borrowed from printed Bibles.** Small-caps running heads, big chapter numerals, small superscript verse
  numbers in a quiet grey, poetry set as indented lines, and supplied words in italics (Webster). I used thin
  rules to separate things rather than boxes.
- **One accent colour, one job.** It starts as a deep oxblood, roughly the colour of a ribbon bookmark, and you can swap it for one of five others. It only
  ever means "you are here" or "this is on". Nothing else you can press uses it.
- **Plants of the Bible, drawn like an old herbarium.** The red crown anemone still covers the hills of Galilee in
  spring and may be the "lily of the field", so it leads. Pomegranate, almond, olive, wheat and grapevine follow, one for
  each part of the Bible. They are flat ink and colour with veins, stamens and seeds, and no gradients. They sit where a
  printed Bible has its headpieces, never behind the words. `node scripts/art/pictures.mjs` draws them again.
- **Four quiet tints.** Rose, wheat, sage and sky fill whole panels from edge to edge on a phone. One switch in
  Settings takes the flowers and the tints away.
- **Four page colours.** Paper is a warm off-white, then Sepia, and Night is a warm near-black. Black is there for OLED screens.
  The highlight colours are muted, ink-like shades so text stays readable on all of them.
- **Behaving like a native app.** On phones there's a bottom tab bar with up to five tabs that each
  get an icon and a short label (that's Apple's guidance). It only hides while you scroll down a chapter, and you can turn that off. Wide screens get a sidebar instead. It respects safe
  areas, keeps touch targets at 44 pt or more, opens pickers as bottom sheets, turns animation off when the
  device asks for reduced motion, and lets you change the text size.
- **Not much motion.** Short fades and slides of 150 to 200 ms, and only when something actually moves you
  to a different place.
- **Icons drawn for this app.** One small set on a 24 px grid with a 1.6 px stroke and rounded joins.

## What I read
- Apple Human Interface Guidelines: Tab bars, Layout (safe areas) and Typography.
- Fountain Institute, "7 Signs a UI Has Been Vibe Coded"; SaaSUI, "Why SaaS UI looks AI generated";
  DEV, "What makes an app look vibe coded".
