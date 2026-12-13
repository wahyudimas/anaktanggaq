#!/usr/bin/env node
// Membuat kode akses Lembar Kiko Online (membuka Hari 11-30 dan bonus di /lembar-kiko/).
// Pemakaian:  node tools/make-kiko-code.js [jumlah]
// Kode (KIKO-XXXX) dikirim ke pembeli, misalnya ditulis di catatan/halaman terima kasih produk Lynk.
// Tempel hash yang dicetak ke array "codes" di lembar-kiko/config.js. Hanya hash yang masuk repo.
const crypto = require("crypto"), fs = require("fs"), path = require("path");
const count = parseInt(process.argv[2] || "1", 10);
const cfg = fs.readFileSync(path.join(__dirname, "../lembar-kiko/config.js"), "utf8");
const salt = (cfg.match(/salt:\s*"([^"]*)"/) || [, ""])[1];
const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const rnd = (n) => Array.from(crypto.randomBytes(n), (b) => A[b % A.length]).join("");
for (let i = 0; i < count; i++) {
  const code = `KIKO-${rnd(4)}`;
  const h = crypto.createHash("sha256").update(salt + code.replace(/[^A-Z0-9]/g, "")).digest("hex");
  console.log(`${code}    "${h}",`);
}
