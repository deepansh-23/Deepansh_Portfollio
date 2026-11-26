/* Sticky stacking project card deck: scroll depth recession & full project detail drawer */
import { $, $$, lockScroll, unlockScroll, prefersReducedMotion } from './utils.js';

export function initProjectStack() {
  const stack = $('[data-project-stack]');
  const drawer = document.getElementById('project-drawer');
  const drawerBody = $('[data-drawer-body]', drawer);
  const drawerScroll = $('[data-drawer-scroll]', drawer);
  const drawerLabel = $('[data-drawer-label]', drawer);
  const drawerClose = $('[data-drawer-close]', drawer);
  const detailStash = $('[data-detail-stash]');

  const cards = stack ? $$('[data-stack-card]', stack) : [];

  /* ---------- 1. Scroll depth scale & brightness compression ---------- */
  function updateStackDepth() {
    if (cards.length < 2 || prefersReducedMotion()) {
      cards.forEach((card) => card.style.setProperty('--stack-depth', '0'));
      return;
    }

    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) {
        card.style.setProperty('--stack-depth', '0');
        return;
      }
      const r = card.getBoundingClientRect();
      const nr = next.getBoundingClientRect();
      const overlapDistance = Math.max(120, r.height * 0.55);
      // Starts compressing as the next card approaches/covers the current card's top band
      const depth = Math.min(1, Math.max(0, (r.bottom - nr.top) / overlapDistance));
      card.style.setProperty('--stack-depth', depth.toFixed(3));
    });
  }

  let raf = 0;
  function requestDepthUpdate() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      updateStackDepth();
    });
  }

  if (cards.length) {
    window.addEventListener('scroll', requestDepthUpdate, { passive: true });
    window.addEventListener('resize', requestDepthUpdate);
    updateStackDepth();
  }

  /* ---------- 2. Accessible Full-Height Detail Drawer ---------- */
  if (!drawer || !drawerBody || !detailStash) return;

  let activePanel = null;
  let openerCard = null;
  let closeTimer = 0;

  function returnActivePanel() {
    if (activePanel) {
      activePanel.hidden = true;
      detailStash.appendChild(activePanel);
      activePanel = null;
    }
  }

  function openDetail(panelId, triggerEl = null, labelText = '') {
    const panel = document.getElementById(panelId);
    if (!panel) return;

    window.clearTimeout(closeTimer);
    returnActivePanel();

    openerCard = triggerEl;
    activePanel = panel;
    panel.hidden = false;
    $$('[data-reveal]', panel).forEach((el) => el.classList.add('is-in'));
    drawerBody.appendChild(panel);

    if (drawerLabel) {
      drawerLabel.textContent = labelText || 'Project details';
    }

    drawer.hidden = false;
    lockScroll('drawer');
    if (drawerScroll) drawerScroll.scrollTop = 0;
    void drawer.offsetWidth;
    drawer.classList.add('is-open');

    if (drawerClose) drawerClose.focus({ preventScroll: true });
  }

  function closeDrawer() {
    if (drawer.hidden) return;
    drawer.classList.remove('is-open');
    unlockScroll('drawer');

    const finish = () => {
      drawer.hidden = true;
      returnActivePanel();
      openerCard?.focus({ preventScroll: true });
      openerCard = null;
    };

    if (prefersReducedMotion()) {
      finish();
    } else {
      closeTimer = window.setTimeout(finish, 300);
    }
  }

  cards.forEach((card) => {
    const targetId = card.dataset.detailTarget;
    const labelText = card.dataset.detailTitle || card.querySelector('.stack-card__title')?.textContent?.trim() || 'Project details';

    card.addEventListener('click', (e) => {
      // Allow external links or mailto inside a card if any, otherwise open the detail showcase
      const anchor = e.target.closest('a[href]');
      if (anchor && (anchor.target === '_blank' || anchor.href.startsWith('mailto:'))) return;
      if (anchor) e.preventDefault();
      openDetail(targetId, card, labelText);
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDetail(targetId, card, labelText);
      }
    });
  });

  if (drawerClose) {
    drawerClose.addEventListener('click', closeDrawer);
  }

  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) closeDrawer();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || drawer.hidden) return;
    // Let the native <dialog id="lightbox"> close first if it is currently open on top
    const lightbox = document.getElementById('lightbox');
    if (lightbox && lightbox.open) return;
    e.preventDefault();
    closeDrawer();
  });

  /* ---------- 3. Preserve hash deep-links (e.g. redirects to #travel-companion or #lens-guide) ---------- */
  const hash = location.hash.replace(/^#/, '');
  if (hash) {
    const matchingCard = cards.find((c) => c.dataset.hashTarget === hash);
    if (matchingCard) {
      const targetId = matchingCard.dataset.detailTarget;
      const labelText = matchingCard.dataset.detailTitle || '';
      requestAnimationFrame(() => openDetail(targetId, matchingCard, labelText));
    }
  }
}
