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
  const scopeKey = ({ place, year, month }) =>
    JSON.stringify([place, year, month]);

  const groups = [
    { name: "twins", since: 2, keys: ["gg", "gb", "bb"] },
    { name: "triplets", since: 3, keys: ["ggg", "ggb", "gbb", "bbb"] },
    { name: "quads", since: 3, keys: ["gggg", "gggb", "ggbb", "gbbb", "bbbb"] },
  ];

  // All-time workplace subtotals describe babies already in unlinked records.
  // A negative remainder lets the editor detect changes that would overassign them.
  function workplaceRemainder({ records, workplaceTotals = [] }) {
    let remaining = 0;
    for (const row of records) {
      if (row.place === null)
        remaining += row.girls + row.boys + (row.unspecified ?? 0);
    }
    for (const row of workplaceTotals) remaining -= row.total;
    return remaining;
  }

  function validate(data, version = 4) {
    const hasTotals =
      version >= 4 && Object.hasOwn(data ?? {}, "workplaceTotals");
    fields(data, [
      "active",
      "places",
      "records",
      ...(hasTotals ? ["workplaceTotals"] : []),
    ]);
    const { active } = data;
    requireValid(Array.isArray(data.places) && Array.isArray(data.records));
    requireValid(integer(active, 0, Math.max(0, data.places.length - 1)));

    // Active and known workplaces refer to this exact array order.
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
    const scopes = new Set();
    const keys = ["place", "year", "month", "girls", "boys"];
    for (const row of data.records) {
      requireValid(row != null);
      const present = groups.filter(
        ({ name, since }) => version >= since && Object.hasOwn(row, name),
      );
      const hasUnspecified = version >= 4 && Object.hasOwn(row, "unspecified");
      fields(row, [
        ...keys,
        ...(hasUnspecified ? ["unspecified"] : []),
        ...present.map(({ name }) => name),
      ]);
      const { place, year, month, girls, boys } = row;
      const unspecified = hasUnspecified ? row.unspecified : 0;
      requireValid(
        ((version >= 4 && place === null) ||
          integer(place, 0, places.length - 1)) &&
          ((version >= 4 && year === null && month === null) ||
            integer(year, 1900, currentYear)) &&
          ((version >= 4 && month === null) ||
            integer(
              month,
              1,
              year === currentYear ? today.getMonth() + 1 : 12,
            )) &&
          integer(girls, 0, 9999) &&
          integer(boys, 0, 9999) &&
          (!hasUnspecified || integer(unspecified, 1, 999999)) &&
          girls + boys + unspecified > 0,
      );
      const key = scopeKey(row);
      requireValid(!scopes.has(key));
      scopes.add(key);
      const record = { place, year, month, girls, boys };
      if (unspecified) record.unspecified = unspecified;
      // Sets describe babies already counted in the known breakdown.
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
    const snapshot = { active, places, records };
    if (hasTotals) {
      requireValid(Array.isArray(data.workplaceTotals));
      const seen = new Set();
      const workplaceTotals = [];
      for (const row of data.workplaceTotals) {
        fields(row, ["place", "total"]);
        const { place, total } = row;
        requireValid(
          integer(place, 0, places.length - 1) &&
            !seen.has(place) &&
            integer(total, 1, 999999),
        );
        seen.add(place);
        workplaceTotals.push({ place, total });
      }
      if (workplaceTotals.length) {
        snapshot.workplaceTotals = workplaceTotals;
        requireValid(workplaceRemainder(snapshot) >= 0);
      }
    }
    return snapshot;
  }

  // Removing a workplace can bring two previously distinct entries together.
  // Both rows belong to a validated copy, so a failed merge leaves the caller intact.
  function combine(target, row) {
    target.girls += row.girls;
    target.boys += row.boys;
    if (row.unspecified)
      target.unspecified = (target.unspecified ?? 0) + row.unspecified;
    if (
      target.girls > 9999 ||
      target.boys > 9999 ||
      target.unspecified > 999999
    )
      throw new Error(
        "Combining these counts would exceed the limit for one entry. Review the overlapping entries in History before removing the workplace.",
      );
    for (const { name, keys } of groups) {
      if (!row[name]) continue;
      if (!target[name]) target[name] = row[name];
      else for (const key of keys) target[name][key] += row[name][key];
    }
  }

  function withoutWorkplace(data, place, keepRecords) {
    const next = validate(data);
    requireValid(
      integer(place, 0, next.places.length - 1) &&
        typeof keepRecords === "boolean",
    );
    next.places.splice(place, 1);
    const remap = (index) => (index > place ? index - 1 : index);
    next.active = Math.min(
      remap(next.active),
      Math.max(0, next.places.length - 1),
    );
    if (next.workplaceTotals)
      next.workplaceTotals = next.workplaceTotals
        .filter((item) => item.place !== place)
        .map((item) => ({ place: remap(item.place), total: item.total }));

    const records = new Map();
    for (const row of next.records) {
      if (row.place === place) {
        if (!keepRecords) continue;
        row.place = null;
      } else if (row.place !== null) row.place = remap(row.place);
      const key = scopeKey(row);
      if (records.has(key)) combine(records.get(key), row);
      else records.set(key, row);
    }
    next.records = [...records.values()];
    return validate(next);
  }

  function withoutRecord(data, scope, reductions = []) {
    const next = validate(data);
    fields(scope, ["place", "year", "month"]);
    requireValid(Array.isArray(reductions));
    const index = next.records.findIndex(
      (row) =>
        row.place === scope.place &&
        row.year === scope.year &&
        row.month === scope.month,
    );
    if (index < 0)
      throw new Error(
        "This entry could not be found. Reopen History and try again.",
      );
    next.records.splice(index, 1);

    // Unlinked entries share one pool. Only the user knows which workplace
    // subtotals to reduce when that pool becomes too small.
    const shortfall = Math.max(0, -workplaceRemainder(next));
    const available = new Map(
      next.workplaceTotals?.map((item) => [item.place, item]),
    );
    let reduced = 0;
    for (const reduction of reductions) {
      fields(reduction, ["place", "total"]);
      const { place, total } = reduction;
      const item = available.get(place);
      if (!item || !integer(total, 1, item.total))
        throw new Error(
          "Check the amount to subtract from each workplace subtotal.",
        );
      available.delete(place);
      item.total -= total;
      reduced += total;
    }
    if (reduced !== shortfall)
      throw new Error(
        `Reduce workplace subtotals by exactly ${shortfall} to delete this entry.`,
      );
    if (next.workplaceTotals)
      next.workplaceTotals = next.workplaceTotals.filter(
        (item) => item.total > 0,
      );
    return validate(next);
  }

  // Use the earliest format that can represent the normalized snapshot.
  function versionFor(data) {
    if (
      data.workplaceTotals ||
      data.records.some(
        (row) => row.place === null || row.month === null || row.unspecified,
      )
    )
      return 4;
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
    requireValid(integer(file.version, 1, 4));
    const data = validate(file.data, file.version);
    requireValid(file.version === versionFor(data));
    return { version: file.version, data };
  }

  function comparable(data) {
    // Order unknown workplaces separately from workplace index zero.
    data.records.sort(
      (a, b) =>
        (a.place ?? -1) - (b.place ?? -1) ||
        (a.year ?? 0) - (b.year ?? 0) ||
        (a.month ?? 0) - (b.month ?? 0),
    );
    data.workplaceTotals?.sort((a, b) => a.place - b.place);
    return JSON.stringify(data);
  }

  function hasData(data) {
    return data.places.length > 0 || data.records.length > 0;
  }

  function chooseBackup({ local, remote, base, confirmedEmpty = false }) {
    const here = validate(local);
    if (remote === null) return hasData(here) ? "upload" : "empty";
    if (comparable(here) === comparable(validate(remote))) return "same";
    // Only an acknowledged remote revision may be superseded automatically.
    return (hasData(here) || confirmedEmpty === true) && base === true
      ? "upload"
      : "conflict";
  }

  globalThis.LittleTallyStore = Object.freeze({
    validate,
    workplaceRemainder,
    withoutWorkplace,
    withoutRecord,
    encode,
    decode,
    hasData,
    chooseBackup,
  });
})();
