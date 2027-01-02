// App en woorden: altijd eerst de nieuwste versie van internet, anders de bewaarde. Plaatjes en lettertypes: eerst de bewaarde.
const APP = 'app-v1', PLAATJES = 'plaatjes-v1';
const BASIS = ['./', 'index.html', 'style.css', 'app.js', 'noten.js', 'manifest.webmanifest', 'data/talen.json', 'data/fr.json', 'data/en.json', 'data/pokemon.json', 'data/pokemon-info.json', 'data/minecraft.json', 'img/kist.svg', 'img/hek.svg', 'img/plaat.svg', 'img/icoon-192.png'];
const EXTERN = ['raw.githubusercontent.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(BASIS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![APP, PLAATJES].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (EXTERN.includes(url.host)) {
    e.respondWith(caches.open(PLAATJES).then(async (c) => {
      const oud = await c.match(url.href); if (oud) return oud;
      const r = await fetch(url.href, { mode: 'cors', credentials: 'omit' });
      if (r.ok) c.put(url.href, r.clone());
      return r;
    }));
  } else if (url.origin === location.origin) {
    e.respondWith(fetch(url.href, { cache: 'no-cache' }).then((r) => {
      if (r.ok) { const k = r.clone(); caches.open(APP).then((c) => c.put(url.pathname, k)); }
      return r;
    }).catch(async () => (await caches.match(url.pathname)) ?? Response.error()));
  }
});
