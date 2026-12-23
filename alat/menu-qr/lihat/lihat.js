// Halaman yang dibuka pelanggan setelah memindai QR. Semua isi datang dari alamat, tidak ada yang dikirim ke server.
let M = bacaMenu(location.hash), cart = {}, order = { nama: "", catatan: "", meja: M?.meja || "" };
const all = () => M.menu.flatMap((k, i) => k.isi.map((x, j) => ({ ...x, key: i + "-" + j })));
const chosen = () => all().filter((x) => cart[x.key]);
const totalOf = () => sum(chosen(), (x) => x.harga * cart[x.key]);
const step = (x) => `<span class="stepper2">${cart[x.key] ? `<button data-n="-1" data-k="${x.key}" aria-label="Kurangi ${esc(x.nama)}">${I("minus")}</button><b>${cart[x.key]}</b>` : ""}<button class="plus" data-n="1" data-k="${x.key}" aria-label="Tambah ${esc(x.nama)}">${I("plus")}</button></span>`;
const can = () => /^62\d{8,13}$/.test(M.hp);
const message = () => `Halo ${M.nama}, saya mau pesan${order.meja ? ` untuk *meja ${order.meja}*` : ""}.\n\n${chosen().map((x) => `${cart[x.key]}× ${x.nama}, ${rp(x.harga * cart[x.key])}`).join("\n")}\n\n*Total ${rp(totalOf())}*${order.nama ? `\nAtas nama: ${order.nama}` : ""}${order.catatan ? `\nCatatan: ${order.catatan}` : ""}`;
function draw() {
  if (!M) { $("screen").innerHTML = emptyBox("piring", "Menu tidak terbaca", "QR atau tautannya tidak lengkap. Coba pindai ulang, atau tanya ke tempat makannya."); return; }
  document.title = "Menu " + M.nama;
  $("screen").innerHTML = `<div class="hello"><h2>${M.meja ? `<small>Meja ${M.meja}</small>` : ""}${esc(M.nama)}</h2></div>${M.catatan ? `<p class="mute">${esc(M.catatan)}</p>` : ""}${M.menu.length > 1 ? `<nav class="hscroll" aria-label="Kelompok menu">${M.menu.map((k, i) => `<button class="seg" data-go="${i}">${esc(k.nama)}</button>`).join("")}</nav>` : ""}` +
    M.menu.map((k, i) => `<section id="k${i}"><div class="h">${esc(k.nama)}</div><div class="card rows">${k.isi.map((x, j) => { const y = { ...x, key: i + "-" + j }; return `<div class="line ${x.habis ? "habis" : ""}"><span class="g"><b>${esc(x.nama)}</b>${x.ket ? `<br><span class="mute">${esc(x.ket)}</span>` : ""}<br>${rp(x.harga)}</span>${x.habis ? tag("Habis") : can() ? step(y) : ""}</div>`; }).join("")}</div></section>`).join("") + `<footer>Isi menu dan harga dari ${esc(M.nama)}.<br>Dibuat dengan Menu QR.</footer>`;
  const n = sum(chosen(), (x) => cart[x.key]); $("dock").hidden = !n;
  $("dock").innerHTML = n ? `<button class="btn p" id="lihat"><span>Lihat pesanan (${n})</span><span>${rp(totalOf())}</span></button>` : "";
}
function drawSheet() {
  if (!chosen().length) return close();
  $("sheetBody").innerHTML = `<h3>Pesananmu</h3><div class="card rows">${chosen().map((x) => `<div class="line"><span class="g"><b>${esc(x.nama)}</b><br><span class="mute">${rp(x.harga * cart[x.key])}</span></span>${step(x)}</div>`).join("")}${info("Total", rp(totalOf()))}</div>
    ${field.text("nama", "Nama", order.nama, { max: 40 })}${M.meja ? "" : field.text("meja", "Nomor meja", order.meja, { max: 10, ph: "Kosongkan kalau dibawa pulang" })}${field.long("catatan", "Catatan", order.catatan, { max: 200, rows: 2, ph: "Tidak pedas, es sedikit" })}
    <a class="btn wa" id="kirim" target="_blank" rel="noopener" href="${esc(waLink(M.hp, message()))}">${I("send")}Kirim pesanan lewat WhatsApp</a><p class="mute">WhatsApp akan terbuka dengan pesan yang sudah terisi. Pesanan baru masuk setelah kamu menekan kirim, dan pembayaran langsung ke tempat makannya.</p>`;
}
function close() { $("veil").hidden = true; $("screen").inert = false; $("lihat")?.focus(); }
$("closeSheet").innerHTML = I("x");
addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (e.target === $("veil")) return close(); if (!t) return;
  if (t.id === "closeSheet") return close();
  if (t.id === "lihat") { $("veil").hidden = false; $("screen").inert = true; drawSheet(); return $("closeSheet").focus({ preventScroll: true }); }
  if (t.dataset.go) return $("k" + t.dataset.go).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  if (t.dataset.k) { const k = t.dataset.k, side = document.querySelector("#screen .hscroll")?.scrollLeft || 0; cart[k] = Math.min(99, Math.max(0, (cart[k] || 0) + Number(t.dataset.n))); const inSheet = !!t.closest("#sheet"); draw(); const nav = document.querySelector("#screen .hscroll"); if (nav) nav.scrollLeft = side; if (inSheet) drawSheet(); (inSheet ? $("sheetBody") : $("screen")).querySelector(`[data-k="${k}"].plus`)?.focus({ preventScroll: true }); }
});
addEventListener("input", (e) => { if (e.target.name in order) { order[e.target.name] = text(e.target.value, 200); $("kirim").href = waLink(M.hp, message()); } });
addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
addEventListener("hashchange", () => { M = bacaMenu(location.hash); cart = {}; order.meja = M?.meja || ""; close(); draw(); });
draw();
