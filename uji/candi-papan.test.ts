import test from 'node:test'
import assert from 'node:assert/strict'
import { BENTUK, bersihkan, bisaDi, bongkah, gempa, kosong, muat, pasukanJin, puing, taruh, tempel, batasBalok, terisi } from '../publik/adu-candi/papan.js'
const nol = () => 0

test('papan 10 x 8 dan 30 bentuk berisi 1 sampai 5 petak', () => {
  assert.equal(kosong().length, 80); assert.equal(BENTUK.length, 30); assert.equal(new Set(BENTUK).size, 30)
  for (const b of BENTUK) { const n = b.split('x').length - 1; assert.ok(n >= 1 && n <= 5, b) }
})
test('bentuk tidak boleh keluar papan atau menimpa batu', () => {
  assert.equal(bisaDi(kosong(), 5, 7, 0), false); assert.equal(bisaDi(kosong(), 5, 6, 0), true); assert.equal(bisaDi(kosong(), 0, -1, 0), false)
  const p = taruh(kosong(), 0, 3, 0, 'a')!.papan; assert.equal(bisaDi(p, 5, 0, 0), false); assert.equal(taruh(p, 5, 0, 0, 'b'), null)
})
test('baris dan kolom penuh terhapus sekaligus', () => {
  let p = 'aaaaaaaaa.' + '.'.repeat(70)
  for (let y = 1; y < 8; y++) p = p.slice(0, y * 10 + 9) + 'a' + p.slice(y * 10 + 10)
  const r = taruh(p, 0, 9, 0, 'b')!; assert.equal(r.garis, 2); assert.equal(r.papan, kosong()); assert.equal(r.pusaka, false)
})
test('batu pusaka ditandai huruf besar dan dilaporkan saat garisnya terhapus', () => {
  const a = taruh(kosong(), 1, 0, 0, 'b', 1)!; assert.equal(a.papan.slice(0, 2), 'bB'); assert.equal(a.pusaka, false)
  const b = taruh('aaaaaaaaA.' + '.'.repeat(70), 0, 9, 0, 'b')!; assert.equal(b.pusaka, true); assert.equal(bersihkan(b.papan).garis, 0)
})
test('puing yang memenuhi baris langsung dibersihkan', () => {
  assert.equal(puing('.'.repeat(70) + 'aaaaaaaaa.', 1, nol, [7]), kosong())
})
test('puing hanya mengisi petak kosong, sebanyak yang muat', () => {
  assert.equal(terisi(puing(kosong(), 4, nol, [6, 7])), 4); assert.equal(puing(kosong(), 4, nol, [6, 7]).slice(0, 60), '.'.repeat(60))
  assert.equal(puing(kosong(), 1, nol), 'p' + '.'.repeat(79))
})
test('gempa menggeser 3 baris berisi satu petak dan batu memutar ke sisi lain', () => {
  const p = '.........a' + 'b.........' + '..c.......' + '...d......' + '.'.repeat(40), h = gempa(p, nol)
  assert.equal(terisi(h), 4); assert.equal([0, 1, 2, 3].filter(y => h.slice(y * 10, y * 10 + 10) !== p.slice(y * 10, y * 10 + 10)).length, 3)
})
test('bongkah 2 x 2 jatuh di tempat kosong, tidak berubah bila tak ada tempat', () => {
  assert.equal(terisi(bongkah(kosong(), nol)), 4)
  const selang = Array.from({ length: 80 }, (_, i) => (i % 10 + Math.floor(i / 10)) % 2 ? 'p' : '.').join(''); assert.equal(bongkah(selang, nol), selang)
})
test('pasukan jin mengosongkan 2 baris terbawah saja', () => {
  const p = 'a'.padEnd(60, '.') + 'bbbbbbbbb.' + 'cc........'; assert.equal(pasukanJin(p), 'a'.padEnd(80, '.'))
})
test('papan selang-seling hanya muat balok 1 petak', () => {
  const p = Array.from({ length: 80 }, (_, i) => (i % 10 + Math.floor(i / 10)) % 2 ? 'p' : '.').join('')
  assert.equal(muat(p, 0), true); assert.equal(muat(p, 1), false)
})

import { kenai, main, mejaBaru, periksa, pilihBalok, taruhAcak } from '../publik/adu-candi/meja.js'
const selang = Array.from({ length: 80 }, (_, i) => (i % 10 + Math.floor(i / 10)) % 2 ? 'p' : '.').join('')
const urut = () => { let n = 0; return () => (n++ % 7) / 7 }

test('meja baru: papan kosong, tiga balok, 3 nyawa di Mode Gelut dan 5 di Mode Santai', () => {
  assert.equal(mejaBaru(nol).nyawa, 5); assert.equal(mejaBaru(nol, 'santai').nyawa, 5)
  const m = mejaBaru(nol, 'gelut'); assert.equal(m.papan, kosong()); assert.equal(m.tiga.length, 3); assert.equal(m.nyawa, 3); assert.equal(m.ke, 3); assert.equal(m.pusaka, -1); assert.equal(m.gugur, false)
})
test('Mode Santai: balok yang dipakai langsung diganti', () => {
  let m = { ...mejaBaru(nol, 'santai'), tiga: [3, 3, 3] as (number | null)[] }
  m = main(m, 0, 0, 0, nol)!.meja; assert.deepEqual(m.tiga, [0, 3, 3]); assert.equal(m.ke, 4)
  m = main(m, 1, 0, 1, nol)!.meja; assert.deepEqual(m.tiga, [0, 0, 3]); assert.equal(m.ke, 5); assert.equal(m.pusaka, -1)
})
test('Mode Gelut: tiga balok baru muncul hanya setelah ketiganya ditaruh', () => {
  let m = { ...mejaBaru(nol, 'gelut'), tiga: [0, 0, 0] as (number | null)[] }
  for (const [slot, x] of [[0, 0], [1, 1]]) m = main(m, slot, x, 0, nol)!.meja
  assert.deepEqual(m.tiga, [null, null, 0]); assert.equal(main(m, 0, 5, 5, nol), null)
  m = main(m, 2, 2, 0, nol)!.meja; assert.equal(m.tiga.filter(id => id !== null).length, 3); assert.equal(m.ke, 6)
})
test('batu pusaka di balok ke-8; tiap sudah didapat, jaraknya jadi 16 lalu 24 balok', () => {
  const sampaiPusaka = (dapat: number) => {
    let m: ReturnType<typeof mejaBaru> = { ...mejaBaru(nol, 'santai'), dapat, sejak: 0, tiga: [0, 0, 0] }
    for (let n = 1; n <= 40; n++) { m = main({ ...m, papan: kosong() }, 0, 0, 0, nol)!.meja; if (m.pusaka >= 0) return n }
    return 0
  }
  assert.deepEqual([0, 1, 2, 5].map(sampaiPusaka), [8, 16, 24, 24])
})
test('pusaka yang belum dipakai tetap di slotnya; garis berpusaka yang terhapus menambah hitungan didapat', () => {
  const m = { ...mejaBaru(nol, 'santai'), pusaka: 1, sejak: 7, tiga: [0, 0, 0] as (number | null)[] }
  assert.equal(main(m, 0, 0, 0, nol)!.meja.pusaka, 1)
  const r = main({ ...m, papan: 'aaaaaaaaA.' + '.'.repeat(70) }, 0, 9, 0, nol)!
  assert.equal(r.pusaka, true); assert.equal(r.meja.dapat, 1)
})
test('Mode Gelut: pusaka pertama ikut di bagian ketiga (balok ke-8)', () => {
  let m = mejaBaru(nol, 'gelut'); assert.equal(m.pusaka, -1); assert.equal(m.dapat, 0)
  for (let bagian = 0; bagian < 2; bagian++) { assert.equal(m.pusaka, -1); m = { ...m, papan: kosong(), tiga: [0, 0, 0] }; for (const s of [0, 1, 2]) m = main(m, s, s, 0, nol)!.meja }
  assert.equal(m.pusaka, 1)
  const r = main({ ...m, tiga: [0, 0, 0] }, 1, 5, 5, nol)!; assert.match(r.meja.papan, /[A-Z]/); assert.equal(r.meja.pusaka, -1)
})
test('3 nyawa: ganti balok tiga kali, keempat gugur', () => {
  let m = mejaBaru(nol, 'gelut')
  for (const sisa of [2, 1, 0]) { const r = periksa({ ...m, papan: selang, tiga: [1, 1, 1] }, nol); assert.equal(r.diganti, true); assert.equal(r.meja.nyawa, sisa); assert.ok(r.meja.tiga.some(id => id !== null && muat(selang, id))); assert.equal(r.meja.gugur, false); m = r.meja }
  assert.equal(periksa({ ...m, papan: selang, tiga: [1, 1, 1] }, nol).meja.gugur, true)
})
test('penggantian hanya mengisi slot yang tersisa', () => {
  const r = periksa({ ...mejaBaru(nol), papan: selang, tiga: [null, 1, null] }, nol); assert.equal(r.meja.tiga[0], null); assert.equal(r.meja.tiga[2], null); assert.ok(muat(selang, r.meja.tiga[1]!))
})
test('kombo naik selama menghapus garis dan putus bila tidak', () => {
  const p = 'aaaaaaaaa.' + 'aaaaaaaaa.' + '.'.repeat(60), m = { ...mejaBaru(nol, 'gelut'), papan: p, tiga: [0, 0, 0] }
  const a = main(m, 0, 9, 0, nol)!, b = main(a.meja, 1, 9, 1, nol)!, c = main(b.meja, 2, 0, 5, nol)!
  assert.deepEqual([a.kombo, b.kombo, c.kombo], [1, 2, 0]); assert.equal(a.garis, 1)
})
test('taruh acak selalu menaruh satu balok yang muat', () => {
  const m = mejaBaru(urut(), 'gelut'), r = taruhAcak(m, urut())!; assert.equal(r.meja.tiga.filter(id => id !== null).length, 2); assert.ok(terisi(r.meja.papan) > 0)
})
test('efek serangan mengubah papan lalu memeriksa balok', () => {
  const m = mejaBaru(nol)
  assert.equal(terisi(kenai(m, { jenis: 'puing', n: 3 }, nol).meja.papan), 3)
  assert.equal(kenai(m, { jenis: 'banjir', n: 4 }, nol).meja.papan.slice(0, 60), '.'.repeat(60))
  assert.equal(terisi(kenai(m, { jenis: 'buto' }, nol).meja.papan), 4)
  assert.equal(kenai({ ...m, papan: '.'.repeat(70) + 'aaa.......' }, { jenis: 'jin' }, nol).meja.papan, kosong())
  const r = kenai({ ...m, papan: selang.replace('.', 'p'), tiga: [1, 1, 1] }, { jenis: 'puing', n: 0 }, nol); assert.equal(r.diganti, true)
})
test('cetak biru mengganti ketiga balok dengan pilihan sendiri', () => {
  assert.deepEqual(pilihBalok(mejaBaru(nol), [9, 5, 0]).tiga, [9, 5, 0])
  assert.deepEqual(pilihBalok(mejaBaru(nol), [9, 5, 99]).tiga, mejaBaru(nol).tiga)
})
test('balok menempel ke tempat muat terdekat, tidak melompat jauh', () => {
  assert.deepEqual(tempel(kosong(), 5, -0.8, 0.2), [0, 0])   // sedikit di luar tepi kiri
  assert.deepEqual(tempel(taruh(kosong(), 0, 4, 3, 'a')!.papan, 0, 4.1, 3), [5, 3])   // petaknya terisi: ke sebelahnya
  assert.equal(tempel(kosong(), 5, -2, 0), null); assert.equal(tempel(kosong(), 5, 3, 10), null)
})

test('batas waktu tiap balok: Santai 30 detik, Gelut 20 detik, Genderang Perang separuhnya', () => {
  assert.deepEqual([batasBalok('santai'), batasBalok('santai', true), batasBalok('gelut'), batasBalok('gelut', true)], [30_000, 15_000, 20_000, 10_000])
})

test('tiap 5 garis selesai dapat satu nyawa, bisa dikumpulkan sampai 10 di kedua mode', () => {
  const satu = (mode: 'santai' | 'gelut', nyawa: number, garis: number) => main({ ...mejaBaru(nol, mode), papan: 'a'.repeat(9) + '.'.repeat(71), tiga: [0, 0, 0], nyawa, garis }, 0, 9, 0, nol)!.meja
  assert.equal(mejaBaru(nol, 'gelut').garis, 0)
  for (const [mode, awal] of [['santai', 5], ['gelut', 3]] as const) {
    assert.deepEqual([satu(mode, awal, 4).nyawa, satu(mode, awal, 4).garis], [awal + 1, 5], 'boleh melebihi nyawa awal')
    assert.equal(satu(mode, 9, 9).nyawa, 10); assert.equal(satu(mode, 10, 4).nyawa, 10, 'paling banyak 10')
    assert.equal(satu(mode, 1, 5).nyawa, 1); assert.equal(satu(mode, 1, 9).nyawa, 2)
  }
})
