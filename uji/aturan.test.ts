import test from 'node:test'
import assert from 'node:assert/strict'
import { lewat, Permainan, pengacak, TENAGA, type Jawab, type Jawaban, type Tenaga, type Kejadian, type Opsi, type Pertanyaan } from '../src/ular-tangga/aturan.ts'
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
  if (g.tanya?.jenis === 'misteri' && g.tanya.penuh && j.a === 'simpan') return r() < 0.5 ? { a: 'buang' } : { a: 'simpan', ganti: g.opsi.mode === 'gelut' ? Math.floor(r() * 2) : 0 }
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
    if (k.j === 'hangus') { hangus++; const d = semua[n - 1]; assert.ok(d.j === 'dadu' && d.ke === 3 && d.angka[0] === 6); assert.notEqual(semua[n + 1]?.j, 'jalan') }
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
  type G = Generator<{ jenis: string; detik: number }, void, Jawab>; type X = { giliran(p: number): G; pakai(p: number, k: Kartu, langsung: boolean): G }
  const g = new Permainan(opsi(3, 'gelut', 3)), lalu = (x: G, j: Jawab = {}) => x.next(j).value as { jenis: string; detik: number }; g.s.pemain.forEach((d, i) => { d.petak = 5 + i * 3 }); g.s.pemain[0].kartu = ['intip']; g.s.pemain[1].kartu = ['ojek']
  const x = (g as unknown as X).giliran(0); assert.equal(lalu(x).jenis, 'giliran'); const t = lalu(x, { 0: { a: 'kartu', i: 0 } }); assert.equal(t.jenis, 'intip'); assert.equal(t.detik, 5)
  g.tanya = { jenis: 'intip', pemain: [0], detik: 5 }; assert.ok(g.sah(0, { a: 'selesai' }) && !g.sah(0, { a: 'kocok' }) && !g.sah(1, { a: 'selesai' }) && g.sah(0, g.otomatis(0)))
  assert.equal(lalu(x).jenis, 'giliran'); assert.ok(g.s.pemain[0].mengintip)   // waktu habis juga lanjut ke dadu
  const y = (g as unknown as X).pakai(0, 'intip', true); assert.equal(lalu(y).jenis, 'intip'); assert.ok(y.next({}).done)
})
test('kartu tanpa efek tetap boleh dipakai, habis, lalu dikabarkan sebabnya', () => {
  type X = { pakai(p: number, k: Kartu, l: boolean, q?: number): Generator<{ jenis: string }, void, Jawab>; bisa(p: number, k: Kartu): boolean }
  const coba = (k: Kartu, siap: (s: Permainan['s']) => void, q?: number) => {
    const g = new Permainan(opsi(1, 'gelut', 3)), x = g as unknown as X; g.ambil(); g.s.pemain[0].petak = 40; g.s.pemain[1].petak = 60; siap(g.s); assert.ok(x.bisa(0, k), k)
    const e = x.pakai(0, k, false, q).next(); return { selesai: e.done, sebab: g.ambil().flatMap(y => y.j === 'percuma' ? [y.sebab] : []), s: g.s }
  }
  const sendiri = (s: Permainan['s']) => { s.pemain[1].petak = 0 }, hasil = (k: Kartu, siap: (s: Permainan['s']) => void, harap: string[], q?: number) => { const h = coba(k, siap, q); assert.ok(h.selesai, k); assert.deepEqual(h.sebab, harap, k); return h }
  for (const k of ['tersandung', 'ketiduran', 'pulang', 'rebut', 'tukar', 'teleport', 'intip'] as Kartu[]) hasil(k, sendiri, ['sendiri'])
  hasil('intip', () => {}, ['kosong']); hasil('rebut', () => {}, ['kosong']); hasil('kerbau', s => { s.pemain[1].petak = 71 }, ['jalur']); hasil('kerbau', s => { s.pemain[1].petak = 70 }, []); hasil('kerbau', sendiri, ['jalur'])
  hasil('pintas', s => { s.pemain[0].petak = 149 }, ['tangga']); hasil('dobel', s => { s.pemain[0].duaDadu = 2 }, ['dadu']); hasil('dobel', () => {}, []); hasil('tukar', s => { s.pemain[1].petak = 40 }, ['sama']); hasil('teleport', s => { s.pemain[1].petak = 40 }, ['sama'])
  assert.deepEqual(hasil('teleport', s => { s.pemain[1].kartu = ['payung', 'cermin']; s.pemain[2].petak = 90 }, [], 2).s.pemain.map(p => p.petak), [90, 60, 40])   // yang dipilih, bukan yang terdekat
  for (const k of ['tersandung', 'pulang'] as Kartu[]) assert.equal(hasil(k, s => { s.pemain[1].petak = 1 }, ['awal'], 1).s.pemain[1].petak, 1)
  assert.equal(hasil('ketiduran', s => { s.pemain[1].tidur = 3 }, ['tidur'], 1).s.pemain[1].tidur, 3); hasil('ketiduran', () => {}, [], 1)
})
test('kerbau: tanpa duel dan tanpa isi petak, selalu ke petak kosong', () => {
  for (let i = 0; i < 2000; i++) {
    const mode: Mode = i % 2 ? 'gelut' : 'santai', g = new Permainan(opsi(i, mode, 5, 1 + i % 4)), r = pengacak(i), a = 1 + Math.floor(r() * 60), S = new Set<number>(); g.ambil()
    while (S.size < 4) S.add(a + 1 + Math.floor(r() * 34)); g.s.pemain[0].petak = a; [...S].forEach((n, j) => { g.s.pemain[j + 1].petak = n })
    bebas(g).kerbau(0); const L = g.ambil(); assert.equal(L.length, 1); const k = L[0]; assert.ok(k.j === 'kerbau')
    assert.deepEqual(k.kena.map(x => x.dari), [...S].filter(n => n <= a + 30).sort((x, y) => x - y))
    const isi = g.s.pemain.map(p => p.petak).filter(n => n > 1); assert.equal(new Set(isi).size, isi.length); for (const x of k.kena) assert.ok(x.ke < x.dari)
  }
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

test('tangan penuh: buang kartu mempertahankan kartu lama, ganti membuang kartu yang dipilih', () => {
  type M = { misteri(p: number, n: number): Generator<{ jenis: string; kartu: Kartu; penuh: boolean; detik: number }, void, Jawab> }
  for (const mode of ['santai', 'gelut'] as Mode[]) for (let i = 0; i < 40; i++) for (const [jawab, harap] of [[{ a: 'buang' }, (l: Kartu[], _: Kartu) => l], [{ a: 'simpan', ganti: 0 }, (l: Kartu[], b: Kartu) => [...l.slice(1), b]], [{ a: 'simpan', ganti: 1 }, (l: Kartu[], b: Kartu) => [l[0], b]]] as [Jawaban, (l: Kartu[], b: Kartu) => Kartu[]][]) {
    if (mode === 'santai' && jawab.a === 'simpan' && jawab.ganti === 1) continue
    const g = new Permainan(opsi(i, mode)), lama: Kartu[] = mode === 'gelut' ? ['ojek', 'payung'] : ['ojek']; g.s.pemain[0].petak = 5; g.s.pemain[0].kartu = [...lama]
    const x = (g as unknown as M).misteri(0, 5), awal = x.next(); if (awal.done) continue   // bencana: tidak ada pertanyaan
    const t = awal.value; assert.ok(t.penuh); assert.equal(t.detik, 5); g.tanya = t as never; assert.ok(g.sah(0, jawab)); assert.ok(x.next({ 0: jawab }).done); assert.deepEqual(g.s.pemain[0].kartu, harap(lama, t.kartu))
    if (jawab.a === 'buang') assert.ok(g.ambil().some(k => k.j === 'buang'))
  }
  const g = new Permainan(opsi(1)); g.tanya = { jenis: 'misteri', pemain: [0], detik: 7, kartu: 'ojek', bisa: true, penuh: false }; assert.ok(!g.sah(0, { a: 'buang' }) && !g.sah(0, { a: 'simpan', ganti: 0 }) && g.sah(0, { a: 'simpan' }))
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
      const p = t.pemain[0]; n[t.sebab]++; assert.equal(t.sebab, p !== giliran ? 'giliran' : dipakai ? 'sekali' : 'duel'); assert.ok(!t.bisa && !g.sah(p, { a: 'pakai' }) && g.sah(p, { a: 'simpan' }) && g.sah(p, { a: 'buang' }))
    })
  }
  assert.ok(n.giliran > 20 && n.sekali > 20 && n.duel > 5, JSON.stringify(n))
})

test('landmark hanya muncul dari langkah dadu, bukan dari efek', () => {
  const P = bacaPapan('santai', 1), petak = [...P.landmark.keys()].find(n => n > 12 && ![1, 2, 3, 4].some(k => P.landmark.has(n - k)))!, k = P.landmark.get(petak)!
  const coba = (f: (g: Permainan) => Generator<unknown, void, Jawab>) => { const g = new Permainan(opsi(1, 'santai', 2)); g.ambil(); g.s.pemain[0].petak = petak - 4; habiskan(f(g)); return { g, muncul: g.ambil().some(x => x.j === 'landmark' && x.p === 0 && x.landmark === k) } }
  assert.equal(coba(g => bebas(g).maju(0, 4, true)).muncul, true)
  const efek = coba(g => bebas(g).maju(0, 4)); assert.equal(efek.muncul, false); assert.ok(!efek.g.s.pemain[0].landmark.includes(k), 'bonusnya tetap tersedia untuk kunjungan lewat dadu')
  assert.equal(coba(g => { g.s.pemain[0].petak = petak; return bebas(g).mendarat(0) }).muncul, false)
})
test('di ribuan permainan, setiap landmark didahului langkah dadu', () => {
  for (const mode of ['santai', 'gelut'] as Mode[]) for (let i = 0; i < 400; i++) {
    const { semua } = mainkan(opsi(i * 7 + 3, mode, 2 + i % 4, 1 + i % 4))
    semua.forEach((k, n) => {
      if (k.j !== 'landmark') return
      let m = n - 1; while (['duelSelesai', 'rondeKgb', 'rondeOtak', 'rondeCepat', 'duel', 'kartuku'].includes(semua[m].j) || (semua[m] as { p?: number }).p !== k.p) m--   // duel di petak itu boleh terjadi lebih dulu
      assert.equal(semua[m].j, 'jalan', `landmark setelah ${semua[m].j}`); const asal = semua[m - 1]; assert.ok(asal.j === 'dadu' || (asal.j === 'dipilih' && asal.landmark !== 6), `langkahnya dari ${JSON.stringify(asal)}`)
    })
  }
})
test('Komodo: depan dulu, lalu 5 petak ke belakang', () => {
  const coba = (petak: number[]) => { const g = new Permainan(opsi(1, 'santai', petak.length)); g.ambil(); petak.forEach((n, i) => { g.s.pemain[i].petak = n }); habiskan(bebas(g).landmark(0, 8)); const k = g.ambil().find(x => x.j === 'komodo'); return k?.j === 'komodo' ? [k.q, k.dari, k.ke] : null }
  assert.deepEqual(coba([50, 49, 60]), [2, 60, 57])        // di depan lebih diutamakan walaupun yang di belakang lebih dekat
  assert.deepEqual(coba([50, 46, 48]), [2, 48, 45])        // tidak ada di depan: yang terdekat di belakang
  assert.deepEqual(coba([50, 45, 20]), [1, 45, 42])        // tepat 5 petak
  assert.equal(coba([50, 44, 20]), null)                   // terlalu jauh di belakang
  assert.equal(coba([4, 1]), null)                         // petak 1 tidak bisa mundur
  assert.equal(coba([50, 0]), null)                        // di luar papan aman
})

const NAMA_BENCANA: Bencana[] = ['longsor', 'gempa', 'beliung', 'pandemi']
/** Pemain acak di papan, satu bencana, lalu kejadian dan keadaannya. */
function bencanai(k: Bencana, i: number, isi?: number[]) {
  const mode = i % 2 ? 'gelut' : 'santai', g = new Permainan(opsi(i, mode, isi?.length ?? 2 + i % 4)), r = pengacak(i + 7), akhir = mode === 'gelut' ? 150 : 100, dipakai = new Set<number>()
  g.s.pemain.forEach((d, x) => { if (isi) { d.petak = isi[x]; return } do d.petak = 1 + Math.floor(r() * (akhir - 1)); while (d.petak > 1 && dipakai.has(d.petak)); dipakai.add(d.petak) })
  if (!isi) g.s.pemain[0].petak ||= 1; g.s.pemain.forEach(d => { d.kartu = ['payung'] }); g.ambil()
  const awal = g.s.pemain.map(d => d.petak); bebas(g).bencana(0, k); const L = g.ambil(), e = L[0]; assert.equal(L.length, 1); assert.ok(e.j === 'bencana' && e.kartu === k)
  const kini = g.s.pemain.map(d => d.petak), naik = kini.filter(n => n > 1); assert.equal(new Set(naik).size, naik.length, 'selalu ke petak kosong')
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
