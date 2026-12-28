// Prediksi robot sendiri (HP) dan penghalusan robot lain (HP dan TV). Tanpa jaringan dan jam nyata.
import { gerak } from './aturan.js'

const LOMPAT = 1, HALUS = 0.1   // kotak; detik sampai sisa selisih tampilan tinggal sepertiga
const TUNDA_MIN = 0.1, TUNDA_MAKS = 0.3, PUTAR = 0.05   // detik
const salin = r => ({ x: r.x, z: r.z, hadap: r.hadap })

/** jalankan(posisi, masukan, detik): satu langkah gerak. HP memberi yang memakai benda padat dan laju dari potret terakhir. */
export function buatPrediksi(awal, jalankan = gerak) {
  let r = salin(awal), terakhir = 0, selisih = 0, geserX = 0, geserZ = 0, riwayat = [{ no: 0, m: { x: 0, z: 0 }, lama: 0 }]
  // yang tampil = posisi menurut aturan + sisa selisih yang menyusut, supaya koreksi tidak terlihat sebagai loncatan
  const tampil = () => ({ x: r.x + geserX, z: r.z + geserZ, hadap: r.hadap })
  return {
    ubah(no, m) { riwayat.push({ no, m: { x: m.x, z: m.z }, lama: 0 }) },
    maju(dt) {
      const s = riwayat.at(-1); s.lama += dt; r = jalankan(r, s.m, dt)
      const susut = Math.exp(-dt / HALUS); geserX *= susut; geserZ *= susut
      return tampil()
    },
    /** Mulai dari posisi server, putar ulang yang belum dijalankannya, dan pakai hasilnya sebagai posisi aturan. */
    terima(server, no, lama) {
      if (no < terakhir) return
      terakhir = no; riwayat = riwayat.filter(s => s.no >= no)
      // server lebih maju dari semua yang dikirim halaman ini (ronde kedua): mulai dari nomornya, dalam keadaan diam
      if (!riwayat.length) riwayat = [{ no, m: { x: 0, z: 0 }, lama }]
      let p = salin(server)
      for (const s of riwayat) { const d = s.no === no ? s.lama - lama : s.lama; if (d > 1e-9) p = jalankan(p, s.m, d) }
      selisih = Math.hypot(p.x - r.x, p.z - r.z)
      const dulu = tampil(); r = p; geserX = dulu.x - p.x; geserZ = dulu.z - p.z
      if (Math.hypot(geserX, geserZ) > LOMPAT) geserX = geserZ = 0
    },
    robot: tampil,
    koreksi: () => selisih,
  }
}

/** Simpan posisi dari server dan tampilkan `tunda` detik di belakangnya, supaya selalu ada dua titik untuk dihaluskan. */
export function buatJejak(tunda = 0.1) {
  const titik = []
  return {
    tambah(w, r) { titik.push({ w, ...salin(r) }); if (titik.length > 40) titik.shift() },
    di(w, lama = tunda) {
      if (!titik.length) return null
      const t = w - lama, i = titik.findIndex(p => p.w > t)
      if (i < 0) return salin(titik.at(-1))
      if (i === 0) return salin(titik[0])
      const a = titik[i - 1], b = titik[i], f = (t - a.w) / (b.w - a.w), putar = Math.atan2(Math.sin(b.hadap - a.hadap), Math.cos(b.hadap - a.hadap))
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, hadap: a.hadap + putar * f }
    },
  }
}

/** Perkiraan jam server dari jam setempat (detik). Pesan yang paling cepat sampai paling mendekati; turun pelan supaya bisa mengikuti bila sambungan berubah. */
export function buatJam() {
  let selisih = null, tunda = TUNDA_MIN, diukur = null
  const telat = []   // detik tiap pesan tiba di belakang yang paling cepat
  return {
    terima(w, kini) {
      selisih = selisih === null ? w - kini : Math.max(selisih - 0.001, w - kini)
      telat.push(kini + selisih - w); if (telat.length > 400) telat.shift()
    },
    kini: kini => kini + (selisih ?? 0),
    /** Seberapa jauh di belakang robot lain ditampilkan: mengikuti ketidakrataan sambungan, berubah pelan supaya tidak meloncat. */
    tunda(kini) {
      if (telat.length) {
        const urut = [...telat].sort((a, b) => a - b), mau = Math.min(TUNDA_MAKS, Math.max(TUNDA_MIN, urut[Math.floor(0.98 * (urut.length - 1))] + 0.08))
        const dt = diukur === null ? 0 : Math.max(0, kini - diukur)
        tunda += Math.max(-dt * 0.01, Math.min(dt * 0.25, mau - tunda))   // cepat menambah, lambat mengurangi
      }
      diukur = kini
      return tunda
    },
  }
}

/** Arah hadap yang ditampilkan mendekati arah sebenarnya dalam kira-kira sepersepuluh detik. */
export function putarHalus(tampil, tujuan, dt) {
  return tampil + Math.atan2(Math.sin(tujuan - tampil), Math.cos(tujuan - tampil)) * (1 - Math.exp(-dt / PUTAR))
}
