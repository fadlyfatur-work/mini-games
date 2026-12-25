// Petasan, aba-aba lantai, ledakan, sisa ledakan, dan robot gosong. Satu kotak arena = 1 satuan.
import * as THREE from 'three'
import { bahan, bayang, bercak, bola, cincin, kelompok, kotak, pendar, silinder } from './bentuk.js'
import { pengacak } from './acak.js'

const MERAH = '#E02F34', EMAS = '#FFC93D', KERTAS = ['#E02F34', '#FF5A4F', '#B81F2B', '#FFC93D']

/** tahap: 0 baru ditaruh, 1 sumbu separuh, 2 hampir meledak (membesar dan memerah). Cincin lantai memakai warna pemiliknya. */
export function buatPetasan(warnaPemilik, tahap = 0) {
  const g = kelompok(null), badan = kelompok(g), genting = tahap === 2
  for (const [x, z, t] of [[-0.13, 0.05, 0.42], [0.13, 0.05, 0.42], [0, -0.14, 0.42], [0, 0.04, 0.54]]) {
    silinder(badan, 0.11, 0.11, t, genting ? '#FF5348' : MERAH, { x, y: t / 2, z, sisi: 10, nyala: genting ? 0.45 : 0 })
    silinder(badan, 0.115, 0.115, 0.045, EMAS, { x, y: t - 0.04, z, sisi: 10 }); silinder(badan, 0.115, 0.115, 0.045, EMAS, { x, y: 0.05, z, sisi: 10 })
  }
  silinder(badan, 0.255, 0.255, 0.09, EMAS, { y: 0.22, sisi: 14 }); silinder(badan, 0.262, 0.262, 0.035, warnaPemilik, { y: 0.22, sisi: 14 })
  const sisa = [0.24, 0.14, 0.05][tahap]; silinder(badan, 0.012, 0.012, sisa, '#3A2A1E', { x: 0.03, y: 0.54 + sisa / 2, z: 0.04, rz: -0.35 })
  const ujung = [0.03 + Math.sin(0.35) * sisa / 2, 0.54 + Math.cos(0.35) * sisa, 0.04]
  const percik = kelompok(badan, ...ujung); bola(percik, 0.045, '#FFF3B0', { nyala: 2.6 }); pendar(percik, '#FFB347', 0.26 + tahap * 0.07, { kuat: 0.55 }); for (let i = 0; i < 6; i++) kotak(percik, 0.02, 0.14, 0.02, i % 2 ? EMAS : '#FF8A2E', { rz: i * Math.PI / 3, nyala: 1.8 })
  if (genting) badan.scale.setScalar(1.14)
  cincin(g, 0.4, 0.03, warnaPemilik, { y: 0.015, rx: Math.PI / 2, nyala: 1.2 }); bayang(g, 1, 1); if (genting) { pendar(g, '#FF3B30', 1.25, { y: 0.35, kuat: 0.2 }); bercak(g, '#FF3B30', 1.6, 1.6, { y: 0.01, kuat: 0.3, tambah: true }) }
  return g
}

const bahanBahaya = new THREE.MeshBasicMaterial({ color: '#FF2D2D', transparent: true, opacity: 0.42, depthWrite: false })
/** Tanda di lantai untuk kotak yang akan kena. */
export function buatBahaya() {
  const g = kelompok(null); bercak(g, '#FF3B30', 1.2, 1.2, { y: 0.016, kuat: 0.14, tambah: true }); const bidang = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), bahanBahaya); bidang.rotation.x = -Math.PI / 2; bidang.position.y = 0.012; g.add(bidang)
  for (const [x, z, w, d] of [[0, -0.44, 0.92, 0.05], [0, 0.44, 0.92, 0.05], [-0.44, 0, 0.05, 0.92], [0.44, 0, 0.05, 0.92]]) kotak(g, w, 0.02, d, '#FF2D2D', { x, y: 0.02, z, nyala: 1 })
  return g
}

const balokApi = (g, s, warna, x, y, z, a) => { const m = kotak(g, s, s, s, warna, { x, y, z, rx: a() * 3, ry: a() * 3, nyala: 0.55 }); m.castShadow = false; return m }
const letup = (g, a, jumlah) => { for (let i = 0; i < jumlah; i++) { const sudut = a() * 6.3, jauh = 0.25 + a() * 0.5; kotak(g, 0.025, 0.025, 0.14 + a() * 0.14, i % 2 ? '#FFE27A' : '#FFF6C2', { x: Math.cos(sudut) * jauh, y: 0.15 + a() * 0.9, z: Math.sin(sudut) * jauh, ry: -sudut + Math.PI / 2, rx: -a(), nyala: 1.2 }) } }
/** Api balok satu kotak. pusat: kotak tempat petasan meledak, apinya lebih tinggi. arah: 'x' atau 'z' untuk lengan. */
export function buatApi({ pusat = false, arah = 'x', biji = 1, lampu = true } = {}) {
  const g = kelompok(null), a = pengacak(biji)
  if (pusat) { balokApi(g, 0.42, '#FFE066', 0, 0.36, 0, a); for (let i = 0; i < 16; i++) balokApi(g, 0.2 + a() * 0.2, i % 2 ? '#FF8A0F' : '#F0401A', (a() - 0.5) * 0.9, 0.15 + a() * 0.85, (a() - 0.5) * 0.9, a) }
  else for (let i = 0; i < 12; i++) { const j = (i / 11 - 0.5) * 0.95, s = (a() - 0.5) * 0.4, inti = i % 3 === 0; balokApi(g, inti ? 0.3 : 0.18 + a() * 0.14, inti ? '#FFD23F' : i % 2 ? '#FF8A0F' : '#F0401A', arah === 'x' ? j : s * (inti ? 0.2 : 1), inti ? 0.28 : 0.12 + a() * 0.42, arah === 'z' ? j : s * (inti ? 0.2 : 1), a) }
  bercak(g, '#FF8A1F', 2.4, 2.4, { y: 0.02, kuat: pusat ? 0.4 : 0.22, tambah: true }); pendar(g, '#FF6A10', pusat ? 1.9 : 1, { y: 0.4, kuat: pusat ? 0.28 : 0.12 }); letup(g, a, pusat ? 14 : 3)
  if (pusat) pendar(g, '#FFE9A0', 0.8, { y: 0.45, kuat: 0.45 })
  if (pusat && lampu) { const l = new THREE.PointLight('#FF9A3C', 6, 6, 1.6); l.position.y = 0.9; g.add(l) }
  return g
}
/** Serpihan kertas petasan dan asap balok sesudah ledakan. */
export function buatSisa(biji = 3, asap = true) {
  const g = kelompok(null), a = pengacak(biji); bayang(g, 1.5, 1.5, { y: 0.009, kuat: 0.7 })
  for (let i = 0; i < 24; i++) kotak(g, 0.09 + a() * 0.06, 0.012, 0.06, KERTAS[i % 4], { x: (a() - 0.5) * 0.92, y: 0.012 + a() * 0.02, z: (a() - 0.5) * 0.92, ry: a() * 3 })
  if (asap) for (let i = 0; i < 4; i++) kotak(g, 0.16 + a() * 0.16, 0.16, 0.16 + a() * 0.14, ['#8D8A93', '#B4B1BA', '#6F6C76'][i % 3], { x: (a() - 0.5) * 0.6, y: 0.2 + a() * 0.5, z: (a() - 0.5) * 0.6, rx: a(), ry: a(), kasar: 1 })
  return g
}
/** Robot yang baru kena: warnanya menghitam dan berasap. */
export function gosongkan(robot, biji = 5) {
  robot.traverse(m => { if (!m.isMesh || !m.material.color) return; const lama = m.material; m.material = lama.clone(); if (lama.emissiveIntensity && lama.emissive.getHex()) return; m.material.color.lerp(new THREE.Color('#1B1716'), 0.72); m.material.roughness = 1 })
  const a = pengacak(biji); for (let i = 0; i < 6; i++) kotak(robot, 0.07 + i * 0.012, 0.09, 0.09, bahan(i % 2 ? '#8D8A93' : '#5F5C66', { kasar: 1 }), { x: (a() - 0.5) * 0.3, y: 1.18 + i * 0.09, z: (a() - 0.5) * 0.3, rx: a(), ry: a() })
  return robot
}
