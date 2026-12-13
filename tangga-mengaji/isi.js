// Isi Tangga Mengaji. Disusun sendiri mengikuti tahapan umum belajar membaca Al-Qur'an di TPA.
// PROTOTIPE: semua teks Arab, bacaan latin, dan tips makhraj WAJIB diperiksa ustadz/ustadzah sebelum dijual.
// Suara contoh: isi AUDIO dengan file rekaman (mis. "audio/ba.mp3"). Kalau kosong, pendamping yang mencontohkan.
window.MENGAJI = {
  versi: 1,
  tips: {
    "أَ": "Bunyi \"a\" pendek dan jelas, dari pangkal tenggorokan.",
    "ثَ": "Ujung lidah keluar sedikit di ujung gigi atas, desis halus. Beda dengan \"sa\".",
    "حَ": "Dari tengah tenggorokan, napas mendesis bersih. Beda dengan \"ha\" biasa.",
    "خَ": "Dari pangkal tenggorokan, seperti mengorok halus.",
    "ذَ": "Ujung lidah di ujung gigi atas, bunyinya bergetar. Beda dengan \"za\".",
    "زَ": "Seperti \"z\", gigi berdekatan, bunyinya mendesing.",
    "شَ": "Bunyi \"sy\" yang lebar, lidah tengah naik.",
    "رَ": "Ujung lidah bergetar sekali, tidak berulang-ulang."
  },
  audio: {},
  jilid: [
    { n: 1, judul: "Huruf berharakat fathah", ket: "Membaca bunyi huruf tunggal: a, ba, ta, dan seterusnya.", tangga: [
      { id: "j1t1", judul: "a dan ba", baris: [
        { ar: "أَ", lat: "a" }, { ar: "بَ", lat: "ba" }, { ar: "أَ بَ", lat: "a ba" },
        { ar: "بَ أَ", lat: "ba a" }, { ar: "بَ بَ أَ", lat: "ba ba a" }, { ar: "أَ بَ بَ", lat: "a ba ba" } ] },
      { id: "j1t2", judul: "ta dan tsa", baris: [
        { ar: "تَ", lat: "ta" }, { ar: "ثَ", lat: "tsa" }, { ar: "بَ تَ", lat: "ba ta" },
        { ar: "تَ ثَ", lat: "ta tsa" }, { ar: "ثَ بَ أَ", lat: "tsa ba a" }, { ar: "أَ تَ ثَ", lat: "a ta tsa" } ] },
      { id: "j1t3", judul: "ja, ha, kha", baris: [
        { ar: "جَ", lat: "ja" }, { ar: "حَ", lat: "ha (ḥa)" }, { ar: "خَ", lat: "kha" },
        { ar: "جَ حَ", lat: "ja ḥa" }, { ar: "حَ خَ", lat: "ḥa kha" }, { ar: "خَ جَ تَ", lat: "kha ja ta" } ] },
      { id: "j1t4", judul: "da, dza, ra, za", baris: [
        { ar: "دَ", lat: "da" }, { ar: "ذَ", lat: "dza" }, { ar: "رَ", lat: "ra" },
        { ar: "زَ", lat: "za" }, { ar: "دَ ذَ", lat: "da dza" }, { ar: "رَ زَ دَ", lat: "ra za da" } ] },
      { id: "j1t5", judul: "sa, sya, dan ulangan", baris: [
        { ar: "سَ", lat: "sa" }, { ar: "شَ", lat: "sya" }, { ar: "سَ شَ", lat: "sa sya" },
        { ar: "شَ رَ بَ", lat: "sya ra ba" }, { ar: "حَ ثَ سَ", lat: "ḥa tsa sa" }, { ar: "زَ ذَ جَ", lat: "za dza ja" } ] }
    ] },
    { n: 2, judul: "Huruf sambung dan bacaan panjang", segera: true },
    { n: 3, judul: "Kasrah, dhammah, dan panjangnya", segera: true },
    { n: 4, judul: "Tanwin, sukun, dan qalqalah", segera: true },
    { n: 5, judul: "Tasydid, alif lam, dan waqaf", segera: true },
    { n: 6, judul: "Hukum nun mati dan latihan ayat", segera: true }
  ]
};
