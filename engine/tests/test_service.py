"""Talks to the running service the way a browser, or an attacker, would."""
import io
import json
import os

import httpx
import pytest

WEB, ENGINE, MODEL = (os.environ.get(k, d) for k, d in (("PALIER_URL", "http://localhost:3100"), ("ENGINE_URL", "http://localhost:8100"), ("MODEL_URL", "http://localhost:9000")))


def person(role):
    c = httpx.Client(base_url=WEB + "/api", timeout=60)
    assert c.post("/demo", json={"role": role}).status_code == 200
    return c


@pytest.fixture(scope="module")
def tech():
    return person("technician")


@pytest.fixture(scope="module")
def boss():
    return person("manager")


@pytest.fixture(scope="module")
def machine(tech):
    return next(m["id"] for m in tech.get("/machines").json() if m["model"] == "CB-400")


def test_nothing_private_without_signing_in():
    paths = httpx.get(ENGINE + "/api/openapi.json").json()["paths"]
    public = {"/api/health", "/api/login", "/api/demo", "/api/logout", "/api/try", "/api/try/documents/{did}/pages/{n}.webp", "/api/quality"}
    checked = 0
    for p, ops in paths.items():
        if p in public:
            continue
        for method in ops:
            url = ENGINE + p
            for name in ("{did}", "{mid}", "{oid}", "{qid}", "{nid}", "{sid}", "{n}", "{token}"):
                url = url.replace(name, "1")
            assert "{" not in url, url
            r = httpx.request(method.upper(), url, json={} if method != "get" else None)
            assert r.status_code == 401, f"{method} {p} gave {r.status_code}"
            checked += 1
    assert checked > 20


def test_technician_cannot_do_a_managers_work(tech):
    assert tech.get("/insights").status_code == 403
    assert tech.delete("/documents/1").status_code == 403
    assert tech.post("/notes/1/review", json={"approve": True, "comment": ""}).status_code == 403
    assert tech.post("/documents", files={"file": ("a.pdf", b"%PDF-", "application/pdf")}, data={"model": "X", "title": "Xx", "lang": "fr", "revision": "A"}).status_code == 403


def test_another_site_cannot_write(tech, machine):
    r = tech.post("/ask", json={"machine_id": machine, "text": "E42", "lang": "fr"}, headers={"origin": "https://evil.example"})
    assert r.status_code == 403


def test_session_cookie_and_headers():
    r = httpx.post(WEB + "/api/demo", json={"role": "technician"})
    c = r.headers["set-cookie"].lower()
    assert "httponly" in c and "samesite=lax" in c
    h = httpx.get(WEB + "/").headers
    assert "frame-ancestors 'none'" in h["content-security-policy"] and h["x-content-type-options"] == "nosniff"


def test_password_guessing_is_stopped():
    codes = [httpx.post(WEB + "/api/login", json={"email": "guess@demo.palier", "password": str(i)}).status_code for i in range(10)]
    assert codes[0] == 401 and codes[-1] == 429


def test_steps_stay_closed_until_the_machine_is_locked_out(tech, machine):
    q = tech.post("/ask", json={"machine_id": machine, "text": "E42", "lang": "fr"}).json()
    w = tech.post("/work-orders", json={"machine_id": machine, "question_id": q["id"], "title": "Essai", "priority": 2, "assignee_id": None}).json()
    url = f"/work-orders/{w['id']}"
    steps = tech.get(url).json()["steps"]
    lock, fix = [s for s in steps if s["phase"] == "lockout"], [s for s in steps if s["phase"] == "repair"]
    assert len(lock) == 5 and len(fix) == 10
    assert tech.post(f"{url}/steps/{fix[0]['id']}", json={"done": True}).status_code == 409
    for s in lock:
        assert tech.post(f"{url}/steps/{s['id']}", json={"done": True}).status_code == 200
    assert tech.post(f"{url}/steps/{fix[0]['id']}", json={"done": True}).status_code == 200
    assert tech.post(f"{url}/close", json={"cause": "Essai", "resolution": "Essai", "parts": "", "share": False}).status_code == 200
    assert tech.post(f"{url}/steps/{fix[1]['id']}", json={"done": True}).status_code in (404, 409)


def test_code_of_another_machine_is_named_as_unknown():
    a = httpx.post(WEB + "/api/try", json={"model": "CV-30", "text": "E42", "lang": "fr"}, timeout=30).json()["answer"]
    assert a["outcome"] == "none" and a["reason"] == "unknown_code" and "A03" in a["known_codes"]


def test_text_is_never_run_as_sql_or_html(tech, machine):
    r = tech.post("/ask", json={"machine_id": machine, "text": "'; drop table users; -- <script>alert(1)</script>", "lang": "fr"})
    assert r.status_code == 200
    assert tech.get("/me").status_code == 200


def test_bad_uploads(boss, tech, machine):
    form = {"model": "X", "title": "Faux", "lang": "fr", "revision": "A"}
    assert boss.post("/documents", files={"file": ("a.pdf", b"hello", "application/pdf")}, data=form).status_code == 415
    assert tech.post("/read-photo", files={"file": ("a.jpg", b"hello", "image/jpeg")}, data={"machine_id": machine}).status_code == 415


@pytest.mark.parametrize("mode,ok", [("good", True), ("uncited", False), ("invented", False), ("down", False)])
def test_language_model_is_never_trusted(tech, machine, mode, ok):
    httpx.post(f"{MODEL}/mode/{mode}")
    q = tech.post("/ask", json={"machine_id": machine, "text": "E42", "lang": "fr"}).json()
    s = tech.post(f"/questions/{q['id']}/summary", json={}).json()
    assert bool(s.get("text")) is ok, s
    assert q["answer"]["procedure"]["steps"], "the quoted answer never depends on the model"


def rpc(method, params=None, token="token-for-tests-only"):
    return httpx.post(ENGINE + "/mcp/", json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params or {}}, timeout=30,
                      headers={"accept": "application/json, text/event-stream", "authorization": f"Bearer {token}"})


def test_tools_for_other_assistants():
    assert rpc("tools/list", token="wrong").status_code == 401
    assert {t["name"] for t in rpc("tools/list").json()["result"]["tools"]} == {"list_machines", "ask_manual", "open_work_orders"}
    machines = rpc("tools/call", {"name": "list_machines", "arguments": {}}).json()["result"]["content"]
    mid = next(m["id"] for m in (json.loads(c["text"]) for c in machines) if m["model"] == "CB-400")
    r = rpc("tools/call", {"name": "ask_manual", "arguments": {"machine_id": mid, "question": "E42", "lang": "en"}}).json()["result"]
    assert not r.get("isError") and "45 Nm" in r["content"][0]["text"]


def test_published_score_is_the_measured_one():
    r = httpx.get(WEB + "/api/quality").json()["result"]
    assert r["total"] == 50 and r["right"] == sum(i["ok"] for i in r["items"]) and r["right"] >= 43
