import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import test from "node:test";
const file = pathToFileURL("preview/LittleTally.html").href;
test("Chrome full screen, exit fallback, native close and portable storage", async (t) => {
  const chrome = await chromium.launch({ channel: "chrome" });
  t.after(() => chrome.close());
  const context = await chrome.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  context.setDefaultTimeout(5000);
  const page = await context.newPage();
  const errors = [];
  context.on("weberror", (e) => errors.push(e.error().message));
  const tap = (action, tab = page) =>
    tab
      .locator('[data-action="' + action + '"]:visible')
      .first()
      .tap();
  await page.goto(file);
  assert.equal(await page.textContent("main h2"), "Start your tally");
  await tap("new");
  await page.fill("dialog input", "North");
  await page.locator("dialog button.primary").tap();
  await tap("girl");
  await page.reload();
  assert.equal(await page.textContent(".total"), "1");
  await tap("fullscreen");
  await page.waitForFunction(
    () => document.fullscreenElement === document.documentElement,
  );
  await page.waitForSelector('#fullscreen[aria-label="Exit full screen"]');
  await tap("exit");
  await page.locator("dialog .secondary").tap();
  assert.equal(await page.evaluate(() => !!document.fullscreenElement), true);
  await tap("fullscreen");
  await page.waitForSelector('#fullscreen[aria-label="Enter full screen"]');
  await tap("fullscreen");
  await page.waitForSelector('#fullscreen[aria-label="Exit full screen"]');
  await page.evaluate(() => document.exitFullscreen());
  await page.waitForSelector('#fullscreen[aria-label="Enter full screen"]');
  // A tab with navigation history is normally not script-closable.
  await page.evaluate(() => {
    location.hash = "previous";
  });
  assert.ok(await page.evaluate(() => history.length > 1));
  await tap("fullscreen");
  await page.waitForSelector('#fullscreen[aria-label="Exit full screen"]');
  await tap("exit");
  await tap("quit");
  await page.waitForSelector("dialog.paused");
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.locator("dialog.paused .primary").tap();
  assert.equal(await page.textContent(".total"), "1");
  const created = page.waitForEvent("popup");
  await page.evaluate((url) => {
    window.open(url, "_blank");
  }, file);
  const child = await created;
  await tap("exit", child);
  const close = child.waitForEvent("close");
  await child.locator("[data-action=quit]").evaluate((b) => b.click());
  await close;
  assert.ok(child.isClosed());
  assert.ok(!page.isClosed());
  await page.reload();
  assert.equal(await page.textContent(".total"), "1");
  await page.goto(pathToFileURL("preview/Mockup.html").href);
  assert.equal(await page.textContent(".total"), "34");
  await tap("fullscreen");
  await page.waitForSelector('#fullscreen[aria-label="Exit full screen"]');
  await tap("fullscreen");
  await page.waitForSelector('#fullscreen[aria-label="Enter full screen"]');
  await page.evaluate(() => {
    document.documentElement.requestFullscreen = async () => {
      throw new Error("Denied");
    };
  });
  await tap("fullscreen");
  assert.equal(await page.textContent("#heading"), "Full screen unavailable");
  await page.keyboard.press("Escape");
  await page.addInitScript(() =>
    Object.defineProperty(document, "fullscreenEnabled", { value: false }),
  );
  await page.reload();
  assert.ok(await page.isHidden("#fullscreen"));
  assert.ok(await page.isVisible("#exit"));
  assert.deepEqual(errors, []);
});
