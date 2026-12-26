import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { bahayaSempit, lingkarTutup } from '../publik/perang-petasan/akhir.js'
// @ts-expect-error berkas peramban tanpa tipe
import { buatRonde, potretRonde } from '../publik/perang-petasan/ronde.js'
import { di, jenis, lanjut, ronde } from './petasan-bantu.ts'

const banyak = (S: any) => S.tumpuk.filter(Boolean).length
/** Ronde tanpa tumpukan: semua bekas tumpukan boleh tumbuh lagi. Robot diam di sudut. */
const kosong = (o: Record<string, unknown> = {}): any => ronde(['paket', 'horeg'], o)

test('tidak ada yang tumbuh sebelum detik 20', () => { const S = kosong(); lanjut(S, 19.9); assert.equal(banyak(S) + S.tunas.length, 0) })
test('satu box tiap 8 detik, didahului tanda 2 detik', () => {
  const S = kosong(); lanjut(S, 20.1); assert.equal(S.tunas.length, 1); assert.equal(banyak(S), 0)
  const K = lanjut(S, 2); assert.equal(banyak(S), 1); assert.equal(S.tunas.length, 0); assert.equal(jenis(K, 'tumbuh').length, 1)
  lanjut(S, 8); assert.equal(banyak(S), 2)
})
test('hanya tumbuh di kotak yang tadinya bertumpuk, dan tidak dekat robot', () => {
  const S = kosong(); lanjut(S, 110)
  assert.ok(banyak(S) >= 8, `${banyak(S)}`)
  S.tumpuk.forEach((ada: number, n: number) => { if (!ada) return; assert.equal(S.asal[n], 1); for (const R of S.R) assert.ok(Math.abs(n % 15 - Math.floor(R.x)) + Math.abs(Math.floor(n / 15) - Math.floor(R.z)) > 1) })
})
test('batal bila robot sudah berdiri di tempat tandanya', () => {
  const S = kosong(); lanjut(S, 20.1); const { kx, kz } = S.tunas[0]; di(S, 0, kx, kz); lanjut(S, 2.1); assert.equal(banyak(S), 0); assert.equal(S.tunas.length, 0)
})
test('sekitar tujuh dari sepuluh box baru berisi item', () => {
  let ada = 0, semua = 0
  for (let biji = 0; biji < 60; biji++) { const S = kosong({ biji }); lanjut(S, 62); S.tumpuk.forEach((v: number, n: number) => { if (v) { semua++; if (S.isi[`${n % 15},${Math.floor(n / 15)}`]) ada++ } }) }
  assert.ok(semua > 200, `${semua}`); assert.ok(ada / semua > 0.6 && ada / semua < 0.8, `${ada}/${semua}`)
})
test('tidak tumbuh di lingkar yang sudah atau segera tertutup', () => {
  const S = kosong(); S.t = 121; lanjut(S, 1.5)
  const bahaya = new Set(bahayaSempit(S).map(([x, z]: number[]) => z * 15 + x))
  for (const t of S.tunas) assert.ok(!bahaya.has(t.kz * 15 + t.kx))
  S.sempit = 4; S.t = 170; lanjut(S, 5); for (const t of S.tunas) assert.equal(lingkarTutup(t.kx, t.kz), 0)
})
test('biji tumpukan dan isinya tidak ikut dikirim ke HP', () => {
  const P = potretRonde(buatRonde({ robot: ['paket', 'horeg'] })); assert.equal(P.asal, undefined); assert.equal(P.acak, undefined); assert.equal(P.isi, undefined); assert.deepEqual(P.tunas, [])
})
