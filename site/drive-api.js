// Only the public web client ID belongs in this file. Never ship a client secret.
(() => {
  "use strict";
  const clientId =
    "228110960628-75btf066pj4tj05jkr4npp31ngj8b7td.apps.googleusercontent.com";
  const scope = "https://www.googleapis.com/auth/drive.appdata";
  const filename = "little-tally-web-v1.json";
  const fields = "id,createdTime,name,size,appProperties";
  const error = (message, status) =>
    Object.assign(new Error(message), { status });
  let loading;

  function prepare() {
    if (window.google?.accounts?.oauth2) return Promise.resolve();
    if (!loading)
      loading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        const fail = () => {
          clearTimeout(timeout);
          loading = null;
          script.remove();
          reject(
            error(
              "Couldn’t load Google. Check your connection and try again.",
              "load",
            ),
          );
        };
        const timeout = setTimeout(fail, 15000);
        script.async = true;
        script.src = "https://accounts.google.com/gsi/client";
        script.onerror = fail;
        script.onload = () => {
          clearTimeout(timeout);
          if (window.google?.accounts?.oauth2) resolve();
          else fail();
        };
        document.head.append(script);
      });
    return loading;
  }

  // A short-lived token is held only by this closure. Each grant is pinned
  // to Drive's stable permissionId before any tally is read or written.
  function authorize() {
    return new Promise((resolve, reject) => {
      let done = false;
      const fail = () => {
        done = true;
        clearTimeout(timeout);
        reject(
          error(
            "Google access wasn’t completed. Allow the sign-in window and try again.",
            "auth",
          ),
        );
      };
      const timeout = setTimeout(fail, 120000);
      window.google.accounts.oauth2
        .initTokenClient({
          client_id: clientId,
          scope,
          include_granted_scopes: false,
          prompt: "select_account",
          error_callback: fail,
          callback: (result) => {
            if (done) return;
            if (
              !result.access_token ||
              result.error ||
              !result.scope?.split(" ").includes(scope) ||
              !(Number(result.expires_in) > 0)
            )
              return fail();
            done = true;
            clearTimeout(timeout);
            resolve(
              session(
                result.access_token,
                Date.now() + Number(result.expires_in) * 1000,
              ),
            );
          },
        })
        .requestAccessToken();
    });
  }

  function session(token, until) {
    let closed = false;
    const active = new Set();
    const valid = () => !closed && Date.now() + 10000 < until;
    function close() {
      closed = true;
      for (const req of active) req.abort();
      token = null;
    }
    async function request(path, query = {}, options = {}) {
      if (!valid()) throw error("Reconnect Google Drive.", 401);
      const controller = new AbortController();
      active.add(controller);
      const timer = setTimeout(() => controller.abort(), 30000);
      try {
        const url = new URL("https://www.googleapis.com/" + path);
        url.search = new URLSearchParams(query);
        const response = await fetch(url, {
          ...options,
          cache: "no-store",
          credentials: "omit",
          signal: controller.signal,
          headers: { ...options.headers, Authorization: "Bearer " + token },
        });
        if (!response.ok) {
          let reason;
          try {
            reason = (await response.json()).error?.errors?.[0]?.reason;
          } catch {}
          throw error(
            "Drive request failed.",
            reason === "storageQuotaExceeded"
              ? "full"
              : ["rateLimitExceeded", "userRateLimitExceeded"].includes(reason)
                ? 429
                : response.status,
          );
        }
        if (response.status === 204) return;
        if (query.alt === "media") return await response.text();
        return await response.json();
      } finally {
        clearTimeout(timer);
        active.delete(controller);
      }
    }
    async function owner() {
      const { user } = await request("drive/v3/about", {
        fields: "user(permissionId,emailAddress)",
      });
      if (!user?.permissionId)
        throw error("Google did not identify the Drive account.", "account");
      return { id: user.permissionId, email: user.emailAddress || "" };
    }
    const ours = (file) =>
      file.name === filename &&
      file.appProperties?.tally === "web-v1" &&
      /^[a-zA-Z0-9_-]+$/.test(file.id) &&
      Number.isFinite(Date.parse(file.createdTime));
    async function list() {
      const files = new Map();
      let pageToken;
      do {
        const page = await request("drive/v3/files", {
          spaces: "appDataFolder",
          pageSize: "100",
          orderBy: "createdTime desc",
          q:
            "trashed = false and name = '" +
            filename +
            "' and appProperties has { key='tally' and value='web-v1' }",
          fields: "nextPageToken,incompleteSearch,files(" + fields + ")",
          ...(pageToken ? { pageToken } : {}),
        });
        if (page.incompleteSearch || !Array.isArray(page.files))
          throw error("Incomplete Drive listing.", 503);
        for (const f of page.files) if (ours(f)) files.set(f.id, f);
        pageToken = page.nextPageToken;
      } while (pageToken);
      return [...files.values()].sort(
        (a, b) =>
          Date.parse(b.createdTime) - Date.parse(a.createdTime) ||
          (a.id < b.id ? 1 : -1),
      );
    }

    async function read(file) {
      if (!ours(file) || Number(file.size) > 1048576)
        throw error("Backup is invalid or too large.", "invalid");
      const text = await request("drive/v3/files/" + file.id, { alt: "media" });
      try {
        return LittleTallyStore.decode(text).data;
      } catch {
        throw error("This version is damaged or incompatible.", "invalid");
      }
    }
    async function create(text) {
      const boundary =
        "little_tally_" + crypto.randomUUID().replaceAll("-", "");
      const meta = {
        name: filename,
        parents: ["appDataFolder"],
        mimeType: "application/json",
        appProperties: { tally: "web-v1" },
      };
      const part =
        "--" +
        boundary +
        "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n";
      const file = await request(
        "upload/drive/v3/files",
        { uploadType: "multipart", fields },
        {
          method: "POST",
          headers: {
            "Content-Type": "multipart/related; boundary=" + boundary,
          },
          body:
            part +
            JSON.stringify(meta) +
            "\r\n" +
            part +
            text +
            "\r\n--" +
            boundary +
            "--\r\n",
        },
      );
      if (!ours(file) || LittleTallyStore.encode(await read(file)) !== text)
        throw error("Drive did not confirm the new backup.", "invalid");
      return file;
    }
    // A failed upload or unreadable new file must never remove an older copy.
    async function trim(files) {
      for (const file of files.slice(10)) {
        if (!ours(file)) continue;
        try {
          await request("drive/v3/files/" + file.id, {}, { method: "DELETE" });
        } catch (e) {
          if (e.status !== 404) throw e;
        }
      }
    }
    return { valid, close, owner, list, read, create, trim, until };
  }
  window.LittleTallyDrive = { configured: !!clientId, prepare, authorize };
})();
