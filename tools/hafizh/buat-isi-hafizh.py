"""Membuat tangga-mengaji/isi-hafizh.js: Al-Fatihah + Juz 'Amma (114 -> 78).
Teks Arab: Tanzil Uthmani (tanzil.net, lewat paket npm quran@0.0.9, data/qurandb), cocok
dengan font Amiri Quran. Terjemah Indonesia: paket npm quran-json@3.1.2 (CC BY-SA 4.0).
Huruf dasar kedua sumber (Tanzil vs teks QuranEnc/Mujamma' Raja Fahd di quran-json) sudah
dicocokkan: 571 ayat, 0 beda. Harakat tetap wajib dicek ustadz sebelum dijual.
Pakai: python3 buat-isi-hafizh.py <quran-json dist/chapters/id> <qurandb> > ../../tangga-mengaji/isi-hafizh.js"""
import json, sys, sqlite3
src = sys.argv[1]
db = sqlite3.connect(sys.argv[2])
BASMALAH = db.execute("select ar from ar where chapter=1 and verse=1").fetchone()[0].strip()
def arab(no, ay):
    t = db.execute("select ar from ar where chapter=? and verse=?", (no, ay)).fetchone()[0].strip()
    if no != 1 and ay == 1:
        w = t.split()  # basmalah (4 kata) ditempel di ayat 1 oleh paket ini; kadang ada tasydid idgham di ba'
        assert " ".join(w[1:4]) == " ".join(BASMALAH.split()[1:4]) and w[0].startswith("ب"), (no, t)
        t = " ".join(w[4:])
    return t
NAMA = {1:"Al-Fatihah",78:"An-Naba'",79:"An-Nazi'at",80:"'Abasa",81:"At-Takwir",82:"Al-Infitar",83:"Al-Mutaffifin",84:"Al-Insyiqaq",85:"Al-Buruj",86:"At-Tariq",87:"Al-A'la",88:"Al-Ghasyiyah",89:"Al-Fajr",90:"Al-Balad",91:"Asy-Syams",92:"Al-Lail",93:"Ad-Duha",94:"Asy-Syarh",95:"At-Tin",96:"Al-'Alaq",97:"Al-Qadr",98:"Al-Bayyinah",99:"Az-Zalzalah",100:"Al-'Adiyat",101:"Al-Qari'ah",102:"At-Takasur",103:"Al-'Asr",104:"Al-Humazah",105:"Al-Fil",106:"Quraisy",107:"Al-Ma'un",108:"Al-Kausar",109:"Al-Kafirun",110:"An-Nasr",111:"Al-Lahab",112:"Al-Ikhlas",113:"Al-Falaq",114:"An-Nas"}
ARTI = {1:"Pembukaan",78:"Berita Besar",79:"Malaikat yang Mencabut",80:"Ia Bermuka Masam",81:"Menggulung",82:"Terbelah",83:"Orang-orang yang Curang",84:"Terbelah",85:"Gugusan Bintang",86:"Yang Datang di Malam Hari",87:"Yang Mahatinggi",88:"Hari Pembalasan",89:"Fajar",90:"Negeri",91:"Matahari",92:"Malam",93:"Waktu Duha",94:"Kelapangan",95:"Buah Tin",96:"Segumpal Darah",97:"Kemuliaan",98:"Bukti yang Nyata",99:"Guncangan",100:"Kuda yang Berlari Kencang",101:"Hari Kiamat",102:"Bermegah-megahan",103:"Masa",104:"Pengumpat",105:"Gajah",106:"Suku Quraisy",107:"Barang yang Berguna",108:"Nikmat yang Berlimpah",109:"Orang-orang Kafir",110:"Pertolongan",111:"Api yang Bergejolak",112:"Ikhlas",113:"Waktu Subuh",114:"Manusia"}
def potong(ayat):
    out, cur, w = [], [], 0
    for i, a in enumerate(ayat):
        n = len(a["text"].split())
        if cur and (len(cur) >= 3 or w + n > 18):
            out.append(cur); cur, w = [], 0
        cur.append(i + 1); w += n
    if cur: out.append(cur)
    # potongan terakhir yang terlalu pendek digabung ke sebelumnya
    if len(out) > 1 and len(out[-1]) == 1 and len(out[-2]) <= 3 and sum(len(ayat[i-1]["text"].split()) for i in out[-2]+out[-1]) <= 22:
        akhir = out.pop(); out[-1] += akhir
    return [[p[0], p[-1]] for p in out]
surat = []
for no in [1] + list(range(114, 77, -1)):
    d = json.load(open(f"{src}/{no}.json"))
    ay = d["verses"]
    for a in ay: a["text"] = arab(no, a["id"])
    surat.append({"no": no, "nama": NAMA[no], "ar": d["name"], "arti": ARTI[no],
                  "ayat": [[a["text"], a["translation"]] for a in ay], "potong": potong(ay)})
print("/* Dibuat oleh tools/hafizh/buat-isi-hafizh.py — jangan diubah manual. Teks Arab: Tanzil Uthmani (tanzil.net). Terjemah: quran-json 3.1.2 (CC BY-SA 4.0). */")
print("window.HAFIZH_ISI = " + json.dumps({"basmalah": BASMALAH, "surat": surat}, ensure_ascii=False, separators=(",", ":")) + ";")
