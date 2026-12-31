(function () {
  'use strict';

  /* ===================================================================
     UTILITAS AMAN (localStorage & pemformatan Indonesia)
     =================================================================== */
  function storageGet(key, fallback) {
    try {
      var val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      /* Abaikan jika browser membatasi localStorage */
    }
  }

  function formatNumber(num, maxDecimals) {
    try {
      return new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 0,
        maximumFractionDigits: maxDecimals
      }).format(num);
    } catch (e) {
      return Number(num).toFixed(maxDecimals);
    }
  }

  function formatRupiah(amount) {
    try {
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(amount);
    } catch (e) {
      return 'Rp' + Math.round(amount).toLocaleString('id-ID');
    }
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  window.Energiku = {
    storageGet: storageGet,
    storageSet: storageSet,
    formatNumber: formatNumber,
    formatRupiah: formatRupiah,
    escapeHtml: escapeHtml
  };
})();
