// Absensi & Gaji: hadir harian, lembur, kasbon, dan slip gaji bulanan.
const S = [["hadir", "Hadir"], ["setengah", "Setengah hari"], ["izin", "Izin"], ["sakit", "Sakit"], ["alfa", "Tanpa kabar"], ["libur", "Libur"]];
const TIPE = [["bulanan", "Bulanan"], ["harian", "Harian"], ["jam", "Per jam"]], PER = { bulanan: "bulan", harian: "hari", jam: "jam" };
const mark = (tgl, id) => D.hadir[tgl]?.[id];
const day = () => U.tgl || dayKey();
const active = () => D.orang.filter((o) => o.aktif);
function hitung(o, m) {
  const marks = Object.entries(D.hadir).filter(([k]) => k.startsWith(m)).map(([, v]) => v[o.id]).filter(Boolean), n = (s) => marks.filter((x) => x.s === s).length;
  const masuk = n("hadir") + n("setengah") / 2, jam = sum(marks, (x) => x.jam), lembur = sum(marks, (x) => x.lembur);
  const pokok = o.tipe === "bulanan" ? o.gaji : Math.round(o.gaji * (o.tipe === "harian" ? masuk : jam)), absen = o.tipe === "bulanan" ? n("alfa") * o.potong : 0;
  const lain = D.tambah.filter((x) => x.orang === o.id && x.bulan === m), kasbon = D.kasbon.filter((x) => x.orang === o.id && x.bulan === m);
  const plus = [["Gaji pokok", pokok, o.tipe === "bulanan" ? "" : o.tipe === "harian" ? `${nf(masuk)} hari × ${rp(o.gaji)}` : `${nf(jam)} jam × ${rp(o.gaji)}`], ["Uang makan dan transport", Math.round(o.tunjangan * masuk), `${nf(masuk)} hari`], ["Lembur", Math.round(lembur * o.lembur), `${nf(lembur)} jam`], ...lain.filter((x) => x.jenis === "tambah").map((x) => [x.nama, x.jumlah, ""])].filter((x) => x[1]);
  const minus = [["Potongan tanpa kabar", absen, `${n("alfa")} hari`], ...lain.filter((x) => x.jenis === "potong").map((x) => [x.nama, x.jumlah, ""]), ...kasbon.map((x) => ["Kasbon " + niceDate(x.tgl), x.jumlah, x.catatan])].filter((x) => x[1]);
  return { n, masuk, jam, lembur, plus, minus, terima: sum(plus, (x) => x[1]) - sum(minus, (x) => x[1]), lain, kasbon };
}
const sudah = (o, m) => D.dibayar.find((x) => x.orang === o.id && x.bulan === m);
const slip = (o, m) => { const h = hitung(o, m); return `<div class="top"><div><b style="font-size:14pt">${esc(D.usaha.nama)}</b><br>${esc(D.usaha.alamat)}</div><div class="r"><h1>Slip Gaji</h1>${monthName(m)}</div></div><p><b>${esc(o.nama)}</b><br>${esc(o.jabatan)}</p><p>Hadir ${h.n("hadir")}, setengah hari ${h.n("setengah")}, izin ${h.n("izin")}, sakit ${h.n("sakit")}, tanpa kabar ${h.n("alfa")}</p><br><table>${h.plus.map(([a, b, c]) => `<tr><td>${esc(a)}${c ? `<br><small>${esc(c)}</small>` : ""}</td><td class="r">${rp(b)}</td></tr>`).join("")}${h.minus.map(([a, b, c]) => `<tr><td>${esc(a)}${c ? `<br><small>${esc(c)}</small>` : ""}</td><td class="r">-${rp(b)}</td></tr>`).join("")}<tr class="tot"><td>Diterima</td><td class="r">${rp(h.terima)}</td></tr></table><div class="top" style="margin-top:36pt"><p class="c">Penerima<br><br><br><br>${esc(o.nama)}</p><p class="c">Pemberi<br><br><br><br>${esc(D.usaha.pemilik || "....................")}</p></div>`; };
const pesan = (o, m) => { const h = hitung(o, m); return `*Slip gaji ${monthName(m)}*\n${D.usaha.nama}\n\nNama: ${o.nama}\nHadir: ${nf(h.masuk)} hari\n\n${h.plus.map(([a, b, c]) => `${a}${c ? ` (${c})` : ""}: ${rp(b)}`).join("\n")}${h.minus.length ? "\n\nPotongan\n" + h.minus.map(([a, b]) => `${a}: ${rp(b)}`).join("\n") : ""}\n\n*Diterima: ${rp(h.terima)}*`; };

jalankan({
  id: "gaji", nama: "Absensi & Gaji", gambar: "papan", kalimat: "Absen tiap hari, akhir bulan slip gajinya sudah jadi.",
  tabs: [["absen", "Absen", "list-checks"], ["gaji", "Gaji", "banknote"], ["kasbon", "Kasbon", "hand-coins"], ["orang", "Karyawan", "users"]],
  ui: { tgl: "" },
  skema: {
    usaha: { nama: "t40", alamat: "t120", pemilik: "t40" },
    orang: [{ id: "id", nama: "t40", jabatan: "t40", hp: "t20", tipe: ["bulanan", "harian", "jam"], gaji: "n", tunjangan: "n", lembur: "n", potong: "n", jamHari: "f", aktif: "b" }],
    hadir: { "*": { "*": { s: S.map((x) => x[0]), jam: "f", lembur: "f" } } },
    kasbon: [{ id: "id", orang: "ref", tgl: "d", bulan: "m", jumlah: "n", catatan: "t60" }],
    tambah: [{ id: "id", orang: "ref", bulan: "m", nama: "t60", jumlah: "n", jenis: ["tambah", "potong"] }],
    dibayar: [{ id: "id", orang: "ref", bulan: "m", tgl: "d", jumlah: "n" }],
  },
  awal: () => field.text("nama", "Nama usaha", "", { ph: "Toko Berkah", max: 40 }),
  mulai(f) { D.usaha.nama = text(f.nama, 40); },
  siap: "Siap. Tambahkan karyawan dulu",
  contoh() {
    const orang = [["Ani", "Kasir", "bulanan", 2200000, 15000, 15000, 80000, 0], ["Deni", "Pramuniaga", "harian", 90000, 15000, 15000, 0, 0], ["Wawan", "Kurir", "harian", 100000, 10000, 15000, 0, 0], ["Lisa", "Paruh waktu", "jam", 14000, 0, 0, 0, 5]].map(([nama, jabatan, tipe, gaji, tunjangan, lembur, potong, jamHari], i) => ({ id: "o" + i, nama, jabatan, hp: "", tipe, gaji, tunjangan, lembur, potong, jamHari, aktif: true })), hadir = {};
    for (let d = 1, t = new Date().getDate(); d <= t; d++) { const k = nowMonth() + "-" + String(d).padStart(2, "0"); if (toDate(k).getDay() === 0) continue; hadir[k] = {}; orang.forEach((o, i) => { if (d === t && i > 1) return; const s = (d + i * 5) % 17 === 0 ? "sakit" : (d + i * 3) % 19 === 0 ? "alfa" : "hadir"; hadir[k][o.id] = { s, jam: s === "hadir" ? o.jamHari : 0, lembur: s === "hadir" && (d + i) % 6 === 0 && i < 3 ? 2 : 0 }; }); }
    return { usaha: { nama: "Toko Berkah", alamat: "Jl. Contoh No. 7", pemilik: "Bu Rina" }, orang, hadir, kasbon: [{ id: "k1", orang: "o1", tgl: nowMonth() + "-01", bulan: nowMonth(), jumlah: 200000, catatan: "Keperluan keluarga" }], tambah: [], dibayar: [] };
  },
  layar: {
    absen() {
      const k = day(), list = active(), m = D.hadir[k] || {}, count = (s) => list.filter((o) => m[o.id]?.s === s).length, blank = list.filter((o) => !m[o.id]);
      return head(esc(D.usaha.nama || "Absensi")) + (list.length ? `<div class="month"><button type="button" data-a="hari" data-v="-1" aria-label="Hari sebelumnya">${I("chevron-left")}</button><b>${dayName(k, "long")}, ${nearDate(k)}</b><button type="button" data-a="hari" data-v="1" aria-label="Hari berikutnya" ${k >= dayKey() ? "disabled" : ""}>${I("chevron-right")}</button></div>` +
        hero("Masuk kerja", `${count("hadir") + count("setengah")} <small style="font-size:20px">dari ${list.length}</small>`, blank.length ? `<span>${blank.length} belum diabsen</span>${act("semua", "", "Sisanya hadir", "btn s")}` : `<span>Semua sudah diabsen</span>`) +
        `<div class="card rows">${list.map((o) => { const x = m[o.id]; return `<div class="line">${initial(o.nama)}<button type="button" class="g" data-s="absen" data-v="${o.id}"><b>${esc(o.nama)}</b><br><span class="mute">${x ? S.find((s) => s[0] === x.s)[1] + (x.jam ? `, ${nf(x.jam)} jam` : "") + (x.lembur ? `, lembur ${nf(x.lembur)} jam` : "") : "Belum diabsen"}</span></button><button type="button" class="tick big ${x?.s === "hadir" ? "on" : ""}" data-a="cepat" data-v="${o.id}" aria-label="Tandai ${esc(o.nama)} hadir" aria-pressed="${x?.s === "hadir"}">${I("check")}</button></div>`; }).join("")}</div><p class="mute">Ketuk centang untuk hadir, ketuk namanya untuk izin, sakit, atau lembur.</p>` : emptyBox("papan", "Belum ada karyawan", "Tambahkan karyawan dan cara digajinya.", add("orang", "Tambah karyawan")));
    },
    gaji() {
      const list = D.orang.filter((o) => o.aktif || hitung(o, month).masuk || sudah(o, month)), all = list.map((o) => [o, hitung(o, month)]), unpaid = all.filter(([o]) => !sudah(o, month));
      return head("Gaji") + monthNav() + hero("Total gaji", rp(sum(all, ([, h]) => h.terima)), `<span>${list.length} karyawan</span>${unpaid.length ? `<span class="pill">${unpaid.length} belum dibayar</span>` : `<span class="pill">Semua dibayar</span>`}`) + (month === nowMonth() ? `<p class="mute">Bulan ini masih berjalan, angkanya berubah mengikuti absen.</p>` : "") +
        rows(all.map(([o, h]) => row("slip", o.id, initial(o.nama), esc(o.nama), `${nf(h.masuk)} hari masuk${h.lembur ? `, lembur ${nf(h.lembur)} jam` : ""}`, rp(h.terima) + tag(sudah(o, month) ? "Dibayar" : "Belum", sudah(o, month) ? "ok" : "")))) + `<p class="note">Hitungan ini belum memasukkan PPh 21 dan BPJS. Kalau wajib untuk usahamu, tambahkan sebagai potongan sendiri.</p>`;
    },
    kasbon() {
      const list = D.kasbon.filter((x) => x.bulan === month).sort(byDate());
      return head("Kasbon", D.orang.length ? add("kasbon", "Kasbon") : "") + monthNav(true) + hero("Dipotong dari gaji bulan ini", rp(sum(list, (x) => x.jumlah)), `<span>${list.length} catatan</span>`) + (list.length ? rows(list.map((x) => row("kasbon", x.id, initial(byId(D.orang, x.orang)?.nama || "?"), esc(byId(D.orang, x.orang)?.nama || "Karyawan lama"), `${niceDate(x.tgl)}${x.catatan ? `, ${esc(x.catatan)}` : ""}`, rp(x.jumlah)))) : emptyBox("koin", "Tidak ada kasbon", "Kasbon yang dicatat akan otomatis memotong gaji."));
    },
    orang: () => head("Karyawan", add("orang", "Tambah")) + (D.orang.length ? rows(D.orang.map((o) => row("orang", o.id, initial(o.nama), esc(o.nama), esc(o.jabatan) || TIPE.find((t) => t[0] === o.tipe)[1], `${rp(o.gaji)}<span class="mute">per ${PER[o.tipe]}</span>${o.aktif ? "" : tag("Tidak aktif")}`))) : emptyBox("papan", "Belum ada karyawan", "Tambahkan karyawan dan cara digajinya.", add("orang", "Tambah karyawan"))),
  },
  panel: {
    absen(id) { const o = byId(D.orang, id), x = mark(day(), id) || { s: "hadir", jam: o.jamHari, lembur: 0 }; return `<h3>${esc(o.nama)}, ${nearDate(day())}</h3>` + form("absen", field.hidden("id", id) + field.radio("s", "Kehadiran", S, x.s) + (o.tipe === "jam" ? field.num("jam", "Lama kerja (jam)", x.jam || o.jamHari) : "") + field.num("lembur", "Lembur (jam)", x.lembur, { ph: "0" }), "Simpan", mark(day(), id) ? act("absen_hapus", id, "Kosongkan absen", "btn w") : ""); },
    slip(id) {
      const o = byId(D.orang, id), h = hitung(o, month), p = sudah(o, month);
      return `<h3>${esc(o.nama)}</h3><p class="mute">${monthName(month)}. Hadir ${h.n("hadir")}, setengah hari ${h.n("setengah")}, izin ${h.n("izin")}, sakit ${h.n("sakit")}, tanpa kabar ${h.n("alfa")}.</p><div class="card rows">${h.plus.map(([a, b, c]) => info(esc(a) + (c ? `<br>${esc(c)}` : ""), rp(b))).join("")}${h.minus.map(([a, b, c]) => info(esc(a) + (c ? `<br>${esc(c)}` : ""), "-" + rp(b))).join("")}${info("<b>Diterima</b>", rp(h.terima))}</div>
        ${p ? `<p class="live">Dibayar ${longDate(p.tgl)}, ${rp(p.jumlah)}.${p.jumlah !== h.terima ? " Hitungan sekarang berbeda dari yang dibayar." : ""}</p>${act("batalbayar", id, "Batalkan tanda dibayar", "btn w")}` : h.terima > 0 ? act("dibayar", id, I("check") + "Tandai sudah dibayar", "btn p w") : ""}${wa(o.hp, pesan(o, month), "Kirim slip", "btn wa w")}<div class="acts two">${act("cetak", id, I("printer") + "Cetak slip")}${open_("tambah", id, I("plus") + "Bonus, potongan")}</div>${h.lain.length ? `<div class="card rows">${h.lain.map((x) => `<div class="line"><span class="g"><b>${esc(x.nama)}</b><br><span class="mute">${x.jenis === "tambah" ? "Tambahan" : "Potongan"} ${rp(x.jumlah)}</span></span>${act("tambah_hapus", x.id, I("trash-2"), "sq")}</div>`).join("")}</div>` : ""}`;
    },
    tambah(id) { return `<h3>Bonus atau potongan</h3><p class="mute">${esc(byId(D.orang, id).nama)}, ${monthName(month)}</p>` + form("tambah", field.hidden("orang", id) + field.radio("jenis", "Jenis", [["tambah", "Tambahan"], ["potong", "Potongan"]], "tambah") + field.text("nama", "Keterangan", "", { req: 1, max: 60, ph: "Bonus, THR, BPJS" }) + field.money("jumlah", "Jumlah", 0, { req: 1, ph: "100rb" })); },
    kasbon(id) { const x = byId(D.kasbon, id) || { tgl: dayKey(), bulan: month }; return `<h3>${x.id ? "Ubah" : "Catat"} kasbon</h3>` + form("kasbon", field.hidden("id", x.id || "") + field.pick("orang", "Karyawan", D.orang.filter((o) => o.aktif || o.id === x.orang).map((o) => [o.id, o.nama]), x.orang) + field.two(field.money("jumlah", "Jumlah", x.jumlah, { req: 1, ph: "200rb" }), field.date("tgl", "Tanggal", x.tgl, { req: 1 })) + field.pick("bulan", "Dipotong dari gaji", [...new Set([x.bulan, 0, 1, 2, 3].map((n) => (typeof n === "string" ? n : moveMonth(nowMonth(), n))))].sort().map((m) => [m, monthName(m)]), x.bulan) + field.text("catatan", "Catatan", x.catatan, { max: 60 }), "Simpan", x.id ? del("kasbon_hapus", id) : ""); },
    orang(id) { const o = byId(D.orang, id) || { tipe: "bulanan", aktif: true, jamHari: 8 }; return `<h3>${o.id ? "Ubah" : "Tambah"} karyawan</h3>` + form("orang", field.hidden("id", o.id || "") + field.two(field.text("nama", "Nama", o.nama, { req: 1, max: 40 }), field.text("jabatan", "Bagian", o.jabatan, { max: 40 })) + field.tel("hp", "Nomor WhatsApp", o.hp) + field.radio("tipe", "Digaji", TIPE, o.tipe) + field.two(field.money("gaji", "Besar gaji", o.gaji, { req: 1, ph: "90rb", small: "Per bulan, hari, atau jam" }), field.money("tunjangan", "Uang makan, transport", o.tunjangan, { ph: "0", small: "Per hari masuk" })) + field.two(field.money("lembur", "Lembur per jam", o.lembur, { ph: "0" }), field.money("potong", "Potongan per hari", o.potong, { ph: "0", small: "Tanpa kabar, untuk gaji bulanan" })) + field.num("jamHari", "Jam kerja sehari", o.jamHari, { small: "Dipakai untuk gaji per jam" }) + field.check("aktif", "Masih bekerja di sini", o.aktif), "Simpan", o.id && !Object.values(D.hadir).some((d) => d[id]) ? del("orang_hapus", id) : ""); },
  },
  aksi: {
    hari(v) { const k = plusDays(day(), Number(v)); U.tgl = k >= dayKey() ? "" : k; return {}; },
    cepat(id) { const o = byId(D.orang, id), k = day(), d = (D.hadir[k] ||= {}); if (d[id]?.s === "hadir") delete d[id]; else d[id] = { s: "hadir", jam: o.tipe === "jam" ? o.jamHari : 0, lembur: 0 }; return { stay: true }; },
    semua() { const d = (D.hadir[day()] ||= {}); active().forEach((o) => { d[o.id] ||= { s: "hadir", jam: o.tipe === "jam" ? o.jamHari : 0, lembur: 0 }; }); return { toast: "Sisanya ditandai hadir", undo: true }; },
    absen(f) { const work = f.s === "hadir" || f.s === "setengah"; (D.hadir[day()] ||= {})[f.id] = { s: f.s, jam: work ? Math.min(24, num(f.jam)) : 0, lembur: work ? Math.min(24, num(f.lembur)) : 0 }; return { toast: "Absen disimpan" }; },
    absen_hapus(id) { delete D.hadir[day()][id]; return { toast: "Absen dikosongkan", undo: true }; },
    dibayar(id) { D.dibayar.push({ id: uid(), orang: id, bulan: month, tgl: dayKey(), jumlah: hitung(byId(D.orang, id), month).terima }); return { toast: "Ditandai sudah dibayar", undo: true, stay: true }; },
    batalbayar(id) { D.dibayar = D.dibayar.filter((x) => !(x.orang === id && x.bulan === month)); return { stay: true }; },
    cetak: (id) => printHtml(slip(byId(D.orang, id), month)),
    tambah(f) { const jumlah = money(f.jumlah); if (!jumlah) return unread("100rb"); D.tambah.push({ id: uid(), orang: f.orang, bulan: month, nama: text(f.nama, 60), jumlah, jenis: f.jenis }); return { sheet: "slip", value: f.orang }; },
    tambah_hapus(id) { drop(D.tambah, id); return { stay: true, toast: "Dihapus", undo: true }; },
    kasbon(f) { const jumlah = money(f.jumlah); if (!jumlah) return unread("200rb"); put(D.kasbon, { id: f.id || uid(), orang: f.orang, tgl: f.tgl, bulan: f.bulan, jumlah, catatan: text(f.catatan, 60) }); return { toast: `Kasbon dicatat, memotong gaji ${monthName(f.bulan)}` }; },
    kasbon_hapus(id) { drop(D.kasbon, id); return { toast: "Kasbon dihapus", undo: true }; },
    orang(f) { const gaji = money(f.gaji); if (!gaji) return unread("90rb"); const x = { id: f.id || uid(), nama: text(f.nama, 40), jabatan: text(f.jabatan, 40), hp: text(f.hp, 20), tipe: f.tipe, gaji, tunjangan: money(f.tunjangan), lembur: money(f.lembur), potong: money(f.potong), jamHari: Math.min(24, num(f.jamHari)), aktif: !!f.aktif }; if (byId(D.orang, x.id)) put(D.orang, x); else D.orang.push(x); return { toast: "Karyawan disimpan" }; },
    orang_hapus(id) { drop(D.orang, id); D.kasbon = D.kasbon.filter((x) => x.orang !== id); D.tambah = D.tambah.filter((x) => x.orang !== id); return { toast: "Karyawan dihapus", undo: true }; },
    usaha(f) { D.usaha = { nama: text(f.nama, 40), alamat: text(f.alamat, 120), pemilik: text(f.pemilik, 40) }; return { toast: "Disimpan" }; },
  },
  atur: () => form("usaha", field.text("nama", "Nama usaha", D.usaha.nama, { max: 40 }) + field.text("alamat", "Alamat", D.usaha.alamat, { max: 120 }) + field.text("pemilik", "Nama pemberi gaji di slip", D.usaha.pemilik, { max: 40 })),
  excel: () => csv("absensi-gaji", [["Tanggal", "Karyawan", "Kehadiran", "Jam", "Lembur"], ...Object.entries(D.hadir).sort().flatMap(([k, d]) => Object.entries(d).map(([id, x]) => [k, byId(D.orang, id)?.nama || "", S.find((s) => s[0] === x.s)[1], x.jam, x.lembur])), [], ["Gaji " + monthName(month)], ["Karyawan", "Hari masuk", "Lembur", "Diterima"], ...D.orang.map((o) => { const h = hitung(o, month); return [o.nama, h.masuk, h.lembur, h.terima]; })]),
});
