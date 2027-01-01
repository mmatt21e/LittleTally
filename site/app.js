"use strict";
const $ = (s) => document.querySelector(s);
const icons = {
  lock: "M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3",
  Badges:
    "M8 14 6 22l6-3 6 3-2-8M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM12 6v6M9 9h6",
  share: "M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2",
  multiples:
    "M11 9a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm10 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM1 20a6 6 0 0 1 11 0 6 6 0 0 1 11 0",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  down: "m6 9 6 6 6-6",
  right: "m9 6 6 6-6 6",
  expand: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  collapse: "M9 4v5H4m11-5v5h5M4 15h5v5m11-5h-5v5",
  close: "M6 6l12 12M6 18 18 6",
  add: "M5 12h14M12 5v14",
  undo: "m9 4-6 6 6 6M3 10h11q7 0 7 7v2",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  edit: "m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4",
  Tally: "M5 4v16M10 4v16M15 4v16M20 4v16M2 17 22 7",
  History: "M4 5v5h5M4 10a9 9 0 1 1 1 7M12 7v6l4 2",
  Workplaces: "M4 21V5q0-2 2-2h12q2 0 2 2v16M2 21h20M10 21v-6h4v6M12 6v6M9 9h6",
  check: "m5 12 5 5L20 6",
};
icons.settings =
  "M10 2h4l.6 2.4 2 .9 2.1-1.2 2.2 3.8-2 1.5.2 2.2 2.4 1-.9 4.1-2.6-.1-1.4 1.7.6 2.4-4 1.3-1.2-2h-2l-1.3 2-4-1.5.7-2.5L4 16.4l-2.4.1-.8-4.1 2.3-.9.3-2.2-2-1.5 2.3-3.7 2.2 1.2 2.4-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0";
const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const months = Array.from({ length: 12 }, (_, m) =>
  new Date(2000, m, 1).toLocaleString("en-US", { month: "long" }),
);
function current() {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}
let now = current();
const period = (year, month) =>
  year === null
    ? "Year unknown"
    : month === null
      ? year + " · Year only"
      : months[month - 1] + " " + year;
const workplace = (row) =>
  row.place === null
    ? data.workplaceTotals
      ? "Workplace not linked"
      : "No workplace"
    : data.places[row.place];
const preview = document.documentElement.hasAttribute("data-preview");
const portable = document.documentElement.hasAttribute("data-portable");
const demo =
  preview ||
  (location.protocol === "file:" && !portable) ||
  new URLSearchParams(location.search).has("demo");
const key = "little-tally.v1." + (demo ? "sample" : "counts");
const main = $("main"),
  dialog = $("dialog"),
  form = $("#form");
$("#settings").innerHTML = icon("settings");
$("#exit").innerHTML = icon("close");
$("#demo").hidden = !demo;
$("[data-action=close]").innerHTML = icon("close");
function initial() {
  const data = { active: 0, places: [], records: [] };
  if (demo) {
    data.places = ["Willow Creek Hospital", "St. Anne’s Medical Center"];
    for (let year = now.year - 2; year <= now.year; year++) {
      for (
        let month = 1;
        month <= (year === now.year ? now.month : 12);
        month++
      ) {
        for (let place = 0; place < 2; place++) {
          const n = year + month * 7 + place * 4;
          const latest =
            place === 0 && year === now.year && month === now.month;
          data.records.push({
            place,
            year,
            month,
            girls: latest ? 18 : 6 + (n % 8),
            boys: latest ? 16 : 5 + (n % 9),
            ...(latest ? { triplets: { ggg: 0, ggb: 1, gbb: 0, bbb: 0 } } : {}),
            ...(year === now.year - 1 && month === 6 && place === 0
              ? { quads: { gggg: 0, gggb: 0, ggbb: 1, gbbb: 0, bbbb: 0 } }
              : {}),
            ...(latest || n % 9 === 0
              ? { twins: { gg: 0, gb: 1, bb: 0 } }
              : {}),
          });
        }
      }
    }
  }
  return data;
}
let raw = null,
  data,
  temporary = false,
  blocked = false,
  view = "Tally",
  undo = [],
  timer;
let filters = { place: "all", year: now.year, month: 0 };
function fail(message) {
  const el = dialog.open ? $("#problem") : $("#error");
  el.hidden = false;
  el.textContent = message;
  el.scrollIntoView({ block: "nearest" });
}
function read() {
  try {
    raw = localStorage.getItem(key);
    data = raw === null ? initial() : JSON.parse(raw);
    if (!Array.isArray(data.places) || !Array.isArray(data.records))
      throw Error();
  } catch {
    data = initial();
    if (demo) {
      temporary = true;
      fail("Sample changes will last only until you close this preview.");
      return;
    }
    blocked = true;
    fail(
      "Could not open saved counts. Changes are disabled. Check browser storage and reopen the app.",
    );
  }
}
let backup;
function save(next, { notifyDrive = true, deletion = false } = {}) {
  if (temporary) {
    data = next;
    return true;
  }
  if (blocked) {
    fail("Storage unavailable. Changes have not been saved.");
    return false;
  }
  try {
    if (localStorage.getItem(key) !== raw) {
      fail("Counts changed in another window. Reopen the app before saving.");
      return false;
    }
    const value = JSON.stringify(next);
    localStorage.setItem(key, value);
    data = next;
    raw = value;
    $("#error").hidden = true;
    if (notifyDrive) backup?.changed(deletion);
    return true;
  } catch {
    fail("Could not save. Check available storage and try again.");
    return false;
  }
}
function toast(text = "") {
  clearTimeout(timer);
  $("#toast").textContent = text;
  $("#toast").dataset.short = text.split(" · ")[0];
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
function matches(r, f) {
  return (
    (f.place === "all" || r.place === f.place) &&
    (f.year === 0 || f.year === undefined || r.year === f.year) &&
    (f.month === undefined || f.month === 0 || r.month === f.month)
  );
}
// Missing details are part of a record's identity. Only filters use wildcards.
const sameRecord = (a, b) =>
  a.year === b.year && a.month === b.month && a.place === b.place;
// A set is a subset of the recorded babies, never an additional baby.
const groups = [
  {
    key: "twins",
    label: "Twins",
    unit: "twin pair",
    types: ["gg", "gb", "bb"],
  },
  {
    key: "triplets",
    label: "Triplets",
    unit: "triplet set",
    types: ["ggg", "ggb", "gbb", "bbb"],
  },
  {
    key: "quads",
    label: "Quadruplets",
    unit: "quadruplet set",
    types: ["gggg", "gggb", "ggbb", "gbbb", "bbbb"],
  },
];
const groupFor = (type) => groups.find((g) => g.types.includes(type));
function composition(type) {
  const girls = type.lastIndexOf("g") + 1,
    boys = type.length - girls;
  const label = [
    girls && girls + (girls === 1 ? " girl" : " girls"),
    boys && boys + (boys === 1 ? " boy" : " boys"),
  ]
    .filter(Boolean)
    .join(" + ");
  return { girls, boys, label };
}
const setsFrom = (read) =>
  Object.fromEntries(
    groups.map(({ key, types }) => [
      key,
      Object.fromEntries(types.map((t) => [t, read(t)])),
    ]),
  );
const sumSets = (obj) => Object.values(obj).reduce((sum, n) => sum + n, 0);
function totals(list) {
  let girls = 0,
    boys = 0,
    unspecified = 0;
  const sets = setsFrom(() => 0);
  for (const r of list) {
    girls += r.girls;
    boys += r.boys;
    unspecified += r.unspecified || 0;
    for (const { key, types } of groups)
      if (r[key]) for (const t of types) sets[key][t] += r[key][t];
  }
  const counts = groups.map((g) => sumSets(sets[g.key]));
  return {
    girls,
    boys,
    unspecified,
    total: girls + boys + unspecified,
    ...sets,
    counts,
    sets: sumSets(counts),
  };
}
function setLabel(c, compact = false) {
  const labels = groups.flatMap(({ unit }, i) =>
    c.counts[i]
      ? [c.counts[i] + " " + unit + (c.counts[i] === 1 ? "" : "s")]
      : [],
  );
  if (compact && labels.length > 1) return c.sets + " sets";
  return labels.join(" · ");
}
function recordsFor(f) {
  const rows = data.records.filter((r) => matches(r, f));
  // A workplace subtotal describes babies already in the unlinked entries.
  // Include it only when viewing a single workplace without a date filter.
  if (
    typeof f.place === "number" &&
    (f.year === undefined || f.year === 0) &&
    !f.month
  ) {
    const item = data.workplaceTotals?.find((r) => r.place === f.place);
    if (item)
      rows.push({
        year: null,
        month: null,
        place: f.place,
        girls: 0,
        boys: 0,
        unspecified: item.total,
        subtotal: true,
      });
  }
  return rows;
}
function writeCounts(scope, count, original = scope) {
  const { girls, boys, unspecified = 0 } = count;
  if (girls > 9999 || boys > 9999 || unspecified > 999999 || unspecified < 0) {
    fail(
      "Review the total and breakdown. Girls and boys must fit within the total.",
    );
    return false;
  }
  const row = { ...scope, girls, boys };
  if (unspecified) row.unspecified = unspecified;
  let minGirls = 0,
    minBoys = 0;
  for (const { key, types } of groups) {
    if (!sumSets(count[key])) continue;
    row[key] = count[key];
    for (const t of types) {
      const parts = composition(t);
      minGirls += parts.girls * count[key][t];
      minBoys += parts.boys * count[key][t];
    }
  }
  if (minGirls > girls || minBoys > boys) {
    fail(
      `These sets require at least ${minGirls} girls and ${minBoys} boys. Adjust the totals or the sets.`,
    );
    return false;
  }
  const records = data.records.filter((r) => !sameRecord(r, original));
  if (girls + boys + unspecified) {
    if (records.some((r) => sameRecord(r, scope))) {
      fail(
        "That period and workplace already have counts. Edit the existing entry in History.",
      );
      return false;
    }
    records.push(row);
  }
  const next = { ...data, records };
  if (LittleTallyStore.workplaceRemainder(next) < 0) {
    fail(
      "The workplace breakdown would exceed the counts without a linked workplace. Reduce the subtotal in History first.",
    );
    return false;
  }
  return save(next);
}
function breakdown({ girls, boys, unspecified }) {
  const parts = [];
  if (girls || !unspecified)
    parts.push(["", girls + (girls === 1 ? " girl" : " girls")]);
  if (boys || !unspecified)
    parts.push(["blue", boys + (boys === 1 ? " boy" : " boys")]);
  if (unspecified) parts.push(["unspecified", unspecified + " unspecified"]);
  return parts;
}
function countText(c) {
  return breakdown(c)
    .map(([, text]) => text)
    .join(" · ");
}
function splitCounts(c) {
  return `<span class="legend${c.unspecified ? " partial" : ""}">${breakdown(c)
    .map(([color, text]) => `<span><i class="dot ${color}"></i>${text}</span>`)
    .join("")}</span>`;
}
function summary(rows) {
  const c = totals(rows);
  const { girls, boys, unspecified, total } = c;
  return `<section class="summary box">
 <span class="row"><button class="link history-share" data-action="share" aria-label="Share filtered statistics" ${total ? "" : "disabled"}>${icon("share")}Share</button>${c.sets ? `<button class="link history-sets" data-action="sets">${setLabel(c, true)} ${icon("right")}</button>` : ""}<span class="sum">${total} total</span></span>
 <span class="bar" aria-hidden="true">${[girls, boys, unspecified].map((n) => `<span style="width:${total ? (100 * n) / total : 0}%"></span>`).join("")}</span>
 ${splitCounts(c)}</section>`;
}
function tallyRow(rows, action, label, scope) {
  const c = totals(rows);
  return `<button class="rollup" data-action="${action}" aria-label="${label}, ${scope}, ${c.total} total, ${countText(c)}">
 <span class="breakdown"><strong>${label}</strong><small>${scope}</small>${splitCounts(c)}</span>
 <span class="rollup-count">${c.total.toLocaleString("en-US")}</span>${icon("right")}</button>`;
}
function addPlace() {
  return `<button class="primary" data-action="new">${icon("add")}Add workplace</button>`;
}
function thisYear() {
  const all = data.records.some((r) => r.year === now.year && r.place === null);
  return { place: all ? "all" : data.active, year: now.year, month: 0 };
}
function tally() {
  if (!data.places.length) {
    const saved = data.records.length > 0;
    return `<section class="empty"><img src="./stork.svg" alt="">
      <h2>${saved ? "Your tally" : "Start your tally"}</h2>
      ${saved ? `<section class="summary box rollups">${tallyRow(data.records, "grand", "Grand total", "All years")}</section>` : ""}
      <p>Add a workplace to start counting or bring over totals from another app.</p>
      ${addPlace()}
      <button class="secondary" data-action="import">${icon("History")}Import totals</button>
      ${saved ? "" : `<button class="link" data-action="sample">Explore with sample counts ${icon("right")}</button>`}
      <p class="hint">${portable || preview || location.protocol === "file:" ? "Counts are saved locally." : 'Drive restore is in Settings. <a href="./web-privacy.html" target="_blank" rel="noopener">Privacy</a>'} Use workplace nicknames only.</p></section>`;
  }
  const place = data.active;
  const yearScope = thisYear();
  const count = totals(recordsFor({ place, ...now }));
  const card = (
    type,
  ) => `<button class="card ${type[0]}" data-action="${type}" aria-label="Add ${type}, ${count[type + "s"]} ${type}s">
 <img src="./${type}.svg" alt=""><span class="label">${type === "girl" ? "Girls" : "Boys"}</span>
 <span class="number">${count[type + "s"]}</span><span class="add">${icon("add")}Add ${type}</span></button>`;
  return `<button class="choice" data-action="choose">${icon("pin")}<span>${esc(data.places[place])}</span>${icon("down")}</button>
 <section class="hero"><div><p class="eyebrow">${period(now.year, now.month)}</p><h2 class="total" ${count.total >= 1000 ? "data-wide" : ""}>${count.total}</h2><p class="caption">${count.unspecified ? count.unspecified + " unspecified" : "Babies delivered"}</p></div><img src="./stork.svg" alt=""></section>
 <div class="cards">${card("girl")}${card("boy")}</div>
 <div class="actions"><button data-action="multiples">${icon("multiples")}Add multiples${count.sets ? ` (${count.sets})` : ""}</button><button data-action="edit">${icon("edit")}Edit</button><button data-action="undo" ${undo.length ? "" : "disabled"}>${icon("undo")}Undo</button></div>
 <section class="summary box rollups" aria-label="Delivery totals">
 ${tallyRow(recordsFor(yearScope), "year", "This year", yearScope.place === "all" ? "All workplaces" : "This workplace")}
 ${tallyRow(data.records, "grand", "Grand total", "All workplaces")}
 </section>`;
}
function options(values, selected) {
  return values
    .map(
      ([id, label]) =>
        `<option value="${id}" ${selected === id ? "selected" : ""}>${esc(label)}</option>`,
    )
    .join("");
}
const places = () => data.places.map((name, i) => [i, name]);
const monthList = () => months.map((name, i) => [i + 1, name]);
// Each page contains only complete rows. Preserve the current item when the
// browser toolbar, orientation or window size changes the space available.
function pages(rows) {
  return `<div class="pages"><div class="items">${rows}</div>
 <div class="pager" hidden>
 <button type="button" data-action="prev">‹ Previous</button>
 <small aria-live="polite"></small>
 <button type="button" data-action="next">Next ›</button>
 </div></div>`;
}
function fitPage(box, step = 0) {
  const items = box.querySelector(".items");
  const pager = box.querySelector(".pager");
  const all = Array.from(items.children);
  const height = parseFloat(
    getComputedStyle(box).getPropertyValue("--row-height"),
  );
  const needsPager = all.length * height > box.clientHeight;
  pager.hidden = !needsPager;
  const count = Math.max(
    1,
    Math.floor((box.clientHeight - pager.offsetHeight) / height),
  );
  const last = Math.max(0, Math.ceil(all.length / count) - 1);
  const anchor = Number(box.dataset.start || 0);
  const page = Math.min(last, Math.max(0, Math.floor(anchor / count) + step));
  const start = page * count;
  box.dataset.start = start;
  all.forEach(
    (row, index) => (row.hidden = index < start || index >= start + count),
  );
  pager.firstElementChild.disabled = page === 0;
  pager.lastElementChild.disabled = page === last;
  pager.querySelector("small").textContent =
    `${start + 1}–${Math.min(start + count, all.length)} of ${all.length}`;
  if (step && document.activeElement?.disabled)
    pager.querySelector("button:enabled")?.focus({ preventScroll: true });
}
const sizes = new ResizeObserver((entries) => {
  for (const { target } of entries) if (target.isConnected) fitPage(target);
});
function watchPages(parent) {
  const box = parent.querySelector(".pages");
  if (box) {
    box.style.setProperty(
      "--rows",
      box.querySelector(".items").childElementCount,
    );
    sizes.observe(box);
    fitPage(box);
  }
}
function stopPages(parent) {
  const box = parent.querySelector(".pages");
  if (box) sizes.unobserve(box);
}
dialog.addEventListener("close", () => stopPages(dialog));
function historyView() {
  const unassigned = data.records.some((r) => r.place === null);
  if (!unassigned && filters.place === null) filters.place = "all";
  const undated = data.records.some((r) => r.year === null);
  if (!undated && filters.year === null) filters.year = 0;
  const rows = recordsFor(filters).sort(
    (a, b) =>
      b.year - a.year || b.month - a.month || (a.place ?? -1) - (b.place ?? -1),
  );
  const years = Array.from(
    new Set([now.year, ...data.records.map((r) => r.year), filters.year]),
  )
    .filter(Boolean)
    .sort((a, b) => b - a);
  const available = [["all", "All workplaces"], ...places()];
  if (unassigned)
    available.push([
      null,
      data.workplaceTotals ? "Workplace not linked" : "No workplace",
    ]);
  const allocation = data.workplaceTotals?.find(
    (r) => r.place === filters.place,
  );
  const hidden = allocation && (filters.year !== 0 || filters.month);
  const message = hidden
    ? `${allocation.total} without a linked date. Choose All years and All months to see them.`
    : "No counts for these filters.";
  return `<div class="row"><h2>History</h2><button data-action="import" class="link">${icon("add")}Import totals</button></div>
 <div class="filters"><label>Workplace<select name="place">${options(available, filters.place)}</select></label>
 <div class="pair"><label>Year<select name="year">${options([[0, "All years"], ...years.map((y) => [y, y]), ...(undated ? [[null, "Year unknown"]] : [])], filters.year)}</select></label>
 <label>Month<select name="month">${options([[0, "All months"], ...monthList()], filters.month)}</select></label></div></div>
 ${summary(rows)}
 ${pages(
   rows
     .map((r) => {
       if (r.subtotal)
         return `<button class="entry" data-action="edit-subtotal" data-index="${r.place}"><span>Workplace subtotal<small>Year unknown</small><small>Included in grand total</small></span><strong>${r.unspecified}</strong>${icon("edit")}</button>`;
       const c = totals([r]);
       return `<button class="entry" data-action="record" data-index="${data.records.indexOf(r)}"><span>${period(r.year, r.month)}<small>${esc(workplace(r))}</small><small>${countText(c)}${c.sets ? " · " + setLabel(c, true) : ""}</small></span><strong>${c.total}</strong>${icon("edit")}</button>`;
     })
     .join("") || `<p class="entry hint">${message}</p>`,
 )}`;
}
function workplaces(choose = false) {
  return `<div class="locations">${pages(
    places()
      .map(([i, name]) => {
        const c = totals(recordsFor({ place: i }));
        return `<div class="row box"><button class="entry" data-action="select" data-index="${i}"><span>${esc(name)}<small>${c.unspecified === c.total && c.total ? "" : countText(c) + " · "}${c.total} total</small></span>${icon(i === data.active ? "check" : "right")}</button>
 ${choose ? "" : `<button class="round" data-action="rename" data-index="${i}" aria-label="Edit or delete ${esc(name)}">${icon("edit")}</button>`}</div>`;
      })
      .join(""),
  )}${addPlace()}</div>`;
}
function render(keepReward = false) {
  const focused = document.activeElement;
  const reward = keepReward && main.querySelector(".reward");
  stopPages(main);
  main.className = view.toLowerCase();
  main.innerHTML =
    view === "Tally"
      ? tally()
      : view === "History"
        ? historyView()
        : view === "Badges"
          ? milestones.gallery()
          : `<h2>Workplaces</h2><p class="hint">Tap a name to tally. Use the pencil to edit or delete.</p>${workplaces()}`;
  $("nav").innerHTML = ["Tally", "History", "Badges", "Workplaces"]
    .map(
      (name) =>
        `<button data-action="${name}" ${name === view ? 'aria-current="page"' : ""}><span>${icon(name)}</span>${name}</button>`,
    )
    .join("");
  if (reward) {
    // Keep the sticker through rapid taps without replaying its entrance.
    reward.classList.remove("celebrate");
    milestones.mountReward(reward);
  }
  watchPages(main);
  if (focused && !focused.isConnected) {
    const target = focused.name
      ? $('main select[name="' + focused.name + '"]')
      : focused.dataset.action
        ? $('[data-action="' + focused.dataset.action + '"]')
        : null;
    target?.focus({ preventScroll: true });
  }
}
function navigate(page) {
  dialog.close();
  view = page;
  toast();
  render();
  window.scrollTo(0, 0);
}
function setsSummary() {
  const c = totals(recordsFor(filters));
  modal(
    "Multiple births",
    `<p class="hint">Included in the ${c.total} babies matching your History filters.</p>${groups
      .map(
        ({ label, key, types }, i) =>
          `<section class="set-list"><div class="row"><h3>${label}</h3><strong>${c.counts[i]} ${c.counts[i] === 1 ? "set" : "sets"}</strong></div>${types
            .filter((t) => c[key][t])
            .map(
              (t) =>
                `<p class="row">${composition(t).label}<strong>${c[key][t]}</strong></p>`,
            )
            .join("")}</section>`,
      )
      .join("")}`,
  );
}
function multiplesMenu() {
  const scope = { place: data.active, ...now };
  const c = totals(recordsFor(scope));
  modal(
    "Add multiples",
    `<p class="hint set-at"><strong class="truncate">${esc(data.places[scope.place])}</strong> · ${period(scope.year, scope.month)}</p>
  <div class="tracks group-tabs">${groups.map(({ label }, i) => `<button type="button" data-group="${i}">${label}</button>`).join("")}</div>
  <p class="hint" role="status" id="set-hint"></p>
  <div class="set-options"></div>
  <p class="hint">Already counted? <button type="button" class="link" id="set-edit">Edit counts</button></p>`,
  );
  const tabs = dialog.querySelectorAll("[data-group]");
  function pick(index) {
    const { types } = groups[index];
    tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", i === index));
    $("#set-hint").textContent =
      `Add ${index + 2} babies. Undo removes all ${index + 2}.`;
    $(".set-options").innerHTML =
      types
        .map(
          (t) =>
            `<button type="button" class="secondary" data-set="${t}">${Array.from(t, (x) => `<i class="dot ${x === "b" ? "blue" : ""}"></i>`).join("")}${composition(t).label}${icon("add")}</button>`,
        )
        .join("") +
      `<p class="hint">${c.counts[index]} ${groups[index].unit}${c.counts[index] === 1 ? "" : "s"} this month</p>`;
  }
  tabs.forEach((tab, i) => (tab.onclick = () => pick(i)));
  $(".set-options").onclick = (e) => {
    const button = e.target.closest("[data-set]");
    if (button) adjust(button.dataset.set, scope, 1);
  };
  $("#set-edit").onclick = () => edit(scope);
  pick(0);
}
function adjust(type, scope, direction) {
  const count = totals(recordsFor(scope));
  const group = groupFor(type);
  // Only a successful, positive action on Tally can announce a new badge.
  const before = direction > 0 ? milestones.earned() : null;
  if (group) {
    const { girls, boys } = composition(type);
    count[group.key][type] += direction;
    count.girls += direction * girls;
    count.boys += direction * boys;
  } else count[type + "s"] += direction;
  if (!writeCounts(scope, count)) return;
  if (direction > 0) undo.push({ scope, type });
  else undo.pop();
  dialog.close();
  render(direction > 0);
  const note = `${direction > 0 ? "Added" : "Undid"} ${group ? type.length + " babies" : "1 " + type}`;
  const message = `${note} · ${data.places[scope.place]} · ${period(scope.year, scope.month)}`;
  if (before) milestones.counterAdded(before, message);
  else toast(message);
}
function modal(title, content, submit) {
  stopPages(dialog);
  $("#heading").textContent = title;
  $("#details").innerHTML = content;
  $("#problem").textContent = "";
  dialog.scrollTop = 0;
  form.onsubmit = (e) => {
    e.preventDefault();
    submit?.(Object.fromEntries(new FormData(form)));
  };
  if (!dialog.open) dialog.showModal();
  watchPages(dialog);
  dialog.querySelector("input,select")?.focus();
}
const buttons = (label) =>
  `<div class="pair"><button class="secondary" type="button" data-action="close">Cancel</button><button class="primary">${label}</button></div>`;
function placeForm(i) {
  const fresh = i === undefined;
  modal(
    fresh ? "Add workplace" : "Edit workplace",
    `<label>Workplace name<input name="place" placeholder="Hospital or nickname" maxlength="50" required value="${esc(data.places[i] || "")}"></label>
 <p class="hint">Use a workplace label only. Leave out patient information.</p>${buttons(fresh ? "Add" : "Save")}
 ${fresh ? "" : deletionControl("workplace")}`,
    ({ place }) => {
      const label = place.trim();
      if (!label) return fail("Enter a workplace name.");
      if (
        data.places.some(
          (s, j) => j !== i && s.toLowerCase() === label.toLowerCase(),
        )
      )
        return fail("This name is already in use.");
      const places = [...data.places];
      const index = fresh ? places.length : i;
      places[index] = label;
      if (save({ ...data, places, active: fresh ? index : data.active }))
        navigate(fresh ? "Tally" : view);
    },
  );
  if (!fresh) $("#delete-workplace").onclick = () => deleteWorkplace(i);
}
function past() {
  const selected = filters.place === "all" ? data.active : filters.place;
  modal(
    "Enter monthly counts",
    `<label>Workplace<select name="place">${options([...places(), [null, "No workplace"]], selected)}</select></label>
 <div class="pair"><label>Year<input type="number" inputmode="numeric" required name="year" min="1900" max="${now.year}" value="${filters.year || now.year}"></label>
 <label>Month<select name="month">${options(monthList(), filters.month || now.month)}</select></label></div>${buttons("Continue")}`,
    (v) => {
      const scope = {
        place: v.place === "null" ? null : +v.place,
        year: +v.year,
        month: +v.month,
      };
      if (scope.year === now.year && scope.month > now.month)
        return fail("Choose this month or an earlier month.");
      edit(scope, true);
    },
  );
}
function edit({ place, year, month }, fromPast = false) {
  const scope = { place, year, month };
  const c = totals(data.records.filter((r) => sameRecord(r, scope)));
  const partial = month === null || place === null || c.unspecified > 0;
  const field = (k, label) =>
    `<label>${label}<input type="number" inputmode="numeric" ${partial ? "" : "required"} min="0" max="9999" name="${k}" value="${c[k] ?? c[groupFor(k).key][k]}"></label>`;
  modal(
    "Edit counts",
    `${
      partial
        ? `
 <div class="pair"><label>Year<input type="number" inputmode="numeric" placeholder="Unknown" name="year" min="1900" max="${now.year}" value="${year ?? ""}"></label>
 <label>Month<select name="month">${options([[null, "No month"], ...monthList()], month)}</select></label></div>
 <label>Workplace<select name="place">${options([[null, "No workplace"], ...places()], place)}</select></label>
 <label>Total babies<input type="number" name="total" inputmode="numeric" min="0" max="1019997" value="${c.total || ""}" ${c.total ? "required" : ""}></label>
 <p class="hint">Include girls and boys in the total. Leave their counts at zero if unknown.</p>`
        : `<p><strong>${esc(workplace(scope))}</strong><br>${period(year, month)}</p>`
    }
 <div class="pair">${field("girls", "Girls")}${field("boys", "Boys")}</div>
 ${partial ? '<p id="remaining" class="hint" role="status"></p>' : ""}
 ${partial ? `<details class="extra-sets"><summary>Multiple births · ${c.sets}</summary>` : '<h3 class="divider">Multiple births</h3>'}
 <p class="hint">Include every baby in the totals above. If already counted, enter just the sets below.</p>
 <div class="set-editor">${groups.map(({ label, types }, i) => `<details ${i === 0 && !partial ? "open" : ""}><summary>${label} · <span>${c.counts[i]}</span></summary><div class="set-fields">${types.map((t) => field(t, composition(t).label)).join("")}</div></details>`).join("")}</div>
 ${partial ? "</details>" : ""}
 ${buttons("Save")}${c.total ? deletionControl("record") : ""}`,
    (v) => {
      const next = partial
        ? {
            place: v.place === "null" ? null : +v.place,
            year: +v.year || null,
            month: v.month === "null" ? null : +v.month,
          }
        : scope;
      if (next.year === null && next.month !== null)
        return fail("Enter a year for this month or choose No month.");
      if (next.year === now.year && next.month > now.month)
        return fail("Choose this month or an earlier month.");
      if (
        c.total &&
        !+v.girls &&
        !+v.boys &&
        !+v.total &&
        groups.every((g) => g.types.every((t) => !+v[t]))
      )
        return deleteRecord(scope, c);
      if (
        !writeCounts(
          next,
          {
            girls: +v.girls,
            boys: +v.boys,
            unspecified:
              partial && v.total !== "" ? +v.total - v.girls - v.boys : 0,
            ...setsFrom((t) => +v[t]),
          },
          scope,
        )
      )
        return;
      undo = undo.filter((t) => !sameRecord(t.scope, scope));
      if (fromPast || !sameRecord(scope, next))
        filters = {
          place: next.place ?? "all",
          year: next.year ?? 0,
          month: 0,
        };
      navigate(view);
      toast("Saved " + period(next.year, next.month));
    },
  );
  if (c.total) $("#delete-record").onclick = () => deleteRecord(scope, c);
  if (partial) {
    const { total, girls, boys } = form.elements;
    const update = () => {
      const remaining = +total.value - girls.value - boys.value;
      $("#problem").textContent = "";
      $("#remaining").textContent =
        total.value === ""
          ? "Enter a total or use the girls and boys counts."
          : remaining < 0
            ? "Girls and boys exceed the total."
            : remaining + " without a breakdown";
    };
    for (const field of [total, girls, boys]) field.oninput = update;
    update();
  }
  dialog.querySelectorAll(".set-editor details").forEach((box) => {
    box.oninput = () => {
      box.querySelector("span").textContent = Array.from(
        box.querySelectorAll("input"),
      ).reduce((sum, input) => sum + Number(input.value), 0);
      if (partial) {
        const sets = Array.from(
          dialog.querySelectorAll(".set-editor span"),
        ).reduce((sum, span) => sum + Number(span.textContent), 0);
        $(".extra-sets > summary").textContent = "Multiple births · " + sets;
      }
    };
  });
}
// Manifest fullscreen and the Fullscreen API have independent lifetimes.
// Only the API session can be ended with document.exitFullscreen().
const fullButton = $("#fullscreen");
const fullDisplay = matchMedia("(display-mode: fullscreen)");
function reflectDisplay() {
  const active = Boolean(document.fullscreenElement);
  fullButton.hidden =
    !active &&
    (fullDisplay.matches ||
      !document.fullscreenEnabled ||
      !document.documentElement.requestFullscreen);
  fullButton.title = active ? "Exit full screen" : "Enter full screen";
  fullButton.setAttribute("aria-label", fullButton.title);
  fullButton.innerHTML = icon(active ? "collapse" : "expand");
}
document.addEventListener("fullscreenchange", reflectDisplay);
fullDisplay.addEventListener("change", reflectDisplay);
reflectDisplay();

async function toggleDisplay() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else
      await document.documentElement.requestFullscreen({
        navigationUI: "hide",
      });
  } catch {
    modal(
      "Full screen unavailable",
      `<p>This browser could not switch display modes. You can keep using Little Tally here.</p><button type="button" class="primary" data-action="close">Continue</button>`,
    );
  }
  reflectDisplay();
}

function confirmExit() {
  const note = temporary
    ? "These temporary demo changes will be lost when the tab closes."
    : blocked
      ? "Storage is unavailable."
      : "Saved counts will stay on this device.";
  modal(
    "Close Little Tally?",
    `<p>${note}</p><div class="pair">
    <button type="button" class="secondary" data-action="close">Cancel</button>
    <button type="button" class="primary" data-action="quit">Close app</button></div>`,
  );
  dialog.querySelector(".secondary").focus();
}
function quit() {
  // Browsers may ignore close() for a manually opened tab. Keep saved
  // data untouched and restore browser controls if this page survives.
  if (window.top === window) window.close();
  if (window.closed) return;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  dialog.classList.add("paused");
  modal(
    "Little Tally paused",
    `<p>Close this tab in your browser, or use your phone’s app switcher to close Little Tally.</p>
  <button type="button" class="primary" data-action="close">Resume Little Tally</button>`,
  );
  dialog.querySelector(".primary").focus();
}
dialog.addEventListener("close", () => dialog.classList.remove("paused"));
let installPrompt;
window.addEventListener("appinstalled", () => {
  installPrompt = null;
});
window.addEventListener("beforeinstallprompt", (e) => {
  installPrompt = e;
});
let registration;
const running = document.documentElement.dataset;
const restartKey = "little-tally.restart";
async function releaseInfo(live) {
  if (!live && !navigator.serviceWorker?.controller) return null;
  const response = await fetch(
    live ? "./version.json?check=" + Date.now() : "./version.json",
    {
      cache: "no-store",
    },
  );
  if (!response.ok) throw Error("Release information unavailable");
  const info = await response.json();
  if (
    !/^\d+\.\d+\.\d+$/.test(info.version) ||
    !/^[0-9a-f]{16}$/.test(info.build)
  )
    throw Error("Invalid release information");
  return info;
}

function untilActive(worker) {
  if (!worker) throw Error("Update unavailable");
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => finish(false), 20000);
    function finish(ok) {
      clearTimeout(timeout);
      worker.removeEventListener("statechange", changed);
      if (ok) resolve();
      else reject(Error("Update not activated"));
    }
    function changed() {
      if (worker.state === "activated") finish(true);
      if (worker.state === "redundant") finish(false);
    }
    worker.addEventListener("statechange", changed);
    changed();
  });
}

async function timedCheck(promise) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(Error("Update check timed out")),
          15000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function checkForUpdates(button) {
  if (button.disabled) return;
  const status = $("#update-status"),
    available = $("#available-version"),
    restart = $("#restart-update");
  function ready(info) {
    available.textContent = info.version;
    restart.dataset.build = info.build;
    restart.hidden = false;
    status.textContent =
      "Update ready. Restart to use version " + info.version + ".";
  }
  button.disabled = true;
  restart.hidden = true;
  status.textContent = "Checking for updates…";
  available.textContent = "Checking…";
  let live;
  try {
    if (!navigator.onLine) throw Error("Offline");
    live = await timedCheck(releaseInfo(true));
    available.textContent = live.version;
    if (live.build === running.build) {
      status.textContent = "Little Tally is up to date.";
      return;
    }
    const reg = await timedCheck(registration);
    if (!reg) {
      status.textContent =
        "Automatic updates unavailable. Reopen Little Tally online.";
      return;
    }
    status.textContent = "Downloading version " + live.version + "…";
    let local = await timedCheck(releaseInfo(false));
    if (local?.build !== live.build) {
      await timedCheck(reg.update());
      await untilActive(reg.installing || reg.waiting || reg.active);
      local = await timedCheck(releaseInfo(false));
    }
    if (local?.build !== live.build) {
      status.textContent = "Update still publishing. Try again in a minute.";
      return;
    }
    ready(local);
  } catch {
    const cached = await timedCheck(releaseInfo(false)).catch(() => null);
    if (
      cached &&
      cached.build !== running.build &&
      (!live || cached.build === live.build)
    ) {
      ready(cached);
    } else {
      if (available.textContent === "Checking…")
        available.textContent = "Unknown";
      status.textContent = navigator.onLine
        ? "Couldn’t finish the update check. Try again."
        : "You’re offline. Connect to the internet and try again.";
    }
  } finally {
    button.disabled = false;
  }
}
function restartForUpdate(button) {
  if (backup?.busy()) {
    $("#update-status").textContent =
      "Google Drive is busy. Try again when it finishes.";
    return;
  }
  try {
    sessionStorage.setItem(restartKey, button.dataset.build);
  } catch {
    /* Reload still works without session storage. */
  }
  location.reload();
}

function settings(restarted = false) {
  const local = preview || portable || location.protocol === "file:";
  modal(
    demo ? "Demo settings" : "Settings",
    `
 <section class="updates">
 <div class="pair"><div>Running<strong id="running-version">${esc(running.version || "Development")}</strong></div>
 <div>Available<strong id="available-version">${local ? "Hosted app only" : "Checking…"}</strong></div></div>
 ${
   local
     ? ""
     : `<p class="hint" id="update-status" role="status"></p>
 <div class="update-buttons"><button type="button" class="secondary" data-action="updates" aria-describedby="update-status">Check for updates</button>
 <button type="button" class="primary" data-action="restart-update" id="restart-update" hidden>Restart to update</button></div>`
 }
 </section>
 ${!local && installPrompt ? '<button type="button" class="primary" data-action="install">Install Little Tally</button>' : ""}
 ${demo ? `<p>Sample counts are separate from your personal tally.</p>${local && !portable ? '<p class="hint">This is the interactive mockup. Open the hosted app for installation and personal use.</p>' : '<button type="button" class="primary" data-action="real">Open my tally</button>'}` : '<button type="button" class="secondary" data-action="sample">Explore demo</button>'}
 <h3 class="divider">Storage</h3><p class="hint">Counts are saved on this device. Clearing site data can erase them.</p>
 ${backup?.section() || ""}
 ${portable ? '<p class="hint">This copy runs from a file. Export regularly. Moving or renaming the file can make saved counts inaccessible. Installation and automatic updates require the hosted app.</p>' : ""}
 <button class="secondary" type="button" data-action="import">Import totals</button>
 ${data.records.length ? '<button class="secondary" type="button" data-action="export">Download counts (CSV)</button>' : ""}
 `,
  );
  if (!local) {
    if (restarted) {
      $("#available-version").textContent = running.version;
      $("#update-status").textContent =
        "Updated to version " + running.version + ".";
    } else checkForUpdates($('[data-action="updates"]'));
  }
}
function download() {
  const csv = TallyCSV.format(data);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "little-tally" + (demo ? "-demo" : "") + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
main.addEventListener("change", (e) => {
  if (e.target.id === "collection") return milestones.category(+e.target.value);
  if (e.target.matches("select")) {
    const value = e.target.value;
    filters[e.target.name] =
      value === "all" ? "all" : value === "null" ? null : +value;
    if (filters.year === null && filters.month) {
      if (e.target.name === "month") filters.year = 0;
      else filters.month = 0;
    }
    render();
  }
});
function rollover() {
  const date = current();
  if (date.year !== now.year || date.month !== now.month) {
    now = date;
    render();
  }
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("button[data-action]");
  if (!el) return;
  const a = el.dataset.action,
    i = Number(el.dataset.index);
  rollover();
  switch (a) {
    case "prev":
    case "next":
      return fitPage(el.closest(".pages"), a === "next" ? 1 : -1);
    case "Tally":
    case "Badges":
    case "Workplaces":
    case "History":
      return navigate(a);
    case "girl":
    case "boy":
      return adjust(a, { place: data.active, ...now }, 1);
    case "multiples":
      return multiplesMenu();
    case "sets":
      return setsSummary();
    case "undo": {
      const last = undo.at(-1);
      if (last) adjust(last.type, last.scope, -1);
      return;
    }
    case "share":
      return milestones.stats(view === "History" ? filters : null);
    case "category":
      return milestones.category(i);
    case "medal":
      return milestones.medal(i);
    case "grand":
      filters = { place: "all", year: 0, month: 0 };
      return navigate("History");
    case "year":
      filters = thisYear();
      return navigate("History");
    case "choose":
      return modal("Count at", workplaces(true));
    case "select":
      if (save({ ...data, active: i })) navigate("Tally");
      return;
    case "new":
      return placeForm();
    case "rename":
      return placeForm(i);
    case "import":
      return importTotals();
    case "past":
      return past();
    case "edit":
      return edit({ place: data.active, ...now });
    case "edit-subtotal":
      return editSubtotal(i);
    case "record":
      return edit(data.records[i]);
    case "close":
      return dialog.close();
    case "fullscreen":
      return toggleDisplay();
    case "exit":
      return confirmExit();
    case "quit":
      return quit();
    case "settings":
      return settings();
    case "updates":
      return checkForUpdates(el);
    case "restart-update":
      return restartForUpdate(el);
    case "sample":
      location.search = "?demo";
      return;
    case "real":
      location.search = "";
      return;
    case "export":
      return download();
    case "install":
      installPrompt
        ?.prompt()
        .catch(() =>
          modal(
            "Install Little Tally",
            "<p>Use Install app or Add to Home Screen in your browser menu.</p>",
          ),
        );
      installPrompt = null;
      dialog.close();
      return;
  }
});
window.addEventListener("storage", (e) => {
  if ((e.key === key || !e.key) && !dialog.open) {
    const selected = data.places[filters.place];
    read();
    if (selected !== data.places[filters.place]) filters.place = "all";
    undo = [];
    render();
  }
});
read();
if (data.records.length && !data.records.some((r) => r.year === now.year))
  filters.year = 0;
render();
if (
  !demo &&
  !portable &&
  !preview &&
  location.protocol !== "file:" &&
  window.LittleTallyBackup
) {
  backup = window.LittleTallyBackup.start({
    settings,
    note: fail,
    getData() {
      if (blocked || temporary || localStorage.getItem(key) !== raw) {
        throw Object.assign(
          new Error("Reopen Little Tally to check the latest saved counts."),
          { status: "local" },
        );
      }
      return data;
    },
    replace(next) {
      if (!save(next, { notifyDrive: false })) return false;
      undo = [];
      filters = { place: "all", year: now.year, month: 0 };
      navigate("Tally");
      toast("Restored tally");
      return true;
    },
  });
}
document.addEventListener("visibilitychange", rollover);
setInterval(rollover, 30000);
if (
  !preview &&
  !portable &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
) {
  registration = navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      const check = () => reg.update().catch(() => {});
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) check();
      });
      return reg;
    })
    .catch(() => {
      fail("Offline mode is unavailable. Reopen online to retry.");
    });
  try {
    const expected = sessionStorage.getItem(restartKey);
    if (expected) {
      sessionStorage.removeItem(restartKey);
      settings(expected === running.build);
    }
  } catch {
    /* Session storage may be disabled. */
  }
}
