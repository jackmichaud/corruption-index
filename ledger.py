"""Frozen House pilot, local evidence store and review history."""
import argparse
import hashlib
import json
import shutil
import sqlite3
import tempfile
import urllib.request
from contextlib import closing
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

from audit_2024 import TERMS
from build_data import build

ROOT = Path(__file__).resolve().parent
HOME = ROOT / ".ledger"
DB = HOME / "pilot.sqlite"
FILES = HOME / "sources"
MANIFEST = json.loads((ROOT / "sources.json").read_text())
STATES = ("Pending", "Needs evidence", "Approved", "Rejected")


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def fingerprint():
    pins = ("sources.json", "annotations.js", "data.js", "schema.sql", "audit_2024.py",
            "build_data.py", "ledger.py")
    return hashlib.sha256("".join(digest(ROOT / name) for name in pins).encode()).hexdigest()


def verify(fetch=False, folder=FILES):
    folder.mkdir(exist_ok=True, parents=True)
    errors = []
    for name, spec in MANIFEST.items():
        path = folder / name
        if fetch and not path.exists():
            with tempfile.TemporaryDirectory(dir=folder) as tmp:
                candidate = Path(tmp) / name
                try:
                    with urllib.request.urlopen(spec["url"], timeout=60) as src, candidate.open("wb") as out:
                        shutil.copyfileobj(src, out)
                    if digest(candidate) == spec["sha256"]:
                        candidate.rename(path)
                    else:
                        errors.append(name + " upstream bytes differ")
                except OSError as exc:
                    errors.append(f"{name} download failed: {exc}")
        if not path.is_file() or digest(path) != spec["sha256"]:
            errors.append(name + " missing or changed")
    if errors:
        raise ValueError("Source verification failed. Restore the pinned copies.\n" + "\n".join(errors))


def connect(path=DB):
    db = sqlite3.connect(path, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    return db


def add_record(db, row):
    key = f"entry-{row['id']}"
    db.execute("INSERT OR IGNORE INTO claim VALUES(?,?,?,?,?,?,?)", (
        key, row["member"], row["channel"]+" record", row["payee"] or "Unnamed payee",
        "Check the reported payee, amount and date against this source row. "
        "Approval covers this row only. It establishes no ownership or misconduct.",
        row["recorded"], row["id"]))
    return key


def seed(db, folder):
    db.executemany("INSERT INTO source VALUES(?,?,?)",
                   [(n, s["url"], s["sha256"]) for n, s in MANIFEST.items()])
    # The public pilot and reviewer share the same extraction, down to the row.
    lines = []

    def capture(*row):
        values = list(row)
        cents = Decimal(values[6]) * 100
        if cents != int(cents):
            raise ValueError("Fractional cents in source")
        values[6] = int(cents)
        lines.append(values)

    data = build(folder, capture)
    if (ROOT / "data.js").read_bytes() != ("const pilot = "+json.dumps(data, indent=2)+";\n").encode():
        raise ValueError("Dashboard drift: data.js differs from the rebuilt data")
    for m in data["members"]:
        db.execute("INSERT INTO member VALUES(?,?,?,?,?)",
                   (m["id"], m["name"], m["code"], m["committee"], m["doc"]+".pdf"))
    db.executemany("INSERT INTO member VALUES(?,?,?,?,?)", [
        ("N000026", "Troy Nehls", None, "C00730150", "10055651.pdf"),
        ("H001058", "Bill Huizenga", None, None, None)])
    db.executemany("INSERT INTO entry VALUES(NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", lines)

    def claim(key, member, kind, title, assertion, period, citations):
        db.execute("INSERT INTO claim VALUES(?,?,?,?,?,?,NULL)",
                   (key, member, kind, title, assertion, period))
        db.executemany("INSERT INTO citation VALUES(?,?,?,?,?)",
                       [(key, name+".pdf", page, label, needle)
                        for name, page, label, needle in citations])

    notes = json.loads((ROOT / "annotations.js").read_text().removeprefix("const annotations = ").strip().removesuffix(";"))
    claim("stock", "A000148", "Amendment", "State Street restricted stock",
          notes["amendment"], "2024 · amended April 2026", [
              ("10074498", 3, "Amended Schedule A", "unvested shares"),
              ("10065692", 3, "Original Schedule A", "State Street")])
    for m in data["members"]:
        doc = m["doc"]
        for i, (name, role, page) in enumerate(notes["details"].get(doc, [])):
            term = TERMS[doc][i]
            claim(f"{doc}-{i}", m["id"], "Disclosure", name,
                  f"Schedule A lists this business under the {role.lower()}’s interests. "
                  "Check the owner code and any holding company. The year alone cannot establish payment-date ownership.",
                  "2024", [(doc, page, "Schedule A · "+role, term)])
    for row in db.execute("SELECT * FROM entry WHERE file='oppexp22.zip' ORDER BY recorded"):
        add_record(db, row)
    claim("liberty", "N000026", "Amendment", "Liberty 1776 LLC",
          "The amendment adds a proprietor position with no compensation reported for that role.",
          "2022 · amended February 2024", [
              ("10056813", 2, "Amended Schedule E", "Liberty 1776"),
              ("10055651", 2, "Original disclosure", "")])
    claim("nehls", "N000026", "Ethics report", "Campaign finance reproval",
          notes["nehls"], "November 2026", [
              ("nehls", 7, "Committee conclusion", "inattention"),
              ("nehls", 6, "Ownership", "Liberty 1776 LLC"),
              ("nehls", 29, "Disclosure omission", "either knowing or willful")])
    claim("huizenga", "H001058", "Ethics report", "Campaign recordkeeping",
          notes["huizenga"], "June 2024", [
              ("huizenga", 10, "Recordkeeping", "recordkeeping practices"),
              ("huizenga", 7, "Disposition", "did not merit")])
    return data


def initialize(path=DB, folder=FILES):
    verify(folder=folder)
    version = fingerprint()
    with closing(connect(path)) as db, db:
        db.executescript((ROOT / "schema.sql").read_text())
        db.execute("BEGIN IMMEDIATE")
        current = db.execute("SELECT fingerprint FROM snapshot").fetchone()
        if current:
            if current[0] != version:
                raise ValueError("Snapshot mismatch. Preserve this DB and use a fresh database for changed inputs.")
            return
        seed(db, folder)
        db.execute("INSERT INTO snapshot VALUES(?,?)", (version, now()))


class Conflict(Exception):
    pass


def decide(db, key, expected, status, reviewer, reason):
    reviewer, reason = reviewer.strip(), reason.strip()
    if status not in STATES or not 1 <= len(reviewer) <= 80 or not 1 <= len(reason) <= 2000:
        raise ValueError("Provide a reviewer, reason and valid decision.")
    with db:
        db.execute("BEGIN IMMEDIATE")
        item = db.execute("SELECT * FROM queue WHERE id=?", (key,)).fetchone()
        if not item or item["revision"] != expected:
            raise Conflict("This review changed. Reload it before submitting another decision.")
        if item["status"] == status:
            raise ValueError("Choose a different status.")
        db.execute("INSERT INTO decision VALUES(NULL,?,?,?,?,?,?)",
                   (key, expected+1, status, reviewer, reason, now()))


def evidence(db, item):
    sources = [dict(r) for r in db.execute(
        "SELECT c.file,page,label,needle,url,sha256 FROM citation c JOIN source s USING(file) "
        "WHERE claim=? ORDER BY c.rowid", (item["id"],))]
    if item["entry_id"]:
        sources.append(dict(db.execute(
            "SELECT e.*,s.url,s.sha256 FROM entry e JOIN source s USING(file) WHERE e.id=?",
            (item["entry_id"],)).fetchone()))
    return sources


def export(db, through=None):
    # Reconstruct the state at an event boundary without including private notes.
    last = db.execute("SELECT COALESCE(MAX(id),0) FROM decision").fetchone()[0]
    through = last if through is None else through
    if not 0 <= through <= last:
        raise ValueError("Unknown revision")
    rows = db.execute("""SELECT c.*,m.name,d.revision,d.created_utc FROM claim c
        JOIN member m ON m.id=c.member JOIN decision d ON d.claim=c.id
        WHERE d.id=(SELECT max(id) FROM decision WHERE claim=c.id AND id<=?)
        AND d.status='Approved' ORDER BY c.id""", (through,))
    return dict(snapshot=db.execute("SELECT fingerprint FROM snapshot").fetchone()[0],
                through=through, approved=[dict(r, evidence=evidence(db, r)) for r in rows])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["fetch", "verify", "init", "backup"])
    opts = parser.parse_args()
    if opts.action == "init":
        initialize()
        print("Database ready", DB)
    elif opts.action == "backup":
        backup = HOME / ("backup-"+now().replace(":", "-")+".sqlite")
        if not DB.exists() or backup.exists():
            raise SystemExit("Missing database or backup already exists")
        with closing(connect()) as src, closing(connect(backup)) as dst:
            src.backup(dst)
        print(backup)
    else:
        verify(opts.action == "fetch")
        print(f"Verified {len(MANIFEST)} source files")
