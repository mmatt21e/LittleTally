const prefix = "little-tally:" + self.registration.scope + ":";
const activeCache = prefix + version;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(activeCache)
      .then((cache) =>
        cache.addAll(
          assets.map(
            (path) =>
              new Request(new URL(path, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      ),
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
  const path = new URL(req.url).pathname;
  const target =
    req.mode === "navigate" &&
    (path === scope.pathname || path === scope.pathname + "index.html")
      ? "./index.html"
      : req;
  event.respondWith(
    caches
      .open(activeCache)
      .then(async (cache) => (await cache.match(target)) || fetch(req)),
  );
});
