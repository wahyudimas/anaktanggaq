/* Sahabat Kiko — hadiah setelah mengaji.
   - Setiap 2 tangga lulus, satu telur menetas jadi sahabat baru (17 sahabat: dinosaurus dan hewan,
     beberapa di antaranya disebut dalam Al-Qur'an). Tangga 35 (ujian) memberi Mahkota Juara.
   - Setiap selesai setoran dapat 1 tiket main (maks 3). Game "Lari Sahabat": lari bersama sahabat
     dan ambil gelembung huruf hijaiyah yang diminta. Main sesudah mengaji, bukan sebaliknya.
   Data disimpan di localStorage "atq-sahabat-v1". Kemajuan mengaji dibaca dari "atq-mengaji-v1". */
(function () {
  "use strict";
  var KEY = "atq-sahabat-v1", KEY_NGAJI = "atq-mengaji-v1";
  var test = /[?&]test=1/.test(location.search);
  var IMG = "img/sahabat/";
  var DAFTAR = [
    { id: "dino", nama: "Bronto", jenis: "Dinosaurus leher panjang", fakta: "Bronto suka makan daun di pohon yang tinggi." },
    { id: "kelinci", nama: "Kelinci", jenis: "Hewan", fakta: "Kelinci melompat dengan kaki belakangnya yang kuat." },
    { id: "trex", nama: "Rexi", jenis: "Dinosaurus T-Rex", fakta: "Giginya tajam, tapi Rexi ramah dan suka berteman." },
    { id: "bebek", nama: "Bebek", jenis: "Hewan", fakta: "Bebek pandai berenang dan juga berjalan." },
    { id: "unta", nama: "Unta", jenis: "Hewan", fakta: "Unta kuat berjalan jauh di padang pasir.", quran: "Allah mengajak kita memperhatikan unta (QS Al-Ghasyiyah ayat 17)." },
    { id: "tricera", nama: "Trico", jenis: "Dinosaurus Triceratops", fakta: "Trico punya tiga tanduk dan perisai di kepalanya." },
    { id: "gajah", nama: "Gajah", jenis: "Hewan", fakta: "Gajah memakai belalainya untuk minum dan mengambil makanan.", quran: "Ada surat bernama Al-Fil, artinya gajah." },
    { id: "lebah", nama: "Lebah", jenis: "Hewan", fakta: "Lebah membuat madu yang manis dan menyehatkan.", quran: "Ada surat bernama An-Nahl, artinya lebah." },
    { id: "stego", nama: "Stegi", jenis: "Dinosaurus Stegosaurus", fakta: "Stegi punya lempeng berwarna di punggungnya." },
    { id: "sapi", nama: "Sapi", jenis: "Hewan", fakta: "Sapi memberi kita susu.", quran: "Surat terpanjang, Al-Baqarah, artinya sapi betina." },
    { id: "semut", nama: "Semut", jenis: "Hewan", fakta: "Semut bekerja sama membawa makanan ke sarangnya.", quran: "Ada surat bernama An-Naml, artinya semut." },
    { id: "ptero", nama: "Ptera", jenis: "Reptil terbang zaman dinosaurus", fakta: "Ptera bisa terbang tinggi di atas awan." },
    { id: "kuda", nama: "Kuda", jenis: "Hewan", fakta: "Kuda bisa berlari sangat kencang.", quran: "Kuda yang berlari kencang disebut di surat Al-'Adiyat." },
    { id: "hudhud", nama: "Burung Hud-hud", jenis: "Hewan", fakta: "Burung ini punya jambul seperti mahkota.", quran: "Burung Hud-hud membawa kabar untuk Nabi Sulaiman (QS An-Naml)." },
    { id: "kura", nama: "Kura-kura", jenis: "Hewan", fakta: "Kura-kura membawa rumahnya ke mana-mana." },
    { id: "jerapah", nama: "Jerapah", jenis: "Hewan", fakta: "Jerapah adalah hewan paling tinggi di darat." },
    { id: "ikanbesar", nama: "Ikan Besar", jenis: "Hewan laut", fakta: "Ikan besar hidup di laut yang dalam.", quran: "Nabi Yunus pernah berada di perut ikan besar lalu berdoa kepada Allah (QS Ash-Shaffat)." }
  ];
  var KIKO = { id: "kiko", nama: "Kiko", jenis: "Teman mengaji", fakta: "Kiko selalu menemani kamu mengaji.", gambar: "../lembar-kiko/img/kiko-jalan.webp" };

  function muat() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {} return { v: 1, tiket: 0, dilihat: [], rekor: 0, mahkota: false }; }
  var D = muat();
  function simpan() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  function ngaji() { try { return JSON.parse(localStorage.getItem(KEY_NGAJI)) || {}; } catch (e) { return {}; } }
  function lulusNgaji() { var t = ngaji().tangga || {}; return Object.keys(t).filter(function (k) { return t[k].lulus; }).length; }
  // tiap surat yang selesai dihafal di Tangga Hafizh dihitung seperti 1 tangga
  function suratHafal() { try { var d = JSON.parse(localStorage.getItem("atq-hafizh-v1")); return (d && d.selesai && d.selesai.length) || 0; } catch (e) { return 0; } }
  // tiap pelajaran tajwid yang lulus kuis juga dihitung seperti 1 tangga
  function tajwidLulus() { try { var d = JSON.parse(localStorage.getItem("atq-tajwid-v1")); return (d && d.p && Object.keys(d.p).length) || 0; } catch (e) { return 0; } }
  function jumlahLulus() { return lulusNgaji() + suratHafal() + tajwidLulus(); }
  function semuaTangga() { return (window.MENGAJI && window.MENGAJI.jilid[0].tangga) || []; }
  function terbuka() { return DAFTAR.slice(0, Math.min(DAFTAR.length, Math.floor(jumlahLulus() / 2))); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  var app = function () { return document.getElementById("app"); };

  // efek suara kecil
  var actx = null;
  function nada(fs, dur, vol) {
    if (test) return; var ng = ngaji(); if (ng.efek === false) return;
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return; if (!actx) actx = new C(); if (actx.state === "suspended") actx.resume();
    var t = actx.currentTime;
    fs.forEach(function (f, i) { var o = actx.createOscillator(), g = actx.createGain(), t1 = t + i * dur * 0.6; o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t1); g.gain.exponentialRampToValueAtTime(vol || 0.14, t1 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t1 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t1); o.stop(t1 + dur + 0.05); });
  }
  function konfeti(n) {
    if (test) return;
    var warna = ["#FF8A3D", "#FFC94A", "#46C28F", "#3FA9F5", "#F25CA2", "#9B6BF2"], box = el('<div class="konfeti" aria-hidden="true"></div>');
    for (var i = 0; i < n; i++) { var p = document.createElement("i"); p.style.left = Math.random() * 100 + "%"; p.style.background = warna[i % 6]; p.style.animationDelay = Math.random() * 0.3 + "s";
      p.style.setProperty("--x", (Math.random() * 160 - 80) + "px"); p.style.setProperty("--r", (Math.random() * 720 - 360) + "deg"); box.appendChild(p); }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2400);
  }
  function sprite(h, ukuran, cls) { // sahabat bergerak (16 bingkai)
    if (h.gambar) return '<span class="spr kiko ' + (cls || "") + '" style="--s:' + ukuran + 'px;background-image:url(' + h.gambar + ')"></span>';
    return '<span class="spr ' + (cls || "") + '" style="--s:' + ukuran + 'px;background-image:url(' + IMG + h.id + '.webp)"></span>';
  }

  // ---------- setelah setoran: tiket + telur menetas ----------
  function setelahSetoran() {
    D.tiket = Math.min(3, (D.tiket || 0) + 1);
    var baru = terbuka().filter(function (h) { return D.dilihat.indexOf(h.id) < 0; });
    var tamat = lulusNgaji() >= semuaTangga().length && semuaTangga().length > 0 && !D.mahkota;
    simpan();
    var urut = baru.slice();
    var lanjut = function () {
      if (urut.length) return menetas(urut.shift(), lanjut);
      if (tamat) { D.mahkota = true; simpan(); return mahkota(); }
      tiketToast();
    };
    setTimeout(lanjut, test ? 10 : 1600);
  }
  function tiketToast() {
    var sisa = jumlahLulus() % 2;
    var t = el('<div class="toast-s">🎟️ Dapat tiket main! <b>' + D.tiket + '</b>' + (terbuka().length < DAFTAR.length ? '<br><small>🥚 ' + (sisa ? "1 lagi, telurnya menetas!" : "2 pelajaran lagi, telurnya menetas") + '</small>' : '') + '</div>');
    document.body.appendChild(t); setTimeout(function () { t.classList.add("hilang"); }, 3200); setTimeout(function () { t.remove(); }, 3800);
  }
  function menetas(h, lalu) {
    var m = el('<div class="modal tetas" role="dialog" aria-modal="true" aria-label="Jendela"><div class="isi-tetas">' +
      '<p class="tetas-judul">Telurnya bergerak…</p>' +
      '<div class="telur-box"><div class="telur"><i class="retak"></i></div>' + sprite(h, 220, "muncul") + '</div>' +
      '<div class="tetas-info"><h2>' + esc(h.nama) + '</h2><p class="jenis">' + esc(h.jenis) + '</p><p>' + esc(h.fakta) + '</p>' + (h.quran ? '<p class="quran">📖 ' + esc(h.quran) + '</p>' : '') + '</div>' +
      '<button class="btn besar">Asyik! Sahabat baru</button></div></div>');
    document.body.appendChild(m);
    var t = test ? 10 : 1;
    nada([392, 440, 494], 0.15, 0.1);
    setTimeout(function () { m.classList.add("retak1"); nada([523], 0.12); }, 700 * t);
    setTimeout(function () { m.classList.add("retak2"); nada([587], 0.12); }, 1300 * t);
    setTimeout(function () { m.classList.add("pecah"); m.querySelector(".tetas-judul").textContent = "Sahabat baru!"; nada([523, 659, 784, 1047, 1319], 0.22); konfeti(60); }, 1900 * t);
    m.querySelector(".btn").onclick = function () { D.dilihat.push(h.id); simpan(); m.remove(); if (lalu) lalu(); };
  }
  function mahkota() {
    var m = el('<div class="modal tetas pecah" role="dialog" aria-modal="true" aria-label="Jendela"><div class="isi-tetas"><p class="tetas-judul">MasyaAllah!</p><div class="mahkota-besar">👑</div>' +
      '<div class="tetas-info"><h2>Mahkota Juara Jilid 1</h2><p>Kamu sudah menyelesaikan semua tangga Jilid 1. Semua sahabatmu memakai mahkota!</p></div><button class="btn besar">Alhamdulillah</button></div></div>');
    document.body.appendChild(m); konfeti(90); nada([523, 659, 784, 1047, 1319, 1568], 0.25);
    m.querySelector(".btn").onclick = function () { m.remove(); };
  }

  // ---------- kartu di beranda ----------
  function kartuBeranda() {
    var n = terbuka().length, sisa = jumlahLulus() % 2;
    var tampil = terbuka().slice(-3).reverse();
    return '<button class="kartu-kebun" data-a="kebun"><span class="kk-teks"><b>Kebun Sahabat</b><small>🦕 ' + n + '/' + DAFTAR.length + ' · 🎟️ ' + (D.tiket || 0) + '</small></span>' +
      '<span class="kk-hewan">' + (tampil.length ? tampil.map(function (h) { return sprite(h, 58); }).join("") : '<span class="telur-mini' + (sisa ? " retak" : "") + '"></span>') + '</span><span class="kk-panah">▶</span></button>';
  }

  // dua ubin tautan ke halaman lain (mengaji / hafizh / tajwid)
  var PINTU = [["mengaji", "./", "🪜", "Mengaji"], ["hafizh", "hafizh.html", "🌙", "Hafizh"], ["tajwid", "tajwid.html", "📗", "Tajwid"]];
  function pintu(kini) {
    return '<nav class="pintu">' + PINTU.filter(function (p) { return p[0] !== kini; }).map(function (p) {
      return '<a class="pintu-u ' + p[0] + '" href="' + p[1] + '"><span>' + p[2] + '</span><b>' + p[3] + '</b></a>';
    }).join("") + '</nav>';
  }

  // ---------- sertifikat yang bisa dicetak ----------
  // o = {judul: "Hafal Surat An-Nas", dari: "Tangga Hafizh"}; nama anak disimpan di HP ini saja.
  function sertifikat(o) {
    var nama = ""; try { nama = localStorage.getItem("atq-nama") || ""; } catch (e) {}
    var t = new Date(), bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    var m = el('<div class="modal sertif-layar" role="dialog" aria-modal="true" aria-label="Sertifikat"><div class="isi sertif-isi">' +
      '<div class="sertif"><span class="sertif-pita">🏅 Sertifikat</span><img src="../lembar-kiko/img/kiko.webp" alt="">' +
      '<p class="sertif-untuk">diberikan kepada</p><p class="sertif-nama"></p>' +
      '<p class="sertif-judul">' + esc(o.judul) + '</p>' +
      '<p class="sertif-kaki">' + esc(o.dari) + ' · ' + t.getDate() + ' ' + bulan[t.getMonth()] + ' ' + t.getFullYear() + '<br>Anak Tangga Q</p></div>' +
      '<input class="sertif-input" type="text" maxlength="30" placeholder="Nama si kecil" aria-label="Nama si kecil" value="' + esc(nama) + '">' +
      '<div class="sertif-aksi"><button class="btn besar" data-a="cetak">🖨️ Cetak</button><button class="btn" data-a="tutup">Tutup</button></div></div></div>');
    var inp = m.querySelector("input"), out = m.querySelector(".sertif-nama");
    var isi = function () { out.textContent = inp.value.trim() || "…………"; try { localStorage.setItem("atq-nama", inp.value.trim()); } catch (e) {} };
    inp.oninput = isi; isi();
    m.querySelector('[data-a="cetak"]').onclick = function () { window.print(); };
    m.querySelector('[data-a="tutup"]').onclick = function () { m.remove(); };
    document.body.appendChild(m);
  }

  // ---------- kebun ----------
  var jalan = [];
  function hentikanKebun() { jalan.forEach(clearInterval); jalan = []; }
  function kebun(kembali) {
    hentikanKebun();
    var punya = terbuka(), sisa = jumlahLulus() % 2;
    var h = '<div class="kebun"><header class="atas"><button class="ik" data-a="kembali" aria-label="Kembali">←</button><div class="logo">Kebun <b>Sahabat</b></div><span class="pill-bintang">🎟️ ' + (D.tiket || 0) + '</span></header>' +
      '<section class="taman" aria-label="Taman sahabat"><i class="matahari"></i><i class="awan a1"></i><i class="awan a2"></i><i class="bukit-b"></i><i class="bukit-d"></i><i class="kolam"></i>' +
      (punya.length ? '' : '<p class="taman-kosong">Selesaikan 2 pelajaran, telurnya menetas! 🥚</p>') +
      '<div class="taman-isi"></div></section>' +
      '<div class="kebun-aksi"><button class="btn besar" data-a="main">🏃 Main Lari Sahabat <span class="tiket">🎟️ ' + (D.tiket || 0) + '</span></button></div>' +
      '<div class="info-sahabat" hidden></div>' +
      '<h2 class="kebun-h">Koleksi ' + punya.length + '/' + DAFTAR.length + (D.mahkota ? ' 👑' : '') + '</h2><div class="koleksi">';
    DAFTAR.forEach(function (x, i) {
      var buka = i < punya.length, berikut = i === punya.length;
      h += '<button class="kartu-s' + (buka ? " buka" : berikut ? " telur-k" : " kunci") + '" data-i="' + i + '">' +
        (buka ? sprite(x, 96) : berikut ? '<span class="telur-mini' + (sisa ? " retak" : "") + '"></span>' : '<span class="siluet" style="background-image:url(' + IMG + x.id + '.webp)"></span>') +
        '<span class="nm">' + (buka ? esc(x.nama) : berikut ? (sisa ? "1 lagi" : "2 lagi") : "🔒 " + ((i + 1) * 2)) + '</span>' + (buka && x.quran ? '<span class="qr">📖</span>' : '') + '</button>';
    });
    h += '</div><p class="kaki">Tiket main didapat setiap selesai setoran (maks 3). Mengaji dulu, baru main.</p></div>';
    app().innerHTML = h;
    var taman = app().querySelector(".taman-isi"), info = app().querySelector(".info-sahabat");
    var tampilInfo = function (x) {
      info.hidden = false;
      info.innerHTML = '<div class="info-k">' + sprite(x, 110) + '<div><h3>' + esc(x.nama) + '</h3><p class="jenis">' + esc(x.jenis) + '</p><p>' + esc(x.fakta) + '</p>' + (x.quran ? '<p class="quran">📖 ' + esc(x.quran) + '</p>' : '') + '</div></div>';
      info.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    punya.forEach(function (x, i) {
      var air = x.id === "ikanbesar" || x.id === "bebek", terbang = x.id === "ptero" || x.id === "lebah";
      var ukuran = { semut: 60, lebah: 64, kelinci: 70, bebek: 70, kura: 72, hudhud: 74 }[x.id] || 104;
      var b = el('<button class="hewan-taman' + (air ? " air" : "") + (terbang ? " terbang" : "") + '" aria-label="' + esc(x.nama) + '">' + sprite(x, ukuran) + (D.mahkota ? '<i class="mk">👑</i>' : '') + '</button>');
      var posX = air ? 62 + Math.random() * 22 : 4 + Math.random() * 78, arah = Math.random() < 0.5 ? 1 : -1;
      var y = air ? 12 + Math.random() * 6 : terbang ? 55 + Math.random() * 15 : 4 + (i % 4) * 8 + Math.random() * 4;
      b.style.left = posX + "%"; b.style.bottom = y + "%"; b.style.zIndex = 50 - Math.round(y);
      b.classList.toggle("kiri", arah < 0);
      taman.appendChild(b);
      b.onclick = function () { b.classList.remove("lompat"); void b.offsetWidth; b.classList.add("lompat"); nada([660, 880], 0.12, 0.1); tampilInfo(x); };
      jalan.push(setInterval(function () {
        if (!document.body.contains(b)) return;
        if (Math.random() < 0.25) arah = -arah;
        var lo = air ? 60 : 2, hi = air ? 86 : 84;
        posX += arah * (4 + Math.random() * 8); if (posX < lo) { posX = lo; arah = 1; } if (posX > hi) { posX = hi; arah = -1; }
        b.classList.toggle("kiri", arah < 0); b.style.left = posX + "%";
      }, 2200 + Math.random() * 1500));
    });
    app().querySelectorAll(".kartu-s.buka").forEach(function (k) { k.onclick = function () { tampilInfo(DAFTAR[+k.dataset.i]); }; });
    app().querySelector('[data-a="kembali"]').onclick = function () { hentikanKebun(); kembali(); };
    app().querySelector('[data-a="main"]').onclick = function () { pilihPemain(kembali); };
    window.scrollTo(0, 0);
  }

  // ---------- game: Lari Sahabat ----------
  function pilihPemain(kembali) {
    hentikanKebun();
    if (!(D.tiket > 0) && !test) {
      var m = el('<div class="modal" role="dialog" aria-modal="true" aria-label="Jendela"><div class="isi"><h2>Tiketnya habis</h2><p>Yuk setoran mengaji dulu. Setiap selesai setoran, kamu dapat 1 tiket main! 🎟️</p><button class="btn besar">Oke, mengaji dulu</button></div></div>');
      document.body.appendChild(m); m.querySelector(".btn").onclick = function () { m.remove(); kebun(kembali); }; return;
    }
    var pilihan = [KIKO].concat(terbuka());
    var h = '<div class="kebun"><header class="atas"><button class="ik" data-a="kembali" aria-label="Kembali">←</button><div class="logo">Pilih <b>Pelari</b></div><span class="pill-bintang">🎟️ ' + D.tiket + '</span></header>' +
      '<p class="small">Ketuk layar untuk melompat. Ambil gelembung huruf yang diminta!</p><div class="koleksi pilih">' +
      pilihan.map(function (x, i) { return '<button class="kartu-s buka" data-i="' + i + '">' + sprite(x, 96) + '<span class="nm">' + esc(x.nama) + '</span></button>'; }).join("") + '</div></div>';
    app().innerHTML = h;
    app().querySelector('[data-a="kembali"]').onclick = function () { kebun(kembali); };
    app().querySelectorAll(".kartu-s").forEach(function (k) { k.onclick = function () { mainLari(pilihan[+k.dataset.i], kembali); }; });
  }

  function hurufLatihan() { // suku kata tunggal dari tangga yang sudah lulus (paling sedikit tangga 1)
    var t = ngaji().tangga || {}, set = {};
    semuaTangga().forEach(function (tg, i) {
      if (!(t[tg.id] && t[tg.id].lulus) && i > 0) return;
      tg.baris.forEach(function (b) { b.ar.split(" ").forEach(function (s, k) { set[s] = b.lat.split(" ")[k] || ""; }); });
    });
    var a = Object.keys(set).map(function (k) { return { ar: k, lat: set[k] }; });
    return a.length >= 2 ? a : [{ ar: "أَ", lat: "a" }, { ar: "بَ", lat: "ba" }];
  }

  function mainLari(pemain, kembali) {
    if (!test) { D.tiket = Math.max(0, D.tiket - 1); simpan(); }
    var huruf = hurufLatihan();
    app().innerHTML = '<div class="lari"><canvas></canvas><div class="lari-hud"><button class="ik" data-a="keluar" aria-label="Keluar">✕</button>' +
      '<div class="target">Ambil <span class="ar"></span></div><div class="skor">⭐ <b>0</b></div></div><div class="lari-waktu"><b></b></div>' +
      '<div class="lari-mulai"><div class="lm-isi">' + sprite(pemain, 120) + '<p>Ketuk layar untuk melompat!</p><button class="btn besar">Mulai!</button></div></div></div>';
    var root = app().querySelector(".lari"), cv = root.querySelector("canvas"), ctx = cv.getContext("2d");
    var elTarget = root.querySelector(".target .ar"), elSkor = root.querySelector(".skor b"), elWaktu = root.querySelector(".lari-waktu b");
    var img = new Image(); img.src = pemain.gambar || IMG + pemain.id + ".webp";
    var W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    function ukur() { W = root.clientWidth; H = root.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    ukur(); window.addEventListener("resize", ukur);
    var DURASI = test ? 6 : 45, mulai = 0, jalanG = false, selesaiG = false;
    var tanah = function () { return H * 0.78; };
    var P = { y: 0, vy: 0, ukuran: 0, kedip: 0 };
    var benda = [], skor = 0, ambil = [], target = null, benarTarget = 0, jarakB = 0, jarakR = 0, geser = 0, partikel = [];
    function pilihTarget() { var lama = target; do { target = huruf[Math.floor(Math.random() * huruf.length)]; } while (huruf.length > 1 && lama && target.ar === lama.ar); elTarget.textContent = target.ar; elTarget.parentNode.classList.remove("ganti"); void elTarget.offsetWidth; elTarget.parentNode.classList.add("ganti"); benarTarget = 0; }
    pilihTarget();
    function lompat() { if (!jalanG) return; if (P.y >= -2) { P.vy = -H * 1.55; nada([500], 0.08, 0.06); } }
    root.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; lompat(); });
    var kunci = function (e) { if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); lompat(); } };
    document.addEventListener("keydown", kunci);
    function keluar() { selesaiG = true; document.removeEventListener("keydown", kunci); window.removeEventListener("resize", ukur); kebun(kembali); }
    root.querySelector('[data-a="keluar"]').onclick = keluar;
    root.querySelector(".lari-mulai .btn").onclick = function () { root.querySelector(".lari-mulai").remove(); jalanG = true; mulai = performance.now(); last = mulai; requestAnimationFrame(langkah); };
    var last = 0, frame = 0;
    function tambahBenda(kecepatan) {
      jarakB -= kecepatan; jarakR -= kecepatan;
      if (jarakB <= 0) {
        var benar = Math.random() < 0.55, h2 = benar ? target : huruf[Math.floor(Math.random() * huruf.length)];
        if (!benar && h2.ar === target.ar) h2 = huruf[(huruf.indexOf(h2) + 1) % huruf.length];
        benda.push({ t: "g", x: W + 40, y: tanah() - (Math.random() < 0.5 ? H * 0.12 : H * 0.36), h: h2, benar: h2.ar === target.ar, r: Math.max(30, Math.min(W, H) * 0.075), fase: Math.random() * 6 });
        jarakB = W * (0.32 + Math.random() * 0.25);
      }
      if (jarakR <= 0) { benda.push({ t: "b", x: W + 40, w: Math.max(34, H * 0.07), hgt: Math.max(26, H * 0.06), jenis: Math.random() < 0.5 ? "batu" : "semak" }); jarakR = W * (0.55 + Math.random() * 0.5); }
    }
    function langkah(now) {
      if (selesaiG) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var sisa = Math.max(0, DURASI - (now - mulai) / 1000);
      elWaktu.style.width = (sisa / DURASI * 100) + "%";
      var kec = W * (0.32 + 0.12 * (1 - sisa / DURASI)) * dt;
      geser += kec;
      P.ukuran = Math.max(84, Math.min(H * 0.2, 150));
      P.vy += H * 4.2 * dt; P.y += P.vy * dt; if (P.y > 0) { P.y = 0; P.vy = 0; }
      if (P.kedip > 0) P.kedip -= dt;
      tambahBenda(kec);
      var px = W * 0.2, py = tanah() + P.y, pr = P.ukuran * 0.32;
      benda.forEach(function (b) {
        b.x -= kec;
        if (b.t === "g" && !b.kena) {
          var by = b.y + Math.sin(now / 400 + b.fase) * 8, dx = b.x - px, dy = by - (py - P.ukuran * 0.45);
          if (dx * dx + dy * dy < (b.r + pr) * (b.r + pr)) {
            b.kena = true;
            if (b.benar) { skor++; ambil.push(b.h.ar); benarTarget++; elSkor.textContent = skor; nada([784, 1047], 0.12, 0.12); ledak(b.x, by, true); if (benarTarget >= 4) pilihTarget(); }
            else { nada([330], 0.15, 0.08); ledak(b.x, by, false); }
          }
        }
        if (b.t === "b" && !b.kena && b.x < px + pr && b.x + b.w > px - pr && py > tanah() - b.hgt + 4) { b.kena = true; P.kedip = 1; nada([200, 160], 0.15, 0.08); }
      });
      benda = benda.filter(function (b) { return b.x > -80 && !(b.t === "g" && b.kena && b.hilang > 1); });
      gambar(now, px, py);
      if (sisa <= 0) return akhir();
      requestAnimationFrame(langkah);
    }
    function ledak(x, y, baik) { for (var i = 0; i < 14; i++) partikel.push({ x: x, y: y, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.8) * 300, umur: 0.7, w: baik ? ["#FFC94A", "#46C28F", "#FF8A3D"][i % 3] : "#B8C4D6" }); }
    function awan(x, y, s) { ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.arc(x, y, 18 * s, 0, 7); ctx.arc(x + 22 * s, y - 10 * s, 22 * s, 0, 7); ctx.arc(x + 46 * s, y, 18 * s, 0, 7); ctx.fill(); }
    function gambar(now, px, py) {
      var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5BB9F7"); g.addColorStop(0.7, "#BFE7FF"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#FFE066"; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.14, Math.min(W, H) * 0.06, 0, 7); ctx.fill();
      for (var i = 0; i < 4; i++) awan(((i * W * 0.4 - geser * 0.1) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.2, H * (0.12 + (i % 2) * 0.1), 1 + (i % 2) * 0.3);
      [["#8EDB9F", 0.25, 0.62, 0.18], ["#5CC77F", 0.5, 0.7, 0.12]].forEach(function (L) {
        ctx.fillStyle = L[0]; ctx.beginPath(); ctx.moveTo(0, H);
        for (var x = 0; x <= W + 20; x += 20) ctx.lineTo(x, H * L[2] - Math.sin((x + geser * L[1]) / (W * 0.25)) * H * L[3] * 0.5 - H * L[3] * 0.3);
        ctx.lineTo(W, H); ctx.fill();
      });
      ctx.fillStyle = "#7BC86C"; ctx.fillRect(0, tanah(), W, H - tanah());
      ctx.fillStyle = "#C98B4F"; ctx.fillRect(0, tanah() + H * 0.06, W, H);
      ctx.fillStyle = "#5FB053"; for (var x = -((geser) % 40); x < W; x += 40) { ctx.beginPath(); ctx.arc(x, tanah() + 2, 9, Math.PI, 0); ctx.fill(); }
      benda.forEach(function (b) {
        if (b.t === "b") {
          var yb = tanah();
          if (b.jenis === "batu") { ctx.fillStyle = "#9AA3B5"; ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, yb - b.hgt / 2 + 4, b.w / 2, b.hgt / 2 + 4, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#B8C0CF"; ctx.beginPath(); ctx.ellipse(b.x + b.w * 0.4, yb - b.hgt * 0.65, b.w * 0.18, b.hgt * 0.15, 0, 0, 7); ctx.fill(); }
          else { ctx.fillStyle = "#3E9B5A"; [0, 0.5, 1].forEach(function (k) { ctx.beginPath(); ctx.arc(b.x + b.w * k, yb - b.hgt * 0.4, b.hgt * 0.55, 0, 7); ctx.fill(); }); ctx.fillStyle = "#FF6FA8"; ctx.beginPath(); ctx.arc(b.x + b.w * 0.3, yb - b.hgt * 0.7, 4, 0, 7); ctx.fill(); }
        } else {
          var by = b.y + Math.sin(now / 400 + b.fase) * 8;
          if (b.kena) { b.hilang = (b.hilang || 0) + 0.06; ctx.globalAlpha = Math.max(0, 1 - b.hilang); }
          var r = b.r * (b.kena ? 1 + (b.hilang || 0) * 0.6 : 1);
          var gg = ctx.createRadialGradient(b.x - r * 0.3, by - r * 0.3, r * 0.1, b.x, by, r);
          gg.addColorStop(0, "rgba(255,255,255,.95)"); gg.addColorStop(1, ["rgba(255,201,74,.85)", "rgba(124,196,244,.85)", "rgba(245,138,181,.85)", "rgba(155,107,242,.8)"][b.h.ar.charCodeAt(0) % 4]);
          ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(b.x, by, r, 0, 7); ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 3; ctx.stroke();
          ctx.fillStyle = "#1B2A55"; ctx.font = '700 ' + Math.round(r * 0.95) + 'px "Naskh ATQ","Noto Naskh Arabic",serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.direction = "rtl";
          ctx.fillText(b.h.ar, b.x, by + r * 0.08); ctx.direction = "ltr"; ctx.globalAlpha = 1;
        }
      });
      // bayangan + pemain
      ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.beginPath(); ctx.ellipse(px, tanah() + 4, P.ukuran * 0.3 * (1 + P.y / H), 7, 0, 0, 7); ctx.fill();
      if (!(P.kedip > 0 && Math.floor(now / 90) % 2)) {
        var s = P.ukuran;
        if (img.complete && img.naturalWidth) {
          if (pemain.gambar) { var bob = Math.abs(Math.sin(now / 120)) * 6; var r2 = img.naturalWidth / img.naturalHeight; ctx.drawImage(img, px - s * r2 / 2 * 0.8, py - s * 0.8 - bob, s * r2 * 0.8, s * 0.8); }
          else { frame = Math.floor(now / 45) % 16; ctx.drawImage(img, frame * 256, 0, 256, 256, px - s / 2, py - s * 0.86, s, s); }
        }
      }
      partikel.forEach(function (p) { p.umur -= 0.016; p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.vy += 600 * 0.016; ctx.globalAlpha = Math.max(0, p.umur / 0.7); ctx.fillStyle = p.w; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1; partikel = partikel.filter(function (p) { return p.umur > 0; });
    }
    function akhir() {
      selesaiG = true; document.removeEventListener("keydown", kunci);
      var rekorBaru = skor > (D.rekor || 0); if (rekorBaru) { D.rekor = skor; simpan(); }
      nada([523, 659, 784, 1047], 0.2); if (skor) konfeti(40);
      var unik = ambil.filter(function (a, i) { return ambil.indexOf(a) === i; });
      var m = el('<div class="lari-akhir"><div class="la-isi">' + sprite(pemain, 130) + '<h2>' + (skor ? "Hebat!" : "Ayo coba lagi!") + '</h2><p class="la-skor">⭐ ' + skor + (rekorBaru && skor ? ' <small>Rekor baru!</small>' : '') + '</p>' +
        (unik.length ? '<p>Huruf yang kamu ambil:</p><p class="la-huruf">' + unik.map(function (a) { return '<span class="ar">' + esc(a) + '</span>'; }).join("") + '</p>' : '') +
        '<div class="tombol">' + ((D.tiket > 0 || test) ? '<button class="btn besar" data-a="lagi">Main lagi 🎟️ ' + D.tiket + '</button>' : '<button class="btn besar" data-a="ngaji">Mengaji dulu, yuk</button>') +
        '<button class="btn" data-a="kebun">🌳 Kebun</button></div></div></div>');
      root.appendChild(m);
      var lagi = m.querySelector('[data-a="lagi"]'); if (lagi) lagi.onclick = function () { window.removeEventListener("resize", ukur); mainLari(pemain, kembali); };
      var ng = m.querySelector('[data-a="ngaji"]'); if (ng) ng.onclick = function () { window.removeEventListener("resize", ukur); kembali(); };
      m.querySelector('[data-a="kebun"]').onclick = function () { window.removeEventListener("resize", ukur); kebun(kembali); };
    }
  }

  window.SAHABAT = { setelahSetoran: setelahSetoran, kartuBeranda: kartuBeranda, pintu: pintu, sertifikat: sertifikat, kebun: kebun, hentikan: hentikanKebun, daftar: DAFTAR, _data: function () { return D; } };
  // Tombol Escape menutup jendela teratas: lewat tombol Tutup, atau tombol satu-satunya di jendela itu.
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var semua = document.querySelectorAll(".modal");
    var m = semua[semua.length - 1];
    if (!m) return;
    var t = m.querySelector('.tutup-m, [aria-label="Tutup"]');
    var tombol = m.querySelectorAll("button");
    if (!t && tombol.length === 1) t = tombol[0];
    if (t) { e.preventDefault(); t.click(); }
  });
})();
