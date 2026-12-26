import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { bagiIsi } from '../publik/perang-petasan/bekal.js'
// @ts-expect-error berkas peramban tanpa tipe
import { jalankanRobot, laju, susunTumpukan } from '../publik/perang-petasan/ronde.js'
import { bom, di, jenis, lanjut, ronde, tumpuk } from './petasan-bantu.ts'

const dorong = (S: any, i: number, x: number, z: number, n = 12) => { const K: any[] = []; for (let k = 0; k < n; k++) jalankanRobot(S, i, { x, z }, 0.05, K); return K }

test('sekitar 35% tumpukan berisi item, hp makin besar makin jarang', () => {
  const n: Record<string, number> = {}; let item = 0, semua = 0
  for (let b = 0; b < 500; b++) { const T = susunTumpukan('gudang', b), I = bagiIsi(T, b); semua += T.filter(Boolean).length; for (const [k, v] of Object.entries(I)) { const [x, z] = k.split(',').map(Number); assert.equal(T[z * 15 + x], 1); n[v as string] = (n[v as string] ?? 0) + 1; item++ } }
  assert.ok(item / semua > 0.33 && item / semua < 0.37, `${item / semua}`); assert.ok(n.hp5 > n.hp10 && n.hp10 > n.hp15)
  assert.deepEqual(Object.keys(n).sort(), ['armor', 'hp10', 'hp15', 'hp5', 'ledakan', 'petasan', 'sepatu', 'tendang'])
})
test('item muncul sesudah tumpukannya hancur dan tidak hancur oleh ledakan berikutnya', () => {
  const S = ronde(); di(S, 0, 8, 0); tumpuk(S, 1, 0); S.isi = { '1,0': 'armor' }
  bom(S, 0, 0); lanjut(S, 0.1); assert.deepEqual(S.item, [[1, 0, 'armor']])
  bom(S, 0, 0); lanjut(S, 0.1); assert.deepEqual(S.item, [[1, 0, 'armor']])
})
test('batas item: petasan 4, jangkauan 4, sepatu 3, hp 100, satu armor', () => {
  const S = ronde(); S.R[0].hp = 90
  const ambil = (id: string) => { S.item.push([0, 0, id]); return lanjut(S, 0.05) }
  for (let k = 0; k < 6; k++) { ambil('petasan'); ambil('ledakan'); ambil('sepatu') }
  assert.deepEqual([S.R[0].bawa, S.R[0].jangkauan, S.R[0].sepatu], [4, 4, 3])
  assert.equal(jenis(ambil('hp5'), 'ambil')[0].item, 'hp5'); assert.equal(S.R[0].hp, 95); ambil('hp15'); assert.equal(S.R[0].hp, 100)
  ambil('armor'); ambil('tendang'); assert.equal(S.R[0].armor, true); assert.equal(S.R[0].tendang, true); assert.equal(S.item.length, 0)
})
test('sepatu mempercepat 10% tiap tingkat', () => { const S = ronde(); S.R[0].sepatu = 3; assert.ok(Math.abs(laju(S, 0) - 3.5 * 1.3) < 1e-9) })
test('armor menahan satu ledakan lalu memberi kebal', () => {
  const S = ronde(); S.R[0].armor = true; bom(S, 0, 0, { pemilik: 1 }); const K = lanjut(S, 0.1)
  assert.equal(S.R[0].hp, 100); assert.equal(S.R[0].armor, false); assert.ok(S.R[0].kebal > 1.8); assert.equal(jenis(K, 'armor').length, 1); assert.equal(S.R[1].kena, 0)
})
test('tendang: petasan meluncur sampai terhalang tumpukan', () => {
  const S = ronde(); S.R[0].tendang = true; tumpuk(S, 6, 0); bom(S, 1, 0, { sisa: 3 })
  const K = dorong(S, 0, 1, 0); assert.equal(jenis(K, 'tendang').length, 1); lanjut(S, 1.5)
  assert.equal(S.bom[0].x, 5.5); assert.equal(S.bom[0].luncur, null)
})
test('tendang: petasan berhenti di depan robot', () => {
  const S = ronde(); S.R[0].tendang = true; di(S, 1, 9, 0); bom(S, 1, 0, { sisa: 3 }); dorong(S, 0, 1, 0); lanjut(S, 2)
  assert.equal(S.bom[0].x, 8.5)
})
test('tanpa tendang petasan menghalangi', () => {
  const S = ronde(); bom(S, 1, 0, { sisa: 3 }); dorong(S, 0, 1, 0); lanjut(S, 1); assert.equal(S.bom[0].x, 1.5); assert.ok(S.R[0].x <= 0.66)
})
