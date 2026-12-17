/* Tangga Hafizh — program hafalan Juz 'Amma untuk anak, di dalam Tangga Mengaji.
   Metode (gabungan yang dipakai banyak rumah tahfizh):
   1. Talaqqi / sima'  : dengar bacaan guru (murattal Syaikh Al-Husary) berulang kali.
   2. Talqin + tikrar  : tirukan per ayat, diulang 3 kali sampai lancar.
   3. Rabth (sambung)  : baca ayat-ayat potongan itu bersambung.
   4. Tasmi' (setor)   : baca tanpa melihat; tulisan disembunyikan, ada bantuan kata pertama.
   5. Muraja'ah        : sabaq (hafalan baru) + ulangan terjadwal yang makin jarang
                         (1, 2, 4, 7, 15, 30 hari), seperti sabqi & manzil di pondok.
   Penilaian di perangkat: Kiko mengecek anak bersuara sepanjang ayat (bukan ketepatan kata).
   Tidak ada rekaman yang disimpan atau dikirim: mikrofon hanya diukur kerasnya.
   Data: localStorage "atq-hafizh-v1". */
(function () {
  "use strict";
  var H = window.HAFIZH_ISI;
  var app = document.getElementById("app");
  var KEY = "atq-hafizh-v1";
  var test = /[?&]test=1/.test(location.search);
  var AUDIO = "https://everyayah.com/data/Husary_128kbps/";
  var JEDA = [1, 2, 4, 7, 15, 30]; // hari sampai muraja'ah berikutnya, menurut level (1..6)
  var MAKS_ULANG = 3;              // muraja'ah per hari paling banyak
  var TUNGGU = test ? 4000 : 9000; // berhenti menunggu bila anak diam selama ini
  var DIAM = 1500;                 // anak dianggap selesai membaca setelah diam selama ini

  // ---------- data ----------
  function muat() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {} return { v: 1, p: {}, panduan: false, efek: true, hari: {} }; }
  var S = muat();
  function simpan() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function tgl(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function tambahHari(n) { var d = new Date(); d.setDate(d.getDate() + n); return tgl(d); }
  function tglIndo(s) { if (!s) return "–"; var b = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]; var p = s.split("-"); return +p[2] + " " + b[+p[1] - 1]; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }

  // semua potongan, urut dari Al-Fatihah, An-Nas, Al-Falaq, ... An-Naba'
  var POTONG = [];
  H.surat.forEach(function (s, si) {
    s.potong.forEach(function (p, k) { POTONG.push({ id: s.no + ":" + k, s: s, si: si, k: k, dari: p[0], sampai: p[1] }); });
  });
  function potongId(id) { return POTONG.filter(function (p) { return p.id === id; })[0]; }
  function st(p) { return S.p[p.id]; }
  function label(p) { return p.s.nama + " " + (p.dari === p.sampai ? "ayat " + p.dari : p.dari + "–" + p.sampai); }
  function warnaSurat(si) { var W = ["#FF8A3D", "#F25CA2", "#9B6BF2", "#3F8CF5", "#1FB0C8", "#2FB57C", "#7CC23A", "#F5B700"]; return W[si % W.length]; }
  function statusSurat(s) {
    var ps = POTONG.filter(function (p) { return p.s === s; });
    var hafal = ps.filter(function (p) { return st(p); }).length;
    var lancar = ps.filter(function (p) { return st(p) && st(p).lv >= 3; }).length;
    return { n: ps.length, hafal: hafal, lancar: lancar, selesai: hafal === ps.length, mutqin: lancar === ps.length };
  }
  function suratHafal() { return H.surat.filter(function (s) { return statusSurat(s).selesai; }).length; }
  function potongBaru() { var n = null; POTONG.some(function (p) { if (!st(p)) { n = p; return true; } }); return n; }
  function jatuhTempo() {
    var hari = tgl();
    return POTONG.filter(function (p) { return st(p) && st(p).next <= hari; })
      .sort(function (a, b) { return st(a).next < st(b).next ? -1 : st(a).next > st(b).next ? 1 : st(a).lv - st(b).lv; });
  }
  function rencana() {
    var hari = tgl(), h = S.hari[hari] || {};
    var ulang = jatuhTempo().slice(0, Math.max(0, MAKS_ULANG - (h.ulang || 0)));
    var baru = potongBaru();
    return { ulang: ulang, baru: (h.baru || 0) >= 1 ? null : baru, sudahBaru: h.baru || 0, berikut: baru };
  }

  // ---------- suara ----------
  var actx = null;
  function audioCtx() { var C = window.AudioContext || window.webkitAudioContext; if (!actx && C) actx = new C(); if (actx && actx.state === "suspended") actx.resume(); return actx; }
  function nada(fs, dur, tipe, vol) {
    if (!S.efek || test) return; var c = audioCtx(); if (!c) return;
    fs.forEach(function (f, i) {
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * dur * 0.6;
      o.type = tipe; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  function bunyiBenar() { nada([523, 659, 784], 0.2, "triangle", 0.13); }
  function bunyiLulus() { nada([523, 659, 784, 1047, 1319, 1568], 0.25, "triangle", 0.15); }
  function konfeti(n) {
    if (test) return;
    var box = el('<div class="konfeti" aria-hidden="true"></div>'), W = ["#FF5A5F", "#FFC94A", "#2FB57C", "#3FA9F5", "#9B6BF2", "#F25CA2"];
    for (var i = 0; i < n; i++) { var c = document.createElement("i"); c.style.left = Math.random() * 100 + "%"; c.style.background = W[i % W.length]; c.style.setProperty("--x", (Math.random() * 160 - 80) + "px"); c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg"); c.style.animationDelay = Math.random() * 0.4 + "s"; box.appendChild(c); }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2400);
  }

  // murattal per ayat. Lama bacaan dipakai sebagai patokan panjang bacaan anak.
  var lamaAyat = {};
  function kunci(s, a) { return ("00" + s).slice(-3) + ("00" + a).slice(-3); }
  function kiraLama(s, a) { return Math.max(1.6, H.surat.filter(function (x) { return x.no === s; })[0].ayat[a - 1][0].split(/\s+/).length * 0.75); }
  var putaran = null;
  function putar(s, a) {
    return new Promise(function (ok) {
      var k = kunci(s, a), selesai = false;
      var akhir = function () { if (selesai) return; selesai = true; putaran = null; ok(); };
      if (test || !window.Audio) { lamaAyat[k] = lamaAyat[k] || kiraLama(s, a); setTimeout(akhir, 120); return; }
      var au = new Audio(AUDIO + k + ".mp3");
      putaran = au;
      au.onloadedmetadata = function () { if (isFinite(au.duration)) lamaAyat[k] = au.duration; };
      au.onended = akhir;
      au.onerror = function () { lamaAyat[k] = lamaAyat[k] || kiraLama(s, a); akhir(); };
      var p = au.play(); if (p && p.catch) p.catch(function () { lamaAyat[k] = lamaAyat[k] || kiraLama(s, a); akhir(); });
      setTimeout(akhir, 60000);
    });
  }
  function hentikanPutar() { if (putaran) { try { putaran.pause(); } catch (e) {} if (putaran.onended) putaran.onended(); } }
  function patokan(s, a) { return lamaAyat[kunci(s, a)] || kiraLama(s, a); }

  // ---------- mikrofon (hanya mengukur kerasnya suara, tidak merekam) ----------
  var mic = { stream: null, ditolak: false };
  function siapkanMic() {
    audioCtx();
    if (mic.stream) return Promise.resolve(true);
    if (mic.ditolak || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(false);
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true } })
      .then(function (s) { mic.stream = s; return true; })
      .catch(function () { mic.ditolak = true; return false; });
  }
  function matikanMic() { if (mic.stream) { mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; } }
  var rek = null;
  function dengarkan(batasDetik, onLevel) {
    return new Promise(function (ok) {
      var ctx = audioCtx(), src = ctx.createMediaStreamSource(mic.stream), an = ctx.createAnalyser();
      an.fftSize = 1024; src.connect(an);
      var buf = new Float32Array(an.fftSize), r = rek = { batal: false };
      var t0 = performance.now(), last = t0, lantai = 0.004, nL = 0, ada = false, akhir = 0, lama = 0;
      (function langkah() {
        var now = performance.now(), dt = now - last; last = now;
        an.getFloatTimeDomainData(buf);
        var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length);
        if (now - t0 < 300) lantai = (lantai * nL + rms) / (++nL);
        var bunyi = now - t0 >= 300 && rms > Math.max(0.012, Math.min(lantai, 0.012) * 3.2);
        if (onLevel) onLevel(Math.min(1, rms / 0.1), bunyi);
        if (bunyi) { ada = true; lama += dt; akhir = now; }
        var stop = r.batal || (ada && now - akhir > DIAM) || (!ada && now - t0 > TUNGGU) || now - t0 > batasDetik * 1000;
        if (!stop) { requestAnimationFrame(langkah); return; }
        src.disconnect(); if (rek === r) rek = null; if (onLevel) onLevel(0, false);
        ok({ batal: r.batal, ada: ada && lama > 150, lama: lama / 1000 });
      })();
    });
  }
  function berhentiDengar() { if (rek) rek.batal = true; }

  // ---------- layar ----------
  var ikon = {
    mic: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z"/></svg>',
    jeda: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'
  };
  var LANGIT = '<div class="langit-malam" aria-hidden="true"><i class="bulan"></i>' +
    [[8, 18], [22, 8], [35, 30], [48, 12], [62, 26], [75, 9], [88, 22], [15, 40], [55, 42]].map(function (b, i) {
      return '<i class="kerlip" style="left:' + b[0] + '%;top:' + b[1] + '%;animation-delay:' + (i * 0.37).toFixed(2) + 's"></i>';
    }).join("") + '</div>';

  function beranda() {
    hentikanSesi();
    var r = rencana(), nHafal = suratHafal();
    var adaRencana = r.ulang.length || r.baru;
    var h = '<div class="beranda hafizh">' +
      '<header class="atas"><a class="ik" href="./" aria-label="Kembali ke Tangga Mengaji">←</a><div class="logo">Tangga <b>Hafizh</b></div>' +
      '<div class="atas-k"><span class="pill-bintang" title="Surat yang sudah hafal">📖 ' + nHafal + '</span>' +
      (window.SAHABAT ? '<button class="ik" data-a="kebun" aria-label="Kebun Sahabat">🦕</button>' : '') +
      '<button class="ik" data-a="panduan" aria-label="Cara pakai">?</button></div></header>' +
      '<section class="sambut malam">' + LANGIT +
      '<div class="sambut-isi"><p class="salam">Setoran hafalan hari ini</p>' +
      (adaRencana ? '<ul class="rencana">' +
        r.ulang.map(function (p) { return '<li><span class="tag ulang">🔁 Ulang</span> ' + esc(label(p)) + '</li>'; }).join("") +
        (r.baru ? '<li><span class="tag baru">✨ Baru</span> ' + esc(label(r.baru)) + '</li>' : '') + '</ul>' +
        '<button class="btn besar" data-a="mulai">▶ Mulai setoran</button>'
        : '<h1>' + (r.berikut ? "Setoran hari ini selesai! 🎉" : "Juz 'Amma khatam! 🏆") + '</h1>' +
          (r.berikut ? '<p class="sub">Besok Kiko siapkan ayat berikutnya. Mau tambah sekarang?</p><button class="btn" data-a="tambah">✨ Tambah ' + esc(label(r.berikut)) + '</button>' : '')) +
      '</div><img class="kiko-sambut" src="../images/kiko/kiko-wave.webp" alt="Kiko melambai"></section>' +
      (window.SAHABAT ? window.SAHABAT.kartuBeranda() : '') +
      '<div class="langkah-info"><b>5 langkah Kiko:</b> <span>👂 Dengar</span><span>🗣️ Tirukan 3×</span><span>🔗 Sambung</span><span>🙈 Tanpa lihat</span><span>🔁 Ulang terjadwal</span></div>' +
      '<p class="catatan">Juz \'Amma, mulai dari Al-Fatihah lalu An-Nas mundur ke An-Naba\'. Latihan pendamping, bukan pengganti guru tahfizh.</p>' +
      '<h2 class="judul-daftar">Tangga surat</h2><ol class="daftar-surat">';
    H.surat.forEach(function (s, si) {
      var t = statusSurat(s);
      var berikutnya = r.berikut && r.berikut.s === s;
      h += '<li><button class="surat' + (t.selesai ? " hafal" : "") + (t.mutqin ? " mutqin" : "") + (berikutnya ? " kini" : "") + '" data-s="' + s.no + '" style="--c:' + warnaSurat(si) + '">' +
        '<span class="no">' + (t.mutqin ? "👑" : t.selesai ? "✓" : si + 1) + '</span>' +
        '<span class="nm"><b>' + esc(s.nama) + '</b><small>' + esc(s.arti) + ' · ' + s.ayat.length + ' ayat</small>' +
        '<span class="meter-s"><i style="width:' + Math.round(t.hafal / t.n * 100) + '%"></i></span></span>' +
        '<span class="ar nm-ar" lang="ar">' + esc(s.ar) + '</span></button></li>';
    });
    h += '</ol><p class="sumber small">Teks Al-Qur\'an: Tanzil Uthmani (tanzil.net). Terjemah: quran-json (CC BY-SA 4.0). Murattal: Syaikh Mahmud Khalil Al-Husary (everyayah.com). Suara si kecil tidak direkam dan tidak dikirim ke mana pun.</p></div>';
    app.innerHTML = h;
    var q = function (x) { return app.querySelector(x); };
    if (q('[data-a="mulai"]')) q('[data-a="mulai"]').onclick = function () { jalankan(antrianHariIni()); };
    if (q('[data-a="tambah"]')) q('[data-a="tambah"]').onclick = function () { jalankan([{ p: r.berikut, jenis: "baru" }]); };
    q('[data-a="panduan"]').onclick = function () { panduan(); };
    app.querySelectorAll('[data-a="kebun"]').forEach(function (b) { b.onclick = function () { window.SAHABAT.kebun(beranda); }; });
    app.querySelectorAll("[data-s]").forEach(function (b) { b.onclick = function () { lembarSurat(+b.getAttribute("data-s")); }; });
    window.scrollTo(0, 0);
    if (!S.panduan) panduan();
  }
  function antrianHariIni() {
    var r = rencana(), a = r.ulang.map(function (p) { return { p: p, jenis: "ulang" }; });
    if (r.baru) a.push({ p: r.baru, jenis: "baru" });
    return a;
  }

  function lembarSurat(no) {
    var s = H.surat.filter(function (x) { return x.no === no; })[0];
    var ps = POTONG.filter(function (p) { return p.s === s; });
    var m = el('<div class="modal" role="dialog" aria-modal="true"><div class="isi lembar">' +
      '<button class="tutup-m" aria-label="Tutup">✕</button>' +
      '<h2>' + esc(s.nama) + ' <span class="ar" lang="ar">' + esc(s.ar) + '</span></h2><p class="small">' + esc(s.arti) + ' · ' + s.ayat.length + ' ayat · ' + ps.length + ' bagian</p>' +
      '<ul class="bagian">' + ps.map(function (p) {
        var x = st(p);
        return '<li><span><b>Ayat ' + (p.dari === p.sampai ? p.dari : p.dari + "–" + p.sampai) + '</b><small>' +
          (x ? "Level " + x.lv + " · ulang " + tglIndo(x.next) : "Belum dihafal") + '</small></span>' +
          '<button class="btn kecil' + (x ? "" : " hijau") + '" data-id="' + p.id + '" data-j="' + (x ? "ulang" : "baru") + '">' + (x ? "🔁 Ulang" : "✨ Hafal") + '</button></li>';
      }).join("") + '</ul></div></div>');
    m.querySelector(".tutup-m").onclick = function () { m.remove(); };
    m.onclick = function (e) { if (e.target === m) m.remove(); };
    m.querySelectorAll("[data-id]").forEach(function (b) {
      b.onclick = function () { m.remove(); jalankan([{ p: potongId(b.getAttribute("data-id")), jenis: b.getAttribute("data-j") }]); };
    });
    document.body.appendChild(m);
  }

  function panduan(lalu) {
    var m = el('<div class="modal" role="dialog" aria-modal="true"><div class="isi">' +
      '<img src="../lembar-kiko/img/kiko.webp" alt="" class="modal-kiko">' +
      '<h2>Cara menghafal bersama Kiko</h2><ol>' +
      '<li><b>Dengar</b> bacaan Syaikh Al-Husary beberapa kali sambil melihat ayatnya.</li>' +
      '<li><b>Tirukan</b> tiap ayat 3 kali. Kiko langsung mendengarkan, tidak perlu tekan tombol.</li>' +
      '<li><b>Sambung</b> ayat-ayatnya jadi satu bacaan.</li>' +
      '<li><b>Tanpa lihat:</b> tulisan disembunyikan. Kalau lupa, Kiko kasih bantuan kata pertama.</li>' +
      '<li><b>Ulang terjadwal:</b> hafalan lama diulang besok, lusa, lalu makin jarang supaya tidak lupa.</li></ol>' +
      '<p class="small">Cukup 10 menit sehari dengan 1 hafalan baru. Kiko hanya mengecek si kecil bersuara sepanjang ayat, belum bisa memastikan setiap kata benar, jadi mohon disimak dan dibantu. Hafalan tetap disetorkan ke guru tahfizh.</p>' +
      '<label class="cek"><input type="checkbox"' + (S.efek ? " checked" : "") + '> Efek suara</label>' +
      '<button class="btn besar">Bismillah, mulai</button></div></div>');
    m.querySelector("input").onchange = function (e) { S.efek = e.target.checked; simpan(); };
    m.querySelector(".btn").onclick = function () { m.remove(); S.panduan = true; simpan(); if (lalu) lalu(); };
    document.body.appendChild(m);
  }

  // ---------- sesi ----------
  var SESI = null;
  function hentikanSesi() {
    if (SESI) { SESI.token++; SESI = null; }
    berhentiDengar(); hentikanPutar(); matikanMic();
  }
  var LANGKAH = [["dengar", "👂", "Dengar"], ["tiru", "🗣️", "Tirukan"], ["sambung", "🔗", "Sambung"], ["tutup", "🙈", "Tanpa lihat"]];

  function jalankan(antrian) {
    if (!antrian.length) return beranda();
    siapkanMic().then(function (ok) {
      SESI = { antrian: antrian, idx: 0, token: 0, manual: !ok, nJeda: 0 };
      mulaiPotong();
    });
  }

  function mulaiPotong() {
    var s = SESI, it = s.antrian[s.idx], p = it.p;
    s.p = p; s.jenis = it.jenis; s.bantuan = 0; s.token++;
    s.langkah = it.jenis === "baru" ? ["dengar", "tiru", "sambung", "tutup"] : ["tutup"];
    s.ayat = []; for (var a = p.dari; a <= p.sampai; a++) s.ayat.push(a);
    var si = p.si, c = warnaSurat(si);
    var tampilBasmalah = p.dari === 1 && p.s.no !== 1;
    app.innerHTML = '<div class="sesi hafizh-sesi" style="--w:' + c + '">' +
      '<div class="bar"><button class="x" aria-label="Keluar">✕</button>' +
      '<div class="langkah-pil">' + s.langkah.map(function (l) { var L = LANGKAH.filter(function (x) { return x[0] === l; })[0]; return '<span data-l="' + l + '">' + L[1] + '<small>' + L[2] + '</small></span>'; }).join("") + '</div>' +
      '<span class="no-t">' + (s.antrian.length > 1 ? (s.idx + 1) + "/" + s.antrian.length : "") + '</span></div>' +
      '<div class="panggung">' +
      '<div class="mushaf"><span class="pita">' + (it.jenis === "ulang" ? "🔁 Muraja'ah · " : "✨ Hafalan baru · ") + esc(label(p)) + '</span>' +
      (tampilBasmalah ? '<p class="basmalah ar" lang="ar">' + esc(H.basmalah) + '</p>' : '') +
      s.ayat.map(function (a) {
        var t = p.s.ayat[a - 1][0];
        return '<p class="ayat ar" lang="ar" data-a="' + a + '">' + t.split(/\s+/).map(function (w, k) { return '<span class="kt' + (k === 0 ? " k1" : "") + '">' + esc(w) + '</span>'; }).join(" ") +
          ' <span class="nomor">' + angkaArab(a) + '</span></p>';
      }).join("") + '</div>' +
      '<div class="kiko-baris"><img class="kiko-s" src="../lembar-kiko/img/kiko.webp" alt="Kiko">' +
      '<div class="gelembung"><p class="kata" aria-live="polite">Siap-siap…</p><div class="ulangan" aria-hidden="true"></div><div class="gelombang" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div></div>' +
      '<div class="aksi">' +
      '<button class="bulat" data-a="contoh" aria-label="Dengar ayat ini lagi">🔊</button>' +
      '<button class="mic" data-a="mic" aria-label="Jeda atau lanjut">' + ikon.mic + '</button>' +
      '<button class="bulat" data-a="bantu" aria-label="Bantuan">💡</button></div>' +
      '<details class="pendamping"' + (s.manual ? " open" : "") + '><summary>Untuk Bunda / Ayah</summary>' +
      '<p class="arti-aktif small"></p>' +
      '<p class="small">' + (s.manual ? 'Mikrofon tidak bisa dipakai, jadi Bunda/Ayah yang menyimak dan menekan tombol di bawah.' :
        'Kiko mendengarkan otomatis dan mengecek si kecil bersuara kira-kira sepanjang ayat. Ketepatan kata belum dicek, jadi mohon disimak. Suara tidak direkam.') + '</p>' +
      '<div class="nilai-ortu"><button class="btn kecil" data-a="ulang">↺ Belum pas</button><button class="btn kecil hijau" data-a="tandai">✓ Sudah pas</button></div>' +
      '</details></div></div>';
    var q = function (x) { return app.querySelector(x); };
    s.el = { kata: q(".kata"), gel: q(".gelembung"), bars: app.querySelectorAll(".gelombang i"), mic: q(".mic"), kiko: q(".kiko-s"), ulangan: q(".ulangan"), arti: q(".arti-aktif") };
    q(".x").onclick = beranda;
    q('[data-a="contoh"]').onclick = function () { if (s.aktif) { s.mintaContoh = true; berhentiDengar(); if (s.tunggu) s.tunggu(); } };
    q('[data-a="bantu"]').onclick = function () { if (s.aktif) { s.mintaBantu = true; berhentiDengar(); if (s.tunggu) s.tunggu(); } };
    s.el.mic.onclick = function () {
      if (s.manual) return;
      if (s.jeda) { s.jeda = false; var f = s.lanjut; s.lanjut = null; if (f) f(); }
      else { s.jeda = true; s.nJeda = (s.nJeda || 0) + 1; berhentiDengar(); hentikanPutar(); status("jeda", "Kiko istirahat sebentar. Ketuk 🎤 kalau sudah siap."); }
    };
    q('[data-a="tandai"]').onclick = function () { s.putusan = "ok"; berhentiDengar(); hentikanPutar(); if (s.tunggu) s.tunggu(); };
    q('[data-a="ulang"]').onclick = function () { s.putusan = "ulang"; berhentiDengar(); hentikanPutar(); if (s.tunggu) s.tunggu(); };
    var tk = s.token;
    jalanLangkah(0, tk);
  }
  function angkaArab(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  function status(mode, teks) {
    var s = SESI; if (!s || !s.el) return;
    s.el.gel.className = "gelembung " + mode;
    if (teks != null) s.el.kata.textContent = teks;
    s.el.mic.classList.toggle("on", mode === "dengar");
    s.el.mic.innerHTML = mode === "dengar" ? ikon.jeda : ikon.mic;
  }
  function tandaLangkah(l) {
    app.querySelectorAll(".langkah-pil span").forEach(function (x) {
      var i = SESI.langkah.indexOf(x.getAttribute("data-l")), j = SESI.langkah.indexOf(l);
      x.className = i < j ? "sudah" : i === j ? "kini" : "";
    });
  }
  // cara tampil ayat: "lihat" | "samar" | "tutup" | "petunjuk" (kata pertama saja)
  function tampilAyat(a, cara, aktif) {
    var x = app.querySelector('.ayat[data-a="' + a + '"]'); if (!x) return;
    x.className = "ayat ar " + cara + (aktif ? " aktif" : "");
    if (aktif) {
      var s = SESI; s.el.arti.textContent = "Arti ayat " + a + ": " + s.p.s.ayat[a - 1][1];
      if (x.scrollIntoView && !test) x.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }
  function semuaAyat(cara) { SESI.ayat.forEach(function (a) { tampilAyat(a, cara, false); }); }
  function titik(n, isi) { SESI.el.ulangan.innerHTML = n ? Array.apply(null, Array(n)).map(function (_, k) { return '<i class="' + (k < isi ? "isi" : "") + '"></i>'; }).join("") : ""; }

  // jeda yang bisa dibatalkan bila sesi ganti
  function tunggu(ms, tk) { return new Promise(function (ok) { setTimeout(function () { if (SESI && SESI.token === tk) ok(); }, test ? Math.min(ms, 60) : ms); }); }
  function bolehLanjut(tk) {
    var s = SESI; if (!s || s.token !== tk) return new Promise(function () {});
    if (!s.jeda) return Promise.resolve();
    return new Promise(function (ok) { s.lanjut = ok; });
  }
  function putarAyat(a, tk, teks) {
    var s = SESI, j0;
    return bolehLanjut(tk).then(function () { j0 = s.nJeda; status("contoh", teks || "Dengarkan…"); return putar(s.p.s.no, a); })
      .then(function () { return bolehLanjut(tk); })
      .then(function () { if (s.nJeda !== j0) return putarAyat(a, tk, teks); }); // terpotong jeda: putar ulang
  }

  // Anak membaca satu ayat. Hasil: "ok" | "kurang" | "diam" | "contoh" | "bantu"
  function bacaAyat(a, tk, teks) {
    var s = SESI;
    return bolehLanjut(tk).then(function () {
      s.aktif = true; s.mintaContoh = s.mintaBantu = false; s.putusan = null;
      if (s.manual) {
        status("jeda", teks + " Bunda/Ayah menyimak.");
        return new Promise(function (ok) { s.tunggu = function () { s.tunggu = null; ok(s.putusan === "ok" ? "ok" : s.mintaContoh ? "contoh" : s.mintaBantu ? "bantu" : "kurang"); }; });
      }
      status("dengar", teks);
      var ref = patokan(s.p.s.no, a);
      return new Promise(function dengar(ok) {
        s.tunggu = null;
        status("dengar", teks);
        dengarkan(ref * 3 + 8, function (v, aktif) {
          if (!SESI || SESI.token !== tk) return;
          var now = performance.now();
          for (var k = 0; k < s.el.bars.length; k++) s.el.bars[k].style.transform = "scaleY(" + (0.25 + v * (0.55 + 0.45 * Math.abs(Math.sin(k * 1.7 + now / 90)))) + ")";
          s.el.gel.classList.toggle("bunyi", aktif);
        }).then(function (h) {
          if (s.putusan) return ok(s.putusan === "ok" ? "ok" : "kurang");
          if (s.mintaContoh) return ok("contoh");
          if (s.mintaBantu) return ok("bantu");
          if (h.batal) { // dijeda: dengarkan lagi setelah dilanjutkan
            if (SESI && SESI.token === tk) bolehLanjut(tk).then(function () { dengar(ok); });
            return;
          }
          if (!h.ada) return ok("diam");
          ok(h.lama >= Math.max(0.5, ref * 0.2) ? "ok" : "kurang"); // murattal Al-Husary lambat; anak biasanya jauh lebih cepat
        });
      });
    }).then(function (r) { s.aktif = false; return bolehLanjut(tk).then(function () { return r; }); });
  }
  function pujian() { var P = ["MasyaAllah, bagus!", "Lancar sekali!", "Hebat!", "Barakallah!", "Mantap!"]; return P[Math.floor(Math.random() * P.length)]; }
  function hore(tk, teks) {
    var s = SESI; status("benar", teks || pujian()); bunyiBenar();
    s.el.kiko.classList.remove("lompat"); void s.el.kiko.offsetWidth; s.el.kiko.classList.add("lompat");
    return tunggu(900, tk);
  }

  function jalanLangkah(i, tk) {
    var s = SESI; if (!s || s.token !== tk) return;
    if (i >= s.langkah.length) return selesaiPotong();
    var l = s.langkah[i]; tandaLangkah(l); titik(0);
    var f = { dengar: langkahDengar, tiru: langkahTiru, sambung: langkahSambung, tutup: langkahTutup }[l];
    f(tk).then(function () { if (SESI && SESI.token === tk) jalanLangkah(i + 1, tk); });
  }
  function urut(list, fn) { return list.reduce(function (pr, x, k) { return pr.then(function () { return fn(x, k); }); }, Promise.resolve()); }

  // 1. Dengar: tiap ayat 2×, lalu satu potongan utuh
  function langkahDengar(tk) {
    var s = SESI; semuaAyat("lihat");
    return urut(s.ayat, function (a) {
      tampilAyat(a, "lihat", true);
      return putarAyat(a, tk, "Dengarkan sambil lihat ayatnya…").then(function () { return putarAyat(a, tk, "Sekali lagi, dengarkan baik-baik…"); })
        .then(function () { tampilAyat(a, "lihat", false); });
    }).then(function () {
      return urut(s.ayat, function (a) { tampilAyat(a, "lihat", true); return putarAyat(a, tk, "Sekarang semuanya bersambung…").then(function () { tampilAyat(a, "lihat", false); }); });
    });
  }
  // 2. Tirukan tiap ayat 3× (ke-3 dengan tulisan samar)
  function langkahTiru(tk) {
    var s = SESI;
    return urut(s.ayat, function (a) {
      var benar = 0, coba = 0;
      var ulang = function (perluContoh) {
        tampilAyat(a, benar >= 2 ? "samar" : "lihat", true); titik(3, benar);
        var pr = perluContoh ? putarAyat(a, tk, "Dengarkan, lalu tirukan…") : Promise.resolve();
        return pr.then(function () { return bacaAyat(a, tk, benar === 0 ? "Giliranmu! Tirukan ayat ini." : benar === 1 ? "Bagus! Baca sekali lagi (2 dari 3)." : "Terakhir, tulisannya disamarkan (3 dari 3)."); })
          .then(function (r) {
            coba++;
            if (r === "ok") { benar++; titik(3, benar); return hore(tk).then(function () { return benar < 3 ? ulang(false) : null; }); }
            if (r === "contoh" || r === "bantu") return ulang(true);
            if (coba >= 7) { s.bantuan++; return null; } // jangan sampai anak terjebak
            status("coba", r === "diam" ? "Kiko belum dengar. Yuk baca lebih keras!" : "Bacanya sampai ujung ayat, ya!");
            return tunggu(1300, tk).then(function () { return ulang(true); });
          });
      };
      return ulang(true).then(function () { tampilAyat(a, "lihat", false); titik(0); });
    });
  }
  // 3. Sambung: baca semua ayat berurutan sambil melihat
  function langkahSambung(tk) {
    var s = SESI; semuaAyat("lihat");
    if (s.ayat.length < 2) return Promise.resolve();
    return tunggu(300, tk).then(function () {
      return urut(s.ayat, function (a, k) {
        var coba = 0;
        var satu = function () {
          tampilAyat(a, "lihat", true);
          return bacaAyat(a, tk, k === 0 ? "Sekarang sambung semuanya. Mulai dari ayat " + a + "." : "Lanjut ayat " + a + "…").then(function (r) {
            if (r === "ok") { tampilAyat(a, "lihat", false); return; }
            if (++coba >= 3) { s.bantuan++; tampilAyat(a, "lihat", false); return; }
            return putarAyat(a, tk, "Dengarkan dulu, lalu baca lagi…").then(satu);
          });
        };
        return satu();
      });
    }).then(function () { return hore(tk, "Sudah bersambung, hebat!"); });
  }
  // 4. Tanpa lihat (tasmi'): tulisan disembunyikan, bantuan bertahap
  function langkahTutup(tk) {
    var s = SESI; semuaAyat("tutup");
    return tunggu(300, tk).then(function () {
      return urut(s.ayat, function (a, k) {
        var tahap = 0; // 0 = tertutup, 1 = kata pertama, 2 = dengar contoh
        var satu = function () {
          tampilAyat(a, tahap >= 1 ? "petunjuk" : "tutup", true);
          var teks = tahap === 0 ? (k === 0 ? "Sekarang tanpa lihat! Baca ayat " + a + " dari hafalanmu." : "Lanjut ayat " + a + "…") : "Ini kata pertamanya. Ayo lanjutkan!";
          return bacaAyat(a, tk, teks).then(function (r) {
            if (r === "ok") { tampilAyat(a, "lihat", false); return k === s.ayat.length - 1 ? null : tunggu(250, tk); }
            if (r === "contoh") { s.bantuan++; tahap = 2; return putarAyat(a, tk, "Dengarkan ayatnya…").then(satu); }
            tahap++; s.bantuan++;
            if (tahap === 1) return satu();
            if (tahap === 2) return putarAyat(a, tk, "Dengarkan dulu, lalu ulangi, ya…").then(satu);
            tampilAyat(a, "lihat", false); return null; // sudah dibantu penuh, lanjut
          });
        };
        return satu();
      });
    });
  }

  function selesaiPotong() {
    var s = SESI, p = s.p, x = S.p[p.id], hari = tgl();
    var bintang = s.bantuan === 0 ? 3 : s.bantuan <= Math.ceil(s.ayat.length / 2) ? 2 : 1;
    var lvLama = x ? x.lv : 0, lv;
    if (s.jenis === "baru" && !x) lv = 1;
    else lv = bintang === 3 ? Math.min(6, lvLama + 1) : bintang === 2 ? Math.max(1, lvLama) : Math.max(1, lvLama - 1);
    S.p[p.id] = { lv: lv, tgl: hari, next: tambahHari(bintang === 1 ? 1 : JEDA[lv - 1]), n: ((x && x.n) || 0) + 1, b: bintang };
    var hh = S.hari[hari] || (S.hari[hari] = {});
    if (s.jenis === "baru") hh.baru = (hh.baru || 0) + 1; else hh.ulang = (hh.ulang || 0) + 1;
    S.selesai = H.surat.filter(function (x) { return statusSurat(x).selesai; }).map(function (x) { return x.no; }); // dibaca Kebun Sahabat
    // simpan hanya 14 hari terakhir
    Object.keys(S.hari).sort().slice(0, -14).forEach(function (k) { delete S.hari[k]; });
    simpan();
    var suratTamat = s.jenis === "baru" && statusSurat(p.s).selesai && p.k === p.s.potong.length - 1;
    var ada = s.idx + 1 < s.antrian.length;
    var c = warnaSurat(p.si);
    bunyiLulus(); konfeti(suratTamat ? 90 : 50);
    berhentiDengar(); hentikanPutar();
    if (!ada) matikanMic();
    s.token++;
    app.innerHTML = '<div class="selesai hafizh-selesai" style="--w:' + c + '">' + LANGIT +
      '<div class="selesai-isi"><img class="kiko-podium" src="../lembar-kiko/img/kiko-jalan.webp" alt="Kiko">' +
      '<h1>' + (suratTamat ? "Surat " + esc(p.s.nama) + " hafal!" : s.jenis === "baru" ? "Hafalan baru masuk!" : "Muraja'ah selesai!") + '</h1>' +
      '<div class="bintang-besar" aria-label="' + bintang + ' bintang">' + [1, 2, 3].map(function (k) { return '<span class="' + (k <= bintang ? "nyala" : "") + '" style="animation-delay:' + (k * 0.25) + 's">★</span>'; }).join("") + '</div>' +
      '<p class="hasil">' + esc(label(p)) + '</p>' +
      '<p class="small">' + (s.bantuan ? "Dibantu " + s.bantuan + " kali. " : "Tanpa bantuan, masyaAllah! ") + 'Diulang lagi ' + (S.p[p.id].next === tambahHari(1) ? "besok" : tglIndo(S.p[p.id].next)) + '.</p>' +
      '<div class="tombol">' + (ada ? '<button class="btn besar" data-a="lanjut">Lanjut ' + (s.idx + 2) + '/' + s.antrian.length + ' ▶</button>' : '') +
      '<button class="btn' + (ada ? '' : ' besar') + '" data-a="home">📖 Tangga Hafizh</button>' +
      (window.SAHABAT ? '<button class="btn" data-a="kebun">🦕 Kebun Sahabat</button>' : '') + '</div></div></div>';
    var lanjut = app.querySelector('[data-a="lanjut"]');
    if (lanjut) lanjut.onclick = function () { s.idx++; SESI = s; mulaiPotong(); };
    app.querySelector('[data-a="home"]').onclick = beranda;
    var kb = app.querySelector('[data-a="kebun"]'); if (kb) kb.onclick = function () { hentikanSesi(); window.SAHABAT.kebun(beranda); };
    window.scrollTo(0, 0);
    if (window.SAHABAT && !ada) window.SAHABAT.setelahSetoran();
  }

  // jeda otomatis bila aplikasi ditinggal (tab disembunyikan / layar dikunci)
  document.addEventListener("visibilitychange", function () {
    var s = SESI;
    if (document.hidden && s && !s.jeda && s.el && document.body.contains(s.el.mic)) {
      s.jeda = true; s.nJeda = (s.nJeda || 0) + 1; berhentiDengar(); hentikanPutar(); status("jeda", "Kiko istirahat sebentar. Ketuk 🎤 kalau sudah siap.");
    }
  });

  if (test) window.__hafizh = { S: function () { return S; }, beranda: beranda, jalankan: jalankan, POTONG: POTONG, rencana: rencana };
  if (document.fonts) document.fonts.load('400 40px "Amiri Quran ATQ"', "قُلْ");
  beranda();
})();
