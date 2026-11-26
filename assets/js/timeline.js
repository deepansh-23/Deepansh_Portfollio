/* "My story": scroll-driven timeline with odometer + counter + vertical middle track line */
import { $, $$, prefersReducedMotion } from './utils.js';

const DESKTOP = window.matchMedia('(min-width: 900px)');

/* ---------- odometer ----------
   Each character position is a vertical strip of the characters that position
   can show across all steps (plus 0-9 when it shows digits, so numbers really
   roll). Moving to a step slides every strip to that step's character. */
function buildOdometer(host, labels) {
  const length = Math.max(...labels.map((l) => l.length));
  const padded = labels.map((l) => l.padEnd(length, ' '));
  const slots = [];

  host.textContent = '';
  for (let i = 0; i < length; i += 1) {
    let chars = [...new Set(padded.map((l) => l[i]))];
    if (chars.some((c) => /\d/.test(c))) {
      // a position that ever shows a digit gets the full 0-9 reel so it rolls like an odometer
      chars = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ...chars.filter((c) => !/\d/.test(c))];
    }

    const slot = document.createElement('span');
    slot.className = 'odo__slot';
    const strip = document.createElement('span');
    strip.className = 'odo__strip';
    strip.style.setProperty('--k', i);
    chars.forEach((c) => {
      const ch = document.createElement('span');
      ch.className = 'odo__ch';
      ch.textContent = c;
      strip.appendChild(ch);
    });
    slot.appendChild(strip);
    host.appendChild(slot);
    slots.push({ slot, strip, chars });
  }

  function lineHeight() {
    const first = slots[0].strip.firstElementChild;
    return first.getBoundingClientRect().height;
  }

  function show(index) {
    const target = padded[index];
    const h = lineHeight();
    slots.forEach(({ slot, strip, chars }, i) => {
      const at = chars.indexOf(target[i]);
      strip.style.transform = `translateY(${-at * h}px)`;
      // slot is only as wide as the character it currently shows
      slot.style.width = `${strip.children[at].getBoundingClientRect().width}px`;
    });
  }

  return { show };
}

export function initTimeline() {
  const section = $('[data-story]');
  if (!section) return;

  const steps = $$('[data-step]', section);
  const odoHost = $('[data-odo]', section);
  const counterNow = $('[data-counter-now]', section);
  const rail = $('[data-counter-rail]', section);
  const storyTimeline = $('[data-story-timeline]', section);
  const timelineRail = $('[data-timeline-rail]', section);
  const storyRail = $('[data-story-rail]', section);
  const n = steps.length;
  const odo = buildOdometer(odoHost, steps.map((s) => s.dataset.label));

  section.style.setProperty('--n', n);
  document.fonts?.ready.then(() => odo.show(active));

  let active = 0;
  let sticky = false;

  function setActive(index) {
    steps.forEach((s, i) => {
      s.classList.toggle('is-active', i === index);
      s.classList.toggle('is-past', i < index);
    });
    if (index !== active || !odoHost.dataset.ready) {
      active = index;
      odo.show(index);
      odoHost.dataset.ready = '1';
    }
    counterNow.textContent = String(index + 1).padStart(2, '0');
    rail.style.transform = `scaleX(${(index + 1) / n})`;
  }

  function progress() {
    const rect = section.getBoundingClientRect();
    const range = section.offsetHeight - window.innerHeight;
    return Math.min(1, Math.max(0, -rect.top / range));
  }

  function updateVerticalRail(stickyProg = null) {
    if (!storyRail) return;
    let p = stickyProg;
    if (p === null && storyTimeline) {
      const r = storyTimeline.getBoundingClientRect();
      const triggerY = window.innerHeight * 0.52;
      p = Math.min(1, Math.max(0, (triggerY - r.top) / Math.max(1, r.height)));
    }
    if (p !== null) {
      storyRail.style.height = `${(p * 100).toFixed(2)}%`;
      if (timelineRail) timelineRail.classList.toggle('is-at-start', p <= 0.04);
    }
  }

  function onScroll() {
    if (sticky) {
      const p = progress();
      setActive(Math.min(n - 1, Math.floor(p * n)));
      updateVerticalRail(p);
    } else {
      updateVerticalRail(null);
    }
  }

  function scrollToStep(i) {
    const range = section.offsetHeight - window.innerHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + ((i + 0.5) / n) * range,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  function applyMode() {
    sticky = DESKTOP.matches && !prefersReducedMotion();
    section.classList.toggle('is-sticky', sticky);
    steps.forEach((s) => s.classList.toggle('is-past', false));
    if (sticky) {
      onScroll();
      if (!steps.some((s) => s.classList.contains('is-active'))) setActive(0);
    } else {
      steps.forEach((s) => s.classList.remove('is-active', 'is-past'));
      updateVerticalRail(null);
    }
    odo.show(active);
  }

  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        onScroll();
        ticking = false;
      });
    },
    { passive: true }
  );
  window.addEventListener('resize', () => {
    applyMode();
  });
  DESKTOP.addEventListener('change', applyMode);

  steps.forEach((step, i) => {
    // clicking a dimmed step jumps to it
    step.addEventListener('click', (e) => {
      if (sticky && i !== active && !e.target.closest('a')) scrollToStep(i);
    });
    // keyboard focus on a collapsed step (e.g. its link) brings that step forward
    step.addEventListener('focusin', () => {
      if (sticky && i !== active) scrollToStep(i);
    });
  });

  setActive(0);
  applyMode();
}
