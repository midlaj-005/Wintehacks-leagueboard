/**
 * Subtle animated snowfall engine rendered on a fixed non-interactive canvas.
 * Automatically pauses when prefers-reduced-motion is enabled or tab is hidden.
 */
export function createSnowfallController(canvas) {
  if (!canvas || typeof window === 'undefined') {
    return { start() {}, stop() {}, setEnabled() {}, isEnabled: () => false };
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { start() {}, stop() {}, setEnabled() {}, isEnabled: () => false };
  }

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !reducedMotionQuery.matches;
  let rafId = null;
  let width = 0;
  let height = 0;
  let flakes = [];
  let lastTime = 0;

  function computeFlakeCount() {
    const area = window.innerWidth * window.innerHeight;
    return Math.max(32, Math.min(96, Math.round(area / 20000)));
  }

  function makeFlake(randomY = false) {
    const depth = Math.random(); // 0 = far, 1 = near
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12,
      radius: 1.2 + depth * 2.8,
      speedY: 18 + depth * 30,
      driftAmp: 10 + depth * 20,
      driftFreq: 0.4 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.28 + depth * 0.48,
      isIceTint: Math.random() > 0.4
    };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = computeFlakeCount();
    if (flakes.length === 0) {
      flakes = Array.from({ length: targetCount }, () => makeFlake(true));
    } else if (flakes.length < targetCount) {
      while (flakes.length < targetCount) flakes.push(makeFlake(true));
    } else if (flakes.length > targetCount) {
      flakes.length = targetCount;
    }
  }

  function drawFrame(now) {
    if (!enabled) return;
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    ctx.clearRect(0, 0, width, height);
    const t = now / 1000;

    for (let i = 0; i < flakes.length; i += 1) {
      const f = flakes[i];
      f.y += f.speedY * dt;
      const sway = Math.sin(t * f.driftFreq + f.phase) * f.driftAmp * dt;
      f.x += sway;

      if (f.y > height + 14) {
        flakes[i] = makeFlake(false);
        continue;
      }
      if (f.x < -12) f.x = width + 10;
      if (f.x > width + 12) f.x = -10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fillStyle = f.isIceTint
        ? `rgba(221, 244, 255, ${f.opacity})`
        : `rgba(255, 255, 255, ${f.opacity})`;
      ctx.fill();
    }

    rafId = window.requestAnimationFrame(drawFrame);
  }

  function start() {
    if (!enabled) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    resize();
    if (rafId == null) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(drawFrame);
    }
  }

  function stop() {
    if (rafId != null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    ctx.clearRect(0, 0, width, height);
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    canvas.style.opacity = enabled ? '1' : '0';
    if (enabled) {
      start();
    } else {
      stop();
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId != null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (enabled) {
      start();
    }
  });

  if (enabled) {
    start();
  }

  return {
    start,
    stop,
    setEnabled,
    isEnabled: () => enabled
  };
}
