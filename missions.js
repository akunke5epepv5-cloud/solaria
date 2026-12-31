(function () {
  'use strict';

  var storageGet = window.Energiku.storageGet;
  var storageSet = window.Energiku.storageSet;
  var escapeHtml = window.Energiku.escapeHtml;

  /* ===================================================================
     6. TANTANGAN: MISI 7 HARI (localStorage)
     =================================================================== */
  var missions = [
    { day: 'Hari 1', title: 'Audit lampu ruangan', desc: 'Matikan satu atau lebih lampu yang menyala tanpa perlu di siang hari.' },
    { day: 'Hari 2', title: 'Bebas mode standby', desc: 'Cabut charger atau matikan stopkontak TV/komputer setelah selesai dipakai.' },
    { day: 'Hari 3', title: 'Jendela sebelum AC/kipas', desc: 'Buka ventilasi di pagi hari untuk menikmati udara segar alami.' },
    { day: 'Hari 4', title: 'Aksi hemat di dapur', desc: 'Pastikan pintu kulkas tertutup rapat dan cabut penanak nasi tak terpakai.' },
    { day: 'Hari 5', title: 'Piket energi sekolah/rumah', desc: 'Periksa seluruh saklar ruangan terakhir sebelum pergi atau tidur.' },
    { day: 'Hari 6', title: 'Coba kalkulator energi', desc: 'Hitung pemakaian perangkat utama di bagian Kalkulator ENERGIKU.' },
    { day: 'Hari 7', title: 'Ajak satu teman atau keluarga', desc: 'Bagikan satu tips hemat energi yang paling mudah diterapkan bersama.' }
  ];

  var missionState = [];
  try {
    var parsedMissions = JSON.parse(storageGet('energiku_missions_v1', '[]'));
    missionState = Array.isArray(parsedMissions) ? parsedMissions : [];
  } catch (e) {
    missionState = [];
  }

  function renderMissions() {
    var list = document.getElementById('missionList');
    list.innerHTML = '';
    var doneCount = 0;

    missions.forEach(function (mission, index) {
      var isDone = missionState.indexOf(index) !== -1;
      if (isDone) doneCount++;

      var li = document.createElement('li');
      var label = document.createElement('label');
      label.className = 'mission-item' + (isDone ? ' is-done' : '');

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = isDone;
      cb.addEventListener('change', function () {
        if (cb.checked) {
          if (missionState.indexOf(index) === -1) missionState.push(index);
        } else {
          missionState = missionState.filter(function (i) { return i !== index; });
        }
        storageSet('energiku_missions_v1', JSON.stringify(missionState));
        renderMissions();
      });

      var body = document.createElement('span');
      body.innerHTML =
        '<span class="mission-day">' + escapeHtml(mission.day) + '</span>' +
        '<span class="mission-title">' + escapeHtml(mission.title) + '</span>' +
        '<span class="mission-desc">' + escapeHtml(mission.desc) + '</span>';

      label.appendChild(cb);
      label.appendChild(body);
      li.appendChild(label);
      list.appendChild(li);
    });

    var pct = Math.round((doneCount / missions.length) * 100);
    document.getElementById('missionText').textContent = doneCount + ' dari ' + missions.length + ' hari selesai';
    document.getElementById('missionPercent').textContent = pct + '%';
    document.getElementById('missionFill').style.width = pct + '%';
    document.getElementById('missionBanner').classList.toggle('is-show', doneCount === missions.length);
  }

  document.getElementById('resetMissionBtn').addEventListener('click', function () {
    missionState = [];
    storageSet('energiku_missions_v1', '[]');
    renderMissions();
  });

  renderMissions();
})();
