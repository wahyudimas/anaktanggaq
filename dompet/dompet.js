// Dompet: catatan pengeluaran keluarga. Semua data tersimpan di browser ini saja.
{
  const $ = (id) => document.getElementById(id), KEY = "atq-dompet-v1";
  const CATS = {
    makan: ["Makan di luar", "bakso nasi soto mie ayam geprek makan sate pizza gofood grabfood warteg sarapan martabak"],
    dapur: ["Belanja dapur", "sayur beras telur minyak daging ikan tahu tempe pasar buah gula gas galon bumbu indomaret alfamart supermarket belanja sabun deterjen"],
    anak: ["Anak", "susu popok pampers mainan sekolah spp les baju anak buku worksheet diapers"],
    jajan: ["Jajan dan kopi", "kopi jajan boba teh es cilok gorengan snack coklat roti seblak"],
    jalan: ["Transportasi", "bensin ojek gojek grab tol pertalite kereta bus angkot servis ojol parkir"],
    tagihan: ["Tagihan", "listrik token air pdam wifi internet pulsa kuota cicilan arisan bpjs kontrakan sewa iuran"],
    sehat: ["Kesehatan", "obat dokter vitamin apotek imunisasi klinik masker"],
    lain: ["Lainnya", ""],
    masuk: ["Pemasukan", "gaji gajian thr transferan pemasukan omzet"],
  };
  const MAYBE_INCOME = ["masuk", "bonus"]; // dibaca pemasukan hanya kalau tidak ada kata belanja
  const POCKETS = Object.keys(CATS).filter((c) => c !== "masuk"); // kategori yang punya amplop
  const DAILY = POCKETS.filter((c) => c !== "tagihan"); // belanja harian, dihitung ke "aman hari ini"
  const SHARE = { dapur: .45, anak: .2, makan: .12, jalan: .1, jajan: .05, lain: .05, sehat: .03 };
  // gambar, warna latar, warna isi
  const LOOK = { dapur: ["sayur", "#DDF3E4", "#8FD9A8"], makan: ["bakso", "#FFE1D6", "#FFAB8F"], anak: ["popok", "#FFF0C2", "#FFD560"], jajan: ["kopi", "#EFE3DA", "#D3B49C"], jalan: ["bensin", "#FFDDE8", "#FF9DBD"], tagihan: ["struk", "#DDE7FF", "#9DB8FF"], sehat: ["obat", "#D9F1F7", "#8AD5E6"], lain: ["kotak", "#EBE3FF", "#BFA8FF"] };
  const WORD_ART = new Map(Object.entries({ kopi: "kopi", bakso: "bakso", bensin: "bensin", popok: "popok", susu: "susu", ayam: "ayam", beras: "nasi", nasi: "nasi", wifi: "wifi", listrik: "listrik", token: "listrik", buku: "buku", vitamin: "obat", boba: "eskopi", teh: "eskopi", tempe: "tempe", parkir: "mudik", arisan: "arisan", bpjs: "hati", telur: "telur", ikan: "ikan", roti: "bolu", sekolah: "buku", spp: "buku", belanja: "keranjang" }));
  const PASTEL = ["#FFF0C2", "#DDF3E4", "#EBE3FF", "#FFDDE8", "#D9F1F7", "#FFE1D6", "#DDE7FF"];
  const TABS = [["catat", "Beranda", "house"], ["amplop", "Amplop", "mail"], ["target", "Target", "target"], ["laporan", "Laporan", "chart-column"]];

  /* ---------- Data ---------- */
  const emptyData = () => ({ v: 1, ready: false, sample: false, who: "Bunda", names: ["Bunda", "Ayah"], tx: [], learned: {}, budget: Object.fromEntries(POCKETS.map((c) => [c, 0])), goals: [], bills: [], start: "", savedAt: "" });
  const text = (x, max = 80) => String(x ?? "").trim().slice(0, max);
  const whole = (x) => (Number.isFinite(Number(x)) ? Math.min(1e12, Math.max(0, Math.round(Number(x)))) : 0);
  const safeId = (x) => (/^[a-z0-9]{1,40}$/i.test(x) ? x : uid());
  const isDate = (x) => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x);
  const list = (x) => (Array.isArray(x) ? x.filter((y) => y && typeof y === "object") : []);
  // Data dari penyimpanan atau berkas cadangan selalu dirapikan dulu, jadi berkas rusak tidak merusak tampilan
  function tidy(raw) {
    const d = emptyData();
    if (!raw || typeof raw !== "object") return d;
    d.ready = !!raw.ready; d.sample = !!raw.sample; d.savedAt = isDate(raw.savedAt) ? raw.savedAt : ""; d.start = isDate(raw.start) ? raw.start : "";
    const names = (Array.isArray(raw.names) ? raw.names : []).map((n) => text(n, 14)).filter((n, i, all) => n && all.indexOf(n) === i).slice(0, 3);
    if (names.length) d.names = names;
    d.who = d.names.includes(raw.who) ? raw.who : d.names[0];
    d.tx = list(raw.tx).filter((t) => isDate(t.date) && whole(t.amount)).map((t) => ({ id: safeId(t.id), note: text(t.note) || "Tanpa nama", amount: whole(t.amount), cat: Object.hasOwn(CATS, t.cat) ? t.cat : "lain", who: text(t.who, 14) || d.who, date: t.date }));
    d.goals = list(raw.goals).filter((g) => whole(g.goal)).map((g) => ({ id: safeId(g.id), name: text(g.name) || "Target", now: whole(g.now), goal: whole(g.goal) }));
    d.bills = list(raw.bills).filter((b) => whole(b.amount)).map((b) => ({ id: safeId(b.id), name: text(b.name) || "Tagihan", amount: whole(b.amount), day: Math.min(31, Math.max(1, whole(b.day))), paid: /^\d{4}-\d{2}$/.test(b.paid) ? b.paid : "", ...(b.tx ? { tx: safeId(b.tx) } : {}) }));
    for (const c of POCKETS) d.budget[c] = whole(raw.budget?.[c]);
    for (const [w, c] of Object.entries(raw.learned || {})) if (/^[a-z]{3,30}$/.test(w) && Object.hasOwn(CATS, c)) d.learned[w] = c;
    return d;
  }
  function sampleData() {
    const d = emptyData(), add = (ago, note, amount, cat, who = "Bunda") => d.tx.push({ id: uid() + d.tx.length, note, amount, cat, who, date: daysAgo(ago) });
    add(0, "Sayur dan tempe", 38000, "dapur"); add(0, "Kopi susu", 18000, "jajan", "Ayah"); add(1, "Bensin", 30000, "jalan", "Ayah"); add(1, "Es teh", 8000, "jajan");
    add(2, "Popok", 85000, "anak"); add(2, "Kopi susu", 18000, "jajan", "Ayah"); add(3, "Bakso", 45000, "makan"); add(4, "Belanja pasar", 162000, "dapur"); add(4, "Parkir", 5000, "jalan", "Ayah");
    add(5, "Kopi susu", 18000, "jajan", "Ayah"); add(6, "Cilok", 10000, "jajan"); add(6, "Vitamin", 52000, "sehat"); add(8, "Susu", 148000, "anak"); add(10, "Ayam geprek", 54000, "makan");
    add(11, "Beras 10 kg", 155000, "dapur"); add(12, "Bensin", 50000, "jalan", "Ayah"); add(14, "Belanja pasar", 210000, "dapur"); add(17, "Buku mewarnai", 35000, "anak"); add(18, "Wifi", 275000, "tagihan", "Ayah"); add(20, "Belanja bulanan", 420000, "dapur"); add(21, "Gajian", 6500000, "masuk", "Ayah");
    return { ...d, ready: true, sample: true, budget: { dapur: 1500000, makan: 400000, anak: 700000, jajan: 150000, jalan: 350000, tagihan: 0, sehat: 200000, lain: 100000 },
      goals: [{ id: "g1", name: "Dana darurat", now: 2400000, goal: 6000000 }, { id: "g2", name: "Mudik Lebaran", now: 1250000, goal: 3000000 }, { id: "g3", name: "Tabungan si kecil", now: 185000, goal: 300000 }],
      bills: [{ id: "b1", name: "Listrik", amount: 250000, day: 25, paid: "" }, { id: "b2", name: "BPJS", amount: 105000, day: 10, paid: dayKey().slice(0, 7) }, { id: "b3", name: "Arisan", amount: 200000, day: 28, paid: "" }] };
  }

  let D = emptyData(), tab = "catat", month = dayKey().slice(0, 7), sheet = null, before = null, timer, opener = null, installer = null, today = dayKey(), saveFailed = false;
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); D = tidy(raw && JSON.parse(raw)); }
    catch { D = emptyData(); if (raw) try { localStorage.setItem(KEY + "-rusak", raw); } catch {} } // simpan salinan, jangan langsung tertimpa
  }
  function save() {
    if (!D.ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(D)); saveFailed = false; }
    catch { if (!saveFailed) { saveFailed = true; setTimeout(() => toast("Browser tidak bisa menyimpan catatan. Unduh cadangan lewat Pengaturan."), 60); } }
  }

  /* ---------- Hitungan ---------- */
  const guess = (note) => {
    const words = note.toLowerCase().split(/[^a-z]+/).filter(Boolean), has = (c, w) => CATS[c][1].split(" ").includes(w);
    for (const w of words) if (Object.hasOwn(D.learned, w)) return D.learned[w];
    if (words.some((w) => has("masuk", w))) return "masuk";
    for (const w of words) for (const c of POCKETS) if (has(c, w)) return c;
    return words.some((w) => MAYBE_INCOME.includes(w)) ? "masuk" : "lain";
  };
  // "bakso 15rb, bensin 20rb kemarin" menjadi dua catatan
  const parse = (say) => say.split(/\n|;|,(?!\d)|\s+(?:dan|\+)\s+(?=[a-z])/i).map((part) => {
    const when = readDate(part), amount = readAmount(when.text);
    if (!amount || !amount.value) return null;
    const note = text(when.text.replace(amount.raw, " ").replace(/\s+/g, " ")) || "Tanpa nama";
    return { note: note[0].toUpperCase() + note.slice(1), amount: whole(amount.value), cat: guess(note), date: when.date };
  }).filter(Boolean);
  const nowMonth = () => dayKey().slice(0, 7);
  const monthTx = (m = nowMonth()) => D.tx.filter((t) => t.date.startsWith(m));
  const spent = (c, m) => sum(monthTx(m).filter((t) => t.cat === c), (t) => t.amount);
  const outgo = (items) => sum(items.filter((t) => t.cat !== "masuk"), (t) => t.amount);
  const daily = (items) => items.filter((t) => DAILY.includes(t.cat));
  const daysIn = (m) => { const [y, n] = m.split("-").map(Number); return new Date(y, n, 0).getDate(); };
  const dailyBudget = () => sum(DAILY, (c) => D.budget[c]);
  const limitOf = (c) => D.budget[c] || (c === "tagihan" ? sum(D.bills, (b) => b.amount) : 0);
  // Mulai di tengah bulan: bujet bulan pertama dihitung sesuai sisa hari sejak mulai
  const firstDay = () => (D.start.startsWith(nowMonth()) ? Number(D.start.slice(8)) : 1);
  const monthLimit = () => dailyBudget() * (daysIn(nowMonth()) - firstDay() + 1) / daysIn(nowMonth());
  const countedTx = () => daily(monthTx()).filter((t) => t.date <= dayKey() && Number(t.date.slice(8)) >= firstDay());
  // Sisa bujet sebelum hari ini dibagi sisa hari, lalu dikurangi belanja hari ini
  const safeToday = () => {
    const left = daysIn(nowMonth()) - new Date().getDate() + 1, spentToday = outgo(daily(D.tx.filter((t) => t.date === dayKey())));
    return (monthLimit() - outgo(countedTx()) + spentToday) / left - spentToday;
  };
  const leaks = (m) => {
    const small = monthTx(m).filter((t) => t.cat !== "masuk" && t.amount <= 25000), by = new Map();
    small.forEach((t) => { const k = t.note.toLowerCase(), x = by.get(k) || { n: 0, total: 0 }; x.n++; x.total += t.amount; by.set(k, x); });
    return { total: sum(small, (t) => t.amount), count: small.length, top: [...by].sort((a, b) => b[1].total - a[1].total)[0] };
  };

  /* ---------- Potongan tampilan ---------- */
  const art = (name, size = 44) => `<img class="art" src="art/${name}.webp" alt="" width="${size}" height="${size}">`;
  const chip3d = (name, tint) => `<span class="chip3d" style="${tint ? `background:${tint}` : ""}">${art(name, 30)}</span>`;
  const act = (name, value, label, cls = "btn") => `<button type="button" class="${cls}" data-a="${name}" data-v="${esc(value)}">${label}</button>`;
  const open = (name, value, label, cls = "btn") => `<button type="button" class="${cls}" data-s="${name}" data-v="${esc(value)}">${label}</button>`;
  const iconAct = (name, value, icon, label, cls = "sq") => `<button type="button" class="${cls}" data-a="${name}" data-v="${esc(value)}" aria-label="${esc(label)}">${I(icon)}</button>`;
  const emptyBox = (pic, title, info, action = "") => `<div class="empty">${art(pic, 96)}<h3>${title}</h3><p>${info}</p>${action}</div>`;
  const ring = (part, size, color) => { const r = size / 2 - 5, c = 2 * Math.PI * r; return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#0000001a" stroke-width="8"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${Math.min(1, part) * c} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`; };
  const weekBars = (items) => { const max = Math.max(1, ...items.map((x) => x.value)); return `<div class="week">${items.map((x, i) => `<div class="${i === items.length - 1 ? "now" : ""}"><span>${x.top || ""}</span><i style="height:${Math.max(6, (x.value / max) * 96)}px"></i><span>${esc(x.label)}</span></div>`).join("")}</div>`; };
  const wordArt = (name) => name.toLowerCase().split(/[^a-z]+/).map((w) => WORD_ART.get(w)).find(Boolean);
  const txArt = (t) => (t.cat === "masuk" ? "gaji" : wordArt(t.note) || LOOK[t.cat][0]);
  const billArt = (name) => wordArt(name) || "struk";
  const goalArt = (name) => /mudik|mobil|liburan/i.test(name) ? "mudik" : /darurat/i.test(name) ? "perisai" : /celeng|kecil|anak|tabung/i.test(name) ? "koin" : /sepeda/i.test(name) ? "sepeda" : "target";
  const whoArt = (n) => (/^(bunda|ibu|mama|umi|mami)$/i.test(n) ? "bunda" : /^(ayah|bapak|papa|abi|papi)$/i.test(n) ? "ayah" : "");
  const txRow = (t, dated) => `<button type="button" class="line" data-s="tx" data-v="${t.id}">${chip3d(txArt(t), t.cat === "masuk" ? "#DDF3E4" : LOOK[t.cat][1])}<span class="g"><b>${esc(t.note)}</b><br><span class="mute">${CATS[t.cat][0]}${dated === true ? ", " + softDate(t.date) : ""}</span></span><b class="${t.cat === "masuk" ? "ok" : ""}">${t.cat === "masuk" ? "+" : ""}${rp(t.amount)}</b></button>`;
  // Yang paling sering dicatat menjadi tombol sekali ketuk
  const habits = () => {
    const seen = new Map();
    daily(D.tx).filter((t) => t.date >= daysAgo(45)).sort((a, b) => b.date.localeCompare(a.date)).forEach((t) => { const k = t.note.toLowerCase(), x = seen.get(k); if (x) x.n++; else seen.set(k, { ...t, n: 1 }); });
    const own = [...seen.values()].filter((t) => t.n > 1 && !/[,;\d]/.test(t.note)).sort((a, b) => b.n - a.n).map((t) => [`${t.note} ${t.amount % 1000 ? rp(t.amount).slice(2) : t.amount / 1000 + "rb"}`, txArt(t)]);
    return [...own, ["Bensin 30rb", "bensin"], ["Bakso 15rb", "bakso"], ["Belanja pasar 100rb", "sayur"], ["Popok 85rb", "popok"]].filter((x, i, all) => all.findIndex((y) => y[0].split(" ")[0] === x[0].split(" ")[0]) === i).slice(0, 5);
  };
  // Laju belanja bulan ini dibanding jalur bujet
  function pace() {
    const days = daysIn(nowMonth()), date = new Date().getDate(), from = firstDay() - 1, limit = monthLimit(), byDay = Array(days + 1).fill(0);
    countedTx().forEach((t) => { byDay[toDate(t.date).getDate()] += t.amount; });
    let run = 0; const line = byDay.slice(from, date + 1).map((v, i) => [i + from, (run += v)]), top = Math.max(limit, run, 1), X = (i) => 6 + (i - from) / (days - from) * 298, Y = (v) => 84 - v / top * 76, gap = limit * (date - from) / (days - from) - run;
    const path = line.map(([i, v]) => `${X(i)},${Y(v)}`).join(" ");
    return `<svg viewBox="0 0 310 90" role="img" aria-label="Terpakai ${rp(run)} dari bujet ${rp(limit)}"><line x1="${X(from)}" y1="${Y(0)}" x2="${X(days)}" y2="${Y(limit)}" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/><polygon points="${X(from)},86 ${path} ${X(date)},86" fill="#fff" fill-opacity=".16"/><polyline points="${path}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(date)}" cy="${Y(run)}" r="6" fill="#FFD84D"/></svg><div class="herofoot"><span>${short(run)} dari ${short(limit)}${from ? ` sejak ${from + 1} ${toDate(dayKey()).toLocaleDateString("id-ID", { month: "short" })}` : ""}</span><span class="pill">${!run ? "Siap diisi" : gap >= 0 ? short(gap) + " di bawah jalur" : short(-gap) + " di atas jalur"}</span></div>`;
  }

  /* ---------- Pasang aplikasi ---------- */
  const UA = navigator.userAgent, APPLE = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), IN_APP = /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance|Threads/i.test(UA);
  let justInstalled = false;
  const isApp = () => justInstalled || navigator.standalone === true || ["standalone", "fullscreen", "minimal-ui"].some((m) => matchMedia(`(display-mode: ${m})`).matches);
  const installButton = () => (isApp() ? "" : `<button type="button" class="gear" data-a="install" data-v="atas" aria-label="Pasang aplikasi Dompet" title="Pasang aplikasi Dompet">${I("install")}</button>`);
  // Dipakai kalau browser tidak menyediakan jendela pasang sendiri
  function installSteps() {
    if (IN_APP) return ["Halaman ini terbuka di dalam aplikasi lain. Buka di browser dulu supaya bisa dipasang.", ["Ketuk menu titik tiga di pojok layar.", `Pilih “Buka di ${APPLE ? "Safari" : "Chrome"}” atau “Buka di browser”.`, "Ketuk lagi tombol pasang di sana."]];
    if (APPLE && /CriOS/.test(UA)) return ["", ["Ketuk ikon Bagikan di ujung kanan kolom alamat Chrome.", "Gulir, lalu pilih “Tambahkan ke Layar Utama”.", "Ketuk “Tambah”, lalu buka Dompet dari ikonnya."]];
    if (APPLE) return ["", ["Ketuk tombol Bagikan, kotak dengan panah ke atas. Kalau tidak terlihat, buka menu titik tiga dulu.", "Gulir, lalu pilih “Tambahkan ke Layar Utama”.", "Ketuk “Tambah”, lalu buka Dompet dari ikonnya."]];
    if (/Macintosh/.test(UA) && !/Chrome|Firefox/.test(UA)) return ["", ["Buka menu Berkas (File) di Safari.", "Pilih “Tambahkan ke Dock”.", "Buka Dompet dari Dock."]];
    return ["", ["Buka menu browser, biasanya titik tiga di pojok kanan atas.", "Pilih “Instal aplikasi” atau “Tambahkan ke Layar Utama”.", "Buka Dompet dari ikonnya."]];
  }

  /* ---------- Layar ---------- */
  const VIEW = {
    mulai: () => `<div class="welcome"><div class="corner">${installButton()}</div>${art("dompet", 112)}<h1>Dompet</h1><p>Catat pengeluaran semudah mengirim chat, lalu lihat berapa yang masih aman dipakai hari ini.</p>
      <form data-f="mulai"><label>Uang belanja sebulan<input id="wb" name="total" inputmode="text" autocomplete="off" placeholder="3jt"><small>Di luar tagihan seperti listrik dan cicilan. Boleh dikosongkan dulu.</small></label><label>Siapa yang mencatat?<input id="wn" name="names" autocomplete="off" value="${esc(D.names.join(", "))}"></label><button class="btn p">Mulai mencatat</button></form>
      ${act("contoh", "", "Lihat contohnya dulu", "btn w")}
      ${open("pulih", "", "Punya cadangan? Pulihkan", "btn w")}
      <p class="mute">Tanpa akun. Catatan tersimpan di browser HP ini dan tidak dikirim ke mana pun.</p></div>`,
    catat() {
      const groups = {}, recent = [...D.tx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 16), has = dailyBudget() > 0, safe = safeToday(), over = Math.round(safe) < 0, bad = over && outgo(countedTx()) > monthLimit() * (new Date().getDate() - firstDay() + 1) / (daysIn(nowMonth()) - firstDay() + 1), now = D.tx.filter((t) => t.date === dayKey());
      recent.forEach((t) => (groups[t.date] ??= []).push(t));
      const hero = has ? `<div class="hero ${bad ? "over" : ""}"><span>${over ? "Lewat dari jatah hari ini" : "Aman dipakai hari ini"}</span><strong class="huge">${rp(Math.abs(safe))}</strong>${pace()}</div>`
        : `<div class="hero"><span>Keluar hari ini</span><strong class="huge">${rp(outgo(now))}</strong><div class="herofoot"><span>Bulan ini ${rp(outgo(monthTx()))}</span></div>${open("bujet", "", "Atur uang belanja", "btn s")}</div>`;
      return `<div class="hello"><h2><small>Halo,</small> ${esc(D.who)}</h2><div class="right">${D.names.length > 1 ? `<div class="faces">${D.names.map((w) => `<button type="button" class="${whoArt(w) ? "" : "txt"}" data-a="who" data-v="${esc(w)}" aria-pressed="${D.who === w}" aria-label="Mencatat sebagai ${esc(w)}">${whoArt(w) ? art(whoArt(w), 34) : esc(w)}</button>`).join("")}</div>` : ""}${`<button type="button" class="gear" data-s="atur" data-v="" aria-label="Pengaturan">${I("settings")}</button>`}${installButton()}</div></div>
        ${D.sample ? `<div class="sample"><span>Ini data contoh.</span>${act("mulaiSendiri", "", "Mulai punyaku", "btn s dark")}</div>` : ""}${hero}
        ${Object.entries(groups).map(([date, items]) => `<section><div class="h">${niceDate(date)}<span>${rp(outgo(items.length < 16 ? D.tx.filter((t) => t.date === date) : items))}</span></div><div class="card rows">${items.map(txRow).join("")}</div></section>`).join("") || emptyBox("catat", "Belum ada catatan", "Tulis pengeluaran pertama di kolom bawah, misalnya bakso 15rb.")}
        ${D.tx.length > 16 ? open("semua", "", `Lihat dan cari ${D.tx.length} catatan`, "btn w") : ""}`;
    },
    amplop() {
      const date = new Date().getDate(), m = nowMonth(), due = (b) => Math.min(b.day, daysIn(m)), bills = [...D.bills].sort((a, b) => (a.paid === m) - (b.paid === m) || a.day - b.day);
      return `<div class="hello"><h2>Amplop</h2>${open("bill", "", I("plus") + "Tagihan", "btn s")}</div>
        ${bills.length ? `<div class="hscroll">${bills.map((b) => { const paid = b.paid === m, gap = due(b) - date; return `<button type="button" class="bill ${paid ? "paid" : gap <= 3 ? "soon" : ""}" data-a="pay" data-v="${b.id}" aria-pressed="${paid}">${art(billArt(b.name), 40)}<b>${esc(b.name)}</b><span>${rp(b.amount)}</span><em>${paid ? "Lunas" : gap < 0 ? `Lewat ${-gap} hari` : gap === 0 ? "Hari ini" : `${gap} hari lagi`}</em></button>`; }).join("")}</div>` : `<p class="mute">Belum ada tagihan. Tambahkan supaya jatuh temponya terlihat di sini.</p>`}
        <div class="pockets">${POCKETS.map((c) => { const limit = limitOf(c), used = spent(c), left = limit - used; return `<button type="button" class="${limit ? "" : "none"}" data-s="pocket" data-v="${c}" style="--bg:${LOOK[c][1]};--fill:${LOOK[c][2]};--h:${limit ? Math.max(0, Math.min(1, left / limit)) * 100 : 0}%">${art(LOOK[c][0], 52)}<span>${CATS[c][0]}</span>${limit ? `<b>${left < 0 ? "Lewat " + short(-left) : short(left)}</b><small>${left < 0 ? "dari" : "sisa dari"} ${short(limit)}</small>` : `<b>${short(used)}</b><small>terpakai, belum diatur</small>`}</button>`; }).join("")}</div>`;
    },
    target: () => `<div class="hello"><h2>Target</h2>${open("goal", "", I("plus") + "Target", "btn s")}</div>
      ${D.goals.length ? `<div class="hero"><span>Sudah terkumpul</span><strong class="huge">${rp(sum(D.goals, (g) => g.now))}</strong></div>` : ""}
      ${D.goals.map((g, i) => `<button type="button" class="goal" data-s="save" data-v="${g.id}" style="background:${PASTEL[i % 7]}"><span class="ringbox">${ring(g.now / g.goal, 84, "#12142B")}${art(goalArt(g.name), 42)}</span><span class="g"><b>${esc(g.name)}</b><span>${rp(g.now)}</span><small>${g.now >= g.goal ? "Target tercapai" : `Kurang ${rp(g.goal - g.now)}`}</small></span><strong>${Math.min(100, Math.floor(g.now / g.goal * 100))}%</strong></button>`).join("") || emptyBox("koin", "Mau menabung untuk apa?", "Buat target pertama, sekecil apa pun.", open("goal", "", "Buat target", "btn p"))}`,
    laporan() {
      const items = monthTx(month), inn = sum(items.filter((t) => t.cat === "masuk"), (t) => t.amount), out = outgo(items), leak = leaks(month), now = new Date(), current = month === nowMonth();
      const fixed = spent("tagihan", month), guessEnd = (out - fixed) / now.getDate() * daysIn(month) + fixed + sum(D.bills.filter((b) => b.paid !== month), (b) => b.amount);
      const cats = POCKETS.map((c) => [c, spent(c, month)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]), first = D.tx.reduce((a, t) => (t.date < a ? t.date : a), dayKey()).slice(0, 7), who = [...new Set(items.map((t) => t.who))];
      return `<div class="hello"><h2>Laporan</h2>${items.length ? act("copy", "", I("copy") + "Salin", "btn s") : ""}</div>
        <div class="month">${`<button type="button" data-a="month" data-v="-1" aria-label="Bulan sebelumnya" ${month <= first ? "disabled" : ""}>${I("chevron-left")}</button><b>${toDate(month + "-01").toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</b><button type="button" data-a="month" data-v="1" aria-label="Bulan berikutnya" ${current ? "disabled" : ""}>${I("chevron-right")}</button>`}</div>
        ${!items.length ? emptyBox("grafik", "Belum ada catatan di bulan ini", "Laporan terisi sendiri setelah ada pengeluaran yang dicatat.") : `
        ${out ? `<div class="card"><span class="mute">Keluar</span><strong class="huge">${rp(out)}</strong><div class="stack" aria-hidden="true">${cats.map(([c, v]) => `<i style="flex:${v};background:${LOOK[c][2]}"></i>`).join("")}</div>
          <div class="rows">${cats.map(([c, v]) => `<div class="line"><i class="dot" style="background:${LOOK[c][2]}"></i><span class="g">${CATS[c][0]}</span><b>${rp(v)}</b><span class="mute pct">${Math.round(v / out * 100)}%</span></div>`).join("")}</div></div>` : ""}
        ${current && out && now.getDate() >= 5 ? `<div class="card"><span class="mute">Perkiraan sampai akhir bulan</span><b class="mid">${rp(guessEnd)}</b><p class="mute">Kalau kebiasaan ini berlanjut dan semua tagihan dibayar${inn ? guessEnd <= inn ? `, masih tersisa sekitar ${short(inn - guessEnd)}` : `, kurang sekitar ${short(guessEnd - inn)}` : ""}.</p></div>` : ""}
        ${leak.count > 2 ? `<div class="leak">${art("bocor", 72)}<div><span>Bocor halus</span><strong>${rp(leak.total)}</strong><p>${leak.count} pengeluaran kecil sampai Rp25.000. Terbesar ${esc(leak.top[0])}, ${leak.top[1].n} kali.</p></div></div>` : ""}
        ${current ? `<div class="card"><div class="h">Tujuh hari<span>ribu rupiah</span></div>${weekBars(last7().map((k) => { const v = outgo(D.tx.filter((t) => t.date === k)); return { value: v, label: dayName(k), top: Math.round(v / 1000) }; }))}</div>` : ""}
        <div class="duo"><div class="card"><span class="mute">Masuk</span><b class="mid">${rp(inn)}</b></div><div class="card"><span class="mute">Selisih</span><b class="mid">${rp(inn - out)}</b></div></div>
        ${who.length > 1 ? `<div class="card rows">${who.map((w) => `<div class="line">${chip3d(whoArt(w) || "catat")}<span class="g">Dicatat ${esc(w)}</span><b>${rp(outgo(items.filter((t) => t.who === w)))}</b></div>`).join("")}</div>` : ""}`}`;
    },
  };
  const DOCK = { catat: () => `<div class="composer"><div id="preview" aria-live="polite">${LIVE.preview("")}</div><form data-f="add"><input id="say" name="say" data-live="preview" autocomplete="off" enterkeyhint="send" maxlength="400" placeholder="bakso 15rb, bensin 20rb" aria-label="Tulis pengeluaran seperti chat"><button aria-label="Simpan catatan">${I("arrow-up")}</button></form></div>` };
  const LIVE = {
    preview(say) {
      if (!say.trim()) return `<div class="hscroll">${habits().map(([t, a]) => `<button type="button" class="quick" data-a="quick" data-v="${esc(t)}">${art(a, 22)}${esc(t)}</button>`).join("")}</div>`;
      const items = parse(say);
      return items.length ? `<div class="hscroll">${items.map((t) => `<span class="read">${art(txArt(t), 34)}<span><b>${esc(t.note)}</b><br>${CATS[t.cat][0]}${t.date !== dayKey() ? ", " + softDate(t.date) : ""}</span><strong>${rp(t.amount)}</strong></span>`).join("")}</div>` : `<p class="hint">Tambahkan nominalnya, misalnya 15rb</p>`;
    },
    hits(q) { q = q.trim().toLowerCase(); const items = D.tx.filter((t) => `${t.note} ${CATS[t.cat][0]} ${t.who}`.toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date)); return `<p class="mute">${items.length} catatan, keluar ${rp(outgo(items))}${items.length > 100 ? ". Menampilkan 100 terbaru" : ""}</p><div class="rows">${items.slice(0, 100).map((t) => txRow(t, true)).join("")}</div>`; },
  };
  const DAILY_NOTE = "Dompet membaginya ke amplop belanja. Setiap amplop bisa diubah nanti.";
  const SHEET = {
    tx(id) { const t = D.tx.find((x) => x.id === id); return t ? `<div class="center">${art(txArt(t), 76)}<span class="mute">Dicatat ${esc(t.who)}</span></div><form data-f="editTx"><input type="hidden" name="id" value="${id}"><label>Catatan<input id="et" name="note" required maxlength="80" value="${esc(t.note)}"></label><div class="duo"><label>Nominal<input id="ea" name="amount" required value="${rp(t.amount)}"></label><label>Tanggal<input id="ed" name="date" type="date" required max="${dayKey()}" value="${t.date}"></label></div><fieldset><legend>Kategori</legend><div class="catgrid">${Object.keys(CATS).map((c) => `<label class="opt"><input type="radio" name="cat" value="${c}" ${c === t.cat ? "checked" : ""}><span>${art(LOOK[c]?.[0] || "gaji", 34)}${CATS[c][0]}</span></label>`).join("")}</div></fieldset><button class="btn p w">Simpan perubahan</button></form>${act("delTx", t.id, I("trash-2") + "Hapus catatan", "btn w danger")}` : ""; },
    semua: () => `<h3>Semua catatan</h3><label>Cari<input id="cari" data-live="hits" autocomplete="off" placeholder="kopi, belanja, Ayah"></label><div id="hits">${LIVE.hits("")}</div>`,
    pocket(c) { const items = monthTx().filter((t) => t.cat === c).sort((a, b) => b.date.localeCompare(a.date)), auto = c === "tagihan" && !D.budget.tagihan && D.bills.length; return `<div class="center">${art(LOOK[c][0], 76)}<h3>${CATS[c][0]}</h3><p class="mute">Terpakai ${rp(spent(c))} bulan ini</p></div><form class="inline" data-f="limit"><input type="hidden" name="cat" value="${c}"><input id="lim" name="n" value="${limitOf(c) ? rp(limitOf(c)) : ""}" placeholder="Bujet sebulan, misalnya 500rb" aria-label="Bujet ${CATS[c][0]} sebulan"><button class="btn">Simpan</button></form>${auto ? `<p class="mute">Mengikuti jumlah semua tagihan.</p>` : ""}<div class="rows">${items.slice(0, 8).map((t) => `<div class="line"><span class="g">${esc(t.note)}<br><span class="mute">${niceDate(t.date)}</span></span><b>${rp(t.amount)}</b></div>`).join("") || `<p class="mute">Belum ada pengeluaran bulan ini.</p>`}</div>`; },
    save(id) { const g = D.goals.find((x) => x.id === id); return g ? `<div class="center">${art(goalArt(g.name), 90)}<h3>${esc(g.name)}</h3><p class="mute">${rp(g.now)} dari ${rp(g.goal)}</p></div><div class="amounts">${[10000, 20000, 50000, 100000, 200000, 500000].map((n) => act("save", `${g.id}|${n}`, "+" + short(n), "")).join("")}</div><form data-f="saveAny"><input type="hidden" name="id" value="${g.id}"><label>Jumlah lain<input id="sv" name="n" required autocomplete="off" placeholder="35rb"></label><div class="duo"><button class="btn p" name="way" value="+">Tambah</button><button class="btn" name="way" value="-">Ambil</button></div></form>${act("delGoal", g.id, I("trash-2") + "Hapus target", "btn w danger")}` : ""; },
    goal: () => `<h3>Target baru</h3><form data-f="goal"><label>Untuk apa?<input id="gn" name="name" required maxlength="40" placeholder="Sepeda kakak"></label><label>Butuh berapa?<input id="gg" name="goal" required placeholder="850rb"></label><label>Sudah ada berapa?<input id="gh" name="now" placeholder="Boleh dikosongkan"></label><button class="btn p w">Simpan target</button></form>`,
    bill: () => `<h3>Tagihan baru</h3><form data-f="bill"><label>Nama tagihan<input id="bn" name="name" required maxlength="40" placeholder="Wifi"></label><div class="duo"><label>Nominal<input id="ba" name="amount" required placeholder="275rb"></label><label>Tiap tanggal<input id="bd" name="day" type="number" inputmode="numeric" min="1" max="31" required placeholder="20"></label></div><button class="btn p w">Simpan tagihan</button></form>${D.bills.length ? `<div class="rows">${D.bills.map((b) => `<div class="line">${chip3d(billArt(b.name))}<span class="g"><b>${esc(b.name)}</b><br><span class="mute">${rp(b.amount)}, tanggal ${b.day}</span></span>${iconAct("delBill", b.id, "trash-2", "Hapus tagihan " + b.name)}</div>`).join("")}</div>` : ""}`,
    bujet: () => `<h3>Uang belanja sebulan</h3><form data-f="bujet"><label>Total di luar tagihan<input id="bt" name="total" required autocomplete="off" placeholder="3jt" value="${dailyBudget() ? rp(dailyBudget()) : ""}"><small>${DAILY_NOTE}</small></label><button class="btn p w">Simpan</button></form>`,
    atur: () => `<h3>Pengaturan</h3>
      <form data-f="names"><label>Siapa yang mencatat?<input id="nm" name="names" required autocomplete="off" value="${esc(D.names.join(", "))}"><small>Pisahkan dengan koma, paling banyak tiga nama.</small></label><button class="btn w">Simpan nama</button></form>
      ${open("bujet", "", I("mail") + "Uang belanja sebulan", "btn w")}
      <div class="h">Cadangan</div>
      <p class="mute">Catatan hanya ada di browser ini. Kalau data browser dihapus atau HP hilang, catatannya ikut hilang. ${D.savedAt ? `Cadangan terakhir: ${softDate(D.savedAt)}.` : "Belum pernah dicadangkan."}</p>
      <div class="menu">${act("backup", "", I("download") + "Unduh cadangan", "btn")}${open("pulih", "", I("upload") + "Pulihkan dari cadangan", "btn")}${act("csv", "", I("chart-column") + "Unduh untuk Excel", "btn")}</div>
      <div class="h">Aplikasi</div>
      ${isApp() ? `<p class="mute">Dompet sudah terpasang.</p>` : `<p class="mute">Dompet terbuka tanpa kolom alamat dan bisa dipakai tanpa internet.</p>${act("install", "", I("install") + "Pasang aplikasi Dompet", "btn p w")}`}
      <div class="menu"><a class="btn" href="/">${I("house")}Ke web Anak Tangga Q</a>${open("hapus", "", I("trash-2") + "Hapus semua data", "btn danger")}</div>`,
    pulih: () => `<h3>Pulihkan dari cadangan</h3><p class="mute">Pilih berkas dompet-cadangan yang pernah diunduh.${D.ready && !D.sample && D.tx.length ? " Catatan yang ada sekarang akan diganti." : ""}</p><label>Berkas cadangan<input id="bf" type="file" accept=".json,application/json" data-file="restore"></label>`,
    pasang() {
      const [why, steps] = installSteps(), move = APPLE && !IN_APP && D.ready && !D.sample && D.tx.length;
      return `<div class="center">${art("dompet", 76)}<h3>Pasang aplikasi Dompet</h3></div>${why ? `<p>${why}</p>` : ""}<ol>${steps.map((x) => `<li>${x}</li>`).join("")}</ol>${move ? `<p class="mute">Aplikasi yang dipasang mulai dari kosong. Unduh cadangan dulu, lalu pilih “Pulihkan” di aplikasinya supaya ${D.tx.length} catatanmu ikut pindah.</p>${act("backup", "", I("download") + "Unduh cadangan", "btn w")}` : ""}`;
    },

    hapus: () => `<h3>Hapus semua data?</h3><p>${D.tx.length} catatan, ${D.goals.length} target, dan ${D.bills.length} tagihan akan hilang dari HP ini. Unduh cadangan dulu kalau masih dibutuhkan.</p>${act("backup", "", I("download") + "Unduh cadangan", "btn w")}${act("wipe", "", I("trash-2") + "Ya, hapus semua", "btn w danger")}`,
    copy: (value) => `<h3>Salin dari sini</h3><textarea id="cp" rows="9" readonly aria-label="Teks untuk disalin">${esc(value)}</textarea><p class="mute">Browser menolak menyalin otomatis. Tekan lama teksnya, lalu pilih Salin.</p>`,
  };

  /* ---------- Aksi ---------- */
  const splitBudget = (total) => { for (const c of DAILY) D.budget[c] = Math.floor(total * SHARE[c] / 1000) * 1000; D.budget.dapur += total - dailyBudget(); };
  const readNames = (value) => [...new Set(String(value || "").split(/,|&|\bdan\b/i).map((n) => text(n, 14)).filter(Boolean))].slice(0, 3);
  const setNames = (names) => { D.names = names; if (!names.includes(D.who)) D.who = names[0]; };
  const download = (name, body, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const unread = (example) => ({ toast: `Nominalnya belum terbaca, misalnya ${example}`, keep: true });
  const ACT = {
    mulai(f) {
      const total = money(f.total); if (f.total.trim() && !total) return unread("3jt");
      const names = readNames(f.names); D = emptyData(); D.ready = true; D.start = dayKey(); if (names.length) setNames(names); if (total) splitBudget(total);
      navigator.storage?.persist?.().catch(() => {}); // minta browser tidak membersihkan catatan
      return { fresh: true, toast: "Siap. Tulis pengeluaran pertama di bawah", focus: "say" };
    },
    contoh() { D = sampleData(); return { fresh: true }; },
    mulaiSendiri() { D = emptyData(); localStorage.removeItem(KEY); tab = "catat"; return { fresh: true }; },
    quick(v) { return this.add({ say: v }); },
    add(f) { const items = parse(f.say); if (!items.length) return unread("bakso 15rb"); items.forEach((t) => D.tx.unshift({ ...t, id: uid(), who: D.who })); return { toast: items.length > 1 ? `${items.length} catatan tersimpan` : `${items[0].note} ${rp(items[0].amount)} tersimpan`, undo: true, focus: f.typed ? "say" : null }; },
    who(v) { D.who = v; },
    delTx(v) { D.tx = D.tx.filter((t) => t.id !== v); D.bills.forEach((b) => { if (b.tx === v) b.paid = ""; }); return { toast: "Catatan dihapus", undo: true }; },
    editTx(f) {
      const t = D.tx.find((x) => x.id === f.id), amount = whole(money(f.amount)), moved = t.cat !== f.cat;
      if (!amount) return unread("15rb");
      Object.assign(t, { note: text(f.note) || t.note, amount, date: isDate(f.date) ? f.date : t.date, cat: f.cat });
      const word = moved && t.note.toLowerCase().split(/[^a-z]+/).find((w) => w.length > 2);
      if (word) D.learned[word] = t.cat;
      return { toast: word ? `Diingat: ${word} masuk ${CATS[t.cat][0]}` : "Perubahan disimpan", undo: true };
    },
    limit(f) { const n = money(f.n); if (f.n.trim() && !n && !/^\D*0+$/.test(f.n)) return unread("500rb"); D.budget[f.cat] = whole(n); return { toast: n ? `Bujet ${CATS[f.cat][0]} ${rp(n)}` : `Bujet ${CATS[f.cat][0]} dikosongkan`, undo: true }; },
    bujet(f) { const n = money(f.total); if (!n) return unread("3jt"); splitBudget(whole(n)); return { toast: "Uang belanja dibagi ke amplop", undo: true }; },
    pay(v) { const b = D.bills.find((x) => x.id === v), m = nowMonth(); if (b.paid === m) { b.paid = ""; D.tx = D.tx.filter((t) => t.id !== b.tx); return { toast: `${b.name} batal lunas`, undo: true }; } b.paid = m; b.tx = uid(); D.tx.unshift({ id: b.tx, note: b.name, amount: b.amount, cat: "tagihan", who: D.who, date: dayKey() }); return { toast: `${b.name} lunas dan sudah tercatat`, undo: true }; },
    bill(f) { if (!money(f.amount)) return unread("275rb"); D.bills.push({ id: uid(), name: text(f.name, 40) || "Tagihan", amount: whole(money(f.amount)), day: Math.min(31, Math.max(1, whole(f.day))), paid: "" }); return { toast: "Tagihan ditambahkan", undo: true }; },
    delBill(v) { D.bills = D.bills.filter((b) => b.id !== v); return { toast: "Tagihan dihapus", undo: true, stay: true }; },
    goal(f) { if (!money(f.goal)) return unread("850rb"); D.goals.push({ id: uid(), name: text(f.name, 40) || "Target", now: whole(money(f.now)), goal: whole(money(f.goal)) }); return { toast: "Target ditambahkan", undo: true }; },
    save(v) { const [id, n] = v.split("|"), g = D.goals.find((x) => x.id === id), was = g.now; g.now = whole(g.now + Number(n)); return { toast: Number(n) < 0 ? `${g.name} berkurang ${rp(was - g.now)}` : was < g.goal && g.now >= g.goal ? `Target ${g.name} tercapai!` : `${g.name} bertambah ${rp(Number(n))}`, undo: true }; },
    saveAny(f) { return money(f.n) ? this.save(`${f.id}|${f.way === "-" ? -money(f.n) : money(f.n)}`) : unread("35rb"); },
    delGoal(v) { D.goals = D.goals.filter((g) => g.id !== v); return { toast: "Target dihapus", undo: true }; },
    names(f) { const names = readNames(f.names); if (!names.length) return { toast: "Tulis minimal satu nama", keep: true }; setNames(names); return { toast: "Nama disimpan", undo: true }; },
    month(v) { const [y, m] = month.split("-").map(Number); month = dayKey(new Date(y, m - 1 + Number(v), 1)).slice(0, 7); return { fresh: true }; },
    copy() { const items = monthTx(month), cats = POCKETS.map((c) => [CATS[c][0], spent(c, month)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]); return { copy: `Pengeluaran ${toDate(month + "-01").toLocaleDateString("id-ID", { month: "long", year: "numeric" })}\nKeluar: ${rp(outgo(items))}\n` + cats.map((x) => `- ${x[0]}: ${rp(x[1])}`).join("\n") }; },
    backup() { D.savedAt = dayKey(); download(`dompet-cadangan-${dayKey()}.json`, JSON.stringify({ app: "atq-dompet", ...D }), "application/json"); return { toast: "Cadangan diunduh. Simpan di tempat aman", stay: true }; },
    csv() {
      const cell = (x) => { const s = String(x); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; }; // awalan rumus dinetralkan
      const rows = [...D.tx].sort((a, b) => a.date.localeCompare(b.date)).map((t) => [cell(t.date), cell(t.note), cell(CATS[t.cat][0]), t.cat === "masuk" ? "" : t.amount, t.cat === "masuk" ? t.amount : "", cell(t.who)].join(";"));
      download(`dompet-${dayKey()}.csv`, "\uFEFF" + ["Tanggal;Catatan;Kategori;Keluar;Masuk;Dicatat", ...rows].join("\r\n"), "text/csv"); return { toast: "Berkas Excel diunduh", stay: true };
    },
    async restore(file) {
      let raw; try { raw = JSON.parse(await file.text()); } catch {}
      if (raw?.app !== "atq-dompet") return { toast: "Ini bukan berkas cadangan Dompet", keep: true };
      D = { ...tidy(raw), ready: true }; tab = "catat"; return { fresh: true, toast: `${D.tx.length} catatan dipulihkan`, undo: true };
    },
    wipe() { D = emptyData(); localStorage.removeItem(KEY); tab = "catat"; return { fresh: true, toast: "Semua data dihapus", undo: true }; },
    async install() {
      if (!installer) return { keep: true, sheet: "pasang" };
      const p = installer; installer = null; await p.prompt();
      if ((await p.userChoice)?.outcome === "accepted") justInstalled = true;
    },
  };

  /* ---------- Mesin layar ---------- */
  const place = () => $("toast").classList.toggle("low", !sheet);
  function toast(message, undo) {
    $("toast").innerHTML = `<span>${esc(message)}</span>${undo ? `<button type="button" id="undo">Urungkan</button>` : ""}`; place();
    $("app").style.setProperty("--low", $("app").clientHeight - $("dock").offsetTop + 10 + "px");
    $("toast").classList.add("on"); clearTimeout(timer); timer = setTimeout(() => $("toast").classList.remove("on"), undo ? 5000 : 2800);
  }
  const keyOf = (el) => el?.id ? "#" + el.id : el?.dataset?.a ? `[data-a="${el.dataset.a}"][data-v="${CSS.escape(el.dataset.v)}"]` : el?.dataset?.s ? `[data-s="${el.dataset.s}"][data-v="${CSS.escape(el.dataset.v)}"]` : null;
  function render(fresh) {
    const screen = $("screen"), y = screen.scrollTop, focus = $("app").contains(document.activeElement) ? keyOf(document.activeElement) : null, side = screen.querySelector(".hscroll")?.scrollLeft || 0, draft = $("say")?.value || "";
    screen.innerHTML = VIEW[D.ready ? tab : "mulai"](); screen.classList.toggle("in", !!fresh); screen.scrollTop = fresh ? 0 : y;
    const strip = screen.querySelector(".hscroll"); if (strip && !fresh) strip.scrollLeft = side;
    $("dock").innerHTML = D.ready ? DOCK[tab]?.() || "" : "";
    if (draft && $("say")) { $("say").value = draft; $("preview").innerHTML = LIVE.preview(draft); }
    $("tabs").hidden = !D.ready;
    $("tabs").innerHTML = TABS.map(([id, name, icon]) => `<button type="button" data-tab="${id}" aria-current="${id === tab}">${I(icon)}${name}</button>`).join("");
    if (sheet) $("sheetBody").innerHTML = SHEET[sheet[0]](sheet[1]);
    if (focus && !fresh) (sheet ? $("sheetBody") : $("app")).querySelector(focus)?.focus({ preventScroll: true });
    save();
  }
  const freeze = (on) => { for (const id of ["screen", "dock", "tabs"]) $(id).inert = on; };
  function showSheet(name, value) {
    if (!sheet) opener = keyOf(document.activeElement);
    sheet = [name, value]; place(); $("sheetBody").innerHTML = SHEET[name](value); $("veil").hidden = false;
    $("sheet").classList.remove("in"); void $("sheet").offsetWidth; $("sheet").classList.add("in"); $("sheet").scrollTop = 0;
    $("sheet").setAttribute("aria-label", $("sheetBody").querySelector("h3")?.textContent || "Detail");
    freeze(true); $("closeSheet").focus({ preventScroll: true });
  }
  function hideSheet() {
    if (!sheet) return;
    sheet = null; place(); $("veil").hidden = true; freeze(false);
    if (opener) $("app").querySelector(opener)?.focus({ preventScroll: true });
  }
  async function run(name, value) {
    const state = JSON.stringify(D), res = (await ACT[name](value)) || {};
    if (res.copy) { try { await navigator.clipboard.writeText(res.copy); toast("Tersalin, tinggal tempel di WhatsApp"); } catch { showSheet("copy", res.copy); $("cp").select(); } return; }
    if (res.undo) before = state; else if (JSON.stringify(D) !== state) { before = null; $("toast").classList.remove("on"); }
    if (!res.keep) { if (name === "add" && $("say")) $("say").value = ""; if (!res.stay) hideSheet(); render(res.fresh); }
    if (res.sheet) showSheet(res.sheet, "");
    if (res.toast) toast(res.toast, res.undo);
    if (res.focus) $(res.focus)?.focus({ preventScroll: true });
  }

  $("closeSheet").innerHTML = I("x");
  $("app").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab],[data-a],[data-s],#closeSheet,#undo");
    if (!t) { if (e.target === $("veil")) hideSheet(); return; }
    if (t.id === "closeSheet") return hideSheet();
    if (t.id === "undo") { if (before) { D = JSON.parse(before); before = null; hideSheet(); render(!D.ready); } $("toast").classList.remove("on"); return; }
    if (t.dataset.tab) { tab = t.dataset.tab; month = nowMonth(); $("toast").classList.remove("on"); render(true); $("tabs").querySelector("[aria-current=true]").focus({ preventScroll: true }); return; }
    if (t.dataset.s) return showSheet(t.dataset.s, t.dataset.v);
    run(t.dataset.a, t.dataset.v);
  });
  $("app").addEventListener("submit", (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (e.submitter?.name) f[e.submitter.name] = e.submitter.value; f.typed = true; run(e.target.dataset.f, f); });
  $("app").addEventListener("input", (e) => { if (e.target.dataset.live) $(e.target.dataset.live).innerHTML = LIVE[e.target.dataset.live](e.target.value); });
  $("app").addEventListener("change", (e) => { if (e.target.dataset.file && e.target.files[0]) run(e.target.dataset.file, e.target.files[0]); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") hideSheet(); });
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installer = e; });
  addEventListener("appinstalled", () => { installer = null; justInstalled = true; render(false); });
  // Dompet dibuka di dua tab, atau ganti hari saat masih terbuka
  addEventListener("storage", (e) => { if (e.key === KEY) { before = null; hideSheet(); load(); render(false); } });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && today !== dayKey()) { today = dayKey(); month = nowMonth(); if (!sheet) render(false); } });

  /* ---------- Scroll dan papan ketik di HP ---------- */
  // Halamannya sendiri tidak pernah bergeser. Yang bergulir hanya isi layar, panel, dan deretan kartu.
  let tallest = 0, wide = 0, touch = null;
  function fit() {
    const v = window.visualViewport, app = $("app"), h = v ? v.height : innerHeight;
    if (touch || (v && v.scale > 1.01)) return; // jari masih menempel, atau layar sedang diperbesar
    if (innerWidth !== wide) { wide = innerWidth; tallest = 0; }
    tallest = Math.max(tallest, h, innerHeight);
    const typing = h < tallest * .75 && !!document.activeElement?.matches("input,textarea");
    app.classList.toggle("typing", typing);
    app.style.height = typing ? h + "px" : ""; app.style.top = typing && v ? v.offsetTop + "px" : "";
    if (!typing && (scrollX || scrollY)) scrollTo(0, 0);
  }
  const canMove = (from, dx, dy) => {
    const flat = Math.abs(dx) > Math.abs(dy);
    for (let el = from; el && el !== $("app"); el = el.parentElement) {
      const style = getComputedStyle(el), room = flat ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight, at = flat ? el.scrollLeft : el.scrollTop, d = flat ? dx : dy;
      if (room > 1 && /auto|scroll/.test(flat ? style.overflowX : style.overflowY)) return d > 0 ? at > 0 : at < room - 1;
      if (el.matches("input:not([type=file]),textarea") && flat) return true; // menggeser kursor
    }
    return false;
  };
  addEventListener("touchstart", (e) => { touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, ok: null } : { ok: true }; }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (!touch || touch.ok || e.touches.length > 1) return;
    const dx = e.touches[0].clientX - touch.x, dy = e.touches[0].clientY - touch.y;
    if (touch.ok === null && (dx || dy)) touch.ok = canMove(e.target, dx, dy); // diputuskan sekali di awal gerakan
    if (!touch.ok && e.cancelable) e.preventDefault();
  }, { passive: false });
  for (const name of ["touchend", "touchcancel"]) addEventListener(name, (e) => { if (!e.touches.length) { touch = null; setTimeout(fit, 60); } }, { passive: true });
  for (const [target, name] of [[window, "resize"], [window, "orientationchange"], [window, "scroll"], [window.visualViewport, "resize"], [window.visualViewport, "scroll"]]) target?.addEventListener(name, fit);
  for (const name of ["focusin", "focusout"]) addEventListener(name, () => setTimeout(fit, 120));
  fit();

  load(); render(true);
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
