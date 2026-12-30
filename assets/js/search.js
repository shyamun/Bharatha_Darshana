// The search bar at the top of every tab. It looks through everything the pages of that tab say, not only through their
// titles, and shows the place where the words stand. A place opens its page right there.
// The index is made by tools/make_search.py. It is read only when somebody searches: first the list of pages, then for each
// word the one file with its first letter. The sentences themselves come from the files of the pages that are shown.
import { $, $$, debounce, esc, getJSON, icon, root } from './util.js';
import { content, language, t } from './i18n.js';
import { prefs, setPref } from './settings.js';
import { covered } from './place.js';

const TABS = { home: 'c', events: 'e', states: 's', people: 'p', parties: 'g', about: 'a' };
const FIRST = 10;                    // pages shown at once
const PLACES = 3;                    // places shown for one page
const asked = Object.fromEntries(Object.keys(TABS).map((tab) => [tab, { text: '', shown: FIRST }]));     // kept, so that Back finds the results again

// ---- words. The twin of words() and said() in tools/make_search.py; tools/test_search.mjs compares them ----
const L = 'A-Za-zÀ-ɏḀ-ỿ';
const K = '\\u0c80-\\u0ce5\\u0cf1-\\u0cf3\\u200c\\u200d';             // Kannada: letters, vowel signs, and the two marks without a shape
const WORD = new RegExp(`(?:[${L}]\\.[ \\u00a0]?){2,}|(?:[${K}]{1,4}\\.){2,}|[${K}]+|[0-9]+(?:,[0-9]+)*(?:\\.[0-9]+)?(?![${L}0-9])|[${L}0-9]+(?:[’'][${L}]+)*`, 'g');
const STOP = new Set('a an and are as at be been but by for from had has have he her his in is it its not of on or she that the their there they this to was were which who will with'.split(' ')
  .concat('ಮತ್ತು ಈ ಆ ಅದು ಇದು ಅವು ಇವು ಒಂದು ಅವರು ಅವರ ಅವರನ್ನು ಹಾಗೂ ಅಥವಾ ಆದರೆ ಎಂದು ಎಂಬ ಅದರ ಇದರ ಇದೆ ಇತ್ತು ತಮ್ಮ ಕೂಡ ಎಂದರು'.split(' ')));
const FIELDS = ['d', 'h', 'sub', 'from', 'who', 'role', 'when', 'q', 'k', 'v', 't', 'a', 'text', 'note'];
export const unlink = (text) => text.replace(/\{#?[a-z0-9-]+\|([^{}|]+)\}/g, '$1');
const plain = (piece) => {
  if (/^[\u0c80-\u0cff]/.test(piece)) return piece.normalize('NFC').replace(/[.\u200c\u200d]/g, '');
  const word = piece.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']s$/, '');
  return word.replace(/^\d/.test(word) ? /[’',\s]/g : /[’'.\s]/g, '');
};
const pieces = (text) => [...text.matchAll(WORD)].map((m) => ({ from: m.index, to: m.index + m[0].trimEnd().length, word: plain(m[0]) }));
export const words = (text) => pieces(unlink(text)).map((x) => x.word).filter((word) => word.length > 1 && !STOP.has(word));
const leaves = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(leaves) : x && typeof x === 'object' ? FIELDS.flatMap((k) => (x[k] ? leaves(x[k]) : [])) : []);
export const said = (x) => leaves(x).join(' ');
export const walk = (data, path) => path.split('.').reduce((x, k) => x?.[k], data);

// What somebody typed: "v p singh" means the initials V. P.
const NAMES = 'ಎ ಬಿ ಸಿ ಡಿ ಇ ಎಫ್ ಜಿ ಎಚ್ ಐ ಜೆ ಕೆ ಎಲ್ ಎಂ ಎನ್ ಒ ಪಿ ಆರ್ ಎಸ್ ಟಿ ಯು ವಿ ಡಬ್ಲ್ಯೂ ವೈ'.split(' ').join('|');      // ವಿ ಪಿ ಸಿಂಗ್ means ವಿ.ಪಿ. too
export function wanted(text) {
  const joined = text.replace(new RegExp(`(^|\\s)((?:${NAMES})(?:\\s+(?:${NAMES}))+)(?=\\s|$)`, 'g'), (all, before, letters) => before + letters.replace(/\s+/g, ''))
    .replace(new RegExp(`(^|\\s)([${L}](?:\\s+[${L}])+)(?=\\s|$)`, 'g'), (all, before, letters) => before + letters.replace(/\s+/g, ''));
  return [...new Set(words(joined))];
}

// 2: the very word. 1: a longer word that begins with it (farm, farmers), or the same word without its s. 0: another word.
export function fits(word, want) {
  if (word === want) return 2;
  if (want.length > 2 && word.startsWith(want)) return 1;
  // Kannada bends the end of a word: ಕಾನೂನು, ಕಾನೂನಿನ
  if (want.length > 3 && /[\u0cbf\u0cc1\u0cc2\u0ccd]$/.test(want) && word.startsWith(want.slice(0, -1))) return 1;
  return want.length > 4 && want.endsWith('s') && word === want.slice(0, -1) ? 1 : 0;
}

// ---- the index ----
const shelf = () => `content/search/${language() === 'en' ? '' : `${language()}/`}`;     // every language has an index of its own
let ready = null;
async function theIndex() {
  if (ready?.of === language()) return ready;
  const of = language();
  const { files, pages } = await getJSON(`${shelf()}pages.json`);
  let first = 0;
  const list = pages.map(([address, tabs, paths], order) => {
    const page = { address, tabs, order, title: first, first: first + 2, paths: paths.split(' ') };       // the title, what stands beside it, then the passages
    first += page.paths.length + 2;
    return page;
  });
  ready = { of, pages: list, total: first, files: new Set(files.split(' ')) };
  return ready;
}

// The name of a file has only plain letters: ಕಾ is c95cbe.
export const fileOf = (start) => [...start].map((c) => (c > '\u0c7f' ? c.codePointAt(0).toString(16) : c)).join('');
async function wordsLike(word, { files }) {
  const name = [word.slice(0, 2), word[0]].map(fileOf).find((x) => files.has(x));
  return name ? getJSON(`${shelf()}${name}.json`) : {};
}

function marks(list, total, how) {
  const at = new Uint8Array(total);
  let any = false;
  for (const word of Object.keys(list)) {
    const fit = how(word);
    if (!fit) continue;
    any = true;
    let n = 0;
    for (const step of list[word].split(' ')) { n += parseInt(step, 36); if (at[n] < fit) at[n] = fit; }
  }
  return any ? at : null;
}

// How many letters have to change to turn one word into the other. Stops counting above the limit.
function apart(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...next) > limit) return limit + 1;
    row = next;
  }
  return row[b.length];
}

// Indian names are written in many ways. A word that stands nowhere gives way to the nearest one that does.
function nearest(word, list) {
  if (word.length < 4 || /^\d/.test(word)) return null;
  const limit = word.length > 8 ? 2 : 1;
  let best = null;
  for (const other of Object.keys(list)) {
    const steps = apart(word, other, best ? Math.min(limit, best.steps) : limit);
    const often = list[other].length;
    if (steps <= limit && (!best || steps < best.steps || often > best.often)) best = { word: other, steps, often };
  }
  return best?.word;
}

const weight = (path) => (/^(oneLine|synopsis|lead|bio)/.test(path) ? 4 : /^(life\.)?story|^begin|^end|\.story\./.test(path) ? 3 : /\b(left|right)\b/.test(path) ? 1 : 1.5);

// Every page that has all the words, the best first. First the pages where they stand together, then those where they are spread over the page.
export async function search(text) {
  const index = await theIndex();
  const swapped = [];
  let found = await Promise.all(wanted(text).map(async (word) => {
    const list = await wordsLike(word, index);
    const at = marks(list, index.total, (w) => fits(w, word));
    if (at) return { word, at };
    const other = nearest(word, list);
    if (other) swapped.push([word, other]);
    return { word: other || word, at: other ? marks(list, index.total, (w) => fits(w, other)) : null };
  }));
  if (found.some((x) => x.at)) found = found.filter((x) => x.at || x.word.length > 2);       // "indira ga": the second word is still being typed
  const list = found.map((x) => x.word);
  if (!found.length || found.some((x) => !x.at)) return { words: list, swapped, hits: [] };
  const hits = [];
  for (const page of index.pages) {
    const name = found.map((x) => x.at[page.title]);
    const head = found.map((x, k) => Math.max(name[k], x.at[page.title + 1]));
    const together = [];
    const some = [];
    const seen = head.map(Boolean);
    let sum = 0;
    for (let i = 0; i < page.paths.length; i++) {
      const here = found.map((x) => x.at[page.first + i]);
      const own = here.filter(Boolean).length;
      if (!own) continue;
      here.forEach((v, k) => { if (v) seen[k] = true; });
      const place = { path: page.paths[i], own, i };
      some.push(place);
      if (!here.every((v, k) => v || head[k])) continue;
      together.push(place);
      sum += weight(place.path) * (here.reduce((a, v) => a + (v === 2 ? 1 : v ? 0.5 : 0), 0) / found.length) ** 2;
    }
    const title = head.every(Boolean);
    if (!title && !together.length && !seen.every(Boolean)) continue;
    const spread = !title && !together.length;
    const score = (spread ? -1000 : 0) + (name.every(Boolean) ? 60 : title ? 20 : 0) + name.reduce((a, v) => a + v * 6, 0) + 8 * Math.log2(1 + (spread ? some.length / 4 : sum));
    const places = spread ? some : together;
    const onPage = places.filter((x) => x.path !== 'synopsis');       // the three sentences stand in the tab Events, not on the page itself
    hits.push({ page, score, places: onPage.length ? onPage : places });
  }
  return { words: list, swapped, hits: hits.sort((a, b) => b.score - a.score || a.page.order - b.page.order) };
}

// ---- what a result shows ----
async function dataOf(address, whole) {
  const [, kind, rest] = address.match(/^(chapter|state|person|group|\d+)-(.+)$/) || [];
  if (!kind) return content(address);
  if (kind === 'person') {
    const { people } = await content('people');
    return { ...people[rest], ...(whole ? { life: await content(`lives/${rest}`) } : {}) };
  }
  if (['chapter', 'state', 'group'].includes(kind)) return content(`${kind}s/${rest}`);
  const [event, { years }] = await Promise.all([content(`events/${kind}/${rest}`), content(`synopses/${kind}`)]);
  return { ...event, synopsis: Object.values(years).find((list) => rest in list)?.[rest] };
}

async function headOf(address) {
  const [, kind, rest] = address.match(/^(chapter|state|person|group|\d+)-(.+)$/) || [];
  const [list, { chapters }, { states }] = await Promise.all([content('list'), content('index'), content('states')]);
  if (kind === 'chapter') { const c = chapters.find((x) => x.n === Number(rest)); return { title: c.title, above: `${t('ch.word')} ${c.n} · ${c.years}` }; }
  if (kind === 'state') return { title: states[rest].name, above: t(`state.${states[rest].kind}`), line: `${t('states.was')} ${states[rest].was}` };
  if (kind === 'person') { const p = list.people[rest]; return { title: p.name, above: t('nav.people'), line: p.role }; }
  if (kind === 'group') { const g = list.groups[rest]; return { title: g.name, above: t('group.word'), line: g.role }; }
  const e = list.events[address];
  return { title: e.title, above: [`${t('ch.word')} ${kind}`, e.when, ...(e.state ? [states[e.state].name] : [])].join(' · '), line: e.oneLine };
}

// In which part of its page a passage stands. What a side says is always marked as the telling of that side.
function whereIs(path, data) {
  const [a, b, c] = path.split('.');
  const side = path.match(/\b(left|right)\b/)?.[0];
  if (side && a !== 'who') return t(`by.${side}`);
  const part = (name, x) => `${t(name)} · ${x.d || x.h}`;
  if (a === 'story') return part('ev.story', data.story[b]);
  if (a === 'life') return b === 'story' ? part('people.life', data.life.story[c]) : t(`people.${b}`);
  if (a === 'facts') return b === 'steps' ? part('ev.days', data.facts.steps[c]) : t('ev.numbers');
  if (a === 'chapters') return data.begin ? t('ev.story') : part('state.facts', data.chapters[b][c]);
  if (a === 'begin' || a === 'end') return part(`group.${a}`, data[a][b]);
  if (a === 'sections' || a === 'parties') return '';
  return t({ news: 'home.papers', numbers: 'ev.numbers', before: 'ch.before', disputed: 'ev.disputed', agree: 'sides.agree', tellings: 'sides.title', outside: 'ev.outside', who: 'ch.who', stands: 'ch.stands', care: 'ev.care' }[a] || 'find.short');
}

const marked = (text, list) => {
  let done = 0;
  let out = '';
  for (const x of pieces(text)) {
    if (!list.some((want) => fits(x.word, want))) continue;
    out += `${esc(text.slice(done, x.from))}<mark>${esc(text.slice(x.from, x.to))}</mark>`;
    done = x.to;
  }
  return out + esc(text.slice(done));
};

// The stretch of a passage with the most of the words, from the beginning of a sentence if that is near.
const ROOM = 200;
export function stretch(text, list) {
  if (text.length <= ROOM + 40) return text;
  const hits = pieces(text).map((x) => ({ ...x, want: list.findIndex((want) => fits(x.word, want)) })).filter((x) => x.want >= 0);
  if (!hits.length) return `${text.slice(0, text.lastIndexOf(' ', ROOM))} …`;
  const count = (a) => new Set(hits.filter((x) => x.from >= a.from && x.to <= a.from + ROOM - 40).map((x) => x.want)).size;
  const best = hits.reduce((a, b) => (count(b) > count(a) ? b : a));
  const before = text.slice(0, best.from);
  const ends = [...before.matchAll(/(?:[a-z0-9’”)]{2}|[\u0c80-\u0cff\u200c]{4}[’”)]?)[.?!]”? /g)].at(-1);           // not after initials: V. P. Singh
  const sentence = ends ? ends.index + ends[0].length : 0;
  let from = sentence;
  if (best.from - from > 90) from = text.indexOf(' ', best.from - 60) + 1;
  const to = from + ROOM >= text.length ? text.length : text.lastIndexOf(' ', from + ROOM);
  return `${from && from !== sentence ? '… ' : ''}${text.slice(from, to)}${to < text.length ? ' …' : ''}`;
}

// The story first, then the two sides in turn, so that neither of them stands alone when both have the words.
function choose(places) {
  const best = (list) => list.sort((a, b) => b.own - a.own || a.i - b.i);
  const of = (side) => best(places.filter((x) => x.path.split('.').includes(side) && !x.path.startsWith('who.')));
  const left = of('left');
  const right = of('right');
  const taken = new Set([...left, ...right]);
  const middle = best(places.filter((x) => !taken.has(x)));
  const turns = [];
  for (let i = 0; i < Math.max(left.length, right.length); i++) turns.push(...[left[i], right[i]].filter(Boolean));
  return [...middle, ...turns].slice(0, PLACES);
}

// The date of a passage stands above it already. It is only repeated when the words are in the date.
function textOf(x, list) {
  const whole = unlink(said(x));
  if (!x?.d) return whole;
  const rest = unlink(said({ ...x, d: '' }));
  return pieces(rest).some((y) => list.some((want) => fits(y.word, want))) ? rest : whole;
}

async function result({ page, places }, list) {
  const some = choose(places);
  const data = some.length ? await dataOf(page.address, some.some((x) => x.path.startsWith('life.'))) : null;
  const first = page.paths[0];               // these two pages hold many things, each with a title of its own
  const inside = { about: 'title', parties: 'name' }[page.address];
  const head = inside ? { title: walk(data || await content(page.address), first)[inside], above: t(`nav.${page.address}`) } : await headOf(page.address);
  const lines = some.map((x) => {
    const passage = textOf(walk(data, x.path), list);
    if (!pieces(passage).some((y) => list.some((want) => fits(y.word, want)))) return '';       // a saved copy of the page that is older than the index
    const label = whereIs(x.path, data);
    return `<li><a href="#${page.address}" data-place="${x.path}">${label ? `<b>${esc(label)}</b>` : ''}<span>${marked(stretch(passage, list), list)}</span></a></li>`;
  }).join('');
  const more = places.length - some.length;
  return `<li class="hit" data-keep><p class="when">${esc(head.above)}</p><h3><a href="#${page.address}"${inside ? ` data-place="${first}"` : ''}>${marked(head.title, list)}</a></h3>
    ${lines ? `<ul class="spots">${lines}</ul>` : `<p class="line">${marked(head.line || '', list)}</p>`}
    ${more > 0 ? `<p class="line">${t(more === 1 ? 'find.moreOne' : 'find.more', { n: more })}</p>` : ''}</li>`;
}

async function results(tab) {
  const { text, shown } = asked[tab];
  if (!wanted(text).length) return { count: t('find.longer'), html: '', words: [] };
  const { words: list, swapped, hits } = await search(text);
  const here = hits.filter((x) => x.page.tabs.includes(TABS[tab]));
  // Another tab is only named when it has a page that this one has not: every event is in the tab Chapters too.
  const elsewhere = Object.keys(TABS).map((x) => [x, hits.filter((h) => h.page.tabs.includes(TABS[x]))])
    .filter(([, list]) => list.some((h) => !h.page.tabs.includes(TABS[tab]))).map(([x, list]) => [x, list.length]);
  const items = await Promise.all(here.slice(0, shown).map((x) => result(x, list)));
  const change = swapped.map(([from, to]) => `${t('find.swapped', { from, to })} `).join('');
  const count = change + t(here.length > 1 ? 'find.many' : here.length ? 'find.one' : 'find.none', { n: here.length });
  return {
    count,
    words: list,
    html: `${elsewhere.length ? `<p class="elsewhere">${t(here.length ? 'find.also' : 'find.instead')} ${elsewhere.map(([x, n]) => `<a href="#${x}" data-ask="${x}">${t(`nav.${x}`)} <b>${n}</b></a>`).join(' ')}</p>` : ''}
      ${items.length ? `<ol class="hits">${items.join('')}</ol>` : ''}
      ${here.length > shown ? `<button type="button" class="button" data-more>${t('find.next', { n: Math.min(FIRST, here.length - shown) })}</button>` : ''}`,
  };
}

// ---- the bar on the page of a tab ----
export const withSearch = (tab, view) => async () => {
  const page = await view();
  const { text } = asked[tab];
  const now = text ? await results(tab).catch(() => ({ count: t('find.failed'), html: '' })) : null;
  return {
    ...page,
    html: `<form class="finder" role="search" data-tab="${tab}"><div class="in"><label class="sr" for="find">${t(`find.label.${tab}`)}</label>
        <div class="find-box">${icon('search')}<input id="find" type="search" value="${esc(text)}" placeholder="${t(`find.label.${tab}`)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search">
          <button type="button" class="round" data-clear aria-label="${t('find.clear')}"${text ? '' : ' hidden'}>${icon('close')}</button></div>
        <p class="find-count" role="status">${now ? esc(now.count) : t('find.hint')}</p><div id="found">${now?.html || ''}</div></div></form>
      <div id="tab-page"${text ? ' hidden' : ''}>${page.html}</div>`,
  };
};

let turn = 0;
async function draw(form) {
  const mine = ++turn;
  const { tab } = form.dataset;
  const { text } = asked[tab];
  let now = { count: t('find.hint'), html: '' };
  if (text) { try { now = await results(tab); } catch (error) { now = { count: t('find.failed'), html: '' }; } }
  if (mine !== turn || !form.isConnected) return;
  $('.find-count', form).textContent = now.count;
  $('#found', form).innerHTML = now.html;
  $('[data-clear]', form).hidden = !text;
  $('#tab-page').hidden = !!text;
}

// ---- opening the place that was found ----
let spot = null;            // the passage somebody chose, until its page is there
let toBox = false;          // somebody asked for the search bar from another page

const flat = (text) => text.replace(/\s+/g, ' ').trim();
const shows = (el) => el.getClientRects().length > 0;

async function remember(address, path, list) {
  const data = await dataOf(address, path.startsWith('life.'));
  const x = walk(data, path);
  const lines = x.title && path.startsWith('sections.') ? [x.title] : x.name && path.startsWith('parties.') ? [x.name] : leaves(x).map(unlink);
  const count = (line) => { const here = pieces(line); return list.filter((want) => here.some((y) => fits(y.word, want))).length; };
  const line = lines.reduce((a, b) => (count(b) > count(a) ? b : a), lines[0]);
  return { address, line: flat(line), words: list };
}

// The words themselves are marked too. The text may have links inside, so every piece of text is looked at.
function mark(el, list) {
  const texts = [];
  const all = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (all.nextNode()) if (!all.currentNode.parentElement.closest('.cite')) texts.push(all.currentNode);
  for (const node of texts) {
    const html = marked(node.data, list);
    if (!html.includes('<mark>')) continue;
    const box = document.createElement('span');
    box.innerHTML = html;
    node.replaceWith(...box.childNodes);
  }
}

// Called when a page has been drawn. Says whether it took the reader somewhere.
export function arrive(name, main) {
  const here = spot;
  const box = toBox && $('#find', main);
  spot = null;
  toBox = false;
  if (box) { window.scrollTo({ top: 0, behavior: 'instant' }); box.focus({ preventScroll: true }); return true; }
  if (here?.address !== name) return false;
  const has = $$('p, li, dt, dd, h2, h3, h4, b, span', main).filter((el) => !el.closest('#sources, .jump, .finder, .sr') && flat(el.textContent).includes(here.line));
  const el = has.reduce((a, b) => (!a || b.textContent.length < a.textContent.length || a.contains(b) ? b : a), null);
  if (!el) return false;
  if (!shows(el) && el.closest('.side')) setPref('side', 'both', { save: false });       // it is told by the side that is not showing
  mark(el, here.words);
  el.classList.add('spot');
  el.tabIndex = -1;
  for (let i = 0; i < 3; i++) {          // more than once, because a bar that sticks to the top can appear on the way
    const { top, height } = el.getBoundingClientRect();
    const room = window.innerHeight - covered();
    window.scrollBy({ top: top - covered() - Math.max(24, (room - height) / 3), behavior: 'instant' });
  }
  el.focus({ preventScroll: true });
  return true;
}

const shownNow = () => root.dataset.shown || 'home';       // the first page may have no name in its address

export function initSearch() {
  const later = debounce(draw, 160);
  const ask = (form, text) => { asked[form.dataset.tab] = { text: text.trim() && text, shown: FIRST }; };
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'find') return;
    ask(e.target.form, e.target.value);
    later(e.target.form);
  });
  document.addEventListener('focusin', (e) => { if (e.target.id === 'find') theIndex().catch(() => null); });       // the list of pages is there when the first word is
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('.finder')) return;
    e.preventDefault();
    $('#find').blur();             // puts the keyboard of a phone away
    draw(e.target);
  });
  const clear = (form) => { ask(form, ''); $('#find').value = ''; draw(form); $('#find').focus(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.id === 'find' && e.target.value) { e.preventDefault(); clear(e.target.form); } });
  // Before the listener for all links in main.js, which only opens pages.
  document.addEventListener('click', async (e) => {
    if (e.target.closest('[data-find]')) {
      const tab = $('.menu [aria-current]')?.dataset.nav || 'home';
      toBox = true;
      if (shownNow() === tab) arrive(tab, $('#main'));
      else location.hash = tab;
      return;
    }
    const form = e.target.closest('.finder');
    // A link to a tab opens the tab itself. Only Back, and a link that carries the words along, show results there.
    const to = e.target.closest('a[href^="#"]:not([data-ask], [data-place])')?.getAttribute('href').slice(1);
    if (to in asked && asked[to].text) {
      asked[to] = { text: '', shown: FIRST };
      const bar = shownNow() === to && $('.finder');
      if (bar) { $('#find').value = ''; draw(bar); }
    }
    if (!form) return;
    const { tab } = form.dataset;
    if (e.target.closest('[data-clear]')) { clear(form); return; }
    if (e.target.closest('[data-more]')) {
      const { length } = $$('.hit', form);
      asked[tab] = { ...asked[tab], shown: asked[tab].shown + FIRST };
      await draw(form);
      $(`.hit:nth-child(${length + 1}) h3 a`, form)?.focus({ preventScroll: true });
      return;
    }
    const other = e.target.closest('[data-ask]');
    if (other) { asked[other.dataset.ask] = { text: asked[tab].text, shown: FIRST }; return; }
    const link = e.target.closest('[data-place]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;       // a new tab opens the page at its top
    e.preventDefault();
    e.stopPropagation();
    const address = link.getAttribute('href').slice(1);
    const { words: list } = await search(asked[tab].text);
    spot = await remember(address, link.dataset.place, list).catch(() => null);
    if (address !== shownNow()) { location.hash = address; return; }
    const here = spot;               // the About page is its own result: the search closes and the page stands at that place
    ask(form, '');
    $('#find').value = '';
    await draw(form);
    spot = here;
    arrive(address, $('#main'));
  }, true);
}
