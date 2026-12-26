# Gerbang anti-slop: permainan (layar HP dan TV)

Tanggal 26 Desember 2026. Mode: sambil mengerjakan.

Design Read: kendali HP dan layar TV untuk permainan keluarga, bahasa visual Game Keluarga (krem, tinta, emas, tombol berbibir, Lilita One dan Nunito), mengikuti `rancangan.html` yang sudah disetujui. Dial ENERGY 2 / RHYTHM 1 / MOTION 2 (gerak naik dari 1 karena robot, ledakan, dan penonton bergerak).

Cara memeriksa: Chrome tanpa tampilan di laptop, HP 812x375 dan 375x812, TV 1280x720 dan 1920x1080, server dengan ronde 30 detik. **Belum dimainkan di HP asli dan belum diukur FPS-nya.**

## Gerbang wajib

| Aturan | Hasil | Bukti |
|---|---|---|
| R-02 tanpa em dash | LULUS | Dicari di `hp.*`, `layar.js`, `index.html`, `gaya.css`, `potret.js`, `gambar.js`, `robot.js`: 0 |
| R-03 layar kecil | LULUS | Uji HP: tidak ada geser mendatar di tiap layar; tiap tombol di layar bermain minimal 44 px dan kontrol menutup paling banyak 18% layar 812x375 (terukur 15,9%). Uji TV: tidak ada elemen keluar bingkai atau tulisan terpotong, termasuk nama 12 huruf |
| R-17, R-18, R-36, R-38 | LULUS | Tidak ada statistik, testimoni, klaim, atau isi contoh; semua angka berasal dari keadaan ronde |
| R-23 aset | LULUS | Potret robot, item, dan petasan dari model sendiri; ikon skill SVG sendiri dari rancangan |
| R-24 navigasi | LULUS | Tidak ada tautan navigasi |
| R-25 kontras | LULUS | Dihitung: tinta/krem 12,75; tinta-2/krem 8,25; merah tua/alas 5,59; nonaktif 6,87; putih/merah tua 6,45; tinta/emas 7,53; putih/label gelap 17,88 |
| R-26 tombol bekerja | LULUS | Daftar klik di bawah |
| R-27 keadaan | LULUS | Kosong (lima kursi "Kosong"), memuat ("Menyiapkan ruang...", "Memuat arena..."), galat (ruang gagal dibuat, sambungan putus, dibuka di tempat lain, ruang tidak ditemukan) |
| R-28 FAQ | Tidak berlaku | Tidak ada FAQ |
| R-32 keyboard | LULUS | HP: panah, `f`, Escape diuji; `e` memakai jalur yang sama dengan `f` (diperiksa di kode). TV: Enter dan spasi diuji; fokus terlihat (garis biru) |
| R-33 tanpa skrip tambalan | LULUS | Semua perilaku ada di berkas sumber |
| R-34 tema | LULUS | Satu tema |
| R-35 dijalankan | LULUS | Uji peramban TV, HP, dan ronde penuh: tanpa galat atau peringatan konsol |
| R-37 arah desain | LULUS | `rancangan.html` dan `kartu.css` |
| R-39 semantik dan gerak | BELUM PENUH (lobi dan hasil) | `lang="id"`, judul, `main`, label isian, nama untuk tombol ikon (termasuk analog tanpa teks). Kurangi gerak: penonton diam (diuji). Selama ronde, tombol Jeda menghentikan dunia dan penonton (waktu diuji berhenti). Di lobi dan layar hasil TV penonton tetap bergerak tanpa tombol jeda |
| R-40 kinerja | LULUS | Gambar berukuran tetap, tanpa skrip pihak ketiga. FPS belum diukur |

## Klik

**TV** (`uji/petasan-tv-peramban.mjs`)

- Coba lagi: sesudah ruang gagal dibuat, kode dan QR muncul.
- Tambah bot: kursi terisi; nonaktif saat lima.
- Hapus bot: kursi kosong lagi.
- Mulai ronde: tersembunyi sebelum syarat terpenuhi dan semua pemain siap; lalu memulai hitung mundur.
- Main lagi: lobi tampil.
- Pilihan arena (4): `aria-pressed` pindah dan arena berganti.
- Jeda, Lanjutkan, Escape: waktu berhenti lalu jalan lagi.
- Layar penuh: masuk dan keluar.

**HP** (`uji/petasan-hp-peramban.mjs`)

- Ikut bermain: daftar robot tampil.
- Kartu robot: terpilih di server; robot terpakai nonaktif.
- Siap: menjadi "Sudah siap" (ketua) atau "Menunggu ketua memulai".
- Ketua ruang: pilih arena, Tambah bot, Hapus bot, dan Mulai ronde (muncul sesudah semua siap).
- Geser di luar kontroler: kamera mengintip, lalu kembali ke robot.
- HP tegak: layar diputar, analog mengikuti arah, dialog keluar ikut diputar.
- Analog gerak: robot berpindah.
- Skill: dipakai dengan jari kedua sambil analog ditahan, lalu jeda.
- Petasan: ketuk menaruh, geser melempar.
- Keluar dari ronde: dialog; Tetap main dan Escape menutup; Keluar kembali ke halaman gabung.
- Lempar kulit pisang: nonaktif dengan angka hitungan.
- Pakai di sini (sesudah dibuka di tab lain): kembali bermain.
- Jeda, Lanjutkan, Escape: server berhenti memajukan ronde lalu jalan lagi.
- Layar penuh: terbuka pada ketukan pertama; tombol menutup dan membukanya lagi. Di Safari iPhone tombolnya disembunyikan karena tidak didukung (belum diuji di iPhone).
- Main lagi: pilih robot lalu "Siap"; bila ditekan ketua, ruang kembali ke lobi.

Tidak diklik: "Coba sekarang" saat sinyal hilang (memakai fungsi yang sama dengan "Pakai di sini") dan "Keluar ruang" di layar hasil (memakai fungsi yang sama dengan tombol keluar).

## Alasan tiap teknik (R-01, R-06, R-12, R-31)

- Bayangan bibir bawah dan garis tepi: penanda bisa ditekan, sama dengan Ular Tangga.
- Lilita One untuk judul dan angka, Nunito untuk teks: huruf rangkaian Game Keluarga.
- Emas untuk tindakan utama; merah untuk petasan, bahaya, dan waktu genting.
- Warna robot di belakang potretnya: menyamakan pemain di HP, TV, dan arena.
- Bulat hanya untuk analog, skill, dan kulit pisang: dikendalikan jempol.
- Kontrol HP kecil, tembus pandang, dan tanpa teks: diminta pengguna supaya arena tidak tertutup.
- Lobi dua panel: kiri untuk bergabung, kanan untuk yang sudah bergabung.
