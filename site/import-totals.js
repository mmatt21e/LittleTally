"use strict";

// Both import paths stage names and counts in memory. A single save commits
// the new workplaces and records after review, preserving the active index.
function planImport(rows, lifetime = null) {
  const places = [...data.places];
  const names = new Map(places.map((name, i) => [name.toLowerCase(), i]));
  const scope = (r) => JSON.stringify([r.year, r.month, r.place]);
  const saved = LittleTallyStore.validate(data).records;
  const workplaceTotals = [...(data.workplaceTotals || [])];
  const subtotals = [];
  const existing = new Map(saved.map((r) => [scope(r), r]));
  const seen = new Set();
  const incoming = [];
  rows.forEach((row, index) => {
    let place = null;
    if (row.place !== null) {
      const key = row.place.toLowerCase();
      if (!names.has(key)) {
        names.set(key, places.length);
        places.push(row.place);
      }
      place = names.get(key);
    }
    if (row.subtotal !== undefined) {
      const key = "workplace-" + place;
      if (seen.has(key))
        throw Error("Enter just one workplace subtotal for " + row.place + ".");
      seen.add(key);
      const prior = workplaceTotals.find((item) => item.place === place);
      if (prior && prior.total !== row.subtotal)
        throw Error(
          row.place +
            " already has a different subtotal. Choose that workplace and All years in History to edit it.",
        );
      if (!prior) {
        const item = { place, total: row.subtotal };
        subtotals.push(item);
        workplaceTotals.push(item);
      }
      return;
    }
    const record = { ...row, place };
    const key = scope(record);
    if (seen.has(key))
      throw Error(
        `Entry ${index + 1} repeats ${period(row.year, row.month)} at ${row.place ?? "no workplace"}. Use one total for each period and workplace.`,
      );
    seen.add(key);
    incoming.push(record);
  });
  const normalized = LittleTallyStore.validate({
    active: data.active,
    places,
    records: incoming,
  });
  const additions = normalized.records.filter((row) => {
    const prior = existing.get(scope(row));
    if (!prior) return true;
    if (JSON.stringify(row) === JSON.stringify(prior)) return false;
    throw Error(
      `${period(row.year, row.month)} · ${places[row.place] ?? "No workplace"} already has ${totals([prior]).total} saved with different counts. Edit it in History or remove that entry from this import.`,
    );
  });
  const skipped = rows.length - additions.length - subtotals.length;
  if (lifetime !== null) {
    const counted = totals(saved).total + totals(additions).total;
    const difference = lifetime - counted;
    if (difference < 0)
      throw Error(
        "The lifetime total is below the " +
          counted +
          " babies already covered by saved and new entries.",
      );
    if (difference) {
      const balance = {
        place: null,
        year: null,
        month: null,
        girls: 0,
        boys: 0,
        unspecified: difference,
      };
      if (existing.has(scope(balance)) || seen.has(scope(balance)))
        throw Error(
          "There is already an entry without a year or workplace. Edit that total instead of adding another balance.",
        );
      additions.push(balance);
    }
  }
  if (!additions.length && !subtotals.length)
    throw Error("These totals are already in History. Nothing was added.");
  const next = { ...data, places, records: [...data.records, ...additions] };
  if (workplaceTotals.length) next.workplaceTotals = workplaceTotals;
  const remainder = LittleTallyStore.workplaceRemainder(next);
  if (remainder < 0)
    throw Error(
      `Workplace subtotals exceed the available counts by ${-remainder}. Include only babies who don’t already have a workplace on their entry.`,
    );
  // Check the same size and validity requirements used by Drive backups.
  LittleTallyStore.encode(next);

  // A known month at one workplace is disjoint from another known month
  // or workplace. Missing details can make totals for the same year overlap.
  const years = new Map();
  for (const row of [...saved, ...additions]) {
    if (!years.has(row.year))
      years.set(row.year, { saved: 0, added: 0, rows: [] });
    const y = years.get(row.year);
    const added = !existing.has(scope(row));
    if (added && !y.overlap)
      y.overlap = y.rows.some(
        (r) =>
          (r.month === null || row.month === null || r.month === row.month) &&
          (r.place === null || row.place === null || r.place === row.place),
      );
    y[added ? "added" : "saved"] +=
      row.girls + row.boys + (row.unspecified || 0);
    y.rows.push(row);
  }
  const undated = years.get(null);
  // Undated additions could overlap any previously saved year. Show the
  // reconciliation once, independently of collisions within individual years.
  const checkDates =
    undated &&
    ((undated.added && saved.length) ||
      (undated.saved && additions.length) ||
      (undated.added &&
        years.size > 1 &&
        lifetime === null &&
        (!subtotals.length || remainder !== 0)));
  return {
    next,
    additions,
    skipped,
    subtotals,
    checkDates,
    overlaps: [...years].filter(([, y]) => y.overlap),
  };
}

function importTotals() {
  modal(
    "Import totals",
    `
    <div id="import-input">
      <div class="tracks pair" role="group" aria-label="Import method">
        <button type="button" id="manual-tab" aria-pressed="true">Enter manually</button>
        <button type="button" id="file-tab" aria-pressed="false">CSV file</button>
      </div>
      <fieldset id="manual-input">
        <p class="hint">Enter a year and a total. Include only babies you haven’t counted here.</p>
        <datalist id="workplace-list">${data.places.map((name) => `<option value="${esc(name)}"></option>`).join("")}</datalist>
        <div id="import-rows"></div>
        <button class="link" id="add-year" type="button">${icon("add")}Add another year</button>
        <details class="import-extra">
          <summary>Lifetime total &amp; workplaces</summary>
          <label>Lifetime total (optional)<input type="number" name="lifetime" inputmode="numeric" min="1" max="999999" placeholder="All babies so far"></label>
          <p class="hint">Include the years above and any counts already saved. Only the difference goes under Year unknown.</p>
          <strong>Workplace breakdown</strong>
          <p class="hint">These babies are already counted. Use subtotals when you can’t link workplaces to specific years.</p>
          <div id="subtotal-rows"></div>
          <button type="button" id="add-subtotal" class="link">${icon("add")}Add workplace subtotal</button>
        </details>
      </fieldset>
      <fieldset id="file-input" disabled hidden>
        <p class="hint">Choose a Little Tally export or a CSV with headings and one total per row.</p>
        <div class="csv-example"><div><strong>Year,Total</strong><br>${now.year - 2},85<br>${now.year - 1},112</div>
          <a href="data:text/csv;charset=utf-8,Year%2CTotal%0D%0A" download="little-tally-template.csv">Download template</a></div>
        <p class="hint">Optional columns include Month, Workplace, Girls and Boys. Leave unknown details blank. Use workplace nicknames only.</p>
        <details class="csv-help"><summary>Have overlapping workplace totals?</summary><p class="hint">For babies already counted in the yearly rows, use separate rows with only Workplace and Workplace subtotal. These amounts won’t increase the grand total.</p></details>
        <label>CSV file<input type="file" accept=".csv,text/csv" required></label>
        <p class="hint">Up to 1 MiB. Your file is read on this device.</p>
      </fieldset>
      <button class="primary" id="review-totals">Review totals</button>
      <button type="button" class="link" data-action="past">Enter monthly counts and sets ${icon("right")}</button>
    </div>
    <fieldset hidden disabled id="import-review"></fieldset>`,
    submit,
  );
  const inputs = $("#import-input"),
    manual = $("#manual-input"),
    csv = $("#file-input"),
    rows = $("#import-rows"),
    review = $("#import-review"),
    file = csv.querySelector("input"),
    reviewButton = $("#review-totals");
  let plan;
  inputs.oninput = () => {
    $("#problem").textContent = "";
  };
  function switchMethod(useCSV) {
    manual.hidden = manual.disabled = useCSV;
    csv.hidden = csv.disabled = !useCSV;
    $("#manual-tab").setAttribute("aria-pressed", !useCSV);
    $("#file-tab").setAttribute("aria-pressed", useCSV);
    $("#problem").textContent = "";
  }
  $("#manual-tab").onclick = () => switchMethod(false);
  $("#file-tab").onclick = () => switchMethod(true);
  function addRow() {
    const last = rows.lastElementChild?.querySelector("[name=year]");
    const year = last
      ? +last.value - 1
      : filters.year && filters.year < now.year
        ? filters.year
        : now.year - 1;
    const box = document.createElement("fieldset");
    box.className = "import-row";
    box.innerHTML = `
      <div class="pair">
        <label>Year<input name="year" type="number" inputmode="numeric" min="1900" max="${now.year}" value="${year >= 1900 && year <= now.year ? year : ""}" placeholder="Unknown"></label>
        <label>Total babies<input name="total" type="number" inputmode="numeric" min="1" max="999999" placeholder="Total"></label>
      </div>
      <details>
        <summary>Optional details</summary>
        <label>Month<select name="month">${options([["", "No month"], ...monthList()], "")}</select></label>
        <label>Workplace nickname<input name="place" type="text" list="workplace-list" autocomplete="off" maxlength="50" placeholder="Leave blank if unknown"></label>
        <div class="pair">
          <label>Girls<input name="girls" type="number" inputmode="numeric" min="0" max="9999"></label>
          <label>Boys<input name="boys" type="number" inputmode="numeric" min="0" max="9999"></label>
        </div>
        <p class="hint" role="status"></p>
      </details>
      <button type="button" class="link remove-year">Remove entry</button>`;
    rows.append(box);
    const get = (name) => box.querySelector(`[name="${name}"]`);
    const update = () => {
      const split = +get("girls").value + +get("boys").value;
      get("total").placeholder = split ? String(split) : "Total";
      const remaining = get("total").value ? +get("total").value - split : 0;
      box.querySelector("p").textContent =
        remaining < 0
          ? "Girls and boys exceed the total."
          : remaining + " without a breakdown";
      box.setAttribute("aria-label", "Totals for " + get("year").value);
    };
    box.oninput = update;
    update();
    box.querySelector(".remove-year").onclick = () => {
      box.remove();
      $("#problem").textContent = "";
      $("#add-year").focus();
    };
    if (last) get("total").focus();
  }
  $("#add-year").onclick = addRow;
  addRow();
  $("#manual-tab").focus({ preventScroll: true });

  const allocations = $("#subtotal-rows");
  $("#add-subtotal").onclick = () => {
    const box = document.createElement("div");
    box.className = "allocation";
    box.innerHTML = `<div class="pair"><label>Workplace<input list="workplace-list" name="nickname" placeholder="Nickname" maxlength="50" required></label>
    <label>Subtotal<input type="number" name="subtotal" min="1" max="999999" inputmode="numeric" required></label></div>
    <button type="button" class="link remove-year">Remove subtotal</button>`;
    box.querySelector("button").onclick = () => {
      box.remove();
      $("#problem").textContent = "";
      $("#add-subtotal").focus();
    };
    allocations.append(box);
    box.querySelector("input").focus();
  };
  function typedRows(lifetime) {
    const entries = Array.from(rows.children, (box, i) => {
      const value = (name) => box.querySelector(`[name="${name}"]`).value;
      const place = value("place").trim() || null,
        year = +value("year") || null,
        month = +value("month") || null,
        girls = +value("girls"),
        boys = +value("boys");
      const unspecified = value("total") ? +value("total") - girls - boys : 0;
      const prefix = `Entry ${i + 1} (${year ?? "Year unknown"}) — `;
      if (!value("total") && !girls && !boys) {
        if (
          !place &&
          !month &&
          rows.children.length === 1 &&
          (lifetime || allocations.children.length)
        )
          return null;
        throw Error(prefix + "Enter a total or a girls and boys breakdown.");
      }
      if (year === null && month !== null)
        throw Error(prefix + "Enter a year or choose No month.");
      if (year === now.year && month > now.month)
        throw Error(prefix + "Choose this month or an earlier month.");
      if (unspecified < 0)
        throw Error(prefix + "Girls and boys must fit within the total.");
      if (place && /[\u0000-\u001f\u007f]/.test(place))
        throw Error(prefix + "Check the workplace nickname.");
      return {
        place,
        year,
        month,
        girls,
        boys,
        ...(unspecified ? { unspecified } : {}),
      };
    }).filter(Boolean);
    for (const box of allocations.children) {
      const place = box.querySelector("[name=nickname]").value.trim();
      if (!place || /[\u0000-\u001f\u007f]/.test(place))
        throw Error("Enter a workplace nickname for each subtotal.");
      entries.push({
        place,
        subtotal: +box.querySelector("[name=subtotal]").value,
      });
    }
    return entries;
  }

  function showReview() {
    const { additions, skipped, overlaps, next, subtotals, checkDates } = plan;
    const count = totals(additions).total;
    const before = totals(data.records).total;
    const n = additions.length;
    const undated = totals(additions.filter((r) => r.year === null)).total;
    const allocated = subtotals.reduce((sum, item) => sum + item.total, 0);
    const format = (n) => n.toLocaleString("en-US");
    const simple =
      n > 2 &&
      additions.every(
        (r) =>
          r.place === null &&
          r.month === null &&
          !r.twins &&
          !r.triplets &&
          !r.quads,
      );
    review.innerHTML = `
      <div class="import-summary">
        <strong>${n ? `${format(count)} ${count === 1 ? "baby" : "babies"} in ${n} new ${n === 1 ? "entry" : "entries"}` : "Workplace breakdown only"}</strong>
        ${undated ? `<p class="hint">${format(count - undated)} by year + ${format(undated)} with no year</p>` : ""}
        <p>Grand total &nbsp; ${before.toLocaleString("en-US")} → ${(before + count).toLocaleString("en-US")}</p>
      </div>
      ${skipped ? `<p class="hint">Already saved and skipped · ${skipped}</p>` : ""}
      <div class="import-list${simple ? " by-year" : ""}" tabindex="0" role="region" aria-label="New entries" ${n ? "" : "hidden"}>${additions
        .map((r) => {
          const c = totals([r]);
          if (simple)
            return `<div><b>${r.year ?? "No year"}</b><span>${c.unspecified === c.total ? "No breakdown" : countText(c)}</span><b>${format(c.total)}</b></div>`;
          return `<div><strong>${period(r.year, r.month)} · ${c.total} total</strong>
          <p class="hint">${esc(next.places[r.place] ?? (next.workplaceTotals ? "Workplace not linked" : "No workplace"))}</p>
          <p class="hint">${countText(c)}${c.sets ? " · " + setLabel(c) : ""}</p></div>`;
        })
        .join("")}</div>
      ${
        subtotals.length
          ? `<div class="allocated" tabindex="0" role="region" aria-label="Workplace subtotals">
        <strong>Workplaces · ${format(allocated)} already counted</strong>
        <p class="hint">These subtotals don’t increase the grand total.</p>
        ${subtotals.map((item) => `<p class="row">${esc(next.places[item.place])}<b>${format(item.total)}</b></p>`).join("")}
      </div>`
          : ""
      }
      ${
        overlaps.length || checkDates
          ? `<div class="overlap">
        <strong>Check for double counting</strong>
        <p>${checkDates ? "Some counts have no year. Check that they aren’t already included in the dated entries." : "Some entries lack a month or workplace. Make sure their totals cover different babies."}</p>
        ${overlaps.map(([year, y]) => `<p><b>${year ?? "Year unknown"}</b> · ${y.saved} saved + ${y.added} new = ${y.saved + y.added}</p>`).join("")}
        <label><input type="checkbox" required>These counts are separate.</label>
      </div>`
          : ""
      }
      <div class="pair"><button type="button" class="secondary" id="back-import">Back</button>
      <button class="primary" id="save-import">Import totals</button></div>`;
    setReview(true);
    $("#back-import").onclick = () => {
      plan = null;
      setReview(false);
    };
  }
  function setReview(visible) {
    inputs.hidden = visible;
    manual.disabled = visible || manual.hidden;
    csv.disabled = visible || csv.hidden;
    review.hidden = review.disabled = !visible;
    $("#problem").textContent = "";
    const title = $("#heading");
    title.textContent = visible ? "Review totals" : "Import totals";
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
  async function submit() {
    if (!review.hidden) {
      if (!save(plan.next)) return;
      const year = plan.additions[0]?.year;
      filters = {
        place: "all",
        year: year && plan.additions.every((r) => r.year === year) ? year : 0,
        month: 0,
      };
      navigate(plan.additions.length ? "History" : "Workplaces");
      const count = totals(plan.additions).total;
      toast(
        count
          ? "Imported " +
              count.toLocaleString("en-US") +
              (count === 1 ? " baby" : " babies")
          : "Saved subtotals",
      );
      return;
    }
    if (reviewButton.disabled) return;
    reviewButton.disabled = true;
    try {
      let entries,
        lifetime = null;
      if (!csv.hidden) {
        const selected = file.files[0];
        if (!selected || selected.size > 1024 * 1024)
          throw Error("Choose a CSV file up to 1 MiB.");
        const bytes = await selected.arrayBuffer();
        if (
          !dialog.open ||
          !csv.isConnected ||
          csv.hidden ||
          selected !== file.files[0]
        )
          return;
        let text;
        try {
          text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          throw Error("Save the file as UTF-8 CSV and try again.");
        }
        entries = TallyCSV.parse(text);
      } else {
        lifetime = +manual.querySelector("[name=lifetime]").value || null;
        entries = typedRows(lifetime);
      }
      plan = planImport(entries, lifetime);
      showReview();
    } catch (error) {
      if (dialog.open && inputs.isConnected) fail(error.message);
    } finally {
      reviewButton.disabled = false;
    }
  }
}

function editSubtotal(place) {
  const item = data.workplaceTotals.find((r) => r.place === place);
  const max = Math.min(
    999999,
    item.total + LittleTallyStore.workplaceRemainder(data),
  );
  modal(
    "Workplace subtotal",
    `
    <p><strong>${esc(data.places[place])}</strong></p>
    <p class="hint">This subtotal describes babies already in your grand total. Changing it won’t add or remove babies.</p>
    <label>Subtotal<input type="number" name="subtotal" min="0" max="${max}" required inputmode="numeric" value="${item.total}"></label>
    <p class="hint">Up to ${max} babies are available for this workplace.</p>
    ${buttons("Save")}${deletionControl("subtotal")}`,
    ({ subtotal }) => {
      if (!+subtotal) return deleteSubtotal(item);
      const next = { ...data };
      next.workplaceTotals = data.workplaceTotals.filter(
        (r) => r.place !== place,
      );
      next.workplaceTotals.push({ place, total: +subtotal });
      if (save(next)) {
        navigate("History");
        toast("Subtotal saved");
      }
    },
  );
  $("#delete-subtotal").onclick = () => deleteSubtotal(item);
}
