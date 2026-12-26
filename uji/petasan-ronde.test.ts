import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { gerak, kosongAwal, LEBAR, pagar, RADIUS, TINGGI } from '../publik/perang-petasan/aturan.js'
// @ts-expect-error berkas peramban tanpa tipe
import { susunTumpukan } from '../publik/perang-petasan/ronde.js'

test('titik muncul, jalan kabur, dan pagar tidak diberi tumpukan', () => {
  for (const a of ['gudang', 'horeg', 'cfd', 'jajanan']) for (let b = 0; b < 50; b++) {
    const T = susunTumpukan(a, b); assert.equal(T.length, LEBAR * TINGGI)
    for (const k of kosongAwal(a)) { const [x, z] = (k as string).split(',').map(Number); assert.equal(T[z * LEBAR + x], 0, `${a} ${k}`) }
    for (let z = 0; z < TINGGI; z++) for (let x = 0; x < LEBAR; x++) if (pagar(x, z, a)) assert.equal(T[z * LEBAR + x], 0)
  }
})
test('biji sama, tumpukan sama; biji lain, lain', () => {
  assert.deepEqual(susunTumpukan('gudang', 7), susunTumpukan('gudang', 7))
  assert.notDeepEqual(susunTumpukan('gudang', 7), susunTumpukan('gudang', 8))
})
test('gerak tertahan benda padat', () => {
  const r = gerak({ x: 0.5, z: 0.5, hadap: 0 }, { x: 1, z: 0 }, 1, 'gudang', { padat: (x: number, z: number) => x === 2 || pagar(x, z, 'gudang') })
  assert.ok(r.x <= 2 - RADIUS + 0.01 && r.x > 1, `x=${r.x}`)
})
test('kecepatan bisa diganti', () => {
  const r = gerak({ x: 0.5, z: 0.5, hadap: 0 }, { x: 1, z: 0 }, 1, 'gudang', { laju: 2 })
  assert.ok(Math.abs(r.x - 2.5) < 0.01, `x=${r.x}`)
})
