// Turns on offline reading. Everything a reader needs in English is saved the first time the site opens. The files of another
// language are saved as soon as somebody reads in it (sw.js remembers which).
export function keepLanguage(lang) {
  if (lang === 'en' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready.then((worker) => worker.active?.postMessage({ tongue: lang })).catch(() => { /* the site works without it */ });
}

export function initOffline(lang) {
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (window.BD.framed || !secure || !('serviceWorker' in navigator)) return;
  const begin = () => navigator.serviceWorker.register('sw.js').then(() => keepLanguage(lang)).catch(() => { /* the site works without it */ });
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin);
}
