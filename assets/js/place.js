// Keeps the reader at the same question when the page changes around them (another side, another
// layout, bigger text). Without this, flipping from Left to Right would lose the reader's place.
import { $, $$ } from './util.js';

const box = (el) => el.getBoundingClientRect();
const sticks = (el) => el && getComputedStyle(el).position === 'sticky';

// The lower edge of the bars that lie over the page: the header on a laptop, the switch where it stands.
const header = () => (sticks($('#top')) ? box($('#top')).bottom : 0);
const stuck = (bar) => sticks(bar) && box(bar).top <= header() + 1 && box(bar).bottom > 0;
export const covered = () => Math.max(header(), ...$$('.jump, .choose').filter(stuck).map((bar) => box(bar).bottom));

// The smallest block that crosses the line where the eye is, just under those bars.
function blockAt(line) {
  let best = null;
  for (const el of $$('#main [data-keep]')) {
    const { top, bottom, height } = box(el);
    if (!height) continue;
    if (top <= line && bottom > line) { if (!best || height <= best.height) best = { el, height }; }
    else if (!best && top > line) { best = { el, height }; break; }
  }
  return best?.el || null;
}

// from: the control that was used. A switch that has not reached the top yet stays where it is, so the
// reader sees the telling change right under it.
function anchor(from) {
  const bar = from?.closest?.('.choose');
  if (bar && !stuck(bar)) return bar;
  if (!bar && from?.closest?.('[data-keep]')) return from.closest('[data-keep]');
  return window.scrollY < 40 ? null : blockAt(covered() + 60);
}

export function keepPlace(change, from) {
  // The block and the ones around it. If the change hides the block, the next one out is used.
  const chain = [];
  for (let el = anchor(from); el; el = el.parentElement?.closest('[data-keep]')) chain.push({ el, top: box(el).top });
  change();
  const kept = chain.find(({ el }) => box(el).height > 0);
  if (!kept) return;
  const { el: block, top: before } = kept;
  // If the block became much shorter and slid away above, start it just under the bars instead.
  let target = before;
  if (target + box(block).height < covered() + 80) target = covered() + 12;
  for (let i = 0; i < 4; i++) {
    const move = box(block).top - target;
    if (Math.abs(move) < 1) break;
    window.scrollBy({ top: move, behavior: 'instant' });
  }
}
