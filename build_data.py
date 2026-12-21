"""Build the pilot from the audit downloads and oppexp22.zip. No network."""
import argparse
import csv
import json
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from zipfile import ZipFile

from audit_2024 import QUARTERS, TERMS, normalize

# Office code, Bioguide ID, candidate ID, party in 2024, display name, Clerk ID.
ROSTER = [
    ("NC12ADA","A000370","H4NC12100","D","Alma Adams","10066961"),
    ("AL04ADR","A000055","H6AL04098","R","Robert Aderholt","10067693"),
    ("CA33AGP","A000371","H2CA31125","D","Pete Aguilar","10067524"),
    ("MO04ALM","A000379","H2MO04207","R","Mark Alford","10067381"),
    ("GA12ALR","A000372","H2GA12121","R","Rick Allen","10071878"),
    ("RI01AMG","A000380","H4RI01265","D","Gabe Amo","10066976"),
    ("NV02AMM","A000369","H2NV02395","R","Mark Amodei","10067998"),
    ("TX19ARJ","A000375","H6TX19099","R","Jodey Arrington","10067582"),
    ("MA04AUJ","A000148","H0MA04192","D","Jake Auchincloss","10065692"),
    ("IA02HIA","H001091","H0IA01174","R","Ashley Hinson","10066620"),
]

def records(root, year):
    with ZipFile(root / f'oppexp{year}.zip') as archive:
        for line in archive.open('oppexp.txt'):
            yield line.rstrip().split(b'|')

def add(person, channel, month, label):
    person[channel][month-1] += 1
    if any(normalize(term) in normalize(label) for term in TERMS.get(person['doc'], [])):
        raise ValueError("Possible match needs review before refreshing the pilot")

def collect_campaign(emit, year, line, person_id, row):
    def text(index):
        return row[index].decode("cp1252", errors="replace").strip()
    emit(f"oppexp{year}.zip", line, person_id, "Campaign",
         datetime.strptime(text(12), "%m/%d/%Y").date().isoformat(),
         text(8), text(13), text(15), text(18), text(22), text(4),
         text(23), text(24), "", "")


def build(root, emit=None):
    with ZipFile(root / '2024FD.zip') as archive:
        filings = csv.DictReader(archive.read('2024FD.txt').decode('cp1252').splitlines(), delimiter='\t')
        dates = {r['DocID']: r['FilingDate'] for r in filings if r['FilingType'] == 'O'}
    with ZipFile(root / 'ccl24.zip') as archive:
        links = [r.decode().split('|') for r in archive.open('ccl.txt')]
    offices, campaigns = {}, {}
    for code, bio, candidate, party, name, doc in ROSTER:
        committee, = {r[3] for r in links if r[0]==candidate and r[1]=='2024' and r[5]=='P'}
        person = dict(code=code, id=bio, party=party, name=name, doc=doc, filed=dates[doc],
                      committee=committee, office=[0]*12, campaign=[0]*12)
        offices[code] = campaigns[committee.encode()] = person
    for filename in QUARTERS:
        with (root / filename).open(encoding='cp1252', newline='') as f:
            reader = csv.DictReader(f)
            reader.fieldnames = [name.strip() for name in reader.fieldnames]
            for r in reader:
                person = offices.get(r['ORGANIZATION CODE'])
                if person and r['SORT SEQUENCE']=='DETAIL' and r['DATA SOURCE']=='AP' and r['PROGRAM']=='OFFICIAL EXPENSES OF MEMBERS':
                    date = datetime.strptime(r['TRANSACTION DATE'], '%d-%b-%y')
                    if date.year == 2024:
                        add(person, 'office', date.month, r['VENDOR NAME'])
                        if emit:
                            emit(filename, reader.line_num, person["id"], "Office",
                                 date.date().isoformat(), r["VENDOR NAME"].strip(),
                                 r["AMOUNT"].strip(), r["DESCRIPTION"].strip(), "",
                                 r["DOCUMENT"].strip(), "", r["VENDOR ID"].strip(), "",
                                 r["PERFORM START DT"], r["PERFORM END DT"])
    for line, r in enumerate(records(root,24), 1):
        if r[0] in campaigns and r[5:7]==[b'17',b'F3'] and r[12].endswith(b'/2024'):
            add(campaigns[r[0]], 'campaign', int(r[12][:2]), r[8].decode('cp1252',errors='replace'))
            if emit:
                collect_campaign(emit, 24, line, campaigns[r[0]]['id'], r)
    rent = []
    for line, r in enumerate(records(root,22), 1):
        if r[0]==b'C00730150' and r[8]==b'LIBERTY 1776, LLC' and r[12].endswith(b'/2022') and r[18]!=b'X':
            if emit:
                collect_campaign(emit, 22, line, 'N000026', r)
            rent.append(dict(date=datetime.strptime(r[12].decode(),'%m/%d/%Y').date().isoformat(),
                             cents=int(Decimal(r[13].decode())*100), file=r[22].decode(),
                             image=r[4].decode(), purpose=r[15].decode()))
    rent.sort(key=lambda row: row['date'])
    if [(r['file'], r['cents']) for r in rent] != [('1723883',500000),('1723895',500000)]:
        raise ValueError("Historical evidence changed. Recheck reviewed claims.")
    return dict(members=list(offices.values()), payments=rent, terms=TERMS)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    data = build(parser.parse_args().directory)
    Path(__file__).with_name('data.js').write_text('const pilot = '+json.dumps(data,indent=2)+';\n')
