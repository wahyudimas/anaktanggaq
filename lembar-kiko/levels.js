/* Tangga Level Kiko: 6 level x 15 lembar, dari jari lincah sampai angka dan huruf.
   Dimuat sebelum kiko.js; kiko.js memanggil KIKO_EXT(K) dengan alat-alat intinya. */
window.KIKO_EXT = function (K) {
  "use strict";
  const { s, icon, rng, shuffle, svgPoint, dist, good, bad, pop, say, INK, P, ICONS, pick1, GEN, BONUS, ACTS, LEVELS } = K;
  const ANGKA = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh"];
  const WORD = { apel: "apel", awan: "awan", ikan: "ikan", bunga: "bunga", bola: "bola", burung: "burung", bintang: "bintang", kue: "kue", kupu: "kupu-kupu", mobil: "mobil", matahari: "matahari", daun: "daun", wortel: "wortel", tetes: "tetes air", rumah: "rumah" };
  const FIRST = { A: ["apel", "awan"], I: ["ikan"], B: ["bola", "bunga", "burung", "bintang"], K: ["kue", "kupu"], M: ["mobil", "matahari"], D: ["daun"], W: ["wortel"], T: ["tetes"], R: ["rumah"] };
  const txt = (parent, x, y, t, size = 64, fill = "#17254A", extra = {}) => { const e = s("text", Object.assign({ x, y: y + size * 0.36, "font-size": size, "font-family": "Baloo 2, Nunito, sans-serif", "font-weight": 800, "text-anchor": "middle", fill }, extra), parent); e.textContent = t; return e; };
  const bg = (svg, x, y, w, h, i) => s("rect", { x, y, width: w, height: h, rx: 26, fill: i % 2 ? "#FFF1F6" : "#EAF6FE" }, svg);

  /* ---------- angka & huruf untuk dijiplak (kotak 100 x 140, hanya M L C) ---------- */
  const O_ = "M50 12 C90 12 92 128 50 128 C8 128 10 12 50 12";
  const GLYPH = {
    1: ["M30 38 L55 14 L55 128"], 2: ["M20 42 C20 2 86 4 80 46 C76 72 40 96 20 128 L86 128"],
    3: ["M22 26 C40 0 92 10 76 50 C70 62 56 66 46 66 C62 66 86 72 82 100 C78 138 28 136 18 114"],
    4: ["M64 14 L16 92 L88 92", "M64 14 L64 128"], 5: ["M80 14 L30 14 L24 62 C42 50 86 52 82 92 C80 132 30 134 18 112"],
    6: ["M76 20 C40 4 14 50 20 92 C26 136 86 130 82 92 C80 60 34 58 22 86"], 7: ["M18 14 L86 14 L40 128"],
    8: ["M50 68 C14 60 18 12 50 12 C82 12 86 60 50 68 C10 76 12 128 50 128 C88 128 90 76 50 68"],
    9: ["M80 46 C80 8 24 8 22 46 C20 82 78 82 80 46 L78 128"], 0: [O_],
    A: ["M50 12 L16 128", "M50 12 L84 128", "M28 88 L72 88"], I: ["M50 12 L50 128"], U: ["M20 12 L20 90 C20 136 80 136 80 90 L80 12"],
    E: ["M26 12 L26 128", "M26 12 L80 12", "M26 70 L70 70", "M26 128 L80 128"], O: [O_],
    T: ["M14 12 L86 12", "M50 12 L50 128"], L: ["M26 12 L26 128 L80 128"], H: ["M22 12 L22 128", "M78 12 L78 128", "M22 70 L78 70"],
    V: ["M14 12 L50 128 L86 12"], F: ["M26 12 L26 128", "M26 12 L80 12", "M26 68 L70 68"], M: ["M16 128 L16 12 L50 80 L84 12 L84 128"],
    W: ["M8 12 L28 128 L50 50 L72 128 L92 12"], N: ["M20 128 L20 12 L80 128 L80 12"],
  };
  // ubah path kotak 100x140 ke posisi (cx, cy) dengan skala k (semua angka berpasangan x,y)
  const place = (d, cx, cy, k) => { let i = 0; return d.replace(/-?\d+(\.\d+)?/g, (n) => { const v = +n; return (i++ % 2 === 0 ? cx + (v - 50) * k : cy + (v - 70) * k).toFixed(1); }); };
  // cells: daftar [karakter, jenis bantu]; maksimal 6 sel (3 kolom x 2 baris)
  function glyphSheet(cells) {
    const n = cells.length, cols = Math.min(3, n), rows = Math.ceil(n / cols), k = rows > 1 ? 2.25 : 3;
    const items = [];
    cells.forEach(([ch, g], i) => {
      const cx = 800 / cols * ((i % cols) + 0.5), cy = rows > 1 ? 250 + Math.floor(i / cols) * 390 : 470;
      GLYPH[ch].forEach((d, j) => items.push({ d: place(d, cx, cy, k), g, small: true, num: GLYPH[ch].length > 1 && g !== "dot" ? j + 1 : null }));
    });
    return { type: "trace", items };
  }

  /* ---------- titik ke titik ---------- */
  const star = (n = 5, cx = 400, cy = 480, R = 320, r = 140) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r : R; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; });
  const SHAPES = {
    bintang: { pts: star(), fill: "#FFD95A", name: "bintang" },
    rumah: { pts: [[210, 770], [210, 470], [400, 230], [590, 470], [590, 770]], fill: "#FFB4A2", name: "rumah" },
    layang: { pts: [[400, 160], [620, 430], [400, 790], [180, 430]], fill: "#9AD0F5", name: "layang-layang" },
    ikan: { d: "M170 480 C290 290 540 300 610 480 L720 370 L720 590 L610 480 C540 660 290 670 170 480 Z", fill: "#7FD6C2", name: "ikan" },
    hati: { d: "M400 790 C150 610 110 370 260 320 C340 295 390 350 400 400 C410 350 460 295 540 320 C690 370 650 610 400 790 Z", fill: "#FF9EB5", name: "hati" },
    perahu: { pts: [[400, 140], [650, 540], [740, 590], [600, 790], [200, 790], [60, 590], [400, 590]], fill: "#B9A8FF", name: "perahu" },
    bulan: { d: "M520 160 C300 180 200 380 250 560 C300 740 520 820 640 720 C440 720 330 560 380 400 C410 300 460 220 520 160 Z", fill: "#FFE38A", name: "bulan" },
  };
  function dotPoints(sh, n) {
    if (sh.pts && n <= sh.pts.length) return sh.pts.map(([x, y]) => ({ x, y }));
    let pts;
    if (sh.pts) { // tambah titik tengah di sisi terpanjang sampai jumlahnya n
      pts = sh.pts.map(([x, y]) => ({ x, y }));
      while (pts.length < n) { let bi = 0, bl = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = dist(p, q); if (l > bl) { bl = l; bi = i; } }); const p = pts[bi], q = pts[(bi + 1) % pts.length]; pts.splice(bi + 1, 0, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }); }
      return pts;
    }
    const path = s("path", { d: sh.d }), tmp = s("svg", { width: 0, height: 0, style: "position:absolute" }); tmp.appendChild(path); document.body.appendChild(tmp);
    const L = path.getTotalLength(); pts = Array.from({ length: n }, (_, i) => { const p = path.getPointAtLength((L * i) / n); return { x: p.x, y: p.y }; });
    tmp.remove(); return pts;
  }
  ACTS.dots2 = function (svg, sh, api) {
    const S = SHAPES[sh.shape], pts = dotPoints(S, sh.n);
    const poly = s("polygon", { points: pts.map((p) => `${p.x},${p.y}`).join(" "), fill: S.fill, opacity: 0, stroke: "none", class: "reveal" }, svg);
    const lines = s("g", {}, svg);
    const dots = pts.map((p, i) => {
      const g = s("g", { class: "tap" }, svg);
      s("circle", { cx: p.x, cy: p.y, r: 34, fill: "transparent" }, g);
      s("circle", { cx: p.x, cy: p.y, r: 13, fill: i === 0 ? "#46C28F" : "#17254A" }, g);
      const ox = p.x < 400 ? -34 : 34, oy = p.y < 480 ? -26 : 30;
      txt(g, p.x + ox, p.y + oy, String(i + 1), 34, "#17254A");
      return g;
    });
    let next = 1, drawing = false;
    const mark = () => { dots.forEach((d, i) => d.classList.toggle("nextdot", i === next % pts.length && next <= pts.length)); };
    mark();
    const connect = () => {
      const a = pts[next - 1], b = pts[next % pts.length];
      s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: api.crayon ? api.crayon() : INK[0], "stroke-width": 11, "stroke-linecap": "round" }, lines);
      pop(); if (next < pts.length) say(String(next + 1));
      next++; api.part(Math.min(next - 1, pts.length), pts.length + 0.0001);
      if (next > pts.length) { poly.setAttribute("opacity", 0.85); poly.classList.add("pop-in"); good(); say(S.name + "!"); api.part(1, 1); }
      mark();
    };
    const tryAt = (p) => { if (next > pts.length) return; const target = pts[next % pts.length]; const k = (svg.getScreenCTM() || { a: 1 }).a; if (dist(p, target) < Math.max(40, 30 / k)) connect(); };
    svg.addEventListener("pointerdown", (ev) => { drawing = true; svg.setPointerCapture(ev.pointerId); tryAt(svgPoint(svg, ev)); });
    svg.addEventListener("pointermove", (ev) => drawing && tryAt(svgPoint(svg, ev)));
    svg.addEventListener("pointerup", () => (drawing = false));
    api.hintFn = () => api.pulse(dots[next % pts.length]);
  };

  /* ---------- kartu memori ---------- */
  function face(g, c, x, y, w, h) {
    if (c.img) icon(g, c.img, x, y, Math.min(w, h) * 0.72);
    else if (c.num != null) txt(g, x, y - 4, String(c.num), h * 0.55, "#7C6CE6");
    else if (c.letter) txt(g, x, y - 4, c.letter, h * 0.55, "#E2508C");
    else if (c.dice) { const P5 = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] }[c.dice]; P5.forEach(([dx, dy]) => s("circle", { cx: x + dx * w * 0.22, cy: y + dy * w * 0.22, r: w * 0.08, fill: "#17254A" }, g)); }
  }
  ACTS.memory = function (svg, sh, api) {
    const r = rng(sh.seed), cards = shuffle(sh.pairs.flatMap((p, i) => [{ ...p[0], k: i }, { ...p[1], k: i }]), r);
    const n = cards.length, cols = n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols);
    const cw = Math.min(170, 720 / cols - 20), ch = Math.min(cw * 1.25, 780 / rows - 20);
    const gx = (800 - cols * (cw + 20)) / 2 + 10, gy = (900 - rows * (ch + 20)) / 2 + 30;
    let open = [], found = 0, lock = false;
    cards.forEach((c, i) => {
      const x = gx + (i % cols) * (cw + 20), y = gy + Math.floor(i / cols) * (ch + 20), cx = x + cw / 2, cy = y + ch / 2;
      const g = s("g", { class: "tap card" }, svg);
      const front = s("g", { class: "front", opacity: 0 }, g);
      s("rect", { x, y, width: cw, height: ch, rx: 20, fill: "#fff", stroke: "#17254A", "stroke-width": 4 }, front);
      face(front, c, cx, cy, cw, ch);
      const back = s("g", { class: "back" }, g);
      s("rect", { x, y, width: cw, height: ch, rx: 20, fill: "#FF8A3D", stroke: "#17254A", "stroke-width": 4 }, back);
      s("rect", { x: x + 10, y: y + 10, width: cw - 20, height: ch - 20, rx: 14, fill: "none", stroke: "#FFD3B0", "stroke-width": 3, "stroke-dasharray": "8 7" }, back);
      icon(back, "kiko", cx, cy, Math.min(cw, ch) * 0.55, { opacity: 0.9 });
      c.g = g; c.front = front; c.back = back; g.dataset.k = c.k;
      const show = (on) => { g.classList.remove("flip"); void g.getBBox(); g.classList.add("flip"); setTimeout(() => { front.setAttribute("opacity", on ? 1 : 0); back.setAttribute("opacity", on ? 0 : 1); }, 120); };
      c.show = show;
      g.addEventListener("click", () => {
        if (lock || c.done || open.includes(c)) return;
        show(true); pop(); open.push(c);
        if (c.img) setTimeout(() => say(WORD[c.img] || ""), 150);
        if (open.length === 2) {
          lock = true;
          const [a, b] = open;
          setTimeout(() => {
            if (a.k === b.k) { a.done = b.done = true; a.g.classList.add("matched"); b.g.classList.add("matched"); found++; good(); api.praise(); api.part(found, sh.pairs.length); }
            else { bad(); a.show(false); b.show(false); }
            open = []; lock = false;
          }, 750);
        }
      });
    });
  };

  /* ---------- sortir ke keranjang ---------- */
  ACTS.sort = function (svg, sh, api) {
    const r = rng(sh.seed), B = sh.bins, nb = B.length, bw = 760 / nb - 16;
    const bins = B.map((b, i) => {
      const x = 20 + i * (bw + 16), y = 620, g = s("g", {}, svg);
      s("path", { d: `M${x} ${y} h${bw} l-22 240 h${-(bw - 44)} z`, fill: b.col || "#FFE7C2", stroke: "#17254A", "stroke-width": 4 }, g);
      s("path", { d: `M${x + 8} ${y + 60} h${bw - 16} M${x + 14} ${y + 130} h${bw - 28} M${x + 20} ${y + 200} h${bw - 40}`, stroke: "rgba(23,37,74,.18)", "stroke-width": 4 }, g);
      const lx = x + bw / 2, ly = y - 46;
      s("rect", { x: lx - 70, y: ly - 40, width: 140, height: 80, rx: 22, fill: "#fff", stroke: "#17254A", "stroke-width": 3 }, g);
      if (b.icon) icon(g, b.icon, lx, ly, 66); else if (b.letter) txt(g, lx, ly - 4, b.letter, 60, "#E2508C"); else if (b.label) txt(g, lx, ly - 2, b.label, 28);
      return { ...b, x, y, w: bw, h: 240, n: 0, g };
    });
    const items = shuffle(sh.items, r), cols = Math.min(4, Math.ceil(items.length / 2)), rows = Math.ceil(items.length / cols);
    let done = 0, sel = null;
    const objs = items.map((it, i) => {
      const x = 800 / cols * ((i % cols) + 0.5), y = 120 + Math.floor(i / cols) * (rows > 2 ? 150 : 200);
      const g = s("g", { class: "tap sortitem", "data-key": it.key }, svg);
      s("circle", { cx: x, cy: y, r: 66, fill: "#fff", stroke: "#DDE3EE", "stroke-width": 3 }, g);
      icon(g, it.img, x, y, 100);
      return { it, g, x, y, ok: false };
    });
    const binAt = (p) => bins.find((b) => p.x > b.x - 10 && p.x < b.x + b.w + 10 && p.y > b.y - 100);
    const put = (o, b) => {
      if (b.key !== o.it.key) { bad(); api.wiggle(o.g); o.g.setAttribute("transform", ""); return; }
      o.ok = true; done++; good(); api.praise();
      const tx = b.x + 50 + (b.n % 3) * ((b.w - 100) / 2), ty = b.y + 70 + Math.floor(b.n / 3) * 70; b.n++;
      o.g.setAttribute("transform", `translate(${tx} ${ty}) scale(.55) translate(${-o.x} ${-o.y})`); o.g.classList.add("inbin"); o.g.classList.remove("tap");
      api.part(done, objs.length);
    };
    let drag = null;
    svg.addEventListener("pointerdown", (ev) => {
      const p = svgPoint(svg, ev);
      const o = objs.find((o) => !o.ok && dist(p, o) < 75);
      if (!o) { if (sel) { const b = binAt(p); if (b) { const so = sel; sel.g.classList.remove("picked"); sel = null; put(so, b); } } return; }
      svg.setPointerCapture(ev.pointerId);
      drag = { o, p0: p };
      svg.appendChild(o.g);
    });
    svg.addEventListener("pointermove", (ev) => { if (!drag) return; const p = svgPoint(svg, ev); drag.o.g.setAttribute("transform", `translate(${p.x - drag.p0.x} ${p.y - drag.p0.y})`); });
    svg.addEventListener("pointerup", (ev) => {
      if (!drag) return; const p = svgPoint(svg, ev), d = drag; drag = null;
      if (dist(p, d.p0) < 20) { d.o.g.setAttribute("transform", ""); if (sel) sel.g.classList.remove("picked"); sel = d.o; d.o.g.classList.add("picked"); pop(); if (d.o.it.img) say(WORD[d.o.it.img] || ""); return; }
      const b = binAt(p); if (b) put(d.o, b); else d.o.g.setAttribute("transform", "");
    });
  };

  /* ---------- urutkan (ketuk dari yang terkecil) ---------- */
  ACTS.order = function (svg, sh, api) {
    const r = rng(sh.seed), n = sh.items.length, sw = Math.min(150, 760 / n);
    const sx = (800 - n * sw) / 2 + sw / 2;
    txt(svg, 400, 520, sh.arrow || "kecil  ➜  besar", 34, "#4B5878");
    sh.items.forEach((_, i) => { s("rect", { x: sx + i * sw - sw / 2 + 6, y: 580, width: sw - 12, height: sw + 10, rx: 18, fill: "#fff", stroke: "#17254A", "stroke-width": 3, "stroke-dasharray": "10 8" }, svg); txt(svg, sx + i * sw, 580 + sw + 40, String(i + 1), 26, "#9AA6C0"); });
    const shuffled = shuffle(sh.items.map((it, i) => ({ ...it, rank: i })), r);
    if (shuffled.every((o, i) => o.rank === i)) shuffled.reverse();
    let next = 0, miss = 0;
    const objs = shuffled.map((it, i) => {
      const x = sx + i * sw, y = 300, g = s("g", { class: "tap", "data-rank": it.rank }, svg);
      s("rect", { x: x - sw / 2 + 4, y: y - 170, width: sw - 8, height: 340, fill: "transparent" }, g);
      if (it.img) icon(g, it.img, x, y + (sh.ground ? 120 - it.z / 2 : 0), it.z);
      else if (it.num != null) { s("circle", { cx: x, cy: y, r: sw * 0.4, fill: "#EFEDFE", stroke: "#7C6CE6", "stroke-width": 4 }, g); txt(g, x, y - 4, String(it.num), sw * 0.5, "#7C6CE6"); }
      else if (it.count) { const z = Math.min(72, sw * 0.42); for (let k = 0; k < it.count; k++) icon(g, it.icon, x + (it.count > 1 ? ((k % 2) - 0.5) * z * 1.05 : 0), y - 100 + Math.floor(k / 2) * (z + 6), z); }
      const o = { it, g, x, y };
      g.addEventListener("click", () => {
        if (o.done) return;
        if (it.rank === next) {
          o.done = true; const tx = sx + next * sw, ty = 580 + (sw + 10) / 2, k = it.count ? 0.66 : it.img ? Math.min(0.9, (sw - 24) / it.z) : 0.8;
          const zc = Math.min(72, sw * 0.42), cy = it.img ? y + (sh.ground ? 120 - it.z / 2 : 0) : it.count ? y - 100 + ((Math.ceil(it.count / 2) - 1) * (zc + 6)) / 2 : y;
          g.setAttribute("transform", `translate(${tx} ${ty}) scale(${k}) translate(${-x} ${-cy})`);
          g.classList.remove("tap"); g.classList.add("placed");
          next++; miss = 0; pop(); if (it.num != null) say(ANGKA[it.num]);
          api.part(next, n); if (next === n) { good(); api.praise(); }
        } else { bad(); api.wiggle(g); if (++miss >= 2) { const t = objs.find((q) => q.it.rank === next); api.pulse(t.g); } }
      });
      return o;
    });
  };

  /* ---------- puzzle gambar ---------- */
  ACTS.puzzle = function (svg, sh, api) {
    const gx = sh.gx, gy = sh.gy, B = gx === 2 ? 440 : 480, bx = 400 - B / 2, by = 40, pw = B / gx, ph = B / gy, IM = 600;
    const href = "img/puz-" + sh.img + ".webp";
    s("rect", { x: bx - 8, y: by - 8, width: B + 16, height: B + 16, rx: 18, fill: "#fff", stroke: "#17254A", "stroke-width": 4 }, svg);
    s("image", { href, x: bx, y: by, width: B, height: B, opacity: 0.18 }, svg);
    for (let i = 1; i < gx; i++) s("line", { x1: bx + i * pw, y1: by, x2: bx + i * pw, y2: by + B, stroke: "#9AA6C0", "stroke-width": 2, "stroke-dasharray": "8 6" }, svg);
    for (let j = 1; j < gy; j++) s("line", { x1: bx, y1: by + j * ph, x2: bx + B, y2: by + j * ph, stroke: "#9AA6C0", "stroke-width": 2, "stroke-dasharray": "8 6" }, svg);
    const r = rng(sh.seed), N = gx * gy, tk = gx === 2 ? 0.62 : 0.55, tw = pw * tk, th = ph * tk;
    const order = shuffle([...Array(N).keys()], r), perRow = Math.min(N, Math.floor(760 / (tw + 14)));
    let done = 0, sel = null, drag = null;
    const pieces = order.map((k, i) => {
      const col = k % gx, row = Math.floor(k / gx);
      const rowN = Math.min(perRow, N - Math.floor(i / perRow) * perRow);
      const tx = 400 - (rowN * (tw + 14)) / 2 + (i % perRow) * (tw + 14) + 7, ty = by + B + 50 + Math.floor(i / perRow) * (th + 16);
      const el = s("svg", { x: tx, y: ty, width: tw, height: th, viewBox: `${(col * IM) / gx} ${(row * IM) / gy} ${IM / gx} ${IM / gy}`, class: "piece tap", "data-k": k, preserveAspectRatio: "none" }, svg);
      s("image", { href, x: 0, y: 0, width: IM, height: IM }, el);
      s("rect", { x: (col * IM) / gx, y: (row * IM) / gy, width: IM / gx, height: IM / gy, fill: "none", stroke: "#17254A", "stroke-width": 6 }, el);
      return { k, col, row, el, tx, ty, ok: false };
    });
    const slotAt = (p) => { const c = Math.floor((p.x - bx) / pw), rr = Math.floor((p.y - by) / ph); return c >= 0 && rr >= 0 && c < gx && rr < gy ? rr * gx + c : -1; };
    const settle = (pc, slot) => {
      if (slot === pc.k) {
        pc.ok = true; done++; pc.el.setAttribute("x", bx + pc.col * pw); pc.el.setAttribute("y", by + pc.row * ph); pc.el.setAttribute("width", pw); pc.el.setAttribute("height", ph);
        pc.el.classList.remove("tap"); pc.el.classList.add("placed"); pop(); api.part(done, N);
        if (done === N) { good(); api.praise(); }
      } else { if (slot >= 0) { bad(); api.wiggle(pc.el); } pc.el.setAttribute("x", pc.tx); pc.el.setAttribute("y", pc.ty); }
    };
    svg.addEventListener("pointerdown", (ev) => {
      const p = svgPoint(svg, ev);
      const pc = pieces.find((q) => !q.ok && p.x >= q.tx && p.x <= q.tx + tw && p.y >= q.ty && p.y <= q.ty + th);
      if (!pc) { if (sel) { const sl = slotAt(p), q = sel; sel.el.classList.remove("picked"); sel = null; if (sl >= 0) settle(q, sl); } return; }
      svg.setPointerCapture(ev.pointerId); svg.appendChild(pc.el);
      drag = { pc, p0: p };
    });
    svg.addEventListener("pointermove", (ev) => { if (!drag) return; const p = svgPoint(svg, ev); drag.pc.el.setAttribute("x", drag.pc.tx + p.x - drag.p0.x); drag.pc.el.setAttribute("y", drag.pc.ty + p.y - drag.p0.y); });
    svg.addEventListener("pointerup", (ev) => {
      if (!drag) return; const p = svgPoint(svg, ev), d = drag; drag = null;
      if (dist(p, d.p0) < 18) { d.pc.el.setAttribute("x", d.pc.tx); d.pc.el.setAttribute("y", d.pc.ty); if (sel) sel.el.classList.remove("picked"); sel = d.pc; d.pc.el.classList.add("picked"); pop(); return; }
      // pakai pusat potongan sebagai titik jatuh
      const cx = +d.pc.el.getAttribute("x") + tw / 2, cy = +d.pc.el.getAttribute("y") + th / 2;
      settle(d.pc, slotAt({ x: cx, y: cy }));
    });
  };

  /* ---------- hitung lalu pilih angka ---------- */
  ACTS.countpick = function (svg, sh, api) {
    const r = rng(sh.seed); let done = 0;
    sh.rows.forEach((row, ri) => {
      const y0 = 30 + ri * 285; bg(svg, 20, y0, 760, 265, ri);
      const n = row.n, cols = n > 6 ? 5 : n > 3 ? 3 : n, sz = n > 6 ? 72 : 88;
      const pos = shuffle([...Array(cols * Math.ceil(n / cols)).keys()], r).slice(0, n).sort((a, b) => a - b);
      pos.forEach((k) => icon(svg, row.img, 70 + (k % cols) * (sz + 12) + sz / 2 - 30 + (r() * 10 - 5), y0 + 60 + Math.floor(k / cols) * (sz + 8) + (r() * 8 - 4), sz));
      const ch = shuffle([n, ...row.alt], r); let ok = false, miss = 0; const opts = [];
      ch.forEach((v, j) => {
        const y = y0 + 52 + j * 80, g = s("g", { class: "tap", "data-ok": v === n ? 1 : 0 }, svg);
        s("rect", { x: 560, y: y - 34, width: 200, height: 70, rx: 20, fill: "#fff", stroke: "#7C6CE6", "stroke-width": 4 }, g);
        txt(g, 660, y - 2, String(v), 52, "#7C6CE6");
        opts.push(g);
        g.addEventListener("click", () => {
          if (ok) return;
          if (v === n) { ok = true; done++; g.firstChild.setAttribute("fill", "#FFE38A"); good(); say(ANGKA[v] || String(v)); api.part(done, sh.rows.length); }
          else { bad(); api.wiggle(g); if (++miss >= 2) api.pulse(opts[ch.indexOf(n)]); }
        });
      });
    });
  };

  /* ---------- huruf depan: pilih gambar yang namanya diawali huruf ini ---------- */
  ACTS.letterpick = function (svg, sh, api) {
    let done = 0;
    sh.rows.forEach((row, ri) => {
      const y = 115 + ri * 210; bg(svg, 20, y - 92, 760, 184, ri);
      s("circle", { cx: 110, cy: y, r: 70, fill: "#FFE6F0", stroke: "#E2508C", "stroke-width": 5 }, svg);
      txt(svg, 110, y - 6, row.letter, 92, "#E2508C");
      let ok = false, miss = 0; const opts = [];
      row.opts.forEach((im, j) => {
        const x = 330 + j * 175, g = s("g", { class: "tap", "data-ok": im === row.ans ? 1 : 0 }, svg);
        s("rect", { x: x - 75, y: y - 75, width: 150, height: 150, rx: 22, fill: "#fff", stroke: "#DDE3EE", "stroke-width": 3 }, g);
        icon(g, im, x, y, 110); opts.push(g);
        g.addEventListener("click", () => {
          if (ok) return;
          say(WORD[im]);
          if (im === row.ans) { ok = true; done++; s("rect", { x: x - 82, y: y - 82, width: 164, height: 164, rx: 26, fill: "none", stroke: "#FF8A3D", "stroke-width": 9, class: "mark" }, svg); good(); api.part(done, sh.rows.length); }
          else { bad(); api.wiggle(g); if (++miss >= 2) api.pulse(opts[row.opts.indexOf(row.ans)]); }
        });
      });
    });
  };

  /* ---------- pembuat lembar ---------- */
  const seedOf = (r) => Math.floor(r() * 1e9);
  const memIcons = (n) => (r) => ({ type: "memory", seed: seedOf(r), pairs: shuffle(ICONS, r).slice(0, n).map((m) => [{ img: m }, { img: m }]) });
  const memNum = (n) => (r) => ({ type: "memory", seed: seedOf(r), pairs: shuffle([1, 2, 3, 4, 5], r).slice(0, n).map((v) => [{ num: v }, { dice: v }]) });
  const memLetter = (n) => (r) => ({ type: "memory", seed: seedOf(r), pairs: shuffle(Object.keys(FIRST), r).slice(0, n).map((L) => [{ letter: L }, { img: pick1(FIRST[L], r) }]) });
  const dots2 = (shapes, n) => (r) => ({ type: "dots2", shape: pick1(shapes, r), n });
  const puzzle = (gx, gy) => (r) => ({ type: "puzzle", gx, gy, img: pick1(["apel", "rumah", "taman", "pantai", "wortel"], r), seed: seedOf(r) });
  const COLORBINS = [{ key: "merah", col: "#FFB4B4", items: ["apel", "mobil"] }, { key: "kuning", col: "#FFE38A", items: ["matahari", "bintang"] }, { key: "biru", col: "#B8DEFF", items: ["tetes", "burung"] }, { key: "hijau", col: "#BFEBC4", items: ["daun"] }];
  const sortColor = (nb) => (r) => { const bins = shuffle(COLORBINS, r).slice(0, nb); return { type: "sort", seed: seedOf(r), bins: bins.map((b) => ({ key: b.key, col: b.col, label: b.key })), items: bins.flatMap((b) => b.items.map((m) => ({ img: m, key: b.key }))) }; };
  const KAT = [{ key: "makanan", icon: "kue", label: "makanan", items: ["apel", "wortel", "kue"] }, { key: "hewan", icon: "kiko", label: "hewan", items: ["ikan", "burung", "kupu"] }, { key: "langit", icon: "awan", label: "di langit", items: ["matahari", "bintang", "awan"] }];
  const sortKat = (nb) => (r) => { const bins = shuffle(KAT, r).slice(0, nb); return { type: "sort", seed: seedOf(r), bins: bins.map((b) => ({ key: b.key, label: b.label, col: "#FFE7C2" })), items: bins.flatMap((b) => b.items.map((m) => ({ img: m, key: b.key }))) }; };
  const sortLetter = (Ls) => (r) => ({ type: "sort", seed: seedOf(r), bins: Ls.map((L) => ({ key: L, letter: L, col: "#FFE6F0" })), items: Ls.flatMap((L) => FIRST[L].map((m) => ({ img: m, key: L }))) });
  const orderSize = (n) => (r) => { const im = pick1(["bola", "apel", "ikan", "kue", "bunga", "mobil", "kiko-jalan"], r), zs = [70, 95, 120, 145, 170].slice(5 - n); return { type: "order", seed: seedOf(r), ground: true, items: zs.map((z) => ({ img: im, z })) }; };
  const orderNum = (a, b) => (r) => ({ type: "order", seed: seedOf(r), arrow: "kecil  ➜  besar", items: Array.from({ length: b - a + 1 }, (_, i) => ({ num: a + i })) });
  const orderCount = (n) => (r) => { const ic = pick1(["apel", "bintang", "bunga", "kue"], r); return { type: "order", seed: seedOf(r), arrow: "sedikit  ➜  banyak", items: Array.from({ length: n }, (_, i) => ({ count: i + 1, icon: ic })) }; };
  const countPick = (lo, hi) => (r) => ({ type: "countpick", seed: seedOf(r), rows: Array.from({ length: 3 }, () => { const n = lo + Math.floor(r() * (hi - lo + 1)); const alts = shuffle([n - 2, n - 1, n + 1, n + 2].filter((v) => v >= 1 && v <= 10), r).slice(0, 2); return { n, img: pick1(ICONS, r), alt: alts }; }) });
  const letterPick = (Ls) => (r) => ({ type: "letterpick", rows: shuffle(Ls, r).slice(0, 4).map((L) => { const ans = pick1(FIRST[L], r); const others = shuffle(Object.keys(WORD).filter((w) => w[0].toUpperCase() !== L && w !== "tetes" || (L !== "T" && w === "tetes")), r).slice(0, 2); return { letter: L, ans, opts: shuffle([ans, ...others], r) }; }) });
  const pattern3 = (r) => ({ type: "pattern", rows: Array.from({ length: 4 }, () => { const [a, b, c] = shuffle(ICONS, r); return { seq: [a, b, c, a, b], ans: c, alt: shuffle([a, b, c], r) }; }) });
  const numDots = (r) => ({ type: "dots", max: 5, num: true, rows: shuffle([1, 2, 3, 4, 5], r).map((n) => ["", n]) });
  const numMatch = (r) => { const ks = shuffle([1, 2, 3, 4, 5], r); return { type: "match", left: ks.map((k) => ({ k, txt: String(k) })), right: "dice" }; };
  const gs = (a, b) => () => glyphSheet([[a, "thick"], [a, "dash"], [a, "dot"], [b, "thick"], [b, "dash"], [b, "dot"]]);
  const T = (kind, guides, pairs, opt) => (r) => ({ type: "trace", items: K.rowsH(kind, guides, pairs, r, opt) });
  const G = (n) => (r, v) => GEN[n](r, v);

  const L = [
    { name: "Jari Lincah", emo: "🖐️", col: "sky", badge: "🥉", goal: "Jari kuat dan terarah: garis tegak dan mendatar, lingkaran besar, mengingat pasangan, dan menghitung 1–3.",
      sheets: [
        ["Hujan Rintik", "Tarik garis dari awan ke bunga.", "tetes", G(1)],
        ["Jalan ke Rumah", "Bantu Kiko berjalan lurus.", "kiko", T("straight", ["thick", "thick", "dash", "dash"], "kiko")],
        ["Kartu Kembar", "Buka dua kartu. Cari yang kembar!", "kiko", memIcons(2)],
        ["Bola Bulat", "Putar dari titik hijau.", "bola", G(5)],
        ["Titik Rumah", "Hubungkan titik 1 sampai 5. Jadi apa ya?", "rumah", (r) => ({ type: "dots2", shape: "rumah", n: 5 })],
        ["Keranjang Warna", "Masukkan ke keranjang yang warnanya sama.", "apel", sortColor(2)],
        ["Kancing 1–3", "Ketuk barisnya, taruh kancing satu per satu.", "apel", G(11)],
        ["Mana Lebih Besar?", "Ketuk gambar yang paling besar.", "bola", G(20)],
        ["Puzzle 4 Potong", "Pindahkan potongan ke tempatnya.", "puz", puzzle(2, 2)],
        ["Burung Terbang", "Tarik garis miring ke awan.", "burung", G(8)],
        ["Labirin Mini", "Bantu Kiko menemukan apel.", "apel", G(27)],
        ["Kartu Kembar 3", "Ada 3 pasang. Bisa?", "kiko", memIcons(3)],
        ["Titik Layang-Layang", "Hubungkan titik 1 sampai 4.", "awan", (r) => ({ type: "dots2", shape: "layang", n: 4 })],
        ["Krayon Warna", "Tarik garis ke krayon yang warnanya sama.", "matahari", (r, v) => GEN.krayon(r, v)],
        ["Tantangan Jari Lincah", "Semua garis! Kamu pasti bisa.", "bintang", G(10)],
      ] },
    { name: "Garis & Bentuk", emo: "〰️", col: "sun", badge: "🥈", goal: "Garis lengkung, gelombang, zig-zag, kotak dan segitiga, pola AB, dan menyortir.",
      sheets: [
        ["Ombak Laut", "Ikan berenang mengikuti ombak.", "ikan", G(7)],
        ["Gunung Tinggi", "Naik ke puncak, turun lagi.", "kupu", (r, v) => GEN.x1(r, v)],
        ["Pelangi", "Tebalkan lengkung pelangi.", "awan", (r, v) => GEN.x8(r, v)],
        ["Kotak-Kotak", "Ikuti sisi kotak sampai kembali.", "bintang", (r, v) => GEN.x2(r, v)],
        ["Segitiga", "Dari puncak, turun, mendatar, naik.", "matahari", (r, v) => GEN.x3(r, v)],
        ["Titik Ikan", "Hubungkan titik 1 sampai 8.", "ikan", (r) => ({ type: "dots2", shape: "ikan", n: 8 })],
        ["Kartu Kembar 4", "Ada 4 pasang kartu.", "kiko", memIcons(4)],
        ["Puzzle Gambar", "Susun gambarnya lagi.", "puz", puzzle(2, 2)],
        ["Pola Dua", "Apa gambar berikutnya?", "apel", G(25)],
        ["Makanan atau Hewan?", "Masukkan ke keranjang yang cocok.", "kue", sortKat(2)],
        ["Kecil ke Besar", "Ketuk dari yang paling kecil.", "bola", orderSize(3)],
        ["Warnai Bulatan", "Hitung, lalu warnai bulatannya.", "bunga", G(13)],
        ["Labirin Wortel", "Bantu Kiko menemukan wortel.", "wortel", G(28)],
        ["Zig-Zag Burung", "Naik, turun, naik, turun.", "burung", G(9)],
        ["Tantangan Bentuk", "Hubungkan titik 1 sampai 10.", "bunga", (r) => ({ type: "dots2", shape: "hati", n: 10 })],
      ] },
    { name: "Mata Jeli", emo: "👀", col: "mint", badge: "🥇", goal: "Mengamati: sama dan beda, bayangan, bagian dan keseluruhan, pola, dan mengingat lebih banyak.",
      sheets: [
        ["Cari Bintang", "Ketuk semua bintang.", "bintang", G(19)],
        ["Yang Berbeda", "Ketuk gambar yang berbeda.", "wortel", G(21)],
        ["Bayangan", "Tarik garis ke bayangannya.", "kupu", G(23)],
        ["Separuh Gambar", "Cari potongan pasangannya.", "kue", G(24)],
        ["Pasangan Sama", "Tarik garis ke gambar yang sama.", "apel", G(18)],
        ["Kartu Kembar 5", "Ada 5 pasang kartu.", "kiko", memIcons(5)],
        ["Puzzle 9 Potong", "Puzzle lebih banyak potongan!", "puz", puzzle(3, 3)],
        ["Urutkan Ukuran", "Ketuk dari yang paling kecil.", "ikan", orderSize(4)],
        ["Tiga Keranjang", "Masukkan sesuai warnanya.", "daun", sortColor(3)],
        ["Pola Panjang", "Apa gambar berikutnya?", "ikan", G(26)],
        ["Pola Tiga", "Polanya tiga gambar. Apa berikutnya?", "matahari", pattern3],
        ["Kiko Menghadap", "Ketuk Kiko yang menghadap ke arah lain.", "kiko-jalan", G(22)],
        ["Titik Perahu", "Hubungkan titik 1 sampai 10.", "tetes", (r) => ({ type: "dots2", shape: "perahu", n: 10 })],
        ["Labirin Ikan", "Bantu ikan ke tetes air.", "tetes", G(29)],
        ["Tantangan Mata Jeli", "6 pasang kartu! Ingat-ingat ya.", "kiko", memIcons(6)],
      ] },
    { name: "Angka 1–10", emo: "🔢", col: "violet", badge: "🏅", goal: "Mengenal dan menulis angka 0–9, menghitung sampai 10, dan mengurutkan angka.",
      sheets: [
        ["Angka 1 dan 2", "Jiplak angkanya. Ikuti nomor garisnya.", "num1", gs(1, 2)],
        ["Angka 3 dan 4", "Jiplak angkanya.", "num3", gs(3, 4)],
        ["Angka 5 dan 6", "Jiplak angkanya.", "num5", gs(5, 6)],
        ["Angka 7 dan 8", "Jiplak angkanya.", "num7", gs(7, 8)],
        ["Angka 9 dan 0", "Jiplak angkanya.", "num9", gs(9, 0)],
        ["Hitung 1–5", "Hitung gambarnya, ketuk angkanya.", "apel", countPick(1, 5)],
        ["Hitung 6–10", "Hitung gambarnya, ketuk angkanya.", "bintang", countPick(6, 10)],
        ["Angka dan Titik", "Tarik garis dari angka ke titik yang sama.", "num5", numMatch],
        ["Warnai Sebanyak Angka", "Warnai bulatan sebanyak angkanya.", "num3", numDots],
        ["Urutkan Angka", "Ketuk dari 1 sampai 5.", "num1", orderNum(1, 5)],
        ["Sedikit ke Banyak", "Ketuk dari yang paling sedikit.", "apel", orderCount(4)],
        ["Titik 1–12", "Hubungkan titik 1 sampai 12.", "bintang", (r) => ({ type: "dots2", shape: "bintang", n: 12 })],
        ["Kartu Angka", "Cari angka dan titik yang sama.", "num4", memNum(4)],
        ["Mana Lebih Banyak?", "Ketuk kotak yang lebih banyak.", "burung", G(16)],
        ["Tantangan Angka", "Hitung sampai 10!", "num9", countPick(3, 10)],
      ] },
    { name: "Huruf Pertama", emo: "🔤", col: "pink", badge: "🎖️", goal: "Menulis huruf besar dari garis yang sudah dikuasai, dan mengenal bunyi huruf depan.",
      sheets: [
        ["Huruf I dan L", "Garis tegak dan mendatar jadi huruf!", "letI", () => glyphSheet([["I", "thick"], ["I", "dash"], ["I", "dot"], ["L", "thick"], ["L", "dash"], ["L", "dot"]])],
        ["Huruf T dan H", "Jiplak hurufnya. Ikuti nomor garisnya.", "letT", () => glyphSheet([["T", "thick"], ["T", "dash"], ["T", "dot"], ["H", "thick"], ["H", "dash"], ["H", "dot"]])],
        ["Huruf E dan F", "Jiplak hurufnya.", "letE", () => glyphSheet([["E", "thick"], ["E", "dash"], ["E", "dot"], ["F", "thick"], ["F", "dash"], ["F", "dot"]])],
        ["Huruf A dan V", "Garis miring jadi huruf!", "letA", () => glyphSheet([["A", "thick"], ["A", "dash"], ["A", "dot"], ["V", "thick"], ["V", "dash"], ["V", "dot"]])],
        ["Huruf O dan U", "Garis lengkung jadi huruf!", "letO", () => glyphSheet([["O", "thick"], ["O", "dash"], ["O", "dot"], ["U", "thick"], ["U", "dash"], ["U", "dot"]])],
        ["Huruf Depan A I", "Ketuk gambar yang namanya mulai dengan huruf ini.", "apel", letterPick(["A", "I", "A", "I"])],
        ["Huruf Depan B", "Bola, bunga... mana yang mulai dengan B?", "bola", letterPick(["B", "K", "M", "B"])],
        ["Huruf Depan K M", "Dengarkan bunyinya, lalu ketuk.", "kue", letterPick(["K", "M", "D", "W"])],
        ["Kartu Huruf", "Cari huruf dan gambarnya.", "letA", memLetter(4)],
        ["Keranjang Huruf", "Masukkan gambar ke huruf depannya.", "bola", sortLetter(["B", "K"])],
        ["Huruf M dan W", "Naik turun jadi huruf!", "letM", () => glyphSheet([["M", "thick"], ["M", "dash"], ["M", "dot"], ["W", "thick"], ["W", "dash"], ["W", "dot"]])],
        ["Titik Bulan", "Hubungkan titik 1 sampai 12.", "bintang", (r) => ({ type: "dots2", shape: "bulan", n: 12 })],
        ["Huruf Depan Campur", "Ketuk gambar yang cocok.", "daun", letterPick(["A", "B", "K", "M", "R", "T", "W", "D"])],
        ["Labirin Rumah", "Bantu Kiko pulang.", "rumah", G(30)],
        ["Tantangan Huruf", "A I U E O dan N! Jiplak semuanya.", "letU", () => glyphSheet([["A", "dash"], ["I", "dash"], ["U", "dash"], ["E", "dash"], ["O", "dash"], ["N", "dash"]])],
      ] },
    { name: "Juara Kiko", emo: "🏆", col: "tang", badge: "🏆", goal: "Menggabungkan semuanya dengan tantangan lebih besar: siap naik ke Tangga 2.",
      sheets: [
        ["Labirin Besar", "Labirin 7 x 7! Pelan-pelan saja.", "rumah", (r) => ({ type: "maze", n: 7, from: "kiko", to: "rumah", seed: seedOf(r) })],
        ["Kartu Kembar 6", "6 pasang kartu.", "kiko", memIcons(6)],
        ["Puzzle 9 Potong", "Susun gambarnya.", "puz", puzzle(3, 3)],
        ["Titik 1–20", "Hubungkan titik 1 sampai 20.", "bintang", (r) => ({ type: "dots2", shape: pick1(["bintang", "hati"], r), n: 20 })],
        ["Urutkan 5 Ukuran", "Dari yang paling kecil.", "bola", orderSize(5)],
        ["Pola Tiga Lagi", "Apa berikutnya?", "bunga", pattern3],
        ["Tiga Kelompok", "Makanan, hewan, atau di langit?", "awan", sortKat(3)],
        ["Hitung 1–10", "Hitung, lalu ketuk angkanya.", "num7", countPick(1, 10)],
        ["Pusaran Siput", "Putar dari luar ke tengah.", "daun", (r, v) => GEN.x7(r, v)],
        ["Lingkaran Kecil", "Putar-putar kecil.", "kupu", (r, v) => GEN.x5(r, v)],
        ["Angka 1 sampai 6", "Jiplak angka sendiri.", "num1", () => glyphSheet([[1, "dot"], [2, "dot"], [3, "dot"], [4, "dot"], [5, "dot"], [6, "dot"]])],
        ["Huruf Depan Juara", "Ketuk gambar yang cocok.", "mobil", letterPick(["A", "B", "K", "M", "R", "T", "W", "D", "I"])],
        ["Urutkan 1–7", "Ketuk angka dari yang terkecil.", "num7", orderNum(1, 7)],
        ["Labirin Juara", "Labirin 7 x 7 lagi!", "apel", (r) => ({ type: "maze", n: 7, from: "ikan", to: "tetes", seed: seedOf(r) })],
        ["Tantangan Juara", "Kartu angka dan titik, 5 pasang!", "num5", memNum(5)],
      ] },
  ];
  L.forEach((lv, li) => {
    const n = li + 1, ids = [];
    lv.sheets.forEach(([t, ins, ic, gen], i) => {
      const id = `L${n}-${i + 1}`; ids.push(id);
      BONUS[id] = { t, ins, lv: n, idx: i + 1, icon: ic };
      GEN[id] = (r, v) => gen(r, v);
    });
    LEVELS.push({ n, ...lv, ids });
  });
  // ikon kecil untuk angka/huruf di kotak lembar
  K.dotPts = (sh) => dotPoints(SHAPES[sh.shape], sh.n);
  K.textIcon = (ic) => { const m = /^(num|let)(.+)$/.exec(ic || ""); return m ? m[2] : null; };
};
