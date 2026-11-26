/* Image lightbox for project galleries (native <dialog>: Esc closes, focus is trapped) */
import { $, $$, lockScroll, unlockScroll } from './utils.js';

export function initLightbox() {
  const dialog = document.getElementById('lightbox');
  const items = $$('[data-lightbox]');
  if (!dialog || !items.length) return;

  const img = $('[data-lb-img]', dialog);
  const caption = $('[data-lb-caption]', dialog);
  const counter = $('[data-lb-count]', dialog);
  const prev = $('[data-lb-prev]', dialog);
  const next = $('[data-lb-next]', dialog);
  let index = 0;
  let opener = null;

  function render() {
    const el = items[index];
    img.src = el.dataset.src;
    img.alt = el.dataset.alt || '';
    if (el.dataset.w) img.width = el.dataset.w;
    if (el.dataset.h) img.height = el.dataset.h;
    caption.textContent = el.dataset.caption || el.dataset.alt || '';
    counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    const single = items.length < 2;
    prev.hidden = next.hidden = single;
  }

  function go(delta) {
    index = (index + delta + items.length) % items.length;
    render();
  }

  items.forEach((el, i) => {
    el.addEventListener('click', () => {
      opener = el;
      index = i;
      render();
      dialog.showModal();
      lockScroll('lightbox');
    });
  });

  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('[data-lb-close]')) dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    }
  });
  dialog.addEventListener('close', () => {
    unlockScroll('lightbox');
    opener?.focus({ preventScroll: true });
  });
}
