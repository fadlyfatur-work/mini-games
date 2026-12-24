// Musik latar di layar utama. Browser baru mengizinkan suara setelah halaman ditekan, jadi pemutaran menunggu tekanan pertama.
import { simpanan } from '/sambungan.js'

// [berkas, lama satu putaran dalam detik, volume]. Lamanya dari alat/suara.mjs, volumenya menyamakan keras suara antar lagu.
const LAGU = { menu: ['menu', 60 / 112 * 64, .45], santai: ['santai', 60 / 142 * 216, .28], gelut: ['gelut', 60 / 126 * 64, .34], duel: ['duel', 60 / 152 * 64, .38], menang: ['menang', 60 / 138 * 64, .4], kerbau: ['kerbau', 60 / 160 * 32, .4] }
const DARI_AWAL = ['menang', 'kerbau']
const GESER = .5, PUDAR = .5   // berkas berisi satu detik tambahan yang sama dengan awalnya: titik ulang digeser melewati jeda MP3

let ctx = null, nyala = simpanan.ambil('musik') !== 'mati', mau = null, main = null, urutan = 0
const perlu = new Set(), isi = new Map(), posisi = {}, pendengar = []
const kabari = () => pendengar.forEach(f => f())
const muat = nama => { if (!isi.has(nama)) isi.set(nama, fetch(`/ular-tangga/suara/${nama}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then(b => ctx.decodeAudioData(b)).catch(() => { isi.delete(nama); return null })); return isi.get(nama) }

function berhenti() {
  if (!main) return; const { s, g, nama, mulai, lama } = main, t = ctx.currentTime; main = null
  posisi[nama] = DARI_AWAL.includes(nama) ? 0 : (t - mulai) % lama; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + PUDAR); s.stop(t + PUDAR)
}
async function terapkan() {
  const u = ++urutan, [nama, lama, volume] = (nyala && LAGU[mau]) || []; if (!ctx) return
  if (main?.nama === nama) return; const b = nama && await muat(nama); if (u !== urutan) return   // pilihan sudah berganti selama memuat
  berhenti(); if (!b) return
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime, dari = posisi[nama] ?? 0
  s.buffer = b; s.loop = true; s.loopStart = GESER; s.loopEnd = GESER + lama; s.connect(g).connect(ctx.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + PUDAR); s.start(t, dari)
  main = { s, g, nama, lama, mulai: t - dari }
}
function bangun() {
  if (!nyala) return; if (!ctx) { try { ctx = new AudioContext() } catch { return } ctx.onstatechange = kabari }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); perlu.forEach(muat); terapkan()
}
for (const j of ['pointerdown', 'keydown']) addEventListener(j, e => { if (!e.target.closest?.('[data-a=musik]')) bangun() }, true)
document.addEventListener('visibilitychange', () => { if (ctx && nyala) document.hidden ? ctx.suspend() : ctx.resume().catch(() => {}) })

export const musik = {
  bangun
  , get tertahan() { return nyala && ctx?.state !== 'running' },
  /** Benar bila musiknya sungguh terdengar, bukan hanya diinginkan. */
  get bunyi() { return nyala && ctx?.state === 'running' }
  /** Mengambil lagu lebih dulu, supaya pergantiannya langsung terdengar. */
  , siapkan(...L) { for (const n of L) { perlu.add(n); if (ctx && nyala) muat(n) } }
  , suasana(nama) { if (mau === nama) return; mau = nama; terapkan() }
  , ganti() { nyala = !this.bunyi; simpanan.taruh('musik', nyala ? 'nyala' : 'mati'); if (nyala) bangun(); else { terapkan() } kabari() }
  , saatBerubah(f) { pendengar.push(f) }
  , get uji() { return { nyala, mau, main: main?.nama ?? null, keadaan: ctx?.state ?? null, posisi: main ? ctx.currentTime - main.mulai : 0, ctx, sumber: main?.g } }
}
