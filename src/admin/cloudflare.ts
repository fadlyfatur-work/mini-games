// Pemakaian dan kinerja server menurut Cloudflare sendiri (GraphQL Analytics API). Perlu CF_AKUN dan CF_TOKEN.
import type { Env } from '../worker.ts'

const SKRIP = 'mini-games'
/** Batas harian paket gratis, kecuali simpanan yang dihitung keseluruhan. Direset 00.00 UTC. */
export const BATAS = { permintaan: 100_000, ruang: 100_000, durasi: 13_000, tulis: 100_000, baca: 5_000_000, simpanan: 5e9 }

type Kelompok = { sum?: Record<string, number>; max?: Record<string, number>; quantiles?: Record<string, number>; dimensions?: Record<string, string> }
type Balasan = { data?: { viewer?: { accounts?: Record<string, Kelompok[]>[] } } | null; errors?: { message: string }[] | null }

// satu permintaan untuk satu kumpulan data, supaya kumpulan yang bermasalah tidak menggagalkan yang lain
const TANYA = {
  // batas gratis berlaku untuk seluruh akun, jadi tidak disaring per skrip
  akun: 'workersInvocationsAdaptive(limit: 1, filter: { date: $hari }) { sum { requests } }',
  kerja: 'workersInvocationsAdaptive(limit: 1, filter: { date: $hari, scriptName: $skrip }) { sum { requests errors } quantiles { cpuTimeP50 cpuTimeP99 } }',
  ruang: 'durableObjectsInvocationsAdaptiveGroups(limit: 1, filter: { date: $hari }) { sum { requests errors } }',
  jalan: 'durableObjectsPeriodicGroups(limit: 1, filter: { date: $hari }) { sum { duration rowsRead rowsWritten } }',
  simpanan: 'durableObjectsSqlStorageGroups(limit: 1000, filter: { date_geq: $kemarin }, orderBy: [datetimeHour_DESC]) { max { storedBytes } dimensions { namespaceId datetimeHour } }',
}
export type Nama = keyof typeof TANYA

async function tanya(env: Env, nama: Nama, hari: string, kemarin: string): Promise<Kelompok[]> {
  const pakai = TANYA[nama], variabel = { akun: env.CF_AKUN, hari, kemarin, skrip: SKRIP }
  const tipe = ['$akun: string', ...(pakai.includes('$hari') ? ['$hari: Date'] : []), ...(pakai.includes('$kemarin') ? ['$kemarin: Date'] : []), ...(pakai.includes('$skrip') ? ['$skrip: string'] : [])].join(', ')
  const r = await fetch(env.CF_ALAMAT ?? 'https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { authorization: `Bearer ${env.CF_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ query: `query (${tipe}) { viewer { accounts(filter: { accountTag: $akun }) { ${pakai} } } }`, variables: variabel }), signal: AbortSignal.timeout(10_000) })
  if (r.status === 401 || r.status === 403) throw new Error('Token ditolak Cloudflare. Periksa CF_TOKEN dan izinnya.')
  const b = await r.json<Balasan>().catch(() => null)
  if (b?.errors?.length) throw new Error(b.errors[0].message)
  const akun = b?.data?.viewer?.accounts?.[0]; if (!r.ok || !akun) throw new Error(r.ok ? 'Akun tidak ditemukan. Periksa CF_AKUN.' : `Cloudflare menjawab ${r.status}`)
  return Object.values(akun)[0] ?? []
}

export async function pemakaian(env: Env) {
  if (!env.CF_AKUN || !env.CF_TOKEN) return { siap: false as const }
  const kini = Date.now(), hari = new Date(kini).toISOString().slice(0, 10), kemarin = new Date(kini - 86400_000).toISOString().slice(0, 10), salah: Partial<Record<Nama, string>> = {}
  const [akun, kerja, ruang, jalan, simpanan] = await Promise.all((['akun', 'kerja', 'ruang', 'jalan', 'simpanan'] as const).map(n => tanya(env, n, hari, kemarin).catch((e: Error) => { salah[n] = e.message; return null })))
  const jumlah = (L: Kelompok[] | null, k: string) => L && L.reduce((a, g) => a + (g.sum?.[k] ?? 0), 0)
  let isi: number | null = null
  if (simpanan) { const baru = new Map<string, number>(); for (const g of simpanan) { const n = g.dimensions?.namespaceId ?? ''; if (!baru.has(n)) baru.set(n, g.max?.storedBytes ?? 0) } isi = [...baru.values()].reduce((a, b) => a + b, 0) }   // baris terbaru tiap jenis ruang
  return {
    siap: true as const, pada: kini, batas: BATAS, salah,
    permintaan: jumlah(akun, 'requests'), ruang: jumlah(ruang, 'requests'), durasi: jumlah(jalan, 'duration'), baca: jumlah(jalan, 'rowsRead'), tulis: jumlah(jalan, 'rowsWritten'), simpanan: isi,
    kinerja: kerja && { permintaan: jumlah(kerja, 'requests')!, galat: jumlah(kerja, 'errors')!, galatRuang: jumlah(ruang, 'errors'), cpu50: kerja[0]?.quantiles?.cpuTimeP50 ?? null, cpu99: kerja[0]?.quantiles?.cpuTimeP99 ?? null },   // mikrodetik
  }
}
