(function () {
  'use strict';

  var storageGet = window.Energiku.storageGet;
  var storageSet = window.Energiku.storageSet;
  var escapeHtml = window.Energiku.escapeHtml;

  /* ===================================================================
     3. SMART SCHOOL: CHECKLIST KELAS & LABORATORIUM
     =================================================================== */
  var schoolItems = {
    kelas: [
      { id: 'k1', title: 'Buka tirai dan jendela saat siang hari', note: 'Manfaatkan pencahayaan dan sirkulasi udara alami.' },
      { id: 'k2', title: 'Matikan lampu saat kelas kosong atau istirahat', note: 'Biasakan petugas piket memeriksa saklar terakhir.' },
      { id: 'k3', title: 'Tutup pintu dan jendela saat AC menyala', note: 'Mencegah udara dingin keluar dan kerja AC jadi berat.' },
      { id: 'k4', title: 'Matikan kipas angin ketika jam pelajaran selesai', note: 'Pastikan tidak ada kipas berputar di ruang kosong.' },
      { id: 'k5', title: 'Matikan proyektor setelah presentasi berakhir', note: 'Lepas kabel jika tidak akan dipakai sesi berikutnya.' },
      { id: 'k6', title: 'Cabut charger gawai yang sudah penuh', note: 'Kurangi kebiasaan mengisi daya sembarangan di kelas.' }
    ],
    lab: [
      { id: 'l1', title: 'Matikan komputer lewat prosedur shutdown', note: 'Jangan hanya membiarkan layar masuk mode sleep.' },
      { id: 'l2', title: 'Matikan layar monitor dan speaker setelah praktik', note: 'Perangkat pendukung tetap menarik daya saat siaga.' },
      { id: 'l3', title: 'Putus saklar terminal stopkontak utama', note: 'Hentikan arus siaga ke beberapa alat sekaligus.' },
      { id: 'l4', title: 'Matikan alat uji atau praktikum sesuai SOP', note: 'Pastikan pemanas, mikroskop lampu, atau catu daya padam.' },
      { id: 'l5', title: 'Gunakan AC hanya saat ruangan terisi siswa', note: 'Atur suhu sejuk yang wajar agar lebih hemat.' },
      { id: 'l6', title: 'Cek ulang seluruh lampu sebelum lab dikunci', note: 'Jadikan daftar periksa penutup di meja laboran.' }
    ]
  };

  var schoolState = {};
  try {
    schoolState = JSON.parse(storageGet('energiku_school_checklist', '{}')) || {};
  } catch (e) {
    schoolState = {};
  }

  function renderChecklistGroup(containerId, items) {
    var ul = document.getElementById(containerId);
    ul.innerHTML = '';
    items.forEach(function (item) {
      var checked = !!schoolState[item.id];
      var li = document.createElement('li');
      var label = document.createElement('label');
      label.className = 'check-item' + (checked ? ' is-done' : '');

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('change', function () {
        schoolState[item.id] = cb.checked;
        label.classList.toggle('is-done', cb.checked);
        storageSet('energiku_school_checklist', JSON.stringify(schoolState));
        updateSchoolCounts();
      });

      var textWrap = document.createElement('span');
      textWrap.className = 'check-item__text';
      textWrap.innerHTML =
        '<strong>' + escapeHtml(item.title) + '</strong>' +
        '<small>' + escapeHtml(item.note) + '</small>';

      label.appendChild(cb);
      label.appendChild(textWrap);
      li.appendChild(label);
      ul.appendChild(li);
    });
  }

  function updateSchoolCounts() {
    var kDone = schoolItems.kelas.filter(function (i) { return schoolState[i.id]; }).length;
    var lDone = schoolItems.lab.filter(function (i) { return schoolState[i.id]; }).length;
    var total = schoolItems.kelas.length + schoolItems.lab.length;
    var done = kDone + lDone;

    document.getElementById('kelasCount').textContent = kDone + ' / ' + schoolItems.kelas.length;
    document.getElementById('labCount').textContent = lDone + ' / ' + schoolItems.lab.length;
    document.getElementById('schoolTotalLabel').textContent = done + ' / ' + total + ' selesai';
    document.getElementById('schoolTotalFill').style.width = ((done / total) * 100).toFixed(1) + '%';
  }

  renderChecklistGroup('checklistKelas', schoolItems.kelas);
  renderChecklistGroup('checklistLab', schoolItems.lab);
  updateSchoolCounts();

  document.getElementById('resetSchoolBtn').addEventListener('click', function () {
    schoolState = {};
    storageSet('energiku_school_checklist', '{}');
    renderChecklistGroup('checklistKelas', schoolItems.kelas);
    renderChecklistGroup('checklistLab', schoolItems.lab);
    updateSchoolCounts();
  });
})();
