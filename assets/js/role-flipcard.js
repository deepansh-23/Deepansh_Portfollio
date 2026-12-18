/* Spiral-Notepad 3-D Role Flip-Card Controller (no external libraries) */
import { $, prefersReducedMotion } from './utils.js';

const ROLES = [
  'Python Developer',
  'AI & LLM Integrator',
  'Backend/API Builder',
  'UI/UX Designer',
  'Web Developer',
  'Full-Stack Web Developer',
  'Node.js & CMS Developer',
  'Web & UI/UX Designer',
];

const HOLD_MS = 2450;
const FLIP_MS = 750; // 2450 + 750 = 3200ms cycle
const SETTLE_MS = 220;
const REDUCED_CYCLE_MS = 2850;
const REDUCED_FADE_MS = 350; // 2850 + 350 = 3200ms cycle
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function formatCounter(idx, total) {
  return `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
}

export function initRoleFlipCard() {
  const root = $('[data-role-flip]');
  if (!root) return;

  const sheet = root.querySelector('.flipcard__sheet');
  const frontFace = root.querySelector('.flipcard__front');
  const backFace = root.querySelector('.flipcard__back');
  const shade = root.querySelector('.flipcard__shade');
  const under = root.querySelector('.flipcard__under');
  const underShadow = root.querySelector('.flipcard__under-shadow');
  const frontRole = root.querySelector('[data-flip-current-role]');
  const frontCount = root.querySelector('[data-flip-current-count]');
  const underRole = root.querySelector('[data-flip-next-role]');
  const underCount = root.querySelector('[data-flip-next-count]');

  if (!sheet || !frontRole || !underRole) return;

  let index = 0;
  let timer = 0;
  let fadeTimer = 0;
  let anim = null;
  let backAnim = null;
  let frontAnim = null;
  let shadeAnim = null;
  let underAnim = null;
  let underShadowAnim = null;
  let settleAnim = null;
  let hovering = false;
  let focusing = false;
  let pressing = false;
  let inView = true;

  function render() {
    const nextIdx = (index + 1) % ROLES.length;
    frontRole.textContent = ROLES[index];
    if (frontCount) frontCount.textContent = formatCounter(index, ROLES.length);
    underRole.textContent = ROLES[nextIdx];
    if (underCount) underCount.textContent = formatCounter(nextIdx, ROLES.length);
  }

  function isPaused() {
    return hovering || focusing || pressing || document.hidden || !inView;
  }

  function clearTimers() {
    clearTimeout(timer);
    clearTimeout(fadeTimer);
    timer = 0;
    fadeTimer = 0;
    root.classList.remove('is-fading');
  }

  function cancelFlipAnims() {
    anim?.cancel();
    backAnim?.cancel();
    frontAnim?.cancel();
    shadeAnim?.cancel();
    underAnim?.cancel();
    underShadowAnim?.cancel();
    anim = null;
    backAnim = null;
    frontAnim = null;
    shadeAnim = null;
    underAnim = null;
    underShadowAnim = null;
  }

  function schedule() {
    if (timer || fadeTimer || isPaused() || anim) return;
    const wait = prefersReducedMotion() ? REDUCED_CYCLE_MS : HOLD_MS;
    timer = window.setTimeout(runStep, wait);
  }

  function runStep() {
    timer = 0;
    if (isPaused()) return;

    if (prefersReducedMotion()) {
      root.classList.add('is-reduced', 'is-fading');
      fadeTimer = window.setTimeout(() => {
        fadeTimer = 0;
        index = (index + 1) % ROLES.length;
        render();
        root.classList.remove('is-fading');
        schedule();
      }, REDUCED_FADE_MS);
      return;
    }

    root.classList.remove('is-reduced');
    settleAnim?.cancel();
    settleAnim = null;

    // Two-phase 3-D top-ring flip (keep opacity off .flipcard__sheet so preserve-3d stays intact)
    anim = sheet.animate(
      [
        { transform: 'rotateX(0deg) scaleY(1)', offset: 0 },
        { transform: 'rotateX(-75deg) scaleY(0.99)', offset: 0.45 },
        { transform: 'rotateX(-165deg) scaleY(0.96)', offset: 1 },
      ],
      { duration: FLIP_MS, easing: EASE, fill: 'forwards' }
    );

    if (frontFace) {
      frontAnim = frontFace.animate(
        [
          { boxShadow: '0 2px 6px rgba(15, 14, 14, 0.06)', offset: 0 },
          { boxShadow: '0 22px 34px rgba(15, 14, 14, 0.34)', offset: 0.45 },
          { boxShadow: '0 6px 12px rgba(15, 14, 14, 0.1)', offset: 1 },
        ],
        { duration: FLIP_MS, easing: EASE, fill: 'forwards' }
      );
    }

    if (backFace) {
      backAnim = backFace.animate(
        [
          { opacity: 1, offset: 0 },
          { opacity: 1, offset: 0.75 },
          { opacity: 0, offset: 1 },
        ],
        { duration: FLIP_MS, easing: EASE, fill: 'forwards' }
      );
    }

    if (shade) {
      shadeAnim = shade.animate(
        [
          { opacity: 0, offset: 0 },
          { opacity: 0.48, offset: 0.45 },
          { opacity: 0.25, offset: 0.75 },
          { opacity: 0, offset: 1 },
        ],
        { duration: FLIP_MS, easing: EASE, fill: 'forwards' }
      );
    }

    if (under) {
      underAnim = under.animate(
        [
          { filter: 'brightness(0.94)', offset: 0 },
          { filter: 'brightness(0.96)', offset: 0.45 },
          { filter: 'brightness(1)', offset: 1 },
        ],
        { duration: FLIP_MS, easing: EASE, fill: 'forwards' }
      );
    }

    if (underShadow) {
      underShadowAnim = underShadow.animate(
        [
          { opacity: 0.08, offset: 0 },
          { opacity: 0.46, offset: 0.45 },
          { opacity: 0.14, offset: 0.78 },
          { opacity: 0, offset: 1 },
        ],
        { duration: FLIP_MS, easing: EASE, fill: 'forwards' }
      );
    }

    anim.onfinish = () => {
      index = (index + 1) % ROLES.length;
      render();
      cancelFlipAnims();

      // Tactile 220ms micro-settle on newly uncovered page
      if (frontFace && !isPaused()) {
        settleAnim = frontFace.animate(
          [
            { transform: 'rotateX(0deg) translateY(2px)' },
            { transform: 'rotateX(0deg) translateY(0)' },
          ],
          { duration: SETTLE_MS, easing: EASE }
        );
      }

      schedule();
    };

    anim.oncancel = () => {
      anim = null;
      backAnim = null;
      frontAnim = null;
      shadeAnim = null;
      underAnim = null;
      underShadowAnim = null;
    };
  }

  function syncPauseState() {
    if (isPaused()) {
      clearTimers();
    } else {
      schedule();
    }
  }

  root.addEventListener('mouseenter', () => {
    hovering = true;
    syncPauseState();
  });
  root.addEventListener('mouseleave', () => {
    hovering = false;
    syncPauseState();
  });
  root.addEventListener('focusin', () => {
    focusing = true;
    syncPauseState();
  });
  root.addEventListener('focusout', () => {
    focusing = false;
    syncPauseState();
  });
  root.addEventListener('pointerdown', () => {
    pressing = true;
    syncPauseState();
  });
  window.addEventListener('pointerup', () => {
    if (!pressing) return;
    pressing = false;
    syncPauseState();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimers();
      if (anim) {
        anim.onfinish = null;
        cancelFlipAnims();
        index = (index + 1) % ROLES.length;
        render();
      }
    } else {
      clearTimers();
      schedule();
    }
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        syncPauseState();
      },
      { threshold: 0.05 }
    );
    io.observe(root);
  }

  if (prefersReducedMotion()) {
    root.classList.add('is-reduced');
  }

  render();
  schedule();
}
