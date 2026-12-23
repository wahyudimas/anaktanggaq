// Kasir Barbershop: antrean, booking, pembayaran, komisi barber.
const harga = (x) => sum(x.layanan, (l) => l.harga);
const komisi = (x) => Math.round(x.total * x.persen / 100);
const barber = (id) => byId(D.barber, id)?.nama || "Siapa saja";
const nowTime = () => new Date().toTimeString().slice(0, 5);
const queue = () => D.antre.filter((x) => x.tgl === dayKey() && ["tunggu", "proses"].includes(x.status)).sort((a, b) => (b.status === "proses") - (a.status === "proses") || a.jam.localeCompare(b.jam) || a.no - b.no);
const minutes = (x) => sum(x.layanan, (l) => l.menit) || 30;
const active = () => D.barber.filter((b) => b.aktif);
// Perkiraan kasar: semua menit di depan dibagi jumlah barber
const waits = () => { const q = queue(), n = Math.max(1, active().length); let ahead = 0; return Object.fromEntries(q.map((x) => { const w = x.status === "proses" ? 0 : Math.ceil(ahead / n / 5) * 5; ahead += x.status === "proses" ? minutes(x) / 2 : minutes(x); return [x.id, w]; })); };
const done = (m) => D.antre.filter((x) => x.status === "selesai" && x.tgl.startsWith(m));
const PAY = [["tunai", "Tunai"], ["qris", "QRIS"], ["transfer", "Transfer"]];
const LAY = { id: "id", nama: "t40", harga: "n", menit: "n" };

jalankan({
  id: "barbershop", nama: "Kasir Barbershop", gambar: "barber", kalimat: "Antrean tertib, kasir cepat, komisi barber terhitung sendiri.",
  tabs: [["antrean", "Antrean", "users"], ["booking", "Booking", "calendar-days"], ["laporan", "Laporan", "chart-column"], ["daftar", "Daftar", "scissors"]],
  ui: { periode: "hari" },
  skema: { usaha: { nama: "t40", alamat: "t120" }, layanan: [LAY], barber: [{ id: "id", nama: "t40", persen: "f", aktif: "b" }], antre: [{ id: "id", no: "n", nama: "t40", hp: "t20", tgl: "d", jam: "t5", layanan: [LAY], barber: "ref", status: ["tunggu", "proses", "selesai", "batal"], total: "n", tip: "n", persen: "f", cara: ["tunai", "qris", "transfer"] }], keluar: KELUAR.skema },
  awal: () => field.text("nama", "Nama barbershop", "", { ph: "Pangkas Rapi", max: 40 }) + field.text("barber", "Nama barber", "", { ph: "Budi, Eko", max: 160, small: "Pisahkan dengan koma. Bisa ditambah nanti." }) + field.num("persen", "Komisi barber (%)", 40, { small: "Dari harga layanan. Isi 0 kalau kamu bekerja sendiri." }),
  mulai(f) { D.usaha.nama = text(f.nama, 40); D.layanan = STARTER(); D.barber = text(f.barber, 160).split(",").map((n) => n.trim()).filter(Boolean).map((nama) => ({ id: uid(), nama: nama.slice(0, 40), persen: Math.min(100, num(f.persen)), aktif: true })); },
  siap: "Siap. Sesuaikan harga di menu Daftar",
  contoh() {
    const L = STARTER(), B = [{ id: "b1", nama: "Budi", persen: 40, aktif: true }, { id: "b2", nama: "Eko", persen: 40, aktif: true }], antre = [];
    [["Rudi", 0, "proses", "b1", "13:00"], ["Hendra", 1, "tunggu", "b1", "13:10"], ["Pak Joko", 0, "tunggu", "", "13:20"], ["Dimas", 2, "tunggu", "b2", "13:25"]].forEach(([nama, l, status, b, jam], i) => antre.push({ id: "q" + i, no: 5 + i, nama, hp: "", tgl: dayKey(), jam, layanan: [L[l]], barber: b, status, total: 0, tip: 0, persen: 0, cara: "tunai" }));
    antre.push({ id: "bk", no: 1, nama: "Arif", hp: "", tgl: daysAgo(-1), jam: "16:00", layanan: [L[1]], barber: "b2", status: "tunggu", total: 0, tip: 0, persen: 0, cara: "tunai" });
    for (let n = 0; n < 7; n++) for (let i = 0; i < [4, 7, 5, 6, 9, 11, 5][n]; i++) { const l = L[(i + n) % 4]; antre.push({ id: "d" + n + "x" + i, no: i + 1, nama: "Pelanggan " + (i + 1), hp: "", tgl: daysAgo(n), jam: String(10 + (i % 9)).padStart(2, "0") + ":00", layanan: [l], barber: i % 2 ? "b1" : "b2", status: "selesai", total: l.harga, tip: i % 5 ? 0 : 5000, persen: 40, cara: PAY[i % 3][0] }); }
    return { usaha: { nama: "Pangkas Rapi", alamat: "Jl. Contoh No. 3" }, layanan: L, barber: B, antre, keluar: [{ id: uid(), tgl: daysAgo(2), nama: "Silet dan pomade", jumlah: 120000 }] };
  },
  layar: {
    antrean() {
      const q = queue(), w = waits(), today = done(dayKey());
      return head(esc(D.usaha.nama || "Barbershop"), add("tambah", "Antre")) + hero("Masuk hari ini", rp(sum(today, (x) => x.total + x.tip)), `<span>${today.length} pelanggan selesai</span><span class="pill">${q.filter((x) => x.status === "tunggu").length} menunggu</span>`) +
        (q.length ? rows(q.map((x) => row("detail", x.id, `<span class="chip3d ini ${x.status === "proses" ? "aktif" : ""}">${x.no}</span>`, esc(x.nama), `${x.layanan.map((l) => esc(l.nama)).join(", ")}<br>${esc(barber(x.barber))}`, x.status === "proses" ? tag("Dikerjakan", "p") : tag(w[x.id] ? `± ${w[x.id]} menit` : "Berikutnya", w[x.id] ? "" : "ok")))) : emptyBox("barber", "Kursi masih kosong", "Pelanggan yang datang dicatat di sini.", add("tambah", "Tambah antrean"))) +
        (today.length ? `<div><div class="h">Selesai hari ini</div>${rows(today.slice(0, 30).map((x) => row("detail", x.id, initial(x.nama), esc(x.nama), `${esc(barber(x.barber))}, ${PAY.find((p) => p[0] === x.cara)[1]}`, rp(x.total + x.tip))))}</div>` : "");
    },
    booking() {
      const next = D.antre.filter((x) => x.status === "tunggu" && x.tgl > dayKey()).sort((a, b) => (a.tgl + a.jam).localeCompare(b.tgl + b.jam)), missed = D.antre.filter((x) => ["tunggu", "proses"].includes(x.status) && x.tgl < dayKey());
      const list = (l) => rows(l.map((x) => row("detail", x.id, initial(x.nama), esc(x.nama), `${x.layanan.map((y) => esc(y.nama)).join(", ")}<br>${esc(barber(x.barber))}`, `${niceDate(x.tgl)}<span class="mute">${x.jam}</span>`)));
      return head("Booking", add("tambah", "Booking", "besok")) + (next.length ? list(next) : emptyBox("kalender", "Belum ada booking", "Booking untuk hari lain muncul di sini, lalu masuk antrean di harinya.", add("tambah", "Tambah booking", "besok"))) + (missed.length ? `<div><div class="h">Belum ditutup<span>dari hari sebelumnya</span></div>${list(missed)}</div>` : "");
    },
    laporan() {
      const p = U.periode === "hari" ? dayKey() : month, list = done(p), masuk = sum(list, (x) => x.total), kom = sum(list, komisi), tip = sum(list, (x) => x.tip), out = KELUAR.total(p);
      return head("Laporan", add("keluar", "Keluar")) + seg("periode", [["hari", "Hari ini"], ["bulan", "Per bulan"]]) + (U.periode === "bulan" ? monthNav() : "") + hero("Sisa untuk usaha", rp(masuk - kom - out), `<span>Masuk ${rp(masuk)}</span><span>Komisi ${rp(kom)}</span>`) + duo(["Pelanggan", list.length], ["Tip barber", rp(tip)]) +
        `<div class="card"><div class="h">Masuk 7 hari<span>ribu rupiah</span></div>${week((k) => sum(done(k), (x) => x.total))}</div>` +
        (D.barber.length ? `<div><div class="h">Per barber</div>${rows(D.barber.map((b) => { const mine = list.filter((x) => x.barber === b.id); return row("upah", b.id, initial(b.nama), esc(b.nama), `${mine.length} pelanggan, omzet ${rp(sum(mine, (x) => x.total))}`, `${rp(sum(mine, (x) => komisi(x) + x.tip))}<span class="mute">komisi + tip</span>`); }))}</div>` : "") +
        `<div><div class="h">Cara bayar</div><div class="card rows">${PAY.map(([v, l]) => info(l, rp(sum(list.filter((x) => x.cara === v), (x) => x.total + x.tip)))).join("")}</div></div>` + KELUAR.daftar(p);
    },
    daftar: () => head("Daftar") + `<div><div class="h">Layanan${add("layanan", "Layanan")}</div>${rows(D.layanan.map((x) => row("layanan", x.id, chip("gunting"), esc(x.nama), `Sekitar ${x.menit} menit`, rp(x.harga)))) || `<p class="mute">Belum ada layanan.</p>`}</div><div><div class="h">Barber${add("barber", "Barber")}</div>${rows(D.barber.map((x) => row("barber", x.id, initial(x.nama), esc(x.nama), `Komisi ${nf(x.persen)}%`, tag(x.aktif ? "Masuk" : "Libur", x.aktif ? "ok" : "")))) || `<p class="mute">Belum ada barber.</p>`}</div>`,
  },
  panel: {
    ...KELUAR.panel,
    tambah(id) {
      if (!D.layanan.length) return `<h3>Antrean baru</h3><p>Tambahkan layanan dan harganya dulu.</p>${open_("layanan", "", "Tambah layanan", "btn p w")}`;
      const old = byId(D.antre, id), x = old || { tgl: id === "besok" ? daysAgo(-1) : dayKey(), jam: id === "besok" ? "10:00" : nowTime(), layanan: [D.layanan[0]] }, has = (l) => x.layanan.some((y) => y.id === l.id);
      return `<h3>${old ? "Ubah" : id === "besok" ? "Booking baru" : "Antrean baru"}</h3>` + form("tambah", field.hidden("id", old ? id : "") + field.text("nama", "Nama pelanggan", x.nama, { req: 1, max: 40, list: "nama", options: [...new Set(D.antre.map((y) => y.nama))].slice(0, 200) }) + field.tel("hp", "Nomor WhatsApp", x.hp, { small: "Boleh dikosongkan. Dipakai untuk memanggil saat giliran dekat." }) + `<fieldset><legend>Layanan</legend>${D.layanan.map((l) => field.check("l_" + l.id, `${esc(l.nama)} <span class="mute">${rp(l.harga)}</span>`, has(l))).join("")}</fieldset>` + (D.barber.length ? field.radio("barber", "Barber", [["", "Siapa saja"], ...active().map((b) => [b.id, esc(b.nama)])], x.barber || "") : "") + field.two(field.date("tgl", "Tanggal", x.tgl, { req: 1 }), field.time("jam", "Jam", x.jam, { req: 1 })));
    },
    detail(id) {
      const x = byId(D.antre, id); if (!x) return ""; const w = waits()[id], end = x.status === "selesai";
      return `<h3>${esc(x.nama)}</h3><p>${end ? tag("Selesai", "ok") : x.status === "proses" ? tag("Dikerjakan", "p") : tag("Menunggu", "warn")} <span class="mute">${niceDate(x.tgl)}, ${x.jam}</span></p><div class="card rows">${x.layanan.map((l) => info(esc(l.nama), rp(l.harga))).join("")}${info("Barber", esc(barber(x.barber)))}${end ? info("Dibayar", rp(x.total)) + (x.tip ? info("Tip", rp(x.tip)) : "") + info("Komisi barber", rp(komisi(x))) + info("Cara bayar", PAY.find((p) => p[0] === x.cara)[1]) : ""}</div>
        ${end ? `${act("buka", id, "Batalkan pembayaran", "btn w")}` : `${x.status === "tunggu" ? (D.barber.length ? form("mulai", field.hidden("id", id) + field.radio("barber", "Dikerjakan oleh", active().map((b) => [b.id, esc(b.nama)]), x.barber || active()[0]?.id), "Mulai kerjakan") : act("kerjakan", id, "Mulai kerjakan", "btn p w")) : ""}${open_("bayar", id, I("wallet") + "Selesai dan bayar", x.status === "proses" ? "btn p w" : "btn w")}
        ${wa(x.hp, x.tgl > dayKey() ? `Halo ${x.nama}, mengingatkan booking di ${D.usaha.nama || "barbershop"} pada ${longDate(x.tgl)} jam ${x.jam}. Sampai ketemu.` : w ? `Halo ${x.nama}, antreanmu di ${D.usaha.nama || "barbershop"} nomor ${x.no}, kira-kira ${w} menit lagi.` : `Halo ${x.nama}, sekarang giliranmu di ${D.usaha.nama || "barbershop"}. Ditunggu ya.`, "Kabari lewat WhatsApp", "btn wa w")}<div class="acts two">${open_("tambah", id, I("pencil") + "Ubah")}${act("batal", id, "Batal datang")}</div>`}${del("hapus", id)}`;
    },
    bayar(id) { const x = byId(D.antre, id); return `<h3>Bayar, ${esc(x.nama)}</h3>` + form("bayar", field.hidden("id", id) + field.money("total", "Total", harga(x), { req: 1 }) + field.money("tip", "Tip untuk barber", 0, { ph: "0" }) + (D.barber.length ? field.radio("barber", "Dikerjakan oleh", D.barber.filter((b) => b.aktif || b.id === x.barber).map((b) => [b.id, esc(b.nama)]), x.barber || active()[0]?.id) : "") + field.radio("cara", "Cara bayar", PAY, "tunai"), "Simpan pembayaran"); },
    upah(id) { const b = byId(D.barber, id), list = done(U.periode === "hari" ? dayKey() : month).filter((x) => x.barber === id), k = sum(list, komisi), t = sum(list, (x) => x.tip), when = U.periode === "hari" ? longDate(dayKey()) : monthName(month); return `<h3>${esc(b.nama)}</h3><p class="mute">${when}</p><div class="card rows">${info("Pelanggan", list.length)}${info("Omzet", rp(sum(list, (x) => x.total)))}${info("Komisi", rp(k))}${info("Tip", rp(t))}${info("Diterima barber", rp(k + t))}</div>${wa("", `Rekap ${b.nama}, ${when}\nPelanggan: ${list.length}\nOmzet: ${rp(sum(list, (x) => x.total))}\nKomisi: ${rp(k)}\nTip: ${rp(t)}\n*Total diterima: ${rp(k + t)}*`, "Kirim rekap", "btn wa w")}`; },
    layanan(id) { const x = byId(D.layanan, id) || { menit: 30 }; return `<h3>${x.id ? "Ubah" : "Tambah"} layanan</h3>` + form("layanan", field.hidden("id", x.id || "") + field.text("nama", "Nama layanan", x.nama, { req: 1, max: 40 }) + field.two(field.money("harga", "Harga", x.harga, { req: 1, ph: "35rb" }), field.num("menit", "Lama (menit)", x.menit, { req: 1 })), "Simpan", x.id ? del("layanan_hapus", id) : ""); },
    barber(id) { const x = byId(D.barber, id) || { persen: 40, aktif: true }; return `<h3>${x.id ? "Ubah" : "Tambah"} barber</h3>` + form("barber", field.hidden("id", x.id || "") + field.text("nama", "Nama", x.nama, { req: 1, max: 40 }) + field.num("persen", "Komisi (%)", x.persen, { zero: 1, small: "Berlaku untuk pembayaran berikutnya." }) + field.check("aktif", "Masuk hari ini", x.aktif), "Simpan", x.id && !D.antre.some((y) => y.barber === id) ? del("barber_hapus", id) : ""); },
  },
  aksi: {
    ...KELUAR.aksi,
    tambah(f) { const old = byId(D.antre, f.id), layanan = D.layanan.filter((l) => f["l_" + l.id]); if (!layanan.length) return { toast: "Pilih minimal satu layanan", keep: true }; const same = D.antre.find((y) => y.nama === text(f.nama, 40) && y.hp); put(D.antre, { ...(old || { id: uid(), status: "tunggu", total: 0, tip: 0, persen: 0, cara: "tunai" }), no: old && old.tgl === f.tgl ? old.no : Math.max(0, ...D.antre.filter((y) => y.tgl === f.tgl).map((y) => y.no)) + 1, nama: text(f.nama, 40), hp: text(f.hp, 20) || (old ? "" : same?.hp || ""), tgl: f.tgl, jam: f.jam, layanan: layanan.map((l) => ({ ...l })), barber: f.barber || "" }); return { toast: f.tgl === dayKey() ? "Masuk antrean" : "Booking disimpan" }; },
    mulai(f) { Object.assign(byId(D.antre, f.id), { status: "proses", barber: f.barber || "" }); return { toast: "Mulai dikerjakan", undo: true }; },
    kerjakan(id) { byId(D.antre, id).status = "proses"; return { undo: true, toast: "Mulai dikerjakan" }; },
    bayar(f) { const x = byId(D.antre, f.id), total = money(f.total); if (!total) return unread("35rb"); Object.assign(x, { status: "selesai", tgl: dayKey(), total, tip: money(f.tip), barber: f.barber || "", persen: byId(D.barber, f.barber)?.persen || 0, cara: f.cara }); return { toast: `Tersimpan ${rp(total)}`, undo: true }; },
    buka(id) { Object.assign(byId(D.antre, id), { status: "proses", total: 0, tip: 0 }); return { toast: "Kembali ke antrean", undo: true }; },
    batal(id) { byId(D.antre, id).status = "batal"; return { toast: "Dikeluarkan dari antrean", undo: true }; },
    hapus(id) { drop(D.antre, id); return { toast: "Dihapus", undo: true }; },
    layanan(f) { const h = money(f.harga); if (!h) return unread("35rb"); const x = { id: f.id || uid(), nama: text(f.nama, 40), harga: h, menit: Math.max(1, whole(num(f.menit))) }; if (byId(D.layanan, x.id)) put(D.layanan, x); else D.layanan.push(x); return { toast: "Layanan disimpan" }; },
    layanan_hapus(id) { drop(D.layanan, id); return { toast: "Layanan dihapus", undo: true }; },
    barber(f) { const x = { id: f.id || uid(), nama: text(f.nama, 40), persen: Math.min(100, num(f.persen)), aktif: !!f.aktif }; if (byId(D.barber, x.id)) put(D.barber, x); else D.barber.push(x); return { toast: "Barber disimpan" }; },
    barber_hapus(id) { drop(D.barber, id); return { toast: "Barber dihapus", undo: true }; },
    usaha(f) { D.usaha = { nama: text(f.nama, 40), alamat: text(f.alamat, 120) }; return { toast: "Disimpan" }; },
  },
  atur: () => form("usaha", field.text("nama", "Nama barbershop", D.usaha.nama, { max: 40 }) + field.text("alamat", "Alamat", D.usaha.alamat, { max: 120 })),
  excel: () => csv("barbershop", [["Tanggal", "Jam", "Pelanggan", "Layanan", "Barber", "Total", "Tip", "Komisi", "Cara bayar"], ...D.antre.filter((x) => x.status === "selesai").map((x) => [x.tgl, x.jam, x.nama, x.layanan.map((l) => l.nama).join(", "), barber(x.barber), x.total, x.tip, komisi(x), x.cara]), [], ["Pengeluaran"], ...D.keluar.map((x) => [x.tgl, "", x.nama, "", "", x.jumlah])]),
});
function STARTER() { return [["Potong rambut", 35000, 30], ["Potong dan cuci", 45000, 40], ["Cukur jenggot", 20000, 15], ["Potong anak", 30000, 25], ["Semir rambut", 80000, 60]].map(([nama, h, menit], i) => ({ id: "l" + i + uid(), nama, harga: h, menit })); }
