/* =====================================================================
   ENERGIKU — EFEK VISUAL, DEKORASI IKON PINGGIR (EDGE ONLY) & INTERAKSI
   Area tengah konten 100% bersih dari ikon dekoratif.
   100% CSS + JS murni, ringan, pointer-events: none, dan menghormati
   preferensi prefers-reduced-motion.
   ===================================================================== */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -------------------------------------------------------------------
     1. IKON SVG KECIL (14–25px) KHUSUS PINGGIR KIRI & KANAN
     ------------------------------------------------------------------- */
  var ICONS = {
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h6l-1 8 10-12h-6l1-8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    lamp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.1V17h6v-.2c0-.8.3-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg>',
    solar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18l2.5-9h11L20 18H4z"/><path d="M5.2 13.5h13.6M10 9l-.8 9M14 9l.8 9M9 21h6M12 18v3"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>'
  };

  /* Sebaran tidak berulang di rel kiri (x: 24%–74% di dalam lebar rel luar) */
  var LEFT_ICONS = [
    { icon: 'leaf',  x: '32%', y: '11%', size: 22, op: 0.16, tone: 'emerald', anim: 'anim-edge-sway',  dur: '13s', delay: '-1s' },
    { icon: 'bolt',  x: '68%', y: '23%', size: 16, op: 0.13, tone: 'mint',    anim: 'anim-edge-float', dur: '10s', delay: '-4s', wideOnly: true },
    { icon: 'sun',   x: '36%', y: '37%', size: 24, op: 0.12, tone: 'soft',    anim: 'anim-edge-spin',  dur: '26s', delay: '-2s' },
    { icon: 'lamp',  x: '62%', y: '52%', size: 18, op: 0.15, tone: 'emerald', anim: 'anim-edge-float', dur: '11.5s', delay: '-5s', wideOnly: true },
    { icon: 'globe', x: '28%', y: '66%', size: 23, op: 0.11, tone: 'mint',    anim: 'anim-edge-spin',  dur: '30s', delay: '-8s' },
    { icon: 'solar', x: '66%', y: '80%', size: 20, op: 0.14, tone: 'soft',    anim: 'anim-edge-float', dur: '14s', delay: '-3s', wideOnly: true },
    { icon: 'leaf',  x: '38%', y: '91%', size: 15, op: 0.15, tone: 'emerald', anim: 'anim-edge-sway',  dur: '12s', delay: '-6s' }
  ];

  /* Sebaran berbeda & asimetris di rel kanan */
  var RIGHT_ICONS = [
    { icon: 'sun',   x: '66%', y: '13%', size: 24, op: 0.13, tone: 'emerald', anim: 'anim-edge-spin',  dur: '28s', delay: '-4s' },
    { icon: 'lamp',  x: '32%', y: '27%', size: 17, op: 0.14, tone: 'soft',    anim: 'anim-edge-float', dur: '11s', delay: '-2s', wideOnly: true },
    { icon: 'leaf',  x: '70%', y: '42%', size: 21, op: 0.16, tone: 'mint',    anim: 'anim-edge-sway',  dur: '13.5s', delay: '-6s' },
    { icon: 'solar', x: '34%', y: '56%', size: 22, op: 0.12, tone: 'emerald', anim: 'anim-edge-float', dur: '15s', delay: '-1s', wideOnly: true },
    { icon: 'bolt',  x: '64%', y: '69%', size: 15, op: 0.15, tone: 'soft',    anim: 'anim-edge-float', dur: '9.5s',  delay: '-3.5s' },
    { icon: 'globe', x: '38%', y: '83%', size: 25, op: 0.10, tone: 'mint',    anim: 'anim-edge-spin',  dur: '32s', delay: '-9s', wideOnly: true },
    { icon: 'leaf',  x: '68%', y: '93%', size: 16, op: 0.14, tone: 'emerald', anim: 'anim-edge-sway',  dur: '12.5s', delay: '-5s' }
  ];

  function createEdgeRail(sideClass, items) {
    var rail = document.createElement('div');
    rail.className = 'eco-edge-rail ' + sideClass;

    items.forEach(function (d) {
      var el = document.createElement('div');
      var cls = ['eco-edge-icon', 'eco-edge-icon--' + d.tone, d.anim];
      if (d.wideOnly) cls.push('eco-edge-wide-only');
      el.className = cls.join(' ');
      el.innerHTML = ICONS[d.icon] || '';
      el.style.setProperty('--x', d.x);
      el.style.setProperty('--y', d.y);
      el.style.setProperty('--size', d.size + 'px');
      el.style.setProperty('--op', String(d.op));
      el.style.setProperty('--dur', d.dur);
      el.style.setProperty('--delay', d.delay);
      rail.appendChild(el);
    });

    return rail;
  }

  function buildBackgroundLayer() {
    var layer = document.getElementById('ecoBgLayer');
    if (!layer) return;

    layer.innerHTML = '';
    var frag = document.createDocumentFragment();

    // Aura sudut luar lembut (bukan di tengah konten)
    var aura1 = document.createElement('div');
    aura1.className = 'eco-aura eco-aura--1';
    var aura2 = document.createElement('div');
    aura2.className = 'eco-aura eco-aura--2';
    frag.appendChild(aura1);
    frag.appendChild(aura2);

    // Rel kiri & kanan — 100% di luar kolom konten tengah
    frag.appendChild(createEdgeRail('eco-edge-rail--left', LEFT_ICONS));
    frag.appendChild(createEdgeRail('eco-edge-rail--right', RIGHT_ICONS));

    layer.appendChild(frag);
  }

  /* -------------------------------------------------------------------
     2. SCROLL REVEAL (Fade-in halus saat section/kartu masuk layar)
     ------------------------------------------------------------------- */
  function initScrollReveal() {
    var targets = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!targets.length) return;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) {
        el.classList.add('is-revealed');
      });
      return;
    }

    var revealObs = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    targets.forEach(function (el) {
      revealObs.observe(el);
    });
  }

  /* -------------------------------------------------------------------
     3. ANIMASI ANGKA STATISTIK (Count-up halus saat terlihat)
     ------------------------------------------------------------------- */
  function animateCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    var suffix = el.getAttribute('data-suffix') || '';

    if (prefersReduced) {
      el.textContent = target + suffix;
      return;
    }

    var duration = 900;
    var start = performance.now();

    function frame(now) {
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      var value = Math.round(target * eased);
      el.textContent = value + suffix;
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        el.textContent = target + suffix;
      }
    }

    requestAnimationFrame(frame);
  }

  function initCounters() {
    var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
    if (!counters.length) return;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
      return;
    }

    var countObs = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );

    counters.forEach(function (el) {
      countObs.observe(el);
    });
  }

  /* -------------------------------------------------------------------
     4. EFEK SPOTLIGHT HOVER HALUS PADA KARTU FITUR (Desktop)
     ------------------------------------------------------------------- */
  function initCardSpotlight() {
    if (prefersReduced) return;
    if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;

    var cards = Array.prototype.slice.call(document.querySelectorAll('.feature-card'));
    cards.forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        card.style.setProperty('--mx', x + 'px');
        card.style.setProperty('--my', y + 'px');
      });
    });
  }

  buildBackgroundLayer();
  initScrollReveal();
  initCounters();
  initCardSpotlight();
})();
