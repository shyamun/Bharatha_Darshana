// Sources. Each page numbers its own sources in the order they appear. A small number after a sentence
// opens the drawer with the sources of that sentence; the full list is at the end of the page. On a phone
// the list is folded, because it is longer than the story.
import { $, esc, getJSON, icon } from './util.js';
import { t } from './i18n.js';
import { openPanel, closePanels } from './panels.js';

const all = {};
let order = new Map();
const unfolded = new Set();          // pages on which the reader opened the list, so that Back finds the same page again
const here = () => location.hash.split('--')[0];

// All sources together are more than a megabyte. A page reads only its own: those of its chapter, of the states, or of people
// and groups (content/sources/, made by tools/make_lists.py).
export const loadSources = async (name) => { Object.assign(all, (await getJSON(`content/sources/${name}.json`)).sources); };
export const newPage = () => { order = new Map(); };
export const source = (id) => all[id] || {};

export function cite(ids = []) {
  if (!ids.length) return '';
  ids.forEach((id) => { if (!order.has(id)) order.set(id, order.size + 1); });
  const numbers = ids.map((id) => order.get(id)).sort((a, b) => a - b);
  return `<a class="cite" href="#sources" data-cite="${ids.join(' ')}" aria-label="${t('sources.marker', { n: numbers.join(', ') })}">${numbers.join(', ')}</a>`;
}

function entry(id) {
  const s = all[id];
  if (!s) return '';
  const by = [s.by, s.d].filter(Boolean).join(', ');
  return `<li class="src src-${s.k}"><span class="src-n">${order.get(id)}</span>
    <div><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}${icon('out')}</a>
    <p>${esc(by)}</p><p class="kind">${t(`kind.${s.k}`)}</p></div></li>`;
}

export function sourceList() {
  const ids = [...order.keys()];
  const count = {};
  ids.forEach((id) => { const k = all[id]?.k; count[k] = (count[k] || 0) + 1; });
  const parts = ['fact', 'news', 'primary', 'study', 'left', 'right'].filter((k) => count[k])
    .map((k) => `<li class="src-${k}">${t(`kinds.${k}`)} <b>${count[k]}</b></li>`).join('');
  const open = document.documentElement.dataset.layout === 'laptop' || unfolded.has(here());
  return `<section class="band sources" id="sources" data-keep><div class="in">
    <h2>${t('sources.title')}</h2><p class="lede">${t('sources.about')}</p>
    <ul class="src-count">${parts}</ul>
    <details class="src-all"${open ? ' open' : ''}><summary><span class="more">${ids.length === 1 ? t('sources.showOne') : t('sources.show', { n: ids.length })}</span><span class="less">${t('sources.hide')}</span>${icon('down')}</summary>
    <ol class="src-list">${ids.map(entry).join('')}</ol></details></div></section>`;
}

export const unfold = (part = document) => part.querySelectorAll('.src-all').forEach((d) => { d.open = true; });

export function initSources() {
  window.addEventListener('beforeprint', () => unfold());
  document.addEventListener('toggle', (e) => { if (e.target.matches('.src-all')) unfolded[e.target.open ? 'add' : 'delete'](here()); }, true);
  document.addEventListener('click', (e) => {
    const marker = e.target.closest('a[data-cite]');
    if (marker) {
      e.preventDefault();
      const ids = marker.dataset.cite.split(' ').sort((a, b) => order.get(a) - order.get(b));
      $('#drawer').innerHTML = `<header><h2>${t(ids.length > 1 ? 'sources.these' : 'sources.this')}</h2>
        <button type="button" class="round" data-close aria-label="${t('close')}">${icon('close')}</button></header>
        <ol class="src-list">${ids.map(entry).join('')}</ol>
        <button type="button" class="plain" data-goto="sources">${t('sources.all')}</button>`;
      openPanel('drawer', marker);
      return;
    }
    if (e.target.closest('#drawer [data-goto]')) closePanels();
  });
}
