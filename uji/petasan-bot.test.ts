import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { pikir } from '../publik/perang-petasan/bot.js'
// @ts-expect-error berkas peramban tanpa tipe
import { buatRonde, jalankanRobot, langkahDunia, potretRonde } from '../publik/perang-petasan/ronde.js'
import { bom, di, jenis, ronde, tumpuk } from './petasan-bantu.ts'

const TELITI = () => 0.999, CEROBOH = () => 0   // acak besar: teliti tetapi lambat menyadari; acak nol: nekat tetapi sigap
const ROBOT = ['paket', 'horeg', 'pelari', 'streamer', 'pendaki', 'mancing']
/** Satu detak dengan bot pada kursi `siapa`; kursi lain diam. */
function detak(S: any, ingat: any[], siapa: number[]) {
  const P = potretRonde(S), M = S.R.map((_: unknown, i: number) => (siapa.includes(i) ? pikir(P, i, ingat[i]) : { x: 0, z: 0 })), K: any[] = []
  M.forEach((m: any, i: number) => jalankanRobot(S, i, m, 0.05, K))
  K.push(...langkahDunia(S, M, 0.05))
  return K
}
function main(S: any, detik: number, siapa = S.R.map((_: unknown, i: number) => i), acak?: () => number) {
  const ingat = S.R.map(() => (acak ? { acak } : {})), K: any[] = []
  for (let k = 0, n = Math.round(detik / 0.05); k < n && !S.selesai; k++) K.push(...detak(S, ingat, siapa))
  return K
}

test('keluar dari garis ledakan sebelum sumbu habis', () => {
  const S = ronde(); bom(S, 0, 0, { sisa: 3, pemilik: 1 }); const K = main(S, 4, [0])
  assert.equal(jenis(K, 'ledakan').length, 1); assert.equal(S.R[0].hp, 100)
})
test('tidak menaruh petasan bila tidak punya jalan kabur', () => {
  const S = ronde(); tumpuk(S, 1, 0); tumpuk(S, 0, 1); const K = main(S, 6, [0], TELITI)
  assert.equal(jenis(K, 'taruh').length + jenis(K, 'lempar').length, 0); assert.equal(S.R[0].hp, 100)
})
test('bot yang ceroboh menaruh petasan tanpa jalan kabur, lalu terjebak apinya sendiri', () => {
  const S = ronde(); tumpuk(S, 1, 0); tumpuk(S, 0, 1); const K = main(S, 6, [0], CEROBOH)
  assert.ok(jenis(K, 'taruh').length >= 1); assert.ok(S.R[0].hp < 100, `${S.R[0].hp}`)
})
test('petasan lawan baru disadari sesudah waktu reaksi: yang lambat masih diam, yang sigap sudah menghindar', () => {
  const lihat = (acak: () => number, t: number) => {
    const S = ronde(); S.R[1].hidup = false; bom(S, 2, 0, { sisa: 3, pemilik: 1 }); const ingat = { acak }
    pikir(potretRonde(S), 0, ingat); S.t = t; const m = pikir(potretRonde(S), 0, ingat); return Math.hypot(m.x, m.z)
  }
  assert.equal(lihat(TELITI, 1.2), 0); assert.ok(lihat(TELITI, 2.1) > 0)
  assert.equal(lihat(CEROBOH, 0.6), 0, 'secepat-cepatnya pun tidak langsung sadar'); assert.ok(lihat(CEROBOH, 1) > 0)
})
test('bot berjalan lebih pelan daripada pemain', () => {
  const S = ronde(); tumpuk(S, 6, 0); S.item.push([4, 4, 'sepatu']); let terbesar = 0
  for (let n = 0, ingat = {}; n < 100; n++) { const m = pikir(potretRonde(S), 0, ingat); terbesar = Math.max(terbesar, Math.hypot(m.x, m.z)); jalankanRobot(S, 0, m, 0.05, []) }
  assert.ok(terbesar > 0.6 && terbesar <= 0.801, `${terbesar}`)
})
test('bot kadang bengong sebentar walau ada yang bisa dikerjakan', () => {
  const diamnya = (acak: () => number) => {
    const S = ronde(); di(S, 1, 10, 6); const ingat = { acak }; let diam = 0
    for (let n = 0; n < 40; n++) { S.t = n * 0.05; const m = pikir(potretRonde(S), 0, ingat); if (!m.x && !m.z && !m.petasan) diam++ }
    return diam
  }
  assert.equal(diamnya(TELITI), 0); assert.ok(diamnya(() => 0.1) >= 10, `${diamnya(() => 0.1)}`)
})
test('kira-kira 4 dari 10 petasan ditaruh bot tanpa memeriksa jalan kabur', () => {
  let nekat = 0
  for (let n = 0; n < 1000; n++) { const ingat: any = { acak: () => (n + 0.5) / 1000 }; pikir(potretRonde(ronde()), 0, ingat); if (ingat.nekat) nekat++ }
  assert.ok(nekat >= 350 && nekat <= 450, `${nekat}`)
})
test('membongkar tumpukan tanpa melukai diri sendiri di awal', () => {
  const S = buatRonde({ robot: ['paket', 'horeg'] }), awal = S.tumpuk.filter(Boolean).length
  main(S, 20)
  assert.ok(S.tumpuk.filter(Boolean).length <= awal - 8, `${awal} -> ${S.tumpuk.filter(Boolean).length}`)
})
test('mengambil item di sebelahnya', () => {
  const S = ronde(); S.item.push([1, 0, 'sepatu']); main(S, 1, [0]); assert.equal(S.R[0].sepatu, 1); assert.equal(S.item.length, 0)
})
test('yang sudah gugur melempar kulit pisang', () => {
  const S = ronde(['paket', 'horeg', 'pelari']); Object.assign(S.R[0], { hidup: false, x: -0.5, z: 5.5 }); di(S, 1, 2, 5)
  assert.ok(jenis(main(S, 2, [0]), 'pisang').length >= 1)
})
test('tiap skill pernah dipakai bot', () => {
  const dipakai = new Set<string>()
  for (let b = 0; b < 30 && dipakai.size < 6; b++) {
    const S = buatRonde({ robot: [0, 1, 2, 3].map(k => ROBOT[(b + k) % 6]), biji: b })
    for (const k of jenis(main(S, 180), 'skill')) dipakai.add(k.nama)
  }
  assert.deepEqual([...dipakai].sort(), ['gelombang', 'kebal', 'klon', 'pancing', 'pulih', 'tameng'])
})
test('1000 ronde bot lawan bot di keempat arena selesai tanpa galat', () => {
  for (let b = 0; b < 1000; b++) {
    const n = 2 + (b % 4), S = buatRonde({ arena: ['gudang', 'horeg', 'cfd', 'jajanan'][b % 4], robot: Array.from({ length: n }, (_, k) => ROBOT[(b + k) % 6]), biji: b, durasi: 30 })
    main(S, 31)
    assert.ok(S.selesai, `ronde ${b} tidak selesai`); assert.ok(S.t <= 30 + 1e-6, `ronde ${b}: ${S.t}`)
    for (const R of S.R) assert.ok(R.hp >= 0 && R.hp <= 100 && Number.isFinite(R.x) && Number.isFinite(R.z), `ronde ${b}`)
  }
})
