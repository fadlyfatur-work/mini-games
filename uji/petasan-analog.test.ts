import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { arah } from '../publik/perang-petasan/analog.js'

test('sentuhan kecil di tengah diam', () => assert.deepEqual(arah(5, 0, 60), { x: 0, z: 0 }))
test('geser jauh dibatasi panjang satu', () => assert.deepEqual(arah(600, 0, 60), { x: 1, z: 0 }))
test('atas layar sama dengan atas arena', () => assert.deepEqual(arah(0, -60, 60), { x: 0, z: -1 }))
test('setengah geser setengah laju', () => assert.deepEqual(arah(30, 0, 60), { x: 0.5, z: 0 }))
