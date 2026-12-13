// Pengaturan isi Tangga Mengaji. Baris bacaan Jilid 1 ada di isi-jilid1.js (dibuat oleh tools/buat-isi-mengaji.py).
// PROTOTIPE: semua teks Arab, bacaan latin, dan tips makhraj WAJIB diperiksa ustadz/ustadzah sebelum dijual.
// Suara contoh: isi "audio" dengan file rekaman, kuncinya teks Arab baris, mis. { "بَ": "audio/ba.mp3" }.
// Kalau kosong, pendamping yang mencontohkan.
window.MENGAJI = {
  versi: 2,
  // Tips makhraj untuk pendamping, berdasarkan huruf (tanpa harakat).
  tips: {
    "ث": "Ujung lidah di ujung gigi atas, desis halus. Beda dengan س.",
    "ح": "Dari tengah tenggorokan, napas mendesis bersih. Beda dengan ه.",
    "خ": "Dari pangkal tenggorokan, seperti mengorok halus.",
    "ذ": "Ujung lidah di ujung gigi atas, bergetar. Beda dengan ز.",
    "ش": "Bunyi \"sy\" yang lebar, lidah tengah naik.",
    "ص": "Tebal: mulut agak membulat, beda dengan س yang tipis.",
    "ض": "Tebal: sisi lidah menempel geraham atas.",
    "ط": "Tebal: beda dengan ت yang tipis.",
    "ظ": "Tebal: ujung lidah di ujung gigi atas. Beda dengan ذ.",
    "ع": "Dari tengah tenggorokan, ditekan. Beda dengan أ.",
    "غ": "Dari pangkal tenggorokan, bergetar.",
    "ق": "Pangkal lidah ke langit-langit belakang, tebal. Beda dengan ك.",
    "ه": "Dari dasar tenggorokan, ringan seperti napas. Beda dengan ح.",
    "ر": "Ujung lidah bergetar sekali, tidak berulang-ulang."
  },
  audio: {},
  jilid: [
    { n: 1, judul: "Huruf tunggal dan tanda baca", ket: "29 huruf hijaiyah dengan fathah, kasrah, dhammah, dan tanwin. Belum huruf sambung." },
    { n: 2, judul: "Huruf sambung dan bacaan panjang", segera: true },
    { n: 3, judul: "Panjang dengan ya dan wau", segera: true },
    { n: 4, judul: "Sukun dan qalqalah", segera: true },
    { n: 5, judul: "Tasydid, alif lam, dan waqaf", segera: true },
    { n: 6, judul: "Hukum nun mati dan latihan ayat", segera: true }
  ]
};
window.MENGAJI.jilid[0].tangga = window.MENGAJI_J1.tangga;
window.MENGAJI.jilid[0].bagian = window.MENGAJI_J1.bagian;
