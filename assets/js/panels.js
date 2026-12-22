// The two panels that slide in: settings, and the sources drawer. On a phone they come up from the
// bottom; on a laptop the settings open under their button and the sources open on the right.
import { $, $$, root } from './util.js';

let opener = null;

export function openPanel(id, from) {
  closePanels();
  opener = from || document.activeElement;
  const panel = $(`#${id}`);
  panel.hidden = false;
  $('#scrim').hidden = false;
  root.dataset.panel = id;
  $$(`[aria-controls="${id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'));
  requestAnimationFrame(() => panel.classList.add('on'));
  panel.querySelector('[data-close]')?.focus({ preventScroll: true });
}

export function closePanels() {
  const open = $$('.panel').filter((p) => !p.hidden);
  if (!open.length) return;
  open.forEach((p) => {
    p.classList.remove('on');
    p.hidden = true;
    $$(`[aria-controls="${p.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'false'));
  });
  $('#scrim').hidden = true;
  delete root.dataset.panel;
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

export function initPanels() {
  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('button[data-panel]');
    if (toggle) {
      if ($(`#${toggle.dataset.panel}`).hidden) openPanel(toggle.dataset.panel, toggle);
      else closePanels();
      return;
    }
    if (e.target.closest('[data-close]') || e.target.id === 'scrim') closePanels();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePanels();
    // Keep the Tab key inside an open panel.
    const panel = e.key === 'Tab' && $$('.panel').find((p) => !p.hidden);
    if (!panel) return;
    const stops = $$('a[href], button, input:checked', panel);
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
