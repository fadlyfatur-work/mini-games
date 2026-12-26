// Efek suara di layar utama, terpisah dari musik. Papan memberi tahu saatnya, berkas ini yang membunyikan.
import { simpanan } from '/sambungan.js'

// volume tiap efek, ulang: lama satu putaran dalam detik; kerasnya sudah disamakan oleh alat/suara.mjs. jarak: jeda paling pendek sebelum bunyi yang sama boleh diulang, dalam detik
const EFEK = {
  dadu: { v: .7 }, enam: { v: .5 }, lompat: { v: .4 }, telan: { v: .8 }, letup: { v: .7 }, pegas: { v: .7 }, koin: { v: .6 }, kling: { v: .6 }, tabrak: { v: .85, jarak: .08 }, butir: { v: .45 }, kartu: { v: .6 }, buka: { v: .6 }, jatuh: { v: .7 }
  , bencana: { v: .7 }, longsor: { v: .7 }, gempa: { v: .7 }, beliung: { v: .55 }, pandemi: { v: .65 }, kereta: { v: .65 }, teleport: { v: .65 }
  , toba: { v: .55 }, gadang: { v: .55 }, monas: { v: .55 }, angklung: { v: .55 }, borobudur: { v: .55 }, klotok: { v: .55 }, bentar: { v: .55 }, pinisi: { v: .55 }, buas: { v: .65 }, honai: { v: .6 }
  , ayun: { v: .6 }, gulung: { v: .9 }, tepuk: { v: .8 }, kalah: { v: .6 }, lenguh: { v: .85 }, derap: { v: .2, ulang: 1.765 }
  , 'bokem-senang': { v: .55, jarak: 4 }, 'bokem-takut': { v: .5, jarak: 2 }, 'bokem-sedih': { v: .5, jarak: 3 }, 'bokem-menang': { v: .75, jarak: 3 }   // jarak: gerakan yang sama sering berurutan, suaranya cukup sekali
  , hujan: { v: .4, ulang: 6 }, petir: { v: .7, jarak: 1.6 }, portal: { v: .55 }, payung: { v: .7 }, cermin: { v: .6 }, sepeda: { v: .6 }, ojek: { v: .5 }, joran: { v: .5 }, ombak: { v: .55 }, layar: { v: .55 }, mesin: { v: .6 }, getar: { v: .7 }, komodo: { v: .65 }, roda: { v: .5 }, fanfare: { v: .6 }, pita: { v: .7 }
}
const NADA = [0, 2, 4, 7, 9, 12]   // langkah berurutan naik mengikuti tangga nada, lalu tetap di nada teratas
const PUDAR = .4

let ctx = null, nyala = simpanan.ambil('efek') !== 'mati', beku = false, perlu = false
const isi = new Map(), jalan = new Set(), terakhir = {}, pendengar = []
const kabari = () => pendengar.forEach(f => f())
const muat = n => { if (!isi.has(n)) isi.set(n, fetch(`/ular-tangga/suara/efek/${n}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then(b => ctx.decodeAudioData(b)).then(b => { isi.set(n, b); return b }).catch(() => { isi.delete(n); return null })); return isi.get(n) }
function lanjut() { if (ctx && ctx.state !== 'running' && nyala && !beku && !document.hidden) ctx.resume().catch(() => {}) }
function bangun() { if (!nyala) return; if (!ctx) { try { ctx = new AudioContext() } catch { return } ctx.onstatechange = kabari } lanjut(); if (perlu) Object.keys(EFEK).forEach(muat) }
for (const j of ['pointerdown', 'keydown']) addEventListener(j, e => { if (!e.target.closest?.('[data-a=efek]')) bangun() }, true)
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else lanjut() })

export const efek = {
  /** Dipanggil saat papan ditekan: tekanan di dalam bingkai papan tidak sampai ke halaman ini. */
  bangun
  /** Benar bila efeknya dinyalakan, tetapi masih ditahan peramban sampai halaman ditekan. */
  , get tertahan() { return nyala && !beku && ctx?.state !== 'running' },
  /** Benar bila efeknya sungguh terdengar saat dibutuhkan, bukan hanya diinginkan. */
  get bunyi() { return nyala && !!ctx && (beku || ctx.state === 'running') }
  /** Dipanggil saat papan siap: semua berkas diambil lebih dulu supaya tidak terlambat berbunyi. */
  , siapkan() { perlu = true; if (ctx && nyala) Object.keys(EFEK).forEach(muat) }
  , mainkan(n, { ke = 0, nada = NADA[Math.min(ke, NADA.length - 1)] } = {}) {
    const e = EFEK[n], b = isi.get(n), t = ctx?.currentTime; if (!e || !nyala || beku || ctx?.state !== 'running') return; if (!(b instanceof AudioBuffer)) { muat(n); return }   // belum terambil: lebih baik diam daripada terlambat
    if (t - (terakhir[n] ?? -9) < (e.jarak ?? .03)) return; terakhir[n] = t
    const s = ctx.createBufferSource(), g = ctx.createGain(), o = { n, s, g }; s.buffer = b; s.playbackRate.value = 2 ** (nada / 12); g.gain.value = e.v; if (e.ulang) { s.loop = true; s.loopStart = .5; s.loopEnd = .5 + e.ulang }
    s.connect(g).connect(ctx.destination); s.onended = () => jalan.delete(o); jalan.add(o); s.start(); efek.catat?.(n)
  }
  /** Memudarkan efek yang masih berbunyi; tanpa nama berarti semuanya. */
  , diamkan(n) { if (!ctx) return; const t = ctx.currentTime; for (const o of jalan) if (!n || o.n === n) { o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + PUDAR); o.s.stop(t + PUDAR); jalan.delete(o) } }
  , jeda(ya) { if (beku === ya) return; beku = ya; if (ya) ctx?.suspend(); else lanjut() }
  , ganti() { nyala = !this.bunyi; simpanan.taruh('efek', nyala ? 'nyala' : 'mati'); if (nyala) bangun(); else this.diamkan(); kabari() }
  , saatBerubah(f) { pendengar.push(f) }
  , get uji() { return { nyala, keadaan: ctx?.state ?? null, jalan: [...jalan].map(o => o.n), siap: Object.keys(EFEK).filter(n => isi.get(n) instanceof AudioBuffer), semua: Object.keys(EFEK) } }
}
