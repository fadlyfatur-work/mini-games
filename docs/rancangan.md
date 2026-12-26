# Rancangan: Game Keluarga, game pertama Ular Tangga Nusantara

## Tujuan

Dua sampai lima orang bermain bersama. Papan 3D tampil di layar utama (laptop atau TV), tiap pemain memakai HP sendiri. Keluarga di rumah lain bisa membuka layar papan yang sama dengan kode ruang. Seluruh server memakai paket gratis Cloudflare. `personal-tools` hanya menautkan ke sini.

Bukan tujuan versi 1: akun, riwayat skor, obrolan, kuis, Tetris, Bomberman.

## Pilihan yang dipertimbangkan

| Cara | Kelebihan | Kekurangan |
|---|---|---|
| **Satu Durable Object per ruang (dipilih)** | Satu wasit, semua koneksi di satu tempat, gratis | Bergantung pada Cloudflare |
| Layar utama menjadi server | Tidak perlu server | Mati bila tab ditutup, pemain bisa melihat kartu lawan |
| Worker biasa dengan D1 dan polling | Sederhana | Lambat, boros kuota |

## Bagian

- `src/worker.ts`: membuat ruang dan meneruskan WebSocket ke ruang yang benar.
- `src/ruang.ts`: Durable Object. Pemain, lobi, koneksi, batas waktu, pemain otomatis. Tidak tahu aturan ular tangga.
- `src/ular-tangga/aturan.ts`: aturan murni. Tidak tahu jaringan maupun waktu, jadi bisa diuji ribuan kali tanpa server.
- `publik/`: halaman, tanpa langkah build. `index.html` untuk layar utama, `hp.html` untuk HP.

## Cara permainan berjalan

Aturan ditulis sebagai satu fungsi generator yang membaca urut seperti aturan di kertas. Setiap kali butuh keputusan pemain, fungsi itu berhenti dan mengembalikan **pertanyaan**. Ruang mengirim pertanyaan ke HP, lalu memasukkan jawabannya.

Yang disimpan hanya angka acak awal, pengaturan, dan daftar jawaban. Bila Cloudflare menidurkan ruang, permainan dibangun lagi dengan memutar ulang jawaban itu. Hasilnya selalu sama. Akibatnya, merilis aturan baru mengakhiri permainan yang sedang berjalan; ruang memeriksa nomor versi aturan dan kembali ke lobi.

## Urutan pesan

1. Server mengirim satu **babak**: daftar kejadian (dadu 4, jalan ke 17, naik tangga ke 42) dan pertanyaan berikutnya.
2. Setiap layar utama memutar animasinya, lalu mengirim `selesai`.
3. Setelah semua layar selesai, atau paling lama perkiraan durasi ditambah jeda, server membuka pertanyaan dan mulai menghitung waktu.
4. HP menjawab. Server memeriksa jawaban, lalu kembali ke langkah 1.

Karena waktu baru dihitung setelah animasi selesai di semua layar, layar di rumah lain tetap selaras.

## Yang rahasia

Isi kartu hanya dikirim ke HP pemiliknya. Layar utama dan HP lain hanya menerima jumlah kartu. Angka dadu, kartu, dan jawaban soal ditentukan server.

## Koneksi

- Pemain dikenali dari kunci acak yang disimpan di HP-nya, jadi bisa masuk lagi setelah terputus.
- Pemain yang terputus lebih dari 5 detik, atau memilih keluar, dimainkan otomatis oleh sistem sampai ia kembali. Di Tampilan Bersih namanya diberi ikon putus yang berkedip, dan bot diberi ikon robot. Peran ketua pindah sementara ke pemain lain.
- Sesi disimpan di HP. Saat kembali, HP meminta babak yang terlewat (`sinkron`), server mengirim ringkasannya (`susul`), lalu permainan dilanjutkan dari keadaan terbaru.
- HP mengirim `ping` setiap 3 detik dan menampilkan sinyal serta waktunya. Server menjawab otomatis tanpa membangunkan ruang.
- Ruang yang tidak dipakai 6 jam dihapus.

## HP mengikuti layar

- HP meninggalkan layar muat begitu papan tampil di layar utama (`muat` 100), bukan setelah animasi pembuka selesai.
- Kartu Tahan disimpan tanpa bertanya. Layar utama mengirim `dapat` saat kotaknya terbuka, lalu server mengirim isi kartunya hanya ke pemiliknya. HP menampilkannya 4 detik.
- `node uji/jeda-hp.mjs <folder>` mengukur keduanya.
- Di mode gelut, layar utama mengirim `terbuka` saat ular atau tangga muncul. Server memeriksa petaknya, lalu peta di semua HP langsung menampilkannya.

## Jeda dan hitungan mundur

- Yang bisa menjeda: ketua dari HP, dan layar pembuat ruang. Selama duel tombol di layar utama tersembunyi, jadi jeda dilakukan dari HP ketua.
- Selama jeda, waktu, papan, musik, dan efek berhenti. Jawaban yang masuk ditolak. Soal duel ditutup supaya tidak bisa dikerjakan selama waktu berhenti.
- Setelah "Lanjutkan" ada hitungan mundur 3 detik di layar utama dan HP, lalu sisa waktu diteruskan. Hitungan yang sama muncul saat permainan mulai.
- Semua hitungan waktu di browser memakai `kini()` dari `publik/jam.js`, yang ikut berhenti. Server menggeser tenggatnya di `lanjutkan()` (`src/ruang.ts`).
- `node uji/jeda.mjs <folder>` dan `node uji/server.mjs jeda` memeriksanya.

## Bot

- Ketua atau layar pembuat ruang menambah bot di lobi, paling banyak 4. Perlu paling sedikit satu orang. Orang yang bergabung ke ruang penuh menggantikan bot terakhir. Bot memilih karakter terakhir dan tidak pernah menjadi ketua.
- `src/ular-tangga/bot.ts` memutuskan jawaban dari yang juga terlihat pemain biasa: papan, posisi, jumlah kartu lawan, dan kartunya sendiri. Di mode gelut ia tidak tahu letak ular dan tangga yang belum terbuka saat menghitung langkah.
- Jeda berpikirnya 1 sampai 3 detik. Di Uji Otak ia benar 65 persen, di Uji Cepat ia mengetuk 4,5 sampai 7,5 kali per detik.
- Pemain yang terputus tetap memakai `otomatis()` yang lebih sederhana.

## Layar utama

- **Kunci Pemain** (bawaan): kamera mengikuti pemain yang mendapat giliran, dan badan bidaknya selalu di tengah layar. Di mode santai kamera menunggu 0,5 detik, lalu berpindah perlahan.
- Setelah animasi kartu, landmark, atau bencana selesai, kamera kembali ke pemain yang mendapat giliran (`kembali()` di `adegan.js`). `node uji/kamera.mjs [gelut|santai]` memeriksa semua kartu dan landmark yang memindahkan kamera.
- **Kunci Papan**: seluruh papan terlihat tegak dari sudut 45 derajat.
- Tombol pojok kanan: Jeda (hanya pembuat ruang), lalu tiga kelompok. **Kamera** berisi kunci, Tampilan Bersih, dan zoom. **Musik** berisi musik dan efek suara. **Keluar** langsung membuka konfirmasi: pembuat ruang mengakhiri permainan untuk semua dan kembali ke lobi, penonton hanya berhenti menonton. `node uji/keluar.mjs <folder>` memeriksanya.
- **HP siap**: sejak pemain masuk lobi, HP-nya memuat dadu 3D, peta, gambar kartu, landmark, dan karakter di latar belakang (`muatAset()` di `publik/hp.js`), empat sekaligus dan urut dari yang pertama dipakai. Yang gagal dicoba lagi tiap 3 detik. Setelah semuanya ada, HP mengirim `siap`, dan lobi menulis "HP siap" di bawah nama pemain. Ketua tetap boleh mulai sebelum semua HP siap. `node uji/muat.mjs <folder>` memeriksanya.
- Selama tombol ditekan, layar utama dan HP tidak mengganti tombolnya, karena peramban membuang klik bila tombolnya berubah sebelum dilepas. `node uji/tekan.mjs` memeriksanya.
- **Tampilan Bersih**: hanya wajah dan nama pemain di kiri atas, serta satu baris kegiatan dengan sisa waktu di tengah atas. Pemegang kartu diberi ikon kartu di samping ikon bot atau putus, dengan angka 2 bila memegang dua kartu.
- **Posisi**: panel pemain di layar utama menulis Posisi 1 sampai 5 menurut urutan petak, bukan nomor petaknya. Di HP posisi sendiri tampil sebagai badge di samping nama. Selama di luar papan belum ada posisi. Kartu pemain selalu urut dari yang terdepan dan bergeser halus saat urutannya berubah, juga di Tampilan Bersih. Ukuran semua kartu sama (400 x 124); keadaan pemain hanya berupa ikon: sinyal, putus, robot, tidur, dan Dua Dadu.
- Petak terakhir bergambar mahkota, digambar di `adegan.js` di atas papan yang sudah dipanggang. Di gelut, nomor 149 dan 150 juga digambar ulang di sana supaya duduk di kiri atas petaknya.
- **Kamus Game** (`publik/kamus.js`): ikon buku di sebelah Musik, di lobi, pilih karakter, dan layar akhir. Lima bagian: karakter, kartu, landmark, ular, aturan. Teks kartu dan landmark berasal dari `data.js`; teks ular dan aturan ditulis di `kamus.js`, jadi ubah juga di sana bila aturannya berubah. `node uji/kamus.mjs <folder>` memeriksanya.
- Zoom hanya mengubah ketinggian kamera. Kunci lepas bila papan digeser; menekan ikon kunci lagi mengembalikan ketinggian bawaan.
- Kode ruang dan kejadian terakhir tertutup sampai ditekan. Selama duel semua panel dan kartu di atas bidak disembunyikan.
- Hasil duel tampil di HP kedua pemainnya tepat saat pemenang diumumkan di layar utama: yang menang melompat, yang kalah roboh, seri terhuyung. Lamanya 4 detik, atau 2,5 detik bila sudah ada pertanyaan untuk pemain itu, lalu HP kembali ke halaman utama. `node uji/hasil-duel.mjs <folder>` memeriksanya.
- Podium memakai bidak 3D. Empat atau lima pemain: tiga teratas bersorak, sisanya sedih di balok yang lebih rendah di sebelah kiri podium (di layar tegak: di bawahnya), supaya medali dan nama tidak tertutup. Dua atau tiga pemain: hanya juara 1 yang bersorak. `node uji/podium.mjs <folder>` memeriksanya.
- Medali di layar akhir (`publik/medali.js`): Si Umpan Ular (paling banyak dimakan ular), Si Paling Panjat (naik tangga), Si Paling Wisata (landmark), Si Galak (menyerang), Si Samsak (diserang), Si Kolektor (Kartu Misteri), Si Jago (menang duel), Si Maksimal (total angka dadu). Nilai tertinggi yang sama berarti medalinya dibagi; nilai 0 tidak mendapat medali. Paling banyak tiga medali per pemain yang tampil, dipilih acak oleh server. Medali yang ditekan dijelaskan di satu tempat di bawah judul selama 3 detik.
- Tombol Statistik membuka tabel semua pemain: delapan kategori medali, jumlah kocokan, angka 6, giliran, duel, kartu dipakai, serangan ditahan, dan waktu permainan tanpa jeda. HP hanya menampilkan hasil dan medali pemiliknya. Angkanya dihitung server di `hitung` (`aturan.ts`) dari kejadian yang sama dengan animasinya.
- Gerakan ular (`publik/ular-tangga/ular.js`) dihitung di shader, jadi berkas papan tidak berubah. Paling banyak satu ular bergerak pada satu waktu, dengan jeda acak 3 sampai 8 detik.
- Pohon merunduk ke tanah bila terlalu dekat dengan kamera atau berdiri di antara kamera dan bidak mana pun, termasuk yang masih menunggu di luar papan (`rundukkanPohon`).
- Landmark digambar 1,5 kali lebih besar daripada ukuran di data papan, paling lebar 0,98 petak (`DIAM` di `adegan.js`). Landmark memudar sampai 28 persen selama ada bidak di dalamnya atau di belakangnya dilihat dari kamera (`samarkanLandmark`).
- Selama pemain memilih petak dari landmark, kamera mundur sampai semua petak pilihannya terlihat dan petaknya menyala kuning (merah bila mundur). Setelah dipilih, kamera kembali ke bidaknya.
- Saat ular atau tangga gelut pertama kali terbuka, koinnya berputar cepat 0,9 detik lalu hilang, baru ular atau tangganya muncul.
- Koin gelut naik turun 0,14 petak setiap 3,6 detik, tidak serempak, dan diam bila perangkat meminta gerakan dikurangi. `node uji/koin.mjs <folder>` memeriksanya.

## Dadu dan kartu

- Bar tenaga menambah peluang 15 persen untuk pasangan angkanya: lemah 1 dan 2, sedang 3 dan 4, kuat 5 dan 6. HP hanya mengirim areanya; angkanya tetap ditentukan server.
- Urutan main diacak setiap permainan dimulai, juga saat main lagi (`mulaiMain()` di `src/ruang.ts`). Ketua tetap orang yang paling awal masuk ruang dan masih tersambung.
- Waktu giliran santai 15, 20, atau 25 detik, gelut 10, 15, atau 20 detik. Waktu keputusan lain dan duel sama di kedua mode, kecuali memilih bonus landmark.
- Bila kartu sudah penuh, pemain harus membuang satu dulu: salah satu kartu lama atau kartu barunya. Sesudah kartu lama dibuang, kartu baru boleh langsung dipakai atau disimpan. Bila waktunya habis, kartu terlama dibuang dan kartu baru disimpan.
- Di luar papan, peluang angka 6 tepat 25% di santai dan 20% di gelut, apa pun tenaganya. Setelah masuk papan peluangnya kembali seperti biasa.
- Dengan satu dadu, angka 6 memberi satu kocokan lagi. Dengan dua dadu, yang memberi kocokan lagi adalah angka kembar, bukan jumlah 6. Keduanya paling banyak tiga kocokan: yang ketiga hangus, bidak tidak berjalan dan giliran selesai. Jumlah dadu ditentukan di awal giliran.

- Papan disusun `alat/buat-papan.mjs`: santai 9 ular, 8 tangga, 12 Kartu Misteri; gelut 13 ular, 11 tangga, 26 Kartu Misteri. Dua mulut (kaki tangga atau kepala ular) tidak pernah di nomor berurutan. Ular dan tangga boleh bersilangan. Di gelut, tiga petak sebelum finis bebas dari apa pun. Pinisi selalu di tiga petak pertama barisnya. Setelah menyusun papan baru, panggang ulang semuanya.
- Kartu hanya bisa dipakai di giliran sendiri, satu kali per giliran, baik dari tangan maupun langsung dari kotak misteri. Bila pemain sampai di kotak misteri karena efek pemain lain, karena mundur sesudah duel yang seri, atau sudah memakai kartu di giliran itu, kartunya hanya bisa disimpan atau dibuang. Kartu Tahan tidak dihitung: bekerja sendiri kapan saja, dan langsung disimpan bila tangan belum penuh.
- Intip: pemakainya memilih satu lawan yang memegang kartu. Kartu lawan itu tampil di HP-nya bersamaan dengan animasi di layar utama, lalu 5 detik lagi atau sampai ia menekan Selesai. Sesudah itu kartunya tidak tampil lagi dan HP kembali ke tampilan biasa. Giliran dadu dimulai dengan waktu penuh.
- Rebut termasuk Kartu Serang, jadi bisa ditahan. Payung: Rebut gagal dan kartu lain pemiliknya aman. Cermin: pemilik Cermin yang mengambil satu kartu acak dari pemakai Rebut; bila pemakainya tidak punya kartu lain, Rebut tidak berefek.
- Kartu yang dipakai tampil di semua HP bersamaan dengan animasinya (pesan `sorot`), lalu hasilnya: berhasil, ditahan, atau tidak berefek. Tampilannya hilang 5 detik sesudah hasil terakhir. HP yang harus menjawab langsung menampilkan pertanyaannya, supaya waktunya tidak terpotong.
- Semua kartu selain Kartu Tahan boleh dipakai di giliran sendiri, juga bila efeknya tidak mengenai siapa pun. Saat memilih, HP hanya menampilkan kartu dan efeknya, tanpa petunjuk siapa yang akan kena. Kartunya tetap habis, lalu kejadian `percuma` menampilkan sebabnya di layar utama dan di HP pemakainya: Intip dan Rebut bila lawan tidak memegang kartu, Jalan Pintas tanpa tangga di depan, Kerbau Lepas tanpa pemain di jalurnya, Dadu Dobel saat Dua Dadu berlaku, Tersandung dan Pulang Kampung ke pemain di petak 1, Ketiduran ke pemain yang sudah tertidur, Tukar Tempat bila semua di petak yang sama, dan kartu bersasaran bila belum ada lawan di papan. Bot dan sistem tidak memakai kartu yang percuma.
- Muka kartu adalah satu gambar WebP: bingkai, kelompok, ilustrasi, nama, dan label langka (`png/kartu/<id>.webp`, dan `<id>-kecil.webp` untuk dua kartu berdampingan). HP dan papan memakai gambar yang sama. Hanya teks efek, kilau, dan putaran yang tetap HTML dan CSS. Setelah nama, label, atau model kartunya berubah, jalankan `node alat/muka-kartu.mjs [id ...]` dengan server menyala.
- Semua kartu berlabel langka (Langka, Sangat langka, Super langka, dan bencana) berkilau di HP pemiliknya. Saat baru didapat, kartunya berputar dari punggungnya selama 1,6 detik. Efeknya mati bila HP meminta gerakan dikurangi.
- Kereta: rel digelar dari petak pemain sampai petak tujuan, kereta melaju dengan roda berputar dan asap dari roda, lalu rel di belakangnya menghilang (`gelarRel()` di `adegan.js`).
- Saat ruang baru dibuat, layar utama menampilkan cara main dalam tiga halaman yang digeser. Ditutup dengan tombol silang, tombol Selesai di halaman terakhir, atau Escape. Tidak muncul lagi saat halaman dimuat ulang. Gambarnya potret layar sungguhan dari `alat/gambar-tutorial.mjs`; potret ulang bila tampilannya berubah.
- Teleport: pemakainya memilih lawan yang ada di petak lain, lalu keduanya bertukar petak. Sama seperti Tukar Tempat, kartu ini tidak bisa ditahan Payung atau Cermin, dan isi petak barunya tidak berlaku. Bedanya, Tukar Tempat selalu mengenai pemain terdekat di depan. Animasinya: portal turun menelan kedua pemain dari kepala ke kaki, lalu mereka terlempar keluar satu per satu (`teleport()` di `adegan.js`).
- Peluang kartu memakai bobot (`BOBOT` di `src/ular-tangga/kartu.ts`). Jumlah bobotnya lebih dari 100, jadi peluang sebenarnya adalah bobot dibagi jumlahnya (160,5 di santai, 142,5 di gelut):

| Tingkat | Kartu | Bobot santai | Peluang | Bobot gelut | Peluang |
|---|---|---|---|---|---|
| Umum | Tersandung, Payung, Penawar Bisa, Sepeda, Dadu Dobel, Intip | 20 | 12,5% | 12 | 8,4% |
| Jarang | Ketiduran, Cermin, Jalan Pintas, Tukar Tempat, Rebut | 5 | 3,1% | 8 | 5,6% |
| Jarang | Dua Dadu | tidak ada | | 5,5 | 3,9% |
| Langka | Ojek | 3 | 1,9% | 4 | 2,8% |
| Langka | Kerbau Lepas | 5 | 3,1% | 5 | 3,5% |
| Sangat langka | Pulang Kampung | 2,5 | 1,6% | 1 | 0,7% |
| Super langka | Kereta, Teleport | 0,5 | 0,3% | 2,5 | 1,8% |
| Super langka | Longsor, Gempa Bumi, Puting Beliung, Pandemi | 1 | 0,6% | 2,5 | 1,8% |

Peluang di tabel berlaku untuk tiap kartu. Salah satu dari empat bencana muncul 2,5% di santai dan 7,0% di gelut.

- Mode gelut menjamin paling sedikit dua kartu super langka (Kereta, Teleport, atau bencana, dihitung bersama) dalam satu permainan. Bila sampai pemain terdepan melewati 20 persen papan belum ada satu, atau melewati 45 persen belum ada dua, kotak misteri berikutnya pasti berisi kartu super langka (`JATAH` di `src/ular-tangga/kartu.ts`). Dalam simulasi, 99,5 sampai 100 persen permainan mendapat dua atau lebih.
- Kartu pengali dadu (Dadu Dobel dan bonus Borobudur) berlaku untuk satu kocokan. Kocokan tambahan dari angka 6 kembali normal.

### Kartu Bencana

- Terjadi begitu kotaknya dibuka, juga bila pembukanya sampai di sana karena efek pemain lain. Tidak ditanyakan, tidak bisa disimpan, dibuang, atau ditahan Payung dan Cermin, dan tidak dihitung sebagai pemakaian kartu di giliran itu.
- Pembuka kotak bisa ikut kena. Pemain yang masih di luar papan aman.
- Bidak pindah ke petak kosong, tanpa duel. Kotak misteri di petak itu hilang tanpa dibuka, dan bonus landmark tidak muncul.
- **Kerbau Lepas** (`KERBAU` di `kartu.ts`): di santai berlari 30 petak dan yang tertabrak mundur 3 sampai 6 petak; di gelut berlari 40 petak dan mundur 5 sampai 15. Bila petaknya terisi, terus mundur sampai petak kosong. Di kedua mode tanpa duel dan tanpa isi petak.
- Ular dan tangga di petak tujuan berlaku untuk Longsor, Gempa Bumi, dan Puting Beliung (`terbawa()` di `aturan.ts`), dan Penawar tetap menahan ular. Bila ujungnya terisi pemain lain, bidak pindah ke petak kosong acak di dekatnya, paling jauh 3 petak bila ada. Korban Kerbau Lepas, Tukar Tempat, dan Teleport tidak terkena ular atau tangga.
- **Longsor**: semua turun ke petak tepat di bawahnya. Baris pertama aman. Bila petak itu terisi, dipakai petak kosong terdekat di bawahnya.
- **Gempa Bumi**: tiap pemain terlempar 2 sampai 10 petak, ke depan atau ke belakang, tidak pernah sampai ke petak terakhir.
- **Puting Beliung**: satu pemain acak mundur 10 sampai 20 petak, paling jauh ke petak 1.
- **Pandemi**: satu pemain acak tertidur bila yang bermain 2 sampai 3 orang, dua pemain bila 4 sampai 5 orang. Bot ikut dihitung sebagai pemain. Bila hanya satu pemain yang sudah di papan, hanya ia yang tertidur. Korban melewatkan 2 giliran, tetapi tetap ikut duel. Bila yang tertular sedang bergiliran, gilirannya selesai saat itu juga dan 2 giliran sesudahnya terlewat.
- Pemain yang tertidur karena Kartu Ketiduran yang dipantulkan juga langsung mengakhiri gilirannya, termasuk kocokan tambahan dari angka 6.
- `node uji/bencana.mjs <longsor|gempa|beliung|pandemi> [folder] [santai|gelut]` memutar animasinya dan mencocokkan posisi akhirnya. Gambar kartu dibuat dari model di `bencana.js` dengan `alat/gambar-kartu.mjs`.

## Duel

- Yang kalah mundur 3 petak (`MUNDUR_KALAH` di `aturan.ts`); bila petak itu terisi, ia terus mundur sampai petak kosong. Ular di sana berlaku. Tangga di sana hanya berlaku di santai; di gelut ia diam di kaki tangga dan tangganya tetap tertutup. Kotak misteri di sana hilang tanpa memberi kartu, juga bila dicapai lewat ular atau tangga. Bila seri, keduanya mundur 1 sampai 5 petak dan kartu dari kotaknya hanya bisa disimpan atau dibuang.
- Uji Otak: poin hanya untuk jawaban yang benar dan paling cepat. HP mengukur waktunya sejak soal tampil, jadi sinyal lambat tidak merugikan; server membatasi selisihnya paling banyak 1,5 detik dari jamnya sendiri (`catat()` di `src/ruang.ts`).
- Kedua pemain memakai gerakan `ngotot` (`gerak.js`) sejak berhadapan sampai hasilnya keluar. Pemenang ronde bersorak sebentar, lalu ngotot lagi.
- Pemain yang terdorong mundur ke ular atau tangga tidak memainkan animasi sedih, tetapi langsung masuk ke animasi jalurnya (`meluncur()` di `adegan.js`). `node uji/ekspresi.mjs <duel|serangan|finis|menang|tangga|toba|komodo> [folder]` memeriksanya, `node uji/ngotot.mjs <folder>` memotret semua karakter.

## Karakter

- Sepuluh karakter, urutannya sama di `data.js`, `karakter.js` (`CHARS`), `pose.js`, `gerak.js`, dan `muat.js`. Banyaknya juga tercatat di `KARAKTER` pada `src/ruang.ts`.
- **Bokem** (bocil kematian) mewakili Se-Indonesia: anak SD dengan es cekek yang selalu berteriak. Lambang di topi, saku, dan dasinya rancangan sendiri, bukan lambang resmi. Ia punya enam wajah tambahan (`WAJAH_BOKEM`).
  - Menunggu: menyedot es sampai isinya turun, lalu sesekali mengejek dengan menjulurkan lidah.
  - Senang: tiga lompatan sambil berputar; esnya ikut naik turun.
  - Sedih: menangis sambil mendongak, air mata memancar ke kiri dan kanan sampai menggenang.
  - Takut: menjerit sambil mendongak, gelombang suara keluar dari mulut, dan satu tetes air mata di mata kanannya.
  - Menang: es disedot sampai habis, lalu berteriak sampai topinya terlempar dan jatuh lagi di kepala.
- Setelah bentuk karakter berubah, perbarui `png/siap/{badan,wajah,kecil}-N.webp` dan `aset/karakter/<nama>/gerakan/*.webp` (menunggu dan gerakan khas, dipakai layar muat).

## Landmark

| Landmark | Bonus |
| --- | --- |
| Danau Toba | Maju 10 petak. Lawan yang dilewati mundur 1 petak ke petak kosong, tanpa duel. Lawan di petak tujuan tetap berduel. |
| Rumah Gadang | Maju 5 petak. Lawan yang ada sampai 5 petak di belakang Rumah Gadang ikut maju 2 petak. |
| Monas | Melihat isi 6 petak di depan (ular, tangga, Kartu Misteri, lawan, landmark), lalu memilih maju 1 sampai 6 petak. |
| Angklung | Semua lawan di papan kehilangan 1 kartu acak. Payung dan Cermin tidak menahannya. Pemakainya maju 3 petak untuk tiap kartu yang jatuh, paling sedikit 3. |
| Borobudur | Kocok satu dadu lagi, langkahnya dikali 3. |
| Perahu Klotok | Kocok satu dadu, lalu pilih maju atau mundur. |
| Candi Bentar | Pilih maju 1, 2, atau 3 petak. |
| Kapal Pinisi | Maju sampai ujung baris. Bila di ujungnya ada kepala ular, kapal berhenti sebelum petak itu. |
| Komodo | Lawan terdekat di depan mundur 3 sampai 6 petak (acak), lalu pemakainya maju sebanyak itu. Bila tidak ada, dicari sampai 10 petak di belakang. |
| Honai | Kocok dua dadu, lalu pilih satu angkanya. |

- Bonus landmark hanya aktif bila bidak tiba lewat langkah dadu: kocokan giliran, kocokan tambahan, dan kartu dadu. Langkah dari bonus landmark tidak mengaktifkan landmark lain, begitu juga ular, tangga, kartu, duel, dan bencana. Isi petak lain (ular, tangga, Kartu Misteri, duel) tetap berlaku untuk pemakainya.
- Lawan yang terlempar oleh Danau Toba atau Komodo tidak bisa naik tangga dan tidak mendapat Kartu Misteri (kotaknya hilang), di kedua mode dan juga di ujung ular yang memakannya. Ular tetap berlaku. Lawan yang ikut maju karena Rumah Gadang berjalan biasa, jadi semua isi petaknya berlaku.
- Di gelut, koin jalur yang masih tertutup naik ke atas kepala pemain yang diam di petaknya (`ayunKoin()` di `adegan.js`).
- Setelah dipakai, landmark istirahat satu putaran untuk semua pemain: ia larut menjadi butiran emas, lalu muncul lagi saat giliran pemakainya datang lagi, juga bila giliran itu terlewat karena tidur. Selain itu tidak ada batas berapa kali satu pemain memakainya (`istirahat` di `aturan.ts`).
- Bila landmark tidak bisa dipakai, atau Komodo tidak menemukan mangsa, alasannya tampil di HP pemain itu selama 7 detik (kejadian `landmarkTutup`). Bila ia masih mengocok dadu, alasannya tampil di layar dadu.
- Isi petak dari Monas hanya dikirim ke HP pemakainya (`isi` di pertanyaan, dibuang oleh `tanyaUmum()` di `src/ruang.ts`), dan di gelut petaknya tetap tertutup untuk pemain lain.
- Waktu memilih bonus (Monas, Perahu Klotok, Candi Bentar, Honai) 10 detik di santai dan 5 detik di gelut.
- Di animasinya komodo membesar sampai sepanjang satu petak, lalu berjalan 0,5 detik per petak ke mangsanya.

## Tautan

- `/gabung/<kode>`: ikut bermain.
- `/nonton/<kode>`: papan yang sama, tanpa hak mengatur, walaupun dibuka di komputer pembuat ruang. Bisa dibuka di tengah permainan dan di HP tegak.
- `/layar/<kode>`: layar utama. Hanya pembuat ruang yang bisa mengatur dari sini.
- Layar yang tertinggal lebih dari satu babak tidak ditunggu, jadi penonton dengan koneksi lambat tidak menahan permainan.

## Papan 3D

Papan tidak dirakit saat bermain. `bengkel.html` merakit papan dari kode, lalu `npm run panggang` (server harus menyala) menyimpannya sebagai `publik/ular-tangga/aset/papan/<mode>-<1..4>.glb.gz`, 6 sampai 9 MB per papan. `papan.html` hanya memuat berkas itu.

- Kualitas dijaga: petak, landmark, dan karakter tidak pernah disederhanakan. Hiasan disederhanakan hanya selama bedanya di bawah satu piksel. `node uji/mutu.mjs <folder>` lalu `python uji/mutu.py <folder>` membandingkan hasilnya dengan papan asli.
- `gabung.js` menggabungkan bagian yang bergerak bersama supaya digambar sekali. Titik dan warnanya sama persis.
- `hemat.js` menurunkan resolusi gambar sementara bila laptop tidak mampu mengejar.
- Gambar memakai WebP tanpa susut mutu (`alat/ke-webp.py`). Aset asli ada di `ular-tangga-nusantara/assets/` dan tidak ikut diunggah.
- Batas Cloudflare 25 MiB per berkas.

Setelah mengubah bentuk papan, landmark, atau hiasan di `publik/ular-tangga`, panggang ulang semua papan.

## Kelancaran dan jaringan

`node uji/kinerja.mjs papan santai`, `papan gelut`, `hp`, dan `jaringan` (server harus menyala, jalankan satu per satu). Hasil 23 Desember 2026 di laptop AMD Ryzen 5 7530U dengan baterai dan mode hemat daya Windows, 5 pemain, 1920x1080:

| Yang diukur | Hasil |
|---|---|
| Papan santai | rata-rata 57,6 FPS, saat duel 50 sampai 54 |
| Papan gelut | rata-rata 59,6 FPS |
| Dadu 3D di HP (prosesor diperlambat 4 kali) | rata-rata 58,9 FPS |
| Papan siap dimainkan, pertama kali dibuka | 7 sampai 9 detik |
| Halaman HP terbuka | 0,7 detik di 4G, 1,8 detik di sinyal lemah |

- Resolusi papan dipilih sekali di layar muat, mengikuti kerapatan layar sampai 1,5 kali (`resolusi()` di `hemat.js`). Yang dipilih adalah resolusi paling tajam yang masih 60 FPS, tetapi tidak di bawah 1 selama 30 FPS masih tercapai, karena di bawah 1 karakter tampak buram. Hanya perangkat yang lebih lemah lagi yang turun, paling rendah 0,7. Diukur 24 Desember 2026 dengan listrik tersambung di 1920 x 1080: resolusi 90 sampai 100 persen, rata-rata 47 sampai 52 FPS. Angka papan di tabel diukur sebelumnya, di 60 persen. Tulisan dan panel tetap tajam karena digambar halaman, bukan papan.
- Komodo di papan adalah satu bentuk utuh. Saat disapa dan saat mengejar, salinannya diberi rangka tulang (`komodo.js`): leher, kepala, lidah, lima ruas ekor, dan tiga sendi di tiap kaki. Letak tulangnya mengikuti ukuran di `landmark.js`, jadi ubah keduanya bersama.
- Pohon hutan gelut yang lebih dari 3,2 petak dari papan digambar sebagai gambar buram (`buram.js`), dibuat sekali di layar muat. Bentuk aslinya hanya dipakai untuk bayangan. Diukur 25 Desember 2026, 1920 x 1080, listrik tersambung: 12 sampai 17 persen lebih sedikit segitiga dan sampai 1 milidetik lebih cepat dari sekitar 17 sampai 22 milidetik per gambar, jadi FPS hampir sama. Layar muat bertambah sekitar 0,9 detik.
- Semua shader disusun di layar muat lewat `susunShader`. Benda baru dengan bahan baru perlu ditambahkan ke sana, kalau tidak layar membeku sebentar saat benda itu pertama muncul.

## Mencoba di lokal

- `npm run dev`: hanya laptop ini, `http://localhost:8787`.
- `npm run dev:hp`: HP di WiFi yang sama juga bisa ikut, lewat port 8788. Buka layar utama lewat alamat IP laptop (`http://<IP>:8788`), bukan `localhost`, karena kode QR mengikuti alamat yang sedang dibuka. Lewat alamat http biasa HP tidak memberi data goyangan, jadi dadu dikocok dengan menahan tombol.

## Batas paket gratis (per hari)

100.000 permintaan (20 pesan masuk dihitung 1), 13.000 GB-detik, 100.000 baris tulis. Satu permainan hanya memakai beberapa ratus pesan. Bila batas habis, ruang baru gagal dibuat sampai pukul 07.00 WIB.
