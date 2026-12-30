"""Builds the print-ready PDFs and verifies each one. Eleven translations have one: a PDF is about 9 MB,
and the website is published whole each time, so a PDF for all of them would be too much to carry.

Verification, per file:
  * the PDF opens and has a sane page count;
  * the first verse of Genesis and the last verse of Revelation (or Malachi/whatever the
    translation's last book is) are present in the extracted text;
  * 40 verses picked at random across the whole Bible are found in the extracted text;
  * a SHA-256 checksum is recorded in public/pdf/manifest.json.
Usage: python3 scripts/pdf/build_pdfs.py [--verify-only] [TR ...]
"""
import hashlib, json, random, re, sys, time, pathlib
import typst
from pypdf import PdfReader

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "pdf"
OUT.mkdir(parents=True, exist_ok=True)
FONTS = str(ROOT / "scripts" / "pdf" / "fonts")
index = json.loads((ROOT / "public/data/index.json").read_text())
PDFS = ["KJV", "WEB", "ASV", "BSB", "DRC", "BBE", "GNV", "YLT", "WBT", "NHEB", "RV1909"]
VERIFY_ONLY = "--verify-only" in sys.argv
wanted = [a for a in sys.argv[1:] if not a.startswith("--")] or PDFS

def norm(s: str) -> str:
    s = re.sub(r"\s*\u00ad\s*", "", s.replace("_", ""))   # soft hyphens inserted at line breaks
    s = re.sub(r"-\s*\n\s*", "", s)           # rejoin hyphenated line breaks
    s = re.sub(r"[^\w]+", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()

def probe(text: str) -> str:
    """A distinctive run of words from the middle of a verse (avoids verse-number collisions)."""
    w = norm(text).split()
    if len(w) <= 6: return " ".join(w)
    mid = len(w) // 2
    return " ".join(w[max(0, mid - 3): mid + 3])

manifest_path = OUT / "manifest.json"
manifest = {m["id"]: m for m in (json.loads(manifest_path.read_text()) if manifest_path.exists() else [])}
ok_all = True
for t in index["translations"]:
    tr = t["id"]
    if tr not in wanted: continue
    out = OUT / f"selah-{tr.lower()}.pdf"
    t0 = time.time()
    if not VERIFY_ONLY: typst.compile(str(ROOT / "scripts/pdf/bible.typ"), output=str(out), root=str(ROOT),
                  font_paths=[FONTS], sys_inputs={"tr": tr})
    data = json.loads((ROOT / f"public/data/{tr}.json").read_text())
    reader = PdfReader(str(out))
    pages = len(reader.pages)
    full = norm(" ".join((p.extract_text() or "") for p in reader.pages))
    books = [b["id"] for b in index["books"] if b["id"] in data]
    verses = [(b, ci, vi, v) for b in books for ci, ch in enumerate(data[b]["c"]) for vi, v in enumerate(ch) if v]
    checks = [verses[0], verses[-1]] + random.Random(tr).sample(verses, 40)
    missing = [f"{b} {c+1}:{v+1}" for b, c, v, txt in checks if probe(txt) not in full]
    sha = hashlib.sha256(out.read_bytes()).hexdigest()
    status = "OK" if not missing and pages > 300 else "FAILED"
    ok_all &= status == "OK"
    print(f"{tr:7} {status} pages={pages} size={out.stat().st_size/1e6:.1f}MB time={time.time()-t0:.0f}s missing={missing[:5]}")
    manifest[tr] = {"id": tr, "name": t["name"], "file": out.name, "bytes": out.stat().st_size, "pages": pages,
                    "sha256": sha, "verses": t["verses"], "verified": status == "OK"}

order = [t["id"] for t in index["translations"]]
manifest_path.write_text(json.dumps([manifest[k] for k in order if k in manifest and manifest[k]["verified"]], indent=1))
sys.exit(0 if ok_all else 1)
