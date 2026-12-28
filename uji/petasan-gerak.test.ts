import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { bersihkan, gerak, LAJU, muncul, pagar } from '../publik/perang-petasan/aturan.js'

type Robot = { x: number; z: number; hadap: number }
function jalan(r: Robot, m: { x: number; z: number }, detik: number) { for (let i = 0; i < Math.round(detik / 0.05); i++) r = gerak(r, m, 0.05); return r }
const di = (x: number, z: number): Robot => ({ x, z, hadap: 0 })

test('lurus di lorong', () => { const r = jalan(muncul(0), { x: 1, z: 0 }, 1); assert.ok(Math.abs(r.x - (0.5 + LAJU)) < 0.01); assert.equal(r.z, 0.5) })
test('tepi arena menahan di tengah kotak', () => assert.deepEqual([jalan(muncul(0), { x: -1, z: 0 }, 1).x], [0.5]))
test('pagar menahan di tengah kotak', () => assert.equal(jalan(di(1.5, 0.5), { x: 0, z: 1 }, 1).z, 0.5))
test('dibantu masuk mulut lorong', () => { const r = jalan(di(0.8, 0.5), { x: 0, z: 1 }, 1); assert.ok(r.z > 1.5, `z=${r.z}`); assert.ok(Math.abs(r.x - 0.5) < 0.2, `x=${r.x}`) })
test('dibantu walau pusatnya sudah lewat sedikit ke kolom tiang', () => assert.ok(jalan(di(1.2, 0.5), { x: 0, z: 1 }, 1).z > 1.5))
test('arah dan gerak tidak mengubah robot asal', () => { const a = muncul(0), b = gerak(a, { x: 1, z: 0 }, 0.05); assert.deepEqual(a, muncul(0)); assert.ok(Math.abs(b.hadap - Math.PI / 2) < 1e-9); assert.equal(gerak(b, { x: 0, z: 0 }, 0.05).hadap, b.hadap) })
test('miring tidak lebih cepat', () => { const m = bersihkan({ x: 1, z: 1 }); assert.ok(Math.abs(Math.hypot(m.x, m.z) - 1) < 1e-9) })
test('masukan rusak diam', () => assert.deepEqual(bersihkan({ x: NaN, z: Infinity }), { x: 0, z: 0 }))
test('dt besar tidak menembus pagar', () => assert.equal(gerak(di(1.5, 0.5), { x: 0, z: 1 }, 2).z, 0.5))

const DIAM = { x: 0, z: 0 }, tengah = (v: number) => Math.abs(v - Math.floor(v) - 0.5) < 1e-9
test('robot selalu berada di lorong: salah satu sumbunya tepat di tengah, dan tidak masuk pagar', () => {
  let r: Robot = muncul(0), a = 7
  for (let i = 0; i < 4000; i++) {
    a = (a * 48271) % 2147483647
    r = gerak(r, i % 9 < 7 ? { x: Math.cos(a % 63 / 10), z: Math.sin(a % 63 / 10) } : DIAM, 0.05)
    assert.ok(tengah(r.x) || tengah(r.z), `langkah ${i}: ${r.x}, ${r.z}`)
    assert.equal(pagar(Math.floor(r.x), Math.floor(r.z)), false, `langkah ${i}: di pagar`)
  }
})
test('dilepas di tengah jalan: meluncur sampai tengah kotak di depannya', () => {
  const r = jalan(di(0.5, 0.5), { x: 1, z: 0 }, 0.2); assert.ok(Math.abs(r.x - 1.1) < 1e-9, `x=${r.x}`)
  assert.equal(jalan(r, DIAM, 0.5).x, 1.5)
})
test('dilepas sesaat sesudah lewat tengah: kembali ke kotak itu', () => {
  const r = jalan(di(1.5, 0.5), { x: 1, z: 0 }, 0.05), p = jalan(r, DIAM, 0.5)
  assert.equal(p.x, 1.5); assert.ok(Math.abs(p.hadap - Math.PI / 2) < 1e-9, 'arah hadap tidak boleh berbalik')
})
test('belok di tengah jalan: ke tengah kotak dulu, lalu belok tanpa kehilangan laju', () => {
  const r = gerak(di(4.2, 0.5), { x: 0, z: 1 }, 0.12); assert.equal(r.x, 4.5); assert.ok(Math.abs(r.z - 0.56) < 1e-9, `z=${r.z}`)
})
test('menekan ke arah pagar tetap membuat robot menghadap ke sana', () => assert.ok(Math.abs(Math.abs(gerak(muncul(0), { x: 0, z: -1 }, 0.05).hadap) - Math.PI) < 1e-9))
test('analog setengah berjalan setengah laju', () => assert.ok(Math.abs(gerak(muncul(0), { x: 0.5, z: 0 }, 0.1).x - (0.5 + LAJU * 0.05)) < 1e-9))
test('arah miring hampir 45 derajat tidak bolak-balik: arah hadap dipertahankan', () => {
  const r = gerak({ x: 0.5, z: 0.5, hadap: Math.PI / 2 }, { x: 0.7, z: 0.72 }, 0.05); assert.ok(r.x > 0.5); assert.equal(r.z, 0.5)
})
test('arah utama tertahan: memakai arah kedua', () => { const r = jalan(di(1.5, 0.5), { x: 0.6, z: 0.8 }, 0.1); assert.ok(r.x > 1.5, `x=${r.x}`) })
test('tengah bukan pagar', () => assert.equal(pagar(7, 5), false))
