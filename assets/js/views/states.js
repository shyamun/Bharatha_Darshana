// The states: one list of them all from A to Z, each with its full stories, and one page for each with what happened
// there in every chapter, the full stories, and the national events that touched it.
import { esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { sourceList } from '../cite.js';
import { mapFigure } from '../map.js';
import { dayList, draftNote, eventRow, foldButton, foldClass, jump, pageTools, para, personCard, tongue } from '../parts.js';

const storiesOf = (events, id) => Object.entries(events).filter(([, e]) => e.state === id);

// "March 1967 to March 1970" is 1967–1970 in a list, so that the years stand under each other.
function years(when) {
  const all = when.match(/\d{4}/g) || [when];
  return all[0] === all.at(-1) ? all[0] : `${all[0]}–${all.at(-1)}`;
}

// The arrow stays on the line of the last word.
const withArrow = (name) => esc(name).replace(/\S+$/, (word) => `<span class="last">${word}${icon('next')}</span>`);

export async function states() {
  const [{ states: all }, { events }] = await Promise.all([content('states'), content('list')]);
  const pins = Object.entries(all).map(([id, s]) => ({ ...s.pin, n: s.code, label: s.name, href: `#state-${id}` }));
  const map = await mapFigure(pins, { caption: t('states.map'), whole: true });
  const row = (id) => {
    const s = all[id];
    const told = storiesOf(events, id);
    const list = told.map(([key, e]) => `<li><a href="#${key}"><span class="when">${esc(years(e.when))}</span><b>${esc(e.title)}</b></a></li>`).join('');
    const count = t(told.length === 1 ? 'states.story' : 'states.stories', { n: told.length });
    return `<li class="state-row" data-keep><div class="state-head"><h3><a href="#state-${id}">${withArrow(s.name)}</a></h3>
      <p class="state-kind"><span class="code">${s.code}</span> ${t(`state.${s.kind}`)}</p><p class="was"><b>${t('states.was')}</b> ${esc(s.was)}</p></div>
      ${list ? `<div class="state-told">${foldButton(id, `${count}<span class="sr">: ${esc(s.name)}</span>`)}<ol class="story-list${foldClass(id)}" id="fold-${id}">${list}</ol></div>` : `<p class="state-told none">${t('states.none')}</p>`}</li>`;
  };
  // A to Z by name. West Bengal ends the list.
  const byLetter = new Map();
  for (const id of Object.keys(all).sort((a, b) => all[a].name.localeCompare(all[b].name, document.documentElement.lang))) {
    const letter = all[id].name[0];
    byLetter.set(letter, [...(byLetter.get(letter) || []), id]);
  }
  const groups = [...byLetter].map(([letter, ids]) => `<section class="letter" id="letter-${letter}"><h2>${letter}</h2><ul class="state-list">${ids.map(row).join('')}</ul></section>`).join('');
  return {
    title: t('nav.states'),
    html: `<header class="head"><div class="in"><div class="head-text"><h1 tabindex="-1">${t('states.title')}</h1><p class="lead">${t('states.lead')}</p><p class="lede">${t('states.how')}</p></div>${map}</div></header>
      ${draftNote('states')}${jump([...byLetter.keys()].map((letter) => [`letter-${letter}`, letter]), 'az-jump')}<div class="in az"><p class="lede">${t('states.order')}</p>${groups}</div>`,
  };
}

// 1942–1947 is 1942–47 in the bar at the top, so that all thirteen chapters fit beside People and Sources.
const short = (span) => span.replace(/^(\d\d)(\d\d–)\1/, '$1$2');

// The national events beside the facts. Delhi has up to 27 in one chapter, so a list of more than six shows its first four.
function nearList(near, key) {
  const long = near.length > 6;
  const rows = near.map(([to, e]) => `<li><a href="#${to}"><span class="when">${esc(e.when)}</span><b>${esc(e.title)}</b>${icon('next')}</a></li>`).join('');
  return `<div class="rail near" data-keep><h3>${t('state.near')}</h3><ul class="links${long ? ` long${foldClass(key)}` : ''}" id="fold-${key}">${rows}</ul>${long ? foldButton(key, t('fold.more', { n: near.length - 4 }), t('fold.less')) : ''}</div>`;
}

export async function state(id) {
  const [{ states: all }, { events, people }, index] = await Promise.all([content('states'), content('list'), content('index')]);
  if (!Object.hasOwn(all, id)) throw new Error(id);
  const s = all[id];
  const page = await content(`states/${id}`);
  const map = await mapFigure(page.pins);
  const lead = para(page.lead, 'lead');          // first, so that the source numbers follow the reading order
  const ready = index.chapters.filter((c) => c.ready && page.chapters[c.n]);
  const parts = ready.map((c) => {
    const steps = dayList(page.chapters[c.n]);
    const stories = storiesOf(events, id).filter(([, e]) => e.c === c.n);
    const near = Object.entries(events).filter(([, e]) => e.c === c.n && e.state !== id && e.touches?.includes(id));
    return `<section class="band" id="years-${c.n}"><div class="in"><h2>${esc(c.years)}</h2><p class="lede"><a href="#chapter-${c.n}">${t('ch.word')} ${c.n}: ${esc(c.title)}</a></p>
      ${stories.length ? `<div class="state-story"><h3>${t(stories.length > 1 ? 'state.stories' : 'state.story')}</h3><ol class="rows">${stories.map(([key, e]) => eventRow(key, e)).join('')}</ol></div>` : ''}
      <div class="flow${near.length ? '' : ' one'}"><div class="main here"><h3>${t('state.facts')}</h3>${steps}${stories.length ? '' : `<p class="no-story">${t('state.nostory')}</p>`}</div>${near.length ? nearList(near, `${id}-${c.n}`) : ''}</div></div></section>`;
  }).join('');
  const who = page.people?.length ? `<section class="band" id="people"><div class="in"><h2>${t('state.people')}</h2><div class="who-cards">${page.people.map((p) => personCard(p, people[p])).join('')}</div></div></section>` : '';
  return {
    title: s.name,
    html: `<article${tongue(`states/${id}`)}><header class="head"><div class="in"><div class="head-text">
        <p class="crumbs"><a href="#states">${t('nav.states')}</a> <span>${t(`state.${s.kind}`)}</span></p>
        <h1 tabindex="-1">${esc(s.name)}</h1><p class="years">${esc(s.since)}</p>
        ${lead}${pageTools(s.name)}</div>${map}</div></header>
      ${draftNote(`states/${id}`)}${jump([...ready.map((c) => [`years-${c.n}`, esc(short(c.years))]), ...(who ? [['people', t('nav.people')]] : []), ['sources', t('sources.title')]])}
      ${parts}${who}${sourceList()}</article>`,
  };
}
