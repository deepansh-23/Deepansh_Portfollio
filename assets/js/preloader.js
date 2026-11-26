/* Preloader / entry screen.
   The inline <head> script adds `has-preloader` to <html> only when the
   preloader should run (first visit in this session, no #hash, motion allowed).
   Resolves once the visitor has entered (or immediately when skipped). */

const MIN_MS = 1200; // minimum time so it feels intentional
const MAX_MS = 8000; // never wait longer than this for slow assets
const SESSION_KEY = 'dm-entered';

function decodeImage(img) {
  if (!img) return Promise.resolve();
  const ready = img.decode ? img.decode() : Promise.resolve();
  return ready.catch(() => {});
}

export function initPreloader() {
  const root = document.documentElement;
  const el = document.getElementById('preloader');

  if (!el || !root.classList.contains('has-preloader')) {
    return Promise.resolve();
  }

  const countEl = el.querySelector('[data-pre-count]');
  const barEl = el.querySelector('[data-pre-bar]');
  const heroImg = document.getElementById('hero-img');

  let fontsDone = false;
  let imageDone = false;
  fontsReady().then(() => (fontsDone = true));
  decodeImage(heroImg).then(() => (imageDone = true));

  return new Promise((resolve) => {
    const start = performance.now();
    let shown = 0;
    let loaded = false;

    function leave() {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch (_) {
        /* storage may be blocked; the preloader will simply show again */
      }
      el.classList.add('is-leaving');
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        root.classList.remove('has-preloader');
        resolve();
      };
      // start hero animations while the overlay is still sliding away
      setTimeout(resolve, 350);
      el.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, 1100);
    }

    function frame(now) {
      const elapsed = now - start;
      const timeCap = Math.min(1, elapsed / MIN_MS);
      const eased = 1 - Math.pow(1 - timeCap, 3);
      const real = (fontsDone ? 50 : 0) + (imageDone ? 50 : 0);
      const forced = elapsed > MAX_MS;
      // the counter can never run ahead of what has really loaded (35 / 70 / 100)
      const cap = real === 100 ? 100 : 35 + real * 0.7;
      const target = forced ? 100 : Math.min(eased * 100, cap);
      shown += (target - shown) * 0.2;
      if (target - shown < 0.4) shown = target;

      countEl.textContent = String(Math.round(shown)).padStart(3, '0');
      barEl.style.transform = `scaleX(${shown / 100})`;

      if (!loaded && shown >= 100) {
        loaded = true;
        el.setAttribute('aria-busy', 'false');
        setTimeout(leave, 120);
        return;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}

function fontsReady() {
  return document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
}
