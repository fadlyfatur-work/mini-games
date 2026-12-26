// Layar muat papan: bilah kemajuan dengan persentase, dan karakter pilihan pemain yang muncul satu per satu.
// Bila papan belum siap setelah semua muncul, gerakan khas mereka diputar. Karakter memakai GIF supaya tetap
// bergerak saat halaman sibuk membuat papan 3D.
const ASET = './aset/karakter/', LATAR = '#BAE3F4'   // sama dengan latar GIF karakter, supaya menyatu
const GAYA = `
  #muat { position: fixed; inset: 0; z-index: 20; display: grid; align-content: center; justify-items: center; gap: clamp(10px, 2.4vh, 26px); background: ${LATAR}; color: #3A2A1E; font: 700 18px/1.4 Nunito, system-ui, sans-serif; transition: opacity .45s }
  #muat.selesai { opacity: 0; pointer-events: none }
  #muat h1 { font: 400 clamp(28px, 4.6vh, 48px)/1.1 "Lilita One", system-ui, sans-serif; margin: 0; text-align: center }
  #muat .regu { display: flex; justify-content: center; width: min(96vw, 1300px); min-height: min(38vh, calc(96vw / var(--n) * 1.133)) }
  #muat .regu > div { position: relative; flex: 0 1 calc(38vh / 1.133); aspect-ratio: 300 / 340; opacity: 0; animation: muncul .5s cubic-bezier(.3, 1.5, .6, 1) forwards; animation-delay: calc(.3s + var(--i) * .45s); will-change: transform, opacity }
  #muat .regu img { display: block; width: 100%; height: 100% }
  #muat .bilah { width: min(80vw, 560px); height: 26px; border: 3px solid #3A2A1E; border-radius: 13px; background: #FFF6E0; overflow: hidden }
  #muat .bilah i { display: block; height: 100%; background: #F2B632; transform-origin: 0 50%; transform: scaleX(0); transition: transform .4s; will-change: transform }
  #muat .persen { font: 400 30px/1 "Lilita One", system-ui, sans-serif; font-variant-numeric: tabular-nums }
  @keyframes muncul { from { opacity: 0; transform: translateY(40px) scale(.6) } to { opacity: 1; transform: none } }
  @media (max-width: 700px) { #muat .regu { flex-wrap: wrap } #muat .regu > div { flex-basis: 30vw } }
  @media (prefers-reduced-motion: reduce) { #muat .regu > div { animation: none; opacity: 1 } }`

export const NAMA = ['Pak RT', 'Mang Cilok', 'Pace Papua', 'Mbok Jamu', 'Uni Padang', 'Bang Ojek', 'Gek Penari', 'Bu Klotok', 'Mama Papeda', 'Bokem']   // urutan sama dengan karakter.js
const berkas = nama => nama.toLowerCase().replace(/ /g, '-')
// pemain: nama karakter menurut urutan giliran
export async function layarMuat(pemain) {
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches, gaya = document.createElement('style'); gaya.textContent = GAYA; document.head.append(gaya)
  const el = document.createElement('div'); el.id = 'muat'; el.style.setProperty('--n', pemain.length)
  el.innerHTML = `<h1>Menyiapkan papan</h1><div class="regu">${pemain.map((n, i) => `<div style="--i:${i}"><img alt="${n}" width="300" height="340" src="${ASET}${berkas(n)}/gerakan/${berkas(n)}-menunggu.webp"></div>`).join('')}</div>
    <div class="bilah" role="progressbar" aria-label="Kemajuan memuat papan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><div class="persen">0%</div>`
  document.body.append(el); const isi = el.querySelector('.bilah i'), persen = el.querySelector('.persen'), bilah = el.querySelector('.bilah'), mulai = performance.now(), hadir = 300 + pemain.length * 450 + 300
  await Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => 0)))
  // gerakan khas disiapkan lebih dulu, lalu dipasang setelah semua karakter muncul
  let khas = null; if (!diam) khas = setTimeout(async () => { for (const [i, img] of [...el.querySelectorAll('img')].entries()) { const b = new Image(300, 340); b.alt = pemain[i]; b.src = `${ASET}${berkas(pemain[i])}/gerakan/${berkas(pemain[i])}-gerakan-khas.webp`; b.decode().then(() => img.replaceWith(b), () => 0) } }, hadir)
  return {
    maju(p) { const n = Math.round(p); isi.style.transform = `scaleX(${p / 100})`; persen.textContent = n + '%'; bilah.setAttribute('aria-valuenow', n) },
    // semua karakter sempat muncul dulu, baru layar ditutup
    async selesai() { this.maju(100); const sisa = diam ? 0 : hadir - (performance.now() - mulai); await new Promise(r => setTimeout(r, Math.max(450, sisa))); clearTimeout(khas); el.classList.add('selesai'); setTimeout(() => { el.remove(); gaya.remove() }, 500) },
  }
}
