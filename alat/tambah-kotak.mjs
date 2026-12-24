// Menambah Kartu Misteri di papan gelut tanpa mengubah ular, tangga, landmark, dan kotak yang sudah ada.
// node alat/tambah-kotak.mjs [jumlah akhir per papan]. Sesudahnya bentuk papan dibuat ulang: node alat/panggang.mjs gelut-1 gelut-2 gelut-3 gelut-4
import { readFileSync, writeFileSync } from 'node:fs'
const JUMLAH = +(process.argv[2] ?? 26), K = 15, N = 150, PER_BARIS = 4, R_KOTAK = 0.3, CELAH = 0.05   // ukuran setengah lebar sama dengan penyusun papan
const pusat = n => { const r = Math.floor((n - 1) / K), c = (n - 1) % K; return [(r % 2 ? K - 1 - c : c) + 0.5, r + 0.5] }, baris = n => Math.floor((n - 1) / K)
for (const no of [1, 2, 3, 4]) {
  const berkas = new URL(`../publik/ular-tangga/data/papan/gelut-${no}.json`, import.meta.url), d = JSON.parse(readFileSync(berkas)), ada = d.kotak_tanya.map(k => k.petak)
  const dipakai = new Set([1, ...ada, ...d.ular.flatMap(u => [u.kepala, u.ekor]), ...d.tangga.flatMap(t => [t.bawah, t.atas]), ...d.ikon.map(i => i.petak)])
  const jalur = [...d.ular.flatMap(u => u.titik_xyh_r.map(([x, y], i) => [x, y, i < 4 ? 0.17 : 0.085])), ...d.tangga.flatMap(({ dari: a, ke: b }) => Array.from({ length: 61 }, (_, i) => [a[0] + (b[0] - a[0]) * i / 60, a[1] + (b[1] - a[1]) * i / 60, 0.18]))]
  const calon = Array.from({ length: N - 12 }, (_, i) => i + 2).filter(n => !dipakai.has(n) && jalur.every(([x, y, r]) => Math.hypot(pusat(n)[0] - x, pusat(n)[1] - y) >= r + R_KOTAK + CELAH))
  while (ada.length < JUMLAH) {   // selalu mengisi bagian yang paling kosong
    const nilai = n => { const u = [...ada, 0, N - 9].map(k => Math.abs(k - n)).sort((a, b) => a - b); return u[0] * 3 + u[1] }
    const n = calon.filter(n => !ada.includes(n) && ada.filter(k => baris(k) === baris(n)).length < PER_BARIS).sort((a, b) => nilai(b) - nilai(a) || a - b)[0]
    if (!n) { console.log(`papan ${no}: hanya muat ${ada.length}`); break } ada.push(n)
  }
  ada.sort((a, b) => a - b); d.kotak_tanya = ada.map(petak => ({ petak, pusat: pusat(petak), sisi_maks: 0.42 })); if (!process.argv.includes('--coba')) writeFileSync(berkas, JSON.stringify(d))
  console.log(`papan ${no}: ${ada.length} kotak, ${calon.length} petak kosong tersedia, jarak terdekat ${Math.min(...ada.slice(1).map((n, i) => n - ada[i]))}, terjauh ${Math.max(...ada.slice(1).map((n, i) => n - ada[i]))}: ${ada.join(' ')}`)
}
