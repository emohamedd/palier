import hashlib
from pathlib import Path

from . import config, db
from .embed import embed
from .parse import parse
from .search import TS


def path_of(doc):
    return config.DATA_DIR / "documents" / f"{doc['sha256']}.pdf"


def store(raw: bytes) -> str:
    sha = hashlib.sha256(raw).hexdigest()
    p = config.DATA_DIR / "documents" / f"{sha}.pdf"
    p.parent.mkdir(parents=True, exist_ok=True)
    if not p.exists():
        p.write_bytes(raw)
    return sha


def ingest(doc_id):
    doc = db.one("select * from documents where id=%s", doc_id)
    try:
        sections, pages, ocr = parse(str(path_of(doc)), doc["lang"], config.MAX_PAGES)
        rows, titles = [], []
        for i, s in enumerate(sections):
            titles.append(s.title or doc["title"])
            for b in s.blocks:
                rows.append((i, b))
        if not rows:
            raise ValueError("no_text")
        tv = embed(titles)
        bv = embed([f"{titles[i]}. {b.text}" if b.kind != "fault" else b.text for i, b in rows])
        cfg = TS.get(doc["lang"], "simple")
        with db.tx() as c:
            c.execute("delete from sections where document_id=%s", (doc_id,))
            ids = [c.execute("insert into sections(document_id,no,title,page,ord,embedding) values (%s,%s,%s,%s,%s,%s) returning id",
                             (doc_id, s.no, titles[i], s.page, i, tv[i])).fetchone()["id"] for i, s in enumerate(sections)]
            from psycopg.types.json import Json
            with c.cursor() as cur:
                cur.executemany(
                    """insert into chunks(document_id,section_id,kind,ord,page,bbox,text,data,code,embedding,tsv)
                       values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,to_tsvector(%s::regconfig, unaccent(%s)))""",
                    [(doc_id, ids[i], b.kind, n, b.page, [float(x) for x in b.bbox], b.text, Json(b.data) if b.data else None, b.code, bv[n], cfg,
                      f"{titles[i]} {b.text}") for n, (i, b) in enumerate(rows)])
            c.execute("update documents set status='ready', pages=%s, ocr_pages=%s, error=null where id=%s", (pages, ocr, doc_id))
            # A newer revision replaces the older ones, which stay readable.
            c.execute("""update documents set superseded_by=%s where model=%s and lang=%s and lower(title)=lower(%s) and id<>%s and id<%s and superseded_by is null""",
                      (doc_id, doc["model"], doc["lang"], doc["title"], doc_id, doc_id))
    except Exception as e:  # shown to the manager with a way out
        msg = str(e)
        code = msg if msg.startswith(("too_many_pages", "no_text")) else "unreadable"
        db.run("update documents set status='failed', error=%s where id=%s", code, doc_id)
