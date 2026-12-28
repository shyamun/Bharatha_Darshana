// Home: all chapters on one screen, a picture for each, then the story itself, one chapter after the other with its numbers and headlines of the time, then the states. The two sides are
// not offered here. They come inside every story, after it has been told.
import { esc, icon } from '../util.js';
import { chapterIcon } from '../chapter-icons.js';
import { content, t } from '../i18n.js';
import { mapFigure } from '../map.js';
import { draftNote, figures, headlines, papersOf, picture, rich } from '../parts.js';

export async function home() {
  const [index, { people, chapters: told }, { states }] = await Promise.all([content('index'), content('list'), content('states')]);
  const faces = index.faces.map(([id, name]) => `<li><a href="#person-${id}"><span class="pic">${picture(people[id])}</span>${esc(name)}</a></li>`).join('');
  const ready = index.chapters.filter((c) => c.ready);
  const growing = ready.filter((c) => c.growing);
  const whole = ready.length - growing.length;
  const papers = (n) => {
    const list = told[n].front.filter((f) => f.home);
    return list.length ? `<div class="papers"><p><b>${t('home.papers')}</b> <span>${papersOf(list, index.papers)}</span></p>${headlines(n, list, false)}</div>` : '';
  };
  const glance = ready.map((c) => `<li><button type="button" data-goto="told-${c.n}">${chapterIcon(c.n)}<span class="years">${esc(c.years)}</span> <b>${esc(c.title)}</b></button></li>`).join('');
  const story = ready.map((c) => `<li id="told-${c.n}" data-keep><header><p class="years">${esc(c.years)}</p><h3><a href="#chapter-${c.n}">${esc(c.title)}</a></h3></header>
    <div class="text">${told[c.n].lead.map((p) => `<p>${rich(p)}</p>`).join('')}<a class="button" href="#chapter-${c.n}">${t('home.open')}${icon('next')}</a></div>
    ${figures(told[c.n].numbers, false)}
    ${papers(c.n)}</li>`).join('');
  const soon = index.chapters.filter((c) => !c.ready).map((c) => `<li><span class="years">${esc(c.years)}</span><div><b>${esc(c.title)}</b><p>${esc(c.about)}</p></div></li>`).join('');
  const pins = Object.entries(states).map(([id, s]) => ({ ...s.pin, n: s.code, label: s.name, href: `#state-${id}` }));
  const map = await mapFigure(pins, { caption: t('states.map'), whole: true });
  const steps = ['story', 'numbers', 'open', 'sides'].map((k) => `<li><b>${t(`how.${k}`)}</b> ${t(`how.${k}.text`)}</li>`).join('');

  return {
    title: '',
    html: `<header class="head hero"><div class="in"><div><h1 tabindex="-1">${t('home.title')}</h1><p class="span">${esc(index.span)}</p></div>
        <div><p class="lead">${t('home.lead')}</p><a class="button" href="#chapter-1">${t('home.start')}${icon('next')}</a></div></div>
        <ul class="faces in" aria-label="${t('home.faces')}">${faces}</ul></header>
      ${draftNote('index')}
      <section class="glance" id="glance" data-keep aria-labelledby="glance-h"><div class="in"><header><h2 id="glance-h">${t('home.glance')}</h2><p>${t('home.glance.text')}</p></header><ol>${glance}</ol></div></section>
      <section class="band" id="chapters"><div class="in"><h2>${t('home.story')}</h2><p class="lede">${t(whole > 1 ? 'home.chapters.many' : 'home.chapters.one', { n: whole })}${growing.map((c) => ` ${t('home.chapters.growing', { n: c.n })}`).join('')}</p><ol class="told">${story}</ol></div></section>
      ${soon ? `<section class="band wash" id="soon"><div class="in"><h2>${t('home.soon')}</h2><ol class="soon">${soon}</ol></div></section>` : ''}
      <section class="band" id="places"><div class="in to-states"><div><h2>${t('home.states')}</h2><p class="lede">${t('home.states.text')}</p><a class="button" href="#states">${t('home.states.open')}${icon('next')}</a></div>${map}</div></section>
      <section class="band wash how"><div class="in"><h2>${t('how.title')}</h2><ol>${steps}</ol></div></section>`,
  };
}
