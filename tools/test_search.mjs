// Checks the search without a browser: is every sentence in the index, and do questions find the right pages?
//
//   node tools/test_search.mjs
//
// Needs Node 18 or newer and nothing else. How the search bar behaves on a page is tested in tools/test_app.mjs (part "search").
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = async (path) => JSON.parse(await readFile(join(ROOT, path), 'utf8'));

// The module of the site, as it is. It asks for its files with fetch and looks at window.BD when it is loaded.
globalThis.window = { BD: { prefs: {}, choices: {} } };
globalThis.document = { documentElement: { dataset: {} } };
globalThis.fetch = async (url) => { try { const data = await read(url); return { ok: true, json: async () => data }; } catch { return { ok: false, status: 404 }; } };
const { fits, said, search, stretch, unlink, walk, wanted, words } = await import('../assets/js/search.js');

let passed = 0;
const failed = [];
const check = (ok, what) => { if (ok) passed += 1; else { failed.push(what); console.log(`  FAILED  ${what}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- words ----
for (const [text, want] of [
  ['V. P. Singh’s promise', ['vp', 'singh', 'promise']],
  ['B.R.Ambedkar and M. Karunanidhi', ['br', 'ambedkar', 'karunanidhi']],
  ['1,10,806 people, 4.5 per cent, in 1942–47', ['110806', 'people', '4.5', 'per', 'cent', '1942', '47']],
  ['{#1-quit-india|Quit India} and {jawaharlal-nehru|Nehru}', ['quit', 'india', 'nehru']],
  ['Itihāsa, didn’t, “café”', ['itihasa', 'didnt', 'cafe']],
  ['of the and', []],
]) check(same(words(text), want), `words of "${text}": ${words(text)}`);
for (const [text, want] of [['v p singh', ['vp', 'singh']], ['V.P. Singh', ['vp', 'singh']], ['  the   salt ', ['salt']], ['a', []], ['b r ambedkar', ['br', 'ambedkar']]]) check(same(wanted(text), want), `asked "${text}": ${wanted(text)}`);
check(fits('farmers', 'farm') === 1 && fits('farmer', 'farmers') === 1 && fits('farm', 'farm') === 2 && !fits('upper', 'up') && !fits('charm', 'harm'), 'which words fit');
const long = `${'One thing happened after another. '.repeat(12)}Then V. P. Singh spoke of reservations. ${'And it went on for years. '.repeat(12)}`;
check(stretch(long, ['reservations']).startsWith('Then V. P. Singh spoke of reservations.') && stretch(long, ['reservations']).length < 260, `a stretch begins with its sentence: ${stretch(long, ['reservations'])}`);

// ---- the index has every word of every passage, and no other ----
// The words are cut in Python when the index is made and in JavaScript when somebody searches. Here the whole index is made
// once more in JavaScript and compared.
const { files, pages } = await read('content/search/pages.json');
const onDisk = (await readdir(join(ROOT, 'content/search'))).filter((f) => f !== 'pages.json').map((f) => f.slice(0, -5)).sort();
check(same(onDisk, files.split(' ').sort()), 'pages.json names every file of the index');
const [{ people }, { sections }, { states }, { chapters }] = await Promise.all(['people', 'about', 'states', 'index'].map((x) => read(`content/${x}.json`)));
const made = new Map();
let n = 0;
let empty = 0;
const add = (text) => { for (const word of new Set(words(text))) { if (!made.has(word)) made.set(word, []); made.get(word).push(n); } n += 1; };
for (const [address, , paths] of pages) {
  const [, kind, rest] = address.match(/^(chapter|state|person|\d+)-(.+)$/) || [];
  let data;
  let head;
  if (!kind) { data = { sections }; head = [walk(data, paths.split(' ')[0]).title]; }
  else if (kind === 'person') {
    data = people[rest];
    if (paths.includes('life.')) data = { ...data, life: await read(`content/lives/${rest}.json`) };
    head = [data.name, data.role, people[rest].life];
  } else if (kind === 'chapter') { data = await read(`content/chapters/${rest}.json`); head = [data.title, data.years, `Chapter ${rest}`]; }
  else if (kind === 'state') { data = await read(`content/states/${rest}.json`); head = [states[rest].name, states[rest].was, states[rest].since]; }
  else { data = await read(`content/events/${kind}/${rest}.json`); head = [data.title, data.when, data.place, data.state ? states[data.state].name : '']; }
  add(head[0]);
  add(head.slice(1).join(' '));
  for (const path of paths.split(' ')) {
    const text = unlink(said(walk(data, path)));
    if (!text && address !== 'about') { empty += 1; console.log(`  nothing at ${address} ${path}`); }
    add(text);
  }
}
check(!empty, `${empty} passages of the index lead to nothing`);
const index = new Map();
for (const name of onDisk) {
  for (const [word, steps] of Object.entries(await read(`content/search/${name}.json`))) {
    let at = 0;
    index.set(word, steps.split(' ').map((step) => { at += parseInt(step, 36); return at; }));
    if (!(word.startsWith(name) && (name.length === 2 || !files.split(' ').includes(word.slice(0, 2))))) check(false, `"${word}" is in the wrong file, ${name}`);
  }
}
check(made.size === index.size, `the index has ${index.size} words, the pages have ${made.size}`);
let wrong = 0;
for (const [word, at] of made) if (!same(at, index.get(word))) { wrong += 1; if (wrong < 6) console.log(`  "${word}" stands in ${at.length} passages, the index has ${index.get(word)?.length}`); }
check(!wrong, `${wrong} words lead to the wrong passages`);

// Nothing is left out: every piece of text in the files of the chapters and events is a passage. The words in the head of a page and the
// names above an answer are not passages.
const NOT_TEXT = /\.(pins|by|cols|when|place|title|years)(\.|$)/;
const every = (x, path = '') => (typeof x === 'string' ? [[path, x]] : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => every(v, `${path}.${k}`)) : []);
const covered = async (address, data, paths) => {
  const list = paths.split(' ');
  const text = list.map((p) => said(walk(data, p))).join('\n');
  for (const [path, words1] of every(data)) if (words1.length > 20 && words1.includes(' ') && !NOT_TEXT.test(path) && !text.includes(words1)) return `${address}${path}: ${words1.slice(0, 60)}`;
  return null;
};
for (const [address, , paths] of pages) {
  const [, kind, rest] = address.match(/^(chapter|\d+)-(.+)$/) || [];
  if (!kind) continue;
  const lost = await covered(address, await read(kind === 'chapter' ? `content/chapters/${rest}.json` : `content/events/${kind}/${rest}.json`), paths);
  if (lost) check(false, `the search does not know ${lost}`);
}
const told = chapters.filter((c) => c.ready).length;
check(pages.filter(([a]) => a.startsWith('chapter-')).length === told && pages.filter(([a]) => a.startsWith('person-')).length === Object.keys(people).length && pages.filter(([a]) => a.startsWith('state-')).length === Object.keys(states).length, 'every chapter, person and state is in the index');

// ---- questions ----
const top = async (text, tab, count = 3) => (await search(text)).hits.filter((x) => x.page.tabs.includes(tab)).slice(0, count).map((x) => x.page.address);
for (const [text, tab, address] of [
  ['Kharsawan', 'c', '2-kharsawan-1948'], ['Indira Gandhi', 'p', 'person-indira-gandhi'], ['v p singh', 'p', 'person-v-p-singh'], ['V. P. Singh', 'p', 'person-v-p-singh'],
  ['Phailin', 's', 'state-odisha'], ['Phailin', 'p', 'person-naveen-patnaik'], ['Aayirathil Oruvan', 'p', 'person-jayalalithaa'], ['Wikipedia', 'a', 'about'], ['Kerala', 's', 'state-kerala'],
  ['quit india', 'c', '1-quit-india'], ['diviseema', 's', 'state-andhra-pradesh'],
]) { const got = await top(text, tab); check(got.includes(address), `"${text}" should find ${address}, finds ${got}`); }
const slip = await search('sreeramulu');
check(same(slip.swapped, [['sreeramulu', 'sriramulu']]) && slip.hits.some((x) => x.page.address === 'person-potti-sriramulu'), `another spelling leads to Sriramulu: ${JSON.stringify(slip.swapped)}`);
check((await search('qqzzxx')).hits.length === 0, 'a word that is nowhere finds nothing');
const both = await search('salt march');
check(both.hits.every((x) => x.places.length || x.score > 0), 'every hit has a place or a title');

console.log(`\n${pages.length} pages, ${n} passages, ${made.size} words. ${passed} checks passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
