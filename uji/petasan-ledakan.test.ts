import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { JELAGA, kuatJelaga, JEDA_RANTAI, KERUSAKAN, ledakan, rantai, SUMBU } from '../publik/perang-petasan/aturan.js'

type Petak = { kx: number; kz: number; jarak: number }
const kunci = (l: Petak[]) => l.map(p => `${p.kx},${p.kz}`).sort()
const kosong = () => null
// uji aturan ledakan memakai denah 'contoh': tiang di tiap kotak ganjil

test('angka rancangan', () => { assert.equal(SUMBU, 3); assert.equal(KERUSAKAN, 35) })
test('berbentuk + sejauh jangkauan', () => {
  const h = ledakan(4, 4, 2, kosong, 'contoh')
  assert.deepEqual(kunci(h.petak), ['2,4', '3,4', '4,2', '4,3', '4,4', '4,5', '4,6', '5,4', '6,4']); assert.deepEqual(h.hancur, [])
  assert.equal(h.petak.find((p: Petak) => p.kx === 6).jarak, 2)
})
test('berhenti sebelum pagar dan tepi arena', () => {
  assert.deepEqual(kunci(ledakan(0, 1, 2, kosong, 'contoh').petak), ['0,0', '0,1', '0,2', '0,3'])
})
test('berhenti sesudah menghancurkan satu tumpukan', () => {
  const h = ledakan(4, 4, 3, (x: number, z: number) => (z === 4 && (x === 5 || x === 6) ? 'tumpuk' : null), 'contoh')
  assert.ok(kunci(h.petak).includes('5,4')); assert.ok(!kunci(h.petak).includes('6,4'))
  assert.deepEqual(h.hancur, [{ kx: 5, kz: 4, jarak: 1, jenis: 'tumpuk' }])
})
test('kotak tameng menahan seperti tumpukan', () => {
  const h = ledakan(4, 4, 2, (x: number, z: number) => (x === 4 && z === 3 ? 'tameng' : null), 'contoh')
  assert.ok(!kunci(h.petak).includes('4,2')); assert.equal(h.hancur[0].jenis, 'tameng')
})
test('petasan yang terkena ikut meledak berurutan', () => {
  const bom = [{ kx: 0, kz: 0, jangkauan: 2 }, { kx: 2, kz: 0, jangkauan: 2 }, { kx: 4, kz: 0, jangkauan: 2 }, { kx: 10, kz: 10, jangkauan: 2 }]
  const h = rantai(bom, 0, kosong, 'contoh')
  assert.deepEqual(h.map((x: { i: number }) => x.i), [0, 1, 2]); assert.deepEqual(h.map((x: { t: number }) => x.t), [0, JEDA_RANTAI, 2 * JEDA_RANTAI])
  assert.equal(rantai(bom, 3, kosong, 'contoh').length, 1)
})

test('jelaga di badan hilang sesudah 5 detik', () => {
  assert.equal(JELAGA, 5)
  assert.equal(kuatJelaga(-0.1), 0); assert.equal(kuatJelaga(0), 1); assert.equal(kuatJelaga(4), 1)
  assert.equal(kuatJelaga(4.5), 0.5); assert.equal(kuatJelaga(5), 0); assert.equal(kuatJelaga(9), 0)
})
