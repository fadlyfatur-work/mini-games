import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { pilihGerak } from '../publik/perang-petasan/tampil.js'

const R = (o = {}) => ({ hidup: true, lari: 0, pulih: 0, lambat: 0, ...o })
const nama = (r: any, b: any, w: number) => pilihGerak(r, b, w).nama

test('gugur mengalahkan semua gerakan, lalu selesai sesudah 2 detik', () => {
  const b = { gugur: 10, kena: 10, taruh: 10, jalan: true, skill: { nama: 'gelombang', w: 10 } }
  assert.deepEqual(pilihGerak(R({ hidup: false, lari: 1, pulih: 1 }), b, 10.5), { nama: 'gugur', t: 0.5 })
  assert.equal(nama(R({ hidup: false }), b, 12.1), 'jalan'); assert.equal(nama(R({ hidup: false }), {}, 5), 'diam')
  assert.equal(nama(R({ hidup: false }), { pisang: 20 }, 20.3), 'pisang')
})
test('kena mengalahkan jalan; sesudah 1,2 detik kembali jalan', () => {
  assert.equal(nama(R(), { kena: 4, jalan: true }, 4.5), 'kena'); assert.equal(nama(R(), { kena: 4, jalan: true }, 5.3), 'jalan')
})
test('diam bila tidak bergerak', () => { assert.equal(nama(R(), {}, 3), 'diam'); assert.equal(nama(R(), { jalan: false, kena: 0 }, 3), 'diam') })
test('urutan: ditarik, terpeleset, kena, skill, aksi, jalan', () => {
  const b: any = { ditarik: 1, terpeleset: 1, kena: 1, skill: { nama: 'gelombang', w: 1 }, taruh: 1, jalan: true }
  for (const [kunci, mau] of [[null, 'ditarik'], ['ditarik', 'terpeleset'], ['terpeleset', 'kena'], ['kena', 'gelombang'], ['skill', 'taruh'], ['taruh', 'jalan']] as const) { if (kunci) delete b[kunci]; assert.equal(nama(R(), b, 1.2), mau) }
})
test('aksi yang paling baru yang dipakai', () => assert.equal(nama(R(), { taruh: 5, ambil: 5.2 }, 5.3), 'ambil'))
test('lari kebal dan healing mengikuti pewaktu robot', () => {
  assert.deepEqual(pilihGerak(R({ lari: 1.5 }), { jalan: true }, 9), { nama: 'kebal', t: 1 })
  assert.deepEqual(pilihGerak(R({ pulih: 0.5 }), {}, 9), { nama: 'pulih', t: 1.5 })
  const sesudah = pilihGerak(R(), { pulih: 9 }, 9.1); assert.equal(sesudah.nama, 'pulih'); assert.ok(Math.abs(sesudah.t - 2.15) < 1e-9)
  assert.equal(nama(R(), { pulih: 9 }, 10), 'diam')
})
test('bertukar tempat memakai bagian akhir gerakan klon', () => {
  const g = pilihGerak(R(), { tukar: 3, skill: { nama: 'klon', w: 0 } }, 3.1); assert.equal(g.nama, 'klon'); assert.ok(g.t > 3 && g.t < 3.2)
})
test('tameng hanya sebentar supaya robot bisa berjalan selagi kotaknya berdiri', () => {
  assert.equal(nama(R(), { skill: { nama: 'tameng', w: 0 }, jalan: true }, 0.5), 'tameng'); assert.equal(nama(R(), { skill: { nama: 'tameng', w: 0 }, jalan: true }, 1), 'jalan')
})
test('lambat menggantikan jalan dan diam; pemenang berjoget', () => {
  assert.equal(nama(R({ lambat: 1 }), { jalan: true }, 2), 'lambat'); assert.equal(nama(R(), { menang: 7, kena: 7, jalan: true }, 7.5), 'menang')
})
