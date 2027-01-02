// One party or organisation: how it began, what it did in each chapter that is told so far, where it stands today, who was in
// it, and how each side sees it. The pages grow chapter by chapter (EXPAND_THE_STORY.md), so a page says up to which year it is told.
import { esc } from '../util.js';
import { content, t } from '../i18n.js';
import { cite, loadSources, sourceList } from '../cite.js';
import { draftNote, duo, emblem, flipTo, jump, pageTools, para, rich, shortYears, sides, storyText, tag, tongue, whoIsWho } from '../parts.js';

export async function group(id) {
  const { groups, people, events } = await content('list');
  if (!Object.hasOwn(groups, id)) throw new Error(id);
  const [g, index, { parties }, { symbols }] = await Promise.all([content(`groups/${id}`), content('index'), content('parties'), content('symbols'), loadSources('people')]);
  const told = index.chapters.filter((c) => g.chapters[c.n]);
  const bio = para(g.bio, 'lead');              // first, so that the source numbers follow the reading order
  const begin = storyText(g.begin, { name: 'begin' });
  // The events that the story of these years does not mention stand below it, each with its sentence.
  const more = (list) => (list?.length ? `<div class="also"><h3>${t('group.also')}</h3><ul class="steps">${list.map((x) => `<li data-keep><a class="date" href="#${x.e}">${esc(events[x.e].title)}</a><span data-say>${rich(x.t)}${cite(x.s)}</span></li>`).join('')}</ul></div>` : '');
  const years = told.map((c) => `<section class="band" id="years-${c.n}"><div class="in"><h2>${esc(c.years)}</h2><p class="lede"><a href="#chapter-${c.n}">${t('ch.word')} ${c.n}: ${esc(c.title)}</a></p>
      <div class="years-told">${storyText(g.chapters[c.n].story, { name: `years-${c.n}` })}${more(g.chapters[c.n].events)}</div></div></section>`).join('');
  const last = told.at(-1);
  const goesOn = !groups[id].open ? '' : `<p class="draft"><b>${t('ch.growing.word')}</b> ${t('group.told', { year: last.years.split('–').at(-1) })}</p>`;
  const end = storyText(g.end, { name: 'end' });
  const who = whoIsWho([...g.begin, ...told.flatMap((c) => g.chapters[c.n].story), ...g.end], people);
  // The symbols of its parties. One alone stands beside the name. Several stand in a row: those of one party with their years, or
  // the last one of each party with its name.
  const own = Object.values(parties).filter((p) => p.group === id);
  const marks = own.length === 1 ? (own[0].symbols || [own[0].mark]).map((x) => [x?.icon, x?.when]) : own.map((p) => [(p.symbols?.[0] || p.mark)?.icon, p.short || p.name]);
  const there = marks.filter(([name]) => name);
  const row = there.length < 2 ? '' : `<ul class="marks">${there.map(([name, words]) => `<li>${emblem(name, symbols)}<span>${esc(words)}</span></li>`).join('')}</ul>`;
  const view = (side) => `${tag(side)}${para(g[side])}${flipTo(side)}`;
  const seen = sides({ title: t('group.views'), text: t(`group.camp.${groups[id].camp}`), inside: duo('', view('left'), view('right'), 'ask no-mid') });
  return {
    title: g.name,
    html: `<article${tongue(`groups/${id}`)}><header class="head"><div class="in one"><div class="head-text">
      <p class="crumbs"><a href="#parties">${t('nav.parties')}</a> <span>${t('group.word')}</span></p>
      <div class="named">${there.length === 1 ? emblem(there[0][0], symbols) : ''}<div><h1 tabindex="-1">${esc(g.name)}</h1><p class="years">${esc(g.life)}<span>${esc(g.role)}</span></p></div></div>${row}${bio}${pageTools(g.name)}</div></div></header>
      ${draftNote(`groups/${id}`)}${goesOn}
      ${jump([['story', t('group.begin')], ...told.map((c) => [`years-${c.n}`, esc(shortYears(c.years))]), ['end', t('group.end')], ['people', t('ev.people')], ['sides', t('sides.short')], ['sources', t('sources.title')]])}
      <section class="band in story" id="story"><h2>${t('group.begin')}</h2>${begin}</section>${years}
      <section class="band in story" id="end"><h2>${t('group.end')}</h2>${end}</section>
      <section class="band wash" id="people"><div class="in" data-keep><h2>${t('ev.people')}</h2>${who}</div></section>${seen}${sourceList()}</article>`,
  };
}
