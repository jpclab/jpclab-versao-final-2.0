// ─────────────────────────────────────────────────────────────────────────────
// MAGNETIC BUTTONS (rAF lerp — não interfere com transition-colors)
// ─────────────────────────────────────────────────────────────────────────────
function initMagneticButtons() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  function lerp(a, b, t) { return a + (b - a) * t; }

  document.querySelectorAll('.magnetic').forEach(btn => {
    let targetX = 0, targetY = 0;
    let currentX = 0, currentY = 0;
    let hovering = false;
    let rafId = null;

    function tick() {
      const factor = hovering ? 0.18 : 0.09;
      currentX = lerp(currentX, targetX, factor);
      currentY = lerp(currentY, targetY, factor);

      btn.style.transform = `translate(${currentX.toFixed(3)}px, ${currentY.toFixed(3)}px)`;

      const done = !hovering && Math.abs(currentX) < 0.05 && Math.abs(currentY) < 0.05;
      if (done) {
        btn.style.transform = '';
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    btn.addEventListener('mouseenter', () => {
      hovering = true;
      if (!rafId) rafId = requestAnimationFrame(tick);
    });

    btn.addEventListener('mousemove', e => {
      const r = btn.getBoundingClientRect();
      targetX = (e.clientX - r.left - r.width  / 2) * 0.32;
      targetY = (e.clientY - r.top  - r.height / 2) * 0.32;
    });

    btn.addEventListener('mouseleave', () => {
      hovering = false;
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO WORD ROTATION com scramble Matrix-style
// ─────────────────────────────────────────────────────────────────────────────
function initWordRotation() {
  const el = document.getElementById('word-rotate');
  if (!el) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const words = isMobile
    ? ['PRESEN\u00C7A', 'SITES', 'IDEIAS']
    : ['PRESEN\u00C7A', 'MARCAS', 'SITES', 'IDEIAS'];
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let index = 0;
  let busy = false;
  let heroInView = true;
  let rotationTimer = 0;
  let scrambleTimer = 0;

  function scrambleTo(target) {
    if (busy) return;
    busy = true;
    const total = isMobile ? 14 : 22;
    let frame = 0;

    function update() {
      if (!heroInView || document.hidden) {
        el.textContent = words[index];
        busy = false;
        return;
      }

      el.textContent = target
        .split('')
        .map((ch, i) => {
          if (i < Math.floor((frame / total) * target.length)) return ch;
          return chars[Math.floor(Math.random() * chars.length)];
        })
        .join('');

      frame++;
      if (frame > total) {
        el.textContent = target;
        busy = false;
        scheduleRotation();
        return;
      }

      scrambleTimer = window.setTimeout(update, isMobile ? 28 : 22);
    }

    update();
  }

  function stopRotation() {
    window.clearTimeout(rotationTimer);
    window.clearTimeout(scrambleTimer);
    rotationTimer = 0;
    scrambleTimer = 0;
    busy = false;
  }

  function scheduleRotation() {
    window.clearTimeout(rotationTimer);
    if (!heroInView || document.hidden || busy) return;
    rotationTimer = window.setTimeout(() => {
      index = (index + 1) % words.length;
      scrambleTo(words[index]);
    }, 3000);
  }

  function syncRotation() {
    stopRotation();
    el.textContent = words[index];
    if (heroInView && !document.hidden) scheduleRotation();
  }

  const hero = el.closest('#hero');
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      heroInView = entries[0].isIntersecting;
      syncRotation();
    }, { threshold: 0.01 }).observe(hero);
  }

  document.addEventListener('visibilitychange', syncRotation);
  scheduleRotation();
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO PARTICLE MESH (canvas interativo com mouse)
// ─────────────────────────────────────────────────────────────────────────────
function initHeroParticles() {
  const canvas = document.getElementById('hero-particles');
  if (!canvas) return;
  if (window.matchMedia('(max-width: 767px)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  let animId = null;
  let resizeId = null;
  let heroInView = true;
  let lastPaint = 0;
  const constrainedDevice =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4);
  const frameInterval = constrainedDevice ? 33 : 16;

  function resize() {
    const width = Math.max(1, Math.round(canvas.offsetWidth));
    const height = Math.max(1, Math.round(canvas.offsetHeight));
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
  }

  function scheduleResize() {
    if (resizeId) return;
    resizeId = requestAnimationFrame(() => {
      resizeId = null;
      resize();
    });
  }

  resize();
  window.addEventListener('resize', scheduleResize, { passive: true });

  const count = constrainedDevice ? 48 : 64;
  const maxDist = 120;
  const maxDistSquared = maxDist * maxDist;

  // Regular mesh particles
  const particles = Array.from({ length: count }, () => ({
    x:     Math.random() * canvas.width,
    y:     Math.random() * canvas.height,
    vx:    (Math.random() - 0.5) * 0.32,
    vy:    (Math.random() - 0.5) * 0.32,
    r:     Math.random() * 1.6 + 0.8,
    op:    Math.random() * 0.4 + 0.38,
    phase: Math.random() * Math.PI * 2,
  }));

  // Accent "star" dots — bigger, brighter, pulsing, no connections
  const starCount = constrainedDevice ? 6 : 9;
  const stars = Array.from({ length: starCount }, () => ({
    x:     Math.random() * canvas.width,
    y:     Math.random() * canvas.height,
    r:     Math.random() * 1.4 + 2.0,
    op:    Math.random() * 0.25 + 0.55,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.5 + 0.4,
  }));

  let mx = -9999, my = -9999;
  const heroEl = document.getElementById('hero');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('mousemove', e => {
      if (!heroEl) return;
      const r = heroEl.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    }, { passive: true });
  }

  function animate(timestamp) {
    if (!heroInView || document.hidden) {
      animId = null;
      return;
    }

    animId = requestAnimationFrame(animate);
    if (lastPaint && timestamp - lastPaint < frameInterval) return;
    lastPaint = timestamp;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const now = timestamp * 0.0007;

    // Nebula glow — fills the upper area so it doesn't look empty
    const gx = canvas.width * 0.62, gy = canvas.height * 0.2;
    const gr = Math.max(canvas.width, canvas.height) * 0.42;
    const nebula = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    nebula.addColorStop(0, 'rgba(37,99,235,0.10)');
    nebula.addColorStop(0.5, 'rgba(37,99,235,0.04)');
    nebula.addColorStop(1, 'rgba(37,99,235,0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Star accents
    stars.forEach(s => {
      const pulse = 0.65 + 0.35 * Math.sin(s.phase + now * s.speed);
      ctx.save();
      ctx.shadowBlur = 12;
      ctx.shadowColor = 'rgba(37,99,235,1)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * pulse, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(37,99,235,${s.op * pulse})`;
      ctx.fill();
      ctx.restore();
    });

    // Regular particles
    particles.forEach(p => {
      const dx = p.x - mx, dy = p.y - my;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 120 && d > 0) { p.vx += (dx / d) * 0.015; p.vy += (dy / d) * 0.015; }

      p.vx *= 0.993; p.vy *= 0.993;
      p.x += p.vx;   p.y += p.vy;

      if (p.x < 0) p.x = canvas.width;  if (p.x > canvas.width)  p.x = 0;
      if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;

      const pulse = 0.82 + 0.18 * Math.sin(p.phase + now);
      ctx.save();
      ctx.shadowBlur = 6;
      ctx.shadowColor = 'rgba(37,99,235,0.7)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(37,99,235,${p.op * pulse})`;
      ctx.fill();
      ctx.restore();
    });

    // Connection lines
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared < maxDistSquared) {
          const d = Math.sqrt(distanceSquared);
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(37,99,235,${0.28 * (1 - d / maxDist)})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }

  }

  function syncParticles() {
    const shouldRun = heroInView && !document.hidden;
    if (shouldRun && !animId) {
      lastPaint = 0;
      animId = requestAnimationFrame(animate);
    } else if (!shouldRun && animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
  }

  if (heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      heroInView = entries[0].isIntersecting;
      syncParticles();
    }, { threshold: 0.01 }).observe(heroEl);
  }

  document.addEventListener('visibilitychange', syncParticles);
  syncParticles();
}

// ─────────────────────────────────────────────────────────────────────────────
// 3D TILT em cards (desktop only)
// ─────────────────────────────────────────────────────────────────────────────
function initTilt3D() {
  if (window.innerWidth < 768) return;
  document.querySelectorAll('[data-tilt]').forEach(card => {
    card.addEventListener('mouseenter', () => {
      card.style.transition = 'transform 0.12s ease';
    });
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top)  / r.height - 0.5;
      card.style.transform = `perspective(700px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg) scale3d(1.02,1.02,1.02)`;
      card.style.boxShadow = `${x * -12}px ${y * -12}px 28px rgba(37,99,235,0.12)`;
      card.style.transition = 'box-shadow 0.1s ease';
    });
    card.addEventListener('mouseleave', () => {
      card.style.transition = 'transform 0.5s ease, box-shadow 0.5s ease';
      card.style.transform = '';
      card.style.boxShadow = '';
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO DIGITAL RAIN (chuva digital com interação de mouse)
// ─────────────────────────────────────────────────────────────────────────────
function initHeroRain() {
  const hero = document.getElementById('hero');
  if (!hero) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const isMobile = window.innerWidth < 768;

  const canvas = document.createElement('canvas');
  canvas.id = 'hero-rain';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;';

  const particleCanvas = document.getElementById('hero-particles');
  if (particleCanvas) particleCanvas.insertAdjacentElement('afterend', canvas);
  else hero.prepend(canvas);

  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  const constrainedDevice =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
    (navigator.connection && navigator.connection.saveData);

  // JPC blue (#2563EB) base → light blue (#93c5fd) no epicentro do mouse
  const DIM   = [37, 99, 235];   // #2563EB — cor base visível
  const VIVID = [96, 165, 250];  // #60a5fa — mais claro no raio do mouse
  const LIGHT = [219, 234, 254]; // #dbeafe — quase branco no epicentro
  const MOUSE_RADIUS = 210;

  let mouseX = -9999, mouseY = -9999;
  if (!isMobile && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      mouseX = e.clientX - r.left;
      mouseY = e.clientY - r.top;
    }, { passive: true });
    hero.addEventListener('mouseleave', () => { mouseX = -9999; mouseY = -9999; });
  }

  const COL_W     = isMobile ? (constrainedDevice ? 64 : 56) : 44;
  const FONT_PX   = isMobile ? 11 : 11;
  const CHARS     = 'アイウエオカキクケコサシスセソタチツテト01010101ABCDEF╋┼╬▪';
  const MIN_TRAIL = isMobile ? 10 : 12;
  const MAX_TRAIL = isMobile ? 15 : 24;
  let cols = 0, streams = [];

  function mkStream(startOffscreen) {
    const trail = MIN_TRAIL + Math.floor(Math.random() * (MAX_TRAIL - MIN_TRAIL));
    return {
      trail,
      head:  startOffscreen ? Math.random() * -8 : -Math.random() * trail,
      speed: 0.12 + Math.random() * 0.28,
      chars: Array.from({ length: trail }, () => CHARS[Math.floor(Math.random() * CHARS.length)]),
      glitchTimer: Math.random() * 80,
    };
  }

  let resizeId = 0;

  function resize() {
    const width = Math.max(1, Math.round(hero.clientWidth));
    const height = Math.max(1, Math.round(hero.clientHeight));
    if (canvas.width === width && canvas.height === height && streams.length) return;

    canvas.width = width;
    canvas.height = height;
    const nextCols = Math.max(1, Math.floor(canvas.width / COL_W));
    if (nextCols !== cols) {
      cols = nextCols;
      streams = Array.from({ length: cols }, () => mkStream(false));
    }
  }

  function scheduleResize() {
    if (resizeId) return;
    resizeId = requestAnimationFrame(() => {
      resizeId = 0;
      resize();
    });
  }

  resize();
  window.addEventListener('resize', scheduleResize, { passive: true });

  function lerp(a, b, t) { return a + (b - a) * t; }

  let lastTs = 0;
  let rainAnimationId = null;
  let heroInView = true;
  const frameInterval = isMobile ? (constrainedDevice ? 42 : 33) : (constrainedDevice ? 28 : 16);

  function frame(ts) {
    if (!heroInView || document.hidden) {
      rainAnimationId = null;
      return;
    }
    rainAnimationId = requestAnimationFrame(frame);
    if (lastTs && ts - lastTs < frameInterval) return;
    const dt = Math.min((ts - lastTs) / 16.67, 3);
    lastTs = ts;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = `${FONT_PX}px "Courier New", monospace`;
    ctx.textAlign = 'center';

    streams.forEach((s, col) => {
      const x = col * COL_W + COL_W * 0.5;

      // glitch aleatório
      s.glitchTimer -= dt;
      if (s.glitchTimer <= 0) {
        s.chars[Math.floor(Math.random() * s.trail)] = CHARS[Math.floor(Math.random() * CHARS.length)];
        s.glitchTimer = 25 + Math.random() * 70;
      }

      for (let j = 0; j < s.trail; j++) {
        const py = (s.head - j) * FONT_PX;
        if (py < -FONT_PX || py > canvas.height + FONT_PX) continue;

        let dist = MOUSE_RADIUS + 1;
        let prox = 0;
        if (!isMobile) {
          const dx = x - mouseX;
          const dy = py - mouseY;
          dist = Math.sqrt(dx * dx + dy * dy);
          prox = Math.max(0, 1 - dist / MOUSE_RADIUS);
        }

        // DIM → VIVID no raio do mouse; epicentro puxa para LIGHT
        const epicenter = Math.max(0, 1 - dist / 60);
        const cr = Math.round(lerp(lerp(DIM[0], VIVID[0], prox), LIGHT[0], epicenter));
        const cg = Math.round(lerp(lerp(DIM[1], VIVID[1], prox), LIGHT[1], epicenter));
        const cb = Math.round(lerp(lerp(DIM[2], VIVID[2], prox), LIGHT[2], epicenter));

        let alpha;
        if (j === 0) {
          // cabeça: brilhante, sempre visível
          alpha = (isMobile ? 0.92 : 0.80) + prox * 0.08;
          const hr = Math.round(lerp(cr, 220, 0.30));
          const hg = Math.round(lerp(cg, 235, 0.30));
          const hb = Math.round(lerp(cb, 255, 0.30));
          ctx.shadowBlur   = (isMobile ? 10 : 8) + prox * 8;
          ctx.shadowColor  = `rgba(${cr},${cg},${cb},0.95)`;
          ctx.fillStyle    = `rgba(${hr},${hg},${hb},${alpha.toFixed(2)})`;
        } else {
          ctx.shadowBlur = 0;
          const t = j / s.trail;
          alpha = Math.max(0, (1 - t) * (1 - t) * (isMobile ? 0.56 : 0.42) + prox * 0.18);
          ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
        }

        if (alpha < 0.012) continue;
        ctx.fillText(s.chars[j], x, py);
      }

      s.head += s.speed * dt;
      if ((s.head - s.trail) * FONT_PX > canvas.height) {
        streams[col] = mkStream(true);
      }
    });
  }

  function syncRain() {
    const shouldRun = heroInView && !document.hidden;
    if (shouldRun && !rainAnimationId) {
      lastTs = performance.now();
      rainAnimationId = requestAnimationFrame(frame);
    } else if (!shouldRun && rainAnimationId) {
      cancelAnimationFrame(rainAnimationId);
      rainAnimationId = null;
    }
  }

  new IntersectionObserver(entries => {
    heroInView = entries[0].isIntersecting;
    syncRain();
  }, { threshold: 0.01 }).observe(hero);

  document.addEventListener('visibilitychange', syncRain);
  syncRain();
}

// ─────────────────────────────────────────────────────────────────────────────
// FAQ ACCORDION
// ─────────────────────────────────────────────────────────────────────────────
function initFAQ() {
  document.querySelectorAll('.faq-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const item   = btn.closest('.faq-item');
      const answer = item.querySelector('.faq-answer');
      const isOpen = answer.classList.contains('open');

      document.querySelectorAll('.faq-answer').forEach(a => a.classList.remove('open'));
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('faq-active'));
      document.querySelectorAll('.faq-btn').forEach(b => b.setAttribute('aria-expanded', 'false'));

      if (!isOpen) {
        answer.classList.add('open');
        item.classList.add('faq-active');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// SERVICES SECTION ANIMATIONS (bars + count-up)
// ─────────────────────────────────────────────────────────────────────────────
function initServicesAnim() {
  const section = document.getElementById('services');
  if (!section) return;
  let fired = false;

  function countUp(el, target, duration) {
    if (!el) return;
    const start = performance.now();
    (function step(now) {
      const p = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(ease * target);
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting || fired) return;
    fired = true;

    // animate bar chart
    document.querySelectorAll('.svc-bar').forEach(bar => {
      const h = bar.dataset.h + '%';
      requestAnimationFrame(() => { bar.style.height = h; });
    });

    // count-up: conversion % badge
    countUp(document.getElementById('svc-conv'), 34, 1800);
    // count-up: cost-per-lead reduction
    countUp(document.getElementById('svc-cpl'), 58, 1800);
    // count-up: leads/month
    countUp(document.getElementById('svc-leads'), 312, 2200);
    // count-up: bottom stat strip
    document.querySelectorAll('.svc-stat').forEach(el => {
      countUp(el, parseInt(el.dataset.target, 10), 1600);
    });
  }, { threshold: 0.25 }).observe(section);
}

// ─────────────────────────────────────────────────────────────────────────────
// WORK SECTION — cases carousel
// ─────────────────────────────────────────────────────────────────────────────
function initWorkAnim() {
  var track = document.getElementById('workTrack');
  if (!track) return;
  var dots = document.querySelectorAll('.work-dot-btn');
  var counter = document.getElementById('workCounter');
  var progress = document.getElementById('workProgress');
  var container = document.getElementById('work-carousel');
  var TOTAL = 2;
  var INTERVAL = 6000;
  var cur = 0;
  var timer = null;
  var paused = false;
  var carouselInView = false;

  function render(i) {
    cur = ((i % TOTAL) + TOTAL) % TOTAL;
    track.style.transform = 'translateX(-' + (cur * 100) + '%)';
    dots.forEach(function(d, idx) {
      d.style.width  = idx === cur ? '24px' : '8px';
      d.style.background = idx === cur ? '#2563EB' : 'rgba(255,255,255,.2)';
    });
    counter.textContent = '0' + (cur + 1) + ' / 0' + TOTAL;
    startProgress();
  }

  function startProgress() {
    progress.style.transition = 'none';
    progress.style.width = '0%';
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        progress.style.transition = 'width ' + INTERVAL + 'ms linear';
        progress.style.width = '100%';
      });
    });
  }

  function startAuto() {
    clearInterval(timer);
    if (!carouselInView || document.hidden || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(function() { if (!paused) render(cur + 1); }, INTERVAL);
  }

  document.getElementById('workPrev').addEventListener('click', function() { render(cur - 1); startAuto(); });
  document.getElementById('workNext').addEventListener('click', function() { render(cur + 1); startAuto(); });
  dots.forEach(function(d) {
    d.addEventListener('click', function() { render(parseInt(d.dataset.i, 10)); startAuto(); });
  });

  container.addEventListener('mouseenter', function() {
    paused = true;
    progress.style.transition = 'none';
  });
  container.addEventListener('mouseleave', function() {
    paused = false;
    startProgress();
    startAuto();
  });

  var touchX = 0;
  track.addEventListener('touchstart', function(e) { touchX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', function(e) {
    var diff = touchX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) { render(diff > 0 ? cur + 1 : cur - 1); startAuto(); }
  });

  new IntersectionObserver(function(entries) {
    carouselInView = entries[0].isIntersecting;
    if (carouselInView) startAuto();
    else clearInterval(timer);
  }, { threshold: 0.12 }).observe(container);

  document.addEventListener('visibilitychange', function() {
    if (document.hidden) clearInterval(timer);
    else startAuto();
  });

  render(0);
}

// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// TRÁFEGO PAGO — horizontal bar comparison animation
// ─────────────────────────────────────────────────────────────────────────────
function initTrafegoAnim() {
  var section = document.getElementById('trafego-comparison');
  if (!section) return;
  var fired = false;
  new IntersectionObserver(function(entries) {
    if (!entries[0].isIntersecting || fired) return;
    fired = true;
    document.querySelectorAll('.trafego-hbar').forEach(function(bar) {
      bar.style.width = bar.dataset.w + '%';
    });
  }, { threshold: 0.3 }).observe(section);
}

// ─────────────────────────────────────────────────────────────────────────────
// ECOSYSTEM — #sobre section
// ─────────────────────────────────────────────────────────────────────────────
function initEcosystem() {
  var container = document.getElementById('jpc-ecosystem');
  if (!container) return;

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var appeared = false;

  // Entrance: add eco-visible when container enters viewport
  new IntersectionObserver(function(entries) {
    if (!entries[0].isIntersecting || appeared) return;
    appeared = true;
    container.classList.add('eco-visible');

    // Start particles after lines finish drawing (~1.4s)
    if (!prefersReduced) {
      setTimeout(function() {
        container.querySelectorAll('animateMotion').forEach(function(am) {
          try { am.beginElement(); } catch(e) {}
        });
        container.querySelectorAll('.eco-particle').forEach(function(p) {
          p.style.opacity = '0.82';
        });
      }, 1450);
    }
  }, { threshold: 0.25 }).observe(container);

  // Process fill: observe the process strip separately
  var procFill = document.getElementById('eco-proc-fill');
  var procWrap = document.getElementById('eco-proc-wrap');
  if (procFill && procWrap) {
    new IntersectionObserver(function(entries) {
      if (!entries[0].isIntersecting) return;
      procFill.classList.add('eco-proc-filled');
    }, { threshold: 0.1 }).observe(procWrap);
  }

  // Node interaction helpers
  var nodes = Array.prototype.slice.call(container.querySelectorAll('.eco-node'));
  var lines = Array.prototype.slice.call(container.querySelectorAll('.eco-svg-line'));
  var endpoints = Array.prototype.slice.call(container.querySelectorAll('.eco-endpoint'));
  var particles = Array.prototype.slice.call(container.querySelectorAll('.eco-particle'));

  function activateNode(idx) {
    container.classList.add('eco-focusing');
    nodes.forEach(function(n, i) { n.classList.toggle('eco-active', i === idx); });
    lines.forEach(function(l, i) { l.classList.toggle('eco-line-active', i === idx); });
    endpoints.forEach(function(e, i) { e.classList.toggle('eco-ep-active', i === idx); });
    particles.forEach(function(p, i) { p.classList.toggle('eco-particle-active', i === idx); });
  }

  function clearActive() {
    container.classList.remove('eco-focusing');
    nodes.forEach(function(n) { n.classList.remove('eco-active'); });
    lines.forEach(function(l) { l.classList.remove('eco-line-active'); });
    endpoints.forEach(function(e) { e.classList.remove('eco-ep-active'); });
    particles.forEach(function(p) { p.classList.remove('eco-particle-active'); });
  }

  // Mouse/keyboard/touch interactions on each node
  nodes.forEach(function(node, i) {
    node.addEventListener('mouseenter', function() { activateNode(i); });
    node.addEventListener('mouseleave', clearActive);
    node.addEventListener('focus', function() { activateNode(i); });
    node.addEventListener('blur', clearActive);
    node.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateNode(i); }
      if (e.key === 'Escape') clearActive();
    });
    node.addEventListener('touchstart', function(e) {
      e.preventDefault();
      activateNode(i);
    }, { passive: false });
    node.addEventListener('touchend', function() { setTimeout(clearActive, 900); });
  });

  // Cursor reflection within ecosystem
  container.addEventListener('mousemove', function(e) {
    var r = container.getBoundingClientRect();
    container.style.setProperty('--eco-mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    container.style.setProperty('--eco-my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initWordRotation();
  initHeroRain();
  initFAQ();
  initWorkAnim();

  const initEnhancements = () => {
    initMagneticButtons();
    initHeroParticles();
    initTilt3D();
    initServicesAnim();
    initTrafegoAnim();
    initEcosystem();
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(initEnhancements, { timeout: 900 });
  } else {
    window.setTimeout(initEnhancements, 140);
  }
});

// scroll handled natively by html { scroll-behavior: smooth }
