// Otak lawan bot. Hanya memakai yang juga terlihat oleh pemain biasa: papan, posisi, jumlah kartu lawan, dan kartunya sendiri.
import { TENAGA, type Jawaban, type Permainan, type Pertanyaan, type Tangan } from './aturan.ts'
import { KERBAU, PENGALI, TAHAN, type Kartu } from './kartu.ts'
import { bacaPapan } from './papan.ts'

export const NAMA_BOT = ['Jaka Bot', 'Sinta Bot', 'Bima Bot', 'Ayu Bot']
const BENAR = 0.65   // peluang bot menjawab benar di Uji Otak
const TEPAT = 0.5    // peluang bot melepas dadu di area yang ia mau; selebihnya jatuh di area sembarang
const JEDA: Record<Pertanyaan['jenis'], [number, number]> = { giliran: [1400, 2800], kocok: [900, 1700], misteri: [1500, 3000], sasaran: [1200, 2600], intip: [1500, 2600], tahan: [1200, 2600], landmark: [1200, 2600], kgb: [800, 2800], otak: [1500, 3300], cepat: [0, 0] }

/** Lama berpikir dalam milidetik; r antara 0 dan 1. */
export const jedaBot = (jenis: Pertanyaan['jenis'], r: number) => JEDA[jenis][0] + r * (JEDA[jenis][1] - JEDA[jenis][0])
/** Ketukan per detik di Uji Cepat; r antara 0 dan 1. */
export const ketukBot = (r: number) => 4.5 + r * 3

export function putuskan(g: Permainan, p: number, r: () => number = Math.random): Jawaban {
  const t = g.tanya!, s = g.s, aku = s.pemain[p], P = bacaPapan(g.opsi.mode, g.opsi.papan), acak = <T>(l: T[]) => l[Math.floor(r() * l.length)]
  const kenal = (n: number) => g.opsi.mode === 'santai' || s.terbuka.includes(n)   // di gelut ular dan tangga baru diketahui setelah terbuka
  /** Kemajuan bila maju n langkah dari petak sekarang. */
  const maju = (n: number) => {
    const lurus = aku.petak + n, ke = lurus > P.akhir ? 2 * P.akhir - lurus : Math.max(1, lurus); if (ke === P.akhir) return 100
    const jalur = kenal(ke) ? P.ular.get(ke) ?? P.tangga.get(ke) : undefined
    return (jalur ?? ke + (P.kotak.has(ke) && !s.kotakHilang.includes(ke) ? 2 : 0)) - aku.petak
  }
  const rata = (dadu: number, kali: number) => { let j = 0; const L = dadu === 2 ? Array.from({ length: 36 }, (_, i) => 2 + i % 6 + Math.floor(i / 6)) : [1, 2, 3, 4, 5, 6]; for (const n of L) j += maju(kali === PENGALI.kereta ? Math.min(30, n * kali) : n * kali); return j / L.length }
  const lawan = s.pemain.map((x, i) => ({ i, petak: x.petak, kartu: x.kartu.length })).filter(x => x.i !== p && x.petak > 0)
  /** Yang terdepan paling sering diincar; sesekali acak supaya tidak mudah ditebak. */
  const incar = (l: number[], k?: Kartu) => k !== 'teleport' && r() < 0.25 ? acak(l) : [...l].sort((a, b) => s.pemain[b].petak - s.pemain[a].petak)[0]
  /** Untung memakai kartu sekarang, kira-kira dalam petak. Nol atau kurang: simpan saja. */
  const untung = (k: Kartu, langsung = false) => {
    if (g.percuma(p, k, langsung)) return 0
    const terdepan = Math.max(0, ...lawan.map(x => x.petak)), kali = PENGALI[k]
    if (kali) return rata(1, kali) - rata(1, 1) - 1
    if (k === 'dobel') return rata(2, 1) - rata(1, 1) - 1
    if (k === 'duadadu') return P.akhir - aku.petak > 20 ? 8 : 0
    if (k === 'pintas') { const kaki = [...P.tangga.keys()].filter(n => n > aku.petak).sort((a, b) => a - b)[0]; return P.tangga.get(kaki)! - aku.petak - 4 }
    if (k === 'tukar') { const depan = lawan.map(x => x.petak - aku.petak).filter(n => n > 0); return depan.length ? Math.min(...depan) - 3 : -1 }
    if (k === 'teleport') return terdepan - aku.petak - 3
    if (k === 'kerbau') { const { jarak, mundur: [a, b] } = KERBAU[g.opsi.mode]; return lawan.filter(x => x.petak > aku.petak && x.petak <= aku.petak + jarak).length * (a + b) / 2 }
    if (k === 'pulang') return terdepan > 20 ? terdepan - 15 : 0
    if (k === 'tersandung' || k === 'ketiduran') return terdepan > aku.petak - 6 && terdepan > 10 ? 5 : 0
    return 2   // rebut dan intip
  }
  /** Area bar yang pasangan angkanya paling menguntungkan. Di luar papan yang dicari angka 6. */
  const kocok = (): Jawaban => { const nilai = (z: number) => aku.petak ? maju(2 * z + 1) + maju(2 * z + 2) : z, mau = [2, 1, 0].sort((a, b) => nilai(b) - nilai(a))[0]; return { a: 'kocok', tenaga: TENAGA[r() < TEPAT ? mau : Math.floor(r() * 3)] } }
  /** Nilai menyimpan kartu untuk nanti. */
  const simpan = (k: Kartu) => TAHAN.includes(k) ? 6 : Math.max(3, Math.min(9, untung(k)))
  if (t.jenis === 'kocok') return kocok()
  if (t.jenis === 'giliran') {
    const [k] = t.kartu.filter(k => k.bisa).map(k => ({ ...k, n: untung(k.id) })).filter(k => k.n > 0).sort((a, b) => b.n - a.n)
    return k ? { a: 'kartu', i: k.i, ...(k.sasaran.length ? { sasaran: incar(k.sasaran, k.id) } : {}) } : kocok()
  }
  if (t.jenis === 'misteri') {
    const pakai = t.bisa ? untung(t.kartu, true) : 0; if (!t.penuh) return { a: pakai > 0 ? 'pakai' : 'simpan' }
    const nilai = aku.kartu.map(simpan), i = nilai.indexOf(Math.min(...nilai)); return Math.max(pakai, simpan(t.kartu)) > nilai[i] ? { a: 'ganti', i } : { a: 'buang' }
  }
  if (t.jenis === 'sasaran') return { a: 'sasaran', sasaran: incar(t.sasaran, t.kartu) }
  if (t.jenis === 'landmark') { const nilai = (n: number) => { const x = t.isi?.[t.pilihan.indexOf(n)]; return x?.apa === 'ular' || x?.apa === 'tangga' ? x.ke - aku.petak : maju(n) }; return { a: 'pilih', n: [...t.pilihan].sort((a, b) => nilai(b) - nilai(a))[0] } }
  if (t.jenis === 'kgb') return { a: 'kgb', t: acak(['batu', 'gunting', 'kertas'] as Tangan[]) }
  if (t.jenis === 'otak') {
    const [a, o, b] = t.soal.split(' '), x = +a, y = +b, h = o === '+' ? x + y : o === '-' ? x - y : o === 'x' ? x * y : x / y, benar = t.opsi.indexOf(h)
    return { a: 'otak', i: r() < BENAR ? benar : acak([0, 1, 2, 3].filter(i => i !== benar)) }
  }
  return g.otomatis(p, r)
}
