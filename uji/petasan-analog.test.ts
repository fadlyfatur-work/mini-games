import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { arah, arahLempar, keHalaman } from '../publik/perang-petasan/analog.js'

test('sentuhan kecil di tengah diam', () => assert.deepEqual(arah(5, 0, 60), { x: 0, z: 0 }))
test('geser jauh dibatasi panjang satu', () => assert.deepEqual(arah(600, 0, 60), { x: 1, z: 0 }))
test('atas layar sama dengan atas arena', () => assert.deepEqual(arah(0, -60, 60), { x: 0, z: -1 }))
test('setengah geser setengah laju', () => assert.deepEqual(arah(30, 0, 60), { x: 0.5, z: 0 }))

test('ketuk menaruh, geser melempar ke empat arah', () => {
  assert.equal(arahLempar(0, 0), null); assert.equal(arahLempar(0.1, 0.1), null); assert.equal(arahLempar(0.3, 0.3), null)
  assert.deepEqual(arahLempar(0.9, 0.3), [1, 0]); assert.deepEqual(arahLempar(0.2, -0.8), [0, -1]); assert.deepEqual(arahLempar(-0.5, 0), [-1, 0]); assert.deepEqual(arahLempar(-0.1, 0.6), [0, 1])
})

test('halaman yang diputar 90 derajat: geser jari dikembalikan ke arah halaman', () => {
  assert.deepEqual(keHalaman(30, 0, false), [30, 0])
  assert.deepEqual(keHalaman(0, 30, true), [30, -0])   // jari turun di layar = kanan halaman
  assert.deepEqual(keHalaman(-30, 0, true), [0, 30])   // jari ke kiri di layar = bawah halaman
})
