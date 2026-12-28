// Words of the interface, and where to find content in the reader's language.
// Only English exists now. To add Hindi: put the interface words in content/i18n/hi.json, put each
// translated file beside the English one with .hi before .json (1.json -> 1.hi.json), and add 'hi' here.
import { getJSON } from './util.js';

export const LANGUAGES = { en: 'English' };
let lang = 'en';
let words = {};

export async function loadWords() {
  words = await getJSON(`content/i18n/${lang}.json`);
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
