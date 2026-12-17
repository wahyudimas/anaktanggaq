/* Tangga Mengaji — latihan setoran huruf hijaiyah di rumah.
   Alur satu baris: huruf tampil → (contoh suara bila ada) → web langsung mendengarkan tanpa perlu ditekan
   → anak membaca → Kiko menilai otomatis → lulus: lanjut sendiri; belum: dengar lagi dan coba (maks 3 kali,
   lalu dilatih lagi besok).
   Suara anak hanya diproses di perangkat ini, tidak dikirim ke mana pun, dan dibuang setelah dinilai. */
(function () {
  "use strict";
  var M = window.MENGAJI;
  var app = document.getElementById("app");
  var KEY = "atq-mengaji-v1";
  var MAX_COBA = 3;
  var TUNGGU_SUARA = 10000; // berhenti mendengarkan bila anak diam selama ini
  var DIAM_SELESAI = 1600;  // anak dianggap selesai membaca setelah diam selama ini (beri waktu berpikir/menyambung)
  var test = /[?&]test=1/.test(location.search);

  // ---------- penyimpanan ----------
  function muat() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {}
    return { v: 1, tangga: {}, ulang: [], panduan: false };
  }
  var S = muat();
  if (S.efek === undefined) S.efek = true;
  function simpan() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- bantu ----------
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  var J1 = M.jilid[0];
  var SEMUA = J1.tangga;
  function bagianDari(id) { return J1.bagian.filter(function (b) { return b.id === id; })[0]; }
  function cariBaris(ar) { var b = null; SEMUA.some(function (t) { return t.baris.some(function (x) { if (x.ar === ar) { b = x; return true; } }); }); return b; }
  function jumlahBunyi(ar) { return ar.split(/\s+/).filter(Boolean).length; }
  function hariIni() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function tglIndo(s) { if (!s) return ""; var b = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]; var p = s.split("-"); return +p[2] + " " + b[+p[1] - 1] + " " + p[0]; }
  function totalBintang() { var n = 0; Object.keys(S.tangga).forEach(function (k) { n += S.tangga[k].bintang || 0; }); return n; }
  function tanggaBerikut() { var n = null; SEMUA.some(function (t) { if (!(S.tangga[t.id] && S.tangga[t.id].lulus)) { n = t; return true; } }); return n; }
  function gelap(hex, f) { var n = parseInt(hex.slice(1), 16), r = (n >> 16) * f, g = ((n >> 8) & 255) * f, b = (n & 255) * f; return "rgb(" + (r | 0) + "," + (g | 0) + "," + (b | 0) + ")"; }
  function cuplikan(t) { // huruf yang ditampilkan di lingkaran tangga
    if (t.bagian === "ujian") return "🏆";
    if (t.ulang) return "🔁";
    var a = []; t.baris.some(function (b) { if (jumlahBunyi(b.ar) === 1) a.push(b.ar); return a.length >= 2; });
    if (a.length < 2) a = t.baris[0].ar.split(" ").slice(0, 2);
    return a.join(" ");
  }

  var ikon = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5"/></svg>',
    jeda: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.2" height="14" rx="1.5"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.5"/></svg>'
  };
  var LATAR = '<div class="langit" aria-hidden="true"><i class="awan a1"></i><i class="awan a2"></i><i class="awan a3"></i>' +
    '<svg class="bukit" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 40 Q60 10 120 32 T240 28 T400 24 V60 H0Z" fill="#8EDB9F"/><path d="M0 50 Q90 28 190 46 T400 40 V60 H0Z" fill="#5CC77F"/></svg></div>';

  // ---------- efek suara (dibuat dengan Web Audio, tanpa file) ----------
  var actx = null;
  function audioCtx() { var C = window.AudioContext || window.webkitAudioContext; if (!actx && C) actx = new C(); if (actx && actx.state === "suspended") actx.resume(); return actx; }
  function nada(fs, dur, tipe, vol) {
    if (!S.efek || test) return;
    var c = audioCtx(); if (!c) return;
    var t = c.currentTime;
    fs.forEach(function (f, i) {
      var o = c.createOscillator(), g = c.createGain(), t1 = t + i * dur * 0.6;
      o.type = tipe || "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t1);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, t1 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t1 + dur);
      o.connect(g); g.connect(c.destination); o.start(t1); o.stop(t1 + dur + 0.05);
    });
  }
  function bunyiBenar() { nada([523, 659, 784, 1047], 0.22, "triangle", 0.16); }
  function bunyiCoba() { nada([392, 330], 0.2, "sine", 0.12); }
  function bunyiLulus() { nada([523, 659, 784, 1047, 1319, 1568], 0.25, "triangle", 0.15); }

  function konfeti(n) {
    if (test) return;
    var warna = ["#FF8A3D", "#FFC94A", "#46C28F", "#3FA9F5", "#F25CA2", "#9B6BF2"];
    var box = el('<div class="konfeti" aria-hidden="true"></div>');
    for (var i = 0; i < (n || 36); i++) {
      var p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.background = warna[i % warna.length];
      p.style.animationDelay = Math.random() * 0.25 + "s";
      p.style.setProperty("--x", (Math.random() * 160 - 80) + "px");
      p.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 2200);
  }

  // ---------- beranda: peta tangga ----------
  // ---------- peta tangga di gunung 3D ----------
  // Gambar dirender dengan three.js (tools/peta-gunung). TITIK = posisi tiap bordes/anak tangga di gambar (persen).
  // Urutan: bordes di awal tiap bagian + bordes belok tiap 6 anak tangga, sama dengan items.json saat render.
  var GUNUNG = {"w":1260,"h":8127,"puncak":{"x":59,"y":7.538},"titik":[[32.43,90.43],[37.92,88.916],[48.9,86.961],[59.88,85.007],[70.86,83.052],[76.79,81.097],[77.23,79.143],[77.23,77.266],[71.74,75.752],[60.76,73.797],[49.78,71.842],[38.8,69.888],[28.04,67.933],[22.77,65.979],[22.77,64.102],[28.26,62.587],[39.24,60.633],[50.22,58.678],[61.2,56.724],[71.96,54.769],[77.23,52.815],[77.23,50.938],[71.74,49.423],[60.76,47.469],[49.78,45.514],[38.8,43.56],[28.06,41.605],[22.82,39.728],[28.31,38.214],[39.29,36.259],[50.26,34.305],[61.24,32.35],[70.85,30.396],[74.97,28.518],[69.48,27.004],[58.5,25.05],[53.01,23.173],[58.5,21.658],[67.6,19.704],[70.9,17.749],[70.28,15.795],[69.98,13.917],[64.49,12.403]],"hias":[["ayunan",19.26,95.173,26.5,80.7,""],["jungkat",47.8,97.154,28.3,68.3,""],["gajah",87.33,97.814,24.7,80.0,"cermin"],["ikan",71.65,95.678,14.6,71.5,""],["bebek",78.15,95.178,8.7,62.8,"cermin"],["a2",18.95,30.526,18.3,90.5,"layang-p"],["kelinci",91.72,93.569,13.3,76.5,"cermin"],["a5",14.87,98.011,18.3,90.5,"mondar"],["dino",19,76.283,26.0,74.8,"mondar"],["a1",89.3,62.606,18.3,90.5,"cermin"],["jerapah",15,52.713,27.4,85.1,""],["a4",88.87,40.154,18.3,90.5,"cermin"],["a6",14.12,29.271,18.3,90.5,""],["kelinci",84,28.5,13.3,76.5,"lompat-k"],["a3",43.63,11.967,18.3,90.5,""],["a1",63.17,98.486,18.3,90.4,""],["kelinci",90,82.5,13.3,76.5,"cermin"],["a6",12,64.5,18.3,90.4,"cermin"],["dino",76,51,26.0,74.8,"mondar"]]};
  var PELANGI = ["#FF5A5F", "#FF8A3D", "#F5B700", "#7CC23A", "#2FB57C", "#1FB0C8", "#3F8CF5", "#7A6BF2", "#D35CC8"];
  // ---------- yang bergerak di gunung: anak-anak, awan, burung, kupu-kupu, layang-layang ----------
  function hiasanGunung() {
    var h = "";
    // anak-anak bermain & hewan (sprite 3D 16 bingkai)
    GUNUNG.hias.forEach(function (o, i) {
      h += '<i class="hias-g ' + o[5] + '" style="left:' + o[1] + '%;top:' + o[2] + '%;width:' + o[3] + '%;margin:-' + (o[3] * o[4] / 100).toFixed(2) + '% 0 0 -' + (o[3] / 2) + '%;background-image:url(img/anak/' + o[0] + '.webp);animation-delay:-' + (i * 0.37).toFixed(2) + 's"></i>';
      if (o[5] === "layang-p") h += '<svg class="layang" style="left:' + o[1] + '%;top:' + (o[2] - 1.7) + '%" viewBox="0 0 100 160" aria-hidden="true">' +
        '<path d="M8 150 Q40 110 62 38" stroke="#fff" stroke-width="1.6" fill="none" opacity=".9"/>' +
        '<g class="layang-k"><polygon points="62,4 80,34 62,62 44,34" fill="#FF5A5F" stroke="#fff" stroke-width="2"/><polygon points="62,4 80,34 62,34" fill="#FFC233"/><polygon points="44,34 62,34 62,62" fill="#3F8CF5"/>' +
        '<path d="M62 62 q-6 10 2 18 q8 8 0 18" stroke="#FF8A3D" stroke-width="2.5" fill="none"/></g></svg>';
    });
    // awan
    [[4, 6, 1.2], [60, 14, 0.9], [-6, 33, 1], [70, 47, 1.1], [-4, 62, 0.9], [72, 76, 1], [6, 88, 0.8]].forEach(function (c, i) {
      h += '<i class="awan-g" style="left:' + c[0] + '%;top:' + c[1] + '%;--s:' + c[2] + ';animation-duration:' + (26 + i * 5) + 's;animation-delay:-' + i * 4 + 's"></i>';
    });
    // burung
    [[2, 0], [9, 3], [5, 18]].forEach(function (b, i) {
      h += '<svg class="burung" style="top:' + b[0] + '%;animation-delay:-' + (b[1] + i * 3) + 's" viewBox="0 0 40 16" aria-hidden="true"><path d="M2 8 Q11 0 20 8 Q29 0 38 8" stroke="#2B3550" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
    });
    // kupu-kupu di padang bunga
    [[16, 91, "#FF6FA8"], [64, 95.5, "#FFC233"], [46, 98.6, "#9B6BF2"], [90, 92.5, "#45C6DB"]].forEach(function (k, i) {
      h += '<svg class="kupu-g" style="left:' + k[0] + '%;top:' + k[1] + '%;animation-delay:-' + i * 1.3 + 's" viewBox="0 0 30 24" aria-hidden="true"><g class="sayap"><ellipse cx="9" cy="9" rx="8" ry="7" fill="' + k[2] + '"/><ellipse cx="21" cy="9" rx="8" ry="7" fill="' + k[2] + '"/><ellipse cx="10" cy="18" rx="5" ry="4.5" fill="' + k[2] + '" opacity=".85"/><ellipse cx="20" cy="18" rx="5" ry="4.5" fill="' + k[2] + '" opacity=".85"/></g><rect x="14" y="5" width="2" height="15" rx="1" fill="#333"/></svg>';
    });
    // kilau di puncak
    for (var s = 0; s < 4; s++) h += '<i class="kilau-g" style="left:' + (GUNUNG.puncak.x + [-9, 8, -5, 10][s]) + '%;top:' + (GUNUNG.puncak.y + [-1.6, -1.2, 0.4, 0.6][s]) + '%;animation-delay:-' + s * 0.45 + 's">✦</i>';
    return h;
  }
  function petaTangga(next) {
    var urut = [], no = 0;
    J1.bagian.forEach(function (bg) {
      var anggota = SEMUA.filter(function (t) { return t.bagian === bg.id; });
      urut.push({ bordes: bg, sel: anggota.filter(function (t) { return S.tangga[t.id] && S.tangga[t.id].lulus; }).length, n: anggota.length });
      anggota.forEach(function (t, k) {
        if (k && k % 6 === 0) urut.push({ belok: true });
        urut.push({ t: t, g: no++ });
      });
    });
    var h = '';
    urut.forEach(function (u, i) {
      var p = GUNUNG.titik[i]; if (!p) return;
      var pos = 'left:' + p[0] + '%;top:' + p[1] + '%';
      if (u.belok) return;
      if (u.bordes) {
        h += '<div class="papan-g" style="' + pos + ';--c:' + u.bordes.warna + '"><span>' + esc(u.bordes.judul.split(":")[0]) + '</span><small>' + u.sel + '/' + u.n + '</small></div>';
        return;
      }
      var t = u.t, g = u.g, st = S.tangga[t.id], kini = next && t.id === next.id;
      var cls = st && st.lulus ? " lulus" : (kini ? " kini" : (st ? " mulai" : " nanti"));
      var c = PELANGI[g % PELANGI.length];
      h += '<button class="lencana-g' + cls + '" style="' + pos + ';--c:' + c + '" data-t="' + t.id + '" aria-label="Tangga ' + (g + 1) + ': ' + esc(t.judul) + '">' +
        '<span class="no">' + (g + 1) + '</span><span class="ar' + (t.ulang || t.bagian === "ujian" ? " emo" : "") + '">' + esc(cuplikan(t)) + '</span>' +
        (st && st.bintang ? '<span class="bin">' + "★★★".slice(0, st.bintang) + '<em>' + "★★★".slice(st.bintang) + '</em></span>' : '') +
        '</button>' +
        (kini ? '<img class="kiko-g' + ((GUNUNG.titik[i + 1] || p)[0] < p[0] ? ' kanan' : '') + '" style="' + pos + '" src="../lembar-kiko/img/kiko.webp" alt="">' : '');
    });
    return '<div class="gunung" style="aspect-ratio:' + GUNUNG.w + '/' + GUNUNG.h + '">' + hiasanGunung() +
      '<div class="puncak" style="left:' + GUNUNG.puncak.x + '%;top:' + GUNUNG.puncak.y + '%" aria-hidden="true">🏆</div>' + h + '</div>';
  }

  function beranda() {
    hentikanSesi();
    var next = tanggaBerikut();
    var lulusN = SEMUA.filter(function (t) { return S.tangga[t.id] && S.tangga[t.id].lulus; }).length;
    var h = '<div class="beranda">' +
      '<header class="atas"><div class="logo">Tangga <b>Mengaji</b></div>' +
      '<div class="atas-k"><span class="pill-bintang" title="Bintang terkumpul">⭐ ' + totalBintang() + '</span>' +
      (window.SAHABAT ? '<button class="ik" data-a="kebun" aria-label="Kebun Sahabat">🦕</button>' : '') + '<button class="ik" data-a="prestasi" aria-label="Kartu prestasi">📋</button><button class="ik" data-a="panduan" aria-label="Cara pakai">?</button></div></header>' +
      '<section class="sambut">' + LATAR +
      '<div class="sambut-isi"><p class="salam">Assalamu\'alaikum!</p>' +
      '<h1>' + (lulusN ? "Yuk lanjut setoran hari ini" : "Yuk mulai mengaji bersama Kiko") + '</h1>' +
      '<p class="sub">' + lulusN + ' dari ' + SEMUA.length + ' tangga Jilid 1 selesai</p>' +
      '<div class="meter"><b style="width:' + Math.round(lulusN / SEMUA.length * 100) + '%"></b></div>' +
      (next ? '<button class="btn besar" data-t="' + next.id + '">▶ Tangga ' + (SEMUA.indexOf(next) + 1) + '</button>' : '<button class="btn besar" data-a="prestasi">🏆 Jilid 1 tamat!</button>') +
      '</div><img class="kiko-sambut" src="../images/kiko/kiko-wave.webp" alt="Kiko melambai"></section>' +
      (window.SAHABAT ? window.SAHABAT.kartuBeranda() : '') +
      '<a class="kartu-hafizh" href="hafizh.html"><span class="kh-ikon">🌙</span><span class="kk-teks"><b>Tangga Hafizh</b><small>Hafalan Juz \'Amma: dengar, tirukan, setor</small></span><span class="kk-panah">▶</span></a>' +
      '<nav class="jilid-tab">' + M.jilid.map(function (j) {
        return '<span class="jt' + (j.segera ? ' kunci' : ' aktif') + '">Jilid ' + j.n + (j.segera ? ' <small>segera</small>' : '') + '</span>';
      }).join("") + '</nav>' +
      '<p class="catatan">' + esc(J1.ket) + ' Latihan pendamping, bukan pengganti guru mengaji.</p>' +
      '<p class="peta-ajak">Naik terus sampai puncak, ya! 🏆</p><div class="peta">';
    // Tangga 3D berbelok (isometrik): Tangga 1 paling bawah, Ujian di puncak.
    h += petaTangga(next) + '<div class="tanah" aria-hidden="true"><span>Mulai di sini</span></div>';
    h += '</div><p class="kaki">Suara si kecil hanya diproses di perangkat ini dan tidak disimpan.<br>Anak Tangga Q</p></div>';
    app.innerHTML = h;
    app.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { mulai(b.getAttribute("data-t")); }; });
    app.querySelectorAll('[data-a="prestasi"]').forEach(function (b) { b.onclick = prestasi; });
    app.querySelector('[data-a="panduan"]').onclick = function () { panduan(); };
    app.querySelectorAll('[data-a="kebun"]').forEach(function (b) { b.onclick = function () { window.SAHABAT.kebun(beranda); }; });
    var kini = app.querySelector(".lencana-g.kini");
    if (kini && lulusN) setTimeout(function () { kini.scrollIntoView({ block: "center", behavior: "smooth" }); }, 300);
    else window.scrollTo(0, 0);
    if (!S.panduan) panduan();
  }

  function panduan(lalu) {
    var m = el('<div class="modal" role="dialog" aria-modal="true"><div class="isi">' +
      '<img src="../lembar-kiko/img/kiko.webp" alt="" class="modal-kiko">' +
      '<h2>Cara pakai, Bunda dan Ayah</h2><ol>' +
      '<li>Dampingi si kecil, cukup 5–10 menit sehari.</li>' +
      '<li>Saat pertama, izinkan mikrofon. Setelah itu Kiko <b>langsung mendengarkan</b>, si kecil tinggal membaca huruf di layar.</li>' +
      '<li>Bacaan pas → Kiko lanjut sendiri. Belum pas → coba lagi, maksimal 3 kali, lalu dilatih lagi besok.</li>' +
      '<li>Petunjuk bacaan dan tips makhraj ada di panel <b>Untuk Bunda/Ayah</b> di bawah huruf.</li></ol>' +
      '<p class="small">Huruf yang mirip (ح dan ه, ث dan س, ك dan ق) paling baik dicek juga bersama guru mengaji.</p>' +
      '<label class="cek"><input type="checkbox"' + (S.efek ? " checked" : "") + '> Efek suara</label>' +
      '<button class="btn besar">Bismillah, mulai</button></div></div>');
    m.querySelector("input").onchange = function (e) { S.efek = e.target.checked; simpan(); };
    m.querySelector(".btn").onclick = function () { m.remove(); S.panduan = true; simpan(); if (lalu) lalu(); };
    document.body.appendChild(m);
  }

  // ---------- mikrofon ----------
  var mic = { stream: null, ditolak: false };
  function siapkanMic() {
    audioCtx(); // dibuat saat anak/ortu mengetuk, supaya browser mengizinkan
    if (mic.stream) return Promise.resolve(true);
    if (mic.ditolak || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(false);
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } })
      .then(function (s) { mic.stream = s; return true; })
      .catch(function () { mic.ditolak = true; return false; });
  }
  function matikanMic() { if (mic.stream) { mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; } }

  // Mendengarkan: menunggu anak bersuara (maks TUNGGU_SUARA), lalu berhenti saat anak diam ±1,6 detik.
  // Dihitung: lama bunyi dan jumlah potongan bunyi (perkiraan kasar jumlah suku kata).
  var rek = null;
  function rekam(onLevel) {
    return new Promise(function (resolve) {
      var ctx = audioCtx();
      var src = ctx.createMediaStreamSource(mic.stream), an = ctx.createAnalyser();
      an.fftSize = 1024; src.connect(an);
      var buf = new Float32Array(an.fftSize), chunks = [], mr = null;
      if (window.MediaRecorder) {
        try { mr = new MediaRecorder(mic.stream); mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); }; mr.start(); } catch (e) { mr = null; }
      }
      var r = rek = { batal: false };
      var t0 = performance.now(), last = t0, lantai = 0.004, nL = 0;
      var ada = false, akhirS = 0, lama = 0, potong = 0, dalam = false, diamSejak = 0, segM = 0;
      (function langkah() {
        var now = performance.now(), dt = now - last; last = now;
        an.getFloatTimeDomainData(buf);
        var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length);
        if (now - t0 < 300) lantai = (lantai * nL + rms) / (++nL);
        var bersuara = now - t0 >= 300 && rms > Math.max(0.012, Math.min(lantai, 0.012) * 3.2);
        if (onLevel) onLevel(Math.min(1, rms / 0.1), bersuara);
        if (bersuara) {
          ada = true;
          if (!dalam) { dalam = true; segM = now; }
          lama += dt; akhirS = now; diamSejak = 0;
        } else if (dalam) {
          if (!diamSejak) diamSejak = now;
          if (now - diamSejak > 140) { dalam = false; if (akhirS - segM > 70) potong++; }
        }
        var selesai = r.batal || (ada && !dalam && now - akhirS > DIAM_SELESAI) || (!ada && now - t0 > TUNGGU_SUARA) || now - t0 > TUNGGU_SUARA + 12000;
        if (!selesai) { requestAnimationFrame(langkah); return; }
        if (dalam && akhirS - segM > 70) potong++;
        src.disconnect(); if (rek === r) rek = null;
        var hasil = { batal: r.batal, adaSuara: ada && lama > 120, lamaSuara: lama, potong: potong, url: null };
        if (onLevel) onLevel(0, false);
        if (mr && mr.state !== "inactive") {
          mr.onstop = function () { if (chunks.length && !r.batal) hasil.url = URL.createObjectURL(new Blob(chunks, { type: chunks[0].type || "audio/webm" })); resolve(hasil); };
          mr.stop();
        } else resolve(hasil);
      })();
    });
  }

  // ---------- penilai otomatis ----------
  function siapTelinga() {
    var st = window.PENILAI_STATUS;
    return st && st.tahap === "unduh" ? "Kiko menyiapkan telinga… " + st.persen + "%" : "Kiko menilai…";
  }
  window.addEventListener("penilai-status", function () {
    var s = SESI; if (s && s.el && s.el.gel.className.indexOf("nilai") >= 0) s.el.kata.textContent = siapTelinga();
  });
  // Tahap 1 (sekarang): pemeriksaan dasar di perangkat — ada suara, jumlah bunyi, panjang bunyi.
  // Tahap 2: model pengenal bunyi Arab yang jalan di HP dipasang lewat window.PENILAI_MODEL:
  //   async function (pcm16k: Float32Array, baris) -> { skor: 0..1 }
  var AMBANG_MODEL = 0.6;
  function pcm16k(url) {
    var Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!url || !Off) return Promise.resolve(null);
    return fetch(url).then(function (r) { return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, gagal) { audioCtx().decodeAudioData(ab, ok, gagal); }); })
      .then(function (b) {
        var off = new Off(1, Math.ceil(b.duration * 16000), 16000);
        var s = off.createBufferSource(); s.buffer = b; s.connect(off.destination); s.start();
        return off.startRendering();
      })
      .then(function (b) { return b.getChannelData(0); })
      .catch(function () { return null; });
  }
  // Kalimat Kiko + suaranya (dibuat dengan TTS lokal, file di suara/<kunci>.mp3)
  var UCAPAN = {
    "puji-1": "MasyaAllah, bagus!", "puji-2": "Pintar sekali!", "puji-3": "Hebat, lanjut!", "puji-4": "Barakallah!", "puji-5": "Mantap!",
    "belum-dengar": "Kiko belum dengar. Baca lebih keras, ya!",
    "salah-huruf": "Hmm, hurufnya belum pas. Dengarkan lagi, lalu coba sekali lagi, ya!",
    "hampir": "Hampir! Dengarkan lagi, lalu coba sekali lagi, ya.",
    "kurang": "Masih ada huruf yang belum dibaca. Baca sampai habis, ya!",
    "besok": "Tidak apa-apa, kita latih lagi besok, ya!"
  };
  var suaraKiko = {};
  function ucap(kunci, lalu) { // putar suara Kiko; lalu() dipanggil setelah selesai (atau gagal)
    var sekali = false, selesai = function () { if (sekali) return; sekali = true; if (lalu) lalu(); };
    if (test || !window.Audio) { setTimeout(selesai, 0); return; }
    var a = suaraKiko[kunci] || (suaraKiko[kunci] = new Audio("suara/" + kunci + ".mp3"));
    try { a.pause(); a.currentTime = 0; } catch (e) {}
    a.onended = selesai; a.onerror = selesai;
    var p = a.play(); if (p && p.catch) p.catch(selesai);
    setTimeout(selesai, 6000); // jaga-jaga bila audio macet
  }
  function puji() { var k = "puji-" + (1 + Math.floor(Math.random() * 5)); return { lulus: true, suara: k, teks: UCAPAN[k] }; }
  function belumLulus(k, pesan) { k = UCAPAN[k] ? k : "hampir"; return { lulus: false, suara: k, teks: pesan || UCAPAN[k] }; }
  function nilaiOtomatis(h, baris) {
    var n = jumlahBunyi(baris.ar), adaModel = typeof window.PENILAI_MODEL === "function";
    if (!h.adaSuara) return Promise.resolve(belumLulus("belum-dengar"));
    // Tanpa model: cek kasar jumlah dan panjang bunyi. Dengan model: seluruh rekaman diperiksa model,
    // jadi bacaan benar yang diselingi jeda, "eee…", atau diulang tetap bisa lolos.
    if (!adaModel) {
      if (n > 1 && h.potong > 0 && h.potong < n) return Promise.resolve(belumLulus("kurang"));
      return Promise.resolve(puji());
    }
    return pcm16k(h.url).then(function (pcm) {
      if (!pcm) return puji();
      return Promise.resolve(window.PENILAI_MODEL(pcm, baris)).then(function (r) {
        return r && r.skor >= AMBANG_MODEL ? puji() : belumLulus(r && r.suara, r && r.pesan);
      });
    }).catch(function () { return puji(); });
  }

  // ---------- sesi setoran ----------
  var SESI = null;
  function hentikanSesi() {
    if (SESI) { SESI.token++; lepasRekaman(SESI); SESI = null; }
    if (rek) rek.batal = true;
    matikanMic();
  }
  function lepasRekaman(s) { if (s.url) { URL.revokeObjectURL(s.url); s.url = null; } }

  function mulai(id) {
    var t = SEMUA.filter(function (x) { return x.id === id; })[0];
    if (!t) return beranda();
    var daftar = [], dariUlang = {};
    S.ulang.slice(0, 3).forEach(function (ar) { var b = cariBaris(ar); if (b && t.baris.indexOf(b) < 0) { dariUlang[daftar.length] = true; daftar.push(b); } });
    t.baris.forEach(function (b) { daftar.push(b); });
    var go = function () {
      if (window.PENILAI_MUAT) window.PENILAI_MUAT().catch(function () {}); // unduh telinga Kiko sekali, lalu tersimpan
      siapkanMic().then(function (ok) {
        SESI = { t: t, no: SEMUA.indexOf(t) + 1, bg: bagianDari(t.bagian), daftar: daftar, dariUlang: dariUlang, i: 0, coba: 0, nilai: [], url: null, token: 0, jeda: false, manual: !ok, beruntun: 0 };
        tampilBaris();
      });
    };
    if (!S.panduan) panduan(go); else go();
  }

  function tampilBaris() {
    var s = SESI; if (!s) return;
    s.token++; s.jeda = false;
    var b = s.daftar[s.i], n = jumlahBunyi(b.ar), audioContoh = M.audio[b.ar];
    var hurufUnik = b.ar.replace(/[ً-ْ\s]/g, "").split("").filter(function (c, k, a) { return a.indexOf(c) === k; });
    var tips = hurufUnik.map(function (c) { return M.tips[c] ? '<li><span class="ar">' + c + '</span> ' + esc(M.tips[c]) + '</li>' : ""; }).join("");
    var tangga = s.daftar.map(function (_, k) { var v = s.nilai[k]; return '<i class="' + (k === s.i ? "kini" : v === "L" ? "ok" : v ? "u" : "") + '" style="--h:' + (30 + k * 70 / Math.max(1, s.daftar.length - 1)) + '%"></i>'; }).join("");
    app.innerHTML = '<div class="sesi" style="--w:' + s.bg.warna + ';--wg:' + gelap(s.bg.warna, 0.78) + '">' +
      '<div class="bar"><button class="x" aria-label="Keluar">✕</button><div class="tangga-mini" aria-label="Kemajuan">' + tangga + '</div>' +
      '<span class="no-t">Tangga ' + s.no + '</span></div>' +
      '<div class="panggung">' +
      '<div class="kartu"><span class="pita">' + (s.dariUlang[s.i] ? "Ulang kemarin" : esc(s.t.judul)) + '</span>' +
      '<div class="ar huruf n' + Math.min(n, 4) + '" lang="ar">' + esc(b.ar) + '</div></div>' +
      '<div class="kiko-baris"><img class="kiko-s" src="../lembar-kiko/img/kiko.webp" alt="Kiko">' +
      '<div class="gelembung"><p class="kata" aria-live="polite">Siap-siap…</p><div class="gelombang" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div></div>' +
      '<div class="aksi">' +
      '<button class="bulat" data-a="contoh" aria-label="Dengar contoh"' + (audioContoh ? '' : ' disabled title="Rekaman contoh menyusul"') + '>🔊</button>' +
      '<button class="mic" data-a="mic" aria-label="Jeda atau lanjut mendengarkan">' + ikon.mic + '</button>' +
      '<button class="bulat" data-a="putar" aria-label="Dengar suaraku" disabled>▶</button></div>' +
      '<details class="pendamping"' + (s.manual ? " open" : "") + '><summary>Untuk Bunda / Ayah</summary>' +
      '<p>Dibaca: <b>' + esc(b.lat) + '</b>' + (audioContoh ? '' : ' · contohkan dulu bila si kecil ragu') + '</p>' +
      (tips ? '<ul class="tips">' + tips + '</ul>' : '') +
      '<p class="small">' + (s.manual ? 'Mikrofon tidak bisa dipakai, jadi Bunda/Ayah yang menilai.' :
        (typeof window.PENILAI_MODEL === "function" ? 'Kiko menilai otomatis: mengenali huruf dan harakat tiap bunyi, langsung di perangkat ini (suara tidak dikirim ke mana pun). Kiko masih bisa keliru, terutama ث/س dan ذ/ز/ظ, jadi Bunda/Ayah tetap boleh menilai sendiri.' : 'Kiko menilai otomatis. <b>Versi uji:</b> baru mengecek suara, jumlah bunyi, dan panjang bunyi, belum ketepatan huruf.')) + '</p>' +
      '<div class="nilai-ortu"><button class="btn kecil" data-a="ulang">↺ Belum pas</button><button class="btn kecil hijau" data-a="tandai">✓ Sudah pas</button></div>' +
      '</details></div></div>';
    var q = function (x) { return app.querySelector(x); };
    s.el = { kata: q(".kata"), gel: q(".gelembung"), bars: app.querySelectorAll(".gelombang i"), mic: q(".mic"), putar: q('[data-a="putar"]'), kiko: q(".kiko-s"), kartu: q(".kartu") };
    q(".x").onclick = beranda;
    q('[data-a="contoh"]').onclick = function () { putarContoh(); };
    s.el.putar.onclick = function () { if (s.url) { berhentiDengar(); s.jeda = true; status("jeda", "Ini suaramu! Ketuk 🎤 untuk lanjut."); new Audio(s.url).play(); } };
    s.el.mic.onclick = function () {
      if (s.manual) return;
      if (s.jeda || !rek) { s.jeda = false; dengarkan(); } else { s.jeda = true; berhentiDengar(); status("jeda", "Kiko istirahat sebentar. Ketuk 🎤 kalau sudah siap."); }
    };
    q('[data-a="tandai"]').onclick = function () { berhentiDengar(); lulus("Sudah pas, kata Bunda!"); };
    q('[data-a="ulang"]').onclick = function () { berhentiDengar(); belum("Yuk coba sekali lagi!"); };
    var tk = s.token;
    if (s.manual) { status("jeda", "Baca huruf ini, ya! Bunda/Ayah yang menilai."); return; }
    if (audioContoh) putarContoh(function () { if (tk === s.token) dengarkan(); });
    else { status("siap", "Baca, ya!"); setTimeout(function () { if (tk === s.token) dengarkan(); }, test ? 50 : 700); }
  }

  function status(mode, teks) {
    var s = SESI; if (!s || !s.el) return;
    s.el.gel.className = "gelembung " + mode;
    if (teks != null) s.el.kata.textContent = teks;
    s.el.mic.classList.toggle("on", mode === "dengar");
    s.el.mic.innerHTML = mode === "dengar" ? ikon.jeda : ikon.mic;
  }
  function berhentiDengar() { if (rek) rek.batal = true; }
  function putarContoh(lalu) {
    var s = SESI, src = s && M.audio[s.daftar[s.i].ar]; if (!src) { if (lalu) lalu(); return; }
    berhentiDengar(); status("contoh", "Dengarkan dulu…");
    var a = new Audio(src), sekali = false;
    var akhir = function () { if (sekali) return; sekali = true; if (lalu) lalu(); else { s.jeda = false; dengarkan(); } };
    a.onended = akhir; a.onerror = akhir; a.play().catch(akhir);
  }

  function dengarkan() {
    var s = SESI; if (!s || s.jeda || s.manual || !mic.stream) return;
    if (rek) return;
    var tk = s.token, b = s.daftar[s.i];
    status("dengar", s.coba ? "Coba lagi, Kiko dengarkan…" : "Kiko mendengarkan…");
    lepasRekaman(s); s.el.putar.disabled = true;
    rekam(function (v, aktif) {
      if (tk !== s.token) return;
      var now = performance.now();
      for (var k = 0; k < s.el.bars.length; k++) s.el.bars[k].style.transform = "scaleY(" + (0.25 + v * (0.55 + 0.45 * Math.abs(Math.sin(k * 1.7 + now / 90)))) + ")";
      s.el.gel.classList.toggle("bunyi", aktif);
    }).then(function (h) {
      if (tk !== s.token || h.batal) { if (h.url) URL.revokeObjectURL(h.url); return; }
      window.__atqTerakhir = h; // untuk uji otomatis
      if (h.lamaSuara === 0) { s.jeda = true; status("jeda", "Kiko menunggu. Ketuk 🎤 kalau sudah siap membaca."); return; }
      s.url = h.url; s.el.putar.disabled = !h.url;
      status("nilai", siapTelinga());
      nilaiOtomatis(h, b).then(function (r) {
        if (tk !== s.token) return;
        if (r.lulus) lulus(r.teks, r.suara); else belum(r.teks, r.suara);
      });
    });
  }

  // tunggu minimal `ms` DAN sampai suara Kiko selesai (supaya suara Kiko tidak ikut terekam)
  function setelah(kunci, ms, lalu) {
    var n = kunci ? 2 : 1, cek = function () { if (--n === 0) lalu(); };
    setTimeout(cek, test ? 60 : ms);
    if (kunci) setTimeout(function () { ucap(kunci, cek); }, test ? 0 : 350);
  }
  function lulus(teks, kunci) {
    var s = SESI, tk = s.token;
    s.beruntun++;
    status("benar", teks); bunyiBenar(); konfeti(s.beruntun >= 3 ? 50 : 24);
    s.el.kiko.classList.remove("lompat"); void s.el.kiko.offsetWidth; s.el.kiko.classList.add("lompat");
    s.el.kartu.classList.add("benar");
    setelah(kunci, 1500, function () { if (tk === s.token) nilai("L"); });
  }
  function belum(teks, kunci) {
    var s = SESI, tk = s.token;
    s.coba++; s.beruntun = 0;
    bunyiCoba();
    s.el.kartu.classList.remove("goyang"); void s.el.kartu.offsetWidth; s.el.kartu.classList.add("goyang");
    if (s.coba >= MAX_COBA) {
      status("coba", UCAPAN.besok);
      setelah("besok", 1700, function () { if (tk === s.token) nilai("U"); });
      return;
    }
    status("coba", teks);
    setelah(kunci, 1700, function () { if (tk !== s.token || s.jeda) return; if (M.audio[s.daftar[s.i].ar]) putarContoh(); else dengarkan(); });
  }

  function nilai(v) {
    var s = SESI; if (!s) return;
    berhentiDengar(); lepasRekaman(s);
    var b = s.daftar[s.i];
    s.nilai[s.i] = v;
    var idx = S.ulang.indexOf(b.ar);
    if (v === "L" && idx >= 0) S.ulang.splice(idx, 1);
    if (v === "U" && idx < 0) S.ulang.push(b.ar);
    simpan();
    s.i++; s.coba = 0;
    if (s.i < s.daftar.length) tampilBaris(); else selesai();
  }

  function selesai() {
    var s = SESI, t = s.t, st = S.tangga[t.id] || { baris: {} };
    var jumlahL = 0, belumL = [];
    s.daftar.forEach(function (b, k) {
      if (t.baris.indexOf(b) < 0) return;
      st.baris[b.ar] = s.nilai[k];
      if (s.nilai[k] === "L") jumlahL++; else belumL.push(b);
    });
    st.tgl = hariIni();
    st.setoran = (st.setoran || 0) + 1;
    st.lulus = t.baris.every(function (b) { return st.baris[b.ar] === "L"; });
    var bintang = belumL.length === 0 ? 3 : jumlahL >= t.baris.length * 0.6 ? 2 : 1;
    st.bintang = Math.max(st.bintang || 0, bintang);
    S.tangga[t.id] = st; simpan();
    var no = s.no, bg = s.bg;
    hentikanSesi();
    var next = tanggaBerikut();
    if (st.lulus) { bunyiLulus(); konfeti(70); }
    app.innerHTML = '<div class="selesai" style="--w:' + bg.warna + ';--wg:' + gelap(bg.warna, 0.78) + '">' + LATAR +
      '<div class="selesai-isi"><img class="kiko-podium" src="../lembar-kiko/img/kiko-jalan.webp" alt="Kiko">' +
      '<h1>' + (st.lulus ? "Tangga " + no + " selesai!" : "Hebat, sudah setoran!") + '</h1>' +
      '<div class="bintang-besar" aria-label="' + bintang + ' bintang">' + [1, 2, 3].map(function (k) { return '<span class="' + (k <= bintang ? "nyala" : "") + '" style="animation-delay:' + (k * 0.25) + 's">★</span>'; }).join("") + '</div>' +
      '<p class="hasil">' + jumlahL + ' dari ' + t.baris.length + ' baris lancar</p>' +
      (belumL.length ? '<p class="small">Dilatih lagi besok: ' + belumL.map(function (b) { return '<span class="chip U"><span class="ar">' + esc(b.ar) + '</span></span>'; }).join(" ") + '</p>' : '') +
      '<div class="tombol">' + (next ? '<button class="btn besar" data-t="' + next.id + '">Tangga ' + (SEMUA.indexOf(next) + 1) + ' ▶</button>' : '') +
      (!st.lulus ? '<button class="btn" data-t="' + t.id + '">↺ Ulangi tangga ini</button>' : '') +
      '<button class="btn" data-a="home">🗺️ Peta tangga</button>' + (window.SAHABAT ? '<button class="btn" data-a="kebun">🦕 Kebun Sahabat</button>' : '') + '</div></div></div>';
    app.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { mulai(b.getAttribute("data-t")); }; });
    app.querySelector('[data-a="home"]').onclick = beranda;
    var kb = app.querySelector('[data-a="kebun"]'); if (kb) kb.onclick = function () { window.SAHABAT.kebun(beranda); };
    window.scrollTo(0, 0);
    if (window.SAHABAT) window.SAHABAT.setelahSetoran();
  }

  // ---------- kartu prestasi ----------
  function prestasi() {
    hentikanSesi();
    var h = '<div class="prestasi"><header class="atas"><button class="ik" data-a="home" aria-label="Kembali">←</button><div class="logo">Kartu <b>Prestasi</b></div><span class="pill-bintang">⭐ ' + totalBintang() + '</span></header>' +
      '<p class="small" style="margin:0 0 .8rem">Catatan setoran si kecil. L = lancar, U = ulang. Bisa dicetak dan dibawa ke guru mengaji.</p>';
    var no = 0;
    J1.bagian.forEach(function (bg) {
      h += '<h2 class="ph" style="--w:' + bg.warna + '">' + esc(bg.judul) + '</h2><table class="tabel"><tbody>';
      SEMUA.filter(function (t) { return t.bagian === bg.id; }).forEach(function (t) {
        no++;
        var st = S.tangga[t.id];
        h += '<tr><td class="tno"><b>' + no + '</b>' + (st && st.lulus ? ' ✓' : '') + '</td><td>' +
          t.baris.map(function (b) { var v = st && st.baris[b.ar]; return '<span class="chip ' + (v || "") + '"><span class="ar">' + esc(b.ar) + '</span>' + (v ? "<b>" + v + "</b>" : "") + '</span>'; }).join("") +
          '</td><td class="small ttg">' + (st ? tglIndo(st.tgl) + (st.setoran > 1 ? "<br>" + st.setoran + "× setoran" : "") : "–") + '</td></tr>';
      });
      h += '</tbody></table>';
    });
    h += '<div class="tombol"><button class="btn besar" data-a="home">🗺️ Peta tangga</button><button class="btn" data-a="cetak">🖨️ Cetak</button>' +
      '<button class="btn polos" data-a="hapus">Hapus catatan</button></div></div>';
    app.innerHTML = h;
    app.querySelectorAll('[data-a="home"]').forEach(function (b) { b.onclick = beranda; });
    app.querySelector('[data-a="cetak"]').onclick = function () { window.print(); };
    app.querySelector('[data-a="hapus"]').onclick = function () {
      var b = app.querySelector('[data-a="hapus"]');
      if (b.dataset.yakin) { S = { v: 1, tangga: {}, ulang: [], panduan: true, efek: S.efek }; simpan(); prestasi(); }
      else { b.dataset.yakin = "1"; b.textContent = "Yakin hapus semua? Tekan lagi"; }
    };
    window.scrollTo(0, 0);
  }

  // jeda otomatis bila aplikasi ditinggal (tab disembunyikan / layar dikunci), supaya mikrofon tidak terus menyala
  document.addEventListener("visibilitychange", function () {
    var s = SESI;
    if (document.hidden && s && s.el && !s.manual && !s.jeda) { s.jeda = true; berhentiDengar(); status("jeda", "Kiko istirahat sebentar. Ketuk 🎤 kalau sudah siap."); }
  });

  if (test) window.__mengaji = { S: function () { return S; }, beranda: beranda, mulai: mulai };
  if (document.fonts) document.fonts.load('700 40px "Naskh ATQ"', "بَ");
  beranda();
})();
