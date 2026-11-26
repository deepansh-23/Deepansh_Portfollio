/* Shared helpers */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
export const prefersReducedMotion = () => reducedMotionQuery.matches;

/* ---- scroll lock (reference counted so menu + modal can overlap safely) ---- */
const locks = new Set();

export function lockScroll(key) {
  locks.add(key);
  document.documentElement.classList.add('is-locked');
}

export function unlockScroll(key) {
  locks.delete(key);
  if (!locks.size) document.documentElement.classList.remove('is-locked');
}

/* ---- focus helpers ---- */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusables(root) {
  return $$(FOCUSABLE, root).filter((el) => el.offsetParent !== null || el === document.activeElement);
}

/**
 * Keeps Tab / Shift+Tab inside the given list of containers.
 * Call from a keydown handler while an overlay is open.
 */
export function trapTab(event, containers) {
  if (event.key !== 'Tab') return;
  const items = containers.flatMap((c) => focusables(c));
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !items.includes(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !items.includes(active))) {
    event.preventDefault();
    first.focus();
  }
}

/* ---- toast ---- */
let toastEl;
let toastTimer;

export function showToast(html, ms = 6000) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.innerHTML = html;
  // force reflow so the transition runs even on repeated calls
  void toastEl.offsetWidth;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), ms);
}
