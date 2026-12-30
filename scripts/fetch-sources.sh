#!/usr/bin/env bash
# Downloads the source texts, each at the exact version Selah was built from, and rebuilds public/data.
# Only needed to update the texts; the built data is committed to the repository.
set -euo pipefail
SRC="${1:-$(mktemp -d)}"

# get <folder> <repository> <commit> [path ...]: only the listed paths, or everything
get() {
  local dir="$SRC/$1" url="https://github.com/$2.git" at="$3"; shift 3
  git init -q "$dir"
  git -C "$dir" remote add origin "$url"
  if [ $# -gt 0 ]; then git -C "$dir" sparse-checkout set --no-cone "$@"; fi
  git -C "$dir" fetch -q --depth 1 --filter=blob:none origin "$at"
  git -C "$dir" checkout -q FETCH_HEAD
}

J=/formats/json
get bible_databases scrollmapper/bible_databases 59b18c5af5845728c275d5b7178ad0d024172b1f \
  $J/KJV.json $J/BSB.json $J/ASV.json $J/YLT.json $J/BBE.json $J/DRC.json $J/Geneva1599.json $J/Webster.json $J/NHEB.json $J/SpaRV.json \
  $J/CPDV.json $J/Rotherham.json $J/VulgClementine.json
get world-english-bible TehShrike/world-english-bible 68669ba3be9719ae4d1135b19d9e0b6587b7c356 /json/
get ebible BibleNLP/ebible 2bde52b4c2cfd7056cf4ed07c48969647df79744 '/metadata/*.vrs' /metadata/vref.txt \
  /corpus/eng-engwmb.txt /corpus/eng-eng_rv.txt /corpus/eng-engfbv.txt /corpus/arb-arb_vd.txt
get open-bibles seven1m/open-bibles 3c3298f0e12b14f279c3080851e07745d8403d0a
get bible-api wldeh/bible-api 1d6987e268fcadb1e96ceb487e3d365a5e837f4a \
  /bibles/en-fbv/ /bibles/en-lsv/ /bibles/en-ojps/
get Bible-wmb aruljohn/Bible-wmb ea235c0e441888ab6c5c3b74c2f696864a04a0a0
get ENG-B-ULB2019-cc-PSFM BibleCorps/ENG-B-ULB2019-cc-PSFM 9b9a248ccac9b1e1a4129c85ef3819b2b4421459
get ENG-B-LEB2012-cc-USFM BibleCorps/ENG-B-LEB2012-cc-USFM dbb3ba6099e7e87ebf07fc75496bb7014bc73a0b
get FRA-B-LSG1910-PD-UBS BibleCorps/FRA-B-LSG1910-PD-UBS 0a17bedd1c7ce26745bd6ca99c56224b5f9d647b
get HIN-B-ULB2019-cc-PSFM BibleCorps/HIN-B-ULB2019-cc-PSFM 59e2e06a642a59765e299071ed46069df45ca26c

node scripts/build-data.mjs "$SRC"
node scripts/check-content.ts
