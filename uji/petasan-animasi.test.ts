import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error three tanpa berkas tipe
import { Group } from 'three'
// @ts-expect-error berkas peramban tanpa tipe
import { GERAK, LEDAK, pose, SENDI, SKILL } from '../publik/perang-petasan/animasi.js'

const ROBOT = ['paket', 'horeg', 'pelari', 'streamer', 'pendaki', 'mancing']
function tiruan() {
  const g = new Group(), s: Record<string, Group> = {}
  for (const n of SENDI) { s[n] = new Group(); g.add(s[n]) }
  s.atas.rotation.x = 0.12; g.userData.sendi = s; return g
}
const sikap = (g: Group) => SENDI.map((n: string) => { const o = g.userData.sendi[n]; return [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray(), Number(o.visible)].map(v => Math.round(v * 1e4) / 1e4) })
const nama = Object.keys(GERAK), diam = sikap(tiruan())

test('lama skill sesuai rancangan', () => {
  assert.equal(GERAK.kebal.lama, 2.5); assert.ok(GERAK.pulih.lama >= 2); assert.ok(GERAK.klon.lama >= 4); assert.ok(GERAK.tameng.lama >= 4)
  assert.equal(GERAK.gelombang.aba, 0.5); assert.equal(GERAK.pancing.aba, 0.4)
  assert.deepEqual(Object.keys(SKILL), ROBOT); for (const s of Object.values(SKILL) as string[]) assert.ok(GERAK[s], s)
})
test('tiap gerakan benar-benar menggerakkan robot', () => {
  for (const id of ROBOT) for (const n of nama) {
    const g = tiruan(), beda = [0.1, 0.3, 0.5, 0.7, 0.9].some(f => { pose(g, id, n, GERAK[n].lama * f); return JSON.stringify(sikap(g)) !== JSON.stringify(diam) })
    assert.ok(beda, `${id} ${n}`)
  }
})
test('sekali jalan kembali ke sikap semula', () => {
  for (const id of ROBOT) for (const n of nama.filter(n => !GERAK[n].ulang && !GERAK[n].tetap)) {
    const g = tiruan(); pose(g, id, n, GERAK[n].lama * 0.4); pose(g, id, n, GERAK[n].lama)
    assert.deepEqual(sikap(g), diam, `${id} ${n}`)
  }
})
test('gerak berulang tersambung tanpa loncat', () => {
  for (const id of ROBOT) for (const n of nama.filter(n => GERAK[n].ulang)) {
    const a = tiruan(), b = tiruan(); pose(a, id, n, 0); pose(b, id, n, GERAK[n].lama)
    assert.deepEqual(sikap(a), sikap(b), `${id} ${n}`)
  }
})
test('waktu yang sama memberi sikap yang sama, tidak menumpuk', () => {
  const g = tiruan(); pose(g, 'paket', 'jalan', 0.15); const satu = sikap(g); pose(g, 'paket', 'jalan', 0.15); assert.deepEqual(sikap(g), satu)
})
test('gugur tetap rebah', () => { const g = tiruan(); pose(g, 'horeg', 'gugur', 99); assert.ok(g.userData.sendi.badan.rotation.x < -1) })
test('nama adegan ledakan tidak menimpa nama gerakan', () => { assert.ok(Object.keys(LEDAK).length >= 9); for (const n of Object.keys(LEDAK)) assert.ok(!(n in GERAK), n) })
test('tiap robot punya gaya menang sendiri', () => {
  const rekam = (id: string) => JSON.stringify([0.15, 0.35, 0.55, 0.75].map(f => { const g = tiruan(); pose(g, id, 'menang', GERAK.menang.lama * f); return sikap(g) }))
  assert.equal(new Set(ROBOT.map(rekam)).size, ROBOT.length)
})
test('gaya menang berputar tanpa loncat di ujung', () => {
  for (const id of ROBOT) {
    const a = tiruan(), b = tiruan(); pose(a, id, 'menang', 0); pose(b, id, 'menang', GERAK.menang.lama - 1e-3)
    const x = sikap(a).flat(), y = sikap(b).flat()
    x.forEach((v: number, i: number) => { const d = Math.abs(v - y[i]) % (Math.PI * 2); assert.ok(Math.min(d, Math.PI * 2 - d) < 0.08, `${id} ${SENDI[Math.floor(i / 10)]} ${d}`) })
  }
})

test('gugur mengganti muka jadi mata silang dan mulut sedih', () => {
  const g = tiruan(), muka = [{ visible: true }, { visible: false }], tampak = () => muka.map(m => m.visible)
  g.userData.sendi.kepala.userData.muka = muka
  for (const id of ROBOT) {
    pose(g, id, 'gugur', 0.5); assert.deepEqual(tampak(), [false, true], id)
    pose(g, id, 'gugur', 9); assert.deepEqual(tampak(), [false, true], id)
    pose(g, id, 'diam', 0.5); assert.deepEqual(tampak(), [true, false], id)
  }
})
