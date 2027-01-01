import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import { server } from "../serve.mjs";

let http, chrome;
before(async () => {
  http = server("site").listen(0, "127.0.0.1");
  await once(http, "listening");
  chrome = await chromium.launch({ channel: "chrome" });
});
after(async () => {
  http.close();
  await chrome?.close();
});

const monthly = (place) => ({
  place,
  year: 2026,
  month: 6,
  girls: 1,
  boys: 1,
  twins: { gg: 0, gb: 1, bb: 0 },
});
const annual = (place, unspecified) => ({
  place,
  year: 2026,
  month: null,
  girls: 0,
  boys: 0,
  unspecified,
});

async function session(t, data) {
  const p = await chrome.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
    timezoneId: "America/New_York",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(async () => {
    await p.close();
    assert.deepEqual(errors, []);
  });
  p.setDefaultTimeout(6000);
  await p.clock.setFixedTime(new Date("2026-06-11T12:00:00-04:00"));
  await p.goto("http://127.0.0.1:" + http.address().port + "/LittleTally/");
  const seed = (value) =>
    p.evaluate((value) => {
      localStorage.setItem("little-tally.v1.counts", JSON.stringify(value));
    }, value);
  await seed(data);
  await p.reload();
  const stored = () =>
    p.evaluate(() => JSON.parse(localStorage["little-tally.v1.counts"]));
  const act = (name) =>
    p.locator(`[data-action="${name}"]:visible`).first().tap();
  const workplace = async (index) => {
    await act("Workplaces");
    await p.tap(`[data-action=rename][data-index="${index}"]`);
    await p.tap("#delete-workplace");
  };
  return { p, act, stored, seed, workplace };
}

test("Cancel leaves the saved record intact, then delete only the selected annual entry", async (t) => {
  const original = {
    active: 0,
    places: ["North"],
    records: [annual(null, 8), monthly(null), annual(0, 5)],
  };
  const { p, act, stored } = await session(t, original);
  await act("History");
  await p.selectOption("main [name=place]", "null");
  await p.tap("[data-action=record][data-index='0']");
  await p.fill("dialog [name=total]", "21");
  await p.tap("#delete-record");
  assert.equal(await p.locator("#cancel-delete:focus").count(), 1);
  assert.match(await p.textContent(".delete-impact"), /15 → 7/);
  await p.tap("#cancel-delete");
  assert.equal(await p.inputValue("dialog [name=total]"), "21");
  assert.deepEqual(await stored(), original);
  await p.tap("#delete-record");
  await p.tap("#confirm-delete");
  assert.deepEqual(await stored(), {
    ...original,
    records: [monthly(null), annual(0, 5)],
  });
  await p.reload();
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "7");
  await act("grand");
  assert.match(await p.innerText(".summary"), /1 twin pair/);
});

test("Deleting the last monthly record clears its Undo action and the empty workplace can be removed", async (t) => {
  const empty = { active: 0, places: ["North"], records: [] };
  const { p, act, stored, workplace } = await session(t, empty);
  await act("girl");
  await act("History");
  await act("record");
  await p.tap("#delete-record");
  await p.tap("#confirm-delete");
  assert.deepEqual(await stored(), empty);
  await act("Tally");
  assert.equal(await p.isDisabled("[data-action=undo]"), true);
  await workplace(0);
  await p.tap("#confirm-delete");
  assert.deepEqual(await stored(), { ...empty, places: [] });
  await p.reload();
  assert.equal(await p.textContent("main h2"), "Start your tally");
});

test("Replacing the only workplace does not reattach retained records or a stale History filter", async (t) => {
  const { p, act, stored, workplace } = await session(t, {
    active: 0,
    places: ["North"],
    records: [monthly(0)],
  });
  await act("History");
  await p.selectOption("main [name=place]", "0");
  await workplace(0);
  await p.tap("#confirm-delete");
  assert.deepEqual(await stored(), {
    active: 0,
    places: [],
    records: [monthly(null)],
  });
  await act("History");
  assert.notEqual(await p.inputValue("main [name=place]"), "0");
  assert.equal(await p.textContent(".sum"), "2 total");
  await act("Tally");
  await act("new");
  await p.fill("dialog [name=place]", "West");
  await p.tap("dialog button.primary");
  assert.equal(await p.textContent(".total"), "0");
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "2");
});

test("Default workplace removal preserves merged records, sets, other subtotals and active workplace", async (t) => {
  const original = {
    active: 2,
    places: ["West", "North", "East"],
    records: [monthly(1), monthly(null), annual(2, 6), annual(null, 12)],
    workplaceTotals: [
      { place: 1, total: 5 },
      { place: 2, total: 4 },
    ],
  };
  const { p, act, stored, workplace } = await session(t, original);
  await act("girl");
  await workplace(1);
  assert.equal(await p.isChecked("#keep-linked"), true);
  assert.match(await p.textContent(".delete-impact"), /stays at 23/);
  await p.tap("#confirm-delete");
  const next = await stored();
  assert.deepEqual(next.places, ["West", "East"]);
  assert.equal(next.active, 1);
  assert.deepEqual(next.workplaceTotals, [{ place: 1, total: 4 }]);
  assert.equal(next.records.length, 4);
  assert.deepEqual(
    next.records.find((r) => r.place === null && r.month === 6),
    {
      ...monthly(null),
      girls: 2,
      boys: 2,
      twins: { gg: 0, gb: 2, bb: 0 },
    },
  );
  await act("Tally");
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "23");
  assert.equal(await p.textContent(".total"), "1");
  // The surviving undo must follow East to its new index.
  await act("undo");
  assert.equal(await p.textContent(".total"), "0");
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "22");
});

test("Explicit workplace deletion drops linked records without subtracting the overlapping subtotal", async (t) => {
  const data = {
    active: 0,
    places: ["North", "West"],
    records: [monthly(0), annual(0, 5), monthly(1), annual(null, 12)],
    workplaceTotals: [
      { place: 0, total: 5 },
      { place: 1, total: 7 },
    ],
  };
  const { p, act, stored, workplace } = await session(t, data);
  await act("girl");
  await workplace(0);
  await p.check("#delete-linked");
  assert.match(await p.textContent(".delete-impact"), /22 → 14/);
  await p.keyboard.press("Escape");
  await p.tap("#delete-workplace");
  assert.equal(await p.isChecked("#keep-linked"), true);
  await p.check("#delete-linked");
  await p.tap("#confirm-delete");
  assert.deepEqual(await stored(), {
    active: 0,
    places: ["West"],
    records: [monthly(0), annual(null, 12)],
    workplaceTotals: [{ place: 0, total: 7 }],
  });
  await act("Tally");
  assert.equal(await p.isDisabled("[data-action=undo]"), true);
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "14");
});

test("Reconcile only the shortfall across workplaces and remove a subtotal without changing the grand total", async (t) => {
  const balance = { ...annual(null, 12), year: null };
  const original = {
    active: 0,
    places: ["North", "West"],
    records: [annual(null, 8), balance],
    workplaceTotals: [
      { place: 0, total: 8 },
      { place: 1, total: 10 },
    ],
  };
  const { p, act, stored } = await session(t, original);
  await p.setViewportSize({ width: 320, height: 480 });
  await act("History");
  await act("record");
  await p.tap("#delete-record");
  await p.fill("#reduce-0", "2");
  assert.equal(await p.isDisabled("#confirm-delete"), true);
  await p.fill("#reduce-1", "5");
  assert.equal(await p.isDisabled("#confirm-delete"), true);
  assert.deepEqual(await stored(), original);
  await p.fill("#reduce-1", "4");
  await p.tap("#confirm-delete");
  assert.deepEqual(await stored(), {
    ...original,
    records: [balance],
    workplaceTotals: [
      { place: 0, total: 6 },
      { place: 1, total: 6 },
    ],
  });
  await p.selectOption("main [name=year]", "0");
  await p.selectOption("main [name=place]", "0");
  await act("edit-subtotal");
  await p.tap("#delete-subtotal");
  await p.tap("#confirm-delete");
  assert.deepEqual((await stored()).workplaceTotals, [{ place: 1, total: 6 }]);
  await act("Tally");
  assert.equal(await p.textContent("[data-action=grand] .rollup-count"), "12");
});

test("A failed save or a competing update never silently removes saved data", async (t) => {
  const original = { active: 0, places: ["North"], records: [monthly(0)] };
  const { p, act, stored, seed, workplace } = await session(t, original);
  await act("History");
  await act("record");
  await p.tap("#delete-record");
  const newer = { ...original, records: [monthly(0), annual(null, 3)] };
  await seed(newer);
  await p.tap("#confirm-delete");
  assert.match(await p.textContent("#problem"), /another window/);
  assert.deepEqual(await stored(), newer);
  await p.reload();
  await workplace(0);
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error("Full");
    };
  });
  await p.tap("#confirm-delete");
  assert.match(await p.textContent("#problem"), /Could not save/);
  assert.deepEqual(await stored(), newer);
});
