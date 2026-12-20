import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { server } from "../serve.mjs";
import { once } from "node:events";
import { readFileSync, mkdirSync } from "node:fs";

test("Multiple births, corrections, badges and private sharing in mobile Chrome", async (t) => {
  mkdirSync("test-results", { recursive: true });
  const http = server("site").listen(0, "127.0.0.1");
  t.after(() => http.close());
  await once(http, "listening");
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.outputs = [];
    Object.defineProperties(navigator, {
      canShare: { configurable: true, value: () => true },
      share: {
        configurable: true,
        value: async (v) =>
          window.outputs.push(
            v.files
              ? [v.files[0].name, v.files[0].type, v.files[0].size]
              : v.text,
          ),
      },
      clipboard: {
        configurable: true,
        value: { writeText: async (v) => window.outputs.push(v) },
      },
    });
  });
  await p.goto("http://127.0.0.1:" + http.address().port + "/LittleTally/");
  const click = (action) =>
    p
      .locator('[data-action="' + action + '"]:visible')
      .first()
      .click();
  const save = () => p.locator("dialog button.primary").click();
  const place = async (name) => {
    await click("new");
    await p.fill("dialog input", name);
    await save();
  };
  const row = () =>
    p.evaluate(
      () => JSON.parse(localStorage["little-tally.v1.counts"]).records[0],
    );
  const total = async (n) =>
    assert.equal(await p.textContent(".total"), String(n));
  const badge = (i) => p.locator("[data-action=medal]").nth(i);
  const group = (i) => p.locator("[data-action=category]").nth(i).click();
  const output = () => p.evaluate(() => window.outputs.at(-1));
  const snap = (name) =>
    p.screenshot({ path: "test-results/" + name + ".png" });
  await place("Private North");
  const addSet = async (type) => {
    await click("multiples");
    await p
      .locator(".group-tabs button")
      .nth(type.length - 2)
      .click();
    await p.locator("[data-set=" + type + "]").click();
  };
  await click("multiples");
  await snap("twins");
  await p.locator("[data-set=gb]").click();
  await total(2);
  assert.match(
    await p.textContent("#toast"),
    /4 badges earned!.*Two Tiny Hellos.*My First Catch.*Home Unit.*On Birth Watch/,
  );
  assert.equal(await p.textContent(".reward strong"), "Two Tiny Hellos");
  assert.equal(await p.textContent(".reward small"), "1 twin pair");
  await click("undo");
  await total(0);
  assert.equal(await p.locator(".reward,.new-badge").count(), 0);
  await click("Badges");
  assert.equal(await p.locator(".medals button.earned").count(), 0);
  await badge(0).click();
  assert.equal(await p.locator("#send-card").count(), 0);
  await click("close");
  await click("Tally");
  for (const type of ["gg", "bb", "gb"]) {
    await addSet(type);
  }
  await click("girl");
  await total(7);
  await click("undo");
  await p.reload();
  await total(6);
  assert.equal(await p.locator(".reward,.new-badge").count(), 0);
  assert.deepEqual((await row()).twins, { gg: 1, gb: 1, bb: 1 });
  await click("edit");
  await p.fill("[name=boys]", "2");
  await save();
  assert.match(await p.textContent("#problem"), /at least 3 girls and 3 boys/);
  await p.fill("[name=boys]", "3");
  await p.fill("[name=gg]", "0");
  await save();
  await total(6);
  assert.equal((await row()).twins.gg, 0);
  await click("Workplaces");
  await place("Secret South");
  for (let i = 0; i < 4; i++) await click("boy");
  assert.equal(await p.textContent(".reward strong"), "Tiny Toes Club");
  assert.equal(await p.textContent(".reward small"), "10 babies");
  assert.equal(await p.locator(".reward").count(), 1);
  assert.equal(
    await p
      .locator(".reward img")
      .evaluate((el) =>
        el.getAnimations().some((a) => a.animationName === "reward-pop"),
      ),
    true,
  );
  await click("boy");
  assert.equal(await p.locator(".reward:not(.celebrate)").count(), 1);
  assert.doesNotMatch(await p.textContent("#toast"), /badge/i);
  await click("undo");
  assert.equal(await p.locator(".reward").count(), 0);
  await click("Badges");
  assert.match(await badge(1).getAttribute("aria-label"), /10 babies, earned/);
  await badge(1).click();
  await p.click("#send-card");
  const file = await output();
  assert.deepEqual(file.slice(0, 2), ["little-tally.png", "image/png"]);
  assert.ok(file[2] > 10000);
  await snap("badge-share");
  const download = p.waitForEvent("download");
  await p.click("#save-card");
  const png = readFileSync(await (await download).path());
  assert.equal(png.readUInt32BE(16), 1080);
  assert.equal(png.readUInt32BE(20), 1080);
  assert.equal(await p.textContent("#heading"), "Tiny Toes Club");
  await p.getByRole("button", { name: "Sticker", exact: true }).click();
  await p.locator("#save-card:enabled").waitFor();
  assert.equal(
    await p
      .locator(".card-preview canvas")
      .evaluate((c) => c.getContext("2d").getImageData(0, 0, 1, 1).data[3]),
    0,
  );
  await snap("sticker-share");
  const sticker = p.waitForEvent("download");
  await p.click("#save-card");
  assert.equal((await sticker).suggestedFilename(), "little-tally-sticker.png");
  await (await sticker).saveAs("test-results/sticker.png");
  await p.click("#copy-card");
  assert.match(await output(), /10 babies/);
  assert.match(await output(), /Tiny Toes Club/);
  await click("close");
  await group(2);
  assert.equal(await p.textContent(".progress strong"), "1 active month");
  await group(1);
  assert.match(await p.textContent(".progress"), /2 twin pairs/);
  await click("share");
  await p.click("#copy-card");
  assert.equal(await output(), "All time · 10 babies — Little Tally");
  await click("close");
  await click("History");
  await p.selectOption("main [name=place]", "0");
  await click("share");
  await p.selectOption("dialog select", "1");
  await p.evaluate(() =>
    Object.defineProperty(navigator, "canShare", { value: () => false }),
  );
  await p.click("#send-card");
  assert.match(await output(), /One workplace · 6 babies · 3 girls · 3 boys/);
  assert.doesNotMatch(await output(), /North|South|Private|Secret/);
  await snap("stats-share");
  await p.selectOption("dialog select", "2");
  await p.click("#copy-card");
  assert.match(await output(), /2 twin pairs/);
  await click("close");
  await click("record");
  await p.fill("[name=gg]", "1");
  await save();
  assert.equal(await p.textContent(".sum"), "6 total");
  assert.match(await p.textContent(".summary"), /3 twin pairs/);
  await click("settings");
  const csv = p.waitForEvent("download");
  await click("export");
  assert.match(
    readFileSync(await (await csv).path(), "utf8"),
    /,3,3,6,3,1,1,1/,
  );
  await click("close");
  await click("Tally");
  await click("undo");
  await click("Badges");
  await group(0);
  assert.match(await badge(1).getAttribute("aria-label"), /locked/);
  await group(5);
  assert.equal(await p.textContent(".progress strong"), "2 workplaces");
  await click("Tally");
  await p.emulateMedia({ reducedMotion: "reduce" });
  for (const type of [
    "ggg",
    "ggb",
    "gbb",
    "bbb",
    "gggg",
    "gggb",
    "ggbb",
    "gbbb",
    "bbbb",
  ]) {
    await addSet(type);
    assert.equal(await p.locator(".reward").count(), 1);
    assert.equal(
      await p
        .locator(".reward")
        .evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    );
    await total(3 + type.length);
    assert.equal(
      await p.textContent(".g .number"),
      String(type.split("g").length - 1),
    );
    assert.equal(
      await p.textContent(".b .number"),
      String(3 + type.split("b").length - 1),
    );
    await click("undo");
    await total(3);
  }
  await addSet("ggb");
  await addSet("ggbb");
  await p.reload();
  await total(10);
  await click("edit");
  await p.fill("[name=girls]", "3");
  await save();
  assert.match(await p.textContent("#problem"), /at least 4 girls and 3 boys/);
  await p.fill("[name=girls]", "4");
  await p.locator(".set-editor summary").nth(2).click();
  await p.fill("[name=ggbb]", "0");
  await p.fill("[name=gbbb]", "1");
  await save();
  await total(10);
  await click("grand");
  await click("sets");
  assert.match(await p.textContent("#details"), /1 girl \+ 3 boys/);
  await click("close");
  await click("Badges");
  for (const [track, label] of [
    [3, "triplet"],
    [4, "quadruplet"],
  ]) {
    await group(track);
    assert.equal(
      await p.textContent(".progress strong"),
      "1 " + label + " set",
    );
    await badge(0).click();
    await p.locator("#save-card:enabled").waitFor();
    await p.click("#copy-card");
    assert.ok((await output()).includes("1 " + label + " set"));
    assert.doesNotMatch(
      await output(),
      /North|South|Private|Secret|girls|boys/,
    );
    await click("close");
  }
  await click("Workplaces");
  await place("Empty");
  await click("Badges");
  await group(5);
  assert.equal(await p.textContent(".progress strong"), "2 workplaces");
  assert.deepEqual(errors, []);
});
