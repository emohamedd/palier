"""Read-only tools for other assistants, over the Model Context Protocol.

Off unless MCP_TOKEN is set. Served at /mcp with a bearer token.
"""
import contextlib
import hmac

from starlette.responses import JSONResponse

from . import config, db, search


def build():
    from mcp.server.mcpserver import MCPServer
    srv = MCPServer("Palier")

    @srv.tool()
    def list_machines() -> list[dict]:
        """Machines known to Palier, with model, location and state."""
        return db.all("select id,name,model,serial,location,status from machines order by name")

    @srv.tool()
    def ask_manual(machine_id: int, question: str, lang: str = "en") -> dict:
        """Answers from the machine's current manual. Text is quoted word for word with its page. outcome is 'none' when the manual does not cover the question."""
        m = db.one("select * from machines where id=%s", machine_id)
        if not m:
            return {"error": "machine_not_found"}
        return search.answer(m["model"], question[:600], "fr" if lang == "fr" else "en")

    @srv.tool()
    def open_work_orders() -> list[dict]:
        """Work orders that are not finished."""
        return [r | {"opened_at": r["opened_at"].isoformat()} for r in db.all(
            "select w.id,w.title,w.fault_code,w.status,w.priority,w.opened_at,m.name machine from work_orders w join machines m on m.id=w.machine_id where w.status<>'done' order by w.priority,w.id")]
    return srv


def mount(app):
    if not config.MCP_TOKEN:
        return
    from mcp.server.transport_security import TransportSecuritySettings
    srv = build()
    # The bearer token below is what protects this address, not the host name.
    inner = srv.streamable_http_app(stateless_http=True, json_response=True, streamable_http_path="/",
                                    transport_security=TransportSecuritySettings(enable_dns_rebinding_protection=False))

    async def guarded(scope, receive, send):
        if scope["type"] == "http":
            given = dict(scope["headers"]).get(b"authorization", b"").decode()
            if not hmac.compare_digest(given, f"Bearer {config.MCP_TOKEN}"):
                return await JSONResponse({"detail": "bad_token"}, 401)(scope, receive, send)
        await inner(scope, receive, send)

    app.mount("/mcp", guarded)
    outer = app.router.lifespan_context

    @contextlib.asynccontextmanager
    async def both(a):
        async with outer(a), srv.session_manager.run():
            yield

    app.router.lifespan_context = both
