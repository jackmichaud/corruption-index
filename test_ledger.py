"""Use a disposable copy. Integration tests require an initialized pilot."""
from contextlib import closing
import sqlite3
import tempfile
import unittest
from pathlib import Path

import ledger
import serve


class TestLedger(unittest.TestCase):
    def setUp(self):
        if not ledger.DB.is_file():
            self.fail("Run python3 ledger.py init first")
        self.db = ledger.connect(":memory:")
        self.addCleanup(self.db.close)
        with closing(ledger.connect()) as db:
            db.backup(self.db)

    def test_totals(self):
        self.assertEqual(self.db.execute("PRAGMA integrity_check").fetchone()[0], "ok")
        self.assertEqual(list(self.db.execute("PRAGMA foreign_key_check")), [])
        counts = dict(self.db.execute("SELECT channel,COUNT(*) FROM entry WHERE recorded LIKE '2024-%' GROUP BY channel"))
        self.assertEqual(counts, {"Office":7969, "Campaign":6998})
        rows = serve.list_records(self.db, {"q":"LIBERTY 1776"})["rows"]
        self.assertEqual([(r["recorded"],r["cents"]) for r in rows],
                         [("2022-08-26",500000), ("2022-03-01",500000)])
        self.assertTrue(all(r["line"] and r["image"] for r in rows))

    def test_sources(self):
        for row in self.db.execute("SELECT * FROM queue"):
            docs = serve.get_item(self.db, row["id"])["sources"]
            self.assertTrue(docs)
            for doc in docs:
                self.assertEqual(ledger.MANIFEST[doc["file"]]["sha256"], doc["sha256"])
                if "page" in doc and serve.PDF_TOOL:
                    self.assertTrue(doc["excerpt"], doc["file"])

    def test_replay(self):
        row = self.db.execute("SELECT * FROM entry WHERE id NOT IN (SELECT entry_id FROM claim WHERE entry_id IS NOT NULL) LIMIT 1").fetchone()
        with self.db:
            key = ledger.add_record(self.db, row)
            self.assertEqual(key, ledger.add_record(self.db, row))
        for reviewer, note in [("", "why"), ("XX", "  ")]:
            with self.assertRaises(ValueError):
                ledger.decide(self.db,key,0,"Approved",reviewer,note)
        ledger.decide(self.db,key,0,"Approved","XX","Private test reason")
        before = ledger.export(self.db)
        self.assertIn(key,[a["id"] for a in before["approved"]])
        self.assertNotIn("Private test reason",str(before))
        with self.assertRaises(ledger.Conflict):
            ledger.decide(self.db,key,0,"Rejected","YY","Stale tab")
        for i, status in enumerate(["Pending","Needs evidence","Rejected"],1):
            ledger.decide(self.db,key,i,status,"XX","Second review")
        self.assertNotIn(key,[a["id"] for a in ledger.export(self.db)["approved"]])
        self.assertEqual(ledger.export(self.db,before["through"]),before)
        self.assertEqual(len(serve.get_item(self.db,key)["history"]),4)
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("DELETE FROM decision WHERE claim=?", (key,))

    def test_missing_downloads(self):
        with tempfile.TemporaryDirectory() as root:
            with self.assertRaises(ValueError):
                ledger.verify(folder=Path(root))

    def test_rebuild(self):
        with tempfile.TemporaryDirectory() as root:
            path = Path(root)/"test.sqlite"
            ledger.initialize(path)
            with closing(ledger.connect(path)) as rebuilt:
                for table in ["source","member","entry","citation"]:
                    sql = f"SELECT * FROM {table} ORDER BY rowid"
                    self.assertEqual(list(rebuilt.execute(sql)),list(self.db.execute(sql)))
                self.assertEqual(rebuilt.execute("SELECT COUNT(*) FROM queue").fetchone()[0],21)
                ledger.decide(rebuilt, "stock", 0, "Needs evidence", "test", "Verify")
                ledger.initialize(path)
                self.assertEqual(serve.get_item(rebuilt,"stock")["status"],"Needs evidence")


if __name__ == "__main__":
    unittest.main()
