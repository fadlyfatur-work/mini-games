// Ledakan dan akibatnya sebagai fungsi waktu. u = detik sejak meledak (negatif: belum). Satu kotak arena = 1 satuan.
import * as THREE from 'three'
import { bercak, cincin, kelompok, kotak, pendar } from './bentuk.js'
import { buatApi } from './efek.js'
import { naik } from './animasi.js'
import { pengacak } from './acak.js'

const { sin, max, min, sqrt, PI } = Math, T = PI * 2, G = 9
const lepas = m => { m.castShadow = m.receiveShadow = false; return m }

/** Serpihan yang terlempar lalu jatuh dan diam di lantai. */
export function pecahan(g, { x = 0, y = 0.35, z = 0, warna, jumlah = 16, ukuran = [0.16, 0.05, 0.12], laju = 1.5, tinggi = 3, biji = 5 }) {
  const a = pengacak(biji)
  const B = Array.from({ length: jumlah }, (_, i) => {
    const m = lepas(kotak(g, ...ukuran, warna[i % warna.length], {})), sudut = a() * T, v = (0.4 + a()) * laju, vy = (0.4 + a() * 0.8) * tinggi
    return { m, x: x + (a() - 0.5) * 0.4, y: y + (a() - 0.3) * 0.3, z: z + (a() - 0.5) * 0.4, vx: Math.cos(sudut) * v, vz: sin(sudut) * v, vy, putar: (a() - 0.5) * 14, ry: a() * 3 }
  })
  return u => B.forEach(b => {
    b.m.visible = u > 0
    const jatuh = (b.vy + sqrt(b.vy * b.vy + 2 * G * max(0, b.y - 0.02))) / G, v = min(max(u, 0), jatuh)
    b.m.position.set(b.x + b.vx * v, max(0.02, b.y + b.vy * v - G / 2 * v * v), b.z + b.vz * v); b.m.rotation.set(v < jatuh ? b.putar * v : 0, b.ry + b.putar * v * 0.4, v < jatuh ? b.putar * v * 0.7 : 0)
  })
}

/** Ledakan pada kotak hasil `ledakan()`: kilat, api merambat dari tengah, gelombang kejut, kertas, asap, dan bekas gosong. */
/** lampu: matikan bila pemanggil memakai lampu tetapnya sendiri. ringan: serpihan dan asap lebih sedikit. */
export function buatLedakan(petak, biji = 1, { lampu: berlampu = true, ringan = false } = {}) {
  const g = kelompok(null), a = pengacak(biji), [pusat] = petak, jauh = max(...petak.map(p => p.jarak))
  const api = petak.map((p, i) => {
    const f = buatApi({ pusat: !i, arah: p.arah, biji: biji + i, lampu: false }); f.position.set(p.kx, 0, p.kz); g.add(f)
    return { f, tunda: p.jarak * 0.055, balok: f.children.filter(m => m.isMesh && m.geometry.type !== 'PlaneGeometry').map(m => ({ m, y: m.position.y, r: m.rotation.y })) }
  })
  const hangus = petak.map(p => ({ m: bercak(g, '#24140C', 1.25, 1.25, { x: p.kx, z: p.kz, y: 0.014, kuat: 0.6 }), tunda: p.jarak * 0.055 + 0.15 }))
  const kertas = petak.map((p, i) => ({ atur: pecahan(g, { x: p.kx, z: p.kz, y: 0.3, warna: ['#E02F34', '#FF5A4F', '#B81F2B', '#FFC93D'], jumlah: ringan ? 3 : 8, ukuran: [0.1, 0.012, 0.065], laju: 0.7, tinggi: 3.2, biji: biji * 7 + i }), tunda: p.jarak * 0.055 }))
  const asap = petak.flatMap(p => (ringan ? [1] : [0, 1, 2]).map(i => ({ m: lepas(kotak(g, 0.26, 0.24, 0.26, ['#8D8A93', '#B4B1BA', '#6F6C76'][i], { kasar: 1 })), x: p.kx + (a() - 0.5) * 0.7, z: p.kz + (a() - 0.5) * 0.7, mulai: p.jarak * 0.055 + 0.22 + a() * 0.25, lama: 0.8 + a() * 0.6 })))
  const kilat = pendar(g, '#FFF3C4', 3.4, { x: pusat.kx, y: 0.6, z: pusat.kz, kuat: 1 })
  const kejut = lepas(cincin(g, 1, 0.035, '#FFF0B8', { x: pusat.kx, y: 0.1, z: pusat.kz, rx: PI / 2, nyala: 1.4 }))
  const lampu = berlampu ? new THREE.PointLight('#FF9A3C', 0, 9, 1.6) : null; if (lampu) { lampu.position.set(pusat.kx, 1.2, pusat.kz); g.add(lampu) }   // selalu ada selama objeknya ada: menambah lampu saat main membuat shader disusun ulang
  return {
    objek: g,
    atur(u) {
      api.forEach(({ f, tunda, balok }, i) => {
        const v = u - tunda, besar = naik(v, 0, 0.08), surut = 1 - naik(v, 0.28, 0.55)
        f.visible = v > 0 && v < 0.55; f.scale.set((0.5 + 0.55 * besar) * (0.4 + 0.6 * surut), besar * surut * 1.1 + 0.01, (0.5 + 0.55 * besar) * (0.4 + 0.6 * surut))
        balok.forEach((b, j) => { b.m.position.y = b.y * (1 + 0.35 * sin(v * 38 + i + j)) + max(0, v) * 0.45; b.m.rotation.y = b.r + v * 7 })
      })
      hangus.forEach(h => { h.m.visible = u > h.tunda })
      kertas.forEach(k => k.atur(u - k.tunda))
      asap.forEach((s, i) => { const v = (u - s.mulai) / s.lama; s.m.visible = v > 0 && v < 1; s.m.position.set(s.x, 0.2 + v * 1.3, s.z); s.m.scale.setScalar(sin(PI * max(0, min(1, v))) * 1.1); s.m.rotation.set(v * 2 + i, v * 3, 0) })
      kilat.visible = u > 0 && u < 0.16; kilat.material.opacity = 1 - u / 0.16; kilat.scale.setScalar(2 + 14 * max(0, u))
      const k = u / 0.34; kejut.visible = u > 0 && k < 1; kejut.scale.setScalar(0.3 + (jauh + 0.4) * min(1, max(0, k))); kejut.scale.z = 1 - k * 0.8
      if (lampu) lampu.intensity = u > 0 ? 16 * Math.exp(-u * 6) : 0
    },
    guncang(u) { const k = u > 0 && u < 0.45 ? 0.17 * (1 - u / 0.45) : 0; return [k * sin(u * 71), k * sin(u * 53 + 1)] },
  }
}

/** Batang HP di atas kepala; digambar ulang hanya bila angkanya berubah. */
export function barHP(g) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72; const x = c.getContext('2d'), tekstur = new THREE.CanvasTexture(c); tekstur.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tekstur, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(1.15, 0.32, 1); s.renderOrder = 5; g.add(s)
  let lama
  return { sprite: s, atur(hp, jejak = hp) {
    const kunci = `${Math.round(hp)},${Math.round(jejak)}`; if (kunci === lama) return; lama = kunci
    x.clearRect(0, 0, 256, 72); x.fillStyle = '#2E1F16'; x.beginPath(); x.roundRect(0, 0, 256, 72, 16); x.fill()
    x.fillStyle = '#FFFFFF'; x.fillRect(12, 14, 2.32 * jejak, 44); x.fillStyle = hp > 65 ? '#3FBF5B' : hp > 30 ? '#F2B632' : '#E5433D'; x.fillRect(12, 14, 2.32 * hp, 44)
    x.font = '900 40px "Arial Black", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = '#2E1F16'; x.strokeText(Math.round(hp), 128, 38); x.fillStyle = '#FFFFFF'; x.fillText(Math.round(hp), 128, 38); tekstur.needsUpdate = true
  } }
}
