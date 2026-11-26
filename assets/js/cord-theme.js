/* Hanging Pull-Cord Theme Toggle: Verlet rope + wooden teardrop + light/dark switch */
import { $, prefersReducedMotion } from './utils.js';

const THEME_KEY = 'dm-theme';
const SEGMENTS = 14;
const GRAVITY = 0.9;
const DAMPING = 0.985;
const ITERATIONS = 12;
const MAX_PULL = 140;

function getTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function applyTheme(next) {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const color = next === 'dark' ? '#1C1A1B' : '#EBE7E3';

  const commit = () => {
    root.setAttribute('data-theme', next);
    if (meta) meta.setAttribute('content', color);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
  };

  if (prefersReducedMotion()) {
    commit();
    return;
  }

  if (typeof document.startViewTransition === 'function') {
    document.startViewTransition(commit);
  } else {
    root.classList.add('is-theme-switching');
    commit();
    setTimeout(() => root.classList.remove('is-theme-switching'), 340);
  }
}

export function initCordTheme() {
  const layer = $('[data-cord-layer]');
  if (!layer) return;

  const canvas = layer.querySelector('.cord-canvas');
  const btn = layer.querySelector('[data-cord-switch]');
  if (!canvas || !btn) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = 1;
  let anchorX = 0;
  let restLen = 260;
  let segLen = restLen / SEGMENTS;

  const nodes = Array.from({ length: SEGMENTS + 1 }, () => ({ x: 0, y: 0, ox: 0, oy: 0 }));

  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dragTargetX = 0;
  let dragTargetY = 0;
  let maxDownDelta = 0;
  let movedDist = 0;
  let raf = 0;
  let idleTicks = 0;

  function syncSwitchState(theme = getTheme()) {
    const dark = theme === 'dark';
    btn.setAttribute('aria-checked', String(dark));
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function computeLayout() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mobile = vw < 900;
    if (mobile) {
      anchorX = Math.round(vw * 0.94);
      restLen = Math.max(140, Math.min(180, vh * 0.19));
    } else {
      const containerEl = document.querySelector('.hero .container');
      const rect = containerEl ? containerEl.getBoundingClientRect() : { right: vw - 48 };
      anchorX = Math.round(Math.min(vw - 28, rect.right + 25));
      restLen = Math.max(200, Math.min(380, vh * 0.38));
    }
    segLen = restLen / SEGMENTS;
  }

  function resetNodes() {
    for (let i = 0; i <= SEGMENTS; i += 1) {
      nodes[i].x = anchorX;
      nodes[i].y = i * segLen;
      nodes[i].ox = anchorX;
      nodes[i].oy = i * segLen;
    }
    positionButton();
  }

  function positionButton() {
    const tip = nodes[SEGMENTS];
    btn.style.left = `${tip.x}px`;
    btn.style.top = `${tip.y + 24}px`;
  }

  function stepPhysics() {
    for (let i = 1; i <= SEGMENTS; i += 1) {
      const n = nodes[i];
      if (dragging && i === SEGMENTS) continue;
      const vx = (n.x - n.ox) * DAMPING;
      const vy = (n.y - n.oy) * DAMPING;
      n.ox = n.x;
      n.oy = n.y;
      n.x += vx;
      n.y += vy + GRAVITY;
    }

    if (dragging) {
      const tip = nodes[SEGMENTS];
      // Slight resistance + clamp max pull downward
      const clampedY = Math.max(24, Math.min(restLen + MAX_PULL, dragTargetY));
      const clampedX = anchorX + Math.max(-90, Math.min(90, (dragTargetX - anchorX) * 0.72));
      tip.x = clampedX;
      tip.y = clampedY;
      tip.ox = clampedX;
      tip.oy = clampedY;
    }

    for (let iter = 0; iter < ITERATIONS; iter += 1) {
      nodes[0].x = anchorX;
      nodes[0].y = 0;

      for (let i = 0; i < SEGMENTS; i += 1) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        // Allow rope to stretch slightly when pulled past rest length
        const targetSeg = dragging ? Math.max(segLen, (nodes[SEGMENTS].y / SEGMENTS) * 0.98) : segLen;
        const diff = (targetSeg - dist) / dist;

        if (i === 0) {
          b.x += dx * diff;
          b.y += dy * diff;
        } else if (dragging && i + 1 === SEGMENTS) {
          a.x -= dx * diff;
          a.y -= dy * diff;
        } else {
          a.x -= dx * diff * 0.5;
          a.y -= dy * diff * 0.5;
          b.x += dx * diff * 0.5;
          b.y += dy * diff * 0.5;
        }
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, vw, vh);
    const isLight = getTheme() === 'light';

    ctx.save();
    if (isLight) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 3;
    }

    // 1. Braided cream rope (~7px wide)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#dfd6c5';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    for (let i = 1; i < SEGMENTS; i += 1) {
      const xc = (nodes[i].x + nodes[i + 1].x) * 0.5;
      const yc = (nodes[i].y + nodes[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(nodes[i].x, nodes[i].y, xc, yc);
    }
    ctx.lineTo(nodes[SEGMENTS].x, nodes[SEGMENTS].y);
    ctx.stroke();

    // Diagonal twisted-strand ticks every ~4px
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#b9ad98';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < SEGMENTS; i += 1) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const steps = Math.max(1, Math.floor(len / 4));
      for (let s = 0; s < steps; s += 1) {
        const t = s / steps;
        const px = a.x + dx * t;
        const py = a.y + dy * t;
        ctx.beginPath();
        ctx.moveTo(px - nx * 2.8 - (dx / len) * 1.6, py - ny * 2.8 - (dy / len) * 1.6);
        ctx.lineTo(px + nx * 2.8 + (dx / len) * 1.6, py + ny * 2.8 + (dy / len) * 1.6);
        ctx.stroke();
      }
    }

    // 2. Brass collar + wooden teardrop pull rotated along last segment
    const prev = nodes[SEGMENTS - 1];
    const tip = nodes[SEGMENTS];
    const angle = Math.atan2(tip.x - prev.x, tip.y - prev.y);

    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(-angle);

    if (isLight) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 3;
    }

    // Brass collar (10x12 px)
    const collarGrad = ctx.createLinearGradient(-5, 0, 5, 0);
    collarGrad.addColorStop(0, '#8a6a22');
    collarGrad.addColorStop(0.45, '#b8923f');
    collarGrad.addColorStop(1, '#8a6a22');
    ctx.fillStyle = collarGrad;
    ctx.beginPath();
    ctx.roundRect(-5, -2, 10, 12, 2);
    ctx.fill();

    // Wooden teardrop pull (32x46 px)
    const woodGrad = ctx.createLinearGradient(-16, 10, 16, 54);
    woodGrad.addColorStop(0, '#ab805f');
    woodGrad.addColorStop(0.45, '#865636');
    woodGrad.addColorStop(1, '#5a3520');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(6, 15, 16, 26, 16, 38);
    ctx.bezierCurveTo(16, 49, 9, 55, 0, 55);
    ctx.bezierCurveTo(-9, 55, -16, 49, -16, 38);
    ctx.bezierCurveTo(-16, 26, -6, 15, 0, 9);
    ctx.closePath();
    ctx.fill();

    // Subtle glossy highlight on the left shoulder of the teardrop
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255, 240, 225, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-6, 33, 3.2, 9.5, -0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  function kineticEnergy() {
    let sum = 0;
    for (let i = 1; i <= SEGMENTS; i += 1) {
      const n = nodes[i];
      sum += Math.abs(n.x - n.ox) + Math.abs(n.y - n.oy);
    }
    return sum;
  }

  function loop() {
    raf = 0;
    if (document.hidden || prefersReducedMotion()) return;
    stepPhysics();
    draw();
    positionButton();

    if (dragging || kineticEnergy() > 0.08 || idleTicks < 10) {
      idleTicks += 1;
      raf = requestAnimationFrame(loop);
    } else {
      idleTicks = 0;
    }
  }

  function wake() {
    idleTicks = 0;
    if (!raf && !prefersReducedMotion()) {
      raf = requestAnimationFrame(loop);
    }
  }

  function toggleTheme() {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    syncSwitchState(next);
    // Redraw immediately so shadow matches new theme
    requestAnimationFrame(draw);
  }

  function releaseWhip(shouldToggle) {
    dragging = false;
    btn.classList.remove('is-grabbing');
    if (shouldToggle) {
      // Give the rope a crisp spring whip (S-curve) on release
      const mid = Math.floor(SEGMENTS * 0.55);
      nodes[mid].ox -= 10;
      nodes[SEGMENTS].ox += 14;
      toggleTheme();
    }
    wake();
  }

  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (prefersReducedMotion()) {
      toggleTheme();
      return;
    }
    e.preventDefault();
    dragging = true;
    pointerId = e.pointerId;
    btn.setPointerCapture?.(e.pointerId);
    btn.classList.add('is-grabbing');
    startX = e.clientX;
    startY = e.clientY;
    dragTargetX = nodes[SEGMENTS].x;
    dragTargetY = nodes[SEGMENTS].y;
    maxDownDelta = 0;
    movedDist = 0;
    wake();
  });

  btn.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    movedDist = Math.max(movedDist, Math.hypot(dx, dy));
    maxDownDelta = Math.max(maxDownDelta, dy);
    dragTargetX = anchorX + dx;
    dragTargetY = restLen + dy;
    wake();
  });

  function onPointerEnd(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    btn.releasePointerCapture?.(e.pointerId);
    pointerId = null;
    const shouldToggle = movedDist < 6 || maxDownDelta >= 18;
    releaseWhip(shouldToggle);
  }

  btn.addEventListener('pointerup', onPointerEnd);
  btn.addEventListener('pointercancel', onPointerEnd);

  // Keyboard activation (Enter / Space): scripted 70px pull over 160ms, then release
  btn.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (prefersReducedMotion()) {
      toggleTheme();
      return;
    }
    if (dragging) return;
    dragging = true;
    dragTargetX = anchorX;
    dragTargetY = restLen;
    const t0 = performance.now();
    const pullAnim = (now) => {
      const p = Math.min(1, (now - t0) / 160);
      dragTargetY = restLen + 70 * (1 - Math.pow(1 - p, 2));
      wake();
      if (p < 1) requestAnimationFrame(pullAnim);
      else releaseWhip(true);
    };
    requestAnimationFrame(pullAnim);
  });

  window.addEventListener('resize', () => {
    computeLayout();
    resetNodes();
    draw();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) draw();
  });

  computeLayout();
  resetNodes();
  syncSwitchState();
  draw();

  // One gentle idle sway after page load to hint interactivity
  if (!prefersReducedMotion()) {
    setTimeout(() => {
      nodes[SEGMENTS].ox -= 7;
      nodes[Math.floor(SEGMENTS * 0.6)].ox -= 3.5;
      wake();
    }, 650);
  }
}
