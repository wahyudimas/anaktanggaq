// Pulau Proyek – dunia 3D terbuka. Satu alat aktif dikemudikan bebas; alat lain parkir.
import * as THREE from "./vendor/three.module.min.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const C = { yel: 0xf2b10c, ora: 0xff8a3d, grn: 0x3dbe8b, sky: 0x7ec8f2, pink: 0xf28ab2, vio: 0x9b8af2, navy: 0x2b3a67, dark: 0x3a3f55, steel: 0x8c93a8, glass: 0xbfe6fb, white: 0xffffff };
const mats = {};
// tekstur prosedural (noise) supaya tanah, rumput, cat terlihat nyata, bukan plastik
function noiseTex(base, var1, n = 256, rep = 8, spots = 0) { const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, n, n); const d = x.getImageData(0, 0, n, n); for (let i = 0; i < d.data.length; i += 4) { const v = (Math.random() - 0.5) * var1; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v * 0.8; } x.putImageData(d, 0, 0); for (let i = 0; i < spots; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? "60,40,20" : "255,255,255"},${Math.random() * 0.08})`; x.beginPath(); x.arc(Math.random() * n, Math.random() * n, 2 + Math.random() * 14, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const TEX = {};
function texMat(key, base, v, rep, spots, o = {}) { return TEX[key] || (TEX[key] = new THREE.MeshStandardMaterial({ map: noiseTex(base, v, 256, rep, spots), roughness: o.r ?? 0.95, metalness: 0 })); }
const M = (c, o = {}) => mats[c + JSON.stringify(o)] || (mats[c + JSON.stringify(o)] = new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.5, metalness: o.m ?? 0.12, transparent: o.t != null, opacity: o.t ?? 1, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 0, side: o.ds ? THREE.DoubleSide : THREE.FrontSide }));
function box(w, h, d, c, r = 0.06, o) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), M(c, o)); m.castShadow = m.receiveShadow = true; return m; }
function cyl(r, l, c, s = 20, o) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, s), M(c, o)); m.castShadow = m.receiveShadow = true; return m; }
function sph(r, c, o) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), M(c, o)); m.castShadow = true; m.receiveShadow = true; return m; }
const at = (m, x, y, z = 0) => (m.position.set(x, y, z), m);
const col = (m, hx, hy, hz) => ((m.userData.col = [hx, hy, hz]), m); // tandai sebagai penghalang butiran (OBB)

/* ================= medan ================= */
const R_ISLAND = 46;
const ROAD = { x0: -26, x1: 26, z: 20, w: 4, cell: 1 }; // jalan untuk mesin gilas
const RAMP = { x: 6, z: 4, len: 7, w: 4, h: 1.3 };
const SITE = { x: 20, z: -14 }; // gedung + crane
const QUARRY = { x: -18, z: -10 };
const MOLD = { x: -4, z: -22, w: 3.2, d: 2.2 };
const DUMP = { x: 10, z: -4, r: 3 };
const SILO = { x: -20, z: -24 }; // corong pengisi pasir untuk truk
// gundukan pasir nyata: tanah ikut menggunung, mengecil saat pasirnya diambil
const MOUNDS = [{ x: -18, z: -10, r: 2.8, h: 1.0, k: 1 }, { x: -13, z: -14, r: 2.6, h: 0.9, k: 1 }, { x: -22, z: -7, r: 2.3, h: 0.75, k: 1 }];
let roadH = null; // tinggi gundukan jalan
/* ===== tanah yang bisa digali: permukaan (heightfield) 24x24 m, sel 25 cm ===== */
const DG = { x0: QUARRY.x - 12, z0: QUARRY.z - 12, n: 96, cs: 0.25, floor: -2.6, vol: 0, dirty: false, mesh: null }; DG.h = new Float32Array(DG.n * DG.n);
const GV = 0.02, GMAX = 1100; // 1 butiran = 0,02 m³ tanah lepas
function digH(x, z) { const fx = (x - DG.x0) / DG.cs, fz = (z - DG.z0) / DG.cs; if (fx < 0 || fz < 0 || fx >= DG.n - 1 || fz >= DG.n - 1) return 0; const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, n = DG.n, h = DG.h; return (h[j * n + i] * (1 - u) + h[j * n + i + 1] * u) * (1 - v) + (h[(j + 1) * n + i] * (1 - u) + h[(j + 1) * n + i + 1] * u) * v; }
function inMound(x, z) { for (const m of MOUNDS) if ((x - m.x) ** 2 + (z - m.z) ** 2 < (m.r * 1.15) ** 2) return true; return false; }
function digRelax(cx, cz, rad) { // tanah longsor sampai sudut curam pasir (sekitar 35°), volume tetap
  const { n, cs, h } = DG, mx = 0.7 * cs, i0 = Math.max(1, Math.floor((cx - rad - DG.x0) / cs)), i1 = Math.min(n - 2, Math.ceil((cx + rad - DG.x0) / cs)), j0 = Math.max(1, Math.floor((cz - rad - DG.z0) / cs)), j1 = Math.min(n - 2, Math.ceil((cz + rad - DG.z0) / cs));
  for (let pass = 0; pass < 3; pass++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = j * n + i; for (const b of [a + 1, a + n]) { const d = h[a] - h[b]; if (d > mx) { const m = (d - mx) * 0.4; h[a] -= m; h[b] += m; } else if (d < -mx) { const m = (-d - mx) * 0.4; h[a] += m; h[b] -= m; } } }
}
function digCarve(cx, cz, rad, ty, rate) { // sendok memotong semua tanah yang lebih tinggi dari ty; mengembalikan volume (m³)
  const { n, cs, h } = DG; let vol = 0; const i0 = Math.max(1, Math.floor((cx - rad - DG.x0) / cs)), i1 = Math.min(n - 2, Math.ceil((cx + rad - DG.x0) / cs)), j0 = Math.max(1, Math.floor((cz - rad - DG.z0) / cs)), j1 = Math.min(n - 2, Math.ceil((cz + rad - DG.z0) / cs));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = DG.x0 + i * cs, z = DG.z0 + j * cs; if ((x - cx) ** 2 + (z - cz) ** 2 > rad * rad || inMound(x, z)) continue; const a = j * n + i; let cut = (h[a] - ty) * rate; cut = Math.min(cut, h[a] - DG.floor); if (cut > 0) { h[a] -= cut; vol += cut * cs * cs; } }
  if (vol > 0) { digRelax(cx, cz, rad + 1.0); DG.dirty = true; DG.vol += vol; } return vol;
}
function digMeshUpdate() {
  const m = DG.mesh; if (!m) return; const { n, h } = DG, pa = m.geometry.attributes.position, ca = m.geometry.attributes.color;
  for (let k = 0; k < n * n; k++) { const y = h[k]; pa.setY(k, y + 0.012); const t = Math.min(1, Math.max(0, -y / 1.1)); let ao = 0; if (y < -0.02 && k > n && k < n * n - n - 1) ao = Math.min(0.4, Math.max(0, ((h[k - 1] + h[k + 1] + h[k - n] + h[k + n]) / 4 - y) * 1.6)); const f = 1 - ao; ca.setXYZ(k, (1 - 0.42 * t) * f, (1 - 0.56 * t) * f, (1 - 0.66 * t) * f); }
  pa.needsUpdate = ca.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); DG.dirty = false;
}
function digReset() { DG.h.fill(0); DG.vol = 0; DG.dirty = true; }
function groundH(x, z) {
  let h = 0;
  for (const m of MOUNDS) { const d2 = ((x - m.x) ** 2 + (z - m.z) ** 2) / (m.r * m.r); if (d2 < 1) { const u = 1 - d2; h = Math.max(h, m.h * m.k * u * u * (1 + 0.06 * Math.sin(x * 3.1 + z * 2.3))); } }
  const rx = (x - RAMP.x), rz = Math.abs(z - RAMP.z);
  if (rz < RAMP.w / 2 && rx > -RAMP.len / 2 && rx < RAMP.len / 2) { const u = (rx + RAMP.len / 2) / RAMP.len; h = Math.max(h, u < 0.7 ? (u / 0.7) * RAMP.h : RAMP.h * (1 - (u - 0.7) / 0.3)); }
  if (roadH && Math.abs(z - ROAD.z) < ROAD.w / 2 && x > ROAD.x0 && x < ROAD.x1) { const i = Math.floor(x - ROAD.x0), j = Math.floor(z - (ROAD.z - ROAD.w / 2)); h = Math.max(h, roadH[i * ROAD.w + Math.max(0, Math.min(ROAD.w - 1, j))] || 0); }
  return h + (DG.vol > 0 ? digH(x, z) : 0);
}

/* ================= bagian umum ================= */
const Y = new THREE.Vector3(0, 1, 0);
function wheelOld(r) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, r * 0.3, 12, 24), M(C.dark, { r: 0.9 })); t.castShadow = true; g.add(t); const hub = cyl(r * 0.48, r * 0.6, 0xd9dde6, 16, { m: 0.3 }); hub.rotation.x = Math.PI / 2; g.add(hub); return g; }
function wheel(r, rim = C.yel) {
  const g = new THREE.Group(); const w = r * 0.85;
  const t = cyl(r, w, 0x2e3244, 28, { r: 0.95 }); t.rotation.x = Math.PI / 2; g.add(t);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const l = box(r * 0.22, r * 0.12, w * 0.46, 0x262a3a, 0.02, { r: 1 }); l.position.set(Math.cos(a) * r, Math.sin(a) * r, (i % 2 ? 1 : -1) * w * 0.22); l.rotation.z = a + (i % 2 ? 0.5 : -0.5); g.add(l); }
  for (const s of [-1, 1]) { const rm = cyl(r * 0.55, 0.04, rim, 20, { m: 0.35, r: 0.4 }); rm.rotation.x = Math.PI / 2; rm.position.z = s * (w / 2 + 0.01); g.add(rm); const hb = cyl(r * 0.2, 0.08, 0xd9dde6, 12, { m: 0.6, r: 0.3 }); hb.rotation.x = Math.PI / 2; hb.position.z = s * (w / 2 + 0.04); g.add(hb); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const b = cyl(0.025, 0.06, 0x6b7186, 6, { m: 0.6 }); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, s * (w / 2 + 0.03)); g.add(b); } }
  return g;
}
function beacon(P, g, x, y, z) { const b = new THREE.Group(); at(b, x, y, z); b.add(at(cyl(0.09, 0.05, C.dark, 12), 0, 0.02)); b.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xff9a1f, { e: 0xff7a00, ei: 0.7, t: 0.85, r: 0.2 })), 0, 0.05)); const f = at(box(0.02, 0.08, 0.14, 0xfff3c0, 0.005, { e: 0xffd27a, ei: 1.2 }), 0, 0.09); b.add(f); g.add(b); (P.beacons ||= []).push(f); }
function rail(g, pts, c = C.yel) { for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]); const m = cyl(0.025, a.distanceTo(b), c, 6, { m: 0.3 }); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); g.add(m); } }
function mirror(g, x, y, z) { g.add(at(cyl(0.015, 0.3, C.dark, 6), x, y, z)); g.add(at(box(0.04, 0.2, 0.12, C.dark, 0.02), x + 0.02, y + 0.15, z)); g.add(at(box(0.01, 0.16, 0.09, 0xd9f2ff, 0.005, { m: 0.8, r: 0.1 }), x + 0.045, y + 0.15, z)); }
function grille(g, x, y, z, w, h, n = 5) { g.add(at(box(0.04, h, w, 0x3a3f55, 0.02), x, y, z)); for (let i = 0; i < n; i++) g.add(at(box(0.05, 0.03, w * 0.9, 0x8c93a8, 0.01, { m: 0.5 }), x + 0.01, y - h / 2 + (i + 0.5) * h / n, z)); }
// silinder hidrolik antara dua titik jangkar (diperbarui tiap frame)
function ram(V, A, B, r = 0.07) { const bar = cyl(r, 1, 0x3a3f55, 12, { m: 0.4 }); const rod = cyl(r * 0.55, 1, 0xe8ecf2, 12, { m: 0.9, r: 0.15 }); V.add(bar, rod); return { A, B, bar, rod }; }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
function ramUpdate(V, R) { R.A.getWorldPosition(_a); R.B.getWorldPosition(_b); V.worldToLocal(_a); V.worldToLocal(_b); _d.copy(_b).sub(_a); const L = _d.length(); _d.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(Y, _d); const lb = Math.min(L * 0.62, 1.6); R.bar.quaternion.copy(q); R.bar.scale.set(1, lb, 1); R.bar.position.copy(_a).addScaledVector(_d, lb / 2); const lr = L - lb * 0.85; R.rod.quaternion.copy(q); R.rod.scale.set(1, Math.max(0.05, lr), 1); R.rod.position.copy(_b).addScaledVector(_d, -lr / 2); }
const pin = (parent, x, y, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
function wheels(list, r) { return list.map(([x, z]) => at(wheel(r), x, r, z)); }
function cabin(w, h, d, c) { const g = new THREE.Group(); g.add(at(box(w, h, d, c, 0.1), 0, h / 2)); g.add(at(box(w * 0.84, h * 0.42, d * 1.02, 0x9fd3ee, 0.05, { r: 0.05, m: 0.6, t: 0.42 }), 0, h * 0.68)); const op = operator(); op.scale.setScalar(Math.min(w, d) / 0.9); at(op, 0, h * 0.22); g.add(op); g.add(at(box(w * 1.06, 0.06, d * 1.06, c, 0.03), 0, h + 0.02)); return g; }
function operator() { const g = new THREE.Group(); g.add(at(box(0.3, 0.34, 0.26, 0x2f6fb3, 0.08), 0, 0.17)); g.add(at(box(0.32, 0.06, 0.28, 0xd8ff3a, 0.02), 0, 0.26)); g.add(at(sph(0.11, 0xe2b48c), 0, 0.46)); const hm = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffd21a, { r: 0.35 })); at(hm, 0, 0.48); g.add(hm); g.add(at(cyl(0.15, 0.015, 0xffd21a, 14), 0, 0.48)); return g; }
function lamps(g, x, y, z) { for (const s of [-1, 1]) g.add(at(sph(0.08, 0xfff6c8, { e: 0xfff1a0, ei: 0.9 }), x, y, z * s)); }
function trackPair(len) {
  const g = new THREE.Group(); g.userData.rollers = []; g.userData.shoes = []; g.userData.len = len;
  const R = 0.24, L = len - 2 * R, per = 2 * L + 2 * Math.PI * R, N = Math.round(per / 0.16);
  for (const z of [-0.55, 0.55]) { for (const sx of [-1, 1]) { const sp = new THREE.Group(); at(sp, sx * L / 2, R, z); const d = cyl(R * 0.92, 0.2, sx > 0 ? 0x8c93a8 : 0x555b73, 16, { m: 0.5 }); d.rotation.x = Math.PI / 2; sp.add(d); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sp.add(at(box(0.08, 0.06, 0.12, 0x555b73, 0.01), Math.cos(a) * R, Math.sin(a) * R, 0).rotateZ(a)); } g.add(sp); g.userData.rollers.push(sp); }
    for (let i = 0; i < N; i++) { const s = box(0.14, 0.05, 0.34, 0x2e3244, 0.015, { r: 0.95 }); s.castShadow = false; g.add(s); g.userData.shoes.push({ m: s, u: (i / N) * per, z }); } }
  g.userData.per = per; g.userData.R = R; g.userData.L = L;
  g.userData.place = (off) => { for (const o of g.userData.shoes) { let u = ((o.u + off) % per + per) % per; let x, y, a; if (u < L) { x = L / 2 - u; y = 0.025; a = 0; } else if ((u -= L) < Math.PI * R) { const t = u / R; x = -L / 2 - Math.sin(t) * R; y = R - Math.cos(t) * R + 0.025 * Math.cos(t); a = -t; } else if ((u -= Math.PI * R) < L) { x = -L / 2 + u; y = 2 * R - 0.025 + 0.0; a = Math.PI; } else { u -= L; const t = u / R; x = L / 2 + Math.sin(t) * R; y = R + Math.cos(t) * R; a = Math.PI - t; } o.m.position.set(x, y, o.z); o.m.rotation.z = a; } };
  g.userData.place(0);
  for (const z of [-0.55, 0.55]) g.add(at(box(L, 0.18, 0.12, C.dark, 0.04), 0, R, z * 0.78));
  return g;
  return g;
}

/* ================= model kendaraan (maju = +x) ================= */
function buildVehicle(id) {
  const V = new THREE.Group(); const P = { id, g: V };
  if (id === "eks") {
    P.tr = trackPair(2.4); V.add(P.tr);
    const up = new THREE.Group(); at(up, 0, 0.45); V.add(up); P.up = up;
    up.add(col(at(box(2.0, 0.7, 1.4, C.yel, 0.15), -0.1, 0.35), 1.0, 0.35, 0.7));
    up.add(at(box(0.55, 0.6, 1.3, C.steel, 0.15), -1.15, 0.45));
    const cb = cabin(0.9, 1.0, 0.62, C.yel); at(cb, 0.1, 0.65, 0.42); up.add(cb); lamps(up, 0.95, 0.5, 0.45);
    P.pipe = at(cyl(0.05, 0.45, C.dark), -0.8, 0.95, -0.45); up.add(P.pipe); up.add(at(cyl(0.07, 0.06, C.dark), -0.8, 1.2, -0.45));
    up.add(at(cyl(0.75, 0.12, C.dark, 28), 0, -0.04)); // cincin putar
    grille(up, -1.43, 0.45, 0, 1.0, 0.45, 6); up.add(at(box(0.3, 0.05, 1.42, C.navy, 0.02), -0.5, 0.71)); // garis
    up.add(at(box(0.9, 0.14, 0.4, C.dark, 0.03), -0.4, 0.72, -0.45)); // tutup mesin
    rail(up, [[-1.1, 0.72, 0.68], [-1.1, 1.05, 0.68], [0.2, 1.05, 0.68], [0.2, 0.72, 0.68]]);
    beacon(P, cb, 0, 1.06, -0.2); mirror(up, 0.55, 0.75, 0.68);
    for (const z of [-0.2, 0.2]) up.add(at(box(0.3, 0.06, 0.12, C.dark, 0.02), 0.95, 0.06, z + 0.3)); // tangga
    P.boom = new THREE.Group(); at(P.boom, 0.55, 0.8, 0); up.add(P.boom);
    { const a = new THREE.Vector3(0, 0, 0), m = new THREE.Vector3(1.25, 0.42, 0), b = new THREE.Vector3(2.3, 0, 0); for (const [p, q, hh] of [[a, m, 0.34], [m, b, 0.3]]) { const L = p.distanceTo(q) + 0.18; const bx = box(L, hh, 0.32, C.yel, 0.1); bx.position.copy(p).add(q).multiplyScalar(0.5); bx.rotation.z = Math.atan2(q.y - p.y, q.x - p.x); P.boom.add(bx); } } P.boom.add(at(cyl(0.09, 0.4, C.steel, 12, { m: 0.5 }), 2.3, 0).rotateX(Math.PI / 2)); P.boom.add(at(cyl(0.09, 0.4, C.steel, 12, { m: 0.5 }), 0, 0).rotateX(Math.PI / 2));
    P.boom.add(at(cyl(0.035, 2.1, C.dark, 6), 1.1, 0.3, 0.12).rotateZ(Math.PI / 2 - 0.12)); P.boom.add(at(cyl(0.035, 2.1, C.dark, 6), 1.1, 0.3, -0.12).rotateZ(Math.PI / 2 - 0.12)); // selang
    P.stick = new THREE.Group(); at(P.stick, 2.3, 0); P.boom.add(P.stick);
    P.stick.add(at(box(1.8, 0.24, 0.26, C.yel, 0.08), 0.8, 0)); P.stick.add(at(box(0.4, 0.2, 0.22, C.yel, 0.06), -0.1, 0.2));
    P.bkt = new THREE.Group(); at(P.bkt, 1.7, 0); P.stick.add(P.bkt);
    // pengeruk (backhoe): badan melengkung, mulut menghadap ke mesin, gigi di bibir bawah
    { const B = P.bkt, cx = 0.4, cy = -0.15, r = 0.42, W = 0.82, pts = [];
      const a0 = (110 * Math.PI) / 180, a1 = (-62 * Math.PI) / 180, N = 9;
      for (let i = 0; i <= N; i++) { const th = a0 + (a1 - a0) * (i / N); pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r, th]); }
      for (let i = 0; i < N; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; const L = Math.hypot(x2 - x1, y2 - y1) + 0.02; const sg = col(box(L, 0.05, W, 0x5b6275, 0.012, { m: 0.55, r: 0.45 }), L / 2, 0.04, W / 2); sg.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); sg.rotation.z = Math.atan2(y2 - y1, x2 - x1); B.add(sg); }
      const sh = new THREE.Shape(); sh.moveTo(0, 0); pts.forEach(([x, y]) => sh.lineTo(x, y)); sh.closePath();
      for (const z of [-W / 2, W / 2 - 0.035]) { const pl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false }), M(C.yel, { m: 0.3, r: 0.5 })); pl.position.z = z; pl.castShadow = true; B.add(pl); B.add(col(at(new THREE.Object3D(), cx, cy + 0.05, z + 0.017), 0.36, 0.33, 0.03)); }
      const [lx, ly, lt] = pts[N], tx = Math.sin(lt), ty = -Math.cos(lt); // arah gigi = garis singgung
      B.add(at(box(0.12, 0.05, W + 0.04, 0x3a3f55, 0.01, { m: 0.6 }), lx + tx * 0.04, ly + ty * 0.04).rotateZ(Math.atan2(ty, tx)));
      for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), M(0x9aa0ad, { m: 0.7, r: 0.35 })); t.castShadow = true; t.position.set(lx + tx * 0.13, ly + ty * 0.13, -0.32 + i * 0.16); t.quaternion.setFromUnitVectors(Y, new THREE.Vector3(tx, ty, 0)); B.add(t); }
      B.add(at(cyl(0.07, W * 0.55, C.dark, 12, { m: 0.5 }), 0, 0).rotateX(Math.PI / 2)); // engsel
      P.bktC = new THREE.Vector3(cx, cy, 0); }
    P.rams = [ram(V, pin(up, 0.7, 0.3, 0), pin(P.boom, 1.2, -0.12), 0.08), ram(V, pin(P.boom, 1.5, 0.3), pin(P.stick, -0.2, 0.25), 0.07), ram(V, pin(P.stick, 0.2, 0.18), pin(P.bkt, -0.05, 0.3), 0.06)];
    P.st = { b1: 0.45, b2: -1.6, b3: 1.2 }; P.r = 1.6; P.mass = 1.4;
  }
  if (id === "truk") {
    V.add(col(at(box(4.2, 0.3, 1.4, C.dark, 0.08), 0, 0.75), 2.1, 0.15, 0.7));
    const cb = cabin(1.2, 1.25, 1.6, C.ora); at(cb, 1.45, 0.85); V.add(cb); lamps(V, 2.06, 1.1, 0.55);
    P.pipe = at(cyl(0.06, 0.6, C.dark), 0.75, 2.1, -0.75); V.add(P.pipe);
    P.ws = wheels([[-1.4, -0.8], [-1.4, 0.8], [-0.6, -0.8], [-0.6, 0.8], [1.4, -0.8], [1.4, 0.8]], 0.42); P.ws.forEach((w) => V.add(w)); P.front = P.ws.slice(4);
    P.bed = new THREE.Group(); at(P.bed, -1.95, 0.95); V.add(P.bed);
    P.bed.add(at(box(2.7, 0.08, 1.7, C.ora, 0.03), 1.35, 0.04)); const cbx = (x, y, z, hx, hy, hz) => { const o = new THREE.Object3D(); at(o, x, y, z); o.userData.col = [hx, hy, hz]; P.bed.add(o); return o; }; cbx(1.35, -0.2, 0, 1.35, 0.3, 0.85); // lantai tebal: butiran tidak tembus saat truk mengayun
    P.bed.add(at(box(0.08, 1.15, 1.7, C.ora, 0.03), 2.7, 0.6)); cbx(2.84, 0.6, 0, 0.2, 0.6, 0.9);
    for (const z of [-0.85, 0.85]) { P.bed.add(at(box(2.7, 1.15, 0.08, C.ora, 0.03), 1.35, 0.6, z)); cbx(1.35, 0.6, z * 1.165, 1.4, 0.6, 0.2); }
    P.gate = new THREE.Group(); at(P.gate, 0, 1.18); P.bed.add(P.gate); P.gateM = at(box(0.08, 1.15, 1.7, 0xe07a33, 0.03), 0, -0.58); P.gate.add(P.gateM); P.gateC = new THREE.Object3D(); at(P.gateC, -0.14, -0.58, 0); P.gateC.userData.col = [0.2, 0.6, 0.9]; P.gate.add(P.gateC);
    P.piston = at(cyl(0.07, 1, 0xd9dde6, 12, { m: 0.5 }), -0.4, 0.75); P.piston.visible = false; V.add(P.piston);
    grille(V, 2.07, 0.75, 0, 1.0, 0.4, 5); V.add(at(box(0.16, 0.2, 1.7, C.dark, 0.04), 2.12, 0.5)); // gril & bemper
    for (const [x, z] of [[1.4, -0.8], [1.4, 0.8]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.34, 20, 1, true, 0, Math.PI), M(C.dark, { ds: true })); f.rotation.x = Math.PI / 2; f.rotation.y = Math.PI / 2; at(f, x, 0.5, z); V.add(f); }
    V.add(at(cyl(0.2, 0.7, 0xc9ced9, 16, { m: 0.6, r: 0.3 }), 0.4, 0.55, 0.72).rotateZ(Math.PI / 2)); // tangki
    for (const z of [-0.82, 0.82]) mirror(V, 2.0, 1.4, z); beacon(P, V, 1.45, 2.12, 0);
    for (let i = 1; i < 6; i++) P.bed.add(at(box(0.06, 1.15, 0.04, 0xe07a33, 0.01), i * 0.45, 0.6, 0.88)), P.bed.add(at(box(0.06, 1.15, 0.04, 0xe07a33, 0.01), i * 0.45, 0.6, -0.88));
    P.bed.add(at(box(0.5, 0.08, 1.7, C.ora, 0.03), 2.95, 1.2).rotateZ(-0.5)); // pelindung kabin
    P.st = { tilt: 0 }; P.r = 2.1; P.mass = 1.2; P.wheelbase = 2.6;
  }
  if (id === "bul") {
    P.tr = trackPair(2.4); V.add(P.tr);
    V.add(col(at(box(2.2, 0.8, 1.4, C.yel, 0.15), 0, 0.85), 1.1, 0.4, 0.7));
    const cb = cabin(1.0, 1.0, 1.0, C.yel); at(cb, -0.4, 1.25); V.add(cb); lamps(V, 1.1, 1.0, 0.5);
    P.pipe = at(cyl(0.05, 0.5, C.dark), 0.6, 1.5, -0.5); V.add(P.pipe);
    P.blade = new THREE.Group(); at(P.blade, 1.75, 0); V.add(P.blade);
    const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.4, 24, 1, true, Math.PI * 0.78, Math.PI * 0.44), M(C.steel, { m: 0.45, r: 0.35, ds: true })); bl.rotation.x = Math.PI / 2; bl.castShadow = true; at(bl, -0.35, 0.5); P.blade.add(bl);
    P.blade.add(col(at(new THREE.Object3D(), 0.25, 0.45), 0.12, 0.45, 1.2));
    for (const z of [-0.5, 0.5]) { const a = box(1.2, 0.12, 0.12, C.navy, 0.05); at(a, -0.5, 0.6, z); a.rotation.z = -0.25; P.blade.add(a); }
    grille(V, -1.11, 0.85, 0, 1.1, 0.55, 6); beacon(P, cb, 0, 1.06, 0.3);
    rail(V, [[-0.95, 1.25, 0.62], [-0.95, 1.55, 0.62], [0.05, 1.55, 0.62]]);
    P.rip = new THREE.Group(); at(P.rip, -1.25, 0.6); V.add(P.rip); P.rip.add(at(box(0.15, 0.15, 0.9, C.dark, 0.03), -0.2, 0)); const sh = box(0.1, 0.7, 0.1, C.steel, 0.02, { m: 0.5 }); at(sh, -0.3, -0.3); sh.rotation.z = 0.3; P.rip.add(sh);
    P.rams = [ram(V, pin(V, 0.9, 1.15, 0.45), pin(P.blade, -0.2, 0.75, 0.45), 0.06), ram(V, pin(V, 0.9, 1.15, -0.45), pin(P.blade, -0.2, 0.75, -0.45), 0.06)];
    P.st = { bl: 0 }; P.r = 1.7; P.mass = 1.6;
  }
  if (id === "stoom") {
    V.add(col(at(box(2.2, 0.8, 1.5, C.grn, 0.15), -0.4, 0.95), 1.1, 0.4, 0.75));
    const cb = cabin(1.1, 1.0, 1.2, C.grn); at(cb, -0.7, 1.35); V.add(cb);
    P.pipe = at(cyl(0.05, 0.5, C.dark), 0.0, 2.1, -0.55); V.add(P.pipe);
    P.ws = wheels([[-1.2, -0.75], [-1.2, 0.75]], 0.6); P.ws.forEach((w) => V.add(w));
    V.add(at(box(0.9, 0.25, 1.9, C.grn, 0.08), 1.2, 1.3));
    P.drum = new THREE.Group(); at(P.drum, 1.45, 0.62); V.add(P.drum);
    const d = cyl(0.62, 1.7, 0xc9ced9, 32, { m: 0.55, r: 0.3 }); d.rotation.x = Math.PI / 2; P.drum.add(d);
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; const b = box(0.06, 0.03, 1.72, C.steel); at(b, Math.cos(a) * 0.62, Math.sin(a) * 0.62).rotateZ(a); P.drum.add(b); }
    for (const [x, z] of [[-1.25, -0.5], [-1.25, 0.5], [-0.15, -0.5], [-0.15, 0.5]]) V.add(at(box(0.07, 1.1, 0.07, C.dark, 0.02), x, 2.0, z)); V.add(at(box(1.35, 0.08, 1.25, C.grn, 0.04), -0.7, 2.57)); // kanopi
    V.add(at(box(0.1, 0.12, 1.75, C.steel, 0.02, { m: 0.5 }), 2.1, 0.45)); // pengikis
    for (const z of [-0.95, 0.95]) V.add(at(box(0.9, 0.5, 0.08, C.grn, 0.03), 1.45, 1.0, z));
    beacon(P, V, -0.7, 2.62, 0); grille(V, -1.51, 0.95, 0, 1.2, 0.5, 6);
    P.st = {}; P.r = 1.8; P.mass = 1.8;
  }
  if (id === "molen") {
    V.add(col(at(box(4.6, 0.3, 1.4, C.dark, 0.08), 0, 0.75), 2.3, 0.15, 0.7));
    const cb = cabin(1.2, 1.25, 1.6, C.sky); at(cb, 1.7, 0.85); V.add(cb); lamps(V, 2.31, 1.1, 0.55);
    P.pipe = at(cyl(0.06, 0.6, C.dark), 1.0, 2.1, -0.75); V.add(P.pipe);
    P.ws = wheels([[-1.6, -0.8], [-1.6, 0.8], [-0.8, -0.8], [-0.8, 0.8], [1.6, -0.8], [1.6, 0.8]], 0.42); P.ws.forEach((w) => V.add(w)); P.front = P.ws.slice(4);
    P.drumP = new THREE.Group(); at(P.drumP, -0.4, 1.75); P.drumP.rotation.z = 0.2; V.add(P.drumP);
    const prof = []; for (let i = 0; i <= 20; i++) { const u = i / 20; prof.push(new THREE.Vector2(0.2 + Math.sin(u * Math.PI) * 0.72 + u * 0.08, (u - 0.5) * 3.0)); }
    const cnv = document.createElement("canvas"); cnv.width = 256; cnv.height = 64; const x = cnv.getContext("2d"); x.fillStyle = "#f4f6fa"; x.fillRect(0, 0, 256, 64); x.fillStyle = "#ff8a3d"; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 16, 0); x.lineTo(i * 32 + 40, 64); x.lineTo(i * 32 + 24, 64); x.fill(); }
    const tx = new THREE.CanvasTexture(cnv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 1);
    P.drum = new THREE.Mesh(new THREE.LatheGeometry(prof, 36), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.45 })); P.drum.rotation.z = Math.PI / 2; P.drum.castShadow = true; P.drumP.add(P.drum);
    P.chute = at(box(0.9, 0.07, 0.35, C.steel, 0.02, { m: 0.4 }), -2.3, 1.15); P.chute.rotation.z = 0.5; V.add(P.chute);
    grille(V, 2.32, 0.75, 0, 1.0, 0.4, 5); V.add(at(box(0.16, 0.2, 1.7, C.dark, 0.04), 2.37, 0.5));
    for (const z of [-0.82, 0.82]) mirror(V, 2.25, 1.4, z); beacon(P, V, 1.7, 2.12, 0);
    V.add(at(cyl(0.3, 0.9, 0x5aa9e6, 16, { m: 0.3 }), 0.9, 1.35, 0).rotateZ(Math.PI / 2)); // tangki air
    const hop = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.15, 0.5, 14, 1, true), M(C.steel, { ds: true, m: 0.4 })); at(hop, -1.85, 2.45); V.add(hop);
    for (let i = 0; i < 6; i++) V.add(at(box(0.04, 0.04, 0.4, C.steel), -2.0, 0.9 + i * 0.25, 0.6)); V.add(at(box(0.04, 1.5, 0.04, C.steel), -2.0, 1.55, 0.4)); V.add(at(box(0.04, 1.5, 0.04, C.steel), -2.0, 1.55, 0.8));
    for (const x of [-1.6, 0.8]) V.add(at(box(0.15, 0.7, 1.2, C.dark, 0.03), x, 1.2)); // dudukan drum
    P.st = { spin: 0, dr: 0, left: 260 }; P.r = 2.3; P.mass = 1.5; P.wheelbase = 3.2;
  }
  return P;
}

/* ================= crane (tetap) ================= */
function buildCrane(scene) {
  const P = { id: "crane", g: new THREE.Group() }; const G = P.g; at(G, SITE.x + 3, 0, SITE.z - 3); scene.add(G);
  G.add(col(at(box(2, 0.4, 2, C.steel, 0.05), 0, 0.2), 1, 0.2, 1));
  for (let y = 0.4; y < 9; y += 0.6) { G.add(at(box(0.9, 0.08, 0.9, C.yel, 0.02), 0, y)); for (const [dx, dz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) G.add(at(box(0.08, 0.6, 0.08, C.yel, 0.02), dx, y + 0.3, dz)); }
  P.slew = new THREE.Group(); at(P.slew, 0, 9.2); G.add(P.slew);
  P.slew.add(at(box(14, 0.4, 0.6, C.yel, 0.06), 4, 0.2)); for (let x = -2.5; x < 11; x += 0.6) P.slew.add(at(box(0.06, 0.4, 0.06, C.yel), x, 0.2).rotateZ(0.7));
  P.slew.add(at(box(1.4, 0.9, 1.0, C.steel, 0.1), -2.6, 0.0));
  const cb = cabin(0.9, 0.8, 0.8, C.yel); at(cb, 0.6, -0.7, 0.75); P.slew.add(cb);
  P.trolley = at(box(0.6, 0.25, 0.7, 0x555b73, 0.05), 6, -0.1); P.slew.add(P.trolley);
  P.cable = cyl(0.02, 1, 0x333333, 6); scene.add(P.cable);
  P.hook = new THREE.Group(); scene.add(P.hook); P.hook.add(sph(0.14, C.ora));
  const hk = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 8, 20, Math.PI * 1.4), M(C.steel, { m: 0.6, r: 0.3 })); hk.position.y = -0.26; hk.rotation.z = -0.3; P.hook.add(hk);
  P.st = { yaw: 0.6, rad: 6, len: 5, hold: -1, gp: false, sw: 0, sv: 0 };
  return P;
}

/* ================= dunia ================= */
function buildWorld(scene) {
  const W = { statics: [], stars: [] };
  const sky = document.createElement("canvas"); sky.width = 2; sky.height = 256; const g = sky.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#6fc3f4"); gr.addColorStop(0.55, "#c9ecfc"); gr.addColorStop(1, "#f6fcff"); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const st = new THREE.CanvasTexture(sky); st.colorSpace = THREE.SRGBColorSpace; scene.background = st; scene.fog = new THREE.Fog(0xd8f0fc, 55, 260);
  scene.add(new THREE.HemisphereLight(0xdcefff, 0x8a7350, 1.15));
  const sun = new THREE.DirectionalLight(0xfff0d4, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 }); sun.shadow.bias = -0.0006; scene.add(sun); scene.add(sun.target); W.sun = sun;
  // pulau
  const DGP = (() => { const gx0 = DG.x0, gx1 = DG.x0 + (DG.n - 1) * DG.cs, gz0 = DG.z0, gz1 = DG.z0 + (DG.n - 1) * DG.cs; return [new THREE.Plane(new THREE.Vector3(-1, 0, 0), gx0), new THREE.Plane(new THREE.Vector3(1, 0, 0), -gx1), new THREE.Plane(new THREE.Vector3(0, 0, -1), gz0), new THREE.Plane(new THREE.Vector3(0, 0, 1), -gz1)]; })(); const dgClip = (m) => { m.clippingPlanes = DGP; m.clipIntersection = true; return m; };
  const grass = new THREE.Mesh(new THREE.CylinderGeometry(R_ISLAND, R_ISLAND - 1, 1.2, 72), dgClip(texMat("grass", "#7fb862", 38, 40, 900).clone())); grass.position.y = -0.6; grass.receiveShadow = true; scene.add(grass);
  const cliff = new THREE.Mesh(new THREE.ConeGeometry(R_ISLAND - 1, 16, 48), dgClip(M(0x9b7a52, { r: 1 }).clone())); cliff.rotation.x = Math.PI; cliff.position.y = -9.2; scene.add(cliff);
  const patch = (x, z, r, c, sx = 1) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), texMat("p" + c, "#" + c.toString(16).padStart(6, "0"), 34, Math.round(r / 1.5), 500)); m.rotation.x = -Math.PI / 2; m.scale.x = sx; at(m, x, 0.012, z); m.receiveShadow = true; scene.add(m); return m; };
  patch(SITE.x, SITE.z, 9, 0xc9a374, 1.2); patch(MOLD.x, MOLD.z, 5, 0xc9b79a);
  const ring = new THREE.Mesh(new THREE.RingGeometry(DUMP.r - 0.25, DUMP.r, 48), M(C.ora, { e: C.ora, ei: 0.4 })); ring.rotation.x = -Math.PI / 2; at(ring, DUMP.x, 0.03, DUMP.z); scene.add(ring); patch(DUMP.x, DUMP.z, DUMP.r - 0.25, 0xe8c99a);
  // jalan tanah utama (lingkar)
  const lane = new THREE.Mesh(new THREE.RingGeometry(27, 31, 80), texMat("lane", "#c9a878", 30, 30, 1200)); lane.rotation.x = -Math.PI / 2; lane.position.y = 0.01; lane.receiveShadow = true; scene.add(lane);
  // jalan gilas
  roadH = new Float32Array((ROAD.x1 - ROAD.x0) * ROAD.w); for (let i = 0; i < roadH.length; i++) roadH[i] = 0.06 + Math.abs(Math.sin(i * 1.37)) * 0.22 + Math.random() * 0.05;
  W.road = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M(0xffffff, { r: 0.95 }), roadH.length); W.road.receiveShadow = true; W.road.castShadow = true; scene.add(W.road);
  W.stripe = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.02, 0.15), M(0xffffff, { e: 0xffffff, ei: 0.2 }), ROAD.x1 - ROAD.x0); scene.add(W.stripe);
  W.roadDirty = true;
  // tanjakan
  const rampG = new THREE.Shape(); rampG.moveTo(-RAMP.len / 2, 0); rampG.lineTo(-RAMP.len / 2 + RAMP.len * 0.7, RAMP.h); rampG.lineTo(RAMP.len / 2, 0); rampG.closePath();
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(rampG, { depth: RAMP.w, bevelEnabled: false }), M(0xb08a5a, { r: 0.9 })); ramp.castShadow = ramp.receiveShadow = true; at(ramp, RAMP.x, 0, RAMP.z - RAMP.w / 2); scene.add(ramp);
  for (const s of [-1, 1]) prop(scene, cone(), RAMP.x - RAMP.len / 2 - 0.6, RAMP.z + s * (RAMP.w / 2 + 0.4), "cone", 0.3, 0.17, 0.3);
  // cetakan semen
  const mold = new THREE.Group(); at(mold, MOLD.x, 0, MOLD.z); scene.add(mold); W.mold = mold;
  mold.add(col(at(box(MOLD.w, 0.1, MOLD.d, 0xd8c8a8, 0.03), 0, 0.05), MOLD.w / 2, 0.06, MOLD.d / 2));
  for (const s of [-1, 1]) { mold.add(col(at(box(0.12, 0.9, MOLD.d, 0xb89a6a, 0.03), s * MOLD.w / 2, 0.45), 0.08, 0.45, MOLD.d / 2)); mold.add(col(at(box(MOLD.w, 0.9, 0.12, 0xb89a6a, 0.03), 0, 0.45, s * MOLD.d / 2), MOLD.w / 2, 0.45, 0.08)); }
  W.statics.push({ x: MOLD.x, z: MOLD.z, hx: MOLD.w / 2 + 0.1, hz: MOLD.d / 2 + 0.1 });
  // gedung setengah jadi di lokasi crane
  const bld = new THREE.Group(); at(bld, SITE.x - 3, 0, SITE.z - 4); scene.add(bld);
  for (const [x, z] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) bld.add(at(box(0.4, 4, 0.4, 0xd9d4cc, 0.05), x, 2, z));
  bld.add(at(box(4.6, 0.3, 3.6, 0xd9d4cc, 0.05), 0, 4.1)); bld.add(at(box(4.6, 0.3, 3.6, 0xd9d4cc, 0.05), 0, 0.15));
  W.statics.push({ x: SITE.x - 3, z: SITE.z - 4, hx: 2.4, hz: 1.9 });
  W.statics.push({ x: SITE.x + 3, z: SITE.z - 3, hx: 1.1, hz: 1.1 });
  // rumah, pohon, pagar, tong
  const houses = [[-30, -24, C.pink], [-34, 8, C.sky], [30, 16, C.vio], [-10, 34, C.ora], [34, -6, C.yel]];
  for (const [x, z, c] of houses) { const h = new THREE.Group(); at(h, x, 0, z); h.rotation.y = Math.atan2(-x, -z); h.add(at(box(4, 2.6, 3.4, 0xfff6e6, 0.12), 0, 1.3)); const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.8, 4), M(c)); roof.rotation.y = Math.PI / 4; roof.castShadow = true; at(roof, 0, 3.5); h.add(roof); h.add(at(box(0.8, 1.3, 0.1, 0x9b6a3c, 0.05), 0, 0.65, 1.72)); h.add(at(box(0.8, 0.7, 0.08, C.glass, 0.05), 1.2, 1.6, 1.72)); scene.add(h); W.statics.push({ x, z, r: 2.7 }); }
  const rnd = mulberry(7);
  for (let i = 0; i < 46; i++) { const a = rnd() * Math.PI * 2, rr = 36 + rnd() * 8; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (houses.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 5)) continue; W.statics.push({ x, z, r: 0.6, tr: tree(scene, x, z, 0.8 + rnd() * 0.6) }); }
  for (const [x, z] of [[-6, 10], [14, 8], [-14, 4], [2, -18], [24, 4], [-24, 14]]) { W.statics.push({ x, z, r: 0.6, tr: tree(scene, x, z, 1) }); }
  for (let i = 0; i < 10; i++) prop(scene, cone(), ROAD.x0 + 2 + i * 5.3, ROAD.z - ROAD.w / 2 - 0.6, "cone", 0.3, 0.17, 0.3);
  for (const [x, z] of [[SITE.x + 7, SITE.z + 2], [SITE.x + 7.6, SITE.z + 2.6], [QUARRY.x - 8, QUARRY.z + 6]]) { const g = new THREE.Group(); g.add(at(cyl(0.35, 0.9, C.ora), 0, 0.45)); g.add(at(cyl(0.36, 0.12, C.white), 0, 0.6)); prop(scene, g, x, z, "tong", 0.45, 0.35, 0.45); }
  // papan nama
  sign(scene, QUARRY.x + 7, QUARRY.z + 6, "Tambang Pasir"); sign(scene, SITE.x - 7, SITE.z + 5, "Gedung Baru"); sign(scene, ROAD.x0 - 1, ROAD.z - 3.5, "Jalan Baru"); sign(scene, MOLD.x + 3.5, MOLD.z + 2.5, "Cetakan Semen"); sign(scene, DUMP.x + 3.5, DUMP.z + 2.5, "Buang Pasir"); sign(scene, RAMP.x - 5, RAMP.z + 3, "Tanjakan");
  // bintang
  const spots = [[-22, -18], [-12, -2], [0, -28], [14, 10], [RAMP.x + 1, RAMP.z], [26, -24], [-30, 0], [18, 24], [-18, 26], [30, 6], [-4, 14], [8, -20]];
  for (const [x, z] of spots) { const s = starMesh(); at(s, x, 1.1 + groundH(x, z), z); scene.add(s); W.stars.push({ m: s, x, z, got: false }); }

  // ===== corong pasir (silo) untuk mengisi truk =====
  { const g = new THREE.Group(); at(g, SILO.x, 0, SILO.z); scene.add(g);
    for (const [x, z] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) { g.add(at(box(0.22, 4.4, 0.22, C.steel, 0.03, { m: 0.5 }), x, 2.2, z)); if (x < 0) W.statics.push({ x: SILO.x + x, z: SILO.z + z, r: 0.25 }); }
    for (const y of [1.6, 3.2]) for (const s2 of [-1, 1]) { g.add(at(box(4.2, 0.1, 0.1, C.steel, 0.02), 0, y, s2 * 2.1)); }
    const hop = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 0.35, 1.8, 24, 1, true), M(0xc9ced9, { m: 0.6, r: 0.35, ds: true })); at(hop, 0, 4.3); hop.castShadow = true; g.add(hop);
    g.add(at(cyl(1.9, 1.6, 0xd9dde6, 24, { m: 0.6, r: 0.35 }), 0, 6.0)); g.add(at(new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.9, 24), M(0xc9ced9, { m: 0.5 })), 0, 7.25));
    g.add(at(cyl(0.3, 0.6, C.dark, 12), 0, 3.15)); g.add(at(box(4.6, 0.6, 0.06, C.yel, 0.02), 0, 5.6, 1.92));
    const ladder = new THREE.Group(); for (let y = 0.3; y < 6.6; y += 0.35) ladder.add(at(box(0.5, 0.04, 0.04, C.dark), 0, y, 0)); ladder.add(at(box(0.04, 6.6, 0.04, C.dark), -0.25, 3.3)); ladder.add(at(box(0.04, 6.6, 0.04, C.dark), 0.25, 3.3)); at(ladder, 2.25, 0, 0); ladder.rotation.y = Math.PI / 2; g.add(ladder);
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xe3b468, roughness: 1, transparent: true, opacity: 0.85 })); sand.visible = false; g.add(sand); W.siloStream = sand;
    sign(scene, SILO.x + 4.5, SILO.z + 3.2, "Isi Pasir Truk");
    const lane2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.4), texMat("lane", "#c9a878", 30, 30, 1200)); lane2.rotation.x = -Math.PI / 2; at(lane2, SILO.x + 4, 0.015, SILO.z); lane2.receiveShadow = true; scene.add(lane2);
  }
  // ===== gundukan pasir (mesh) =====
  W.mounds = MOUNDS.map((m) => { const prof = []; for (let i = 0; i <= 16; i++) { const u = i / 16, rr = m.r * u, d = 1 - u * u; prof.push(new THREE.Vector2(rr, m.h * d * d)); } prof.reverse(); const g2 = new THREE.LatheGeometry(prof, 40); const pos = g2.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + m.x, z = pos.getZ(i) + m.z; pos.setY(i, pos.getY(i) * (1 + 0.06 * Math.sin(x * 3.1 + z * 2.3))); } g2.computeVertexNormals(); const me = new THREE.Mesh(g2, texMat("sandm", "#d9ab64", 40, 3, 400)); me.receiveShadow = me.castShadow = true; at(me, m.x, 0, m.z); scene.add(me); return me; });
  // ===== tanah galian: permukaan yang bisa berlubang =====
  { const n = DG.n, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; pos[k * 3] = DG.x0 + i * DG.cs; pos[k * 3 + 1] = 0.012; pos[k * 3 + 2] = DG.z0 + j * DG.cs; col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = 1; uv[k * 2] = i / (n - 1) * 7; uv[k * 2 + 1] = j / (n - 1) * 7; if (i < n - 1 && j < n - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const bm = texMat("digsand", "#d9b27a", 34, 12, 500).clone(); bm.vertexColors = true; bm.map.wrapS = bm.map.wrapT = THREE.RepeatWrapping;
    const dm = new THREE.Mesh(g, bm); dm.receiveShadow = true; dm.castShadow = false; dm.frustumCulled = false; scene.add(dm); DG.mesh = dm; }
  // ===== laut, pantai, gunung =====
  { const beach = new THREE.Mesh(new THREE.CylinderGeometry(R_ISLAND + 4, R_ISLAND + 9, 1.4, 72), dgClip(texMat("beach", "#ecd3a0", 25, 30, 300).clone())); beach.position.y = -0.95; beach.receiveShadow = true; scene.add(beach);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 420, 70, 70), dgClip(new THREE.MeshStandardMaterial({ color: 0x2f9bd1, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 }))); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.55; scene.add(sea); W.sea = sea;
    const shallow = new THREE.Mesh(new THREE.RingGeometry(R_ISLAND + 3, R_ISLAND + 12, 72), new THREE.MeshBasicMaterial({ color: 0x8fe0e8, transparent: true, opacity: 0.45, depthWrite: false })); shallow.rotation.x = -Math.PI / 2; shallow.position.y = -0.5; scene.add(shallow); W.foam = shallow;
    const rr = mulberry(21); for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2 + rr() * 0.2, d = 150 + rr() * 50, h = 25 + rr() * 35; const mt = new THREE.Mesh(new THREE.ConeGeometry(20 + rr() * 18, h, 7), M(i % 3 ? 0x6f9a7a : 0x7f8fa6, { r: 1 })); at(mt, Math.cos(a) * d, h / 2 - 3, Math.sin(a) * d); mt.rotation.y = rr() * 3; scene.add(mt); if (h > 45) { const cap = new THREE.Mesh(new THREE.ConeGeometry((20) * 0.35, h * 0.25, 7), M(0xf4f7fb, { r: 1 })); at(cap, mt.position.x, h - 3 - h * 0.12, mt.position.z); scene.add(cap); } }
    // dermaga + perahu
    const pier = new THREE.Group(); at(pier, 0, 0, R_ISLAND + 2); scene.add(pier); for (let i = 0; i < 8; i++) pier.add(at(box(2.4, 0.15, 1.1, 0x9b6a3c, 0.03), 0, 0.05, i * 1.15)); for (let i = 0; i < 8; i += 2) for (const x of [-1.1, 1.1]) pier.add(at(cyl(0.1, 1.6, 0x6b4a2c, 8), x, -0.5, i * 1.15));
    const boat = new THREE.Group(); boat.add(at(box(3.2, 0.7, 1.3, 0xe5484d, 0.25), 0, 0)); boat.add(at(box(1.2, 0.8, 0.9, 0xffffff, 0.1), -0.4, 0.7)); boat.add(at(cyl(0.05, 2, C.dark, 6), 0.6, 1.4)); at(boat, 4, -0.3, R_ISLAND + 9); scene.add(boat); W.boat = boat; }
  // ===== properti proyek =====
  { const office = new THREE.Group(); at(office, SITE.x + 10, 0, SITE.z - 7); office.rotation.y = -0.4; scene.add(office);
    office.add(at(box(5, 2.4, 2.4, 0x3b82c4, 0.05), 0, 1.3)); for (let i = 0; i < 12; i++) office.add(at(box(0.05, 2.3, 2.42, 0x2f6aa3, 0.01), -2.4 + i * 0.44, 1.3)); office.add(at(box(1.1, 0.7, 0.05, 0x9fd3ee, 0.02, { m: 0.6, r: 0.1 }), -1, 1.6, 1.22)); office.add(at(box(0.8, 1.7, 0.05, 0xdfe5ee, 0.02), 1.4, 0.95, 1.22)); office.add(at(box(2.6, 0.5, 0.06, 0xffffff, 0.02), 0, 2.75, 1.22));
    W.statics.push({ x: SITE.x + 10, z: SITE.z - 7, r: 2.6 });
    const wc = at(box(1.1, 2.2, 1.1, 0x2f9bd1, 0.08), SITE.x + 13.5, 1.1, SITE.z - 4); scene.add(wc); W.statics.push({ x: SITE.x + 13.5, z: SITE.z - 4, r: 0.8 });
    for (let i = 0; i < 9; i++) { const p = cyl(0.32, 4, 0x9aa0ad, 16, { m: 0.4 }); p.rotation.z = Math.PI / 2; at(p, SITE.x - 9, 0.32 + Math.floor(i / 4) * 0.55 + (i >= 8 ? 0.55 : 0), SITE.z - 8 + (i % 4) * 0.66 + (Math.floor(i / 4) % 2) * 0.33); scene.add(p); } W.statics.push({ x: SITE.x - 9, z: SITE.z - 7, r: 2.2 });
    for (let k = 0; k < 3; k++) { const pal = new THREE.Group(); at(pal, SITE.x + 4 + k * 1.6, 0, SITE.z + 7); pal.add(at(box(1.2, 0.15, 1.2, 0x9b6a3c, 0.02), 0, 0.08)); for (let y = 0; y < 4; y++) for (let i = 0; i < 3; i++) pal.add(at(box(0.38, 0.18, 1.1, 0xb5523b, 0.02), -0.4 + i * 0.4, 0.26 + y * 0.19)); scene.add(pal); W.statics.push({ x: SITE.x + 4 + k * 1.6, z: SITE.z + 7, r: 0.9 }); }
    // pagar proyek
    const fz = SITE.z + 10.5; for (let i = 0; i < 14; i++) { const x = SITE.x - 12 + i * 1.8; scene.add(at(box(0.08, 1.2, 0.08, C.dark), x, 0.6, fz)); if (i < 13) { scene.add(at(box(1.8, 0.9, 0.03, i % 2 ? C.ora : 0xffffff, 0.01, { t: 0.85 }), x + 0.9, 0.65, fz)); } }
    // pekerja berjalan
    W.workers = []; for (let i = 0; i < 5; i++) { const wk = operator(); wk.scale.setScalar(1.6); const lg = new THREE.Group(); for (const z of [-0.07, 0.07]) lg.add(at(box(0.09, 0.5, 0.09, 0x2b3a67, 0.03), 0, -0.25, z)); wk.add(lg); wk.userData.legs = lg; const ax = [[SITE.x - 6, SITE.z + 2, SITE.x + 2, SITE.z + 6], [QUARRY.x - 6, QUARRY.z + 9, QUARRY.x + 3, QUARRY.z + 11], [MOLD.x - 4, MOLD.z + 4, MOLD.x + 4, MOLD.z + 4], [ROAD.x0 + 4, ROAD.z + 3.5, ROAD.x0 + 20, ROAD.z + 3.5], [SITE.x + 6, SITE.z - 4, SITE.x + 12, SITE.z - 3]][i]; wk.userData.path = ax; wk.userData.ph = i * 1.3; scene.add(wk); W.workers.push(wk); } }
  // ===== tiang listrik berkabel di tepi jalan lingkar =====
  { const poles = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = Math.cos(a) * 32.5, z = Math.sin(a) * 32.5; if (houses.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 4)) continue; const p = cyl(0.12, 6, 0x8a6a4a, 8); at(p, x, 3, z); scene.add(p); const cr = box(1.4, 0.1, 0.1, 0x6b4a2c, 0.02); at(cr, x, 5.6, z); cr.rotation.y = -a; scene.add(cr); poles.push(new THREE.Vector3(x, 5.6, z)); W.statics.push({ x, z, r: 0.3 }); }
    const wireM = new THREE.LineBasicMaterial({ color: 0x333333 }); for (let i = 0; i < poles.length; i++) { const a = poles[i], b = poles[(i + 1) % poles.length]; const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(new THREE.Vector3().lerpVectors(a, b, u).add(new THREE.Vector3(0, -Math.sin(u * Math.PI) * 0.6, 0))); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM)); } }
  // ===== rumput, bunga, pohon cemara (instanced) =====
  { const rr = mulberry(33), ok = (x, z) => { const d = Math.hypot(x, z); if (d > R_ISLAND - 1.5 || (d > 26.5 && d < 31.5)) return false; for (const Z of [QUARRY, SITE, MOLD, DUMP, SILO]) if (Math.hypot(x - Z.x, z - Z.z) < 11) return false; if (Math.abs(z - ROAD.z) < 4 && x > ROAD.x0 - 4 && x < ROAD.x1 + 4) return false; return true; };
    const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.45, 4), new THREE.MeshStandardMaterial({ color: 0x5f9a45, roughness: 1 }), 900); let n = 0; const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), cc = new THREE.Color();
    for (let i = 0; i < 4000 && n < 900; i++) { const x = (rr() - 0.5) * 2 * R_ISLAND, z = (rr() - 0.5) * 2 * R_ISLAND; if (!ok(x, z)) continue; for (let j = 0; j < 3 && n < 900; j++) { ps.set(x + (rr() - 0.5) * 0.4, 0.2, z + (rr() - 0.5) * 0.4); q.setFromEuler(new THREE.Euler((rr() - 0.5) * 0.5, rr() * 3, (rr() - 0.5) * 0.5)); sc.setScalar(0.7 + rr() * 0.7); mx.compose(ps, q, sc); tuft.setMatrixAt(n, mx); tuft.setColorAt(n, cc.setHSL(0.27 + rr() * 0.05, 0.45, 0.32 + rr() * 0.12)); n++; } }
    tuft.count = n; scene.add(tuft);
    const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 260); let m2 = 0; const fc = [0xffffff, 0xffd23f, 0xf28ab2, 0x9b8af2, 0xff6b6b];
    for (let i = 0; i < 3000 && m2 < 260; i++) { const x = (rr() - 0.5) * 2 * R_ISLAND, z = (rr() - 0.5) * 2 * R_ISLAND; if (!ok(x, z)) continue; ps.set(x, 0.3, z); mx.compose(ps, q.identity(), sc.setScalar(1)); fl.setMatrixAt(m2, mx); fl.setColorAt(m2, cc.set(fc[m2 % 5])); m2++; } fl.count = m2; scene.add(fl);
    for (let i = 0; i < 26; i++) { const a = rr() * Math.PI * 2, d = 34 + rr() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d; if (houses.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 5)) continue; const sc2 = 0.9 + rr() * 0.7; const tr = cyl(0.15 * sc2, 1 * sc2, 0x7a5232, 6); at(tr, x, 0.5 * sc2, z); scene.add(tr); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.3 - k * 0.32) * sc2, 1.5 * sc2, 8), M(0x3f8a55, { r: 0.9 })); c.castShadow = true; at(c, x, (1.4 + k * 0.85) * sc2, z); scene.add(c); } W.statics.push({ x, z, r: 0.6 }); } }
  // ===== burung =====
  W.birds = []; for (let i = 0; i < 6; i++) { const b = new THREE.Group(); for (const s2 of [-1, 1]) { const w = box(0.5, 0.03, 0.14, 0x333a4a, 0.01); w.position.x = s2 * 0.25; b.add(w); b.userData[s2] = w; } scene.add(b); b.userData.r = 18 + i * 4; b.userData.ph = i; b.userData.h = 12 + i; W.birds.push(b); }
  // awan
  W.clouds = new THREE.Group(); scene.add(W.clouds);
  for (let i = 0; i < 10; i++) { const cg = new THREE.Group(); for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.5 + rnd(), 14, 10), M(C.white, { r: 1 })); at(s, j * 1.8, rnd(), rnd()); cg.add(s); } cg.position.set(-60 + rnd() * 120, 14 + rnd() * 6, -60 + rnd() * 120); W.clouds.add(cg); }
  return W;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function tree(scene, x, z, s) { const g = new THREE.Group(); at(g, x, 0, z); g.add(at(cyl(0.18 * s, 1.2 * s, 0x9b6a3c, 8), 0, 0.6 * s, 0)); g.add(at(sph(1.1 * s, 0x5fc27a, { r: 0.8 }), 0, 1.7 * s, 0)); g.add(at(sph(0.75 * s, 0x76d18a, { r: 0.8 }), 0.4 * s, 2.3 * s, 0.2)); scene.add(g); g.userData.sw = 0; g.userData.ph = Math.random() * 6; return g; }
// benda ringan yang bisa roboh/menggelinding: o = grup di tanah, cy = tinggi titik tengah, rr = jari-jari saat rebah, r = jari-jari tabrak
function prop(scene, o, x, z, kind, cy, rr, r) { at(o, x, 0, z); const pv = new THREE.Group(); pv.position.y = cy; for (const c of o.children.slice()) { o.remove(c); c.position.y -= cy; pv.add(c); } o.add(pv); scene.add(o); const p = { o, pv, kind, hx: x, hz: z, cy, rr, r, vx: 0, vz: 0, vy: 0, ang: 0, angv: 0, ax: 1, az: 0, st: 0, tm: 0, cool: 0, sc: 1 }; (scene.userData.props ||= []).push(p); return p; }
function cone() { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 16), M(C.ora)); k.castShadow = true; at(k, 0, 0.3); g.add(k); g.add(at(cyl(0.16, 0.08, C.white, 16), 0, 0.33)); g.add(at(box(0.5, 0.05, 0.5, C.ora, 0.02), 0, 0.03)); return g; }
function sign(scene, x, z, text) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 160; const g = cv.getContext("2d");
  g.fillStyle = "#ffd166"; g.beginPath(); g.roundRect(6, 6, 500, 148, 30); g.fill(); g.lineWidth = 10; g.strokeStyle = "#2b3a67"; g.stroke(); g.fillStyle = "#2b3a67"; g.font = "800 64px Baloo, Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 84);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const grp = new THREE.Group(); at(grp, x, 0, z); scene.add(grp);
  grp.add(at(cyl(0.07, 2, 0x9b6a3c, 8), 0, 1));
  const b = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.82), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.7 })); at(b, 0, 2.2); b.castShadow = true; grp.add(b);
  grp.userData.bill = b; scene.userData.signs = (scene.userData.signs || []).concat(grp); (scene.userData.props ||= []).push({ o: grp, pv: grp, kind: "sign", hx: x, hz: z, cy: 1, rr: 0.05, r: 0.5, vx: 0, vz: 0, vy: 0, ang: 0, angv: 0, ax: 1, az: 0, st: 0, tm: 0, cool: 0, sc: 1 });
}
function starMesh() { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.22 : 0.5, a = (i / 10) * Math.PI * 2 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), M(0xffd23f, { e: 0xffb000, ei: 0.5, m: 0.3, r: 0.3 })); m.castShadow = true; return m; }

/* ================= butiran 3D ================= */
function Grains(scene, max) {
  const ps = []; const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), max); im.castShadow = im.receiveShadow = true; im.count = 0; scene.add(im);
  const cell = 0.5, grid = new Map(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cc = new THREE.Color(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  const inv = new THREE.Matrix4(), lp = new THREE.Vector3(), tmp = new THREE.Vector3();
  return {
    ps,
    recycle() { for (let i = 0; i < ps.length; i++) { const p = ps[i]; if (!p.held && !p.vx && !p.vz && Math.hypot(p.x - DUMP.x, p.z - DUMP.z) < DUMP.r + 1) { ps.splice(i, 1); for (let j = i; j < ps.length; j++) ps[j].k = j; return true; } } return false; },
    add(x, y, z, r, c, vx = 0, vy = 0, vz = 0) { if (ps.length < max) ps.push({ x, y, z, vx, vy, vz, r, c, k: ps.length }); },
    step(dt, cols) {
      const sub = 2, h = dt / sub;
      for (let s = 0; s < sub; s++) {
        grid.clear();
        for (const p of ps) { if (p.held) continue; p.vy -= 9.8 * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; const key = ((p.x / cell) | 0) * 73856093 ^ ((p.y / cell) | 0) * 19349663 ^ ((p.z / cell) | 0) * 83492791; let a = grid.get(key); if (!a) grid.set(key, (a = [])); a.push(p); }
        for (const p of ps) {
          if (p.held) continue;
          const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
            const a = grid.get(((cx + i) | 0) * 73856093 ^ ((cy + j) | 0) * 19349663 ^ ((cz + k) | 0) * 83492791); if (!a) continue;
            for (const o of a) { if (o.k <= p.k || o.held) continue; const dx = o.x - p.x, dy = o.y - p.y, dz = o.z - p.z, m = p.r + o.r, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= m * m || d2 < 1e-8) continue; const d = Math.sqrt(d2), ov = (m - d) / 2, nx = dx / d, ny = dy / d, nz = dz / d; p.x -= nx * ov; p.y -= ny * ov; p.z -= nz * ov; o.x += nx * ov; o.y += ny * ov; o.z += nz * ov; const rv = (o.vx - p.vx) * nx + (o.vy - p.vy) * ny + (o.vz - p.vz) * nz; { const tx = (o.vx - p.vx) - rv * nx, tz = (o.vz - p.vz) - rv * nz; p.vx += tx * 0.12; p.vz += tz * 0.12; o.vx -= tx * 0.12; o.vz -= tz * 0.12; } if (rv < 0) { const j2 = rv * 0.6; p.vx += j2 * nx; p.vy += j2 * ny; p.vz += j2 * nz; o.vx -= j2 * nx; o.vy -= j2 * ny; o.vz -= j2 * nz; } }
          }
          // OBB
          for (const c of cols) {
            if (Math.abs(p.x - c.cx) > c.rad + p.r || Math.abs(p.z - c.cz) > c.rad + p.r || Math.abs(p.y - c.cy) > c.rad + p.r) continue;
            lp.set(p.x, p.y, p.z).applyMatrix4(c.inv);
            const hx = c.h[0] + p.r, hy = c.h[1] + p.r, hz = c.h[2] + p.r;
            if (Math.abs(lp.x) < hx && Math.abs(lp.y) < hy && Math.abs(lp.z) < hz) {
              const dxp = hx - Math.abs(lp.x), dyp = hy - Math.abs(lp.y), dzp = hz - Math.abs(lp.z);
              if (dxp < dyp && dxp < dzp) lp.x = Math.sign(lp.x) * hx; else if (dyp < dzp) lp.y = Math.sign(lp.y) * hy; else lp.z = Math.sign(lp.z) * hz;
              tmp.copy(lp).applyMatrix4(c.mat); const ox = tmp.x - p.x, oy = tmp.y - p.y, oz = tmp.z - p.z;
              p.x = tmp.x; p.y = tmp.y; p.z = tmp.z; const L = Math.hypot(ox, oy, oz) || 1, nx = ox / L, ny = oy / L, nz = oz / L;
              const vn = p.vx * nx + p.vy * ny + p.vz * nz; if (vn < 0) { p.vx -= vn * nx; p.vy -= vn * ny; p.vz -= vn * nz; }
              if (c.v) { p.vx += (c.v.x - p.vx) * 0.25; p.vz += (c.v.z - p.vz) * 0.25; if (ny > 0.5) p.vy = Math.max(p.vy, c.v.y); }
              p.vx *= 0.9; p.vz *= 0.9;
            }
          }
          const g = groundH(p.x, p.z); if (p.y < g + p.r) { p.y = g + p.r; if (p.vy < 0) p.vy = 0; p.vx *= 0.6; p.vz *= 0.6; if (p.vx * p.vx + p.vz * p.vz < 0.01) p.vx = p.vz = 0; }
          const rr = Math.hypot(p.x, p.z); if (rr > R_ISLAND - 1) { p.x *= (R_ISLAND - 1) / rr; p.z *= (R_ISLAND - 1) / rr; }
        }
      }
      im.count = ps.length;
      for (let i = 0; i < ps.length; i++) { const p = ps[i]; pos.set(p.x, p.y, p.z); sc.setScalar(p.r * 1.12); q.setFromEuler(e.set(i, i * 2, i * 3)); mtx.compose(pos, q, sc); im.setMatrixAt(i, mtx); im.setColorAt(i, cc.set(p.c)); }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    },
  };
}
function collidersOf(root, vel) {
  const out = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (!o.userData.col) return; const mat = o.matrixWorld.clone(); const s = new THREE.Vector3(); mat.decompose(new THREE.Vector3(), new THREE.Quaternion(), s); const h = o.userData.col; const c = new THREE.Vector3().setFromMatrixPosition(mat); out.push({ mat, inv: mat.clone().invert(), h, cx: c.x, cy: c.y, cz: c.z, rad: Math.hypot(...h) + 0.1, v: vel }); });
  return out;
}

/* ================= asap ================= */
function Puffs(scene) {
  const pool = []; const geo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 1, depthWrite: false })); m.visible = false; m.scale.setScalar(0.001); scene.add(m); pool.push({ m, life: 0 }); }
  return {
    emit(p, c, vy = 1, s = 0.12) { const o = pool.find((x) => x.life <= 0); if (!o) return; o.life = 1; o.m.visible = true; o.m.position.copy(p); o.m.material.color.set(c); o.v = new THREE.Vector3((Math.random() - 0.5) * 0.6, vy * (0.7 + Math.random() * 0.6), (Math.random() - 0.5) * 0.6); o.s = s; o.m.scale.setScalar(s); },
    step(dt) { for (const o of pool) if (o.life > 0) { o.life -= dt * 0.8; o.m.position.addScaledVector(o.v, dt); o.m.scale.setScalar(o.s * (1 + (1 - o.life) * 2.5)); o.m.material.opacity = Math.max(0, o.life) * 0.5; if (o.life <= 0) o.m.visible = false; } },
  };
}

/* ================= ekspor ================= */
export function createWorld(cv, id, hooks) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(matchMedia("(pointer:coarse)").matches ? 1.5 : 1.75, devicePixelRatio)); renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); const W = buildWorld(scene);
  try { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 16, 8), new THREE.MeshBasicMaterial({ map: scene.background, side: THREE.BackSide }))); const gnd = new THREE.Mesh(new THREE.CircleGeometry(49, 16), new THREE.MeshBasicMaterial({ color: 0x8a7350 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; es.add(gnd); scene.environment = pm.fromScene(es, 0.04).texture; scene.environmentIntensity = 0.55; } catch (e) {} const puffs = Puffs(scene);
  const MARKS = 500, marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x5a4128, transparent: true, opacity: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MARKS); marks.count = 0; scene.add(marks); let mi = 0; const mm = new THREE.Matrix4(), mq = new THREE.Quaternion(), ms = new THREE.Vector3(), mp = new THREE.Vector3(), me = new THREE.Euler();
  function mark(x, z, yaw, w) { mp.set(x, groundH(x, z) + 0.02, z); mq.setFromEuler(me.set(-Math.PI / 2, 0, yaw, "YXZ")); me.set(-Math.PI / 2, 0, 0); mq.setFromEuler(new THREE.Euler(0, yaw, 0)).multiply(new THREE.Quaternion().setFromEuler(me)); ms.set(0.45, w, 1); mm.compose(mp, mq, ms); marks.setMatrixAt(mi, mm); mi = (mi + 1) % MARKS; marks.count = Math.min(MARKS, marks.count + 1); marks.instanceMatrix.needsUpdate = true; }
  const cam = new THREE.PerspectiveCamera(52, 1.6, 0.1, 420);
  const grains = Grains(scene, 1100);
  const rnd = mulberry(11);
  // gundukan pasir + batu di tambang
  for (const [px, pz, n] of [[QUARRY.x, QUARRY.z, 300], [QUARRY.x + 5, QUARRY.z - 4, 240], [QUARRY.x - 4, QUARRY.z + 3, 160]]) for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 2.0; grains.add(px + Math.cos(a) * r, groundH(px + Math.cos(a) * r, pz + Math.sin(a) * r) + 0.15 + rnd() * 0.9 * (1 - r / 2.2), pz + Math.sin(a) * r, 0.12 + rnd() * 0.04, ["#e9b86a", "#d9a352", "#f2c77e"][i % 3]); }
  for (let i = 0; i < 14; i++) grains.add(QUARRY.x + 9 + rnd() * 5, 0.5, QUARRY.z + 6 + rnd() * 5, 0.32 + rnd() * 0.1, ["#9aa0b4", "#8a90a4", "#b0b5c4"][i % 3]);
  // kendaraan: parkir semua; yang dipilih aktif
  // penanda tujuan untuk truk: panah kuning melayang
  const goal = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 14), new THREE.MeshStandardMaterial({ color: 0xffc94a, emissive: 0xffa000, emissiveIntensity: 0.7, roughness: 0.4 })); goal.rotation.x = Math.PI; goal.visible = false; scene.add(goal);
  const SPAWN = { eks: [QUARRY.x + 6, QUARRY.z + 1, Math.PI], truk: [QUARRY.x + 10, QUARRY.z - 5, Math.PI * 0.9], bul: [QUARRY.x + 4, QUARRY.z + 9, 0], stoom: [ROAD.x0 - 3, ROAD.z, 0], molen: [MOLD.x + 6, MOLD.z + 1, 0], crane: [SITE.x + 3, SITE.z - 3, 0] };
  const veh = {};
  for (const k of ["eks", "truk", "bul", "stoom", "molen"]) { const P = buildVehicle(k); const [x, z, yaw] = SPAWN[k]; P.x = x; P.z = z; P.yaw = yaw; P.speed = 0; P.rot = 0; scene.add(P.g); veh[k] = P; place(P); }
  if (id === "truk") { const T = veh.truk; T.g.updateMatrixWorld(true); const lv = new THREE.Vector3(); for (let i = 0; i < 95; i++) { lv.set(0.3 + (i % 8) * 0.28, 0.3 + Math.floor(i / 40) * 0.26, -0.6 + (Math.floor(i / 8) % 5) * 0.3).applyMatrix4(T.bed.matrixWorld); grains.add(lv.x, lv.y, lv.z, 0.13, ["#e9b86a", "#d9a352", "#f2c77e"][i % 3]); } } // truk mulai dengan muatan supaya langsung bisa dijungkit
  const crane = buildCrane(scene);
  const blocks = []; const bcols = [C.pink, C.sky, C.ora, C.grn, C.vio, C.yel];
  for (let i = 0; i < 6; i++) { const w = 1.0 + (i % 3) * 0.4, hh = 0.6 + (i % 2) * 0.5; const m = box(w, hh, 1.0, bcols[i], 0.08); scene.add(m); blocks.push({ m, x: SITE.x + 6 + (i % 3) * 1.8, z: SITE.z + 2 + Math.floor(i / 3) * 1.6, y: 0, w, h: hh, d: 1.0, vy: 0 }); }
  const P = id === "crane" ? crane : veh[id]; globalThis.__ab = { P, AUTO: null, veh, THREE, grains };
  function place(P) { const y = Math.max(groundH(P.x + Math.cos(P.yaw) * 1.2, P.z - Math.sin(P.yaw) * 1.2), groundH(P.x - Math.cos(P.yaw) * 1.2, P.z + Math.sin(P.yaw) * 1.2)); const yf = groundH(P.x + Math.cos(P.yaw) * 1.3, P.z - Math.sin(P.yaw) * 1.3), yb = groundH(P.x - Math.cos(P.yaw) * 1.3, P.z + Math.sin(P.yaw) * 1.3); P.y = (yf + yb) / 2; P.pitch = Math.atan2(yf - yb, 2.6); const sx = Math.sin(P.yaw) * 0.8, sz = Math.cos(P.yaw) * 0.8; const yl = groundH(P.x - sx, P.z - sz), yr = groundH(P.x + sx, P.z + sz); P.groll = Math.atan2(yr - yl, 1.6); P.g.position.set(P.x, P.y + (P.sy || 0), P.z); P.g.rotation.set(0, P.yaw, 0); P.g.rotateZ(P.pitch + (P.sp || 0)); P.g.rotateX(P.groll + (P.sr || 0)); }
  // statis: kendaraan parkir jadi penghalang
  const statics = W.statics;
  // kamera
  let zoom = 1, camYaw = 0, camPitch = 0.42, drag = null, focus = new THREE.Vector3(P.x ?? SITE.x, 0, P.z ?? SITE.z), camPos = null, shake = 0;
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw: camYaw, pitch: camPitch }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => { if (!drag) return; camYaw = drag.yaw - (e.clientX - drag.x) / 200; camPitch = Math.max(0.12, Math.min(1.2, drag.pitch + (e.clientY - drag.y) / 300)); });
  const up = () => (drag = null); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  function resize() { const w = cv.clientWidth || 800, h = cv.clientHeight || 500; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  resize(); const ro = new ResizeObserver(resize); ro.observe(cv);
  // kualitas grafis: auto (turun sendiri kalau lambat) / low / high
  let Q = (() => { try { return localStorage.getItem("ab.q") || "auto"; } catch (e) { return "auto"; } })(), low = false, fpsT = 0, fpsN = 0;
  function applyQ(l) { low = l; renderer.setPixelRatio(l ? 1 : Math.min(matchMedia("(pointer:coarse)").matches ? 1.5 : 1.75, devicePixelRatio)); renderer.shadowMap.enabled = !l; W.sun.castShadow = !l; scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true)); }); resize(); }
  if (Q === "low") applyQ(true);
  let last = performance.now(), t = 0, smoke = 0, wasMv = false, squash = 0, stars = 0, flatPrev = -1;
  const v3 = new THREE.Vector3();

  // fisika kendaraan: massa, gaya mesin, rem, hambatan gulir, gravitasi di tanjakan, setir Ackermann (roda) / diferensial (rantai), suspensi pegas-peredam
  const SPEC = { eks: { max: 3.2, acc: 2.2, brake: 6, turn: 0.9, tr: 1 }, bul: { max: 3.6, acc: 2.6, brake: 6, turn: 0.95, tr: 1 }, truk: { max: 7.5, acc: 3.2, brake: 7, wb: 2.6 }, molen: { max: 6.5, acc: 2.8, brake: 7, wb: 3.2 }, stoom: { max: 3.0, acc: 1.8, brake: 5, wb: 2.6 } };
  // ===== tabrakan realistis: kendaraan saling dorong, benda ringan roboh, pohon bergoyang, pekerja menghindar/terpental =====
  const MASS = { eks: 1.7, bul: 2.2, truk: 2.0, molen: 1.8, stoom: 3.0 };
  const cmsg = { t: 0, s: "" }, AXV = new THREE.Vector3(), QT = new THREE.Quaternion(), QY = new THREE.Quaternion();
  function dustAt(x, y, z, n, c, sz) { for (let i = 0; i < n; i++) { v3.set(x + (Math.random() - 0.5) * 0.7, y, z + (Math.random() - 0.5) * 0.7); puffs.emit(v3, c, 0.5 + Math.random() * 0.9, sz); } }
  function shove(P, o, nx, nz) { // P menabrak o; nx,nz = arah dari P ke o
    const pvx = Math.cos(P.yaw) * P.speed, pvz = -Math.sin(P.yaw) * P.speed, vn = pvx * nx + pvz * nz; if (vn < 0.1) return;
    const mp = MASS[P.id] || 2, mo = MASS[o.id] || 2, j = vn * 1.15 * mp / (mp + mo);
    o.sx = nx * j; o.sz = nz * j; const rx = P.x - o.x, rz = P.z - o.z; o.syaw = (o.syaw || 0) + (rz * nx - rx * nz) * j * 0.05 / mo;
  }
  function clampStat(x, z, rad) { for (const o of statics) { if (o.r) { const d = Math.hypot(x - o.x, z - o.z) || 1e-3, mm = o.r + rad * 0.8; if (d < mm) { x = o.x + (x - o.x) / d * mm; z = o.z + (z - o.z) / d * mm; } } else { const dx = x - o.x, dz = z - o.z, px = o.hx + rad * 0.7 - Math.abs(dx), pz = o.hz + rad * 0.7 - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) x += Math.sign(dx) * px; else z += Math.sign(dz) * pz; } } } return [x, z]; }
  const trees = statics.filter((o) => o.tr).map((o) => o.tr), props = scene.userData.props || [];
  function propStep(p, dt) {
    const o = p.o; p.cool -= dt; if (p.st === 0) return;
    if (p.st === 3) { p.tm += dt; o.scale.setScalar(Math.max(0.001, 1 - p.tm / 0.3)); if (p.tm >= 0.3) { o.position.set(p.hx, 0, p.hz); p.pv.quaternion.identity(); if (p.kind !== "sign") p.pv.position.y = p.cy; p.ang = 0; p.angv = 0; p.vx = p.vz = p.vy = 0; p.st = 4; p.tm = 0; } return; }
    if (p.st === 4) { p.tm += dt; const k = Math.min(1, p.tm / 0.35); o.scale.setScalar(k < 1 ? Math.max(0.001, k * (1 + 0.3 * Math.sin(k * Math.PI))) : 1); if (k >= 1) { p.st = 0; o.scale.setScalar(1); } return; }
    if (p.st === 2) { p.tm += dt; if (p.tm > 25) { p.st = 3; p.tm = 0; } if (p.kind === "sign") return; }
    if (p.kind === "sign") {
      p.angv += 6.5 * Math.sin(p.ang + 0.15) * dt; p.ang += p.angv * dt;
      if (p.ang >= 1.45) { p.ang = 1.45; if (p.angv > 1.4) { hooks.crash?.("sign", Math.min(0.8, p.angv * 0.12)); dustAt(o.position.x + p.ax * 1.5, 0.1, o.position.z + p.az * 1.5, 3, 0xcdb890, 0.2); p.angv = -p.angv * 0.28; } else { p.angv = 0; p.st = 2; p.tm = 0; } }
      o.quaternion.setFromAxisAngle(AXV.set(p.ax, 0, p.az), p.ang); return;
    }
    const fy = Math.max(0, groundH(o.position.x, o.position.z)); p.vy -= 9.8 * dt; o.position.y += p.vy * dt;
    if (o.position.y <= fy) { o.position.y = fy; if (p.vy < -1.5) { hooks.crash?.(p.kind, Math.min(0.55, -p.vy * 0.12)); p.vy *= -0.32; } else p.vy = 0; }
    const air = o.position.y > fy + 0.03, f = Math.exp(-(air ? 0.15 : p.kind === "tong" && p.ang >= 1.5 ? 1.4 : 2.4) * dt); p.vx *= f; p.vz *= f; o.position.x += p.vx * dt; o.position.z += p.vz * dt;
    if (p.ang < Math.PI / 2) { p.ang = Math.min(Math.PI / 2, p.ang + p.angv * dt); p.pv.quaternion.setFromAxisAngle(AXV.set(p.ax, 0, p.az), p.ang); }
    else if (p.kind === "tong") { const v = Math.hypot(p.vx, p.vz); if (v > 0.02) p.pv.quaternion.premultiply(QT.setFromAxisAngle(AXV.set(p.vz / v, 0, -p.vx / v), v * dt / p.rr)); }
    const a = Math.min(p.ang, Math.PI / 2); p.pv.position.y = p.cy * Math.cos(a) + p.rr * Math.sin(a);
    const rr = Math.hypot(o.position.x, o.position.z); if (rr > R_ISLAND - 1.5) { p.st = 3; p.tm = 0; return; }
    if (!air && p.ang >= Math.PI / 2 - 0.01 && Math.hypot(p.vx, p.vz) < 0.06 && p.st === 1) { p.st = 2; p.tm = 0; }
  }
  function workerInit(w) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"); g.fillStyle = "#ffd166"; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = "#2b3a67"; g.stroke(); g.fillStyle = "#2b3a67"; g.font = "800 40px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", 32, 35);
    const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true })); bub.scale.setScalar(0.42); bub.position.y = 0.95; bub.visible = false; w.add(bub);
    const ring = new THREE.Group(); ring.position.y = 0.72; ring.visible = false; for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xffd166 })); st.position.set(Math.cos(i * 2.094) * 0.22, 0, Math.sin(i * 2.094) * 0.22); ring.add(st); } w.add(ring);
    w.userData.k = { ox: 0, oz: 0, vx: 0, vz: 0, st: 0, tm: 0, ax: 0, az: 0, y: 0, vy: 0, tilt: 0, nx: 1, nz: 0, bub, ring, yaw: 0, al: 0 };
  }
  function workerStep(w, dt) {
    const u = w.userData; if (!u.k) workerInit(w); const k = u.k, [x0, z0, x1, z1] = u.path, uu = (Math.sin(t * 0.25 + u.ph) + 1) / 2, du = Math.cos(t * 0.25 + u.ph), px = x0 + (x1 - x0) * uu, pz = z0 + (z1 - z0) * uu;
    const hasP = P !== crane && P.vel && P.r, vsp = hasP ? P.speed : 0;
    if (k.st === 0) {
      let wx = px + k.ox, wz = pz + k.oz, dvx = 0, dvz = 0, alert = false;
      if (hasP && Math.abs(vsp) > 0.4) {
        const sg = Math.sign(vsp), fx = Math.cos(P.yaw) * sg, fz = -Math.sin(P.yaw) * sg, rx = wx - P.x, rz = wz - P.z, along = rx * fx + rz * fz, lat = rx * -fz + rz * fx;
        if (along > -P.r * 0.6 && along < P.r + 2.2 + Math.abs(vsp) * 1.1 && Math.abs(lat) < P.r + 1.3) { alert = true; const sd = lat === 0 ? 1 : Math.sign(lat); dvx = -fz * sd * 4; dvz = fx * sd * 4; }
      }
      if (!alert) { const m = Math.hypot(k.ox, k.oz); if (m > 0.05) { dvx = -k.ox / m * 1.6; dvz = -k.oz / m * 1.6; } }
      k.al = alert ? 0.5 : Math.max(0, k.al - dt); k.vx += (dvx - k.vx) * Math.min(1, dt * 10); k.vz += (dvz - k.vz) * Math.min(1, dt * 10); k.ox += k.vx * dt; k.oz += k.vz * dt; wx = px + k.ox; wz = pz + k.oz;
      if (hasP && Math.abs(vsp) > 0.8 && !AUTO.on) { const dx = wx - P.x, dz = wz - P.z, d = Math.hypot(dx, dz) || 1, mm = P.r * 0.85 + 0.35; if (d < mm && (P.vel.x * dx + P.vel.z * dz) / d > 0.4) { // kena!
        const sp = Math.min(9, Math.abs(vsp)); k.st = 1; k.tm = 0; k.ax = wx; k.az = wz; k.nx = dx / d; k.nz = dz / d; k.vx = k.nx * sp * 1.1 + P.vel.x * 0.4; k.vz = k.nz * sp * 1.1 + P.vel.z * 0.4; k.vy = 2.2 + sp * 0.35; k.y = 0; k.tilt = 0; k.yaw = w.rotation.y;
        P.speed *= 0.55; hooks.crash?.("worker", Math.min(1, 0.3 + sp / 8)); shake = Math.max(shake, 0.25); cmsg.t = 3.5; cmsg.s = "😮 Aduh! Pekerjanya terjatuh. Pelan-pelan dekat orang ya!"; dustAt(wx, 0.1, wz, 4, 0xcdb890, 0.2); } }
      else if (hasP && Math.abs(vsp) > 0.05) { const dx = wx - P.x, dz = wz - P.z, d = Math.hypot(dx, dz) || 1; if (d < P.r * 0.85 + 0.3) { k.ox += dx / d * 2 * dt; k.oz += dz / d * 2 * dt; } }
      if (k.st === 0) { const mvx = k.vx + (x1 - x0) * 0.0, moving = alert || Math.hypot(k.ox, k.oz) > 0.1; w.position.set(wx, 0.5, wz); w.rotation.set(0, alert ? Math.atan2(-k.vz, k.vx) - Math.PI / 2 : Math.atan2(-(z1 - z0) * Math.sign(du), (x1 - x0) * Math.sign(du)) - Math.PI / 2, 0); w.quaternion.setFromEuler(w.rotation); w.userData.legs.children.forEach((l, j) => (l.rotation.x = Math.sin(t * (alert ? 12 : 6) + j * Math.PI) * (alert ? 0.7 : 0.4))); k.bub.visible = alert; k.ring.visible = false; k.bub.position.y = 0.95 + Math.sin(t * 14) * 0.03; return; }
    }
    // jatuh, berbaring, bangun
    k.tm += dt; k.bub.visible = false;
    if (k.st === 1) {
      k.vy -= 9.8 * dt; k.y += k.vy * dt; if (k.y <= 0) { k.y = 0; if (k.vy < -1.5) { k.vy *= -0.3; hooks.crash?.("worker", 0.25); } else k.vy = 0; }
      const f = Math.exp(-(k.y > 0.02 ? 0.3 : 4.5) * dt); k.vx *= f; k.vz *= f; k.ax += k.vx * dt; k.az += k.vz * dt; k.tilt = Math.min(1.5, k.tilt + dt * 7);
      if (k.tm > 1.9) { k.st = 2; k.tm = 0; }
    } else { k.tilt = Math.max(0, 1.5 * (1 - k.tm / 0.55)) + Math.sin(Math.min(1, k.tm / 0.55) * Math.PI) * 0.12; if (k.tm >= 0.55) { k.st = 0; k.tilt = 0; k.ox = k.ax - px; k.oz = k.az - pz; k.vx = k.vz = 0; } }
    w.position.set(k.ax, 0.5 * Math.cos(k.tilt) + 0.3 * Math.sin(k.tilt) + k.y, k.az);
    QY.setFromAxisAngle(AXV.set(0, 1, 0), k.yaw); QT.setFromAxisAngle(AXV.set(k.nz, 0, -k.nx), k.tilt); w.quaternion.copy(QT).multiply(QY);
    w.userData.legs.children.forEach((l) => (l.rotation.x = k.st === 1 ? 0.5 : 0));
    k.ring.visible = k.st === 1 && k.tm > 0.5; if (k.ring.visible) k.ring.rotation.y = t * 6;
  }
  function propHits() {
    if (P === crane || !P.vel || !P.r || AUTO.on) return; // mode otomatis tidak merobohkan apa-apa
    for (const p of props) {
      if (p.st >= 3 || p.cool > 0 || (p.kind === "sign" && p.st !== 0)) continue;
      const px = p.o.position.x, pz = p.o.position.z, dx = px - P.x, dz = pz - P.z, d = Math.hypot(dx, dz) || 1e-3, mm = P.r * 0.85 + p.r; if (d > mm) continue;
      const nx = dx / d, nz = dz / d, vn = P.vel.x * nx + P.vel.z * nz - (p.vx * nx + p.vz * nz); if (vn < 0.25) continue;
      const sp = Math.min(9, vn); p.cool = 0.12; p.tm = 0;
      if (p.kind === "sign") { p.st = 1; p.ang = 0.02; p.angv = 1.1 + sp * 0.35; p.ax = nz; p.az = -nx; }
      else { const vv = sp * (p.kind === "cone" ? 0.9 : 0.7); p.vx = nx * vv + P.vel.x * 0.2; p.vz = nz * vv + P.vel.z * 0.2; p.vy = p.kind === "cone" ? 1.2 + sp * 0.2 : 0.6 + sp * 0.1; if (p.ang < Math.PI / 2) { p.ax = nz; p.az = -nx; p.angv = 3 + sp * 0.8; } p.st = 1; }
      P.speed *= p.kind === "tong" ? 0.82 : p.kind === "sign" ? 0.87 : 0.95;
      hooks.crash?.(p.kind, Math.min(1, 0.2 + sp / 7)); dustAt(px, 0.15, pz, p.kind === "cone" ? 2 : 4, 0xcdb890, 0.2); shake = Math.max(shake, Math.min(0.35, 0.05 + sp * 0.03));
    }
  }
  function collideStep(dt) {
    propHits(); for (const p of props) propStep(p, dt);
    for (const tg of trees) { const u = tg.userData; u.sw *= Math.exp(-1.7 * dt); const a = u.sw * Math.sin(t * 10 + u.ph) + 0.012 * Math.sin(t * 0.8 + u.ph), dx = u.dx ?? 1, dz = u.dz ?? 0; tg.rotation.x = dz * a; tg.rotation.z = -dx * a; }
    for (const V of Object.values(veh)) if (V !== P && (V.sx || V.sz || V.syaw)) { // kendaraan yang terdorong meluncur dan berputar pelan
      const f = Math.exp(-3 * dt); V.sx = (V.sx || 0) * f; V.sz = (V.sz || 0) * f; V.syaw = (V.syaw || 0) * Math.exp(-4 * dt);
      if (Math.hypot(V.sx, V.sz) < 0.03) V.sx = V.sz = 0; if (Math.abs(V.syaw) < 0.01) V.syaw = 0;
      const [cx, cz] = clampStat(V.x + V.sx * dt, V.z + V.sz * dt, V.r); V.x = cx; V.z = cz; V.yaw += V.syaw * dt; place(V);
    }
    W.workers.forEach((w) => workerStep(w, dt));
  }

  function drive(P, inp, dt) {
    const S = SPEC[P.id], thr = inp.y || 0, steer = inp.x || 0, m = (P.mass || 1) * (1 + (P.load || 0) * 0.0025);
    // gaya dorong → percepatan (lebih berat = lebih lambat)
    const target = thr * S.max, braking = thr && Math.sign(thr) !== Math.sign(P.speed) && Math.abs(P.speed) > 0.2;
    const a = braking ? S.brake : thr ? S.acc / m : 1.2 + (S.tr ? 2.5 : 0); // tanpa gas: hambatan gulir (rantai lebih besar)
    P.speed += clamp(target - P.speed, -a * dt, a * dt);
    P.speed -= 9.8 * Math.sin(P.pitch || 0) * dt * (S.tr ? 0.25 : 0.5); // tanjakan memperlambat, turunan mempercepat
    // setir
    P.steerA = (P.steerA || 0) + (steer * 0.55 - (P.steerA || 0)) * Math.min(1, dt * 6);
    let yawRate;
    if (S.tr) yawRate = steer * S.turn * (Math.abs(P.speed) < 0.3 ? 1 : 0.75) * (P.speed < -0.1 ? -1 : 1);
    else yawRate = (P.speed / S.wb) * Math.tan(P.steerA);
    P.yaw -= yawRate * dt; P.front?.forEach((w) => (w.rotation.y = -P.steerA));
    let nx = P.x + Math.cos(P.yaw) * P.speed * dt, nz = P.z - Math.sin(P.yaw) * P.speed * dt;
    const obs = statics.concat(Object.values(veh).filter((o) => o !== P).map((o) => ({ x: o.x, z: o.z, r: o.r, v: o })));
    let hit = false, ho = null;
    for (const o of obs) {
      if (o.r) { const d = Math.hypot(nx - o.x, nz - o.z) || 1e-3, mm = o.r + P.r * 0.8; if (d < mm) {
        if (o.v) { const mp = MASS[P.id] || 2, mo = MASS[o.v.id] || 2, dep = mm - d, ux = (nx - o.x) / d, uz = (nz - o.z) / d, fp = mo / (mp + mo); nx += ux * dep * fp; nz += uz * dep * fp; o.v.x -= ux * dep * (1 - fp); o.v.z -= uz * dep * (1 - fp); shove(P, o.v, -ux, -uz); }
        else { nx = o.x + (nx - o.x) / d * mm; nz = o.z + (nz - o.z) / d * mm; }
        hit = true; ho = o; } }
      else { const dx = nx - o.x, dz = nz - o.z, px = o.hx + P.r * 0.7 - Math.abs(dx), pz = o.hz + P.r * 0.7 - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) nx += Math.sign(dx) * px; else nz += Math.sign(dz) * pz; hit = true; ho = o; } }
    }
    const rr = Math.hypot(nx, nz); if (rr > R_ISLAND - 3) { nx *= (R_ISLAND - 3) / rr; nz *= (R_ISLAND - 3) / rr; hit = true; ho = null; }
    if (hit) {
      const imp = Math.abs(P.speed), sg = Math.sign(P.speed), kind = ho?.v ? "veh" : ho?.tr ? "tree" : "wall", mp = MASS[P.id] || 2, mo = ho?.v ? (MASS[ho.v.id] || 2) : 99, fo = mo / (mp + mo);
      if (!P.hitPrev) { // benturan pertama: pantul, getar, suara, debu
        if (imp > 1.2 && !AUTO.on) {
          P.speed = -sg * Math.min(1.8, imp * 0.28 * fo); P.spv = (P.spv || 0) - sg * Math.min(1.3, 0.3 + imp * 0.12);
          hooks.crash?.(kind, Math.min(1, imp / 6)); shake = Math.max(shake, Math.min(0.8, 0.14 + imp * 0.08));
          const cx = ho ? nx + (ho.x - nx) * 0.5 : nx, cz = ho ? nz + (ho.z - nz) * 0.5 : nz;
          if (kind === "tree") { const tg = ho.tr, dd = Math.hypot(ho.x - P.x, ho.z - P.z) || 1; tg.userData.sw = Math.min(0.22, 0.05 + imp * 0.03); tg.userData.dx = (ho.x - P.x) / dd; tg.userData.dz = (ho.z - P.z) / dd; dustAt(ho.x, 2.2, ho.z, 6, 0x5fc27a, 0.14); }
          else dustAt(cx, 0.3, cz, 4 + Math.min(6, imp | 0), kind === "veh" ? 0xb7bcc8 : 0xcdb890, 0.25);
        }
      } else if (ho?.v) P.speed *= Math.exp(-dt * 5 * fo); else P.speed *= Math.exp(-dt * 14);
    }
    P.hitPrev = hit;
    P.vel = new THREE.Vector3((nx - P.x) / dt, 0, (nz - P.z) / dt); P.x = nx; P.z = nz; P.rot += P.speed * dt;
    P.odo = (P.odo || 0) + Math.abs(P.speed) * dt; if (P.odo > 0.4) { P.odo = 0; const half = S.tr ? 0.55 : 0.8, w = S.tr ? 0.32 : 0.3; for (const sd of [-1, 1]) mark(P.x + Math.sin(P.yaw) * half * sd - Math.cos(P.yaw) * P.r * 0.4, P.z + Math.cos(P.yaw) * half * sd + Math.sin(P.yaw) * P.r * 0.4, P.yaw, w); }
    // suspensi: pegas-peredam untuk naik-turun, angguk (rem/gas) dan miring (belok)
    const oy = P.y, oacc = P.lastSpeed ?? P.speed; place(P); const dy = P.y - oy; P.lastSpeed = P.speed;
    const k = S.tr ? 140 : 70, c = S.tr ? 16 : 7;
    P.syv = (P.syv || 0) + (-k * (P.sy || 0) - c * (P.syv || 0) - dy / dt * 0.6 * (S.tr ? 0.3 : 1)) * dt; P.sy = clamp((P.sy || 0) + P.syv * dt, -0.12, 0.12);
    const lon = (P.speed - oacc) / dt; P.spv = (P.spv || 0) + (-k * (P.sp || 0) - c * (P.spv || 0) - lon * 0.012) * dt; P.sp = clamp((P.sp || 0) + P.spv * dt, -0.06, 0.06);
    const lat = P.speed * yawRate; P.srv = (P.srv || 0) + (-k * (P.sr || 0) - c * (P.srv || 0) + lat * (S.tr ? 0.006 : 0.016)) * dt; P.sr = clamp((P.sr || 0) + P.srv * dt, -0.08, 0.08);
    place(P); P.vel.y = (P.y - oy) / dt;
    if (!S.tr && Math.abs(lat) > 6 && Math.random() < 0.3) skid(P);
    return Math.abs(P.speed) > 0.2 || Math.abs(steer) > 0.1;
  }
  function skid(P) { v3.set(P.x - Math.cos(P.yaw) * P.r * 0.7, 0.15, P.z + Math.sin(P.yaw) * P.r * 0.7); puffs.emit(v3, 0xdcc199, 0.4, 0.22); }

  function act(P, k, dt) {
    const s = P.st, a = (key) => (k[key] ? 1 : 0);
    if (P.id === "eks") {
      const arm = k.arm || { x: 0, y: 0 };
      // hidrolik: kecepatan lengan naik halus (bukan langsung), lengan bergetar sedikit saat berhenti
      s.v1 = (s.v1 || 0) + (((a("a1-") - a("a1+")) + arm.y) * 0.8 - (s.v1 || 0)) * Math.min(1, dt * 5);
      s.v2 = (s.v2 || 0) + (((a("a2+") - a("a2-")) + (arm.s || 0)) * 0.9 - (s.v2 || 0)) * Math.min(1, dt * 5);
      // putar badan (swing) — seperti ekskavator asli, badan atas berputar di atas rantai
      s.vs = (s.vs || 0) + ((-(arm.x || 0) + a("sL") - a("sR")) * 0.9 - (s.vs || 0)) * Math.min(1, dt * 3); s.sw = (s.sw || 0) + s.vs * dt; P.up.rotation.y = s.sw;
      s.b1 = clamp(s.b1 + s.v1 * dt, -0.75, 1.05);
      s.b2 = clamp(s.b2 + s.v2 * dt, -2.6, -0.25);
      s.b3 = clamp(s.b3 + ((a("a3+") - a("a3-")) + (arm.b || 0)) * dt * 1.4, -0.6, 2.4);
      P.boom.rotation.z = s.b1; P.stick.rotation.z = s.b2; P.bkt.rotation.z = 0.9 - s.b3;
      // jangan menembus tanah
      // tanah: gigi boleh masuk sedikit (menggali); kalau terlalu dalam, gerakan lengan berhenti (bukan dilempar naik)
      { P.g.updateMatrixWorld(true); let deep = 0; for (const [lx, ly, tol] of [[0.62, -0.6, 0.22], [0.4, -0.58, 0.22], [0.82, -0.2, 0.22], [0.75, -0.42, 0.22], [-0.05, 0.3, 0.05]]) { v3.set(lx, ly, 0).applyMatrix4(P.bkt.matrixWorld); deep = Math.max(deep, groundH(v3.x, v3.z) - tol - v3.y); } P.stick.getWorldPosition(v3); deep = Math.max(deep, groundH(v3.x, v3.z) + 0.15 - v3.y);
        if (deep > 0) { s.b1 = Math.min(1.05, s.b1 + Math.min(0.04, deep * 0.6)); s.v1 = Math.max(0, s.v1); P.boom.rotation.z = s.b1; } }
      // bantu menyendok: saat sendok rendah & menggenggam, tarik butiran dekat ke dalam sendok
      // pasir terbawa: saat sendok menggulung di dalam gundukan, butiran masuk & ikut sendok sampai sendok dibuka
      P.carry ||= []; P.bkt.updateMatrixWorld(true); const bm = P.bkt.matrixWorld, inv = bm.clone().invert(), lp = new THREE.Vector3();
      // ===== menggali: gigi sendok memotong tanah; tanah yang terpotong jadi butiran di dalam sendok, tanahnya berlubang sesuai volume =====
      { const curl0 = k["a3+"] || (arm.b || 0) > 0.2, open0 = s.b3 < 0.55 && !curl0; let best = null, bc = 9;
        for (const [lx, ly] of [[0.62, -0.6], [0.4, -0.58], [0.82, -0.2], [0.75, -0.42]]) { v3.set(lx, ly, 0).applyMatrix4(bm); const cl = v3.y - groundH(v3.x, v3.z); if (cl < bc) { bc = cl; best = v3.clone(); } }
        const prev = s.tip, sp = prev ? best.distanceTo(prev) / dt : 0; s.tip = best; P.digging = false;
        if (bc < 0.1 && sp > 0.25 && Math.abs(P.speed || 0) < 0.3 && !open0 && P.carry.length < 34 && dt > 0 && !inMound(best.x, best.z) && Math.abs(best.x - (DG.x0 + DG.n * DG.cs / 2)) < DG.n * DG.cs / 2 - 1.5 && Math.abs(best.z - (DG.z0 + DG.n * DG.cs / 2)) < DG.n * DG.cs / 2 - 1.5 && (grains.ps.length < GMAX || grains.recycle())) {
          const vol = digCarve(best.x, best.z, 0.55, best.y - 0.02, Math.min(1, dt * 10)); if (vol > 0) { P.digging = true; s.dv = (s.dv || 0) + vol;
            while (s.dv >= GV && P.carry.length < 34 && (grains.ps.length < GMAX || grains.recycle())) { s.dv -= GV; const n = P.carry.length, dp = -digH(best.x, best.z); grains.add(best.x, best.y + 0.3, best.z, 0.12 + Math.random() * 0.04, dp > 0.9 ? ["#b98a52", "#a87a47", "#c99a60"][n % 3] : ["#e9b86a", "#d9a352", "#f2c77e"][n % 3]); const p = grains.ps[grains.ps.length - 1]; p.held = true; P.carry.push({ p, l: new THREE.Vector3(0.28 + (n % 4) * 0.1, -0.32 + Math.floor(n / 12) * 0.12 + ((n * 7) % 5) * 0.012, -0.3 + (Math.floor(n / 4) % 3) * 0.3) }); }
            if (Math.random() < 0.5) puffs.emit(best, 0xb99668, 0.7, 0.18); } }
        if (s.dv > GV * 4) s.dv = 0; }
      const curling = k["a3+"] || (arm.b || 0) > 0.2, opening = s.b3 < 0.55 && !curling; // mulut menghadap ke bawah & tidak sedang menggulung → tumpah
      if ((curling || (Math.abs(s.v2 || 0) > 0.2 && s.b3 > 0.4)) && !opening && P.carry.length < 34) { for (const p of grains.ps) { if (p.held) continue; lp.set(p.x, p.y, p.z).applyMatrix4(inv); if (Math.hypot(lp.x - 0.45, lp.y + 0.2) < 0.72 && Math.abs(lp.z) < 0.62) { const n = P.carry.length; if (n >= 34) break; p.held = true; P.carry.push({ p, l: new THREE.Vector3(0.28 + (n % 4) * 0.1, -0.32 + Math.floor(n / 12) * 0.12 + ((n * 7) % 5) * 0.012, -0.3 + (Math.floor(n / 4) % 3) * 0.3) }); } } }
      P.pouring = !!(opening && P.carry.length);
      if (opening && P.carry.length) { const out = P.carry.splice(0, Math.min(P.carry.length, Math.ceil(dt * 60))); for (const c of out) { c.p.held = false; c.p.vx = (P.vel?.x || 0) + (Math.random() - 0.5) * 0.4; c.p.vy = -0.5; c.p.vz = (P.vel?.z || 0) + (Math.random() - 0.5) * 0.4; } }
      for (const c of P.carry) { lp.copy(c.l).applyMatrix4(bm); c.p.x = lp.x; c.p.y = lp.y; c.p.z = lp.z; c.p.vx = c.p.vy = c.p.vz = 0; }
      return k["a1-"] || k["a1+"] || k["a2-"] || k["a2+"] || k["a3-"] || k["a3+"] || Math.abs(arm.x) + Math.abs(arm.y) + Math.abs(arm.s || 0) + Math.abs(arm.b || 0) + Math.abs(s.vs) > 0.1;
    }
    if (P.id === "truk") { s.tv = (s.tv || 0) + ((a("U") * 0.55 - a("D") * 0.9) - (s.tv || 0)) * Math.min(1, dt * 4); s.tilt = clamp(s.tilt + s.tv * dt, 0, 0.95); if (s.tilt === 0) s.tv = 0; P.bed.rotation.z = s.tilt; P.gate.rotation.z = -clamp((s.tilt - 0.12) * 2.2, 0, 1.2); P.gateC.userData.col = s.tilt > 0.18 ? null : [0.2, 0.6, 0.9]; P.piston.visible = s.tilt > 0.03; P.piston.position.y = 0.75 + s.tilt * 0.45; P.piston.scale.y = 0.25 + s.tilt * 1.2; P.piston.rotation.z = -0.35 + s.tilt * 0.3; return k.U || k.D; }
    if (P.id === "bul") { s.bl = clamp(s.bl + (a("U") - a("D")) * dt * 0.8, 0, 0.7); P.blade.position.y = s.bl; P.blade.rotation.z = -s.bl * 0.25; P.rip.rotation.z = s.bl * 0.4; return k.U || k.D; }
    if (P.id === "molen") {
      s.spin = k.S ? Math.min(4, s.spin + dt * 3) : s.spin * (1 - dt * 0.8); s.dr += s.spin * dt; P.drum.rotation.y = s.dr;
      if (k.P && s.left > 0) { s.pt = (s.pt || 0) + dt; while (s.pt > 0.06 && s.left > 0) { s.pt -= 0.06; s.left--; P.chute.updateMatrixWorld(true); v3.set(-0.45, 0.05, 0).applyMatrix4(P.chute.matrixWorld); const back = new THREE.Vector3(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); grains.add(v3.x, v3.y, v3.z, 0.15, ["#a9aebd", "#9399aa", "#b8bcc8"][s.left % 3], back.x * 1.5, 0, back.z * 1.5); } }
      return k.S || k.P;
    }
    if (P.id === "stoom") {
      if (k.H && !s.hp) hooks.horn?.(); s.hp = !!k.H;
      if (Math.abs(P.speed) > 0.1) { P.drum.updateMatrixWorld(true); P.drum.getWorldPosition(v3); for (let dz = -0.8; dz <= 0.8; dz += 0.4) for (let dx = -0.5; dx <= 0.5; dx += 0.5) { const fx = v3.x + dx * Math.cos(P.yaw) + dz * Math.sin(P.yaw), fz = v3.z - dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw); if (Math.abs(fz - ROAD.z) < ROAD.w / 2 && fx > ROAD.x0 && fx < ROAD.x1) { const i = Math.floor(fx - ROAD.x0), j = Math.floor(fz - (ROAD.z - ROAD.w / 2)), id2 = i * ROAD.w + j; if (roadH[id2] > 0) { roadH[id2] = Math.max(0, roadH[id2] - dt * 0.35); W.roadDirty = true; } } } }
      return false;
    }
    return false;
  }


  /* ===== AUTOPILOT: memperagakan cara kerja terbaik (berdasarkan panduan operator Cat, Volvo CE, John Deere, MSHA, NAPA) ===== */
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function steerTo(Q, tx, tz, rev = false, spd = 1, stopAt = 0.8) {
    const dx = tx - Q.x, dz = tz - Q.z, d = Math.hypot(dx, dz); let want = Math.atan2(-dz, dx); if (rev) want = wrap(want + Math.PI);
    const err = wrap(want - Q.yaw), tracked = Q.id === "eks" || Q.id === "bul";
    let x = clamp(-err * 2.2, -1, 1); if (rev && !tracked) x = -x;
    let y = d < stopAt ? 0 : (Math.abs(err) > (tracked ? 0.5 : 1.3) ? (tracked ? 0 : 0.35) : 1) * clamp(d / 5, 0.3, 1) * spd; if (rev) y = -y;
    return { x, y, d, err };
  }
  const AUTO = { on: false, st: 0, t: 0, msg: "" }; globalThis.__ab.AUTO = AUTO;
  function autoReset() { AUTO.st = 0; AUTO.t = 0; AUTO.cnt = 0; AUTO.lane = 0; }
  function setAuto(on) {
    AUTO.on = on; autoReset();
    // alat lain diparkir rapi di pinggir supaya jalur kerja bebas (seperti di proyek sungguhan)
    if (on) { let i = 0; for (const o of Object.values(veh)) if (o !== P && !(P === crane) && !(P.id === "eks" && o === veh.truk)) { o.x = -33; o.z = -8 + i * 5; o.yaw = 0; o.speed = 0; place(o); i++; } }
    if (on && P.id === "eks") { /* truk diparkir di samping, sejajar, kabin menghadap kabin (cara muat paling cepat: putar ±90°) */ }
    if (on && P.id === "truk") AUTO.st = (P.load || 0) > 20 ? 0 : 20;
    if (false) { const T = veh.truk; let n = 0; T.g.updateMatrixWorld(true); for (let i = 0; i < 120; i++) { v3.set(0.3 + (i % 8) * 0.28, 0.3 + Math.floor(i / 40) * 0.26, -0.6 + (Math.floor(i / 8) % 5) * 0.3).applyMatrix4(P.bed.matrixWorld); grains.add(v3.x, v3.y, v3.z, 0.13, ["#e9b86a", "#d9a352", "#f2c77e"][i % 3]); n++; } }
  }
  function autoFrame(dt) {
    const inp = { x: 0, y: 0 }, k = {}; const A = AUTO; A.t += dt; const next = () => { A.st++; A.t = 0; }, next20 = next;
    if (P.id === "eks") {
      const s = P.st, arm = (k.arm = { x: 0, y: 0, s: 0, b: 0 });
      const to = (cur, tgt, g = 3) => clamp((tgt - cur) * g, -1, 1);
      const SP = [[-12, -9], [-9, -12.5], [-15.5, -6.2]], sp0 = SP[(A.spot || 0) % SP.length], pile = { x: sp0[0], z: sp0[1] }, T = veh.truk;
      const placeTruck = () => { T.bed.updateMatrixWorld(true); const ib = T.bed.matrixWorld.clone().invert(), keep = []; for (const p of grains.ps) { const l = new THREE.Vector3(p.x, p.y, p.z).applyMatrix4(ib); if (l.x > -0.2 && l.x < 2.9 && l.y > -0.2 && l.y < 1.4 && Math.abs(l.z) < 0.95) keep.push([p, l]); } const side = P.yaw + Math.PI / 2; T.x = P.x + Math.cos(side) * 3.6 - Math.cos(P.yaw) * 0.6; T.z = P.z - Math.sin(side) * 3.6 - Math.sin(-P.yaw) * 0.6; T.yaw = P.yaw; T.speed = 0; place(T); T.g.updateMatrixWorld(true); for (const [p, l] of keep) { l.applyMatrix4(T.bed.matrixWorld); p.x = l.x; p.y = l.y; p.z = l.z; p.vx = p.vy = p.vz = 0; } };
      switch (A.st) {
        case 0: A.msg = "1. Dekati gundukan, badan menghadap lurus ke pasir"; { arm.y = to(s.b1, 0.55); arm.s = to(s.b2, -1.5); arm.b = Math.max(0, to(s.b3, 1.4)); arm.x = -to(s.sw, 0, 2); const r = steerTo(P, pile.x, pile.z + 4.6, false, 0.7, 0.5); Object.assign(inp, r); if (r.d < 0.6) next(); } break;
        case 1: A.msg = "2. Putar badan ke gundukan pasir"; { const r = steerTo(P, pile.x, pile.z, false, 0, 0); inp.x = r.x; arm.x = -to(s.sw, 0, 2); if (Math.abs(r.err) < 0.06) { next(); placeTruck(); } } break;
        case 2: A.msg = "3. Julurkan lengan, sendok terbuka, turunkan sampai gigi menyentuh tanah"; arm.y = to(s.b1, -0.75, 2); arm.s = to(s.b2, -0.9); arm.b = to(s.b3, 0.7); if (A.t > 2.6) next(); break;
        case 3: A.msg = "4. Tarik lengan ke badan sambil menggali, sendok digenggam, tanah jadi lubang"; arm.s = to(s.b2, -2.2, 1.2); arm.b = 0.7; arm.y = -0.45; if (A.t > 3.2 || (P.carry?.length || 0) >= 34) next(); break;
        case 4: A.msg = "5. Angkat lengan secukupnya, jangan terlalu tinggi"; arm.y = to(s.b1, 0.75); arm.b = Math.max(0, to(s.b3, 2.2)); if (A.t > 1.3) { if ((P.carry?.length || 0) < 8) { A.fail = (A.fail || 0) + 1; A.st = A.fail >= 2 ? 10 : 2; A.t = 0; } else { A.fail = 0; next(); } } break;
        case 10: A.msg = "Galian di sini sudah dalam: pindah ke titik gali baru"; arm.y = to(s.b1, 0.8); arm.s = to(s.b2, -1.2); arm.b = Math.max(0, to(s.b3, 1.5)); arm.x = -to(s.sw, 0, 2); if (A.t > 1.5) { A.spot = (A.spot || 0) + 1; A.fail = 0; A.st = 0; A.t = 0; } break;
        case 5: A.msg = "6. Putar badan ±90° ke bak truk"; { arm.y = to(s.b1, 0.8); arm.s = to(s.b2, -1.5); arm.b = Math.max(0, to(s.b3, 2.2)); const want = Math.atan2(-(T.z - P.z), T.x - P.x) - P.yaw; arm.x = -to(s.sw, wrap(want), 2.5); if (Math.abs(wrap(want - s.sw)) < 0.05 && A.t > 1) next(); } break;
        case 6: A.msg = "7. Buka sendok pelan, tuang merata di bak"; arm.b = to(s.b3, -0.5, 1.5); arm.s = to(s.b2, -1.25 - Math.sin(A.t * 2) * 0.2); if (A.t > 2.2) next(); break;
        case 7: A.msg = "8. Putar kembali ke gundukan, sambil turunkan lengan"; arm.x = -to(s.sw, 0, 2.5); arm.y = to(s.b1, 0.1); if (Math.abs(s.sw) < 0.05 && A.t > 1) { A.cnt++; A.st = 2; A.t = 0; if (A.cnt % 4 === 0) { A.spot = (A.spot || 0) + 1; A.st = 0; } } break;
      }
    }
    if (P.id === "truk") {
      const s = P.st, ap = { x: DUMP.x + 9, z: DUMP.z };
      switch (A.st) {
        case 20: A.msg = "1. Kosong? Pergi ke corong pasir"; { const r = steerTo(P, SILO.x + 10, SILO.z, false, 0.8, 1.2); Object.assign(inp, r); if (r.d < 1.3) next20(); } break;
        case 21: A.msg = "2. Masuk lurus pelan ke bawah corong"; { const r = steerTo(P, SILO.x - 0.6, SILO.z, false, 0.35, 0.5); Object.assign(inp, r); if (r.d < 0.6) next20(); } break;
        case 22: A.msg = "3. Berhenti, tunggu bak terisi penuh & rata (muatan " + (P.load || 0) + ")"; if ((P.load || 0) >= 100 || A.t > 12) { A.st = 0; A.t = 0; } break;
        case 0: A.msg = "4. Bawa muatan ke dekat tempat buang"; { const r = steerTo(P, ap.x, ap.z, false, 0.8, 1); Object.assign(inp, r); if (r.d < 1.2) next(); } break;
        case 1: A.msg = "5. Luruskan truk dulu, membelakangi tempat buang"; { const r = steerTo(P, ap.x + 6, ap.z, false, 0.5, 0.8); Object.assign(inp, r); if (r.d < 1) next(); } break;
        case 2: A.msg = "6. Mundur pelan dan lurus (secepat orang jalan)"; { const r = steerTo(P, DUMP.x + 2.2, DUMP.z, true, 0.4, 0.4); Object.assign(inp, r); if (r.d < 0.5) next(); } break;
        case 3: A.msg = "7. Berhenti perlahan, pastikan tanah datar"; if (A.t > 1) next(); break;
        case 4: A.msg = "8. Angkat bak pelan-pelan, pasir meluncur keluar"; k.U = s.tilt < 0.9; if (A.t > 5 && s.tilt > 0.6) { const sh = Math.sin(A.t * 7) > 0.2; k.D = sh; k.U = !sh; } if ((A.t > 3.5 && (P.load || 0) < 6) || A.t > 16) next(); break;
        case 5: A.msg = "9. Tunggu bak kosong, lalu turunkan bak dulu"; k.D = s.tilt > 0; if (s.tilt <= 0.001 && A.t > 1) next(); break;
        case 6: A.msg = "10. Bak sudah turun, baru jalan lagi ke corong"; { const r = steerTo(P, DUMP.x + 8, DUMP.z + 4, false, 0.8, 1.5); Object.assign(inp, r); if (r.d < 1.6) { A.st = 23; A.t = 0; } } break;
        case 23: A.msg = "11. Kembali ke corong lewat sisi cetakan semen (hindari penghalang)"; { const r = steerTo(P, -10.5, -17, false, 0.8, 1.5); Object.assign(inp, r); if (r.d < 2 || A.t > 25) { A.st = 20; A.t = 0; } } break;
      }
    }
    if (P.id === "bul") {
      const s = P.st, pile = { x: QUARRY.x, z: QUARRY.z }, dx = DUMP.x - pile.x, dz = DUMP.z - pile.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, off = [0, 1.6, -1.6][(A.cnt || 0) % 3], ox = -uz * off, oz = ux * off;
      const start = { x: pile.x - ux * 4 + ox, z: pile.z - uz * 4 + oz };
      switch (A.st) {
        case 0: A.msg = "1. Angkat pisau, ke belakang gundukan"; k.U = s.bl < 0.5; { const r = steerTo(P, start.x, start.z, false, 0.8, 0.6); Object.assign(inp, r); if (r.d < 0.7) next(); } break;
        case 1: A.msg = "2. Hadapkan lurus ke arah tempat buang"; { const r = steerTo(P, DUMP.x + ox, DUMP.z + oz, false, 0, 0); inp.x = r.x; if (Math.abs(r.err) < 0.05) next(); } break;
        case 2: A.msg = "3. Turunkan pisau sampai menyentuh tanah"; k.D = s.bl > 0; if (s.bl <= 0.001) next(); break;
        case 3: A.msg = "4. Dorong lurus pelan, muatan penuh lebih baik"; { const r = steerTo(P, DUMP.x + ox, DUMP.z + oz, false, 0.55, 2.2); Object.assign(inp, r); if (r.d < 2.4) next(); } break;
        case 4: A.msg = "5. Sampai! Angkat pisau, lalu mundur"; k.U = s.bl < 0.4; inp.y = A.t > 0.6 ? -0.8 : 0; if (A.t > 2.4) { A.cnt = (A.cnt || 0) + 1; A.st = 0; A.t = 0; } break;
      }
    }
    if (P.id === "stoom") {
      const lanes = [-1.3, -0.45, 0.45, 1.3], lz = ROAD.z + lanes[(A.lane || 0) % 4];
      switch (A.st) {
        case 0: A.msg = "1. Mulai dari ujung jalan, jalur pinggir dulu"; { const r = steerTo(P, ROAD.x0 + 1, lz, false, 0.6, 1.2); Object.assign(inp, r); if (r.d < 1.3) next(); } break;
        case 1: A.msg = "2. Luruskan di jalur"; { const r = steerTo(P, ROAD.x1, lz, false, 0, 0); inp.x = r.x; inp.y = 0.15; if (Math.abs(r.err) < 0.05) next(); } break;
        case 2: A.msg = "3. Maju pelan & rata — makin pelan makin padat"; { const r = steerTo(P, ROAD.x1 + 1, lz, false, 0.6, 0.8); Object.assign(inp, r); if (r.d < 1) next(); } break;
        case 3: A.msg = "4. Mundur di jalur yang sama (1 lintasan bolak-balik)"; { const r = steerTo(P, ROAD.x0 - 7, lz, true, 0.6, 0.8); Object.assign(inp, r); if (r.d < 1) { A.lane = (A.lane || 0) + 1; A.st = 1; A.t = 0; } } break;
      }
      A.msg += " · jalur " + (((A.lane || 0) % 4) + 1) + "/4, sedikit tumpang-tindih";
    }
    if (P.id === "molen") {
      const s = P.st, ap = { x: MOLD.x + 8, z: MOLD.z };
      switch (A.st) {
        case 0: A.msg = "1. Drum terus berputar supaya semen tidak mengeras"; k.S = true; { const r = steerTo(P, ap.x, ap.z, false, 0.7, 1); Object.assign(inp, r); if (r.d < 1.1) next(); } break;
        case 1: A.msg = "2. Luruskan, belakang truk menghadap cetakan"; k.S = true; { const r = steerTo(P, ap.x + 5, ap.z, false, 0.5, 0.8); Object.assign(inp, r); if (r.d < 0.9) next(); } break;
        case 2: A.msg = "3. Mundur pelan sampai talang di atas cetakan"; k.S = true; { const r = steerTo(P, MOLD.x + 3.4, MOLD.z, true, 0.35, 0.3); Object.assign(inp, r); if (r.d < 0.35) next(); } break;
        case 3: A.msg = "4. Tuang pelan-pelan dan merata"; k.S = true; k.P = s.left > 0; inp.y = Math.sin(A.t * 1.2) * 0.25; if (A.t > 6 || s.left <= 0) next(); break;
        case 4: A.msg = "5. Selesai! Cetakan penuh, drum tetap berputar"; k.S = true; if (A.t > 3) { s.left = Math.max(s.left, 120); A.st = 3; A.t = 0; } break;
      }
    }
    if (P === crane) {
      const s = crane.st, base = crane.g.position, target = blocks.findIndex((b, i) => !b.done && i !== s.hold), stack = { x: SITE.x - 1.5, z: SITE.z + 3.5 };
      const polar = (x, z) => ({ yaw: Math.atan2(-(z - base.z), x - base.x), rad: Math.hypot(x - base.x, z - base.z) });
      const aim = (p, hookY) => { inp.x = clamp(-wrap(p.yaw - s.yaw) * 2, -1, 1); inp.y = clamp((p.rad - s.rad) * 1.2, -1, 1); const hy = 9.1 - s.len; if (hookY != null) { k.D = hy > hookY + 0.15; k.U = hy < hookY - 0.15; } return Math.abs(wrap(p.yaw - s.yaw)) < 0.03 && Math.abs(p.rad - s.rad) < 0.15; };
      const B = blocks[A.blk ?? -1];
      switch (A.st) {
        case 0: A.msg = "1. Naikkan kait dulu sebelum berputar"; k.U = s.len > 2; if (s.len <= 2.05) { A.blk = target; if (target < 0) { blocks.forEach((b) => (b.done = false)); } else next(); } break;
        case 1: A.msg = "2. Putar & geser troli tepat di atas balok"; if (aim(polar(B.x, B.z)) && A.t > 0.5 && Math.abs(s.sw) < 0.04) next(); break;
        case 2: A.msg = "3. Turunkan kait pelan sampai menyentuh balok"; aim(polar(B.x, B.z), B.y + B.h + 0.45); if (A.t > 1 && Math.abs(9.1 - s.len - (B.y + B.h + 0.45)) < 0.2) next(); break;
        case 3: A.msg = "4. Kaitkan balok"; k.G = A.t < 0.1; if (A.t > 0.6) next(); break;
        case 4: A.msg = "5. Angkat lurus ke atas, jangan diayun"; k.U = s.len > 2; if (s.len <= 2.05) next(); break;
        case 5: A.msg = "6. Putar pelan ke tempat susun, tunggu ayunan berhenti"; if (aim(polar(stack.x, stack.z)) && A.t > 1 && Math.abs(s.sw) < 0.03) next(); break;
        case 6: { const top = Math.max(0, ...blocks.filter((b, i) => i !== s.hold && b.done).map((b) => b.y + b.h)); A.msg = "7. Turunkan pelan tepat di atas tumpukan"; aim(polar(stack.x, stack.z), top + B.h + 0.5 + 0.05); if (A.t > 1.2 && Math.abs(9.1 - s.len - (top + B.h + 0.55)) < 0.2) next(); } break;
        case 7: A.msg = "8. Lepas balok, menara bertambah tinggi!"; k.G = A.t < 0.1; if (A.t > 0.8) { if (B) B.done = true; A.st = 0; A.t = 0; } break;
      }
    }
    // kalau tersangkut: mundur sebentar sambil membanting setir, lalu coba lagi
    if (P !== crane) {
      if (A.back > 0) { A.back -= dt; inp.y = -A.dir * 0.8; inp.x = -A.dx; }
      else if (Math.abs(inp.y) > 0.25 && Math.abs(P.speed) < 0.25) { A.stuck = (A.stuck || 0) + dt; if (A.stuck > 1.2) { A.back = 1.4; A.dir = Math.sign(inp.y); A.dx = inp.x >= 0 ? 1 : -1; A.stuck = 0; } }
      else A.stuck = 0;
    }
    return { inp, k };
  }

  function craneStep(inp, k, dt) {
    const s = crane.st;
    s.yaw -= (inp.x || 0) * dt * 0.7; s.rad = clamp(s.rad + (inp.y || 0) * dt * 3, 1.5, 10.5);
    s.len = clamp(s.len + ((k.D ? 1 : 0) - (k.U ? 1 : 0)) * dt * 3, 0.8, 8.8);
    s.sv += (-s.sw * 3 - (inp.y || 0) * 0.4) * dt; s.sv *= 1 - dt * 0.8; s.sw += s.sv * dt;
    crane.slew.rotation.y = s.yaw; crane.trolley.position.x = s.rad;
    crane.g.updateMatrixWorld(true); const tp = new THREE.Vector3(); crane.trolley.getWorldPosition(tp);
    const dir = new THREE.Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw));
    const hp = tp.clone().add(new THREE.Vector3(0, -s.len, 0)).addScaledVector(dir, Math.sin(s.sw) * s.len);
    hp.y = Math.max(hp.y, groundH(hp.x, hp.z) + 0.3);
    crane.hook.position.copy(hp);
    const mid = tp.clone().add(hp).multiplyScalar(0.5); crane.cable.position.copy(mid); crane.cable.scale.y = tp.distanceTo(hp); crane.cable.lookAt(hp); crane.cable.rotateX(Math.PI / 2);
    if (k.G && !s.gp) {
      if (s.hold >= 0) { s.hold = -1; hooks.clack?.(); }
      else { const i = blocks.findIndex((b) => Math.hypot(b.x - hp.x, b.z - hp.z) < Math.max(b.w, b.d) / 2 + 0.6 && Math.abs(hp.y - 0.45 - (b.y + b.h)) < 0.8); if (i >= 0) { s.hold = i; hooks.grab?.(); } else hooks.miss?.(); }
    }
    s.gp = !!k.G;
    blocks.forEach((b, i) => {
      if (i === s.hold) { b.x = hp.x; b.z = hp.z; b.y = hp.y - 0.5 - b.h; b.vy = 0; }
      else { b.vy -= 9.8 * dt; let ny = b.y + b.vy * dt, floor = groundH(b.x, b.z); for (const o of blocks) if (o !== b && Math.abs(o.x - b.x) < (o.w + b.w) / 2 - 0.1 && Math.abs(o.z - b.z) < (o.d + b.d) / 2 - 0.1 && b.y >= o.y + o.h - 0.15) floor = Math.max(floor, o.y + o.h); if (ny <= floor) { ny = floor; b.vy = 0; } b.y = ny; }
      b.m.position.set(b.x, b.y + b.h / 2, b.z); b.m.rotation.y = i === s.hold ? s.yaw + Math.sin(t * 2) * 0.05 : b.m.rotation.y;
    });
    const tall = Math.max(...blocks.map((b) => b.y + b.h));
    return { hook: hp, tall };
  }

  function roadUpdate() {
    if (!W.roadDirty) return; W.roadDirty = false;
    const m = new THREE.Matrix4(), c = new THREE.Color(), dirt = new THREE.Color(0x8b6a43), asp = new THREE.Color(0x4a4f63); let flat = 0;
    for (let i = 0; i < ROAD.x1 - ROAD.x0; i++) { let allFlat = true; for (let j = 0; j < ROAD.w; j++) { const h = roadH[i * ROAD.w + j], hh = h + 0.08; if (h > 0.01) allFlat = false; else flat++; m.makeScale(1, hh, 1).setPosition(ROAD.x0 + i + 0.5, hh / 2, ROAD.z - ROAD.w / 2 + j + 0.5); W.road.setMatrixAt(i * ROAD.w + j, m); W.road.setColorAt(i * ROAD.w + j, h <= 0.01 ? asp : c.copy(dirt).lerp(asp, clamp(1 - h / 0.2, 0, 0.6))); }
      m.makeTranslation(ROAD.x0 + i + 0.5, allFlat && i % 2 ? 0.09 : -3, ROAD.z); W.stripe.setMatrixAt(i, m); }
    W.road.instanceMatrix.needsUpdate = true; W.road.instanceColor.needsUpdate = true; W.stripe.instanceMatrix.needsUpdate = true;
    W.flat = Math.round(flat / roadH.length * 100);
  }

  const api = {
    frame(inp, keys, fdt) {
      const now = performance.now(), dt = fdt || Math.min(0.04, (now - last) / 1000);
      if (!fdt && Q === "auto" && !low) { fpsT += now - last; fpsN++; if (fpsT > 4000) { if (fpsN / (fpsT / 1000) < 28) { applyQ(true); hooks.lowq?.(); } fpsT = 0; fpsN = 0; } }
      last = now; t += dt;
      let moving = false, info = {};
      if (AUTO.on) { const r = autoFrame(dt); inp = r.inp; keys = r.k; }
      if (P === crane) { info = craneStep(inp, keys, dt); moving = !!(inp.x || inp.y || keys.U || keys.D); focus.lerp(new THREE.Vector3(crane.g.position.x, 3.5, crane.g.position.z), Math.min(1, dt * 3)); }
      else {
        const m1 = drive(P, inp, dt), m2 = act(P, keys, dt); moving = m1 || m2;
        // animasi roda/rantai
        P.ws?.forEach((w) => (w.rotation.z = -P.rot / 0.42));
        for (const V2 of Object.values(veh)) { if (V2.tr) { V2.tr.userData.place(-(V2.rot || 0) + (V2 === P ? 0 : 0)); V2.tr.userData.rollers.forEach((r) => (r.rotation.z = -(V2.rot || 0) / V2.tr.userData.R)); } V2.rams?.forEach((R) => ramUpdate(V2.g, R)); V2.beacons?.forEach((f) => (f.rotation.y = t * (V2 === P ? 6 : 0))); }
        if (P.id === "eks" || P.id === "bul") { if (P.tr) { const turn = (inp.x || 0) * 0.6; /* rantai kiri/kanan beda arah saat putar */ } }
        if (P.id === "truk") {
          // isi pasir di bawah corong: bak di bawah corong, truk berhenti, bak turun
          P.bed.updateMatrixWorld(true); v3.set(1.35, 0, 0).applyMatrix4(P.bed.matrixWorld); const under = Math.hypot(v3.x - SILO.x, v3.z - SILO.z) < 1.4 && Math.abs(P.speed) < 0.4 && P.st.tilt < 0.02;
          W.siloStream.visible = under && (P.load || 0) < 110; info.underSilo = under;
          { const tg = (P.load || 0) > 20 ? DUMP : SILO; info.goal = tg; info.goalD = Math.hypot(P.x - tg.x, P.z - tg.z); goal.visible = info.goalD > 3; goal.position.set(tg.x, 5 + Math.sin(performance.now() / 300) * 0.4, tg.z); goal.scale.setScalar(1.5); goal.rotation.y += dt * 2; }
          if (W.siloStream.visible) { W.siloStream.scale.y = 1.6; W.siloStream.position.y = 2.1; P.fillT = (P.fillT || 0) + dt; while (P.fillT > 0.035) { P.fillT -= 0.035; grains.add(SILO.x + (Math.random() - 0.5) * 0.25, 2.6, SILO.z + (Math.random() - 0.5) * 0.25, 0.12 + Math.random() * 0.03, ["#e9b86a", "#d9a352", "#f2c77e"][(Math.random() * 3) | 0], (Math.random() - 0.5) * 0.8, -1, (Math.random() - 0.5) * 0.8); } if (Math.random() < 0.3) puffs.emit(v3.set(SILO.x, 1.6, SILO.z), 0xe8d2a8, 0.3, 0.2); }
        }
        if (P.id === "truk") { P.bed.updateMatrixWorld(true); const inv = P.bed.matrixWorld.clone().invert(); let n = 0; for (const p of grains.ps) { v3.set(p.x, p.y, p.z).applyMatrix4(inv); if (v3.x > 0 && v3.x < 2.7 && v3.y > -0.1 && v3.y < 1.2 && Math.abs(v3.z) < 0.85) n++; } P.load = n; }
        if (P.drum && P.id === "stoom") P.drum.rotation.z = -P.rot / 0.62;
        if (P.id === "truk" && P.load > 3) info.load = P.load;
        const bob = moving ? Math.sin(t * 28) * 0.012 : Math.sin(t * 3) * 0.006; if (P.up) P.up.position.y = 0.45 + bob; else P.g.children[0].position.y += 0;
        focus.lerp(new THREE.Vector3(P.x, P.y + 1.2, P.z), Math.min(1, dt * 4));
      }
      if (moving && !wasMv) { squash = 1; } wasMv = moving; squash = Math.max(0, squash - dt * 4); const sq = Math.sin(squash * Math.PI) * 0.05; if (P !== crane) P.g.scale.set(1 + sq * 0.4, 1 - sq, 1 + sq * 0.4);
      // butiran
      const cols = [];
      for (const v of Object.values(veh)) cols.push(...collidersOf(v.g, v === P ? P.vel : null));
      cols.push(...collidersOf(W.mold, null));
      grains.step(dt, cols);
      // asap & debu
      smoke += dt; const rate = moving ? 0.06 : 0.4;
      if (P.pipe && smoke > rate) { smoke = 0; P.pipe.getWorldPosition(v3); v3.y += 0.3; puffs.emit(v3, moving ? 0x8a8f9c : 0xcfd3dc, 1.2, moving ? 0.14 : 0.09); }
      if (P !== crane && Math.abs(P.speed) > 1 && Math.random() < 0.5) { const back = v3.set(P.x - Math.cos(P.yaw) * P.r, 0.15, P.z + Math.sin(P.yaw) * P.r); back.x += (Math.random() - 0.5); back.z += (Math.random() - 0.5); puffs.emit(back, 0xdcc199, 0.5, 0.16); }
      puffs.step(dt);
      // bintang
      const pp = P === crane ? info.hook : new THREE.Vector3(P.x, 0, P.z);
      for (const s of W.stars) { if (s.got) { s.m.scale.multiplyScalar(0.9); s.m.position.y += dt * 3; continue; } s.m.rotation.y += dt * 2; s.m.position.y = 1.1 + groundH(s.x, s.z) + Math.sin(t * 2 + s.x) * 0.15; if (Math.hypot(pp.x - s.x, pp.z - s.z) < (P.r || 1) + 0.4) { s.got = true; stars++; hooks.star?.(stars, W.stars.length); } }
      // gundukan mengecil sesuai sisa pasir
      if (DG.dirty && ((W.dgc = (W.dgc || 0) + 1) % (low ? 3 : 1)) === 0) digMeshUpdate();
      if ((W.mc = (W.mc || 0) + 1) % 20 === 0) MOUNDS.forEach((m, i) => { let n = 0; for (const p of grains.ps) if (!p.held && (p.x - m.x) ** 2 + (p.z - m.z) ** 2 < m.r * m.r) n++; m.n0 ||= Math.max(1, n); m.k = Math.max(0.08, Math.min(1, n / m.n0)); W.mounds[i].scale.y = m.k; });
      // laut berombak, perahu, pekerja, burung
      { const pa = W.sea.geometry.attributes.position; if (!low && (W.mc & 1) === 0) { for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, Math.sin(x * 0.12 + t * 1.2) * 0.18 + Math.cos(y * 0.15 + t) * 0.14); } pa.needsUpdate = true; } W.foam.material.opacity = 0.35 + Math.sin(t * 1.5) * 0.1; W.boat.position.y = -0.3 + Math.sin(t * 1.3) * 0.12; W.boat.rotation.z = Math.sin(t * 1.1) * 0.06; W.boat.rotation.x = Math.sin(t * 0.9) * 0.04; }
      collideStep(dt);
      W.birds.forEach((b) => { const a = t * 0.15 + b.userData.ph; b.position.set(Math.cos(a) * b.userData.r, b.userData.h + Math.sin(t + b.userData.ph) * 0.6, Math.sin(a) * b.userData.r); b.rotation.y = -a; const f = Math.sin(t * 8 + b.userData.ph) * 0.5; b.userData[-1].rotation.z = f; b.userData[1].rotation.z = -f; });
      W.clouds.children.forEach((c, i) => { c.position.x += dt * (0.4 + (i % 3) * 0.15); if (c.position.x > 70) c.position.x = -70; });
      scene.userData.signs?.forEach((s) => (s.userData.bill.rotation.y = Math.sin(t * 0.8 + s.position.x) * 0.08));
      roadUpdate();
      // kamera kejar
      shake = Math.max(0, shake - dt);
      const baseYaw = P === crane ? crane.st.yaw + Math.PI * 0.75 : P.yaw + Math.PI;
      const dist = (P === crane ? 22 : 8.5) * zoom, height = P === crane ? 9 : 4.5 + camPitch * 6;
      const yaw = baseYaw + camYaw; const want = new THREE.Vector3(focus.x + Math.cos(yaw) * dist * Math.cos(camPitch * 0.5), focus.y + height, focus.z - Math.sin(yaw) * dist * Math.cos(camPitch * 0.5));
      if (!camPos) camPos = want.clone(); camPos.lerp(want, Math.min(1, dt * 2.2)); cam.position.copy(camPos).add(new THREE.Vector3((Math.random() - 0.5) * shake * 0.2, (Math.random() - 0.5) * shake * 0.2, 0)); cam.lookAt(focus);
      W.sun.position.set(focus.x - 12, 26, focus.z + 10); W.sun.target.position.copy(focus);
      if (globalThis.__ab.cam) { const c = globalThis.__ab.cam; cam.position.set(...c.p); cam.lookAt(...c.t); }
      if (!fdt) renderer.render(scene, cam);
      // HUD
      let hud = "";
      if (P.id === "eks" || P.id === "truk" || P.id === "bul") { const n = grains.ps.filter((p) => Math.hypot(p.x - DUMP.x, p.z - DUMP.z) < DUMP.r).length; hud = P.id === "truk" ? (info.underSilo ? "⏳ Mengisi pasir… muatan " + (P.load || 0) : ((P.load || 0) > 20 ? "Muatan " + P.load + " → ikuti panah kuning ke lingkaran oranye (" + Math.round(info.goalD || 0) + " m), lalu ⬆️ Bak naik" : "Bak kosong → ikuti panah ke corong 'Isi Pasir Truk' (" + Math.round(info.goalD || 0) + " m), masuk pelan lalu berhenti") + " · Dibuang: " + n) : "Pasir dibuang: " + n + (DG.vol > 0.05 ? " · Digali: " + DG.vol.toFixed(1) + " m³" : ""); }
      if (P.id === "stoom") hud = "Jalan halus: " + (W.flat ?? 0) + "%";
      if (P.id === "molen") { const n = grains.ps.filter((p) => /^#(a9|93|b8)/.test(p.c) && Math.abs(p.x - MOLD.x) < MOLD.w / 2 && Math.abs(p.z - MOLD.z) < MOLD.d / 2).length; hud = "Semen: " + n + " · sisa " + P.st.left; }
      if (P === crane) hud = crane.st.hold >= 0 ? "Balok terangkat! Tekan 🪝 untuk lepas" : "Menara tertinggi: " + info.tall.toFixed(1) + " m";
      if (AUTO.on) hud = "🤖 " + AUTO.msg;
      if (cmsg.t > 0) { cmsg.t -= dt; hud = cmsg.s; }
      const sk = P.st || {}, cur = P === crane ? [sk.yaw, sk.rad, sk.len, sk.hold] : P.id === "eks" ? [sk.b1, sk.b2, sk.b3, sk.sw] : P.id === "truk" ? [sk.tilt] : P.id === "bul" ? [sk.bl] : []; let hy = 0; if (P._pa && dt > 0) for (let i = 0; i < cur.length; i++) hy += Math.abs((cur[i] || 0) - (P._pa[i] || 0)); P._pa = cur.map((v) => v || 0); hy = clamp(hy / Math.max(dt, 1e-3) / 1.1, 0, 1);
      const snd = { id: P.id, sp: P === crane ? 0 : P.speed || 0, max: SPEC[P.id]?.max || 3, thr: Math.abs(inp.y || 0), st: Math.abs(inp.x || 0), act: P === crane ? clamp(hy * 1.5, 0, 1) : hy, dig: !!P.digging, pour: P.id === "truk" ? (info.underSilo && (P.load || 0) < 110 ? 1 : sk.tilt > 0.3 && (P.load || 0) > 4 ? clamp((sk.tilt - 0.25) * 2, 0, 1) : 0) : P.pouring ? 1 : 0, spin: P.id === "molen" ? sk.spin || 0 : 0, load: P.load || 0 };
      return { snd, moving, hud, auto: AUTO.on, stars, total: W.stars.length, map: { goal: P.id === "truk" && info.goal ? [info.goal.x, info.goal.z] : null, me: P === crane ? { x: crane.g.position.x, z: crane.g.position.z, yaw: crane.st.yaw } : { x: P.x, z: P.z, yaw: P.yaw }, stars: W.stars.filter((s) => !s.got).map((s) => [s.x, s.z]), R: R_ISLAND } };
    },
    setZoom(z) { zoom = z; },
    resetDig() { digReset(); digMeshUpdate(); },
    get dug() { return DG.vol; },
    setAuto(on) { setAuto(on); },
    setQuality(q) { Q = q; try { localStorage.setItem("ab.q", q); } catch (e) {} applyQ(q === "low"); fpsT = fpsN = 0; },
    get quality() { return Q === "auto" ? (low ? "auto-low" : "auto") : Q; },
    zones: { QUARRY, SITE, ROAD, MOLD, DUMP, RAMP, SILO },
    dispose() { ro.disconnect(); renderer.dispose(); },
  };
  globalThis.__ab.api = api; globalThis.__ab.DG = DG; globalThis.__ab.statics = statics; globalThis.__ab.groundH = groundH; globalThis.__ab.props = props; globalThis.__ab.workers = W.workers; globalThis.__ab.trees = trees; globalThis.__ab.cmsg = cmsg; globalThis.__ab.place = place; globalThis.__ab.hooks = hooks; return api;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
