// Everyone who appears on the site, and one page for each: a shared life story, then how each side sees them.
import { $, $$, esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { sourceList } from '../cite.js';
import { draftNote, duo, flipTo, pageTools, para, personCard, picture, tag } from '../parts.js';

const CAMPS = ['left', 'centre', 'right', 'outside', 'british'];

export async function people() {
  const { people: all } = await content('list');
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
  const [{ people: all }, { events: list, people: short }, { states }] = await Promise.all([content('people'), content('list'), content('states')]);
  if (!Object.hasOwn(all, id)) throw new Error(id);
  const p = all[id];
  const events = Object.entries(list).filter(([, e]) => e.people.includes(id))
    .map(([key, e]) => `<li><a href="#${key}"><span class="when">${esc(e.when)}</span><b>${esc(e.title)}</b>${icon('next')}</a></li>`).join('');
  const places = (short[id].places || [])
    .map((sid) => `<li><a href="#state-${sid}"><span class="when">${t('nav.states')}</span><b>${esc(states[sid].name)}</b>${icon('next')}</a></li>`).join('');
  const credit = p.img ? `<p class="credit">${t('people.picture')}: ${esc(p.img.credit)}, ${esc(p.img.license)}. <a href="${esc(p.img.url)}" target="_blank" rel="noopener">${t('people.original')}</a></p>` : `<p class="credit">${t('people.nopicture')}</p>`;
  const bio = para(p.bio, 'lead');          // first, so that the source numbers follow the reading order
  const heading = `<h2><span class="at-both">${t('people.views')}</span><span class="at-left">${t('people.views.left')}</span><span class="at-right">${t('people.views.right')}</span></h2>`;
  // A view is shown only where a source for it was found. If one side is missing, the page says so.
  const view = (side) => `${tag(side)}${p[side] ? para(p[side]) : `<p class="missing">${t(`people.missing.${side}`)}</p>`}${flipTo(side)}`;
  const sides = p.left || p.right ? `<section class="wide">${duo(heading, view('left'), view('right'), 'ask')}</section>` : '';
  return {
    title: p.name,
    html: `<article><header class="head person"><div class="in"><div class="portrait camp-${p.camp}">${picture(p, 240)}</div><div class="names">
      <p class="crumbs"><a href="#people">${t('nav.people')}</a> <span>${t(`camp.${p.camp}`)}</span></p>
      <h1 tabindex="-1">${esc(p.name)}</h1><p class="years">${esc(p.life)}<span>${esc(p.role)}</span></p></div>
      <div class="life">${bio}${pageTools(p.name)}${credit}</div></div></header>
      ${draftNote()}${sides}
      ${events || places ? `<section class="band"><div class="in"><h2>${t('people.events')}</h2><ul class="links">${events}${places}</ul></div></section>` : ''}${sourceList()}</article>`,
  };
}
