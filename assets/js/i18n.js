// Words of the interface, and where to find content in the reader's language.
// Only English exists now. To add Hindi: put the interface words in content/i18n/hi.json, put each
// translated file beside the English one with .hi before .json (1.json -> 1.hi.json), and add 'hi' here.
import { getJSON } from './util.js';

export const LANGUAGES = { en: 'English' };
let lang = 'en';
let words = {};

// Up to version 0.17 the saved copy for offline reading could give new code the old words once. Whoever comes from such a
// version has no word with this key yet. Then the saved words are thrown away and read again.
const NEWEST = 'states.order';
async function readAgain(url) {
  try {
    for (const name of await caches.keys()) if (name.startsWith('bharatha-')) await (await caches.open(name)).delete(url);
    return await (await fetch(url, { cache: 'no-cache' })).json();
  } catch (e) { return words; }
}

export async function loadWords() {
  const url = `content/i18n/${lang}.json`;
  words = await getJSON(url);
  if (!words[NEWEST]) words = await readAgain(url);
  document.documentElement.lang = lang;
}

export function t(key, fill) {
  let text = words[key] ?? key;
  if (fill) for (const [name, value] of Object.entries(fill)) text = text.replaceAll(`{${name}}`, value);
  return text;
}

// Reads a content file, in the reader's language when it exists and in English when it does not.
export async function content(path) {
  if (lang !== 'en') {
    try { return await getJSON(`content/${path}.${lang}.json`); } catch (e) { /* fall back to English */ }
  }
  return getJSON(`content/${path}.json`);
}
