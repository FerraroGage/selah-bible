#!/usr/bin/env bash
# Re-downloads the public-domain source texts and rebuilds public/data.
# Only needed to update the texts; the built data is committed to the repository.
set -euo pipefail
SRC="${1:-$(mktemp -d)}"
git clone --depth 1 --filter=blob:none --sparse https://github.com/scrollmapper/bible_databases.git "$SRC/bible_databases"
git -C "$SRC/bible_databases" sparse-checkout set --no-cone \
  /formats/json/KJV.json /formats/json/BSB.json /formats/json/ASV.json /formats/json/YLT.json /formats/json/BBE.json \
  /formats/json/DRC.json /formats/json/Geneva1599.json /formats/json/Webster.json /formats/json/NHEB.json /formats/json/SpaRV.json
git clone --depth 1 https://github.com/TehShrike/world-english-bible.git "$SRC/world-english-bible"
node scripts/build-data.mjs "$SRC/bible_databases/formats/json" "$SRC/world-english-bible/json"
node scripts/check-content.ts
