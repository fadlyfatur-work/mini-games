# Gerbang antislop: halaman gerakan (`/perang-petasan/gerak.html`)

2026-12-26. Halaman pratinjau untuk menilai animasi. Energi 2, ritme 1, gerak 2: robot yang menjadi pusat, menu dan label polos.

| Butir | Hasil | Bukti |
|---|---|---|
| Teks tanpa em dash, tanpa angka atau klaim karangan (R-02, R-17, R-36, R-38) | PASS | Pencarian di empat berkas: 0. Teks hanya nama gerakan dan robot dari kode. |
| HP (R-03) | PASS | Lebar 390: tanpa luber, menu satu baris bisa digeser, tombol 44 px. |
| Kontras (R-25) | PASS | Putih di `#232634`, `#2E1F16` di `#E5A52B`. |
| Semua kendali bekerja (R-26, R-35) | PASS | Chrome tanpa kepala, 1280 dan 390: gambar bergerak, Jeda menghentikan, tautan Klon hologram membuka klipnya, tanpa galat konsol. |
| Memuat dan gagal (R-27) | PASS | "Memuat gerakan..."; dengan `efek-gerak.js` diblokir muncul "Gerakan gagal dimuat. Muat ulang halaman." Tidak ada keadaan kosong karena tidak ada data. |
| Keyboard dan semantik (R-32, R-39) | PASS | `button` dan `a` asli, fokus bawaan peramban, `main`, `nav`, satu `h1`, `lang="id"`. Kurangi gerak: mulai dalam keadaan jeda (diperiksa di kode, tidak disetel di peramban). |
| Media dan skrip (R-40) | PASS | Tanpa gambar atau skrip pihak ketiga. Kinerja tidak diukur. |
| Hiasan tanpa alasan (R-01, R-04, R-06, R-07, R-09, R-10, R-12, R-13) | PASS | Tidak ada gradien, ikon, lencana, kaca, atau bayangan di halaman. Lantai petak = petak arena. |

2026-12-26, tambahan adegan penonton: diklik di lebar 1280 dan 390 (bergerak, Jeda menghentikan, tautan berpindah adegan, tanpa luber, tanpa galat konsol). Tidak ada elemen antarmuka baru selain tautan di menu yang sama.
