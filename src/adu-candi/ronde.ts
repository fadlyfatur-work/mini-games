// Aturan satu ronde Adu Candi: serangan, candi, Cakra, jam, dan pemenang. Tanpa Cloudflare, jadi bisa diuji langsung.
// Papan tiap pemain dihitung oleh pemiliknya (HP atau bot); ronde hanya menerima laporannya.
import { hidupLagi, mejaBaru, NYAWA_MAKS, TIAP_CANDI, TUKAR, type Meja } from '../../publik/adu-candi/meja.js'
import { BENTUK, terisi } from '../../publik/adu-candi/papan.js'

export type Mode = 'santai' | 'gelut'
export type Tokoh = 'bondowoso' | 'jonggrang' | 'gajahmada' | 'shima' | 'arok' | 'gunadharma'
export type Kartu = 'gunung' | 'gempa' | 'banjir' | 'buto' | 'santet' | 'kala'
export type Laporan = { meja: Meja; garis: number; kombo: number; pusaka: boolean }
export type Antre = { sisa: number; dari: number; jenis: 'puing' | Kartu; n: number; roboh: number; pantulan: boolean }
export type Pemain = { tokoh: Tokoh; meja: Meja; candi: number; cakra: number; simpanan: number; roboh: number; kartu: Kartu | null; antre: Antre[]; perisai: boolean; amanSampai: number; kebal: number; jeda: number; tahan: number; pakai: number; kalaDipakai: boolean; diserang: number; sukma: number; sudahTukar: boolean }
export type Kabar = { ke: number | 'semua'; t: 'awas' | 'kena' | 'genderang' | 'kala' | 'skill' | 'tukar' | 'usai'; [k: string]: unknown }

export const RONDE = 600_000, ABA = 2000
export const TAHAN = 5500   // paling lama serangan susulan ditahan selama pop-up terbuka di HP korban (pop-up tertutup sendiri 5 detik)
export const TINGKAT: Record<Mode, number[]> = { santai: [8, 15, 23, 30], gelut: [15, 30, 45, 60] }
export const BEKU_KALA = 6300, KEBAL = 10_000, GENDERANG_LAMA = 10_000, JEDA_SKILL = 20_000
// Penyeimbang karakter, disetel dari simulasi 4 bot supaya peluang menang tiap tokoh mendekati 25%
const LAJU_CAKRA: Partial<Record<Tokoh, number>> = { gajahmada: 0.55, shima: 0.65, gunadharma: 0.8 }   // cakra terisi lebih lambat
const NAIK_SKILL: Partial<Record<Tokoh, number>> = { bondowoso: 1, gajahmada: 1, shima: 1 }   // tingkat candi tambahan saat skill dipakai
const SISA_CAKRA = 0.25   // Kokok Palsu: cakra lawan tinggal sebagian ini
export const JEDA_AMAN = 30_000   // sesudah diserang, seorang pemain tidak bisa diserang siapa pun selama ini
export const TANYA_SUKMA = 5000, LAMA_AMAN = 20_000   // lama tawaran Tukar Sukmo; tidak diserang selama ini membuat pemain didahulukan sebagai sasaran
const GENDERANG = [180_000, 360_000, 480_000, 540_000, 590_000], GENDERANG_ABA = 3000   // saat sisa 7:00, 4:00, 2:00, 1:00, 0:10
const BIASA: Kartu[] = ['gunung', 'gempa', 'banjir', 'buto', 'santet'], PELUANG_KALA = 0.1
const LAMA: Partial<Record<Kartu, number>> = { gunung: 6000, santet: 3000 }
const PUING = [0, 1, 2, 4, 8], CAKRA = [0, 10, 20, 30, 40], SIMPANAN_MAKS = 8, ROBOH = 3, MAHKOTA = 2, GARIS_MAKS = 18

/** Acak berbiji supaya ronde bisa diulang persis di uji. */
export function pengacak(biji: number) {
  let a = biji >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
const utuh = (n: unknown, min: number, maks: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= maks
const sahMeja = (m: Meja) => !!m && typeof m.papan === 'string' && /^[.a-gpA-G]{80}$/.test(m.papan)
  && Array.isArray(m.tiga) && m.tiga.length === 3 && m.tiga.every(id => id === null || utuh(id, 0, BENTUK.length - 1))
  && utuh(m.nyawa, 0, NYAWA_MAKS) && utuh(m.kombo, 0, 1e6) && utuh(m.ke, 0, 1e6) && utuh(m.pusaka, -1, 2) && typeof m.gugur === 'boolean' && utuh(m.garis ?? 0, 0, 1e6) && utuh(m.dapat ?? 0, 0, 1e6) && utuh(m.sejak ?? 0, 0, 1e6)
const sah = (l: Laporan) => !!l && sahMeja(l.meja) && utuh(l.garis, 0, GARIS_MAKS) && utuh(l.kombo, 0, 1e6)

export class Ronde {
  mode: Mode
  pemain: Pemain[]
  jam = 0
  beku = 0
  menang: number | 'seri' | null = null
  protected acak: () => number
  /** Diisi ruang: true bila pemain ini orang yang tersambung, jadi pop-up benar-benar tampil di layarnya. */
  bisaDitahan: (p: number) => boolean = () => false

  constructor(opsi: { mode: Mode; tokoh: Tokoh[]; biji: number }) {
    this.mode = opsi.mode; this.acak = pengacak(opsi.biji)
    this.pemain = opsi.tokoh.map((tokoh, i) => ({ tokoh, meja: mejaBaru(pengacak(opsi.biji + i + 1), opsi.mode), candi: 0, cakra: 0, simpanan: 0, roboh: 0, kartu: null, antre: [], perisai: false, amanSampai: 0, kebal: 0, jeda: 0, tahan: 0, pakai: 0, kalaDipakai: false, diserang: 0, sukma: 0, sudahTukar: false }))
  }

  get target() { return TINGKAT[this.mode][3] }
  protected aktif(p: number) { return this.menang === null && !!this.pemain[p] && !this.pemain[p].meja.gugur }
  protected hidup() { return [...this.pemain.keys()].filter(i => !this.pemain[i].meja.gugur) }
  /** Pemilik candi tertinggi tunggal; -1 bila teratas sama. */
  mahkota() {
    const H = this.hidup(), atas = Math.max(...H.map(i => this.pemain[i].candi)), L = H.filter(i => this.pemain[i].candi === atas)
    return L.length === 1 ? L[0] : -1
  }
  get genderang() { return this.mode === 'gelut' && GENDERANG.some(m => this.jam >= m && this.jam < m + GENDERANG_LAMA) }
  private bisa(p: number) { return !this.beku && this.aktif(p) }
  protected usai(menang: number | 'seri'): Kabar[] { this.menang = menang; return [{ ke: 'semua', t: 'usai', menang }] }

  lapor(p: number, l: Laporan): Kabar[] {
    if (!this.aktif(p) || !sah(l)) return []
    const o = this.pemain[p], k = Math.min(l.garis, 4)
    const { papan, tiga, nyawa, kombo, ke, pusaka, gugur, garis = 0, dapat = 0, sejak = 0 } = l.meja
    o.meja = { mode: this.mode, papan, tiga: [...tiga], nyawa, kombo, ke, pusaka, gugur, garis, dapat, sejak }
    o.candi = Math.min(this.target, o.candi + l.garis); o.cakra = Math.min(100, o.cakra + Math.ceil(CAKRA[k] * (LAJU_CAKRA[o.tokoh] ?? 1) / (1 + Math.min(o.pakai, 2) / 2)))   // makin sering dipakai, makin lambat terisi
    if (l.garis) {
      let dapat = PUING[k] + (l.kombo >= 4 ? 4 : l.kombo >= 2 ? 2 : 0)
      // puing yang masih diaba-abakan dipotong dulu
      for (const a of o.antre) if (a.jenis === 'puing') { const potong = Math.min(a.n, dapat); a.n -= potong; dapat -= potong }
      o.antre = o.antre.filter(a => a.jenis !== 'puing' || a.n > 0 || a.roboh > 0)
      o.simpanan = Math.min(SIMPANAN_MAKS, o.simpanan + dapat)
      if (l.garis >= 4) o.roboh += ROBOH
    }
    if (l.pusaka === true && !o.kartu) this.undiKartu(o)
    if (o.candi >= this.target) return this.usai(p)
    if (gugur && !o.sudahTukar && this.tukarMaks(o)) o.sukma = TANYA_SUKMA
    return this.akhiri()
  }

  /** Ronde usai bila tinggal satu pemain, tetapi menunggu dulu yang masih ditawari Tukar Sukmo. */
  private akhiri(): Kabar[] {
    const H = this.hidup()
    if (this.menang !== null || this.pemain.length < 2 || H.length > 1 || this.pemain.some(o => o.sukma)) return []
    return this.usai(H.length ? H[0] : this.juaraWaktu())
  }

  /** Nyawa terbanyak yang bisa dibeli dengan candi utuh di deretan. */
  private tukarMaks(o: Pemain) { return Math.min(NYAWA_MAKS, Math.floor(Math.floor(o.candi / TIAP_CANDI[this.mode]) / TUKAR)) }
  tawaran(p: number) { const o = this.pemain[p]; if (!o?.sukma) return null; const nyawa = this.tukarMaks(o); return { sisa: o.sukma, nyawa, candi: nyawa * TUKAR } }
  /** Jawaban tawaran Tukar Sukmo; sekali per ronde. */
  tukar(p: number, ya: boolean): Kabar[] {
    const o = this.pemain[p]; if (this.menang !== null || !o?.sukma) return []
    o.sukma = 0; if (!ya) return this.akhiri()
    const nyawa = this.tukarMaks(o); o.candi -= nyawa * TUKAR * TIAP_CANDI[this.mode]; o.meja = hidupLagi(o.meja, nyawa, this.acak); o.antre = []; o.tahan = 0; o.sudahTukar = true
    return [{ ke: 'semua', t: 'tukar', dari: p, nyawa }]
  }

  /** Sisa masa aman sesudah diserang (ms jam ronde); 0 berarti boleh diserang. */
  sisaAman(p: number) { return Math.max(0, (this.pemain[p]?.amanSampai ?? 0) - this.jam) }
  private tandaiDiserang(q: number) {
    const o = this.pemain[q]; o.diserang = this.jam
    if (!o.kebal) o.amanSampai = this.jam + JEDA_AMAN   // serangan ke yang kebal tidak mengenai, jadi tidak memberi masa aman
  }
  /** Sasaran otomatis: yang lama tidak diserang, lalu candi terbanyak, lalu papan paling kosong, lalu acak. Kebal dan berperisai dilewati selagi ada pilihan lain. */
  sasaran(p: number) {
    let L = this.hidup().filter(i => i !== p && !this.sisaAman(i))
    const saring = (f: (o: Pemain) => boolean) => { const s = L.filter(i => f(this.pemain[i])); if (s.length) L = s }
    saring(o => !o.kebal && !o.perisai)
    saring(o => this.jam - o.diserang > LAMA_AMAN)
    const atas = Math.max(...L.map(i => this.pemain[i].candi)); saring(o => o.candi === atas)
    const sepi = Math.min(...L.map(i => terisi(this.pemain[i].meja.papan))); saring(o => terisi(o.meja.papan) === sepi)
    return L.length ? L[Math.floor(this.acak() * L.length)] : -1
  }

  private undiKartu(o: Pemain) {
    if (!o.kalaDipakai && this.acak() < PELUANG_KALA) { o.kartu = 'kala'; o.kalaDipakai = true }
    else o.kartu = BIASA[Math.floor(this.acak() * BIASA.length)]
  }

  private sorot(p: number) { if (this.bisaDitahan(p)) this.pemain[p].tahan = TAHAN }
  /** Pop-up di HP sudah ditutup: serangan susulan boleh jalan lagi. */
  usaiSorot(p: number) { if (this.pemain[p]) this.pemain[p].tahan = 0 }

  /** Skill karakter: hanya saat Cakra penuh, dan paling cepat JEDA_SKILL setelah pemakaian sebelumnya. */
  skill(p: number, q?: number, balok?: number[]): Kabar[] {
    if (!this.bisa(p) || this.pemain[p].cakra < 100 || this.pemain[p].jeda > 0) return []
    if (this.pemain[p].tokoh === 'arok') q ??= this.sasaran(p)
    const o = this.pemain[p], kabar: Kabar[] = [{ ke: 'semua', t: 'skill', dari: p, tokoh: o.tokoh, q, balok }]
    if (o.tokoh === 'arok') {
      if (q === undefined || q === p || !this.aktif(q) || this.sisaAman(q)) return []
      kabar.push(...this.serangPuing(p, q, 6, 0), ...this.serangPuing(p, p, 2, 0, true))
    }
    if (o.tokoh === 'gunadharma' && !(Array.isArray(balok) && balok.length === 3 && balok.every(b => Number.isInteger(b) && b >= 0 && b < BENTUK.length))) return []
    if (o.tokoh === 'bondowoso') kabar.push({ ke: p, t: 'kena', dari: p, jenis: 'jin', n: 0, roboh: 0 })
    if (o.tokoh === 'jonggrang') for (const i of this.hidup()) if (i !== p) this.pemain[i].cakra = Math.floor(this.pemain[i].cakra * SISA_CAKRA)
    if (o.tokoh === 'gajahmada') o.kebal = KEBAL
    if (o.tokoh === 'shima') o.perisai = true
    o.cakra = 0; o.jeda = JEDA_SKILL; o.pakai++
    o.candi = Math.min(this.target, o.candi + (NAIK_SKILL[o.tokoh] ?? 0))
    if (o.candi >= this.target) kabar.push(...this.usai(p))
    // power up yang mengenai orang tampil sebagai pop-up di HP-nya
    if (o.tokoh === 'arok') this.sorot(q!)
    if (o.tokoh === 'jonggrang') for (const i of this.hidup()) if (i !== p && !this.pemain[i].kebal) this.sorot(i)
    return kabar
  }

  /** Kartu dari Balok Pusaka. Amuk Batara Kala mengenai semua lawan tanpa sasaran. */
  pakaiKartu(p: number, q = this.sasaran(p)): Kabar[] {
    const o = this.pemain[p]; if (!this.bisa(p) || !o.kartu) return []
    const kartu = o.kartu
    if (kartu === 'kala') {
      if (this.hidup().every(i => i === p || this.sisaAman(i))) return []   // semua lawan aman: kartu disimpan
      const [dasar, ragam] = this.mode === 'gelut' ? [5, 6] : [3, 3]
      const rontok = this.pemain.map((x, i) => {
        if (i === p || x.meja.gugur || x.kebal || this.sisaAman(i)) return 0
        this.tandaiDiserang(i)
        const n = Math.min(x.candi, dasar + Math.floor(this.acak() * ragam)); x.candi -= n; return n
      })
      o.kartu = null; this.beku = BEKU_KALA
      return [{ ke: 'semua', t: 'kala', dari: p, rontok, lama: BEKU_KALA }]
    }
    if (q === undefined || q === p || !this.aktif(q) || this.sisaAman(q)) return []
    o.kartu = null
    const n = kartu === 'banjir' ? 4 : 0, roboh = kartu === 'buto' ? ROBOH : 0
    this.tandaiDiserang(q); this.pemain[q].antre.push({ sisa: ABA, dari: p, jenis: kartu, n, roboh, pantulan: false })
    return [{ ke: q, t: 'awas', dari: p, jenis: kartu, n, roboh }]
  }

  /** Lepas seluruh simpanan puing (dan robohan) ke satu lawan. */
  kirim(p: number, q = this.sasaran(p)): Kabar[] {
    if (p === q || !this.bisa(p) || !this.aktif(q) || this.sisaAman(q)) return []
    const o = this.pemain[p]; if (!o.simpanan && !o.roboh) return []
    const n = o.simpanan, roboh = o.roboh; o.simpanan = o.roboh = 0
    return this.serangPuing(p, q, n, roboh)
  }
  protected serangPuing(dari: number, ke: number, n: number, roboh: number, pantulan = false): Kabar[] {
    if (n && !pantulan && ke === this.mahkota()) n += MAHKOTA   // pantulan dan puing keris ke diri sendiri tidak ditambah
    if (dari !== ke) this.tandaiDiserang(ke)
    this.pemain[ke].antre.push({ sisa: ABA, dari, jenis: 'puing', n, roboh, pantulan })
    return [{ ke, t: 'awas', dari, jenis: 'puing', n, roboh }]
  }
  /** Robohan berhenti di tingkat terakhir yang sudah selesai. */
  protected robohkan(p: number, n: number) {
    const o = this.pemain[p], dasar = Math.max(0, ...TINGKAT[this.mode].filter(t => t <= o.candi))
    o.candi = Math.max(dasar, o.candi - n)
  }
  protected sampai(q: number, a: Antre): Kabar[] {
    const o = this.pemain[q]; if (o.meja.gugur || o.kebal) return []
    if (a.jenis === 'puing' && o.perisai && !a.pantulan) { o.perisai = false; return this.aktif(a.dari) ? this.serangPuing(q, a.dari, a.n, a.roboh, true) : [] }
    if (a.roboh) this.robohkan(q, a.roboh)
    if (a.jenis !== 'puing') this.sorot(q)
    return [{ ke: q, t: 'kena', dari: a.dari, jenis: a.jenis, n: a.n, roboh: a.roboh, lama: LAMA[a.jenis as Kartu] ?? 0 }]
  }

  /** Majukan jam ronde sebanyak ms. Selama Batara Kala waktu berhenti. */
  maju(ms: number): Kabar[] {
    if (this.menang !== null) return []
    const jeda = Math.min(ms, this.beku); this.beku -= jeda; ms -= jeda
    if (ms <= 0) return []
    const kabar: Kabar[] = [], dulu = this.jam
    ms = Math.min(ms, RONDE - this.jam); this.jam += ms
    if (this.mode === 'gelut') for (const m of GENDERANG) if (dulu < m - GENDERANG_ABA && this.jam >= m - GENDERANG_ABA) kabar.push({ ke: 'semua', t: 'genderang', sisa: GENDERANG_ABA, lama: GENDERANG_LAMA })
    // semua hitungan dikurangi dulu, supaya pantulan yang baru dibuat tidak ikut berkurang
    const tiba: [number, Antre][] = []
    for (const [q, o] of this.pemain.entries()) {
      const tahan = Math.min(o.tahan, ms); o.tahan -= tahan
      for (const a of o.antre) { a.sisa -= ms - tahan; if (a.sisa <= 0) tiba.push([q, a]) }
      o.antre = o.antre.filter(a => a.sisa > 0)
    }
    for (const [q, a] of tiba) {
      if (this.pemain[q].tahan) { a.sisa = ABA; this.pemain[q].antre.push(a) }   // kartu barusan membuka pop-up: yang lain datang 2 detik setelah ditutup
      else kabar.push(...this.sampai(q, a))
    }
    for (const o of this.pemain) { o.kebal = Math.max(0, o.kebal - ms); o.jeda = Math.max(0, o.jeda - ms) }
    let diam = false
    for (const o of this.pemain) if (o.sukma) { o.sukma = Math.max(0, o.sukma - ms); diam ||= !o.sukma }   // diam saja berarti Tidak
    if (diam) kabar.push(...this.akhiri())
    if (this.jam >= RONDE && this.menang === null) kabar.push(...this.usai(this.juaraWaktu()))
    return kabar
  }
  private juaraWaktu() {
    const hidup = this.hidup(), H = hidup.length ? hidup : [...this.pemain.keys()], atas = Math.max(...H.map(i => this.pemain[i].candi))
    const L = H.filter(i => this.pemain[i].candi === atas), kosong = Math.min(...L.map(i => terisi(this.pemain[i].meja.papan)))
    const J = L.filter(i => terisi(this.pemain[i].meja.papan) === kosong)
    return J.length === 1 ? J[0] : 'seri'
  }
  /** Akhiri sekarang dengan pemenang menurut keadaan saat ini. */
  selesaikan(): Kabar[] { return this.menang === null ? this.usai(this.juaraWaktu()) : [] }
  /** Milidetik sampai kejadian berikutnya, untuk alarm ruang. */
  berikut() {
    if (this.beku) return this.beku
    const jadwal = this.mode === 'gelut' ? GENDERANG.flatMap(m => [m - GENDERANG_ABA, m, m + GENDERANG_LAMA]).filter(t => t > this.jam).map(t => t - this.jam) : []
    return Math.min(RONDE - this.jam, ...jadwal, ...this.pemain.flatMap(o => o.antre.map(a => a.sisa + o.tahan)), ...this.pemain.flatMap(o => [o.kebal, o.sukma]).filter(Boolean))
  }
}
