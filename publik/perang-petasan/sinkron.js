// Prediksi robot sendiri (HP) dan penghalusan robot lain (HP dan TV). Tanpa jaringan dan jam nyata.
import { gerak } from './aturan.js'

const DIAM = 0.05, LOMPAT = 1, TARIK = 0.2   // kotak, kotak, bagian selisih yang ditutup tiap keadaan server
const salin = r => ({ x: r.x, z: r.z, hadap: r.hadap })

/** jalankan(posisi, masukan, detik): satu langkah gerak. HP memberi yang memakai benda padat dan laju dari potret terakhir. */
export function buatPrediksi(awal, jalankan = gerak) {
  let r = salin(awal), terakhir = 0, selisih = 0, riwayat = [{ no: 0, m: { x: 0, z: 0 }, lama: 0 }]
  return {
    ubah(no, m) { riwayat.push({ no, m: { x: m.x, z: m.z }, lama: 0 }) },
    maju(dt) { const s = riwayat.at(-1); s.lama += dt; r = jalankan(r, s.m, dt); return salin(r) },
    /** Mulai dari posisi server, putar ulang yang belum dijalankannya, lalu dekati hasilnya. */
    terima(server, no, lama) {
      if (no < terakhir) return
      terakhir = no; riwayat = riwayat.filter(s => s.no >= no)
      // server lebih maju dari semua yang dikirim halaman ini (ronde kedua): mulai dari nomornya, dalam keadaan diam
      if (!riwayat.length) riwayat = [{ no, m: { x: 0, z: 0 }, lama }]
      let p = salin(server)
      for (const s of riwayat) { const d = s.no === no ? s.lama - lama : s.lama; if (d > 1e-9) p = jalankan(p, s.m, d) }
      selisih = Math.hypot(p.x - r.x, p.z - r.z)
      if (selisih > LOMPAT) r = p
      else if (selisih >= DIAM) r = { x: r.x + (p.x - r.x) * TARIK, z: r.z + (p.z - r.z) * TARIK, hadap: p.hadap }
    },
    robot: () => salin(r),
    koreksi: () => selisih,
  }
}

/** Simpan posisi dari server dan tampilkan `tunda` detik di belakangnya, supaya selalu ada dua titik untuk dihaluskan. */
export function buatJejak(tunda = 0.1) {
  const titik = []
  return {
    tambah(w, r) { titik.push({ w, ...salin(r) }); if (titik.length > 40) titik.shift() },
    di(w) {
      if (!titik.length) return null
      const t = w - tunda, i = titik.findIndex(p => p.w > t)
      if (i < 0) return salin(titik.at(-1))
      if (i === 0) return salin(titik[0])
      const a = titik[i - 1], b = titik[i], f = (t - a.w) / (b.w - a.w), putar = Math.atan2(Math.sin(b.hadap - a.hadap), Math.cos(b.hadap - a.hadap))
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, hadap: a.hadap + putar * f }
    },
  }
}

/** Perkiraan jam server dari jam setempat (detik). Pesan yang paling cepat sampai paling mendekati; turun pelan supaya bisa mengikuti bila sambungan berubah. */
export function buatJam() {
  let selisih = null
  return {
    terima(w, kini) { selisih = selisih === null ? w - kini : Math.max(selisih - 0.001, w - kini) },
    kini: kini => kini + (selisih ?? 0),
  }
}
