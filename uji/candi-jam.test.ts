import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { jamHp } from '../publik/adu-candi/jam.js'

test('timer HP: menit:detik, merah berkedip mulai 1 menit atau saat Genderang, makin cepat 30 detik, bergetar 10 detik', () => {
  assert.deepEqual(jamHp(600_000, false), { teks: '10:00', tingkat: '' })
  assert.deepEqual(jamHp(61_000, false), { teks: '1:01', tingkat: '' })
  assert.deepEqual(jamHp(420_000, true), { teks: '7:00', tingkat: 'genting' })
  assert.deepEqual(jamHp(60_000, false), { teks: '1:00', tingkat: 'genting' })
  assert.deepEqual(jamHp(30_000, false), { teks: '0:30', tingkat: 'dekat' })
  assert.deepEqual(jamHp(9_200, true), { teks: '0:10', tingkat: 'akhir' })
  assert.deepEqual(jamHp(-5, false), { teks: '0:00', tingkat: 'akhir' })
})
