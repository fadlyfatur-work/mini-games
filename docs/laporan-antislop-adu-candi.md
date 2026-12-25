# Laporan pemeriksaan Adu Candi (25 Desember 2026)

Mode antislop: selama pengerjaan.

## Yang dijalankan

| Pemeriksaan | Hasil |
|---|---|
| `npm run uji` | 83 lolos, 0 gagal |
| `npm run cek` | tanpa galat tipe |
| `node uji/candi-server.mjs` | 8 dari 8 lolos |
| `node uji/candi-main.mjs` (latihan, ronde, layar, animasi) | keempatnya lolos |
| Klik menyeluruh kontrol yang tidak disentuh uji di atas | 138 butir lolos, 0 gagal |
| Satu ronde penuh: 1 layar, 3 HP Chrome, satu diputus 45 detik | selesai dalam 241 detik, konsol bersih |
| Berkas Ular Tangga terhadap titik awal cabang (`e857fea`) | tidak ada yang berubah |
| Berkas bersama (`worker.ts`, `wrangler.jsonc`, `sambungan.js`) | tambalannya cocok di atas `main` terbaru (`fe7c2ef`) |

Belum dijalankan: main sungguhan di HP lewat WiFi.

## Gerbang antislop

Arahan desain: gambar acuan retro dan pixel dari pengguna, serta `docs/rancangan-adu-candi.md`.
Pembacaan desain: permainan pesta keluarga, gaya pixel 16-bit retro, ENERGY 3 / RHYTHM 2 / MOTION 2. Baris ini baru ditulis sekarang, bukan sebelum pengerjaan.

### Gerbang wajib

| Aturan | Status | Bukti |
|---|---|---|
| R-02 tanda pisah panjang | LOLOS | Pencarian pada kode dan uji Adu Candi: tidak ada |
| R-03 ponsel | LOLOS dengan pengecualian | Tanpa gulir mendatar di 390 px dan 320 px; semua tombol minimal 44 px, kecuali petak papan (sekitar 30 sampai 36 px) yang sudah disetujui di rencana |
| R-17, R-18, R-23, R-36, R-38 data dan klaim | LOLOS | Tidak ada statistik, testimoni, atau klaim; semua angka berasal dari ronde yang berjalan. Gambar digambar dari kode sesuai rancangan |
| R-24 navigasi | LOLOS | Satu tautan (`/adu-candi/gabung`), alamatnya menjawab 200 |
| R-25 kontras | LOLOS | 13 pasangan warna teks utama dihitung, terendah 5,6 banding 1 |
| R-26, C-2 kontrol berfungsi | LOLOS | Lihat daftar klik di bawah |
| R-27 keadaan | LOLOS | Ruang kosong, "Membuat ruang...", "Menghubungi ruang...", server tak terjangkau, ruang tidak ditemukan, sambungan terputus |
| R-28 FAQ | TIDAK BERLAKU | Tidak ada FAQ |
| R-32 keyboard | LOLOS dengan catatan | Papan bisa dimainkan hanya dengan Tab, Enter, dan panah (uji `latihan`); Escape menutup chat dan membatalkan bidikan; fokus tampak. Dialog tidak mengurung fokus Tab |
| R-33 tanpa skrip tambal | LOLOS dengan catatan | Sebagian berkas disunting dengan skrip ganti teks sekali pakai sebagai alat edit. Tidak ada skrip tambal yang tersisa atau berjalan saat build |
| R-34 tema | TIDAK BERLAKU | Satu tema |
| R-35 dijalankan dan diklik | LOLOS | Lihat tabel di atas dan daftar klik |
| R-37 arahan desain | LOLOS | Acuan pengguna dan dokumen rancangan |
| R-39 aksesibilitas | SATU BUTIR TERBUKA | Nama, peran, kursor, `lang`, judul, dan gerakan dikurangi lolos. Tiga adegan berdurasi 6,3 detik (Amuk Batara Kala, Hukum Kalingga, Cetak Biru) tidak punya tombol jeda |
| R-40 kinerja | LOLOS dengan catatan | Tanpa gambar, video, atau skrip pihak ketiga. Fon dari Google Fonts dimuat lewat lembar gaya dengan `display=swap`; tanpa internet dipakai fon bawaan. Angka kinerja tidak diukur |

### Gerbang tujuan

| Teknik | Dipakai untuk |
|---|---|
| Latar kotak bergaris (R-07) | Meniru layar mulai retro dari acuan pengguna, juga terbaca sebagai petak candi |
| VT323 dan Press Start 2P (R-06) | Huruf bitmap untuk suasana 16-bit |
| Gradien (R-01) | Kisi latar, gerigi Cakra, dan penanda petak; bukan hiasan warna |
| Bayangan teks (R-12) | Hanya judul, seperti judul permainan lama |
| Gerak (R-19) | Spanduk menghentak sekali saat ada kejadian; adegan menjelaskan akibat kartu dan power up; arwah bergeser saat ditekan |
| Glow, kaca buram, lencana kapsul, ikon generik, ilustrasi pustaka | Tidak dipakai |

### Keaktifan dan mutu

- Satu pusat perhatian per layar: LOLOS (tombol jingga, lalu adegan di tengah arena).
- Satu aksen: LOLOS (jingga).
- Motif pengenal: LOLOS (candi yang tumbuh dan langit malam menuju fajar).
- Pembacaan desain dinyatakan sebelum membuat: GAGAL. Baru dinyatakan di laporan ini.
- R-05, R-11, R-15, R-16, R-20, R-21, R-29, R-30, R-31: LOLOS. Warna balok adalah isi permainan, bukan warna antarmuka. Bahasa visualnya milik sendiri dan namanya tidak memakai merek lain.

## Daftar klik

| Kontrol | Hasil |
|---|---|
| TV: YA, TIDAK | ruang dibuat; pesan santai dulu |
| TV: mode Santai dan Gelut | HP ikut berubah |
| TV: Tambah bot, Hapus, Pilih karakter, Kembali ke ruang tunggu | masing-masing berpindah atau mengubah daftar |
| TV: Main lagi, Ke ruang tunggu (hasil) | ronde baru; kembali ke lobi |
| HP: Masuk ruang (kosong, kode salah, benar) | dua pesan galat, lalu masuk |
| HP: mode, Tambah bot, Hapus, Mulai, Keluar dari ruang | bekerja |
| HP: pilih tokoh, balok, petak, seret | bekerja |
| HP: power up (langsung, pilih sasaran, Cetak Biru, Batal) | bekerja |
| HP: kartu dan sasaran, chat dan emot, Escape | bekerja |
| HP: empat tombol arwah | arwah bergeser di TV; di tepi layar berhenti |
| HP: Main lagi (hasil dan latihan), Ke ruang tunggu | bekerja |

## Yang diperbaiki saat pemeriksaan

- Layar ruang tunggu, pilih tokoh, arena, dan hasil di TV tidak punya judul `h1`.
- Gambar candi per pemain di TV berlabel tanpa `role="img"`.
- HP menulis "Ke lobi", TV menulis "Ke ruang tunggu".
- Halaman TV yang dibuka dari HP tidak punya jalan masuk seukuran jari.

## Angka yang perlu disetel setelah main sungguhan

- Mode Gelut, candi 60: dalam 2000 ronde bot, hanya 1 ronde dimenangkan lewat candi penuh, 943 lewat gugur, 56 habis waktu. Rata-rata 392 detik.
- Mode Santai, candi 30: 466 menang lewat candi, 534 lewat gugur. Rata-rata 361 detik.
- Adegan di TV menutup bagian tengah arena selama 3 sampai 6 detik. Pada ronde ramai, papan bisa sering tertutup.
