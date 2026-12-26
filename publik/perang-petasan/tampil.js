// Memilih gerakan yang ditampilkan untuk satu robot, dari keadaannya dan kejadian yang baru lewat. Tanpa gambar dan jam nyata.
import { GERAK } from './animasi.js'

export const LAMA_GUGUR = 2   // detik rebah di tempat gugur, sebelum pindah ke pinggir
const AKSI = ['taruh', 'lempar', 'tendang', 'ambil', 'pisang']
const LAMA_SKILL = { tameng: 0.8, gelombang: GERAK.gelombang.lama, pancing: GERAK.pancing.lama, klon: 0.6 }

/** baruSaja: waktu kejadian terakhir per jenis, skill {nama, w}, dan jalan (boleh benar). w: waktu server sekarang (detik). */
export function pilihGerak(R, baruSaja, w) {
  const sejak = k => w - (baruSaja[k] ?? -Infinity), masih = (k, lama) => sejak(k) < lama
  const g = (nama, t) => ({ nama, t: Math.max(0, t) })
  if (baruSaja.menang !== undefined && R.hidup) return g('menang', sejak('menang'))
  if (!R.hidup) {
    if (masih('gugur', LAMA_GUGUR)) return g('gugur', sejak('gugur'))
    if (masih('pisang', GERAK.pisang.lama)) return g('pisang', sejak('pisang'))
    return g(baruSaja.jalan ? 'jalan' : 'diam', w)
  }
  for (const nama of ['ditarik', 'terpeleset', 'kena']) if (masih(nama, GERAK[nama].lama)) return g(nama, sejak(nama))
  if (R.lari > 0) return g('kebal', GERAK.kebal.lama - R.lari)
  if (R.pulih > 0) return g('pulih', 2 - R.pulih)
  if (masih('pulih', 0.55)) return g('pulih', 2.05 + sejak('pulih'))
  if (masih('tukar', 1.45)) return g('klon', 2.95 + sejak('tukar'))
  const s = baruSaja.skill
  if (s && w - s.w < (LAMA_SKILL[s.nama] ?? 0)) return g(s.nama, w - s.w)
  const aksi = AKSI.filter(k => masih(k, GERAK[k].lama)).sort((a, b) => sejak(a) - sejak(b))[0]
  if (aksi) return g(aksi, sejak(aksi))
  if (R.lambat > 0) return g('lambat', w)
  return g(baruSaja.jalan ? 'jalan' : 'diam', w)
}
