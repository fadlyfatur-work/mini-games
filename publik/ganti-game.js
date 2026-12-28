// Ganti game di lobi ketua: satu tombol ikon, pilihan gamenya muncul setelah diketuk.
import { GAME_PINDAH } from '/sambungan.js'

export const IKON_GAME = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M7 6h10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.3 2.1L14.5 15h-5l-1.2 1.6A3.5 3.5 0 0 1 2 14.500V11a5 5 0 0 1 5-5Zm0 3v1.500H5.500V12H7v1.500h1.500V12H10v-1.500H8.500V9H7Zm8.500.700a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400Zm2.800 2.300a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400Z"/></svg>'

/** Daftar game selain `dari`. `kelas` menyamakan tombol pilihan dengan gaya halaman; pilih(id) dipanggil bila satu dipilih. */
export function bukaPilihGame(dari, pilih, kelas = '') {
  if (document.getElementById('ganti-game')) return
  const d = document.createElement('dialog'); d.id = 'ganti-game'; d.setAttribute('aria-labelledby', 'ganti-game-judul')
  const tombol = (nilai, teks) => `<button class="${kelas}" value="${nilai}">${teks}</button>`
  d.innerHTML = `<form method="dialog"><h2 id="ganti-game-judul">Ganti game</h2><p>Layar dan semua HP ikut pindah. Kode ruang tetap.</p>${Object.entries(GAME_PINDAH).filter(([id]) => id !== dari).map(([id, g]) => tombol(id, g.nama)).join('')}${tombol('', 'Batal')}</form>`
  d.onclose = () => { d.remove(); if (d.returnValue) pilih(d.returnValue) }
  document.body.append(d); d.showModal()
}
