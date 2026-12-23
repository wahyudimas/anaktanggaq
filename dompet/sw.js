// Dompet tetap bisa dibuka tanpa internet setelah dibuka sekali.
const V = "atq-dompet-v2", ART = "arisan ayah ayam bakso bensin bocor bolu buku bunda catat celengan dompet eskopi gaji grafik hati ikan keranjang kopi kotak listrik mudik nasi obat perisai popok sayur sepeda struk susu target telur tempe wifi".split(" ");
const FILES = ["./", "dompet.css", "alat.js", "dompet.js", "manifest.webmanifest", "icon-192.png", "fonts/plus-jakarta-sans.woff2", ...ART.map((a) => `art/${a}.webp`)];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
// Hanya membersihkan cache lama milik Dompet, bukan milik game lain di situs yang sama
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("atq-dompet-") && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then((x) => x.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
