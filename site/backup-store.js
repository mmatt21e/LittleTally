(() => {
  "use strict";

  const maxBytes = 1024 * 1024;
  function requireValid(condition) {
    if (!condition) throw new Error("Invalid Little Tally backup.");
  }
  function checkSize(text) {
    if (
      text.length > maxBytes ||
      new TextEncoder().encode(text).length > maxBytes
    )
      throw new Error("Little Tally backups are limited to 1 MiB.");
  }
  function fields(value, keys) {
    requireValid(
      value !== null &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.keys(value).length === keys.length &&
        keys.every((key) => Object.hasOwn(value, key)),
    );
  }
  const integer = (value, min, max) =>
    Number.isInteger(value) && value >= min && value <= max;

  const groups = [
    { name: "twins", since: 2, keys: ["gg", "gb", "bb"] },
    { name: "triplets", since: 3, keys: ["ggg", "ggb", "gbb", "bbb"] },
    { name: "quads", since: 3, keys: ["gggg", "gggb", "ggbb", "gbbb", "bbbb"] },
  ];

  function validate(data, version = 3) {
    fields(data, ["active", "places", "records"]);
    const { active } = data;
    requireValid(Array.isArray(data.places) && Array.isArray(data.records));
    requireValid(integer(active, 0, Math.max(0, data.places.length - 1)));

    // Both active and each record's place refer to this exact array order.
    const places = [];
    const names = new Set();
    for (const name of data.places) {
      requireValid(
        typeof name === "string" &&
          name.length > 0 &&
          name.length <= 50 &&
          name === name.trim() &&
          !/[\u0000-\u001f\u007f]/.test(name),
      );
      const key = name.toLowerCase();
      requireValid(!names.has(key));
      names.add(key);
      places.push(name);
    }

    const today = new Date();
    const currentYear = today.getFullYear();
    const records = [];
    const months = new Set();
    const keys = ["place", "year", "month", "girls", "boys"];
    for (const row of data.records) {
      requireValid(row != null);
      const present = groups.filter(
        ({ name, since }) => version >= since && Object.hasOwn(row, name),
      );
      fields(row, [...keys, ...present.map(({ name }) => name)]);
      const { place, year, month, girls, boys } = row;
      requireValid(
        integer(place, 0, places.length - 1) &&
          integer(year, 1900, currentYear) &&
          integer(month, 1, year === currentYear ? today.getMonth() + 1 : 12) &&
          integer(girls, 0, 9999) &&
          integer(boys, 0, 9999) &&
          girls + boys > 0,
      );
      const key = [place, year, month].join("/");
      requireValid(!months.has(key));
      months.add(key);
      const record = { place, year, month, girls, boys };
      // All sets describe babies already counted in the same monthly totals.
      let groupedGirls = 0,
        groupedBoys = 0;
      for (const { name, keys } of present) {
        fields(row[name], keys);
        const counts = {};
        let sets = 0;
        for (const key of keys) {
          const count = row[name][key];
          requireValid(integer(count, 0, 9999));
          counts[key] = count;
          sets += count;
          const girlsPerSet = key.replaceAll("b", "").length;
          groupedGirls += girlsPerSet * count;
          groupedBoys += (key.length - girlsPerSet) * count;
        }
        if (sets) record[name] = counts;
      }
      requireValid(groupedGirls <= girls && groupedBoys <= boys);
      records.push(record);
    }
    return { active, places, records };
  }

  // Use the earliest format that can represent the normalized snapshot.
  function versionFor(data) {
    if (data.records.some((row) => row.triplets || row.quads)) return 3;
    return data.records.some((row) => row.twins) ? 2 : 1;
  }

  function encode(data) {
    const snapshot = validate(data);
    const text = JSON.stringify({
      version: versionFor(snapshot),
      data: snapshot,
    });
    checkSize(text);
    return text;
  }

  function decode(text) {
    requireValid(typeof text === "string");
    checkSize(text);
    let file;
    try {
      file = JSON.parse(text);
    } catch {
      // Parser errors may contain private file contents.
      throw new Error("Cannot read this Little Tally backup.");
    }
    fields(file, ["version", "data"]);
    requireValid(integer(file.version, 1, 3));
    const data = validate(file.data, file.version);
    requireValid(file.version === versionFor(data));
    return { version: file.version, data };
  }

  function comparable(data) {
    // Editing a month moves it to the end. Sort only the validated copy.
    data.records.sort(
      (a, b) => a.place - b.place || a.year - b.year || a.month - b.month,
    );
    return JSON.stringify(data);
  }

  function chooseBackup({ local, remote, base }) {
    const here = validate(local);
    if (remote === null) return here.places.length ? "upload" : "empty";
    if (comparable(here) === comparable(validate(remote))) return "same";
    // Only an acknowledged remote revision may be superseded automatically.
    return here.places.length && base === true ? "upload" : "conflict";
  }

  globalThis.LittleTallyStore = Object.freeze({
    validate,
    encode,
    decode,
    chooseBackup,
  });
})();
