/* Pulau Proyek: mainan alat berat (sandbox). Dipakai oleh index.html (h, mount, say, sfx, tone, IMG, owned, parentGate, screenBuy, screenHome, showKiko, PROMO). */
(function () {
  const AB = [
    { id: "eks", nm: "Ekskavator", col: "#FFC94A", free: true, tip: "Gerakkan lengan dan sendok untuk memindahkan pasir ke truk." },
    { id: "truk", nm: "Truk Jungkit", col: "#FF8A3D", free: true, tip: "Bak sudah berisi pasir. Ikuti panah kuning ke lingkaran oranye, lalu tekan Bak naik. Kosong? Isi di corong pasir." },
    { id: "crane", nm: "Crane", col: "#FFC94A", tip: "Geser kait, turunkan, lalu ambil balok berat dan susun." },
    { id: "bul", nm: "Buldoser", col: "#FFC94A", tip: "Turunkan pisau, lalu dorong pasir dan batu." },
    { id: "stoom", nm: "Mesin Gilas", col: "#3DBE8B", tip: "Jalan maju mundur sampai jalannya halus." },
    { id: "molen", nm: "Truk Molen", col: "#7EC8F2", tip: "Putar drum, lalu tuang semen ke cetakan." },
  ];
  const isOpen = (v) => v.free || owned().length > 0;
  const W = 800, H = 500, G = 420;
  const NAVY = "#2B3A67";

  /* ---------- suara mesin ---------- */
  let eng = null;
  function engine(on, pitch = 1) {
    if (!ST.settings.sound) on = false;
    try {
      if (on && !eng) {
        AC = AC || new (window.AudioContext || window.webkitAudioContext)();
        const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
        o.type = "sawtooth"; o2.type = "square"; f.type = "lowpass"; f.frequency.value = 380; g.gain.value = 0.0001;
        o.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination); o.start(); o2.start();
        eng = { o, o2, g };
      }
      if (eng) {
        const t = AC.currentTime;
        eng.o.frequency.setTargetAtTime(on ? 55 * pitch : 40, t, .1); eng.o2.frequency.setTargetAtTime(on ? 28 * pitch : 20, t, .1);
        eng.g.gain.setTargetAtTime(on ? .07 : 0.0001, t, .12);
      }
    } catch (e) {}
  }
  function engineOff() { if (eng) { try { eng.o.stop(); eng.o2.stop(); } catch (e) {} eng = null; } }
  const horn = () => tone([[440, .18], [440, .25]], "square", .12);

  /* ---------- fisika butiran ---------- */
  function grains(n, x0, x1, yTop, r = 7, cols = ["#E9B86A", "#D9A352", "#F2C77E"]) {
    const a = [];
    for (let i = 0; i < n; i++) a.push({ x: x0 + Math.random() * (x1 - x0), y: yTop - Math.random() * 160, vx: 0, vy: 0, r: r * (0.85 + Math.random() * .3), c: cols[i % cols.length] });
    return a;
  }
  function segPush(p, s) {
    const dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy || 1;
    let t = ((p.x - s[0]) * dx + (p.y - s[1]) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const cx = s[0] + dx * t, cy = s[1] + dy * t, ex = p.x - cx, ey = p.y - cy, d = Math.hypot(ex, ey), m = p.r + (s[4] || 4);
    if (d < m && d > 1e-4) {
      const nx = ex / d, ny = ey / d; p.x = cx + nx * m; p.y = cy + ny * m;
      const vn = p.vx * nx + p.vy * ny; if (vn < 0) { p.vx -= vn * nx * 1.2; p.vy -= vn * ny * 1.2; }
      p.vx *= .92; p.vy *= .92;
    }
  }
  function stepGrains(ps, segs, ground) {
    for (let k = 0; k < 3; k++) {
      for (const p of ps) { p.vy += .18; p.x += p.vx / 3; p.y += p.vy / 3; }
      for (let i = 0; i < ps.length; i++) {
        const a = ps[i];
        for (let j = i + 1; j < ps.length; j++) {
          const b = ps[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r;
          if (dx > m || dx < -m || dy > m || dy < -m) continue;
          const d = Math.hypot(dx, dy);
          if (d < m && d > 1e-4) { const o = (m - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { a.vx += rv * nx * .5; a.vy += rv * ny * .5; b.vx -= rv * nx * .5; b.vy -= rv * ny * .5; } }
        }
        for (const s of segs) segPush(a, s);
        const gy = ground(a.x);
        if (a.y > gy - a.r) { a.y = gy - a.r; if (a.vy > 0) a.vy = 0; a.vx *= .8; }
        if (a.x < a.r) { a.x = a.r; a.vx = Math.abs(a.vx) * .3; } if (a.x > W - a.r) { a.x = W - a.r; a.vx = -Math.abs(a.vx) * .3; }
      }
    }
  }
  const drawGrains = (c, ps) => { for (const p of ps) { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } };

  /* ---------- gambar dasar ---------- */
  function rr(c, x, y, w, h, r, fill, line = 4) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = NAVY; c.stroke(); } }
  function circ(c, x, y, r, fill, line = 4) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = NAVY; c.stroke(); } }
  function bg(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#9FD8F7"); g.addColorStop(1, "#E3F4FD"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "#fff"; for (const [x, y, s] of [[120, 70, 1], [520, 50, .8], [690, 110, .6]]) { const xx = (x + t * 8 * s) % (W + 200) - 100; c.beginPath(); c.arc(xx, y, 26 * s, 0, 7); c.arc(xx + 30 * s, y - 12 * s, 32 * s, 0, 7); c.arc(xx + 62 * s, y, 24 * s, 0, 7); c.fill(); }
    c.fillStyle = "#B9E3A6"; c.beginPath(); c.moveTo(0, 330); c.bezierCurveTo(200, 270, 420, 350, 800, 290); c.lineTo(800, G); c.lineTo(0, G); c.fill();
    // kerucut lalu lintas
    for (const x of [30, 770]) { c.fillStyle = "#FF8A3D"; c.beginPath(); c.moveTo(x - 12, G); c.lineTo(x, G - 34); c.lineTo(x + 12, G); c.fill(); c.fillStyle = "#fff"; c.fillRect(x - 7, G - 20, 14, 5); }
  }
  function groundDraw(c, col = "#C99A5B") { c.fillStyle = col; c.fillRect(0, G, W, H - G); c.fillStyle = "rgba(0,0,0,.08)"; for (let x = 10; x < W; x += 46) c.fillRect(x, G + 18 + (x % 3) * 9, 18, 5); c.strokeStyle = NAVY; c.lineWidth = 4; c.beginPath(); c.moveTo(0, G); c.lineTo(W, G); c.stroke(); }
  function wheel(c, x, y, r, rot) { circ(c, x, y, r, "#3A3F55"); circ(c, x, y, r * .5, "#C9CED9", 3); c.save(); c.translate(x, y); c.rotate(rot); c.strokeStyle = NAVY; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * .45, 0); c.stroke(); } c.restore(); }
  function tracks(c, x, y, w, rot) { rr(c, x, y - 16, w, 32, 16, "#3A3F55"); for (let i = 0; i < 4; i++) circ(c, x + 16 + i * (w - 32) / 3, y, 10, "#C9CED9", 3); c.fillStyle = "#555B73"; const n = Math.floor(w / 14); for (let i = 0; i < n; i++) { const xx = x + ((i * 14 + rot * 10) % w + w) % w; c.fillRect(xx, y - 17, 6, 4); c.fillRect(xx, y + 13, 6, 4); } }
  function cab(c, x, y, w, h, col) { rr(c, x, y, w, h, 12, col); rr(c, x + 8, y + 8, w - 16, h * .45, 8, "#BFE6FB", 3); c.fillStyle = "#fff8"; c.fillRect(x + 12, y + 12, 8, h * .3); }
  function lamp(c, x, y) { circ(c, x, y, 8, "#FFF6C8", 3); }
  function label(c, s, x, y) { c.font = "800 22px Baloo, sans-serif"; c.textAlign = "center"; c.lineWidth = 6; c.strokeStyle = "#fff"; c.strokeText(s, x, y); c.fillStyle = NAVY; c.fillText(s, x, y); }

  /* ---------- tiap alat ---------- */
  const SIM = {
    eks: {
      ctr: [["⬆️", "Lengan naik", "a1-"], ["⬇️", "Lengan turun", "a1+"], ["⬅️", "Tarik", "a2-"], ["➡️", "Julurkan", "a2+"], ["🥄", "Sendok ambil", "a3+"], ["🫗", "Sendok buang", "a3-"]],
      init() { return { a1: -0.7, a2: 1.5, a3: 0.6, ps: grains(100, 290, 420, 400), t: 0 }; },
      geo(s) {
        const bx = 175, by = 318, L1 = 180, L2 = 130;
        const ex = bx + Math.cos(s.a1) * L1, ey = by + Math.sin(s.a1) * L1;
        const a = s.a1 + s.a2, sx = ex + Math.cos(a) * L2, sy = ey + Math.sin(a) * L2;
        const b = a + s.a3, ux = Math.cos(b), uy = Math.sin(b), vx = -uy, vy = ux;
        const p1 = [sx, sy], p2 = [sx + ux * 46, sy + uy * 46], p3 = [p2[0] + vx * 40, p2[1] + vy * 40], p4 = [sx + vx * 22, sy + vy * 22];
        return { bx, by, ex, ey, sx, sy, p1, p2, p3, p4 };
      },
      segs(s, g) { const T = [[480, 330, 480, 392, 5], [480, 392, 650, 392, 5], [650, 392, 650, 330, 5]]; return [[g.p1[0], g.p1[1], g.p2[0], g.p2[1], 5], [g.p2[0], g.p2[1], g.p3[0], g.p3[1], 5], ...T]; },
      step(s, inp) {
        const sp = .025;
        if (inp["a1-"]) s.a1 = Math.max(-1.25, s.a1 - sp); if (inp["a1+"]) s.a1 = Math.min(0.25, s.a1 + sp);
        if (inp["a2-"]) s.a2 = Math.min(2.4, s.a2 + sp); if (inp["a2+"]) s.a2 = Math.max(0.3, s.a2 - sp);
        if (inp["a3+"]) s.a3 = Math.min(2.2, s.a3 + sp * 1.3); if (inp["a3-"]) s.a3 = Math.max(-0.8, s.a3 - sp * 1.3);
        let g = this.geo(s);
        if (Math.max(g.p2[1], g.p3[1], g.p4[1]) > G + 2) { s.a1 = s.pa1 ?? s.a1; s.a2 = s.pa2 ?? s.a2; s.a3 = s.pa3 ?? s.a3; g = this.geo(s); }
        s.pa1 = s.a1; s.pa2 = s.a2; s.pa3 = s.a3;
        stepGrains(s.ps, this.segs(s, g), () => G);
        s.inTruck = s.ps.filter((p) => p.x > 480 && p.x < 650 && p.y < 392 && p.y > 280).length;
        return Object.values(inp).some(Boolean);
      },
      draw(c, s) {
        // truk diam di kanan
        wheel(c, 505, 405, 18, 0); wheel(c, 625, 405, 18, 0); rr(c, 476, 330, 178, 66, 6, "#FFE0C2"); cab(c, 660, 290, 80, 90, "#FF8A3D"); wheel(c, 710, 405, 18, 0);
        drawGrains(c, s.ps);
        c.save(); c.globalCompositeOperation = "destination-over"; c.restore();
        c.strokeStyle = NAVY; c.lineWidth = 5; c.beginPath(); c.moveTo(480, 330); c.lineTo(480, 392); c.lineTo(650, 392); c.lineTo(650, 330); c.stroke();
        const g = this.geo(s);
        tracks(c, 70, 395, 200, s.t);
        rr(c, 80, 300, 190, 70, 14, "#FFC94A"); cab(c, 95, 230, 80, 80, "#FFC94A"); lamp(c, 262, 322);
        // lengan
        c.lineCap = "round"; c.strokeStyle = NAVY; c.lineWidth = 26; c.beginPath(); c.moveTo(g.bx, g.by); c.lineTo(g.ex, g.ey); c.lineTo(g.sx, g.sy); c.stroke();
        c.strokeStyle = "#FFC94A"; c.lineWidth = 18; c.beginPath(); c.moveTo(g.bx, g.by); c.lineTo(g.ex, g.ey); c.lineTo(g.sx, g.sy); c.stroke();
        circ(c, g.bx, g.by, 9, "#C9CED9", 3); circ(c, g.ex, g.ey, 9, "#C9CED9", 3);
        c.fillStyle = "#8C93A8"; c.beginPath(); c.moveTo(...g.p1); c.lineTo(...g.p2); c.lineTo(...g.p3); c.lineTo(...g.p4); c.closePath(); c.fill(); c.lineWidth = 4; c.strokeStyle = NAVY; c.stroke();
        circ(c, g.sx, g.sy, 8, "#C9CED9", 3);
        label(c, "Pasir di truk: " + (s.inTruck || 0), 565, 300);
      },
    },
    truk: {
      ctr: [["◀️", "Mundur", "L"], ["▶️", "Maju", "R"], ["⬆️", "Bak naik", "U"], ["⬇️", "Bak turun", "D"]],
      init() { return { x: 170, tilt: 0, rot: 0, ps: grains(45, 125, 265, 330, 7).map((p) => ({ ...p, y: 300 - Math.random() * 90 })) }; },
      bed(s) { const px = s.x - 60, py = 352, a = -s.tilt; const pt = (dx, dy) => [px + Math.cos(a) * dx - Math.sin(a) * dy, py + Math.sin(a) * dx + Math.cos(a) * dy]; return { pt, a, px, py }; },
      step(s, inp) {
        let mv = 0; if (inp.L) mv = -2.2; if (inp.R) mv = 2.2;
        if (s.tilt > .05) mv *= .5;
        const nx = Math.max(-40, Math.min(560, s.x + mv)); const dx = nx - s.x; s.x = nx; s.rot += dx / 18;
        if (inp.U) s.tilt = Math.min(1.0, s.tilt + .015); if (inp.D) s.tilt = Math.max(0, s.tilt - .02);
        const b = this.bed(s), A = b.pt(0, 0), B = b.pt(170, 0), C = b.pt(170, -62), D = b.pt(0, -62);
        for (const p of s.ps) if (p.x > s.x - 70 && p.x < s.x + 120 && p.y < 360) p.x += dx;
        const segs = [[A[0], A[1], B[0], B[1], 5], [B[0], B[1], C[0], C[1], 5]]; if (s.tilt < .25) segs.push([A[0], A[1], D[0], D[1], 5]);
        stepGrains(s.ps, segs, () => G);
        return mv !== 0 || inp.U || inp.D;
      },
      draw(c, s) {
        const b = this.bed(s), A = b.pt(0, 0), B = b.pt(170, 0), C = b.pt(170, -62), D = b.pt(0, -62);
        wheel(c, s.x - 30, 400, 22, s.rot); wheel(c, s.x + 40, 400, 22, s.rot); wheel(c, s.x + 175, 400, 22, s.rot);
        rr(c, s.x - 70, 352, 290, 24, 8, "#555B73");
        cab(c, s.x + 120, 276, 96, 86, "#FF8A3D"); lamp(c, s.x + 210, 340);
        drawGrains(c, s.ps);
        c.fillStyle = "#FF8A3D55"; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.lineTo(...C); c.lineTo(...D); c.closePath(); c.fill();
        c.strokeStyle = NAVY; c.lineWidth = 5; c.beginPath(); if (s.tilt < .25) c.moveTo(...D); else c.moveTo(...A); c.lineTo(...A); c.lineTo(...B); c.lineTo(...C); c.stroke();
        const out = s.ps.filter((p) => p.y > 380 && (p.x < s.x - 75 || p.x > s.x + 230)).length;
        label(c, "Pasir tumpah: " + out, 400, 40);
      },
    },
    crane: {
      ctr: [["◀️", "Kiri", "L"], ["▶️", "Kanan", "R"], ["⬆️", "Tali naik", "U"], ["⬇️", "Tali turun", "D"], ["🪝", "Ambil / Lepas", "G"]],
      init() { return { tx: 400, len: 120, sw: 0, sv: 0, hold: -1, gp: false, bx: [{ x: 300, y: 0, w: 90, h: 44, c: "#F28AB2" }, { x: 470, y: 0, w: 70, h: 70, c: "#7EC8F2" }, { x: 600, y: 0, w: 150, h: 30, c: "#FF8A3D" }, { x: 660, y: 0, w: 56, h: 56, c: "#3DBE8B" }].map((b) => ({ ...b, y: G - b.h, vy: 0 })) }; },
      step(s, inp) {
        let mv = 0; if (inp.L) mv = -2.4; if (inp.R) mv = 2.4; s.tx = Math.max(200, Math.min(770, s.tx + mv));
        if (inp.U) s.len = Math.max(30, s.len - 2.4); if (inp.D) s.len = Math.min(330, s.len + 2.4);
        s.sv += -s.sw * .02 - mv * .002; s.sv *= .97; s.sw += s.sv;
        const hx = s.tx + Math.sin(s.sw) * s.len, hy = 92 + Math.cos(s.sw) * s.len; s.hx = hx; s.hy = hy;
        if (inp.G && !s.gp) {
          if (s.hold >= 0) { s.hold = -1; tone([[300, .1]], "square", .1); }
          else { const i = s.bx.findIndex((b) => hx > b.x - 10 && hx < b.x + b.w + 10 && hy + 18 > b.y - 16 && hy + 18 < b.y + 22); if (i >= 0) { s.hold = i; tone([[700, .08], [900, .08]], "square", .1); } }
        }
        s.gp = !!inp.G;
        s.bx.forEach((b, i) => {
          if (i === s.hold) { b.x = hx - b.w / 2; b.y = hy + 22; b.vy = 0; return; }
          b.vy += .4; let ny = b.y + b.vy, floor = G - b.h;
          for (const o of s.bx) if (o !== b && b.x + b.w > o.x + 4 && b.x < o.x + o.w - 4 && b.y + b.h <= o.y + 6) floor = Math.min(floor, o.y - b.h);
          if (ny >= floor) { ny = floor; b.vy = 0; } b.y = ny;
        });
        return mv !== 0 || inp.U || inp.D;
      },
      draw(c, s) {
        // menara
        c.strokeStyle = NAVY; c.lineWidth = 4; c.fillStyle = "#FFC94A";
        rr(c, 110, 90, 44, G - 90, 4, "#FFC94A"); for (let y = 100; y < G; y += 30) { c.beginPath(); c.moveTo(112, y); c.lineTo(152, y + 30); c.moveTo(152, y); c.lineTo(112, y + 30); c.stroke(); }
        rr(c, 40, 70, 740, 26, 6, "#FFC94A"); for (let x = 50; x < 770; x += 30) { c.beginPath(); c.moveTo(x, 72); c.lineTo(x + 30, 94); c.stroke(); }
        rr(c, 40, 60, 60, 36, 6, "#8C93A8"); cab(c, 140, 30, 60, 44, "#FFC94A");
        rr(c, s.tx - 18, 92, 36, 16, 4, "#555B73");
        c.lineWidth = 3; c.beginPath(); c.moveTo(s.tx, 104); c.lineTo(s.hx, s.hy); c.stroke();
        s.bx.forEach((b) => { rr(c, b.x, b.y, b.w, b.h, 6, b.c); c.fillStyle = "#fff7"; c.fillRect(b.x + 6, b.y + 6, b.w - 12, 5); });
        c.lineWidth = 6; c.strokeStyle = "#8C93A8"; c.beginPath(); c.arc(s.hx, s.hy + 14, 10, -0.3, Math.PI * 1.2); c.stroke(); circ(c, s.hx, s.hy, 6, "#FF8A3D", 3);
        label(c, s.hold >= 0 ? "Balok terangkat! Tekan 🪝 untuk lepas" : "Dekatkan kait ke balok, lalu tekan 🪝", 460, 140);
      },
    },
    bul: {
      ctr: [["◀️", "Mundur", "L"], ["▶️", "Maju", "R"], ["⬆️", "Pisau naik", "U"], ["⬇️", "Pisau turun", "D"]],
      init() { const ps = grains(70, 330, 760, 400); for (let i = 0; i < 10; i++) ps.push({ x: 360 + i * 40, y: 360, vx: 0, vy: 0, r: 15, c: "#9AA0B4" }); return { x: 60, bl: 0, rot: 0, ps }; },
      step(s, inp) {
        let mv = 0; if (inp.L) mv = -2; if (inp.R) mv = 2; s.x = Math.max(-30, Math.min(560, s.x + mv)); s.rot += mv / 16;
        if (inp.U) s.bl = Math.min(60, s.bl + 1.5); if (inp.D) s.bl = Math.max(0, s.bl - 1.5);
        const bx = s.x + 236, top = 330 - s.bl, bot = 412 - s.bl;
        stepGrains(s.ps, [[bx, top, bx + 10, bot, 7], [bx + 10, bot, bx + 30, bot - 6, 5]], () => G);
        return mv !== 0 || inp.U || inp.D;
      },
      draw(c, s) {
        drawGrains(c, s.ps);
        tracks(c, s.x, 395, 200, s.rot);
        rr(c, s.x + 10, 310, 180, 66, 14, "#FFC94A"); cab(c, s.x + 30, 236, 86, 84, "#FFC94A"); lamp(c, s.x + 182, 332);
        const bx = s.x + 236, top = 330 - s.bl, bot = 412 - s.bl;
        c.lineWidth = 10; c.strokeStyle = NAVY; c.beginPath(); c.moveTo(s.x + 180, 350); c.lineTo(bx, top + 40); c.stroke();
        c.fillStyle = "#8C93A8"; c.beginPath(); c.moveTo(bx, top); c.quadraticCurveTo(bx + 26, (top + bot) / 2, bx + 10, bot); c.lineTo(bx + 30, bot - 6); c.lineTo(bx + 16, top - 4); c.closePath(); c.fill(); c.lineWidth = 4; c.stroke();
        const pushed = s.ps.filter((p) => p.x > 700).length;
        label(c, "Didorong ke ujung: " + pushed, 400, 40);
      },
    },
    stoom: {
      ctr: [["◀️", "Mundur", "L"], ["▶️", "Maju", "R"], ["📯", "Klakson", "H"]],
      init() { const n = 80, h = []; for (let i = 0; i < n; i++) h.push(i < 6 ? 0 : 8 + Math.abs(Math.sin(i * 1.7)) * 22 + Math.random() * 8); return { x: 40, rot: 0, h, hp: false }; },
      road(s, x) { const i = Math.max(0, Math.min(s.h.length - 1, Math.floor(x / 10))); return G - s.h[i]; },
      step(s, inp) {
        let mv = 0; if (inp.L) mv = -1.6; if (inp.R) mv = 1.6; s.x = Math.max(0, Math.min(640, s.x + mv)); s.rot += mv / 30;
        if (inp.H && !s.hp) horn(); s.hp = !!inp.H;
        if (mv) for (let x = s.x + 120; x < s.x + 200; x += 10) { const i = Math.floor(x / 10); if (s.h[i] !== undefined) s.h[i] = Math.max(0, s.h[i] - .6); }
        return mv !== 0;
      },
      draw(c, s) {
        // jalan
        for (let i = 0; i < s.h.length; i++) { const h = s.h[i], x = i * 10; c.fillStyle = h < 1 ? "#4A4F63" : "#8B6A43"; c.fillRect(x, G - h - 14, 10, h + 14); if (h < 1 && i % 4 < 2) { c.fillStyle = "#fff"; c.fillRect(x, G - 9, 10, 4); } }
        const flat = Math.round(s.h.filter((h) => h < 1).length / s.h.length * 100);
        const dy = this.road(s, s.x + 160) - G, ry = this.road(s, s.x + 20) - G;
        wheel(c, s.x + 20, 392 + ry, 30, s.rot);
        rr(c, s.x - 10, 300 + (dy + ry) / 2, 150, 60, 12, "#3DBE8B"); cab(c, s.x + 10, 230 + (dy + ry) / 2, 80, 80, "#3DBE8B");
        c.save(); c.translate(s.x + 160, 368 + dy); c.rotate(s.rot); rr(c, -45, -38, 90, 76, 30, "#C9CED9"); c.strokeStyle = "#8C93A8"; c.lineWidth = 4; for (let i = -30; i <= 30; i += 15) { c.beginPath(); c.moveTo(i, -36); c.lineTo(i, 36); c.stroke(); } c.restore();
        rr(c, s.x + 120, 300 + dy, 70, 18, 6, "#3DBE8B");
        label(c, "Jalan halus: " + flat + "%", 400, 40);
      },
    },
    molen: {
      ctr: [["◀️", "Mundur", "L"], ["▶️", "Maju", "R"], ["🔄", "Putar drum", "S"], ["💧", "Tuang semen", "P"]],
      init() { return { x: 330, rot: 0, dr: 0, spin: 0, ps: [], left: 120 }; },
      step(s, inp) {
        let mv = 0; if (inp.L) mv = -2; if (inp.R) mv = 2; s.x = Math.max(150, Math.min(470, s.x + mv)); s.rot += mv / 18;
        s.spin = inp.S ? Math.min(.25, s.spin + .01) : s.spin * .97; s.dr += s.spin;
        if (inp.P && s.left > 0 && Math.random() < .5) { s.left--; s.ps.push({ x: s.x + 6, y: 300, vx: -1.5 - Math.random(), vy: 0, r: 6, c: ["#A9AEBD", "#9399AA", "#B8BCC8"][s.left % 3] }); }
        const segs = [[30, 330, 30, 412, 5], [30, 412, 220, 412, 5], [220, 412, 220, 330, 5]];
        stepGrains(s.ps, segs, () => G);
        return mv !== 0 || inp.S;
      },
      draw(c, s) {
        rr(c, 26, 330, 198, 86, 4, "#E8DCC6"); c.fillStyle = "#E8DCC6";
        drawGrains(c, s.ps);
        c.strokeStyle = NAVY; c.lineWidth = 5; c.beginPath(); c.moveTo(30, 330); c.lineTo(30, 412); c.lineTo(220, 412); c.lineTo(220, 330); c.stroke();
        wheel(c, s.x + 40, 400, 22, s.rot); wheel(c, s.x + 120, 400, 22, s.rot); wheel(c, s.x + 250, 400, 22, s.rot);
        rr(c, s.x, 352, 300, 24, 8, "#555B73"); cab(c, s.x + 220, 276, 90, 86, "#7EC8F2"); lamp(c, s.x + 305, 340);
        c.save(); c.translate(s.x + 110, 300); c.rotate(-.18); c.beginPath(); c.ellipse(0, 0, 100, 56, 0, 0, 7); c.fillStyle = "#F4F6FA"; c.fill(); c.lineWidth = 4; c.strokeStyle = NAVY; c.stroke();
        c.save(); c.clip(); c.strokeStyle = "#FF8A3D"; c.lineWidth = 12; for (let i = -6; i < 6; i++) { const off = ((s.dr * 30) % 40) + i * 40; c.beginPath(); c.moveTo(off - 60, -60); c.lineTo(off + 20, 60); c.stroke(); } c.restore(); c.restore();
        c.strokeStyle = NAVY; c.lineWidth = 8; c.beginPath(); c.moveTo(s.x + 14, 290); c.lineTo(s.x - 14, 312); c.stroke();
        const inMold = s.ps.filter((p) => p.x > 30 && p.x < 220 && p.y > 320).length;
        label(c, "Semen di cetakan: " + inMold + " · sisa " + s.left, 400, 40);
        if (s.x > 230) label(c, "← Mundurkan truk ke cetakan", 400, 72);
      },
    },
  };

  const HUD = {
    eks: (s) => "Pasir di truk: " + (s.inTruck || 0),
    truk: (s) => "Pasir tumpah: " + s.ps.filter((p) => p.y > 380 && (p.x < s.x - 75 || p.x > s.x + 230)).length,
    crane: (s) => (s.hold >= 0 ? "Balok terangkat! Tekan 🪝 untuk lepas" : "Dekatkan kait ke balok, lalu tekan 🪝"),
    bul: (s) => "Didorong ke ujung: " + s.ps.filter((p) => p.x > 700).length,
    stoom: (s) => "Jalan halus: " + Math.round(s.h.filter((h) => h < 1).length / s.h.length * 100) + "%",
    molen: (s) => "Semen di cetakan: " + s.ps.filter((p) => p.x > 30 && p.x < 220 && p.y > 320).length + " · sisa " + s.left + (s.x > 230 ? " · ← mundur" : ""),
  };

  const ACT = {
    eks: [["↗️", "Julurkan", "a2+"], ["↙️", "Tarik", "a2-"], ["🥄", "Ambil", "a3+"], ["🫗", "Buang", "a3-"]],
    truk: [["⬆️", "Bak naik", "U"], ["⬇️", "Bak turun", "D"]],
    bul: [["⬆️", "Pisau naik", "U"], ["⬇️", "Pisau turun", "D"]],
    stoom: [["📯", "Klakson", "H"]],
    molen: [["🔄", "Putar drum", "S"], ["💧", "Tuang semen", "P"]],
    crane: [["⬆️", "Tali naik", "U"], ["⬇️", "Tali turun", "D"], ["🪝", "Ambil/Lepas", "G"]],
  };
  function hasGL() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }
  // jenis perangkat: hp / tab (layar sentuh) atau pc
  function devKind() { const touch = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0; if (!touch) return "pc"; return Math.min(innerWidth, innerHeight) < 600 ? "hp" : "tab"; }
  // joystick: tetap (pc) atau melayang — muncul di tempat jari menyentuh (hp/tab)
  function makeStick(zone, cls, out, float) {
    const knob = h("div", { class: "knob" }), base = h("div", { class: "joy " + cls }, knob); zone.append(base);
    let id = null, cx = 0, cy = 0; const R = () => base.offsetWidth / 2;
    const mv = (e) => { let dx = (e.clientX - cx) / R(), dy = (e.clientY - cy) / R(); const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; } const dz = (u) => (Math.abs(u) < 0.12 ? 0 : u); out.x = dz(dx); out.y = dz(-dy); knob.style.transform = `translate(${dx * R() * 0.55}px,${dy * R() * 0.55}px)`; };
    zone.addEventListener("pointerdown", (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { zone.setPointerCapture(id); } catch (_) {}
      if (float) { const zr = zone.getBoundingClientRect(); base.style.left = e.clientX - zr.left - R() + "px"; base.style.top = e.clientY - zr.top - R() + "px"; base.classList.add("act"); cx = e.clientX; cy = e.clientY; }
      else { const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
      mv(e); navigator.vibrate?.(8); if (AC && AC.state === "suspended") AC.resume(); });
    zone.addEventListener("pointermove", (e) => { if (e.pointerId === id) mv(e); });
    const end = (e) => { if (e.pointerId !== id) return; id = null; out.x = out.y = 0; knob.style.transform = ""; base.classList.remove("act"); if (float) { base.style.left = ""; base.style.top = ""; } };
    zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end);
    return base;
  }
  function playWorld(v) {
    if (!hasGL()) return playAB(v);
    showKiko(false);
    const dev = devKind(), touch = dev !== "pc";
    const cv = h("canvas", { class: "wcv" }), hud = h("div", { class: "abhud" }), starEl = h("div", { class: "wstar" }, "⭐ 0"), map = h("canvas", { class: "wmap", width: 220, height: 220 });
    const keys = {}, joy = { x: 0, y: 0 }, arm = { x: 0, y: 0 };
    const mkBtn = ([ic, nm, k], cls = "abbtn") => { const b = h("button", { class: cls }, h("span", {}, ic), h("small", {}, nm)); const on = (e) => { e.preventDefault(); keys[k] = true; b.classList.add("on"); navigator.vibrate?.(10); }; const off = () => { keys[k] = false; b.classList.remove("on"); }; b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off); b.addEventListener("contextmenu", (e) => e.preventDefault()); return b; };
    const kb = {}; const kd = (e) => { kb[e.key.toLowerCase()] = true; if (e.key === " ") e.preventDefault(); }, ku = (e) => { kb[e.key.toLowerCase()] = false; };
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    let zi = 0; const zooms = [1, 0.7, 1.45]; const zoomBtn = h("button", { class: "round wzoom", title: "Kamera", onclick: () => { zi = (zi + 1) % 3; world?.setZoom(zooms[zi]); sfx.tap(); } }, "🎥");
    const top = h("div", { class: "top" }, h("button", { class: "round", onclick: () => { stop(); sfx.tap(); screenProyek(); } }, "⬅️"), h("b", { style: "font-family:Baloo;font-size:22px" }, v.nm), h("div", { style: "display:flex;gap:8px" }, zoomBtn, h("button", { class: "round", title: "Klakson", onclick: horn }, "📯")));
    // tombol autopilot: memperagakan cara kerja terbaik langkah demi langkah
    let auto = false; const autoBtn = h("button", { class: "wauto", onclick: () => { auto = !auto; world?.setAuto(auto); autoBtn.classList.toggle("on", auto); autoBtn.innerHTML = auto ? "✋ Main sendiri" : "🤖 Lihat caranya"; root.classList.toggle("autoing", auto); sfx.tap(); } }, "🤖 Lihat caranya");
    const keyCap = (t) => h("i", { class: "kc" }, t);
    // satu tata letak layar penuh untuk semua perangkat; ukuran & petunjuk menyesuaikan
    const left = h("div", { class: "tzone tleft" }, h("div", { class: "tlabel" }, touch ? (v.id === "crane" ? "Geser: putar crane" : "Geser untuk jalan") : (v.id === "crane" ? "Seret / panah: putar crane" : "Seret mouse / W A S D: jalan")));
    makeStick(left, "float", joy, true);
    const btnKeys = "1234";
    const mk = (x, n) => { const b = mkBtn(x, "tbtn"); if (!touch) b.append(keyCap(btnKeys[n])); return b; };
    let right;
    if (v.id === "eks") {
      const rz = h("div", { class: "tzone tarm" }, h("div", { class: "tlabel" }, touch ? "Geser: putar badan & lengan" : "Seret / ← → ↑ ↓: badan & lengan")); makeStick(rz, "float arm", arm, true);
      right = h("div", { class: "tright" }, rz, h("div", { class: "tcol" }, ACT.eks.map(mk)));
    } else right = h("div", { class: "tright" }, h("div", { class: "tcol" }, ACT[v.id].map(mk)));
    const rot = h("div", { class: "trot" }, "📱↻ Putar HP mendatar biar lebih seru");
    const legend = touch ? "" : h("div", { class: "wlegend" }, v.id === "eks" ? "W A S D jalan · ← → putar badan · ↑ ↓ lengan · 1-4 tombol" : v.id === "crane" ? "A D putar · W S troli · 1-3 tombol" : "W A S D / panah: jalan · 1-" + ACT[v.id].length + " tombol");
    top.lastChild.prepend(autoBtn);
    if (v.id === "eks") top.lastChild.prepend(h("button", { class: "round", title: "Ratakan tanah galian", onclick: () => { world?.resetDig?.(); sfx.tap(); toast?.("Tanah diratakan lagi"); } }, "🕳️"));
    const QL = { auto: "⚙️ Otomatis", high: "✨ Bagus", low: "🪶 Ringan" }, QN = { auto: "high", high: "low", low: "auto" };
    const qBtn = h("button", { class: "round wq", title: "Grafis", onclick: () => { const cur = (world?.quality || "auto").replace("auto-low", "auto"); const nx = QN[cur]; world?.setQuality(nx); toast("Grafis: " + QL[nx]); sfx.tap(); } }, "⚙️");
    top.lastChild.append(qBtn);
    const toastEl = h("div", { class: "wtoast" }); const toast = (m) => { toastEl.textContent = m; toastEl.classList.remove("show"); void toastEl.offsetWidth; toastEl.classList.add("show"); }; setTimeout(() => toast(v.tip), 900);
    const root = h("div", { class: "wfull " + dev }, toastEl, cv, top, hud, starEl, map, left, right, dev === "hp" ? rot : "", legend);
    const tok = mount(root);
    if (touch) try { document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.("landscape").catch(() => {})).catch(() => {}); } catch (e) {}
    say("ab_" + v.id);
    let world = null, raf, played = 0, praised = false, stars = 0;
    const hooks = { lowq: () => toast("🪶 Grafis diringankan supaya lancar"), horn, bump: (sp) => { tone([[120, 0.12, 60]], "square", 0.12); navigator.vibrate?.(Math.min(80, 20 + sp * 8)); }, grab: () => tone([[700, 0.08], [900, 0.08]], "square", 0.1), clack: () => tone([[300, 0.1]], "square", 0.1), miss: () => tone([[200, 0.08]], "sine", 0.08),
      star: (n, tot) => { stars = n; sfx.ding(); ST.coins = (ST.coins || 0) + 1; save?.(); if (n === tot) { sfx.fanfare(); say("ab_yey"); } } };
    import("./abworld.js").then((m) => { try { world = m.createWorld(cv, v.id, hooks); } catch (e) { console.error(e); stop(); playAB(v); } }).catch((e) => { console.error(e); stop(); playAB(v); });
    const mctx = map.getContext("2d");
    function drawMap(d) {
      const S = 220 / (d.R * 2.1), c = mctx; c.clearRect(0, 0, 220, 220); c.save(); c.translate(110, 110);
      c.fillStyle = "#95d47e"; c.beginPath(); c.arc(0, 0, d.R * S, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = "#2B3A67"; c.stroke();
      const z = world.zones; const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x * S, y * S, r, 0, 7); c.fill(); };
      dot(z.QUARRY.x, z.QUARRY.z, 13, "#e9c38a"); dot(z.SITE.x, z.SITE.z, 11, "#c9a374"); dot(z.MOLD.x, z.MOLD.z, 7, "#d8c8a8"); dot(z.DUMP.x, z.DUMP.z, 6, "#FF8A3D"); if (z.SILO) dot(z.SILO.x, z.SILO.z, 6, "#8C93A8");
      c.fillStyle = "#6b5a4a"; c.fillRect(z.ROAD.x0 * S, (z.ROAD.z - 2) * S, (z.ROAD.x1 - z.ROAD.x0) * S, 4 * S);
      d.stars.forEach(([x, y]) => dot(x, y, 4, "#FFD23F"));
      if (d.goal) { c.strokeStyle = "#FFC94A"; c.lineWidth = 4; c.beginPath(); c.arc(d.goal[0] * S, d.goal[1] * S, 11 + Math.sin(Date.now() / 250) * 2.5, 0, 7); c.stroke(); c.strokeStyle = "#2B3A67"; c.lineWidth = 1.5; c.stroke(); }
      c.translate(d.me.x * S, d.me.z * S); c.rotate(-d.me.yaw); c.fillStyle = "#e5484d"; c.beginPath(); c.moveTo(10, 0); c.lineTo(-7, -7); c.lineTo(-4, 0); c.lineTo(-7, 7); c.closePath(); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
      c.restore();
    }
    function frame() {
      if (screenToken !== tok) return stop();
      if (world) {
        const eks = v.id === "eks";
        const ix = joy.x + (kb.d || (!eks && kb.arrowright) ? 1 : 0) - (kb.a || (!eks && kb.arrowleft) ? 1 : 0), iy = joy.y + (kb.w || (!eks && kb.arrowup) ? 1 : 0) - (kb.s || (!eks && kb.arrowdown) ? 1 : 0);
        const k2 = { ...keys, arm: { x: arm.x + (eks && kb.arrowright ? 1 : 0) - (eks && kb.arrowleft ? 1 : 0), y: arm.y + (eks && kb.arrowup ? 1 : 0) - (eks && kb.arrowdown ? 1 : 0) } };
        ACT[v.id].forEach(([, , key], n) => { if (kb[btnKeys[n]]) k2[key] = true; });
        if (kb.h) k2.H = true; if (kb[" "] && v.id === "crane") k2.G = true;
        const r = world.frame({ x: Math.max(-1, Math.min(1, ix)), y: Math.max(-1, Math.min(1, iy)) }, k2);
        engine(r.moving, v.id === "stoom" ? 0.8 : 1.1); hud.textContent = r.hud; hud.classList.toggle("autoh", !!r.auto); starEl.textContent = `⭐ ${r.stars}/${r.total}`; drawMap(r.map);
        if (r.moving) played++; if (played > 900 && !praised) { praised = true; sfx.fanfare(); say("ab_yey"); ST.coins = (ST.coins || 0) + 5; save?.(); }
      }
      raf = requestAnimationFrame(frame);
    }
    function stop() { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); cancelAnimationFrame(raf); engineOff(); world?.dispose(); world = null; removeEventListener("keydown", kd); removeEventListener("keyup", ku); }
    raf = requestAnimationFrame(frame);
  }
  /* ---------- layar ---------- */
  function screenProyek() {
    showKiko(true); engineOff();
    const tiles = AB.map((v, i) => { const lk = !isOpen(v);
      return h("button", { class: "abtile" + (lk ? " lk" : ""), style: `--c:${v.col};animation-delay:${i * .05}s`, onclick: () => { if (lk) { sfx.boing(); say("ab_lock"); parentGate(() => screenBuy()); return; } sfx.whoosh(); playWorld(v); } },
        h("img", { src: IMG("ab_" + v.id), alt: "" }), h("b", {}, v.nm), v.free && !owned().length ? h("span", { class: "fr" }, "GRATIS") : null, lk ? h("span", { class: "lkb" }, "🔒") : null); });
    mount(h("div", { class: "top" }, h("button", { class: "round", onclick: () => { sfx.tap(); screenHome(); } }, "⬅️"), h("b", { style: "font-family:Baloo;font-size:22px" }, "🚧 Pulau Proyek")),
      h("div", { class: "stage", style: "justify-content:flex-start;overflow:auto" },
        h("div", { class: "abban", style: `background-image:url(${IMG("isle_ab")})` }),
        h("div", { class: "goalbox", style: "text-align:center" }, "Pilih alat berat, lalu gerakkan sendiri dengan tombol."),
        h("div", { class: "abgrid" }, tiles)));
    say("ab_intro");
  }
  function playAB(v) {
    showKiko(false);
    const sim = SIM[v.id]; let st = sim.init(); const inp = {};
    const cv = h("canvas", { width: W, height: H, class: "abcv" }); let c = null, r3 = null;
    const hud = h("div", { class: "abhud" });
    import("./ab3d.js").then((m) => { try { r3 = m.create(cv, v.id); } catch (e) { c = cv.getContext("2d"); } }).catch(() => { c = cv.getContext("2d"); });
    const btns = sim.ctr.map(([ic, nm, k]) => {
      const b = h("button", { class: "abbtn" }, h("span", {}, ic), h("small", {}, nm));
      const on = (e) => { e.preventDefault(); inp[k] = true; b.classList.add("on"); if (AC && AC.state === "suspended") AC.resume(); };
      const off = () => { inp[k] = false; b.classList.remove("on"); };
      b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off); b.addEventListener("contextmenu", (e) => e.preventDefault());
      return b;
    });
    const keymap = { ArrowLeft: ["L", "a2-"], ArrowRight: ["R", "a2+"], ArrowUp: ["U", "a1-"], ArrowDown: ["D", "a1+"], " ": ["G", "P", "S", "a3+", "H"], z: ["a3-"] };
    const kd = (e) => { (keymap[e.key] || []).forEach((k) => (inp[k] = true)); }, ku = (e) => { (keymap[e.key] || []).forEach((k) => (inp[k] = false)); };
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    const tok = mount(h("div", { class: "top" }, h("button", { class: "round", onclick: () => { stop(); sfx.tap(); screenProyek(); } }, "⬅️"), h("b", { style: "font-family:Baloo;font-size:22px" }, v.nm), h("button", { class: "round", title: "Ulang", onclick: () => { st = sim.init(); sfx.pop(); } }, "🔄"), h("button", { class: "round", title: "Klakson", onclick: horn }, "📯")),
      h("div", { class: "stage abstage" }, h("div", { class: "abwrap" }, cv, hud), h("p", { class: "note", style: "text-align:center;margin:4px 8px" }, v.tip), h("div", { class: "abpad" }, btns)));
    say("ab_" + v.id);
    let t = 0, raf, moved = 0, praised = false;
    function frame() {
      if (screenToken !== tok) return stop();
      t += 1 / 60; st.t = t;
      const m = sim.step(st, inp); engine(!!m, v.id === "stoom" ? .8 : 1.1);
      if (m) moved++; if (moved > 900 && !praised) { praised = true; sfx.fanfare(); say("ab_yey"); ST.coins = (ST.coins || 0) + 5; save?.(); }
      if (r3) { r3.render(st, t, !!m); hud.textContent = HUD[v.id](st); } else if (c) { bg(c, t); groundDraw(c); sim.draw(c, st); hud.textContent = ""; }
      raf = requestAnimationFrame(frame);
    }
    function stop() { cancelAnimationFrame(raf); r3?.dispose(); r3 = null; engineOff(); removeEventListener("keydown", kd); removeEventListener("keyup", ku); }
    raf = requestAnimationFrame(frame);
  }
  window.screenProyek = screenProyek;
  window.AB_LIST = AB;

  const css = document.createElement("style");
  css.textContent = `
.abban{width:min(640px,94vw);aspect-ratio:16/9;background:center/cover;border:4px solid var(--navy);border-radius:28px;box-shadow:0 6px 0 var(--navy);flex:none;margin-top:6px}
.abgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;width:min(640px,94vw);margin:10px 0 24px;flex:none}
.abtile{position:relative;background:#fff;border:4px solid var(--navy);border-radius:24px;box-shadow:0 6px 0 var(--navy);padding:8px 6px 10px;display:flex;flex-direction:column;align-items:center;font:inherit;color:var(--navy);cursor:pointer;animation:pop .4s both}
.abtile img{width:100%;aspect-ratio:4/3;object-fit:contain;background:radial-gradient(circle,color-mix(in srgb,var(--c) 35%,#fff) 0 55%,transparent 56%)}
.abtile b{font:800 18px Baloo}
.abtile.lk img{filter:saturate(.4) brightness(.95)}
.abtile .lkb{position:absolute;top:34%;left:50%;transform:translate(-50%,-50%);font-size:40px}
.abtile .fr{position:absolute;top:-10px;left:8px;background:#FFD166;color:#2B3A67;font:800 12px Nunito;padding:2px 8px;border-radius:10px;border:2px solid var(--navy)}
.abstage{justify-content:flex-start;gap:6px;padding-top:6px}
.abwrap{position:relative;width:min(900px,98vw);flex:none}.abhud{position:absolute;top:10px;left:50%;transform:translateX(-50%);background:#fffe;border:3px solid var(--navy);border-radius:16px;padding:4px 14px;font:800 16px Baloo;color:var(--navy);pointer-events:none;white-space:nowrap}.abhud:empty{display:none}
.abcv{width:100%;aspect-ratio:1/.62;height:auto;display:block;border:4px solid var(--navy);border-radius:22px;box-shadow:0 6px 0 var(--navy);touch-action:none;background:#9FD8F7}
.abpad{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:min(900px,98vw);flex:none;padding-bottom:16px}
.abbtn{width:96px;height:86px;background:#FFD166;border:4px solid var(--navy);border-radius:22px;box-shadow:0 6px 0 var(--navy);display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;color:var(--navy);touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer}
.abbtn span{font-size:32px;line-height:1}.abbtn small{font:800 12px Nunito;margin-top:2px}
.abbtn.on{transform:translateY(5px);box-shadow:0 1px 0 var(--navy);background:#FFB938}
.wstage{justify-content:flex-start;gap:8px;padding-top:4px}
.wwrap{position:relative;width:min(1000px,98vw);height:min(62vh,560px);flex:none;border:4px solid var(--navy);border-radius:22px;box-shadow:0 6px 0 var(--navy);overflow:hidden;background:#9FD8F7}
.wcv{width:100%;height:100%;display:block;touch-action:none}
.wwrap .abhud{top:auto;bottom:10px;font-size:15px}.wstar{position:absolute;top:10px;left:10px;background:#fffe;border:3px solid var(--navy);border-radius:16px;padding:3px 12px;font:800 18px Baloo;color:var(--navy);pointer-events:none}
.wmap{position:absolute;top:8px;right:8px;width:110px;height:110px;border-radius:50%;background:#bfe6fbcc;border:3px solid var(--navy);pointer-events:none}
.wtip{position:absolute;bottom:52px;animation:tipfade 1s 6s forwards;left:50%;transform:translateX(-50%);background:#2B3A67cc;color:#fff;border-radius:12px;padding:3px 12px;font:800 12px Nunito;pointer-events:none;white-space:nowrap}
@keyframes tipfade{to{opacity:0}}
.wpad{display:flex;align-items:center;justify-content:space-between;gap:14px;width:min(1000px,98vw);flex:none;padding-bottom:14px}
.joy{width:140px;height:140px;flex:none;border-radius:50%;background:radial-gradient(circle,#fff 0 40%,#e9f5fd 41%);border:4px solid var(--navy);box-shadow:0 6px 0 var(--navy);display:flex;align-items:center;justify-content:center;touch-action:none}
.knob{width:62px;height:62px;border-radius:50%;background:#FFD166;border:4px solid var(--navy);box-shadow:0 4px 0 var(--navy);pointer-events:none;transition:transform .05s}
.wbtns{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
@media (max-width:600px){.joy{width:118px;height:118px}.knob{width:52px;height:52px}.wwrap{height:52vh}.wbtns .abbtn{width:70px;height:66px}.wbtns .abbtn span{font-size:24px}}
@media (max-width:600px){.abgrid{grid-template-columns:repeat(2,1fr)}.abbtn{width:78px;height:74px}.abbtn span{font-size:26px}}`;
  css.textContent += `
.wtoast{position:absolute;top:80px;left:50%;transform:translateX(-50%);background:#2B3A67ee;color:#fff;font:800 14px Nunito;padding:6px 14px;border-radius:14px;z-index:6;opacity:0;pointer-events:none}.wtoast.show{animation:wt 2.6s}@keyframes wt{0%,85%{opacity:1}100%{opacity:0}}

.wauto{height:46px;padding:0 14px;border-radius:23px;background:#9B8AF2;color:#fff;border:3px solid var(--navy);box-shadow:0 4px 0 var(--navy);font:800 15px Nunito;white-space:nowrap}
.wauto.on{background:#3DBE8B}
.wfull.autoing .tleft,.wfull.autoing .tright{opacity:.25;pointer-events:none}
.abhud.autoh{background:#2B3A67ee;color:#fff;font-size:16px!important;left:50%!important;transform:translateX(-50%)!important;top:auto!important;bottom:calc(20px + env(safe-area-inset-bottom))!important;max-width:92vw!important;white-space:normal;text-align:center;z-index:5}
.kc{position:absolute;top:-6px;right:-6px;font:800 12px Nunito;font-style:normal;background:#fff;border:2px solid var(--navy);border-radius:7px;padding:0 6px;color:var(--navy)}
.tbtn{position:relative}
.wlegend{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:#fffe;border:3px solid var(--navy);border-radius:14px;padding:4px 14px;font:800 14px Nunito;color:var(--navy);z-index:2;pointer-events:none;white-space:nowrap}
.wfull.autoing .wlegend{display:none}
.wfull.pc .tbtn{width:92px;height:92px}.wfull.pc .joy{width:160px;height:160px}.wfull.pc .tleft{width:40%;height:55%}.wfull.pc .tright{padding-bottom:56px}.wfull.pc .tlabel{bottom:60px}.wfull.pc .joy.float{bottom:90px}
@media (max-width:600px){.wauto{height:40px;font-size:13px;padding:0 10px}}

.wpadL{position:relative;flex:none}
.wfull{position:fixed;inset:0;z-index:50;background:#9FD8F7;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
.wfull .wcv{position:absolute;inset:0;width:100%;height:100%}
.wfull .top{position:absolute;top:0;left:0;right:0;z-index:3;padding:calc(8px + env(safe-area-inset-top)) 12px 0;pointer-events:none}.wfull .top>*{pointer-events:auto}
.wfull .top b{background:#fffd;border:3px solid var(--navy);border-radius:14px;padding:0 12px}
.wfull .wstar{top:72px;left:12px}.wfull .wmap{top:72px;right:12px}
.wfull .abhud{position:absolute;top:auto;bottom:auto;top:118px;left:12px;transform:none;font-size:14px;z-index:2;max-width:46vw}
.tzone{position:absolute;bottom:0;z-index:2;touch-action:none}
.tleft{left:0;width:46%;height:62%}
.tlabel{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);font:800 13px Nunito;color:#fff;background:#2B3A6799;border-radius:12px;padding:3px 10px;white-space:nowrap;pointer-events:none}
.joy.float{position:absolute;left:calc(50% - 70px);bottom:60px;opacity:.55;transition:opacity .15s;box-shadow:none;background:radial-gradient(circle,#ffffffaa 0 40%,#e9f5fd88 41%)}
.joy.float.act{opacity:1;bottom:auto}
.joy.arm .knob{background:#7EC8F2}
.tright{position:absolute;right:0;bottom:0;z-index:2;display:flex;align-items:flex-end;gap:10px;padding:0 calc(14px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) 0}
.tarm{position:relative;width:170px;height:200px}
.tarm .tlabel{bottom:0}
.tcol{display:flex;flex-direction:column-reverse;flex-wrap:wrap-reverse;gap:12px;max-height:60vh}
.tbtn{width:84px;height:84px;border-radius:50%;background:#FFD166ee;border:4px solid var(--navy);box-shadow:0 5px 0 var(--navy);display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--navy);touch-action:none;font:inherit}
.tbtn span{font-size:30px;line-height:1}.tbtn small{font:800 11px Nunito}
.tbtn.on{transform:translateY(4px) scale(.95);box-shadow:0 1px 0 var(--navy);background:#FFB938}
.wfull.tab .tbtn{width:108px;height:108px}.wfull.tab .tbtn span{font-size:40px}.wfull.tab .tbtn small{font-size:13px}
.wfull.tab .joy{width:180px;height:180px}.wfull.tab .knob{width:76px;height:76px}.wfull.tab .tarm{width:220px;height:240px}.wfull.tab .wmap{width:150px;height:150px}
.wfull.hp .joy{width:130px;height:130px}.wfull.hp .knob{width:56px;height:56px}
.trot{display:none;position:absolute;top:45%;left:50%;transform:translateX(-50%);background:#2B3A67dd;color:#fff;font:800 14px Nunito;padding:8px 14px;border-radius:14px;z-index:4;pointer-events:none;animation:tipfade 1s 4s forwards;white-space:nowrap}
@media (orientation:portrait){.wfull.hp .trot{display:block}.wfull.hp .tleft{height:45%;width:50%}.wfull.hp .tarm{width:140px;height:170px}.wfull.hp .tbtn{width:72px;height:72px}}
@media (orientation:landscape) and (max-height:500px){.wfull .wstar{top:62px}.wfull .wmap{top:8px;right:auto;left:50%;transform:translateX(-50%);width:84px;height:84px}.wfull .abhud{top:104px}}
`;
  document.head.append(css);
})();
