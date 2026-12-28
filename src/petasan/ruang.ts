import { pindahkan } from '../pindah.ts'
import { DurableObject } from 'cloudflare:workers'
// @ts-expect-error berkas peramban tanpa tipe
import { syaratMulai } from '../../publik/perang-petasan/syarat.js'
// @ts-expect-error berkas peramban tanpa tipe
import { pengacak } from '../../publik/perang-petasan/acak.js'
// @ts-expect-error berkas peramban tanpa tipe
import { bersihkan, DETAK } from '../../publik/perang-petasan/aturan.js'
// @ts-expect-error berkas peramban tanpa tipe
import { pikir } from '../../publik/perang-petasan/bot.js'
// @ts-expect-error berkas peramban tanpa tipe
import { buatRonde, jalankanRobot, langkahDunia, potretRonde, RONDE } from '../../publik/perang-petasan/ronde.js'
import { Pelapor, type Potret } from '../admin/potret.ts'
import type { Env } from '../worker.ts'

const MAKS = 5, NAMA_MAKS = 12, PESAN_MAKS = 200
const BASI = 1000           // tanpa masukan baru selama ini, robot dianggap diam (HP terkunci atau pindah aplikasi)
const DT_MAKS = 0.25        // server yang tersendat tidak boleh membuat robot melompat
const JEDA_MAKS = 600_000   // jeda terlama sebelum ronde dilanjutkan sendiri (ms)
const DENYUT_MATI = 12_000  // HP mengirim ping tiap 3 detik; lebih lama dari ini dianggap terputus
const AMBIL_ALIH = 5000     // HP yang tidak terdengar selama ini di tengah ronde, robotnya dipegang bot
const RUANG_BASI = 3600_000   // ruang dihapus selama ini sesudah koneksi terakhir putus
const ROBOT = ['paket', 'horeg', 'pelari', 'streamer', 'pendaki', 'mancing']
const ARENA = ['gudang', 'horeg', 'cfd', 'jajanan']

type Fase = 'lobi' | 'hitung' | 'main' | 'hasil'
type Orang = { kunci: string; nama: string; robot: string | null; bot: boolean; siap: boolean; keluar?: boolean }
type Data = { kode: string; kunciLayar: string; fase: Fase; orang: Orang[]; arena?: string; main?: string; ketuaPindah?: string; pindahKe?: string }   // main: tanda ronde yang sedang atau baru saja berlangsung
type Lampiran = { jenis: 'layar' | 'hp' | 'admin'; kunci: string; sejak: number }
type Masukan = { x: number; z: number; petasan?: { arah: number[] | null }; skill?: boolean; pisang?: boolean }
type Kursi = { m: Masukan; aksi: Partial<Masukan>; no: number; lama: number; terima: number; dengar: number; waktu: number; ingatan: object }
type Pesan = { t?: unknown; [k: string]: unknown }

const diam = () => ({ x: 0, z: 0 })
const kursiBaru = (): Kursi => ({ m: diam(), aksi: {}, no: 0, lama: 0, terima: 0, dengar: Date.now(), waktu: Date.now(), ingatan: {} })
const tulis = (isi: unknown) => JSON.stringify(isi, (_, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v))
/** Arah lempar yang bentuknya benar: kosong, atau dua angka -1, 0, 1. */
const arahSah = (a: unknown): a is number[] | null | undefined => a == null || (Array.isArray(a) && a.length === 2 && a.every(v => v === -1 || v === 0 || v === 1))

export class RuangPetasan extends DurableObject<Env> {
  private get basi() { return Number(this.env.RUANG_BASI) || RUANG_BASI }
  /** Selama masih ada yang tersambung cukup diperiksa sejam sekali, supaya ruang yang ditinggal terbuka bisa tidur. */
  private periksaBasi() { const w = this.terakhir + this.basi; return w > Date.now() ? w : Date.now() + this.basi }
  private d: Data | null = null
  private K: Kursi[] = []          // sejajar dengan d.orang, hanya di memori
  private S: any = null            // ronde yang sedang berjalan atau baru selesai, hanya di memori
  private kejadian: unknown[] = [] // terkumpul sampai siaran berikutnya
  private jam: ReturnType<typeof setInterval> | null = null
  private hitungSampai = 0
  private jedaSejak = 0            // 0: tidak sedang dijeda
  private dunia = 0                // saat terakhir dunia dimajukan
  private adaTerakhir = ''
  private terakhir = Date.now()
  private pelapor: Pelapor

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env); this.pelapor = new Pelapor(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))   // dijawab tanpa membangunkan ruang
    ctx.blockConcurrencyWhile(async () => {
      this.d = (await ctx.storage.get<Data>('ruang')) ?? null
      if (!this.d) return
      const terakhir = await ctx.storage.get<number>('terakhir'); if (terakhir) this.terakhir = terakhir; else this.tandai()   // tanpa catatan: ruang lama, dibuat sebelum waktu ini dicatat
      if (await ctx.storage.getAlarm() === null) await ctx.storage.setAlarm(Date.now() + this.basi)   // ruang lama yang dibuat sebelum ada alarm
      // ronde hanya di memori: server yang dimulai ulang di tengah ronde kembali ke lobi
      if (this.d.fase !== 'lobi') { this.d.orang = this.d.orang.filter(o => !o.keluar); this.d.fase = 'lobi'; delete this.d.main; await this.simpan() }
      this.K = this.d.orang.map(kursiBaru)
    })
  }
  private simpan() { return this.ctx.storage.put('ruang', this.d) }
  /** Disimpan saat koneksi datang dan pergi, supaya ruang yang tertidur tetap tahu sejak kapan ia ditinggalkan. */
  private tandai() { this.terakhir = Date.now(); void this.ctx.storage.put('terakhir', this.terakhir) }

  // ---------- dipanggil worker ----------
  async buat(kode: string) {
    if (this.d) return null
    this.d = { kode, kunciLayar: crypto.randomUUID(), fase: 'lobi', orang: [] }; await this.simpan(); this.tandai(); this.pelapor.kirim(this.ringkas()); await this.ctx.storage.setAlarm(Date.now() + this.basi); return this.d.kunciLayar
  }
  async ada() { return this.d !== null }
  async potret() { return this.ringkas() }
  /** Laporan untuk halaman admin, tanpa kunci pemain. */
  private ringkas(): Potret | null {
    const d = this.d; if (!d || d.pindahKe) return null   // yang sudah pindah dilaporkan oleh ruang di game tujuannya
    const satu: number[] = d.fase === 'hasil' ? (this.S?.selesai?.urutan ?? []).filter((u: { peringkat: number }) => u.peringkat === 1).map((u: { i: number }) => u.i) : []
    return { game: 'petasan', kode: d.kode, status: d.fase === 'hitung' ? 'bersiap' : d.fase === 'hasil' ? 'selesai' : d.fase, jeda: !!this.jedaSejak, mode: d.arena ?? 'gudang', main: d.main ?? null, lama: null, juara: satu.length > 1 ? -1 : satu[0] ?? null, layar: this.buka('layar').length, orang: this.orang().map(({ nama, bot, ada }) => ({ nama, bot, ada })) }
  }
  async alarm() {
    const d = this.d; if (!d) return
    if (Date.now() - this.terakhir < this.basi || this.buka('hp').length || this.buka('layar').length) return this.ctx.storage.setAlarm(this.periksaBasi())
    for (const w of this.buka('admin')) { this.kirim(w, { t: 'tutup', sebab: 'tidakAda' }); w.close(4004, 'ruang tidak ada') }
    if (this.jam) { clearInterval(this.jam); this.jam = null }
    this.pelapor.hapus('petasan', d.kode); this.d = this.S = null; this.K = []; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll()
  }
  /** Disiapkan untuk pindahan dari game lain: kode dan kunci layar sama, lobi kosong. false: kode dipakai ruang orang lain. */
  async siapkan(kode: string, kunciLayar: string, ketua: string) {
    if (this.d && this.d.kunciLayar !== kunciLayar && (this.buka('hp').length || this.buka('layar').length)) return false
    if (this.jam) clearInterval(this.jam)
    this.jam = null; this.S = null; this.K = []; this.kejadian = []; this.jedaSejak = 0; this.adaTerakhir = ''
    this.d = { kode, kunciLayar, fase: 'lobi', orang: [], ketuaPindah: ketua }; await this.simpan(); this.tandai(); this.pelapor.kirim(this.ringkas()); await this.ctx.storage.setAlarm(Date.now() + this.basi); return true
  }
  async fetch(req: Request) {
    if (req.headers.get('upgrade') !== 'websocket') return new Response('Perlu WebSocket', { status: 426 })
    const q = new URL(req.url).searchParams, minta = q.get('jenis'), jenis = minta === 'layar' || minta === 'admin' ? minta : 'hp', kunci = (q.get('kunci') ?? '').slice(0, 64), [klien, ws] = Object.values(new WebSocketPair())
    const jawab = () => new Response(null, { status: 101, webSocket: klien })
    this.ctx.acceptWebSocket(ws, [jenis]); ws.serializeAttachment({ jenis, kunci, sejak: Date.now() } satisfies Lampiran)
    if (!this.d) { this.kirim(ws, { t: 'tutup', sebab: 'tidakAda' }); ws.close(4004, 'ruang tidak ada'); return jawab() }
    if (jenis === 'admin') { this.kirim(ws, this.keadaanRuang()); if (this.S) this.kirim(ws, this.keadaan([])); if (this.d.pindahKe) this.kirim(ws, { t: 'pindah', ke: this.d.pindahKe }); return jawab() }
    this.tandai()
    if (jenis === 'hp') {
      // satu pemain satu koneksi: yang terbaru dipakai, dan nomor urut masukannya mulai dari nol lagi
      for (const x of this.buka('hp')) if (x !== ws && this.L(x).kunci === kunci) { this.kirim(x, { t: 'tutup', sebab: 'pindah' }); x.close(4000, 'dibuka di tempat lain') }
      const i = this.kursi(kunci); if (i >= 0) Object.assign(this.K[i], { m: diam(), aksi: {}, no: 0, lama: 0, dengar: Date.now() })
      this.jalankan()
    }
    this.kabari(); if (this.S) this.kirim(ws, this.keadaan([])); if (this.d.pindahKe) this.kirim(ws, { t: 'pindah', ke: this.d.pindahKe }); return jawab()
  }

  // ---------- koneksi ----------
  private L(ws: WebSocket) { return ws.deserializeAttachment() as Lampiran }
  private buka(jenis: string) { return this.ctx.getWebSockets(jenis).filter(w => w.readyState === WebSocket.OPEN) }
  private terdengar(ws: WebSocket) { return Math.max(this.L(ws).sejak, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0) }
  /** Semua yang menampilkan permainan: layar, dan admin yang menonton. Admin tidak pernah ditunggu atau dihitung sebagai layar. */
  private tampilan() { return [...this.buka('layar'), ...this.buka('admin')] }
  private hidup(ws: WebSocket) { return Date.now() - this.terdengar(ws) < DENYUT_MATI }
  private kirim(ws: WebSocket, isi: unknown) { this.kirimTeks(ws, tulis(isi)) }
  private kirimTeks(ws: WebSocket, teks: string) { try { ws.send(teks) } catch { /* koneksi baru saja putus; close menyusul */ } }
  private tolak(ws: WebSocket, sebab: string) { this.kirim(ws, { t: 'tolak', sebab }) }
  private kursi(kunci: string) { return this.d!.orang.findIndex(o => !o.bot && o.kunci === kunci) }

  private orang() {
    const H = this.buka('hp').filter(w => this.hidup(w)).map(w => this.L(w).kunci)
    return this.d!.orang.map(o => ({ nama: o.nama, robot: o.robot, ada: o.bot || (!o.keluar && H.includes(o.kunci)), bot: o.bot, siap: o.siap }))
  }
  /** Ketua ruang: pemain (bukan bot) pertama yang masih tersambung. -1 bila tidak ada. */
  private ketua(orang = this.orang()) { return orang.findIndex(o => !o.bot && o.ada) }
  private kabari() {
    const d = this.d; if (!d) return
    const isi = this.keadaanRuang()
    this.adaTerakhir = JSON.stringify(isi.orang)
    for (const w of this.tampilan()) this.kirim(w, isi)
    for (const w of this.buka('hp')) this.kirim(w, { ...isi, aku: this.kursi(this.L(w).kunci) })
    this.pelapor.kirim(this.ringkas())
  }
  private keadaanRuang() { const d = this.d!, orang = this.orang(); return { t: 'ruang', kode: d.kode, fase: d.fase, arena: d.arena ?? 'gudang', ketua: this.ketua(orang), orang } }

  // ---------- ronde ----------
  private keadaan(kejadian: unknown[]) {
    return { t: 'keadaan', w: Date.now() / 1000, jeda: !!this.jedaSejak, hitung: this.d!.fase === 'hitung' ? Math.max(0, (this.hitungSampai - (this.jedaSejak || Date.now())) / 1000) : 0, S: potretRonde(this.S), no: this.K.map(k => [k.no, k.lama]), kejadian }
  }
  private siarkan() {
    const teks = tulis(this.keadaan(this.kejadian)); this.kejadian = []
    for (const w of [...this.tampilan(), ...this.buka('hp')]) this.kirimTeks(w, teks)
  }
  /** Kursi yang digerakkan bot: bot sungguhan, yang sudah keluar, atau HP yang tidak terdengar lebih dari 5 detik. */
  private olehBot(i: number, kini: number) {
    const o = this.d!.orang[i], k = this.K[i]
    if (o.bot || o.keluar) return true
    for (const w of this.buka('hp')) if (this.L(w).kunci === o.kunci) k.dengar = Math.max(k.dengar, this.terdengar(w))
    return kini - k.dengar > AMBIL_ALIH
  }
  /** Jalankan satu robot sampai saat ini dengan masukan yang sedang berlaku. `lama` dipakai HP untuk mencocokkan prediksinya. */
  private majukan(i: number, kini: number) {
    const k = this.K[i], dt = Math.min(DT_MAKS, (kini - k.waktu) / 1000); if (dt <= 0) return
    jalankanRobot(this.S, i, k.m, dt, this.kejadian); k.lama += dt; k.waktu = kini
  }
  private majuDunia(kini: number) {
    const S = this.S, aksi = S.R.map((_: unknown, i: number) => {
      const k = this.K[i]
      if (this.olehBot(i, kini)) { const h = pikir(potretRonde(S), i, k.ingatan); k.m = h; k.aksi = {}; return h }
      if (kini - k.terima > BASI) k.m = diam()
      const a = k.aksi; k.aksi = {}; return a
    })
    S.R.forEach((_: unknown, i: number) => this.majukan(i, kini))
    this.kejadian.push(...langkahDunia(S, aksi, Math.min(DT_MAKS, (kini - this.dunia) / 1000)))
    this.dunia = kini
  }

  // ---------- jam ----------
  /** Berdetak selama hitung dan main, dan selama ada HP tersambung supaya kehadirannya ikut terpantau. */
  private jalankan() {
    if (!this.jam) this.jam = setInterval(() => this.detak(), 1000 / DETAK)
  }
  /** Jeda menahan hitung mundur dan dunia; dilanjutkan tanpa membawa masukan yang tertahan. */
  private aturJeda(nyala: boolean) {
    if (nyala === !!this.jedaSejak) return
    const kini = Date.now()
    if (nyala) this.jedaSejak = kini
    else {
      this.hitungSampai += kini - this.jedaSejak; this.jedaSejak = 0; this.dunia = kini
      for (const k of this.K) Object.assign(k, { m: diam(), aksi: {}, waktu: kini })
    }
    this.siarkan()
  }
  private detak() {
    const d = this.d!, kini = Date.now()
    // tidak ada yang menonton, atau lupa dilanjutkan: ronde jalan lagi supaya selesai dan ruang bisa tidur
    if (this.jedaSejak && (kini - this.jedaSejak > JEDA_MAKS || (!this.buka('hp').length && !this.buka('layar').length))) this.aturJeda(false)
    if (d.fase === 'hitung' && !this.jedaSejak && kini >= this.hitungSampai) {
      d.fase = 'main'; this.dunia = kini; for (const k of this.K) k.waktu = kini
      void this.simpan(); this.kabari()
    }
    if (d.fase === 'main' && !this.jedaSejak) this.majuDunia(kini)
    if (JSON.stringify(this.orang()) !== this.adaTerakhir) this.kabari()
    if (d.fase === 'main' && this.S.selesai) {
      d.fase = 'hasil'; void this.simpan(); this.kabari(); this.siarkan()
    } else if (d.fase === 'hitung' || d.fase === 'main') this.siarkan()
    else if (!this.buka('hp').length) { clearInterval(this.jam!); this.jam = null }
  }

  // ---------- pesan ----------
  async webSocketMessage(ws: WebSocket, teks: string | ArrayBuffer) {
    const d = this.d; if (!d || typeof teks !== 'string' || teks.length > PESAN_MAKS) return
    let m: Pesan; try { m = JSON.parse(teks) } catch { return } if (!m || typeof m !== 'object') return
    const L = this.L(ws); if (L.jenis === 'admin') return   // hanya melihat
    if (L.jenis === 'layar') { if (L.kunci === d.kunciLayar) await this.dariLayar(ws, m) }
    else if (L.kunci) await this.dariHp(ws, L.kunci, m)
  }

  private async dariLayar(ws: WebSocket, m: Pesan) {
    const d = this.d!
    if (m.t === 'jeda' && (d.fase === 'hitung' || d.fase === 'main')) return this.aturJeda(m.nyala === true)
    // layar yang tertinggal (ruang sempat tidur, lalu kembali ke lobi) disamakan lagi
    if (!await this.perintah(ws, m)) this.kabari()
  }
  /** Perintah ruang dari TV atau HP ketua: bot, arena, mulai, lagi. false: tidak dijalankan. */
  private async perintah(ws: WebSocket, m: Pesan) {
    const d = this.d!
    if (m.t === 'bot' && d.fase === 'lobi') {
      if (m.tambah === true && d.orang.length < MAKS) {
        let n = 1; while (d.orang.some(o => o.nama === `Bot ${n}`)) n++
        d.orang.push({ kunci: '', nama: `Bot ${n}`, robot: this.robotBebas(), bot: true, siap: true }); this.K.push(kursiBaru())
      } else if (typeof m.hapus === 'number' && d.orang[m.hapus]?.bot) { d.orang.splice(m.hapus, 1); this.K.splice(m.hapus, 1) }
      else return false
    } else if (m.t === 'game' && d.fase === 'lobi') {
      const tujuan = await pindahkan(this.env, 'petasan', m.id, d.kode, d.kunciLayar, d.orang[this.ketua()]?.nama ?? '')
      if (!tujuan) return false
      d.pindahKe = tujuan; await this.simpan(); this.pelapor.hapus('petasan', d.kode); for (const w of this.ctx.getWebSockets()) this.kirim(w, { t: 'pindah', ke: tujuan }); return true
    } else if (m.t === 'arena' && d.fase === 'lobi' && ARENA.includes(m.id as string)) {
      d.arena = m.id as string
    } else if (m.t === 'mulai' && d.fase === 'lobi') {
      const orang = this.orang(), { boleh, teks } = syaratMulai(orang), ikut = d.orang.map((_, i) => i).filter(i => orang[i].ada)
      if (!boleh) { this.tolak(ws, `${teks}.`); return false }
      this.K = ikut.map(i => this.K[i]); d.orang = ikut.map(i => d.orang[i])
      for (const o of d.orang) o.robot ??= this.robotBebas()
      this.S = buatRonde({ arena: d.arena ?? 'gudang', robot: d.orang.map(o => o.robot), biji: crypto.getRandomValues(new Uint32Array(1))[0], durasi: Number(this.env.PETASAN_DURASI) || RONDE.durasi })
      for (const k of this.K) Object.assign(k, { m: diam(), aksi: {}, ingatan: { acak: pengacak(crypto.getRandomValues(new Uint32Array(1))[0]) }, lama: 0, dengar: Date.now() })
      this.kejadian = []; this.jedaSejak = 0; this.hitungSampai = Date.now() + RONDE.hitung * 1000; d.fase = 'hitung'; d.main = crypto.randomUUID()
      for (const o of d.orang) o.siap = o.bot   // siap untuk ronde berikutnya dikumpulkan lagi
      this.jalankan()
    } else if (m.t === 'lagi' && d.fase === 'hasil') {
      const sisa = d.orang.map((_, i) => i).filter(i => !d.orang[i].keluar)
      this.K = sisa.map(i => this.K[i]); d.orang = sisa.map(i => d.orang[i])
      this.S = null; d.fase = 'lobi'; delete d.main
    } else return false
    await this.simpan(); this.kabari(); return true
  }
  private robotBebas() { return ROBOT.find(r => !this.d!.orang.some(o => o.robot === r))! }

  private async dariHp(ws: WebSocket, kunci: string, m: Pesan) {
    const d = this.d!, santai = d.fase === 'lobi' || d.fase === 'hasil'
    let i = this.kursi(kunci)
    const k = this.K[i]; if (k) k.dengar = Date.now()
    this.jalankan()
    if (m.t === 'gabung') {
      if (i >= 0) d.orang[i].keluar = false
      else {
        const nama = String(m.nama ?? '').trim().slice(0, NAMA_MAKS)
        if (!santai) return this.tolak(ws, 'Ronde sedang berjalan. Tunggu sampai selesai.')
        if (!nama) return this.tolak(ws, 'Isi namamu dulu.')
        if (d.orang.length >= MAKS) return this.tolak(ws, 'Ruang sudah penuh.')
        const orang = { kunci, nama, robot: null, bot: false, siap: false }
        // ketua dari game sebelumnya didudukkan paling depan, jadi tetap ketua walau bergabung belakangan
        if (nama === d.ketuaPindah) { d.orang.unshift(orang); this.K.unshift(kursiBaru()); delete d.ketuaPindah } else { d.orang.push(orang); this.K.push(kursiBaru()) }
      }
      await this.simpan(); this.kabari(); if (this.S) this.kirim(ws, this.keadaan([]))
      return
    }
    if (i < 0) return
    const o = d.orang[i]
    if (m.t === 'gerak' && !santai) {
      const no = m.no; if (typeof no !== 'number' || !Number.isInteger(no) || no <= k.no) return
      const kini = Date.now(); if (d.fase === 'main' && !this.jedaSejak) this.majukan(i, kini)
      Object.assign(k, { m: bersihkan(m), no, lama: 0, terima: kini })
    } else if (m.t === 'jeda' && (d.fase === 'hitung' || d.fase === 'main')) this.aturJeda(m.nyala === true)
    else if (this.jedaSejak && (m.t === 'petasan' || m.t === 'skill' || m.t === 'pisang')) return
    else if (m.t === 'petasan' && d.fase === 'main' && arahSah(m.arah)) k.aksi.petasan = { arah: m.arah ?? null }
    else if (m.t === 'skill' && d.fase === 'main') k.aksi.skill = true
    else if (m.t === 'pisang' && d.fase === 'main') k.aksi.pisang = true
    else if (m.t === 'pilih' && santai && ROBOT.includes(m.robot as string)) {
      if (d.orang.some(x => x !== o && x.robot === m.robot)) return this.tolak(ws, 'Robot itu sudah dipakai.')
      o.robot = m.robot as string; await this.simpan(); this.kabari()
    } else if (m.t === 'siap' && santai) { o.siap = true; await this.simpan(); this.kabari() }
    else if ((m.t === 'bot' || m.t === 'arena' || m.t === 'mulai' || m.t === 'lagi' || m.t === 'game') && i === this.ketua()) await this.perintah(ws, m)
    else if (m.t === 'keluar') {
      // di tengah ronde dan di layar hasil kursinya tetap, supaya nomor robot tidak bergeser
      if (d.fase === 'lobi') { d.orang.splice(i, 1); this.K.splice(i, 1) } else o.keluar = true
      await this.simpan(); this.kabari()
    }
  }

  async webSocketClose(ws: WebSocket) { this.pergi(ws) }
  async webSocketError(ws: WebSocket) { this.pergi(ws) }
  private pergi(ws: WebSocket) {
    const d = this.d; if (!d) return
    const { jenis, kunci } = this.L(ws); if (jenis !== 'admin') this.tandai(); if (jenis === 'layar') this.pelapor.kirim(this.ringkas()); if (jenis !== 'hp') return
    const i = this.kursi(kunci)
    if (i >= 0 && !this.buka('hp').some(w => w !== ws && this.L(w).kunci === kunci)) {
      if (d.fase === 'main' && !this.jedaSejak) this.majukan(i, Date.now())
      this.K[i].m = diam()
    }
    this.kabari()
  }
}
