# Menyusun isi Jilid 1 Tangga Mengaji (huruf tunggal, belum sambung). Hasil: tangga-mengaji/isi-jilid1.js
import json, random, sys
F, K, D = "َ", "ِ", "ُ"          # fathah, kasrah, dhammah
FT, KT, DT = "ً", "ٍ", "ٌ"       # fathatain, kasratain, dhammatain
HUR = [  # huruf, bunyi dasar (latin untuk pendamping)
 ("أ","'"),("ب","b"),("ت","t"),("ث","ts"),("ج","j"),("ح","ḥ"),("خ","kh"),("د","d"),("ذ","dz"),("ر","r"),
 ("ز","z"),("س","s"),("ش","sy"),("ص","ṣ"),("ض","ḍ"),("ط","ṭ"),("ظ","ẓ"),("ع","‘"),("غ","gh"),("ف","f"),
 ("ق","q"),("ك","k"),("ل","l"),("م","m"),("ن","n"),("و","w"),("ه","h"),("ء","'"),("ي","y")]
KONS = dict(HUR)
def suku(h, tanda):
    base = h
    if h == "أ" and tanda in (K, KT): base = "إ"
    v = {F:"a",K:"i",D:"u",FT:"an",KT:"in",DT:"un"}[tanda]
    c = KONS[h]; c = "" if c == "'" else c
    if c == "‘": c = "‘"
    return base + tanda, (c + v)
def baris(items):
    return {"ar": " ".join(i[0] for i in items), "lat": " ".join(i[1] for i in items)}

rnd = random.Random(1446)
def buat_baris(baru, kenal, tanda_list, n=8, panjang=(2,3)):
    """baru: huruf baru; kenal: huruf yang sudah dipelajari; tanda_list: harakat yang dipakai (baris campur)."""
    out, seen = [], set()
    tb = tanda_list[0]
    for h in baru:
        r = baris([suku(h, tb)]); out.append(r); seen.add(r["ar"])
    pool_baru = list(baru); pool = list(dict.fromkeys(list(baru) + list(kenal)))
    tries = 0
    while len(out) < n and tries < 500:
        tries += 1
        L = rnd.choice(range(panjang[0], panjang[1]+1))
        items = [suku(rnd.choice(pool_baru), tb)]
        while len(items) < L:
            h = rnd.choice(pool); t = rnd.choice(tanda_list)
            items.append(suku(h, t))
        rnd.shuffle(items)
        if len({i[0] for i in items}) < len(items) - 1: continue
        r = baris(items)
        if r["ar"] in seen: continue
        seen.add(r["ar"]); out.append(r)
    return out

huruf = [h for h,_ in HUR]
tangga, bagian = [], []
def tambah(bag, judul, rows, ulang=False):
    tangga.append({"id": "j1t%d" % (len(tangga)+1), "bagian": bag, "judul": judul, "ulang": ulang, "baris": rows})

# Bagian 1: fathah, 2-3 huruf baru per tangga, ulangan tiap 4 tangga
grup = [["أ","ب"],["ت","ث"],["ج","ح"],["خ","د"],["ذ","ر"],["ز","س"],["ش","ص"],["ض","ط"],["ظ","ع"],["غ","ف"],["ق","ك"],["ل","م"],["ن","و"],["ه","ء","ي"]]
kenal = []
for gi, g in enumerate(grup):
    rows = buat_baris(g, kenal[-8:], [F], n=8, panjang=(2,3))
    tambah("fathah", " ".join(suku(h,F)[1] for h in g), rows)
    kenal += g
    if gi in (3, 7, 11, 13):
        awal = 0 if gi == 3 else {7:8,11:16,13:22}[gi]
        sel = kenal[awal:]
        rows = buat_baris([], [], [F], n=0)
        rows = []
        seen=set()
        while len(rows) < 8:
            items = [suku(rnd.choice(sel), F) for _ in range(rnd.choice([3,4]))]
            r = baris(items)
            if r["ar"] in seen or len({i[0] for i in items}) < len(items): continue
            seen.add(r["ar"]); rows.append(r)
        tambah("fathah", "Ulangan " + suku(sel[0],F)[1] + " – " + suku(sel[-1],F)[1], rows, True)

# Bagian 2 dan 3: kasrah, dhammah (7 huruf per tangga, dicampur dengan harakat sebelumnya)
for tanda, nama, campur in ((K, "kasrah", [K, F]), (D, "dhammah", [D, F, K])):
    for i in range(4):
        g = huruf[i*7:(i+1)*7] if i < 3 else huruf[21:]
        singles = [baris([suku(h, tanda)]) for h in g]
        rows = [baris([suku(h, tanda) for h in g[:4]]), baris([suku(h, tanda) for h in g[4:]])]
        rows += buat_baris(g, [], campur, n=6, panjang=(2,3))[len(g):] if False else []
        seen = {r["ar"] for r in rows}
        while len(rows) < 8:
            items = [suku(rnd.choice(g), tanda)] + [suku(rnd.choice(g), rnd.choice(campur)) for _ in range(rnd.choice([1,2]))]
            rnd.shuffle(items); r = baris(items)
            if r["ar"] in seen or len({i[0] for i in items}) < len(items): continue
            seen.add(r["ar"]); rows.append(r)
        tambah(nama, suku(g[0],tanda)[1] + " – " + suku(g[-1],tanda)[1], rows)
    rows=[]; seen=set()
    while len(rows) < 8:
        items = [suku(rnd.choice(huruf), rnd.choice(campur)) for _ in range(3)]
        r = baris(items)
        if r["ar"] in seen or len({i[0] for i in items}) < 3: continue
        seen.add(r["ar"]); rows.append(r)
    tambah(nama, "Ulangan " + nama, rows, True)

# Bagian 4: tiga harakat bergantian (ba bi bu)
for i in range(2):
    g = huruf[i*14:(i+1)*14+(1 if i else 0)]
    rows = []
    for h in rnd.sample(g, 4): rows.append(baris([suku(h,F), suku(h,K), suku(h,D)]))
    seen = {r["ar"] for r in rows}
    while len(rows) < 8:
        items = [suku(rnd.choice(g), t) for t in rnd.sample([F,K,D],3)]
        r = baris(items)
        if r["ar"] in seen or len({i[0] for i in items}) < 3: continue
        seen.add(r["ar"]); rows.append(r)
    tambah("campur", "a i u: " + suku(g[0],F)[1] + " – " + suku(g[-1],F)[1], rows)

# Bagian 5: tanwin (huruf tunggal)
for tanda, nama in ((FT,"an"),(KT,"in"),(DT,"un")):
    g = rnd.sample([h for h in huruf if h not in ("ء",)], 10)
    rows = [baris([suku(h, tanda)]) for h in g[:3]]
    seen = {r["ar"] for r in rows}
    while len(rows) < 8:
        items = [suku(rnd.choice(g), tanda), suku(rnd.choice(g), rnd.choice([F,K,D]))]
        rnd.shuffle(items); r = baris(items)
        if r["ar"] in seen or items[0][0][0] == items[1][0][0]: continue
        seen.add(r["ar"]); rows.append(r)
    tambah("tanwin", "Tanwin " + nama, rows)
rows=[]; seen=set()
while len(rows) < 8:
    items = [suku(rnd.choice(huruf[:-2]), rnd.choice([FT,KT,DT])), suku(rnd.choice(huruf), rnd.choice([F,K,D,FT,KT,DT]))]
    r = baris(items)
    if r["ar"] in seen: continue
    seen.add(r["ar"]); rows.append(r)
tambah("tanwin", "Ulangan tanwin", rows, True)

# Ujian Jilid 1
rows=[]; seen=set()
while len(rows) < 10:
    items = [suku(rnd.choice(huruf), rnd.choice([F,K,D,F,K,D,FT,KT,DT])) for _ in range(3)]
    r = baris(items)
    if r["ar"] in seen or len({i[0][0] for i in items}) < 3: continue
    seen.add(r["ar"]); rows.append(r)
tambah("ujian", "Ujian Jilid 1", rows, True)

BAG = [
 {"id":"fathah","judul":"Fathah: a, ba, ta","warna":"#FF8A3D"},
 {"id":"kasrah","judul":"Kasrah: i, bi, ti","warna":"#3FA9F5"},
 {"id":"dhammah","judul":"Dhammah: u, bu, tu","warna":"#9B6BF2"},
 {"id":"campur","judul":"Campur: ba bi bu","warna":"#F25CA2"},
 {"id":"tanwin","judul":"Tanwin: ban bin bun","warna":"#2FB57C"},
 {"id":"ujian","judul":"Ujian Jilid 1","warna":"#F2B705"}]
js = ("// DIBUAT OTOMATIS oleh tools/buat-isi-mengaji.py. Ubah skripnya, bukan file ini.\n"
      "// Jilid 1: 29 huruf tunggal (belum sambung) dengan fathah, kasrah, dhammah, dan tanwin.\n"
      "// WAJIB diperiksa ustadz/ustadzah sebelum dijual.\n"
      "window.MENGAJI_J1 = " + json.dumps({"bagian": BAG, "tangga": tangga}, ensure_ascii=False, indent=0) + ";\n")
open(sys.argv[1], "w").write(js)
print(len(tangga), "tangga,", sum(len(t["baris"]) for t in tangga), "baris")
for t in tangga: print(t["id"], t["bagian"], t["judul"], "|", " / ".join(b["lat"] for b in t["baris"][:4]))
