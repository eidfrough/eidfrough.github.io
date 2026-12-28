// Keeps the last working copy, so the site still opens on weak or no internet.
const NAME = "scholarai-4", WAIT = 1200; // On slow internet the saved page opens after this many milliseconds, and the new one is kept for next time.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("scholarai-") && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  const put = (r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NAME).then((x) => x.put(e.request, c))); } return r; };
  if (u.pathname.includes("/assets/")) return e.respondWith(caches.match(e.request).then((h) => h || fetch(e.request).then(put)));
  const net = fetch(e.request).then(put);
  if (e.request.mode === "navigate") { const slow = new Promise((ok) => setTimeout(ok, WAIT)).then(saved).then((h) => h || net); e.waitUntil(net.catch(() => {})); return e.respondWith(Promise.race([net.catch(() => saved().then((h) => h || Response.error())), slow])); }
  e.respondWith(net.catch(() => saved().then((h) => h || Response.error())));
});
