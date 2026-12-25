import { DurableObject } from 'cloudflare:workers'
// @ts-expect-error berkas peramban tanpa tipe
import { bersihkan, DETAK, gerak, muncul } from '../../publik/perang-petasan/aturan.js'
import type { Env } from '../worker.ts'

const MAKS = 5, NAMA_MAKS = 12, PESAN_MAKS = 200
const BASI = 1000           // tanpa masukan baru selama ini, robot dianggap diam (HP terkunci atau pindah aplikasi)
const DT_MAKS = 0.25        // server yang tersendat tidak boleh membuat robot melompat
const DENYUT_MATI = 12_000  // HP mengirim ping tiap 3 detik; lebih lama dari ini dianggap terputus

type Data = { kode: string; kunciLayar: string; orang: { kunci: string; nama: string }[] }
type Lampiran = { jenis: 'layar' | 'hp'; kunci: string; sejak: number }
type Robot = { r: { x: number; z: number; hadap: number }; m: { x: number; z: number }; no: number; lama: number; terima: number; waktu: number }

const diam = () => ({ x: 0, z: 0 })
const robotBaru = (i: number): Robot => ({ r: muncul(i), m: diam(), no: 0, lama: 0, terima: 0, waktu: Date.now() })
const bulat = (n: number) => Math.round(n * 1e4) / 1e4

export class RuangPetasan extends DurableObject<Env> {
  private d: Data | null = null
  private R: Robot[] = []          // hanya di memori; dimulai lagi dari titik muncul bila ruang sempat tertidur
  private jam: ReturnType<typeof setInterval> | null = null
  private adaTerakhir = ''

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))   // dijawab tanpa membangunkan ruang
    ctx.blockConcurrencyWhile(async () => { this.d = (await ctx.storage.get<Data>('ruang')) ?? null; this.R = this.d?.orang.map((_, i) => robotBaru(i)) ?? [] })
  }
  private simpan() { return this.ctx.storage.put('ruang', this.d) }

  // ---------- dipanggil worker ----------
  async buat(kode: string) {
    if (this.d) return null
    this.d = { kode, kunciLayar: crypto.randomUUID(), orang: [] }; await this.simpan(); return this.d.kunciLayar
  }
  async ada() { return this.d !== null }
  async fetch(req: Request) {
    if (req.headers.get('upgrade') !== 'websocket') return new Response('Perlu WebSocket', { status: 426 })
    const q = new URL(req.url).searchParams, jenis = q.get('jenis') === 'layar' ? 'layar' : 'hp', kunci = (q.get('kunci') ?? '').slice(0, 64), [klien, ws] = Object.values(new WebSocketPair())
    const jawab = () => new Response(null, { status: 101, webSocket: klien })
    this.ctx.acceptWebSocket(ws, [jenis]); ws.serializeAttachment({ jenis, kunci, sejak: Date.now() } satisfies Lampiran)
    if (!this.d) { this.kirim(ws, { t: 'tutup', sebab: 'tidakAda' }); ws.close(4004, 'ruang tidak ada'); return jawab() }
    if (jenis === 'hp') {
      // satu pemain satu koneksi: yang terbaru dipakai, dan nomor urut masukannya mulai dari nol lagi
      for (const x of this.buka('hp')) if (x !== ws && this.L(x).kunci === kunci) { this.kirim(x, { t: 'tutup', sebab: 'pindah' }); x.close(4000, 'dibuka di tempat lain') }
      const R = this.R[this.d.orang.findIndex(o => o.kunci === kunci)]; if (R) Object.assign(R, { m: diam(), no: 0, lama: 0, waktu: Date.now() })
      this.jalankan()
    }
    this.kabari(); this.kirim(ws, this.keadaan()); return jawab()
  }

  // ---------- koneksi ----------
  private L(ws: WebSocket) { return ws.deserializeAttachment() as Lampiran }
  private buka(jenis: string) { return this.ctx.getWebSockets(jenis).filter(w => w.readyState === WebSocket.OPEN) }
  private hidup(ws: WebSocket) { return Date.now() - Math.max(this.L(ws).sejak, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0) < DENYUT_MATI }
  private kirim(ws: WebSocket, isi: unknown) { try { ws.send(JSON.stringify(isi)) } catch { /* koneksi baru saja putus; close menyusul */ } }

  private orang() { const H = this.buka('hp').filter(w => this.hidup(w)).map(w => this.L(w).kunci); return this.d!.orang.map(o => ({ nama: o.nama, ada: H.includes(o.kunci) })) }
  private kabari() {
    const d = this.d; if (!d) return
    const orang = this.orang(), isi = { t: 'ruang', kode: d.kode, orang }
    this.adaTerakhir = JSON.stringify(orang)
    for (const w of this.buka('layar')) this.kirim(w, isi)
    for (const w of this.buka('hp')) this.kirim(w, { ...isi, aku: d.orang.findIndex(o => o.kunci === this.L(w).kunci) })
  }

  // ---------- gerak ----------
  /** Jalankan satu robot sampai saat ini dengan masukan yang sedang berlaku. `lama` dipakai HP untuk mencocokkan prediksinya. */
  private majukan(R: Robot, kini: number) {
    const dt = Math.min(DT_MAKS, (kini - R.waktu) / 1000); if (dt <= 0) return
    if (kini - R.terima > BASI) R.m = diam()
    R.r = gerak(R.r, R.m, dt); R.lama += dt; R.waktu = kini
  }
  private keadaan() { return { t: 'keadaan', w: Date.now() / 1000, R: this.R.map(R => [bulat(R.r.x), bulat(R.r.z), bulat(R.r.hadap), R.no, bulat(R.lama)]) } }
  /** Jam hanya berdetak selama ada HP, supaya ruang yang ditinggal bisa tertidur. */
  private jalankan() {
    if (this.jam) return
    const kini = Date.now(); for (const R of this.R) R.waktu = kini
    this.jam = setInterval(() => this.detak(), 1000 / DETAK)
  }
  private detak() {
    const hp = this.buka('hp').filter(w => this.hidup(w))
    if (!hp.length) { clearInterval(this.jam!); this.jam = null }
    const kini = Date.now(); for (const R of this.R) this.majukan(R, kini)
    if (JSON.stringify(this.orang()) !== this.adaTerakhir) this.kabari()
    const isi = this.keadaan(); for (const w of [...this.buka('layar'), ...hp]) this.kirim(w, isi)
  }

  async webSocketMessage(ws: WebSocket, teks: string | ArrayBuffer) {
    const d = this.d; if (!d || typeof teks !== 'string' || teks.length > PESAN_MAKS) return
    let m: { t?: unknown; [k: string]: unknown }; try { m = JSON.parse(teks) } catch { return } if (!m || typeof m !== 'object') return
    const L = this.L(ws); if (L.jenis !== 'hp' || !L.kunci) return
    this.jalankan()
    let i = d.orang.findIndex(o => o.kunci === L.kunci)
    if (m.t === 'gabung') {
      if (i < 0) {
        const nama = String(m.nama ?? '').trim().slice(0, NAMA_MAKS)
        if (!nama) return this.kirim(ws, { t: 'tolak', sebab: 'Isi namamu dulu.' })
        if (d.orang.length >= MAKS) return this.kirim(ws, { t: 'tolak', sebab: 'Ruang sudah penuh.' })
        i = d.orang.push({ kunci: L.kunci, nama }) - 1; this.R[i] = robotBaru(i); await this.simpan()
      }
      this.kabari(); this.kirim(ws, this.keadaan())
    } else if (m.t === 'gerak' && i >= 0) {
      const R = this.R[i], no = m.no; if (typeof no !== 'number' || !Number.isInteger(no) || no <= R.no) return
      const kini = Date.now(); this.majukan(R, kini)
      Object.assign(R, { m: bersihkan(m), no, lama: 0, terima: kini })
    }
  }
  async webSocketClose(ws: WebSocket) { this.pergi(ws) }
  async webSocketError(ws: WebSocket) { this.pergi(ws) }
  private pergi(ws: WebSocket) {
    const d = this.d; if (!d) return
    const { jenis, kunci } = this.L(ws); if (jenis !== 'hp') return
    const R = this.R[d.orang.findIndex(o => o.kunci === kunci)]
    if (R && !this.buka('hp').some(w => w !== ws && this.L(w).kunci === kunci)) { this.majukan(R, Date.now()); R.m = diam() }
    this.kabari()
  }
}
