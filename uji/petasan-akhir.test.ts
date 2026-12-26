import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { bahayaSempit, lingkarTutup, lintasan, susunLewat } from '../publik/perang-petasan/akhir.js'
// @ts-expect-error berkas peramban tanpa tipe
import { pagar } from '../publik/perang-petasan/aturan.js'
// @ts-expect-error berkas peramban tanpa tipe
import { jalankanRobot, padat } from '../publik/perang-petasan/ronde.js'
import { bom, di, jenis, lanjut, ronde, tumpuk } from './petasan-bantu.ts'

const tiga = () => { const S = ronde(['paket', 'horeg', 'pelari']); di(S, 0, 7, 5); di(S, 1, 7, 4); di(S, 2, 7, 6); return S }
const gugurkan = (S: any, i: number) => { S.R[i].hp = 10; bom(S, Math.floor(S.R[i].x), Math.floor(S.R[i].z), { pemilik: (i + 1) % S.R.length, jangkauan: 0 }); return lanjut(S, 0.1) }
const pinggir = (R: any) => R.x < 0 || R.x > 15 || R.z < 0 || R.z > 11

test('lingkar menutup di detik 123, 135, 147, 159 dan menyisakan 7 x 3', () => {
  const S = tiga()
  for (const [t, n] of [[123, 1], [135, 2], [147, 3], [159, 4]]) { S.t = t - 0.12; lanjut(S, 0.05); assert.equal(S.sempit, n - 1, `sebelum ${t}`); const K = lanjut(S, 0.1); assert.equal(S.sempit, n); assert.equal(jenis(K, 'sempit')[0].lingkar, n) }
  let sisa = 0; for (let z = 0; z < 11; z++) for (let x = 0; x < 15; x++) if (!lingkarTutup(x, z)) sisa++
  assert.equal(sisa, 21); assert.equal(padat(S, 0)(3, 5), true); assert.equal(padat(S, 0)(4, 4), pagar(4, 4, 'gudang'))
})
test('lantai lingkar menyala 3 detik sebelum menutup', () => {
  const S = tiga(); S.t = 119.8; assert.equal(bahayaSempit(S).length, 0); S.t = 121; assert.equal(bahayaSempit(S).length, 15 * 11 - 13 * 9)
})
test('yang tertutup kehilangan 35 HP menembus armor dan kebal, lalu terdorong ke dalam', () => {
  const S = tiga(); di(S, 0, 0, 5); Object.assign(S.R[0], { armor: true, kebal: 2, lari: 2 }); S.t = 122.98; lanjut(S, 0.05)
  assert.equal(S.R[0].hp, 65); assert.equal(S.R[0].armor, true); assert.equal(lingkarTutup(Math.floor(S.R[0].x), Math.floor(S.R[0].z)) === 1, false)
  assert.equal(pagar(Math.floor(S.R[0].x), Math.floor(S.R[0].z), 'gudang'), false)
})
test('petasan, item, tameng, klon, dan tumpukan di lingkar tertutup hilang', () => {
  const S = tiga(); bom(S, 0, 0, { sisa: 9 }); S.item.push([14, 0, 'hp5']); S.tameng.push({ kx: 0, kz: 4, pemilik: 0, sisa: 9 }); S.klon.push({ pemilik: 0, x: 0.5, z: 8.5, hadap: 0, sisa: 0 }); tumpuk(S, 0, 2); S.pisang.push([0, 6])
  S.t = 122.98; lanjut(S, 0.05); assert.deepEqual([S.bom.length, S.item.length, S.tameng.length, S.klon.length, S.pisang.length, S.tumpuk[30]], [0, 0, 0, 0, 0, 0])
})
test('yang gugur pindah ke pinggir, bergerak di sana, pisang jatuh 2 kotak dari tepi, jeda 8 detik', () => {
  const S = tiga(); di(S, 0, 0, 5); gugurkan(S, 0); assert.ok(pinggir(S.R[0])); assert.equal(S.R[0].x, -0.5)
  for (let k = 0; k < 10; k++) jalankanRobot(S, 0, { x: 1, z: 0 }, 0.05); assert.equal(S.R[0].x, -0.5, 'tidak bisa masuk arena')
  const K = lanjut(S, 0.05, [{ pisang: true }]); assert.deepEqual(S.pisang, [[1, 5]]); assert.equal(jenis(K, 'pisang').length, 1); assert.equal(S.R[0].pisangJeda, 8)
  lanjut(S, 0.05, [{ pisang: true }]); assert.equal(S.pisang.length, 1)
  for (let k = 0; k < 20; k++) jalankanRobot(S, 0, { x: 0, z: 1 }, 0.05); assert.ok(S.R[0].z > 8 && S.R[0].x === -0.5)
})
test('menginjak pisang: lambat 1 detik, pisangnya hilang', () => {
  const S = tiga(); S.pisang.push([7, 4]); const K = lanjut(S, 0.05); assert.equal(S.R[1].lambat, 1); assert.equal(S.pisang.length, 0); assert.equal(jenis(K, 'terpeleset')[0].i, 1)
})
test('terakhir bertahan menang; yang gugur belakangan peringkatnya lebih baik', () => {
  const S = tiga(); gugurkan(S, 2); assert.equal(S.selesai, null); const K = gugurkan(S, 1)
  assert.deepEqual(S.selesai.urutan, [{ i: 0, peringkat: 1 }, { i: 1, peringkat: 2 }, { i: 2, peringkat: 3 }]); assert.equal(jenis(K, 'selesai').length, 1)
  assert.deepEqual(lanjut(S, 1), [])
})
test('waktu habis: HP terbanyak, lalu paling sering mengenai, lalu seri', () => {
  const S = tiga(); S.sempit = 4; Object.assign(S.R[0], { hp: 50, kena: 1 }); Object.assign(S.R[1], { hp: 80 }); Object.assign(S.R[2], { hp: 50, kena: 2 }); S.t = 179.98; lanjut(S, 0.05)
  assert.deepEqual(S.selesai.urutan, [{ i: 1, peringkat: 1 }, { i: 2, peringkat: 2 }, { i: 0, peringkat: 3 }])
  const T = tiga(); T.sempit = 4; T.t = 179.98; lanjut(T, 0.05); assert.deepEqual(T.selesai.urutan.map((u: any) => u.peringkat), [1, 1, 1])
})
test('dua terakhir gugur pada detak yang sama memakai aturan yang sama', () => {
  const S = ronde(['paket', 'horeg']); di(S, 0, 0, 0); di(S, 1, 2, 0); S.R[0].hp = 20; S.R[1].hp = 30; bom(S, 1, 0, { pemilik: 0 }); lanjut(S, 0.1)
  assert.deepEqual(S.selesai.urutan, [{ i: 1, peringkat: 1 }, { i: 0, peringkat: 2 }])
})
test('lintasan motor hanya baris atau kolom tanpa pagar', () => {
  for (const a of ['gudang', 'horeg', 'cfd', 'jajanan']) { const L = lintasan(a); assert.ok(L.length >= 2); for (const { sumbu, lajur } of L) for (let j = 0; j < (sumbu === 'x' ? 15 : 11); j++) assert.equal(sumbu === 'x' ? pagar(j, lajur, a) : pagar(lajur, j, a), false) }
})
test('motor lewat tiap sekitar 30 detik', () => {
  const L = susunLewat('gudang', 7, 180); assert.equal(L.length, 5); L.forEach((w: any, n: number) => assert.ok(Math.abs(w.t - 30 * (n + 1)) <= 3, `${w.t}`))
})
test('motor: aba-aba 2 detik, menggeser 2 kotak tanpa melukai', () => {
  const S = tiga(); di(S, 0, 3, 0); bom(S, 8, 0, { sisa: 30 }); tumpuk(S, 10, 0); S.lewat = [{ t: 10, sumbu: 'x', lajur: 0, arah: 1 }]
  S.t = 7.9; assert.equal(jenis(lanjut(S, 0.05), 'abaLewat').length, 0); assert.equal(jenis(lanjut(S, 0.1), 'abaLewat').length, 1); assert.equal(S.R[0].x, 3.5)
  S.t = 9.98; const K = lanjut(S, 0.05); assert.equal(jenis(K, 'lewat').length, 1); assert.equal(S.R[0].x, 5.5); assert.equal(S.R[0].hp, 100); assert.equal(S.bom[0].x, 9.5); assert.equal(S.lewat.length, 0)
})
