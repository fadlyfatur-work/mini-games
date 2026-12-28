// Satu ruang main: pemain, layar, koneksi, dan jam. Aturan permainannya sendiri ada di ular-tangga/aturan.ts.
import { pindahkan } from './pindah.ts'
import { DurableObject } from 'cloudflare:workers'
import { lewat, pengacak, Permainan, VERSI, type Jawab, type Jawaban, type Kejadian, type Opsi } from './ular-tangga/aturan.ts'
import { jedaBot, ketukBot, NAMA_BOT, putuskan } from './ular-tangga/bot.ts'
import type { Mode } from './ular-tangga/papan.ts'
import { Pelapor, type Potret } from './admin/potret.ts'
import type { Env } from './worker.ts'

const DETIK: Record<Mode, number[]> = { santai: [15, 20, 25], gelut: [10, 15, 20] }
const KARAKTER = 10, MAKS_PEMAIN = 5
const TOLERANSI = 700          // perjalanan pesan: jawaban di detik terakhir tetap diterima
const TUNGGU_LAYAR = 6000      // layar lain diberi waktu ini setelah layar pertama selesai memutar animasi
const LAYAR_MACET = 120_000    // tidak ada layar yang selesai: permainan tetap lanjut
const PEMAIN_OTOMATIS = 1200   // jeda sebelum sistem bermain untuk pemain yang terputus
const PUTUS_SEBENTAR = 5000    // koneksi yang baru putus diberi waktu menyambung lagi sebelum sistem menggantikan
const DENYUT_MATI = 12_000     // HP mengirim ping tiap 3 detik; lebih lama dari ini dianggap terputus
const RUANG_BASI = 3600_000
const HITUNG_MUNDUR = 3000   // setelah jeda, permainan berjalan lagi setelah hitungan ini
const SELISIH_HP = 1500        // Uji Otak: paling banyak selisih waktu menjawab di HP dengan jam server yang masih dipercaya
const DORONG = 2.5, ROBOT_PER_DETIK = 4, KETUK_MAKS = 16   // Uji Cepat: dorongan persen per ketukan, ketukan per detik
const SOROT: Kejadian['j'][] = ['pakai', 'percuma', 'tahan', 'tersandung', 'tidur', 'pulang', 'kerbau', 'bencana', 'pintas', 'tukar', 'teleport', 'rebut', 'intip', 'dadu', 'duelSelesai']   // kartu yang dipakai dan akibatnya: tampil di semua HP bersamaan dengan animasinya di layar
const MAKS_BOT = MAKS_PEMAIN - 1, DETAK_BOT = 400   // selalu ada tempat untuk satu orang; jarak pembaruan meter saat bot ikut Uji Cepat

type Orang = { kunci: string; nama: string; karakter: number | null; sinyal: number; masuk?: number; keluar?: boolean; bot?: boolean }
type Data = { kode: string; kunciLayar: string; status: 'lobi' | 'karakter' | 'main' | 'selesai'; orang: Orang[]; mode: Mode; detik: number; ikuti: boolean; main: { id: string; opsi: Opsi; versi: number } | null; pilihSampai: number; jeda?: number; lanjut?: number; awal?: number; lama?: number; ketuaPindah?: string; pindahKe?: string }   // jeda: sejak kapan permainan dijeda, 0 bila tidak. lanjut: kapan hitungan mundur setelah jeda habis. awal: kapan papan pertama terlihat. lama: lama permainan tanpa jeda, dalam milidetik
/** putar: layar sedang memutar kejadian. buka: pertanyaan terbuka untuk dijawab. */
type Babak = { no: number; fase: 'putar' | 'buka'; kejadian: Kejadian[]; mulai: number; layarPertama: number; dibuka: number; tenggat: number; jawab: Jawab; sistem: number[]; tampil?: boolean }   // tampil: papan sudah terlihat di layar utama
type Lampiran = { jenis: 'layar' | 'hp' | 'admin'; kunci: string; sejak: number; selesai: number; siap?: boolean }   // siap: HP selesai memuat gambar, peta, dan dadunya

export class Ruang extends DurableObject<Env> {
  private get basi() { return Number(this.env.RUANG_BASI) || RUANG_BASI }
  /** Selama masih ada yang tersambung cukup diperiksa sejam sekali, supaya ruang yang ditinggal terbuka bisa tidur. */
  private periksaBasi() { const w = this.terakhir + this.basi; return w > Date.now() ? w : Date.now() + this.basi }
  private d: Data | null = null
  private b: Babak | null = null
  private g: Permainan | null = null
  private ketuk = [0, 0]
  private terakhir = Date.now()
  private putus = new Map<string, number>()   // kapan koneksi pemain terakhir putus
  private adaTerakhir = ''
  private pelapor: Pelapor

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env); this.pelapor = new Pelapor(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))   // dijawab tanpa membangunkan ruang
    ctx.blockConcurrencyWhile(async () => { this.siapkanTabel(); this.pulihkan() })
  }
  private siapkanTabel() { this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS isi (k TEXT PRIMARY KEY, v TEXT); CREATE TABLE IF NOT EXISTS langkah (n INTEGER PRIMARY KEY, j TEXT, sistem TEXT)') }
  private pulihkan() {
    const isi = Object.fromEntries(this.ctx.storage.sql.exec<{ k: string; v: string }>('SELECT k, v FROM isi').toArray().map(r => [r.k, JSON.parse(r.v)]))
    this.terakhir = isi.terakhir ?? this.terakhir; this.d = isi.ruang ?? null; this.b = isi.babak ?? null; if (this.d && !DETIK[this.d.mode].includes(this.d.detik)) this.d.detik = DETIK[this.d.mode][1]   // pilihan waktu lama yang sudah tidak ada
    if (this.d && !isi.terakhir) this.tandai()   // ruang lama, dibuat sebelum waktu ini dicatat
    if (!this.d?.main) return
    if (this.d.main.versi !== VERSI) { this.d.status = 'lobi'; this.d.main = null; this.b = null; this.simpan(); return }
    this.g = new Permainan(this.d.main.opsi, this.langkah().map(r => r.j)); this.g.ambil()
  }
  private langkah() { return this.ctx.storage.sql.exec<{ j: string; sistem: string }>('SELECT j, sistem FROM langkah ORDER BY n').toArray().map(r => ({ j: JSON.parse(r.j) as Jawab, sistem: JSON.parse(r.sistem) as number[] })) }
  private tulis(k: string, v: unknown) { this.ctx.storage.sql.exec('INSERT INTO isi VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v)) }
  /** Jam permainan: berhenti selama jeda dan selama hitungan mundur sesudahnya. */
  private kini() { return this.d?.jeda || Math.max(Date.now(), this.d?.lanjut ?? 0) }
  private beku() { return !!this.d?.jeda || (this.d?.lanjut ?? 0) > Date.now() }
  private simpan() { this.tulis('ruang', this.d) }
  /** Disimpan saat koneksi datang dan pergi, supaya ruang yang tertidur tetap tahu sejak kapan ia ditinggalkan. */
  private tandai() { this.terakhir = Date.now(); this.tulis('terakhir', this.terakhir) }
  private simpanBabak() { this.tulis('babak', this.b) }

  // ---------- dipanggil worker ----------
  async buat(kode: string) {
    if (this.d) return null
    const kunciLayar = crypto.randomUUID(); this.d = { kode, kunciLayar, status: 'lobi', orang: [], mode: 'santai', detik: 20, ikuti: true, main: null, pilihSampai: 0 }
    this.simpan(); this.tandai(); this.pelapor.kirim(this.ringkas()); await this.jadwalkan(); return kunciLayar
  }
  async ada() { return this.d !== null }
  async potret() { return this.ringkas() }
  /** Laporan untuk halaman admin, tanpa kunci pemain dan tanpa isi kartu. */
  private ringkas(): Potret | null {
    const d = this.d; if (!d || d.pindahKe) return null   // yang sudah pindah dilaporkan oleh ruang di game tujuannya
    return { game: 'ular', kode: d.kode, status: d.status === 'karakter' ? 'bersiap' : d.status, jeda: !!d.jeda, mode: d.mode, main: d.main?.id ?? null, lama: d.status === 'selesai' && d.lama ? d.lama : null, juara: d.status === 'selesai' ? this.g?.s.urutan?.[0] ?? null : null, layar: this.layar().length, orang: d.orang.map((o, i) => ({ nama: o.nama, bot: !!o.bot, ada: !!o.bot || !!this.wsOrang(i) })) }
  }
  /** Disiapkan untuk pindahan dari game lain: kode dan kunci layar sama, lobi kosong. false: kode dipakai ruang orang lain. */
  async siapkan(kode: string, kunciLayar: string, ketua: string) {
    if (this.d && this.d.kunciLayar !== kunciLayar && (this.hp().length || this.layar().length)) return false
    this.d = this.b = this.g = null; this.putus.clear(); await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); this.siapkanTabel()
    await this.buat(kode); Object.assign(this.d!, { kunciLayar, ketuaPindah: ketua }); this.simpan(); return true
  }
  private async ganti(ke: unknown) {
    const d = this.d!, tujuan = await pindahkan(this.env, 'ular', ke, d.kode, d.kunciLayar, d.orang[this.ketua()]?.nama ?? '')
    if (!tujuan) return
    d.pindahKe = tujuan; this.simpan(); this.pelapor.hapus('ular', d.kode); for (const w of this.ctx.getWebSockets()) this.kirim(w, { t: 'pindah', ke: tujuan })
  }
  async fetch(req: Request) {
    if (req.headers.get('upgrade') !== 'websocket') return new Response('Perlu WebSocket', { status: 426 })
    const q = new URL(req.url).searchParams, minta = q.get('jenis'), jenis = minta === 'layar' || minta === 'admin' ? minta : 'hp', kunci = (q.get('kunci') ?? '').slice(0, 64), [klien, ws] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(ws, [jenis]); ws.serializeAttachment({ jenis, kunci, sejak: Date.now(), selesai: 0 } satisfies Lampiran)
    if (!this.d) { this.kirim(ws, { t: 'tutup', sebab: 'tidakAda' }); ws.close(4004, 'ruang tidak ada'); return new Response(null, { status: 101, webSocket: klien }) }
    if (jenis === 'admin') { this.kirim(ws, { ...this.keadaanRuang(), tuan: false }); this.sambut(ws); if (this.d.pindahKe) this.kirim(ws, { t: 'pindah', ke: this.d.pindahKe }); return new Response(null, { status: 101, webSocket: klien }) }
    // satu pemain satu koneksi: yang terbaru dipakai
    if (jenis === 'hp') for (const x of this.hp()) if (x !== ws && this.L(x).kunci === kunci) { this.kirim(x, { t: 'tutup', sebab: 'pindah' }); x.close(4000, 'dibuka di tempat lain') }
    const o = jenis === 'hp' && this.d.orang.find(o => o.kunci === kunci); if (o) { this.putus.delete(kunci); if (o.keluar) { o.keluar = false; this.simpan() } }
    this.tandai(); this.kabari(); this.sambut(ws); if (this.d.pindahKe) this.kirim(ws, { t: 'pindah', ke: this.d.pindahKe }); await this.cobaBuka(); return new Response(null, { status: 101, webSocket: klien })
  }

  // ---------- koneksi ----------
  private L(ws: WebSocket) { return ws.deserializeAttachment() as Lampiran }
  private buka(jenis: string) { return this.ctx.getWebSockets(jenis).filter(w => w.readyState === WebSocket.OPEN) }
  private hp() { return this.buka('hp') }
  private layar() { return this.buka('layar') }
  private hidup(ws: WebSocket) { return Date.now() - Math.max(this.L(ws).sejak, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0) < DENYUT_MATI }
  private wsOrang(i: number) { const k = this.d!.orang[i]?.kunci; return this.hp().find(w => this.L(w).kunci === k && this.hidup(w)) }
  private kirim(ws: WebSocket, isi: unknown) { try { ws.send(JSON.stringify(isi)) } catch { /* koneksi baru saja putus; close menyusul */ } }
  /** Semua yang menampilkan permainan: layar, dan admin yang menonton. Admin tidak pernah ditunggu atau dihitung sebagai layar. */
  private tampilan() { return [...this.layar(), ...this.buka('admin')] }
  private kirimLayar(isi: unknown) { for (const w of this.tampilan()) this.kirim(w, isi) }

  /** Yang mengatur ruang: pemain pertama yang masih tersambung. Jabatan kembali ke pemain sebelumnya begitu ia tersambung lagi. */
  /** Orang yang paling awal masuk ruang dan masih tersambung. Tidak ikut berubah saat urutan main diacak. */
  private ketua() { const O = this.d!.orang, L = O.map((_, i) => i).filter(i => !O[i].bot).sort((a, b) => (O[a].masuk ?? a) - (O[b].masuk ?? b)); return L.find(i => this.wsOrang(i)) ?? L[0] ?? -1 }
  private masukBerikut() { return Math.max(-1, ...this.d!.orang.map((o, i) => o.masuk ?? i)) + 1 }
  private cukup() { const L = this.d!.orang; return L.length >= 2 && L.some(o => !o.bot) }
  /** Layar milik pembuat ruang. Bila ia tidak ada, layar penonton menggantikannya. */
  private layarUtama(ws: WebSocket) { const k = this.d!.kunciLayar; return this.L(ws).kunci === k || !this.layar().some(w => this.L(w).kunci === k) }
  private hpSiap(i: number) { const w = this.wsOrang(i); return !!w && !!this.L(w).siap }
  private tandaAda() { return this.d!.orang.map((o, i) => this.wsOrang(i) ? 1 : o.keluar ? 2 : 0).join('') }
  /** HP yang mati tanpa pamit baru ketahuan dari ping-nya; semua layar diberi tahu begitu itu terlihat. */
  private periksaAda() { if (this.d && this.tandaAda() !== this.adaTerakhir) this.kabari() }
  /** Keadaan ruang untuk semua. Kunci pemain tidak pernah ikut terkirim. */
  private kabari() {
    const d = this.d; if (!d) return
    this.adaTerakhir = this.tandaAda(); const isi = this.keadaanRuang()
    for (const w of this.tampilan()) this.kirim(w, { ...isi, tuan: this.L(w).jenis === 'layar' && this.L(w).kunci === d.kunciLayar })
    for (const w of this.hp()) this.kirim(w, { ...isi, aku: d.orang.findIndex(o => o.kunci === this.L(w).kunci) })
    this.pelapor.kirim(this.ringkas())
  }
  private keadaanRuang() {
    const d = this.d!
    return { t: 'ruang', main: d.main?.id ?? null, ketua: this.ketua(), kode: d.kode, status: d.status, jeda: !!d.jeda, hitung: Math.max(0, (d.lanjut ?? 0) - Date.now()), mode: d.mode, detik: d.detik, ikuti: d.ikuti, papan: d.main?.opsi.papan ?? null, lama: d.status === 'selesai' ? d.lama : 0, adaLayar: this.layar().length > 0, orang: d.orang.map((o, i) => ({ nama: o.nama, karakter: o.karakter, sinyal: o.sinyal, ada: !!o.bot || !!this.wsOrang(i), keluar: !!o.keluar, bot: !!o.bot, siap: !!o.bot || this.hpSiap(i) })) }
  }
  private umum() { const s = this.g!.s; return { giliran: s.giliran, terbuka: s.terbuka, kotakHilang: s.kotakHilang, istirahat: s.istirahat, urutan: s.urutan, ...(s.urutan && { stat: s.stat, medali: s.medali }), pemain: s.pemain.map(p => ({ petak: p.petak, kartu: p.kartu.length, tidur: p.tidur > 0, lewat: lewat(p), duaDadu: p.duaDadu })) } }
  /** Pertanyaan tanpa isi kartu yang rahasia. */
  private tanyaUmum() { const t = this.g?.tanya; if (!t) return null; if (t.jenis === 'giliran') return { ...t, kartu: [] }; if (t.jenis === 'misteri' || t.jenis === 'sasaran') return { jenis: t.jenis, pemain: t.pemain, detik: t.detik }; if (t.jenis === 'landmark') return { ...t, isi: undefined }; return t }
  private sisa() { return this.b?.fase === 'buka' ? Math.max(0, this.b.tenggat - this.kini()) : null }
  /** Untuk layar atau HP yang baru tersambung di tengah permainan. */
  private sambut(ws: WebSocket) {
    if (!this.g || !this.b) return
    if (this.L(ws).jenis !== 'hp') this.kirim(ws, { t: 'papan', no: this.b.no, s: this.umum(), tanya: this.tanyaUmum(), sisa: this.sisa(), sudah: Object.keys(this.b.jawab).map(Number) })
    else this.kirimKeadaan(ws, true)
  }
  private kirimKeadaan(ws: WebSocket, baru = false) {
    const g = this.g!, b = this.b!, i = this.d!.orang.findIndex(o => o.kunci === this.L(ws).kunci); if (i < 0) return
    const p = g.s.pemain[i], intip = p.mengintip !== null ? [{ p: p.mengintip, kartu: g.s.pemain[p.mengintip].kartu }] : null
    // saat animasi masih berjalan HP hanya diberi tahu bahwa papan sedang bergerak, supaya hasilnya tidak bocor lebih dulu
    if (b.fase === 'putar') return this.kirim(ws, { t: 'putar', no: b.no, tampil: b.no > 1 || !!b.tampil })
    this.kirim(ws, { t: 'keadaan', no: b.no, s: this.umum(), kartu: p.kartu, intip, tanya: g.tanya?.pemain.includes(i) ? g.tanya : this.tanyaUmum(), sisa: this.sisa(), jawabku: b.jawab[i] ?? null, kejadian: baru ? [] : b.kejadian.filter(k => k.untuk === undefined || k.untuk === i) })
  }

  /** Sinkron setelah tersambung lagi: kejadian sesudah babak terakhir yang dilihat HP itu, disusun ulang dari jawaban tersimpan. */
  private susul(ws: WebSocket, i: number, main: unknown, no: number) {
    const d = this.d!, b = this.b; if (!b || !d.main || main !== d.main.id || !(no >= 0)) return this.kirim(ws, { t: 'susul', no: b?.no ?? 0, kejadian: [], sistem: 0 })
    const L = this.langkah(), g = new Permainan(d.main.opsi), kejadian: Kejadian[] = [], akhir = b.fase === 'buka' ? b.no : b.no - 1; let sistem = 0   // babak yang masih diputar di layar tidak dibocorkan
    for (let n = 1; n <= akhir; n++) { if (n > 1) { if (n - 1 >= no && L[n - 2].sistem.includes(i)) sistem++; g.jawab(L[n - 2].j) } const k = g.ambil(); if (n > no) kejadian.push(...k.filter(k => k.untuk === undefined)) }
    this.kirim(ws, { t: 'susul', no: akhir, kejadian: kejadian.slice(-80), sistem })
  }

  // ---------- pesan masuk ----------
  async webSocketMessage(ws: WebSocket, teks: string | ArrayBuffer) {
    const d = this.d; if (!d || typeof teks !== 'string' || teks.length > 1000) return
    let m: { t?: string; [k: string]: unknown }; try { m = JSON.parse(teks) } catch { return } if (!m || typeof m !== 'object') return
    const L = this.L(ws); if (L.jenis === 'admin') return   // hanya melihat
    this.terakhir = Date.now(); const i = L.jenis === 'hp' ? d.orang.findIndex(o => o.kunci === L.kunci) : -1, atur = (i >= 0 && i === this.ketua()) || (L.jenis === 'layar' && L.kunci === d.kunciLayar)
    if (L.jenis === 'layar') {
      if (m.t === 'selesai' && this.b?.fase === 'putar' && m.no === this.b.no) { ws.serializeAttachment({ ...L, selesai: this.b.no }); if (!this.b.layarPertama) { this.b.layarPertama = Date.now(); this.simpanBabak() } return this.cobaBuka() }
      if (m.t === 'muat' && typeof m.p === 'number') { if (!this.layarUtama(ws)) return; if (m.p >= 100 && this.b && !this.b.tampil) { this.b.tampil = true; if (!d.awal) { d.awal = this.kini(); this.simpan() } this.simpanBabak() } for (const w of this.hp()) this.kirim(w, { t: 'muat', p: Math.round(Math.min(100, Math.max(0, m.p))) }); return }
      if (m.t === 'dapat' && this.b?.fase === 'putar' && m.no === this.b.no && this.layarUtama(ws)) {   // kartu yang langsung disimpan: isinya hanya untuk pemiliknya, begitu kotaknya terbuka di layar
        const K = this.b.kejadian, n = K.findIndex(k => k.j === 'simpan' && k.p === m.p), k = K.slice(0, Math.max(0, n)).findLast(k => k.j === 'kartuku' && k.untuk === m.p), w = this.wsOrang(Number(m.p)); if (w && k?.j === 'kartuku') this.kirim(w, { t: 'dapat', kartu: k.kartu.at(-1) }); return
      }
      if (m.t === 'sorot' && this.b?.fase === 'putar' && m.no === this.b.no && this.layarUtama(ws)) { const k = this.b.kejadian.filter(k => k.untuk === undefined)[Number(m.i)]; if (k && SOROT.includes(k.j)) for (const w of this.hp()) this.kirim(w, { t: 'sorot', k, awal: !!m.awal }); return }
      if (m.t === 'terbuka' && this.b?.fase === 'putar' && m.no === this.b.no && this.layarUtama(ws) && this.g?.s.terbuka.includes(m.n as number)) { for (const w of this.hp()) this.kirim(w, { t: 'terbuka', n: m.n }); return }   // jalur gelut yang baru terbuka di layar langsung tampil di peta HP
      if (m.t === 'mundur' && this.b?.fase === 'putar' && this.b.no === 1 && this.layarUtama(ws)) { for (const w of this.hp()) this.kirim(w, { t: 'mundur' }); return }
      if (m.t === 'hitung' && this.b?.fase === 'putar' && m.no === this.b.no && this.layarUtama(ws)) { const k = this.b.kejadian.findLast(k => k.j === 'duel'); if (k) for (const w of this.hp()) this.kirim(w, { t: 'duel', no: this.b.no, duel: k }); return }
    } else {
      if (m.t === 'gabung') return this.gabung(ws, L.kunci, i, String(m.nama ?? ''))
      if (i < 0) return
      if (m.t === 'siap') { if (!L.siap) { ws.serializeAttachment({ ...L, siap: true }); this.kabari() } return }
      if (m.t === 'jawab') return this.terima(i, m.no, m.j as Jawaban)
      if (m.t === 'sinkron') return this.susul(ws, i, m.main, Number(m.no))
      if (m.t === 'ketuk') return this.ketukan(i, m.no, Number(m.n))
      if (m.t === 'sinyal') { const n = Math.min(3, Math.max(0, Math.round(Number(m.n) || 0))); if (n !== d.orang[i].sinyal) { d.orang[i].sinyal = n; this.kabari() } return }
      if (m.t === 'karakter' && d.status === 'karakter') { const n = Number(m.n); if (!Number.isInteger(n) || n < 0 || n >= KARAKTER || d.orang.some((o, k) => k !== i && o.karakter === n)) return this.kabari(); d.orang[i].karakter = n; return this.periksaKarakter() }
      if (m.t === 'keluar' && d.status === 'main') { d.orang[i].keluar = true; this.simpan(); ws.close(4001, 'keluar'); return this.pergi(ws) }
      if (m.t === 'keluar' && (d.status === 'lobi' || d.status === 'karakter')) { d.orang.splice(i, 1); if (!this.cukup()) d.status = 'lobi'; return this.periksaKarakter() }
    }
    if (!atur) return
    if (m.t === 'game' && d.status === 'lobi') return this.ganti(m.id)
    if (m.t === 'jeda' && d.status === 'main' && !d.jeda) { d.jeda = this.kini(); d.lanjut = 0; this.simpan(); this.kabari(); return this.jadwalkan() }
    if (m.t === 'lanjutkan' && d.jeda) return this.lanjutkan()
    if (m.t === 'atur' && d.status === 'lobi') {
      if (m.mode === 'santai' || m.mode === 'gelut') { d.detik = DETIK[m.mode][DETIK[d.mode].indexOf(d.detik)] ?? DETIK[m.mode][1]; d.mode = m.mode }   // cepat, sedang, atau lama tetap sama di mode baru
      if (DETIK[d.mode].includes(m.detik as number)) d.detik = m.detik as number
      if (typeof m.ikuti === 'boolean') d.ikuti = m.ikuti
      this.simpan(); return this.kabari()
    }
    if (m.t === 'tambahBot' && d.status === 'lobi' && d.orang.length < MAKS_PEMAIN && d.orang.filter(o => o.bot).length < MAKS_BOT) {
      const nama = NAMA_BOT.find(n => !d.orang.some(o => o.nama.toLowerCase() === n.toLowerCase())); if (nama) d.orang.push({ kunci: crypto.randomUUID(), nama, karakter: null, sinyal: 3, bot: true, masuk: this.masukBerikut() })
      this.simpan(); return this.kabari()
    }
    if (m.t === 'hapusBot' && d.status === 'lobi') { d.orang = d.orang.filter(o => !o.bot || o.nama !== m.nama); this.simpan(); return this.kabari() }
    if (m.t === 'mulai' && d.status === 'lobi') {
      d.orang = d.orang.filter((o, k) => o.bot || this.wsOrang(k)); if (!this.cukup()) { this.simpan(); return this.kabari() }   // yang sudah pergi dari lobi tidak ikut
      d.status = 'karakter'; for (const o of d.orang) o.karakter = null; this.simpan(); return this.kabari()
    }
    if ((m.t === 'lobi' && (d.status === 'karakter' || d.status === 'selesai')) || (m.t === 'akhiri' && d.status === 'main')) { d.status = 'lobi'; d.jeda = d.lanjut = 0; d.orang = d.orang.filter(o => !o.keluar); d.main = null; this.g = null; this.b = null; this.simpan(); this.simpanBabak(); this.kabari(); return this.jadwalkan() }
    if (m.t === 'lagi' && d.status === 'selesai') { d.orang = d.orang.filter(o => !o.keluar); if (!this.cukup()) { d.status = 'lobi'; d.main = null; this.g = null; this.b = null; this.simpan(); this.simpanBabak(); this.kabari(); return this.jadwalkan() } return this.mulaiMain() }
  }
  async webSocketClose(ws: WebSocket) { await this.pergi(ws) }
  async webSocketError(ws: WebSocket) { await this.pergi(ws) }
  private async pergi(ws: WebSocket) {
    try { ws.close() } catch { /* sudah tertutup */ }
    if (!this.d) return; const L = this.L(ws); if (L.jenis === 'admin') return
    this.tandai(); if (L.jenis === 'hp' && !this.hp().some(w => w !== ws && this.L(w).kunci === L.kunci)) this.putus.set(L.kunci, Date.now()); this.kabari(); if (this.d.status === 'karakter') await this.periksaKarakter(); if (this.d.status === 'main') await this.cobaBuka()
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
  /** Mulai setelah semua memilih. Pemain yang terputus dipilihkan setelah 10 detik supaya yang lain tidak menunggu. */
  private async periksaKarakter() {
    const d = this.d!; if (d.status === 'karakter') {
      const belum = d.orang.filter(o => o.karakter === null && !o.bot), pilihkan = (L: Orang[]) => { for (const o of L) { const sisa = Array.from({ length: KARAKTER }, (_, k) => k).filter(k => !d.orang.some(x => x.karakter === k)); o.karakter = sisa[Math.floor(Math.random() * sisa.length)] } }, bot = d.orang.filter(o => o.bot)
      if (!belum.length) { pilihkan(bot.filter(o => o.karakter === null)); return this.mulaiMain() }   // bot memilih terakhir
      const hilang = belum.every(o => !this.wsOrang(d.orang.indexOf(o))); d.pilihSampai = hilang ? d.pilihSampai || Date.now() + 10_000 : 0
      if (hilang && Date.now() >= d.pilihSampai) { pilihkan([...belum, ...bot]); return this.mulaiMain() }
    }
    this.simpan(); this.kabari(); await this.jadwalkan()
  }

  // ---------- jeda ----------
  /** Semua batas waktu digeser selama permainan berhenti, termasuk hitungan mundurnya. */
  private async lanjutkan() {
    const d = this.d!, b = this.b, sampai = Date.now() + HITUNG_MUNDUR, geser = sampai - d.jeda!
    if (b) { b.mulai += geser; if (b.layarPertama) b.layarPertama += geser; if (b.fase === 'buka') { b.dibuka += geser; b.tenggat += geser } this.simpanBabak() }
    if (d.awal) d.awal += geser; d.jeda = 0; d.lanjut = sampai; this.simpan(); this.kabari(); await this.jadwalkan()
  }

  // ---------- permainan ----------
  private async mulaiMain() {
    const d = this.d!, lalu = d.main?.opsi.papan, pilihan = [1, 2, 3, 4].filter(n => n !== lalu || d.main?.opsi.mode !== d.mode)
    d.orang.forEach((o, i) => { o.masuk ??= i }); for (let i = d.orang.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [d.orang[i], d.orang[k]] = [d.orang[k], d.orang[i]] }   // urutan main diacak tiap permainan
    d.status = 'main'; d.pilihSampai = d.jeda = d.lanjut = d.awal = d.lama = 0; d.main = { id: crypto.randomUUID(), versi: VERSI, opsi: { biji: crypto.getRandomValues(new Uint32Array(1))[0], mode: d.mode, papan: pilihan[Math.floor(Math.random() * pilihan.length)], pemain: d.orang.length, detik: d.detik } }
    this.ctx.storage.sql.exec('DELETE FROM langkah'); this.g = new Permainan(d.main.opsi); this.b = null; this.simpan(); this.kabari(); await this.babakBaru()
  }
  private async babakBaru() {
    this.periksaAda(); const g = this.g!, semua = g.ambil(), no = (this.b?.no ?? 0) + 1
    this.b = { no, fase: 'putar', kejadian: semua, mulai: Date.now(), layarPertama: 0, dibuka: 0, tenggat: 0, jawab: {}, sistem: [] }; this.ketuk = [0, 0]; this.simpanBabak()
    this.kirimLayar({ t: 'babak', no, kejadian: semua.filter(k => k.untuk === undefined), s: this.umum(), tanya: this.tanyaUmum() })
    for (const w of this.hp()) { const i = this.d!.orang.findIndex(o => o.kunci === this.L(w).kunci), dadu = semua.filter(k => k.j === 'dadu' && k.p === i), intip = semua.findLast(k => k.j === 'intipan' && k.untuk === i); this.kirim(w, { t: 'putar', no, ...(intip?.j === 'intipan' ? { intip: intip.isi } : {}), dadu, hangus: semua.some(k => k.j === 'hangus' && k.p === i) }) }
    await this.cobaBuka()
  }
  /** Buka pertanyaan bila semua layar sudah selesai memutar kejadian. Layar yang tertinggal lebih dari satu babak tidak ditunggu. Tanpa layar atau tanpa HP sama sekali, permainan menunggu. */
  private async cobaBuka() {
    const b = this.b, d = this.d!, g = this.g; if (!g || !b || d.status !== 'main') return this.jadwalkan()
    if (this.beku()) return this.jadwalkan()
    if (b.fase === 'putar') {
      const layar = this.layar(), kini = Date.now(), segar = layar.filter(w => this.L(w).selesai >= b.no - 1), siap = layar.length > 0 && ((segar.length ? segar : layar).every(w => this.L(w).selesai === b.no) || (b.layarPertama > 0 && kini >= b.layarPertama + TUNGGU_LAYAR) || kini >= b.mulai + LAYAR_MACET)
      if (!siap || !d.orang.some((_, i) => this.wsOrang(i))) return this.jadwalkan()
      b.fase = 'buka'; b.dibuka = kini; b.tenggat = kini + (g.tanya?.detik ?? 0) * 1000; this.simpanBabak()
      if (!g.tanya) { d.status = 'selesai'; if (d.awal) d.lama = kini - d.awal; this.simpan(); this.kabari() }
      this.kirimLayar({ t: 'buka', no: b.no, sisa: this.sisa(), total: (g.tanya?.detik ?? 0) * 1000 }); for (const w of this.hp()) this.kirimKeadaan(w)
    }
    await this.jadwalkan()
  }
  private async terima(i: number, no: unknown, j: Jawaban) {
    const b = this.b, g = this.g; if (!g?.tanya || !b || b.fase !== 'buka' || no !== b.no || !j || typeof j !== 'object' || j.a === 'cepat' || !g.sah(i, j)) return
    if (this.beku()) { const w = this.wsOrang(i); if (w) this.kirimKeadaan(w, true); return }   // jawaban yang berpapasan dengan jeda dibatalkan, HP-nya diberi tahu
    if (b.jawab[i] && g.tanya.jenis !== 'kgb') return   // hanya pilihan Kertas, Gunting, Batu yang boleh diganti
    b.jawab[i] = this.catat(j, Number((j as { ms?: unknown }).ms)); if (g.tanya.pemain.every(p => b.jawab[p])) return this.tutupBabak()
    this.simpanBabak(); this.kirimLayar({ t: 'sudah', no, p: i }); await this.jadwalkan()
  }
  /** Lama menjawab Uji Otak dihitung sejak soalnya tampil di HP, supaya koneksi yang lambat tidak merugikan; selisihnya dengan jam server dibatasi. */
  private catat(j: Jawaban, ms = NaN): Jawaban { if (j.a !== 'otak') return j; const lama = Math.round(this.kini() - this.b!.dibuka); return { a: 'otak', i: j.i, ms: Math.max(0, Math.min(lama, Math.max(lama - SELISIH_HP, Number.isFinite(ms) ? Math.round(ms) : lama))) } }
  /** Angka tetap 0 sampai 1 untuk bot p di babak ini, supaya jeda dan kecepatannya tidak berubah tiap kali dihitung. */
  private undi(p: number) { return pengacak(this.g!.opsi.biji + this.b!.no * 31 + p)() }
  private dorong() {
    const t = this.g!.tanya!, lama = Math.min(10, (this.kini() - this.b!.dibuka) / 1000), n = t.pemain.map((p, k) => this.d!.orang[p].bot ? Math.floor(lama * ketukBot(this.undi(p))) : this.wsOrang(p) ? this.ketuk[k] : Math.max(this.ketuk[k], Math.floor(lama * ROBOT_PER_DETIK)))
    return Math.min(100, Math.max(0, 50 + (n[0] - n[1]) * DORONG))
  }
  private async ketukan(i: number, no: unknown, n: number) {
    const b = this.b, t = this.g?.tanya; if (!b || t?.jenis !== 'cepat' || b.fase !== 'buka' || no !== b.no || !(n > 0) || this.beku()) return
    const k = t.pemain.indexOf(i); if (k < 0) return
    this.ketuk[k] = Math.min(this.ketuk[k] + Math.floor(n), 3 + Math.floor((Date.now() - b.dibuka) / 1000 * KETUK_MAKS))   // batas jari manusia
    await this.meter()
  }
  /** Kabarkan dorongan Uji Cepat; selesai bila sudah sampai ujung. */
  private async meter() {
    const dorong = this.dorong(), isi = { t: 'meter', no: this.b!.no, dorong }; this.kirimLayar(isi); for (const p of this.g!.tanya!.pemain) { const w = this.wsOrang(p); if (w) this.kirim(w, isi) }
    if (dorong > 0 && dorong < 100) return false
    await this.tutupBabak(); return true
  }
  private async tutupBabak() {
    const g = this.g!, b = this.b!, t = g.tanya!; b.sistem = t.pemain.filter(p => b.sistem.includes(p) || !this.wsOrang(p)); if (t.jenis === 'cepat') b.jawab = { [t.pemain[0]]: { a: 'cepat', dorong: this.dorong() } }
    this.ctx.storage.sql.exec('INSERT INTO langkah (j, sistem) VALUES (?, ?)', JSON.stringify(b.jawab), JSON.stringify(b.sistem)); g.jawab(b.jawab); await this.babakBaru()
  }

  // ---------- jam: satu alarm untuk semua batas waktu, jadi ruang boleh tertidur di antaranya ----------
  private async jadwalkan() {
    const d = this.d; if (!d) return
    const b = this.b, W = [this.periksaBasi()]
    if (d.status === 'main' && this.beku()) return this.ctx.storage.setAlarm(Math.min(...W, d.jeda ? Infinity : d.lanjut!))
    if (d.status === 'karakter' && d.pilihSampai) W.push(d.pilihSampai)
    if (d.status === 'main' && b?.fase === 'putar' && this.layar().length) { W.push(b.mulai + LAYAR_MACET); if (b.layarPertama) W.push(b.layarPertama + TUNGGU_LAYAR) }
    if (d.status === 'main' && b?.fase === 'buka' && this.g?.tanya) { W.push(b.tenggat + TOLERANSI); for (const p of this.otomatis()) W.push(this.mulaiOtomatis(p)); if (this.adaBotCepat()) W.push(Date.now() + DETAK_BOT) }
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 20, Math.min(...W)))
  }
  /** Bot dan pemain terputus yang belum menjawab. Uji Cepat dihitung di dorong(). */
  private otomatis() { const t = this.g?.tanya; return !t || t.jenis === 'cepat' ? [] : t.pemain.filter(p => !this.b!.jawab[p] && !this.wsOrang(p)) }
  private adaBotCepat() { const t = this.g?.tanya; return t?.jenis === 'cepat' && t.pemain.some(p => this.d!.orang[p].bot) }
  /** Yang sengaja keluar langsung digantikan; yang baru putus diberi kesempatan menyambung lagi. */
  private mulaiOtomatis(p: number) { const o = this.d!.orang[p]; return o.bot ? this.b!.dibuka + jedaBot(this.g!.tanya!.jenis, this.undi(p)) : Math.max(this.b!.dibuka + PEMAIN_OTOMATIS, o.keluar ? 0 : (this.putus.get(o.kunci) ?? 0) + PUTUS_SEBENTAR) }
  async alarm() {
    const d = this.d; if (!d) return; const kini = Date.now(), b = this.b, g = this.g
    if (kini - this.terakhir >= this.basi && !this.hp().length && !this.layar().length) {
      for (const w of this.buka('admin')) { this.kirim(w, { t: 'tutup', sebab: 'tidakAda' }); w.close(4004, 'ruang tidak ada') }
      this.pelapor.hapus('ular', d.kode); this.d = this.b = this.g = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); this.siapkanTabel(); return
    }
    if (d.status === 'karakter') return this.periksaKarakter()
    if (d.status === 'main' && this.beku()) return this.jadwalkan()
    if (d.status === 'main' && g?.tanya && b?.fase === 'buka') {
      if (kini >= b.tenggat + TOLERANSI) return this.tutupBabak()
      if (this.adaBotCepat() && await this.meter()) return
      { const L = this.otomatis().filter(p => kini >= this.mulaiOtomatis(p)); if (L.length) { this.periksaAda(); for (const p of L) { b.jawab[p] = this.catat(d.orang[p].bot ? putuskan(g, p) : g.otomatis(p)); b.sistem.push(p); this.kirimLayar({ t: 'sudah', no: b.no, p }) } if (g.tanya.pemain.every(p => b.jawab[p])) return this.tutupBabak(); this.simpanBabak() } }
      return this.jadwalkan()
    }
    await this.cobaBuka()
  }
}
