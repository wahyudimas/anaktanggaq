/* Suara mesin alat berat: semuanya dibuat dari kode (tanpa file audio).
   Model: mesin diesel (denyut pembakaran + putaran/rpm yang naik-turun dengan gigi dan kopling),
   rumble knalpot, desis turbo, rantai berdenting (ekskavator, buldoser), ban + kerikil (truk),
   pompa hidrolik (lengan, bak), gesekan tanah saat menggali, pasir mengalir, alarm mundur,
   getaran mesin gilas, drum molen, derek, klakson udara. */
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  window.AlatSuara = function (ctx, out) {
    const sr = ctx.sampleRate;
    let seed = 20261201; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const norm = (d) => { let m = 1e-6; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); const k = 0.9 / m; for (let i = 0; i < d.length; i++) d[i] *= k; };
    const mk = (n, d) => { const b = ctx.createBuffer(1, n, sr); b.getChannelData(0).set(d); return b; };
    // menyambung ujung ke awal supaya loop tidak berbunyi "klik"
    const loopFix = (raw, n) => { const m = raw.length - n, d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = raw[i + m]; for (let i = 0; i < m; i++) { const w = i / m; d[i] = raw[i + m] * w + raw[i] * (1 - w); } return d; };

    function engineBuf() { // 16 denyut diesel per 0,4 s (≈ 800 rpm pada 6 silinder), sedikit tidak rata seperti aslinya
      const n = Math.round(sr * 0.4), d = new Float32Array(n), N = 16, per = n / N;
      for (let k = 0; k < N; k++) {
        const jit = (rnd() - 0.5) * 0.0014 * sr, amp = (0.72 + rnd() * 0.5) * (k % 4 === 0 ? 1.18 : 1), t0 = Math.round(k * per + jit);
        for (let i = 0; i < 0.07 * sr; i++) {
          const t = i / sr, j = (t0 + i + n) % n;
          const thump = Math.sin(6.2832 * (58 + 22 * Math.exp(-t * 90)) * t) * Math.exp(-t / 0.016);
          const body = Math.sin(6.2832 * 121 * t) * Math.exp(-t / 0.022) * 0.35;
          const knock = (rnd() * 2 - 1) * Math.exp(-t / 0.005) * 0.6 + Math.sin(6.2832 * 540 * t) * Math.exp(-t / 0.007) * 0.28;
          d[j] += amp * (thump * 0.95 + body + knock);
        }
      }
      norm(d); return mk(n, d);
    }
    function noiseBuf(sec, a) { // a: 1 = putih, kecil = lebih gelap (cokelat)
      const n = Math.round(sr * sec), m = Math.round(sr * 0.15), raw = new Float32Array(n + m); let y = 0;
      for (let i = 0; i < raw.length; i++) { y += ((rnd() * 2 - 1) - y) * a; raw[i] = y; }
      const d = loopFix(raw, n); norm(d); return mk(n, d);
    }
    function clankBuf() { // 16 dentingan rantai per detik
      const n = sr, d = new Float32Array(n), N = 16;
      for (let k = 0; k < N; k++) {
        const t0 = Math.round((k + (rnd() - 0.5) * 0.25) * (n / N)), a = 0.55 + rnd() * 0.45;
        for (let i = 0; i < 0.09 * sr; i++) {
          const t = i / sr, j = (t0 + i + n) % n;
          d[j] += a * ((rnd() * 2 - 1) * Math.exp(-t / 0.0035) * 0.7 + Math.sin(6.2832 * (1500 + k % 3 * 260) * t) * Math.exp(-t / 0.014) * 0.35 + Math.sin(6.2832 * 92 * t) * Math.exp(-t / 0.024) * 0.8);
        }
      }
      norm(d); return mk(n, d);
    }
    function gravelBuf() { // butiran kerikil/pasir bergesekan
      const n = Math.round(sr * 1.5), d = new Float32Array(n);
      for (let k = 0; k < 140; k++) {
        const t0 = Math.floor(rnd() * n), a = 0.15 + rnd() * rnd() * 1.2, L = Math.round(sr * (0.0015 + rnd() * 0.004));
        let y = 0; for (let i = 0; i < L; i++) { const w = (rnd() * 2 - 1); y = w - y * 0.4; d[(t0 + i) % n] += a * y * (1 - i / L); }
      }
      norm(d); return mk(n, d);
    }

    let A = null, on = false;
    const S = { n: 0, g: 0, act: 0, t0: 0, dipT: 0, id: "", dig: 0, rate: 1 };

    function start(id) {
      if (on) { S.id = id; return; }
      on = true; S.id = id; S.n = 0; S.g = 0; S.act = 0; S.t0 = ctx.currentTime; S.dipT = 0;
      const master = ctx.createGain(); master.gain.value = 0.0001; master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.1);
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
      master.connect(comp); comp.connect(out);
      const G = (v, dest) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest || master); return g; };
      const F = (type, f, q, dest) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };
      const loopSrc = (buf, rate) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate || 1; s.start(0, rnd() * buf.duration); return s; };
      const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
      const eb = engineBuf(), white = noiseBuf(1.6, 1), brown = noiseBuf(1.2, 0.03), clank = clankBuf(), gravel = gravelBuf();
      const nodes = [];
      // mesin
      const engG = G(0.0001), engLP = F("lowpass", 900, 0.8, engG), e1 = loopSrc(eb, 1); e1.connect(engLP);
      const subG = G(0.0001), subLP = F("lowpass", 260, 0.7, subG), e2 = loopSrc(eb, 0.5); e2.connect(subLP);
      const rumG = G(0.0001), rumLP = F("lowpass", 170, 0.7, rumG), rs = loopSrc(brown, 1); rs.connect(rumLP);
      const hissG = G(0.0001), hs = loopSrc(white, 1); hs.connect(F("bandpass", 3100, 0.6, hissG));
      // rantai & ban
      const clG = G(0.0001), cs = loopSrc(clank, 0.5); cs.connect(F("highpass", 250, 0.7, clG));
      const tyG = G(0.0001), ts = loopSrc(brown, 1.7); ts.connect(F("lowpass", 700, 0.7, tyG));
      const grG = G(0.0001), gs = loopSrc(gravel, 1); gs.connect(F("bandpass", 1700, 0.7, grG));
      // hidrolik
      const hydG = G(0.0001), ho = osc("sine", 480), ho2 = osc("triangle", 960), hn = loopSrc(white, 1);
      const hog = G(0.5, hydG), ho2g = G(0.25, hydG); ho.connect(hog); ho2.connect(ho2g); hn.connect(F("bandpass", 2400, 3, G(0.5, hydG)));
      // menggali & pasir mengalir
      const digG = G(0.0001), ds = loopSrc(gravel, 0.6), dn = loopSrc(white, 0.8); ds.connect(F("bandpass", 800, 0.8, digG)); dn.connect(F("bandpass", 650, 1.2, G(0.35, digG)));
      const pourG = G(0.0001), ps = loopSrc(gravel, 1.4), pn = loopSrc(white, 1.2); ps.connect(pourG); pn.connect(F("bandpass", 3400, 0.8, G(0.25, pourG)));
      // alarm mundur
      const beepG = G(0.0001), bo = osc("square", 1000), bo2 = osc("sine", 2000); bo.connect(F("lowpass", 3000, 0.5, beepG)); bo2.connect(G(0.3, beepG));
      // mesin gilas: getaran drum
      const vibG = G(0.0001), vo = osc("sine", 36), lfo = osc("square", 12), lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg); const vm = ctx.createGain(); vm.gain.value = 0.5; lg.connect(vm.gain); vo.connect(vm); vm.connect(vibG);
      // drum molen & derek
      const drumG = G(0.0001), dru = loopSrc(brown, 2.4), drF = F("bandpass", 650, 0.9, drumG); dru.connect(drF);
      const humG = G(0.0001), hu = osc("sine", 100), hu2 = osc("sine", 200); hu.connect(humG); hu2.connect(G(0.4, humG));
      // starter
      const stG = G(0.0001), so = osc("sawtooth", 150); so.connect(F("lowpass", 700, 0.8, stG));
      A = { master, comp, engG, engLP, e1, e2, subG, subLP, rumG, rumLP, hissG, hs, clG, cs, tyG, grG, hydG, ho, ho2, digG, pourG, beepG, vibG, vo, drumG, drF, dru, humG, hu, hu2, stG, so, srcs: [e1, e2, rs, hs, cs, ts, gs, hn, ds, dn, ps, pn, dru, ho, ho2, bo, bo2, vo, lfo, hu, hu2, so] };
    }

    function update(s, dt) {
      if (!on || !A || !s) return; dt = dt || 1 / 60;
      const t = ctx.currentTime, id = s.id || S.id, tr = id === "eks" || id === "bul", cr = id === "crane", wheeled = id === "truk" || id === "molen";
      const vn = clamp(Math.abs(s.sp || 0) / (s.max || 3), 0, 1), thr = clamp(s.thr || 0, 0, 1), st = clamp(s.st || 0, 0, 1);
      S.act += (clamp(s.act || 0, 0, 1) - S.act) * Math.min(1, dt * 8);
      const T = (p, v, k) => p.setTargetAtTime(v, t, k || 0.06);
      const since = t - S.t0;
      // ---- menghidupkan mesin: starter berputar, lalu mesin menyala dan menderu sebentar ----
      if (since < 1.0) {
        const crank = 0.5 + 0.1 * Math.sin(since * 40);
        T(A.e1.playbackRate, crank, 0.02); T(A.e2.playbackRate, crank * 0.5, 0.02); T(A.engG.gain, 0.3, 0.05); T(A.subG.gain, 0.18, 0.05); T(A.engLP.frequency, 520, 0.05);
        T(A.stG.gain, since < 0.9 ? 0.045 : 0.0001, 0.02); A.so.frequency.setTargetAtTime(110 + since * 90, t, 0.05); T(A.rumG.gain, 0.12, 0.1);
        S.n = 0.7; return;
      }
      T(A.stG.gain, 0.0001, 0.03);
      // ---- putaran mesin (0..1) ----
      let target;
      if (wheeled) {
        const g = Math.min(4, Math.floor(vn * 5)), f = vn * 5 - g;
        if (g !== S.g) { if (g > S.g && thr > 0.1) { S.n -= 0.24; S.dipT = t + 0.14; } else if (g < S.g) S.n += 0.12; S.g = g; }
        target = (thr > 0.05 ? 0.28 + 0.6 * f + 0.1 * thr : 0.08 + 0.45 * vn * f) + 0.35 * S.act + (s.pour > 0.1 ? 0.12 : 0);
      } else if (id === "stoom") target = 0.2 + 0.45 * thr + 0.2 * vn;
      else if (cr) target = 0.14 + 0.5 * S.act + 0.25 * thr;
      else target = 0.1 + 0.5 * thr + 0.15 * vn + 0.45 * S.act + (s.dig ? 0.3 : 0) + 0.12 * st;
      target = clamp(target, 0, 1);
      S.n += (target - S.n) * Math.min(1, dt * (target > S.n ? 3.2 : 1.4)); S.n = clamp(S.n, 0, 1);
      const load = clamp(0.5 * thr + 0.7 * S.act + (s.dig ? 0.5 : 0), 0, 1);
      const rate = 0.8 + S.n * 1.55 + 0.012 * Math.sin(t * 2.3) + 0.01 * Math.sin(t * 5.7 + 1);
      T(A.e1.playbackRate, rate, 0.05); T(A.e2.playbackRate, rate * 0.5, 0.05);
      T(A.engLP.frequency, 420 + S.n * 1500 + load * 700, 0.08); T(A.subLP.frequency, 220 + S.n * 160, 0.1);
      T(A.engG.gain, t < S.dipT ? 0.1 : 0.34 + 0.42 * S.n, t < S.dipT ? 0.01 : 0.08);
      T(A.subG.gain, 0.22 + 0.22 * S.n, 0.1); T(A.rumG.gain, 0.14 + 0.16 * S.n, 0.1); T(A.hissG.gain, 0.012 + 0.07 * S.n * (0.5 + load), 0.1);
      // ---- rantai / ban ----
      const mv = Math.max(vn, tr ? st * 0.45 * (thr > 0.05 ? 1 : 0) : 0);
      if (tr) { T(A.clG.gain, clamp(mv * 1.7, 0, 1) * 0.6, 0.08); T(A.cs.playbackRate, 0.15 + mv * 1.0, 0.1); } else T(A.clG.gain, 0.0001, 0.1);
      if (wheeled || id === "stoom") { T(A.tyG.gain, 0.3 * Math.pow(vn, 1.2), 0.1); T(A.grG.gain, id === "stoom" ? 0.0001 : 0.4 * Math.pow(vn, 1.5), 0.1); } else { T(A.tyG.gain, 0.0001, 0.1); T(A.grG.gain, tr ? 0.14 * vn : 0.0001, 0.1); }
      // ---- hidrolik, galian, pasir ----
      T(A.hydG.gain, 0.0001 + 0.17 * S.act, 0.05); A.ho.frequency.setTargetAtTime(380 + S.act * 650 + 12 * Math.sin(t * 9), t, 0.05); A.ho2.frequency.setTargetAtTime(760 + S.act * 1300, t, 0.05);
      S.dig += ((s.dig ? 1 : 0) - S.dig) * Math.min(1, dt * 10); T(A.digG.gain, 0.0001 + 0.5 * S.dig, 0.04);
      T(A.pourG.gain, 0.0001 + 0.42 * clamp(s.pour || 0, 0, 1), 0.08);
      // ---- alarm mundur (tit-tit) ----
      const rev = (s.sp || 0) < -0.25 && (wheeled || tr || id === "stoom"), gate = Math.floor(t * 2.2) % 2 === 0;
      T(A.beepG.gain, rev && gate ? 0.07 : 0.0001, 0.004);
      // ---- khusus ----
      T(A.vibG.gain, id === "stoom" ? 0.0001 + 0.7 * clamp(vn * 2, 0, 1) : 0.0001, 0.1);
      const sp = clamp(s.spin || 0, 0, 4); T(A.drumG.gain, id === "molen" ? 0.0001 + 0.34 * (sp / 4) : 0.0001, 0.15); T(A.dru.playbackRate, 1.4 + sp * 0.3, 0.2); T(A.drF.frequency, 500 + sp * 120, 0.2);
      T(A.humG.gain, cr ? 0.05 + 0.05 * S.act : 0.0001, 0.2);
    }

    function horn() { // klakson udara dua nada
      const t = ctx.currentTime, g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1700; lp.connect(g); g.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.03); g.gain.setValueAtTime(0.2, t + 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      for (const [f, ty] of [[311, "sawtooth"], [392, "sawtooth"], [156, "square"]]) { const o = ctx.createOscillator(); o.type = ty; o.frequency.value = f; const og = ctx.createGain(); og.gain.value = ty === "square" ? 0.25 : 0.5; o.connect(og); og.connect(lp); o.start(t); o.stop(t + 0.8); }
    }

    function stop() {
      if (!on || !A) return; on = false; const a = A; A = null;
      try { a.master.gain.cancelScheduledValues(ctx.currentTime); a.master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05); } catch (e) {}
      setTimeout(() => { for (const s of a.srcs) { try { s.stop(); } catch (e) {} } try { a.master.disconnect(); } catch (e) {} }, 400);
    }

    // ---- benturan: dibuat per kejadian (kind: wall tree veh cone tong sign worker; p: 0..1 kekuatan) ----
    let _nz = null, _lastCr = 0;
    function crash(kind, p) {
      const now = ctx.currentTime; if (now - _lastCr < 0.06) return; _lastCr = now;
      p = clamp(p == null ? 0.5 : p, 0.08, 1);
      if (!_nz) { const d = new Float32Array(Math.floor(sr * 0.8)); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; _nz = mk(d.length, d); }
      const t = now + 0.005, mast = ctx.createGain(); mast.gain.value = 0.55 + 0.45 * p; mast.connect(out);
      const env = (g, a, pk, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pk), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
      const noise = (f, q, type, pk, dec, a = 0.004) => { const s = ctx.createBufferSource(); s.buffer = _nz; s.playbackRate.value = 0.8 + rnd() * 0.4; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); env(g, a, pk, dec); s.connect(b); b.connect(g); g.connect(mast); s.start(t, rnd() * 0.3, dec + a + 0.05); };
      const tonal = (f0, f1, type, pk, dec, a = 0.003) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dec); const g = ctx.createGain(); env(g, a, pk, dec); o.connect(g); g.connect(mast); o.start(t); o.stop(t + dec + a + 0.05); };
      if (kind === "veh") { // dentang logam berat
        noise(1800, 0.8, "bandpass", 0.5 * p, 0.12); noise(300, 0.7, "lowpass", 0.7 * p, 0.25);
        for (const f of [196, 311, 487, 733]) tonal(f * (0.97 + rnd() * 0.06), f * 0.99, "square", 0.07 * p, 0.35 + p * 0.3);
        tonal(70, 40, "sine", 0.9 * p, 0.3);
      } else if (kind === "tong") { // tong logam kosong: bong
        tonal(150, 120, "sine", 0.8 * p, 0.55); tonal(228, 200, "triangle", 0.4 * p, 0.4); tonal(410, 380, "sine", 0.18 * p, 0.25);
        noise(2400, 1.2, "bandpass", 0.3 * p, 0.08);
      } else if (kind === "cone") { // plastik berongga: tok
        tonal(520, 300, "triangle", 0.6 * p, 0.09); noise(1500, 1, "bandpass", 0.4 * p, 0.07); tonal(180, 140, "sine", 0.3 * p, 0.12);
      } else if (kind === "sign") { // papan seng bergetar
        noise(3200, 2, "bandpass", 0.4 * p, 0.5, 0.002);
        for (const f of [440, 660, 1010, 1520]) tonal(f * (0.98 + rnd() * 0.04), f * 0.97, "sawtooth", 0.05 * p, 0.45);
        tonal(90, 55, "sine", 0.5 * p, 0.2);
      } else if (kind === "tree") { // daun gemerisik + batang berdebum
        noise(2800, 0.6, "highpass", 0.45 * p, 0.55, 0.03); noise(900, 0.5, "bandpass", 0.3 * p, 0.35, 0.02); tonal(95, 55, "sine", 0.8 * p, 0.22);
      } else if (kind === "worker") { // lucu dan ramah anak: boing + bonk, tanpa suara kesakitan
        tonal(240, 760, "sine", 0.45, 0.28, 0.01); tonal(120, 70, "sine", 0.5 * p, 0.15); noise(700, 1, "bandpass", 0.25 * p, 0.06);
        const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(900, t + 0.3); o.frequency.exponentialRampToValueAtTime(380, t + 0.62); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + 0.3); g.gain.exponentialRampToValueAtTime(0.18, t + 0.34); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62); o.connect(g); g.connect(mast); o.start(t + 0.3); o.stop(t + 0.7);
      } else { // wall: bentur tumpul + debu
        tonal(110, 45, "sine", 1.0 * p, 0.32); noise(500, 0.7, "lowpass", 0.8 * p, 0.22); noise(2200, 0.7, "bandpass", 0.15 * p, 0.1);
      }
      setTimeout(() => { try { mast.disconnect(); } catch (e) {} }, 2000);
    }
    return { start, update, horn, crash, stop, get on() { return on; }, _S: S };
  };
})();
