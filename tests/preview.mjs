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
} finally {
  await chrome.close();
}
