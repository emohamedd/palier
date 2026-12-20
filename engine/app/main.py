import io
import re
import secrets
import time
from contextlib import asynccontextmanager
from datetime import date

import segno
from fastapi import BackgroundTasks, Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from PIL import Image, ImageOps
from psycopg.types.json import Json
from pydantic import BaseModel, Field

from . import config, db, llm, search
from .embed import embed_one, model as load_model, reader
from .ingest import ingest, path_of, store
from .parse import page_sizes, render_page
from .security import check_password, close_session, limit, manager, open_session, user


@asynccontextmanager
async def life(_):
    db.start()
    load_model()
    reader()
    embed_one("prêt")
    if config.SEED_DEMO:
        from .seed import seed
        seed()
    # A restart during a reading would leave a manual stuck.
    for d in db.all("select id from documents where status='processing'"):
        ingest(d["id"])
    yield
    db.stop()


app = FastAPI(title="Palier", lifespan=life, docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None)


@app.middleware("http")
async def same_origin(request: Request, call_next):
    """Cookies are SameSite=Lax; this also refuses writes sent by another site."""
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        o = request.headers.get("origin")
        if o:
            host = o.split("://")[-1]
            allowed = {config.PUBLIC_URL.split("://")[-1], request.headers.get("x-forwarded-host"), request.headers.get("host")}
            if host not in allowed:
                return JSONResponse({"detail": "other_origin"}, 403)
    r = await call_next(request)
    r.headers["X-Content-Type-Options"] = "nosniff"
    return r


@app.get("/api/health")
def health():
    db.one("select 1 ok")
    return {"ok": True, "language_model": config.LLM_MODEL if llm.enabled() else None, "demo": config.SEED_DEMO}


# ---------- Account

class Login(BaseModel):
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


@app.post("/api/login")
def login(b: Login, request: Request, response: Response):
    limit("login:" + b.email.lower().strip(), 8, 300)
    u = db.one("select * from users where email=%s", b.email.lower().strip())
    if not u or not check_password(b.password, u["password"]):
        raise HTTPException(401, "wrong_credentials")
    open_session(u["id"], response)
    db.audit(u["id"], "signed_in")
    return {k: u[k] for k in ("id", "email", "name", "role", "lang")}


class Demo(BaseModel):
    role: str = Field(pattern="^(technician|manager)$")


@app.post("/api/demo")
def demo(b: Demo, response: Response):
    """Enters the demonstration workshop. Absent from a real installation."""
    u = db.one("select id,email,name,role,lang from users where role=%s and email like '%%@demo.palier' order by id limit 1", b.role) if config.SEED_DEMO else None
    if not u:
        raise HTTPException(404, "demo_off")
    open_session(u["id"], response)
    db.audit(u["id"], "signed_in")
    return u


@app.post("/api/logout")
def logout(request: Request, response: Response):
    close_session(request, response)
    return {"ok": True}


@app.get("/api/me")
def me(u=Depends(user)):
    return u


class Lang(BaseModel):
    lang: str = Field(pattern="^(fr|en)$")


@app.post("/api/me/lang")
def set_lang(b: Lang, u=Depends(user)):
    db.run("update users set lang=%s where id=%s", b.lang, u["id"])
    return {"ok": True}


@app.get("/api/people")
def people(u=Depends(user)):
    return db.all("select id,name,role from users order by name")


# ---------- Machines

@app.get("/api/machines")
def machines(u=Depends(user)):
    return db.all("""select m.id,m.name,m.model,m.serial,m.location,m.status,m.criticality,m.image,
        (select count(*) from work_orders w where w.machine_id=m.id and w.status<>'done') open_orders,
        (select max(done_at) from work_orders w where w.machine_id=m.id) last_repair from machines m order by (m.status='stopped') desc, (m.status='watch') desc, m.name""")


def _machine(mid):
    m = db.one("select * from machines where id=%s", mid)
    if not m:
        raise HTTPException(404, "machine_not_found")
    return m


@app.get("/api/machines/{mid}")
def machine(mid: int, u=Depends(user)):
    m = _machine(mid)
    docs = db.all("select id,title,lang,revision,pages,status,superseded_by,created_at from documents where model=%s order by (superseded_by is null) desc, (lang=%s) desc, lang, id desc", m["model"], u["lang"])
    orders = db.all("""select w.id,w.title,w.fault_code,w.status,w.priority,w.opened_at,w.started_at,w.done_at,w.cause,w.resolution,p.name assignee
        from work_orders w left join users p on p.id=w.assignee_id where machine_id=%s order by opened_at desc limit 40""", mid)
    cur = search.pick_documents(m["model"], u["lang"])
    codes = db.all("select code, data->>'meaning' meaning, page, document_id from chunks where document_id=any(%s) and kind='fault' order by code", [d["id"] for d in cur]) if cur else []
    sections = db.all("""select s.id,s.no,s.title,s.page,s.document_id,(select count(*) from chunks c where c.section_id=s.id and c.kind='step') steps
        from sections s where s.document_id=any(%s) and s.no is not null order by s.ord""", [d["id"] for d in cur]) if cur else []
    notes = db.all("select n.id,n.title,n.symptom,n.fix,n.reviewed_at,a.name author from notes n left join users a on a.id=n.author_id where model=%s and n.status='approved' order by n.id desc", m["model"])
    parts = db.all("""select c.text, c.page, c.bbox, c.document_id, c.data from chunks c where c.document_id=any(%s) and c.kind='row' and c.text ~ '^[0-9]+: ' order by c.ord""", [d["id"] for d in cur]) if cur else []
    return m | {"documents": docs, "orders": orders, "codes": codes, "sections": sections, "notes": notes, "parts": parts}


class MachineIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    model: str = Field(min_length=1, max_length=60)
    serial: str = Field(min_length=1, max_length=60)
    location: str = Field(min_length=1, max_length=80)
    criticality: int = Field(2, ge=1, le=3)


@app.post("/api/machines")
def add_machine(b: MachineIn, u=Depends(manager)):
    if db.one("select 1 x from machines where serial=%s", b.serial.strip()):
        raise HTTPException(409, "serial_exists")
    r = db.one("insert into machines(name,model,serial,location,criticality,token) values (%s,%s,%s,%s,%s,%s) returning id",
               b.name.strip(), b.model.strip(), b.serial.strip(), b.location.strip(), b.criticality, secrets.token_urlsafe(9))
    db.audit(u["id"], "machine_added", b.name)
    return r


class StatusIn(BaseModel):
    status: str = Field(pattern="^(running|watch|stopped)$")


@app.post("/api/machines/{mid}/status")
def set_status(mid: int, b: StatusIn, u=Depends(user)):
    _machine(mid)
    db.run("update machines set status=%s where id=%s", b.status, mid)
    db.audit(u["id"], "machine_status", f"{mid} {b.status}")
    return {"ok": True}


@app.get("/api/machines/{mid}/qr.svg")
def qr(mid: int, u=Depends(user)):
    m = _machine(mid)
    buf = io.BytesIO()
    segno.make(f"{config.PUBLIC_URL}/m/{m['token']}", error="q").save(buf, kind="svg", scale=8, border=2, dark="#1c2420", light="#ffffff")
    return Response(buf.getvalue(), media_type="image/svg+xml")


@app.get("/api/scan/{token}")
def scan(token: str, u=Depends(user)):
    m = db.one("select id from machines where token=%s", token)
    if not m:
        raise HTTPException(404, "machine_not_found")
    return m


# ---------- Documents

@app.get("/api/documents")
def documents(u=Depends(user)):
    return db.all("""select d.id,d.model,d.title,d.lang,d.revision,d.filename,d.pages,d.ocr_pages,d.status,d.error,d.superseded_by,d.created_at,p.name uploaded_by,
        (select count(*) from chunks c where c.document_id=d.id) passages,(select count(*) from chunks c where c.document_id=d.id and kind='fault') faults
        from documents d left join users p on p.id=d.uploaded_by order by d.model,(d.superseded_by is null) desc,d.lang,d.id desc""")


@app.post("/api/documents")
async def upload(tasks: BackgroundTasks, file: UploadFile = File(...), model: str = Form(..., min_length=1, max_length=60), title: str = Form(..., min_length=2, max_length=160),
                 lang: str = Form(..., pattern="^(fr|en|de)$"), revision: str = Form("A", max_length=20), u=Depends(manager)):
    raw = await file.read(config.MAX_UPLOAD_MB * 1024 * 1024 + 1)
    if len(raw) > config.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(413, "file_too_large")
    if not raw.startswith(b"%PDF-"):
        raise HTTPException(415, "not_a_pdf")
    sha = store(raw)
    if db.one("select 1 x from documents where sha256=%s and model=%s and status<>'failed'", sha, model.strip()):
        raise HTTPException(409, "already_uploaded")
    d = db.one("insert into documents(model,title,lang,revision,filename,sha256,uploaded_by) values (%s,%s,%s,%s,%s,%s,%s) returning id",
               model.strip(), title.strip(), lang, revision.strip() or "A", (file.filename or "manual.pdf")[:200], sha, u["id"])
    tasks.add_task(ingest, d["id"])
    db.audit(u["id"], "document_added", title)
    return d


def _doc(did):
    d = db.one("select * from documents where id=%s", did)
    if not d:
        raise HTTPException(404, "document_not_found")
    return d


@app.get("/api/documents/{did}")
def document(did: int, u=Depends(user)):
    d = _doc(did)
    d.pop("sha256")
    d["sections"] = db.all("select no,title,page from sections where document_id=%s and title<>'' order by ord", did)
    return d


@app.delete("/api/documents/{did}")
def delete_document(did: int, u=Depends(manager)):
    d = _doc(did)
    db.run("delete from documents where id=%s", did)
    if not db.one("select 1 x from documents where sha256=%s", d["sha256"]):
        path_of(d).unlink(missing_ok=True)
    db.audit(u["id"], "document_deleted", d["title"])
    return {"ok": True}


@app.get("/api/documents/{did}/file")
def document_file(did: int, download: bool = False, u=Depends(user)):
    d = _doc(did)
    name = re.sub(r"[^\w.-]+", "_", d["filename"])
    return FileResponse(path_of(d), media_type="application/pdf", filename=name, content_disposition_type="attachment" if download else "inline")


def _page(d, n):
    if n < 1 or n > max(d["pages"], 1):
        raise HTTPException(404, "page_not_found")
    cache = config.DATA_DIR / "pages" / f"{d['sha256'][:24]}-{n}.webp"
    if not cache.exists():
        cache.parent.mkdir(parents=True, exist_ok=True)
        img = render_page(str(path_of(d)), n)
        tmp = cache.with_suffix(f".{secrets.token_hex(4)}.tmp")
        img.save(tmp, "WEBP", quality=86)
        tmp.replace(cache)
    return FileResponse(cache, media_type="image/webp", headers={"Cache-Control": "private, max-age=86400"})


@app.get("/api/documents/{did}/pages/{n}.webp")
def page(did: int, n: int, u=Depends(user)):
    return _page(_doc(did), n)


_sizes = {}


@app.get("/api/documents/{did}/size")
def page_size(did: int, u=Depends(user)):
    d = _doc(did)
    if d["sha256"] not in _sizes:
        _sizes[d["sha256"]] = page_sizes(str(path_of(d)))
    return {"pages": _sizes[d["sha256"]]}


# ---------- Questions

class Ask(BaseModel):
    machine_id: int
    text: str = Field(min_length=2, max_length=600)
    lang: str = Field("fr", pattern="^(fr|en)$")


def _ask(m, text, lang, user_id, log=True):
    t = time.perf_counter()
    a = search.answer(m["model"], text, lang)
    ms = round((time.perf_counter() - t) * 1000)
    a["machine"] = {k: m[k] for k in ("id", "name", "model", "location", "image")}
    if a["fault"] or a["procedure"]:
        ids = [c["id"] for c in ([a["fault"]] if a["fault"] else []) + (a["procedure"]["steps"] if a["procedure"] else [])]
        a["fingerprint"] = len(ids)
    q = {"id": None}
    if log:
        q = db.one("insert into questions(machine_id,user_id,text,lang,outcome,score,answer,ms) values (%s,%s,%s,%s,%s,%s,%s,%s) returning id",
                   m["id"], user_id, text.strip(), lang, a["outcome"], a["score"], Json(a), ms)
    return {"id": q["id"], "text": text.strip(), "lang": lang, "ms": ms, "feedback": None, "escalated": False, "answer": a}


@app.post("/api/ask")
def ask(b: Ask, u=Depends(user)):
    limit(f"ask:{u['id']}", 60, 60)
    return _ask(_machine(b.machine_id), b.text, b.lang, u["id"])


def _question(qid):
    q = db.one("select * from questions where id=%s", qid)
    if not q:
        raise HTTPException(404, "question_not_found")
    return q


@app.get("/api/questions/{qid}")
def question(qid: int, u=Depends(user)):
    q = _question(qid)
    w = db.one("select id from work_orders where question_id=%s order by id desc limit 1", qid)
    return {k: q[k] for k in ("id", "text", "lang", "ms", "feedback", "escalated", "answer")} | {"work_order_id": w["id"] if w else None}


@app.get("/api/questions")
def recent(u=Depends(user)):
    return db.all("""select distinct on (q.text,q.machine_id) q.id,q.text,q.outcome,q.created_at,m.name machine from questions q join machines m on m.id=q.machine_id
        where q.user_id=%s order by q.text,q.machine_id,q.id desc""", u["id"])[-8:]


@app.post("/api/questions/{qid}/summary")
def summary(qid: int, u=Depends(user)):
    q = _question(qid)
    a = q["answer"]
    if a["outcome"] == "none":
        return None
    p = []
    if a["fault"]:
        p.append(a["fault"]["text"])
    if a["procedure"]:
        p += [w["text"] for w in a["procedure"]["warnings"]] + [s["text"] for s in a["procedure"]["steps"]]
    p += [x["text"] for x in a["passages"]]
    limit(f"sum:{u['id']}", 20, 60)
    return llm.summarise(q["text"], p[:14], q["lang"])


class Feedback(BaseModel):
    value: int = Field(ge=-1, le=1)


@app.post("/api/questions/{qid}/feedback")
def feedback(qid: int, b: Feedback, u=Depends(user)):
    _question(qid)
    db.run("update questions set feedback=%s where id=%s", b.value or None, qid)
    return {"ok": True}


@app.post("/api/questions/{qid}/escalate")
def escalate(qid: int, u=Depends(user)):
    _question(qid)
    db.run("update questions set escalated=true where id=%s", qid)
    db.audit(u["id"], "question_escalated", str(qid))
    return {"ok": True}


@app.post("/api/read-photo")
async def read_photo(file: UploadFile = File(...), machine_id: int = Form(...), u=Depends(user)):
    """Reads the fault code on a photo of the panel. The photo is not kept."""
    limit(f"photo:{u['id']}", 20, 60)
    m = _machine(machine_id)
    raw = await file.read(16 * 1024 * 1024 + 1)
    if len(raw) > 16 * 1024 * 1024:
        raise HTTPException(413, "file_too_large")
    try:
        Image.MAX_IMAGE_PIXELS = 60_000_000
        img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("L")
        img.load()
    except Exception:
        raise HTTPException(415, "not_an_image")
    from starlette.concurrency import run_in_threadpool
    from .photo import read_codes
    known = {r["code"] for r in db.all("select distinct c.code from chunks c join documents d on d.id=c.document_id where d.model=%s and c.code is not null", m["model"])}
    return await run_in_threadpool(read_codes, img, known)


# ---------- Work orders

class OrderIn(BaseModel):
    machine_id: int
    question_id: int | None = None
    title: str = Field(min_length=3, max_length=160)
    priority: int = Field(2, ge=1, le=3)
    assignee_id: int | None = None


@app.get("/api/work-orders")
def orders(u=Depends(user)):
    return db.all("""select w.id,w.title,w.fault_code,w.status,w.priority,w.opened_at,w.started_at,w.done_at,m.name machine,m.location,m.image,m.id machine_id,p.name assignee,w.assignee_id,
        (select count(*) from work_steps s where s.work_order_id=w.id) steps,(select count(*) from work_steps s where s.work_order_id=w.id and done_at is not null) steps_done
        from work_orders w join machines m on m.id=w.machine_id left join users p on p.id=w.assignee_id
        order by (w.status='done'), w.priority, w.opened_at desc limit 120""")


@app.post("/api/work-orders")
def create_order(b: OrderIn, u=Depends(user)):
    _machine(b.machine_id)
    a = None
    if b.question_id:
        q = _question(b.question_id)
        if q["machine_id"] != b.machine_id:
            raise HTTPException(400, "question_of_other_machine")
        a = q["answer"]
    with db.tx() as c:
        w = c.execute("""insert into work_orders(machine_id,question_id,title,fault_code,priority,assignee_id,created_by) values (%s,%s,%s,%s,%s,%s,%s) returning id""",
                      (b.machine_id, b.question_id, b.title.strip(), a["fault"]["code"] if a and a["fault"] else None, b.priority, b.assignee_id or u["id"], u["id"])).fetchone()
        if a and a["procedure"]:
            n = 0
            for phase, steps in (("lockout", (a["procedure"]["lockout"] or {}).get("steps", [])), ("repair", a["procedure"]["steps"])):
                for s in steps:
                    n += 1
                    c.execute("insert into work_steps(work_order_id,ord,phase,text,document_id,page,bbox) values (%s,%s,%s,%s,%s,%s,%s)",
                              (w["id"], n, phase, s["text"], s["document_id"], s["page"], s["bbox"]))
    db.audit(u["id"], "work_order_created", str(w["id"]))
    return w


def _order(oid):
    w = db.one("""select w.*,m.name machine,m.model,m.serial,m.location,m.image,m.status machine_status,p.name assignee,c.name creator from work_orders w join machines m on m.id=w.machine_id
        left join users p on p.id=w.assignee_id left join users c on c.id=w.created_by where w.id=%s""", oid)
    if not w:
        raise HTTPException(404, "work_order_not_found")
    return w


@app.get("/api/work-orders/{oid}")
def order(oid: int, u=Depends(user)):
    w = _order(oid)
    w["steps"] = db.all("""select s.id,s.ord,s.phase,s.text,s.document_id,s.page,s.bbox,s.note,s.done_at,p.name done_by,d.title document,d.revision,d.lang,d.superseded_by from work_steps s
        left join users p on p.id=s.done_by left join documents d on d.id=s.document_id where work_order_id=%s order by ord""", oid)
    q = db.one("select id,text,answer from questions where id=%s", w["question_id"]) if w["question_id"] else None
    w["question"] = {"id": q["id"], "text": q["text"], "fault": q["answer"]["fault"], "warnings": (q["answer"]["procedure"] or {}).get("warnings", [])} if q else None
    n = db.one("select id,status from notes where work_order_id=%s order by id desc limit 1", oid)
    w["note"] = n
    return w


@app.post("/api/work-orders/{oid}/start")
def start(oid: int, u=Depends(user)):
    w = _order(oid)
    if w["status"] == "open":
        db.run("update work_orders set status='in_progress', started_at=now() where id=%s", oid)
        db.audit(u["id"], "work_order_started", str(oid))
    return order(oid, u)


class StepIn(BaseModel):
    done: bool
    note: str | None = Field(None, max_length=1000)


@app.post("/api/work-orders/{oid}/steps/{sid}")
def step(oid: int, sid: int, b: StepIn, u=Depends(user)):
    w = _order(oid)
    s = db.one("select * from work_steps where id=%s and work_order_id=%s", sid, oid)
    if not s:
        raise HTTPException(404, "step_not_found")
    if w["status"] == "done":
        raise HTTPException(409, "already_closed")
    # Repair steps stay closed until the machine is locked out.
    if b.done and s["phase"] == "repair" and db.one("select 1 x from work_steps where work_order_id=%s and phase='lockout' and done_at is null", oid):
        raise HTTPException(409, "lockout_first")
    if w["status"] == "open":
        db.run("update work_orders set status='in_progress', started_at=now() where id=%s", oid)
    db.run("update work_steps set done_at=case when %s then coalesce(done_at,now()) end, done_by=case when %s then %s end, note=coalesce(%s,note) where id=%s",
           b.done, b.done, u["id"], b.note, sid)
    return order(oid, u)


class CloseIn(BaseModel):
    cause: str = Field(min_length=3, max_length=2000)
    resolution: str = Field(min_length=3, max_length=2000)
    parts: str = Field("", max_length=500)
    share: bool = False


@app.post("/api/work-orders/{oid}/close")
def close(oid: int, b: CloseIn, u=Depends(user)):
    w = _order(oid)
    if w["status"] == "done":
        raise HTTPException(409, "already_closed")
    db.run("update work_orders set status='done', started_at=coalesce(started_at,now()), done_at=now(), cause=%s, resolution=%s, parts=%s where id=%s", b.cause.strip(), b.resolution.strip(), b.parts.strip(), oid)
    if b.share:
        q = db.one("select text from questions where id=%s", w["question_id"]) if w["question_id"] else None
        symptom = (q["text"] if q else w["title"]) + ". " + b.cause.strip()
        db.run("insert into notes(model,title,symptom,fix,author_id,work_order_id,embedding) values (%s,%s,%s,%s,%s,%s,%s)",
               w["model"], w["title"], symptom, b.resolution.strip(), u["id"], oid, embed_one(symptom))
    db.audit(u["id"], "work_order_closed", str(oid))
    return order(oid, u)


# ---------- Workshop notes

@app.get("/api/notes")
def notes(u=Depends(user)):
    return db.all("""select n.id,n.model,n.title,n.symptom,n.fix,n.status,n.review_comment,n.created_at,n.reviewed_at,n.work_order_id,a.name author,r.name reviewer
        from notes n left join users a on a.id=n.author_id left join users r on r.id=n.reviewer_id order by (n.status='pending') desc,n.id desc""")


class NoteIn(BaseModel):
    model: str = Field(min_length=1, max_length=60)
    title: str = Field(min_length=3, max_length=160)
    symptom: str = Field(min_length=3, max_length=2000)
    fix: str = Field(min_length=3, max_length=2000)
    question_id: int | None = None


@app.post("/api/notes")
def add_note(b: NoteIn, u=Depends(user)):
    n = db.one("insert into notes(model,title,symptom,fix,author_id,embedding) values (%s,%s,%s,%s,%s,%s) returning id",
               b.model, b.title.strip(), b.symptom.strip(), b.fix.strip(), u["id"], embed_one(b.symptom))
    if b.question_id:
        db.run("update questions set resolved_note_id=%s where id=%s", n["id"], b.question_id)
    db.audit(u["id"], "note_added", b.title)
    return n


class Review(BaseModel):
    approve: bool
    comment: str = Field("", max_length=500)


@app.post("/api/notes/{nid}/review")
def review(nid: int, b: Review, u=Depends(manager)):
    n = db.one("update notes set status=%s, review_comment=%s, reviewer_id=%s, reviewed_at=now() where id=%s returning id",
               "approved" if b.approve else "rejected", b.comment.strip() or None, u["id"], nid)
    if not n:
        raise HTTPException(404, "note_not_found")
    db.audit(u["id"], "note_approved" if b.approve else "note_rejected", str(nid))
    return n


# ---------- Follow-up for managers

@app.get("/api/insights")
def insights(u=Depends(manager)):
    k = db.one("""select (select count(*) from work_orders where status<>'done') open_orders,
        (select count(*) from machines where status='stopped') stopped,
        (select round(extract(epoch from percentile_cont(0.5) within group (order by done_at-started_at))/60)::int from work_orders where status='done' and started_at is not null and done_at>now()-interval '90 days') median_minutes,
        (select count(*) from questions where created_at>now()-interval '30 days') questions,
        (select count(*) from questions where created_at>now()-interval '30 days' and outcome<>'none') answered""")
    weeks = db.all("""select to_char(w,'YYYY-MM-DD') week,(select count(*) from work_orders o where o.status='done' and date_trunc('week',o.done_at)=w) repairs,
        (select round(extract(epoch from avg(done_at-started_at))/60)::int from work_orders o where o.status='done' and o.started_at is not null and date_trunc('week',o.done_at)=w) minutes
        from generate_series(date_trunc('week',now())-interval '11 weeks',date_trunc('week',now()),interval '1 week') w order by w""")
    recurring = db.all("""select m.id machine_id,m.name machine,w.fault_code code,count(*)::int times,max(w.opened_at) last from work_orders w join machines m on m.id=w.machine_id
        where w.fault_code is not null and w.opened_at>now()-interval '180 days' group by 1,2,3 having count(*)>1 order by times desc,last desc limit 6""")
    gaps = db.all("""select q.id,q.text,q.created_at,q.escalated,q.answer->>'reason' reason,m.name machine,m.model,p.name asked_by from questions q join machines m on m.id=q.machine_id left join users p on p.id=q.user_id
        where q.outcome='none' and q.resolved_note_id is null order by q.escalated desc,q.id desc limit 12""")
    bad = db.all("""select q.id,q.text,m.name machine,q.created_at from questions q join machines m on m.id=q.machine_id where q.feedback=-1 order by q.id desc limit 6""")
    quality = db.one("select result,created_at from quality order by id desc limit 1")
    audit = db.all("select a.action,a.detail,a.created_at,p.name from audit a left join users p on p.id=a.user_id order by a.id desc limit 15")
    return {"totals": k, "weeks": weeks, "recurring": recurring, "gaps": gaps, "marked_wrong": bad, "quality": quality, "audit": audit}


# ---------- Public demonstration, on the demo manuals only

class Try(BaseModel):
    model: str = Field(pattern="^(CB-400|CV-30|BP-20)$")
    text: str = Field(min_length=2, max_length=200)
    lang: str = Field("fr", pattern="^(fr|en)$")


def _demo_docs():
    return {d["id"] for d in db.all("select id from documents where filename like 'demo\\_%%'")}


@app.post("/api/try")
def try_it(b: Try, request: Request):
    if not config.SEED_DEMO:
        raise HTTPException(404, "demo_off")
    limit("try:" + (request.headers.get("x-forwarded-for", "").split(",")[0] or (request.client.host if request.client else "")), 40, 60)
    limit("try:all", 600, 60)
    m = db.one("select * from machines where model=%s order by id limit 1", b.model)
    if not m:
        raise HTTPException(404, "machine_not_found")
    r = _ask(m, b.text, b.lang, None, log=False)
    demo = _demo_docs()
    if any(d["id"] not in demo for d in r["answer"]["documents"]):
        raise HTTPException(404, "demo_off")
    r["answer"]["notes"] = []
    return r


@app.get("/api/try/documents/{did}/pages/{n}.webp")
def try_page(did: int, n: int):
    if not config.SEED_DEMO or did not in _demo_docs():
        raise HTTPException(404, "document_not_found")
    return _page(_doc(did), n)


@app.get("/api/quality")
def quality():
    r = db.one("select result,created_at from quality order by id desc limit 1")
    return r or {"result": None, "created_at": None}


from .mcp_server import mount as _mount  # noqa: E402

_mount(app)
