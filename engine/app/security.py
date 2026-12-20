import hashlib
import hmac
import os
import secrets
import time
from collections import defaultdict, deque

from fastapi import Depends, HTTPException, Request

from . import config, db

DAYS = 14
_attempts = defaultdict(deque)


def hash_password(p):
    salt = os.urandom(16)
    h = hashlib.scrypt(p.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"{salt.hex()}${h.hex()}"


def check_password(p, stored):
    salt, h = stored.split("$")
    return hmac.compare_digest(hashlib.scrypt(p.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=1).hex(), h)


def limit(key, n, seconds):
    q, now = _attempts[key], time.monotonic()
    while q and now - q[0] > seconds:
        q.popleft()
    if len(q) >= n:
        raise HTTPException(429, "too_many_attempts")
    q.append(now)


def _hash(t):
    return hashlib.sha256(t.encode()).hexdigest()


def open_session(user_id, response):
    t = secrets.token_urlsafe(32)
    db.run("insert into sessions values (%s,%s,now()+make_interval(days=>%s))", _hash(t), user_id, DAYS)
    db.run("delete from sessions where expires_at < now()")
    response.set_cookie("palier_session", t, max_age=DAYS * 86400, httponly=True, samesite="lax", secure=config.COOKIE_SECURE, path="/")


def close_session(request, response):
    t = request.cookies.get("palier_session")
    if t:
        db.run("delete from sessions where token_hash=%s", _hash(t))
    response.delete_cookie("palier_session", path="/")


def user(request: Request):
    t = request.cookies.get("palier_session")
    u = db.one("select u.id,u.email,u.name,u.role,u.lang from sessions s join users u on u.id=s.user_id where s.token_hash=%s and s.expires_at>now()", _hash(t)) if t else None
    if not u:
        raise HTTPException(401, "sign_in_required")
    return u


def manager(u=Depends(user)):
    if u["role"] != "manager":
        raise HTTPException(403, "manager_only")
    return u
