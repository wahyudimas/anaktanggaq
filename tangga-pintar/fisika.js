/* Lab Fisika Kiko v2: simulasi dengan hukum dan satuan nyata.
   Skala 200 px = 1 meter. Gravitasi 9,81 m/s². Hambatan udara kuadratik (Cd bola 0,47, rho udara 1,2 kg/m³),
   gaya apung Archimedes, tumbukan dengan koefisien restitusi, gesekan Coulomb dan momen inersia (benda menggelinding sungguhan),
   kipas sebagai semburan udara yang melemah dan melebar seiring jarak. */
(function (root) {
  const W = 800, H = 500, FLOOR = 470, GW = 44, S = 200, G = 9.81, RHO = 1.2, CD = 0.47, HZ = 480;
  const rad = (d) => (d * Math.PI) / 180;
  // r (m), m (kg), e restitusi, mu gesekan, k faktor inersia (I = k m r²)
  const BALL = {
    apel: { nm: "Apel", r: 0.085, m: 0.2, e: 0.32, mu: 0.5, k: 0.4 },
    bola: { nm: "Bola karet", r: 0.085, m: 0.12, e: 0.84, mu: 0.6, k: 0.5 },
    pantai: { nm: "Bola pantai", r: 0.11, m: 0.025, e: 0.72, mu: 0.5, k: 0.667 },
    balon: { nm: "Balon helium", r: 0.11, m: 0.005, e: 0.4, mu: 0.3, k: 0.667, added: true },
  };
  const FAN_U0 = 11, FAN_D0 = 0.8; // kecepatan angin di mulut kipas (m/s) dan jarak peluruhan (m)

  const LEVELS = [
    { nm: "Apel Jatuh", ic: "🍎", con: "Gravitasi", tip: "Semua benda ditarik bumi ke bawah. Miringkan papan supaya apel menggelinding ke keranjang.",
      ball: { t: "apel", x: 250, y: 70 }, goal: { x: 560, y: 380 }, walls: [],
      pieces: [{ k: "plank", x: 330, y: 250, len: 300, v: -14, min: -40, max: 40, sol: 16 }] },
    { nm: "Papan Zig-zag", ic: "🛝", con: "Bidang miring", tip: "Makin miring papannya, makin cepat apel menggelinding. Atur dua papan.",
      ball: { t: "apel", x: 140, y: 50 }, goal: { x: 250, y: 400 }, walls: [],
      pieces: [{ k: "plank", x: 250, y: 170, len: 300, v: -12, min: -35, max: 35, sol: 5 }, { k: "plank", x: 500, y: 320, len: 300, v: 12, min: -35, max: 35, sol: -15 }] },
    { nm: "Bola Memantul", ic: "⚽", con: "Pantulan", tip: "Bola karet lenting, jadi memantul tinggi. Geser trampolin ke tempat bola jatuh.",
      ball: { t: "bola", x: 110, y: 166, vx: 300 }, goal: { x: 540, y: 390 }, walls: [[40, 190, 160, 190], [430, 470, 430, 380]],
      pieces: [{ k: "tramp", x: 0, y: 440, len: 110, v: 120, ax: [70, 370], sol: 310 }] },
    { nm: "Tiupan Angin", ic: "🌬️", con: "Gaya dorong", tip: "Bola pantai sangat ringan, jadi angin bisa melemparnya. Geser kipas supaya bola terbang ke keranjang.",
      ball: { t: "pantai", x: 110, y: 200, vx: 120 }, goal: { x: 560, y: 340 }, walls: [[40, 230, 330, 250], [330, 250, 330, 470]],
      pieces: [{ k: "fan", x: 0, y: 0, dir: -75, v: 470, ay: 436, ax: [340, 480], sol: 390 }] },
    { nm: "Balon Terbang", ic: "🎈", con: "Daya apung", tip: "Balon helium lebih ringan dari udara, jadi naik ke atas. Miringkan papan supaya balon sampai ke bintang.",
      ball: { t: "balon", x: 240, y: 420 }, goal: { star: true, x: 675, y: 60 }, walls: [],
      pieces: [{ k: "plank", x: 410, y: 230, len: 400, v: 12, min: -40, max: 40, sol: -16 }] },
    { nm: "Luncur Lalu Lompat", ic: "🤸", con: "Miring + pantul", tip: "Apel menggelinding di papan, lalu dilempar trampolin yang lentur. Atur keduanya.",
      ball: { t: "apel", x: 110, y: 50 }, goal: { x: 700, y: 370 }, walls: [[560, 470, 560, 380]],
      pieces: [{ k: "plank", x: 200, y: 190, len: 260, v: -10, min: -35, max: 35, sol: 10 }, { k: "tramp", x: 0, y: 440, len: 110, v: 250, ax: [240, 500], sol: 470 }] },
    { nm: "Angin dari Samping", ic: "🍃", con: "Arah gaya", tip: "Kipas ini meniup ke samping. Geser naik turun sampai bola pantai terdorong ke keranjang.",
      ball: { t: "pantai", x: 400, y: 40 }, goal: { x: 300, y: 400 }, walls: [],
      pieces: [{ k: "fan", x: 620, y: 0, dir: 180, v: 420, vert: true, ax: [90, 420], sol: 180 }] },
    { nm: "Balon dan Kipas", ic: "🎐", con: "Apung + angin", tip: "Balon naik sendiri. Pakai kipas untuk mendorongnya ke arah bintang.",
      ball: { t: "balon", x: 140, y: 430 }, goal: { star: true, x: 700, y: 110 }, walls: [[300, 0, 300, 150]],
      pieces: [{ k: "fan", x: 60, y: 0, dir: 0, v: 110, vert: true, ax: [100, 420], sol: 250 }] },
    { nm: "Tiga Papan", ic: "🪜", con: "Bidang miring", tip: "Atur tiga papan supaya apel turun sampai keranjang.",
      ball: { t: "apel", x: 660, y: 40 }, goal: { x: 620, y: 400 }, walls: [],
      pieces: [{ k: "plank", x: 560, y: 130, len: 260, v: 10, min: -35, max: 35, sol: -31 }, { k: "plank", x: 300, y: 240, len: 260, v: -10, min: -35, max: 35, sol: 21 }, { k: "plank", x: 520, y: 350, len: 200, v: -6, min: -35, max: 35, sol: 29 }] },
    { nm: "Dua Trampolin", ic: "🦘", con: "Pantulan", tip: "Bola harus memantul dua kali. Geser trampolin pertama ke tempat bola jatuh.",
      ball: { t: "bola", x: 110, y: 166, vx: 220 }, goal: { x: 580, y: 390 }, walls: [[40, 190, 160, 190], [380, 470, 380, 360], [505, 470, 505, 400]],
      pieces: [{ k: "tramp", x: 0, y: 440, len: 100, v: 160, ax: [150, 320], sol: 265 }, { k: "tramp", x: 0, y: 440, len: 100, v: 440, ax: [440, 440], fix: true }] },
    { nm: "Bola Melayang", ic: "🚀", con: "Angin melawan gravitasi", tip: "Kipas bawah menahan bola di udara, kipas samping mendorongnya. Atur keduanya.",
      ball: { t: "pantai", x: 110, y: 170, vx: 120 }, goal: { x: 640, y: 300 }, walls: [[40, 200, 260, 220], [560, 470, 560, 320]],
      pieces: [{ k: "fan", x: 0, y: 0, dir: -90, v: 300, ay: 436, ax: [280, 520], sol: 460 }, { k: "fan", x: 60, y: 0, dir: 0, v: 420, vert: true, ax: [250, 430], sol: 300 }] },
    { nm: "Lab Besar Kiko", ic: "🏆", con: "Semua jurus", tip: "Pakai semua yang sudah kamu pelajari: papan, trampolin, dan kipas.",
      ball: { t: "pantai", x: 90, y: 40 }, goal: { x: 720, y: 300 }, walls: [[610, 470, 610, 340]],
      pieces: [{ k: "plank", x: 170, y: 160, len: 240, v: -12, min: -35, max: 35, sol: 21 }, { k: "tramp", x: 0, y: 440, len: 110, v: 220, ax: [200, 440], sol: 400 }, { k: "fan", x: 0, y: 0, dir: -65, v: 590, ay: 436, ax: [380, 600], sol: 520 }] },
  ];

  function pieceSegs(p, v) {
    if (p.k === "plank") { const a = rad(v), dx = Math.cos(a) * p.len / 2, dy = Math.sin(a) * p.len / 2; return [{ s: [p.x - dx, p.y - dy, p.x + dx, p.y + dy], th: 7, mat: "wood" }]; }
    if (p.k === "tramp") return [{ s: [v - p.len / 2, p.y, v + p.len / 2, p.y], th: 6, mat: "tramp" }];
    return [];
  }
  function fanPose(p, v) { const d = rad(p.dir); return p.vert ? { x: p.x, y: v, dx: Math.cos(d), dy: Math.sin(d) } : { x: v, y: p.ay, dx: Math.cos(d), dy: Math.sin(d) }; }
  function windAt(w, x, y) {
    let wx = 0, wy = 0;
    for (const f of w.fans) {
      const rx = (x - f.x) / S, ry = (y - f.y) / S, s = rx * f.dx + ry * f.dy; if (s < 0.02) continue;
      const p = rx * f.dy - ry * f.dx, half = 0.17 + 0.12 * s, u = (f.u0 / (1 + s / FAN_D0)) * Math.exp(-(p * p) / (half * half));
      wx += f.dx * u; wy += f.dy * u;
    }
    return [wx, wy]; // m/s
  }
  function build(L, vals) {
    const segs = [{ s: [-400, FLOOR, W + 400, FLOOR], th: 0, mat: "grass" }], fans = [];
    L.walls.forEach((s) => segs.push({ s, th: 7, mat: "wood" }));
    L.pieces.forEach((p, i) => { if (p.k === "fan") fans.push({ ...fanPose(p, vals[i]), u0: p.u0 || FAN_U0 }); else segs.push(...pieceSegs(p, vals[i])); });
    const g = L.goal;
    if (!g.star) segs.push({ s: [g.x - GW - 8, g.y, g.x - GW, g.y + 66], th: 5, mat: "basket" }, { s: [g.x - GW, g.y + 66, g.x + GW, g.y + 66], th: 5, mat: "basket" }, { s: [g.x + GW, g.y + 66, g.x + GW + 8, g.y], th: 5, mat: "basket" });
    const k = BALL[L.ball.t], r = k.r * S, vol = (4 / 3) * Math.PI * k.r ** 3, meff = k.m + (k.added ? 0.5 * RHO * vol : 0);
    const b = { t: L.ball.t, x: L.ball.x, y: L.ball.y, vx: L.ball.vx || 0, vy: 0, ang: 0, om: (L.ball.vx || 0) / r, r, m: k.m, meff, I: k.k * meff * r * r, e: k.e, mu: k.mu,
      fg: (k.m * G - RHO * vol * G), c: 0.5 * RHO * CD * Math.PI * k.r * k.r };
    return { L, segs, fans, b, t: 0, inGoal: 0, still: 0, res: null, hits: [], vmax: 0 };
  }
  function step(w, dt) {
    const b = w.b; if (w.res) return;
    const [wx, wy] = windAt(w, b.x, b.y), rx = b.vx / S - wx, ry = b.vy / S - wy, sp = Math.hypot(rx, ry);
    const ax = (-b.c * sp * rx) / b.meff, ay = (b.fg - b.c * sp * ry) / b.meff; // m/s²
    b.vx += ax * S * dt; b.vy += ay * S * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.ang += b.om * dt;
    let touching = false;
    for (const sg of w.segs) {
      const s = sg.s, dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy || 1;
      let t = ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / L2; t = Math.max(0, Math.min(1, t));
      const cx = s[0] + dx * t, cy = s[1] + dy * t, ex = b.x - cx, ey = b.y - cy, d = Math.hypot(ex, ey), m = b.r + sg.th;
      if (d >= m || d < 1e-6) continue;
      const nx = ex / d, ny = ey / d; b.x = cx + nx * m; b.y = cy + ny * m; touching = true;
      const vn = b.vx * nx + b.vy * ny; if (vn >= 0) continue;
      const mat = sg.mat, fast = -vn > 0.45 * S;
      let e = !fast ? 0 : mat === "tramp" ? (b.t === "balon" ? 0.4 : 0.86) : mat === "basket" ? b.e * 0.3 : mat === "grass" ? b.e * 0.6 : b.e;
      const jn = -(1 + e) * vn * b.meff; b.vx += (jn / b.meff) * nx; b.vy += (jn / b.meff) * ny;
      const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty - b.om * b.r, kk = 1 / b.meff + (b.r * b.r) / b.I;
      let jt = -vt / kk; const mx = (mat === "tramp" ? 0.8 : b.mu) * jn; if (jt > mx) jt = mx; else if (jt < -mx) jt = -mx;
      b.vx += (jt / b.meff) * tx; b.vy += (jt / b.meff) * ty; b.om -= (b.r * jt) / b.I;
      b.om *= 1 - (mat === "grass" ? 1.6 : mat === "basket" ? 3 : 0.12) * dt; // hambatan gelinding
      if (fast) w.hits.push({ mat, v: -vn / S, x: cx, y: cy, nx, ny });
    }
    w.t += dt; const v = Math.hypot(b.vx, b.vy); if (v / S > w.vmax) w.vmax = v / S;
    const g = w.L.goal;
    if (g.star) { if (Math.hypot(b.x - g.x, b.y - g.y) < 40) w.res = "win"; }
    else if (Math.abs(b.x - g.x) < GW - 2 && b.y > g.y + 8 && b.y < g.y + 66) { w.inGoal += dt; if (w.inGoal > 0.35) w.res = "win"; } else w.inGoal = 0;
    if (!w.res) {
      w.still = v < 10 && (touching || b.t === "balon" || b.t === "pantai") ? w.still + dt : 0;
      if (b.x < -80 || b.x > W + 80 || b.y < -300 || w.t > 14 || w.still > 1.2) w.res = "fail";
    }
  }
  function simulate(L, vals) { const w = build(L, vals); for (let i = 0; i < HZ * 15 && !w.res; i++) step(w, 1 / HZ); return w.res; }
  const API = { W, H, FLOOR, GW, S, G, HZ, LEVELS, BALL, build, step, simulate, fanPose, pieceSegs, windAt };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }
  root.FISIKA = API;

  /* ================= layar ================= */
  const FREE = 5, NAVY = "#2B3A67", TAU = Math.PI * 2;
  const LN = { fz_intro: "Selamat datang di Lab Fisika Kiko! Atur alatnya, lalu tekan Lepas.", fz_lock: "Level ini masih terkunci. Minta tolong Ayah atau Bunda, ya." };
  LEVELS.forEach((l, i) => (LN["fz_l" + i] = l.tip));
  try { Object.assign(LINES, LN); } catch (e) {}
  const prog = () => ST.fis || (ST.fis = {});
  const open = (i) => i < FREE || owned().length > 0;
  const reached = (i) => i === 0 || prog()[i - 1] > 0 || prog()[i] > 0;
  const idn = (v, d = 1) => v.toFixed(d).replace(".", ",");

  function screenFisika() {
    showKiko(true);
    const P = prog(), total = Object.values(P).reduce((a, b) => a + b, 0);
    const tiles = LEVELS.map((l, i) => {
      const lk = !open(i), wait = !lk && !reached(i), st = P[i] || 0;
      return h("button", { class: "fztile" + (lk ? " lk" : wait ? " wt" : ""), style: `animation-delay:${i * .04}s`, onclick: () => {
        if (lk) { sfx.boing(); say("fz_lock"); parentGate(() => screenBuy()); return; }
        if (wait) { sfx.boing(); bubble("Selesaikan level sebelumnya dulu, ya!"); return; }
        sfx.whoosh(); play(i); } },
        h("span", { class: "fzn" }, i + 1), h("span", { class: "fzi" }, lk ? "🔒" : l.ic), h("b", {}, l.nm), h("small", {}, l.con),
        h("span", { class: "fzs" }, "★".repeat(st), h("i", {}, "★".repeat(3 - st))), i < FREE && !owned().length ? h("span", { class: "fr" }, "GRATIS") : null);
    });
    mount(h("div", { class: "top" }, h("button", { class: "round", onclick: () => { sfx.tap(); screenHome(); } }, "⬅️"), h("b", { style: "font-family:Baloo;font-size:22px;flex:1" }, "🧪 Lab Fisika Kiko"), h("div", { class: "fztot" }, `⭐ ${total}/${LEVELS.length * 3}`)),
      h("div", { class: "stage", style: "justify-content:flex-start;overflow:auto" },
        h("div", { class: "goalbox", style: "text-align:center" }, "Atur papan, trampolin, dan kipas. Lalu tekan Lepas dan lihat apa yang terjadi! Semua gerakannya dihitung dengan hukum fisika sungguhan."),
        h("div", { class: "fzgrid" }, tiles)));
    say("fz_intro");
  }

  /* ---------- latar (digambar sekali per level) ---------- */
  function beam(c, s, th, top, bot, grain) {
    const dx = s[2] - s[0], dy = s[3] - s[1], len = Math.hypot(dx, dy);
    c.save(); c.translate((s[0] + s[2]) / 2, (s[1] + s[3]) / 2); c.rotate(Math.atan2(dy, dx));
    const g = c.createLinearGradient(0, -th, 0, th); g.addColorStop(0, top); g.addColorStop(1, bot);
    c.fillStyle = g; c.beginPath(); c.roundRect(-len / 2 - th * 0.6, -th, len + th * 1.2, th * 2, th * 0.45); c.fill();
    c.save(); c.clip(); c.strokeStyle = grain; c.lineWidth = 1;
    for (let k = 0; k < 4; k++) { const y = -th + ((k + 0.7) * th * 2) / 4.4; c.beginPath(); c.moveTo(-len / 2 - th, y); for (let x = -len / 2; x <= len / 2 + th; x += 24) c.quadraticCurveTo(x + 12, y + ((k * 7 + x) % 5) - 2, x + 24, y); c.stroke(); }
    c.fillStyle = "#ffffff38"; c.fillRect(-len / 2 - th, -th, len + th * 2, th * 0.45); c.restore();
    c.strokeStyle = "#00000055"; c.lineWidth = 1.5; c.stroke(); c.restore();
  }
  function bricks(c, s) {
    const x = Math.min(s[0], s[2]) - 9, y = Math.min(s[1], s[3]) - 7, w = 18, hh = Math.abs(s[3] - s[1]) + 7;
    c.save(); c.shadowColor = "#0004"; c.shadowBlur = 8; c.shadowOffsetX = 3; c.shadowOffsetY = 2;
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "#D8795A"); g.addColorStop(0.5, "#C2623F"); g.addColorStop(1, "#8E4329");
    c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, hh, 3); c.fill(); c.restore();
    c.save(); c.beginPath(); c.roundRect(x, y, w, hh, 3); c.clip(); c.strokeStyle = "#F3D9C6aa"; c.lineWidth = 1.2;
    for (let r = 0, yy = y + 9; yy < y + hh; yy += 9, r++) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); const o = r % 2 ? 5 : 12; c.beginPath(); c.moveTo(x + o, yy - 9); c.lineTo(x + o, yy); c.stroke(); }
    c.restore(); c.fillStyle = "#9C9C9C"; c.beginPath(); c.roundRect(x - 3, y - 5, w + 6, 7, 2); c.fill(); c.fillStyle = "#ffffff66"; c.fillRect(x - 3, y - 5, w + 6, 2);
  }
  function makeBg(L) {
    const cv = document.createElement("canvas"); cv.width = W * 2; cv.height = H * 2; const c = cv.getContext("2d"); c.scale(2, 2);
    let g = c.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, "#6DBDF2"); g.addColorStop(0.65, "#BFE5FA"); g.addColorStop(1, "#E9F6FD"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(690, 70, 6, 690, 70, 190); g.addColorStop(0, "#FFFBE0"); g.addColorStop(0.12, "#FFF3A8cc"); g.addColorStop(1, "#FFF3A800"); c.fillStyle = g; c.fillRect(400, 0, 400, 300);
    const hill = (base, amp, f, ph, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, FLOOR); for (let x = 0; x <= W; x += 8) c.lineTo(x, base - Math.sin(x * f + ph) * amp - Math.sin(x * f * 2.3 + ph * 2) * amp * 0.35); c.lineTo(W, FLOOR); c.fill(); };
    hill(400, 34, 0.006, 1, "#A9D8E8"); hill(425, 26, 0.009, 3.2, "#8FCFB0"); hill(448, 16, 0.013, 0.4, "#6FBF8B");
    // pohon kecil di kejauhan
    [[70, 430], [520, 436], [760, 428]].forEach(([x, y]) => { c.fillStyle = "#7A5230"; c.fillRect(x - 2, y, 4, 22); c.fillStyle = "#4FA873"; c.beginPath(); c.arc(x, y - 4, 15, 0, TAU); c.arc(x - 10, y + 4, 11, 0, TAU); c.arc(x + 10, y + 4, 11, 0, TAU); c.fill(); });
    g = c.createLinearGradient(0, FLOOR, 0, H); g.addColorStop(0, "#5FB56E"); g.addColorStop(0.35, "#4A9C5C"); g.addColorStop(0.36, "#8A5E3B"); g.addColorStop(1, "#6E472B"); c.fillStyle = g; c.fillRect(0, FLOOR, W, H - FLOOR);
    c.lineCap = "round"; for (let x = 2; x < W; x += 5) { const k = (x * 37) % 11; c.strokeStyle = k % 2 ? "#4A9C5C" : "#7CCB86"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, FLOOR + 2); c.lineTo(x + (k - 5) * 0.5, FLOOR - 3 - (k % 5)); c.stroke(); }
    // penggaris meter
    c.fillStyle = "#ffffffb8"; c.beginPath(); c.roundRect(4, FLOOR - 2.3 * S, 20, 2.3 * S, 5); c.fill(); c.strokeStyle = "#2B3A6788"; c.fillStyle = "#2B3A67cc"; c.font = "800 10px Nunito, sans-serif"; c.textAlign = "left";
    for (let k = 0; k <= 22; k++) { const y = FLOOR - (k * S) / 10, big = k % 10 === 0, mid = k % 5 === 0; c.lineWidth = big ? 2 : 1; c.beginPath(); c.moveTo(4, y); c.lineTo(4 + (big ? 14 : mid ? 10 : 6), y); c.stroke(); if (big && k) c.fillText(k / 10 + " m", 27, y + 4); }
    L.walls.forEach((s) => { if (Math.abs(s[3] - s[1]) > Math.abs(s[2] - s[0])) bricks(c, s); else { c.save(); c.shadowColor = "#0004"; c.shadowBlur = 8; c.shadowOffsetY = 4; beam(c, s, 7, "#B98352", "#7A4E2B", "#5E3A1F55"); c.restore(); const x0 = Math.min(s[0], s[2]); c.fillStyle = "#8D8D8D"; c.fillRect(x0 - 8, Math.min(s[1], s[3]) - 12, 8, 34); } });
    return cv;
  }

  function play(i) {
    showKiko(false);
    const L = LEVELS[i]; let vals = L.pieces.map((p) => p.v), w = build(L, vals), run = false, tries = 0, done = false, hint = false, slow = false, t = 0, raf, drag = -1, trail = [], last = performance.now(), acc = 0, sq = 0, sqa = 0, winT = 0;
    const dust = [], wind = [], dips = L.pieces.map(() => ({ x: 0, a: 0, v: 0 }));
    const bg = makeBg(L), cv = h("canvas", { width: W * 2, height: H * 2, class: "fzcv" }), c = cv.getContext("2d");
    const kiko = new Image(); kiko.src = IMG("kiko0");
    const go = h("button", { class: "btn g fzgo", onclick: () => { if (done) return; if (run) { reset(); sfx.pop(); } else { run = true; tries++; trail = []; acc = 0; sfx.whoosh(); go.textContent = "↩ Ulang"; go.classList.add("w"); } } }, "▶ Lepas!");
    const tipEl = h("p", { class: "note fztip" }, h("b", {}, L.con + ": "), L.tip);
    const hintBtn = h("button", { class: "round", title: "Petunjuk", style: "display:none", onclick: () => { hint = true; sfx.ding(); setTip("Lihat bayangan kuning. Taruh alatnya di situ."); } }, "💡");
    const slowBtn = h("button", { class: "round fzslow", title: "Gerak lambat", onclick: () => { slow = !slow; slowBtn.classList.toggle("on", slow); sfx.tap(); } }, "🐢");
    function setTip(s) { tipEl.replaceChildren(h("b", {}, "💡 "), s); }
    function reset() { run = false; w = build(L, vals); go.textContent = "▶ Lepas!"; go.classList.remove("w"); }
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
    const handle = (p, v) => { if (p.k === "plank") return [p.x, p.y, p.len / 2 + 14]; if (p.k === "tramp") return [v, p.y, p.len / 2 + 26]; const f = fanPose(p, v); return [f.x - f.dx * 18, f.y - f.dy * 18, 66]; };
    cv.addEventListener("pointerdown", (e) => {
      if (done) return; const [x, y] = pos(e); let best = -1, bd = 1e9;
      L.pieces.forEach((p, k) => { if (p.fix) return; const [hx, hy, hr] = handle(p, vals[k]); const d = Math.hypot(x - hx, y - hy); if (d < hr && d < bd) { bd = d; best = k; } });
      if (best >= 0) { e.preventDefault(); if (run) reset(); drag = best; cv.setPointerCapture(e.pointerId); sfx.tap(); move(x, y); }
    });
    function move(x, y) {
      const p = L.pieces[drag];
      if (p.k === "plank") { let a = (Math.atan2(y - p.y, x - p.x) * 180) / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180; if (Math.hypot(x - p.x, y - p.y) > 24) vals[drag] = Math.max(p.min, Math.min(p.max, Math.round(a))); }
      else vals[drag] = Math.max(p.ax[0], Math.min(p.ax[1], Math.round(p.vert ? y : x)));
      w = build(L, vals);
    }
    cv.addEventListener("pointermove", (e) => { if (drag < 0) return; const [x, y] = pos(e); move(x, y); });
    const up = () => { drag = -1; }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);

    const tok = mount(h("div", { class: "top" }, h("button", { class: "round", onclick: () => { stop(); sfx.tap(); screenFisika(); } }, "⬅️"), h("b", { style: "font-family:Baloo;font-size:20px;flex:1" }, `${i + 1}. ${L.nm}`), hintBtn, slowBtn),
      h("div", { class: "stage fzstage" }, h("div", { class: "fzwrap" }, cv), tipEl, go));
    say("fz_l" + i, L.tip);

    function win() {
      done = true; winT = t; go.style.display = "none"; const st = tries <= 1 ? 3 : tries <= 3 ? 2 : 1, P = prog(), first = !P[i];
      if (st > (P[i] || 0)) P[i] = st; if (first) ST.coins = (ST.coins || 0) + 3; save();
      sfx.fanfare(); confettiRain(); say(praiseKey());
      const r = cv.getBoundingClientRect(); burst(r.left + (L.goal.x / W) * r.width, r.top + (L.goal.y / H) * r.height, 18);
      const nx = i + 1 < LEVELS.length && open(i + 1);
      const box = h("div", { class: "fzwin" }, h("div", { class: "fzwst" }, "★".repeat(st), h("i", {}, "★".repeat(3 - st))), h("b", {}, st === 3 ? "Hebat! Sekali coba!" : "Berhasil!"),
        h("small", {}, `Kecepatan tertinggi ${idn(w.vmax)} m/s` + (first ? " · +3 koin bintang" : "")),
        h("div", { style: "display:flex;gap:10px;flex-wrap:wrap;justify-content:center" }, h("button", { class: "btn w s", onclick: () => { sfx.tap(); play(i); } }, "↩ Main lagi"), nx ? h("button", { class: "btn g s", onclick: () => { sfx.whoosh(); play(i + 1); } }, "Lanjut ▶") : h("button", { class: "btn g s", onclick: () => { sfx.tap(); screenFisika(); } }, "Daftar level")));
      setTimeout(() => { if (screenToken === tok) cv.parentNode.append(box); }, 900);
    }
    function fail() { reset(); sfx.boing(); if (tries >= 3) { hintBtn.style.display = ""; setTip("Belum masuk. Mau petunjuk? Tekan lampu di atas."); } else setTip(["Belum masuk. Ubah sedikit, lalu coba lagi!", "Hampir! Geser atau miringkan lagi.", "Coba arah yang lain, yuk."][tries % 3]); }
    function onHit(hh) {
      sq = Math.min(0.32, hh.v * 0.07) * (w.b.t === "apel" ? 0.4 : 1); sqa = Math.atan2(hh.ny, hh.nx);
      const n = Math.min(10, 2 + hh.v * 2 | 0), col = hh.mat === "grass" ? "#6FBF7C" : hh.mat === "tramp" ? "#ffffff" : "#E8D2B0";
      for (let k = 0; k < n; k++) { const a = Math.atan2(hh.ny, hh.nx) + (Math.random() - 0.5) * 2.6, sp = 30 + Math.random() * 50 * hh.v; dust.push({ x: hh.x, y: hh.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, l: 1, r: 2 + Math.random() * 4, col }); }
      if (hh.mat === "tramp") { L.pieces.forEach((p, k) => { if (p.k === "tramp" && Math.abs(hh.x - vals[k]) <= p.len / 2 + 2) { dips[k].x = hh.x - vals[k]; dips[k].v = Math.min(260, hh.v * 60); } }); sfx.boing(); }
      else if (hh.v > 1.2) tone([[hh.mat === "grass" ? 140 : 260, .07, 90]], "sine", Math.min(.25, .06 + hh.v * .03));
    }

    function frame() {
      if (screenToken !== tok) return stop();
      const now = performance.now(), el = Math.min(0.05, (now - last) / 1000); last = now; t += el;
      if (run && !done) {
        acc += el * (slow ? 0.3 : 1); const n = Math.floor(acc * HZ); acc -= n / HZ;
        for (let k = 0; k < n && !w.res; k++) step(w, 1 / HZ);
        w.hits.forEach(onHit); w.hits.length = 0;
        if (!trail.length || t - trail[trail.length - 1][2] > (slow ? 0.2 : 0.07)) { trail.push([w.b.x, w.b.y, t]); if (trail.length > 60) trail.shift(); }
        if (w.res === "win") win(); else if (w.res === "fail") fail();
      }
      sq *= Math.exp(-el * 14);
      dips.forEach((d) => { d.v += (-d.a * 420 - d.v * 9) * el; d.a += d.v * el; });
      for (let k = dust.length - 1; k >= 0; k--) { const d = dust[k]; d.l -= el * 1.8; d.vy += 300 * el; d.x += d.vx * el; d.y += d.vy * el; if (d.l <= 0) dust.splice(k, 1); }
      // partikel angin mengikuti medan angin yang sama dengan simulasi
      w.fans.forEach((f) => { for (let k = 0; k < 2; k++) if (wind.length < 150) { const o = (Math.random() - 0.5) * 60; wind.push({ x: f.x + f.dx * 8 - f.dy * o, y: f.y + f.dy * 8 + f.dx * o, l: 1 }); } });
      for (let k = wind.length - 1; k >= 0; k--) { const p = wind[k], [ux, uy] = windAt(w, p.x, p.y), u = Math.hypot(ux, uy); p.px = p.x; p.py = p.y; p.x += ux * S * el; p.y += uy * S * el; p.u = u; p.l -= el * 0.9; if (p.l <= 0 || u < 1.2 || p.y > FLOOR) wind.splice(k, 1); }
      draw();
      raf = requestAnimationFrame(frame);
    }
    function stop() { cancelAnimationFrame(raf); }

    /* ---------- gambar ---------- */
    const sh = (b, oy) => { c.shadowColor = "#00000044"; c.shadowBlur = b; c.shadowOffsetX = 0; c.shadowOffsetY = oy * 2; };
    function draw() {
      c.setTransform(2, 0, 0, 2, 0, 0); c.drawImage(bg, 0, 0, W, H);
      // awan bergerak pelan
      c.fillStyle = "#ffffffd8"; [[60, 60, 1], [330, 110, 0.7], [560, 40, 0.85]].forEach(([x, y, s], k) => { const xx = ((x + t * (6 + k * 3)) % (W + 200)) - 100; c.beginPath(); c.ellipse(xx, y, 46 * s, 16 * s, 0, 0, TAU); c.ellipse(xx - 26 * s, y + 6 * s, 30 * s, 13 * s, 0, 0, TAU); c.ellipse(xx + 28 * s, y + 5 * s, 34 * s, 14 * s, 0, 0, TAU); c.ellipse(xx + 4 * s, y - 12 * s, 26 * s, 15 * s, 0, 0, TAU); c.fill(); });
      // angin
      c.lineCap = "round"; c.lineWidth = 2.2; wind.forEach((p) => { if (p.px == null) return; const k = Math.min(1, p.u / 8) * Math.min(1, p.l * 3); c.strokeStyle = `rgba(255,255,255,${0.75 * k})`; const dx = p.x - p.px, dy = p.y - p.py; c.beginPath(); c.moveTo(p.x - dx * 2.6, p.y - dy * 2.6); c.lineTo(p.x, p.y); c.stroke(); });
      // petunjuk
      if (hint && !done) { c.save(); c.globalAlpha = 0.55 + Math.sin(t * 5) * 0.2; c.strokeStyle = "#FFB020"; L.pieces.forEach((p) => { if (p.fix || p.sol == null) return; if (p.k === "fan") { const f = fanPose(p, p.sol); c.lineWidth = 6; c.setLineDash([10, 8]); c.beginPath(); c.arc(f.x - f.dx * 18, f.y - f.dy * 18, 38, 0, TAU); c.stroke(); c.setLineDash([]); } else pieceSegs(p, p.sol).forEach((sg) => { c.lineWidth = 14; c.beginPath(); c.moveTo(sg.s[0], sg.s[1]); c.lineTo(sg.s[2], sg.s[3]); c.stroke(); }); }); c.restore(); }
      // bayangan benda di tanah
      const b = w.b, hgt = Math.max(0, FLOOR - b.y - b.r), ss = 1 / (1 + hgt / 160); c.fillStyle = `rgba(0,0,0,${0.28 * ss})`; c.beginPath(); c.ellipse(b.x, FLOOR + 3, b.r * (0.6 + ss * 0.6), 4 * (0.5 + ss * 0.5), 0, 0, TAU); c.fill();
      L.pieces.forEach((p, k) => (p.k === "plank" ? drawPlank(p, vals[k], k) : p.k === "tramp" ? drawTramp(p, vals[k], k) : drawFan(p, vals[k], k)));
      drawGoal();
      // jejak (seperti foto stroboskop)
      trail.forEach(([x, y], k) => { c.fillStyle = `rgba(255,255,255,${0.12 + (0.5 * k) / trail.length})`; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); });
      drawBall(b);
      dust.forEach((d) => { c.globalAlpha = Math.max(0, d.l) * 0.8; c.fillStyle = d.col; c.beginPath(); c.arc(d.x, d.y, d.r * (1.6 - d.l * 0.6), 0, TAU); c.fill(); }); c.globalAlpha = 1;
      if (!run && !done) { c.fillStyle = NAVY; c.font = "800 15px Nunito, sans-serif"; c.textAlign = "center"; c.fillText(b.t === "balon" ? "⬆" : "⬇", b.x, b.y + (b.t === "balon" ? -b.r - 12 : b.r + 22) + Math.sin(t * 5) * 3); }
      // panel ukur
      const k0 = BALL[b.t], v = run ? Math.hypot(b.vx, b.vy) / S : 0;
      c.fillStyle = "#ffffffd9"; c.beginPath(); c.roundRect(52, 8, 236, 44, 12); c.fill(); c.strokeStyle = "#2B3A6733"; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = NAVY; c.textAlign = "left"; c.font = "800 13px Nunito, sans-serif"; c.fillText(`${k0.nm} · ${k0.m >= 0.1 ? idn(k0.m * 1000, 0) : idn(k0.m * 1000, 0)} gram`, 62, 25);
      c.font = "700 12px Nunito, sans-serif"; c.fillStyle = "#44548a"; c.fillText(`Kecepatan ${idn(v)} m/s   Tinggi ${idn(hgt / S, 2)} m`, 62, 43);
      if (slow) { c.fillStyle = "#2B3A67cc"; c.font = "800 12px Nunito, sans-serif"; c.textAlign = "right"; c.fillText("🐢 gerak lambat", W - 12, 22); }
    }
    function grip(x, y, k) { const pu = 1 + Math.sin(t * 4 + k) * 0.12; c.save(); sh(6, 1); c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 12 * pu, 0, TAU); c.fill(); c.restore(); c.strokeStyle = NAVY; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 12 * pu, 0, TAU); c.stroke(); c.fillStyle = "#FF8A3D"; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }
    function arrows(x, y, vert) { c.save(); c.translate(x, y); if (vert) c.rotate(Math.PI / 2); const o = Math.sin(t * 4) * 3; c.fillStyle = "#fff"; c.strokeStyle = NAVY; c.lineWidth = 2.5; c.lineJoin = "round"; [[-1, -14 - o], [1, 14 + o]].forEach(([d, xx]) => { c.beginPath(); c.moveTo(xx + d * 10, 0); c.lineTo(xx, -8); c.lineTo(xx, 8); c.closePath(); c.fill(); c.stroke(); }); c.restore(); }
    function bolt(x, y, r) { const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); g.addColorStop(0, "#F4F4F4"); g.addColorStop(1, "#7C8088"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = "#0006"; c.lineWidth = 1; c.stroke(); c.strokeStyle = "#555"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x + r * 0.5, y); c.stroke(); }
    function drawPlank(p, v, k) {
      const s = pieceSegs(p, v)[0].s, act = drag === k;
      c.fillStyle = "#8D9199"; c.beginPath(); c.roundRect(p.x - 5, p.y - 4, 10, 30, 3); c.fill(); // braket
      c.save(); sh(10, 3); beam(c, s, 7, act ? "#FFD98A" : p.fix ? "#C79057" : "#F0C27E", act ? "#D9973B" : p.fix ? "#8A5A30" : "#B9803F", "#7A4E2B55"); c.restore();
      bolt(p.x, p.y, 6);
      if (!p.fix && !run) { grip(s[0], s[1], k); grip(s[2], s[3], k + 1); }
    }
    function drawTramp(p, v, k) {
      const x0 = v - p.len / 2, x1 = v + p.len / 2, y = p.y, d = dips[k], dip = Math.max(-10, Math.min(22, d.a));
      c.lineCap = "round"; c.strokeStyle = "#5B616D"; c.lineWidth = 6; c.beginPath(); c.moveTo(x0 + 6, y + 2); c.lineTo(x0 - 2, FLOOR); c.moveTo(x1 - 6, y + 2); c.lineTo(x1 + 2, FLOOR); c.stroke();
      c.strokeStyle = "#B9BEC8"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + 5, y + 2); c.lineTo(x0 - 3, FLOOR); c.moveTo(x1 - 7, y + 2); c.lineTo(x1 + 1, FLOOR); c.stroke();
      c.save(); sh(8, 3); c.strokeStyle = "#3A4150"; c.lineWidth = 11; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.restore();
      // pegas dan matras lentur
      c.strokeStyle = "#D9DDE5"; c.lineWidth = 1.6; [[x0 + 3, 1], [x1 - 3, -1]].forEach(([sx, dr]) => { c.beginPath(); c.moveTo(sx, y); for (let q = 1; q <= 6; q++) c.lineTo(sx + dr * q * 2.6, y + (q % 2 ? -3 : 3)); c.stroke(); });
      const mx = v + d.x; c.strokeStyle = drag === k ? "#2E6FE0" : "#1F4FB3"; c.lineWidth = 7; c.beginPath(); c.moveTo(x0 + 18, y); c.quadraticCurveTo(mx, y + dip * 2, x1 - 18, y); c.stroke();
      c.strokeStyle = "#7FB2FF"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + 20, y - 2); c.quadraticCurveTo(mx, y + dip * 2 - 2, x1 - 20, y - 2); c.stroke();
      if (!run && !p.fix) arrows(v, y - 26, false);
    }
    function drawFan(p, v, k) {
      const f = fanPose(p, v), a = Math.atan2(f.dy, f.dx), act = drag === k;
      // rel
      c.strokeStyle = "#5B616D99"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); if (p.vert) { c.moveTo(f.x - f.dx * 34, p.ax[0] - 30); c.lineTo(f.x - f.dx * 34, p.ax[1] + 30); } else { c.moveTo(p.ax[0] - 30, FLOOR - 2); c.lineTo(p.ax[1] + 30, FLOOR - 2); } c.stroke();
      c.save(); c.translate(f.x, f.y); c.rotate(a);
      c.save(); sh(10, 3); let g = c.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, act ? "#8EA4C8" : "#7C8798"); g.addColorStop(0.5, "#EEF2F7"); g.addColorStop(1, "#4D5665"); c.fillStyle = g; c.beginPath(); c.roundRect(-34, -40, 34, 80, 10); c.fill(); c.restore();
      c.fillStyle = "#1E2430"; c.beginPath(); c.roundRect(-9, -36, 9, 72, 4); c.fill();
      // baling-baling (dilihat dari samping, berputar)
      for (let q = 0; q < 3; q++) { const ph = Math.sin(t * 38 + (q * TAU) / 3); c.fillStyle = `rgba(210,225,245,${0.35 + 0.3 * Math.abs(ph)})`; c.beginPath(); c.ellipse(-5, ph * 17, 3, 16 * Math.abs(Math.cos(t * 38 + (q * TAU) / 3)) + 3, 0, 0, TAU); c.fill(); }
      c.strokeStyle = "#C9D2DE"; c.lineWidth = 1.4; for (let yy = -32; yy <= 32; yy += 8) { c.beginPath(); c.moveTo(-1, yy); c.lineTo(-9, yy); c.stroke(); }
      c.strokeStyle = "#9AA5B4"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -37); c.lineTo(0, 37); c.stroke();
      c.fillStyle = "#3DBE8B"; c.beginPath(); c.arc(-24, -28, 3.5, 0, TAU); c.fill();
      c.restore();
      if (!run) arrows(f.x - f.dx * 17, f.y - f.dy * 17, p.vert);
    }
    function drawGoal() {
      const gl = L.goal;
      if (gl.star) { c.save(); c.translate(gl.x, gl.y); const gg = c.createRadialGradient(0, 0, 4, 0, 0, 62); gg.addColorStop(0, "#FFF6B0cc"); gg.addColorStop(1, "#FFF6B000"); c.fillStyle = gg; c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fill();
        c.rotate(Math.sin(t * 2) * 0.15); const sc = 1 + Math.sin(t * 4) * 0.06; c.scale(sc, sc); sh(10, 2); const g = c.createLinearGradient(0, -34, 0, 34); g.addColorStop(0, "#FFF2A0"); g.addColorStop(0.5, "#FFC93C"); g.addColorStop(1, "#F29A1F"); c.fillStyle = g; c.strokeStyle = "#B86A00"; c.lineWidth = 2.5; c.lineJoin = "round"; c.beginPath(); for (let q = 0; q < 10; q++) { const a = (q * Math.PI) / 5 - Math.PI / 2, r2 = q % 2 ? 15 : 34; c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); } c.closePath(); c.fill(); c.shadowColor = "transparent"; c.stroke(); c.fillStyle = "#ffffffaa"; c.beginPath(); c.ellipse(-8, -8, 5, 9, -0.6, 0, TAU); c.fill(); c.restore(); return; }
      const top = gl.y, bot = gl.y + 72;
      if (bot < FLOOR - 4) { c.fillStyle = "#7A4E2B"; c.fillRect(gl.x - 5, bot, 10, FLOOR - bot); c.fillStyle = "#ffffff33"; c.fillRect(gl.x - 5, bot, 3, FLOOR - bot); }
      if (kiko.complete && kiko.naturalWidth) { const kh = 84, kw = (kiko.naturalWidth / kiko.naturalHeight) * kh, side = gl.x > W - 150 ? -1 : 1, jump = done ? -Math.abs(Math.sin((t - winT) * 7)) * 22 * Math.exp(-(t - winT) * 0.8) : Math.sin(t * 2.2) * 1.5; c.save(); sh(6, 3); c.drawImage(kiko, gl.x + side * (GW + 14) - (side < 0 ? kw : 0), Math.min(gl.y + 70, FLOOR) - kh + 4 + jump, kw, kh); c.restore(); }
      c.save(); sh(10, 4); const g = c.createLinearGradient(gl.x - GW, 0, gl.x + GW, 0); g.addColorStop(0, "#E9B979"); g.addColorStop(0.5, "#D79A52"); g.addColorStop(1, "#A66B2E"); c.fillStyle = g; c.beginPath(); c.moveTo(gl.x - GW - 12, top); c.lineTo(gl.x - GW - 2, bot); c.lineTo(gl.x + GW + 2, bot); c.lineTo(gl.x + GW + 12, top); c.closePath(); c.fill(); c.restore();
      c.save(); c.beginPath(); c.moveTo(gl.x - GW - 12, top); c.lineTo(gl.x - GW - 2, bot); c.lineTo(gl.x + GW + 2, bot); c.lineTo(gl.x + GW + 12, top); c.closePath(); c.clip();
      c.strokeStyle = "#8A5626aa"; c.lineWidth = 1.5; for (let yy = top + 12; yy < bot; yy += 9) { c.beginPath(); for (let xx = gl.x - GW - 14; xx <= gl.x + GW + 14; xx += 12) { c.moveTo(xx, yy); c.quadraticCurveTo(xx + 6, yy + (((xx + yy) | 0) % 2 ? 4 : -4), xx + 12, yy); } c.stroke(); }
      c.strokeStyle = "#8A562655"; for (let xx = gl.x - GW; xx <= gl.x + GW; xx += 14) { c.beginPath(); c.moveTo(xx, top); c.lineTo(xx + (xx - gl.x) * -0.1, bot); c.stroke(); }
      c.fillStyle = "#3A220E66"; c.beginPath(); c.moveTo(gl.x - GW - 2, top + 6); c.lineTo(gl.x - GW + 5, bot - 10); c.lineTo(gl.x + GW - 5, bot - 10); c.lineTo(gl.x + GW + 2, top + 6); c.closePath(); c.fill(); c.restore();
      const rg = c.createLinearGradient(0, top - 5, 0, top + 6); rg.addColorStop(0, "#F3CD93"); rg.addColorStop(1, "#B67A38"); c.fillStyle = rg; c.beginPath(); c.roundRect(gl.x - GW - 15, top - 5, 2 * GW + 30, 11, 5); c.fill(); c.strokeStyle = "#0004"; c.lineWidth = 1; c.stroke();
    }
    function drawBall(b) {
      c.save(); c.translate(b.x, b.y);
      if (sq > 0.01) { c.rotate(sqa); c.scale(1 - sq, 1 + sq * 0.7); c.rotate(-sqa); }
      const r = b.r, shade = () => { const g = c.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.05, 0, 0, r * 1.05); g.addColorStop(0, "#ffffffb0"); g.addColorStop(0.25, "#ffffff22"); g.addColorStop(0.7, "#00000000"); g.addColorStop(1, "#00000070"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); };
      if (b.t === "balon") {
        const sway = Math.max(-0.5, Math.min(0.5, -b.vx / 300)) + Math.sin(t * 2) * 0.05;
        c.strokeStyle = "#ffffffcc"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, r + 6); c.bezierCurveTo(10 * Math.sin(t * 3) + sway * 30, r + 20, -8 + sway * 40, r + 34, sway * 60, r + 50); c.stroke();
        c.rotate(sway * 0.4); sh(8, 2); let g = c.createRadialGradient(-r * 0.35, -r * 0.45, 2, 0, 0, r * 1.25); g.addColorStop(0, "#FF9DB0"); g.addColorStop(0.35, "#F2436B"); g.addColorStop(1, "#A8173B"); c.fillStyle = g; c.beginPath(); c.ellipse(0, -1, r - 1, r + 3, 0, 0, TAU); c.fill(); c.shadowColor = "transparent";
        c.fillStyle = "#A8173B"; c.beginPath(); c.moveTo(-4, r + 7); c.lineTo(4, r + 7); c.lineTo(0, r + 1); c.fill();
        c.fillStyle = "#ffffffcc"; c.beginPath(); c.ellipse(-r * 0.38, -r * 0.45, r * 0.14, r * 0.3, -0.5, 0, TAU); c.fill(); c.restore(); return;
      }
      c.save(); sh(6, 2); c.fillStyle = b.t === "apel" ? "#C8222C" : b.t === "bola" ? "#1E5FD0" : "#fff"; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
      c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.rotate(b.ang);
      if (b.t === "apel") { let g = c.createRadialGradient(-r * 0.3, -r * 0.2, 1, 0, 0, r * 1.1); g.addColorStop(0, "#FF5A4D"); g.addColorStop(0.7, "#D4222E"); g.addColorStop(1, "#8E0F1C"); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); g = c.createRadialGradient(r * 0.45, r * 0.3, 0, r * 0.45, r * 0.3, r * 0.8); g.addColorStop(0, "#FFD76Acc"); g.addColorStop(1, "#FFD76A00"); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.fillStyle = "#5E1A12aa"; c.beginPath(); c.ellipse(0, -r * 0.86, r * 0.35, r * 0.16, 0, 0, TAU); c.fill(); }
      else if (b.t === "bola") { let g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, "#2D7BFF"); g.addColorStop(1, "#1747B0"); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.strokeStyle = "#FFD23F"; c.lineWidth = r * 0.34; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, r * 0.5, r, 0); c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(-r, -r * 0.28); c.quadraticCurveTo(0, r * 0.2, r, -r * 0.28); c.stroke(); c.beginPath(); c.moveTo(-r, r * 0.3); c.quadraticCurveTo(0, r * 0.82, r, r * 0.3); c.stroke(); }
      else { const cols = ["#F0453F", "#fff", "#2D8CF0", "#fff", "#FFC933", "#fff"]; cols.forEach((col, q) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r + 1, (q * TAU) / 6, ((q + 1) * TAU) / 6); c.fill(); }); c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, r * 0.2, 0, TAU); c.fill(); }
      c.restore(); shade();
      if (b.t === "apel") { c.rotate(b.ang); c.strokeStyle = "#5A3A1A"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -r + 3); c.quadraticCurveTo(2, -r - 4, 5, -r - 8); c.stroke(); const g = c.createLinearGradient(4, -r - 10, 18, -r - 2); g.addColorStop(0, "#7AD67F"); g.addColorStop(1, "#2E8B4A"); c.fillStyle = g; c.beginPath(); c.moveTo(4, -r - 5); c.quadraticCurveTo(12, -r - 14, 20, -r - 6); c.quadraticCurveTo(11, -r - 1, 4, -r - 5); c.fill(); }
      c.restore();
    }
    raf = requestAnimationFrame(frame);
  }
  root.screenFisika = screenFisika;

  const css = document.createElement("style");
  css.textContent = `
.fzgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;width:min(640px,94vw);margin:6px 0 24px;flex:none}
.fztile{position:relative;background:#fff;border:4px solid var(--navy);border-radius:24px;box-shadow:0 6px 0 var(--navy);padding:14px 4px 8px;display:flex;flex-direction:column;align-items:center;gap:1px;font:inherit;color:var(--navy);cursor:pointer;animation:pop .4s both}
.fztile:active{transform:translateY(4px);box-shadow:0 2px 0 var(--navy)}
.fztile .fzi{font-size:40px;line-height:1.1}.fztile b{font:800 15px Baloo;line-height:1.1;text-align:center}.fztile small{font-size:11px;color:#5a6a95;text-align:center}
.fztile .fzn{position:absolute;top:-10px;right:8px;background:var(--pur);color:#fff;font:800 13px Nunito;min-width:26px;padding:1px 6px;border-radius:10px;border:2px solid var(--navy)}
.fztile .fr{position:absolute;top:-10px;left:8px;background:#FFD166;color:#2B3A67;font:800 11px Nunito;padding:2px 7px;border-radius:10px;border:2px solid var(--navy)}
.fztile .fzs{color:#FFB020;font-size:16px;letter-spacing:1px}.fztile .fzs i{color:#d9deea;font-style:normal}
.fztile.lk,.fztile.wt{background:#f1f3f8}.fztile.wt .fzi{filter:grayscale(1);opacity:.55}
.fztot{background:#fff;border:3px solid var(--navy);border-radius:16px;padding:4px 10px;font:800 15px Baloo;box-shadow:0 3px 0 var(--navy)}
.fzstage{justify-content:flex-start;gap:8px;padding:4px 8px 16px;overflow:auto}
.fzwrap{position:relative;width:min(900px,98vw,calc((100vh - 250px)*1.6));flex:none}
.fzcv{width:100%;aspect-ratio:8/5;height:auto;display:block;border:4px solid var(--navy);border-radius:22px;box-shadow:0 6px 0 var(--navy);touch-action:none;background:#BFE6FB}
.fztip{text-align:center;margin:2px 8px;max-width:640px;background:#fff;border:3px solid var(--navy);border-radius:16px;padding:8px 12px}
.fzgo{flex:none;animation:none}
.fzslow.on{background:#FFD166}
.fzwin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:#ffffffd9;border-radius:22px;animation:pop .4s both;text-align:center;padding:8px}
.fzwin b{font:800 26px Baloo}.fzwin small{color:#5a6a95}
.fzwst{font-size:44px;color:#FFB020;letter-spacing:4px;line-height:1}.fzwst i{color:#d9deea;font-style:normal}
@media (max-width:480px){.fzgrid{grid-template-columns:repeat(2,1fr)}}
@media (orientation:landscape) and (max-height:520px){.fzwrap{width:min(98vw,calc((100vh - 150px)*1.6))}.fztip{display:none}}
`;
  document.head.append(css);

})(typeof window !== "undefined" ? window : globalThis);
