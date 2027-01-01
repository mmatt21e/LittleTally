// Uses the same dialog, escaping and totals helpers as the rest of Little Tally.
(() => {
  "use strict";
  const states = {
    off: ["Off", "", ""],
    unavailable: ["Unavailable", "", ""],
    pending: ["Pending", "…", "Your changes are saved on this device."],
    saving: ["Saving…", "↑", ""],
    synced: ["Backed up", "✓", ""],
    reconnect: ["Reconnect", "!", "Reconnect to Google to resume backups."],
    conflict: [
      "Check backups",
      "!",
      "Drive has a different tally. Review the versions before choosing which one to keep.",
    ],
    error: ["Backup paused", "!", "Check your connection and try again."],
    offline: ["Offline", "…", "Reconnect to the internet to resume backups."],
  };

  function date(value) {
    const time = new Date(value);
    return Number.isNaN(time.getTime())
      ? "Date unavailable"
      : esc(
          time.toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "medium",
          }),
        );
  }
  function button(action, label, kind = "secondary", id, disabled = false) {
    return `<button type="button" class="${kind}" data-drive="${action}"${id == null ? "" : ` data-id="${esc(String(id))}"`}${disabled ? " disabled" : ""}>${label}</button>`;
  }

  function content(state) {
    const { connected, status, account, last, message, busy } = state;
    const [label, , hint] = states[status] || states.error;
    const action = (name, text, kind) => button(name, text, kind, null, busy);
    const privacy =
      '<a href="./web-privacy.html" target="_blank" rel="noopener">Web privacy</a>';
    const header = `<div class="drive-title"><h3>Google Drive</h3>
      <strong class="drive-status" role="status">${label}</strong></div>`;
    const notice =
      message || hint
        ? `<p class="hint" role="status">${esc(message || hint)}</p>`
        : "";
    if (!connected) {
      if (status === "unavailable") {
        return `${header}${notice}<p class="hint">Drive backup is unavailable. Keep a copy of your counts with the CSV download. ${privacy}</p>`;
      }
      return `${header}
        <p class="hint">Connect to automatically save your counts and workplace labels in Little Tally’s hidden, app-only folder in your Google Drive.</p>
        <p class="hint">Keeps the latest 10 versions. Reconnect after reopening the app or when access expires. Restore on another device to transfer your tally. ${privacy}</p>
        ${notice}
        ${action("connect", "Connect Google Drive", "primary")}`;
    }
    const detail = `<div class="drive-info">
      ${account ? `<p>${esc(account)}</p>` : ""}
      <p class="hint">${last ? `Last backup · ${date(last)}` : "No backup confirmed on this device yet."}</p>
      </div>`;
    let controls;
    if (status === "reconnect") {
      controls = action("connect", "Reconnect Google Drive", "primary");
    } else if (status === "conflict") {
      controls =
        action("history", "Review backups", "primary") +
        action("keep", "Keep this device’s tally");
    } else if (status === "offline" || status === "error") {
      controls =
        action("retry", "Try again") + action("history", "Backup history");
    } else {
      controls =
        action("backup", "Back up now") + action("history", "Backup history");
    }
    return `${header}${detail}${notice}
      <div class="drive-actions">${controls}</div>
      <div class="drive-links">${privacy}${action("disconnect", "Disconnect", "link")}</div>`;
  }

  function settings(state) {
    return `<section id="drive-backup" class="drive-panel divider" data-status="${esc(state.status)}">${content(state)}</section>`;
  }
  function update(state) {
    const gear = document.getElementById("settings");
    const [label, mark] = states[state.status] || states.error;
    if (gear) {
      let badge = gear.querySelector(".drive-badge");
      if (state.connected && mark) {
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "drive-badge";
          badge.setAttribute("aria-hidden", "true");
          gear.append(badge);
        }
        badge.dataset.status = state.status;
        badge.textContent = mark;
        gear.title = "Settings · Google Drive · " + label;
      } else {
        badge?.remove();
        gear.title = "Settings";
      }
      gear.setAttribute("aria-label", gear.title);
    }
    const panel = document.querySelector("dialog[open] #drive-backup");
    if (panel) {
      const focused =
        panel.contains(document.activeElement) &&
        document.activeElement.dataset.drive;
      panel.dataset.status = state.status;
      panel.innerHTML = content(state);
      if (focused) {
        const active = [...panel.querySelectorAll("button:enabled")];
        const next =
          active.find((el) => el.dataset.drive === focused) || active[0];
        (next || document.querySelector('dialog [data-action="close"]'))?.focus(
          { preventScroll: true },
        );
      }
    }
  }

  function show(title, html) {
    modal(title, `<div class="drive-panel">${html}</div>`);
    const heading = document.getElementById("heading");
    heading.closest("dialog").scrollTop = 0;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  function summary(data) {
    const c = totals(data.records);
    const { girls, boys, unspecified, total } = c;
    const n = data.places.length;
    const breakdown = [
      girls && `${girls} girl${girls === 1 ? "" : "s"}`,
      boys && `${boys} boy${boys === 1 ? "" : "s"}`,
      unspecified && `${unspecified} unspecified`,
      c.sets && setLabel(c),
    ]
      .filter(Boolean)
      .join(" · ");
    return `<span class="drive-count">${total} total · ${n} workplace${n === 1 ? "" : "s"}</span>
      <span class="drive-breakdown">${breakdown}</span>`;
  }
  function history(items) {
    const rows = items
      .map(({ id, createdTime, data }) => {
        if (!data) {
          return `<div class="drive-version"><strong>${date(createdTime)}</strong>
            <span>This version could not be read.</span></div>`;
        }
        return button(
          "preview",
          `<span class="drive-version"><strong>${date(createdTime)}</strong>${summary(data)}</span>
        <span aria-hidden="true">›</span>`,
          "drive-row",
          id,
        );
      })
      .join("");
    show(
      "Backup history",
      `${button("settings", "‹ Back to settings", "link drive-back")}
      ${
        items.length
          ? `<p class="hint">Select a version to review it. Drive keeps the 10 most recent backups.</p><div class="drive-list">${rows}</div>`
          : "<p>No backups yet. Your first backup will appear here.</p>"
      }`,
    );
  }
  function compare(data) {
    const active = data.places[data.active];
    return (
      summary(data) +
      (active ? `<span>Active workplace · ${esc(active)}</span>` : "")
    );
  }
  function preview(item, currentData) {
    show(
      "Review backup",
      `
      ${button("history", "‹ Backup history", "link drive-back")}
      <div class="drive-list">
        <div class="drive-version"><strong>From Google Drive</strong><span>${date(item.createdTime)}</span>${compare(item.data)}</div>
        <div class="drive-version"><strong>On this device</strong>${compare(currentData)}</div>
      </div>
      <p>Restoring replaces all counts and workplace labels on this device. Counts will not be added together.</p>
      ${button("restore", "Replace with this backup", "primary", item.id)}
      ${button("settings", "Cancel")}`,
    );
  }
  function disconnect() {
    show(
      "Disconnect Drive?",
      `
      <p>Automatic backups will stop on this device. Your local counts and existing Drive backups will stay in place.</p>
      ${button("settings", "Cancel")}
      ${button("confirm-disconnect", "Disconnect Google Drive", "primary")}`,
    );
  }
  window.DriveUI = { settings, update, history, preview, disconnect };
})();
