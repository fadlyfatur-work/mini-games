// Suara Adu Candi, semuanya disintesis di peramban: tanpa berkas dan tanpa pustaka.
// TV memutar musik dan efek besar. HP hanya membunyikan kejadian miliknya sendiri.
import { gambarIkon } from './gambar.js'
import { simpanan } from '/sambungan.js'

const hz = m => 440 * 2 ** ((m - 69) / 12)
// tangga nada mirip pelog: D, Es, F, A, Bes, lalu satu oktaf di atasnya
const PELOG = [62, 63, 65, 69, 70, 74, 75, 77, 81, 82]

// ---------- alat ----------
function selubung(x, keluar, t, lama, kuat, serang = .004) {
  const g = x.createGain()
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kuat, t + serang); g.gain.exponentialRampToValueAtTime(.0001, t + lama)
  g.connect(keluar); return g
}
function nada(x, keluar, t, f, lama, { bentuk = 'square', kuat = .2, ke, serang } = {}) {
  const o = x.createOscillator(); o.type = bentuk; o.frequency.setValueAtTime(f, t); if (ke) o.frequency.exponentialRampToValueAtTime(ke, t + lama)
  o.connect(selubung(x, keluar, t, lama, kuat, serang)); o.start(t); o.stop(t + lama + .02)
}
function derau(x, keluar, t, lama, { kuat = .3, f = 1000, ke, jenis = 'lowpass', serang } = {}) {
  const isi = x.createBuffer(1, Math.ceil(x.sampleRate * lama), x.sampleRate), d = isi.getChannelData(0)
  for (let i = 0, n = 7; i < d.length; i++) { n = n * 16807 % 2147483647; d[i] = n / 1073741824 - 1 }
  const s = x.createBufferSource(), w = x.createBiquadFilter(); s.buffer = isi; w.type = jenis; w.frequency.setValueAtTime(f, t); if (ke) w.frequency.exponentialRampToValueAtTime(ke, t + lama)
  s.connect(w).connect(selubung(x, keluar, t, lama, kuat, serang)); s.start(t)
}
// bilah gamelan: nada dasar ditambah satu nada tak selaras yang cepat luruh
function saron(x, k, t, m, lama = .5, kuat = .16) { nada(x, k, t, hz(m), lama, { bentuk: 'triangle', kuat }); nada(x, k, t, hz(m) * 2.76, lama * .3, { bentuk: 'sine', kuat: kuat * .45 }) }
// gong: dua nada rendah yang sedikit selisih supaya berdengung
function gong(x, k, t, kuat = .4, lama = 2) { nada(x, k, t, 98, lama, { bentuk: 'sine', kuat }); nada(x, k, t, 99.6, lama, { bentuk: 'sine', kuat: kuat * .6 }); nada(x, k, t, 201, lama * .4, { bentuk: 'triangle', kuat: kuat * .25 }) }
function kendang(x, k, t, tinggi = 180, kuat = .35) { nada(x, k, t, tinggi, .14, { bentuk: 'sine', kuat, ke: tinggi * .45 }); derau(x, k, t, .04, { kuat: kuat * .35, f: 2500 }) }
const deret = (x, k, t, daftar, jarak, lama, kuat) => daftar.forEach((n, i) => saron(x, k, t + i * jarak, PELOG[n], lama, kuat))

// suara mulut: nada dasar gergaji lewat beberapa penapis formant, dengan tinggi nada yang mengikuti jalur
function vokal(x, keluar, t, lama, jalur, formant, kuat) {
  const o = x.createOscillator(), g = x.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(jalur[0], t)
  jalur.slice(1).forEach((f, i) => o.frequency.linearRampToValueAtTime(f, t + lama * (i + 1) / (jalur.length - 1)))
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kuat, t + .02); g.gain.setValueAtTime(kuat, t + lama * .55); g.gain.exponentialRampToValueAtTime(.0001, t + lama)
  for (const [f, q, k] of formant) { const b = x.createBiquadFilter(), p = x.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; p.gain.value = k; o.connect(b).connect(p).connect(g) }
  g.connect(keluar); o.start(t); o.stop(t + lama + .02)
}
// tawa penjahat: "mu... ha ha ha ha ha, haaaa" sangat rendah, serak, bergema seperti di gua
const HA = [[600, 5, 1], [950, 7, .7], [2300, 10, .25]], DADA = [[220, 1.5, 1]]
function tawa(x, keluar, t) {
  const serak = x.createGain(), getar = x.createOscillator(), dalam = x.createGain(), gema = x.createDelay(1), balik = x.createGain()
  getar.frequency.value = 31; dalam.gain.value = .3; getar.connect(dalam).connect(serak.gain); getar.start(t); getar.stop(t + 3.6)
  serak.connect(keluar); gema.delayTime.value = .19; balik.gain.value = .16; serak.connect(gema).connect(balik).connect(keluar)
  for (const [kapan, lama, f] of [[0, .36, 72], [.55, .17, 112], [.81, .17, 105], [1.07, .17, 98], [1.33, .17, 92], [1.59, .18, 86], [1.86, .2, 80], [2.15, 1.15, 90]]) {
    derau(x, serak, t + kapan, .07, { kuat: .14, f: 1300, jenis: 'bandpass' })
    vokal(x, serak, t + kapan + .03, lama, [f * 1.15, f, f * .76], HA, 1.3)
    vokal(x, serak, t + kapan + .03, lama, [f * .575, f * .5, f * .38], DADA, .55)
  }
}

// ---------- efek ----------
export const EFEK = {
  // HP: pendek
  taruh: (x, k, t) => { nada(x, k, t, 420, .07, { bentuk: 'triangle', kuat: .4, ke: 180 }); derau(x, k, t, .03, { kuat: .15, f: 1800 }) },
  garis: (x, k, t) => deret(x, k, t, [3, 5, 8], .07, .3, .28),
  kena: (x, k, t) => { nada(x, k, t, 160, .3, { bentuk: 'sawtooth', kuat: .3, ke: 55 }); derau(x, k, t, .18, { kuat: .35, f: 900, ke: 200 }) },
  waktu: (x, k, t) => nada(x, k, t, 990, .09, { kuat: .16 }),
  nyawa: (x, k, t) => { for (const i of [0, .24]) nada(x, k, t + i, 95, .2, { bentuk: 'sine', kuat: .7, ke: 45 }); deret(x, k, t + .5, [6, 4, 2, 0], .12, .35, .24) },
  pulih: (x, k, t) => deret(x, k, t, [2, 4, 6, 8], .09, .45, .26),
  // TV: besar
  hitung: (x, k, t) => saron(x, k, t, PELOG[3], .4, .35),
  mulai: (x, k, t) => { gong(x, k, t, .45, 1.6); saron(x, k, t, PELOG[5], .8, .25) },
  // TV: power up, satu bunyi khas per karakter (namanya sama dengan adegannya)
  // Bandung Bondowoso: arwah jin melolong naik berbarengan dengan angin
  'skill-pasukan-jin': (x, k, t) => { for (let i = 0; i < 5; i++) for (const s of [1, 1.035]) nada(x, k, t + i * .14, (210 + i * 85) * s, 1.1, { bentuk: 'sine', kuat: .15, ke: (210 + i * 85) * s * 2.1, serang: .45 }); derau(x, k, t, 1.6, { kuat: .5, f: 350, ke: 3200, jenis: 'bandpass', serang: .9 }) },
  // Roro Jonggrang: ayam jantan berkokok, "ku-ku-ru-yuuuk"
  'skill-kokok-palsu': (x, k, t) => { for (const [kapan, lama, jalur] of [[0, .13, [480, 620]], [.19, .12, [560, 700]], [.37, .14, [640, 800]], [.58, .85, [720, 1100, 1040, 620]]]) vokal(x, k, t + kapan, lama, jalur, [[1200, 4, 1], [2400, 6, .7]], .8) },
  // Gajah Mada: sangkakala perang dua nada lalu dentang perisai perunggu
  'skill-sumpah-palapa': (x, k, t) => { for (const s of [1, 1.008]) { vokal(x, k, t, .34, [147 * s, 147 * s], [[520, 1.2, 1], [1250, 3, .5]], .38); vokal(x, k, t + .38, .95, [220 * s, 220 * s], [[620, 1.2, 1], [1500, 3, .5]], .42) } for (const f of [523, 1242, 2011]) nada(x, k, t + 1.35, f, .8, { bentuk: 'triangle', kuat: .14 }) },
  // Ratu Shima: tiga ketukan palu kayu lalu lonceng hukum
  'skill-hukum-kalingga': (x, k, t) => { for (let i = 0; i < 3; i++) { nada(x, k, t + i * .3, 330, .1, { bentuk: 'triangle', kuat: .55, ke: 190 }); derau(x, k, t + i * .3, .06, { kuat: .35, f: 900, jenis: 'bandpass' }) } for (const [f, kuat] of [[880, .28], [1763, .14], [2640, .08]]) nada(x, k, t + .95, f, 1.5, { bentuk: 'sine', kuat }) },
  // Ken Arok: keris dicabut, berdenting, lalu menusuk
  'skill-keris-gandring': (x, k, t) => { derau(x, k, t, .55, { kuat: .28, f: 1400, ke: 9000, jenis: 'highpass', serang: .4 }); for (const f of [2637, 3903, 5274]) nada(x, k, t + .5, f, .9, { bentuk: 'sine', kuat: .11 }); nada(x, k, t + 1.25, 240, .3, { bentuk: 'sawtooth', kuat: .4, ke: 42 }); derau(x, k, t + 1.25, .14, { kuat: .45, f: 700 }) },
  // Gunadharma: tatah mengetuk batu, lalu nada naik seperti rancangan yang jadi
  'skill-cetak-biru': (x, k, t) => { for (let i = 0; i < 4; i++) { nada(x, k, t + i * .12, 1850, .035, { kuat: .3 }); derau(x, k, t + i * .12, .03, { kuat: .25, f: 3500, jenis: 'highpass' }) } [74, 79, 81, 86, 91].forEach((m, i) => nada(x, k, t + .55 + i * .1, hz(m), .09, { kuat: .14 })); saron(x, k, t + 1.08, 86, 1.1, .3) },
  gunung: (x, k, t) => { derau(x, k, t, 1.6, { kuat: .5, f: 180, ke: 700, serang: .5 }); nada(x, k, t + .6, 110, 1, { bentuk: 'sine', kuat: .5, ke: 35 }) },
  gempa: (x, k, t) => { for (let i = 0; i < 12; i++) derau(x, k, t + i * .1, .12, { kuat: i % 2 ? .25 : .5, f: 220 }); nada(x, k, t, 55, 1.3, { bentuk: 'sine', kuat: .4 }) },
  banjir: (x, k, t) => { derau(x, k, t, 1.5, { kuat: .4, f: 300, ke: 2400, jenis: 'bandpass', serang: .6 }); derau(x, k, t + .5, 1, { kuat: .25, f: 900, serang: .3 }) },
  buto: (x, k, t) => { for (let i = 0; i < 3; i++) { kendang(x, k, t + i * .34, 120, .6); nada(x, k, t + i * .34, 70, .3, { bentuk: 'sawtooth', kuat: .2, ke: 48 }) } },
  santet: (x, k, t) => { nada(x, k, t, 740, 1.4, { bentuk: 'sine', kuat: .18, ke: 260, serang: .3 }); nada(x, k, t, 752, 1.4, { bentuk: 'sine', kuat: .18, ke: 255, serang: .3 }); nada(x, k, t, 196, 1.4, { bentuk: 'triangle', kuat: .15, serang: .5 }) },
  kala: (x, k, t) => { gong(x, k, t, .5, .9); derau(x, k, t, .8, { kuat: .28, f: 900, ke: 70 }); tawa(x, k, t + .75) },
  genderang: (x, k, t) => { for (let i = 0; i < 10; i++) kendang(x, k, t + i * (.13 - i * .006), 190 + i * 8, .25 + i * .03); gong(x, k, t + 1.05, .35, 1.2) },
  // papan penuh dan nyawa habis: kendang jatuh, saron menurun, gong dalam
  gugur: (x, k, t) => { kendang(x, k, t, 150, .36); deret(x, k, t + .08, [4, 3, 1, 0], .22, .6, .16); kendang(x, k, t + .9, 100, .42); nada(x, k, t + .9, 110, 1.3, { bentuk: 'sawtooth', kuat: .1, ke: 42 }); gong(x, k, t + .9, .3, 2) },
  menang: (x, k, t) => { deret(x, k, t, [0, 2, 3, 5, 3, 5, 8], .14, .6, .3); gong(x, k, t + .98, .4, 1.8) },
}

// ---------- musik ----------
const _ = null
export const LAGU = {
  lobi: { bpm: 96, melodi: [0, _, 2, _, 3, _, 2, _, 4, _, 3, _, 2, 1, 0, _, 3, _, 4, _, 5, _, 4, _, 3, _, 2, _, 1, _, 0, _] },
  arena: { bpm: 128, melodi: [0, 2, 3, 2, 4, 3, 2, 0, 3, 4, 5, 4, 3, 2, 3, _, 5, 6, 7, 6, 5, 4, 3, 4, 2, 3, 4, 3, 2, 1, 0, _] },
}
const TABUH = [0, 3, 4, 6]   // ketukan kendang dalam satu birama delapan langkah
/** Menjadwalkan satu langkah (seperdelapan) lagu. genting: Genderang Perang, tabuhan di tiap langkah. */
export function langkah(x, k, t, nama, i, genting = false) {
  const { melodi } = LAGU[nama], n = melodi[i % melodi.length], b = i % 8, arena = nama === 'arena'
  if (n !== null) saron(x, k, t, PELOG[n], arena ? .28 : .7, .13)
  if (b === 0) gong(x, k, t, arena ? .12 : .09, 1.4)
  if (arena && b % 2 === 0) nada(x, k, t, hz(PELOG[b < 4 ? 0 : 3] - 24), .18, { bentuk: 'triangle', kuat: .22 })
  if (arena && (genting || TABUH.includes(b))) kendang(x, k, t, b % 4 ? 240 : 150, b ? .16 : .26)
}

// ---------- pemutar ----------
let ctx = null, induk = null, nyala = simpanan.ambil('candi-suara') !== 'mati', mau = null, genting = false, ke = 0, berikut = 0
const riwayat = [], pendengar = []
const terdengar = () => nyala && ctx?.state === 'running'
const kabari = () => pendengar.forEach(f => f())

// peramban baru mengizinkan suara setelah halaman disentuh
function bangun() {
  if (!nyala) return
  if (!ctx) {
    try { ctx = new AudioContext() } catch { return }
    induk = ctx.createDynamicsCompressor(); const keras = ctx.createGain(); keras.gain.value = .8; induk.connect(keras).connect(ctx.destination)
    suara.keras = keras; ctx.onstatechange = kabari
  }
  suara.keras.gain.value = .8
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {})
}
for (const j of ['pointerdown', 'keydown']) addEventListener(j, e => { if (!e.target.closest?.('[data-suara]')) bangun() }, true)
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : nyala && ctx.resume().catch(() => {}) })

setInterval(() => {
  if (!mau || !terdengar()) return
  const jeda = 60 / (LAGU[mau].bpm * (genting ? 1.35 : 1)) / 2
  if (berikut < ctx.currentTime) berikut = ctx.currentTime + .05
  for (; berikut < ctx.currentTime + .3; berikut += jeda) langkah(ctx, induk, berikut, mau, ke++, genting)
}, 100)

export const suara = {
  keras: null,
  bunyi(nama) { if (!terdengar()) return; EFEK[nama](ctx, induk, ctx.currentTime + .01); riwayat.push(nama); if (riwayat.length > 200) riwayat.shift() },
  /** Lagu latar; null berarti diam. */
  musik(nama, gentingBaru = false) { if (nama !== mau) { mau = nama; ke = 0; berikut = 0 } genting = gentingBaru },
  get terdengar() { return terdengar() },
  ganti() {
    nyala = !terdengar(); simpanan.taruh('candi-suara', nyala ? 'nyala' : 'mati')
    if (nyala) bangun(); else if (suara.keras) suara.keras.gain.value = 0
    kabari()
  },
  saatBerubah(f) { pendengar.push(f); f() },
  get uji() { return { nyala, keadaan: ctx?.state ?? null, musik: terdengar() ? mau : null, genting, riwayat: [...riwayat] } },
}

// tiap tombol bertanda data-suara di halaman menyalakan atau membisukan suara perangkat itu
for (const t of document.querySelectorAll('[data-suara]')) {
  t.onclick = () => suara.ganti()
  suara.saatBerubah(() => { t.setAttribute('aria-pressed', nyala); if (t.dataset.ikon !== String(nyala)) { t.dataset.ikon = nyala; t.querySelector('canvas')?.remove(); t.prepend(gambarIkon(nyala ? 'suara' : 'bisu')) } })
}
