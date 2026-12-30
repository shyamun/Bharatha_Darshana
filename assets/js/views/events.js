// The events: all of them in one list, in the order of the days, each with its date, its title and what happened in three
// sentences (content/synopses/). The bar with the years stays in view and leads to every chapter, and the years under the
// name of a chapter lead to each of its years.
import { $, $$, esc } from '../util.js';
import { content, t } from '../i18n.js';
import { covered } from '../place.js';
import { draftNote, eventRow, jump, shortYears } from '../parts.js';

export async function events() {
  const [index, { events: all }, { states }] = await Promise.all([content('index'), content('list'), content('states')]);
  const ready = index.chapters.filter((c) => c.ready);
  const told = await Promise.all(ready.map((c) => content(`synopses/${c.n}`)));
  const row = (key, synopsis) => {
    const e = all[key];
    return eventRow(key, { ...e, oneLine: synopsis, num: null }, e.state ? states[e.state].name : '');
  };
  const parts = ready.map((c, i) => {
    const years = Object.entries(told[i].years);
    const count = years.reduce((sum, [, list]) => sum + Object.keys(list).length, 0);
    return `<section class="band ev-chapter" id="ev-${c.n}"><div class="in">
      <h2>${esc(c.years)}</h2><p class="lede"><a href="#chapter-${c.n}">${t('ch.word')} ${c.n}: ${esc(c.title)}</a> <span>${t('events.count', { n: count })}</span></p>
      <p class="to-year" role="group" aria-label="${t('events.years')}">${years.map(([year]) => `<button type="button" data-goto="ev-${c.n}-${year}">${year}</button>`).join('')}</p>
      ${years.map(([year, list]) => `<section class="year" id="ev-${c.n}-${year}" aria-label="${year}"><p class="year-mark" aria-hidden="true">${year}</p>
        <ol class="rows">${Object.entries(list).map(([id, synopsis]) => row(`${c.n}-${id}`, synopsis)).join('')}</ol></section>`).join('')}</div></section>`;
  }).join('');
  return {
    title: t('nav.events'),
    html: `<header class="head"><div class="in one"><div class="head-text"><h1 tabindex="-1">${t('events.title')}</h1><p class="lead">${t('events.lead', { n: Object.keys(all).length })}</p></div></div></header>
      ${draftNote('synopses/1')}${jump(ready.map((c) => [`ev-${c.n}`, esc(shortYears(c.years))]), 'years-jump')}<div class="all-events">${parts}</div>`,
    ready: followYears,
  };
}

// The bar marks the chapter that is on the screen, and moves so that its years can be seen.
function followYears(main) {
  const bar = $('.years-jump .in', main);
  const buttons = $$('button', bar);
  const chapters = $$('.ev-chapter', main);
  let marked = null;
  let waiting = false;
  const look = () => {
    waiting = false;
    if (!bar.isConnected) { window.removeEventListener('scroll', later); return; }
    if (!bar.offsetParent) return;                       // the results of a search are on the screen instead
    const line = covered() + 90;
    const now = buttons[chapters.filter((el) => el.getBoundingClientRect().top <= line).length - 1] || null;
    if (now === marked) return;
    marked?.removeAttribute('aria-current');
    marked = now;
    if (!now) return;
    now.setAttribute('aria-current', 'true');
    const [a, b] = [now.getBoundingClientRect(), bar.getBoundingClientRect()];
    bar.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: 'smooth' });
  };
  const later = () => { if (!waiting) { waiting = true; requestAnimationFrame(look); } };
  window.addEventListener('scroll', later, { passive: true });
  later();
}
