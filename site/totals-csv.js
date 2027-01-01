(() => {
  "use strict";

  // Keep the existing download format. Total includes any babies without a breakdown.
  const groups = [
    [
      "twins",
      "Twin pairs",
      { gg: "Two girls", gb: "Girl and boy", bb: "Two boys" },
    ],
    [
      "triplets",
      "Triplet sets",
      {
        ggg: "3 girls",
        ggb: "2 girls and 1 boy",
        gbb: "1 girl and 2 boys",
        bbb: "3 boys",
      },
    ],
    [
      "quads",
      "Quadruplet sets",
      {
        gggg: "4 girls",
        gggb: "3 girls and 1 boy",
        ggbb: "2 girls and 2 boys",
        gbbb: "1 girl and 3 boys",
        bbbb: "4 boys",
      },
    ],
  ];
  const columns = [
    "Workplace",
    "Year",
    "Month",
    "Girls",
    "Boys",
    "Total",
    ...groups.flatMap(([, label, types]) => [label, ...Object.values(types)]),
  ];
  const subtotalColumn = "Workplace subtotal";
  const withSubtotals = [...columns, subtotalColumn];
  const headers = new Map([
    ...withSubtotals.map((name) => [name.toLowerCase(), name]),
    ["location", "Workplace"],
    ["hospital", "Workplace"],
    ["place", "Workplace"],
    ["count", "Total"],
    ["babies", "Total"],
    ["deliveries", "Total"],
    ["total babies", "Total"],
    ["girl", "Girls"],
    ["boy", "Boys"],
  ]);

  function format({ records, places, workplaceTotals = [] }) {
    const layout = workplaceTotals.length ? withSubtotals : columns;
    function workplace(index) {
      let name = index === null ? "" : places[index];
      // Escape spreadsheet formulas reversibly, including names already prefixed with '.
      if (/^'*[=+@-]/.test(name)) name = "'" + name;
      return '"' + name.replaceAll('"', '""') + '"';
    }
    return [
      layout.join(","),
      ...records.map((r) => {
        const fields = [
          workplace(r.place),
          r.year,
          r.month,
          r.girls,
          r.boys,
          r.girls + r.boys + (r.unspecified || 0),
          ...groups.flatMap(([key, , types]) => {
            const counts = Object.keys(types).map(
              (type) => r[key]?.[type] || 0,
            );
            return [counts.reduce((a, b) => a + b), ...counts];
          }),
        ];
        if (workplaceTotals.length) fields.push("");
        return fields.join(",");
      }),
      // Lifetime subtotals describe babies already counted in the ordinary rows.
      ...workplaceTotals.map(({ place, total }) =>
        [workplace(place), ...Array(columns.length - 1).fill(""), total].join(
          ",",
        ),
      ),
    ].join("\r\n");
  }

  const months = Array.from({ length: 12 }, (_, month) =>
    new Date(2000, month, 1)
      .toLocaleString("en-US", { month: "long" })
      .toLowerCase(),
  );

  // No supported field permits a line break. Match one complete cell at a time.
  function split(line, fail) {
    const cell = /(?:[ \t]*"((?:[^"]|"")*)"[ \t]*|([^",]*)),/y;
    const input = line + ",";
    const values = [];
    while (cell.lastIndex < input.length) {
      const match = cell.exec(input);
      if (!match) fail("Check quotes and keep each entry on one line.");
      values.push((match[1]?.replaceAll('""', '"') ?? match[2]).trim());
    }
    return values;
  }

  function parse(text) {
    const today = new Date();
    const rows = [];
    let names, isExport;
    text
      .replace(/^\uFEFF/, "")
      .split(/\r\n?|\n/)
      .forEach((line, i) => {
        if (!line.trim()) return;
        function fail(message) {
          throw new Error(`Row ${i + 1} — ${message}`);
        }
        const cells = split(line, fail);
        if (!names) {
          names = cells.map((cell, index) => {
            const name = headers.get(cell.toLowerCase());
            if (!name)
              fail(
                `Unrecognized column ${index + 1}. Check its heading or remove it.`,
              );
            return name;
          });
          if (new Set(names).size !== names.length)
            fail("Use each column only once.");
          if (names.includes(subtotalColumn) && !names.includes("Workplace"))
            fail("Include Workplace when using Workplace subtotal.");
          const subtotalsOnly =
            names.length === 2 && names.includes(subtotalColumn);
          if (
            !subtotalsOnly &&
            (!names.includes("Year") ||
              !names.some((n) => ["Total", "Girls", "Boys"].includes(n)))
          )
            fail("Include Year and Total, or Year with Girls or Boys.");
          isExport =
            names.join(",") ===
            (names.includes(subtotalColumn) ? withSubtotals : columns).join(
              ",",
            );
          return;
        }
        if (cells.length !== names.length)
          fail(
            `Expected ${names.length} columns. Leave a blank cell for each missing detail.`,
          );
        const values = new Map(names.map((name, j) => [name, cells[j]]));
        function count(name, max = 9999) {
          const value = values.get(name);
          if (!value) return 0;
          if (!/^\d+$/.test(value) || +value > max)
            fail(`Use a whole number from 0 to ${max} for ${name}.`);
          return Number(value);
        }
        let place = values.get("Workplace") || null;
        if (place && isExport) place = place.replace(/^'(?='*[=+@-])/, "");
        if (place && (place.length > 50 || /[\u0000-\u001f\u007f]/.test(place)))
          fail(
            "Use a workplace nickname of up to 50 characters without control characters.",
          );
        if (values.get(subtotalColumn)) {
          if (!place) fail("Enter a workplace for this subtotal.");
          if (
            names.some(
              (name) =>
                name !== "Workplace" &&
                name !== subtotalColumn &&
                values.get(name),
            )
          )
            fail(
              "Use only Workplace and Workplace subtotal on a subtotal row.",
            );
          const subtotal = count(subtotalColumn, 999999);
          if (!subtotal) fail("Enter a positive workplace subtotal.");
          rows.push({ place, subtotal });
          return;
        }
        if (!values.has("Year")) fail("Enter a workplace subtotal.");
        const year = values.get("Year") ? Number(values.get("Year")) : null;
        if (
          year !== null &&
          (!/^\d{4}$/.test(values.get("Year")) ||
            year < 1900 ||
            year > today.getFullYear())
        )
          fail("Enter a year from 1900 through this year.");
        let month = null;
        if (values.get("Month")) {
          if (year === null) fail("Enter a year or leave Month blank.");
          const value = values.get("Month").toLowerCase();
          month = /^\d+$/.test(value)
            ? Number(value)
            : months.findIndex((m) => m === value || m.slice(0, 3) === value) +
              1;
          if (month < 1 || month > 12)
            fail("Use a month from 1 to 12 or leave it blank.");
          if (year === today.getFullYear() && month > today.getMonth() + 1)
            fail("Use this month or an earlier month.");
        }
        const girls = count("Girls"),
          boys = count("Boys");
        const total = values.get("Total")
          ? count("Total", girls + boys + 999999)
          : girls + boys;
        if (total < girls + boys)
          fail("Total must include all girls and boys.");
        if (!total) fail("Enter a positive total or counts for girls or boys.");
        const row = { place, year, month, girls, boys };
        if (total > girls + boys) row.unspecified = total - girls - boys;
        let groupedGirls = 0,
          groupedBoys = 0;
        for (const [key, label, types] of groups) {
          const sets = {};
          let sum = 0;
          for (const [type, name] of Object.entries(types)) {
            const n = count(name);
            sets[type] = n;
            sum += n;
            const g = type.lastIndexOf("g") + 1;
            groupedGirls += g * n;
            groupedBoys += (type.length - g) * n;
          }
          if (values.get(label) && count(label) !== sum)
            fail(`The breakdown for ${label} must add up to the set count.`);
          if (sum) row[key] = sets;
        }
        if (groupedGirls > girls || groupedBoys > boys)
          fail(
            "Include all babies from multiple births in the Girls and Boys counts.",
          );
        rows.push(row);
      });
    if (!rows.length)
      throw new Error(
        "Include column headings and at least one row of counts.",
      );
    return rows;
  }

  globalThis.TallyCSV = Object.freeze({ format, parse });
})();
