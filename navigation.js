(function () {
  'use strict';

  var storageSet = window.Energiku.storageSet;

  /* ===================================================================
     1. TEMA TERANG / GELAP
     =================================================================== */
  var themeToggle = document.getElementById('themeToggle');

  function applyTheme(theme, save) {
    document.documentElement.setAttribute('data-theme', theme);
    var isDark = theme === 'dark';
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    themeToggle.setAttribute(
      'aria-label',
      isDark ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'
    );
    if (save) storageSet('energiku_theme', theme);
  }

  applyTheme(document.documentElement.getAttribute('data-theme') || 'light', false);

  themeToggle.addEventListener('click', function () {
    var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark', true);
  });

  /* ===================================================================
     2. NAVIGASI, MENU HAMBURGER, SCROLL SPY & TOMBOL KE ATAS
     =================================================================== */
  var siteHeader = document.getElementById('siteHeader');
  var menuToggle = document.getElementById('menuToggle');
  var navPanel = document.getElementById('navPanel');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var backTopBtn = document.getElementById('backTopBtn');

  function setMenuOpen(open) {
    navPanel.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
  }

  menuToggle.addEventListener('click', function () {
    setMenuOpen(!navPanel.classList.contains('is-open'));
  });

  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      setMenuOpen(false);
    });
  });

  document.addEventListener('click', function (e) {
    if (
      navPanel.classList.contains('is-open') &&
      !navPanel.contains(e.target) &&
      !menuToggle.contains(e.target)
    ) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && navPanel.classList.contains('is-open')) {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  // Tombol "↑ Ke atas" muncul setelah digulir 400px + efek glass navbar saat scroll
  function handleScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    siteHeader.classList.toggle('is-scrolled', y > 14);
    backTopBtn.classList.toggle('is-visible', y >= 400);
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  backTopBtn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Pemetaan section ke menu navbar aktif (agar tetap selaras saat melewati sub-section)
  var sectionToNav = {
    'beranda': 'beranda',
    'fitur': 'beranda',
    'edukasi': 'edukasi',
    'smart-school': 'smart-school',
    'smart-home': 'smart-school',
    'iot': 'smart-school',
    'kalkulator': 'kalkulator',
    'tantangan': 'tantangan'
  };

  function setActiveNav(navId) {
    navLinks.forEach(function (link) {
      var active = link.getAttribute('data-section') === navId;
      link.classList.toggle('active', active);
      if (active) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window) {
    var trackedIds = Object.keys(sectionToNav);
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var targetNav = sectionToNav[entry.target.id];
            if (targetNav) setActiveNav(targetNav);
          }
        });
      },
      { rootMargin: '-32% 0px -56% 0px', threshold: 0.01 }
    );

    trackedIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }
})();
