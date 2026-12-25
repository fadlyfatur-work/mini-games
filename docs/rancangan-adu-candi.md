# Rancangan: Adu Candi

Tanggal 25 Desember 2026. Cabang `battle-balok`.

Rancangan disetujui pengguna pada 25 Desember 2026. Tanda **(usulan)** berarti angka atau rincian yang belum dibahas satu per satu dan disetel saat uji main.

## Tujuan

Game kedua di Game Keluarga, setelah Ular Tangga Nusantara. Dua sampai lima orang menyusun balok batu candi di papan dan saling serang sebelum ayam berkokok. TV atau laptop menampilkan arena, tiap pemain memakai HP sendiri. **(usulan)** Alasannya sama dengan Ular Tangga: untuk dimainkan bersama keluarga.

### Harus tercapai

- Satu ronde paling lama 10 menit, langsung bisa dimainkan lagi.
- Menaruh balok di HP terasa langsung, tidak menunggu jaringan.
- TV menampilkan papan semua pemain berjejer, dua per baris (tiga bila lima pemain).
- Semua serangan datang dari pemain lain. Sistem tidak menyerang.
- Enam karakter bertema zaman kerajaan, masing-masing dengan ciri dan skill sendiri.
- Gaya retro pixel art.

### Bukan tujuan versi 1

Akun, riwayat skor, peringkat, mode satu pemain, simpan balok (hold), jeda, menu pemilih game, dan penonton yang ikut menyerang. **(usulan)**

### Yang harus dihindari

- Balok terasa telat saat diseret atau ditaruh.
- Serangan datang tanpa aba-aba sehingga terasa tidak adil.
- Satu skill jelas paling kuat.
- Meniru game lain di luar mekanik mainnya. Yang ditiru hanya cara main susun balok (gaya Block Blast): nama, tema, gambar, tampilan, dan suaranya buatan sendiri.
- Mengubah perilaku Ular Tangga.

## Batasan

- Server memakai paket gratis Cloudflare, satu Durable Object per ruang.
- Halaman di `publik/` tanpa langkah build.
- Semua teks berbahasa Indonesia.
- Pengguna mencoba di lokal dulu sebelum dipasang ke internet.

## Pilihan yang dipertimbangkan

### Format permainan

| Cara | Kelebihan | Kekurangan |
|---|---|---|
| Balok jatuh | Tegang, tombol cepat | Tujuh bentuk dan baris sampahnya berisiko melanggar hak cipta Tetris |
| **Susun balok di papan (dipilih)** | Risiko hak cipta lebih rendah, mudah dimainkan semua umur | Tidak ada balok yang jatuh, jadi tekanan datang dari batas waktu |

### Tempat menghitung papan

| Cara | Kelebihan | Kekurangan |
|---|---|---|
| **HP menghitung papannya sendiri, server mengatur jam dan serangan (dipilih)** | Langsung terasa, sinyal lambat hanya menunda serangan dan gambar di TV | HP yang diutak-atik bisa curang |
| Server menghitung semua papan | Satu sumber kebenaran, sulit curang | Tiap balok pulang pergi lewat jaringan |
| TV menghitung semua papan, HP hanya stik | Gambar TV paling tepat waktu | Tetap telat, dan game mati bila tab TV ditutup |

## Aturan main

### Alur

1. Layar utama membuat ruang dan menampilkan kode serta QR.
2. Pemain bergabung dari HP, mengetik nama, lalu memilih karakter. Satu karakter hanya untuk satu pemain.
3. Ketua (pemain yang masuk paling awal) atau layar pembuat ruang memilih mode, menambah bot bila mau, lalu memulai.
4. Hitungan mundur 3 detik, lalu ronde paling lama 10 menit.
5. Hasil tampil di TV dan HP, dengan tombol main lagi. Peringkat ditulis sebagai kemajuan candi (contoh: candi 52/60) beserta gambarnya, bukan jumlah garis.

Pemain 2 sampai 5, paling sedikit satu orang, bot paling banyak 4. Semua bermain bersamaan, tidak bergantian.

### Mode

| Mode | Candi selesai | Genderang Perang |
|---|---|---|
| Santai | 30 | tidak ada |
| Gelut | 60 | ada |

Aturan lain sama di kedua mode.

### Papan dan balok

- Papan melebar: 10 kolom x 8 baris.
- HP menawarkan 3 balok sekaligus. Ketiganya harus ditaruh dulu sebelum 3 balok baru muncul.
- Balok tidak bisa diputar.
- Bentuk balok 1 sampai 5 petak (garis, kotak, sudut, T, dan sejenisnya), digambar sebagai batu candi berukir. **(usulan)**
- Baris atau kolom yang terisi penuh terhapus. Keduanya disebut **garis**.
- Garis yang penuh karena puing atau kartu langsung dibersihkan tanpa memberi garis, Cakra, atau puing. **(usulan)**
- Tiap pemain mendapat balok acak sendiri.
- Tiap balok punya batas waktu 10 detik, dan 5 detik selama Genderang Perang (mode gelut). Bila habis, sistem menaruhnya di tempat acak yang muat.

### Kontrol di HP

Seret balok ke papan, atau ketuk balok lalu ketuk petaknya. Saat diseret, bayangan balok tampil di atas jari supaya tidak tertutup. Papan tetap 10 x 8 walau petaknya di HP hanya sekitar 32 px; ini diuji di HP asli paling awal. Selain itu ada tombol **Gunakan power up** (memakai skill karakter, aktif saat Cakra penuh), tombol kartu serangan, dan tombol ikon chat. Nama lawan muncul di bawah tombol power up saat ada serangan yang bisa dilepas.

### Chat

Tombol berikon gelembung chat, tanpa teks. Isinya emot wajah pixel (ketawa, nangis, marah, santai) dan teks cepat yang sudah disediakan. Pemain tidak mengetik sendiri. Pesan muncul di dekat namanya di TV, tidak memengaruhi permainan, dan ada jeda 5 detik antar pesan.

Teks cepat **(usulan)**: "Ampun!", "Mantap!", "Awas candimu!", "Cepat dikit!", "Sabar ya", "Main lagi yuk!".

### Menang dan kalah

- Sistem memeriksa apakah balok yang tersisa masih bisa dimasukkan, setelah tiap balok ditaruh dan setelah papan berubah karena puing, kartu, atau skill. Bila tidak satu pun muat, sistem mengganti balok itu dengan balok baru, paling sedikit satu di antaranya muat.
- Tiap pemain punya 3 nyawa per ronde. Tiap penggantian balok memakai satu nyawa. Bila tidak ada balok yang muat dan nyawa sudah habis, pemain gugur.
- Sisa nyawa terlihat di HP dan di TV. **(usulan)**
- Menang sebelum waktu habis: tinggal satu pemain, atau candinya jadi lebih dulu.
- Bila ayam berkokok, pemain tersisa dengan candi tertinggi menang. Bila sama, petak terisi paling sedikit menang. Bila masih sama, seri. **(usulan)**

## Saling serang

Semua serangan pemain dilepas manual dan sasarannya dipilih sendiri. Tidak ada serangan pemain yang otomatis.

| Garis dihapus sekaligus | Batu puing yang didapat **(usulan untuk 3 dan 4 garis)** |
|---|---|
| 1 | 1 |
| 2 | 2 |
| 3 | 4 |
| 4 atau lebih | 8 |

- Batu puing kusam muncul di petak kosong acak di papan sasaran. Ia ikut mengisi garis, jadi bisa dibersihkan.
- Puing yang didapat tidak langsung terkirim. Ia disimpan, lalu HP menampilkan "Kirim 4 puing ke:" dengan nama lawan yang belum gugur di bawah tombol power up. Ketuk satu nama untuk melepas seluruh simpanan ke lawan itu.
- Simpanan paling banyak 8 batu. Selebihnya hangus. **(usulan)**
- Robohan candi ikut disimpan dan dikirim bersama puing ke lawan yang dipilih.
- Skill yang punya sasaran (Keris Gandring): tekan **Gunakan power up**, lalu pilih nama lawan. Tekan lagi untuk batal. Skill tanpa sasaran langsung bekerja.
- HP dan TV menampilkan siapa yang terkena.
- Puing datang setelah aba-aba 2 detik.
- Menghapus garis sebelum puing masuk mengurangi puing yang menunggu. Sisa puing masuk ke simpanan. **(usulan)**
- Garis yang berisi puing dihitung seperti garis biasa.

### Kombo

Kombo terjadi bila balok yang ditaruh berturut-turut menghapus garis. Satu balok tanpa garis selesai memutus kombo. Kombo ke-2 dan ke-3 menambah 2 batu puing, kombo ke-4 dan seterusnya menambah 4. Cakra tidak berubah.

## Kartu serangan

Kartu didapat dari Balok Pusaka (lihat Twist) dan dipakai pemain kapan saja. Tekan tombol kartu, lalu pilih nama lawan di bawah tombol power up. Hanya lawan itu yang kena, kecuali Amuk Batara Kala. Satu pemain hanya bisa menyimpan satu kartu; selama kartu belum dipakai, Balok Pusaka berikutnya tidak menambah apa-apa. Lawan mendapat aba-aba 2 detik. **(usulan)**

| Kartu | Efek pada lawan **(usulan untuk angkanya)** |
|---|---|
| Gunung Meletus | Abu menutup separuh bawah papan selama 6 detik. |
| Gempa | 3 baris berisi bergeser satu petak, yang keluar di satu sisi masuk dari sisi lain. |
| Banjir | 4 batu puing muncul di 2 baris terbawah. |
| Buto Ijo | Satu bongkah puing 2 x 2 jatuh di tempat kosong acak, dan candi lawan roboh 3 tingkat. |
| Santet | Lawan membeku 3 detik: tidak bisa menaruh balok atau memakai skill. Batas waktunya tetap berjalan. |
| **Amuk Batara Kala** (ultimate) | Semua lawan kena, pemilik kartu tidak. Di mode gelut, candi tiap lawan roboh 5 sampai 10 tingkat (diacak per lawan), termasuk tingkat yang sudah selesai. Di mode santai robohannya 3 sampai 5 tingkat. Tanpa memilih nama: tekan kartu, lalu **Lepaskan**. |

Saat Amuk Batara Kala dilepas, waktu berhenti sekitar 6 detik, sepanjang animasinya: jam ronde, batas waktu balok, dan semua tombol permainan dijeda sementara animasinya diputar. **(usulan untuk lamanya)**

Animasinya diputar bersamaan di TV dan di HP semua pemain. TV menampilkan semua candi. HP korban menampilkan candinya sendiri yang roboh, dan HP pemilik kartu menampilkan candinya yang aman.

Amuk Batara Kala adalah kartu langka: peluangnya 1 dari 10 saat mendapat kartu, dan paling banyak sekali per pemain per ronde. Sumpah Palapa menahannya. **(usulan untuk nama, peluang, dan batasnya)**

Hukum Kalingga hanya memantulkan puing, tidak memantulkan kartu. **(usulan)**

## Genderang Perang

Satu-satunya kejadian yang diatur sistem, dan hanya di mode gelut. Ini bukan serangan: semua pemain kena bersamaan. Selama 10 detik, batas waktu tiap balok jadi 5 detik. TV menampilkan "GENDERANG PERANG!" dengan aba-aba 3 detik. Jadwalnya saat sisa waktu 7:00, 4:00, 2:00, 1:00, dan 0:10. **(usulan untuk jadwalnya)**

## Cakra

Tiap pemain punya bar Cakra dari 0 sampai 100. Cakra hanya didapat dari balok yang berhasil diselesaikan, yaitu garis yang terhapus. Skill hanya bisa dipakai saat bar penuh, dan setelah dipakai bar kembali ke 0. Bar yang penuh boleh disimpan selama apa pun.

| Kejadian | Isi Cakra |
|---|---|
| Hapus 1 garis | +10 |
| Hapus 2 garis sekaligus | +20 |
| Hapus 3 garis sekaligus | +30 |
| Hapus 4 garis atau lebih sekaligus | +40 |

- Saat penuh, bar menyala, tombol skill di HP aktif, dan bunyi penanda terdengar. Bar semua pemain terlihat di TV.
- Garis yang hilang karena skill tidak dihitung dan tidak mengisi Cakra.

## Karakter dan skill

| Karakter | Ciri pixel | Skill | Efek |
|---|---|---|---|
| Bandung Bondowoso | ikat kepala, aura jin | Pasukan Jin | 2 baris terbawah dikosongkan. |
| Roro Jonggrang | selendang, lesung | Kokok Palsu | Cakra semua lawan kembali ke 0. |
| Gajah Mada | badan besar, gada | Sumpah Palapa | 10 detik kebal terhadap puing, kartu serangan, dan Genderang Perang. |
| Ratu Shima | mahkota, tongkat | Hukum Kalingga | Perisai dipasang sendiri lewat tombol power up. Puing berikutnya dari lawan dipantulkan ke pengirimnya. Bertahan sampai terpakai. Boleh dipasang saat aba-aba 2 detik "puing datang", dan puing yang sedang diaba-abakan ikut dipantulkan. |
| Ken Arok | keris menyala | Keris Gandring | 6 batu puing ke lawan pilihan, 2 ke diri sendiri. |
| Gunadharma | gulungan rancangan | Cetak Biru | 3 balok berikutnya dipilih sendiri dari semua bentuk. |

Puing pantulan tidak bisa dipantulkan lagi. Angka skill disetel setelah uji main.

## Twist

- **Arwah Penasaran.** Pemain yang gugur menjadi arwah karakternya yang berkeliaran di layar TV, di luar papan. Arwah tidak bisa memengaruhi permainan. Arah geraknya diatur dari HP. **(usulan)**
- **Balok Pusaka.** Satu batu pada tiap balok ke-5 bersinar. Menghapus garis yang berisi batu itu memberi satu kartu serangan acak. **(usulan untuk seberapa sering)**
- **Sasar Raja.** Pemain yang belum gugur dengan candi tertinggi memakai mahkota. Serangan puing kepadanya bertambah 2 batu. Bila jumlah teratas sama, tidak ada yang bermahkota. **(usulan untuk angkanya)**

### Candi Tumbuh

Tiap garis yang diselesaikan menambah satu tingkat tinggi candi pemiliknya di TV. Candi jadi berarti langsung menang.

| Tingkat | Santai | Gelut |
|---|---|---|
| pondasi | 8 | 15 |
| badan | 15 | 30 |
| atap | 23 | 45 |
| stupa puncak, candi jadi | 30 | 60 |

Candi bisa diserang:

- Menghapus 4 garis atau lebih sekaligus memberi robohan 3 tinggi candi, dilepas ke lawan pilihan.
- Kartu Buto Ijo juga merobohkan 3 tinggi candi lawan yang dituju.
- Tingkat yang sudah selesai tidak bisa roboh, kecuali oleh Amuk Batara Kala.
- Sumpah Palapa melindungi candi.

Angka tingkat santai di antaranya **(usulan)**.

## Tampilan dan suara

Acuan dari pengguna: layar mulai retro (latar ungu gelap bergaris kotak tipis, judul pixel jingga besar, pilihan dengan penunjuk segitiga) dan game pixel berwarna cerah (karakter kepala besar bergaris tepi tebal, pemandangan berlapis, huruf balok). Yang ditiru hanya gayanya; karakter, judul, dan gambarnya dibuat sendiri.

- Pixel art 16-bit dengan palet terbatas, digambar di canvas 2D tanpa penghalusan piksel. Gambar dibuat sendiri dari kode, tidak memakai aset pihak lain. **(usulan)**
- TV: langit berubah dari malam ke fajar mengikuti sisa waktu, papan berjejer dengan wajah karakter, nama, candi, Cakra, dan puing yang menunggu. Papan pemain gugur diredupkan.
- HP tegak: papan sendiri, 3 balok pilihan, batas waktu, candi, Cakra, tombol power up, dan tombol chat.
- Huruf bitmap untuk judul dan angka. Teks panjang tetap huruf yang mudah dibaca.
- Musik chiptune bernuansa gamelan dan efek suara, dikerjakan setelah permainan bisa dimainkan. **(usulan)**
- Kilatan dan getar layar diredam bila perangkat meminta gerakan dikurangi.
- GIF contoh berisi nama dan angka contoh; di permainan animasinya digambar langsung dengan nama pemain.
- Contoh animasi tiap power up, kartu serangan, dan Genderang Perang ada di `docs/gambar-mockup/animasi/` (GIF), dibuat oleh `node docs/animasi/buat-gif.mjs`. Di permainan, tiap animasi diputar sekali.

## Cara kerja

- **HP** menjalankan papan pemiliknya. Ia mengirim isi papan tiap kali berubah, serta kejadian penting (garis terhapus, skill, gugur).
- **Server** memegang jam ronde, jadwal Genderang Perang, sasaran, Cakra, dan hasil akhir. Ia juga menjalankan bot.
- **TV** hanya menggambar apa yang diterima dari server, jadi tertinggal sedikit dari HP.
- **Aturan papan** ditulis sekali sebagai JavaScript murni di `publik/adu-candi/`, tanpa jaringan dan waktu nyata, supaya dipakai HP, server (bot), dan uji otomatis. **(usulan)**
- **Ruang** memakai kelas Durable Object baru yang terpisah dari ruang Ular Tangga. Kode ruang, QR, dan pengenalan pemain lewat kunci di HP mengikuti cara Ular Tangga. **(usulan)**
- **Alamat** `/adu-candi/` untuk layar utama, `/adu-candi/gabung/<kode>` untuk HP. **(usulan)**

### Gangguan

- HP terputus lebih dari 5 detik: bot melanjutkan papannya dari keadaan terakhir, termasuk memilih sasaran serangan. Saat tersambung lagi, pemain mengambil alih dari keadaan di server.
- Layar utama terputus: ronde tetap berjalan, TV menyusul saat tersambung.
- Server dimulai ulang di tengah ronde: ronde dibatalkan dan ruang kembali ke lobi. **(usulan)**

## Cara memeriksa

- `npm run uji`: aturan papan (taruh balok, hapus garis, puing, gugur, tiap skill, tiap kartu serangan, Genderang Perang, penggantian balok yang tidak muat) dan ribuan ronde bot lawan bot tanpa galat.
- `npm run cek`: pemeriksaan tipe.
- Uji peramban: satu layar utama dan beberapa HP tiruan menyelesaikan satu ronde, termasuk satu HP yang diputus.
- Uji main sungguhan di HP lewat WiFi (`npm run dev:hp`).

## Yang diserahkan ke pengerjaan

Susunan berkas, format pesan, cara bot memilih posisi (cukup untuk memberi perlawanan tanpa sempurna), rincian gambar pixel, dan bunyi.

## Hasil pemeriksaan

Rinciannya ada di `docs/laporan-antislop-adu-candi.md`. Yang menunggu main sungguhan:

- Target candi mode Gelut (60) hampir tidak pernah tercapai oleh bot.
- Lama dan ukuran adegan di TV, karena menutup bagian tengah arena.
