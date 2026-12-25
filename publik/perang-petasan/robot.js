// Enam robot Perang Petasan. Kaki di y = 0, menghadap +z, satuan = satu kotak arena.
import { bayang, bola, cincin, pendar, kelompok, kotak, lukisan, silinder, tulisan } from './bentuk.js'

export const ROBOT = [
  { id: 'paket', nama: 'Si Paket', skill: 'Kotak tameng', warna: '#EE8A2B' },
  { id: 'horeg', nama: 'DJ Horeg', skill: 'Gelombang suara', warna: '#7347CF' },
  { id: 'pelari', nama: 'Si Pelari', skill: 'Lari kebal', warna: '#E5433D' },
  { id: 'streamer', nama: 'Streamer Game', skill: 'Klon hologram', warna: '#15AFA4' },
  { id: 'pendaki', nama: 'Pendaki Healing', skill: 'Healing', warna: '#3F9E58' },
  { id: 'mancing', nama: 'Mancing Mania', skill: 'Tarik pancing', warna: '#2F72BF' },
]
const GELAP = '#2B2E37', ABU = '#8C94A3', PUTIH = '#F3F0E8', R = { r: 0.04 }

/** Layar wajah gelap dengan mata menyala; bentuk matanya beda tiap robot. */
function wajah(induk, w, h, z, y, warna, mata) {
  kotak(induk, w, h, 0.03, '#161A22', { r: 0.015, y, z, kasar: 0.08 }); pendar(induk, warna, w * 1.15, { y, z: z + 0.05, kuat: 0.09 })
  const coret = gambar => lukisan(induk, w * 0.92, h * 0.9, goresan(warna, gambar), { y, z: z + 0.017, nyala: 0.9 })
  duaMuka(induk, [coret(mata)], coret(mataSilang))
}
const goresan = (warna, gambar) => (g, cw, ch) => { g.strokeStyle = g.fillStyle = warna; g.lineWidth = ch * 0.11; g.lineCap = 'round'; gambar(g, cw, ch) }
/** Muka biasa dan muka gugur disimpan di kepala; animasi.js yang menukarnya. */
function duaMuka(kepala, biasa, sedih) {
  sedih.visible = false
  kepala.parent.userData.muka = [{ set visible(v) { for (const m of biasa) m.visible = v }, get visible() { return biasa[0].visible } }, sedih]
}
/** Mata silang dan mulut melengkung turun. */
const mataSilang = (c, w, h) => {
  for (const x of [0.3, 0.7]) { c.beginPath(); for (const s of [-1, 1]) { c.moveTo(w * x - h * 0.14, h * (0.38 - 0.14 * s)); c.lineTo(w * x + h * 0.14, h * (0.38 + 0.14 * s)) } c.stroke() }
  lengkung(c, w, h, 0.5, 0.86, 0.15)
}
const titik = (g, w, h, x, r) => { g.beginPath(); g.arc(w * x, h * 0.45, h * r, 0, 7); g.fill() }
const lengkung = (g, w, h, x, y, r, atas = true) => { g.beginPath(); g.arc(w * x, h * y, h * r, atas ? Math.PI : 0, atas ? 0 : Math.PI); g.stroke() }

/** Sendi berporos di (x, y, z). Isinya tetap ditulis dengan koordinat robot; animasi memutar porosnya. */
function sendi(S, nama, induk, x, y, z = 0) { const poros = kelompok(induk, x, y, z), isi = kelompok(poros, -x, -y, -z); S[nama] = poros; return isi }
const kaki = (S, s, induk, x, y) => sendi(S, s < 0 ? 'kakiKi' : 'kakiKa', induk, s * x, y)

/** Lengan dua ruas menggantung dari bahu. sisi: -1 kiri, 1 kanan. */
function lengan(S, induk, sisi, x, y, tebal, panjang, warna, tangan, { maju = 0, tekuk = -0.3 } = {}) {
  const bahu = kelompok(induk, sisi * x, y, 0); bahu.rotation.set(maju, 0, sisi * 0.16)
  S[sisi < 0 ? 'bahuKi' : 'bahuKa'] = bahu; bola(bahu, tebal * 0.62, GELAP)
  kotak(bahu, tebal, panjang, tebal, warna, { ...R, y: -panjang * 0.55 })
  const siku = kelompok(bahu, 0, -panjang * 1.05, 0); siku.rotation.x = tekuk; S[sisi < 0 ? 'sikuKi' : 'sikuKa'] = siku
  kotak(siku, tebal * 1.12, panjang * 0.8, tebal * 1.12, warna, { ...R, y: -panjang * 0.4 })
  kotak(siku, tebal * 0.95, tebal * 0.9, tebal * 1.1, tangan, { ...R, y: -panjang * 0.9 })
  return siku
}

const BUAT = {
  paket(g, w, S) {
    S.tapak = []
    for (const s of [-1, 1]) {   // roda tank
      const k = kaki(S, s, g, 0.27, 0.135)
      kotak(k, 0.2, 0.25, 0.68, GELAP, { r: 0.11, x: s * 0.27, y: 0.135 })
      for (const z of [-0.2, 0, 0.2]) { silinder(k, 0.078, 0.078, 0.22, ABU, { x: s * 0.275, y: 0.13, z, rz: Math.PI / 2, logam: 0.6, kasar: 0.35 }); silinder(k, 0.028, 0.028, 0.232, w, { x: s * 0.275, y: 0.13, z, rz: Math.PI / 2 }) }
      for (let z = -0.22; z <= 0.23; z += 0.11) S.tapak.push(kotak(k, 0.21, 0.025, 0.05, '#4A4F5C', { x: s * 0.27, y: 0.268, z }))
    }
    kotak(g, 0.36, 0.12, 0.4, GELAP, { y: 0.24 })
    const atas = sendi(S, 'atas', g, 0, 0.3)
    kotak(atas, 0.62, 0.42, 0.44, w, { r: 0.07, y: 0.51 }); kotak(atas, 0.635, 0.07, 0.455, PUTIH, { y: 0.4 })
    tulisan(atas, 'PKT', 0.24, 0.11, { x: -0.1, y: 0.58, z: 0.222 }); for (let i = 0; i < 6; i++) kotak(atas, i % 3 ? 0.012 : 0.022, 0.11, 0.01, GELAP, { x: 0.08 + i * 0.033, y: 0.58, z: 0.222 })
    silinder(atas, 0.09, 0.11, 0.08, GELAP, { y: 0.75 })
    const kepala = sendi(S, 'kepala', atas, 0, 0.78)
    kotak(kepala, 0.5, 0.29, 0.38, PUTIH, { r: 0.07, y: 0.92 })
    wajah(kepala, 0.4, 0.19, 0.19, 0.91, '#5CF2FF', (c, cw, ch) => { titik(c, cw, ch, 0.3, 0.17); titik(c, cw, ch, 0.7, 0.17); lengkung(c, cw, ch, 0.5, 0.68, 0.14, false) })
    kotak(kepala, 0.52, 0.11, 0.41, w, { r: 0.05, y: 1.09 }); kotak(kepala, 0.46, 0.035, 0.2, w, { r: 0.015, y: 1.055, z: 0.27 }); tulisan(kepala, 'KURIR', 0.22, 0.07, { latar: PUTIH, y: 1.1, z: 0.207 })
    for (const s of [-1, 1]) lengan(S, atas, s, 0.37, 0.64, 0.13, 0.19, w, GELAP, { tekuk: -0.45 })
    const tas = kelompok(sendi(S, 'ekor', atas, 0, 0.7, -0.3), 0, 0.7, -0.37); kotak(tas, 0.56, 0.5, 0.3, '#C99356', { kasar: 0.9, tekstur: 'kardus' }); kotak(tas, 0.1, 0.51, 0.31, '#E7C98A'); kotak(tas, 0.34, 0.2, 0.24, '#B57F45', { y: 0.35, x: 0.07, ry: 0.25, kasar: 0.9, tekstur: 'kardus' }); tulisan(tas, 'FRAGILE', 0.3, 0.09, { latar: '#C99356', warna: '#B0322C', ry: Math.PI, z: -0.152, y: 0.08 })
  },
  horeg(g, w, S) {
    const neon = '#35F2C9', pink = '#FF5BA8'
    for (const s of [-1, 1]) { const k = kaki(S, s, g, 0.2, 0.3); kotak(k, 0.24, 0.22, 0.28, w, { ...R, x: s * 0.2, y: 0.18 }); kotak(k, 0.28, 0.1, 0.38, GELAP, { ...R, x: s * 0.2, y: 0.05, z: 0.03 }); kotak(k, 0.29, 0.025, 0.39, neon, { x: s * 0.2, y: 0.02, z: 0.03, nyala: 0.8 }) }
    const atas = sendi(S, 'atas', g, 0, 0.3)
    kotak(atas, 0.82, 0.74, 0.48, GELAP, { r: 0.06, y: 0.66, tekstur: 'kain', kasar: 0.6 }); kotak(atas, 0.84, 0.05, 0.5, w, { y: 0.32 }); kotak(atas, 0.84, 0.05, 0.5, w, { y: 1.0 })
    const speaker = (x, y, r, warna, g = atas) => { silinder(g, r, r, 0.04, '#3A3846', { x, y, z: 0.245, rx: Math.PI / 2 }); cincin(g, r, r * 0.13, warna, { x, y, z: 0.268, nyala: 1.3 }); pendar(g, warna, r * 2.6, { x, y, z: 0.3, kuat: 0.28 }); silinder(g, r * 0.66, r * 0.34, 0.05, '#15141B', { x, y, z: 0.264, rx: -Math.PI / 2 }); bola(g, r * 0.3, ABU, { x, y, z: 0.27, logam: 0.7, kasar: 0.3 }) }
    speaker(0, 0.55, 0.2, neon, sendi(S, 'ekor', atas, 0, 0.55, 0.25)); speaker(-0.22, 0.86, 0.095, pink); speaker(0.22, 0.86, 0.095, pink)
    const kepala = sendi(S, 'kepala', atas, 0, 1.06)
    kotak(kepala, 0.38, 0.26, 0.32, w, { r: 0.06, y: 1.19 })
    kotak(kepala, 0.34, 0.09, 0.03, '#12141B', { y: 1.21, z: 0.165, r: 0.01, kasar: 0.15 })
    duaMuka(kepala, [...[-0.09, 0.09].map(x => kotak(kepala, 0.11, 0.035, 0.01, pink, { x, y: 1.215, z: 0.183, nyala: 1 })), kotak(kepala, 0.16, 0.025, 0.01, neon, { y: 1.11, z: 0.162, nyala: 1 })], lukisan(kepala, 0.3, 0.17, goresan(pink, mataSilang), { y: 1.17, z: 0.187, nyala: 1 }))
    kotak(kepala, 0.4, 0.08, 0.34, GELAP, { r: 0.04, y: 1.35 }); kotak(kepala, 0.3, 0.03, 0.18, pink, { y: 1.325, z: -0.24 })
    for (const s of [-1, 1]) {   // corong toa di bahu
      const toa = kelompok(atas, s * 0.34, 1.14, -0.02); toa.rotation.set(0, s * 0.35, 0)
      silinder(toa, 0.04, 0.05, 0.1, ABU, { y: -0.07 }); silinder(toa, 0.135, 0.05, 0.24, '#D9DCE3', { z: 0.04, rx: Math.PI / 2 }); silinder(toa, 0.1, 0.1, 0.01, '#15141B', { z: 0.165, rx: Math.PI / 2 }); cincin(toa, 0.135, 0.016, pink, { z: 0.162 })
      lengan(S, atas, s, 0.49, 0.84, 0.16, 0.23, w, neon, { tekuk: -0.5 })
    }
    for (let i = 0; i < 7; i++) { const h = [0.1, 0.2, 0.32, 0.24, 0.36, 0.18, 0.12][i]; kotak(atas, 0.07, h, 0.04, i % 2 ? neon : pink, { x: -0.27 + i * 0.09, y: 0.45 + h / 2, z: -0.262, nyala: 0.8 }) }
  },
  pelari(g, w, S) {
    for (const s of [-1, 1]) {   // kaki per
      const k = kaki(S, s, g, 0.12, 0.62)
      for (let i = 0; i < 6; i++) cincin(k, 0.066, 0.019, ABU, { x: s * 0.12, y: 0.14 + i * 0.058, rx: Math.PI / 2 + 0.09, logam: 0.8, kasar: 0.3 })
      silinder(k, 0.022, 0.022, 0.36, GELAP, { x: s * 0.12, y: 0.29 }); kotak(k, 0.15, 0.17, 0.16, w, { ...R, x: s * 0.12, y: 0.56 })
      kotak(k, 0.17, 0.095, 0.34, PUTIH, { r: 0.045, x: s * 0.12, y: 0.085, z: 0.06 }); kotak(k, 0.18, 0.035, 0.35, w, { x: s * 0.12, y: 0.02, z: 0.06 }); kotak(k, 0.172, 0.022, 0.16, GELAP, { x: s * 0.12, y: 0.1, z: 0.03 })
    }
    const b = kelompok(g, 0, 0.66, 0); b.rotation.x = 0.12; S.atas = b   // badan condong seperti berlari
    kotak(b, 0.34, 0.14, 0.24, GELAP, { ...R, y: 0.04 }); kotak(b, 0.37, 0.4, 0.26, PUTIH, { r: 0.07, y: 0.3 }); for (const s of [-1, 1]) kotak(b, 0.06, 0.4, 0.268, w, { x: s * 0.16, y: 0.3 }); tulisan(b, '07', 0.17, 0.13, { y: 0.26, z: 0.146 })
    silinder(b, 0.05, 0.05, 0.1, ABU, { y: 0.54 })
    const kepala = sendi(S, 'kepala', b, 0, 0.56)
    kotak(kepala, 0.35, 0.3, 0.31, '#C9CDD6', { r: 0.08, y: 0.72 })
    wajah(kepala, 0.27, 0.15, 0.155, 0.7, '#FFD23F', (c, cw, ch) => { c.beginPath(); c.moveTo(cw * 0.18, ch * 0.3); c.lineTo(cw * 0.4, ch * 0.45); c.moveTo(cw * 0.82, ch * 0.3); c.lineTo(cw * 0.6, ch * 0.45); c.stroke(); titik(c, cw, ch, 0.3, 0.12); titik(c, cw, ch, 0.7, 0.12) })
    kotak(kepala, 0.365, 0.065, 0.325, w, { y: 0.795 }); const ikat = sendi(S, 'ekor', kepala, 0, 0.775, -0.16); for (const [s, a] of [[-1, 0.35], [1, -0.05]]) kotak(ikat, 0.05, 0.035, 0.26, w, { x: s * 0.05, y: 0.775, z: -0.27, rx: a, ry: s * 0.25 })
    for (const s of [-1, 1]) lengan(S, b, s, 0.23, 0.43, 0.085, 0.19, w, PUTIH, { maju: -s * 0.55, tekuk: -1.35 })
  },
  streamer(g, w, S) {
    const pink = '#FF5C96'
    for (const s of [-1, 1]) { const k = kaki(S, s, g, 0.11, 0.24); kotak(k, 0.13, 0.15, 0.15, GELAP, { ...R, x: s * 0.11, y: 0.17 }); kotak(k, 0.17, 0.1, 0.27, PUTIH, { r: 0.045, x: s * 0.11, y: 0.06, z: 0.04 }); kotak(k, 0.175, 0.025, 0.275, pink, { x: s * 0.11, y: 0.015, z: 0.04 }) }
    const atas = sendi(S, 'atas', g, 0, 0.25)
    kotak(atas, 0.38, 0.3, 0.29, GELAP, { r: 0.08, y: 0.39 }); tulisan(atas, 'LIVE', 0.18, 0.08, { latar: '#E5262B', warna: PUTIH, y: 0.4, z: 0.148 })
    const kepala = sendi(S, 'kepala', atas, 0, 0.58)
    kotak(kepala, 0.72, 0.56, 0.52, w, { r: 0.13, y: 0.85 })
    wajah(kepala, 0.56, 0.34, 0.26, 0.84, '#A8FF5C', (c, cw, ch) => { c.lineWidth = ch * 0.09; lengkung(c, cw, ch, 0.28, 0.45, 0.14); lengkung(c, cw, ch, 0.72, 0.45, 0.14); lengkung(c, cw, ch, 0.5, 0.62, 0.17, false) })
    kotak(kepala, 0.82, 0.075, 0.13, GELAP, { r: 0.03, y: 1.175 }); for (const s of [-1, 1]) { kotak(kepala, 0.06, 0.3, 0.1, GELAP, { x: s * 0.385, y: 1.03 }); silinder(kepala, 0.19, 0.19, 0.12, pink, { x: s * 0.42, y: 0.85, rz: Math.PI / 2 }); silinder(kepala, 0.11, 0.11, 0.135, GELAP, { x: s * 0.425, y: 0.85, rz: Math.PI / 2 }); cincin(kepala, 0.135, 0.016, '#A8FF5C', { x: s * 0.487, y: 0.85, ry: Math.PI / 2, nyala: 0.8 }) }
    const mik = sendi(S, 'ekor', kepala, -0.42, 0.75, 0)
    kotak(mik, 0.035, 0.035, 0.34, GELAP, { x: -0.44, y: 0.73, z: 0.17, rx: 0.3 }); kotak(mik, 0.17, 0.035, 0.035, GELAP, { x: -0.37, y: 0.68, z: 0.33 }); bola(mik, 0.055, pink, { x: -0.27, y: 0.68, z: 0.33 })
    lengan(S, atas, -1, 0.24, 0.48, 0.09, 0.12, w, PUTIH)
    const s = lengan(S, atas, 1, 0.24, 0.48, 0.09, 0.12, w, PUTIH, { maju: -0.5, tekuk: -1.1 }); kotak(s, 0.2, 0.05, 0.11, GELAP, { r: 0.025, y: -0.17, z: 0.04 }); for (const x of [-0.05, 0.05]) bola(s, 0.022, x < 0 ? pink : '#A8FF5C', { x, y: -0.14, z: 0.04, nyala: 0.6 })
  },
  pendaki(g, w, S) {
    const khaki = '#CDB07A', coklat = '#7A4E2D', oranye = '#F07C2E'
    for (const s of [-1, 1]) { const k = kaki(S, s, g, 0.11, 0.3); kotak(k, 0.13, 0.17, 0.15, khaki, { ...R, x: s * 0.11, y: 0.22 }); kotak(k, 0.18, 0.14, 0.28, coklat, { r: 0.05, x: s * 0.11, y: 0.085, z: 0.04 }); kotak(k, 0.19, 0.035, 0.29, GELAP, { x: s * 0.11, y: 0.018, z: 0.04 }); kotak(k, 0.1, 0.02, 0.02, '#F2D48A', { x: s * 0.11, y: 0.13, z: 0.185 }) }
    const atas = sendi(S, 'atas', g, 0, 0.31)
    kotak(atas, 0.4, 0.34, 0.28, khaki, { r: 0.07, y: 0.47 }); for (const s of [-1, 1]) kotak(atas, 0.065, 0.35, 0.3, coklat, { x: s * 0.13, y: 0.47 }); kotak(atas, 0.33, 0.045, 0.3, coklat, { y: 0.46 })
    const kepala = sendi(S, 'kepala', atas, 0, 0.66)
    kotak(kepala, 0.4, 0.3, 0.34, PUTIH, { r: 0.08, y: 0.8 })
    wajah(kepala, 0.31, 0.17, 0.17, 0.77, '#FFB347', (c, cw, ch) => { lengkung(c, cw, ch, 0.3, 0.5, 0.15); lengkung(c, cw, ch, 0.7, 0.5, 0.15); lengkung(c, cw, ch, 0.5, 0.68, 0.11, false) })
    silinder(kepala, 0.31, 0.33, 0.045, w, { y: 0.945 }); silinder(kepala, 0.18, 0.23, 0.15, w, { y: 1.04 }); silinder(kepala, 0.222, 0.228, 0.04, coklat, { y: 0.99 })
    const tas = kelompok(sendi(S, 'ekor', atas, 0, 0.6, -0.2), 0, 0.82, -0.33); kotak(tas, 0.52, 0.78, 0.3, w, { r: 0.1, tekstur: 'kain', kilap: false, kasar: 0.85 }); kotak(tas, 0.4, 0.26, 0.09, '#2F7E46', { r: 0.035, y: -0.2, z: -0.18 }); kotak(tas, 0.5, 0.1, 0.32, coklat, { r: 0.03, y: 0.24 })
    for (const s of [-1, 1]) kotak(tas, 0.1, 0.34, 0.22, '#2F7E46', { r: 0.035, x: s * 0.3, y: -0.14 })
    silinder(tas, 0.12, 0.12, 0.64, oranye, { y: 0.5, rz: Math.PI / 2 }); for (const x of [-0.18, 0.18]) silinder(tas, 0.126, 0.126, 0.045, coklat, { x, y: 0.5, rz: Math.PI / 2 })
    silinder(tas, 0.012, 0.012, 0.5, ABU, { x: -0.31, y: 0.34, z: 0.06, logam: 0.7 })
    const lampu = kelompok(tas, 0.4, 0.02, 0.06); cincin(lampu, 0.04, 0.008, GELAP, { y: 0.14 }); silinder(lampu, 0.06, 0.08, 0.045, GELAP, { y: 0.085 }); silinder(lampu, 0.062, 0.062, 0.11, '#FFD86B', { nyala: 1 }); pendar(lampu, '#FFC257', 0.24, { kuat: 0.22 }); silinder(lampu, 0.08, 0.07, 0.035, GELAP, { y: -0.07 })
    for (const s of [-1, 1]) lengan(S, atas, s, 0.26, 0.58, 0.095, 0.14, khaki, coklat)
  },
  mancing(g, w, S) {
    const rompi = '#BFA86E', jerami = '#E3C98A', sepatu = '#66742F'
    for (const s of [-1, 1]) { const k = kaki(S, s, g, 0.15, 0.24); kotak(k, 0.18, 0.17, 0.2, sepatu, { ...R, x: s * 0.15, y: 0.14 }); kotak(k, 0.21, 0.11, 0.3, sepatu, { r: 0.05, x: s * 0.15, y: 0.06, z: 0.04 }); kotak(k, 0.195, 0.035, 0.215, '#8FA043', { x: s * 0.15, y: 0.23 }) }
    const atas = sendi(S, 'atas', g, 0, 0.23)
    kotak(atas, 0.62, 0.38, 0.44, w, { r: 0.11, y: 0.41 })
    for (const s of [-1, 1]) { kotak(atas, 0.21, 0.4, 0.46, rompi, { r: 0.07, x: s * 0.215, y: 0.415 }); kotak(atas, 0.13, 0.09, 0.03, '#A68F58', { x: s * 0.2, y: 0.34, z: 0.235 }); kotak(atas, 0.1, 0.07, 0.03, '#A68F58', { x: s * 0.2, y: 0.49, z: 0.235 }) }
    const kepala = sendi(S, 'kepala', atas, 0, 0.6)
    kotak(kepala, 0.44, 0.28, 0.36, '#C9CDD6', { r: 0.08, y: 0.73 })
    wajah(kepala, 0.34, 0.15, 0.18, 0.72, '#7DFFB0', (c, cw, ch) => { titik(c, cw, ch, 0.3, 0.14); c.beginPath(); c.moveTo(cw * 0.62, ch * 0.45); c.lineTo(cw * 0.8, ch * 0.45); c.stroke(); c.beginPath(); c.moveTo(cw * 0.4, ch * 0.74); c.quadraticCurveTo(cw * 0.55, ch * 0.9, cw * 0.66, ch * 0.68); c.stroke() })
    silinder(kepala, 0.42, 0.45, 0.04, jerami, { y: 0.89, kasar: 0.9, tekstur: 'kain' }); silinder(kepala, 0.2, 0.26, 0.17, jerami, { y: 0.98, kasar: 0.9, tekstur: 'kain' }); silinder(kepala, 0.252, 0.262, 0.05, w, { y: 0.925 })
    const ekor = sendi(S, 'ekor', atas, 0.17, 0.42, -0.27), joran = kelompok(ekor, 0.17, 0.42, -0.27); joran.rotation.set(-0.22, 0, -0.42)
    silinder(joran, 0.035, 0.035, 0.26, GELAP, { y: 0.06 }); silinder(joran, 0.011, 0.024, 1.05, '#8A5A2B', { y: 0.7 }); silinder(joran, 0.06, 0.06, 0.07, ABU, { y: 0.24, z: -0.05, rz: Math.PI / 2, logam: 0.8, kasar: 0.3 })
    // tali dan pelampung menggantung tegak dari ujung joran
    joran.updateMatrix(); const ujung = joran.position.clone().set(0, 1.22, 0).applyMatrix4(joran.matrix)
    silinder(ekor, 0.004, 0.004, 0.42, PUTIH, { x: ujung.x, y: ujung.y - 0.21, z: ujung.z }); bola(ekor, 0.055, '#E5433D', { x: ujung.x, y: ujung.y - 0.43, z: ujung.z }); silinder(ekor, 0.056, 0.056, 0.035, PUTIH, { x: ujung.x, y: ujung.y - 0.43, z: ujung.z })
    const ikan = kelompok(atas, -0.35, 0.27, 0.12); kotak(ikan, 0.07, 0.17, 0.1, '#FF9B3D', { r: 0.03 }); kotak(ikan, 0.04, 0.07, 0.12, '#FF7A2D', { y: 0.11 }); bola(ikan, 0.018, GELAP, { x: -0.04, y: -0.04, z: 0.02 })
    for (const s of [-1, 1]) lengan(S, atas, s, 0.37, 0.52, 0.12, 0.13, w, '#C9CDD6')
  },
}

/** Cincin di lantai dengan warna robot, supaya mudah ditemukan dari tampak atas. */
export const penanda = (induk, warna) => cincin(induk, 0.46, 0.035, warna, { y: 0.02, rx: Math.PI / 2, nyala: 0.7 })
export function buatRobot(id) {
  const g = kelompok(null), S = {}; BUAT[id](sendi(S, 'badan', g, 0, 0), ROBOT.find(r => r.id === id).warna, S); bayang(g, 1.05, 1.05); g.userData.sendi = S; return g
}
