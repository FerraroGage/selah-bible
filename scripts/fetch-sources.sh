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
  $J/CPDV.json $J/Rotherham.json $J/VulgClementine.json $J/DutSVV.json $J/NlCanisius1939.json $J/KJVA.json $J/OEB.json $J/Wycliffe.json \
  $J/AKJV.json $J/UKJV.json $J/ACV.json $J/Twenty.json $J/SpaRV1865.json $J/FreCrampon.json $J/FreJND.json $J/GerSch.json $J/GerElb1905.json \
  $J/GerMenge.json $J/JapBungo.json $J/BurJudson.json $J/Mg1865.json $J/GreVamvas.json $J/CzeBKR.json $J/HebModern.json $J/FinPR.json \
  $J/FinBiblia.json $J/SloChraska.json $J/LvGluck8.json $J/Esperanto.json $J/WLC.json $J/CSlElizabeth.json $J/Peshitta.json
get world-english-bible TehShrike/world-english-bible 68669ba3be9719ae4d1135b19d9e0b6587b7c356 /json/
get ebible BibleNLP/ebible 2bde52b4c2cfd7056cf4ed07c48969647df79744 '/metadata/*.vrs' /metadata/vref.txt \
  /corpus/eng-engwmb.txt /corpus/eng-eng_rv.txt /corpus/eng-engfbv.txt /corpus/arb-arb_vd.txt /corpus/eng-eng_t4t.txt /corpus/eng-engtcent.txt \
  /corpus/eng-engtnt.txt /corpus/yor-yor.txt /corpus/pol-polsz.txt /corpus/lin-lin.txt /corpus/nld-nld1939.txt /corpus/twi-twi.txt \
  /corpus/nya-nya.txt /corpus/hun-hun.txt /corpus/hat-hatbsa.txt /corpus/ces-ceslb.txt /corpus/sna-sna.txt /corpus/lug-lug.txt \
  /corpus/kik-kik.txt /corpus/ckb-ckb.txt /corpus/nob-noblb.txt /corpus/luo-luo.txt /corpus/ewe-ewe.txt /corpus/isl-isl.txt \
  /corpus/grc-grcbyz.txt
get open-bibles seven1m/open-bibles 3c3298f0e12b14f279c3080851e07745d8403d0a
get bible-api wldeh/bible-api 1d6987e268fcadb1e96ceb487e3d365a5e837f4a \
  /bibles/en-fbv/ /bibles/en-lsv/ /bibles/en-ojps/
get Bible-wmb aruljohn/Bible-wmb ea235c0e441888ab6c5c3b74c2f696864a04a0a0
get ENG-B-ULB2019-cc-PSFM BibleCorps/ENG-B-ULB2019-cc-PSFM 9b9a248ccac9b1e1a4129c85ef3819b2b4421459
get ENG-B-LEB2012-cc-USFM BibleCorps/ENG-B-LEB2012-cc-USFM dbb3ba6099e7e87ebf07fc75496bb7014bc73a0b
get FRA-B-LSG1910-PD-UBS BibleCorps/FRA-B-LSG1910-PD-UBS 0a17bedd1c7ce26745bd6ca99c56224b5f9d647b
get HIN-B-ULB2019-cc-PSFM BibleCorps/HIN-B-ULB2019-cc-PSFM 59e2e06a642a59765e299071ed46069df45ca26c
get Holy-Bible-XML-Format Beblia/Holy-Bible-XML-Format 61622da8959f66266a977e50effd9534e9093384 \
  /Dutch1939Bible.xml /BurmeseBible.xml /UrduUCVBible.xml /Italian1649Bible.xml /Yoruba2014Bible.xml /Ukrainian1905Bible.xml \
  /TwiAkuapemBible.xml /Chewa2016Bible.xml /HaitianBSABible.xml /ShonaBDSCBible.xml /LugandaEEEEBible.xml /SerbianBible.xml \
  /SerbianLatinBible.xml /Kikuyu2013Bible.xml /KurdishBible.xml /Luo2020Bible.xml /Ewe2020Bible.xml
get ENG-B-WEBBE2020-pd-Johnson BibleCorps/ENG-B-WEBBE2020-pd-Johnson e590d54e36dfba757dca2fd49ce44b1bad53d441
get modern-brenton-septuagint curran-gehring/modern-brenton-septuagint b03adcc6734f60d4eb8ca8302bbc3a48cd5be32e /data/source/usfm/
get aq-BiblicaOpenChineseContemporary2023Simplified BibleAquifer/BiblicaOpenChineseContemporary2023Simplified 9ff83f2c189f6c585428ec1bd70f1e057f47b2e4 '/*/usfm/*'
get aq-BiblicaOpenChineseContemporary2023Traditional BibleAquifer/BiblicaOpenChineseContemporary2023Traditional a6b74c887275e7594a635c703f59fb2032bd885d '/*/usfm/*'
get aq-IndianRevisedVersion BibleAquifer/IndianRevisedVersion 1c69b5fc28b12b85aada7bdba5b5efa7d967d035 '/*/usfm/*'
get aq-OpenHindiContemporaryVersion BibleAquifer/OpenHindiContemporaryVersion 9b7e57bb9cf3fa3bdd9999853d88741c916fb67c '/*/usfm/*'
get aq-BiblicaOpenNewArabicVersion2012 BibleAquifer/BiblicaOpenNewArabicVersion2012 b82bd7327c205053b529219dddd6d89cb71a6e2e '/*/usfm/*'
get fbi-Bengali FreeBiblesIndia/Bengali_Bible f4c4d792daaf4290124ee3f311e6000b46b3729b /usfm/
get aq-BiblicaOpenIndonesianContemporaryNewTestament2025 BibleAquifer/BiblicaOpenIndonesianContemporaryNewTestament2025 6d710341bf5c1dc1e9a7c92137f402b9c7a859d4 '/*/usfm/*'
get fbi-Urdu_Devanagari FreeBiblesIndia/Urdu_Devanagari_Bible 552d618b5b2cb829eb52fa872a0cd405ed9615b5 /usfm/
get fbi-Marathi FreeBiblesIndia/Marathi_Bible f3381e0c43b3a5b18e5143ea2ed08da796087e86 /usfm/
get aq-BiblicaOpenVietnameseContemporaryBible2015 BibleAquifer/BiblicaOpenVietnameseContemporaryBible2015 f5c69ed5ce15bbc9a3ed57e209d39f17fa1a0be3 '/*/usfm/*'
get fbi-Telugu FreeBiblesIndia/Telugu_Bible fb67d05045e73ece8a1dd64e57112442db44601a /usfm/
get aq-BiblicaOpenHausaContemporaryBible2020 BibleAquifer/BiblicaOpenHausaContemporaryBible2020 f39bc1ca00b2a36baeed3f0334dc368d8ee4adca '/*/usfm/*'
get aq-OpenKiswahiliContemporaryVersion BibleAquifer/OpenKiswahiliContemporaryVersion d4b81790233ef2ab2510832980362861b4d9e79b '/*/usfm/*'
get FIL-B-ULB2019-cc BibleCorps/FIL-B-ULB2019-cc 425abaef120e4bdb36e4a5f57b21a93d2cf37f9c
get fbi-Tamil FreeBiblesIndia/Tamil_Bible c4f4695592040f2dde010a9e1192d36690376342 /usfm/
get aq-BiblicaOpenPersianContemporaryBible2022 BibleAquifer/BiblicaOpenPersianContemporaryBible2022 6932b32bd1ecd3c5ce52472753ae16a32dbc0b6d '/*/usfm/*'
get fbi-Gujarati FreeBiblesIndia/Gujarati_Bible 8d5077de5dbe0fbb75ffc3e0aea80f456a7de5a4 /usfm/
get fbi-Kannada FreeBiblesIndia/Kannada_Bible 4533092199a4b5069c4319558b23d80c62924984 /usfm/
get fbi-Odiya FreeBiblesIndia/Odiya_Bible 04d25a192b1bf10ca41747eb979f7f83574cd70a /usfm/
get fbi-Malayalam FreeBiblesIndia/Malayalam_Bible 2f1c62bcd06158a1f5f13cc1fcaa2f8fac1fc2c2 /usfm/
get aq-BiblicaOpenIgboContemporaryBible2020 BibleAquifer/BiblicaOpenIgboContemporaryBible2020 c28b690a3013b36d5eb50b6cabd5a2d3cc006f5a '/*/usfm/*'
get aq-BiblicaOpenNepaliContemporaryVersion BibleAquifer/BiblicaOpenNepaliContemporaryVersion 1ec635c859b7c1bfe5af7752a19073e20dbb01e8 '/*/usfm/*'
get fbi-Punjabi FreeBiblesIndia/Punjabi_Bible 5b082ec620e2ce47349f1d5caa9148ae45e4bb98 /usfm/
get fbi-Assamese FreeBiblesIndia/Assamese_Bible ce37e6250eb4b72626cee48112b16fbff79a193b /usfm/
get CEB-B-ULB2019-CC-PSFM BibleCorps/CEB-B-ULB2019-CC-PSFM c6af0229865290ebf8e3ba1892403ec2fc841786
get ILO-B-ULB2019-cc-PSFM BibleCorps/ILO-B-ULB2019-cc-PSFM 4b0a21fe90b1d5e62a3010840769eaf86e21aae1
get aq-OpenBislamaBibleRevised BibleAquifer/OpenBislamaBibleRevised 079e4c487a609d0988b1752bb4c9a4151335122b '/*/usfm/*'
get septuaginta Rookie2401/septuaginta fd734a56fc93c63294d6d795efe09f44f93c7c60 /data/el/
get aq-SBLGNT BibleAquifer/SBLGNT 38ab317c783f47e607e5c4c3e7c43d719e2d8eee '/*/usfm/*'

node scripts/build-data.mjs "$SRC"
node scripts/check-content.ts
