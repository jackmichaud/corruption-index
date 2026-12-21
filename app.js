const main = document.querySelector("main");
const modal = document.querySelector("dialog");
const byId = (id) => document.getElementById(id);
const { members, payments } = pilot;
const sum = (values) => values.reduce((a, b) => a + b, 0);
const money = (cents) => "$" + (cents / 100).toLocaleString("en-US");
const totalRent = money(sum(payments.map((p) => p.cents)));
const fmt = (date) =>
  new Date(date + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const clerk = (id, p = 1, y = 2024) =>
  `https://disclosures-clerk.house.gov/public_disc/financial-pdfs/${y}/${id}.pdf#page=${p}`;
const archive =
  "https://www.house.gov/the-house-explained/open-government/statement-of-disbursements/archive";
const fec = (y, file = "oppexp") =>
  `https://www.fec.gov/files/bulk-downloads/20${y}/${file}${y}.zip`;
const report =
  "https://ethics.house.gov/wp-content/uploads/2026/11/Committee-Report-Rep.-Nehls.pdf";
const huizenga =
  "https://ethics.house.gov/wp-content/uploads/2024/06/Committee-Report_58.pdf#page=10";
const paths = {
  arrow: "M4 12h16m-6-6 6 6-6 6",
  right: "m9 6 6 6-6 6",
  external: "M6 18 18 6M6 6h12v12",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  filter: "M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  date: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16",
  people:
    "M15 21v-2q0-5-6-5t-6 5v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-3q6 4 0 7m1 3q4 1 4 6",
  doc: "M6 2h8l5 5v15H5V2h1m7 0v6h6M8 12h8m-8 4h6",
  sort: "m8 9 4-4 4 4m-8 6 4 4 4-4",
  down: "M12 4v16m-6-6 6 6 6-6",
  up: "M12 20V4m-6 6 6-6 6 6",
  x: "m5 5 14 14M5 19 19 5",
  case: "M3 6h18v14H3zM8 6V3h8v3M3 11q9 4 18 0m-9 1v3",
  building:
    "M3 21h18M5 21V4h10v17m0-12h5v12M8 8h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1",
  flag: "M5 21V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9v.5",
};
const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const link = (href, text) =>
  `<a class="link" href="${href}" target="_blank" rel="noopener noreferrer">${text} ${icon("external")}</a>`;
const photo = (id) => `<img class="photo" src="assets/${id}.jpg" alt="">`;
const who = (m) =>
  `<span class="identity">${photo(m.id)}<span><b>${m.name}</b><small>${m.code.slice(0, 2)}-${m.code.slice(2, 4)}</small></span></span>`;
const party = (m) =>
  `<span class="party ${m.party}">${m.party === "D" ? "Democrat" : "Republican"}</span>`;
const search = (placeholder) =>
  `<label class="search">${icon("search")}<input type="search" aria-label="${placeholder}" id="search" placeholder="${placeholder}"></label>`;
const select = (id, label, options) =>
  `<select id="${id}" aria-label="${label}"><option value="">All ${label}</option>${options.map((v) => `<option>${v}</option>`).join("")}</select>`;
const button = (id, t, cls = "outline") =>
  `<button class="${cls}" id="${id}">${t}</button>`;
const intro = (title, desc) =>
  `<div class="intro"><div class="eyebrow">Civic Ledger / U.S. House</div><h1>${title}</h1><p>${desc}</p></div>`;
const show = (title, body) => {
  modal.innerHTML = `<div class="dialoghead"><h2 id="dialogtitle">${title}</h2><button aria-label="Close" id="close">${icon("x")}</button></div><div class="dialogbody">${body}</div>`;
  byId("close").onclick = () => modal.close();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
};
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  }
};
byId("sources").innerHTML = icon("book") + " Sources";
byId("sources").onclick = () =>
  show(
    "Source library",
    `
<p>Local pilot snapshot · December 21, 2026. Source files may change. ZIP links download data.</p>
<h3>House financial disclosures</h3>${link("https://disclosures-clerk.house.gov/FinancialDisclosure/ViewSearch", "Clerk search & use restrictions")}
${members.map((m) => link(clerk(m.doc), m.name + " · " + m.doc)).join("")}
${link(clerk("10074498", 3), "Auchincloss amendment · 10074498")}
<h3>Office and campaign activity</h3>${link(archive, "House quarterly detail CSVs · 2024")}${link(fec(24, "ccl"), "Candidate–committee links · ZIP")}${link(fec(24), "FEC operating expenditures · 2023–24 ZIP")}
<h3>Historical cases</h3>${link(fec(22), "FEC operating expenditures · 2021–22 ZIP")}${link(clerk("10055651", 2, 2022), "Nehls annual report · 2022")}${link(clerk("10056813", 2, 2022), "Nehls amendment · 2022")}${link(report, "House Ethics · Nehls")}${link(huizenga, "House Ethics · Huizenga")}
<h3>Roster & images</h3>${link("https://github.com/unitedstates/congress-legislators", "Congress legislators")}${link("https://github.com/unitedstates/images", "Congressional portraits")}`,
  );

function bars(data, cls) {
  const max = Math.max(...data, 1);
  return `<span class="bars ${cls}" aria-hidden="true">${data.map((n, i) => `<i style="height:${(n / max) * 100}%" title="${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[i]} · ${n}"></i>`).join("")}</span>`;
}
function spotlight() {
  return `<aside><article class="panel feature"><div class="eyebrow">${icon("case")} Case spotlight</div>
 <h2>Campaign rent payments</h2><div class="subject">${photo("N000026")} Troy Nehls <span>·</span> TX-22</div>
 <div class="flow"><div>${icon("flag")} Nehls for Congress</div>
 <div class="transfer"><span>${icon("down")}</span><strong>${totalRent}</strong> · 2 payments in 2022</div>
 <div>${icon("building")} Liberty 1776 LLC</div></div>
 <p>Trace two rent payments to a member-owned business and the later disclosure amendment.</p>
 <a href="#cases/nehls" class="primary">Explore case file ${icon("arrow")}</a></article>
 <a href="#demo" class="panel demo-link"><div><h3>Scoring demo</h3><small>Test the rubric on fictional cases</small></div>${icon("right")}</a></aside>`;
}
function directory() {
  main.innerHTML = `<div class="hero"><div class="wrap">${capitol()}<div class="hero-copy">
 <div class="eyebrow"><span class="rule"></span>U.S. House of Representatives</div>
 <h1>House accountability index</h1>
 <p>Explore financial disclosures, spending records and documented<br class="wide"> ethics findings for members of Congress.</p>
 <div class="meta"><span>${icon("date")} 2024 reporting year</span><span>${icon("people")} 10 members</span><span class="pilot">Pilot dataset</span></div>
 </div></div></div>
 <div class="wrap layout"><section class="panel directory">
 <div class="toolbar"><h2>Member directory</h2>${search("Search members")}<button class="outline" id="filters" aria-expanded="false">${icon("filter")} Filters</button></div>
 <div class="filters" id="options" hidden>${select("party", "parties", ["Democrat", "Republican"])}${select("state", "states", members.map((m) => m.code.slice(0, 2)).sort())}${button("clear", "Reset", "text")}</div>
 <div class="scroll"><table><thead><tr></tr></thead><tbody></tbody></table></div>
 <div class="footnote" id="count" aria-live="polite"></div>
 </section>${spotlight()}</div>`;
  let sort = "name",
    dir = 1;
  const cols = {
    name: "Member",
    party: "Party",
    office: "Office records",
    campaign: "Campaign records",
  };
  const value = (m) =>
    sort === "name"
      ? m.name.split(" ").at(-1)
      : sort === "party"
        ? m.party
        : sum(m[sort]);
  function render() {
    const query = byId("search").value.toLowerCase().trim().replaceAll("-", "");
    const filtered = members.filter(
      (m) =>
        (m.name + " " + m.code.slice(0, 4)).toLowerCase().includes(query) &&
        (!byId("party").value || m.party === byId("party").value[0]) &&
        m.code.startsWith(byId("state").value),
    );
    filtered.sort(
      (a, b) =>
        dir *
        String(value(a)).localeCompare(String(value(b)), "en", {
          numeric: true,
        }),
    );
    document.querySelector("thead tr").innerHTML =
      Object.entries(cols)
        .map(
          ([key, label]) =>
            `<th aria-sort="${sort === key ? (dir === 1 ? "ascending" : "descending") : "none"}"><button data-sort="${key}">${label} ${icon(sort === key ? (dir === 1 ? "up" : "down") : "sort")}</button></th>`,
        )
        .join("") + "<th></th>";
    document.querySelector("tbody").innerHTML =
      filtered
        .map(
          (m) =>
            `<tr data-id="${m.id}"><td><button>${who(m)}</button></td><td>${party(m)}</td>${["office", "campaign"].map((k) => `<td><div class="series">${sum(m[k]).toLocaleString("en-US")} ${bars(m[k], k)}</div></td>`).join("")}<td>${icon("right")}</td></tr>`,
        )
        .join("") ||
      '<tr><td colspan="5" class="empty">No matching members. <button id="reset">Clear filters</button></td></tr>';
    byId("count").innerHTML =
      `Showing ${filtered.length} of 10 members · Bars show January–December activity per row. <a href="#method">How we count records</a>`;
    byId("filters").classList.toggle(
      "active",
      !!(byId("party").value || byId("state").value),
    );
  }
  byId("filters").onclick = (e) => {
    byId("options").hidden = !byId("options").hidden;
    e.currentTarget.setAttribute("aria-expanded", !byId("options").hidden);
  };
  main.querySelector(".directory").onclick = (e) => {
    const col = e.target.closest("[data-sort]"),
      tr = e.target.closest("[data-id]");
    if (col) {
      const next = col.dataset.sort;
      dir =
        sort === next ? -dir : ["office", "campaign"].includes(next) ? -1 : 1;
      sort = next;
      render();
      document.querySelector('[data-sort="' + sort + '"]').focus();
    }
    if (tr) profile(members.find((m) => m.id === tr.dataset.id));
    if (["reset", "clear"].includes(e.target.id)) {
      for (const id of ["party", "state", "search"]) byId(id).value = "";
      render();
    }
  };
  for (const id of ["search", "party", "state"]) byId(id).oninput = render;
  render();
}

const details = {
  10067693: [
    ["Elko Mains LLC", "Spouse", 2],
    ["Greenbrier Enterprises LLC", "Spouse", 2],
    ["Armadale Properties LLC", "Spouse", 4],
    ["Hoggle Ridge Properties LLC", "Member", 4],
    ["Shirleys Dacha LLC", "Spouse", 4],
  ],
  10067381: [
    ["Alford Image Group LLC", "Member", 1],
    ["Mark Alford Designs LLC", "Member", 1],
    ["Mark Allen Alford, P.C.", "Member", 1],
  ],
  10071878: [
    ["RAWA Leasing Equipment", "Member", 4],
    ["1015 Broad Street LLC", "Member", 4],
    ["R.W. Allen & Associates, Inc.", "Spouse", 7],
    ["Champions Retreat Cottage LLC", "Spouse", 7],
  ],
  10066620: [
    ["High Street Insurance Partners", "Spouse", 1],
    ["Bam Development LLC", "Spouse", 1],
    ["ANP Properties", "Spouse", 1],
  ],
};
const mentions = members.flatMap((m) =>
  (details[m.doc] || []).map(([name, role, page], i) => ({
    name,
    role,
    page,
    m,
    term: pilot.terms[m.doc][i],
  })),
);
function profile(m) {
  const entries = mentions.filter((r) => r.m === m);
  show(
    m.name,
    `<div class="profile">${who(m)}${party(m)}</div>
 <h3>2024 financial disclosure</h3>
 ${link(clerk(m.doc), "Annual report · " + m.doc + " · filed " + m.filed)}
 ${m.doc === "10065692" ? button("compare", "Compare original & amendment") : ""}
 ${entries.length ? `<p>Selected business mentions. The name screen found no matching office or campaign entries for these terms.</p>${entries.map((r) => link(clerk(m.doc, r.page), r.name + " · " + r.role + " · p. " + r.page)).join("")}` : "<p>No business terms selected for this member in the pilot screen.</p>"}
 <h3>Record counts by month</h3>
 <table><thead><tr><th>2024</th><th>Office</th><th>Campaign</th></tr></thead><tbody>${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"
   .split(" ")
   .map(
     (v, i) =>
       `<tr><td>${v}</td><td>${m.office[i]}</td><td>${m.campaign[i]}</td></tr>`,
   )
   .join("")}</tbody></table>
 ${link(archive, "House detail CSVs · office " + m.code)}${link(fec(24), "FEC expenditure ZIP · " + m.committee)}
 <p>Each count includes signed adjustments and may include reimbursements or memo entries. Activity does not measure misconduct.</p>
 <h3>Findings review</h3><p>Not reviewed for ranking. The directory covers financial records only.</p>`,
  );
  if (byId("compare")) byId("compare").onclick = amendment;
}
function amendment() {
  show(
    "Disclosure amendment",
    `<p>Jake Auchincloss · 2024 annual disclosure · Schedule A</p>
 <div class="switch">${button("old", "Original · May 2025")}${button("new", "Amended · Apr 2026")}</div><div id="changes" aria-live="polite"></div>
 <p>The two additional entries describe unvested shares linked to spouse compensation. Both versions already identify the issuer. The amendment carries no misconduct points.</p>`,
  );
  function view(updated) {
    for (const k of ["old", "new"])
      byId(k).setAttribute("aria-pressed", updated === (k === "new"));
    byId("changes").innerHTML =
      `<h3>State Street · restricted stock</h3>${updated ? "<p>2 entries added on April 9, 2026</p><ul><li>Unvested shares · $500,001–$1,000,000</li><li>Deferred value award · $100,001–$250,000</li></ul>" : "<p>Neither restricted-stock entry appears in the May 6, 2025 filing.</p>"}${link(clerk(updated ? "10074498" : "10065692", 3), "Open " + (updated ? "amendment 10074498" : "original 10065692") + " · p. 3")}`;
  }
  byId("old").onclick = () => view(false);
  byId("new").onclick = () => view(true);
  view(true);
}
function explorer() {
  main.innerHTML = `<div class="wrap page">${intro("Financial explorer", "Explore 15 selected business names from 2024 disclosures and a separate historical example. A payment alone establishes no misconduct.")}
 <section class="panel"><div class="filters">${search("Business or member")}${select("year", "years", ["2024", "2022"])}${select("role", "relationships", ["Member", "Spouse"])}${select("kind", "records", ["Business mention", "Campaign payment", "Office payment"])}${button("clear", "Reset", "text")}</div>
 <div class="footnote" id="count" aria-live="polite"></div><div class="scroll"><table><thead><tr><th>Member</th><th>Business</th><th>Relationship</th><th>Record</th><th>Source</th></tr></thead><tbody></tbody></table></div></section>
 <p>The 2024 screen searched office and principal campaign labels for selected name fragments, including nested holdings. Zero hits cannot establish that no payments occurred. The historical example has separate evidence of ownership. Exact holding dates remain unverified.</p></div>`;
  const rows = [
    ...payments.map((p) => ({
      name: "Liberty 1776 LLC",
      role: "Member",
      year: "2022",
      m: { id: "N000026", name: "Troy Nehls", code: "TX22" },
      kind: "Campaign payment",
      p,
    })),
    ...mentions.map((r) => ({ ...r, year: "2024", kind: "Business mention" })),
  ];
  function update() {
    const q = byId("search").value.trim().toLowerCase();
    const result = rows.filter(
      (r) =>
        [r.name, r.m.name, r.term].join(" ").toLowerCase().includes(q) &&
        ["year", "kind", "role"].every(
          (k) => !byId(k).value || byId(k).value === r[k],
        ),
    );
    byId("count").textContent =
      `${result.length} records · ${result.filter((r) => r.p).length} historical payments · No confirmed payment-date overlaps`;
    document.querySelector("tbody").innerHTML =
      result
        .map(
          (r) =>
            `<tr><td>${who(r.m)}</td><td>${r.name}</td><td>${r.role}</td><td>${r.p ? money(r.p.cents) + " · " + fmt(r.p.date) : "2024 business mention"}<small>${r.p ? "Campaign rent" : "Search term: " + r.term}</small></td><td>${r.p ? '<a href="#cases/nehls">Case file →</a>' : link(clerk(r.m.doc, r.page), "p. " + r.page)}</td></tr>`,
        )
        .join("") ||
      '<tr><td colspan="5" class="empty">No matching records in this pilot.</td></tr>';
  }
  main.querySelector(".filters").oninput = update;
  byId("clear").onclick = () => {
    main.querySelectorAll("select,input").forEach((i) => (i.value = ""));
    update();
  };
  update();
}
const files = [
  [
    "nehls",
    "N000026",
    "Troy Nehls",
    "Campaign rent payments",
    "2022 payments · 2026 reproval",
  ],
  [
    "huizenga",
    "H001058",
    "Bill Huizenga",
    "Campaign recordkeeping",
    "2024 report · No sanction",
  ],
  [
    "amendment",
    "A000148",
    "Jake Auchincloss",
    "Disclosure amendment",
    "2024 filing · Version comparison",
  ],
];
function cases() {
  main.innerHTML = `<div class="wrap page">${intro("Case files", "Two House Ethics decisions and a separate disclosure comparison. These examples sit outside the directory’s financial screen.")}
 <div class="cards">${files.map(([key, id, name, title, tag]) => `<a class="panel" href="#cases/${key}"><div class="subject">${photo(id)}${name}</div><h2>${title}</h2><p>${tag}</p>Open file ${icon("arrow")}</a>`).join("")}</div></div>`;
}
const eventLine = (date, title, text) =>
  `<section class="event"><small>${date}</small><h3>${title}</h3><p>${text}</p></section>`;
function casePage(key) {
  const [, id, name, title, tag] = files.find((f) => f[0] === key);
  const ne = key === "nehls";
  main.innerHTML = `<div class="wrap page narrow"><a href="#cases">← All case files</a><h1>${title}</h1>
 <div class="subject">${photo(id)}${name} · ${tag}</div>
 <article class="panel reading">${
   ne
     ? `<h2>${totalRent} reported to Liberty 1776 LLC</h2>
 <p>Two rent entries from ${link("https://www.fec.gov/data/committee/C00730150/?cycle=2022", "Nehls for Congress · C00730150")} in calendar 2022. These payments to a business do not show what the member personally received.</p>
 ${payments.map((p) => eventLine(fmt(p.date), money(p.cents) + " · " + p.purpose.toLowerCase(), "Schedule B, line 17 · amended file " + p.file + " · image " + p.image)).join("")}
 ${link(fec(22), "Verify both entries in the FEC bulk ZIP")}
 ${eventLine("Aug 13, 2023", "Original annual filing", "The business name was absent from the extracted text. " + link(clerk("10055651", 2, 2022), "2022 annual report"))}
 ${eventLine("Feb 22, 2024", "Proprietor role added", "The member reported no compensation for the role. " + link(clerk("10056813", 2, 2022), "Schedule E · p. 2"))}
 ${eventLine("Nov 19, 2026", "Committee adopts reproval", "The committee identified the company as member-owned. It found campaign finance violations and attributed the Liberty 1776 violations to inattention. It found no evidence of knowing or willful omission from the disclosure. " + link(report, "Committee report · introduction and findings"))}
 <h3>Outside the 2024 decision window</h3><p>The adoption date controls eligibility. The payments and amendment earn no points. Exact ownership start and end dates were not independently verified here.</p>`
     : `
 ${eventLine("June 5, 2024", "Committee report submitted", "The committee identified a campaign recordkeeping violation. It found no clear pattern of misspending, recognized cooperation and corrective steps, and concluded that a sanction was unwarranted. " + link(huizenga, "Committee report · p. 10"))}
 <h3>No qualifying findings in the records reviewed.</h3><p>This lapse alone does not establish an improper advantage under the pilot rubric.</p>`
 }</article></div>`;
}

function methodology() {
  main.innerHTML = `<div class="wrap page narrow">${intro("Methodology", "House pilot · 2024 financial records · Research snapshot of December 21, 2026")}
 <article class="panel reading">
 <h2>What the directory measures</h2>
 <p>The first ten state district annual reports in the 2024 Clerk index form a convenience sample. We skipped the territorial delegate. Records refer to the member’s 2024 district. The counts measure filing activity. They carry no misconduct points.</p>
 <h3>Office records</h3><p>House accounts payable detail rows for official member expenses with 2024 transaction dates, grouped by organization code. These are system entry dates. They can differ from service and payment dates. Payroll and general ledger entries are excluded.</p>
 <h3>Campaign records</h3><p>Principal committee Form 3 line 17 operating expense entries dated in 2024. Counts include memo entries, adjustments and possible revisions. One underlying payment can appear on several lines. Monthly bars in each cell are scaled to that cell’s peak.</p>
 ${button("library", "Browse primary sources")}
 <h2>How we check ownership</h2><p>We selected 15 name fragments in four filings. The local script removes spaces and punctuation, uppercases names, and tests for a substring in each member’s office and principal campaign payee labels. Missing information, aliases and intermediaries can hide matches. A same-name result requires separate review of legal identity and timing.</p>
 <p>Only a documented interest covering a verified payment date qualifies as a confirmed overlap. A year-end holding or a listed position alone is insufficient.</p>
 <h2>What qualifies for a score</h2><p>Rubric 0.1 uses the first qualifying decision in 2024. An entered judgment or adopted House finding must establish personal misuse of authority for an improper advantage. Exclude allegations and pending appeals. Review the underlying conduct once per actor across proceedings and remove vacated findings unless another qualifying basis survives.</p>
 <p>Count one point each for established misuse, direct participation, coercion, demonstrated public harm, repeated acts and directing others. We have not completed comparable reviews of the ten members. Rankings are restricted to fictional examples.</p>
 <a href="#demo" class="primary">Try the scoring demo ${icon("arrow")}</a>
 </article></div>`;
  byId("library").onclick = () => byId("sources").click();
}
function demo() {
  main.innerHTML = `<div class="wrap page narrow">${intro("Scoring demo", "Fictional examples only · 2024 decision window · Rubric 0.1")}
 <article class="panel reading"><h2>Misconduct leaderboard</h2><p>Change the outcome of a fictional judgment to see how the ranking changes. Each listed factor contributes one point. Ties share a rank.</p>
 <label>Official A · judgment status <select id="status"><option>Upheld</option><option>On appeal</option><option>Vacated</option></select></label><label class="rank-sort">Sort by <select id="order"><option>Points</option><option>Official</option></select></label><div id="rank" aria-live="polite"></div>
 <a href="#method">Read the scoring rules →</a></article></div>`;
  const examples = [
    [
      "A",
      "Repeatedly diverted public staff time to a private company.",
      "Court judgment",
      "Misuse, direct participation, public harm, repetition",
    ],
    [
      "B",
      "Directed a subordinate to steer a contract to a relative.",
      "Adopted ethics finding",
      "Misuse, direct participation, directing others",
    ],
    ["C", "A complaint alleges a conflict of interest.", "Open inquiry", ""],
  ];
  function refresh() {
    const state = byId("status").value;
    const rows = examples
      .map(([id, text, basis, factors]) => {
        const active = factors && (id !== "A" || state === "Upheld");
        return {
          id,
          text,
          basis,
          factors,
          points: active ? factors.split(",").length : 0,
        };
      })
      .sort((a, b) => b.points - a.points);
    const display =
      byId("order").value === "Official"
        ? [...rows].sort((a, b) => a.id.localeCompare(b.id))
        : rows;
    byId("rank").innerHTML = display
      .map(
        ({ id, text, basis, factors, points }) =>
          `<section><h3>${points ? "#" + (rows.findIndex((r) => r.points === points) + 1) : "Unranked"} · Official ${id} · ${points} points</h3><p>${text} ${basis}${id === "A" ? " · " + state : ""}</p><small>${points ? factors : id === "A" ? "Four points excluded from this snapshot." : "No qualifying findings in the records reviewed."}</small></section>`,
      )
      .join("");
  }
  byId("order").onchange = refresh;
  byId("status").onchange = refresh;
  refresh();
}
function route() {
  if (modal.open) modal.close();
  const [tab, key] = location.hash.slice(1).split("/");
  const pages = {
    index: directory,
    explorer,
    cases,
    method: methodology,
    demo,
  };
  const active = Object.hasOwn(pages, tab) ? tab : "index";
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.setAttribute(
        "aria-current",
        a.hash === "#" + active ? "page" : "false",
      ),
    );
  if (active === "cases" && files.some((f) => f[0] === key)) {
    if (key === "amendment") {
      cases();
      amendment();
    } else casePage(key);
  } else pages[active]();
  document.title =
    (main.querySelector("h1")?.textContent || "House index") +
    " · Civic Ledger";
  window.scrollTo(0, 0);
}
modal.addEventListener("close", () => {
  if (location.hash === "#cases/amendment")
    history.replaceState(null, "", "#cases");
});
window.addEventListener("hashchange", route);
route();
