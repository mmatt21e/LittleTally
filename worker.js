const prefix = "little-tally:" + self.registration.scope + ":";
const activeCache = prefix + version;
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(activeCache);
      // Request a fresh copy of each file even when an intermediary caches the URL.
      await cache.addAll(
        assets.map((path) => {
          const url = new URL(path, self.registration.scope);
          url.searchParams.set("build", version);
          return new Request(url, { cache: "reload" });
        }),
      );
      const html = await cache.match("./index.html", { ignoreSearch: true });
      const info = await cache.match("./version.json", { ignoreSearch: true });
      if (
        (await info.json()).build !== version ||
        !(await html.text()).includes('data-build="' + version + '"')
      ) {
        await caches.delete(activeCache);
        throw Error("Release is still being published");
      }
      // Serve the new shell on the next navigation. Never reload an open form.
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== activeCache)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  const scope = new URL(self.registration.scope);
  const url = new URL(req.url);
  const path = url.pathname;
  // A live check must bypass the installed copy, including when offline.
  if (path === scope.pathname + "version.json" && url.searchParams.has("check"))
    return;
  const target =
    req.mode === "navigate" &&
    (path === scope.pathname || path === scope.pathname + "index.html")
      ? "./index.html"
      : req;
  event.respondWith(
    caches
      .open(activeCache)
      .then(
        async (cache) =>
          (await cache.match(target, { ignoreSearch: true })) || fetch(req),
      ),
  );
});
