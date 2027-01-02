// Pieces of a page that several views share.
import { $, $$, esc, icon } from './util.js';
import { t, language, translated } from './i18n.js';
import { cite, source } from './cite.js';
import { control } from './settings.js';
import { keepPlace } from './place.js';
import { SYMBOLS } from './symbols.js';

export const REPO = 'https://github.com/shyamun/Bharatha_Darshana';
export const ELECTIONS = 'https://shyamun.github.io/india-election-results/';   // the sister site with every result

// A sentence or paragraph with its source numbers. data-say marks what "Listen" reads.
export const para = (block, cls = '') => `<p${cls ? ` class="${cls}"` : ''} data-say>${rich(block.t)}${cite(block.s)}</p>`;

// Text can hold links: {person-id|their name} opens a person, {#address|words} opens any page. The checker knows where
// links are shown (stories, answers, hard questions, disputed, outside, agreed) and refuses them anywhere else.
const LINK = /\{(#?)([a-z0-9-]+)\|([^{}]+)\}/g;
export const rich = (text) => esc(text).replace(LINK, (all, page, to, words) => `<a class="name" href="#${page ? to : `person-${to}`}">${words}</a>`);
const named = (story) => [...new Set(story.flatMap((part) => part.p.flatMap((b) => [...b.t.matchAll(LINK)].filter((m) => !m[1]).map((m) => m[2]))))];

// ---- the first half of a page, the same for every reader: the story, the numbers, the days ----
// The reports of the time stand in the story itself, each after the part it belongs to (at). A long story begins with a list
// of its parts. name: the beginning of their ids, for a page that has more than one story.
const partList = (parts, name) => `<nav class="parts" aria-label="${t('parts.label')}"><ol>${
  parts.map((part, i) => `<li><button type="button" data-goto="${name}-${i + 1}">${esc(part.h)}</button></li>`).join('')}</ol></nav>`;
export const storyText = (parts, { news = [], papers = {}, name = 'part', long = parts.length > 6 } = {}) => (long ? partList(parts, name) : '') + parts.map((part, i) => `<section class="part" id="${name}-${i + 1}" data-keep>
  <header>${part.d ? `<p class="date">${esc(part.d)}</p>` : ''}<h3 data-say>${esc(part.h)}</h3></header>
  <div>${part.p.map((b) => para(b)).join('')}${news.filter((n) => n.at === i + 1).map(cutting).join('')}</div></section>`).join('') + aboutPapers(news, papers);

// A report from a paper of those days, set like a cutting. The words are the paper's own. Only what stands in
// square brackets, and the note below, is ours.
function cutting(n) {
  const paper = source(n.s[0]);
  const [name, day, page] = n.paper || [paper.t, ...paper.d.split(/, (.*)/)];
  const text = n.t.map((words, i) => `<p data-say>${i || !n.from ? '' : `<span class="from">${esc(n.from)}:</span> `}${esc(words).replace(/\[[^\]]+\]/g, '<span class="ours">$&</span>')}${i === n.t.length - 1 ? cite(n.s) : ''}</p>`).join('');
  return `<figure class="cutting" data-keep><figcaption data-say><b>${esc(name)}</b> <span>${esc(day)}</span> <span>${esc(page)}</span></figcaption>
    <blockquote><h4 data-say>${esc(n.h)}</h4>${n.sub ? `<p class="deck">${esc(n.sub)}</p>` : ''}${text}</blockquote>
    ${n.o ? original([n.o.h, n.o.sub, ...n.o.t]) : ''}
    ${n.note ? `<p class="note" data-say><b>${t('news.note')}</b> ${esc(n.note.t)}${cite(n.note.s)}</p>` : ''}
    <a class="printed" href="${esc(paper.u)}" target="_blank" rel="noopener">${t(page ? 'news.page' : 'news.whole')}${icon('out')}</a></figure>`;
}

// What was really said or printed, under its translation.
const original = (lines) => `<details class="original"><summary>${t('original')}${icon('down')}</summary><div lang="en">${lines.filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('')}</div></details>`;

// The names of the papers a list of headlines comes from.
export const papersOf = (list, papers) => {
  const names = [...new Set(list.map((f) => papers[f.paper].name))].map(esc);
  const last = names.pop();
  return names.length ? `${names.join(', ')}${t('ch.front.and')}${last}` : last;
};

// The headlines of the time in rows, each opens its story. all: with the second line of the headline.
export const headlines = (n, list, all = true) => `<ol class="fronts">${list.map((f) => `<li><a href="#${n}-${f.e}"><span class="date">${esc(f.d)}</span><b>${esc(f.h)}</b>${all && f.sub ? `<small>${esc(f.sub)}</small>` : ''}</a></li>`).join('')}</ol>`;

// Which papers these are, and where each of them stood. The key of a paper is the middle of its source ids: n-bc-1942-08-10.
function aboutPapers(news, papers) {
  const keys = [...new Set(news.map((n) => n.s[0].split('-')[1]))].filter((k) => papers[k]);
  return keys.length ? `<p class="about-papers">${t('news.about')} ${keys.map((k) => esc(papers[k].t) + cite(papers[k].s)).join(' ')}</p>` : '';
}

export const figures = (items, sources = true) => `<dl class="figs">${items.map((x) => `<div><dt>${esc(x.k)}</dt>
  <dd class="fig">${esc(x.v)}${sources ? cite(x.s) : ''}</dd>${x.note ? `<dd class="note">${esc(x.note)}</dd>` : ''}</div>`).join('')}</dl>`;

export const dayList = (steps) => `<ol class="steps">${steps.map((s) => `<li data-keep><b class="date">${esc(s.d)}</b><span data-say>${esc(s.t)}${cite(s.s)}</span></li>`).join('')}</ol>`;

export const agreed = (items) => `<ul class="agree">${items.map((a) => `<li data-say>${rich(a.t)}${cite(a.s)}</li>`).join('')}</ul>`;

// Who is who in a story: the people its text names, in the order in which they come.
export const whoIsWho = (story, people) => `<div class="who-cards">${named(story).map((id) => personCard(id, people[id])).join('')}</div>`;

// ---- the second half: the same facts told by the Left, by the Right, or by both ----
// The switch stands here and nowhere else. It stays in view while this part is on the screen.
export const sides = ({ title = t('sides.title'), text, agree, inside }) => `<section class="sides" id="sides">
  <div class="in sides-head"><h2>${title}</h2><p class="lede">${text}</p></div>
  ${agree ? `<div class="in common" id="agree" data-keep><h3>${t('sides.agree')}</h3>${agree}</div>` : ''}
  <div class="choose"><div class="in"><p>${t('side.legend')}</p>${control('side', { cls: 'big' })}</div></div>${inside}</section>`;

const other = { left: 'right', right: 'left' };
export const tag = (side) => `<span class="tag tag-${side}">${t(`side.${side}`)}</span>`;
export const flipTo = (side) => `<button type="button" class="flip flip-${other[side]}" data-flip="${other[side]}">${icon('flip')}<span>${t(`flip.${other[side]}`)}</span></button>`;

// The shape of everything in that part: the question in the middle, the Left on the left, the Right on the
// right. On a phone the three are stacked. The stylesheet hides a side when only one is chosen.
export function duo(middle, left, right, cls = '') {
  return `<div class="duo ${cls}" data-keep><div class="mid">${middle}</div>
    <div class="side L" data-keep><div>${left}</div></div>
    <div class="side R" data-keep><div>${right}</div></div></div>`;
}

// ಜವಾಹರಲಾಲ್ ನೆಹರೂ is ಜನೆ: a letter of Kannada goes with its vowel.
const initials = (name) => { if (/^[\u0c80-\u0cff]/.test(name)) { const k = name.replace(/^(ಮಾಸ್ಟರ್|ಲಾರ್ಡ್|ಶೇಖ್|ಸ್ವಾಮಿ|ಸಂತ|ಸರ್ದಾರ್|ಮಹಂತ) /, '').split(/[ .]+/); return [k[0], k.length > 1 ? k.at(-1) : ''].map((w) => w.match(/^.\p{M}*/u)?.[0].replace(/\u0ccd$/, '') || '').join(''); }
  const w = name.replace(/^(Master|Lord|Sheikh|Swami|Acharya|Sir|Sant|Sardar) /, '').split(' '); return w[0][0] + (w.length > 1 ? w[w.length - 1][0] : ''); };
export const picture = (person, size = 120) => person.img
  ? `<img src="${esc(person.img.src)}" alt="" width="${size}" height="${Math.round(size * 1.2)}" loading="lazy" decoding="async">`
  : `<span class="letters" aria-hidden="true">${esc(initials(person.name))}</span>`;

// The election symbol of a party, or the flag, the emblem or a photograph of a group without one. They stand on white in the dark
// mode too, because many are black lines. full: a picture with a ground of its own colour fills the box. all is content/symbols.json; two symbols of which no picture was found are drawn.
export function emblem(name, all) {
  const pic = all[name];
  if (!pic) return `<span class="emblem drawn"><svg class="symbol" viewBox="0 0 24 24" aria-hidden="true">${SYMBOLS[name]}</svg></span>`;
  return `<span class="emblem${pic.photo || pic.full ? ' full' : ''}"><img src="${esc(pic.src)}" alt="" width="${pic.w}" height="${pic.h}" loading="lazy" decoding="async"></span>`;
}

// A place where a very long name (Namboodiripad) may be divided with a hyphen when a card is narrow.
const soft = (name) => name.replace(/\p{L}{11,}/gu, (w) => w.replace(/^(.{6,}?[aeiouy](?:(?:sh|[^aeiouy])(?=[^aeiouyh]h?[aeiouy]))?)(?=[^aeiouyh]h?[aeiouy].)/, '$1\u00AD'));
export const personCard = (id, person) => `<a class="who-card camp-${person.camp}" href="#person-${id}">
  <span class="pic">${picture(person)}</span><span class="who-name">${esc(soft(person.name))}</span><span class="who-role">${esc(person.role)}</span></a>`;

// Who holds a view: a small picture, the name and the year. A person with a page of their own is a link.
// people is the short list from content/list.json.
const mini = (person) => `<span class="mini camp-${person.camp}" aria-hidden="true">${picture(person, 40)}</span>`;
export const says = (by, people) => (!by?.length ? '' : `<ul class="says" aria-label="${t('ev.says')}">${by.map((b) => {
  const person = people[b.p];
  const words = `<span><b>${esc(person ? person.name : b.n)}</b> <small>${esc(b.w)}</small></span>`;
  return `<li>${person ? `<a href="#person-${b.p}">${mini(person)}${words}</a>` : words}</li>`;
}).join('')}</ul>`);

export const quote = (v, people) => {
  const person = people[v.p];
  const who = `<span><b>${esc(v.who)}</b> ${esc(v.role)}, ${esc(v.when)}</span>`;
  return `<figure class="quote"><blockquote data-say>“${esc(v.text).replace(/( \([^()]*\))?$/, '”$1')}${cite(v.s)}</blockquote>${v.o ? original([`“${v.o}”`]) : ''}<figcaption>${person ? `<a href="#person-${v.p}">${mini(person)}${who}</a>` : who}</figcaption></figure>`;
};

// One line in a list of events: when, what happened, and one number that sticks.
export const eventRow = (key, e, above = '') => `<li class="row" data-keep><p class="when">${above ? `<b class="place">${esc(above)}</b>` : ''}${esc(e.when)}</p>
  <div><h3><a href="#${key}">${esc(e.title)}</a></h3><p class="line">${esc(e.oneLine)}</p></div>
  ${e.num ? `<p class="one-fig"><b>${esc(e.num.v)}</b> ${esc(e.num.k)}</p>` : ''}</li>`;

function reportLink(name) {
  const body = `${t('report.page')}: ${name}\n${t('report.wrong')}:\n\n${t('report.source')}:\n`;
  return `${REPO}/issues/new?title=${encodeURIComponent(`${t('report.title')}: ${name}`)}&body=${encodeURIComponent(body)}`;
}

export function pageTools(name) {
  const framed = window.BD.framed;
  return `<div class="page-tools">
    <button type="button" data-listen hidden>${icon('play')}<span>${t('tool.listen')}</span></button>
    ${framed ? '' : `<button type="button" data-share>${icon('share')}<span>${t('tool.share')}</span></button>
    <button type="button" class="only-laptop" data-print>${icon('print')}<span>${t('tool.print')}</span></button>`}
    <a href="${esc(reportLink(name))}" target="_blank" rel="noopener">${icon('flag')}<span>${t('tool.report')}</span></a></div>`;
}

// file: the content file of the page. In another language the note says that this is a translation, or that there is none yet.
export const draftNote = (file) => `<p class="draft"><b>${t('draft.word')}</b> ${t('draft.text')}${language() === 'en' ? ''
  : translated(file) ? ` ${t('lang.done')} <button type="button" data-lang="en">${t('lang.english')}</button>` : ` <b>${t('lang.missing')}</b>`}</p>`;
// Text that is still in English says so to a screen reader and to the voice that reads aloud.
export const tongue = (file) => (translated(file) ? '' : ' lang="en"');

export const jump = (items, cls = '') => `<nav class="jump ${cls}" aria-label="${t('jump.label')}"><div class="in">${
  items.map(([id, label]) => `<button type="button" data-goto="${id}">${label}</button>`).join('')}</div></nav>`;

// 1942–1947 is 1942–47 in the bar at the top, so that all thirteen chapters fit beside each other.
export const shortYears = (span) => span.replace(/^(\d\d)(\d\d–)\1/, '$1$2');

// ---- lists that fold ----
// A button and a list with the id "fold-" and the same key. The stylesheet says what a closed list still shows. The lists
// that a reader has opened are remembered, so that Back finds the page as it was left.
const opened = new Set();
export const foldClass = (key) => (opened.has(key) ? ' open' : '');
export const foldButton = (key, more, less = more) => `<button type="button" class="fold" data-fold="${key}" aria-expanded="${opened.has(key)}" aria-controls="fold-${key}"><span class="if-shut">${more}</span><span class="if-open">${less}</span>${icon('down')}</button>`;

export function initFolds() {
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-fold]');
    if (!button) return;
    const key = button.dataset.fold;
    const list = $(`#fold-${key}`);
    const open = !opened.has(key);
    const next = open && list.nextElementSibling === button ? $$('li', list).find((li) => !li.offsetParent) : null;
    opened[open ? 'add' : 'delete'](key);
    keepPlace(() => { list.classList.toggle('open', open); button.setAttribute('aria-expanded', String(open)); }, button);
    if (next) $('a', next).focus({ preventScroll: true });     // the rest came in above the button: the Tab key goes on there
  });
}
