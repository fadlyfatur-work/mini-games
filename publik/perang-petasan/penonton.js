// Penonton kardus: 5 bentuk, satu warna, muka digambar spidol. Duduk di tribun kiri, kanan, dan bawah arena.
// Diinstansikan per bentuk, jadi ratusan penonton hanya puluhan panggilan gambar.
import * as THREE from 'three'
import { LEBAR, TINGGI } from './aturan.js'
import { kelompok, kotak, lukisan } from './bentuk.js'
import { posePenonton, SUASANA } from './gaya-penonton.js'

const KARDUS = '#C99356', TINTA = '#2A1C10', BESAR = new THREE.Vector3(1.2, 1.2, 1.2)   // sedikit diperbesar supaya terbaca di TV
export const PENONTON = [
  { nama: 'Si Sorak', ket: 'Dua tangan diangkat', kaki: 0.12, badan: [0.32, 0.3], kepala: [0.38, 0.32], lengan: 2.6 },
  { nama: 'Si Papan', ket: 'Mengangkat papan dukungan', kaki: 0.12, badan: [0.3, 0.3], kepala: [0.34, 0.3], lengan: 2.95 },
  { nama: 'Si Jangkung', ket: 'Paling tinggi, melongo', kaki: 0.2, badan: [0.26, 0.42], kepala: [0.28, 0.36], lengan: 0.15 },
  { nama: 'Si Lebar', ket: 'Santai, setengah mengantuk', kaki: 0.1, badan: [0.46, 0.28], kepala: [0.52, 0.26], lengan: 0.55 },
  { nama: 'Si Bocah', ket: 'Kepala besar, tutup kardus terbuka', kaki: 0.07, badan: [0.22, 0.2], kepala: [0.4, 0.34], lengan: 1.7 },
]
const MUKA = [
  (g, w, h) => { for (const x of [0.3, 0.7]) { g.beginPath(); g.moveTo(w * (x - 0.1), h * 0.42); g.lineTo(w * x, h * 0.28); g.lineTo(w * (x + 0.1), h * 0.42); g.stroke() } g.beginPath(); g.arc(w * 0.5, h * 0.6, w * 0.16, 0, Math.PI); g.closePath(); g.fill() },
  (g, w, h) => { for (const x of [0.3, 0.7]) g.fillRect(w * x - w * 0.06, h * 0.3, w * 0.12, h * 0.17); g.beginPath(); g.moveTo(w * 0.34, h * 0.69); g.lineTo(w * 0.66, h * 0.69); g.stroke() },
  (g, w, h) => { for (const x of [0.3, 0.7]) { g.beginPath(); g.moveTo(w * (x - 0.11), h * 0.22); g.lineTo(w * (x + 0.11), h * 0.19); g.stroke(); g.beginPath(); g.arc(w * x, h * 0.37, w * 0.055, 0, 7); g.fill() } g.beginPath(); g.ellipse(w * 0.5, h * 0.68, w * 0.12, h * 0.12, 0, 0, 7); g.stroke() },
  (g, w, h) => { for (const x of [0.3, 0.7]) { g.beginPath(); g.moveTo(w * (x - 0.09), h * 0.38); g.lineTo(w * (x + 0.09), h * 0.38); g.stroke() } g.beginPath(); g.moveTo(w * 0.38, h * 0.68); g.quadraticCurveTo(w * 0.44, h * 0.6, w * 0.5, h * 0.68); g.quadraticCurveTo(w * 0.56, h * 0.76, w * 0.62, h * 0.68); g.stroke() },
  (g, w, h) => { g.beginPath(); g.moveTo(w * 0.22, h * 0.26); g.lineTo(w * 0.38, h * 0.36); g.lineTo(w * 0.22, h * 0.46); g.stroke(); g.beginPath(); g.arc(w * 0.7, h * 0.36, w * 0.07, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.5, h * 0.54, w * 0.17, 0.15, Math.PI - 0.15); g.stroke(); g.fillRect(w * 0.47, h * 0.71, w * 0.13, h * 0.11) },
]
// muka saat bereaksi, sama untuk semua bentuk
const MUKA_REAKSI = {
  kaget: (g, w, h) => { for (const x of [0.28, 0.72]) { g.beginPath(); g.arc(w * x, h * 0.34, w * 0.09, 0, 7); g.fill() } g.beginPath(); g.ellipse(w * 0.5, h * 0.7, w * 0.13, h * 0.18, 0, 0, 7); g.fill() },
  sedih: (g, w, h) => { for (const [x, s] of [[0.3, 1], [0.7, -1]]) { g.beginPath(); g.moveTo(w * (x - 0.1), h * (0.36 + 0.07 * s)); g.lineTo(w * (x + 0.1), h * (0.36 - 0.07 * s)); g.stroke() } g.beginPath(); g.arc(w * 0.5, h * 0.82, w * 0.16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.ellipse(w * 0.22, h * 0.58, w * 0.035, h * 0.08, 0, 0, 7); g.fill() },
  senang: (g, w, h) => { for (const x of [0.3, 0.7]) { g.beginPath(); g.arc(w * x, h * 0.38, w * 0.09, Math.PI, 0); g.stroke() } g.beginPath(); g.arc(w * 0.5, h * 0.56, w * 0.24, 0, Math.PI); g.closePath(); g.fill() },
}
const dus = (g, w, h, d, o) => kotak(g, w, h, d, KARDUS, { tekstur: 'karton', kasar: 0.92, ...o })
const spidol = gambar => (g, w, h) => { g.strokeStyle = g.fillStyle = TINTA; g.lineWidth = w * 0.055; g.lineCap = g.lineJoin = 'round'; gambar(g, w, h) }

/** Kaki di y=0, menghadap +z. userData.sendi dan userData.muka dipakai gaya-penonton.js. */
export function buatPenonton(i) {
  const d = PENONTON[i], g = kelompok(null), semua = kelompok(g), [bw, bh] = d.badan, [kw, kh] = d.kepala, S = { semua }
  for (const s of [-1, 1]) dus(semua, 0.09, d.kaki, 0.12, { x: s * bw * 0.25, y: d.kaki / 2 })
  dus(semua, bw, bh, 0.2, { y: d.kaki + bh / 2 })
  for (const s of [-1, 1]) { const l = S[s < 0 ? 'ki' : 'ka'] = kelompok(semua, s * (bw / 2 + 0.045), d.kaki + bh - 0.05, 0); l.rotation.z = s * d.lengan; dus(l, 0.085, i === 1 ? 0.38 : 0.26, 0.09, { y: i === 1 ? -0.16 : -0.1 }) }
  const k = S.kepala = kelompok(semua, 0, d.kaki + bh + kh / 2 + 0.01, 0); if (i === 4) k.rotation.z = 0.16
  dus(k, kw, kh, 0.28)
  const muka = Object.fromEntries(Object.entries({ biasa: MUKA[i], ...MUKA_REAKSI }).map(([n, gambar]) => { const m = lukisan(k, kw, kh, spidol(gambar), { z: 0.142 }); m.visible = n === 'biasa'; return [n, m] }))
  if (i === 4) for (const s of [-1, 1]) { const x = s * kw * 0.33, engsel = S[s < 0 ? 'tutupKi' : 'tutupKa'] = kelompok(k, x, kh / 2, 0); dus(engsel, kw * 0.46, 0.025, 0.28, { x: s * kw * 0.23, y: 0.07, rz: s * 0.7 }) }
  if (i === 1) { const p = S.papan = kelompok(semua, 0, d.kaki + bh + kh + 0.18, 0.02); dus(p, 0.62, 0.24, 0.04); for (const s of [1, -1]) lukisan(p, 0.6, 0.22, spidol((c, w, h) => { c.font = `900 ${h * 0.72}px Arial Black, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GAS!', w / 2, h / 2 + 4) }), { z: s * 0.022, ry: s > 0 ? 0 : Math.PI }) }
  g.userData = { sendi: S, muka }
  return g
}

const HILANG = new THREE.Vector3(0, 0, 0)
/** Ganti banyak salinan menjadi satu InstancedMesh per bagian tubuh. Hasilnya fungsi untuk menggerakkan semuanya. */
function kerumun(induk, i, tempat) {
  const contoh = buatPenonton(i), bagian = [], t = new THREE.Matrix4()
  contoh.traverse(m => {
    if (!m.isMesh) return
    const n = new THREE.InstancedMesh(m.geometry, m.material, tempat.length); n.castShadow = m.castShadow; n.receiveShadow = m.receiveShadow; n.frustumCulled = false
    induk.add(n); bagian.push([m, n])
  })
  const tulis = (p, j) => {
    contoh.updateMatrixWorld(true)
    for (const [m, n] of bagian) { t.multiplyMatrices(p, m.matrixWorld); if (!m.visible) t.scale(HILANG); n.setMatrixAt(j, t) }   // muka yang tidak dipakai dikecilkan jadi nol
  }
  tempat.forEach(tulis)
  /** jam: detik berjalan. suasana berlaku sejak detik `mulai`; di luar reaksinya penonton kembali santai. */
  return (jam, suasana = 'santai', mulai = 0) => {
    const g = SUASANA[suasana]
    tempat.forEach((p, j) => {
      const x = p.elements[12], z = p.elements[14], acak = Math.abs(x * 0.73 + z * 0.41) % 1
      // sorak pemenang bergelombang menurut letak duduk; reaksi lain cuma beda sepersekian detik
      const u = jam - mulai - (suasana === 'menang' ? 0 : acak * 0.18), santai = suasana === 'santai' || (!g.ulang && (u <= 0 || u >= g.lama))
      posePenonton(contoh, i, santai ? 'santai' : suasana, santai ? jam + acak * SUASANA.santai.lama : suasana === 'menang' ? u + (x + z) * 0.11 : u)
      tulis(p, j)
    })
    for (const [, n] of bagian) n.instanceMatrix.needsUpdate = true
  }
}

/** Tiga tribun dua tingkat beserta penontonnya. a: pengacak arena. Hasilnya fungsi penggerak penonton. */
export function pasangTribun(g, [warna, tekstur], a) {
  const tempat = PENONTON.map(() => []); let lalu = -1
  // [x, z, putaran tribun, panjang, serong penonton supaya mukanya terlihat dari kamera TV]
  for (const [x, z, ry, panjang, serong] of [[-1.25, TINGGI / 2, Math.PI / 2, TINGGI, -0.55], [LEBAR + 1.25, TINGGI / 2, -Math.PI / 2, TINGGI, 0.55], [LEBAR / 2, TINGGI + 1.25, Math.PI, LEBAR, 0]]) {
    const t = kelompok(g, x, 0, z); t.rotation.y = ry; t.updateMatrix()
    const o = { tekstur, kasar: 0.6, logam: tekstur === 'logam' ? 0.35 : 0 }
    for (const [b, tinggi] of [0.2, 0.55].entries()) {
      kotak(t, panjang, tinggi, 0.75, warna, { y: tinggi / 2, z: -0.375 - b * 0.75, ...o }); kotak(t, panjang, 0.03, 0.06, '#F3F0E8', { y: tinggi, z: -b * 0.75 - 0.03 })
      const n = Math.floor(panjang / 0.66)
      for (let i = 0; i < n; i++) {
        let v = Math.floor(a() * 5); if (v === lalu) v = (v + 1) % 5; lalu = v
        const p = new THREE.Matrix4().makeRotationY(serong + (a() - 0.5) * 0.3).scale(BESAR).setPosition(-panjang / 2 + (i + 0.5) * panjang / n + (a() - 0.5) * 0.06, tinggi + a() * 0.07, -0.4 - b * 0.75)
        tempat[v].push(p.premultiply(t.matrix))
      }
    }
    kotak(t, panjang + 0.2, 0.95, 0.1, warna, { y: 0.475, z: -1.55, ...o })
    kotak(t, panjang, 0.04, 0.04, '#F3F0E8', { y: 0.32, z: 0.04 }); for (let px = -panjang / 2; px <= panjang / 2 + 0.01; px += panjang / 6) kotak(t, 0.05, 0.32, 0.05, '#F3F0E8', { x: px, y: 0.16, z: 0.04 })
  }
  const gerak = tempat.flatMap((daftar, i) => (daftar.length ? [kerumun(g, i, daftar)] : []))
  return (...arg) => gerak.forEach(f => f(...arg))
}
