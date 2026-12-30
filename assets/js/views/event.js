// One event, at the Centre or in a state. First the whole story, with what a newspaper printed at the time, its
// numbers and its days, the same for every reader, and what nobody knows for sure. Only then the two sides: where they agree, how the Left, the
// Right, or both tell it, and what each of them would rather not be asked.
import { esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { cite, loadSources, sourceList } from '../cite.js';
import { mapFigure } from '../map.js';
import { agreed, dayList, draftNote, duo, figures, flipTo, jump, pageTools, para, quote, rich, says, sides, storyText, tag, tongue, whoIsWho } from '../parts.js';

export async function event(n, id) {
  const [ch, ev, { people, events }, { papers }] = await Promise.all([content(`chapters/${n}`), content(`events/${n}/${id}`), content('list'), content('index'), loadSources(n)]);
  const { states } = ev.state ? await content('states') : {};
  const group = ev.state ? ch.states : ch.events;      // the stories of the states have their own order
  const at = group.indexOf(id);
  if (at < 0) throw new Error(id);
  const near = [group[at - 1], group[at + 1]].map((x) => x && { id: x, ...events[`${n}-${x}`] });
  const map = await mapFigure(ev.pins);

  // The pieces are made in reading order, because that is how the sources get their numbers.
  const story = storyText(ev.story, { news: ev.news, papers });
  const numbers = figures(ev.facts.numbers);
  const days = dayList(ev.facts.steps);
  const disputed = ev.disputed.map((d) => `<li><b data-say>${esc(d.q)}</b><p data-say>${rich(d.t)}${cite(d.s)}</p></li>`).join('');
  const agree = agreed(ev.agree);

  const slab = (side) => `<p class="by">${t(`by.${side}`)}</p><p class="headline" data-say>${esc(ev.headline[side])}</p><p class="speakers"><b>${t('ev.speaking')}</b> ${esc(ev.speakers[side])}</p>`;
  const answer = (row, side) => `${tag(side)}${says(row[side].by, people)}${para(row[side])}${flipTo(side)}`;
  const rows = ev.tellings.map((row) => duo(`<h3 data-say>${esc(row.q)}</h3>`, answer(row, 'left'), answer(row, 'right'), 'ask')).join('');
  const quotes = (side) => `${tag(side)}${ev.voices[side].map((v) => quote(v, people)).join('')}`;
  const voices = duo(`<h3>${t('ev.voices')}</h3>`, quotes('left'), quotes('right'), 'voices');
  const hard = (side) => `${tag(side)}${ev.hard[side].map((h) => `<div class="hard"><h4 data-say>${esc(h.q)}</h4><p data-say>${rich(h.a)}${cite(h.s)}</p></div>`).join('')}${flipTo(side)}`;
  const hards = duo(`<h3>${t('ev.hard')}</h3><p>${t('ev.hard.text')}</p>`, hard('left'), hard('right'), 'hards');
  const outside = ev.outside.map((o) => `<li><b>${esc(o.who)}</b><p data-say>${rich(o.t)}${cite(o.s)}</p></li>`).join('');

  const label = (e, i) => (ev.state ? states[events[`${n}-${e}`].state] : { name: t('ev.number', { n: i + 1 }), code: i + 1 });
  const ticks = group.map((e, i) => `<a href="#${n}-${e}"${i === at ? ' aria-current="page"' : ''} aria-label="${esc(label(e, i).name)}: ${esc(events[`${n}-${e}`].title)}"><span>${label(e, i).code}</span></a>`).join('');
  const where = ev.state ? `<a href="#state-${ev.state}">${esc(states[ev.state].name)}</a>` : t('ev.of', { n: at + 1, all: group.length });
  const card = (e, cls, words, pic) => `<a class="${cls}" href="#${n}-${e.id}">${pic}<span>${words}</span><b>${esc(e.title)}</b><small>${esc(e.when)}</small></a>`;

  return {
    title: ev.title,
    nav: ev.state ? 'states' : 'home',
    html: `<article${tongue(`events/${n}/${id}`)}>
      <header class="head"><div class="in"><div class="head-text">
        <p class="crumbs"><a href="#chapter-${n}">${t('ch.word')} ${n}: ${esc(ch.title)}</a> <span>${where}</span></p>
        <h1 tabindex="-1">${esc(ev.title)}</h1><p class="years">${esc(ev.when)}<span>${esc(ev.place)}</span></p>
        <p class="lead" data-say>${esc(ev.oneLine)}</p>${pageTools(ev.title)}</div>${map}</div>
        <nav class="ticks in" aria-label="${t(ev.state ? 'ev.all.states' : 'ev.all')}">${ticks}</nav></header>
      ${draftNote(`events/${n}/${id}`)}
      ${jump([['story', t('ev.story')], ['numbers', t('ev.numbers')], ['days', t('ev.days')], ['people', t('ev.people')], ['open', t('ev.disputed')], ['sides', t('sides.short')], ['outside', t('ev.outside')], ['sources', t('sources.title')]])}
      ${ev.care ? `<div class="in"><p class="care"><b>${t('ev.care')}</b> ${esc(ev.care)}</p></div>` : ''}
      <div class="band flow in"><section class="main story" id="story"><h2>${t('ev.story')}</h2>${story}</section>
        <section class="rail" id="numbers" data-keep><h2>${t('ev.numbers')}</h2>${numbers}</section></div>
      <div class="band wash"><div class="flow in"><section class="main" id="days"><h2>${t('ev.days')}</h2>${days}</section>
        <section class="rail" id="people" data-keep><h2>${t('ev.people')}</h2>${whoIsWho(ev.story, people)}</section></div></div>
      <section class="band" id="open"><div class="in" data-keep><h2>${t('ev.disputed')}</h2><ul class="cards many">${disputed}</ul></div></section>
      ${sides({ text: t('sides.text'), agree, inside: `<div id="tellings">${duo('', slab('left'), slab('right'), 'slabs no-mid')}${rows}${voices}${hards}</div>` })}
      <section class="band" id="outside"><div class="in" data-keep><h2>${t('ev.outside')}</h2><p class="lede">${t('ev.outside.text')}</p><ul class="cards many">${outside}</ul></div></section>
      ${sourceList()}
      <nav class="pager" aria-label="${t('pager.label')}"><div class="in">
        ${near[0] ? card(near[0], 'prev', t('pager.prev'), icon('back')) : `<a class="prev" href="#chapter-${n}">${icon('back')}<span>${t('pager.back')}</span><b>${esc(ch.title)}</b></a>`}
        ${near[1] ? card(near[1], 'next', t(ev.state ? 'pager.next.state' : 'pager.next'), icon('next')) : `<a class="next" href="#chapter-${n}">${icon('next')}<span>${t('pager.end')}</span><b>${t('pager.end.text')}</b></a>`}</div></nav>
    </article>`,
  };
}
