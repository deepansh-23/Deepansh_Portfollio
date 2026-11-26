/* Full-screen menu overlay */
import { $, $$, lockScroll, unlockScroll, trapTab } from './utils.js';

export function initMenu() {
  const menu = $('[data-menu]');
  const toggle = $('.menu-btn');
  if (!menu || !toggle) return;

  const label = $('[data-menu-label]', toggle);
  const inertTargets = $$('main, .footer, .toast');
  let lastFocus = null;

  menu.setAttribute('aria-hidden', 'true');

  const isOpen = () => menu.classList.contains('is-open');

  function open() {
    if (isOpen()) return;
    lastFocus = document.activeElement;
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-expanded', 'true');
    if (label) label.textContent = 'Close';
    inertTargets.forEach((el) => el.setAttribute('inert', ''));
    lockScroll('menu');
    // keep the bar visible while the menu is open
    $('.topbar')?.classList.remove('is-hidden');
    const first = $('.menu__link', menu);
    setTimeout(() => first?.focus({ preventScroll: true }), 120);
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen()) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false');
    if (label) label.textContent = 'Menu';
    inertTargets.forEach((el) => el.removeAttribute('inert'));
    unlockScroll('menu');
    if (restoreFocus) (lastFocus && lastFocus.focus ? lastFocus : toggle).focus({ preventScroll: true });
  }

  toggle.addEventListener('click', () => (isOpen() ? close() : open()));

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    trapTab(e, [toggle, menu]);
  });

  // links and the empty "backdrop" area close the menu
  menu.addEventListener('click', (e) => {
    const link = e.target.closest('a, button');
    if (link && menu.contains(link)) {
      close({ restoreFocus: false });
      return;
    }
    if (e.target === menu || e.target.classList.contains('menu__inner')) close();
  });

  // opening the contact modal from the menu
  document.addEventListener('dm:close-menu', () => close({ restoreFocus: false }));
}
