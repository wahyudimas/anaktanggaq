# Anak Tangga Q — Website

Situs statis satu halaman untuk Anak Tangga Q.

## Struktur

- `index.html` — seluruh konten halaman
- `styles.css` — warna, tipografi, layout responsif
- `script.js` — tahun dinamis + penanda navigasi
- `.nojekyll` — memberitahu GitHub Pages agar tidak memproses dengan Jekyll

## Publish

Situs ini di-deploy ke GitHub Pages:

```
https://anaktanggaq.pages.dev/
```

Untuk memperbarui:

```sh
git add .
git commit -m "Update situs"
git push
```

GitHub Pages akan otomatis build ulang dalam beberapa menit.

## Domain kustom

Kalau domain `anaktanggaq.com` sudah aktif:

1. Tambahkan file `CNAME` berisi `anaktanggaq.com`
2. Di GitHub: Settings → Pages → Custom domain → `anaktanggaq.com`
3. Di pengaturan DNS: A record ke `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`

## Game belajar (`game/`)

Game edukasi statis, jalan di browser (HP/tablet/desktop), tanpa server, bisa offline setelah dibuka sekali.

Isi:
- **Tangga harian:** Calistung 30 hari, Hijaiyah 30 hari (28 huruf + ulangan + kelulusan), Petualangan 60 hari (6 dunia)
- **Taman Latihan:** 7 keterampilan (Huruf A–Z, Membaca, Angka, Berhitung, Hijaiyah, Logika, Warna & Bentuk) × 12 level
- **Papan Rutinitas:** kegiatan pagi & malam yang dicentang anak setiap hari
- 30+ jenis aktivitas, 120 stiker, sertifikat cetak, hingga 4 profil anak, area orang tua

File:
- `game/index.html` — halaman game
- `game/content.js` — data kata, huruf hijaiyah, dunia, rencana harian, level latihan, rutinitas
- `game/acts.js`, `game/acts2.js` — aktivitas interaktif
- `game/app.js` — layar dan alur
- `game/core.js` — penyimpanan (localStorage), suara, maskot, efek, kode akses
- `game/config.js` — hari/level gratis, tautan toko, daftar hash kode akses
- `game/fonts/` — font yang disimpan sendiri (lisensi OFL)
- `tools/make-codes.js` — pembuat kode akses

### Kode akses

```sh
node tools/make-codes.js all 20     # Paket Lengkap: Calistung + Hijaiyah + Petualangan
node tools/make-codes.js hemat 20   # Paket Hemat: Calistung + Petualangan
node tools/make-codes.js cal 20     # Calistung saja
node tools/make-codes.js hij 20     # Hijaiyah saja
node tools/make-codes.js pet 20     # Petualangan saja
```

Kode ditampilkan di terminal untuk dikirim ke pembeli. Tempel baris `{ h: "...", scope: "..." }` ke `codes` di `game/config.js`. Hanya hash yang disimpan di repo. Kode membuka tangga harian sekaligus level Taman Latihan yang terkait.

> **Catatan keamanan:** karena situs ini statis dan repo publik, pembatas kode hanya mengunci tampilan. Orang yang paham teknis tetap bisa membuka semua hari lewat kode sumber, dan satu kode bisa dibagikan ke banyak orang. Untuk perlindungan sungguhan, pindahkan game ke hosting dengan login/pembayaran.

### Uji otomatis

Tambahkan `?test=1` pada alamat game untuk mode uji (jeda dipersingkat, semua hari terbuka).

## Lembar Kiko Online (`lembar-kiko/`)

Program 30 Hari Petualangan Kiko versi interaktif: 30 lembar harian + 6 bonus, dikerjakan dengan jari di layar (jiplak garis, taruh kancing, warnai bulatan, tarik garis, lingkari, pola, labirin, mewarnai). Tiap lembar punya tombol 🖨️ Cetak (satu halaman A4 dengan catatan Bunda).

- Coretan anak disimpan apa adanya (tidak diluruskan) sebagai Riwayat coretan per lembar, dan halaman depan menampilkan Perkembangan coretan (pertama vs terbaru).
- Tombol 🔀 Lembar baru membuat variasi baru dari latihan hari itu (seed berbeda). Ada 8 lembar Latihan Garis Ekstra (gunung, kotak, segitiga, mangkuk, lingkaran kecil, tangga, pusaran, pelangi).
- Tangga Level Kiko (`lembar-kiko/levels.js`): 6 level × 15 lembar (Jari Lincah, Garis & Bentuk, Mata Jeli, Angka 1–10, Huruf Pertama, Juara Kiko). Jenis permainan tambahan: kartu memori, sortir ke keranjang, urutkan, puzzle gambar, titik ke titik, hitung lalu pilih angka, huruf depan, jiplak angka dan huruf. Selesai satu level = lencana + sertifikat cetak.
- Hari 1–10 + Level 1 + bonus "Warnai Kiko dan Apel" + Ekstra 1 gratis; sisanya terbuka dengan kode `KIKO-XXXX` dari pembelian di Lynk.
- Buat kode: `node tools/make-kiko-code.js 1`, tempel hash ke `codes` di `lembar-kiko/config.js`.
- Data lembar ada di `SHEETS` di `lembar-kiko/kiko.js`, catatan Bunda di `lembar-kiko/catatan.js`.
- `?test=1` membuka semua lembar untuk uji.

## Tangga Mengaji (`tangga-mengaji/`) — prototipe

Latihan setoran huruf hijaiyah bertahap Jilid 1–6 (isi buatan sendiri, urutan umum TPA). Sekarang Jilid 1 lengkap: 35 tangga, 282 baris, huruf tunggal (belum sambung) dengan fathah, kasrah, dhammah, campuran, tanwin, dan ujian. Belum ditautkan dari beranda (`noindex`).

- Alur: huruf tampil besar → (🔊 contoh bila ada) → Kiko **langsung mendengarkan** tanpa ditekan → menilai otomatis → lulus lanjut sendiri, belum lulus coba lagi (maks 3, lalu dilatih besok). Diam 8 detik → Kiko menunggu sampai 🎤 diketuk.
- Penilai tahap 1 (di perangkat): ada suara, jumlah potongan bunyi, panjang bunyi. Belum menilai ketepatan huruf.
- Penilai tahap 2: model pengenal bunyi Arab dipasang lewat `window.PENILAI_MODEL(pcm16k, baris) → { skor }` (lihat `mengaji.js`).
- Suara anak tidak dikirim atau disimpan. Catatan setoran dan bintang di `localStorage` (`atq-mengaji-v1`), Kartu prestasi bisa dicetak.
- Isi: `isi-jilid1.js` dibuat oleh `python3 tools/buat-isi-mengaji.py tangga-mengaji/isi-jilid1.js`; tips makhraj dan file suara contoh di `isi.js`. Semua teks Arab, latin, dan tips wajib dicek ustadz/ustadzah sebelum dijual.
- `?test=1` untuk uji otomatis.

## Dompet (`dompet/`)

Catatan pengeluaran keluarga di `https://anaktanggaq.pages.dev/dompet/`. Statis, tanpa server dan tanpa akun. Bisa dibuka offline setelah dibuka sekali.

- `dompet/dompet.js`: data, hitungan, layar, dan aksi. Kategori dan kata kuncinya ada di `CATS`, pembagian bujet awal di `SHARE`.
- `dompet/alat.js`: ikon, format rupiah, pembaca nominal ("15rb", "2,5jt") dan tanggal ("kemarin", "tgl 12").
- `dompet/sw.js`: cache offline. Naikkan `V` kalau daftar berkasnya berubah.
- Catatan tersimpan di `localStorage` (`atq-dompet-v1`) di browser pemakai. Tidak ada data yang dikirim, dan halaman ini sengaja tidak memasang Meta Pixel.
- Font Plus Jakarta Sans (OFL), ikon Lucide (ISC), gambar Fluent Emoji dari Microsoft (MIT).
- Tombol pasang di kanan atas dan di Pengaturan membuka jendela pasang browser, atau petunjuk sesuai browsernya (iPhone tidak punya jendela pasang). Keduanya hilang kalau Dompet sudah terpasang.
- Halaman dikunci supaya tidak bergeser. Hanya `.screen`, `.sheet`, dan deretan kartu yang bergulir (lihat "Scroll dan papan ketik di HP" di `dompet.js`).

## Alat Harian (`alat/`)

Dua belas aplikasi untuk orang dewasa, sengaja dipisah dari produk anak: halaman kumpulannya sendiri di `/alat/`, tanpa Kiko, dan dari beranda hanya ada satu tautan di bagian bawah.

| Folder | Aplikasi |
| --- | --- |
| `laundry` `kos` `barbershop` `invoice` `gaji` `menu-qr` | Kasir Laundry, Pengelola Kos, Kasir Barbershop, Invoice & Kuitansi, Absensi & Gaji, Menu QR |
| `harga-jual` `kue` `bangun` | Harga Jual, Kue Kering, Biaya Bangun |
| `muslimah` `makan` `affiliate` | Jurnal Muslimah, Rencana Makan, Asisten Affiliate |

- `inti.js` dan `inti.css` adalah mesin bersama (diturunkan dari Dompet): layar, panel, formulir, urungkan, cadangan, unduh Excel, cetak, WhatsApp, pasang aplikasi, dan perbaikan scroll di HP. Tiap `app.js` hanya berisi skema data, layar, panel, dan aksinya.
- Tanpa akun dan tanpa server. Data tiap aplikasi ada di `localStorage` dengan kunci `atq-alat-<folder>-v1`, dan selalu dirapikan lewat skema saat dibaca atau dipulihkan.
- Menu QR menyimpan seluruh menu di dalam alamat QR (`menu-qr/kode.js`), dibaca pelanggan di `menu-qr/lihat/`. Karena alamat itu bisa dibuat siapa saja, isinya diperiksa dan di-escape. Menu berubah berarti QR dicetak ulang.
- Kebutuhan bahan di Biaya Bangun dan takaran di Kue Kering adalah angka umum. Biaya Bangun perlu dicek ke AHSP terbaru, resep belum diuji di dapur, dan menu Rencana Makan belum diperiksa ahli gizi. Jurnal Muslimah tidak memuat ayat, hadis, atau hukum.
- `sw.js` membuat semuanya bisa dibuka tanpa internet. Kalau menambah berkas, masukkan ke daftarnya dan naikkan `V`.
- Pihak ketiga: qrcode-generator (MIT), fflate (MIT), ikon Lucide (ISC), Fluent Emoji (MIT), Plus Jakarta Sans (OFL).
