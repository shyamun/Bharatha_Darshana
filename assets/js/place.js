// Keeps the reader at the same question when the page changes around them (another side, another
// layout, bigger text). Without this, flipping from Left to Right would lose the reader's place.
import { $, $$ } from './util.js';

const headerBottom = () => ($('#top')?.getBoundingClientRect().bottom || 0);

// The smallest block that crosses the line where the eye is, just under the header.
function blockAt(line) {
  let best = null;
  for (const el of $$('#main [data-keep]')) {
    const box = el.getBoundingClientRect();
    if (!box.height) continue;
    if (box.top <= line && box.bottom > line) { if (!best || box.height <= best.height) best = { el, height: box.height }; }
    else if (!best && box.top > line) { best = { el, height: box.height }; break; }
  }
  return best?.el || null;
}

export function keepPlace(change, from) {
  const bottom = headerBottom();
  const atTop = window.scrollY < 40;
  const start = from?.closest?.('[data-keep]') || (atTop ? null : blockAt(bottom + 60));
  // The block and the ones around it. If the change hides the block, the next one out is used.
  const chain = [];
  for (let el = start; el; el = el.parentElement?.closest('[data-keep]')) chain.push({ el, top: el.getBoundingClientRect().top });
  change();
  const kept = chain.find(({ el }) => el.getBoundingClientRect().height > 0);
  if (!kept) return;
  const { el: block, top: before } = kept;
  const box = () => block.getBoundingClientRect();
  // If the block became much shorter and slid away above, start it just under the header instead.
  let target = before;
  if (target + box().height < bottom + 80) target = bottom + 12;
  for (let i = 0; i < 4; i++) {
    const move = box().top - target;
    if (Math.abs(move) < 1) break;
    window.scrollBy({ top: move, behavior: 'instant' });
  }
}
