// Small helpers used everywhere.

const root = document.documentElement;
export { root };

const MARKS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => MARKS[c]);

export const $ = (selector, from = document) => from.querySelector(selector);
export const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];

export function debounce(fn, ms) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

// The service worker of version 0.20 and before hands out the text as it was saved on the last visit, also after an update, while
// the code comes new from the network. New code with an old list once left out the whole lives of the people. That worker is still
// on the devices of its readers until the new one has taken its place. So a copy from its shelf (bharatha-<version>) is put aside
// and the file is read again. Only when that fails does the old copy have to do. The new worker (sw.js) sees to this by itself.
const OLD_SHELF = /^bharatha-[0-9a-f]{12}$/;
async function read(url) {
  let old = null;
  try {
    for (const name of await caches.keys()) {
      const copy = OLD_SHELF.test(name) && await caches.match(url, { cacheName: name });
      if (!copy) continue;
      const shelf = await caches.open(name);
      await shelf.delete(url);
      old = { copy, shelf };
    }
  } catch (e) { /* this window has no saved copies */ }
  let answer = null;
  try { answer = await fetch(url, { cache: 'no-cache' }); } catch (e) { if (!old) throw e; }
  if (answer?.ok || !old) return answer;
  await old.shelf.put(url, old.copy.clone()).catch(() => null);
  return old.copy;
}

// Every content file is fetched once and kept while the page is open.
const kept = new Map();
export function getJSON(url) {
  if (!kept.has(url)) {
    const job = read(url).then((res) => {
      if (!res.ok) throw new Error(`${url} (${res.status})`);
      return res.json();
    });
    job.catch(() => kept.delete(url));
    kept.set(url, job);
  }
  return kept.get(url);
}

export function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('on'), 3200);
}

// Icons are drawn here so that no arrow or symbol depends on the reader's fonts.
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>',
  moon: '<path d="M20 14.2A8.4 8.4 0 0 1 9.8 4 8.4 8.4 0 1 0 20 14.2Z"/>',
  device: '<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4a8.6 8.6 0 0 1 0 17.2Z" fill="currentColor"/>',
  auto: '<path d="M3 5.5h12v9H3zM1.5 18h11"/><path d="M17 9h5v10.5h-5z" fill="none"/>',
  laptop: '<path d="M4.5 5.5h15v10h-15zM2 19h20"/>',
  phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2"/><path d="M10.8 18.2h2.4"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 5 5"/>',
  ballot: '<path d="M3.5 12.5h17v8h-17zM7.5 12.5v-9h9v9M7.5 16.5h9"/><path d="m9.8 7.9 1.7 1.7 2.9-3.4"/>',
  home: '<path d="M4 11.2 12 4l8 7.2V20h-5.4v-5.4H9.4V20H4z"/>',
  book: '<path d="M12 6.2C10 4.8 7.4 4.4 4 4.6v13.6c3.4-.2 6 .2 8 1.6 2-1.4 4.6-1.8 8-1.6V4.6c-3.4-.2-6 .2-8 1.6ZM12 6.2v13.6"/>',
  days: '<path d="M4 5.5h16v15H4zM4 10h16M8.5 3v4.5M15.5 3v4.5M7.5 13.5h9M7.5 17h5.5"/>',
  pin: '<path d="M12 21c-3.6-4-6.4-7.6-6.4-11a6.4 6.4 0 0 1 12.8 0c0 3.4-2.8 7-6.4 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  people: '<circle cx="9" cy="8.4" r="3.4"/><path d="M2.8 19.5c.5-3.8 2.8-5.9 6.2-5.9s5.7 2.1 6.2 5.9M15.3 5.3a3.2 3.2 0 0 1 0 6.2M17.3 14c2.2.7 3.5 2.5 3.9 5.5"/>',
  info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.5M12 7.6v.1"/>',
  down: '<path d="M6 9.5l6 6 6-6"/>',
  next: '<path d="M4.5 12h14M13 6.5l5.5 5.5-5.5 5.5"/>',
  back: '<path d="M19.5 12h-14M11 6.5 5.5 12l5.5 5.5"/>',
  out: '<path d="M8 5h11v11M19 5 6 18"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  play: '<path d="M4 9.5v5h3.6l4.9 4v-13l-4.9 4zM16 9.2a4 4 0 0 1 0 5.6M18.6 6.7a7.5 7.5 0 0 1 0 10.6"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" fill="currentColor"/>',
  share: '<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.8" r="2.6"/><circle cx="17.5" cy="18.2" r="2.6"/><path d="m8.3 10.8 6.9-3.7M8.3 13.2l6.9 3.7"/>',
  print: '<path d="M7 9V3.8h10V9M7 17H4V9h16v8h-3M7 14h10v6.2H7z"/>',
  flag: '<path d="M5.5 21V4M5.5 4.6c4-2.3 7.5 2 13 0v9c-5.5 2-9-2.3-13 0"/>',
  flip: '<path d="M4 8.5h14M14 4.5l4 4-4 4M20 15.5H6M10 11.5l-4 4 4 4"/>',
};
export const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
