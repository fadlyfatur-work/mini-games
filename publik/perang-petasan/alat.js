// Tombol layar penuh, dipakai TV dan HP. Disembunyikan di perangkat yang tidak mendukung (misalnya Safari di iPhone).
export function pasangLayarPenuh(tombol, sesudah = async () => {}) {
  tombol.hidden = !document.fullscreenEnabled
  tombol.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await sesudah() }
    } catch { /* ditolak peramban: tombol tetap ada untuk dicoba lagi */ }
  }
  document.addEventListener('fullscreenchange', () => tombol.setAttribute('aria-label', document.fullscreenElement ? 'Keluar dari layar penuh' : 'Layar penuh'))
}
