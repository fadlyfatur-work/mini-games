import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error three tanpa berkas tipe
import { Group } from 'three'
// @ts-expect-error berkas peramban tanpa tipe
import { MUKA_SUASANA, posePenonton, SENDI_PENONTON, SUASANA } from '../publik/perang-petasan/gaya-penonton.js'

const BENTUK = [0, 1, 2, 3, 4], nama = Object.keys(SUASANA)
function tiruan() {
  const g = new Group(), s: Record<string, Group> = {}, muka: Record<string, { visible: boolean }> = {}
  for (const n of SENDI_PENONTON) { s[n] = new Group(); g.add(s[n]) }
  for (const m of ['biasa', 'kaget', 'sedih', 'senang']) muka[m] = { visible: m === 'biasa' }
  g.userData = { sendi: s, muka }; return g
}
const sikap = (g: Group) => SENDI_PENONTON.map((n: string) => { const o = g.userData.sendi[n]; return [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()] })
const muka = (g: Group) => Object.entries(g.userData.muka as Record<string, { visible: boolean }>).filter(([, m]) => m.visible).map(([k]) => k)
const rekam = (i: number, n: string) => JSON.stringify([0.1, 0.3, 0.5, 0.7].map(f => { const g = tiruan(); posePenonton(g, i, n, SUASANA[n].lama * f); return sikap(g) }))

test('ada empat suasana', () => { assert.deepEqual(nama, ['santai', 'ledakan', 'gugur', 'menang']) })
test('tiap suasana menggerakkan tiap bentuk penonton', () => {
  for (const i of BENTUK) for (const n of nama) assert.notEqual(rekam(i, n), JSON.stringify([1, 2, 3, 4].map(() => sikap(tiruan()))), `${i} ${n}`)
})
test('tiap bentuk punya gaya sendiri', () => {
  for (const n of nama) assert.equal(new Set(BENTUK.map(i => rekam(i, n))).size, BENTUK.length, n)
})
test('muka mengikuti suasana', () => {
  assert.deepEqual(MUKA_SUASANA, { santai: 'biasa', ledakan: 'kaget', gugur: 'sedih', menang: 'senang' })
  for (const n of nama) { const g = tiruan(); posePenonton(g, 0, n, 0.5); assert.deepEqual(muka(g), [(MUKA_SUASANA as Record<string, string>)[n]], n) }
})
test('santai dan menang berputar tanpa loncat, dan tidak menumpuk', () => {
  for (const i of BENTUK) for (const n of ['santai', 'menang']) {
    const a = tiruan(), b = tiruan(); posePenonton(a, i, n, 0.2); posePenonton(b, i, n, 1.7); posePenonton(b, i, n, 0.2 + SUASANA[n].lama)
    sikap(a).flat().forEach((v: number, j: number) => assert.ok(Math.abs(v - sikap(b).flat()[j]) < 1e-9, `${i} ${n}`))
  }
})
test('reaksi selesai kembali santai', () => {
  for (const i of BENTUK) for (const n of ['ledakan', 'gugur']) {
    const g = tiruan(); posePenonton(g, i, n, SUASANA[n].lama)
    assert.deepEqual(muka(g), ['biasa'], `${i} ${n}`); assert.deepEqual(sikap(g), sikap(tiruan()), `${i} ${n}`)
  }
})
