import type { RuangCandi } from './adu-candi/ruang.ts'
import type { Ruang } from './ruang.ts'
import type { RuangPetasan } from './petasan/ruang.ts'
import { admin, aman } from './admin/admin.ts'
import { pusat } from './admin/potret.ts'
import type { Pusat } from './admin/pusat.ts'
export { RuangCandi } from './adu-candi/ruang.ts'
export { Ruang } from './ruang.ts'
export { RuangPetasan } from './petasan/ruang.ts'
export { Pusat } from './admin/pusat.ts'

export interface Env {
  PUSAT: DurableObjectNamespace<Pusat>; VERSI: WorkerVersionMetadata
  ADMIN_SANDI?: string; CF_AKUN?: string; CF_TOKEN?: string   // rahasia, dipasang dengan `wrangler secret put`; lihat docs/rancangan-admin.md
  CF_ALAMAT?: string   // hanya untuk uji
  RUANG: DurableObjectNamespace<Ruang>; RUANG_CANDI: DurableObjectNamespace<RuangCandi>; RUANG_PETASAN: DurableObjectNamespace<RuangPetasan>; ASSETS: Fetcher; PETASAN_DURASI?: string; RUANG_BASI?: string   // hanya untuk uji
}

const HURUF = 'ABCDEFGHJKLMNPRSTUVWXY'   // tanpa I, O, Q, Z supaya tidak tertukar dengan 1, 0, dan 2
const kodeBaru = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => HURUF[n % HURUF.length]).join('')
const json = (isi: unknown, status = 200) => Response.json(isi, { status, headers: { 'cache-control': 'no-store' } })

/** Untuk pemantau: 200 bila server dan penyimpanannya menjawab, 503 bila tidak. */
async function kesehatan(env: Env) {
  const mulai = Date.now(), simpanan = await Promise.race([pusat(env).sehat().catch(() => false), new Promise<false>(r => setTimeout(() => r(false), 3000))])
  return json({ status: simpanan ? 'ok' : 'gangguan', server: 'ok', simpanan: simpanan ? 'ok' : 'gangguan', milidetik: Date.now() - mulai, versi: env.VERSI.id, waktu: new Date().toISOString() }, simpanan ? 200 : 503)
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), [, awal, a, b, c, d] = url.pathname.split('/')
    if (awal === 'adu-candi') return env.ASSETS.fetch(new URL(a === 'gabung' ? '/adu-candi/hp' : '/adu-candi/', url))
    if (awal === 'gabung') return env.ASSETS.fetch(new URL('/hp', url))
    if (awal === 'layar' || awal === 'nonton') return env.ASSETS.fetch(new URL('/', url))
    if (awal === 'perang-petasan' && a === 'gabung') return env.ASSETS.fetch(new URL('/perang-petasan/hp', url))
    if (awal === 'admin') {
      if (!aman(url)) { url.protocol = 'https:'; return Response.redirect(url.href, 301) }
      const r = await env.ASSETS.fetch(new URL('/admin/', url)), h = new Headers(r.headers); h.set('content-security-policy', "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"); h.set('x-robots-tag', 'noindex'); return new Response(r.body, { status: r.status, headers: h })
    }
    if (awal === 'api' && a === 'health') return kesehatan(env)
    if (awal !== 'api' || (a !== 'admin' && a !== 'kunjung' && a !== 'ruang' && a !== 'candi' && a !== 'petasan')) return json({ salah: 'Alamat tidak ada' }, 404)
    // situs lain tidak boleh memakai server ini lewat peramban pemain
    const asal = req.headers.get('origin'); if (asal && new URL(asal).host !== url.host) return json({ salah: 'Asal tidak dikenal' }, 403)
    if (a === 'admin') return admin(req, env, url, [b, c, d])
    if (a === 'kunjung') {
      if (req.method !== 'POST') return json({ salah: 'Alamat tidak ada' }, 404)
      await pusat(env).kunjung(url.searchParams.has('baru'), url.searchParams.has('hp')); return new Response(null, { status: 204 })
    }
    const ruangan = a === 'candi' ? env.RUANG_CANDI : a === 'petasan' ? env.RUANG_PETASAN : env.RUANG
    if (!b && req.method === 'POST') {
      for (let i = 0; i < 6; i++) { const kode = kodeBaru(), kunci = await ruangan.getByName(kode).buat(kode); if (kunci) return json({ kode, kunci }) }
      return json({ salah: 'Ruang belum bisa dibuat. Coba lagi.' }, 503)
    }
    const kode = b?.toUpperCase() ?? ''; if (!/^[A-Z]{4}$/.test(kode)) return json({ salah: 'Kode terdiri dari 4 huruf' }, 400)
    const ruang = ruangan.getByName(kode)
    if (c === 'ws') return url.searchParams.get('jenis') === 'admin' ? json({ salah: 'Alamat tidak ada' }, 404) : ruang.fetch(req)   // menonton sebagai admin hanya lewat /api/admin
    return json({ ada: await ruang.ada() })
  },
} satisfies ExportedHandler<Env>
