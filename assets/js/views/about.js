// About: the rules of the project, what the words mean, where the facts come from, and credits.
import { esc } from '../util.js';
import { content, t } from '../i18n.js';
import { draftNote, pageTools } from '../parts.js';

export async function about() {
  const [{ sections }, { people }, { parties }, { symbols }] = await Promise.all([content('about'), content('people'), content('parties'), content('symbols')]);
  const block = (b) => (Array.isArray(b) ? `<ul>${b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(b)}</p>`);
  const text = sections.map((s) => `<section id="${s.id}"><h2>${esc(s.title)}</h2>${s.body.map(block).join('')}</section>`).join('');
  const credit = (name, pic) => `<li><a href="${esc(pic.url)}" target="_blank" rel="noopener">${esc(name)}</a>: ${esc(pic.credit)}, ${esc(pic.license)}</li>`;
  const credits = Object.values(people).filter((p) => p.img).map((p) => credit(p.name, p.img)).join('');
  // Each picture of a symbol once, with the parties that have it or had it.
  const users = (name) => Object.values(parties).filter((p) => [...(p.symbols || []), p.mark].some((x) => x?.icon === name)).map((p) => p.short || p.name);
  const emblems = Object.entries(symbols).map(([name, pic]) => credit(users(name).join(', '), pic)).join('');
  return {
    title: t('nav.about'),
    html: `<header class="head"><div class="in one"><div class="head-text"><h1 tabindex="-1">${t('about.title')}</h1><p class="lead">${t('about.lead')}</p>${pageTools(t('nav.about'))}</div></div></header>
      ${draftNote('about')}<div class="in about">${text}<section id="pictures"><h2>${t('about.pictures')}</h2><p>${t('about.pictures.text')}</p><ul class="credits">${credits}</ul></section>
      <section id="symbols"><h2>${t('about.symbols')}</h2><p>${t('about.symbols.text')}</p><ul class="credits">${emblems}</ul></section></div>`,
  };
}
