// Empat arena. Aturannya sama; denah pagar tiap arena ada di aturan.js, yang di sini lantai, rupa pagar, tumpukan, hiasan, dan kendaraan lewat.
// Semua bersudut tegas, supaya robot yang sudutnya tumpul terlihat menonjol.
import { LEBAR, pagar, TINGGI } from './aturan.js'
import { susunTumpukan } from './ronde.js'
import { bayang, bercak, bola, cincin, kelompok, kotak, pendar, silinder, tulisan } from './bentuk.js'
import { pengacak } from './acak.js'
import { tekstur } from './tekstur.js'
import { pasangTribun } from './penonton.js'
import { satukan } from './gabung.js'
import * as THREE from 'three'

const GELAP = '#2B2E37', PUTIH = '#F3F0E8', ABU = '#8C94A3', KAYU = '#A9713F'
const pilih = (a, L) => L[Math.floor(a() * L.length)]
const lampuGantung = (g, warna, x, y, z, ukuran = 0.55) => { bola(g, 0.09, warna, { x, y, z, nyala: 1.1 }); pendar(g, warna, ukuran, { x, y, z, kuat: 0.35 }) }
/** Benda kecil berserakan di lantai: daun, serpihan, konfeti. */
const serak = (g, a, jumlah, warna, w, d) => { for (let i = 0; i < jumlah; i++) kotak(g, w, 0.008, d, pilih(a, warna), { x: a() * LEBAR, y: 0.008, z: a() * TINGGI, ry: a() * 3, tekstur: null }) }
const roda = (g, x, y, z, r = 0.17) => { silinder(g, r, r, 0.14, '#1C1D22', { x, y, z, rz: Math.PI / 2, sisi: 12 }); silinder(g, r * 0.45, r * 0.45, 0.16, ABU, { x, y, z, rz: Math.PI / 2, sisi: 8 }) }
const orang = (g, x, z, baju, ry = 0) => { const o = kelompok(g, x, 0, z); o.rotation.y = ry; for (const s of [-1, 1]) kotak(o, 0.11, 0.26, 0.12, GELAP, { x: s * 0.08, y: 0.13, z: s * 0.07, rx: -s * 0.4 }); kotak(o, 0.3, 0.32, 0.2, baju, { y: 0.42 }); kotak(o, 0.24, 0.22, 0.22, '#C9CDD6', { y: 0.7 }); kotak(o, 0.18, 0.06, 0.01, GELAP, { y: 0.71, z: 0.116 }); return o }

const TEMA = {
  gudang: {
    nama: 'Gudang Paket', tribun: ['#2F5A8C', 'logam'], lantai: ['#C3BCAD', '#B3AB9B'], tanah: '#8E877A', alas: 'beton', kasarLantai: 0.62,
    cahaya: { langit: ['#8FA2B8', '#5C6472'], utama: ['#FFE6C2', 2.5, [-7, 12, 6]], isi: ['#8FB4FF', 0.7, [9, 6, -6]], atas: ['#E8F0FF', '#5B4A36', 0.55], lingkungan: 0.55, lampu: [['#FFC36B', 3, 2.6, 2, 9, 7], ['#FFC36B', 12, 2.6, 2, 9, 7], ['#FFC36B', 3, 2.6, 9, 9, 7], ['#FFC36B', 12, 2.6, 9, 9, 7]] },
    lantaiHias(g, a) { for (const [x, z] of [[3, 2], [12, 2], [3, 9], [12, 9]]) bercak(g, '#FFB347', 6, 6, { x, z, y: 0.006, kuat: 0.07, tambah: true }); for (let i = 0; i < 22; i++) bayang(g, 0.4 + a() * 1.4, 0.3 + a(), { x: a() * LEBAR, z: a() * TINGGI, y: 0.007, kuat: 0.14 + a() * 0.14 }); for (const z of [-0.12, TINGGI + 0.12]) for (let x = 0.2; x < LEBAR; x += 0.55) kotak(g, 0.34, 0.012, 0.16, '#F2B632', { x, y: 0.15, z: z < 0 ? -0.08 : TINGGI + 0.08 }); serak(g, a, 90, ['#E9D29A', '#C99356', '#F3F0E8'], 0.09, 0.05) },
    pagar(g) { kotak(g, 0.94, 0.6, 0.94, '#3D70AB', { y: 0.3, tekstur: 'logam', logam: 0.35, kasar: 0.45 }); for (const x of [-0.3, 0, 0.3]) for (const s of [-1, 1]) { kotak(g, 0.1, 0.48, 0.03, '#2F5A8C', { x, y: 0.3, z: s * 0.475 }); kotak(g, 0.03, 0.48, 0.1, '#2F5A8C', { x: s * 0.475, y: 0.3, z: x }) } kotak(g, 0.98, 0.07, 0.98, '#2C5080', { y: 0.63, tekstur: 'logam', logam: 0.45, kasar: 0.4 }); for (const x of [-0.39, 0.39]) for (const z of [-0.39, 0.39]) kotak(g, 0.17, 0.04, 0.17, '#F2B632', { x, y: 0.68, z }) },
    tumpukan(g, a) {
      const dus = (w, h, x, y, z, ry) => { const d = kelompok(g, x, y, z); d.rotation.y = ry; kotak(d, w, h, w, pilih(a, ['#C99356', '#BD8549', '#D6A265']), { y: h / 2, kasar: 0.92, tekstur: 'kardus' }); kotak(d, w * 0.18, 0.012, w + 0.012, '#E9D29A', { y: h }); kotak(d, w * 0.18, h * 0.4, 0.012, '#E9D29A', { y: h * 0.8, z: w / 2 }); kotak(d, w * 0.36, h * 0.24, 0.01, PUTIH, { x: -w * 0.22, y: h * 0.36, z: w / 2 + 0.002 }) }
      kotak(g, 0.86, 0.07, 0.86, KAYU, { y: 0.035, tekstur: 'kayu' })
      if (a() < 0.55) { dus(0.72, 0.5, 0, 0.07, 0, (a() - 0.5) * 0.3); if (a() < 0.6) dus(0.36, 0.26, 0.08, 0.57, 0.05, a()) } else { dus(0.4, 0.34, -0.2, 0.07, -0.18, (a() - 0.5) * 0.4); dus(0.4, 0.3, 0.21, 0.07, 0.19, (a() - 0.5) * 0.4); dus(0.4, 0.3, -0.18, 0.07, 0.22, a() * 0.3); dus(0.34, 0.3, 0.12, 0.38, -0.05, a()) }
    },
    tepi(g, a, kx, kz) { kotak(g, 1, 0.14, 1, '#6F6A60', { y: 0.07 }); if (kz < 0) rak(g, a); else if (kx < 0 || kx >= LEBAR) { if (kz % 2 === 0) { kotak(g, 0.14, 0.55, 0.14, '#F2B632', { y: 0.4 }); kotak(g, 0.15, 0.12, 0.15, GELAP, { y: 0.45 }) } } else if (kx % 3 === 0) kotak(g, 0.5, 0.24, 0.14, '#F2B632', { y: 0.26 }) },
    hiasan(g) { forklift(g, -4.6, 3.2, 0.6); motor(g, LEBAR + 4.2, 7.4, -0.15); for (let x = 1; x < LEBAR; x += 4) { kotak(g, 1.6, 0.5, 0.08, '#FFFFFF', { x, y: 1.86, z: -0.8 }); tulisan(g, x % 8 === 1 ? 'GUDANG PAKET' : 'BLOK ' + 'ABCD'[(x - 1) / 4], 1.56, 0.46, { latar: '#2F5A8C', warna: PUTIH, x, y: 1.86, z: -0.755 }) } },
  },
  horeg: {
    nama: 'Pesta Sound Horeg', tribun: ['#35314F', 'logam'], lantai: ['#57546E', '#47435D'], tanah: '#2B2840', alas: 'aspal', kasarLantai: 0.38,
    cahaya: { langit: ['#0C0A22', '#2A1F4E'], utama: ['#8E9CFF', 1.25, [-6, 12, 5]], isi: ['#FF6FC0', 0.55, [9, 5, -5]], atas: ['#6A6FD0', '#1A0F22', 0.55], lingkungan: 0.3, lampu: [['#FF3F9E', 1, 3, 1, 18, 11], ['#25E8C0', 14, 3, 1, 18, 11], ['#FFB52E', 1, 3, 10, 16, 11], ['#7C5BFF', 14, 3, 10, 18, 11], ['#FF3F9E', 7.5, 2.4, -1.5, 18, 9]] },
    lantaiHias(g, a) { for (const [w, x, z] of [['#FF3F9E', 1.5, 1.5], ['#25E8C0', 13.5, 1.5], ['#FFB52E', 1.5, 9.5], ['#7C5BFF', 13.5, 9.5], ['#25E8C0', 7.5, 5.5]]) bercak(g, w, 7, 7, { x, z, y: 0.006, kuat: 0.15, tambah: true }); for (let i = 0; i < 16; i++) { const x = a() * LEBAR, z = a() * TINGGI, r = 0.4 + a() * 0.9; bercak(g, '#05040C', r * 1.5, r, { x, z, y: 0.007, kuat: 0.6 }); bercak(g, pilih(a, ['#FF5BA8', '#35F2C9', '#9F86FF']), r * 0.8, r * 0.22, { x, z, y: 0.009, kuat: 0.5, tambah: true }) } serak(g, a, 260, ['#FF5BA8', '#35F2C9', '#FFC53D', '#F3F0E8'], 0.06, 0.035) },
    pagar(g) { kotak(g, 0.94, 0.24, 0.94, '#7C798F', { y: 0.12, tekstur: 'beton', kasar: 0.8 }); for (let i = 0; i < 4; i++) kotak(g, 0.215, 0.34, 0.6, i % 2 ? PUTIH : '#E5433D', { x: -0.33 + i * 0.22, y: 0.41 }); kotak(g, 0.96, 0.08, 0.72, '#8B87A3', { y: 0.62, tekstur: 'beton', kasar: 0.85 }); kotak(g, 0.16, 0.1, 0.16, '#FFC53D', { y: 0.71, nyala: 0.9 }); pendar(g, '#FFB52E', 0.45, { y: 0.76, kuat: 0.2 }) },
    tumpukan(g, a) {
      const sp = (w, h, x, y, ry) => { const s = kelompok(g, x, y, 0); s.rotation.y = ry; kotak(s, w, h, w * 0.86, '#322F3F', { y: h / 2, tekstur: 'kain', kasar: 0.65 }); const warna = pilih(a, ['#35F2C9', '#FF5BA8', '#FFC53D', '#6FA8FF']); cincin(s, w * 0.25, w * 0.04, warna, { y: h + 0.008, rx: Math.PI / 2, nyala: 1.3 }); pendar(s, warna, w * 0.95, { y: h + 0.06, kuat: 0.16 }); silinder(s, w * 0.11, w * 0.11, 0.03, ABU, { y: h + 0.01, logam: 0.7 }); for (const [cy, r] of [[h * 0.4, Math.min(w, h) * 0.27], [h * 0.79, Math.min(w, h) * 0.12]]) { cincin(s, r, r * 0.14, warna, { y: cy, z: w * 0.43 + 0.006, nyala: 1.3 }); silinder(s, r * 0.82, r * 0.82, 0.02, '#4B4960', { y: cy, z: w * 0.43, rx: Math.PI / 2 }); bola(s, r * 0.34, ABU, { y: cy, z: w * 0.43 + 0.012, logam: 0.7 }) } }
      if (a() < 0.6) { sp(0.8, 0.5, 0, 0, (a() - 0.5) * 0.2); if (a() < 0.55) sp(0.52, 0.3, 0, 0.51, (a() - 0.5) * 0.4) } else { sp(0.42, 0.62, -0.22, 0, 0.08); sp(0.42, 0.52, 0.22, 0, -0.08) }
    },
    tepi(g, a, kx, kz) { kotak(g, 1, 0.14, 1, '#39354F', { y: 0.07 }); const sudut = (kx + kz) % 3 === 0; kotak(g, 0.1, 0.5, 0.1, ABU, { y: 0.39, logam: 0.6 }); if (kz < 0 || kz >= TINGGI) kotak(g, 1, 0.06, 0.05, '#E5433D', { y: 0.5 }); else kotak(g, 0.05, 0.06, 1, '#E5433D', { y: 0.5 }); if (sudut) lampuGantung(g, pilih(a, ['#FFC53D', '#FF5BA8', '#35F2C9']), 0, 0.74, 0, 0.7) },
    hiasan(g) { trukHoreg(g, LEBAR / 2, -3.1); for (const x of [-3.7, LEBAR + 3.7]) for (const z of [0.5, TINGGI - 0.5]) menara(g, x, z); const berkas = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); for (const [i, [x, z]] of [[-3.7, 0.5], [LEBAR + 3.7, 0.5], [-3.7, TINGGI - 0.5], [LEBAR + 3.7, TINGGI - 0.5]].entries()) { const m = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5.4, 24, 1, true), berkas.clone()); m.material.color.set(['#FF5BA8', '#35F2C9', '#FFC53D', '#9F86FF'][i]); m.position.set(x, 2.45, z).lerp(new THREE.Vector3(LEBAR / 2, 0, TINGGI / 2), 0.2); m.position.y = 1.9; m.lookAt(x, 2.45, z); m.rotateX(Math.PI / 2); g.add(m) } },
  },
  cfd: {
    nama: 'Car Free Day', tribun: ['#5E7488', 'logam'], lantai: ['#878D98', '#7A808B'], tanah: '#878E82', alas: 'aspal', kasarLantai: 0.8,
    cahaya: { langit: ['#7EC3F0', '#E8F4F6'], utama: ['#FFE9B8', 3, [-10, 9, 5]], isi: ['#9FCBFF', 0.65, [8, 5, -6]], atas: ['#CFEAFF', '#6E6A52', 0.65], lingkungan: 0.6 },
    lantaiHias(g, a) { for (let x = 0.6; x < LEBAR; x += 1.6) kotak(g, 0.8, 0.006, 0.09, '#F3F0E8', { x, y: 0.004, z: 4.5, tekstur: null }); for (let x = 0.6; x < LEBAR; x += 1.6) kotak(g, 0.8, 0.006, 0.09, '#F3F0E8', { x, y: 0.004, z: 6.5, tekstur: null }); for (let i = 0; i < 14; i++) bayang(g, 1 + a() * 2, 0.6 + a(), { x: a() * LEBAR, z: a() * TINGGI, y: 0.007, kuat: 0.1 }); serak(g, a, 170, ['#7FB24A', '#A8C95A', '#E3B53C', '#C97F35'], 0.09, 0.06) },
    pagar(g, a) { kotak(g, 0.94, 0.32, 0.94, '#D9D2C2', { y: 0.16, tekstur: 'beton', kasar: 0.85 }); kotak(g, 0.8, 0.06, 0.8, '#6B4A2E', { y: 0.34 }); kotak(g, 0.14, 0.3, 0.14, '#7A5233', { y: 0.45 }); const hijau = pilih(a, ['#4C9A45', '#5BAE4E', '#3F8A45']); kotak(g, 0.56, 0.3, 0.56, hijau, { y: 0.68, ry: 0.4, tekstur: 'daun', kasar: 0.9 }); kotak(g, 0.34, 0.22, 0.34, '#77C25A', { y: 0.92, ry: 0.9, tekstur: 'daun', kasar: 0.9 }); for (let i = 0; i < 4; i++) kotak(g, 0.07, 0.07, 0.07, pilih(a, ['#FF7AAE', '#FFD23F', '#F3F0E8']), { x: (a() - 0.5) * 0.66, y: 0.4, z: (a() - 0.5) * 0.66, ry: a() }) },
    tumpukan(g, a) {
      const warna = pilih(a, ['#E5433D', '#2F72BF', '#F2B632', '#15AFA4', '#FF7AAE'])
      for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) kotak(g, 0.05, 0.62, 0.05, ABU, { x, y: 0.31, z, logam: 0.5 })
      kotak(g, 0.74, 0.3, 0.6, KAYU, { y: 0.15, tekstur: 'kayu', kasar: 0.75 }); kotak(g, 0.78, 0.04, 0.64, PUTIH, { y: 0.32 })
      for (let i = 0; i < 6; i++) kotak(g, 0.12, 0.13, 0.12, pilih(a, ['#FFD23F', '#FF6B5B', '#7BD389', '#B98CFF']), { x: -0.24 + (i % 3) * 0.24, y: 0.4, z: -0.13 + Math.floor(i / 3) * 0.26, ry: a() })
      for (let i = 0; i < 4; i++) kotak(g, 0.215, 0.08, 0.86, i % 2 ? PUTIH : warna, { x: -0.322 + i * 0.215, y: 0.66, tekstur: 'kain', kasar: 0.85 }); kotak(g, 0.5, 0.07, 0.5, warna, { y: 0.73, tekstur: 'kain', kasar: 0.85 })
    },
    tepi(g, a, kx, kz) { kotak(g, 1, 0.1, 1, '#C9C4B6', { y: 0.05 }); if ((kx + kz) % 2 === 0) { kotak(g, 0.3, 0.05, 0.3, GELAP, { y: 0.12 }); silinder(g, 0.03, 0.13, 0.34, '#F07C2E', { y: 0.31, sisi: 8 }); silinder(g, 0.066, 0.09, 0.07, PUTIH, { y: 0.31, sisi: 8 }) } },
    hiasan(g) {
      const a = pengacak(91); for (let x = -1; x < LEBAR + 1; x += 2.2) gedung(g, a, x + 0.6, -3.4 - a() * 0.6)
      for (const [i, w] of ['#E5433D', '#2F72BF', '#F2B632', '#3F9E58'].entries()) orang(g, LEBAR + 3.9 + (i % 2) * 0.6, 2.2 + i * 0.75, w, -0.2)
      for (const z of [0.4, 3.6]) { kotak(g, 0.12, 1.5, 0.12, ABU, { x: -3.8, y: 0.75, z }) } tulisan(g, 'CAR FREE DAY', 3.4, 0.6, { latar: '#3F9E58', warna: PUTIH, x: -3.72, y: 1.4, z: 2, ry: Math.PI / 2 })
    },
  },
  jajanan: {
    nama: 'Pasar Jajanan Viral', tribun: ['#7A3328', 'kayu'], lantai: ['#D8987A', '#C58466'], tanah: '#9C6B55', alas: 'bata', kasarLantai: 0.7,
    cahaya: { langit: ['#5B4B8A', '#F29A6B'], utama: ['#FFB877', 2.4, [-11, 7, 4]], isi: ['#8D86FF', 0.8, [8, 6, -5]], atas: ['#FFD3B0', '#4A2A2E', 0.55], lingkungan: 0.45, lampu: [['#FFB640', 3, 1.8, 3, 4, 6], ['#FFB640', 11, 1.8, 3, 4, 6], ['#FFB640', 3, 1.8, 8, 4, 6], ['#FFB640', 11, 1.8, 8, 4, 6]] },
    lantaiHias(g, a) { for (let x = 1.5; x < LEBAR; x += 2) for (let z = 1.5; z < TINGGI; z += 2) bercak(g, '#FFAE3D', 2.4, 2.4, { x, z, y: 0.006, kuat: 0.09, tambah: true }); for (let i = 0; i < 20; i++) bayang(g, 0.3 + a(), 0.3 + a() * 0.6, { x: a() * LEBAR, z: a() * TINGGI, y: 0.007, kuat: 0.2 }); serak(g, a, 110, ['#F3F0E8', '#FF6B5B', '#FFD23F', '#7BD389'], 0.07, 0.045) },
    pagar(g) { kotak(g, 0.9, 0.58, 0.9, '#9A4233', { y: 0.29, tekstur: 'bata', kasar: 0.85 }); for (const y of [0.19, 0.38]) kotak(g, 0.92, 0.025, 0.92, '#E3C9AE', { y }); kotak(g, 0.98, 0.08, 0.98, '#6E2A22', { y: 0.61 }); kotak(g, 0.07, 0.14, 0.07, GELAP, { y: 0.72 }); kotak(g, 0.34, 0.24, 0.34, '#FFC53D', { y: 0.9, nyala: 0.75 }); pendar(g, '#FFA928', 0.75, { y: 0.92, kuat: 0.22 }); kotak(g, 0.12, 0.05, 0.12, GELAP, { y: 1.04 }) },
    tumpukan(g, a) {
      if (a() < 0.5) {   // krat dengan susunan gelas es
        kotak(g, 0.82, 0.3, 0.82, pilih(a, ['#2F72BF', '#E5433D', '#3F9E58']), { y: 0.15 }); kotak(g, 0.86, 0.04, 0.86, PUTIH, { y: 0.31 })
        const isi = pilih(a, ['#C9783A', '#FF9FB8', '#9BD46A', '#8A5A3B']); for (const [x, z, t] of [[-0.21, -0.21, 1], [0.21, -0.21, 0], [-0.21, 0.21, 0], [0.21, 0.21, 1], [0, 0, 2]]) { const y = 0.33 + (t === 2 ? 0.04 : 0), h = t ? 0.32 : 0.24; silinder(g, 0.13, 0.095, h, isi, { x, y: y + h / 2, z, sisi: 8 }); silinder(g, 0.14, 0.14, 0.04, PUTIH, { x, y: y + h + 0.02, z, sisi: 8 }); silinder(g, 0.016, 0.016, 0.16, '#E5433D', { x: x + 0.04, y: y + h + 0.1, z, rz: -0.3 }) }
      } else {   // gerobak kecil
        kotak(g, 0.78, 0.34, 0.6, KAYU, { y: 0.3, tekstur: 'kayu', kasar: 0.75 }); for (const x of [-0.3, 0.3]) roda(g, x * 1.38, 0.13, 0, 0.13); kotak(g, 0.82, 0.05, 0.66, PUTIH, { y: 0.49 })
        kotak(g, 0.7, 0.24, 0.5, '#BEE3EE', { y: 0.63, kasar: 0.15 }); for (let i = 0; i < 3; i++) kotak(g, 0.16, 0.1, 0.3, pilih(a, ['#FF6B5B', '#FFD23F', '#F2A65A']), { x: -0.2 + i * 0.2, y: 0.78 }); kotak(g, 0.84, 0.06, 0.66, pilih(a, ['#E5433D', '#F2B632']), { y: 0.86 })
      }
    },
    tepi(g, a, kx, kz) { kotak(g, 1, 0.12, 1, '#7E5543', { y: 0.06 }); if (kz >= TINGGI) { if (kx % 2 === 0) kotak(g, 0.7, 0.22, 0.24, KAYU, { y: 0.23 }) } else if (kz >= 0 && kz % 2 === 0) kotak(g, 0.24, 0.34, 0.7, KAYU, { y: 0.29 }) },
    hiasan(g) {
      for (const [i, [t, w]] of [['SEBLAK', '#E5433D'], ['ES TEH', '#3F9E58'], ['CILOK', '#2F72BF'], ['MARTABAK', '#F07C2E'], ['CIMOL', '#8A5AC2']].entries()) warung(g, 1 + i * 3.2, -2.4, t, w)
      gerobak(g, LEBAR + 4.4, 6, -0.3); for (const x of [-0.5, LEBAR + 0.5]) { kotak(g, 0.1, 2, 0.1, GELAP, { x, y: 1, z: -0.9 }) } for (let x = 0; x <= LEBAR; x += 1) lampuGantung(g, x % 2 ? '#FFD86B' : '#FF8A5B', x, 1.9 - Math.sin(x / LEBAR * Math.PI) * 0.35, -0.9)
    },
  },
}
export const ARENA = Object.entries(TEMA).map(([id, t]) => ({ id, nama: t.nama }))
/** Satu benda arena sendirian ('pagar' atau 'tumpukan'), dipakai adegan contoh. */
export const benda = (id, jenis, biji = 3) => { const g = kelompok(null); TEMA[id][jenis](g, pengacak(biji)); return g }

function rak(g, a) { for (const x of [-0.46, 0.46]) kotak(g, 0.07, 1.6, 0.6, '#3D70AB', { x, y: 0.94, z: -0.6 }); for (const y of [0.55, 1.05, 1.55]) { kotak(g, 1, 0.06, 0.62, '#F07C2E', { y, z: -0.6 }); for (const x of [-0.23, 0.23]) if (a() < 0.8 && y < 1.5) kotak(g, 0.34, 0.24 + a() * 0.16, 0.4, pilih(a, ['#C99356', '#BD8549', '#D6A265']), { x, y: y + 0.18, z: -0.6, kasar: 0.92, tekstur: 'kardus' }) } }
function forklift(g, x, z, ry) { const f = kelompok(g, x, 0, z); f.rotation.y = ry; kotak(f, 0.9, 0.45, 1.2, '#F2B632', { y: 0.42 }); kotak(f, 0.8, 0.3, 0.4, GELAP, { y: 0.78, z: -0.4 }); for (const s of [-1, 1]) { for (const w of [-0.4, 0.4]) roda(f, s * 0.48, 0.2, w, 0.2); kotak(f, 0.06, 0.8, 0.06, GELAP, { x: s * 0.36, y: 1.05 }); kotak(f, 0.08, 1.5, 0.08, ABU, { x: s * 0.24, y: 0.85, z: 0.66 }); kotak(f, 0.13, 0.05, 0.6, ABU, { x: s * 0.24, y: 0.2, z: 0.96 }) } kotak(f, 0.84, 0.06, 0.7, GELAP, { y: 1.46 }); kotak(f, 0.56, 0.42, 0.5, '#C99356', { y: 0.45, z: 0.98 }) }
function motor(g, x, z, ry) { const m = kelompok(g, x, 0, z); m.rotation.y = ry; for (const w of [-0.55, 0.55]) roda(m, 0, 0.24, w, 0.24); kotak(m, 0.28, 0.2, 0.9, '#E5433D', { y: 0.42 }); kotak(m, 0.22, 0.08, 0.5, GELAP, { y: 0.56, z: -0.15 }); kotak(m, 0.1, 0.55, 0.1, ABU, { y: 0.66, z: 0.5, rx: -0.35 }); kotak(m, 0.56, 0.06, 0.06, GELAP, { y: 0.93, z: 0.4 }); kotak(m, 0.18, 0.14, 0.08, '#FFF3B0', { y: 0.74, z: 0.62, nyala: 1 }); kotak(m, 0.6, 0.55, 0.45, '#C99356', { y: 0.92, z: -0.6 }); tulisan(m, 'PAKEEET!', 0.56, 0.2, { x: -0.306, y: 0.94, z: -0.6, ry: -Math.PI / 2, latar: '#FFD23F' }); tulisan(m, 'PAKEEET!', 0.56, 0.2, { x: 0.306, y: 0.94, z: -0.6, ry: Math.PI / 2, latar: '#FFD23F' }); const o = orang(m, 0, -0.05, '#EE8A2B'); o.position.y = 0.45 }
/** Motor kurir yang sesekali melintasi arena. Menghadap +z. */
export const buatMotor = () => { const g = kelompok(null); motor(g, 0, 0, 0); return g }
function trukHoreg(g, x, z) { const t = kelompok(g, x, 0, z); for (const rx of [-2.4, -1.5, 1.6, 2.5]) for (const rz of [-0.55, 0.55]) { const r = kelompok(t, rx, 0.3, rz); r.rotation.y = Math.PI / 2; roda(r, 0, 0, 0, 0.3) } kotak(t, 6, 0.26, 1.3, '#E5433D', { y: 0.55 }); kotak(t, 1.2, 1.1, 1.3, '#FFC53D', { x: 2.5, y: 1.22 }); kotak(t, 0.05, 0.5, 1.1, '#BEE3EE', { x: 3.11, y: 1.4, kasar: 0.1 })
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const sx = -2.5 + i * 0.95, sy = 1.02 + j * 0.62, warna = ['#35F2C9', '#FF5BA8', '#FFC53D'][(i + j) % 3]; kotak(t, 0.9, 0.58, 0.8, '#23212C', { x: sx, y: sy }); cincin(t, 0.2, 0.03, warna, { x: sx, y: sy, z: 0.41, nyala: 1 }); silinder(t, 0.17, 0.08, 0.04, '#4B4960', { x: sx, y: sy, z: 0.41, rx: -Math.PI / 2 }) } tulisan(t, 'HOREG JAYA AUDIO', 4.4, 0.42, { latar: '#23212C', warna: '#FFC53D', x: -0.6, y: 2.9, z: 0.42 }) }
function menara(g, x, z) { kotak(g, 0.5, 0.2, 0.5, GELAP, { x, y: 0.1, z }); kotak(g, 0.14, 2.3, 0.14, ABU, { x, y: 1.25, z, logam: 0.6 }); for (const [i, w] of ['#FF5BA8', '#35F2C9', '#FFC53D'].entries()) kotak(g, 0.24, 0.24, 0.3, w, { x: x + (i - 1) * 0.3, y: 2.45, z, nyala: 1.1 }); kotak(g, 1, 0.08, 0.1, GELAP, { x, y: 2.28, z }) }
function gedung(g, a, x, z) { const h = 1.4 + a() * 2.2, w = pilih(a, ['#E8C9A0', '#B8C9D9', '#D9A6A0', '#C9D9B8']); kotak(g, 1.9, h, 1, w, { x, y: h / 2, z }); kotak(g, 2, 0.14, 1.1, PUTIH, { x, y: h + 0.07, z }); for (let y = 0.45; y < h - 0.25; y += 0.55) for (const dx of [-0.55, 0, 0.55]) kotak(g, 0.3, 0.3, 0.03, '#5E8FB0', { x: x + dx, y, z: z + 0.51, kasar: 0.15 }) }
function warung(g, x, z, teks, w) { const s = kelompok(g, x, 0, z); for (const dx of [-1.1, 1.1]) kotak(s, 0.1, 1.7, 0.1, KAYU, { x: dx, y: 0.85 }); kotak(s, 2.3, 0.7, 0.6, KAYU, { y: 0.35 }); kotak(s, 2.4, 0.08, 0.7, PUTIH, { y: 0.74 }); for (let i = 0; i < 6; i++) kotak(s, 0.42, 0.1, 1.2, i % 2 ? PUTIH : w, { x: -1.05 + i * 0.42, y: 1.74, rx: 0.2 }); tulisan(s, teks, 1.8, 0.4, { latar: w, warna: PUTIH, y: 1.4, z: 0.3 }); orang(s, 0, -0.5, w) }
function gerobak(g, x, z, ry) { const r = kelompok(g, x, 0, z); r.rotation.y = ry; for (const s of [-1, 1]) roda(r, s * 0.62, 0.3, 0.15, 0.3); kotak(r, 1.1, 0.6, 1.3, '#2F72BF', { y: 0.65 }); kotak(r, 1.2, 0.08, 1.4, PUTIH, { y: 0.99 }); kotak(r, 0.9, 0.4, 1, '#BEE3EE', { y: 1.23, kasar: 0.1 }); kotak(r, 1.4, 0.1, 1.6, '#E5433D', { y: 1.95 }); for (const dx of [-0.58, 0.58]) for (const dz of [-0.66, 0.66]) kotak(r, 0.06, 0.95, 0.06, ABU, { x: dx, y: 1.47, z: dz }); tulisan(r, 'BAKSO VIRAL', 1, 0.24, { latar: '#FFD23F', x: -0.556, y: 0.65, ry: -Math.PI / 2 }); kotak(r, 0.7, 0.06, 0.06, GELAP, { y: 0.8, z: -0.95 }); orang(r, 0, -1.25, '#3F9E58') }

/** Susunan arena untuk satu ronde. tumpuk: kotak yang berisi tumpukan (bawaan: susunTumpukan dari biji yang sama). */
export function buatArena(id, biji = 7, { tumpuk = susunTumpukan(id, biji) } = {}) {
  const t = TEMA[id], a = pengacak(biji), g = kelompok(null), petak = new Map()   // petak: 'x,z' -> 'pagar' | 'tumpuk'
  // tumpukan disusun di luar adegan lalu disatukan; disatukan ulang hanya bila ada yang berubah
  const bongkah = kelompok(null), isi = new Map()
  let gabungan = null, berubah = false
  function segarkan() {
    if (!berubah) return false
    if (gabungan) { g.remove(gabungan); gabungan.children.forEach(m => m.geometry.dispose()) }
    gabungan = satukan(bongkah); g.add(gabungan); berubah = false
    return true
  }
  /** Tampilkan atau sembunyikan tumpukan di satu kotak; dibuat saat pertama kali ditampilkan. */
  function tumpukan(kx, kz, ada) {
    const k = `${kx},${kz}`
    let p = isi.get(k)
    if (ada && !p) { p = kelompok(bongkah, kx + 0.5, 0, kz + 0.5); p.visible = false; bayang(p, 1.45, 1.45, { x: 0.07, z: 0.07 }); t.tumpukan(p, pengacak(biji + kz * LEBAR + kx)); isi.set(k, p) }
    if (p && p.visible !== ada) { p.visible = ada; berubah = true }
    if (ada) petak.set(k, 'tumpuk'); else if (petak.get(k) === 'tumpuk') petak.delete(k)
  }
  const luar = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: t.tanah, roughness: 0.95, map: tekstur('tanah').warna.clone() })); luar.material.map.wrapS = luar.material.map.wrapT = THREE.RepeatWrapping; luar.material.map.repeat.set(14, 14); luar.rotation.x = -Math.PI / 2; luar.position.set(LEBAR / 2, -0.12, TINGGI / 2); luar.receiveShadow = true; g.add(luar)
  for (let kz = -1; kz <= TINGGI; kz++) for (let kx = -1; kx <= LEBAR; kx++) {
    const k = kelompok(g, kx + 0.5, 0, kz + 0.5)
    if (kx < 0 || kz < 0 || kx >= LEBAR || kz >= TINGGI) { t.tepi(k, a, kx, kz); continue }
    kotak(k, 1, 0.12, 1, t.lantai[(kx + kz) % 2], { y: -0.06, kasar: t.kasarLantai, tekstur: t.alas, ry: Math.floor(a() * 4) * Math.PI / 2 })
    if (pagar(kx, kz, id)) { petak.set(`${kx},${kz}`, 'pagar'); bayang(k, 1.6, 1.6, { z: 0.08, x: 0.08 }); t.pagar(k, a) }
    else if (tumpuk[kz * LEBAR + kx]) tumpukan(kx, kz, true)
  }
  t.lantaiHias(g, a); t.hiasan(g)
  // lantai, pagar, dan hiasan tidak pernah berubah
  const diam = satukan(g), asli = []
  g.traverse(o => { if (o.isMesh) asli.push(o) }); asli.forEach(o => o.removeFromParent()); g.add(diam)
  const penonton = pasangTribun(g, t.tribun, a)
  segarkan()
  return { adegan: g, cahaya: t.cahaya, petak, tumpukan, segarkan, penonton }
}
