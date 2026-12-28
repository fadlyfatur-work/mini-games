// Login halaman admin dan alamat /api/admin/*.
import type { Env } from '../worker.ts'
import { pemakaian } from './cloudflare.ts'
import { pusat, type Game } from './potret.ts'

const LAMA_MASUK = 7 * 86400, SANDI_MIN = 16
const json = (isi: unknown, status = 200, kepala: Record<string, string> = {}) => Response.json(isi, { status, headers: { 'cache-control': 'no-store', ...kepala } })
const heks = (b: ArrayBuffer) => [...new Uint8Array(b)].map(n => n.toString(16).padStart(2, '0')).join('')
const kunci = (sandi: string) => crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
const tanda = async (sandi: string, isi: string) => heks(await crypto.subtle.sign('HMAC', await kunci(sandi), new TextEncoder().encode(isi)))
/** Bandingkan tanpa membocorkan letak perbedaannya lewat lama proses. */
const sama = (a: string, b: string) => { const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b); return x.length === y.length && crypto.subtle.timingSafeEqual(x, y) }

/** Rumah sendiri: localhost dan alamat WiFi. Di luar itu admin hanya lewat HTTPS. */
export const lokal = (host: string) => /^(localhost|127\.0\.0\.1|\[::1\]|10\..*|192\.168\..*|172\.(1[6-9]|2\d|3[01])\..*)$/.test(host)
export const aman = (url: URL) => url.protocol === 'https:' || lokal(url.hostname)
const siap = (env: Env): env is Env & { ADMIN_SANDI: string } => (env.ADMIN_SANDI?.length ?? 0) >= SANDI_MIN

async function sudahMasuk(req: Request, env: Env & { ADMIN_SANDI: string }) {
  const [, sampai, cap] = req.headers.get('cookie')?.match(/(?:^|;\s*)admin=(\d+)\.([0-9a-f]{64})(?:;|$)/) ?? []
  return !!cap && Number(sampai) > Date.now() / 1000 && sama(cap, await tanda(env.ADMIN_SANDI, `masuk:${sampai}`))
}
const kue = (url: URL, isi: string, umur: number) => ({ 'set-cookie': `admin=${isi}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${umur}${url.protocol === 'https:' ? '; Secure' : ''}` })
const GAME: Record<string, Game> = { ular: 'ular', candi: 'candi', petasan: 'petasan' }

/** L: bagian alamat sesudah /api/admin/. */
export async function admin(req: Request, env: Env, url: URL, L: string[]): Promise<Response> {
  const [apa] = L
  if (!aman(url)) return json({ salah: 'Buka halaman admin lewat https.' }, 403)
  if (!siap(env)) return apa === 'status' ? json({ siap: false, masuk: false }) : json({ salah: 'Kata sandi admin belum dipasang.' }, 503)
  if (apa === 'status') return json({ siap: true, masuk: await sudahMasuk(req, env) })
  if (apa === 'masuk' && req.method === 'POST') {
    const isi = await req.json<{ sandi?: unknown }>().catch(() => null), sandi = typeof isi?.sandi === 'string' ? isi.sandi.slice(0, 200) : ''
    const siapa = (await tanda(env.ADMIN_SANDI, `dari:${req.headers.get('cf-connecting-ip') ?? ''}`)).slice(0, 32), benar = sama(await tanda(env.ADMIN_SANDI, sandi), await tanda(env.ADMIN_SANDI, env.ADMIN_SANDI))
    const hasil = await pusat(env).coba(siapa, benar)
    if (hasil !== 'boleh') return json({ salah: hasil === 'terkunci' ? 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' : 'Kata sandi salah.' }, hasil === 'terkunci' ? 429 : 401)
    const sampai = Math.floor(Date.now() / 1000) + LAMA_MASUK
    return json({ masuk: true }, 200, kue(url, `${sampai}.${await tanda(env.ADMIN_SANDI, `masuk:${sampai}`)}`, LAMA_MASUK))
  }
  if (apa === 'keluar' && req.method === 'POST') return json({ masuk: false }, 200, kue(url, '', 0))
  if (!await sudahMasuk(req, env)) return json({ salah: 'Masuk dulu.' }, 401)

  const q = url.searchParams
  if (apa === 'ruang') return json(await pusat(env).daftarRuang())
  if (apa === 'riwayat') { const s = Number(q.get('sebelum')); return json(await pusat(env).riwayat(GAME[q.get('game') ?? ''] ?? null, s > 0 ? s : null)) }
  if (apa === 'statistik') { const n = Number(q.get('hari')); return json(await pusat(env).statistik([7, 30, 90].includes(n) ? n : 7)) }
  if (apa === 'server') return json(await pemakaian(env))
  if (apa === 'ws') {   // menonton: soketnya menerima yang tampil di layar utama, tanpa bisa memberi perintah
    const [, jenis, kode] = L, asal = jenis === 'candi' ? env.RUANG_CANDI : jenis === 'petasan' ? env.RUANG_PETASAN : jenis === 'ruang' ? env.RUANG : null
    if (!asal || !/^[A-Z]{4}$/.test(kode ?? '')) return json({ salah: 'Alamat tidak ada' }, 404)
    const ke = new URL(url); ke.search = '?jenis=admin'
    return asal.getByName(kode).fetch(new Request(ke, req))
  }
  return json({ salah: 'Alamat tidak ada' }, 404)
}
