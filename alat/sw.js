// Semua alat tetap bisa dibuka tanpa internet setelah salah satunya dibuka sekali.
const V = "atq-alat-v1", APP = "laundry kos invoice barbershop gaji menu-qr harga-jual bangun kue affiliate muslimah makan".split(" "), ART = "bangun barber bata belanja bulan bunga busa catat ember gunting ide jam kalender kasur kaus keranjang koin kotak kue kunci mentega palu panci papan perkakas pintu piring ponsel rumah salad sempoa sepatu struk target tart tasbih video".split(" ");
const FILES = ["./", "inti.css", "inti.js", "fonts/plus-jakarta-sans.woff2", "kue/resep.js", "makan/menu.js", "menu-qr/qrcode.js", "menu-qr/fflate.js", "menu-qr/kode.js", "menu-qr/lihat/", "menu-qr/lihat/lihat.js", ...APP.flatMap((a) => ["", "app.js", "manifest.webmanifest", "icon-192.png"].map((f) => `${a}/${f}`)), ...ART.map((a) => `art/${a}.webp`)];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
// Hanya membersihkan cache lama milik alat ini, bukan milik game atau Dompet di situs yang sama
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("atq-alat-") && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then((x) => x.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
