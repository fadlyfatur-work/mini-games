import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { bersihkan, gerak, LAJU, muncul, pagar, RADIUS } from '../publik/perang-petasan/aturan.js'

type Robot = { x: number; z: number; hadap: number }
function jalan(r: Robot, m: { x: number; z: number }, detik: number) { for (let i = 0; i < Math.round(detik / 0.05); i++) r = gerak(r, m, 0.05); return r }
const di = (x: number, z: number): Robot => ({ x, z, hadap: 0 })

test('lurus di lorong', () => { const r = jalan(muncul(0), { x: 1, z: 0 }, 1); assert.ok(Math.abs(r.x - (0.5 + LAJU)) < 0.01); assert.equal(r.z, 0.5) })
test('tepi arena menahan', () => assert.ok(Math.abs(jalan(muncul(0), { x: -1, z: 0 }, 1).x - RADIUS) < 0.01))
test('pagar menahan', () => assert.ok(jalan(di(1.5, 0.5), { x: 0, z: 1 }, 1).z <= 1 - RADIUS + 0.01))
test('dibantu masuk mulut lorong', () => { const r = jalan(di(0.8, 0.5), { x: 0, z: 1 }, 1); assert.ok(r.z > 1.5, `z=${r.z}`); assert.ok(Math.abs(r.x - 0.5) < 0.2, `x=${r.x}`) })
test('dibantu walau pusatnya sudah lewat sedikit ke kolom tiang', () => assert.ok(jalan(di(1.2, 0.5), { x: 0, z: 1 }, 1).z > 1.5))
test('arah dan gerak tidak mengubah robot asal', () => { const a = muncul(0), b = gerak(a, { x: 1, z: 0 }, 0.05); assert.deepEqual(a, muncul(0)); assert.ok(Math.abs(b.hadap - Math.PI / 2) < 1e-9); assert.equal(gerak(b, { x: 0, z: 0 }, 0.05).hadap, b.hadap) })
test('miring tidak lebih cepat', () => { const m = bersihkan({ x: 1, z: 1 }); assert.ok(Math.abs(Math.hypot(m.x, m.z) - 1) < 1e-9) })
test('masukan rusak diam', () => assert.deepEqual(bersihkan({ x: NaN, z: Infinity }), { x: 0, z: 0 }))
test('dt besar tidak menembus pagar', () => assert.ok(gerak(di(1.5, 0.5), { x: 0, z: 1 }, 2).z <= 1 - RADIUS + 0.01))
test('tengah bukan pagar', () => assert.equal(pagar(7, 5), false))
