// Reads the page aloud with the device's own voice: first the facts, then the telling that is showing.
import { $$, icon } from './util.js';
import { language, t } from './i18n.js';

const synth = window.speechSynthesis;
let queue = [];
let current = null;

// The language of a text: a page that is not translated yet is read in English.
const tongue = (el) => el?.closest('[lang]')?.lang || language();
const voice = (lang) => {
  const list = synth?.getVoices() || [];
  return list.find((v) => v.lang.replace('_', '-') === `${lang}-IN`) || list.find((v) => v.lang.startsWith(lang)) || null;
};

// Some voices stop in the middle of a long paragraph, so each one is read sentence by sentence.
// Initials (H. S. Suhrawardy) do not end a sentence. A line of a cutting that is only “…” is not read.
function sentences(el) {
  const copy = el.cloneNode(true);
  copy.querySelectorAll('.cite, .sr').forEach((x) => x.remove());
  const text = copy.textContent.replace(/\s+/g, ' ').trim();
  return text.replace(/((?:[a-z0-9’”)]{2}|[\u0c80-\u0cff\u200c]{4}[”)]?)[.?!]”?) /g, '$1\n').split('\n').filter((words) => /[\p{L}\p{N}]/u.test(words)).map((words) => ({ el, words }));
}

function buttons(on) {
  $$('[data-listen]').forEach((b) => {
    b.innerHTML = `${icon(on ? 'stop' : 'play')}<span>${t(on ? 'tool.stop' : 'tool.listen')}</span>`;
    b.setAttribute('aria-pressed', String(on));
  });
}

export function stopListening() {
  if (!synth) return;
  queue = [];
  synth.cancel();
  current?.el.classList.remove('reading');
  current = null;
  buttons(false);
}

function next() {
  const before = current?.el;
  current = queue.shift() || null;
  if (before !== current?.el) before?.classList.remove('reading');
  if (!current) { buttons(false); return; }
  const words = new SpeechSynthesisUtterance(current.words);
  const v = voice(tongue(current.el));
  if (v) { words.voice = v; words.lang = v.lang; }
  const mine = current;
  words.onend = () => { if (current === mine) next(); };
  words.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') stopListening(); };
  if (before !== current.el) {
    current.el.classList.add('reading');
    current.el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  synth.speak(words);
}

// The button shows only when the device has a voice.
export function showListen() {
  if (!synth) return;
  const ok = !!voice(tongue(document.querySelector('#main [data-say]')));
  $$('[data-listen]').forEach((b) => { b.hidden = !ok; });
}

export function initListen() {
  if (!synth) return;
  synth.addEventListener?.('voiceschanged', showListen);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-listen]')) return;
    if (current) { stopListening(); return; }
    synth.cancel();
    queue = $$('#main [data-say]').filter((el) => el.offsetParent !== null).flatMap(sentences);
    buttons(true);
    next();
  });
}
