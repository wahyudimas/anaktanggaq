// Bank menu rumahan. Takaran untuk satu orang. Satuan: g, ml, butir, buah, potong, siung, batang, ikat, lembar.
// t: penanda pantangan (ikan, udang, telur, susu, kacang, kedelai, gandum, ayam, sapi, pedas). Santan bukan susu.
const BAHAN = {
  beras: ["Beras", "g", "Pokok"], oat: ["Oat", "g", "Pokok"], kentang: ["Kentang", "g", "Pokok"], singkong: ["Singkong", "g", "Pokok"], ubi: ["Ubi", "g", "Pokok"], jagung: ["Jagung manis", "buah", "Pokok"], roti: ["Roti gandum", "lembar", "Pokok"], bihun: ["Bihun beras", "g", "Pokok"],
  ayam: ["Ayam", "g", "Lauk"], sapi: ["Daging sapi", "g", "Lauk"], kembung: ["Ikan kembung", "g", "Lauk"], lele: ["Ikan lele", "g", "Lauk"], nila: ["Ikan nila", "g", "Lauk"], tuna: ["Ikan tongkol", "g", "Lauk"], teri: ["Teri", "g", "Lauk"], udang: ["Udang", "g", "Lauk"], telur: ["Telur", "butir", "Lauk"], tempe: ["Tempe", "g", "Lauk"], tahu: ["Tahu", "g", "Lauk"], susu: ["Susu", "ml", "Lauk"], kacangtanah: ["Kacang tanah", "g", "Lauk"], kacanghijau: ["Kacang hijau", "g", "Lauk"], kacangmerah: ["Kacang merah", "g", "Lauk"],
  bayam: ["Bayam", "ikat", "Sayur"], kangkung: ["Kangkung", "ikat", "Sayur"], sawi: ["Sawi hijau", "ikat", "Sayur"], wortel: ["Wortel", "g", "Sayur"], buncis: ["Buncis", "g", "Sayur"], kol: ["Kol", "g", "Sayur"], tauge: ["Tauge", "g", "Sayur"], labu: ["Labu siam", "g", "Sayur"], terong: ["Terong", "g", "Sayur"], brokoli: ["Brokoli", "g", "Sayur"], timun: ["Timun", "g", "Sayur"], tomat: ["Tomat", "g", "Sayur"], kacangpanjang: ["Kacang panjang", "g", "Sayur"], melinjo: ["Bahan sayur asem", "g", "Sayur"], pakcoy: ["Pakcoy", "g", "Sayur"], oyong: ["Oyong", "g", "Sayur"], jamur: ["Jamur tiram", "g", "Sayur"], singkongdaun: ["Daun singkong", "ikat", "Sayur"], nangka: ["Nangka muda", "g", "Sayur"],
  pisang: ["Pisang", "buah", "Buah"], pepaya: ["Pepaya", "g", "Buah"], semangka: ["Semangka", "g", "Buah"], jeruk: ["Jeruk", "buah", "Buah"], mangga: ["Mangga", "buah", "Buah"], apel: ["Apel", "buah", "Buah"], melon: ["Melon", "g", "Buah"], nanas: ["Nanas", "g", "Buah"], jambu: ["Jambu biji", "buah", "Buah"], alpukat: ["Alpukat", "buah", "Buah"],
  santan: ["Santan", "ml", "Bumbu"], kecap: ["Kecap manis", "ml", "Bumbu"], tepung: ["Tepung terigu", "g", "Bumbu"], bawang: ["Bawang merah dan putih", "g", "Bumbu"], cabai: ["Cabai", "g", "Bumbu"], bumbu: ["Kunyit, jahe, lengkuas, serai", "g", "Bumbu"], minyak: ["Minyak goreng", "ml", "Bumbu"], asam: ["Asam jawa", "g", "Bumbu"], gulamerah: ["Gula merah", "g", "Bumbu"], bawangdaun: ["Daun bawang dan seledri", "g", "Bumbu"],
};
const M = (id, nama, b, t = "", ket = "") => ({ id, nama, b, t: t ? t.split(" ") : [], ket });
const PAGI = [
  M("p1", "Bubur ayam rumahan", { beras: 50, ayam: 50, bawangdaun: 5, bawang: 5 }, "ayam"),
  M("p2", "Roti telur dan tomat", { roti: 2, telur: 1, tomat: 50, minyak: 5 }, "gandum telur"),
  M("p3", "Nasi uduk telur dadar", { beras: 65, santan: 40, telur: 1, timun: 50, bawang: 5 }, "telur"),
  M("p4", "Oat pisang", { oat: 40, susu: 150, pisang: 1 }, "susu"),
  M("p5", "Lontong sayur labu", { beras: 60, labu: 80, santan: 50, tahu: 50, bawang: 10, bumbu: 5 }, "kedelai"),
  M("p6", "Nasi goreng sayur telur", { beras: 65, telur: 1, wortel: 30, sawi: .25, kecap: 5, bawang: 10, minyak: 8 }, "telur"),
  M("p7", "Kentang kukus dan telur rebus", { kentang: 200, telur: 1, tomat: 50 }, "telur"),
  M("p8", "Bubur kacang hijau", { kacanghijau: 45, santan: 50, gulamerah: 20 }, "", "Gulanya bisa dikurangi"),
  M("p9", "Bihun goreng sayur", { bihun: 60, kol: 40, wortel: 30, bawang: 10, minyak: 8, kecap: 5 }),
  M("p10", "Nasi tempe orek", { beras: 65, tempe: 60, kecap: 10, bawang: 5, minyak: 8, timun: 40 }, "kedelai"),
  M("p11", "Ubi kukus dan pisang", { ubi: 200, pisang: 1 }),
  M("p12", "Pecel sayur", { beras: 65, kacangtanah: 25, tauge: 40, kangkung: .25, kacangpanjang: 40, gulamerah: 5, cabai: 2 }, "kacang"),
];
const LAUK = [
  M("l1", "Ayam ungkep goreng", { ayam: 120, bumbu: 10, bawang: 10, minyak: 15 }, "ayam"),
  M("l2", "Pepes ikan kembung", { kembung: 130, tomat: 30, bumbu: 10, bawang: 10, cabai: 3 }, "ikan"),
  M("l3", "Tempe bacem", { tempe: 90, gulamerah: 10, bumbu: 5, bawang: 5, minyak: 8 }, "kedelai"),
  M("l4", "Telur balado", { telur: 1.5, cabai: 10, tomat: 40, bawang: 10, minyak: 10 }, "telur pedas"),
  M("l5", "Semur daging dan kentang", { sapi: 80, kentang: 80, kecap: 15, bawang: 10 }, "sapi"),
  M("l6", "Lele goreng", { lele: 130, bumbu: 5, bawang: 5, minyak: 15 }, "ikan"),
  M("l7", "Tahu isi sayur kukus", { tahu: 120, wortel: 20, kol: 20, tepung: 10, bawang: 5 }, "kedelai gandum"),
  M("l8", "Ayam kecap", { ayam: 120, kecap: 15, bawang: 15, minyak: 8 }, "ayam"),
  M("l9", "Udang saus tomat", { udang: 100, tomat: 60, bawang: 15, minyak: 8 }, "udang"),
  M("l10", "Nila bakar bumbu kuning", { nila: 140, bumbu: 10, bawang: 10, minyak: 5 }, "ikan"),
  M("l11", "Rolade tahu telur", { tahu: 100, telur: 1, wortel: 20, bawang: 5 }, "kedelai telur"),
  M("l12", "Soto ayam", { ayam: 90, tauge: 30, bumbu: 10, bawang: 10, bawangdaun: 5 }, "ayam"),
  M("l13", "Tongkol suwir kemangi", { tuna: 110, cabai: 8, bawang: 10, bumbu: 5, minyak: 8 }, "ikan pedas"),
  M("l14", "Tempe goreng tepung dan sambal", { tempe: 90, tepung: 20, cabai: 5, minyak: 15 }, "kedelai gandum pedas"),
  M("l15", "Empal daging", { sapi: 80, bumbu: 5, gulamerah: 5, bawang: 10, minyak: 10 }, "sapi"),
  M("l16", "Dadar telur sayur", { telur: 1.5, wortel: 20, bawangdaun: 5, minyak: 8 }, "telur"),
  M("l17", "Opor ayam", { ayam: 120, santan: 60, bumbu: 10, bawang: 10 }, "ayam"),
  M("l18", "Orek tempe teri", { tempe: 70, teri: 15, kecap: 8, bawang: 5, minyak: 10 }, "kedelai ikan"),
  M("l19", "Sup kacang merah", { kacangmerah: 50, wortel: 30, kentang: 50, bawangdaun: 5, bawang: 5 }),
  M("l20", "Tumis jamur dan jagung", { jamur: 100, jagung: .5, bawang: 10, minyak: 8 }),
  M("l21", "Ayam rica daun jeruk", { ayam: 120, cabai: 12, bawang: 10, bumbu: 5, minyak: 8 }, "ayam pedas"),
  M("l22", "Kembung goreng kunyit", { kembung: 130, bumbu: 5, minyak: 15 }, "ikan"),
];
const SAYUR = [
  M("s1", "Sayur bening bayam jagung", { bayam: .5, jagung: .25, bawang: 5 }), M("s2", "Tumis kangkung", { kangkung: .5, bawang: 10, minyak: 5 }), M("s3", "Sayur asem", { melinjo: 100, asam: 5, bawang: 5 }), M("s4", "Sup wortel buncis", { wortel: 50, buncis: 40, bawangdaun: 5, bawang: 5 }), M("s5", "Tumis buncis wortel", { buncis: 70, wortel: 30, bawang: 8, minyak: 5 }), M("s6", "Lalap timun tomat", { timun: 80, tomat: 50 }), M("s7", "Sayur lodeh", { labu: 60, kacangpanjang: 40, santan: 60, bawang: 8, bumbu: 5 }), M("s8", "Capcay sederhana", { kol: 40, wortel: 30, sawi: .25, bawang: 8, minyak: 5 }), M("s9", "Tumis tauge tahu", { tauge: 80, tahu: 40, bawang: 8, minyak: 5 }, "kedelai"), M("s10", "Brokoli bawang putih", { brokoli: 90, bawang: 8, minyak: 5 }), M("s11", "Terong tumis kecap", { terong: 100, kecap: 5, bawang: 8, minyak: 8 }), M("s12", "Sayur oyong bihun", { oyong: 90, bihun: 10, bawang: 5 }), M("s13", "Pakcoy saus bawang", { pakcoy: 100, bawang: 8, minyak: 5 }), M("s14", "Urap sayur", { kacangpanjang: 40, tauge: 40, bayam: .25, bawang: 5, cabai: 3 }, "pedas"), M("s15", "Gulai daun singkong", { singkongdaun: .5, santan: 50, bumbu: 5, bawang: 8 }), M("s16", "Gudeg nangka muda", { nangka: 100, santan: 40, gulamerah: 10, bawang: 8 }),
];
const CEMIL = [
  M("c1", "Pisang", { pisang: 1 }), M("c2", "Pepaya potong", { pepaya: 150 }), M("c3", "Jagung rebus", { jagung: 1 }), M("c4", "Semangka", { semangka: 200 }), M("c5", "Jeruk", { jeruk: 1 }), M("c6", "Singkong kukus", { singkong: 100 }), M("c7", "Kacang rebus", { kacangtanah: 30 }, "kacang"), M("c8", "Mangga", { mangga: .5 }), M("c9", "Apel", { apel: 1 }), M("c10", "Ubi rebus", { ubi: 120 }), M("c11", "Melon", { melon: 150 }), M("c12", "Rujak buah tanpa sambal", { nanas: 70, timun: 50, pepaya: 80 }), M("c13", "Jambu biji", { jambu: 1 }), M("c14", "Alpukat", { alpukat: .5 }), M("c15", "Segelas susu", { susu: 200 }, "susu"),
];
