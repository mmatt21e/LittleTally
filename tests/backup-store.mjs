import test from "node:test";
import assert from "node:assert/strict";
import "../site/backup-store.js";

const { validate, encode, decode, chooseBackup } = globalThis.LittleTallyStore;
const empty = { active: 0, places: [], records: [] };
const row = { place: 1, year: 1900, month: 12, girls: 0, boys: 9999 };
const local = {
  active: 1,
  places: ["Zeta", "Álpha", "Empty workplace"],
  records: [row, { ...row, place: 0, girls: 9999, boys: 0 }],
};

test("version 1 preserves ordered workplaces, empty locations, active index and counts", () => {
  const copy = validate(local);
  assert.deepEqual(copy, local);
  assert.notEqual(copy.places, local.places);
  assert.notEqual(copy.records[0], row);
  for (const data of [empty, local]) {
    assert.deepEqual(decode(encode(data)), { version: 1, data });
  }
});

const withTwins = (twins) => ({
  ...local,
  records: [{ ...row, girls: 3, boys: 5, twins }, local.records[1]],
});

test("version 2 preserves twin pairs alongside ordinary records without changing totals", () => {
  const data = withTwins({ gg: 1, gb: 1, bb: 2 });
  const text = encode(data);
  const restored = decode(text);
  assert.deepEqual(restored, { version: 2, data });
  assert.equal(encode(restored.data), text);
  assert.notEqual(validate(data).records[0].twins, data.records[0].twins);
  assert.throws(() => decode(JSON.stringify({ version: 1, data })));
  const max = { ...row, girls: 9999, twins: { gg: 0, gb: 9999, bb: 0 } };
  assert.deepEqual(decode(encode({ ...local, records: [max] })).data.records, [
    max,
  ]);
});

test("empty twin counts normalize to the original version 1 format", () => {
  const data = withTwins({ gg: 0, gb: 0, bb: 0 });
  const plain = {
    ...local,
    records: [{ ...row, girls: 3, boys: 5 }, local.records[1]],
  };
  assert.equal(encode(data), encode(plain));
  assert.equal(chooseBackup({ local: data, remote: plain }), "same");
  assert.throws(() => decode(JSON.stringify({ version: 1, data })));
});

test("rejects invalid pair counts and pairs exceeding either baby count", () => {
  for (const twins of [
    null,
    {},
    [],
    { gg: 1, gb: 1 },
    { gg: 1, gb: 1, bb: 1, other: 0 },
    { gg: -1, gb: 1, bb: 0 },
    { gg: 0, gb: "1", bb: 0 },
    { gg: 0, gb: 1, bb: 0.5 },
    { gg: 1, gb: 2, bb: 0 },
    { gg: 0, gb: 2, bb: 2 },
    { gg: 0, gb: 4, bb: 0 },
  ]) {
    const data = withTwins(twins);
    assert.throws(() => encode(data));
    assert.throws(() => decode(JSON.stringify({ version: 2, data })));
  }
});

test("twin composition changes participate in Drive conflict detection", () => {
  const here = withTwins({ gg: 1, gb: 0, bb: 1 });
  const remote = withTwins({ gg: 0, gb: 2, bb: 0 });
  assert.equal(chooseBackup({ local: here, remote }), "conflict");
  assert.equal(chooseBackup({ local: here, remote, base: true }), "upload");
  assert.equal(
    chooseBackup({ local: here, remote: withTwins({ bb: 1, gb: 0, gg: 1 }) }),
    "same",
  );
});

const triplets = { ggg: 0, ggb: 1, gbb: 0, bbb: 0 };
const quads = { gggg: 0, gggb: 0, ggbb: 0, gbbb: 1, bbbb: 0 };
const withGroups = (groups) => ({
  ...local,
  records: [{ ...row, girls: 4, boys: 5, ...groups }, local.records[1]],
});

test("version 3 round-trips triplets and quads independently and alongside twins", () => {
  for (const counts of [
    { triplets },
    { quads },
    { twins: { gg: 0, gb: 1, bb: 0 }, triplets, quads },
  ]) {
    const data = withGroups(counts);
    const before = structuredClone(data);
    const text = encode(data);
    assert.deepEqual(decode(text), { version: 3, data: before });
    assert.equal(encode(decode(text).data), text);
    const copy = validate(data);
    for (const key of Object.keys(counts))
      assert.notEqual(copy.records[0][key], counts[key]);
    assert.deepEqual(data, before);
    for (const version of [1, 2, 4, "3"])
      assert.throws(() => decode(JSON.stringify({ version, data })));
  }
});

test("all-zero group fields normalize away and cannot bypass legacy version limits", () => {
  const zero = {
    triplets: { ...triplets, ggb: 0 },
    quads: { ...quads, gbbb: 0 },
  };
  for (const [version, counts] of [
    [1, {}],
    [2, { twins: { gg: 0, gb: 1, bb: 0 } }],
  ]) {
    const data = withGroups({ ...counts, ...zero });
    const remote = withGroups(counts);
    assert.deepEqual(decode(encode(data)), { version, data: remote });
    assert.equal(chooseBackup({ local: data, remote }), "same");
    assert.throws(() => decode(JSON.stringify({ version, data })));
    assert.throws(() => decode(JSON.stringify({ version: 3, data })));
  }
});

test("groups jointly fit each monthly total and require exact integer fields", () => {
  for (const counts of [
    { triplets, quads, girls: 2 },
    { triplets, quads, boys: 3 },
    { triplets, quads, twins: { gg: 1, gb: 0, bb: 0 } },
    { triplets, quads, twins: { gg: 0, gb: 0, bb: 1 } },
    { triplets: null },
    { triplets: { ggg: 0, ggb: 1, gbb: 0 } },
    { triplets: { ...triplets, ggb: 0.5 } },
    { triplets: { ...triplets, bbb: -1 } },
    { quads: { ...quads, other: 0 } },
    { quads: { ...quads, gbbb: "1" } },
    { quads: { ...quads, ggbb: true } },
    { quads: [] },
  ]) {
    const data = withGroups(counts);
    assert.throws(() => encode(data));
    assert.throws(() => decode(JSON.stringify({ version: 3, data })));
  }
});

test("triplet and quad changes trigger conflict checks regardless of property order", () => {
  const here = withGroups({ triplets, quads });
  const reordered = withGroups({
    quads: { bbbb: 0, gbbb: 1, ggbb: 0, gggb: 0, gggg: 0 },
    triplets: { bbb: 0, gbb: 0, ggb: 1, ggg: 0 },
  });
  assert.equal(chooseBackup({ local: here, remote: reordered }), "same");
  for (const remote of [
    withGroups({ triplets }),
    withGroups({ quads }),
    withGroups({ triplets: { ...triplets, ggb: 0, gbb: 1 }, quads }),
    withGroups({ triplets, quads: { ...quads, gbbb: 0, ggbb: 1 } }),
  ]) {
    assert.equal(chooseBackup({ local: here, remote }), "conflict");
    assert.equal(chooseBackup({ local: here, remote, base: true }), "upload");
  }
});

test("only accepts well-formed versioned backups without extra fields", () => {
  for (const file of [
    null,
    "",
    "{}",
    JSON.stringify(local),
    JSON.stringify({ version: "1", data: local }),
    JSON.stringify({ version: 2, data: local }),
    JSON.stringify({ version: 1, data: local, token: "extra" }),
    encode(local).replace('"place":1', '"__proto__":{},"place":1'),
    encode(local).replace('"active":1', '"active":"1"'),
  ])
    assert.throws(() => decode(file));
  assert.throws(
    () => decode("private name"),
    (e) => !e.message.includes("private"),
  );
});

test("rejects duplicate, invalid, unknown and ambiguous workplace references", () => {
  for (const change of [
    { active: -1 },
    { active: 3 },
    { active: 0.5 },
    { places: ["Zeta", "zEtA"] },
    { places: [" ", "valid"] },
    { places: ["a\nb", "valid"] },
    { places: ["A".repeat(51), "valid"] },
    { places: [] },
    { places: null },
    { records: null },
    { records: [row, { ...row, boys: 3 }] },
    { records: [null] },
    { records: new Array(2) },
  ])
    assert.throws(() => validate({ ...local, ...change }));
  assert.throws(() => validate({ ...empty, active: 1 }));
  assert.throws(() => validate({ ...empty, records: [{ ...row, place: 0 }] }));
});

test("applies web limits for real calendar months and integer counts", () => {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const one = (change) => ({ ...local, records: [{ ...row, ...change }] });
  assert.doesNotThrow(() =>
    encode(one({ year: now.getFullYear(), month: now.getMonth() + 1 })),
  );
  for (const change of [
    { year: next.getFullYear(), month: next.getMonth() + 1 },
    { month: 0 },
    { month: 13 },
    { year: 1899 },
    { year: 2000.5 },
    { girls: 10000 },
    { boys: -1 },
    { boys: 0 },
    { girls: 2.5 },
    { girls: "2" },
    { girls: Infinity },
    { boys: NaN },
    { girls: null },
    { place: -1 },
    { place: 3 },
    { place: "1" },
    { place: 1.5 },
    { place: "<img>" },
    { boys: {} },
    { unknown: true },
  ])
    assert.throws(() => encode(one(change)));
});

test("limits both incoming and outgoing backups to 1 MiB of UTF-8", () => {
  const max = 1024 * 1024;
  const full = encode(local);
  const exact = full.padEnd(full.length + max - Buffer.byteLength(full));
  assert.deepEqual(decode(exact).data, local);
  assert.throws(() => decode(exact + " "), /1 MiB/);
  const places = Array.from({ length: 8000 }, (_, i) => "界".repeat(45) + i);
  assert.throws(() => encode({ ...empty, places }), /1 MiB/);
});

test("a changed or unacknowledged backup never loses to a fresh installation", () => {
  const remote = { ...local, active: 0 };
  assert.equal(chooseBackup({ local: empty, remote: null }), "empty");
  assert.equal(chooseBackup({ local, remote: null }), "upload");
  assert.equal(chooseBackup({ local: empty, remote: empty }), "same");
  for (const base of [true, false]) {
    assert.equal(chooseBackup({ local: empty, remote, base }), "conflict");
    assert.equal(
      chooseBackup({ local, remote, base }),
      base ? "upload" : "conflict",
    );
  }
  assert.equal(chooseBackup({ local, remote, base: "true" }), "conflict");
  assert.throws(() => chooseBackup({ local, remote: {}, base: true }));
});

test("equivalent snapshots compare equal despite JSON property and record order", () => {
  const remote = {
    records: [
      local.records[1],
      { boys: 9999, girls: 0, month: 12, year: 1900, place: 1 },
    ],
    places: local.places,
    active: local.active,
  };
  const before = JSON.stringify(local);
  assert.equal(chooseBackup({ local, remote, base: false }), "same");
  assert.equal(JSON.stringify(local), before);
  assert.equal(
    chooseBackup({
      local,
      remote: { ...remote, places: [...remote.places].reverse() },
    }),
    "conflict",
  );
});
