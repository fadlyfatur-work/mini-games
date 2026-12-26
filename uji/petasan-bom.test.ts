import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { JEDA_RANTAI, RADIUS } from '../publik/perang-petasan/aturan.js'
// @ts-expect-error berkas peramban tanpa tipe
import { jalankanRobot, potretRonde } from '../publik/perang-petasan/ronde.js'
import { bom, di, jenis, lanjut, ronde, tumpuk } from './petasan-bantu.ts'

const ketuk = [{ petasan: { arah: null } }]

test('ketuk menaruh di kotak sendiri, sebanyak yang dibawa', () => {
  const S = ronde(); lanjut(S, 0.05, ketuk); lanjut(S, 0.05, ketuk)
  assert.equal(S.bom.length, 1); assert.deepEqual([S.bom[0].x, S.bom[0].z], [0.5, 0.5]); assert.equal(S.bom[0].jangkauan, 2)
})
test('meledak sesudah 3 detik dan melukai pemiliknya', () => {
  const S = ronde(); lanjut(S, 0.05, ketuk); assert.equal(jenis(lanjut(S, 2.9), 'ledakan').length, 0)
  const K = lanjut(S, 0.2); assert.equal(jenis(K, 'ledakan').length, 1); assert.equal(S.R[0].hp, 65); assert.equal(S.bom.length, 0)
})
test('kebal 2 detik sesudah kena', () => {
  const S = ronde(); bom(S, 0, 0, { pemilik: 1 }); lanjut(S, 0.1); assert.equal(S.R[0].hp, 65)
  lanjut(S, 1); bom(S, 0, 0, { pemilik: 1 }); lanjut(S, 0.1); assert.equal(S.R[0].hp, 65, 'masih kebal')
  lanjut(S, 1); bom(S, 0, 0, { pemilik: 1 }); lanjut(S, 0.1); assert.equal(S.R[0].hp, 30)
})
test('dua api pada detak yang sama mengenai sekali', () => {
  const S = ronde(); di(S, 1, 4, 0); bom(S, 2, 0); bom(S, 6, 0)
  const K = lanjut(S, 0.1); assert.equal(S.R[1].hp, 65); assert.equal(jenis(K, 'kena').filter(k => k.i === 1).length, 1)
})
test('tiga kali kena gugur, hp berhenti di 0', () => {
  const S = ronde(); S.R[0].hp = 30; bom(S, 0, 0, { pemilik: 1 }); const K = lanjut(S, 0.1)
  assert.equal(S.R[0].hp, 0); assert.equal(S.R[0].hidup, false); assert.equal(jenis(K, 'gugur').length, 1)
  bom(S, 0, 0); assert.equal(jenis(lanjut(S, 3), 'gugur').length, 0)
})
test('yang gugur tidak bisa menaruh petasan', () => { const S = ronde(); S.R[0].hidup = false; lanjut(S, 0.05, ketuk); assert.equal(S.bom.length, 0) })
test('lempar 3 kotak melewati tumpukan', () => {
  const S = ronde(); tumpuk(S, 1, 0); const K = lanjut(S, 0.05, [{ petasan: { arah: [1, 0] } }])
  assert.equal(S.bom[0].x, 3.5); assert.equal(jenis(K, 'lempar').length, 1)
})
test('tujuan terisi: jatuh di kotak kosong terdekat sebelumnya', () => {
  const S = ronde(); tumpuk(S, 3, 0); lanjut(S, 0.05, [{ petasan: { arah: [1, 0] } }]); assert.equal(S.bom[0].x, 2.5)
})
test('lempar ke luar arena jatuh di kotak sendiri; arah rusak diabaikan', () => {
  const S = ronde(); lanjut(S, 0.05, [{ petasan: { arah: [-1, 0] } }]); assert.equal(S.bom[0].x, 0.5)
  const T = ronde(); lanjut(T, 0.05, [{ petasan: { arah: [5, 9] } }]); assert.equal(T.bom.length, 0)
})
test('bisa keluar dari petasan sendiri, lalu tidak bisa masuk lagi', () => {
  const S = ronde(); lanjut(S, 0.05, ketuk)
  for (let k = 0; k < 12; k++) jalankanRobot(S, 0, { x: 1, z: 0 }, 0.05)
  assert.ok(S.R[0].x > 1 + RADIUS, `x=${S.R[0].x}`)
  for (let k = 0; k < 12; k++) jalankanRobot(S, 0, { x: -1, z: 0 }, 0.05)
  assert.ok(S.R[0].x >= 1 + RADIUS - 0.01, `x=${S.R[0].x}`)
})
test('ledakan berantai menghancurkan tiap tumpukan sekali dan petasan lain ikut', () => {
  const S = ronde(); tumpuk(S, 1, 0); bom(S, 0, 0); bom(S, 2, 0, { sisa: 3 })
  di(S, 0, 8, 0); const K = lanjut(S, 0.1), L = jenis(K, 'ledakan')
  assert.equal(L.length, 1, 'tumpukan menahan api, petasan di baliknya belum ikut')
  const T = ronde(); di(T, 0, 8, 0); bom(T, 0, 0); bom(T, 2, 0, { sisa: 3 }); tumpuk(T, 3, 0)
  const M = jenis(lanjut(T, 0.1), 'ledakan'); assert.deepEqual(M.map((l: any) => l.tunda), [0, JEDA_RANTAI]); assert.equal(T.bom.length, 0); assert.equal(T.tumpuk[3], 0)
  assert.equal(S.tumpuk[1], 0)
})
test('kena dihitung hanya untuk lawan', () => {
  const S = ronde(); di(S, 1, 2, 0); bom(S, 1, 0); lanjut(S, 0.1); assert.equal(S.R[0].kena, 1); assert.equal(S.R[1].kena, 0)
})
test('potret tidak membocorkan isi tumpukan dan jadwal lewat', () => {
  const S = ronde(); S.isi = { '1,0': 'armor' }; const P = potretRonde(S)
  assert.equal(P.isi, undefined); assert.equal(P.lewat, undefined); assert.equal(P.R.length, 2)
})
