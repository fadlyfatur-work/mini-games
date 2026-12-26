# Rancangan: Perang Petasan

Tanggal 25 Desember 2026. Cabang `perang-petasan`.

Status: menunggu persetujuan pengguna. Tanda **(usulan)** berarti angka atau rincian yang belum dibahas dengan pengguna dan disetel saat uji main.

## Tujuan

Game ketiga di Game Keluarga. Dua sampai lima orang bertarung dengan petasan di satu arena. TV atau laptop menampilkan seluruh arena dari atas, sedangkan HP tiap pemain menampilkan robotnya sendiri dari sudut orang ketiga sekaligus menjadi pengendali. Pemain di rumah lain bisa ikut. **(usulan)** Alasannya sama dengan Ular Tangga: untuk dimainkan bersama keluarga.

### Harus tercapai

- Robot sendiri langsung bergerak di HP, tidak menunggu jaringan.
- TV menampilkan seluruh arena.
- Enam robot yang langsung bisa dibedakan dari siluetnya, masing-masing dengan satu skill.
- Skill setara kuatnya.
- Tampilan 3D balok mainan, bertema hal yang sedang tren di Indonesia.

### Bukan tujuan versi 1

Akun, riwayat skor, mode santai dan gelut, chat, jeda, dan beberapa ronde dalam satu pertandingan. **(usulan)**

### Yang harus dihindari

- Kontrol terasa telat.
- Pemain kena ledakan tanpa bisa tahu sebabnya.
- Satu skill jelas paling kuat.
- Meniru karya lain di luar cara main dasar arena petasan: nama, karakter, gambar, arena, musik, dan suaranya buatan sendiri.
- Meniru LEGO (logo, nama, bentuk figur orang) atau karakter lain seperti Danbo. Yang diambil hanya kesan balok dan sendi kotak.
- Mengubah perilaku Ular Tangga.

## Batasan

- Server memakai paket gratis Cloudflare, satu Durable Object per ruang.
- Halaman di `publik/` tanpa langkah build.
- Semua teks berbahasa Indonesia.
- Pengguna mencoba di lokal dulu sebelum dipasang ke internet.
- iPhone tidak bisa dipaksa mendatar dari halaman web.

## Pilihan yang dipertimbangkan

### Cara membangun

| Cara | Kelebihan | Kekurangan |
|---|---|---|
| **Server jadi wasit (dipilih pengguna)** | Adil, satu sumber kebenaran, pemain beda rumah setara, bot dan uji memakai aturan yang sama | Server harus terus berdetak selama ronde; posisi lawan tiba sedikit terlambat |
| TV jadi wasit, server hanya meneruskan | Server ringan, TV tanpa jeda | Permainan mati bila tab TV ditutup, pemain jauh lebih dirugikan |
| HP tersambung langsung ke TV | Jeda paling kecil di WiFi yang sama | Pemain beda rumah butuh server perantara tambahan, jauh lebih rumit |

### Gaya main

Gerak langsung dan serentak dipilih. Giliran serentak (semua memilih langkah lalu dijalankan bersama) tidak terasa telat, tetapi kehilangan ketegangan refleks dan tidak cocok dengan sudut orang ketiga.

## Alur

1. Layar utama membuat ruang dan menampilkan kode serta QR.
2. Pemain bergabung dari HP, mengetik nama, lalu memilih robot. Satu robot hanya untuk satu pemain.
3. Ketua ruang (HP pemain pertama) atau layar pembuat ruang memilih arena dan menambah bot bila mau (paling sedikit satu orang). Tombol mulai muncul sesudah semua pemain menekan Siap.
4. Hitungan mundur 3 detik, lalu satu ronde 3 menit.
5. Hasil tampil di TV dan HP, dengan tombol main lagi yang kembali ke lobi.

Layar penonton (`nonton`) menampilkan hal yang sama dengan TV, untuk pemain di rumah lain. **(usulan)**

## Aturan main

### Arena

- Kotak-kotak 15 x 11. **(usulan)**
- Pagar keras tidak bisa hancur. Tumpukan barang bisa hancur dan kadang berisi item.
- Robot muncul di empat sudut dan tengah. **(usulan)** Di sekitar tiap titik muncul disisakan jalan kosong secukupnya untuk kabur dari petasan sendiri.
- Tiap arena punya denah pagar sendiri: simetris cermin kiri-kanan, tidak berpola kotak ganjil, dengan arah main yang berbeda (`DENAH` di `aturan.js`).

| Arena | Denah pagar | Arah main |
|---|---|---|
| Gudang paket | lorong rak tegak | naik turun, pindah lorong lewat celah |
| Pesta sound horeg | cincin mengelilingi panggung tengah, empat pintu | berputar lalu masuk ke tengah |
| Car free day | jalur jalan mendatar | kiri kanan, menyeberang lewat celah |
| Pasar jajanan viral | lapak serong | dari sudut menuju tengah |

- Syarat tiap denah, diperiksa `uji/petasan-denah.test.ts`: tidak ada area tertutup atau lorong buntu, 24 sampai 40 pagar, tiap titik muncul bisa kabur, dan jarak sudut ke tengah selisih paling banyak 4 langkah.
- Denah `contoh` (pagar di kotak ganjil) hanya dipakai adegan peraga ledakan dan uji aturan ledakan.

### Gerak

- Analog kiri, gerak bebas ke segala arah, terhalang pagar, tumpukan, dan petasan. Robot dibantu berbelok di mulut lorong. **(usulan)**
- Kecepatan awal 3,5 kotak per detik. **(usulan)**
- Robot tidak saling menghalangi. **(usulan)**

### Petasan

- Analog kanan: ketuk untuk menaruh di kotak tempat berdiri, geser lalu lepas untuk melempar ke arah geseran.
- Lemparan sejauh 3 kotak dan melewati halangan. Bila kotak tujuan terisi, petasan jatuh di kotak kosong terdekat sebelum itu. **(usulan)**
- Petasan selalu menempel di tengah kotak.
- Sumbu 3 detik. Ledakan berbentuk `+`, berhenti di pagar, berhenti setelah menghancurkan satu tumpukan, dan memicu petasan lain yang terkena.
- Mulai dengan 1 petasan sekaligus dan jangkauan 2 kotak.
- Ledakan petasan sendiri juga melukai. **(usulan)**

### HP

- 100 HP. Satu ledakan mengurangi 35, jadi tiga kali kena gugur.
- Sesudah kena, robot gosong dan kebal 2 detik. **(usulan** untuk lamanya**)**
- HP tidak bisa lebih dari 100.

### Akhir ronde

- Menit terakhir arena menyempit dari tepi, satu lingkar tiap 12 detik sebanyak empat lingkar sehingga tersisa bagian tengah, dengan aba-aba lantai menyala. Kotak yang tertutup menjadi pagar; robot yang tertangkap kehilangan 35 HP dan terdorong ke dalam. Armor dan kekebalan skill tidak menahannya. **(usulan)**
- Menang: yang terakhir bertahan. Bila waktu habis: HP terbanyak, lalu paling sering mengenai lawan, lalu seri. Aturan yang sama berlaku bila pemain terakhir gugur bersamaan. **(usulan)**
- Yang gugur berpindah ke pinggir arena dan melempar kulit pisang. Robot yang menginjaknya lambat 1 detik. Jeda lempar 8 detik. **(usulan** untuk angkanya**)**

## Item

Dari tumpukan yang hancur. 35% tumpukan berisi item. **(usulan)**

| Item | Efek | Batas |
|---|---|---|
| Petasan tambahan | satu petasan lagi sekaligus | 4 |
| Ledakan panjang | jangkauan +1 kotak | 4 kotak |
| Sepatu | gerak 10% lebih cepat | 3 kali |
| Tendang | petasan yang ditabrak meluncur sampai terhalang | berlaku seterusnya |
| Armor | menahan satu ledakan | simpan satu |
| HP kecil, sedang, besar | +5, +10, +15 HP, makin besar makin jarang | sampai 100 |

Item HP sengaja lebih kecil daripada skill Pendaki.

## Robot dan skill

| Robot | Siluet | Part unik | Skill | Jeda |
|---|---|---|---|---|
| Si Paket | badan besar | roda tank, tas paket | Kotak tameng | 12 detik |
| DJ Horeg | paling besar | dada berisi speaker | Gelombang suara | 14 detik |
| Si Pelari | kurus, tinggi | kaki per, ikat kepala | Lari kebal | 24 detik |
| Si Gamer | kepala besar | headset raksasa, visor berisi emoji | Klon hologram | 14 detik |
| Pendaki Healing | kecil, beban tinggi | carrier menjulang, lentera | Healing | 20 detik |
| Mancing Mania | gempal, pendek | topi lebar, joran di punggung | Tarik pancing | 15 detik |

Ukuran siluet hanya tampilan: kotak tabrakan semua robot sama. **(usulan)**

Tombol skill ada di sisi kanan. Skill yang punya arah memakai arah hadap robot. Arah skill dan lemparan dibulatkan ke empat arah lorong. **(usulan)** Jeda mulai dihitung saat skill dipakai, dan di awal ronde skill belum siap (jeda berjalan dari nol). **(usulan)**

- **Kotak tameng.** Kotak muncul di kotak depan bila kosong. Menghalangi gerak dan ledakan, hancur sekali ledak, hilang sendiri setelah 4 detik, hanya satu milik tiap pemain.
- **Gelombang suara.** Kerucut 3 kotak ke depan (kotak pertama selebar 1, sisanya selebar 3), terhalang pagar, ada aba-aba 0,5 detik. Lawan yang kena lambat 40% selama 1,5 detik.
- **Lari kebal.** 2,5 detik lari 60% lebih cepat **(usulan** untuk angkanya**)**, kebal ledakan, dan menembus petasan. Selama itu tidak bisa menaruh atau melempar petasan. Bila waktunya habis saat masih di dalam petasan, robot tetap boleh berjalan keluar.
- **Klon hologram.** Klon berlari lurus ke depan sampai 4 detik atau sampai terhalang lalu diam. Tekan skill lagi untuk berpindah ke posisi klon; klon lalu hilang. Klon juga hilang bila terkena ledakan.
- **Healing.** Diam 2 detik, lalu +25 HP. Batal bila bergerak atau kena; jedanya tetap berjalan. **(usulan** untuk yang batal**)**
- **Tarik pancing.** Kail lurus ke depan sampai 3 kotak, terhalang pagar dan tumpukan, ada aba-aba 0,4 detik, bisa meleset. Lawan pertama yang kena ditarik ke kotak di depan pemancing. Kekebalan Pelari tidak menahan tarikan. **(usulan)**

## Arena dan kejadiannya

Aturan keempatnya sama; yang beda denah, tampilan, dan satu kejadian lewat. Kejadian itu muncul kira-kira tiap 30 detik dengan aba-aba 2 detik di lintasannya, menggeser petasan dan robot yang dilalui, tanpa mengurangi HP. **(usulan)**

| Arena | Yang bisa hancur | Kejadian |
|---|---|---|
| Gudang paket (dikerjakan pertama) | tumpukan kardus | motor kurir ngebut, "PAKEEET" |
| Pesta sound horeg | tumpukan speaker | truk horeg lewat |
| Car free day | tenda dan lapak | rombongan pelari |
| Pasar jajanan viral | gerobak dan tumpukan gelas | gerobak meluncur |

## Tampilan

- 3D low-poly. Lingkungan dan props bersudut tegas; robot sedikit dihaluskan supaya menonjol.
- Bentuk dibuat dari kode (three.js yang sudah ada di `publik/ular-tangga/vendor/`), tanpa aset pihak lain. Gerak robot dengan memutar bagian, tanpa rangka tulang. **(usulan)**
- **TV:** tampak atas seluruh arena, ditambah nama, HP, dan robot tiap pemain, serta sisa waktu.
- **HP mendatar:** kamera tinggi di belakang-atas robot, arahnya tetap sehingga atas di HP sama dengan atas di TV. Analog kiri, analog petasan dan tombol skill di kanan, HP dan item di kiri atas, waktu di tengah, peta kecil di kanan atas. Lantai yang akan kena ledakan menyala.
- HP tegak tidak perlu diputar manual: layar permainan dan hasil diputar sendiri, dan layar penuh dibuka pada ketukan pertama (Safari iPhone tidak mendukung layar penuh).
- Suara dan musik dikerjakan setelah permainan bisa dimainkan.

```
+--------------------------------------------------+
| HP 100  item          2:14           [peta kecil]|
|                                                  |
|                  arena dan robotmu               |
|                                                  |
|    ( o )                        (skill)  ( o )   |
|    gerak                                petasan  |
+--------------------------------------------------+
```

## Cara kerja

- **Aturan** ditulis sekali sebagai JavaScript murni di `publik/perang-petasan/`, tanpa jaringan dan jam nyata: satu langkah waktu menerima keadaan dan masukan pemain, lalu menghasilkan keadaan baru dan daftar kejadian. Dipakai server, HP (prediksi gerak sendiri), bot, dan uji.
- **Server** (kelas Durable Object baru, misalnya `RuangPetasan`) menjalankan aturan sekitar 20 langkah per detik selama ronde, menerima masukan HP, dan menyiarkan keadaan. **(usulan** untuk angkanya**)**
- **HP** mengirim masukan saat berubah, paling banyak 20 kali per detik. Robot sendiri digerakkan langsung lalu dikoreksi server. Robot lain dihaluskan di antara dua keadaan.
- **Kena atau tidak** selalu diputuskan server.
- **TV** hanya menggambar apa yang diterima.
- Kode ruang, QR, pengenalan pemain lewat kunci di HP, dan ping mengikuti cara Ular Tangga (`publik/sambungan.js`).
- **Alamat** `/perang-petasan/` untuk layar utama, `/perang-petasan/gabung/<kode>` untuk HP. **(usulan)**

### Gangguan

- HP terputus lebih dari 5 detik: bot mengambil alih sampai pemain kembali.
- Layar utama terputus: ronde tetap berjalan, TV menyusul saat tersambung.
- Server dimulai ulang di tengah ronde: ronde dibatalkan dan ruang kembali ke lobi. **(usulan)**

### Bot

Cukup untuk memberi perlawanan: menghindari garis ledakan, menghancurkan tumpukan, mengambil item, menyerang lawan terdekat, dan memakai skillnya. Hanya melihat yang juga dilihat pemain.

### Kuota

Perkiraan, belum diukur: ronde 3 menit dengan 5 HP mengirim paling banyak sekitar 18.000 pesan (900 permintaan), jadi batas 100.000 permintaan per hari cukup untuk sekitar 100 ronde. Waktu aktif Durable Object (13.000 GB-detik) jauh lebih longgar.

### Penggabungan dengan cabang lain

Cabang `battle-balok` juga mengubah `src/worker.ts`, `wrangler.jsonc` (migrasi `v2`), dan `publik/sambungan.js` (pilihan `api`). Pakai cara yang sama di sana dan tag migrasi berikutnya, lalu selesaikan bentroknya saat digabung.

## Urutan pengerjaan

1. **Uji jeda.** Arena kosong dan robot kotak polos: analog, prediksi, koreksi, TV. Dicoba di HP asli lewat WiFi dan lewat jaringan seluler dari server yang terpasang. Lanjut hanya bila geraknya terasa langsung.
2. Aturan lengkap dengan arena gudang paket, enam robot, item, skill, dan bot.
3. Tiga arena lain.
4. Suara.

Langkah 1 lewat jaringan seluler butuh pemasangan percobaan ke internet; dilakukan hanya dengan izin pengguna.

## Cara memeriksa

- `npm run uji`: aturan (gerak, petasan, berantai, HP, tiap item, tiap skill, menyempit, pemenang) dan ribuan ronde bot lawan bot tanpa galat.
- Keseimbangan: catat persentase menang tiap robot dari ronde bot. Sasarannya tidak ada robot yang berjarak lebih dari 5 poin dari rata-rata **(usulan)**. Hasil bot hanya petunjuk; uji main tetap menentukan.
- `npm run cek`: pemeriksaan tipe.
- Uji peramban: satu layar utama dan beberapa HP tiruan menyelesaikan satu ronde, termasuk satu HP yang diputus.
- Kelancaran: TV 60 FPS di laptop acuan (Ryzen 5 7530U), HP paling sedikit 30 FPS. **(usulan)**

## Hasil uji jeda

2026-12-26, HP asli lewat Wi-Fi rumah, server `wrangler dev` di laptop yang tersambung listrik.

| Ukuran | Hasil | Sasaran | Catatan |
|---|---|---|---|
| Ping | 44 ms | tidak ditetapkan | |
| Koreksi rata-rata | 0,1002 kotak (seperti dilaporkan; layar menampilkan tiga angka desimal) | di bawah 0,1 | tepat di batas, belum di bawahnya |
| FPS HP | 55 | paling sedikit 30 | lolos |

- Angka koreksi adalah rata-rata 40 keadaan server terakhir, bukan rata-rata selama 2 menit bermain.
- Penilaian pengguna: robot sendiri terasa langsung dan jeda di TV bisa diterima. Jenis HP tidak dicatat.
- Jaringan seluler belum diuji (perlu pasang ke internet dengan izin pengguna).
- Keputusan: **lolos**, lanjut ke Rencana 2 dengan cara yang sama. Koreksi yang tepat di batas diterima pengguna.

## Hasil ronde penuh

26 Desember 2026, Chrome tanpa tampilan di laptop: satu TV, dua HP, satu bot, satu HP diputus di tengah ronde, sampai hasil, lalu "Main lagi", tanpa galat konsol. Isi kartu grafis TV mendatar sesudah beberapa ronde (11 ronde: sekitar 724 bentuk dan 71 tekstur).

Belum dimainkan di HP asli: FPS HP, FPS TV (catat status daya laptop), dan hal yang terasa janggal masih menunggu.

Keseimbangan dari `node alat/seimbang.mjs 3000 4`:

```
3000 ronde, 4 peserta, rata-rata menang 25.0%. Lama rata-rata 178 detik, habis waktu 90%.
paket      17.6%  -7.4  <- di luar 5 poin
horeg      22.1%  -2.9
pelari     44.3%  +19.3  <- di luar 5 poin
streamer   11.9%  -13.1  <- di luar 5 poin
pendaki    32.5%  +7.5  <- di luar 5 poin
mancing    22.1%  -2.9
```

Empat robot berjarak lebih dari 5 poin dari rata-rata. Bot bermain pasif (90% ronde habis waktu), jadi angka ini lebih menggambarkan cara bot bermain. Angka skill belum diubah; diputuskan sesudah uji main.

## Yang diserahkan ke pengerjaan

Susunan berkas, format pesan, susunan tumpukan di arena, rincian bentuk robot dan props, serta cara bot memilih langkah.

## Catatan visual untuk implementasi

Tampilan dibuat di `bengkel.html`: tekstur kanvas (`tekstur.js`), tata cahaya per arena (`cahaya.js`), bayangan kontak dan pendar (`bentuk.js`). Belum diukur di HP. Saat masuk permainan:

- Lampu ledakan memakai kumpulan lampu tetap. Menambah atau membuang lampu saat main membuat shader disusun ulang dan game tersendat.
- Benda diam di arena digabung atau diinstansikan; sekarang tiap balok satu panggilan gambar.
- HP punya setelan lebih ringan: peta bayangan lebih kecil dan tanpa lapisan mengilap, ditentukan sesudah diukur.

- Tribun dua tingkat di kiri, kanan, dan bawah tiap arena berisi penonton kardus (`penonton.js`): 5 bentuk, satu warna, diinstansikan.

## Layar HP dan TV

Prototipe di `publik/perang-petasan/rancangan.html` (data contoh, aturan tiruan). HP: gabung, pilih robot, bermain, menit terakhir, gugur, sambungan putus, hasil. TV: lobi, bermain, hasil. Gabung dan pilih robot boleh tegak; layar "Putar HP" hanya muncul saat bermain. Hasil pemeriksaan: `docs/desain/gerbang-antislop.md`.

## Gerakan

Semua gerakan ada di `publik/perang-petasan/animasi.js` (sikap robot) dan `efek-gerak.js` (benda dan efek). Keduanya fungsi waktu, jadi hasil yang sama bisa dipakai permainan, halaman `/perang-petasan/gerak.html`, dan rekaman GIF (`node alat/desain.mjs gif`, butuh ffmpeg).

- Umum: diam, jalan, taruh, lempar, tendang, ambil item, kena ledakan, lambat, ditarik, terpeleset, gugur, lempar pisang, menang.
- Skill: kotak tameng dilempar dari tas lalu berdiri; speaker DJ Horeg menghentak sesudah aba-aba 0,5 detik; Si Pelari condong dengan bayangan susul; klon hologram berlari lalu bertukar tempat; Pendaki duduk dengan lingkaran pengisi 2 detik; joran diayun sesudah aba-aba 0,4 detik.
- Usulan untuk aturan main (belum diputuskan): animasi hanya tampilan. Perintah berlaku seketika di server, animasi mengikuti, supaya tombol tidak terasa terlambat.
- Menang, khas tiap robot: Si Paket juggling paket; DJ Horeg nge-DJ di lantai disko; Si Pelari lari memutar lalu angkat piala; Si Gamer joget bareng dua hologramnya; Pendaki berdiri di puncak dengan bendera; Mancing Mania mengangkat ikan raksasa.
- Adegan ledakan (`adegan-ledak.js`, `efek-ledak.js`): sumbu 3 detik, api tertahan pagar dan tumpukan, ledakan berantai, kena lalu kebal, gugur, armor, kotak tameng, klon pecah, healing batal.
- Aturan jangkauan dan rantai sudah ditulis di `aturan.js` (`ledakan`, `rantai`) dan diuji di `uji/petasan-ledakan.test.ts`. Dua angka masih usulan: jeda antar ledakan berantai 0,12 detik, dan seluruh rantai dihitung terhadap arena sebelum ledakan pertama (api tidak menembus tumpukan yang baru hancur).
- Kena ledakan: bagian depan badan robot berjelaga, memudar di detik terakhir, hilang sesudah 5 detik (`kuatJelaga`).
- Gugur: mata robot jadi "x" dan mulutnya sedih, tetap begitu di pinggir arena.
- Penonton (`gaya-penonton.js`): santai, kaget saat ada ledakan, menyayangkan yang gugur, menyoraki pemenang. Tiap bentuk punya gaya sendiri; `buatArena().penonton(jam, suasana, mulai)` menggerakkannya.

## Perbaikan uji main pertama

26 Desember 2026, dari catatan pengguna. Semua angka bisa diubah.

- **Gerak per kotak:** robot selalu berhenti di tengah kotak dan hanya berbelok di tengah kotak. Di HP koreksi server disusutkan halus, tidak meloncat.
- **Tumpukan tumbuh lagi** (`tumbuh.js`): mulai detik 20, satu tiap 8 detik (menyesuaikan lama ronde), tanda hijau 2 detik, peluang berisi item 0,7. Hanya di bekas tumpukan yang jauh dari robot.
- **Bot bisa salah** (`bot.js`): petasan lawan disadari sesudah 0,35-1,1 detik; 1 dari 5 petasan ditaruh tanpa memeriksa jalan kabur.
- **Arena dipilih di lobi TV.** Keempat denah dan rupanya bisa dimainkan. Kejadian khas arena di tabel atas belum dibuat (hanya motor lewat dan lingkar menyempit, sama di semua arena).
- **Jeda** dari TV atau HP: menahan hitung mundur dan dunia; jalan lagi sendiri sesudah 10 menit atau bila semua perangkat pergi. **Layar penuh** di TV dan HP, disembunyikan bila peramban tidak mendukung.
- **Kamera** HP sekitar 60 derajat dari lantai (tadinya 48); TV lebih tegak.
- **Layar HP** diringkas; analog dan tombol aksi tanpa teks. Cara melempar (geser tombol petasan) tidak lagi tertulis di layar.

Ronde bot sesudah perubahan ini (1000 ronde, 4 peserta, harapan 25%): Si Pelari 45,5%, Pendaki 39,6%, DJ Horeg 16,9%, Si Paket 16,4%, Si Gamer 16,0%, Mancing Mania 15,8%; rata-rata 173 detik, 59% habis waktu. Angka skill belum diubah.

## Perbaikan uji main kedua

26 Desember 2026, dari catatan pengguna.

- **Ketua ruang** memilih arena, mengatur bot, memulai, dan membawa ruang kembali ke lobi dari HP. Bila ketua terputus, perannya pindah ke pemain berikutnya.
- **HP tegak diputar sendiri** dan layar penuh menjadi bawaan. Layar "Putar HP" dibuang.
- **Kamera** 25% lebih jauh, sudut tetap. Geser di luar kontroler mengintip arena; dilepas, kembali ke robot.
- **Layar TV** berukuran pas sejak muat pertama. Nama 12 huruf tidak terpotong saat pemiliknya gugur.
