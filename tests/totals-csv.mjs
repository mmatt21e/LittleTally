import test from "node:test";
import assert from "node:assert/strict";
import "../site/totals-csv.js";

const { parse, format } = globalThis.TallyCSV;
const yearOnly = {
  place: null,
  year: 2020,
  month: null,
  girls: 0,
  boys: 0,
  unspecified: 123,
};

test("year and total work alone, with BOM, blank lines, whitespace and reordered aliases", () => {
  assert.deepEqual(parse("Year,Total\n2020,123"), [yearOnly]);
  assert.deepEqual(
    parse('\ufeff"Count", YEAR\r\n 123,2020\r\n\r\n999999,"1900"\r\n'),
    [yearOnly, { ...yearOnly, year: 1900, unspecified: 999999 }],
  );
});

test("a partial breakdown leaves the remainder unspecified and optional details stay independent", () => {
  const rows = parse(
    'Year,Month,Location,Total,Girls,Boys\n2020,,,123,,\n2018,09,"North, ""A""",20,4,5\n2017,May,,,3,\n2016,September,East,,,2',
  );
  assert.deepEqual(rows, [
    yearOnly,
    {
      place: 'North, "A"',
      year: 2018,
      month: 9,
      girls: 4,
      boys: 5,
      unspecified: 11,
    },
    { place: null, year: 2017, month: 5, girls: 3, boys: 0 },
    { place: "East", year: 2016, month: 9, girls: 0, boys: 2 },
  ]);
  assert.deepEqual(parse("Year,Girls,Boys\n2019,5,1"), [
    { place: null, year: 2019, month: null, girls: 5, boys: 1 },
  ]);
});

test("Little Tally export round-trips all sets, unknown details and safely quoted workplaces", () => {
  const places = ['North, "A"', "=formula", "'+prefix", "-number", "@name"];
  const records = [
    yearOnly,
    {
      place: 0,
      year: 2021,
      month: 8,
      girls: 14,
      boys: 15,
      unspecified: 6,
      twins: { gg: 1, gb: 2, bb: 3 },
      triplets: { ggg: 1, ggb: 1, gbb: 0, bbb: 0 },
      quads: { gggg: 0, gggb: 0, ggbb: 1, gbbb: 1, bbbb: 0 },
    },
    ...[1, 2, 3, 4].map((place) => ({
      place,
      year: 2022,
      month: 12,
      girls: 9999,
      boys: 9999,
    })),
  ];
  const csv = format({ records, places });
  assert.ok(
    csv.includes(
      '"North, ""A""",2021,8,14,15,35,6,1,2,3,2,1,1,0,0,2,0,0,1,1,0',
    ),
  );
  for (const name of places.slice(1)) assert.ok(csv.includes(`"'${name}"`));
  assert.deepEqual(
    parse(csv),
    records.map((r) => ({ ...r, place: places[r.place] ?? null })),
  );
});

test("undated counts require a blank month and keep other details", () => {
  const undated = { ...yearOnly, year: null };
  assert.deepEqual(parse("Year,Total\n,123"), [undated]);
  assert.deepEqual(parse("Year,Month,Workplace,Boys\n,,East,6"), [
    { place: "East", year: null, month: null, girls: 0, boys: 6 },
  ]);
  assert.throws(() => parse("Year,Month,Total\n,June,5"), /Row 2/);
  assert.throws(() => parse("Total\n123"), /Row 1/);
  const data = { records: [undated], places: [] };
  const csv = format(data);
  assert.equal(csv, format({ ...data, workplaceTotals: [] }));
  assert.doesNotMatch(csv, /Workplace subtotal/);
  assert.deepEqual(parse(csv), [undated]);
});

test("workplace subtotals remain separate from additive counts in compact and mixed CSVs", () => {
  assert.deepEqual(parse("Workplace,Workplace subtotal\nEast,999999"), [
    { place: "East", subtotal: 999999 },
  ]);
  assert.deepEqual(
    parse("Year,Total,Workplace,Workplace subtotal\n2020,123,,\n,,West,42"),
    [yearOnly, { place: "West", subtotal: 42 }],
  );
  const places = ['=West, "A"', "East"];
  const records = [yearOnly, { ...yearOnly, year: null }];
  const workplaceTotals = [
    { place: 0, total: 42 },
    { place: 1, total: 37 },
  ];
  const csv = format({ places, records, workplaceTotals });
  const lines = csv.split("\r\n");
  assert.ok(lines[0].endsWith(",Workplace subtotal"));
  assert.ok(lines[1].endsWith(","));
  assert.ok(lines[3].startsWith('"\'=West, ""A"""'));
  assert.equal(lines[4], '"East"' + ",".repeat(21) + "37");
  assert.deepEqual(parse(csv), [
    ...records,
    { place: places[0], subtotal: 42 },
    { place: places[1], subtotal: 37 },
  ]);
});

test("reject invalid subtotals and rows mixing subtotals with other details", () => {
  for (const row of [
    ",2",
    "East,",
    "East,0",
    "East,-1",
    "East,2.4",
    "East,1000000",
  ])
    assert.throws(() => parse("Workplace,Workplace subtotal\n" + row), /Row 2/);
  for (const row of [
    "2019,,,,East,2",
    ",9,,,East,2",
    ",,0,,East,2",
    ",,,0,East,2",
  ])
    assert.throws(
      () =>
        parse(
          "Year,Total,Girls,Twin pairs,Workplace,Workplace subtotal\n" + row,
        ),
      /Row 2/,
    );
  assert.throws(() => parse("Year,Total,Workplace subtotal\n2019,8,"), /Row 1/);
  assert.throws(
    () => parse("Total,Workplace,Workplace subtotal\n8,East,"),
    /Row 1/,
  );
});

test("reject ambiguous, malformed, missing and inconsistent values with row numbers", () => {
  for (const text of ["", "Year,Total\n"])
    assert.throws(() => parse(text), /at least one row/);
  for (const header of [
    "Year",
    "Count",
    "Year,Total,Count",
    "Year,Total,Notes",
    "Year,Total,",
  ]) {
    assert.throws(() => parse(header + "\n2020,1"), /Row 1/);
  }
  const future = new Date().getFullYear() + 1;
  for (const row of [
    '2019,"9',
    '2019,"9"x',
    '2019,1"2',
    "2019",
    "2019,1,2",
    "1899,1",
    `${future},4`,
    "2019,0",
    "2019,",
    "2019,1.5",
    "2019,-1",
    "2019,1e2",
    "2019,1000000",
  ])
    assert.throws(() => parse("Year,Total\n2020,123\n" + row), /Row 3/);
  for (const month of ["0", "13", "1.5", "year"]) {
    assert.throws(() => parse(`Year,Total,Month\n2020,123,${month}`), /Row 2/);
  }
  assert.throws(
    () => parse("Year,Total,Workplace\n2020,1," + "x".repeat(51)),
    /Row 2/,
  );
  assert.throws(() => parse("Year,Total,Girls,Boys\n2020,4,3,2"), /Row 2/);
  assert.throws(() => parse("Year,Boys\n2020,10000"), /Row 2/);
  assert.throws(
    () => parse("Year,Girls,Twin pairs,Two girls\n2020,5,2,1"),
    /Row 2/,
  );
  assert.throws(
    () => parse("Year,Girls,Two girls,3 girls\n2020,4,1,1"),
    /Row 2/,
  );
});
