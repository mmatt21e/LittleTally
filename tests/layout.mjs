import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const chrome = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  const page = await chrome.newPage({ isMobile: true, hasTouch: true });
  await page.clock.setFixedTime(new Date("2026-12-19T15:00:00Z"));
  await page.goto(pathToFileURL("preview/Mockup.html").href);
  await page.evaluate(() => document.fonts.ready);
  const screens = [
    [320, 410],
    [375, 440],
    [320, 480],
    [320, 520],
    [320, 568],
    [360, 600],
    [375, 667],
    [393, 680],
    [390, 750],
    [412, 780],
    [430, 932],
    [568, 320],
    [667, 375],
    [740, 360],
    [844, 390],
    [915, 412],
    [800, 600],
    [768, 1024],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [640, 300],
    [600, 400],
    [320, 460],
    [360, 560],
    [375, 640],
    [480, 320],
    [480, 400],
    [640, 280],
    [800, 360],
    [568, 360],
    [540, 621],
    [850, 621],
    [1024, 540],
    [640, 480],
  ];
  const click = (action) =>
    page
      .locator('[data-action="' + action + '"]:visible')
      .first()
      .click();
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(true)),
          ),
        ),
    );
  for (const action of ["Tally", "History", "Badges", "Workplaces"]) {
    await click(action);
    for (const [width, height] of screens) {
      await page.setViewportSize({ width, height });
      await settle();
      const issue = await page.evaluate(() => {
        const el = document.documentElement,
          nav = document.querySelector("nav").getBoundingClientRect();
        const checks = [];
        const grand = document.querySelector(".tally [data-action=grand]");
        if (
          document.querySelector(".tally") &&
          (!grand?.offsetHeight ||
            grand.querySelector(".rollup-count").textContent !== "1,354")
        )
          checks.push("Missing or incorrect grand total");
        if (
          el.scrollHeight > innerHeight ||
          el.scrollWidth > innerWidth ||
          innerWidth !== visualViewport.width
        )
          checks.push(
            "scroll " +
              [el.scrollWidth, el.scrollHeight, innerWidth, innerHeight],
          );
        for (const c of document.querySelectorAll(
          "header button,main button,main select,main .summary,.hero>div,.hero img,.cards,.items,.pages,main .pager,.entry,.filters,.add",
        )) {
          const b = c.getBoundingClientRect();
          if (!b.height) continue;
          if (
            b.bottom > (nav.top === 0 ? innerHeight : nav.top) + 1 ||
            b.left < 0 ||
            b.right > innerWidth + 1
          )
            checks.push(
              c.className + " beyond " + Math.round(b.bottom - nav.top),
            );
          if (c.scrollHeight > c.clientHeight + 1)
            checks.push(
              c.tagName +
                c.className +
                " overflow " +
                (c.scrollHeight - c.clientHeight),
            );
        }
        return checks;
      });
      if (issue.length) errors.push({ width, height, action, issue });
      if (process.env.CAPTURE)
        await page.screenshot({
          path: "test-results/" + action + width + "x" + height + ".png",
        });
    }
    if (action === "History") {
      await page.setViewportSize({ width: 390, height: 844 });
      await settle();
      const initial = await page.textContent(".sum");
      const seen = [];
      do {
        seen.push(
          ...(await page
            .locator(".items button:visible")
            .evaluateAll((rows) => rows.map((r) => r.dataset.index))),
        );
        if (await page.isDisabled("[data-action=next]")) break;
        await click("next");
      } while (seen.length < 50);
      assert.equal(new Set(seen).size, 24);
      assert.equal(seen.length, 24);
      assert.equal(await page.textContent(".sum"), initial);
    }
  }
  if (errors.length) console.log(JSON.stringify(errors));
  assert.equal(errors.length, 0);
  console.log(screens.length * 4 + " layouts passed");
} finally {
  await chrome.close();
}
