// Seluruh isi menu dipadatkan ke dalam alamat QR, jadi tidak perlu server. Dipakai pembuat menu dan halaman pelanggan.
// Bentuk: [versi, nama, whatsapp, catatan, [[kategori, [[nama, harga, keterangan, habis], ...]], ...]]
const B64 = { enc: (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), dec: (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)) };
const kodeMenu = (d) => {
  const kat = [...new Set(d.menu.map((x) => x.kategori))];
  const data = [1, d.usaha.nama, phone(d.usaha.hp), d.usaha.catatan, kat.map((k) => [k, d.menu.filter((x) => x.kategori === k).map((x) => (x.habis ? [x.nama, x.harga, x.ket, 1] : x.ket ? [x.nama, x.harga, x.ket] : [x.nama, x.harga]))])];
  return B64.enc(fflate.deflateSync(fflate.strToU8(JSON.stringify(data)), { level: 9 }));
};
// Isi alamat bisa dibuat siapa saja, jadi semuanya diperiksa dan dipotong di sini
function bacaMenu(hash) {
  try {
    const [code, meja] = hash.replace(/^#/, "").split("."), raw = B64.dec(code);
    if (raw.length > 6000) return null;
    const d = JSON.parse(fflate.strFromU8(fflate.inflateSync(raw, { out: new Uint8Array(60000) }).filter((x) => x)));
    if (d[0] !== 1 || !Array.isArray(d[4])) return null;
    return { nama: text(d[1], 40), hp: phone(text(d[2], 20)), catatan: text(d[3], 160), meja: /^\d{1,3}$/.test(meja || "") ? meja : "", menu: d[4].slice(0, 40).map((k) => ({ nama: text(k[0], 30), isi: (Array.isArray(k[1]) ? k[1] : []).slice(0, 200).map((x) => ({ nama: text(x[0], 60), harga: whole(x[1]), ket: text(x[2], 120), habis: x[3] === 1 })) })) };
  } catch { return null; }
}
