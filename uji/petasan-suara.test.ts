import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { buatSimak, robotBaru } from '../publik/perang-petasan/simak.js'
// @ts-expect-error berkas peramban tanpa tipe
import { BUNYI, PILIHAN, SKILL_ROBOT } from '../publik/perang-petasan/suara.js'
import { bom, di, lanjut, ronde, tumpuk } from './petasan-bantu.ts'

// pilihan pemilik permainan, disalin dari docs/contoh-suara-petasan.html
const DIPILIH: Record<string, string> = {
  A: 'ledak rantai ambil pulih kena tarik paket-skill paket-tema pelari-skill pelari-tema mancing-skill mancing-tema',
  B: 'tombol pilih taruh armor sempit tembok motor akhir seri horeg-skill horeg-tema streamer-skill streamer-tema',
  C: 'mulai jalan lempar sumbu hancur tendang lambat pisang gugur tumbuh menang musik musik-akhir pendaki-skill pendaki-tema',
}
const id = (h: { bunyi: { id: string }[] }) => h.bunyi.map(b => b.id)
const main = (S: any, kejadian: any[] = []) => ({ fase: 'main', S, kejadian })

test('tiap bunyi memakai arah yang dipilih dan bisa dimainkan', () => {
  const harus = Object.entries(DIPILIH).flatMap(([h, s]) => s.split(' ').map(k => [k, h]))
  assert.equal(harus.length, 40)
  assert.deepEqual(PILIHAN, { ...Object.fromEntries(harus), langkah: 'C' })
  for (const [k] of harus) if (!k.startsWith('musik') && !k.endsWith('-tema')) assert.equal(typeof BUNYI[k], 'function', k)
  assert.deepEqual(Object.keys(SKILL_ROBOT).sort(), ['mancing', 'horeg', 'paket', 'pelari', 'pendaki', 'streamer'].sort())
})

test('TV: petasan ditaruh, sumbu menyala, lalu meledak dan sumbunya berhenti', () => {
  const S = ronde(), simak = buatSimak(); simak(main(S))
  const K = lanjut(S, 0.05, [{ petasan: { arah: null } }]), awal = simak(main(S, K))
  assert.deepEqual(id(awal).sort(), ['sumbu', 'taruh']); const kunci = awal.bunyi.find((b: any) => b.id === 'sumbu').kunci
  const akhir = simak(main(S, lanjut(S, 3.1)))
  assert.ok(id(akhir).includes('ledak')); assert.deepEqual(akhir.henti, [kunci])
})

test('TV: dua ledakan sekaligus berbunyi berantai, tumpukan hancur ikut berbunyi', () => {
  const S = ronde(), simak = buatSimak(); tumpuk(S, 0, 1); di(S, 0, 8, 8); di(S, 1, 10, 8); simak(main(S))
  bom(S, 0, 0); bom(S, 1, 0); simak(main(S))
  const h = simak(main(S, lanjut(S, 0.1)))
  assert.ok(id(h).includes('rantai') && !id(h).includes('ledak')); assert.ok(id(h).includes('hancur'))
})

test('HP hanya berbunyi untuk kejadian miliknya sendiri', () => {
  const S = ronde(), saya = buatSimak({ aku: 0 }), lain = buatSimak({ aku: 1 }), tv = buatSimak()
  const K = [{ jenis: 'taruh', i: 0 }, { jenis: 'ambil', i: 0, item: 'sepatu' }, { jenis: 'kena', i: 0 }, { jenis: 'ledakan', pemilik: 0 }]
  assert.deepEqual(id(saya(main(S, K))), ['taruh', 'ambil', 'kena'])
  assert.deepEqual(id(lain(main(S, K))), [])
  assert.deepEqual(id(tv(main(S, K))), ['ledak', 'taruh'])
})

test('item HP berbunyi pulih, gugur menggantikan bunyi kena', () => {
  const S = ronde(), saya = buatSimak({ aku: 0 })
  assert.deepEqual(id(saya(main(S, [{ jenis: 'ambil', i: 0, item: 'hp10' }]))), ['pulih'])
  assert.deepEqual(id(saya(main(S, [{ jenis: 'kena', i: 0 }, { jenis: 'gugur', i: 0 }]))), ['gugur'])
})

test('skill memakai bunyi robot pemakainya', () => {
  const S = ronde(['mancing', 'horeg']), tv = buatSimak(), hp = buatSimak({ aku: 1 })
  const K = [{ jenis: 'skill', i: 1, nama: 'gelombang' }]
  assert.deepEqual(id(tv(main(S, K))), ['horeg-skill']); assert.deepEqual(id(hp(main(S, K))), ['horeg-skill'])
})

test('hitung mundur sekali, musik ronde lalu musik menit terakhir, aba 30 detik sekali', () => {
  const S = ronde(), tv = buatSimak()
  assert.deepEqual(id(tv({ fase: 'hitung', S })), ['mulai']); assert.deepEqual(id(tv({ fase: 'hitung', S })), [])
  assert.equal(tv(main(S)).musik, 'musik')
  S.t = 121; assert.equal(tv(main(S)).musik, 'musik-akhir')
  S.t = 150.5; assert.ok(id(tv(main(S))).includes('akhir')); assert.ok(!id(tv(main(S))).includes('akhir'))
  assert.equal(tv({ fase: 'hasil', S }).musik, null)
  assert.equal(buatSimak({ aku: 0 })(main(S)).musik, null, 'HP tidak memutar musik')
})

test('arena: aba menyempit sekali, tembok jatuh, motor lewat, tunas tumbuh', () => {
  const S = ronde(), tv = buatSimak(); di(S, 0, 7, 5); di(S, 1, 9, 5); tv(main(S))
  S.t = 120.1; assert.ok(id(tv(main(S))).includes('sempit')); assert.ok(!id(tv(main(S))).includes('sempit'))
  assert.deepEqual(id(tv(main(S, [{ jenis: 'sempit', lingkar: 1 }, { jenis: 'abaLewat' }]))), ['tembok', 'motor'])
  S.tunas.push({ kx: 5, kz: 5, sisa: 2 }); assert.ok(id(tv(main(S))).includes('tumbuh')); assert.ok(!id(tv(main(S))).includes('tumbuh'))
})

test('akhir ronde: menang atau seri, dan tema juara di TV', () => {
  const S = ronde(['paket', 'horeg'])
  const menang = [{ jenis: 'selesai', urutan: [{ i: 1, peringkat: 1 }, { i: 0, peringkat: 2 }] }]
  assert.deepEqual(id(buatSimak()(main(S, menang))), ['menang', 'horeg-tema'])
  assert.deepEqual(id(buatSimak({ aku: 1 })(main(S, menang))), ['menang'])
  assert.deepEqual(id(buatSimak({ aku: 0 })(main(S, menang))), [])
  const seri = [{ jenis: 'selesai', urutan: [{ i: 0, peringkat: 1 }, { i: 1, peringkat: 1 }] }]
  assert.deepEqual(id(buatSimak()(main(S, seri))), ['seri']); assert.deepEqual(id(buatSimak({ aku: 0 })(main(S, seri))), ['seri'])
})

test('tema diputar saat pemain (bukan bot) memilih robot', () => {
  const lama = [{ robot: null }, { robot: 'paket' }]
  assert.equal(robotBaru(lama, [{ robot: 'horeg' }, { robot: 'paket' }]), 'horeg')
  assert.equal(robotBaru(lama, [{ robot: null }, { robot: 'paket' }, { robot: 'pelari', bot: true }]), null)
})

test('ronde selesai: musik diam walau fase belum berganti, supaya tema juara tidak terpotong', () => {
  const S = ronde(), tv = buatSimak(); assert.equal(tv(main(S)).musik, 'musik')
  S.selesai = { urutan: [] }; assert.equal(tv(main(S)).musik, null)
})
