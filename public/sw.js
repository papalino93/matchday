/*
 * matchday service worker: notifiche push e copia locale per aprire l'app senza rete.
 * Le pagine passano sempre prima dalla rete (mai dati vecchi quando sei online): la copia
 * salvata serve solo se la rete non risponde. I file di /_next/static hanno il nome legato
 * al contenuto, quindi si possono tenere in cache senza rischi.
 */
const PAGES = "matchday-pages-v1";
const STATIC = "matchday-static-v1";
const MAX_PAGES = 40;
const MAX_STATIC = 160;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

const OFFLINE = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>matchday · offline</title>
<style>body{font:17px/1.5 system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1020;color:#e8ecf6;text-align:center;padding:24px}
a{display:inline-block;margin-top:16px;padding:12px 22px;border-radius:999px;background:#b39a62;color:#0b1020;font-weight:700;text-decoration:none}</style></head>
<body><main><p style="font-size:44px;margin:0">📡</p><h1 style="font-size:22px">Sei offline</h1><p>Questa pagina non è ancora salvata sul telefono.<br>Le pagine che hai già aperto funzionano anche senza rete.</p><a href="/">Vai a Oggi</a></main></body></html>`;

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && res.type === "basic") {
            const copy = res.clone();
            event.waitUntil(caches.open(PAGES).then((c) => c.put(url.pathname + url.search, copy)).then(() => trim(PAGES, MAX_PAGES)));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(PAGES);
          return (
            (await cache.match(url.pathname + url.search)) ||
            (await cache.match(url.pathname)) ||
            new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })
          );
        }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/flags/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok && res.type === "basic") {
          event.waitUntil(cache.put(req, res.clone()).then(() => trim(STATIC, MAX_STATIC)));
        }
        return res;
      }),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "matchday", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "matchday", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.tag || undefined,
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.location.origin) && "focus" in c) {
          c.navigate(url);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
