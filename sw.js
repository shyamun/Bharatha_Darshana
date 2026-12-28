// Lets the site open and read without the internet.
// The list of files is made by tools/make_lists.py (run it after adding or renaming a file).
// Pages, scripts, styles, the words of the interface and the index of the search come fresh from the network when it is there,
// and from the saved copy when it is not. (The files of the index only fit each other when they are of the same day.) Text, data, fonts and pictures open from the saved copy at once and are refreshed quietly.
importScripts('offline-files.js');            // sets self.FILES and self.VERSION

const NAME = `bharatha-${self.VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(NAME);
    // One by one, so a single missing file does not stop the rest.
    await Promise.all(self.FILES.map((file) => cache.add(new Request(file, { cache: 'reload' })).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('bharatha-') && n !== NAME).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

const fresh = (path) => path.endsWith('/') || path.includes('/i18n/') || path.includes('/search/') || /\.(html|js|css|webmanifest)$/.test(path);

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(NAME);
    const saved = () => cache.match(request, { ignoreSearch: true });
    const load = async () => {
      const response = await fetch(request);
      if (response.ok) cache.put(request, response.clone());
      return response;
    };
    if (fresh(url.pathname)) {
      try { return await load(); } catch (error) {
        const copy = await saved() || (request.mode === 'navigate' && await cache.match('./'));
        if (copy) return copy;
        throw error;
      }
    }
    const copy = await saved();
    if (!copy) return load();
    event.waitUntil(load().catch(() => null));
    return copy;
  })());
});
