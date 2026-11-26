/* Site entry point: shared behaviour on every page, then page-specific modules */
import { $, $$, prefersReducedMotion, showToast } from './utils.js';
import { initPreloader } from './preloader.js';
import { initMenu } from './menu.js';
import { initContact } from './contact.js';

window.__dmReady = true; // tells the inline fail-safe that JS loaded

/* ---------- reveal on scroll ---------- */
function initReveal() {
  const items = $$('[data-reveal]');
  if (!items.length) return;
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  items.forEach((el) => io.observe(el));
}

/* ---------- top bar: blur after 40px, hide on scroll down, show on scroll up ---------- */
function initTopbar() {
  const bar = $('.topbar');
  if (!bar) return;
  let lastY = window.scrollY;
  let ticking = false;

  function update() {
    const y = window.scrollY;
    const menuOpen = document.documentElement.classList.contains('is-locked');
    bar.classList.toggle('is-scrolled', y > 40);
    if (!menuOpen) {
      if (y > lastY + 6 && y > 160) bar.classList.add('is-hidden');
      else if (y < lastY - 6 || y <= 160) bar.classList.remove('is-hidden');
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
}

/* ---------- rotating role label ---------- */
function initRoleRotator() {
  const host = $('[data-role-rotator]');
  if (!host) return;
  const items = $$('span', host);
  items.forEach((el, i) => el.setAttribute('aria-hidden', i === 0 ? 'false' : 'true'));
  if (prefersReducedMotion() || items.length < 2) return;

  let current = 0;
  setInterval(() => {
    if (document.hidden) return;
    const old = items[current];
    current = (current + 1) % items.length;
    const nxt = items[current];
    old.classList.remove('is-active');
    old.classList.add('is-leaving');
    old.setAttribute('aria-hidden', 'true');
    nxt.classList.add('is-active');
    nxt.setAttribute('aria-hidden', 'false');
    setTimeout(() => old.classList.remove('is-leaving'), 800);
  }, 2500);
}

/* ---------- local time (New Delhi) ---------- */
function initClock() {
  const targets = $$('[data-clock]');
  if (!targets.length) return;
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    day: 'numeric',
    month: 'short',
  });

  function paint() {
    const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    const text = `${p.hour}:${p.minute}${String(p.dayPeriod).toLowerCase()} \u2022 ${p.day} ${p.month}`;
    targets.forEach((el) => {
      el.textContent = text;
    });
  }
  paint();
  // re-align to the next minute boundary, then tick every minute
  setTimeout(() => {
    paint();
    setInterval(paint, 60_000);
  }, 60_000 - (Date.now() % 60_000));
}

/* ---------- resume: graceful message while the PDF has not been added ---------- */
function initResume() {
  const links = $$('[data-resume]');
  if (!links.length) return;
  const message =
    'The resume PDF isn\u2019t available yet. Please <a href="mailto:deepanshmaurya.23@gmail.com" data-open-contact>email me</a> and I\u2019ll send it over.';

  let status = null; // null = unknown, true = exists, false = missing
  links.forEach((a) =>
    a.addEventListener('click', async (e) => {
      if (status === true) return;
      e.preventDefault();
      if (status === null && /^https?:$/.test(location.protocol)) {
        try {
          const res = await fetch(a.href, { method: 'HEAD' });
          status = res.ok;
        } catch (_) {
          status = false;
        }
      }
      if (status) {
        window.open(a.href, '_blank', 'noopener,noreferrer');
      } else {
        showToast(message);
      }
    })
  );
}

/* ---------- back to top ---------- */
function initBackToTop() {
  $$('[data-top]').forEach((btn) =>
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' }))
  );
}

/* ---------- Python projects grid, rendered from projects-data.js ---------- */
async function initProjectsGrid() {
  const grid = $('[data-projects-grid]');
  if (!grid) return;
  const { pythonProjects } = await import('./projects-data.js');
  grid.textContent = '';
  pythonProjects.forEach((p, i) => {
    const n = String(i + 1).padStart(2, '0');
    const filled = Boolean(p.title);
    const card = document.createElement('article');
    card.className = `proj${filled ? '' : ' proj--empty'}`;

    const num = document.createElement('span');
    num.className = 'proj__n';
    num.textContent = `Project ${n}`;
    const h = document.createElement('h3');
    h.textContent = filled ? p.title : `Project ${n}`;
    const para = document.createElement('p');
    para.textContent = filled ? p.blurb : 'Details coming soon.';
    card.append(num, h, para);

    // slot 01's image is already the page lead; later slots show their own
    if (filled && p.image && i > 0) {
      const img = document.createElement('img');
      img.className = 'proj__img';
      img.src = p.image;
      img.alt = `${p.title}: sample output`;
      img.loading = 'lazy';
      card.prepend(img);
    }

    if (filled && p.github) {
      const a = document.createElement('a');
      a.className = 'link-arrow';
      a.href = p.github;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'View on GitHub';
      card.appendChild(a);
    }
    grid.appendChild(card);
  });
}

/* ---------- boot ---------- */
async function boot() {
  const root = document.documentElement;

  initReveal();
  initTopbar();
  initRoleRotator();
  initClock();
  initMenu();
  initContact();
  initResume();
  initBackToTop();
  initProjectsGrid();

  // page-specific modules are only fetched where they are needed
  const loaders = [];
  if ($('[data-doors-grid]')) loaders.push(import('./doors.js').then((m) => m.initDoors()));
  if ($('[data-story]')) loaders.push(import('./timeline.js').then((m) => m.initTimeline()));
  if ($('[data-project-stack]')) loaders.push(import('./project-stack.js').then((m) => m.initProjectStack()));
  if ($('[data-lightbox]')) loaders.push(import('./lightbox.js').then((m) => m.initLightbox()));
  if ($('[data-portrait-reveal]')) loaders.push(import('./portrait-reveal.js').then((m) => m.initPortraitReveal()));
  if ($('[data-cord-layer]')) loaders.push(import('./cord-theme.js').then((m) => m.initCordTheme()));
  if ($('[data-role-flip]')) loaders.push(import('./role-flipcard.js').then((m) => m.initRoleFlipCard()));
  if ($('[data-ability-open]')) loaders.push(import('./ability-card.js').then((m) => m.initAbilityCard()));

  // Smooth white portal fade-in on destination pages (and instant reset on BFCache return)
  const portalFade = $('[data-portal-fade]');
  if (portalFade) {
    const dismissPortalFade = () => {
      requestAnimationFrame(() => portalFade.classList.add('is-done'));
    };
    dismissPortalFade();
    window.addEventListener('pageshow', dismissPortalFade);
  }

  // entry screen (resolves immediately when it is skipped), then start the hero
  await initPreloader();
  root.classList.add('is-ready');
  await Promise.all(loaders);
}

boot();
