/* Diario palestra e dieta: cache offline dell'app */
const C = 'diario-app-v6';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './anthropic-sdk.js'];

self.addEventListener('install', e => {
  /* cache: 'reload' scavalca la cache HTTP del browser, così una nuova versione arriva davvero */
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Risponde subito dalla cache (funziona senza rete) e intanto aggiorna la copia in cache. */
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const font = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (u.origin !== location.origin && !font) return;
  const nav = r.mode === 'navigate';
  e.respondWith(caches.open(C).then(async c => {
    const k = nav ? './index.html' : r;
    const hit = await c.match(k, { ignoreSearch: nav });
    const net = (font ? fetch(r) : fetch(u.href, { cache: 'no-cache' })).then(res => {
      if (res && (res.ok || res.type === 'opaque')) c.put(k, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
