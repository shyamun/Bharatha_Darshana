// Starts the site, draws the header, and shows the page named in the address.
// Addresses: #home  #chapter-1  #1-quit-india  #events  #states  #state-kerala  #people  #person-jawaharlal-nehru  #parties  #group-muslim-league  #about
// A side and a language can be added for sharing: #1-quit-india--left--kn
import './version.js';           // the service worker looks at it: which version of the site is this page?
import { $, $$, debounce, icon, root, toast } from './util.js';
import { LANGUAGES, language, loadWords, t } from './i18n.js';
import { control, initSettings, onChange, prefs, setPref } from './settings.js';
import { initPanels, closePanels } from './panels.js';
import { initSources, newPage, unfold } from './cite.js';
import { initListen, showListen, stopListening } from './listen.js';
import { initOffline, keepLanguage } from './offline.js';
import { covered } from './place.js';
import { ELECTIONS, REPO, initFolds } from './parts.js';
import { arrive, initSearch, withSearch } from './search.js';
import { home } from './views/home.js';
import { chapter } from './views/chapter.js';
import { event } from './views/event.js';
import { events } from './views/events.js';
import { state, states } from './views/states.js';
import { people, person } from './views/people.js';
import { parties } from './views/parties.js';
import { group } from './views/groups.js';
import { about } from './views/about.js';

const ROUTES = [
  [/^(?:home)?$/, withSearch('home', home), 'home'],
  [/^chapter-(\d+)$/, (n) => chapter(Number(n)), 'home'],
  [/^(\d+)-([a-z0-9-]+)$/, (n, id) => event(Number(n), id), 'home'],
  [/^events$/, withSearch('events', events), 'events'],
  [/^states$/, withSearch('states', states), 'states'],
  [/^state-([a-z-]+)$/, state, 'states'],
  [/^people$/, withSearch('people', people), 'people'],
  [/^person-([a-z0-9-]+)$/, person, 'people'],
  [/^parties$/, withSearch('parties', parties), 'parties'],
  [/^group-([a-z-]+)$/, group, 'parties'],
  [/^about$/, withSearch('about', about), 'about'],
];

const MENU = [['home', '#home', 'book'], ['events', '#events', 'days'], ['states', '#states', 'pin'], ['people', '#people', 'people'], ['parties', '#parties', 'flag'], ['about', '#about', 'info']];
function address() {
  const text = location.hash.slice(1);
  try { return decodeURIComponent(text).split('--')[0]; } catch (e) { return text; }   // a broken link such as #%
}

function drawFrame() {
  $('#skip').textContent = t('skip');
  const links = (withIcons) => MENU.map(([name, href, pic]) => `<a href="${href}" data-nav="${name}">${withIcons ? icon(pic) : ''}<span>${t(`nav.${name}`)}</span></a>`).join('');
  const elections = `href="${ELECTIONS}" target="_blank" rel="noopener"`;
  const newTab = `${t('elections.name')} (${t('elections.tab')})`;
  // The other language, in its own letters, so that whoever needs it can read it.
  const tongues = Object.entries(LANGUAGES).filter(([code]) => code !== language())
    .map(([code, name]) => `<button type="button" class="tongue" data-lang="${code}" lang="${code}" title="${t('lang.legend')}: ${name}">${name}</button>`).join('');
  $('#top').innerHTML = `<a class="brand" href="#home"><img src="assets/img/icons/icon.svg" alt="" width="36" height="36"><span>${t('app.name')}</span></a>
    <nav class="menu" aria-label="${t('nav.label')}">${links(false)}</nav>
    <div class="tools"><div class="inline">${control('theme', { style: 'icons', short: true })}<a class="round" ${elections} title="${newTab}" aria-label="${newTab}">${icon('ballot')}</a></div>
      ${tongues}
      <button type="button" class="round" data-find aria-label="${t('find.open')}">${icon('search')}</button>
      <button type="button" class="round gear" data-panel="settings" aria-controls="settings" aria-expanded="false" aria-label="${t('settings.title')}">${icon('gear')}</button></div>`;
  $('#dock').setAttribute('aria-label', t('nav.label'));
  $('#dock').innerHTML = links(true);
  $('#settings').innerHTML = `<header><h2>${t('settings.title')}</h2><button type="button" class="round" data-close aria-label="${t('close')}">${icon('close')}</button></header>
    ${['lang', 'theme', 'view', 'size'].map((name) => `<div class="set"><p>${t(`${name}.legend`)}</p>${control(name)}</div>`).join('')}<p class="hint">${t('settings.hint')}</p>
    <p class="sister"><a ${elections}>${icon('ballot')}<span>${t('elections.name')} <small>${t('elections.tab')}</small></span></a></p>`;
  $('#settings').setAttribute('aria-label', t('settings.title'));
  $('#drawer').setAttribute('aria-label', t('sources.title'));
  $('#foot').innerHTML = `<div class="in"><p><b>${t('app.name')}</b> ${t('foot.text')}</p><p><a href="#about">${t('nav.about')}</a> <a href="${REPO}" target="_blank" rel="noopener">${t('foot.code')}</a> <a ${elections}>${t('elections.name')}</a></p><p>${t('foot.licence')}</p></div>`;
}

// ---- pages ----
const places = new Map();      // where the reader was on each page, for the back button
let shown = null;
let clicked = false;
let drawing = 0;

// On a page with the two sides the address keeps the chosen one, so a copied link opens the same telling.
// Addresses written here are marked as ours, so the back button does not undo a later choice.
function writeAddress() {
  const want = `#${address() || 'home'}${prefs.side === 'both' || !$('#sides') ? '' : `--${prefs.side}`}${language() === 'en' ? '' : `--${language()}`}`;
  if (location.hash === want && history.state?.ours) return;
  try { history.replaceState({ ours: true }, '', want); } catch (e) { /* not allowed in some previews */ }
}

// A shared link that is opened where the site is already open switches to its side and its language.
function follow() {
  const [side, tongue] = history.state?.ours ? [] : [window.BD.inLink('side'), window.BD.inLink('lang')];
  if (side) setPref('side', side, { save: false });
  if (tongue && tongue !== language()) { setPref('lang', tongue, { save: false }); return; }
  show();
}

// Another language: the frame and the page are drawn again, and the reader stays at the same passage. The blocks of a page are
// the same in every language, so the number of a block finds it again.
async function translate() {
  const before = language();
  try { await loadWords(prefs.lang); } catch (error) {
    toast(t('lang.failed'));
    setPref('lang', before);
    return;
  }
  if (language() === before) return;
  const blocks = () => $$('#main [data-keep]');
  const top = (el) => el.getBoundingClientRect().top;
  const all = window.scrollY < 40 ? [] : blocks();
  const at = all.findIndex((el) => el.getBoundingClientRect().bottom > covered() + 60);
  const from = at < 0 ? 0 : top(all[at]);
  drawFrame();
  places.set(address(), window.scrollY);
  shown = null;
  await show();
  const block = at < 0 ? null : blocks()[at];
  if (block) window.scrollBy({ top: top(block) - Math.max(from, covered() + 12 - block.offsetHeight / 2), behavior: 'instant' });
  $('#top .tongue')?.focus({ preventScroll: true });
  keepLanguage(language());
}

async function show() {
  const name = address();
  if (name === shown) { writeAddress(); return; }
  if (shown !== null) places.set(shown, window.scrollY);
  const first = shown === null;
  const goTop = clicked || !places.has(name);
  clicked = false;
  shown = name;
  const turn = ++drawing;
  stopListening();
  closePanels();
  newPage();
  const route = ROUTES.find(([pattern]) => pattern.test(name));
  let page;
  try {
    if (!route) throw new Error(name);
    page = await route[1](...name.match(route[0]).slice(1));
  } catch (error) {
    console.warn('Page could not be shown:', error.message);
    page = { title: t('error.title'), html: `<section class="band"><div class="in"><h1 tabindex="-1">${t('error.title')}</h1><p class="lead">${t('error.text')}</p><p><a class="button" href="#home">${t('error.home')}</a></p></div></section>` };
  }
  if (turn !== drawing) return;
  const main = $('#main');
  main.innerHTML = page.html;
  root.dataset.shown = name;
  document.title = page.title ? `${page.title} · ${t('app.name')}` : `${t('app.name')}: ${t('home.title')}`;
  const part = page.nav || route?.[2];
  $$('[data-nav]').forEach((a) => (a.dataset.nav === part ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  page.ready?.(main);
  writeAddress();
  showListen();
  window.scrollTo({ top: goTop ? 0 : places.get(name), behavior: 'instant' });
  if (!arrive(name, main) && !first) $('h1', main)?.focus({ preventScroll: true });
}

function pageButtons() {
  document.addEventListener('click', async (e) => {
    const link = e.target.closest('a[href^="#"]:not([data-cite])');
    if (link) {
      clicked = true;
      if (link.getAttribute('href').slice(1) === shown) { e.preventDefault(); clicked = false; closePanels(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      return;
    }
    const goto = e.target.closest('[data-goto]');
    const part = goto && document.getElementById(goto.dataset.goto);
    if (part) { unfold(part); part.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    if (goto) return;
    if (e.target.closest('[data-print]')) { window.print(); return; }
    if (e.target.closest('[data-share]')) {
      const link2 = { title: document.title, url: location.href };
      try {
        if (navigator.share && root.dataset.layout === 'phone') await navigator.share(link2);
        else { await navigator.clipboard.writeText(link2.url); toast(t('share.copied')); }
      } catch (error) { if (error.name !== 'AbortError') toast(t('share.failed')); }
    }
  });
}

async function start() {
  try {
    await loadWords(prefs.lang).catch(() => loadWords());          // without internet, and never read in this language: English
  } catch (error) {
    $('#main').innerHTML = '<p class="loading">The pages could not be loaded. Please check the connection and open the site again.</p>';
    return;
  }
  drawFrame();
  initSettings();
  initPanels();
  initSources();
  initListen();
  initFolds();
  initSearch();
  pageButtons();
  onChange((name) => {
    if (name === 'side') { writeAddress(); stopListening(); }
    if (name === 'lang') translate();
  });
  try { history.scrollRestoration = 'manual'; } catch (e) { /* fine without */ }
  window.addEventListener('hashchange', follow);
  window.addEventListener('scroll', debounce(() => { if (shown !== null) places.set(shown, window.scrollY); }, 150), { passive: true });
  await show();
  initOffline(language());
}

start();
