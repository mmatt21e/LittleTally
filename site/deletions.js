"use strict";

function deletionControl(kind) {
  return `<button type="button" class="delete-action" id="delete-${kind}">${icon("trash")}Delete ${kind}</button>`;
}

// Keep the original controls and their handlers so Cancel restores unsaved edits.
// Only an explicit click on the destructive button can commit a deletion.
function confirmDeletion({ kind, body, remove, afterSave }) {
  const details = $("#details");
  const draft = [...details.childNodes];
  const title = $("#heading").textContent;
  const submit = form.onsubmit;
  const focus = document.activeElement;
  const scroll = dialog.scrollTop;
  const before = totals(data.records).total;
  modal(
    `Delete ${kind}?`,
    `
    ${body}
    <div class="delete-impact" role="status"></div>
    <p class="hint">Undo on Tally won’t reverse this deletion.</p>
    <div class="pair">
      <button type="button" class="secondary" id="cancel-delete">Cancel</button>
      <button type="button" class="primary" id="confirm-delete">Delete ${kind}</button>
    </div>`,
  );
  const cancel = $("#cancel-delete");
  const confirm = $("#confirm-delete");
  const impact = $(".delete-impact");
  const controller = new AbortController();
  const { signal } = controller;
  function back() {
    controller.abort();
    details.replaceChildren(...draft);
    $("#heading").textContent = title;
    $("#problem").textContent = "";
    form.onsubmit = submit;
    if (focus?.isConnected) focus.focus({ preventScroll: true });
    dialog.scrollTop = scroll;
  }
  cancel.onclick = back;
  dialog.addEventListener(
    "cancel",
    (event) => {
      event.preventDefault();
      back();
    },
    { signal },
  );
  dialog.addEventListener("close", () => controller.abort(), { signal });
  confirm.onclick = () => {
    if (!form.reportValidity()) return;
    let next;
    try {
      next = remove();
    } catch (error) {
      return fail(error.message);
    }
    if (!save(next, { deletion: true })) return;
    afterSave?.();
    navigate(view);
    toast(kind[0].toUpperCase() + kind.slice(1) + " deleted");
  };
  cancel.focus({ preventScroll: true });
  dialog.scrollTop = 0;
  return (amount) => {
    const format = (n) => n.toLocaleString("en-US");
    impact.textContent = amount
      ? `Grand total  ${format(before)} → ${format(before - amount)}`
      : `Grand total stays at ${format(before)}`;
  };
}

function deleteRecord(scope, counts) {
  const { total } = counts;
  const needed =
    scope.place === null
      ? Math.max(0, total - LittleTallyStore.workplaceRemainder(data))
      : 0;
  const items = needed ? data.workplaceTotals : [];
  const reductions = () =>
    items
      .map(({ place }) => ({
        place,
        total: Number($("#reduce-" + place).value),
      }))
      .filter((item) => item.total);
  const showImpact = confirmDeletion({
    kind: "record",
    body: `
      <div class="delete-target">
        <strong>${period(scope.year, scope.month)} · ${esc(workplace(scope))}</strong>
        <p>${total} ${total === 1 ? "baby" : "babies"}${counts.sets ? " including " + setLabel(counts) : ""}</p>
        <p class="hint">${countText(counts)}</p>
      </div>
      ${
        needed
          ? `<fieldset class="reductions">
        <legend>Reduce workplace subtotals by ${needed}</legend>
        <p class="hint">The subtotals would exceed the remaining counts. Enter how many to subtract from each workplace.</p>
        ${items
          .map(
            ({ place, total: available }) => `
          <label><span>${esc(data.places[place])}<small>${available} in subtotal</small></span>
            <input type="number" min="0" max="${Math.min(needed, available)}" inputmode="numeric" id="reduce-${place}" placeholder="0" value="${items.length === 1 ? needed : ""}">
          </label>`,
          )
          .join("")}
        <strong id="reduction-status" role="status"></strong>
      </fieldset>`
          : ""
      }`,
    remove: () => LittleTallyStore.withoutRecord(data, scope, reductions()),
    afterSave() {
      undo = undo.filter((t) => !sameRecord(t.scope, scope));
    },
  });
  showImpact(total);
  if (needed) {
    const update = () => {
      const rest = needed - reductions().reduce((n, r) => n + r.total, 0);
      const valid = form.checkValidity();
      $("#confirm-delete").disabled = !valid || rest !== 0;
      $("#reduction-status").textContent = !valid
        ? "Check the amounts for each workplace."
        : rest > 0
          ? `${rest} left to subtract`
          : rest < 0
            ? `${-rest} too many`
            : `${needed} accounted for`;
    };
    $(".reductions").oninput = update;
    update();
  }
}

function deleteSubtotal(item) {
  const showImpact = confirmDeletion({
    kind: "subtotal",
    body: `<div class="delete-target"><strong>${esc(data.places[item.place])}</strong>
      <p>Remove the subtotal of ${item.total}. All babies stay in History.</p></div>`,
    remove() {
      const next = {
        ...data,
        workplaceTotals: data.workplaceTotals.filter(
          (r) => r.place !== item.place,
        ),
      };
      if (!next.workplaceTotals.length) delete next.workplaceTotals;
      return next;
    },
  });
  showImpact(0);
}

function deleteWorkplace(place) {
  // recordsFor() would also return the overlapping lifetime subtotal.
  const linked = data.records.filter((r) => r.place === place);
  const { total } = totals(linked);
  const subtotal = data.workplaceTotals?.find((r) => r.place === place);
  const label =
    linked.length === 1 ? "1 linked record" : linked.length + " linked records";
  const keep = () => !$("#delete-linked")?.checked;
  const showImpact = confirmDeletion({
    kind: "workplace",
    body: `
    <div class="delete-target"><strong>${esc(data.places[place])}</strong>
      <p>${total ? label + " · " + total + (total === 1 ? " baby" : " babies") : "No linked records"}</p>
    </div>
    ${subtotal ? `<p>The separate workplace subtotal of ${subtotal.total} will be removed. Those babies stay in History.</p>` : ""}
    ${
      total
        ? `<fieldset class="delete-choices">
      <legend>What happens to the records?</legend>
      <label><input type="radio" name="linked" id="keep-linked" checked>
        <span>Keep records<small>Remove the workplace name. Counts without a workplace for the same period will combine.</small></span></label>
      <label><input type="radio" name="linked" id="delete-linked">
        <span>Delete ${label}<small>Remove ${total} ${total === 1 ? "baby" : "babies"} from your tally.</small></span></label>
    </fieldset>`
        : ""
    }`,
    remove: () => LittleTallyStore.withoutWorkplace(data, place, keep()),
    afterSave() {
      const reindex = (i) => (typeof i === "number" && i > place ? i - 1 : i);
      filters.place = filters.place === place ? "all" : reindex(filters.place);
      undo = undo.filter((t) => t.scope.place !== place);
      for (const action of undo)
        action.scope.place = reindex(action.scope.place);
    },
  });
  if (total)
    $(".delete-choices").onchange = () => {
      $("#problem").textContent = "";
      showImpact(keep() ? 0 : total);
      $("#confirm-delete").textContent = keep()
        ? "Delete workplace"
        : "Delete both";
    };
  showImpact(0);
}
