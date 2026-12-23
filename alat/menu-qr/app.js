// Menu QR: susun menu, cetak QR per meja, pesanan masuk lewat WhatsApp.
const alamat = (meja = "") => new URL("lihat/", location.href).href.split(/[?#]/)[0] + "#" + kodeMenu(D) + (meja ? "." + meja : "");
const MAX = 1200; // kira-kira 50 menu. Lebih panjang dari ini kotak QR terlalu kecil untuk dipindai dengan nyaman
const siap = () => D.menu.length && D.usaha.nama;
const wajar = () => /^62\d{8,13}$/.test(phone(D.usaha.hp));
function qrSvg(url) {
  const q = qrcode(0, url.length > 700 ? "L" : "M"); q.addData(url, "Byte"); q.make();
  const n = q.getModuleCount(); let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w - 1; }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="qr" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="Kode QR menu"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
const kartu = (meja) => `<div class="kartu"><b style="font-size:15pt">${esc(D.usaha.nama)}</b><br>Pindai untuk melihat menu${wajar() ? " dan memesan" : ""}<div style="width:88mm;margin:4pt auto">${qrSvg(alamat(meja))}</div>${meja ? `<b style="font-size:17pt">Meja ${meja}</b>` : ""}</div>`;
const groups = () => [...new Set(D.menu.map((x) => x.kategori))];

jalankan({
  id: "menu-qr", nama: "Menu QR", gambar: "piring", kalimat: "Pelanggan memindai QR, melihat menu, lalu memesan lewat WhatsApp.",
  tabs: [["menu", "Menu", "utensils"], ["qr", "QR", "qr-code"]],
  skema: { usaha: { nama: "t40", hp: "t20", catatan: "t160", meja: "n" }, menu: [{ id: "id", nama: "t60", harga: "n", kategori: "t30", ket: "t120", habis: "b" }], cetak: "t2400" },
  awal: () => field.text("nama", "Nama tempat makan", "", { ph: "Warung Bu Tini", max: 40, req: 1 }) + field.tel("hp", "WhatsApp penerima pesanan", "", { small: "Boleh diisi nanti. Tanpa nomor, pelanggan hanya bisa melihat menu." }),
  mulai(f) { D.usaha = { nama: text(f.nama, 40), hp: text(f.hp, 20), catatan: "", meja: 0 }; },
  siap: "Siap. Tambahkan menu pertama",
  contoh: () => ({ usaha: { nama: "Warung Bu Tini", hp: "081200000000", catatan: "Buka 08.00 sampai 21.00. Bisa minta tidak pedas.", meja: 6 }, menu: [["Nasi ayam geprek", 18000, "Makanan", "Sambal bisa dipisah"], ["Nasi goreng kampung", 17000, "Makanan", "Telur, ayam suwir"], ["Soto ayam", 16000, "Makanan", ""], ["Mi goreng telur", 14000, "Makanan", ""], ["Tahu crispy", 10000, "Camilan", "Isi 8"], ["Pisang goreng", 10000, "Camilan", "Isi 5"], ["Es teh manis", 5000, "Minuman", ""], ["Es jeruk", 7000, "Minuman", ""], ["Kopi susu", 12000, "Minuman", "Panas atau dingin"]].map(([nama, harga, kategori, ket], i) => ({ id: "m" + i, nama, harga, kategori, ket, habis: i === 5 })) }),
  layar: {
    menu: () => head(esc(D.usaha.nama || "Menu"), add("menu", "Menu")) + (D.cetak && D.cetak !== kodeMenu(D) ? `<p class="note">Menu berubah sejak QR terakhir dicetak. QR lama masih menampilkan menu lama, jadi cetak ulang sebelum dipakai.</p>` : "") +
      (D.menu.length ? groups().map((k) => `<div><div class="h">${esc(k)}<span>${D.menu.filter((x) => x.kategori === k).length} menu</span></div>${rows(D.menu.filter((x) => x.kategori === k).map((x) => row("menu", x.id, "", esc(x.nama), esc(x.ket), rp(x.harga) + (x.habis ? tag("Habis", "bad") : ""))))}</div>`).join("") : emptyBox("piring", "Menu masih kosong", "Tambahkan makanan dan minuman, lalu QR-nya jadi sendiri.", add("menu", "Tambah menu"))),
    qr() {
      if (!siap()) return head("QR") + emptyBox("ponsel", "QR belum bisa dibuat", "Isi nama tempat dan minimal satu menu dulu.", D.usaha.nama ? open_("menu", "", "Tambah menu", "btn p") : open_("atur", "", "Isi nama tempat", "btn p"));
      const url = alamat(), long = url.length > MAX;
      return head("QR", `<a class="btn s p" href="${esc(url)}" target="_blank" rel="noopener">${I("eye")}Coba</a>`) + (long ? `<p class="note">Menunya terlalu panjang untuk satu QR yang mudah dipindai. Pendekkan keterangan atau kurangi menu, atau bagikan tautannya saja.</p>` : `${url.length > 700 ? `<p class="note">Menunya banyak, jadi QR-nya rapat. Cetak minimal selebar 8 cm dan coba pindai dulu.</p>` : ""}<div class="card center">${qrSvg(url)}<b>${esc(D.usaha.nama)}</b><span class="mute">Pindai dengan kamera HP</span></div>`) +
        (wajar() ? "" : `<div class="note">Nomor WhatsApp belum diisi atau belum lengkap, jadi pelanggan hanya bisa melihat menu. ${open_("atur", "", "Isi nomor", "btn s")}</div>`) +
        `<div class="acts">${long ? "" : act("cetak", "", I("printer") + (D.usaha.meja ? `Cetak QR untuk ${D.usaha.meja} meja` : "Cetak QR"), "btn p w") + act("gambar", "", I("image") + "Simpan QR sebagai gambar", "btn w")}${act("tautan", "", I("link") + "Salin tautan menu", "btn w")}</div><p class="mute">Isi menu tersimpan di dalam QR-nya. Kalau harga atau menu berubah, QR perlu dicetak ulang. Coba pindai satu lembar dulu sebelum mencetak semuanya.</p>`;
    },
  },
  panel: {
    menu(id) { const x = byId(D.menu, id) || { kategori: D.menu[D.menu.length - 1]?.kategori || "Makanan" }; return `<h3>${x.id ? "Ubah" : "Tambah"} menu</h3>` + form("menu", field.hidden("id", x.id || "") + field.text("nama", "Nama menu", x.nama, { req: 1, max: 60 }) + field.two(field.money("harga", "Harga", x.harga, { req: 1, ph: "15rb" }), field.text("kategori", "Kelompok", x.kategori, { req: 1, max: 30, list: "kat", options: [...new Set([...groups(), "Makanan", "Minuman", "Camilan"])] })) + field.text("ket", "Keterangan singkat", x.ket, { max: 120, ph: "Boleh dikosongkan" }) + field.check("habis", "Sedang habis", x.habis) + (x.id ? "" : `<button class="btn w" name="lagi" value="1">Simpan, lalu tambah lagi</button>`), "Simpan", x.id ? del("menu_hapus", id) : ""); },
  },
  aksi: {
    menu(f) { const harga = money(f.harga); if (!harga) return unread(); const x = { id: f.id || uid(), nama: text(f.nama, 60), harga, kategori: text(f.kategori, 30) || "Menu", ket: text(f.ket, 120), habis: !!f.habis }; if (byId(D.menu, x.id)) put(D.menu, x); else D.menu.push(x); return f.lagi ? { sheet: "menu", toast: `${x.nama} ditambahkan` } : { toast: "Menu disimpan" }; },
    menu_hapus(id) { drop(D.menu, id); return { toast: "Menu dihapus", undo: true }; },
    usaha(f) { D.usaha = { nama: text(f.nama, 40), hp: text(f.hp, 20), catatan: text(f.catatan, 160), meja: Math.min(200, whole(num(f.meja))) }; return { toast: "Disimpan" }; },
    cetak() { D.cetak = kodeMenu(D); return printHtml(`<div class="lembar">${D.usaha.meja ? Array.from({ length: D.usaha.meja }, (_, i) => kartu(i + 1)).join("") : kartu("")}</div>`); },
    tautan: () => ({ copy: alamat(), toast: "Tautan menu disalin" }),
    async gambar() {
      const img = new Image(); img.src = "data:image/svg+xml," + encodeURIComponent(qrSvg(alamat()).replace("<svg ", '<svg width="1400" height="1400" ')); await img.decode();
      const c = document.createElement("canvas"); c.width = 1400; c.height = 1560; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1400, 1560); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 1400, 1400); g.fillStyle = "#000"; g.textAlign = "center"; g.font = `800 64px "Plus Jakarta Sans",sans-serif`; g.fillText(D.usaha.nama, 700, 1470, 1300);
      D.cetak = kodeMenu(D); const blob = await new Promise((r) => c.toBlob(r, "image/png")); download("qr-menu.png", blob); return { toast: "Gambar QR diunduh", stay: true };
    },
  },
  atur: () => form("usaha", field.text("nama", "Nama tempat makan", D.usaha.nama, { max: 40, req: 1 }) + field.tel("hp", "WhatsApp penerima pesanan", D.usaha.hp, { small: "Nomor ini bisa dilihat pelanggan yang memindai QR." }) + field.long("catatan", "Info untuk pelanggan", D.usaha.catatan, { max: 160, rows: 2, ph: "Jam buka, cara bayar" }) + field.num("meja", "Jumlah meja", D.usaha.meja, { ph: "0", small: "Setiap meja dapat QR sendiri, nomornya ikut di pesanan. Isi 0 kalau tidak perlu." })),
  excel: () => csv("menu", [["Kelompok", "Menu", "Harga", "Keterangan", "Habis"], ...D.menu.map((x) => [x.kategori, x.nama, x.harga, x.ket, x.habis ? "ya" : ""])]),
});
