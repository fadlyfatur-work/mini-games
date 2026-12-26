import test from 'node:test'
import assert from 'node:assert/strict'
import { lewat, MEDALI, Permainan, pengacak, TENAGA, type Jawab, type Jawaban, type Tenaga, type Kejadian, type Opsi, type Pertanyaan } from '../src/ular-tangga/aturan.ts'
import { bacaPapan, type Mode } from '../src/ular-tangga/papan.ts'
import { putuskan } from '../src/ular-tangga/bot.ts'
// @ts-expect-error berkas peramban tanpa tipe
import { KARTU as SEMUA } from '../publik/ular-tangga/data.js'
import { ambilKartu, PELUANG, TINGKAT, type Bencana, type Kartu } from '../src/ular-tangga/kartu.ts'

const KARTU = SEMUA as { id: string; langka?: string }[]
const opsi = (biji: number, mode: Mode = 'santai', pemain = 4, papan = 1): Opsi => ({ biji, mode, papan, pemain, detik: 20 })
/** Pilihan yang hanya dibuat orang, bukan sistem: tenaga dadu, membuang kartu baru, dan memilih kartu lama yang diganti. */
function ragam(g: Permainan, j: Jawaban, r: () => number): Jawaban {
  if (j.a === 'kocok') return { a: 'kocok', tenaga: TENAGA[Math.floor(r() * 3)] }
  if (g.tanya?.jenis === 'misteri' && !g.tanya.penuh && !g.tanya.bisa) return r() < 0.5 ? { a: 'buang' } : j
  if (g.tanya?.jenis === 'misteri' && g.tanya.penuh) return r() < 0.5 ? { a: 'buang' } : { a: 'ganti', i: g.opsi.mode === 'gelut' ? Math.floor(r() * 2) : 0 }
  if (g.tanya?.jenis === 'misteri' && g.tanya.bisa) return r() < 0.5 ? { a: 'pakai' } : j
  return j
}
/** Mainkan sampai selesai dengan pemain acak; sebagian tidak menjawab. */
function mainkan(o: Opsi, tiap?: (g: Permainan, k: Kejadian[]) => void) {
  const g = new Permainan(o), r = pengacak(o.biji + 99), jawaban: Jawab[] = [], semua: Kejadian[] = []
  for (let n = 0; g.tanya; n++) {
    assert.ok(n < 20000, 'permainan tidak pernah selesai')
    const k = g.ambil(); semua.push(...k); tiap?.(g, k)
    const j: Jawab = {}
    for (const p of g.tanya.pemain) if (r() > 0.15) { j[p] = g.tanya.jenis === 'cepat' ? { a: 'cepat', dorong: Math.floor(r() * 101) } : ragam(g, g.otomatis(p, r), r); assert.ok(g.sah(p, j[p]!), `jawaban otomatis tidak sah: ${JSON.stringify([g.tanya, j[p]])}`) }
    jawaban.push(j); g.jawab(j)
  }
  const k = g.ambil(); semua.push(...k); tiap?.(g, k); return { g, jawaban, semua }
}
const bebas = (g: Permainan) => g as unknown as { kerbau(p: number): void; bencana(p: number, k: Bencana): void; giliran(p: number): Generator<unknown, void, Jawab>; serang(p: number, q: number, k: Kartu): Generator<unknown, void, Jawab>; mendarat(p: number): Generator<unknown, void, Jawab>; maju(p: number, n: number, lewatDadu?: boolean): Generator<unknown, void, Jawab>; landmark(p: number, k: number): Generator<unknown, void, Jawab>; duel(p: number, q: number): Generator<unknown, void, Jawab> }
const habiskan = (x: Generator<unknown, void, Jawab>) => { for (let i = 0; !x.next({}).done; i++) assert.ok(i < 100) }

for (const mode of ['santai', 'gelut'] as Mode[]) for (const papan of [1, 2, 3, 4])
  test(`500 permainan acak ${mode} papan ${papan}: selesai dan tidak pernah melanggar aturan`, () => {
    const P = bacaPapan(mode, papan)
    for (let i = 0; i < 500; i++) {
      const o = opsi(i * 31 + papan, mode, 2 + i % 4, papan), { g } = mainkan(o, g => {
        if (g.tanya && g.tanya.jenis !== 'giliran') return   // di tengah duel, dua bidak memang berbagi petak
        const isi = g.s.pemain.map(p => p.petak).filter(n => n > 1); assert.equal(new Set(isi).size, isi.length, 'dua bidak di satu petak')
        for (const p of g.s.pemain) { assert.ok(p.petak >= 0 && p.petak <= P.akhir); assert.ok(p.kartu.length <= (mode === 'gelut' ? 2 : 1)); assert.ok(p.gagal <= 3) }
        for (const n of g.s.kotakHilang) assert.ok(g.s.pemain.some(p => p.petak === n), 'kotak hilang padahal petaknya kosong')
      })
      assert.equal(new Set(g.s.urutan).size, o.pemain); assert.equal(g.s.pemain[g.s.urutan![0]].petak, P.akhir)
    }
  })

test('lama permainan masuk akal', () => {
  for (const mode of ['santai', 'gelut'] as Mode[]) for (const n of [2, 5]) {
    const L = Array.from({ length: 400 }, (_, i) => mainkan(opsi(i, mode, n, 1 + i % 4)).semua), giliran = L.map(k => k.filter(x => x.j === 'giliran').length).sort((a, b) => a - b), duel = L.map(k => k.filter(x => x.j === 'duel').length).reduce((a, b) => a + b) / 400
    console.log(`${mode} ${n} pemain: giliran tengah ${giliran[200]}, 9 dari 10 di bawah ${giliran[360]}, terlama ${giliran[399]}, duel rata-rata ${duel.toFixed(1)}`); assert.ok(giliran[200] < 200)
  }
})

test('memutar ulang jawaban memberi keadaan yang sama', () => {
  for (let i = 0; i < 60; i++) {
    const o = opsi(i, i % 2 ? 'gelut' : 'santai', 5, 1 + i % 4), { g, jawaban } = mainkan(o), n = Math.floor(jawaban.length / 2)
    assert.deepEqual(new Permainan(o, JSON.parse(JSON.stringify(jawaban))).s, g.s)
    const a = new Permainan(o, jawaban.slice(0, n)), b = new Permainan(o); for (const j of jawaban.slice(0, n)) b.jawab(j); assert.deepEqual(a.tanya, b.tanya)
  }
})

test('kejadian selalu cocok dengan keadaan: posisi bisa dihitung hanya dari kejadian', () => {
  for (let i = 0; i < 300; i++) {
    const o = opsi(i, i % 2 ? 'gelut' : 'santai', 4, 1 + i % 4), pos = [0, 0, 0, 0]
    mainkan(o, (g, L) => {
      for (const k of L) {
        if (k.j === 'masuk') pos[k.p] = 1
        else if (k.j === 'jalan' || k.j === 'ular' || k.j === 'tangga' || k.j === 'tersandung') { assert.equal(pos[k.p], k.dari, k.j); pos[k.p] = k.ke }
        else if (k.j === 'pulang') pos[k.p] = 1
        else if (k.j === 'pintas') pos[k.p] = k.atas
        else if (k.j === 'komodo') pos[k.q] = k.ke
        else if (k.j === 'ombak') { assert.equal(pos[k.p], k.dari); pos[k.p] = k.ke; for (const x of k.kena) { assert.equal(pos[x.p], x.dari); pos[x.p] = x.ke } }
        else if (k.j === 'tukar' || k.j === 'teleport') { pos[k.p] = k.petakP; pos[k.q] = k.petakQ }
        else if (k.j === 'kerbau' || k.j === 'bencana') for (const x of k.kena) pos[x.p] = x.ke
        else if (k.j === 'duelSelesai') for (const x of k.mundur) pos[x.p] = x.ke
      }
      assert.deepEqual(pos, g.s.pemain.map(p => p.petak))
    })
  }
})

test('tiga kali gagal mendapat 6 membuat pemain masuk otomatis', () => {
  let ada = 0
  for (let i = 0; i < 200; i++) { const { semua } = mainkan(opsi(i)); for (const p of [0, 1, 2, 3]) {
    const L = semua.filter(k => (k.j === 'gagalMasuk' || k.j === 'masuk' || k.j === 'giliran') && k.p === p), m = L.findIndex(k => k.j === 'masuk'); if (m < 0) continue
    const gagal = L.slice(0, m).filter(k => k.j === 'gagalMasuk').length; assert.ok(gagal <= 3); if (gagal === 3) { ada++; const g = L[m - 1]; assert.ok(g.j === 'giliran' && g.masukOtomatis) }
  } }
  assert.ok(ada > 50)
})

test('angka 6: kocok lagi, yang ketiga hangus dan bidak tidak maju', () => {
  let hangus = 0
  for (let i = 0; i < 1500 && hangus < 5; i++) { const { semua } = mainkan(opsi(i)); semua.forEach((k, n) => {
    if (k.j === 'hangus' && !k.kembar) { hangus++; const d = semua[n - 1]; assert.ok(d.j === 'dadu' && d.ke === 3 && d.angka.length === 1 && d.angka[0] === 6); assert.notEqual(semua[n + 1]?.j, 'jalan') }
    if (k.j === 'dadu') assert.ok(k.ke <= 3)
  }) }
  assert.ok(hangus >= 5)
})

test('kartu pengali hanya untuk satu kocokan: kocokan tambahan dari angka 6 kembali normal', () => {
  let ada = 0
  for (let i = 0; i < 400; i++) { let kali = 1; for (const k of mainkan(opsi(i, 'gelut')).semua) {
    if (k.j === 'giliran') kali = 1; if (k.j === 'pakai' && !k.langsung) kali = ({ sepeda: 2, ojek: 4, kereta: 5 } as Record<string, number>)[k.kartu] ?? kali
    if (k.j === 'dadu' && k.alasan === 'giliran' && k.langkah) { assert.equal(k.kali, kali); const n = k.angka.reduce((a, b) => a + b) * kali; assert.equal(k.langkah, kali === 5 ? Math.min(30, n) : n); if (kali > 1 && n / kali === 6) ada++; kali = 1 }
  } }
  assert.ok(ada > 10)
})

test('Intip: pemakai membaca kartu lawan dulu, baru mengocok dadu, dari tangan maupun kotak misteri', () => {
  type G = Generator<{ jenis: string; detik: number }, void, Jawab>; type X = { giliran(p: number): G; pakai(p: number, k: Kartu, langsung: boolean, q?: number): G }
  const g = new Permainan(opsi(3, 'gelut', 3)), lalu = (x: G, j: Jawab = {}) => x.next(j).value as { jenis: string; detik: number }; g.s.pemain.forEach((d, i) => { d.petak = 5 + i * 3 }); g.s.pemain[0].kartu = ['intip']; g.s.pemain[1].kartu = ['ojek']
  const x = (g as unknown as X).giliran(0); assert.equal(lalu(x).jenis, 'giliran'); const t = lalu(x, { 0: { a: 'kartu', i: 0, sasaran: 1 } }); assert.equal(t.jenis, 'intip'); assert.equal(t.detik, 5)
  g.tanya = { jenis: 'intip', pemain: [0], detik: 5 }; assert.ok(g.sah(0, { a: 'selesai' }) && !g.sah(0, { a: 'kocok' }) && !g.sah(1, { a: 'selesai' }) && g.sah(0, g.otomatis(0)))
  assert.equal(g.s.pemain[0].mengintip, 1); assert.equal(lalu(x).jenis, 'giliran'); assert.equal(g.s.pemain[0].mengintip, null)   // waktu habis juga lanjut ke dadu
  const y = (g as unknown as X).pakai(0, 'intip', true, 1); assert.equal(lalu(y).jenis, 'intip'); assert.ok(y.next({}).done)
})
test('Intip hanya memperlihatkan kartu satu lawan yang dipilih, sampai selesai dibaca', () => {
  const g = new Permainan(opsi(5, 'gelut', 4)), x = g as unknown as { sasaran(p: number, k: Kartu): number[]; pakai(p: number, k: Kartu, l: boolean, q?: number): Generator<unknown, void, Jawab>; giliran(p: number): Generator<unknown, void, Jawab> }
  g.s.pemain.forEach((d, i) => { d.petak = 5 + i * 3 }); g.s.pemain[1].kartu = ['ojek']; g.s.pemain[3].kartu = ['payung', 'rebut']; assert.deepEqual(x.sasaran(0, 'intip'), [1, 3])   // yang tidak memegang kartu tidak bisa dipilih
  g.ambil(); const y = x.pakai(0, 'intip', false, 3); y.next(); const K = g.ambil(), isi = K.filter(k => k.j === 'intipan'); assert.deepEqual(isi.map(k => k.j === 'intipan' && [k.untuk, k.isi]), [[0, [{ p: 3, kartu: ['payung', 'rebut'] }]]])
  assert.ok(K.some(k => k.j === 'intip' && k.p === 0 && k.q === 3)); assert.equal(g.s.pemain[0].mengintip, 3); y.next({ 0: { a: 'selesai' } }); assert.equal(g.s.pemain[0].mengintip, null)
})
test('kartu tanpa efek tetap boleh dipakai, habis, lalu dikabarkan sebabnya', () => {
  type X = { pakai(p: number, k: Kartu, l: boolean, q?: number): Generator<{ jenis: string }, void, Jawab>; bisa(p: number, k: Kartu): boolean }
  const coba = (k: Kartu, siap: (s: Permainan['s']) => void, q?: number) => {
    const g = new Permainan(opsi(1, 'gelut', 3)), x = g as unknown as X; g.ambil(); g.s.pemain[0].petak = 40; g.s.pemain[1].petak = 60; siap(g.s); assert.ok(x.bisa(0, k), k)
    const e = x.pakai(0, k, false, q).next(); return { selesai: e.done, sebab: g.ambil().flatMap(y => y.j === 'percuma' ? [y.sebab] : []), s: g.s }
  }
  const sendiri = (s: Permainan['s']) => { s.pemain[1].petak = 0 }, hasil = (k: Kartu, siap: (s: Permainan['s']) => void, harap: string[], q?: number) => { const h = coba(k, siap, q); assert.ok(h.selesai, k); assert.deepEqual(h.sebab, harap, k); return h }
  for (const k of ['tersandung', 'ketiduran', 'pulang', 'rebut', 'tukar', 'teleport', 'intip'] as Kartu[]) hasil(k, sendiri, ['sendiri'])
  hasil('intip', () => {}, ['kosong']); hasil('rebut', () => {}, ['kosong']); hasil('kerbau', s => { s.pemain[1].petak = 81 }, ['jalur']); hasil('kerbau', s => { s.pemain[1].petak = 80 }, []); hasil('kerbau', sendiri, ['jalur'])
  hasil('pintas', s => { s.pemain[0].petak = 149 }, ['tangga']); hasil('dobel', s => { s.pemain[0].duaDadu = 2 }, ['dadu']); hasil('dobel', () => {}, []); hasil('tukar', s => { s.pemain[1].petak = 40 }, ['sama']); hasil('teleport', s => { s.pemain[1].petak = 40 }, ['sama'])
  assert.deepEqual(hasil('teleport', s => { s.pemain[1].kartu = ['payung', 'cermin']; s.pemain[2].petak = 90 }, [], 2).s.pemain.map(p => p.petak), [90, 60, 40])   // yang dipilih, bukan yang terdekat
  for (const k of ['tersandung', 'pulang'] as Kartu[]) assert.equal(hasil(k, s => { s.pemain[1].petak = 1 }, ['awal'], 1).s.pemain[1].petak, 1)
  assert.equal(hasil('ketiduran', s => { s.pemain[1].tidur = 3 }, ['tidur'], 1).s.pemain[1].tidur, 3); hasil('ketiduran', () => {}, [], 1)
})
test('kerbau: tanpa duel dan tanpa isi petak, selalu ke petak kosong, jaraknya menurut mode', () => {
  const lewat: Record<Mode, number[]> = { santai: [], gelut: [] }
  for (let i = 0; i < 2000; i++) {
    const mode: Mode = i % 2 ? 'gelut' : 'santai', jauh = mode === 'gelut' ? 40 : 30, kecil = mode === 'gelut' ? 5 : 3, g = new Permainan(opsi(i, mode, 5, 1 + i % 4)), r = pengacak(i), a = 1 + Math.floor(r() * 60), S = new Set<number>(); g.ambil()
    while (S.size < 4) S.add(a + 1 + Math.floor(r() * (jauh + 4))); g.s.pemain[0].petak = a; [...S].forEach((n, j) => { g.s.pemain[j + 1].petak = n })
    bebas(g).kerbau(0); const L = g.ambil().filter(k => k.j !== 'landmarkTutup'); assert.equal(L.length, 1); const k = L[0]; assert.ok(k.j === 'kerbau')
    assert.deepEqual(k.kena.map(x => x.dari), [...S].filter(n => n <= a + jauh).sort((x, y) => x - y)); assert.equal(k.jarak, Math.min(jauh, (mode === 'gelut' ? 150 : 100) - a))
    const isi = g.s.pemain.map(p => p.petak).filter(n => n > 1); assert.equal(new Set(isi).size, isi.length); for (const x of k.kena) { const n = x.dari - x.ke; assert.ok(n >= kecil || x.ke === 1, `mundur ${n}`); lewat[mode].push(n) }
  }
  for (const mode of ['santai', 'gelut'] as Mode[]) { const [kecil, besar] = mode === 'gelut' ? [5, 15] : [3, 6]; for (let n = kecil; n <= besar; n++) assert.ok(lewat[mode].includes(n), `${mode} ${n}`); assert.ok(lewat[mode].filter(n => n > besar).length < lewat[mode].length / 4) }
})

test('pemain di luar papan tidak pernah menjadi sasaran', () => {
  for (let i = 0; i < 300; i++) mainkan(opsi(i, 'gelut', 5), g => {
    const t = g.tanya; if (!t) return; const S = t.jenis === 'giliran' ? t.kartu.flatMap(k => k.sasaran) : t.jenis === 'sasaran' ? t.sasaran : []; for (const q of S) assert.ok(g.s.pemain[q].petak > 0)
  })
})

test('Payung menahan, Cermin memantulkan, tertidur kehilangan satu giliran', () => {
  const siap = (kartu: Kartu[]) => { const g = new Permainan(opsi(5, 'gelut')); g.ambil(); g.s.pemain.forEach((p, i) => { p.petak = 60 + i * 7 }); g.s.pemain[1].kartu = kartu; return g }
  let g = siap(['payung']); habiskan(bebas(g).serang(0, 1, 'pulang')); assert.equal(g.s.pemain[1].petak, 67); assert.equal(g.s.pemain[1].kartu.length, 0)
  g = siap(['cermin']); habiskan(bebas(g).serang(0, 1, 'pulang')); assert.deepEqual([g.s.pemain[0].petak, g.s.pemain[1].petak], [1, 67])
  g = siap([]); habiskan(bebas(g).serang(0, 1, 'ketiduran')); assert.equal(g.s.pemain[1].tidur, 2)
  const urut: string[] = []; for (let n = 0; n < 60 && urut.filter(x => x === '1').length < 1; n++) { for (const k of g.ambil()) if (k.j === 'giliran') urut.push(String(k.p)); else if (k.j === 'terlewat') urut.push('lewat' + k.p); g.jawab({}) }
  assert.ok(urut.indexOf('lewat1') >= 0 && urut.indexOf('lewat1') < urut.indexOf('1'))
})

test('Rebut ditahan Payung, dan Cermin membuat pemilik Cermin yang mengambil kartu', () => {
  const main = (pemakai: Kartu[], korban: Kartu[], jawab: Jawab = {}, milik?: number) => {
    const g = new Permainan(opsi(5, 'gelut')); g.ambil(); g.s.pemain.forEach((p, i) => { p.petak = 60 + i * 7 }); g.s.pemain[0].kartu = pemakai; g.s.pemain[1].kartu = korban
    const x = (g as unknown as { pakai(p: number, k: Kartu, l: boolean, q?: number, m?: number): Generator<{ jenis: string }, void, Jawab> }).pakai(0, 'rebut', false, 1, milik); let r = x.next(), tanya = 0; while (!r.done) { assert.equal(r.value.jenis, 'tahan'); tanya++; r = x.next(jawab) }
    return { tanya, a: g.s.pemain[0].kartu, b: g.s.pemain[1].kartu, j: g.ambil().filter(k => k.j !== 'kartuku') }
  }
  let h = main([], ['ojek', 'dobel'], {}, 1); assert.deepEqual([h.a, h.b], [['dobel'], ['ojek']])   // tanpa Kartu Tahan: yang dipilih yang terambil
  h = main(['intip'], ['payung', 'ojek'], {}, 1); assert.deepEqual([h.a, h.b], [['intip'], ['ojek']]); assert.ok(!h.j.some(k => k.j === 'rebut'))
  h = main(['intip'], ['ojek', 'cermin']); assert.deepEqual([h.a, h.b], [[], ['ojek', 'intip']]); assert.ok(h.j.some(k => k.j === 'rebut' && k.p === 1 && k.q === 0 && !k.buang))
  h = main([], ['cermin']); assert.deepEqual([h.a, h.b], [[], []]); assert.ok(h.j.some(k => k.j === 'percuma' && k.sebab === 'habis'))
  h = main(['intip'], ['payung', 'cermin'], { 1: { a: 'tahan', id: 'cermin' } }); assert.equal(h.tanya, 1); assert.deepEqual([h.a, h.b], [[], ['payung', 'intip']])
  h = main([], ['penawar']); assert.deepEqual([h.a, h.b], [['penawar'], []])   // Penawar Bisa hanya untuk ular
})

test('kelebihan langkah terpental mundur dari petak terakhir', () => {
  const g = new Permainan(opsi(1)); g.ambil(); g.s.pemain[0].petak = 98; const j = bebas(g).maju(0, 5); j.next(); const k = g.ambil()[0]; assert.ok(k.j === 'jalan' && k.ke === 97)
})

test('peluang kartu mengikuti tingkatnya: perbandingan yang diminta terjaga, umum paling sering, dan labelnya sama dengan di kartu', () => {
  const r = pengacak(7); for (const mode of ['santai', 'gelut'] as Mode[]) {
    const P = new Map(PELUANG[mode]), h: Record<string, number> = {}; for (let i = 0; i < 200000; i++) { const k = ambilKartu(mode, r); h[k] = (h[k] ?? 0) + 1 }
    assert.ok(Math.abs([...P.values()].reduce((a, b) => a + b) - 100) < 1e-9); assert.equal(P.has('duadadu'), mode === 'gelut'); assert.deepEqual(new Set([...P.keys(), 'duadadu']), new Set(KARTU.map(k => k.id)))
    for (const { id } of KARTU) assert.ok(Math.abs((h[id] ?? 0) / 2000 - (P.get(id as Kartu) ?? 0)) < 0.3, `${mode} ${id} ${(h[id] ?? 0) / 2000}`)
    const minta: Record<string, number> = mode === 'gelut' ? { payung: 12, rebut: 8, duadadu: 5.5, ojek: 4, kerbau: 5, pulang: 1, kereta: 2.5, teleport: 2.5, longsor: 2.5, gempa: 2.5, beliung: 2.5, pandemi: 2.5 } : { payung: 20, rebut: 5, ojek: 3, kerbau: 5, pulang: 2.5, kereta: 0.5, teleport: 0.5, longsor: 1, gempa: 1, beliung: 1, pandemi: 1 }
    for (const [id, n] of Object.entries(minta)) assert.ok(Math.abs(P.get(id as Kartu)! / P.get('payung')! - n / minta.payung) < 1e-9, `${mode} ${id}`)
    for (const id of TINGKAT[0][1]) assert.equal(P.get(id), Math.max(...P.values()))
  }
  for (const [nama, L] of TINGKAT) for (const id of L) assert.equal(KARTU.find(k => k.id === id)!.langka, /angka/.test(nama) ? nama : undefined, id)
})

for (const mode of ['santai', 'gelut'] as Mode[]) test(`bot ${mode}: jawabannya selalu sah, tidak bergantung pada kartu lawan, dan lebih sering menang daripada sistem`, () => {
  let menang = 0; const N = 800
  for (let i = 0; i < N; i++) {
    const g = new Permainan(opsi(i * 17 + 3, mode, 2, 1 + i % 4)), r = pengacak(i + 5), bot = i % 2
    for (let n = 0; g.tanya; n++) {
      assert.ok(n < 20000); const j: Jawab = {}
      for (const p of g.tanya.pemain) {
        if (g.tanya.jenis === 'cepat') { j[p] = { a: 'cepat', dorong: Math.floor(r() * 101) }; continue }
        if (p !== bot) { j[p] = g.otomatis(p, r); continue }
        const biji = Math.floor(r() * 1e9), lawan = g.s.pemain[1 - p], asli = lawan.kartu; j[p] = putuskan(g, p, pengacak(biji)); assert.ok(g.sah(p, j[p]!), JSON.stringify([g.tanya, j[p]]))
        lawan.kartu = asli.map(() => 'kerbau' as Kartu); assert.deepEqual(putuskan(g, p, pengacak(biji)), j[p]); lawan.kartu = asli
      }
      g.jawab(j)
    }
    if (g.s.urutan![0] === bot) menang++
  }
  console.log(`bot ${mode}: menang ${(menang / N * 100).toFixed(0)}% melawan sistem`); assert.ok(menang > N * 0.52, `menang ${menang} dari ${N}`)
})

test('tenaga dadu: pasangan yang dipilih naik 15 persen, sisanya terbagi rata', () => {
  const N = 60000
  for (const [z, tenaga] of [undefined, ...TENAGA].map(t => [t ? TENAGA.indexOf(t) : -1, t] as const)) {
    const d = new Permainan(opsi(7)) as unknown as { dadu(t?: Tenaga): number }, n = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) n[d.dadu(tenaga) - 1]++
    n.forEach((x, i) => { const harap = z < 0 ? 1 / 6 : Math.floor(i / 2) === z ? (1 / 3 + 0.15) / 2 : (1 - 1 / 3 - 0.15) / 4; assert.ok(Math.abs(x / N - harap) < 0.007, `${tenaga} angka ${i + 1}: ${x / N}, harusnya ${harap}`) })
  }
})

test('tangan penuh: satu kartu dibuang dulu, baru kartu barunya dipakai atau disimpan', () => {
  type T = { jenis: string; kartu: Kartu; penuh: boolean; bisa: boolean }; type M = { misteri(p: number, n: number): Generator<T, void, Jawab> }
  const n = { buang: 0, simpan: 0, pakai: 0, tahan: 0 }
  for (const mode of ['santai', 'gelut'] as Mode[]) for (let b = 0; b < 200; b++) for (const i of mode === 'gelut' ? [0, 1] : [0]) for (const cara of ['buang', 'simpan', 'pakai'] as const) {
    const g = new Permainan(opsi(b, mode)), lama: Kartu[] = mode === 'gelut' ? ['ojek', 'payung'] : ['ojek']; g.ambil(); g.s.pemain[0].petak = 5; g.s.pemain[0].kartu = [...lama]
    const x = (g as unknown as M).misteri(0, 5), t = x.next().value; if (!t) continue   // bencana: tidak ada pertanyaan
    g.tanya = t as never; assert.ok(t.penuh && !g.sah(0, { a: 'pakai' }) && !g.sah(0, { a: 'simpan' }) && !g.sah(0, { a: 'ganti', i: lama.length }) && g.sah(0, { a: 'buang' }) && g.sah(0, { a: 'ganti', i }))
    if (cara === 'buang') { assert.ok(x.next({ 0: { a: 'buang' } }).done); assert.deepEqual(g.s.pemain[0].kartu, lama); n.buang++; continue }
    const sisa = lama.filter((_, j) => j !== i), u = x.next({ 0: { a: 'ganti', i } }); assert.ok(g.ambil().some(k => k.j === 'buang' && k.lama))
    if (!t.bisa) { assert.ok(u.done); assert.deepEqual(g.s.pemain[0].kartu, [...sisa, t.kartu]); n.tahan++; continue }   // Kartu Tahan langsung tersimpan
    assert.deepEqual(g.s.pemain[0].kartu, sisa); const v = u.value as T; assert.ok(v.jenis === 'misteri' && v.kartu === t.kartu && !v.penuh && v.bisa); g.tanya = v as never; assert.ok(g.sah(0, { a: cara }) && !g.sah(0, { a: 'buang' }))
    if (cara === 'simpan') { assert.ok(x.next({ 0: { a: 'simpan' } }).done); assert.deepEqual(g.s.pemain[0].kartu, [...sisa, t.kartu]); n.simpan++ }
    else { x.next({ 0: { a: 'pakai' } }); assert.deepEqual(g.s.pemain[0].kartu, sisa); n.pakai++ }
  }
  assert.ok(Object.values(n).every(x => x > 20), JSON.stringify(n))
})
test('dua dadu: angka kembar memberi kocokan lagi dengan dua dadu, yang ketiga hangus', () => {
  const n = { lagi: 0, hangus: 0, kartu: 0 }
  for (let i = 0; i < 1500; i++) {
    const { semua } = mainkan(opsi(i, i % 3 ? 'gelut' : 'santai')); semua.forEach((k, m) => {
      if (k.j === 'hangus' && k.kembar) { n.hangus++; const d = semua[m - 1]; assert.ok(d.j === 'dadu' && d.ke === 3 && d.angka.length === 2 && d.angka[0] === d.angka[1]); assert.notEqual(semua[m + 1]?.j, 'jalan') }
      if (k.j !== 'dadu' || k.ke === 1) return
      const d = semua.slice(0, m).findLast(x => x.j === 'dadu' && x.p === k.p && x.alasan === k.alasan && x.ke === k.ke - 1); assert.ok(d?.j === 'dadu' && d.angka.length === k.angka.length)
      if (k.angka.length === 2) { assert.equal(d.angka[0], d.angka[1]); n.lagi++; if (k.alasan === 'kartu') n.kartu++ } else assert.equal(d.angka[0], 6)
    })
  }
  assert.ok(n.lagi > 100 && n.hangus > 2 && n.kartu > 10, JSON.stringify(n))
})
test('bencana: ular dan tangga di petak tujuan berlaku, tanpa duel dan tanpa petak yang terisi dua orang', () => {
  const n = { ular: 0, tangga: 0, geser: 0, penawar: 0 }
  for (let i = 0; i < 6000; i++) {
    const mode: Mode = i % 2 ? 'gelut' : 'santai', o = opsi(i, mode, 5, 1 + i % 4), P = bacaPapan(mode, o.papan), g = new Permainan(o), r = pengacak(i), S = new Set<number>(); g.ambil()
    while (S.size < 5) S.add(2 + Math.floor(r() * (P.akhir - 8))); [...S].forEach((x, j) => { g.s.pemain[j].petak = x; if (r() < 0.2) g.s.pemain[j].kartu = ['penawar'] })
    ;(g as unknown as { bencana(p: number, k: Bencana): void }).bencana(0, (['longsor', 'gempa', 'beliung'] as const)[i % 3]); const L = g.ambil().filter(k => k.j !== 'kartuku' && k.j !== 'landmarkTutup')
    assert.equal(L[0].j, 'bencana'); for (const k of L.slice(1)) {
      assert.ok(k.j === 'ular' || k.j === 'tangga' || k.j === 'penawar', k.j); if (k.j === 'penawar') { n.penawar++; continue }
      const ujung = (k.j === 'ular' ? P.ular : P.tangga).get(k.dari); assert.ok(ujung !== undefined); n[k.j]++; if (k.ke !== ujung) n.geser++; if (mode === 'gelut') assert.ok(g.s.terbuka.includes(k.dari))
    }
    const kena = L[0].j === 'bencana' ? L[0].kena : [], isi = g.s.pemain.map(p => p.petak); assert.equal(new Set(isi.filter(x => x > 1)).size, isi.filter(x => x > 1).length); assert.ok(isi.every(x => x > 0 && x < P.akhir))
    for (const { p } of kena) assert.ok(!P.tangga.has(isi[p]) && (!P.ular.has(isi[p]) || L.some(k => k.j === 'penawar' && k.p === p)))   // tidak ada yang tertinggal di kaki tangga atau kepala ular
  }
  assert.ok(n.ular > 200 && n.tangga > 200 && n.geser > 5 && n.penawar > 20, JSON.stringify(n))
})

test('satu kartu per giliran, dan hanya di giliran sendiri: kartu dari efek pemain lain disimpan atau dibuang', () => {
  const n = { giliran: 0, sekali: 0, duel: 0 }
  for (const mode of ['santai', 'gelut'] as Mode[]) for (let i = 0; i < 150; i++) {
    let giliran = -1, dipakai = 0, kalah = false   // kalah: yang bergiliran baru saja dimundurkan oleh duel
    mainkan(opsi(i * 31 + 7, mode, 2 + i % 4, 1 + i % 4), (g, K) => {
      for (const k of K) { if (k.j === 'giliran' || k.j === 'terlewat') { giliran = k.p; dipakai = 0 } if (k.j === 'giliran' || k.j === 'dadu') kalah = false; if (k.j === 'duelSelesai' && k.mundur.some(x => x.p === giliran)) kalah = true; if (k.j === 'pakai') { assert.equal(k.p, giliran, 'kartu dipakai di luar giliran'); assert.equal(++dipakai, 1, 'dua kartu dalam satu giliran') } }
      const t = g.tanya; if (t?.jenis === 'giliran' && dipakai) assert.ok(t.kartu.every(k => !k.bisa))
      if (t?.jenis === 'misteri' && kalah && t.pemain[0] === giliran) assert.ok(!t.bisa, 'kartu dari duel tidak boleh langsung dipakai')
      if (t?.jenis !== 'misteri' || !t.sebab) return
      const p = t.pemain[0]; n[t.sebab]++; assert.equal(t.sebab, p !== giliran ? 'giliran' : dipakai ? 'sekali' : 'duel'); assert.ok(!t.bisa && !g.sah(p, { a: 'pakai' }) && g.sah(p, t.penuh ? { a: 'ganti', i: 0 } : { a: 'simpan' }) && g.sah(p, { a: 'buang' }))
    })
  }
  assert.ok(n.giliran > 20 && n.sekali > 20 && n.duel > 5, JSON.stringify(n))
})

/** Satu landmark dijalankan langsung dengan pemain 0 di petaknya. isi: petak pemain lain, dihitung dari petak landmark. */
function injak(k: number, jarak: number[], x: { mode?: Mode; papan?: number; biji?: number; kartu?: number[] } = {}) {
  const mode = x.mode ?? 'santai', papan = x.papan ?? 1, P = bacaPapan(mode, papan), n = [...P.landmark].find(([, v]) => v === k)![0], g = new Permainan(opsi(x.biji ?? 1, mode, 1 + jarak.length, papan)); g.ambil()
  g.s.pemain.forEach((d, i) => { d.petak = i ? n + jarak[i - 1] : n; d.kartu = Array.from({ length: x.kartu?.[i] ?? 0 }, () => 'payung' as const) }); habiskan(bebas(g).landmark(0, k)); return { g, P, n, K: g.ambil(), petak: g.s.pemain.map(d => d.petak) }
}
test('landmark hanya aktif dari langkah dadu, dan alasannya dikabarkan', () => {
  const P = bacaPapan('santai', 1), petak = [...P.landmark.keys()].find(n => n > 12 && ![1, 2, 3, 4].some(k => P.landmark.has(n - k)))!, k = P.landmark.get(petak)!
  const coba = (f: (g: Permainan) => Generator<unknown, void, Jawab>, atur?: (g: Permainan) => void) => { const g = new Permainan(opsi(1, 'santai', 2)); g.ambil(); g.s.pemain[0].petak = petak - 4; atur?.(g); habiskan(f(g)); const K = g.ambil(), t = K.find(x => x.j === 'landmarkTutup' && x.landmark === k); return { g, muncul: K.some(x => x.j === 'landmark' && x.p === 0 && x.landmark === k), sebab: t?.j === 'landmarkTutup' ? t.sebab : undefined, oleh: t?.j === 'landmarkTutup' ? t.oleh : undefined } }
  const dadu = coba(g => bebas(g).maju(0, 4, true)); assert.ok(dadu.muncul); assert.deepEqual(dadu.g.s.istirahat, [{ landmark: k, p: 0 }])
  const efek = coba(g => bebas(g).maju(0, 4)); assert.ok(!efek.muncul); assert.equal(efek.sebab, 'langkah'); assert.deepEqual(efek.g.s.istirahat, [], 'landmark tetap tersedia')
  assert.equal(coba(g => { g.s.pemain[0].petak = petak; return bebas(g).mendarat(0) }).sebab, 'langkah')
  const tidur = coba(g => bebas(g).maju(0, 4, true), g => { g.s.istirahat = [{ landmark: k, p: 1 }] }); assert.ok(!tidur.muncul); assert.deepEqual([tidur.sebab, tidur.oleh], ['istirahat', 1])
})
test('di ribuan permainan: landmark selalu dari dadu giliran atau kartu, istirahat tepat satu putaran, dan boleh dipakai berkali-kali', () => {
  let ulang = 0, tutup = 0
  for (const mode of ['santai', 'gelut'] as Mode[]) for (let i = 0; i < 400; i++) {
    const { semua } = mainkan(opsi(i * 7 + 3, mode, 2 + i % 4, 1 + i % 4)), libur = new Map<number, number>(), pernah = new Set<string>(); let pulih: number[] = []
    semua.forEach((k, n) => {
      if (k.j === 'landmarkMuncul') { pulih = k.landmark; for (const x of k.landmark) assert.ok(libur.has(x)); return }
      if (k.j === 'giliran' || k.j === 'terlewat') { const harus = [...libur].filter(([, p]) => p === k.p).map(([x]) => x); assert.deepEqual([...pulih].sort(), harus.sort(), 'pulih tepat di giliran pemakainya'); harus.forEach(x => libur.delete(x)); pulih = [] }
      if (k.j === 'landmarkTutup') { tutup++; if (k.sebab === 'istirahat') assert.equal(libur.get(k.landmark), k.oleh); if (k.sebab === 'langkah') assert.ok(!libur.has(k.landmark)) }
      if (k.j !== 'landmark') return
      assert.ok(!libur.has(k.landmark), 'landmark yang istirahat tidak aktif'); libur.set(k.landmark, k.p); const kunci = `${k.p}-${k.landmark}`; if (pernah.has(kunci)) ulang++; pernah.add(kunci)
      let m = n - 1; while (['duelSelesai', 'rondeKgb', 'rondeOtak', 'rondeCepat', 'duel', 'kartuku'].includes(semua[m].j) || (semua[m] as { p?: number }).p !== k.p) m--   // duel di petak itu boleh terjadi lebih dulu
      assert.equal(semua[m].j, 'jalan', `landmark setelah ${semua[m].j}`); const asal = semua[m - 1]; assert.ok(asal.j === 'dadu' && asal.alasan !== 'landmark', `langkahnya dari ${JSON.stringify(asal)}`)
    })
  }
  assert.ok(ulang > 20 && tutup > 100, JSON.stringify({ ulang, tutup }))
})
test('Danau Toba: maju 10, yang dilintasi mundur 1 ke petak kosong, yang di petak tujuan berduel', () => {
  const a = injak(0, [3, 4, 11, -2]), e = a.K.find(x => x.j === 'ombak')!; assert.ok(e.j === 'ombak'); assert.deepEqual([e.dari, e.ke], [a.n, a.n + 10])
  assert.deepEqual(e.kena, [{ p: 1, dari: a.n + 3, ke: a.n + 2 }, { p: 2, dari: a.n + 4, ke: a.n + 3 }]); assert.deepEqual(a.petak.slice(3), [a.n + 11, a.n - 2])
  assert.deepEqual((injak(0, [1]).K.find(x => x.j === 'ombak') as { kena: unknown }).kena, [{ p: 1, dari: a.n + 1, ke: a.n }], 'boleh mundur ke petak danau yang sudah ditinggalkan')
  const b = injak(0, [10]).K; assert.ok(b.some(x => x.j === 'duel')); assert.deepEqual((b.find(x => x.j === 'ombak') as { kena: unknown }).kena, [])
})
test('Rumah Gadang: maju 5, semua yang ada di 5 petak di belakangnya maju 2', () => {
  const { K, n } = injak(1, [-1, -5, -6, 2]), J = K.filter(x => x.j === 'jalan').map(x => x.j === 'jalan' ? [x.p, x.dari, x.langkah] : [])
  assert.deepEqual(J, [[0, n, 5], [1, n - 1, 2], [2, n - 5, 2]])
})
test('Angklung: semua lawan di papan kehilangan satu kartu, pemakai maju 3 petak per kartu dan paling sedikit 3', () => {
  const coba = (petak: number[], kartu: number[]) => { const g = new Permainan(opsi(1, 'gelut', petak.length)); g.ambil(); g.s.pemain.forEach((d, i) => { d.petak = petak[i]; d.kartu = Array.from({ length: kartu[i] }, () => 'payung' as const) }); bebas(g).landmark(0, 3).next(); const K = g.ambil(), r = K.find(x => x.j === 'rontok'), l = K.find(x => x.j === 'jalan'); assert.ok(l?.j === 'jalan' && l.p === 0); return { kartu: g.s.pemain.map(d => d.kartu.length), kena: r?.j === 'rontok' ? r.kena : null, langkah: l.langkah } }
  assert.deepEqual(coba([60, 90, 5, 61, 0], [2, 2, 1, 0, 1]), { kartu: [2, 1, 0, 0, 1], kena: [1, 2], langkah: 6 })   // jarak tidak berpengaruh; yang di luar papan aman
  assert.deepEqual(coba([60, 90], [1, 0]), { kartu: [1, 0], kena: null, langkah: 3 })
})
test('Monas: enam petak di depan dengan isinya, termasuk ular dan tangga yang belum terbuka', () => {
  const lihat = new Set<string>()
  for (const mode of ['santai', 'gelut'] as Mode[]) for (const papan of [1, 2, 3, 4]) {
    const P = bacaPapan(mode, papan); for (let n = 2; n < P.akhir - 10; n++) {
      const g = new Permainan(opsi(1, mode, 2, papan)); g.s.pemain[0].petak = n; g.s.pemain[1].petak = n + 2; const jalan = bebas(g).landmark(0, 2), t = jalan.next().value as { pilihan: number[]; isi: { apa: string; ke?: number; q?: number }[] }
      assert.deepEqual(t.pilihan, [1, 2, 3, 4, 5, 6]); t.isi.forEach((x, i) => { const m = n + i + 1; lihat.add(x.apa); if (i === 1) assert.deepEqual(x, { apa: 'lawan', q: 1 }); else { assert.equal(x.apa === 'ular' ? x.ke : undefined, P.ular.get(m)); assert.equal(x.apa === 'tangga' ? x.ke : undefined, P.tangga.get(m)); assert.equal(x.apa === 'misteri', P.kotak.has(m)) } })
      assert.deepEqual(g.s.terbuka, [], 'isi yang terlihat tidak ikut terbuka untuk semua'); jalan.next({ 0: { a: 'pilih', n: 4 } }); assert.ok(g.ambil().some(x => x.j === 'jalan' && x.p === 0 && x.langkah === 4))
    }
  }
  assert.deepEqual([...lihat].sort(), ['kosong', 'landmark', 'lawan', 'misteri', 'tangga', 'ular'])
})
test('Borobudur: satu dadu, langkah dikali 3', () => { for (let i = 0; i < 20; i++) { const d = injak(4, [], { biji: i }).K.find(x => x.j === 'dadu')!; assert.ok(d.j === 'dadu' && d.kali === 3 && d.angka.length === 1 && d.langkah === d.angka[0] * 3) } })
test('Kapal Pinisi: sampai ujung baris di semua papan, tidak pernah berhenti di kepala ular', () => {
  for (const mode of ['santai', 'gelut'] as Mode[]) for (const papan of [1, 2, 3, 4]) {
    const { K, n, P } = injak(7, [], { mode, papan }), j = K.find(x => x.j === 'jalan')!; assert.ok(j.j === 'jalan'); const lebar = mode === 'gelut' ? 15 : 10, ujung = Math.ceil(n / lebar) * lebar
    assert.equal(j.ke, P.ular.has(ujung) ? ujung - 1 : ujung); assert.ok(j.langkah > 0 && !P.ular.has(j.ke), `${mode} ${papan}`)
  }
})
test('Komodo: depan dulu, lalu 10 petak ke belakang, mundur 3 sampai 6 petak dan pemakainya maju sebanyak itu', () => {
  const lempar = new Set<number>()
  const coba = (petak: number[], biji = 1) => { const g = new Permainan(opsi(biji, 'santai', petak.length)); g.ambil(); petak.forEach((n, i) => { g.s.pemain[i].petak = n }); habiskan(bebas(g).landmark(0, 8)); const K = g.ambil(), k = K.find(x => x.j === 'komodo'); if (k?.j !== 'komodo') { assert.ok(K.some(x => x.j === 'landmarkTutup' && x.sebab === 'mangsa')); return null } lempar.add(k.dari - k.ke); assert.ok(g.s.urutan || K.some(x => x.j === 'jalan' && x.p === 0 && x.langkah === k.dari - k.ke)); return [k.q, k.dari] }
  assert.deepEqual(coba([50, 49, 60]), [2, 60])        // di depan lebih diutamakan walaupun yang di belakang lebih dekat
  assert.deepEqual(coba([50, 46, 48]), [2, 48])        // tidak ada di depan: yang terdekat di belakang
  assert.deepEqual(coba([50, 40, 20]), [1, 40])        // tepat 10 petak
  assert.equal(coba([50, 39, 20]), null)               // terlalu jauh di belakang
  assert.equal(coba([4, 1]), null)                     // petak 1 tidak bisa mundur
  assert.equal(coba([50, 0]), null)                    // di luar papan aman
  for (let i = 0; i < 60; i++) coba([50, 60], i); assert.deepEqual([...lempar].sort(), [3, 4, 5, 6])
})
test('terlempar oleh Danau Toba dan Komodo: tangga dan kotak misteri tidak berlaku, ular tetap berlaku, di kedua mode', () => {
  const n = { ular: 0, tangga: 0, kotak: 0 }
  for (const mode of ['santai', 'gelut'] as Mode[]) for (const papan of [1, 2, 3, 4]) {
    const P = bacaPapan(mode, papan), danau = [...P.landmark].find(([, k]) => k === 0)![0], isi = (x: number) => P.ular.has(x) ? 'ular' : P.tangga.has(x) ? 'tangga' : P.kotak.has(x) ? 'kotak' : null
    const periksa = (g: Permainan, K: Kejadian[], ke: number, sebab: string) => {
      const apa = isi(ke); if (!apa) return; n[apa]++; const k = K.filter(x => 'p' in x && x.p === 1), pesan = `${sebab} ${mode}-${papan} petak ${ke}`
      assert.ok(!k.some(x => x.j === 'tangga' || x.j === 'kotak'), pesan); assert.equal(g.s.pemain[1].kartu.length, 0, pesan)
      const akhir = apa === 'ular' ? P.ular.get(ke)! : ke; assert.equal(k.some(x => x.j === 'ular'), apa === 'ular', pesan); if (!P.ular.has(akhir)) assert.equal(g.s.pemain[1].petak, akhir, pesan)
      if (P.kotak.has(akhir)) assert.ok(g.s.kotakHilang.includes(akhir), pesan); if (apa === 'tangga') assert.ok(!g.s.terbuka.includes(ke), pesan)
    }
    for (let d = 1; d < 10; d++) { const g = new Permainan(opsi(1, mode, 2, papan)); g.ambil(); g.s.pemain[0].petak = danau; g.s.pemain[1].petak = danau + d; bebas(g).landmark(0, 0).next(); periksa(g, g.ambil(), danau + d - 1, 'toba') }
    for (let q = 12; q < P.akhir - 3; q++) for (let biji = 1; biji < 4; biji++) {
      const g = new Permainan(opsi(biji, mode, 2, papan)); g.ambil(); g.s.pemain[0].petak = 2; g.s.pemain[1].petak = q; bebas(g).landmark(0, 8).next(); const K = g.ambil(), k = K.find(x => x.j === 'komodo')!; assert.ok(k.j === 'komodo')
      const m = K.findIndex((x, i) => i > K.indexOf(k) && x.j === 'jalan'); if (!K.slice(m).some(x => x.j === 'duel')) periksa(g, K.slice(0, m), k.ke, 'komodo')
    }
  }
  assert.ok(n.ular > 50 && n.tangga > 50 && n.kotak > 50, JSON.stringify(n))
})
test('pilihan landmark: 10 detik di santai, 5 detik di gelut', () => {
  for (const [mode, detik] of [['santai', 10], ['gelut', 5]] as [Mode, number][]) { const g = new Permainan(opsi(1, mode, 2)); g.s.pemain[0].petak = 50; const t = (bebas(g).landmark(0, 6).next().value) as { jenis: string; detik: number }; assert.deepEqual([t.jenis, t.detik], ['landmark', detik]) }
})

const NAMA_BENCANA: Bencana[] = ['longsor', 'gempa', 'beliung', 'pandemi']
/** Pemain acak di papan, satu bencana, lalu kejadian dan keadaannya. */
function bencanai(k: Bencana, i: number, isi?: number[]) {
  const mode = i % 2 ? 'gelut' : 'santai', g = new Permainan(opsi(i, mode, isi?.length ?? 2 + i % 4)), r = pengacak(i + 7), akhir = mode === 'gelut' ? 150 : 100, dipakai = new Set<number>()
  g.s.pemain.forEach((d, x) => { if (isi) { d.petak = isi[x]; return } do d.petak = 1 + Math.floor(r() * (akhir - 1)); while (d.petak > 1 && dipakai.has(d.petak)); dipakai.add(d.petak) })
  if (!isi) g.s.pemain[0].petak ||= 1; g.s.pemain.forEach(d => { d.kartu = ['payung'] }); g.ambil()
  const awal = g.s.pemain.map(d => d.petak); bebas(g).bencana(0, k); const L = g.ambil(), e = L[0]; assert.ok(e.j === 'bencana' && e.kartu === k && L.slice(1).every(x => x.j === 'ular' || x.j === 'tangga' || x.j === 'landmarkTutup'))
  const kini = awal.map((n, p) => e.kena.find(x => x.p === p)?.ke ?? n), naik = kini.filter(n => n > 1); assert.equal(new Set(naik).size, naik.length, 'selalu ke petak kosong')
  assert.ok(kini.every(n => n >= 0 && n < akhir), 'tidak pernah sampai ke petak terakhir'); assert.ok(g.s.pemain.every(d => d.kartu.length === 1), 'kartu Tahan tidak terpakai'); assert.equal(g.s.urutan, null)
  const P = bacaPapan(mode, g.opsi.papan); for (const x of e.kena) if (P.kotak.has(x.ke)) assert.ok(g.s.kotakHilang.includes(x.ke), 'kotak di petak tujuan hilang tanpa dibuka')
  return { g, e, awal, kini, lebar: mode === 'gelut' ? 15 : 10 }
}

test('longsor: semua turun ke petak tepat di bawahnya, baris pertama dan yang di luar papan aman', () => {
  for (let i = 0; i < 2000; i++) {
    const { e, awal, kini, lebar } = bencanai('longsor', i), kolom = (n: number) => { const b = Math.floor((n - 1) / lebar), x = (n - 1) % lebar; return b % 2 ? lebar - 1 - x : x }, baris = (n: number) => Math.floor((n - 1) / lebar)
    awal.forEach((n, p) => { if (baris(n) === 0) return assert.equal(kini[p], n); if (baris(n) > 1) { assert.equal(baris(kini[p]), baris(n) - 1); assert.equal(kolom(kini[p]), kolom(n)) } else assert.ok(baris(kini[p]) === 0) })
    assert.equal(e.kena.length, awal.filter(n => baris(n) > 0).length)
  }
  assert.deepEqual(bencanai('longsor', 0, [0, 15, 6]).kini, [0, 5, 6])   // 15 tepat di atas 6, yang sudah terisi
})
test('gempa bumi: semua di papan terlempar 2 sampai 10 petak, ke depan atau ke belakang', () => {
  let maju = 0, mundur = 0
  for (let i = 0; i < 3000; i++) { const { awal, kini } = bencanai('gempa', i); awal.forEach((n, p) => { const d = kini[p] - n; assert.ok(Math.abs(d) >= 2 && Math.abs(d) <= 10, `${n} ke ${kini[p]}`); if (d > 0) maju++; else mundur++ }) }
  assert.ok(maju > 1000 && mundur > 1000); assert.deepEqual(bencanai('gempa', 0, [5, 0]).kini[1], 0)
})
test('puting beliung: tepat satu pemain mundur 10 sampai 20 petak, paling jauh ke petak 1', () => {
  const kena = new Set<number>()
  for (let i = 0; i < 2000; i++) { const { e, awal, kini } = bencanai('beliung', i); assert.equal(e.kena.length, 1); const p = e.kena[0].p, d = awal[p] - kini[p]; kena.add(p); assert.ok(d <= 20 && (d >= 10 || kini[p] === 1)); awal.forEach((n, q) => q === p || assert.equal(kini[q], n)) }
  assert.equal(kena.size, 5)
})
test('pandemi: satu pemain (dua bila bermain berempat atau berlima) tertidur dan melewatkan tepat dua giliran, petaknya tetap', () => {
  const korban = new Set<number>()
  for (let i = 0; i < 1000; i++) { const { e, g, awal, kini } = bencanai('pandemi', i); assert.equal(e.tidur.length, Math.min(awal.filter(n => n > 0).length, awal.length > 3 ? 2 : 1), `${awal.length} pemain`); e.tidur.forEach(p => korban.add(p)); assert.equal(new Set(e.tidur).size, e.tidur.length); assert.deepEqual(kini, awal); g.s.pemain.forEach((d, p) => assert.equal(lewat(d), e.tidur.includes(p) ? 2 : 0)) }
  assert.equal(korban.size, 5); assert.deepEqual(bencanai('pandemi', 0, [9, 0, 0, 0]).e.tidur, [0])   // hanya satu yang sudah di papan
  let ada = 0
  for (let i = 0; i < 1500; i++) { const L = mainkan(opsi(i, i % 2 ? 'gelut' : 'santai')).semua; L.forEach((k, n) => {
    if (k.j !== 'bencana' || k.kartu !== 'pandemi') return
    for (const p of k.tidur) {   // giliran korban sesudahnya: dua kali terlewat, lalu normal; terhenti bila tertidur lagi atau permainan selesai
      const M = L.slice(n + 1), lagi = M.findIndex(x => (x.j === 'tidur' && x.p === p) || (x.j === 'bencana' && x.tidur.includes(p))), G = (lagi < 0 ? M : M.slice(0, lagi)).filter(x => (x.j === 'giliran' || x.j === 'terlewat' || (x.j === 'dadu' && x.alasan === 'giliran')) && x.p === p).map(x => x.j)
      assert.deepEqual(G.slice(0, 3), ['terlewat', 'terlewat', 'giliran'].slice(0, Math.min(3, G.length))); if (G.length > 2) ada++
    }
  }) }
  assert.ok(ada > 20, `${ada} kali`)
})
test('bencana tidak pernah ditanyakan, dipegang, atau dihitung sebagai pemakaian kartu', () => {
  const n: Record<string, number> = {}
  for (let i = 0; i < 1500; i++) mainkan(opsi(i, i % 2 ? 'gelut' : 'santai'), (g, L) => {
    const t = g.tanya; assert.ok(!(t?.jenis === 'misteri' && NAMA_BENCANA.includes(t.kartu as Bencana))); assert.ok(g.s.pemain.every(d => !d.kartu.some(k => NAMA_BENCANA.includes(k as Bencana))))
    L.forEach((k, x) => { if (k.j === 'bencana') { n[k.kartu] = (n[k.kartu] ?? 0) + 1; assert.equal(L[x - 1].j, 'kotak') } })
  })
  assert.deepEqual(Object.keys(n).sort(), [...NAMA_BENCANA].sort())
})
test('kalah duel: mundur 3 ke petak kosong, ular berlaku, tangga hanya di santai, kotak misteri hilang tanpa kartu', () => {
  const n = { tiga: 0, lebih: 0, kotak: 0, ular: 0, tanggaSantai: 0, tanggaGelut: 0, kotakSeri: 0 }
  for (const mode of ['santai', 'gelut'] as Mode[]) for (let i = 0; i < 400; i++) {
    const { semua } = mainkan(opsi(i * 13 + 3, mode, 2 + i % 4, 1 + i % 4)), { papan } = new Permainan(opsi(i * 13 + 3, mode, 2 + i % 4, 1 + i % 4)) as unknown as { papan: { ular: Map<number, number>; tangga: Map<number, number>; kotak: Set<number> } }
    semua.forEach((k, m) => {
      if (k.j === 'duelSelesai') {
        const seri = k.menang === null
        for (const x of k.mundur) {
          const jarak = x.dari - x.ke, L = semua.slice(m + 1).filter(y => !('untuk' in y) && (('p' in y && y.p === x.p) || ('q' in y && y.q === x.p)) && y.j !== 'landmarkTutup'), kini = L[0], akhir = L.find(y => y.j !== 'ular' && y.j !== 'tangga')
          if (seri) { if (kini?.j === 'kotak' && kini.petak === x.ke) n.kotakSeri++; continue }
          assert.notEqual(x.p, k.menang); if (x.ke > 1) assert.ok(jarak >= 3, `mundur ${jarak}`); if (jarak === 3) n.tiga++; else n.lebih++
          if (papan.kotak.has(x.ke)) n.kotak++; assert.notEqual(akhir?.j, 'kotak', 'yang kalah duel mendapat kartu')
          if (papan.ular.has(x.ke)) { n.ular++; assert.ok(kini && ['ular', 'penawar'].includes(kini.j), kini?.j) }
          if (papan.tangga.has(x.ke) && mode === 'santai') { n.tanggaSantai++; assert.equal(kini?.j, 'tangga') }
          if (mode === 'gelut') { if (papan.tangga.has(x.ke)) n.tanggaGelut++; const t = semua.findIndex((y, i) => i > m && y.j === 'tangga' && y.p === x.p), antara = semua.slice(m + 1, t).map(y => y.j); if (t > 0) assert.ok(antara.some(j => !['ular', 'landmarkTutup', 'penawar'].includes(j)), `yang kalah duel naik tangga di gelut: ${antara}`) }
        }
      }
    })
  }
  assert.ok(n.tiga > 200 && n.lebih > 20 && n.kotak > 50 && n.ular > 10 && n.tanggaSantai > 5 && n.tanggaGelut > 5 && n.kotakSeri > 0, JSON.stringify(n))
})
test('Uji Otak: poin hanya untuk jawaban benar yang tercepat', () => {
  const satu = (jawab: (kunci: number) => Jawab) => {
    for (let i = 0; ; i++) {
      const g = new Permainan(opsi(i, 'santai', 2)); g.s.pemain[0].petak = g.s.pemain[1].petak = 20; g.ambil(); const x = bebas(g).duel(0, 1); let t = x.next({}).value as Pertanyaan
      if (t.jenis !== 'otak') continue
      const [a, o, b] = t.soal.split(' '), h = o === '+' ? +a + +b : o === '-' ? +a - +b : o === 'x' ? +a * +b : +a / +b; x.next(jawab(t.opsi.indexOf(h)))
      const k = g.ambil().find(k => k.j === 'rondeOtak')!; assert.ok(k.j === 'rondeOtak'); return k
    }
  }
  const j = (i: number, ms: number): Jawaban => ({ a: 'otak', i, ms })
  assert.deepEqual(satu(k => ({ 0: j(k, 2100), 1: j(k, 1400) })).poin, [false, true])
  assert.deepEqual(satu(k => ({ 0: j(k, 900), 1: j(k, 1400) })).poin, [true, false])
  assert.deepEqual(satu(k => ({ 0: j((k + 1) % 4, 500), 1: j(k, 3000) })).poin, [false, true])   // cepat tetapi salah
  assert.deepEqual(satu(k => ({ 0: j(k, 1000), 1: j(k, 1000) })).poin, [true, true])   // persis bersamaan
  assert.deepEqual(satu(k => ({ 0: j((k + 1) % 4, 500) })).poin, [false, false]); assert.deepEqual(satu(k => ({ 0: j(k, 900), 1: j(k, 1400) })).ms, [900, 1400])
})

test('gelut: kartu super langka termasuk bencana keluar paling sedikit dua kali di hampir setiap permainan; santai tetap langka', () => {
  const hitung = (mode: Mode) => { let dua = 0, jumlah = 0; for (let i = 0; i < 300; i++) { const { g } = mainkan(opsi(i * 13 + 5, mode, 2 + i % 4, 1 + i % 4)), n = (g as unknown as { superLangka: number }).superLangka; jumlah += n; if (n >= 2) dua++ } return { dua: dua / 300, rata: jumlah / 300 } }
  const G = hitung('gelut'), S = hitung('santai'); console.log('super langka per permainan', G, S); assert.ok(G.dua > 0.98 && G.rata < 4.5, JSON.stringify(G)); assert.ok(S.rata < 1, JSON.stringify(S))
})

test('di luar papan angka 6 keluar 25 persen di santai dan 20 persen di gelut, apa pun tenaganya, lalu kembali seperti biasa', () => {
  for (const [mode, harap] of [['santai', 0.25], ['gelut', 0.2]] as const) for (const tenaga of ['lemah', 'kuat', undefined] as const) {
    let enam = 0, n = 0; for (let b = 1; n < 6000; b++) { const g = new Permainan({ ...opsi(b, mode, 2), pemain: 2 }); g.ambil(); while (g.s.pemain.some(p => !p.petak) && n < 6000) { const p = g.tanya!.pemain[0], luar = !g.s.pemain[p].petak; g.jawab({ [p]: { a: 'kocok', ...(tenaga ? { tenaga } : {}) } }); const d = g.ambil().find(k => k.j === 'dadu' && k.p === p); if (luar && d?.j === 'dadu') { n++; if (d.angka[0] === 6) enam++ } if (g.tanya!.jenis !== 'giliran' && g.tanya!.jenis !== 'kocok') break } }
    assert.ok(Math.abs(enam / n - harap) < 0.02, `${mode} ${tenaga}: ${enam / n}`)
  }
})
test('statistik dan medali cocok dengan kejadian permainan', () => {
  const kena = { ular: 0, tangga: 0, landmark: 0, serang: 0, diserang: 0, misteri: 0, menang: 0, poin: 0 } as Record<string, number>
  for (let b = 1; b <= 40; b++) {
    const g = new Permainan(opsi(b, b % 2 ? 'gelut' : 'santai', 4)), K = [...g.ambil()], r = pengacak(b); for (let n = 0; g.tanya && n < 4000; n++) { const j: Jawab = {}; for (const p of g.tanya.pemain) j[p] = g.otomatis(p, r); g.jawab(j); K.push(...g.ambil()) }
    const S = g.s.stat, hitung = (p: number, f: (k: Kejadian) => boolean) => K.filter(f).length; assert.ok(g.s.urutan)
    S.forEach((x, p) => {
      assert.equal(x.ular, hitung(p, k => k.j === 'ular' && k.p === p)); assert.equal(x.misteri, hitung(p, k => k.j === 'kotak' && k.p === p)); assert.equal(x.menang, hitung(p, k => k.j === 'duelSelesai' && k.menang === p)); assert.equal(x.kocok, hitung(p, k => k.j === 'dadu' && k.p === p))
      assert.equal(x.poin, K.reduce((n, k) => n + (k.j === 'dadu' && k.p === p ? k.angka.reduce((a, c) => a + c) : 0), 0)); assert.ok(x.menang <= x.duel && x.enam <= x.kocok * 2)
    })
    assert.equal(S.reduce((n, x) => n + x.serang, 0), S.reduce((n, x) => n + x.diserang, 0))
    for (const m of MEDALI) { const maks = Math.max(...S.map(x => x[m])); S.forEach((x, p) => assert.equal(g.s.medali[p].includes(m), maks > 0 && x[m] === maks)); if (maks) kena[m]++ }
    for (const L of g.s.medali) assert.equal(new Set(L).size, L.length)
  }
  for (const [m, n] of Object.entries(kena)) assert.ok(n > 5, `${m} hampir tidak pernah ada: ${n}`)
})
test('letak di papan: mulut tidak berurutan, tiga petak terakhir gelut bersih, Pinisi di awal barisnya', () => {
  for (const mode of ['santai', 'gelut'] as const) for (const no of [1, 2, 3, 4]) {
    const P = bacaPapan(mode, no), lebar = mode === 'gelut' ? 15 : 10, mulut = [...P.tangga.keys(), ...P.ular.keys()].sort((a, b) => a - b), isi = [...mulut, ...P.tangga.values(), ...P.ular.values(), ...P.kotak, ...P.landmark.keys()]
    mulut.slice(1).forEach((n, i) => assert.ok(n - mulut[i] > 1, `${mode}-${no}: ${mulut[i]} dan ${n}`)); assert.equal(new Set(isi).size, isi.length); assert.ok(!isi.includes(1) && !isi.includes(P.akhir))
    if (mode === 'gelut') assert.ok(!isi.some(n => n >= P.akhir - 3)); assert.ok(![...P.kotak, ...P.landmark.keys()].some(n => n >= P.akhir - 10)); const pinisi = [...P.landmark].find(([, k]) => k === 7)![0]; assert.ok(pinisi > 7 * lebar && pinisi <= 7 * lebar + 3)
    assert.deepEqual([P.tangga.size, P.ular.size, P.kotak.size, P.landmark.size], mode === 'gelut' ? [11, 13, 26, 10] : [8, 9, 12, 10])
  }
})
