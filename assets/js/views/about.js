// About: the rules of the project, what the words mean, where the facts come from, and credits.
import { esc } from '../util.js';
import { content, t } from '../i18n.js';
import { draftNote, pageTools } from '../parts.js';

export async function about() {
  const [{ sections }, { people }] = await Promise.all([content('about'), content('people')]);
  const block = (b) => (Array.isArray(b) ? `<ul>${b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(b)}</p>`);
  const text = sections.map((s) => `<section id="${s.id}"><h2>${esc(s.title)}</h2>${s.body.map(block).join('')}</section>`).join('');
  const credits = Object.values(people).filter((p) => p.img).map((p) => `<li><a href="${esc(p.img.url)}" target="_blank" rel="noopener">${esc(p.name)}</a>: ${esc(p.img.credit)}, ${esc(p.img.license)}</li>`).join('');
  return {
    title: t('nav.about'),
    html: `<header class="head"><div class="in one"><div class="head-text"><h1 tabindex="-1">${t('about.title')}</h1><p class="lead">${t('about.lead')}</p>${pageTools(t('nav.about'))}</div></div></header>
      ${draftNote('about')}<div class="in about">${text}<section id="pictures"><h2>${t('about.pictures')}</h2><p>${t('about.pictures.text')}</p><ul class="credits">${credits}</ul></section></div>`,
  };
}
