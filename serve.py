"""Loopback-only local workbench. No third-party Python packages."""
import argparse
import json
import mimetypes
import re
import shutil
import sqlite3
import subprocess
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

import ledger

PUBLIC = {"index.html", "style.css", "app.js", "art.js", "data.js", "annotations.js",
          "review.html", "review.js", "review.css"}
PDF_TOOL = shutil.which("pdftotext")


def excerpt(source):
    if not PDF_TOOL or not source.get("page"):
        return ""
    page = str(source["page"])
    try:
        text = subprocess.check_output(
            [PDF_TOOL, "-layout", "-f", page, "-l", page, str(ledger.FILES/source["file"]), "-"],
            timeout=6).decode("utf-8", "replace")
    except (OSError, subprocess.SubprocessError):
        return ""
    lines = [s.strip() for s in text.splitlines() if s.strip()]
    needle = source["needle"] or "None disclosed"
    indices = [i for i, s in enumerate(lines) if needle.casefold() in s.casefold()]
    if not indices:
        return ""
    # Include preceding owner and continuation lines when a table row wraps.
    selected = sorted({j for i in indices[:3] for j in range(max(i-2, 0), min(i+3, len(lines)))})
    return "\n".join(lines[i] for i in selected)


def list_records(db, params):
    query = params.get("q", "").strip().lower()
    channel = params.get("channel", "")
    offset = max(0, min(int(params.get("offset", "0")), 100000))
    sql = """ FROM entry e JOIN member m ON e.member=m.id
        LEFT JOIN queue q ON q.entry_id=e.id
        WHERE (?='' OR e.channel=?) AND instr(lower(e.payee||' '||m.name||' '||
        e.document||' '||e.purpose||' '||e.recorded||' '||e.image),?)>0"""
    args = (channel, channel, query)
    count = db.execute("SELECT COUNT(*)"+sql, args).fetchone()[0]
    rows = db.execute("SELECT e.*, m.name, q.status"+sql+
                      " ORDER BY recorded DESC,e.id LIMIT 30 OFFSET ?", (*args, offset))
    return {"total": count, "rows": [dict(r) for r in rows]}


def get_item(db, key):
    row = db.execute("SELECT * FROM queue WHERE id=?", (key,)).fetchone()
    if not row:
        raise ValueError("Unknown claim")
    docs = ledger.evidence(db, row)
    for doc in docs:
        if "page" in doc:
            doc["excerpt"] = excerpt(doc)
    history = db.execute("SELECT * FROM decision WHERE claim=? ORDER BY revision DESC", (key,))
    return dict(row, sources=docs, history=[dict(d) for d in history])


class Handler(BaseHTTPRequestHandler):
    def send(self, data, mime="application/json", code=200, filename=None):
        if mime == "application/json":
            data = json.dumps(data, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        if filename:
            self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.end_headers()
        self.wfile.write(data)

    def dispatch(self, write=False):
        host = self.headers.get("Host")
        if host not in {f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}"}:
            return self.send({"error":"Loopback only"}, code=403)
        if write and (self.headers.get("Origin") != "http://"+host or
                      self.headers.get_content_type() != "application/json"):
            return self.send({"error":"Invalid request origin or content type"}, code=403)
        try:
            url = urlsplit(self.path)
            params = {k:v[0] for k,v in parse_qs(url.query).items()}
            path = url.path
            if not write and not path.startswith("/api/"):
                return self.static(path)
            with closing(ledger.connect(self.server.database)) as db:
                if write:
                    length = int(self.headers.get("Content-Length", "-1"))
                    if not 0 < length <= 16384:
                        raise ValueError("Invalid request size")
                    body = json.loads(self.rfile.read(length))
                    if not isinstance(body, dict):
                        raise ValueError("Expected an object")
                    if path == "/api/decision":
                        ledger.decide(db, body["id"], int(body["revision"]), body["status"],
                                      body["reviewer"], body["reason"])
                        return self.send({"id": body["id"]})
                    if path == "/api/add":
                        row = db.execute("SELECT * FROM entry WHERE id=?", (int(body["entry"]),)).fetchone()
                        if row is None:
                            raise ValueError("Unknown entry")
                        with db:
                            key = ledger.add_record(db, row)
                        return self.send({"id": key})
                else:
                    db.execute("BEGIN")
                    if path == "/api/queue":
                        rows = db.execute("SELECT * FROM queue ORDER BY (SELECT rowid FROM claim WHERE id=queue.id)")
                        return self.send([dict(r) for r in rows])
                    if path == "/api/item":
                        return self.send(get_item(db, params["id"]))
                    if path == "/api/records":
                        return self.send(list_records(db, params))
                    if path == "/api/export":
                        data = ledger.export(db, int(params["through"]) if "through" in params else None)
                        return self.send(data, filename=f"approved-{data['through']}.json")
            self.send({"error":"Not found"}, code=404)
        except ledger.Conflict as exc:
            self.send({"error":str(exc)}, code=409)
        except (ValueError, TypeError, KeyError, AttributeError, OverflowError) as exc:
            self.send({"error":str(exc)}, code=400)
        except sqlite3.Error:
            self.send({"error":"Database error. Refresh before retrying."}, code=500)

    def static(self, path):
        name = {"/":"index.html", "/review":"review.html"}.get(path, path[1:])
        if name in PUBLIC or re.fullmatch(r"assets/[A-Za-z0-9-]+\.(jpg|woff2)", name):
            file = ledger.ROOT/name
        elif path.startswith("/source/") and path[8:] in ledger.MANIFEST:
            name = path[8:]
            file = ledger.FILES/name
            if not file.is_file() or ledger.digest(file) != ledger.MANIFEST[name]["sha256"]:
                return self.send({"error":"Source missing or changed"}, code=409)
        else:
            return self.send({"error":"Not found"}, code=404)
        if not file.is_file():
            return self.send({"error":"File missing"}, code=404)
        data = file.read_bytes()
        if name == "index.html":
            data = data.replace(b'<a href="#method">Coverage', b'<a href="/review">Review desk</a><a href="#method">Coverage')
        self.send(data, mimetypes.guess_type(name)[0] or "application/octet-stream",
                  filename=name if name.endswith((".zip",".csv")) else None)

    def do_GET(self):
        self.dispatch()

    def do_POST(self):
        self.dispatch(True)

    def log_message(self, *args):
        pass  # Avoid logging searches or review context.


def server(port, database=ledger.DB):
    httpd = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    httpd.database = database
    return httpd


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    ledger.initialize()
    with server(args.port) as httpd:
        print(f"Review desk at http://127.0.0.1:{httpd.server_port}/review", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
