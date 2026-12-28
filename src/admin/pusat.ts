// Pencatat untuk halaman admin: ruang yang ada, riwayat permainan, dan jumlah pengunjung. Hanya ada satu, bernama "pusat".
import { DurableObject } from 'cloudflare:workers'
import type { Env } from '../worker.ts'
import type { Game, Potret } from './potret.ts'

const JAM = 3600_000, HARI = 24 * JAM
const COBA_MAKS = 5, KUNCI_COBA = 15 * 60_000, RUANG_MAKS = 40, HALAMAN = 25
/** Tanggal menurut WIB. */
export const hariWib = (ms: number) => new Date(ms + 7 * JAM).toISOString().slice(0, 10)

type BarisMain = { id: string; game: Game; kode: string; mode: string | null; mulai: number; selesai: number | null; lama: number | null; akhir: 'selesai' | 'berhenti' | null; juara: number | null; bot: string; nama: string }

export class Pusat extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.blockConcurrencyWhile(async () => {
      this.sql(`CREATE TABLE IF NOT EXISTS ruang (id TEXT PRIMARY KEY, game TEXT, kode TEXT, dibuat INTEGER, pada INTEGER, main TEXT, isi TEXT);
        CREATE TABLE IF NOT EXISTS main (id TEXT PRIMARY KEY, game TEXT, kode TEXT, mode TEXT, mulai INTEGER, selesai INTEGER, lama INTEGER, akhir TEXT, juara INTEGER, bot TEXT, nama TEXT);
        CREATE INDEX IF NOT EXISTS main_mulai ON main (mulai);
        CREATE TABLE IF NOT EXISTS hitung (hari TEXT, k TEXT, n INTEGER, PRIMARY KEY (hari, k));
        CREATE TABLE IF NOT EXISTS coba (siapa TEXT PRIMARY KEY, n INTEGER, sampai INTEGER)`)
      if (await ctx.storage.getAlarm() === null) await ctx.storage.setAlarm(Date.now() + HARI)
    })
  }
  private sql<T extends Record<string, SqlStorageValue>>(q: string, ...isi: SqlStorageValue[]) { return this.ctx.storage.sql.exec<T>(q, ...isi).toArray() }
  private tambah(hari: string, k: string, n = 1) { this.sql('INSERT INTO hitung VALUES (?, ?, ?) ON CONFLICT (hari, k) DO UPDATE SET n = n + excluded.n', hari, k, n) }

  // ---------- laporan dari ruang ----------
  async catat(p: Potret, pada: number) {
    const id = `${p.game}:${p.kode}`, [lama] = this.sql<{ pada: number; main: string | null }>('SELECT pada, main FROM ruang WHERE id = ?', id)
    if (lama && lama.pada > pada) return   // laporan yang tersusul laporan lebih baru
    if (!lama) this.tambah(hariWib(pada), 'ruang')
    if (lama?.main && lama.main !== p.main) this.tutup(lama.main, pada)
    if (p.main) {
      const bot = JSON.stringify(p.orang.map(o => o.bot ? 1 : 0)), nama = JSON.stringify(p.orang.map(o => o.nama))
      this.sql('INSERT OR IGNORE INTO main (id, game, kode, mode, mulai, bot, nama) VALUES (?, ?, ?, ?, ?, ?, ?)', p.main, p.game, p.kode, p.mode, pada, bot, nama)
      if (p.status === 'selesai') this.sql("UPDATE main SET selesai = ?, lama = COALESCE(?, ? - mulai), akhir = 'selesai', juara = ?, bot = ?, nama = ? WHERE id = ? AND akhir IS NULL", pada, p.lama, pada, p.juara, bot, nama, p.main)
    }
    this.sql('INSERT INTO ruang VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET pada = excluded.pada, main = excluded.main, isi = excluded.isi', id, p.game, p.kode, pada, pada, p.main, JSON.stringify(p))
  }
  async hapus(game: Game, kode: string) {
    const id = `${game}:${kode}`, [r] = this.sql<{ pada: number; main: string | null }>('SELECT pada, main FROM ruang WHERE id = ?', id)
    if (r?.main) this.tutup(r.main, r.pada)
    this.sql('DELETE FROM ruang WHERE id = ?', id)
  }
  /** Permainan yang ditinggalkan sebelum ada juara. */
  private tutup(main: string, pada: number) { this.sql("UPDATE main SET selesai = ?, lama = ? - mulai, akhir = 'berhenti' WHERE id = ? AND akhir IS NULL", pada, pada, main) }

  async kunjung(baru: boolean, hp: boolean) { const h = hariWib(Date.now()); this.tambah(h, 'kunjung'); if (baru) this.tambah(h, 'baru'); if (hp) this.tambah(h, 'hp') }
  async sehat() { return this.sql<{ ya: number }>('SELECT 1 AS ya')[0].ya === 1 }

  // ---------- untuk halaman admin ----------
  /** Ruang yang ada menurut laporan terakhirnya, yang sedang bermain lebih dulu. Ruangnya tidak ditanya, karena itu membangunkannya dan memakan kuota waktu aktif. */
  async daftarRuang() {
    const baris = this.sql<{ isi: string; dibuat: number; pada: number; mulai: number | null }>(
      'SELECT r.isi, r.dibuat, r.pada, m.mulai FROM ruang r LEFT JOIN main m ON m.id = r.main ORDER BY (m.id IS NOT NULL AND m.akhir IS NULL) DESC, r.pada DESC LIMIT ?', RUANG_MAKS)
    const [{ n }] = this.sql<{ n: number }>('SELECT COUNT(*) AS n FROM ruang')
    return { ruang: baris.map(({ isi, ...r }) => ({ ...JSON.parse(isi) as Potret, ...r })), total: n }
  }
  /** Buang catatan ruang yang sudah tidak ada, bila kabar penghapusannya dulu gagal sampai. */
  private async cocokkan() {
    for (const { game, kode } of this.sql<{ game: Game; kode: string }>('SELECT game, kode FROM ruang WHERE pada < ? LIMIT ?', Date.now() - HARI, RUANG_MAKS)) {
      const asal = game === 'candi' ? this.env.RUANG_CANDI : game === 'petasan' ? this.env.RUANG_PETASAN : this.env.RUANG
      try { if (!await asal.getByName(kode).potret()) await this.hapus(game, kode) } catch (e) { console.error('ruang tidak menjawab', game, kode, e) }
    }
  }
  async riwayat(game: Game | null, sebelum: number | null) {
    const L = this.sql<BarisMain>('SELECT * FROM main WHERE mulai < ? AND (? IS NULL OR game = ?) ORDER BY mulai DESC LIMIT ?', sebelum ?? Number.MAX_SAFE_INTEGER, game, game, HALAMAN + 1)
    return { lagi: L.length > HALAMAN, baris: L.slice(0, HALAMAN).map(({ bot, nama, ...r }) => { const N = JSON.parse(nama) as string[]; return { ...r, orang: (JSON.parse(bot) as number[]).map((b, i) => ({ nama: N[i], bot: !!b })) } }) }
  }
  async statistik(hari: number) {
    const kini = Date.now(), awalHari = hariWib(kini - (hari - 1) * HARI), awal = Date.parse(`${awalHari}T00:00:00+07:00`)
    const hitung = this.sql<{ hari: string; k: string; n: number }>('SELECT hari, k, n FROM hitung WHERE hari >= ?', awalHari)
    const main = this.sql<{ mulai: number; game: Game; akhir: string | null; lama: number | null; bot: string }>('SELECT mulai, game, akhir, lama, bot FROM main WHERE mulai >= ?', awal)
    const kosong = () => ({ kunjung: 0, baru: 0, hp: 0, ruang: 0, ular: 0, candi: 0, petasan: 0 }), harian = new Map<string, ReturnType<typeof kosong>>(), jam = Array<number>(24).fill(0)
    for (let i = hari - 1; i >= 0; i--) harian.set(hariWib(kini - i * HARI), kosong())
    for (const { hari, k, n } of hitung) { const h = harian.get(hari); if (h && k in h) h[k as keyof typeof h] = n }
    const perGame: Record<Game, { n: number; tamat: number; lama: number }> = { ular: { n: 0, tamat: 0, lama: 0 }, candi: { n: 0, tamat: 0, lama: 0 }, petasan: { n: 0, tamat: 0, lama: 0 } }; let orang = 0
    for (const m of main) {
      const h = harian.get(hariWib(m.mulai)), g = perGame[m.game]; if (h) h[m.game]++
      g.n++; if (m.akhir === 'selesai') { g.tamat++; g.lama += m.lama ?? 0 }
      jam[new Date(m.mulai + 7 * JAM).getUTCHours()]++; orang += (JSON.parse(m.bot) as number[]).filter(b => !b).length
    }
    const [{ n: total }] = this.sql<{ n: number }>('SELECT COUNT(*) AS n FROM main'), [{ sejak }] = this.sql<{ sejak: string | null }>('SELECT MIN(hari) AS sejak FROM hitung')
    return { harian: [...harian].map(([hari, h]) => ({ hari, ...h })), perGame, jam, orang, total, sejak }
  }

  // ---------- login ----------
  /** Boleh masuk atau tidak. Percobaan yang salah dihitung per pengirim, yang namanya sudah disamarkan. */
  async coba(siapa: string, benar: boolean): Promise<'boleh' | 'salah' | 'terkunci'> {
    const kini = Date.now(), [r] = this.sql<{ n: number; sampai: number }>('SELECT n, sampai FROM coba WHERE siapa = ? AND sampai > ?', siapa, kini)
    if (r && r.n >= COBA_MAKS) return 'terkunci'
    if (benar) { if (r) this.sql('DELETE FROM coba WHERE siapa = ?', siapa); return 'boleh' }
    const n = (r?.n ?? 0) + 1; this.sql('INSERT INTO coba VALUES (?, ?, ?) ON CONFLICT (siapa) DO UPDATE SET n = excluded.n, sampai = excluded.sampai', siapa, n, kini + KUNCI_COBA)
    return n >= COBA_MAKS ? 'terkunci' : 'salah'
  }

  async alarm() { this.sql('DELETE FROM coba WHERE sampai < ?', Date.now()); await this.cocokkan(); await this.ctx.storage.setAlarm(Date.now() + HARI) }
}
