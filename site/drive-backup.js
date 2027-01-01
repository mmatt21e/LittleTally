(() => {
  "use strict";
  const api = window.LittleTallyDrive;
  const store = window.LittleTallyStore;
  const ui = window.DriveUI;
  const prefsKey = "little-tally.drive.v1";
  const recoveryKey = "little-tally.before-restore.v1";

  // Browser storage is authoritative. Pending work is the latest local tally,
  // never an older queued copy. No credentials go into browser storage.
  function start({ getData, replace, settings, note }) {
    let prefs = null,
      session = null,
      retry = 0,
      timer,
      expires;
    let conflict,
      preview,
      versions = [],
      revision = 0,
      operation = 0;
    const state = { busy: false };
    function paint(status, message = "") {
      Object.assign(state, {
        status,
        message,
        connected: !!prefs,
        account: prefs?.email || "",
        last: prefs?.last || "",
      });
      ui.update(state);
    }
    function readPrefs() {
      const p = JSON.parse(localStorage.getItem(prefsKey));
      return p?.id ? p : null;
    }
    function persist(values) {
      const next = { ...prefs, ...values };
      localStorage.setItem(prefsKey, JSON.stringify(next));
      prefs = next;
    }
    function stop() {
      operation++;
      clearTimeout(timer);
      clearTimeout(expires);
      session?.close();
      session = null;
      versions = [];
      conflict = preview = undefined;
      state.busy = false;
    }
    function reload() {
      stop();
      prefs = null;
      if (!api.configured)
        return paint("unavailable", "Drive setup is pending.");
      try {
        prefs = readPrefs();
      } catch {
        return paint("unavailable", "Browser storage is unavailable.");
      }
      if (!prefs) return paint("off");
      paint(
        "reconnect",
        prefs.pending
          ? "Changes are waiting on this phone. Reconnect to back up."
          : "Reconnect to resume automatic backups.",
      );
    }
    function defer(delay = 5000) {
      clearTimeout(timer);
      if (!prefs || state.busy) return;
      if (!session?.valid()) return paint("reconnect");
      if (!navigator.onLine) return paint("offline");
      if (conflict !== undefined) return paint("conflict");
      paint("pending");
      timer = setTimeout(() => run("backup"), delay);
    }
    function changed(deletion = false) {
      revision++;
      if (!prefs) return;
      try {
        const disk = readPrefs();
        if (disk?.id !== prefs.id) return reload();
        // Only an explicit final deletion can queue an empty snapshot. A new
        // installation or missing local storage must still offer recovery.
        const deletedOver =
          deletion && !store.hasData(getData()) ? disk.head : undefined;
        persist({ ...disk, pending: true, deletedOver });
        defer();
      } catch {
        paint(
          "error",
          "Local counts saved. Couldn’t queue a Drive backup. Check device storage.",
        );
      }
    }

    async function reconcile(forceHead) {
      const local = getData();
      let text;
      try {
        text = store.encode(local);
      } catch (e) {
        throw Object.assign(e, { status: "local" });
      }
      const files = await session.list();
      const head = files[0];
      let remote = null;
      if (head) {
        try {
          remote = await session.read(head);
        } catch (e) {
          if (e.status !== "invalid") throw e;
          if (forceHead !== head.id) {
            conflict = head.id;
            return paint(
              "conflict",
              "Newest backup is unreadable. Review the previous versions.",
            );
          }
        }
      }
      const action = store.chooseBackup({
        local,
        remote,
        base: head?.id === prefs.head || head?.id === forceHead,
        confirmedEmpty:
          !!head && head.id === prefs.head && head.id === prefs.deletedOver,
      });
      if (action === "conflict" || (forceHead && forceHead !== head?.id)) {
        if (prefs.deletedOver) persist({ deletedOver: undefined });
        conflict = head?.id || "";
        return paint("conflict");
      }
      conflict = undefined;
      if (action === "empty") {
        persist({ pending: false, head: "", last: "", deletedOver: undefined });
        return paint(
          "pending",
          "Connected. Add counts or a workplace to begin backups.",
        );
      }
      // No uploads when the app is displaying stale or unsaved data.
      if (text !== store.encode(getData())) return;
      let current = head,
        retained = files;
      if (action === "upload") {
        current = await session.create(text);
        // Include the verified upload even if a Drive listing is briefly stale.
        retained = [current, ...files];
      }
      persist({
        head: current.id,
        last: current.createdTime,
        pending: true,
        restoreOver: undefined,
        deletedOver: undefined,
      });
      await session.trim(retained);
      const pending = text !== store.encode(getData());
      persist({ pending });
      retry = 0;
      paint(pending ? "pending" : "synced");
    }

    async function history() {
      const files = await session.list();
      const items = await Promise.all(
        files.slice(0, 10).map(async (f) => {
          try {
            return { ...f, data: await session.read(f) };
          } catch (e) {
            if (e.status === "invalid") return { ...f, data: null };
            throw e;
          }
        }),
      );
      if (!dialog.open || !document.querySelector("#drive-backup")) return;
      versions = items.filter((f) => f.data);
      ui.history(items);
      return files[0]?.id || "";
    }

    async function run(kind, forceHead) {
      if (state.busy) return;
      if (!navigator.onLine)
        return paint(
          "offline",
          "Connect to the internet to use Drive. Your counts stay on this phone.",
        );
      if (kind !== "connect" && !session?.valid()) return paint("reconnect");
      const serial = ++operation;
      const original = revision;
      const before = state.status;
      let retryDelay = 0;
      state.busy = true;
      clearTimeout(timer);
      paint(
        "saving",
        kind === "history"
          ? "Reading backup history…"
          : kind === "connect"
            ? "Connecting to Google Drive…"
            : "",
      );
      const execute = async () => {
        if (serial !== operation) return;
        if (kind === "connect") {
          if (!window.google?.accounts?.oauth2) await api.prepare();
          if (serial !== operation) return;
          const grant = await api.authorize();
          if (serial !== operation) {
            grant.close();
            return;
          }
          // Never let an unverified token enter the upload/retry queue.
          try {
            const user = await grant.owner();
            if (serial !== operation) return;
            const current = readPrefs();
            if (current && current.id !== user.id) {
              return paint(
                "reconnect",
                "Choose the previously connected account or disconnect first. No counts were sent.",
              );
            }
            prefs = current;
            persist({ ...user, pending: true });
            session = grant;
          } finally {
            if (grant !== session) grant.close();
          }
          clearTimeout(expires);
          expires = setTimeout(
            () => {
              if (!state.busy) paint("reconnect");
            },
            Math.max(0, session.until - Date.now() - 10000),
          );
        }
        if (!session?.valid()) throw { status: 401 };
        if (readPrefs()?.id !== prefs.id) return reload();
        if (kind === "history") {
          const latest = await history();
          preview = undefined;
          if (latest && latest !== prefs.head) conflict = latest;
          paint(conflict !== undefined ? "conflict" : before);
          return;
        }
        await reconcile(forceHead ?? prefs.restoreOver);
      };
      try {
        if (kind !== "connect" && navigator.locks)
          await navigator.locks.request(prefsKey, execute);
        else await execute();
      } catch (e) {
        if (serial !== operation) return;
        if (
          e.status === 401 ||
          e.status === 403 ||
          e.status === "auth" ||
          e.status === "load" ||
          !prefs ||
          !session
        ) {
          session?.close();
          session = null;
          paint(
            prefs ? "reconnect" : "off",
            ["auth", "load", "account"].includes(e.status)
              ? e.message
              : "Couldn’t access Drive. Check the selected account and reconnect.",
          );
        } else if (!navigator.onLine) paint("offline");
        else if (e.status === "full")
          paint("error", "Google Drive is full. Free space and try again.");
        else if (e.status === "invalid") paint("error", e.message);
        else if (e.name === "QuotaExceededError")
          paint("error", "Free some storage on this device and try again.");
        else if (e.status === "local") paint("error", e.message);
        else {
          retryDelay = Math.min(300000, 5000 * 2 ** Math.min(retry++, 6));
          paint(
            "error",
            "Drive could not finish. Your counts are saved here. We’ll retry automatically.",
          );
        }
      } finally {
        if (serial === operation) {
          state.busy = false;
          if (session && !session.valid()) paint("reconnect");
          else ui.update(state);
          if (original !== revision) defer();
          else if (retryDelay) {
            clearTimeout(timer);
            timer = setTimeout(() => run("backup"), retryDelay);
          } else if (
            kind === "history" &&
            prefs?.pending &&
            state.status === "pending"
          )
            defer();
        }
      }
    }

    function recoverable() {
      try {
        return !!localStorage.getItem(recoveryKey);
      } catch {
        return false;
      }
    }
    function restore(item) {
      if (
        !preview ||
        item.id !== preview.id ||
        preview.local !== store.encode(getData())
      )
        return note("The tally changed. Review the totals again.");
      const old = store.encode(getData());
      const previous = localStorage.getItem(recoveryKey);
      if (store.hasData(getData())) localStorage.setItem(recoveryKey, old);
      if (!replace(store.validate(item.data))) {
        if (previous) localStorage.setItem(recoveryKey, previous);
        else localStorage.removeItem(recoveryKey);
        return;
      }
      if (prefs && item.id !== "local") {
        conflict = undefined;
        persist({
          head: preview.head,
          pending: true,
          restoreOver: preview.head,
        });
      }
      preview = undefined;
      changed();
    }
    function handle(action, id) {
      if (state.busy) return;
      if (action === "settings") return settings();
      if (action === "connect" && api.configured) return run("connect");
      if (action === "recovery") {
        const item = {
          id: "local",
          data: store.decode(localStorage.getItem(recoveryKey)).data,
        };
        preview = { ...item, local: store.encode(getData()) };
        return modal(
          "Undo last restore",
          "<p>Replace this device’s tally with the local copy saved before your last restore? It contains " +
            totals(item.data.records).total +
            " deliveries.</p><button type=button class=primary data-drive=restore data-id=local>Restore previous tally</button><button type=button class=secondary data-drive=settings>Cancel</button>",
        );
      }
      if (action === "restore" && id === "local" && preview?.id === id)
        return restore(preview);
      if (!prefs) return;
      switch (action) {
        case "disconnect":
          return ui.disconnect();
        case "confirm-disconnect":
          localStorage.removeItem(prefsKey);
          reload();
          return settings();
        case "backup":
        case "retry":
          return run("backup");
        case "history":
          if (!document.querySelector("#drive-backup")) settings();
          return run("history");
        case "preview": {
          const item = versions.find((v) => v.id === id);
          if (!item) return;
          preview = {
            ...item,
            head: conflict ?? prefs.head,
            local: store.encode(getData()),
          };
          return ui.preview(item, getData());
        }
        case "restore":
          if (preview?.id === id) return restore(preview);
          return;
        case "keep":
          if (!store.hasData(getData()))
            return note(
              "This device has no counts or workplaces yet. Use Review backups to restore a version.",
            );
          return modal(
            "Keep this tally?",
            "<p>Save this phone’s " +
              totals(getData().records).total +
              " deliveries as the newest Drive version? Only the last 10 backups will remain.</p><button type=button class=primary data-drive=confirm-keep>Save this tally</button><button type=button class=secondary data-drive=settings>Cancel</button>",
          );
        case "confirm-keep":
          settings();
          if (conflict !== undefined) return run("backup", conflict);
      }
    }
    document.addEventListener("click", (e) => {
      const button = e.target.closest("dialog button[data-drive]");
      if (!button) return;
      try {
        handle(button.dataset.drive, button.dataset.id);
      } catch {
        note(
          "Couldn’t complete that change. Check your saved counts and available storage.",
        );
      }
    });
    window.addEventListener("storage", (e) => {
      if (e.key === prefsKey || !e.key) {
        try {
          const updated = readPrefs();
          if (!updated || updated.id !== prefs?.id) return reload();
          prefs = updated;
          if (!state.busy && session?.valid()) {
            if (prefs.pending) defer();
            else paint(prefs.last ? "synced" : "pending");
          }
        } catch {
          reload();
        }
      }
    });
    window.addEventListener("offline", () => {
      if (prefs && !state.busy) paint("offline");
    });
    function resume() {
      if (!prefs || state.busy) return;
      if (!session?.valid()) return paint("reconnect");
      if (
        prefs.pending ||
        state.status === "offline" ||
        state.status === "error"
      )
        defer(250);
    }
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) resume();
      else if (prefs?.pending && state.status === "pending" && session?.valid())
        run("backup");
    });
    window.addEventListener("pageshow", resume);
    reload();
    return {
      changed,
      busy() {
        return state.busy;
      },
      section() {
        const undoButton = recoverable()
          ? '<button type="button" class="secondary" data-drive="recovery">Undo last restore</button>'
          : "";
        return ui.settings(state) + undoButton;
      },
    };
  }
  window.LittleTallyBackup = { start };
})();
