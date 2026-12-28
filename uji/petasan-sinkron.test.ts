import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error berkas peramban tanpa tipe
import { gerak, muncul } from '../publik/perang-petasan/aturan.js'
// @ts-expect-error berkas peramban tanpa tipe
import { buatJam, buatJejak, buatPrediksi, putarHalus } from '../publik/perang-petasan/sinkron.js'

const jarak = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)

test('server sepakat walau terlambat', () => {
  const TELAT = 6, P = buatPrediksi(muncul(0)), keServer: [number, number, any][] = [], keHP: [number, any, number, number][] = []
  const S = { r: muncul(0), no: 0, lama: 0, m: { x: 0, z: 0 } }, arah: Record<number, any> = { 0: { x: 1, z: 0 }, 20: { x: 0, z: 1 }, 40: { x: -1, z: 0 } }
  let no = 0, terbesar = 0, terjauh = 0
  for (let t = 0; t < 60; t++) {
    if (arah[t]) { P.ubah(++no, arah[t]); keServer.push([t + TELAT, no, arah[t]]) }
    terjauh = Math.max(terjauh, jarak(P.maju(0.05), muncul(0)))
    while (keServer[0]?.[0] === t) { const [, n, m] = keServer.shift()!; S.no = n; S.m = m; S.lama = 0 }
    S.r = gerak(S.r, S.m, 0.05); S.lama += 0.05; keHP.push([t + TELAT, S.r, S.no, S.lama])
    while (keHP[0]?.[0] === t) { const [, r, n, lama] = keHP.shift()!; P.terima(r, n, lama); terbesar = Math.max(terbesar, P.koreksi()) }
  }
  assert.ok(terbesar < 0.05, `koreksi terbesar ${terbesar}`)
  assert.ok(terjauh > 0.5, 'robot tidak bergerak')
})

test('server menolak', () => {
  const P = buatPrediksi(muncul(0)); P.ubah(1, { x: 1, z: 0 }); P.maju(0.2); P.ubah(2, { x: 0, z: 0 })
  for (let i = 0; i < 30; i++) { P.terima(muncul(0), 2, 0); P.maju(0.05) }
  assert.ok(jarak(P.robot(), muncul(0)) < 0.05)
})

test('selisih jauh langsung pindah', () => {
  const P = buatPrediksi(muncul(0)); P.terima(muncul(1), 0, 0)
  assert.deepEqual(P.robot(), muncul(1))
})

test('koreksi ditampilkan sedikit demi sedikit, tanpa loncatan', () => {
  const P = buatPrediksi({ x: 2.5, z: 0.5, hadap: 0 }, (r: any) => r)   // tanpa gerak: yang terlihat hanya penghalusannya
  P.terima({ x: 2, z: 0.5, hadap: 0 }, 0, 0); assert.equal(P.robot().x, 2.5, 'tidak boleh meloncat saat pesan datang')
  let dulu = 2.5
  for (let i = 0; i < 10; i++) { const x = P.maju(0.016).x; assert.ok(x < dulu && dulu - x < 0.12, `langkah ${i}: ${dulu} -> ${x}`); dulu = x }
})

test('keadaan basi diabaikan', () => {
  const P = buatPrediksi(muncul(0)); P.ubah(1, { x: 1, z: 0 }); P.maju(0.1); P.ubah(2, { x: 1, z: 0 }); P.maju(0.1); P.terima(P.robot(), 2, 0.1)
  const sebelum = P.robot(); P.terima(muncul(1), 1, 0.1)
  assert.deepEqual(P.robot(), sebelum)
})

test('jejak di tengah', () => {
  const J = buatJejak(); J.tambah(1, { x: 1, z: 0.5, hadap: 0 }); J.tambah(1.1, { x: 2, z: 0.5, hadap: 0 })
  assert.ok(Math.abs(J.di(1.15).x - 1.5) < 1e-6)
})

test('jejak habis menahan posisi terakhir', () => {
  const J = buatJejak(); assert.equal(J.di(1), null); J.tambah(1, { x: 1, z: 0.5, hadap: 0 }); J.tambah(1.1, { x: 2, z: 0.5, hadap: 0 })
  assert.equal(J.di(5).x, 2); assert.equal(J.di(0).x, 1)
})

test('arah hadap dihaluskan lewat jalan terpendek', () => {
  const J = buatJejak(0); J.tambah(0, { x: 1, z: 1, hadap: 3 }); J.tambah(1, { x: 1, z: 1, hadap: -3 })
  assert.ok(Math.abs(J.di(0.5).hadap) > 3)
})

test('jam mengikuti pesan yang paling cepat sampai', () => {
  const J = buatJam(); J.terima(100, 10); assert.equal(J.kini(10.5), 100.5)
  J.terima(100.05, 10.25); assert.ok(Math.abs(J.kini(10.25) - 100.249) < 0.002, 'pesan yang tersendat tidak memundurkan jam')
  J.terima(100.6, 10.55); assert.equal(J.kini(10.55), 100.6)
})

test('prediksi memakai fungsi jalan yang diberikan', () => {
  const jalan = (r: any, m: any, dt: number) => ({ x: r.x + m.x * dt * 10, z: r.z, hadap: r.hadap })
  const P = buatPrediksi({ x: 1, z: 1, hadap: 0 }, jalan)
  P.ubah(1, { x: 1, z: 0 }); assert.ok(Math.abs(P.maju(0.1).x - 2) < 1e-9)
  // server baru menjalankan 0,04 detik dari masukan itu: sisanya diputar ulang dengan fungsi yang sama
  P.terima({ x: 1.4, z: 1, hadap: 0 }, 1, 0.04); assert.ok(Math.abs(P.robot().x - 2) < 1e-9); assert.ok(P.koreksi() < 1e-9)
})

test('nomor urut server sudah berjalan dari ronde sebelumnya', () => {
  const P = buatPrediksi(muncul(0))
  P.terima(muncul(0), 7, 0.1)   // server masih mencatat masukan ke-7, HP belum mengirim apa pun di ronde ini
  assert.ok(jarak(P.maju(0.05), muncul(0)) < 1e-9)
  P.ubah(8, { x: 1, z: 0 }); assert.ok(P.maju(0.12).x > muncul(0).x + 0.3)
})

// pesan server tiap 50 ms yang tibanya tidak rata, lalu digambar 60 kali sedetik
function lewatJaringan(dasar: number, goyang: number, sendat: number) {
  let benih = 7; const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647
  const J = buatJam(), T = buatJejak(), antre: { tiba: number, w: number }[] = []
  for (let n = 0, tiba = 0; n < 400; n++) { const w = n * 0.05; tiba = Math.max(tiba, w + dasar + acak() * goyang + (acak() < sendat ? 0.15 : 0)); antre.push({ tiba, w }) }
  let lalu: number | null = null, macet = 0, total = 0
  for (let t = 1; t < 18; t += 1 / 60) {
    while (antre.length && antre[0].tiba <= t) { const m = antre.shift()!; J.terima(m.w, m.tiba); T.tambah(m.w, { x: m.w * 3, z: 0, hadap: 0 }) }
    const p = T.di(J.kini(t), J.tunda(t))
    if (lalu !== null && t > 5) { total++; if (p.x - lalu < 0.01) macet++ }
    lalu = p.x
  }
  return { macet: macet / total, tunda: J.tunda(18) }
}
test('robot lain tidak tersendat di WiFi atau internet yang tidak rata', () => {
  for (const [dasar, goyang, sendat] of [[0.02, 0.04, 0.02], [0.03, 0.08, 0.04], [0.08, 0.06, 0.04]]) assert.ok(lewatJaringan(dasar, goyang, sendat).macet < 0.02, `${goyang}: ${lewatJaringan(dasar, goyang, sendat).macet}`)
})
test('jaringan yang rata tidak menambah keterlambatan', () => assert.ok(lewatJaringan(0.003, 0.002, 0).tunda <= 0.11))

test('badan berputar cepat tetapi tidak seketika, lewat arah terpendek', () => {
  const satu = putarHalus(0, Math.PI / 2, 1 / 60); assert.ok(satu > 0.2 && satu < 1.2, `${satu}`)
  let a = 0; for (let n = 0; n < 12; n++) a = putarHalus(a, Math.PI / 2, 1 / 60); assert.ok(Math.abs(a - Math.PI / 2) < 0.1, `${a}`)
  assert.ok(Math.abs(putarHalus(3, -3, 1 / 60)) > 3, 'harus lewat belakang, bukan lewat nol')
})
