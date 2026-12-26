// Tombol layar penuh, dipakai TV dan HP. Disembunyikan di perangkat yang tidak mendukung (misalnya Safari di iPhone).
export function pasangLayarPenuh(tombol, sesudah = async () => {}, { bawaan = false } = {}) {
  const masuk = async () => { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await sesudah() }
  tombol.hidden = !document.fullscreenEnabled
  tombol.onclick = async () => {
    try { await (document.fullscreenElement ? document.exitFullscreen() : masuk()) } catch { /* ditolak peramban: tombol tetap ada untuk dicoba lagi */ }
  }
  // peramban hanya mengizinkan sesudah ada ketukan, jadi "sejak awal" berarti pada ketukan pertama; sekali saja
  let pernah = false
  if (bawaan && document.fullscreenEnabled) document.addEventListener('click', e => {
    if (!pernah && !document.fullscreenElement && !tombol.contains(e.target) && !e.target.closest?.('input, select, label')) masuk().catch(() => {})
  }, true)
  document.addEventListener('fullscreenchange', () => { pernah = true })
  document.addEventListener('fullscreenchange', () => tombol.setAttribute('aria-label', document.fullscreenElement ? 'Keluar dari layar penuh' : 'Layar penuh'))
}
