/* Penilai suara Tangga Mengaji (tahap 2): model kecil pengenal suku kata hijaiyah.
 * - Model: encoder Whisper-base Quran (tarteel-ai, Apache-2.0) + kepala 84 kelas
 *   (28 huruf x fathah/kasrah/dhammah), dilatih dengan rekaman santri MTs/MA
 *   (dataset Reinjin/Pelafalan_Huruf_Hijaiyah, AFL-3.0). Skrip: tools/penilai-suara/.
 * - Semua berjalan di HP/laptop. Suara anak TIDAK dikirim ke mana pun.
 * - Model (±22 MB) diunduh sekali saat pertama membuka tangga, lalu disimpan di cache browser.
 * Kontrak: window.PENILAI_MODEL(pcm16k: Float32Array, baris {ar, lat}) -> Promise<{skor 0..1, pesan?, suara?}>
 *   suara = nama klip Kiko di suara/ (belum-dengar, salah-huruf, hampir, kurang) bila belum lulus; pesan = tulisan rinci.
 */
(function () {
  "use strict";
  var ORT_VER = "1.31.1";
  var ORT_URL = "https://cdn.jsdelivr.net/npm/onnxruntime-web@" + ORT_VER + "/dist/";
  var MODEL_URL = "model/penilai-hijaiyah-v2.onnx";
  var MEL_URL = "model/mel-80x201.bin";
  var CACHE = "tangga-mengaji-penilai-v2";
  var AMBANG = 0.10;     // peluang minimal suku kata yang diharapkan; dilonggarkan dari 0.25 (lihat tools/penilai-suara/HASIL.md)
  var SR = 16000, N_SAMPEL = 32000, N_FFT = 400, HOP = 160, N_MEL = 80, N_FRAME = 200;

  // urutan kelas = urutan pelatihan
  var HURUF = "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي".split(" ");
  var LATIN = ["a", "ba", "ta", "tsa", "ja", "ḥa", "kha", "da", "dza", "ra", "za", "sa", "sya", "ṣa", "ḍa", "ṭa", "ẓa", "‘a", "gha", "fa", "qa", "ka", "la", "ma", "na", "ha", "wa", "ya"];
  var SAMA = { "أ": "ا", "إ": "ا", "ء": "ا", "آ": "ا" };
  var HARAKAT = { "َ": 0, "ً": 0, "ِ": 1, "ٍ": 1, "ُ": 2, "ٌ": 2 };
  var VOKAL = ["a", "i", "u"];

  function kelasDari(suku) {
    var h = -1, v = -1;
    for (var i = 0; i < suku.length; i++) {
      var c = SAMA[suku[i]] || suku[i];
      var k = HURUF.indexOf(c);
      if (k >= 0 && h < 0) h = k;
      if (HARAKAT[c] != null) v = HARAKAT[c];
    }
    return h < 0 || v < 0 ? -1 : h * 3 + v;
  }
  function namaKelas(k) { var l = LATIN[(k / 3) | 0]; return l.slice(0, -1) + VOKAL[k % 3]; }

  // ---------- muat model ----------
  var siap = null, sesi = null, melF = null, status = { tahap: "belum", persen: 0 };
  window.PENILAI_STATUS = status;
  function kabar() { try { window.dispatchEvent(new CustomEvent("penilai-status", { detail: status })); } catch (e) {} }

  function ambil(url, besar) {
    var dariCache = window.caches ? caches.open(CACHE).then(function (c) { return c.match(url).then(function (r) { return { c: c, r: r }; }); }).catch(function () { return {}; }) : Promise.resolve({});
    return dariCache.then(function (o) {
      if (o.r) return o.r.arrayBuffer();
      return fetch(url).then(function (res) {
        if (!res.ok) throw new Error("unduh gagal " + res.status);
        var total = +res.headers.get("content-length") || besar || 0;
        if (!res.body || !res.body.getReader) return res.arrayBuffer();
        var rd = res.body.getReader(), bag = [], n = 0;
        return (function baca() {
          return rd.read().then(function (x) {
            if (x.done) return;
            bag.push(x.value); n += x.value.length;
            if (besar) { status.persen = total ? Math.min(99, Math.round(n * 100 / total)) : 0; kabar(); }
            return baca();
          });
        })().then(function () {
          var buf = new Uint8Array(n), p = 0;
          bag.forEach(function (b) { buf.set(b, p); p += b.length; });
          if (o.c) o.c.put(url, new Response(buf.slice(0))).catch(function () {});
          return buf.buffer;
        });
      });
    });
  }
  function muatSkrip(src) {
    return new Promise(function (ok, gagal) {
      var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = gagal; document.head.appendChild(s);
    });
  }
  function muat() {
    if (siap) return siap;
    status.tahap = "unduh"; status.persen = 0; kabar();
    siap = Promise.all([
      window.ort ? Promise.resolve() : muatSkrip(ORT_URL + "ort.wasm.min.js"),
      ambil(MODEL_URL, 22000000),
      ambil(MEL_URL)
    ]).then(function (r) {
      melF = new Float32Array(r[2]);
      ort.env.wasm.wasmPaths = ORT_URL;
      ort.env.wasm.numThreads = 1;
      return ort.InferenceSession.create(r[1], { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
    }).then(function (s) {
      sesi = s; status.tahap = "siap"; status.persen = 100; kabar();
      return s;
    }).catch(function (e) {
      siap = null; status.tahap = "gagal"; status.galat = String(e && e.message || e); kabar();
      throw e;
    });
    return siap;
  }

  // ---------- log-mel ala Whisper (n_fft 400, hop 160, 80 mel) ----------
  var COS = null, SIN = null, HANN = null;
  function siapkanDFT() {
    if (COS) return;
    var nb = N_FFT / 2 + 1; COS = new Float32Array(nb * N_FFT); SIN = new Float32Array(nb * N_FFT); HANN = new Float32Array(N_FFT);
    for (var n = 0; n < N_FFT; n++) HANN[n] = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / N_FFT);
    for (var k = 0; k < nb; k++) for (n = 0; n < N_FFT; n++) { var a = 2 * Math.PI * k * n / N_FFT; COS[k * N_FFT + n] = Math.cos(a); SIN[k * N_FFT + n] = Math.sin(a); }
  }
  function logMel(x) { // x: Float32Array panjang N_SAMPEL
    siapkanDFT();
    var nb = N_FFT / 2 + 1, half = N_FFT / 2, L = x.length;
    var pad = new Float32Array(L + N_FFT);
    for (var i = 0; i < pad.length; i++) { var j = i - half; if (j < 0) j = -j; else if (j >= L) j = 2 * (L - 1) - j; pad[i] = x[j]; }
    var out = new Float32Array(N_MEL * N_FRAME), fr = new Float32Array(N_FFT), pw = new Float32Array(nb), mx = -Infinity;
    for (var t = 0; t < N_FRAME; t++) {
      var o = t * HOP;
      for (i = 0; i < N_FFT; i++) fr[i] = pad[o + i] * HANN[i];
      for (var k = 0; k < nb; k++) {
        var re = 0, im = 0, b = k * N_FFT;
        for (i = 0; i < N_FFT; i++) { re += fr[i] * COS[b + i]; im -= fr[i] * SIN[b + i]; }
        pw[k] = re * re + im * im;
      }
      for (var m = 0; m < N_MEL; m++) {
        var s = 0;
        for (k = 0; k < nb; k++) s += pw[k] * melF[k * N_MEL + m];
        var v = Math.log10(Math.max(s, 1e-10));
        out[m * N_FRAME + t] = v; if (v > mx) mx = v;
      }
    }
    for (i = 0; i < out.length; i++) out[i] = (Math.max(out[i], mx - 8) + 4) / 4;
    return out;
  }

  // ---------- potong suara jadi suku kata ----------
  function rmsGeser(a, w) {
    var out = new Float32Array(a.length), s = 0, h = w >> 1;
    var sq = new Float64Array(a.length + 1);
    for (var i = 0; i < a.length; i++) sq[i + 1] = sq[i] + a[i] * a[i];
    for (i = 0; i < a.length; i++) { var lo = Math.max(0, i - h), hi = Math.min(a.length, i + w - h); out[i] = Math.sqrt((sq[hi] - sq[lo]) / w); }
    return out;
  }
  // potongan bunyi: rentang [awal, akhir] sampel yang bersuara (jeda < 120 ms digabung)
  function cariPotongan(a) {
    var f = rmsGeser(a, 320), mx = 0;
    for (var i = 0; i < f.length; i++) if (f[i] > mx) mx = f[i];
    var thr = Math.max(mx * 0.08, 1e-4), seg = [], mulai = -1, akhir = -1;
    for (i = 0; i < f.length; i += 80) {
      if (f[i] > thr) { if (mulai < 0) mulai = i; akhir = i; }
      else if (mulai >= 0 && i - akhir > 0.12 * SR) { seg.push([mulai, akhir]); mulai = -1; }
    }
    if (mulai >= 0) seg.push([mulai, akhir]);
    return seg.filter(function (s) { return s[1] - s[0] > 0.06 * SR; });
  }
  function siapkanPotong(a, s, e) { // sama dengan trim() di skrip pelatihan
    s = Math.max(0, s - 1600); e = Math.min(a.length, e + 1600);
    var x = new Float32Array(N_SAMPEL); x.set(a.subarray(s, Math.min(e, s + N_SAMPEL)));
    return x;
  }

  function nilaiSuku(x) {
    var mel = logMel(x);
    return sesi.run({ mel: new ort.Tensor("float32", mel, [1, N_MEL, N_FRAME]) }).then(function (r) { return r.prob.data; });
  }

  // Pecah potongan panjang (beberapa suku kata tanpa jeda) di titik energi terendah.
  function pecah(a, seg, batas) {
    var f = rmsGeser(a, 480), hasil = [];
    (function bagi(s, e) {
      if (e - s <= batas * SR) { hasil.push([s, e]); return; }
      var lo = s + Math.round((e - s) * 0.25), hi = s + Math.round((e - s) * 0.75), m = lo;
      for (var i = lo; i < hi; i += 40) if (f[i] < f[m]) m = i;
      bagi(s, m); bagi(m, e);
    })(seg[0], seg[1]);
    return hasil.filter(function (x) { return x[1] - x[0] > 0.12 * SR; });
  }

  var MAKS_CALON = 14, DEKAT = 0.03;
  function teratas(x) { var b = 0; for (var k = 1; k < x.length; k++) if (x[k] > x[b]) b = k; return b; }
  // Seluruh ucapan didengar: suku kata yang diharapkan dicari berurutan di semua potongan bunyi.
  // Ucapan lain (mengulang, "eh", salah lalu membetulkan) tidak membuat gagal selama urutan yang benar ada.
  window.PENILAI_MODEL = function (pcm, baris) {
    var suku = String(baris.ar).split(/\s+/).filter(Boolean), harap = suku.map(kelasDari), n = harap.length;
    if (!pcm || harap.some(function (k) { return k < 0; })) return Promise.resolve({ skor: 1, lewati: true });
    return muat().then(function () {
      var seg = cariPotongan(pcm);
      if (!seg.length) return { skor: 0, suara: "belum-dengar", pesan: "Kiko belum dengar. Baca lebih keras, ya!" };
      var calon = [];
      seg.forEach(function (s) {
        calon.push(s);
        if (n > 1 && s[1] - s[0] > 0.75 * SR) pecah(pcm, s, 0.6).forEach(function (x) { calon.push(x); });
      });
      if (calon.length > MAKS_CALON) calon = calon.map(function (s, i) { return [s[0], s[1], i]; })
        .sort(function (a, b) { return (b[1] - b[0]) - (a[1] - a[0]); }).slice(0, MAKS_CALON).sort(function (a, b) { return a[2] - b[2]; });
      calon.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
      var pr = [];
      return calon.reduce(function (p, s) {
        return p.then(function () { return nilaiSuku(siapkanPotong(pcm, s[0], s[1])).then(function (x) { pr.push(Array.prototype.slice.call(x)); }); });
      }, Promise.resolve()).then(function () {
        // cari urutan: tiap suku kata cocok di potongan yang tidak tumpang-tindih dan berurutan.
        // Untuk baris >= 3 suku kata, satu suku kata boleh "hampir" (peluang >= DEKAT).
        var izinDekat = n >= 3 ? 1 : 0, terbaik = { j: 0, akhir: -1, dekat: 0 };
        var st = [{ j: 0, akhir: -1, dekat: 0 }];
        calon.forEach(function (c, ci) {
          var baru = [];
          st.forEach(function (q) {
            if (q.j >= n || c[0] < q.akhir) return;
            var pk = pr[ci][harap[q.j]];
            if (pk >= AMBANG || teratas(pr[ci]) === harap[q.j]) baru.push({ j: q.j + 1, akhir: c[1], dekat: q.dekat });
            else if (pk >= DEKAT && q.dekat < izinDekat) baru.push({ j: q.j + 1, akhir: c[1], dekat: q.dekat + 1 });
          });
          st = st.concat(baru);
          st.forEach(function (q) { if (q.j > terbaik.j || (q.j === terbaik.j && q.dekat < terbaik.dekat)) terbaik = q; });
          if (st.length > 200) st = st.sort(function (a, b) { return b.j - a.j || a.dekat - b.dekat || a.akhir - b.akhir; }).slice(0, 60);
        });
        if (terbaik.j >= n) return { skor: terbaik.dekat ? 0.7 : 1, rinci: { calon: calon.length } };
        // gagal: beri tahu suku kata pertama yang belum ketemu dan apa yang paling mirip terdengar
        var t = harap[terbaik.j], ci = -1, pmax = 0;
        // potongan pertama setelah bagian yang sudah benar = yang dibaca anak untuk huruf ini
        pr.forEach(function (x, i) { if (ci < 0 && calon[i][0] >= terbaik.akhir) { ci = i; pmax = x[t]; } });
        if (ci < 0) return { skor: 0.3, suara: "kurang", pesan: "Masih ada huruf yang belum dibaca. Baca sampai habis, ya!" };
        var x = pr[ci], dengar = 0; for (var k = 1; k < x.length; k++) if (x[k] > x[dengar]) dengar = k;
        var r = { skor: 0.4, rinci: { calon: calon.length, p: pmax } };
        if (dengar !== t) { r.suara = "salah-huruf"; r.pesan = "Kiko dengar “" + namaKelas(dengar) + "”, padahal hurufnya “" + namaKelas(t) + "”. Coba lagi, ya!"; }
        else { r.suara = "hampir"; r.pesan = "Hampir! Dengarkan lagi, lalu coba sekali lagi."; }
        return r;
      });
    });
  };
  window.PENILAI_MUAT = muat;
  window.PENILAI_UJI = { logMel: function (x, m) { melF = m || melF; return logMel(x); }, cariPotongan: cariPotongan, kelasDari: kelasDari, namaKelas: namaKelas };
})();
