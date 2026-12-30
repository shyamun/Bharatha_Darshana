// Checks what a reader sees who was here before an update, without a browser.
//
//   node tools/test_update.mjs
//
// Needs Node 18 or newer and nothing else. The real sw.js and the real way of the pages to read a file (assets/js/util.js) run
// here against saved copies and a network that are played in memory. The site as it stands is the update; the version before it
// had an old list, an old picture and an old script.
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const HOST = 'https://reader.test/site/';
const text = (path) => readFile(join(ROOT, path), 'utf8');

let passed = 0;
const failed = [];
const check = (ok, what) => { if (ok) passed += 1; else { failed.push(what); console.log(`  FAILED  ${what}`); } };

// ---- the browser, played ----
const address = (request) => new URL(typeof request === 'string' ? request : request.url, HOST).href.split('#')[0];
class Shelf {
  constructor(net) { this.net = net; this.files = new Map(); }
  async add(request) { const answer = await this.net.fetch(request); if (!answer.ok) throw new TypeError('not saved'); await this.put(request, answer); }
  async put(request, answer) { this.files.set(address(request), new Response(await answer.arrayBuffer())); }
  async match(request, { ignoreSearch } = {}) { const at = address(request); return this.files.get(ignoreSearch ? at.split('?')[0] : at)?.clone(); }
  async delete(request) { return this.files.delete(address(request)); }
  async keys() { return [...this.files.keys()].map((url) => ({ url })); }
}
class Shelves {
  constructor(net) { this.net = net; this.all = new Map(); }
  async open(name) { if (!this.all.has(name)) this.all.set(name, new Shelf(this.net)); return this.all.get(name); }
  async keys() { return [...this.all.keys()]; }
  async delete(name) { return this.all.delete(name); }
  async match(request, { cacheName, ...rest } = {}) {
    for (const [name, shelf] of this.all) if (!cacheName || cacheName === name) { const copy = await shelf.match(request, rest); if (copy) return copy; }
    return undefined;
  }
}
class Net {
  constructor(files) { this.files = files; this.state = 'on'; this.asked = []; }
  fetch = async (request) => {
    if (this.state === 'off') throw new TypeError('Failed to fetch');
    if (this.state === 'hangs') return new Promise(() => {});
    const path = address(request).slice(HOST.length).split('?')[0] || 'index.html';
    this.asked.push(path);
    return Object.hasOwn(this.files, path) ? new Response(this.files[path]) : new Response('', { status: 404 });
  };
}

// A service worker from its source. What sets it apart from the page is only what it can reach.
function worker(code, net, caches) {
  const on = {};
  const self = { addEventListener: (name, fn) => { on[name] = fn; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  class Req extends Request { constructor(at, options) { super(typeof at === 'string' ? new URL(at, HOST) : at, options); } }
  // The four seconds of patience pass at once.
  const box = vm.createContext({ self, caches, fetch: net.fetch, URL, Request: Req, Response, location: new URL('sw.js', HOST), Promise, setTimeout: (fn, ms, ...rest) => setTimeout(fn, ms / 100, ...rest) });
  box.importScripts = (name) => vm.runInContext(net.files[name], box);
  vm.runInContext(code, box);
  const later = [];
  const run = async (name, extra) => { let answer; on[name]({ waitUntil: (job) => later.push(job), respondWith: (job) => { answer = job; }, ...extra }); return answer; };
  const quiet = async () => { while (later.length) await later.shift(); };
  return {
    quiet,
    start: async () => { await run('install'); await quiet(); await run('activate'); await quiet(); },
    message: async (data) => { await run('message', { data }); await quiet(); },
    fetch: async (at, options = {}) => {
      const request = new Req(at, options.cache ? { cache: options.cache } : {});
      if (options.mode) Object.defineProperty(request, 'mode', { value: options.mode });
      return run('fetch', { request });
    },
  };
}

// ---- two versions of the site ----
const LIST = 'content/list.json';
const LIFE = 'content/lives/jawaharlal-nehru.json';
const PICTURE = 'assets/img/people/jawaharlal-nehru.webp';
const PAPERS = ['index.html', 'assets/js/version.js', 'assets/js/main.js', 'offline-files.js', 'content/i18n/en.json', LIST, LIFE];
const now = Object.fromEntries(await Promise.all(PAPERS.map(async (path) => [path, await text(path)])));
now['offline-files.js'] = now['offline-files.js'].replace(/self\.FILES = \[[^\]]*\]/, `self.FILES = ${JSON.stringify(['./', ...PAPERS, PICTURE].filter((x) => x !== 'offline-files.js'))}`);
now[PICTURE] = 'new picture';
const VERSION = now['assets/js/version.js'].match(/'(\w+)'/)[1];
const before = { ...now, [PICTURE]: 'old picture', 'assets/js/main.js': 'old script', [LIST]: now[LIST].replaceAll(', "life": 1', '') };
delete before[LIFE];
for (const name of ['assets/js/version.js', 'offline-files.js']) before[name] = now[name].replaceAll(VERSION, 'be4be4be4be4');
check(before[LIST] !== now[LIST] && now['offline-files.js'].includes(`'${VERSION}'`), 'the two versions differ, and both files name the same version');

const NOW_WORKER = await text('sw.js');
// The rule that the versions up to 0.20 had. It is still at work on the devices of all who were here in those days, until the
// new one has taken its place. It hands out text and pictures as they were saved, whatever is online.
const OLD_WORKER = `
importScripts('offline-files.js');
const NAME = 'bharatha-' + self.VERSION;
self.addEventListener('install', (event) => event.waitUntil(caches.open(NAME).then((cache) => Promise.all(self.FILES.map((file) => cache.add(new Request(file)).catch(() => null))))));
self.addEventListener('activate', () => {});
const fresh = (path) => path.endsWith('/') || path.includes('/i18n/') || path.includes('/search/') || /\\.(html|js|css|webmanifest)$/.test(path);
self.addEventListener('fetch', (event) => {
  const { request } = event;
  event.respondWith((async () => {
    const cache = await caches.open(NAME);
    const saved = () => cache.match(request, { ignoreSearch: true });
    const load = async () => { const response = await fetch(request); if (response.ok) cache.put(request, response.clone()); return response; };
    if (fresh(new URL(request.url).pathname)) { try { return await load(); } catch (error) { const copy = await saved(); if (copy) return copy; throw error; } }
    const copy = await saved();
    if (!copy) return load();
    event.waitUntil(load().catch(() => null));
    return copy;
  })());
});`;

// The page of the version now online. Each call is a new visit, with nothing kept in memory.
globalThis.document = { documentElement: {} };
let visits = 0;
async function visit(via, caches) {
  globalThis.caches = caches;
  globalThis.fetch = (at, options) => via.fetch(at, options);
  await via.fetch('./', { mode: 'navigate' }).then((x) => x.text());
  await via.fetch('assets/js/version.js').then((x) => x.text());        // main.js imports it
  visits += 1;
  return (await import(`../assets/js/util.js?visit=${visits}`)).getJSON;
}
const say = async (answer) => (await answer).text();
const whole = (list) => list.people['jawaharlal-nehru'].life === 1;

for (const [name, code] of [['0.20 or older', OLD_WORKER], ['this version or later', NOW_WORKER]]) {
  const who = `a reader who was here with ${name}`;
  const net = new Net(before);
  const caches = new Shelves(net);
  const old = worker(code, net, caches);
  await old.start();
  check((await caches.keys()).join() === (code === OLD_WORKER ? 'bharatha-be4be4be4be4' : 'bharatha-whole-be4be4be4be4'), `${who} has one saved copy: ${await caches.keys()}`);

  net.files = now;                                       // the update goes online
  let getJSON = await visit(old, caches);
  check(whole(await getJSON(LIST)), `${who} gets the new list on the first visit after an update`);
  check((await getJSON(LIFE)).story.length > 2, `${who} gets a file that did not exist before`);
  check(await say(old.fetch('assets/js/main.js')) === now['assets/js/main.js'], `${who} gets the new scripts`);
  if (code === NOW_WORKER) check(await say(old.fetch(PICTURE)) === 'new picture', `${who} gets the new picture on the first visit too`);
  await old.quiet();

  net.state = 'off';                                     // on the train, before the new copy is saved
  getJSON = await visit(old, caches);
  check(!!(await getJSON(LIST)).people['jawaharlal-nehru'], `${who} can still read without internet right after an update`);
  check(!!(await getJSON(LIST)) && !!(await old.fetch(PICTURE)), `${who} still has the pictures without internet`);
  getJSON = await visit(old, caches);
  check(!!(await getJSON(LIST)).people, `${who} can do so a second time: nothing got lost`);
  if (code === NOW_WORKER) check(!whole(await getJSON(LIST)) && await say(old.fetch('assets/js/main.js')) === 'old script', `${who} reads the old version whole without internet: old text with old scripts`);

  net.state = 'on';                                      // the new service worker takes over
  const next = worker(NOW_WORKER, net, caches);
  await next.start();
  check((await caches.keys()).join() === `bharatha-whole-${VERSION}`, `${who} has only the new copy afterwards: ${await caches.keys()}`);
  net.state = 'off';
  getJSON = await visit(next, caches);
  check(whole(await getJSON(LIST)) && (await getJSON(LIFE)).story.length > 2 && await say(next.fetch(PICTURE)) === 'new picture', `${who} reads the new version without internet`);
}

// ---- days without an update ----
{
  const net = new Net(now);
  const caches = new Shelves(net);
  const same = worker(NOW_WORKER, net, caches);
  await same.start();
  const getJSON = await visit(same, caches);
  await same.quiet();
  net.asked.length = 0;
  net.state = 'hangs';
  check(whole(await Promise.race([getJSON(LIST), new Promise((done) => { setTimeout(done, 2000, { people: { 'jawaharlal-nehru': {} } }); })])), 'without an update the text opens from the saved copy at once and does not wait for the network');
  const slow = worker(NOW_WORKER, net, caches);          // a new start on a network that never answers
  const answer = await Promise.race([slow.fetch(LIST).then((x) => x.json()), new Promise((done) => { setTimeout(done, 3000, null); })]);
  check(answer && whole(answer), 'a network that does not answer holds the text back only for a few seconds');
}
{
  const net = new Net(now);                              // a first visit, or a window that may not save anything
  globalThis.caches = undefined;
  globalThis.fetch = net.fetch;
  const { getJSON } = await import('../assets/js/util.js?visit=first');
  check(whole(await getJSON(LIST)), 'a window without saved copies reads from the network');
  check(await getJSON('content/none.json').then(() => false, (error) => /404/.test(error.message)), 'a file that does not exist is an error');
}

// ---- a reader in Kannada ----
{
  const KN = 'content/index.kn.json';
  const site = { ...now, [KN]: 'ಕನ್ನಡ' };
  site['offline-files.js'] = site['offline-files.js'].replace(/self\.TONGUES = \{[^}]*\}/, `self.TONGUES = { kn: ['${KN}'] }`);
  const older = { ...site };
  for (const name of ['assets/js/version.js', 'offline-files.js']) older[name] = site[name].replaceAll(VERSION, 'be4be4be4be4');
  const net = new Net(older);
  const caches = new Shelves(net);
  const first = worker(NOW_WORKER, net, caches);
  await first.start();
  check(!net.asked.includes(KN), 'who reads in English does not load the Kannada files');
  await first.message({ tongue: 'kn' });
  net.state = 'off';
  check(await say(first.fetch(KN)) === 'ಕನ್ನಡ', 'who reads in Kannada can do so without internet');
  net.state = 'on';
  net.files = { ...site, [KN]: 'ಹೊಸ ಕನ್ನಡ' };
  const next = worker(NOW_WORKER, net, caches);
  await next.start();
  net.state = 'off';
  check(await say(next.fetch(KN)) === 'ಹೊಸ ಕನ್ನಡ', 'and has the new version in Kannada after an update, too');
}

console.log(`\n${passed} checks passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
