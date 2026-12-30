// The reader's five choices: whose telling, language, colours, layout and text size.
// Every control on the page is a set of radio buttons marked data-pref, so the header, the settings
// sheet and the home page always show the same choice.
import { $$, debounce, icon, root } from './util.js';
import { t } from './i18n.js';
import { keepPlace } from './place.js';

const BD = window.BD;
export const prefs = BD.prefs;
const listeners = [];
export const onChange = (fn) => listeners.push(fn);

const LOOK = {
  side: { left: '', both: '', right: '' },
  lang: { en: '', kn: '' },
  theme: { light: 'sun', dark: 'moon', device: 'device' },
  view: { auto: 'auto', laptop: 'laptop', phone: 'phone' },
};
let serial = 0;

// One group of radio buttons. style: 'words' shows text, 'icons' shows icons with a hidden name.
// short: only Light and Dark, for the top bar. It marks the colours that are on the screen now. "Device" is found in the settings.
const chosen = (name, short) => (short ? (BD.isDark() ? 'dark' : 'light') : prefs[name]);
export function control(name, { style = 'words', cls = '', short = false } = {}) {
  const id = `${name}-${++serial}`;
  const options = name === 'size' ? BD.choices.size.slice().sort((a, b) => a - b) : Object.keys(LOOK[name]).filter((value) => !short || value !== 'device');
  const items = options.map((value) => {
    const label = t(`${name}.${value}`);
    const pic = LOOK[name]?.[value];
    const face = name === 'size'
      ? `<span style="font-size:${13 + 13 * (value - 0.9)}px" aria-hidden="true">Aa</span><span class="sr">${label}</span>`
      : style === 'icons' ? `${icon(pic)}<span class="sr">${label}</span>` : `${pic ? icon(pic) : ''}<span>${label}</span>`;
    return `<label class="opt opt-${value}"${style === 'icons' ? ` title="${label}"` : ''}>
      <input type="radio" name="${id}" value="${value}" data-pref="${name}"${short ? ' data-short' : ''}${chosen(name, short) === value ? ' checked' : ''}>
      <span class="face">${face}</span></label>`;
  }).join('');
  return `<fieldset class="seg seg-${name} ${cls}"><legend class="sr">${t(`${name}.legend`)}</legend>${items}</fieldset>`;
}

export function sync() {
  $$('input[data-pref]').forEach((input) => { input.checked = input.value === chosen(input.dataset.pref, 'short' in input.dataset); });
}

export function setPref(name, value, { save = true, from = null } = {}) {
  if (!BD.choices[name]?.includes(value) || prefs[name] === value) return;
  const before = prefs[name];
  prefs[name] = value;
  if (save) { try { localStorage.setItem(`bd.${name}`, value); } catch (e) { /* private window */ } }
  if (name === 'side') flip(before, value, from);
  if (name === 'theme') applyTheme();
  if (name === 'view') keepPlace(applyLayout);
  if (name === 'size') keepPlace(() => root.style.setProperty('--zoom-text', value));
  sync();
  listeners.forEach((fn) => fn(name, value));
}

// Left, Both, Right. The page keeps both tellings; the stylesheet hides one. The newly shown side is
// painted on from its own edge, and the reader stays at the same question.
function flip(before, after, from) {
  const shown = after === 'both' ? (before === 'left' ? 'right' : 'left') : (before === 'both' ? '' : after);
  keepPlace(() => { root.dataset.side = after; }, from);
  if (!shown) return;
  root.dataset.paint = shown;
  clearTimeout(flip.timer);
  flip.timer = setTimeout(() => { delete root.dataset.paint; }, 650);
}

function applyTheme() {
  const dark = BD.isDark();
  root.dataset.mode = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#14112a' : '#ffffff';
  sync();                                    // the colours can change by themselves in the evening
}

// Laptop layout on a small screen: on a phone the page is laid out 1280px wide and zoomed out, like a
// browser's "desktop site". In a small window or a preview frame the page is scaled down instead.
// Phone layout on a big screen: the page is kept phone-sized in the middle.
const NORMAL = 'width=device-width, initial-scale=1';
function applyLayout() {
  const meta = document.getElementById('viewport-meta');
  const mode = BD.layoutFor(prefs.view);
  const smallScreen = !BD.framed && Math.min(screen.width, screen.height) < 600;
  let viewport = NORMAL;
  let zoom = '';
  if (prefs.view === 'laptop') {
    if (smallScreen) viewport = 'width=1280';
    else if (window.innerWidth < 1080) zoom = (window.innerWidth / 1180).toFixed(3);
  }
  if (meta.content !== viewport) meta.content = viewport;
  root.style.zoom = zoom;
  root.classList.toggle('narrow', prefs.view === 'phone' && window.innerWidth > 520);
  if (root.dataset.layout !== mode) root.dataset.layout = mode;
}

export function initSettings() {
  applyTheme();
  applyLayout();
  document.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-pref]');
    if (input) setPref(input.dataset.pref, input.value, { from: input });
  });
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-flip]');
    if (button) setPref('side', button.dataset.flip, { from: button });
    const tongue = e.target.closest('button[data-lang]');
    if (tongue) setPref('lang', tongue.dataset.lang);
  });
  window.addEventListener('resize', debounce(applyLayout, 120));
  window.addEventListener('orientationchange', () => setTimeout(applyLayout, 200));
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
  new MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  // A choice made in another tab shows here too.
  window.addEventListener('storage', (e) => {
    if (e.key?.startsWith('bd.') && e.newValue) setPref(e.key.slice(3), e.newValue, { save: false });
  });
}
