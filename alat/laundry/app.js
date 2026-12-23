// Kasir Laundry: order, status cucian, pembayaran, nota.
const STATUS = [["antre", "Antre", "warn"], ["cuci", "Dicuci", "p"], ["siap", "Siap diambil", "ok"], ["ambil", "Sudah diambil", ""]];
const NEXT = { antre: ["cuci", "Mulai cuci"], cuci: ["siap", "Tandai siap diambil"], siap: ["ambil", "Sudah diambil"] };
const statusTag = (x) => { const s = STATUS.find((y) => y[0] === x.status); return tag(s[1], s[2]); };
const subtotal = (o) => sum(o.item, (x) => Math.round(x.harga * x.jumlah));
const total = (o) => Math.max(0, subtotal(o) - o.potongan);
const paid = (o) => sum(o.bayar, (x) => x.jumlah);
const left = (o) => Math.max(0, total(o) - paid(o));
const isi = (o) => o.item.map((x) => `${esc(x.nama)} ${nf(x.jumlah)} ${x.satuan}`).join(", ");
const late = (o) => o.selesai && o.selesai < dayKey() && ["antre", "cuci"].includes(o.status);
const picks = (f) => Object.entries(f).filter(([k]) => k.startsWith("q_")).map(([k, v]) => [byId(D.layanan, k.slice(2)), num(v)]).filter(([s, q]) => s && q > 0);

const nota = (o) => [`*${D.usaha.nama || "Laundry"}*`, D.usaha.alamat, `Nota #${o.no} · ${longDate(o.tgl)}`, `Atas nama: ${o.nama}`, "", ...o.item.map((x) => `${x.nama}: ${nf(x.jumlah)} ${x.satuan} × ${rp(x.harga)} = ${rp(x.harga * x.jumlah)}`), o.potongan ? `Potongan: ${rp(o.potongan)}` : "", `*Total: ${rp(total(o))}*`, left(o) ? `Sudah dibayar: ${rp(paid(o))}\nKurang: ${rp(left(o))}` : "Lunas", "", o.status === "siap" ? "Cucian sudah siap diambil." : o.status === "ambil" ? "" : `Perkiraan selesai: ${longDate(o.selesai)}`, D.usaha.pesan].filter((x, i, a) => x || (x === "" && a[i - 1])).join("\n").trim();
const struk = (o) => `<h1>${esc(D.usaha.nama || "Laundry")}</h1><p class="c">${esc(D.usaha.alamat)}${D.usaha.hp ? `<br>${esc(D.usaha.hp)}` : ""}</p><hr><p>Nota #${o.no}<br>${longDate(o.tgl)}<br>${esc(o.nama)} ${esc(o.hp)}</p><hr><table>${o.item.map((x) => `<tr><td>${esc(x.nama)}<br>${nf(x.jumlah)} ${x.satuan} × ${rp(x.harga)}</td><td class="r">${rp(x.harga * x.jumlah)}</td></tr>`).join("")}${o.potongan ? `<tr><td>Potongan</td><td class="r">-${rp(o.potongan)}</td></tr>` : ""}</table><hr><table><tr class="tot"><td>Total</td><td class="r">${rp(total(o))}</td></tr><tr><td>Dibayar</td><td class="r">${rp(paid(o))}</td></tr><tr><td>Kurang</td><td class="r">${rp(left(o))}</td></tr></table><hr><p>Perkiraan selesai: ${longDate(o.selesai)}</p>${o.catatan ? `<p>Catatan: ${esc(o.catatan)}</p>` : ""}<p class="c">${esc(D.usaha.pesan)}</p>`;

const STARTER = () => [["Cuci kering setrika", 7000, "kg", 2], ["Cuci kering lipat", 5000, "kg", 2], ["Setrika saja", 5000, "kg", 2], ["Ekspres satu hari", 12000, "kg", 1], ["Bedcover", 30000, "pcs", 3], ["Sepatu", 30000, "pcs", 3]].map(([nama, harga, satuan, hari]) => ({ id: uid(), nama, harga, satuan, hari }));

jalankan({
  id: "laundry", nama: "Kasir Laundry", gambar: "busa", kalimat: "Catat order, pantau cucian, dan kirim nota lewat WhatsApp.",
  tabs: [["order", "Order", "shirt"], ["layanan", "Layanan", "tag"], ["laporan", "Laporan", "chart-column"]],
  ui: { lihat: "aktif", cari: "" },
  skema: {
    usaha: { nama: "t40", hp: "t20", alamat: "t120", pesan: "t160" },
    layanan: [{ id: "id", nama: "t40", harga: "n", satuan: ["kg", "pcs", "m²", "pasang"], hari: "n" }],
    order: [{ id: "id", no: "n", nama: "t40", hp: "t20", tgl: "d", selesai: "d", item: [{ layanan: "ref", nama: "t40", harga: "n", satuan: ["kg", "pcs", "m²", "pasang"], jumlah: "f" }], potongan: "n", catatan: "t160", status: ["antre", "cuci", "siap", "ambil"], bayar: [{ tgl: "d", jumlah: "n" }] }],
    keluar: KELUAR.skema,
  },
  awal: () => field.text("nama", "Nama laundry", "", { ph: "Laundry Melati", max: 40 }),
  mulai(f) { D.usaha.nama = text(f.nama, 40); D.usaha.pesan = "Terima kasih. Cucian mohon dicek saat diambil."; D.layanan = STARTER(); },
  siap: "Siap. Sesuaikan harga di menu Layanan",
  contoh() {
    const layanan = STARTER(), names = [["Rani", 4.5, 0, "siap", 2], ["Pak Dedi", 6, 0, "cuci", 1], ["Sinta", 3, 1, "antre", 0], ["Bu Wati", 1, 4, "antre", 0], ["Yoga", 2, 5, "siap", 3], ["Mila", 5, 0, "ambil", 4], ["Andra", 3.5, 3, "ambil", 5], ["Bu Lia", 7, 0, "ambil", 6], ["Fajar", 4, 1, "ambil", 1]];
    return {
      usaha: { nama: "Laundry Melati", hp: "081200000000", alamat: "Jl. Contoh No. 5", pesan: "Terima kasih. Cucian mohon dicek saat diambil." }, layanan,
      order: names.map(([nama, jumlah, s, status, ago], i) => { const l = layanan[s], harga = l.harga; return { id: uid() + i, no: 128 - i, nama, hp: "", tgl: daysAgo(ago), selesai: plusDays(daysAgo(ago), l.hari), item: [{ layanan: l.id, nama: l.nama, harga, satuan: l.satuan, jumlah }], potongan: 0, catatan: i === 1 ? "Kemeja putih dipisah" : "", status, bayar: status === "ambil" || i === 0 ? [{ tgl: daysAgo(ago), jumlah: harga * jumlah }] : [] }; }),
      keluar: [{ id: uid(), tgl: daysAgo(1), nama: "Deterjen dan pewangi", jumlah: 85000 }, { id: uid(), tgl: daysAgo(3), nama: "Plastik kemasan", jumlah: 40000 }],
    };
  },
  layar: {
    order() {
      const active = D.order.filter((o) => o.status !== "ambil"), count = (s) => D.order.filter((o) => o.status === s).length;
      const list = (U.lihat === "aktif" ? active : U.lihat === "utang" ? D.order.filter(left) : D.order.filter((o) => o.status === U.lihat)).slice().sort((a, b) => b.no - a.no).slice(0, 80);
      const today = sum(D.order.flatMap((o) => o.bayar).filter((x) => x.tgl === dayKey()), (x) => x.jumlah);
      return head(esc(D.usaha.nama || "Kasir Laundry"), add("order", "Order")) +
        hero("Masuk hari ini", rp(today), `<span>${active.length} cucian di tempatmu</span><span class="pill">${count("siap")} siap diambil</span>`) +
        seg("lihat", [["aktif", "Belum diambil"], ["antre", `Antre ${count("antre")}`], ["cuci", `Dicuci ${count("cuci")}`], ["siap", `Siap ${count("siap")}`], ["utang", "Belum lunas"], ["ambil", "Selesai"]]) +
        (list.length ? rows(list.map((o) => row("detail", o.id, initial(o.nama), esc(o.nama) + ` <span class="mute">#${o.no}</span>`, `${isi(o)}<br>${late(o) ? `<span class="bad">Lewat target ${niceDate(o.selesai)}</span>` : o.status === "ambil" ? niceDate(o.tgl) : `Target ${nearDate(o.selesai)}`}`, `${rp(total(o))}${left(o) ? tag("Belum lunas", "bad") : ""}${statusTag(o)}`))) : emptyBox("ember", "Belum ada order di sini", "Order baru akan muncul di daftar ini.", add("order", "Catat order")));
    },
    layanan: () => head("Layanan", add("layanan", "Tambah")) + (D.layanan.length ? rows(D.layanan.map((x) => row("layanan", x.id, chip(/sepatu/i.test(x.nama) ? "sepatu" : /bed|selimut/i.test(x.nama) ? "kasur" : "kaus"), esc(x.nama), `${x.hari ? `Selesai ${x.hari} hari` : "Selesai hari itu"}`, `${rp(x.harga)}<span class="mute">per ${x.satuan}</span>`))) : emptyBox("kaus", "Belum ada layanan", "Tambahkan layanan dan harganya dulu.", add("layanan", "Tambah layanan"))) + `<p class="mute">Mengubah harga di sini tidak mengubah nota yang sudah dibuat.</p>`,
    laporan() {
      const pays = D.order.flatMap((o) => o.bayar.map((b) => ({ ...b, o }))).filter((b) => b.tgl.startsWith(month)), masuk = sum(pays, (b) => b.jumlah), out = KELUAR.total(month), orders = D.order.filter((o) => o.tgl.startsWith(month)), debt = D.order.filter(left);
      const by = {}; orders.forEach((o) => o.item.forEach((x) => { by[x.nama] = (by[x.nama] || 0) + x.harga * x.jumlah; }));
      return head("Laporan", add("keluar", "Keluar")) + monthNav() + hero("Sisa bersih", rp(masuk - out), `<span>Masuk ${rp(masuk)}</span><span>Keluar ${rp(out)}</span>`) + duo(["Order", orders.length], ["Total kiloan", nf(sum(orders.flatMap((o) => o.item).filter((x) => x.satuan === "kg"), (x) => x.jumlah), 1) + " kg"]) +
        (month === nowMonth() ? `<div class="card"><div class="h">Masuk 7 hari<span>ribu rupiah</span></div>${week((k) => sum(D.order.flatMap((o) => o.bayar).filter((b) => b.tgl === k), (b) => b.jumlah))}</div>` : "") +
        (debt.length ? `<div><div class="h">Belum lunas<span>${rp(sum(debt, left))}</span></div>${rows(debt.map((o) => row("detail", o.id, initial(o.nama), esc(o.nama), `#${o.no} · ${niceDate(o.tgl)}`, rp(left(o)))))}</div>` : "") +
        (Object.keys(by).length ? `<div><div class="h">Layanan terlaris</div><div class="card rows">${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, v]) => info(esc(n), rp(v))).join("")}</div></div>` : "") + KELUAR.daftar(month);
    },
  },
  panel: {
    order(id) {
      const o = byId(D.order, id) || { item: [], tgl: dayKey() }, extra = o.item.filter((x) => !byId(D.layanan, x.layanan));
      if (!D.layanan.length) return `<h3>Order baru</h3><p>Tambahkan layanan dan harganya dulu.</p>${open_("layanan", "", "Tambah layanan", "btn p w")}`;
      return `<h3>${o.id ? "Ubah order" : "Order baru"}</h3>` + form("order", field.hidden("id", o.id || "") + field.text("nama", "Nama pelanggan", o.nama, { req: 1, max: 40, list: "nama", options: [...new Set(D.order.map((x) => x.nama))].slice(0, 200) }) + field.tel("hp", "Nomor WhatsApp", o.hp, { small: "Boleh dikosongkan. Pelanggan lama terisi sendiri." }) +
        `<div><div class="h">Layanan<span>isi jumlahnya</span></div><div class="stack8">${D.layanan.map((s) => { const x = o.item.find((y) => y.layanan === s.id); return `<label class="svc"><span>${esc(s.nama)}<small>${rp(x ? x.harga : s.harga)} per ${s.satuan}</small></span><input name="q_${s.id}" inputmode="decimal" data-live="tot" placeholder="0 ${s.satuan}" value="${x ? nf(x.jumlah) : ""}"></label>`; }).join("")}</div>${extra.length ? `<p class="mute">Layanan lama tetap ikut: ${extra.map((x) => esc(x.nama)).join(", ")}.</p>` : ""}</div>` +
        field.two(field.date("selesai", "Target selesai", o.selesai, { small: "Kosong berarti ikut layanan." }), field.money("potongan", "Potongan", o.potongan, { ph: "0", live: "tot" })) + field.text("catatan", "Catatan", o.catatan, { max: 160, ph: "Pewangi, noda, pakaian putih" }) +
        (o.id ? "" : field.radio("lunas", "Pembayaran", [["0", "Bayar nanti"], ["1", "Lunas sekarang"]], "0")) + `<div class="live" id="tot">${LIVE.tot("", { id: o.id || "", potongan: String(o.potongan || ""), ...Object.fromEntries(o.item.map((x) => ["q_" + x.layanan, nf(x.jumlah)])) })}</div>`, o.id ? "Simpan" : "Simpan order");
    },
    detail(id) {
      const o = byId(D.order, id); if (!o) return "";
      const n = NEXT[o.status];
      return `<h3>${esc(o.nama)}</h3><p>${statusTag(o)} <span class="mute">Nota #${o.no}, ${nearDate(o.tgl)}</span></p>${n ? act("status", id + "|" + n[0], I("check") + n[1], "btn p w") : ""}
        <div class="card rows sheetrows">${o.item.map((x) => info(`${esc(x.nama)}<br>${nf(x.jumlah)} ${x.satuan} × ${rp(x.harga)}`, rp(x.harga * x.jumlah))).join("")}${o.potongan ? info("Potongan", "-" + rp(o.potongan)) : ""}${info("Total", rp(total(o)))}${paid(o) ? info("Dibayar", rp(paid(o))) : ""}${left(o) ? info("Kurang", rp(left(o))) : info("Pembayaran", "Lunas")}${info("Target selesai", longDate(o.selesai))}${o.catatan ? info("Catatan", esc(o.catatan)) : ""}</div>
        ${left(o) ? form("bayar", field.hidden("id", id) + field.money("jumlah", "Terima pembayaran", left(o), { req: 1 }), "Catat pembayaran") : ""}
        <div class="acts">${wa(o.hp, nota(o), o.hp ? "Kirim nota ke WhatsApp" : "Kirim nota, pilih kontak")}</div><div class="acts two">${act("cetak", id, I("printer") + "Cetak struk")}${act("salin", id, I("copy") + "Salin nota")}${open_("order", id, I("pencil") + "Ubah")}${o.status !== "antre" ? act("mundur", id, I("chevron-left") + "Status lalu") : ""}</div>${del("hapus", id, "Hapus order")}`;
    },
    layanan(id) { const x = byId(D.layanan, id) || { hari: 2 }; return `<h3>${x.id ? "Ubah" : "Tambah"} layanan</h3>` + form("layanan", field.hidden("id", x.id || "") + field.text("nama", "Nama layanan", x.nama, { req: 1, max: 40 }) + field.money("harga", "Harga", x.harga, { req: 1, ph: "7rb" }) + field.two(field.pick("satuan", "Dihitung per", [["kg", "Kilogram"], ["pcs", "Potong"], ["m²", "Meter persegi"], ["pasang", "Pasang"]], x.satuan), field.num("hari", "Lama (hari)", x.hari, { zero: 1 })), "Simpan", x.id ? del("layanan_hapus", x.id) : ""); },
    ...KELUAR.panel,
  },
  aksi: {
    ...KELUAR.aksi,
    order(f) {
      const old = byId(D.order, f.id), got = picks(f), item = [...got.map(([s, jumlah]) => { const was = old?.item.find((x) => x.layanan === s.id); return { layanan: s.id, nama: was?.nama || s.nama, harga: was ? was.harga : s.harga, satuan: was?.satuan || s.satuan, jumlah }; }), ...(old ? old.item.filter((x) => !byId(D.layanan, x.layanan)) : [])];
      if (!item.length) return { toast: "Isi jumlah di salah satu layanan", keep: true };
      const tgl = old?.tgl || dayKey(), same = D.order.find((o) => o.nama.toLowerCase() === text(f.nama, 40).toLowerCase() && o.hp);
      const o = { id: old?.id || uid(), no: old?.no || Math.max(0, ...D.order.map((x) => x.no)) + 1, nama: text(f.nama, 40), hp: text(f.hp, 20) || (old ? "" : same?.hp || ""), tgl, selesai: f.selesai || plusDays(tgl, Math.max(0, ...got.map(([s]) => s.hari))), item, potongan: Math.min(money(f.potongan), sum(item, (x) => x.harga * x.jumlah)), catatan: text(f.catatan, 160), status: old?.status || "antre", bayar: old?.bayar || [] };
      if (f.lunas === "1" && total(o)) o.bayar = [{ tgl: dayKey(), jumlah: total(o) }];
      put(D.order, o); return { sheet: "detail", value: o.id, toast: old ? "Order diperbarui" : `Order #${o.no} dicatat` };
    },
    status(v) { const [id, s] = v.split("|"); byId(D.order, id).status = s; return { toast: "Status diperbarui", undo: true, stay: s === "siap" }; },
    mundur(id) { const o = byId(D.order, id), i = STATUS.findIndex((s) => s[0] === o.status); o.status = STATUS[Math.max(0, i - 1)][0]; return { stay: true }; },
    bayar(f) { const o = byId(D.order, f.id), jumlah = Math.min(money(f.jumlah), left(o)); if (!jumlah) return unread("50rb"); o.bayar.push({ tgl: dayKey(), jumlah }); return { toast: "Pembayaran dicatat", undo: true, stay: true }; },
    hapus(id) { drop(D.order, id); return { toast: "Order dihapus", undo: true }; },
    cetak: (id) => printHtml(struk(byId(D.order, id)), "nota"),
    salin: (id) => ({ copy: nota(byId(D.order, id)), toast: "Nota disalin" }),
    layanan(f) { const harga = money(f.harga); if (!harga) return unread("7rb"); const x = { id: f.id || uid(), nama: text(f.nama, 40), harga, satuan: f.satuan, hari: whole(num(f.hari)) }; if (byId(D.layanan, x.id)) put(D.layanan, x); else D.layanan.push(x); return { toast: "Layanan disimpan" }; },
    layanan_hapus(id) { drop(D.layanan, id); return { toast: "Layanan dihapus", undo: true }; },
    usaha(f) { D.usaha = { nama: text(f.nama, 40), hp: text(f.hp, 20), alamat: text(f.alamat, 120), pesan: text(f.pesan, 160) }; return { toast: "Data laundry disimpan" }; },
  },
  langsung: { tot: (_, f) => { const old = byId(D.order, f.id), s = sum(picks(f), ([x, q]) => (old?.item.find((y) => y.layanan === x.id)?.harga ?? x.harga) * q) + sum((old?.item || []).filter((x) => !byId(D.layanan, x.layanan)), (x) => x.harga * x.jumlah); return `Total <b class="mid">${rp(Math.max(0, s - money(f.potongan)))}</b>`; } },
  atur: () => form("usaha", field.text("nama", "Nama laundry", D.usaha.nama, { max: 40 }) + field.tel("hp", "Nomor WhatsApp laundry", D.usaha.hp) + field.text("alamat", "Alamat di nota", D.usaha.alamat, { max: 120 }) + field.text("pesan", "Pesan di bawah nota", D.usaha.pesan, { max: 160 })),
  excel: () => csv("laundry", [["Nota", "Tanggal", "Pelanggan", "WhatsApp", "Isi", "Total", "Dibayar", "Kurang", "Status"], ...D.order.map((o) => [o.no, o.tgl, o.nama, o.hp, o.item.map((x) => `${x.nama} ${nf(x.jumlah)} ${x.satuan}`).join(", "), total(o), paid(o), left(o), STATUS.find((s) => s[0] === o.status)[1]]), [], ["Pengeluaran"], ...D.keluar.map((x) => ["", x.tgl, x.nama, "", "", x.jumlah])]),
});
