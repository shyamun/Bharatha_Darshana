// Words of the interface, and where to find content in the reader's language.
// How to add a language is in CONTRIBUTING.md. A page that is not translated yet is shown in English and says so.
import { getJSON } from './util.js';

export const LANGUAGES = { en: 'English', kn: 'ಕನ್ನಡ' };
let lang = 'en';
let words = {};
let done = new Set();                // the files that exist in this language, made by tools/make_lists.py

export const language = () => lang;

export async function loadWords(want = 'en') {
  const [english, own, { files }] = await Promise.all([getJSON('content/i18n/en.json'),
    ...(want === 'en' ? [{}, { files: [] }] : [getJSON(`content/i18n/${want}.json`), getJSON(`content/i18n/${want}.done.json`)])]);
  words = { ...english, ...own };
  done = new Set(files);
  lang = want;
  document.documentElement.lang = lang;
}

export function t(key, fill) {
  let text = words[key] ?? key;
  if (fill) for (const [name, value] of Object.entries(fill)) text = text.replaceAll(`{${name}}`, value);
  return text;
}

// Is this file there in the reader's language?
export const translated = (path) => lang === 'en' || done.has(path);

// Reads a content file, in the reader's language when it exists and in English when it does not.
export const content = (path) => getJSON(`content/${path}${lang !== 'en' && done.has(path) ? `.${lang}` : ''}.json`);
