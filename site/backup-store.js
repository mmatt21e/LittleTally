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

  function validate(data) {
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
    for (const row of data.records) {
      fields(row, ["place", "year", "month", "girls", "boys"]);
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
      records.push({ place, year, month, girls, boys });
    }
    return { active, places, records };
  }

  function encode(data) {
    const text = JSON.stringify({ version: 1, data: validate(data) });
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
    requireValid(file.version === 1);
    return { version: 1, data: validate(file.data) };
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
