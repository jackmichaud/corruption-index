"""Reproduce the aggregate checks in research.md from local public files.

Run python3 audit_2024.py DIRECTORY. Uses the standard library, no network.
Counts source rows, without deduplication, member attribution or scoring.
"""
import argparse
import csv
import hashlib
import io
import json
import re
from collections import Counter
from pathlib import Path
from zipfile import ZipFile

QUARTERS = (
    "JAN-MAR-2024-SOD-DETAIL-GRID-FINAL.csv",
    "APRIL-JUNE-2024-SOD-DETAIL-GRID-FINAL.csv",
    "JULY-SEPTEMBER_2024_SOD_DETAIL_GRID-FINAL.csv",
    "OCTOBER-DECEMBER-2024-SOD-DETAIL-GRID-FINAL.csv",
)
# Selected strings for a coverage test, not verified entity identifiers.
TERMS = {
    "10067693": ["Elko Mains", "Greenbrier Enterprises", "Armadale Properties",
                 "Hoggle Ridge Properties", "Shirleys Dacha"],
    "10067381": ["Alford Image", "Mark Alford Designs", "Mark Allen Alford"],
    "10071878": ["RAWA Leasing", "1015 Broad", "RW Allen", "Champions Retreat Cottage"],
    "10066620": ["High Street Insurance", "Bam Development", "ANP Properties"],
}


def normalize(label):
    return re.sub("[^A-Z0-9]", "", label.upper())


PATTERN = re.compile("|".join(normalize(x) for group in TERMS.values() for x in group))


def check_name(counts, name):
    label = normalize(name)
    if "ADOBE" in label:  # Common text to check that both searches see real payee labels.
        counts["control_adobe"] += 1
    if PATTERN.search(label):
        counts["label_hits"] += 1


def disclosure_counts(root):
    with ZipFile(root / "2024FD.zip") as archive:
        rows = list(csv.DictReader(io.TextIOWrapper(archive.open("2024FD.txt"),
                                                    encoding="cp1252"), delimiter="\t"))
    return {kind: Counter(row["FilingDate"].split("/")[-1] for row in rows
                          if row["FilingType"] == kind) for kind in ("O", "A")}


def office_counts(root):
    counts = Counter(rows=0, label_hits=0)
    labels = set()
    for filename in QUARTERS:
        with (root / filename).open(encoding="cp1252", newline="") as file:
            reader = csv.reader(file)
            headers = [s.strip() for s in next(reader)]
            for row in reader:
                if len(row) != len(headers):
                    raise ValueError((filename, reader.line_num))
                r = dict(zip(headers, (s.strip() for s in row)))
                if (r["PROGRAM"], r["SORT SEQUENCE"], r["DATA SOURCE"]) != (
                        "OFFICIAL EXPENSES OF MEMBERS", "DETAIL", "AP"):
                    continue
                counts["rows"] += 1
                vendor = r["VENDOR NAME"]
                if not r["VENDOR ID"]:
                    counts["blank_id"] += 1
                if r["VENDOR ID"] in ("33707", "0000033707"):
                    counts[r["VENDOR ID"]] += 1
                    labels.add(vendor)
                if r["AMOUNT"].startswith("-"):
                    counts["negative"] += 1
                if r["TRANSACTION DATE"] != r["PERFORM END DT"]:
                    counts["date_strings_differ"] += 1
                check_name(counts, vendor)
    counts["distinct_labels_for_two_id_formats"] = len(labels)
    return counts


def campaign_counts(root):
    with ZipFile(root / "ccl24.zip") as archive:
        links = [line.rstrip().split(b"|") for line in archive.open("ccl.txt")]
    committees = {r[3] for r in links if r[0].startswith(b"H") and r[5] == b"P"}
    counts = Counter(rows=0, label_hits=0)
    with ZipFile(root / "oppexp24.zip") as archive:
        for line in archive.open("oppexp.txt"):
            r = line.rstrip().split(b"|")
            if len(r) < 25:
                raise ValueError("Unexpected operating expenditure row")
            if r[0] not in committees or r[5:7] != [b"17", b"F3"] or not r[12].endswith(b"/2024"):
                continue
            counts["rows"] += 1
            if r[18] == b"X":
                counts["memo_x"] += 1
            if r[13].startswith(b"-"):
                counts["negative"] += 1
            check_name(counts, r[8].decode("cp1252", errors="replace"))
    return counts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    root = parser.parse_args().directory
    inputs = (*QUARTERS, "2024FD.zip", "ccl24.zip", "oppexp24.zip")
    hashes = {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in inputs}
    print(json.dumps(dict(sha256=hashes, clerk=disclosure_counts(root),
                          house=office_counts(root), fec=campaign_counts(root)), indent=2))
