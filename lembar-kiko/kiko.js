/* Lembar Kiko Online: 30 lembar Program 30 Hari yang bisa dikerjakan langsung di layar
   (jiplak garis, taruh kancing, warnai bulatan, tarik garis, lingkari, labirin, mewarnai)
   dan bisa dicetak per lembar. Tanpa server: kemajuan tersimpan di localStorage. */
(function () {
  "use strict";
  const CFG = window.KIKO_CFG, NOTES = window.CATATAN;
  const NS = "http://www.w3.org/2000/svg";
  const W = 800, H = 900;
  const TEST = /[?&]test=1/.test(location.search);
  const KEY = "kiko-online-v1";
  let ST;
  try { ST = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { ST = {}; }
  ST.done = ST.done || {};
  const save = () => {
    for (let tries = 0; tries < 6; tries++) {
      try { localStorage.setItem(KEY, JSON.stringify(ST)); return; } catch (e) {
        // memori penuh: buang percobaan tengah yang paling lama dari riwayat terbesar
        const big = Object.entries(ST.hist || {}).sort((a, b) => b[1].length - a[1].length)[0];
        if (!big || big[1].length <= 2) return;
        big[1].splice(1, Math.max(1, Math.floor(big[1].length / 3)));
      }
    }
  };

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else if (k === "html") e.innerHTML = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    kids.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  }
  function s(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const IMG = (n) => "img/" + n + ".webp";
  function icon(g, name, x, y, size, extra) {
    // x,y = pusat gambar
    const a = Object.assign({ href: IMG(name), x: x - size / 2, y: y - size / 2, width: size, height: size }, extra || {});
    return s("image", a, g);
  }
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function svgPoint(svg, ev) { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* ---------- suara ---------- */
  let AC;
  function tone(freqs, dur = 0.12, type = "sine", vol = 0.12) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * dur;
        o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.6);
        o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur * 1.7);
      });
    } catch (e) {}
  }
  const good = () => tone([660, 880], 0.1);
  const bad = () => tone([220], 0.15, "triangle", 0.08);
  const win = () => tone([523, 659, 784, 1047], 0.13);
  const pop = () => tone([520 + Math.random() * 200], 0.06, "triangle", 0.07);
  function say(text) {
    try {
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = "id-ID"; u.rate = 0.92; u.pitch = 1.15;
      const v = speechSynthesis.getVoices().find((v) => /^id/i.test(v.lang)); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  const ANGKA = ["", "satu", "dua", "tiga", "empat", "lima"];

  /* ---------- data lembar ---------- */
  // Setiap lembar dibuat dari generator + angka acak (seed). Varian 0 = lembar asli hari itu,
  // tombol "Lembar baru" menaikkan varian sehingga anak dapat lembar baru dengan latihan yang sama.
  // Semua koordinat di kanvas 800 x 900.
  const P = {
    vert: (x) => `M${x} 215 L${x} 745`,
    straight: (y) => `M150 ${y} L650 ${y}`,
    diag: (y) => `M150 ${y + 55} L650 ${y - 55}`,
    arcs: (y, k = 4) => { let d = `M150 ${y + 30}`; const w = 500 / k; for (let i = 0; i < k; i++) d += ` A${w / 2} ${w / 2} 0 0 1 ${150 + (i + 1) * w} ${y + 30}`; return d; },
    wave: (y, k = 4, a = 55) => { const w = 500 / k; let d = `M150 ${y} Q${150 + w / 2} ${y - a} ${150 + w} ${y}`; for (let i = 2; i <= k; i++) d += ` T${150 + i * w} ${y}`; return d; },
    zig: (y, k = 6, a = 45) => { let d = `M150 ${y + a}`; for (let i = 1; i <= k; i++) d += ` L${150 + (i * 500) / k} ${y + (i % 2 ? -a : a)}`; return d; },
    circle: (cx, cy, r = 88) => `M${cx} ${cy - r} A${r} ${r} 0 1 0 ${cx} ${cy + r} A${r} ${r} 0 1 0 ${cx} ${cy - r}`,
    // bentuk tambahan
    loops: (y, k = 4) => { const w = 500 / k; let d = `M150 ${y + 35}`; for (let i = 0; i < k; i++) { const x = 150 + i * w; d += ` C${x + w * 0.9} ${y + 35} ${x + w * 0.95} ${y - 55} ${x + w * 0.55} ${y - 55} S${x + w * 0.2} ${y + 35} ${x + w} ${y + 35}`; } return d; },
    steps: (y, k = 4) => { let d = `M150 ${y + 50}`; const w = 500 / k, hh = 100 / k; for (let i = 0; i < k; i++) d += ` H${150 + (i + 0.5) * w} V${y + 50 - (i + 1) * hh} H${150 + (i + 1) * w}`; return d; },
    cups: (y, k = 4) => { const w = 500 / k; let d = `M150 ${y - 35}`; for (let i = 0; i < k; i++) d += ` A${w / 2} ${w / 2} 0 0 0 ${150 + (i + 1) * w} ${y - 35}`; return d; },
    mountain: (y) => `M150 ${y + 50} L275 ${y - 50} L400 ${y + 50} L525 ${y - 50} L650 ${y + 50}`,
    square: (cx, cy, r = 95) => `M${cx - r} ${cy - r} H${cx + r} V${cy + r} H${cx - r} Z`,
    triangle: (cx, cy, r = 105) => `M${cx} ${cy - r} L${cx + r} ${cy + r * 0.8} L${cx - r} ${cy + r * 0.8} Z`,
    spiral: (cx, cy, r = 170, turns = 3) => { let d = ""; const n = turns * 48; for (let i = 0; i <= n; i++) { const t = i / n, a = -Math.PI / 2 - t * turns * 2 * Math.PI, rr = r * (1 - t * 0.85); d += (i ? " L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); } return d; },
    rainbow: (r, cy = 640) => `M${400 - r} ${cy} A${r} ${r} 0 0 1 ${400 + r} ${cy}`,
  };
  const ROWS4 = [200, 390, 580, 770];
  const G4 = ["thick", "dash", "dot", "none"];
  const pick1 = (a, r) => a[Math.floor(r() * a.length)];
  const PAIRS = { kiko: [["kiko", "apel"], ["kiko", "wortel"], ["kiko", "bola"], ["kiko", "rumah"], ["kiko", "kue"], ["kiko", "bunga"]],
    jalan: [["mobil", "rumah"], ["ikan", "tetes"], ["burung", "awan"], ["kupu", "bunga"], ["bola", "bintang"], ["kiko", "apel"]],
    bola: [["bola", "bintang"], ["bola", "kiko"], ["bintang", "matahari"]], ikan: [["ikan", "tetes"], ["ikan", "daun"]],
    terbang: [["burung", "awan"], ["kupu", "bunga"], ["burung", "matahari"]], kupu: [["kupu", "bunga"], ["burung", "awan"], ["kupu", "daun"]] };
  // baris mendatar: kind = jenis garis, pairs = pilihan pasangan gambar
  function rowsH(kind, guides, pairsKey, r, opt = {}) {
    const same = opt.same ? pick1(PAIRS[pairsKey], r) : null;
    const used = shuffle(PAIRS[pairsKey], r);
    return ROWS4.map((y, i) => {
      const pr = same || used[i % used.length];
      const k = opt.k ? opt.k[Math.floor(r() * opt.k.length)] : undefined;
      const d = P[kind](y, k), path = d;
      const off = { arcs: [30, 30], diag: [55, -55], zig: [45, 45], mountain: [50, 50], loops: [35, 35], steps: [50, -50], cups: [-35, -35] }[kind] || [0, 0];
      return { d: path, g: guides[i], from: pr[0], to: pr[1], fy: y + off[0], ty: y + off[1] };
    });
  }
  const VERT = [["awan", "bunga"], ["awan", "tetes"], ["matahari", "bunga"], ["burung", "daun"]];
  const vertSheet = (guides, r, v) => { const pr = v ? pick1(VERT, r) : VERT[0]; return { type: "trace", items: [160, 320, 480, 640].map((x, i) => ({ d: P.vert(x), g: guides[i], from: pr[0], to: pr[1], fx: x, fy: 130, tx: x, ty: 820 })) }; };
  const ICONS = ["apel", "bintang", "ikan", "bunga", "bola", "mobil", "kue", "daun", "kupu", "burung", "matahari", "wortel", "tetes"];
  const counts = (n, lo, hi, r) => Array.from({ length: n }, () => lo + Math.floor(r() * (hi - lo + 1)));
  const pickRows = (n, mk) => Array.from({ length: n }, (_, i) => mk(i));

  const GEN = {
    1: (r, v) => vertSheet(["wide", "wide", "wide", "wide"], r, v),
    2: (r, v) => vertSheet(G4, r, v),
    3: (r, v) => ({ type: "trace", items: rowsH("straight", G4, "kiko", r) }),
    4: (r, v) => ({ type: "trace", items: rowsH("straight", ["dash", "dot", "dot", "none"], "jalan", r) }),
    5: (r, v) => ({ type: "trace", items: [[170, 300], [400, 300], [630, 300], [170, 640], [400, 640], [630, 640]].map(([cx, cy], i) => ({ d: P.circle(cx, cy, v ? 70 + Math.floor(r() * 25) : 88), g: ["thick", "thick", "dash", "dash", "dot", "dot"][i], circle: true })) }),
    6: (r, v) => ({ type: "trace", items: rowsH("arcs", G4, "bola", r, { same: true, k: v ? [3, 4, 5] : [4] }) }),
    7: (r, v) => ({ type: "trace", items: rowsH("wave", G4, "ikan", r, { same: true, k: v ? [3, 4, 5] : [4] }) }),
    8: (r, v) => ({ type: "trace", items: rowsH("diag", G4, "terbang", r, { same: true }) }),
    9: (r, v) => ({ type: "trace", items: rowsH("zig", G4, "kupu", r, { same: true, k: v ? [4, 6, 8] : [6] }) }),
    10: (r, v) => { const kinds = shuffle(["straight", "wave", "diag", "zig", "arcs"], r).slice(0, 4); if (!v) kinds.splice(0, 4, "straight", "wave", "diag", "zig");
      const prs = shuffle(PAIRS.jalan, r);
      return { type: "trace", items: kinds.map((k, i) => Object.assign(rowsH(k, ["dot", "dot", "dot", "dot"], "jalan", r)[i], { from: prs[i][0], to: prs[i][1] })) }; },
    11: (r, v) => ({ type: "button", rows: pickRows(5, () => [pick1(ICONS, r), 0]).map((x, i) => ((x[1] = v ? 1 + Math.floor(r() * 3) : [1, 2, 3, 2, 3][i]), x)) }),
    12: (r, v) => ({ type: "button", rows: pickRows(5, () => [pick1(ICONS, r), 0]).map((x, i) => ((x[1] = v ? 3 + Math.floor(r() * 3) : [4, 5, 4, 5, 5][i]), x)) }),
    13: (r, v) => ({ type: "dots", max: 3, rows: shuffle(ICONS, r).slice(0, 5).map((n, i) => [n, v ? 1 + Math.floor(r() * 3) : [2, 1, 3, 2, 3][i]]) }),
    14: (r, v) => ({ type: "dots", max: 5, rows: shuffle(ICONS, r).slice(0, 5).map((n, i) => [n, v ? 1 + Math.floor(r() * 5) : [2, 4, 1, 3, 5][i]]) }),
    15: (r) => { const ks = shuffle([1, 2, 3, 4, 5], r); return { type: "match", left: shuffle(ICONS, r).slice(0, 5).map((n, i) => ({ k: ks[i], group: [n, ks[i]] })), right: "dice" }; },
    16: (r) => ({ type: "pick", boxes: true, rows: pickRows(4, () => { const n = pick1(ICONS, r); let a = 1 + Math.floor(r() * 4), b = 1 + Math.floor(r() * 4); if (a === b) b = a === 4 ? 2 : a + 1 + Math.floor(r() * (4 - a)); return { boxes: [[n, a], [n, b]], ok: a > b ? 0 : 1 }; }) }),
    17: (r) => ({ type: "pick", boxes: true, rows: pickRows(4, () => { const n = pick1(ICONS, r), ok = r() < 0.5 ? 0 : 1, other = 2 + Math.floor(r() * 3); return { boxes: ok ? [[n, other], [n, 1]] : [[n, 1], [n, other]], ok }; }) }),
    18: (r) => ({ type: "match", left: shuffle(ICONS, r).slice(0, 4).map((n) => ({ img: n })), right: "same" }),
    19: (r) => ({ type: "stars", target: "bintang", seed: Math.floor(r() * 1e6) }),
    20: (r) => ({ type: "pick", rows: shuffle(ICONS, r).slice(0, 4).map((n) => { const sz = shuffle([60, 88, 125], r); return { imgs: sz.map((z) => ({ n, z })), ok: sz.indexOf(125) }; }) }),
    21: (r) => ({ type: "pick", mark: "x", rows: pickRows(4, () => { const [a, b] = shuffle(ICONS, r), k = Math.floor(r() * 4); return { imgs: [0, 1, 2, 3].map((i) => ({ n: i === k ? b : a, z: 105 })), ok: k }; }) }),
    22: (r) => ({ type: "pick", rows: pickRows(4, () => { const k = Math.floor(r() * 4); return { imgs: [0, 1, 2, 3].map((i) => ({ n: "kiko-jalan", z: 120, flip: i === k })), ok: k }; }) }),
    23: (r) => ({ type: "match", left: shuffle(["kupu", "burung", "bintang", "kue", "apel", "wortel", "mobil", "tetes", "daun"], r).slice(0, 4).map((n) => ({ img: n })), right: "shadow" }),
    24: (r) => ({ type: "match", left: shuffle(["bola", "kue", "bunga", "mobil", "apel", "ikan", "kupu", "matahari"], r).slice(0, 4).map((n) => ({ img: n, half: "L" })), right: "half" }),
    25: (r) => ({ type: "pattern", rows: pickRows(4, (i) => { const [a, b] = shuffle(ICONS, r); return { seq: [a, b, a, b, a], ans: b, alt: r() < 0.5 ? [b, a] : [a, b] }; }) }),
    26: (r) => ({ type: "pattern", rows: pickRows(4, (i) => { const [a, b] = shuffle(ICONS, r); return { seq: [a, a, b, a, a], ans: b, alt: r() < 0.5 ? [a, b] : [b, a] }; }) }),
    27: (r) => ({ type: "maze", n: 3, from: "kiko", to: "apel", seed: Math.floor(r() * 1e6) }),
    28: (r) => ({ type: "maze", n: 4, from: "kiko", to: "wortel", seed: Math.floor(r() * 1e6) }),
    29: (r) => ({ type: "maze", n: 5, from: "ikan", to: "tetes", seed: Math.floor(r() * 1e6) }),
    30: (r) => ({ type: "maze", n: 6, from: "kiko", to: "rumah", seed: Math.floor(r() * 1e6) }),
    krayon: (r) => ({ type: "match", left: shuffle([["apel", "#E63946"], ["daun", "#3BB273"], ["tetes", "#3A86FF"], ["matahari", "#FFC300"], ["wortel", "#FF8A3D"], ["kupu", "#9487F2"]], r).slice(0, 4).map(([n, c]) => ({ img: n, col: c })), right: "crayon" }),
    // Latihan garis ekstra
    x1: (r) => ({ type: "trace", items: rowsH("mountain", G4, "jalan", r) }),
    x2: (r) => ({ type: "trace", items: [[200, 330], [600, 330], [200, 680], [600, 680]].map(([cx, cy], i) => ({ d: P.square(cx, cy), g: ["thick", "dash", "dot", "dot"][i], circle: true })) }),
    x3: (r) => ({ type: "trace", items: [[200, 330], [600, 330], [200, 680], [600, 680]].map(([cx, cy], i) => ({ d: P.triangle(cx, cy), g: ["thick", "dash", "dot", "dot"][i], circle: true })) }),
    x4: (r) => ({ type: "trace", items: rowsH("cups", G4, "bola", r, { same: true }) }),
    x5: (r) => ({ type: "trace", items: rowsH("loops", G4, "terbang", r, { same: true }) }),
    x6: (r) => ({ type: "trace", items: rowsH("steps", G4, "kiko", r) }),
    x7: (r) => ({ type: "trace", items: [{ d: P.spiral(400, 480, 300, 2.5), g: "dash", circle: true }] }),
    x8: (r) => ({ type: "trace", rainbow: true, items: [300, 240, 180, 120].map((rad, i) => ({ d: P.rainbow(rad), g: ["thick", "dash", "dot", "dot"][i], ink: ["#E63946", "#FF8A3D", "#FFC300", "#3BB273"][i] })) }),
  };
  const BONUS = {
    apel: { t: "Warnai Kiko dan Apel", img: "w-apel", ins: "Hadiah karena sudah menyelesaikan Bagian Garis! Pilih warna, lalu ketuk gambarnya." },
    rumah: { t: "Rumah Kiko", img: "w-rumah", ins: "Hadiah karena sudah menyelesaikan Bagian Hitung! Warnai atap, pintu, dan jendela." },
    krayon: { t: "Cocokkan Warnanya", ins: "Hadiah! Tarik garis ke krayon yang warnanya sama." },
    taman: { t: "Kiko di Taman", img: "w-taman", ins: "Hadiah karena sudah menyelesaikan Bagian Amati!" },
    pantai: { t: "Kiko di Pantai", img: "w-pantai", ins: "Hadiah karena sudah menyelesaikan Bagian Logika!" },
    wortel: { t: "Kiko Memanen Wortel", img: "w-wortel", ins: "Warnai wortel, daun, dan keranjangnya." },
    x1: { ex: 1, t: "Gunung Tinggi", ins: "Naik ke puncak, turun lagi. Tebalkan garis gunungnya." },
    x2: { ex: 1, t: "Kotak-Kotak", ins: "Mulai dari titik hijau, ikuti sisi kotak sampai kembali." },
    x3: { ex: 1, t: "Segitiga", ins: "Dari puncak, turun miring, mendatar, lalu naik lagi." },
    x4: { ex: 1, t: "Mangkuk", ins: "Garis melengkung ke bawah seperti mangkuk." },
    x5: { ex: 1, t: "Lingkaran Kecil", ins: "Kupu-kupu terbang berputar-putar. Ikuti putarannya." },
    x6: { ex: 1, t: "Naik Tangga", ins: "Bantu Kiko naik tangga: maju, naik, maju, naik." },
    x7: { ex: 1, t: "Pusaran Siput", ins: "Mulai dari luar, putar terus sampai ke tengah." },
    x8: { ex: 1, t: "Pelangi", ins: "Tebalkan setiap lengkung pelangi dari kiri ke kanan." },
  };
  const BAGIAN = [
    { name: "Garis", emo: "✏️", from: 1, to: 10, bonus: ["apel"], col: "sky" },
    { name: "Hitung", emo: "🔢", from: 11, to: 17, bonus: ["rumah"], col: "sun" },
    { name: "Amati", emo: "👀", from: 18, to: 24, bonus: ["krayon", "taman"], col: "mint" },
    { name: "Logika", emo: "🧩", from: 25, to: 30, bonus: ["pantai", "wortel"], col: "violet" },
    { name: "Latihan Garis Ekstra", emo: "🌈", from: 1, to: 0, bonus: ["x1", "x2", "x3", "x4", "x5", "x6", "x7", "x8"], col: "pink", note: "Untuk anak yang sudah lewat Hari 10 dan mau latihan garis lagi." },
  ];
  const varOf = (id) => (ST.var && ST.var[id]) || 0;
  const seedOf = (id, v = varOf(id)) => { const k = typeof id === "number" ? id : [...String(id)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7); return (k * 7919 + v * 104729) >>> 0; };
  const makeSheet = (id, v = varOf(id)) => GEN[id](rng(seedOf(id, v)), v);
  const SHEETS = new Proxy({}, { get: (_, id) => (window.__cur && String(window.__cur.id) === String(id) ? window.__cur.sh : makeSheet(/^\d+$/.test(id) ? +id : id)) });

  /* ---------- akses ---------- */
  const unlocked = () => TEST || !!ST.kode;
  const isFree = (id) => (typeof id === "number" ? id <= CFG.gratisSampai : CFG.bonusGratis.includes(id) || (BONUS[id] && BONUS[id].lv === 1));
  const canOpen = (id) => isFree(id) || unlocked();
  async function redeem(code) {
    const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!c) return false;
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(CFG.salt + c));
    const hx = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
    if (CFG.codes.includes(hx)) { ST.kode = true; save(); return true; }
    return false;
  }

  /* ---------- aktivitas ---------- */
  // Setiap pembuat aktivitas menerima (svg, sheet, api) dan memanggil api.part(n) tiap bagian selesai.
  const GUIDE = {
    wide: { "stroke-width": 78, stroke: "#DCEFFC", "stroke-linecap": "round" },
    thick: { "stroke-width": 18, stroke: "#C9D2E3", "stroke-linecap": "round" },
    dash: { "stroke-width": 9, stroke: "#9AA6C0", "stroke-dasharray": "20 14", "stroke-linecap": "round" },
    dot: { "stroke-width": 11, stroke: "#9AA6C0", "stroke-dasharray": "0 24", "stroke-linecap": "round" },
  };
  const INK = ["#FF8A3D", "#3A86FF", "#46C28F", "#E2508C", "#9487F2", "#FFB703"];

  // Jiplak garis. Coretan anak digambar apa adanya (tidak diluruskan) dan disimpan sebagai riwayat.
  // Kemajuan dihitung dari seberapa jauh jari mengikuti jalur, jadi coretan mencong tetap dihargai.
  function actTrace(svg, sh, api) {
    let done = 0; const numSpots = [];
    if (sh.rainbow) { s("image", { href: IMG("awan"), x: 30, y: 560, width: 150, height: 115 }, svg); s("image", { href: IMG("awan"), x: 620, y: 560, width: 150, height: 115 }, svg); }
    sh.items.forEach((it) => {
      const g = s("g", { class: "trace" }, svg);
      const fill = { fill: "none" };
      if (it.g === "wide") {
        s("path", Object.assign({ d: it.d }, fill, GUIDE.wide), g);
        s("path", { d: it.d, fill: "none", stroke: "#9CCBEB", "stroke-width": 4, "stroke-dasharray": "14 12" }, g);
      } else if (it.g !== "none") s("path", Object.assign({ d: it.d }, fill, GUIDE[it.g], it.ink ? { stroke: it.ink, opacity: 0.45 } : {}), g);
      const path = s("path", { d: it.d, fill: "none", stroke: "none" }, g);
      const L = path.getTotalLength(), pts = [];
      for (let l = 0; l <= L; l += 6) pts.push(path.getPointAtLength(l));
      const a = pts[0], b = pts[pts.length - 1];
      let mover = null;
      if (it.from) {
        const vertical = it.fx != null;
        icon(g, it.to, vertical ? it.tx : 725, it.ty, 96);
        if (vertical) { icon(g, it.from, it.fx, it.fy, it.from === "awan" ? 124 : 96); mover = icon(g, "tetes", a.x, a.y - 4, 40, { class: "mover" }); }
        else mover = icon(g, it.from, 75, it.fy, 96, { class: "mover" });
        it._home = vertical ? { x: a.x, y: a.y + 26 } : { x: 75, y: it.fy };
      }
      const dr = it.small ? 10 : 13;
      s("circle", { cx: a.x, cy: a.y, r: dr, fill: "#46C28F", stroke: "#17254A", "stroke-width": 3, class: "start" }, g);
      if (it.num) { const p1 = path.getPointAtLength(Math.min(L, 30)); let nx = a.x - (p1.x - a.x) * 0.9 - 14, ny = a.y - (p1.y - a.y) * 0.9 - 6;
        while (numSpots.some((q) => Math.hypot(q.x - nx, q.y - ny) < 30)) nx += 32;
        numSpots.push({ x: nx, y: ny }); s("circle", { cx: nx, cy: ny, r: 15, fill: "#FFE38A", stroke: "#17254A", "stroke-width": 2 }, g); s("text", { x: nx, y: ny + 7, "font-size": 20, "font-weight": 800, "text-anchor": "middle", fill: "#17254A" }, g).textContent = it.num; }
      if (it.small && dist(a, b) < 20) { /* bentuk tertutup (0, 8, O): titik akhir = titik mulai */ }
      else if (it.small) s("circle", { cx: b.x, cy: b.y, r: 8, fill: "#F25C54", stroke: "#17254A", "stroke-width": 2 }, g);
      else if (!it.circle) s("circle", { cx: b.x, cy: b.y, r: 13, fill: "#F25C54", stroke: "#17254A", "stroke-width": 3 }, g);
      else {
        const p2 = path.getPointAtLength(40);
        s("path", { d: `M${a.x} ${a.y - 24} L${p2.x} ${p2.y - 24}`, stroke: "#46C28F", "stroke-width": 5, "marker-end": "url(#arr)", fill: "none" }, g);
      }
      it._pts = pts; it._g = g; it._idx = 0; it._ok = false; it._mover = mover;
      it._tol0 = it.small ? 34 : it.g === "wide" ? 55 : it.g === "none" ? 50 : 44;
    });
    // toleransi ikut ukuran layar: minimal ±32 px di layar, supaya jari kecil yang mencong tetap dihitung
    const setTol = () => { const k = (svg.getScreenCTM() || { a: 1 }).a || 1; sh.items.forEach((it) => (it._tol = Math.max(it._tol0, 32 / k))); };
    setTol(); window.addEventListener("resize", setTol);
    const inkLayer = s("g", { class: "inklayer" }, svg);
    // ikon yang berjalan selalu di atas coretan
    sh.items.forEach((it) => it._mover && svg.appendChild(it._mover));
    const moveMover = (it) => {
      if (!it._mover) return;
      const q = it._pts[it._idx];
      it._mover.setAttribute("transform", `translate(${q.x - it._home.x} ${q.y - it._home.y - (it.fx != null ? 0 : 6)})`);
    };
    let cur = null, stroke = null;
    const adopt = (p) => {
      let best = null, bd = 1e9;
      sh.items.forEach((it) => { if (it._ok) return; const d = dist(p, it._pts[it._idx]); if (d < it._tol * 1.3 && d < bd) { bd = d; best = it; } });
      return best;
    };
    svg.addEventListener("pointerdown", (ev) => {
      const p = svgPoint(svg, ev);
      svg.setPointerCapture(ev.pointerId);
      cur = adopt(p);
      if (!cur && !sh.items.some((it) => it._idx > 0)) api.hint(p);
      const col = (cur && cur.ink) || api.crayon();
      stroke = { c: col, p: [[Math.round(p.x), Math.round(p.y)]] };
      stroke.el = s("polyline", { points: `${p.x},${p.y}`, fill: "none", stroke: col, "stroke-width": sh.items[0].small ? 11 : 14, "stroke-linecap": "round", "stroke-linejoin": "round", class: "ink" }, inkLayer);
      api.strokes.push(stroke);
    });
    svg.addEventListener("pointermove", (ev) => {
      if (!stroke) return;
      const p = svgPoint(svg, ev), last = stroke.p[stroke.p.length - 1];
      if (Math.hypot(p.x - last[0], p.y - last[1]) < 2.5) return;
      stroke.p.push([Math.round(p.x), Math.round(p.y)]);
      stroke.el.setAttribute("points", stroke.el.getAttribute("points") + ` ${p.x},${p.y}`);
      if (!cur) cur = adopt(p);
      const it = cur; if (!it) return;
      let best = -1;
      for (let j = it._idx; j < Math.min(it._pts.length, it._idx + 24); j++) if (dist(p, it._pts[j]) < it._tol) best = j;
      if (best < 0) { if (dist(p, it._pts[it._idx]) > it._tol * 2) cur = null; return; }
      it._idx = best; moveMover(it);
      if (it._idx >= it._pts.length - 3 && !it._ok) {
        it._ok = true; it._idx = it._pts.length - 1; moveMover(it); cur = null; done++;
        if (it._mover) it._mover.classList.add("arrive");
        good(); api.star(it._pts[it._pts.length - 1]);
        api.part(done, sh.items.length);
      }
    });
    const up = () => { cur = null; stroke = null; };
    svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  }

  function buttonShape(g, x, y, r = 34) {
    const b = s("g", { class: "kancing", transform: `translate(${x} ${y})` }, g);
    s("circle", { r, fill: "#C98B5A", stroke: "#7A4E2C", "stroke-width": 4 }, b);
    s("circle", { r: r * 0.72, fill: "none", stroke: "#A86F43", "stroke-width": 3 }, b);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => s("circle", { cx: dx * r * 0.24, cy: dy * r * 0.24, r: r * 0.11, fill: "#5B3920" }, b));
    return b;
  }

  function actButton(svg, sh, api) {
    let rowsDone = 0;
    sh.rows.forEach(([img, k], ri) => {
      const y = 125 + ri * 165;
      s("rect", { x: 20, y: y - 70, width: 760, height: 140, rx: 26, fill: ri % 2 ? "#FFF1F6" : "#EAF6FE" }, svg);
      const rowBg = svg.lastChild; rowBg.classList.add("tap");
      icon(svg, img, 95, y, 100);
      let n = 0; const slots = [];
      rowBg.addEventListener("click", () => { const sl = slots.find((x) => !x.dataset.on); if (sl) sl.dispatchEvent(new Event("click")); });
      for (let i = 0; i < k; i++) {
        const x = 235 + i * 115, slot = s("g", { class: "slot tap" }, svg); slots.push(slot);
        s("circle", { cx: x, cy: y, r: 44, fill: "#fff", stroke: "#17254A", "stroke-width": 4, "stroke-dasharray": "9 8" }, slot);
        s("circle", { cx: x, cy: y, r: 60, fill: "transparent" }, slot);
        slot.addEventListener("click", () => {
          if (slot.dataset.on) return;
          slot.dataset.on = 1; n++;
          const b = buttonShape(slot, x, y); b.classList.add("drop");
          pop(); say(ANGKA[n]);
          if (n === k) { rowsDone++; setTimeout(() => { good(); api.star({ x: 740, y }); api.praise(); }, 700); api.part(rowsDone, sh.rows.length); }
        });
      }
    });
  }

  function actDots(svg, sh, api) {
    const ok = new Set();
    sh.rows.forEach(([img, k], ri) => {
      const y = 120 + ri * 165;
      s("rect", { x: 20, y: y - 70, width: 760, height: 140, rx: 26, fill: ri % 2 ? "#FFF1F6" : "#EAF6FE" }, svg);
      const sz = k > 3 ? 56 : 70;
      if (sh.num) { s("circle", { cx: 170, cy: y, r: 58, fill: "#EFEDFE", stroke: "#7C6CE6", "stroke-width": 4 }, svg); s("text", { x: 170, y: y + 30, "font-size": 86, "font-weight": 800, "font-family": "Baloo 2, Nunito, sans-serif", "text-anchor": "middle", fill: "#7C6CE6" }, svg).textContent = k; }
      else for (let i = 0; i < k; i++) icon(svg, img, 75 + i * (sz + 4), y, sz);
      s("text", { x: 375, y: y + 14, "font-size": 44, "text-anchor": "middle", fill: "#17254A" }, svg).textContent = "➜";
      let n = 0;
      const cells = [];
      for (let i = 0; i < sh.max; i++) {
        const x = 450 + i * (sh.max > 3 ? 74 : 100);
        const c = s("circle", { cx: x, cy: y, r: sh.max > 3 ? 31 : 38, fill: "#fff", stroke: "#17254A", "stroke-width": 4, class: "tap" }, svg);
        const hit = s("circle", { cx: x, cy: y, r: sh.max > 3 ? 37 : 48, fill: "transparent", class: "hit" }, svg);
        cells.push(c);
        hit.addEventListener("click", () => c.dispatchEvent(new Event("click")));
        c.addEventListener("click", () => {
          const on = !c.dataset.on;
          if (on) { c.dataset.on = 1; c.setAttribute("fill", INK[ri % INK.length]); n++; pop(); say(ANGKA[n]); }
          else { delete c.dataset.on; c.setAttribute("fill", "#fff"); n--; }
          const was = ok.has(ri);
          if (n === k) { ok.add(ri); if (!was) { setTimeout(() => { good(); api.praise(); }, 600); api.star({ x: 760, y: y - 50 }); } } else ok.delete(ri);
          api.part(ok.size, sh.rows.length);
        });
      }
    });
  }

  function dice(g, x, y, k) {
    s("rect", { x: x - 55, y: y - 55, width: 110, height: 110, rx: 18, fill: "#fff", stroke: "#17254A", "stroke-width": 4 }, g);
    const P5 = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] }[k];
    P5.forEach(([dx, dy]) => s("circle", { cx: x + dx * 27, cy: y + dy * 27, r: 11, fill: "#17254A" }, g));
  }

  function actMatch(svg, sh, api, seed) {
    const r = rng(seed || 7), n = sh.left.length;
    const gap = n > 4 ? 160 : 195, y0 = n > 4 ? 130 : 150;
    const order = shuffle([...Array(n).keys()], r);
    // pastikan tidak ada yang langsung sejajar semua
    if (order.every((v, i) => v === i)) order.reverse();
    const L = [], R = [];
    s("defs", {}, svg).innerHTML = `<filter id="shadow"><feFlood flood-color="#3D3A5C"/><feComposite in2="SourceAlpha" operator="in"/></filter>
      <clipPath id="hl"><rect x="0" y="0" width="0.5" height="1"/></clipPath>`;
    sh.left.forEach((it, i) => {
      const y = y0 + i * gap, g = s("g", {}, svg);
      if (it.group) {
        const [nm, k] = it.group, sz = k > 3 ? 54 : 66;
        const cols = Math.min(k, 3);
        for (let j = 0; j < k; j++) icon(g, nm, 60 + (j % cols) * (sz + 4), y + (k > 3 ? (j < 3 ? -30 : 30) : 0), sz);
      } else if (it.half) {
        halfImg(g, it.img, 170, y, 175, "L");
      } else if (it.txt) {
        s("circle", { cx: 160, cy: y, r: 62, fill: "#EFEDFE", stroke: "#7C6CE6", "stroke-width": 4 }, g);
        s("text", { x: 160, y: y + 32, "font-size": 92, "font-weight": 800, "font-family": "Baloo 2, Nunito, sans-serif", "text-anchor": "middle", fill: "#7C6CE6" }, g).textContent = it.txt;
      } else icon(g, it.img, 150, y, 120);
      s("circle", { cx: 300, cy: y, r: 14, fill: "#17254A" }, svg);
      L.push({ i, x: 300, y });
    });
    order.forEach((li, j) => {
      const y = y0 + j * gap, g = s("g", {}, svg), it = sh.left[li];
      if (sh.right === "dice") dice(g, 650, y, it.k);
      else if (sh.right === "same") icon(g, it.img, 650, y, 120);
      else if (sh.right === "shadow") icon(g, it.img, 650, y, 120, { filter: "url(#shadow)" });
      else if (sh.right === "half") halfImg(g, it.img, 630, y, 175, "R");
      else if (sh.right === "crayon") crayon(g, 650, y, it.col);
      s("circle", { cx: 500, cy: y, r: 14, fill: "#17254A" }, svg);
      R.push({ i: li, x: 500, y });
    });
    const lines = s("g", {}, svg);
    let drag = null, done = 0, sel = null;
    const near = (arr, p, maxX) => arr.find((o) => Math.abs(o.y - p.y) < gap / 2 && (maxX ? p.x < maxX : p.x > 420));
    const ring = s("rect", { x: 14, y: 0, width: 300, height: gap - 16, rx: 24, fill: "#FFF3C4", stroke: "#FF8A3D", "stroke-width": 5, opacity: 0, class: "selring" });
    svg.insertBefore(ring, svg.firstChild.nextSibling);
    api.hintTarget = () => { const a = L.find((o) => !o.ok); if (!a) return null; return a; };
    const finish = (a, b, line) => {
      line.setAttribute("x1", a.x); line.setAttribute("y1", a.y); line.setAttribute("x2", b.x); line.setAttribute("y2", b.y);
      a.ok = b.ok = true; done++; good(); api.praise(); api.star({ x: b.x + 150, y: b.y - 50 }); api.part(done, n);
    };
    svg.addEventListener("pointerdown", (ev) => {
      const p = svgPoint(svg, ev);
      if (sel) { // mode ketuk-ketuk: sudah memilih gambar kiri, sekarang ketuk pasangannya
        const b = near(R, p), a = sel; sel = null; ring.setAttribute("opacity", 0);
        if (b && !b.ok) {
          const line = s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: INK[a.i % INK.length], "stroke-width": 12, "stroke-linecap": "round" }, lines);
          if (b.i === a.i) finish(a, b, line); else { bad(); api.wiggle(line); setTimeout(() => line.remove(), 450); }
          return;
        }
      }
      const a = near(L, p, 380);
      if (!a || a.ok) return;
      svg.setPointerCapture(ev.pointerId);
      drag = { a, p0: p, line: s("line", { x1: a.x, y1: a.y, x2: p.x, y2: p.y, stroke: INK[a.i % INK.length], "stroke-width": 12, "stroke-linecap": "round" }, lines) };
    });
    svg.addEventListener("pointermove", (ev) => {
      if (!drag) return; const p = svgPoint(svg, ev);
      drag.line.setAttribute("x2", p.x); drag.line.setAttribute("y2", p.y);
    });
    svg.addEventListener("pointerup", (ev) => {
      if (!drag) return; const p = svgPoint(svg, ev), b = near(R, p);
      const d = drag; drag = null;
      if (dist(p, d.p0) < 25) { // hanya diketuk: pilih gambar ini, lalu ketuk pasangannya
        d.line.remove(); sel = d.a; pop();
        ring.setAttribute("y", d.a.y - (gap - 16) / 2); ring.setAttribute("opacity", 1);
        return;
      }
      if (b && b.i === d.a.i && !b.ok) finish(d.a, b, d.line);
      else { if (b) { bad(); api.wiggle(d.line); setTimeout(() => d.line.remove(), 450); } else d.line.remove(); }
    });
  }
  function halfImg(g, name, x, y, size, side) {
    // tampilkan separuh kiri/kanan gambar, digeser supaya separuhnya berada di tengah x
    const id = "c" + Math.random().toString(36).slice(2);
    const sh = side === "L" ? size / 4 : -size / 4;
    const w = s("g", { transform: `translate(${sh} 0)` }, g);
    s("clipPath", { id }, w).appendChild(s("rect", { x: side === "L" ? x - size / 2 : x, y: y - size / 2, width: size / 2, height: size }));
    icon(w, name, x, y, size, { "clip-path": `url(#${id})` });
    s("line", { x1: x, y1: y - size / 2, x2: x, y2: y + size / 2, stroke: "#9AA6C0", "stroke-width": 3, "stroke-dasharray": "8 6" }, w);
  }
  function crayon(g, x, y, col) {
    s("path", { d: `M${x - 90} ${y - 22} h150 l40 22 l-40 22 h-150 z`, fill: col, stroke: "#17254A", "stroke-width": 4 }, g);
    s("rect", { x: x - 60, y: y - 22, width: 70, height: 44, fill: "#fff", opacity: 0.35 }, g);
  }

  function actPick(svg, sh, api) {
    let done = 0;
    const n = sh.rows.length, gap = 205, y0 = 140;
    sh.rows.forEach((row, ri) => {
      const y = y0 + ri * gap;
      s("rect", { x: 20, y: y - 90, width: 760, height: 180, rx: 26, fill: ri % 2 ? "#FFF1F6" : "#EAF6FE" }, svg);
      const opts = [];
      if (row.boxes) {
        row.boxes.forEach(([nm, k], j) => {
          const x = 215 + j * 370, g = s("g", { class: "tap" }, svg);
          s("rect", { x: x - 165, y: y - 75, width: 330, height: 150, rx: 22, fill: "#fff", stroke: "#17254A", "stroke-width": 4 }, g);
          const sz = 70;
          for (let i = 0; i < k; i++) icon(g, nm, x - ((k - 1) * (sz + 6)) / 2 + i * (sz + 6), y, sz);
          opts.push({ g, x, y, rx: 175, ry: 88 });
        });
      } else {
        row.imgs.forEach((im, j) => {
          const cnt = row.imgs.length, x = cnt === 3 ? 160 + j * 240 : 115 + j * 190, g = s("g", { class: "tap" }, svg);
          s("rect", { x: x - 85, y: y - 85, width: 170, height: 170, fill: "transparent" }, g);
          const ic = icon(g, im.n, x, y, im.z);
          if (im.flip) ic.setAttribute("transform", `translate(${2 * x} 0) scale(-1 1)`);
          opts.push({ g, x, y, rx: Math.max(im.z, 90) * 0.68, ry: Math.max(im.z, 90) * 0.68 });
        });
      }
      let rowOk = false, miss = 0;
      opts.forEach((o, j) => o.g.addEventListener("click", () => {
        if (rowOk) return;
        if (j === row.ok) {
          rowOk = true; done++; api.praise();
          if (sh.mark === "x") s("path", { d: `M${o.x - 60} ${o.y - 60} L${o.x + 60} ${o.y + 60} M${o.x + 60} ${o.y - 60} L${o.x - 60} ${o.y + 60}`, stroke: "#F25C54", "stroke-width": 14, "stroke-linecap": "round", class: "mark" }, svg);
          else s("ellipse", { cx: o.x, cy: o.y, rx: o.rx, ry: o.ry, fill: "none", stroke: "#FF8A3D", "stroke-width": 10, class: "mark" }, svg);
          good(); api.star({ x: 750, y: y - 70 }); api.part(done, n);
        } else { bad(); api.wiggle(o.g); if (++miss >= 2) api.pulse(opts[row.ok].g); }
      }));
    });
  }

  function actStars(svg, sh, api) {
    const r = rng(sh.seed || 19), names = ["apel", "ikan", "daun", "bola", "bunga", "burung", "kue"];
    const cells = [];
    for (let i = 0; i < 20; i++) cells.push(i);
    const starIdx = new Set(shuffle(cells, r).slice(0, 5 + Math.floor(r() * 4)));
    let found = 0;
    cells.forEach((i) => {
      const x = 100 + (i % 4) * 200, y = 130 + Math.floor(i / 4) * 165;
      const isStar = starIdx.has(i), nm = isStar ? "bintang" : names[Math.floor(r() * names.length)];
      const g = s("g", { class: "tap" }, svg);
      s("rect", { x: x - 80, y: y - 75, width: 160, height: 150, fill: "transparent" }, g);
      icon(g, nm, x, y, 95 + Math.floor(r() * 25));
      let on = false;
      g.addEventListener("click", () => {
        if (on) return;
        if (isStar) {
          on = true; found++;
          s("circle", { cx: x, cy: y, r: 66, fill: "none", stroke: "#FF8A3D", "stroke-width": 10, class: "mark" }, svg);
          good(); say(ANGKA[found] || ""); api.part(found, starIdx.size);
        } else { bad(); api.wiggle(g); }
      });
    });
  }

  function actPattern(svg, sh, api) {
    let done = 0;
    sh.rows.forEach((row, ri) => {
      const y = 140 + ri * 205;
      s("rect", { x: 20, y: y - 90, width: 760, height: 180, rx: 26, fill: ri % 2 ? "#FFF1F6" : "#EAF6FE" }, svg);
      row.seq.forEach((nm, i) => icon(svg, nm, 60 + i * 78, y - 20, 72));
      const qx = 60 + row.seq.length * 78;
      const q = s("rect", { x: qx - 40, y: y - 60, width: 80, height: 80, rx: 14, fill: "#fff", stroke: "#17254A", "stroke-width": 4, "stroke-dasharray": "10 8" }, svg);
      const qt = s("text", { x: qx, y: y - 4, "font-size": 50, "font-weight": 800, "text-anchor": "middle", fill: "#17254A" }, svg); qt.textContent = "?";
      s("line", { x1: 527, y1: y - 75, x2: 527, y2: y + 75, stroke: "#17254A", "stroke-width": 3, "stroke-dasharray": "6 8", opacity: 0.4 }, svg);
      s("text", { x: 670, y: y + 66, "font-size": 22, "font-weight": 800, "text-anchor": "middle", fill: "#4B5878" }, svg).textContent = "pilih:";
      let ok = false;
      const n3 = row.alt.length > 2, bw = n3 ? 76 : 96;
      row.alt.forEach((nm, j) => {
        const x = n3 ? 582 + j * 88 : 612 + j * 115, g = s("g", { class: "tap" }, svg);
        s("rect", { x: x - bw / 2, y: y - 20 - bw / 2, width: bw, height: bw, rx: 18, fill: "#FFF6D6", stroke: "#17254A", "stroke-width": 3 }, g);
        s("rect", { x: x - bw / 2 - 6, y: y - 90, width: bw + 12, height: 180, fill: "transparent" }, g);
        icon(g, nm, x, y - 20, n3 ? 62 : 76);
        g.addEventListener("click", () => {
          if (ok) return;
          if (nm === row.ans) {
            ok = true; done++; qt.remove(); q.setAttribute("stroke-dasharray", "0");
            icon(svg, nm, qx, y - 20, 74).classList.add("drop");
            s("rect", { x: x - bw / 2 - 6, y: y - 26 - bw / 2, width: bw + 12, height: bw + 12, rx: 22, fill: "none", stroke: "#FF8A3D", "stroke-width": 8, class: "mark" }, svg);
            good(); api.part(done, sh.rows.length);
          } else { bad(); api.wiggle(g); }
        });
      });
    });
  }

  function maze(n, seed) {
    const r = rng(seed), wall = [];
    // wall[c] = {r: kanan tertutup, b: bawah tertutup}
    for (let i = 0; i < n * n; i++) wall.push({ r: true, b: true });
    const seen = new Set([0]), stack = [0];
    while (stack.length) {
      const c = stack[stack.length - 1], x = c % n, y = (c / n) | 0;
      const nb = [];
      if (x > 0 && !seen.has(c - 1)) nb.push(c - 1);
      if (x < n - 1 && !seen.has(c + 1)) nb.push(c + 1);
      if (y > 0 && !seen.has(c - n)) nb.push(c - n);
      if (y < n - 1 && !seen.has(c + n)) nb.push(c + n);
      if (!nb.length) { stack.pop(); continue; }
      const m = nb[Math.floor(r() * nb.length)];
      if (m === c + 1) wall[c].r = false; else if (m === c - 1) wall[m].r = false; else if (m === c + n) wall[c].b = false; else wall[m].b = false;
      seen.add(m); stack.push(m);
    }
    return wall;
  }
  function mazePath(n, seed) {
    const size = 600, cs = size / n, ox = 100, oy = 170, wall = maze(n, seed);
    let d = `M${ox} ${oy} H${ox + size} M${ox} ${oy} V${oy + size}`;
    wall.forEach((w, c) => {
      const x = ox + (c % n) * cs, y = oy + ((c / n) | 0) * cs;
      if (w.r && !(c === n * n - 1)) d += ` M${x + cs} ${y} V${y + cs}`;
      if (w.b) d += ` M${x} ${y + cs} H${x + cs}`;
    });
    return d;
  }
  function actMaze(svg, sh, api) {
    const n = sh.n, size = 600, cs = size / n, ox = 100, oy = 170, wall = maze(n, sh.seed);
    const open = (a, b) => {
      const ax = a % n, bx = b % n;
      if (b === a + 1 && bx === ax + 1) return !wall[a].r;
      if (b === a - 1 && bx === ax - 1) return !wall[b].r;
      if (b === a + n) return !wall[a].b;
      if (b === a - n) return !wall[b].b;
      return false;
    };
    s("rect", { x: ox, y: oy, width: size, height: size, rx: 10, fill: "#FFF1F6" }, svg);
    const wd = n > 4 ? 12 : 16;
    const d = mazePath(n, sh.seed);
    s("path", { d, stroke: "#E2508C", "stroke-width": wd, "stroke-linecap": "round", fill: "none" }, svg);
    const ctr = (c) => ({ x: ox + (c % n) * cs + cs / 2, y: oy + ((c / n) | 0) * cs + cs / 2 });
    const goal = n * n - 1;
    const mover = icon(svg, sh.from, ox - 45, oy + cs / 2 - 70, 110, { class: "mover" });
    icon(svg, sh.to, ox + size + 50, oy + size - cs / 2, 100);
    s("circle", { cx: ctr(0).x, cy: ctr(0).y, r: 13, fill: "#46C28F", stroke: "#17254A", "stroke-width": 3 }, svg);
    // jalur sel (tipis, sebagai bantuan) + coretan jari asli di atasnya
    const line = s("polyline", { fill: "none", stroke: "#FFD9B8", "stroke-width": Math.max(12, cs * 0.22), "stroke-linecap": "round", "stroke-linejoin": "round", class: "ink" }, svg);
    const inkLayer = s("g", { class: "inklayer" }, svg);
    let stroke = null;
    const addPt = (p) => { if (!stroke) return; const l = stroke.p[stroke.p.length - 1]; if (Math.hypot(p.x - l[0], p.y - l[1]) < 2.5) return; stroke.p.push([Math.round(p.x), Math.round(p.y)]); stroke.el.setAttribute("points", stroke.el.getAttribute("points") + ` ${p.x},${p.y}`); };
    if (TEST) window.__kikoSolve = () => { // untuk uji otomatis saja
      const prev = { 0: -1 }, q = [0];
      while (q.length) { const c = q.shift(); [c + 1, c - 1, c + n, c - n].forEach((m) => { if (m >= 0 && m < n * n && !(m in prev) && open(c, m)) { prev[m] = c; q.push(m); } }); }
      const out = []; for (let c = goal; c >= 0; c = prev[c]) out.unshift(ctr(c));
      const pts = []; for (let i = 1; i < out.length; i++) for (let t = 0; t <= 1; t += 0.2) pts.push({ x: out[i - 1].x + (out[i].x - out[i - 1].x) * t, y: out[i - 1].y + (out[i].y - out[i - 1].y) * t });
      return pts;
    };
    let path = [0], active = false, finished = false;
    const draw = () => {
      line.setAttribute("points", path.map((c) => { const p = ctr(c); return `${p.x},${p.y}`; }).join(" "));
      svg.appendChild(mover);
      const q = ctr(path[path.length - 1]), z = Math.min(110, cs * 0.9) / 110;
      if (path.length > 1 || mover.getAttribute("transform")) mover.setAttribute("transform", `translate(${q.x} ${q.y}) scale(${z}) translate(${-(ox - 45)} ${-(oy + cs / 2 - 70)})`);
    };
    draw();
    const cellAt = (p) => { const x = Math.floor((p.x - ox) / cs), y = Math.floor((p.y - oy) / cs); return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
    svg.addEventListener("pointerdown", (ev) => {
      if (finished) return;
      const c = cellAt(svgPoint(svg, ev));
      const k = path.indexOf(c);
      if (k >= 0) {
        path = path.slice(0, k + 1); draw(); active = true; svg.setPointerCapture(ev.pointerId);
        const p = svgPoint(svg, ev), col = api.crayon();
        stroke = { c: col, p: [[Math.round(p.x), Math.round(p.y)]] };
        stroke.el = s("polyline", { points: `${p.x},${p.y}`, fill: "none", stroke: col, "stroke-width": 10, "stroke-linecap": "round", "stroke-linejoin": "round", class: "ink" }, inkLayer);
        api.strokes.push(stroke);
      }
      else api.hint(svgPoint(svg, ev));
    });
    svg.addEventListener("pointermove", (ev) => {
      if (!active) return;
      addPt(svgPoint(svg, ev));
      const c = cellAt(svgPoint(svg, ev)), last = path[path.length - 1];
      if (c < 0 || c === last) return;
      if (path.length > 1 && c === path[path.length - 2]) { path.pop(); draw(); return; }
      // jari cepat bisa melompati sel: cari jalan terbuka terpendek (maks 3 langkah) dari sel terakhir
      const step = (from, to) => {
        const prev = { [from]: -1 }, q = [[from, 0]];
        while (q.length) { const [x, dd] = q.shift(); if (x === to) break; if (dd >= 3) continue; [x + 1, x - 1, x + n, x - n].forEach((m) => { if (m >= 0 && m < n * n && !(m in prev) && open(x, m) && !path.includes(m)) { prev[m] = x; q.push([m, dd + 1]); } }); }
        if (!(to in prev)) return null; const out = []; for (let x = to; x !== from; x = prev[x]) out.unshift(x); return out;
      };
      const seg = step(last, c);
      if (seg) {
        seg.forEach((x) => path.push(x)); draw(); pop();
        if (path.includes(goal)) { finished = true; active = false; good(); api.part(1, 1); }
      }
    });
    const up = () => { active = false; stroke = null; };
    svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  }

  const PALET = ["#E63946", "#FF8A3D", "#FFC300", "#3BB273", "#3A86FF", "#9487F2", "#F58AB5", "#8D5A3B", "#7CC4F4", "#A7D676", "#FFE0B5", "#FFFFFF"];
  function actColor(stage, b, api) {
    const wrap = h("div", { class: "colorwrap" });
    const cv = h("canvas", { width: 900, height: 900, class: "colorcv", "aria-label": "Gambar untuk diwarnai" });
    const pal = h("div", { class: "palet" });
    let color = PALET[1];
    PALET.forEach((c, i) => {
      const btn = h("button", { class: "sw" + (i === 1 ? " on" : ""), style: `background:${c}`, "aria-label": i === 11 ? "Hapus (putih)" : "Warna", onclick: () => { color = c; pal.querySelectorAll(".sw").forEach((x) => x.classList.remove("on")); btn.classList.add("on"); pop(); } }, i === 11 ? "🧽" : "");
      pal.append(btn);
    });
    const contoh = h("figure", { class: "contoh" }, h("img", { src: IMG(b.img + "-contoh"), alt: "Contoh warna" }), h("figcaption", {}, "Contoh warna"));
    wrap.append(cv, h("div", { class: "side" }, pal, contoh));
    stage.append(wrap);
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    const img = new Image();
    img.onload = () => {
      const w = 900, hh = 900;
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, hh); ctx.drawImage(img, 0, 0, w, hh);
      const line = ctx.getImageData(0, 0, w, hh);
      const N = w * hh, isLine = new Uint8Array(N), lab = new Int32Array(N).fill(-1);
      for (let i = 0; i < N; i++) isLine[i] = line.data[i * 4] < 128 ? 1 : 0;
      // beri label tiap area tertutup
      const regions = []; const q = new Int32Array(N);
      for (let i = 0; i < N; i++) {
        if (isLine[i] || lab[i] >= 0) continue;
        const id = regions.length, list = []; let qh = 0, qt = 0; q[qt++] = i; lab[i] = id;
        while (qh < qt) {
          const p = q[qh++]; list.push(p); const x = p % w;
          const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w];
          for (const m of nb) if (m >= 0 && m < N && !isLine[m] && lab[m] < 0) { lab[m] = id; q[qt++] = m; }
        }
        regions.push(list);
      }
      const col = ctx.createImageData(w, hh); col.data.fill(255);
      const base = document.createElement("canvas"); base.width = w; base.height = hh;
      const bctx = base.getContext("2d"); bctx.drawImage(img, 0, 0, w, hh);
      const render = () => { ctx.putImageData(col, 0, 0); ctx.globalCompositeOperation = "multiply"; ctx.drawImage(base, 0, 0); ctx.globalCompositeOperation = "source-over"; };
      render();
      let painted = new Set();
      cv.addEventListener("pointerdown", (ev) => {
        const rc = cv.getBoundingClientRect();
        let x = Math.round(((ev.clientX - rc.left) / rc.width) * w), y = Math.round(((ev.clientY - rc.top) / rc.height) * hh);
        let p = y * w + x;
        if (lab[p] < 0) { // kena garis: cari area terdekat
          outer: for (let r = 1; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const m = (y + dy) * w + x + dx; if (m >= 0 && m < N && lab[m] >= 0) { p = m; break outer; } }
        }
        const id = lab[p]; if (id == null || id < 0) return;
        const v = parseInt(color.slice(1), 16), R = v >> 16, G = (v >> 8) & 255, B = v & 255;
        for (const m of regions[id]) { col.data[m * 4] = R; col.data[m * 4 + 1] = G; col.data[m * 4 + 2] = B; }
        render(); pop();
        if (color !== "#FFFFFF") painted.add(id); else painted.delete(id);
        api.part(Math.min(painted.size, 6), 6);
      });
    };
    img.src = "img/" + b.img + ".png";
  }

  /* ---------- layar ---------- */
  const app = $("#app");
  const idOf = (key) => (/^\d+$/.test(key) ? +key : key);
  const titleOf = (id) => (typeof id === "number" ? NOTES[id].t : BONUS[id].t);
  const ACTS = { trace: actTrace, button: actButton, dots: actDots, match: actMatch, pick: actPick, stars: actStars, pattern: actPattern, maze: actMaze };
  const LEVELS = [], KX = { s, h, icon, IMG, rng, shuffle, svgPoint, dist, good, bad, pop, win, say, INK, P, ICONS, pick1, GEN, BONUS, ACTS, LEVELS, rowsH, W, H };
  if (window.KIKO_EXT) window.KIKO_EXT(KX);
  const lvOf = (id) => (BONUS[id] && BONUS[id].lv ? LEVELS[BONUS[id].lv - 1] : null);
  const order = [];
  BAGIAN.forEach((b) => { for (let d = b.from; d <= b.to; d++) order.push(d); b.bonus.forEach((x) => order.push(x)); });
  LEVELS.forEach((L) => L.ids.forEach((x) => order.push(x)));
  const hashOf = (id) => (lvOf(id) ? "#lv-" + id : typeof id === "number" ? "#hari-" + id : "#bonus-" + id);

  function route() {
    flush();
    const m = location.hash.match(/^#(hari|bonus|lv)-(.+)$/);
    window.scrollTo(0, 0);
    const lm = location.hash.match(/^#level-(\d)$/);
    if (lm && LEVELS[+lm[1] - 1]) return levelPage(LEVELS[+lm[1] - 1]);
    if (m) {
      const id = m[1] === "hari" ? +m[2] : m[2];
      if ((typeof id === "number" && NOTES[id]) || BONUS[id]) return canOpen(id) ? sheet(id) : (home(), lockModal(id));
    }
    home();
  }

  /* ---------- riwayat coretan ---------- */
  // Setiap percobaan jiplak/labirin disimpan apa adanya, supaya Bunda bisa melihat coretan
  // yang awalnya mencong-mencong pelan-pelan jadi lurus.
  let pending = null;
  const hasHist = (sh) => sh && (sh.type === "trace" || sh.type === "maze" || sh.type === "dots2");
  function flush() {
    if (!pending || pending.saved || !pending.strokes.length) return;
    pending.saved = true;
    ST.hist = ST.hist || {};
    const list = (ST.hist[pending.id] = ST.hist[pending.id] || []);
    list.push({ t: Date.now(), v: pending.v, ok: pending.ok ? 1 : 0, s: pending.strokes.map((k) => ({ c: k.c, p: k.p.filter((_, i, a) => i % 3 === 0 || i === a.length - 1) })) });
    // simpan 2 percobaan pertama + 10 terakhir, supaya perbandingan awal vs sekarang tetap ada
    if (list.length > 12) list.splice(2, list.length - 12);
    save();
  }
  function thumb(id, att, big) {
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: big ? "thumb big" : "thumb" });
    let sh; try { sh = makeSheet(id, att.v); } catch (e) { sh = null; }
    if (sh && sh.type === "trace") sh.items.forEach((it) => s("path", { d: it.d, fill: "none", stroke: "#DDE3EE", "stroke-width": it.g === "wide" ? 60 : 10, "stroke-linecap": "round" }, svg));
    if (sh && sh.type === "dots2" && KX.dotPts) s("polygon", { points: KX.dotPts(sh).map((q) => q.x + "," + q.y).join(" "), fill: "none", stroke: "#DDE3EE", "stroke-width": 10 }, svg);
    if (sh && sh.type === "maze") s("path", { d: mazePath(sh.n, sh.seed), fill: "none", stroke: "#F3B6CF", "stroke-width": 12, "stroke-linecap": "round" }, svg);
    att.s.forEach((k) => s("polyline", { points: k.p.map((q) => q.join(",")).join(" "), fill: "none", stroke: k.c, "stroke-width": 14, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg));
    return svg;
  }
  const tgl = (t) => new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  function histPanel(id) {
    const list = (ST.hist && ST.hist[id]) || [];
    if (!list.length) return null;
    const grid = h("div", { class: "hgrid" });
    list.slice().reverse().forEach((a, i) => grid.append(h("figure", {}, thumb(id, a), h("figcaption", {}, `#${list.length - i} · ${tgl(a.t)}${a.ok ? " ⭐" : ""}`))));
    return h("details", { class: "riwayat", open: "" },
      h("summary", {}, `📈 Riwayat coretan (${list.length} percobaan)`),
      h("p", { class: "small" }, "Coretan disimpan apa adanya di perangkat ini. Wajar kalau awalnya mencong-mencong, lihat bagaimana pelan-pelan makin rapi."),
      grid);
  }
  function progressSection() {
    const ids = Object.keys(ST.hist || {}).filter((k) => ST.hist[k].length >= 2);
    if (!ids.length) return null;
    const rows = ids.map((k) => {
      const id = /^\d+$/.test(k) ? +k : k, l = ST.hist[k];
      return h("a", { class: "pcard", href: hashOf(id) },
        h("b", {}, (typeof id === "number" ? `Hari ${id} · ` : "") + titleOf(id)),
        h("div", { class: "pair" }, h("figure", {}, thumb(id, l[0]), h("figcaption", {}, `Pertama · ${tgl(l[0].t)}`)), h("span", { class: "arrow" }, "➜"), h("figure", {}, thumb(id, l[l.length - 1]), h("figcaption", {}, `Terbaru · ${tgl(l[l.length - 1].t)}`))));
    });
    return h("section", { class: "wrap perkembangan" }, h("h2", {}, "📈 Perkembangan coretan"), h("p", { class: "small" }, "Coretan pertama dibandingkan dengan yang terbaru."), h("div", { class: "pgrid" }, rows));
  }

  const nextUp = () => order.find((id) => typeof id === "number" && !ST.done[id] && canOpen(id)) ?? order.find((id) => !ST.done[id] && canOpen(id));
  function home() {
    document.body.classList.remove("fokus");
    document.title = "Lembar Kiko Online · Program 30 Hari | Anak Tangga Q";
    app.innerHTML = "";
    const doneCount = Object.keys(ST.done).length;
    const map = h("div", { class: "peta" });
    BAGIAN.forEach((b) => {
      const tiles = h("div", { class: "tiles" });
      for (let d = b.from; d <= b.to; d++) tiles.append(tile(d, b));
      b.bonus.forEach((x) => tiles.append(tile(x, b)));
      map.append(h("section", { class: "bagian c-" + b.col }, h("h2", {}, `${b.emo} ${b.name}`, h("small", {}, b.note ? " " + b.note : ` Hari ${b.from}–${b.to}`)), tiles));
    });
    const kodeBox = unlocked() ? h("p", { class: "unlocked" }, "✅ Semua 30 lembar dan bonus sudah terbuka di perangkat ini.") : codeForm();
    app.append(...[
      h("header", { class: "hero wrap" },
        h("div", {},
          h("span", { class: "eyebrow" }, "Petualangan Kiko · Tangga 1"),
          h("h1", {}, "Lembar Kiko ", h("span", {}, "langsung di layar")),
          h("p", { class: "lead" }, "Kerjakan pakai jari di HP atau tablet: jiplak garis, labirin, mewarnai. Hari 1–10 gratis, tiap lembar bisa dicetak."),
          nextUp() != null ? h("a", { class: "btn primary big", href: hashOf(nextUp()) }, Object.keys(ST.done).length ? `▶ Lanjutkan: ${typeof nextUp() === "number" ? "Hari " + nextUp() : titleOf(nextUp())}` : "▶ Mulai Hari 1") : null,
          h("div", { class: "progress" }, h("b", {}, `⭐ ${Object.keys(ST.done).filter((k) => /^\d+$/.test(k)).length} / 30`), " hari selesai di perangkat ini")),
        h("img", { class: "kiko-hero", src: IMG("kiko"), alt: "Kiko melambai" })),
      levelSection(),
      h("div", { class: "wrap tips" },
        h("div", { class: "tip c1" }, h("b", {}, "1 · Main"), " Gerak badan dulu, sesuai catatan di tiap lembar."),
        h("div", { class: "tip c2" }, h("b", {}, "2 · Pegang"), " Pakai benda di rumah: kancing, nampan beras."),
        h("div", { class: "tip c3" }, h("b", {}, "3 · Tulis"), " Kerjakan lembarnya di layar, atau cetak lalu pakai krayon.")),
      progressSection(),
      h("div", { class: "wrap" }, h("h2", { class: "maptitle" }, "🗺️ Program 30 Hari"), map),
      h("div", { class: "wrap buybox" },
        h("div", {},
          h("h2", {}, unlocked() ? "Mau versi cetak lengkapnya?" : "Hari 1–10 gratis. Mau lanjut sampai Hari 30?"),
          h("p", {}, `Versi lengkap ${CFG.harga} sekali bayar: PDF 48 halaman siap cetak (30 lembar harian, 6 bonus mewarnai, Peta 30 Hari, sertifikat) plus kode untuk membuka semua lembar di sini.`),
          h("div", { class: "actions" },
            h("a", { class: "btn primary", href: CFG.linkBeli, target: "_blank", rel: "noopener" }, `Beli versi lengkap · ${CFG.harga}`),
            h("a", { class: "btn", href: CFG.linkGratis, target: "_blank", rel: "noopener" }, "🎁 PDF 10 lembar gratis"))),
        kodeBox),
      h("footer", { class: "wrap" }, h("p", {}, "Kemajuan anak disimpan di perangkat ini saja, tanpa akun. "), h("a", { href: "../program-30-hari/" }, "Tentang Program 30 Hari"), " · ", h("a", { href: "../" }, "Beranda Anak Tangga Q"))].filter(Boolean));
  }
  /* ---------- layar penuh ---------- */
  // Pakai Fullscreen API kalau ada (Android, tablet, laptop). Di iPhone yang tidak mendukung,
  // tetap masuk "mode fokus": hanya lembar yang tampil dan gambarnya dibuat sebesar layar.
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsOn = () => document.body.classList.contains("fokus");
  function setFs(on) {
    document.body.classList.toggle("fokus", on);
    const de = document.documentElement;
    try {
      if (on && !fsEl()) { const r = de.requestFullscreen || de.webkitRequestFullscreen; if (r) { const pr = r.call(de, { navigationUI: "hide" }); pr && pr.catch && pr.catch(() => {}); } }
      if (!on && fsEl()) { const x = document.exitFullscreen || document.webkitExitFullscreen; x && x.call(document); }
    } catch (e) {}
    document.querySelectorAll(".fsbtn").forEach((b) => { b.textContent = on ? "↙︎" : "⛶"; b.setAttribute("aria-label", on ? "Keluar layar penuh" : "Layar penuh"); b.title = on ? "Keluar layar penuh" : "Layar penuh"; });
    const svg = document.querySelector("svg.act"); if (svg) window.dispatchEvent(new Event("resize"));
    pop();
  }
  const fsButton = () => h("button", { class: "btn s fsbtn", onclick: () => setFs(!fsOn()), "aria-label": fsOn() ? "Keluar layar penuh" : "Layar penuh", title: fsOn() ? "Keluar layar penuh" : "Layar penuh" }, fsOn() ? "↙︎" : "⛶");
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => { if (!fsEl() && fsOn()) setFs(false); }));

  /* ---------- tangga level ---------- */
  const lvDone = (L) => L.ids.filter((x) => ST.done[x]).length;
  const lvOpen = (L) => canOpen(L.ids[0]);
  function levelCard(L) {
    const k = lvDone(L), full = k === L.ids.length, open = lvOpen(L);
    return h("a", { class: `lvcard c-${L.col}` + (full ? " full" : "") + (open ? "" : " locked"), href: "#level-" + L.n },
      h("span", { class: "lvn" }, "Level " + L.n),
      h("span", { class: "lvemo" }, L.emo),
      h("b", {}, L.name),
      h("span", { class: "lvbar" }, h("i", { style: `width:${Math.round((k / L.ids.length) * 100)}%` })),
      h("span", { class: "lvk" }, open ? `${k}/${L.ids.length}` : "🔒 versi lengkap"),
      h("span", { class: "badge" + (full ? " got" : ""), title: full ? "Lencana didapat" : "Lencana belum didapat" }, L.badge));
  }
  function levelSection() {
    if (!LEVELS.length) return null;
    return h("section", { class: "wrap tangga" },
      h("h2", {}, "🪜 Tangga Level Kiko ", h("small", {}, `${LEVELS.length} level · ${LEVELS.reduce((a, L) => a + L.ids.length, 0)} lembar`)),
      h("p", { class: "small" }, "Tiap level 15 lembar. Selesaikan semua untuk dapat lencana. Level 1 gratis."),
      h("div", { class: "lvgrid" }, LEVELS.map(levelCard)));
  }
  function levelPage(L) {
    flush(); document.body.classList.remove("fokus");
    document.title = `Level ${L.n}: ${L.name} | Lembar Kiko`;
    app.innerHTML = "";
    const k = lvDone(L), full = k === L.ids.length, nextId = L.ids.find((x) => !ST.done[x]) || L.ids[0];
    const tiles = h("div", { class: "tiles" }, L.ids.map((x) => tile(x)));
    const nextL = LEVELS[L.n];
    app.append(h("div", { class: "wrap lvpage" },
      h("div", { class: "bar" }, h("a", { class: "btn s", href: "#" }, "← Peta"), h("b", { class: "bartitle" }, `${L.emo} Level ${L.n}`), h("span")),
      h("header", { class: `lvhead c-${L.col}` },
        h("div", {},
          h("span", { class: "eyebrow" }, `${L.emo} Level ${L.n} dari ${LEVELS.length}`),
          h("h1", {}, L.name),
          h("p", { class: "lead" }, h("b", {}, "Setelah level ini anak terbiasa: "), L.goal),
          h("div", { class: "lvbar big" }, h("i", { style: `width:${Math.round((k / L.ids.length) * 100)}%` })),
          h("p", {}, `⭐ ${k} / ${L.ids.length} lembar selesai`),
          lvOpen(L) ? h("a", { class: "btn primary big", href: hashOf(nextId) }, k ? (full ? "↺ Main lagi" : "▶ Lanjutkan") : "▶ Mulai Level " + L.n) : h("a", { class: "btn primary big", href: CFG.linkBeli, target: "_blank", rel: "noopener" }, `🔒 Buka dengan versi lengkap · ${CFG.harga}`)),
        h("div", { class: "badgebig" + (full ? " got" : "") }, h("span", {}, L.badge), h("small", {}, full ? "Lencana didapat!" : "Lencana menunggu"))),
      tiles,
      full ? h("div", { class: "actions center" }, h("button", { class: "btn mint", onclick: () => certificate(L) }, "🖨️ Cetak sertifikat Level " + L.n)) : null,
      nextL ? h("p", { class: "center" }, h("a", { class: "btn", href: "#level-" + nextL.n }, `Level ${nextL.n}: ${nextL.name} ›`)) : null,
      lvOpen(L) ? null : codeForm()));
  }
  function certificate(L) {
    document.querySelectorAll(".cert").forEach((c) => c.remove());
    const nama = ST.nama || "";
    const c = h("div", { class: "cert print-only" },
      h("div", { class: "cin" },
        h("img", { src: IMG("kiko"), alt: "" }),
        h("p", { class: "ct1" }, "SERTIFIKAT"),
        h("h1", {}, `Level ${L.n}: ${L.name}`),
        h("p", {}, "diberikan kepada"),
        h("p", { class: "cname" }, nama || "\u00a0"),
        h("p", {}, `karena sudah menyelesaikan ${L.ids.length} lembar dengan tekun. ${L.goal}`),
        h("div", { class: "cbadge" }, L.badge),
        h("p", { class: "small" }, `${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} · Anak Tangga Q · Petualangan Kiko`)));
    document.body.append(c); document.body.classList.add("printing-cert");
    const done = () => { document.body.classList.remove("printing-cert"); c.remove(); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    window.print();
    if (TEST) window.__cert = c;
  }
  const TICON = { 1: "tetes", 2: "awan", 3: "kiko", 4: "mobil", 5: "bola", 6: "bola", 7: "ikan", 8: "burung", 9: "kupu", 10: "kiko-jalan", 11: "apel", 12: "bintang", 13: "bunga", 14: "kue", 15: "daun", 16: "burung", 17: "matahari", 18: "apel", 19: "bintang", 20: "bola", 21: "wortel", 22: "kiko-jalan", 23: "kupu", 24: "kue", 25: "matahari", 26: "ikan", 27: "apel", 28: "wortel", 29: "tetes", 30: "rumah" };
  const tileImg = (id) => (typeof id === "number" ? IMG(TICON[id]) : BONUS[id].lv ? (BONUS[id].icon === "puz" ? "img/puz-apel.webp" : KX.textIcon(BONUS[id].icon) != null ? null : IMG(BONUS[id].icon)) : BONUS[id].img ? IMG(BONUS[id].img + "-contoh") : IMG(BONUS[id].ex ? ["kupu", "matahari", "bintang", "bola", "burung", "kiko-jalan", "daun", "awan"][+String(id).slice(1) - 1] : "apel"));
  function tile(id, b) {
    const isB = typeof id !== "number", open = canOpen(id), done = ST.done[id];
    const nh = ((ST.hist && ST.hist[id]) || []).length;
    const ti = tileImg(id), tx = isB && BONUS[id].lv ? KX.textIcon(BONUS[id].icon) : null;
    return h("a", { class: "tile" + (isB && !BONUS[id].ex && !BONUS[id].lv ? " bonus" : "") + (done ? " done" : "") + (open ? "" : " locked"), href: hashOf(id) },
      h("span", { class: "n" }, isB ? (BONUS[id].lv ? BONUS[id].idx : BONUS[id].ex ? "✏️" : "🎁") : id),
      h("span", { class: "t" }, titleOf(id)),
      tx != null ? h("span", { class: "ti tt" }, tx) : h("img", { class: "ti", src: ti, alt: "", loading: "lazy" }),
      h("span", { class: "st" }, done ? "⭐" : open ? "" : "🔒"),
      nh ? h("span", { class: "nh" }, `📈 ${nh}x`) : null);
  }
  function codeForm(msgEl) {
    const inp = h("input", { type: "text", placeholder: "KIKO-XXXX", autocomplete: "off", autocapitalize: "characters", "aria-label": "Kode akses" });
    const msg = msgEl || h("p", { class: "msg" });
    const go = async () => {
      if (await redeem(inp.value)) { msg.textContent = "Berhasil! Semua lembar terbuka."; good(); setTimeout(route, 700); }
      else { msg.textContent = "Kodenya belum cocok. Cek lagi huruf dan angkanya ya."; bad(); }
    };
    inp.addEventListener("keydown", (e) => e.key === "Enter" && go());
    return h("div", { class: "codebox" }, h("b", {}, "Sudah beli? Masukkan kode"), h("p", { class: "small" }, "Kodenya ada di halaman unduhan Lynk, bersama PDF-nya."), h("div", { class: "row" }, inp, h("button", { class: "btn mint", onclick: go }, "Buka")), msg);
  }
  /* ---------- penjaga orang tua sebelum membuka toko ---------- */
  // Anak memakai halaman ini sendiri, jadi setiap tautan beli dicegat dulu dengan hitungan singkat.
  function gerbangOrtu(url) {
    let x, y;
    const soal = h("p", { class: "soal", "aria-live": "polite" });
    const msg = h("p", { class: "small", role: "status" });
    const inp = h("input", { type: "text", inputmode: "numeric", autocomplete: "off", "aria-label": "Jawaban hitungan", maxlength: "3" });
    const acak = () => { x = 6 + Math.floor(Math.random() * 4); y = 4 + Math.floor(Math.random() * 6); soal.textContent = `Berapa ${x} × ${y}?`; inp.value = ""; };
    const isi = h("div", { class: "row" }, inp, h("button", { class: "btn mint", type: "submit" }, "Lanjut"));
    const form = h("form", { class: "codebox", onsubmit: (e) => {
      e.preventDefault();
      if (Number(inp.value.trim()) !== x * y) { msg.textContent = "Belum pas. Coba soal yang baru, ya."; acak(); return; }
      msg.textContent = "Terima kasih, Ayah Bunda.";
      form.replaceWith(h("a", { class: "btn primary", href: url, target: "_blank", rel: "noopener", "data-lolos": "1", onclick: () => { window.fbq && fbq("track", "InitiateCheckout"); setTimeout(() => m.remove(), 0); } }, "Buka toko Lynk"));
    } }, soal, isi);
    const m = h("div", { class: "modal gerbang", role: "dialog", "aria-modal": "true", "aria-label": "Khusus Ayah Bunda", onclick: (e) => e.target === m && m.remove(), onkeydown: (e) => e.key === "Escape" && m.remove() },
      h("div", { class: "box" },
        h("h2", {}, "👨‍👩‍👧 Khusus Ayah Bunda"),
        h("p", {}, "Jawab dulu untuk membuka toko."),
        form, msg,
        h("button", { class: "btn ghost", onclick: () => m.remove() }, "Kembali")));
    acak();
    document.body.append(m);
    inp.focus();
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.getAttribute("href") !== CFG.linkBeli || a.dataset.lolos) return;
    e.preventDefault();
    e.stopPropagation();
    gerbangOrtu(CFG.linkBeli);
  }, true);

  function lockModal(id) {
    history.replaceState(null, "", location.pathname + location.search);
    const m = h("div", { class: "modal", onclick: (e) => e.target === m && m.remove() },
      h("div", { class: "box" },
        h("img", { src: IMG("kiko"), alt: "", class: "mk" }),
        h("h2", {}, `🔒 ${titleOf(id)}`),
        h("p", {}, `Hari 1–10 dan Level 1 gratis. Lembar ini ada di versi lengkap (${CFG.harga}): PDF siap cetak + kode untuk membuka semua lembar di website.`),
        h("a", { class: "btn primary", href: CFG.linkBeli, target: "_blank", rel: "noopener" }, `Beli versi lengkap · ${CFG.harga}`),
        codeForm(),
        h("button", { class: "btn ghost", onclick: () => m.remove() }, "Nanti dulu")));
    document.body.append(m);
  }

  function sheet(id) {
    const isB = typeof id !== "number", N = isB ? null : NOTES[id], B = isB ? BONUS[id] : null;
    flush();
    const sh = isB && B.img ? null : makeSheet(id);
    window.__cur = { id, sh };
    pending = hasHist(sh) ? { id, v: varOf(id), strokes: [], saved: false } : null;
    const title = titleOf(id), ins = isB ? B.ins : N.ins;
    document.title = `${isB ? (B.lv ? "Level " + B.lv : "Bonus") : "Hari " + id}: ${title} | Lembar Kiko`;
    app.innerHTML = "";
    const idx = order.indexOf(id), next = order[idx + 1], prev = order[idx - 1];
    const LV = lvOf(id);
    const label = LV ? `${LV.emo} LEVEL ${LV.n} · ${B.idx}/15` : isB ? (B.ex ? "✏️ LATIHAN GARIS EKSTRA" : "🎁 HADIAH · BONUS") : `HARI ${id} · ${N.bag.toUpperCase()}`;
    const bar = h("div", { class: "bar" },
      LV ? h("a", { class: "btn s", href: "#level-" + LV.n, "aria-label": "Kembali ke level" }, "← Level " + LV.n) : h("a", { class: "btn s", href: "#", "aria-label": "Kembali ke peta" }, "← Peta"),
      h("div", { class: "prog", "aria-hidden": "true" }, h("i", {})),
      h("button", { class: "btn s", onclick: () => say(title + ". " + ins), "aria-label": "Bacakan perintah" }, "🔊"),
      fsButton(),
      h("button", { class: "btn s", onclick: () => window.print(), "aria-label": "Cetak lembar ini" }, "🖨️", h("span", { class: "hide-sm" }, " Cetak")));
    const bagCls = LV ? "t-" + LV.col : isB ? "t-pink" : "t-" + { Garis: "sky", Hitung: "sun", Amati: "mint", Logika: "violet" }[N.bag];
    const head = h("div", { class: "sheet-head" },
      h("span", { class: "tag " + bagCls }, label),
      h("h1", {}, title),
      h("div", { class: "guide" },
        h("img", { src: IMG("kiko"), alt: "", class: "guide-kiko" }),
        h("button", { class: "bubble ins", onclick: () => say(title + ". " + ins), title: "Bacakan" }, ins, h("span", { class: "spk", "aria-hidden": "true" }, " 🔊"))),
      h("p", { class: "nama print-only" }, "Nama: ______________________"));
    const notes = N ? h("details", { class: "catatan" },
      h("summary", {}, "📒 Catatan untuk Ayah/Bunda"),
      h("div", { class: "cgrid" },
        h("div", {}, h("b", {}, "1 · Main"), h("p", {}, N.main)),
        h("div", {}, h("b", {}, "2 · Pegang"), h("p", {}, N.pegang)),
        h("div", {}, h("b", {}, "3 · Tulis"), h("p", {}, "Kerjakan lembar ini di layar atau dicetak."))),
      h("div", { class: "cgrid" },
        h("div", {}, h("b", {}, "🎯 Tujuan"), h("p", {}, N.tujuan)),
        h("div", {}, h("b", {}, "✅ Berhasil kalau"), h("p", {}, N.ok)),
        h("div", {}, h("b", {}, "💡 Belum bisa?"), h("p", {}, N.help)))) : null;
    const stage = h("div", { class: "stage" });
    const foot = h("div", { class: "foot" },
      prev != null && canOpen(prev) ? h("a", { class: "btn s", href: hashOf(prev) }, "‹ Sebelumnya") : h("span"),
      h("button", { class: "btn s", onclick: () => sheet(id) }, "↺ Ulangi"),
      sh ? h("button", { class: "btn s", onclick: () => { flush(); ST.var = ST.var || {}; ST.var[id] = varOf(id) + 1; save(); sheet(id); }, title: "Lembar baru dengan latihan yang sama" }, "🔀 Lembar baru") : null,
      next != null ? h("a", { class: "btn s primary", href: hashOf(next) }, "Berikutnya ›") : h("a", { class: "btn s primary", href: "#" }, "Ke Peta"));
    let crayon = INK[0];
    const crayons = hasHist(sh) ? h("div", { class: "crayons", role: "group", "aria-label": "Pilih krayon" }, INK.map((c, i) => {
      const b = h("button", { class: "cr" + (i ? "" : " on"), style: `--c:${c}`, "aria-label": "Krayon", onclick: () => { crayon = c; crayons.querySelectorAll(".cr").forEach((x) => x.classList.remove("on")); b.classList.add("on"); pop(); } });
      return b;
    })) : null;
    app.append(h("div", { class: "sheetpage" }, bar, h("article", { class: "paper" }, head, notes, crayons, stage), foot, hasHist(sh) ? histPanel(id) : null,
      h("p", { class: "print-only pfoot" }, "Anak Tangga Q · Metode Tangga Kiko · Tangga 1 · anaktanggaq.pages.dev/lembar-kiko")));
    app.querySelector(".sheetpage").classList.add("st-" + sh?.type);
    const progI = bar.querySelector(".prog i");
    let finished = false;
    const api = {
      strokes: pending ? pending.strokes : [],
      crayon: () => crayon,
      part(k, n) {
        progI.style.width = Math.round((k / n) * 100) + "%";
        if (k >= n && !finished) { finished = true; ST.done[id] = 1; if (pending) { pending.ok = true; flush(); } save(); setTimeout(() => celebrate(id, next), 650); }
      },
      star(p) {
        const svg = stage.querySelector("svg"); if (!svg) return;
        const t = s("text", { x: p.x, y: p.y, "font-size": 46, "text-anchor": "middle", class: "pop-star" }, svg); t.textContent = "⭐";
      },
      praise() { if (!api._said || Date.now() - api._said > 1500) { api._said = Date.now(); setTimeout(() => say(pick1(["Bagus!", "Hebat!", "Pintar!", "Yeay!", "Keren!"], Math.random)), 250); } },
      pulse(el) { if (!el) return; el.classList.remove("pulse"); void el.getBBox(); el.classList.add("pulse"); setTimeout(() => el.classList.remove("pulse"), 2600); },
      wiggle(el) { el.classList.remove("wig"); void el.getBBox; el.classList.add("wig"); setTimeout(() => el.classList.remove("wig"), 500); },
      hint(p) {
        if (api.hintFn) return api.hintFn();
        const svg = stage.querySelector("svg"); if (!svg) return;
        svg.querySelectorAll(".start").forEach((c) => { c.classList.remove("blink"); void c.getBBox(); c.classList.add("blink"); });
      },
    };
    if (isB && B.img) {
      actColor(stage, B, api);
      const fin = h("button", { class: "btn mint", style: "margin:14px auto 0;display:flex", onclick: () => { ST.done[id] = 1; save(); celebrate(id, next); } }, "Sudah selesai mewarnai ⭐");
      stage.append(fin);
      // versi cetak: gambar garis
      stage.append(h("img", { class: "print-only printart", src: "img/" + B.img + ".png", alt: "" }));
      return;
    }
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "act", role: "img", "aria-label": title });
    s("defs", {}, svg).innerHTML = '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF6FE"/><stop offset=".7" stop-color="#FFFDF7"/></linearGradient><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#46C28F"/></marker>';
    stage.append(svg);
    svg.prepend(scenery(!(sh.items && (sh.items[0].fx != null || sh.items[0].small)) && !["memory", "dots2", "puzzle", "sort", "order"].includes(sh.type)));
    ACTS[sh.type](svg, sh, api, typeof id === "number" ? id : 99);
    // anak diam lama: Kiko mengulang petunjuk dan titik mulai berkedip (maks 3 kali)
    let idle = Date.now(), hints = 0;
    stage.addEventListener("pointerdown", () => (idle = Date.now()), true);
    const bubble = app.querySelector(".bubble");
    const timer = setInterval(() => {
      if (!document.body.contains(stage) || finished) return clearInterval(timer);
      if (Date.now() - idle < 12000 || hints >= 3 || document.hidden) return;
      idle = Date.now(); hints++;
      bubble && (bubble.classList.remove("nudge"), void bubble.offsetWidth, bubble.classList.add("nudge"));
      api.hint(); say(ins);
    }, 1000);
    if (!sessionStorage.getItem("said-" + id)) { sessionStorage.setItem("said-" + id, 1); setTimeout(() => say(title + ". " + ins), 400); }
  }

  const makeSafe = (id) => { try { return GEN[id] ? makeSheet(id) : null; } catch (e) { return null; } };
  // latar lembut: langit, awan, rumput (tidak mengganggu jalur)
  function scenery(clouds = true) {
    const g = s("g", { class: "scenery", "aria-hidden": "true" });
    s("rect", { x: 0, y: 0, width: W, height: H, rx: 28, fill: "url(#sky)" }, g);
    s("path", { d: `M0 ${H - 40} Q200 ${H - 75} 400 ${H - 45} T800 ${H - 50} V${H} H0 Z`, fill: "#CFEFC4" }, g);
    if (clouds) [[120, 22, 0.55], [470, 12, 0.45]].forEach(([x, y, o]) => s("image", { href: IMG("awan"), x, y, width: 90, height: 69, opacity: o }, g));
    return g;
  }
  function celebrate(id, next) {
    const LV = lvOf(id);
    if (LV && lvDone(LV) === LV.ids.length && !(ST.badge || {})[LV.n]) { ST.badge = ST.badge || {}; ST.badge[LV.n] = Date.now(); save(); return levelWin(LV); }
    win(); say("Hebat sekali!");
    const conf = h("div", { class: "confetti", "aria-hidden": "true" });
    for (let i = 0; i < 40; i++) conf.append(h("i", { style: `left:${Math.random() * 100}%;background:${INK[i % INK.length]};animation-delay:${Math.random() * 0.6}s;transform:rotate(${Math.random() * 360}deg)` }));
    const nextOpen = next != null && canOpen(next);
    const m = h("div", { class: "modal win" },
      conf,
      h("div", { class: "box" },
        h("img", { src: IMG("kiko"), alt: "", class: "mk jump" }),
        h("div", { class: "bigstars", "aria-hidden": "true" }, h("span", {}, "⭐"), h("span", {}, "⭐"), h("span", {}, "⭐")),
        h("h2", {}, "Hebat sekali!"),
        h("p", {}, typeof id === "number" ? `Hari ${id} selesai. Satu bintang untuk Peta 30 Hari!` : LV ? `Lembar ${BONUS[id].idx} dari 15 di Level ${LV.n} selesai!` : "Gambarnya cantik sekali!"),
        h("div", { class: "actions" },
          nextOpen ? h("a", { class: "btn primary", href: hashOf(next), onclick: () => m.remove() }, "Lembar berikutnya ›") : null,
          next != null && !nextOpen ? h("a", { class: "btn primary", href: CFG.linkBeli, target: "_blank", rel: "noopener" }, `Lanjut ke ${typeof next === "number" ? "Hari " + next : titleOf(next)}: versi lengkap ${CFG.harga}`) : null,
          h("a", { class: "btn", href: "#", onclick: () => m.remove() }, "Lihat peta"),
          h("button", { class: "btn ghost", onclick: () => { m.remove(); sheet(id); } }, "↺ Ulangi"),
          hasHist(makeSafe(id)) ? h("button", { class: "btn ghost", onclick: () => { m.remove(); ST.var = ST.var || {}; ST.var[id] = varOf(id) + 1; save(); sheet(id); } }, "🔀 Lembar baru") : null),
        next != null && !nextOpen ? h("p", { class: "small" }, "Hari 1–10 gratis. Versi lengkap berisi PDF cetak + kode untuk membuka Hari 11–30 di sini.") : null));
    document.body.append(m);
  }

  function levelWin(L) {
    win(); setTimeout(() => say(`Hore! Lencana Level ${L.n}, ${L.name}!`), 300);
    const conf = h("div", { class: "confetti", "aria-hidden": "true" });
    for (let i = 0; i < 70; i++) conf.append(h("i", { style: `left:${Math.random() * 100}%;background:${INK[i % INK.length]};animation-delay:${Math.random() * 0.9}s;transform:rotate(${Math.random() * 360}deg)` }));
    const nextL = LEVELS[L.n];
    const m = h("div", { class: "modal win lvwin" }, conf,
      h("div", { class: "box" },
        h("div", { class: "badgebig got spin" }, h("span", {}, L.badge)),
        h("h2", {}, `Lencana Level ${L.n}!`),
        h("p", {}, `Semua 15 lembar ${L.name} selesai. ${L.goal}`),
        h("div", { class: "actions" },
          h("button", { class: "btn mint", onclick: () => certificate(L) }, "🖨️ Cetak sertifikat"),
          nextL ? h("a", { class: "btn primary", href: canOpen(nextL.ids[0]) ? "#level-" + nextL.n : "#level-" + nextL.n, onclick: () => m.remove() }, `Naik ke Level ${nextL.n} ›`) : null,
          h("a", { class: "btn", href: "#", onclick: () => m.remove() }, "Lihat peta"))));
    document.body.append(m);
  }

  // saat dicetak, catatan Bunda selalu ikut tampil
  window.addEventListener("beforeprint", () => document.querySelectorAll("details.catatan").forEach((d) => (d.open = true)));
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  window.addEventListener("hashchange", () => { document.querySelectorAll(".modal").forEach((m) => m.remove()); route(); });
  route();
  window.__kiko = { SHEETS, NOTES, order, redeem, ST, flush, LEVELS, BONUS };
})();
