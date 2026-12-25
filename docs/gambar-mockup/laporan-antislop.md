# Pemeriksaan antislop: mockup Adu Candi

Mode: selama pengerjaan. Design Read: mockup layar game keluarga (TV dan HP), gaya pixel retro zaman kerajaan, dial ENERGY 3 / RHYTHM 2 / MOTION 2 (MOTION dinaikkan dari 1 karena arwah memang bergerak).

## Alasan pilihan

- Ungu malam, garis kotak, dan jingga: mengikuti gambar acuan pengguna.
- Press Start 2P untuk judul dan angka besar seperti acuan; VT323 untuk teks karena angkanya jelas.
- Warna antarmuka: malam, panel, gading, aksen jingga, dan biru untuk Cakra. Warna tokoh dan balok adalah warna gambar permainan.
- Sudut kaku tanpa bayangan lembut: sesuai pixel art.

## Gerbang wajib

| Aturan | Hasil | Bukti |
|---|---|---|
| R-02 tanpa em dash | PASS | pencarian di berkas mockup: 0 |
| R-03 ponsel | FAIL sebagian | di lebar 390 px tidak ada geser samping, tetapi petak papan HP hanya sekitar 32 px (kurang dari 44 px) karena papan 10 kolom sesuai permintaan papan melebar; balok bisa diseret. Layar TV diperkecil di ponsel, jadi tombolnya juga lebih kecil |
| R-17, R-18, R-36, R-38 data dan klaim | PASS | nama, kode, angka, dan tokoh ditandai contoh; tidak ada testimoni atau klaim |
| R-23 aset | PASS | gambar tokoh dibuat atas permintaan pengguna; QR berupa penanda |
| R-24, R-26 tombol | PASS | semua tombol di 9 layar diklik otomatis (131 klik), tanpa galat |
| R-25 kontras | PASS | pasangan teks utama 5,6:1 sampai 15:1 |
| R-27 keadaan | PASS | ruang tunggu kosong, memuat dan galat di layar gabung |
| R-28 FAQ | PASS | tidak ada FAQ |
| R-32 papan ketik | PASS dari kode | tombol asli dengan garis fokus, Escape menutup menu chat; Tab belum diuji dengan tombol sungguhan |
| R-33, R-34 | PASS | fitur ditulis di sumbernya; satu tema |
| R-35 dijalankan | PASS | Chrome tanpa jendela: 0 galat; YA membuka ruang tunggu, TIDAK memberi pesan, kode salah ditolak, kode K7MP masuk, balok ditaruh di petak, power up, chat (emot dan teks cepat), dan arwah berfungsi; seret dengan jari belum diuji di HP sungguhan |
| R-37 arah desain | PASS | dua gambar acuan dari pengguna |
| R-39 semantik | PASS | lang, title, header, nav, main, footer, satu h1, label pada isian; gerak berhenti bila diminta, arwah punya tombol jeda |
| R-40 kinerja | PASS dari kode | tanpa skrip pihak ketiga; canvas berukuran tetap; angka kinerja tidak diukur |

## Animasi GIF

15 GIF (13 berukuran 768 x 512, dan 2 untuk HP berukuran 480 x 864), 40 sampai 76 bingkai pada 12 bingkai per detik. Gerak menjelaskan efek tiap power up, kartu serangan, dan Genderang Perang (R-19). Diperiksa dari bingkai tengah dan akhir, bukan diputar satu per satu. GIF contoh berulang terus tanpa tombol jeda; di permainan diputar sekali. Kilatan paling cepat sekitar 2 kali per detik.

## Teknik dan kualitas

Tidak ada gradien warna, kaca, cahaya, lencana, ikon pustaka, atau emoji. Garis latar berasal dari acuan. Gerak hanya spanduk serangan dan arwah. Tiap layar punya satu pusat perhatian, dan motifnya adalah batu candi serta huruf arkade.
