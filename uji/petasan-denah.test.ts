import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { kosongAwal, ledakan, LEBAR, pagar, TINGGI, TITIK_MUNCUL } from '../publik/perang-petasan/aturan.js'

const ARENA = ['gudang', 'horeg', 'cfd', 'jajanan']
type K = [number, number]
const semua: K[] = []; for (let z = 0; z < TINGGI; z++) for (let x = 0; x < LEBAR; x++) semua.push([x, z])
const kunci = ([x, z]: K) => `${x},${z}`
const tetangga = ([x, z]: K, a: string) => ([[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] as K[]).filter(([p, q]) => !pagar(p, q, a))
const bebas = (a: string) => semua.filter(([x, z]) => !pagar(x, z, a))
/** Langkah terpendek dari `dari` ke tiap kotak yang terjangkau, hanya lewat kotak yang boleh. */
function jarak(dari: K, a: string, boleh = (_: K) => true) {
  const d = new Map([[kunci(dari), 0]]), antre = [dari]
  for (let i = 0; i < antre.length; i++) for (const t of tetangga(antre[i], a)) if (!d.has(kunci(t)) && boleh(t)) { d.set(kunci(t), d.get(kunci(antre[i]))! + 1); antre.push(t) }
  return d
}

test('simetris cermin kiri dan kanan', () => { for (const a of ARENA) for (const [x, z] of semua) assert.equal(pagar(x, z, a), pagar(LEBAR - 1 - x, z, a), `${a} ${x},${z}`) })
test('titik muncul dan kotak di sebelahnya tidak dipagari', () => {
  for (const a of ARENA) for (const m of TITIK_MUNCUL as K[]) { assert.ok(!pagar(m[0], m[1], a), `${a} ${m}`); assert.ok(tetangga(m, a).length >= 2, `${a} ${m}`) }
})
test('tidak ada area tertutup', () => { for (const a of ARENA) assert.equal(jarak([0, 0], a).size, bebas(a).length, a) })
test('tidak ada lorong buntu', () => { for (const a of ARENA) for (const k of bebas(a)) assert.ok(tetangga(k, a).length >= 2, `${a} ${k}`) })
test('jumlah pagar sebanding', () => { for (const a of ARENA) { const n = semua.length - bebas(a).length; assert.ok(n >= 24 && n <= 40, `${a} ${n}`) } })
test('tiap titik muncul bisa kabur dari petasannya sendiri', () => {
  for (const a of ARENA) {
    const aman = kosongAwal(a)
    for (const [x, z] of TITIK_MUNCUL as K[]) {
      const api = new Set(ledakan(x, z, 2, () => null, a).petak.map((p: { kx: number; kz: number }) => `${p.kx},${p.kz}`))
      const jalan = jarak([x, z], a, k => aman.has(kunci(k)))
      assert.ok([...jalan].some(([k, n]) => !api.has(k) && n <= 5), `${a} ${x},${z}`)
    }
    for (const k of aman) assert.ok(bebas(a).some(b => kunci(b) === k), `${a} ${k}`)
  }
})
test('jarak sudut ke tengah hampir sama', () => {
  for (const a of ARENA) { const d = jarak([7, 5], a), n = (TITIK_MUNCUL as K[]).slice(0, 4).map(m => d.get(kunci(m))!); assert.ok(Math.max(...n) - Math.min(...n) <= 4, `${a} ${n}`) }
})
test('tiap arena denahnya lain', () => {
  const nama = [...ARENA, 'contoh']
  for (let i = 0; i < nama.length; i++) for (let j = i + 1; j < nama.length; j++) {
    const beda = semua.filter(([x, z]) => pagar(x, z, nama[i]) !== pagar(x, z, nama[j])).length
    assert.ok(beda >= 20, `${nama[i]} ${nama[j]} ${beda}`)
  }
})

// arah bermain
const sambung = (a: string, dx: number, dz: number) => bebas(a).filter(([x, z]) => !pagar(x + dx, z + dz, a)).length
const tempel = (a: string, L: K[]) => semua.filter(([x, z]) => pagar(x, z, a)).reduce((n, [x, z]) => n + L.filter(([dx, dz]) => x + dx >= 0 && x + dx < LEBAR && z + dz >= 0 && z + dz < TINGGI && pagar(x + dx, z + dz, a)).length, 0)
test('Gudang Paket: lorong rak naik turun', () => assert.ok(sambung('gudang', 0, 1) > sambung('gudang', 1, 0) * 1.2))
test('Car Free Day: jalur jalan kiri kanan', () => assert.ok(sambung('cfd', 1, 0) > sambung('cfd', 0, 1) * 1.2))
test('Sound Horeg: jalur melingkari panggung', () => {
  for (let x = 3; x <= 11; x++) for (let z = 2; z <= 8; z++) if (x === 3 || x === 11 || z === 2 || z === 8) assert.ok(!pagar(x, z, 'horeg'), `${x},${z}`)
  assert.ok(semua.filter(([x, z]) => x > 3 && x < 11 && z > 2 && z < 8 && pagar(x, z, 'horeg')).length >= 8)
})
test('Pasar Jajanan: gang serong', () => assert.ok(tempel('jajanan', [[1, 1], [-1, 1]]) > tempel('jajanan', [[1, 0], [0, 1]]) * 2))
