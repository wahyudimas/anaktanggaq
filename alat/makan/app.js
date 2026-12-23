// Rencana Makan: 30 hari menu rumahan, bisa ditukar, dengan daftar belanja mingguan.
const PANTANG = [["ikan", "Ikan"], ["udang", "Udang"], ["telur", "Telur"], ["susu", "Susu"], ["kacang", "Kacang tanah"], ["kedelai", "Tahu dan tempe"], ["gandum", "Tepung terigu, roti"], ["ayam", "Ayam"], ["sapi", "Daging sapi"], ["pedas", "Makanan pedas"]];
const BANK = { pagi: PAGI, lauk: LAUK, sayur: SAYUR, lauk2: LAUK, sayur2: SAYUR, cemil: CEMIL };
const WAKTU = [["pagi", "Sarapan", ["pagi"]], ["siang", "Makan siang", ["lauk", "sayur"]], ["cemil", "Camilan", ["cemil"]], ["malam", "Makan malam", ["lauk2", "sayur2"]]];
const SLOT = { pagi: "Sarapan", lauk: "Lauk siang", sayur: "Sayur siang", lauk2: "Lauk malam", sayur2: "Sayur malam", cemil: "Camilan" };
const boleh = (x) => !x.t.some((t) => D.pantang[t]), opsi = (slot) => { const l = BANK[slot].filter(boleh); return l.length ? l : null; };
const get = (hari, slot) => BANK[slot].find((x) => x.id === D.hari[hari]?.[slot]);
const mulaiHari = () => gap(D.mulai, dayKey()), posisi = () => Math.min(29, Math.max(0, mulaiHari()));
const orang = () => Math.max(.5, D.orang + D.anak / 2); // anak dihitung setengah porsi
const NASI = 75; // gram beras per orang sekali makan
// Urutan dipilih supaya menu yang sama tidak berdekatan
function susun() {
  const seed = Math.floor(Math.random() * 997); D.hari = [];
  for (let d = 0; d < 30; d++) {
    const row = { selesai: {} }, used = new Set();
    Object.keys(SLOT).forEach((slot, si) => {
      const list = opsi(slot); if (!list) { row[slot] = ""; return; }
      const recent = new Set(); for (let b = 1; b <= Math.min(6, Math.floor(list.length / 2.5)); b++) { const h = D.hari[d - b]; if (h) [slot, slot.endsWith("2") ? slot.slice(0, -1) : slot + "2"].forEach((s) => recent.add(h[s])); }
      const order = list.slice().sort((a, b) => rank(a.id, d, si, seed) - rank(b.id, d, si, seed));
      const first = LAUK.find((x) => x.id === row.lauk), kind = (x) => x.t[0];
      row[slot] = (order.find((x) => !recent.has(x.id) && !used.has(x.id) && !(slot === "lauk2" && first && kind(first) === kind(x))) || order.find((x) => !used.has(x.id)) || order[0]).id; used.add(row[slot]);
    });
    D.hari.push(row);
  }
}
function rank(id, d, s, seed) { let h = seed + d * 131 + s * 17; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; }
const isi = (from, to) => { const t = {}; for (let d = from; d <= to; d++) Object.keys(SLOT).forEach((slot) => { const x = get(d, slot); if (x) Object.entries(x.b).forEach(([b, n]) => { t[b] = (t[b] || 0) + n * orang(); }); }); t.beras = (t.beras || 0) + NASI * 2 * orang() * (to - from + 1); return t; };
const jumlah = (b, n) => { const u = BAHAN[b][1]; if (u === "g" || u === "ml") return n >= 1000 ? `${nf(Math.ceil(n / 100) / 10, 1)} ${u === "g" ? "kg" : "liter"}` : `${nf(Math.ceil(n / 10) * 10)} ${u}`; return `${nf(Math.ceil(n))} ${u}`; };
const minggu = () => [Math.min(4, Number(U.minggu)) * 7, Math.min(29, Number(U.minggu) * 7 + 6)];
const kelompok = () => { const t = isi(...minggu()), g = {}; Object.entries(t).forEach(([b, n]) => (g[BAHAN[b][2]] ||= []).push([b, n])); return ["Lauk", "Sayur", "Buah", "Pokok", "Bumbu"].filter((k) => g[k]).map((k) => [k, g[k]]); };
const kunci = (b) => `m${U.minggu}-${b}`;

jalankan({
  id: "makan", nama: "Rencana Makan", gambar: "salad", kalimat: "Tidak perlu bingung masak apa. Menu 30 hari dan belanjaannya sudah tersusun.",
  tabs: [["hari", "Menu", "utensils"], ["bulan", "30 hari", "calendar-days"], ["belanja", "Belanja", "shopping-basket"]],
  ui: { hari: "", minggu: "0" },
  skema: { mulai: "d", orang: "n", anak: "n", pantang: { "*": "b" }, hari: [{ pagi: "t4", lauk: "t4", sayur: "t4", lauk2: "t4", sayur2: "t4", cemil: "t4", selesai: { "*": "b" } }], beli: { "*": "b" }, catatan: "t400" },
  kosong: () => ({ orang: 2 }),
  awal: () => field.two(field.num("orang", "Orang dewasa", 2, { req: 1 }), field.num("anak", "Anak", 0, { zero: 1, small: "Setengah porsi" })) + `<fieldset><legend>Yang tidak dimakan</legend><div class="opts">${PANTANG.map(([k, l]) => `<label class="opt"><input type="checkbox" name="p_${k}" value="1"><span>${l}</span></label>`).join("")}</div><small>Hanya melihat bahan utama. Untuk alergi, tetap baca label bumbu dan kecap.</small></fieldset>`,
  mulai(f) { D.mulai = dayKey(); D.orang = Math.min(30, whole(num(f.orang))); D.anak = Math.min(30, whole(num(f.anak))); PANTANG.forEach(([k]) => { D.pantang[k] = !!f["p_" + k]; }); if (!D.orang && !D.anak) D.orang = 1; susun(); },
  siap: "Menu 30 hari sudah tersusun",
  contoh() { const old = D; D = { ...tidy({ hari: [{}] }, {}), mulai: daysAgo(2), orang: 2, anak: 1, pantang: { pedas: true }, hari: [] }; susun(); D.hari.forEach((h, i) => { h.selesai = i < 2 ? { pagi: true, siang: true, malam: true } : {}; }); const c = { ...D }; D = old; return c; },
  layar: {
    hari() {
      const d = U.hari === "" ? posisi() : Number(U.hari), k = plusDays(D.mulai, d), over = mulaiHari() > 29 && U.hari === "";
      return head("Menu") + (over ? `<div class="note">Rencana 30 harinya sudah selesai. ${act("ulang", "", I("refresh-cw") + "Susun 30 hari baru", "btn s")}</div>` : "") + `<div class="month"><button type="button" data-a="geser" data-v="-1" aria-label="Hari sebelumnya" ${d <= 0 ? "disabled" : ""}>${I("chevron-left")}</button><b>Hari ${d + 1}, ${dayName(k, "long")} ${nearDate(k)}</b><button type="button" data-a="geser" data-v="1" aria-label="Hari berikutnya" ${d >= 29 ? "disabled" : ""}>${I("chevron-right")}</button></div>` +
        WAKTU.map(([w, l, slots]) => { const on = !!D.hari[d]?.selesai?.[w]; return `<div class="card"><div class="h">${l}<button type="button" class="tick ${on ? "on" : ""}" data-a="selesai" data-v="${d}|${w}" aria-pressed="${on}" aria-label="${l} sudah dimakan">${I("check")}</button></div>${slots.map((s) => { const x = get(d, s); return `<div class="line"><button type="button" class="g" data-s="menu" data-v="${d}|${s}"><b>${x ? x.nama : "Belum ada yang cocok"}</b>${x?.ket ? `<br><span class="mute">${x.ket}</span>` : ""}</button>${act("tukar", d + "|" + s, I("refresh-cw"), "sq").replace("<button", `<button aria-label="Tukar ${x ? x.nama : l}"`)}</div>`; }).join("")}${slots.length > 1 ? `<p class="mute">Dengan nasi secukupnya.</p>` : ""}</div>`; }).join("") + `<p class="note">Ini ide menu rumahan umum, bukan diet khusus. Untuk ibu hamil, bayi, alergi berat, atau kondisi kesehatan tertentu, ikuti saran dokter atau ahli gizi.</p>`;
    },
    bulan: () => head("30 hari") + `<div class="card rows">${D.hari.map((h, d) => { const n = Object.values(h.selesai).filter(Boolean).length, k = plusDays(D.mulai, d); return `<button type="button" class="line" data-a="buka" data-v="${d}"><span class="chip3d ini sm ${k === dayKey() ? "aktif" : ""}">${d + 1}</span><span class="g"><b>${get(d, "lauk")?.nama || "Kosong"}</b><br><span class="mute">Malam: ${get(d, "lauk2")?.nama || "kosong"}</span></span><span class="end"><span class="mute">${niceDate(k)}</span>${n ? tag(`${n} dari 4`, "ok") : ""}</span></button>`; }).join("")}</div>${act("cetak", "", I("printer") + "Cetak menu 30 hari", "btn w")}${act("ulang", "", I("refresh-cw") + "Susun ulang mulai hari ini", "btn w")}`,
    belanja() {
      const g = kelompok(), all = g.flatMap((x) => x[1]), got = all.filter(([b]) => D.beli[kunci(b)]).length, [a, b] = minggu();
      return head("Belanja") + seg("minggu", [0, 1, 2, 3, 4].map((n) => [n, n < 4 ? `Minggu ${n + 1}` : "2 hari terakhir"])) + hero(`Hari ${a + 1} sampai ${b + 1}`, `${got} <small>dari ${all.length} bahan</small>`, `<span>${D.orang} dewasa${D.anak ? `, ${D.anak} anak` : ""}</span>${open_("atur", "", "Ubah", "btn s")}`) +
        g.map(([k, l]) => `<div><div class="h">${k}</div><div class="card rows">${l.map(([x, n]) => `<button type="button" class="line" data-a="beli" data-v="${kunci(x)}" aria-pressed="${!!D.beli[kunci(x)]}"><span class="tick">${I("check")}</span><b class="g">${BAHAN[x][0]}</b><span class="mute">${jumlah(x, n)}</span></button>`).join("")}</div></div>`).join("") + act("salin", "", I("copy") + "Salin daftar belanja", "btn w") + `<p class="mute">Jumlahnya perkiraan. Cek dulu isi kulkas, dan beli ikan atau sayur hijau dua kali seminggu supaya tetap segar.</p>`;
    },
  },
  panel: {
    menu(v) { const [d, s] = v.split("|"), x = get(d, s); if (!x) return `<h3>Belum ada yang cocok</h3><p>Pantangannya terlalu banyak untuk ${SLOT[s].toLowerCase()} di daftar ini. Kurangi pantangan di Pengaturan.</p>`; return `<h3>${x.nama}</h3><p class="mute">Bahan untuk ${D.orang} dewasa${D.anak ? ` dan ${D.anak} anak` : ""}</p><div class="card rows">${Object.entries(x.b).map(([b, n]) => info(BAHAN[b][0], jumlah(b, n * orang()))).join("")}</div>${open_("pilih", v, I("refresh-cw") + "Ganti dengan menu lain", "btn p w")}`; },
    pilih(v) { const [d, s] = v.split("|"); return `<h3>Ganti ${SLOT[s].toLowerCase()}</h3><div class="card rows">${(opsi(s) || []).map((x) => `<button type="button" class="line" data-a="ganti" data-v="${v}|${x.id}"><b class="g">${x.nama}</b>${D.hari[d][s] === x.id ? tag("Sekarang", "p") : ""}</button>`).join("")}</div>`; },
  },
  aksi: {
    geser(v) { const d = (U.hari === "" ? posisi() : Number(U.hari)) + Number(v); U.hari = d === posisi() ? "" : String(Math.min(29, Math.max(0, d))); return { fresh: true }; },
    buka(d) { U.hari = Number(d) === posisi() ? "" : d; tab = "hari"; return { fresh: true }; },
    selesai(v) { const [d, w] = v.split("|"), s = (D.hari[d].selesai ||= {}); s[w] = !s[w]; return { stay: true }; },
    tukar(v) { const [d, s] = v.split("|"), l = opsi(s); if (!l) return { sheet: "menu", value: v }; const other = Object.values(D.hari[d]), i = l.findIndex((x) => x.id === D.hari[d][s]); for (let n = 1; n <= l.length; n++) { const x = l[(i + n + l.length) % l.length]; if (!other.includes(x.id)) { D.hari[d][s] = x.id; break; } } return { toast: "Menu ditukar", undo: true }; },
    ganti(v) { const [d, s, id] = v.split("|"); D.hari[d][s] = id; return { toast: "Menu diganti", undo: true }; },
    beli(k) { D.beli[k] = !D.beli[k]; return { stay: true }; },
    ulang() { D.mulai = dayKey(); D.beli = {}; susun(); D.hari.forEach((h) => { h.selesai = {}; }); U.hari = ""; U.minggu = "0"; return { fresh: true, toast: "Menu baru sudah tersusun", undo: true }; },
    salin: () => ({ copy: `Belanja hari ${minggu()[0] + 1} sampai ${minggu()[1] + 1}\n\n${kelompok().map(([k, l]) => `${k}\n${l.map(([b, n]) => `${D.beli[kunci(b)] ? "✓" : "□"} ${BAHAN[b][0]} ${jumlah(b, n)}`).join("\n")}`).join("\n\n")}`, toast: "Daftar belanja disalin" }),
    cetak: () => printHtml(`<h1>Menu 30 hari</h1><table style="font-size:8.5pt"><tr><th></th><th>Sarapan</th><th>Siang</th><th>Camilan</th><th>Malam</th></tr>${D.hari.map((h, d) => `<tr><td><b>${d + 1}</b><br>${toDate(plusDays(D.mulai, d)).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</td>${WAKTU.map(([, , s]) => `<td>${s.map((x) => get(d, x)?.nama || "").join(", ")}</td>`).join("")}</tr>`).join("")}</table>`),
    atur(f) {
      D.orang = Math.min(30, whole(num(f.orang))); D.anak = Math.min(30, whole(num(f.anak))); if (!D.orang && !D.anak) D.orang = 1;
      PANTANG.forEach(([k]) => { D.pantang[k] = !!f["p_" + k]; }); let n = 0;
      D.hari.forEach((h) => Object.keys(SLOT).forEach((s, i) => { const x = BANK[s].find((y) => y.id === h[s]); if (x && boleh(x)) return; const l = opsi(s); const next = l ? (l.filter((y) => !Object.values(h).includes(y.id))[(n * 7 + i) % Math.max(1, l.length - 2)] || l[n % l.length]).id : ""; if (next !== h[s]) n++; h[s] = next; }));
      return { toast: n ? `${n} menu diganti sesuai pantangan` : "Disimpan", undo: true };
    },
  },
  atur: () => form("atur", field.two(field.num("orang", "Orang dewasa", D.orang, { zero: 1 }), field.num("anak", "Anak", D.anak, { zero: 1, small: "Setengah porsi" })) + `<fieldset><legend>Yang tidak dimakan</legend><div class="opts">${PANTANG.map(([k, l]) => `<label class="opt"><input type="checkbox" name="p_${k}" value="1" ${D.pantang[k] ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></fieldset><p class="mute">Saringan ini hanya melihat bahan utama. Untuk alergi, tetap baca label bumbu dan bahan kemasan.</p>`),
  excel: () => csv("rencana-makan", [["Hari", "Tanggal", "Sarapan", "Lauk siang", "Sayur siang", "Camilan", "Lauk malam", "Sayur malam"], ...D.hari.map((h, d) => [d + 1, plusDays(D.mulai, d), ...["pagi", "lauk", "sayur", "cemil", "lauk2", "sayur2"].map((s) => get(d, s)?.nama || "")])]),
});
