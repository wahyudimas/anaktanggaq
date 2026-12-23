"""Membuat tangga-mengaji/isi-hafizh.js: indeks 114 surat + quran/NNN.json.
Teks Arab: Tanzil Uthmani (tanzil.net, lewat paket npm quran@0.0.9, data/qurandb), cocok
dengan font Amiri Quran. Terjemah Indonesia: paket npm quran-json@3.1.2 (CC BY-SA 4.0).
Huruf dasar kedua sumber (Tanzil vs teks QuranEnc/Mujamma' Raja Fahd di quran-json) sudah
dicocokkan: 6236 ayat, 0 beda. Harakat tetap wajib dicek ustadz sebelum dijual.
Pakai: python3 buat-isi-hafizh.py <quran-json dist/chapters/id> <qurandb> ../../tangga-mengaji"""
import json, sys, sqlite3
src = sys.argv[1]
db = sqlite3.connect(sys.argv[2])
BASMALAH = db.execute("select ar from ar where chapter=1 and verse=1").fetchone()[0].strip()
def arab(no, ay):
    t = db.execute("select ar from ar where chapter=? and verse=?", (no, ay)).fetchone()[0].strip()
    if no not in (1, 9) and ay == 1:
        w = t.split()  # basmalah (4 kata) ditempel di ayat 1 oleh paket ini; kadang ada tasydid idgham di ba'
        assert " ".join(w[1:4]) == " ".join(BASMALAH.split()[1:4]) and w[0].startswith("ب"), (no, t)
        t = " ".join(w[4:])
    return t
NAMA = ["Al-Fatihah","Al-Baqarah","Ali 'Imran","An-Nisa'","Al-Ma'idah","Al-An'am","Al-A'raf","Al-Anfal","At-Taubah","Yunus","Hud","Yusuf","Ar-Ra'd","Ibrahim","Al-Hijr","An-Nahl","Al-Isra'","Al-Kahf","Maryam","Taha","Al-Anbiya'","Al-Hajj","Al-Mu'minun","An-Nur","Al-Furqan","Asy-Syu'ara'","An-Naml","Al-Qasas","Al-'Ankabut","Ar-Rum","Luqman","As-Sajdah","Al-Ahzab","Saba'","Fatir","Yasin","As-Saffat","Sad","Az-Zumar","Gafir","Fussilat","Asy-Syura","Az-Zukhruf","Ad-Dukhan","Al-Jasiyah","Al-Ahqaf","Muhammad","Al-Fath","Al-Hujurat","Qaf","Az-Zariyat","At-Tur","An-Najm","Al-Qamar","Ar-Rahman","Al-Waqi'ah","Al-Hadid","Al-Mujadalah","Al-Hasyr","Al-Mumtahanah","As-Saff","Al-Jumu'ah","Al-Munafiqun","At-Tagabun","At-Talaq","At-Tahrim","Al-Mulk","Al-Qalam","Al-Haqqah","Al-Ma'arij","Nuh","Al-Jinn","Al-Muzzammil","Al-Muddassir","Al-Qiyamah","Al-Insan","Al-Mursalat","An-Naba'","An-Nazi'at","'Abasa","At-Takwir","Al-Infitar","Al-Mutaffifin","Al-Insyiqaq","Al-Buruj","At-Tariq","Al-A'la","Al-Ghasyiyah","Al-Fajr","Al-Balad","Asy-Syams","Al-Lail","Ad-Duha","Asy-Syarh","At-Tin","Al-'Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-'Adiyat","Al-Qari'ah","At-Takasur","Al-'Asr","Al-Humazah","Al-Fil","Quraisy","Al-Ma'un","Al-Kausar","Al-Kafirun","An-Nasr","Al-Lahab","Al-Ikhlas","Al-Falaq","An-Nas"]
assert len(NAMA) == 114
# urutan menghafal: Al-Fatihah, Juz 30 dari belakang, Juz 29, Juz 28, lalu Al-Baqarah sampai Al-Hadid
GRUP = [["Juz 30 · Juz 'Amma", [1] + list(range(114, 77, -1))], ["Juz 29 · Tabarak", list(range(67, 78))],
        ["Juz 28 · Qad Sami'a", list(range(58, 67))], ["Juz 1–27 · Al-Baqarah sampai Al-Hadid", list(range(2, 58))]]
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
import os
keluar = sys.argv[3]  # folder tangga-mengaji
os.makedirs(keluar + "/quran", exist_ok=True)
surat = []
for g, (judul, daftar) in enumerate(GRUP):
    for no in daftar:
        d = json.load(open(f"{src}/{no}.json"))
        ay = d["verses"]
        for a in ay: a["text"] = arab(no, a["id"])
        surat.append({"no": no, "g": g, "nama": NAMA[no - 1], "ar": d["name"], "arti": ARTI.get(no, d["translation"]), "n": len(ay), "potong": potong(ay)})
        json.dump([[a["text"], a["translation"]] for a in ay], open(f"{keluar}/quran/{no:03d}.json", "w"), ensure_ascii=False, separators=(",", ":"))
assert len(surat) == 114 and sum(x["n"] for x in surat) == 6236
with open(keluar + "/isi-hafizh.js", "w") as f:
    f.write("/* Dibuat oleh tools/hafizh/buat-isi-hafizh.py — jangan diubah manual. Teks Arab (di quran/NNN.json): Tanzil Uthmani (tanzil.net). Terjemah: quran-json 3.1.2 (CC BY-SA 4.0). */\n")
    f.write("window.HAFIZH_ISI = " + json.dumps({"basmalah": BASMALAH, "grup": [g[0] for g in GRUP], "surat": surat}, ensure_ascii=False, separators=(",", ":")) + ";\n")
