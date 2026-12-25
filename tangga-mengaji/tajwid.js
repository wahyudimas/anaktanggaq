/* Tangga Tajwid — belajar hukum tajwid bertahap: penjelasan singkat, contoh ayat yang disorot,
   dengar bacaan qari, lalu kuis. Isi dari isi-tajwid.js (dibuat tools/tajwid/buat-isi-tajwid.py).
   Pendamping belajar, bukan pengganti guru. Tidak memakai mikrofon dan tidak mengirim data apa pun.
   Simpanan: localStorage "atq-tajwid-v1" = {v:1, p:{<id>:{b:bintang, n:kali}}, panduan:bool} */
(function () {
  "use strict";
  var ISI = window.TAJWID_ISI, app = document.getElementById("app");
  var KEY = "atq-tajwid-v1", test = /[?&]test=1/.test(location.search);
  var EA = "https://everyayah.com/data/Husary_128kbps/";
  var NAMA = {}; ((window.HAFIZH_ISI || {}).surat || []).forEach(function (s) { NAMA[s.no] = s.nama; });
  var GRUP = {}; ISI.grup.forEach(function (g) { GRUP[g.id] = g; });
  var PEL = {}; ISI.pelajaran.forEach(function (p, i) { PEL[p.id] = p; p.no = i + 1; });

  function muat() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {} return { v: 1, p: {} }; }
  var S = muat();
  function simpan() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function acak(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pad(n) { return ("00" + n).slice(-3); }
  function bintang(n) { return "★★★".slice(0, n) + "☆☆☆".slice(0, 3 - n); }
  function nLulus() { return ISI.pelajaran.filter(function (p) { return S.p[p.id]; }).length; }
  function rujuk(c) { return (NAMA[c.s] || "Surat " + c.s) + " : " + c.a; }

  // ---------- suara ----------
  var au = null, tombolAktif = null;
  function diam() { if (au) { au.pause(); au = null; } if (tombolAktif) { tombolAktif.classList.remove("main"); tombolAktif = null; } }
  function dengar(c, tombol, info) {
    var sama = tombolAktif === tombol; diam(); if (sama) return;
    au = new Audio(EA + pad(c.s) + pad(c.a) + ".mp3"); tombolAktif = tombol; tombol.classList.add("main");
    var a = au;
    a.onended = function () { if (au === a) diam(); };
    a.onerror = function () { if (au === a) diam(); if (info) info.textContent = "Suara belum bisa diputar. Coba cek internetnya ya."; };
    var p = a.play(); if (p && p.catch) p.catch(function () { a.onerror(); });
  }
  var actx = null;
  function bunyi(benar) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var t = actx.currentTime;
      (benar ? [660, 880] : [220]).forEach(function (f, i) {
        var o = actx.createOscillator(), g = actx.createGain(); o.type = benar ? "triangle" : "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.11); g.gain.exponentialRampToValueAtTime(0.16, t + i * 0.11 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.11 + 0.22);
        o.connect(g); g.connect(actx.destination); o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.25);
      });
    } catch (e) {}
  }

  function konfeti(n) {
    if (test || (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches)) return;
    var warna = ["#FF8A3D", "#FFC94A", "#46C28F", "#3FA9F5", "#F25CA2", "#9B6BF2"], box = el('<div class="konfeti" aria-hidden="true"></div>');
    for (var i = 0; i < n; i++) {
      var p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%"; p.style.background = warna[i % warna.length];
      p.style.animationDelay = Math.random() * 0.25 + "s";
      p.style.setProperty("--x", (Math.random() * 120 - 60) + "px"); p.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2400);
  }

  // ---------- potongan tampilan ----------
  function ayatHtml(c, sorot) {
    var h = '<p class="tj-ayat" dir="rtl" lang="ar">' + (c.potong[0] ? '<span class="tj-titik">…</span> ' : '');
    h += c.kata.map(function (k, i) {
      var di = sorot !== false && i >= c.i && i < c.i + c.n;
      return (di && i === c.i ? '<mark>' : '') + esc(k) + (di && i === c.i + c.n - 1 ? '</mark>' : '');
    }).join(" ");
    return h + (c.potong[1] ? ' <span class="tj-titik">…</span>' : '') + '</p>';
  }
  function hurufHtml(t) {
    if (!t) return "";
    if (/[a-z]{3}/i.test(t)) return '<p class="tj-huruf-teks">' + esc(t) + '</p>';
    return '<div class="tj-huruf" dir="rtl" lang="ar">' + t.split(" ").map(function (x) { return x === "·" || x === "+" ? '<i>' + x + '</i>' : '<span>' + esc(x) + '</span>'; }).join("") + '</div>';
  }
  function ketukan(p) {
    var m = (p.panjang || "").match(/\d/g); if (!m) return "";
    var maks = Math.max.apply(null, m.map(Number)), min = Math.min.apply(null, m.map(Number)), h = '<div class="tj-ketuk" aria-hidden="true">';
    for (var i = 1; i <= 6; i++) h += '<i class="' + (i <= min ? "isi" : i <= maks ? "boleh" : "") + '"></i>';
    return h + '</div>';
  }
  function kepala(judul, kembali) {
    return '<header class="atas"><button class="ik" data-a="kembali" aria-label="Kembali">←</button><div class="logo tj-judul">' + judul + '</div><div class="atas-k"><span class="pill-bintang">⭐ ' + nLulus() + '/' + ISI.pelajaran.length + '</span></div></header>';
  }

  // ---------- beranda ----------
  function berikutnya() { for (var i = 0; i < ISI.pelajaran.length; i++) if (!S.p[ISI.pelajaran[i].id]) return ISI.pelajaran[i]; return null; }
  function beranda() {
    diam();
    var n = nLulus(), brk = berikutnya();
    var h = '<div class="beranda tajwid"><header class="atas"><a class="ik" href="./" aria-label="Kembali ke Tangga Mengaji">←</a><div class="logo">Tangga <b>Tajwid</b></div>' +
      '<div class="atas-k"><span class="pill-bintang" title="Pelajaran selesai">⭐ ' + n + '</span>' +
      (window.SAHABAT ? '<button class="ik" data-a="kebun" aria-label="Kebun Sahabat">🦕</button>' : '') +
      '<button class="ik" data-a="panduan" aria-label="Cara pakai">?</button></div></header>' +
      '<section class="sambut tj-sambut"><div class="sambut-isi"><p class="salam">Yuk belajar tajwid</p>' +
      (brk ? '<h1>' + esc(brk.nama) + '</h1><p class="sub">⭐ ' + n + ' / ' + ISI.pelajaran.length + '</p><button class="btn besar" data-p="' + brk.id + '">▶ ' + (n ? "Lanjut" : "Mulai") + '</button>'
           : '<h1>Semua selesai! 🏆</h1><p class="sub">⭐ ' + n + ' / ' + ISI.pelajaran.length + '</p><button class="btn besar" data-a="campur">🎲 Kuis campur</button>') +
      '<div class="meter"><i style="width:' + Math.round(n / ISI.pelajaran.length * 100) + '%"></i></div></div>' +
      '<img class="kiko-sambut" src="../images/kiko/kiko-wave.webp" alt="Kiko melambai"></section>' +
      (window.SAHABAT ? window.SAHABAT.kartuBeranda() + window.SAHABAT.pintu("tajwid") : '') +
      '<div class="langkah-info"><span>📖 Baca</span><span>🔊 Dengar</span><span>🗣️ Tirukan</span><span>🧩 Kuis</span></div>' +
      (n >= 3 ? '<button class="kartu-qari" data-a="campur"><span class="kq-ikon">🎲</span><span class="kq-teks"><b>Kuis campur</b></span><span class="kq-ganti">Main</span></button>' : '');
    ISI.grup.forEach(function (g) {
      var pel = ISI.pelajaran.filter(function (p) { return p.g === g.id; });
      h += '<section class="tj-grup" style="--c:' + g.warna + '"><h2 class="judul-daftar">' + g.ikon + ' ' + esc(g.nama) + '</h2><ol class="daftar-surat">';
      pel.forEach(function (p) {
        var d = S.p[p.id];
        h += '<li><button class="surat" data-p="' + p.id + '"><span class="no">' + p.no + '</span><span class="tj-nama"><b>' + esc(p.nama) + '</b>' + (p.huruf && !/[a-z]{3}/i.test(p.huruf) ? '<small dir="rtl" lang="ar" class="tj-hk">' + esc(p.huruf) + '</small>' : '') + '</span>' +
          '<span class="tj-b' + (d ? " ada" : "") + '">' + (d ? bintang(d.b) : "▶") + '</span></button></li>';
      });
      h += '</ol></section>';
    });
    h += '<details class="tj-ringkas"><summary>📋 Ringkasan semua hukum</summary><ul class="tj-daftar-ringkas">' +
      ISI.pelajaran.filter(function (p) { return !p.tabel; }).map(function (p) {
        var arab = p.huruf && !/[a-z]{3}/i.test(p.huruf);
        return '<li style="--c:' + GRUP[p.g].warna + '"><b>' + esc(p.nama) + '</b>' + (p.huruf ? '<span' + (arab ? ' dir="rtl" lang="ar" class="ar-sel"' : ' class="tj-rh"') + '>' + esc(p.huruf) + '</span>' : '') +
          '<small>' + esc(p.cara.split(". ")[0].replace(/\.$/, "")) + (p.panjang && !/harakat/.test(p.cara.split(". ")[0]) ? " (" + esc(p.panjang) + ")" : "") + '.</small></li>';
      }).join("") + '</ul></details>' +
      '<p class="catatan ringkas">Pendamping, bukan pengganti guru mengaji.</p><details class="ortu sumber"><summary>Sumber</summary><p>Teks Al-Qur\'an: Tanzil Uthmani (tanzil.net). Bacaan: Syaikh Al-Husary (everyayah.com). Susunan materi mengikuti Tuhfatul Athfal (Al-Jamzuri) dan ringkasan tajwid riwayat Hafs.</p></details></div>';
    app.innerHTML = h; window.scrollTo(0, 0);
    app.querySelectorAll("[data-p]").forEach(function (b) { b.onclick = function () { pelajaran(PEL[b.dataset.p]); }; });
    var k = app.querySelector('[data-a="kebun"]'); if (k) k.onclick = function () { window.SAHABAT.kebun(beranda); };
    app.querySelector('[data-a="panduan"]').onclick = function () { panduan(); };
    app.querySelectorAll('[data-a="campur"]').forEach(function (c) { c.onclick = function () { kuis(null); }; });
    if (!S.panduan && !test) panduan();
  }

  function panduan() {
    var m = el('<div class="modal" role="dialog" aria-modal="true" aria-label="Jendela"><div class="isi"><img src="../lembar-kiko/img/kiko.webp" alt="" class="modal-kiko">' +
      '<h2>Cara belajar</h2><ul class="cara"><li><span>📖</span>Baca aturannya</li><li><span>🔊</span>Dengar contohnya</li><li><span>🗣️</span>Tirukan</li><li><span>🧩</span>Jawab kuis</li></ul>' +
      '<details class="ortu"><summary>Untuk Ayah Bunda</summary><p>Halaman ini membantu anak mengenali hukum tajwid, bukan menilai bacaannya. Bacaan tetap dikoreksi guru.</p></details>' +
      '<button class="btn besar">Siap!</button></div></div>');
    m.querySelector("button").onclick = function () { S.panduan = true; simpan(); m.remove(); };
    document.body.appendChild(m);
  }

  // ---------- pelajaran ----------
  function pelajaran(p) {
    diam();
    var g = GRUP[p.g], t = p.cara.indexOf(". "), kal = t < 0 ? [p.cara, ""] : [p.cara.slice(0, t + 1), p.cara.slice(t + 2)];
    var h = '<div class="beranda tajwid tj-pel" style="--c:' + g.warna + '">' + kepala(esc(g.nama)) +
      '<section class="tj-kartu utama"><span class="tj-pita">' + g.ikon + ' Pelajaran ' + p.no + '</span><h1>' + esc(p.nama) + '</h1><p class="tj-inti">' + esc(p.inti) + '</p>' + hurufHtml(p.huruf) + '</section>' +
      '<section class="tj-kartu"><h2>🗣️ Cara baca</h2><p>' + esc(kal[0]) + '</p>' +
      (p.panjang ? '<div class="tj-panjang"><b>Panjang: ' + esc(p.panjang) + '</b>' + ketukan(p) + '</div>' : '') +
      (kal[1] || p.ingat ? '<details class="ortu"><summary>💡 Lebih lanjut</summary><p>' + esc((kal[1] ? kal[1] + " " : "") + (p.ingat || "")) + '</p></details>' : '') + '</section>';
    if (p.tabel) {
      h += '<section class="tj-kartu"><h2>📋 Daftar</h2><ul class="tj-tabel">' + p.tabel.map(function (r) {
        var arab = /[\u0600-\u06FF]/.test(r[0]);
        return '<li><span class="tj-tanda' + (arab ? " ar-sel" : "") + '"' + (arab ? ' dir="rtl" lang="ar"' : '') + '>' + esc(r[0]) + '</span><span><b>' + esc(r[1]) + '</b><small>' + esc(r[2]) + '</small></span></li>';
      }).join("") + '</ul></section>';
    }
    if (p.contoh.length) {
      h += '<h2 class="judul-daftar">🔊 Dengar dan tirukan</h2><p class="tj-info small" aria-live="polite"></p>';
      p.contoh.forEach(function (c, i) {
        h += '<section class="tj-contoh">' + ayatHtml(c) + '<div class="tj-bawah"><button class="bulat tj-dengar" data-c="' + i + '" aria-label="Dengar ' + esc(rujuk(c)) + '">🔊</button><span><b>' + esc(c.ket) + '</b><small>' + esc(rujuk(c)) + '</small></span></div></section>';
      });
    }
    h += '<div class="tj-aksi"><button class="btn besar hijau" data-a="kuis">🧩 Mulai kuis</button>' + (S.p[p.id] ? '<p class="small">Nilai terbaikmu: ' + bintang(S.p[p.id].b) + '</p>' : '') + '</div></div>';
    app.innerHTML = h; window.scrollTo(0, 0);
    var info = app.querySelector(".tj-info");
    app.querySelector('[data-a="kembali"]').onclick = beranda;
    app.querySelectorAll(".tj-dengar").forEach(function (b) { b.onclick = function () { if (info) info.textContent = ""; dengar(p.contoh[+b.dataset.c], b, info); }; });
    app.querySelector('[data-a="kuis"]').onclick = function () { kuis(p); };
  }

  // ---------- kuis ----------
  // soal: {c: contoh | null, tanda: teks | null, tanya, benar: teks, pilihan: [teks], jelas}
  function soalContoh(p, c) {
    // pengecoh tidak boleh hukum yang juga berlaku pada kata yang sama (mis. الرحمن: syamsiyah sekaligus ra tebal)
    var kata = c.kata.slice(c.i, c.i + c.n).join(" ");
    var aman = function (x) { return x.id !== p.id && !x.tabel && (p.bukan || []).indexOf(x.id) < 0 && !x.contoh.some(function (d) { return d.kata.slice(d.i, d.i + d.n).join(" ") === kata; }); };
    var lain = acak(ISI.pelajaran.filter(function (x) { return x.g === p.g && aman(x); }));
    var cadangan = GRUP[p.g].pengecoh;
    if (lain.length < 2) lain = lain.concat(acak(ISI.pelajaran.filter(function (x) { return x.g !== p.g && (!cadangan || cadangan.indexOf(x.g) >= 0) && aman(x); })));
    return { c: c, tanya: "Hukum apa ini?", benar: p.nama, pilihan: acak([p.nama, lain[0].nama, lain[1].nama]), jelas: p.nama + ": " + c.ket + "." };
  }
  function soalTabel(p, r) {
    var lain = acak(p.tabel.filter(function (x) { return x !== r; }));
    return { tanda: r[0], tanya: p.tanya, benar: r[1], pilihan: acak([r[1], lain[0][1], lain[1][1]]), jelas: r[1] + ": " + r[2] };
  }
  function susunSoal(p) {
    var s = [];
    if (p) {
      if (p.tabel) s = p.tabel.map(function (r) { return soalTabel(p, r); });
      else {
        s = p.contoh.map(function (c) { return soalContoh(p, c); });
        // tambah contoh dari pelajaran lain di kelompok yang sama supaya anak belajar membedakan
        var teman = ISI.pelajaran.filter(function (x) { return x.g === p.g && x.id !== p.id && !x.tabel && x.contoh.length; });
        acak(teman).slice(0, 2).forEach(function (x) { s.push(soalContoh(x, acak(x.contoh)[0])); });
      }
      return acak(s).slice(0, 6);
    }
    ISI.pelajaran.filter(function (x) { return S.p[x.id]; }).forEach(function (x) {
      if (x.tabel) x.tabel.forEach(function (r) { s.push(soalTabel(x, r)); });
      else x.contoh.forEach(function (c) { s.push(soalContoh(x, c)); });
    });
    return acak(s).slice(0, 8);
  }
  function kuis(p) {
    diam();
    var soal = susunSoal(p), i = 0, benar = 0, g = p ? GRUP[p.g] : { warna: "#7A6BF2", ikon: "🎲" };
    function tampil() {
      var q = soal[i], arab = q.tanda && /[\u0600-\u06FF]/.test(q.tanda);
      var h = '<div class="beranda tajwid tj-kuis" style="--c:' + g.warna + '">' + kepala(p ? esc(p.nama) : "Kuis campur") +
        '<div class="meter tj-meter"><i style="width:' + Math.round(i / soal.length * 100) + '%"></i></div><p class="tj-nomor">Soal ' + (i + 1) + ' dari ' + soal.length + '</p>' +
        '<section class="tj-contoh soal">' + (q.c ? ayatHtml(q.c) + '<div class="tj-bawah"><button class="bulat tj-dengar" aria-label="Dengar ayat">🔊</button><span><small>' + esc(rujuk(q.c)) + '</small></span></div>'
          : '<p class="tj-tanda besar' + (arab ? " ar-sel" : "") + '"' + (arab ? ' dir="rtl" lang="ar"' : '') + '>' + esc(q.tanda) + '</p>') + '</section>' +
        '<h2 class="tj-tanya">' + esc(q.tanya) + '</h2><div class="tj-pilih">' + q.pilihan.map(function (o) { return '<button class="btn tj-opsi">' + esc(o) + '</button>'; }).join("") + '</div>' +
        '<div class="tj-jawab" aria-live="polite"></div></div>';
      app.innerHTML = h; window.scrollTo(0, 0);
      app.querySelector('[data-a="kembali"]').onclick = function () { p ? pelajaran(p) : beranda(); };
      var d = app.querySelector(".tj-dengar"); if (d) d.onclick = function () { dengar(q.c, d, null); };
      var kotak = app.querySelector(".tj-jawab"), sudah = false;
      app.querySelectorAll(".tj-opsi").forEach(function (b) {
        b.onclick = function () {
          if (sudah) return; sudah = true;
          var ok = b.textContent === q.benar; if (ok) benar++; bunyi(ok);
          app.querySelectorAll(".tj-opsi").forEach(function (x) { x.disabled = true; if (x.textContent === q.benar) x.classList.add("betul"); });
          if (!ok) b.classList.add("salah");
          kotak.innerHTML = '<div class="tj-umpan ' + (ok ? "ok" : "no") + '"><b>' + (ok ? "Betul! 🎉" : "Belum tepat") + '</b><p>' + esc(q.jelas) + '</p><button class="btn besar" data-a="lanjut">' + (i + 1 < soal.length ? "Lanjut ▶" : "Lihat hasil ▶") + '</button></div>';
          kotak.querySelector("button").onclick = function () { diam(); i++; i < soal.length ? tampil() : hasil(); };
          kotak.scrollIntoView({ block: "nearest", behavior: test ? "auto" : "smooth" });
        };
      });
    }
    function hasil() {
      var persen = benar / soal.length, b = persen === 1 ? 3 : persen >= 0.8 ? 2 : persen >= 0.6 ? 1 : 0, baru = false;
      if (p && b > 0) {
        var d = S.p[p.id]; baru = !d;
        S.p[p.id] = { b: Math.max(b, d ? d.b : 0), n: (d ? d.n : 0) + 1 }; simpan();
      }
      var brk = berikutnya();
      app.innerHTML = '<div class="beranda tajwid tj-hasil" style="--c:' + g.warna + '">' + kepala(p ? esc(p.nama) : "Kuis campur") +
        '<section class="tj-kartu utama tengah"><img class="tj-kiko" src="../images/kiko/kiko-wave.webp" alt=""><p class="tj-bintang-besar">' + bintang(b) + '</p>' +
        '<h1>' + (b === 3 ? "Sempurna!" : b > 0 ? "Bagus!" : "Yuk coba lagi") + '</h1><p>✅ ' + benar + ' / ' + soal.length + '</p>' +
         '</section>' +
        '<div class="tj-aksi">' + (p && b > 0 && brk ? '<button class="btn besar hijau" data-a="next">▶ Lanjut: ' + esc(brk.nama) + '</button>' : '') +
        (!brk && window.SAHABAT ? '<button class="btn besar hijau" data-a="sertif">🏅 Sertifikat</button>' : '') + '<button class="btn" data-a="ulang">🔁 Ulangi kuis</button>' + (p ? '<button class="btn" data-a="baca">📖 Baca lagi</button>' : '') + '<button class="btn polos" data-a="kembali2">Daftar pelajaran</button></div></div>';
      window.scrollTo(0, 0);
      app.querySelector('[data-a="kembali"]').onclick = beranda;
      app.querySelector('[data-a="kembali2"]').onclick = beranda;
      app.querySelector('[data-a="ulang"]').onclick = function () { kuis(p); };
      var sf = app.querySelector('[data-a="sertif"]'); if (sf) sf.onclick = function () { window.SAHABAT.sertifikat({ judul: "Lulus " + ISI.pelajaran.length + " pelajaran tajwid", dari: "Tangga Tajwid" }); };
      var nx = app.querySelector('[data-a="next"]'); if (nx) nx.onclick = function () { pelajaran(brk); };
      var bc = app.querySelector('[data-a="baca"]'); if (bc) bc.onclick = function () { pelajaran(p); };
      if (b > 0) konfeti(b * 16);
      if (baru && window.SAHABAT) window.SAHABAT.setelahSetoran();
    }
    if (!soal.length) return beranda();
    tampil();
  }

  window.__tajwid = { S: function () { return S; }, pelajaran: function (id) { pelajaran(PEL[id]); }, kuis: function (id) { kuis(id ? PEL[id] : null); }, beranda: beranda };
  beranda();
})();
