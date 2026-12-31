(function () {
  'use strict';

  var escapeHtml = window.Energiku.escapeHtml;

  /* ===================================================================
     7. KUIS 10 SOAL PILIHAN GANDA + PENJELASAN + SKOR + ULANGI
     =================================================================== */
  var quizData = [
    {
      q: 'Satuan yang umum digunakan untuk mengukur pemakaian energi listrik di tagihan bulanan adalah…',
      opts: ['Volt (V)', 'Ampere (A)', 'kilowatt-hour (kWh)', 'Hertz (Hz)'],
      answer: 2,
      explain: 'kWh (kilowatt-hour) menyatakan jumlah energi listrik yang dipakai selama rentang waktu tertentu.'
    },
    {
      q: 'Rumus yang benar untuk menghitung pemakaian energi listrik dalam kWh adalah…',
      opts: [
        '(watt × jumlah × jam × hari) / 1000',
        '(watt + jam + hari) × 1000',
        '(watt / jam) × hari',
        '(jumlah × hari) / watt'
      ],
      answer: 0,
      explain: 'Daya dalam Watt dibagi 1000 menjadi kilowatt (kW), lalu dikalikan jumlah unit, jam per hari, dan jumlah hari.'
    },
    {
      q: 'Jika 1 lampu 100 W menyala 10 jam dalam sehari, berapa kWh energi yang terpakai pada hari itu?',
      opts: ['0,1 kWh', '1 kWh', '10 kWh', '100 kWh'],
      answer: 1,
      explain: '(100 × 1 × 10 × 1) / 1000 = 1 kWh.'
    },
    {
      q: 'Kebiasaan mana yang termasuk pemborosan listrik di ruang kelas?',
      opts: [
        'Membuka tirai saat siang cerah',
        'Mematikan proyektor setelah pelajaran selesai',
        'Membiarkan lampu dan kipas menyala saat kelas kosong',
        'Menutup pintu ketika AC dinyalakan'
      ],
      answer: 2,
      explain: 'Lampu dan kipas yang menyala tanpa ada pengguna membuang listrik tanpa manfaat.'
    },
    {
      q: 'Di laboratorium komputer, langkah paling tepat setelah sesi praktik berakhir adalah…',
      opts: [
        'Membiarkan layar menyala terus',
        'Shutdown komputer, matikan monitor, lalu putus saklar terminal',
        'Hanya mengecilkan volume speaker',
        'Menutup jendela tanpa mematikan lampu'
      ],
      answer: 1,
      explain: 'Shutdown dan memutus saklar terminal menghentikan pemakaian daya aktif maupun daya siaga (standby).'
    },
    {
      q: 'Mengapa makanan panas sebaiknya didinginkan dahulu sebelum dimasukkan ke dalam kulkas?',
      opts: [
        'Agar warna makanan lebih cerah',
        'Supaya kulkas tidak bekerja lebih keras untuk menurunkan suhu',
        'Agar pintu kulkas menjadi lebih ringan',
        'Karena kulkas tidak membutuhkan listrik'
      ],
      answer: 1,
      explain: 'Makanan panas meningkatkan suhu di dalam kulkas sehingga kompresor bekerja lebih lama dan memakai lebih banyak listrik.'
    },
    {
      q: 'Fungsi utama sensor gerak (misalnya PIR) pada sistem Smart Lighting adalah…',
      opts: [
        'Mendinginkan bola lampu agar tidak panas',
        'Menyalakan lampu saat ada gerakan dan mematikannya saat ruangan kosong',
        'Menambah daya listrik dari PLN',
        'Mengubah suara menjadi sinyal WiFi'
      ],
      answer: 1,
      explain: 'Sensor gerak mendeteksi keberadaan orang sehingga lampu tidak terus menyala saat ruangan tidak digunakan.'
    },
    {
      q: 'Perangkat IoT yang membantu memutus beban siaga (standby) sekaligus menjadwalkan aliran listrik ke alat adalah…',
      opts: ['Smart Plug', 'Kabel ekstensi biasa', 'Baterai jam', 'Cermin ruang'],
      answer: 0,
      explain: 'Smart plug memungkinkan kontrol dan penjadwalan aliran listrik agar alat tidak menarik daya saat tidak dipakai.'
    },
    {
      q: 'Sumber energi yang dimanfaatkan oleh panel surya untuk menghasilkan listrik adalah…',
      opts: ['Minyak tanah', 'Batu bara', 'Cahaya matahari', 'Suara kendaraan'],
      answer: 2,
      explain: 'Panel surya mengubah energi cahaya matahari menjadi energi listrik yang lebih ramah lingkungan.'
    },
    {
      q: 'Dengan asumsi edukasi 0,8 kg CO₂ per kWh, berapa estimasi emisi dari pemakaian 10 kWh listrik?',
      opts: ['0,8 kg CO₂', '4 kg CO₂', '8 kg CO₂', '80 kg CO₂'],
      answer: 2,
      explain: '10 kWh × 0,8 kg CO₂/kWh = 8 kg CO₂ (nilai ini merupakan perkiraan edukatif).'
    }
  ];

  var quizIndex = 0;
  var quizAnswers = [];
  var quizBody = document.getElementById('quizBody');
  var quizScoreBadge = document.getElementById('quizScoreBadge');
  var quizStepText = document.getElementById('quizStepText');
  var quizAnsweredText = document.getElementById('quizAnsweredText');
  var quizProgressFill = document.getElementById('quizProgressFill');
  var OPTION_KEYS = ['A', 'B', 'C', 'D'];

  function calcQuizScore() {
    return quizAnswers.reduce(function (score, ans, idx) {
      return score + (ans === quizData[idx].answer ? 1 : 0);
    }, 0);
  }

  function updateQuizMeta() {
    var answered = quizAnswers.filter(function (v) { return typeof v === 'number'; }).length;
    var score = calcQuizScore();
    quizScoreBadge.textContent = 'Skor: ' + score + ' / ' + quizData.length;
    quizAnsweredText.textContent = answered + ' terjawab';
    quizProgressFill.style.width = ((answered / quizData.length) * 100).toFixed(1) + '%';

    if (quizIndex >= quizData.length) {
      quizStepText.textContent = 'Hasil Akhir';
    } else {
      quizStepText.textContent = 'Soal ' + (quizIndex + 1) + ' dari ' + quizData.length;
    }
  }

  function renderQuizResult() {
    var score = calcQuizScore();
    var pct = Math.round((score / quizData.length) * 100);
    var feedback = score >= 9
      ? 'Hebat! Pemahamanmu tentang hemat energi dan teknologi cerdas sangat baik.'
      : score >= 7
      ? 'Bagus sekali! Sedikit lagi sempurna — terus praktikkan kebiasaan hemat listrik.'
      : score >= 5
      ? 'Cukup baik! Baca ulang bagian pembahasan di bawah untuk memperkuat pemahaman.'
      : 'Tetap semangat! Pelajari kembali materi ENERGIKU lalu coba ulangi kuisnya.';

    var reviewHtml = quizData.map(function (item, i) {
      var ok = quizAnswers[i] === item.answer;
      return (
        '<div class="quiz-review-item ' + (ok ? 'is-ok' : 'is-bad') + '">' +
          '<strong>' + (ok ? '✓ ' : '✗ ') + 'Soal ' + (i + 1) + ':</strong> ' +
          escapeHtml(item.q) +
          '<p><strong>Jawaban benar:</strong> ' + escapeHtml(item.opts[item.answer]) +
          ' — ' + escapeHtml(item.explain) + '</p>' +
        '</div>'
      );
    }).join('');

    quizBody.innerHTML =
      '<div class="quiz-result">' +
        '<div class="quiz-score-circle">' + score + '/' + quizData.length + '</div>' +
        '<h4 style="margin:0 0 6px;font-size:1.25rem;">Nilai Akhir: ' + pct + '%</h4>' +
        '<p style="margin:0;color:var(--text-muted);">' + escapeHtml(feedback) + '</p>' +
        '<div class="quiz-review">' + reviewHtml + '</div>' +
        '<button type="button" class="btn btn--primary" id="retryQuizBtn">↻ Ulangi Kuis</button>' +
      '</div>';

    document.getElementById('retryQuizBtn').addEventListener('click', function () {
      quizIndex = 0;
      quizAnswers = [];
      renderQuiz();
    });
  }

  function renderQuiz() {
    updateQuizMeta();

    if (quizIndex >= quizData.length) {
      renderQuizResult();
      return;
    }

    var item = quizData[quizIndex];
    var chosen = quizAnswers[quizIndex];
    var isAnswered = typeof chosen === 'number';
    var isCorrect = chosen === item.answer;

    var optsHtml = item.opts.map(function (optText, optIdx) {
      var cls = 'quiz-opt';
      if (isAnswered) {
        if (optIdx === item.answer) cls += ' is-correct';
        else if (optIdx === chosen) cls += ' is-wrong';
      }
      return (
        '<button type="button" class="' + cls + '" data-opt-idx="' + optIdx + '"' + (isAnswered ? ' disabled' : '') + '>' +
          '<span class="quiz-opt__key">' + OPTION_KEYS[optIdx] + '</span>' +
          '<span>' + escapeHtml(optText) + '</span>' +
        '</button>'
      );
    }).join('');

    quizBody.innerHTML =
      '<p class="quiz-question">' + (quizIndex + 1) + '. ' + escapeHtml(item.q) + '</p>' +
      '<div class="quiz-options">' + optsHtml + '</div>' +
      '<div class="quiz-explain' + (isAnswered ? ' is-show' : '') + (isAnswered && !isCorrect ? ' is-wrong' : '') + '" role="status">' +
        (isAnswered
          ? '<strong>' + (isCorrect ? 'Benar! ' : 'Kurang tepat. ') + '</strong>' + escapeHtml(item.explain)
          : '') +
      '</div>' +
      '<div class="quiz-footer">' +
        (isAnswered
          ? '<button type="button" class="btn btn--primary btn--sm" id="nextQuizBtn">' +
            (quizIndex === quizData.length - 1 ? 'Lihat Skor →' : 'Soal Berikutnya →') +
            '</button>'
          : '') +
      '</div>';

    if (!isAnswered) {
      var buttons = quizBody.querySelectorAll('.quiz-opt');
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          quizAnswers[quizIndex] = Number(btn.getAttribute('data-opt-idx'));
          renderQuiz();
        });
      });
    } else {
      document.getElementById('nextQuizBtn').addEventListener('click', function () {
        quizIndex++;
        renderQuiz();
      });
    }
  }

  renderQuiz();
})();
