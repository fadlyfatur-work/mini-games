// Ribuan ronde bot lawan bot untuk melihat apakah enam robot seimbang. Angka skill tidak diubah tanpa persetujuan.
// Pakai: node alat/seimbang.mjs [jumlahRonde] [pemainPerRonde]
import { pengacak } from '../publik/perang-petasan/acak.js'
import { pikir } from '../publik/perang-petasan/bot.js'
import { buatRonde, jalankanRobot, langkahDunia, potretRonde } from '../publik/perang-petasan/ronde.js'

const ROBOT = ['paket', 'horeg', 'pelari', 'streamer', 'pendaki', 'mancing']
const N = Number(process.argv[2]) || 2000, n = Number(process.argv[3]) || 4
const main = {}, menang = {}
for (const r of ROBOT) main[r] = menang[r] = 0
let detik = 0, habisWaktu = 0

for (let b = 0; b < N; b++) {
  const a = pengacak(b * 7919 + 1), urut = [...ROBOT]
  for (let k = urut.length - 1; k > 0; k--) { const j = Math.floor(a() * (k + 1)); [urut[k], urut[j]] = [urut[j], urut[k]] }
  const S = buatRonde({ robot: urut.slice(0, n), biji: b }), ingatan = S.R.map(() => ({}))
  while (!S.selesai) {
    const P = potretRonde(S), M = S.R.map((_, i) => pikir(P, i, ingatan[i]))
    M.forEach((m, i) => jalankanRobot(S, i, m, 0.05))
    langkahDunia(S, M, 0.05)
  }
  detik += S.t; if (S.t >= S.durasi - 0.06) habisWaktu++
  const juara = S.selesai.urutan.filter(u => u.peringkat === 1)
  for (const R of S.R) main[R.robot]++
  for (const u of juara) menang[S.R[u.i].robot] += 1 / juara.length
}

const rata = 100 / n
console.log(`${N} ronde, ${n} peserta, rata-rata menang ${rata.toFixed(1)}%. Lama rata-rata ${(detik / N).toFixed(0)} detik, habis waktu ${(100 * habisWaktu / N).toFixed(0)}%.`)
for (const r of ROBOT) {
  const p = (100 * menang[r]) / main[r], beda = p - rata
  console.log(`${r.padEnd(9)} ${p.toFixed(1).padStart(5)}%  ${(beda >= 0 ? '+' : '') + beda.toFixed(1)}${Math.abs(beda) > 5 ? '  <- di luar 5 poin' : ''}`)
}
