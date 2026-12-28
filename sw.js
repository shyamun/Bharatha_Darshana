// Lets the site open and read without the internet.
// The list of files is made by tools/make_lists.py (run it after adding or changing a file).
//
// Everything that is saved here belongs to one version of the site. Pages, scripts and styles always come from the network when
// it is there. Text, data, fonts and pictures open from the saved copy at once, but only while the page that asks is of the same
// version. After an update they come from the network too, so that a reader who comes back sees the new site whole on the first
// visit. Without the network the saved copy is used for everything.
importScripts('offline-files.js');            // sets self.FILES and self.VERSION

const NAME = `bharatha-whole-${self.VERSION}`; // up to version 0.20 it was bharatha-<version>, see read() in assets/js/util.js
const MARK = 'assets/js/version.js';
const PATIENCE = 4000;                        // how long to wait for the version online, in milliseconds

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

const isCode = (path) => path.endsWith('/') || /\.(html|js|css|webmanifest)$/.test(path);

// Is the site online the one that is saved here? Asked once for each visit. Without an answer the saved copy counts as right.
// Every page loads the file with its version before it asks for any text. What that file says to the page counts from then on,
// so the text always fits the scripts.
let asked = null;
const isMine = async (answer) => (await answer.text()).match(/'(\w+)'/)[1] === self.VERSION;
function upToDate() {
  asked ??= Promise.race([
    fetch(MARK, { cache: 'no-cache' }).then(isMine),
    new Promise((done) => { setTimeout(done, PATIENCE, true); }),
  ]).catch(() => true);
  return asked;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') { asked = null; upToDate(); }
  event.respondWith((async () => {
    const cache = await caches.open(NAME);
    const saved = () => cache.match(request, { ignoreSearch: true });
    // Files of a newer version are not mixed into the copy saved here. The next service worker saves that version whole.
    const keep = async (answer) => { if (await upToDate()) await cache.put(request, answer); };
    const load = async () => {
      const answer = await fetch(request, { cache: 'no-cache' });
      if (answer.ok && url.pathname.endsWith(MARK)) asked = isMine(answer.clone()).catch(() => true);
      if (answer.ok) event.waitUntil(keep(answer.clone()).catch(() => null));
      return answer;
    };
    if (!isCode(url.pathname) && await upToDate()) {
      const copy = await saved();
      if (copy) {
        event.waitUntil(load().catch(() => null));
        return copy;
      }
    }
    try { return await load(); } catch (error) {
      const copy = await saved() || (request.mode === 'navigate' && await cache.match('./'));
      if (copy && url.pathname.endsWith(MARK)) asked = Promise.resolve(true);
      if (copy) return copy;
      throw error;
    }
  })());
});
