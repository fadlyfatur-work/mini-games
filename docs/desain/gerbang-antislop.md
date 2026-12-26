# Gerbang anti-slop: layar HP dan TV

Tanggal 25 Desember 2026. Mode: sambil mengerjakan (dipilih Claude karena pengguna belum memilih).

Design Read: kendali HP dan layar TV untuk permainan keluarga, memakai bahasa visual Game Keluarga yang sudah ada (krem, tinta, emas, tombol berbibir, Lilita One dan Nunito), dial ENERGY 2 / RHYTHM 1 / MOTION 1.

Cara memeriksa: Chrome tanpa tampilan di laptop, 50 pemeriksaan klik dan tata letak pada 667x375, 932x430, 390x844, 844x390, dan 1280x720. Belum dicoba di HP asli.

## Gerbang wajib

| Aturan | Hasil | Bukti |
|---|---|---|
| R-02 tanpa em dash | LULUS | Dicari di `rancangan.html`, `rancangan.js`, `rancangan.css`, `penonton.js`: 0 |
| R-03 layar kecil | LULUS | Tidak ada geser samping atau elemen keluar layar; tombol dan isian HP minimal 44 px |
| R-17, R-18, R-36, R-38 | LULUS | Tidak ada statistik, testimoni, atau klaim. Isi ditandai "Data contoh", nama "Pemain 1" dst, kode "ABCD" |
| R-23 aset | LULUS | Ikon skill (SVG sendiri) dan judul teks dibuat atas permintaan desain; gambar robot dan item dipotret dari model sendiri |
| R-24 navigasi | LULUS | Pemilih layar hanya berisi layar yang ada; tautan bengkel menuju `rancangan.html` |
| R-25 kontras | LULUS | Teks di latar padat dihitung minimal 4,5:1; label di atas arena diberi latar gelap |
| R-26 tombol bekerja | LULUS | Daftar klik di bawah |
| R-27 keadaan | LULUS | Kosong (lobi TV), memuat ("Memuat arena...", "Menyambung..."), galat (kode salah, sambungan putus) |
| R-28 FAQ | Tidak berlaku | Tidak ada FAQ |
| R-32 keyboard | LULUS | Panah menggerakkan, Enter menaruh petasan, Escape menutup dialog, fokus terlihat |
| R-33 tanpa skrip tambalan | LULUS | Gaya dan perilaku ditulis di berkas sumber; tidak ada skrip tambalan di repo |
| R-34 tema | LULUS | Satu tema |
| R-35 dijalankan | LULUS | Konsol tanpa galat atau peringatan |
| R-37 arah desain | LULUS | Mengikuti `kartu.css` dan layar Game Keluarga |
| R-39 semantik | LULUS | `lang="id"`, judul, `main`, `nav`, satu `h1` per layar, label isian, `aria-label` tombol ikon. Analog gerak berkursor `grab` karena digeser |
| R-40 kinerja | LULUS | Gambar berukuran tetap, tanpa skrip pihak ketiga. Kelancaran belum diukur |

## Klik

Gabung: nama kosong ditolak, kode salah ditolak, tampil "Menyambung...", membuka pilih robot. Pilih: robot berganti, robot terpakai nonaktif, Siap membuka layar bermain. Bermain: analog menggerakkan robot, ketuk menaruh, geser melempar, meledak lalu jatah kembali, skill menghitung mundur, Keluar membuka dialog, Keluar kembali ke gabung. Gugur: kulit pisang berjeda. Putus: Coba sekarang. Hasil: Main lagi, Keluar ruang. TV: Mulai nonaktif tanpa pemain, Tambah bot sampai 5, pilih arena, Mulai ronde, Main lagi, Kembali ke lobi.

## Alasan tiap teknik (R-01, R-06, R-12, R-31)

- Bayangan bibir bawah dan garis tepi: penanda bisa ditekan, sama dengan Ular Tangga.
- Lilita One untuk judul dan angka, Nunito untuk teks: huruf yang sudah dipakai rangkaian ini.
- Emas untuk tindakan utama; merah hanya untuk petasan dan bahaya.
- Warna robot di belakang gambar robot: menyamakan pemain di HP, TV, dan arena.
- Bulat hanya untuk analog dan skill: dikendalikan jempol.
- Satu gerak hiasan (ikon HP berputar, dua kali lalu berhenti): menunjukkan arah memutar.

## Tata letak dan keterbacaan

Fokus tiap layar: petasan (HP), waktu dan arena (TV main), tombol Mulai (lobi). Tidak memakai pola halaman pemasaran.
