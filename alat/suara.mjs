// Membuat musik dan bunyi dengan sintesis. Jalankan: node alat/suara.mjs [nama], tanpa nama berarti semuanya.
// Contoh disimpan di assets/suara/contoh, musik yang dipakai game di publik/ular-tangga/suara.
// Butuh ffmpeg untuk mengubah WAV menjadi MP3.
import { mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SR = 44100, TAU = Math.PI * 2
const KELUAR = fileURLToPath(new URL('../ular-tangga-nusantara/assets/suara/contoh/', import.meta.url)), GAME = fileURLToPath(new URL('../publik/ular-tangga/suara/', import.meta.url)), REKAMAN = fileURLToPath(new URL('../ular-tangga-nusantara/assets/suara/rekaman/', import.meta.url))

let benih = 7
const acak = () => ((benih = (benih * 16807) % 2147483647) / 2147483647)
const derau = () => acak() * 2 - 1
const hz = m => 440 * 2 ** ((m - 69) / 12)

// Kanvas melingkar: ekor nada di akhir lagu masuk lagi ke awal, jadi sambungannya mulus.
class Kanvas {
  constructor(detik, lingkar = false) {
    this.n = Math.round(detik * SR); this.lingkar = lingkar
    this.L = new Float32Array(this.n); this.R = new Float32Array(this.n)
  }
  tambah(t, x, kuat = 1, posisi = 0) {
    const a = Math.round(t * SR), kl = kuat * Math.cos((posisi + 1) * Math.PI / 4), kr = kuat * Math.sin((posisi + 1) * Math.PI / 4)
    for (let i = 0; i < x.length; i++) {
      let j = a + i
      if (this.lingkar) j = ((j % this.n) + this.n) % this.n
      else if (j < 0 || j >= this.n) continue
      this.L[j] += x[i] * kl; this.R[j] += x[i] * kr
    }
  }
}

const buat = (detik, f) => { const x = new Float32Array(Math.round(detik * SR)); for (let i = 0; i < x.length; i++) x[i] = f(i / SR, i); return x }

// Tabung bambu dipukul: nada dasar, oktaf, dan ketukan kayu singkat di awal.
function bambu(f, luruh = .16, terang = 1) {
  let lp = 0
  return buat(luruh * 5, t => {
    lp += .35 * (derau() - lp)
    const naik = Math.min(1, t / .0015)
    return naik * (Math.sin(TAU * f * t) * Math.exp(-t / luruh) + .38 * terang * Math.sin(TAU * f * 2.01 * t) * Math.exp(-t / (luruh * .6)) + .16 * terang * Math.sin(TAU * f * 3.93 * t) * Math.exp(-t / (luruh * .22)) + .5 * lp * Math.exp(-t / .006))
  })
}

// Angklung: tabung digetarkan, jadi satu nada adalah deretan ketukan sekitar 12 kali per detik.
function angklung(f, lama) {
  const x = new Float32Array(Math.round((lama + .5) * SR))
  for (let t = 0, i = 0; t < lama; i++) {
    const k = bambu(f * (1 + derau() * .0015), .13, .8), a = Math.round(t * SR)
    const kuat = (i ? .5 + .2 * acak() : 1) * (1 - .35 * t / lama)
    for (let j = 0; j < k.length && a + j < x.length; j++) x[a + j] += k[j] * kuat
    t += (i % 2 ? .072 : .088) + derau() * .006
  }
  return x
}

// Senar petik (Karplus-Strong), dipakai untuk ukulele.
function petik(f, lama = .7) {
  const p = SR / f - .5, n = Math.floor(p), geser = p - n, b = new Float32Array(n + 1)
  let s = 0; for (let i = 0; i <= n; i++) { s += .5 * (derau() - s); b[i] = s }
  let k = 0, lalu = 0
  return buat(lama, t => {
    const a = b[k], c = b[(k + 1) % (n + 1)], baca = a + (c - a) * (1 - geser)
    const y = .5 * (baca + lalu) * .994; lalu = baca
    b[k] = y; k = (k + 1) % (n + 1)
    return y * Math.min(1, (lama - t) / .06)
  })
}

const kendang = {
  dung: () => buat(.5, t => Math.sin(TAU * (82 * t + 70 * .028 * (1 - Math.exp(-t / .028)))) * Math.exp(-t / .13) + .18 * derau() * Math.exp(-t / .004)),
  tak: () => { let h = 0; return buat(.16, t => { const d = derau(); h += .55 * (d - h); return .55 * (d - h) * Math.exp(-t / .013) + .6 * Math.sin(TAU * 395 * t) * Math.exp(-t / .03) + .3 * Math.sin(TAU * 640 * t) * Math.exp(-t / .018) }) },
  tong: () => buat(.35, t => (Math.sin(TAU * (205 * t + 20 * .02 * (1 - Math.exp(-t / .02)))) + .25 * Math.sin(TAU * 330 * t)) * Math.exp(-t / .075) + .15 * derau() * Math.exp(-t / .004))
}
const kecrek = () => { let h = 0; return buat(.09, t => { const d = derau(); h += .7 * (d - h); return (d - h) * Math.min(1, t / .012) * Math.exp(-t / .022) }) }
const kayu = (f, luruh = .035) => { let lp = 0; return buat(luruh * 7, t => { lp += .5 * (derau() - lp); return (Math.sin(TAU * f * t) + .6 * Math.sin(TAU * f * 2.71 * t) * Math.exp(-t / (luruh * .5)) + .3 * Math.sin(TAU * f * 5.2 * t) * Math.exp(-t / (luruh * .25))) * Math.exp(-t / luruh) + .9 * lp * Math.exp(-t / .003) }) }
const denting = (f, luruh = .5) => buat(luruh * 5, t => (Math.sin(TAU * f * t) + .45 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t / (luruh * .4)) + .2 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t / (luruh * .18))) * Math.min(1, t / .001) * Math.exp(-t / luruh))

// Gong besar: nada rendah yang mengombak karena dua getaran berdekatan.
const gong = (f = 55, luruh = 1.5) => buat(luruh * 3.2, t => Math.min(1, t / .006) * ((Math.sin(TAU * f * t) + .7 * Math.sin(TAU * (f + 1.6) * t)) * Math.exp(-t / luruh) + .4 * Math.sin(TAU * f * 1.52 * t) * Math.exp(-t / (luruh * .5)) + .35 * Math.sin(TAU * f * 2.02 * t) * Math.exp(-t / (luruh * .6)) + .16 * Math.sin(TAU * f * 3.46 * t) * Math.exp(-t / (luruh * .22))))
// Bilah logam gamelan Bali: dua bilah berselisih beberapa getaran, jadi bunyinya bergetar.
const saron = (f, luruh = .22) => buat(luruh * 5, t => Math.min(1, t / .001) * ((Math.sin(TAU * f * t) + .8 * Math.sin(TAU * (f + 6) * t)) * .55 * Math.exp(-t / luruh) + .32 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t / (luruh * .35)) + .12 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t / (luruh * .14))))
const bedug = () => buat(.8, t => Math.sin(TAU * (54 * t + 60 * .04 * (1 - Math.exp(-t / .04)))) * Math.exp(-t / .22) + .3 * Math.sin(TAU * 128 * t) * Math.exp(-t / .06) + .2 * derau() * Math.exp(-t / .006))

// Satu tepukan tangan: letupan derau di sekitar 1 sampai 2,4 kHz, sedikit berbeda setiap orang.
const tepuk = () => { const f = 950 + 1450 * acak(), g = 2 * Math.sin(Math.PI * f / SR), luruh = .008 + .01 * acak(); let b = 0, l = 0; return buat(.09, t => { const h = derau() - l - .55 * b; b += g * h; l += g * b; return b * (Math.exp(-t / luruh) + .12 * Math.exp(-t / .03)) * Math.min(1, t / .0006) }) }
const simbal = (lama = 1.4) => { let h = 0; return buat(lama, t => { const d = derau(); h += .75 * (d - h); return ((d - h) + .25 * Math.sin(TAU * 5210 * t) * Math.sin(TAU * 3170 * t)) * Math.min(1, t / .002) * Math.exp(-t / (lama * .28)) }) }
const senar = () => { let h = 0; return buat(.13, t => { const d = derau(); h += .45 * (d - h); return (.8 * (d - h) * Math.exp(-t / .034) + .7 * Math.sin(TAU * 188 * t) * Math.exp(-t / .03)) * Math.min(1, t / .0008) }) }

// Memadatkan puncak gendang supaya bagian lain tidak tenggelam.
function padatkan(k, dorong = 1.8) { let m = 0; for (let i = 0; i < k.n; i++) m = Math.max(m, Math.abs(k.L[i]), Math.abs(k.R[i])); for (const s of [k.L, k.R]) for (let i = 0; i < k.n; i++) s[i] = Math.tanh(s[i] / m * dorong) }

/** Musik untuk game: satu detik pertama diulang di belakang, supaya titik ulangnya bisa digeser melewati jeda yang ditambahkan MP3 (lihat publik/musik.js). */
function untukGame(nama, k) {
  const p = new Kanvas(k.n / SR + 1); for (let i = 0; i < p.n; i++) { p.L[i] = k.L[i % k.n]; p.R[i] = k.R[i % k.n] }
  simpan(nama, p, .8, GAME)
}

function simpan(nama, k, puncak = .84, KE = KELUAR) {
  let m = 0; for (let i = 0; i < k.n; i++) m = Math.max(m, Math.abs(k.L[i]), Math.abs(k.R[i]))
  const b = Buffer.alloc(44 + k.n * 4)
  b.write('RIFF', 0); b.writeUInt32LE(36 + k.n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22)
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(k.n * 4, 40)
  for (let i = 0; i < k.n; i++) { b.writeInt16LE(Math.round(k.L[i] / m * puncak * 32767), 44 + i * 4); b.writeInt16LE(Math.round(k.R[i] / m * puncak * 32767), 46 + i * 4) }
  const w = join(tmpdir(), `suara-${process.pid}.wav`)   // di luar publik: wrangler berhenti bila berkas sementara di sana hilang
  writeFileSync(w, b)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', w, '-b:a', '128k', KE + nama + '.mp3'])
  unlinkSync(w)
  console.log(nama, (k.n / SR).toFixed(2) + ' detik')
}

// M2: papan santai. 16 birama, 112 ketuk per menit, tangga nada C pentatonik.
function musikSantai() {
  const q = 60 / 112, e = q / 2, k = new Kanvas(q * 4 * 16, true)
  const N = { G4: 67, A4: 69, C5: 72, D5: 74, E5: 76, G5: 79, A5: 81, C6: 84 }
  const lagu = [
    'E5 - G5 - A5 G5 E5 -', 'D5 - E5 - C5 - - -', 'A4 - C5 - D5 C5 A4 -', 'G4 - A4 - D5 - - -',
    'E5 - G5 - A5 G5 E5 -', 'C6 - A5 - G5 - E5 -', 'A5 - G5 - E5 - D5 -', 'C5 - - - . . . .',
    'C6 . C6 A5 - A5 G5 .', 'G5 . G5 E5 - E5 D5 .', 'A5 . A5 G5 - E5 D5 .', 'D5 - E5 - G5 - A5 -',
    'C6 . C6 A5 - A5 G5 .', 'A5 - G5 E5 - D5 C5 .', 'D5 . D5 E5 - G5 D5 -', 'C5 - - - . . . .']
  const akor = 'C C F G C Am F C F C F G Am F G C'.split(' ')
  const PETIK = { C: [60, 64, 67, 72], F: [60, 65, 69, 72], G: [59, 62, 67, 74], Am: [60, 64, 69, 76] }
  const BAS = { C: [48, 43], F: [41, 48], G: [43, 50], Am: [45, 52] }
  lagu.forEach((b, i) => {
    const T = i * q * 4, s = b.split(' '), a = akor[i], B = i >= 8
    s.forEach((n, j) => {
      if (n === '.' || n === '-') return
      let d = 1; while (s[j + d] === '-') d++
      k.tambah(T + j * e, angklung(hz(N[n]), d * e * .86), .34, -.12)
      if (B) k.tambah(T + j * e, bambu(hz(N[n] + 12), .1), .1, .35)
    })
    ;[0, 3, 4, 6, 7].forEach((j, u) => PETIK[a].forEach((m, z) => k.tambah(T + j * e + (u % 2 ? 3 - z : z) * .011, petik(hz(m), .5), u === 0 ? .2 : .13, .4)))
    ;[[0, 0], [3, 1], [4, 0], [6, 1]].forEach(([j, z]) => k.tambah(T + j * e, bambu(hz(BAS[a][z]), .3, .35), .42, 0))
    const isi = i % 8 === 7
    ;[[0, 'dung', .5], [2, 'tak', .22], [3, 'tong', .26], [4, 'dung', .36], [6, 'tak', .24], ...(isi ? [[5, 'tong', .28], [6.5, 'tong', .3], [7, 'tak', .3], [7.5, 'tak', .3]] : [[7, 'tong', .2]])]
      .forEach(([j, n, v]) => k.tambah(T + j * e, kendang[n](), v * (.94 + .12 * acak()), -.3))
    for (let j = 0; j < 8; j++) k.tambah(T + j * e + (j % 2 ? .012 : 0), kecrek(), j % 2 ? .13 : .07, .6)
  })
  simpan('m2-santai', k); untukGame('menu', k)
}

// Tangga nada pelog selisir (kira-kira A Bes C E F): jarak setengah nada di awalnya yang membuat tegang.
const PELOG = [0, 1, 3, 7, 8], pelog = (i, dasar = 57) => dasar + PELOG[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)
const pukul = (k, T, e, pola, bunyi, kuat, posisi = 0) => [...pola].forEach((c, j) => { if (c !== '.') k.tambah(T + j * e, bunyi(), kuat * (c === 'x' ? .55 : 1) * (.93 + .14 * acak()), posisi) })

// M3: papan gelut. 16 birama, 126 ketuk per menit. Dibangun bertahap: gendang dan nada rendah, bilah bersahutan, lalu semuanya.
function musikGelut() {
  const q = 60 / 126, e = q / 4, k = new Kanvas(q * 4 * 16, true)
  const BAS = ['0..0..0.1..0..3.', '0..0..0.2..1..0.', '0..0..0.1..0..4.', '3..3..2.1..1..0.'], ANYAM = ['0121012132120121', '0121012143213212', '2343234354324321', '3212321212101012'], LAGU = [[0, 0, 8], [2, 8, 8], [1, 16, 12], [0, 28, 4], [3, 32, 8], [4, 40, 8], [2, 48, 6], [1, 54, 4], [0, 58, 6]]
  for (let i = 0; i < 16; i++) {
    const T = i * q * 4, babak = Math.floor(i / 4), akhir = i % 4 === 3
    if (i % 4 === 0) k.tambah(T, gong(55, 1.7), .75); else if (i % 2 === 0) k.tambah(T, gong(82.4, .8), .28)
    ;[...BAS[i % 4]].forEach((c, j) => { if (c === '.') return; const m = pelog(+c, 45); k.tambah(T + j * e, petik(hz(m), .42), .5, -.08); k.tambah(T + j * e, bambu(hz(m), .16, .5), .34, .08) })
    pukul(k, T, e, akhir ? 'O.....O...O.OxOx' : 'O.....x.O..x....', bedug, .62)
    pukul(k, T, e, babak ? '..x.x.O...x.x.O.' : '......O.......O.', kendang.tak, .34, -.35)
    pukul(k, T, e, akhir ? '...x..x..xxxxxOO' : '...x..x....x..xx', kendang.tong, .34, .35)
    if (babak !== 0) pukul(k, T, e, 'x.O.x.O.x.O.x.O.', kecrek, .16, .6)
    if (babak) [...ANYAM[(i + babak) % 4]].forEach((c, j) => k.tambah(T + j * e, saron(hz(pelog(+c, 69)), .15), (babak === 1 ? .12 : .17) * (j % 4 ? .8 : 1.15), j % 2 ? .55 : -.55))
  }
  for (const [n, t, d] of LAGU) { const T = 8 * q * 4 + t * q / 2;   // lagu masuk di birama kesembilan
    k.tambah(T, angklung(hz(pelog(n, 69)), d * q / 2 * .92), .2, 0); k.tambah(T, saron(hz(pelog(n, 57)), .7), .24, 0)
  }
  padatkan(k); simpan('m3-gelut-tegang', k); untukGame('gelut', k)
}

// M4: duel. 16 birama, 152 ketuk per menit. Detak kayu yang tidak berhenti, dasar nada naik setiap empat birama.
function musikDuel() {
  const q = 60 / 152, e = q / 4, k = new Kanvas(q * 4 * 16, true), DASAR = [0, 1, 2, 3], GETAR = [[3, 4], [3, 4], [5, 6], [6, 7]]
  for (let i = 0; i < 16; i++) {
    const T = i * q * 4, b = Math.floor(i / 4), akhir = i % 4 === 3, dasar = pelog(DASAR[b], 45)
    if (i % 4 === 0) k.tambah(T, gong(hz(dasar) / 2, 1.2), .7)
    pukul(k, T, e, 'O.x.....O.x.....', bedug, .68)   // detak jantung
    for (let j = 0; j < 8; j++) k.tambah(T + j * 2 * e, kayu(j % 2 ? 980 : 1310, .014), j % 2 ? .16 : .24, .3)
    ;[...'0.00.0070.00.070'].forEach((c, j) => { if (c !== '.') k.tambah(T + j * e, petik(hz(dasar + (c === '7' ? 12 : 0)), .22), .42, -.1) })
    pukul(k, T, e, b > 1 ? 'xxOxxxOxxxOxxOxO' : '..O...O...O..O.O', kendang.tak, .27, -.4)
    if (b) pukul(k, T, e, akhir ? 'x.xOx.xOxxOOxxOO' : '...O..x....O..x.', kendang.tong, .34, .4)
    pukul(k, T, e, 'xOxOxOxOxOxOxOxO', kecrek, .1, .65)
    if (b) for (let j = 0; j < 16; j++) k.tambah(T + j * e, saron(hz(pelog(GETAR[b][j % 2], 69)), .1), .05 + .09 * ((i % 4) * 16 + j) / 64, j % 2 ? .4 : -.4)   // dua nada berdekatan yang makin keras
  }
  padatkan(k, 2); simpan('m4-duel-tegang', k); untukGame('duel', k)
}

// M5: kemenangan sampai podium. 16 birama, 138 ketuk per menit, tangga nada C pentatonik, dengan tepuk tangan berirama di ketukan genap.
function musikMenang() {
  const q = 60 / 138, e = q / 2, k = new Kanvas(q * 4 * 16, true), N = { G4: 67, A4: 69, C5: 72, D5: 74, E5: 76, G5: 79, A5: 81, C6: 84, D6: 86, E6: 88 }
  const lagu = ['C5 C5 E5 G5 - G5 A5 G5', 'C6 - - A5 G5 - E5 -', 'A5 A5 C6 A5 - G5 E5 G5', 'D5 - E5 - G5 - - .', 'C5 C5 E5 G5 - G5 A5 G5', 'C6 - - D6 E6 - C6 -', 'A5 C6 - A5 G5 E5 D5 E5', 'C5 - C5 C5 C5 - - .',
    'E6 - D6 C6 - A5 C6 -', 'G5 - A5 C6 - A5 G5 -', 'E6 - D6 C6 - A5 C6 -', 'D6 - C6 A5 G5 - - .', 'E6 - D6 C6 - A5 C6 -', 'G5 A5 C6 D6 E6 - C6 -', 'A5 C6 D6 C6 A5 G5 E5 G5', 'C6 - C6 C6 C6 - - .']
  const akor = 'C C F G C Am F C Am F C G Am C F C'.split(' '), PETIK = { C: [60, 64, 67, 72], F: [60, 65, 69, 72], G: [59, 62, 67, 74], Am: [60, 64, 69, 76] }, BAS = { C: [48, 43], F: [41, 48], G: [43, 50], Am: [45, 52] }
  lagu.forEach((b, i) => {
    const T = i * q * 4, s = b.split(' '), a = akor[i], isi = i % 4 === 3
    s.forEach((n, j) => { if (n === '.' || n === '-') return; let d = 1; while (s[j + d] === '-') d++; k.tambah(T + j * e, angklung(hz(N[n]), d * e * .86), .36, -.15); k.tambah(T + j * e, saron(hz(N[n]), .2), .16, .3); if (d > 1) k.tambah(T + j * e, angklung(hz(N[n] - (N[n] % 12 === 0 ? 5 : 3 + (N[n] % 12 === 7))), d * e * .8), .15, .35) })
    ;[1, 3, 5, 7].forEach((j, u) => PETIK[a].forEach((m, z) => k.tambah(T + j * e + (u % 2 ? 3 - z : z) * .009, petik(hz(m), .35), .17, .4)))
    ;[[0, 0], [2, 1], [4, 0], [6, 1]].forEach(([j, z]) => { k.tambah(T + j * e, bambu(hz(BAS[a][z]), .3, .35), .44, 0); k.tambah(T + j * e, petik(hz(BAS[a][z]), .4), .22, 0) })
    if (i % 8 === 0) k.tambah(T, gong(65.4, 1.3), .5); if (isi || i % 8 === 0) k.tambah(T, simbal(1.1), .2, -.4)
    pukul(k, T, e / 2, isi ? 'O...O...O.O.OxOO' : 'O...O..xO...O...', bedug, .55); pukul(k, T, e / 2, isi ? '..xxO.x.xxxxOOOO' : '..x.O.x...x.O.xx', kendang.tak, .3, -.3); pukul(k, T, e / 2, '.x.x..O..x.x..O.', kendang.tong, .24, .35); pukul(k, T, e / 2, 'x.O.x.O.x.O.x.O.', kecrek, .16, .6)
    for (const j of [2, 6]) for (let o = 0; o < 7; o++) k.tambah(T + j * e + acak() * .018, tepuk(), .22, acak() * 1.6 - .8)
  })
  padatkan(k, 1.5); simpan('m5-menang', k); untukGame('menang', k)
}

// K8a: enam detik sebelum dan selama kerbau berlari, gendang makin rapat.
function kerbauTegang() {
  const k = new Kanvas(6.5); k.tambah(0, gong(49, 1.8), .9)
  for (let t = .1, d = .42, i = 0; t < 5; t += d, d = Math.max(.085, d * .935), i++) { k.tambah(t, i % 2 ? kendang.tong() : bedug(), .4 + .5 * t / 5, i % 2 ? .3 : -.3); k.tambah(t, petik(hz(pelog(i % 2, 45) + (t > 2.5 ? 12 : 0)), .3), .3); if (t > 2) k.tambah(t, saron(hz(pelog(i % 2 ? 1 : 0, 69)), .12), .07 * t) }
  k.tambah(5.05, bedug(), 1.2); k.tambah(5.05, gong(55, .5), .8); padatkan(k, 2); simpan('k8a-kerbau-tegang', k)
}

// K18a: empat nada lembut dengan gema, seperti pembuka pengumuman di stasiun. Susunan nadanya buatan sendiri.
function pembukaStasiun() {
  const k = new Kanvas(4); [72, 79, 76, 81].forEach((m, i) => { for (const [d, v] of [[0, 1], [.11, .3], [.23, .16], [.37, .08]]) k.tambah(i * .42 + d, denting(hz(m), .7), .5 * v, d ? .4 : 0) }); simpan('k18a-pembuka-stasiun', k, .7)
}

// D4: empat pantulan makin rapat dan pelan, tiap ketukan sedikit berbeda nada.
function daduMendarat() {
  const k = new Kanvas(1.1)
  ;[[0, 1, 620], [.2, .72, 700], [.35, .5, 655], [.455, .34, 735], [.53, .2, 690], [.58, .1, 710]].forEach(([t, v, f], i) => {
    k.tambah(t, kayu(f, .032), v, (i % 2 ? .15 : -.15)); k.tambah(t, buat(.16, t => Math.sin(TAU * 150 * t) * Math.exp(-t / .035)), v * .7)
  })
  simpan('d4-dadu-mendarat', k)
}

// D2: dadu dikocok dalam batok, dapat diulang.
function daduKocok() {
  const k = new Kanvas(.96, true)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) k.tambah(i * .12 + j * .022 + acak() * .012, kayu(840 + acak() * 420, .014), (i % 2 ? .6 : .9) * (1 - j * .25), i % 2 ? .3 : -.3)
  simpan('d2-dadu-kocok', k, .6)
}

function angkaEnam() {
  const k = new Kanvas(1.9)
  ;[79, 84, 88, 91].forEach((m, i) => { k.tambah(i * .075, denting(hz(m), .32), .5, i * .2 - .3); k.tambah(i * .075, bambu(hz(m), .12), .6, i * .2 - .3) })
  simpan('d5-angka-enam', k, .7)
}

// B1: enam langkah berurutan, supaya nada yang naik terdengar.
function lompat() {
  const k = new Kanvas(2.4)
  ;[60, 62, 64, 67, 69, 72].forEach((m, i) => { k.tambah(i * .34, bambu(hz(m + 12), .07), .8); k.tambah(i * .34, kayu(hz(m + 12) / 2, .02), .5) })
  simpan('b1-lompat-enam-petak', k, .7)
}

/** M2: rekaman Blue Sky (142 ketuk per menit), dipotong tepat 54 birama. Gema akor penutupnya disambung ke awal lagu. Rekaman burung (62 detik) ditumpuk dua kali dengan jarak setengah lagu, sekitar 12 dB di bawah musik; dengung taman di bawah suara burungnya dibuang. */
function blueSky() {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-ss', '0.38', '-i', REKAMAN + 'm2-blue-sky.mp3', '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1e9 }), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), k = new Kanvas(54 * 4 * 60 / 142, true)
  for (let i = 0; i < x.length / 2; i++) { k.L[i % k.n] += x[i * 2]; k.R[i % k.n] += x[i * 2 + 1] }
  const c = execFileSync('ffmpeg', ['-v', 'error', '-i', REKAMAN + 'a1-burung.mp3', '-af', 'highpass=f=1500,highpass=f=1500,afftdn=nr=18:nf=-50,volume=15dB', '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1e9 }), y = new Float32Array(c.buffer.slice(c.byteOffset, c.byteOffset + c.length)), n = y.length / 2
  for (const awal of [0, k.n >> 1]) for (let i = 0; i < n; i++) { const g = Math.min(1, i / SR / 2, (n - i) / SR / 2), j = (awal + i) % k.n; k.L[j] += y[i * 2] * g; k.R[j] += y[i * 2 + 1] * g }
  untukGame('santai', k)
}

// Rekaman untuk efek: [berkas, mulai, lama, pilihan] dalam detik. Awal yang sunyi dibuang supaya bunyinya tepat waktu. tempo: diperlambat tanpa mengubah nada. terang: nada tengah dinaikkan sekian desibel, untuk rekaman bernada rendah yang hilang di pengeras laptop. dalam: nadanya dikalikan sekian tanpa mengubah lamanya, lalu nada rendahnya ditebalkan.
const POTONG = {
  dadu: ['d4-dadu-mendarat', .2, .83], telan: ['b4-ular-memakan', .6, .55], letup: ['b6-keluar-ekor', .08, .4], pegas: ['b7-terpental', 0, .9], koin: ['b8-koin-berputar', .42, 1.35], butir: ['k1-butiran-emas', 0, 1], kartu: ['k2-kartu-didapat', .38, .5], buka: ['k5-kartu-dibuka', .08, .6], jatuh: ['k6-tersandung', .38, .95]
  , hujan: ['a3-hujan-badai', 16.6, 6, { ulang: true }], petir: ['k10-petir', .9, 4, { turun: 1.5, terang: 15 }], portal: ['k11-portal', 0, 2.2], payung: ['k13-payung', .66, .46], cermin: ['k14-cermin', 0, 1.8, { turun: .6 }], sepeda: ['k16-sepeda', 0, 1.7], ojek: ['k17-ojek', 2.6, 3.8, { naik: .12, turun: .8 }], joran: ['k21-joran', 0, 1.7, { turun: .3 }]
  , ombak: ['l1-ombak-toba', 1, 2.8, { naik: .15, turun: .9 }], layar: ['l8-layar-pinisi', 2.4, 3.6, { turun: .8 }], komodo: ['l9-komodo', 7.7, 2.1, { naik: .04, turun: .3, terang: 15 }], roda: ['p2-roda-duel', .1, 1.25, { tempo: .55 }], fanfare: ['p9-fanfare', 0, 1.6], pita: ['f1a-pita-putus', 0, .5]
  , lenguh: ['k8c-lenguh-banteng', .55, 2.15, { naik: .08, turun: .3, dalam: .72 }], derap: ['k8d-banteng-berlari', .98, 1.765, { ulang: true, tempo: 1.7 }]
}
const EFEK = GAME + 'efek/'
/** Keras tiap efek disamakan menurut 100 milidetik terkerasnya, dan puncaknya tidak pernah terpotong. */
function simpanEfek(nama, k) {
  const w = SR / 10; let puncak = 0, keras = 0
  for (let a = 0; a < k.n; a += w / 2) { let j = 0, n = 0; for (let i = a | 0; i < Math.min(k.n, a + w); i++, n++) { j += (k.L[i] ** 2 + k.R[i] ** 2) / 2; puncak = Math.max(puncak, Math.abs(k.L[i]), Math.abs(k.R[i])) } if (n > w / 3) keras = Math.max(keras, Math.sqrt(j / n)) }
  mkdirSync(EFEK, { recursive: true }); simpan(nama, k, Math.min(.92, .22 / keras * puncak), EFEK)
}
function potongRekaman() {
  for (const [nama, [berkas, mulai, lama, { naik = .004, turun = .08, tempo = 1, ulang = false, terang = 0, dalam = 0 } = {}]] of Object.entries(POTONG)) {
    const SAMBUNG = 1, ambil = ulang ? (lama + SAMBUNG) * tempo : lama, b = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(mulai), '-t', String(ambil), '-i', REKAMAN + berkas + '.mp3', ...(tempo === 1 ? [] : ['-af', `atempo=${tempo}`]), ...(terang ? ['-af', `highpass=f=160,equalizer=f=1300:t=q:w=0.5:g=${terang}`] : []), ...(dalam ? ['-af', `aresample=${SR},asetrate=${SR * dalam},aresample=${SR},atempo=${1 / dalam},highpass=f=45,bass=g=9:f=170:w=0.8,volume=-9dB,asoftclip=type=tanh:param=1`] : []), '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1e9 }), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = x.length / 2
    if (!ulang) { const k = new Kanvas(n / SR); for (let i = 0; i < k.n; i++) { const g = Math.min(1, i / SR / naik, (k.n - i) / SR / turun); k.L[i] = x[i * 2] * g; k.R[i] = x[i * 2 + 1] * g } simpanEfek(nama, k); continue }
    // dapat diulang: ujungnya dilebur ke awalnya, lalu satu detik awal ditambahkan lagi di belakang seperti pada musik
    const N = Math.round(lama * SR), S = SAMBUNG * SR, k = new Kanvas(lama + 1), isi = (i, s) => { const a = i / S; return i < S ? x[i * 2 + s] * Math.sqrt(a) + x[(i + N) * 2 + s] * Math.sqrt(1 - a) : x[i * 2 + s] }; for (let i = 0; i < k.n; i++) { k.L[i] = isi(i % N, 0) || 0; k.R[i] = isi(i % N, 1) || 0 } simpanEfek(nama, k)
  }
}
// Derau yang disaring di sekitar f(t); lebar: makin besar makin berdesis.
const desau = (lama, f, bentuk, lebar = .3) => { let b = 0, l = 0; return buat(lama, t => { const k = 2 * Math.sin(Math.PI * Math.min(f(t), 7000) / SR), h = derau() - l - lebar * b; b += k * h; l += k * b; return b * bentuk(t) }) }
const naikTurun = (t, lama, a, b) => Math.max(0, Math.min(1, t / a, (lama - t) / b))
const terompet = (f, lama) => { let l = 0; return buat(lama, t => { const g = f * (1 + .004 * Math.sin(TAU * 5.5 * t) * Math.min(1, t * 3)); let x = 0; for (let n = 1; n < 9; n++) x += Math.sin(TAU * g * n * t) / n; l += (.12 + .3 * Math.min(1, t / .05)) * (x - l); return l * naikTurun(t, lama, .03, .09) }) }
const tetes = (f, lama = .07) => { let p = 0; return buat(lama, t => { p += TAU * f * (1 + 1.3 * t / lama) / SR; return Math.sin(p) * Math.sin(Math.PI * t / lama) }) }
const batuk = f => { const a = desau(.26, t => f * (1 - 1.1 * t), t => Math.min(1, t / .008) * Math.exp(-t / .075), .5); return buat(.26, (t, i) => a[i] + .5 * Math.sin(TAU * (190 - 260 * t) * t) * Math.exp(-t / .06)) }
/** Kartu super langka: satu bunyi pembuka saat Kartu Bencana terbuka, lalu bunyi khas tiap kartu. Isinya banyak di nada tengah supaya terdengar di pengeras laptop. */
function bunyiLangka() {
  const b = new Kanvas(2.2); b.tambah(0, gong(82, .9), .8); b.tambah(0, simbal(1.6), .5); for (let i = 0; i < 16; i++) b.tambah(.1 + i * .075, saron(hz(i % 2 ? 77 : 76), .14), .16 + .02 * i, i % 2 ? .5 : -.5); b.tambah(1.32, bedug(), .9); b.tambah(1.32, saron(hz(64), .4), .5); simpanEfek('bencana', b)
  const l = new Kanvas(4.6); for (const p of [-.4, .4]) l.tambah(0, desau(4.6, t => 260 + 90 * Math.sin(5 * t + p), t => naikTurun(t, 4.6, .4, 1.3) * (.7 + .3 * Math.sin(TAU * 6 * t + p)), .5), .8, p)
  for (let i = 0; i < 95; i++) { const t = .15 + 3.7 * acak() ** .85; l.tambah(t, kayu(180 + 720 * acak() ** 2, .02 + .03 * acak()), (.25 + .5 * acak()) * naikTurun(t, 4.4, .5, 1.4), acak() * 1.8 - .9) } simpanEfek('longsor', l)
  const g = new Kanvas(4.4); for (const p of [-.4, .4]) g.tambah(0, desau(4.4, () => 170, t => naikTurun(t, 4.4, .25, 1.2) * (.55 + .45 * Math.sin(TAU * 8.5 * t + p)), .5), .9, p)
  for (let i = 0; i < 58; i++) { const t = .1 + i * .064; g.tambah(t, i % 3 ? kecrek() : kayu(900 + 500 * acak(), .012), (.25 + .25 * acak()) * naikTurun(t, 4.1, .4, 1), i % 2 ? .6 : -.6) }
  for (const a of [.25, 1.15, 2.05]) for (let i = 0; i < 4; i++) g.tambah(a + i * .15, kayu(i === 3 ? 560 : 700, .05), .8); simpanEfek('gempa', g)   // kentongan tanda bahaya
  const a = new Kanvas(8); for (const p of [-.5, .5]) { a.tambah(0, desau(8, t => 760 + 430 * Math.sin(TAU * .27 * t + p) + 160 * Math.sin(TAU * .9 * t), t => naikTurun(t, 8, .7, 1.2) * (.75 + .25 * Math.sin(TAU * 1.6 * t + p)), .1), .5, p); a.tambah(0, desau(8, () => 330, t => naikTurun(t, 8, .7, 1.2), .5), .5, -p) } simpanEfek('beliung', a)
  const w = new Kanvas(3.4); [[0, 83], [.22, 82], [.44, 78], [.66, 77]].forEach(([t, m]) => { w.tambah(t, denting(hz(m), .5), .4, -.3); w.tambah(t + .03, denting(hz(m) * 1.012, .5), .3, .3) }); for (const [t, f, p] of [[1.1, 1150, -.5], [1.36, 980, -.5], [1.95, 1500, .5], [2.16, 1300, .5], [2.36, 1150, .5]]) w.tambah(t, batuk(f), 1.1, p); for (const t of [0, .16, .9, 1.06, 1.8, 1.96, 2.7, 2.86]) w.tambah(t, bedug(), .3); simpanEfek('pandemi', w)
  const k = new Kanvas(3.6), peluit = lama => { const d = desau(lama, () => 1300, () => 1, .3); return buat(lama, (t, i) => (Math.sin(TAU * 622 * t) + .8 * Math.sin(TAU * 740 * t) + .7 * Math.sin(TAU * 932 * t) + .5 * d[i]) * naikTurun(t, lama, .05, .16)) }
  k.tambah(0, peluit(.34), .34); k.tambah(.46, peluit(.85), .4); for (let t = .3, d = .2, i = 0; t < 3.35; t += d, d = Math.max(.095, d * .93), i++) k.tambah(t, desau(.11, () => i % 4 ? 900 : 620, x => Math.min(1, x / .006) * Math.exp(-x / .032), .6), (i % 4 ? .45 : .85) * naikTurun(t, 3.5, .1, .6), i % 2 ? .2 : -.2); simpanEfek('kereta', k)
  // Teleport: portal terbuka dengan denting naik, lalu nada dan desau yang tersedot turun sampai "blup"
  const e = new Kanvas(2.4); [72, 76, 79, 83, 88].forEach((m, i) => e.tambah(i * .07, denting(hz(m), .5), .4, i % 2 ? .5 : -.5)); let f = 0; const sedot = buat(1.15, t => { f += TAU * 900 * .14 ** (t / 1.15) / SR; return Math.sin(f + 2.2 * Math.sin(TAU * 11 * t)) * naikTurun(t, 1.15, .12, .08) })
  e.tambah(.62, sedot, .45); for (const p of [-.6, .6]) e.tambah(.5, desau(1.3, t => 2600 * .16 ** (t / 1.3), t => naikTurun(t, 1.3, .5, .08), .4), .6, p); e.tambah(1.78, tetes(420, .16), .9); e.tambah(1.78, bedug(), .5); simpanEfek('teleport', e)
}
/** Koin penanda jalur yang terbuka: dentingan logam "kling". Tandukan kerbau: tanah berdebum, badan terbentur, dan serpihan berjatuhan. */
function bunyiBentur() {
  const c = new Kanvas(1.5), logam = (f, d) => buat(d * 5, t => Math.min(1, t / .0008) * [[1, 1, 1], [2.76, .55, .55], [5.4, .3, .28], [8.93, .14, .14]].reduce((a, [n, v, l]) => a + v * Math.sin(TAU * f * n * t) * Math.exp(-t / (d * l)), 0))
  c.tambah(0, logam(1568, .16), .55, -.2); c.tambah(.085, logam(2093, .3), .8, .15); c.tambah(.085, logam(2106, .28), .3, -.4); simpanEfek('kling', c)
  const b = new Kanvas(1.1); let f = 0; b.tambah(0, buat(.5, t => { f += TAU * (52 + 150 * Math.exp(-t / .035)) / SR; return Math.sin(f) * Math.min(1, t / .001) * Math.exp(-t / .13) }), 1.3); b.tambah(0, bedug(), .9); b.tambah(0, desau(.3, t => 1500 * Math.exp(-t / .07) + 260, t => Math.min(1, t / .001) * Math.exp(-t / .045), .6), 1.5)
  b.tambah(.004, kayu(310, .05), .9, -.25); b.tambah(.012, kayu(520, .03), .7, .25); for (let i = 0; i < 9; i++) b.tambah(.12 + .06 * i * (1 + .4 * acak()), kayu(500 + 900 * acak(), .012), .3 * (1 - i / 10), acak() * 1.4 - .7); simpanEfek('tabrak', b)
}
/** Sapaan tiap landmark saat ada pemain yang menginjaknya, urutannya sama dengan baris papan. */
function bunyiLandmark() {
  const o = new Kanvas(2.6); for (const p of [-.5, .5]) o.tambah(0, desau(2.6, t => 500 + 350 * Math.sin(Math.PI * t / 2.6), t => Math.sin(Math.PI * t / 2.6) ** 2, .6), .3, p); [67, 69, 72, 74, 79].forEach((m, i) => o.tambah(.1 + i * .22, bambu(hz(m), .2), .7, i * .2 - .4)); for (let i = 0; i < 13; i++) o.tambah(.3 + 2 * acak(), tetes(420 + 700 * acak()), .3, acak() * 1.6 - .8); simpanEfek('toba', o)
  const r = new Kanvas(2.3); [[0, 72], [.14, 76], [.28, 79], [.42, 76], [.56, 81], [.7, 79], [.84, 84], [1.12, 79], [1.26, 84]].forEach(([t, m], i) => { r.tambah(t, denting(hz(m), .3), .5, i % 2 ? .35 : -.35); r.tambah(t, saron(hz(m), .2), .35, i % 2 ? .35 : -.35) }); for (const [t, n] of [[0, 'dung'], [.28, 'tak'], [.42, 'tak'], [.56, 'dung'], [.84, 'tong'], [1.12, 'tak'], [1.26, 'dung']]) r.tambah(t, kendang[n](), .5); simpanEfek('gadang', r)
  const m = new Kanvas(2.6); [[0, 67, .16], [.18, 67, .16], [.36, 72, .3], [.7, 76, 1.2]].forEach(([t, n, d]) => { m.tambah(t, terompet(hz(n), d), .5, -.2); m.tambah(t, terompet(hz(n - 5), d), .3, .3) }); [84, 88, 91, 96, 100].forEach((n, i) => m.tambah(.7 + i * .08, denting(hz(n), .5), .2, i * .3 - .6)); m.tambah(.7, simbal(1.3), .3); simpanEfek('monas', m)
  const a = new Kanvas(3); [[0, 72], [.18, 76], [.36, 79], [.54, 84]].forEach(([t, n], i) => a.tambah(t, angklung(hz(n), 2 - t), .5, i * .4 - .6)); simpanEfek('angklung', a)
  const b = new Kanvas(3.6); for (const t of [0, 1.25]) { for (const [f, v] of [[1, .7], [2.02, .5], [2.98, .4], [4.1, .2]]) b.tambah(t, denting(294 * f, .8 / Math.sqrt(f)), v * (t ? .8 : 1), f % 2 ? -.2 : .2); b.tambah(t, gong(73, .7), .3) } simpanEfek('borobudur', b)
  const p = new Kanvas(2.6); for (let t = 0, d = .2, i = 0; t < 2.35; t += d, d = Math.max(.098, d * .93), i++) { p.tambah(t, kayu(i % 2 ? 330 : 410, .022), .8 * naikTurun(t, 2.6, .02, .6), -.1); p.tambah(t, desau(.07, () => 800, x => Math.exp(-x / .018), .7), .4 * naikTurun(t, 2.6, .02, .6), .1) } for (let i = 0; i < 9; i++) p.tambah(.5 + 1.7 * acak(), tetes(360 + 400 * acak()), .22, acak() * 1.6 - .8); simpanEfek('klotok', p)
  const c = new Kanvas(2.6); c.tambah(0, gong(98, .7), .5); [...'0213243121324354'].forEach((n, i) => { c.tambah(i * .092, saron(hz(pelog(+n, 76)), .13), .5, i % 2 ? .5 : -.5); if (i % 2 === 0) c.tambah(i * .092, kecrek(), .4, .4) }); for (const n of [76, 83, 88]) c.tambah(1.5, saron(hz(n), .45), .4); c.tambah(1.5, simbal(.9), .35); simpanEfek('bentar', c)
  const k = new Kanvas(3.2), tiup = lama => { let l = 0; return buat(lama, t => { let x = 0; for (const f of [233, 294, 349]) for (let n = 1; n < 7; n++) x += Math.sin(TAU * f * n * t) / n; l += .22 * (x - l); return l * naikTurun(t, lama, .1, .25) }) }
  for (const p of [-.5, .5]) k.tambah(0, desau(3.2, t => 600 + 300 * Math.sin(2 * t), t => .5 * Math.sin(Math.PI * t / 3.2), .6), .5, p); for (const t of [0, .2]) k.tambah(t, denting(1180, .4), .5, .4); k.tambah(.55, tiup(.4), .2); k.tambah(1.1, tiup(1.3), .22); simpanEfek('pinisi', k)
  const d = new Kanvas(2.2); d.tambah(0, bedug(), .7); d.tambah(.12, desau(1.7, t => 620 + 420 * Math.sin(Math.PI * t / 1.7), t => naikTurun(t, 1.7, .15, .6) * (.35 + .65 * Math.abs(Math.sin(TAU * (17 - 4 * t) * t)) ** 1.5), .22), 1); for (const [t, v] of [[1.15, .5], [1.3, .5], [1.45, .8]]) d.tambah(t, kendang.tong(), v); simpanEfek('buas', d)
  const h = new Kanvas(2.3); for (const [t, n, v] of [[0, 'dung', .9], [.18, 'tong', .5], [.27, 'tong', .5], [.45, 'tak', .7], [.63, 'dung', .8], [.81, 'tong', .5], [.9, 'tak', .7], [1.08, 'dung', .9], [1.17, 'tong', .6], [1.26, 'tong', .6], [1.35, 'tak', .8], [1.53, 'dung', 1]]) { h.tambah(t, kendang[n](), v, n === 'tak' ? .3 : -.2); if (n === 'tak') h.tambah(t, kecrek(), .6, .5) } for (const [t, m] of [[0, 67], [.45, 70], [.9, 67], [1.53, 72]]) h.tambah(t, bambu(hz(m), .2), .45, .1); simpanEfek('honai', h)
}
/** Selama Kerbau Lepas: 8 birama, 160 ketuk per menit. Gendang berderap seperti kaki kerbau, nadanya naik setiap dua birama. */
function musikKerbau() {
  const q = 60 / 160, e = q / 4, k = new Kanvas(q * 4 * 8, true), DASAR = [0, 1, 0, 2], ANYAM = ['0101021201010312', '2121324321213424']
  for (let i = 0; i < 8; i++) {
    const T = i * q * 4, b = Math.floor(i / 2), akhir = i % 2 === 1, dasar = pelog(DASAR[b], 45)
    if (!akhir) { k.tambah(T, gong(hz(dasar) / 2, 1), .6); k.tambah(T, simbal(.8), .22, -.4) }
    pukul(k, T, e, 'O.xOO.xOO.xOO.xO', bedug, .5); pukul(k, T, e, akhir ? 'x.xOx.xOxxOOxxOO' : 'x.xOx.xOx.xOx.xO', kendang.tong, .4, .3); pukul(k, T, e, '....O.......O.OO', kendang.tak, .42, -.35); pukul(k, T, e, 'xOxOxOxOxOxOxOxO', kecrek, .14, .6)
    ;[...'0.000.0070.00.70'].forEach((c, j) => { if (c !== '.') { const m = dasar + (c === '7' ? 12 : 0); k.tambah(T + j * e, petik(hz(m), .22), .5, -.1); k.tambah(T + j * e, bambu(hz(m + 12), .09), .22, .1) } })
    ;[...ANYAM[b > 1 ? 1 : 0]].forEach((c, j) => k.tambah(T + j * e, saron(hz(pelog(+c + b, 69)), .11), .12 + .03 * b, j % 2 ? .5 : -.5))
    if (b > 0) for (const [j, n, d] of akhir ? [[0, 4, 3], [4, 3, 3], [8, 2, 6]] : [[0, 3, 6], [8, 4, 6]]) k.tambah(T + j * e, terompet(hz(pelog(n + DASAR[b], 57)), d * e), .2, 0)
  }
  padatkan(k, 1.9); untukGame('kerbau', k)
}
/** Rongga suara: beberapa penyaring yang memperkuat nada tertentu. pita(t) memberi [frekuensi, lebar, kuat] tiap penyaring. */
function rongga(lama, sumber, pita, bentuk) {
  const S = pita(0).map(() => [0, 0]); return buat(lama, t => { const x = sumber(t); let y = 0; for (const [i, [f, lebar, kuat]] of pita(t).entries()) { const k = 2 * Math.sin(Math.PI * f / SR), h = x - S[i][1] - lebar / f * S[i][0]; S[i][0] += k * h; S[i][1] += k * S[i][0]; y += S[i][0] * kuat } return y * bentuk(t) })
}
/** Gelombang gergaji yang nadanya berubah menurut f(t). */
const gergaji = f => { let q = 0; return t => { q += f(t) / SR; q -= Math.floor(q); return q * 2 - 1 } }

/** Kalah duel: terompet bersumbat, tiga nada turun lalu satu nada panjang yang melorot. */
function terompetKalah() {
  const k = new Kanvas(1.75); let t = 0
  for (const [n, lama] of [[70, .27], [69, .27], [68, .27], [67, .85]]) {
    const akhir = lama > .5, f = u => hz(n - (akhir ? 1.6 * (u / lama) ** 2 : 0)) * (1 + (akhir ? .022 * Math.min(1, u / .25) * Math.sin(TAU * 6 * u) : 0)), buka = u => Math.sin(Math.PI * Math.min(1, u / lama)) ** .7
    k.tambah(t, rongga(lama, gergaji(f), u => [[420 + 650 * buka(u), 190, 1], [1300 + 700 * buka(u), 260, .55], [2700, 420, .16]], u => naikTurun(u, lama, .025, akhir ? .3 : .06)), 1); t += lama - .005
  } simpanEfek('kalah', k)
}
/** Swoosh naik tangga, gulungan genderang pemenang duel, dan tepuk tangan penonton. */
function bunyiPesta() {
  const a = new Kanvas(.75)
  for (const p of [-.5, .5]) { let b = 0, l = 0; a.tambah(0, buat(.75, t => { const u = t / .75, f = 380 + 3400 * u ** 1.6, k = 2 * Math.sin(Math.PI * f / SR), h = derau() - l - .34 * b; b += k * h; l += k * b; return b * Math.sin(Math.PI * u ** .75) ** 2 * (1 + .1 * p) }), 1, p * (1 - .4 * p)) } simpanEfek('ayun', a)
  const g = new Kanvas(1.9); for (let t = 0, i = 0; t < .82; t += .034 + derau() * .003, i++) g.tambah(t, senar(), (.16 + .6 * (t / .82) ** 1.7) * (i % 2 ? .86 : 1), i % 2 ? .22 : -.22)
  g.tambah(.86, senar(), 1.25); g.tambah(.86, bedug(), .4); g.tambah(.86, simbal(1), .8, .2); simpanEfek('gulung', g)
  const t = new Kanvas(6); for (let o = 0; o < 46; o++) { const jeda = .17 + .13 * acak(), p = acak() * 1.8 - .9, v = .35 + .65 * acak(), berhenti = 3.6 + 2.2 * acak(); for (let s = .35 * acak() ** 2; s < berhenti; s += jeda * (.88 + .24 * acak())) t.tambah(s, tepuk(), v * Math.min(1, .35 + s / .5) * Math.min(1, (berhenti - s) / 1.4 + .15), p) } simpanEfek('tepuk', t)
}
/** Mesin diesel satu silinder yang baru dinyalakan: tok, tok, tok yang makin rapat, lalu tetap. */
function mesinKlotok() {
  const k = new Kanvas(4.6), letup = kuat => { let l = 0, b = 0; return buat(.3, t => { const d = derau(); l += .16 * (d - l); b += .5 * (d - b); return Math.min(1, t / .0012) * (kuat * Math.sin(TAU * (62 * t + 85 * .02 * (1 - Math.exp(-t / .02)))) * Math.exp(-t / .06) + .55 * Math.sin(TAU * 236 * t) * Math.exp(-t / .024) + .4 * Math.sin(TAU * 415 * t) * Math.exp(-t / .014) + 1.5 * l * Math.exp(-t / .045) + .35 * b * Math.exp(-t / .006)) }) }
  for (let t = 0, i = 0; t < 4.2; i++) { const jeda = Math.max(.17, .36 - i * .024), v = i < 3 ? 1 : .86 + .12 * acak(); k.tambah(t, letup(1), v, -.05); k.tambah(t + jeda * .48, kayu(178, .012), .14, .25); t += jeda * (1 + derau() * .03) }
  simpanEfek('mesin', k)
}
/** Tiga angklung digetarkan bersama, sepanjang goyangannya di papan. */
function angklungGetar() { const k = new Kanvas(1.5); [[72, -.4], [76, 0], [79, .4], [84, .15]].forEach(([n, p], i) => k.tambah(i * .012, angklung(hz(n), .92), i > 2 ? .3 : .5, p)); simpanEfek('getar', k) }
function efekSendiri() {
  const e = new Kanvas(1.7); [79, 84, 88, 91].forEach((m, i) => { e.tambah(i * .075, denting(hz(m), .32), .5, i * .2 - .3); e.tambah(i * .075, bambu(hz(m), .12), .6, i * .2 - .3) }); simpanEfek('enam', e)
  const l = new Kanvas(.35); l.tambah(0, bambu(hz(72), .07), .8); l.tambah(0, kayu(hz(72) / 2, .02), .5); simpanEfek('lompat', l)   // satu langkah; nadanya dinaikkan saat dimainkan
}
// Suara manusia: pulsa pita suara yang dilewatkan ke lima resonansi mulut. Semua masukan boleh berubah menurut waktu.
// f: nada dalam hertz, vokal: [F1, F2, F3], kuat: 0 sampai 1, serak: 0 sampai 1 (parau saat berteriak), napas: banyaknya desis napas.
function mulut({ lama, f, vokal, kuat, serak = () => 0, napas = () => .04 }) {
  const Q = 2, R = SR * Q, n = Math.round(lama * R), x = new Float32Array(Math.round(lama * SR)), z = Array.from({ length: 5 }, () => [0, 0]), LB = [130, 170, 260, 380, 520]
  let fase = 0, lalu = 0, putaran = 0, goyang = 0, geser = 0, redam = 1, desis = 0, dc = 0, K = [], tampung = 0
  for (let i = 0; i < n; i++) {
    const t = i / R
    if (i % 64 === 0) {
      goyang += .06 * (derau() - goyang); const [a, b, c] = vokal(t)
      K = [a, b, c, 4700, 6100].map((F, j) => { const r = Math.exp(-Math.PI * LB[j] / R), B = 2 * r * Math.cos(TAU * F / R), C = -r * r; return [1 - B - C, B, C] })
    }
    const parau = serak(t); fase += f(t) * (1 + .05 * goyang + geser) / R
    if (fase >= 1) { fase -= 1; putaran++; geser = derau() * (.004 + .035 * parau); redam = 1 - parau * (putaran % 2 ? .45 : 0) - .25 * parau * acak() }
    const buka = .42, tutup = .16, g = fase < buka ? .5 * (1 - Math.cos(Math.PI * fase / buka)) : fase < buka + tutup ? Math.cos(Math.PI / 2 * (fase - buka) / tutup) : 0
    desis += .5 * (derau() - desis); let y = (g - lalu) * R / 9000 * redam + desis * napas(t) * (.35 + .65 * g) * 2.2; lalu = g; y *= kuat(t)
    for (let j = 0; j < 5; j++) { const [A, B, C] = K[j], h = A * y + B * z[j][0] + C * z[j][1]; z[j][1] = z[j][0]; z[j][0] = h; y = h }
    tampung += y / Q; if (i % Q === Q - 1) { const k = (i - Q + 1) / Q, v = Math.tanh(1.1 * tampung); dc += .02 * (v - dc); if (k < x.length) x[k] = v - dc; tampung = 0 }
  }
  return x
}
/** Garis yang menghubungkan titik [detik, nilai] dengan lengkung halus; nilainya boleh berupa deret. */
const garis = (...T) => t => { if (t <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (t < T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i], u = (t - a) / (b - a), k = u * u * (3 - 2 * u); return Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * k) : x + (y - x) * k } return T.at(-1)[1] }
/** Empat suara Bokem. Waktunya mengikuti gerakan nomor 9 di gerak.js, jadi detik 0 di sini adalah detik 0 gerakannya. */
function suaraBokem() {
  const A = [1080, 1650, 3300], E = [720, 2450, 3500], I = [400, 3050, 3900], U = [430, 1000, 3100], getar = (t, laju, dalam) => 1 + dalam * Math.sin(TAU * laju * t)
  const pantulan = (k, t, x, kuat = 1) => { k.tambah(t, x, kuat); for (const [d, v, p] of [[.031, .22, -.8], [.047, .18, .8], [.083, .1, -.4], [.119, .07, .5]]) k.tambah(t + d, x, kuat * v, p) }

  // senang: "ye, ye, yeeey", satu seruan di tiap lompatan
  const s = new Kanvas(2.4); for (const [t, lama, f0, f1, f2] of [[.22, .42, 400, 540, 450], [.84, .42, 440, 600, 490], [1.44, .8, 470, 720, 560]]) {
    const p = lama > .6; pantulan(s, t, mulut({ lama, f: u => garis([0, f0], [lama * .4, f1], [lama, f2])(u) * getar(u, 6.5, p ? .018 : 0), vokal: garis([0, I], [.1, E], [lama * .6, E], [lama, I]), kuat: garis([0, 0], [.03, 1], [lama * .65, .9], [lama, 0]), serak: () => .12 }), .9) } simpanEfek('bokem-senang', s)

  // takut: satu jeritan panjang yang naik cepat lalu gemetar
  const j = new Kanvas(1.9); pantulan(j, .16, mulut({ lama: 1.5, f: t => garis([0, 430], [.16, 860], [.9, 930], [1.5, 640])(t) * getar(t, 8.5, .03), vokal: garis([0, U], [.09, A], [1.2, A], [1.5, [850, 1500, 3200]]), kuat: garis([0, 0], [.05, 1], [1.05, .95], [1.5, 0]), serak: garis([0, .1], [.3, .4], [1.5, .3]), napas: () => .07 })); simpanEfek('bokem-takut', j)

  // sedih: dua tangisan "huwaaa" dengan tarikan napas di antaranya, ditutup isakan
  const n = new Kanvas(3.1), tangis = (lama, tinggi) => mulut({ lama, f: t => garis([0, 330], [.22, tinggi], [lama * .55, tinggi * .9], [lama, 300])(t) * getar(t, 5.6, .045), vokal: garis([0, U], [.1, U], [.26, A], [lama * .8, A], [lama, [760, 1450, 3200]]), kuat: t => garis([0, 0], [.09, .5], [.25, 1], [lama * .6, .85], [lama, 0])(t) * (1 - .22 * (.5 + .5 * Math.sin(TAU * 5.6 * t + 1))), serak: () => .22, napas: garis([0, .3], [.12, .05], [lama, .09]) })
  pantulan(n, .28, tangis(1.05, 560)); n.tambah(1.36, desau(.17, t => 1500 + 5000 * t, t => Math.sin(Math.PI * t / .17) ** 2, .35), .2); pantulan(n, 1.54, tangis(1.05, 610)); for (const t of [2.62, 2.78]) n.tambah(t, desau(.1, u => 2300 + 9000 * u, u => Math.sin(Math.PI * u / .1) ** 2, .3), .16); simpanEfek('bokem-sedih', n)

  // menang: es disedot sampai habis, menelan, lalu Teriakan Gempa; topi jatuh lagi di kepala pada detik 2,48
  const g = new Kanvas(3.1); let buih = 0; g.tambah(.22, desau(.62, t => 700 + 1500 * (t / .62) ** 2, t => { buih += .02 * (derau() - buih); return naikTurun(t, .62, .08, .05) * (.35 + .65 * Math.abs(Math.sin(TAU * (14 + 16 * t) * t + 9 * buih))) }, .22), .95)
  g.tambah(.9, buat(.12, t => Math.sin(TAU * (260 * t - 700 * t * t)) * Math.sin(Math.PI * t / .12)), .5)
  pantulan(g, 1.12, mulut({ lama: 1.32, f: t => garis([0, 300], [.14, 590], [.7, 680], [1.05, 640], [1.32, 380])(t) * getar(t, 7, .02), vokal: garis([0, U], [.08, U], [.17, A], [1.05, A], [1.32, [800, 1400, 3200]]), kuat: garis([0, 0], [.08, .7], [.17, 1], [1, 1], [1.32, 0]), serak: garis([0, .1], [.2, .55], [1.32, .4]), napas: () => .09 }), 1)
  g.tambah(1.2, bedug(), .55); g.tambah(1.22, buat(1.1, t => Math.sin(TAU * 58 * t) * (.6 + .4 * Math.sin(TAU * 13 * t)) * naikTurun(t, 1.1, .08, .3)), .3); g.tambah(2.48, kayu(240, .04), .55); simpanEfek('bokem-menang', g)
}
const BUAT = { efek: () => { potongRekaman(); efekSendiri(); bunyiLangka(); bunyiLandmark(); bunyiPesta(); bunyiBentur(); mesinKlotok(); angklungGetar(); terompetKalah(); suaraBokem() }, bokem: suaraBokem, kalah: terompetKalah, bentur: bunyiBentur, rekaman: potongRekaman, langka: bunyiLangka, landmark: bunyiLandmark, buas: musikKerbau, pesta: bunyiPesta, menang: musikMenang, menu: musikSantai, santai: blueSky, gelut: musikGelut, duel: musikDuel, kerbau: kerbauTegang, stasiun: pembukaStasiun, kocok: daduKocok, mendarat: daduMendarat, enam: angkaEnam, lompat, mesin: mesinKlotok, getar: angklungGetar }, mau = process.argv.slice(2)
for (const [n, f] of Object.entries(BUAT)) if (!mau.length || mau.includes(n)) f()
