/* Architectural arched-door showcase: hover-intent open, Back-safe reset, and Portal-Zoom click transition */
import { $, $$, prefersReducedMotion } from './utils.js';

const PORTAL_ZOOM_DELAY_MS = 220;
const PORTAL_VEIL_DELAY_MS = 320;
const PORTAL_NAV_MS = 800;

export function initDoors() {
  const section = $('[data-doors-section]') || $('#work');
  const grid = $('[data-doors-grid]');
  if (!section || !grid) return;

  const doors = $$('.arch-door', grid);
  const veil = $('[data-door-veil]', section);
  const countEl = $('[data-doors-count]', section);

  let navigating = false;
  let portalTimers = [];
  const navEntry = performance.getEntriesByType?.('navigation')?.[0];
  let requireFreshMouseMove = navEntry?.type === 'back_forward';
  let restoreOrigin = null;

  function clearPortalTimers() {
    portalTimers.forEach((id) => window.clearTimeout(id));
    portalTimers = [];
  }

  /* ---------- 1. Doors heading visibility ---------- */
  const head = $('.doors__head', section) || section;
  function revealHeading() {
    section.classList.add('is-title-in');
  }

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    revealHeading();
  } else {
    const rect = head.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.98) {
      revealHeading();
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.98)) {
            revealHeading();
            io.disconnect();
          }
        },
        { threshold: 0.01 }
      );
      io.observe(head);
    }
  }

  /* ---------- 2. Hover-intent open + Portal-Zoom click transition ---------- */
  const isTouchLike = () => window.matchMedia('(hover: none), (max-width: 1023px)').matches;

  function closeOtherDoors(except = null) {
    doors.forEach((door) => {
      if (door !== except) door.classList.remove('is-open');
    });
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!requireFreshMouseMove || e.pointerType === 'touch') return;
      if (!restoreOrigin) {
        restoreOrigin = { x: e.clientX, y: e.clientY };
        return;
      }
      if (Math.hypot(e.clientX - restoreOrigin.x, e.clientY - restoreOrigin.y) >= 4) {
        requireFreshMouseMove = false;
        restoreOrigin = null;
      }
    },
    { passive: true, capture: true }
  );

  doors.forEach((door) => {
    const link = $('.arch-door__link', door);
    const stage = $('.arch-door__stage', door) || door;
    if (!link) return;

    link.addEventListener('dragstart', (e) => e.preventDefault());

    const activateHover = (e) => {
      if (e.pointerType === 'touch' || isTouchLike() || navigating || requireFreshMouseMove) return;
      doors.forEach((d) => {
        if (d !== door) d.classList.remove('is-hovered');
      });
      door.classList.add('is-hovered');
    };

    door.addEventListener('pointerenter', activateHover);
    door.addEventListener('pointermove', activateHover);
    door.addEventListener('pointerleave', () => {
      if (!navigating) door.classList.remove('is-hovered');
    });

    link.addEventListener('click', (e) => {
      // Preserve standard browser behavior for new-tab / modifier clicks
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

      e.preventDefault();
      if (navigating) return;

      // On tablet/mobile/touch: 1st tap swings the door open to reveal details; 2nd tap enters portal
      if (isTouchLike() && !door.classList.contains('is-open')) {
        closeOtherDoors(door);
        door.classList.add('is-open');
        return;
      }

      navigating = true;
      closeOtherDoors(door);
      door.classList.remove('is-hovered');
      door.classList.add('is-opening');
      link.blur();

      const targetUrl = link.href;
      if (prefersReducedMotion()) {
        if (veil) veil.classList.add('is-active');
        portalTimers.push(
          window.setTimeout(() => {
            window.location.href = targetUrl;
          }, 80)
        );
        return;
      }

      // Compute portal transform-origin centered inside the clicked doorway arch relative to .doors__grid
      const gridRect = grid.getBoundingClientRect();
      const archRect = stage.getBoundingClientRect();
      const originX = archRect.left - gridRect.left + archRect.width * 0.5;
      const originY = archRect.top - gridRect.top + archRect.height * 0.48;
      const scaleNeeded = Math.max(4.2, window.innerWidth / Math.max(120, archRect.width * 0.72), window.innerHeight / Math.max(180, archRect.height * 0.72));

      grid.style.transformOrigin = `${originX.toFixed(1)}px ${originY.toFixed(1)}px`;
      grid.style.setProperty('--portal-scale', scaleNeeded.toFixed(2));

      // Phase 2: zoom viewport straight through the open white doorway portal
      portalTimers.push(
        window.setTimeout(() => {
          grid.classList.add('is-portal-zooming');
        }, PORTAL_ZOOM_DELAY_MS)
      );

      // Phase 2b: smooth full-screen white portal veil peaking before navigation
      portalTimers.push(
        window.setTimeout(() => {
          if (veil) veil.classList.add('is-active');
        }, PORTAL_VEIL_DELAY_MS)
      );

      // Phase 3: navigate into the destination category page
      portalTimers.push(
        window.setTimeout(() => {
          window.location.href = targetUrl;
        }, PORTAL_NAV_MS)
      );
    });
  });

  function resetDoorsState(isBackRestore = true) {
    clearPortalTimers();
    navigating = false;
    if (isBackRestore) {
      requireFreshMouseMove = true;
      restoreOrigin = null;
    }
    section.classList.add('is-resetting');
    grid.classList.remove('is-portal-zooming');
    grid.style.transformOrigin = '';
    grid.style.removeProperty('--portal-scale');
    if (veil) veil.classList.remove('is-active');
    doors.forEach((door) => door.classList.remove('is-open', 'is-opening', 'is-hovered'));
    const active = document.activeElement;
    if (active && typeof active.blur === 'function' && active.closest('.arch-door')) {
      active.blur();
    }
    void section.offsetWidth;
    requestAnimationFrame(() => section.classList.remove('is-resetting'));
  }

  if (requireFreshMouseMove) {
    resetDoorsState(true);
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.arch-door')) closeOtherDoors();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') resetDoorsState(false);
  });

  window.addEventListener('pagehide', () => resetDoorsState(true));
  window.addEventListener('pageshow', (e) => {
    const type = performance.getEntriesByType?.('navigation')?.[0]?.type;
    if (e.persisted || type === 'back_forward') {
      resetDoorsState(true);
    }
  });
  window.addEventListener('popstate', () => resetDoorsState(true));

  /* ---------- 3. Mobile carousel counter ---------- */
  if (countEl && doors.length) {
    let raf = 0;
    const updateCount = () => {
      raf = 0;
      if (window.innerWidth >= 768) return;
      const center = grid.scrollLeft + grid.clientWidth / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      doors.forEach((door, i) => {
        const doorCenter = door.offsetLeft + door.offsetWidth / 2;
        const d = Math.abs(doorCenter - center);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      });
      countEl.textContent = `${String(bestIdx + 1).padStart(2, '0')} / ${String(doors.length).padStart(2, '0')}`;
    };

    grid.addEventListener(
      'scroll',
      () => {
        if (!raf) raf = requestAnimationFrame(updateCount);
      },
      { passive: true }
    );
    window.addEventListener('resize', updateCount);
    updateCount();
  }
}
