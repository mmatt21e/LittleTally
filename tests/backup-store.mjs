import test from "node:test";
import assert from "node:assert/strict";
import "../site/backup-store.js";

const { validate, encode, decode, chooseBackup, workplaceRemainder } =
  globalThis.LittleTallyStore;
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

const annual = {
  place: null,
  year: 1900,
  month: null,
  girls: 0,
  boys: 0,
  unspecified: 999999,
};

test("version 4 preserves each missing detail independently and alongside known sets", () => {
  for (const entry of [
    annual,
    { ...annual, year: null },
    { ...row, year: null, month: null },
    { ...row, place: null },
    { ...row, month: null },
    { ...row, unspecified: 1 },
    { ...annual, girls: 4, boys: 5, triplets, quads },
  ]) {
    const data = { ...local, records: [entry, local.records[1]] };
    const text = encode(data);
    assert.deepEqual(decode(text), { version: 4, data });
    assert.equal(encode(decode(text).data), text);
    for (const version of [1, 2, 3, 5])
      assert.throws(() => decode(JSON.stringify({ version, data })));
  }
});

test("version 4 enforces distinct exact scopes and counts only known girls and boys toward sets", () => {
  const now = new Date();
  for (const change of [
    { year: now.getFullYear() + 1 },
    { year: null, month: 1 },
    { month: 0 },
    { place: 0 },
    { triplets },
    ...[null, -1, 0, 0.5, "2", 1000000].map((unspecified) => ({ unspecified })),
  ]) {
    const data = { ...empty, records: [{ ...annual, ...change }] };
    assert.throws(() => encode(data));
    assert.throws(() => decode(JSON.stringify({ version: 4, data })));
  }
  const records = [
    { ...annual, year: null },
    { ...annual, year: null, place: 0 },
    annual,
    { ...annual, place: 0 },
    { ...annual, month: 12 },
    { ...annual, place: 0, month: 12 },
  ];
  for (const entry of records)
    assert.throws(() =>
      encode({ ...local, records: [...records, { ...entry, unspecified: 2 }] }),
    );
  assert.equal(
    chooseBackup({
      local: { ...local, records },
      remote: { ...local, records: [...records].reverse() },
    }),
    "same",
  );
});

test("counts without workplaces can upload, restore and conflict independently", () => {
  const data = { ...empty, records: [annual] };
  assert.deepEqual(decode(encode(data)), { version: 4, data });
  assert.equal(chooseBackup({ local: data, remote: null }), "upload");
  assert.equal(chooseBackup({ local: data, remote: data }), "same");
  const remote = { ...empty, records: [{ ...annual, unspecified: 8 }] };
  assert.equal(chooseBackup({ local: data, remote }), "conflict");
  assert.equal(chooseBackup({ local: data, remote, base: true }), "upload");
  assert.equal(chooseBackup({ local: empty, remote, base: true }), "conflict");
});

const unlinked = {
  ...local,
  records: [
    row,
    { ...annual, year: null, girls: 1, unspecified: 2 },
    { ...annual, unspecified: 3 },
    { ...row, place: null, boys: 4 },
  ],
};
const attributed = {
  ...unlinked,
  workplaceTotals: [
    { place: 1, total: 7 },
    { place: 0, total: 3 },
  ],
};

test("all-time workplace subtotals use only unlinked counts and survive backup", () => {
  assert.equal(workplaceRemainder(empty), 0);
  assert.equal(workplaceRemainder(unlinked), 10);
  assert.equal(workplaceRemainder(attributed), 0);
  const restored = decode(encode(attributed));
  assert.deepEqual(restored, { version: 4, data: attributed });
  assert.notEqual(
    validate(attributed).workplaceTotals[0],
    attributed.workplaceTotals[0],
  );
  for (const version of [1, 2, 3]) {
    assert.throws(() => decode(JSON.stringify({ version, data: attributed })));
    assert.throws(() => validate({ ...local, workplaceTotals: [] }, version));
  }
  assert.equal(encode({ ...local, workplaceTotals: [] }), encode(local));
  const max = {
    ...local,
    records: [annual],
    workplaceTotals: [{ place: 0, total: 999999 }],
  };
  assert.deepEqual(decode(encode(max)).data, max);
  assert.throws(() =>
    encode({
      ...max,
      records: [{ ...annual, girls: 1 }],
      workplaceTotals: [{ place: 0, total: 1000000 }],
    }),
  );
});

test("rejects invalid, duplicate or excessive workplace subtotals", () => {
  for (const workplaceTotals of [
    null,
    {},
    [null],
    [{ place: 0 }],
    [{ place: 0, total: 2, year: 1900 }],
    [
      { place: 0, total: 1 },
      { place: 0, total: 1 },
    ],
    [
      { place: 0, total: 6 },
      { place: 1, total: 5 },
    ],
    ...[null, "0", -1, 0.5, local.places.length].map((place) => [
      { place, total: 1 },
    ]),
    ...[null, "1", -1, 0, 0.5, 1000000].map((total) => [{ place: 0, total }]),
  ]) {
    const data = { ...unlinked, workplaceTotals };
    assert.throws(() => encode(data));
    assert.throws(() => decode(JSON.stringify({ version: 4, data })));
  }
});

test("reducing, linking or clearing underlying counts requires adjusting subtotals", () => {
  const [linked, undated, yearly, monthly] = attributed.records;
  for (const records of [
    [],
    [linked],
    [linked, yearly, monthly],
    [linked, { ...undated, place: 0 }, yearly, monthly],
    [linked, { ...undated, unspecified: 1 }, yearly, monthly],
  ]) {
    const edited = { ...attributed, records };
    assert.ok(workplaceRemainder(edited) < 0);
    assert.throws(() => encode(edited));
    assert.doesNotThrow(() => encode({ ...edited, workplaceTotals: [] }));
  }
  const adjusted = {
    ...attributed,
    records: [linked, yearly, monthly],
    workplaceTotals: [{ place: 1, total: 5 }],
  };
  assert.equal(workplaceRemainder(adjusted), 2);
  assert.deepEqual(decode(encode(adjusted)).data, adjusted);
});

test("Drive compares workplace subtotals by content without reordering originals", () => {
  const before = structuredClone(attributed);
  const reversed = {
    ...attributed,
    records: [...attributed.records].reverse(),
    workplaceTotals: [
      { total: 3, place: 0 },
      { total: 7, place: 1 },
    ],
  };
  assert.equal(chooseBackup({ local: attributed, remote: reversed }), "same");
  assert.deepEqual(attributed, before);
  for (const remote of [
    unlinked,
    { ...unlinked, workplaceTotals: [{ place: 1, total: 6 }] },
    {
      ...unlinked,
      workplaceTotals: [
        { place: 0, total: 7 },
        { place: 1, total: 3 },
      ],
    },
  ]) {
    assert.equal(chooseBackup({ local: attributed, remote }), "conflict");
    assert.equal(
      chooseBackup({ local: attributed, remote, base: true }),
      "upload",
    );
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
