// Runs against an isolated SQLite copy on an ephemeral loopback port.
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const assert = require("node:assert/strict");
const child = spawn(
  "python3",
  [
    "-c",
    `
from contextlib import closing
from tempfile import TemporaryDirectory
from pathlib import Path
import serve,ledger,threading,sys
with TemporaryDirectory() as d:
    copy=Path(d)/'test.sqlite'
    with closing(ledger.connect(ledger.DB)) as a,closing(ledger.connect(copy)) as b:
        a.backup(b)
    with serve.server(0, copy) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        print(server.server_port,flush=True)
        sys.stdin.read()
        server.shutdown()
`,
  ],
  { cwd: __dirname, stdio: ["pipe", "pipe", "inherit"] },
);
(async () => {
  let browser;
  try {
    const [buf] = await Promise.race([
      once(child.stdout, "data"),
      once(child, "exit").then(() => {
        throw Error("No test server");
      }),
    ]);
    const base = "http://127.0.0.1:" + buf.toString().trim();
    browser = await chromium.launch();
    const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/review");
    await p.waitForSelector(".citation");
    await p.evaluate(() => document.fonts.ready);
    if (process.env.CAPTURE) await p.screenshot({ path: "desk.png" });
    assert.equal(
      (await p.request.get(base + "/.ledger/pilot.sqlite")).status(),
      404,
    );
    assert.equal(
      (await p.request.post(base + "/api/decision", { data: {} })).status(),
      403,
    );
    assert.equal(
      (await p.request.get(base + "/source/10074498.pdf")).status(),
      200,
    );
    await p.click("#navRecords");
    await p.fill("#look", "liberty 1776");
    await p.waitForSelector("tbody tr[data-row]");
    await p.waitForFunction(() =>
      document.querySelector("tbody").innerText.includes("LIBERTY 1776"),
    );
    assert.equal(await p.locator("tbody tr").count(), 2);
    await p.selectOption("#channel", "Office");
    await p.fill("#look", "");
    await p.waitForFunction(() =>
      document.querySelector("#range").innerText.includes("7,969"),
    );
    await p.click("#next");
    await p.waitForFunction(() =>
      document.querySelector("#range").innerText.startsWith("31"),
    );
    await p.click("tbody button");
    await p.click("#add");
    await p.waitForSelector("#evidence dl");
    await p.fill("#reviewer", "Tester");
    await p.check("input[value=Approved]");
    await p.fill("#reason", "<test> verify note");
    await p.click("#decision button");
    await p.waitForSelector("#history article");
    const data = await (await p.request.get(base + "/api/export")).json();
    assert.ok(data.approved.length);
    await p.reload();
    await p.waitForSelector("#history article");
    assert.match(await p.innerText("#history"), /<test>/);
    await p.check("input[value=Pending]");
    await p.fill("#reason", "reopen");
    await p.click("#decision button");
    await p.waitForFunction(
      () => document.querySelectorAll("#history article").length === 2,
    );
    const reopened = await (await p.request.get(base + "/api/export")).json();
    assert.equal(reopened.approved.length, data.approved.length - 1);
    assert.deepEqual(
      await (
        await p.request.get(base + "/api/export?through=" + data.through)
      ).json(),
      data,
    );
    await p.setViewportSize({ width: 390, height: 845 });
    await p.fill("#searchQ", "State Street");
    await p.waitForSelector(".citation pre");
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
    if (process.env.CAPTURE) await p.screenshot({ path: "deskphone.png" });
    assert.deepEqual(errors, []);
    console.log("Review desk checks passed");
  } finally {
    child.stdin.end();
    if (browser) await browser.close();
  }
})();
