// The states: a list of all of them by region, and one page for each with what happened there in every
// chapter, the full stories, and the national events that touched it.
import { esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { cite, sourceList } from '../cite.js';
import { mapFigure } from '../map.js';
import { draftNote, eventRow, jump, pageTools, para, personCard } from '../parts.js';

const storiesOf = (events, id) => Object.entries(events).filter(([, e]) => e.state === id);

export async function states() {
  const [{ regions, states: all }, { events }] = await Promise.all([content('states'), content('list')]);
  const pins = Object.entries(all).map(([id, s]) => ({ ...s.pin, n: s.code, label: s.name, href: `#state-${id}` }));
  const map = await mapFigure(pins, { caption: t('states.map'), whole: true });
  const card = (id) => {
    const s = all[id];
    const told = storiesOf(events, id);
    return `<li><a href="#state-${id}"><b class="code">${s.code}</b><span class="state-name">${esc(s.name)}</span>
      <span class="was">${esc(s.was)}</span>${told.map(([, e]) => `<span class="told">${icon('book')}${esc(e.title)}</span>`).join('')}</a></li>`;
  };
  const groups = regions.map((r) => `<section class="band region" id="region-${r.id}"><div class="in"><h2>${esc(r.name)}</h2><ul class="state-list">${r.states.map(card).join('')}</ul></div></section>`).join('');
  return {
    title: t('nav.states'),
    html: `<header class="head"><div class="in"><div class="head-text"><h1 tabindex="-1">${t('states.title')}</h1><p class="lead">${t('states.lead')}</p><p class="lede">${t('states.how')}</p></div>${map}</div></header>
      ${draftNote()}${jump(regions.map((r) => [`region-${r.id}`, esc(r.name)]))}${groups}`,
  };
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
    const steps = page.chapters[c.n].map((x) => `<li data-keep><b class="date">${esc(x.d)}</b><span data-say>${esc(x.t)}${cite(x.s)}</span></li>`).join('');
    const stories = storiesOf(events, id).filter(([, e]) => e.c === c.n).map(([key, e]) => eventRow(key, e)).join('');
    const near = Object.entries(events).filter(([, e]) => e.c === c.n && e.touches?.includes(id))
      .map(([key, e]) => `<li><a href="#${key}"><span class="when">${esc(e.when)}</span><b>${esc(e.title)}</b>${icon('next')}</a></li>`).join('');
    return `<section class="band" id="years-${c.n}"><div class="in"><h2>${esc(c.years)}</h2><p class="lede"><a href="#chapter-${c.n}">${t('ch.word')} ${c.n}: ${esc(c.title)}</a></p>
      <div class="state-cols${near ? '' : ' one'}"><ol class="steps">${steps}</ol>${near ? `<div class="near"><h3>${t('state.near')}</h3><ul class="links">${near}</ul></div>` : ''}</div></div></section>
      ${stories ? `<section class="wide state-story"><div class="in sec-head"><h3>${t('state.story')}</h3></div>${stories}</section>` : `<div class="in"><p class="no-story">${t('state.nostory')}</p></div>`}`;
  }).join('');
  const who = page.people?.length ? `<section class="band" id="people"><div class="in"><h2>${t('state.people')}</h2><div class="who-cards">${page.people.map((p) => personCard(p, people[p])).join('')}</div></div></section>` : '';
  return {
    title: s.name,
    html: `<article><header class="head"><div class="in"><div class="head-text">
        <p class="crumbs"><a href="#states">${t('nav.states')}</a> <span>${t(`state.${s.kind}`)}</span></p>
        <h1 tabindex="-1">${esc(s.name)}</h1><p class="years">${esc(s.since)}</p>
        ${lead}${pageTools(s.name)}</div>${map}</div></header>
      ${draftNote()}${jump([...ready.map((c) => [`years-${c.n}`, esc(c.years)]), ...(who ? [['people', t('state.people')]] : []), ['sources', t('sources.title')]])}
      ${parts}${who}${sourceList()}</article>`,
  };
}
