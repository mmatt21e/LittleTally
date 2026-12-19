import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const chrome = await chromium.launch({ channel: "chrome" });
try {
  const page = await chrome.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  page.on("pageerror", (e) => console.error(e));
  await page.clock.setFixedTime(new Date("2026-12-19T15:00:00Z"));
  await page.goto(pathToFileURL("preview/Mockup.html").href);
  await page.evaluate(() => document.fonts.ready);
  for (const [name, action] of [
    ["Tally"],
    ["History", "History"],
    ["Badges", "Badges"],
    ["Workplaces", "Workplaces"],
  ]) {
    if (action) await page.click('[data-action="' + action + '"]');
    await page.screenshot({ path: "preview/" + name + ".png" });
    assert.equal(
      await page.evaluate(() =>
        [...document.images].every((i) => i.naturalWidth > 0),
      ),
      true,
    );
  }
  await page.click('[data-action="Tally"]');
  await page.click('[data-action="girl"]');
  assert.equal(await page.textContent(".total"), "35");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.screenshot({ path: "test-results/small.png" });
  await page.setViewportSize({ width: 900, height: 1600 });
  await page.click("[data-action=Badges]");
  const collections = [];
  for (const tab of await page.locator("[data-action=category]").all()) {
    const label = await tab.textContent();
    await tab.click();
    const icons = await page.locator(".medals button").evaluateAll((buttons) =>
      buttons.map((b) => ({
        src: b.querySelector("img").src,
        number: b.querySelector("span").textContent.trim(),
        name: b.querySelector("small").textContent,
      })),
    );
    collections.push({ label, icons });
  }
  const art = collections.flatMap((c) => c.icons.map((i) => i.src));
  assert.equal(new Set(art).size, 54);
  assert.equal(
    new Set(collections.flatMap((c) => c.icons.map((i) => i.name))).size,
    54,
  );
  await page.evaluate(async (collections) => {
    const style = document.createElement("style");
    style.textContent =
      "body{padding:30px 32px;background:#fffbf5;text-align:center}article{display:grid;grid-template-columns:1fr 1fr;gap:18px}section{display:grid;grid-template-columns:repeat(3,1fr);padding:15px 6px 20px;background:white;border:1px solid #eadfdb;border-radius:24px;row-gap:14px}h2{margin-bottom:24px}h3{grid-column:1/-1;color:#64478c}article img{display:block;width:89px;height:89px;margin:auto}article b,article small{display:block;font-size:14px}article small{color:#64478c;font-size:13px}";
    document.head.append(style);
    document.body.innerHTML =
      "<h2>Little Tally · Labor &amp; Delivery stickers</h2><article>" +
      collections
        .map(
          (c) =>
            "<section><h3>" +
            c.label +
            "</h3>" +
            c.icons
              .map(
                (i) =>
                  '<div><img src="' +
                  i.src +
                  '"><b>' +
                  i.name +
                  "</b><small>" +
                  i.number +
                  "</small></div>",
              )
              .join("") +
            "</section>",
        )
        .join("") +
      "</article>";
    await Promise.all([...document.images].map((i) => i.decode()));
  }, collections);
  await page
    .locator("body")
    .screenshot({ path: "preview/BadgeCollection.png" });
} finally {
  await chrome.close();
}
