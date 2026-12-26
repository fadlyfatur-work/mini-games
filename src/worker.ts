import type { RuangCandi } from './adu-candi/ruang.ts'
import type { Ruang } from './ruang.ts'
import type { RuangPetasan } from './petasan/ruang.ts'
export { RuangCandi } from './adu-candi/ruang.ts'
export { Ruang } from './ruang.ts'
export { RuangPetasan } from './petasan/ruang.ts'

export interface Env { RUANG: DurableObjectNamespace<Ruang>; RUANG_CANDI: DurableObjectNamespace<RuangCandi>; RUANG_PETASAN: DurableObjectNamespace<RuangPetasan>; ASSETS: Fetcher; PETASAN_DURASI?: string /* hanya untuk uji */ }

const HURUF = 'ABCDEFGHJKLMNPRSTUVWXY'   // tanpa I, O, Q, Z supaya tidak tertukar dengan 1, 0, dan 2
const kodeBaru = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => HURUF[n % HURUF.length]).join('')
const json = (isi: unknown, status = 200) => Response.json(isi, { status, headers: { 'cache-control': 'no-store' } })

export default {
  async fetch(req, env) {
    const url = new URL(req.url), [, awal, a, b, c] = url.pathname.split('/')
    if (awal === 'adu-candi') return env.ASSETS.fetch(new URL(a === 'gabung' ? '/adu-candi/hp' : '/adu-candi/', url))
    if (awal === 'gabung') return env.ASSETS.fetch(new URL('/hp', url))
    if (awal === 'layar' || awal === 'nonton') return env.ASSETS.fetch(new URL('/', url))
    if (awal === 'perang-petasan' && a === 'gabung') return env.ASSETS.fetch(new URL('/perang-petasan/hp', url))
    if (awal !== 'api' || (a !== 'ruang' && a !== 'candi' && a !== 'petasan')) return json({ salah: 'Alamat tidak ada' }, 404)
    // situs lain tidak boleh memakai server ini lewat peramban pemain
    const asal = req.headers.get('origin'); if (asal && new URL(asal).host !== url.host) return json({ salah: 'Asal tidak dikenal' }, 403)
    const ruangan = a === 'candi' ? env.RUANG_CANDI : a === 'petasan' ? env.RUANG_PETASAN : env.RUANG
    if (!b && req.method === 'POST') {
      for (let i = 0; i < 6; i++) { const kode = kodeBaru(), kunci = await ruangan.getByName(kode).buat(kode); if (kunci) return json({ kode, kunci }) }
      return json({ salah: 'Ruang belum bisa dibuat. Coba lagi.' }, 503)
    }
    const kode = b?.toUpperCase() ?? ''; if (!/^[A-Z]{4}$/.test(kode)) return json({ salah: 'Kode terdiri dari 4 huruf' }, 400)
    const ruang = ruangan.getByName(kode)
    if (c === 'ws') return ruang.fetch(req)
    return json({ ada: await ruang.ada() })
  },
} satisfies ExportedHandler<Env>
