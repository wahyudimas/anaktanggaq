// Pengelola Kos: kamar, penghuni, tagihan per bulan, pengeluaran.
const full = (k) => !!k.penghuni.nama;
const charged = (k, m) => full(k) && (!k.penghuni.masuk || k.penghuni.masuk.slice(0, 7) <= m);
const paysOf = (k, m) => D.bayar.filter((b) => b.kamar === k.id && b.bulan === m && b.nama === k.penghuni.nama);
const paid = (k, m) => sum(paysOf(k, m), (b) => b.jumlah);
const left = (k, m) => (charged(k, m) ? Math.max(0, k.sewa - paid(k, m)) : 0);
const due = (k, m) => `${m}-${String(Math.min(k.penghuni.tempo || 1, daysIn(m))).padStart(2, "0")}`;
const state = (k, m) => { if (!full(k)) return ["Kosong", ""]; if (!charged(k, m)) return ["Belum masuk", ""]; if (!left(k, m)) return ["Lunas", "ok"]; const n = gap(dayKey(), due(k, m)); return n < 0 ? [`Telat ${-n} hari`, "bad"] : paid(k, m) ? ["Kurang", "warn"] : n === 0 ? ["Hari ini", "warn"] : [`${niceDate(due(k, m))}`, "warn"]; };
const remind = (k, m) => `Halo ${k.penghuni.nama}, mengingatkan sewa kamar ${k.nama}${D.usaha.nama ? ` di ${D.usaha.nama}` : ""} untuk ${monthName(m)} sebesar ${rp(left(k, m))}, jatuh tempo ${longDate(due(k, m))}.${D.usaha.rekening ? `\n\nPembayaran ke: ${D.usaha.rekening}` : ""}\n\nKalau sudah transfer, mohon kirim buktinya ya. Terima kasih.`;
const kwitansi = (b, k) => `<h1>Kuitansi Sewa Kamar</h1><p>${esc(D.usaha.nama)}<br>${esc(D.usaha.alamat)}</p><table><tr><td>Diterima dari</td><td>${esc(b.nama)}</td></tr><tr><td>Untuk</td><td>Sewa kamar ${esc(k?.nama || "")}, ${monthName(b.bulan)}</td></tr><tr><td>Jumlah</td><td><b>${rp(b.jumlah)}</b><br>${terbilang(b.jumlah)} rupiah</td></tr><tr><td>Tanggal bayar</td><td>${longDate(b.tgl)}</td></tr></table><p class="r" style="margin-top:40pt">Penerima,<br><br><br><br>${esc(D.usaha.pemilik || "........................")}</p>`;

jalankan({
  id: "kos", nama: "Pengelola Kos", gambar: "kunci", kalimat: "Kamar mana yang kosong dan siapa yang belum bayar, kelihatan sekali buka.",
  tabs: [["kamar", "Kamar", "door-open"], ["tagihan", "Tagihan", "receipt-text"], ["laporan", "Laporan", "chart-column"]],
  skema: {
    usaha: { nama: "t40", alamat: "t120", pemilik: "t40", rekening: "t120" },
    kamar: [{ id: "id", nama: "t20", sewa: "n", fasilitas: "t120", penghuni: { nama: "t40", hp: "t20", masuk: "d", tempo: "n", deposit: "n", catatan: "t160" } }],
    bayar: [{ id: "id", kamar: "ref", nama: "t40", bulan: "m", tgl: "d", jumlah: "n" }],
    keluar: KELUAR.skema,
  },
  awal: () => field.text("nama", "Nama kos", "", { ph: "Kos Kenanga", max: 40 }) + field.two(field.num("jumlah", "Jumlah kamar", 6, { req: 1 }), field.money("sewa", "Sewa per bulan", 800000, { req: 1 })),
  mulai(f) { D.usaha.nama = text(f.nama, 40); const n = Math.min(100, whole(num(f.jumlah))); D.kamar = Array.from({ length: n }, (_, i) => tidyRoom({ nama: String(i + 1), sewa: money(f.sewa) })); },
  siap: "Kamar sudah dibuat. Ketuk kamar untuk mengisi penghuni",
  contoh() {
    const who = ["Dina", "Rizal", "", "Putri", "Bagas", "Sari", "", "Tegar"], m = nowMonth();
    const kamar = who.map((nama, i) => ({ id: "k" + i, nama: "A" + (i + 1), sewa: i > 4 ? 950000 : 800000, fasilitas: i > 4 ? "Kamar mandi dalam, kipas" : "Kamar mandi luar, kipas", penghuni: nama ? { nama, hp: "", masuk: moveMonth(m, -5) + "-05", tempo: [5, 10, 0, 28, 1, 15, 0, 25][i], deposit: 300000, catatan: "" } : {} }));
    const bayar = [];
    kamar.filter((k) => k.penghuni.nama).forEach((k, i) => { for (let n = 4; n >= 1; n--) bayar.push({ id: uid() + n + i, kamar: k.id, nama: k.penghuni.nama, bulan: moveMonth(m, -n), tgl: moveMonth(m, -n) + "-05", jumlah: k.sewa }); if (i % 2 === 0) bayar.push({ id: uid() + "z" + i, kamar: k.id, nama: k.penghuni.nama, bulan: m, tgl: m + "-01", jumlah: k.sewa }); });
    return { usaha: { nama: "Kos Kenanga", alamat: "Jl. Contoh No. 12", pemilik: "Bu Kenanga", rekening: "Bank Contoh 000000 a.n. Bu Kenanga" }, kamar, bayar, keluar: [{ id: uid(), tgl: m + "-01", nama: "Listrik dan air", jumlah: 620000 }] };
  },
  layar: {
    kamar() {
      const m = nowMonth(), isi = D.kamar.filter(full).length, owe = D.kamar.filter((k) => left(k, m));
      return head(esc(D.usaha.nama || "Pengelola Kos"), add("kamar", "Kamar")) +
        hero("Belum dibayar bulan ini", rp(sum(owe, (k) => left(k, m))), `<span>${owe.length} kamar</span><span class="pill">${isi} dari ${D.kamar.length} terisi</span>`) +
        (D.kamar.length ? `<div class="kamar">${D.kamar.map((k) => { const [t, c] = state(k, m); return `<button type="button" class="card kos ${full(k) ? "" : "kosong"}" data-s="${full(k) ? "detail" : "kosong"}" data-v="${k.id}"><b class="mid">${esc(k.nama)}</b><span class="g">${full(k) ? esc(k.penghuni.nama) : "Kosong"}</span>${full(k) ? tag(t, c) : tag(short(k.sewa))}</button>`; }).join("")}</div>` : emptyBox("pintu", "Belum ada kamar", "Tambahkan kamar satu per satu.", add("kamar", "Tambah kamar")));
    },
    tagihan() {
      const list = D.kamar.filter((k) => charged(k, month)).sort((a, b) => (left(b, month) > 0) - (left(a, month) > 0) || due(a, month).localeCompare(due(b, month))), all = sum(list, (k) => k.sewa), got = sum(list, (k) => Math.min(k.sewa, paid(k, month)));
      return head("Tagihan") + monthNav(true) + hero("Sudah masuk", rp(got), `<span>dari ${rp(all)}</span><span class="pill">${list.filter((k) => !left(k, month)).length} dari ${list.length} lunas</span>`) +
        (list.length ? rows(list.map((k) => { const [t, c] = state(k, month); return row("tagih", k.id + "|" + month, `<span class="chip3d ini sm">${esc(k.nama.slice(0, 4))}</span>`, esc(k.penghuni.nama), `Kamar ${esc(k.nama)}, tempo ${nearDate(due(k, month))}`, rp(left(k, month) || k.sewa) + tag(left(k, month) ? t : "Lunas", left(k, month) ? c : "ok")); })) : emptyBox("struk", "Belum ada tagihan", "Tagihan muncul sendiri setelah kamar ada penghuninya."));
    },
    laporan() {
      const pays = D.bayar.filter((b) => b.tgl.startsWith(month)), masuk = sum(pays, (b) => b.jumlah), out = KELUAR.total(month);
      return head("Laporan", add("keluar", "Keluar")) + monthNav() + hero("Sisa bersih", rp(masuk - out), `<span>Masuk ${rp(masuk)}</span><span>Keluar ${rp(out)}</span>`) +
        `<div class="card"><div class="h">Sewa masuk 6 bulan<span>juta rupiah</span></div>${bars([5, 4, 3, 2, 1, 0].map((n) => { const m = moveMonth(month, -n), value = sum(D.bayar.filter((b) => b.tgl.startsWith(m)), (b) => b.jumlah); return { value, top: value ? nf(value / 1e6, 1) : "", label: toDate(m + "-01").toLocaleDateString("id-ID", { month: "short" }) }; }))}</div>` +
        duo(["Deposit dipegang", rp(sum(D.kamar, (k) => k.penghuni.nama ? k.penghuni.deposit : 0))], ["Kamar kosong", D.kamar.filter((k) => !full(k)).length]) +
        (pays.length ? `<div><div class="h">Pembayaran masuk</div>${rows(pays.sort(byDate()).map((b) => row("bukti", b.id, chip("koin"), esc(b.nama), `Kamar ${esc(byId(D.kamar, b.kamar)?.nama || "lama")}, ${monthName(b.bulan)}`, rp(b.jumlah))))}</div>` : "") + KELUAR.daftar(month);
    },
  },
  panel: {
    ...KELUAR.panel,
    kosong(id) { const k = byId(D.kamar, id); return k ? `<h3>Kamar ${esc(k.nama)}</h3><p>Kosong, ${rp(k.sewa)} per bulan.${k.fasilitas ? ` ${esc(k.fasilitas)}.` : ""}</p>${open_("penghuni", id, I("user-round") + "Isi penghuni", "btn p w")}${act("tawar", id, I("copy") + "Salin teks penawaran", "btn w")}${open_("kamar", id, I("pencil") + "Ubah kamar", "btn w")}` : ""; },
    detail(id) {
      const k = byId(D.kamar, id); if (!k) return ""; if (!full(k)) return SHEET.kosong(id);
      const p = k.penghuni, m = nowMonth(), [t, c] = state(k, m), past = D.bayar.filter((b) => b.kamar === id && b.nama === p.nama).sort((a, b) => b.bulan.localeCompare(a.bulan)).slice(0, 12);
      return `<h3>${esc(p.nama)}</h3><p>Kamar ${esc(k.nama)} ${tag(left(k, m) ? t : charged(k, m) ? "Bulan ini lunas" : t, left(k, m) ? c : "ok")}</p>${left(k, m) ? open_("tagih", id + "|" + m, I("wallet") + "Tagihan bulan ini", "btn p w") : ""}
        <div class="card rows">${info("Sewa", rp(k.sewa) + " per bulan")}${info("Tanggal bayar", "Setiap tanggal " + (p.tempo || 1))}${p.masuk ? info("Masuk", longDate(p.masuk)) : ""}${info("Deposit", rp(p.deposit))}${p.hp ? info("WhatsApp", esc(p.hp)) : ""}${p.catatan ? info("Catatan", esc(p.catatan)) : ""}</div>
        <div class="acts two">${open_("penghuni", id, I("pencil") + "Ubah penghuni")}${open_("kamar", id, I("door-open") + "Ubah kamar")}</div>${past.length ? `<div><div class="h">Riwayat bayar</div><div class="card rows">${past.map((b) => row("bukti", b.id, "", monthName(b.bulan), "Dibayar " + nearDate(b.tgl), rp(b.jumlah))).join("")}</div></div>` : ""}${open_("keluarkos", id, "Penghuni keluar", "btn w danger")}`;
    },
    keluarkos(id) { const k = byId(D.kamar, id); return `<h3>${esc(k.penghuni.nama)} keluar dari kamar ${esc(k.nama)}?</h3><p>Kamar jadi kosong. Riwayat pembayarannya tetap ada di laporan.${k.penghuni.deposit ? ` Ada deposit ${rp(k.penghuni.deposit)} yang perlu diselesaikan.` : ""}${left(k, nowMonth()) ? ` Tagihan bulan ini masih kurang ${rp(left(k, nowMonth()))}.` : ""}</p>${act("keluarkos", id, "Ya, kosongkan kamar", "btn w danger")}`; },
    tagih(v) {
      const [id, m] = v.split("|"), k = byId(D.kamar, id); if (!k || !charged(k, m)) return ""; const pays = paysOf(k, m);
      return `<h3>${esc(k.penghuni.nama)}, ${monthName(m)}</h3><div class="card rows">${info("Sewa kamar " + esc(k.nama), rp(k.sewa))}${pays.map((b) => row("bukti", b.id, "", "Dibayar", longDate(b.tgl), rp(b.jumlah))).join("")}${info(left(k, m) ? "Kurang" : "Status", left(k, m) ? rp(left(k, m)) : "Lunas")}</div>
        ${left(k, m) ? form("bayar", field.hidden("id", id) + field.hidden("bulan", m) + field.two(field.money("jumlah", "Terima", left(k, m), { req: 1 }), field.date("tgl", "Tanggal", dayKey(), { req: 1 })), "Catat pembayaran") + wa(k.penghuni.hp, remind(k, m), "Kirim pengingat WhatsApp", "btn wa w") : ""}`;
    },
    bukti(id) { const b = byId(D.bayar, id); if (!b) return ""; const k = byId(D.kamar, b.kamar); return `<h3>${rp(b.jumlah)}</h3><p>${esc(b.nama)}, kamar ${esc(k?.nama || "lama")}, sewa ${monthName(b.bulan)}. Dibayar ${longDate(b.tgl)}.</p>${act("cetak", id, I("printer") + "Cetak kuitansi", "btn p w")}${wa(k?.penghuni.nama === b.nama ? k.penghuni.hp : "", `Terima kasih ${b.nama}. Pembayaran sewa kamar ${k?.nama || ""} untuk ${monthName(b.bulan)} sebesar ${rp(b.jumlah)} sudah diterima pada ${longDate(b.tgl)}.`, "Kirim tanda terima", "btn wa w")}${del("bayar_hapus", id, "Hapus pembayaran")}`; },
    kamar(id) { const k = byId(D.kamar, id) || { sewa: D.kamar[0]?.sewa || 0 }; return `<h3>${k.id ? "Ubah" : "Tambah"} kamar</h3>` + form("kamar", field.hidden("id", k.id || "") + field.two(field.text("nama", "Nomor kamar", k.nama, { req: 1, max: 20 }), field.money("sewa", "Sewa per bulan", k.sewa, { req: 1, ph: "800rb" })) + field.text("fasilitas", "Fasilitas", k.fasilitas, { max: 120, ph: "Kamar mandi dalam, AC, wifi" }), "Simpan", k.id && !full(k) ? del("kamar_hapus", k.id, "Hapus kamar") : ""); },
    penghuni(id) { const k = byId(D.kamar, id), p = k.penghuni; return `<h3>Penghuni kamar ${esc(k.nama)}</h3>` + form("penghuni", field.hidden("id", id) + field.text("nama", "Nama", p.nama, { req: 1, max: 40 }) + field.tel("hp", "Nomor WhatsApp", p.hp) + field.two(field.date("masuk", "Tanggal masuk", p.masuk || dayKey(), { req: 1 }), field.num("tempo", "Bayar tiap tanggal", p.tempo || new Date().getDate(), { req: 1 })) + field.money("deposit", "Deposit", p.deposit, { ph: "0" }) + field.text("catatan", "Catatan", p.catatan, { max: 160, ph: "Kontak darurat, nomor kendaraan" })); },
  },
  aksi: {
    ...KELUAR.aksi,
    kamar(f) { const sewa = money(f.sewa); if (!sewa) return unread("800rb"); const old = byId(D.kamar, f.id), x = { ...(old || tidyRoom({})), nama: text(f.nama, 20), sewa, fasilitas: text(f.fasilitas, 120) }; if (old) put(D.kamar, x); else D.kamar.push(x); return { toast: "Kamar disimpan" }; },
    kamar_hapus(id) { drop(D.kamar, id); return { toast: "Kamar dihapus", undo: true }; },
    penghuni(f) { const k = byId(D.kamar, f.id), nama = text(f.nama, 40); D.bayar.forEach((b) => { if (b.kamar === k.id && k.penghuni.nama && b.nama === k.penghuni.nama) b.nama = nama; }); k.penghuni = { nama, hp: text(f.hp, 20), masuk: f.masuk, tempo: Math.min(31, Math.max(1, whole(num(f.tempo)))), deposit: money(f.deposit), catatan: text(f.catatan, 160) }; return { toast: "Penghuni disimpan", sheet: "detail", value: k.id }; },
    keluarkos(id) { byId(D.kamar, id).penghuni = tidyRoom({}).penghuni; return { toast: "Kamar sekarang kosong", undo: true }; },
    bayar(f) { const k = byId(D.kamar, f.id), jumlah = money(f.jumlah); if (!jumlah) return unread("800rb"); const b = { id: uid(), kamar: k.id, nama: k.penghuni.nama, bulan: f.bulan, tgl: f.tgl, jumlah }; D.bayar.unshift(b); return { toast: "Pembayaran dicatat", undo: true, sheet: "bukti", value: b.id }; },
    bayar_hapus(id) { drop(D.bayar, id); return { toast: "Pembayaran dihapus", undo: true }; },
    cetak(id) { const b = byId(D.bayar, id); return printHtml(kwitansi(b, byId(D.kamar, b.kamar))); },
    tawar(id) { const k = byId(D.kamar, id); return { copy: `Tersedia kamar kos${D.usaha.nama ? ` di ${D.usaha.nama}` : ""}\nKamar ${k.nama}, ${rp(k.sewa)} per bulan${k.fasilitas ? `\nFasilitas: ${k.fasilitas}` : ""}${D.usaha.alamat ? `\nAlamat: ${D.usaha.alamat}` : ""}\nMau lihat kamar? Kabari jadwalnya ya.`, toast: "Teks penawaran disalin" }; },
    usaha(f) { D.usaha = { nama: text(f.nama, 40), alamat: text(f.alamat, 120), pemilik: text(f.pemilik, 40), rekening: text(f.rekening, 120) }; return { toast: "Data kos disimpan" }; },
  },
  atur: () => form("usaha", field.text("nama", "Nama kos", D.usaha.nama, { max: 40 }) + field.text("alamat", "Alamat", D.usaha.alamat, { max: 120 }) + field.text("pemilik", "Nama pemilik di kuitansi", D.usaha.pemilik, { max: 40 }) + field.text("rekening", "Tujuan pembayaran", D.usaha.rekening, { max: 120, ph: "Bank, nomor, atas nama", small: "Ikut tertulis di pesan pengingat." })),
  excel: () => csv("kos", [["Kamar", "Sewa", "Penghuni", "WhatsApp", "Masuk", "Tanggal bayar", "Deposit"], ...D.kamar.map((k) => [k.nama, k.sewa, k.penghuni.nama, k.penghuni.hp, k.penghuni.masuk, k.penghuni.tempo || "", k.penghuni.deposit]), [], ["Tanggal bayar", "Kamar", "Penghuni", "Untuk bulan", "Jumlah"], ...D.bayar.map((b) => [b.tgl, byId(D.kamar, b.kamar)?.nama || "", b.nama, b.bulan, b.jumlah]), [], ["Pengeluaran"], ...D.keluar.map((x) => [x.tgl, x.nama, "", "", x.jumlah])]),
});
function tidyRoom(x) { return { id: uid(), nama: "", sewa: 0, fasilitas: "", penghuni: { nama: "", hp: "", masuk: "", tempo: 0, deposit: 0, catatan: "" }, ...x }; }
