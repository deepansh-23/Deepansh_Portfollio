/* "My ability card" anchored ID-badge (desktop) / bottom sheet (mobile) */
import { $, $$, prefersReducedMotion } from './utils.js';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function initAbilityCard() {
  const trigger = $('[data-ability-open]');
  const backdrop = $('[data-ability-backdrop]');
  const badge = $('[data-ability-dialog]');
  if (!trigger || !backdrop || !badge) return;

  const closeBtn = $('[data-ability-close]', badge);
  const workBtn = $('[data-ability-work]', badge);
  const portrait = $('[data-portrait-reveal]');

  let isOpen = false;

  function placeDesktopBadge() {
    if (window.innerWidth <= 720) {
      badge.style.left = '';
      badge.style.top = '';
      return;
    }

    const ref = (portrait || trigger).getBoundingClientRect();
    const bw = 340;
    const bh = Math.min(badge.scrollHeight || 480, window.innerHeight - 40);
    const pad = 16;

    // Anchor beside the left edge of the portrait, falling back right if tight
    let left = ref.left - bw - 20;
    if (left < pad) left = Math.min(window.innerWidth - bw - pad, ref.left + 20);
    left = Math.max(pad, Math.min(window.innerWidth - bw - pad, left));

    let top = ref.bottom - bh - 24;
    top = Math.max(pad + 56, Math.min(window.innerHeight - bh - pad, top));

    badge.style.left = `${Math.round(left)}px`;
    badge.style.top = `${Math.round(top)}px`;
  }

  function openCard() {
    if (isOpen) return;
    isOpen = true;
    backdrop.hidden = false;
    placeDesktopBadge();
    trigger.setAttribute('aria-expanded', 'true');
    if (window.innerWidth <= 720) {
      document.documentElement.classList.add('is-locked');
    }
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      (closeBtn || badge).focus({ preventScroll: true });
    });
  }

  function closeCard({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    backdrop.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('is-locked');

    const finish = () => {
      if (!isOpen) backdrop.hidden = true;
    };
    if (prefersReducedMotion()) {
      finish();
    } else {
      window.setTimeout(finish, 240);
    }

    if (restoreFocus) trigger.focus({ preventScroll: true });
  }

  trigger.addEventListener('click', () => {
    if (isOpen) closeCard();
    else openCard();
  });

  closeBtn?.addEventListener('click', () => closeCard());

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeCard();
  });

  workBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    closeCard({ restoreFocus: false });
    const target = $('#work');
    target?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  });

  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeCard();
      return;
    }
    if (e.key === 'Tab') {
      const items = $$(FOCUSABLE, badge).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === badge)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (!isOpen) return;
    placeDesktopBadge();
    if (window.innerWidth <= 720) {
      document.documentElement.classList.add('is-locked');
    } else {
      document.documentElement.classList.remove('is-locked');
    }
  });
}
