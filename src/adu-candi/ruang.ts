// Satu ruang Adu Candi: pemain, layar, koneksi, bot, dan jam. Aturan rondenya ada di ronde.ts.
import { pindahkan } from '../pindah.ts'
import { DurableObject } from 'cloudflare:workers'
import { NAMA_BOT } from '../ular-tangga/bot.ts'
import { Pelapor, type Potret } from '../admin/potret.ts'
import type { Env } from '../worker.ts'
import { aksiBot, jedaBot, terapkan } from './bot.ts'
import { RONDE, Ronde, type Kabar, type Laporan, type Mode, type Tokoh } from './ronde.ts'

const TOKOH: Tokoh[] = ['bondowoso', 'jonggrang', 'gajahmada', 'shima', 'arok', 'gunadharma']
const MAKS_PEMAIN = 5, MAKS_BOT = MAKS_PEMAIN - 1, HITUNG_MUNDUR = 3000, DETAK = 100, SIARAN = 1000
const PUTUS_SEBENTAR = 5000    // setelah ini bot melanjutkan papan pemain yang terputus
const DENYUT_MATI = 12_000     // HP mengirim ping tiap 3 detik; lebih lama dari ini dianggap terputus
const PILIH_HILANG = 10_000, RUANG_BASI = 3600_000, JEDA_CHAT = 5000, JUMLAH_CHAT = 10
const ARAH = ['atas', 'bawah', 'kiri', 'kanan']

type Orang = { kunci: string; nama: string; karakter: number | null; sinyal: number; masuk?: number; keluar?: boolean; bot?: boolean; paham?: boolean }
type Data = { kode: string; kunciLayar: string; status: 'lobi' | 'karakter' | 'panduan' | 'main' | 'selesai'; orang: Orang[]; mode: Mode; main: string | null; pilihSampai: number; jeda?: boolean; hasil: { menang: number | 'seri'; pemain: { candi: number; gugur: boolean }[] } | null; ketuaPindah?: string; pindahKe?: string }
type Lampiran = { jenis: 'layar' | 'hp' | 'admin'; kunci: string; sejak: number }

export class RuangCandi extends DurableObject<Env> {
  private get basi() { return Number(this.env.RUANG_BASI) || RUANG_BASI }
  /** Selama masih ada yang tersambung cukup diperiksa sejam sekali, supaya ruang yang ditinggal terbuka bisa tidur. */
  private periksaBasi() { const w = this.terakhir + this.basi; return w > Date.now() ? w : Date.now() + this.basi }
  private d: Data | null = null
  private r: Ronde | null = null   // hanya di memori: selama ronde berjalan, pewaktu di bawah menahan ruang tetap bangun
  private pewaktu: ReturnType<typeof setInterval> | null = null
  private mulaiPada = 0
  private sejak = 0
  private disiarkan = 0
  private nanti: number[] = []     // sisa waktu (jam ronde) sampai giliran bot berikutnya
  private hitungSelesai = false
  private terakhir = Date.now()
  private putus = new Map<string, number>()
  private bicara = new Map<string, number>()
  private pelapor: Pelapor

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env); this.pelapor = new Pelapor(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
    ctx.blockConcurrencyWhile(async () => {
      this.siapkanTabel()
      const isi = Object.fromEntries(ctx.storage.sql.exec<{ k: string; v: string }>('SELECT k, v FROM isi').toArray().map(r => [r.k, JSON.parse(r.v)]))
      this.d = isi.ruang ?? null; this.terakhir = isi.terakhir ?? this.terakhir
      if (this.d && !isi.terakhir) this.tandai()   // ruang lama, dibuat sebelum waktu ini dicatat
      // ronde tidak disimpan: server yang dimulai ulang di tengah ronde kembali ke lobi
      if (this.d?.status === 'main') { this.keLobi(); this.simpan() }
    })
  }
  private siapkanTabel() { this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS isi (k TEXT PRIMARY KEY, v TEXT)') }
  private simpan() { this.ctx.storage.sql.exec("INSERT INTO isi VALUES ('ruang', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", JSON.stringify(this.d)) }
  /** Disimpan saat koneksi datang dan pergi, supaya ruang yang tertidur tetap tahu sejak kapan ia ditinggalkan. */
  private tandai() { this.terakhir = Date.now(); this.ctx.storage.sql.exec("INSERT INTO isi VALUES ('terakhir', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", String(this.terakhir)) }

  // ---------- dipanggil worker ----------
  async buat(kode: string) {
    if (this.d) return null
    const kunciLayar = crypto.randomUUID(); this.d = { kode, kunciLayar, status: 'lobi', orang: [], mode: 'santai', main: null, pilihSampai: 0, hasil: null }
    this.simpan(); this.tandai(); this.pelapor.kirim(this.ringkas()); await this.jadwalkan(); return kunciLayar
  }
  async ada() { return this.d !== null }
  async potret() { return this.ringkas() }
  /** Laporan untuk halaman admin, tanpa kunci pemain dan tanpa isi kartu. */
  private ringkas(): Potret | null {
    const d = this.d; if (!d || d.pindahKe) return null   // yang sudah pindah dilaporkan oleh ruang di game tujuannya
    return { game: 'candi', kode: d.kode, status: d.status === 'karakter' || d.status === 'panduan' ? 'bersiap' : d.status, jeda: !!d.jeda, mode: d.mode, main: d.main, lama: null, juara: d.hasil ? d.hasil.menang === 'seri' ? -1 : d.hasil.menang : null, layar: this.layar().length, orang: d.orang.map((o, i) => ({ nama: o.nama, bot: !!o.bot, ada: !!o.bot || !!this.wsOrang(i) })) }
  }
  /** Disiapkan untuk pindahan dari game lain: kode dan kunci layar sama, lobi kosong. false: kode dipakai ruang orang lain. */
  async siapkan(kode: string, kunciLayar: string, ketua: string) {
    if (this.d && this.d.kunciLayar !== kunciLayar && (this.hp().length || this.layar().length)) return false
    this.berhenti(); this.d = this.r = null; this.putus.clear(); await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); this.siapkanTabel()
    await this.buat(kode); Object.assign(this.d!, { kunciLayar, ketuaPindah: ketua }); this.simpan(); return true
  }
  private async ganti(ke: unknown) {
    const d = this.d!, tujuan = await pindahkan(this.env, 'candi', ke, d.kode, d.kunciLayar, d.orang[this.ketua()]?.nama ?? '')
    if (!tujuan) return
    d.pindahKe = tujuan; this.simpan(); this.pelapor.hapus('candi', d.kode); for (const w of this.ctx.getWebSockets()) this.kirim(w, { t: 'pindah', ke: tujuan })
  }
  async fetch(req: Request) {
    if (req.headers.get('upgrade') !== 'websocket') return new Response('Perlu WebSocket', { status: 426 })
    const q = new URL(req.url).searchParams, minta = q.get('jenis'), jenis = minta === 'layar' || minta === 'admin' ? minta : 'hp', kunci = (q.get('kunci') ?? '').slice(0, 64), [klien, ws] = Object.values(new WebSocketPair())
    const balas = () => new Response(null, { status: 101, webSocket: klien })
    this.ctx.acceptWebSocket(ws, [jenis]); ws.serializeAttachment({ jenis, kunci, sejak: Date.now() } satisfies Lampiran)
    if (!this.d) { this.kirim(ws, { t: 'tutup', sebab: 'tidakAda' }); ws.close(4004, 'ruang tidak ada'); return balas() }
    if (jenis === 'admin') { this.kirim(ws, { ...this.keadaanRuang(), tuan: false }); if (this.r) this.kirim(ws, this.keadaan()); if (this.d.pindahKe) this.kirim(ws, { t: 'pindah', ke: this.d.pindahKe }); return balas() }
    if (jenis === 'hp') for (const x of this.hp()) if (x !== ws && this.L(x).kunci === kunci) { this.kirim(x, { t: 'tutup', sebab: 'pindah' }); x.close(4000, 'dibuka di tempat lain') }
    const o = jenis === 'hp' && this.d.orang.find(o => o.kunci === kunci); if (o) { this.putus.delete(kunci); if (o.keluar) { o.keluar = false; this.simpan() } }
    this.tandai(); this.kabari()
    if (this.d.pindahKe) this.kirim(ws, { t: 'pindah', ke: this.d.pindahKe })
    if (this.r) { this.kirim(ws, this.keadaan()); if (jenis === 'hp') this.kirimAku(ws, true) }
    return balas()
  }

  // ---------- koneksi ----------
  private L(ws: WebSocket) { return ws.deserializeAttachment() as Lampiran }
  private buka(jenis: string) { return this.ctx.getWebSockets(jenis).filter(w => w.readyState === WebSocket.OPEN) }
  private hp() { return this.buka('hp') }
  private layar() { return this.buka('layar') }
  /** Semua yang menampilkan permainan: layar, dan admin yang menonton. Admin tidak pernah ditunggu atau dihitung sebagai layar. */
  private tampilan() { return [...this.layar(), ...this.buka('admin')] }
  private hidup(ws: WebSocket) { return Date.now() - Math.max(this.L(ws).sejak, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0) < DENYUT_MATI }
  private wsOrang(i: number) { const k = this.d!.orang[i]?.kunci; return this.hp().find(w => this.L(w).kunci === k && this.hidup(w)) }
  private kirim(ws: WebSocket, isi: unknown) { try { ws.send(JSON.stringify(isi)) } catch { /* koneksi baru saja putus; close menyusul */ } }
  private semua(isi: unknown) { for (const w of [...this.tampilan(), ...this.hp()]) this.kirim(w, isi) }
  /** Orang yang paling awal masuk ruang dan masih tersambung. */
  private ketua() { const O = this.d!.orang, L = O.map((_, i) => i).filter(i => !O[i].bot).sort((a, b) => (O[a].masuk ?? a) - (O[b].masuk ?? b)); return L.find(i => this.wsOrang(i)) ?? L[0] ?? -1 }
  private masukBerikut() { return Math.max(-1, ...this.d!.orang.map((o, i) => o.masuk ?? i)) + 1 }
  private cukup() { const L = this.d!.orang; return L.length >= 2 && L.some(o => !o.bot) }
  /** Keadaan ruang untuk semua. Kunci pemain tidak pernah ikut terkirim. */
  private kabari() {
    const d = this.d; if (!d) return
    const isi = this.keadaanRuang()
    for (const w of this.tampilan()) this.kirim(w, { ...isi, tuan: this.L(w).jenis === 'layar' && this.L(w).kunci === d.kunciLayar })
    for (const w of this.hp()) this.kirim(w, { ...isi, aku: d.orang.findIndex(o => o.kunci === this.L(w).kunci) })
    this.pelapor.kirim(this.ringkas())
  }
  private keadaanRuang() {
    const d = this.d!
    return { t: 'ruang', kode: d.kode, status: d.status, mode: d.mode, main: d.main, ketua: this.ketua(), hasil: d.hasil, jeda: !!d.jeda, hitung: this.r && !d.jeda ? Math.max(0, this.mulaiPada - Date.now()) : 0, adaLayar: this.layar().length > 0, orang: d.orang.map((o, i) => ({ nama: o.nama, karakter: o.karakter, paham: !!o.paham, sinyal: o.sinyal, ada: !!o.bot || !!this.wsOrang(i), keluar: !!o.keluar, bot: !!o.bot })) }
  }
  /** Keadaan ronde yang boleh dilihat semua orang: isi kartu tidak ikut. */
  private keadaan() {
    const r = this.r!
    return { t: 'ronde', tinggalBot: this.tinggalBot(), main: this.d!.main, mode: r.mode, jam: r.jam, sisa: RONDE - r.jam, beku: r.beku, genderang: r.genderang, target: r.target, mahkota: r.mahkota(), pemain: r.pemain.map((o, i) => ({ aman: r.sisaAman(i), tanya: o.sukma > 0, candi: o.candi, cakra: o.cakra, simpanan: o.simpanan, roboh: o.roboh, jeda: o.jeda, papan: o.meja.papan, nyawa: o.meja.nyawa, gugur: o.meja.gugur, perisai: o.perisai, kebal: o.kebal, adaKartu: !!o.kartu, antre: o.antre.map(({ sisa, dari, jenis, n, roboh }) => ({ sisa, dari, jenis, n, roboh })) })) }
  }
  /** Semua orang sudah gugur atau keluar, jadi yang masih bermain hanya bot. */
  private tinggalBot() {
    const r = this.r!, H = [...r.pemain.keys()].filter(i => !r.pemain[i].meja.gugur)
    return H.length > 0 && H.every(i => this.d!.orang[i].bot || this.d!.orang[i].keluar) && !r.pemain.some(o => o.sukma)
  }
  /** Bagian milik satu HP. Meja hanya disertakan bila server yang mengubahnya, atau HP baru tersambung. */
  private kirimAku(ws: WebSocket, meja = false) {
    const i = this.d!.orang.findIndex(o => o.kunci === this.L(ws).kunci), o = this.r?.pemain[i]; if (!o) return
    this.kirim(ws, { t: 'aku', main: this.d!.main, kartu: o.kartu, simpanan: o.simpanan, roboh: o.roboh, cakra: o.cakra, tawar: this.r!.tawaran(i), ...(meja ? { meja: o.meja } : {}) })
  }

  // ---------- pesan masuk ----------
  async webSocketMessage(ws: WebSocket, teks: string | ArrayBuffer) {
    const d = this.d; if (!d || typeof teks !== 'string' || teks.length > 1000) return
    let m: { t?: string; [k: string]: unknown }; try { m = JSON.parse(teks) } catch { return } if (!m || typeof m !== 'object') return
    const L = this.L(ws); if (L.jenis === 'admin') return   // hanya melihat
    this.terakhir = Date.now(); const i = L.jenis === 'hp' ? d.orang.findIndex(o => o.kunci === L.kunci) : -1
    const atur = (i >= 0 && i === this.ketua()) || (L.jenis === 'layar' && L.kunci === d.kunciLayar)
    if (L.jenis === 'hp') {
      if (m.t === 'gabung') return this.gabung(ws, L.kunci, i, String(m.nama ?? ''))
      if (i < 0) return
      if (m.t === 'sinyal') { const n = Math.min(3, Math.max(0, Math.round(Number(m.n) || 0))); if (n !== d.orang[i].sinyal) { d.orang[i].sinyal = n; this.kabari() } return }
      if (m.t === 'chat') return this.chat(L.kunci, i, Number(m.i))
      if (m.t === 'karakter' && d.status === 'karakter') { const n = Number(m.n); if (!Number.isInteger(n) || n < 0 || n >= TOKOH.length || d.orang.some((o, k) => k !== i && o.karakter === n)) return this.kabari(); d.orang[i].karakter = n; return this.periksaKarakter() }
      if (m.t === 'paham' && d.status === 'panduan') { d.orang[i].paham = true; return this.periksaKarakter() }
      if (m.t === 'keluar' && d.status === 'main') { d.orang[i].keluar = true; this.simpan(); ws.close(4001, 'keluar'); return this.pergi(ws) }
      if (m.t === 'keluar' && (d.status === 'lobi' || d.status === 'karakter' || d.status === 'panduan')) { d.orang.splice(i, 1); if (!this.cukup()) d.status = 'lobi'; return this.periksaKarakter() }
      if (d.status === 'main' && this.r && m.t !== 'lanjutkan') return this.aksi(ws, i, m)   // ketua melanjutkan jeda dari HP
    }
    if (!atur) return
    if (m.t === 'game' && d.status === 'lobi') return this.ganti(m.id)
    // layar memberi tahu papan mana yang sedang dilewati arwah; diteruskan hanya ke HP pemilik papan itu
    if (m.t === 'hantu') {
      const p = m.p as number, ke = m.ke as number, angka = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 1
      if (L.jenis !== 'layar' || d.status !== 'main' || p === ke || !Number.isInteger(p) || !Number.isInteger(ke) || !this.r?.pemain[p]?.meja.gugur || (m.x !== undefined && !(angka(m.x) && angka(m.y)))) return
      const w = this.wsOrang(ke); if (w) this.kirim(w, { t: 'hantu', p, x: m.x, y: m.y })
      return
    }
    if (m.t === 'atur' && d.status === 'lobi') { if (m.mode === 'santai' || m.mode === 'gelut') d.mode = m.mode; this.simpan(); return this.kabari() }
    if (m.t === 'tambahBot' && d.status === 'lobi' && d.orang.length < MAKS_PEMAIN && d.orang.filter(o => o.bot).length < MAKS_BOT) {
      const nama = NAMA_BOT.find(n => !d.orang.some(o => o.nama.toLowerCase() === n.toLowerCase())); if (nama) d.orang.push({ kunci: crypto.randomUUID(), nama, karakter: null, sinyal: 3, bot: true, masuk: this.masukBerikut() })
      this.simpan(); return this.kabari()
    }
    if (m.t === 'hapusBot' && d.status === 'lobi') { d.orang = d.orang.filter(o => !o.bot || o.nama !== m.nama); this.simpan(); return this.kabari() }
    if (m.t === 'mulai' && d.status === 'lobi') {
      d.orang = d.orang.filter((o, k) => o.bot || this.wsOrang(k)); if (!this.cukup()) { this.simpan(); return this.kabari() }
      d.status = 'karakter'; for (const o of d.orang) o.karakter = null; this.simpan(); return this.kabari()
    }
    if ((m.t === 'lobi' && (d.status === 'karakter' || d.status === 'panduan' || d.status === 'selesai')) || (m.t === 'akhiri' && d.status === 'main')) { this.keLobi(); this.simpan(); this.kabari(); return this.jadwalkan() }
    if (m.t === 'jeda' && d.status === 'main' && this.r && !d.jeda) { this.detak(); if (d.main && this.r.menang === null) { d.jeda = true; this.simpan(); this.kabari() } return }
    if (m.t === 'lanjutkan' && d.status === 'main' && this.r && d.jeda) return this.lanjutkan()
    if (m.t === 'pemenang' && d.status === 'main' && this.r && !d.jeda) { this.detak(); if (this.r.menang === null && this.tinggalBot()) this.sebar(this.r.selesaikan()); return }
    if (m.t === 'lagi' && d.status === 'selesai') { d.orang = d.orang.filter(o => !o.keluar); if (!this.cukup()) { this.keLobi(); this.simpan(); this.kabari(); return this.jadwalkan() } return this.mulaiMain() }
  }
  async webSocketClose(ws: WebSocket) { await this.pergi(ws) }
  async webSocketError(ws: WebSocket) { await this.pergi(ws) }
  private async pergi(ws: WebSocket) {
    try { ws.close() } catch { /* sudah tertutup */ }
    if (!this.d) return; const L = this.L(ws); if (L.jenis === 'admin') return
    this.tandai()
    if (L.jenis === 'hp' && !this.hp().some(w => w !== ws && this.L(w).kunci === L.kunci)) this.putus.set(L.kunci, Date.now())
    this.kabari(); if (this.d.status === 'karakter' || this.d.status === 'panduan') await this.periksaKarakter()
  }

  private async gabung(ws: WebSocket, kunci: string, i: number, nama: string) {
    const d = this.d!; nama = nama.replace(/\s+/g, ' ').trim().slice(0, 12); const tolak = (sebab: string) => this.kirim(ws, { t: 'tolak', sebab })
    if (!nama) return tolak('Isi namamu dulu.')
    if (i < 0) {
      if (kunci.length < 16) return tolak('Muat ulang halaman ini, lalu coba lagi.')
      if (d.status !== 'lobi') return tolak('Permainan sudah dimulai. Tunggu sampai selesai.')
      if (d.orang.length >= MAKS_PEMAIN) d.orang = d.orang.filter((o, k) => o.bot || this.wsOrang(k))
      if (d.orang.length >= MAKS_PEMAIN) { const k = d.orang.findLastIndex(o => o.bot); if (k >= 0) d.orang.splice(k, 1) }   // orang menggantikan bot
      if (d.orang.length >= MAKS_PEMAIN) return tolak('Ruang sudah penuh, paling banyak 5 pemain.')
    }
    if (d.orang.some((o, k) => k !== i && o.nama.toLowerCase() === nama.toLowerCase())) return tolak('Nama itu sudah dipakai. Pilih nama lain.')
    if (i < 0) d.orang.push({ kunci, nama, karakter: null, sinyal: 3, masuk: nama === d.ketuaPindah ? -1 : this.masukBerikut() }); else if (d.status === 'lobi') d.orang[i].nama = nama
    this.simpan(); this.kabari()
  }
  private chat(kunci: string, i: number, n: number) {
    const kini = Date.now(); if (!Number.isInteger(n) || n < 0 || n >= JUMLAH_CHAT || kini - (this.bicara.get(kunci) ?? 0) < JEDA_CHAT) return
    this.bicara.set(kunci, kini); this.semua({ t: 'chat', dari: i, i: n })
  }
  /** Mulai setelah semua memilih. Pemain yang terputus dipilihkan setelah 10 detik supaya yang lain tidak menunggu. */
  private async periksaKarakter(): Promise<void> {
    const d = this.d!; if (d.status === 'karakter') {
      const belum = d.orang.filter(o => o.karakter === null && !o.bot), bot = d.orang.filter(o => o.bot)
      const pilihkan = (L: Orang[]) => { for (const o of L) { const sisa = [...TOKOH.keys()].filter(k => !d.orang.some(x => x.karakter === k)); o.karakter = sisa[Math.floor(Math.random() * sisa.length)] } }
      if (!belum.length) { pilihkan(bot.filter(o => o.karakter === null)); return this.bukaPanduan() }
      const hilang = belum.every(o => !this.wsOrang(d.orang.indexOf(o))); d.pilihSampai = hilang ? d.pilihSampai || Date.now() + PILIH_HILANG : 0
      if (hilang && Date.now() >= d.pilihSampai) { pilihkan([...belum, ...bot]); return this.bukaPanduan() }
    } else if (d.status === 'panduan') {
      // hitung mundur menunggu semua menekan Paham; yang terputus ditunggu sebentar saja
      const belum = d.orang.filter(o => !o.paham && !o.bot)
      if (!belum.length) return this.mulaiMain()
      const hilang = belum.every(o => !this.wsOrang(d.orang.indexOf(o))); d.pilihSampai = hilang ? d.pilihSampai || Date.now() + PILIH_HILANG : 0
      if (hilang && Date.now() >= d.pilihSampai) return this.mulaiMain()
    }
    this.simpan(); this.kabari(); await this.jadwalkan()
  }
  private async bukaPanduan(): Promise<void> {
    const d = this.d!; d.status = 'panduan'; d.pilihSampai = 0; for (const o of d.orang) o.paham = !!o.bot
    return this.periksaKarakter()
  }
  private keLobi() {
    const d = this.d!; this.berhenti(); this.r = null
    d.status = 'lobi'; d.main = d.hasil = null; d.jeda = false; d.pilihSampai = 0; d.orang = d.orang.filter(o => !o.keluar)
  }

  // ---------- ronde ----------
  /** Lanjut setelah jeda: hitungan mundur lagi, jam ronde baru berjalan sesudahnya. */
  private lanjutkan() {
    this.d!.jeda = false; this.mulaiPada = this.sejak = Date.now() + HITUNG_MUNDUR; this.hitungSelesai = false
    this.simpan(); this.kabari(); this.semua(this.keadaan()); for (const w of this.hp()) this.kirimAku(w, true)
  }
  private async mulaiMain() {
    const d = this.d!; this.berhenti()
    d.status = 'main'; d.jeda = false; d.hasil = null; d.pilihSampai = 0; d.main = crypto.randomUUID()
    this.r = new Ronde({ mode: d.mode, tokoh: d.orang.map(o => TOKOH[o.karakter!]), biji: crypto.getRandomValues(new Uint32Array(1))[0] })
    this.r.bisaDitahan = i => !this.diwakili(i, Date.now())
    this.mulaiPada = Date.now() + HITUNG_MUNDUR; this.sejak = this.mulaiPada; this.hitungSelesai = false; this.disiarkan = 0
    this.nanti = d.orang.map(o => o.bot ? jedaBot(Math.random, false, d.mode === 'santai') : 0)
    this.pewaktu = setInterval(() => this.detak(), DETAK)
    this.simpan(); this.kabari(); this.semua(this.keadaan()); for (const w of this.hp()) this.kirimAku(w, true)
    await this.jadwalkan()
  }
  private berhenti() { if (this.pewaktu) clearInterval(this.pewaktu); this.pewaktu = null }
  /** Bot, pemain yang keluar, dan pemain yang terputus lebih dari 5 detik dimainkan server. */
  private diwakili(i: number, kini: number) { const o = this.d!.orang[i]; return !!o.bot || !!o.keluar || (!this.wsOrang(i) && kini - (this.putus.get(o.kunci) ?? 0) >= PUTUS_SEBENTAR) }
  /** Majukan jam ronde sampai sekarang, lalu jalankan giliran bot. */
  private detak() {
    const r = this.r; if (!r || this.d?.status !== 'main' || this.d.jeda) return
    const kini = Date.now(); if (kini < this.mulaiPada) return
    if (!this.hitungSelesai) { this.hitungSelesai = true; this.kabari() }
    const ms = kini - this.sejak; this.sejak = kini
    const beku = r.beku, kabar = r.maju(ms), jalan = ms - Math.min(ms, beku), berubah = new Set<number>()
    for (const i of r.pemain.keys()) {
      if (r.pemain[i].sukma && this.d.orang[i].bot) { kabar.push(...r.tukar(i, true)); berubah.add(i) }   // bot selalu menukar
      if (!this.diwakili(i, kini)) { this.nanti[i] = 0; continue }
      this.nanti[i] -= jalan; if (this.nanti[i] > 0 || r.beku) continue
      const meja = r.pemain[i].meja; kabar.push(...aksiBot(r, i, Math.random)); this.nanti[i] = jedaBot(Math.random, r.genderang, r.mode === 'santai')
      if (r.pemain[i].meja !== meja) berubah.add(i)
    }
    if (kabar.length || berubah.size || kini - this.disiarkan >= SIARAN) this.sebar(kabar, berubah)
  }
  /** Siarkan kabar dan keadaan. Kabar yang mengubah meja diterapkan server bila pemiliknya tidak tersambung. */
  private sebar(kabar: Kabar[], berubah = new Set<number>()) {
    const r = this.r!, d = this.d!
    for (let n = 0; n < kabar.length; n++) {
      const k = kabar[n], p = k.t === 'kena' ? k.ke as number : k.t === 'skill' ? k.dari as number : -1
      if (p < 0 || this.wsOrang(p)) continue
      const meja = r.pemain[p].meja, h = terapkan(r, p, k, Math.random); kabar.push(...h.kabar); this.nanti[p] += h.tunda
      if (r.pemain[p].meja !== meja) berubah.add(p)
    }
    for (const k of kabar) this.semua(k)
    this.disiarkan = Date.now(); this.semua(this.keadaan())
    for (const w of this.hp()) this.kirimAku(w, berubah.has(d.orang.findIndex(o => o.kunci === this.L(w).kunci)))
    if (r.menang !== null) this.selesai()
  }
  private selesai() {
    const d = this.d!, r = this.r!; this.berhenti()
    d.status = 'selesai'; d.hasil = { menang: r.menang!, pemain: r.pemain.map(o => ({ candi: o.candi, gugur: o.meja.gugur })) }
    this.simpan(); this.kabari()
  }
  private aksi(ws: WebSocket, i: number, m: { t?: string; [k: string]: unknown }) {
    this.detak(); const r = this.r!; if (this.d!.status !== 'main') return
    if (m.t === 'usaiSorot') return r.usaiSorot(i)
    if (this.d!.jeda) { if (m.t === 'lapor') this.kirimAku(ws, true); return }   // laporan yang berpapasan dengan jeda dibatalkan, mejanya dikirim ulang
    if (m.t === 'arwah') { if (r.pemain[i].meja.gugur && ARAH.includes(m.arah as string)) for (const w of this.tampilan()) this.kirim(w, { t: 'arwah', p: i, arah: m.arah }); return }
    if (Date.now() < this.mulaiPada) return
    const ke = Number.isInteger(m.ke) ? m.ke as number : undefined
    if (m.t === 'lapor') return this.sebar(r.lapor(i, m.l as Laporan))
    if (m.t === 'tukar') return this.sebar(r.tukar(i, m.ya === true), new Set([i]))
    if (m.t === 'kirim') return this.sebar(r.kirim(i, ke))
    if (m.t === 'skill') return this.sebar(r.skill(i, ke, Array.isArray(m.balok) ? m.balok as number[] : undefined))
    if (m.t === 'kartu') { this.sebar(r.pakaiKartu(i, ke)); return this.kirimAku(ws) }
  }

  // ---------- alarm: hanya untuk ruang basi dan menunggu pilihan karakter ----------
  private async jadwalkan() {
    const d = this.d; if (!d) return
    const W = [this.periksaBasi()]
    if ((d.status === 'karakter' || d.status === 'panduan') && d.pilihSampai) W.push(d.pilihSampai)
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 20, Math.min(...W)))
  }
  async alarm() {
    const d = this.d; if (!d) return
    if (Date.now() - this.terakhir >= this.basi && !this.hp().length && !this.layar().length) {
      for (const w of this.buka('admin')) { this.kirim(w, { t: 'tutup', sebab: 'tidakAda' }); w.close(4004, 'ruang tidak ada') }
      this.pelapor.hapus('candi', d.kode); this.berhenti(); this.d = this.r = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); this.siapkanTabel(); return
    }
    if (d.status === 'karakter' || d.status === 'panduan') return this.periksaKarakter()
    await this.jadwalkan()
  }
}
