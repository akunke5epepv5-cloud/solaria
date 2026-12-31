(function () {
  'use strict';

  var formatNumber = window.Energiku.formatNumber;

  /* ===================================================================
     SIMULASI SMART ROOM — LAMPU SENSOR GERAK PIR (DURASI DAPAT DIATUR)
     =================================================================== */
  var DEFAULT_SECONDS = 5;
  var MIN_SECONDS = 1;
  var MAX_SECONDS = 300;

  var simStage = document.getElementById('simStage');
  var simStagePillText = document.getElementById('simStagePillText');
  var simStatus = document.getElementById('simStatus');
  var simStatusText = document.getElementById('simStatusText');
  var simSensorStatus = document.getElementById('simSensorStatus');
  var simLampStatus = document.getElementById('simLampStatus');
  var simSelectedDuration = document.getElementById('simSelectedDuration');
  var simCountdown = document.getElementById('simCountdown');
  var simTimerFill = document.getElementById('simTimerFill');

  var durationInput = document.getElementById('simDurationInput');
  var minusBtn = document.getElementById('simMinusBtn');
  var plusBtn = document.getElementById('simPlusBtn');
  var presetButtons = Array.prototype.slice.call(document.querySelectorAll('.sim-preset'));
  var durationError = document.getElementById('simDurationError');

  var simMotionBtn = document.getElementById('simMotionBtn');
  var simResetBtn = document.getElementById('simResetBtn');

  var selectedSeconds = DEFAULT_SECONDS;
  var activeDurationMs = DEFAULT_SECONDS * 1000;
  var simEndTime = 0;
  var simRafId = null;
  var isOn = false;

  function showError(msg) {
    if (!msg) {
      durationError.textContent = '';
      durationError.classList.remove('is-show');
      return;
    }
    durationError.textContent = msg;
    durationError.classList.add('is-show');
  }

  function syncPresetHighlight(sec) {
    presetButtons.forEach(function (btn) {
      var val = parseInt(btn.getAttribute('data-seconds'), 10);
      btn.classList.toggle('is-active', val === sec);
    });
  }

  function setDurationSeconds(rawValue, options) {
    var opts = options || {};
    var parsed = parseInt(rawValue, 10);

    if (rawValue === '' || isNaN(parsed)) {
      if (opts.strict) {
        showError('Masukkan angka durasi minimal 1 detik (tidak boleh kosong atau huruf).');
      }
      return false;
    }

    if (parsed <= 0) {
      showError('Durasi harus lebih dari 0 detik (tidak boleh nol atau negatif).');
      if (opts.clamp) {
        selectedSeconds = MIN_SECONDS;
        durationInput.value = String(MIN_SECONDS);
        simSelectedDuration.textContent = selectedSeconds + ' detik';
        syncPresetHighlight(selectedSeconds);
      }
      return false;
    }

    if (parsed > MAX_SECONDS) {
      showError('Durasi maksimal ' + MAX_SECONDS + ' detik agar simulasi tetap nyaman.');
      parsed = MAX_SECONDS;
      durationInput.value = String(parsed);
    } else {
      showError('');
      if (opts.syncInput !== false) {
        durationInput.value = String(parsed);
      }
    }

    selectedSeconds = parsed;
    simSelectedDuration.textContent = selectedSeconds + ' detik';
    syncPresetHighlight(selectedSeconds);
    return true;
  }

  function setOffState() {
    if (simRafId) {
      cancelAnimationFrame(simRafId);
      simRafId = null;
    }
    isOn = false;
    simEndTime = 0;

    simStage.classList.remove('is-on');
    simStatus.classList.remove('is-on');
    simStagePillText.textContent = 'Lampu Mati • Siaga';
    simStatusText.textContent = 'Lampu Mati – Menunggu Gerakan';
    simSensorStatus.textContent = 'Siaga';
    simLampStatus.textContent = 'Mati';
    simSensorStatus.parentElement.classList.remove('is-on');
    simLampStatus.parentElement.classList.remove('is-on');
    simCountdown.textContent = '0,0 dtk';
    simTimerFill.style.width = '0%';
  }

  function tickSimLamp() {
    if (!isOn) return;
    var remaining = Math.max(0, simEndTime - performance.now());

    if (remaining <= 0) {
      setOffState();
      return;
    }

    var secs = remaining / 1000;
    var pct = activeDurationMs > 0 ? (remaining / activeDurationMs) * 100 : 0;

    simCountdown.textContent = formatNumber(secs, 1) + ' dtk';
    simTimerFill.style.width = Math.min(100, Math.max(0, pct)).toFixed(2) + '%';
    simRafId = requestAnimationFrame(tickSimLamp);
  }

  function triggerMotion() {
    // Validasi nilai input saat ini sebelum menyalakan timer
    var valid = setDurationSeconds(durationInput.value, { strict: true });
    if (!valid) {
      durationInput.focus();
      return;
    }

    activeDurationMs = selectedSeconds * 1000;
    simEndTime = performance.now() + activeDurationMs;
    isOn = true;

    simStage.classList.add('is-on');
    simStatus.classList.add('is-on');
    simStagePillText.textContent = 'Aktif • Lampu Menyala';
    simStatusText.textContent = 'Gerakan Terdeteksi – Lampu Menyala (' + selectedSeconds + ' dtk)';
    simSensorStatus.textContent = 'Gerakan Terdeteksi';
    simLampStatus.textContent = 'Menyala';
    simSensorStatus.parentElement.classList.add('is-on');
    simLampStatus.parentElement.classList.add('is-on');

    if (simRafId) cancelAnimationFrame(simRafId);
    tickSimLamp();
  }

  /* Tombol - dan + */
  minusBtn.addEventListener('click', function () {
    var next = Math.max(MIN_SECONDS, (parseInt(durationInput.value, 10) || selectedSeconds) - 1);
    setDurationSeconds(String(next), { strict: true });
  });

  plusBtn.addEventListener('click', function () {
    var next = Math.min(MAX_SECONDS, (parseInt(durationInput.value, 10) || selectedSeconds) + 1);
    setDurationSeconds(String(next), { strict: true });
  });

  /* Input angka kustom (mis. 8, 12, 20, 45 detik) */
  durationInput.addEventListener('input', function () {
    var raw = durationInput.value.trim();
    if (raw === '') {
      showError('Masukkan angka durasi minimal 1 detik.');
      syncPresetHighlight(-1);
      return;
    }
    setDurationSeconds(raw, { strict: true, syncInput: false });
  });

  durationInput.addEventListener('blur', function () {
    if (!setDurationSeconds(durationInput.value.trim(), { strict: true })) {
      durationInput.value = String(selectedSeconds);
      showError('');
      syncPresetHighlight(selectedSeconds);
    }
  });

  /* Pilihan durasi cepat */
  presetButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var secs = btn.getAttribute('data-seconds');
      setDurationSeconds(secs, { strict: true });
      // Jika lampu sedang menyala, perbarui tampilan info durasi terpilih tanpa mematikan lampu
      if (isOn) {
        simStatusText.textContent = 'Gerakan Terdeteksi – Lampu Menyala (Timer aktif)';
      }
    });
  });

  /* Tombol utama */
  simMotionBtn.addEventListener('click', triggerMotion);

  simResetBtn.addEventListener('click', function () {
    setOffState();
    setDurationSeconds(String(DEFAULT_SECONDS), { strict: true });
    showError('');
  });

  /* Inisialisasi awal */
  setDurationSeconds(String(DEFAULT_SECONDS), { strict: true });
  setOffState();
})();
