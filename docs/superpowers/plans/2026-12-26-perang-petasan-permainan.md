# Perang Petasan, Rencana 2: Permainan Lengkap

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Satu ronde utuh di arena gudang paket: lobi, petasan, HP, item, enam skill, bot, akhir ronde, dan layar HP serta TV.

**Architecture:** Aturan ronde adalah modul JavaScript murni tanpa jaringan, jam nyata, dan angka acak saat main (tumpukan, isi item, dan jadwal motor ditentukan dari `biji` saat ronde dibuat). `RuangPetasan` menjadi wasit 20 detak per detik dan menyiarkan potret keadaan lengkap tiap detak; HP memprediksi robotnya sendiri dengan fungsi gerak yang sama; TV dan HP menggambar dari potret, dan memakai daftar kejadian hanya untuk efek sesaat.

**Tech Stack:** Cloudflare Workers dan Durable Objects, JavaScript tanpa langkah build di `publik/`, TypeScript di `src/`, three.js dari `publik/ular-tangga/vendor/`, `node --test`.

**Spec:** `docs/rancangan-perang-petasan.md`

Semua pekerjaan di `D:/code/sb-proj-one/mini-games-petasan`, cabang `perang-petasan`. Commit lokal per tugas, tanpa push.

## Global Constraints

- Halaman di `publik/` tanpa langkah build. Tidak ada paket baru.
- Semua teks yang dilihat pemain berbahasa Indonesia, tanpa karakter em dash. Nama di kode mengikuti gaya repo (bahasa Indonesia).
- Arena 15 x 11. Paling banyak 5 peserta (orang dan bot), paling sedikit 1 orang dan 2 peserta. Satu robot hanya untuk satu peserta. Nama paling panjang 12 huruf.
- Hitung mundur 3 detik, ronde 180 detik. 100 HP, ledakan −35, kebal 2 detik sesudah kena, HP tidak lebih dari 100. Ledakan sendiri juga melukai.
- Sumbu 3 detik. Mulai 1 petasan dan jangkauan 2; batas 4 dan 4. Lempar 3 kotak.
- Kecepatan 3,5 kotak per detik. Sepatu +10% sampai 3 kali. Lambat 40%. Lari kebal +60%.
- Item dari 35% tumpukan: petasan, ledakan, sepatu, tendang, armor, `hp5`, `hp10`, `hp15`.
- Jeda skill (detik): tameng 12, gelombang 14, kebal 24, klon 14, pulih 20, pancing 15. Jeda dihitung saat skill dipakai; di awal ronde jeda masih penuh.
- Menit terakhir menyempit 4 lingkar, satu tiap 12 detik. Kulit pisang: lambat 1 detik, jeda lempar 8 detik.
- HP terputus lebih dari 5 detik: bot mengambil alih. Server dimulai ulang di tengah ronde: kembali ke lobi.
- HP paling sedikit 30 FPS, TV 60 FPS di Ryzen 5 7530U.
- Berkas Ular Tangga tidak diubah. Warna, huruf, dan susunan layar mengikuti `rancangan.html` yang sudah disetujui.
- Pasang ke internet hanya dengan izin pengguna.
- Badan uji yang kosong atau hanya berisi komentar di rencana ini wajib diisi penegasan sesuai nama dan komentarnya sebelum dijalankan. Uji tanpa `assert` tidak sah.

## Keputusan rencana ini yang tidak ada di rancangan

Semuanya **(usulan)** dan mudah diubah sebelum tugasnya dikerjakan.

1. Lobi (arena, bot, mulai) diatur dari layar TV saja, seperti prototipe. Tidak ada "ketua" di HP.
2. Yang gugur berlari mengitari pinggir arena dengan analog, dan melempar kulit pisang tegak lurus ke dalam, jatuh 2 kotak dari tepi.
3. Item di lantai tidak hancur kena ledakan.
4. Sumbu petasan yang dilempar dihitung sejak dilempar.
5. Skill yang tidak bisa dijalankan (tameng ke kotak terisi) tidak memakai jeda.
6. Lingkar menutup pada detik 123, 135, 147, 159; lantainya menyala 3 detik sebelumnya.
7. Bobot item: petasan 20, ledakan 20, sepatu 15, tendang 10, armor 10, hp5 13, hp10 8, hp15 4.
8. Kulit pisang melambatkan 40%, sama dengan gelombang suara. Petasan yang ditendang meluncur 6 kotak per detik.
9. Orang baru hanya bisa bergabung di lobi atau layar hasil. Keluar di lobi mengosongkan kursi; keluar di tengah ronde membuat bot mengambil alih.
10. Saat mulai, yang terputus di lobi dikeluarkan dan yang belum memilih diberi robot bebas. Tombol "Siap" hanya tanda di TV.
11. Di luar rencana ini: tiga arena lain (Rencana 3), suara (Rencana 4), dan layar penonton `nonton`.

## Review Focus

- Tombol petasan atau skill ditekan bertubi-tubi, atau pesan aksi datang saat bukan ronde atau sesudah gugur: tidak ada petasan tambahan dan jeda tidak terlewati (Tugas 8).
- HP terkunci di tengah ronde lalu kembali: bot bermain sementara, lalu pemain memegang robot yang sama (Tugas 8).
- TV dimuat ulang di tengah ronde: tumpukan yang sudah hancur, item, dan petasan tampil persis (Tugas 9).
- Dua kejadian pada satu detak (dua api mengenai satu robot, dua robot gugur bersamaan): kena sekali, dan pemenang tetap ditentukan (Tugas 2 dan 6).
- Robot menindih benda padat (petasan sendiri, habis kebal, habis bertukar tempat): selalu bisa keluar (Tugas 2, 4, 5).

## Berkas

| Berkas (`publik/perang-petasan/`) | Isi |
|---|---|
| `aturan.js` (diubah) | gerak menerima benda padat dan kecepatan |
| `ronde.js` | keadaan ronde, petasan, ledakan, HP, urutan satu detak |
| `bekal.js` | isi tumpukan dan efek item (`item.js` sudah dipakai untuk gambarnya) |
| `skill.js` | enam skill |
| `akhir.js` | menyempit, pemenang, kulit pisang, motor lewat |
| `bot.js` | cara bot memilih masukan |
| `tampil.js` | memilih gerakan robot dari keadaan |
| `gambar.js`, `arena.js` (diubah) | menggambar potret keadaan |
| `hp.js`, `layar.js`, halaman dan gaya | layar sungguhan |

`src/petasan/ruang.ts` menjadi wasit ronde.

## Kontrak keadaan (dipakai semua tugas)

```js
S = {
  arena: 'gudang', t: 0, durasi: 180, selesai: null,            // selesai: { urutan: [{ i, peringkat }] }
  tumpuk: [/* 165 angka 0 atau 1, indeks kz * 15 + kx */],
  isi: { 'x,z': 'armor' },                                       // rahasia, tidak ikut potret
  item: [[kx, kz, 'hp5']],
  bom: [{ id, x, z, pemilik, jangkauan, sisa, luncur: null }],   // x, z pusat; luncur [dx, dz] bila ditendang
  tameng: [{ kx, kz, pemilik, sisa }], klon: [{ pemilik, x, z, hadap, sisa }], pisang: [[kx, kz]],
  lewat: [{ t, sumbu: 'x', lajur: 0 }], sempit: 0,
  R: [{ robot: 'paket', x, z, hadap, hp: 100, hidup: true, bawa: 1, jangkauan: 2, sepatu: 0, tendang: false,
        armor: false, kebal: 0, lambat: 0, kunci: 0, lari: 0, pulih: 0, aba: null, jeda: 12, kena: 0, pisangJeda: 0 }],
}
```

Semua lama dalam detik, hitung mundur sampai 0. `kunci` > 0: robot tidak bisa digerakkan pemain. `aksi[i]` sekali pakai: `{ petasan?: { arah: [dx, dz] | null }, skill?: true, pisang?: true }`.

Pembantu uji `uji/petasan-bantu.ts`: `ronde(robot = ['paket', 'horeg'], o)` membuat ronde tanpa tumpukan, item, dan jadwal lewat; `lanjut(S, detik, aksi)` memanggil `langkahDunia` per 0,05 detik dan mengembalikan semua kejadian (aksi hanya pada detak pertama); `di(S, i, kx, kz)` memindahkan robot ke pusat kotak.

---

### Task 1: Tumpukan dan arena penuh

Dikerjakan pertama karena uji jeda menggambar arena tanpa tumpukan: angka 55 FPS belum mewakili arena penuh.

**Files:**
- Create: `publik/perang-petasan/ronde.js`, `uji/petasan-ronde.test.ts`
- Modify: `publik/perang-petasan/aturan.js`, `arena.js`, `gambar.js`, `rancangan.js`

**Interfaces:**
- Produces: `susunTumpukan(arena, biji): (0|1)[]` (62% kotak bebas di luar `kosongAwal`)
- Produces: `gerak(r, m, dt, arena, { padat, laju } = {})`, `padat(kx, kz): boolean` bawaan = pagar, `laju` bawaan 3.5
- Produces: `buatArena(id, biji, { tumpuk })` (tanpa `tumpuk`, memakai `susunTumpukan(id, biji)`) mengembalikan juga `tumpukan(kx, kz, ada: boolean)` untuk menampilkan dan menyembunyikan satu tumpukan

- [ ] **Langkah 1: Tulis uji yang gagal**

```ts
test('titik muncul dan jalan kabur tidak diberi tumpukan', () => { for (const a of ['gudang', 'horeg', 'cfd', 'jajanan']) for (let b = 0; b < 50; b++) { const T = susunTumpukan(a, b); for (const k of kosongAwal(a)) { const [x, z] = k.split(',').map(Number); assert.equal(T[z * LEBAR + x], 0) } } })
test('biji sama, tumpukan sama', () => assert.deepEqual(susunTumpukan('gudang', 7), susunTumpukan('gudang', 7)))
test('gerak tertahan benda padat', () => { const r = gerak({ x: 0.5, z: 0.5, hadap: 0 }, { x: 1, z: 0 }, 1, 'gudang', { padat: x => x === 2 || x < 0 }); assert.ok(r.x <= 2 - RADIUS + 0.01) })
```

- [ ] **Langkah 2:** `npm run uji` gagal karena `ronde.js` belum ada.
- [ ] **Langkah 3:** Tulis `susunTumpukan`, tambahkan pilihan `gerak`, pakai `tumpuk` di `arena.js` dan `gambar.js`.
- [ ] **Langkah 4:** `npm run uji` dan `npm run cek` lolos.
- [ ] **Langkah 5:** Hitung `renderer.info.render.calls` arena penuh di Chrome tiruan (`uji/peramban.mjs`) dan catat. Bila di atas 400 **(usulan)**, gabungkan benda diam per bahan dan ukur lagi. Minta pengguna membuka `?ukur` di HP; catat FPS bila dilaporkan, tanpa menunggu.
- [ ] **Langkah 6:** Commit `feat(petasan): tumpukan di arena`

### Task 2: Petasan, ledakan, dan HP

**Files:**
- Modify: `publik/perang-petasan/ronde.js`
- Create: `uji/petasan-bantu.ts`
- Test: `uji/petasan-bom.test.ts`

**Interfaces:**
- Consumes: `susunTumpukan`, `gerak`
- Produces: `buatRonde({ arena = 'gudang', biji = 7, robot, durasi = 180 }): S`
- Produces: `padat(S, i): (kx, kz) => boolean` (pagar, tumpukan, tameng, lingkar tertutup, dan petasan yang tidak sedang ditindih robot i)
- Produces: `laju(S, i): number`, `jalankanRobot(S, i, m, dt)`, `langkahDunia(S, aksi, dt): Kejadian[]`, `potretRonde(S)` (S tanpa `isi` dan `lewat`), `lukai(S, i, pemilik, kejadian)`
- Kejadian: `{ jenis: 'taruh'|'lempar', i }`, `{ jenis: 'ledakan', petak, pemilik }`, `{ jenis: 'kena', i, hp }`, `{ jenis: 'gugur', i }`

- [ ] **Langkah 1: Tulis uji yang gagal** (robot 0 di baris 0 yang tanpa pagar)

```ts
test('ketuk menaruh di kotak sendiri, satu per satu', () => { const S = ronde(); lanjut(S, 0.05, [{ petasan: { arah: null } }]); lanjut(S, 0.05, [{ petasan: { arah: null } }]); assert.equal(S.bom.length, 1); assert.deepEqual([S.bom[0].x, S.bom[0].z], [0.5, 0.5]) })
test('meledak sesudah 3 detik dan melukai pemiliknya', () => { const S = ronde(); lanjut(S, 0.05, [{ petasan: { arah: null } }]); assert.equal(lanjut(S, 2.9).length, 0); lanjut(S, 0.2); assert.equal(S.R[0].hp, 65); assert.equal(S.bom.length, 0) })
test('kebal 2 detik sesudah kena', () => { /* ledakan kedua pada detik 1 tidak mengurangi, pada detik 3 mengurangi */ })
test('dua api pada detak yang sama mengenai sekali', () => { /* dua petasan mengapit robot 1, meledak bersamaan: hp 65 */ })
test('tiga kali kena gugur, hp berhenti di 0', () => { /* hp 0, hidup false, satu kejadian gugur */ })
test('lempar 3 kotak melewati tumpukan', () => { /* tumpukan di (1,0); petasan mendarat di (3,0) */ })
test('tujuan terisi: jatuh di kotak kosong terdekat sebelumnya', () => { /* tumpukan di (3,0): mendarat di (2,0) */ })
test('bisa keluar dari petasan sendiri, lalu tidak bisa masuk lagi', () => { /* jalankanRobot ke +x lolos; balik ke -x berhenti di x >= 1 + RADIUS */ })
test('ledakan berantai menghancurkan tiap tumpukan sekali dan petasan lain ikut', () => { /* pakai rantai(), selisih JEDA_RANTAI */ })
test('kena dihitung hanya untuk lawan', () => { /* S.R[0].kena naik hanya bila korbannya bukan 0 */ })
```

- [ ] **Langkah 2:** `npm run uji` gagal.
- [ ] **Langkah 3:** Tulis `buatRonde`, `langkahDunia`. Urutan satu detak: hitung mundur semua pewaktu, aksi, petasan (pakai `rantai` dan `ledakan` dari `aturan.js`), luka, gugur. Semua api dalam satu detak dikumpulkan dulu, baru dilukai.
- [ ] **Langkah 4:** `npm run uji` dan `npm run cek` lolos.
- [ ] **Langkah 5:** Commit `feat(petasan): petasan, ledakan, dan HP`

### Task 3: Item

**Files:**
- Create: `publik/perang-petasan/bekal.js`
- Modify: `publik/perang-petasan/ronde.js`
- Test: `uji/petasan-bekal.test.ts`

**Interfaces:**
- Produces: `bagiIsi(tumpuk, biji): { 'x,z': id }`, `ambil(S, i, kejadian)`, `tendang(S, i)` dan `luncur(S, dt)`
- Kejadian: `{ jenis: 'ambil', i, item }`, `{ jenis: 'tendang', i }`, `{ jenis: 'armor', i }`

- [ ] **Langkah 1: Tulis uji yang gagal**

```ts
test('sekitar 35% tumpukan berisi item, hp makin besar makin jarang', () => { /* 500 biji: rasio 0,33..0,37; hp5 > hp10 > hp15 */ })
test('item muncul sesudah tumpukannya hancur dan tidak hancur oleh ledakan berikutnya', () => {})
test('batas item', () => { /* petasan 4, jangkauan 4, sepatu 3, hp 100, armor true sekali */ })
test('sepatu mempercepat 10% tiap tingkat', () => assert.equal(laju(S3, 0), 3.5 * 1.3))
test('armor menahan satu ledakan lalu memberi kebal', () => { /* hp tetap 100, armor false, kebal 2 */ })
test('tendang: petasan meluncur sampai terhalang atau di depan robot', () => {})
test('tanpa tendang petasan menghalangi', () => {})
```

- [ ] **Langkah 2:** gagal. **Langkah 3:** Tulis `bekal.js`; `buatRonde` memakai `bagiIsi`. **Langkah 4:** `uji` dan `cek` lolos.
- [ ] **Langkah 5:** Commit `feat(petasan): item`

### Task 4: Skill untuk diri sendiri (tameng, lari kebal, healing)

**Files:**
- Create: `publik/perang-petasan/skill.js`
- Modify: `publik/perang-petasan/ronde.js`
- Test: `uji/petasan-skill.test.ts`

**Interfaces:**
- Produces: `JEDA = { tameng: 12, gelombang: 14, kebal: 24, klon: 14, pulih: 20, pancing: 15 }`, `arah4(hadap): [dx, dz]`, `pakaiSkill(S, i, kejadian)`, `langkahSkill(S, dt, kejadian)`
- Consumes: `SKILL` dari `animasi.js` (robot ke nama skill)
- Kejadian: `{ jenis: 'skill', i, nama }`, `{ jenis: 'pulih', i }`, `{ jenis: 'batal', i }`

- [ ] **Langkah 1: Tulis uji yang gagal**

```ts
test('di awal ronde skill belum siap', () => { /* skill pada t=0 diabaikan; sesudah JEDA detik berhasil dan jeda penuh lagi */ })
test('tameng di kotak depan, hilang sesudah 4 detik, hanya satu', () => {})
test('tameng menahan api lalu hancur', () => {})
test('tameng ke kotak terisi tidak memakai jeda', () => {})
test('lari kebal 2,5 detik: 60% lebih cepat, tidak terluka, menembus petasan, tidak bisa menaruh', () => {})
test('kebal habis di dalam petasan: tetap bisa keluar', () => {})
test('healing: diam 2 detik lalu +25, paling banyak 100', () => {})
test('healing batal bila bergerak atau kena, jeda tetap berjalan', () => {})
```

- [ ] **Langkah 2:** gagal. **Langkah 3:** Tulis `skill.js`. **Langkah 4:** `uji` dan `cek` lolos.
- [ ] **Langkah 5:** Commit `feat(petasan): skill tameng, lari kebal, healing`

### Task 5: Skill yang mengenai lawan (gelombang, pancing, klon)

**Files:**
- Modify: `publik/perang-petasan/skill.js`, `ronde.js`
- Test: `uji/petasan-skill-lawan.test.ts`

**Interfaces:**
- Consumes: `arah4`, `pakaiSkill`
- Produces: `petakGelombang(S, i): [kx, kz][]` (juga dipakai tampilan untuk aba-aba)
- Kejadian: `{ jenis: 'lambat'|'tarik', i }`, `{ jenis: 'tukar', i }`, `{ jenis: 'klonpecah', i }`

- [ ] **Langkah 1: Tulis uji yang gagal**

```ts
test('gelombang: aba-aba 0,5 detik, lebar 1 lalu 3, sejauh 3 kotak', () => {})
test('gelombang terhalang pagar, melambatkan 40% selama 1,5 detik, tidak mengenai diri sendiri', () => {})
test('pancing: aba-aba 0,4 detik, lawan pertama sampai 3 kotak ditarik ke depan pemancing', () => {})
test('pancing terhalang pagar, tumpukan, dan tameng; meleset tetap memakai jeda', () => {})
test('pancing tetap menarik Pelari yang sedang kebal', () => {})
test('klon berlari sampai 4 detik atau terhalang; skill kedua bertukar tempat dan klon hilang', () => {})
test('klon pecah kena ledakan; skill kedua sesudahnya tidak berbuat apa-apa', () => {})
test('bertukar tempat ke kotak berpetasan: tetap bisa keluar', () => {})
```

- [ ] **Langkah 2:** gagal. **Langkah 3:** Tulis ketiganya; robot yang ditarik `kunci` 0,8 detik. **Langkah 4:** `uji` dan `cek` lolos.
- [ ] **Langkah 5:** Commit `feat(petasan): skill gelombang, pancing, klon`

### Task 6: Akhir ronde

**Files:**
- Create: `publik/perang-petasan/akhir.js`
- Modify: `publik/perang-petasan/ronde.js`
- Test: `uji/petasan-akhir.test.ts`

**Interfaces:**
- Produces: `SEMPIT = { mulai: 120, jeda: 12, abaAba: 3, lingkar: 4 }` (untuk `durasi` lain, `mulai = durasi / 1.5` dan `jeda = durasi / 15`)
- Produces: `lingkarTutup(kx, kz): 1..4 | 0`, `bahayaSempit(S): [kx, kz][]`, `lintasan(arena): { sumbu, lajur }[]` (baris atau kolom tanpa pagar), `susunLewat(arena, biji, durasi)`, `urutan(S)`
- Kejadian: `{ jenis: 'sempit', lingkar }`, `{ jenis: 'pisang', i }`, `{ jenis: 'terpeleset', i }`, `{ jenis: 'abaLewat'|'lewat', sumbu, lajur }`, `{ jenis: 'selesai', urutan }`

- [ ] **Langkah 1: Tulis uji yang gagal**

```ts
test('lingkar menutup di detik 123, 135, 147, 159 dan menyisakan 7 x 3', () => {})
test('yang tertutup kehilangan 35 HP menembus armor dan kebal, lalu terdorong ke dalam', () => {})
test('petasan, item, tameng, dan klon di lingkar tertutup hilang', () => {})
test('yang gugur bergerak di pinggir, pisang jatuh 2 kotak ke dalam, jeda 8 detik', () => {})
test('menginjak pisang: lambat 1 detik, pisangnya hilang', () => {})
test('terakhir bertahan menang', () => {})
test('waktu habis: HP terbanyak, lalu paling sering mengenai, lalu seri', () => {})
test('dua terakhir gugur di detak yang sama memakai aturan yang sama', () => {})
test('motor lewat tiap sekitar 30 detik dengan aba-aba 2 detik, menggeser 2 kotak tanpa melukai', () => {})
```

- [ ] **Langkah 2:** gagal. **Langkah 3:** Tulis `akhir.js`. **Langkah 4:** `uji` dan `cek` lolos.
- [ ] **Langkah 5:** Commit `feat(petasan): akhir ronde`

### Task 7: Bot

**Files:**
- Create: `publik/perang-petasan/bot.js`, `alat/seimbang.mjs`
- Test: `uji/petasan-bot.test.ts`

**Interfaces:**
- Consumes: `potretRonde`, `padat`, `ledakan`
- Produces: `pikir(P, i, ingatan): { x, z, petasan?, skill?, pisang? }` dengan `P = potretRonde(S)`, jadi bot tidak melihat isi tumpukan

- [ ] **Langkah 1: Tulis uji yang gagal**

```ts
test('keluar dari garis ledakan sebelum sumbu habis', () => { /* 3 detik: hp tetap 100 */ })
test('tidak menaruh petasan bila tidak punya jalan kabur', () => {})
test('membongkar tumpukan', () => { /* 20 detik: jumlah tumpukan turun */ })
test('mengambil item di sebelahnya', () => {})
test('tiap skill pernah dipakai bot', () => {})
test('1000 ronde bot lawan bot selesai tanpa galat', () => { /* semua selesai paling lambat di durasi; hp antara 0 dan 100 */ })
```

- [ ] **Langkah 2:** gagal. **Langkah 3:** Tulis `bot.js`: kabur dari petak bahaya, lalu ambil item terdekat, lalu serang lawan atau tumpukan terdekat (BFS di atas `padat`).
- [ ] **Langkah 4:** `uji` dan `cek` lolos.
- [ ] **Langkah 5:** `alat/seimbang.mjs` menjalankan ribuan ronde dan mencetak persentase menang tiap robot. Sasaran **(usulan)**: tidak lebih dari 5 poin dari rata-rata. Laporkan hasilnya kepada pengguna; angka skill tidak diubah tanpa persetujuan.
- [ ] **Langkah 6:** Commit `feat(petasan): bot`

### Task 8: Server wasit ronde

**Files:**
- Modify: `src/petasan/ruang.ts`, `uji/petasan-server.mjs`

**Interfaces:**
- Consumes: `buatRonde`, `jalankanRobot`, `langkahDunia`, `potretRonde`, `pikir`
- Fase: `lobi` → `hitung` (3 detik) → `main` → `hasil`
- Pesan HP: `gabung {nama}`, `pilih {robot}`, `siap`, `gerak {no, x, z}`, `petasan {arah}`, `skill`, `pisang`, `keluar`
- Pesan layar (hanya dengan `kunciLayar`): `bot {tambah: true}`, `bot {hapus: i}`, `mulai`, `lagi`
- Server: `ruang {kode, fase, orang: [{nama, robot, ada, bot, siap}], aku}`, `keadaan {w, S, no: [[no, lama]], kejadian}`, `tolak {sebab}`
- `env.PETASAN_DURASI` memendekkan ronde untuk uji

- [ ] **Langkah 1: Tulis uji yang gagal** di `uji/petasan-server.mjs` (uji gerak lama kini memulai ronde dulu)

```
robot yang sudah dipakai ditolak
mulai tanpa 1 orang dan 2 peserta ditolak
saat mulai: yang terputus dikeluarkan, yang belum memilih diberi robot bebas
orang baru di tengah ronde ditolak; keluar di lobi mengosongkan kursi
HP tidak bisa memulai ronde
sesudah mulai: hitung mundur 3 detik lalu robot bergerak
aksi sebelum ronde, sesudah gugur, atau bentuknya rusak diabaikan
20 pesan petasan beruntun hanya menaruh sebanyak yang dibawa
HP putus lebih dari 5 detik: robotnya digerakkan bot; kembali: dipegang pemain lagi
HP yang kembali langsung tercatat ada tanpa menyentuh analog
ronde selesai mengirim urutan, lalu lagi kembali ke lobi
layar yang dimuat ulang di tengah ronde menerima potret lengkap
```

- [ ] **Langkah 2:** `ALAMAT=... node uji/petasan-server.mjs` gagal.
- [ ] **Langkah 3:** Tulis fase dan pesan. Ronde hanya di memori; `fase` disimpan, dan saat dimuat ulang fase selain `lobi` menjadi `lobi`. Jam berdetak selama `hitung` dan `main`.
- [ ] **Langkah 4:** uji server, `uji`, dan `cek` lolos.
- [ ] **Langkah 5:** Commit `feat(petasan): server wasit ronde`

### Task 9: Menggambar ronde

**Files:**
- Create: `publik/perang-petasan/tampil.js`, `uji/petasan-tampil.test.ts`
- Modify: `publik/perang-petasan/gambar.js`

**Interfaces:**
- Consumes: potret, kejadian, `pose`, `buatEfek`, `buatPetasan`, `buatBahaya`, `buatLedakan`, `barHP`, `buatItem`, penonton
- Produces: `pilihGerak(R, baruSaja, w): { nama, t }` dengan urutan gugur, ditarik, terpeleset, kena, skill, taruh/lempar/tendang/ambil/pisang, jalan, diam
- Produces: `adegan.terima(potret, kejadian, w)` dan `adegan.gambar(w)`

- [ ] **Langkah 1: Tulis uji yang gagal**

```ts
test('gugur mengalahkan semua gerakan', () => {})
test('kena mengalahkan jalan; sesudah 1,2 detik kembali jalan', () => {})
test('diam bila tidak bergerak', () => {})
```

- [ ] **Langkah 2:** gagal. **Langkah 3:** Tulis `tampil.js` dan `adegan.terima`. Benda (tumpukan, item, petasan, tameng, klon, pisang, lingkar) selalu disamakan dengan potret; kejadian hanya memicu ledakan, gerakan sesaat, dan reaksi penonton. Lantai bahaya dihitung dengan `ledakan()` yang sama dengan server. Jumlah lampu tetap. Sertakan jelaga 5 detik sesudah kena, mata silang saat gugur, dan motor kurir dengan tulisan "PAKEEET" berikut aba-aba lintasannya.
- [ ] **Langkah 4:** `uji` dan `cek` lolos. Di Chrome tiruan, muat ulang TV di tengah ronde: jumlah tumpukan, item, dan petasan yang digambar sama dengan potret, tanpa galat konsol.
- [ ] **Langkah 5:** Commit `feat(petasan): menggambar ronde`

### Task 10: Layar HP

**Files:**
- Create: `publik/perang-petasan/potret.js` (potret wajah robot, dipindah dari `rancangan.js`)
- Modify: `hp.html`, `hp.js`, `hp.css`, `analog.js`, `sinkron.js`
- Test: `uji/petasan-analog.test.ts`, `uji/petasan-sinkron.test.ts`

**Interfaces:**
- Produces: `arahLempar(x, z): [dx, dz] | null` (empat arah bila geseran di atas 0,45)
- Produces: `buatPrediksi(awal, jalankan = gerak)`; HP memberi `jalankan` yang memakai `padat` dan `laju` dari potret terakhir

- [ ] **Langkah 1: Tulis uji yang gagal**

```ts
test('ketuk menaruh, geser melempar ke empat arah', () => { assert.equal(arahLempar(0.1, 0.1), null); assert.deepEqual(arahLempar(0.9, 0.3), [1, 0]); assert.deepEqual(arahLempar(0.2, -0.8), [0, -1]) })
test('prediksi memakai fungsi jalan yang diberikan', () => {})
```

- [ ] **Langkah 2:** gagal. **Langkah 3:** Layar mengikuti `rancangan.html`: gabung, pilih robot, hitung mundur, bermain (HP dan item, waktu, peta kecil, analog, skill dengan hitung mundur, tombol keluar), gugur dengan tombol pisang, sambungan putus, hasil. Keyboard: panah, `f` petasan, `e` skill. Kirim gerak pertama hanya sesudah prediksi ada.
- [ ] **Langkah 4:** `uji` dan `cek` lolos; potret tiap layar di ukuran 812 x 375, tanpa gulir mendatar dan galat konsol.
- [ ] **Langkah 5:** Commit `feat(petasan): layar HP`

### Task 11: Layar TV

**Files:**
- Modify: `index.html`, `layar.js`, `gaya.css`

**Interfaces:**
- Consumes: pesan `ruang` dan `keadaan`, `potret.js`, `adegan.terima`

- [ ] **Langkah 1:** Layar mengikuti `rancangan.html`: lobi (QR, kode, lima kursi, tambah dan hapus bot, mulai aktif hanya bila 1 orang dan 2 peserta), hitung mundur, papan nama dengan HP, waktu, peringatan menyempit, hasil dengan "Main lagi".
- [ ] **Langkah 2:** Di Chrome tiruan 1280 x 720 dan 1920 x 1080: tiap tombol diklik dan akibatnya terjadi, bisa dijalankan dengan keyboard, tanpa teks terpotong dan galat konsol.
- [ ] **Langkah 3:** Commit `feat(petasan): layar TV`

### Task 12: Satu ronde penuh

**Files:**
- Create: `uji/petasan-ronde-peramban.mjs`, `docs/desain/gerbang-antislop-permainan.md`
- Modify: `docs/rancangan-perang-petasan.md`

- [ ] **Langkah 1:** Uji peramban dengan `PETASAN_DURASI=30`: satu TV dan dua HP tiruan bergabung, memilih robot, menambah satu bot, memulai, memutus satu HP, sampai hasil, lalu "Main lagi". Lulus bila tanpa galat konsol.
- [ ] **Langkah 2:** Jalankan `uji`, `cek`, uji server, dan uji peramban. Tulis laporan gerbang antislop dengan daftar klik tiap elemen.
- [ ] **Langkah 3:** Minta pengguna memainkan satu ronde dengan HP asli dan melaporkan FPS HP, FPS TV di laptop (catat status daya), serta yang terasa janggal. Catat di dokumen rancangan bersama hasil `alat/seimbang.mjs`.
- [ ] **Langkah 4:** Commit `docs(petasan): hasil uji ronde penuh`
