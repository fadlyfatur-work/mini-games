import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { batasGeser, IKUT, intip } from '../publik/perang-petasan/kamera.js'

const jarak = () => Math.hypot(IKUT.tinggi, IKUT.mundur - IKUT.pandang)
test('kamera 25% lebih jauh, sudutnya tetap sekitar 60 derajat', () => {
  assert.ok(Math.abs(jarak() - 1.25 * Math.hypot(6.4, 3.7)) < 0.02, `${jarak()}`)
  assert.ok(Math.abs(Math.atan2(IKUT.tinggi, IKUT.mundur - IKUT.pandang) * 180 / Math.PI - 60) < 1)
})
test('arena ikut jari: geser ke kanan membawa pandangan ke kiri, ke bawah membawanya ke atas', () => {
  const g = intip(100, 0, 375); assert.ok(g.x < -1.8 && g.x > -2.5, `${g.x}`); assert.equal(g.z, -0)
  assert.ok(intip(0, 100, 375).z < -2.2)
  assert.deepEqual(intip(0, 0, 375), { x: -0, z: -0 })
})
test('pandangan tidak lewat tepi arena, dan robot di baris teratas tidak menggeser apa pun saat diam', () => {
  assert.deepEqual(batasGeser({ x: -20, z: -20 }, { x: 3.5, z: 5.5 }), { x: -3.5, z: -4.7 })
  assert.deepEqual(batasGeser({ x: 20, z: 20 }, { x: 3.5, z: 5.5 }), { x: 11.5, z: 6.3 })
  assert.deepEqual(batasGeser({ x: 0, z: 0 }, { x: 0.5, z: 0.5 }), { x: 0, z: 0 })
})
