import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync } from "node:fs";
import { server } from "../serve.mjs";
import { once } from "node:events";
const root = "test-results/site";
test("Chrome mobile tally, history, offline start and service worker upgrade", async (t) => {
  mkdirSync(root, { recursive: true });
  const publish = (version) =>
    execFileSync(process.execPath, ["build.mjs"], {
      env: { ...process.env, TALLY_OUT: root, TALLY_VERSION: version },
    });
  publish("1.0.7");
  const http = server(root).listen(0, "127.0.0.1");
  t.after(() => http.close());
  await once(http, "listening");
  const url = "http://127.0.0.1:" + http.address().port + "/LittleTally/";
  const chrome = await chromium.launch({ channel: "chrome" });
  t.after(() => chrome.close());
  const context = await chrome.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    timezoneId: "America/New_York",
  });
  context.setDefaultTimeout(7500);
  const page = await context.newPage();
  const errors = [];
  context.on("weberror", (err) => errors.push(err.error().message));
  const act = (a) =>
    page
      .locator('[data-action="' + a + '"]:visible')
      .first()
      .tap();
  const submit = () => page.locator("dialog button.primary").tap();
  const field = (name, value) =>
    page.fill('dialog [name="' + name + '"]', String(value));
  const equal = async (selector, value) =>
    assert.equal(await page.textContent(selector), String(value));
  const checkForUpdates = async (expected) => {
    const button = page.getByRole("button", {
      name: "Check for updates",
      exact: true,
    });
    await button.tap();
    await page
      .locator("#update-status")
      .filter({ hasText: expected })
      .waitFor();
    assert.ok(await button.isEnabled());
  };
  const addPlace = async (name) => {
    await act("new");
    await field("place", name);
    await submit();
  };
  await page.clock.setFixedTime(new Date("2026-12-31T23:58:00-05:00"));
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const manifest = await (
    await context.request.get(url + "manifest.webmanifest")
  ).json();
  assert.equal(manifest.display, "fullscreen");
  assert.equal(new URL(manifest.start_url, url).href, url);
  for (const icon of manifest.icons) {
    const png = await (await context.request.get(url + icon.src)).body();
    assert.equal(png.readUInt32BE(16) + "x" + png.readUInt32BE(20), icon.sizes);
  }
  await equal("main h2", "Start your tally");
  await act("fullscreen");
  await page.waitForFunction(
    () => document.fullscreenElement === document.documentElement,
  );
  await act("fullscreen");
  await page.waitForFunction(() => !document.fullscreenElement);
  await addPlace("North");
  await page.evaluate(() => {
    for (let i = 0; i < 8; i++) document.querySelector(".g.card").click();
  });
  await act("boy");
  await equal(".total", 9);
  const grand = '[data-action="grand"] .rollup-count';
  await equal(grand, 9);
  await act("Workplaces");
  await addPlace("South");
  await equal(".total", 0);
  await equal(grand, 9);
  await act("undo");
  await equal(grand, 8);
  await act("boy");
  await act("choose");
  await page.locator('dialog [data-index="0"]').tap();
  await equal(".total", 8);
  await equal(".b .number", 0);
  await act("edit");
  await field("girls", -1);
  await submit();
  assert.equal(await page.locator("dialog").isVisible(), true);
  await field("girls", 10);
  await submit();
  // Replacing 8 with 10 crosses a badge threshold but is a manual total.
  assert.equal(await page.locator(".reward,.new-badge").count(), 0);
  assert.doesNotMatch(await page.textContent("#toast"), /badge/i);
  await act("History");
  await equal(".sum", "11 total");
  await act("import");
  await act("past");
  await field("year", 2025);
  await page.selectOption("dialog select[name=month]", "3");
  await submit();
  await field("boys", 11);
  await submit();
  assert.equal(await page.locator(".reward,.new-badge").count(), 0);
  assert.doesNotMatch(await page.textContent("#toast"), /badge/i);
  await equal(".sum", "11 total");
  await page.selectOption("main select[name=year]", "0");
  await equal(".sum", "21 total");
  await page.selectOption("main select[name=place]", "all");
  await equal(".sum", "22 total");
  await page.selectOption("main select[name=month]", "12");
  await equal(".sum", "11 total");
  await page.selectOption("main select[name=place]", "1");
  await equal(".sum", "1 total");
  await act("Tally");
  await equal(".total", 10);
  await equal(grand, 22);
  await act("grand");
  await equal(".sum", "22 total");
  for (const [name, value] of Object.entries({
    place: "all",
    month: "0",
    year: "0",
  })) {
    assert.equal(
      await page.inputValue("main select[name=" + name + "]"),
      value,
    );
  }
  await act("Tally");
  await equal(".total", 10);
  await page.clock.setFixedTime(new Date("2027-01-01T00:01:00-05:00"));
  await act("boy");
  await equal(".total", 1);
  await equal(".eyebrow", "January 2027");
  await equal('[data-action="year"] .rollup-count', 1);
  await equal(grand, 23);
  await act("year");
  await equal(".sum", "1 total");
  await act("Tally");
  await act("settings");
  await checkForUpdates("Little Tally is up to date.");
  await equal("#running-version", "1.0.7");
  await equal("#available-version", "1.0.7");
  const download = page.waitForEvent("download");
  await act("export");
  const csv = readFileSync(await (await download).path(), "utf8");
  assert.ok(csv.includes('"North",2026,12,10,0,10'));
  assert.ok(csv.includes('"North",2027,1,0,1,1'));
  await act("sample");
  await equal(".total", 34);
  await act("girl");
  await act("settings");
  await act("real");
  await equal(".total", 1);
  for (const width of [320, 375, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const screen of ["History", "Workplaces", "Tally"]) {
      await act(screen);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    }
  }
  await context.setOffline(true);
  await page.reload();
  await equal(".total", 1);
  await act("settings");
  await checkForUpdates("You’re offline");
  await equal("#available-version", "Unknown");
  await act("close");
  await act("girl");
  await page.reload();
  await equal(".total", 2);
  await equal(grand, 24);
  const policy = await context.newPage();
  await policy.goto(url + "privacy.html");
  assert.equal(await policy.textContent("h1"), "Privacy policy");
  assert.equal(
    await policy
      .getByRole("link", { name: "edgeandroidgames@gmail.com" })
      .getAttribute("href"),
    "mailto:edgeandroidgames@gmail.com",
  );
  await policy.close();
  await context.setOffline(false);
  // A different window can have an unsaved form open during an update.
  const other = await context.newPage();
  await other.goto(url);
  await other.locator("[data-action=edit]").click();
  await other.fill("dialog [name=girls]", "61");
  await act("settings");
  await checkForUpdates("Little Tally is up to date.");
  publish("1.0.8");
  await checkForUpdates("Update ready");
  await equal("#running-version", "1.0.7");
  await equal("#available-version", "1.0.8");
  await act("close");
  await act("settings");
  await page.locator("#restart-update").waitFor();
  await context.setOffline(true);
  await checkForUpdates("Update ready");
  await equal("#available-version", "1.0.8");
  await act("restart-update");
  await page
    .locator("#update-status")
    .filter({ hasText: "Updated to version 1.0.8." })
    .waitFor();
  await equal("#running-version", "1.0.8");
  await act("close");
  assert.equal(await other.inputValue("dialog [name=girls]"), "61");
  await other.close();
  await context.setOffline(false);
  await equal(".total", 2);
  await equal(grand, 24);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error("Full");
    };
  });
  await act("boy");
  await equal(".total", 2);
  await equal(grand, 24);
  assert.match(await page.textContent("#error"), /Could not save/);
  assert.equal(await page.locator(".reward,.new-badge").count(), 0);
  assert.deepEqual(errors, []);
});
