from contextlib import contextmanager
from pathlib import Path

from pgvector.psycopg import register_vector
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from . import config

_pool: ConnectionPool | None = None


def start():
    global _pool
    import psycopg
    with psycopg.connect(config.DATABASE_URL, autocommit=True) as c:
        c.execute("select pg_advisory_lock(4242)")
        c.execute((Path(__file__).parent / "schema.sql").read_text())
    _pool = ConnectionPool(config.DATABASE_URL, min_size=2, max_size=12, kwargs={"row_factory": dict_row}, configure=register_vector, open=True)


def stop():
    if _pool:
        _pool.close()


@contextmanager
def tx():
    with _pool.connection() as c:
        yield c


def all(sql, *args):
    with tx() as c:
        return c.execute(sql, args).fetchall()


def one(sql, *args):
    with tx() as c:
        return c.execute(sql, args).fetchone()


def run(sql, *args):
    with tx() as c:
        c.execute(sql, args)


def audit(user_id, action, detail=""):
    run("insert into audit(user_id, action, detail) values (%s,%s,%s)", user_id, action, detail[:500])
