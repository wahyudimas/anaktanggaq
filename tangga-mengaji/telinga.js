/* Telinga Kiko — penyaring bising untuk mikrofon (dipakai Tangga Mengaji dan Tangga Hafizh).
   Tujuan: hanya suara orang yang dihitung/dinilai; kipas, AC, motor lewat, desis, dan ketukan diabaikan.
   1. Minta peredam bising bawaan browser/HP (noiseSuppression + echoCancellation).
   2. Saring pita suara: buang gemuruh di bawah ±100 Hz dan desis di atas ±7 kHz sebelum direkam/dinilai.
   3. Deteksi suara: ukur tenaga di pita ucapan (150–3800 Hz), bandingkan dengan lantai bising yang
      terus menyesuaikan diri, dan pastikan sebagian besar tenaga memang ada di pita ucapan.
   Semua diolah di perangkat. Tidak ada suara yang dikirim ke mana pun. */
(function () {
  "use strict";
  var KENDALA = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } };
  function saring(ctx, tipe, f, q) { var b = ctx.createBiquadFilter(); b.type = tipe; b.frequency.value = f; b.Q.value = q || 0.707; return b; }

  // buat(ctx, stream, { rekam: true }) -> { baca(now), stream (sudah disaring, untuk MediaRecorder), lepas() }
  function buat(ctx, stream, opsi) {
    opsi = opsi || {};
    var src = ctx.createMediaStreamSource(stream);
    // jalur bersih untuk direkam/dinilai model
    var hp = saring(ctx, "highpass", 100), hp2 = saring(ctx, "highpass", 100), lp = saring(ctx, "lowpass", 7000);
    src.connect(hp); hp.connect(hp2); hp2.connect(lp);
    var tujuan = null;
    if (opsi.rekam && ctx.createMediaStreamDestination) { tujuan = ctx.createMediaStreamDestination(); lp.connect(tujuan); }
    // jalur ukur: pita ucapan saja
    var bp1 = saring(ctx, "highpass", 150), bp2 = saring(ctx, "lowpass", 3800), an = ctx.createAnalyser(), anSemua = ctx.createAnalyser();
    an.fftSize = anSemua.fftSize = 1024;
    lp.connect(bp1); bp1.connect(bp2); bp2.connect(an);
    src.connect(anSemua);
    var buf = new Float32Array(an.fftSize), buf2 = new Float32Array(an.fftSize);
    var t0 = 0, lantai = 0, n0 = 0, sum0 = 0, nyala = 0;
    function rms(a, b) { a.getFloatTimeDomainData(b); var s = 0; for (var i = 0; i < b.length; i++) s += b[i] * b[i]; return Math.sqrt(s / b.length); }
    return {
      stream: tujuan ? tujuan.stream : stream,
      // dipanggil tiap bingkai; hasil: { level 0..1, bersuara }
      baca: function (now) {
        if (!t0) t0 = now;
        var r = rms(an, buf), semua = rms(anSemua, buf2);
        if (now - t0 < 300) { sum0 += r; n0++; lantai = Math.min(0.03, sum0 / n0); return { level: Math.min(1, r / 0.1), bersuara: false }; }
        // lantai bising: cepat turun saat hening, pelan naik saat bising menetap (±6 detik)
        if (r < lantai) lantai += (r - lantai) * 0.3; else lantai += (r - lantai) * 0.003;
        lantai = Math.min(lantai, 0.06);
        var ambang = Math.max(0.012, lantai * 2.6);
        // sebagian besar tenaga harus di pita ucapan (gemuruh/desis murni ditolak)
        var diPita = semua < 1e-5 || r / semua > 0.45;
        // histeresis: mulai di ambang penuh, bertahan sampai 70% ambang
        var kini = diPita && r > (nyala ? ambang * 0.7 : ambang);
        nyala = kini ? 1 : 0;
        return { level: Math.min(1, Math.max(0, r - lantai) / 0.1), bersuara: kini };
      },
      lepas: function () { try { src.disconnect(); lp.disconnect(); bp2.disconnect(); } catch (e) {} }
    };
  }
  window.TELINGA = { KENDALA: KENDALA, buat: buat };
})();
