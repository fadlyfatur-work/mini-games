import type { Mode } from './papan.ts'

export type Kartu = 'tersandung' | 'ketiduran' | 'kerbau' | 'pulang' | 'payung' | 'cermin' | 'penawar' | 'sepeda' | 'ojek' | 'kereta' | 'pintas' | 'tukar' | 'dobel' | 'duadadu' | 'rebut' | 'intip' | 'teleport' | Bencana
export type Bencana = 'longsor' | 'gempa' | 'beliung' | 'pandemi'

export const TAHAN: Kartu[] = ['payung', 'cermin', 'penawar']
/** Terjadi begitu kotaknya dibuka: tidak pernah dipegang, dipilih, atau ditahan. */
export const BENCANA: Bencana[] = ['longsor', 'gempa', 'beliung', 'pandemi']
export const BERSASARAN: Kartu[] = ['tersandung', 'ketiduran', 'pulang', 'rebut', 'teleport', 'intip']
export const PENGALI: Partial<Record<Kartu, number>> = { sepeda: 2, ojek: 4, kereta: 5 }
/** Makin sering kartu keluar, makin ringan akibatnya. Label di data.js mengikuti tingkat ini. */
export const TINGKAT: [string, Kartu[]][] = [
  ['Umum', ['tersandung', 'payung', 'penawar', 'sepeda', 'dobel', 'intip']],
  ['Jarang', ['ketiduran', 'cermin', 'pintas', 'tukar', 'rebut', 'duadadu']],
  ['Langka', ['kerbau', 'ojek']],
  ['Sangat langka', ['pulang']],
  ['Super langka', ['kereta', 'teleport', ...BENCANA]],
]
// Bobot tiap kartu, urut menurut TINGKAT, dengan pengecualian per kartu. Jumlahnya tidak perlu 100: yang dipakai perbandingannya. Dua Dadu hanya ada di gelut.
const BOBOT: Record<Mode, { tingkat: number[]; kartu: Partial<Record<Kartu, number>> }> = {
  santai: { tingkat: [20, 5, 3, 2.5, 1], kartu: { kerbau: 5, kereta: 0.5, teleport: 0.5 } },
  gelut: { tingkat: [12, 8, 4, 1, 2.5], kartu: { duadadu: 5.5, kerbau: 5 } },
}
function daftar(mode: Mode) {
  const { tingkat, kartu } = BOBOT[mode], L = TINGKAT.flatMap(([, L], i) => L.filter(k => k !== 'duadadu' || mode === 'gelut').map((k): [Kartu, number] => [k, kartu[k] ?? tingkat[i]]))
  const jumlah = L.reduce((n, [, b]) => n + b, 0); return L.map(([k, b]): [Kartu, number] => [k, b / jumlah * 100])
}
/** Peluang tiap kartu dalam persen. */
export const PELUANG: Record<Mode, [Kartu, number][]> = { santai: daftar('santai'), gelut: daftar('gelut') }

/** Kerbau Lepas: sejauh mana kerbau berlari, dan berapa petak yang tertabrak terpental mundur. Teks kartunya di aturKartu() di publik/ular-tangga/data.js. */
export const KERBAU: Record<Mode, { jarak: number; mundur: [number, number] }> = { santai: { jarak: 30, mundur: [3, 6] }, gelut: { jarak: 40, mundur: [5, 15] } }

export const SUPER_LANGKA = TINGKAT.at(-1)![1]
/** Kartu super langka yang paling sedikit sudah keluar begitu pemain terdepan melewati bagian papan ini. Yang kurang diambil di kotak berikutnya. */
const JATAH: Record<Mode, number[]> = { santai: [], gelut: [0.2, 0.45] }
export const wajibLangka = (mode: Mode, maju: number, keluar: number) => JATAH[mode].filter(n => maju >= n).length > keluar

export function ambilKartu(mode: Mode, acak: () => number, hanya?: Kartu[]): Kartu {
  const L = hanya ? PELUANG[mode].filter(([k]) => hanya.includes(k)) : PELUANG[mode]; let r = acak() * L.reduce((n, [, p]) => n + p, 0)
  for (const [id, persen] of L) if ((r -= persen) < 0) return id
  return L[0][0]
}
