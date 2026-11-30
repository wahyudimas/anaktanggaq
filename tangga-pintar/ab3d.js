// Pulau Proyek 3D: render Three.js di atas simulasi 2D (alatberat.js). Logika tetap di SIM, ini hanya tampilan + animasi.
import * as THREE from "./vendor/three.module.min.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const G = 420, S = 100;
const X = (x) => (x - 400) / S, Y = (y) => (G - y) / S;
const C = { yel: 0xffc94a, ora: 0xff8a3d, grn: 0x3dbe8b, sky: 0x7ec8f2, pink: 0xf28ab2, navy: 0x2b3a67, dark: 0x3a3f55, steel: 0x9aa1b5, glass: 0xbfe6fb, white: 0xffffff, sand: 0xe9b86a, dirt: 0xc99a5b };
const matCache = {};
function M(col, o = {}) { const k = col + JSON.stringify(o); return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({ color: col, roughness: o.r ?? 0.55, metalness: o.m ?? 0.05, transparent: !!o.t, opacity: o.t ?? 1, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 0 })); }
function rbox(w, h, d, col, r = 0.06, o) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), M(col, o)); m.castShadow = m.receiveShadow = true; return m; }
function cyl(r, len, col, seg = 24, o) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), M(col, o)); m.castShadow = m.receiveShadow = true; return m; }
function sph(r, col, o) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), M(col, o)); m.castShadow = true; return m; }
const at = (m, x, y, z = 0) => (m.position.set(x, y, z), m);

/* ---------- bagian umum ---------- */
function wheel(r = 0.22, w = 0.18) {
  const g = new THREE.Group(), tire = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, r * 0.3, 14, 28), M(C.dark, { r: 0.9 }));
  tire.castShadow = true; g.add(tire);
  const hub = cyl(r * 0.5, w * 0.9, 0xd9dde6, 20, { m: 0.3, r: 0.35 }); hub.rotation.x = Math.PI / 2; g.add(hub);
  for (let i = 0; i < 4; i++) { const b = rbox(r * 0.16, r * 0.16, w, C.navy, 0.03); b.position.set(Math.cos(i * 1.57) * r * 0.28, Math.sin(i * 1.57) * r * 0.28, 0); g.add(b); }
  return g;
}
function axlePair(r, zs = [-0.32, 0.32]) { const g = new THREE.Group(); const ws = zs.map((z) => { const w = wheel(r); w.position.z = z; g.add(w); return w; }); g.userData.ws = ws; return g; }
function cabin(w, h, d, col) {
  const g = new THREE.Group(); g.add(at(rbox(w, h, d, col, 0.1), 0, h / 2));
  const gl = rbox(w * 0.82, h * 0.42, d * 1.02, C.glass, 0.05, { r: 0.1, m: 0.2 }); at(gl, 0, h * 0.68); g.add(gl);
  const rf = rbox(w * 1.08, 0.06, d * 1.08, col, 0.03); at(rf, 0, h + 0.02); g.add(rf);
  return g;
}
function lamp(x, y, z) { const l = sph(0.07, 0xfff6c8, { e: 0xfff1a0, ei: 0.8 }); return at(l, x, y, z); }
function tracks(len) {
  const g = new THREE.Group();
  for (const z of [-0.3, 0.3]) {
    const belt = rbox(len, 0.34, 0.2, C.dark, 0.16, { r: 0.9 }); at(belt, 0, 0, z); g.add(belt);
    for (let i = 0; i < 4; i++) { const w = cyl(0.11, 0.22, 0xc9ced9, 18, { m: 0.3 }); w.rotation.x = Math.PI / 2; at(w, -len / 2 + 0.2 + i * (len - 0.4) / 3, 0, z); g.add(w); w.userData.spin = true; }
  }
  // tapak
  const lugs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.04, 0.22), M(0x555b73), 2 * 28); lugs.castShadow = true; g.add(lugs); g.userData.lugs = lugs; g.userData.len = len;
  return g;
}
function updTracks(tr, off) {
  const L = tr.userData.len, n = 28, per = 2 * L + 0.6, mtx = new THREE.Matrix4(); let k = 0;
  for (const z of [-0.3, 0.3]) for (let i = 0; i < n; i++) {
    let s = ((i / n) * per + off) % per; if (s < 0) s += per; let x, y;
    if (s < L) { x = -L / 2 + s; y = 0.17; } else if (s < L + 0.3) { const a = (s - L) / 0.3 * Math.PI; x = L / 2 + Math.sin(a) * 0.05; y = Math.cos(a) * 0.17; } else if (s < 2 * L + 0.3) { x = L / 2 - (s - L - 0.3); y = -0.17; } else { const a = (s - 2 * L - 0.3) / 0.3 * Math.PI; x = -L / 2 - Math.sin(a) * 0.05; y = -Math.cos(a) * 0.17; }
    mtx.makeTranslation(x, y, z); tr.userData.lugs.setMatrixAt(k++, mtx);
  }
  tr.userData.lugs.instanceMatrix.needsUpdate = true;
  tr.traverse((o) => { if (o.userData.spin) o.rotation.y = -off * 6; });
}

/* ---------- lingkungan ---------- */
function world(scene) {
  const sky = document.createElement("canvas"); sky.width = 2; sky.height = 256; const g = sky.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#7cc8f5"); gr.addColorStop(0.6, "#cdeefc"); gr.addColorStop(1, "#f3fbff"); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const tx = new THREE.CanvasTexture(sky); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx; scene.fog = new THREE.Fog(0xdff3fd, 14, 34);
  const hemi = new THREE.HemisphereLight(0xeaf6ff, 0xb98a55, 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); sun.position.set(-4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -3, near: 1, far: 30 }); sun.shadow.bias = -0.0005; sun.shadow.radius = 4; scene.add(sun);
  // pulau: tanah + tebing
  const top = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.4, 64), M(C.dirt, { r: 0.95 })); top.position.y = -0.2; top.scale.z = 0.5; top.receiveShadow = true; scene.add(top);
  const grass = new THREE.Mesh(new THREE.CylinderGeometry(7.35, 7.35, 0.12, 64), M(0x8fd07a, { r: 0.9 })); grass.position.set(0, -0.06, -0.1); grass.scale.z = 0.55; grass.receiveShadow = true; scene.add(grass); top.position.y = -0.18; top.position.z = 0.05; top.renderOrder = 1;
  const cliff = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.4, 48), M(0x9b7a52, { r: 1 })); cliff.rotation.x = Math.PI; cliff.position.y = -2.1; cliff.scale.z = 0.5; scene.add(cliff);
  // bukit belakang
  for (const [x, z, s, c] of [[-4.5, -3, 1.6, 0x9fdc8a], [-1, -3.6, 2.2, 0xb4e69c], [3.6, -3.2, 1.8, 0x9fdc8a]]) { const h = sph(s, c, { r: 0.95 }); h.scale.y = 0.5; at(h, x, -0.2, z); h.receiveShadow = true; scene.add(h); }
  // pohon & kerucut
  for (const [x, z] of [[-6, -1.3], [5.8, -1.6], [-3.2, -2.2], [6.3, 0.4]]) { const t = cyl(0.08, 0.5, 0x9b6a3c); at(t, x, 0.25, z); scene.add(t); const c = sph(0.42, 0x5fc27a, { r: 0.8 }); at(c, x, 0.75, z); scene.add(c); }
  for (const [x, z] of [[-3.9, 1.2], [3.9, 1.2], [-1.5, 1.6], [1.5, 1.6]]) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 18), M(C.ora)); at(k, x, 0.18, z); k.castShadow = true; scene.add(k); const b = cyl(0.1, 0.05, C.white); at(b, x, 0.2, z); scene.add(b); }
  // awan
  const clouds = new THREE.Group(); scene.add(clouds);
  for (let i = 0; i < 6; i++) { const cg = new THREE.Group(); for (let j = 0; j < 4; j++) { const s = sph(0.5 + Math.random() * 0.4, C.white, { r: 1 }); s.castShadow = false; at(s, j * 0.6, Math.random() * 0.3, Math.random() * 0.3); cg.add(s); } cg.position.set(-12 + i * 5, 4.5 + Math.random() * 2, -8 - Math.random() * 4); clouds.add(cg); }
  return { clouds };
}

/* ---------- partikel asap/debu ---------- */
function puffs(scene) {
  const pool = []; const geo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 1 })); m.visible = false; scene.add(m); pool.push({ m, life: 0 }); }
  return {
    emit(x, y, z, col, vy = 0.6, size = 0.08) { const p = pool.find((p) => p.life <= 0); if (!p) return; p.life = 1; p.m.visible = true; p.m.position.set(x, y, z); p.m.material.color.set(col); p.v = new THREE.Vector3((Math.random() - 0.5) * 0.3, vy * (0.7 + Math.random() * 0.5), (Math.random() - 0.5) * 0.3); p.s = size; },
    step(dt) { for (const p of pool) if (p.life > 0) { p.life -= dt * 0.9; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(p.s * (1 + (1 - p.life) * 2.2)); p.m.material.opacity = Math.max(0, p.life) * 0.55; if (p.life <= 0) p.m.visible = false; } },
  };
}

/* ---------- butiran ---------- */
function grainMesh(scene, n) {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), M(0xffffff, { r: 0.95 }), n); im.castShadow = true; im.receiveShadow = true; im.count = 0; scene.add(im);
  const col = new THREE.Color(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  return function (ps) {
    const k = Math.min(ps.length, n); im.count = k;
    for (let i = 0; i < k; i++) {
      const p = ps[i]; const z = ((i * 7919) % 100) / 100 * 0.6 - 0.3, r = p.r / S * 1.15;
      pos.set(X(p.x), Y(p.y), z); sc.setScalar(r); q.setFromEuler(new THREE.Euler(i, i * 2, 0)); mtx.compose(pos, q, sc); im.setMatrixAt(i, mtx); im.setColorAt(i, col.set(p.c));
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  };
}

/* ---------- kendaraan ---------- */
function build(id, scene) {
  const R = { root: new THREE.Group() }; scene.add(R.root);
  const add = (o) => (R.root.add(o), o);
  if (id === "eks") {
    const base = add(new THREE.Group()); R.base = base;
    R.tr = tracks(2.0); at(R.tr, X(170), Y(395)); base.add(R.tr);
    const up = new THREE.Group(); R.up = up; at(up, X(175), Y(355)); base.add(up);
    up.add(at(rbox(1.9, 0.62, 1.0, C.yel, 0.14), -0.05, 0));
    up.add(at(rbox(0.5, 0.5, 0.9, 0x8c93a8, 0.12), -0.95, 0.12));
    const cb = cabin(0.8, 0.85, 0.8, C.yel); at(cb, -0.35, 0.3, 0.05); up.add(cb);
    up.add(lamp(0.9, 0.12, 0.35)); up.add(lamp(0.9, 0.12, -0.35));
    R.pipe = at(cyl(0.05, 0.35, C.dark), -0.75, 0.55, -0.3); up.add(R.pipe);
    R.boom = new THREE.Group(); at(R.boom, X(175), Y(318), 0.1); R.root.add(R.boom);
    R.boom.add(at(rbox(1.8, 0.22, 0.26, C.yel, 0.1), 0.9, 0));
    R.boom.add(at(cyl(0.11, 0.3, 0xc9ced9), 0, 0).rotateX(Math.PI / 2));
    R.stick = new THREE.Group(); at(R.stick, 1.8, 0); R.boom.add(R.stick);
    R.stick.add(at(rbox(1.3, 0.18, 0.22, C.yel, 0.08), 0.65, 0));
    R.stick.add(at(cyl(0.1, 0.3, 0xc9ced9), 0, 0).rotateX(Math.PI / 2));
    R.piston = at(cyl(0.05, 1.0, 0xd9dde6, 12, { m: 0.5, r: 0.3 }), 0.5, 0.2).rotateZ(Math.PI / 2); R.boom.add(R.piston);
    R.bkt = new THREE.Group(); at(R.bkt, 1.3, 0); R.stick.add(R.bkt);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.46, 0); sh.lineTo(0.46, -0.4); sh.lineTo(0, -0.22); sh.closePath();
    for (const z of [-0.26, 0.22]) { const sd = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), M(0x8c93a8, { m: 0.4, r: 0.4 })); sd.position.z = z; sd.castShadow = true; R.bkt.add(sd); }
    const pl1 = rbox(0.48, 0.04, 0.52, 0x8c93a8, 0.02, { m: 0.4 }); at(pl1, 0.23, 0); R.bkt.add(pl1);
    const pl2 = rbox(0.04, 0.42, 0.52, 0x8c93a8, 0.02, { m: 0.4 }); at(pl2, 0.46, -0.2); R.bkt.add(pl2);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 8), M(0x6b7186)); at(t, 0.46, -0.45, -0.18 + i * 0.12).rotateZ(Math.PI); R.bkt.add(t); }
    // truk diam
    const tk = add(new THREE.Group()); R.truck = tk;
    const bed = new THREE.Group(); tk.add(bed);
    bed.add(at(rbox(1.74, 0.06, 0.9, C.ora, 0.03), X(565), Y(395)));
    bed.add(at(rbox(0.06, 0.66, 0.9, C.ora, 0.03), X(480), Y(361)));
    bed.add(at(rbox(0.06, 0.66, 0.9, C.ora, 0.03), X(650), Y(361)));
    bed.add(at(rbox(1.74, 0.66, 0.05, C.ora, 0.02, { t: 0.55 }), X(565), Y(361), -0.45));
    const c2 = cabin(0.8, 0.9, 0.9, C.ora); at(c2, X(700), Y(382)); tk.add(c2);
    tk.add(at(rbox(2.6, 0.18, 0.7, C.dark, 0.06), X(600), Y(402)));
    for (const x of [505, 625, 710]) { const a = axlePair(0.2, [-0.38, 0.38]); at(a, X(x), Y(405)); tk.add(a); }
  }
  if (id === "truk") {
    const t = add(new THREE.Group()); R.t = t;
    t.add(at(rbox(2.9, 0.22, 0.8, C.dark, 0.06), 0.75, Y(364)));
    R.cab = cabin(0.96, 0.86, 0.95, C.ora); at(R.cab, 1.68, Y(362)); t.add(R.cab);
    t.add(lamp(2.17, Y(330), 0.3)); t.add(lamp(2.17, Y(330), -0.3));
    R.pipe = at(cyl(0.05, 0.4, C.dark), 1.15, Y(300), -0.4); t.add(R.pipe);
    R.wh = [-0.3, 0.4, 1.75].map((x) => { const a = axlePair(0.22, [-0.42, 0.42]); at(a, x, Y(400)); t.add(a); return a; });
    R.bed = new THREE.Group(); at(R.bed, -0.6, Y(352)); t.add(R.bed);
    R.bed.add(at(rbox(1.72, 0.06, 0.92, C.ora, 0.03), 0.85, 0));
    R.bed.add(at(rbox(0.06, 0.62, 0.92, C.ora, 0.03), 1.7, 0.31));
    for (const z of [-0.46, 0.46]) R.bed.add(at(rbox(1.72, 0.62, 0.05, C.ora, 0.02, { t: z > 0 ? 0.45 : 1 }), 0.85, 0.31, z));
    R.gate = new THREE.Group(); at(R.gate, 0, 0.62); R.bed.add(R.gate); R.gate.add(at(rbox(0.06, 0.62, 0.92, 0xe07a33, 0.03), 0, -0.31));
    R.piston = at(cyl(0.05, 0.6, 0xd9dde6, 12, { m: 0.5 }), 0.9, Y(372)); t.add(R.piston);
  }
  if (id === "crane") {
    const tw = add(new THREE.Group());
    for (let y = 0.3; y < Y(90); y += 0.3) { tw.add(at(rbox(0.44, 0.05, 0.44, C.yel, 0.02), X(132), y)); for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) tw.add(at(rbox(0.05, 0.3, 0.05, C.yel, 0.02), X(132) + dx, y - 0.15, dz)); }
    tw.add(at(rbox(7.4, 0.2, 0.36, C.yel, 0.05), X(410), Y(83)));
    for (let x = 50; x < 780; x += 30) tw.add(at(rbox(0.04, 0.3, 0.04, C.yel), X(x), Y(83)).rotateZ(0.6));
    tw.add(at(rbox(0.6, 0.38, 0.5, 0x8c93a8, 0.08), X(70), Y(78)));
    const cb = cabin(0.6, 0.45, 0.5, C.yel); at(cb, X(170), Y(74), 0.3); tw.add(cb);
    tw.add(at(rbox(0.9, 0.2, 0.9, 0x8c93a8, 0.05), X(132), 0.1));
    R.trolley = at(rbox(0.36, 0.16, 0.42, 0x555b73, 0.05), 0, Y(100)); R.root.add(R.trolley);
    R.cable = cyl(0.012, 1, 0x333333, 8); R.root.add(R.cable);
    R.hook = new THREE.Group(); R.root.add(R.hook);
    R.hook.add(sph(0.08, C.ora)); const hk = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 20, Math.PI * 1.4), M(0x8c93a8, { m: 0.6, r: 0.3 })); hk.position.y = -0.14; hk.rotation.z = -0.3; R.hook.add(hk);
    R.boxes = [];
  }
  if (id === "bul") {
    R.tr = tracks(2.0); add(R.tr);
    R.body = add(new THREE.Group());
    R.body.add(at(rbox(1.8, 0.66, 1.0, C.yel, 0.14), 1.0, Y(343)));
    const cb = cabin(0.86, 0.84, 0.86, C.yel); at(cb, 0.73, Y(320)); R.body.add(cb);
    R.body.add(lamp(1.9, Y(332), 0.32)); R.body.add(lamp(1.9, Y(332), -0.32));
    R.pipe = at(cyl(0.05, 0.4, C.dark), 0.4, Y(290), -0.35); R.body.add(R.pipe);
    R.blade = new THREE.Group(); R.body.add(R.blade);
    const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.3, 24, 1, true, Math.PI * 0.75, Math.PI * 0.5), M(0x8c93a8, { m: 0.45, r: 0.35, })); bl.material.side = THREE.DoubleSide; bl.rotation.x = Math.PI / 2; bl.castShadow = true; at(bl, 2.15, Y(371)); R.blade.add(bl);
    R.arm = at(rbox(0.8, 0.1, 0.1, C.navy, 0.04), 2.05, Y(355)); R.body.add(R.arm);
  }
  if (id === "stoom") {
    R.road = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1, 1.6), M(0xffffff, { r: 0.9 }), 80); R.road.receiveShadow = true; R.road.castShadow = true; add(R.road);
    R.stripes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.012, 0.08), M(0xffffff, { e: 0xffffff, ei: 0.1 }), 80); add(R.stripes);
    R.v = add(new THREE.Group());
    R.v.add(at(rbox(1.5, 0.6, 0.95, C.grn, 0.14), 0.65, Y(330)));
    R.cab = cabin(0.8, 0.8, 0.85, C.grn); at(R.cab, 0.5, Y(310)); R.v.add(R.cab);
    R.pipe = at(cyl(0.05, 0.4, C.dark), 0.2, Y(250), -0.35); R.v.add(R.pipe);
    R.rw = axlePair(0.3, [-0.42, 0.42]); R.v.add(R.rw);
    R.drum = new THREE.Group(); R.v.add(R.drum);
    const d = cyl(0.38, 1.0, 0xc9ced9, 32, { m: 0.55, r: 0.3 }); d.rotation.x = Math.PI / 2; R.drum.add(d);
    for (let i = 0; i < 6; i++) { const b = rbox(0.05, 0.02, 1.02, 0x8c93a8); const a = i * Math.PI / 3; at(b, Math.cos(a) * 0.38, Math.sin(a) * 0.38).rotateZ(a); R.drum.add(b); }
    R.fork = at(rbox(0.7, 0.16, 1.1, C.grn, 0.06), 1.45, Y(312)); R.v.add(R.fork);
  }
  if (id === "molen") {
    R.mold = add(new THREE.Group());
    R.mold.add(at(rbox(1.94, 0.06, 0.9, 0xd8c8a8, 0.03), X(125), Y(415)));
    for (const x of [30, 220]) R.mold.add(at(rbox(0.06, 0.86, 0.9, 0xb89a6a, 0.03), X(x), Y(372)));
    R.mold.add(at(rbox(1.94, 0.86, 0.05, 0xb89a6a, 0.02), X(125), Y(372), -0.45));
    const t = add(new THREE.Group()); R.t = t;
    t.add(at(rbox(3.0, 0.22, 0.8, C.dark, 0.06), 1.5, Y(364)));
    R.cab = cabin(0.92, 0.86, 0.95, C.sky); at(R.cab, 2.65, Y(362)); t.add(R.cab);
    t.add(lamp(3.12, Y(330), 0.3)); t.add(lamp(3.12, Y(330), -0.3));
    R.pipe = at(cyl(0.05, 0.4, C.dark), 2.1, Y(300), -0.42); t.add(R.pipe);
    R.wh = [0.4, 1.2, 2.5].map((x) => { const a = axlePair(0.22, [-0.42, 0.42]); at(a, x, Y(400)); t.add(a); return a; });
    R.drumP = new THREE.Group(); at(R.drumP, 1.1, Y(300)); R.drumP.rotation.z = 0.18; t.add(R.drumP);
    const prof = []; for (let i = 0; i <= 20; i++) { const u = i / 20; prof.push(new THREE.Vector2(0.15 + Math.sin(u * Math.PI) * 0.45 + u * 0.05, (u - 0.5) * 2.0)); }
    const cnv = document.createElement("canvas"); cnv.width = 256; cnv.height = 64; const g = cnv.getContext("2d"); g.fillStyle = "#f4f6fa"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#ff8a3d"; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 40, 64); g.lineTo(i * 32 + 24, 64); g.fill(); }
    const tx = new THREE.CanvasTexture(cnv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 1);
    R.drum = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.45 })); R.drum.rotation.z = Math.PI / 2; R.drum.castShadow = true; R.drumP.add(R.drum);
    R.chute = at(rbox(0.5, 0.06, 0.2, 0x8c93a8, 0.02, { m: 0.4 }), 0.0, Y(298)).rotateZ(0.6); t.add(R.chute);
  }
  return R;
}

/* ---------- sinkron sim → 3D ---------- */
function sync(id, R, s, t, dt, fx) {
  const moving = s._mv;
  if (id === "eks") {
    R.boom.rotation.z = -s.a1; R.stick.rotation.z = -s.a2; R.bkt.rotation.z = -s.a3;
    R.up.position.y = Y(355) + (moving ? Math.sin(t * 30) * 0.006 : Math.sin(t * 2) * 0.004);
    updTracks(R.tr, 0); R.piston.scale.y = 0.8 + Math.sin(-s.a1) * 0.2;
    fx.pipe = R.pipe; return X(420);
  }
  if (id === "truk") {
    R.t.position.x = X(s.x) + 0.0 + (X(0) - X(0)); R.t.position.x = (s.x - 400) / S;
    R.bed.rotation.z = s.tilt; R.gate.rotation.z = Math.min(0.9, Math.max(0, (s.tilt - 0.15) * 2)) * -1;
    R.piston.scale.y = 0.3 + s.tilt * 1.6; R.piston.rotation.z = -0.4 + s.tilt * 0.3;
    for (const a of R.wh) for (const w of a.userData.ws) w.rotation.z = -s.rot;
    R.cab.position.y = Y(362) + (moving ? Math.sin(t * 25) * 0.01 : 0);
    fx.pipe = R.pipe; fx.wheels = R.wh; return (s.x - 400) / S + 0.8;
  }
  if (id === "crane") {
    R.trolley.position.x = X(s.tx);
    const hx = X(s.hx), hy = Y(s.hy), tyv = Y(104); R.hook.position.set(hx, hy, 0); R.hook.rotation.z = -s.sw;
    const len = Math.hypot(hx - X(s.tx), hy - tyv); R.cable.scale.y = len; R.cable.position.set((hx + X(s.tx)) / 2, (hy + tyv) / 2, 0); R.cable.rotation.z = Math.atan2(hx - X(s.tx), tyv - hy) * -1 + 0;
    R.cable.rotation.z = -Math.atan2(X(s.tx) - hx, tyv - hy);
    const cols = [C.pink, C.sky, C.ora, C.grn];
    s.bx.forEach((b, i) => { if (!R.boxes[i]) { R.boxes[i] = rbox(b.w / S, b.h / S, 0.7, cols[i], 0.06); R.root.add(R.boxes[i]); } R.boxes[i].position.set(X(b.x + b.w / 2), Y(b.y + b.h / 2), 0); R.boxes[i].rotation.z = i === s.hold ? -s.sw * 0.6 : 0; });
    return X(s.tx) * 0.6;
  }
  if (id === "bul") {
    const x0 = (s.x - 400) / S; R.tr.position.set(x0 + 1.0, Y(395)); updTracks(R.tr, s.x / S);
    R.body.position.x = x0; R.body.position.y = moving ? Math.sin(t * 28) * 0.008 : 0;
    R.blade.position.y = s.bl / S; R.arm.position.y = Y(355) + s.bl / S * 0.5; R.arm.rotation.z = -0.3 + s.bl / 200;
    fx.pipe = R.pipe; fx.track = [x0 + 0.1, x0 + 1.9]; return x0 + 1.4;
  }
  if (id === "stoom") {
    const mtx = new THREE.Matrix4(), col = new THREE.Color(); let k = 0;
    s.h.forEach((h, i) => { const hh = (h + 14) / S; mtx.makeScale(1, hh, 1).setPosition(X(i * 10 + 5), Y(G) + hh / 2 - 0.14, 0); R.road.setMatrixAt(i, mtx); R.road.setColorAt(i, h < 1 ? col.set(0x4a4f63) : col.set(0x8b6a43).lerp(new THREE.Color(0x4a4f63), Math.max(0, 1 - h / 12) * 0.5));
      mtx.makeTranslation(X(i * 10 + 5), h < 1 && i % 4 < 2 ? Y(G) + 0.002 : -5, 0); R.stripes.setMatrixAt(k++, mtx); });
    R.road.instanceMatrix.needsUpdate = true; R.road.instanceColor.needsUpdate = true; R.stripes.instanceMatrix.needsUpdate = true;
    const road = (x) => (s.h[Math.max(0, Math.min(79, Math.floor(x / 10)))] || 0) / S;
    const yd = road(s.x + 160), yr = road(s.x + 20); const x0 = (s.x - 400) / S;
    R.v.position.set(x0, (yd + yr) / 2 + (moving ? Math.sin(t * 22) * 0.008 : 0), 0); R.v.rotation.z = Math.atan2(yd - yr, 1.4) * 0.6;
    R.rw.position.set(0.2, Y(392) + yr - (yd + yr) / 2); for (const w of R.rw.userData.ws) w.rotation.z = -s.rot * 2;
    R.drum.position.set(1.6, Y(368) + yd - (yd + yr) / 2); R.drum.rotation.z = -s.rot * 3;
    fx.pipe = R.pipe; return x0 + 0.9;
  }
  if (id === "molen") {
    const x0 = (s.x - 400) / S; R.t.position.x = x0;
    R.drum.rotation.y = s.dr * 2; for (const a of R.wh) for (const w of a.userData.ws) w.rotation.z = -s.rot;
    R.cab.position.y = Y(362) + (moving ? Math.sin(t * 25) * 0.01 : 0);
    fx.pipe = R.pipe; fx.wheels = R.wh; return x0 + 0.2;
  }
  return 0;
}

export function create(cv, id) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); const env = world(scene); const fx = puffs(scene);
  const cam = new THREE.PerspectiveCamera(38, 1.6, 0.1, 80);
  const R = build(id, scene); const drawGrains = grainMesh(scene, 260);
  let yaw = 0, yawT = 0, pitch = 0.32, focus = 0, last = performance.now(), drag = null, shake = 0;
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw: yawT, pitch }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => { if (!drag) return; yawT = Math.max(-0.9, Math.min(0.9, drag.yaw + (e.clientX - drag.x) / 300)); pitch = Math.max(0.12, Math.min(0.7, drag.pitch + (e.clientY - drag.y) / 400)); });
  const up = () => (drag = null); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  function resize() { const w = cv.clientWidth || 800, h = Math.round(w * 0.62); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  resize(); const ro = new ResizeObserver(resize); ro.observe(cv);
  let wasMv = false, squash = 0, smokeT = 0;
  return {
    render(s, t, moved) {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      s._mv = moved; if (moved && !wasMv) { squash = 1; shake = 0.4; } wasMv = moved;
      const f = sync(id, R, s, t, dt, fx);
      squash = Math.max(0, squash - dt * 4); const sq = Math.sin(squash * Math.PI) * 0.05; R.root.scale.set(1 + sq * 0.5, 1 - sq, 1);
      if (s.ps) drawGrains(s.ps);
      // asap knalpot
      smokeT += dt; const rate = moved ? 0.05 : 0.35;
      if (fx.pipe && smokeT > rate) { smokeT = 0; const p = new THREE.Vector3(); fx.pipe.getWorldPosition(p); fx.emit(p.x, p.y + 0.2, p.z, moved ? 0x8a8f9c : 0xc8ccd6, 0.7, moved ? 0.07 : 0.05); }
      if (moved && Math.random() < 0.35) { const wx = fx.track ? fx.track[Math.random() < 0.5 ? 0 : 1] : f - 0.8 + Math.random(); fx.emit(wx, 0.05, 0.45 * (Math.random() < 0.5 ? -1 : 1), 0xd9b98a, 0.3, 0.06); }
      fx.step(dt);
      env.clouds.children.forEach((c, i) => { c.position.x += dt * (0.15 + i * 0.03); if (c.position.x > 16) c.position.x = -16; });
      // kamera
      focus += (Math.max(-2.2, Math.min(2.2, f)) - focus) * Math.min(1, dt * 2.5); yaw += (yawT + Math.sin(t * 0.25) * 0.06 - yaw) * Math.min(1, dt * 3);
      shake = Math.max(0, shake - dt); const sh = shake * 0.02;
      const dist = id === "crane" ? 11.5 : 9.2, ly = id === "crane" ? 1.9 : 1.15; cam.position.set(focus + Math.sin(yaw) * dist + (Math.random() - 0.5) * sh, ly + 0.25 + Math.sin(pitch) * dist * 0.55 + (Math.random() - 0.5) * sh, Math.cos(yaw) * dist);
      cam.lookAt(focus, ly, 0);
      renderer.render(scene, cam);
    },
    dispose() { ro.disconnect(); renderer.dispose(); scene.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
