// Tekstur dibuat di kanvas, tanpa berkas gambar. Dasarnya terang karena dikalikan dengan warna benda.
// Kanvas yang sama dipakai sebagai peta timbul, dan tiap sisi balok mendapat tepi gelap serta sorot atas seperti balok mainan.
import * as THREE from 'three'
import { pengacak } from './acak.js'

const S = 256, ada = new Map()
const abu = (v, a = 1) => `rgba(${v},${v},${v},${a})`
function bintik(g, a, jumlah, gelap, terang, ukuran = 2) { for (let i = 0; i < jumlah; i++) { g.fillStyle = abu(gelap + Math.floor(a() * (terang - gelap)), 0.55); g.fillRect(a() * S, a() * S, 1 + a() * ukuran, 1 + a() * ukuran) } }
function garis(g, x, y, x2, y2, warna, tebal = 1) { g.strokeStyle = warna; g.lineWidth = tebal; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke() }
const noda = (g, x, y, r, v, a) => { const n = g.createRadialGradient(x, y, 0, x, y, r); n.addColorStop(0, abu(v, a)); n.addColorStop(1, abu(v, 0)); g.fillStyle = n; g.fillRect(x - r, y - r, r * 2, r * 2) }

const LUKIS = {
  plastik(g, a) { bintik(g, a, 900, 225, 255); for (let i = 0; i < 9; i++) { const x = a() * S, y = a() * S; garis(g, x, y, x + (a() - 0.5) * 60, y + (a() - 0.5) * 16, abu(255, 0.7)) } },
  karton(g, a) { for (let x = 0; x < S; x += 9) garis(g, x, 0, x, S, abu(190, 0.22), 3); for (let i = 0; i < 1600; i++) { const x = a() * S, y = a() * S; garis(g, x, y, x + 3 + a() * 9, y + (a() - 0.5) * 2, abu(150 + Math.floor(a() * 105), 0.45)) } for (let i = 0; i < 5; i++) noda(g, a() * S, a() * S, 30 + a() * 50, 150, 0.28) },
  kardus(g, a) { for (let x = 0; x < S; x += 9) garis(g, x, 0, x, S, abu(190, 0.22), 3); for (let i = 0; i < 1600; i++) { const x = a() * S, y = a() * S; garis(g, x, y, x + 3 + a() * 9, y + (a() - 0.5) * 2, abu(150 + Math.floor(a() * 105), 0.45)) } for (let i = 0; i < 5; i++) noda(g, a() * S, a() * S, 30 + a() * 50, 150, 0.28)
    g.strokeStyle = g.fillStyle = abu(90, 0.75); g.lineWidth = 4; for (const x of [178, 208]) { g.beginPath(); g.moveTo(x, 214); g.lineTo(x, 186); g.moveTo(x - 9, 196); g.lineTo(x, 184); g.lineTo(x + 9, 196); g.stroke() } g.fillRect(166, 220, 56, 4); for (let x = 32; x < 92; x += 4 + Math.floor(a() * 5)) g.fillRect(x, 190, 1 + Math.floor(a() * 3), 34) },
  beton(g, a) { bintik(g, a, 4200, 170, 255); for (let i = 0; i < 14; i++) noda(g, a() * S, a() * S, 16 + a() * 60, a() < 0.5 ? 140 : 255, 0.3); for (let i = 0; i < 3; i++) { let x = a() * S, y = a() * S; for (let k = 0; k < 8; k++) { const nx = x + (a() - 0.3) * 18, ny = y + (a() - 0.5) * 18; garis(g, x, y, nx, ny, abu(120, 0.55)); x = nx; y = ny } } },
  aspal(g, a) { bintik(g, a, 9000, 120, 255, 3); for (let i = 0; i < 8; i++) noda(g, a() * S, a() * S, 30 + a() * 60, 130, 0.25) },
  kayu(g, a) { for (let y = 0; y < S; y += 5) { g.strokeStyle = abu(140 + Math.floor(a() * 80), 0.5); g.lineWidth = 1 + a() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= S; x += 32) g.lineTo(x, y + Math.sin(x / 40 + y) * 3); g.stroke() } for (let y = 64; y < S; y += 64) { garis(g, 0, y, S, y, abu(90, 0.8), 3); garis(g, 0, y + 3, S, y + 3, abu(255, 0.6), 2) } for (let i = 0; i < 4; i++) noda(g, a() * S, a() * S, 9, 80, 0.8) },
  logam(g, a) { for (let i = 0; i < 900; i++) { const y = a() * S, x = a() * S; garis(g, x, y, x + 20 + a() * 80, y, abu(175 + Math.floor(a() * 80), 0.35)) } for (const x of [22, S - 22]) for (const y of [22, S - 22]) { noda(g, x, y + 3, 11, 60, 0.8); g.fillStyle = abu(250); g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill() } for (let i = 0; i < 6; i++) noda(g, a() * S, a() * S, 10 + a() * 24, 120, 0.3) },
  kain(g, a) { for (let p = 0; p < S; p += 6) { garis(g, p, 0, p, S, abu(185, 0.32), 2); garis(g, 0, p, S, p, abu(255, 0.45), 2) } bintik(g, a, 700, 190, 255); for (let x = 40; x < S; x += 88) noda(g, x, S / 2, 70, 150, 0.16) },
  bata(g, a) { g.fillStyle = abu(205); g.fillRect(0, 0, S, S); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 128 + (j % 2) * 64; g.fillStyle = abu(228 + Math.floor(a() * 28)); g.fillRect(x + 4, j * 64 + 4, 120, 56); garis(g, x + 5, j * 64 + 6, x + 123, j * 64 + 6, abu(255), 2) } bintik(g, a, 1800, 170, 255) },
  daun(g, a) { for (let i = 0; i < 420; i++) { g.fillStyle = abu(150 + Math.floor(a() * 105), 0.8); g.beginPath(); g.ellipse(a() * S, a() * S, 7 + a() * 8, 4 + a() * 4, a() * 3, 0, 7); g.fill() } },
}
// tanah di luar arena: butiran halus saja, tanpa retak dan tanpa tepi balok, supaya tidak tampak berulang
LUKIS.tanah = (g, a) => { bintik(g, a, 3200, 190, 255); for (let i = 0; i < 6; i++) noda(g, 40 + a() * 176, 40 + a() * 176, 20 + a() * 20, a() < 0.5 ? 170 : 255, 0.22) }
function tepi(g) {
  for (const [x, y, x2, y2] of [[0, 0, 26, 0], [S, 0, S - 26, 0], [0, S, 0, S - 34], [0, 0, 0, 18]]) { const n = g.createLinearGradient(x, y, x2, y2); n.addColorStop(0, abu(0, 0.2)); n.addColorStop(1, abu(0, 0)); g.fillStyle = n; g.fillRect(0, 0, S, S) }
  garis(g, 7, 7, S - 7, 7, abu(255, 0.9), 5); garis(g, 7, 7, 7, S - 7, abu(255, 0.5), 3); g.strokeStyle = abu(120, 0.45); g.lineWidth = 3; g.strokeRect(1.5, 1.5, S - 3, S - 3)
}
export function tekstur(nama) {
  let t = ada.get(nama); if (t) return t
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = abu(249); g.fillRect(0, 0, S, S); LUKIS[nama](g, pengacak(nama.length * 977 + nama.charCodeAt(0))); if (nama !== 'tanah') tepi(g)
  const warna = new THREE.CanvasTexture(c); warna.colorSpace = THREE.SRGBColorSpace; warna.anisotropy = 8
  const timbul = new THREE.CanvasTexture(c); timbul.anisotropy = 8
  ada.set(nama, t = { warna, timbul }); return t
}
/** Gumpalan lembut bulat, dipakai untuk bayangan kontak, noda, genangan cahaya, dan pendar. */
let gumpal
export function lembut() {
  if (gumpal) return gumpal
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), n = g.createRadialGradient(64, 64, 0, 64, 64, 64); n.addColorStop(0, '#ffffffff'); n.addColorStop(0.45, '#ffffff9c'); n.addColorStop(1, '#ffffff00'); g.fillStyle = n; g.fillRect(0, 0, 128, 128)
  return gumpal = new THREE.CanvasTexture(c)
}
