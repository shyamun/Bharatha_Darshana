// A small still map: coast, big rivers and the places of the event. It draws no borders at all, because
// the borders of 1942 are not the borders of today.
import { esc, getJSON } from './util.js';
import { t } from './i18n.js';

const SIZE = 21;                       // label height, in map units
const wide = (text) => text.length * SIZE * 0.5 + 6;
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// whole: the whole region (chapter page). Otherwise a shorter picture that holds every place of the event.
// A pin with an href becomes a link; its label is then the full name of the place.
export async function mapFigure(pins, { caption = '', whole = false } = {}) {
  const m = await getJSON('data/map/india.json');
  const spots = [];
  for (const p of pins) {
    const x = (p.lon - m.west) * m.kx;
    const y = (m.north - p.lat) * m.ky;
    if (!spots.some((s) => s.n === p.n || Math.hypot(s.x - x, s.y - y) < 3)) spots.push({ ...p, x, y });
  }
  const ys = spots.map((s) => s.y);
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  const height = whole ? 560 : Math.max(450, high - low + 130);
  const view = { x: 50, w: 590, h: height, y: whole ? 26 : Math.max(26, Math.min((low + high - height) / 2, m.h - height)) };

  // Each label takes the first free place beside its dot. A label that fits nowhere is left out.
  const taken = spots.map((s) => ({ x: s.x - 8, y: s.y - 8, w: 16, h: 16 }));
  const marks = spots.map((s) => {
    const w = wide(s.n);
    const places = [
      { x: s.x + 13, y: s.y - 11, a: 'start', tx: s.x + 14, ty: s.y + 7 },
      { x: s.x - 13 - w, y: s.y - 11, a: 'end', tx: s.x - 14, ty: s.y + 7 },
      { x: s.x - w / 2, y: s.y - 34, a: 'middle', tx: s.x, ty: s.y - 15 },
      { x: s.x - w / 2, y: s.y + 12, a: 'middle', tx: s.x, ty: s.y + 28 },
    ];
    const free = places.find((b) => {
      const box = { x: b.x, y: b.y, w, h: 22 };
      return box.x > view.x + 6 && box.x + w < view.x + view.w - 6 && !taken.some((o) => overlap(box, o));
    });
    if (free) taken.push({ x: free.x, y: free.y, w, h: 22 });
    const dot = `<circle class="ring" cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="12"/><circle class="pin" cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="6"/>${
      free ? `<text x="${free.tx.toFixed(1)}" y="${free.ty.toFixed(1)}" text-anchor="${free.a}">${esc(s.n)}</text>` : ''}`;
    return s.href ? `<a href="${s.href}" aria-label="${esc(s.label)}">${dot}</a>` : dot;
  }).join('');
  const names = spots.map((s) => s.label || s.n).join(', ');
  return `<figure class="map"><svg viewBox="${view.x} ${view.y.toFixed(0)} ${view.w} ${view.h.toFixed(0)}" role="${spots.some((s) => s.href) ? 'group' : 'img'}" aria-label="${esc(t('map.label', { places: names }))}">
    <path class="land" d="${m.land}"/><path class="rivers" d="${m.rivers}"/>${marks}</svg>
    <figcaption>${esc(caption || t('map.note'))}</figcaption></figure>`;
}
