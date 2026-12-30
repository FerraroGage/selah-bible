# The Bible texts

The code is MIT. The texts are not covered by that: most are in the public domain, and the ones that aren't keep the licenses below.
`scripts/fetch-sources.sh` downloads every source at the exact version used and rebuilds `public/data`.

| | Translation | Language | License | Source on GitHub |
|---|---|---|---|---|
| KJV | King James Version, 1769 | English | Public domain | scrollmapper/bible_databases |
| WEB | World English Bible, 2020 | English | Public domain | TehShrike/world-english-bible |
| ASV | American Standard Version, 1901 | English | Public domain | scrollmapper/bible_databases |
| BSB | Berean Standard Bible, 2022 | English | Public domain | scrollmapper/bible_databases |
| WMB | World Messianic Bible, 2020 | English | Public domain | aruljohn/Bible-wmb |
| RV | Revised Version, 1885 | English | Public domain | BibleNLP/ebible |
| DRC | Douay-Rheims (Challoner), 1752 | English | Public domain | scrollmapper/bible_databases |
| BBE | Bible in Basic English, 1965 | English | Public domain | scrollmapper/bible_databases |
| FBV | Free Bible Version, 2018 | English | CC BY-SA 4.0. © 2018 Jonathan Gallagher, Free Bible Ministry. [Source](https://ebible.org/details.php?id=engfbv) | BibleNLP/ebible, gaps from wldeh/bible-api |
| GNV | Geneva Bible, 1599 | English | Public domain | scrollmapper/bible_databases |
| LSV | Literal Standard Version, 2020 | English | CC BY-SA 4.0. © 2020 Covenant Press and the Covenant Christian Coalition. [Source](https://ebible.org/details.php?id=englsv) | wldeh/bible-api |
| ULB | Unlocked Literal Bible, 2017 | English | CC BY-SA 4.0. © 2017 Door43 World Missions Community. [Source](https://ebible.org/details.php?id=engULB) | BibleCorps/ENG-B-ULB2019-cc-PSFM |
| DBY | Darby Translation, 1890 | English | Public domain | seven1m/open-bibles |
| YLT | Young’s Literal Translation, 1898 | English | Public domain | scrollmapper/bible_databases |
| WBT | Webster Bible, 1833 | English | Public domain | scrollmapper/bible_databases |
| JPS | JPS Tanakh 1917, 1917 | English | Public domain | wldeh/bible-api |
| LEB | Lexham English Bible, 2012 | English | Free to share, not to sell. Scripture quotations marked ([LEB](https://www.lexhamenglishbible.com)) are from the [Lexham English Bible](https://www.lexhamenglishbible.com). Copyright 2012 [Logos Bible Software](https://www.logos.com). Lexham is a registered trademark of Logos Bible Software. [Source](https://lexhampress.com/LEB-License) | BibleCorps/ENG-B-LEB2012-cc-USFM |
| NHEB | New Heart English Bible, 2010 | English | Public domain | scrollmapper/bible_databases |
| CPDV | Catholic Public Domain Version, 2009 | English | Public domain | scrollmapper/bible_databases |
| EBR | Rotherham’s Emphasized Bible, 1902 | English | Public domain | scrollmapper/bible_databases |
| CUVS | Chinese Union Version, simplified, 1919 | Chinese | Public domain | seven1m/open-bibles |
| CUV | Chinese Union Version, traditional, 1919 | Chinese | Public domain | seven1m/open-bibles |
| HULB | Hindi Unlocked Literal Bible, 2019 | Hindi | CC BY-SA 4.0. © 2019 Door43 World Missions Community. [Source](https://github.com/BibleCorps/HIN-B-ULB2019-cc-PSFM) | BibleCorps/HIN-B-ULB2019-cc-PSFM |
| RV1909 | Reina-Valera 1909, 1909 | Spanish | Public domain | scrollmapper/bible_databases |
| VBL | Versión Biblia Libre, 2020 | Spanish | CC BY-SA 4.0. © 2018–2020 Jonathan Gallagher y Shelly Barrios de Avila. [Source](https://ebible.org/details.php?id=spavbl) | seven1m/open-bibles |
| SVD | Smith & Van Dyck Bible, 1865 | Arabic | Public domain | BibleNLP/ebible |
| LSG | Louis Segond 1910, 1910 | French | Public domain | BibleCorps/FRA-B-LSG1910-PD-UBS |
| BLIVRE | Bíblia Livre, 2018 | Portuguese | CC BY 3.0 BR. © 2018 Diego Santos, Mario Sérgio e Marco Teles. [Source](https://ebible.org/details.php?id=porbr2018) | seven1m/open-bibles |
| SYN | Russian Synodal Bible, 1876 | Russian | Public domain | seven1m/open-bibles |
| LUT | Luther Bible 1912, 1912 | German | Public domain | seven1m/open-bibles |
| VIE | Vietnamese Bible (Cadman), 1934 | Vietnamese | Public domain | seven1m/open-bibles |
| ADB | Ang Dating Biblia, 1905 | Tagalog | Public domain | seven1m/open-bibles |
| RIV | Riveduta, 1927 | Italian | Public domain | seven1m/open-bibles |
| BG | Gdańsk Bible, 1632 | Polish | Public domain | seven1m/open-bibles |
| SV | Statenvertaling, 1637 | Dutch | Public domain | seven1m/open-bibles |
| VULG | Clementine Vulgate, 1592 | Latin | Public domain | scrollmapper/bible_databases |

## What was changed
The wording is unchanged. Footnotes, cross-references and editors' brackets were left out. Where a text numbers verses in its own way, the verses were
moved to the English (King James) numbers so a reference finds the same verse in every translation; a verse that is joined to its neighbor stays joined.
Words the translators supplied are kept in italics where the source marks them. The Douay-Rheims, CPDV and Vulgate keep their own numbers.
"World Messianic Bible" is a trademark of eBible.org, and "Lexham" of Logos Bible Software.

## How the list is sorted
- **English** follows how often each text was read or downloaded on eBible.org in the year to December 27, 2026, from
  [its public counts](https://ebible.org/metrics/). Those include some automated traffic. The King James goes first because it is the only one here
  among the [ten best-selling translations](https://christianbookexpo.com/bestseller/translations.php?id=0225) in US stores (February 2025).
  The Lexham, New Heart, CPDV and Rotherham aren't counted there, so they come last.
- **Other languages** follow how many people speak each one, by Ethnologue's totals.

## What isn't here
- NIV, ESV, NLT, NKJV, CSB, NASB, NRSV and The Message are under copyright, and their publishers don't let other apps bundle the text.
- The NET Bible's terms cover quotations, not clearly a whole Bible in an app.
- A Korean, a Japanese, an Indonesian and a Swahili Bible were looked at and left out, because the rights were unclear or the free copies had missing verses.
