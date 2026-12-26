import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { arah4, JEDA } from '../publik/perang-petasan/skill.js'
// @ts-expect-error berkas peramban tanpa tipe
import { jalankanRobot } from '../publik/perang-petasan/ronde.js'
import { bom, di, jenis, lanjut, ronde, tumpuk } from './petasan-bantu.ts'

const tekan = [{ skill: true }]
const siap = (robot: string, o = {}) => { const S = ronde([robot, 'horeg'], o); S.R[0].jeda = 0; return S }
const jalan = (S: any, x: number, z: number, n: number) => { const K: any[] = []; for (let k = 0; k < n; k++) jalankanRobot(S, 0, { x, z }, 0.05, K); return K }
const KANAN = Math.PI / 2

test('arah dibulatkan ke empat arah lorong', () => {
  assert.deepEqual(arah4(0), [0, 1]); assert.deepEqual(arah4(KANAN + 0.3), [1, 0]); assert.deepEqual(arah4(Math.PI), [0, -1]); assert.deepEqual(arah4(-KANAN), [-1, 0])
})
test('di awal ronde skill belum siap, sesudah dipakai jedanya penuh lagi', () => {
  const S = ronde(['paket', 'horeg']); assert.equal(S.R[0].jeda, JEDA.tameng)
  lanjut(S, 0.05, tekan); assert.equal(S.tameng.length, 0)
  lanjut(S, JEDA.tameng); const K = lanjut(S, 0.05, tekan); assert.equal(S.tameng.length, 1); assert.equal(S.R[0].jeda, 12); assert.equal(jenis(K, 'skill')[0].nama, 'tameng')
})
test('jeda tiap skill sesuai rancangan', () => assert.deepEqual(JEDA, { tameng: 12, gelombang: 14, kebal: 24, klon: 14, pulih: 20, pancing: 15 }))
test('tameng di kotak depan, hilang sesudah 4 detik, hanya satu', () => {
  const S = siap('paket'); lanjut(S, 0.05, tekan); assert.deepEqual([S.tameng[0].kx, S.tameng[0].kz], [0, 1])
  S.R[0].jeda = 0; S.R[0].hadap = KANAN; lanjut(S, 0.05, tekan); assert.equal(S.tameng.length, 1); assert.deepEqual([S.tameng[0].kx, S.tameng[0].kz], [1, 0])
  lanjut(S, 4); assert.equal(S.tameng.length, 0)
})
test('tameng menahan api lalu hancur, dan menahan gerak', () => {
  const S = siap('paket'); S.R[0].hadap = KANAN; di(S, 0, 1, 0); lanjut(S, 0.05, tekan); jalan(S, 1, 0, 10); assert.ok(S.R[0].x <= 2 - 0.34)
  bom(S, 4, 0, { jangkauan: 4, pemilik: 1 }); lanjut(S, 0.1); assert.equal(S.R[0].hp, 100); assert.equal(S.tameng.length, 0)
})
test('tameng ke kotak terisi tidak memakai jeda', () => {
  const S = siap('paket'); tumpuk(S, 0, 1); lanjut(S, 0.05, tekan); assert.equal(S.tameng.length, 0); assert.equal(S.R[0].jeda, 0)
  const T = siap('paket'); di(T, 1, 0, 1); lanjut(T, 0.05, tekan); assert.equal(T.tameng.length, 0)
})
test('lari kebal 2,5 detik: 60% lebih cepat, tidak terluka, tidak bisa menaruh', () => {
  const S = siap('pelari'); lanjut(S, 0.05, tekan); assert.ok(Math.abs(S.R[0].lari - 2.5) < 1e-9)
  S.R[0].hadap = KANAN; jalan(S, 1, 0, 20); assert.ok(Math.abs(S.R[0].x - (0.5 + 3.5 * 1.6)) < 0.05, `${S.R[0].x}`)
  bom(S, 6, 0, { pemilik: 1 }); lanjut(S, 0.1, [{ petasan: { arah: null } }]); assert.equal(S.R[0].hp, 100); assert.equal(S.bom.length, 0)
  lanjut(S, 2.5); assert.equal(S.R[0].lari, 0)
})
test('kebal menembus petasan; habis di dalamnya tetap bisa keluar', () => {
  const S = siap('pelari'); lanjut(S, 0.05, tekan); bom(S, 1, 0, { sisa: 9, pemilik: 1 }); jalan(S, 1, 0, 4); assert.ok(S.R[0].x > 1 && S.R[0].x < 2, `${S.R[0].x}`)
  lanjut(S, 2.6); jalan(S, 1, 0, 20); assert.ok(S.R[0].x > 2.3, `${S.R[0].x}`)
})
test('healing: diam 2 detik lalu +25, paling banyak 100', () => {
  const S = siap('pendaki'); S.R[0].hp = 30; lanjut(S, 0.05, tekan); jalan(S, 0, 0, 5); lanjut(S, 1.9); assert.equal(S.R[0].hp, 30)
  const K = lanjut(S, 0.15); assert.equal(S.R[0].hp, 55); assert.equal(jenis(K, 'pulih').length, 1)
  S.R[0].jeda = 0; S.R[0].hp = 90; lanjut(S, 0.05, tekan); lanjut(S, 2.1); assert.equal(S.R[0].hp, 100)
})
test('healing batal bila bergerak atau kena, jeda tetap berjalan', () => {
  const S = siap('pendaki'); S.R[0].hp = 30; lanjut(S, 0.05, tekan)
  const K = jalan(S, 1, 0, 1); assert.equal(jenis(K, 'batal').length, 1); lanjut(S, 2.5); assert.equal(S.R[0].hp, 30); assert.ok(S.R[0].jeda > 17 && S.R[0].jeda < 18)
  const T = siap('pendaki'); T.R[0].hp = 80; lanjut(T, 0.05, tekan); bom(T, 0, 0, { pemilik: 1 }); assert.equal(jenis(lanjut(T, 0.1), 'batal').length, 1); lanjut(T, 2.5); assert.equal(T.R[0].hp, 45)
})
