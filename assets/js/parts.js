// Pieces of a page that several views share.
import { esc, icon } from './util.js';
import { t } from './i18n.js';
import { cite } from './cite.js';

export const REPO = 'https://github.com/shyamun/Bharatha_Darshana';

// A sentence or paragraph with its source numbers. data-say marks what "Listen" reads.
export const para = (block, cls = '') => `<p${cls ? ` class="${cls}"` : ''} data-say>${esc(block.t)}${cite(block.s)}</p>`;

const other = { left: 'right', right: 'left' };
export const tag = (side) => `<span class="tag tag-${side}">${t(`side.${side}`)}</span>`;
export const flipTo = (side) => `<button type="button" class="flip flip-${other[side]}" data-flip="${other[side]}">${icon('flip')}<span>${t(`flip.${other[side]}`)}</span></button>`;

// The basic shape of the whole site: the shared part in the middle, the Left on the left, the Right on
// the right. On a phone the three are stacked. The stylesheet hides a side when only one is chosen.
export function duo(middle, left, right, cls = '') {
  return `<div class="duo ${cls}" data-keep><div class="mid">${middle}</div>
    <div class="side L" data-keep><div>${left}</div></div>
    <div class="side R" data-keep><div>${right}</div></div></div>`;
}

const initials = (name) => { const w = name.replace(/^(Master|Lord|Sheikh|Swami|Acharya|Sir) /, '').split(' '); return w[0][0] + w[w.length - 1][0]; };
export const picture = (person, size = 120) => person.img
  ? `<img src="${esc(person.img.src)}" alt="" width="${size}" height="${Math.round(size * 1.2)}" loading="lazy" decoding="async">`
  : `<span class="letters" aria-hidden="true">${esc(initials(person.name))}</span>`;

// A place where a very long name (Namboodiripad) may be divided with a hyphen when a card is narrow.
const soft = (name) => name.replace(/\p{L}{12,}/gu, (w) => w.replace(/^(.{6,}?[aeiouy](?:(?:sh|[^aeiouy])(?=[^aeiouyh]h?[aeiouy]))?)(?=[^aeiouyh]h?[aeiouy].)/, '$1\u00AD'));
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
  return `<figure class="quote"><blockquote data-say>${esc(v.text)}${cite(v.s)}</blockquote><figcaption>${person ? `<a href="#person-${v.p}">${mini(person)}${who}</a>` : who}</figcaption></figure>`;
};

// One row in a list of events: the shared part in the middle, a headline on each side.
export const eventRow = (key, e, above = '') => duo(
  `<p class="when">${above ? `<b class="place">${esc(above)}</b>` : ''}${esc(e.when)}</p><h3><a href="#${key}">${esc(e.title)}</a></h3><p class="line">${esc(e.oneLine)}</p>`,
  `${tag('left')}<p class="headline">${esc(e.headline.left)}</p>`,
  `${tag('right')}<p class="headline">${esc(e.headline.right)}</p>`, 'row');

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

export const draftNote = () => `<p class="draft"><b>${t('draft.word')}</b> ${t('draft.text')}</p>`;

export const jump = (items) => `<nav class="jump" aria-label="${t('jump.label')}"><div class="in">${
  items.map(([id, label]) => `<button type="button" data-goto="${id}">${label}</button>`).join('')}</div></nav>`;
