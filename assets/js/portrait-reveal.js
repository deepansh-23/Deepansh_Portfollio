/* Hero Portrait: B&W base with lerped radial-mask colour reveal inside the silhouette */
import { $, prefersReducedMotion } from './utils.js';

export function initPortraitReveal() {
  const wrap = $('[data-portrait-reveal]');
  if (!wrap) return;

  const grayImg = wrap.querySelector('.hero-portrait__gray');
  const canvas = wrap.querySelector('.hero-portrait__color');
  if (!grayImg || !canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');

  const colorSrc = wrap.dataset.colorSrc || 'assets/img/deepansh-portrait-color.webp';
  const colorFallback = wrap.dataset.colorFallback || 'assets/img/deepansh-portrait-color.png';

  const colorImg = new Image();
  colorImg.decoding = 'async';
  let imgReady = false;

  colorImg.addEventListener('load', () => {
    imgReady = true;
    resize();
    if (prefersReducedMotion()) drawFullColor();
  });
  colorImg.addEventListener('error', () => {
    if (colorImg.src.endsWith('.webp') && colorFallback) {
      colorImg.src = colorFallback;
    }
  });
  colorImg.src = colorSrc;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let inView = true;
  let active = false;
  let focused = false;
  let fadeFrames = 0;

  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let hasPos = false;

  const LERP = 0.18;
  const FADE_ALPHA = 0.06;
  const MAX_FADE_FRAMES = 55; // ~0.9s at 60fps until mask is completely clear

  function resize() {
    const rect = grayImg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = Math.round(rect.width);
    height = Math.round(rect.height);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    maskCanvas.width = canvas.width;
    maskCanvas.height = canvas.height;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (prefersReducedMotion() && imgReady) drawFullColor();
  }

  function drawFullColor() {
    if (!imgReady || !width || !height) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(colorImg, 0, 0, width, height);
  }

  function brushRadius() {
    return Math.max(110, Math.min(190, width * 0.35));
  }

  function paintBrush(x, y, radius) {
    const grad = maskCtx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.9)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.fillStyle = grad;
    maskCtx.beginPath();
    maskCtx.arc(x, y, radius, 0, Math.PI * 2);
    maskCtx.fill();
  }

  function tick() {
    raf = 0;
    if (!imgReady || !inView || document.hidden || prefersReducedMotion()) return;

    if (focused) {
      drawFullColor();
      return;
    }

    // Fade existing mask trail
    maskCtx.globalCompositeOperation = 'destination-out';
    maskCtx.fillStyle = `rgba(0, 0, 0, ${FADE_ALPHA})`;
    maskCtx.fillRect(0, 0, width, height);

    if (active && hasPos) {
      curX += (targetX - curX) * LERP;
      curY += (targetY - curY) * LERP;
      paintBrush(curX, curY, brushRadius());
      fadeFrames = MAX_FADE_FRAMES;
    } else if (fadeFrames > 0) {
      fadeFrames -= 1;
    }

    // Composite colour portrait clipped to the mask (colour image's own alpha clips to silhouette)
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    if (active || fadeFrames > 0) {
      ctx.drawImage(colorImg, 0, 0, width, height);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(maskCanvas, 0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(tick);
    } else {
      maskCtx.clearRect(0, 0, width, height);
    }
  }

  function startLoop() {
    if (!raf && inView && !document.hidden && !prefersReducedMotion()) {
      raf = requestAnimationFrame(tick);
    }
  }

  function toLocal(e) {
    const rect = grayImg.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  wrap.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch' || prefersReducedMotion()) return;
    const pt = toLocal(e);
    targetX = curX = pt.x;
    targetY = curY = pt.y;
    hasPos = true;
    active = true;
    startLoop();
  });

  wrap.addEventListener('pointermove', (e) => {
    if (prefersReducedMotion()) return;
    if (e.pointerType === 'touch' && !active) return;
    const pt = toLocal(e);
    targetX = pt.x;
    targetY = pt.y;
    if (!hasPos) {
      curX = targetX;
      curY = targetY;
      hasPos = true;
    }
    active = true;
    startLoop();
  });

  wrap.addEventListener('pointerdown', (e) => {
    if (prefersReducedMotion()) return;
    const pt = toLocal(e);
    targetX = curX = pt.x;
    targetY = curY = pt.y;
    hasPos = true;
    active = true;
    startLoop();
  });

  function stopPainting() {
    active = false;
    hasPos = false;
    if (fadeFrames > 0) startLoop();
  }

  wrap.addEventListener('pointerleave', stopPainting);
  wrap.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') stopPainting();
  });
  wrap.addEventListener('pointercancel', stopPainting);

  wrap.addEventListener('focus', () => {
    focused = true;
    if (prefersReducedMotion()) return;
    if (imgReady) drawFullColor();
  });

  wrap.addEventListener('blur', () => {
    focused = false;
    if (prefersReducedMotion()) return;
    fadeFrames = 15;
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    maskCtx.fillRect(0, 0, width, height);
    startLoop();
  });

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(resize);
    ro.observe(grayImg);
  } else {
    window.addEventListener('resize', resize);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        if (inView && (active || fadeFrames > 0)) startLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(wrap);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (active || fadeFrames > 0)) startLoop();
  });

  resize();
}
