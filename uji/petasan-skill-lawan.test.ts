import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { jalankanRobot, laju } from '../publik/perang-petasan/ronde.js'
// @ts-expect-error berkas peramban tanpa tipe
import { petakGelombang } from '../publik/perang-petasan/skill.js'
import { bom, di, jenis, lanjut, ronde, tumpuk } from './petasan-bantu.ts'

const tekan = [{ skill: true }], KANAN = Math.PI / 2
const siap = (robot: string) => { const S = ronde([robot, 'paket']); S.R[0].jeda = 0; S.R[0].hadap = KANAN; return S }
const petak = (L: number[][]) => L.map(p => p.join()).sort()

test('gelombang: lebar 1 lalu 3, sejauh 3 kotak, terhalang pagar', () => {
  const S = siap('horeg'); di(S, 0, 2, 2, 0)
  assert.deepEqual(petak(petakGelombang(S, 0)), ['1,4', '1,5', '2,3', '2,4', '2,5', '3,4'])
  di(S, 0, 0, 1, KANAN); assert.deepEqual(petakGelombang(S, 0), [])
})
test('gelombang: aba-aba 0,5 detik lalu melambatkan lawan 40% selama 1,5 detik, bukan diri sendiri', () => {
  const S = siap('horeg'); di(S, 0, 2, 2, 0); di(S, 1, 3, 4); lanjut(S, 0.05, tekan)
  lanjut(S, 0.4); assert.equal(S.R[1].lambat, 0)
  const K = lanjut(S, 0.15); assert.ok(S.R[1].lambat > 1.3); assert.ok(Math.abs(laju(S, 1) - 3.5 * 0.6) < 1e-9); assert.equal(S.R[0].lambat, 0); assert.equal(jenis(K, 'lambat')[0].i, 1)
  lanjut(S, 1.6); assert.equal(S.R[1].lambat, 0)
  const T = siap('horeg'); di(T, 0, 2, 2, 0); di(T, 1, 3, 3); lanjut(T, 0.05, tekan); lanjut(T, 0.6); assert.equal(T.R[1].lambat, 0, 'di samping kotak pertama tidak kena')
})
test('pancing: aba-aba 0,4 detik, lawan sampai 3 kotak ditarik ke depan pemancing', () => {
  const S = siap('mancing'); di(S, 1, 3, 0); lanjut(S, 0.05, tekan); lanjut(S, 0.3); assert.equal(S.R[1].x, 3.5)
  const K = lanjut(S, 0.15); assert.deepEqual([S.R[1].x, S.R[1].z], [1.5, 0.5]); assert.ok(S.R[1].kunci > 0.6); assert.equal(jenis(K, 'tarik')[0].i, 1); assert.equal(laju(S, 1), 0)
  const T = siap('mancing'); di(T, 1, 4, 0); lanjut(T, 0.05, tekan); lanjut(T, 0.5); assert.equal(T.R[1].x, 4.5)
})
test('pancing terhalang pagar, tumpukan, dan tameng; meleset tetap memakai jeda', () => {
  for (const halang of [(S: any) => tumpuk(S, 2, 0), (S: any) => S.tameng.push({ kx: 2, kz: 0, pemilik: 1, sisa: 4 }), (S: any) => { di(S, 0, 0, 1); di(S, 1, 2, 1) }]) {
    const S = siap('mancing'); di(S, 1, 3, 0); halang(S); const x = S.R[1].x; lanjut(S, 0.05, tekan); lanjut(S, 0.5)
    assert.equal(S.R[1].x, x); assert.ok(S.R[0].jeda > 14)
  }
})
test('pancing tetap menarik Pelari yang sedang kebal', () => {
  const S = siap('mancing'); S.R[1].lari = 2; di(S, 1, 3, 0); lanjut(S, 0.05, tekan); lanjut(S, 0.5); assert.equal(S.R[1].x, 1.5)
})
test('klon berlari sampai 4 detik lalu diam; skill kedua bertukar tempat dan klon hilang', () => {
  const S = siap('streamer'); lanjut(S, 0.05, tekan); assert.equal(S.klon.length, 1)
  lanjut(S, 2); assert.ok(Math.abs(S.klon[0].x - 7.5) < 0.4, `${S.klon[0].x}`); lanjut(S, 3); const x = S.klon[0].x; lanjut(S, 1); assert.equal(S.klon[0].x, x)
  const K = lanjut(S, 0.05, tekan); assert.equal(S.R[0].x, x); assert.equal(S.klon.length, 0); assert.equal(jenis(K, 'tukar').length, 1)
})
test('klon berhenti di depan tumpukan', () => {
  const S = siap('streamer'); tumpuk(S, 5, 0); lanjut(S, 0.05, tekan); lanjut(S, 3); assert.ok(S.klon[0].x <= 5 - 0.34 && S.klon[0].x > 4, `${S.klon[0].x}`)
})
test('klon pecah kena ledakan; skill kedua sesudahnya tidak berbuat apa-apa', () => {
  const S = siap('streamer'); tumpuk(S, 5, 0); lanjut(S, 0.05, tekan); lanjut(S, 3); bom(S, 3, 0, { pemilik: 1 }); di(S, 0, 10, 0)
  const K = lanjut(S, 0.1); assert.equal(S.klon.length, 0); assert.equal(jenis(K, 'klonpecah').length, 1)
  lanjut(S, 0.05, tekan); assert.equal(S.R[0].x, 10.5)
})
test('klon hilang bila pemiliknya gugur', () => {
  const S = siap('streamer'); lanjut(S, 0.05, tekan); S.R[0].hidup = false; lanjut(S, 0.05); assert.equal(S.klon.length, 0)
})
test('bertukar tempat ke kotak berpetasan: tetap bisa keluar', () => {
  const S = siap('streamer'); tumpuk(S, 5, 0); lanjut(S, 0.05, tekan); lanjut(S, 3); bom(S, 4, 0, { sisa: 9, pemilik: 1 })
  lanjut(S, 0.05, tekan); for (let k = 0; k < 12; k++) jalankanRobot(S, 0, { x: -1, z: 0 }, 0.05); assert.ok(S.R[0].x < 4, `${S.R[0].x}`)
})
