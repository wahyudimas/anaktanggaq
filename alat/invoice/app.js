// Invoice & Kuitansi: dokumen tagihan, pembayaran, kuitansi dengan jumlah terbilang.
const sub = (d) => sum(d.item, (x) => Math.round(x.jumlah * x.harga));
const tax = (d) => Math.round(Math.max(0, sub(d) - d.diskon) * d.pajak / 100);
const total = (d) => Math.max(0, sub(d) - d.diskon) + tax(d);
const paid = (d) => sum(d.bayar, (x) => x.jumlah);
const left = (d) => Math.max(0, total(d) - paid(d));
const state = (d) => !d.item.length ? ["Belum ada isi", ""] : !left(d) ? ["Lunas", "ok"] : d.tempo && d.tempo < dayKey() ? [`Lewat ${gap(d.tempo, dayKey())} hari`, "bad"] : paid(d) ? ["Dibayar sebagian", "warn"] : ["Belum dibayar", "warn"];
const nomor = (kind) => { const base = `${kind}/${dayKey().slice(0, 4)}/${dayKey().slice(5, 7)}/`, all = [...D.inv, ...D.kwt].map((x) => x.no).filter((n) => n.startsWith(base)).map((n) => parseInt(n.slice(base.length), 10) || 0); return base + String(Math.max(0, ...all) + 1).padStart(3, "0"); };
const LOGO = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
const kop = () => `<div>${LOGO.test(D.usaha.logo) ? `<img src="${D.usaha.logo}" alt="" style="max-height:56pt;max-width:150pt;display:block;margin-bottom:6pt">` : ""}<b style="font-size:14pt">${esc(D.usaha.nama)}</b><br>${[D.usaha.alamat, D.usaha.hp, D.usaha.email].filter(Boolean).map(esc).join("<br>")}</div>`;
const sign = (label) => `<p class="r" style="margin-top:34pt">${label}<br><br><br><br><b>${esc(D.usaha.penanda || D.usaha.nama)}</b></p>`;
const invHtml = (d) => `<div class="top">${kop()}<div class="r"><h1>INVOICE</h1>${esc(d.no)}<br>Tanggal ${longDate(d.tgl)}${d.tempo ? `<br>Jatuh tempo ${longDate(d.tempo)}` : ""}</div></div><p>Kepada<br><b>${esc(d.klien)}</b>${d.alamat ? `<br>${esc(d.alamat)}` : ""}${d.hp ? `<br>${esc(d.hp)}` : ""}</p><br>
  <table><tr><th>Keterangan</th><th class="r">Jumlah</th><th class="r">Harga</th><th class="r">Total</th></tr>${d.item.map((x) => `<tr><td>${esc(x.nama)}</td><td class="r">${nf(x.jumlah)} ${esc(x.satuan)}</td><td class="r">${rp(x.harga)}</td><td class="r">${rp(x.jumlah * x.harga)}</td></tr>`).join("")}</table>
  <table class="tot" style="width:55%;margin:10pt 0 0 auto">${d.diskon || d.pajak ? `<tr><td>Subtotal</td><td class="r">${rp(sub(d))}</td></tr>` : ""}${d.diskon ? `<tr><td>Potongan</td><td class="r">-${rp(d.diskon)}</td></tr>` : ""}${d.pajak ? `<tr><td>PPN ${nf(d.pajak)}%</td><td class="r">${rp(tax(d))}</td></tr>` : ""}<tr style="font-size:13pt"><td><b>Total</b></td><td class="r"><b>${rp(total(d))}</b></td></tr>${paid(d) ? `<tr><td>Sudah dibayar</td><td class="r">${rp(paid(d))}</td></tr><tr><td><b>Sisa tagihan</b></td><td class="r"><b>${rp(left(d))}</b></td></tr>` : ""}</table>
  ${D.usaha.rekening && left(d) ? `<br><p><b>Pembayaran ke</b><br>${esc(D.usaha.rekening)}</p>` : ""}${d.catatan ? `<br><p>${esc(d.catatan)}</p>` : ""}${sign("Hormat kami,")}`;
const kwtHtml = (k) => `<div class="top">${kop()}<div class="r"><h1>KUITANSI</h1>${esc(k.no)}</div></div><table><tr><td style="width:32%">Sudah terima dari</td><td><b>${esc(k.dari)}</b></td></tr><tr><td>Uang sejumlah</td><td><i>${terbilang(k.jumlah)} rupiah</i></td></tr><tr><td>Untuk pembayaran</td><td>${esc(k.untuk)}</td></tr></table><div class="top" style="margin-top:26pt;align-items:center"><b style="font-size:18pt;border:1.5pt solid #111;padding:8pt 14pt">${rp(k.jumlah)}</b><div></div></div>${sign(longDate(k.tgl) + "<br>Penerima,")}`;
const pesan = (d) => `Halo ${d.klien}, berikut tagihan dari ${D.usaha.nama || "kami"}.\n\n*${d.no}*\n${d.item.map((x) => `• ${x.nama}, ${nf(x.jumlah)} ${x.satuan} × ${rp(x.harga)}`).join("\n")}\n${d.diskon ? `Potongan ${rp(d.diskon)}\n` : ""}${d.pajak ? `PPN ${nf(d.pajak)}% ${rp(tax(d))}\n` : ""}\n*Total ${rp(total(d))}*${paid(d) ? `\nSudah dibayar ${rp(paid(d))}\n*Sisa ${rp(left(d))}*` : ""}${d.tempo && left(d) ? `\nJatuh tempo ${longDate(d.tempo)}` : ""}${D.usaha.rekening && left(d) ? `\n\nPembayaran ke:\n${D.usaha.rekening}` : ""}\n\nTerima kasih.`;

jalankan({
  id: "invoice", nama: "Invoice & Kuitansi", gambar: "struk", kalimat: "Tagihan yang rapi, siap dikirim ke klien dari HP.",
  tabs: [["inv", "Invoice", "file-text"], ["kwt", "Kuitansi", "receipt-text"], ["rekap", "Rekap", "chart-column"]],
  ui: { lihat: "semua" },
  skema: {
    usaha: { nama: "t60", alamat: "t160", hp: "t20", email: "t60", rekening: "t160", penanda: "t60", logo: "t400000" },
    inv: [{ id: "id", no: "t40", tgl: "d", tempo: "d", klien: "t60", hp: "t20", alamat: "t160", item: [{ id: "id", nama: "t120", jumlah: "f", satuan: "t12", harga: "n" }], diskon: "n", pajak: "f", catatan: "t300", bayar: [{ tgl: "d", jumlah: "n" }] }],
    kwt: [{ id: "id", no: "t40", tgl: "d", dari: "t60", hp: "t20", jumlah: "n", untuk: "t200", inv: "ref" }],
  },
  awal: () => field.text("nama", "Nama usaha atau namamu", "", { ph: "Studio Senja", max: 60, small: "Tertulis di atas invoice. Logo dan rekening bisa diisi nanti." }),
  mulai(f) { D.usaha.nama = text(f.nama, 60); },
  siap: "Siap membuat invoice pertama",
  contoh() {
    const m = nowMonth(), base = `INV/${m.replace("-", "/")}/`, it = (nama, jumlah, satuan, harga) => ({ id: uid(), nama, jumlah, satuan, harga });
    return { usaha: { nama: "Studio Senja", alamat: "Jl. Contoh No. 8, Bandung", hp: "081200000000", email: "", rekening: "Bank Contoh 000000 a.n. Studio Senja", penanda: "Nadia" },
      inv: [
        { id: "a3", no: base + "003", tgl: dayKey(), tempo: daysAgo(-7), klien: "Toko Mekar", item: [it("Desain kemasan", 1, "paket", 750000), it("Foto produk", 10, "foto", 25000)] },
        { id: "a2", no: base + "002", tgl: daysAgo(12), tempo: daysAgo(3), klien: "Kedai Pagi", item: [it("Desain menu", 2, "lembar", 200000)], bayar: [{ tgl: daysAgo(10), jumlah: 200000 }] },
        { id: "a1", no: base + "001", tgl: daysAgo(20), tempo: daysAgo(13), klien: "Bu Ratna", item: [it("Undangan digital", 1, "paket", 350000)], bayar: [{ tgl: daysAgo(18), jumlah: 350000 }] }],
      kwt: [{ id: "b1", no: `KWT/${m.replace("-", "/")}/001`, tgl: daysAgo(18), dari: "Bu Ratna", jumlah: 350000, untuk: "Undangan digital", inv: "a1" }] };
  },
  layar: {
    inv() {
      const list = D.inv.filter((d) => U.lihat === "semua" || (U.lihat === "lunas" ? d.item.length && !left(d) : left(d) > 0)), owe = D.inv.filter((d) => left(d) > 0), late = owe.filter((d) => d.tempo && d.tempo < dayKey());
      return head(esc(D.usaha.nama || "Invoice"), add("buat", "Invoice")) + hero("Belum dibayar klien", rp(sum(owe, left)), `<span>${owe.length} invoice</span>${late.length ? `<span class="pill">${late.length} lewat tempo</span>` : ""}`) + seg("lihat", [["semua", "Semua"], ["belum", "Belum lunas"], ["lunas", "Lunas"]]) +
        (list.length ? rows(list.map((d) => { const [t, c] = state(d); return row("detail", d.id, initial(d.klien), esc(d.klien), `${esc(d.no)}<br>${niceDate(d.tgl)}`, rp(total(d)) + tag(t, c)); })) : emptyBox("catat", "Belum ada invoice", "Isi nama klien, tambahkan pekerjaannya, lalu kirim.", add("buat", "Buat invoice")));
    },
    kwt: () => head("Kuitansi", add("kwitansi", "Kuitansi")) + (D.kwt.length ? rows(D.kwt.slice().sort(byDate()).map((k) => row("lihatkwt", k.id, chip("struk"), esc(k.dari), `${esc(k.no)}<br>${esc(k.untuk)}`, rp(k.jumlah)))) : emptyBox("struk", "Belum ada kuitansi", "Buat langsung, atau dari invoice yang sudah dibayar.", add("kwitansi", "Buat kuitansi"))),
    rekap() {
      const made = D.inv.filter((d) => d.tgl.startsWith(month)), got = sum(D.inv.flatMap((d) => d.bayar).filter((b) => b.tgl.startsWith(month)), (b) => b.jumlah), by = {};
      D.inv.forEach((d) => { by[d.klien] = (by[d.klien] || 0) + paid(d); });
      const top = Object.entries(by).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 8);
      return head("Rekap") + monthNav() + hero("Pembayaran masuk", rp(got), `<span>dari invoice</span>`) + duo(["Invoice dibuat", made.length], ["Nilainya", rp(sum(made, total))]) + (top.length ? `<div><div class="h">Klien<span>total dibayar</span></div><div class="card rows">${top.map(([n, v]) => info(esc(n), rp(v))).join("")}</div></div>` : "");
    },
  },
  panel: {
    buat(id) {
      const d = byId(D.inv, id) || { no: nomor("INV"), tgl: dayKey(), tempo: daysAgo(-7) }, names = [...new Set(D.inv.map((x) => x.klien))];
      return `<h3>${d.id ? "Ubah invoice" : "Invoice baru"}</h3>` + form("inv", field.hidden("id", d.id || "") + field.text("klien", "Nama klien", d.klien, { req: 1, max: 60, list: "klien", options: names }) + field.tel("hp", "WhatsApp klien", d.hp) + field.text("alamat", "Alamat klien", d.alamat, { max: 160 }) + field.two(field.date("tgl", "Tanggal", d.tgl, { req: 1 }), field.date("tempo", "Jatuh tempo", d.tempo)) + field.text("no", "Nomor invoice", d.no, { req: 1, max: 40 }) + field.two(field.money("diskon", "Potongan", d.diskon, { ph: "0" }), field.num("pajak", "PPN (%)", d.pajak, { ph: "0" })) + `<p class="mute">Isi PPN hanya kalau usahamu memang memungut PPN.</p>` + field.long("catatan", "Catatan", d.catatan, { max: 300, rows: 2 }), d.id ? "Simpan" : "Lanjut isi pekerjaan");
    },
    detail(id) {
      const d = byId(D.inv, id); if (!d) return ""; const [t, c] = state(d);
      return `<h3>${esc(d.klien)}</h3><p>${tag(t, c)} <span class="mute">${esc(d.no)}</span></p><div><div class="card rows">${d.item.map((x) => row("item", id + "|" + x.id, "", esc(x.nama), `${nf(x.jumlah)} ${esc(x.satuan)} × ${rp(x.harga)}`, rp(x.jumlah * x.harga))).join("")}${d.diskon ? info("Potongan", "-" + rp(d.diskon)) : ""}${d.pajak ? info(`PPN ${nf(d.pajak)}%`, rp(tax(d))) : ""}${d.item.length ? info("Total", rp(total(d))) : ""}${paid(d) ? info("Sudah dibayar", rp(paid(d))) + (left(d) ? info("Sisa", rp(left(d))) : "") : ""}</div></div>
        ${open_("item", id + "|", I("plus") + "Tambah pekerjaan atau barang", d.item.length ? "btn w" : "btn p w")}
        ${d.item.length ? `<div class="acts">${act("cetak", id, I("printer") + "Cetak atau simpan PDF", "btn p w")}${wa(d.hp, pesan(d), "Kirim rincian lewat WhatsApp")}</div><p class="mute">Untuk mengirim PDF: ketuk cetak, pilih “Simpan sebagai PDF”, lalu lampirkan di WhatsApp.</p>${left(d) ? form("bayar", field.hidden("id", id) + field.two(field.money("jumlah", "Terima pembayaran", left(d), { req: 1 }), field.date("tgl", "Tanggal", dayKey(), { req: 1 })), "Catat pembayaran") : ""}` : ""}
        <div class="acts two">${open_("buat", id, I("pencil") + "Ubah data")}${act("gandakan", id, I("copy") + "Gandakan")}</div>${paid(d) ? act("kekwt", id, I("receipt-text") + "Buat kuitansi pembayaran terakhir", "btn w") : ""}${del("inv_hapus", id, "Hapus invoice")}`;
    },
    item(v) { const [id, k] = v.split("|"), x = byId(byId(D.inv, id).item, k) || { jumlah: 1 }; return `<h3>${x.id ? "Ubah" : "Tambah"} pekerjaan atau barang</h3>` + form("item", field.hidden("inv", id) + field.hidden("id", x.id || "") + field.text("nama", "Keterangan", x.nama, { req: 1, max: 120, list: "ket", options: [...new Set(D.inv.flatMap((d) => d.item.map((y) => y.nama)))].slice(0, 200) }) + field.two(field.num("jumlah", "Jumlah", x.jumlah, { req: 1 }), field.text("satuan", "Satuan", x.satuan || "paket", { max: 12 })) + field.money("harga", "Harga satuan", x.harga, { req: 1, ph: "250rb" }), "Simpan", x.id ? del("item_hapus", v) : ""); },
    kwitansi(id) { const k = byId(D.kwt, id) || { no: nomor("KWT"), tgl: dayKey() }; return `<h3>${k.id ? "Ubah" : "Buat"} kuitansi</h3>` + form("kwt", field.hidden("id", k.id || "") + field.text("dari", "Terima dari", k.dari, { req: 1, max: 60 }) + field.money("jumlah", "Jumlah uang", k.jumlah, { req: 1, live: "bilang", ph: "500rb" }) + `<div class="live" id="bilang">${LIVE.bilang(rp(k.jumlah || 0))}</div>` + field.long("untuk", "Untuk pembayaran", k.untuk, { req: 1, max: 200, rows: 2 }) + field.two(field.date("tgl", "Tanggal", k.tgl, { req: 1 }), field.text("no", "Nomor", k.no, { req: 1, max: 40 }))); },
    lihatkwt(id) { const k = byId(D.kwt, id); if (!k) return ""; return `<h3>${rp(k.jumlah)}</h3><p class="live">${terbilang(k.jumlah)} rupiah</p><div class="card rows">${info("Dari", esc(k.dari))}${info("Untuk", esc(k.untuk))}${info("Tanggal", longDate(k.tgl))}${info("Nomor", esc(k.no))}</div>${act("cetak_kwt", id, I("printer") + "Cetak atau simpan PDF", "btn p w")}${wa(k.hp, `Kuitansi ${k.no}\nSudah terima dari: ${k.dari}\nJumlah: ${rp(k.jumlah)} (${terbilang(k.jumlah)} rupiah)\nUntuk: ${k.untuk}\nTanggal: ${longDate(k.tgl)}\n\n${D.usaha.nama}`, "Kirim lewat WhatsApp", "btn wa w")}${open_("kwitansi", id, I("pencil") + "Ubah", "btn w")}${del("kwt_hapus", id, "Hapus kuitansi")}`; },
  },
  aksi: {
    inv(f) { const old = byId(D.inv, f.id), x = { ...(old || { item: [], bayar: [] }), id: old?.id || uid(), klien: text(f.klien, 60), hp: text(f.hp, 20) || D.inv.find((y) => !old && y.klien === text(f.klien, 60) && y.hp)?.hp || "", alamat: text(f.alamat, 160), tgl: f.tgl, tempo: f.tempo, no: text(f.no, 40), diskon: money(f.diskon), pajak: Math.min(100, num(f.pajak)), catatan: text(f.catatan, 300) }; if (D.inv.some((y) => y.no === x.no && y.id !== x.id)) return { toast: "Nomor ini sudah dipakai invoice lain", keep: true }; put(D.inv, x); return { sheet: old ? "detail" : "item", value: old ? x.id : x.id + "|" }; },
    item(f) { const d = byId(D.inv, f.inv), harga = money(f.harga), jumlah = num(f.jumlah); if (!harga) return unread("250rb"); if (!jumlah) return { toast: "Jumlahnya belum terbaca", keep: true }; const x = { id: f.id || uid(), nama: text(f.nama, 120), jumlah, satuan: text(f.satuan, 12), harga }; if (byId(d.item, x.id)) put(d.item, x); else d.item.push(x); return { sheet: "detail", value: d.id }; },
    item_hapus(v) { const [id, k] = v.split("|"); drop(byId(D.inv, id).item, k); return { sheet: "detail", value: id, toast: "Dihapus", undo: true }; },
    inv_hapus(id) { drop(D.inv, id); return { toast: "Invoice dihapus", undo: true }; },
    gandakan(id) { const d = byId(D.inv, id), n = { ...JSON.parse(JSON.stringify(d)), id: uid(), no: nomor("INV"), tgl: dayKey(), tempo: daysAgo(-7), bayar: [] }; D.inv.unshift(n); return { sheet: "detail", value: n.id, toast: "Invoice digandakan dengan nomor baru" }; },
    bayar(f) { const d = byId(D.inv, f.id), jumlah = Math.min(money(f.jumlah), left(d)); if (!jumlah) return unread("250rb"); d.bayar.push({ tgl: f.tgl, jumlah }); return { toast: "Pembayaran dicatat", undo: true, stay: true }; },
    kekwt(id) { const d = byId(D.inv, id), b = d.bayar[d.bayar.length - 1], k = { id: uid(), no: nomor("KWT"), tgl: b.tgl, dari: d.klien, hp: d.hp, jumlah: b.jumlah, untuk: text(`Pembayaran ${d.no}: ${d.item.map((x) => x.nama).join(", ")}`, 200), inv: d.id }; D.kwt.unshift(k); return { sheet: "lihatkwt", value: k.id }; },
    kwt(f) { const jumlah = money(f.jumlah); if (!jumlah) return unread("500rb"); const x = { ...(byId(D.kwt, f.id) || { hp: "", inv: "" }), id: f.id || uid(), no: text(f.no, 40), tgl: f.tgl, dari: text(f.dari, 60), jumlah, untuk: text(f.untuk, 200) }; put(D.kwt, x); return { sheet: "lihatkwt", value: x.id }; },
    kwt_hapus(id) { drop(D.kwt, id); return { toast: "Kuitansi dihapus", undo: true }; },
    cetak: (id) => printHtml(invHtml(byId(D.inv, id))),
    cetak_kwt: (id) => printHtml(kwtHtml(byId(D.kwt, id))),
    usaha(f) { D.usaha = { ...D.usaha, nama: text(f.nama, 60), alamat: text(f.alamat, 160), hp: text(f.hp, 20), email: text(f.email, 60), rekening: text(f.rekening, 160), penanda: text(f.penanda, 60) }; return { toast: "Data usaha disimpan" }; },
    async logo(file) {
      try { const img = await createImageBitmap(file), k = Math.min(1, 360 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); let url = c.toDataURL("image/png"); if (url.length > 380000) { const g = c.getContext("2d"); g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); url = c.toDataURL("image/jpeg", .85); } D.usaha.logo = url; return { toast: "Logo disimpan", stay: true }; } catch { return { toast: "Gambar ini tidak bisa dibaca. Coba JPG atau PNG.", keep: true }; }
    },
    logo_hapus() { D.usaha.logo = ""; return { toast: "Logo dihapus", undo: true, stay: true }; },
  },
  langsung: { bilang: (v) => { const n = money(v); return n ? `${rp(n)}<br><span class="mute">${terbilang(n)} rupiah</span>` : `<span class="mute">Jumlah terbilang muncul di sini</span>`; } },
  atur: () => form("usaha", field.text("nama", "Nama usaha", D.usaha.nama, { max: 60 }) + field.text("alamat", "Alamat", D.usaha.alamat, { max: 160 }) + field.two(field.tel("hp", "Telepon", D.usaha.hp), field.text("email", "Email", D.usaha.email, { max: 60 })) + field.text("rekening", "Tujuan pembayaran", D.usaha.rekening, { max: 160, ph: "Bank, nomor, atas nama" }) + field.text("penanda", "Nama yang tanda tangan", D.usaha.penanda, { max: 60 })) + `<label>Logo${LOGO.test(D.usaha.logo) ? `<img src="${D.usaha.logo}" alt="Logo usaha" style="max-height:70px;max-width:180px;display:block;margin:8px 0">` : ""}<input id="lg" type="file" accept="image/png,image/jpeg,image/webp" data-file="logo"></label>${D.usaha.logo ? act("logo_hapus", "", "Hapus logo", "btn w") : ""}`,
  excel: () => csv("invoice", [["Nomor", "Tanggal", "Jatuh tempo", "Klien", "Pekerjaan", "Total", "Dibayar", "Sisa"], ...D.inv.map((d) => [d.no, d.tgl, d.tempo, d.klien, d.item.map((x) => x.nama).join(", "), total(d), paid(d), left(d)]), [], ["Kuitansi", "Tanggal", "", "Dari", "Untuk", "Jumlah"], ...D.kwt.map((k) => [k.no, k.tgl, "", k.dari, k.untuk, k.jumlah])]),
});
