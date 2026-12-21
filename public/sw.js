const cacheName = "medq-shell-v10";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(["/", "/icon.svg", "/manifest.webmanifest"]))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                (k.startsWith("medq-") || k.startsWith("mediq-")) &&
                k !== cacheName,
            )
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (u.origin !== self.location.origin || r.method !== "GET") return;
  // API and signed-in data are never cached.
  if (u.pathname.startsWith("/api/")) return;
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).catch(() => caches.match("/")));
    return;
  }
  if (
    u.pathname.startsWith("/_next/static/") ||
    ["/icon.svg", "/manifest.webmanifest"].includes(u.pathname)
  )
    e.respondWith(
      caches.open(cacheName).then(async (c) => {
        const v = await c.match(r);
        if (v) return v;
        const res = await fetch(r);
        if (res.ok) await c.put(r, res.clone());
        return res;
      }),
    );
});
