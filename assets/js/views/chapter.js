// A chapter: opening, background, who stands where on the line, the short telling, the events, the table
// of positions, common ground and sources.
import { esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { cite, sourceList } from '../cite.js';
import { mapFigure } from '../map.js';
import { draftNote, duo, flipTo, jump, pageTools, para, personCard, tag } from '../parts.js';

const MARK = {
  yes: '<circle cx="8" cy="8" r="6" fill="currentColor"/>',
  no: '<path d="m3 3 10 10M13 3 3 13"/>',
  mixed: '<circle cx="8" cy="8" r="6"/><path d="M8 2a6 6 0 0 1 0 12Z" fill="currentColor"/>',
  none: '<path d="M4 8h8"/>',
};
const mark = (v) => `<svg class="mark mark-${v}" viewBox="0 0 16 16" role="img" aria-label="${t(`stand.${v}`)}">${MARK[v]}</svg>`;

export async function chapter(n) {
  const [ch, { people }, index] = await Promise.all([content(`chapters/${n}`), content('people'), content('index')]);
  const events = await Promise.all(ch.events.map((id) => content(`events/${n}/${id}`)));
  const map = await mapFigure(events.flatMap((e) => e.pins), { caption: t('map.chapter'), whole: true });
  const camp = (...names) => `<div class="who-cards">${Object.entries(people).filter(([, p]) => names.includes(p.camp)).map(([id, p]) => personCard(id, p)).join('')}</div>`;

  const before = ch.before.map((b) => `<li><b>${esc(b.d)}</b><span data-say>${esc(b.t)}${cite(b.s)}</span></li>`).join('');
  const who = duo(`<h3>${t('ch.centre')}</h3>${para(ch.who.centre)}${camp('centre')}`,
    `<h3>${t('ch.left')}</h3>${para(ch.who.left)}${camp('left')}`,
    `<h3>${t('ch.right')}</h3>${para(ch.who.right)}${camp('right')}`, 'camps');
  const outside = `<div class="in outside-camps" data-keep><h3>${t('ch.outside')}</h3>${para(ch.who.outside)}${camp('outside', 'british')}</div>`;
  const telling = (side) => `<p class="by">${t(`by.${side}`)}</p>${ch.telling[side].map((p) => para(p)).join('')}${flipTo(side)}`;

  const rows = events.map((e) => duo(
    `<p class="when">${esc(e.when)}</p><h3><a href="#${n}-${e.id}">${esc(e.title)}</a></h3><p class="line">${esc(e.oneLine)}</p>`,
    `${tag('left')}<p class="headline">${esc(e.headline.left)}</p>`,
    `${tag('right')}<p class="headline">${esc(e.headline.right)}</p>`, 'row')).join('');

  let last = '';
  const stands = ch.stands.rows.map((r) => {
    const head = r.side === last ? '' : `<tr class="group group-${r.side}"><th colspan="4" scope="colgroup">${t(`camp.${r.side}`)}</th></tr>`;
    last = r.side;
    return `${head}<tr><th scope="row">${esc(r.who)}</th>${r.cells.map((c, i) => `<td data-l="${esc(ch.stands.cols[i])}">${mark(c.v)}<span>${esc(c.t)}${cite(c.s)}</span></td>`).join('')}</tr>`;
  }).join('');
  const used = new Set(ch.stands.rows.flatMap((r) => r.cells.map((c) => c.v)));
  const legend = ['yes', 'no', 'mixed', 'none'].filter((v) => used.has(v)).map((v) => `<span>${mark(v)}${t(`stand.${v}`)}</span>`).join('');
  const agree = ch.agree.map((a) => `<li data-say>${esc(a.t)}${cite(a.s)}</li>`).join('');
  const next = index.chapters.find((c) => c.n === n + 1);

  return {
    title: ch.title,
    html: `<article>
      <header class="head"><div class="in"><div class="head-text">
        <p class="crumbs"><a href="#home">${t('nav.home')}</a> <span>${t('ch.of', { n, all: index.chapters.length })}</span></p>
        <h1 tabindex="-1">${esc(ch.title)}</h1><p class="years">${esc(ch.years)}</p>
        ${ch.lead.map((p) => para(p, 'lead')).join('')}
        <a class="button" href="#${n}-${ch.events[0]}">${t('ch.start')}${icon('next')}</a>${pageTools(`${t('ch.word')} ${n}: ${ch.title}`)}</div>${map}</div></header>
      ${draftNote()}
      ${jump([['events', t('ch.events')], ['short', t('ch.short')], ['who', t('ch.who')], ['stands', t('ch.stands')], ['before', t('ch.before')], ['agree', t('ch.agree')], ['sources', t('sources.title')]])}
      <section class="wide" id="events"><div class="in sec-head"><h2>${t('ch.events')}</h2><p class="lede">${t('ch.events.text')}</p></div>${rows}</section>
      <section class="wide" id="short"><div class="in sec-head"><h2>${t('ch.short')}</h2><p class="lede">${t('ch.short.text')}</p></div>
        ${duo('', telling('left'), telling('right'), 'story no-mid')}</section>
      <section class="wide" id="who"><div class="in sec-head"><h2>${t('ch.who')}</h2><p class="lede">${t('ch.who.text')}</p></div>${who}${outside}</section>
      <section class="band" id="stands"><div class="in" data-keep><h2>${t('ch.stands')}</h2><p class="lede">${t('ch.stands.text')}</p>
        <p class="legend">${legend}</p>
        <table class="stands"><thead><tr><th scope="col">${t('ch.group')}</th>${ch.stands.cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${stands}</tbody></table></div></section>
      <section class="band" id="before"><div class="in" data-keep><h2>${t('ch.before')}</h2><p class="lede">${t('ch.before.text')}</p><ol class="before">${before}</ol></div></section>
      <section class="band" id="agree"><div class="in" data-keep><h2>${t('ch.agree')}</h2><ul class="agree">${agree}</ul></div></section>
      ${sourceList()}
      <nav class="pager" aria-label="${t('pager.label')}"><div class="in"><a class="next" href="#${n}-${ch.events[0]}"><span>${t('pager.first')}</span><b>${esc(events[0].title)}</b>${icon('next')}</a>
        ${next ? `<p>${t(next.ready ? 'pager.after' : 'pager.soon', { title: next.title, years: next.years })}</p>` : ''}</div></nav>
    </article>`,
  };
}
