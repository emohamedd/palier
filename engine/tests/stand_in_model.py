"""Answers like a language model, well or badly, so the checks around it can be tested."""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MODE = {"now": "good"}
SAY = {
    "good": "Consignez la machine avant de retirer le carter. [1]",
    "uncited": "Consignez la machine avant de retirer le carter.",
    "invented": "Serrez les vis au couple de 987 Nm. [1]",
}


class H(BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("content-length", 0)))
        if self.path.startswith("/mode/"):
            MODE["now"] = self.path.split("/")[-1]
            out = {}
        else:
            json.loads(body)
            out = {"choices": [{"message": {"content": SAY.get(MODE["now"], "")}}], "usage": {"total_tokens": 1}}
        self.send_response(500 if MODE["now"] == "down" and out else 200)
        self.send_header("content-type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(out).encode())


ThreadingHTTPServer(("", 9000), H).serve_forever()
