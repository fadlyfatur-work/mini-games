// Laporan satu ruang untuk halaman admin. Kunci pemain dan isi kartu tidak pernah ikut.
import type { Env } from '../worker.ts'

export type Game = 'ular' | 'candi' | 'petasan'
export type Potret = {
  game: Game; kode: string; status: 'lobi' | 'bersiap' | 'main' | 'selesai'; jeda: boolean; mode: string | null
  main: string | null            // tanda permainan yang sedang atau baru saja berlangsung
  lama: number | null            // lama permainan menurut ruangnya, bila ia mencatatnya (milidetik)
  juara: number | null           // nomor di `orang`; -1 berarti seri
  layar: number; orang: { nama: string; bot: boolean; ada: boolean }[]
}
export const pusat = (env: Env) => env.PUSAT.getByName('pusat')

/** Mengirim laporan hanya bila isinya berubah. Kegagalannya tidak boleh mengganggu permainan. */
export class Pelapor {
  private lalu = ''
  private ctx: DurableObjectState
  private env: Env
  constructor(ctx: DurableObjectState, env: Env) { this.ctx = ctx; this.env = env }
  kirim(p: Potret | null) {
    const teks = JSON.stringify(p); if (!p || teks === this.lalu) return
    this.lalu = teks; this.ctx.waitUntil(this.coba(() => pusat(this.env).catat(p, Date.now())))
  }
  hapus(game: Game, kode: string) { this.lalu = ''; this.ctx.waitUntil(this.coba(() => pusat(this.env).hapus(game, kode))) }
  private async coba(f: () => Promise<unknown>) { try { await f() } catch (e) { this.lalu = ''; console.error('laporan admin gagal', e) } }
}
