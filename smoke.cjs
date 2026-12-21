const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(2500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(pathToFileURL(join(__dirname, "index.html")).href);
    await p.evaluate(() => document.fonts.ready);
    for (const width of [1440, 1024, 768, 390, 320]) {
      await p.setViewportSize({ width, height: 950 });
      if (process.env.CAPTURE) await p.screenshot({ path: width + ".png" });
      assert.equal(
        await p.evaluate(
          () =>
            document.body.scrollWidth === innerWidth &&
            document.querySelector(".scroll").scrollWidth ===
              document.querySelector(".scroll").clientWidth,
        ),
        true,
        "overflow at " + width,
      );
    }
    await p.setViewportSize({ width: 1280, height: 850 });
    assert.equal(await p.locator("tbody tr").count(), 10);
    await p.click("[data-sort=campaign]");
    await p.fill("#search", "Alma");
    assert.equal(await p.locator("tbody tr").count(), 1);
    await p.click("tbody tr");
    await p.click("#close");
    await p.click("#filters");
    await p.selectOption("#party", "Republican");
    await p.click("#reset");
    await p.click("text=Jake Auchincloss");
    await p.click("#compare");
    await p.click("#old");
    assert.match(await p.innerText("#changes"), /Neither/);
    await p.click("#new");
    await p.click("#close");
    await p.click("#sources");
    await p.click("#close");
    await p.click('nav a[href="#explorer"]');
    await p.selectOption("#role", "Spouse");
    assert.equal(await p.locator("tbody tr").count(), 9);
    await p.setViewportSize({ width: 390, height: 850 });
    if (process.env.CAPTURE) await p.screenshot({ path: "mobile.png" });
    await p.click("#clear");
    await p.fill("#search", "liberty");
    assert.equal(await p.locator("tbody tr").count(), 2);
    await p.click("tbody a");
    await p.waitForSelector(".event");
    await p.click('nav a[href="#cases"]');
    await p.click('a[href="#cases/amendment"]');
    await p.click("#close");
    await p.click('nav a[href="#method"]');
    await p.click('a[href="#demo"]');
    await p.selectOption("#status", "Vacated");
    assert.match(await p.innerText("#rank"), /^#1 · Official B/);
    await p.selectOption("#order", "Official");
    assert.match(await p.innerText("#rank"), /^Unranked · Official A/);
    await p.selectOption("#status", "Upheld");
    assert.match(await p.innerText("#rank"), /^#1 · Official A · 4 points/);
    console.log("Completed dashboard smoke test");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
