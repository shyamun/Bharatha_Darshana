// The parties and groups of this history: what each of them is, its election symbol, and the events in which it is named. The
// important ones have a page of their own as well (groups.js).
import { $, esc, icon } from '../util.js';
import { content, t } from '../i18n.js';
import { cite, loadSources, sourceList } from '../cite.js';
import { draftNote, emblem, jump, rich, tongue } from '../parts.js';

const PLACES = ['country', 'state', 'past', 'other'];

export async function parties() {
  const [{ parties: all }, { symbols: pictures }, { events: named }, { groups }, { states }] = await Promise.all([content('parties'), content('symbols'), content('named'), content('list'), content('states'), loadSources('parties')]);
  // The symbol of today first, then those that a party had before.
  const mark = (x) => `${esc(x.k)}${x.when ? `, ${esc(x.when)}` : ''}${cite(x.s)}`;
  const symbols = ([now, ...before]) => `<p class="party-symbol"><b>${t('parties.symbol')}</b> ${mark(now)}</p>${before.length ? `<ul class="party-before" aria-label="${t('parties.before')}">${before.map((x) => `<li>${emblem(x.icon, pictures)}<span>${mark(x)}</span></li>`).join('')}</ul>` : ''}`;
  const card = ([id, p]) => {
    const n = named[id].length;
    const shown = p.symbols?.[0] || p.mark;
    return `<li class="party" data-keep>${shown ? emblem(shown.icon, pictures) : `<span class="emblem none">${icon('flag')}</span>`}<div class="party-text">
      <h3>${esc(p.name)}${p.short ? ` <small>${esc(p.short)}</small>` : ''}</h3>
      <p class="when">${[p.life, p.state && states[p.state].name].filter(Boolean).map(esc).join(' · ')}</p>
      ${p.symbols ? symbols(p.symbols) : `<p class="party-symbol">${t(`parties.none.${p.none}`)}${p.mark ? ` ${esc(p.mark.k)}` : ''}</p>`}
      <p data-say>${rich(p.text.t)}${cite(p.text.s)}</p>
      ${Object.hasOwn(groups, p.group || '') ? `<p><a class="party-story" href="#group-${p.group}">${t('parties.story', { name: esc(groups[p.group].name) })}${icon('next')}</a></p>` : ''}
      ${n ? `<details data-party="${id}"><summary>${t(n === 1 ? 'parties.event' : 'parties.events', { n })}</summary></details>` : ''}</div></li>`;
  };
  const part = (place) => {
    const some = Object.entries(all).filter(([, p]) => p.in === place);
    return `<section class="people-group" id="in-${place}"><h2>${t(`parties.${place}`)}</h2><p>${t(`parties.${place}.text`)}</p><ul class="parties">${some.map(card).join('')}</ul></section>`;
  };
  return {
    title: t('parties.title'),
    html: `<article${tongue('parties')}><header class="head"><div class="in one"><div class="head-text"><h1 tabindex="-1">${t('parties.title')}</h1><p class="lead">${t('parties.lead')}</p><p class="credit">${t('parties.drawn')} <a href="#about">${t('parties.credits')}</a></p></div></div></header>
      ${draftNote('parties')}${jump([...PLACES.map((place) => [`in-${place}`, t(`parties.${place}.short`)]), ['sources', t('sources.title')]])}
      <div class="in people-list">${PLACES.map(part).join('')}</div>${sourceList()}</article>`,
    // A big party is named in more than a hundred events, so its list is drawn only when somebody opens it.
    ready(main) {
      $('.people-list', main).addEventListener('toggle', async (e) => {
        const id = e.target.dataset.party;
        if (!id || e.target.querySelector('ul')) return;
        const { events } = await content('list');
        const rows = named[id].map((key) => `<li><a href="#${key}"><span class="when">${esc(events[key].when)}</span><b>${esc(events[key].title)}</b>${icon('next')}</a></li>`).join('');
        if (!e.target.querySelector('ul')) e.target.insertAdjacentHTML('beforeend', `<ul class="links">${rows}</ul>`);
      }, true);
    },
  };
}
