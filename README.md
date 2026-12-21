# Civic Ledger

Open [index.html](index.html) in a browser. The prototype runs from disk, including its fonts, graphics, portraits and data. External evidence links require internet access. No accounts, keys, build step or server are required to view it.

## Try the pilot

1. Sort the member directory by office or campaign records. Each monthly chart has its own scale. Open a row to see monthly counts, filing IDs and the source links.
2. Open Jake Auchincloss and compare the 2024 report with its April 2026 amendment.
3. In Financial explorer, filter by spouse or search for Liberty. The two 2022 rent entries come from a separate historical example. Follow the case file for the FEC references, the amended disclosure and the committee findings.
4. Open Scoring demo and change the fictional judgment to Vacated. The score and rank change. No real member has been assigned a score.

## Scope

The ten offices are a convenience sample. The directory counts 7,969 House accounts payable records and 6,998 FEC operating expense records, including adjustments and memo rows. These counts do not measure dollars, unique payments or misconduct. For the broader screening totals and source definitions, see [the research memo](research.md).

The financial explorer includes a manual selection of 15 business-name fragments across four reports. The 2024 screen found no payee label matches. No exact payment-date ownership interval has been established for the historical example. The source library links to official documents and ZIPs. Case summaries and filing comparisons are manually curated. Coverage is limited to the pilot and has no live monitoring or complete ethics search.

## Local review desk

Run `python3 serve.py` from this folder and open [Review desk](http://127.0.0.1:8765/review). Python 3.10+ with SQLite is sufficient. Poppler’s optional `pdftotext` adds inline excerpts. Archived PDFs still open without it. Use the Python server for reviews. Opening index.html directly keeps the static dashboard available offline.

- **Review queue** starts with 21 unapproved claims. Check page numbers, owner codes, report context and transaction references. Text extraction may shift columns. Open the saved page for the authoritative layout.
- **Source records** searches the ten offices and principal committees, plus the two historical rows, by payee, member, ISO date, document, purpose or image number. Inspect a row and add it to review. Repeated additions open its existing review.
- Enter your name or initials, select an outcome and explain why. Reopen a prior decision or supersede it. Every change creates a new numbered event. Stale tabs must reload. Unsaved drafts do not persist.
- **Export approved** produces a local JSON file of approved claims with supporting references and hashes. It omits review notes and reviewer names. To reproduce an earlier export, use `/api/export?through=3` with its event number on the same database. Approval does not publish, change the public demo or assign points.
- `python3 ledger.py backup` takes a consistent local SQLite backup. Preserve it separately with the matching code and source archive. To restore, stop the server and copy the backup to `.ledger/pilot.sqlite` in a fresh copy of the matching replay kit.

The desk is a single-user local tool. Initials are self-reported. Anyone with access to the local service can review records. Keep it on loopback. Avoid serving the whole project through a generic web server, which could expose the .ledger folder. Database files, backups and original filings stay outside Git. Review source use restrictions before sharing any archive or export.

## Reproduce the pilot

1. Extract the private `.ledger/civic-ledger-replay.zip` kit into a new directory, then enter the extracted civic-ledger folder. It includes the pinned source files, snapshot, code and assets. It excludes the database and review decisions. To recreate the kit from this workspace run `python3 replay.py`.
2. From a Git-only checkout, restore `.ledger/sources/` from that kit or run `python3 ledger.py fetch` to attempt the official downloads. The manifest pins 23 files by SHA-256. Upstream ZIPs may be regenerated. Fetch refuses changed bytes, even if the only change is ZIP metadata. The archived copies are required for exact replay when links or files change.
3. Run the following with English month names. The audit compares all seven audit inputs. Initialization checks all 23 files, regenerates the dashboard data in memory and compares its bytes to data.js before importing. Rerunning against the same initialized database verifies the input hashes and preserves previous decisions.

```sh
python3 ledger.py verify
python3 audit_2024.py .ledger/sources > .ledger/check.json
diff audit_2024.json .ledger/check.json
python3 ledger.py init
python3 -m unittest -v
python3 serve.py
```

The public snapshot is a frozen demonstration. `build_data.py` imports office rows using full organization codes and campaign rows using principal committee IDs. It stops if it detects a new matching label or unexpected historical rent totals. `annotations.js` contains shared manual annotations for the dashboard and reviewer. The narrative, member mappings, business selection, evidence locators and judgment calls require human review. The SQL import is reproducible at the record level. Database creation times, reviewer events and text rendering can vary. There is no scheduled refresh. Preserve the original database and use a separate working copy for a changed snapshot.

## Browser tests

Optional Node.js tests use Playwright Chromium. Install `npm install --no-save --no-package-lock playwright-core@1.49.1` and `npx playwright-core install chromium` in a development checkout. Run `node smoke.cjs` for the static dashboard and `node review_smoke.cjs` for the desk after initialization. The latter starts a temporary server on a separate port and tests decisions against a disposable database copy.

## Credits

Portraits come from [United States congressional images](https://github.com/unitedstates/images), matched using [congress-legislators](https://github.com/unitedstates/congress-legislators). Public Sans and Source Serif 4 are bundled with their licenses in assets. See the [project brief](corruption-index-project.md) for the intended full product and the [research memo](research.md) for publishing considerations.
