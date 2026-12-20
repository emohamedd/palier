"""Measures the answers. Run: python -m app.evaluate [tune]"""
import statistics
import sys
import time

from psycopg.types.json import Json

from . import db, search
from .questions import TEST, TUNE


def judge(a, want):
    if want == "none":
        return a["outcome"] == "none"
    if a["outcome"] == "none":
        return False
    for w in want.split("|"):
        kind, v = w.split(":", 1)
        if kind == "code" and a["fault"] and a["fault"]["code"] == v:
            return True
        if kind == "section" and a["outcome"] == "procedure" and a["procedure"]["no"] == v:
            return True
        if kind == "text":
            p = a["procedure"]
            # A value counts only if it is in the first passage, or in the procedure shown.
            shown = [x["text"] for x in a["passages"][:1]] + ([s["text"] for s in p["intro"] + p["steps"] + p["rows"]] if p else [])
            if any(v in t for t in shown):
                return True
    return False


def kind_of(q):
    w = q[3]
    if w == "none":
        return "refuse"
    if w.startswith("text"):
        return "value"
    return "code" if w.startswith("code") and search.looks_like_code(q[2]) else "symptom"


def measure(qs):
    groups, wrong, ms, items = {}, [], [], []
    for q in qs:
        t = time.perf_counter()
        a = search.answer(q[0], q[2], q[1])
        ms.append((time.perf_counter() - t) * 1000)
        ok = judge(a, q[3])
        g = groups.setdefault(kind_of(q), [0, 0])
        g[0] += ok
        g[1] += 1
        items.append({"model": q[0], "question": q[2], "kind": kind_of(q), "ok": ok})
        if not ok:
            p = a["procedure"]
            wrong.append({"model": q[0], "question": q[2], "expected": q[3], "got": a["outcome"] + (" " + (a["fault"]["code"] if a["fault"] else p["no"] or "") if a["fault"] or p else ""),
                          "top": a["passages"][0]["text"][:70] if a["passages"] else "", "score": a["score"]})
    return {"total": len(qs), "right": len(qs) - len(wrong), "groups": groups, "wrong": wrong, "items": items, "median_ms": round(statistics.median(ms)), "p95_ms": round(sorted(ms)[int(len(ms) * .95) - 1])}


def run_and_store():
    r = measure(TEST)
    db.run("insert into quality(result) values (%s)", Json(r))
    return r


if __name__ == "__main__":
    db.start()
    tune = "tune" in sys.argv
    r = measure(TUNE) if tune else run_and_store()
    print(f"{'TUNE' if tune else 'TEST'}: {r['right']} of {r['total']} right, median {r['median_ms']} ms")
    for k, v in r["groups"].items():
        print(f"  {k}: {v[0]} of {v[1]}")
    for w in r["wrong"]:
        print("  wrong:", w)
    db.stop()
