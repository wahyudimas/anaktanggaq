# Penilai suara Tangga Mengaji (tahap 2): hasil uji

Model: `tangga-mengaji/model/penilai-hijaiyah-v1.onnx` (20,5 MB, int8), dijalankan di browser
dengan onnxruntime-web (wasm). Suara anak tidak dikirim ke mana pun.

## Isinya
- **Telinga**: encoder Whisper-base yang sudah dilatih bacaan Quran
  (`tarteel-ai/whisper-base-ar-quran`, Apache-2.0), dipotong untuk input 2 detik.
- **Kepala**: pengenal 84 suku kata (28 huruf × fathah/kasrah/dhammah), dilatih dengan
  dataset `Reinjin/Pelafalan_Huruf_Hijaiyah` (AFL-3.0): 8.904 rekaman, 53 santri MTs/MA
  Pondok Tahfidz Yanbu'ul Qur'an Kudus. Ditambah salinan suara yang dinaikkan ±15%
  supaya lebih mirip suara anak.
- Encoder dibekukan; hanya kepala yang dilatih (CPU, beberapa menit).

## Cara uji (jujur)
Uji silang 5 putaran **per santri**: santri yang dipakai menguji tidak pernah didengar saat
latihan. Angka di bawah = gabungan 5 putaran (8.904 rekaman). Ambang dipakai: 0,25.

| Ukuran | Suara asli santri | Suara dinaikkan (mirip anak) |
|---|---|---|
| Tebakan tepat dari 84 suku kata | 87,7% | 84,6% |
| Harakat tepat (a/i/u) | 99,2% | 99,2% |
| Bacaan benar tapi ditolak (per percobaan) | 9,8% | 12,5% |
| Huruf mirip diterima sebagai benar | 5,9% | 6,6% |
| Huruf lain (tidak mirip) diterima | 0,6% | 0,7% |

Huruf mirip yang lolos padahal salah (suara asli, ambang 0,25):
ح↔ه 1,9% · ك↔ق 0,8% · س↔ش 0,9% · ء↔ع 2,7% · خ↔ح 3,3% · ث↔ذ 1,6% · غ↔ر 0,8% ·
ت↔ط 5,5% · ز↔ظ 4,6% · د↔ض 7,1% · س↔ص 7,5% · ذ↔ز 8,2% · **ث↔س 13,8%** · **ذ↔ظ 24,4%**.

Suku kata yang paling sering salah dikenali: ظُ 37%, ظِ 46%, ذِ 57%, ذُ 62% benar.
Sebagian karena santri sendiri melafalkan ذ/ظ/ز mirip (logat Indonesia), jadi labelnya
tidak selalu bersih.

Ambang lain (suara asli): 0,15 → tolak benar 6,7%, terima mirip 8,7% ·
0,35 → 13,3% / 4,2% · 0,5 → 18,8% / 2,7%.

## Batasan yang perlu diketahui
- **Belum diuji dengan suara anak TK/SD asli.** Data latihan = remaja 12–18 tahun.
  Suara "mirip anak" hanya tiruan (suara dinaikkan). Perlu rekaman anak sungguhan
  (dengan izin orang tua) untuk angka yang pasti.
- **Tanwin** (ban, bin, bun) dinilai seperti fathah/kasrah/dhammah biasa; bunyi "n" di
  akhir belum dicek.
- Baris berisi beberapa huruf dipotong per bunyi berdasarkan jeda. Kalau anak membaca
  tanpa jeda, potongannya bisa salah.
- Versi int8 sama tebakannya dengan versi asli pada 98,8% rekaman.
- Waktu menilai: ±0,2 dtk per suku kata di laptop; di HP kira-kira 0,5–1 dtk.

## Mengulang
1. `1-ekstrak-fitur.py 1.0` dan `1-ekstrak-fitur.py 1.15` (fitur encoder, ±2 menit tiap set)
2. `2-latih-dan-uji.py` (uji silang per santri, menulis `hasil-uji-silang.json`)
3. `3-ekspor-onnx.py` (latih dengan semua data, ekspor ONNX + int8)
4. `4-cek-int8.py` (bandingkan int8 vs asli, simpan filter mel)
Model dan dataset diunduh dari huggingface.co ke `/tmp/m` dan `/tmp/ds/x`.

## Versi 2 (14 Des 2026): lebih ramah suara perempuan & anak

Masalah: bacaan benar sering ditolak. Penyebab utama: data latih berisi suara santri (kebanyakan laki-laki),
sedangkan suara ibu dan anak jauh lebih tinggi. Dengan suara dinaikkan 4 semitone, model v1 hanya benar 7 dari 15 kasus uji.

Perbaikan:
- Kepala model dilatih ulang dengan suara asli + dinaikkan 1,15×, 1,3×, dan 1,45× (meniru suara perempuan/anak).
  Skrip: `2b-latih-suara-tinggi.py` (FAKTOR=1.0,1.15,1.3,1.45). Fitur 1,3 dan 1,45 dibuat dengan `1-ekstrak-fitur.py 1.3`.
- Ambang diturunkan ke 0,10, dan bacaan juga diterima bila tebakan teratas = huruf yang benar.
- Seluruh ucapan didengar: suku kata dicari berurutan di semua potongan bunyi (potongan panjang dibelah di titik paling pelan),
  jadi mengulang, "eee…", atau salah lalu membetulkan tetap lolos. Baris ≥3 suku kata boleh satu suku kata "hampir" (≥0,03).

Uji silang per penutur (5 lipatan, penutur uji tidak ikut dilatih), per suku kata, aturan baru (≥0,10 atau tebakan teratas):

| Suara | Bacaan benar ditolak | Huruf mirip diterima |
|---|---|---|
| asli | 5,2% | 13,5% |
| dinaikkan 1,15× | 5,5% | 14,5% |
| dinaikkan 1,3× | 6,9% | 15,8% |
| dinaikkan 1,45× | 9,0% | 16,7% |

Bandingkan v1 (ambang 0,25): 9,8% bacaan benar ditolak pada suara asli dan 12,5% pada 1,15×.
Gantinya, huruf mirip (mis. ث/س, ذ/ظ) lebih sering lolos. Belum diuji dengan rekaman anak sungguhan.
