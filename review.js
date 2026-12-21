const $ = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog");
const html = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (cents) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const badge = (status) =>
  `<span class="badge" data-state="${html(status)}">${html(status)}</span>`;
let queue = [],
  current = null,
  selection = 0,
  page = 0,
  recordRequest = 0,
  noticeTimer;
let saving = false;

async function api(path, body) {
  const response = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed.");
  return result;
}
function errorMessage(e) {
  $("warning").hidden = false;
  $("warning").textContent = e.message;
}
function toast(text) {
  clearTimeout(noticeTimer);
  $("notice").textContent = text;
  $("notice").hidden = false;
  noticeTimer = setTimeout(() => ($("notice").hidden = true), 3000);
}
function matched() {
  return queue.filter(
    (item) =>
      (!$("status").value || item.status === $("status").value) &&
      (!$("kind").value || item.kind === $("kind").value) &&
      (item.name + " " + item.title + " " + item.period)
        .toLowerCase()
        .includes($("searchQ").value.toLowerCase().trim()),
  );
}
function list() {
  const rows = matched();
  $("progress").textContent =
    `${queue.filter((r) => r.status === "Approved").length} approved · ${queue.filter((r) => r.status === "Pending").length} pending`;
  $("amount").textContent = rows.length;
  $("items").innerHTML =
    rows
      .map(
        (r) =>
          `<button aria-current="${current?.id === r.id}" data-key="${html(r.id)}"><span>${html(r.kind)}${badge(r.status)}</span><b>${html(r.title)}</b><small>${html(r.name)}</small></button>`,
      )
      .join("") || "<p>No results. Try a different filter.</p>";
  return rows;
}
function clearFilters() {
  for (const id of ["status", "kind", "searchQ"]) $(id).value = "";
}
function rowDetails(r) {
  const office = r.channel === "Office";
  const fields = [
    [office ? "Entry date" : "Reported date", r.recorded],
    ["Amount", money(r.cents)],
    ["Payee", r.payee],
    ["Purpose", r.purpose],
    [
      "Service dates",
      r.service_start && r.service_start + " – " + r.service_end,
    ],
    ["Document", r.document],
    ["Image", r.image],
    [office ? "Vendor ID" : "Transaction", r.reference],
    ["Parent ID", r.parent],
    ["Memo", r.memo],
    ["File", r.file],
    ["Source line", r.line],
  ];
  return `<dl>${fields
    .filter((f) => f[1])
    .map(([label, value]) => `<dt>${label}</dt><dd>${html(value)}</dd>`)
    .join("")}</dl>
 ${r.memo === "X" ? "<p>Memo X · Exclude from spending totals.</p>" : ""}
 <a href="/source/${encodeURIComponent(r.file)}">Download archived ${office ? "CSV" : "ZIP"} ↓</a>`;
}
function citation(s) {
  const source = encodeURIComponent(s.file);
  return `<section class="citation">
 ${
   s.page
     ? `<div class="source-title">${html(s.label)}<small>PDF p. ${s.page}</small></div>
 <p class="filename">${html(s.file)}</p>
 ${s.excerpt ? `<pre>${html(s.excerpt.replace(/ {3,}/g, "  "))}</pre>` : "<p>Check the archived PDF for this passage.</p>"}
 <a href="/source/${source}#page=${s.page}" target="_blank" rel="noopener">Open saved page ↗</a>`
     : rowDetails(s)
 }
 <a class="original" target="_blank" rel="noopener noreferrer" href="${html(s.url)}${s.page ? "#page=" + s.page : ""}">Original ${s.page ? "PDF" : "file"} ↗</a>
 <details><summary>Source SHA-256</summary><code>${html(s.sha256)}</code></details></section>`;
}
async function select(key) {
  const gen = ++selection;
  $("work").hidden = true;
  current = null;
  $("warning").hidden = true;
  list();
  if (!key) {
    $("evidence").innerHTML = "<h2>No claim selected</h2>";
    return;
  }
  $("evidence").textContent = "Loading evidence…";
  const r = await api("item?" + new URLSearchParams({ id: key }));
  if (gen !== selection) return;
  current = r;
  list();
  $("evidence").innerHTML =
    `<div class="overline"><div class="eyebrow">${html(r.kind)}</div>${badge(r.status)}</div>
 <h2>${html(r.title)}</h2>
 <div class="person"><img class="photo" src="/assets/${html(r.member)}.jpg" alt=""><b>${html(r.name)}</b><small>${html(r.period)}</small></div>
 <p class="claim">${html(r.assertion)}</p>
 <h3>Source evidence</h3>${r.sources.map(citation).join("")}
 <small>Line breaks and columns can shift during text extraction. Verify the original layout before approving.</small>`;
  $("work").hidden = false;
  $("reason").value = "";
  $("reviewer").value = localStorage.getItem("reviewer") || "";
  for (const radio of document.querySelectorAll("[name=verdict]")) {
    radio.checked = false;
    radio.disabled = radio.value === r.status;
    radio.parentNode.hidden = radio.disabled && radio.value === "Pending";
  }
  $("history").innerHTML =
    `<h3>Decision history</h3>${r.history.map((d) => `<article>${badge(d.status)}<p>${html(d.reason)}</p><small>${html(d.reviewer)} · ${new Date(d.created_utc).toLocaleString()} · #${d.id}</small></article>`).join("") || "<small>No decisions yet.</small>"}`;
}
async function refresh(key) {
  queue = await api("queue");
  const type = $("kind").value;
  $("kind").innerHTML =
    '<option value="">All types</option>' +
    Array.from(new Set(queue.map((r) => r.kind)))
      .map((k) => `<option>${html(k)}</option>`)
      .join("");
  $("kind").value = type;
  const filtered = list();
  await select(filtered.find((r) => r.id === key)?.id || filtered[0]?.id);
}
$("items").onclick = (e) => {
  const b = e.target.closest("[data-key]");
  if (b && b.dataset.key !== current?.id) {
    select(b.dataset.key)
      .then(() => {
        if (innerWidth < 900) $("evidence").scrollIntoView();
      })
      .catch(errorMessage);
  }
};
for (const id of ["searchQ", "kind", "status"])
  $(id).oninput = () => {
    const rows = list();
    if (!current || !rows.some((r) => r.id === current.id))
      select(rows[0]?.id).catch(errorMessage);
  };
$("decision").onsubmit = async (e) => {
  e.preventDefault();
  if (!current || saving) return;
  saving = true;
  const reviewer = $("reviewer").value.trim();
  const verdict = new FormData(e.currentTarget).get("verdict");
  const { id, revision } = current;
  try {
    await api("decision", {
      id,
      revision,
      status: verdict,
      reviewer,
      reason: $("reason").value,
    });
    localStorage.setItem("reviewer", reviewer);
    toast("Decision saved · " + verdict);
    await refresh(id);
  } catch (err) {
    errorMessage(err);
  } finally {
    saving = false;
  }
};
async function records() {
  const sequence = ++recordRequest;
  const { total, rows } = await api(
    "records?" +
      new URLSearchParams({
        offset: page * 30,
        q: $("look").value,
        channel: $("channel").value,
      }),
  );
  if (sequence !== recordRequest) return;
  $("prev").disabled = !page;
  $("next").disabled = page * 30 + 30 >= total;
  $("range").textContent = total
    ? `${page * 30 + 1}–${page * 30 + rows.length} of ${total.toLocaleString()}`
    : "No records";
  const body = document.querySelector("tbody");
  body.innerHTML =
    rows
      .map(
        (r, i) =>
          `<tr data-row="${i}"><td>${r.recorded}</td><td>${html(r.name)}</td><td>${html(r.payee)}<small>${html(r.purpose)}</small></td><td>${r.channel}${r.memo === "X" ? " · Memo" : ""}</td><td>${money(r.cents)}</td><td><button>${r.status ? badge(r.status) : "Inspect →"}</button></td></tr>`,
      )
      .join("") || '<tr><td colspan="6">No matching records.</td></tr>';
  body.onclick = (e) => {
    const tr = e.target.closest("[data-row]");
    if (!tr) return;
    const row = rows[Number(tr.dataset.row)];
    dialog.innerHTML = `<div class="dialoghead"><h2>${html(row.name)}</h2><button id="close" aria-label="Close">✕</button></div><div class="dialogbody">${rowDetails(row)}<button class="primary" id="add">${row.status ? "Open review" : "Add to review queue"}</button></div>`;
    $("close").onclick = () => dialog.close();
    $("add").onclick = async () => {
      try {
        const { id } = await api("add", { entry: row.id });
        dialog.close();
        clearFilters();
        location.hash = "queue/" + id;
      } catch (e) {
        dialog.close();
        errorMessage(e);
      }
    };
    dialog.showModal();
  };
}
function turn(n) {
  page = n;
  records().catch(errorMessage);
}
$("look").oninput = $("channel").onchange = () => turn(0);
$("prev").onclick = () => turn(page - 1);
$("next").onclick = () => turn(page + 1);
async function route() {
  const [, id] = location.hash.split("/");
  const rows = location.hash === "#records";
  $("navQueue").setAttribute("aria-current", rows ? "false" : "page");
  $("navRecords").setAttribute("aria-current", rows ? "page" : "false");
  $("records").hidden = !rows;
  $("queue").hidden = rows;
  $("warning").hidden = true;
  if (rows) await records();
  else await refresh(id || current?.id);
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => route().catch(errorMessage));
if (location.protocol === "file:")
  errorMessage(
    new Error("Start python3 serve.py and open http://127.0.0.1:8765/review"),
  );
else route().catch(errorMessage);
