# Rancangan halaman admin

Disetujui 2026-12-28. Alamat: `/admin` di server game yang sama.

## Tujuan

Pemilik bisa melihat apakah batas gratis Cloudflare masih cukup, siapa yang sedang bermain, riwayat permainan, dan seberapa ramai gamenya.

## Keputusan pengguna

- Halaman berada di server game, bukan di portal Vercel.
- Angka server memakai data yang tersedia dari Cloudflare, bukan alat ukur buatan sendiri.
- Ada satu alamat kesehatan: `GET /api/health`.
- Ruang tidak diberi tulisan bahwa admin sedang menonton.
- Nama pemain di riwayat disimpan selamanya.

## Pilihan yang dipertimbangkan

1. **Di server game (dipilih):** data ruang langsung tersedia, tanpa layanan tambahan.
2. Di portal Vercel: login bisa menyatu, tetapi data harus dikirim antarserver.
3. Dasbor Cloudflare saja: tidak tahu ruang, pemain, atau juara.

## Bagian

| Bagian | Berkas |
|---|---|
| Pencatat ruang, riwayat, dan pengunjung (satu Durable Object `Pusat`) | `src/admin/pusat.ts` |
| Bentuk laporan ruang dan pengirimnya | `src/admin/potret.ts` |
| Login dan alamat `/api/admin/*` | `src/admin/admin.ts` |
| Data pemakaian dari Cloudflare (GraphQL Analytics) | `src/admin/cloudflare.ts` |
| Halaman | `publik/admin/` |

Setiap ruang mengirim laporan ke `Pusat` hanya bila isinya berubah. Laporan yang gagal tidak boleh mengganggu permainan. Kunci pemain dan isi kartu tidak pernah ikut.

## Aturan

- **Tonton:** soket berjenis `admin` hanya lewat `/api/admin/ws/<game>/<kode>` yang memeriksa login. Soket itu menerima yang diterima layar utama, tidak bisa mengirim perintah, tidak ditunggu permainan, dan tidak menahan ruang tetap hidup.
- **Ganti game dari lobi:** ruang yang ditinggal pindah tidak lagi tampil di daftar, dan admin yang menonton ikut pindah. Admin tidak dihitung saat memeriksa apakah kode sedang dipakai.
- **Pengunjung:** satu perangkat dihitung sekali per hari. Penandanya hanya tanggal di peramban pengunjung; server hanya menambah angka dan tidak menyimpan alamat IP.
- **Login:** satu kata sandi (`ADMIN_SANDI`, paling sedikit 16 karakter). Lima kali salah mengunci alamat itu 15 menit. Tanpa kata sandi terpasang, admin tertutup. Di luar jaringan lokal hanya lewat HTTPS.
- **Hari** dihitung menurut WIB. Batas harian Cloudflare direset pukul 07.00 WIB (00.00 UTC).
- **Ruang basi:** ruang ketiga game dihapus 1 jam setelah koneksi terakhir putus.

## Yang dipasang pemilik

| Rahasia | Isi |
|---|---|
| `ADMIN_SANDI` | Kata sandi halaman admin |
| `CF_AKUN` | ID akun Cloudflare |
| `CF_TOKEN` | Token API dengan izin **Account Analytics: Read** saja |
