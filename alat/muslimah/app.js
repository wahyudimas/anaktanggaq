// Jurnal Muslimah: catatan pribadi ibadah, syukur, dan doa. Sengaja tanpa teks ayat, hadis, atau hukum,
// supaya tidak ada isi keagamaan yang tayang tanpa diperiksa ustadz atau ustadzah.
const DAFTAR = [["subuh", "Subuh", 0], ["zuhur", "Zuhur", 0], ["asar", "Asar", 0], ["magrib", "Magrib", 0], ["isya", "Isya", 0], ["dhuha", "Dhuha", 0], ["malam", "Salat malam", 0], ["tilawah", "Membaca Al-Qur'an", 0], ["zikir", "Zikir pagi dan petang", 1], ["sedekah", "Sedekah", 1], ["ilmu", "Belajar atau kajian", 1]];
const WAJIB = ["subuh", "zuhur", "asar", "magrib", "isya"];
const day = () => U.tgl || dayKey(), rec = (k) => D.hari[k] || {}, edit = (k) => (D.hari[k] ||= { isi: {}, haid: false, syukur: "", rasa: "", puasa: "" });
const items = (haid) => D.daftar.filter((x) => x.aktif && (!haid || x.haid)), done = (k) => { const r = rec(k), l = items(r.haid); return [l.filter((x) => r.isi?.[x.id]).length, l.length]; };
const RASA = [["tenang", "Tenang"], ["senang", "Senang"], ["biasa", "Biasa"], ["lelah", "Lelah"], ["sedih", "Sedih"]];
const PUASA = [["", "Belum diisi", "none2"], ["ya", "Puasa", "on"], ["tidak", "Tidak puasa", "half"]];
const ramDay = (n) => plusDays(D.ramadan, n - 1), hutang = () => Math.max(0, D.hutang - D.bayar.length), missed = () => (D.ramadan ? Array.from({ length: D.panjang }, (_, i) => rec(ramDay(i + 1)).puasa).filter((x) => x === "tidak").length : 0);
const streak = () => { let n = 0, k = dayKey(); if (!done(k)[0]) k = plusDays(k, -1); while (done(k)[0] && n < 999) { n++; k = plusDays(k, -1); } return n; };

jalankan({
  id: "muslimah", nama: "Jurnal Muslimah", gambar: "bunga", kalimat: "Ruang pribadi untuk ibadah, doa, dan rasa syukurmu.",
  tabs: [["hari", "Hari ini", "heart"], ["doa", "Doa", "book-open"], ["puasa", "Puasa", "moon"], ["rekap", "Rekap", "chart-column"]],
  ui: { tgl: "", doa: "jalan" },
  skema: { nama: "t30", daftar: [{ id: "id", nama: "t40", aktif: "b", haid: "b" }], hari: { "*": { isi: { "*": "b" }, haid: "b", syukur: "t600", rasa: ["", ...RASA.map((x) => x[0])], puasa: ["", "ya", "tidak"] } }, doa: [{ id: "id", isi: "t300", untuk: "t40", tgl: "d", dijawab: "d", catatan: "t300" }], ramadan: "d", panjang: "n", hutang: "n", bayar: [{ id: "id", tgl: "d" }] },
  kosong: () => ({ daftar: DAFTAR.map(([id, nama, haid]) => ({ id, nama, aktif: !["dhuha", "malam", "ilmu"].includes(id), haid: !!haid })), ramadan: "2027-02-08", panjang: 30 }),
  awal: () => field.text("nama", "Nama panggilan", "", { ph: "Aisyah", max: 30, small: "Boleh dikosongkan." }),
  mulai(f) { D.nama = text(f.nama, 30); },
  contoh() {
    const hari = {}; for (let n = 13; n >= 0; n--) { const isi = {}; DAFTAR.forEach(([id], i) => { if ((n * 3 + i * 7) % 11 > (WAJIB.includes(id) ? 0 : 5)) isi[id] = n > 0 || i < 4; }); hari[daysAgo(n)] = { isi, haid: false, rasa: RASA[n % 5][0], syukur: n === 0 ? "Masih bisa sarapan bareng Ibu pagi ini." : n === 2 ? "Pekerjaan yang ditunda akhirnya selesai." : "", puasa: "" }; }
    return { nama: "Aisyah", daftar: DAFTAR.map(([id, nama, haid]) => ({ id, nama, aktif: true, haid: !!haid })), hari, doa: [{ id: "d1", isi: "Semoga Ibu selalu sehat.", untuk: "Ibu", tgl: daysAgo(9) }, { id: "d2", isi: "Semoga dimudahkan ujian minggu depan.", untuk: "Adik", tgl: daysAgo(4) }, { id: "d3", isi: "Semoga dapat pekerjaan yang baik.", untuk: "Diriku", tgl: daysAgo(40), dijawab: daysAgo(5), catatan: "Alhamdulillah diterima." }], ramadan: "2027-02-08", panjang: 30, hutang: 6, bayar: [{ id: "b1", tgl: daysAgo(8) }, { id: "b2", tgl: daysAgo(15) }] };
  },
  layar: {
    hari() {
      const k = day(), r = rec(k), [a, b] = done(k), list = items(r.haid);
      return head(D.nama ? `${k === dayKey() ? "Assalamu'alaikum" : dayName(k, "long")}, ${esc(D.nama)}` : "Hari ini") + `<div class="month"><button type="button" data-a="geser" data-v="-1" aria-label="Hari sebelumnya">${I("chevron-left")}</button><b>${dayName(k, "long")}, ${nearDate(k)}</b><button type="button" data-a="geser" data-v="1" aria-label="Hari berikutnya" ${k >= dayKey() ? "disabled" : ""}>${I("chevron-right")}</button></div>` +
        `<div class="hero"><span>${r.haid ? "Sedang haid, tetap bisa mengisi hari ini" : "Yang sudah ditandai"}</span><strong class="huge">${a} <small style="font-size:20px">dari ${b}</small></strong><div class="bar"><i style="width:${b ? (a / b) * 100 : 0}%"></i></div></div>` +
        `<div class="card rows">${list.map((x) => `<button type="button" class="line" data-a="tandai" data-v="${x.id}" aria-pressed="${!!r.isi?.[x.id]}"><span class="tick">${I("check")}</span><b class="g">${esc(x.nama)}</b></button>`).join("") || `<p class="mute" style="padding:14px 0">Belum ada yang dipilih. Atur daftarnya di Pengaturan.</p>`}</div>` +
        `<button type="button" class="card draf" data-s="syukur" data-v=""><b>Syukur hari ini</b><span class="${r.syukur ? "" : "mute"}">${r.syukur ? esc(r.syukur) : "Tulis satu hal kecil yang kamu syukuri"}</span>${r.rasa ? tag(RASA.find((x) => x[0] === r.rasa)[1], "p") : ""}</button><div class="acts two">${act("haid", "", r.haid ? "Selesai haid" : "Sedang haid", "btn")}${open_("daftar", "", I("pencil") + "Atur daftar")}</div>`;
    },
    doa() {
      const list = D.doa.filter((x) => (U.doa === "jalan" ? !x.dijawab : x.dijawab)).sort(byDate(U.doa === "jalan" ? "tgl" : "dijawab"));
      return head("Doaku", add("doa", "Doa")) + seg("doa", [["jalan", `Dipanjatkan ${D.doa.filter((x) => !x.dijawab).length}`], ["jawab", `Terkabul ${D.doa.filter((x) => x.dijawab).length}`]]) + (list.length ? list.map((x) => `<button type="button" class="card draf" data-s="doa" data-v="${x.id}"><span class="mute">${esc(x.untuk) || "Diriku"}, sejak ${nearDate(x.tgl)}</span><b>${esc(x.isi)}</b>${x.dijawab ? `<span class="mute">Terkabul ${longDate(x.dijawab)}${x.catatan ? `. ${esc(x.catatan)}` : ""}</span>` : ""}</button>`).join("") : emptyBox("tasbih", U.doa === "jalan" ? "Belum ada doa yang ditulis" : "Belum ada catatan di sini", U.doa === "jalan" ? "Tulis doamu dengan bahasamu sendiri." : "Doa yang kamu tandai terkabul tersimpan di sini.", U.doa === "jalan" ? add("doa", "Tulis doa") : ""));
    },
    puasa() {
      const today = dayKey(), now = D.ramadan ? gap(D.ramadan, today) + 1 : 0, on = now >= 1 && now <= D.panjang, list = D.ramadan ? Array.from({ length: D.panjang }, (_, i) => rec(ramDay(i + 1)).puasa || "") : [];
      return head("Puasa") + `<div class="hero"><span>${!D.ramadan ? "Awal Ramadan belum diisi" : on ? "Ramadan hari ke" : now < 1 ? "Menuju Ramadan" : "Puasa Ramadan tercatat"}</span><strong class="huge">${!D.ramadan ? "Atur dulu" : on ? now : now < 1 ? `${1 - now} hari lagi` : `${list.filter((x) => x === "ya").length} hari`}</strong><div class="herofoot"><span>${D.ramadan ? `Mulai ${longDate(D.ramadan)}` : ""}</span>${open_("ramadan", "", "Ubah tanggal", "btn s")}</div></div>` +
        (D.ramadan ? `<div class="card"><div class="h">${D.panjang} hari Ramadan<span>${list.filter((x) => x === "ya").length} puasa, ${missed()} tidak</span></div><div class="gridcal">${list.map((x, i) => { const k = ramDay(i + 1), lab = PUASA.find((p) => p[0] === x); return `<button type="button" class="${lab[2]} ${k === today ? "now" : ""}" data-a="puasa" data-v="${k}" ${k > today ? "disabled" : ""} aria-label="Hari ${i + 1}, ${lab[1]}">${i + 1}</button>`; }).join("")}</div><p class="mute top8">Ketuk sekali untuk puasa, dua kali untuk tidak puasa. Awal Ramadan ikuti penetapan resmi.</p></div>` : "") +
        `<div class="card"><div class="h">Hutang puasa<span>sudah diganti ${D.bayar.length}</span></div><div class="stepper"><strong class="huge">${hutang()} hari</strong>${hutang() ? act("qadha", "", I("check") + "Ganti hari ini", "btn s p") : ""}</div>${missed() && now > D.panjang ? `<p class="mute top8">Dari catatan Ramadan ada ${missed()} hari tidak puasa.</p>` : ""}${open_("hutang", "", I("pencil") + "Ubah jumlah hutang", "btn w top8 abu")}</div><p class="mute">Soal siapa yang wajib mengganti puasa atau membayar fidyah, tanyakan ke ustadz atau ustadzah yang kamu percaya.</p>`;
    },
    rekap() {
      const n = Number(month.slice(5)), len = daysIn(month), first = (toDate(month + "-01").getDay() + 6) % 7, keys = Array.from({ length: len }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`), filled = keys.filter((k) => done(k)[0]), syukur = keys.filter((k) => rec(k).syukur).reverse();
      return head("Rekap") + monthNav() + duo(["Hari terisi", `${filled.length} hari`], ["Berturut-turut", `${streak()} hari`]) + `<div class="card"><div class="gridcal">${["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => `<span class="lbl">${d}</span>`).join("")}${"<span class='none'></span>".repeat(first)}${keys.map((k, i) => { const [a, b] = done(k); return `<button type="button" data-a="buka" data-v="${k}" class="${a && a === b ? "on" : a ? "half" : ""} ${k === dayKey() ? "now" : ""}" ${k > dayKey() ? "disabled" : ""} aria-label="${longDate(k)}, ${a} dari ${b}">${i + 1}</button>`; }).join("")}</div><p class="mute top8">Warna penuh berarti semua yang kamu pilih ditandai. Hari kosong tidak apa-apa, lanjut saja dari hari ini.</p></div>` +
        `<div class="card rows">${D.daftar.filter((x) => x.aktif).map((x) => info(esc(x.nama), `${keys.filter((k) => rec(k).isi?.[x.id]).length} hari`)).join("")}</div>` + (syukur.length ? `<div><div class="h">Syukur bulan ini</div><div class="card rows">${syukur.map((k) => `<div class="line"><span class="g"><span class="mute">${niceDate(k)}</span><br>${esc(rec(k).syukur)}</span></div>`).join("")}</div></div>` : "");
    },
  },
  panel: {
    syukur() { const r = rec(day()); return `<h3>${dayName(day(), "long")}, ${nearDate(day())}</h3>` + form("syukur", field.long("syukur", "Apa yang kamu syukuri?", r.syukur, { max: 600, rows: 4 }) + field.radio("rasa", "Perasaanmu", RASA, r.rasa)); },
    doa(id) { const x = byId(D.doa, id) || {}; return `<h3>${x.id ? "Doaku" : "Tulis doa"}</h3>` + form("doa", field.hidden("id", x.id || "") + field.long("isi", "Doaku", x.isi, { req: 1, max: 300, rows: 4 }) + field.text("untuk", "Untuk siapa", x.untuk, { max: 40, ph: "Diriku" }) + (x.dijawab ? field.text("catatan", "Catatan", x.catatan, { max: 300 }) : ""), "Simpan", x.id ? `${act("jawab", id, x.dijawab ? "Kembalikan ke daftar doa" : I("sparkles") + "Alhamdulillah, terkabul", "btn w")}${del("doa_hapus", id)}` : ""); },
    ramadan: () => `<h3>Awal Ramadan</h3>` + form("ramadan", field.date("tgl", "Hari pertama puasa", D.ramadan, { req: 1, small: "8 Februari 2027 masih perkiraan. Ubah setelah ada penetapan resmi yang kamu ikuti." }) + field.radio("panjang", "Lama puasa", [[29, "29 hari"], [30, "30 hari"]], D.panjang)),
    hutang: () => `<h3>Hutang puasa</h3>` + form("hutang", field.num("n", "Jumlah hari yang perlu diganti", D.hutang, { zero: 1, small: "Jumlah awal, sebelum dikurangi yang sudah diganti." })) + (D.bayar.length ? `<div class="card rows">${D.bayar.slice().sort(byDate()).map((x) => `<div class="line"><span class="g">Diganti ${longDate(x.tgl)}</span>${act("qadha_hapus", x.id, I("trash-2"), "sq")}</div>`).join("")}</div>` : ""),
    daftar: () => `<h3>Daftar ibadahku</h3><p class="mute">Pilih yang mau kamu catat. Tanda bulan berarti tetap muncul saat haid, sesuaikan dengan yang kamu yakini.</p><div class="card rows">${D.daftar.map((x) => `<div class="line"><button type="button" class="line g" data-a="aktif" data-v="${x.id}" aria-pressed="${x.aktif}"><span class="tick">${I("check")}</span><b class="g">${esc(x.nama)}</b></button><button type="button" class="sq bulan ${x.haid ? "on" : ""}" data-a="saathaid" data-v="${x.id}" aria-pressed="${x.haid}" aria-label="${esc(x.nama)} tetap muncul saat haid">${I("moon")}</button>${DAFTAR.some((d) => d[0] === x.id) ? "" : act("daftar_hapus", x.id, I("trash-2"), "sq")}</div>`).join("")}</div>` + form("daftar", field.text("nama", "Tambah sendiri", "", { req: 1, max: 40, ph: "Puasa Senin Kamis" }), "Tambah"),
  },
  aksi: {
    geser(v) { const k = plusDays(day(), Number(v)); U.tgl = k >= dayKey() ? "" : k; return {}; },
    buka(k) { U.tgl = k === dayKey() ? "" : k; tab = "hari"; return { fresh: true }; },
    tandai(id) { const r = edit(day()); if (r.isi[id]) delete r.isi[id]; else r.isi[id] = true; return { stay: true }; },
    haid() { const r = edit(day()); r.haid = !r.haid; return { stay: true, toast: r.haid ? "Daftarnya disesuaikan untuk hari ini" : "Daftar lengkap ditampilkan lagi" }; },
    syukur(f) { Object.assign(edit(day()), { syukur: text(f.syukur, 600), rasa: f.rasa || "" }); return { toast: "Tersimpan" }; },
    doa(f) { const old = byId(D.doa, f.id); put(D.doa, { ...(old || { id: uid(), tgl: dayKey(), dijawab: "", catatan: "" }), isi: text(f.isi, 300), untuk: text(f.untuk, 40), ...(f.catatan === undefined ? {} : { catatan: text(f.catatan, 300) }) }); return { toast: "Doa disimpan" }; },
    jawab(id) { const x = byId(D.doa, id); x.dijawab = x.dijawab ? "" : dayKey(); return { toast: x.dijawab ? "Alhamdulillah" : "Kembali ke daftar doa", undo: true }; },
    doa_hapus(id) { drop(D.doa, id); return { toast: "Doa dihapus", undo: true }; },
    puasa(k) { const r = edit(k), i = PUASA.findIndex((p) => p[0] === (r.puasa || "")); r.puasa = PUASA[(i + 1) % 3][0]; return { stay: true }; },
    ramadan(f) { D.ramadan = f.tgl; D.panjang = Number(f.panjang); return { toast: "Tanggal disimpan" }; },
    hutang(f) { D.hutang = Math.min(999, whole(num(f.n))); return { toast: "Disimpan" }; },
    qadha() { if (D.bayar.some((x) => x.tgl === dayKey())) return { toast: "Hari ini sudah dicatat", stay: true }; D.bayar.push({ id: uid(), tgl: dayKey() }); return { toast: "Satu hari sudah diganti", undo: true }; },
    qadha_hapus(id) { drop(D.bayar, id); return { stay: true, undo: true, toast: "Dihapus" }; },
    aktif(id) { const x = byId(D.daftar, id); x.aktif = !x.aktif; return { stay: true }; },
    saathaid(id) { const x = byId(D.daftar, id); x.haid = !x.haid; return { stay: true }; },
    daftar(f) { D.daftar.push({ id: uid(), nama: text(f.nama, 40), aktif: true, haid: false }); return { stay: true, toast: "Ditambahkan" }; },
    daftar_hapus(id) { drop(D.daftar, id); return { stay: true, undo: true, toast: "Dihapus" }; },
    nama(f) { D.nama = text(f.nama, 30); return { toast: "Disimpan" }; },
  },
  atur: () => form("nama", field.text("nama", "Nama panggilan", D.nama, { max: 30 })) + open_("daftar", "", I("list-checks") + "Atur daftar ibadah", "btn w") + `<p class="mute">Jurnal ini tidak terkunci. Siapa pun yang memegang HP-mu bisa membukanya.</p>`,
  excel: () => csv("jurnal-muslimah", [["Tanggal", ...D.daftar.map((x) => x.nama), "Haid", "Puasa", "Perasaan", "Syukur"], ...Object.entries(D.hari).sort().map(([k, r]) => [k, ...D.daftar.map((x) => (r.isi?.[x.id] ? "ya" : "")), r.haid ? "ya" : "", r.puasa, r.rasa, r.syukur])]),
});
