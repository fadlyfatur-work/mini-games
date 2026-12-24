// Jam permainan di layar utama dan HP. Berhenti selama jeda dan selama hitungan mundur sesudahnya, jadi semua sisa waktu ikut berhenti.
let henti = null, geser = 0, sampai = 0, pewaktu = 0
export const kini = () => henti ?? performance.now() - geser
export const jam = {
  get beku() { return henti !== null }
  /** Sisa hitungan mundur setelah jeda, dalam milidetik. */
  , get sisa() { return sampai ? Math.max(1, sampai - performance.now()) : 0 }
  /** Mengikuti pesan ruang: jeda = sedang dijeda, hitung = sisa hitungan mundur. lepas dipanggil saat jam berjalan lagi. */
  , atur(jeda, hitung, lepas) {
    clearTimeout(pewaktu); if ((jeda || hitung > 0) && henti === null) henti = kini()
    sampai = !jeda && hitung > 0 ? performance.now() + hitung : 0; if (jeda || henti === null) return
    const jalan = () => { geser = performance.now() - henti; henti = null; sampai = 0; lepas() }; if (sampai) pewaktu = setTimeout(jalan, hitung); else jalan()
  }
}
/** Seperti setTimeout, tetapi memakai jam permainan. */
export function nanti(ms, f) { const s = kini() + ms, j = setInterval(() => { if (kini() >= s) { clearInterval(j); f() } }, 100) }
