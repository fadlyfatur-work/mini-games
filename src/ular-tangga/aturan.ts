// Aturan Ular Tangga Nusantara (docs/aturan.md). Murni: tidak tahu jaringan, jam, atau tampilan.
// Naikkan VERSI setiap kali urutan pertanyaan atau pemakaian angka acak berubah: permainan lama tidak bisa diputar ulang.
import { ambilKartu, BENCANA, BERSASARAN, KERBAU, PENGALI, SUPER_LANGKA, TAHAN, wajibLangka, type Bencana, type Kartu } from './kartu.ts'
import { bacaPapan, type Mode, type Papan } from './papan.ts'

export const VERSI = 22
/** Yang kalah duel mundur sekian petak, lalu terus mundur sampai petak kosong. */
const MUNDUR_KALAH = 3
/** Tenaga dari bar di HP: pasangan angkanya mendapat tambahan peluang 15 persen, sisanya dibagi rata ke dua pasangan lain. */
export const TENAGA = ['lemah', 'sedang', 'kuat'] as const   // 1-2, 3-4, 5-6
export type Tenaga = typeof TENAGA[number]
const TAMBAHAN = 0.15
const ENAM_MASUK: Record<Mode, number> = { santai: 0.25, gelut: 0.2 }   // peluang angka 6 selama pemain masih di luar papan; tenaga dadu tidak mengubahnya
const JANGKAUAN_KOMODO = 10   // petak ke belakang
const DEKAT = 5   // petak di belakang Rumah Gadang yang ikut maju
const PANDANGAN_MONAS = 6   // petak di depan yang terlihat dari Monas
export type JenisDuel = 'kgb' | 'otak' | 'cepat'
export type Tangan = 'batu' | 'gunting' | 'kertas'
export type Opsi = { biji: number; mode: Mode; papan: number; pemain: number; detik: number }
/** Mengapa kartu tidak boleh dipakai: bukan gilirannya, sudah memakai kartu, atau terdorong ke kotaknya oleh duel. */
export type Sebab = 'giliran' | 'sekali' | 'duel'
/** Mengapa kartu yang sudah dipakai tidak berefek: belum ada lawan di papan, lawan tidak memegang kartu, tidak ada tangga di depan, tidak ada pemain di jalur kerbau, Dua Dadu masih berlaku, semua di petak yang sama, sasaran masih di petak 1, atau sasaran sudah tertidur. */
export type Percuma = 'sendiri' | 'kosong' | 'tangga' | 'jalur' | 'dadu' | 'sama' | 'awal' | 'tidur' | 'habis'
/** Mengapa bonus landmark tidak berjalan: landmarknya masih istirahat, pemain tidak tiba lewat langkah dadu, atau tidak ada mangsa untuk Komodo. */
export type Tutup = 'istirahat' | 'langkah' | 'mangsa'
/** Yang menunggu di satu petak, dilihat dari Monas. */
export type IsiPetak = { apa: 'lawan'; q: number } | { apa: 'ular' | 'tangga'; ke: number } | { apa: 'misteri' | 'kosong' } | { apa: 'landmark'; landmark: number }
export type Pilihan = { i: number; id: Kartu; bisa: boolean; sasaran: number[] }

export type Pertanyaan =
  | { jenis: 'giliran'; pemain: number[]; detik: number; kartu: Pilihan[]; dadu: number }
  | { jenis: 'kocok'; pemain: number[]; detik: number; dadu: number; alasan: 'enam' | 'kembar' | 'kartu' | 'landmark'; ke: number }
  | { jenis: 'misteri'; pemain: number[]; detik: number; kartu: Kartu; bisa: boolean; penuh: boolean; sebab?: Sebab }   // penuh: satu kartu harus dibuang dulu, baru kartu barunya dipakai atau disimpan
  | { jenis: 'sasaran'; pemain: number[]; detik: number; kartu: Kartu; sasaran: number[] }
  | { jenis: 'intip'; pemain: number[]; detik: number }   // membaca kartu lawan sebelum permainan lanjut
  | { jenis: 'tahan'; pemain: number[]; detik: number; kartu: Kartu; dari: number }
  | { jenis: 'landmark'; pemain: number[]; detik: number; landmark: number; pilihan: number[]; isi?: IsiPetak[] }   // isi: hanya Monas, sejajar dengan pilihan, dan hanya untuk pemakainya
  | { jenis: 'kgb'; pemain: number[]; detik: number; ronde: number; dari: number }
  | { jenis: 'otak'; pemain: number[]; detik: number; ronde: number; dari: number; soal: string; opsi: number[] }
  | { jenis: 'cepat'; pemain: number[]; detik: number }

export type Jawaban =
  | { a: 'kocok'; tenaga?: Tenaga }
  | { a: 'kartu'; i: number; sasaran?: number; milik?: number }
  | { a: 'pakai' } | { a: 'simpan' } | { a: 'buang' } | { a: 'ganti'; i: number }   // buang = kartu baru yang dibuang, ganti = kartu lama ke-i yang dibuang karena tangan penuh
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
  | { j: 'hangus'; p: number; kembar?: boolean }   // kembar: angka kembar ketiga dengan dua dadu, bukan angka 6 ketiga
  | { j: 'jalan'; p: number; dari: number; langkah: number; ke: number }
  | { j: 'ular'; p: number; dari: number; ke: number } | { j: 'tangga'; p: number; dari: number; ke: number }
  | { j: 'penawar'; p: number; petak: number }
  | { j: 'kotak'; p: number; petak: number } | { j: 'simpan'; p: number } | { j: 'buang'; p: number; lama?: boolean }   // lama: kartu lama yang dibuang, kartu barunya belum diputuskan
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
  | { j: 'intip'; p: number; q: number } | { j: 'intipan'; isi: { p: number; kartu: Kartu[] }[] }
  | { j: 'landmark'; p: number; landmark: number } | { j: 'dipilih'; p: number; landmark: number; n: number }
  | { j: 'landmarkTutup'; p: number; landmark: number; sebab: Tutup; oleh?: number }   // oleh: pemakainya; landmark muncul lagi di giliran pemain itu
  | { j: 'landmarkMuncul'; landmark: number[] }
  | { j: 'ombak'; p: number; dari: number; ke: number; kena: Pindah[] }   // Danau Toba; kena: yang tertabrak di lintasannya
  | { j: 'rontok'; p: number; kena: number[] }   // Angklung: lawan yang kehilangan satu kartu
  | { j: 'komodo'; p: number; q: number; dari: number; ke: number }
  | { j: 'duel'; p: number; q: number; jenis: JenisDuel; petak: number }
  | { j: 'rondeKgb'; pilihan: (Tangan | null)[]; menang: number | null; nilai: number[]; ronde: number }
  | { j: 'rondeOtak'; soal: string; opsi: number[]; kunci: number; jawab: (number | null)[]; ms: (number | null)[]; poin: boolean[]; nilai: number[]; ronde: number }   // poin: benar dan tercepat
  | { j: 'rondeCepat'; dorong: number }
  | { j: 'duelSelesai'; p: number; q: number; menang: number | null; mundur: Pindah[] }
  | { j: 'selesai'; urutan: number[] })

export type Pemain = { petak: number; gagal: number; kartu: Kartu[]; tidur: 0 | 1 | 2 | 3; duaDadu: number; mengintip: number | null }   // mengintip: pemain yang kartunya sedang dibaca, sampai tombol Selesai ditekan atau waktunya habis
/** Banyak giliran yang akan terlewat. tidur 1: tidak ada lagi, tetapi bidaknya baru bangun saat pemainnya mengocok dadu. */
export const lewat = (d: Pemain) => Math.max(0, d.tidur - 1)
export type Keadaan = { giliran: number; pemain: Pemain[]; terbuka: number[]; kotakHilang: number[]; istirahat: { landmark: number; p: number }[]; urutan: number[] | null; stat: Stat[]; medali: Medali[][] }   // istirahat: landmark yang baru dipakai p, sampai giliran p berikutnya

/** Hitungan sepanjang permainan, tampil setelah selesai. misteri: kotak yang dibuka; kartu: kartu yang dipakai; poin: jumlah semua angka dadu sebelum dikalikan; tangkis: Payung, Cermin, dan Penawar yang bekerja. */
const STAT = { giliran: 0, kocok: 0, poin: 0, enam: 0, ular: 0, tangga: 0, landmark: 0, serang: 0, diserang: 0, misteri: 0, kartu: 0, tangkis: 0, duel: 0, menang: 0, terlewat: 0 }
export type Stat = typeof STAT
/** Kategori medali: yang angkanya paling tinggi, lebih dari nol. Bila seri, semuanya mendapat. */
export const MEDALI = ['ular', 'tangga', 'landmark', 'serang', 'diserang', 'misteri', 'menang', 'poin'] as const
export type Medali = typeof MEDALI[number]
const SERANGAN: Kartu[] = ['tersandung', 'ketiduran', 'pulang', 'rebut']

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
    this.s = { giliran: 0, pemain: Array.from({ length: opsi.pemain }, () => ({ petak: 0, gagal: 0, kartu: [], tidur: 0, duaDadu: 0, mengintip: null })), terbuka: [], kotakHilang: [], istirahat: [], urutan: null, stat: Array.from({ length: opsi.pemain }, () => ({ ...STAT })), medali: [] }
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
    if (t.jenis === 'misteri') return t.penuh ? j.a === 'buang' || (j.a === 'ganti' && Number.isInteger(j.i) && j.i >= 0 && j.i < this.batas) : j.a === 'simpan' || (j.a === 'pakai' && t.bisa) || (j.a === 'buang' && !t.bisa)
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
    if (t.jenis === 'misteri') return t.penuh ? { a: 'ganti', i: 0 } : { a: 'simpan' }
    if (t.jenis === 'sasaran') return { a: 'sasaran', sasaran: salah(t.sasaran) }
    if (t.jenis === 'intip') return { a: 'selesai' }
    if (t.jenis === 'tahan') return { a: 'tahan', id: 'cermin' }
    if (t.jenis === 'landmark') { const aman = t.pilihan.filter((_, i) => t.isi?.[i].apa !== 'ular'); return { a: 'pilih', n: Math.max(...(aman.length ? aman : t.pilihan)) } }
    if (t.jenis === 'kgb') return { a: 'kgb', t: salah(['batu', 'gunting', 'kertas'] as Tangan[]) }
    if (t.jenis === 'otak') return { a: 'otak', i: Math.floor(r() * 4) }
    return { a: 'cepat', dorong: 50 }
  }

  // ---------- alat ----------
  private get batas() { return this.opsi.mode === 'gelut' ? 2 : 1 }
  private kirim(k: Kejadian) { this.antre.push(k); this.hitung(k) }
  private hitung(k: Kejadian) {
    const S = this.s.stat, serang = (p: number, L: number[]) => { S[p].serang += L.length; for (const q of L) S[q].diserang++ }
    if (k.j === 'giliran') S[k.p].giliran++
    else if (k.j === 'terlewat') S[k.p].terlewat++
    else if (k.j === 'dadu') { S[k.p].kocok++; S[k.p].poin += k.angka.reduce((a, b) => a + b); S[k.p].enam += k.angka.filter(n => n === 6).length }
    else if (k.j === 'ular') S[k.p].ular++
    else if (k.j === 'tangga' || k.j === 'pintas') S[k.p].tangga++
    else if (k.j === 'landmark' || (k.j === 'landmarkTutup' && (k.sebab === 'istirahat' || k.sebab === 'langkah'))) S[k.p].landmark++
    else if (k.j === 'kotak') S[k.p].misteri++
    else if (k.j === 'pakai') { S[k.p].kartu++; if (k.q !== undefined && SERANGAN.includes(k.kartu)) serang(k.p, [k.q]) }
    else if (k.j === 'kerbau' || k.j === 'ombak') serang(k.p, k.kena.map(x => x.p))
    else if (k.j === 'rontok') serang(k.p, k.kena)
    else if (k.j === 'komodo') serang(k.p, [k.q])
    else if (k.j === 'tahan') S[k.q].tangkis++
    else if (k.j === 'penawar') S[k.p].tangkis++
    else if (k.j === 'duelSelesai') { S[k.p].duel++; S[k.q].duel++; if (k.menang !== null) S[k.menang].menang++ }
  }
  private bulat(a: number, b: number) { return a + Math.floor(this.acak() * (b - a + 1)) }
  /** Satu dadu; tenaga memperbesar peluang satu pasangan angka. */
  private dadu(tenaga?: Tenaga) {
    if (!tenaga) return this.bulat(1, 6)
    const z = TENAGA.indexOf(tenaga), besar = 1 / 3 + TAMBAHAN, x = this.acak(), kena = x < besar, y = kena ? x / besar : (x - besar) / (1 - besar)   // y seragam 0 sampai 1
    if (kena) return z * 2 + 1 + Math.floor(y * 2)
    return [1, 2, 3, 4, 5, 6].filter(n => Math.floor((n - 1) / 2) !== z)[Math.floor(y * 4)]
  }
  /** Kocokan pertama untuk masuk papan. */
  private daduMasuk(tenaga?: Tenaga) { if (this.acak() < ENAM_MASUK[this.opsi.mode]) return 6; let n = 6; while (n === 6) n = this.dadu(tenaga); return n }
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
  private pegang(p: number, k: Kartu) { const t = this.di(p).kartu, buang = this.penuh(p); if (buang) t.shift(); t.push(k); this.tangan(p); return buang }
  private lepas(p: number, k: Kartu) { const t = this.di(p).kartu; t.splice(t.indexOf(k), 1); this.tangan(p) }
  private sasaran(p: number, k: Kartu) { return BERSASARAN.includes(k) ? this.lawan(p).filter(q => k === 'rebut' || k === 'intip' ? this.di(q).kartu.length > 0 : k !== 'teleport' || this.di(q).petak !== this.di(p).petak) : [] }
  private jalurKerbau(p: number) { const dari = this.di(p).petak; return this.lawan(p).filter(q => this.di(q).petak > dari && this.di(q).petak <= dari + KERBAU[this.opsi.mode].jarak) }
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
    if (k !== 'tukar' && !BERSASARAN.includes(k)) return undefined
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
    const pulih = this.s.istirahat.filter(x => x.p === p).map(x => x.landmark); if (pulih.length) { this.s.istirahat = this.s.istirahat.filter(x => x.p !== p); this.kirim({ j: 'landmarkMuncul', landmark: pulih }) }
    if (d.tidur > 1) { d.tidur = d.tidur === 3 ? 2 : 1; this.kirim({ j: 'terlewat', p }); return }
    const masukOtomatis = !d.petak && d.gagal >= 3
    this.kirim({ j: 'giliran', p, ...(masukOtomatis ? { masukOtomatis } : {}) })
    if (masukOtomatis) { d.petak = 1; d.gagal = 0; this.kirim({ j: 'masuk', p }) }
    for (let ke = 1, dua = false; ke <= 3; ke++) {   // dua: dua dadu berlaku untuk seluruh giliran, termasuk kocokan tambahannya
      let tenaga: Tenaga | undefined
      if (ke === 1) {
        for (;;) {   // kartu dulu bila mau, lalu dadu
          const kartu = d.kartu.map((id, i) => ({ i, id, bisa: this.bisa(p, id), sasaran: this.sasaran(p, id) }))
          const j = (yield { jenis: 'giliran', pemain: [p], detik: this.opsi.detik, kartu, dadu: this.dobel || d.duaDadu ? 2 : 1 })[p]
          if (j?.a === 'kocok') tenaga = j.tenaga
          if (j?.a !== 'kartu') break
          const id = d.kartu[j.i]; this.lepas(p, id); yield* this.pakai(p, id, false, j.sasaran, j.milik); if (this.tamat || this.akhiri) return
        }
        dua = this.dobel || d.duaDadu > 0; if (d.duaDadu > 0) d.duaDadu--
      } else tenaga = yield* this.kocok(p, dua ? 2 : 1, dua ? 'kembar' : 'enam', ke)
      d.tidur = 0
      const angka = dua ? [this.dadu(tenaga), this.dadu(tenaga)] : [d.petak ? this.dadu(tenaga) : this.daduMasuk(tenaga)], jumlah = angka.reduce((a, b) => a + b)
      const lagi = dua ? angka[0] === angka[1] : jumlah === 6, kali = d.petak ? this.kali : 1, langkah = d.petak ? this.kalikan(jumlah, kali) : 0; this.kali = 1   // kartu pengali hanya untuk satu kocokan
      this.kirim({ j: 'dadu', p, angka, kali, langkah, ke, alasan: 'giliran', ...(tenaga ? { tenaga } : {}) })
      if (lagi && ke === 3) { this.kirim({ j: 'hangus', p, ...(dua ? { kembar: true } : {}) }); return }
      if (!d.petak) {
        if (!lagi) { d.gagal++; this.kirim({ j: 'gagalMasuk', p, gagal: d.gagal }); return }
        d.petak = 1; d.gagal = 0; this.kirim({ j: 'masuk', p })
      } else { yield* this.maju(p, langkah, true); if (this.tamat || this.akhiri) return }
      if (!lagi) return
    }
  }
  private *kocok(p: number, dadu: number, alasan: 'enam' | 'kembar' | 'kartu' | 'landmark', ke = 1): Generator<Pertanyaan, Tenaga | undefined, Jawab> { const j = (yield { jenis: 'kocok', pemain: [p], detik: this.opsi.detik, dadu, alasan, ke })[p]; return j?.a === 'kocok' ? j.tenaga : undefined }
  private kalikan(n: number, kali: number) { return kali === PENGALI.kereta ? Math.min(30, n * kali) : n * kali }

  // ---------- bergerak dan mendarat ----------
  /** lewatDadu: langkahnya berasal dari dadu giliran atau kartu dadu. Hanya langkah itu yang memunculkan landmark; langkah dari bonus landmark tidak. */
  private *maju(p: number, n: number, lewatDadu = false): Generator<Pertanyaan, void, Jawab> {
    const dari = this.di(p).petak, lurus = dari + n, akhir = this.papan.akhir, ke = lurus > akhir ? 2 * akhir - lurus : Math.max(1, lurus)
    this.taruh(p, ke); this.kirim({ j: 'jalan', p, dari, langkah: n, ke }); yield* this.mendarat(p, lewatDadu)
  }
  /** Duel bila petaknya terisi, lalu isi petak; diulang selama bidak masih berpindah. didorong: dipindahkan oleh duel yang seri, jadi kartu dari kotak hanya bisa disimpan atau dibuang. kalah: dimundurkan karena kalah duel, jadi kotaknya hilang tanpa memberi kartu dan di gelut tangganya tidak bisa dinaiki. terlempar: dimundurkan landmark lawan, jadi kotak dan tangganya tidak berlaku di kedua mode. Ular selalu berlaku. */
  private *mendarat(p: number, lewatDadu = false, didorong = false, kalah = false, terlempar = false): Generator<Pertanyaan, void, Jawab> {
    for (let batas = 0; batas < 50 && !this.tamat; batas++) {
      const d = this.di(p), n = d.petak
      if (n === this.papan.akhir) return this.menang(p)
      const q = this.penghuni(p)
      if (q !== null) {
        const u = yield* this.duel(p, q), t = d.petak
        if (this.di(q).petak !== n) yield* this.mendarat(q, false, true, u === p)
        if (this.tamat || d.petak !== t) return   // sudah dipindahkan dan diurus oleh kejadian lain
        if (t !== n || this.penghuni(p) !== null) { lewatDadu = false; didorong ||= t !== n; kalah ||= u === q; if (t !== n) terlempar = false; continue }
      }
      if (this.papan.ular.has(n)) {
        this.buka(n)
        if (d.kartu.includes('penawar')) { this.lepas(p, 'penawar'); this.kirim({ j: 'penawar', p, petak: n }); return }
        const ke = this.papan.ular.get(n)!; this.taruh(p, ke); this.kirim({ j: 'ular', p, dari: n, ke }); lewatDadu = false; continue
      }
      if (this.papan.tangga.has(n) && (terlempar || (kalah && this.opsi.mode === 'gelut'))) return
      if (this.papan.tangga.has(n)) { this.buka(n); const ke = this.papan.tangga.get(n)!; this.taruh(p, ke); this.kirim({ j: 'tangga', p, dari: n, ke }); lewatDadu = false; continue }
      if (this.papan.kotak.has(n) && !this.s.kotakHilang.includes(n)) { this.s.kotakHilang.push(n); if (kalah || terlempar) return; return yield* this.misteri(p, n, didorong) }
      if (this.tertutup(p, lewatDadu)) return
      const k = this.papan.landmark.get(n); if (k === undefined) return
      this.s.istirahat.push({ landmark: k, p }); return yield* this.landmark(p, k)
    }
  }
  /** Benar bila p berdiri di landmark yang tidak bisa dipakai; alasannya dikirim untuk ditampilkan di HP-nya. */
  private tertutup(p: number, lewatDadu = false) {
    const k = this.papan.landmark.get(this.di(p).petak); if (k === undefined) return false
    const x = this.s.istirahat.find(x => x.landmark === k); if (!x && lewatDadu) return false
    this.kirim({ j: 'landmarkTutup', p, landmark: k, ...(x ? { sebab: 'istirahat', oleh: x.p } : { sebab: 'langkah' }) }); return true
  }
  private menang(p: number) {
    const lain = this.s.pemain.map((d, i) => ({ i, petak: d.petak })).filter(x => x.i !== p).sort((a, b) => b.petak - a.petak || a.i - b.i)
    this.s.urutan = [p, ...lain.map(x => x.i)]; const S = this.s.stat
    this.s.medali = S.map(x => { const L = MEDALI.filter(m => x[m] > 0 && x[m] === Math.max(...S.map(y => y[m]))), acak: Medali[] = []; while (L.length) acak.push(...L.splice(this.bulat(0, L.length - 1), 1)); return acak })   // urutannya acak: tiga yang pertama tampil di podium
    this.kirim({ j: 'selesai', urutan: this.s.urutan })
  }

  // ---------- kartu ----------
  private *misteri(p: number, petak: number, didorong: boolean): Generator<Pertanyaan, void, Jawab> {
    const maju = Math.max(...this.s.pemain.map(x => x.petak)) / this.papan.akhir, kartu = ambilKartu(this.opsi.mode, this.acak, wajibLangka(this.opsi.mode, maju, this.superLangka) ? SUPER_LANGKA : undefined); if (SUPER_LANGKA.includes(kartu)) this.superLangka++; this.kirim({ j: 'kotak', p, petak })
    const bencana = BENCANA.find(b => b === kartu); if (bencana) return this.bencana(p, bencana)
    const penuh = this.penuh(p), simpan = () => { this.pegang(p, kartu); this.kirim({ j: 'simpan', p }) }; if (TAHAN.includes(kartu) && !penuh) return simpan()
    const sebab = TAHAN.includes(kartu) ? undefined : this.larangan(p) ?? (didorong ? 'duel' as const : undefined)
    const bisa = !didorong && this.bisa(p, kartu), tanya = { jenis: 'misteri' as const, pemain: [p], detik: 5, kartu, bisa, ...(sebab ? { sebab } : {}) }
    let j = (yield { ...tanya, penuh })[p]
    if (j?.a === 'buang') { this.kirim({ j: 'buang', p }); return }
    if (penuh) {   // kartu lama dibuang dulu; sesudah itu kartu barunya bebas dipakai atau disimpan
      this.lepas(p, this.di(p).kartu[j?.a === 'ganti' ? j.i : 0]); this.kirim({ j: 'buang', p, lama: true }); if (!bisa) return simpan()
      j = (yield { ...tanya, penuh: false })[p]
    }
    if (j?.a !== 'pakai') return simpan()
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
      d.petak = b; this.di(x).petak = a; this.kirim({ j: 'tukar', p, q: x, petakP: b, petakQ: a }); this.tertutup(p); this.tertutup(x); return   // isi petak tidak berlaku saat bertukar
    }
    if (k === 'teleport') { const a = d.petak, b = this.di(q!).petak; d.petak = b; this.di(q!).petak = a; this.kirim({ j: 'teleport', p, q: q!, petakP: b, petakQ: a }); this.tertutup(p); this.tertutup(q!); return }   // sama seperti Tukar Tempat: tidak bisa ditahan, dan isi petak tidak berlaku
    if (k === 'intip') { d.mengintip = q!; this.kirim({ j: 'intip', p, q: q! }); this.intipan(p, q!); yield { jenis: 'intip', pemain: [p], detik: 5 }; d.mengintip = null; return }
    if (k === 'kerbau') return this.kerbau(p)
    yield* this.serang(p, q!, k, milik)
  }
  private intipan(p: number, q: number) { this.kirim({ untuk: p, j: 'intipan', isi: [{ p: q, kartu: [...this.di(q).kartu] }] }) }
  /** Rebut mengambil kartu p dari q: urutan milik, atau acak bila tidak dipilih atau terpantul. */
  private ambilDari(p: number, q: number, milik?: number) { const t = this.di(q).kartu, [ambil] = t.splice(milik ?? this.bulat(0, t.length - 1), 1); this.tangan(q); this.kirim({ j: 'rebut', p, q, buang: this.pegang(p, ambil) }) }
  private *serang(p: number, q: number, k: Kartu, milik?: number): Generator<Pertanyaan, void, Jawab> {
    const punya = (['payung', 'cermin'] as const).filter(x => this.di(q).kartu.includes(x)); let kena = q
    if (punya.length) {
      let dengan = punya[0]
      if (punya.length > 1) { const j = (yield { jenis: 'tahan', pemain: [q], detik: 5, kartu: k, dari: p })[q]; dengan = j?.a === 'tahan' ? j.id : this.salahSatu([...punya]) }
      this.lepas(q, dengan); this.kirim({ j: 'tahan', p, q, kartu: k, dengan }); if (dengan === 'payung') return; kena = p   // pantulan Cermin tidak bisa ditahan lagi
    }
    if (k === 'rebut') { if (kena === q) this.ambilDari(p, q, milik); else if (this.di(p).kartu.length) this.ambilDari(q, p); else this.kirim({ j: 'percuma', p, kartu: k, sebab: 'habis' }); return }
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
    const dari = this.di(p).petak, aturan = KERBAU[this.opsi.mode], jarak = Math.min(aturan.jarak, this.papan.akhir - dari), kena: Pindah[] = []
    for (const q of this.jalurKerbau(p).sort((a, b) => this.di(a).petak - this.di(b).petak)) {
      const asal = this.di(q).petak, ke = this.kosong(q, asal - this.bulat(...aturan.mundur)); this.taruh(q, ke); kena.push({ p: q, dari: asal, ke })
      if (this.papan.kotak.has(ke) && !this.s.kotakHilang.includes(ke)) this.s.kotakHilang.push(ke)
    }
    this.kirim({ j: 'kerbau', p, dari, jarak, kena }); if (!kena.length) this.kirim({ j: 'percuma', p, kartu: 'kerbau', sebab: 'jalur' })
    for (const x of kena) this.tertutup(x.p)
  }

  /** Mengenai siapa pun di papan, termasuk yang membuka kotaknya. Selalu ke petak kosong dan tanpa duel. Dari isi petaknya hanya ular dan tangga yang berlaku. */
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
    this.kirim({ j: 'bencana', p, kartu: k, kena, tidur }); for (const x of kena) { this.terbawa(x.p); this.tertutup(x.p) }
  }
  /** Ular dan tangga di petak tempat bencana melempar pemain. Bila ujungnya terisi, pemain digeser ke petak kosong acak di dekatnya, supaya tidak bertemu siapa pun. Yang terlempar karena landmark hanya terbawa ular. */
  private terbawa(p: number, tangga = true) {
    const { ular, tangga: T, kotak, akhir } = this.papan, terisi = (n: number) => n > 1 && this.lawan(p).some(q => this.di(q).petak === n)
    for (let batas = 0; batas < 10; batas++) {
      const n = this.di(p).petak, j = ular.has(n) ? 'ular' as const : 'tangga' as const, ujung = ular.get(n) ?? (tangga ? T.get(n) : undefined); if (ujung === undefined) return
      this.buka(n); if (j === 'ular' && this.di(p).kartu.includes('penawar')) { this.lepas(p, 'penawar'); this.kirim({ j: 'penawar', p, petak: n }); return }
      let ke = ujung; for (let r = 3; terisi(ke); r++) {
        const dekat = Array.from({ length: 2 * r + 1 }, (_, i) => ujung - r + i).filter(x => x > 1 && x < akhir && !terisi(x) && !ular.has(x) && !T.has(x)); if (dekat.length) ke = this.salahSatu(dekat)
      }
      this.taruh(p, ke); this.kirim({ j, p, dari: n, ke }); if (kotak.has(ke) && !this.s.kotakHilang.includes(ke)) this.s.kotakHilang.push(ke)
    }
  }

  // ---------- landmark ----------
  private *lempar(p: number, dadu: number, kali: number, alasan: 'kartu' | 'landmark'): Generator<Pertanyaan, void, Jawab> {
    for (let ke = 1; ke <= 3; ke++) {   // dua dadu: angka kembar memberi kocokan lagi, sama seperti di awal giliran
      const tenaga = yield* this.kocok(p, dadu, ke > 1 ? 'kembar' : alasan, ke)
      const angka = Array.from({ length: dadu }, () => this.dadu(tenaga)), langkah = this.kalikan(angka.reduce((a, b) => a + b), kali), kembar = dadu === 2 && angka[0] === angka[1]
      this.kirim({ j: 'dadu', p, angka, kali, langkah, ke, alasan, ...(tenaga ? { tenaga } : {}) }); if (kembar && ke === 3) { this.kirim({ j: 'hangus', p, kembar }); return }
      yield* this.maju(p, langkah, alasan === 'kartu'); if (!kembar || this.tamat || this.akhiri) return
    }
  }
  /** Yang akan ditemui p di petak n. Lawan didahulukan karena duel terjadi sebelum isi petaknya. */
  private isiPetak(p: number, n: number): IsiPetak {
    const { ular, tangga, kotak, landmark } = this.papan, q = this.lawan(p).find(q => this.di(q).petak === n)
    if (q !== undefined) return { apa: 'lawan', q }
    if (ular.has(n)) return { apa: 'ular', ke: ular.get(n)! }
    if (tangga.has(n)) return { apa: 'tangga', ke: tangga.get(n)! }
    if (kotak.has(n) && !this.s.kotakHilang.includes(n)) return { apa: 'misteri' }
    return landmark.has(n) ? { apa: 'landmark', landmark: landmark.get(n)! } : { apa: 'kosong' }
  }
  private *landmark(p: number, k: number): Generator<Pertanyaan, void, Jawab> {
    this.kirim({ j: 'landmark', p, landmark: k }); const n0 = this.di(p).petak, jauh = (q: number) => this.di(q).petak - n0
    const gagal = (sebab: Tutup) => this.kirim({ j: 'landmarkTutup', p, landmark: k, sebab })
    if (k === 0) {   // yang tertabrak mundur ke petak kosong di belakangnya, tanpa duel, dan dari isi petaknya hanya ular yang berlaku; yang di petak tujuan tetap berduel
      const ke = n0 + 10, kena: Pindah[] = []; this.taruh(p, ke)
      for (const q of this.lawan(p).filter(q => jauh(q) > 0 && jauh(q) < 10).sort((a, b) => jauh(a) - jauh(b))) {
        const asal = this.di(q).petak, mundur = this.kosong(q, asal - 1); this.taruh(q, mundur); kena.push({ p: q, dari: asal, ke: mundur })
        if (this.papan.kotak.has(mundur) && !this.s.kotakHilang.includes(mundur)) this.s.kotakHilang.push(mundur)
      }
      this.kirim({ j: 'ombak', p, dari: n0, ke, kena }); for (const x of kena) { this.terbawa(x.p, false); this.tertutup(x.p) } return yield* this.mendarat(p)
    }
    if (k === 1) {
      const ikut = this.lawan(p).filter(q => jauh(q) < 0 && jauh(q) >= -DEKAT).sort((a, b) => jauh(b) - jauh(a)); yield* this.maju(p, 5)   // yang terdepan jalan dulu supaya tidak saling bertemu
      for (const q of ikut) if (!this.tamat) yield* this.maju(q, 2)
      return
    }
    if (k === 3) {
      const kena = this.lawan(p).filter(q => this.di(q).kartu.length > 0)
      if (kena.length) { for (const q of kena) this.lepas(q, this.salahSatu(this.di(q).kartu)); this.kirim({ j: 'rontok', p, kena }) }
      return yield* this.maju(p, 3 * Math.max(1, kena.length))
    }
    if (k === 4) return yield* this.lempar(p, 1, 3, 'landmark')
    if (k === 7) {   // ke ujung baris; bila di sana ada ular, berhenti sebelum kepalanya
      const lebar = this.opsi.mode === 'gelut' ? 15 : 10; let ujung = Math.ceil(n0 / lebar) * lebar; while (this.papan.ular.has(ujung)) ujung--
      return yield* this.maju(p, ujung - n0)
    }
    if (k === 8) {
      // yang terdekat di depan; bila tidak ada, yang terdekat dalam 10 petak di belakang. Petak 1 tidak bisa mundur lagi
      const L = this.lawan(p).filter(q => this.di(q).petak > 1).sort((a, b) => Math.abs(jauh(a)) - Math.abs(jauh(b)))
      const q = L.find(q => jauh(q) > 0) ?? L.find(q => jauh(q) >= -JANGKAUAN_KOMODO); if (q === undefined) return gagal('mangsa')
      const dari = this.di(q).petak, ke = Math.max(1, dari - this.bulat(3, 6)); this.taruh(q, ke); this.kirim({ j: 'komodo', p, q, dari, ke }); yield* this.mendarat(q, false, false, false, true)
      if (!this.tamat) yield* this.maju(p, dari - ke); return
    }
    let pilihan = k === 2 ? Array.from({ length: PANDANGAN_MONAS }, (_, i) => i + 1) : [3, 2, 1]
    if (k === 5 || k === 9) {
      const tenaga = yield* this.kocok(p, k === 9 ? 2 : 1, 'landmark')
      const angka = k === 9 ? [this.dadu(tenaga), this.dadu(tenaga)] : [this.dadu(tenaga)]
      this.kirim({ j: 'dadu', p, angka, kali: 1, langkah: 0, ke: 1, alasan: 'landmark', ...(tenaga ? { tenaga } : {}) }); pilihan = k === 9 ? [...new Set(angka)] : [angka[0], -angka[0]]
    }
    let n = pilihan[0]
    if (pilihan.length > 1) { const j = (yield { jenis: 'landmark', pemain: [p], detik: this.opsi.mode === 'gelut' ? 5 : 10, landmark: k, pilihan, ...(k === 2 ? { isi: pilihan.map(n => this.isiPetak(p, n0 + n)) } : {}) })[p]; n = j?.a === 'pilih' ? j.n : this.salahSatu(pilihan) }
    this.kirim({ j: 'dipilih', p, landmark: k, n }); yield* this.maju(p, n)
  }

  // ---------- duel ----------
  /** Mengembalikan pemenangnya, atau null bila seri. */
  private *duel(p: number, q: number): Generator<Pertanyaan, number | null, Jawab> {
    const jenis = this.salahSatu<JenisDuel>(['kgb', 'otak', 'cepat']), petak = this.di(p).petak; this.kirim({ j: 'duel', p, q, jenis, petak })
    const u = jenis === 'cepat' ? yield* this.ujiCepat(p, q) : yield* this.beronde(p, q, jenis), mundur: Pindah[] = []
    const mundurkan = (x: number, n: number) => { const ke = this.kosong(x, petak - n); this.taruh(x, ke); mundur.push({ p: x, dari: petak, ke }) }
    if (u === null) { const a = this.bulat(1, 5), b = (a + this.bulat(1, 4) - 1) % 5 + 1; mundurkan(p, a); mundurkan(q, b) } else mundurkan(u === p ? q : p, MUNDUR_KALAH)
    this.kirim({ j: 'duelSelesai', p, q, menang: u, mundur }); return u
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
