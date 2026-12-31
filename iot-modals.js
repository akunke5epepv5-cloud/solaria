/* =====================================================================
   ENERGIKU — MODAL FITUR INTERAKTIF TEKNOLOGI IoT
   1. Smart Lighting (4 lampu × 10 W = 40 W maks., jadwal lintas tengah malam)
   2. Sensor Gerak (Orang Masuk / Orang Keluar, padam 5–30 detik, 5 riwayat)
   3. Smart Plug (TV, Charger, Komputer, Dispenser; Putus Semua Beban Siaga)
   4. Panel Surya (kWh/hari, kWh/bulan, nilai energi/bulan, grafik)
   ===================================================================== */
(function () {
  'use strict';

  var formatNumber = window.Energiku.formatNumber;
  var formatRupiah = window.Energiku.formatRupiah;
  var escapeHtml = window.Energiku.escapeHtml;

  var modal = document.getElementById('iotModal');
  var modalBadge = document.getElementById('iotModalBadge');
  var modalTitle = document.getElementById('iotModalTitle');
  var modalBody = document.getElementById('iotModalBody');
  var modalCloseBtn = document.getElementById('iotModalClose');
  var openButtons = Array.prototype.slice.call(document.querySelectorAll('[data-open-iot]'));
  var backTopBtn = document.getElementById('backTopBtn');

  if (!modal || !modalBody) return;

  var lastTriggerEl = null;
  var activeFeature = null;

  /* Timer terpusat agar timer lama selalu dibersihkan (tidak berjalan ganda) */
  var motionIntervalId = null;
  function clearMotionTimer() {
    if (motionIntervalId !== null) {
      clearInterval(motionIntervalId);
      motionIntervalId = null;
    }
  }

  /* Helper waktu & jadwal yang aman melewati tengah malam */
  function parseTimeToMinutes(timeStr) {
    if (typeof timeStr !== 'string' || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
    var parts = timeStr.split(':');
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  function isTimeInSchedule(checkMin, startMin, endMin) {
    if (checkMin === null || startMin === null || endMin === null) return false;
    if (startMin === endMin) return false;
    if (startMin < endMin) {
      return checkMin >= startMin && checkMin < endMin;
    }
    /* Jadwal melewati tengah malam, misal 18:00 s.d. 06:00 */
    return checkMin >= startMin || checkMin < endMin;
  }

  function nowClockLabel() {
    var d = new Date();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function currentTimeHHMM() {
    var d = new Date();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* -------------------------------------------------------------------
     STATE PERSISTEN ANTARBUKA MODAL (di memori sesi)
     ------------------------------------------------------------------- */
  var lightingState = {
    isOn: true,
    brightness: 50, /* 50% × 40 W = 20 W */
    startTime: '18:00',
    endTime: '06:00',
    testTime: '22:00'
  };

  var motionState = {
    occupied: false,
    lampOn: false,
    countdown: 0,
    activeCountdownTotal: 10,
    delaySeconds: 10,
    statusText: 'Ruangan Kosong – Lampu Mati (Siaga)',
    history: [] /* maks 5 entri terbaru */
  };

  var plugState = {
    items: [
      { id: 'tv', name: 'TV', activeW: 80, standbyW: 5, mode: 'siaga', schedEnabled: false, startTime: '18:00', endTime: '22:00' },
      { id: 'charger', name: 'Charger', activeW: 10, standbyW: 1, mode: 'siaga', schedEnabled: false, startTime: '21:00', endTime: '05:00' },
      { id: 'komputer', name: 'Komputer', activeW: 150, standbyW: 8, mode: 'siaga', schedEnabled: false, startTime: '08:00', endTime: '16:00' },
      { id: 'dispenser', name: 'Dispenser', activeW: 350, standbyW: 30, mode: 'siaga', schedEnabled: false, startTime: '07:00', endTime: '17:00' }
    ],
    message: ''
  };

  var solarDefaults = {
    panels: 4,
    wp: 450,
    sunHours: 4.5,
    efficiency: 80,
    tariff: 1500
  };
  var solarState = Object.assign({}, solarDefaults);

  /* -------------------------------------------------------------------
     1. FITUR SMART LIGHTING (4 lampu × 10 W = 40 W maks.)
     ------------------------------------------------------------------- */
  function renderLightingModal() {
    modalBadge.textContent = 'Jadwal & Peredupan';
    modalTitle.textContent = 'Smart Lighting (4 × 10 W)';

    modalBody.innerHTML =
      '<div class="light-room" id="slRoom">' +
        '<div class="light-room__glow" id="slGlow"></div>' +
        '<div class="light-room__bulbs">' +
          '<div class="light-bulb"><span class="light-bulb__orb"></span>Lampu 1</div>' +
          '<div class="light-bulb"><span class="light-bulb__orb"></span>Lampu 2</div>' +
          '<div class="light-bulb"><span class="light-bulb__orb"></span>Lampu 3</div>' +
          '<div class="light-bulb"><span class="light-bulb__orb"></span>Lampu 4</div>' +
        '</div>' +
        '<p class="light-room__caption" id="slCaption">Memuat status ruangan…</p>' +
      '</div>' +

      '<div class="m-kpi-row">' +
        '<div class="m-kpi">' +
          '<span class="m-kpi__label">Status Saklar</span>' +
          '<span class="m-kpi__val" id="slStatusVal">Menyala</span>' +
        '</div>' +
        '<div class="m-kpi">' +
          '<span class="m-kpi__label">Tingkat Terang</span>' +
          '<span class="m-kpi__val" id="slPctVal">50%</span>' +
        '</div>' +
        '<div class="m-kpi m-kpi--accent">' +
          '<span class="m-kpi__label">Daya Aktif</span>' +
          '<span class="m-kpi__val" id="slWattVal">20 W</span>' +
        '</div>' +
      '</div>' +

      '<div class="m-panel">' +
        '<div class="m-switch-row">' +
          '<label class="m-switch" for="slToggle">' +
            '<input type="checkbox" id="slToggle" />' +
            '<span>Saklar Utama (4 Lampu LED)</span>' +
          '</label>' +
          '<span class="pill-count">Maks. 40 W</span>' +
        '</div>' +

        '<div class="m-field">' +
          '<label for="slSlider">Tingkat Terang (0–100%)</label>' +
          '<input type="range" id="slSlider" min="0" max="100" step="1" />' +
        '</div>' +
      '</div>' +

      '<div class="m-panel">' +
        '<div class="m-field-row">' +
          '<div class="m-field">' +
            '<label for="slStart">Jam Nyala</label>' +
            '<input type="time" id="slStart" />' +
          '</div>' +
          '<div class="m-field">' +
            '<label for="slEnd">Jam Mati</label>' +
            '<input type="time" id="slEnd" />' +
          '</div>' +
        '</div>' +
        '<div class="m-field-row">' +
          '<div class="m-field">' +
            '<label for="slTestTime">Uji pada Jam</label>' +
            '<input type="time" id="slTestTime" />' +
          '</div>' +
          '<div class="m-field" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn--secondary btn--sm" id="slUseNowBtn">Gunakan Jam Sekarang</button>' +
          '</div>' +
        '</div>' +
        '<p class="m-error" id="slError" role="alert"></p>' +
        '<div class="m-sched-status" id="slSchedInfo"></div>' +
      '</div>';

    var slToggle = document.getElementById('slToggle');
    var slSlider = document.getElementById('slSlider');
    var slStart = document.getElementById('slStart');
    var slEnd = document.getElementById('slEnd');
    var slTestTime = document.getElementById('slTestTime');
    var slUseNowBtn = document.getElementById('slUseNowBtn');
    var slError = document.getElementById('slError');
    var slSchedInfo = document.getElementById('slSchedInfo');
    var slGlow = document.getElementById('slGlow');
    var slCaption = document.getElementById('slCaption');
    var slStatusVal = document.getElementById('slStatusVal');
    var slPctVal = document.getElementById('slPctVal');
    var slWattVal = document.getElementById('slWattVal');
    var bulbOrbs = modalBody.querySelectorAll('.light-bulb__orb');

    slToggle.checked = lightingState.isOn;
    slSlider.value = String(lightingState.brightness);
    slStart.value = lightingState.startTime;
    slEnd.value = lightingState.endTime;
    slTestTime.value = lightingState.testTime;

    function updateLightingUI() {
      var watt = lightingState.isOn ? 40 * (lightingState.brightness / 100) : 0;
      var glowLevel = lightingState.isOn ? lightingState.brightness / 100 : 0;

      slStatusVal.textContent = lightingState.isOn ? 'Menyala' : 'Mati';
      slPctVal.textContent = lightingState.brightness + '%';
      slWattVal.textContent = formatNumber(watt, 1) + ' W';
      slGlow.style.opacity = String(glowLevel);

      bulbOrbs.forEach(function (orb) {
        if (glowLevel > 0) {
          orb.style.backgroundColor = 'rgba(255, 226, 112, ' + (0.35 + glowLevel * 0.65).toFixed(2) + ')';
          orb.style.borderColor = '#ffd23f';
          orb.style.boxShadow = '0 0 ' + Math.round(6 + glowLevel * 22) + 'px rgba(255, 210, 63, ' + (0.25 + glowLevel * 0.7).toFixed(2) + ')';
        } else {
          orb.style.backgroundColor = '#3d564a';
          orb.style.borderColor = '#6b887a';
          orb.style.boxShadow = 'none';
        }
      });

      slCaption.textContent = lightingState.isOn
        ? 'Ruangan ' + lightingState.brightness + '% terang — ' + formatNumber(watt, 1) + ' W'
        : 'Saklar mati — ruangan redup (0 W)';

      /* Validasi & evaluasi jadwal (mendukung lintas tengah malam) */
      var startMin = parseTimeToMinutes(slStart.value);
      var endMin = parseTimeToMinutes(slEnd.value);
      var testMin = parseTimeToMinutes(slTestTime.value);

      if (startMin === null || endMin === null || testMin === null) {
        slError.textContent = 'Jam nyala, jam mati, dan jam uji tidak boleh kosong.';
        slError.classList.add('is-show');
        slSchedInfo.textContent = 'Lengkapi format jam jadwal terlebih dahulu.';
        slSchedInfo.classList.add('is-off');
        return;
      }

      if (startMin === endMin) {
        slError.textContent = 'Jam nyala dan jam mati tidak boleh sama.';
        slError.classList.add('is-show');
        slSchedInfo.textContent = 'Atur jam nyala dan jam mati yang berbeda.';
        slSchedInfo.classList.add('is-off');
        return;
      }

      slError.textContent = '';
      slError.classList.remove('is-show');

      var crossesMidnight = startMin > endMin;
      var inRange = isTimeInSchedule(testMin, startMin, endMin);
      var labelMid = crossesMidnight ? ' (melewati tengah malam)' : '';

      slSchedInfo.textContent = inRange
        ? 'Jadwal ' + slStart.value + '–' + slEnd.value + labelMid + ': AKTIF pada pukul ' + slTestTime.value + '.'
        : 'Jadwal ' + slStart.value + '–' + slEnd.value + labelMid + ': MATI pada pukul ' + slTestTime.value + '.';
      slSchedInfo.classList.toggle('is-off', !inRange);
    }

    slToggle.addEventListener('change', function () {
      lightingState.isOn = slToggle.checked;
      updateLightingUI();
    });

    slSlider.addEventListener('input', function () {
      var val = parseInt(slSlider.value, 10);
      if (isNaN(val) || val < 0) val = 0;
      if (val > 100) val = 100;
      lightingState.brightness = val;
      updateLightingUI();
    });

    [slStart, slEnd, slTestTime].forEach(function (inp) {
      inp.addEventListener('input', function () {
        lightingState.startTime = slStart.value;
        lightingState.endTime = slEnd.value;
        lightingState.testTime = slTestTime.value;
        updateLightingUI();
      });
    });

    slUseNowBtn.addEventListener('click', function () {
      var nowStr = currentTimeHHMM();
      slTestTime.value = nowStr;
      lightingState.testTime = nowStr;
      updateLightingUI();
    });

    updateLightingUI();
  }

  /* -------------------------------------------------------------------
     2. FITUR SENSOR GERAK (Orang Masuk / Keluar, 5–30 dtk, 5 riwayat)
     ------------------------------------------------------------------- */
  function addMotionHistory(eventText) {
    motionState.history.unshift({ time: nowClockLabel(), event: eventText });
    if (motionState.history.length > 5) {
      motionState.history.length = 5;
    }
  }

  function renderMotionModal() {
    modalBadge.textContent = 'Otomatisasi Ruang';
    modalTitle.textContent = 'Sensor Gerak (PIR)';

    modalBody.innerHTML =
      '<div class="m-kpi-row">' +
        '<div class="m-kpi">' +
          '<span class="m-kpi__label">Keberadaan</span>' +
          '<span class="m-kpi__val" id="msOccVal">Kosong</span>' +
        '</div>' +
        '<div class="m-kpi">' +
          '<span class="m-kpi__label">Status Lampu</span>' +
          '<span class="m-kpi__val" id="msLampVal">Mati</span>' +
        '</div>' +
        '<div class="m-kpi m-kpi--accent">' +
          '<span class="m-kpi__label">Hitung Mundur</span>' +
          '<span class="m-kpi__val" id="msCountVal">0 dtk</span>' +
        '</div>' +
      '</div>' +

      '<div class="m-panel">' +
        '<div class="m-field">' +
          '<label for="msDelayInput">Durasi Padam Setelah Orang Keluar (5–30 detik)</label>' +
          '<input type="number" id="msDelayInput" min="5" max="30" step="1" inputmode="numeric" />' +
        '</div>' +
        '<p class="m-error" id="msError" role="alert"></p>' +
        '<div class="m-sched-status" id="msStatusBanner" role="status" aria-live="polite"></div>' +
        '<div class="sim-timer__bar" aria-hidden="true">' +
          '<div class="sim-timer__fill" id="msBarFill"></div>' +
        '</div>' +
        '<div class="m-btn-row">' +
          '<button type="button" class="btn btn--primary" id="msEnterBtn">Orang Masuk</button>' +
          '<button type="button" class="btn btn--secondary" id="msExitBtn">Orang Keluar</button>' +
        '</div>' +
      '</div>' +

      '<div class="m-panel">' +
        '<strong style="font-size:0.9rem;">5 Riwayat Terakhir</strong>' +
        '<ul class="m-history" id="msHistoryList"></ul>' +
      '</div>';

    var msOccVal = document.getElementById('msOccVal');
    var msLampVal = document.getElementById('msLampVal');
    var msCountVal = document.getElementById('msCountVal');
    var msDelayInput = document.getElementById('msDelayInput');
    var msError = document.getElementById('msError');
    var msStatusBanner = document.getElementById('msStatusBanner');
    var msBarFill = document.getElementById('msBarFill');
    var msEnterBtn = document.getElementById('msEnterBtn');
    var msExitBtn = document.getElementById('msExitBtn');
    var msHistoryList = document.getElementById('msHistoryList');

    msDelayInput.value = String(motionState.delaySeconds);

    function validateDelay() {
      var raw = msDelayInput.value.trim();
      if (raw === '') {
        msError.textContent = 'Durasi padam tidak boleh kosong.';
        msError.classList.add('is-show');
        return null;
      }
      if (!/^-?\d+$/.test(raw)) {
        msError.textContent = 'Masukkan bilangan bulat antara 5 hingga 30 detik.';
        msError.classList.add('is-show');
        return null;
      }
      var val = parseInt(raw, 10);
      if (val < 5 || val > 30) {
        msError.textContent = 'Masukkan durasi antara 5 hingga 30 detik (tidak boleh negatif atau nol).';
        msError.classList.add('is-show');
        return null;
      }
      msError.textContent = '';
      msError.classList.remove('is-show');
      motionState.delaySeconds = val;
      return val;
    }

    function updateMotionUI() {
      if (activeFeature !== 'motion') return;
      msOccVal.textContent = motionState.occupied ? 'Ada Orang' : 'Kosong';
      msLampVal.textContent = motionState.lampOn ? 'Menyala' : 'Mati';
      msCountVal.textContent = motionState.countdown > 0 ? motionState.countdown + ' dtk' : '0 dtk';
      msStatusBanner.textContent = motionState.statusText;
      msStatusBanner.classList.toggle('is-off', !motionState.lampOn);

      var pct = motionState.countdown > 0 && motionState.activeCountdownTotal > 0
        ? Math.min(100, (motionState.countdown / motionState.activeCountdownTotal) * 100)
        : 0;
      msBarFill.style.width = pct.toFixed(1) + '%';

      if (motionState.history.length === 0) {
        msHistoryList.innerHTML = '<li><span>Belum ada aktivitas sensor.</span><time>—</time></li>';
      } else {
        msHistoryList.innerHTML = motionState.history.map(function (entry) {
          return '<li><span>' + escapeHtml(entry.event) + '</span><time>' + escapeHtml(entry.time) + '</time></li>';
        }).join('');
      }
    }

    msDelayInput.addEventListener('input', validateDelay);

    msEnterBtn.addEventListener('click', function () {
      var hadCountdown = motionIntervalId !== null;
      clearMotionTimer();
      motionState.occupied = true;
      motionState.lampOn = true;
      motionState.countdown = 0;
      motionState.statusText = hadCountdown
        ? 'Ada Orang Kembali – Hitung mundur dibatalkan, lampu tetap menyala.'
        : 'Ada Orang di Ruangan – Lampu menyala otomatis.';
      addMotionHistory(hadCountdown ? 'Orang masuk (timer dibatalkan)' : 'Orang masuk — lampu menyala');
      updateMotionUI();
    });

    msExitBtn.addEventListener('click', function () {
      var delay = validateDelay();
      if (delay === null) {
        msDelayInput.focus();
        return;
      }
      if (!motionState.lampOn) {
        motionState.occupied = false;
        motionState.statusText = 'Ruangan sudah kosong — lampu tetap mati.';
        addMotionHistory('Orang keluar (lampu sudah mati)');
        updateMotionUI();
        return;
      }

      clearMotionTimer();
      motionState.occupied = false;
      motionState.activeCountdownTotal = delay;
      motionState.countdown = delay;
      motionState.statusText = 'Orang keluar — lampu padam dalam ' + delay + ' detik.';
      addMotionHistory('Orang keluar — mulai timer ' + delay + ' dtk');
      updateMotionUI();

      motionIntervalId = setInterval(function () {
        motionState.countdown -= 1;
        if (motionState.countdown <= 0) {
          clearMotionTimer();
          motionState.countdown = 0;
          motionState.lampOn = false;
          motionState.statusText = 'Ruangan Kosong – Lampu mati otomatis.';
          addMotionHistory('Timer selesai — lampu mati');
        } else {
          motionState.statusText = 'Ruangan kosong — lampu padam dalam ' + motionState.countdown + ' detik.';
        }
        updateMotionUI();
      }, 1000);
    });

    updateMotionUI();
  }

  /* -------------------------------------------------------------------
     3. FITUR SMART PLUG (TV 80/5, Charger 10/1, Komputer 150/8, Dispenser 350/30)
     ------------------------------------------------------------------- */
  function getPlugWatt(item) {
    if (item.mode === 'aktif') return item.activeW;
    if (item.mode === 'siaga') return item.standbyW;
    return 0;
  }

  function renderPlugModal() {
    modalBadge.textContent = 'Kontrol Beban Siaga';
    modalTitle.textContent = 'Smart Plug';

    modalBody.innerHTML =
      '<div class="m-kpi-row">' +
        '<div class="m-kpi m-kpi--accent">' +
          '<span class="m-kpi__label">Total Daya</span>' +
          '<span class="m-kpi__val" id="spTotalW">44 W</span>' +
        '</div>' +
        '<div class="m-kpi">' +
          '<span class="m-kpi__label">Beban Siaga</span>' +
          '<span class="m-kpi__val" id="spStandbyW">44 W</span>' +
        '</div>' +
        '<div class="m-kpi">' +
          '<span class="m-kpi__label">Aktif / Terputus</span>' +
          '<span class="m-kpi__val" id="spCounts">0 / 0</span>' +
        '</div>' +
      '</div>' +

      '<div class="m-btn-row">' +
        '<button type="button" class="btn btn--accent" id="spCutStandbyBtn">Putus Semua Beban Siaga</button>' +
        '<button type="button" class="btn btn--secondary" id="spResetBtn">Reset ke Siaga</button>' +
      '</div>' +
      '<div class="m-sched-status" id="spMsg" role="status" aria-live="polite" style="display:none;"></div>' +
      '<div class="plug-list" id="spList"></div>';

    var spTotalW = document.getElementById('spTotalW');
    var spStandbyW = document.getElementById('spStandbyW');
    var spCounts = document.getElementById('spCounts');
    var spCutStandbyBtn = document.getElementById('spCutStandbyBtn');
    var spResetBtn = document.getElementById('spResetBtn');
    var spMsg = document.getElementById('spMsg');
    var spList = document.getElementById('spList');

    function updatePlugUI() {
      var total = 0;
      var standbyTotal = 0;
      var activeCount = 0;
      var offCount = 0;

      spList.innerHTML = plugState.items.map(function (item) {
        var w = getPlugWatt(item);
        total += w;
        if (item.mode === 'siaga') standbyTotal += w;
        if (item.mode === 'aktif') activeCount++;
        if (item.mode === 'terputus') offCount++;

        var wattCls = item.mode === 'siaga' ? ' is-standby' : (item.mode === 'terputus' ? ' is-off' : '');
        var schedInfo = '';
        if (item.schedEnabled) {
          var s = parseTimeToMinutes(item.startTime);
          var e = parseTimeToMinutes(item.endTime);
          if (s === null || e === null) {
            schedInfo = '<p class="plug-sched__error" role="alert">Jam nyala dan jam mati jadwal tidak boleh kosong.</p>';
          } else if (s === e) {
            schedInfo = '<p class="plug-sched__error" role="alert">Jam nyala dan jam mati jadwal tidak boleh sama.</p>';
          } else {
            var nowMin = parseTimeToMinutes(currentTimeHHMM());
            var inSched = isTimeInSchedule(nowMin, s, e);
            var cross = s > e ? ' (lintas tengah malam)' : '';
            schedInfo = '<span class="plug-sched__status' + (inSched ? '' : ' is-off') + '">' +
              (inSched ? 'Jadwal AKTIF sekarang' : 'Jadwal di luar jam aktif') + cross + '</span>';
          }
        }

        return (
          '<div class="plug-item" data-plug-id="' + item.id + '">' +
            '<div class="plug-item__top">' +
              '<div>' +
                '<span class="plug-item__name">' + escapeHtml(item.name) + '</span> ' +
                '<small style="color:var(--text-subtle);">(' + item.activeW + ' W aktif / ' + item.standbyW + ' W siaga)</small>' +
              '</div>' +
              '<span class="plug-item__watt' + wattCls + '">' + w + ' W</span>' +
            '</div>' +
            '<div class="plug-modes" role="group" aria-label="Status ' + escapeHtml(item.name) + '">' +
              '<button type="button" class="plug-mode-btn' + (item.mode === 'aktif' ? ' is-active' : '') + '" aria-pressed="' + (item.mode === 'aktif' ? 'true' : 'false') + '" data-mode="aktif">Aktif</button>' +
              '<button type="button" class="plug-mode-btn' + (item.mode === 'siaga' ? ' is-active' : '') + '" aria-pressed="' + (item.mode === 'siaga' ? 'true' : 'false') + '" data-mode="siaga">Siaga</button>' +
              '<button type="button" class="plug-mode-btn' + (item.mode === 'terputus' ? ' is-active' : '') + '" aria-pressed="' + (item.mode === 'terputus' ? 'true' : 'false') + '" data-mode="terputus">Terputus</button>' +
            '</div>' +
            '<div class="plug-sched">' +
              '<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;">' +
                '<input type="checkbox" data-sched-toggle' + (item.schedEnabled ? ' checked' : '') + ' /> Jadwal' +
              '</label>' +
              '<input type="time" data-sched-start value="' + escapeHtml(item.startTime) + '" aria-label="Jam nyala ' + escapeHtml(item.name) + '" />' +
              '<span>–</span>' +
              '<input type="time" data-sched-end value="' + escapeHtml(item.endTime) + '" aria-label="Jam mati ' + escapeHtml(item.name) + '" />' +
              schedInfo +
            '</div>' +
          '</div>'
        );
      }).join('');

      spTotalW.textContent = total + ' W';
      spStandbyW.textContent = standbyTotal + ' W';
      spCounts.textContent = activeCount + ' / ' + offCount;

      if (plugState.message) {
        spMsg.style.display = 'block';
        spMsg.textContent = plugState.message;
      } else {
        spMsg.style.display = 'none';
      }
    }

    spList.addEventListener('click', function (e) {
      var modeBtn = e.target.closest('.plug-mode-btn');
      if (!modeBtn) return;
      var card = modeBtn.closest('.plug-item');
      var id = card.getAttribute('data-plug-id');
      var mode = modeBtn.getAttribute('data-mode');
      var item = plugState.items.find(function (p) { return p.id === id; });
      if (!item) return;
      item.mode = mode;
      plugState.message = '';
      updatePlugUI();
      var refocused = spList.querySelector('.plug-item[data-plug-id="' + id + '"] .plug-mode-btn[data-mode="' + mode + '"]');
      if (refocused) refocused.focus();
    });

    spList.addEventListener('change', function (e) {
      var card = e.target.closest('.plug-item');
      if (!card) return;
      var id = card.getAttribute('data-plug-id');
      var item = plugState.items.find(function (p) { return p.id === id; });
      if (!item) return;

      var targetAttr = null;
      if (e.target.hasAttribute('data-sched-toggle')) {
        item.schedEnabled = e.target.checked;
        targetAttr = 'data-sched-toggle';
      } else if (e.target.hasAttribute('data-sched-start')) {
        item.startTime = e.target.value;
        targetAttr = 'data-sched-start';
      } else if (e.target.hasAttribute('data-sched-end')) {
        item.endTime = e.target.value;
        targetAttr = 'data-sched-end';
      }
      updatePlugUI();
      if (targetAttr) {
        var refocusedInput = spList.querySelector('.plug-item[data-plug-id="' + id + '"] [' + targetAttr + ']');
        if (refocusedInput) refocusedInput.focus();
      }
    });

    spCutStandbyBtn.addEventListener('click', function () {
      var cutCount = 0;
      var savedW = 0;
      plugState.items.forEach(function (item) {
        if (item.mode === 'siaga') {
          item.mode = 'terputus';
          cutCount++;
          savedW += item.standbyW;
        }
      });
      plugState.message = cutCount > 0
        ? cutCount + ' perangkat siaga diputus (' + savedW + ' W dihemat). Perangkat berstatus Aktif tetap menyala.'
        : 'Tidak ada perangkat berstatus Siaga untuk diputus.';
      updatePlugUI();
    });

    spResetBtn.addEventListener('click', function () {
      plugState.items.forEach(function (item) {
        item.mode = 'siaga';
      });
      plugState.message = 'Semua perangkat dikembalikan ke status Siaga (44 W).';
      updatePlugUI();
    });

    updatePlugUI();
  }

  /* -------------------------------------------------------------------
     4. FITUR PANEL SURYA (4 panel, 450 Wp, 4,5 jam, 80%, Rp1.500/kWh)
     ------------------------------------------------------------------- */
  function renderSolarModal() {
    modalBadge.textContent = 'Energi Terbarukan';
    modalTitle.textContent = 'Kalkulator Panel Surya';

    modalBody.innerHTML =
      '<div class="m-panel">' +
        '<div class="m-field-row">' +
          '<div class="m-field">' +
            '<label for="solPanels">Jumlah Panel</label>' +
            '<input type="number" id="solPanels" min="1" step="1" inputmode="numeric" />' +
          '</div>' +
          '<div class="m-field">' +
            '<label for="solWp">Daya per Panel (Wp)</label>' +
            '<input type="number" id="solWp" min="1" step="1" inputmode="numeric" />' +
          '</div>' +
          '<div class="m-field">' +
            '<label for="solHours">Jam Matahari Efektif / Hari</label>' +
            '<input type="number" id="solHours" min="0.1" max="24" step="0.1" inputmode="decimal" />' +
          '</div>' +
          '<div class="m-field">' +
            '<label for="solEff">Efisiensi Sistem (%)</label>' +
            '<input type="number" id="solEff" min="1" max="100" step="1" inputmode="decimal" />' +
          '</div>' +
        '</div>' +
        '<div class="m-field-row">' +
          '<div class="m-field">' +
            '<label for="solTariff">Tarif Listrik (Rp / kWh)</label>' +
            '<input type="number" id="solTariff" min="1" step="1" inputmode="numeric" />' +
          '</div>' +
          '<div class="m-field" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn--secondary btn--sm" id="solResetBtn">Reset Nilai Awal</button>' +
          '</div>' +
        '</div>' +
        '<p class="m-error" id="solError" role="alert"></p>' +
      '</div>' +

      '<div class="m-kpi-row">' +
        '<div class="m-kpi">' +
          '<span class="m-kpi__label">Energi / Hari</span>' +
          '<span class="m-kpi__val" id="solDaily">6,48 kWh</span>' +
        '</div>' +
        '<div class="m-kpi">' +
          '<span class="m-kpi__label">Energi / Bulan</span>' +
          '<span class="m-kpi__val" id="solMonthly">194,4 kWh</span>' +
        '</div>' +
        '<div class="m-kpi m-kpi--accent">' +
          '<span class="m-kpi__label">Nilai / Bulan</span>' +
          '<span class="m-kpi__val" id="solValue">Rp291.600</span>' +
        '</div>' +
      '</div>' +

      '<div class="m-panel">' +
        '<strong style="font-size:0.9rem;">Grafik Akumulasi Energi (kWh)</strong>' +
        '<div class="solar-chart" id="solChart"></div>' +
      '</div>';

    var solPanels = document.getElementById('solPanels');
    var solWp = document.getElementById('solWp');
    var solHours = document.getElementById('solHours');
    var solEff = document.getElementById('solEff');
    var solTariff = document.getElementById('solTariff');
    var solResetBtn = document.getElementById('solResetBtn');
    var solError = document.getElementById('solError');
    var solDaily = document.getElementById('solDaily');
    var solMonthly = document.getElementById('solMonthly');
    var solValue = document.getElementById('solValue');
    var solChart = document.getElementById('solChart');

    function fillInputs() {
      solPanels.value = String(solarState.panels);
      solWp.value = String(solarState.wp);
      solHours.value = String(solarState.sunHours);
      solEff.value = String(solarState.efficiency);
      solTariff.value = String(solarState.tariff);
    }

    function updateSolar() {
      var pRaw = solPanels.value.trim();
      var wRaw = solWp.value.trim();
      var hRaw = solHours.value.trim();
      var eRaw = solEff.value.trim();
      var tRaw = solTariff.value.trim();

      var p = parseFloat(pRaw);
      var w = parseFloat(wRaw);
      var h = parseFloat(hRaw);
      var e = parseFloat(eRaw);
      var t = parseFloat(tRaw);

      function setSolarInvalid(msg) {
        solError.textContent = msg;
        solError.classList.add('is-show');
        solDaily.textContent = '—';
        solMonthly.textContent = '—';
        solValue.textContent = '—';
        solChart.innerHTML = '<p class="solar-chart__empty">Masukkan nilai yang valid untuk menampilkan grafik.</p>';
      }

      if (!pRaw || !wRaw || !hRaw || !eRaw || !tRaw) {
        setSolarInvalid('Semua kolom input wajib diisi (tidak boleh kosong).');
        return;
      }
      if (isNaN(p) || p <= 0 || isNaN(w) || w <= 0 || isNaN(h) || h <= 0 || isNaN(e) || e <= 0 || isNaN(t) || t <= 0) {
        setSolarInvalid('Semua angka harus bernilai lebih dari 0 (tidak boleh nol atau negatif).');
        return;
      }
      if (!Number.isInteger(p)) {
        setSolarInvalid('Jumlah panel harus berupa bilangan bulat positif.');
        return;
      }
      if (h > 24) {
        setSolarInvalid('Jam matahari efektif tidak boleh melebihi 24 jam.');
        return;
      }
      if (e > 100) {
        setSolarInvalid('Efisiensi sistem maksimal 100%.');
        return;
      }

      solError.textContent = '';
      solError.classList.remove('is-show');

      solarState.panels = p;
      solarState.wp = w;
      solarState.sunHours = h;
      solarState.efficiency = e;
      solarState.tariff = t;

      var daily = (p * w * h * (e / 100)) / 1000;
      var monthly = daily * 30;
      var value = monthly * t;

      solDaily.textContent = formatNumber(daily, 2) + ' kWh';
      solMonthly.textContent = formatNumber(monthly, 2) + ' kWh';
      solValue.textContent = formatRupiah(value);

      var milestones = [
        { label: '1 Hari', kwh: daily },
        { label: '7 Hari (1 Minggu)', kwh: daily * 7 },
        { label: '14 Hari (2 Minggu)', kwh: daily * 14 },
        { label: '30 Hari (1 Bulan)', kwh: monthly }
      ];
      var maxVal = monthly || 1;

      solChart.innerHTML = milestones.map(function (m) {
        var pct = Math.max(2, (m.kwh / maxVal) * 100);
        return (
          '<div class="solar-bar-row">' +
            '<div class="solar-bar-row__meta">' +
              '<span>' + escapeHtml(m.label) + '</span>' +
              '<span>' + formatNumber(m.kwh, 2) + ' kWh · ' + formatRupiah(m.kwh * t) + '</span>' +
            '</div>' +
            '<div class="solar-bar-track">' +
              '<div class="solar-bar-fill" style="width:' + pct.toFixed(1) + '%"></div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    [solPanels, solWp, solHours, solEff, solTariff].forEach(function (inp) {
      inp.addEventListener('input', updateSolar);
    });

    solResetBtn.addEventListener('click', function () {
      solarState = Object.assign({}, solarDefaults);
      fillInputs();
      updateSolar();
    });

    fillInputs();
    updateSolar();
  }

  /* -------------------------------------------------------------------
     KONTROL BUKA / TUTUP MODAL + FOCUS MANAGEMENT
     ------------------------------------------------------------------- */
  function openModal(feature, triggerEl) {
    activeFeature = feature;
    lastTriggerEl = triggerEl || null;

    if (feature === 'lighting') renderLightingModal();
    else if (feature === 'motion') renderMotionModal();
    else if (feature === 'plug') renderPlugModal();
    else if (feature === 'solar') renderSolarModal();
    else return;

    modal.hidden = false;
    document.body.classList.add('is-modal-open');
    modalCloseBtn.focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    activeFeature = null;
    document.body.classList.remove('is-modal-open');
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  openButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(btn.getAttribute('data-open-iot'), btn);
    });
  });

  modalCloseBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', function (e) {
    if (e.target && e.target.getAttribute('data-close-modal') === 'true') {
      closeModal();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }

    /* Jaga fokus keyboard tetap di dalam modal (Tab trap sederhana) */
    if (e.key === 'Tab') {
      var focusables = modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* Hindari tombol "Kembali ke atas" menutupi kartu atau CTA IoT */
  function checkBackTopOverlap() {
    if (!backTopBtn) return;
    var btnRect = backTopBtn.getBoundingClientRect();
    if (!btnRect.width || !btnRect.height) return;
    var targets = document.querySelectorAll('.iot-card, .iot-card__cta');
    var overlaps = false;
    targets.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var hit = !(btnRect.right < r.left - 8 || btnRect.left > r.right + 8 || btnRect.bottom < r.top - 8 || btnRect.top > r.bottom + 8);
      if (hit) overlaps = true;
    });
    backTopBtn.classList.toggle('is-avoided', overlaps);
  }

  window.addEventListener('scroll', checkBackTopOverlap, { passive: true });
  window.addEventListener('resize', checkBackTopOverlap, { passive: true });
  checkBackTopOverlap();
})();
