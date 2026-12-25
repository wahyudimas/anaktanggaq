"""Membuat tangga-mengaji/isi-tajwid.js: pelajaran tajwid + contoh ayat.
Teks contoh TIDAK diketik tangan: diambil dari tangga-mengaji/quran/NNN.json (Tanzil Uthmani) dan
kata yang disorot dicari otomatis dari huruf dasarnya. Skrip berhenti bila ada contoh yang tidak ketemu.
Rujukan isi: Tuhfatul Athfal (Al-Jamzuri), ringkasan tajwid riwayat Hafs yang umum diajarkan di Indonesia.
Wajib dicek ustadz sebelum dijual.
Pakai: python3 buat-isi-tajwid.py ../../tangga-mengaji"""
import json, re, sys, unicodedata
root = sys.argv[1]
def bare(s):
    s = unicodedata.normalize("NFKD", s)
    s = "".join(ch for ch in s if not unicodedata.category(ch).startswith("M"))
    s = s.replace("ٱ", "ا").replace("ى", "ي").replace("ـ", "")
    s = re.sub(r"[^\u0621-\u064A ]", "", s)
    for x in "ايوءأإؤئآ": s = s.replace(x, "")
    return s.replace("ة", "ه")
_cache = {}
def ayat(s, a):
    if s not in _cache: _cache[s] = json.load(open(f"{root}/quran/{s:03d}.json"))
    return _cache[s][a - 1]
def contoh(s, a, frasa, ket="", ke=1):
    teks, arti = ayat(s, a)
    kata = teks.split()
    b = [bare(k) for k in kata]; f = [bare(k) for k in frasa.split()]
    for i in range(len(b) - len(f) + 1):
        if b[i:i + len(f)] == f:
            ke -= 1
            if ke: continue
            # ayat panjang: ambil jendela di sekitar kata supaya muat di layar
            dari = max(0, i - 4); sampai = min(len(kata), i + len(f) + 4)
            return {"s": s, "a": a, "kata": kata[dari:sampai], "i": i - dari, "n": len(f), "ket": ket,
                    "potong": [dari > 0, sampai < len(kata)]}
    raise SystemExit(f"contoh tidak ketemu: {s}:{a} '{frasa}' di {b}")

GRUP = [
 {"id": "makhraj", "nama": "Tempat keluar huruf", "ikon": "👄", "warna": "#E2574C", "ket": "Setiap huruf punya tempat keluarnya sendiri (makhraj). Ini dasar supaya bunyi huruf benar."},
 {"id": "nun", "nama": "Nun mati dan tanwin", "ikon": "🟢", "warna": "#2FB57C", "ket": "Kalau ada nun mati (نْ) atau tanwin (ـً ـٍ ـٌ), lihat huruf sesudahnya."},
 {"id": "mim", "nama": "Mim mati", "ikon": "🔵", "warna": "#3F8CF5", "ket": "Kalau ada mim mati (مْ), lihat huruf sesudahnya."},
 {"id": "idgham", "nama": "Idgham dua huruf", "ikon": "🟤", "warna": "#A9713B", "ket": "Dua huruf yang sama atau berdekatan bertemu, yang pertama mati: huruf pertama dilebur ke huruf kedua."},
 {"id": "dengung", "nama": "Dengung dan pantulan", "ikon": "🟣", "warna": "#9B6BF2", "ket": "Bunyi yang ditahan mendengung dan bunyi yang memantul."},
 {"id": "al", "nama": "Alif lam", "ikon": "🟠", "warna": "#FF8A3D", "ket": "Cara membaca ال di depan kata."},
 {"id": "mad", "nama": "Mad (bacaan panjang)", "ikon": "🔴", "warna": "#F25C7A", "ket": "Kapan bacaan dipanjangkan, dan berapa panjangnya. 1 alif = 2 harakat (2 ketukan)."},
 {"id": "tebal", "nama": "Tebal dan tipis", "ikon": "🟡", "warna": "#E0A100", "ket": "Huruf yang dibaca tebal (tafkhim) atau tipis (tarqiq)."},
 {"id": "khusus", "nama": "Bacaan khusus", "ikon": "⭐", "warna": "#7A6BF2", "ket": "Beberapa kata dibaca dengan cara khusus dalam riwayat Hafs."},
 {"id": "waqaf", "nama": "Tanda berhenti", "ikon": "⏸️", "warna": "#1FB0C8", "ket": "Tanda-tanda waqaf di mushaf."},
]
P = []
def pel(grup, id, nama, inti, cara, huruf="", ingat="", panjang="", contoh_=()):
    P.append({"id": id, "g": grup, "nama": nama, "inti": inti, "cara": cara, "huruf": huruf, "ingat": ingat, "panjang": panjang, "contoh": list(contoh_)})

MAKHRAJ = [["ا و ي", "Rongga mulut (al-jauf)", "Huruf mad: alif, wau mati, dan ya mati yang dibaca panjang."],
           ["ء ه ع ح غ خ", "Tenggorokan (al-halq)", "Bawah: ء ه. Tengah: ع ح. Atas: غ خ."],
           ["ق ك ج ش ي ض ل ن ر ط د ت ص س ز ظ ذ ث", "Lidah (al-lisan)", "Paling banyak hurufnya. Dari pangkal lidah (ق ك) sampai ujung lidah (ظ ذ ث)."],
           ["ف ب م و", "Bibir (asy-syafatain)", "ف dari bibir bawah dan ujung gigi atas. ب م و dari dua bibir."],
           ["نّ مّ", "Rongga hidung (al-khaisyum)", "Tempat keluarnya dengung (ghunnah)."]]
P.append({"id": "makhraj", "g": "makhraj", "nama": "Lima tempat keluar huruf", "inti": "Huruf hijaiyah keluar dari lima tempat: rongga mulut, tenggorokan, lidah, bibir, dan rongga hidung.",
          "cara": "Coba matikan hurufnya lalu beri hamzah di depannya, misalnya أَبْ. Rasakan di mana bunyinya berhenti: di situlah makhrajnya.",
          "huruf": "", "ingat": "Kalau makhrajnya benar, huruf yang mirip seperti س ث ص tidak akan tertukar.", "panjang": "", "contoh": [],
          "tabel": MAKHRAJ, "tanya": "Huruf ini keluar dari mana?"})
# ---- nun mati & tanwin ----
pel("nun", "izhar-halqi", "Izhar halqi", "Nun mati atau tanwin bertemu huruf tenggorokan: dibaca jelas.",
    "Bunyi \"n\" dibaca terang, tidak mendengung dan tidak ditahan.", "ء ه ع ح غ خ", "Izhar artinya jelas. Hurufnya keluar dari tenggorokan (halq).",
    contoh_=[contoh(1, 7, "أنعمت", "nun mati bertemu ع"), contoh(112, 4, "كفوا أحد", "tanwin bertemu ء"), contoh(106, 4, "من خوف", "nun mati bertemu خ")])
pel("nun", "idgham-bighunnah", "Idgham bighunnah", "Nun mati atau tanwin bertemu ي ن م و: dimasukkan ke huruf berikutnya sambil mendengung.",
    "Bunyi \"n\" hilang, lebur ke huruf sesudahnya, lalu ditahan mendengung 2 harakat.", "ي ن م و", "Hurufnya dikumpulkan dalam kata يَنْمُو (yanmu). Kecuali bila bertemu dalam satu kata, seperti دُنْيَا dan قِنْوَانٌ: dibaca jelas (izhar mutlaq).", "2 harakat",
    [contoh(99, 7, "خيرا يره", "tanwin bertemu ي"), contoh(111, 5, "حبل من", "tanwin bertemu م"), contoh(99, 7, "فمن يعمل", "nun mati bertemu ي")])
pel("nun", "idgham-bilaghunnah", "Idgham bilaghunnah", "Nun mati atau tanwin bertemu ل atau ر: dimasukkan tanpa dengung.",
    "Bunyi \"n\" hilang, langsung masuk ke lam atau ra. Tidak mendengung.", "ل ر", "Bilaghunnah artinya tanpa dengung.",
    contoh_=[contoh(2, 2, "هدى للمتقين", "tanwin bertemu ل"), contoh(2, 5, "من ربهم", "nun mati bertemu ر"), contoh(104, 1, "ويل لكل", "tanwin bertemu ل")])
pel("nun", "iqlab", "Iqlab", "Nun mati atau tanwin bertemu ب: bunyi \"n\" diganti \"m\".",
    "Bunyi \"n\" diubah menjadi \"m\" yang samar, ditahan mendengung 2 harakat, lalu baca ba. Di mushaf biasanya ada mim kecil.", "ب", "Iqlab artinya mengganti. Hurufnya cuma satu: ba.", "2 harakat",
    [contoh(104, 4, "لينبذن", "nun mati bertemu ب"), contoh(98, 4, "من بعد", "nun mati bertemu ب"), contoh(96, 15, "لنسفعا بالناصيه", "tanwin bertemu ب")])
pel("nun", "ikhfa-haqiqi", "Ikhfa haqiqi", "Nun mati atau tanwin bertemu 15 huruf sisanya: dibaca samar sambil mendengung.",
    "Bunyi \"n\" disamarkan (antara jelas dan lebur), ditahan mendengung 2 harakat sambil bersiap ke huruf berikutnya.", "ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك", "Ikhfa artinya menyamarkan. Hurufnya paling banyak, 15 huruf.", "2 harakat",
    [contoh(113, 2, "من شر", "nun mati bertemu ش"), contoh(105, 4, "من سجيل", "nun mati bertemu س"), contoh(97, 1, "أنزلناه", "nun mati bertemu ز"), contoh(101, 6, "من ثقلت", "nun mati bertemu ث")])
# ---- mim mati ----
pel("mim", "ikhfa-syafawi", "Ikhfa syafawi", "Mim mati bertemu ب: dibaca samar sambil mendengung.",
    "Bibir merapat ringan, bunyi \"m\" ditahan mendengung 2 harakat, lalu baca ba.", "ب", "Syafawi artinya bibir, karena mim dan ba sama-sama keluar dari bibir.", "2 harakat",
    [contoh(105, 4, "ترميهم بحجاره", "mim mati bertemu ب"), contoh(100, 11, "ربهم بهم", "mim mati bertemu ب")])
pel("mim", "idgham-mimi", "Idgham mimi", "Mim mati bertemu م: dua mim dilebur jadi satu sambil mendengung.",
    "Mim pertama masuk ke mim kedua, dibaca seperti mim bertasydid, ditahan mendengung 2 harakat.", "م", "Disebut juga idgham mitslain: dua huruf yang sama bertemu.", "2 harakat",
    [contoh(106, 4, "أطعمهم من", "mim mati bertemu م"), contoh(104, 8, "عليهم مؤصده", "mim mati bertemu م")])
pel("mim", "izhar-syafawi", "Izhar syafawi", "Mim mati bertemu huruf selain م dan ب: dibaca jelas.",
    "Bunyi \"m\" dibaca terang dengan bibir tertutup, tidak mendengung. Hati-hati kalau bertemu و atau ف, jangan sampai tersamar.", "semua huruf selain م dan ب", "Izhar artinya jelas.",
    contoh_=[contoh(1, 7, "عليهم غير", "mim mati bertemu غ"), contoh(105, 2, "ألم يجعل", "mim mati bertemu ي"), contoh(109, 6, "لكم دينكم", "mim mati bertemu د")])
# ---- idgham dua huruf ----
pel("idgham", "idgham-mutamatsilain", "Idgham mutamatsilain", "Dua huruf yang sama persis bertemu, yang pertama mati.",
    "Huruf pertama dilebur ke huruf kedua, dibaca seperti satu huruf bertasydid.", "huruf sama + huruf sama", "Mutamatsilain artinya dua yang serupa.",
    contoh_=[contoh(2, 60, "اضرب بعصاك", "ب bertemu ب"), contoh(21, 87, "إذ ذهب", "ذ bertemu ذ"), contoh(4, 78, "يدرككم", "ك bertemu ك")])
pel("idgham", "idgham-mutajanisain", "Idgham mutajanisain", "Dua huruf yang tempat keluarnya sama tapi sifatnya beda bertemu, yang pertama mati.",
    "Huruf pertama dilebur ke huruf kedua. Yang terdengar huruf kedua.", "ت د ط · ث ذ ظ · ب م", "Mutajanisain artinya dua yang sejenis (satu makhraj).",
    contoh_=[contoh(2, 256, "قد تبين", "د bertemu ت"), contoh(3, 72, "وقالت طائفه", "ت bertemu ط"), contoh(11, 42, "اركب معنا", "ب bertemu م")])
pel("idgham", "idgham-mutaqaribain", "Idgham mutaqaribain", "Dua huruf yang tempat keluarnya berdekatan bertemu, yang pertama mati.",
    "Huruf pertama dilebur ke huruf kedua.", "ل ر · ق ك", "Mutaqaribain artinya dua yang berdekatan.",
    contoh_=[contoh(23, 118, "وقل رب", "ل bertemu ر"), contoh(77, 20, "نخلقكم", "ق bertemu ك"), contoh(4, 158, "بل رفعه", "ل bertemu ر")])
# ---- dengung & pantulan ----
pel("dengung", "ghunnah", "Ghunnah", "Nun atau mim yang bertasydid: ditahan mendengung.",
    "Tahan bunyi \"n\" atau \"m\" mendengung dari hidung selama 2 harakat. Coba tutup hidung: kalau bunyinya berubah, dengungmu sudah benar.", "نّ مّ", "Ghunnah artinya dengung.", "2 harakat",
    [contoh(114, 1, "الناس", "nun bertasydid"), contoh(78, 1, "عم", "mim bertasydid"), contoh(108, 1, "إنا", "nun bertasydid")])
pel("dengung", "qalqalah-sughra", "Qalqalah sughra", "Huruf qalqalah yang mati di tengah bacaan: dipantulkan ringan.",
    "Bunyi huruf dipantulkan sedikit, seperti bola kecil yang memantul sekali. Jangan sampai menambah harakat.", "ق ط ب ج د", "Hurufnya dikumpulkan dalam قُطْبُ جَدٍّ (baju di thoqo). Sughra artinya kecil.",
    contoh_=[contoh(108, 3, "الأبتر", "ب mati di tengah kata"), contoh(106, 4, "أطعمهم", "ط mati di tengah kata"), contoh(112, 3, "يلد ولم", "د mati, bacaan disambung")])
pel("dengung", "qalqalah-kubra", "Qalqalah kubra", "Huruf qalqalah di akhir bacaan saat berhenti: dipantulkan lebih kuat.",
    "Saat berhenti (waqaf) pada huruf qalqalah, pantulannya lebih jelas dan kuat daripada qalqalah sughra.", "ق ط ب ج د", "Kubra artinya besar. Terjadi di ujung ayat atau saat berhenti.",
    contoh_=[contoh(112, 1, "أحد", "berhenti pada د"), contoh(113, 1, "الفلق", "berhenti pada ق"), contoh(111, 1, "وتب", "berhenti pada ب")])
# ---- alif lam ----
pel("al", "al-qamariyah", "Alif lam qamariyah", "ال bertemu huruf qamariyah: lam dibaca jelas \"al\".",
    "Lam dibaca terang. Di mushaf, lam-nya bertanda sukun.", "ا ب ج ح خ ع غ ف ق ك م و ه ي", "Seperti kata اَلْقَمَر (al-qamar, bulan): lam-nya terdengar.",
    contoh_=[contoh(1, 2, "الحمد", "ال bertemu ح"), contoh(113, 1, "الفلق", "ال bertemu ف"), contoh(105, 1, "الفيل", "ال bertemu ف")])
pel("al", "al-syamsiyah", "Alif lam syamsiyah", "ال bertemu huruf syamsiyah: lam tidak dibaca, langsung masuk ke huruf berikutnya.",
    "Lam lebur ke huruf sesudahnya. Di mushaf, huruf sesudah lam bertasydid.", "ت ث د ذ ر ز س ش ص ض ط ظ ل ن", "Seperti kata اَلشَّمْس (asy-syams, matahari): lam-nya tidak terdengar.",
    contoh_=[contoh(1, 1, "الرحمن", "ال bertemu ر"), contoh(114, 1, "الناس", "ال bertemu ن"), contoh(91, 1, "والشمس", "ال bertemu ش")])
# ---- mad ----
pel("mad", "mad-thabii", "Mad thabi'i", "Mad asli: alif sesudah fathah, ya mati sesudah kasrah, atau wau mati sesudah dhammah.",
    "Dipanjangkan 2 harakat, tidak lebih dan tidak kurang.", "ا و ي", "Thabi'i artinya biasa atau alami. Ini dasar dari semua mad.", "2 harakat",
    [contoh(109, 2, "ما", "alif sesudah fathah"), contoh(1, 5, "إياك", "alif sesudah fathah"), contoh(112, 3, "يولد", "wau mati sesudah dhammah", ke=2)])
pel("mad", "mad-wajib-muttasil", "Mad wajib muttasil", "Mad bertemu hamzah dalam satu kata.",
    "Wajib dipanjangkan 4 atau 5 harakat. Di mushaf ada tanda seperti ombak di atasnya.", "mad + ء (satu kata)", "Muttasil artinya bersambung: mad dan hamzah ada di kata yang sama.", "4 atau 5 harakat",
    [contoh(110, 1, "جاء", "mad bertemu hamzah dalam satu kata"), contoh(97, 4, "الملئكه", "mad bertemu hamzah dalam satu kata"), contoh(98, 8, "جزاؤهم", "mad bertemu hamzah dalam satu kata")])
pel("mad", "mad-jaiz-munfasil", "Mad jaiz munfasil", "Mad di akhir kata bertemu hamzah di awal kata berikutnya.",
    "Boleh dipanjangkan 2, 4, atau 5 harakat. Pilih satu ukuran dan pakai terus sepanjang bacaan (umumnya 4 atau 5).", "mad + ء (beda kata)", "Munfasil artinya terpisah: mad dan hamzah ada di dua kata.", "4 atau 5 harakat",
    [contoh(108, 1, "إنا أعطينك", "mad di akhir إِنَّا bertemu hamzah"), contoh(109, 2, "لا أعبد", "mad di akhir لَا bertemu hamzah"), contoh(111, 2, "ما أغني", "mad di akhir مَا bertemu hamzah")])
pel("mad", "mad-aridh", "Mad 'aridh lissukun", "Mad bertemu huruf yang dimatikan karena berhenti (waqaf).",
    "Saat berhenti, boleh dipanjangkan 2, 4, atau 6 harakat. Kalau disambung, kembali jadi mad biasa 2 harakat.", "mad + huruf hidup yang diwaqafkan", "'Aridh artinya mendatang: sukunnya muncul hanya karena kita berhenti.", "2, 4, atau 6 harakat",
    [contoh(1, 2, "العلمين", "berhenti di akhir ayat"), contoh(1, 5, "نستعين", "berhenti di akhir ayat"), contoh(114, 1, "الناس", "berhenti di akhir ayat")])
pel("mad", "mad-lin", "Mad lin", "Wau mati atau ya mati sesudah fathah, lalu berhenti pada huruf sesudahnya.",
    "Dibaca lembut. Saat berhenti boleh dipanjangkan 2, 4, atau 6 harakat.", "ـَوْ ـَيْ + waqaf", "Lin artinya lunak atau lembut.", "2, 4, atau 6 harakat",
    [contoh(106, 1, "قريش", "ya mati sesudah fathah, lalu berhenti"), contoh(106, 4, "خوف", "wau mati sesudah fathah, lalu berhenti"), contoh(106, 2, "والصيف", "ya mati sesudah fathah, lalu berhenti")])
pel("mad", "mad-iwadh", "Mad 'iwadh", "Berhenti pada huruf berharakat fathatain (ـً): tanwinnya diganti mad.",
    "Bunyi \"an\" hilang, diganti bacaan panjang \"aa\" 2 harakat. Tidak berlaku untuk ta marbuthah (ة).", "ـًا + waqaf", "'Iwadh artinya pengganti.", "2 harakat",
    [contoh(110, 3, "توابا", "berhenti pada fathatain"), contoh(110, 2, "أفواجا", "berhenti pada fathatain"), contoh(78, 6, "مهدا", "berhenti pada fathatain")])
pel("mad", "mad-silah", "Mad silah", "Ha dhamir (ـهُ / ـهِ, artinya \"dia\") di antara dua huruf hidup.",
    "Ha dibaca panjang 2 harakat (silah qasirah). Kalau sesudahnya ada hamzah, dipanjangkan 4 atau 5 harakat (silah thawilah).", "ـهُ ـهِ", "Silah artinya sambungan.", "2 harakat, atau 4 sampai 5 bila bertemu hamzah",
    [contoh(112, 4, "له كفوا", "silah qasirah: ha di antara dua huruf hidup"), contoh(104, 3, "ماله أخلده", "silah thawilah: ha bertemu hamzah")])
pel("mad", "mad-lazim", "Mad lazim", "Mad bertemu huruf bertasydid atau sukun asli dalam satu kata, juga huruf-huruf pembuka surat.",
    "Wajib dipanjangkan 6 harakat. Ini mad yang paling panjang.", "mad + tasydid / sukun asli", "Lazim artinya harus. Contoh huruf pembuka surat: الٓمٓ dibaca alif laaam miiim.", "6 harakat",
    [contoh(1, 7, "الضالين", "mad bertemu lam bertasydid"), contoh(2, 1, "الم", "huruf pembuka surat: lam dan mim dibaca 6 harakat")])
# ---- tebal tipis ----
pel("tebal", "lam-jalalah-tebal", "Lam jalalah tebal", "Lafaz Allah sesudah fathah atau dhammah: lam dibaca tebal.",
    "Mulut seperti penuh, bunyi lam berat: \"Alloh\".", "ـَ ـُ + الله", "Tafkhim artinya menebalkan.",
    contoh_=[contoh(112, 1, "هو الله", "sesudah fathah"), contoh(91, 13, "ناقه الله", "sesudah fathah"), contoh(112, 2, "الله الصمد", "di awal bacaan")])
pel("tebal", "lam-jalalah-tipis", "Lam jalalah tipis", "Lafaz Allah sesudah kasrah: lam dibaca tipis.",
    "Bunyi lam ringan: \"lillaah\", \"bismillaah\".", "ـِ + الله", "Tarqiq artinya menipiskan.",
    contoh_=[contoh(1, 1, "بسم الله", "sesudah kasrah"), contoh(1, 2, "لله", "sesudah kasrah"), contoh(110, 2, "دين الله", "sesudah kasrah")])
pel("tebal", "ra-tebal", "Ra tebal", "Ra berharakat fathah atau dhammah, atau ra mati sesudah fathah atau dhammah.",
    "Ra dibaca tebal dan berat, bibir agak maju.", "رَ رُ ـَرْ ـُرْ", "Tafkhim: bunyinya mendekati \"ro\".",
    contoh_=[contoh(1, 1, "الرحمن", "ra berharakat fathah"), contoh(114, 1, "برب", "ra berharakat fathah"), contoh(108, 2, "وانحر", "ra mati sesudah fathah")])
pel("tebal", "ra-tipis", "Ra tipis", "Ra berharakat kasrah, atau ra mati sesudah kasrah.",
    "Ra dibaca tipis dan ringan.", "رِ ـِرْ", "Tarqiq: bunyinya mendekati \"ri\" atau \"re\".",
    contoh_=[contoh(106, 2, "رحله", "ra berharakat kasrah"), contoh(89, 10, "وفرعون", "ra mati sesudah kasrah"), contoh(113, 2, "شر", "ra berharakat kasrah")])
# ---- bacaan khusus (gharib) riwayat Hafs ----
KHUSUS = [["Saktah", "Berhenti sejenak tanpa napas", "Ada di 4 tempat: Al-Kahfi 1 ke 2, Yasin 52, Al-Qiyamah 27, Al-Muthaffifin 14."],
          ["Imalah", "Fathah dimiringkan ke kasrah", "Hanya di Hud 41: dibaca \"majreha\", bukan \"majraha\"."],
          ["Isymam", "Bibir dimonyongkan sekilas", "Hanya di Yusuf 11: saat membaca nun bertasydid, bibir maju sebentar tanpa suara."],
          ["Tashil", "Hamzah kedua dilunakkan", "Hanya di Fushshilat 44: hamzah kedua dibaca antara hamzah dan alif."],
          ["Naql", "Harakat dipindah ke huruf sebelumnya", "Hanya di Al-Hujurat 11: dibaca \"bi'salismu\"."]]
P.append({"id": "bacaan-khusus", "g": "khusus", "nama": "Bacaan gharib", "inti": "Lima cara baca khusus yang hanya ada di beberapa tempat dalam Al-Qur'an.",
          "cara": "Hafalkan tempatnya, dan dengarkan contohnya dari guru atau qari. Bacaan ini paling baik dipelajari langsung dengan guru.",
          "huruf": "", "ingat": "Gharib artinya asing atau jarang.", "panjang": "",
          "contoh": [contoh(75, 27, "من راق", "saktah: berhenti sejenak sesudah مَنْ"), contoh(83, 14, "بل ران", "saktah: berhenti sejenak sesudah بَلْ"),
                     contoh(11, 41, "مجراها", "imalah"), contoh(12, 11, "تأمنا", "isymam"), contoh(41, 44, "ءأعجمي", "tashil", ke=2), contoh(49, 11, "بئس الاسم", "naql")],
          "tabel": KHUSUS, "tanya": "Apa arti bacaan ini?"})
# ---- waqaf ----
WAQAF = [["مـ", "Waqaf lazim", "Harus berhenti."], ["لا", "La waqfa", "Jangan berhenti di sini. Kalau terpaksa berhenti, ulangi dari kata sebelumnya."],
         ["ج", "Waqaf jaiz", "Boleh berhenti, boleh lanjut."], ["صلى", "Al-waslu aula", "Boleh berhenti, tapi lebih baik lanjut."],
         ["قلى", "Al-waqfu aula", "Boleh lanjut, tapi lebih baik berhenti."], ["∴ ∴", "Waqaf mu'anaqah", "Berhenti di salah satu tanda saja, jangan di keduanya."],
         ["س", "Saktah", "Berhenti sejenak tanpa mengambil napas, lalu lanjut."]]
P.append({"id": "tanda-waqaf", "g": "waqaf", "nama": "Tanda waqaf", "inti": "Tanda kecil di atas ayat yang memberi tahu boleh berhenti atau tidak.",
          "cara": "Saat berhenti, huruf terakhir dimatikan (kecuali fathatain yang jadi mad 'iwadh, dan ة yang dibaca ه). Ambil napas, lalu lanjutkan.",
          "huruf": "", "ingat": "Berhenti di tempat yang benar menjaga arti ayat.", "panjang": "", "contoh": [], "tabel": WAQAF, "tanya": "Tanda ini namanya apa?"})

# Pengecoh kuis yang tidak boleh dipakai karena hukumnya bisa ikut berlaku pada kata contoh yang sama.
for p in P:
    p["bukan"] = []
    if p["g"] == "mad" and p["id"] != "mad-thabii": p["bukan"].append("mad-thabii")
    if p["id"] == "mad-lazim": p["bukan"].append("mad-aridh")
# Kelompok kecil mengambil pengecoh dari kelompok yang pasti tidak berlaku pada contohnya.
for g in GRUP:
    if g["id"] == "al": g["pengecoh"] = ["nun", "mim"]
ids = [p["id"] for p in P]; assert len(ids) == len(set(ids))
with open(root + "/isi-tajwid.js", "w") as f:
    f.write("/* Dibuat oleh tools/tajwid/buat-isi-tajwid.py — jangan diubah manual. Teks contoh dari quran/NNN.json (Tanzil Uthmani). */\n")
    f.write("window.TAJWID_ISI = " + json.dumps({"grup": GRUP, "pelajaran": P}, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(P), "pelajaran,", sum(len(p["contoh"]) for p in P), "contoh")
for p in P:
    for c in p["contoh"]: print(p["id"], f'{c["s"]}:{c["a"]}', " ".join(c["kata"][c["i"]:c["i"] + c["n"]]))
