import test from 'node:test'
import assert from 'node:assert/strict'
import { Ronde, pengacak, RONDE, TAHAN, ABA, JEDA_AMAN, type Mode, type Tokoh, type Kabar } from '../src/adu-candi/ronde.ts'
import { aksiBot, jedaBot, langkahBot, terapkan } from '../src/adu-candi/bot.ts'
import { mejaBaru } from '../publik/adu-candi/meja.js'
import { muat, terisi } from '../publik/adu-candi/papan.js'

const nol = () => 0
const r = (mode: Mode = 'santai', ...tokoh: Tokoh[]) => new Ronde({ mode, tokoh: tokoh.length ? tokoh : ['bondowoso', 'bondowoso', 'bondowoso', 'bondowoso'], biji: 1 })
const l = (garis: number, kombo = 0) => ({ meja: mejaBaru(nol, 'gelut'), garis, kombo, pusaka: false })   // 3 nyawa: sah di kedua mode
const kena = <K extends { t: string }>(k: K[]) => k.filter(x => x.t === 'kena')

test('pop-up di layar korban menahan serangan susulan sampai ditutup atau habis waktunya', () => {
  const siap = () => { const g = r('santai', 'jonggrang', 'bondowoso'); g.bisaDitahan = () => true; g.lapor(0, l(2)); g.pemain[0].cakra = 100; g.skill(0); g.kirim(0, 1); return g }
  const g = siap(); assert.equal(kena(g.maju(5000)).length, 0); g.usaiSorot(1); assert.equal(kena(g.maju(1999)).length, 0); assert.equal(kena(g.maju(1)).length, 1)
  const h = siap(); assert.equal(kena(h.maju(TAHAN + 1999)).length, 0); assert.equal(kena(h.maju(1)).length, 1)
})
test('kartu yang tiba bersamaan menahan puing di belakangnya, dan bot tidak pernah ditahan', () => {
  const antre = (jenis: 'santet' | 'puing') => ({ sisa: 10, dari: 0, jenis, n: 2, roboh: 0, pantulan: false })
  for (const [orang, tiba] of [[true, ['santet']], [false, ['santet', 'puing']]] as const) {
    const g = r('santai', 'bondowoso', 'bondowoso'); g.bisaDitahan = () => orang; g.pemain[1].antre.push(antre('santet'), antre('puing'))
    assert.deepEqual(kena(g.maju(10)).map(x => (x as unknown as { jenis: string }).jenis), tiba)
    if (orang) { g.usaiSorot(1); assert.equal(kena(g.maju(ABA - 1)).length, 0, 'tidak ada sela setelah pop-up ditutup'); assert.equal(kena(g.maju(1)).length, 1) }
  }
})
test('puing, cakra, candi, dan robohan menurut jumlah garis', () => {
  for (const [garis, puing, cakra, roboh] of [[1, 1, 10, 0], [2, 2, 20, 0], [3, 4, 30, 0], [4, 8, 40, 3]]) {
    const g = r(); g.lapor(0, l(garis)); const p = g.pemain[0]
    assert.deepEqual([p.simpanan, p.cakra, p.candi, p.roboh], [puing, cakra, garis, roboh])
  }
})
test('kombo menambah 2 puing pada ke-2 dan ke-3, lalu 4', () => {
  for (const [kombo, puing] of [[1, 1], [2, 3], [3, 3], [4, 5]]) { const g = r(); g.lapor(0, l(1, kombo)); assert.equal(g.pemain[0].simpanan, puing, 'kombo ' + kombo); assert.equal(g.pemain[0].cakra, 10) }
})
test('simpanan paling banyak 8 dan cakra paling banyak 100', () => {
  const g = r('gelut'); for (let i = 0; i < 4; i++) g.lapor(0, l(4)); assert.equal(g.pemain[0].simpanan, 8); assert.equal(g.pemain[0].cakra, 100)
})
test('kiriman puing datang setelah aba-aba 2 detik', () => {
  const g = r(); g.lapor(0, l(2)); const a = g.kirim(0, 1)
  assert.equal(a[0].t, 'awas'); assert.equal(a[0].ke, 1); assert.equal(g.pemain[0].simpanan, 0)
  assert.equal(g.berikut() <= 2000, true); assert.equal(kena(g.maju(1999)).length, 0)
  const k = kena(g.maju(1))[0] as unknown as { ke: number; jenis: string; n: number }
  assert.deepEqual([k.ke, k.jenis, k.n], [1, 'puing', 2])
})
test('sasar raja: pemilik candi tertinggi tunggal menerima 2 puing lebih', () => {
  const g = r(); g.lapor(1, l(3)); g.lapor(0, l(1)); g.kirim(0, 1); assert.equal(g.pemain[1].antre[0].n, 3)
  const h = r(); h.lapor(1, l(1)); h.lapor(0, l(1)); h.kirim(0, 1); assert.equal(h.pemain[1].antre[0].n, 1)
})
test('garis yang dihapus saat diaba-abakan mengurangi puing yang menunggu', () => {
  const g = r(); g.lapor(0, l(3)); g.kirim(0, 1); g.lapor(1, l(2))
  assert.equal(g.pemain[1].antre[0].n, 2); assert.equal(g.pemain[1].simpanan, 0)
  g.lapor(1, l(3)); assert.equal(g.pemain[1].antre.length, 0); assert.equal(g.pemain[1].simpanan, 2)
})
test('robohan tidak menembus tingkat yang sudah selesai', () => {
  for (const [mode, awal, akhir] of [['santai', 9, 8], ['gelut', 16, 15], ['santai', 2, 0]] as [Mode, number, number][]) {
    const g = r(mode); g.lapor(0, l(4)); g.pemain[1].candi = awal; g.kirim(0, 1); g.maju(2000); assert.equal(g.pemain[1].candi, akhir, `${mode} ${awal}`)
  }
})
test('kiriman yang tidak sah diabaikan tanpa menghilangkan simpanan', () => {
  const g = r(); g.lapor(0, l(2))
  assert.deepEqual(g.kirim(0, 0), []); assert.deepEqual(g.kirim(0, 9), []); assert.deepEqual(g.kirim(9, 0), [])
  g.pemain[1].meja = { ...g.pemain[1].meja, gugur: true }; assert.deepEqual(g.kirim(0, 1), []); assert.equal(g.pemain[0].simpanan, 2)
  g.menang = 2; assert.deepEqual(g.kirim(0, 3), []); assert.equal(g.pemain[0].simpanan, 2)
})
test('laporan rusak diabaikan', () => {
  const g = r()
  for (const rusak of [{ ...l(1), meja: { ...mejaBaru(nol), papan: 'abc' } }, l(-1), l(19), l(1.5), { ...l(1), meja: null as never }, null as never]) assert.deepEqual(g.lapor(0, rusak), [])
  assert.equal(g.pemain[0].candi, 0)
})
test('candi mencapai target langsung menang', () => {
  const g = r('santai'); g.pemain[0].candi = 29; const k = g.lapor(0, l(1)); assert.equal(g.menang, 0); assert.equal(k.at(-1)!.t, 'usai')
  const h = r('gelut'); h.pemain[0].candi = 29; h.lapor(0, l(1)); assert.equal(h.menang, null)
})
test('tinggal satu pemain: ia menang', () => {
  const g = r('santai', 'arok', 'arok', 'arok'); const gugur = () => ({ ...l(0), meja: { ...mejaBaru(nol), gugur: true } })
  g.lapor(0, gugur()); assert.equal(g.menang, null); g.lapor(2, gugur()); assert.equal(g.menang, 1)
})
test('waktu habis: candi tertinggi, lalu papan paling sedikit terisi, lalu seri', () => {
  const g = r(); g.pemain[2].candi = 5; g.maju(599_999); assert.equal(g.menang, null); g.maju(1); assert.equal(g.menang, 2)
  const h = r('santai', 'arok', 'arok'); h.pemain[0].meja = { ...h.pemain[0].meja, papan: 'aa'.padEnd(80, '.') }; h.pemain[1].meja = { ...h.pemain[1].meja, papan: 'a'.padEnd(80, '.') }; assert.ok(terisi(h.pemain[0].meja.papan) > 1); h.maju(600_000); assert.equal(h.menang, 1)
  const s = r('santai', 'arok', 'arok'); s.maju(600_000); assert.equal(s.menang, 'seri')
})

const penuh = (g: Ronde, p: number) => { g.pemain[p].cakra = 100 }
const pusaka = () => ({ ...l(0), pusaka: true })
const empat = (mode: Mode = 'gelut') => r(mode, 'gajahmada', 'jonggrang', 'arok', 'shima')

test('skill hanya saat cakra penuh, lalu cakra kembali 0', () => {
  const g = empat(); g.pemain[0].cakra = 90; assert.deepEqual(g.skill(0), [])
  penuh(g, 0); assert.equal(g.skill(0)[0].t, 'skill'); assert.equal(g.pemain[0].cakra, 0); assert.equal(g.pemain[0].kebal, 10_000)
})
test('pasukan jin mengosongkan papan sendiri, kokok palsu menguras cakra lawan', () => {
  const g = r('santai', 'bondowoso', 'jonggrang'); penuh(g, 0); assert.deepEqual(kena(g.skill(0)).map(k => [k.ke, (k as unknown as { jenis: string }).jenis]), [[0, 'jin']])
  g.pemain[0].cakra = 70; penuh(g, 1); g.skill(1); assert.equal(g.pemain[0].cakra, 17, 'tinggal seperempat')
})
test('keris gandring: 6 ke lawan dan 2 ke diri, perlu sasaran sah', () => {
  const g = empat(); penuh(g, 2); assert.deepEqual(g.skill(2, 2), []); assert.equal(g.pemain[2].cakra, 100)
  g.skill(2, 1); assert.equal(g.pemain[1].antre[0].n, 6); assert.equal(g.pemain[2].antre[0].n, 2)
})
test('cetak biru butuh 3 bentuk yang sah', () => {
  const g = r('santai', 'gunadharma', 'arok'); penuh(g, 0); assert.deepEqual(g.skill(0, undefined, [1, 2]), []); assert.deepEqual(g.skill(0, undefined, [1, 2, 99]), [])
  assert.deepEqual((g.skill(0, undefined, [1, 2, 3])[0] as unknown as { balok: number[] }).balok, [1, 2, 3])
})
test('hukum kalingga memantulkan puing yang sedang diaba-abakan, sekali saja', () => {
  const g = r('santai', 'shima', 'shima'); g.lapor(0, l(2)); g.kirim(0, 1); penuh(g, 1); g.skill(1); const k = g.maju(2000)
  assert.equal(kena(k).length, 0); assert.equal(g.pemain[1].perisai, false)
  assert.deepEqual([g.pemain[0].antre[0].n, g.pemain[0].antre[0].pantulan, g.pemain[0].antre[0].dari], [2, true, 1])
  penuh(g, 0); g.skill(0); assert.deepEqual(kena(g.maju(2000)).map(x => x.ke), [0]); assert.equal(g.pemain[0].perisai, true)
})
test('sumpah palapa: kebal puing, kartu, dan kala selama 10 detik', () => {
  const g = empat(); penuh(g, 0); g.skill(0); g.pemain[0].candi = 20
  g.lapor(1, l(2)); g.kirim(1, 0); g.pemain[2].kartu = 'banjir'; g.pakaiKartu(2, 0); assert.equal(kena(g.maju(2000)).length, 0)
  g.pemain[3].kartu = 'kala'; g.pakaiKartu(3); assert.equal(g.pemain[0].candi, 20)
  g.maju(6300); g.maju(8000); g.lapor(1, l(2)); g.kirim(1, 0); assert.equal(kena(g.maju(2000)).length, 1)
})
test('kartu didapat dari batu pusaka, paling banyak satu', () => {
  const g = empat(); assert.deepEqual(g.pakaiKartu(1, 2), []); g.lapor(1, pusaka()); const k = g.pemain[1].kartu; assert.ok(['gunung', 'gempa', 'banjir', 'buto', 'santet', 'kala'].includes(k!))
  g.lapor(1, pusaka()); assert.equal(g.pemain[1].kartu, k)
})
test('kartu biasa datang setelah 2 detik ke satu lawan', () => {
  for (const [kartu, n, roboh, lama] of [['gunung', 0, 0, 6000], ['gempa', 0, 0, 0], ['banjir', 4, 0, 0], ['buto', 0, 3, 0], ['santet', 0, 0, 3000]] as const) {
    const g = empat(); g.pemain[1].candi = 20; g.pemain[0].kartu = kartu; assert.deepEqual(g.pakaiKartu(0, 0), []); assert.equal(g.pakaiKartu(0, 1)[0].t, 'awas'); assert.equal(g.pemain[0].kartu, null)
    const k = kena(g.maju(2000))[0] as unknown as { ke: number; jenis: string; n: number; roboh: number; lama: number }
    assert.deepEqual([k.ke, k.jenis, k.n, k.roboh, k.lama], [1, kartu, n, roboh, lama]); assert.equal(g.pemain[1].candi, 20 - roboh, kartu)
  }
})
test('amuk batara kala: semua lawan roboh, pemilik tidak, tingkat selesai tidak melindungi', () => {
  for (const [mode, min, maks] of [['gelut', 5, 10], ['santai', 3, 5]] as const) {
    const dapat = new Set<number>()
    for (let biji = 0; biji < 200; biji++) {
      const g = new Ronde({ mode, tokoh: ['arok', 'arok', 'arok', 'arok'], biji }); for (const p of g.pemain) p.candi = 16; g.pemain[0].kartu = 'kala'
      const k = g.pakaiKartu(0)[0] as unknown as { t: string; rontok: number[] }; assert.equal(k.t, 'kala'); assert.equal(g.pemain[0].candi, 16)
      for (const p of [1, 2, 3]) { const turun = 16 - g.pemain[p].candi; assert.equal(k.rontok[p], turun); assert.ok(turun >= min && turun <= maks, `${mode} ${turun}`); dapat.add(turun) }
    }
    assert.equal(dapat.size, maks - min + 1)
  }
})
test('waktu berhenti 6300 ms saat kala: jam dan aba-aba tidak berjalan, tombol ditolak', () => {
  const g = empat(); g.lapor(1, l(2)); g.kirim(1, 2); g.pemain[0].kartu = 'kala'; g.pakaiKartu(0); assert.equal(g.beku, 6300); assert.equal(g.berikut(), 6300)
  g.lapor(3, l(1)); assert.deepEqual(g.kirim(3, 2), []); assert.equal(g.pemain[3].simpanan, 1)
  assert.deepEqual(g.maju(6299), []); assert.equal(g.jam, 0); assert.equal(g.pemain[2].antre[0].sisa, 2000)
  assert.equal(kena(g.maju(1)).length, 0); assert.equal(g.beku, 0); assert.equal(kena(g.maju(2000)).length, 1); assert.equal(g.jam, 2000)
})
test('kala diundi paling banyak sekali per pemain per ronde', () => {
  let pertama = 0
  for (let biji = 0; biji < 100; biji++) {
    const g = new Ronde({ mode: 'gelut', tokoh: ['arok', 'arok'], biji }); let kala = 0
    for (let i = 0; i < 100; i++) { g.lapor(0, pusaka()); if (g.pemain[0].kartu === 'kala') kala++; g.pemain[0].kartu = null }
    assert.ok(kala <= 1, 'kala ' + kala); pertama += kala
  }
  assert.ok(pertama > 90)
})
test('genderang perang: lima jadwal di mode gelut, aba-aba 3 detik, lama 10 detik', () => {
  const g = r('gelut'); assert.equal(g.berikut(), 177_000); const a = g.maju(177_000); assert.equal(a[0].t, 'genderang'); assert.equal(g.genderang, false)
  g.maju(3000); assert.equal(g.genderang, true); g.maju(9999); assert.equal(g.genderang, true); g.maju(1); assert.equal(g.genderang, false)
  let n = 1; while (g.menang === null) n += g.maju(g.berikut()).filter(k => k.t === 'genderang').length; assert.equal(n, 5)
  const s = r('santai'); let ada = 0; while (s.menang === null) ada += s.maju(1000).filter(k => k.t === 'genderang').length; assert.equal(ada, 0)
})

test('bot mengambil posisi yang menyelesaikan garis dan tidak memberi langkah bila tidak ada', () => {
  const papan = '.'.repeat(70) + 'a'.repeat(8) + '..'
  assert.deepEqual(langkahBot({ ...mejaBaru(nol), papan, tiga: [1, null, null] }, nol), { slot: 0, x: 8, y: 7 })
  assert.equal(langkahBot({ ...mejaBaru(nol), tiga: [null, null, null] }, nol), null)
  for (const x of [0, .999]) { const d = jedaBot(() => x); assert.ok(d >= 3500 && d <= 6000); const c = jedaBot(() => x, true); assert.ok(c >= 2000 && c <= 4500) }
  for (const x of [0, .999]) { const d = jedaBot(() => x, false, true); assert.ok(d >= 7000 && d <= 12000, 'tempo biasa: bot ikut melambat'); const c = jedaBot(() => x, true, true); assert.ok(c >= 4000 && c <= 9000) }
})
test('bot diam selama waktu berhenti', () => {
  const g = r('gelut', 'arok', 'arok'); g.pemain[0].kartu = 'kala'; g.pakaiKartu(0); const papan = g.pemain[1].meja.papan
  assert.deepEqual(aksiBot(g, 1, nol), []); assert.equal(g.pemain[1].meja.papan, papan)
})

const SEMUA: Tokoh[] = ['bondowoso', 'jonggrang', 'gajahmada', 'shima', 'arok', 'gunadharma']
function simulasi(biji: number) {
  const acak = pengacak(biji * 7919 + 1), mode: Mode = biji % 2 ? 'gelut' : 'santai'
  const tokoh = Array.from({ length: 2 + (biji >> 1) % 4 }, () => SEMUA[Math.floor(acak() * SEMUA.length)])
  const g = new Ronde({ mode, tokoh, biji }), nanti = tokoh.map(() => jedaBot(acak))
  for (let putaran = 0; g.menang === null; putaran++) {
    assert.ok(putaran < 5000, 'ronde tidak selesai, biji ' + biji)
    const beku = g.beku, dt = beku || Math.max(1, Math.min(g.berikut(), ...nanti.filter((_, i) => !g.pemain[i].meja.gugur)))
    const antre: Kabar[] = g.maju(dt), jalan = dt - Math.min(dt, beku)
    for (const i of nanti.keys()) { nanti[i] -= jalan; if (nanti[i] <= 0 && !g.beku) { antre.push(...aksiBot(g, i, acak)); nanti[i] = jedaBot(acak, g.genderang) } }
    for (const k of antre) if (k.t === 'kena' || k.t === 'skill') { const p = (k.t === 'kena' ? k.ke : k.dari) as number, t = terapkan(g, p, k, acak); antre.push(...t.kabar); nanti[p] += t.tunda }
    for (const p of g.pemain) assert.ok(p.candi >= 0 && p.candi <= g.target && p.meja.papan.length === 80, `biji ${biji}: candi ${p.candi}, papan ${p.meja.papan.length}`)
  }
  assert.ok(g.jam <= RONDE)
  return { mode, akhir: g.jam >= RONDE ? 'waktu' : typeof g.menang === 'number' && g.pemain[g.menang].candi >= g.target ? 'candi' : 'gugur', detik: g.jam / 1000 }
}
test('ronde bot lawan bot selalu selesai dengan pemenang', t => {
  const jumlah = Number(process.env.BOT_RONDE ?? 100), sebaran: Record<string, number> = {}, lama: Record<Mode, number> = { santai: 0, gelut: 0 }
  for (let biji = 0; biji < jumlah; biji++) { const h = simulasi(biji); sebaran[`${h.mode} ${h.akhir}`] = (sebaran[`${h.mode} ${h.akhir}`] ?? 0) + 1; lama[h.mode] += h.detik / (jumlah / 2) }
  t.diagnostic(`${jumlah} ronde: ${JSON.stringify(sebaran)}; rata-rata detik ${JSON.stringify(lama)}`)
})
test('meja rusak dari HP ditolak, dan isian tambahan tidak disimpan', () => {
  const g = r(), baik = mejaBaru(nol), asli = g.pemain[0].meja
  for (const rusak of [{ tiga: [999, 0, 0] }, { tiga: [-1, 0, 0] }, { tiga: ['x', null, null] }, { nyawa: 11 }, { nyawa: 'x' }, { ke: -3 }, { pusaka: 7 }, { gugur: 'ya' }, { kombo: -1 }, { garis: -1 }, { garis: 'x' }]) assert.deepEqual(g.lapor(0, { ...l(1), meja: { ...baik, ...rusak } as never }), [], JSON.stringify(rusak))
  assert.equal(g.pemain[0].meja, asli); assert.equal(g.pemain[0].candi, 0)
  g.lapor(0, { ...l(0), meja: { ...baik, tambahan: 'x'.repeat(50) } as never }); assert.deepEqual(Object.keys(g.pemain[0].meja).sort(), Object.keys(baik).sort())
})
test('hitungan garis menuju nyawa tambahan ikut tersimpan', () => {
  const g = r(); g.lapor(0, { ...l(0), meja: { ...mejaBaru(nol), garis: 7 } })
  assert.equal(g.pemain[0].meja.garis, 7)
})
test('nyawa mengikuti mode: Santai 5, Gelut 3, dan mode meja ditentukan server', () => {
  assert.equal(r('santai').pemain[0].meja.nyawa, 5); assert.equal(r('gelut').pemain[0].meja.nyawa, 3)
  const g = r('gelut'); assert.deepEqual(g.lapor(0, { ...l(1), meja: { ...mejaBaru(nol, 'gelut'), nyawa: 11 } }), []); assert.equal(g.pemain[0].candi, 0)
  g.lapor(0, { ...l(0), meja: { ...mejaBaru(nol, 'gelut'), nyawa: 10 } }); assert.equal(g.pemain[0].meja.nyawa, 10, 'nyawa terkumpul sampai 10')
  g.lapor(0, { ...l(0), meja: { ...mejaBaru(nol, 'santai'), nyawa: 3 } }); assert.equal(g.pemain[0].meja.mode, 'gelut')
  const h = r('santai'); h.lapor(0, { ...l(0), meja: { ...mejaBaru(nol, 'santai'), nyawa: 5 } }); assert.equal(h.pemain[0].meja.nyawa, 5)
})
test('power up punya jeda 20 detik walau cakra sudah penuh lagi', () => {
  const g = r(); g.pemain[0].cakra = 100; assert.equal(g.skill(0)[0].t, 'skill'); assert.equal(g.pemain[0].jeda, 20_000)
  g.pemain[0].cakra = 100; assert.deepEqual(g.skill(0), []); assert.equal(g.pemain[0].cakra, 100, 'cakra tidak boleh hangus')
  g.maju(19_999); assert.deepEqual(g.skill(0), []); g.maju(1); assert.equal(g.pemain[0].jeda, 0); assert.equal(g.skill(0)[0].t, 'skill')
})
test('power up yang ditolak tidak memulai jeda', () => {
  const g = r('santai', 'arok', 'bondowoso'); g.pemain[0].cakra = 100
  assert.deepEqual(g.skill(0, 0), []); assert.equal(g.pemain[0].jeda, 0); assert.equal(g.skill(0, 1)[0].t, 'skill')
})

test('Cakra terisi lebih lambat tiap power up sudah dipakai: per garis 10, lalu 7, lalu 5', () => {
  const g = r(), p = g.pemain[0]
  for (const per of [10, 7, 5, 5]) {
    p.cakra = 0; g.lapor(0, l(1)); assert.equal(p.cakra, per)
    p.cakra = 100; p.jeda = 0; assert.equal(g.skill(0)[0].t, 'skill')
  }
})
test('hitungan pusaka di meja ikut disimpan server, dan yang tidak sah ditolak', () => {
  const g = r(), baik = l(0).meja
  g.lapor(0, { ...l(0), meja: { ...baik, dapat: 2, sejak: 9 } }); assert.deepEqual([g.pemain[0].meja.dapat, g.pemain[0].meja.sejak], [2, 9])
  g.lapor(0, { ...l(1), meja: { ...baik, sejak: -1 } }); assert.equal(g.pemain[0].candi, 0)
})

test('sasaran otomatis: lama tidak diserang, lalu candi terbanyak, lalu petak terisi paling sedikit', () => {
  const g = r(), P = g.pemain
  P[1].candi = 5; P[2].candi = 10; P[3].candi = 10; P[2].meja = { ...P[2].meja, papan: 'a'.repeat(20) + '.'.repeat(60) }
  assert.equal(g.sasaran(0), 3, 'candi sama: yang papannya paling kosong')
  g.jam = 30_000; P[3].diserang = 25_000
  assert.equal(g.sasaran(0), 2, 'yang baru diserang dikesampingkan')
  P[2].diserang = 10_000
  assert.equal(g.sasaran(0), 1, 'tepat 20 detik belum dihitung lama')
  P[1].diserang = P[2].diserang = P[3].diserang = 29_000
  assert.equal(g.sasaran(0), 3, 'semua baru diserang: kembali ke candi dan papan')
})
test('sasaran otomatis melewati yang kebal, berperisai, dan gugur, kecuali tidak ada lagi', () => {
  const g = r(), P = g.pemain
  P[1].kebal = 1000; P[1].candi = 20; P[2].perisai = true; P[2].candi = 20
  assert.equal(g.sasaran(0), 3)
  P[3].meja = { ...P[3].meja, gugur: true }
  assert.ok([1, 2].includes(g.sasaran(0)))
  P[1].meja = { ...P[1].meja, gugur: true }; P[2].meja = { ...P[2].meja, gugur: true }
  assert.equal(g.sasaran(0), -1)
})
test('kirim, kartu, dan Keris Gandring tanpa sasaran memakai sasaran otomatis dan mencatat waktunya', () => {
  const g = r('santai', 'arok', 'bondowoso', 'bondowoso'), P = g.pemain
  g.jam = 5000; g.lapor(0, l(2)); P[2].candi = 9
  assert.equal(g.kirim(0)[0].ke, 2); assert.equal(P[2].diserang, 5000)
  g.jam = 40_000; P[0].kartu = 'gunung'; P[1].candi = 4
  assert.equal(g.pakaiKartu(0)[0].ke, 2, 'sama-sama lama: candi terbanyak'); assert.equal(P[2].diserang, 40_000)
  g.jam = 50_000; P[0].cakra = 100
  assert.ok(g.skill(0).some(k => k.t === 'awas' && k.ke === 1)); assert.equal(P[1].diserang, 50_000); assert.equal(P[0].diserang, 0, 'puing ke diri sendiri bukan serangan lawan')
  g.jam = 90_000; P[0].kartu = 'kala'; g.pakaiKartu(0); assert.deepEqual([P[1].diserang, P[2].diserang], [90_000, 90_000])
})

// ---------- Tukar Sukmo ----------
const separuh = 'a'.repeat(40) + '.'.repeat(40)
const mati = (g: Ronde, p: number) => g.lapor(p, { meja: { ...g.pemain[p].meja, papan: separuh, nyawa: 0, gugur: true }, garis: 0, kombo: 0, pusaka: false })
test('Tukar Sukmo: 2 candi utuh jadi 1 nyawa, sebanyak mungkin, dan setengah balok hancur', () => {
  for (const [mode, candi, nyawa, sisa] of [['santai', 23, 2, 3], ['gelut', 45, 2, 5]] as const) {
    const g = r(mode), o = g.pemain[0]; o.candi = candi; mati(g, 0)
    assert.equal(o.sukma, 5000); assert.deepEqual(g.tawaran(0), { sisa: 5000, nyawa, candi: nyawa * 2 }); assert.equal(g.menang, null)
    const k = g.tukar(0, true); assert.ok(k.some(x => x.t === 'tukar' && x.dari === 0))
    assert.deepEqual([o.candi, o.meja.nyawa, o.meja.gugur, o.sukma, terisi(o.meja.papan)], [sisa, nyawa, false, 0, 20], mode)
    assert.ok(o.meja.tiga.every(id => id !== null) && o.meja.tiga.some(id => muat(o.meja.papan, id!)))
    assert.equal(g.tawaran(0), null)
  }
})
test('Tukar Sukmo tidak ditawarkan bila candi utuh kurang dari 2, atau sudah pernah dipakai', () => {
  const g = r(); g.pemain[0].candi = 9; mati(g, 0); assert.equal(g.pemain[0].sukma, 0); assert.deepEqual(g.tukar(0, true), []); assert.equal(g.pemain[0].meja.gugur, true)
  const h = r(); h.pemain[0].candi = 29; mati(h, 0); h.tukar(0, true); mati(h, 0)
  assert.equal(h.pemain[0].sukma, 0); assert.equal(h.pemain[0].meja.gugur, true); assert.equal(h.pemain[0].candi, 9)
})
test('Tukar Sukmo: ronde menunggu jawaban 5 detik, diam berarti tidak', () => {
  const dua = () => { const g = r('santai', 'bondowoso', 'bondowoso'); g.pemain[0].candi = 12; mati(g, 0); return g }
  const g = dua(); assert.equal(g.menang, null); assert.equal(g.berikut() <= 5000, true)
  assert.deepEqual(g.maju(4999).filter(k => k.t === 'usai'), []); assert.equal(g.menang, null)
  assert.equal(g.maju(1).filter(k => k.t === 'usai').length, 1); assert.equal(g.menang, 1); assert.equal(g.pemain[0].candi, 12, 'candi tidak terpakai')
  const h = dua(); assert.equal(h.tukar(0, false).filter(k => k.t === 'usai').length, 1); assert.equal(h.menang, 1)
  // lawan ikut gugur selagi menunggu: tidak bertawaran, lalu yang candinya terbanyak menang
  const j = dua(); mati(j, 1); assert.equal(j.menang, null); j.maju(5000); assert.equal(j.menang, 0)
})

test('sesudah diserang, korban aman 30 detik: tidak bisa diserang siapa pun, simpanan penyerang utuh', () => {
  const g = r('santai', 'bondowoso', 'bondowoso', 'bondowoso'); g.lapor(0, l(2)); g.lapor(2, l(2))
  assert.equal(g.kirim(0, 1).length, 1); assert.equal(g.sisaAman(1), JEDA_AMAN)
  assert.deepEqual(g.kirim(2, 1), []); assert.equal(g.pemain[2].simpanan, 2)
  g.pemain[2].kartu = 'gempa'; assert.deepEqual(g.pakaiKartu(2, 1), []); assert.equal(g.pemain[2].kartu, 'gempa')
  assert.equal(g.sasaran(2), 0, 'sasaran otomatis melewati yang aman')
  g.maju(JEDA_AMAN - 1); assert.deepEqual(g.kirim(2, 1), []); g.maju(1); assert.equal(g.kirim(2, 1).length, 1)
})
test('semua lawan aman: tidak ada sasaran, kartu dan cakra tidak terbuang', () => {
  const g = r('santai', 'arok', 'bondowoso'); g.lapor(0, l(2)); g.kirim(0); g.lapor(0, l(2)); g.pemain[0].kartu = 'gempa'; g.pemain[0].cakra = 100
  assert.equal(g.sasaran(0), -1); assert.deepEqual([g.kirim(0), g.pakaiKartu(0), g.skill(0)], [[], [], []])
  assert.deepEqual([g.pemain[0].simpanan, g.pemain[0].kartu, g.pemain[0].cakra], [2, 'gempa', 100])
})
test('Amuk Batara Kala melewati yang aman, pantulan perisai tetap sampai ke penyerang', () => {
  const g = r('santai', 'bondowoso', 'shima', 'bondowoso'); g.lapor(0, l(2)); for (const p of g.pemain) p.candi = 10
  g.pemain[1].perisai = true; g.kirim(0, 1); g.pemain[0].amanSampai = g.jam + JEDA_AMAN
  const pantul = g.maju(ABA); assert.ok(pantul.some(k => k.t === 'awas' && k.ke === 0), 'pantulan')
  g.pemain[1].amanSampai = 0; g.pemain[2].kartu = 'kala'; const k = g.pakaiKartu(2)[0] as unknown as { rontok: number[] }; assert.equal(k.rontok[0], 0, 'yang aman dilewati'); assert.ok(k.rontok[1] > 0, 'yang tidak aman kena')
})

test('seimbang: Pasukan Jin, Sumpah Palapa, dan Hukum Kalingga menambah 1 tingkat candi', () => {
  const g = r('santai', 'bondowoso', 'gajahmada', 'shima', 'arok', 'gunadharma')
  for (const p of [0, 1, 2, 3, 4]) { g.pemain[p].candi = 5; penuh(g, p); g.skill(p, p === 3 ? 0 : undefined, [1, 2, 3]) }
  assert.deepEqual(g.pemain.map(o => o.candi), [6, 6, 6, 5, 5])
})
test('seimbang: tingkat dari skill bisa memenangkan ronde', () => {
  const g = r('santai', 'shima', 'arok'); g.pemain[0].candi = g.target - 1; penuh(g, 0)
  assert.equal(g.skill(0).at(-1)!.t, 'usai'); assert.equal(g.menang, 0)
})
test('seimbang: cakra Gajah Mada, Ratu Shima, dan Gunadharma terisi lebih lambat', () => {
  const g = r('santai', 'gajahmada', 'shima', 'gunadharma', 'arok'); for (const p of [0, 1, 2, 3]) g.lapor(p, l(4))
  assert.deepEqual(g.pemain.map(o => o.cakra), [22, 26, 32, 40])
})

test('Amuk Batara Kala tidak terbuang saat semua lawan sedang aman', () => {
  const g = r('santai', 'bondowoso', 'bondowoso'); g.lapor(0, l(2)); g.kirim(0); g.pemain[0].kartu = 'kala'
  assert.deepEqual(g.pakaiKartu(0), []); assert.equal(g.pemain[0].kartu, 'kala')
})
