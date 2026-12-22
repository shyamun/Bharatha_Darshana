// The people of the chapter, and one page for each: a shared life story, then how each side sees them.
import { $, $$, esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { sourceList } from '../cite.js';
import { draftNote, duo, flipTo, pageTools, para, personCard, picture, tag } from '../parts.js';

const CAMPS = ['left', 'centre', 'right', 'outside', 'british'];

export async function people() {
  const { people: all } = await content('people');
  const groups = CAMPS.map((camp) => {
    const cards = Object.entries(all).filter(([, p]) => p.camp === camp).map(([id, p]) => personCard(id, p)).join('');
    return cards ? `<section class="people-group group-${camp}" data-camp="${camp}"><h2>${t(`camp.${camp}`)}</h2><p>${t(`camp.${camp}.text`)}</p><div class="who-cards">${cards}</div></section>` : '';
  }).join('');
  const chips = ['all', ...CAMPS].map((c) => `<button type="button" data-filter="${c}" aria-pressed="${c === 'all'}">${t(c === 'all' ? 'people.all' : `camp.${c}`)}</button>`).join('');
  return {
    title: t('nav.people'),
    html: `<section class="band"><div class="in"><h1 tabindex="-1">${t('people.title')}</h1><p class="lead">${t('people.lead')}</p><div class="chips" role="group" aria-label="${t('people.filter')}">${chips}</div></div></section>
      ${draftNote()}<div class="in people-list">${groups}</div>`,
    ready(main) {
      $('.chips', main).addEventListener('click', (e) => {
        const pick = e.target.closest('[data-filter]')?.dataset.filter;
        if (!pick) return;
        $$('[data-filter]', main).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === pick)));
        $$('[data-camp]', main).forEach((g) => { g.hidden = pick !== 'all' && g.dataset.camp !== pick; });
      });
    },
  };
}

export async function person(id) {
  const [{ people: all }, index] = await Promise.all([content('people'), content('index')]);
  if (!Object.hasOwn(all, id)) throw new Error(id);
  const p = all[id];
  const seen = [];
  for (const c of index.chapters.filter((x) => x.ready)) {
    const ch = await content(`chapters/${c.n}`);
    for (const e of await Promise.all(ch.events.map((x) => content(`events/${c.n}/${x}`)))) if (e.people.includes(id)) seen.push(e);
  }
  const events = seen.map((e) => `<li><a href="#${e.chapter}-${e.id}"><span class="when">${esc(e.when)}</span><b>${esc(e.title)}</b>${icon('next')}</a></li>`).join('');
  const credit = p.img ? `<p class="credit">${t('people.picture')}: ${esc(p.img.credit)}, ${esc(p.img.license)}. <a href="${esc(p.img.url)}" target="_blank" rel="noopener">${t('people.original')}</a></p>` : `<p class="credit">${t('people.nopicture')}</p>`;
  const bio = para(p.bio, 'lead');          // first, so that the source numbers follow the reading order
  const heading = `<h2><span class="at-both">${t('people.views')}</span><span class="at-left">${t('people.views.left')}</span><span class="at-right">${t('people.views.right')}</span></h2>`;
  const sides = duo(heading, `${tag('left')}${para(p.left)}${flipTo('left')}`, `${tag('right')}${para(p.right)}${flipTo('right')}`, 'ask');
  return {
    title: p.name,
    html: `<article><header class="head person"><div class="in"><div class="portrait camp-${p.camp}">${picture(p, 240)}</div><div class="names">
      <p class="crumbs"><a href="#people">${t('nav.people')}</a> <span>${t(`camp.${p.camp}`)}</span></p>
      <h1 tabindex="-1">${esc(p.name)}</h1><p class="years">${esc(p.life)}<span>${esc(p.role)}</span></p></div>
      <div class="life">${bio}${pageTools(p.name)}${credit}</div></div></header>
      ${draftNote()}<section class="wide">${sides}</section>
      <section class="band"><div class="in"><h2>${t('people.events')}</h2><ul class="links">${events}</ul></div></section>${sourceList()}</article>`,
  };
}
