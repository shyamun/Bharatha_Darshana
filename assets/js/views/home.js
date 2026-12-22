// Home: the painted wall that shows the idea, the choice of side, how to read, the chapters and the states.
import { esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { control } from '../settings.js';
import { draftNote } from '../parts.js';

export async function home() {
  const index = await content('index');
  const { wall } = index;
  const paint = (side) => `<div class="paint paint-${side}" aria-hidden="true"><b><span>${wall.year.slice(0, 2)}</span><span>${wall.year.slice(2)}</span></b></div>`;
  const say = (side) => `<p class="say say-${side}"><span>${t(`wall.${side}`)}</span><q>${esc(wall[side])}</q></p>`;
  const chapters = index.chapters.map((c) => {
    const inside = `<span class="years">${esc(c.years)}</span><span class="ch-title">${esc(c.title)}</span><span class="ch-about">${esc(c.about)}</span>`;
    return c.ready
      ? `<li class="ready"><a href="#chapter-${c.n}">${inside}<span class="go">${t('home.open')}${icon('next')}</span></a></li>`
      : `<li><div>${inside}<span class="later">${t('home.later')}</span></div></li>`;
  }).join('');
  const ready = index.chapters.filter((c) => c.ready).length;
  const steps = ['facts', 'telling', 'hard', 'dispute'].map((k) => `<li><b>${t(`how.${k}`)}</b> ${t(`how.${k}.text`)}</li>`).join('');

  return {
    title: '',
    html: `<section class="hero">
      <div class="in hero-head"><h1 tabindex="-1">${t('home.title')}</h1><p>${t('home.lead')}</p></div>
      <div class="wall" data-keep>${paint('left')}${paint('right')}<i class="edge edge-left"></i><i class="edge edge-right"></i>${say('left')}${say('right')}</div>
      <div class="in choose"><div class="choose-side"><p>${t('home.choose')}</p>${control('side', { cls: 'big' })}</div>
        <a class="button" href="#chapter-1">${t('home.start')}${icon('next')}</a></div></section>
      ${draftNote()}
      <section class="band how"><div class="in"><h2>${t('how.title')}</h2><ul>${steps}</ul></div></section>
      <section class="band chapters" id="chapters"><div class="in"><h2>${t('home.chapters')}</h2><p class="lede">${t(ready > 1 ? 'home.chapters.many' : 'home.chapters.one', { n: ready })}</p><ol>${chapters}</ol></div></section>
      <section class="band to-states"><div class="in"><h2>${t('home.states')}</h2><p class="lede">${t('home.states.text')}</p><a class="button" href="#states">${t('home.states.open')}${icon('next')}</a></div></section>`,
  };
}
