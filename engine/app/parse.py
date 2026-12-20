"""Reads a manual and keeps, for every sentence, the exact place it came from.

Nothing here rewrites text. The output is headings, steps, warnings, fault rows
and paragraphs, each with its page and its box in points (origin top left).
"""
import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from threading import Lock

import pdfplumber
import pypdfium2 as pdfium

CODE = re.compile(r"^[A-Z]{1,3}[-\s]?\d{2,4}$")
STEP = re.compile(r"^(\d{1,2})[.)]\s+(?=\S)")
STEP_ONLY = re.compile(r"^(\d{1,2})[.)]$")
HEAD_NO = re.compile(r"^(\d{1,2}(?:\.\d{1,2}){0,3})\.?\s+(?=[^\d\s])")
WARN = [
    ("danger", re.compile(r"^(DANGER|GEFAHR|PELIGRO|PERICOLO)\b[\s:!.-]*")),
    ("warning", re.compile(r"^(WARNING|CAUTION|ATTENTION|AVERTISSEMENT|WARNUNG|VORSICHT|ACHTUNG|ADVERTENCIA|ATENCI[ÓO]N|AVVERTENZA|ATTENZIONE|OSTRZEŻENIE|WAARSCHUWING)\b[\s:!.-]*")),
    ("notice", re.compile(r"^(NOTICE|AVIS|REMARQUE|NOTE|HINWEIS|AVISO|NOTA|IMPORTANT)\b[\s:!.-]*")),
]
# Meaning of fault table columns, by the words real manuals use.
COLS = {
    "code": ("code", "défaut", "fault", "alarm", "alarme", "fehler", "error", "erreur"),
    "meaning": ("signification", "meaning", "désignation", "description", "bedeutung", "message", "symptom", "symptôme", "significado"),
    "cause": ("cause", "ursache", "causa"),
    "action": ("action", "remède", "remedy", "solution", "abhilfe", "maßnahme", "correction", "remedio", "acción"),
}


@dataclass
class Line:
    text: str
    x0: float
    top: float
    x1: float
    bottom: float
    size: float
    bold: bool
    page: int


@dataclass
class Block:
    kind: str
    text: str
    page: int
    bbox: list
    code: str | None = None
    data: dict | None = None


@dataclass
class Section:
    no: str | None
    title: str
    page: int
    blocks: list = field(default_factory=list)


PDFIUM = Lock()  # pdfium is not safe to use from two threads at once


def _clean(t):
    return re.sub(r"\s+", " ", (t or "").replace("\u00ad", "")).strip()


def _union(a, b):
    return [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]


def _ocr_words(pdf_path, index, lang):
    import pytesseract
    scale = 200 / 72
    with PDFIUM:
        doc = pdfium.PdfDocument(pdf_path)
        img = doc[index].render(scale=scale).to_pil()
        doc.close()
    langs = {"fr": "fra+eng", "de": "deu+eng"}.get(lang, "eng")
    d = pytesseract.image_to_data(img, lang=langs, output_type=pytesseract.Output.DICT)
    words = []
    for i, t in enumerate(d["text"]):
        if t.strip() and float(d["conf"][i]) > 35:
            x, y, w, h = (d[k][i] / scale for k in ("left", "top", "width", "height"))
            words.append({"text": t, "x0": x, "x1": x + w, "top": y, "bottom": y + h, "size": h, "fontname": ""})
    return words


def _lines(words, page_no, ocr):
    rows = []
    for w in sorted(words, key=lambda w: (w["top"], w["x0"])):
        mid = (w["top"] + w["bottom"]) / 2
        for r in reversed(rows[-6:]):
            if r["top"] <= mid <= r["bottom"] or abs(r["mid"] - mid) < 2.5:
                r["w"].append(w); r["top"] = min(r["top"], w["top"]); r["bottom"] = max(r["bottom"], w["bottom"])
                break
        else:
            rows.append({"top": w["top"], "bottom": w["bottom"], "mid": mid, "w": [w]})
    out = []
    for r in rows:
        ws = sorted(r["w"], key=lambda w: w["x0"])
        size = Counter()
        for w in ws:
            size[round(w["size"] * 2) / 2] += len(w["text"])
        s = sorted(w["size"] for w in ws)[len(ws) // 2] if ocr else size.most_common(1)[0][0]
        bold = sum(len(w["text"]) for w in ws if "bold" in w["fontname"].lower()) > 0.6 * sum(len(w["text"]) for w in ws)
        out.append(Line(_clean(" ".join(w["text"] for w in ws)), ws[0]["x0"], r["top"], max(w["x1"] for w in ws), r["bottom"], s, bold, page_no))
    return out


def _table_blocks(table, page_no):
    data = table.extract() or []
    if len(data) < 2:
        return []
    head = [_clean(c).lower() for c in data[0]]
    raw_head = [_clean(c) for c in data[0]]
    role = {}
    for name, keys in COLS.items():
        for i, h in enumerate(head):
            if i not in role.values() and any(k in h for k in keys):
                role[name] = i
                break
    codes = sum(bool(CODE.match(_clean(r[0]))) for r in data[1:])
    out = []
    for r, row in zip(data[1:], table.rows[1:]):
        cells = [_clean(c) for c in r]
        if not any(cells):
            continue
        bbox = list(row.bbox)
        if codes >= max(1, (len(data) - 1) * 0.6) and CODE.match(cells[0]):
            get = lambda k, d: cells[role.get(k, d)] if role.get(k, d) < len(cells) else ""
            d = {"meaning": get("meaning", 1), "cause": get("cause", 2) if len(cells) > 2 else "", "action": get("action", len(cells) - 1) if len(cells) > 2 else ""}
            if d["action"] == d["cause"]:
                d["action"] = ""
            code = re.sub(r"[-\s]", "", cells[0])
            out.append(Block("fault", " ".join([cells[0], d["meaning"] + ".", d["cause"] + ".", d["action"] + "."]).replace(" .", ""), page_no, bbox, code, d))
        else:
            pairs = [[h, c] for h, c in zip(raw_head, cells) if c]
            out.append(Block("row", _clean(": ".join([cells[0], ", ".join(c for c in cells[1:] if c)])), page_no, bbox, None, {"cells": pairs}))
    return out


def parse(pdf_path, lang="fr", max_pages=400):
    """Returns (sections, page_count, ocr_page_count)."""
    pages, ocr_pages = [], 0
    with pdfplumber.open(pdf_path) as pdf:
        if len(pdf.pages) > max_pages:
            raise ValueError(f"too_many_pages:{len(pdf.pages)}")
        for i, p in enumerate(pdf.pages):
            words = p.extract_words(extra_attrs=["size", "fontname"], use_text_flow=False, keep_blank_chars=False)
            ocr = False
            if sum(len(w["text"]) for w in words) < 15 and p.images:
                words, ocr = _ocr_words(pdf_path, i, lang), True
                ocr_pages += 1
            tables = []
            if not ocr:
                for t in p.find_tables():
                    rows = t.extract() or []
                    if len(rows) >= 2 and max(len(r) for r in rows) >= 2:
                        tables.append(t)
            inside = lambda w: any(t.bbox[0] - 1 <= (w["x0"] + w["x1"]) / 2 <= t.bbox[2] + 1 and t.bbox[1] - 1 <= (w["top"] + w["bottom"]) / 2 <= t.bbox[3] + 1 for t in tables)
            pages.append((i + 1, p.height, _lines([w for w in words if not inside(w)], i + 1, ocr), [(t.bbox[1], _table_blocks(t, i + 1)) for t in tables]))
            p.close()
    n = len(pages)

    # Running headers and footers: same words, same place, on many pages.
    seen = defaultdict(set)
    key = lambda l, h: (re.sub(r"\d+", "#", l.text), round(l.top / 4))
    for no, h, lines, _ in pages:
        for l in lines:
            if l.top < h * 0.09 or l.bottom > h * 0.91:
                seen[key(l, h)].add(no)
    drop = {k for k, v in seen.items() if len(v) >= max(3, n * 0.4)}

    sizes = Counter()
    for _, _, lines, _ in pages:
        for l in lines:
            sizes[l.size] += len(l.text)
    body = sizes.most_common(1)[0][0] if sizes else 10

    sections = [Section(None, "", 1)]
    cur = None
    prev = None

    def is_heading(l):
        if not re.search(r"[^\W\d_]{3}", l.text) or len(l.text) > 110 or any(p.match(l.text) for _, p in WARN):
            return False
        if l.size >= body * 1.17:
            return True
        return l.bold and l.size >= body * 0.98 and bool(HEAD_NO.match(l.text)) and not l.text.endswith((".", ";", ":"))

    for no, h, lines, tables in pages:
        items = [("l", l.top, l) for l in lines if key(l, h) not in drop] + [("t", top, b) for top, b in tables]
        prev = None
        for typ, _, it in sorted(items, key=lambda x: x[1]):
            if typ == "t":
                sections[-1].blocks += it
                cur = prev = None
                continue
            l = it
            box = [l.x0, l.top, l.x1, l.bottom]
            if is_heading(l):
                m = HEAD_NO.match(l.text)
                title = l.text[m.end():] if m else l.text
                last = sections[-1]
                if not m and prev and not last.blocks and last.page == no and abs(prev.size - l.size) < 0.6 and l.top - prev.bottom < l.size and last.title:
                    last.title = _clean(last.title + " " + title)
                else:
                    sections.append(Section(m.group(1) if m else None, title, no))
                cur, prev = None, l
                continue
            gap = l.top - prev.bottom if prev else 99
            s = STEP.match(l.text)
            kind, text = None, l.text
            for k, pat in WARN:
                m = pat.match(l.text)
                if m and (m.group(1).isupper()):
                    kind, text = k, l.text[m.end():]
                    break
            if not kind and s:
                want = 1 + sum(b.kind == "step" for b in sections[-1].blocks)
                if int(s.group(1)) in (want, 1) or want > 1:
                    kind, text = "step", l.text[s.end():]
            if kind:
                cur = Block(kind, text, no, box)
                sections[-1].blocks.append(cur)
            elif cur and gap < body * 0.75 and (cur.kind != "paragraph" or abs(prev.size - l.size) < 0.8):
                glue = "" if cur.text.endswith("-") and l.text[:1].islower() else " "
                cur.text = _clean((cur.text[:-1] if glue == "" else cur.text) + glue + l.text)
                cur.bbox = _union(cur.bbox, box)
            else:
                cur = Block("paragraph", text, no, box)
                sections[-1].blocks.append(cur)
            prev = l
    out = []
    for s in sections:
        s.blocks = [b for b in s.blocks if len(b.text) > 1]
        if s.blocks or s.no:
            out.append(s)
    return out, n, ocr_pages


def render_page(pdf_path, page_no, width=1240):
    with PDFIUM:
        doc = pdfium.PdfDocument(pdf_path)
        try:
            page = doc[page_no - 1]
            return page.render(scale=width / page.get_size()[0]).to_pil().convert("RGB")
        finally:
            doc.close()


def page_sizes(pdf_path):
    with PDFIUM:
        doc = pdfium.PdfDocument(pdf_path)
        try:
            return [list(p.get_size()) for p in doc]
        finally:
            doc.close()
