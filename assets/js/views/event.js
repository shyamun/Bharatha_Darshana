// One event, at the Centre or in a state: the facts first, then the telling or tellings, then what each
// side finds hard, who does not fit the line, what is still disputed, and the sources.
import { esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { cite, sourceList } from '../cite.js';
import { mapFigure } from '../map.js';
import { draftNote, duo, flipTo, jump, pageTools, para, personCard, quote, says, tag } from '../parts.js';

export async function event(n, id) {
  const [ch, ev, { people, events }] = await Promise.all([content(`chapters/${n}`), content(`events/${n}/${id}`), content('list')]);
  const { states } = ev.state ? await content('states') : {};
  const group = ev.state ? ch.states : ch.events;      // the stories of the states have their own order
  const at = group.indexOf(id);
  if (at < 0) throw new Error(id);
  const near = [group[at - 1], group[at + 1]].map((x) => x && { id: x, ...events[`${n}-${x}`] });
  const map = await mapFigure(ev.pins);

  const steps = ev.facts.steps.map((s) => `<li data-keep><b class="date">${esc(s.d)}</b><span data-say>${esc(s.t)}${cite(s.s)}</span></li>`).join('');
  const numbers = (ev.facts.numbers || []).map((x) => `<div><dt>${esc(x.k)}</dt><dd><b>${esc(x.v)}</b>${cite(x.s)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</dd></div>`).join('');
  const agree = ev.agree.map((a) => `<li data-say>${esc(a.t)}${cite(a.s)}</li>`).join('');

  const slab = (side) => `<p class="by">${t(`by.${side}`)}</p><p class="headline" data-say>${esc(ev.headline[side])}</p><p class="speakers"><b>${t('ev.speaking')}</b> ${esc(ev.speakers[side])}</p>`;
  const answer = (row, side) => `${tag(side)}${says(row[side].by, people)}${para(row[side])}${flipTo(side)}`;
  const rows = ev.tellings.map((row) => duo(`<h3 data-say>${esc(row.q)}</h3>`, answer(row, 'left'), answer(row, 'right'), 'ask')).join('');
  const quotes = (side) => `${tag(side)}${ev.voices[side].map((v) => quote(v, people)).join('')}`;
  const hard = (side) => `${tag(side)}${ev.hard[side].map((h) => `<div class="hard"><h4 data-say>${esc(h.q)}</h4><p data-say>${esc(h.a)}${cite(h.s)}</p></div>`).join('')}${flipTo(side)}`;
  const outside = ev.outside.map((o) => `<li><b>${esc(o.who)}</b><p data-say>${esc(o.t)}${cite(o.s)}</p></li>`).join('');
  const disputed = ev.disputed.map((d) => `<li><b data-say>${esc(d.q)}</b><p data-say>${esc(d.t)}${cite(d.s)}</p></li>`).join('');
  const who = events[`${n}-${id}`].people.map((p) => personCard(p, people[p])).join('');
  const headline = (e) => `<em class="only-left">${esc(e.headline.left)}</em><em class="only-right">${esc(e.headline.right)}</em>`;
  const label = (e, i) => (ev.state ? states[events[`${n}-${e}`].state] : { name: t('ev.number', { n: i + 1 }), code: i + 1 });
  const ticks = group.map((e, i) => `<a href="#${n}-${e}"${i === at ? ' aria-current="page"' : ''} aria-label="${esc(label(e, i).name)}: ${esc(events[`${n}-${e}`].title)}"><span>${label(e, i).code}</span></a>`).join('');
  const where = ev.state ? `<a href="#state-${ev.state}">${esc(states[ev.state].name)}</a>` : t('ev.of', { n: at + 1, all: group.length });

  return {
    title: ev.title,
    nav: ev.state ? 'states' : 'home',
    html: `<article>
      <header class="head"><div class="in"><div class="head-text">
        <p class="crumbs"><a href="#chapter-${n}">${t('ch.word')} ${n}: ${esc(ch.title)}</a> <span>${where}</span></p>
        <h1 tabindex="-1">${esc(ev.title)}</h1><p class="years">${esc(ev.when)}<span>${esc(ev.place)}</span></p>
        <p class="lead" data-say>${esc(ev.oneLine)}</p>${pageTools(ev.title)}</div>${map}</div>
        <nav class="ticks in" aria-label="${t(ev.state ? 'ev.all.states' : 'ev.all')}">${ticks}</nav></header>
      ${draftNote()}
      ${jump([['facts', t('ev.facts')], ['tellings', t('ev.tellings')], ['hard', t('ev.hard')], ['outside', t('ev.outside')], ['disputed', t('ev.disputed')], ['people', t('ev.people')], ['sources', t('sources.title')]])}
      ${ev.care ? `<div class="in"><p class="care"><b>${t('ev.care')}</b> ${esc(ev.care)}</p></div>` : ''}
      <section class="band facts" id="facts"><div class="in"><h2>${t('ev.facts')}</h2><p class="lede">${t('ev.facts.text')}</p>
        <div class="fact-cols${numbers ? '' : ' one'}"><ol class="steps">${steps}</ol>${numbers ? `<div class="ledger" data-keep><h3>${t('ev.numbers')}</h3><dl>${numbers}</dl></div>` : ''}</div>
        <div class="agree-box" data-keep><h3>${t('ev.agree')}</h3><ul class="agree">${agree}</ul></div></div></section>
      <section class="wide" id="tellings">${duo(`<h2>${t('ev.tellings')}</h2><p>${t('ev.tellings.text')}</p>`, slab('left'), slab('right'), 'slabs')}
        ${rows}${duo(`<h3>${t('ev.voices')}</h3>`, quotes('left'), quotes('right'), 'voices')}</section>
      <section class="wide" id="hard">${duo(`<h2>${t('ev.hard')}</h2><p>${t('ev.hard.text')}</p>`, hard('left'), hard('right'), 'hards')}</section>
      <section class="band" id="outside"><div class="in" data-keep><h2>${t('ev.outside')}</h2><p class="lede">${t('ev.outside.text')}</p><ul class="cards">${outside}</ul></div></section>
      <section class="band" id="disputed"><div class="in" data-keep><h2>${t('ev.disputed')}</h2><p class="lede">${t('ev.disputed.text')}</p><ul class="cards two">${disputed}</ul></div></section>
      <section class="band" id="people"><div class="in" data-keep><h2>${t('ev.people')}</h2><div class="who-cards">${who}</div></div></section>
      ${sourceList()}
      <nav class="pager" aria-label="${t('pager.label')}"><div class="in">
        ${near[0] ? `<a class="prev" href="#${n}-${near[0].id}">${icon('back')}<span>${t('pager.prev')}</span><b>${esc(near[0].title)}</b>${headline(near[0])}</a>` : `<a class="prev" href="#chapter-${n}">${icon('back')}<span>${t('pager.back')}</span><b>${esc(ch.title)}</b></a>`}
        ${near[1] ? `<a class="next" href="#${n}-${near[1].id}"><span>${t(ev.state ? 'pager.next.state' : 'pager.next')}</span><b>${esc(near[1].title)}</b>${headline(near[1])}${icon('next')}</a>` : `<a class="next" href="#chapter-${n}"><span>${t('pager.end')}</span><b>${t('pager.end.text')}</b>${icon('next')}</a>`}</div></nav>
    </article>`,
  };
}
