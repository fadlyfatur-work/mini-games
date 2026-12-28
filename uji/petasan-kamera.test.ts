import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { batasGeser, IKUT, intip, penuh } from '../publik/perang-petasan/kamera.js'

test('kamera pengikut lebih tinggi: sekitar 68 derajat dan lebih jauh dari sebelumnya (9 kotak)', () => {
  const mendatar = IKUT.mundur - IKUT.pandang
  assert.ok(Math.abs(Math.atan2(IKUT.tinggi, mendatar) * 180 / Math.PI - 68) < 1.5); assert.ok(Math.hypot(IKUT.tinggi, mendatar) > 10)
})
test('kamera seluruh arena: empat sudut dan atas tumpukan terlihat, di HP lebar maupun hampir persegi', () => {
  for (const aspek of [812 / 375, 1.4, 1.1]) {
    const k = penuh(aspek), t = Math.tan(k.fov * Math.PI / 360), c = Math.cos(k.miring), s = Math.sin(k.miring)
    let terluas = 0
    for (const x of [0, 15]) for (const z of [0, 11]) for (const y of [0, 1.2]) {
      const vx = x - k.x, vy = y - k.jauh * c, vz = z - (k.z + k.jauh * s), depan = -vy * c - vz * s, atas = vy * s - vz * c
      const nx = vx / (depan * t * aspek), ny = atas / (depan * t)
      assert.ok(Math.abs(nx) <= 1 && Math.abs(ny) <= 1, `aspek ${aspek}: sudut ${x},${y},${z} di luar layar (${nx.toFixed(2)}, ${ny.toFixed(2)})`)
      terluas = Math.max(terluas, Math.abs(nx), Math.abs(ny))
    }
    assert.ok(terluas > 0.8, `aspek ${aspek}: arena terlalu kecil (${terluas.toFixed(2)})`)
  }
})
test('arena ikut jari: geser ke kanan membawa pandangan ke kiri, ke bawah membawanya ke atas', () => {
  const g = intip(100, 0, 375); assert.ok(g.x < -2 && g.x > -3, `${g.x}`); assert.equal(g.z, -0)
  assert.ok(intip(0, 100, 375).z < -2.4)
  assert.deepEqual(intip(0, 0, 375), { x: -0, z: -0 })
})
test('pandangan tidak lewat tepi arena, dan robot di baris teratas tidak menggeser apa pun saat diam', () => {
  assert.deepEqual(batasGeser({ x: -20, z: -20 }, { x: 3.5, z: 5.5 }), { x: -3.5, z: -4.7 })
  assert.deepEqual(batasGeser({ x: 20, z: 20 }, { x: 3.5, z: 5.5 }), { x: 11.5, z: 6.3 })
  assert.deepEqual(batasGeser({ x: 0, z: 0 }, { x: 0.5, z: 0.5 }), { x: 0, z: 0 })
})
