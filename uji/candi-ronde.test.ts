import test from 'node:test'
import assert from 'node:assert/strict'
import { Ronde, pengacak, RONDE, type Mode, type Tokoh, type Kabar } from '../src/adu-candi/ronde.ts'
import { aksiBot, jedaBot, langkahBot, terapkan } from '../src/adu-candi/bot.ts'
import { mejaBaru } from '../publik/adu-candi/meja.js'
import { terisi } from '../publik/adu-candi/papan.js'

const nol = () => 0
const r = (mode: Mode = 'santai', ...tokoh: Tokoh[]) => new Ronde({ mode, tokoh: tokoh.length ? tokoh : ['bondowoso', 'bondowoso', 'bondowoso', 'bondowoso'], biji: 1 })
const l = (garis: number, kombo = 0) => ({ meja: mejaBaru(nol), garis, kombo, pusaka: false })
const kena = <K extends { t: string }>(k: K[]) => k.filter(x => x.t === 'kena')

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
  g.pemain[0].cakra = 70; penuh(g, 1); g.skill(1); assert.equal(g.pemain[0].cakra, 0)
})
test('keris gandring: 6 ke lawan dan 2 ke diri, perlu sasaran sah', () => {
  const g = empat(); penuh(g, 2); assert.deepEqual(g.skill(2), []); assert.deepEqual(g.skill(2, 2), []); assert.equal(g.pemain[2].cakra, 100)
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
    const g = empat(); g.pemain[1].candi = 20; g.pemain[0].kartu = kartu; assert.deepEqual(g.pakaiKartu(0), []); assert.equal(g.pakaiKartu(0, 1)[0].t, 'awas'); assert.equal(g.pemain[0].kartu, null)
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
  for (const rusak of [{ tiga: [999, 0, 0] }, { tiga: [-1, 0, 0] }, { tiga: ['x', null, null] }, { nyawa: 9 }, { nyawa: 'x' }, { ke: -3 }, { pusaka: 7 }, { gugur: 'ya' }, { kombo: -1 }]) assert.deepEqual(g.lapor(0, { ...l(1), meja: { ...baik, ...rusak } as never }), [], JSON.stringify(rusak))
  assert.equal(g.pemain[0].meja, asli); assert.equal(g.pemain[0].candi, 0)
  g.lapor(0, { ...l(0), meja: { ...baik, tambahan: 'x'.repeat(50) } as never }); assert.deepEqual(Object.keys(g.pemain[0].meja).sort(), Object.keys(baik).sort())
})
