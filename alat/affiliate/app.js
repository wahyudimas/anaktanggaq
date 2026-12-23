// Asisten Affiliate: ide pembuka, naskah, jadwal konten, produk, dan komisi yang benar-benar masuk.
const GAYA = {
  masalah: ["Masalah", ["Kalau kamu sering {masalah}, coba lihat ini dulu.", "Dulu aku juga {masalah}. Ini yang akhirnya aku pakai.", "Tiga hal yang bikin kamu terus {masalah}.", "Jangan beli {produk} sebelum tahu ini."]],
  coba: ["Uji coba", ["Aku coba {produk} selama seminggu, ini hasilnya di aku.", "Kita tes {produk}, beneran {manfaat} atau tidak?", "Unboxing {produk}, langsung kita pakai.", "{produk} kupakai tiap hari. Ini bagian yang kurang aku suka."]],
  banding: ["Perbandingan", ["{produk} atau yang biasa kamu pakai? Kita bandingkan.", "Dua barang, fungsi sama. Lihat bedanya di detik terakhir.", "Harganya beda jauh, apakah hasilnya juga beda?"]],
  cara: ["Cara pakai", ["Cara pakai {produk} yang sering salah.", "Tiga cara pakai {produk} yang jarang orang tahu.", "Kalau baru beli {produk}, lakukan ini dulu."]],
  cerita: ["Cerita", ["Awalnya aku ragu beli {produk}.", "Ada yang tanya di komentar soal {produk}, ini jawabanku.", "Barang yang paling sering kupakai minggu ini: {produk}."]],
};
const AJAK = ["Detail dan harganya ada di keranjang. Cek dulu ulasannya sebelum beli.", "Kalau cocok sama kebutuhanmu, linknya ada di keranjang.", "Simpan dulu videonya, siapa tahu nanti butuh."];
const fill = (s, x) => s.replace(/\{(\w+)\}/g, (_, k) => x[k] || { produk: "barang ini", masalah: "mengalami ini", manfaat: "sebagus itu" }[k]).replace(/^./, (c) => c.toUpperCase());
const naskah = (x, hook, n = 0) => { const p = (x.poin || "").split(/\n|;/).map((y) => y.trim()).filter(Boolean); return `PEMBUKA (0 sampai 3 detik)\n${hook}\nGambar: ${n % 2 ? "wajahmu dekat kamera, barang sudah di tangan" : "langsung tunjukkan masalah atau barangnya, tanpa salam"}\n\nISI (3 sampai 20 detik)\n${(p.length ? p : ["Tunjukkan barangnya dari dekat", "Pakai langsung di depan kamera", "Sebut satu kekurangannya dengan jujur"]).map((y, i) => `${i + 1}. ${y}`).join("\n")}\n\nPENUTUP (3 sampai 5 detik)\n${AJAK[n % AJAK.length]}\n\nTulis di keterangan: video ini berisi tautan affiliate.`; };
const STATUS = [["ide", "Ide", ""], ["naskah", "Naskah siap", "p"], ["rekam", "Sudah direkam", "warn"], ["tayang", "Tayang", "ok"]];
const stag = (s) => { const x = STATUS.find((y) => y[0] === s); return tag(x[1], x[2]); };
const SAMPEL = [["tidak", "Tanpa sampel"], ["ajukan", "Sudah diajukan"], ["terima", "Sudah diterima"], ["beli", "Beli sendiri"]];
const per = (p) => Math.round((p.harga * p.komisi) / 100), masuk = (id) => sum(D.komisi.filter((k) => k.produk === id), (k) => k.jumlah);
const nameOf = (id) => byId(D.produk, id)?.nama || "";

jalankan({
  id: "affiliate", nama: "Asisten Affiliate", gambar: "video", kalimat: "Dari ide pembuka sampai catatan komisi, konten affiliate jadi lebih teratur.",
  tabs: [["ide", "Ide", "lightbulb"], ["jadwal", "Jadwal", "calendar-days"], ["produk", "Produk", "package"], ["komisi", "Komisi", "wallet"]],
  ui: { gaya: "masalah", isian: "", lihat: "jalan" },
  skema: {
    draf: { produk: "t60", masalah: "t80", manfaat: "t80", poin: "t400" },
    produk: [{ id: "id", nama: "t60", link: "t300", harga: "n", komisi: "f", sampel: SAMPEL.map((x) => x[0]), catatan: "t200" }],
    konten: [{ id: "id", judul: "t160", produk: "ref", tgl: "d", status: STATUS.map((x) => x[0]), naskah: "t2000", link: "t300", tonton: "n" }],
    komisi: [{ id: "id", tgl: "d", jumlah: "n", produk: "ref", catatan: "t80" }], target: "n", mingguan: "n",
  },
  kosong: () => ({ mingguan: 5 }),
  awal: () => field.num("mingguan", "Target video per minggu", 5, { req: 1, small: "Pilih jumlah yang sanggup kamu jalani, bisa diubah kapan saja." }),
  mulai(f) { D.mingguan = Math.max(1, whole(num(f.mingguan))); },
  contoh() {
    const p = [["Rak bumbu susun", 45000, 10, "terima"], ["Lampu tidur sensor", 39000, 12, "ajukan"], ["Botol minum 1 liter", 55000, 8, "beli"]].map(([nama, harga, komisi, sampel], i) => ({ id: "p" + i, nama, link: "", harga, komisi, sampel, catatan: "" }));
    return { draf: { produk: "rak bumbu susun", masalah: "kehabisan tempat di dapur", manfaat: "bikin rapi", poin: "Bisa diputar, jadi bumbu belakang gampang diambil\nMuat 12 botol kecil\nKurangnya: kaki karetnya agak licin" }, produk: p, target: 500000, mingguan: 5,
      konten: [["Kalau kamu sering kehabisan tempat di dapur, coba lihat ini dulu.", "p0", 0, "rekam"], ["Kita tes lampu tidur sensor, beneran terang atau tidak?", "p1", -1, "naskah"], ["Botol minum 1 liter kupakai tiap hari. Ini kurangnya.", "p2", -3, "ide"], ["Tiga cara pakai rak bumbu yang jarang orang tahu.", "p0", 2, "tayang"], ["Unboxing botol minum 1 liter, langsung kita pakai.", "p2", 4, "tayang"]].map(([judul, produk, ago, status], i) => ({ id: "k" + i, judul, produk, tgl: daysAgo(ago), status, naskah: "", link: "", tonton: status === "tayang" ? 1200 + i * 310 : 0 })),
      komisi: [[13500, "p0", 1], [9360, "p1", 3], [4400, "p2", 5]].map(([jumlah, produk, ago], i) => ({ id: "c" + i, jumlah, produk, tgl: daysAgo(ago), catatan: "" })) };
  },
  layar: {
    ide() {
      const x = D.draf, list = GAYA[U.gaya][1];
      return head("Ide konten") + `<button type="button" class="card draf" data-s="draf" data-v=""><span class="mute">Barang yang mau dibahas</span><b class="mid">${esc(x.produk) || "Isi barangnya dulu"}</b><span class="mute">${x.masalah ? `Untuk yang ${esc(x.masalah)}` : "Ketuk untuk mengisi, contoh di bawah akan menyesuaikan"}</span></button>` + seg("gaya", Object.entries(GAYA).map(([k, v]) => [k, v[0]])) +
        rows(list.map((h, i) => row("naskah", U.gaya + "|" + i, chip("ide"), esc(fill(h, x)), "Ketuk untuk jadi naskah"))) + `<p class="note">Pakai pengalamanmu sendiri. Jangan menulis hasil yang tidak kamu alami, dan beri tahu penonton kalau ada tautan affiliate.</p>`;
    },
    jadwal() {
      const from = plusDays(dayKey(), -((new Date().getDay() + 6) % 7)), wk = D.konten.filter((k) => k.status === "tayang" && k.tgl >= from && k.tgl <= dayKey()).length, list = D.konten.filter((k) => (U.lihat === "jalan" ? k.status !== "tayang" : k.status === "tayang")).sort((a, b) => (U.lihat === "jalan" ? a.tgl.localeCompare(b.tgl) : b.tgl.localeCompare(a.tgl)));
      return head("Jadwal", add("konten", "Konten")) + hero("Tayang minggu ini", `${wk} <small style="font-size:20px">dari ${D.mingguan}</small>`, `<div class="bar" style="width:100%"><i style="width:${Math.min(100, (wk / Math.max(1, D.mingguan)) * 100)}%"></i></div>`) + seg("lihat", [["jalan", "Disiapkan"], ["tayang", "Sudah tayang"]]) +
        (list.length ? rows(list.map((k) => row("konten", k.id, `<span class="chip3d ini sm">${toDate(k.tgl || dayKey()).getDate()}</span>`, esc(k.judul), `${niceDate(k.tgl)}${k.produk ? `, ${esc(nameOf(k.produk))}` : ""}${k.tonton ? `<br>${nf(k.tonton)} tayangan` : ""}`, k.status !== "tayang" && k.tgl < dayKey() ? tag("Terlewat", "bad") : stag(k.status)))) : emptyBox("kalender", "Belum ada konten di sini", "Ambil dari menu Ide, atau tulis judulmu sendiri.", add("konten", "Tambah konten"))) + (U.lihat === "jalan" ? act("minggu", "", I("sparkles") + "Isi 7 hari ke depan dari ide", "btn w") : "");
    },
    produk: () => head("Produk", add("produk", "Produk")) + (D.produk.length ? rows(D.produk.map((p) => row("produk", p.id, chip("kotak"), esc(p.nama), `Komisi ${rp(per(p))} per barang<br>${D.konten.filter((k) => k.produk === p.id && k.status === "tayang").length} video tayang, masuk ${rp(masuk(p.id))}`, tag(SAMPEL.find((s) => s[0] === p.sampel)[1], p.sampel === "terima" ? "ok" : p.sampel === "ajukan" ? "warn" : "")))) : emptyBox("kotak", "Belum ada produk", "Catat barang yang kamu promosikan, komisinya, dan status sampelnya.", add("produk", "Tambah produk"))),
    komisi() {
      const list = D.komisi.filter((k) => k.tgl.startsWith(month)).sort(byDate()), t = sum(list, (k) => k.jumlah), avg = D.produk.filter((p) => per(p)), one = avg.length ? sum(avg, per) / avg.length : 0;
      return head("Komisi", add("komisi", "Catat")) + monthNav() + hero("Komisi masuk", rp(t), D.target ? `<span>Target ${rp(D.target)}</span><div class="bar" style="width:100%"><i style="width:${Math.min(100, (t / D.target) * 100)}%"></i></div>` : open_("target", "", "Pasang target", "btn s")) +
        (D.target && one ? `<button type="button" class="card draf" data-s="target" data-v=""><b>${t >= D.target ? "Target bulan ini tercapai" : `Kurang ${rp(D.target - t)}`}</b><span class="mute">${t >= D.target ? "Ketuk untuk mengubah target." : `Kira-kira ${nf(Math.ceil((D.target - t) / one))} barang terjual, dengan komisi rata-rata ${rp(one)}. Ini hitungan, bukan janji hasil.`}</span></button>` : "") +
        (list.length ? rows(list.map((k) => row("komisi", k.id, chip("koin"), esc(nameOf(k.produk) || k.catatan || "Komisi"), niceDate(k.tgl), rp(k.jumlah)))) : `<p class="mute">Catat komisi setelah benar-benar cair, supaya angkanya tidak menipu diri sendiri.</p>`);
    },
  },
  panel: {
    draf: () => `<h3>Barang yang mau dibahas</h3>` + form("draf", field.text("produk", "Nama barang", D.draf.produk, { req: 1, max: 60, list: "produk", options: D.produk.map((p) => p.nama), ph: "rak bumbu susun" }) + field.text("masalah", "Masalah yang dibantu", D.draf.masalah, { max: 80, ph: "kehabisan tempat di dapur", small: "Isi lanjutan kalimat “kalau kamu sering …”" }) + field.text("manfaat", "Manfaatnya", D.draf.manfaat, { max: 80, ph: "bikin rapi" }) + field.long("poin", "Yang mau ditunjukkan", D.draf.poin, { max: 400, rows: 4, ph: "Satu baris satu hal, termasuk kekurangannya" }), "Pakai"),
    naskah(v) { const [g, i] = v.split("|"), hook = fill(GAYA[g][1][i], D.draf); return `<h3>Naskah</h3>` + form("darinaskah", field.text("judul", "Kalimat pembuka", hook, { req: 1, max: 160 }) + field.long("naskah", "Naskah", naskah(D.draf, hook, Number(i)), { max: 2000, rows: 12 }) + field.two(field.pick("produk", "Produk", [["", "Tanpa produk"], ...D.produk.map((p) => [p.id, p.nama])], D.produk.find((p) => p.nama.toLowerCase() === D.draf.produk.toLowerCase())?.id || ""), field.date("tgl", "Rencana tayang", daysAgo(-1), { req: 1 })), "Masukkan ke jadwal"); },
    konten(id) { const k = byId(D.konten, id) || { tgl: daysAgo(-1), status: "ide" }; return `<h3>${k.id ? "Konten" : "Konten baru"}</h3>` + form("konten", field.hidden("id", k.id || "") + field.text("judul", "Judul atau pembuka", k.judul, { req: 1, max: 160 }) + field.radio("status", "Status", STATUS.map((s) => [s[0], s[1]]), k.status) + field.two(field.pick("produk", "Produk", [["", "Tanpa produk"], ...D.produk.map((p) => [p.id, p.nama])], k.produk), field.date("tgl", "Tanggal", k.tgl, { req: 1 })) + field.long("naskah", "Naskah", k.naskah, { max: 2000, rows: k.naskah ? 9 : 3 }) + (k.status === "tayang" ? field.num("tonton", "Jumlah tayangan", k.tonton) : ""), "Simpan", k.id ? `${k.naskah ? act("salin", id, I("copy") + "Salin naskah", "btn w") : ""}${del("konten_hapus", id)}` : ""); },
    produk(id) { const p = byId(D.produk, id) || { sampel: "tidak" }; return `<h3>${p.id ? "Ubah" : "Tambah"} produk</h3>` + form("produk", field.hidden("id", p.id || "") + field.text("nama", "Nama produk", p.nama, { req: 1, max: 60 }) + field.two(field.money("harga", "Harga jual", p.harga, { req: 1, ph: "45rb" }), field.num("komisi", "Komisi (%)", p.komisi, { req: 1 })) + field.radio("sampel", "Sampel", SAMPEL, p.sampel) + field.text("link", "Tautan affiliate", p.link, { max: 300 }) + field.text("catatan", "Catatan", p.catatan, { max: 200, ph: "Syarat dari penjual, batas waktu video" }), "Simpan", p.id ? `${p.link ? act("tautan", id, I("link") + "Salin tautan", "btn w") : ""}${del("produk_hapus", id)}` : ""); },
    komisi(id) { const k = byId(D.komisi, id) || { tgl: dayKey() }; return `<h3>${k.id ? "Ubah" : "Catat"} komisi</h3>` + form("komisi", field.hidden("id", k.id || "") + field.two(field.money("jumlah", "Jumlah", k.jumlah, { req: 1, ph: "Rp15.000" }), field.date("tgl", "Tanggal cair", k.tgl, { req: 1 })) + field.pick("produk", "Produk", [["", "Campuran"], ...D.produk.map((p) => [p.id, p.nama])], k.produk) + field.text("catatan", "Catatan", k.catatan, { max: 80 }), "Simpan", k.id ? del("komisi_hapus", id) : ""); },
    target: () => `<h3>Target komisi sebulan</h3>` + form("target", field.money("target", "Target", D.target, { ph: "500rb", small: "Dipakai untuk menghitung kira-kira berapa barang yang perlu terjual. Hasil tiap orang berbeda." })),
  },
  aksi: {
    draf(f) { D.draf = { produk: text(f.produk, 60), masalah: text(f.masalah, 80), manfaat: text(f.manfaat, 80), poin: text(f.poin, 400) }; return { toast: "Ide disesuaikan" }; },
    darinaskah(f) { D.konten.unshift({ id: uid(), judul: text(f.judul, 160), produk: f.produk, tgl: f.tgl, status: "naskah", naskah: text(f.naskah, 2000), link: "", tonton: 0 }); return { toast: "Masuk ke jadwal", undo: true }; },
    konten(f) { const old = byId(D.konten, f.id); put(D.konten, { ...(old || { link: "", tonton: 0 }), id: old?.id || uid(), judul: text(f.judul, 160), status: f.status, produk: f.produk, tgl: f.tgl, naskah: text(f.naskah, 2000), tonton: f.tonton === undefined ? old?.tonton || 0 : whole(num(f.tonton)) }); return { toast: "Konten disimpan" }; },
    konten_hapus(id) { drop(D.konten, id); return { toast: "Konten dihapus", undo: true }; },
    minggu() {
      const all = Object.values(GAYA).flatMap((g) => g[1]), src = D.produk.length ? D.produk : [{ id: "", nama: D.draf.produk }]; let made = 0;
      for (let i = 1; i <= 7; i++) { const tgl = daysAgo(-i); if (D.konten.some((k) => k.tgl === tgl)) continue; const p = src[(i - 1) % src.length], usable = all.filter((h) => !/\{(masalah|manfaat)\}/.test(h) && !D.konten.some((k) => k.judul === fill(h, { produk: p.nama }))); if (!usable.length) break; const h = usable[(i * 5) % usable.length]; D.konten.push({ id: uid(), judul: fill(h, { produk: p.nama }), produk: p.id, tgl, status: "ide", naskah: "", link: "", tonton: 0 }); made++; }
      return made ? { toast: `${made} ide masuk ke jadwal`, undo: true } : { toast: "Tujuh hari ke depan sudah terisi", stay: true };
    },
    salin: (id) => ({ copy: byId(D.konten, id).naskah, toast: "Naskah disalin" }),
    tautan: (id) => ({ copy: byId(D.produk, id).link, toast: "Tautan disalin" }),
    produk(f) { const harga = money(f.harga); if (!harga) return unread("45rb"); put(D.produk, { id: f.id || uid(), nama: text(f.nama, 60), harga, komisi: Math.min(100, num(f.komisi)), sampel: f.sampel, link: text(f.link, 300), catatan: text(f.catatan, 200) }); return { toast: "Produk disimpan" }; },
    produk_hapus(id) { drop(D.produk, id); return { toast: "Produk dihapus", undo: true }; },
    komisi(f) { const jumlah = money(f.jumlah); if (!jumlah) return unread("Rp15.000"); put(D.komisi, { id: f.id || uid(), jumlah, tgl: f.tgl, produk: f.produk, catatan: text(f.catatan, 80) }); return { toast: "Komisi dicatat" }; },
    komisi_hapus(id) { drop(D.komisi, id); return { toast: "Dihapus", undo: true }; },
    target(f) { D.target = money(f.target); return { toast: "Target disimpan" }; },
    atur(f) { D.mingguan = Math.max(1, whole(num(f.mingguan))); D.target = money(f.target); return { toast: "Disimpan" }; },
  },
  atur: () => form("atur", field.two(field.num("mingguan", "Video per minggu", D.mingguan, { req: 1 }), field.money("target", "Target komisi", D.target, { ph: "0" }))),
  excel: () => csv("affiliate", [["Tanggal", "Konten", "Produk", "Status", "Tayangan"], ...D.konten.map((k) => [k.tgl, k.judul, nameOf(k.produk), k.status, k.tonton]), [], ["Tanggal", "Komisi", "Produk"], ...D.komisi.map((k) => [k.tgl, k.jumlah, nameOf(k.produk)])]),
});
