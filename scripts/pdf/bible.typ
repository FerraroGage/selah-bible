// Typesets a complete Bible from the app's own verified JSON.
// Inputs: --input tr=BSB  (data files are read relative to --root)
#let tr = sys.inputs.at("tr", default: "BSB")
#let idx = json("/public/data/index.json")
#let data = json("/public/data/" + tr + ".json")
#let info = idx.translations.find(t => t.id == tr)
#let es = info.lang == "es"
#let ink = rgb("#24211c")
#let accent = rgb("#8a2f24")
#let muted = rgb("#8f877b")

#set document(title: info.name, author: "Public domain")
#set text(font: "Gentium Book Plus", size: 9.6pt, fill: ink, lang: info.lang, hyphenate: true)
#set par(justify: true, leading: 0.52em, spacing: 0.62em)

#set page(
  paper: "us-letter",
  margin: (inside: 0.8in, outside: 0.65in, top: 0.85in, bottom: 0.75in),
  header: context {
    let pg = here().page()
    if pg <= 3 { return }
    let starts = query(heading.where(level: 1)).filter(h => h.location().page() == pg)
    let before = query(selector(heading.where(level: 1)).before(here()))
    let name = if starts.len() > 0 { starts.first().body } else if before.len() > 0 { before.last().body } else { none }
    set text(size: 8pt, fill: muted, tracking: 0.12em)
    if calc.even(pg) [#counter(page).display() #h(1fr) #upper(info.name)]
    else [#upper(name) #h(1fr) #counter(page).display()]
    v(-4pt)
    line(length: 100%, stroke: 0.4pt + rgb("#e4ddd0"))
  },
)

// ---------- Title page ----------
#page(header: none)[
  #v(2.4in)
  #align(center)[
    #text(size: 11pt, tracking: 0.3em, fill: muted)[#upper(if es { "La Santa Biblia" } else { "The Holy Bible" })]
    #v(14pt)
    #text(size: 30pt)[#info.name]
    #v(8pt)
    #line(length: 0.6in, stroke: 1.2pt + accent)
    #v(8pt)
    #text(size: 11pt, fill: muted)[#info.year · #info.style]
  ]
  #v(1fr)
  #align(center, text(size: 8.5pt, fill: muted)[
    #if es [Texto de dominio público.] else [This text is in the public domain.]
    #info.verses verses · #info.books.len() books · text checksum #info.sha \
    Typeset by Selah from its verified source text. Free to copy, print and share.
  ])
]

// ---------- Contents ----------
#page(header: none)[
  #text(size: 16pt)[#if es [Índice] else [Contents]]
  #v(6pt)
  #set text(size: 9.5pt)
  #columns(2, gutter: 0.3in)[
    #show outline.entry: it => link(it.element.location(), it.indented(none, [#it.body() #box(width: 1fr, repeat[.#h(3pt)]) #it.page()]))
    #outline(title: none, depth: 1)
  ]
]

// ---------- Text ----------
#let verse-num(n) = box(text(size: 6.3pt, fill: rgb("#6e665b"), weight: "bold", baseline: -2.6pt, str(n)) + h(1.2pt))
#let chapter-num(n) = box(text(size: 17pt, weight: "bold", fill: accent, baseline: -0.5pt, str(n)) + h(3pt))
#let inline(t) = {
  let parts = t.split("_")
  for (i, part) in parts.enumerate() { if calc.odd(i) { emph(part) } else { part } }
}

#show heading.where(level: 1): it => {
  set align(center)
  v(4pt)
  text(size: 7.5pt, tracking: 0.3em, fill: muted, upper(if es { "Libro de" } else { "The Book of" }))
  v(-2pt)
  text(size: 22pt, weight: "regular", it.body)
  v(2pt)
  line(length: 0.4in, stroke: 0.9pt + accent)
  v(10pt)
}

#for b in idx.books {
  if b.id in data {
    let bk = data.at(b.id)
    pagebreak(weak: true)
    heading(level: 1, b.name)
    columns(2, gutter: 0.24in, {
      for (ci, verses) in bk.c.enumerate() {
        let flags = bk.f.at(ci)
        let heading-text = if "h" in bk { bk.h.at(str(ci), default: none) } else { none }
        parbreak()
        if heading-text != none { block(above: 6pt, below: 3pt, text(size: 8.4pt, style: "italic", fill: muted, heading-text)) }
        chapter-num(ci + 1)
        for (vi, t) in verses.enumerate() {
          if t == "" { continue }
          let f = flags.at(vi, default: "-")
          if vi > 0 and (f == "p" or f == "s") { parbreak() } else if vi > 0 and f == "q" { linebreak(justify: false) }
          if vi > 0 { verse-num(vi + 1) }
          let lines = t.split("\n")
          for (li, ln) in lines.enumerate() {
            if li > 0 { linebreak(); h(0.8em) }
            inline(ln)
          }
          [ ]
        }
      }
    })
  }
}
