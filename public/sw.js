// Keeps the last working copy, so the site still opens on weak or no internet.
const NAME = "scholarai-3";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("scholarai-") && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const put = (r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NAME).then((x) => x.put(e.request, c))); } return r; };
  if (u.pathname.includes("/assets/")) e.respondWith(caches.match(e.request).then((h) => h || fetch(e.request).then(put)));
  else e.respondWith(fetch(e.request).then(put).catch(() => caches.match(e.request, { ignoreSearch: true }).then((h) => h || Response.error())));
});
