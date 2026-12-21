CREATE TABLE IF NOT EXISTS snapshot (
  fingerprint TEXT PRIMARY KEY, imported_utc TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS source (
  file TEXT PRIMARY KEY, url TEXT NOT NULL, sha256 TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS member (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, office TEXT, committee TEXT, filing TEXT REFERENCES source
);
CREATE TABLE IF NOT EXISTS entry (
  id INTEGER PRIMARY KEY, file TEXT NOT NULL REFERENCES source, line INTEGER NOT NULL,
  member TEXT NOT NULL REFERENCES member, channel TEXT NOT NULL,
  recorded TEXT NOT NULL, payee TEXT NOT NULL, cents INTEGER NOT NULL,
  purpose TEXT, memo TEXT, document TEXT, image TEXT, reference TEXT, parent TEXT,
  service_start TEXT, service_end TEXT, UNIQUE(file, line)
);
CREATE INDEX IF NOT EXISTS member_entries ON entry(member,recorded);
CREATE TABLE IF NOT EXISTS claim (
  id TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES member, kind TEXT NOT NULL,
  title TEXT NOT NULL, assertion TEXT NOT NULL, period TEXT NOT NULL,
  entry_id INTEGER UNIQUE REFERENCES entry
);
CREATE TABLE IF NOT EXISTS citation (
  claim TEXT NOT NULL REFERENCES claim, file TEXT NOT NULL REFERENCES source,
  page INTEGER NOT NULL, label TEXT NOT NULL, needle TEXT NOT NULL,
  PRIMARY KEY(claim,file,page)
);
CREATE TABLE IF NOT EXISTS decision (
  id INTEGER PRIMARY KEY, claim TEXT NOT NULL REFERENCES claim, revision INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('Approved','Rejected','Needs evidence','Pending')),
  reviewer TEXT NOT NULL CHECK(length(trim(reviewer))>0), reason TEXT NOT NULL CHECK(length(trim(reason))>0),
  created_utc TEXT NOT NULL, UNIQUE(claim,revision)
);
CREATE TRIGGER IF NOT EXISTS no_edit BEFORE UPDATE ON decision
BEGIN SELECT RAISE(ABORT,'Append a new decision instead'); END;
CREATE TRIGGER IF NOT EXISTS no_delete BEFORE DELETE ON decision
BEGIN SELECT RAISE(ABORT,'Append a new decision instead'); END;
CREATE VIEW IF NOT EXISTS queue AS
SELECT c.*, m.name, COALESCE(d.status,'Pending') status, COALESCE(d.revision,0) revision
FROM claim c JOIN member m ON c.member=m.id
LEFT JOIN decision d ON d.id=(SELECT id FROM decision WHERE claim=c.id ORDER BY revision DESC LIMIT 1);
