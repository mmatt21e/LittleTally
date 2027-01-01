import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";
import { server } from "../serve.mjs";
import { once } from "node:events";
import { mkdirSync } from "node:fs";

// Exercise the real client against an isolated Drive emulator. This suite
// never signs into a user's account or uploads test tallies to Google.
test("Chrome mobile Drive backups, retention, recovery and reconnect", async (t) => {
  const http = server("site").listen(0, "127.0.0.1");
  t.after(() => http.close());
  await once(http, "listening");
  const chrome = await chromium.launch({ channel: "chrome" });
  t.after(() => chrome.close());
  const ctx = await chrome.newContext({
    viewport: { width: 375, height: 690 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  const url = "http://127.0.0.1:" + http.address().port + "/LittleTally/";
  ctx.setDefaultTimeout(5000);
  let files = [],
    number = 0,
    owner = "A",
    fail = false,
    expire = false,
    deleteFail = false,
    calls = 0,
    delayWrite,
    ownerUnavailable = false;
  const errors = [],
    deleted = [];
  ctx.on("weberror", (e) => errors.push(e.error().message));
  const scope = "https://www.googleapis.com/auth/drive.appdata";
  await ctx.route("https://accounts.google.com/**", async (route) => {
    calls++;
    await route.fulfill({
      contentType: "application/javascript",
      body: `window.google={accounts:{oauth2:{initTokenClient:config=>({requestAccessToken(){
      if (config.scope!=="${scope}" || config.include_granted_scopes!==false)throw Error("unexpected scope");
      config.callback({scope:config.scope,access_token:"fake-grant",expires_in:3600});
    }})}}}`,
    });
  });
  function add(data) {
    const id = "id" + ++number;
    const f = {
      id,
      createdTime: new Date(1720000000000 + number * 1000).toISOString(),
      name: "little-tally-web-v1.json",
      appProperties: { tally: "web-v1" },
      data,
    };
    files.unshift(f);
    return f;
  }
  const metadata = ({ data, ...file }) => file;
  function version({ records }) {
    if (
      records.some((r) => r.place === null || r.month === null || r.unspecified)
    )
      return 4;
    if (records.some((r) => r.triplets || r.quads)) return 3;
    return records.some((r) => r.twins) ? 2 : 1;
  }
  await ctx.route("https://www.googleapis.com/**", async (route) => {
    const req = route.request(),
      u = new URL(req.url()),
      path = u.pathname;
    const respond = (value, status = 200) =>
      route.fulfill({
        status,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(value),
      });
    try {
      assert.equal(req.headers().authorization, "Bearer fake-grant");
      if (expire) return respond({}, 401);
      if (path.endsWith("/about"))
        return ownerUnavailable
          ? respond({}, 503)
          : respond({
              user: {
                permissionId: owner,
                emailAddress: owner + "@example.com",
              },
            });
      if (path === "/drive/v3/files") {
        assert.equal(u.searchParams.get("spaces"), "appDataFolder");
        const page = Number(u.searchParams.get("pageToken") || 0);
        return respond({
          files: [
            ...files.slice(page, page + 6).map(metadata),
            {
              ...metadata(files[0] || {}),
              id: "other",
              name: "unrelated.json",
            },
          ],
          nextPageToken: files.length > page + 6 ? String(page + 6) : undefined,
        });
      }
      if (path === "/upload/drive/v3/files") {
        if (fail) return respond({}, 503);
        assert.equal(req.method(), "POST");
        const parts = req.postData().split("\r\n");
        const [meta, snap] = parts
          .filter((l) => l.startsWith("{"))
          .map((x) => JSON.parse(x));
        assert.deepEqual(meta.parents, ["appDataFolder"]);
        assert.equal(meta.appProperties.tally, "web-v1");
        assert.equal(snap.version, version(snap.data));
        if (delayWrite) await delayWrite;
        return respond(metadata(add(snap.data)));
      }
      const id = path.split("/").pop(),
        file = files.find((f) => f.id === id);
      assert.ok(file);
      if (req.method() === "DELETE") {
        if (deleteFail) return respond({}, 503);
        assert.ok(files.indexOf(file) >= 10);
        deleted.push(id);
        files = files.filter((f) => f.id !== id);
        return route.fulfill({
          status: 204,
          headers: { "Access-Control-Allow-Origin": "*" },
        });
      }
      assert.equal(u.searchParams.get("alt"), "media");
      return respond({ version: version(file.data), data: file.data });
    } catch (e) {
      errors.push(e.message);
      return respond({}, 400);
    }
  });
  const p = await ctx.newPage();
  const a = (x) =>
    p
      .locator('[data-action="' + x + '"]:visible')
      .first()
      .click();
  const d = (x) =>
    p
      .locator('dialog[open] [data-drive="' + x + '"]')
      .first()
      .click();
  const status = (x) =>
    p
      .locator('#settings .drive-badge[data-status="' + x + '"]')
      .waitFor({ state: "attached" });
  const close = () => a("close");
  const tally = () => p.textContent(".total");
  const shot = async (name) => {
    mkdirSync("test-results", { recursive: true });
    await p.screenshot({ path: "test-results/drive-" + name + ".png" });
  };
  t.after(async () => {
    if (!p.isClosed() && t.passed === false) await shot("failure");
  });
  await p.goto(url + "?demo");
  await a("settings");
  assert.equal(await p.locator("#drive-backup").count(), 0);
  await p.goto(url);
  await a("new");
  await p.fill("dialog input", "North");
  await p.locator("dialog button.primary").click();
  await a("girl");
  await a("settings");
  assert.equal(calls, 0);
  await shot("connect");
  await d("connect");
  await status("synced");
  assert.equal(files.length, 1);
  await shot("connected");
  await close();
  await a("boy");
  await a("boy");
  await a("undo");
  await status("pending");
  assert.equal(files.length, 1);
  await p
    .locator('#settings .drive-badge[data-status="synced"]')
    .waitFor({ timeout: 8500 });
  assert.equal(files.length, 2);
  assert.equal(files[0].data.records[0].boys, 1);
  const force = async (action = "girl", expected = "synced") => {
    await a(action);
    await a("settings");
    await d("backup");
    await status(expected);
    await close();
  };
  for (let i = 0; i < 8; i++) await force();
  deleteFail = true;
  await force("girl", "error");
  assert.equal(files.length, 11);
  deleteFail = false;
  await a("settings");
  await d("retry");
  await status("synced");
  await close();
  assert.equal(files.length, 10);
  assert.equal(number, 11);
  assert.deepEqual(deleted, ["id1"]);
  fail = true;
  await force("boy", "error");
  assert.equal(files.length, 10);
  assert.equal(deleted.length, 1);
  fail = false;
  await a("settings");
  await d("retry");
  await status("synced");
  assert.equal(files.length, 10);
  assert.equal(deleted.length, 2);
  await d("history");
  await p.locator('[data-drive="preview"]').first().waitFor();
  assert.equal(await p.locator('[data-drive="preview"]').count(), 10);
  await shot("history");
  await p.locator('[data-drive="preview"]').last().click();
  await shot("restore");
  const previous = await tally();
  await d("restore");
  assert.notEqual(await tally(), previous);
  await a("settings");
  await d("recovery");
  await d("restore");
  assert.equal(await tally(), previous);
  await ctx.setOffline(true);
  await a("girl");
  await status("offline");
  const local = await tally();
  await ctx.setOffline(false);
  await status("synced");
  assert.equal(files.length, 10);
  assert.equal(
    files[0].data.records[0].girls + files[0].data.records[0].boys,
    Number(local),
  );
  let finish;
  delayWrite = new Promise((resolve) => (finish = resolve));
  await a("boy");
  await a("settings");
  await d("backup");
  await close();
  await a("girl");
  finish();
  delayWrite = null;
  await status("pending");
  await a("settings");
  await d("backup");
  await status("synced");
  await close();
  assert.equal(Number(await tally()), Number(local) + 2);
  expire = true;
  await force("boy", "reconnect");
  expire = false;
  const count = number;
  assert.ok(
    !JSON.stringify(
      await p.evaluate(() => ({ ...localStorage, ...sessionStorage })),
    ).includes("fake-grant"),
  );
  await p.reload();
  await status("reconnect");
  await a("settings");
  owner = "B";
  ownerUnavailable = true;
  await d("connect");
  await status("reconnect");
  assert.equal(count, number);
  ownerUnavailable = false;
  await d("connect");
  await status("reconnect");
  assert.equal(count, number);
  owner = "A";
  await d("connect");
  await status("synced");
  assert.equal(number, count + 1);
  const other = structuredClone(files[0].data);
  other.records[0].boys = 78;
  add(other);
  await d("backup");
  await status("conflict");
  await shot("conflict");
  await d("keep");
  await d("confirm-keep");
  await status("synced");
  assert.equal(files.length, 10);
  await close();
  await a("multiples");
  await p.locator("[data-set=gb]").click();
  await a("settings");
  await d("backup");
  await status("synced");
  assert.deepEqual(files[0].data.records[0].twins, { gg: 0, gb: 1, bb: 0 });
  await close();
  for (const [i, type] of [
    [1, "ggb"],
    [2, "gbbb"],
  ]) {
    await a("multiples");
    await p.locator(".group-tabs button").nth(i).click();
    await p.locator("[data-set=" + type + "]").click();
  }
  await a("settings");
  await d("backup");
  await status("synced");
  assert.equal(files[0].data.records[0].triplets.ggb, 1);
  assert.equal(files[0].data.records[0].quads.gbbb, 1);
  await d("disconnect");
  await d("confirm-disconnect");
  assert.equal(await p.locator(".drive-badge").count(), 0);
  const kept = number;
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await a("settings");
  await d("connect");
  await status("conflict");
  assert.equal(kept, number);
  await d("history");
  await d("preview");
  await d("restore");
  assert.equal(await tally(), String(Number(local) + 12));
  assert.equal(await p.locator(".reward,.new-badge").count(), 0);
  assert.doesNotMatch(await p.textContent("#toast"), /badge/i);
  assert.match(await p.textContent('[data-action="multiples"]'), /\(3\)/);
  await a("settings");
  await d("backup");
  await status("synced");
  const bad = add({ places: ["Bad"], active: 12, records: [] });
  await d("backup");
  await status("conflict");
  await d("history");
  await p.locator(".drive-list").waitFor();
  assert.ok((await p.textContent(".drive-list")).includes("could not be read"));
  assert.equal(await p.locator('[data-id="' + bad.id + '"]').count(), 0);
  await d("preview");
  await d("restore");
  await a("settings");
  await d("backup");
  await status("synced");
  assert.equal(files.length, 10);
  await d("disconnect");
  await d("confirm-disconnect");
  await close();
  const uploads = number;
  await a("boy");
  await p.reload();
  assert.equal(await p.locator(".drive-badge").count(), 0);
  assert.equal(number, uploads);

  // A tally containing just a year and total can be kept, recovered and
  // restored on a new installation without creating a workplace.
  const historical = {
    active: 0,
    places: [],
    records: [
      {
        year: 2010,
        place: null,
        month: null,
        girls: 0,
        boys: 0,
        unspecified: 127,
      },
    ],
  };
  const readCounts = () =>
    p.evaluate(() =>
      JSON.parse(localStorage.getItem("little-tally.v1.counts")),
    );
  await p.evaluate((data) => {
    localStorage.clear();
    localStorage.setItem("little-tally.v1.counts", JSON.stringify(data));
  }, historical);
  await p.reload();
  await a("settings");
  await d("connect");
  await status("conflict");
  await d("keep");
  await d("confirm-keep");
  await status("synced");
  assert.deepEqual(files[0].data, historical);
  await d("history");
  const versions = p.locator('[data-drive="preview"]');
  assert.match(await versions.first().innerText(), /127 total · 0 workplaces/);
  assert.match(await versions.first().innerText(), /127 unspecified/);
  await versions.nth(1).click();
  await d("restore");
  assert.deepEqual(await readCounts(), files[1].data);
  await a("settings");
  await d("recovery");
  await d("restore");
  assert.deepEqual(await readCounts(), historical);
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await a("settings");
  await d("connect");
  await status("conflict");
  await d("history");
  await d("preview");
  await d("restore");
  assert.deepEqual(await readCounts(), historical);

  // A confirmed last deletion survives a restart while offline. It can create
  // an empty version only over the previously acknowledged backup.
  await a("settings");
  await d("backup");
  await status("synced");
  await close();
  const deleteLast = async () => {
    await a("grand");
    await a("record");
    await p.click("#delete-record");
    await p.click("#confirm-delete");
    assert.deepEqual(await readCounts(), {
      active: 0,
      places: [],
      records: [],
    });
  };
  await ctx.setOffline(true);
  await deleteLast();
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage["little-tally.drive.v1"]).deletedOver,
    ),
    files[0].id,
  );
  // This emulator blocks service workers. Reconnect for the page navigation.
  await ctx.setOffline(false);
  await p.reload();
  await a("settings");
  await d("connect");
  await status("synced");
  assert.deepEqual(files[0].data, await readCounts());
  assert.deepEqual(files[1].data, historical);

  await d("history");
  await versions.nth(1).click();
  await d("restore");
  await a("settings");
  await d("backup");
  await status("synced");
  await close();
  await deleteLast();
  const newer = add({ active: 0, places: ["Another device"], records: [] });
  await a("settings");
  await d("backup");
  await status("conflict");
  assert.equal(files[0].id, newer.id);
  assert.deepEqual(errors, []);
});
