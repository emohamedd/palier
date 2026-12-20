"""Finds the right passage, and says so when there is none.

An exact fault code goes straight to its row. Otherwise words and meaning
(multilingual vectors) make a shortlist, then a second model reads the question
next to each passage and decides. An answer is only built from blocks of the manual, copied word for word.
"""
import math
import re

from . import db
from .embed import embed_one, rerank

CODE_IN_TEXT = re.compile(r"(?<![A-Za-z0-9])([A-Za-z]{1,3})[-\s]?(\d{2,4})(?![A-Za-z0-9])")
TS = {"fr": "french", "en": "english", "de": "german", "es": "spanish", "it": "italian", "nl": "dutch", "pt": "portuguese"}
LOCKOUT = ("consign", "lock out", "lockout", "verrouillage et étiquetage", "freischalten", "depressur")
REF = re.compile(r"\b(?:voir|see|siehe|véase|vedi|zie|selon|in|as described in)\s+(\d{1,2}\.\d{1,2}(?:\.\d{1,2})?)", re.I)

SHORTLIST = 14       # passages read by the second model
W_COVER = 5.0        # weight of the question's own words found in the passage
NO_WORDS = 1.5       # taken off when none of the question's words is in the passage
MIN_SCORE = -2.5     # below this the manual does not cover the question
CERTAIN = 0.5        # below this the answer is shown as a possible match


def codes_in(text, known):
    out = []
    for a, b in CODE_IN_TEXT.findall(text):
        c = (a + b).upper()
        if c in known and c not in out:
            out.append(c)
    return out


def looks_like_code(text):
    units = {"NM", "KG", "MM", "KW", "HZ", "ISO", "VG", "UC", "M", "V", "L", "A4", "N", "CB", "CV", "BP"}
    for a, b in CODE_IN_TEXT.findall(text):
        if a.upper() not in units:
            return (a + b).upper()
    return None


def pick_documents(model, lang):
    """Current revision only. The reader's language first, any other one after."""
    docs = db.all("select * from documents where model=%s and status='ready' and superseded_by is null order by (lang=%s) desc, (lang='en') desc, id desc", model, lang)
    if not docs:
        return []
    same = [d for d in docs if d["lang"] == docs[0]["lang"]]
    return same


def shortlist(doc_ids, text, lang):
    """Every procedure, fault row, table row and paragraph that could answer, best first."""
    v = embed_one(text)
    cfg = TS.get(lang, "simple")
    rows = db.all("""
      select c.id, c.kind, c.ord, c.page, c.bbox, c.text, c.data, c.code, c.document_id, c.section_id, s.no, s.title,
             tsvector_to_array(c.tsv) lex, 1 - (c.embedding <=> %s) sim, 1 - (s.embedding <=> %s) title_sim
      from chunks c join sections s on s.id = c.section_id where c.document_id = any(%s) order by c.document_id, c.ord""", v, v, doc_ids)
    asked = set(db.one("select tsvector_to_array(to_tsvector(%s::regconfig, unaccent(%s))) t", cfg, text)["t"])
    with_steps = {r["section_id"] for r in rows if r["kind"] == "step"}
    cands, procs = [], {}
    for r in rows:
        r["sim"], r["title_sim"] = float(r["sim"]), float(r["title_sim"] or 0)
        if r["section_id"] in with_steps:
            p = procs.setdefault(r["section_id"], {"type": "procedure", "section_id": r["section_id"], "no": r["no"], "title": r["title"], "page": r["page"],
                                                   "document_id": r["document_id"], "lex": set(), "sim": r["title_sim"], "read": r["title"], "best": None, "blocks": []})
            p["lex"] |= set(r["lex"])
            p["sim"] = max(p["sim"], 0.85 * r["sim"])
            p["blocks"].append(r)
        elif len(r["text"]) > 25 or r["kind"] in ("row", "fault"):
            cands.append({"type": r["kind"], "section_id": r["section_id"], "no": r["no"], "title": r["title"], "page": r["page"], "document_id": r["document_id"],
                          "lex": set(r["lex"]), "sim": r["sim"], "read": f"{r['title']}. {r['text']}" if r["kind"] == "row" else r["text"], "block": r})
    # A repair is easier to recognise with the symptoms the fault table links to it.
    by_no = {(p["document_id"], p["no"]): p for p in procs.values()}
    for r in rows:
        if r["kind"] == "fault" and (m := REF.search(r["text"])) and (p := by_no.get((r["document_id"], m.group(1)))):
            p["read"] += f". {r['data']['meaning']}. {r['data']['cause']}"
            p["lex"] |= set(r["lex"])
    cands += procs.values()
    n = len(cands)
    weight = {t: math.log(1 + n / (1 + sum(t in c["lex"] for c in cands))) for t in asked}
    total = sum(weight.values()) or 1
    for c in cands:
        c["cover"] = sum(w for t, w in weight.items() if t in c["lex"]) / total
        c["hits"] = sum(t in c["lex"] for t in asked)
        for b in c.get("blocks", ()):
            b["near"] = b["sim"] + 0.6 * sum(w for t, w in weight.items() if t in b["lex"]) / total
    cands.sort(key=lambda c: -(c["sim"] + 0.6 * c["cover"]))
    return cands


def rank(doc_ids, text, lang):
    cands = shortlist(doc_ids, text, lang)[:SHORTLIST]
    reads = [c["read"] for c in cands]
    # A procedure is also judged on its most likely step: a question about a
    # torque or a tool is answered there, not in the title.
    steps = [(c, max((b for b in c["blocks"] if b["kind"] == "step"), key=lambda b: b["near"])) for c in cands if c["type"] == "procedure"]
    scores = rerank(text, reads + [f"{c['title']}. {b['text']}" for c, b in steps])
    for c, s in zip(cands, scores):
        c["read_score"] = s
    for (c, b), s in zip(steps, scores[len(cands):]):
        if s > c["read_score"]:
            c["read_score"], c["best"] = s, b["id"]
    for c in cands:
        c["score"] = c["read_score"] + W_COVER * c["cover"] - (NO_WORDS if not c["hits"] else 0)
    return sorted(cands, key=lambda c: -c["score"])


def _blocks(section_id):
    return db.all("select id, kind, ord, page, bbox, text, data, code, document_id, section_id from chunks where section_id=%s order by ord", section_id)


def _cite(b):
    return {"id": b["id"], "kind": b["kind"], "text": b["text"], "page": b["page"], "bbox": [round(x, 1) for x in b["bbox"]],
            "document_id": b["document_id"], "code": b["code"], "data": b["data"]}


def _section_by_no(doc_id, no):
    return db.one("select * from sections where document_id=%s and no=%s order by ord limit 1", doc_id, no)


def _section(sid):
    return db.one("select * from sections where id=%s", sid)


def _lockout_for(doc_id, blocks, sec):
    """Follows the manual's own reference to its lockout procedure."""
    for b in blocks:
        if b["kind"] in ("danger", "warning") or (b["kind"] == "step" and any(w in b["text"].lower() for w in LOCKOUT)):
            m = REF.search(b["text"])
            if m and any(w in b["text"].lower() for w in LOCKOUT):
                target = _section_by_no(doc_id, m.group(1))
                if target and target["id"] != sec["id"]:
                    steps = [_cite(x) for x in _blocks(target["id"]) if x["kind"] == "step"]
                    if steps:
                        return {"no": target["no"], "title": target["title"], "page": target["page"], "steps": steps}
    return None


def procedure(section):
    blocks = _blocks(section["id"])
    return {
        "no": section["no"], "title": section["title"], "page": section["page"], "document_id": section["document_id"],
        "intro": [_cite(b) for b in blocks if b["kind"] == "paragraph"],
        "warnings": [_cite(b) for b in blocks if b["kind"] in ("danger", "warning", "notice")],
        "steps": [_cite(b) for b in blocks if b["kind"] == "step"],
        "rows": [_cite(b) for b in blocks if b["kind"] in ("row", "fault")],
        "lockout": _lockout_for(section["document_id"], blocks, section),
    }


def notes_for(model, text, code=None, limit=2):
    v = embed_one(text)
    rows = db.all("""select n.id, n.title, n.symptom, n.fix, n.reviewed_at, a.name author, r.name reviewer, 1-(n.embedding <=> %s) sim
        from notes n left join users a on a.id=n.author_id left join users r on r.id=n.reviewer_id
        where n.model=%s and n.status='approved' and n.embedding is not null""", v, model)
    keep = [r for r in rows if float(r["sim"]) > 0.5 or (code and code in (r["symptom"] + r["title"]).upper().replace(" ", ""))]
    keep.sort(key=lambda r: -float(r["sim"]))
    for r in keep:
        r["sim"] = round(float(r["sim"]), 3)
        r["reviewed_at"] = r["reviewed_at"].isoformat() if r["reviewed_at"] else None
    return keep[:limit]


def answer(model, text, lang):
    text = re.sub(r"\s+", " ", text).strip()
    docs = pick_documents(model, lang)
    base = {"outcome": "none", "score": 0.0, "documents": [{k: d[k] for k in ("id", "title", "lang", "revision", "pages")} for d in docs],
            "fault": None, "procedure": None, "passages": [], "notes": [], "reason": None, "closest": []}
    if not docs:
        return base | {"reason": "no_document"}
    ids, dlang = [d["id"] for d in docs], docs[0]["lang"]
    known = {r["code"] for r in db.all("select distinct code from chunks where document_id = any(%s) and code is not null", ids)}
    found = codes_in(text, known)

    if found:
        fault = db.one("select * from chunks where document_id=any(%s) and code=%s and kind='fault' order by document_id desc limit 1", ids, found[0])
        base |= {"outcome": "fault", "score": 1.0, "fault": _cite(fault), "notes": notes_for(model, text + " " + fault["text"], found[0])}
        base["other_codes"] = found[1:]
        ref = REF.search(fault["text"])
        sec = _section_by_no(fault["document_id"], ref.group(1)) if ref else None
        if sec:
            base["procedure"] = procedure(sec)
        return base

    asked = looks_like_code(text)
    bare = CODE_IN_TEXT.sub(" ", text)
    # Same family of codes, a code of another machine, or nothing but a code.
    if asked and known and asked not in known and (
            any(asked[:1] == k[:1] for k in known) or not re.search(r"[^\W\d_]{3}", bare)
            or db.one("select 1 x from chunks where kind='fault' and code=%s limit 1", asked)):
        near = sorted(known)
        return base | {"reason": "unknown_code", "code": asked, "known_codes": near, "notes": notes_for(model, text, asked)}

    ranked = rank(ids, text, dlang)
    top = ranked[0]
    base["score"] = round(top["score"], 2)
    base["notes"] = notes_for(model, text)
    seen = []
    for r in sorted(ranked, key=lambda r: r["type"] != "procedure"):
        if r["no"] and r["no"] not in [x["no"] for x in seen]:
            seen.append({k: r[k] for k in ("no", "title", "page", "document_id")})
    base["closest"] = [x for x in seen if x["no"] != top["no"]][:3]
    base["uncertain"] = top["score"] < CERTAIN
    if top["score"] < MIN_SCORE and not (top["cover"] > 0.75 and top["hits"] >= 2):
        base["closest"] = seen[:3]
        return base | {"reason": "not_covered"}

    if top["type"] == "procedure":
        return base | {"outcome": "procedure", "procedure": procedure(_section(top["section_id"])), "best_step": top["best"]}
    if top["type"] == "fault":
        # A symptom that matches a row of the fault table, which names the repair.
        b = top["block"]
        ref = REF.search(b["text"])
        sec = _section_by_no(b["document_id"], ref.group(1)) if ref else None
        return base | {"outcome": "fault", "fault": _cite(b), "guessed": True, "procedure": procedure(sec) if sec else None}
    good = [r for r in ranked if r["type"] != "procedure" and r["score"] >= max(top["score"] - 3, MIN_SCORE)][:3] or [top]
    return base | {"outcome": "info", "passages": [_cite(r["block"]) | {"section": f"{r['no']} {r['title']}" if r["no"] else r["title"]} for r in good]}
