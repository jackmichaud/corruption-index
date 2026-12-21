# Civic Ledger

Open [index.html](index.html) in a browser. The prototype runs from disk, including its fonts, graphics, portraits and data. External evidence links require internet access. No accounts, keys, build step or server are required to view it.

## Try the pilot

1. Sort the member directory by office or campaign records. Each monthly chart has its own scale. Open a row to see monthly counts, filing IDs and the source links.
2. Open Jake Auchincloss and compare the 2024 report with its April 2026 amendment.
3. In Financial explorer, filter by spouse or search for Liberty. The two 2022 rent entries come from a separate historical example. Follow the case file for the FEC references, the amended disclosure and the committee findings.
4. Open Scoring demo and change the fictional judgment to Vacated. The score and rank change. No real member has been assigned a score.

## Scope

The ten offices are a convenience sample. The directory counts 7,969 House accounts payable records and 6,998 FEC operating expense records, including adjustments and memo rows. These counts do not measure dollars, unique payments or misconduct. For the broader screening totals and source definitions, see [the research memo](research.md).

The financial explorer includes a manual selection of 15 business-name fragments across four reports. The 2024 screen found no payee label matches. No exact payment-date ownership interval has been established for the historical example. The source library links to official documents and ZIPs. Case summaries and filing comparisons are manually curated. There is no live monitoring, database, reviewer workflow or complete ethics search.

## Rebuild the local snapshot

Use Python 3.10 or later with an English date locale. Collect the seven files in the [reproduction instructions](research.md#reproducing-the-checks) and [oppexp22.zip](https://www.fec.gov/files/bulk-downloads/2022/oppexp22.zip) into a folder outside this project. Leave ZIPs compressed.

```sh
python3 audit_2024.py /path/to/downloads
python3 build_data.py /path/to/downloads
```

Compare the audit output to [the initial snapshot](audit_2024.json) before rebuilding. The builder writes data.js and stops on newly matched labels or unexpected historical payment totals. Each office is identified by its full organization code. Campaign committees are mapped by FEC candidate ID and 2024 designation. The script does not re-extract PDF annotations in app.js. Review those against the original filings on refresh.

## Browser tests

The optional smoke test uses Node.js and Playwright Chromium. In a development checkout, install the test dependency with `npm install --no-save --no-package-lock playwright-core@1.49.1`, install Chromium with `npx playwright-core install chromium`, then run `node smoke.cjs`. It opens the local HTML, checks widths from 320 to 1440 pixels and exercises the interactive views.

## Credits

Portraits come from [United States congressional images](https://github.com/unitedstates/images), matched using [congress-legislators](https://github.com/unitedstates/congress-legislators). Public Sans and Source Serif 4 are bundled with their licenses in assets. See the [project brief](corruption-index-project.md) for the intended full product and the [research memo](research.md) for publishing considerations.
