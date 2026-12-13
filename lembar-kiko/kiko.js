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
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };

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
  // Jalur jiplak. Semua koordinat di kanvas 800 x 900.
  const P = {
    vert: (x) => `M${x} 215 L${x} 745`,
    straight: (y) => `M150 ${y} L650 ${y}`,
    diag: (y) => `M150 ${y + 55} L650 ${y - 55}`,
    arcs: (y) => { let d = `M150 ${y + 30}`; for (let i = 0; i < 4; i++) d += ` A62.5 62.5 0 0 1 ${275 + i * 125} ${y + 30}`; return d; },
    wave: (y) => `M150 ${y} Q212 ${y - 55} 275 ${y} T400 ${y} T525 ${y} T650 ${y}`,
    zig: (y) => { let d = `M150 ${y + 45}`; for (let i = 1; i <= 6; i++) d += ` L${150 + i * 83.3} ${y + (i % 2 ? -45 : 45)}`; return d; },
    circle: (cx, cy, r = 88) => `M${cx} ${cy - r} A${r} ${r} 0 1 0 ${cx} ${cy + r} A${r} ${r} 0 1 0 ${cx} ${cy - r}`,
  };
  const ROWS4 = [200, 390, 580, 770];
  const rowsH = (kind, guides, pairs) => ROWS4.map((y, i) => ({ d: P[kind](y), g: guides[i], from: pairs[i][0], to: pairs[i][1], fy: y, ty: kind === "diag" ? y - 55 : y }));

  const SHEETS = {
    1: { type: "trace", items: [160, 320, 480, 640].map((x) => ({ d: P.vert(x), g: "wide", from: "awan", to: "bunga", fx: x, fy: 130, tx: x, ty: 820 })) },
    2: { type: "trace", items: [160, 320, 480, 640].map((x, i) => ({ d: P.vert(x), g: ["thick", "dash", "dot", "none"][i], from: "awan", to: "bunga", fx: x, fy: 130, tx: x, ty: 820 })) },
    3: { type: "trace", items: rowsH("straight", ["thick", "dash", "dot", "none"], [["kiko", "apel"], ["kiko", "wortel"], ["kiko", "bola"], ["kiko", "rumah"]]) },
    4: { type: "trace", items: rowsH("straight", ["dash", "dot", "dot", "none"], [["mobil", "rumah"], ["ikan", "tetes"], ["burung", "awan"], ["kupu", "bunga"]]) },
    5: { type: "trace", items: [[170, 300], [400, 300], [630, 300], [170, 640], [400, 640], [630, 640]].map(([cx, cy], i) => ({ d: P.circle(cx, cy), g: ["thick", "thick", "dash", "dash", "dot", "dot"][i], circle: true })) },
    6: { type: "trace", items: rowsH("arcs", ["thick", "dash", "dot", "none"], Array(4).fill(["bola", "bintang"])).map((o) => ((o.fy += 30), (o.ty += 30), o)) },
    7: { type: "trace", items: rowsH("wave", ["thick", "dash", "dot", "none"], Array(4).fill(["ikan", "tetes"])) },
    8: { type: "trace", items: rowsH("diag", ["thick", "dash", "dot", "none"], Array(4).fill(["burung", "awan"])).map((o) => ((o.fy += 55), o)) },
    9: { type: "trace", items: rowsH("zig", ["thick", "dash", "dot", "none"], Array(4).fill(["kupu", "bunga"])).map((o) => ((o.fy += 45), (o.ty += 45), o)) },
    10: { type: "trace", items: [
      { d: P.straight(200), g: "dot", from: "kiko", to: "apel", fy: 200, ty: 200 },
      { d: P.wave(390), g: "dot", from: "ikan", to: "tetes", fy: 390, ty: 390 },
      { d: P.diag(580), g: "dot", from: "burung", to: "awan", fy: 635, ty: 525 },
      { d: P.zig(770), g: "dot", from: "kupu", to: "bunga", fy: 815, ty: 815 },
    ] },
    11: { type: "button", rows: [["apel", 1], ["bintang", 2], ["ikan", 3], ["bunga", 2], ["bola", 3]] },
    12: { type: "button", rows: [["apel", 4], ["bintang", 5], ["ikan", 4], ["bunga", 5], ["bola", 5]] },
    13: { type: "dots", max: 3, rows: [["apel", 2], ["bintang", 1], ["ikan", 3], ["bunga", 2], ["mobil", 3]] },
    14: { type: "dots", max: 5, rows: [["apel", 2], ["bintang", 4], ["ikan", 1], ["bunga", 3], ["mobil", 5]] },
    15: { type: "match", left: [["kue", 3], ["burung", 1], ["daun", 4], ["kupu", 2], ["bintang", 5]].map(([n, k]) => ({ k, group: [n, k] })), right: "dice" },
    16: { type: "pick", rows: [[["bola", 1], ["bola", 4]], [["burung", 3], ["burung", 2]], [["kue", 1], ["kue", 3]], [["daun", 4], ["daun", 2]]].map((r) => ({ boxes: r, ok: r[0][1] > r[1][1] ? 0 : 1 })), boxes: true },
    17: { type: "pick", rows: [[["bintang", 3], ["bintang", 1]], [["mobil", 1], ["mobil", 3]], [["apel", 2], ["apel", 1]], [["kupu", 1], ["kupu", 2]]].map((r) => ({ boxes: r, ok: r[0][1] === 1 ? 0 : 1 })), boxes: true },
    18: { type: "match", left: ["apel", "mobil", "ikan", "matahari"].map((n) => ({ img: n })), right: "same" },
    19: { type: "stars" },
    20: { type: "pick", rows: [["apel", [60, 85, 120]], ["bola", [120, 70, 90]], ["ikan", [80, 125, 60]], ["kue", [70, 95, 125]]].map(([n, sz]) => ({ imgs: sz.map((z) => ({ n, z })), ok: sz.indexOf(Math.max(...sz)) })) },
    21: { type: "pick", mark: "x", rows: [["apel", "wortel", 3], ["ikan", "burung", 1], ["bunga", "daun", 2], ["mobil", "bola", 0]].map(([a, b, k]) => ({ imgs: [0, 1, 2, 3].map((i) => ({ n: i === k ? b : a, z: 105 })), ok: k })) },
    22: { type: "pick", rows: [2, 0, 3, 1].map((k) => ({ imgs: [0, 1, 2, 3].map((i) => ({ n: "kiko-jalan", z: 120, flip: i === k })), ok: k })) },
    23: { type: "match", left: ["kupu", "burung", "bintang", "kue"].map((n) => ({ img: n })), right: "shadow" },
    24: { type: "match", left: ["bola", "kue", "bunga", "mobil"].map((n) => ({ img: n, half: "L" })), right: "half" },
    25: { type: "pattern", rows: [["apel", "bintang"], ["ikan", "daun"], ["matahari", "tetes"], ["mobil", "bola"]].map(([a, b], i) => ({ seq: [a, b, a, b, a], ans: b, alt: i % 2 ? [b, a] : [a, b] })) },
    26: { type: "pattern", rows: [["apel", "bintang"], ["ikan", "daun"], ["bunga", "kupu"], ["mobil", "bola"]].map(([a, b], i) => ({ seq: [a, a, b, a, a], ans: b, alt: i % 2 ? [a, b] : [b, a] })) },
    27: { type: "maze", n: 3, from: "kiko", to: "apel", seed: 27 },
    28: { type: "maze", n: 4, from: "kiko", to: "wortel", seed: 28 },
    29: { type: "maze", n: 5, from: "ikan", to: "tetes", seed: 29 },
    30: { type: "maze", n: 6, from: "kiko", to: "rumah", seed: 30 },
  };
  const BONUS = {
    apel: { t: "Warnai Kiko dan Apel", after: 10, img: "w-apel", ins: "Hadiah karena sudah menyelesaikan Bagian Garis! Pilih warna, lalu ketuk gambarnya." },
    rumah: { t: "Rumah Kiko", after: 17, img: "w-rumah", ins: "Hadiah karena sudah menyelesaikan Bagian Hitung! Warnai atap, pintu, dan jendela." },
    krayon: { t: "Cocokkan Warnanya", after: 24, match: true, ins: "Hadiah! Tarik garis ke krayon yang warnanya sama." },
    taman: { t: "Kiko di Taman", after: 24, img: "w-taman", ins: "Hadiah karena sudah menyelesaikan Bagian Amati!" },
    pantai: { t: "Kiko di Pantai", after: 30, img: "w-pantai", ins: "Hadiah karena sudah menyelesaikan Bagian Logika!" },
    wortel: { t: "Kiko Memanen Wortel", after: 30, img: "w-wortel", ins: "Warnai wortel, daun, dan keranjangnya." },
  };
  SHEETS.krayon = { type: "match", left: [["apel", "#E63946"], ["daun", "#3BB273"], ["tetes", "#3A86FF"], ["matahari", "#FFC300"]].map(([n, c]) => ({ img: n, col: c })), right: "crayon" };
  const BAGIAN = [
    { name: "Garis", emo: "✏️", from: 1, to: 10, bonus: ["apel"], col: "sky" },
    { name: "Hitung", emo: "🔢", from: 11, to: 17, bonus: ["rumah"], col: "sun" },
    { name: "Amati", emo: "👀", from: 18, to: 24, bonus: ["krayon", "taman"], col: "mint" },
    { name: "Logika", emo: "🧩", from: 25, to: 30, bonus: ["pantai", "wortel"], col: "violet" },
  ];

  /* ---------- akses ---------- */
  const unlocked = () => TEST || !!ST.kode;
  const isFree = (id) => (typeof id === "number" ? id <= CFG.gratisSampai : CFG.bonusGratis.includes(id));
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

  function actTrace(svg, sh, api) {
    let done = 0;
    sh.items.forEach((it, idx) => {
      const g = s("g", { class: "trace" }, svg);
      const fill = { fill: "none" };
      if (it.g === "wide") {
        s("path", Object.assign({ d: it.d }, fill, GUIDE.wide), g);
        s("path", { d: it.d, fill: "none", stroke: "#9CCBEB", "stroke-width": 4, "stroke-dasharray": "14 12" }, g);
      } else if (it.g !== "none") s("path", Object.assign({ d: it.d }, fill, GUIDE[it.g]), g);
      const path = s("path", { d: it.d, fill: "none", stroke: "none" }, g);
      const L = path.getTotalLength(), pts = [];
      for (let l = 0; l <= L; l += 6) pts.push(path.getPointAtLength(l));
      const a = pts[0], b = pts[pts.length - 1];
      if (it.from) {
        const vertical = it.fx != null;
        icon(g, it.from, vertical ? it.fx : 75, it.fy, 96);
        icon(g, it.to, vertical ? it.tx : 725, it.ty, 96);
      }
      s("circle", { cx: a.x, cy: a.y, r: 13, fill: "#46C28F", stroke: "#17254A", "stroke-width": 3, class: "start" }, g);
      if (!it.circle) s("circle", { cx: b.x, cy: b.y, r: 13, fill: "#F25C54", stroke: "#17254A", "stroke-width": 3 }, g);
      else {
        // panah arah putar (berlawanan jarum jam dari atas)
        const p2 = path.getPointAtLength(38);
        s("path", { d: `M${a.x + 4} ${a.y - 22} L${p2.x - 6} ${p2.y - 16}`, stroke: "#46C28F", "stroke-width": 5, "marker-end": "url(#arr)", fill: "none", class: "noprint-hide" }, g);
      }
      it._pts = pts; it._g = g; it._idx = 0; it._ok = false;
      it._tol = it.g === "wide" ? 52 : it.g === "none" ? 46 : 40;
      it._ink = INK[idx % INK.length];
    });
    let cur = null, inkLine = null;
    svg.addEventListener("pointerdown", (ev) => {
      const p = svgPoint(svg, ev);
      // cari jalur yang titik lanjutannya paling dekat
      let best = null, bd = 1e9;
      sh.items.forEach((it) => {
        if (it._ok) return;
        const q = it._pts[it._idx], d = dist(p, q);
        if (d < it._tol * 1.3 && d < bd) { bd = d; best = it; }
      });
      if (!best) { api.hint(p); return; }
      cur = best; svg.setPointerCapture(ev.pointerId);
      inkLine = s("polyline", { points: `${p.x},${p.y}`, fill: "none", stroke: cur._ink, "stroke-width": 15, "stroke-linecap": "round", "stroke-linejoin": "round", class: "ink" }, cur._g);
    });
    svg.addEventListener("pointermove", (ev) => {
      if (!cur) return;
      const p = svgPoint(svg, ev), it = cur;
      let best = -1;
      for (let j = it._idx; j < Math.min(it._pts.length, it._idx + 14); j++) if (dist(p, it._pts[j]) < it._tol) best = j;
      if (best >= 0) {
        it._idx = best;
        inkLine.setAttribute("points", inkLine.getAttribute("points") + ` ${p.x},${p.y}`);
        if (it._idx >= it._pts.length - 3 && !it._ok) {
          it._ok = true; cur = null; done++;
          inkLine.setAttribute("points", it._pts.filter((_, i) => i % 2 === 0).concat([it._pts[it._pts.length - 1]]).map((q) => `${q.x},${q.y}`).join(" "));
          inkLine.classList.add("snap");
          good(); api.star(it._pts[it._pts.length - 1]);
          api.part(done, sh.items.length);
        }
      } else if (dist(p, it._pts[it._idx]) > it._tol * 2.4) {
        // keluar jalur: berhenti, sisa garis tetap, bisa dilanjutkan dari titik terakhir
        cur = null;
      }
    });
    const up = () => { cur = null; };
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
      icon(svg, img, 95, y, 100);
      let n = 0;
      for (let i = 0; i < k; i++) {
        const x = 235 + i * 115, slot = s("g", { class: "slot" }, svg);
        s("circle", { cx: x, cy: y, r: 44, fill: "#fff", stroke: "#17254A", "stroke-width": 4, "stroke-dasharray": "9 8" }, slot);
        s("circle", { cx: x, cy: y, r: 60, fill: "transparent" }, slot);
        slot.addEventListener("click", () => {
          if (slot.dataset.on) return;
          slot.dataset.on = 1; n++;
          const b = buttonShape(slot, x, y); b.classList.add("drop");
          pop(); say(ANGKA[n]);
          if (n === k) { rowsDone++; setTimeout(() => { good(); api.star({ x: 740, y }); }, 400); api.part(rowsDone, sh.rows.length); }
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
      for (let i = 0; i < k; i++) icon(svg, img, 75 + i * (sz + 4), y, sz);
      s("text", { x: 375, y: y + 14, "font-size": 44, "text-anchor": "middle", fill: "#17254A" }, svg).textContent = "➜";
      let n = 0;
      const cells = [];
      for (let i = 0; i < sh.max; i++) {
        const x = 450 + i * (sh.max > 3 ? 74 : 100);
        const c = s("circle", { cx: x, cy: y, r: sh.max > 3 ? 31 : 38, fill: "#fff", stroke: "#17254A", "stroke-width": 4, class: "tap" }, svg);
        cells.push(c);
        c.addEventListener("click", () => {
          const on = !c.dataset.on;
          if (on) { c.dataset.on = 1; c.setAttribute("fill", INK[ri % INK.length]); n++; pop(); say(ANGKA[n]); }
          else { delete c.dataset.on; c.setAttribute("fill", "#fff"); n--; }
          const was = ok.has(ri);
          if (n === k) { ok.add(ri); if (!was) { good(); api.star({ x: 760, y: y - 50 }); } } else ok.delete(ri);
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
        halfImg(g, it.img, 150, y, 130, "L");
      } else icon(g, it.img, 150, y, 120);
      s("circle", { cx: 300, cy: y, r: 14, fill: "#17254A" }, svg);
      L.push({ i, x: 300, y });
    });
    order.forEach((li, j) => {
      const y = y0 + j * gap, g = s("g", {}, svg), it = sh.left[li];
      if (sh.right === "dice") dice(g, 650, y, it.k);
      else if (sh.right === "same") icon(g, it.img, 650, y, 120);
      else if (sh.right === "shadow") icon(g, it.img, 650, y, 120, { filter: "url(#shadow)" });
      else if (sh.right === "half") halfImg(g, it.img, 650, y, 130, "R");
      else if (sh.right === "crayon") crayon(g, 650, y, it.col);
      s("circle", { cx: 500, cy: y, r: 14, fill: "#17254A" }, svg);
      R.push({ i: li, x: 500, y });
    });
    const lines = s("g", {}, svg);
    let drag = null, done = 0;
    const near = (arr, p, maxX) => arr.find((o) => Math.abs(o.y - p.y) < gap / 2 && (maxX ? p.x < maxX : p.x > 420));
    svg.addEventListener("pointerdown", (ev) => {
      const p = svgPoint(svg, ev), a = near(L, p, 380);
      if (!a || a.ok) return;
      svg.setPointerCapture(ev.pointerId);
      drag = { a, line: s("line", { x1: a.x, y1: a.y, x2: p.x, y2: p.y, stroke: INK[a.i % INK.length], "stroke-width": 12, "stroke-linecap": "round" }, lines) };
    });
    svg.addEventListener("pointermove", (ev) => {
      if (!drag) return; const p = svgPoint(svg, ev);
      drag.line.setAttribute("x2", p.x); drag.line.setAttribute("y2", p.y);
    });
    svg.addEventListener("pointerup", (ev) => {
      if (!drag) return; const p = svgPoint(svg, ev), b = near(R, p);
      const d = drag; drag = null;
      if (b && b.i === d.a.i && !b.ok) {
        d.line.setAttribute("x2", b.x); d.line.setAttribute("y2", b.y);
        d.a.ok = b.ok = true; done++; good(); api.star({ x: b.x + 150, y: b.y - 50 }); api.part(done, n);
      } else { if (b) { bad(); api.wiggle(d.line); } d.line.remove(); }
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
      let rowOk = false;
      opts.forEach((o, j) => o.g.addEventListener("click", () => {
        if (rowOk) return;
        if (j === row.ok) {
          rowOk = true; done++;
          if (sh.mark === "x") s("path", { d: `M${o.x - 60} ${o.y - 60} L${o.x + 60} ${o.y + 60} M${o.x + 60} ${o.y - 60} L${o.x - 60} ${o.y + 60}`, stroke: "#F25C54", "stroke-width": 14, "stroke-linecap": "round", class: "mark" }, svg);
          else s("ellipse", { cx: o.x, cy: o.y, rx: o.rx, ry: o.ry, fill: "none", stroke: "#FF8A3D", "stroke-width": 10, class: "mark" }, svg);
          good(); api.star({ x: 750, y: y - 70 }); api.part(done, n);
        } else { bad(); api.wiggle(o.g); }
      }));
    });
  }

  function actStars(svg, sh, api) {
    const r = rng(19), names = ["apel", "ikan", "daun", "bola", "bunga", "burung", "kue"];
    const cells = [];
    for (let i = 0; i < 20; i++) cells.push(i);
    const starIdx = new Set(shuffle(cells, r).slice(0, 7));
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
      row.alt.forEach((nm, j) => {
        const x = 612 + j * 115, g = s("g", { class: "tap" }, svg);
        s("rect", { x: x - 48, y: y - 68, width: 96, height: 96, rx: 18, fill: "#FFF6D6", stroke: "#17254A", "stroke-width": 3 }, g);
        icon(g, nm, x, y - 20, 76);
        g.addEventListener("click", () => {
          if (ok) return;
          if (nm === row.ans) {
            ok = true; done++; qt.remove(); q.setAttribute("stroke-dasharray", "0");
            icon(svg, nm, qx, y - 20, 74).classList.add("drop");
            s("rect", { x: x - 54, y: y - 74, width: 108, height: 108, rx: 22, fill: "none", stroke: "#FF8A3D", "stroke-width": 8, class: "mark" }, svg);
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
    let d = `M${ox} ${oy} H${ox + size} M${ox} ${oy} V${oy + size}`;
    wall.forEach((w, c) => {
      const x = ox + (c % n) * cs, y = oy + ((c / n) | 0) * cs;
      if (w.r && !(c === n * n - 1)) d += ` M${x + cs} ${y} V${y + cs}`;
      if (w.b) d += ` M${x} ${y + cs} H${x + cs}`;
    });
    s("path", { d, stroke: "#E2508C", "stroke-width": wd, "stroke-linecap": "round", fill: "none" }, svg);
    const ctr = (c) => ({ x: ox + (c % n) * cs + cs / 2, y: oy + ((c / n) | 0) * cs + cs / 2 });
    const goal = n * n - 1;
    icon(svg, sh.from, ox - 45, oy + cs / 2 - 70, 110);
    icon(svg, sh.to, ox + size + 50, oy + size - cs / 2, 100);
    s("circle", { cx: ctr(0).x, cy: ctr(0).y, r: 13, fill: "#46C28F", stroke: "#17254A", "stroke-width": 3 }, svg);
    const line = s("polyline", { fill: "none", stroke: "#FF8A3D", "stroke-width": Math.max(12, cs * 0.18), "stroke-linecap": "round", "stroke-linejoin": "round", class: "ink" }, svg);
    if (TEST) window.__kikoSolve = () => { // untuk uji otomatis saja
      const prev = { 0: -1 }, q = [0];
      while (q.length) { const c = q.shift(); [c + 1, c - 1, c + n, c - n].forEach((m) => { if (m >= 0 && m < n * n && !(m in prev) && open(c, m)) { prev[m] = c; q.push(m); } }); }
      const out = []; for (let c = goal; c >= 0; c = prev[c]) out.unshift(ctr(c));
      const pts = []; for (let i = 1; i < out.length; i++) for (let t = 0; t <= 1; t += 0.2) pts.push({ x: out[i - 1].x + (out[i].x - out[i - 1].x) * t, y: out[i - 1].y + (out[i].y - out[i - 1].y) * t });
      return pts;
    };
    let path = [0], active = false, finished = false;
    const draw = () => line.setAttribute("points", path.map((c) => { const p = ctr(c); return `${p.x},${p.y}`; }).join(" "));
    draw();
    const cellAt = (p) => { const x = Math.floor((p.x - ox) / cs), y = Math.floor((p.y - oy) / cs); return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
    svg.addEventListener("pointerdown", (ev) => {
      if (finished) return;
      const c = cellAt(svgPoint(svg, ev));
      const k = path.indexOf(c);
      if (k >= 0) { path = path.slice(0, k + 1); draw(); active = true; svg.setPointerCapture(ev.pointerId); }
      else api.hint(svgPoint(svg, ev));
    });
    svg.addEventListener("pointermove", (ev) => {
      if (!active) return;
      const c = cellAt(svgPoint(svg, ev)), last = path[path.length - 1];
      if (c < 0 || c === last) return;
      if (path.length > 1 && c === path[path.length - 2]) { path.pop(); draw(); return; }
      if (open(last, c) && !path.includes(c)) {
        path.push(c); draw(); pop();
        if (c === goal) { finished = true; active = false; good(); api.part(1, 1); }
      }
    });
    const up = () => { active = false; };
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
  const order = [];
  BAGIAN.forEach((b) => { for (let d = b.from; d <= b.to; d++) order.push(d); b.bonus.forEach((x) => order.push(x)); });
  const hashOf = (id) => (typeof id === "number" ? "#hari-" + id : "#bonus-" + id);

  function route() {
    const m = location.hash.match(/^#(hari|bonus)-(.+)$/);
    window.scrollTo(0, 0);
    if (m) {
      const id = m[1] === "hari" ? +m[2] : m[2];
      if ((typeof id === "number" && NOTES[id]) || BONUS[id]) return canOpen(id) ? sheet(id) : (home(), lockModal(id));
    }
    home();
  }

  function home() {
    document.title = "Lembar Kiko Online · Program 30 Hari | Anak Tangga Q";
    app.innerHTML = "";
    const doneCount = Object.keys(ST.done).length;
    const map = h("div", { class: "peta" });
    BAGIAN.forEach((b) => {
      const tiles = h("div", { class: "tiles" });
      for (let d = b.from; d <= b.to; d++) tiles.append(tile(d, b));
      b.bonus.forEach((x) => tiles.append(tile(x, b)));
      map.append(h("section", { class: "bagian c-" + b.col }, h("h2", {}, `${b.emo} ${b.name}`, h("small", {}, ` Hari ${b.from}–${b.to}`)), tiles));
    });
    const kodeBox = unlocked() ? h("p", { class: "unlocked" }, "✅ Semua 30 lembar dan bonus sudah terbuka di perangkat ini.") : codeForm();
    app.append(
      h("header", { class: "hero wrap" },
        h("div", {},
          h("span", { class: "eyebrow" }, "Petualangan Kiko · Tangga 1"),
          h("h1", {}, "Lembar Kiko ", h("span", {}, "langsung di layar")),
          h("p", { class: "lead" }, "Program 30 Hari yang sama dengan PDF-nya, tapi bisa dikerjakan pakai jari di HP atau tablet: menjiplak garis, menaruh kancing, menarik garis, mencari, labirin, dan mewarnai. Setiap lembar juga bisa dicetak."),
          h("div", { class: "progress" }, h("b", {}, `⭐ ${doneCount} / 30`), " lembar selesai di perangkat ini")),
        h("img", { class: "kiko-hero", src: IMG("kiko"), alt: "Kiko melambai" })),
      h("div", { class: "wrap tips" },
        h("div", { class: "tip c1" }, h("b", {}, "1 · Main"), " Gerak badan dulu, sesuai catatan di tiap lembar."),
        h("div", { class: "tip c2" }, h("b", {}, "2 · Pegang"), " Pakai benda di rumah: kancing, nampan beras."),
        h("div", { class: "tip c3" }, h("b", {}, "3 · Tulis"), " Kerjakan lembarnya di layar, atau cetak lalu pakai krayon.")),
      h("div", { class: "wrap" }, map),
      h("div", { class: "wrap buybox" },
        h("div", {},
          h("h2", {}, unlocked() ? "Mau versi cetak lengkapnya?" : "Hari 1–10 gratis. Mau lanjut sampai Hari 30?"),
          h("p", {}, `Versi lengkap ${CFG.harga} sekali bayar: PDF 48 halaman siap cetak (30 lembar harian, 6 bonus mewarnai, Peta 30 Hari, sertifikat) plus kode untuk membuka semua lembar di sini.`),
          h("div", { class: "actions" },
            h("a", { class: "btn primary", href: CFG.linkBeli, target: "_blank", rel: "noopener", onclick: () => window.fbq && fbq("track", "InitiateCheckout") }, `Beli versi lengkap · ${CFG.harga}`),
            h("a", { class: "btn", href: CFG.linkGratis, target: "_blank", rel: "noopener" }, "🎁 PDF 10 lembar gratis"))),
        kodeBox),
      h("footer", { class: "wrap" }, h("p", {}, "Kemajuan anak disimpan di perangkat ini saja, tanpa akun. "), h("a", { href: "../program-30-hari/" }, "Tentang Program 30 Hari"), " · ", h("a", { href: "../" }, "Beranda Anak Tangga Q")));
  }
  function tile(id, b) {
    const isB = typeof id !== "number", open = canOpen(id), done = ST.done[id];
    return h("a", { class: "tile" + (isB ? " bonus" : "") + (done ? " done" : "") + (open ? "" : " locked"), href: hashOf(id) },
      h("span", { class: "n" }, isB ? "🎁" : id),
      h("span", { class: "t" }, titleOf(id)),
      h("span", { class: "st" }, done ? "⭐" : open ? "" : "🔒"));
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
  function lockModal(id) {
    history.replaceState(null, "", location.pathname + location.search);
    const m = h("div", { class: "modal", onclick: (e) => e.target === m && m.remove() },
      h("div", { class: "box" },
        h("img", { src: IMG("kiko"), alt: "", class: "mk" }),
        h("h2", {}, `🔒 ${titleOf(id)}`),
        h("p", {}, `Hari 1–10 gratis. Lembar ini ada di versi lengkap (${CFG.harga}): PDF siap cetak + kode untuk membuka semua lembar di website.`),
        h("a", { class: "btn primary", href: CFG.linkBeli, target: "_blank", rel: "noopener", onclick: () => window.fbq && fbq("track", "InitiateCheckout") }, `Beli versi lengkap · ${CFG.harga}`),
        codeForm(),
        h("button", { class: "btn ghost", onclick: () => m.remove() }, "Nanti dulu")));
    document.body.append(m);
  }

  function sheet(id) {
    const isB = typeof id !== "number", N = isB ? null : NOTES[id], B = isB ? BONUS[id] : null;
    const sh = SHEETS[id];
    const title = titleOf(id), ins = isB ? B.ins : N.ins;
    document.title = `${isB ? "Bonus" : "Hari " + id}: ${title} | Lembar Kiko`;
    app.innerHTML = "";
    const idx = order.indexOf(id), next = order[idx + 1], prev = order[idx - 1];
    const label = isB ? "🎁 HADIAH · BONUS" : `HARI ${id} · ${N.bag.toUpperCase()}`;
    const bar = h("div", { class: "bar" },
      h("a", { class: "btn s", href: "#", "aria-label": "Kembali ke peta" }, "← Peta"),
      h("div", { class: "prog", "aria-hidden": "true" }, h("i", {})),
      h("button", { class: "btn s", onclick: () => say(title + ". " + ins), "aria-label": "Bacakan perintah" }, "🔊"),
      h("button", { class: "btn s", onclick: () => window.print(), "aria-label": "Cetak lembar ini" }, "🖨️", h("span", { class: "hide-sm" }, " Cetak")));
    const head = h("div", { class: "sheet-head" },
      h("span", { class: "tag" }, label),
      h("h1", {}, title),
      h("p", { class: "ins" }, ins),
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
      next != null ? h("a", { class: "btn s primary", href: hashOf(next) }, "Berikutnya ›") : h("a", { class: "btn s primary", href: "#" }, "Ke Peta"));
    app.append(h("div", { class: "sheetpage" }, bar, h("article", { class: "paper" }, head, notes, stage), foot,
      h("p", { class: "print-only pfoot" }, "Anak Tangga Q · Metode Tangga Kiko · Tangga 1 · anaktanggaq.pages.dev/lembar-kiko")));
    const progI = bar.querySelector(".prog i");
    let finished = false;
    const api = {
      part(k, n) {
        progI.style.width = Math.round((k / n) * 100) + "%";
        if (k >= n && !finished) { finished = true; ST.done[id] = 1; save(); setTimeout(() => celebrate(id, next), 650); }
      },
      star(p) {
        const svg = stage.querySelector("svg"); if (!svg) return;
        const t = s("text", { x: p.x, y: p.y, "font-size": 46, "text-anchor": "middle", class: "pop-star" }, svg); t.textContent = "⭐";
      },
      wiggle(el) { el.classList.remove("wig"); void el.getBBox; el.classList.add("wig"); setTimeout(() => el.classList.remove("wig"), 500); },
      hint(p) {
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
    s("defs", {}, svg).innerHTML = '<marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#46C28F"/></marker>';
    stage.append(svg);
    ({ trace: actTrace, button: actButton, dots: actDots, match: actMatch, pick: actPick, stars: actStars, pattern: actPattern, maze: actMaze })[sh.type](svg, sh, api, typeof id === "number" ? id : 99);
    if (!sessionStorage.getItem("said-" + id)) { sessionStorage.setItem("said-" + id, 1); setTimeout(() => say(title + ". " + ins), 400); }
  }

  function celebrate(id, next) {
    win(); say("Hebat sekali!");
    const conf = h("div", { class: "confetti", "aria-hidden": "true" });
    for (let i = 0; i < 40; i++) conf.append(h("i", { style: `left:${Math.random() * 100}%;background:${INK[i % INK.length]};animation-delay:${Math.random() * 0.6}s;transform:rotate(${Math.random() * 360}deg)` }));
    const nextOpen = next != null && canOpen(next);
    const m = h("div", { class: "modal win" },
      conf,
      h("div", { class: "box" },
        h("img", { src: IMG("kiko"), alt: "", class: "mk jump" }),
        h("h2", {}, "Hebat sekali! ⭐"),
        h("p", {}, typeof id === "number" ? `Hari ${id} selesai. Satu bintang untuk Peta 30 Hari!` : "Gambarnya cantik sekali!"),
        h("div", { class: "actions" },
          nextOpen ? h("a", { class: "btn primary", href: hashOf(next), onclick: () => m.remove() }, "Lembar berikutnya ›") : null,
          next != null && !nextOpen ? h("a", { class: "btn primary", href: CFG.linkBeli, target: "_blank", rel: "noopener" }, `Lanjut Hari ${next}: versi lengkap ${CFG.harga}`) : null,
          h("a", { class: "btn", href: "#", onclick: () => m.remove() }, "Lihat peta"),
          h("button", { class: "btn ghost", onclick: () => { m.remove(); sheet(id); } }, "↺ Ulangi")),
        next != null && !nextOpen ? h("p", { class: "small" }, "Hari 1–10 gratis. Versi lengkap berisi PDF cetak + kode untuk membuka Hari 11–30 di sini.") : null));
    document.body.append(m);
  }

  // saat dicetak, catatan Bunda selalu ikut tampil
  window.addEventListener("beforeprint", () => document.querySelectorAll("details.catatan").forEach((d) => (d.open = true)));
  window.addEventListener("hashchange", () => { document.querySelectorAll(".modal").forEach((m) => m.remove()); route(); });
  route();
  window.__kiko = { SHEETS, NOTES, order, redeem, ST };
})();
