// Aturan Ular Tangga Nusantara (docs/aturan.md). Murni: tidak tahu jaringan, jam, atau tampilan.
// Naikkan VERSI setiap kali urutan pertanyaan atau pemakaian angka acak berubah: permainan lama tidak bisa diputar ulang.
import { ambilKartu, BENCANA, BERSASARAN, PENGALI, SUPER_LANGKA, TAHAN, wajibLangka, type Bencana, type Kartu } from './kartu.ts'
import { bacaPapan, type Mode, type Papan } from './papan.ts'

export const VERSI = 13
/** Tenaga dari bar di HP: pasangan angkanya mendapat tambahan peluang 15 persen, sisanya dibagi rata ke dua pasangan lain. */
export const TENAGA = ['lemah', 'sedang', 'kuat'] as const   // 1-2, 3-4, 5-6
export type Tenaga = typeof TENAGA[number]
const TAMBAHAN = 0.15
const JANGKAUAN_KOMODO = 5   // petak ke belakang
export type JenisDuel = 'kgb' | 'otak' | 'cepat'
export type Tangan = 'batu' | 'gunting' | 'kertas'
export type Opsi = { biji: number; mode: Mode; papan: number; pemain: number; detik: number }
/** Mengapa kartu tidak boleh dipakai: bukan gilirannya, sudah memakai kartu, atau terdorong ke kotaknya oleh duel. */
export type Sebab = 'giliran' | 'sekali' | 'duel'
/** Mengapa kartu yang sudah dipakai tidak berefek: belum ada lawan di papan, lawan tidak memegang kartu, tidak ada tangga di depan, tidak ada pemain di jalur kerbau, Dua Dadu masih berlaku, semua di petak yang sama, sasaran masih di petak 1, atau sasaran sudah tertidur. */
export type Percuma = 'sendiri' | 'kosong' | 'tangga' | 'jalur' | 'dadu' | 'sama' | 'awal' | 'tidur'
export type Pilihan = { i: number; id: Kartu; bisa: boolean; sasaran: number[] }

export type Pertanyaan =
  | { jenis: 'giliran'; pemain: number[]; detik: number; kartu: Pilihan[]; dadu: number }
  | { jenis: 'kocok'; pemain: number[]; detik: number; dadu: number; alasan: 'enam' | 'kartu' | 'landmark'; ke: number }
  | { jenis: 'misteri'; pemain: number[]; detik: number; kartu: Kartu; bisa: boolean; penuh: boolean; sebab?: Sebab }
  | { jenis: 'sasaran'; pemain: number[]; detik: number; kartu: Kartu; sasaran: number[] }
  | { jenis: 'intip'; pemain: number[]; detik: number }   // membaca kartu lawan sebelum permainan lanjut
  | { jenis: 'tahan'; pemain: number[]; detik: number; kartu: Kartu; dari: number }
  | { jenis: 'landmark'; pemain: number[]; detik: number; landmark: number; pilihan: number[] }
  | { jenis: 'kgb'; pemain: number[]; detik: number; ronde: number; dari: number }
  | { jenis: 'otak'; pemain: number[]; detik: number; ronde: number; dari: number; soal: string; opsi: number[] }
  | { jenis: 'cepat'; pemain: number[]; detik: number }

export type Jawaban =
  | { a: 'kocok'; tenaga?: Tenaga }
  | { a: 'kartu'; i: number; sasaran?: number; milik?: number }
  | { a: 'pakai' } | { a: 'simpan'; ganti?: number } | { a: 'buang' }   // ganti = kartu lama yang dibuang bila tangan penuh, buang = kartu baru yang dibuang
  | { a: 'sasaran'; sasaran: number; milik?: number }
  | { a: 'selesai' }
  | { a: 'tahan'; id: 'payung' | 'cermin' }
  | { a: 'pilih'; n: number }
  | { a: 'kgb'; t: Tangan }
  | { a: 'otak'; i: number; ms?: number }   // ms: lama menjawab, diperiksa dan diisi ruang
  | { a: 'cepat'; dorong: number }   // 0 sampai 100: dorongan pemain pertama; hanya diisi ruang
export type Jawab = Record<number, Jawaban | undefined>

type Pindah = { p: number; dari: number; ke: number }
export type Kejadian = { untuk?: number } & (
  | { j: 'giliran'; p: number; masukOtomatis?: boolean }
  | { j: 'terlewat'; p: number }
  | { j: 'dadu'; p: number; angka: number[]; kali: number; langkah: number; ke: number; alasan: string; tenaga?: Tenaga }
  | { j: 'masuk'; p: number } | { j: 'gagalMasuk'; p: number; gagal: number }
  | { j: 'hangus'; p: number }
  | { j: 'jalan'; p: number; dari: number; langkah: number; ke: number }
  | { j: 'ular'; p: number; dari: number; ke: number } | { j: 'tangga'; p: number; dari: number; ke: number }
  | { j: 'penawar'; p: number; petak: number }
  | { j: 'kotak'; p: number; petak: number } | { j: 'simpan'; p: number; buang: boolean } | { j: 'buang'; p: number }
  | { j: 'kartuku'; kartu: Kartu[] }
  | { j: 'pakai'; p: number; kartu: Kartu; langsung: boolean; q?: number }
  | { j: 'percuma'; p: number; kartu: Kartu; sebab: Percuma; q?: number }   // kartu terpakai tanpa efek; q: sasarannya
  | { j: 'tahan'; p: number; q: number; kartu: Kartu; dengan: 'payung' | 'cermin' }
  | { j: 'tersandung'; p: number; dari: number; ke: number } | { j: 'tidur'; p: number } | { j: 'pulang'; p: number; dari: number }
  | { j: 'kerbau'; p: number; dari: number; jarak: number; kena: Pindah[] }
  | { j: 'bencana'; p: number; kartu: Bencana; kena: Pindah[]; tidur: number[] }   // p: pembuka kotaknya
  | { j: 'pintas'; p: number; dari: number; bawah: number; atas: number }
  | { j: 'tukar' | 'teleport'; p: number; q: number; petakP: number; petakQ: number }
  | { j: 'rebut'; p: number; q: number; buang: boolean }
  | { j: 'intip'; p: number } | { j: 'intipan'; lama: 'putaran' | 'sebentar'; isi: { p: number; kartu: Kartu[] }[] } | { j: 'intipHabis' }
  | { j: 'landmark'; p: number; landmark: number } | { j: 'dipilih'; p: number; landmark: number; n: number }
  | { j: 'komodo'; p: number; q: number; dari: number; ke: number }
  | { j: 'duel'; p: number; q: number; jenis: JenisDuel; petak: number }
  | { j: 'rondeKgb'; pilihan: (Tangan | null)[]; menang: number | null; nilai: number[]; ronde: number }
  | { j: 'rondeOtak'; soal: string; opsi: number[]; kunci: number; jawab: (number | null)[]; ms: (number | null)[]; poin: boolean[]; nilai: number[]; ronde: number }   // poin: benar dan tercepat
  | { j: 'rondeCepat'; dorong: number }
  | { j: 'duelSelesai'; p: number; q: number; menang: number | null; mundur: Pindah[] }
  | { j: 'selesai'; urutan: number[] })

export type Pemain = { petak: number; gagal: number; kartu: Kartu[]; tidur: 0 | 1 | 2 | 3; duaDadu: number; landmark: number[]; mengintip: boolean }
/** Banyak giliran yang akan terlewat. tidur 1: tidak ada lagi, tetapi bidaknya baru bangun saat pemainnya mengocok dadu. */
export const lewat = (d: Pemain) => Math.max(0, d.tidur - 1)
export type Keadaan = { giliran: number; pemain: Pemain[]; terbuka: number[]; kotakHilang: number[]; urutan: number[] | null }

export function pengacak(biji: number) {
  let a = biji >>> 0
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export class Permainan {
  readonly opsi: Opsi
  readonly s: Keadaan
  tanya: Pertanyaan | null = null
  private antre: Kejadian[] = []
  private jalan: Generator<Pertanyaan, void, Jawab>
  private papan: Papan
  private acak: () => number
  private kali = 1; private dobel = false; private sudahKartu = false; private akhiri = false; private superLangka = 0

  constructor(opsi: Opsi, jawaban: Jawab[] = []) {
    this.opsi = opsi; this.papan = bacaPapan(opsi.mode, opsi.papan); this.acak = pengacak(opsi.biji)
    this.s = { giliran: 0, pemain: Array.from({ length: opsi.pemain }, () => ({ petak: 0, gagal: 0, kartu: [], tidur: 0, duaDadu: 0, landmark: [], mengintip: false })), terbuka: [], kotakHilang: [], urutan: null }
    this.jalan = this.main(); this.tanya = this.jalan.next().value ?? null
    for (const j of jawaban) this.jawab(j)
  }
  /** Masukkan jawaban (yang tidak menjawab dikosongkan), lalu jalan sampai pertanyaan berikutnya. */
  jawab(j: Jawab) { const r = this.jalan.next(j); this.tanya = r.done ? null : r.value }
  /** Kejadian sejak pengambilan terakhir. */
  ambil() { const k = this.antre; this.antre = []; return k }

  sah(p: number, j: Jawaban): boolean {
    const t = this.tanya; if (!t || !t.pemain.includes(p)) return false
    const milikSah = (q: number, id: Kartu, m?: number) => id !== 'rebut' || m === undefined || (Number.isInteger(m) && m >= 0 && m < this.s.pemain[q].kartu.length)
    const kocokSah = j.a === 'kocok' && (j.tenaga === undefined || TENAGA.includes(j.tenaga))
    if (t.jenis === 'giliran') { if (j.a === 'kocok') return kocokSah; if (j.a !== 'kartu') return false; const k = t.kartu.find(k => k.i === j.i); return !!k?.bisa && (!k.sasaran.length || (k.sasaran.includes(j.sasaran!) && milikSah(j.sasaran!, k.id, j.milik))) }
    if (t.jenis === 'kocok') return kocokSah
    if (t.jenis === 'misteri') return (j.a === 'simpan' && (j.ganti === undefined || (t.penuh && Number.isInteger(j.ganti) && j.ganti >= 0 && j.ganti < this.batas))) || (j.a === 'pakai' && t.bisa) || (j.a === 'buang' && (t.penuh || !t.bisa))
    if (t.jenis === 'sasaran') return j.a === 'sasaran' && t.sasaran.includes(j.sasaran) && milikSah(j.sasaran, t.kartu, j.milik)
    if (t.jenis === 'intip') return j.a === 'selesai'
    if (t.jenis === 'tahan') return j.a === 'tahan' && (j.id === 'payung' || j.id === 'cermin')
    if (t.jenis === 'landmark') return j.a === 'pilih' && t.pilihan.includes(j.n)
    if (t.jenis === 'kgb') return j.a === 'kgb' && ['batu', 'gunting', 'kertas'].includes(j.t)
    if (t.jenis === 'otak') return j.a === 'otak' && Number.isInteger(j.i) && j.i >= 0 && j.i < 4
    return j.a === 'cepat' && j.dorong >= 0 && j.dorong <= 100
  }
  /** Pilihan sistem untuk pemain yang terputus. Angka acaknya dari luar supaya tidak menggeser urutan permainan. */
  otomatis(p: number, r: () => number = Math.random): Jawaban {
    const t = this.tanya!, salah = <T>(l: T[]) => l[Math.floor(r() * l.length)]
    if (t.jenis === 'giliran') { const k = t.kartu.find(k => k.bisa && !this.percuma(p, k.id)); return k && r() < 0.6 ? { a: 'kartu', i: k.i, ...(k.sasaran.length ? { sasaran: salah(k.sasaran) } : {}) } : { a: 'kocok' } }
    if (t.jenis === 'kocok') return { a: 'kocok' }
    if (t.jenis === 'misteri') return t.bisa && !this.percuma(p, t.kartu, true) && this.s.pemain[p].kartu.length >= this.batas ? { a: 'pakai' } : { a: 'simpan' }
    if (t.jenis === 'sasaran') return { a: 'sasaran', sasaran: salah(t.sasaran) }
    if (t.jenis === 'intip') return { a: 'selesai' }
    if (t.jenis === 'tahan') return { a: 'tahan', id: 'cermin' }
    if (t.jenis === 'landmark') return { a: 'pilih', n: Math.max(...t.pilihan) }
    if (t.jenis === 'kgb') return { a: 'kgb', t: salah(['batu', 'gunting', 'kertas'] as Tangan[]) }
    if (t.jenis === 'otak') return { a: 'otak', i: Math.floor(r() * 4) }
    return { a: 'cepat', dorong: 50 }
  }

  // ---------- alat ----------
  private get batas() { return this.opsi.mode === 'gelut' ? 2 : 1 }
  private kirim(k: Kejadian) { this.antre.push(k) }
  private bulat(a: number, b: number) { return a + Math.floor(this.acak() * (b - a + 1)) }
  /** Satu dadu; tenaga memperbesar peluang satu pasangan angka. */
  private dadu(tenaga?: Tenaga) {
    if (!tenaga) return this.bulat(1, 6)
    const z = TENAGA.indexOf(tenaga), besar = 1 / 3 + TAMBAHAN, x = this.acak(), kena = x < besar, y = kena ? x / besar : (x - besar) / (1 - besar)   // y seragam 0 sampai 1
    if (kena) return z * 2 + 1 + Math.floor(y * 2)
    return [1, 2, 3, 4, 5, 6].filter(n => Math.floor((n - 1) / 2) !== z)[Math.floor(y * 4)]
  }
  private salahSatu<T>(l: T[]) { return l[Math.floor(this.acak() * l.length)] }
  private di(p: number) { return this.s.pemain[p] }
  private lawan(p: number) { return this.s.pemain.map((_, i) => i).filter(i => i !== p && this.di(i).petak > 0) }
  private penghuni(p: number) { const n = this.di(p).petak; return n > 1 ? this.lawan(p).find(q => this.di(q).petak === n) ?? null : null }
  private taruh(p: number, ke: number) {
    const dari = this.di(p).petak; this.di(p).petak = ke
    if (dari !== ke && !this.s.pemain.some(q => q.petak === dari)) this.s.kotakHilang = this.s.kotakHilang.filter(n => n !== dari)
  }
  private buka(n: number) { if (this.opsi.mode === 'gelut' && !this.s.terbuka.includes(n)) this.s.terbuka.push(n) }
  /** Petak kosong pertama dari n ke bawah; petak 1 boleh diisi bersama. */
  private kosong(p: number, n: number) { n = Math.max(1, n); while (n > 1 && this.lawan(p).some(q => this.di(q).petak === n)) n--; return n }
  private tangan(p: number) { this.kirim({ untuk: p, j: 'kartuku', kartu: [...this.di(p).kartu] }) }
  private penuh(p: number) { return this.di(p).kartu.length >= this.batas }
  private pegang(p: number, k: Kartu, ganti = 0) { const t = this.di(p).kartu, buang = this.penuh(p); if (buang) t.splice(ganti, 1); t.push(k); this.tangan(p); return buang }
  private lepas(p: number, k: Kartu) { const t = this.di(p).kartu; t.splice(t.indexOf(k), 1); this.tangan(p) }
  private sasaran(p: number, k: Kartu) { return BERSASARAN.includes(k) ? this.lawan(p).filter(q => k === 'rebut' ? this.di(q).kartu.length > 0 : k !== 'teleport' || this.di(q).petak !== this.di(p).petak) : [] }
  private jalurKerbau(p: number) { const dari = this.di(p).petak; return this.lawan(p).filter(q => this.di(q).petak > dari && this.di(q).petak <= dari + 30) }
  private kakiDepan(p: number) { return [...this.papan.tangga.keys()].filter(n => n > this.di(p).petak).sort((a, b) => a - b)[0] }
  /** Kartu hanya dipakai di giliran sendiri, satu kali per giliran. Kartu Tahan bekerja sendiri dan tidak dihitung. */
  private larangan(p: number) { return p !== this.s.giliran ? 'giliran' as const : this.sudahKartu ? 'sekali' as const : undefined }
  private bisa(p: number, k: Kartu) { return !TAHAN.includes(k) && !this.larangan(p) && this.di(p).petak > 0 }
  /** Kartu tanpa efek tetap boleh dipakai dan tetap habis. Pemain baru diberi tahu sesudahnya. */
  percuma(p: number, k: Kartu, langsung = false): Percuma | undefined {
    const d = this.s.pemain[p], L = this.lawan(p)
    if (k === 'pintas') return this.kakiDepan(p) === undefined ? 'tangga' : undefined
    if (k === 'dobel') return d.duaDadu > 0 && !langsung ? 'dadu' : undefined   // dari Kartu Misteri memberi lemparan sendiri, jadi tetap berguna
    if (k === 'kerbau') return this.jalurKerbau(p).length ? undefined : 'jalur'
    if (k !== 'tukar' && k !== 'intip' && !BERSASARAN.includes(k)) return undefined
    if (!L.length) return 'sendiri'
    if (k === 'tukar' || k === 'teleport') return L.some(q => this.di(q).petak !== d.petak) ? undefined : 'sama'
    return (k === 'intip' || k === 'rebut') && !L.some(q => this.di(q).kartu.length > 0) ? 'kosong' : undefined
  }
  private get tamat() { return this.s.urutan !== null }

  // ---------- satu permainan ----------
  private *main(): Generator<Pertanyaan, void, Jawab> {
    for (let p = 0; !this.tamat; p = (p + 1) % this.opsi.pemain) { this.s.giliran = p; yield* this.giliran(p) }
  }
  private *giliran(p: number): Generator<Pertanyaan, void, Jawab> {
    const d = this.di(p); this.kali = 1; this.dobel = false; this.akhiri = false; this.sudahKartu = false
    if (d.mengintip) { d.mengintip = false; this.kirim({ untuk: p, j: 'intipHabis' }) }
    if (d.tidur > 1) { d.tidur = d.tidur === 3 ? 2 : 1; this.kirim({ j: 'terlewat', p }); return }
    const masukOtomatis = !d.petak && d.gagal >= 3
    this.kirim({ j: 'giliran', p, ...(masukOtomatis ? { masukOtomatis } : {}) })
    if (masukOtomatis) { d.petak = 1; d.gagal = 0; this.kirim({ j: 'masuk', p }) }
    for (let ke = 1; ke <= 3; ke++) {
      let tenaga: Tenaga | undefined
      if (ke === 1) {
        for (;;) {   // kartu dulu bila mau, lalu dadu
          const kartu = d.kartu.map((id, i) => ({ i, id, bisa: this.bisa(p, id), sasaran: this.sasaran(p, id) }))
          const j = (yield { jenis: 'giliran', pemain: [p], detik: this.opsi.detik, kartu, dadu: this.dobel || d.duaDadu ? 2 : 1 })[p]
          if (j?.a === 'kocok') tenaga = j.tenaga
          if (j?.a !== 'kartu') break
          const id = d.kartu[j.i]; this.lepas(p, id); yield* this.pakai(p, id, false, j.sasaran, j.milik); if (this.tamat || this.akhiri) return
        }
      } else tenaga = yield* this.kocok(p, 1, 'enam', ke)
      d.tidur = 0
      const dua = ke === 1 && (this.dobel || d.duaDadu > 0), angka = dua ? [this.dadu(tenaga), this.dadu(tenaga)] : [this.dadu(tenaga)], jumlah = angka.reduce((a, b) => a + b)
      if (ke === 1 && d.duaDadu > 0) d.duaDadu--
      const enam = !dua && jumlah === 6, kali = d.petak ? this.kali : 1, langkah = d.petak ? this.kalikan(jumlah, kali) : 0; this.kali = 1   // kartu pengali hanya untuk satu kocokan
      this.kirim({ j: 'dadu', p, angka, kali, langkah, ke, alasan: 'giliran', ...(tenaga ? { tenaga } : {}) })
      if (enam && ke === 3) { this.kirim({ j: 'hangus', p }); return }
      if (!d.petak) {
        if (!enam) { d.gagal++; this.kirim({ j: 'gagalMasuk', p, gagal: d.gagal }); return }
        d.petak = 1; d.gagal = 0; this.kirim({ j: 'masuk', p })
      } else { yield* this.maju(p, langkah, true); if (this.tamat || this.akhiri) return }
      if (!enam) return
    }
  }
  private *kocok(p: number, dadu: number, alasan: 'enam' | 'kartu' | 'landmark', ke = 1): Generator<Pertanyaan, Tenaga | undefined, Jawab> { const j = (yield { jenis: 'kocok', pemain: [p], detik: this.opsi.detik, dadu, alasan, ke })[p]; return j?.a === 'kocok' ? j.tenaga : undefined }
  private kalikan(n: number, kali: number) { return kali === PENGALI.kereta ? Math.min(30, n * kali) : n * kali }

  // ---------- bergerak dan mendarat ----------
  /** lewatDadu: langkahnya berasal dari dadu. Hanya langkah dadu yang memunculkan landmark. */
  private *maju(p: number, n: number, lewatDadu = false): Generator<Pertanyaan, void, Jawab> {
    const dari = this.di(p).petak, lurus = dari + n, akhir = this.papan.akhir, ke = lurus > akhir ? 2 * akhir - lurus : Math.max(1, lurus)
    this.taruh(p, ke); this.kirim({ j: 'jalan', p, dari, langkah: n, ke }); yield* this.mendarat(p, lewatDadu)
  }
  /** Duel bila petaknya terisi, lalu isi petak; diulang selama bidak masih berpindah. didorong: dipindahkan oleh duel, jadi kartu dari kotak hanya bisa disimpan atau dibuang. */
  private *mendarat(p: number, lewatDadu = false, didorong = false): Generator<Pertanyaan, void, Jawab> {
    for (let batas = 0; batas < 50 && !this.tamat; batas++) {
      const d = this.di(p), n = d.petak
      if (n === this.papan.akhir) return this.menang(p)
      const q = this.penghuni(p)
      if (q !== null) {
        yield* this.duel(p, q); const t = d.petak
        if (this.di(q).petak !== n) yield* this.mendarat(q, false, true)
        if (this.tamat || d.petak !== t) return   // sudah dipindahkan dan diurus oleh kejadian lain
        if (t !== n || this.penghuni(p) !== null) { lewatDadu = false; didorong ||= t !== n; continue }
      }
      if (this.papan.ular.has(n)) {
        this.buka(n)
        if (d.kartu.includes('penawar')) { this.lepas(p, 'penawar'); this.kirim({ j: 'penawar', p, petak: n }); return }
        const ke = this.papan.ular.get(n)!; this.taruh(p, ke); this.kirim({ j: 'ular', p, dari: n, ke }); lewatDadu = false; continue
      }
      if (this.papan.tangga.has(n)) { this.buka(n); const ke = this.papan.tangga.get(n)!; this.taruh(p, ke); this.kirim({ j: 'tangga', p, dari: n, ke }); lewatDadu = false; continue }
      if (this.papan.kotak.has(n) && !this.s.kotakHilang.includes(n)) { this.s.kotakHilang.push(n); return yield* this.misteri(p, n, didorong) }
      const k = this.papan.landmark.get(n)
      if (k !== undefined && lewatDadu && !d.landmark.includes(k)) { d.landmark.push(k); return yield* this.landmark(p, k) }
      return
    }
  }
  private menang(p: number) {
    const lain = this.s.pemain.map((d, i) => ({ i, petak: d.petak })).filter(x => x.i !== p).sort((a, b) => b.petak - a.petak || a.i - b.i)
    this.s.urutan = [p, ...lain.map(x => x.i)]; this.kirim({ j: 'selesai', urutan: this.s.urutan })
  }

  // ---------- kartu ----------
  private *misteri(p: number, petak: number, didorong: boolean): Generator<Pertanyaan, void, Jawab> {
    const maju = Math.max(...this.s.pemain.map(x => x.petak)) / this.papan.akhir, kartu = ambilKartu(this.opsi.mode, this.acak, wajibLangka(this.opsi.mode, maju, this.superLangka) ? SUPER_LANGKA : undefined); if (SUPER_LANGKA.includes(kartu)) this.superLangka++; this.kirim({ j: 'kotak', p, petak })
    const bencana = BENCANA.find(b => b === kartu); if (bencana) return this.bencana(p, bencana)
    const penuh = this.penuh(p); if (TAHAN.includes(kartu) && !penuh) { this.kirim({ j: 'simpan', p, buang: this.pegang(p, kartu) }); return }
    const sebab = TAHAN.includes(kartu) ? undefined : this.larangan(p) ?? (didorong ? 'duel' as const : undefined)
    const j = (yield { jenis: 'misteri', pemain: [p], detik: 5, kartu, bisa: !didorong && this.bisa(p, kartu), penuh, ...(sebab ? { sebab } : {}) })[p]
    if (j?.a === 'buang') { this.kirim({ j: 'buang', p }); return }
    if (j?.a !== 'pakai') { this.kirim({ j: 'simpan', p, buang: this.pegang(p, kartu, j?.a === 'simpan' ? j.ganti : 0) }); return }
    let sasaran: number | undefined, milik: number | undefined
    const calon = this.sasaran(p, kartu)
    if (calon.length) { const s = (yield { jenis: 'sasaran', pemain: [p], detik: 10, kartu, sasaran: calon })[p]; if (s?.a === 'sasaran') { sasaran = s.sasaran; milik = s.milik } else sasaran = this.salahSatu(calon) }
    yield* this.pakai(p, kartu, true, sasaran, milik)
  }
  /** langsung: dari Kartu Misteri, jadi kartu dadu memberi satu lemparan saat itu juga. */
  private *pakai(p: number, k: Kartu, langsung: boolean, q?: number, milik?: number): Generator<Pertanyaan, void, Jawab> {
    const d = this.di(p); this.sudahKartu = true; this.kirim({ j: 'pakai', p, kartu: k, langsung, ...(q !== undefined ? { q } : {}) })
    const kali = PENGALI[k], sebab = this.percuma(p, k, langsung); if (sebab && k !== 'kerbau') { this.kirim({ j: 'percuma', p, kartu: k, sebab }); return }
    if (kali || k === 'dobel') {
      if (!langsung) { if (kali) this.kali = kali; else this.dobel = true; return }
      return yield* this.lempar(p, kali ? 1 : 2, kali ?? 1, 'kartu')
    }
    if (k === 'duadadu') { d.duaDadu = 3; return }
    if (k === 'pintas') { const bawah = this.kakiDepan(p), atas = this.papan.tangga.get(bawah)!, dari = d.petak; this.buka(bawah); this.taruh(p, atas); this.kirim({ j: 'pintas', p, dari, bawah, atas }); return yield* this.mendarat(p) }
    if (k === 'tukar') {
      const depan = this.lawan(p).filter(x => this.di(x).petak > d.petak).sort((a, b) => this.di(a).petak - this.di(b).petak)[0], x = depan ?? this.salahSatu(this.lawan(p).filter(x => this.di(x).petak !== d.petak)), a = d.petak, b = this.di(x).petak
      d.petak = b; this.di(x).petak = a; this.kirim({ j: 'tukar', p, q: x, petakP: b, petakQ: a }); return   // isi petak tidak berlaku saat bertukar
    }
    if (k === 'teleport') { const a = d.petak, b = this.di(q!).petak; d.petak = b; this.di(q!).petak = a; this.kirim({ j: 'teleport', p, q: q!, petakP: b, petakQ: a }); return }   // sama seperti Tukar Tempat: tidak bisa ditahan, dan isi petak tidak berlaku
    if (k === 'rebut') { const t = this.di(q!).kartu, i = milik ?? this.bulat(0, t.length - 1), [ambil] = t.splice(i, 1); this.tangan(q!); this.kirim({ j: 'rebut', p, q: q!, buang: this.pegang(p, ambil) }); return }
    if (k === 'intip') { d.mengintip = true; this.kirim({ j: 'intip', p }); this.intipan(p, 'putaran'); yield { jenis: 'intip', pemain: [p], detik: 5 }; return }
    if (k === 'kerbau') return this.kerbau(p)
    yield* this.serang(p, q!, k)
  }
  private intipan(p: number, lama: 'putaran' | 'sebentar') { this.kirim({ untuk: p, j: 'intipan', lama, isi: this.s.pemain.map((x, i) => ({ p: i, kartu: [...x.kartu] })).filter(x => x.p !== p) }) }
  private *serang(p: number, q: number, k: Kartu): Generator<Pertanyaan, void, Jawab> {
    const punya = (['payung', 'cermin'] as const).filter(x => this.di(q).kartu.includes(x)); let kena = q
    if (punya.length) {
      let dengan = punya[0]
      if (punya.length > 1) { const j = (yield { jenis: 'tahan', pemain: [q], detik: 5, kartu: k, dari: p })[q]; dengan = j?.a === 'tahan' ? j.id : this.salahSatu([...punya]) }
      this.lepas(q, dengan); this.kirim({ j: 'tahan', p, q, kartu: k, dengan }); if (dengan === 'payung') return; kena = p   // pantulan Cermin tidak bisa ditahan lagi
    }
    const d = this.di(kena), dari = d.petak, sebab = k === 'ketiduran' ? d.tidur > 1 ? 'tidur' as const : undefined : dari === 1 ? 'awal' as const : undefined
    if (sebab) { this.kirim({ j: 'percuma', p, kartu: k, sebab, q: kena }); return }
    if (k === 'tersandung') { const ke = Math.max(1, dari - this.bulat(1, 10)); this.taruh(kena, ke); this.kirim({ j: 'tersandung', p: kena, dari, ke }); return yield* this.mendarat(kena) }
    if (k === 'pulang') { this.taruh(kena, 1); this.kirim({ j: 'pulang', p: kena, dari }); return }
    // tertidur di giliran sendiri (terpantul): giliran ini yang hilang
    if (kena === this.s.giliran) { d.tidur = 1; this.akhiri = true } else d.tidur = 2
    this.kirim({ j: 'tidur', p: kena })
  }
  /** Yang tertabrak hanya mundur ke petak kosong: tidak ada duel dan isi petaknya tidak berlaku. */
  private kerbau(p: number) {
    const dari = this.di(p).petak, jarak = Math.min(30, this.papan.akhir - dari), kena: Pindah[] = []
    for (const q of this.jalurKerbau(p).sort((a, b) => this.di(a).petak - this.di(b).petak)) {
      const asal = this.di(q).petak, ke = this.kosong(q, asal - this.bulat(1, 10)); this.taruh(q, ke); kena.push({ p: q, dari: asal, ke })
      if (this.papan.kotak.has(ke) && !this.s.kotakHilang.includes(ke)) this.s.kotakHilang.push(ke)
    }
    this.kirim({ j: 'kerbau', p, dari, jarak, kena }); if (!kena.length) this.kirim({ j: 'percuma', p, kartu: 'kerbau', sebab: 'jalur' })
  }

  /** Mengenai siapa pun di papan, termasuk yang membuka kotaknya. Seperti Kerbau Lepas: selalu ke petak kosong, tanpa duel, dan isi petaknya tidak berlaku. */
  private bencana(p: number, k: Bencana) {
    const L = this.s.pemain.map((_, i) => i).filter(i => this.di(i).petak > 0), kena: Pindah[] = [], tidur: number[] = [], lebar = this.opsi.mode === 'gelut' ? 15 : 10
    const pindah = (q: number, ke: number) => { const dari = this.di(q).petak; this.taruh(q, ke); kena.push({ p: q, dari, ke }); if (this.papan.kotak.has(ke) && !this.s.kotakHilang.includes(ke)) this.s.kotakHilang.push(ke) }
    /** Salah satu petak kosong dari daftar; petak 1 boleh diisi bersama. */
    const lempar = (q: number, petak: number[]) => pindah(q, this.salahSatu(petak.filter(n => n === 1 || !L.some(x => this.di(x).petak === n))))
    const urut = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
    if (k === 'longsor') for (const q of L.filter(q => this.di(q).petak > lebar).sort((a, b) => this.di(a).petak - this.di(b).petak)) {   // dari yang terbawah, supaya petak di bawahnya sudah kosong
      const baris = Math.floor((this.di(q).petak - 1) / lebar); pindah(q, this.kosong(q, 2 * lebar * baris + 1 - this.di(q).petak))
    }
    if (k === 'gempa') for (const q of L) { const n = this.di(q).petak; lempar(q, urut(2, 10).flatMap(x => [n - x, n + x]).filter(x => x >= 1 && x < this.papan.akhir)) }
    if (k === 'beliung') { const q = this.salahSatu(L.filter(q => this.di(q).petak > 1)), n = this.di(q).petak; lempar(q, urut(10, 20).map(x => Math.max(1, n - x))) }
    if (k === 'pandemi') for (let sisa = Math.min(L.length, this.s.pemain.length > 3 ? 2 : 1); sisa > 0; sisa--) {
      const q = this.salahSatu(L.filter(q => !tidur.includes(q))); tidur.push(q); this.di(q).tidur = 3; if (q === this.s.giliran) this.akhiri = true
    }
    this.kirim({ j: 'bencana', p, kartu: k, kena, tidur })
  }

  // ---------- landmark ----------
  private *lempar(p: number, dadu: number, kali: number, alasan: 'kartu' | 'landmark'): Generator<Pertanyaan, void, Jawab> {
    const tenaga = yield* this.kocok(p, dadu, alasan)
    const angka = Array.from({ length: dadu }, () => this.dadu(tenaga)), langkah = this.kalikan(angka.reduce((a, b) => a + b), kali)
    this.kirim({ j: 'dadu', p, angka, kali, langkah, ke: 1, alasan, ...(tenaga ? { tenaga } : {}) }); yield* this.maju(p, langkah, true)
  }
  private *landmark(p: number, k: number): Generator<Pertanyaan, void, Jawab> {
    this.kirim({ j: 'landmark', p, landmark: k }); const d = this.di(p)
    if (k === 0) return yield* this.maju(p, 2)
    if (k === 1) {
      const q = this.lawan(p).sort((a, b) => this.di(a).petak - this.di(b).petak)[0]; yield* this.maju(p, 2)
      if (q !== undefined && !this.tamat) yield* this.maju(q, 2); return
    }
    if (k === 2) return this.intipan(p, 'sebentar')
    if (k === 3) return yield* this.lempar(p, 1, 1, 'landmark')
    if (k === 4) return yield* this.lempar(p, 1, 2, 'landmark')
    if (k === 7) return yield* this.maju(p, 4)
    if (k === 8) {
      // yang terdekat di depan; bila tidak ada, yang terdekat dalam 5 petak di belakang. Petak 1 tidak bisa mundur lagi
      const jarak = (q: number) => this.di(q).petak - d.petak, L = this.lawan(p).filter(q => this.di(q).petak > 1).sort((a, b) => Math.abs(jarak(a)) - Math.abs(jarak(b)))
      const q = L.find(q => jarak(q) > 0) ?? L.find(q => jarak(q) >= -JANGKAUAN_KOMODO); if (q === undefined) return
      const dari = this.di(q).petak, ke = Math.max(1, dari - 3); this.taruh(q, ke); this.kirim({ j: 'komodo', p, q, dari, ke }); return yield* this.mendarat(q)
    }
    let pilihan = [3, 2, 1]
    if (k === 5 || k === 9) {
      const tenaga = yield* this.kocok(p, k === 9 ? 2 : 1, 'landmark')
      const angka = k === 9 ? [this.dadu(tenaga), this.dadu(tenaga)] : [this.dadu(tenaga)]
      this.kirim({ j: 'dadu', p, angka, kali: 1, langkah: 0, ke: 1, alasan: 'landmark', ...(tenaga ? { tenaga } : {}) }); pilihan = k === 9 ? [...new Set(angka)] : [angka[0], -angka[0]]
    }
    let n = pilihan[0]
    if (pilihan.length > 1) { const j = (yield { jenis: 'landmark', pemain: [p], detik: 5, landmark: k, pilihan })[p]; n = j?.a === 'pilih' ? j.n : this.salahSatu(pilihan) }
    this.kirim({ j: 'dipilih', p, landmark: k, n }); yield* this.maju(p, n, k !== 6)
  }

  // ---------- duel ----------
  private *duel(p: number, q: number): Generator<Pertanyaan, void, Jawab> {
    const jenis = this.salahSatu<JenisDuel>(['kgb', 'otak', 'cepat']), petak = this.di(p).petak; this.kirim({ j: 'duel', p, q, jenis, petak })
    const u = jenis === 'cepat' ? yield* this.ujiCepat(p, q) : yield* this.beronde(p, q, jenis), mundur: Pindah[] = []
    const mundurkan = (x: number, n: number) => { const ke = this.kosong(x, petak - n); this.taruh(x, ke); mundur.push({ p: x, dari: petak, ke }) }
    if (u === null) { const a = this.bulat(1, 5), b = (a + this.bulat(1, 4) - 1) % 5 + 1; mundurkan(p, a); mundurkan(q, b) } else mundurkan(u === p ? q : p, 1)
    this.kirim({ j: 'duelSelesai', p, q, menang: u, mundur })
  }
  private *beronde(p: number, q: number, jenis: 'kgb' | 'otak'): Generator<Pertanyaan, number | null, Jawab> {
    const nilai = [0, 0], tambahan = jenis === 'kgb' ? 2 : 1; let dari = 3
    for (let r = 1; r <= dari; r++) {
      if (jenis === 'kgb') {
        const j = yield { jenis: 'kgb', pemain: [p, q], detik: 5, ronde: r, dari }, t = [p, q].map(x => { const a = j[x]; return a?.a === 'kgb' ? a.t : null }), lawan = { batu: 'gunting', gunting: 'kertas', kertas: 'batu' }
        const m = t[0] === t[1] ? null : !t[1] || (t[0] && lawan[t[0]] === t[1]) ? 0 : 1; if (m !== null) nilai[m]++
        this.kirim({ j: 'rondeKgb', pilihan: t, menang: m, nilai: [...nilai], ronde: r })
      } else {
        const { soal, opsi, kunci } = this.soal(), j = yield { jenis: 'otak', pemain: [p, q], detik: 4, ronde: r, dari, soal, opsi }, i = [p, q].map(x => { const a = j[x]; return a?.a === 'otak' ? a.i : null }), ms = [p, q].map(x => { const a = j[x]; return a?.a === 'otak' ? a.ms ?? 0 : null })
        const tercepat = Math.min(...ms.filter((n, k): n is number => n !== null && i[k] === kunci)), poin = i.map((x, k) => x === kunci && ms[k] === tercepat)   // keduanya hanya bila persis bersamaan
        poin.forEach((ya, k) => { if (ya) nilai[k]++ }); this.kirim({ j: 'rondeOtak', soal, opsi, kunci, jawab: i, ms, poin, nilai: [...nilai], ronde: r })
      }
      if (Math.abs(nilai[0] - nilai[1]) > dari - r) break   // sudah tidak terkejar
      if (r === 3 && nilai[0] === nilai[1]) dari += tambahan
    }
    return nilai[0] === nilai[1] ? null : nilai[0] > nilai[1] ? p : q
  }
  private *ujiCepat(p: number, q: number): Generator<Pertanyaan, number | null, Jawab> {
    const j = (yield { jenis: 'cepat', pemain: [p, q], detik: 10 })[p], dorong = j?.a === 'cepat' ? j.dorong : 50
    this.kirim({ j: 'rondeCepat', dorong }); return dorong === 50 ? null : dorong > 50 ? p : q
  }
  private soal() {
    const o = this.salahSatu(['+', '-', 'x', ':']); let a: number, b: number, h: number
    if (o === '+') { h = this.bulat(2, 20); a = this.bulat(1, h - 1); b = h - a } else if (o === '-') { a = this.bulat(2, 20); b = this.bulat(1, a); h = a - b } else { const x = this.bulat(1, 5), y = this.bulat(1, 5); if (o === 'x') { a = x; b = y; h = x * y } else { a = x * y; b = y; h = x } }
    const opsi = new Set([h]); while (opsi.size < 4) { const n = h + this.bulat(-4, 4); if (n >= 0) opsi.add(n) }
    const L = [...opsi]; for (let i = 3; i > 0; i--) { const k = this.bulat(0, i); [L[i], L[k]] = [L[k], L[i]] }
    return { soal: `${a} ${o} ${b} = ?`, opsi: L, kunci: L.indexOf(h) }
  }
}
