import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { readFile } from "node:fs/promises";
import { once } from "node:events";
import { server } from "../serve.mjs";

async function session(t, portable = false) {
  const chrome = await chromium.launch({ channel: "chrome" });
  t.after(() => chrome.close());
  const page = await chrome.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    timezoneId: "America/New_York",
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  page.setDefaultTimeout(5000);
  await page.clock.setFixedTime(new Date("2026-06-11T12:00:00-04:00"));
  let url = pathToFileURL("preview/LittleTally.html").href;
  if (!portable) {
    const http = server("site").listen(0, "127.0.0.1");
    t.after(() => http.close());
    await once(http, "listening");
    url = "http://127.0.0.1:" + http.address().port + "/LittleTally/";
  }
  await page.goto(url);
  const act = (action) =>
    page.locator(`[data-action="${action}"]:visible`).first().click();
  const field = (name, value) =>
    page.locator(`dialog [name="${name}"]`).last().fill(String(value));
  const stored = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("little-tally.v1.counts")),
    );
  const csv = async (text) => {
    await page.click("#file-tab");
    await page.setInputFiles("input[type=file]", {
      name: "transfer.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(text),
    });
    await page.click("#review-totals");
    await page
      .locator("#problem:not(:empty), #import-review:visible")
      .first()
      .waitFor();
  };
  const snap = (name) =>
    page.screenshot({ path: "test-results/import-" + name + ".png" });
  return { page, act, field, stored, csv, snap };
}

test("Enter prior years before creating a workplace, review, edit and reload in portable Chrome", async (t) => {
  const { page: p, act, field, stored, snap } = await session(t, true);
  await snap("start");
  await act("import");
  await field("year", 2023);
  await field("total", 125);
  await snap("manual");
  await p.click("#add-year");
  assert.equal(
    await p.locator("dialog [name=year]").last().inputValue(),
    "2022",
  );
  await field("total", 99);
  await p.click("#review-totals");
  assert.match(
    await p.innerText("#import-review"),
    /224 babies in 2 new entries/,
  );
  assert.equal(await stored(), null);
  await snap("review");
  await p.click("#back-import");
  assert.equal(
    await p.locator("dialog [name=total]").first().inputValue(),
    "125",
  );
  await p.click("#review-totals");
  await p.click("#save-import");
  const counts = await stored();
  assert.deepEqual(counts.places, []);
  assert.deepEqual(counts.records[0], {
    place: null,
    year: 2023,
    month: null,
    girls: 0,
    boys: 0,
    unspecified: 125,
  });
  assert.equal(await p.textContent(".sum"), "224 total");
  assert.match(
    await p.innerText(".items"),
    /2023 · Year only\nNo workplace\n125 unspecified/,
  );
  assert.equal(await p.locator(".reward,.new-badge").count(), 0);
  await snap("history");
  await p.reload();
  assert.equal(await p.textContent(".rollup-count"), "224");
  await snap("saved");
  await act("Badges");
  for (const [track, value] of [
    [0, "224 babies"],
    [2, "0 active months"],
    [5, "0 workplaces"],
  ]) {
    await p.locator(`[data-action=category][data-index="${track}"]`).click();
    assert.equal(await p.textContent(".progress strong"), value);
  }
  await act("History");
  await p.selectOption("main [name=month]", "1");
  assert.equal(await p.textContent(".sum"), "0 total");
  await p.selectOption("main [name=month]", "0");
  await act("record");
  await field("total", 130);
  await field("girls", 35);
  await field("boys", 30);
  await p.click("dialog button.primary");
  assert.equal(await p.textContent(".sum"), "229 total");
  assert.match(await p.innerText(".legend"), /164 unspecified/);
  await act("record");
  for (const f of ["total", "girls", "boys"]) await field(f, 0);
  await p.click("dialog button.primary");
  assert.equal(await p.textContent(".sum"), "229 total");
  await p.click("#confirm-delete");
  assert.equal(await p.textContent(".sum"), "99 total");
  await act("Tally");
  await act("new");
  await field("place", "North");
  await p.click("dialog button.primary");
  await act("girl");
  assert.equal(await p.textContent(".total"), "1");
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "100");
  await act("grand");
  await p.selectOption("main [name=place]", "null");
  assert.equal(await p.textContent(".sum"), "99 total");
  await act("share");
  await p.selectOption("[name=metric]", "1");
  assert.match(
    await p.getAttribute("canvas", "aria-label"),
    /No workplace · 99 babies · 99 unspecified/,
  );
  await act("close");
  await p.selectOption("main [name=place]", "0");
  assert.equal(await p.textContent(".sum"), "1 total");
});

test("Import CSV alongside live counts, keep duplicate imports safe and filter missing details", async (t) => {
  const { page: p, act, field, stored, csv, snap } = await session(t);
  await act("new");
  await field("place", "North");
  await p.click("dialog button.primary");
  await act("boy");
  const old = await stored();
  await act("History");
  await act("import");
  await csv("Year,Total\n2024,50\n2027,42");
  assert.match(await p.textContent("#problem"), /Row 3/);
  assert.deepEqual(await stored(), old);
  await csv("Year,Total\n2025,15\n2025,15");
  assert.match(await p.textContent("#problem"), /repeats/);
  await csv("Year,Total,Month,Workplace\n2025,10,1,South\n2026,42,6,North");
  assert.match(await p.textContent("#problem"), /already has 1 saved/);
  assert.deepEqual(await stored(), old);
  const file =
    "Year,Total,Month,Location,Girls,Boys\n2026,12,,north,4,2\n2025,50,,,,\n2025,8,1,South,2,2\n2026,1,6,North,0,1";
  await csv(file);
  await snap("overlap");
  assert.match(
    await p.innerText("#import-review"),
    /Already saved and skipped · 1/,
  );
  assert.match(await p.innerText(".overlap"), /2026 · 1 saved \+ 12 new = 13/);
  assert.match(await p.innerText(".overlap"), /2025 · 0 saved \+ 58 new = 58/);
  await p.click("#save-import");
  assert.deepEqual(await stored(), old);
  await p.check(".overlap input");
  await p.click("#save-import");
  const merged = await stored();
  assert.deepEqual(merged.places, ["North", "South"]);
  assert.equal(merged.active, 0);
  assert.equal(merged.records.length, 4);
  assert.equal(await p.textContent(".sum"), "71 total");
  await snap("mixed");
  await act("settings");
  const fileDownload = p.waitForEvent("download");
  await act("export");
  const exported = await readFile(await (await fileDownload).path(), "utf8");
  await act("close");
  await act("import");
  await csv(exported);
  assert.match(await p.textContent("#problem"), /already in History/);
  assert.deepEqual(await stored(), merged);
  await act("close");
  await p.selectOption("main [name=year]", "2026");
  await p.selectOption("main [name=place]", "0");
  assert.equal(await p.textContent(".sum"), "13 total");
  await p.locator(".entry").filter({ hasText: "Year only" }).click();
  await p.selectOption("dialog [name=month]", "6");
  await p.click("dialog button.primary");
  assert.match(await p.textContent("#problem"), /already have counts/);
  assert.deepEqual(await stored(), merged);
  await p.selectOption("dialog [name=month]", "null");
  await field("total", 10);
  await p.click("dialog button.primary");
  assert.equal(await p.textContent(".sum"), "11 total");
  await p.selectOption("main [name=month]", "6");
  assert.equal(await p.textContent(".sum"), "1 total");
  await act("Tally");
  assert.equal(await p.textContent("[data-action=year] .rollup-count"), "11");
  await act("undo");
  assert.equal(await p.textContent(".total"), "0");
  assert.equal(await p.textContent("[data-action=year] .rollup-count"), "10");
});

test("Optional details, current-month additions, storage failures and mobile layouts", async (t) => {
  const { page: p, act, field, stored, snap } = await session(t);
  async function fits(name) {
    for (const [width, height] of [
      [320, 410],
      [568, 320],
      [390, 844],
      [900, 600],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
          ),
      );
      const issues = await p.evaluate(() => {
        const nav = document.querySelector("nav").getBoundingClientRect();
        const issues = [];
        if (
          document.documentElement.scrollWidth > innerWidth ||
          document.documentElement.scrollHeight > innerHeight
        )
          issues.push("page overflow");
        if (document.querySelector("dialog").open) {
          const d = document.querySelector("dialog");
          if (d.scrollWidth > d.clientWidth + 1) issues.push("dialog overflow");
        }
        for (const el of document.querySelectorAll(
          "main button,main .legend,main .empty,main .summary, main .empty p",
        )) {
          const rect = el.getBoundingClientRect();
          if (!rect.height) continue;
          if (
            rect.bottom > nav.top + 1 ||
            rect.right > innerWidth + 1 ||
            rect.left < 0 ||
            el.scrollHeight > el.clientHeight + 1
          )
            issues.push(el.className + " " + el.tagName);
        }
        return issues;
      });
      if (issues.length || width === 320) await snap(name + width);
      assert.deepEqual(
        issues,
        [],
        name + " at " + width + "×" + height + " " + issues,
      );
    }
    await p.setViewportSize({ width: 390, height: 844 });
  }
  await fits("blank");
  await act("import");
  await field("year", 2025);
  await field("total", 120);
  await p.click(".import-row summary");
  await field("girls", 130);
  await p.click("#review-totals");
  assert.match(await p.textContent("#problem"), /fit within/);
  await field("girls", 30);
  await field("boys", 46);
  await snap("optional");
  await fits("manual");
  await p.click("#review-totals");
  await p.click("#save-import");
  await fits("historical");
  await act("Tally");
  await fits("without-place");
  await act("import");
  await field("year", 2026);
  await field("total", 20);
  await p.click(".import-row summary");
  await p.selectOption("dialog [name=month]", "7");
  await field("place", "North");
  await p.click("#review-totals");
  assert.match(await p.textContent("#problem"), /earlier month/);
  await p.selectOption("dialog [name=month]", "6");
  await p.click("#review-totals");
  await p.click("#save-import");
  await act("Tally");
  await act("girl");
  assert.equal(await p.textContent(".total"), "21");
  await fits("with-place");
  await act("undo");
  assert.equal(await p.textContent(".total"), "20");
  await act("History");
  await act("import");
  await field("year", 2021);
  await field("total", 44);
  await p.click("#review-totals");
  const before = await stored();
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error("Full");
    };
  });
  await p.click("#save-import");
  assert.match(await p.textContent("#problem"), /Could not save/);
  assert.deepEqual(await stored(), before);
});

test("Lifetime balance and workplace subtotals describe the same babies", async (t) => {
  const { page: p, act, field, stored, csv } = await session(t);
  await act("import");
  await field("year", 2026);
  await p.click(".import-row summary");
  await field("girls", 13);
  await field("boys", 17);
  await p.click(".import-extra summary");
  await field("lifetime", 24);
  await p.click("#review-totals");
  assert.match(await p.textContent("#problem"), /lifetime total is below/);
  await field("lifetime", 80);
  assert.equal(await p.textContent("#problem"), "");
  for (const [name, number] of [
    ["North", 45],
    ["South", 36],
  ]) {
    await p.click("#add-subtotal");
    await field("nickname", name);
    await field("subtotal", number);
  }
  await p.click("#review-totals");
  assert.match(
    await p.textContent("#problem"),
    /exceed the available counts by 1/,
  );
  assert.equal(await stored(), null);
  await field("subtotal", 35);
  await p.click("#review-totals");
  assert.match(
    await p.innerText("#import-review"),
    /30 by year \+ 50 with no year/,
  );
  assert.match(await p.innerText(".allocated"), /80 already counted/);
  await p.click("#save-import");
  const original = await stored();
  assert.deepEqual(original.workplaceTotals, [
    { place: 0, total: 45 },
    { place: 1, total: 35 },
  ]);
  assert.equal(await p.textContent(".sum"), "80 total");
  await p.selectOption("main [name=year]", "null");
  assert.equal(await p.textContent(".sum"), "50 total");
  await act("record");
  await field("total", 49);
  await p.click("dialog button.primary");
  assert.match(await p.textContent("#problem"), /Reduce the subtotal/);
  assert.deepEqual(await stored(), original);
  await act("close");
  await p.selectOption("main [name=year]", "2026");
  await p.selectOption("main [name=place]", "0");
  assert.equal(await p.textContent(".sum"), "0 total");
  assert.match(await p.textContent(".items"), /45 without a linked date/);
  // A workplace subtotal is independent of the undated balance.
  await p.selectOption("main [name=year]", "null");
  assert.equal(await p.textContent(".sum"), "0 total");
  await p.selectOption("main [name=year]", "0");
  assert.equal(await p.textContent(".sum"), "45 total");
  await act("edit-subtotal");
  await field("subtotal", 40);
  await p.click("dialog button.primary");
  assert.equal(await p.textContent(".sum"), "40 total");
  await act("Tally");
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "80");
  assert.equal(await p.textContent("[data-action=year] .rollup-count"), "30");
  await act("year");
  assert.equal(await p.textContent(".sum"), "30 total");
  assert.equal(await p.inputValue("main [name=place]"), "all");
  await act("import");
  await csv("Workplace,Workplace subtotal\nNorth,45");
  assert.match(await p.textContent("#problem"), /different subtotal/);
  await csv("Workplace,Workplace subtotal\nWest,5");
  await p.click("#save-import");
  assert.match(await p.innerText(".items"), /West\n5 total/);
  await act("Tally");
  await act("girl");
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "81");
  await act("Workplaces");
  assert.match(
    await p.innerText('[data-action="select"][data-index="0"]'),
    /41 total/,
  );
  await act("Badges");
  await p.locator('[data-action=category][data-index="5"]').click();
  assert.equal(await p.textContent(".progress strong"), "3 workplaces");
});

test("Mixed CSV imports one grand total and two independent breakdowns", async (t) => {
  const { page: p, act, stored, csv } = await session(t);
  const file =
    "Year,Girls,Boys,Total,Workplace,Workplace subtotal\n2024,6,3,9,,\n2023,1,4,5,,\n,,,10,,\n,,,,North,9\n,,,,South,15";
  await act("import");
  await csv(file);
  assert.match(
    await p.innerText(".import-summary"),
    /14 by year \+ 10 with no year/,
  );
  assert.equal(await p.locator("dialog .overlap").count(), 0);
  await p.click("#save-import");
  const snapshot = await stored();
  assert.equal(await p.textContent(".sum"), "24 total");
  assert.equal(snapshot.records.length, 3);
  await act("import");
  await csv(file);
  assert.match(await p.textContent("#problem"), /already in History/);
  assert.deepEqual(await stored(), snapshot);
  await act("close");
  await p.reload();
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "24");
  await act("History");
  await p.selectOption("main [name=place]", "1");
  assert.equal(await p.textContent(".sum"), "15 total");
  await p.selectOption("main [name=month]", "3");
  assert.equal(await p.textContent(".sum"), "0 total");
  await act("Badges");
  await p.locator('[data-action=category][data-index="2"]').click();
  assert.equal(await p.textContent(".progress strong"), "0 active months");
});
