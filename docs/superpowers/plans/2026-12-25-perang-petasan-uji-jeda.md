# Perang Petasan, Rencana 1: Uji Jeda

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Arena kosong dengan robot kotak polos yang digerakkan dari HP dan terlihat di TV, untuk memutuskan apakah geraknya terasa langsung.

**Architecture:** Aturan gerak adalah modul JavaScript murni yang dipakai server dan HP. Durable Object `RuangPetasan` menjadi wasit pada 20 detak per detik; HP memprediksi robotnya sendiri lalu dikoreksi; TV dan robot lawan dihaluskan di antara dua keadaan.

**Tech Stack:** Cloudflare Workers dan Durable Objects, JavaScript tanpa langkah build di `publik/`, TypeScript di `src/`, three.js dari `publik/ular-tangga/vendor/`, `node --test`.

**Spec:** `docs/rancangan-perang-petasan.md`

Semua pekerjaan di `D:/code/sb-proj-one/mini-games-petasan`, cabang `perang-petasan`. Commit lokal per tugas, tanpa push.

## Global Constraints

- Halaman di `publik/` tanpa langkah build. Tidak ada paket baru.
- Semua teks yang dilihat pemain berbahasa Indonesia; nama di kode mengikuti gaya repo (bahasa Indonesia).
- Arena 15 x 11 kotak. Kecepatan 3,5 kotak per detik. Server 20 detak per detik. Masukan HP paling banyak 20 kali per detik saat berubah.
- Paling banyak 5 pemain per ruang. Nama paling panjang 12 huruf.
- HP mendatar; saat tegak tampil "Putar HP" berikut saran mematikan kunci rotasi.
- Kena atau tidak, dan posisi akhir, selalu diputuskan server.
- File Ular Tangga tidak diubah, kecuali tambahan pilihan `api` di `publik/sambungan.js`.

## Sudah ada dari tahap desain (25 Desember 2026)

- `publik/perang-petasan/aturan.js` sudah berisi `LEBAR`, `TINGGI`, `pagar`, `muncul`. Tugas 1 menambahkan sisanya.
- `robot.js` (`ROBOT`, `buatRobot`, `penanda`), `arena.js` (`ARENA`, `buatArena`), `bentuk.js`, dan `acak.js` dipakai Tugas 4 dan 5 sebagai ganti robot kotak polos.
- `bengkel.html` dan `node alat/desain.mjs [foto]` menampilkan dan memotret desain.

## Review Focus

- HP dikunci atau pindah aplikasi saat analog masih ditekan: robot berhenti paling lama 1 detik kemudian (Tugas 3).
- Sentuhan dibatalkan sistem atau HP diputar tegak di tengah gerak: analog kembali nol (Tugas 5).
- HP tersambung ulang dengan kunci yang sama: mendapat robot yang sama, tidak ada robot hantu (Tugas 3).
- Pesan rusak (`NaN`, teks bukan JSON, sangat panjang, `no` mundur): diabaikan, ruang tetap berjalan (Tugas 3).
- TV dimuat ulang di tengah permainan: langsung mendapat daftar pemain dan posisi (Tugas 3).

---

### Tugas 1: Aturan gerak

**Files:**
- Create: `publik/perang-petasan/aturan.js`
- Modify: `tsconfig.json` (tambah `"allowJs": true`, supaya uji dan server boleh mengimpor modul ini)
- Test: `uji/petasan-gerak.test.ts`

**Interfaces (Produces):**
- `LEBAR = 15`, `TINGGI = 11`, `LAJU = 3.5`, `RADIUS = 0.35`, `DETAK = 20`
- Robot `{ x, z, hadap }`: satuan kotak, pusat kotak `(kx, kz)` di `(kx+0.5, kz+0.5)`, `hadap` radian `Math.atan2(x, z)`. Masukan `{ x, z }` antara -1 dan 1.
- `pagar(kx, kz): boolean`: di luar arena, atau `kx` dan `kz` keduanya ganjil kecuali `(7, 5)`.
- `muncul(i): Robot`: urut `(0,0)`, `(14,10)`, `(14,0)`, `(0,10)`, `(7,5)`.
- `bersihkan(m): {x, z}`: nilai tidak terhingga atau bukan angka menjadi 0; panjang paling besar 1.
- `gerak(r, m, dt): Robot`: tidak mengubah `r`.

- [ ] **Langkah 1: Tulis uji yang gagal** (`gerak` dipanggil berulang dengan `dt = 0.05`; `jalan(r, m, detik)` pembantunya di berkas uji)

```ts
test('lurus di lorong', () => { const r = jalan(muncul(0), { x: 1, z: 0 }, 1); assert.ok(Math.abs(r.x - 4) < 0.01); assert.equal(r.z, 0.5) })
test('tepi arena menahan', () => assert.ok(Math.abs(jalan(muncul(0), { x: -1, z: 0 }, 1).x - RADIUS) < 0.01))
test('pagar menahan', () => assert.ok(jalan({ x: 1.5, z: 0.5, hadap: 0 }, { x: 0, z: 1 }, 1).z <= 1 - RADIUS + 0.01))
test('dibantu masuk mulut lorong', () => { const r = jalan({ x: 0.8, z: 0.5, hadap: 0 }, { x: 0, z: 1 }, 1); assert.ok(r.z > 1.5); assert.ok(Math.abs(r.x - 0.5) < 0.2) })
test('miring tidak lebih cepat', () => { const m = bersihkan({ x: 1, z: 1 }); assert.ok(Math.abs(Math.hypot(m.x, m.z) - 1) < 1e-9) })
test('masukan rusak diam', () => assert.deepEqual(bersihkan({ x: NaN, z: Infinity }), { x: 0, z: 0 }))
test('dt besar tidak menembus pagar', () => assert.ok(gerak({ x: 1.5, z: 0.5, hadap: 0 }, { x: 0, z: 1 }, 2).z <= 1 - RADIUS + 0.01))
test('tengah bukan pagar', () => assert.equal(pagar(7, 5), false))
```

- [ ] **Langkah 2:** `npm run uji` gagal karena modul belum ada.
- [ ] **Langkah 3:** Tulis `aturan.js`. Tabrakan lingkaran lawan kotak, diselesaikan per sumbu; `dt` dipecah paling besar 0,05. Bantuan belok: bila terhalang pada satu sumbu dan kotak di depan pada lorong terdekat kosong, geser menuju tengah lorong dengan kecepatan `LAJU`.
- [ ] **Langkah 4:** `npm run uji` dan `npm run cek` lolos.
- [ ] **Langkah 5:** Commit `feat(petasan): aturan gerak di arena`.

### Tugas 2: Prediksi dan penghalusan

**Files:**
- Create: `publik/perang-petasan/sinkron.js`
- Test: `uji/petasan-sinkron.test.ts`

**Interfaces:**
- Consumes: `gerak` dari Tugas 1.
- Produces: `buatPrediksi(awal) -> { ubah(no, m), maju(dt) -> Robot, terima({x, z, hadap}, no, lama), robot(), koreksi() }`. `no` = nomor urut masukan; `lama` = detik yang sudah dijalankan server dengan masukan `no`; `koreksi()` = selisih posisi pada `terima` terakhir, dalam kotak.
- Produces: `buatJejak(tunda = 0.1) -> { tambah(w, r), di(w) -> Robot | null }`, `w` dalam detik jam server.

Cara mencocokkan: riwayat menyimpan lama tiap masukan. `terima` mulai dari posisi server, memutar ulang sisa masukan `no` (lama riwayat dikurangi `lama`) dan semua masukan sesudahnya. Selisih di bawah 0,05 kotak diabaikan, di atas 1 kotak langsung pindah, di antaranya didekati bertahap. Keadaan dengan `no` lebih lama daripada yang sudah diterima diabaikan.

- [ ] **Langkah 1: Tulis uji yang gagal**
  - `server sepakat walau terlambat`: server tiruan menerima masukan 6 detak terlambat; setelah 3 detik dengan tiga kali ganti arah, `koreksi() < 0.05`.
  - `server menolak`: `terima` posisi awal berulang dengan `no` terbaru dan `lama` sama dengan riwayat; `robot()` kembali ke posisi awal (selisih < 0,05).
  - `keadaan basi diabaikan`: `terima` dengan `no` lebih kecil tidak mengubah `robot()`.
  - `jejak di tengah`: `tambah(1, {x:1,...})`, `tambah(1.1, {x:2,...})`, `di(1.15).x` mendekati 1,5.
  - `jejak habis menahan posisi terakhir`: `di(5).x === 2`.
- [ ] **Langkah 2:** `npm run uji` gagal. **Langkah 3:** Tulis `sinkron.js`. **Langkah 4:** `npm run uji` lolos.
- [ ] **Langkah 5:** Commit `feat(petasan): prediksi dan penghalusan gerak`.

### Tugas 3: Ruang di server

**Files:**
- Create: `src/petasan/ruang.ts`
- Modify: `src/worker.ts`, `wrangler.jsonc`, `publik/sambungan.js`
- Test: `uji/petasan-server.mjs` (perlu `npm run dev` berjalan, gaya `uji/server.mjs`)

**Interfaces:**
- Consumes: `aturan.js` (Tugas 1).
- Produces: kelas `RuangPetasan` dengan `buat(kode): Promise<string | null>`, `ada()`, `fetch(req)`; binding `RUANG_PETASAN`.
- Alamat: `POST /api/petasan` memberi `{ kode, kunci }`; `/api/petasan/<kode>/ws?jenis=layar|hp&kunci=`; `/perang-petasan/gabung/<kode>` menyajikan `/perang-petasan/hp`.
- `sambung({ ..., api = 'ruang' })`, sama persis dengan perubahan di cabang `battle-balok`.
- HP ke server: `{t:'gabung', nama}`, `{t:'gerak', no, x, z}`.
- Server ke klien: `{t:'ruang', kode, orang:[{nama, ada}], aku}` (`aku` hanya untuk HP), `{t:'keadaan', w, R:[[x, z, hadap, no, lama]]}`, `{t:'tolak', sebab}`, `{t:'tutup', sebab}`.

Keputusan:
- `setInterval` 50 ms hanya selama ada HP tersambung, supaya ruang kosong bisa tertidur.
- Daftar `{kunci, nama}` dan kunci layar disimpan di `ctx.storage`; posisi hanya di memori.
- HP mengulang masukan tiap 500 ms selama tidak nol. Server menganggap nol bila 1 detik tidak ada `gerak`.
- Pesan lebih dari 200 huruf, bukan JSON, atau `no` tidak naik diabaikan. Nomor urut diulang dari nol saat HP tersambung ulang.
- Asal situs lain ditolak seperti ruang Ular Tangga.
- Migrasi: tambahkan `{ "tag": "petasan-1", "new_sqlite_classes": ["RuangPetasan"] }` di ujung daftar. Saat digabung dengan `battle-balok`, urutan tag mengikuti urutan pemasangan ke internet.

- [ ] **Langkah 1: Tulis uji yang gagal**, dengan `assert` untuk tiap nama:
  - `dua HP bergabung, yang digerakkan saja yang pindah`: setelah 1 detik `gerak x:1`, `R[0][0] > 3`, `R[1]` sama dengan `muncul(1)`.
  - `masukan yang berhenti dikirim dianggap nol`: kirim satu kali, lalu posisi pada detik 1,5 sama dengan detik 2.
  - `sambung ulang mendapat robot yang sama`: `aku` sama, `orang.length` tetap 2.
  - `pesan rusak diabaikan`: kirim `'bukan json'`, teks 5000 huruf, `x: NaN`, `no` mundur; keadaan tetap berdatangan dan posisi tetap angka.
  - `TV yang baru tersambung langsung mendapat ruang dan keadaan`.
  - `pemain keenam ditolak`: `tolak` berisi "penuh".
  - `asal lain ditolak`: status 403.
- [ ] **Langkah 2:** `node uji/petasan-server.mjs` gagal. **Langkah 3:** Tulis ruang, rute, dan konfigurasi.
- [ ] **Langkah 4:** `node uji/petasan-server.mjs`, `npm run cek`, dan `node uji/server.mjs` (Ular Tangga tetap lolos).
- [ ] **Langkah 5:** Commit `feat(petasan): ruang wasit dengan 20 detak per detik`.

### Tugas 4: Layar TV

**Files:**
- Create: `publik/perang-petasan/index.html`, `layar.js`, `gambar.js`, `gaya.css`

**Interfaces:**
- Consumes: pesan Tugas 3, `buatJejak`, `pagar`.
- Produces: `gambar.js`: `buatAdegan(canvas) -> { robot(i, r | null), kameraAtas(), kameraIkut(i), gambar(), ukur() }`. Robot: kotak bersudut sedikit tumpul (`RoundedBoxGeometry`) dengan penanda arah hadap, lima warna berbeda. Pagar: kubus bersudut tegas.

Isi layar: membuat ruang (kunci disimpan lewat `simpanan`), kode dan QR (`/vendor/qrcode.js`) menuju `/perang-petasan/gabung/<kode>`, daftar nama, arena tampak atas yang memenuhi layar 16:9. `?kode=` pada alamat memakai lagi ruang yang sama setelah dimuat ulang.

- [ ] **Langkah 1:** Tulis keempat berkas; three.js lewat import map ke `/ular-tangga/vendor/three.module.js`.
- [ ] **Langkah 2:** `npm run dev`, buka `http://localhost:8787/perang-petasan/`. Harapan: kode, QR, seluruh arena terlihat, konsol tanpa galat.
- [ ] **Langkah 3:** Muat ulang halaman; kode ruang tetap sama.
- [ ] **Langkah 4:** Commit `feat(petasan): layar TV tampak atas`.

### Tugas 5: Halaman HP

**Files:**
- Create: `publik/perang-petasan/hp.html`, `hp.js`, `analog.js`, `hp.css`
- Test: `uji/petasan-analog.test.ts`

**Interfaces:**
- Consumes: `buatPrediksi`, `buatJejak`, `buatAdegan`, `sambung({api:'petasan'})`.
- Produces: `arah(dx, dy, jari) -> {x, z}` (zona mati 0,15 dari jari-jari, dibatasi panjang 1) dan `pasangAnalog(el, ubah(x, z))`.

Isi halaman: isian nama, layar "Putar HP" saat tegak, kamera tinggi di belakang-atas robot dengan arah tetap (atas di HP = atas di TV), analog kiri untuk gerak, analog kanan yang hanya menampilkan panah arah (menguji dua jempol sekaligus), layar tidak padam (`tetapMenyala`). Dengan `?ukur`: baris kecil berisi ping (ms), rata-rata koreksi (kotak), dan FPS.

- [ ] **Langkah 1: Tulis uji `arah`:** `arah(5,0,60)` memberi nol; `arah(600,0,60)` memberi `{x:1,z:0}`; `arah(0,-60,60)` memberi `{x:0,z:-1}`.
- [ ] **Langkah 2:** `npm run uji` gagal. **Langkah 3:** Tulis berkas. `pointercancel`, `lostpointercapture`, `visibilitychange`, dan orientasi tegak semuanya mengirim masukan nol; analog memakai `touch-action: none`.
- [ ] **Langkah 4:** `npm run uji` lolos. Di peramban ukuran 812 x 375: bergabung, geser analog, robot bergerak di tab HP dan TV. Ukuran 375 x 812 menampilkan "Putar HP". Kirim `pointercancel` saat ditekan; robot berhenti.
- [ ] **Langkah 5:** Commit `feat(petasan): HP mendatar dengan analog dan prediksi`.

### Tugas 6: Uji di HP asli dan keputusan

**Files:**
- Modify: `docs/rancangan-perang-petasan.md` (bagian baru "Hasil uji jeda")

- [ ] **Langkah 1:** `npm run dev:hp`; pengguna membuka TV lewat `http://<IP laptop>:8788/perang-petasan/` dan bergabung dengan HP lewat QR, sebaiknya dua HP dan satu iPhone bila ada.
- [ ] **Langkah 2:** Bermain 2 menit dengan `?ukur`. Sasaran **(usulan)**: robot sendiri terasa langsung, rata-rata koreksi di bawah 0,1 kotak, HP paling sedikit 30 FPS, dan pengguna menilai jeda di TV bisa diterima.
- [ ] **Langkah 3:** Jaringan seluler, hanya dengan izin pengguna: `npx wrangler deploy --name mini-games-uji-petasan` (Worker terpisah, permainan yang sudah terpasang tidak tersentuh). Setelah selesai, hapus dengan izin pengguna.
- [ ] **Langkah 4:** Catat angka, perangkat, status daya laptop, dan keputusan lanjut atau ubah cara. Commit.

---

## Rencana berikutnya (ditulis setelah uji jeda lolos)

- **Rencana 2:** petasan, ledakan, HP, item, enam robot beserta skill, bot, lobi, arena gudang paket, akhir ronde.
- **Rencana 3:** arena sound horeg, car free day, dan pasar jajanan.
- **Rencana 4:** suara dan musik.
