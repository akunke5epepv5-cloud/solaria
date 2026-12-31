(function () {
  'use strict';

  var formatNumber = window.Energiku.formatNumber;
  var formatRupiah = window.Energiku.formatRupiah;
  var escapeHtml = window.Energiku.escapeHtml;

  /* ===================================================================
     5. KALKULATOR ENERGI
     Formula: kWh = (watt * jumlah * jam * hari) / 1000
     Emisi: 0,8 kg CO2 per kWh (estimasi)
     Default tarif: 1444.70 (bisa diubah)
     =================================================================== */
  var DEFAULT_TARIF = 1444.70;
  var EMISSION_FACTOR = 0.8;

  var devicePresets = [
    { id: 'lampu', name: 'Lampu LED', watt: 12, advice: 'Gunakan cahaya alami saat siang, matikan lampu di ruang kosong, atau pasang sensor gerak di lorong.' },
    { id: 'kipas', name: 'Kipas Angin', watt: 50, advice: 'Matikan kipas saat meninggalkan ruangan dan buka jendela ketika angin luar terasa sejuk.' },
    { id: 'tv', name: 'Televisi LED', watt: 80, advice: 'Matikan TV lewat tombol daya atau stopkontak agar tidak memakan listrik dalam mode standby.' },
    { id: 'laptop', name: 'Laptop', watt: 65, advice: 'Aktifkan mode hemat daya, atur kecerahan layar secukupnya, dan cabut charger ketika baterai penuh.' },
    { id: 'pc', name: 'Komputer Desktop', watt: 200, advice: 'Lakukan shutdown setelah selesai memakai, dan matikan monitor maupun speaker secara bersamaan.' },
    { id: 'kulkas', name: 'Kulkas', watt: 120, advice: 'Jaga pintu kulkas tertutup rapat, beri jarak dari dinding, dan jangan memasukkan makanan yang masih panas.' },
    { id: 'ac', name: 'AC 1 PK', watt: 840, advice: 'Tutup pintu dan jendela saat AC menyala, atur suhu yang nyaman dan hemat, serta bersihkan filter secara rutin.' },
    { id: 'dispenser', name: 'Dispenser Air', watt: 350, advice: 'Matikan fitur pemanas air ketika tidak digunakan atau gunakan termos untuk menyimpan air panas.' },
    { id: 'rice', name: 'Penanak Nasi', watt: 380, advice: 'Cabut penanak nasi setelah selesai menanak bila fungsi penghangat tidak lagi dibutuhkan lama.' },
    { id: 'setrika', name: 'Setrika Listrik', watt: 400, advice: 'Kumpulkan pakaian sekaligus agar setrika tidak perlu dipanaskan berulang kali.' },
    { id: 'pompa', name: 'Pompa Air', watt: 250, advice: 'Gunakan penampungan air dan pelampung otomatis agar pompa tidak sering menyala-mati.' },
    { id: 'custom', name: 'Perangkat kustom…', watt: 100, advice: 'Tinjau ulang lama pemakaian harian perangkat ini dan matikan segera setelah kebutuhan selesai.' }
  ];

  function getDefaultCalcEntries() {
    return [
      { id: 1, presetId: 'lampu', name: 'Lampu LED', watt: 12, qty: 4, hours: 6, days: 30 },
      { id: 2, presetId: 'kipas', name: 'Kipas Angin', watt: 50, qty: 2, hours: 6, days: 30 },
      { id: 3, presetId: 'laptop', name: 'Laptop', watt: 65, qty: 1, hours: 4, days: 22 }
    ];
  }

  var calcEntries = getDefaultCalcEntries();
  var nextCalcId = 4;

  var devicePresetSel = document.getElementById('devicePreset');
  var customNameWrap = document.getElementById('customNameWrap');
  var customDeviceName = document.getElementById('customDeviceName');
  var wattInput = document.getElementById('wattInput');
  var qtyInput = document.getElementById('qtyInput');
  var hoursInput = document.getElementById('hoursInput');
  var daysInput = document.getElementById('daysInput');
  var tarifInput = document.getElementById('tarifInput');
  var calcError = document.getElementById('calcError');
  var calcForm = document.getElementById('calcForm');

  // Isi pilihan dropdown perangkat
  devicePresets.forEach(function (preset) {
    var opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.id === 'custom'
      ? preset.name
      : preset.name + ' (contoh ' + preset.watt + ' W)';
    devicePresetSel.appendChild(opt);
  });

  devicePresetSel.addEventListener('change', function () {
    var preset = devicePresets.find(function (p) { return p.id === devicePresetSel.value; });
    var isCustom = devicePresetSel.value === 'custom';
    customNameWrap.style.display = isCustom ? 'flex' : 'none';
    if (preset && !isCustom) {
      wattInput.value = preset.watt;
    }
  });

  function getCurrentTarif() {
    var val = parseFloat(tarifInput.value);
    return !isNaN(val) && val > 0 ? val : DEFAULT_TARIF;
  }

  function getAdviceFor(entry) {
    var match = devicePresets.find(function (p) { return p.id === entry.presetId; });
    var lower = entry.name.toLowerCase();
    if (match && match.id !== 'custom') return match.advice;
    if (lower.indexOf('ac') !== -1) return devicePresets.find(function (p) { return p.id === 'ac'; }).advice;
    if (lower.indexOf('lampu') !== -1) return devicePresets.find(function (p) { return p.id === 'lampu'; }).advice;
    if (lower.indexOf('tv') !== -1 || lower.indexOf('televisi') !== -1) return devicePresets.find(function (p) { return p.id === 'tv'; }).advice;
    if (lower.indexOf('kulkas') !== -1) return devicePresets.find(function (p) { return p.id === 'kulkas'; }).advice;
    if (lower.indexOf('kipas') !== -1) return devicePresets.find(function (p) { return p.id === 'kipas'; }).advice;
    return devicePresets[devicePresets.length - 1].advice;
  }

  function showCalcError(msg) {
    if (!msg) {
      calcError.textContent = '';
      calcError.classList.remove('is-show');
      return;
    }
    calcError.textContent = msg;
    calcError.classList.add('is-show');
  }

  function renderCalculator() {
    var tarif = getCurrentTarif();
    var computed = calcEntries.map(function (item) {
      var kwh = (item.watt * item.qty * item.hours * item.days) / 1000;
      return Object.assign({}, item, {
        kwh: kwh,
        cost: kwh * tarif
      });
    });

    // Urutkan salinan untuk grafik agar yang paling boros terlihat paling atas
    var sorted = computed.slice().sort(function (a, b) { return b.kwh - a.kwh; });
    var totalKwh = computed.reduce(function (sum, item) { return sum + item.kwh; }, 0);
    var totalCost = totalKwh * tarif;
    var totalEmission = totalKwh * EMISSION_FACTOR;

    document.getElementById('totalKwh').textContent = formatNumber(totalKwh, 2) + ' kWh';
    document.getElementById('totalCost').textContent = formatRupiah(totalCost);
    document.getElementById('totalEmission').textContent = formatNumber(totalEmission, 2) + ' kg CO₂';
    document.getElementById('deviceCountLabel').textContent = computed.length + ' item';

    var barChart = document.getElementById('barChart');
    var adviceBox = document.getElementById('adviceBox');
    var adviceText = document.getElementById('adviceText');
    var tableWrap = document.getElementById('deviceTableWrap');

    if (computed.length === 0) {
      barChart.innerHTML = '<div class="empty-state">Belum ada perangkat. Tambahkan perangkat melalui formulir untuk melihat grafik dan estimasi biaya.</div>';
      tableWrap.innerHTML = '';
      adviceBox.hidden = true;
      return;
    }

    // Grafik batang per perangkat
    var maxKwh = Math.max.apply(null, sorted.map(function (i) { return i.kwh; })) || 1;
    barChart.innerHTML = sorted.map(function (item, idx) {
      var widthPct = (item.kwh / maxKwh) * 100;
      var sharePct = totalKwh > 0 ? (item.kwh / totalKwh) * 100 : 0;
      var isTop = idx === 0;
      return (
        '<div class="bar-row">' +
          '<div class="bar-row__meta">' +
            '<span class="bar-row__name">' +
              escapeHtml(item.name) + ' (' + item.qty + '×)' +
              (isTop ? ' <span class="badge-top">Paling Boros</span>' : '') +
            '</span>' +
            '<span class="bar-row__val">' +
              formatNumber(item.kwh, 2) + ' kWh · ' + formatNumber(sharePct, 0) + '%' +
            '</span>' +
          '</div>' +
          '<div class="bar-track">' +
            '<div class="bar-fill' + (isTop ? ' bar-fill--top' : '') + '" style="width:' + widthPct.toFixed(1) + '%"></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    // Saran untuk perangkat paling boros
    var topItem = sorted[0];
    adviceBox.hidden = false;
    adviceText.innerHTML =
      '<strong>' + escapeHtml(topItem.name) + '</strong> menyumbang <strong>' +
      formatNumber(topItem.kwh, 2) + ' kWh/bulan</strong> (' + formatRupiah(topItem.cost) +
      '). ' + escapeHtml(getAdviceFor(topItem));

    // Tabel rincian perangkat dengan tombol hapus
    var rowsHtml = computed.map(function (item) {
      return (
        '<tr>' +
          '<td><strong>' + escapeHtml(item.name) + '</strong><br><small style="color:var(--text-muted)">' +
            item.watt + ' W × ' + item.qty + ' × ' + formatNumber(item.hours, 1) + ' jam × ' + item.days + ' hr</small></td>' +
          '<td class="num">' + formatNumber(item.kwh, 2) + ' kWh</td>' +
          '<td class="num">' + formatRupiah(item.cost) + '</td>' +
          '<td class="num"><button type="button" class="btn-del" data-del-id="' + item.id + '" aria-label="Hapus ' + escapeHtml(item.name) + '">×</button></td>' +
        '</tr>'
      );
    }).join('');

    tableWrap.innerHTML =
      '<table class="device-table">' +
        '<thead><tr><th>Perangkat</th><th class="num">Energi</th><th class="num">Biaya</th><th class="num">Hapus</th></tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody>' +
      '</table>';
  }

  document.getElementById('deviceTableWrap').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-del-id]');
    if (!btn) return;
    var id = Number(btn.getAttribute('data-del-id'));
    calcEntries = calcEntries.filter(function (item) { return item.id !== id; });
    renderCalculator();
  });

  calcForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var preset = devicePresets.find(function (p) { return p.id === devicePresetSel.value; });
    var name = devicePresetSel.value === 'custom'
      ? customDeviceName.value.trim()
      : (preset ? preset.name : 'Perangkat');

    var watt = parseFloat(wattInput.value);
    var qty = parseInt(qtyInput.value, 10);
    var hours = parseFloat(hoursInput.value);
    var days = parseInt(daysInput.value, 10);

    if (!name) {
      showCalcError('Masukkan nama perangkat kustom terlebih dahulu.');
      customDeviceName.focus();
      return;
    }
    if (isNaN(watt) || watt <= 0 || watt > 10000) {
      showCalcError('Daya harus berupa angka antara 1 hingga 10.000 Watt.');
      wattInput.focus();
      return;
    }
    if (isNaN(qty) || qty < 1 || qty > 500) {
      showCalcError('Jumlah perangkat harus minimal 1 unit (maks. 500).');
      qtyInput.focus();
      return;
    }
    if (isNaN(hours) || hours <= 0 || hours > 24) {
      showCalcError('Lama pemakaian per hari harus antara 0,1 hingga 24 jam.');
      hoursInput.focus();
      return;
    }
    if (isNaN(days) || days < 1 || days > 31) {
      showCalcError('Jumlah hari per bulan harus antara 1 hingga 31 hari.');
      daysInput.focus();
      return;
    }

    showCalcError('');
    calcEntries.push({
      id: nextCalcId++,
      presetId: devicePresetSel.value,
      name: name,
      watt: watt,
      qty: qty,
      hours: hours,
      days: days
    });

    if (devicePresetSel.value === 'custom') {
      customDeviceName.value = '';
    }
    renderCalculator();
  });

  tarifInput.addEventListener('input', function () {
    renderCalculator();
  });

  document.getElementById('calcResetBtn').addEventListener('click', function () {
    calcEntries = getDefaultCalcEntries();
    nextCalcId = 4;
    tarifInput.value = DEFAULT_TARIF.toFixed(2);
    devicePresetSel.value = 'lampu';
    customNameWrap.style.display = 'none';
    customDeviceName.value = '';
    wattInput.value = 12;
    qtyInput.value = 1;
    hoursInput.value = 5;
    daysInput.value = 30;
    showCalcError('');
    renderCalculator();
  });

  renderCalculator();
})();
