/* Penilai suara Tangga Mengaji (tahap 2): model kecil pengenal suku kata hijaiyah.
 * - Model: encoder Whisper-base Quran (tarteel-ai, Apache-2.0) + kepala 84 kelas
 *   (28 huruf x fathah/kasrah/dhammah), dilatih dengan rekaman santri MTs/MA
 *   (dataset Reinjin/Pelafalan_Huruf_Hijaiyah, AFL-3.0). Skrip: tools/penilai-suara/.
 * - Semua berjalan di HP/laptop. Suara anak TIDAK dikirim ke mana pun.
 * - Model (±22 MB) diunduh sekali saat pertama membuka tangga, lalu disimpan di cache browser.
 * Kontrak: window.PENILAI_MODEL(pcm16k: Float32Array, baris {ar, lat}) -> Promise<{skor 0..1, suara?}>
 *   suara = nama klip Kiko di suara/ (belum-dengar, salah-huruf, hampir, kurang) bila belum lulus.
 */
(function () {
  "use strict";
  var ORT_VER = "1.31.1";
  var ORT_URL = "https://cdn.jsdelivr.net/npm/onnxruntime-web@" + ORT_VER + "/dist/";
  var MODEL_URL = "model/penilai-hijaiyah-v1.onnx";
  var MEL_URL = "model/mel-80x201.bin";
  var CACHE = "tangga-mengaji-penilai-v1";
  var AMBANG = 0.15;     // peluang minimal suku kata yang diharapkan (lihat tools/penilai-suara/HASIL.md: 0,15 = lebih sedikit bacaan benar yang ditolak)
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

  // Setiap potongan bunyi dinilai, lalu dicari urutan potongan yang cocok dengan huruf di layar.
  // Jadi "eee… ba", mengulang, atau bunyi lain sebelum/sesudah tidak membuat bacaan yang benar ditolak.
  function cocok(pr, k) {
    if (pr[k] >= AMBANG) return true;
    var best = 0; for (var j = 1; j < pr.length; j++) if (pr[j] > pr[best]) best = j;
    return best === k; // tebakan teratas Kiko sama dengan hurufnya
  }
  function tebakan(pr) { var best = 0; for (var j = 1; j < pr.length; j++) if (pr[j] > pr[best]) best = j; return best; }
  // potongan yang terlalu sedikit: belah potongan terpanjang di titik paling pelan
  function belah(a, seg, n) {
    seg = seg.slice();
    while (seg.length < n) {
      var iMax = 0; for (var i = 1; i < seg.length; i++) if (seg[i][1] - seg[i][0] > seg[iMax][1] - seg[iMax][0]) iMax = i;
      var s = seg[iMax], len = s[1] - s[0]; if (len < 0.24 * SR) break;
      var f = rmsGeser(a.subarray(s[0], s[1]), 320), lo = Math.floor(len * 0.25), hi = Math.ceil(len * 0.75), m = lo;
      for (i = lo; i < hi; i += 40) if (f[i] < f[m]) m = i;
      seg.splice(iMax, 1, [s[0], s[0] + m], [s[0] + m, s[1]]);
    }
    return seg;
  }

  window.PENILAI_MODEL = function (pcm, baris) {
    var suku = String(baris.ar).split(/\s+/).filter(Boolean), harap = suku.map(kelasDari), n = harap.length;
    if (!pcm || harap.some(function (k) { return k < 0; })) return Promise.resolve({ skor: 1, lewati: true });
    return muat().then(function () {
      var seg = cariPotongan(pcm);
      if (!seg.length) return { skor: 0, suara: "belum-dengar" };
      var calon = seg.slice(-12); // potongan satu per satu
      if (n === 1) {
        // juga: gabungan potongan yang berdekatan (bunyi yang terputus napas), maks 2 detik
        for (var i = 0; i < seg.length; i++) for (var j = i + 1; j < seg.length && j <= i + 2; j++)
          if (seg[j][1] - seg[i][0] <= N_SAMPEL - 3200) calon.push([seg[i][0], seg[j][1]]);
      } else if (seg.length < n) {
        calon = belah(pcm, seg, n);
      }
      var prob = [];
      return calon.reduce(function (p, s) {
        return p.then(function () { return nilaiSuku(siapkanPotong(pcm, s[0], s[1])).then(function (pr) { prob.push(pr); }); });
      }, Promise.resolve()).then(function () {
        var rinci = prob.map(function (pr) { return { dengar: tebakan(pr) }; });
        if (n === 1) {
          var pMax = 0; prob.forEach(function (pr) { pMax = Math.max(pMax, pr[harap[0]]); });
          if (prob.some(function (pr) { return cocok(pr, harap[0]); })) return { skor: 1, rinci: rinci };
          return { skor: Math.min(0.5, pMax), suara: pMax >= AMBANG * 0.5 ? "hampir" : "salah-huruf", rinci: rinci };
        }
        // cari huruf satu per satu, berurutan, di semua potongan
        var dapat = 0, j = 0;
        for (var h = 0; h < n; h++) {
          while (j < prob.length && !cocok(prob[j], harap[h])) j++;
          if (j >= prob.length) break;
          dapat++; j++;
        }
        if (dapat === n) return { skor: 1, rinci: rinci };
        var suara = calon.length < n ? "kurang" : dapat > 0 ? "hampir" : "salah-huruf";
        return { skor: 0.5 * dapat / n, suara: suara, rinci: rinci };
      });
    });
  };
  window.PENILAI_MUAT = muat;
  window.PENILAI_UJI = { logMel: function (x, m) { melF = m || melF; return logMel(x); }, cariPotongan: cariPotongan, kelasDari: kelasDari, namaKelas: namaKelas };
})();
