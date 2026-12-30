// Everyone who appears on the site, in the order in which the story meets them, and one page for each: the
// life first, for many of them as a whole story, then where the person appears, then how each side sees that life.
import { $, $$, esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { loadSources, sourceList } from '../cite.js';
import { groupList } from './groups.js';
import { draftNote, duo, flipTo, jump, pageTools, para, personCard, picture, rich, sides, storyText, tag, tongue } from '../parts.js';

const CAMPS = ['left', 'centre', 'right', 'outside', 'british'];

export async function people() {
  const [{ people: all, groups: parties }, index] = await Promise.all([content('list'), content('index')]);
  const group = (title, text, first) => {
    const cards = Object.entries(all).filter(([, p]) => (p.first || 0) === first).map(([id, p]) => `<div data-camp="${p.camp}">${personCard(id, p)}</div>`).join('');
    return cards ? `<section class="people-group"><h2>${title}</h2><p>${text}</p><div class="who-cards">${cards}</div></section>` : '';
  };
  const groups = index.chapters.filter((c) => c.ready).map((c) => group(esc(c.years), `<a href="#chapter-${c.n}">${esc(c.title)}</a>`, c.n)).join('') + group(t('ch.later'), t('people.later'), 0);
  const chips = ['all', ...CAMPS].map((c) => `<button type="button" data-filter="${c}" aria-pressed="${c === 'all'}">${t(c === 'all' ? 'people.all' : `camp.${c}`)}</button>`).join('');
  return {
    title: t('nav.people'),
    html: `<header class="head"><div class="in one"><div class="head-text"><h1 tabindex="-1">${t('people.title')}</h1><p class="lead">${t('people.lead')}</p></div></div></header>
      ${draftNote('people')}<div class="in people-list">${groupList(parties)}${groups}
      <div class="only-camp"><p>${t('people.filter')}</p><div class="chips" role="group" aria-label="${t('people.filter')}">${chips}</div></div></div>`,
    ready(main) {
      $('.chips', main).addEventListener('click', (e) => {
        const pick = e.target.closest('[data-filter]')?.dataset.filter;
        if (!pick) return;
        $$('[data-filter]', main).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === pick)));
        $$('[data-camp]', main).forEach((c) => { c.hidden = pick !== 'all' && c.dataset.camp !== pick; });
        $$('.people-group', main).forEach((g) => { g.hidden = !$('[data-camp]:not([hidden])', g); });
      });
    },
  };
}

// The whole life, for those who have one (content/lives/). It is read only on the page of that person, because all lives
// together are half a megabyte. If it cannot be read, the page still stands with the short life and says what is missing.
const ITIHASA = 'https://github.com/shyamun/Indian_History';
function wholeLife(life) {
  const know = life.know.map((k) => `<li><b>${t(`know.${k.k}`)}</b><p data-say>${rich(k.t)}</p></li>`).join('');
  const read = life.read.map((r) => `<li><a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}${icon('out')}</a></li>`).join('');
  return `<div class="band flow in"><section class="main story" id="story"><h2>${t('people.life')}</h2>
      ${storyText([...life.story, { h: t('people.remains'), p: life.remains }], { long: life.story.length > 6 })}
      ${life.from ? `<p class="about-papers">${t('people.life.from')} <a href="${ITIHASA}" target="_blank" rel="noopener">${t('people.life.project')}</a> ${t('people.life.checked')}</p>` : ''}</section>
    <section class="rail" id="know" data-keep><h2>${t('people.know')}</h2><ul class="cards">${know}</ul>
      ${read ? `<h3>${t('people.read')}</h3><p class="lede">${t('people.read.text')}</p><ul class="to-read">${read}</ul>` : ''}</section></div>`;
}

export async function person(id) {
  const [{ people: all }, { events: list, people: short }, { states }] = await Promise.all([content('people'), content('list'), content('states'), loadSources('people')]);
  if (!Object.hasOwn(all, id)) throw new Error(id);
  const p = all[id];
  const life = short[id].life ? await content(`lives/${id}`).catch(() => 'failed') : null;
  const events = Object.entries(list).filter(([, e]) => e.people.includes(id))
    .map(([key, e]) => `<li><a href="#${key}"><span class="when">${esc(e.when)}</span><b>${esc(e.title)}</b>${icon('next')}</a></li>`).join('');
  const places = (short[id].places || [])
    .map((sid) => `<li><a href="#state-${sid}"><span class="when">${t('nav.states')}</span><b>${esc(states[sid].name)}</b>${icon('next')}</a></li>`).join('');
  const credit = p.img ? `<p class="credit">${t('people.picture')}: ${esc(p.img.credit)}, ${esc(p.img.license)}. <a href="${esc(p.img.url)}" target="_blank" rel="noopener">${t('people.original')}</a></p>` : `<p class="credit">${t('people.nopicture')}</p>`;
  const bio = para(p.bio, 'lead');          // first, so that the source numbers follow the reading order
  const whole = !life ? '' : life === 'failed' ? `<section class="band in" id="story"><h2>${t('people.life')}</h2><p class="missing">${t('people.life.failed')}</p></section>` : wholeLife(life);
  // A view is shown only where a source for it was found. If one side is missing, the page says so.
  const view = (side) => `${tag(side)}${p[side] ? para(p[side]) : `<p class="missing">${t(`people.missing.${side}`)}</p>`}${flipTo(side)}`;
  const seen = p.left || p.right ? sides({ title: t('people.views'), text: t(`people.camp.${p.camp}`), inside: duo('', view('left'), view('right'), 'ask no-mid') }) : '';
  return {
    title: p.name,
    html: `<article${tongue(life ? `lives/${id}` : 'people')}><header class="head person"><div class="in"><div class="portrait">${picture(p, 240)}</div><div class="names">
      <p class="crumbs"><a href="#people">${t('nav.people')}</a></p>
      <h1 tabindex="-1" style="--letters:${Math.max(...p.name.split(/[\s-]+/).map((w) => w.length))}">${esc(p.name)}</h1><p class="years">${esc(p.life)}<span>${esc(p.role)}</span></p></div>
      <div class="life">${bio}${pageTools(p.name)}${credit}</div></div></header>
      ${draftNote(life ? `lives/${id}` : 'people')}
      ${whole ? jump([['story', t('people.life')], ...(life === 'failed' ? [] : [['know', t('people.know')]]), ...(events || places ? [['appears', t('people.events')]] : []), ...(seen ? [['sides', t('sides.short')]] : []), ['sources', t('sources.title')]]) : ''}${whole}
      ${events || places ? `<section class="band${whole ? ' wash' : ''}" id="appears"><div class="in"><h2>${t('people.events')}</h2><ul class="links">${events}${places}</ul></div></section>` : ''}${seen}${sourceList()}</article>`,
  };
}
