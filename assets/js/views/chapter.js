// A chapter. First the story of these years with its numbers, the headlines of the time, the events at the
// Centre and in the states, and the background. Only then the two sides: where they agree, the short telling, who belongs where, and who
// wanted what.
import { esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { cite, loadSources, sourceList } from '../cite.js';
import { mapFigure } from '../map.js';
import { agreed, draftNote, duo, eventRow, figures, flipTo, headlines, jump, pageTools, papersOf, para, personCard, sides, storyText, tongue } from '../parts.js';

const MARK = {
  yes: '<circle cx="8" cy="8" r="6" fill="currentColor"/>',
  no: '<path d="m3 3 10 10M13 3 3 13"/>',
  mixed: '<circle cx="8" cy="8" r="6"/><path d="M8 2a6 6 0 0 1 0 12Z" fill="currentColor"/>',
  none: '<path d="M4 8h8"/>',
};
const mark = (v) => `<svg class="mark mark-${v}" viewBox="0 0 16 16" role="img" aria-label="${t(`stand.${v}`)}">${MARK[v]}</svg>`;

export async function chapter(n) {
  const [ch, { people, events, chapters }, { states }, index] = await Promise.all([content(`chapters/${n}`), content('list'), content('states'), content('index'), loadSources(n)]);
  const find = (id) => [`${n}-${id}`, events[`${n}-${id}`]];
  const centre = ch.events.map(find);
  const local = ch.states.map(find);
  const map = await mapFigure(centre.flatMap(([, e]) => e.pins), { caption: t('map.chapter'), whole: true });

  // The pieces are made in reading order, because that is how the sources get their numbers.
  const lead = ch.lead.map((p) => para(p, 'lead')).join('');
  const story = storyText(ch.story);
  const numbers = figures(ch.numbers);
  const { front } = chapters[n];
  const before = ch.before.map((b) => `<li><b>${esc(b.d)}</b><span data-say>${esc(b.t)}${cite(b.s)}</span></li>`).join('');
  const agree = agreed(ch.agree);

  const telling = (side) => `<p class="by">${t(`by.${side}`)}</p>${ch.telling[side].map((p) => para(p)).join('')}${flipTo(side)}`;
  const short = duo('', telling('left'), telling('right'), 'short no-mid');
  const cards = (ids) => `<div class="who-cards">${ids.map((id) => personCard(id, people[id])).join('')}</div>`;
  const camp = (...names) => cards(ch.cast.filter((id) => names.includes(people[id].camp)));
  const who = duo(`<h4>${t('ch.centre')}</h4>${para(ch.who.centre)}${camp('centre')}`,
    `<h4>${t('ch.left')}</h4>${para(ch.who.left)}${camp('left')}`,
    `<h4>${t('ch.right')}</h4>${para(ch.who.right)}${camp('right')}`, 'camps');
  const others = `<div class="in outside-camps" data-keep><h4>${t('ch.outside')}</h4>${para(ch.who.outside)}${camp('outside', 'british')}</div>
    <div class="in outside-camps" data-keep><h4>${t('ch.later')}</h4><p>${t('ch.later.text')}</p>${cards(ch.later)}</div>`;

  let last = '';
  const stands = ch.stands.rows.map((r) => {
    const head = r.side === last ? '' : `<tr class="group group-${r.side}"><th colspan="${ch.stands.cols.length + 1}" scope="colgroup">${t(`camp.${r.side}`)}</th></tr>`;
    last = r.side;
    return `${head}<tr><th scope="row">${esc(r.who)}</th>${r.cells.map((c, i) => `<td data-l="${esc(ch.stands.cols[i])}">${mark(c.v)}<span>${esc(c.t)}${cite(c.s)}</span></td>`).join('')}</tr>`;
  }).join('');
  const used = new Set(ch.stands.rows.flatMap((r) => r.cells.map((c) => c.v)));
  const legend = ['yes', 'no', 'mixed', 'none'].filter((v) => used.has(v)).map((v) => `<span>${mark(v)}${t(`stand.${v}`)}</span>`).join('');
  const next = index.chapters.find((c) => c.n === n + 1);

  return {
    title: ch.title,
    html: `<article${tongue(`chapters/${n}`)}>
      <header class="head"><div class="in"><div class="head-text">
        <p class="crumbs"><a href="#home">${t('nav.home')}</a> <span>${t('ch.of', { n, all: index.chapters.length })}</span></p>
        <h1 tabindex="-1">${esc(ch.title)}</h1><p class="years">${esc(ch.years)}</p>
        ${lead}
        <a class="button" href="#${n}-${ch.events[0]}">${t('ch.start')}${icon('next')}</a>${pageTools(`${t('ch.word')} ${n}: ${ch.title}`)}</div>${map}</div></header>
      ${draftNote(`chapters/${n}`)}${index.chapters.find((c) => c.n === n).growing ? `<p class="draft"><b>${t('ch.growing.word')}</b> ${t('ch.growing.text', { ready: centre.length + local.length })}</p>` : ''}
      ${jump([['story', t('ev.story')], ...(front.length ? [['front', t('ch.front')]] : []), ['events', t('ch.events')], ['in-states', t('ch.states')], ['before', t('ch.before')], ['sides', t('sides.short')], ['sources', t('sources.title')]])}
      <div class="band flow in"><section class="main story" id="story"><h2>${t('ch.story')}</h2>${story}</section>
        <section class="rail" id="numbers" data-keep><h2>${t('ev.numbers')}</h2>${numbers}</section></div>
      ${front.length ? `<section class="band papers" id="front"><div class="in" data-keep><h2>${t('ch.front')}</h2><p class="lede">${t('ch.front.text', { papers: papersOf(front, index.papers) })}</p>${headlines(n, front)}</div></section>` : ''}
      <section class="band wash" id="events"><div class="in"><h2>${t('ch.events')}</h2><p class="lede">${t('ch.events.text')}</p><ol class="rows">${centre.map(([key, e]) => eventRow(key, e)).join('')}</ol></div></section>
      <section class="band" id="in-states"><div class="in"><h2>${t('ch.states')}</h2><p class="lede">${t(local.length ? 'ch.states.text' : 'ch.states.soon')} <a href="#states">${t('ch.states.all')}</a></p>${local.length ? `<ol class="rows">${local.map(([key, e]) => eventRow(key, e, states[e.state].name)).join('')}</ol>` : ''}</div></section>
      <section class="band wash" id="before"><div class="in" data-keep><h2>${t('ch.before')}</h2><p class="lede">${t('ch.before.text')}</p><ol class="before">${before}</ol></div></section>
      ${sides({ text: t('ch.sides.text'), agree, inside: `<div id="short">${short}</div>
        <div class="in sec-head" id="who"><h3>${t('ch.who')}</h3><p class="lede">${t('ch.who.text')}</p></div>${who}${others}
        <div class="band" id="stands"><div class="in" data-keep><h3>${t('ch.stands')}</h3><p class="lede">${t('ch.stands.text')}</p><p class="legend">${legend}</p>
          <table class="stands"><thead><tr><th scope="col">${t('ch.group')}</th>${ch.stands.cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${stands}</tbody></table></div></div>` })}
      ${sourceList()}
      <nav class="pager" aria-label="${t('pager.label')}"><div class="in"><a class="next" href="#${n}-${ch.events[0]}">${icon('next')}<span>${t('pager.first')}</span><b>${esc(centre[0][1].title)}</b><small>${esc(centre[0][1].when)}</small></a>
        ${next ? `<p>${t(next.ready ? 'pager.after' : 'pager.soon', { title: next.title, years: next.years })}</p>` : ''}</div></nav>
    </article>`,
  };
}
