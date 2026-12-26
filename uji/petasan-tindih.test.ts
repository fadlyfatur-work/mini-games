import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { gerak } from '../publik/perang-petasan/aturan.js'

// Kotak (8, 10) mendadak padat saat badan robot sudah menindih tepinya (tameng baru, atau lingkar yang menutup).
const padat = (kx: number, kz: number) => kx === 8 && kz === 10
const coba = (z: number, mz: number) => gerak({ x: 8.5, z, hadap: 0 }, { x: 0, z: mz }, 0.05, 'gudang', { padat, laju: 3.5 })

test('menindih benda padat: bisa menjauh tanpa terlempar', () => {
  const p = coba(9.85, -1); assert.ok(Math.abs(p.z - (9.85 - 0.175)) < 1e-9, `${p.z}`); assert.equal(p.x, 8.5)
})
test('menindih benda padat: mundur ke tengah kotaknya dengan laju biasa, tetap menghadap ke sana', () => {
  const p = coba(9.85, 1); assert.ok(Math.abs(p.z - (9.85 - 0.175)) < 1e-9, `${p.z}`); assert.equal(p.hadap, 0)
})
test('dinding di luar arena tidak membuat gerak berputar tanpa henti', () => {
  const dinding = (kx: number, kz: number) => kz >= 10
  const p = gerak({ x: 8.5, z: 9.85, hadap: 0 }, { x: 0, z: -1 }, 0.05, 'gudang', { padat: dinding, laju: 3.5 }); assert.ok(p.z < 9.85 && p.z > 9.5, `${p.z}`)
})
