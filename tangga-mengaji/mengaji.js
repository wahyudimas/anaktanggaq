/* Tangga Mengaji — latihan setoran huruf hijaiyah di rumah.
   Alur satu baris: lihat huruf → dengar contoh (rekaman ustadzah, atau Bunda/Ayah mencontohkan)
   → anak membaca sambil direkam → web memeriksa hal dasar (ada suara, jumlah bunyi, panjang bunyi)
   → web menilai otomatis: lulus lanjut ke baris berikutnya, belum lulus coba lagi (maks 3 kali, lalu dilatih besok).
   Suara anak hanya diproses di perangkat ini, tidak dikirim ke mana pun, dan dibuang setelah baris selesai. */
(function () {
  "use strict";
  var M = window.MENGAJI;
  var app = document.getElementById("app");
  var KEY = "atq-mengaji-v1";
  var MAX_COBA = 3;
  var test = /[?&]test=1/.test(location.search);

  // ---------- penyimpanan ----------
  function muat() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {}
    return { v: 1, tangga: {}, ulang: [], panduan: false };
  }
  var S = muat();
  function simpan() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function semuaTangga() { var a = []; M.jilid.forEach(function (j) { (j.tangga || []).forEach(function (t) { a.push(t); }); }); return a; }
  function cariBaris(ar) { var b = null; semuaTangga().forEach(function (t) { t.baris.forEach(function (x) { if (x.ar === ar) b = x; }); }); return b; }
  function jumlahBunyi(ar) { return ar.split(/\s+/).filter(Boolean).length; }
  function hariIni() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function tglIndo(s) { if (!s) return ""; var b = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]; var p = s.split("-"); return +p[2] + " " + b[+p[1] - 1] + " " + p[0]; }

  var ikonMic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5"/></svg>';
  var ikonStop = '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>';

  // ---------- beranda ----------
  function beranda() {
    hentikanMic();
    var urut = semuaTangga(), next = null;
    urut.some(function (t) { if (!(S.tangga[t.id] && S.tangga[t.id].lulus)) { next = t.id; return true; } });
    var h = '<div class="wrap">' +
      '<div class="hero"><div><span class="eyebrow">Anak Tangga Q · Contoh Jilid 1</span>' +
      '<h1>Tangga <span>Mengaji</span></h1>' +
      '<p class="lead">Setoran bacaan hijaiyah di rumah. Si kecil membaca, Kiko mendengarkan dan menilai, satu anak tangga setiap hari.</p></div>' +
      '<img class="kiko" src="../lembar-kiko/img/kiko.webp" alt="Kiko"></div>' +
      '<p class="note"><b>Latihan pendamping, bukan pengganti guru mengaji.</b> Suara si kecil hanya diproses di perangkat ini dan tidak disimpan. ' +
      '<button class="btn ghost s" data-a="panduan" style="padding:0">Cara pakai</button></p>';
    M.jilid.forEach(function (j) {
      if (j.segera) {
        h += '<div class="jilid segera"><h2>Jilid ' + j.n + '<small>' + esc(j.judul) + '</small></h2><span class="pill">Segera</span></div>';
        return;
      }
      h += '<section class="jilid"><h2>Jilid ' + j.n + '<small>' + esc(j.judul) + ' · ' + esc(j.ket) + '</small></h2><div class="tangga">';
      j.tangga.forEach(function (t, i) {
        var st = S.tangga[t.id], cls = st && st.lulus ? " lulus" : (t.id === next ? " next" : "");
        h += '<button class="anak' + cls + '" data-t="' + t.id + '"><span class="n">' + (i + 1) + '</span>' +
          '<span class="ar">' + esc(t.baris[0].ar + " " + t.baris[1].ar) + '</span><span class="t">' + esc(t.judul) + '</span></button>';
      });
      h += '</div></section>';
    });
    h += '<div class="foot">' + (next ? '<button class="btn sun" data-t="' + next + '">▶ Lanjut setoran</button>' : '') +
      '<button class="btn" data-a="prestasi">📋 Kartu prestasi</button></div></div>';
    app.innerHTML = h;
    app.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { mulai(b.getAttribute("data-t")); }; });
    app.querySelector('[data-a="prestasi"]').onclick = prestasi;
    app.querySelector('[data-a="panduan"]').onclick = function () { panduan(); };
    if (!S.panduan) panduan();
    window.scrollTo(0, 0);
  }

  function panduan(lalu) {
    var m = el('<div class="modal" role="dialog" aria-modal="true"><div class="isi">' +
      '<h2>Untuk Bunda dan Ayah</h2><ol>' +
      '<li>Duduk di samping si kecil. Sesi cukup 5–10 menit.</li>' +
      '<li>Tekan 🔊 untuk contoh bacaan. Kalau belum ada rekaman contoh, Bunda/Ayah yang mencontohkan.</li>' +
      '<li>Si kecil menekan tombol oranye 🎤 lalu membaca. Kiko menilai otomatis: kalau pas, langsung lanjut ke huruf berikutnya.</li>' +
      '<li>Kalau Kiko keliru menilai, Bunda/Ayah bisa menekan <b>Tandai lancar</b>.</li>' +
      '<li>Setelah 3 kali mencoba, baris itu dilatih lagi besok. Tidak apa-apa.</li></ol>' +
      '<p class="small">Huruf yang mirip (misalnya ح dan ه, ث dan س) paling baik dicek bersama guru mengaji.</p>' +
      '<button class="btn mint">Mengerti</button></div></div>');
    m.querySelector("button").onclick = function () { m.remove(); S.panduan = true; simpan(); if (lalu) lalu(); };
    document.body.appendChild(m);
  }

  // ---------- mikrofon dan pemeriksaan dasar ----------
  var mic = { stream: null, ctx: null, ditolak: false };
  function siapkanMic() {
    if (mic.stream) return Promise.resolve(true);
    if (mic.ditolak || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(false);
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .then(function (s) { mic.stream = s; return true; })
      .catch(function () { mic.ditolak = true; return false; });
  }
  function hentikanMic() {
    if (rek.aktif) rek.batal = true;
    if (mic.stream) { mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; }
    if (mic.ctx) { try { mic.ctx.close(); } catch (e) {} mic.ctx = null; }
  }

  // Merekam sampai anak diam ±1 detik setelah bersuara (atau maks 7 detik).
  // Selama merekam dihitung: lama bunyi, jumlah potongan bunyi (perkiraan kasar jumlah suku kata).
  var rek = { aktif: false, batal: false, stopManual: false };
  function rekam(onLevel) {
    return new Promise(function (resolve) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!mic.ctx) mic.ctx = new Ctx();
      var ctx = mic.ctx; if (ctx.state === "suspended") ctx.resume();
      var src = ctx.createMediaStreamSource(mic.stream), an = ctx.createAnalyser();
      an.fftSize = 1024; src.connect(an);
      var buf = new Float32Array(an.fftSize);
      var chunks = [], mr = null;
      if (window.MediaRecorder) {
        try { mr = new MediaRecorder(mic.stream); mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); }; mr.start(); } catch (e) { mr = null; }
      }
      var t0 = performance.now(), last = t0, lantai = 0.004, nLantai = 0;
      var adaSuara = false, mulaiSuara = 0, akhirSuara = 0, lamaSuara = 0, potong = 0, dalam = false, diamSejak = 0, segMulai = 0;
      rek.aktif = true; rek.batal = false; rek.stopManual = false;
      (function langkah() {
        var now = performance.now(), dt = now - last; last = now;
        an.getFloatTimeDomainData(buf);
        var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length);
        if (now - t0 < 250) { lantai = (lantai * nLantai + rms) / (++nLantai); }
        var ambang = Math.max(0.012, lantai * 3.2);
        var bersuara = rms > ambang && now - t0 >= 250;
        if (onLevel) onLevel(Math.min(1, rms / 0.12));
        if (bersuara) {
          if (!adaSuara) { adaSuara = true; mulaiSuara = now; }
          if (!dalam) { dalam = true; segMulai = now; }
          lamaSuara += dt; akhirSuara = now; diamSejak = 0;
        } else if (dalam) {
          if (!diamSejak) diamSejak = now;
          if (now - diamSejak > 140) { dalam = false; if (akhirSuara - segMulai > 70) potong++; }
        }
        var selesai = rek.batal || rek.stopManual ||
          (adaSuara && !dalam && now - akhirSuara > 1000) || (!adaSuara && now - t0 > 6000) || now - t0 > 7000;
        if (!selesai) { requestAnimationFrame(langkah); return; }
        if (dalam && akhirSuara - segMulai > 70) potong++;
        src.disconnect(); rek.aktif = false;
        var hasil = { adaSuara: adaSuara && lamaSuara > 120, lamaSuara: lamaSuara, potong: potong, rentang: adaSuara ? akhirSuara - mulaiSuara : 0, url: null };
        if (onLevel) onLevel(0);
        if (mr && mr.state !== "inactive") {
          mr.onstop = function () { if (chunks.length) hasil.url = URL.createObjectURL(new Blob(chunks, { type: chunks[0].type || "audio/webm" })); resolve(hasil); };
          mr.stop();
        } else resolve(hasil);
      })();
    });
  }

  // ---------- penilai otomatis ----------
  // Tahap 1 (sekarang): pemeriksaan dasar di perangkat — ada suara, jumlah bunyi, panjang bunyi.
  // Tahap 2: model pengenal bunyi Arab yang jalan di HP dipasang lewat window.PENILAI_MODEL:
  //   async function (pcm16k: Float32Array, baris) -> { skor: 0..1, dengar: "teks bunyi yang terdengar" }
  // Hasil model menentukan lulus; pemeriksaan dasar tetap dipakai sebagai saringan awal.
  var AMBANG_MODEL = 0.6;
  function pcm16k(url) {
    var Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!url || !Off || !mic.ctx) return Promise.resolve(null);
    return fetch(url).then(function (r) { return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, gagal) { mic.ctx.decodeAudioData(ab, ok, gagal); }); })
      .then(function (buf) {
        var off = new Off(1, Math.ceil(buf.duration * 16000), 16000);
        var s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start();
        return off.startRendering();
      })
      .then(function (b) { return b.getChannelData(0); })
      .catch(function () { return null; });
  }
  function nilaiOtomatis(h, baris) {
    var n = jumlahBunyi(baris.ar);
    if (!h.adaSuara) return Promise.resolve({ lulus: false, teks: "Kiko belum dengar suaramu. Coba lebih keras, ya!" });
    if (h.potong > 0 && n > 1 && h.potong < n) return Promise.resolve({ lulus: false, teks: "Kiko dengar " + h.potong + " bunyi. Ada " + n + " huruf, baca satu-satu, ya." });
    if (h.lamaSuara / n > 1300) return Promise.resolve({ lulus: false, teks: "Bacanya pendek-pendek saja, seperti contoh." });
    if (typeof window.PENILAI_MODEL !== "function") return Promise.resolve({ lulus: true, teks: "MasyaAllah, bagus!" });
    return pcm16k(h.url).then(function (pcm) {
      if (!pcm) return { lulus: true, teks: "MasyaAllah, bagus!" };
      return Promise.resolve(window.PENILAI_MODEL(pcm, baris)).then(function (r) {
        return r && r.skor >= AMBANG_MODEL ? { lulus: true, teks: "MasyaAllah, bagus!" } : { lulus: false, teks: "Hampir! Dengar contohnya lagi, lalu coba lagi." };
      });
    }).catch(function () { return { lulus: true, teks: "MasyaAllah, bagus!" }; });
  }

  // ---------- sesi setoran ----------
  function mulai(id) {
    var t = semuaTangga().filter(function (x) { return x.id === id; })[0];
    if (!t) return beranda();
    // pemanasan: baris yang kemarin belum lancar (maks 3), lalu baris anak tangga ini
    var daftar = [], dariUlang = {};
    S.ulang.slice(0, 3).forEach(function (ar) { var b = cariBaris(ar); if (b && t.baris.indexOf(b) < 0) { daftar.push(b); dariUlang[daftar.length - 1] = true; } });
    t.baris.forEach(function (b) { daftar.push(b); });
    var sesi = { t: t, daftar: daftar, dariUlang: dariUlang, i: 0, coba: 0, nilai: [], url: null };
    if (!S.panduan) return panduan(function () { tampilBaris(sesi); });
    tampilBaris(sesi);
  }

  function lepasRekaman(sesi) { if (sesi.url) { URL.revokeObjectURL(sesi.url); sesi.url = null; } }

  function tampilBaris(sesi) {
    var b = sesi.daftar[sesi.i], audioContoh = M.audio[b.ar], tip = M.tips[b.ar] || (b.ar.split(" ").length > 1 ? "" : "");
    var dots = sesi.daftar.map(function (_, k) { var v = sesi.nilai[k]; return '<i class="' + (k === sesi.i ? "now" : v === "L" ? "ok" : v ? "u" : "") + '"></i>'; }).join("");
    var panjang = jumlahBunyi(b.ar) > 2 ? " panjang" : "";
    app.innerHTML = '<div class="sesi">' +
      '<div class="bar"><button class="x" aria-label="Keluar">✕</button><div class="dots">' + dots + '</div></div>' +
      '<div class="panggung">' +
      '<div class="kartu">' + (sesi.dariUlang[sesi.i] ? '<span class="pill kecil">Ulang kemarin</span>' : '') +
      '<div class="ar' + panjang + '" lang="ar">' + esc(b.ar) + '</div>' +
      '<img class="kikobox" src="../lembar-kiko/img/kiko.webp" alt=""></div>' +
      '<div class="aksi">' +
      '<button class="bulat" data-a="contoh" aria-label="Dengar contoh"' + (audioContoh ? '' : ' disabled title="Rekaman contoh menyusul"') + '>🔊</button>' +
      '<button class="mic" data-a="mic" aria-label="Rekam bacaan">' + ikonMic + '</button>' +
      '<button class="bulat" data-a="putar" aria-label="Dengar suaraku" disabled>▶</button>' +
      '</div>' +
      '<div class="level" aria-hidden="true"><b></b></div>' +
      '<p class="kata" aria-live="polite">Tekan 🎤 lalu baca, ya!</p>' +
      '<div class="pendamping"><h3>Untuk Bunda / Ayah</h3>' +
      '<p class="baca">Dibaca: <b>' + esc(b.lat) + '</b>' + (audioContoh ? '' : ' · contohkan dulu sebelum si kecil membaca') + '</p>' +
      (tip ? '<p class="tip">' + esc(tip) + '</p>' : '') +
      '<p class="tip coba"></p>' +
      '<p class="tip">Kiko menilai otomatis.' + (typeof window.PENILAI_MODEL === "function" ? '' : ' <b>Versi uji:</b> baru mengecek suara, jumlah bunyi, dan panjang bunyi, belum ketepatan huruf.') + '</p>' +
      '<button class="btn ghost s" data-a="tandai" style="padding:.3rem 0">Penilaian keliru? Tandai lancar</button></div>' +
      '</div></div>';
    var q = function (s) { return app.querySelector(s); };
    var kata = q(".kata"), lvl = q(".level b"), btnMic = q('[data-a="mic"]'), btnPutar = q('[data-a="putar"]');
    var pemutar = null;
    q(".x").onclick = function () { lepasRekaman(sesi); beranda(); };
    q('[data-a="contoh"]').onclick = function () { if (audioContoh) { pemutar = new Audio(audioContoh); pemutar.play(); } };
    btnPutar.onclick = function () { if (sesi.url) { pemutar = new Audio(sesi.url); pemutar.play(); } };
    btnMic.onclick = function () {
      if (rek.aktif) { rek.stopManual = true; return; }
      siapkanMic().then(function (ok) {
        if (!ok) {
          kata.textContent = "Mikrofon tidak bisa dipakai. Izinkan mikrofon di pengaturan browser, atau Bunda/Ayah dengarkan langsung lalu tekan Tandai lancar.";
          btnMic.disabled = true; return;
        }
        btnMic.classList.add("on"); btnMic.innerHTML = ikonStop; btnPutar.disabled = true;
        kata.textContent = "Kiko mendengarkan…";
        lepasRekaman(sesi);
        rekam(function (v) { lvl.style.width = Math.round(v * 100) + "%"; }).then(function (h) {
          if (!document.body.contains(btnMic)) { if (h.url) URL.revokeObjectURL(h.url); return; }
          btnMic.classList.remove("on"); btnMic.innerHTML = ikonMic;
          sesi.url = h.url; btnPutar.disabled = !h.url;
          kata.textContent = "Kiko menilai…"; btnMic.disabled = true;
          window.__atqTerakhir = h; // untuk uji otomatis
          nilaiOtomatis(h, b).then(function (r) {
            if (!document.body.contains(btnMic)) return;
            kata.textContent = r.teks;
            if (r.lulus) {
              var k = q(".kikobox"); k.classList.remove("lompat"); void k.offsetWidth; k.classList.add("lompat");
              setTimeout(function () { if (document.body.contains(btnMic)) nilai(sesi, "L"); }, test ? 50 : 1400);
              return;
            }
            sesi.coba++;
            if (sesi.coba >= MAX_COBA) {
              kata.textContent = "Tidak apa-apa, kita latih lagi besok!";
              setTimeout(function () { if (document.body.contains(btnMic)) nilai(sesi, "U"); }, test ? 50 : 1600);
              return;
            }
            btnMic.disabled = false;
            var info = q(".coba"); if (info) info.textContent = "Percobaan ke-" + (sesi.coba + 1) + " dari " + MAX_COBA;
          });
        });
      });
    };
    q('[data-a="tandai"]').onclick = function () { nilai(sesi, "L"); };
  }

  function nilai(sesi, v) {
    if (rek.aktif) rek.batal = true;
    lepasRekaman(sesi);
    var b = sesi.daftar[sesi.i];
    sesi.nilai[sesi.i] = v;
    var idx = S.ulang.indexOf(b.ar);
    if (v === "L" && idx >= 0) S.ulang.splice(idx, 1);
    if (v === "U" && idx < 0) S.ulang.push(b.ar);
    simpan();
    sesi.i++; sesi.coba = 0;
    if (sesi.i < sesi.daftar.length) tampilBaris(sesi); else selesai(sesi);
  }

  function selesai(sesi) {
    var t = sesi.t, st = S.tangga[t.id] || { baris: {} };
    var jumlahL = 0, belum = [];
    sesi.daftar.forEach(function (b, k) {
      if (t.baris.indexOf(b) < 0) return;
      st.baris[b.ar] = sesi.nilai[k];
      if (sesi.nilai[k] === "L") jumlahL++; else belum.push(b);
    });
    st.tgl = hariIni();
    st.setoran = (st.setoran || 0) + 1;
    st.lulus = t.baris.every(function (b) { return st.baris[b.ar] === "L"; });
    S.tangga[t.id] = st; simpan();
    var bintang = belum.length === 0 ? 3 : jumlahL >= t.baris.length / 2 ? 2 : 1;
    hentikanMic();
    app.innerHTML = '<div class="wrap selesai">' +
      '<img src="../lembar-kiko/img/kiko-jalan.webp" alt="Kiko" style="width:140px">' +
      '<h1>' + (st.lulus ? "Anak tangga selesai!" : "Hebat, sudah setoran!") + '</h1>' +
      '<div class="bintang" aria-label="' + bintang + ' bintang">' + "★★★".slice(0, bintang) + '<span style="opacity:.25">' + "★★★".slice(bintang) + '</span></div>' +
      '<p>' + jumlahL + ' dari ' + t.baris.length + ' baris sudah lancar.</p>' +
      (belum.length ? '<p class="small">Dilatih lagi besok: ' + belum.map(function (b) { return '<span class="chip U"><span class="ar">' + esc(b.ar) + '</span></span>'; }).join(" ") + '</p>' : '') +
      '<div class="foot" style="justify-content:center"><button class="btn sun" data-a="home">Kembali ke tangga</button><button class="btn" data-a="prestasi">📋 Kartu prestasi</button></div></div>';
    app.querySelector('[data-a="home"]').onclick = beranda;
    app.querySelector('[data-a="prestasi"]').onclick = prestasi;
  }

  // ---------- kartu prestasi ----------
  function prestasi() {
    hentikanMic();
    var h = '<div class="wrap"><h1>Kartu Prestasi</h1><p class="small">Catatan setoran si kecil. L = lancar, U = ulang. Bisa dicetak dan dibawa ke guru mengaji.</p>' +
      '<table class="tabel"><thead><tr><th>Anak tangga</th><th>Baris</th><th>Setoran terakhir</th></tr></thead><tbody>';
    M.jilid.forEach(function (j) {
      (j.tangga || []).forEach(function (t, i) {
        var st = S.tangga[t.id];
        h += '<tr><td><b>Jilid ' + j.n + ' · ' + (i + 1) + '</b><br><span class="small">' + esc(t.judul) + (st && st.lulus ? " ✓" : "") + '</span></td><td>' +
          t.baris.map(function (b) { var v = st && st.baris[b.ar]; return '<span class="chip ' + (v || "") + '"><span class="ar">' + esc(b.ar) + '</span>' + (v ? "<b>" + v + "</b>" : "") + '</span>'; }).join("") +
          '</td><td class="small">' + (st ? tglIndo(st.tgl) + (st.setoran > 1 ? "<br>" + st.setoran + "× setoran" : "") : "–") + '</td></tr>';
      });
    });
    h += '</tbody></table><div class="foot"><button class="btn sun" data-a="home">← Kembali</button><button class="btn" data-a="cetak">🖨️ Cetak</button>' +
      '<button class="btn ghost s" data-a="hapus">Hapus catatan</button></div></div>';
    app.innerHTML = h;
    app.querySelector('[data-a="home"]').onclick = beranda;
    app.querySelector('[data-a="cetak"]').onclick = function () { window.print(); };
    app.querySelector('[data-a="hapus"]').onclick = function () {
      var b = app.querySelector('[data-a="hapus"]');
      if (b.dataset.yakin) { S = { v: 1, tangga: {}, ulang: [], panduan: true }; simpan(); prestasi(); }
      else { b.dataset.yakin = "1"; b.textContent = "Yakin hapus semua catatan? Tekan lagi"; }
    };
    window.scrollTo(0, 0);
  }

  if (test) { window.__mengaji = { S: function () { return S; }, beranda: beranda, mulai: mulai }; }
  document.fonts && document.fonts.load('700 40px "Naskh ATQ"', "بَ");
  beranda();
})();
