// Turns on offline reading. Everything a reader needs is saved the first time the site opens.
export function initOffline() {
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (window.BD.framed || !secure || !('serviceWorker' in navigator)) return;
  const begin = () => navigator.serviceWorker.register('sw.js').catch(() => { /* the site works without it */ });
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin);
}
