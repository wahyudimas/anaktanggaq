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
  var TUNGGU_SUARA = 8000; // berhenti mendengarkan bila anak diam selama ini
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
  // ---------- peta tangga 3D ----------
  var PELANGI = ["#FF5A5F", "#FF8A3D", "#FFC233", "#8CCF3F", "#2FB57C", "#22B8CF", "#3F8CF5", "#7A6BF2", "#D35CC8"];
  function campur(hex, f, ke) { // f=0 warna asli, f=1 warna "ke"
    var a = parseInt(hex.slice(1), 16), b = parseInt((ke || "#ffffff").slice(1), 16), o = [16, 8, 0].map(function (s) {
      var x = (a >> s) & 255, y = (b >> s) & 255; return Math.round(x + (y - x) * f);
    });
    return "rgb(" + o.join(",") + ")";
  }
  function latarGunung(X, Y, w, h) { // pemandangan gunung di belakang tangga (koordinat viewBox)
    var cx = X + w / 2, b = Y + h, f = function (n) { return n.toFixed(1); };
    function pt(ax, ay) { return f(X + ax * w) + "," + f(Y + ay * h); }
    function gunung(titik, isi) { return '<polygon points="' + titik.map(function (p) { return pt(p[0], p[1]); }).join(" ") + '" fill="' + isi + '"/>'; }
    var s = '<defs>' +
      '<linearGradient id="gLangit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7EC8FF"/><stop offset=".55" stop-color="#BFE6FF"/><stop offset="1" stop-color="#FFE9C7"/></linearGradient>' +
      '<linearGradient id="gGunung" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FB8A6"/><stop offset=".5" stop-color="#5FB27A"/><stop offset="1" stop-color="#4AA35E"/></linearGradient>' +
      '<linearGradient id="gJauh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9B8F0"/><stop offset="1" stop-color="#C9D6F5"/></linearGradient>' +
      '<radialGradient id="gMatahari"><stop offset="0" stop-color="#FFF6B0"/><stop offset=".6" stop-color="#FFD54A"/><stop offset="1" stop-color="#FFD54A" stop-opacity="0"/></radialGradient>' +
      '</defs>';
    s += '<rect x="' + f(X) + '" y="' + f(Y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="url(#gLangit)"/>';
    s += '<circle cx="' + f(X + w * 0.82) + '" cy="' + f(Y + h * 0.06) + '" r="' + f(w * 0.16) + '" fill="url(#gMatahari)"/>';
    // gunung jauh kiri-kanan
    s += gunung([[-0.1, 0.62], [0.12, 0.28], [0.3, 0.5], [0.45, 0.4], [0.62, 0.62]], "url(#gJauh)");
    s += gunung([[0.45, 0.7], [0.72, 0.33], [0.88, 0.45], [1.1, 0.26], [1.1, 0.7]], "url(#gJauh)");
    s += gunung([[0.08, 0.31], [0.12, 0.28], [0.165, 0.32], [0.14, 0.33], [0.12, 0.315], [0.1, 0.335]], "#fff");
    s += gunung([[1.03, 0.29], [1.1, 0.26], [1.1, 0.3], [1.07, 0.31]], "#fff");
    // gunung utama: puncak di tengah atas, kaki selebar layar
    s += gunung([[-0.1, 1], [-0.1, 0.5], [0.1, 0.33], [0.3, 0.15], [0.44, 0.06], [0.5, 0.02], [0.56, 0.06], [0.72, 0.17], [0.9, 0.31], [1.1, 0.42], [1.1, 1]], "url(#gGunung)");
    s += gunung([[0.5, 0.02], [0.56, 0.06], [0.72, 0.17], [0.9, 0.31], [1.1, 0.42], [1.1, 1], [0.8, 1]], "rgba(27,42,85,.10)"); // sisi teduh
    s += gunung([[0.44, 0.08], [0.5, 0.02], [0.56, 0.08], [0.585, 0.11], [0.55, 0.1], [0.52, 0.125], [0.49, 0.1], [0.46, 0.12], [0.43, 0.1]], "#FFFFFF");
    // awan
    function awan(ax, ay, sk) {
      var x = X + ax * w, y = Y + ay * h, r = 16 * sk;
      return '<g class="awan-svg" opacity=".92"><ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(r * 2.4) + '" ry="' + f(r * 0.9) + '" fill="#fff"/>' +
        '<circle cx="' + f(x - r * 0.8) + '" cy="' + f(y - r * 0.5) + '" r="' + f(r) + '" fill="#fff"/><circle cx="' + f(x + r * 0.5) + '" cy="' + f(y - r * 0.8) + '" r="' + f(r * 1.25) + '" fill="#fff"/></g>';
    }
    s += awan(0.15, 0.12, 1.3) + awan(0.86, 0.2, 1) + awan(0.1, 0.45, 0.9) + awan(0.9, 0.58, 1.2) + awan(0.2, 0.78, 0.8);
    // burung
    [[0.25, 0.07], [0.3, 0.09], [0.7, 0.15]].forEach(function (p) {
      var x = X + p[0] * w, y = Y + p[1] * h;
      s += '<path d="M' + f(x - 9) + ' ' + f(y) + ' q4.5 -6 9 0 q4.5 -6 9 0" fill="none" stroke="#33405F" stroke-width="2.2" stroke-linecap="round"/>';
    });
    // pohon cemara di lereng
    function pohon(ax, ay, sk) {
      var x = X + ax * w, y = Y + ay * h, t = 26 * sk;
      return '<rect x="' + f(x - 2.5 * sk) + '" y="' + f(y - 4) + '" width="' + f(5 * sk) + '" height="' + f(8 * sk) + '" fill="#8A5A2B"/>' +
        '<polygon points="' + f(x) + ',' + f(y - t) + ' ' + f(x - t * 0.42) + ',' + f(y) + ' ' + f(x + t * 0.42) + ',' + f(y) + '" fill="#2E8B57"/>' +
        '<polygon points="' + f(x) + ',' + f(y - t * 1.3) + ' ' + f(x - t * 0.32) + ',' + f(y - t * 0.45) + ' ' + f(x + t * 0.32) + ',' + f(y - t * 0.45) + '" fill="#3CA566"/>';
    }
    [[0.06, 0.7, 1], [0.92, 0.74, 1.1], [0.05, 0.55, 0.9], [0.93, 0.6, 1], [0.08, 0.42, 0.8], [0.9, 0.45, 0.8], [0.04, 0.86, 1.3], [0.95, 0.9, 1.4], [0.13, 0.95, 1.1], [0.86, 0.97, 1.2], [0.25, 0.6, 0.8], [0.78, 0.5, 0.8], [0.3, 0.36, 0.6], [0.7, 0.3, 0.6]].forEach(function (p) { s += pohon(p[0], p[1], p[2]); });
    // bunga di kaki gunung
    ["#FF5A5F", "#FFC233", "#D35CC8", "#FF8A3D", "#3F8CF5"].forEach(function (c, i) {
      var x = X + (0.05 + i * 0.21) * w, y = b - 14 - (i % 2) * 10;
      s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="5" fill="' + c + '"/><circle cx="' + f(x) + '" cy="' + f(y) + '" r="2" fill="#FFF6B0"/>';
    });
    return s;
  }
  function petaTangga(next) {
    var C = 0.866, Sn = 0.5, D = 44, W = 92, H = 30, PER = 6;
    function P(x, y, z) { return [(x - y) * C, -(x + y) * Sn - z]; }
    function poli(pts, fill, extra) { return '<polygon points="' + pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + '" fill="' + fill + '"' + (extra || "") + '/>'; }
    function kotak(x0, x1, y0, y1, z0, z1, c, garis) {
      var s = ' stroke="' + garis + '" stroke-width="1.2" stroke-linejoin="round"';
      return poli([P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], campur(c, 0.28, "#1B2A55"), s) + // sisi kiri
        poli([P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)], c, s) +                              // tegakan depan
        poli([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], campur(c, 0.45), s);                 // pijakan
    }
    // susun urutan: bordes tiap awal bagian, dan bordes belok tiap PER anak tangga
    var urut = [], no = 0;
    J1.bagian.forEach(function (bg) {
      var anggota = SEMUA.filter(function (t) { return t.bagian === bg.id; });
      urut.push({ bordes: bg, sel: anggota.filter(function (t) { return S.tangga[t.id] && S.tangga[t.id].lulus; }).length, n: anggota.length });
      anggota.forEach(function (t, k) {
        if (k && k % PER === 0) urut.push({ bordes: null });
        urut.push({ t: t, g: no++ });
      });
    });
    // jalan: arah 0 = menjauh ke kanan (+x), arah 1 = menjauh ke kiri (+y)
    var x = 0, y = 0, z = 0, arah = 0, alas = -H, el = [];
    urut.forEach(function (u, i) {
      if (u.bordes !== undefined) {
        if (i > 0) { // belok
          z += H;
          el.push({ jenis: "b", u: u, x0: x, x1: x + W, y0: y, y1: y + W, z0: z - 2.2 * H, z1: z });
          if (arah === 0) { y += W; } else { x += W; }
          arah = 1 - arah; alas = z - H;
        } else {
          el.push({ jenis: "b", u: u, x0: -W, x1: 0, y0: 0, y1: W, z0: -2.2 * H, z1: 0 });
        }
        return;
      }
      z += H;
      if (arah === 0) { el.push({ jenis: "t", u: u, x0: x, x1: x + D, y0: y, y1: y + W, z0: alas, z1: z, arah: 0 }); x += D; }
      else { el.push({ jenis: "t", u: u, x0: x, x1: x + W, y0: y, y1: y + D, z0: alas, z1: z, arah: 1 }); y += D; }
    });
    // batas gambar
    var mnX = 1e9, mxX = -1e9, mnY = 1e9, mxY = -1e9;
    el.forEach(function (e) {
      [[e.x0, e.y0, e.z0], [e.x1, e.y0, e.z0], [e.x0, e.y1, e.z0], [e.x1, e.y1, e.z1 + 90], [e.x0, e.y1, e.z1 + 90], [e.x1, e.y0, e.z1 + 90]].forEach(function (p) {
        var q = P(p[0], p[1], p[2]); mnX = Math.min(mnX, q[0]); mxX = Math.max(mxX, q[0]); mnY = Math.min(mnY, q[1]); mxY = Math.max(mxY, q[1]);
      });
    });
    var pad = 20, svg = "";
    // gambar dari yang terjauh (paling atas) ke yang terdekat
    for (var i = el.length - 1; i >= 0; i--) {
      var e = el[i], u = e.u;
      if (e.jenis === "b") {
        var wb = u.bordes ? u.bordes.warna : "#E9DCC3";
        svg += '<g class="bordes-3d">' + kotak(e.x0, e.x1, e.y0, e.y1, e.z0, e.z1, wb, campur(wb, 0.45, "#1B2A55"));
        if (u.bordes) {
          var pt = P((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, e.z1);
          var tl = u.bordes.judul.split(":")[0];
          svg += '<g transform="translate(' + pt[0].toFixed(1) + ',' + (pt[1] - 6).toFixed(1) + ')">' +
            '<rect x="-70" y="-24" width="140" height="34" rx="17" fill="#fff" stroke="' + campur(wb, 0.3, "#1B2A55") + '" stroke-width="3"/>' +
            '<text x="0" y="-2" text-anchor="middle" class="t-bordes" fill="' + campur(wb, 0.35, "#1B2A55") + '">' + esc(tl) + ' · ' + u.sel + '/' + u.n + '</text></g>';
        }
        svg += '</g>';
        continue;
      }
      var t = u.t, g = u.g, st = S.tangga[t.id], kini = next && t.id === next.id;
      var cls = st && st.lulus ? "lulus" : (kini ? "kini" : (st ? "mulai" : "nanti"));
      var c = PELANGI[g % PELANGI.length];
      svg += '<g class="anak-3d ' + cls + '" data-t="' + t.id + '" role="button" tabindex="0" aria-label="Tangga ' + (g + 1) + ': ' + esc(t.judul) + '">';
      // pegangan tangga di sisi luar
      var ty = e.y1 - 5, tx = e.x1 - 5;
      var tiang = e.arah === 0 ? [[(e.x0 + e.x1) / 2, ty]] : [[tx, (e.y0 + e.y1) / 2]];
      var a1 = P(tiang[0][0], tiang[0][1], e.z1), a2 = P(tiang[0][0], tiang[0][1], e.z1 + 46);
      var r1 = e.arah === 0 ? P(e.x0, ty, e.z1 + 46 - H / 2) : P(tx, e.y0, e.z1 + 46 - H / 2), r2 = e.arah === 0 ? P(e.x1, ty, e.z1 + 46 + H / 2) : P(tx, e.y1, e.z1 + 46 + H / 2);
      svg += '<line x1="' + a1[0].toFixed(1) + '" y1="' + a1[1].toFixed(1) + '" x2="' + a2[0].toFixed(1) + '" y2="' + a2[1].toFixed(1) + '" class="tiang"/>' +
        '<line x1="' + r1[0].toFixed(1) + '" y1="' + r1[1].toFixed(1) + '" x2="' + r2[0].toFixed(1) + '" y2="' + r2[1].toFixed(1) + '" class="rel"/>'
      svg += kotak(e.x0, e.x1, e.y0, e.y1, e.z0, e.z1, c, campur(c, 0.45, "#1B2A55"));
      // lencana di atas pijakan
      var m = P((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, e.z1);
      var mx = m[0].toFixed(1), my = (m[1] - 24).toFixed(1);
      svg += '<g class="lencana" transform="translate(' + mx + ',' + my + ')">' +
        '<ellipse cx="0" cy="30" rx="24" ry="7" fill="rgba(27,42,85,.2)"/>' +
        '<circle r="29" fill="' + campur(c, 0.3, "#1B2A55") + '" cy="3"/><circle r="29" fill="#fff"/><circle r="24" fill="' + c + '"/>' +
        '<text class="t-ar' + (t.ulang || t.bagian === "ujian" ? " emo" : "") + '" text-anchor="middle" y="' + (t.ulang || t.bagian === "ujian" ? 7 : 8) + '">' + esc(cuplikan(t)) + '</text>' +
        '<circle cx="-24" cy="-21" r="12" fill="#1B2A55" stroke="#fff" stroke-width="2"/><text class="t-no" x="-24" y="-17" text-anchor="middle">' + (g + 1) + '</text>' +
        (st && st.lulus ? '<circle cx="24" cy="-21" r="11" fill="#2FB57C" stroke="#fff" stroke-width="2.5"/><text class="t-no" x="24" y="-17" text-anchor="middle">✓</text>' : '') +
        (st && st.bintang ? '<text class="t-bin" y="47" text-anchor="middle">' + "★★★".slice(0, st.bintang) + '<tspan fill="#D8CFC0">' + "★★★".slice(st.bintang) + '</tspan></text>' : '') +
        '</g>';
      if (kini) svg += '<image class="kiko-3d" href="../lembar-kiko/img/kiko.webp" width="62" height="62" x="' + (m[0] + (e.arah === 0 ? -98 : 36)).toFixed(1) + '" y="' + (m[1] - 56).toFixed(1) + '"/>';
      svg += '</g>';
    }
    var atas = 150; // ruang langit & puncak gunung di atas tangga
    var vw = mxX - mnX + pad * 2, vh = mxY - mnY + pad * 2 + atas;
    mnY -= atas;
    svg = latarGunung(mnX - pad, mnY - pad, vw, vh) + svg;
    return '<div class="peta-3d"><div class="puncak" aria-hidden="true">🏆</div>' +
      '<svg class="tangga-3d" viewBox="' + (mnX - pad).toFixed(0) + ' ' + (mnY - pad).toFixed(0) + ' ' + vw.toFixed(0) + ' ' + vh.toFixed(0) + '" width="100%" style="aspect-ratio:' + vw.toFixed(0) + '/' + vh.toFixed(0) + '">' + svg + '</svg></div>';
  }

  function beranda() {
    hentikanSesi();
    var next = tanggaBerikut();
    var lulusN = SEMUA.filter(function (t) { return S.tangga[t.id] && S.tangga[t.id].lulus; }).length;
    var h = '<div class="beranda">' +
      '<header class="atas"><div class="logo">Tangga <b>Mengaji</b></div>' +
      '<div class="atas-k"><span class="pill-bintang" title="Bintang terkumpul">⭐ ' + totalBintang() + '</span>' +
      '<button class="ik" data-a="prestasi" aria-label="Kartu prestasi">📋</button><button class="ik" data-a="panduan" aria-label="Cara pakai">?</button></div></header>' +
      '<section class="sambut">' + LATAR +
      '<div class="sambut-isi"><p class="salam">Assalamu\'alaikum!</p>' +
      '<h1>' + (lulusN ? "Yuk lanjut setoran hari ini" : "Yuk mulai mengaji bersama Kiko") + '</h1>' +
      '<p class="sub">' + lulusN + ' dari ' + SEMUA.length + ' tangga Jilid 1 selesai</p>' +
      '<div class="meter"><b style="width:' + Math.round(lulusN / SEMUA.length * 100) + '%"></b></div>' +
      (next ? '<button class="btn besar" data-t="' + next.id + '">▶ Tangga ' + (SEMUA.indexOf(next) + 1) + '</button>' : '<button class="btn besar" data-a="prestasi">🏆 Jilid 1 tamat!</button>') +
      '</div><img class="kiko-sambut" src="../images/kiko/kiko-wave.webp" alt="Kiko melambai"></section>' +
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
    var kini = app.querySelector(".anak-3d.kini");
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
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .then(function (s) { mic.stream = s; return true; })
      .catch(function () { mic.ditolak = true; return false; });
  }
  function matikanMic() { if (mic.stream) { mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; } }

  // Mendengarkan: menunggu anak bersuara (maks TUNGGU_SUARA), lalu berhenti saat anak diam ±0,9 detik.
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
        var selesai = r.batal || (ada && !dalam && now - akhirS > 900) || (!ada && now - t0 > TUNGGU_SUARA) || now - t0 > TUNGGU_SUARA + 6000;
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
  var PUJIAN = ["MasyaAllah, bagus!", "Pintar sekali!", "Hebat, lanjut!", "Barakallah!", "Mantap!"];
  function puji() { return PUJIAN[Math.floor(Math.random() * PUJIAN.length)]; }
  function nilaiOtomatis(h, baris) {
    var n = jumlahBunyi(baris.ar);
    if (!h.adaSuara) return Promise.resolve({ lulus: false, teks: "Kiko belum dengar. Baca lebih keras, ya!" });
    if (n > 1 && h.potong > 0 && h.potong < n) return Promise.resolve({ lulus: false, teks: "Kiko dengar " + h.potong + " bunyi. Ada " + n + " huruf, baca satu-satu, ya." });
    if (h.lamaSuara / n > 1300) return Promise.resolve({ lulus: false, teks: "Bacanya pendek-pendek saja, ya." });
    if (typeof window.PENILAI_MODEL !== "function") return Promise.resolve({ lulus: true, teks: puji() });
    return pcm16k(h.url).then(function (pcm) {
      if (!pcm) return { lulus: true, teks: puji() };
      return Promise.resolve(window.PENILAI_MODEL(pcm, baris)).then(function (r) {
        return r && r.skor >= AMBANG_MODEL ? { lulus: true, teks: puji() } : { lulus: false, teks: (r && r.pesan) || "Hampir! Dengarkan lagi, lalu coba sekali lagi." };
      });
    }).catch(function () { return { lulus: true, teks: puji() }; });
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
        if (r.lulus) lulus(r.teks); else belum(r.teks);
      });
    });
  }

  function lulus(teks) {
    var s = SESI, tk = s.token;
    s.beruntun++;
    status("benar", teks); bunyiBenar(); konfeti(s.beruntun >= 3 ? 50 : 24);
    s.el.kiko.classList.remove("lompat"); void s.el.kiko.offsetWidth; s.el.kiko.classList.add("lompat");
    s.el.kartu.classList.add("benar");
    setTimeout(function () { if (tk === s.token) nilai("L"); }, test ? 60 : 1500);
  }
  function belum(teks) {
    var s = SESI, tk = s.token;
    s.coba++; s.beruntun = 0;
    bunyiCoba();
    s.el.kartu.classList.remove("goyang"); void s.el.kartu.offsetWidth; s.el.kartu.classList.add("goyang");
    if (s.coba >= MAX_COBA) {
      status("coba", "Tidak apa-apa, kita latih lagi besok!");
      setTimeout(function () { if (tk === s.token) nilai("U"); }, test ? 60 : 1700);
      return;
    }
    status("coba", teks);
    setTimeout(function () { if (tk !== s.token || s.jeda) return; if (M.audio[s.daftar[s.i].ar]) putarContoh(); else dengarkan(); }, test ? 60 : 1700);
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
      '<button class="btn" data-a="home">🗺️ Peta tangga</button></div></div></div>';
    app.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { mulai(b.getAttribute("data-t")); }; });
    app.querySelector('[data-a="home"]').onclick = beranda;
    window.scrollTo(0, 0);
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

  if (test) window.__mengaji = { S: function () { return S; }, beranda: beranda, mulai: mulai };
  if (document.fonts) document.fonts.load('700 40px "Naskh ATQ"', "بَ");
  beranda();
})();
