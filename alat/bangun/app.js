// Biaya Bangun: perkiraan bahan dari ukuran pekerjaan, lalu bandingkan dengan belanja sebenarnya.
// Kebutuhan per satuan memakai angka yang lazim dipakai di analisis harga satuan pekerjaan (SNI/AHSP). Ini perkiraan, bukan pengganti RAB.
const BAHAN = {
  bata: ["Bata merah", "buah", 900], ringan: ["Bata ringan 60×20×10", "buah", 10500], semen: ["Semen", "sak", 65000], mortar: ["Perekat bata ringan", "sak", 90000], pasir: ["Pasir pasang", "m³", 300000], beton: ["Pasir beton", "m³", 330000], kerikil: ["Batu pecah", "m³", 350000], batu: ["Batu kali", "m³", 300000],
  keramik: ["Keramik", "m²", 70000], nat: ["Pengisi nat", "kg", 15000], cat: ["Cat tembok", "kg", 40000], dasar: ["Cat dasar", "kg", 35000], plamir: ["Plamir", "kg", 15000], urug: ["Pasir urug", "m³", 200000],
};
// semen dihitung dalam kg lalu diubah ke sak
const KERJA = {
  bata: { nama: "Dinding bata merah", satuan: "m²", ukur: "dinding", butuh: { bata: 70, semen: 11.5, pasir: .043 }, upah: 110000, ket: "Setengah bata, adukan 1:4" },
  ringan: { nama: "Dinding bata ringan", satuan: "m²", ukur: "dinding", butuh: { ringan: 8.4, mortar: 4 / 40 }, upah: 90000, ket: "Tebal 10 cm" },
  plester: { nama: "Plester dinding", satuan: "m²", ukur: "dinding", butuh: { semen: 6.24, pasir: .024 }, upah: 50000, ket: "Satu sisi, tebal 15 mm, adukan 1:4" },
  aci: { nama: "Acian dinding", satuan: "m²", ukur: "dinding", butuh: { semen: 3.25 }, upah: 30000, ket: "Satu sisi" },
  cat: { nama: "Cat dinding baru", satuan: "m²", ukur: "dinding", butuh: { plamir: .1, dasar: .1, cat: .26 }, upah: 25000, ket: "Satu sisi, satu lapis dasar, dua lapis cat" },
  keramik: { nama: "Lantai keramik", satuan: "m²", ukur: "lantai", butuh: { keramik: 1.05, semen: 10, pasir: .045, nat: 1.5 }, upah: 90000, ket: "Termasuk lebih 5% untuk potongan" },
  pondasi: { nama: "Pondasi batu kali", satuan: "m³", ukur: "volume", butuh: { batu: 1.2, semen: 163, pasir: .52 }, upah: 250000, ket: "Adukan 1:4" },
  cor: { nama: "Cor beton K-175", satuan: "m³", ukur: "volume", butuh: { semen: 326, beton: .543, kerikil: .762 }, upah: 300000, ket: "Tanpa besi dan bekisting" },
  urug: { nama: "Urugan pasir", satuan: "m³", ukur: "volume", butuh: { urug: 1.2 }, upah: 60000, ket: "Dipadatkan" },
  lain: { nama: "Pekerjaan borongan", satuan: "", ukur: "borong", butuh: {}, upah: 0, ket: "Atap, plafon, pintu, pipa, listrik, besi" },
};
const volume = (k) => { const n = k.kali || 1; return Math.max(0, (KERJA[k.jenis].ukur === "volume" ? k.a * k.b * k.c * n : KERJA[k.jenis].ukur === "borong" ? 1 : k.a * k.b * n - k.kurang)); };
const harga = (b) => D.harga[b] ?? BAHAN[b][2];
const upah = (k) => Math.round(KERJA[k.jenis].ukur === "borong" ? k.upah : volume(k) * k.upah);
const butuh = (list) => { const t = {}; list.forEach((k) => Object.entries(KERJA[k.jenis].butuh).forEach(([b, n]) => { t[b] = (t[b] || 0) + n * volume(k); })); if (t.semen) t.semen /= D.sak || 50; return t; };
const beli = (b, n) => { const x = n * (1 + D.lebih / 100); return ["m³", "m²"].includes(BAHAN[b][1]) ? Math.ceil(x * 10 - 1e-6) / 10 : Math.ceil(x - 1e-6); };
const bahanList = (list = D.kerja) => Object.entries(butuh(list)).map(([b, n]) => { const jumlah = beli(b, n); return { b, jumlah, total: jumlah * harga(b) }; });
const biaya = (list) => sum(bahanList(list), (x) => x.total) + sum(list, upah);
const kira = (k) => upah(k) + sum(Object.entries(butuh([k])), ([b, n]) => n * (1 + D.lebih / 100) * harga(b)); // satu pekerjaan, tanpa pembulatan ke sak
const CONTOH = "Harga di sini hanya contoh. Ganti dengan harga toko dan tukang di daerahmu.";
const share = () => `*Perkiraan bahan${D.nama ? " " + D.nama : ""}*\n\n${bahanList().map((x) => `${BAHAN[x.b][0]}: ${nf(x.jumlah)} ${BAHAN[x.b][1]}${x.b === "semen" ? ` (${D.sak} kg)` : ""}`).join("\n")}\n\nMohon info harga dan ongkos kirimnya. Terima kasih.`;

jalankan({
  id: "bangun", nama: "Biaya Bangun", gambar: "bangun", kalimat: "Masukkan ukurannya, lihat perkiraan bahan dan biayanya.",
  tabs: [["kerja", "Pekerjaan", "hammer"], ["bahan", "Bahan", "package"], ["belanja", "Belanja", "wallet"]],
  skema: { nama: "t60", sak: "n", lebih: "f", dana: "n", harga: { "*": "n" }, kerja: [{ id: "id", jenis: Object.keys(KERJA), nama: "t60", a: "f", b: "f", c: "f", kali: "f", kurang: "f", upah: "n" }], belanja: [{ id: "id", tgl: "d", nama: "t60", jenis: ["bahan", "upah", "lain"], jumlah: "n" }] },
  kosong: () => ({ sak: 50, lebih: 5 }),
  awal: () => field.text("nama", "Nama proyek", "", { ph: "Renovasi dapur", max: 60 }) + field.money("dana", "Dana yang disiapkan", 0, { ph: "20jt", small: "Boleh diisi nanti." }),
  mulai(f) { D.nama = text(f.nama, 60); D.dana = money(f.dana); },
  siap: "Tambahkan pekerjaan pertama",
  contoh: () => ({ nama: "Tambah satu kamar", sak: 50, lebih: 5, dana: 25000000, harga: {}, kerja: [["bata", "Dinding kamar", 9, 3, 0, 1, 3.5], ["plester", "Plester dua sisi", 9, 3, 0, 2, 7], ["aci", "Acian dua sisi", 9, 3, 0, 2, 7], ["keramik", "Lantai kamar", 3, 3, 0, 1, 0], ["lain", "Atap dan plafon", 0, 0, 0, 1, 0]].map(([jenis, nama, a, b, c, kali, kurang], i) => ({ id: "w" + i, jenis, nama, a, b, c, kali, kurang, upah: jenis === "lain" ? 5500000 : KERJA[jenis].upah })), belanja: [{ id: "s1", tgl: daysAgo(3), nama: "Bata dan pasir", jenis: "bahan", jumlah: 2150000 }, { id: "s2", tgl: daysAgo(1), nama: "Tukang minggu pertama", jenis: "upah", jumlah: 1500000 }] }),
  layar: {
    kerja() {
      const t = biaya(D.kerja), b = sum(bahanList(), (x) => x.total);
      return head(esc(D.nama || "Biaya Bangun"), add("pilih", "Kerjaan")) + hero("Perkiraan biaya", rp(t), `<span>Bahan ${rp(b)}</span><span>Upah ${rp(t - b)}</span>`) + (D.dana && t ? `<p class="${t > D.dana ? "note" : "mute"}">${t > D.dana ? `Lebih ${rp(t - D.dana)} dari dana yang disiapkan.` : `Masih dalam dana ${rp(D.dana)}, sisa ${rp(D.dana - t)}.`}</p>` : "") +
        (D.kerja.length ? rows(D.kerja.map((k) => { const K = KERJA[k.jenis]; return row("kerja", k.id, chip(K.ukur === "borong" ? "perkakas" : K.ukur === "volume" ? "palu" : /cat|plester|aci/.test(k.jenis) ? "perkakas" : k.jenis === "keramik" ? "rumah" : "bata"), esc(k.nama || K.nama), K.ukur === "borong" ? "Borongan" : `${K.nama}, ${nf(volume(k))} ${K.satuan}`, rp(kira(k))); })) + `<p class="mute">Totalnya sedikit di atas jumlah pekerjaan karena bahan dibeli utuh per sak. ${CONTOH} Hasilnya perkiraan kasar, jadi tunjukkan ke tukang sebelum belanja. Struktur seperti kolom, balok, dan lantai dua perlu dihitung oleh ahlinya.</p>` : emptyBox("bangun", "Belum ada pekerjaan", "Pilih jenis pekerjaan, lalu isi ukurannya.", add("pilih", "Tambah pekerjaan")));
    },
    bahan() { const list = bahanList(); return head("Bahan") + (list.length ? hero("Total bahan", rp(sum(list, (x) => x.total)), `<span>Sudah dilebihkan ${nf(D.lebih)}%</span>`) + rows(list.map((x) => row("harga", x.b, "", BAHAN[x.b][0], `${nf(x.jumlah)} ${BAHAN[x.b][1]} × ${rp(harga(x.b))}${D.harga[x.b] === undefined ? "<br>Harga contoh" : ""}`, rp(x.total)))) + `<div class="acts">${wa("", share(), "Tanya harga ke toko", "btn wa w")}${act("salin", "", I("copy") + "Salin daftar", "btn w")}</div><p class="mute">${CONTOH} Ketuk bahan untuk mengubah harganya.</p>` : emptyBox("bata", "Belum ada bahan", "Daftar bahan muncul setelah ada pekerjaan yang diisi.")); },
    belanja() {
      const spent = sum(D.belanja, (x) => x.jumlah), plan = biaya(D.kerja), base = D.dana || plan, left = base - spent, by = (j) => sum(D.belanja.filter((x) => x.jenis === j), (x) => x.jumlah);
      return head("Belanja", add("belanja", "Catat")) + `<div class="hero ${base && left < 0 ? "over" : ""}"><span>${!base ? "Sudah dibelanjakan" : left < 0 ? "Melewati dana" : "Sisa dana"}</span><strong class="huge">${rp(base ? Math.abs(left) : spent)}</strong>${base ? `<div class="bar"><i style="width:${Math.min(100, (spent / base) * 100)}%"></i></div>` : ""}<div class="herofoot"><span>Terpakai ${rp(spent)}</span><span>${base ? `dari ${rp(base)}` : ""}</span></div></div>` + `<div class="card rows">${info("Bahan", rp(by("bahan")))}${info("Upah", rp(by("upah")))}${info("Lainnya", rp(by("lain")))}</div>` +
        (D.belanja.length ? rows(D.belanja.slice().sort(byDate()).map((x) => row("belanja", x.id, chip(x.jenis === "upah" ? "palu" : x.jenis === "bahan" ? "bata" : "struk"), esc(x.nama), niceDate(x.tgl), rp(x.jumlah)))) : `<p class="mute">Catat setiap nota toko dan upah tukang, supaya kelihatan kalau mulai melewati dana.</p>`);
    },
  },
  panel: {
    pilih: () => `<h3>Pekerjaan apa?</h3><div class="card rows">${Object.entries(KERJA).map(([k, x]) => row("kerja", "baru|" + k, "", x.nama, x.ket)).join("")}</div>`,
    kerja(v) {
      const [id, j] = v.split("|"), k = byId(D.kerja, id) || { jenis: j, kali: 1, upah: D.kerja.find((x) => x.jenis === j && j !== "lain")?.upah ?? KERJA[j].upah }, K = KERJA[k.jenis], old = !!k.id;
      const ukur = K.ukur === "borong" ? "" : K.ukur === "volume" ? field.two(field.num("a", "Panjang (m)", k.a, { req: 1, live: "luas" }), field.num("b", "Lebar (m)", k.b, { req: 1, live: "luas" })) + field.two(field.num("c", "Tebal atau tinggi (m)", k.c, { req: 1, live: "luas", ph: "0,1" }), field.num("kali", "Jumlah", k.kali, { live: "luas" })) : field.two(field.num("a", "Panjang (m)", k.a, { req: 1, live: "luas" }), field.num("b", K.ukur === "dinding" ? "Tinggi (m)" : "Lebar (m)", k.b, { req: 1, live: "luas" })) + field.two(field.num("kali", K.ukur === "dinding" ? "Jumlah sisi" : "Jumlah ruang", k.kali, { live: "luas" }), field.num("kurang", "Dikurangi (m²)", k.kurang, { live: "luas", ph: "0", small: K.ukur === "dinding" ? "Total luas pintu dan jendela" : "Bagian yang tidak dipasang" }));
      return `<h3>${K.nama}</h3><p class="mute">${K.ket}</p>` + form("kerja", field.hidden("id", k.id || "") + field.hidden("jenis", k.jenis) + field.text("nama", "Untuk bagian mana", k.nama, { max: 60, ph: "Dinding kamar", req: K.ukur === "borong" }) + ukur + field.money("upah", K.ukur === "borong" ? "Biaya borongan" : `Upah per ${K.satuan}`, k.upah, { req: K.ukur === "borong", ph: "0", live: "luas", small: K.ukur === "borong" ? "Tulis harga dari tukang atau toko." : "Contoh. Isi 0 kalau dikerjakan sendiri." }) + (K.ukur === "borong" ? "" : `<div class="live" id="luas">${LIVE.luas("", { ...k, a: nf(k.a, 3), b: nf(k.b, 3), c: nf(k.c, 3), kali: nf(k.kali), kurang: nf(k.kurang, 3), upah: rp(k.upah) })}</div>`), "Simpan", old ? del("kerja_hapus", id) : "");
    },
    harga(b) { const K = BAHAN[b]; return `<h3>${K[0]}</h3>` + form("harga", field.hidden("b", b) + field.money("harga", `Harga per ${K[1]}`, harga(b), { req: 1 }) + (b === "semen" ? field.radio("sak", "Isi satu sak", [[40, "40 kg"], [50, "50 kg"]], D.sak) : ""), "Simpan"); },
    belanja(id) { const x = byId(D.belanja, id) || { jenis: "bahan", tgl: dayKey() }; return `<h3>${x.id ? "Ubah" : "Catat"} belanja</h3>` + form("belanja", field.hidden("id", x.id || "") + field.text("nama", "Untuk apa", x.nama, { req: 1, max: 60, ph: "Semen 10 sak" }) + field.radio("jenis", "Jenis", [["bahan", "Bahan"], ["upah", "Upah"], ["lain", "Lainnya"]], x.jenis) + field.two(field.money("jumlah", "Jumlah", x.jumlah, { req: 1, ph: "650rb" }), field.date("tgl", "Tanggal", x.tgl, { req: 1 })), "Simpan", x.id ? del("belanja_hapus", id) : ""); },
  },
  aksi: {
    kerja(f) { const k = { id: f.id || uid(), jenis: f.jenis, nama: text(f.nama, 60), a: num(f.a), b: num(f.b), c: num(f.c), kali: num(f.kali) || 1, kurang: num(f.kurang), upah: money(f.upah) }; if (KERJA[k.jenis].ukur === "borong" ? !k.upah : !volume(k)) return { toast: KERJA[k.jenis].ukur === "borong" ? "Isi biayanya dulu" : "Ukurannya belum lengkap", keep: true }; if (byId(D.kerja, k.id)) put(D.kerja, k); else D.kerja.push(k); return { toast: "Pekerjaan disimpan" }; },
    kerja_hapus(id) { drop(D.kerja, id); return { toast: "Pekerjaan dihapus", undo: true }; },
    harga(f) { const h = money(f.harga); if (!h) return unread("65rb"); D.harga[f.b] = h; if (f.sak) D.sak = Number(f.sak); return { toast: "Harga diperbarui" }; },
    belanja(f) { const jumlah = money(f.jumlah); if (!jumlah) return unread("650rb"); put(D.belanja, { id: f.id || uid(), nama: text(f.nama, 60), jenis: f.jenis, jumlah, tgl: f.tgl }); return { toast: "Belanja dicatat" }; },
    belanja_hapus(id) { drop(D.belanja, id); return { toast: "Dihapus", undo: true }; },
    salin: () => ({ copy: share(), toast: "Daftar bahan disalin" }),
    proyek(f) { D.nama = text(f.nama, 60); D.dana = money(f.dana); D.lebih = Math.min(50, num(f.lebih)); return { toast: "Disimpan" }; },
  },
  langsung: { luas: (_, f) => { const k = { jenis: f.jenis, a: num(f.a), b: num(f.b), c: num(f.c), kali: num(f.kali) || 1, kurang: num(f.kurang), upah: money(f.upah) }, v = volume(k), K = KERJA[k.jenis]; return v ? `${nf(v)} ${K.satuan}, sekitar <b class="mid">${rp(kira(k))}</b><span class="mute">${bahanList([k]).map((x) => `${BAHAN[x.b][0]} ${nf(x.jumlah)} ${BAHAN[x.b][1]}`).join(", ")}</span>` : `<span class="mute">Perkiraannya muncul setelah ukuran diisi</span>`; } },
  atur: () => form("proyek", field.text("nama", "Nama proyek", D.nama, { max: 60 }) + field.two(field.money("dana", "Dana disiapkan", D.dana, { ph: "20jt" }), field.num("lebih", "Lebihkan bahan (%)", D.lebih, { zero: 1 }))),
  excel: () => csv("biaya-bangun", [["Pekerjaan", "Jenis", "Volume", "Satuan", "Biaya"], ...D.kerja.map((k) => [k.nama, KERJA[k.jenis].nama, volume(k), KERJA[k.jenis].satuan, biaya([k])]), [], ["Bahan", "Jumlah", "Satuan", "Harga", "Total"], ...bahanList().map((x) => [BAHAN[x.b][0], x.jumlah, BAHAN[x.b][1], harga(x.b), x.total]), [], ["Belanja", "Tanggal", "Jenis", "Jumlah"], ...D.belanja.map((x) => [x.nama, x.tgl, x.jenis, x.jumlah])]),
});
